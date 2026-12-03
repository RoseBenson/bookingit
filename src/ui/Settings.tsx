import { useState } from "react";
import { game, type Snapshot } from "../game/store";
import { Icon } from "./Icon";

export default function Settings({ snap }: { snap: Snapshot }) {
  const { s } = snap;
  const [sure, setSure] = useState(false);
  const [text, setText] = useState("");
  const [note, setNote] = useState("");

  return (
    <div className="panel-body">
      <div className="card row between">
        <div>
          <div className="title">Sound effects</div>
          <div className="sub">Little blips when you click, buy and open crates.</div>
        </div>
        <button className="mini" onClick={() => game.toggleSound()} aria-pressed={s.sound}><Icon name={s.sound ? "volume" : "mute"} size={16} /> {s.sound ? "On" : "Off"}</button>
      </div>

      <div className="card">
        <div className="title">Back up or move your save</div>
        <p className="sub">Your progress lives in this browser. Copy the text below to keep a backup, or paste a backup here to restore it.</p>
        <textarea className="field" rows={3} readOnly value={game.exportSave()} aria-label="Your save code" onFocus={(e) => e.currentTarget.select()} />
        <textarea className="field" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste a save code here" aria-label="Paste a save code" />
        <div className="row gap">
          <button className="mini" onClick={() => setNote(game.importSave(text) ? "Save loaded." : "That doesn't look like a save code.")}>Load save</button>
          {note && <span className="sub strong" role="status">{note}</span>}
        </div>
      </div>

      <div className="card">
        <div className="title">Start over</div>
        <p className="sub">Deletes everything, including books, gems and codes. This can't be undone.</p>
        {!sure ? (
          <button className="mini danger" onClick={() => setSure(true)}>Reset the game</button>
        ) : (
          <div className="row gap">
            <button className="mini danger" onClick={() => { game.reset(); setSure(false); }}>Yes, delete everything</button>
            <button className="mini" onClick={() => setSure(false)}>Cancel</button>
          </div>
        )}
      </div>

      <p className="hint">Bookworm Tycoon is a free fan-made idle game. Not affiliated with Roblox.</p>
    </div>
  );
}
