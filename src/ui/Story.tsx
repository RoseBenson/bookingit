import { useState } from "react";
import { fmt } from "../game/format";
import { CHAPTERS, nextChapter, storyUnlocked } from "../game/story";
import { game, type Snapshot } from "../game/store";
import { Icon } from "./Icon";

/** The Hollow Archive story. Chapters open as lifetime pages grow, and the next one is always in view. */
export default function Story({ snap }: { snap: Snapshot }) {
  const { s } = snap;
  const [open, setOpen] = useState<number | null>(null);
  const unlocked = storyUnlocked(s);
  const next = nextChapter(s);
  const lastRead = CHAPTERS[s.story.read - 1];

  const read = () => { const id = game.readChapter(); if (id) setOpen(id); };

  return (
    <div className="panel-body">
      <div className="card">
        <div className="eyebrow-s">The Hollow Archive · {s.story.read} of {CHAPTERS.length} chapters read</div>
        {next ? (
          <>
            <div className="title big">Next chapter: {next.title}</div>
            <p className="sub">Opens at {fmt(next.at)} lifetime pages. You have read {fmt(s.lifePages)}.</p>
            <div className="quest-bar" role="progressbar" aria-label="Progress to the next chapter" aria-valuenow={Math.min(s.lifePages, next.at)} aria-valuemin={0} aria-valuemax={next.at}>
              <div style={{ width: Math.min(100, (s.lifePages / next.at) * 100) + "%" }} />
            </div>
          </>
        ) : <div className="title big">You have reached the end of the story so far</div>}
        {lastRead && <p className="sub story-teaser">{lastRead.teaser}</p>}
      </div>

      <ul className="list">
        {CHAPTERS.map((c, i) => {
          const isOpen = i < unlocked, isRead = i < s.story.read, showing = open === c.id && isRead;
          return (
            <li key={c.id} className={"chapter" + (isRead ? " got" : isOpen ? " new" : " locked")}>
              <div className="row between">
                <div className="row chapter-head">
                  <span className={"badge " + (isRead ? "gold" : isOpen ? "gold" : "grey")}><Icon name={isOpen ? "book" : "lock"} size={20} /></span>
                  <div>
                    <div className="title">Chapter {c.id}: {isOpen ? c.title : "Locked"}</div>
                    <div className="sub">{isRead ? "Read" : isOpen ? `New chapter · +${c.gems} gems for reading it` : `Opens at ${fmt(c.at)} lifetime pages`}</div>
                  </div>
                </div>
                {isRead ? (
                  <button className="mini" aria-expanded={showing} onClick={() => setOpen(showing ? null : c.id)}>{showing ? "Close" : "Read again"}</button>
                ) : i === s.story.read && isOpen ? (
                  <button className="cta small" onClick={read}><Icon name="book" size={16} /> Read</button>
                ) : null}
              </div>
              {showing && (
                <div className="chapter-text">
                  {c.text.map((p, j) => <p key={j}>{p}</p>)}
                  <p className="teaser"><em>{c.teaser}</em></p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
