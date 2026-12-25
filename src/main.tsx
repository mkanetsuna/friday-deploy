import { createRoot } from "react-dom/client";
import { useEffect, useRef } from "react";
import { SceneView } from "./Scene";
import { duration, gear, effects, title, services, type Metric } from "./game";
import { load, awards, rules } from "./save";
import {
  useGame,
  start,
  stop,
  type,
  tone,
  update,
  today,
  poll,
  alphabet,
} from "./store";
import "./style.css";
const set = useGame.setState;
const digits = (n: number) => n.toLocaleString("en-US");
function Chart({
  data,
  name,
  color,
  label,
  unit,
}: {
  data: Metric[];
  name: "cpu" | "error" | "latency";
  color: string;
  label: string;
  unit: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!.getContext("2d")!,
      vals = data.map((d) => d[name]),
      max = Math.max(
        name === "latency" ? 210 : name === "error" ? 6 : 68,
        ...vals,
      );
    c.clearRect(0, 0, 440, 100);
    c.strokeStyle = "#30344d";
    c.lineWidth = 1;
    for (let i = 0; i < 440; i += 44) c.strokeRect(i, 0, 44, 99);
    const grad = c.createLinearGradient(0, 0, 0, 100);
    grad.addColorStop(0, color + "55");
    grad.addColorStop(1, color + "04");
    c.beginPath();
    vals.forEach((v, i) => c.lineTo(i * 10, 95 - (v / max) * 89));
    c.strokeStyle = color;
    c.lineWidth = 3;
    c.stroke();
    c.lineTo(440, 100);
    c.lineTo(0, 100);
    c.fillStyle = grad;
    c.fill();
  }, [data]);
  return (
    <div className="chart">
      <div className="flex justify-between items-center">
        {label}
        <b style={{ color }}>
          {data.at(-1)![name]}
          <small>{unit}</small>
        </b>
      </div>
      <canvas ref={ref} width="440" height="100" />
    </div>
  );
}
function share() {
  const { run: r, item, daily } = useGame.getState(),
    c = document.createElement("canvas");
  c.width = 1200;
  c.height = 630;
  const g = c.getContext("2d")!;
  g.fillStyle = "#151829";
  g.fillRect(0, 0, 1200, 630);
  const scene = document.querySelector<HTMLCanvasElement>(".scene canvas");
  if (scene) {
    g.imageSmoothingEnabled = false;
    g.drawImage(scene, 0, 0, 1200, 310);
  }
  g.fillStyle = "#5ff3c1";
  g.font = "bold 36px monospace";
  g.fillText("FRIDAY DEPLOY   //   " + (daily ? "DAILY" : "STANDARD"), 54, 376);
  g.font = "bold 70px sans-serif";
  g.fillStyle = "#fff";
  g.fillText(title(r, item) + "   " + digits(r.score) + " pt", 54, 480);
  g.font = "32px monospace";
  g.fillText(
    r.words + " WORDS    " + r.max + " MAX COMBO    " + r.errors + " MISSES",
    54,
    564,
  );
  const a = document.createElement("a");
  a.download = "friday-deploy.png";
  a.href = c.toDataURL();
  a.click();
}
const tabs = ["装備・スキル", "実績", "戦績", "遊び方"];
function Panel() {
  const { tab, profile: p } = useGame(),
    level = 1 + Math.floor(p.xp / 100);
  return (
    <div className="overlay" onClick={() => set({ tab: "" })}>
      <section
        role="dialog"
        aria-label={tab}
        className="panel"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center">
          <h2>{tab}</h2>
          <button onClick={() => set({ tab: "" })}>閉じる ×</button>
        </div>
        {tab === tabs[0] && (
          <>
            <p>
              Lv.{level}　{p.xp} XP　／　100 XP でレベルアップ
            </p>
            <p>装備は1つ選べます。デイリーでは効果が無効です。</p>
            {gear.map((g, i) => (
              <button
                className={"row " + (p.item === i ? "chosen" : "")}
                key={g}
                disabled={level < i + 1}
                onClick={() => update({ ...p, item: i })}
              >
                {p.item === i ? "✓ " : ""}
                {g}
                <span>
                  {level < i + 1 ? "Lv." + (i + 1) + " で解放" : effects[i]}
                </span>
              </button>
            ))}
            <h3>スキルツリー　基本 → どちらかを選択</h3>
            {[
              "基本",
              "高速入力   +2点 / 打鍵",
              "障害対策   ミス時の負荷軽減",
            ].map((v, i) => (
              <button
                key={v}
                className={"row " + (p.skill === i ? "chosen" : "")}
                disabled={i > 0 && level < 2}
                onClick={() => update({ ...p, skill: i })}
              >
                {v}
                <span>
                  {p.skill === i ? "選択中" : level < 2 ? "Lv.2" : ""}
                </span>
              </button>
            ))}
          </>
        )}
        {tab === tabs[1] &&
          awards.map((a, i) => (
            <div
              key={a}
              className={"row " + (p.awards.includes(a) ? "chosen" : "")}
            >
              {p.awards.includes(a) ? "★" : "☆"} {a}
              <span>{rules[i]}</span>
            </div>
          ))}
        {tab === tabs[2] && (
          <>
            <p>通算 {p.plays} 回　／　直近20回をこのブラウザに保存</p>
            {p.history.map((h, i) => (
              <button key={i} className="row" onClick={() => start(h)}>
                {h.date}　{h.daily ? "デイリー" : gear[h.item]}
                <span>{h.run.score} pt　▶ 再生</span>
              </button>
            ))}
          </>
        )}
        {tab === tabs[3] && (
          <>
            <p>
              英数入力で表示された単語をタイプ。Enter
              は不要です。30秒で10語なら定時退社、15語で伝説のエンジニア。Esc
              で中断できます。
            </p>
            <p>
              連続正解で加点。ミスが続くとDB接続が枯渇し、他のサービスにも障害が広がります。素早く5打鍵でサーバー増設、50コンボで全復旧。
            </p>
            <p>
              完走で20 XP、1単語につき10
              XP。デイリーは端末の日付で出題が変わり、装備・スキルは無効です。
            </p>
            <p>
              ゲームパッドは十字キーで文字を選択、A で開始・決定、B
              で中断。スマホは画面下の英字キーを使えます。
            </p>
            <p>
              監視値・チャットはすべて架空です。リプレイ用にプレイ中の英字と入力時刻を端末内に保存します。
            </p>
          </>
        )}
      </section>
    </div>
  );
}
function App() {
  const s = useGame(),
    { profile: p, run: r, phase, metrics, daily } = s,
    m = metrics.at(-1)!,
    active = phase === "play" || phase === "replay",
    end = phase === "end";
  const word = s.words[r.words % s.words.length],
    item = active || end ? s.item : daily ? 0 : p.item;
  const time = active || end ? s.left : duration(item),
    best = daily ? p.daily[today()] || 0 : p.best;
  const acc = r.hits ? Math.round((100 * r.hits) / (r.errors + r.hits)) : 0;
  return (
    <main>
      <header className="flex justify-between items-center">
        <div className="brand">
          <svg width="38" height="34" viewBox="0 0 19 17" fill="currentColor">
            <path d="M1 1h3v2h2v2h7V3h2V1h3v6h1v7h-2v2H2v-2H0V7h1z" />
            <path fill="#121525" d="M4 8h2v3H4zm9 0h2v3h-2zm-5 3h3v2H8z" />
          </svg>
          FRIDAY<span>DEPLOY</span>
        </div>
        <nav className="flex items-center gap-2">
          {tabs.map((t) => (
            <button key={t} disabled={active} onClick={() => set({ tab: t })}>
              {t}
            </button>
          ))}
          <button
            aria-label="効果音"
            onClick={() => {
              set({ audio: !s.audio });
              tone();
            }}
          >
            {s.audio ? "♪ ON" : "♪ OFF"}
          </button>
        </nav>
      </header>
      <div className="ribbon flex justify-between items-center">
        <div>
          <strong className={m.down ? "red" : ""}>
            ● {m.down ? "INCIDENT" : "PRODUCTION"}
          </strong>
          　<span>ap-northeast-1</span>
        </div>
        <div>
          LV.{1 + Math.floor(p.xp / 100)}　{gear[item]}　
          <b>★ BEST {digits(best)}</b>
        </div>
      </div>
      <div className="layout">
        <aside className="box left">
          <h2>
            <em>⌁</em> Metrics <small>LIVE</small>
          </h2>
          <Chart
            data={metrics}
            label="CPU 使用率"
            name="cpu"
            color="#62edcc"
            unit="%"
          />
          <Chart
            data={metrics}
            label="レイテンシ"
            name="latency"
            color="#b99bff"
            unit="ms"
          />
          <Chart
            data={metrics}
            label="エラー率"
            name="error"
            color="#ff829a"
            unit="%"
          />
          <div className="pods">
            PODS　{m.pods} / 16
            <div className="flex gap-1 mt-2">
              {Array.from({ length: 16 }, (_, i) => (
                <i key={i} className={i < m.pods ? "on" : ""} />
              ))}
            </div>
          </div>
        </aside>
        <section className={"center box " + (m.down ? "danger" : "")}>
          <div className="relative">
            <SceneView tap={s.tap} danger={m.down > 0} />
            <div className="clock">
              FRI　{end ? "18:00" : "17:59"}:
              {String(
                end ? 0 : Math.min(59, 60 - Math.ceil(time / 1000)),
              ).padStart(2, "0")}
            </div>
            {active && (
              <button className="stop" onClick={stop}>
                中断 ×
              </button>
            )}
          </div>
          <div
            className="bar"
            style={{ width: (time / duration(item)) * 100 + "%" }}
          />
          <div className="stats">
            {[
              ["TIME", (Math.ceil(time / 100) / 10).toFixed(1) + "s"],
              ["SCORE", digits(r.score)],
              ["COMBO", r.combo],
              ["WORDS", r.words + "/10"],
            ].map(([k, v]) => (
              <div key={k}>
                {k}
                <b>{v}</b>
              </div>
            ))}
          </div>
          <div className="play">
            {active ? (
              <>
                <p>
                  {phase === "replay"
                    ? "▶ REPLAY"
                    : m.down
                      ? "⚠ 障害発生中！ 正しい入力で復旧"
                      : r.words >= 10
                        ? "定時退社確定！ 15語で伝説へ"
                        : "表示された英単語を入力"}
                </p>
                <div
                  key={s.tap}
                  className={"word " + (s.mistake ? "shake" : "")}
                >
                  <span>{word.slice(0, r.pos)}</span>
                  <u>{word[r.pos]}</u>
                  {word.slice(r.pos + 1)}
                </div>
                <p>
                  正確率 {acc}%　・　ミス {r.errors}　・　最大 {r.max} コンボ
                </p>
                {phase === "play" && (
                  <div className={s.pad ? "gamepad" : "touch"}>
                    {[...(s.pad ? alphabet : "qwertyuiopasdfghjklzxcvbnm")].map(
                      (k, i) => (
                        <button
                          key={k}
                          className={s.pad && i === s.selected ? "chosen" : ""}
                          onClick={() => type(k)}
                        >
                          {k}
                        </button>
                      ),
                    )}
                  </div>
                )}
              </>
            ) : end ? (
              <>
                <h1>{title(r, item)}</h1>
                <p>
                  {r.words}語　正確率 {acc}%　最大 {r.max} コンボ
                </p>
                <strong>{s.unlocked.join(" ／ ")}</strong>
                <div className="flex gap-2 justify-center mt-3">
                  <button className="primary" onClick={() => start()}>
                    再挑戦
                  </button>
                  <button onClick={share}>画像保存</button>
                  <button onClick={stop}>戻る</button>
                </div>
              </>
            ) : (
              <>
                <h1>
                  金曜デプロイ<span>！</span>
                </h1>
                <p>{time / 1000}秒で10単語を打って、猫を定時に帰そう。</p>
                <div className="modes">
                  {["通常モード", "デイリー"].map((v, i) => (
                    <button
                      key={v}
                      className={daily === !!i ? "chosen" : ""}
                      onClick={() => set({ daily: !!i })}
                    >
                      {v}
                    </button>
                  ))}
                </div>
                <button
                  disabled={!s.ready}
                  className="primary"
                  onClick={() => start()}
                >
                  ▶　ゲーム開始　<kbd>SPACE</kbd>
                </button>
              </>
            )}
          </div>
        </section>
        <aside className="right flex flex-col gap-4">
          <div className="box">
            <h2>
              <em>#</em> incident-room
            </h2>
            {s.chat.map(([name, line], i) => (
              <div className="message" key={i}>
                <div className={"avatar " + name}>{name.slice(0, 1)}</div>
                <div>
                  <b>{name}</b>
                  <p>{line}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="box grow">
            <h2>
              <em>◈</em> Services <small>{6 - m.down}/6</small>
            </h2>
            {services.map((a, i) => (
              <div className="service" key={a}>
                {a}
                <strong className={i < m.down ? "red" : ""}>
                  {i < m.down ? "● DOWN" : "● OK"}
                </strong>
              </div>
            ))}
          </div>
        </aside>
      </div>
      <div className="terminal box">
        <h2>{end ? "≡ Postmortem" : ">_ Terminal"}</h2>
        <div>
          {end ? (
            <>
              <div>
                影響　最大 {s.peak} サービス停止　／　入力ミス {r.errors} 回
              </div>
              <div>
                {s.peak
                  ? "DB接続の枯渇を検知。連続ミスに注意。"
                  : "サービス停止なし。"}
                {r.words < 10
                  ? "次回はあと" + (10 - r.words) + "語で目標達成。"
                  : "目標達成！"}
              </div>
            </>
          ) : (
            s.logs.map((l, i) => <div key={i}>{l}</div>)
          )}
        </div>
      </div>
      <footer>
        {s.offlineError ? "オフライン機能が使えません。 " : ""}
        {s.warn
          ? "保存できないため、記録はこのタブのみ有効です。"
          : daily
            ? "DAILY　" + today() + "　 /　装備・スキル無効"
            : "英数入力でプレイ　 /　ESC で中断　 /　15語で伝説のエンジニア"}
      </footer>
      {s.tab && <Panel />}
    </main>
  );
}
window.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const s = useGame.getState();
  if (s.tab) {
    if (e.key === "Escape") set({ tab: "" });
    return;
  }
  if (e.code === "Space") {
    e.preventDefault();
    start();
  } else if (e.key === "Escape" && s.phase !== "idle") stop();
  else if (e.key.length === 1) type(e.key.toLowerCase());
});
createRoot(document.getElementById("root")!).render(<App />);
load().then((profile) => set({ profile, ready: true }));
requestAnimationFrame(poll);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => set({ offlineError: true }));
