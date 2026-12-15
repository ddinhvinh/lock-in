import type { Data } from "./model";
import { dateKey } from "./state";
export function suggestions(data: Data, now: number) {
  const items: { title: string; source: string }[] = [];
  const seen = new Set<string>();
  const add = (title: string, source: string, show = true) => {
    const key = title.trim().toLocaleLowerCase("vi");
    if (key && !seen.has(key) && show)
      items.push({ title: title.trim(), source });
    seen.add(key);
  };
  const dates = Object.keys(data.days)
    .filter((k) => k < dateKey(now))
    .sort()
    .reverse();
  for (const key of dates) {
    const day = data.days[key];
    for (const t of day.tasks) add(t.title, "Việc dở", t.status === "carried");
  }
  // A completed task retires older carry-overs but can still be a recurring choice.
  seen.clear();
  for (const item of items) seen.add(item.title.toLocaleLowerCase("vi"));
  const prev = dates.find((k) => data.days[k].status === "done");
  if (prev) {
    const note = data.days[prev].noteForTomorrow;
    if (note) add(note, "Ghi chú");
  }
  for (const title of data.recurringSuggestions) add(title, "Lặp lại");
  return items;
}
