import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { EDITION_MIN_PAGES } from "./game/data";
import { dailyStatus, eventGiftReady, nextGoal, questsClaimable, todayKey, weeklyClaimable } from "./game/engine";
import { storyUnread } from "./game/story";
import { fmt, fmtTime } from "./game/format";
import { game } from "./game/store";
import BookButton from "./ui/BookButton";
import Codes from "./ui/Codes";
import ComingUp from "./ui/ComingUp";
import Edition from "./ui/Edition";
import EventBanner, { RushBar } from "./ui/EventBanner";
import EventPanel from "./ui/EventPanel";
import Guide from "./ui/Guide";
import { Icon, type IconName } from "./ui/Icon";
import Intro from "./ui/Intro";
import Tour from "./ui/Tour";
import Library from "./ui/Library";
import { RevealModal, Toasts, WelcomeModal } from "./ui/Overlays";
import Quests from "./ui/Quests";
import Settings from "./ui/Settings";
import Story from "./ui/Story";
import Shop from "./ui/Shop";
import { promptInstall } from "./game/install";
import BottomNav from "./ui/BottomNav";
import CountUp from "./ui/CountUp";
import ThemeSwitch from "./ui/ThemeSwitch";
import { useGame, useInstall } from "./ui/hooks";

export type Tab = "shop" | "library" | "codes" | "quests" | "story" | "edition" | "festival" | "guide" | "settings";

export const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: "shop", label: "Shop", icon: "cart" },
  { id: "library", label: "Library", icon: "shelf" },
  { id: "codes", label: "Codes", icon: "ticket" },
  { id: "quests", label: "Quests", icon: "trophy" },
  { id: "story", label: "Story", icon: "book" },
  { id: "edition", label: "Edition", icon: "crown" },
  { id: "festival", label: "Festival", icon: "calendar" },
];

