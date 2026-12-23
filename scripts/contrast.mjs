// Measures the real, rendered text contrast of every screen: for every visible piece of text it reads the colour and size, hides all text, screenshots, and samples
// the true pixels behind each text to report the WORST contrast ratio (AA needs 4.5, or 3 for large text).
// Usage: node scripts/contrast.mjs [--themes=light,dark,contrast] [--sizes=390,1280] [--only=home,library]
import { inflateSync } from "node:zlib";
import { openBrowser, sleep } from "./cdp.mjs";
import { SCREENS, showScreen, viewport } from "./fixtures.mjs";
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d).split(",");
function decode(buf) { // minimal PNG decoder (8-bit, non-interlaced, RGB or RGBA), enough for browser screenshots
  let p = 8, w = 0, h = 0, ct = 0; const idat = [];
  while (p < buf.length) { const len = buf.readUInt32BE(p), type = buf.toString("latin1", p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len); if (type === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; } if (type === "IDAT") idat.push(d); p += 12 + len; }
  const bpp = ct === 6 ? 4 : 3, raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) { const f = raw[y * (stride + 1)], r = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), o = y * stride;
    for (let x = 0; x < stride; x++) { const a = x >= bpp ? out[o + x - bpp] : 0, b = y ? out[o - stride + x] : 0, c = x >= bpp && y ? out[o - stride + x - bpp] : 0; let v = r[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1; else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; } out[o + x] = v & 255; } }
  return { w, h, bpp, px: (x, y) => { const i = y * stride + x * bpp; return [out[i], out[i + 1], out[i + 2]]; } };
}
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const themes = arg("themes", "light,dark,contrast"), sizes = arg("sizes", "390,1280").map(Number), only = process.argv.find((a) => a.startsWith("--only="))?.split("=")[1].split(",");
const COLLECT = `(() => { const out = []; const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const seen = new Set();
  while (tw.nextNode()) { const n = tw.currentNode; if (!n.textContent.trim()) continue; const e = n.parentElement; if (!e || seen.has(e) || e.closest("script,style,noscript,.sr-only,[aria-hidden=true]") || e.disabled) continue; seen.add(e);
    const eb = e.getBoundingClientRect(); if (eb.width < 4 || eb.height < 4) continue; const cs = getComputedStyle(e); if (cs.visibility === "hidden" || cs.display === "none" || +cs.opacity === 0) continue; const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); if (b.width < 5 || b.height < 5) continue;
    let x0 = Math.max(0, b.left), x1 = Math.min(innerWidth, b.right), y0 = Math.max(0, b.top), y1 = Math.min(innerHeight, b.bottom); for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const ps = getComputedStyle(p); if (ps.overflowX !== "visible" || ps.overflowY !== "visible") { const pr = p.getBoundingClientRect(); x0 = Math.max(x0, pr.left); x1 = Math.min(x1, pr.right); y0 = Math.max(y0, pr.top); y1 = Math.min(y1, pr.bottom); } } if (x1 - x0 < 5 || y1 - y0 < 5) continue;
    const inToast = !!e.closest(".toasts"); const toastRects = [...document.querySelectorAll(".toast")].map((x) => x.getBoundingClientRect()); const covered = !inToast && toastRects.some((r) => r.left < x1 && r.right > x0 && r.top < y1 && r.bottom > y0) || (!inToast && [y0 + 1, (y0 + y1) / 2, y1 - 1].some((py) => [x0 + 2, (x0 + x1) / 2, x1 - 2].some((px) => { const top = document.elementFromPoint(px, py); return top && !(e.contains(top)); }))); if (covered) continue;  let op = 1; for (let a = e; a; a = a.parentElement) op *= +getComputedStyle(a).opacity; out.push({ t: n.textContent.trim().slice(0, 40), c: e instanceof SVGElement ? cs.fill : cs.color, fs: parseFloat(cs.fontSize), fw: +cs.fontWeight || 400, op, x0, x1, y0, y1, tag: e.tagName.toLowerCase() + (e.className && typeof e.className === "string" ? "." + e.className.split(" ")[0] : "") }); } return out; })()`;
