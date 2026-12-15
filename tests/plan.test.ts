import { it, expect } from "vitest";
import { defaults } from "../src/model";
import {
  dateKey,
  dayFor,
  due,
  midnight,
  nextWake,
  plan,
  rest,
  start,
  swap,
} from "../src/state";
import { suggestions } from "../src/suggest";

const now = new Date(2026, 11, 15, 17).getTime();
it("uses local time and only shows once", () => {
  const data = defaults();
  expect(due(data, now - 1)).toBe(false);
  expect(nextWake(data, now - 1)).toBe(now);
  expect(due(data, now)).toBe(true);
  dayFor(data, now).promptedAt = now;
  expect(due(data, now + 1000)).toBe(false);
  expect(nextWake(data, now)).toBe(midnight(now));
  expect(due(data, now + 86400000)).toBe(true);
});
it("keeps three slots with fixed durations when reordering, requires main", () => {
  const data = defaults();
  plan(data, now);
  const d = data.days[dateKey(now)];
  expect(d.tasks).toHaveLength(3);
  d.tasks[1].title = "  Học  ";
  start(d, now);
  expect(d.status).toBe("planned");
  swap(d, 1, 0);
  start(d, now);
  expect(d.tasks).toHaveLength(1);
  expect(d.tasks[0]).toMatchObject({
    plannedMinutes: 90,
    title: "Học",
    status: "doing",
  });
});
it("rest silences tonight and preserves unresolved work across days", () => {
  const data = defaults();
  const last = now - 2 * 86400000;
  plan(data, last);
  const d = dayFor(data, last);
  d.status = "done";
  d.noteForTomorrow = "Gọi điện";
  d.tasks[0].title = "Ôn bài";
  d.tasks[0].status = "carried";
  data.recurringSuggestions = ["Đọc", "ôn bài"];
  rest(data, now - 86400000);
  rest(data, now);
  expect(due(data, now)).toBe(false);
  expect(suggestions(data, now).map((i) => i.title)).toEqual([
    "Ôn bài",
    "Gọi điện",
    "Đọc",
  ]);
  data.recurringSuggestions = [];
  const d2 = dayFor(data, now);
  d2.status = "done";
  d2.tasks = [{ ...d.tasks[0], status: "dropped" }];
  expect(suggestions(data, now + 86400000)).toEqual([]);
});
