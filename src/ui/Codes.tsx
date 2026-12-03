import { useState } from "react";
import { ACHIEVEMENTS, CODES } from "../game/data";
import { EVENTS } from "../game/events";
import { game, type Snapshot } from "../game/store";
import { Icon } from "./Icon";

export default function Codes({ snap }: { snap: Snapshot }) {
  const { s } = snap;
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = game.redeem(text);
    setMsg({ ok: r.ok, text: r.ok ? `Redeemed! ${r.parts.join(", ")}`.trim() : r.message });
    if (r.ok) setText("");
  };

  const revealed = ACHIEVEMENTS.filter((a) => a.secretCode && s.ach.includes(a.id)).map((a) => a.secretCode!);
  const active = CODES.filter((c) => c.status === "active");
  const expired = CODES.filter((c) => c.status === "expired");
  const secrets = CODES.filter((c) => c.status === "secret" && revealed.includes(c.code));
  const hiddenCount = CODES.filter((c) => c.status === "secret").length - secrets.length;

  const row = (c: (typeof CODES)[number], dead = false) => {
    const used = s.codes.includes(c.code);
    return (
      <li key={c.code} className={"code-row" + (dead || used ? " dim" : "")}>
        <div className="grow">
          <code className="code">{c.code}</code>
          <div className="sub">{c.desc}</div>
        </div>
        {dead ? <span className="tag bad">Expired</span> : used ? <span className="tag ok"><Icon name="check" size={14} /> Redeemed</span> : (
          <button className="mini" onClick={() => { setText(c.code); setMsg(null); }} aria-label={`Use code ${c.code}`}><Icon name="copy" size={15} /> Use</button>
        )}
      </li>
    );
  };

  return (
    <div className="panel-body">
      <form className="card code-form" onSubmit={submit}>
        <label htmlFor="code" className="title">Redeem a code</label>
        <div className="row gap">
          <input id="code" className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a code" autoComplete="off" autoCapitalize="characters" spellCheck={false} />
          <button className="cta" type="submit">Redeem</button>
        </div>
        {msg && <p className={"msg " + (msg.ok ? "ok" : "bad")} role="status">{msg.text}</p>}
        <p className="hint">Codes are not case-sensitive. Each one works once.</p>
      </form>

      <h2 className="h">Active codes</h2>
      <ul className="list">{active.map((c) => row(c))}</ul>

      {secrets.length > 0 && (<><h2 className="h">Secret codes you found</h2><ul className="list">{secrets.map((c) => row(c))}</ul></>)}
      {hiddenCount > 0 && <p className="hint">{hiddenCount} secret code{hiddenCount === 1 ? " is" : "s are"} still hidden. Some achievements reveal them.</p>}

      <h2 className="h">Festival codes</h2>
      <ul className="list">
        {EVENTS.map((e) => {
          const live = snap.ev?.def.id === e.id;
          const used = live && snap.ev ? s.codes.includes(`${e.code}@${snap.ev.key}`) : false;
          return (
            <li key={e.id} className={"code-row" + (!live || used ? " dim" : "")}>
              <div className="grow">
                <code className="code">{e.code}</code>
                <div className="sub">{e.codeDesc}</div>
              </div>
              {!live ? <span className="tag">Returns with {e.name}</span> : used ? <span className="tag ok"><Icon name="check" size={14} /> Redeemed</span> : (
                <button className="mini" onClick={() => { setText(e.code); setMsg(null); }} aria-label={`Use code ${e.code}`}><Icon name="copy" size={15} /> Use</button>
              )}
            </li>
          );
        })}
      </ul>

      <h2 className="h">Expired</h2>
      <ul className="list">{expired.map((c) => row(c, true))}</ul>
    </div>
  );
}
