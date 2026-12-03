import { useRef, useState } from "react";
import { fmt } from "../game/format";
import { game } from "../game/store";

interface Floater { id: number; x: number; y: number; text: string }

/** The big clickable tome: dark leather, gold sigil, a bookmark ribbon. */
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

  const star = Array.from({ length: 16 }, (_, i) => {
    const a = (i * Math.PI) / 8 - Math.PI / 2, r = i % 2 ? 15 : 34;
    return `${(162 + Math.cos(a) * r).toFixed(1)},${(150 + Math.sin(a) * r).toFixed(1)}`;
  }).join(" ");

  return (
    <div className="book-stage" ref={box}>
      <button className="big-book" onClick={onClick} aria-label={`Read a page. Earns ${fmt(perClick)} pages`}>
        <svg viewBox="0 0 300 300" width="100%" aria-hidden>
          <defs>
            <linearGradient id="leather" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#6d1a30" />
              <stop offset="1" stopColor="#3a0c1b" />
            </linearGradient>
            <linearGradient id="spine" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#2b0812" />
              <stop offset="1" stopColor="#4a1224" />
            </linearGradient>
          </defs>
          <ellipse cx="150" cy="284" rx="118" ry="11" fill="#000" opacity="0.45" />
          {/* page block */}
          <rect x="62" y="248" width="196" height="26" rx="4" fill="#efe3c4" stroke="#07040c" strokeWidth="6" />
          <path d="M80 256h160M80 265h160" stroke="#c9b98f" strokeWidth="3" strokeLinecap="round" />
          {/* ribbon */}
          <path d="M214 252v36l11-9 11 9v-36" fill="#b3263e" stroke="#07040c" strokeWidth="5" strokeLinejoin="round" />
          {/* cover */}
          <rect x="40" y="40" width="216" height="216" rx="9" fill="url(#leather)" stroke="#07040c" strokeWidth="7" />
          <path d="M40 49a9 9 0 0 1 9-9h30v216H49a9 9 0 0 1-9-9z" fill="url(#spine)" stroke="#07040c" strokeWidth="7" strokeLinejoin="round" />
          <path d="M52 66h16M52 80h16M52 216h16M52 230h16" stroke="#d9ae5a" strokeWidth="4" strokeLinecap="round" />
          {/* foil frame */}
          <rect x="94" y="60" width="140" height="176" rx="3" fill="none" stroke="#d9ae5a" strokeWidth="3.5" />
          <rect x="102" y="68" width="124" height="160" rx="2" fill="none" stroke="#d9ae5a" strokeWidth="1.5" opacity="0.8" />
          {/* sigil */}
          <circle cx="162" cy="150" r="46" fill="none" stroke="#d9ae5a" strokeWidth="3" />
          <circle cx="162" cy="150" r="38" fill="none" stroke="#d9ae5a" strokeWidth="1.2" opacity="0.8" />
          <polygon points={star} fill="#d9ae5a" />
          <circle cx="162" cy="150" r="6" fill="#3a0c1b" stroke="#d9ae5a" strokeWidth="2" />
          {[[110, 76], [218, 76], [110, 220], [218, 220]].map(([x, y]) => (
            <path key={x + "-" + y} d={`M${x} ${y - 6}l6 6-6 6-6-6z`} fill="#d9ae5a" />
          ))}
          <path d="M122 206h80" stroke="#d9ae5a" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
          {/* clasp */}
          <rect x="246" y="130" width="18" height="46" rx="3" fill="#d9ae5a" stroke="#07040c" strokeWidth="5" />
          <circle cx="255" cy="153" r="3.5" fill="#3a0c1b" />
        </svg>
      </button>
      {floaters.map((f) => (
        <span key={f.id} className="floater" style={{ left: f.x, top: f.y }}>{f.text}</span>
      ))}
    </div>
  );
}
