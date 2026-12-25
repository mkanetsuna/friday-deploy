import { useState } from "react";
import { useGame, start } from "./store";
import { services } from "./game";
import { useCluster, control, traces } from "./cluster";
import { useOffice, role, patch } from "./company";
import { launch } from "./windows";
import { Cat, ArrowUpRight, Send, ChevronRight } from "lucide-react";
export const yen = (n: number) => "¥" + n.toLocaleString("ja");
function Monitor() {
  const history = useGame((s) => s.metrics),
    c = useCluster();
  return (
    <div className="monitor">
      <div className="split">
        <b>PRODUCTION</b>
        <strong className={c.m.down || c.chaos ? "red" : ""}>
          ● {c.m.down || c.chaos ? "ALERT" : "LIVE"}
        </strong>
      </div>
      {(["cpu", "latency", "error"] as const).map((key, i) => {
        const values = history.map((m) => m[key]),
          max = Math.max([65, 200, 4][i], ...values);
        const color = ["#63edc2", "#bb9aff", "#ff958c"][i];
        const points = values
          .map((v, j) => j * 5 + "," + (40 - (v * 37) / max))
          .join(" ");
        return (
          <div className="metric" key={key}>
            <div className="split">
              <span>{["CPU 使用率", "レイテンシ", "エラー率"][i]}</span>
              <b style={{ color }}>
                {values.at(-1)}
                {i === 1 ? " ms" : "%"}
              </b>
            </div>
            <svg viewBox="0 0 220 42" preserveAspectRatio="none">
              <polygon
                points={"0,42 " + points + " 220,42"}
                fill={color}
                opacity=".14"
              />
              <polyline
                points={points}
                stroke={color}
                fill="none"
                strokeWidth="1.8"
              />
            </svg>
          </div>
        );
      })}
      <div className="split">
        PODS　{c.replicas}/16<button onClick={() => launch(9)}>詳細 ↗</button>
      </div>
      <div className="rack">
        {Array.from({ length: 16 }, (_, i) => (
          <i
            key={i}
            style={{
              background:
                i >= c.replicas
                  ? "#393855"
                  : c.rows[i]?.status === "Running"
                    ? "#72efd2"
                    : "#ff8377",
            }}
          />
        ))}
      </div>
      <button className="wide" onClick={() => launch(10)}>
        3D データセンター <ArrowUpRight size={16} />
      </button>
    </div>
  );
}
function Chat() {
  const chat = useGame((s) => s.chat),
    [text, edit] = useState(""),
    [reply, say] = useState("");
  const c = useCluster();
  return (
    <div className="chat">
      <div className="channel">
        # incident-room <small>● 4</small>
      </div>
      {chat.map(([n, msg], i) => (
        <div className="bubble" key={i}>
          <div className={"face " + n}>
            <Cat size={23} />
          </div>
          <div>
            <b>{n}</b> <small>17:59</small>
            <p>{msg}</p>
          </div>
        </div>
      ))}
      {reply && <div className="bubble">{reply}</div>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim())
            say(
              "あなた　" +
                text +
                "　／　SRE　" +
                (c.m.down || c.chaos
                  ? "復旧を優先しよう！"
                  : "本番は正常。お疲れさま！"),
            );
          edit("");
        }}
      >
        <input
          value={text}
          maxLength={60}
          onChange={(e) => edit(e.target.value)}
          placeholder="社内猫に返信…"
        />
        <button aria-label="送信">
          <Send size={15} />
        </button>
      </form>
    </div>
  );
}
function Terminal() {
  const [lines, write] = useState(["CatOS Shell 3.0　/　help でコマンド一覧"]),
    [text, edit] = useState("");
  const c = useCluster(),
    logs = useGame((s) => s.logs);
  return (
    <div className="shell">
      <pre>{[...logs, ...lines].join("\n")}</pre>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const cmd = text.trim(),
            scale = cmd.match(/^scale (\d+)$/);
          let out = "未対応のコマンド。help で確認できます。";
          if (cmd === "help")
            out =
              "kubectl get pods / status / scale 1〜16 / auto / chaos / rollback / deploy / clear";
          if (cmd === "kubectl get pods")
            out = c.rows
              .map(
                (r, i) =>
                  "cat-" +
                  i +
                  "  " +
                  r.status +
                  "  " +
                  r.cpu +
                  "%  " +
                  r.mem +
                  "Mi",
              )
              .join("\n");
          if (cmd === "status")
            out =
              "CPU " +
              c.m.cpu +
              "%  ERROR " +
              c.m.error +
              "%  HPA " +
              (c.manual ? "OFF" : "ON");
          if (scale && +scale[1] >= 1 && +scale[1] <= 16) {
            control("manual", +scale[1]);
            out = "Scaled to " + scale[1];
          }
          if (cmd === "auto") {
            control("manual", 0);
            out = "HPA enabled";
          }
          if (cmd === "chaos") {
            control("chaos", 12);
            out = "Fault injected";
          }
          if (cmd === "rollback") {
            control("chaos", 0);
            control("canary", 0);
            control("manual", 0);
            out = "Rolled back to v1";
          }
          if (cmd === "deploy") {
            start();
            launch(0);
            out = "Deploy started";
          }
          write(cmd === "clear" ? [] : [...lines.slice(-10), "$ " + cmd, out]);
          edit("");
        }}
      >
        <b>cat@prod ~$</b>
        <input
          aria-label="コマンド"
          value={text}
          autoComplete="off"
          onChange={(e) => edit(e.target.value)}
        />
        <button>Enter</button>
      </form>
    </div>
  );
}
export function Apps({ id }: { id: number }) {
  const s = useOffice(),
    c = useCluster(),
    [detail, toggle] = useState(false);
  const pending = Math.max(0, 3 + s.days * 2 - s.closed),
    pr = s.merged + 1,
    conflict = pr % 2 === 0 && s.review === 0;
  const tasks = [
    "DBの接続上限を調整",
    "猫缶APIの遅延を調査",
    "本番のログを整理",
    "深夜ジョブの修正",
    "監視の閾値を見直す",
  ];
  if (id === 1) return <Monitor />;
  if (id === 2) return <Chat />;
  if (id === 4) return <Terminal />;
  if (id === 15)
    return (
      <div className="browser">
        <div>◉　cat://arcade/friday-deploy-v1</div>
        <iframe
          title="初代 金曜デプロイ"
          sandbox="allow-scripts"
          src="./classic.html"
        />
      </div>
    );
  if (id === 3)
    return (
      <div className="career">
        <div className="identity">
          <div className="face">
            <Cat size={29} />
          </div>
          <div>
            <b>ミケ　／　{role(s)}</b>
            <p>
              年収 {s.income}万円　有給 {s.leave}日
            </p>
          </div>
        </div>
        {[
          ["技術力", s.skill],
          ["社内評価", s.rating],
          ["ストレス", s.stress],
        ].map(([n, v]) => (
          <div key={n} className="meter">
            {n}
            <progress max={n === "技術力" ? 150 : 100} value={v} />
            <b>{v}</b>
          </div>
        ))}
        <button className="wide" onClick={() => toggle(!detail)}>
          睡眠 {s.sleep}h　・　キャリア選択 <ChevronRight size={14} />
        </button>
        {detail && (
          <div className="stack">
            <p>
              技術力 12 でジュニア、35 でシニア。50 で専門職を選択。100 で
              CTO、150 で起業。
            </p>
            {["テックリード", "EM", "SRE", "フリーランス"].map((r) => (
              <button
                key={r}
                disabled={s.skill < 50}
                onClick={() => patch({ role: r })}
              >
                {r}
              </button>
            ))}
            <button onClick={() => launch(7)}>休暇を取る</button>
          </div>
        )}
      </div>
    );
  return (
    <div className="tool">
      {id === 5 && (
        <>
          <h3>
            Pull Request #{pr}　{tasks[pr % 5]}
          </h3>
          <pre>
            {conflict
              ? "◀ main\nreplicas: 2\n───────\nreplicas: 6\n▶ release"
              : "− replicas: 2\n+ replicas: 6"}
          </pre>
          <p>
            {s.review === 2
              ? "承認済み。マージでカナリアを開始します。"
              : conflict
                ? "競合しています。リリース側の変更を採用しますか？"
                : "メモリ使用量を確認してレビューしてください。"}
          </p>
          <button
            disabled={pr > 2 + s.days}
            onClick={() => {
              if (s.review === 2) {
                control("canary", 20);
                patch({ review: 0, merged: pr, skill: s.skill + 2 });
              } else patch({ review: conflict ? 1 : 2 });
            }}
          >
            {pr > 2 + s.days
              ? "次の営業日に追加"
              : conflict
                ? "競合を解消"
                : s.review === 2
                  ? "マージして20%配信"
                  : "LGTM"}
          </button>
          <button onClick={() => launch(12)}>構成を編集</button>
          <p>マージ済み {s.merged} 件</p>
        </>
      )}
      {id === 6 && (
        <>
          <h3>今週のバックログ　{pending} 件</h3>
          <p>先頭から対応。1件で技術力 +1、ストレス +3。毎営業日2件追加。</p>
          {Array.from({ length: Math.min(8, pending) }, (_, i) => (
            <div className="split" key={i}>
              CAT-{s.closed + i + 1}　{tasks[(s.closed + i) % 5]}
              <button
                disabled={!!i}
                onClick={() =>
                  patch({
                    closed: s.closed + 1,
                    skill: s.skill + 1,
                    stress: Math.min(100, s.stress + 3),
                  })
                }
              >
                完了
              </button>
            </div>
          ))}
          <p>完了 {s.closed} 件</p>
        </>
      )}
      {id === 7 && (
        <>
          <h3>Day {s.days + 1}　金曜日の予定</h3>
          <p>会議が多いほど終業時のストレスが増えます。</p>
          {s.meetings.map((v, i) => (
            <div className="split" key={i}>
              {9 + Math.floor(i / 2)}:{i % 2 ? "30" : "00"}　{v}
              <button
                onClick={() =>
                  patch({
                    meetings: s.meetings.filter((_, j) => i !== j),
                    rating: Math.max(0, s.rating - 1),
                  })
                }
              >
                辞退（評価 −1）
              </button>
            </div>
          ))}
          <button
            disabled={!s.leave}
            onClick={() =>
              patch({
                leave: s.leave - 1,
                stress: Math.max(0, s.stress - 35),
                meetings: [],
                sleep: 9,
                days: s.days + 1,
              })
            }
          >
            有給で休む　残り{s.leave}日
          </button>
        </>
      )}
      {id === 8 && (
        <>
          <h3>障害損失シミュレーション</h3>
          <p>現在のラウンド</p>
          <h1>{yen(c.loss)}</h1>
          <p>完走分の累計　{yen(s.loss)}</p>
          <p>
            1打鍵ごとにエラー率 × 17円、停止 Pod × 300円、再試行 ×
            15円を加算。ゲーム内の架空の金額です。
          </p>
          <button onClick={() => launch(9)}>クラスタを見る</button>
        </>
      )}
      {id === 9 && (
        <>
          <h3>Cluster　/　prod-tokyo</h3>
          <p>
            HPA {c.manual ? "OFF" : "ON"}　・　Breaker {c.breaker}　・　再試行{" "}
            {c.retries}　・　障害 残り{c.chaos}打鍵
          </p>
          <button onClick={() => control("chaos", 12)}>障害注入</button>
          <button onClick={() => control("chaos", 0)}>障害解除</button>
          <button onClick={() => control("manual", 0)}>HPA 有効</button>
          <label>
            カナリア配信 {c.canary}%{" "}
            <input
              type="range"
              min={0}
              max={100}
              step={10}
              value={c.canary}
              onChange={(e) => control("canary", +e.target.value)}
            />
          </label>
          <p>
            {[...services].reverse().map((n, i) => (
              <span
                key={n}
                style={{ color: 5 - i < c.m.down ? "#be3441" : "#15725e" }}
              >
                {n}
                {i !== 5 ? " → " : ""}
              </span>
            ))}
          </p>
          <table>
            <thead>
              <tr>
                {["Pod", "Version", "CPU", "RAM", "Status"].map((n) => (
                  <th key={n}>{n}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {c.rows.map((r, i) => (
                <tr key={i}>
                  <td>cat-{i}</td>
                  <td>v{1 + r.v}</td>
                  <td>{r.cpu}%</td>
                  <td>{r.mem} Mi</td>
                  <td>{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3>OpenTelemetry　直近の処理</h3>
          {traces().map((t) => (
            <pre key={t.spanContext().spanId}>
              {t.spanContext().spanId}　{t.name}　
              {(t.duration[1] / 1e6).toFixed(3)} ms
            </pre>
          ))}
        </>
      )}
    </div>
  );
}
