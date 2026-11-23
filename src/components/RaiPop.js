// v520 (« la RAI ne doit pas être dans les tests ») : la RAI d'une machine dans sa propre fenêtre, ouverte depuis la Liste, la fiche d'un PJ,
// la page Demandes ou le passeport (même RaiView que dans le passeport). Chargée à la demande par App (lazyPage).
import React from "react";
import { getPjMeta } from "../pjMeta";
import { PagePop } from "./PagePop";
import { RaiView } from "./RaiView";

export function RaiPop({ pj, room, rows, machinesDoc, machinesApi, canEdit, who, onClose }) {
  const r = (rows || []).find(x => x && x.pj === pj) || { pj }, doc = machinesDoc || {};
  const api = machinesApi || {};
  return <PagePop title="RAI" pj={pj} onClose={onClose}>
    {machinesDoc ? <RaiView room0={room} api={api} r={r} meta={getPjMeta(pj, r)} doc={doc} P={((doc.pass || {})[pj]) || {}} R={((doc.rai || {})[pj]) || null} photos={((doc.photos || {})[pj]) || []}
      saveRai={next => api.saveRai(pj, next)} savePass={next => api.savePass(pj, next)} canEdit={canEdit} who={who} />
      : <div style={{ padding: 20 }}>Chargement de la RAI…</div>}
  </PagePop>;
}
