import { useMemo, useState } from "react";
import { deck, hit, initial, type RecordData } from "./game";
import { useGame, start } from "./store";
import { runSQL } from "./sql";
export function analyze(history: RecordData[]) {
  const misses: Record<string, number> = {},
    intervals = [0, 0, 0, 0],
    days = Array.from({ length: 7 }, () => [] as number[]),
    rows = [] as {
      word: string;
      accuracy: number;
      duration_ms: number;
      day: string;
    }[];
  for (const h of history) {
    const words = deck(h.seed);
    let r = initial(),
      since = 0,
      errors = 0,
      prev = 0;
    days[new Date(h.date + "T12:00").getDay()].push(h.run.score);
    for (const [t, k] of h.keys) {
      const word = words[r.words % words.length],
        letter = word[r.pos];
      if (k !== letter) {
        misses[letter] = (misses[letter] || 0) + 1;
        errors++;
      }
      if (prev) intervals[Math.min(3, Math.floor((t - prev) / 150))]++;
      prev = t;
      const next = hit(r, k, word, t, h.item, h.skill);
      if (next.words > r.words) {
        rows.push({
          word,
          accuracy: Math.round((100 * word.length) / (word.length + errors)),
          duration_ms: Math.round(t - since),
          day: h.date,
        });
        since = t;
        errors = 0;
      }
      r = next;
    }
  }
  const scores = history.map((h) => h.run.score).reverse(),
    n = scores.length,
    avg = scores.reduce((a, b) => a + b, 0) / n;
  const slope =
    scores.reduce((a, b, i) => a + (i - (n - 1) / 2) * (b - avg), 0) /
    ((n * (n * n - 1)) / 12);
  return {
    misses,
    rows,
    intervals,
    days,
    prediction:
      n > 1
        ? Math.max(0, Math.round(avg + (slope * (n + 1)) / 2))
        : "2回以上で表示",
  };
}
export default function Analytics() {
  const history = useGame((s) => s.profile.history);
  const { misses, rows, intervals, days, prediction } = useMemo(
    () => analyze(history),
    [history],
  );
  const [sql, edit] = useState(
      "SELECT word, count(*) AS attempts, round(avg(accuracy),1) AS accuracy, round(avg(duration_ms)) AS ms FROM typing_history GROUP BY word ORDER BY accuracy, ms DESC",
    ),
    [result, out] = useState(""),
    [busy, set] = useState(false);
  const weak = [
    ...new Set(
      [...rows]
        .sort(
          (a, b) => a.accuracy - b.accuracy || b.duration_ms - a.duration_ms,
        )
        .map((v) => v.word),
    ),
  ].slice(0, 8);
  return (
    <div className="tool">
      <h3>CatSQL　/　直近{history.length}回の打鍵分析</h3>
      <p>次回スコア予測（線形回帰）　{prediction}</p>
      {["qwertyuiop", "asdfghjkl", "zxcvbnm"].map((line) => (
        <div className="keys" key={line}>
          {[...line].map((k) => (
            <span
              key={k}
              style={{
                background:
                  "rgba(245,95,70," +
                  Math.min(0.9, 0.07 + (misses[k] || 0) * 0.21) +
                  ")",
              }}
            >
              {k}
              <br />
              {misses[k] || 0}
            </span>
          ))}
        </div>
      ))}
      <p>キーごとのミス回数　／　打鍵間隔の分布</p>
      {intervals.map((v, i) => (
        <div key={i}>
          {["0–149", "150–299", "300–449", "450+"][i]} ms　
          <progress value={v} max={Math.max(1, ...intervals)} />　{v}
        </div>
      ))}
      <p>
        曜日別平均　
        {days
          .map(
            (d, i) =>
              "日月火水木金土"[i] +
              (d.length
                ? Math.round(d.reduce((a, b) => a + b) / d.length)
                : "—"),
          )
          .join("　")}
      </p>
      <button disabled={!weak.length} onClick={() => start(undefined, weak)}>
        苦手単語で練習
      </button>{" "}
      {weak.join(" · ") || "まず1語以上打って完走してください。"}
      <h3>DuckDB-Wasm</h3>
      <p>
        typing_history（word, accuracy, duration_ms,
        day）　初回は約34MBを取得します。
      </p>
      <textarea
        aria-label="SQL"
        value={sql}
        onChange={(e) => edit(e.target.value)}
      />
      <button
        disabled={busy}
        onClick={async () => {
          set(true);
          try {
            out(await runSQL(rows, sql));
          } catch (e) {
            out(String(e));
          } finally {
            set(false);
          }
        }}
      >
        {busy ? "処理中…" : "SQL 実行"}
      </button>
      {result && <pre>{result}</pre>}
    </div>
  );
}
