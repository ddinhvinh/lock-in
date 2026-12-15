import { type Data, type Day, labels } from "../model";
import { suggestions } from "../suggest";
import { esc, icon, totalMinutes } from "../ui";

export function total(d: Day) {
  return totalMinutes(
    d.tasks
      .filter((t) => t.title.trim())
      .reduce((n, t) => n + t.plannedMinutes, 0),
  );
}
export function planner(data: Data, d: Day, now: number, selected: number) {
  const options = suggestions(data, now);
  const prompts = [
    "Tối nay cần làm gì nhất?",
    "Việc tiếp theo là gì?",
    "Một việc nhỏ trước khi nghỉ…",
  ];
  return `<main class="plan">
 <div class="title"><h1>Việc tối nay</h1><span class="pill">${icon("Clock3", 15)} <span id="total">${total(d)}</span></span></div>
 <div class="tasks">${d.tasks
   .map(
     (
       t,
       i,
     ) => `<div draggable="true" class="row ${selected === i ? "chosen" : ""}" data-index="${i}">
 <div class="reorder"><button aria-label="Đưa lên" data-action="up" ${i === 0 ? "disabled" : ""}>${icon("ChevronUp", 15)}</button>
 <button aria-label="Đưa xuống" data-action="down" ${i === 2 ? "disabled" : ""}>${icon("ChevronDown", 15)}</button></div>
 <div class="entry"><label for="task${i}"><i class="dot d${i}"></i>${labels[t.slot]}${i ? "" : " *"}</label>
 <input id="task${i}" data-task="${i}" value="${esc(t.title)}" maxlength="140" placeholder="${prompts[i]}" autocomplete="off"></div>
 <label class="duration"><input aria-label="Số phút ${labels[t.slot]}" data-length="${i}" type="number" min="1" max="600" value="${t.plannedMinutes}" required> phút</label>
 </div>`,
   )
   .join("")}</div>
 <h3>${icon("Sparkles", 16)} Gợi ý cho bạn</h3>
 <div class="suggestions">${
   options.length
     ? options
         .map(
           (o) =>
             `<button data-action="suggest" data-title="${esc(o.title)}" title="${o.source} · ${esc(o.title)}">${icon("Plus", 14)}<span>${esc(o.title)}</span></button>`,
         )
         .join("")
     : `<button class="empty" data-action="settings">${icon("Plus", 16)} Thêm việc lặp lại trong Cài đặt</button>`
 }</div>
 <button class="primary" data-action="start" ${d.tasks[0].title.trim() ? "" : "disabled"}>${icon("Play", 17)} Bắt đầu buổi tối</button>
 </main>`;
}
