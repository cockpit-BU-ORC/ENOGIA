// v543 : cadran Achats « SKID ORC à faire livrer à l'atelier » (règle : src/livAtelier.js)
// v545 (« quand c'est pris en compte faire une animation et garder la ligne en petit pour avoir l'historique ; dès que la machine est
// arrivée par rapport à l'ordo, enlever la ligne ») : une ligne prise en compte se replie en une ligne fine (coche qui apparaît, hauteur
// qui se réduit) ; l'arrivée passée la retire (livAtelierList).
import React, { useState } from "react";
import { T, FZ, btn } from "../theme";
import { PjPlate } from "../pjMeta";
import { NavIcon, notify, linkBtn } from "./SharedUI";
import { livAtelierList } from "../livAtelier";

const fd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) : "");
export function LivAtelierBody({ rows, achatsDoc, achatsApi, who, z, onOpenPj, onGo }) {
  const today = new Date().toLocaleDateString("sv-SE"), acks = (achatsDoc && achatsDoc.livAtelier) || {}, [fresh, setFresh] = useState(null);
  const L = livAtelierList(rows, acks, today), todo = L.filter(x => !x.ack), done = L.filter(x => x.ack), n = z === "s" ? 3 : z === "xl" ? 10 : 5;
  const ack = async x => { const prev = acks[x.r.pj];
    const ok = await achatsApi.put("livAtelier", x.r.pj, { date: x.d, at: new Date().toISOString(), by: who || "" });
    if (ok !== false) { setFresh(x.r.pj); notify("Livraison du skid " + x.r.pj + " prise en compte", "info", { label: "Annuler", onClick: () => (prev ? achatsApi.put("livAtelier", x.r.pj, prev) : achatsApi.del("livAtelier", x.r.pj)) }); } };
  if (!L.length) return <div style={{ fontSize: FZ.sm, color: T.ink500, padding: "6px 0" }}>Aucun skid à faire livrer dans les 6 prochaines semaines</div>;
  return <div style={{ display: "flex", flexDirection: "column" }}>
    {todo.slice(0, n).map(x => { const soon = x.inDays <= 14;
      return <div key={x.r.pj} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 44, borderTop: "1px solid " + T.line }}>
        <button type="button" onClick={() => onOpenPj && onOpenPj(x.r.pj)} aria-label={"Ouvrir la fiche du " + x.r.pj} style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer" }}><PjPlate pj={x.r.pj} etat={x.r.etat} /></button>
        <span style={{ flex: 1, minWidth: 0, fontSize: FZ.sm, color: T.ink900 }}>
          à l'atelier le <b style={{ fontVariantNumeric: "tabular-nums" }}>{fd(x.d)}</b>
          <span style={{ display: "block", fontSize: FZ.xs, color: x.changed ? T.amber600 : T.ink500, fontWeight: x.changed ? 600 : 400 }}>
            {x.changed ? "date changée : " + fd(x.changed) + " → " + fd(x.d) : x.inDays === 0 ? "aujourd'hui" : "dans " + x.inDays + " j"}{x.r.gamme ? " · " + x.r.gamme : ""}</span></span>
        {achatsApi ? <button type="button" onClick={() => ack(x)} style={btn(soon || x.changed ? "pri" : "sec", "sm")}>Pris en compte</button>
          : <span style={{ fontSize: FZ.xs, color: T.ink500 }}>à prendre en compte</span>}
      </div>; })}
    {done.length > 0 && <div aria-label="Déjà pris en compte" style={{ marginTop: todo.length ? 6 : 0 }}>
      {done.slice(0, z === "xl" ? 10 : 6).map(x => <div key={x.r.pj} className={x.r.pj === fresh ? "e-liv-done is-new" : "e-liv-done"} style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 26, fontSize: FZ.xs, color: T.ink500, borderTop: "1px solid " + T.line }}>
        <span className="e-liv-check" style={{ color: T.emerald600, display: "inline-flex" }}><NavIcon name="check" size={14} /></span>
        <span style={{ fontFamily: T.fontMono, color: T.ink700 }}>{x.r.pj}</span><span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>skid le {fd(x.d)} · pris en compte{x.ack.by ? " par " + x.ack.by : ""} le {fd(x.ack.at)}</span></div>)}
    </div>}
    <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 6 }}>
      <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{todo.length ? todo.length + " à prendre en compte" : "tout est pris en compte"}{todo.length > n ? " · " + (todo.length - n) + " autre" + (todo.length - n > 1 ? "s" : "") + " non affiché" + (todo.length - n > 1 ? "s" : "") : ""}</span>
      {onGo && <button type="button" onClick={() => onGo("achats")} style={{ ...linkBtn(), marginLeft: "auto" }}>Ouvrir Achats / Appro</button>}
    </div>
  </div>;
}
