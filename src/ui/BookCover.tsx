import { RARITIES, type Book } from "../game/data";

const GEMS = { common: 1, rare: 2, epic: 3, legendary: 4, event: 2 } as const;

/** Wraps a title onto at most four short lines. */
function lines(title: string): string[] {
  const out: string[] = [];
  let cur = "";
  for (const w of title.split(" ")) {
    if ((cur + " " + w).trim().length > 10 && cur) { out.push(cur); cur = w; } else cur = (cur + " " + w).trim();
  }
  if (cur) out.push(cur);
  return out.slice(0, 4);
}

/** A foil-stamped leather book drawn from the book's data, so no image files are needed. */
export default function BookCover({ book, owned = true, width = 96 }: { book: Book; owned?: boolean; width?: number }) {
  const rar = RARITIES[book.rarity];
  const leather = owned ? `hsl(${book.hue} 38% 20%)` : "#2a2533";
  const dark = owned ? `hsl(${book.hue} 40% 12%)` : "#1c1825";
  const foil = owned ? rar.color : "#5d5470";
  const t = lines(book.title);
  const top = 52 - (t.length - 1) * 6;
  return (
    <svg className="cover" width={width} height={width * 1.34} viewBox="0 0 96 128" role="img" aria-label={owned ? `${book.title}, ${rar.label}` : "Locked book"}>
      <rect x="2" y="2" width="92" height="124" rx="5" fill={leather} stroke="#07040c" strokeWidth="3" />
      <rect x="2" y="2" width="15" height="124" rx="5" fill={dark} stroke="#07040c" strokeWidth="3" />
      <path d="M6 16h7M6 22h7M6 106h7M6 112h7" stroke={foil} strokeWidth="1.6" strokeLinecap="round" />
      <rect x="23" y="9" width="66" height="110" rx="2" fill="none" stroke={foil} strokeWidth="1.6" strokeDasharray={owned ? "0" : "3 3"} />
      <rect x="27" y="13" width="58" height="102" rx="1" fill="none" stroke={foil} strokeWidth="0.7" opacity="0.7" />
      {owned ? (
        <>
          {t.map((l, i) => (
            <text key={i} x="56" y={top + i * 12} textAnchor="middle" fontSize="8.6" fontFamily="Cinzel, serif" fontWeight="700" fill="#f3e9d2"
              {...(l.length > 8 ? { textLength: Math.min(54, l.length * 6.4), lengthAdjust: "spacingAndGlyphs" as const } : { letterSpacing: 0.4 })}>{l.toUpperCase()}</text>
          ))}
          <path d={`M44 ${top + t.length * 12 + 2}h24`} stroke={foil} strokeWidth="1" />
          {Array.from({ length: GEMS[book.rarity] }).map((_, i) => {
            const n = GEMS[book.rarity];
            const cx = 56 + (i - (n - 1) / 2) * 11;
            return <path key={i} d={`M${cx} 98l4 5-4 5-4-5z`} fill={foil} stroke="#07040c" strokeWidth="0.8" />;
          })}
        </>
      ) : (
        <text x="56" y="74" textAnchor="middle" fontSize="34" fontFamily="Cinzel, serif" fontWeight="700" fill="#5d5470">?</text>
      )}
    </svg>
  );
}
