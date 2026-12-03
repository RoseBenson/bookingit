import { useEffect, useRef } from "react";
import { game } from "../game/store";
import { Icon, type IconName } from "./Icon";

const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: "page", title: "Read", text: "Tap the tome to earn Pages. Pages are your money." },
  { icon: "cart", title: "Hire", text: "Spend pages on staff who read for you around the clock, even while you're away." },
  { icon: "shelf", title: "Collect", text: "Open crates to find books. Every book you own boosts all your pages, permanently." },
  { icon: "ticket", title: "Redeem codes", text: "Type codes into the Codes tab for free gems, boosts and pages." },
  { icon: "clock", title: "Come back often", text: "Daily rewards, a Reading Rush every hour, and seasonal festivals with limited books." },
];

/** First-visit welcome. Also opens from the ? button in the header. */
export default function Intro({ open }: { open: boolean }) {
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    btn.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") game.closeIntro(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  if (!open) return null;
  return (
    <div className="modal intro" onClick={(e) => { if (e.target === e.currentTarget) game.closeIntro(); }}>
      <div className="modal-card wide" role="dialog" aria-modal="true" aria-labelledby="intro-title">
        <p className="eyebrow">A library idle game</p>
        <h2 id="intro-title" className="display-title">Booking It</h2>
        <p className="lead">
          The Hollow Archive has stood empty for a hundred years. You just inherited the keys. Every page you read feeds the library, and the library
          pays you back in staff, secrets and books that are not entirely ordinary.
        </p>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <span className="step-n">{i + 1}</span>
              <span className="step-i"><Icon name={s.icon} size={20} /></span>
              <div><strong>{s.title}.</strong> <span>{s.text}</span></div>
            </li>
          ))}
        </ol>
        <button ref={btn} className="cta big" onClick={() => game.closeIntro()}>Open the doors</button>
        <button className="mini center" onClick={() => { game.setAmbient(true); game.closeIntro(); }}><Icon name="music" size={16} /> Open the doors with ambient sound</button>
        <p className="fine">Free to play, no account. Your progress is saved in this browser. A fan-made game, not affiliated with Roblox.</p>
      </div>
    </div>
  );
}
