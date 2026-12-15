import type { Day, Task } from "./model";
import { timer, remaining, MINUTE } from "./timer";

export const current = (d: Day) => d.tasks[d.active!];
export const next = (d: Day) => d.tasks.find((t) => t.status === "pending");
export const spent = (t: Task) => t.actualMs ?? t.actualMinutes * MINUTE;

function stopClock(d: Day, now: number) {
  if (!d.timer) return;
  const t = current(d);
  t.actualMs = spent(t) + (d.timer.budgetMs - remaining(d.timer, now));
  t.actualMinutes = Number((t.actualMs / MINUTE).toFixed(3));
  delete d.timer;
}
export function finish(d: Day, now: number) {
  stopClock(d, now);
  for (const t of d.tasks)
    if (t.status === "pending" || t.status === "doing") t.status = "carried";
  delete d.active;
  delete d.breakUntil;
  d.status = "done";
  d.summary = true;
  d.endedAt = new Date(now).toISOString();
}
export function begin(d: Day, index: number, now: number, extra?: number) {
  delete d.breakUntil;
  d.active = index;
  const t = current(d);
  t.status = "doing";
  d.timer = timer(extra ?? t.plannedMinutes, now);
}
export function advance(d: Day, now: number) {
  if (d.breakUntil === undefined || current(d).status === "doing") return;
  const index = d.tasks.findIndex((t) => t.status === "pending");
  if (index < 0) finish(d, now);
  else begin(d, index, now);
}
export function resolve(
  d: Day,
  status: "done" | "carried" | "dropped",
  now: number,
) {
  if (d.breakUntil === undefined || current(d).status !== "doing") return;
  current(d).status = status;
  if (!next(d) || d.breakUntil <= now) advance(d, now);
}
export function takeBreak(d: Day, now: number, minutes: number, done = false) {
  if (!d.timer) return;
  stopClock(d, now);
  d.breakUntil = now + minutes * MINUTE;
  if (done) resolve(d, "done", now);
}
export function resumePrevious(d: Day, now: number) {
  if (d.breakUntil !== undefined) begin(d, d.active!, now, 15);
}
// Return a signal once for each elapsed deadline. Never infer completion from elapsed time.
export function tick(
  d: Day | undefined,
  now: number,
  minutes: number,
): "break" | "next" | undefined {
  if (!d || d.status !== "in_progress") return;
  if (d.timer && remaining(d.timer, now) === 0) {
    takeBreak(d, now, minutes);
    return "break";
  }
  if (
    d.breakUntil !== undefined &&
    d.breakUntil <= now &&
    current(d).status !== "doing"
  ) {
    advance(d, now);
    return "next";
  }
}
