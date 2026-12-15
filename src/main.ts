import "./styles.css";
import "./settings.css";
import { settingsView, readSettings } from "./screens/settings";
import { summary } from "./screens/summary";
import "./session.css";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { focusView } from "./screens/focus";
import { breakView } from "./screens/break";
import {
  tick,
  finish,
  takeBreak,
  resolve,
  resumePrevious,
  advance,
} from "./session";
import { mmss, remaining, extend, toggle } from "./timer";
import { rollover } from "./state";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

import { load, save } from "./store";
import { type Data, type Day, minutes } from "./model";
import {
  dayFor,
  dateKey,
  due,
  nextWake,
  plan,
  rest,
  start,
  swap,
} from "./state";
import { header, esc, shortTime } from "./ui";
import { welcome } from "./screens/welcome";
import { planner, total } from "./screens/plan";

const app = document.querySelector<HTMLDivElement>("#app")!;
let data: Data;
let selected = 0,
  settings = false,
  compact = false,
  busy = false,
  saving: ReturnType<typeof setTimeout> | undefined;
let key = "";
const day = (): Day => data.days[key];
function notice(message: unknown) {
  const box = document.createElement("button");
  box.className = "notice";
  box.textContent = String(message);
  box.onclick = () => box.remove();
  app.querySelector(".notice")?.remove();
  app.append(box);
  setTimeout(() => box.remove(), 5500);
}
function persist() {
  clearTimeout(saving);
  return save(data);
}
function edited() {
  clearTimeout(saving);
  saving = setTimeout(() => persist().catch(notice), 250);
}
async function updateTray() {
  const d = day();
  await invoke("tray_state", {
    title: d?.status === "in_progress" ? d.tasks[d.active!]?.title : null,
    canRest: !d || d.status === "planned",
  });
}
async function remember() {
  if (!compact) return;
  const { x, y } = await getCurrentWindow().outerPosition();
  data.settings.windowPosition = { x, y };
}
async function hide() {
  await remember();
  await persist();
  await updateTray();
  await invoke("park", { wakeAt: nextWake(data, Date.now()) });
}
async function present() {
  const { x, y } = data.settings.windowPosition;
  await invoke("present", { compact, top: data.settings.alwaysOnTop, x, y });
}
function focusSlot(i: number) {
  selected = i;
  document.querySelector<HTMLInputElement>("#task" + i)?.focus();
}
async function render(show = false) {
  const d = day(),
    now = Date.now(),
    wasCompact = compact;
  compact = d?.status === "in_progress" && !settings;
  app.classList.toggle("compact", compact);
  let body = welcome(data, now);
  if (d?.planning) body = planner(data, d, now, selected);
  if (compact) body = d.timer ? focusView(d, now) : breakView(d, now);
  if (d?.status === "done") body = summary(d);
  if (settings) body = settingsView(data);
  app.innerHTML = header(!!d?.planning || settings, settings) + body;
  if (d?.planning && !settings) focusSlot(selected);
  if (show || compact !== wasCompact) await present();
  await updateTray();
}
async function commit(show = false) {
  await persist();
  await render(show);
}
function refreshPlan() {
  const d = day();
  document.querySelector("#total")!.textContent = total(d);
  app.querySelector<HTMLButtonElement>("[data-action=start]")!.disabled =
    !d.tasks[0].title.trim() || !!app.querySelector(":invalid");
}
async function action(type: string, button?: HTMLElement) {
  const now = Date.now(),
    d = day();
  if (dateKey(now) !== key) return pulse();
  if (type === "quit") {
    await remember();
    await persist();
    return invoke<void>("quit");
  }
  if (type === "hide") {
    if (d?.summary && !settings) d.summary = false;
    return hide();
  }
  if (type === "settings") {
    await remember();
    settings = true;
    return commit();
  }
  if (type === "save") {
    const form = document.querySelector<HTMLFormElement>("#options")!;
    if (!form.reportValidity()) return;
    const changes = readSettings(form, data.settings);
    if (changes.settings.autostart !== data.settings.autostart)
      await invoke("autostart", { enabled: changes.settings.autostart });
    Object.assign(data, changes);
    if (due(data, now)) dayFor(data, now).promptedAt = now;
    settings = false;
    await commit();
    notice("Đã lưu cài đặt.");
    return;
  }
  if (type === "closeSummary") {
    d.summary = false;
    return hide();
  }
  if (type === "back") {
    if (settings) settings = false;
    else if (d) d.planning = false;
    return commit();
  }
  if (type === "plan") {
    plan(data, now);
    selected = 0;
    return commit();
  }
  if (type === "rest") {
    if (d && d.status !== "planned") return;
    rest(data, now);
    return hide();
  }
  if (!d) return;
  if (d.status === "in_progress") {
    if (type === "finish") {
      app.insertAdjacentHTML(
        "beforeend",
        '<div class="confirm"><section><h2>Kết thúc buổi tối?</h2><p>Việc chưa xong sẽ được gợi ý vào tối mai.</p><div><button class="secondary" data-action="cancel">Quay lại</button><button class="primary" data-action="end">Kết thúc</button></div></section></div>',
      );
      return;
    }
    if (type === "cancel") {
      app.querySelector(".confirm")?.remove();
      return;
    }
    await remember();
    if (type === "end") finish(d, now);
    else if (d.timer) {
      if (type === "toggle") toggle(d.timer, now);
      if (type === "more") extend(d.timer, 10);
      if (type === "done") takeBreak(d, now, data.settings.breakMinutes, true);
    } else {
      if (type === "previous") resumePrevious(d, now);
      if (type === "skip") advance(d, now);
      if (type === "done" || type === "carried" || type === "dropped")
        resolve(d, type, now);
    }
    return commit();
  }
  if (type === "up" || type === "down") {
    const i = Number(
      button?.closest<HTMLElement>("[data-index]")?.dataset.index,
    );
    const j = i + (type === "up" ? -1 : 1);
    swap(d, i, j);
    selected = j;
    return commit();
  }
  if (type === "suggest" && button?.dataset.title) {
    d.tasks[selected].title = button.dataset.title;
    const empty = d.tasks.findIndex((t) => !t.title.trim());
    if (empty >= 0) selected = empty;
    return commit();
  }
  if (type === "start") {
    start(d, now);
    return commit();
  }
}
function run(work: () => Promise<void>) {
  if (busy) return;
  busy = true;
  work()
    .catch(notice)
    .finally(() => (busy = false));
}
app.addEventListener("focusin", (event) => {
  const row = (event.target as HTMLElement).closest<HTMLElement>(
    "[data-index]",
  );
  if (row) {
    selected = Number(row.dataset.index);
    app
      .querySelectorAll(".row")
      .forEach((r) => r.classList.toggle("chosen", r === row));
  }
});
app.addEventListener("input", (event) => {
  const input = event.target as HTMLInputElement;
  if (input.id === "note") {
    day().noteForTomorrow = input.value;
    edited();
    return;
  }
  if (input.dataset.task !== undefined)
    day().tasks[Number(input.dataset.task)].title = input.value;
  else if (input.dataset.length !== undefined) {
    const result = minutes.safeParse(input.valueAsNumber);
    if (result.success)
      day().tasks[Number(input.dataset.length)].plannedMinutes = result.data;
  } else return;
  refreshPlan();
  edited();
});
let dragged: number | null = null;
const targetRow = (e: DragEvent) =>
  (e.target as Element)?.closest<HTMLElement>("[data-index]");
