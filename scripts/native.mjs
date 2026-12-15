import { chromium, expect } from "@playwright/test";
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { setTimeout as wait } from "node:timers/promises";

const exe = resolve("src-tauri/target/release/lock-in.exe");
const dir = mkdtempSync(join(tmpdir(),"lock-in-test-"));
const port = 32000 + Math.floor(Math.random()*10000);
const env = { ...process.env, LOCK_IN_TEST_DIR: dir, WEBVIEW2_USER_DATA_FOLDER: join(dir,"webview"), WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: "--remote-debugging-port="+port };
const launch = (...args) => spawn(exe,args,{env,windowsHide:true});
const data = () => JSON.parse(readFileSync(join(dir,"data.json"),"utf8"));
const app = launch();
console.log(dir, app.pid);
async function windowReady(){
  for(let i=0; i<75; i++){
    await wait(200);
    if(app.exitCode !== null) throw Error("Exited "+app.exitCode);
    try {
      const endpoint="http://127.0.0.1:"+port;
      const pages=await (await fetch(endpoint+"/json/list")).json();
      if(!pages.some(p=>p.url.includes("tauri.localhost"))) continue;
      const b=await chromium.connectOverCDP(endpoint,{timeout:3000});
      const page=b.contexts()[0].pages().find(p=>p.url().includes("tauri.localhost"));
      page.setDefaultTimeout(5000);
      page.on('pageerror',console.error);
      page.on('console',m=>console.log('ui',m.text()));
      return page;
    } catch {}
  }
  throw Error("WebView chưa sẵn sàng");
}
try{
  let page=await windowReady();
  await page.locator("button").first().waitFor({state:"visible"});
  console.log(await page.locator("body").innerText());
  await page.screenshot({path:join(dir,"welcome.png")});
  await page.getByRole("button",{name:"Thu xuống khay",exact:true}).click();
  await wait(1700);
  expect(app.exitCode).toBeNull();
  launch();
  page=await windowReady();
  await page.locator("button").first().waitFor();
  console.log("Reopened",await page.locator("body").innerText());
  if(existsSync(join(dir,"data.json"))) console.log(data().version);
} finally {
  if(app.exitCode===null) spawnSync("taskkill.exe",["/PID",String(app.pid),"/T","/F"],{windowsHide:true});
}
