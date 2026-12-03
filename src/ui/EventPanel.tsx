import { EVENTS, EVENT_BOOST_TOKENS, EVENT_GIFT_TOKENS, EVENT_SET_BONUS, TOKEN_EVERY_SECONDS, TOKEN_PER_CLICKS } from "../game/events";
import { eventGiftReady, todayKey } from "../game/engine";
import { fmtCountdown, fmtMonthDay } from "../game/format";
import { game, type Snapshot } from "../game/store";
import BookCover from "./BookCover";
import { Icon } from "./Icon";

export default function EventPanel({ snap }: { snap: Snapshot }) {
  const { s, ev, next, now } = snap;
  const def = ev?.def;
  const tokens = ev && s.event.key === ev.key ? s.event.tokens : 0;
  const giftReady = ev ? eventGiftReady(s, todayKey(), now) : false;
  const codeUsed = ev ? s.codes.includes(`${ev.def.code}@${ev.key}`) : false;
  const owned = def ? def.books.filter((b) => s.books[b.id]).length : 0;

  return (
    <div className="panel-body">
      {def && ev ? (
        <>
          <div className="card fest" style={{ "--ev": def.color, "--ev-ink": def.ink } as React.CSSProperties}>
            <span className="fest-icon"><Icon name={def.icon} size={34} /></span>
            <div className="grow">
              <div className="title big">{def.name}</div>
              <div className="sub">{def.tagline}</div>
              <div className="sub strong">+{Math.round(def.bonus * 100)}% pages · ends in {fmtCountdown(ev.endsAt - now)}</div>
            </div>
          </div>

          <div className="card">
            <div className="row between">
              <div>
                <div className="title">{def.token}</div>
                <div className="sub">1 per {TOKEN_PER_CLICKS} reads and 1 every {TOKEN_EVERY_SECONDS} seconds of play.</div>
              </div>
              <div className="big-stat"><Icon name={def.icon} size={26} /> {tokens}</div>
            </div>
            <div className="row gap wrap">
              <button className="cta small" disabled={!giftReady} onClick={() => game.claimEventGift()}><Icon name="gift" size={16} /> {giftReady ? `Daily gift +${EVENT_GIFT_TOKENS}` : "Gift claimed today"}</button>
              <button className="cta small ghost" disabled={tokens < EVENT_BOOST_TOKENS} onClick={() => game.buyEventBoost()}><Icon name="bolt" size={16} /> 2x boost · {EVENT_BOOST_TOKENS}</button>
            </div>
          </div>

          <div className="row between">
            <h2 className="h">Limited books</h2>
            <span className="sub strong">{owned} / {def.books.length} · set bonus +{EVENT_SET_BONUS * 100}%</span>
          </div>
          <ul className="list">
            {def.books.map((b) => {
              const has = !!s.books[b.id];
              return (
                <li key={b.id} className={"item" + (has ? " got" : tokens >= b.cost ? " can" : "")}>
                  <BookCover book={b} owned={has || true} width={46} />
                  <div className="grow">
                    <div className="title">{b.title}</div>
                    <div className="sub">{b.blurb}</div>
                    <div className="sub strong">+4% pages, kept forever</div>
                  </div>
                  {has ? <span className="tag ok"><Icon name="check" size={14} /> Owned</span> : (
                    <button className="buy" disabled={tokens < b.cost} onClick={() => game.buyEventBook(b.id)} aria-label={`Buy ${b.title} for ${b.cost} ${def.token}`}>
                      <span className="buy-n">Buy</span><span className="buy-c">{b.cost}</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="code-row">
            <div className="grow">
              <code className="code">{def.code}</code>
              <div className="sub">Festival code: {def.codeDesc}</div>
            </div>
            {codeUsed ? <span className="tag ok"><Icon name="check" size={14} /> Redeemed</span> : <button className="mini" onClick={() => game.redeem(def.code)}>Redeem</button>}
          </div>
        </>
      ) : (
        <div className="card fest idle">
          <span className="fest-icon"><Icon name="calendar" size={32} /></span>
          <div className="grow">
            <div className="title big">No festival right now</div>
            <div className="sub">{next ? `${next.def.name} begins in ${fmtCountdown(next.startsAt - now)}. Limited books and a pages bonus come with it.` : "Check back soon."}</div>
          </div>
        </div>
      )}

      <h2 className="h">Festival calendar</h2>
      <ul className="list">
        {EVENTS.map((e) => {
          const have = e.books.filter((b) => s.books[b.id]).length;
          const live = ev?.def.id === e.id;
          const upNext = !ev && next?.def.id === e.id;
          return (
            <li key={e.id} className={"item cal" + (live ? " can" : "")}>
              <span className="badge" style={{ background: e.color, color: e.ink }}><Icon name={e.icon} size={22} /></span>
              <div className="grow">
                <div className="title">{e.name}</div>
                <div className="sub">{fmtMonthDay(e.start)} to {fmtMonthDay(e.end)} · {have}/4 books</div>
              </div>
              {live ? <span className="tag ok">Live now</span> : upNext ? <span className="tag next">Up next</span> : <span className="tag">{`+${Math.round(e.bonus * 100)}%`}</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