app.addEventListener("dragstart", (e) => {
  const row = targetRow(e);
  if (!row || !e.dataTransfer) return;
  dragged = Number(row.dataset.index);
  e.dataTransfer.effectAllowed = "move";
  e.dataTransfer.setData("text/plain", String(dragged));
});
app.addEventListener("dragover", (e) => {
  const row = targetRow(e);
  if (!row || dragged === null) return;
  e.preventDefault();
  row.classList.add("over");
});
app.addEventListener("dragleave", (e) =>
  targetRow(e)?.classList.remove("over"),
);
app.addEventListener("dragend", () => {
  dragged = null;
  app.querySelectorAll(".over").forEach((row) => row.classList.remove("over"));
});
app.addEventListener("drop", (e) => {
  const row = targetRow(e);
  if (!row || dragged === null) return;
  e.preventDefault();
  selected = Number(row.dataset.index);
  swap(day(), dragged, selected);
  dragged = null;
  run(() => commit());
});
app.addEventListener("keydown", (e) => {
  const el = e.target as HTMLInputElement;
  if (e.key === "Enter" && !e.isComposing && el.dataset.task !== undefined) {
    if (selected < 2) focusSlot(selected + 1);
    else app.querySelector<HTMLButtonElement>("[data-action=start]")?.focus();
  }
});
app.addEventListener("click", (event) => {
  const button = (event.target as Element).closest<HTMLButtonElement>(
    "[data-action]",
  );
  if (button && !button.disabled)
    run(() => action(button.dataset.action!, button));
});
async function ring() {
  if (data.settings.soundEnabled) {
    const ok = await invoke<boolean>("chime");
    if (!ok) notice("Không phát được chuông.");
  }
}
async function pulse() {
  const now = Date.now();
  if (dateKey(now) !== key) {
    rollover(data, now);
    key = dateKey(now);
    settings = false;
    if (!due(data, now)) return hide();
    dayFor(data, now).promptedAt = now;
    return commit(true);
  }
  const d = day();
  if (due(data, now)) {
    dayFor(data, now).promptedAt = now;
    await persist();
    if (!settings) await present();
  }
  const time = app.querySelector("[data-time]");
  if (time) time.textContent = shortTime(now);
  if (!d || d.status !== "in_progress") return;
  if (tick(d, now, data.settings.breakMinutes)) {
    await remember();
    if (settings) {
      // Do not discard an unfinished settings form on a timer transition.
      await persist();
      await updateTray();
      await ring();
      notice(
        d.timer
          ? "Đã bắt đầu việc tiếp theo."
          : "Đã hết giờ. Quay lại để chọn trạng thái việc.",
      );
      return;
    }
    await commit(true);
    await ring();
    return;
  }
  const digits = app.querySelector<HTMLElement>(".digits");
  if (!digits) return;
  const ms = d.timer ? remaining(d.timer, now) : d.breakUntil! - now;
  digits.textContent = mmss(ms);
  const track = app.querySelector<HTMLElement>(".track div");
  if (track && d.timer) track.style.width = (ms / d.timer.budgetMs) * 100 + "%";
}
async function init() {
  const loaded = await load();
  data = loaded.data;
  await listen<string>("desktop", (e) =>
    run(() => (e.payload === "show" ? present() : action(e.payload))),
  );
  await getCurrentWindow().onMoved(({ payload }) => {
    if (compact) {
      data.settings.windowPosition = { x: payload.x, y: payload.y };
      edited();
    }
  });
  const mode = await invoke<string>("ready");
  settings = mode === "settings";
  const now = Date.now();
  key = dateKey(now);
  rollover(data, now);
  const signal = tick(day(), now, data.settings.breakMinutes);
  const prompt = due(data, now);
  if (prompt) dayFor(data, now).promptedAt = now;
  let message = loaded.notice;
  try {
    await invoke("autostart", { enabled: data.settings.autostart });
  } catch {
    message = "Chưa cập nhật được khởi động cùng Windows.";
  }
  if (mode === "rest" && (!day() || day().status === "planned"))
    return action(mode);
  if (mode === "auto" && !prompt && !message && !signal) return hide();
  await commit(true);
  if (signal) await ring();
  if (message) notice(message);
  setInterval(() => run(pulse), 500);
}
init().catch(async (e) => {
  // Clear pending native activation even if the store could not be loaded.
  await invoke("ready").catch(() => {});
  await listen<string>("desktop", (e) => {
    if (e.payload === "quit") void invoke("quit");
    if (e.payload === "hide") void invoke("park", { wakeAt: null });
    if (e.payload === "show") void presentError();
  });
  app.innerHTML = `<main style="padding-top:42px"><h1>Lock In</h1><p>${esc(String(e))}</p><button class="secondary" id="reload">Thử lại</button><button id="close" class="ghost">Thu xuống khay</button></main>`;
  document
    .querySelector("#reload")!
    .addEventListener("click", () => location.reload());
  document
    .querySelector("#close")!
    .addEventListener("click", () => invoke("park", { wakeAt: null }));
  await presentError();
});
async function presentError() {
  await invoke("present", { compact: false, top: false, x: null, y: null });
}
