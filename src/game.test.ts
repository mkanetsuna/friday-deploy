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
