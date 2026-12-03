import { useEffect, useState } from "react";
import { EDITION_MIN_PAGES } from "./game/data";
import { dailyStatus, todayKey } from "./game/engine";
import { fmt, fmtTime } from "./game/format";
import { game } from "./game/store";
import BookButton from "./ui/BookButton";
import Codes from "./ui/Codes";
import Edition from "./ui/Edition";
import { Icon, type IconName } from "./ui/Icon";
import Library from "./ui/Library";
import { RevealModal, Toasts, WelcomeModal } from "./ui/Overlays";
import Quests from "./ui/Quests";
import Settings from "./ui/Settings";
import Shop from "./ui/Shop";
import { useGame } from "./ui/hooks";

type Tab = "shop" | "library" | "codes" | "quests" | "edition" | "settings";

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: "shop", label: "Shop", icon: "cart" },
  { id: "library", label: "Library", icon: "shelf" },
  { id: "codes", label: "Codes", icon: "ticket" },
  { id: "quests", label: "Quests", icon: "trophy" },
  { id: "edition", label: "Edition", icon: "crown" },
  { id: "settings", label: "Settings", icon: "gear" },
];

export default function App() {
  const snap = useGame();
  const { s, d, now } = snap;
  const [tab, setTab] = useState<Tab>("shop");

  useEffect(() => {
    let last = Date.now();
    const id = window.setInterval(() => {
      const n = Date.now();
      game.tick((n - last) / 1000, n);
      last = n;
    }, 100);
    const onVisible = () => {
      if (document.visibilityState === "visible") { last = Date.now(); game.resume(); } else game.save();
    };
    const onLeave = () => game.save();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("beforeunload", onLeave);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", onVisible); window.removeEventListener("beforeunload", onLeave); };
  }, []);

  const boostLeft = Math.max(0, (s.boostUntil - now) / 1000);
  const badges: Partial<Record<Tab, number>> = {
    quests: dailyStatus(s, todayKey()).canClaim ? 1 : 0,
    edition: s.runPages >= EDITION_MIN_PAGES ? 1 : 0,
  };

  return (
    <div className="app">
      <header className="top">
        <h1 className="brand">
          <svg width="34" height="34" viewBox="0 0 64 64" aria-hidden><rect x="10" y="12" width="44" height="40" rx="6" fill="#2ec4b6" stroke="#fff4dc" strokeWidth="4" /><rect x="17" y="22" width="24" height="5" rx="2.5" fill="#ffd166" /><rect x="17" y="31" width="17" height="5" rx="2.5" fill="#ffd166" /><circle cx="47" cy="46" r="7" fill="#6fdc6f" stroke="#2b2a4c" strokeWidth="3" /></svg>
          Bookworm Tycoon
        </h1>
        <div className="wallet" aria-label="Your currencies">
          <span className="chip pages" title="Pages"><Icon name="page" size={18} /> <b>{fmt(s.pages)}</b></span>
          <span className="chip gems" title="Gems"><Icon name="gem" size={18} /> <b>{fmt(s.gems)}</b></span>
          {s.editions > 0 && <span className="chip ed" title="Editions"><Icon name="crown" size={18} /> <b>{s.editions}</b></span>}
        </div>
      </header>

      <main className="layout">
        <section className="stage" aria-label="Read pages">
          <BookButton perClick={d.click} />
          <p className="tap-hint">Tap the book to read</p>
          <div className="stats">
            <div><span className="k">Per second</span><span className="v">{fmt(d.cps)}</span></div>
            <div><span className="k">Per click</span><span className="v">{fmt(d.click)}</span></div>
            <div><span className="k">Bonus</span><span className="v">x{fmt(d.editionMult * (1 + d.bookBonus))}</span></div>
          </div>
          {boostLeft > 0 && <div className="boost-pill"><Icon name="bolt" size={16} /> 2x pages {fmtTime(boostLeft)}</div>}
        </section>

        <section className="panel" aria-label="Game menu">
          <nav className="tabs" aria-label="Sections">
            {TABS.map((t) => (
              <button key={t.id} className={tab === t.id ? "on" : ""} aria-current={tab === t.id ? "page" : undefined} onClick={() => setTab(t.id)}>
                <Icon name={t.icon} size={20} />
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
            {tab === "edition" && <Edition snap={snap} />}
            {tab === "settings" && <Settings snap={snap} />}
          </div>
        </section>
      </main>

      <Toasts snap={snap} />
      <RevealModal snap={snap} />
      <WelcomeModal snap={snap} />
    </div>
  );
}
