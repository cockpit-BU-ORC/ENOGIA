// ── v203 : fiche d'un PJ en pop-up unique (maquette validée) — la même depuis la Liste, le Gantt, le Calendrier et l'accueil ────
// D'abord la réponse à « où en est la machine ? » : anneau d'avancement, nom de l'étape et ce qu'elle signifie, étape suivante.
// Puis le ruban des étapes (clic : ses sous-étapes s'affichent), les sous-étapes reprises de prodStages.js, une mini-frise
// (aujourd'hui, départ, écart à l'initial), des pastilles de contexte (présence, tests, cash pour le propriétaire, turbine),
// le dernier commentaire et trois actions (commentaires, retard, fiche projet) qui s'ouvrent dans la fenêtre.
// Fenêtre centrale floutée (téléphone : monte du bas), entrée 240 ms / sortie 180 ms, Échap / clic à côté / croix pour fermer.
// v265 : contenu refait d'après la maquette B (onglets) — voir RowDetail plus bas.
import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { glassPanel, T, FZF as FZ, mixHex, stageSoft, btn as themeBtn } from "../theme";
import { plannedSnOf, ETAT_EDITS, getPjMeta, ETAT_META, chefsOf, orcChefsOf, EpcTag, PresenceChip, presenceKind, presenceFirstDate, presenceDates, CountryFlag, relTime, Avatar } from "../pjMeta";
import { NavIcon, PjPlate, OpenIn, Pill, Tabs, tileBtn, linkBtn, IconBtn, StepRibbon, notify } from "./SharedUI";
import { ficheAccess } from "../ficheAccess";
import { ProjectComments, DelayAllocations, EditMetaForm } from "./ProjectModal";
import { STAGES, STEP_NOTE, autoPct } from "../prodStages";
import { planOf, catalogOf, activeSections, progressOf, SECTIONS, selectedIds, statusOf } from "../testPlan";
import { debugProgress, debugSections } from "../debugChecklist";
import { contractLate, livrPrevueOf } from "../penalties";
import { linkedPayments, cashSummary } from "../cashinLink";
import { canCash, isOwner, isSuperAdmin } from "../roles";
import { FEUX } from "./Feux";
import { ColisageDialog } from "./ColisageDialog";
import { fmtEur } from "../pjProgress";
import { turbineOf, achatsOf, ACHAT_ST } from "../pjDossier";
import { useProdModel } from "../prodModel";
import { AF } from "../autoFocusOk";
import { useRai, raiGate, raiOf } from "../raiStatus";
import { allDemandes, isClosedAsk } from "../demandes";
import { PjDialogCtx } from "../pjDialogCtx";
import { PjLogPanel } from "./PjLogPanel"; // v712 : journal du PJ

export { PjDialogCtx }; // v435 : défini dans ../pjDialogCtx (module léger)

