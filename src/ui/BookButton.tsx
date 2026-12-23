import { useRef, useState } from "react";
import { fmt } from "../game/format";
import { game } from "../game/store";
import { burst } from "./fx";
import { motionReduced } from "./theme";

interface Floater { id: number; x: number; y: number; text: string }

const SPARKS = ["#ffffff", "#ffc95a", "#5deaff", "#ff7ab9"];

/** The big tap target: a glowing arcade tome on a ringed plinth. It squashes when pressed, stretches when released and throws pages. */
export default function BookButton({ perClick }: { perClick: number }) {
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const id = useRef(1);
  const box = useRef<HTMLDivElement>(null);
  const tome = useRef<SVGSVGElement>(null);
  const anim = useRef<Animation | null>(null);

  const onClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const gained = game.click();
    const r = box.current!.getBoundingClientRect();
    // keyboard clicks have no pointer position, so float from the middle
    const keyboard = e.detail === 0;
    const x = keyboard ? r.width / 2 : e.clientX - r.left;
    const y = keyboard ? r.height * 0.42 : e.clientY - r.top;
    const f = { id: id.current++, x: x + (Math.random() - 0.5) * 30, y, text: "+" + fmt(gained) };
    setFloaters((l) => [...l.slice(-8), f]);
    window.setTimeout(() => setFloaters((l) => l.filter((o) => o.id !== f.id)), 900);
    if (!motionReduced()) {
      burst(box.current!, x, y, 4, SPARKS);
      anim.current?.cancel();
      anim.current = tome.current?.animate?.(
        [{ transform: "scale(1.07, 0.91)" }, { transform: "scale(0.95, 1.07)", offset: 0.5 }, { transform: "scale(1, 1)" }],
        { duration: 240, easing: "ease-out" },
      ) ?? null;
    }
  };

  const star = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4 - Math.PI / 2, rr = i % 2 ? 7 : 24;
    return `${(160 + Math.cos(a) * rr).toFixed(1)},${(128 + Math.sin(a) * rr).toFixed(1)}`;
  }).join(" ");

  return (
    <div className="book-stage" ref={box} data-tour="tome">
      <button className="big-book" onClick={onClick} aria-label={`Read a page. Earns ${fmt(perClick)} pages`}>
        <svg className="tome" ref={tome} viewBox="0 0 320 300" width="100%" aria-hidden>
          <defs>
            <filter id="tome-glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
            <linearGradient id="tome-cover" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2a1450" /><stop offset="1" stopColor="#12081f" /></linearGradient>
            <radialGradient id="tome-halo"><stop offset="0" stopColor="var(--hot)" stopOpacity="0.5" /><stop offset="1" stopColor="var(--hot)" stopOpacity="0" /></radialGradient>
          </defs>
          {/* halo behind the book */}
          <circle className="tome-pulse" cx="160" cy="140" r="120" fill="url(#tome-halo)" />
          {/* the plinth: a flat disc with a ring of lights */}
          <ellipse cx="160" cy="262" rx="128" ry="26" fill="#12081f" stroke="var(--hot)" strokeWidth="3" />
          <ellipse cx="160" cy="258" rx="104" ry="19" fill="none" stroke="#5deaff" strokeWidth="2" opacity="0.5" />
          <ellipse className="tome-ring" cx="160" cy="262" rx="116" ry="22" fill="none" stroke="#ffc95a" strokeWidth="4" strokeDasharray="2 17" strokeLinecap="round" />
          <ellipse cx="160" cy="262" rx="62" ry="10" fill="var(--hot)" opacity="0.35" />
          <g className="tome-float">
            {/* the book */}
            <rect x="92" y="226" width="140" height="12" rx="3" fill="#f2e9ff" stroke="#12081f" strokeWidth="3" />
            <path d="M104 232h116" stroke="#b9a5e6" strokeWidth="2" />
            <g filter="url(#tome-glow)">
              <rect x="86" y="40" width="148" height="190" rx="12" fill="url(#tome-cover)" stroke="var(--hot)" strokeWidth="4" />
            </g>
            <rect x="86" y="40" width="26" height="190" rx="12" fill="#12081f" stroke="var(--hot)" strokeWidth="4" />
            {[62, 90, 118, 146, 174, 202].map((y) => <rect key={y} x="95" y={y} width="8" height="8" fill="#5deaff" opacity="0.85" />)}
            <rect x="124" y="56" width="98" height="158" rx="6" fill="none" stroke="#5deaff" strokeWidth="2" strokeDasharray="6 5" opacity="0.8" />
            <circle cx="173" cy="128" r="44" fill="none" stroke="#ffc95a" strokeWidth="3" />
            <circle cx="173" cy="128" r="35" fill="#12081f" stroke="#ff7ab9" strokeWidth="2" />
            <polygon points={star} fill="#ffc95a" transform="translate(13 0)" />
            {[[134, 66], [212, 66], [134, 204], [212, 204]].map(([x, y]) => <rect key={x + "-" + y} x={x - 4} y={y - 4} width="8" height="8" fill="#ffc95a" transform={`rotate(45 ${x} ${y})`} />)}
            <path d="M138 184h70M150 194h46" stroke="#f6efff" strokeWidth="4" strokeLinecap="square" opacity="0.9" />
          </g>
        </svg>
      </button>
      {floaters.map((f) => (
        <span key={f.id} className="floater" style={{ left: f.x, top: f.y }} aria-hidden>{f.text}</span>
      ))}
    </div>
  );
}
