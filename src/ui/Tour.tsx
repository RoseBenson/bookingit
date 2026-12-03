import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { game } from "../game/store";

interface Step { target: string; title: string; text: string }

const STEPS: Step[] = [
  { target: "tome", title: "Tap the tome", text: "Every tap reads a page. Pages are your money, so start here." },
  { target: "goal", title: "Your next step", text: "This line always tells you what to do next, and fills up as you get closer." },
  { target: "menu", title: "Spend your pages", text: "Hire staff in the Shop. They read for you all day, even when this tab is closed." },
  { target: "quests", title: "Come back daily", text: "Quests and a daily reward live here. A small streak adds up fast." },
];

/** The first target on the page that is actually on screen (the quests tab exists twice: top tabs and bottom nav). */
function findTarget(name: string): HTMLElement | null {
  const all = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`));
  return all.find((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }) ?? null;
}

interface Box { top: number; left: number; width: number; height: number }

/** A short spotlight walkthrough, shown once after the welcome. Also replayable from How to play. */
export default function Tour({ open }: { open: boolean }) {
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const next = useRef<HTMLButtonElement>(null);
  const step = STEPS[i];

  useEffect(() => { if (open) setI(0); }, [open]);

  const measure = () => {
    const el = findTarget(step.target);
    if (!el) { setBox(null); return; }
    const r = el.getBoundingClientRect();
    setBox({ top: r.top, left: r.left, width: r.width, height: r.height });
  };

  useLayoutEffect(() => {
    if (!open) return;
    const el = findTarget(step.target);
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight) el.scrollIntoView({ block: "center" });
    }
    measure();
    const t = window.setTimeout(measure, 120); // after any scroll settles
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => { clearTimeout(t); window.removeEventListener("resize", measure); window.removeEventListener("scroll", measure, true); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, i]);

  useEffect(() => {
    if (!open) return;
    next.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") game.closeTour(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, i]);

  if (!open) return null;
  const last = i === STEPS.length - 1;
  const pad = 8;

  // the card goes below the highlight when there is room, otherwise above it
  const vh = window.innerHeight, vw = window.innerWidth;
  const cardW = Math.min(320, vw - 24);
  let style: React.CSSProperties = { width: cardW, left: Math.max(12, (vw - cardW) / 2), top: vh / 2 - 80 };
  if (box) {
    const below = box.top + box.height + pad + 12;
    const roomBelow = vh - below > 170;
    const top = roomBelow ? below : Math.max(12, box.top - pad - 12 - 160);
    const left = Math.min(Math.max(12, box.left + box.width / 2 - cardW / 2), vw - cardW - 12);
    style = { width: cardW, left, top };
  }

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      {box
        ? <div className="tour-spot" style={{ top: box.top - pad, left: box.left - pad, width: box.width + pad * 2, height: box.height + pad * 2 }} />
        : <div className="tour-dim" />}
      <div className="tour-card" style={style}>
        <p className="tour-count">{i + 1} of {STEPS.length}</p>
        <h2 id="tour-title">{step.title}</h2>
        <p>{step.text}</p>
        <div className="tour-actions">
          <button className="mini" onClick={() => game.closeTour()}>Skip</button>
          <button ref={next} className="cta" onClick={() => (last ? game.closeTour() : setI(i + 1))}>{last ? "Start reading" : "Next"}</button>
        </div>
      </div>
    </div>
  );
}
