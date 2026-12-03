import { useState } from "react";
import { GENS, MILESTONES, UPGRADES, genCost } from "../game/data";
import { genMultiplier, maxAffordable } from "../game/engine";
import { fmt } from "../game/format";
import { game, type Snapshot } from "../game/store";
import { Icon, type IconName } from "./Icon";

const ROLE_ICON: Record<string, IconName> = { scribe: "pencil", reader: "book", alcove: "mug", society: "ticket", archivist: "shelf", engine: "gear", stacks: "lock", infinite: "star" };

type Qty = 1 | 10 | "max";

export default function Shop({ snap }: { snap: Snapshot }) {
  const { s } = snap;
  const [qty, setQty] = useState<Qty>(1);
  const per = (i: number) => GENS[i].cps * genMultiplier(s.gens[i]) * snap.d.allMult;

  // reveal helpers as you approach them, so the list grows with you
  const lastOwned = s.gens.reduce((m, n, i) => (n > 0 ? i : m), -1);
  const visibleGens = GENS.map((_, i) => i).filter((i) => i <= lastOwned + 1 || s.pages >= GENS[i].baseCost * 0.5);
  const upgrades = UPGRADES.filter((u) => !s.upgrades.includes(u.id));
  const shown = upgrades.filter((u) => s.pages >= u.cost * 0.4).slice(0, 3);
  const nextHidden = upgrades.length - shown.length;

  return (
    <div className="panel-body">
      <div className="row between">
        <h2 className="h">Staff</h2>
        <div className="seg" role="group" aria-label="Buy amount">
          {([1, 10, "max"] as Qty[]).map((q) => (
            <button key={String(q)} className={qty === q ? "on" : ""} aria-pressed={qty === q} onClick={() => setQty(q)}>{q === "max" ? "Max" : `x${q}`}</button>
          ))}
        </div>
      </div>

      <ul className="list">
        {visibleGens.map((i) => {
          const g = GENS[i];
          const n = qty === "max" ? Math.max(1, maxAffordable(s, i)) : qty;
          const cost = genCost(i, s.gens[i], n);
          const can = s.pages >= cost;
          const next = MILESTONES.find((m) => m > s.gens[i]);
          return (
            <li key={g.id} className={"item" + (can ? " can" : "")}>
              <span className="badge"><Icon name={ROLE_ICON[g.id] ?? "book"} size={22} /></span>
              <div className="grow">
                <div className="title">{g.name} <span className="owned">x{s.gens[i]}</span></div>
                <div className="sub">{g.blurb}</div>
                <div className="sub strong">
                  {fmt(per(i))} pages/s each{s.gens[i] > 0 ? `, ${fmt(per(i) * s.gens[i])}/s total` : ""}
                  {next ? ` · doubles at ${next}` : ""}
                </div>
                {!can && <div className="meter" role="progressbar" aria-label="Pages saved towards this purchase" aria-valuenow={Math.floor((s.pages / cost) * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: Math.min(100, (s.pages / cost) * 100) + "%" }} /></div>}
              </div>
              <button className="buy" disabled={!can} onClick={() => game.buyGen(i, qty === "max" ? "max" : qty)} aria-label={`Buy ${n} ${g.name} for ${fmt(cost)} pages`}>
                <span className="buy-n">Buy {n > 1 ? n : ""}</span>
                <span className="buy-c">{fmt(cost)}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <h2 className="h">Upgrades</h2>
      {shown.length === 0 && <p className="hint">{upgrades.length ? "Keep reading. Upgrades appear as you earn pages." : "You bought every upgrade. Impressive."}</p>}
      <ul className="list">
        {shown.map((u) => (
          <li key={u.id} className={"item" + (s.pages >= u.cost ? " can" : "")}>
            <span className="badge up"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg></span>
            <div className="grow">
              <div className="title">{u.name}</div>
              <div className="sub">{u.blurb}</div>
              {s.pages < u.cost && <div className="meter" role="progressbar" aria-label="Pages saved towards this purchase" aria-valuenow={Math.floor((s.pages / u.cost) * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: Math.min(100, (s.pages / u.cost) * 100) + "%" }} /></div>}
            </div>
            <button className="buy" disabled={s.pages < u.cost} onClick={() => game.buyUpgrade(u.id)} aria-label={`Buy ${u.name} for ${fmt(u.cost)} pages`}>
              <span className="buy-n">Buy</span><span className="buy-c">{fmt(u.cost)}</span>
            </button>
          </li>
        ))}
      </ul>
      {nextHidden > 0 && shown.length > 0 && <p className="hint">{nextHidden} more upgrade{nextHidden === 1 ? "" : "s"} to discover.</p>}
    </div>
  );
}
