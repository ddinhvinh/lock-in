import { labels, slots, type Data, type Settings } from "../model";
import { pad } from "../state";
import { esc, icon } from "../ui";
export function settingsView(data: Data) {
  const s = data.settings;
  const toggles = [
    ["soundEnabled", "Chuông khi hết giờ", "Volume2"],
    ["alwaysOnTop", "Giữ đồng hồ luôn nổi", "Pin"],
    ["autostart", "Khởi động cùng Windows", "Power"],
  ] as const;
  return `<main class="settings">
 <form id="options">
 <label class="pref">${icon("Moon", 17)} Giờ nhắc buổi tối <input name="start" type="time" required value="${pad(s.eveningStartHour)}:${pad(s.eveningStartMinute)}"></label>
 <h3>${icon("Clock3", 17)} Thời lượng mặc định (phút)</h3>
 <div class="defaults">
 ${[...slots, "break" as const].map((k, i) => `<label>${k === "break" ? "Nghỉ" : labels[k]}<input type="number" min="1" max="600" step="1" name="duration${i}" required value="${k === "break" ? s.breakMinutes : s.defaultDurations[k]}"></label>`).join("")}
 </div>
 <div class="toggleList">${toggles.map(([key, name, glyph]) => `<label class="pref">${icon(glyph, 17)} ${name}<input type="checkbox" role="switch" name="${key}" ${s[key] ? "checked" : ""}></label>`).join("")}</div>
 <label class="note" for="recurring">${icon("Repeat", 16)} Việc lặp lại <small>Mỗi dòng một việc</small></label>
 <textarea name="recurring" id="recurring" placeholder="Ví dụ: Ôn từ vựng tiếng Anh" rows="3">${esc(data.recurringSuggestions.join("\n"))}</textarea>
 </form>
 <button class="primary" data-action="save">${icon("Check", 18)} Lưu cài đặt</button>
 </main>`;
}
export function readSettings(form: HTMLFormElement, current: Settings) {
  const fields = new FormData(form);
  const [hour, minute] = String(fields.get("start")).split(":").map(Number);
  const duration = (i: number) => Number(fields.get("duration" + i));
  const recurring = String(fields.get("recurring"))
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (recurring.some((item) => item.length > 140))
    throw Error("Mỗi việc lặp lại dài tối đa 140 ký tự.");
  const settings: Settings = {
    ...current,
    eveningStartHour: hour,
    eveningStartMinute: minute,
    defaultDurations: {
      main: duration(0),
      side: duration(1),
      light: duration(2),
    },
    breakMinutes: duration(3),
    soundEnabled: fields.has("soundEnabled"),
    alwaysOnTop: fields.has("alwaysOnTop"),
    autostart: fields.has("autostart"),
  };
  return { settings, recurringSuggestions: [...new Set(recurring)] };
}