// v748 (maquette v746-fiche-pj validée, point 2) : dates en mots (« 9 déc. », l'année si ce n'est pas celle en cours), comme le Calendrier et le Planificateur
const dmy = iso => { if (!iso) return ""; const d = new Date(String(iso).length === 10 ? iso + "T12:00:00" : iso); if (isNaN(d)) return ""; return d.toLocaleDateString("fr-FR", d.getFullYear() === new Date().getFullYear() ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" }); };
const inDays = n => n == null ? "" : n > 1 ? "dans " + n + " jours" : n === 1 ? "demain" : n === 0 ? "aujourd'hui" : n === -1 ? "hier" : "il y a " + -n + " jours";
const day0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
// Étapes du ruban : « Avant production » regroupe commande, désignation, fabrication FNR et stockage externe.
const PRE = ["NOT ORDERED", "NON_DESIGNEE", "En fabrication", "STOCKAGE_EXT", "A_DEFINIR", "SLOT_LIBRE"];
const RIBBON = [
  { id: "PRE", label: "Avant production", etats: PRE, color: "En fabrication" },
  { id: "MONTAGE", label: "Montage méca", etats: ["MONTAGE"], from: "arrivee", color: "MONTAGE" },
  { id: "ELEC", label: "Montage élec", etats: ["ELEC"], color: "ELEC" },
  { id: "TESTS", label: "Tests", etats: ["TESTS"], from: "tests", to: "testsFin", color: "TESTS" },
  { id: "PACKAGING", label: "Packaging", etats: ["PACKAGING"], to: "finProd", color: "PACKAGING" },
  { id: "SHIPPED", label: "Départ", etats: ["SHIPPED"], to: "depart", color: "SHIPPED" },
];
// Ce que signifie chaque état, en une phrase (et l'étape suivante).
const MEANING = {
  "NOT ORDERED": ["Commande non passée", "La machine n'est pas encore commandée : rien n'est lancé en atelier.", "la commande"],
  "NON_DESIGNEE": ["Design en cours", "Le design de l'ORC n'est pas encore complètement défini : la commande ne peut pas être passée.", "la commande"],
  "En fabrication": ["Fabrication / montage fournisseurs", "L'ORC (armoire et skid) est en fabrication et en montage chez les fournisseurs, avant son arrivée en atelier.", "le montage mécanique"],
  "STOCKAGE_EXT": ["Stockage externe", "La machine est dans un stockage externe : soit avant le montage interne, soit après les tests et le packaging, en attendant le départ.", "le montage mécanique ou le départ"],
  "MONTAGE": ["Montage mécanique", "Assemblage mécanique de la machine : lubrification, refroidissement, test de pression, tirage au vide, remplissage.", "le montage électrique"],
  "ELEC": ["Montage électrique", "Le circuit est fermé et testé ; on installe et on câble l'armoire électrique.", "les tests (essais de la machine, puis FAT)"],
  "TESTS": ["Tests", "La machine tourne : essais internes, puis FAT avec le client ou NOBO quand c'est prévu.", "le packaging"],
  "PACKAGING": ["Packaging", "Derniers contrôles (RAI), pose des carters et emballage avant le départ.", "le départ"],
  "SHIPPED": ["Expédiée", "La machine est partie de l'atelier.", ""],
};

// v265 (maquette B du canevas « Cockpit — Fiche d'un PJ » retenue ; demandé : « attention, certaines données ne doivent pas être
// mises à disposition de tout le monde, comme le cash ; les blocs appro et turbines sont encore en cours de dev ») : en-tête court
// (étape, avancement, départ, écart à l'initial), barre de parcours, onglets Résumé · Tests · Cash · Commentaires. L'onglet et la tuile
// Cash ne s'affichent qu'avec l'accès Cash in (canCash) ; le retard contractuel aux admins (pinOk), le montant des pénalités avec l'accès
// Cash in seulement ; pas d'appro ni de turbines pour l'instant.
const STATUS_TXT = { paid: "Payé", invoiced: "Facture émise", tobill: "À facturer", warn: "À surveiller", late: "En retard", future: "À venir", epc: "EPC" };

// v538 : blocs de la fiche selon le rôle
const LVL = { green: "bon", yellow: "vigilance", red: "à risque" };
// v762 : question au chef de projet (ou problème signalé par l'atelier) sans montrer le fil du PJ ; le CdP est prévenu d'office
function AskBox({ kind, chef, onSend, onCancel }) {
  const [txt, setTxt] = useState(""), [busy, setBusy] = useState(false);
  const send = async () => { const v = txt.trim(); if (!v || busy) return; setBusy(true); const ok = await onSend(v); setBusy(false); if (ok !== false) setTxt(""); };
  return <div className="enogia-view-in" style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
    <textarea autoFocus={AF} value={txt} onChange={e => setTxt(e.target.value)} rows={3} aria-label={kind === "pb" ? "Problème à signaler" : "Votre question"} placeholder={kind === "pb" ? "Décrivez le problème" : "Votre question"}
      onKeyDown={e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); onCancel(); } }}
      style={{ width: "100%", boxSizing: "border-box", resize: "vertical", padding: "8px 10px", borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZ.sm }} />
    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
      <span style={{ fontSize: FZ.xs, color: T.ink500, flex: 1, minWidth: 200 }}>{chef ? chef + " est prévenu" : "Le chef de projet est prévenu"} ; vous ne voyez pas les autres échanges du PJ</span>
      <button type="button" onClick={onCancel} className="e-btn e-btn-ghost" style={themeBtn("ghost", "md")}>Annuler</button>
      <button type="button" onClick={send} disabled={!txt.trim() || busy} title={!txt.trim() ? "Écrivez d'abord votre message" : undefined} className="e-btn e-btn-pri" style={themeBtn("pri", "md")}>Envoyer</button>
    </div>
  </div>;
}
function RoleSec({ title, sub, children }) {
  return <section style={{ borderTop: "1px solid " + T.line, padding: "10px 0", display: "flex", flexDirection: "column", gap: 8 }}>
    <h4 style={{ margin: 0, fontSize: 13, fontWeight: 600, color: T.ink700, display: "flex", gap: 8, alignItems: "baseline" }}>{title}{sub && <small style={{ fontWeight: 500, color: T.ink500 }}>{sub}</small>}</h4>{children}</section>;
}
// v722 (maquette v722-restes validée) : « À traiter » sans étiquette ; point et texte rouges seulement pour ce qui est urgent
function TodoLine({ urgent, t, s, act, onAct }) {
  return <div className="e-act-scope" style={{ display: "grid", gridTemplateColumns: "12px minmax(0,1fr) auto", gap: 10, alignItems: "center" }}>
    <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: "50%", background: urgent ? T.red600 : T.ink300 }} />
    <span style={{ minWidth: 0, fontSize: 13 }}>{urgent ? <b style={{ fontWeight: 600, color: T.red600 }}>{t}<span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}> (urgent)</span></b> : t}{s && <small style={{ display: "block", color: T.ink500, fontSize: 12 }}>{s}</small>}</span>
    {act ? <button type="button" onClick={onAct} className="e-btn e-btn-ghost e-act" style={{ ...themeBtn("ghost", "sm") }}>{act}</button> /* v727 (Encre, point B) : action sans cadre, au survol (toujours visible au doigt) */ : <span />}</div>;
}
export function RowDetail({ resolveComment, initialTab, r, onClose, comments, addComment, deleteComment, pinOk, delays, delayTypes, setDelayTypes, addDelayAllocation, deleteDelayAllocation, addDelayComment, deleteDelayComment, authorName, savePjMetaOverride, canEditMeta, dayAction }) {
  const ctx = useContext(PjDialogCtx);
  const [showAll, setShowAll] = useState(!!initialTab && initialTab !== "resume"); // v538 : le détail (onglets) se déplie
  const [tab, setTab] = useState(initialTab || "resume"), [open, setOpen] = useState(null), [focus0, setFocus] = useState(null); // v270 : initialTab (notification d’échange → Commentaires) // open : "delays" | "edit"
  const meta = getPjMeta(r.pj, r), shipped = r.etat === "SHIPPED";
  useRai(); const rg = raiGate(r.pj, r.depart, r.etat); // v398 : RAI = feu vert du départ
  const cur = Math.max(0, RIBBON.findIndex(s => s.etats.includes(r.etat)));
  const em = ETAT_META[r.etat] || ETAT_META["NOT ORDERED"], bar = em.bar;
  const focus = focus0 || RIBBON[cur].id, showSteps = !!focus0; // v538 : sous-étapes au clic (toujours pour l'atelier, voir plus bas) // v270 (demandé : « les sous-étapes doivent être toujours visibles ») : l’étape en cours par défaut
  const [title0, meaning0, next] = MEANING[r.etat] || [em.label, "", ""];
  const ed = ETAT_EDITS[r.etat]; const title = (ed && ed.label) || title0, meaning = (ed && ed.desc) || meaning0;
  const pct = shipped ? 100 : autoPct(r.etat) != null ? autoPct(r.etat) : 0;
  const list = (comments && comments[r.pj]) || [], pub = list.filter(c => !c.private);
  const last = pub.slice().sort((a, b) => String(a.date || "").localeCompare(String(b.date || ""))).pop();
  const dem = allDemandes({ comments: { [r.pj]: list }, rai: { [r.pj]: raiOf(r.pj) } }).filter(x => !isClosedAsk(x)), demLate = dem.filter(x => x.due && x.due < new Date().toLocaleDateString("sv-SE")).length; // v441
  // v447 : documents imprimables ; v535 : « Bilan de fin de PJ » retiré, la liste de colisage s'édite (ColisageDialog)
  // v535 : liste de colisage éditable par le chef de projet ORC (et le propriétaire), export au format de la checklist interne départ
  const [colisOpen, setColisOpen] = useState(false), [askOpen, setAskOpen] = useState(null);
  const colisEdit = !!savePjMetaOverride && (isOwner() || orcChefsOf(meta).some(c => String(c).trim().toLowerCase() === String(authorName || "").trim().toLowerCase()));
  const kind = presenceKind(r.clientPresence);
  const drift = Number(r.drift) || 0, z = r.depart ? new Date(r.depart) : null, zInit = z && drift ? new Date(z.getTime() - drift * 864e5) : null;
  const daysLeft = z ? Math.round((z - day0()) / 864e5) : null;
  // Tests et checklist de debug (page Tests)
  const plan = ctx.testsDoc ? planOf(ctx.testsDoc, r.pj) : null, catalog = ctx.testsDoc ? catalogOf(ctx.testsDoc) : null, act = activeSections(kind);
  const tq = plan ? progressOf(plan, catalog, act) : null, dbgSecs = plan ? debugSections(ctx.testsDoc && ctx.testsDoc.debugModel) : null, dbg = plan ? debugProgress(plan.debug, dbgSecs) : null;
  const nokAll = (tq ? tq.ko : 0) + (dbg ? dbg.nok : 0); // échecs de tests + NOK de la checklist
  const testers = plan ? plan.assign.map(x => ((ctx.testsDoc.testers || []).find(t => t.id === x.tid) || {}).name).filter(Boolean) : [];
  // Cash (accès Cash in seulement) et contrat (admins ; montant avec l'accès Cash in)
  const cashOk = canCash(), pays = cashOk ? linkedPayments(r.pj) : [], cash = cashOk && pays.length ? cashSummary(pays) : null;
  const nextPay = pays.filter(p => !p.done && !p.epc).sort((a, b) => String(a.factPrevue || a.encPrevue || "9").localeCompare(String(b.factPrevue || b.encPrevue || "9")))[0];
  const ct = pinOk ? contractLate(meta, r.depart, new Date()) : null;
  const livr = livrPrevueOf(meta, r.depart);
  // v309 (revue, point 3 : « le PJ, centre de tout ») : turbine (Turbines › Besoins) et achats (Achats / Appro) du PJ, en lecture,
  // pour qui a accès à ces pages (ctx.prodDoc / ctx.achatsDoc fournis par App) ; « Ouvrir » mène à la page d'origine.
  const prodM = useProdModel(!!ctx.prodDoc); // v324 : calcul des turbines chargé à la demande
  const turb = useMemo(() => (ctx.prodDoc && prodM ? turbineOf(ctx.prodDoc, ctx.rows || [r], r.pj, x => getPjMeta(x.pj, x), prodM.buildNeeds) : null), [ctx.prodDoc, ctx.rows, r, prodM]);
  const ach = useMemo(() => (ctx.achatsDoc ? achatsOf(ctx.achatsDoc, r.pj) : null), [ctx.achatsDoc, r.pj]);
  // v312 : départ modifiable (admins, ctx.setDepart) 
  const [depEd, setDepEd] = useState(false), [depV, setDepV] = useState("");
  const saveDep = () => { if (depV && ctx.setDepart) ctx.setDepart(r.pj, depV); setDepEd(false); };
  const openPage = (v, sub) => { if (ctx.openPage) { ctx.openPage(v, sub); if (onClose) onClose(); } };
  const gapTxt = g => g == null ? "" : g > 0 ? g + " j de marge" : g < 0 ? -g + " j de retard" : "juste à temps";
  const pill = (txt, ink, bg, key) => <Pill key={key} ink={ink} bg={bg} size="md">{txt}</Pill>; // v311 : pastille commune
  const btn = primary => themeBtn(primary ? "pri" : "sec", "md"); // v455 (briques, lot 1) : bouton commun de la planche
  const toggle = id => setOpen(o => (o === id ? null : id));
  const doneBg = mixHex(T.card, ETAT_META.SHIPPED.bar, T.mode === "dark" ? .3 : .28);
  const TABS = [["resume", "Résumé", ""], ...(plan ? [["tests", "Tests", nokAll ? nokAll + " NOK" : "", true]] : []), ...(turb ? [["turbine", "Turbine", turb.issues.length ? turb.issues.length + " à voir" : "", true]] : []), ...(ach ? [["achats", "Achats", ach.retards ? ach.retards + " en retard" : "", true]] : []), ...(cash ? [["cash", "Cash", cash.lateN ? cash.lateN + " en retard" : "", true]] : []), ...(ctx.savDoc && ctx.SavTab ? [["sav", "SAV", "", true]] : []), ["comments", "Commentaires", pub.length ? String(pub.length) : ""], ["journal", "Journal", ""]];
  const tile = tileBtn(); // v458 : tuile commune
  // v538 : qui regarde ? CdP ORC (propriétaire, admins, chefs de projet, direction) · responsable atelier · les autres (EPC…) en lecture
  const meName = String(authorName || "").trim().toLowerCase(), role = (ctx && ctx.myRole) || "";
  // v762 (choix A1 · B3 · C1) : fiche complète pour les CdP ORC et les admins ; chef d'atelier = Liste + jours de production ; les autres = Liste seulement (ficheAccess, testé)
  const acc = ficheAccess({ role, owner: !!(ctx && ctx.isOwnerMe) || isOwner(), admin: isSuperAdmin(), me: meName, orcChefs: orcChefsOf(meta) });
  const view = acc.view === "full" ? "cdp" : acc.view, limited = view !== "cdp", chefName = orcChefsOf(meta).join(", ") || chefsOf(meta)[0] || "";
  const sendAsk = async text => { if (!addComment) return false; const ok = await addComment(r.pj, authorName, (askOpen === "pb" ? "Problème signalé : " : "") + text, null, false, [], null); if (ok !== false) { setAskOpen(null); notify(askOpen === "pb" ? "Problème signalé à " + (chefName || "son chef de projet") : "Question envoyée à " + (chefName || "son chef de projet"), "success"); } return ok; };
  const t0iso = new Date().toLocaleDateString("sv-SE"), dIn = v => (v ? Math.round((new Date(String(v).slice(0, 10) + "T12:00:00") - new Date(t0iso + "T12:00:00")) / 864e5) : null);
  const nextMs = [["Début des tests", r.tests], ["Fin des tests", r.testsFin], ["Départ", r.depart]].find(([, d]) => d && String(d).slice(0, 10) >= t0iso);
  // v748 (points 3 et 4) : le départ s'écrit dans sa tuile seulement (« 9 déc. », « dans 2 jours · conforme à l'initial ») ; une tuile en défaut s'ouvre d'un clic
  // et n'est plus répétée dans « À traiter ». Tuile = { l, v, vt (ton de la valeur), sub, note (fin du sous-texte), nt (son ton), on }
  const driftTxt = drift ? (drift > 0 ? "+" : "−") + Math.abs(drift) + " j sur l'initial" : "conforme à l'initial";
  const depTile = { l: "Départ", v: shipped ? "Parti" : r.depart ? dmy(r.depart) : "Pas daté", sub: shipped ? "le " + dmy(r.depart) : inDays(daysLeft), note: shipped || !r.depart ? "" : driftTxt, nt: drift > 0 ? "bad" : drift < 0 || !drift ? "ok" : "" };
  const testsOpen = () => (ctx.testsOk ? openPage("tests", r.pj) : (setShowAll(true), setTab("tests")));
  const big3 = view === "atl"
    ? [{ l: nextMs ? nextMs[0] : "Prochain jalon", v: nextMs ? dmy(nextMs[1]) : "—", sub: nextMs ? inDays(dIn(nextMs[1])) : "" }, { l: "Avancement", v: pct + " %", sub: title }, { ...depTile, nt: drift > 0 ? "bad" : "", note: drift && !shipped ? driftTxt : "" }]
    : [ /* v763 : le départ est dans les dates de la Liste, au-dessus */
      { l: "Tests", v: !tq || !tq.total ? (r.tests ? dmy(r.tests) : "—") : tq.ko ? tq.ko + " échec" + (tq.ko > 1 ? "s" : "") : tq.done === tq.total ? "Réussis" : "En cours", vt: tq && tq.ko ? "bad" : tq && tq.total && tq.done === tq.total ? "ok" : "", sub: tq && tq.total ? tq.done + " / " + tq.total + " renseignés" : r.tests ? "début prévu" : "pas encore planifiés", on: tq && tq.ko ? testsOpen : null },
      { l: "RAI", v: rg ? (t => t.charAt(0).toUpperCase() + t.slice(1))(String(rg.label).replace(/^RAI\s+/, "")) : "—", vt: rg ? (rg.k === "ok" ? "ok" : rg.alert ? "bad" : "") : "", sub: rg ? (rg.k === "ok" ? "feu vert du départ" : rg.k === "reserve" ? "réserves à lever" : rg.verdict ? "avant le départ · " + rg.verdict.signed + " / " + rg.verdict.signers + " signatures" : "avant le départ") : "", on: rg && rg.k !== "ok" && !shipped && ctx.openPage ? () => openPage("rai", r.pj) : null }];
  const todo = [];
  dem.slice(0, 2).forEach(x => { const late = !!(x.due && x.due < t0iso); todo.push({ u: late, t: x.text, s: (late ? "Demande en retard" : "Demande") + (x.who ? " · pour " + x.who : ""), a: "Voir", on: () => openPage("demandes", r.pj) }); });
  if (ach && ach.retards) todo.push({ u: true, t: ach.retards + " commande" + (ach.retards > 1 ? "s" : "") + " en retard", s: "Achats / Appro", a: "Voir", on: () => { setShowAll(true); setTab("achats"); } });
  if (turb && turb.issues.length) todo.push({ u: false, t: turb.issues[0], s: "Turbines", a: "Voir", on: () => { setShowAll(true); setTab("turbine"); } });
  const canNoProd = !!(ctx && ctx.noProd) && (role === "atelier" || canEditMeta), noProd = canNoProd ? ctx.noProd.list(r.pj) : [];
  const nextDays = (() => { const out = []; const d = new Date(t0iso + "T12:00:00"); while (out.length < 5) { if (d.getDay() !== 0 && d.getDay() !== 6) out.push(d.toLocaleDateString("sv-SE")); d.setDate(d.getDate() + 1); } return out; })();
  const meter = (p, c) => <span aria-hidden="true" style={{ display: "block", height: 6, borderRadius: 4, background: T.surfaceAlt, overflow: "hidden", marginTop: "auto" }}><span style={{ display: "block", height: "100%", width: Math.max(0, Math.min(100, p)) + "%", background: c }} /></span>;
  const dateTile = (label, value, sub, bad) => <div key={label} style={{ background: T.surface, borderRadius: 12, padding: "8px 12px", minWidth: 0 }}><div style={{ fontFamily: T.fontLabel, fontSize: 12, color: T.ink500 }}>{label}</div><div style={{ fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600, color: T.ink900, fontVariantNumeric: "tabular-nums" }}>{value || "—"}</div>{sub && <div style={{ fontSize: 12, color: bad ? T.red600 : T.ink500 }}>{sub}</div>}</div>;

  return (<div style={{ fontFamily: T.font }} onKeyDown={e => { if (e.key === "Escape" && open) { e.preventDefault(); e.stopPropagation(); setOpen(null); } }}>
    {/* Où en est la machine, en une ligne */}
    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontFamily: T.fontLabel, fontSize: 13, fontWeight: 600, color: T.ink900 }}><i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 99, background: bar, flexShrink: 0 }} />{title}{shipped ? "" : <span style={{ fontWeight: 500, color: T.ink500 }}>{pct} %</span>}</span>{/* v727 (Encre, point B) : point de l'état + mot + pourcentage */}
    </div>
    <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 6, lineHeight: 1.45 }}>{meaning}{next ? " Étape suivante : " + next + "." : ""}</div>
    {/* Parcours : une barre par étape ; v269 (demandé : « on ne voit plus les sous-étapes quand on clique dessus ») : clic = ses sous-étapes */}
    <div className="e-fiche-rib" style={{ marginTop: 12 }}><StepRibbon label="Parcours de la machine" steps={RIBBON.map(x => ({ id: x.id, label: x.label, flex: x.id === "PRE" ? 3 : x.id === "SHIPPED" || x.id === "PACKAGING" ? 1 : 2 }))} cur={cur} allDone={shipped} focus={focus} onFocus={setFocus} color={bar} doneColor={doneBg} />
      <div className="e-fiche-ribm" style={{ fontSize: 12, color: T.ink500, marginTop: 4 }}><b style={{ fontWeight: 600, color: T.ink900 }}>{shipped ? "Partie" : RIBBON[cur].label}</b>{shipped ? "" : " · étape " + (cur + 1) + " / " + RIBBON.length + (next ? " · ensuite " + next : "")}</div></div>
    {showSteps && (() => { const fi = RIBBON.findIndex(x => x.id === focus), fs0 = RIBBON[fi], st = STAGES.find(x => x.id === focus), state = shipped || fi < cur ? "done" : fi === cur ? "cur" : "todo", col = (ETAT_META[fs0.color] || {}).bar || bar;
      return <div className="enogia-view-in" style={{ marginTop: 8, background: T.surface, borderRadius: 12, padding: "10px 12px", borderLeft: "3px solid " + col }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}><b style={{ fontSize: FZ.sm, color: T.ink900 }}>{st ? "Sous-étapes · " + fs0.label : fs0.label}</b><span style={{ fontSize: 12, color: T.ink500 }}>{state === "done" ? "étape terminée" : state === "cur" ? "étape en cours" : "à venir"}</span>
          </div>
        {st ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: "2px 16px", marginTop: 4 }}>{st.steps.map(x => <div key={x} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: FZ.xs, color: T.ink700, padding: "2px 0" }}>
          <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: "50%", flexShrink: 0, background: state === "done" ? ETAT_META.SHIPPED.bar : state === "cur" ? col : "transparent", boxShadow: state === "todo" ? "inset 0 0 0 1.5px " + T.ink300 : "none" }} />{x}</div>)}</div>
          : <div style={{ fontSize: FZ.xs, color: T.ink700, lineHeight: 1.5, marginTop: 4 }}>{focus === "PRE" ? "Design de l’ORC, commande, fabrication et montage chez les fournisseurs (armoire et skid) ou stockage externe." : MEANING.SHIPPED[1]}</div>}
        {st && st.steps.some(x => x.endsWith("*")) && <div style={{ fontSize: 12, color: T.ink500, marginTop: 4, lineHeight: 1.4 }}>{STEP_NOTE}</div>}
      </div>; })()}
    {/* v538 (maquette v535-fiche-pj-roles.html, « Toutes, reco incluse ») : 3 chiffres, puis le bloc propre au rôle ; le détail se déplie */}
    {/* v748 (point 5) : tuiles à filet (V728), valeur en Funnel, sous-texte entier ; téléphone : une ligne par chiffre (styles.css, .e-fiche-tiles) */}
    {acc.other && <div style={{ marginTop: 12, padding: "8px 12px", borderLeft: "3px solid " + T.ink300, background: T.surface, borderRadius: "0 8px 8px 0", fontSize: FZ.xs, color: T.ink700 }}>PJ de <b style={{ fontWeight: 600 }}>{chefName || "son chef de projet"}</b> · vous le voyez en entier parce que vous êtes chef de projet</div>}
    {/* v762 : vue « Liste seulement » — les dates de la Liste en tuiles, le départ avec son écart à l'initial */}
    {/* v763 (demandé : « rajouter cette partie dans la pop-up CdP et admin ») : les dates de la Liste aussi dans la fiche complète */}
    {(() => { const past = d => d && String(d).slice(0, 10) < t0iso, sameM = (a, b) => a && b && String(a).slice(0, 7) === String(b).slice(0, 7);
      const tt = r.tests ? (r.testsFin && r.testsFin !== r.tests ? (sameM(r.tests, r.testsFin) ? new Date(String(r.tests).slice(0, 10) + "T12:00:00").getDate() + "–" + dmy(r.testsFin) : dmy(r.tests) + " → " + dmy(r.testsFin)) : dmy(r.tests)) : "—";
      const D = [["Arrivée", r.arrivee ? dmy(r.arrivee) : "—", ""], ["Début de production", r.debutProd ? dmy(r.debutProd) : "—", ""], ["Tests", tt, limited && past(r.testsFin || r.tests) ? "faits" : ""] /* v763 : la fiche complète dit le résultat dans la tuile Tests */, ["Fin de production", r.finProd ? dmy(r.finProd) : "—", past(r.finProd) ? "faite" : ""]];
      return <><style>{"@media (max-width: 560px){.e-fiche-dates{grid-template-columns:1fr 1fr!important}.e-fiche-dep{grid-column:1/-1}}"}</style><div className="e-fiche-dates" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(118px, 1fr))", gap: 8, marginTop: 14 }}>
        {D.map(([l, v, n]) => <div key={l} style={{ border: "1px solid " + T.line, borderRadius: 12, padding: "9px 11px", minWidth: 0 }}><span style={{ display: "block", fontSize: 12, color: T.ink500 }}>{l}</span><b style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 18, fontWeight: 500, margin: "2px 0", color: T.ink900, fontVariantNumeric: "tabular-nums" }}>{v}</b>{n && <small style={{ fontSize: 12, color: T.ink500 }}>{n}</small>}</div>)}
        <div className="e-fiche-dep" style={{ border: "1px solid " + T.ink300, borderRadius: 12, padding: "9px 11px", minWidth: 0 }}><span style={{ display: "block", fontSize: 12, color: T.ink500 }}>Départ</span><b style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 18, fontWeight: 500, margin: "2px 0", color: T.ink900 }}>{shipped ? "Parti" : r.depart ? dmy(r.depart) : "Pas daté"}</b>
          <small style={{ fontSize: 12, color: T.ink500, lineHeight: 1.35 }}>{shipped ? "le " + dmy(r.depart) : inDays(daysLeft)}{!shipped && r.depart && <> · <span style={{ color: drift > 0 ? T.red600 : T.emerald600, fontWeight: 500 }}>{driftTxt}</span></>}</small></div>
      </div></>; })()}
    {!limited && <div className="e-fiche-tiles" style={{ display: "grid", gridTemplateColumns: "repeat(" + big3.length + ", minmax(0,1fr))", gap: 10, marginTop: 10 }}>{big3.map((x, i) => { const ink = t => (t === "bad" ? T.red600 : t === "ok" ? T.emerald600 : null);
      const body = <><span className="e-fiche-k" style={{ display: "block", fontSize: 12, color: T.ink500 }}>{x.l}</span>
        <span className="e-fiche-vs"><b className="e-fiche-v" style={{ display: "block", fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 500, lineHeight: 1.3, margin: "2px 0", color: ink(x.vt) || T.ink900, fontVariantNumeric: "tabular-nums" }}>{x.v}</b>
        <small style={{ display: "block", fontSize: 12, color: T.ink500, lineHeight: 1.4 }}>{x.sub}{x.sub && x.note ? " · " : ""}{x.note && <span style={{ color: ink(x.nt) || T.ink500, fontWeight: 500 }}>{x.note}</span>}{x.on && <>{x.sub || x.note ? " · " : ""}<span style={{ textDecoration: "underline", textUnderlineOffset: 3, color: T.ink700 }}>ouvrir</span></>}</small></span></>;
      const st = { display: "flex", flexDirection: "column", justifyContent: "flex-start", border: "1px solid " + T.line, borderRadius: 12, padding: "10px 12px", minWidth: 0, background: "transparent", textAlign: "left", font: "inherit", color: "inherit" };
      return x.on ? <button key={i + x.l} type="button" className="e-fiche-tile e-hov" onClick={x.on} aria-label={x.l + " : " + x.v + ", ouvrir"} style={{ ...st, cursor: "pointer", "--e-hov-bg": T.surface }}>{body}</button>
        : <div key={i + x.l} className="e-fiche-tile" style={st}>{body}</div>; })}</div>}
    {view === "cdp" && <div style={{ display: "flex", flexDirection: "column", marginTop: 6 }}>
      {(() => { const nu = todo.filter(x => x.u).length, list = [...todo.filter(x => x.u), ...todo.filter(x => !x.u)]; return <RoleSec title="À traiter" sub={todo.length ? todo.length + (nu ? ", dont " + nu + " urgent" + (nu > 1 ? "s" : "") : "") : "rien en attente"}>{list.slice(0, 4).map((x, i) => <TodoLine key={i} urgent={x.u} t={x.t} s={x.s} act={x.a} onAct={x.on} />)}</RoleSec>; })()}
      {(() => { const fx = meta.feux || {}, set = FEUX.filter(([k]) => fx[k]), bad = set.filter(([k]) => fx[k] !== "green"), okN = set.length - bad.length; // v722 : rien d'écrit tant qu'aucun point ; ensuite, seulement les voyants qui ne sont pas au vert
        if (!meta.pointAt && !set.length) return <RoleSec title="Voyants"><div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", fontSize: 13, color: T.ink500 }}>Pas encore de point de la semaine{pinOk && <button type="button" onClick={() => { try { window.dispatchEvent(new CustomEvent("enogia:openSynthese", { detail: { pj: r.pj } })); } catch (e) { /* pas de fenêtre */ } onClose && onClose(); }} style={linkBtn()}>Faire le point</button>}</div></RoleSec>;
        return <RoleSec title="Voyants" sub={meta.pointAt ? "semaine du " + dmy(meta.pointAt) : ""}><div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>{bad.map(([k, l]) => { const v = fx[k]; return <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 6, height: 26, padding: "0 10px", borderRadius: 999, fontSize: 12, fontWeight: 600, background: v === "red" ? T.red100 : T.amber100, color: v === "red" ? T.red600 : T.amber600 }}>
          <i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 99, background: v === "red" ? T.red600 : T.amber500 }} />{l} · {LVL[v] || "—"}</span>; })}
          <span style={{ fontSize: 12, color: T.ink500 }}>{bad.length ? (okN ? (okN > 1 ? "les " + okN + " autres au vert" : "1 autre au vert") : "") : okN ? "tous au vert" : "pas encore renseignés"}</span></div></RoleSec>; })()}
      {(meta.notes || {}).gen || last ? <RoleSec title={(meta.notes || {}).gen ? "Le mot de la semaine" : "Dernier commentaire"}><div style={{ borderLeft: "2px solid " + T.line, padding: "2px 0 2px 12px", fontSize: 13, lineHeight: 1.45 }}>{(meta.notes || {}).gen || String(last.text || "").replace(/\s+/g, " ").slice(0, 220)}{!(meta.notes || {}).gen && last && <small style={{ display: "block", color: T.ink500, fontSize: 12, marginTop: 2 }}>{[last.author, relTime(last.date)].filter(Boolean).join(" · ")}</small>}</div></RoleSec> : null}
    </div>}
    {limited && <div style={{ display: "flex", flexDirection: "column", marginTop: 6 }}>
      {chefsOf(meta).length > 0 && <RoleSec title="Contact"><span style={{ fontSize: 13 }}>Chef de projet ORC : <b>{orcChefsOf(meta).join(", ") || chefsOf(meta)[0]}</b> <span style={{ color: T.ink500 }}>· pour toute question sur la machine</span></span></RoleSec>}
    </div>}
    {view === "atl" && <div style={{ display: "flex", flexDirection: "column", marginTop: 6 }}>
      {canNoProd && <RoleSec title="Jours de production" sub="un clic = pas de production ce jour-là pour ce PJ">
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{nextDays.map(d => { const off = noProd.includes(d); return <button key={d} type="button" aria-pressed={off} onClick={() => ctx.noProd.set(r.pj, d, !off)} title={off ? "Rétablir la production ce jour-là" : "Pas de production ce jour-là"}
          style={{ border: "none", borderRadius: 9, minHeight: 32, padding: "0 12px", cursor: "pointer", fontFamily: T.font, fontSize: 12.5, fontWeight: off ? 600 : 500, background: off ? T.red100 : T.surface, color: off ? T.red600 : T.ink700, textDecoration: off ? "line-through" : "none" }}>{new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" })}</button>; })}</div></RoleSec>}
    </div>}
    {!showAll && !limited && <button type="button" onClick={() => setShowAll(true)} style={{ ...linkBtn(), marginTop: 10, alignSelf: "flex-start" }}>{view === "cdp" ? "Tout le détail : tests, turbine, cash, commentaires" : "Plus de détails"}</button>}
    {showAll && (!limited || tab === "comments") && <>{/* Onglets */}{/* v762 : une vue limitée n'ouvre que les commentaires où on l'a citée (notification) */}
    <Tabs label={"Fiche de " + r.pj} value={tab} onChange={setTab} tabs={TABS.filter(t => !limited || t[0] === "comments").map(([id, label, badge, warn]) => ({ id, label, badge, warn }))} style={{ marginTop: 14 }} />

    <div role="tabpanel" style={{ paddingTop: 12, display: "flex", flexDirection: "column", gap: 12 }}>
      {tab === "resume" && <>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(112px,1fr))", gap: 8 }}>
          {dateTile("Arrivée", dmy(r.arrivee))}
          {r.debutProd && dateTile("Début de production", dmy(r.debutProd))}
          {dateTile(r.testsFin ? "Fin des tests" : "Tests", dmy(r.testsFin || r.tests), r.tests && r.testsFin ? "début " + dmy(r.tests) : "")}
          {depEd ? <div style={{ background: T.surface, borderRadius: 12, padding: "8px 12px", minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>
            <label style={{ fontFamily: T.fontLabel, fontSize: 12, color: T.ink500 }}>Nouvelle date de départ
              <input type="date" autoFocus={AF} value={depV} onChange={e => setDepV(e.target.value)} onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); setDepEd(false); } if (e.key === "Enter") saveDep(); }}
                style={{ display: "block", marginTop: 4, font: "inherit", fontSize: FZ.sm, padding: "4px 6px", border: "1px solid " + T.teal500, borderRadius: 8, background: T.card, color: T.ink900, width: "100%", boxSizing: "border-box" }} /></label>
            <span style={{ display: "flex", gap: 6 }}><button type="button" onClick={saveDep} disabled={!depV} style={{ ...btn(true), minHeight: 30 }}>Enregistrer</button><button type="button" onClick={() => setDepEd(false)} style={{ ...btn(false), minHeight: 30 }}>Annuler</button></span>
          </div>
          : <div style={{ position: "relative", minWidth: 0 }}>{dateTile(shipped ? "Départ" : "Départ prévu", dmy(r.depart), zInit ? "initial " + dmy(zInit) : "", drift > 0)}
            {ctx.setDepart && !shipped && <button type="button" onClick={() => { setDepV(r.depart ? String(r.depart).slice(0, 10) : ""); setDepEd(true); }} aria-label={"Changer la date de départ de " + r.pj} title="Changer la date de départ (admins) — reprise ensuite dans le planificateur"
              style={{ position: "absolute", top: 6, right: 6, width: 28, height: 28, border: "none", borderRadius: 8, background: "transparent", color: T.ink500, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center" }} className="e-hov" ><NavIcon name="edit" size={14} /></button>}</div>}
          {dateTile("Livraison prévue", dmy(livr), livr ? "sur site client, transport compris" : "transport non renseigné")}
        </div>
        {rg && !shipped && <div role="status" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 8, fontSize: 13, color: T.ink700 }}>
          {ctx.testsOk ? <button type="button" onClick={() => openPage("rai", r.pj)} title="Ouvrir la RAI dans la page Tests" aria-label={"Ouvrir la RAI de " + r.pj + " : " + rg.label} style={{ all: "unset", cursor: "pointer", position: "relative" }}><Pill tone={rg.k === "ok" ? "ok" : rg.k === "reserve" ? "warn" : rg.alert ? "bad" : "neutral"}>{rg.label} ›</Pill></button>
            : <Pill tone={rg.k === "ok" ? "ok" : rg.k === "reserve" ? "warn" : rg.alert ? "bad" : "neutral"}>{rg.label}</Pill>}{/* v514 : clic = la RAI du PJ */}
          <span>{rg.k === "ok" ? "feu vert pour le départ" : rg.k === "reserve" ? "départ possible, réserves à lever" : rg.k === "no" ? rg.verdict.signed + " / " + rg.verdict.signers + " signatures" + (rg.verdict.blocking ? " · " + rg.verdict.blocking + " action" + (rg.verdict.blocking > 1 ? "s" : "") + " bloquante" + (rg.verdict.blocking > 1 ? "s" : "") : "") : "rapport d'acceptation interne à faire avant le départ"}{rg.alert ? " · départ dans " + Math.max(0, rg.left) + " j" : ""}</span>
        </div>}
        {dem.length > 0 && <div role="status" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 8, fontSize: 13, color: T.ink700 }}>
          <button type="button" onClick={() => openPage("demandes", r.pj)} style={{ all: "unset", cursor: "pointer", position: "relative" }}><Pill tone={demLate ? "bad" : "info"}>{dem.length} demande{dem.length > 1 ? "s" : ""} ouverte{dem.length > 1 ? "s" : ""}</Pill></button>
          <span>{demLate ? demLate + " en retard · " : ""}{dem[0].text}{dem.length > 1 ? "…" : ""}</span>
        </div>}
        {(tq || ct || cash || turb || ach) && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 8 }}>
          {tq && <button type="button" onClick={() => (ctx.testsOk ? openPage("tests", r.pj) : setTab("tests"))} title={ctx.testsOk ? "Ouvrir la fiche de tests dans la page Tests" : undefined} style={tile}>
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}><b style={{ fontSize: FZ.sm }}>Tests</b>{tq.total ? pill(tq.ko ? tq.ko + " échec" + (tq.ko > 1 ? "s" : "") : tq.done === tq.total ? "terminés" : "en cours", tq.ko ? T.red600 : tq.done === tq.total ? T.emerald600 : T.amber600, tq.ko ? T.red100 : tq.done === tq.total ? T.emerald100 : T.amber100, "s") : null}</span>
            <span style={{ fontSize: FZ.xs, color: T.ink700 }}>{tq.total ? tq.done + " test" + (tq.done > 1 ? "s" : "") + " sur " + tq.total + " renseigné" + (tq.done > 1 ? "s" : "") : "Aucun test choisi"}</span>
            <span style={{ fontSize: FZ.xs, color: dbg && dbg.nok ? T.red600 : T.ink500 }}>Checklist de debug : {dbg ? dbg.done + " / " + dbg.total + (dbg.nok ? ", " + dbg.nok + " NOK" : "") + (dbg.signed ? ", signée" : ", à signer") : "—"}</span>
            {meter(tq.total ? tq.done / tq.total * 100 : 0, tq.ko ? T.red500 : stageSoft().tests.solid)}
          </button>}
          {ct && <div style={{ ...tile, cursor: "default" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}><b style={{ fontSize: FZ.sm }}>Contrat</b>{pill(ct.lateDays > 0 ? ct.lateDays + " j de retard" : "dans les temps", ct.lateDays > 0 ? T.red600 : T.emerald600, ct.lateDays > 0 ? T.red100 : T.emerald100, "c")}</span>
            <span style={{ fontSize: FZ.xs, color: T.ink700 }}>{ct.refLabel} au contrat : {dmy(ct.contract)}</span>
            <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{cashOk ? (ct.amount != null ? "Pénalités estimées : " + fmtEur(ct.amount) : "Pas de conditions de pénalité saisies") : "Prévu : " + dmy(ct.effective)}</span>
          </div>}
          {turb && <button type="button" onClick={() => setTab("turbine")} style={tile}>
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}><b style={{ fontSize: FZ.sm }}>Turbine</b>{pill(turb.installees >= turb.want ? "installée" : turb.late ? "en retard" : turb.complete ? "complète" : turb.slots.filter(s => s.allouee).length + " / " + turb.want + " allouée" + (turb.want > 1 ? "s" : ""), turb.late ? T.red600 : turb.installees >= turb.want ? T.emerald600 : T.ink700, turb.late ? T.red100 : turb.installees >= turb.want ? T.emerald100 : T.surfaceAlt, "t")}</span>
            <span style={{ fontSize: FZ.xs, color: T.ink700 }}>{turb.cfg.l}{turb.slots.some(s => s.num) ? " · " + turb.slots.filter(s => s.num).map(s => s.num).join(", ") : ""}</span>
            <span style={{ fontSize: FZ.xs, color: turb.issues.length ? T.red600 : T.ink500 }}>{turb.issues.length ? turb.issues[0] : "Besoin le " + dmy(turb.date)}</span>
          </button>}
          {ach && <button type="button" onClick={() => setTab("achats")} style={tile}>
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}><b style={{ fontSize: FZ.sm }}>Achats</b>{pill(ach.retards ? ach.retards + " commande" + (ach.retards > 1 ? "s" : "") + " en retard" : ach.counts.apasser ? ach.counts.apasser + " à commander" : "à jour", ach.retards ? T.red600 : ach.counts.apasser ? T.amber600 : T.emerald600, ach.retards ? T.red100 : ach.counts.apasser ? T.amber100 : T.emerald100, "a")}</span>
            <span style={{ fontSize: FZ.xs, color: T.ink700 }}>{ach.counts.livre} livrée{ach.counts.livre > 1 ? "s" : ""} sur {ach.lignes} ligne{ach.lignes > 1 ? "s" : ""}</span>
            <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{ach.pos.length} commande{ach.pos.length > 1 ? "s" : ""} (PO)</span>
            {meter(ach.lignes ? ach.counts.livre / ach.lignes * 100 : 0, T.emerald500)}
          </button>}
          {cash && <button type="button" onClick={() => setTab("cash")} style={tile}>
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}><b style={{ fontSize: FZ.sm }}>Cash</b>{pill(cash.lateN ? fmtEur(cash.late) + " en retard" : "à jour", cash.lateN ? T.red600 : T.ink700, cash.lateN ? T.red100 : T.surfaceAlt, "k")}</span>
            <span style={{ fontSize: FZ.xs, color: T.ink700 }}>Encaissé {fmtEur(cash.paid)} sur {fmtEur(cash.total)}</span>
            <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{nextPay ? "Prochain : " + nextPay.label + (nextPay.factPrevue ? " · facturation " + dmy(nextPay.factPrevue) : "") : "Tous les jalons sont payés"}</span>
            {meter(cash.total ? cash.paid / cash.total * 100 : 0, T.emerald500)}
          </button>}
        </div>}
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", fontSize: FZ.xs, color: T.ink700 }}>
          {chefsOf(meta).map(c => <span key={c} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Avatar name={c} size={20} />{c}</span>)}
          <EpcTag meta={meta} />
          {testers.length > 0 && <span><span style={{ color: T.ink500 }}>Testeurs</span> {testers.join(", ")}</span>}
          {kind && <PresenceChip kind={kind} date={presenceFirstDate(r.clientPresence)} dates={presenceDates(r.clientPresence)} />}
          {meta.numSerie ? <span style={{ fontFamily: T.fontMono, fontSize: 12, color: T.ink500 }}>{meta.numSerie}</span> : plannedSnOf(r.pj) && <span title="S/N prévu d'après l'ordo, fixé à l'arrivée de la machine" style={{ fontFamily: T.fontMono, fontSize: 12, color: T.ink500, fontStyle: "italic" }}>S/N prévu {plannedSnOf(r.pj).sn}</span>}
          {canEditMeta && savePjMetaOverride && <button type="button" onClick={() => toggle("edit")} aria-expanded={open === "edit"} style={linkBtn()}>Modifier</button>}
        </div>
        {last && <button type="button" onClick={() => setTab("comments")} style={{ ...tileBtn({ soft: true, full: true }), display: "block", lineHeight: 1.45 }}>« {String(last.text || "").replace(/\s+/g, " ").slice(0, 200)}{String(last.text || "").length > 200 ? "…" : ""} » <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{last.author || ""}, {relTime(last.date)}</span></button>}
      </>}

      {tab === "tests" && plan && <>
        {act.map(k => { const ids = selectedIds(plan, catalog, k), items = ids.map(id => ({ id, name: ((catalog[k] || []).find(t => t.id === id) || { name: id }).name, st: statusOf(plan, k, id) })); const ok = items.filter(x => x.st === "ok").length, ko = items.filter(x => x.st === "ko");
          return <div key={k} style={{ background: T.surface, borderRadius: 12, padding: "8px 12px" }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}><b style={{ fontSize: FZ.sm }}>{(SECTIONS.find(x => x[0] === k) || [])[1] || k}</b><span style={{ fontSize: FZ.xs, color: T.ink500 }}>{ok} réussi{ok > 1 ? "s" : ""} sur {items.length}{ko.length ? " · " : ""}</span>{ko.length > 0 && <span style={{ fontSize: FZ.xs, color: T.red600, fontWeight: 500 }}>{ko.length} échec{ko.length > 1 ? "s" : ""}</span>}</div>
            {ko.length > 0 && <div style={{ fontSize: FZ.xs, color: T.red600, marginTop: 4 }}>{ko.map(x => x.name).join(" · ")}</div>}
          </div>; })}
        <div style={{ background: T.surface, borderRadius: 12, padding: "8px 12px" }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}><b style={{ fontSize: FZ.sm }}>Checklist de debug</b><span style={{ fontSize: FZ.xs, color: T.ink500 }}>{dbg.done} / {dbg.total} renseignés{dbg.signed ? " · signée" : " · pas encore signée"}</span>{dbg.nok > 0 && <span style={{ fontSize: FZ.xs, color: T.red600, fontWeight: 500 }}>{dbg.nok} NOK</span>}</div>
          {dbg.nok > 0 && <div style={{ fontSize: FZ.xs, color: T.red600, marginTop: 4 }}>{dbgSecs.flatMap(s => s.items).filter(i => plan.debug && plan.debug.rows && plan.debug.rows[i.id] && plan.debug.rows[i.id].r === "nok").map(i => i.label).join(" · ")}</div>}
        </div>
        <div style={{ fontSize: FZ.xs, color: T.ink500 }}>{testers.length ? "Testeurs : " + testers.join(", ") + "." : "Aucun testeur affecté."} Le détail se remplit dans la page Tests.</div>
        {ctx.testsOk && <OpenIn label="Ouvrir dans Tests" onClick={() => openPage("tests", r.pj)} />}
      </>}

      {tab === "turbine" && turb && <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ fontSize: FZ.xs, color: T.ink700 }}>{turb.cfg.l} · besoin le <b>{dmy(turb.date)}</b>{turb.roue ? " · roue prévue " + turb.roue : ""}{turb.inj ? " · injecteur prévu " + turb.inj : ""}</div>
        {turb.slots.map((s, i) => <div key={i} style={{ display: "grid", gridTemplateColumns: "minmax(120px,1.2fr) repeat(2,minmax(100px,1fr)) minmax(120px,auto)", gap: 8, alignItems: "center", padding: "8px 12px", background: T.surface, borderRadius: 12, fontSize: FZ.xs }}>
          <span><span style={{ display: "block", color: T.ink500 }}>Turbine{turb.slots.length > 1 ? " " + (i + 1) : ""}</span><b style={{ color: s.allouee ? T.ink900 : T.ink500 }}>{s.num || (s.estNum ? "prochaine libre : " + s.estNum : "à attribuer")}</b></span>
          <span><span style={{ display: "block", color: T.ink500 }}>Roue</span><b style={{ color: s.roue ? T.ink900 : T.ink500 }}>{s.roue || "—"}</b></span>
          <span><span style={{ display: "block", color: T.ink500 }}>Injecteur</span><b style={{ color: s.inj ? T.ink900 : T.ink500 }}>{s.inj || "—"}</b></span>
          <span style={{ textAlign: "right" }}>{s.installee ? pill("Installée le " + dmy(s.installee), T.emerald600, T.emerald100, "i") : s.dispo ? <><span style={{ display: "block", color: T.ink500 }}>{s.estimee ? "estimée" : "disponible"} le {dmy(s.dispo)}</span><b style={{ color: s.ecart < 0 ? T.red600 : s.ecart < 5 ? T.amber600 : T.emerald600 }}>{gapTxt(s.ecart)}</b></> : <span style={{ color: T.ink500 }}>pas de date</span>}</span>
        </div>)}
        {turb.issues.length > 0 && <div style={{ fontSize: FZ.xs, color: T.red600 }}>{turb.issues.join(" · ")}</div>}
        {ctx.openPage && <OpenIn label="Ouvrir dans Turbines › Besoins" onClick={() => openPage("turbines", "orc")} />}
      </div>}

      {/* v326 : onglet SAV (tickets, interventions, contrat ; demander une intervention) — composant chargé à la demande */}
      {tab === "sav" && ctx.savDoc && ctx.SavTab && <React.Suspense fallback={null}><ctx.SavTab pj={r.pj} doc={ctx.savDoc} dem={ctx.demDoc} onOpenSav={() => ctx.openSav("tickets", r.pj)} onRequest={() => ctx.openSav("planning", r.pj)} /></React.Suspense>}
      {tab === "achats" && ach && <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(120px,1fr))", gap: 8 }}>
          {ACHAT_ST.filter(([k]) => k !== "nc" || ach.counts.nc).map(([k, l]) => dateTile(l, String(ach.counts[k]), "", k === "nc" && ach.counts.nc > 0))}
        </div>
        {ach.pos.length > 0 ? ach.pos.map(p => <div key={p.numero} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 10px", background: T.surface, borderRadius: 8, fontSize: FZ.xs }}>
          <span style={{ fontFamily: T.fontMono, fontWeight: 600, color: T.ink900 }}>{p.numero}</span>
          <span style={{ flex: 1, color: T.ink500 }}>{p.lignes} ligne{p.lignes > 1 ? "s" : ""}{p.source === "odoo" ? " · Odoo" : ""}</span>
          <span style={{ color: p.retard ? T.red600 : T.ink700, fontWeight: p.retard ? 600 : 500 }}>{(ACHAT_ST.find(x => x[0] === p.statut) || ["", ""])[1]}{p.livraison ? " · livraison " + dmy(p.livraison) : ""}{p.retard ? " · en retard" : ""}</span>
        </div>) : <div style={{ fontSize: FZ.xs, color: T.ink500 }}>Aucune commande (PO) pour l'instant</div>}
        {ctx.openPage && <OpenIn label="Ouvrir dans Achats / Appro" onClick={() => openPage("achats")} />}
      </div>}

      {tab === "cash" && cash && <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {pays.map(p => <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 10px", background: T.surface, borderRadius: 8, fontSize: FZ.xs }}>
          <span style={{ flex: 1, minWidth: 0, color: T.ink900, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={p.label}>{p.label}{p.shared ? <span style={{ fontWeight: 400, color: T.ink500 }}> · paiement unique du contrat, non divisé</span> : p.split > 1 ? <span style={{ fontWeight: 400, color: T.ink500 }}> · part 1/{p.split}</span> : null}</span>
          <span style={{ color: T.ink500, whiteSpace: "nowrap" }}>{p.done ? "payé " + dmy(p.doneAt) : p.factPrevue ? "facturation " + dmy(p.factPrevue) : ""}</span>
          <span style={{ fontWeight: 600, color: p.k === "late" ? T.red600 : T.ink900, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{fmtEur(p.montant)}</span>
          <span style={{ width: 92, textAlign: "right", color: p.k === "late" ? T.red600 : p.done ? T.emerald600 : T.ink500, fontWeight: 600 }}>{STATUS_TXT[p.k] || ""}</span>
        </div>)}
      </div>}

      {tab === "journal" && <PjLogPanel pj={r.pj} />}
      {tab === "comments" && <ProjectComments pj={r.pj} comments={list} addComment={addComment} deleteComment={deleteComment} pinOk={pinOk} authorName={authorName} resolveComment={resolveComment} />}
    </div></>}

    {/* Actions */}
    {/* v748 (point 8) : trois actions en mots, une seule pleine ; téléphone : libellés courts, pied collé en bas de la feuille */}
    <div className="e-fiche-ft" style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 14, paddingTop: 12, borderTop: "1px solid " + T.line }}>
      {dayAction && <button type="button" onClick={dayAction.onToggle} title={dayAction.hint} style={{ ...btn(false), color: dayAction.off ? T.emerald600 : T.red600 }}>{dayAction.label}</button>}
      {view === "cdp" && <button type="button" onClick={() => { setShowAll(true); setTab("comments"); }} className="e-btn e-btn-ghost" style={themeBtn("ghost", "md")}>Commenter</button>}
      {view === "atl" && addComment && <button type="button" onClick={() => setAskOpen(askOpen === "pb" ? null : "pb")} aria-expanded={askOpen === "pb"} style={btn(false)}>Signaler un problème</button>}
      {limited && addComment && <button type="button" onClick={() => setAskOpen(askOpen === "q" ? null : "q")} aria-expanded={askOpen === "q"} style={btn(false)}>{chefName ? "Poser une question à " + chefName : "Poser une question au chef de projet"}</button>}
      {view === "cdp" && pinOk && delayTypes && <button type="button" onClick={() => toggle("delays")} aria-expanded={open === "delays"} className="e-btn e-btn-ghost" style={themeBtn("ghost", "md")}><span className="e-lg">Déclarer un retard</span><span className="e-sm">Retard</span></button>}
      {view === "cdp" && <button type="button" onClick={() => setColisOpen(true)} className="e-btn e-btn-ghost" style={themeBtn("ghost", "md")}><span className="e-lg">Liste de colisage</span><span className="e-sm">Colisage</span></button>}
      {view === "cdp" && pinOk && <button type="button" onClick={() => { try { window.dispatchEvent(new CustomEvent("enogia:openSynthese", { detail: { pj: r.pj } })); } catch (e) {} onClose && onClose(); }} className="e-btn e-btn-pri" style={{ ...btn(true), marginLeft: "auto", paddingRight: 6, gap: 10 }}><span className="e-lg">Ouvrir la fiche projet</span><span className="e-sm">Fiche projet</span><span aria-hidden="true" className="e-btn-ar"><NavIcon name="arrow" size={14} /></span></button>}
    </div>
    {askOpen && <AskBox key={askOpen} kind={askOpen} chef={chefName} onSend={sendAsk} onCancel={() => setAskOpen(null)} />}
    {colisOpen && <ColisageDialog r={r} meta={meta} canEdit={colisEdit} onSave={p => savePjMetaOverride(r.pj, p)} onClose={() => setColisOpen(false)} />}
    {open && <div className="enogia-view-in" style={{ marginTop: 12, padding: 12, background: T.surface, borderRadius: 12 }}>
      {open === "delays" && <DelayAllocations pj={r.pj} drift={r.drift} delays={(delays && delays[r.pj]) || []} delayTypes={delayTypes} setDelayTypes={setDelayTypes} addDelayAllocation={addDelayAllocation} deleteDelayAllocation={deleteDelayAllocation} addDelayComment={addDelayComment} deleteDelayComment={deleteDelayComment} authorName={authorName} />}
      {open === "edit" && <EditMetaForm meta={meta} gamme={r.gamme} onCancel={() => setOpen(null)} onSave={async f => { const ok = await savePjMetaOverride(r.pj, f); if (ok) setOpen(null); }} />}
    </div>}
  </div>);
}

