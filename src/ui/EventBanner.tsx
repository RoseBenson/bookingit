import { fmtCountdown } from "../game/format";
import type { Snapshot } from "../game/store";
import { Icon } from "./Icon";

/** The live strip under the header: what festival is on, and how long is left. */
export default function EventBanner({ snap, onOpen }: { snap: Snapshot; onOpen: () => void }) {
  const { ev, next, now, preview } = snap;
  if (ev) {
    return (
      <div className="banner live" style={{ "--ev": ev.def.color, "--ev-ink": ev.def.ink } as React.CSSProperties}>
        <span className="banner-icon"><Icon name={ev.def.icon} size={26} /></span>
        <div className="banner-text">
          <div className="banner-title">{ev.def.name} {preview && <span className="tag preview">Preview</span>}</div>
          <div className="banner-sub">{ev.def.tagline}</div>
        </div>
        <span className="chip-lite bonus"><Icon name="bolt" size={15} /> +{Math.round(ev.def.bonus * 100)}% pages</span>
        <span className="chip-lite"><Icon name="clock" size={15} /> {preview ? "Preview" : `Ends in ${fmtCountdown(ev.endsAt - now)}`}</span>
        <button className="mini" onClick={onOpen}>Visit the festival</button>
      </div>
    );
  }
  return (
    <div className="banner idle">
      <span className="banner-icon"><Icon name="calendar" size={22} /></span>
      <div className="banner-text">
        <div className="banner-title">No festival right now</div>
        <div className="banner-sub">{next ? `Next up: ${next.def.name} in ${fmtCountdown(next.startsAt - now)}` : "Check back soon."}</div>
      </div>
      <button className="mini" onClick={onOpen}>See the calendar</button>
    </div>
  );
}
