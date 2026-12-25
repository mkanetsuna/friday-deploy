import { useGame } from "./store";
import { create } from "zustand";
export const useMatch = create(() => ({
  live: false,
  opponent: 0,
  words: 0,
  coop: false,
  done: false,
}));
export function Banner() {
  const m = useMatch(),
    r = useGame((s) => s.run),
    phase = useGame((s) => s.phase);
  if (!m.live) return null;
  return (
    <div className="match">
      {m.coop
        ? "協力　合計 " + (r.words + m.words) + " / 20 語"
        : "対戦　相手 " + m.opponent + " pt"}
      　
      {phase === "end"
        ? m.done
          ? m.coop
            ? r.words + m.words >= 20
              ? "共同復旧！"
              : "未復旧"
            : r.score === m.opponent
              ? "引き分け"
              : r.score > m.opponent
                ? "勝利！"
                : "敗北"
          : "相手の終了待ち"
        : ""}
    </div>
  );
}
