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
import { Banner } from "./Match";
import { Desktop } from "./Desktop";
import { useDesk, launch } from "./windows";
import { useCluster } from "./cluster";
const set = useGame.setState;
const digits = (n: number) => n.toLocaleString("en-US");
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
              下のドックから各アプリを開けます。タイトルバーをドラッグして移動、右下をドラッグしてサイズ変更。初代は
              Browser にあります。
            </p>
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
  const outage = useCluster(
    (s) => s.chaos > 0 || s.rows.some((p) => p.status !== "Running"),
  );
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
    <>
      <Desktop tabs={tabs}>
        {" "}
        <section className={"center box " + (m.down || outage ? "danger" : "")}>
          <div className="relative">
            <SceneView tap={s.tap} danger={m.down > 0 || outage} />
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
          <Banner />
          <div className="play">
            {active ? (
              <>
                <p>
                  {phase === "replay"
                    ? "▶ REPLAY"
                    : m.down || outage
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
                  {s.match ? (
                    <button
                      className="primary"
                      onClick={() => {
                        stop();
                        launch(14);
                      }}
                    >
                      Link に戻る
                    </button>
                  ) : (
                    <button
                      className="primary"
                      onClick={() =>
                        start(undefined, s.practice ? s.words : undefined)
                      }
                    >
                      再挑戦
                    </button>
                  )}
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
        <div className="statusline">
          <span>
            LV.{1 + Math.floor(p.xp / 100)}　{gear[item]}
          </span>
          <b>★ BEST {digits(best)}</b>
        </div>
        {end && (
          <div className="report">
            障害報告　最大 {s.peak} サービス停止 ／ ミス {r.errors} 回<br />
            {s.peak
              ? "DB接続の枯渇を検知。連続ミスに注意。"
              : "サービス停止なし。"}
          </div>
        )}
        {s.warn && <p>保存できません。記録はこのタブのみ有効です。</p>}
        {s.offlineError && <p>オフライン機能が使えません。</p>}
      </Desktop>
      {s.tab && <Panel />}
    </>
  );
}
window.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (
    (e.target as HTMLElement).closest(
      "input,textarea,select,[contenteditable]",
    ) ||
    e.isComposing
  )
    return;
  const s = useGame.getState();
  if (s.tab) {
    if (e.key === "Escape") set({ tab: "" });
    return;
  }
  if (useDesk.getState().order.at(-1) !== 0) return;
  if (e.code === "Space") {
    e.preventDefault();
    if (!s.match && !s.practice) start();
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
