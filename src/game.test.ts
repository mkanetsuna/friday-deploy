import { it, expect } from "vitest";
import { deck, hit, initial, simulation, title } from "./game";
it("reproduces daily challenges", () => {
  expect(deck(123)).toEqual(deck(123));
  expect(deck(123)).not.toEqual(deck(345));
});
it("propagates database outages and recovers at 50", () => {
  const step = simulation(0);
  expect(step(100, false, 0, 1, 0).down).toBe(1);
  expect(step(200, false, 0, 2, 0).down).toBeGreaterThan(1);
  expect(step(300, true, 50, 0, 0).down).toBe(0);
});
it("scales on fast bursts", () => {
  const step = simulation(0);
  for (let i = 1; i < 5; i++) step(i * 100, true, i, 0, 0);
  expect(step(500, true, 5, 0, 0).pods).toBe(6);
});
it("blocks only the first mistake with LGTM", () => {
  const a = hit(initial(), "z", "a", 0, 3, 0);
  expect(a.errors).toBe(0);
  expect(hit(a, "z", "a", 1, 3, 0).errors).toBe(1);
});
it("clears at ten words", () => {
  let r = initial();
  for (const w of deck(1).slice(0, 10))
    for (const k of w) r = hit(r, k, w, 100, 0, 0);
  expect(title(r, 0)).toBe("定時退社！");
});
import * as fc from "fast-check";
it("keeps metrics within limits for random input", () => {
  fc.assert(
    fc.property(
      fc.array(fc.boolean(), { minLength: 20, maxLength: 120 }),
      (keys) => {
        const step = simulation(0);
        let streak = 0,
          combo = 0;
        keys.forEach((ok, i) => {
          combo = ok ? combo + 1 : 0;
          streak = ok ? 0 : streak + 1;
          const m = step(i * 90, ok, combo, streak, 0);
          if (
            m.cpu < 0 ||
            m.cpu > 100 ||
            m.pods < 4 ||
            m.pods > 16 ||
            m.down < 0 ||
            m.down > 6 ||
            m.error < 0 ||
            m.error > 100
          )
            throw Error("metric out of range");
        });
      },
    ),
    { seed: 20261225 },
  );
});
it("grants leave and distinguishes 15 words", () => {
  expect(title(initial(), 5)).toBe("定時退社！");
  expect(title({ ...initial(), words: 15 }, 0)).toBe("伝説のエンジニア");
  expect(title({ ...initial(), words: 9 }, 0)).toBe("残業にゃ…");
});
import { duration, gear, effects, services } from "./game";
it("keeps equipment, simulation labels and countdowns aligned", () => {
  expect(gear.length).toBe(7);
  expect(effects.length).toBe(7);
  expect(gear.every(Boolean) && effects.every(Boolean)).toBe(true);
  expect(services).toEqual([
    "PostgreSQL",
    "注文 API",
    "決済 API",
    "Redis",
    "認証 API",
    "Gateway",
  ]);
  expect(duration(2)).toBe(35000);
  expect(duration(1)).toBe(30000);
});
it("applies combo cap, skill and equipment bonuses", () => {
  for (const [item, skill, expected] of [
    [0, 0, 60],
    [1, 0, 69],
    [4, 0, 120],
    [0, 1, 62],
  ]) {
    const r = hit(initial(), "a", "a", 15, item, skill);
    expect(r.score).toBe(expected);
    expect(r.combo).toBe(1);
    expect(r.pos).toBe(0);
  }
  let r = initial();
  for (let i = 0; i < 30; i++) r = hit(r, "a", "a", i + 1, 0, 0);
  expect(r.clearAt).toBe(10);
  expect(r.max).toBe(30);
  expect(r.score).toBe(2190);
  for (let i = 0; i < 6; i++) r = hit(r, "b", "a", i + 31, 0, 0);
  expect(r).toMatchObject({
    combo: 0,
    errors: 6,
    worst: 6,
    hits: 30,
    words: 30,
  });
});
it("checks autoscale boundary, retries, and recovery", () => {
  const step = simulation(0);
  expect(step(0, false, 0, 1, 0)).toEqual({
    cpu: 56,
    latency: 1171,
    error: 12,
    pods: 4,
    down: 1,
    event: "",
  });
  expect(step(1, false, 0, 2, 0).down).toBe(4);
  expect(step(3, false, 0, 3, 0).down).toBe(6);
  expect(step(5, true, 50, 0, 0)).toEqual({
    cpu: 18,
    latency: 42,
    error: 0,
    pods: 4,
    down: 0,
    event: "全サービス復旧",
  });
  expect(simulation(4)(0, false, 0, 1, 0).down).toBe(6);
  expect(simulation(6)(0, false, 0, 1, 0).down).toBe(0);
  expect(simulation(0)(0, false, 0, 1, 2).down).toBe(0);
  for (const gap of [224, 225]) {
    const f = simulation(0);
    for (let i = 1; i < 5; i++) expect(f(i * gap, true, i, 0, 0).pods).toBe(4);
    expect(f(5 * gap, true, 5, 0, 0).event).toBe(
      gap === 224 ? "Autoscale → 6 pods" : "",
    );
  }
});
