import { it, expect } from "vitest";
import { defaults } from "../src/model";
import { rollover, plan, start, dayFor, nextWake } from "../src/state";
import {
  timer,
  remaining,
  toggle,
  extend,
  mmss,
  MINUTE as m,
} from "../src/timer";
import {
  takeBreak,
  finish,
  resolve,
  advance,
  tick,
  resumePrevious,
} from "../src/session";
const t = new Date(2026, 4, 6, 18).getTime();
function fixture() {
  const data = defaults();
  plan(data, t);
  const d = dayFor(data, t);
  for (const task of d.tasks) {
    task.title = task.slot;
    task.plannedMinutes = 1;
  }
  start(d, t);
  return { data, d };
}
it("pauses and extends in either state without counting idle time", () => {
  const clock = timer(1, t);
  toggle(clock, t + 2000);
  extend(clock, 10);
  expect(remaining(clock, t + 100 * m)).toBe(11 * m - 2000);
  toggle(clock, t + 100 * m);
  extend(clock, 10);
  expect(mmss(remaining(clock, t + 101 * m))).toBe("19:58");
  expect(mmss(1001)).toBe("00:02");
});
it("waits for a decision after sleep and never assumes success", () => {
  const { data, d } = fixture();
  expect(nextWake(data, t)).toBe(t + m);
  expect(tick(d, t + 10 * m, 5)).toBe("break");
  expect(d.tasks[0].actualMinutes).toBe(1);
  expect(tick(d, t + 20 * m, 5)).toBeUndefined();
  advance(d, t + 20 * m);
  expect(d.active).toBe(0);
  resolve(d, "carried", t + 21 * m);
  expect(d.active).toBe(1);
  expect(d.tasks[0].status).toBe("carried");
});
it("credits only focus, including 15-minute return", () => {
  const { d } = fixture();
  takeBreak(d, t + 30000, 5, true);
  resumePrevious(d, t + m);
  expect(d.timer?.endsAt).toBe(t + 16 * m);
  toggle(d.timer!, t + 2 * m);
  finish(d, t + 4 * m);
  expect(d.tasks[0].actualMinutes).toBe(1.5);
  expect(d.tasks.every((x) => x.status === "carried")).toBe(true);
});
it("credits only time before midnight, carries unfinished work and keeps its original date", () => {
  const { data, d } = fixture();
  const night = new Date(2026, 4, 6, 23, 59, 42).getTime();
  d.timer = timer(1, night);
  rollover(data, night + 10 * m);
  expect(d.tasks[0].actualMs).toBe(18000);
  expect(d.status).toBe("done");
  expect(d.summary).toBe(false);
  expect(d.tasks.map((t) => t.status)).toEqual([
    "carried",
    "carried",
    "carried",
  ]);
  expect(Object.keys(data.days)).toEqual(["2026-05-06"]);
});
it("does not re-open a paused timer from the tray", () => {
  const { data, d } = fixture();
  toggle(d.timer!, t + 2000);
  expect(tick(d, t + 30 * m, 5)).toBeUndefined();
  expect(nextWake(data, t + 30 * m)).toBe(new Date(2026, 4, 7).getTime());
});
it("runs 1/1/1 with timed break, skip, dropped and final decision", () => {
  const { d } = fixture();
  tick(d, t + m, 1);
  resolve(d, "dropped", t + m);
  expect(tick(d, t + 2 * m - 1, 1)).toBeUndefined();
  expect(tick(d, t + 2 * m, 1)).toBe("next");
  takeBreak(d, t + 3 * m, 1, true);
  advance(d, t + 3 * m);
  tick(d, t + 4 * m, 1);
  resolve(d, "done", t + 4 * m);
  expect(d.tasks.map((t) => t.status)).toEqual(["dropped", "done", "done"]);
  expect(d.status).toBe("done");
  expect(d.timer).toBeUndefined();
});
