import { type Day, labels } from "../model";
import { current } from "../session";
import { mmss, remaining } from "../timer";
import { esc, icon } from "../ui";
export function focusView(d: Day, now: number) {
  const t = current(d),
    clock = d.timer!,
    ms = remaining(clock, now);
  const paused = clock.endsAt === null;
  return `<main class="focus">
 <div class="count">
 <span class="stage"><i class="dot d${["main", "side", "light"].indexOf(t.slot)}"></i>${labels[t.slot]} ${paused ? "· Đã tạm dừng" : ""}</span>
 <h2 title="${esc(t.title)}">${esc(t.title)}</h2>
 <strong class="digits">${mmss(ms)}</strong>
 <div class="track"><div style="width:${(ms / clock.budgetMs) * 100}%"></div></div>
 </div>
 <div class="queue">${d.tasks
   .map(
     (
       task,
       i,
     ) => `<div class="${task.status}" title="${esc(task.title)}"><i>${task.status === "done" ? icon("Check", 12) : i + 1}</i>
 <span>${esc(task.title)}</span><small>${task.status === "carried" ? "Để mai" : task.status === "dropped" ? "Đã bỏ" : task.plannedMinutes + " phút"}</small></div>`,
   )
   .join("")}</div>
 <div class="controls">
 <button class="primary" data-action="done">${icon("Check", 17)} Xong việc này</button>
 <button class="secondary" title="${paused ? "Tiếp tục" : "Tạm dừng"}" data-action="toggle">${icon(paused ? "Play" : "Pause", 18)}</button>
 <button class="secondary" aria-label="Thêm 10 phút" title="Thêm 10 phút" data-action="more">+10′</button></div>
 <button class="ghost end" data-action="finish">Kết thúc buổi tối</button>
 </main>`;
}