const parse = (s) => { const m = s.match(/[\d.]+/g).map(Number); return { rgb: m.slice(0, 3), a: m[3] ?? 1 }; };
const b = await openBrowser(); const { send, ev } = b; const rows = []; let worst = 99;
for (const theme of themes) for (const w of sizes) {
  for (const s of SCREENS.filter((x) => !only || only.includes(x.name))) {
    const name = s.name;
    await viewport(b, w); await showScreen(b, s, theme); await sleep(300);
    for (const pass of [0, 1, 2, 3, 4, 5]) {
      if (pass) { const moved = await ev(`(() => { const sc = [...document.querySelectorAll(".panel-scroll")].find((e) => getComputedStyle(e).overflowY === "auto" && e.scrollHeight > e.clientHeight + 4 && e.scrollTop + e.clientHeight < e.scrollHeight - 2); if (sc) { const y = sc.scrollTop; sc.scrollTop = y + sc.clientHeight * 0.8; return sc.scrollTop > y; } const y = scrollY; scrollTo(0, y + innerHeight * 0.7); return scrollY > y; })()`); if (!moved) break; await sleep(500); }
      const items = await ev(COLLECT); await ev(`(() => { const sh = document.styleSheets[document.styleSheets.length - 1]; window.__ti = sh.cssRules.length; sh.insertRule("svg text, svg tspan { fill: transparent !important; stroke: transparent !important; }", window.__ti); sh.insertRule("*, *::before, *::after { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; caret-color: transparent !important; }", window.__ti); })()`); await sleep(250);
      const shot = decode(Buffer.from((await send("Page.captureScreenshot", { format: "png" })).result.data, "base64")); await ev(`{ const sh2 = document.styleSheets[document.styleSheets.length - 1]; sh2.deleteRule(window.__ti); sh2.deleteRule(window.__ti); }`);
      let min = 99, who = "", bad = 0, count = 0;
      for (const it of items) { const { rgb, a } = parse(it.c); const alpha = a * it.op; if (alpha < 0.05) continue; let m = 99;
        const nx = Math.min(14, Math.max(2, Math.floor((it.x1 - it.x0) / 6))), ny = Math.min(5, Math.max(2, Math.floor((it.y1 - it.y0) / 5)));
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const px = Math.min(shot.w - 1, Math.floor(it.x0 + ((i + 0.5) / nx) * (it.x1 - it.x0))), py = Math.min(shot.h - 1, Math.floor(it.y0 + ((j + 0.5) / ny) * (it.y1 - it.y0))); const bg = shot.px(px, py); const fg = rgb.map((c, k) => c * alpha + bg[k] * (1 - alpha)); const rr = ratio(fg, bg); if (rr < m) { m = rr; it.worstAt = `${px},${py} bg=${bg.join("/")}`; } }
        const large = it.fs >= 24 || (it.fs >= 18.66 && it.fw >= 700); const need = large ? 3 : 4.5; count++; if (m < need) { bad++; if (m < min) { min = m; who = `${it.tag} "${it.t}" ${it.fs.toFixed(0)}px @${Math.round(it.x0)},${Math.round(it.y0)}-${Math.round(it.x1)},${Math.round(it.y1)} worst pixel ${it.worstAt}`; } }
        worst = Math.min(worst, m / need * 4.5); }
      const row = { theme, w, screen: name + (pass ? "+scroll" : ""), count, bad, min: min === 99 ? null : +min.toFixed(2), who }; rows.push(row);
      console.log(`${row.bad ? "FAIL" : "ok  "} ${row.theme.padEnd(8)} ${String(row.w).padEnd(5)} ${row.screen.padEnd(22)} ${String(row.count).padStart(3)} texts, ${row.bad} below AA${row.bad ? `, worst ${row.min}:1 ${row.who}` : ""}`);
    }
  }
}
console.log(`\nWorst normalised ratio: ${worst.toFixed(2)}:1 (normalised to 4.5). ${rows.filter((r) => r.bad).length} screen passes with a failure out of ${rows.length}.`);
b.close(); process.exit(rows.some((r) => r.bad) ? 1 : 0);for (const theme of themes) for (const w of sizes) {
  for (const s of SCREENS.filter((x) => !only || only.includes(x.name))) {
    const name = s.name;
    await viewport(b, w); await showScreen(b, s, theme); await sleep(300);
    for (const pass of [0, 1, 2, 3, 4, 5]) {
      if (pass) { const moved = await ev(`(() => { const s = [...document.querySelectorAll(".page.editorial,.studio,.photo,.docs")].find((e) => e.offsetParent && e.scrollHeight > e.clientHeight + 4); if (!s) return false; const y = s.scrollTop; s.scrollTop = y + innerHeight * 0.8; return s.scrollTop > y; })()`); if (!moved) break; await sleep(700); }
      const items = await ev(COLLECT); await ev(`(() => { const sh = document.styleSheets[document.styleSheets.length - 1]; window.__ti = sh.cssRules.length; sh.insertRule("svg text, svg tspan { fill: transparent !important; stroke: transparent !important; }", window.__ti); sh.insertRule("*, *::before, *::after { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; caret-color: transparent !important; }", window.__ti); })()`); await sleep(250);
      const shot = decode(Buffer.from((await send("Page.captureScreenshot", { format: "png" })).result.data, "base64")); await ev(`{ const sh2 = document.styleSheets[document.styleSheets.length - 1]; sh2.deleteRule(window.__ti); sh2.deleteRule(window.__ti); }`);
      let min = 99, who = "", bad = 0, count = 0;
      for (const it of items) { const { rgb, a } = parse(it.c); const alpha = a * it.op; if (alpha < 0.05) continue; let m = 99;
        const nx = Math.min(14, Math.max(2, Math.floor((it.x1 - it.x0) / 6))), ny = Math.min(5, Math.max(2, Math.floor((it.y1 - it.y0) / 5)));
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const px = Math.min(shot.w - 1, Math.floor(it.x0 + ((i + 0.5) / nx) * (it.x1 - it.x0))), py = Math.min(shot.h - 1, Math.floor(it.y0 + ((j + 0.5) / ny) * (it.y1 - it.y0))); const bg = shot.px(px, py); const fg = rgb.map((c, k) => c * alpha + bg[k] * (1 - alpha)); const rr = ratio(fg, bg); if (rr < m) { m = rr; it.worstAt = `${px},${py} bg=${bg.join("/")}`; } }
        const large = it.fs >= 24 || (it.fs >= 18.66 && it.fw >= 700); const need = large ? 3 : 4.5; count++; if (m < need) { bad++; if (m < min) { min = m; who = `${it.tag} "${it.t}" ${it.fs.toFixed(0)}px @${Math.round(it.x0)},${Math.round(it.y0)}-${Math.round(it.x1)},${Math.round(it.y1)} worst pixel ${it.worstAt}`; } }
        worst = Math.min(worst, m / need * 4.5); }
      rows.push({ theme, w, screen: name + (pass ? "+scroll" : ""), count, bad, min: min === 99 ? null : +min.toFixed(2), who });
    }
  }
}
for (const r of rows) console.log(`${r.bad ? "FAIL" : "ok  "} ${r.theme.padEnd(8)} ${String(r.w).padEnd(5)} ${r.screen.padEnd(22)} ${String(r.count).padStart(3)} texts, ${r.bad} below AA${r.bad ? `, worst ${r.min}:1 ${r.who}` : ""}`);
console.log(`\nWorst normalised ratio: ${worst.toFixed(2)}:1 (normalised to 4.5). ${rows.filter((r) => r.bad).length} screen passes with a failure out of ${rows.length}.`);
b.close(); process.exit(rows.some((r) => r.bad) ? 1 : 0);
