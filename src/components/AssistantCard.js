// v870 : cadran d'accueil « L'assistant propose » (src/assistant.js) — une proposition = ce qu'il a vu, l'action proposée,
// « Comment c'est calculé ? », [action] · Ouvrir le PJ · Ignorer ; l'écriture attend 5 s (« Annuler ») ; journal et réglages repliés.
import React, { useEffect, useRef, useState } from "react";
import { T, FZ } from "../theme";
import { Btn, Chip, HowTo, NavIcon, linkBtn } from "./SharedUI";
import { PjPlate } from "../pjMeta";
import { dateWords } from "../dateWords";
import { ASSIST_KINDS, ASSIST_MAX, pickProposals, loadAssist, saveAssist, decide, titleOf } from "../assistant";

const WAIT = 5000;
const ACT_WORD = { ok: "Appliquée", ignore: "Ignorée", undo: "Annulée" };

function Proposal({ p, first, onApply, onIgnore, onOpenPj, pending, onUndo }) {
  const [ign, setIgn] = useState(false), [why, setWhy] = useState("");
  const q = p.kind === "relance"
    ? <>Votre demande à <b style={{ fontWeight: 600 }}>{p.to || "—"}</b> attend depuis <span style={{ color: T.red600, fontWeight: 600 }}>{p.late} j</span>{p.last ? " (relancée le " + dateWords(p.last) + ")" : ""}. La relancer ?</>
    : <>Arrive au banc le <b style={{ fontWeight: 600 }}>{dateWords(p.iso)}</b> sans référent des tests. Nommer <b style={{ fontWeight: 600 }}>{p.tester.name}</b>, le moins chargé ces semaines-là ?</>;
  const label = p.kind === "relance" ? "Relancer" : "Nommer " + p.tester.name;
  return <div style={{ borderTop: first ? "none" : "1px solid " + T.line, padding: first ? "4px 0 14px" : "14px 0" }}>
    <div style={{ display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap" }}>
      <PjPlate pj={p.pj} />
      <p style={{ margin: 0, flex: "1 1 220px", minWidth: 0, fontSize: FZ.md, lineHeight: 1.45, color: T.ink900 }}>{q}</p>
    </div>
    {p.kind === "relance" && p.text && <p style={{ margin: "6px 0 0", fontSize: FZ.sm, color: T.ink500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>« {p.text} »</p>}
    <div style={{ marginTop: 6 }}><HowTo label="Comment c'est calculé ?"><ul style={{ margin: "4px 0 0", paddingLeft: 18, display: "grid", gap: 2 }}>{p.why.map((w, i) => <li key={i}>{w}</li>)}</ul></HowTo></div>
    {pending ? <div role="status" style={{ marginTop: 10, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", fontSize: FZ.sm, color: T.ink700 }}>
      <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><NavIcon name="clock" size={15} />{p.kind === "relance" ? "Relance" : "Référent enregistré"} dans quelques secondes</span>
      <button type="button" onClick={onUndo} style={{ ...linkBtn(), fontSize: FZ.sm, padding: "4px 0" }}>Annuler</button>
    </div> : ign ? <form onSubmit={e => { e.preventDefault(); onIgnore(why.trim()); }} style={{ marginTop: 10, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <label style={{ display: "grid", gap: 2, fontSize: FZ.sm, color: T.ink700, flex: "1 1 200px" }}>Pourquoi ? (facultatif)
        <input value={why} onChange={e => setWhy(e.target.value)} maxLength={80} placeholder="ex. client présent le 6" style={{ minHeight: 36, boxSizing: "border-box", border: "1px solid " + T.line, borderRadius: 8, padding: "4px 10px", fontFamily: T.font, fontSize: FZ.sm, background: T.card, color: T.ink900 }} /></label>
      <Btn type="submit" size="sm">Ignorer</Btn><Btn v="ghost" size="sm" onClick={() => setIgn(false)}>Retour</Btn>
    </form> : <div style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <Btn v="pri" size="sm" onClick={onApply}>{label}</Btn>
      <Btn size="sm" onClick={() => onOpenPj && onOpenPj(p.pj)}>Ouvrir le PJ</Btn>
      <Btn v="ghost" size="sm" onClick={() => setIgn(true)}>Ignorer</Btn>
    </div>}
  </div>;
}

export function AssistantCard({ me, list, run, onOpenPj, Head, empty }) {
  const [st, setSt] = useState(() => loadAssist(me));
  const [open, setOpen] = useState(false);
  const [pend, setPend] = useState(null); // { p, t }
  const pendRef = useRef(null);
  const put = n => { setSt(n); saveAssist(me, n); };
  const commit = async x => { pendRef.current = null; setPend(null); const ok = await run(x.p); if (ok !== false) put(decide(loadAssist(me), x.p, "ok")); };
  useEffect(() => () => { const x = pendRef.current; if (x) { clearTimeout(x.t); run(x.p).then(ok => { if (ok !== false) saveAssist(me, decide(loadAssist(me), x.p, "ok")); }); } }, []); // eslint-disable-line react-hooks/exhaustive-deps -- au démontage seulement : une proposition déjà acceptée s'écrit quand même
  const apply = p => { if (pendRef.current) { clearTimeout(pendRef.current.t); commit(pendRef.current); } const x = { p }; x.t = setTimeout(() => commit(x), WAIT); pendRef.current = x; setPend(x); };
  const undo = () => { const x = pendRef.current; if (!x) return; clearTimeout(x.t); pendRef.current = null; setPend(null); put(decide(st, x.p, "undo")); };
  const { shown, total } = pickProposals(list, st);
  const vis = pend && !shown.some(p => p.id === pend.p.id) ? [pend.p, ...shown] : shown;
  return <>
    <Head title="L'assistant propose" count={total || undefined} sub={total ? "vous décidez ; rien ne s'écrit sans votre clic" : undefined} />
    {vis.length === 0 ? empty("check", "Rien à proposer", "Relances de vos demandes en retard, référent des tests d'une machine qui arrive au banc : l'assistant les proposera ici.")
      : vis.map((p, i) => <Proposal key={p.id} p={p} first={i === 0} pending={!!pend && pend.p.id === p.id} onApply={() => apply(p)} onUndo={undo} onOpenPj={onOpenPj} onIgnore={why => put(decide(st, p, "ignore", why))} />)}
    {!st.all && total > ASSIST_MAX && <p style={{ margin: "4px 0 0", fontSize: FZ.sm, color: T.ink500 }}>{total - ASSIST_MAX} autre{total - ASSIST_MAX > 1 ? "s" : ""} proposition{total - ASSIST_MAX > 1 ? "s" : ""} après celles-ci.</p>}
    <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)} style={{ ...linkBtn(), fontSize: FZ.sm, marginTop: 10, padding: "4px 0" }}>{open ? "Fermer le journal et les réglages" : "Journal et réglages"}</button>
    {open && <div style={{ marginTop: 8, display: "grid", gap: 12 }}>
      <div>
        <div style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900, marginBottom: 4 }}>Ce que l'assistant peut proposer</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {ASSIST_KINDS.map(([k, l]) => <Chip key={k} toggle on={!st.off[k]} onClick={() => put({ ...st, off: { ...st.off, [k]: !st.off[k] } })}>{l}</Chip>)}
          <Chip toggle on={!st.all} onClick={() => put({ ...st, all: !st.all })}>Au plus {ASSIST_MAX} à la fois</Chip>
        </div>
        <p style={{ margin: "6px 0 0", fontSize: FZ.sm, color: T.ink500 }}>Jamais : publier, envoyer un mail, signer, supprimer. Réglages et journal gardés sur cet appareil.</p>
      </div>
      <div>
        <div style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900, marginBottom: 2 }}>Journal</div>
        {(st.log || []).length === 0 ? <p style={{ margin: 0, fontSize: FZ.sm, color: T.ink500 }}>Aucune décision pour l'instant.</p>
          : <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>{st.log.slice(0, 8).map((x, i) => <li key={x.at + i} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: 10, padding: "6px 0", borderTop: i ? "1px solid " + T.line : "none", fontSize: FZ.sm }}>
            <span style={{ minWidth: 0, color: T.ink900 }}>{x.title}{x.why ? <span style={{ color: T.ink500 }}> · « {x.why} »</span> : null}</span>
            <span style={{ color: T.ink500, whiteSpace: "nowrap" }}>{ACT_WORD[x.act] || x.act} · {dateWords(String(x.at).slice(0, 10))}</span></li>)}</ul>}
      </div>
    </div>}
  </>;
}
export { titleOf };
