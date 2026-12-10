// v576 — Production ORC, lot 2 : données et écritures du terrain, partagées par la checklist, l'onglet Terrain et la cloche.
// Mêmes enchaînements que l'origine : manque pièce « rupture » → article de stock marqué manquant + andon orange automatique ;
// NC bloquante → andon rouge ; andon → notification au 1er niveau, escalade au 2e après le délai (vérifiée toutes les 30 s tant que la page
// est ouverte) ; réapprovisionnement → andons liés résolus ; démarrage d'un montage → prélèvement du kit + manquants d'ouverture. Fichier du kit.
import { useCallback, useEffect, useMemo, useRef } from "react";
import * as X from "./terrainModel";
import * as M from "./model";
import { binEmptyPatch } from "./stockModel"; // v577

export function useTerrain({ orc, orcApi, ui, meMail }) {
  const ref0 = orc && orc.config && orc.config.reference;
  const list = c => Object.entries((orc && orc[c]) || {}).map(([id, v]) => ({ id, ...v }));
  const andonList = useMemo(() => list("andon"), [orc]); // eslint-disable-line react-hooks/exhaustive-deps -- list ne lit que orc (listé), recréée à chaque rendu
  const manqList = useMemo(() => list("manquants"), [orc]); // eslint-disable-line react-hooks/exhaustive-deps -- list ne lit que orc (listé), recréée à chaque rendu
  const stockList = useMemo(() => list("stock"), [orc]); // eslint-disable-line react-hooks/exhaustive-deps -- list ne lit que orc (listé), recréée à chaque rendu
  const replList = useMemo(() => list("replacements"), [orc]); // eslint-disable-line react-hooks/exhaustive-deps -- list ne lit que orc (listé), recréée à chaque rendu
  const notifs = useMemo(() => list("notifications").filter(n => (n.to || []).map(x => String(x).toLowerCase()).includes(String(meMail || "").toLowerCase())).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))), [orc, meMail]); // eslint-disable-line react-hooks/exhaustive-deps -- list ne lit que orc (listé)
  const sessionsAll = useMemo(() => Object.values((orc && orc.sessions) || {}).filter(s => s && s.id != null && Array.isArray(s.steps)), [orc]);
  const cfg = X.andonCfg(ref0), who = String(meMail || "").split("@")[0];
  const modelNameOf = useCallback(s => M.modelNameOf(ref0, s), [ref0]);
  const stepsOf = useCallback(s => M.stepsOf(ref0, M.modelIdOf(ref0, s)), [ref0]);
  const put = (c, d) => orcApi.put(c, String(d.id), (({ id, ...rest }) => ({ id, ...rest }))(d));
  const notify = (n) => orcApi.put("notifications", n.id, n.doc);
  // andon (dédoublonné : même couleur et même motif déjà ouverts sur la machine)
  const raise = async (session, color, reason, opts) => {
    const open = X.openAndonFor(andonList, session.id).find(a => a.color === color && a.reason === reason); if (open) return open;
    const si = opts.si != null ? opts.si : (session.currentStep || 0), steps = stepsOf(session);
    const a = X.newAndon(color, reason, opts, { session, steps, si, modelName: modelNameOf(session), user: meMail });
    if (!(await orcApi.put("andon", a.id, a))) { ui.notify("Andon non enregistré", "error"); return null; }
    await notify(X.andonNotif(cfg.L1, a)); return a;
  };
  const patchAndon = async (id, patch) => { const a = andonList.find(x => x.id === id); if (!a) return; await orcApi.put("andon", id, { ...a, ...patch }); };
  const resolveAndon = id => patchAndon(id, X.andonResolvePatch(andonList.find(x => x.id === id), meMail));
  const ackAndon = id => patchAndon(id, X.andonAckPatch(meMail));
  // escalade : sans prise en charge au-delà du délai, alerte au 2e niveau
  const live = useRef({ andonList, cfg }); live.current = { andonList, cfg };
  useEffect(() => { const t = setInterval(() => { const { andonList: L, cfg: C } = live.current;
    X.andonToEscalate(L, C.delay).forEach(a => { orcApi.put("andon", a.id, { ...a, escalatedAt: new Date().toISOString() }); orcApi.put("notifications", ...Object.values(X.andonNotif(C.L2, a, "esc_"))); }); }, 30000);
    return () => clearInterval(t); }, [orcApi]);
  const moveStock = async (artId, mode, n, machine) => { const a0 = stockList.find(x => x.id === artId); if (!a0) return; const r = X.stockMove(a0, mode, n, machine, who, andonList);
    await put("stock", r.a); for (const id of r.resolve) await patchAndon(id, X.andonResolvePatch(andonList.find(x => x.id === id), "Stock : pièce réapprovisionnée")); };
  return {
    me: meMail, andonList, manqList, stockList, replList, notifs, sessionsAll, modelNameOf, stepsOf, cfg,
    canManage: [...cfg.L1, ...cfg.L2].map(x => String(x).toLowerCase()).includes(String(meMail || "").toLowerCase()),
    // requête terrain enregistrée dans le montage (via onSession), photos à part, notification, puis stock / andon
    makeActions: (session, onSession) => ({
      submitRequest: async (r, photos, si) => { const s = M.clone(session); (s.steps[si].requests = s.steps[si].requests || []).push(r); onSession(s);
        for (let i = 0; i < photos.length; i++) await orcApi.put("photos", r.photos[i], { data: photos[i], sessionId: s.id, createdAt: new Date().toISOString() });
        await notify(X.requestNotif(r, { session: s, step: stepsOf(s)[si], si, modelName: modelNameOf(s), to: (ref0 && ref0.NOTIF_TO) || [], ref: ref0 }));
        if (r.kind === "stock" && r.cause === "rupture") { const a = X.stockOnRequest(stockList, r, s, si); await put("stock", a); await raise(s, "orange", "Manque pièce : " + r.ref + (r.qty ? " ×" + r.qty : ""), { auto: true, reqId: r.id, ref: a.ref, si }); }
        if (r.kind === "nc" && r.bloquante) await raise(s, "red", "NC bloquante : " + (X.ncTypesOf(ref0)[r.type] || r.type), { auto: true, reqId: r.id, comment: r.desc, si });
        ui.notify("Requête envoyée", "ok"); },
      closeRequest: (si, id) => { const s = M.clone(session), r = (s.steps[si].requests || []).find(x => x.id === id); if (!r) return; r.status = "closed"; r.closedAt = new Date().toISOString(); onSession(s); },
      raiseAndon: (color, reason, opts) => raise(session, color, reason, opts || {}),
      resolveAndon,
      declareManq: async (comp, at) => { await put("manquants", X.manqNew(session, comp, at, who)); ui.notify("Manquant enregistré", "ok"); },
      receiveManq: async id => { const m = manqList.find(x => x.id === id); if (!m) return; await put("manquants", { ...m, receivedAt: new Date().toISOString(), receivedBy: who }); ui.notify(m.comp + " reçu — suivi clôturé", "ok"); },
      saveRepl: async (r, out) => { if (!(await orcApi.put("replacements", r.id, r))) return; if (out && r.artId) await moveStock(r.artId, "out", r.qty, r.pj); ui.notify("Remplacement enregistré · " + r.total.toLocaleString("fr-FR") + " €", "ok"); },
    }),
    // onglet Terrain : prise en charge, résolution, correction des dates d'un manquant
    ackAndon, resolveAndon,
    receiveManq: async id => { const m = manqList.find(x => x.id === id); if (!m) return; await put("manquants", { ...m, receivedAt: new Date().toISOString(), receivedBy: who }); },
    editManq: async (id, field, val) => { const m = manqList.find(x => x.id === id); if (!m || !val) return; await put("manquants", { ...m, [field]: new Date(val).toISOString() }); },
    // démarrage d'un montage : prélèvement du kit et manquants déclarés à l'ouverture
    onSessionStart: async s => { for (const a of X.kitDeduct(stockList, s)) await put("stock", a); for (const m of X.manqFromStart(s, who)) await put("manquants", m); },
    markRead: async n => { const me = String(meMail || "").toLowerCase(); if ((n.readBy || []).includes(me)) return; const { id, ...doc } = n; await orcApi.put("notifications", id, { ...doc, readBy: [...(n.readBy || []), me] }); },
    moveStock,
    binEmpty: async id => { const a = stockList.find(x => x.id === id); if (a) await put("stock", binEmptyPatch(a, who)); }, // v577 : bac vide → à commander
  };
}
