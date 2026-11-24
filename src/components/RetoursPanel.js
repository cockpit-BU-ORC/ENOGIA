// v557 : Manager › Réglages › Retours (propriétaire) — retours envoyés par l'ampoule de chaque page (FeedbackBulb, planning/retours)
import React, { useMemo, useState } from "react";
import { T, FZ, btn } from "../theme";
import { Panel, Pill, Segmented, notify } from "./SharedUI";
import { useRetours } from "../useAppData";
import { RETOUR_TYPES } from "./FeedbackBulb";

const TONE = { ko: "warn", bug: "bad", idee: "ok" };
const LABEL = Object.fromEntries(RETOUR_TYPES.map(([id, l]) => [id, l]));
const when = iso => { try { return new Date(iso).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } };

// store = [doc, save] (galerie) ; sinon le document planning/retours
export default function RetoursPanel({ store }) {
  const live = useRetours(!store), [doc, save] = store || live, [f, setF] = useState("open");
  const all = useMemo(() => Object.values((doc && doc.items) || {}).filter(r => r && r.id).sort((a, b) => String(b.at).localeCompare(String(a.at))), [doc]);
  const open = all.filter(r => !r.done), rows = f === "open" ? open : f === "done" ? all.filter(r => r.done) : all;
  const flip = async (r, done) => { if (await save({ ...r, done })) notify(done ? "Retour marqué traité" : "Retour remis à traiter", "info", { label: "Annuler", onClick: () => save({ ...r, done: !done }) }); };
  return <Panel level={2} soft title="Retours sur les pages" right={<Segmented label="Filtrer les retours" value={f} onChange={setF} options={[["open", "À traiter · " + open.length], ["done", "Traités"], ["all", "Tous"]]} />}>
    <div style={{ fontSize: FZ.xs, color: T.ink500, marginBottom: 8 }}>Envoyés avec l'ampoule en bas à droite de chaque page (souris dans le coin). La cloche signale ceux à traiter.</div>
    {doc === undefined ? <div style={{ color: T.ink500, fontSize: FZ.sm }}>Chargement…</div>
      : !rows.length ? <div style={{ color: T.ink500, fontSize: FZ.sm, padding: "12px 0" }}>{f === "open" ? "Aucun retour à traiter" : "Aucun retour"}</div>
      : <div>{rows.map(r => <div key={r.id} style={{ display: "grid", gridTemplateColumns: "auto 1fr auto", gap: 10, alignItems: "start", padding: "10px 0", borderTop: "1px solid " + T.line }}>
        <Pill tone={TONE[r.type] || "neutral"}>{LABEL[r.type] || "Retour"}</Pill>
        <div style={{ minWidth: 0 }}><div style={{ fontSize: FZ.sm, color: r.done ? T.ink500 : T.ink900, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{r.t}</div>
          <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 2 }}>{[r.pageT || r.page, r.byName, r.role, r.screen, when(r.at)].filter(Boolean).join(" · ")}</div></div>
        <button type="button" onClick={() => flip(r, !r.done)} style={btn("sec", "sm")}>{r.done ? "À traiter" : "Traité"}</button>
      </div>)}</div>}
  </Panel>;
}
