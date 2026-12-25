import { useRef, useState, useEffect } from "react";
import type { MLCEngine } from "@mlc-ai/web-llm";
import { useCluster, control } from "./cluster";
import { useGame } from "./store";
import { launch } from "./windows";
const jobs = ["上司の催促", "同僚の議論", "障害シナリオ", "人事評価"];
export default function AI() {
  const engine = useRef<MLCEngine | null>(null),
    [status, set] = useState("定型文モード"),
    [busy, wait] = useState(false),
    [msg, show] = useState("");
  const mounted = useRef(true);
  useEffect(
    () => () => {
      mounted.current = false;
      void engine.current?.unload();
    },
    [],
  );
  useEffect(
    () =>
      useGame.subscribe((s, p) => {
        if (!engine.current || busy) return;
        if (s.phase === "play" && s.left < 15000 && p.left >= 15000)
          void generate(0);
        if (s.phase === "play" && s.peak > 0 && !p.peak) void generate(1);
        if (s.phase === "end" && p.phase === "play") void generate(3);
      }),
    [busy],
  );
  async function init() {
    if (!navigator.gpu) {
      set("WebGPU 非対応。定型文で遊べます。");
      return;
    }
    wait(true);
    try {
      const { CreateMLCEngine } = await import("@mlc-ai/web-llm");
      const model = await CreateMLCEngine(
        "Qwen2.5-0.5B-Instruct-q4f32_1-MLC",
        {
          initProgressCallback: (r) =>
            set("読込中 " + Math.round(r.progress * 100) + "%"),
        },
        { context_window_size: 1024 },
      );
      if (!mounted.current) {
        await model.unload();
        return;
      }
      engine.current = model;
      set("端末内 AI 稼働中");
    } catch {
      set("モデルを読み込めません。定型文モードで続けられます。");
    } finally {
      wait(false);
    }
  }
  async function generate(i: number) {
    const c = useCluster.getState(),
      game = useGame.getState(),
      r =
        game.phase === "idle"
          ? (game.profile.history[0]?.run ?? game.run)
          : game.run;
    const stats =
      "CPU " +
      c.m.cpu +
      "%、停止 " +
      c.m.down +
      "件、完了 " +
      r.words +
      "語、ミス " +
      r.errors +
      "回";
    const replies = [
      "部長「" + stats + "。定時に間に合うかにゃ？」",
      "SRE「CPU " +
        c.m.cpu +
        "%だよ」 開発「" +
        (c.m.down ? "ロールバックする？" : "カナリアのまま様子を見よう") +
        "」",
      [
        "再試行の急増で注文APIが停止",
        "カナリア版でメモリ不足",
        "一斉アクセスでDBの接続が枯渇",
      ][Math.floor(Math.random() * 3)],
      r.words >= 10
        ? "目標達成！ 今日の評価は A。"
        : "あと" + (10 - r.words) + "語。苦手なキーを CatSQL で確認しよう。",
    ];
    let text = replies[i];
    if (engine.current) {
      wait(true);
      try {
        const res = await engine.current.chat.completions.create({
          messages: [
            {
              role: "user",
              content:
                "あなたは架空のIT企業の猫です。" +
                stats +
                "。" +
                jobs[i] +
                "を日本語で短く書いて。",
            },
          ],
          max_tokens: 95,
          temperature: 0.75,
        });
        text = res.choices[0].message.content || text;
      } catch {
        set("生成失敗。今回は定型文を表示します。");
      } finally {
        wait(false);
      }
    }
    if (!mounted.current) return;
    show(text);
    useGame.setState((s) => ({
      chat: [...s.chat.slice(-2), [i === 0 ? "部長" : "CatAI", text]],
    }));
    if (i === 2) control("chaos", 12);
  }
  return (
    <div className="tool">
      <h3>CatAI　／　{status}</h3>
      <p>
        標準はオフラインの定型文。WebGPU 対応端末では Qwen2.5 0.5B
        を選べます。初回は Hugging Face などから数百 MB
        のモデルを取得します。ゲームの記録は送信しません。
      </p>
      <button disabled={busy || !!engine.current} onClick={init}>
        ローカル AI を読み込む
      </button>
      <p>
        AI
        読み込み後は障害発生、残り15秒、終業時に自動で発言します（生成中はスキップ）。メッセージは
        CatSlack に反映されます。障害シナリオでは12打鍵分の障害が発生します。
      </p>
      {jobs.map((n, i) => (
        <button key={n} disabled={busy} onClick={() => generate(i)}>
          {n}
        </button>
      ))}
      {msg && <pre>{msg}</pre>}
      <button onClick={() => launch(2)}>CatSlack を開く</button>
    </div>
  );
}
