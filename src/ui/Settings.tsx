import { useState } from "react";
import { promptInstall } from "../game/install";
import { MOODS } from "../game/moods";
import { game, type Snapshot } from "../game/store";
import { Icon } from "./Icon";
import { useInstall } from "./hooks";
import { setContrast, setMotion, setTheme, usePrefs, type MotionPref } from "./theme";

export default function Settings({ snap }: { snap: Snapshot }) {
  const { s } = snap;
  const [sure, setSure] = useState(false);
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const install = useInstall();
  const prefs = usePrefs();

  return (
    <div className="panel-body">
      <div className="card">
        <div className="title">Display</div>
        <div className="set-row">
          <div><div className="strong">Colour theme</div><div className="sub">Light is the default. Your choice is remembered on this device.</div></div>
          <div className="seg" role="group" aria-label="Colour theme">
            <button className={prefs.theme === "light" ? "on" : ""} aria-pressed={prefs.theme === "light"} onClick={() => setTheme("light")}>Light</button>
            <button className={prefs.theme === "dark" ? "on" : ""} aria-pressed={prefs.theme === "dark"} onClick={() => setTheme("dark")}>Dark</button>
          </div>
        </div>
        <div className="set-row">
          <div><div className="strong">High contrast</div><div className="sub">Black and yellow, with no glow, for the clearest possible text.</div></div>
          <button className="mini" onClick={() => setContrast(!prefs.contrast)} aria-pressed={prefs.contrast}>{prefs.contrast ? "On" : "Off"}</button>
        </div>
        <div className="set-row">
          <div><div className="strong">Motion</div><div className="sub">Controls the glow animation, page bursts and the crate reveal.</div></div>
          <div className="seg" role="group" aria-label="Motion">
            {([["auto", "Device"], ["full", "Full"], ["reduced", "Reduced"]] as [MotionPref, string][]).map(([v, label]) => (
              <button key={v} className={prefs.motion === v ? "on" : ""} aria-pressed={prefs.motion === v} onClick={() => setMotion(v)}>{label}</button>
            ))}
          </div>
        </div>
      </div>

      {install !== "unavailable" && (
        <div className="card row between wrap">
          <div>
            <div className="title">Install the app</div>
            <div className="sub">
              {install === "installed" && "Booking It is installed on this device. It also opens without a connection."}
              {install === "promptable" && "Add Booking It to your home screen or desktop. It opens in its own window and works offline."}
              {install === "ios" && "On iPhone or iPad: tap the Share button in Safari, then Add to Home Screen."}
            </div>
          </div>
          {install === "promptable" && <button className="cta small" onClick={() => void promptInstall()}><Icon name="download" size={16} /> Install</button>}
          {install === "installed" && <span className="tag ok"><Icon name="check" size={14} /> Installed</span>}
        </div>
      )}

      <div className="card row between">
        <div>
          <div className="title">Sound effects</div>
          <div className="sub">Little blips when you click, buy and open crates.</div>
        </div>
        <button className="mini" onClick={() => game.toggleSound()} aria-pressed={s.sound}><Icon name={s.sound ? "volume" : "mute"} size={16} /> {s.sound ? "On" : "Off"}</button>
      </div>

      <div className="card">
        <div className="row between">
          <div>
            <div className="title">Ambient sound</div>
            <div className="sub">A quiet, changing soundscape for the library. Off by default.</div>
          </div>
          <button className="mini" onClick={() => game.toggleAmbient()} aria-pressed={s.ambient.on}><Icon name="music" size={16} /> {s.ambient.on ? "On" : "Off"}</button>
        </div>
        <label className="vol">
          <span>Volume</span>
          <input type="range" min={0} max={1} step={0.05} value={s.ambient.volume} onChange={(e) => game.setAmbientVolume(+e.target.value)} aria-label="Ambient volume" />
        </label>
        <div className="title small">Mood</div>
        <ul className="moods">
          <li>
            <button className={s.ambient.mood === "auto" ? "on" : ""} aria-pressed={s.ambient.mood === "auto"} onClick={() => game.setAmbientMood("auto")}>
              <strong>Auto</strong><span>Follows the time of day, and any festival.{s.ambient.on ? ` Now: ${snap.mood.name}.` : ""}</span>
            </button>
          </li>
          {MOODS.map((m) => (
            <li key={m.id}>
              <button className={s.ambient.mood === m.id ? "on" : ""} aria-pressed={s.ambient.mood === m.id} onClick={() => game.setAmbientMood(m.id)}>
                <strong>{m.name}</strong><span>{m.blurb}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="hint">The Reading Rush adds a gentle pulse. Sound pauses when this tab is hidden.</p>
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

      <p className="hint">Booking It is a free fan-made idle game. Not affiliated with Roblox.</p>
    </div>
  );
}
