// v543 : cadran Achats « ORC à faire livrer à l'atelier » (règle : src/livAtelier.js)
import React from "react";
import { T, FZ, btn } from "../theme";
import { PjPlate } from "../pjMeta";
import { notify, linkBtn } from "./SharedUI";
import { livAtelierList } from "../livAtelier";

const fd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) : "");
export function LivAtelierBody({ rows, achatsDoc, achatsApi, who, z, onOpenPj, onGo }) {
  const today = new Date().toLocaleDateString("sv-SE"), acks = (achatsDoc && achatsDoc.livAtelier) || {};
  const L = livAtelierList(rows, acks, today), todo = L.filter(x => !x.ack), n = z === "s" ? 3 : z === "xl" ? 10 : 5;
  const ack = async x => { const prev = acks[x.r.pj];
    const ok = await achatsApi.put("livAtelier", x.r.pj, { date: x.d, at: new Date().toISOString(), by: who || "" });
    if (ok !== false) notify("Livraison du " + x.r.pj + " à l'atelier prise en compte", "info", { label: "Annuler", onClick: () => (prev ? achatsApi.put("livAtelier", x.r.pj, prev) : achatsApi.del("livAtelier", x.r.pj)) }); };
  if (!L.length) return <div style={{ fontSize: FZ.sm, color: T.ink500, padding: "6px 0" }}>Aucune machine à faire livrer dans les {6} prochaines semaines</div>;
  return <div style={{ display: "flex", flexDirection: "column" }}>
    {L.slice(0, n).map(x => { const late = x.inDays < 0, soon = x.inDays <= 14;
      return <div key={x.r.pj} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 44, borderTop: "1px solid " + T.line, opacity: x.ack ? 0.72 : 1 }}>
        <button type="button" onClick={() => onOpenPj && onOpenPj(x.r.pj)} aria-label={"Ouvrir la fiche du " + x.r.pj} style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer" }}><PjPlate pj={x.r.pj} etat={x.r.etat} /></button>
        <span style={{ flex: 1, minWidth: 0, fontSize: FZ.sm, color: T.ink900 }}>
          à l'atelier le <b style={{ fontVariantNumeric: "tabular-nums" }}>{fd(x.d)}</b>
          <span style={{ display: "block", fontSize: FZ.xs, color: late ? T.red600 : x.changed ? T.amber600 : T.ink500, fontWeight: late || x.changed ? 600 : 400 }}>
            {x.ack ? "pris en compte" + (x.ack.by ? " par " + x.ack.by : "") + " le " + fd(x.ack.at) : x.changed ? "date changée : " + fd(x.changed) + " → " + fd(x.d) : late ? "date dépassée de " + -x.inDays + " j" : x.inDays === 0 ? "aujourd'hui" : "dans " + x.inDays + " j"}{x.r.gamme ? " · " + x.r.gamme : ""}</span></span>
        {!x.ack && (achatsApi
          ? <button type="button" onClick={() => ack(x)} style={btn(late || soon || x.changed ? "pri" : "sec", "sm")}>Pris en compte</button>
          : <span style={{ fontSize: FZ.xs, color: T.ink500 }}>à prendre en compte</span>)}
      </div>; })}
    <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 6 }}>
      <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{todo.length ? todo.length + " à prendre en compte" : "tout est pris en compte"}{L.length > n ? " · " + (L.length - n) + " autre" + (L.length - n > 1 ? "s" : "") + " non affichée" + (L.length - n > 1 ? "s" : "") : ""}</span>
      {onGo && <button type="button" onClick={() => onGo("achats")} style={{ ...linkBtn(), marginLeft: "auto" }}>Ouvrir Achats / Appro</button>}
    </div>
  </div>;
}
