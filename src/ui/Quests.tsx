import { ACHIEVEMENTS, DAILY } from "../game/data";
import { dailyStatus, todayKey } from "../game/engine";
import { game, type Snapshot } from "../game/store";
import { Icon } from "./Icon";

export default function Quests({ snap }: { snap: Snapshot }) {
  const { s } = snap;
  const today = todayKey();
  const st = dailyStatus(s, today);
  const done = s.ach.length;

  return (
    <div className="panel-body">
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
