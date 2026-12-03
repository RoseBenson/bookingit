import { useEffect, useState } from "react";
import type { Tab } from "../App";
import { promptInstall } from "../game/install";
import { game, type Snapshot } from "../game/store";
import { Icon, type IconName } from "./Icon";
import { useInstall } from "./hooks";

const MAIN: { id: Tab; label: string; icon: IconName }[] = [
  { id: "shop", label: "Shop", icon: "cart" },
  { id: "library", label: "Library", icon: "shelf" },
  { id: "quests", label: "Quests", icon: "trophy" },
  { id: "story", label: "Story", icon: "book" },
];
const MORE_TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: "codes", label: "Codes", icon: "ticket" },
  { id: "edition", label: "Edition", icon: "crown" },
  { id: "festival", label: "Festival", icon: "calendar" },
];

/** Phone navigation: four main sections and a More sheet for the rest, plus sound, help and settings. */
export default function BottomNav({ tab, onGo, badges, snap }: { tab: Tab; onGo: (t: Tab) => void; badges: Partial<Record<Tab, number>>; snap: Snapshot }) {
  const [more, setMore] = useState(false);
  const install = useInstall();
  const moreActive = MORE_TABS.some((t) => t.id === tab) || tab === "guide" || tab === "settings";
  const moreBadge = MORE_TABS.reduce((n, t) => n + (badges[t.id] ?? 0), 0);

  useEffect(() => {
    if (!more) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMore(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [more]);

  const pick = (t: Tab) => { setMore(false); onGo(t); };

  return (
    <>
      {more && (
        <div className="sheet-back" onClick={() => setMore(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label="More" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-grip" aria-hidden />
            <ul>
              {MORE_TABS.map((t) => (
                <li key={t.id}>
                  <button className={tab === t.id ? "on" : ""} onClick={() => pick(t.id)}>
                    <Icon name={t.icon} size={20} /> <span>{t.label}</span>
                    {!!badges[t.id] && <i className="num-badge inline" aria-label="Ready">{badges[t.id]}</i>}
                  </button>
                </li>
              ))}
              <li className="sep" aria-hidden />
              <li><button onClick={() => game.toggleAmbient()} aria-pressed={snap.s.ambient.on}><Icon name="music" size={20} /> <span>Ambient sound</span><span className="state">{snap.s.ambient.on ? "On" : "Off"}</span></button></li>
              <li><button className={tab === "guide" ? "on" : ""} onClick={() => pick("guide")}><Icon name="help" size={20} /> <span>How to play</span></button></li>
              <li><button className={tab === "settings" ? "on" : ""} onClick={() => pick("settings")}><Icon name="gear" size={20} /> <span>Settings</span></button></li>
              {install === "promptable" && <li><button onClick={() => { setMore(false); void promptInstall(); }}><Icon name="download" size={20} /> <span>Install the app</span></button></li>}
            </ul>
          </div>
        </div>
      )}
      <nav className="bottom-nav" aria-label="Sections" data-tour="menu">
        {MAIN.map((t) => (
          <button key={t.id} data-tour={t.id === "quests" ? "quests" : undefined} className={tab === t.id ? "on" : ""} aria-current={tab === t.id ? "page" : undefined} onClick={() => pick(t.id)}>
            <Icon name={t.icon} size={22} />
            <span>{t.label}</span>
            {!!badges[t.id] && <i className="num-badge" aria-label="Ready">{badges[t.id]}</i>}
          </button>
        ))}
        <button className={moreActive || more ? "on" : ""} aria-expanded={more} aria-haspopup="dialog" onClick={() => setMore(!more)}>
          <Icon name="more" size={22} />
          <span>More</span>
          {moreBadge > 0 && <i className="num-badge" aria-label="Ready">{moreBadge}</i>}
        </button>
      </nav>
    </>
  );
}
