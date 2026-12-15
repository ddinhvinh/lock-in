import type { Timer } from "./model";
export const MINUTE = 60_000;
export function timer(minutes: number, now: number): Timer {
  const ms = minutes * MINUTE;
  return { budgetMs: ms, remainingMs: ms, endsAt: now + ms };
}
export function remaining(t: Timer, now: number) {
  return t.endsAt === null
    ? t.remainingMs
    : Math.max(0, Math.min(t.budgetMs, t.endsAt - now));
}
export function toggle(t: Timer, now: number) {
  if (t.endsAt === null) t.endsAt = now + t.remainingMs;
  else {
    t.remainingMs = remaining(t, now);
    t.endsAt = null;
  }
}
export function extend(t: Timer, minutes: number) {
  const ms = minutes * MINUTE;
  t.budgetMs += ms;
  t.remainingMs += ms;
  if (t.endsAt !== null) t.endsAt += ms;
}
export function mmss(ms: number) {
  const seconds = Math.ceil(Math.max(ms, 0) / 1000);
  return [Math.floor(seconds / 60), seconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
