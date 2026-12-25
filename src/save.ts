import type { RecordData } from "./game";
export type Profile = {
  xp: number;
  best: number;
  plays: number;
  awards: string[];
  history: RecordData[];
  item: number;
  skill: number;
  daily: Record<string, number>;
};
export const empty: Profile = {
  xp: 0,
  best: 0,
  plays: 0,
  awards: [],
  history: [],
  item: 0,
  skill: 0,
  daily: {},
};
export const awards = [
  "本番は検証環境",
  "Push and Pray",
  "カフェイン中毒",
  "仕様です",
  "10x Engineer",
  "深夜対応",
  "退職代行",
  "オートヒーリング",
];
export const rules = [
  "初回完走",
  "残り1秒以内で10語達成",
  "同じタブで10回完走",
  "10連続ミス",
  "ノーミスで10語達成",
  "午前3時台に完走",
  "開始直後3秒以内に中断",
  "50コンボ達成",
];
export async function load() {
  try {
    empty.best = Number(localStorage.fridayBest) || 0;
  } catch {}
  try {
    return await new Promise<Profile>((resolve, reject) => {
      const req = indexedDB.open("friday-deploy", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("data");
      req.onerror = reject;
      req.onsuccess = () => {
        db = req.result;
        const get = db.transaction("data").objectStore("data").get("profile");
        get.onsuccess = () => resolve(get.result || empty);
        get.onerror = reject;
      };
    });
  } catch {
    return empty;
  }
}
let db: IDBDatabase | undefined;
export function save(profile: Profile, fail: () => void) {
  try {
    localStorage.fridayBest = profile.best;
    localStorage.fridayAwards = JSON.stringify(profile.awards);
  } catch {}
  try {
    if (!db) return fail();
    const tx = db.transaction("data", "readwrite");
    tx.onabort = fail;
    tx.objectStore("data").put(profile, "profile");
  } catch {
    fail();
  }
}
