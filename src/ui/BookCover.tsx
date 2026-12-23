import { RARITIES, type Book } from "../game/data";
import type { Rarity } from "../game/types";

// Covers are drawn from the book's own data (hue, id, title), so no image files are needed.
// Each rarity has a frame colour AND a corner marker with its own shape and letter, so it never relies on colour alone.
const FRAME: Record<Rarity, string> = { common: "#aebbd1", rare: "#3fd0ff", epic: "#c99aff", legendary: "#ffc23a", event: "#5dffb6" };
const LETTER: Record<Rarity, string> = { common: "C", rare: "R", epic: "E", legendary: "L", event: "F" };
const SHAPE: Record<Rarity, string> = {
  common: "M0 -8a8 8 0 1 0 0.01 0z",
  rare: "M0 -9L9 0 0 9-9 0z",
  epic: "M-4.5 -8h9l5 8-5 8h-9l-5-8z",
  legendary: "M0 -10l3 6.5 7 .8-5.2 4.8 1.5 7L0 5.4l-6.3 3.7 1.5-7L-10 -2.7l7-.8z",
  event: "M-9 -5L0 -10 9 -5v10L0 10-9 5z",
};

const hash = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };

/** Wraps a title onto at most three short lines. */
function lines(title: string): string[] {
  const out: string[] = [];
  let cur = "";
  for (const w of title.split(" ")) {
    if ((cur + " " + w).trim().length > 11 && cur) { out.push(cur); cur = w; } else cur = (cur + " " + w).trim();
  }
  if (cur) out.push(cur);
  return out.slice(0, 3);
}

/** A generated arcade-cartridge cover: a coloured pattern, a dark title band and a rarity marker. */
export default function BookCover({ book, owned = true, width = 96 }: { book: Book; owned?: boolean; width?: number }) {
  const rar = RARITIES[book.rarity];
  const frame = owned ? FRAME[book.rarity] : "#8b7fb0";
  const h = book.hue;
  const base = `hsl(${h} 70% 17%)`, mid = `hsl(${h} 75% 32%)`, bright = `hsl(${(h + 40) % 360} 100% 62%)`, soft = `hsl(${(h + 320) % 360} 90% 55%)`;
  const t = lines(book.title);
  const pattern = hash(book.id) % 4;
  const top = 101 - (t.length * 10) / 2 + 8; // first baseline: the lines are centred in the title band
  return (
    <svg className={"cover" + (owned && book.rarity !== "common" ? " glow-" + book.rarity : "")} width={width} height={width * 1.34} viewBox="0 0 96 128" role="img" aria-label={owned ? `${book.title}, ${rar.label}` : `Locked book, ${rar.label}`}>
      <rect x="2" y="2" width="92" height="124" rx="7" fill={owned ? base : "#1b1430"} />
      {owned ? (
        <g>
          {pattern === 0 && <>
            <circle cx="48" cy="58" r="30" fill={bright} opacity="0.95" />
            {[52, 60, 68, 76].map((y, i) => <rect key={y} x="10" y={y} width="76" height={2 + i} fill={base} />)}
            <rect x="3" y="78" width="90" height="12" fill={mid} />
          </>}
          {pattern === 1 && <>
            {[34, 24, 14].map((r, i) => <circle key={r} cx="48" cy="52" r={r} fill="none" stroke={i % 2 ? soft : bright} strokeWidth="4" />)}
            <circle cx="48" cy="52" r="5" fill={bright} />
          </>}
          {pattern === 2 && <>
            {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => <path key={r + "-" + c} d={`M${15 + c * 19 + (r % 2) * 9.5} ${24 + r * 20}l9 10-9 10-9-10z`} fill={(r + c) % 2 ? soft : bright} opacity="0.95" />))}
          </>}
          {pattern === 3 && <>
            <path d="M3 86L28 44l16 22 14-30 35 50z" fill={mid} />
            <path d="M28 44l8 11h-16zM58 36l9 14h-18z" fill={bright} />
            <circle cx="74" cy="26" r="9" fill={soft} />
          </>}
          <path d="M10 3h4v122h-4a7 7 0 0 1-7-7V10a7 7 0 0 1 7-7z" fill="#000" opacity="0.38" />
          <path d="M3 78h90v40a7 7 0 0 1-7 7H10a7 7 0 0 1-7-7z" fill="#0b0614" opacity="0.9" />
          {t.map((l, i) => (
            <text key={i} x="53" y={top + i * 10} textAnchor="middle" fontSize="8.6" fontFamily="Figtree, system-ui, sans-serif" fontWeight="800" fill="#ffffff"
              {...(l.length > 9 ? { textLength: Math.min(74, l.length * 6.4), lengthAdjust: "spacingAndGlyphs" as const } : {})}>{l}</text>
          ))}
        </g>
      ) : (
        <>
          <path d="M3 78h90v40a7 7 0 0 1-7 7H10a7 7 0 0 1-7-7z" fill="#0b0614" opacity="0.9" />
          <text x="48" y="64" textAnchor="middle" fontSize="40" fontFamily="Orbitron, sans-serif" fontWeight="800" fill="#cbbfe9">?</text>
          <text x="48" y="106" textAnchor="middle" fontSize="8.6" fontFamily="Figtree, system-ui, sans-serif" fontWeight="800" fill="#cbbfe9">{rar.label}</text>
        </>
      )}
      <rect x="2" y="2" width="92" height="124" rx="7" fill="none" stroke={frame} strokeWidth="3" strokeDasharray={owned ? undefined : "5 4"} />
      <g transform="translate(78 16)">
        <path d={SHAPE[book.rarity]} fill={frame} stroke="#0b0614" strokeWidth="1.5" />
        <text x="0" y="3.2" textAnchor="middle" fontSize="8" fontFamily="Figtree, system-ui, sans-serif" fontWeight="900" fill="#0b0614">{LETTER[book.rarity]}</text>
      </g>
    </svg>
  );
}
