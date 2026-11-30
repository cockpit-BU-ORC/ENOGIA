// v575 — Production ORC, lot 1 : onglet « Montage » — accueil (gamme, nouveau montage, suivi), checklist, rapport.
// Le montage ouvert est la référence pendant qu'on y travaille (copie locale) ; chaque changement est enregistré dans orc_sessions
// (même identifiant que l'origine) après 600 ms sans saisie, et tout de suite en quittant la checklist. Fichier du kit.
// v576 (lot 2) : barres du terrain dans l'étape (TerrainBars), prélèvement du kit et manquants au démarrage, ouverture d'un montage
// depuis une notification ou l'onglet Terrain (openReq = { id, si, n }).
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as M from "./model";
import { MontageHome, Checklist, Report } from "./Montage";
import { TerrainBars } from "./Terrain";
import { Conditionnement } from "./Cond"; // v577
import { flowDoc } from "./stockModel";
import { snHistory } from "./serialModel"; // v582 : numéros déjà saisis (lecture du n° de série) // v577 : flux après checklist (banc d'essai → conditionnement → expédiée)

const ACTIVE = "enogia_orc_active", MODEL = "enogia_orc_model"; // mémoire de l'appareil (comme activeSessionId de l'origine)

export function MontageSection({ orc, orcApi, ui, meMail, canFix, me, terrain, openReq, onActive, gammeReq, onDash }) {
  // v587 : le montage ouvert sur cet appareil est aussi annoncé à la page (badge « en cours » de l'en-tête, sessionBadge de l'origine)
  const setActive = useCallback(v => { ui.lsSet(ACTIVE, v); if (onActive) onActive(v); }, [ui, onActive]);
  // v583 : images des mémos techniciens (orc_config/assets, ex. plan des flexibles du cycle Lub) jointes à la référence
  const ref0 = useMemo(() => { const r = orc && orc.config && orc.config.reference, a = orc && orc.config && orc.config.assets; return r && a ? { ...r, assets: { ...(r.assets || {}), ...a } } : r; }, [orc]);
  const sessions = useMemo(() => Object.values((orc && orc.sessions) || {}).filter(s => s && s.id != null && Array.isArray(s.steps)).sort((a, b) => String(b.started || "").localeCompare(String(a.started || ""))), [orc]);
  const [modelId, setModelId0] = useState(() => ui.lsGet(MODEL) || "");
  const setModelId = id => { setModelId0(id); ui.lsSet(MODEL, id); };
  const [screen, setScreen] = useState("home"), [cur, setCur] = useState(null), [big, setBig] = useState(null);
  const timer = useRef(null), pending = useRef(null);
  const flush = useCallback(() => { clearTimeout(timer.current); const s = pending.current; pending.current = null; if (s) return orcApi.put("sessions", String(s.id), s); return Promise.resolve(true); }, [orcApi]);
  useEffect(() => () => { flush(); }, [flush]);
  const change = s => { setCur(s); pending.current = s; clearTimeout(timer.current); timer.current = setTimeout(flush, 600); setActive(String(s.id)); };
  // dispense des mesures ohmiques : seulement la liste OHM_EXEMPT_EMAILS de la référence (comme l'origine), pas les correcteurs
  const exempt = !!((ref0 && Array.isArray(ref0.OHM_EXEMPT_EMAILS) && ref0.OHM_EXEMPT_EMAILS.map(x => String(x).toLowerCase()).includes(String(meMail || "").toLowerCase())));
  const open = useCallback((id, si) => { const s = sessions.find(x => String(x.id) === String(id)); if (!s || !ref0) return false;
    const a = M.alignSession(s, M.stepsOf(ref0, M.modelIdOf(ref0, s))); if (si != null) a.currentStep = si; setCur(a); setScreen("check"); setActive(String(a.id)); return true; }, [sessions, ref0, setActive]);
  // reprise automatique du montage en cours sur cet appareil (comme l'origine après un rechargement)
  const resumed = useRef(false);
  useEffect(() => { if (resumed.current || !ref0 || !sessions.length) return; resumed.current = true; const id = ui.lsGet(ACTIVE); const s = id && sessions.find(x => String(x.id) === id); if (s && !s.completed) open(s.id); }, [ref0, sessions, ui, open]);
  // ouverture demandée depuis une notification ou l'onglet Terrain
  const lastReq = useRef(null);
  useEffect(() => { if (!openReq || lastReq.current === openReq.n || !ref0) return; lastReq.current = openReq.n; flush(); if (!open(openReq.id, openReq.si)) ui.notify("Checklist introuvable (supprimée ?)", "warn"); }, [openReq, ref0, open, flush, ui]);
  const lastG = useRef(gammeReq);
  const [pick0, setPick0] = useState(false);
  useEffect(() => { if (gammeReq === lastG.current) return; lastG.current = gammeReq; flush(); setScreen("home"); setCur(null); setPick0(true); }, [gammeReq, flush]);
  const start = o => { const s = M.newSession({ ...o, user: meMail }); change(s); setScreen("check"); flush(); if (terrain) terrain.onSessionStart(s); };
  const home = async () => { await flush(); setScreen("home"); setCur(null); setActive(""); };
  const report = async () => { const s = M.finishSession(cur); setCur(s); pending.current = s; await flush(); setActive(""); setScreen("report"); };
  const del = async s => { if (!(await ui.confirm({ title: "Supprimer définitivement cette checklist ?", message: (s.serie || "") + " — " + (s.projet || "") + ". Le montage et ses modèles 3D d'étape sont effacés ; cette suppression ne peut pas être annulée.", confirmLabel: "Supprimer", danger: true }))) return;
    await orcApi.del("sessions", String(s.id));
    for (let i = 0; i < (s.steps || []).length; i++) { const base = s.id + "_" + i, m = await orcApi.get("stepModels", base); if (m) { for (let c = 0; c < (m.totalChunks || 0); c++) await orcApi.del("stepModelChunks", base + "_" + c); await orcApi.del("stepModels", base); } }
    ui.notify("Montage supprimé", "ok"); };
  // photos NC : compressées par le Cockpit, rangées dans orc_photos (même forme que l'origine : { data, sessionId, createdAt })
  const cache = useRef({});
  const photoOf = useCallback(async id => { if (cache.current[id]) return cache.current[id]; const d = await orcApi.get("photos", id); if (d && d.data) cache.current[id] = d.data; return (d && d.data) || null; }, [orcApi]);
  const addPhoto = async (s, si, ii, file) => { let data; try { data = await ui.compressImage(file); } catch (e) { ui.notify("Photo illisible, réessayez", "error"); return null; }
    const id = "p" + Date.now().toString(36); cache.current[id] = data; if (!(await orcApi.put("photos", id, { data, sessionId: s.id, createdAt: new Date().toISOString() }))) return null;
    const s2 = M.clone(s); const it = s2.steps[si].items[ii]; it.photos = [...(it.photos || []), id]; return s2; };
  const viewPhoto = async id => { const d = await photoOf(id); if (d) setBig(d); else ui.notify("Photo introuvable", "warn"); };
  const viewer = big && <button type="button" onClick={() => setBig(null)} aria-label="Fermer la photo" style={{ position: "fixed", inset: 0, zIndex: 70, border: "none", background: "rgba(0,0,0,.8)", display: "grid", placeItems: "center", cursor: "zoom-out", padding: 16 }}><img src={big} alt="" style={{ maxWidth: "100%", maxHeight: "90dvh", borderRadius: 12 }} /></button>;
  if (screen === "check" && cur) { const steps = M.stepsOf(ref0, M.modelIdOf(ref0, cur)), si = Math.min(cur.currentStep || 0, Math.max(0, steps.length - 1));
    // v624 : fonction (jamais cloneElement) : la checklist lui passe ses boutons QR, reprise et « Tout vérifier » pour les placer comme l'origine
    const header = terrain && steps[si] ? (slots => <TerrainBars ref0={ref0} session={cur} steps={steps} si={si} terrain={{ ...terrain, ...terrain.makeActions(cur, change), viewPhoto }} ui={ui} canClose={canFix} slots={slots} />) : null;
    return <><Checklist ref0={ref0} session={cur} onChange={change} onReport={report} onHome={home} ui={ui} exempt={exempt} photoOf={photoOf} addPhoto={addPhoto} me={meMail} header={header} snHist={k => snHistory(sessions, k)} orcApi={orcApi} />{viewer}</>; }
  if (screen === "cond") return <Conditionnement ref0={ref0} ui={ui} me={me} onBack={() => setScreen("home")} />;
  if (screen === "report" && cur) return <Report ref0={ref0} session={cur} onHome={home} onBack={() => setScreen("check")} ui={ui} />;
  return <MontageHome pick0={pick0} onPicked={() => setPick0(false)} onDash={onDash} ref0={ref0} sessions={sessions} modelId={modelId} setModelId={setModelId} onStart={start} onOpen={open} onDelete={del} canDelete={canFix} ui={ui} me={me} onCond={() => setScreen("cond")}
    flowMap={(orc && orc.machineFlow) || {}} onFlow={(s, next) => orcApi.put("machineFlow", String(s.id), flowDoc(((orc && orc.machineFlow) || {})[String(s.id)], next))} />;
}
