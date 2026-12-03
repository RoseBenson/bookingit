import { RARITIES, type Book } from "../game/data";

const STARS = { common: 0, rare: 1, epic: 2, legendary: 3 } as const;

/** Wraps a title onto at most three lines. */
function lines(title: string): string[] {
  const words = title.split(" ");
  const out: string[] = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > 12 && cur) { out.push(cur); cur = w; } else cur = (cur + " " + w).trim();
  }
  if (cur) out.push(cur);
  return out.slice(0, 3);
}

/** A book cover drawn from the book's data, so no image files are needed. */
export default function BookCover({ book, owned = true, width = 96 }: { book: Book; owned?: boolean; width?: number }) {
  const rar = RARITIES[book.rarity];
  const body = owned ? `hsl(${book.hue} 58% 46%)` : "#b9b4a6";
  const dark = owned ? `hsl(${book.hue} 58% 32%)` : "#9c9788";
  const t = lines(book.title);
  return (
    <svg className="cover" width={width} height={width * 1.34} viewBox="0 0 96 128" role="img" aria-label={owned ? `${book.title}, ${rar.label}` : "Locked book"}>
      <rect x="3" y="3" width="90" height="122" rx="9" fill={dark} stroke="#2b2a4c" strokeWidth="4" />
      <rect x="3" y="3" width="14" height="122" rx="9" fill={body} stroke="#2b2a4c" strokeWidth="4" />
      <rect x="22" y="9" width="66" height="110" rx="5" fill={body} stroke="#2b2a4c" strokeWidth="3" />
      <rect x="22" y="9" width="66" height="110" rx="5" fill="none" stroke={rar.color} strokeWidth="3" strokeDasharray={owned && book.rarity !== "common" ? "0" : "4 4"} opacity={owned ? 1 : 0.5} />
      {owned ? (
        <>
          {t.map((l, i) => (
            <text key={i} x="55" y={46 + i * 15} textAnchor="middle" fontSize="11.5" fontFamily="Lilita One, sans-serif" fill="#fff4dc">{l}</text>
          ))}
          {Array.from({ length: STARS[book.rarity] }).map((_, i) => (
            <path key={i} transform={`translate(${55 + (i - (STARS[book.rarity] - 1) / 2) * 17 - 7} 96) scale(0.58)`} d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" fill={rar.color} stroke="#2b2a4c" strokeWidth="2" />
          ))}
        </>
      ) : (
        <text x="55" y="76" textAnchor="middle" fontSize="40" fontFamily="Lilita One, sans-serif" fill="#fff4dc" opacity="0.8">?</text>
      )}
    </svg>
  );
}
