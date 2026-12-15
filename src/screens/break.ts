import { type Day, labels } from "../model";
import { current, next } from "../session";
import { mmss } from "../timer";
import { esc, icon } from "../ui";
export function breakView(d: Day, now: number) {
  const t = current(d),
    upcoming = next(d),
    ask = t.status === "doing";
  return `<main class="break">
 <div class="count">
 <span class="stage">${icon("Coffee", 17)} ${ask ? "Hết giờ " + labels[t.slot].toLowerCase() : "Nghỉ một chút"}</span>
 <h2 title="${esc(t.title)}">${ask ? esc(t.title) : "Tiếp theo · " + esc(upcoming?.title ?? "Tổng kết")}</h2>
 <strong class="digits">${mmss(d.breakUntil! - now)}</strong>
 <small>${ask ? "Thời gian nghỉ" : "Tự chuyển việc khi hết giờ nghỉ"}</small>
 </div>
 <div class="choices">
 ${
   ask
     ? `<h3>Bạn đã xong việc này chưa?</h3>
 <button class="primary" data-action="done">${icon("Check")} Đã xong</button>
 <div><button class="secondary" data-action="carried">Dồn sang mai</button>
 <button class="secondary" data-action="dropped">Bỏ việc này</button></div>`
     : `<button class="primary" data-action="skip">${icon("SkipForward")} Bỏ qua nghỉ, làm tiếp</button>`
 }
 <button class="ghost" data-action="previous">${icon("RotateCcw", 15)} Kéo dài việc trước 15 phút</button>
 </div></main>`;
}
