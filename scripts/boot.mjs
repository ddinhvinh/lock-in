import { chromium, expect } from "@playwright/test";
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";
import { setTimeout as wait } from "node:timers/promises";

const exe = resolve("src-tauri/target/release/lock-in.exe");
const dir = mkdtempSync(join(tmpdir(), "lock-in-boot-"));
const port = 42000 + Math.floor(Math.random() * 8000);
const env = {
  ...process.env,
  LOCK_IN_TEST_DIR: dir,
  WEBVIEW2_USER_DATA_FOLDER: join(dir, "webview"),
  WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: "--remote-debugging-port=" + port,
};
const endpoint = "http://127.0.0.1:" + port;
const file = join(dir, "data.json");
const read = () => JSON.parse(readFileSync(file, "utf8"));
const write = (data) => writeFileSync(file, JSON.stringify(data));
const day = new Date();
const key = [
  day.getFullYear(),
  String(day.getMonth() + 1).padStart(2, "0"),
  String(day.getDate()).padStart(2, "0"),
].join("-");
const previous = new Date(day.getFullYear(), day.getMonth(), day.getDate() - 1);
const yesterday = [
  previous.getFullYear(),
  String(previous.getMonth() + 1).padStart(2, "0"),
  String(previous.getDate()).padStart(2, "0"),
].join("-");
let app;
const launch = (auto = true) =>
  spawn(exe, auto ? ["--auto"] : [], { env, windowsHide: true });
async function cleanup() {
  if (app && app.exitCode === null)
    spawnSync("taskkill.exe", ["/PID", String(app.pid), "/T", "/F"], {
      windowsHide: true,
    });
  await wait(700);
}
async function getPage() {
  for (let i = 0; i < 45; i++) {
    await wait(250);
    if (app.exitCode !== null)
      throw Error("Đóng Lock In trước khi chạy kiểm thử.");
    try {
      const pages = await (await fetch(endpoint + "/json/list")).json();
      if (!pages.some((p) => p.url.includes("tauri.localhost"))) continue;
      const browser = await chromium.connectOverCDP(endpoint, {
        timeout: 3000,
      });
      const page = browser
        .contexts()[0]
        .pages()
        .find((p) => p.url().includes("tauri.localhost"));
      page.setDefaultTimeout(4500);
      return page;
    } catch {}
  }
  throw Error("No window");
}
async function hidden() {
  await wait(3000);
  expect(app.exitCode).toBeNull();
  const pages = await fetch(endpoint + "/json/list")
    .then((r) => r.json())
    .catch(() => []);
  expect(pages.filter((p) => p.url.includes("tauri.localhost"))).toHaveLength(
    0,
  );
}
try {
  console.log(dir);
  app = launch(false);
  let page = await getPage();
  await page.getByTitle("Thu xuống khay").click();
  await hidden();
  await cleanup();
  if (!existsSync(file)) throw Error("No data");
  const data = read();
  data.settings.eveningStartHour = 0;
  data.settings.soundEnabled = false;
  data.settings.windowPosition = { x: 100000, y: 100000 };
  const task = {
    slot: "main",
    title: "Việc dở hôm qua",
    plannedMinutes: 1,
    actualMinutes: 0,
    status: "doing",
  };
  data.days = {
    [yesterday]: {
      status: "in_progress",
      active: 0,
      tasks: [task],
      timer: { endsAt: null, budgetMs: 60000, remainingMs: 45000 },
      noteForTomorrow: "Ghi chú",
    },
  };
  write(data);
  app = launch();
  page = await getPage();
  await expect(
    page.getByText("Soạn việc tối nay", { exact: true }),
  ).toBeVisible();
  await page.getByTitle("Đóng cửa sổ").click();
  await hidden();
  expect(read().days[yesterday].tasks[0].actualMs).toBe(15000);
  expect(read().days[key].promptedAt).toBeTruthy();
  await cleanup();
  app = launch();
  await hidden();
  console.log("PASS: midnight, first automatic popup and quiet restart");
  launch(false);
  page = await getPage();
  await page.getByText("Tối nay nghỉ", { exact: true }).click();
  await hidden();
  expect(read().days[key].status).toBe("rest");
  await cleanup();
  app = launch();
  await hidden();
  launch(false);
  page = await getPage();
  await page.getByText("Soạn việc tối nay", { exact: true }).click();
  await expect(page.locator(".suggestions button").first()).toHaveText(
    "Việc dở hôm qua",
  );
  await page.locator(".suggestions button").first().click();
  await page.getByText("Bắt đầu buổi tối", { exact: true }).click();
  await page.locator(".digits").waitFor();
  await wait(500);
  expect(
    await page.evaluate(
      () =>
        screenX >= 0 &&
        screenY >= 0 &&
        screenX < screen.width &&
        screenY < screen.height,
    ),
  ).toBe(true);
  await page.getByText("Kết thúc buổi tối", { exact: true }).click();
  await page.getByText("Kết thúc", { exact: true }).click();
  await expect(page.locator(".result small")).toHaveText("Dồn sang mai");
  console.log(
    "PASS: rest, old suggestions, fallback window position, early finish",
  );
  await cleanup();
  const sleeping = read();
  sleeping.days[key] = {
    status: "in_progress",
    active: 0,
    tasks: [task],
    timer: { endsAt: Date.now() - 600000, budgetMs: 60000, remainingMs: 60000 },
  };
  write(sleeping);
  app = launch();
  page = await getPage();
  await expect(page.getByText("Đã xong", { exact: true })).toBeVisible();
  await page.getByText("Kéo dài việc trước 15 phút", { exact: true }).click();
  await expect(page.locator(".digits")).toHaveText(/^(15:00|14:5[0-9])$/);
  expect(read().days[key].tasks[0].actualMs).toBe(60000);
  console.log("PASS: simulated resume after 10 min and +15");
} finally {
  await cleanup();
}
