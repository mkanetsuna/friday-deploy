import { telemetry, resetCluster } from "./cluster";
import { work } from "./company";
import { create } from "zustand";
import {
  initial,
  deck,
  hit,
  duration,
  services,
  type RecordData,
  type Metric,
} from "./game";
import { empty, save, awards, type Profile } from "./save";
const rng = (i: number) =>
  Math.round(Math.sin(i * 14) * 5 + Math.cos(i * 3) * 3);
const base = Array.from({ length: 45 }, (_, i) => ({
  cpu: 36 + rng(i),
  latency: 126 + 3 * rng(i + 2),
  error: i % 9 === 1 ? 1 : 0,
  pods: 4,
  down: 0,
  event: "",
}));
const messages = [
  ["PM", "今からデプロイできる？"],
  ["SRE", "監視、入ってます 👀"],
  ["CTO", "定時までに頼むよ！"],
];
const logs = [
  "$ deploy --env production",
  "✓ Connected to cluster  ap-northeast-1",
  "› Waiting for input…",
];
const initialState = {
  profile: empty,
  ready: false,
  warn: false,
  offlineError: false,
  phase: "idle" as "idle" | "play" | "replay" | "end",
  tab: "",
  daily: false,
  match: false,
  practice: false,
  audio: false,
  run: initial(),
  words: deck(12),
  left: 30000,
  tap: -1000,
  mistake: false,
  metrics: base,
  chat: messages,
  logs,
  item: 0,
  skill: 0,
  unlocked: [] as string[],
  peak: 0,
  pad: false,
  selected: 0,
};
export const useGame = create(() => initialState);
const get = useGame.getState,
  set = useGame.setState;
