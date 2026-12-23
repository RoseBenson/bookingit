import { BOOKS, BOOST_GEM_COST, CRATES, GILDED_GEM_COST, RARITIES, RARITY_ORDER, SHELVES, bookById, plainCrateCost, shelfComplete } from "../game/data";
import { EVENTS } from "../game/events";
import { fmt, fmtTime } from "../game/format";
import { game, type Snapshot } from "../game/store";
import BookCover from "./BookCover";
import { Icon } from "./Icon";

/** A neon-trimmed crate. The gilded one glows amber and magenta, with a lit keyhole. */
export function CrateArt({ gilded, size = 92 }: { gilded: boolean; size?: number }) {
  const edge = gilded ? "#ffc23a" : "#3fd0ff", spark = gilded ? "#ff7ab9" : "#ffc95a";
  return (
    <svg viewBox="0 0 96 80" width={size} aria-hidden>
      <ellipse cx="48" cy="73" rx="36" ry="4.5" fill="#000" opacity="0.4" />
      <path d="M8 32h80v36a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5z" fill="#1a0f30" stroke={edge} strokeWidth="3" strokeLinejoin="round" />
      <path d="M6 22a8 8 0 0 1 8-8h68a8 8 0 0 1 8 8v10H6z" fill="#241442" stroke={edge} strokeWidth="3" strokeLinejoin="round" />
      <path d="M26 14v56M70 14v56" stroke={edge} strokeWidth="2.5" opacity="0.6" strokeDasharray="4 4" />
      <rect x="38" y="25" width="20" height="18" rx="4" fill="#12081f" stroke={spark} strokeWidth="2.5" />
      <circle cx="48" cy="33" r="3" fill={spark} />
      <path d="M48 34v5" stroke={spark} strokeWidth="2.5" strokeLinecap="round" />
      {[[13, 20], [83, 20], [13, 62], [83, 62]].map(([x, y]) => <rect key={x + "-" + y} x={x - 2} y={y - 2} width="4" height="4" fill={spark} />)}
    </svg>
  );
}

export default function Library({ snap }: { snap: Snapshot }) {
  const { s, d, now } = snap;
  const owned = Object.keys(s.books).length;
  const cost = plainCrateCost(s.opened);
  const boostLeft = Math.max(0, (s.boostUntil - now) / 1000);

  return (
    <div className="panel-body">
      <div className="card tint">
        <div className="big-stat">+{(d.bookBonus * 100).toFixed(d.bookBonus * 100 < 10 ? 1 : 0)}%</div>
        <div>
          <div className="title">Collection bonus</div>
          <div className="sub">{owned} of {BOOKS.length} books collected. Every book adds a permanent bonus to all pages, and duplicates make it stronger.</div>
        </div>
      </div>

      <h2 className="h">Crates</h2>
      <div className="crates">
        {CRATES.map((c) => {
          const isPlain = c.id === "plain";
          const can = isPlain ? s.pages >= cost : s.gems >= GILDED_GEM_COST;
          return (
            <div key={c.id} className={"crate " + c.id}>
              <CrateArt gilded={!isPlain} />
              <div className="title">{c.name}</div>
              <div className="sub">{c.blurb}</div>
              <button className={"cta" + (isPlain ? "" : " gem")} disabled={!can} onClick={() => game.openCrate(c.id)}>
                {isPlain ? <><Icon name="page" size={18} /> {fmt(cost)}</> : <><Icon name="gem" size={18} /> {GILDED_GEM_COST}</>}
              </button>
            </div>
          );
        })}
      </div>

      <div className="card row between">
        <div className="row gap">
          <span className="badge bolt"><Icon name="bolt" size={22} /></span>
          <div>
            <div className="title">2x pages boost</div>
            <div className="sub">{boostLeft > 0 ? `Active: ${fmtTime(boostLeft)} left` : "10 minutes of double pages and clicks."}</div>
          </div>
        </div>
        <button className="cta gem small" disabled={s.gems < BOOST_GEM_COST} onClick={() => game.buyBoost()}><Icon name="gem" size={16} /> {BOOST_GEM_COST}</button>
      </div>

      <div className="row between">
        <h2 className="h">Shelves</h2>
        <span className="sub strong">{SHELVES.filter((sh) => shelfComplete(s, sh)).length} / {SHELVES.length} complete</span>
      </div>
      <p className="hint">Finish all four books on a shelf for a permanent bonus on top of the books themselves.</p>
      <div className="shelves">
        {SHELVES.map((sh) => {
          const have = sh.books.filter((id) => s.books[id]).length, done = have === sh.books.length;
          return (
            <section key={sh.id} className={"shelfset" + (done ? " done" : "")} aria-label={sh.name}>
              <div className="row between">
                <h3 className="shelf-name">{sh.name}</h3>
                <span className={"tag" + (done ? " ok" : "")}>{done ? <><Icon name="check" size={14} /> +{Math.round(sh.bonus * 100)}% active</> : `${have}/${sh.books.length} · +${Math.round(sh.bonus * 100)}% when complete`}</span>
              </div>
              <p className="sub">{sh.blurb}</p>
              <div className="books">
                {sh.books.map((id) => {
                  const b = bookById(id), n = s.books[id] ?? 0;
                  return (
                    <figure key={id} className="book" title={n ? `${b.title} (${RARITIES[b.rarity].label})` : `Not found yet: a ${RARITIES[b.rarity].label} book`}>
                      <BookCover book={b} owned={n > 0} width={62} />
                      <figcaption>{n > 0 ? b.title : RARITIES[b.rarity].label}</figcaption>
                    </figure>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <h2 className="h">Collection</h2>
      {RARITY_ORDER.map((r) => {
        const list = BOOKS.filter((b) => b.rarity === r);
        const have = list.filter((b) => s.books[b.id]).length;
        return (
          <section key={r} className="shelf">
            <div className="row between">
              <h3 className={"rar r-" + r}>{RARITIES[r].label}</h3>
              <span className="sub">{have}/{list.length} · +{(RARITIES[r].bonus * 100).toFixed(0)}% each</span>
            </div>
            <div className="books">
              {list.map((b) => {
                const n = s.books[b.id] ?? 0;
                return (
                  <figure key={b.id} className="book" title={n ? `${b.title}: ${b.blurb}` : "Not found yet"}>
                    <BookCover book={b} owned={n > 0} width={74} />
                    <figcaption>{n > 0 ? b.title : "???"}{n > 1 && <span className="copies">x{n}</span>}</figcaption>
                  </figure>
                );
              })}
            </div>
          </section>
        );
      })}

      <h2 className="h">Festival books</h2>
      <p className="hint">Limited editions you can only buy while their festival runs. They keep their bonus forever.</p>
      {EVENTS.map((e) => (
        <section key={e.id} className="shelf">
          <div className="row between">
            <h3 className="rar r-event">{e.name}</h3>
            <span className="sub">{e.books.filter((b) => s.books[b.id]).length}/{e.books.length}</span>
          </div>
          <div className="books">
            {e.books.map((b) => {
              const n = s.books[b.id] ?? 0;
              return (
                <figure key={b.id} className="book" title={n ? `${b.title}: ${b.blurb}` : "Only available during the festival"}>
                  <BookCover book={b} owned={n > 0} width={74} />
                  <figcaption>{n > 0 ? b.title : "???"}</figcaption>
                </figure>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
