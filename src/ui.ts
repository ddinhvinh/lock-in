import {
  createElement,
  Settings,
  Minus,
  X,
  Moon,
  ArrowRight,
  ArrowLeft,
  Clock3,
  Sparkles,
  Plus,
  Check,
  Play,
  Pause,
  ChevronUp,
  ChevronDown,
  Coffee,
  SkipForward,
  RotateCcw,
  Timer,
  Pin,
  Volume2,
  Power,
  Repeat,
  NotebookPen,
} from "lucide";
const icons = {
  Settings,
  Minus,
  X,
  Moon,
  ArrowRight,
  ArrowLeft,
  Clock3,
  Sparkles,
  Plus,
  Check,
  Play,
  Pause,
  ChevronUp,
  ChevronDown,
  Coffee,
  SkipForward,
  RotateCcw,
  Timer,
  Pin,
  Volume2,
  Power,
  Repeat,
  NotebookPen,
};
export function icon(name: keyof typeof icons, size = 18) {
  const svg = createElement(icons[name]);
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("stroke-width", "1.85");
  svg.setAttribute("aria-hidden", "true");
  return svg.outerHTML;
}
export const esc = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
export function header(back = false, settings = false) {
  return `<header data-tauri-drag-region>${back ? `<button class="icon" data-action="back" title="Quay lại">${icon("ArrowLeft")}</button>` : '<img src="/mark.svg" alt=""/>'}
 <b data-tauri-drag-region>${settings ? "Cài đặt" : "Lock In"}</b>
 <div class="spacer" data-tauri-drag-region></div>
 ${settings ? "" : `<button title="Cài đặt" class="icon" data-action="settings">${icon("Settings", 17)}</button><i></i>`}
 <button title="Thu xuống khay" class="icon" data-action="hide">${icon("Minus")}</button>
 <button title="Đóng cửa sổ" class="icon close" data-action="hide">${icon("X")}</button></header>`;
}
export const shortTime = (now: number) =>
  new Date(now).toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
export const totalMinutes = (m: number) =>
  m < 60
    ? m + " phút"
    : Math.floor(m / 60) + " giờ" + (m % 60 ? " " + (m % 60) + " phút" : "");