export default function App() {
  const snap = useGame();
  const { s, d, now, rush, ev } = snap;
  const [tab, setTab] = useState<Tab>("shop");
  const install = useInstall();
  const panelRef = useRef<HTMLElement>(null);
  const headRef = useRef<HTMLElement>(null);

  // the header is fixed, so the page keeps its height in a CSS variable (it wraps onto two rows on a phone)
  useLayoutEffect(() => {
    const el = headRef.current;
    if (!el) return;
    const set = () => document.documentElement.style.setProperty("--head-h", Math.ceil(el.getBoundingClientRect().height) + "px");
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const go = (t: Tab) => {
    setTab(t);
    // on a phone the menu sits below the tome, so bring it into view
    if (window.matchMedia("(max-width: 700px)").matches) requestAnimationFrame(() => panelRef.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };

  useEffect(() => {
    let last = Date.now();
    const id = window.setInterval(() => {
      const n = Date.now();
      game.tick((n - last) / 1000, n);
      last = n;
    }, 100);
    const onVisible = () => {
      const visible = document.visibilityState === "visible";
      game.audioVisible(visible);
      if (visible) { last = Date.now(); game.resume(); } else game.save();
    };
    const onLeave = () => game.save();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("beforeunload", onLeave);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", onVisible); window.removeEventListener("beforeunload", onLeave); };
  }, []);

  // the tab title shows what is waiting, so a background tab can pull a player back
  const waiting = (dailyStatus(s, todayKey()).canClaim ? 1 : 0) + questsClaimable(s, now) + weeklyClaimable(s, now) + storyUnread(s);
  useEffect(() => {
    document.title = rush.active ? "Reading Rush is on! · Booking It" : waiting > 0 ? `(${waiting}) Rewards waiting · Booking It` : "Booking It";
  }, [rush.active, waiting]);

  const boostLeft =Math.max(0, (s.boostUntil - now) / 1000);
  const goal = nextGoal(s);
  const badges: Partial<Record<Tab, number>> = {
    quests: (dailyStatus(s, todayKey()).canClaim ? 1 : 0) + weeklyClaimable(s, now) + questsClaimable(s, now),
    story: storyUnread(s),
    edition: s.runPages >= EDITION_MIN_PAGES ? 1 : 0,
    festival: ev && eventGiftReady(s, todayKey(), now) ? 1 : 0,
  };
  const tokens = ev ? (s.event.key === ev.key ? s.event.tokens : 0) : 0;
  const mults: { label: string; on: boolean }[] = [
    { label: `Books +${(d.bookBonus * 100).toFixed(d.bookBonus * 100 < 10 ? 1 : 0)}%`, on: d.bookBonus > 0 },
    { label: `Editions x${(d.editionMult).toFixed(1)}`, on: s.editions > 0 },
    { label: `Upgrades x${fmt(d.globalMult)}`, on: d.globalMult > 1 },
    { label: `Festival x${fmt(d.eventMult)}`, on: d.eventMult > 1 },
    { label: "Rush x2", on: d.rushMult > 1 },
    { label: "Boost x2", on: d.boostMult > 1 },
  ];

  return (
    <div className="app" data-fest={ev?.def.id}>
      <a className="skip" href="#main">Skip to the game</a>
      <header className="top" ref={headRef}>
        <h1 className="brand">
          <svg className="brand-mark" width="30" height="30" viewBox="0 0 32 32" aria-hidden><rect x="2" y="2" width="28" height="28" rx="7" fill="#12081f" stroke="#ff2e93" strokeWidth="2" /><path d="M7 9h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H7zM25 9h-7a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h7z" fill="none" stroke="#5deaff" strokeWidth="1.8" strokeLinejoin="round" /><path d="M16 3.5l1.2 2.6 2.6 1.2-2.6 1.2L16 11l-1.2-2.5-2.6-1.2 2.6-1.2z" fill="#ffc95a" /></svg>
          <span className="brand-text">Booking It</span>
        </h1>
        <div className="wallet" role="group" aria-label="Your currencies">
          <span className="chip pages" title="Pages"><Icon name="page" size={18} /> <b aria-label={`${fmt(s.pages)} pages`}><CountUp value={s.pages} format={fmt} /></b></span>
          <span className="chip gems" title="Gems"><Icon name="gem" size={18} /> <b aria-label={`${fmt(s.gems)} gems`}><CountUp value={s.gems} format={fmt} /></b></span>
          {ev && <span className="chip tok" title={ev.def.token}><Icon name={ev.def.icon} size={18} /> <b aria-label={`${tokens} ${ev.def.token}`}><CountUp value={tokens} format={(n) => String(Math.round(n))} /></b></span>}
          {s.editions > 0 && <span className="chip ed" title="Editions"><Icon name="crown" size={18} /> <b aria-label={`${s.editions} editions`}>{s.editions}</b></span>}
        </div>
        <ThemeSwitch />
        <div className="top-actions">
          {install === "promptable" && <button className="icon-btn" onClick={() => void promptInstall()} aria-label="Install the app" title="Install the app"><Icon name="download" size={22} /></button>}
          <button className={"icon-btn" + (s.ambient.on ? " on" : "")} onClick={() => game.toggleAmbient()} aria-pressed={s.ambient.on} aria-label="Ambient sound" title={s.ambient.on ? "Ambient sound: on" : "Ambient sound: off"}><Icon name="music" size={22} /></button>
          <button className={"icon-btn" + (tab === "guide" ? " on" : "")} onClick={() => setTab(tab === "guide" ? "shop" : "guide")} aria-label="How to play" title="How to play"><Icon name="help" size={22} /></button>
          <button className={"icon-btn" + (tab === "settings" ? " on" : "")} onClick={() => setTab(tab === "settings" ? "shop" : "settings")} aria-label="Settings" title="Settings"><Icon name="gear" size={22} /></button>
        </div>
      </header>

      <section className="live" aria-label="What is on right now">
        <EventBanner snap={snap} onOpen={() => setTab("festival")} />
        <RushBar snap={snap} />
      </section>

      <main className="layout" id="main" tabIndex={-1}>
        <section className="stage" aria-label="Read pages">
          <div className="goal" aria-live="polite" data-tour="goal">
            <span className="goal-label"><Icon name="quill" size={14} /> Your next step</span>
            <p className="goal-text">{goal.text}</p>
            {goal.target !== undefined && (
              <div className="bar slim" role="progressbar" aria-label="Progress to your next step" aria-valuenow={Math.min(goal.value ?? 0, goal.target)} aria-valuemin={0} aria-valuemax={goal.target}>
                <div style={{ width: Math.min(100, ((goal.value ?? 0) / goal.target) * 100) + "%" }} />
              </div>
            )}
          </div>

          <BookButton perClick={d.click} />
          <p className="tap-hint">Tap the tome to read</p>

          <div className="stats">
            <div><span className="k">Per second</span><span className="v"><CountUp value={d.cps} format={fmt} /></span></div>
            <div><span className="k">Per read</span><span className="v"><CountUp value={d.click} format={fmt} /></span></div>
            <div><span className="k">Total bonus</span><span className="v">x<CountUp value={d.allMult} format={fmt} /></span></div>
          </div>

          <ul className="mults" aria-label="What is boosting your pages">
            {mults.filter((m) => m.on).map((m) => <li key={m.label}>{m.label}</li>)}
            {mults.every((m) => !m.on) && <li className="none">No bonuses yet. Collect books to earn some.</li>}
          </ul>

          <ComingUp snap={snap} onOpen={go} />
          {snap.mood.playing && <div className="nowplaying" aria-label={`Ambient sound: ${snap.mood.name}`}><span className="eq" aria-hidden><i /><i /><i /></span>{snap.mood.name}</div>}
          {boostLeft > 0 && <div className="boost-pill"><Icon name="bolt" size={16} /> Boost 2x · {fmtTime(boostLeft)}</div>}
        </section>

        <section className="panel" aria-label="Game menu" ref={panelRef}>
          <nav className="tabs" aria-label="Sections" data-tour="menu">
            {TABS.map((t) => (
              <button key={t.id} data-tour={t.id === "quests" ? "quests" : undefined} className={tab === t.id ? "on" : ""} aria-current={tab === t.id ? "page" : undefined} onClick={() => setTab(t.id)}>
                <Icon name={t.icon} size={19} />
                <span>{t.label}</span>
                {!!badges[t.id] && <i className="num-badge" aria-label="Ready">{badges[t.id]}</i>}
              </button>
            ))}
          </nav>
          <div className="panel-scroll">
            {tab === "shop" && <Shop snap={snap} />}
            {tab === "library" && <Library snap={snap} />}
            {tab === "codes" && <Codes snap={snap} />}
            {tab === "quests" && <Quests snap={snap} />}
            {tab === "story" && <Story snap={snap} />}
            {tab === "edition" && <Edition snap={snap} />}
            {tab === "festival" && <EventPanel snap={snap} />}
            {tab === "guide" && <Guide />}
            {tab === "settings" && <Settings snap={snap} />}
          </div>
        </section>
      </main>

      <BottomNav tab={tab} onGo={go} badges={badges} snap={snap} />

      <Toasts snap={snap} />
      <RevealModal snap={snap} />
      <WelcomeModal snap={snap} />
      <Intro open={snap.intro} />
      <Tour open={snap.tour} />
    </div>
  );
}
