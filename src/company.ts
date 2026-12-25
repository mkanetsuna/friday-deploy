import { create } from "zustand";
import { useCluster } from "./cluster";
import type { Run } from "./game";
const initial = {
  days: 0,
  skill: 0,
  stress: 12,
  sleep: 8,
  rating: 50,
  leave: 10,
  role: "",
  income: 380,
  loss: 0,
  closed: 0,
  merged: 0,
  meetings: ["朝会", "障害ふりかえり"],
  declined: 0,
  review: 0,
  notes: "",
  draft: '{\n  "replicas": 4,\n  "canary": 20\n}',
};
let restored = initial;
try {
  restored = { ...initial, ...JSON.parse(localStorage.fridayCompany || "{}") };
} catch {}
export const useOffice = create(() => restored);
useOffice.subscribe((v) => {
  try {
    localStorage.fridayCompany = JSON.stringify(v);
  } catch {}
});
export const patch = useOffice.setState;
export const role = (s: typeof initial) =>
  s.skill >= 150 && s.role
    ? "創業者"
    : s.skill >= 100 && s.role
      ? "CTO"
      : s.role ||
        (s.skill >= 35 ? "シニア" : s.skill >= 12 ? "ジュニア" : "新卒");
export function work(r: Run) {
  const s = useOffice.getState(),
    pass = r.words >= 10,
    loss = useCluster.getState().loss;
  const skill = s.skill + Math.min(15, r.words) + 1,
    stress = Math.min(
      100,
      Math.max(0, s.stress + (pass ? -3 : 8) + r.errors + s.meetings.length),
    );
  const rating = Math.max(
    0,
    Math.min(100, s.rating + (pass ? 6 : -2) - Math.floor(loss / 10000)),
  );
  patch({
    days: s.days + 1,
    skill,
    rating,
    stress,
    sleep: Math.max(3, 8 - Math.floor(stress / 20)),
    income: Math.max(300, 280 + rating * 2 + skill * 3 + (s.role ? 150 : 0)),
    loss: s.loss + loss,
    meetings: [...s.meetings, "進捗確認 #" + (s.days + 1)].slice(-12),
  });
}