let ctx: AudioContext | undefined;
export function tone(bad = false, win = false) {
  if (!get().audio) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = bad ? "triangle" : "sine";
    o.frequency.value = bad ? 175 : win ? 840 : 530;
    o.frequency.exponentialRampToValueAtTime(
      bad ? 70 : win ? 1250 : 280,
      ctx.currentTime + 0.06,
    );
    g.gain.value = 0.08;
    g.gain.exponentialRampToValueAtTime(
      0.0001,
      ctx.currentTime + (bad ? 0.25 : 0.11),
    );
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.26);
  } catch {}
}
export function update(profile: Profile) {
  set({ profile });
  save(profile, () => set({ warn: true }));
}
export function today() {
  const d = new Date();
  return (
    d.getFullYear() +
    "-" +
    String(d.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(d.getDate()).padStart(2, "0")
  );
}
let worker: Worker,
  startTime = 0,
  record: RecordData,
  cursor = 0,
  frame = 0,
  sessions = 0;
export const alphabet = "abcdefghijklmnopqrstuvwxyz";
export function start(
  replay?: RecordData,
  practice?: string[],
  matchSeed?: number,
) {
  const s = get();
  if (!s.ready || s.phase === "play" || s.phase === "replay") return;
  const daily = matchSeed != null || (replay?.daily ?? (s.daily && !practice)),
    date = today();
  record = replay ?? {
    date,
    daily,
    custom: practice,
    match: matchSeed != null,
    seed:
      matchSeed ??
      (daily
        ? Number(date.replaceAll("-", ""))
        : Math.floor(Math.random() * 2 ** 32)),
    keys: [],
    item: daily || practice ? 0 : s.profile.item,
    skill: daily || practice ? 0 : s.profile.skill,
    run: initial(),
  };
  const { item, skill, seed } = record;
  set({
    phase: replay ? "replay" : "play",
    item,
    skill,
    match: !!record.match,
    practice: !!record.custom,
    daily: record.match ? false : daily,
    tab: "",
    run: initial(),
    words: record.custom ?? deck(seed),
    left: duration(item),
    metrics: base,
    chat: messages,
    logs,
    unlocked: [],
    peak: 0,
    mistake: false,
    selected: 0,
  });
  resetCluster(true);
  worker?.terminate();
  worker = new Worker(new URL("./worker.ts", import.meta.url), {
    type: "module",
  });
  worker.postMessage({ reset: true, item });
  worker.onmessage = ({ data: m }: { data: Metric }) => {
    telemetry.next(m);
    const s = get(),
      prev = s.metrics.at(-1)!.down;
    const event =
      m.event ||
      (m.down > prev
        ? services[m.down - 1] + " 接続失敗"
        : m.down < prev
          ? services[m.down] + " 復旧"
          : "");
    const msg =
      m.down > prev
        ? ["SRE", m.down > 2 ? "障害が波及中！" : "DBの接続が足りない！"]
        : prev && !m.down
          ? ["SRE", "全サービス正常です！"]
          : m.event.startsWith("Auto")
            ? ["BOT", m.event]
            : null;
    set({
      metrics: [...s.metrics.slice(1), m],
      peak: Math.max(s.peak, m.down),
      ...(msg ? { chat: [...s.chat.slice(-2), msg] } : {}),
      ...(event ? { logs: [...s.logs.slice(-2), "› " + event] } : {}),
    });
  };
  cursor = 0;
  startTime = performance.now();
  tone();
  frame = requestAnimationFrame(tick);
}
function tick() {
  const s = get(),
    elapsed = performance.now() - startTime;
  if (s.phase === "replay")
    while (cursor < record.keys.length && record.keys[cursor][0] <= elapsed) {
      const [t, k] = record.keys[cursor++];
      apply(k, t);
    }
  const left = Math.max(0, duration(s.item) - elapsed);
  if (!left) {
    finish();
    return;
  }
  if (s.left - left > 35) set({ left });
  frame = requestAnimationFrame(tick);
}
function apply(key: string, time: number) {
  const s = get(),
    word = s.words[s.run.words % s.words.length];
  const r = hit(s.run, key, word, time, s.item, s.skill),
    bad = r.errors > s.run.errors;
  worker.postMessage({
    time,
    ok: !bad,
    combo: r.combo,
    streak: r.streak,
    skill: s.skill,
  });
  tone(bad, r.words > s.run.words);
  set({
    run: r,
    tap: performance.now(),
    mistake: bad,
    ...(r.words > s.run.words
      ? {
          logs: [...s.logs.slice(-2), "✓ " + word + "  completed"],
          ...(r.words === 10
            ? { chat: [...s.chat.slice(-2), ["PM", "お疲れさま！帰ろう！"]] }
            : {}),
        }
      : {}),
  });
}
export function type(key: string) {
  const s = get(),
    time = performance.now() - startTime;
  if (s.phase !== "play" || time >= duration(s.item) || !/^[a-z]$/.test(key))
    return;
  record.keys.push([time, key]);
  apply(key, time);
}
export function stop() {
  cancelAnimationFrame(frame);
  resetCluster();
  worker?.terminate();
  const s = get(),
    p = s.profile;
  if (
    s.phase === "play" &&
    performance.now() - startTime < 3000 &&
    !p.awards.includes(awards[6])
  )
    update({ ...p, awards: [...p.awards, awards[6]] });
  set({
    phase: "idle",
    match: false,
    practice: false,
    run: initial(),
    left: 30000,
    metrics: base,
    logs,
    chat: messages,
    mistake: false,
  });
}
function finish() {
  const s = get(),
    r = s.run,
    p = s.profile;
  set({ phase: "end", left: 0 });
  if (s.phase === "replay") {
    set({ unlocked: ["リプレイ終了 · 記録対象外"] });
    return;
  }
  if (record.custom || record.match) {
    set({ unlocked: [record.custom ? "トレーニング完了" : "通信プレイ終了"] });
    return;
  }
  work(r);
  record.run = r;
  const flags = [
    true,
    r.clearAt >= duration(s.item) - 1000,
    ++sessions >= 10,
    r.worst >= 10,
    r.words >= 10 && !r.errors,
    new Date().getHours() === 3,
    false,
    r.max >= 50,
  ];
  const unlocked = awards.filter((a, i) => flags[i] && !p.awards.includes(a));
  set({ unlocked });
  update({
    ...p,
    xp: p.xp + r.words * 10 + 20,
    plays: p.plays + 1,
    best: Math.max(p.best, r.score),
    awards: [...p.awards, ...unlocked],
    history: [record, ...p.history].slice(0, 20),
    daily: s.daily
      ? {
          ...p.daily,
          [record.date]: Math.max(r.score, p.daily[record.date] || 0),
        }
      : p.daily,
  });
}
let prior: number[] = [];
export function poll() {
  const pad = navigator.getGamepads?.()?.find((p) => p?.connected);
  const s = get();
  if (!!pad !== s.pad) set({ pad: !!pad });
  if (pad) {
    const down = pad.buttons
      .map((b, i) => (b.pressed ? i : -1))
      .filter((i) => i >= 0);
    for (const b of down.filter((i) => !prior.includes(i))) {
      if (s.tab) {
        if (b === 1) set({ tab: "" });
        continue;
      }
      if (s.phase === "play" || s.phase === "replay") {
        if (b === 1) stop();
        if (b === 0) type(alphabet[s.selected]);
        if (b >= 12 && b <= 15)
          set({ selected: (s.selected + [19, 7, 25, 1][b - 12]) % 26 });
      } else if (b === 0 || b === 9) start();
    }
    prior = down;
  }
  requestAnimationFrame(poll);
}
