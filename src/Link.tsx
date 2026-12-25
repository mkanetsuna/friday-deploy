import { LocalLink, localLink } from "./localLink";
import { useState, useRef, useEffect } from "react";
import { strToU8, strFromU8, deflateSync, inflateSync } from "fflate";
import QR from "qrcode";
import jsQR from "jsqr";
import { start, useGame } from "./store";
import { control, useCluster } from "./cluster";
import { launch } from "./windows";
import { useMatch } from "./Match";
async function encode(pc: RTCPeerConnection) {
  if (pc.iceGatheringState !== "complete")
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, 5000);
      pc.onicegatheringstatechange = () => {
        if (pc.iceGatheringState === "complete") {
          clearTimeout(timer);
          resolve();
        }
      };
    });
  return btoa(
    strFromU8(deflateSync(strToU8(JSON.stringify(pc.localDescription))), true),
  );
}
function decode(code: string) {
  if (code.length > 8192) throw Error();
  const v = JSON.parse(
    strFromU8(
      inflateSync(strToU8(atob(code.trim()), true), {
        out: new Uint8Array(32768),
      }),
    ),
  );
  if (!["offer", "answer"].includes(v.type) || typeof v.sdp !== "string")
    throw Error();
  return v;
}
export default function Link() {
  const [input, edit] = useState(""),
    [output, out] = useState(""),
    [qr, image] = useState(""),
    [status, say] = useState("未接続"),
    [host, own] = useState(false),
    [online, connected] = useState(false);
  const pc = useRef<RTCPeerConnection | null>(null),
    channel = useRef<RTCDataChannel | LocalLink | null>(null),
    allowed = useRef(false);
  const [armed, arm] = useState(false);
  function begin(seed: number, coop: boolean) {
    if (["play", "replay"].includes(useGame.getState().phase)) return;
    useMatch.setState({ live: true, coop, opponent: 0, words: 0, done: false });
    start(undefined, undefined, seed);
    launch(0);
  }
  useEffect(() => {
    const unsub = useGame.subscribe((s, p) => {
      const m = useMatch.getState(),
        ch = channel.current;
      if (!m.live || ch?.readyState !== "open") return;
      if (s.phase === "idle" || !s.match) {
        useMatch.setState({ live: false });
        ch.send('{"abort":true}');
        return;
      }
      if (s.run !== p.run || (s.phase === "end" && p.phase !== "end")) {
        ch.send(
          JSON.stringify({
            score: s.run.score,
            words: s.run.words,
            pulse:
              s.run.combo > 0 &&
              s.run.combo % 20 === 0 &&
              s.run.combo !== p.run.combo,
            end: s.phase === "end",
          }),
        );
      }
    });
    return () => {
      unsub();
      channel.current?.close();
      pc.current?.close();
      useMatch.setState({ live: false });
    };
  }, []);
  function local(p: RTCPeerConnection) {
    localLink(p, (ch) => {
      if (pc.current !== p || channel.current?.readyState === "open") {
        ch.close();
        return;
      }
      attach(ch);
      p.close();
    });
  }
  function attach(ch: RTCDataChannel | LocalLink) {
    if (
      channel.current instanceof LocalLink &&
      channel.current.readyState === "open"
    )
      return;
    channel.current = ch;
    function opened() {
      connected(true);
      say(
        ch instanceof LocalLink
          ? "接続済み（同じブラウザ）"
          : "接続済み（WebRTC）",
      );
    }
    ch.onopen = opened;
    if (ch.readyState === "open") opened();
    ch.onclose = () => {
      if (channel.current !== ch) return;
      arm(false);
      allowed.current = false;
      connected(false);
      useMatch.setState({ live: false });
      say("切断しました");
    };
    ch.onmessage = (e) => {
      if (typeof e.data !== "string" || e.data.length > 300) return;
      try {
        const d = JSON.parse(e.data);
        if (d.ready === true) {
          arm(true);
          return;
        }
        if (d.abort) {
          useMatch.setState({ live: false });
          say("相手が中断しました");
          return;
        }
        if (allowed.current && Number.isInteger(d.seed)) {
          allowed.current = false;
          arm(false);
          begin(d.seed, !!d.coop);
          return;
        }
        if (
          !useMatch.getState().live ||
          !Number.isSafeInteger(d.score) ||
          !Number.isSafeInteger(d.words)
        )
          return;
        useMatch.setState({ opponent: d.score, words: d.words, done: !!d.end });
        if (d.pulse && useGame.getState().phase === "play") {
          control("chaos", useMatch.getState().coop ? 0 : 5);
          useGame.setState((s) => ({
            chat: [
              ...s.chat.slice(-2),
              [
                "Link",
                useMatch.getState().coop
                  ? "相手が障害を解除！"
                  : "相手から障害を受信！",
              ],
            ],
          }));
        }
      } catch {}
    };
  }
  async function signal(invite: boolean) {
    try {
      say("接続情報を準備中…");
      const remote = invite ? null : decode(input);
      if (remote?.type === "answer") {
        if (!pc.current) throw Error();
        await pc.current.setRemoteDescription(remote);
        say("接続中…");
        local(pc.current);
        return;
      }
      pc.current?.close();
      const p = new RTCPeerConnection({ iceServers: [] });
      pc.current = p;
      own(invite);
      p.onconnectionstatechange = () => {
        if (p.connectionState === "failed")
          say("接続失敗。同じネットワークで再試行してください。");
      };
      if (invite) {
        attach(p.createDataChannel("cat"));
        await p.setLocalDescription(await p.createOffer());
      } else {
        p.ondatachannel = (e) => attach(e.channel);
        await p.setRemoteDescription(remote);
        await p.setLocalDescription(await p.createAnswer());
      }
      const code = await encode(p);
      if (!invite) local(p);
      out(code);
      edit("");
      image(
        await QR.toDataURL(code, {
          width: 310,
          errorCorrectionLevel: "L",
        }).catch(() => ""),
      );
      say(
        invite
          ? "招待コードを相手に渡し、返信を貼り付けてください。"
          : "返信コードを招待者に渡してください。",
      );
    } catch {
      say("接続コードを確認してください。");
    }
  }
  return (
    <div className="tool">
      <h3>CatLink　／　{status}</h3>
      <p>
        同一 LAN
        推奨。同じブラウザのタブ間ではローカル通信も使えます。中継なしの WebRTC
        です。コードにネットワーク情報を含むため、信頼できる相手にだけ共有してください。送受信するのは出題シード、得点、単語数、ゲームイベントです。
      </p>
      {online ? (
        <>
          <p>
            同じ問題で30秒。20コンボごとに対戦なら相手に障害を送り、協力なら相手の障害を解除。協力は合計20語でクリア。
          </p>
          {host ? (
            <>
              {[false, true].map((coop) => (
                <button
                  key={String(coop)}
                  disabled={!armed}
                  onClick={() => {
                    const seed = Math.floor(Math.random() * 1e8);
                    channel.current?.send(JSON.stringify({ seed, coop }));
                    arm(false);
                    begin(seed, coop);
                  }}
                >
                  {coop ? "協力" : "対戦"}開始
                </button>
              ))}
              {!armed && "相手の準備待ち"}
            </>
          ) : (
            <button
              disabled={armed}
              onClick={() => {
                allowed.current = true;
                arm(true);
                channel.current?.send('{"ready":true}');
              }}
            >
              {armed ? "開始待ち" : "準備完了"}
            </button>
          )}
          <button
            onClick={() => {
              channel.current?.close();
              pc.current?.close();
              edit("");
              out("");
            }}
          >
            切断
          </button>
        </>
      ) : (
        <>
          <button onClick={() => signal(true)}>招待コードを作成</button>
          <p>
            受け取った招待・返信コードを入力するか、QR 画像を選択してください。
          </p>
          <textarea
            aria-label="受信コード"
            value={input}
            onChange={(e) => edit(e.target.value)}
          />
          <input
            type="file"
            accept="image/*"
            onChange={async (e) => {
              try {
                const file = e.target.files?.[0];
                if (!file) return;
                const b = await createImageBitmap(file),
                  c = document.createElement("canvas"),
                  ctx = c.getContext("2d")!;
                c.width = Math.min(b.width, 1600);
                c.height = Math.round((c.width * b.height) / b.width);
                ctx.drawImage(b, 0, 0, c.width, c.height);
                const r = jsQR(
                  ctx.getImageData(0, 0, c.width, c.height).data,
                  c.width,
                  c.height,
                );
                if (r) edit(r.data);
                else say("QR を認識できません");
              } catch {
                say("画像を読み込めません");
              }
            }}
          />
          <button disabled={!input} onClick={() => signal(false)}>
            受信コードを適用
          </button>
          {output && (
            <>
              <p>{host ? "招待" : "返信"}コード</p>
              <textarea
                aria-label="送信コード"
                value={output}
                readOnly
                onFocus={(e) => e.target.select()}
              />
              <button
                onClick={() =>
                  navigator.clipboard
                    .writeText(output)
                    .catch(() => say("コードを選択してコピーしてください"))
                }
              >
                コピー
              </button>
              {qr && <img alt="接続用QR" src={qr} />}
            </>
          )}
        </>
      )}
    </div>
  );
}