export function RowDialog(props) {
  const { r, onClose } = props;
  const [closing, setClosing] = useState(false), box = useRef(null), tm = useRef(0);
  const close = () => { if (closing) return; setClosing(true); tm.current = setTimeout(onClose, 180); };
  const pull = useRef(null);
  const sheet = () => { try { return window.matchMedia("(max-width: 640px)").matches; } catch (e) { return false; } };
  const onPullDown = e => { const el = box.current; if (!sheet() || !el || el.scrollTop > 0 || !e.target.closest(".enogia-dlg-grab") || e.target.closest("button, input, select, textarea, a")) return;
    pull.current = { y0: e.clientY, t0: e.timeStamp, y: 0, v: 0, id: e.pointerId }; };
  const onPullMove = e => { const p = pull.current, el = box.current; if (!p || !el) return; const dy = e.clientY - p.y0;
    if (!p.on) { if (dy < 8) { if (dy < -4) pull.current = null; return; } p.on = true; try { el.setPointerCapture(p.id); } catch (er) { /* rien */ } }
    p.v = (dy - p.y) / Math.max(1, e.timeStamp - (p.t || p.t0)); p.y = dy; p.t = e.timeStamp;
    el.style.transition = "none"; el.style.transform = "translateY(" + Math.max(0, dy) + "px)"; };
  const onPullUp = () => { const p = pull.current, el = box.current; pull.current = null; if (!p || !p.on || !el) return;
    if (p.y > 120 || (p.v > 0.6 && p.y > 40)) { el.style.transition = "transform var(--e-dur-out) var(--e-ease-in)"; el.style.transform = "translateY(100%)"; tm.current = setTimeout(onClose, 170); return; }
    el.style.transition = "transform var(--e-dur-in) var(--e-ease)"; el.style.transform = ""; };
  useEffect(() => {
    const prev = document.activeElement, k = e => { if (e.key === "Escape" && !e.defaultPrevented) close(); };
    window.addEventListener("keydown", k); if (box.current) box.current.focus();
    const ov = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ov; clearTimeout(tm.current); if (prev && prev.focus) prev.focus(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- une seule fois, au montage
  if (!r) return null;
  const meta = getPjMeta(r.pj, r), bar = ((ETAT_META[r.etat] || {}).bar) || T.teal500;
  const sub = [r.gamme, meta.pays && meta.pays !== "—" ? meta.pays : ""].filter(Boolean);
  return (<div className={"enogia-dlg-backdrop" + (closing ? " closing" : "")} onMouseDown={e => { if (e.target === e.currentTarget) close(); }}
    style={{ position: "fixed", inset: 0, zIndex: 2000, background: "rgba(8,12,28,.14)", backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={"Fiche " + r.pj} className="enogia-dlg" onPointerDown={onPullDown} onPointerMove={onPullMove} onPointerUp={onPullUp} onPointerCancel={onPullUp}
      style={{ width: "min(720px, 100%)", maxHeight: "90dvh", overflowY: "auto", ...glassPanel(), border: "none", borderRadius: 20, position: "relative", boxShadow: "0 30px 80px rgba(8,12,28,.30), 0 0 0 1px " + T.line, outline: "none" }}>{/* v514 (« le pop-up doit être en verre ») : fenêtre en verre, voile léger flouté au lieu d’un fond assombri */}
      {/* v748 (point 1) : court repère d'état en haut à gauche (même signe que les cartes, V508) au lieu du liseré sur toute la largeur */}
      <div aria-hidden="true" className="enogia-dlg-grab" style={{ position: "absolute", left: 22, top: 0, width: 44, height: 4, borderRadius: "0 0 3px 3px", background: bar }} />
      <div aria-hidden="true" className="enogia-dlg-grab enogia-dlg-grabber" />
      <div style={{ padding: "16px 22px 22px" }}>
        {/* v748 (points 6 et 9) : croix sans fond (V727), toujours sur la ligne du titre ; au téléphone, gamme et pays passent dessous */}
        <div className="enogia-dlg-grab e-fiche-hd" style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, minWidth: 0 }}>
          <PjPlate pj={r.pj} size="lg" />
          <span style={{ fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 500, color: T.ink900, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{meta.nomProjet && meta.nomProjet !== "—" ? meta.nomProjet : ""}</span>
          {sub.length > 0 && <span className="e-fiche-sub" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: FZ.xs, color: T.ink500, whiteSpace: "nowrap" }}>{meta.pays && meta.pays !== "—" && <CountryFlag pays={meta.pays} size={12} />}{sub.join(" · ")}</span>}
          <IconBtn icon="close" label="Fermer" title="Fermer (Échap)" onClick={close} style={{ marginLeft: "auto" }} />
        </div>
        <RowDetail {...props} onClose={close} />
      </div>
    </div>
  </div>);
}

// Ouvre la fiche d'un PJ à partir de son numéro (Gantt, Calendrier, accueil).
export function PjDialog({ pj, data, ...rest }) {
  const r = (data || []).find(x => x.pj === pj);
  return r ? <RowDialog key={pj + (rest.initialTab || "")} r={r} {...rest} /> : null;
}
