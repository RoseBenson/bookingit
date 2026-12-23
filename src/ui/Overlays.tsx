import { useEffect, useRef, useState } from "react";
import { RARITIES, bookById } from "../game/data";
import type { Rarity } from "../game/types";
import { fmt, fmtAway } from "../game/format";
import { game, type Snapshot } from "../game/store";
import BookCover from "./BookCover";
import { burst } from "./fx";
import { CrateArt } from "./Library";
import { motionReduced } from "./theme";

export function Toasts({ snap }: { snap: Snapshot }) {
  return (
    <div className="toasts" aria-live="polite">
      {snap.toasts.map((t) => (
        <div key={t.id} className={"toast " + t.kind}>{t.text}</div>
      ))}
    </div>
  );
}

function Modal({ children, onClose, label, cta = "Continue", firstFocus }: { children: React.ReactNode; onClose: () => void; label: string; cta?: string; firstFocus?: boolean }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, firstFocus]);
  return (
    <div className="modal" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card" role="dialog" aria-modal="true" aria-label={label}>
        {children}
        <button ref={ref} className="cta big" onClick={onClose}>{cta}</button>
      </div>
    </div>
  );
}

const RAY: Record<Rarity, string> = { common: "#aebbd1", rare: "#3fd0ff", epic: "#c99aff", legendary: "#ffc23a", event: "#5dffb6" };

/** Opening a crate: it shakes, then the book slams in with rays and a flash in its rarity colour. */
export function RevealModal({ snap }: { snap: Snapshot }) {
  const r = snap.reveal;
  const [phase, setPhase] = useState<0 | 1>(0);
  const stage = useRef<HTMLDivElement>(null);
  const key = r ? r.bookId + ":" + r.copies + ":" + snap.s.opened : "";
  useEffect(() => {
    if (!r) return;
    if (motionReduced()) { setPhase(1); return; }
    setPhase(0);
    const t = window.setTimeout(() => setPhase(1), 1100);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => {
    if (!r || phase !== 1 || !stage.current) return;
    const rar = bookById(r.bookId).rarity;
    const n = rar === "legendary" ? 14 : rar === "epic" ? 9 : rar === "rare" ? 6 : 3;
    burst(stage.current, 110, 120, n, [RAY[rar], "#ffffff", "#ffc95a"]);
  }, [phase, key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!r) return null;
  const book = bookById(r.bookId);
  const rar = RARITIES[book.rarity];
  const close = () => game.dismissReveal();
  const opening = phase === 0;
  return (
    <Modal onClose={opening ? () => setPhase(1) : close} label="You opened a crate" cta={opening ? "Reveal" : "Add to collection"} firstFocus={opening}>
      <div className="sr-only" role="status">{opening ? "Opening the crate" : `${rar.label}: ${book.title}. ${r.isNew ? "New book." : `Duplicate, you have ${r.copies}.`}`}</div>
      <div className="reveal-stage" ref={stage} style={{ "--rc": RAY[book.rarity] } as React.CSSProperties}>
        <div className="reveal-rays" aria-hidden />
        {opening
          ? <div className="reveal-crate" aria-hidden><CrateArt gilded={r.crate === "gilded"} size={150} /></div>
          : <><div className="reveal-flash" aria-hidden /><div className="reveal-book"><BookCover book={book} width={150} /></div></>}
      </div>
      {!opening && (
        <div className="reveal-text">
          <p className={"rar reveal-rarity r-" + book.rarity}>{rar.label}</p>
          <h2 className="reveal-title">{book.title}</h2>
          <p className="sub">{book.blurb}</p>
          <p className={"msg " + (r.isNew ? "ok" : "")}>{r.isNew ? `New book! +${(rar.bonus * 100).toFixed(0)}% pages` : `Duplicate. You have ${r.copies}, which makes this bonus stronger.`}</p>
        </div>
      )}
    </Modal>
  );
}

export function WelcomeModal({ snap }: { snap: Snapshot }) {
  const w = snap.welcome;
  if (!w) return null;
  return (
    <Modal onClose={() => game.dismissWelcome()} label="Welcome back" cta="Back to work">
      <h2 className="reveal-title">Welcome back!</h2>
      <p className="sub">You were away for {fmtAway(w.seconds)}. Your staff kept reading and earned</p>
      <p className="big-stat center">{fmt(w.pages)} pages</p>
    </Modal>
  );
}
