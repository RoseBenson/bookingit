import { useState } from "react";
import { dailyStatus, questState, streakInfo, todayKey } from "../game/engine";
import { fmtCountdown, fmtTime } from "../game/format";
import type { Snapshot } from "../game/store";
import { Icon, type IconName } from "./Icon";

interface Row { icon: IconName; text: string; hot?: boolean }

/** One short list of what is on right now and what is next, so a visitor always knows why to come back.
 *  On small screens it starts closed, with the most urgent line shown, so the shop is not pushed off the screen. */
export default function ComingUp({ snap, onOpen }: { snap: Snapshot; onOpen: (tab: "quests" | "festival") => void }) {
  const { s, now, rush, ev, next, week } = snap;
  const [open, setOpen] = useState(() => !window.matchMedia("(max-width: 900px)").matches);
  const today = todayKey();
  const midnight = new Date(now); midnight.setHours(24, 0, 0, 0);
  const st = dailyStatus(s, today);
  const streak = streakInfo(s, today);
  const q = questState(s, now);
  const questsLeft = 3 - q.claimed.filter(Boolean).length;

  const rows: Row[] = [];
  rows.push(rush.active
    ? { icon: "clock", text: `Reading Rush is on: 2x pages, ${fmtTime(rush.seconds)} left`, hot: true }
    : { icon: "clock", text: `Next Reading Rush in ${fmtTime(rush.seconds)}` });
  if (st.canClaim) rows.push({ icon: "gift", text: streak.alive ? `Daily reward ready: keep your ${streak.days} day streak` : "Daily reward ready: start a streak", hot: true });
  else rows.push({ icon: "gift", text: `Daily reward resets in ${fmtCountdown(midnight.getTime() - now)}. Streak: ${streak.days} day${streak.days === 1 ? "" : "s"}` });
  if (questsLeft > 0) rows.push({ icon: "trophy", text: `${questsLeft} daily quest${questsLeft === 1 ? "" : "s"} left today` });
  rows.push({ icon: "shelf", text: `Weekly event "${week.def.name}" ends in ${fmtCountdown(week.endsAt - now)}` });
  if (ev) rows.push({ icon: "calendar", text: `${ev.def.name} ends in ${fmtCountdown(ev.endsAt - now)}` });
  else if (next) rows.push({ icon: "calendar", text: `${next.def.name} festival starts in ${fmtCountdown(next.startsAt - now)}` });

  const peek = (rows.find((r) => r.hot) ?? rows[0]).text;

  return (
    <details className="comingup" open={open} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)} aria-label="What is on and what is coming up">
      <summary>
        <h2 className="comingup-h">Coming up</h2>
        <span className="peek">{peek}</span>
      </summary>
      <ul>
        {rows.map((r) => (
          <li key={r.text} className={r.hot ? "hot" : ""}>
            <Icon name={r.icon} size={16} />
            <span>{r.text}</span>
            {r.icon === "calendar" && ev && <button className="link" onClick={() => onOpen("festival")}>Open</button>}
            {(r.icon === "gift" || r.icon === "trophy") && <button className="link" onClick={() => onOpen("quests")}>Open</button>}
          </li>
        ))}
      </ul>
    </details>
  );
}
