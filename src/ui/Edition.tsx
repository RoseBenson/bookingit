import { useState } from "react";
import { EDITION_BONUS, EDITION_MIN_PAGES, editionGain } from "../game/data";
import { fmt } from "../game/format";
import { game, type Snapshot } from "../game/store";
import { Icon } from "./Icon";

export default function Edition({ snap }: { snap: Snapshot }) {
  const { s } = snap;
  const [sure, setSure] = useState(false);
  const gain = editionGain(s.runPages);
  const pct = Math.min(100, (s.runPages / EDITION_MIN_PAGES) * 100);

  return (
    <div className="panel-body">
      <div className="card tint">
        <div className="big-stat"><Icon name="crown" size={34} /> {s.editions}</div>
        <div>
          <div className="title">Editions published</div>
          <div className="sub">Each edition makes all pages worth +{EDITION_BONUS * 100}% more, forever. Right now: x{snap.d.editionMult.toFixed(1)}.</div>
        </div>
      </div>

      <div className="card">
        <div className="title">Publish a New Edition</div>
        <p className="sub">
          Start your library over with a permanent bonus. You lose your pages, helpers and upgrades. You keep your books, gems, codes and achievements.
        </p>
        {gain >= 1 ? (
          <>
            <p className="msg ok">You would earn <strong>{gain}</strong> edition{gain === 1 ? "" : "s"} (+{gain * EDITION_BONUS * 100}%).</p>
            {!sure ? (
              <button className="cta big" onClick={() => setSure(true)}><Icon name="crown" size={18} /> Publish New Edition</button>
            ) : (
              <div className="row gap">
                <button className="cta big" onClick={() => { game.rebirth(); setSure(false); }}>Yes, start over</button>
                <button className="mini" onClick={() => setSure(false)}>Cancel</button>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="bar" role="progressbar" aria-valuenow={Math.floor(pct)} aria-valuemin={0} aria-valuemax={100}><div style={{ width: pct + "%" }} /></div>
            <p className="hint">Earn {fmt(EDITION_MIN_PAGES)} pages in one edition to unlock this. You have {fmt(s.runPages)}.</p>
          </>
        )}
      </div>
    </div>
  );
}
