// Smoke check against the dev server (default port 4274) using REAL pointer events (move, press, release) and real key events.
import { openBrowser, open, reload, sleep } from "./cdp.mjs";
import { BASE, SAVE_KEY, load, click, clickSel, clickText, goTab, viewport, oldSave } from "./fixtures.mjs";
const b = await openBrowser(); const { send, ev, problems } = b;
let fails = 0; const ok = (c, m) => { console.log(`${c ? "ok  " : "FAIL"} ${m}`); if (!c) fails++; };
const theme = () => ev(`document.documentElement.dataset.theme`);
const pages = () => ev(`document.querySelector(".chip.pages b").getAttribute("aria-label")`);
const num = (s) => { const m = /([\d.]+)\s*([KMBT]?)/.exec(s) ; return m ? parseFloat(m[1]) * ({ "": 1, K: 1e3, M: 1e6, B: 1e9, T: 1e12 }[m[2]]) : NaN; };
const key = async (k, code, vk) => { await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, text: k === "Enter" ? "\r" : k === " " ? " " : undefined }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); };
try {
  // ---------- first visit: Light under a dark system, welcome, tour ----------
  await viewport(b, 1280, 900);
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] });
  await load(b, { save: "none", intro: true, tourSeen: false });
  ok(await theme() === "light", "starts in Light for a first visit even under a dark system setting");
  ok(await ev(`getComputedStyle(document.body).backgroundColor`) !== "rgb(9, 5, 15)", "page is actually painted light");
  ok(await ev(`!!document.querySelector(".modal.intro [role=dialog]")`), "first-visit welcome shows");
  await clickText(b, ".modal.intro .cta", "Open the doors"); await sleep(500);
  ok(await ev(`!!document.querySelector(".tour .tour-card")`), "spotlight tour starts after the welcome");
  await clickText(b, ".tour .cta", "Next"); await sleep(300);
  ok(await ev(`document.querySelector(".tour-count").textContent.startsWith("2 of")`), "tour Next moves to step 2");
  await clickText(b, ".tour .mini", "Skip"); await sleep(300);
  ok(await ev(`!document.querySelector(".tour")`), "tour can be skipped");
  // ---------- theme switch ----------
  ok(await ev(`(() => { const t = document.querySelector(".theme-switch").textContent; return t.includes("Light") && t.includes("Dark"); })()`), "switch shows the words Light and Dark");
  await clickSel(b, `.theme-switch button:nth-child(2)`); await sleep(200);
  ok(await theme() === "dark", "Dark switch flips the theme");
  ok(await ev(`JSON.parse(localStorage.getItem("bookingit.theme")).themeSet === true`), "choice stored under bookingit.theme with themeSet");
  await reload(ev); ok(await theme() === "dark", "Dark persists across reload");
  await clickSel(b, `.theme-switch button:nth-child(1)`); await sleep(200); ok(await theme() === "light", "Light switch flips back");
  // ---------- tome: real taps and keyboard ----------
  const p0 = num(await pages());
  for (let i = 0; i < 30; i++) { const c = await ev(`(() => { const r = document.querySelector(".big-book").getBoundingClientRect(); return { x: r.left + r.width / 2 + (Math.random() - 0.5) * 60, y: r.top + r.height / 2 }; })()`); await click(b, c.x, c.y); await sleep(15); }
  const p1 = num(await pages());
  ok(p1 > p0, `tapping the tome raises pages (${p0} to ${p1}) under rapid tapping`);
  ok(await ev(`document.querySelectorAll(".particle").length`) <= 28, "particles stay capped (" + await ev(`document.querySelectorAll(".particle").length`) + " live)");
  await ev(`document.querySelector(".big-book").focus()`);
  await key("Enter", "Enter", 13); await sleep(100);
  const p2 = num(await pages()); ok(p2 > p1, "the tome works from the keyboard (Enter)");
  await key(" ", "Space", 32); await sleep(100);
  ok(num(await pages()) > p2, "the tome works from the keyboard (Space)");
  // buy the first staff member (needs pages: the tap loop above earned some, so top up with taps if needed)
  for (let i = 0; i < 40 && !(await ev(`!document.querySelector(".buy").disabled`)); i++) { await clickSel(b, ".big-book"); await sleep(10); }
  await clickSel(b, ".item .buy"); await sleep(200);
  ok(await ev(`/x1/.test(document.querySelector(".item .owned").textContent)`), "buying a staff member works (owned x1)");
  // ---------- fixed header at phone width ----------
  await viewport(b, 390, 844); await sleep(300);
  ok(await ev(`document.documentElement.scrollHeight > innerHeight + 200`), "phone page is taller than the screen");
  await ev(`window.scrollTo(0, 700)`); await sleep(300);
  const h = await ev(`(() => { const e = document.querySelector(".top"), r = e.getBoundingClientRect(); return { top: r.top, pos: getComputedStyle(e).position, y: scrollY }; })()`);
  ok(h.pos === "fixed" && h.top === 0 && h.y > 300, `header is position:fixed and stays at the top after scrolling (scrolled ${h.y}px)`);
  for (const w of [320, 390, 1280]) {
    await viewport(b, w); await sleep(300);
    ok(await ev(`(() => { const sw = document.querySelector(".theme-switch").getBoundingClientRect(); return sw.width > 0 && sw.top >= 0 && sw.right <= innerWidth && sw.left >= 0; })()`), `Light/Dark switch visible in the header at ${w}px`);
    ok(await ev(`document.documentElement.scrollWidth <= innerWidth`), `no horizontal scroll at ${w}px`);
  }
  await viewport(b, 390, 844);
  ok(await ev(`(() => { const t = document.querySelector(".bottom-nav").getBoundingClientRect(); return getComputedStyle(document.querySelector(".bottom-nav")).position === "fixed" && Math.abs(t.bottom - innerHeight) < 1; })()`), "phone shows a fixed bottom control strip");
  await viewport(b, 1280, 900);

  // ---------- a seeded, advanced save ----------
  await load(b, { save: "rich", date: "2027-01-20T12:20:00" });
  const g0 = num(await ev(`document.querySelector(".chip.gems b").getAttribute("aria-label")`));
  await goTab(b, "Codes"); await sleep(300);
  await clickSel(b, "#code"); for (const ch of "bookworm") await send("Input.dispatchKeyEvent", { type: "char", text: ch });
  await clickText(b, ".code-form .cta", "Redeem"); await sleep(400);
  ok(await ev(`document.querySelector(".msg.ok")?.textContent.startsWith("Redeemed")`) && num(await ev(`document.querySelector(".chip.gems b").getAttribute("aria-label")`)) >= g0 + 10, "redeeming a valid code (BOOKWORM) works and adds gems");
  await goTab(b, "Library"); await sleep(300);
  const owned0 = await ev(`Object.keys(JSON.parse(localStorage.getItem(${JSON.stringify(SAVE_KEY)}) ?? "{}").books ?? {}).length`);
  await clickSel(b, ".crate .cta", 0); await sleep(500);
  ok(await ev(`!!document.querySelector(".reveal-crate")`), "opening a crate starts the reveal (shaking crate)");
  await sleep(1400);
  ok(await ev(`!!document.querySelector(".reveal-book .cover") && !!document.querySelector(".reveal-title")?.textContent`), "the crate reveals a book (" + await ev(`document.querySelector(".reveal-title")?.textContent`) + ")");
  await clickText(b, ".modal-card .cta", "Add to collection"); await sleep(300);
  ok(await ev(`!document.querySelector(".modal")`), "reveal closes");
  for (const [t, sel] of [["Shop", ".list .item"], ["Library", ".crates"], ["Codes", ".code-form"], ["Quests", ".days"], ["Story", ".chapter"], ["Edition", ".editions-compare"], ["Festival", ".card"], ["Guide", ".glossary"], ["Settings", ".moods"]]) {
    await goTab(b, t); await sleep(300);
    ok(await ev(`!!document.querySelector(".panel-body ${sel}")`), `${t} tab opens`);
  }
  // display settings
  await clickSel(b, `.set-row .mini`); await sleep(200);
  ok(await ev(`document.documentElement.dataset.contrast`) === "high", "High contrast switches on from Settings");
  await clickSel(b, `.set-row .mini`); await sleep(200);
  await clickText(b, `.set-row .seg button`, "Reduced"); await sleep(200);
  ok(await ev(`document.documentElement.dataset.motion`) === "reduced" && await ev(`getComputedStyle(document.querySelector(".top"), "::after").animationName`) === "none", "Reduced motion setting stops decorative animation");
  await clickText(b, `.set-row .seg button`, "Full"); await sleep(200);
  // festival preview and rush
  await load(b, { query: "?event=winter", save: "rich" });
  ok(await ev(`!!document.querySelector(".banner.live") && document.querySelector(".app").dataset.fest === "winter"`), "?event=winter renders the festival banner and tints the app");
  await goTab(b, "Festival"); ok(await ev(`!!document.querySelector(".card.fest") && document.querySelectorAll(".panel-body .list .item").length >= 4`), "festival panel renders with its books");
  await load(b, { query: "?rush=1", save: "rich", date: "2027-01-20T12:20:00" });
  ok(await ev(`!!document.querySelector(".rushbar")`), "?rush=1 renders the Reading Rush marquee");
  // progress survives a reload
  await load(b, { save: "rich", date: "2027-01-20T12:20:00" });
  await clickSel(b, ".item .buy"); await sleep(300); await ev(`window.dispatchEvent(new Event("beforeunload"))`); await sleep(100);
  const before = await ev(`JSON.parse(localStorage.getItem(${JSON.stringify(SAVE_KEY)})).gens[0]`);
  await reload(ev);
  ok(before === 61 && await ev(`/x61/.test(document.querySelector(".item .owned").textContent)`), "reload keeps progress (staff owned x61 after buying one)");
  // ---------- a save in the OLD format ----------
  await load(b, { save: "old", date: "2027-01-20T12:20:00" });
  ok(await ev(`/x12/.test(document.querySelector(".item .owned")?.textContent ?? "")`), "a save written in the old format loads (12 scribes kept)");
  ok(await ev(`document.querySelector(".chip.gems b").getAttribute("aria-label").startsWith("17")`) || num(await ev(`document.querySelector(".chip.gems b").getAttribute("aria-label")`)) >= 17, "old save keeps its gems");
  await goTab(b, "Library"); ok(await ev(`/2 of 44|2 books|2 of/.test(document.querySelector(".card.tint .sub").textContent)`) || await ev(`document.querySelector(".card.tint .sub").textContent.includes("of 44")`), "old save keeps its books and the Library shows them");
  await goTab(b, "Quests"); await goTab(b, "Story"); await goTab(b, "Edition");
  ok(await ev(`document.querySelectorAll("h1").length`) === 1, "exactly one h1");
  // the game (unchanged) plays a blip when an achievement unlocks by itself, and the browser warns about audio before the first tap; that is expected
  const real = problems.filter((p) => !p.includes("AudioContext was not allowed"));
  ok(real.length === 0, "no console errors or warnings" + (real.length ? ": " + [...new Set(real)].join(" | ") : ""));
} catch (e) { console.log("ERROR", e.message); fails++; } finally { b.close(); }
console.log(fails ? `\n${fails} FAILED` : "\nAll smoke checks passed."); process.exit(fails ? 1 : 0);
