// v542 : cadran d'accueil « Mes actions CoTech » — les actions ouvertes à mon nom, celles qui clochent en tête (src/cotech.js)
import React from "react";
import { T, FZ } from "../theme";
import { Pill, linkBtn } from "./SharedUI";
import { useCotech } from "../useAppData";
import { mineOf, actionFlags, ACT_ST, nextSession, sessionLabel } from "../cotech";

const fd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) : "");
export function CotechMine({ me, z, onOpen }) {
  const [doc] = useCotech(!!me), t0 = new Date().toLocaleDateString("sv-SE");
  if (doc === undefined) return <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Chargement…</div>;
  const L = mineOf(doc, me).map(a => ({ a, fl: actionFlags(a, t0) })).sort((x, y) => y.fl.length - x.fl.length), n = z === "s" ? 2 : z === "xl" ? 8 : 4, nx = nextSession(doc, t0);
  return <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
    <div style={{ fontSize: FZ.xs, color: T.ink500, marginBottom: 4 }}>{L.length ? L.length + " action" + (L.length > 1 ? "s" : "") + " ouverte" + (L.length > 1 ? "s" : "") : "Aucune action CoTech à votre nom"}{nx ? " · prochaine séance " + sessionLabel(nx) : ""}</div>
    {L.slice(0, n).map(({ a, fl }) => <button key={a.id} type="button" onClick={onOpen} className="e-hov" style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 36, border: "none", borderTop: "1px solid " + T.line, background: "transparent", padding: "4px 2px", textAlign: "left", cursor: "pointer", fontFamily: T.font, color: T.ink900 }}>
      <span style={{ fontFamily: T.fontMono, fontSize: FZ.xs, color: T.ink500 }}>{a.ref}</span>
      <span style={{ flex: 1, minWidth: 0, fontSize: FZ.sm, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.t}</span>
      {fl.length ? <Pill tone="bad">{fl[0]}</Pill> : <Pill tone={(ACT_ST[a.status] || ACT_ST.afaire)[1]}>{(ACT_ST[a.status] || ACT_ST.afaire)[0]}</Pill>}
      <span style={{ fontSize: FZ.xs, color: T.ink500, width: 40, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{fd(a.due) || "—"}</span></button>)}
    <button type="button" onClick={onOpen} style={{ ...linkBtn(), alignSelf: "flex-start", marginTop: 4, minHeight: "var(--e-tap, 24px)" }}>{L.length > n ? "Voir les " + L.length + " actions" : "Ouvrir la CoTech"}</button>
  </div>;
}
