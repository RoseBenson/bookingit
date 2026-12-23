// axe-core scan of every screen at 320, 390 and 1280 px in Light, Dark and High contrast.
// Usage: node scripts/a11y.mjs [--widths=390,1280] [--themes=light,dark,contrast] [--only=home,library]
import { readFileSync } from "node:fs";
import { openBrowser } from "./cdp.mjs";
import { SCREENS, showScreen, viewport } from "./fixtures.mjs";
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d).split(",");
const widths = arg("widths", "320,390,1280").map(Number), themes = arg("themes", "light,dark,contrast"), only = process.argv.find((a) => a.startsWith("--only="))?.split("=")[1].split(",");
const axeSrc = readFileSync("node_modules/axe-core/axe.min.js", "utf8");
const b = await openBrowser(); const { ev, problems } = b; let total = 0;
try {
  for (const w of widths) for (const theme of themes) for (const s of SCREENS.filter((x) => !only || only.includes(x.name))) {
    await viewport(b, w); await showScreen(b, s, theme);
    await ev(axeSrc);
    const res = await ev(`axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"] }).then(r => JSON.stringify(r.violations.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, ex: v.nodes[0].target.join(" ") + " :: " + (v.nodes[0].any[0]?.message ?? v.nodes[0].failureSummary ?? "").slice(0, 160) }))))`);
    const v = JSON.parse(res ?? "[]"); total += v.length;
    const overflow = await ev(`document.documentElement.scrollWidth - document.documentElement.clientWidth > 1`);
    const h1 = await ev(`document.querySelectorAll("h1").length`);
    if (overflow) total++; if (h1 !== 1) total++;
    console.log(`${w}/${theme} ${s.name}: ${v.length} issue types, h1=${h1}${overflow ? ", HORIZONTAL SCROLL" : ""}`);
    for (const x of v) console.log(`   ${x.impact} ${x.id} (${x.n}) e.g. ${x.ex}`);
  }
  const real = problems.filter((p) => !p.includes("AudioContext was not allowed"));
  console.log(real.length ? "\nConsole problems:\n" + [...new Set(real)].join("\n") : "\nNo console errors.");
} finally { b.close(); }
process.exit(total ? 1 : 0);
