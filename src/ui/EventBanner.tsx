import { fmtCountdown, fmtTime } from "../game/format";
import type { Snapshot } from "../game/store";
import { Icon } from "./Icon";

/** The live strip under the header: what festival is on, and how long is left. */
export default function EventBanner({ snap, onOpen }: { snap: Snapshot; onOpen: () => void }) {
  const { ev, next, now, preview } = snap;
  if (ev) {
    return (
      <div className="banner live" style={{ "--ev": ev.def.color } as React.CSSProperties}>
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

/** A scrolling marquee while the hourly Reading Rush is on. The moving text is decorative; screen readers get one steady line. */
export function RushBar({ snap }: { snap: Snapshot }) {
  const { rush } = snap;
  if (!rush.active) return null;
  const line = `Reading Rush: 2x pages, ${fmtTime(rush.seconds)} left`;
  return (
    <div className="rushbar" role="status">
      <span className="sr-only">Reading Rush is on: pages are doubled.</span>
      <div className="rushbar-track" aria-hidden>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <span key={i}>{line}</span>)}
      </div>
    </div>
  );
}
