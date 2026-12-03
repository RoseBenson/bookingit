import { ACHIEVEMENTS, DAILY } from "../game/data";
import { WEEKLY_REWARDS } from "../game/events";
import { fmt, fmtCountdown } from "../game/format";
import { dailyStatus, todayKey } from "../game/engine";
import { game, type Snapshot } from "../game/store";
import { Icon } from "./Icon";

import { weekKey as weekKeyOf } from "../game/events";

export default function Quests({ snap }: { snap: Snapshot }) {
  const { s } = snap;
  const today = todayKey();
  const st = dailyStatus(s, today);
  const done = s.ach.length;
  const { def, endsAt } = snap.week;
  const wk = s.weekly.key === weekKeyOf(snap.now) ? s.weekly : { key: "", progress: 0, claimed: [false, false, false] };
  const max = def.targets[2];
  const shown = Math.floor(wk.progress);

  return (
    <div className="panel-body">
      <div className="card weekly">
        <div className="row between wrap">
          <div>
            <div className="eyebrow-s">Weekly library event · resets in {fmtCountdown(endsAt - snap.now)}</div>
            <div className="title big">{def.name}</div>
            <div className="sub">{def.flavour}</div>
          </div>
          <div className="big-stat small">{fmt(shown)}<span className="of"> / {fmt(max)}</span></div>
        </div>
        <div className="weekly-bar" role="progressbar" aria-valuenow={Math.min(shown, max)} aria-valuemin={0} aria-valuemax={max} aria-label={`${def.unit} this week`}>
          <div className="fill" style={{ width: Math.min(100, (wk.progress / max) * 100) + "%" }} />
          {def.targets.map((t, i) => <span key={i} className={"mark" + (wk.progress >= t ? " hit" : "")} style={{ left: (t / max) * 100 + "%" }} />)}
        </div>
        <p className="sub">Goal: {def.unit} this week.</p>
        <ul className="tiers">
          {def.targets.map((t, i) => {
            const reached = wk.progress >= t, claimed = wk.claimed[i];
            return (
              <li key={i} className={"tier" + (claimed ? " claimed" : reached ? " ready" : "") + (i === 2 ? " big" : "")}>
                <div className="grow">
                  <div className="title">{fmt(t)} {def.unit}</div>
                  <div className="sub">{WEEKLY_REWARDS[i].text}</div>
                </div>
                {claimed ? <span className="tag ok"><Icon name="check" size={14} /> Claimed</span> : reached ? (
                  <button className="cta small" onClick={() => game.claimWeekly(i)}><Icon name="gift" size={16} /> Claim</button>
                ) : <span className="tag">{fmt(Math.max(0, t - shown))} to go</span>}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="card">
        <div className="row between">
          <div>
            <div className="title">Daily reward</div>
            <div className="sub">{st.canClaim ? "Your reward is ready." : "Come back tomorrow to keep your streak going."}</div>
          </div>
          <button className="cta" disabled={!st.canClaim} onClick={() => game.claimDaily()}><Icon name="gift" size={18} /> Claim</button>
        </div>
        <ol className="days">
          {DAILY.map((r, i) => {
            const claimed = st.canClaim ? i < st.nextDay : i < (s.daily.streak % 7 === 0 && s.daily.streak > 0 ? 7 : s.daily.streak % 7);
            const current = st.canClaim && i === st.nextDay;
            return (
              <li key={i} className={(claimed ? "claimed " : "") + (current ? "current" : "")}>
                <span className="dn">Day {i + 1}</span>
                <span className="dg"><Icon name="gem" size={14} /> {r.gems}</span>
                {claimed && <span className="tick"><Icon name="check" size={14} /></span>}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="row between">
        <h2 className="h">Achievements</h2>
        <span className="sub strong">{done} / {ACHIEVEMENTS.length}</span>
      </div>
      <ul className="list">
        {ACHIEVEMENTS.map((a) => {
          const got = s.ach.includes(a.id);
          return (
            <li key={a.id} className={"item" + (got ? " got" : " locked")}>
              <span className={"badge " + (got ? "gold" : "grey")}><Icon name={got ? "trophy" : "lock"} size={20} /></span>
              <div className="grow">
                <div className="title">{a.name}</div>
                <div className="sub">{a.desc}</div>
              </div>
              <span className="reward"><Icon name="gem" size={15} /> {a.gems}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
