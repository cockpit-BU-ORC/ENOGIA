// v394 (maquette v393-rai-photos.html : « Oui, le RAI ») : Rapport d'acceptation interne d'une machine, dans son passeport.
// v519 (maquette v519-rai-etat-des-lieux.html, « La RAI d'abord » ; demandé : « le défilement dans la RAI est pénible, le remplissage pas
// motivant ; des photos à côté des S/N ; l'inspection visuelle liée à des photos comme un état des lieux d'appartement ; les tableaux de
// documentation et de dossier qualité ne sont pas motivants ; taguer des personnes dans le plan d'action ; validation entre la Perf.
// industrielle et le chef d'atelier ») : la RAI se parcourt pièce par pièce, sans tableau.
//   · Identification : une carte par composant — photo de la plaque, S/N (repris du passeport), OK / NOK / S.O., « Livré ? » (row.liv)
//   · Inspection visuelle : point attendu / photo du constat, Conforme / À reprendre / S.O. ; « À reprendre » propose une action
//   · Documentation et dossier qualité : une pile de documents (reçu, manquant, S.O., lien), « Relancer » crée une action pour le service
//   · Photos du projet (PhotosView), plan d'action (@personne + échéance → Demandes et cloche), validation à deux
// Données inchangées : planning/machines.rai[PJ] (rows, actions, signs) ; photos d'un point : photos[PJ] avec ref = id du point.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { T, btn, CAT_PALETTE } from "../theme";
import { MoreMenu } from "./MoreMenu"; // v768 : actions rares (tournée photo, import, PDF)
import { Pill, notify, NavIcon } from "./SharedUI";
import { ActionDock, DockLink } from "./ActionDock"; // v812 : signer en grand, en bas
import { askConfirm } from "../confirm";
import { useMentions } from "../mentionContext";
import { LeadChip, ChipUnit } from "./leadChips";
import { newPhotoId, shrinkImage, safeImgUrl } from "../photos";
import { nameHints, addHints, copyAdds, addMod, setMod, delMod, GEN_REF } from "../rai"; // v858
import { pjBase } from "../penalties"; // v858 : machines du même projet
import { raiSections, setCompLabel, newCompId, RAI_SIGNERS, RAI_POLES, raiVerdict, compSn, oldSns, snToRai, setRow, addAction, setAction, delAction, sign, raiHtml } from "../rai";
import { setReal } from "../passport";
import { raiNamesOf } from "../passportConfigs"; // v694
import { checkOn, validated, savedAt } from "../validateFx"; // v524
import { poleName } from "../raiPoles"; // v573
import { myMail } from "../myMail"; // v568
import { lazyPage } from "../chunkReload";
import { readRaiSheets, readRaiXlsx, applyRaiImport, refOfFile, samePj } from "../raiImport"; // v663
import { placeBySn, placeByName, searchPoints } from "../photoPlace"; // v672
import { RAI_TILES, raiTileStats, raiTodo } from "../raiTiles"; // v684
import { isSuperAdmin } from "../roles"; // v769
import { machineCodeOf } from "../machineCodeOf"; // v768
// v625 : lecture du S/N à la caméra (code-barres / QR en direct, sinon texte de la plaque par OCR local), comme dans Production ORC
const SerialScan = lazyPage(() => import("../prodOrcSerial"));
// v767 : photos en direct (caméra ouverte, point par point), chargées à l'ouverture
const RaiLiveCam = lazyPage(() => import("./RaiLiveCam"));
const RaiEditor = lazyPage(() => import("./RaiEditor").then(m => ({ default: m.RaiEditor }))); // v769 : « Modifier la RAI »
// v725 (Encre, point B) : outil de la RAI = bouton discret, le choisi sur fond doux
const tool = on => ({ ...btn("ghost", "sm"), ...(on ? { background: T.surfaceAlt, color: T.ink900, fontWeight: 600 } : {}) });

const today = () => new Date().toISOString().slice(0, 10);
const inDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
// v768 : une date en mots (« 4 déc. », l'année seulement si ce n'est pas celle-ci)
const fd = iso => { if (!iso) return ""; const d = new Date(String(iso).slice(0, 10) + "T12:00:00"); if (isNaN(d)) return "";
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", ...(d.getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}) }); };
const famC = i => CAT_PALETTE[(i < 0 ? 0 : i) % CAT_PALETTE.length]; // couleur d'une famille (Skid, Bypass…), dans l'ordre de la RAI
const calm = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
const daysTo = iso => Math.round((new Date(String(iso).slice(0, 10) + "T12:00:00") - new Date(today() + "T12:00:00")) / 864e5);
const LIV_GROUPS = ["Électricité", "Auxiliaires"]; // composants qui peuvent partir à part : « Livré avec la machine ? »
// v573 (revue) : anciens noms (RPI, SCCM…) lus sous leur nom actuel ; repli « OP » (SCCM n'existe plus depuis la v540)
const poleOf = svc => { const L = String(svc || "").split("/").map(s => poleName(s.trim()).toUpperCase()); return RAI_POLES.find(p => L.includes(p.toUpperCase())) || (L.includes("PRODUCTION") ? "PROD" : "OP"); };
const isUrl = s => /^https?:\/\//i.test(String(s || "").trim());

// champ qui s'enregistre en sortant (Entrée), Échap annule
function Blur({ value, onSave, label, placeholder, big, style }) {
  const [v, setV] = useState(value || ""), [last, setLast] = useState(value || "");
  if ((value || "") !== last) { setLast(value || ""); setV(value || ""); }
  return <input className={"rai2-in" + (big ? " rai2-in-big" : "")} value={v} placeholder={placeholder} aria-label={label} onChange={e => setV(e.target.value)} onBlur={e => { if (v.trim() !== (value || "").trim()) { onSave(v.trim()); savedAt(e.currentTarget); } }}
    onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); else if (e.key === "Escape") { setV(value || ""); e.currentTarget.blur(); } }} style={style} />;
}
// trois choix d'un point (OK / NOK / S.O.), avec leurs mots selon la pièce
function Tri({ value, onPick, label, words }) {
  return <span className="rai2-tri" role="radiogroup" aria-label={label}>{[["OK", words[0]], ["NOK", words[1]], ["SO", words[2]]].map(([k, l]) =>
    <button key={k} type="button" role="radio" aria-checked={value === k} data-k={k} onClick={e => { if (k === "OK" && value !== k) checkOn(e.currentTarget); onPick(value === k ? "" : k); }}>{l}</button>)}</span>;
}
// anneau d'avancement d'une pièce

