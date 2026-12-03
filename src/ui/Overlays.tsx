import { useEffect, useRef } from "react";
import { RARITIES, bookById } from "../game/data";
import { fmt, fmtAway } from "../game/format";
import { game, type Snapshot } from "../game/store";
import BookCover from "./BookCover";

export function Toasts({ snap }: { snap: Snapshot }) {
  return (
    <div className="toasts" aria-live="polite">
      {snap.toasts.map((t) => (
        <div key={t.id} className={"toast " + t.kind}>{t.text}</div>
      ))}
    </div>
  );
}

function Modal({ children, onClose, label, cta = "Continue" }: { children: React.ReactNode; onClose: () => void; label: string; cta?: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="modal" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card" role="dialog" aria-modal="true" aria-label={label}>
        {children}
        <button ref={ref} className="cta big" onClick={onClose}>{cta}</button>
      </div>
    </div>
  );
}

export function RevealModal({ snap }: { snap: Snapshot }) {
  const r = snap.reveal;
  if (!r) return null;
  const book = bookById(r.bookId);
  const rar = RARITIES[book.rarity];
  const close = () => game.dismissReveal();
  return (
    <Modal onClose={close} label="You opened a crate" cta="Add to collection">
      <p className="reveal-rarity" style={{ color: rar.color }}>{rar.label}</p>
      <div className="reveal-book"><BookCover book={book} width={150} /></div>
      <h2 className="reveal-title">{book.title}</h2>
      <p className="sub">{book.blurb}</p>
      <p className={"msg " + (r.isNew ? "ok" : "")}>{r.isNew ? `New book! +${(rar.bonus * 100).toFixed(0)}% pages` : `Duplicate. You have ${r.copies}, which makes this bonus stronger.`}</p>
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
