// v557 : Manager › Réglages › Retours (propriétaire) — retours envoyés par l'ampoule de chaque page (FeedbackBulb, planning/retours)
// v788 (maquette v788, A1 C1) : liste par date sans carte ; type en point + mot dans sa couleur (V557), date en mots, rôle en clair,
// page en lien ; « ✓ Fait » / « Rouvrir » en action de ligne (e-act), avec « Annuler » dans le message
import React, { useMemo, useState } from "react";
import { T, FZ } from "../theme";
import { Segmented, HowTo, notify } from "./SharedUI";
import { useRetours } from "../useAppData";
import { RETOUR_TYPES, retourInk } from "./FeedbackBulb";
import { whenWords } from "../commentThreads";
import { roleLabel } from "../profiles";
import { pageL } from "../pageNames";

const LABEL = Object.fromEntries(RETOUR_TYPES.map(([id, l]) => [id, l]));
const when = iso => { const w = whenWords(iso); if (!w) return ""; const d = new Date(iso), h = d.getHours() + " h " + String(d.getMinutes()).padStart(2, "0");
  return /^\d+:\d+$/.test(w) ? "aujourd'hui à " + h : w + " à " + h; };

// store = [doc, save] (galerie) ; sinon le document planning/retours ; onOpenView(vue) ouvre la page du retour
export default function RetoursPanel({ store, onOpenView }) {
  const live = useRetours(!store), [doc, save] = store || live, [f, setF] = useState("open");
  const all = useMemo(() => Object.values((doc && doc.items) || {}).filter(r => r && r.id).sort((a, b) => String(b.at).localeCompare(String(a.at))), [doc]);
  const open = all.filter(r => !r.done), done = all.length - open.length, rows = f === "open" ? open : f === "done" ? all.filter(r => r.done) : all;
  const flip = async (r, d) => { if (await save({ ...r, done: d })) notify(d ? "Retour fait" : "Retour rouvert", "info", { label: "Annuler", onClick: () => save({ ...r, done: !d }) }); };
  const link = { all: "unset", position: "relative", cursor: "pointer", color: T.ink700, textDecoration: "underline", textUnderlineOffset: 3, textDecorationColor: T.ink300 };
  return <section aria-label="Retours sur les pages" style={{ display: "flex", flexDirection: "column", gap: 8, containerType: "inline-size", containerName: "eret" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
      <Segmented label="Filtrer les retours" value={f} onChange={setF} options={[["open", "À traiter " + open.length], ["done", "Faits " + done], ["all", "Tous " + all.length]]} />
      <span style={{ marginLeft: "auto" }}><HowTo>Chacun envoie un retour avec l'ampoule en bas à droite de chaque page (elle apparaît quand la souris vient dans le coin, toujours visible au doigt). La cloche signale ceux à traiter. « Fait » range un retour ; « Rouvrir » le remet à traiter</HowTo></span>
    </div>
    {doc === undefined ? <div style={{ color: T.ink500, fontSize: FZ.sm }}>Chargement…</div>
      : !rows.length ? <div style={{ color: T.ink500, fontSize: FZ.sm, padding: "12px 0" }}>{f === "open" ? "Aucun retour à traiter" : "Aucun retour"}</div>
      : <div style={{ borderTop: "1px solid " + T.line }}>{rows.map(r => { const ink = retourInk(r.type);
        return <div key={r.id} className="e-act-scope e-ret-row" style={{ display: "grid", gridTemplateColumns: "120px minmax(0,1fr) auto", gap: "2px 16px", alignItems: "baseline", padding: "10px 0", borderBottom: "1px solid " + T.line }}>
          <span className="e-ret-type" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: T.ink700 }}><i aria-hidden="true" style={{ width: 7, height: 7, flexShrink: 0, background: ink, borderRadius: r.type === "bug" ? 1 : 999, transform: r.type === "bug" ? "rotate(45deg)" : "none", display: "inline-block" }} />{LABEL[r.type] || "Retour"}</span>
          <span className="e-ret-txt" style={{ fontSize: FZ.sm, color: r.done ? T.ink500 : T.ink900, whiteSpace: "pre-wrap", overflowWrap: "anywhere", minWidth: 0 }}>{r.t}</span>
          <button type="button" className="e-act e-ret-act" onClick={() => flip(r, !r.done)} style={{ all: "unset", position: "relative", gridRow: "1 / span 2", gridColumn: 3, alignSelf: "center", cursor: "pointer", fontSize: 13, color: T.ink700, padding: "4px 6px", minHeight: 24, borderRadius: 6 }}>{r.done ? "Rouvrir" : "✓ Fait"}</button>
          <span className="e-ret-meta" style={{ gridColumn: 2, fontSize: FZ.xs, color: T.ink500, overflowWrap: "anywhere" }}>
            {r.page && onOpenView ? <button type="button" onClick={() => onOpenView(String(r.page).split(".")[0])} style={link}>{r.pageT || pageL(r.page)}</button> : (r.pageT || pageL(r.page))}
            {[[r.byName, r.role ? roleLabel(r.role) : ""].filter(Boolean).join(", "), r.screen, when(r.at)].filter(Boolean).map((x, i) => <span key={i}> · {x}</span>)}
          </span>
        </div>; })}</div>}
  </section>;
}