export function RaiView({ r, meta, doc, P, R, saveRai, savePass, canEdit, who, photos, api, room0, inline, live, onAlbum }) { // v843 : onAlbum = ouvrir l'album photo du passeport
  // v694 : désignation d'un composant reprise de la configuration machine (monté, sinon prévu) ou d'Achats, tant qu'on ne l'écrit pas
  const names = useMemo(() => { try { return raiNamesOf(doc, r.pj, r.gamme, live); } catch (e) { return {}; } }, [doc, r.pj, r.gamme, live]);
  const roomKey = "enogia_rai_room_" + r.pj; // v858 : la page de la RAI revient après un rechargement (appareil photo du téléphone)
  const [room, setRoom0] = useState(() => { if (room0) return room0; try { const o = JSON.parse(sessionStorage.getItem(roomKey) || "null"); if (o && Date.now() - o.t < 30 * 60e3) return o.r; } catch (e) { /* rien */ } return "sn:Skid"; });
  const setRoom = k => { setRoom0(k); try { sessionStorage.setItem(roomKey, JSON.stringify({ r: k, t: Date.now() })); } catch (e) { /* rien */ } };
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState("");
  const lastG = useRef({}), [ready, setReady] = useState(false), [burst, setBurst] = useState({}), prevDone = useRef(null); // v684 : tuiles
  useEffect(() => { const q = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true))); return () => cancelAnimationFrame(q); }, []);
  const pics = {}; (photos || []).forEach(p => { if (p.ref) pics[p.ref] = (pics[p.ref] || 0) + 1; }); // v769 : photos par point
  const doneKey = RAI_TILES.map(t => (raiTileStats(R, r.gamme, pics).by[t.id].full ? 1 : 0)).join("");
  useEffect(() => { const P0 = prevDone.current; prevDone.current = doneKey; if (P0 == null || calm()) return undefined; const on = {}; RAI_TILES.forEach((t, i) => { if (P0[i] === "0" && doneKey[i] === "1") on[t.id] = true; });
    if (!Object.keys(on).length) return undefined; setBurst(on); const q = setTimeout(() => setBurst({}), 700); return () => clearTimeout(q); }, [doneKey]);
  const fileRef = useRef(null), target = useRef(null), xlRef = useRef(null), dirRef = useRef(null), [imp, setImp] = useState(null); // v663 : import d'un RAI Excel
  const SECS = raiSections(r.gamme, R), SEC = id => SECS.find(s => s.id === id), [scan, setScan] = useState(null); // v625 : S/N doublés selon la gamme
  const v = raiVerdict(R, r.gamme), rows = (R && R.rows) || {}, acts = (R && R.actions) || [];
  const info = { ref: (R && R.ref) || r.pj + "-741-RA001-A", date: (R && R.created) || "", pj: r.pj, client: meta.nomProjet && meta.nomProjet !== "—" ? meta.nomProjet : "", gamme: r.gamme || "",
    code: doc ? machineCodeOf(doc, r.pj, r.gamme).code : "", // v768 : code machine de la fiche de lancement de fab
    config: (R && R.config) || "", sn: meta.numSerie || "", software: (((P || {}).real || {}).software || {}).v || "", chef: meta.chefProjet || "" };
  const put = next => saveRai({ ...next, created: (R && R.created) || today(), gamme: r.gamme || "" }); // v625 : gamme gardée (verdict hors de la RAI)
  const tone = v.k === "ok" ? "ok" : v.k === "reserve" ? "warn" : "bad";
  const pdf = () => { const w = window.open("", "_blank"); if (!w) { setMsg("Le navigateur a bloqué la fenêtre : autorisez les fenêtres pour ce site"); return; } w.document.open(); w.document.write(raiHtml({ R: R || {}, pass: P || {}, names, info: { ...info, base: window.location.origin + (process.env.PUBLIC_URL || "") + "/" }, photos: photos || [] })); w.document.close(); };
  // v843 : le S/N reste dans la RAI ; un ancien S/N écrit par la RAI dans le passeport (source « RAI ») en est retiré
  const writeSn = (x, val) => { put(setRow(R, x.id, { sn: val }, who)); const old = x.el && ((P && P.real) || {})[x.el]; if (canEdit && old && old.src === "RAI") savePass(setReal(doc, r.pj, x.el, "", "fab", "RAI", who)); };
  // photos d'un point (plaque d'un composant, constat d'une inspection)
  const shotsOf = id => (photos || []).filter(p => p.ref === id);
  // v858 (demandé : « rajouter la possibilité de rajouter des photos ») : photos déjà prises, depuis la galerie du téléphone ou un fichier
  const galRef = useRef(null), fromGallery = (x, shot) => { if (!api || !api.uploadPhoto) { notify("Les photos s'ajoutent depuis le passeport de la machine", "info"); return; } target.current = { ref: x.id, shot }; if (galRef.current) galRef.current.click(); };
  const takePhoto = (x, shot) => { if (!api || !api.uploadPhoto) { notify("Les photos s'ajoutent depuis le passeport de la machine", "info"); return; } target.current = { ref: x.id, shot }; if (fileRef.current) fileRef.current.click(); };
  // v767 : photos en direct — les points à photographier (plaques puis constats), dans l'ordre de la RAI
  const [cam, setCam] = useState(null), [edModel, setEdModel] = useState(false); // v769 : éditeur du modèle
  const camPoints = () => SECS.filter(sc => sc.id === "comps" || sc.id === "visu").flatMap(sc => sc.groups.flatMap(([g, L]) => L.filter(x => !((R && R.compOff) || []).includes(x.id))
    .map(x => ({ id: x.id, group: (sc.id === "comps" ? "Identification" : "Inspection visuelle") + (g ? " · " + g : ""), shot: (sc.id === "comps" ? "Plaque · " : "") + x.label, n: shotsOf(x.id).length }))));
  const openCam = () => { if (!api || !api.uploadPhoto) { notify("Les photos s'ajoutent depuis le passeport de la machine", "info"); return; }
    const L = camPoints(), [k0, g0] = String(room).split(":"), inRoom = L.filter(x => (k0 === "sn" || k0 === "visu") && x.group.endsWith(" · " + g0) && x.group.startsWith(k0 === "sn" ? "Identification" : "Inspection"));
    const first = inRoom.find(x => !x.n) || inRoom[0] || L.find(x => !x.n) || L[0]; setCam({ points: L, start: first && first.id }); };
  // v768 (« je clique sur la tuile évapo et je prends la photo ») : la photo d'un élément ouvre la caméra sur lui seul ; sans caméra, le fichier
  const openOne = (x, shot, group) => { if (!api || !api.uploadPhoto) { notify("Les photos s'ajoutent depuis le passeport de la machine", "info"); return; }
    if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) { takePhoto(x, shot); return; }
    setCam({ points: [{ id: x.id, group, shot, n: shotsOf(x.id).length }], start: x.id }); };
  const camShot = async (x, blob) => { try { const full = await shrinkImage(blob, 1600, 0.82), thumb = await shrinkImage(blob, 360, 0.7);
    return !!(await api.uploadPhoto(r.pj, full, thumb, { id: newPhotoId(), step: "rai", shot: x.shot, note: "Prise en direct", ref: x.id })); } catch (e) { return false; } };
  const onFile = async e => {
    const files = [...(e.target.files || [])]; e.target.value = ""; const tg = target.current; if (!files.length || !tg) return;
    setBusy(tg.ref); setMsg("");
    for (const f of files) {
      try { const full = await shrinkImage(f, 1600, 0.82), thumb = await shrinkImage(f, 360, 0.7);
        const ok = await api.uploadPhoto(r.pj, full, thumb, { id: newPhotoId(), step: "rai", shot: tg.shot, note: "", ref: tg.ref });
        if (!ok) { setMsg("La photo n'a pas été enregistrée"); break; }
      } catch (x) { setMsg("Photo impossible : " + (x && x.message)); break; }
    }
    setBusy("");
  };
  // v663 : import d'un fichier RAI Excel — lu, montré dans la page (pas de fenêtre par-dessus le passeport), puis écrit sur « Importer »
  // v664 (« autre exemple » : le RAI Excel et son dossier 740-Photos) : on choisit le fichier Excel et / ou les photos, ensemble ou l'un après
  // l'autre ; une photo du dossier se rattache à un point de la RAI dans l'aperçu (sinon elle va dans les photos de la RAI)
  // v672 : chaque photo se pré-place d'après le S/N écrit dans son nom, sinon le composant cité dans son nom (« pompe cycle.jpg »)
  const points = SECS.filter(s => s.groups).flatMap(s => s.groups.flatMap(([g, L]) => L.map(x => ({ id: x.id, label: x.label, group: g || s.title || "" }))));
  const knownSn = base => { const m = {}; SEC("comps").groups.forEach(([, L]) => L.forEach(x => { const v = compSn(R, P, x).v; if (v) m[x.id] = v; }));
    ((base && base.items) || []).forEach(it => { if (it.sec === "comps" && it.patch && it.patch.sn && !m[it.id]) m[it.id] = it.patch.sn; }); return Object.entries(m).map(([id, sn]) => ({ id, sn })); };
  const placeOf = (name, known) => { const parts = String(name).replace(/\.[a-z0-9]+$/i, "").split(/[\s_()]+/), bySn = placeBySn([name, ...parts], known);
    if (bySn) return { ref: bySn.id, how: "sn", sn: bySn.sn }; const byN = placeByName(name, points); return byN ? { ref: byN.id, how: "nom" } : { ref: "" }; };
  const extraOf = (files, known = []) => files.filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|heic|webp)$/i.test(f.name)).sort((a, b) => a.name.localeCompare(b.name))
    .map(f => ({ key: f.name + ":" + f.size + ":" + f.lastModified, file: f, url: URL.createObjectURL(f), ...placeOf(f.name, known) }));
  // v672 : lecture des plaques (code-barres, sinon OCR local) des photos pas encore placées ; le S/N lu range la photo chez son composant
  const stopOcr = useRef(false), [ocr, setOcr] = useState(null);
  const readPlates = async () => {
    if (!imp) return; const todo = imp.extra.filter(p => !p.ref && p.read == null), known = knownSn(imp); if (!todo.length) return;
    stopOcr.current = false; setOcr({ i: 0, n: todo.length, hit: 0 }); let hit = 0;
    try { const { readSnFromFile } = await import("../prodOrcSerial");
      for (let i = 0; i < todo.length && !stopOcr.current; i++) { setOcr({ i: i + 1, n: todo.length, hit });
        let c = []; try { c = await readSnFromFile(todo[i].file, known.map(k => k.sn)); } catch (e) { c = []; }
        const m = placeBySn(c, known); if (m) hit++;
        setImp(o => o && { ...o, extra: o.extra.map(p => (p.key === todo[i].key ? { ...p, read: c[0] || "", ...(m && !p.ref ? { ref: m.id, how: "sn", sn: m.sn } : {}) } : p)) }); }
    } catch (e) { setMsg("Lecture des plaques impossible : " + (e && e.message)); }
    setOcr(null); notify(hit ? hit + " photo" + (hit > 1 ? "s" : "") + " rangée" + (hit > 1 ? "s" : "") + " d'après le S/N de la plaque" : "Aucun S/N connu reconnu sur les photos : cherchez le composant sous chaque photo", hit ? "ok" : "info");
  };
  const EMPTY_IMP = { items: [], actions: [], unmatched: [], photos: [], info: {}, media: [], name: "", over: false, force: false, extra: [] };
  const addFiles = async list => {
    const files = [...(list || [])]; if (!files.length) return;
    const xl = files.find(f => /\.xlsx$/i.test(f.name)), pics0 = files.filter(f => f !== xl);
    setBusy("xl"); setMsg("");
    try {
      let res = null;
      if (xl) { const { loadExcel } = await import("../exportExcel"); const x = await readRaiXlsx(xl, loadExcel); res = { ...readRaiSheets(x.sheets, r.gamme, x.images), media: x.media, name: xl.name };
        if (!res.items.length && !res.actions.length) { setMsg("Ce fichier ne ressemble pas au modèle de RAI (feuilles N° de série, Documentation, Inspection visuelle…)"); res = null; } }
      const pics = extraOf(pics0, knownSn(res || imp));
      if (res || pics.length) setImp(o => { const base = res ? { ...EMPTY_IMP, ...res } : o || { ...EMPTY_IMP }, have = new Set((o ? o.extra : []).map(p => p.key));
        return { ...base, over: o ? o.over : false, force: o ? o.force : false, extra: [...(o ? o.extra : []), ...pics.filter(p => !have.has(p.key))] }; });
    } catch (x) { setMsg("Lecture impossible : " + (x && x.message)); }
    setBusy("");
  };
  const onXl = e => { const L = [...(e.target.files || [])]; e.target.value = ""; addFiles(L); };
  const closeImp = () => { setImp(o => { if (o) o.extra.forEach(p => URL.revokeObjectURL(p.url)); return null; }); };
  const doImport = async () => {
    if (api && api.uploadPhoto && api.photoReady && (imp.photos.length || imp.extra.length)) { const ok = await api.photoReady();
      if (ok !== true) { setMsg(ok === "reload" ? "Le site a été mis à jour pendant que la page était ouverte : rechargez la page (F5), puis refaites l'import. Rien n'a été écrit" : "L'envoi des photos est indisponible : réessayez. Rien n'a été écrit"); return; } }
    const prev = R || {}, res = applyRaiImport(prev, imp, { by: who, overwrite: imp.over, ref: refOfFile(imp.name) });
    setBusy("xl"); if (res.fields || res.actions || res.next.config !== prev.config || res.next.ref !== prev.ref) await put(res.next);
    let nPh = 0, nBad = 0;
    const up = async (b, meta) => { try { const full = await shrinkImage(b, 1600, 0.82), thumb = await shrinkImage(b, 360, 0.7);
      if (await api.uploadPhoto(r.pj, full, thumb, { id: newPhotoId(), step: "rai", ...meta })) nPh++; else nBad++; } catch (x) { nBad++; } };
    const label = id => ((SECS.flatMap(s => s.groups.flatMap(([, L]) => L)).find(x => x.id === id)) || {}).label || "";
    if (api && api.uploadPhoto) {
      const all = [...imp.photos.map(p => ({ k: "a", p })), ...imp.extra.map(p => ({ k: "x", p }))];
      for (let i = 0; i < all.length; i++) { const { k, p } = all[i]; setMsg("Envoi des photos : " + (i + 1) + " / " + all.length);
        if (k === "a") { const m = imp.media[p.idx]; if (m) await up(new Blob([m.buffer], { type: "image/" + (m.ext === "jpg" ? "jpeg" : m.ext) }), { shot: p.shot, note: "Importée de " + imp.name, ref: p.ref }); }
        else await up(p.file, { shot: p.ref ? (p.ref.startsWith("c-") ? "Plaque · " : "") + label(p.ref) : "RAI · photo importée", note: "Importée de " + p.file.name, ref: p.ref || "" }); }
      setMsg(nBad ? nBad + " photo" + (nBad > 1 ? "s" : "") + " non envoyée" + (nBad > 1 ? "s" : "") + " (illisible ou refusée)" : "");
    }
    setBusy(""); closeImp();
    notify("RAI importée : " + res.fields + " valeur" + (res.fields > 1 ? "s" : "") + ", " + res.actions + " action" + (res.actions > 1 ? "s" : "") + (nPh ? ", " + nPh + " photo" + (nPh > 1 ? "s" : "") : "") + (nPh ? " (les photos restent après « Annuler »)" : ""), "ok", { label: "Annuler", onClick: () => saveRai(prev) });
  };
  // les pièces : identification et inspection par groupe, puis les dossiers, les photos, le plan d'action, la validation
  const grp = (sid, g) => (SEC(sid).groups.find(x => x[0] === g) || ["", []])[1];
  // v768 : un S.O. sort du total (n) et des faits (d) ; so = combien
  const cnt = L => { const so = L.filter(x => rows[x.id] && rows[x.id].ok === "SO").length;
    return { d: L.filter(x => rows[x.id] && rows[x.id].ok && rows[x.id].ok !== "SO" && !(x.photos > 0 && (pics[x.id] || 0) < x.photos)).length, n: L.length - so, so, bad: L.filter(x => rows[x.id] && rows[x.id].ok === "NOK").length }; };
  const ROOMS = [
    ...SEC("comps").groups.map(([g, L]) => ({ id: "sn:" + g, h: "Identification (S/N)", l: g, ...cnt(L) })),
    ...SEC("visu").groups.map(([g, L]) => ({ id: "visu:" + g, h: "Inspection visuelle", l: g, ...cnt(L) })),
    { id: "docs", h: "Dossiers", l: "Documentation", ...cnt(grp("docs", "")) },
    { id: "qual", h: "Dossiers", l: "Dossier qualité", ...cnt(grp("qual", "")) },
    { id: "actions", h: "Tout au long du projet", l: "Plan d'action", d: acts.filter(a => a.done).length, n: acts.length, bad: v.blocking, note: v.openActs ? v.openActs + " ouverte" + (v.openActs > 1 ? "s" : "") + (v.blocking ? " · " + v.blocking + " bloquante" + (v.blocking > 1 ? "s" : "") : "") : acts.length ? "toutes faites" : "aucune" },
    { id: "valid", h: "Départ", l: "Validation", d: v.signed, n: v.signers },
    { id: "info", h: "Départ", l: "Informations", d: 0, n: 0, note: "repris du planning" },
    { id: "mods", h: "Machine", l: "Modifications", d: 0, n: 0 }, { id: "gen", h: "Machine", l: "Photos d'ensemble", d: 0, n: 0 }, // v858
  ];
  const cur = ROOMS.find(x => x.id === room) || ROOMS[0];
  const [kind, g] = cur.id.split(":");
  const vars = { "--r-ink": T.ink900, "--r-ink7": T.ink700, "--r-ink5": T.ink500, "--r-card": T.card, "--r-surf": T.surface, "--r-alt": T.surfaceAlt, "--r-line": T.line, "--r-shadow": T.shadowCard,
    "--r-ok": T.emerald600, "--r-okbg": T.emerald100, "--r-bad": T.red600, "--r-badbg": T.red100, "--r-warn": T.amber600, "--r-warnbg": T.amber100, "--r-on": T.onFill, "--r-acc": T.accentInk, "--r-field": T.fieldLine,
    // v684 : jetons des tuiles (classes lt-* de la fiche de lancement de fab), aussi hors du passeport (fenêtre de la RAI)
    "--pp-ink": T.ink900, "--pp-ink7": T.ink700, "--pp-ink5": T.ink500, "--pp-line": T.line, "--pp-card": T.card, "--pp-surf": T.surface, "--pp-acc": T.accentInk, "--pp-ok": T.emerald600, "--pp-okbg": T.emerald100,
    "--pp-bad": T.red600, "--pp-warn": T.amber600, "--pp-warnbg": T.amber100, "--pp-on": T.onFill, "--pp-shadow": T.shadowCard, "--pp-fd": T.fontDisplay, "--pp-navy": T.navy900 };
  // v672 : composants ajoutés / retirés dans la RAI de ce PJ (R.compAdd, R.compOff), avec « Annuler »
  const allIn = sec => raiSections(r.gamme).find(s => s.id === sec).groups.flatMap(([gg, L]) => L.map(x => ({ ...x, group: gg }))).concat(((R && R.compAdd) || []).filter(a => (a.sec || "comps") === sec));
  const offIn = (gg, sec = "comps") => ((R && R.compOff) || []).map(id => allIn(sec).find(x => x.id === id)).filter(x => x && x.group === gg);
  const addComp = (gg, label, sec = "comps") => { const id = newCompId(R, sec); put({ ...(R || {}), compAdd: [...((R && R.compAdd) || []), { id, label, group: gg, ...(sec !== "comps" ? { sec } : {}) }] }); notify(label + " ajouté à la RAI", "ok", { label: "Annuler", onClick: () => saveRai(R || {}) }); };
  // v858 : propositions tirées des autres RAI (désignations, points ajoutés ailleurs)
  const raiAll = (doc && doc.rai) || {}, hintsAdd = (sec, gg) => addHints(raiAll, sec, gg, grp(sec, gg).map(x => x.label).concat(offIn(gg, sec).map(x => x.label)), r.pj);
  // v858 (demandé : « copier les ajouts de PJ461-2 de la RAI dans les autres PJ461 ») : vers les machines du même projet
  const sibs = [...new Set([...Object.keys((doc && doc.pass) || {}), ...Object.keys(raiAll)])].filter(p => p !== r.pj && pjBase(p) === pjBase(r.pj) && p.includes("-") === r.pj.includes("-")).sort((a, b) => a.localeCompare(b, "fr", { numeric: true }));
  const hasAdds = !!(R && (((R.compAdd || []).length) || ((R.compOff || []).length) || Object.keys(R.labels || {}).length));
  const copyToSibs = async () => {
    const plan = sibs.map(p => ({ p, prev: raiAll[p] || null, ...copyAdds(R, raiAll[p] || {}) })).filter(o => o.n.add || o.n.off || o.n.ren);
    if (!plan.length) { notify("Les machines " + sibs.join(", ") + " ont déjà ces ajouts", "info"); return; }
    const words = n => [n.add && n.add + " ajout" + (n.add > 1 ? "s" : ""), n.off && n.off + " retrait" + (n.off > 1 ? "s" : ""), n.ren && n.ren + " nom" + (n.ren > 1 ? "s" : "")].filter(Boolean).join(", ");
    if (!(await askConfirm({ title: "Copier les ajouts de la RAI de " + r.pj + " ?", message: plan.map(o => o.p + " : " + words(o.n)).join(" ; ") + ". Ce qui est déjà ajouté ou renommé sur ces machines reste tel quel", confirmLabel: "Copier" }))) return;
    for (const o of plan) await api.saveRai(o.p, { ...o.next, created: o.next.created || today() });
    notify("Ajouts copiés vers " + plan.map(o => o.p).join(", "), "ok", { label: "Annuler", onClick: () => plan.forEach(o => api.saveRai(o.p, o.prev || {})) }); };
  const dropComp = x => { const prev = R || {}; put({ ...prev, compOff: [...(prev.compOff || []).filter(id => id !== x.id), x.id] }); notify(x.label + " retiré de la RAI", "ok", { label: "Annuler", onClick: () => saveRai(prev) }); };
  const backComp = x => put({ ...(R || {}), compOff: ((R && R.compOff) || []).filter(id => id !== x.id) });
  // v844 : S/N de la RAI d'avant la V843 restés dans la valeur montée du passeport → remis dans la RAI (admins, avec « Annuler »)
  const compItems = SEC("comps").groups.flatMap(([, L]) => L), olds = oldSns(R, P, compItems), canTidy = canEdit && isSuperAdmin() && olds.length > 0;
  const tidySn = () => { const prevR = R || {}, prevP = P || {}, res = snToRai(R, P, compItems, who);
    const P2 = res.els.reduce((p, el) => setReal({ ...doc, pass: { ...((doc && doc.pass) || {}), [r.pj]: p } }, r.pj, el, "", "fab", "RAI", who), prevP);
    put(res.R); savePass(P2);
    notify(res.els.length + " S/N rangé" + (res.els.length > 1 ? "s" : "") + " dans la RAI", "ok", { label: "Annuler", onClick: () => { saveRai(prevR); savePass(prevP); } }); };
  let cards = null;
  const byName = L => [...L].sort((a, b) => String(a.label).localeCompare(String(b.label), "fr", { numeric: true, sensitivity: "base" })); // v843 : rangées par nom
  if (kind === "sn") cards = <>{canTidy && <p className="rai2-sub" role="status" style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "baseline", margin: "0 0 10px" }}>
      {olds.length} S/N saisi{olds.length > 1 ? "s" : ""} dans l'ancienne RAI {olds.length > 1 ? "sont" : "est"} encore rangé{olds.length > 1 ? "s" : ""} comme composant monté dans le passeport
      <button type="button" className="rai2-link" onClick={tidySn}>Ranger les S/N</button></p>}<div className="rai2-grid">{byName(grp("comps", g)).map(x => { const row = rows[x.id] || {}, sn = compSn(R, P, x), ph = shotsOf(x.id), liv = LIV_GROUPS.includes(g);
    return <article key={x.id} className="rai2-cd" data-k={row.ok || undefined}>
      <PhotoTile list={ph} busy={busy === x.id} onGal={canEdit ? () => fromGallery(x, "Plaque · " + x.label) : null} onAdd={() => openOne(x, "Plaque · " + x.label, "Identification · " + g)} label={"Photo de la plaque : " + x.label} empty="photo de la plaque" />
      <div className="rai2-body"><span className="rai2-cdh"><h4>{canEdit ? <Blur value={x.label} onSave={val => put(setCompLabel(R, x.id, val, x.label0 || x.label))} label={"Nom du composant : " + x.label} placeholder={x.label0 || "Nom du composant"} style={{ border: "none", background: "transparent", padding: 0, minHeight: 28, font: "inherit", fontWeight: 600, width: "100%" }} /> : x.label}</h4>{canEdit && <button type="button" className="rai2-link" onClick={() => dropComp(x)} aria-label={"Retirer " + x.label + " de la RAI"}>Retirer</button>}</span>
        {(() => { const ne = x.el || x.nameEl, au = !row.nm && ne ? names[ne] : null; return <label className="rai2-fl"><span>Désignation (marque, modèle){au ? <em style={{ fontStyle: "normal", color: T.ink500, fontWeight: 400 }}> · repris : {au.src}</em> : null}</span><Blur value={row.nm || (au ? au.v : "")} onSave={val => put(setRow(R, x.id, { nm: val }, who))} label={"Désignation : " + x.label} placeholder={ne ? "à renseigner dans la configuration machine" : "ex. Grundfos CR 10-6"} />
          {canEdit && !row.nm && !au && (() => { const H = nameHints(raiAll, x, r.pj, r.gamme); return H.length ? <span className="rai2-hints"><small>Déjà vu :</small>{H.map(h => <button key={h.v} type="button" className="rai2-hint" onClick={() => put(setRow(R, x.id, { nm: h.v }, who))} title={"Écrit dans " + h.n + " autre" + (h.n > 1 ? "s" : "") + " RAI"}>{h.v}</button>)}</span> : null; })()}</label>; })()}
        <span className="rai2-fl"><span>N° de série (S/N)</span></span>
        <span style={{ display: "flex", gap: 6, alignItems: "center" }}><Blur big value={sn.v} onSave={val => writeSn(x, val)} label={"N° de série : " + x.label} placeholder="S/N à relever" style={{ flex: 1, minWidth: 0 }} />
          {canEdit && <button type="button" className="rai2-cam" onClick={() => setScan(x)} aria-label={"Lire le S/N de " + x.label + " à la caméra"} title="Lire le S/N à la caméra (code-barres ou texte de la plaque)" style={{ flexShrink: 0, minWidth: 44, minHeight: 44, borderRadius: 12, border: "1px solid " + T.line, background: T.card, color: T.ink900, cursor: "pointer", display: "grid", placeItems: "center" }}><NavIcon name="image" size={18} /></button>}</span>
        <small>{sn.from === "passport" ? "passeport" + (sn.src ? " · " + sn.src : "") : sn.v ? "saisi dans la RAI" : x.svc + " · vérifié par " + x.verif}</small>
        {liv && <span className="rai2-yn" role="radiogroup" aria-label={"Livré avec la machine : " + x.label}><b>Livré avec la machine ?</b>
          {[["oui", "Oui"], ["non", "Non"]].map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={row.liv === k} onClick={() => put(setRow(R, x.id, { liv: row.liv === k ? "" : k, ...(k === "non" && !row.ok ? { ok: "SO" } : {}) }, who))}>{l}</button>)}</span>}
        <Tri value={row.ok} onPick={k => put(setRow(R, x.id, { ok: k }, who))} label={"Validation : " + x.label} words={["✓ OK", "✕ NOK", "S.O."]} />
        {x.photos > 1 && row.ok !== "SO" && <small style={{ color: ph.length < x.photos ? T.amber600 : T.ink500 }}>{ph.length < x.photos ? ph.length + " / " + x.photos + " photos : encore " + (x.photos - ph.length) + " à prendre" : x.photos + " photos prises"}</small>}
        {row.ok === "NOK" && <NokBox x={x} row={row} R={R} put={put} who={who} />}
      </div></article>; })}
    {canEdit && <AddComp group={g} onAdd={addComp} off={offIn(g)} onBack={backComp} hints={hintsAdd("comps", g)} />}</div></>;
  if (kind === "visu") cards = <div className="rai2-grid rai2-grid-wide">{grp("visu", g).map(x => { const row = rows[x.id] || {}, ph = shotsOf(x.id), [what, how] = String(x.label).split(" · ");
    return <article key={x.id} className="rai2-ic" data-k={row.ok || undefined}>
      <div className="rai2-ih"><h4>{canEdit ? <span className="rai2-cdh"><Blur value={x.label} onSave={val => put(setCompLabel(R, x.id, val, x.label0 || x.label))} label={"Nom de l'étape : " + x.label} placeholder={x.label0 || "Nom de l'étape"} style={{ border: "none", background: "transparent", padding: 0, minHeight: 28, font: "inherit", fontWeight: 600, width: "100%" }} />
        <button type="button" className="rai2-link" onClick={() => dropComp(x)} aria-label={"Retirer l'étape " + x.label + " de la RAI"}>Retirer</button></span> : what}<small>{canEdit ? "" : how || ""}{x.hint ? (canEdit ? "" : " · ") + x.hint : ""}</small></h4><Tri value={row.ok} onPick={k => put(setRow(R, x.id, { ok: k }, who))} label={"Constat : " + x.label} words={["Conforme", "À reprendre", "S.O."]} /></div>
      <figure className="rai2-one"><PhotoTile wide list={ph} busy={busy === x.id} onGal={canEdit ? () => fromGallery(x, x.label) : null} onAdd={() => openOne(x, x.label, "Inspection visuelle · " + g)} label={"Photo du constat : " + x.label} empty="Toucher pour photographier" />
        <figcaption>{row.ok === "SO" ? "S.O. · hors total" : ph.length ? "Constaté le " + fd(ph[ph.length - 1].at) + " · " + (ph[ph.length - 1].by || "") + (ph.length > 1 ? " · " + ph.length + " photos" : "") : row.at ? "Contrôlé le " + fd(row.at) + " · " + (row.by || "") : "À faire"} · {x.svc}, vérifié par {x.verif}</figcaption></figure>
      {row.ok === "NOK" && <NokBox x={x} row={row} R={R} put={put} who={who} />}
    </article>; })}
    {canEdit && <AddComp sec="visu" group={g} onAdd={addComp} off={offIn(g, "visu")} onBack={backComp} hints={hintsAdd("visu", g)} />}</div>;
  // v858 : modifications faites sur la machine (texte + photos) et photos d'ensemble
  if (kind === "mods") cards = <ModsRoom R={R} put={put} who={who} canEdit={canEdit} shotsOf={shotsOf} busy={busy} onCam={(m) => openOne({ id: m.id }, "Modification · " + String(m.t).slice(0, 60), "Modifications")} onGal={m => fromGallery({ id: m.id }, "Modification · " + String(m.t).slice(0, 60))} />;
  if (kind === "gen") { const L = shotsOf(GEN_REF);
    cards = <div className="rai2-gen"><div className="rai2-gen-act">{canEdit && <><button type="button" className="e-btn e-btn-pri" style={btn("pri")} onClick={() => openOne({ id: GEN_REF }, "Vue d'ensemble", "Photos d'ensemble")}><NavIcon name="image" size={16} />Prendre des photos</button>
      <button type="button" className="e-btn" style={btn("sec")} onClick={() => fromGallery({ id: GEN_REF }, "Vue d'ensemble")}>Depuis la galerie</button></>}{busy === GEN_REF && <span role="status" className="rai2-sub">Envoi…</span>}</div>
      <Strip list={L} empty="Aucune photo d'ensemble : faites le tour de la machine (faces, dessus, armoire ouverte…)" /></div>; }
  // v768 (maquette v768b) : documentation et dossier qualité en lignes, rangées par famille (« Élec · Schéma » → famille Élec) ;
  // « Relancer » seulement sur un document manquant ; un S.O. sort du total
  if (kind === "docs" || kind === "qual") { const L0 = grp(kind, ""), famOf = x => { const p = String(x.label).split(" · "); return p.length > 1 ? p[0] : "Autres"; }, fams = [...new Set(L0.map(famOf))];
    cards = <div className="rai2-dl">{fams.map((fm, fi) => { const LL = L0.filter(x => famOf(x) === fm), c = cnt(LL);
      return <section key={fm} className="rai2-dgrp" aria-label={fm}>
        <div className="rai2-band" style={{ "--fc": famC(fi) }}><h4>{fm}</h4><span className="rai2-bn num">{c.d} <small>sur {c.n}</small></span>{c.so ? <span className="rai2-bs">{c.so} S.O. hors total</span> : null}</div>
        {LL.map(x => { const row = rows[x.id] || {}, p = String(x.label).split(" · "), name = p.length > 1 ? p.slice(1).join(" · ") : p[0];
          return <div key={x.id} className="rai2-dr" data-k={row.ok || undefined}>
            <span className="rai2-drn"><b>{name}</b>{row.at ? <small>{fd(row.at)}</small> : null}</span>
            <Tri value={row.ok} onPick={k => put(setRow(R, x.id, { ok: k }, who))} label={"Document : " + x.label} words={["Reçu", "Manquant", "S.O."]} />
            {x.id === "d-photos" ? <span className="rai2-loc" style={{ fontSize: 13, color: T.ink700 }}>Sur le Cockpit · {(photos || []).length} photo{(photos || []).length > 1 ? "s" : ""}{onAlbum ? <> · <button type="button" className="rai2-link" onClick={onAlbum}>Ouvrir l'album</button></> : null}</span> :
            <span className="rai2-loc"><Blur value={row.loc} onSave={val => put(setRow(R, x.id, { loc: val }, who))} label={"Lien ou emplacement : " + x.label} placeholder="Lien ou dossier réseau" />
              {isUrl(row.loc) && <a href={String(row.loc).trim()} target="_blank" rel="noopener noreferrer" className="rai2-link">Ouvrir</a>}</span>}
            {row.ok === "NOK" ? <button type="button" className="rai2-link" onClick={() => { put(addAction(R, "Fournir : " + x.label, false, poleOf(x.svc), who)); notify("Action ajoutée au plan d'action pour " + poleOf(x.svc), "ok"); }}>Relancer {poleOf(x.svc)}</button> : <span />}
          </div>; })}
      </section>; })}</div>; }
  // v684 (maquette v683-rai-tuiles.html : « Oui go RAI ») : la RAI en tuiles, comme la fiche de lancement de fab — en-tête (contrôles faits,
  // verdict, signatures), six tuiles avec leur anneau, puis le détail de la tuile ouverte (pièces d'origine : cartes, plan d'action, signatures)
  const TS = raiTileStats(R, r.gamme, pics), selT = kind === "sn" ? "comps" : kind, tileOf = id => RAI_TILES.find(t => t.id === id);
  const openTile = id => setRoom(id === "comps" ? "sn:" + (lastG.current.sn || SEC("comps").groups[0][0]) : id === "visu" ? "visu:" + (lastG.current.visu || SEC("visu").groups[0][0]) : id);
  if (g && (kind === "sn" || kind === "visu")) lastG.current[kind] = g;
  const allOk = id => { const todo = raiTodo(R, r.gamme, id); if (!todo.length) return; const prev = R || {};
    put(todo.reduce((m, x) => setRow(m, x.id, { ok: "OK" }, who), prev));
    notify(todo.length + " contrôle" + (todo.length > 1 ? "s" : "") + " passé" + (todo.length > 1 ? "s" : "") + " à « " + tileOf(id).words + " »", "ok", { label: "Annuler", onClick: () => saveRai(prev) }); };
  const groupsOf = kind === "sn" ? SEC("comps").groups : kind === "visu" ? SEC("visu").groups : null;
  const tsel = tileOf(selT), st = tsel ? TS.by[selT] : null;
  return <div className={"rai2" + (inline ? " rai2-inline" : "")} style={vars}>
    {scan && createPortal(<div style={{ position: "fixed", inset: 0, zIndex: 1200 }}><React.Suspense fallback={null}><SerialScan comp={scan.label} hist={[]} onPhoto={api && api.uploadPhoto ? b => camShot({ id: scan.id, shot: "Plaque · " + scan.label }, b) : null} onClose={() => setScan(null)} onAccept={val => { writeSn(scan, val); setScan(null); notify("N° de série enregistré : " + val, "ok"); }} /></React.Suspense></div>, document.body)} {/* v625 : au-dessus de la fenêtre de la RAI */}
    {edModel && <React.Suspense fallback={null}><RaiEditor r={r} R={R} api={api} put={put} who={who} onClose={() => setEdModel(false)} /></React.Suspense>}
    {cam && <React.Suspense fallback={null}><RaiLiveCam pj={r.pj} points={cam.points} start={cam.start} onShot={camShot} onClose={() => setCam(null)} /></React.Suspense>}
    <input ref={fileRef} type="file" accept="image/*" capture="environment" multiple aria-label="Photo à envoyer" style={{ display: "none" }} onChange={onFile} />
    <input ref={galRef} type="file" accept="image/*" multiple aria-label="Photos à ajouter depuis la galerie" style={{ display: "none" }} onChange={onFile} />
    <input ref={xlRef} type="file" multiple accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,image/*" aria-label="Fichier RAI Excel et photos à importer" style={{ display: "none" }} onChange={onXl} />
    <input ref={dirRef} type="file" multiple webkitdirectory="" directory="" aria-label="Dossier de photos du RAI à importer" style={{ display: "none" }} onChange={onXl} />
    <div className="lt rai2-lt">
      <div className="lt-head">
        <div><span className="lt-big"><span className="num">{TS.done}</span><small> / {TS.tot} contrôles</small></span>
          <div className="lt-hsub rai2-hsub"><Pill tone={tone}>{v.label}</Pill><span><b>{v.signed} / {v.signers}</b> signatures{v.blocking ? <> · <b style={{ color: T.red600 }}>{v.blocking} action{v.blocking > 1 ? "s" : ""} bloquante{v.blocking > 1 ? "s" : ""}</b></> : ""}{v.nok ? " · " + v.nok + " NOK" : ""}</span></div></div>
        <div className="lt-act">{v.signed === v.signers ? <span className="lt-launched" style={v.k === "reserve" ? { color: T.amber600 } : v.k === "no" ? { color: T.red600 } : undefined}>{v.k === "ok" ? "Acceptée" : v.k === "reserve" ? "Acceptée avec réserves" : "Non acceptée"}</span>
          : (TS.done >= TS.tot ? <button type="button" className="e-btn e-btn-pri" style={{ ...btn("pri", "sm"), paddingRight: 4, gap: 8 }} onClick={() => setRoom("valid")}>Aller aux signatures<span aria-hidden="true" className="e-btn-ar"><NavIcon name="arrow" size={13} /></span></button>
            : <button type="button" className="e-btn e-btn-ghost" style={btn("ghost", "sm")} onClick={() => setRoom("valid")}>Aller aux signatures</button>)}
          <small>{v.blocking ? "Une action bloquante empêche l'acceptation pour départ" : "La RAI se signe à deux : Perf. industrielle et chef d'atelier"}</small></div>
      </div>
      {/* v725 (Encre, point B) : outils en mots avec leur icône, le choisi sur fond doux */}
      <div className="rai2-tools e-tb"><span className="rai2-ref">{info.ref}</span><span style={{ flex: 1 }} />
        {onAlbum && <button type="button" onClick={onAlbum} className="e-btn e-btn-ghost" style={tool(false)}><NavIcon name="image" size={14} />Album photo · {(photos || []).length}</button>}{/* v843 : l'album est une page du passeport, hors de la RAI */}
        <button type="button" onClick={() => setRoom("gen")} aria-pressed={kind === "gen"} className="e-btn e-btn-ghost" style={tool(kind === "gen")}><NavIcon name="image" size={14} />Photos d'ensemble · {shotsOf(GEN_REF).length}</button>
        <button type="button" onClick={() => setRoom("mods")} aria-pressed={kind === "mods"} className="e-btn e-btn-ghost" style={tool(kind === "mods")}><NavIcon name="edit" size={14} />Modifications · {((R && R.mods) || []).length}</button>
        <button type="button" onClick={() => setRoom("info")} aria-pressed={kind === "info"} className="e-btn e-btn-ghost" style={tool(kind === "info")}><NavIcon name="list" size={14} />Informations de la machine</button>
        <MoreMenu label="Autres actions de la RAI" items={[
          canEdit && api && api.uploadPhoto && { label: "Tournée photo : tous les points sans photo", hint: "La caméra reste ouverte : chaque photo se range sur le point affiché, puis on passe au suivant", onClick: openCam },
          { label: busy === "xl" ? "Lecture…" : "Importer un RAI (Excel, photos)", disabled: busy === "xl", hint: "Reprendre un rapport d'acceptation interne au format Excel (modèle PJxxx-741-RA001), avec ou sans les photos de son dossier", onClick: () => xlRef.current && xlRef.current.click() },
          { label: "PDF de la RAI", onClick: pdf },
          canEdit && api && api.saveRai && hasAdds && sibs.length > 0 && { label: "Copier les ajouts vers " + sibs.join(", "), hint: "Composants et étapes ajoutés, retirés ou renommés ici, recopiés dans la RAI des autres machines du projet", onClick: copyToSibs },
          canTidy && { label: "Ranger les S/N (" + olds.length + ")", hint: "Remettre dans la RAI les S/N saisis dans l'ancienne RAI, encore rangés comme composant monté dans le passeport", onClick: tidySn },
          isSuperAdmin() && api && api.saveRaiModel && { label: "Modifier la RAI", hint: "Pages, familles, points, photos demandées : pour toutes les gammes, certaines gammes ou seulement ce PJ", onClick: () => setEdModel(true) }]} /></div>
      {imp && <ImportPanel imp={imp} rows={rows} pj={r.pj} acts={acts} busy={busy === "xl"} onChange={p => setImp(o => ({ ...o, ...p }))} onCancel={closeImp} onImport={doImport} canPhoto={!!(api && api.uploadPhoto)}
        points={points} ocr={ocr} onRead={readPlates} onStopRead={() => { stopOcr.current = true; }} onFiles={() => xlRef.current && xlRef.current.click()} onFolder={() => dirRef.current && dirRef.current.click()} />}
      {msg && <div role="status" className="rai2-msg">{msg}</div>}
      <div className="lt-tiles rai2-tiles">{RAI_TILES.map((t, i) => <RaiTile key={t.id} t={t} s={TS.by[t.id]} i={i} on={selT === t.id} ready={ready} burst={!!burst[t.id]} onClick={() => openTile(t.id)} />)}</div>
      <section className="lt-detail" key={selT} aria-label={tsel ? tsel.l : cur.l}>
        <div className="lt-dhead">{tsel && <span className="lt-ico sm" aria-hidden="true" style={{ "--c": tileColor(tsel.id) }}><NavIcon name={tsel.icon} size={18} /></span>}<h3>{tsel ? tsel.l : cur.l}</h3>
          {st && <span className="lt-muted num">{st.ok} / {st.n} {tsel.unit}</span>}<span style={{ flex: 1 }} />
          {tsel && tsel.words && canEdit && raiTodo(R, r.gamme, selT).length > 0 && <button type="button" style={btn("sec", "sm")} onClick={() => allOk(selT)}>Tout « {tsel.words} »</button>}</div>
        {HEAD_SUB[kind] && <p className="lt-muted" style={{ margin: "0 0 8px" }}>{HEAD_SUB[kind]}</p>}
        {/* v768 (« les sous-étapes comme Skid, Bypass sont trop fines ») : une tuile par famille, puis le bandeau de la famille ouverte */}
        {groupsOf && groupsOf.length > 1 && <div className="rai2-fnav" role="group" aria-label="Familles">{groupsOf.map(([gg, L], gi) => { const c = cnt(L); return <button key={gg} type="button" className="rai2-fn" aria-pressed={gg === g} style={{ "--fc": famC(gi) }} onClick={() => setRoom(kind + ":" + gg)}>
          <b>{gg}</b><span className="num">{c.d} sur {c.n}{c.bad ? <em> · {c.bad} {kind === "sn" ? "NOK" : "à reprendre"}</em> : null}</span></button>; })}</div>}
        {groupsOf && g && (() => { const gi = groupsOf.findIndex(x => x[0] === g); if (gi < 0) return null; const c = cnt(groupsOf[gi][1]);
          return <div className="rai2-band" style={{ "--fc": famC(gi) }}><h4>{g}</h4><span className="rai2-bn num">{c.d} <small>sur {c.n}</small></span>
            <span className="rai2-bar2" aria-hidden="true"><i style={{ transform: "scaleX(" + (c.n ? c.d / c.n : 0) + ")" }} /></span>
            <span className="rai2-bs">{[c.bad ? c.bad + (kind === "sn" ? " NOK" : " à reprendre") : "", c.so ? c.so + " S.O. hors total" : ""].filter(Boolean).join(" · ")}</span></div>; })()}
        <div className="rai2-view">
          {cards}
          {kind === "actions" && <ActionsRoom R={R} put={put} who={who} />}
          {kind === "valid" && <SignRoom R={R} put={put} who={who} canEdit={canEdit} v={v} />}
          {kind === "info" && <InfoRoom info={info} R={R} put={put} />}
        </div>
      </section>
    </div>
  </div>;
}
// v684 : une tuile de la RAI (classes de la fiche de lancement de fab : lt-tile, anneau, coche, étincelles)
const R27 = 2 * Math.PI * 27;
const tileColor = id => ({ comps: T.navy600, docs: T.info600, qual: T.teal600, visu: T.amber600, actions: T.violet600, valid: T.emerald600 })[id] || T.ink500;
function RaiTile({ t, s, i, on, ready, burst, onClick }) {
  const c = tileColor(t.id), p = s.n ? s.ok / s.n : 0, pb = s.n ? s.bad / s.n : 0, todo = s.n - s.ok;
  return <button type="button" className={"lt-tile" + (s.full ? " done" : "") + (burst ? " burst" : "")} aria-pressed={on} onClick={onClick} style={{ "--c": c, "--p": ready ? p : 0, "--i": i }}
    aria-label={t.l + " : " + s.ok + " sur " + s.n + " " + t.unit + (s.bad ? ", " + s.bad + " " + t.bad : "")}>
    <span className="lt-badge" aria-hidden="true" />
    {[T.amber500, T.emerald600, T.info500, T.red500, T.amber500, T.emerald600, T.info500, T.red500].map((col, k) => <span key={k} className="lt-spark" aria-hidden="true" style={{ background: col, "--x": Math.round(Math.cos(k / 8 * 6.28) * 34) + "px", "--y": Math.round(Math.sin(k / 8 * 6.28) * 34) + "px" }} />)}
    <span className="lt-top"><span className="lt-ico" aria-hidden="true"><NavIcon name={t.icon} size={22} /></span><span className="lt-h">{t.l}</span></span>
    <span className="lt-fams"><span>{t.sub}</span></span>
    <span className="lt-ringw"><svg className="lt-ring" viewBox="0 0 64 64" aria-hidden="true"><circle className="bg" cx="32" cy="32" r="27" />
      <circle className="bd" cx="32" cy="32" r="27" strokeDasharray={R27} strokeDashoffset={ready ? R27 * (1 - pb) : R27} transform={"rotate(" + p * 360 + " 32 32)"} />
      <circle className="fg" cx="32" cy="32" r="27" strokeDasharray={R27} strokeDashoffset={ready ? R27 * (1 - p) : R27} /></svg>
      <span className="lt-rnum"><b>{s.ok} / {s.n}</b><span>{t.unit}</span></span></span>
    <span className="lt-pills">{s.bad > 0 && <span className="lt-pill bad">{s.bad} {t.bad}{s.bad > 1 && t.bad !== "NOK" && t.bad !== "à reprendre" ? "s" : ""}</span>}
      {s.so > 0 && <span className="lt-pill n">{s.so} S.O. hors total</span>}
      {todo > 0 && <span className="lt-pill n">{todo} à {t.id === "valid" ? "signer" : t.id === "actions" ? "traiter" : "faire"}</span>}
      {s.full && <span className="lt-pill ok">{t.id === "valid" ? "tout est signé" : t.id === "actions" ? "tout est traité" : "tout est contrôlé"}</span>}
      {!s.n && <span className="lt-pill n">{t.id === "actions" ? "aucune action" : "aucun point"}</span>}</span>
  </button>;
}
// v663 : aperçu de l'import d'un RAI Excel, dans la page
const SEC_L = { comps: "Identification", docs: "Documentation", qual: "Dossier qualité", visu: "Inspection visuelle" };
// v672 : ajouter un composant à un groupe de l'identification ; les composants retirés se remettent d'un clic
// v858 : aussi une étape de l'inspection visuelle (sec « visu ») ; hints = noms ajoutés dans les autres RAI pour ce groupe
function AddComp({ group, onAdd, off, onBack, sec = "comps", hints = [] }) {
  const [t, setT] = useState(""), go = v => { const w = String(v == null ? t : v).trim(); if (w) { onAdd(group, w, sec); setT(""); } }, vi = sec === "visu";
  return <article className={"rai2-cd rai2-cd-add" + (vi ? " rai2-ic" : "")}>
    <div className="rai2-body"><h4>{vi ? "Ajouter une étape" : "Ajouter un composant"}</h4>
      <label className="rai2-fl"><span>{vi ? "Ce qu'on contrôle" : "Nom du composant"} ({group})</span><input className="rai2-in" value={t} onChange={e => setT(e.target.value)} onKeyDown={e => { if (e.key === "Enter") go(); }} placeholder={vi ? "ex. Capot · fixations présentes" : "ex. Pompe de relevage"} /></label>
      {hints.length > 0 && <span className="rai2-hints"><small>Ajouté dans d'autres RAI :</small>{hints.slice(0, 4).map(h => <button key={h} type="button" className="rai2-hint" onClick={() => go(h)}>{h}</button>)}</span>}
      <button type="button" onClick={() => go()} disabled={!t.trim()} title={!t.trim() ? "Écrivez d'abord le nom du composant" : undefined} style={btn("sec", "sm")}>Ajouter</button>
      {off.length > 0 && <small>Retirés : {off.map((x, i) => <React.Fragment key={x.id}>{i ? ", " : ""}{x.label} <button type="button" className="rai2-link" onClick={() => onBack(x)}>Remettre</button></React.Fragment>)}</small>}
    </div></article>;
}
// v672 : emplacement d'une photo — on tape le nom du composant, le site propose les points ; Entrée = le premier
function PlaceIn({ p, points, onPick }) {
  const cur = points.find(x => x.id === p.ref), lbl = x => (x.group ? x.group + " · " : "") + x.label;
  const lid = "pl-" + encodeURIComponent(p.key).replace(/[^A-Za-z0-9]/g, ""), [q, setQ] = useState(cur ? lbl(cur) : ""), [last, setLast] = useState(p.ref), [open, setOpen] = useState(false);
  if (p.ref !== last) { setLast(p.ref); setQ(cur ? lbl(cur) : ""); }
  const L = open && q && !(cur && q === lbl(cur)) ? searchPoints(q, points, 6) : [];
  const pick = x => { onPick(x ? x.id : ""); setQ(x ? lbl(x) : ""); setOpen(false); };
  return <div className="rai2-place">
    <input role="combobox" value={q} placeholder="Composant ou point (ex. pompe)" aria-label={"Emplacement de " + p.file.name} aria-autocomplete="list" aria-expanded={L.length > 0} aria-controls={lid}
      onChange={e => { setQ(e.target.value); setOpen(true); if (!e.target.value) onPick(""); }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
      onKeyDown={e => { if (e.key === "Enter" && L[0]) { e.preventDefault(); pick(L[0]); } else if (e.key === "Escape") { setQ(cur ? lbl(cur) : ""); setOpen(false); } }} />
    {L.length > 0 && <div id={lid} role="listbox" className="rai2-place-l">{L.map(x => <button key={x.id} type="button" role="option" aria-selected={x.id === p.ref} onMouseDown={e => e.preventDefault()} onClick={() => pick(x)}><b>{x.label}</b>{x.group && <small>{x.group}</small>}</button>)}</div>}
    <small className="rai2-place-why">{p.ref ? (p.how === "sn" ? "Rangée par S/N · " + p.sn : p.how === "nom" ? "Rangée d'après le nom du fichier" : "Rangée à la main") : p.read ? "S/N lu : " + p.read + " (inconnu)" : "Photos de la RAI (sans point)"}</small>
  </div>;
}
function ImportPanel({ imp, rows, pj, acts, busy, onChange, onCancel, onImport, canPhoto, points, ocr, onRead, onStopRead, onFiles, onFolder }) {
  const xl = !!imp.name, ex = imp.extra || [], nAtt = ex.filter(p => p.ref).length;
  const setRef = (key, ref) => onChange({ extra: ex.map(p => (p.key === key ? { ...p, ref, how: ref ? "main" : "" } : p)) });
  const nSn = ex.filter(p => p.how === "sn").length, nTodo = ex.filter(p => !p.ref && p.read == null).length;
  const drop = key => { const p = ex.find(x => x.key === key); if (p) URL.revokeObjectURL(p.url); onChange({ extra: ex.filter(x => x.key !== key) }); };
  const other = imp.info.pj && !samePj(imp.info.pj, pj);
  const filled = imp.items.filter(it => Object.keys(it.patch).some(k => (rows[it.id] || {})[k] && (rows[it.id] || {})[k] !== it.patch[k])).length;
  const have = new Set(acts.map(a => String(a.t || "").trim().toLowerCase())), newA = imp.actions.filter(a => !have.has(a.t.trim().toLowerCase())).length;
  const bySec = Object.entries(SEC_L).map(([k, l]) => [l, imp.items.filter(it => it.sec === k).length]).filter(x => x[1]);
  const val = p => [p.ok === "OK" ? "OK" : p.ok === "NOK" ? "NOK" : p.ok === "SO" ? "S.O." : "", p.sn, p.loc, p.c].filter(Boolean).join(" · ");
  const blocked = other && !imp.force;
  return <section aria-label="Import d'un RAI Excel" style={{ background: T.card, boxShadow: T.shadowCard, borderRadius: 20, padding: "14px 16px", margin: "0 0 12px", display: "flex", flexDirection: "column", gap: 10 }}>
    <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}><b style={{ fontSize: 15 }}>{xl ? "Import de " + imp.name : "Import de photos dans la RAI"}</b>
      <span className="rai2-sub">{[imp.info.pj, imp.info.gamme, imp.info.date && "du " + fd(imp.info.date)].filter(Boolean).join(" · ")}</span></div>
    {other && <div role="alert" style={{ color: T.red600, fontSize: 13 }}>Ce fichier est celui du {imp.info.pj}, pas du {pj}.
      <label style={{ marginLeft: 10, color: T.ink700 }}><input type="checkbox" checked={imp.force} onChange={e => onChange({ force: e.target.checked })} /> Importer quand même</label></div>}
    {xl && <div style={{ display: "flex", gap: "6px 16px", flexWrap: "wrap", fontSize: 13, color: T.ink700 }}>
      {bySec.map(([l, n]) => <span key={l}><b style={{ color: T.ink900, fontVariantNumeric: "tabular-nums" }}>{n}</b> {l}</span>)}
      <span><b style={{ color: T.ink900 }}>{newA}</b> action{newA > 1 ? "s" : ""} nouvelle{newA > 1 ? "s" : ""}</span>
      <span><b style={{ color: T.ink900 }}>{imp.photos.length}</b> photo{imp.photos.length > 1 ? "s" : ""}{imp.photos.length && !canPhoto ? " (s'ajoutent depuis le passeport)" : ""}</span>
      {imp.info.config && <span>configuration {imp.info.config}</span>}</div>}
    {xl && imp.photos.length === 0 && !ex.length && <span className="rai2-sub">Aucune photo posée sur une ligne du fichier (les bandeaux et logos du modèle sont ignorés) : ajoutez celles du dossier Photos du RAI ci-dessous</span>}
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <span style={{ fontSize: 13, color: T.ink700 }}>{ex.length ? <><b style={{ color: T.ink900, fontVariantNumeric: "tabular-nums" }}>{ex.length}</b> photo{ex.length > 1 ? "s" : ""} du dossier{nAtt ? ", " + nAtt + " rattachée" + (nAtt > 1 ? "s" : "") + " à un point" + (nSn ? " (" + nSn + " par S/N)" : "") : ""}</> : "Photos du dossier du RAI (740-Photos…)"}</span>
      <span style={{ flex: 1 }} />
      {ocr ? <><span role="status" style={{ fontSize: 13, color: T.ink700, fontVariantNumeric: "tabular-nums" }}>Lecture des plaques {ocr.i} / {ocr.n}{ocr.hit ? " · " + ocr.hit + " rangée" + (ocr.hit > 1 ? "s" : "") : ""}</span><button type="button" onClick={onStopRead} style={btn("ghost", "sm")}>Arrêter</button></>
        : ex.length > 0 && <button type="button" onClick={onRead} disabled={busy || !nTodo} title={!nTodo ? "Toutes les photos sont rangées ou déjà lues" : "Lit le S/N sur la plaque de chaque photo pas encore rangée (code-barres, sinon lecture du texte, sur cet ordinateur) et la range chez le composant qui porte ce S/N"} style={btn("sec", "sm")}>Ranger par S/N des plaques{nTodo ? " (" + nTodo + ")" : ""}</button>}
      <button type="button" onClick={onFiles} disabled={busy} style={btn("sec", "sm")}>{xl ? "Ajouter des photos" : "Ajouter un fichier ou des photos"}</button>
      <button type="button" onClick={onFolder} disabled={busy} style={btn("sec", "sm")}>Un dossier…</button></div>
    {ex.length > 0 && <div className="rai2-imx">{ex.map(p => <figure key={p.key} className="rai2-imx-it" data-how={p.ref ? p.how || "main" : undefined}>
      <img src={p.url} alt={p.file.name} loading="lazy" />
      <figcaption title={p.file.name}>{p.file.name}</figcaption>
      <PlaceIn p={p} points={points} onPick={ref => setRef(p.key, ref)} />
      <button type="button" onClick={() => drop(p.key)} style={btn("ghost", "sm")} aria-label={"Retirer " + p.file.name}>Retirer</button>
    </figure>)}</div>}
    {imp.unmatched.length > 0 && <div style={{ fontSize: 13, color: T.amber600 }}>Non repris ({imp.unmatched.length}) : {imp.unmatched.map(u => u.text + " (" + u.where + ")").join(" ; ")}</div>}
    {xl && <details><summary style={{ cursor: "pointer", fontSize: 13, color: T.ink700, minHeight: 28 }}>Voir les {imp.items.length} points lus{filled ? " · " + filled + " déjà renseigné" + (filled > 1 ? "s" : "") + " autrement" : ""}</summary>
      <div style={{ maxHeight: 280, overflow: "auto", marginTop: 6 }}><table style={{ borderCollapse: "collapse", width: "100%", fontSize: 13 }}><tbody>
        {imp.items.map(it => { const cur = rows[it.id] || {}, diff = Object.keys(it.patch).some(k => cur[k] && cur[k] !== it.patch[k]);
          return <tr key={it.id} style={{ borderTop: "1px solid " + T.line }}><td style={{ padding: "4px 6px", color: T.ink500, whiteSpace: "nowrap" }}>{SEC_L[it.sec]}{it.group ? " · " + it.group : ""}</td>
            <td style={{ padding: "4px 6px" }}>{it.label}</td><td style={{ padding: "4px 6px", color: it.patch.ok === "NOK" ? T.red600 : T.ink900 }}>{val(it.patch) || "—"}</td>
            <td style={{ padding: "4px 6px", color: T.amber600, fontSize: 12 }}>{diff ? "déjà : " + val(cur) : ""}</td></tr>; })}</tbody></table></div></details>}
    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
      {xl && <label style={{ fontSize: 13, color: T.ink700, display: "inline-flex", gap: 6, alignItems: "center" }}><input type="checkbox" checked={imp.over} onChange={e => onChange({ over: e.target.checked })} /> Remplacer aussi ce qui est déjà saisi{filled ? " (" + filled + ")" : ""}</label>}
      <span style={{ flex: 1 }} />
      <button type="button" onClick={onCancel} style={btn("ghost", "sm")}>Annuler</button>
      <button type="button" onClick={onImport} disabled={busy || blocked || (!xl && !ex.length)} title={blocked ? "Cochez « Importer quand même » : le fichier est celui d'un autre PJ" : !xl && !ex.length ? "Choisissez au moins une photo ou le fichier Excel" : undefined} style={btn("pri", "sm")}>{busy ? "Import…" : xl ? "Importer dans la RAI" : "Ajouter " + ex.length + " photo" + (ex.length > 1 ? "s" : "") + " à la RAI"}</button>
    </div>
    <span className="rai2-sub">Les signatures et les noms du fichier ne sont pas repris : la RAI se signe dans le site.</span>
  </section>;
}
const HEAD_SUB = { sn: "Une carte par composant : touchez la photo pour prendre la plaque, le nom pour le changer ; un S.O. sort du total",
  visu: "Touchez la photo pour prendre le constat (une ou plusieurs), puis Conforme ou À reprendre ; un S.O. sort du total",
  docs: "Un document par ligne : reçu, manquant ou sans objet, avec son lien ; « Relancer » sur un document manquant crée l'action pour le service",
  qual: "Une fiche par ligne : reçue, manquante ou sans objet, avec son lien ; « Relancer » sur une fiche manquante crée l'action pour le service",
  photos: "L'album de la machine, par moment : chacun dit quand prendre ses photos ; celles de la RAI y sont reprises, rien n'est demandé deux fois",
  actions: "Taguez une personne : elle reçoit l'alerte et retrouve l'action dans Demandes, avec l'échéance",
  mods: "Notez chaque modification faite sur la machine (ce qui change, où, pourquoi) et joignez ses photos : elles partent dans le PDF de la RAI",
  gen: "Le tour de la machine en photos : faces, dessus, armoire ouverte… La caméra reste ouverte, une photo après l'autre",
  valid: "Le départ se valide à deux : Performance industrielle et chef d'atelier", info: "Repris du planning et du passeport : rien à ressaisir" };

// vignette d'un point : la dernière photo (clic = original), « ＋ » pour en ajouter ; vide = case en pointillés
// v858 : onGal = ajouter depuis la galerie (photos déjà prises)
function PhotoTile({ list, busy, onAdd, onGal, label, empty, wide }) {
  const last = list[list.length - 1], src = last && (safeImgUrl(last.turl || last.url) || "");
  const gal = onGal && <button type="button" className="rai2-ph-gal" onClick={onGal} disabled={busy} aria-label={"Depuis la galerie : " + label} title="Ajouter des photos déjà prises"><NavIcon name="image" size={16} /></button>;
  if (!last) return <span className={"rai2-ph-w" + (wide ? " rai2-ph-wide" : "")}><button type="button" className={"rai2-ph rai2-ph-empty" + (wide ? " rai2-ph-wide" : "")} onClick={onAdd} disabled={busy} aria-label={label}>{busy ? "Envoi…" : <><span aria-hidden="true">＋</span>{empty}</>}</button>{gal}</span>;
  return <span className={"rai2-ph" + (wide ? " rai2-ph-wide" : "")}>
    <a href={safeImgUrl(last.url) || src} target="_blank" rel="noopener noreferrer" aria-label={label + " (ouvrir l'original)"}><img src={src} alt={last.shot || "Photo"} loading="lazy" /></a>
    {list.length > 1 && <span className="rai2-ph-n">{list.length}</span>}
    <button type="button" className="rai2-ph-add" onClick={onAdd} disabled={busy} aria-label={"Ajouter une photo : " + label}>{busy ? "…" : "＋"}</button>
    {gal}
  </span>;
}
// v858 : toutes les photos d'un point, en vignettes (clic = original)
function Strip({ list, empty }) {
  if (!list.length) return <p className="rai2-sub" style={{ margin: 0 }}>{empty}</p>;
  return <div className="rai2-strip">{list.map(p => { const u = safeImgUrl(p.turl || p.url); return u ? <a key={p.id || u} href={safeImgUrl(p.url) || u} target="_blank" rel="noopener noreferrer" aria-label={(p.shot || "Photo") + " (ouvrir l'original)"}><img src={u} alt={p.shot || "Photo"} loading="lazy" /></a> : null; })}</div>;
}
// v858 (demandé : « une zone commentaire pour les modifications avec photos ») : une modification = un texte + ses photos
function ModsRoom({ R, put, who, canEdit, shotsOf, busy, onCam, onGal }) {
  const L = (R && R.mods) || [], [t, setT] = useState("");
  const add = () => { if (!t.trim()) return; const n = addMod(R, t, who); put(n); setT(""); notify("Modification ajoutée : ajoutez ses photos", "ok"); };
  return <div className="rai2-mods">
    {canEdit && <div className="rai2-mod rai2-mod-new"><label className="rai2-fl"><span>Nouvelle modification</span>
      <textarea className="rai2-in rai2-ta" rows={3} value={t} onChange={e => setT(e.target.value)} placeholder="Ce qui a été modifié sur la machine, où et pourquoi" /></label>
      <button type="button" className="e-btn e-btn-pri" style={{ ...btn("pri", "sm"), alignSelf: "flex-start" }} onClick={add} disabled={!t.trim()} title={!t.trim() ? "Écrivez d'abord la modification" : undefined}>Ajouter la modification</button></div>}
    {!L.length && <p className="rai2-sub" style={{ margin: 0 }}>Aucune modification notée</p>}
    {[...L].reverse().map(m => { const ph = shotsOf(m.id);
      return <article key={m.id} className="rai2-mod">
        {canEdit ? <TextBlur value={m.t} onSave={val => put(setMod(R, m.id, val))} label={"Modification du " + fd(m.at)} /> : <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{m.t}</p>}
        <small className="rai2-sub">{[m.by, fd(m.at)].filter(Boolean).join(" · ")}{ph.length ? " · " + ph.length + " photo" + (ph.length > 1 ? "s" : "") : ""}</small>
        <Strip list={ph} empty="Pas encore de photo" />
        {canEdit && <span className="rai2-mod-act"><button type="button" className="e-btn" style={btn("sec", "sm")} onClick={() => onCam(m)} disabled={busy === m.id}><NavIcon name="image" size={14} />{busy === m.id ? "Envoi…" : "Photo"}</button>
          <button type="button" className="e-btn e-btn-ghost" style={btn("ghost", "sm")} onClick={() => onGal(m)} disabled={busy === m.id}>Depuis la galerie</button><span style={{ flex: 1 }} />
          <button type="button" className="rai2-link" onClick={async () => { if (await askConfirm({ title: "Supprimer cette modification ?", message: m.t + (ph.length ? " (ses photos restent dans l'album)" : ""), confirmLabel: "Supprimer", danger: true })) { const prev = R; put(delMod(R, m.id)); notify("Modification supprimée", "ok", { label: "Annuler", onClick: () => put(prev) }); } }}>Supprimer</button></span>}
      </article>; })}
  </div>;
}
// texte sur plusieurs lignes qui s'enregistre en sortant
function TextBlur({ value, onSave, label }) {
  const [v, setV] = useState(value || ""), [last, setLast] = useState(value || "");
  if ((value || "") !== last) { setLast(value || ""); setV(value || ""); }
  return <textarea className="rai2-in rai2-ta" rows={2} value={v} aria-label={label} onChange={e => setV(e.target.value)} onBlur={e => { if (v.trim() && v.trim() !== (value || "").trim()) { onSave(v.trim()); savedAt(e.currentTarget); } }} />;
}
// un point « à reprendre » : la remarque, puis l'action (une seule fois)
function NokBox({ x, row, R, put, who }) {
  const has = ((R && R.actions) || []).some(a => a.src === x.id && !a.done);
  return <div className="rai2-nok"><Blur value={row.c} onSave={val => put(setRow(R, x.id, { c: val }, who))} label={"Ce qui ne va pas : " + x.label} placeholder="Ce qui ne va pas" />
    {has ? <small>Action ouverte au plan d'action</small> : <button type="button" className="rai2-link" onClick={() => { const n = addAction(R, x.label + (row.c ? " : " + row.c : ""), false, "PROD", who); const a = n.actions[n.actions.length - 1]; put(setAction(n, a.id, { src: x.id, due: inDays(7) })); notify("Action ajoutée au plan d'action (atelier, échéance dans 7 jours)", "ok"); }}>Créer l'action ›</button>}</div>;
}

function InfoRoom({ info, R, put }) {
  const L = [["Date de la RAI", info.date ? fd(info.date) : "à la première saisie"], ["Projet", info.pj], ["Client", info.client || "—"], ["Gamme ORC", info.gamme || "—"], ["N° de série", info.sn || "pas encore attribué"], ["Version software", info.software || "à renseigner dans le passeport (tests)"], ["Responsable projet", info.chef || "—"]];
  return <div className="rai2-grid rai2-grid-docs">{L.map(([k, val]) => <div key={k} className="rai2-kv"><small>{k}</small><b>{val}</b></div>)}
    <div className="rai2-kv"><small>Configuration du produit</small><Blur value={R && R.config} onSave={val => put({ ...(R || {}), config: val })} label="Configuration du produit" placeholder={info.code || "ex. LT20-3-I-S-C-E-O-X"} />{!(R && R.config) && info.code && <span className="rai2-sub">code machine de la fiche de lancement de fab</span>}</div>
    <div className="rai2-kv"><small>Référence du document</small><Blur value={info.ref} onSave={val => put({ ...(R || {}), ref: val })} label="Référence du document" /></div></div>;
}

// plan d'action : @personne + échéance (la personne la retrouve dans Demandes et sa cloche), bloquante ou non
function ActionsRoom({ R, put, who }) {
  const people = (useMentions().options || []).map(o => [o.email, o.name]), nameOf = e => (people.find(p => p[0] === e) || [e, e])[1];
  const L = (R && R.actions) || [], [t, setT] = useState(""), [bloq, setBloq] = useState(false), [to, setTo] = useState(""), [due, setDue] = useState(inDays(7));
  const add = () => { if (!t.trim()) return; const n = addAction(R, t, bloq, "PROD", who), a = n.actions[n.actions.length - 1]; put(setAction(n, a.id, { who: to, due }));
    notify(to ? nameOf(to) + " est prévenu(e) : l'action est dans ses demandes" : "Action ajoutée", "ok"); setT(""); setBloq(false); setTo(""); setDue(inDays(7)); };
  const sorted = [...L].sort((a, b) => (!!a.done - !!b.done) || (!!b.bloq - !!a.bloq) || String(a.due || "9").localeCompare(String(b.due || "9")));
  return <div className="rai2-acts">
    <div className="rai2-add">
      <input className="rai2-in" value={t} onChange={e => setT(e.target.value)} onKeyDown={e => { if (e.key === "Enter") add(); }} placeholder="Nouvelle action" aria-label="Nouvelle action" style={{ flex: "1 1 260px" }} />
      <label className="rai2-tag"><span aria-hidden="true">@</span><select value={to} onChange={e => setTo(e.target.value)} aria-label="Personne à taguer"><option value="">Personne</option>{people.map(([e, n]) => <option key={e} value={e}>{n}</option>)}</select></label>
      <label className="rai2-date"><span>Échéance</span><input type="date" value={due} onChange={e => setDue(e.target.value)} aria-label="Échéance" /></label>
      <button type="button" className="rai2-chk" aria-pressed={bloq} onClick={() => setBloq(!bloq)}>Bloquante</button>
      <button type="button" onClick={add} disabled={!t.trim()} title={!t.trim() ? "Écrivez d'abord l'action" : undefined} style={btn("pri", "sm")}>{to ? "Ajouter et prévenir" : "Ajouter"}</button>
    </div>
    <div className="rai2-list">{!L.length && <p className="rai2-sub" style={{ padding: 8 }}>Aucune action : un point « à reprendre » ou un document manquant en crée une d'un clic</p>}
      {sorted.map(a => { const i = L.indexOf(a), dd = a.due ? daysTo(a.due) : null, tone = a.done ? "ok" : a.bloq || (dd != null && dd < 0) ? "bad" : dd != null && dd <= 7 ? "warn" : "";
        return <div key={a.id} className="rai2-ar" data-done={a.done ? "1" : undefined}>
          <LeadChip tone={tone} col={!a.done && (a.bloq || dd != null)}>{a.done ? "✓" : dd == null ? "—" : dd < 0 ? <>{-dd} j<ChipUnit>retard</ChipUnit></> : <>J-{dd}{a.bloq && <ChipUnit>bloq.</ChipUnit>}</>}</LeadChip>
          <span className="rai2-at"><Blur value={a.t} onSave={val => put(setAction(R, a.id, { t: val }))} label={"Action " + (i + 1)} />
            <small>{a.done ? "Faite le " + fd(a.done) : (a.bloq ? "Bloquante · " : "") + "créée le " + fd(a.at) + (a.by ? " par " + a.by : "")}{a.who ? " · dans les demandes de " + nameOf(a.who) : ""}</small></span>
          <div className="rai2-ctl"><label className="rai2-tag"><span aria-hidden="true">@</span><select value={a.who || ""} onChange={e => put(setAction(R, a.id, { who: e.target.value }))} aria-label={"Personne de l'action " + (i + 1)}><option value="">{a.pole || "Personne"}</option>{people.map(([e, n]) => <option key={e} value={e}>{n}</option>)}</select></label>
          <input type="date" className="rai2-in rai2-in-date" value={a.due || ""} onChange={e => put(setAction(R, a.id, { due: e.target.value }))} aria-label={"Échéance de l'action " + (i + 1)} />
          <span className="rai2-aa">
            <button type="button" className="rai2-chk" aria-pressed={!!a.bloq} onClick={() => put(setAction(R, a.id, { bloq: !a.bloq }))}>Bloquante</button>
            {a.done ? <button type="button" className="rai2-link" onClick={() => put(setAction(R, a.id, { done: "" }))}>Rouvrir</button>
              : <button type="button" style={btn("sec", "sm")} onClick={e => { checkOn(e.currentTarget); put(setAction(R, a.id, { done: today() })); }}>Fait</button>}
            <button type="button" className="rai2-link" aria-label={"Supprimer l'action " + (i + 1)} onClick={async () => { if (await askConfirm({ title: "Supprimer cette action ?", message: a.t, confirmLabel: "Supprimer", danger: true })) put(delAction(R, a.id)); }}>Supprimer</button>
          </span></div>
        </div>; })}</div>
  </div>;
}

// validation à deux : chacun signe depuis son compte (nom + date), bloquée tant qu'une action bloquante est ouverte
// v768 (« pouvoir dire qu'une personne n'est pas là, donc mettre un CdP à la place ») : « Absent ? » → on signe à sa place, avec le motif ;
// la signature porte l'adresse de qui signe (V568) et dit pour qui. Une seule action pleine : le premier « Signer » en attente.
function SignRoom({ R, put, who, canEdit, v }) {
  const S = (R && R.signs) || {}, [abs, setAbs] = useState(""), [why, setWhy] = useState("");
  const doSign = async (el, s, f, proxy) => {
    const box = el.closest(".rai2");
    if (!(await askConfirm({ title: proxy ? "Signer à la place du " + f.toLowerCase() + " ?" : "Signer en tant que " + f + " ?", message: "La signature porte votre nom (" + (who || "vous") + ") et la date" + (proxy ? ", et dit que vous signez à la place d'une personne absente" + (proxy.why ? " (" + proxy.why + ")" : "") : "") + ".", confirmLabel: "Signer" }))) return;
    const next = sign(R, s, who, "", true, undefined, myMail(), proxy), v2 = raiVerdict(next); checkOn(el); put(next); setAbs(""); setWhy("");
    if (v2.k === "ok") validated({ el: box, big: true, text: "RAI acceptée pour départ · " + v2.signed + " / " + v2.signers + " signatures" }); else if (v2.signed === v2.signers) validated({ el: box, word: "AVEC RÉSERVES", text: "RAI signée avec réserves" }); else notify("Signé · " + v2.signed + " / " + v2.signers + " signatures", "ok"); };
  return <div className="rai2-signs">{RAI_SIGNERS.map(([s, f]) => { const g = S[s], blocked = v.blocking > 0;
    return <article key={s} className="rai2-sig" data-done={g ? "1" : undefined}>
      <span className="rai2-av" aria-hidden="true">{s === "PROD" ? "CA" : "PI"}</span>
      <span style={{ flex: 1, minWidth: 0 }}><b>{f}</b><small>{g ? "Signé par " + g.by + (g.proxy ? " à la place du " + f.toLowerCase() + " (absent" + (g.proxy.why ? " · " + g.proxy.why : "") + ")" : "") + " le " + fd(g.at) : blocked ? "En attente · " + v.blocking + " action" + (v.blocking > 1 ? "s" : "") + " bloquante" + (v.blocking > 1 ? "s" : "") + " ouverte" + (v.blocking > 1 ? "s" : "") : "En attente"}</small>
        {g && <Blur value={g.rem} onSave={val => put(sign(R, s, g.by, val, true, g.at, g.email || "", g.proxy || null))} label={"Remarque : " + f} placeholder="Remarque (réserves…)" />}
        {!g && abs === s && <span className="rai2-abs"><input className="rai2-in" value={why} onChange={e => setWhy(e.target.value)} placeholder="Motif (congés, déplacement…)" aria-label={"Motif de l'absence : " + f} style={{ flex: "1 1 180px" }} />
          <button type="button" style={btn("sec", "sm")} disabled={blocked} title={blocked ? "Une action bloquante est encore ouverte" : undefined} onClick={e => doSign(e.currentTarget, s, f, { why })}>Signer à sa place</button>
          <button type="button" className="rai2-link" onClick={() => { setAbs(""); setWhy(""); }}>Annuler</button></span>}</span>
      {!g ? <span style={{ display: "inline-flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
          {canEdit && abs !== s && <button type="button" className="rai2-link" onClick={() => { setAbs(s); setWhy(""); }} title="La personne n'est pas là : un CdP signe à sa place">Absent ?</button>}
          <span style={{ fontSize: 13, fontWeight: 600, color: T.amber600 }}>à signer</span></span>
        : (g.by === who || canEdit) && <button type="button" className="rai2-link" onClick={async () => { if (await askConfirm({ title: "Retirer la signature ?", message: f + " · signée par " + g.by + " le " + fd(g.at), confirmLabel: "Retirer", danger: true })) put(sign(R, s, "", "", false)); }}>Retirer</button>}
    </article>; })}
    {(() => { const open = RAI_SIGNERS.filter(([s]) => !S[s]), nb = v.blocking > 0; if (!open.length) return null; const [s0, f0] = open[0], n = RAI_SIGNERS.length - open.length;
      // v812 : une seule action pleine, en bas ; l'autre signature en attente et « absent » en texte à côté
      return <ActionDock label="Signatures de la RAI" title={nb ? v.blocking + " action" + (v.blocking > 1 ? "s" : "") + " bloquante" + (v.blocking > 1 ? "s" : "") + " à fermer avant de signer" : "Il reste " + open.length + " signature" + (open.length > 1 ? "s" : "")}
        sub={nb ? undefined : "Prochaine : " + f0} done={n} total={RAI_SIGNERS.length}
        action={{ label: "Signer en tant que " + f0, disabled: nb, hint: nb ? "Fermez ou rendez non bloquantes les actions ouvertes" : undefined, onClick: e => doSign(e.currentTarget, s0, f0, null) }}>
        {open.slice(1).map(([s1, f1]) => <DockLink key={s1} disabled={nb} onClick={e => doSign(e.currentTarget, s1, f1, null)}>Signer en tant que {f1}</DockLink>)}
      </ActionDock>; })()}
    <p className="rai2-sub">Le départ est accepté quand les deux ont signé et qu'aucune action bloquante n'est ouverte ; un point à reprendre ou une action ouverte donne « acceptée avec réserves ». Une personne absente : « Absent ? », un CdP signe à sa place.</p></div>;
}
