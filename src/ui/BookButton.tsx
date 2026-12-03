import { useRef, useState } from "react";
import { game } from "../game/store";
import { fmt } from "../game/format";

interface Floater { id: number; x: number; y: number; text: string }

/** The big clickable book with its worm mascot. */
export default function BookButton({ perClick }: { perClick: number }) {
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const id = useRef(1);
  const box = useRef<HTMLDivElement>(null);

  const onClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const gained = game.click();
    const r = box.current!.getBoundingClientRect();
    // keyboard clicks have no pointer position, so float from the middle
    const keyboard = e.detail === 0;
    const x = keyboard ? r.width / 2 : e.clientX - r.left;
    const y = keyboard ? r.height / 2 : e.clientY - r.top;
    const f = { id: id.current++, x: x + (Math.random() - 0.5) * 30, y, text: "+" + fmt(gained) };
    setFloaters((l) => [...l.slice(-12), f]);
    window.setTimeout(() => setFloaters((l) => l.filter((o) => o.id !== f.id)), 900);
  };

  return (
    <div className="book-stage" ref={box}>
      <button className="big-book" onClick={onClick} aria-label={`Read a page. Earns ${fmt(perClick)} pages`}>
        <svg viewBox="0 0 300 280" width="100%" aria-hidden>
          <ellipse cx="150" cy="262" rx="112" ry="13" fill="#2b2a4c" opacity="0.18" />
          {/* worm */}
          <g className="worm">
            <path d="M214 128c24-4 46-24 42-52-3-20-24-30-40-18" fill="none" stroke="#2b2a4c" strokeWidth="30" strokeLinecap="round" />
            <path d="M214 128c24-4 46-24 42-52-3-20-24-30-40-18" fill="none" stroke="#6fdc6f" strokeWidth="22" strokeLinecap="round" />
            <circle cx="214" cy="58" r="26" fill="#6fdc6f" stroke="#2b2a4c" strokeWidth="6" />
            <circle cx="206" cy="54" r="7" fill="#fff" stroke="#2b2a4c" strokeWidth="3" />
            <circle cx="224" cy="54" r="7" fill="#fff" stroke="#2b2a4c" strokeWidth="3" />
            <circle cx="208" cy="55" r="3" fill="#2b2a4c" />
            <circle cx="226" cy="55" r="3" fill="#2b2a4c" />
            <path d="M205 70q10 9 20 0" fill="none" stroke="#2b2a4c" strokeWidth="4" strokeLinecap="round" />
            <path d="M200 36q-5-14 4-20M222 34q4-14 14-16" fill="none" stroke="#2b2a4c" strokeWidth="4" strokeLinecap="round" />
          </g>
          {/* closed hardback: page edges, cover, spine, title plate, ribbon */}
          <rect x="64" y="226" width="196" height="30" rx="6" fill="#fff4dc" stroke="#2b2a4c" strokeWidth="7" />
          <path d="M84 236h160M84 246h160" stroke="#d9cfb4" strokeWidth="4" strokeLinecap="round" />
          <path d="M214 250v26l11-9 11 9v-26" fill="#ff5d8f" stroke="#2b2a4c" strokeWidth="6" strokeLinejoin="round" />
          <rect x="38" y="84" width="216" height="168" rx="14" fill="#2ec4b6" stroke="#2b2a4c" strokeWidth="7" />
          <path d="M38 98a14 14 0 0 1 14-14h26v168H52a14 14 0 0 1-14-14z" fill="#1f9d92" stroke="#2b2a4c" strokeWidth="7" strokeLinejoin="round" />
          <path d="M50 110h18M50 126h18M50 210h18M50 226h18" stroke="#ffd166" strokeWidth="6" strokeLinecap="round" />
          <rect x="98" y="108" width="132" height="84" rx="10" fill="#fff4dc" stroke="#2b2a4c" strokeWidth="5" />
          <path d="M116 130h96M116 148h70" stroke="#ffd166" strokeWidth="9" strokeLinecap="round" />
          <path transform="translate(190 152) scale(1.25)" d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" fill="#ff9f1c" stroke="#2b2a4c" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M104 214h120" stroke="#1f9d92" strokeWidth="6" strokeLinecap="round" opacity="0.55" />
        </svg>
      </button>
      {floaters.map((f) => (
        <span key={f.id} className="floater" style={{ left: f.x, top: f.y }}>{f.text}</span>
      ))}
    </div>
  );
}
