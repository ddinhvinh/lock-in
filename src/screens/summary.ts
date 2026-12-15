import type { Day } from "../model";
import { spent } from "../session";
import { esc, icon, totalMinutes } from "../ui";
export function summary(d: Day) {
  const count = d.tasks.filter((t) => t.status === "done").length;
  const ms = d.tasks.reduce((sum, t) => sum + spent(t), 0);
  const duration =
    ms < 60000
      ? Math.floor(ms / 1000) + " giây"
      : totalMinutes(Math.floor(ms / 60000));
  const carry = d.tasks.some((t) => t.status === "carried");
  return `<main class="summary">
 <h1>Tổng kết buổi tối</h1>
 <p>${carry ? "Việc còn dở sẽ được gợi ý vào tối mai." : "Đã đến lúc nghỉ ngơi. Hẹn bạn tối mai!"}</p>
 <div class="stats panel">
 <div><span>${icon("Check", 16)} Hoàn thành</span><strong>${count}/3 việc</strong></div>
 <div><span>${icon("Timer", 16)} Tập trung</span><strong>${duration}</strong></div>
 </div>
 <div class="results">${d.tasks.map((t) => `<div class="result ${t.status}"><i class="dot"></i><span title="${esc(t.title)}">${esc(t.title)}</span><small>${t.status === "done" ? "Đã xong" : t.status === "carried" ? "Dồn sang mai" : "Đã bỏ"}</small></div>`).join("")}</div>
 <label class="note" for="note">${icon("NotebookPen", 16)} Ngày mai nhớ</label>
 <input id="note" maxlength="140" autocomplete="off" placeholder="Ghi nhanh một điều… (không bắt buộc)" value="${esc(d.noteForTomorrow)}">
 <button class="primary" data-action="closeSummary">Đóng ${icon("Check", 17)}</button>
 </main>`;
}
