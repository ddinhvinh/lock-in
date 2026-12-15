import { type Data, labels, slots } from "../model";
import { dateKey, midnight } from "../state";
import { esc, icon, shortTime } from "../ui";
export function welcome(data: Data, now: number) {
  const yesterday = data.days[dateKey(midnight(now, -1))];
  const today = data.days[dateKey(now)];
  const date = new Date(now);
  const week = [
    "Chủ nhật",
    "Thứ hai",
    "Thứ ba",
    "Thứ tư",
    "Thứ năm",
    "Thứ sáu",
    "Thứ bảy",
  ][date.getDay()];
  const rest = today?.status === "rest";
  const previous = yesterday?.tasks.find((t) => t.status === "carried");
  const done = yesterday?.tasks.filter((t) => t.status === "done").length ?? 0;
  return `<main class="welcome">
 <div class="landscape"><div class="when"><strong data-time>${shortTime(now)}</strong><span>${week}, ${date.getDate()} tháng ${date.getMonth() + 1}</span></div></div>
 <h1>${rest ? "Tối nay nghỉ nhé!" : "Chào buổi tối!"}</h1>
 <p>${rest ? "Hẹn gặp bạn vào tối mai." : "Chọn tối đa 3 việc để tập trung tối nay."}</p>
 ${
   yesterday && yesterday.status !== "skipped"
     ? `<div class="yesterday panel"><span class="badge">${icon("Moon", 20)}</span><div><b>${yesterday.status === "rest" ? "Tối qua bạn đã nghỉ" : `Tối qua đã xong ${done}/3 việc`}</b>
 <small>${previous ? "Còn dở · " + esc(previous.title) : yesterday.noteForTomorrow ? esc(yesterday.noteForTomorrow) : "Một buổi tối mới đang chờ bạn."}</small></div></div>`
     : `<div class="overview panel">${slots.map((s, i) => `<div><span><i class="dot d${i}"></i>${labels[s]}</span><b>${data.settings.defaultDurations[s]} <small>phút</small></b></div>`).join("")}</div>`
 }
 <div class="actions">
 <button class="primary" data-action="plan">Soạn việc tối nay ${icon("ArrowRight", 19)}</button>
 <button class="ghost" data-action="${rest ? "hide" : "rest"}">${icon("Moon", 17)} ${rest ? "Đóng" : "Tối nay nghỉ"}</button>
 </div></main>`;
}
