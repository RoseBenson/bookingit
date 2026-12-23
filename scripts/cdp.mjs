// Starts headless Edge or Chrome and returns a small Chrome DevTools Protocol client. Used by the a11y, smoke, contrast and shot scripts.
// The wait helpers are hardened: they wait for the NEW document (not the old one that is about to go away) and for the web fonts to load.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const settled = `(async () => { try { await document.fonts.ready; } catch {} return !window.__old && document.readyState === "complete" && !!document.getElementById("main") && document.fonts.status === "loaded"; })()`;
async function waitNew(ev, ms) { for (let t = 0; t < ms; t += 250) { if (await ev(settled).catch(() => false)) { await sleep(150); return true; } await sleep(250); } return false; }
/** Opens a URL and waits until that new page has loaded, drawn its main area and finished loading its fonts. */
export async function open(b, url, ms = 30000) { await b.ev("window.__old = 1").catch(() => {}); await b.send("Page.navigate", { url }); await sleep(200); return waitNew(b.ev, ms); }
/** Reloads and waits for the new page. */
export async function reload(ev, ms = 30000) { await ev("window.__old = 1; setTimeout(() => location.reload(), 20)"); await sleep(300); return waitNew(ev, ms); }
/** Runs an action expected to navigate (for example a link click) and waits for the new page. */
export async function navigateBy(ev, action, ms = 30000) { await ev("window.__old = 1"); await ev(action); await sleep(300); return waitNew(ev, ms); }

export async function openBrowser() {
  const exe = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/usr/bin/chromium"].find(existsSync);
  if (!exe) throw new Error("No Edge or Chrome found");
  const profile = mkdtempSync(join(tmpdir(), "bk-"));
  const port = 9500 + Math.floor(Math.random() * 300);
  const proc = spawn(exe, ["--headless=new", "--disable-gpu", `--remote-debugging-port=${port}`, "--user-data-dir=" + profile, "about:blank"], { stdio: "ignore" });
  let targets;
  for (let i = 0; i < 150; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.find((t) => t.type === "page")) break; } catch {} await sleep(300); }
  const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const pending = new Map(); const problems = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
    else if (d.method === "Runtime.exceptionThrown") problems.push("exception: " + (d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text));
    else if (d.method === "Log.entryAdded" && ["error", "warning"].includes(d.params.entry.level)) problems.push(`${d.params.entry.level}: ${d.params.entry.text} ${d.params.entry.url ?? ""}`.slice(0, 200));
  };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expression) => { const r = (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result; if (r?.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? "evaluate failed"); return r?.result?.value; };
  await send("Page.enable"); await send("Runtime.enable"); await send("Log.enable");
  return { send, ev, problems, pid: proc.pid, close: () => { try { ws.close(); } catch {} if (process.platform === "win32") { const ps = `Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like '*${profile.replace(/'/g, "''")}*' -and $_.CommandLine -notmatch '--type=' } | ForEach-Object { & "$env:SystemRoot\\System32\\taskkill.exe" /PID $_.ProcessId /T /F | Out-Null }`; spawnSync("powershell", ["-NoProfile", "-NonInteractive", "-Command", ps], { stdio: "ignore" }); } else proc.kill(); } };
}
