export function random(seed: number) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export const groups = [
  "git pr bug api test jira push code log fix node ssh app",
  "deploy merge cache cloud docker react build query commit branch review server python ticket",
  "rollback kubernetes incident database pipeline conflict frontend backend timeout release monitor hotfix postgres terraform",
];
export function deck(seed: number) {
  const rng = random(seed);
  return groups.flatMap((group, i) =>
    Array.from({ length: i === 2 ? 20 : 1 }, () => {
      const list = group.split(" ");
      for (let j = list.length - 1; j > 0; j--) {
        const k = Math.floor(rng() * (j + 1));
        [list[j], list[k]] = [list[k], list[j]];
      }
      return list.slice(0, [3, 7, 99][i]);
    }).flat(),
  );
}
export const gear = [
  "標準装備",
  "HHKB",
  "エナジードリンク",
  "LGTM",
  "金曜の本番DB",
  "有給休暇",
  "CTOの承認",
];
export const effects = [
  "通常ルール",
  "得点 +15%",
  "制限時間 +5秒",
  "最初のミスを無効化",
  "初期負荷3倍・得点2倍",
  "必ず定時退社",
  "障害をすべて無効化",
];
export const initial = () => ({
  words: 0,
  pos: 0,
  score: 0,
  combo: 0,
  max: 0,
  errors: 0,
  hits: 0,
  streak: 0,
  worst: 0,
  shield: false,
  clearAt: 0,
});
export type Run = ReturnType<typeof initial>;
export function hit(
  r: Run,
  key: string,
  word: string,
  t: number,
  item: number,
  skill: number,
) {
  const s = { ...r };
  if (word[r.pos] !== key) {
    if (item === 3 && !r.shield) {
      s.shield = true;
      return s;
    }
    s.combo = 0;
    s.errors++;
    s.worst = Math.max(s.worst, ++s.streak);
    return s;
  }
  s.hits++;
  s.streak = 0;
  s.max = Math.max(s.max, ++s.combo);
  const done = ++s.pos === word.length;
  if (done) {
    s.words++;
    s.pos = 0;
    if (s.words === 10) s.clearAt = t;
  }
  s.score += Math.round(
    (10 + Math.min(s.combo - 1, 20) + (done ? 50 : 0) + (skill === 1 ? 2 : 0)) *
      (item === 1 ? 1.15 : item === 4 ? 2 : 1),
  );
  return s;
}
export const services = [
  "PostgreSQL",
  "注文 API",
  "決済 API",
  "Redis",
  "認証 API",
  "Gateway",
];
export function simulation(item: number) {
  let load = item === 4 ? 72 : 24,
    pods = 4,
    previous = -1000,
    burst = 0;
  return (
    time: number,
    ok: boolean,
    combo: number,
    streak: number,
    skill: number,
  ) => {
    burst = ok ? (time - previous < 225 ? burst + 1 : 1) : 0;
    previous = time;
    let event = "";
    if (burst === 5 && pods < 16) {
      pods += 2;
      burst = 0;
      event = "Autoscale → " + pods + " pods";
    }
    load = Math.max(
      0,
      Math.min(
        100,
        load + (ok ? -(1 + pods / 8) : skill === 2 ? 12 : 22 + streak * 2),
      ),
    );
    if (ok && combo % 50 === 0) {
      load = 0;
      event = "全サービス復旧";
    }
    if (item === 6) load = 0;
    const down = Math.max(0, Math.floor((load - 40) / 10) + 1);
    return {
      cpu: Math.min(100, Math.round(18 + load * 0.8)),
      latency: Math.round(42 + load ** 2 * 0.49),
      error: Math.max(0, Math.round((load - 35) * 0.9)),
      pods,
      down: Math.min(6, down),
      event,
    };
  };
}
export type Metric = ReturnType<ReturnType<typeof simulation>>;
export type RecordData = {
  custom?: string[];
  match?: boolean;
  seed: number;
  item: number;
  skill: number;
  keys: [number, string][];
  date: string;
  daily: boolean;
  run: Run;
};
export const duration = (item: number) => (item === 2 ? 35000 : 30000);
export const title = (r: Run, item: number) =>
  r.words >= 15
    ? "伝説のエンジニア"
    : r.words >= 10 || item === 5
      ? "定時退社！"
      : "残業にゃ…";
