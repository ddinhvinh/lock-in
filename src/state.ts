import { begin, finish } from "./session";
import { slots, type Data, type Day, type Settings } from "./model";

export const pad = (n: number) => String(n).padStart(2, "0");
export function dateKey(now: number) {
  const d = new Date(now);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function midnight(now: number, offset = 1) {
  const d = new Date(now);
  d.setDate(d.getDate() + offset);
  return d.setHours(0, 0, 0, 0);
}
export function evening(settings: Settings, now: number) {
  return new Date(now).setHours(
    settings.eveningStartHour,
    settings.eveningStartMinute,
    0,
    0,
  );
}
export function due(data: Data, now: number) {
  const d = data.days[dateKey(now)];
  return (
    now >= evening(data.settings, now) &&
    (!d || (d.status === "planned" && d.promptedAt === undefined))
  );
}
export function dayFor(data: Data, now: number): Day {
  return (data.days[dateKey(now)] ??= {
    status: "planned",
    tasks: [],
    noteForTomorrow: "",
  });
}
export function plan(data: Data, now: number) {
  const d = dayFor(data, now);
  if (d.status !== "planned" && d.status !== "rest") return;
  d.status = "planned";
  d.planning = true;
  d.promptedAt = now;
  d.endedAt = null;
  d.tasks = slots.map(
    (slot) =>
      d.tasks.find((t) => t.slot === slot) ?? {
        slot,
        title: "",
        plannedMinutes: data.settings.defaultDurations[slot],
        actualMinutes: 0,
        status: "pending",
      },
  );
}
export function rest(data: Data, now: number) {
  const d = dayFor(data, now);
  if (d.status !== "planned") return;
  d.status = "rest";
  d.planning = false;
  d.endedAt = new Date(now).toISOString();
  d.tasks = d.tasks.filter((t) => t.title.trim());
  for (const t of d.tasks) t.status = "carried";
}
export function swap(day: Day, a: number, b: number) {
  if (day.planning && day.tasks[a] && day.tasks[b]) {
    const tasks = day.tasks;
    [tasks[a].title, tasks[b].title] = [tasks[b].title, tasks[a].title];
  }
}
export function start(day: Day, now: number) {
  if (!day.planning || day.status !== "planned" || !day.tasks[0]?.title.trim())
    return;
  day.planning = false;
  day.status = "in_progress";
  day.startedAt = new Date(now).toISOString();
  day.tasks = day.tasks.filter((t) => t.title.trim());
  for (const task of day.tasks) {
    task.title = task.title.trim();
    task.status = "pending";
  }
  begin(day, 0, now);
}
export function rollover(data: Data, now: number) {
  const today = dateKey(now);
  for (const [key, d] of Object.entries(data.days)) {
    if (key >= today) continue;
    if (d.status === "in_progress")
      finish(d, new Date(key + "T24:00:00").getTime());
    if (d.status === "planned") {
      d.status = "skipped";
      d.planning = false;
      d.tasks = d.tasks.filter((t) => t.title.trim());
      for (const task of d.tasks) task.status = "carried";
    }
    if (d.summary) d.summary = false;
  }
}
export function nextWake(data: Data, now: number) {
  const d = data.days[dateKey(now)];
  const times = [midnight(now)];
  if (!d || (d.status === "planned" && d.promptedAt === undefined))
    times.push(evening(data.settings, now));
  if (d?.timer?.endsAt) times.push(d.timer.endsAt);
  if (
    d?.breakUntil &&
    (d.breakUntil > now || d.tasks[d.active!]?.status !== "doing")
  )
    times.push(d.breakUntil);
  return Math.min(...times);
}
