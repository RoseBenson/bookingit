// Screenshots of the running app (dev server, default port 4274), one browser at a time, closed afterwards.
// Usage: node scripts/shot.mjs <outdir> <width> <light|dark|contrast> <screen> [...screens]   (FULL=1 captures the whole page height)
import { mkdirSync, writeFileSync } from "node:fs";
import { openBrowser } from "./cdp.mjs";
import { SCREENS, showScreen, viewport } from "./fixtures.mjs";
import { sleep } from "./cdp.mjs";
const [out, w, theme, ...names] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const b = await openBrowser();
try {
  const W = Number(w); await viewport(b, W);
  await b.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] }); // the app must still start in Light
  for (const n of names) {
    const s = SCREENS.find((x) => x.name === n); if (!s) throw new Error("unknown screen " + n);
    await showScreen(b, s, theme);
    if (process.env.FULL === "1") { const h = await b.ev(`Math.max(document.documentElement.scrollHeight, 600)`); await viewport(b, W, Math.min(h, 5000)); await sleep(500); }
    const { result } = await b.send("Page.captureScreenshot", { format: "png" });
    writeFileSync(`${out}/${n}-${theme}-${W}.png`, Buffer.from(result.data, "base64"));
    if (process.env.FULL === "1") await viewport(b, W);
  }
  console.log("done; problems:", JSON.stringify(b.problems.slice(0, 10)));
} finally { b.close(); }
