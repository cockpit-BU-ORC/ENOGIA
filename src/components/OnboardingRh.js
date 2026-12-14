// v637 (demandé : « crée-moi un kit pour le responsable RH pour la gestion des onboarding RH ; il utilise Claude aussi de son côté ») : page
// « Onboarding RH » — arrivées (fiche de chaque personne, avancement de son parcours), parcours d'intégration type (tâches par phase,
// responsable, échéance par rapport à l'arrivée) et réglages. Données : document Firestore planning/onboarding (préfixe beta_ en bêta),
// lu et modifié par le propriétaire et les adresses de sa liste « access » seulement (données personnelles RH).
// La partie entre les repères DÉBUT PAGE / FIN PAGE est échangée avec le Claude du responsable RH (npm run kit:onboarding /
// npm run import:onboarding) : elle n'importe que React, le thème, PageHead et NavIcon, et n'écrit que par « api ».
import React, { useEffect, useMemo, useState } from "react";
import { T, FZF, CAT_PALETTE, CAT_SOFT, CAT_SOFT_DARK, isDarkMode, inkOn } from "../theme";
import { PageHead, NavIcon } from "./SharedUI";

// ===== DÉBUT PAGE (kit Onboarding RH : tout ce qui suit jusqu’à FIN PAGE est échangé avec le Claude du responsable RH — scripts/onboarding-kit.js / onboarding-import.js) =====

// v594 (demandé : « mets les filtres de colonne … dans les kits ») : filtre par colonne, version kit (sans portail ni document) —
// const fc = useColF(lignes, { col: ligne => valeur }) ; <FTh label col fc style /> dans l'en-tête ; <FBar fc labels /> au-dessus du
// tableau (valeurs de la colonne ouverte, cases à cocher, puis filtres actifs). fc.rows = lignes filtrées ; une valeur liste compte pour chacune.
const CF_EMPTY = "—";
const cfVals = (g, r) => { const v = g(r), L = (Array.isArray(v) ? v : [v]).map(x => (x == null || x === "" ? CF_EMPTY : String(x))); return L.length ? L : [CF_EMPTY]; };
function useColF(rows, getters, sortBy) {
  const [f, setF] = useState({}), [open, setOpen] = useState(null), [q, setQ] = useState(""), [sort, setSortS] = useState({ col: null, dir: null });
  const keep = (r, skip) => Object.keys(f).every(k => k === skip || !getters[k] || cfVals(getters[k], r).some(v => f[k].includes(v)));
  const options = col => { const g = getters[col], n = new Map(); if (!g) return [];
    rows.filter(r => keep(r, col)).forEach(r => cfVals(g, r).forEach(v => n.set(v, (n.get(v) || 0) + 1))); (f[col] || []).forEach(v => { if (!n.has(v)) n.set(v, 0); });
    return [...n.entries()].sort((a, b) => (a[0] === CF_EMPTY) - (b[0] === CF_EMPTY) || a[0].localeCompare(b[0], "fr", { numeric: true })); };
  const setCol = (col, vals) => setF(o => { const x = { ...o }; if (vals && vals.length) x[col] = vals; else delete x[col]; return x; });
  // v595 (demandé : « on doit pouvoir trier en cliquant sur le nom de la colonne ») : tri au clic — croissant, décroissant, ordre d'origine ; vides en bas
  const keyOf = col => { const g = (sortBy && sortBy[col]) || getters[col]; return g ? r => { const v = g(r); return Array.isArray(v) ? v.join(", ") : v; } : null; };
  const kf = sort.col && sort.dir ? keyOf(sort.col) : null, emptyV = v => v == null || v === "";
  const cmp = (a, b) => (emptyV(a) || emptyV(b) ? emptyV(a) - emptyV(b) : typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), "fr", { numeric: true, sensitivity: "base" }));
  const filt = rows.filter(r => keep(r)), out = kf ? filt.map((r, i) => [r, kf(r), i]).sort((a, b) => { const c = cmp(a[1], b[1]); return (emptyV(a[1]) || emptyV(b[1]) ? c : sort.dir === "desc" ? -c : c) || a[2] - b[2]; }).map(x => x[0]) : filt;
  const setSort = col => setSortS(s => (s.col !== col ? { col, dir: "asc" } : s.dir === "asc" ? { col, dir: "desc" } : { col: null, dir: null }));
  return { rows: out, f, options, setCol, clear: () => setF({}), active: Object.keys(f).length, open, setOpen: c => { setOpen(c); setQ(""); }, q, setQ, sort, setSort, canSort: col => !!keyOf(col) };
}
// bouton ⏷ d'une colonne (dans un en-tête : FTh ; ailleurs, avec son libellé : FBtn)
function FBtn({ label, col, fc, bare }) {
  const n = (fc.f[col] || []).length, on = fc.open === col;
  return <button type="button" onClick={() => fc.setOpen(on ? null : col)} aria-expanded={on} aria-label={"Filtrer la colonne " + label + (n ? " (" + n + " choisi" + (n > 1 ? "s" : "") + ")" : "")} title={"Filtrer : " + label}
    style={{ border: "none", borderRadius: 6, minWidth: 24, minHeight: 24, padding: "0 4px", cursor: "pointer", font: "inherit", fontSize: 12, background: n || on ? T.teal100 : "transparent", color: n || on ? T.teal600 : T.ink500, position: "relative" }}>{bare ? "" : label + " "}⏷{n ? " " + n : ""}</button>;
}
function FTh({ label, col, fc, style, nofilter }) {
  const on = fc.canSort(col) && fc.sort.col === col && fc.sort.dir;
  return <th style={style} aria-sort={fc.canSort(col) ? (on ? (fc.sort.dir === "asc" ? "ascending" : "descending") : "none") : undefined}><span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
    {fc.canSort(col) ? <button type="button" onClick={() => fc.setSort(col)} title={"Trier par « " + label + " » (encore un clic : l'autre sens)"} style={{ border: "none", background: "transparent", padding: 0, font: "inherit", color: on ? T.ink900 : "inherit", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4, minHeight: 24, position: "relative" }}>
      {label}<span aria-hidden="true" style={{ fontSize: 12, opacity: on ? 1 : 0.45 }}>{on ? (fc.sort.dir === "asc" ? "↑" : "↓") : "↕"}</span></button> : label}
    {!nofilter && <FBtn label={label} col={col} fc={fc} bare />}</span></th>;
}
function FBar({ fc, labels }) {
  if (!fc.active && !fc.open) return null;
  const col = fc.open, sel = (col && fc.f[col]) || [], opts = col ? fc.options(col) : [], shown = opts.filter(([v]) => !fc.q || v.toLowerCase().includes(fc.q.toLowerCase()));
  const chip = { border: "1px solid " + T.teal500, background: T.teal100, color: T.teal600, borderRadius: 999, padding: "2px 10px", minHeight: 26, fontSize: FZF.xs, fontWeight: 500, cursor: "pointer", fontFamily: T.font };
  const link = { border: "none", background: "transparent", color: T.teal600, fontSize: FZF.xs, fontWeight: 500, cursor: "pointer", fontFamily: T.font, minHeight: 24, padding: 0 };
  return <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: "8px 0", minWidth: 0 }} onKeyDown={e => { if (e.key === "Escape") fc.setOpen(null); }}>
    {fc.active > 0 && <div role="group" aria-label="Filtres actifs" style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
      {Object.entries(fc.f).map(([k, v]) => <button key={k} type="button" onClick={() => fc.setCol(k, [])} title={"Retirer le filtre " + (labels[k] || k)} style={chip}>{(labels[k] || k) + " : " + (v.length > 2 ? v.slice(0, 2).join(", ") + " +" + (v.length - 2) : v.join(", "))} ×</button>)}
      <button type="button" onClick={fc.clear} style={link}>Tout effacer</button></div>}
    {col && <div role="group" aria-label={"Valeurs de " + (labels[col] || col)} style={{ background: T.card, borderRadius: 12, boxShadow: T.shadowCard, padding: 10, display: "flex", flexDirection: "column", gap: 6, maxWidth: 560 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}><b style={{ fontSize: FZF.sm, fontWeight: 600, color: T.ink900 }}>Filtrer : {labels[col] || col}</b>
        {opts.length > 6 && <input type="search" value={fc.q} onChange={e => fc.setQ(e.target.value)} aria-label="Chercher une valeur" placeholder="Chercher" style={{ border: "1px solid " + T.line, borderRadius: 8, background: T.card, color: T.ink900, fontSize: FZF.sm, padding: "4px 8px", minHeight: 30, fontFamily: T.font }} />}
        <span style={{ flex: 1 }} /><button type="button" onClick={() => fc.setCol(col, opts.map(([v]) => v))} style={link}>Tout cocher</button>
        <button type="button" onClick={() => fc.setCol(col, [])} style={link}>Effacer</button><button type="button" onClick={() => fc.setOpen(null)} style={link}>Fermer</button></div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "2px 14px", maxHeight: 220, overflow: "auto" }}>{shown.map(([v, n]) => <label key={v} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: FZF.sm, color: v === CF_EMPTY ? T.ink500 : T.ink900, minHeight: 28, cursor: "pointer" }}>
        <input type="checkbox" checked={sel.includes(v)} onChange={() => fc.setCol(col, sel.includes(v) ? sel.filter(x => x !== v) : [...sel, v])} />{v}<span style={{ fontSize: FZF.xs, color: T.ink500 }}>{n}</span></label>)}
        {!shown.length && <span style={{ fontSize: FZF.xs, color: T.ink500 }}>Aucune valeur</span>}</div></div>}
  </div>;
}
/* ---------- Modèle de données (document planning/onboarding ; préfixe beta_ en bêta) ----------
   arrivees { [id]: { nom, poste, service, contrat, arrivee, manager, parrain, note, compte, finEssai1, finEssai2,
                      done, na, etat, quand, com, qui, materiel, rencontres, formations, etonnement, creeLe, creePar } }
            arrivee = date d'arrivée AAAA-MM-JJ (= début de contrat) ; finEssai1 / finEssai2 = fins de période d'essai AAAA-MM-JJ ;
            contrat = un id de CONTRATS ; compte = nom de l'arrivant tel que le Cockpit l'affiche (comparé à « me ») :
            s'il correspond, l'arrivant ne voit que sa page ;
            done = { [id de tâche]: { at: date ISO, by: nom } } (validé) ; na = { [id de tâche]: true } (non concerné) ;
            quand = { [id de tâche]: AAAA-MM-JJ } date choisie pour cette arrivée (sinon arrivée + j) ; com = { [id de tâche]: texte } commentaire ;
            etat = { [id de tâche]: "booke" | "encours" } état choisi (absent = à faire ; fait = done) ;
            qui = { [id de tâche]: texte } personne en charge pour cette arrivée (sinon manager, parrain ou rôle du parcours type) ;
            materiel = { [id]: { l, qui, date, com, etat, ordre, valideLe, valideePar } } matériel retenu par le manager, coché par la ressource ;
            rencontres = { [id]: { type, qui, bu, service, date, ressenti, etat, ordre, valideLe, valideePar } } type = "equipe" (membres du service)
                         ou "service" (responsables des autres services) ;
            formations = { [id]: { l, date, avec, com, etat, ordre, valideLe, valideePar } } parcours formation ;
            etonnement = { c: { [id de question]: choix }, r: { [id de question]: texte }, majLe, envoyeLe } rapport d'étonnement
                         (questions ETONNEMENT_Q) ; envoyeLe = date ISO de remise au manager (absent = brouillon)
   taches   { [id]: { l, etape, cat, phase, resp, j, ordre, type } }   parcours type commun à toutes les arrivées ;
            etape = un id d'ETAPES ; cat = un id de CATS ; phase = un id de PHASES (compatibilité ; l'étape se déduit de la phase si etape manque) ;
            resp = un id de RESPONSABLES ; j = échéance en jours par rapport à l'arrivée (− avant, 0 = jour J) ; ordre = rang ;
            type = "tache" ou "entretien". Tant que la collection est vide, PARCOURS_DEPART s'affiche et s'enregistre au premier changement.
   params   { alerteJ, etonnementJ }   alerteJ = jours avant l'échéance où un élément passe « bientôt » (défaut 7) ;
            etonnementJ = jours après l'arrivée pour remettre le rapport d'étonnement (défaut 30)
   annuaire { [id]: { nom, poste, bu, manager, service, pole, email } }   (v650 : pole = nom du pôle, sur la ligne de son responsable)   équipe BU ORC (service = équipe, déduite de la chaîne des managers) ;
            tant que la collection est vide, la liste de départ EQUIPE_BU_ORC s'affiche et s'enregistre au premier changement ; liste de choix pour le service, le manager, le parrain ou la marraine et les rencontres ;
            à alimenter depuis la zone BU ORC du Cockpit (sinon saisie ou collage dans Réglages)
   statut d'une arrivée : "brouillon" (en préparation, vue par la RH et la direction seulement) ou "confirmee" (+ confirmeLe, confirmePar) ;
            une fois confirmée, l'arrivée apparaît chez son manager (vue de son équipe) et chez la ressource (si « compte » est renseigné)
            condition pour confirmer : offre = { le: AAAA-MM-JJ, par } (offre d'embauche approuvée, avant le contrat signé)
   mails    { [id]: { a: [e-mails], objet, texte, arrivee, creeLe, creePar, statut, envoyeLe } }   mails à envoyer PAR LE SITE (la page n'envoie rien) :
            déposé à la confirmation d'une arrivée, pour son manager et le directeur de BU ; statut "a_envoyer", puis "envoye" ou "erreur" (mis par le site)
   params.gestion [ noms ]  qui gère les arrivées (défaut GESTION_DEPART) ; les autres personnes ayant accès voient la vue manager ou ressource
   access   [ e-mails ]   qui voit et modifie la page (en plus du propriétaire) : réglé par le site, jamais écrit par la page
   Rien de calculé n'est enregistré. */
export const EMPTY_ONB = { arrivees: {}, taches: {}, params: { alerteJ: 7 }, access: [] };
export const PHASES = [["avant", "Avant l'arrivée"], ["j1", "Premier jour"], ["s1", "Première semaine"], ["m1", "Premier mois"], ["essai", "Fin de période d'essai"]];
export const RESPONSABLES = [["rh", "RH"], ["manager", "Manager"], ["it", "Informatique"], ["sg", "Services généraux"], ["parrain", "Parrain ou marraine"], ["direction", "Directeur de BU"]];
export const CONTRATS = [["cdi", "CDI"], ["cdd", "CDD"], ["alternance", "Alternance"], ["stage", "Stage"], ["interim", "Intérim"]];
const RESP_LABEL = Object.fromEntries(RESPONSABLES), CT_LABEL = Object.fromEntries(CONTRATS);
const TYPES = [["tache", "Tâche"], ["entretien", "Entretien"]], TYPE_LABEL = Object.fromEntries(TYPES);
// étapes du parcours ; « interne » = vue par le manager et les RH seulement
const ETAPES = [
  { id: "prep", l: "Côté RH et manager", court: "RH", obj: "Préparer l'arrivée et organiser le parcours", interne: true },
  { id: "accueil", l: "Accueil et fondations", obj: "Comprendre l'entreprise, ses valeurs et son fonctionnement global" },
  { id: "immersion", l: "Immersion métier et organisation", obj: "Comprendre les interactions entre services" },
  { id: "appropriation", l: "Appropriation et responsabilisation", obj: "Prendre son poste en main et monter en compétence" },
  { id: "etonnement", l: "Rapport d'étonnement", obj: "Partager son regard neuf pour aider l'équipe à progresser" },
];
const ETAPE_L = Object.fromEntries(ETAPES.map(e => [e.id, e.l]));
// catégories de tâches du parcours type : [id, étape, libellé]
const CATS = [["prep", "prep", "Préparation"], ["accueil", "accueil", "Accueil"], ["rh", "accueil", "RH"],
  ["points", "immersion", "Points clés"], ["poste", "appropriation", "Prise de poste"]];
const PHASE_ETAPE = { avant: "prep", j1: "accueil", s1: "immersion", m1: "immersion", essai: "appropriation" };
const etapeOf = t => (t.etape && t.etape !== "etonnement" && ETAPES.some(e => e.id === t.etape) ? t.etape : PHASE_ETAPE[t.phase] || "accueil");
const catOf = t => { const e = etapeOf(t), c = CATS.find(x => x[0] === t.cat && x[1] === e); return c ? c[0] : (CATS.find(x => x[1] === e) || CATS[1])[0]; };
const phaseFor = (etape, j) => (etape === "prep" ? "avant" : etape === "accueil" ? "j1" : etape === "immersion" ? (j <= 7 ? "s1" : "m1") : "essai");
// parcours de départ, à adapter dans l'onglet Parcours
export const PARCOURS_DEPART = [
  ["t01", "prep", "prep", "rh", -15, "Contrat signé et DPAE faite"], ["t02", "prep", "prep", "rh", -10, "Rendez-vous médecine du travail demandé"],
  ["t03", "prep", "prep", "it", -5, "Compte Google et ordinateur prêts"], ["t04", "prep", "prep", "sg", -5, "Badge, vestiaire et EPI prêts"],
  ["t05", "prep", "prep", "manager", -3, "Parrain ou marraine désigné"], ["t09", "prep", "prep", "manager", 5, "Rencontres et formations planifiées"],
  ["t06", "accueil", "accueil", "manager", 0, "Accueil et présentation de l'équipe"], ["t13", "accueil", "accueil", "manager", 0, "Présentation des locaux et welcome tour"],
  ["t14", "accueil", "accueil", "it", 0, "Remise du matériel et accès informatiques"], ["t07", "accueil", "accueil", "rh", 0, "Rencontre RH et livret d'accueil"],
  ["t08", "accueil", "accueil", "sg", 0, "Accueil sécurité et visite du site"],
  ["t19", "accueil", "rh", "rh", 0, "Documents administratifs"], ["t21", "accueil", "rh", "rh", 0, "Contrat"],
  ["t22", "accueil", "rh", "rh", 5, "Mutuelle"], ["t23", "accueil", "rh", "rh", 5, "Prévoyance"],
  ["t24", "accueil", "rh", "rh", 5, "Visa ou passeport talent, si concerné"], ["t25", "accueil", "rh", "rh", 5, "Autorisation de droit à l'image"],
  ["t26", "accueil", "rh", "rh", 5, "Règlement intérieur"], ["t27", "accueil", "rh", "rh", 5, "Organigramme"], ["t28", "accueil", "rh", "rh", 5, "Payfit"],
  ["t29", "accueil", "rh", "rh", 30, "Médecine du travail"], ["t30", "accueil", "rh", "rh", 5, "Absences : congés payés et RTT"],
  ["t10", "immersion", "points", "parrain", 5, "Point de fin de première semaine", "entretien"],
  ["t20", "immersion", "points", "direction", 21, "Point avec le directeur de BU", "entretien"],
  ["t11", "immersion", "points", "manager", 30, "Entretien de fin de premier mois", "entretien"],
  ["t31", "appropriation", "poste", "manager", 30, "Objectifs du poste fixés avec le manager"],
  ["t12", "appropriation", "poste", "rh", 60, "Entretien de fin de période d'essai", "entretien"],
].map(([id, etape, cat, resp, j, l, type = "tache"], i) => ({ id, l, etape, cat, phase: phaseFor(etape, j), resp, j, ordre: i, type }));
// listes proposées pour chaque arrivée (modifiables dans la fiche)
const FORMATIONS_DEPART = [["Qualité HSE", "QHSE"], ["Formation au poste", "Manager"], ["Outils numériques (Google, Cockpit)", "Informatique"]];
// matériel : suggestions pour le manager (la ressource ne coche que ce que le manager a retenu)
const MATERIEL_SUGG = [["Ordinateur", "Informatique"], ["Boîte mail", "Informatique"], ["Badge", "Services généraux"], ["Téléphone", "Informatique"],
  ["Carte bancaire", "Comptabilité"], ["Écran et accessoires", "Informatique"], ["EPI", "Services généraux"], ["Véhicule de service", "Services généraux"]].map(([l, qui]) => ({ l, qui }));
const MATERIEL_DEPART = ["Ordinateur", "Boîte mail", "Badge"];
const SERVICES_DEPART = [["Direction", "DGD / PDG"], ["Sales & EPC", "Sales & EPC"], ["Back office", "Comptabilité / RH"], ["ORC", "Production"]];
// rapport d'étonnement : choix (questions fermées) + précisions
const ETONNEMENT_Q = [
  { id: "q1", l: "Accueil et intégration : comment évaluez-vous votre arrivée (matériel et accès, RH, accueil par l'équipe) ?", choix: ["Très satisfaisant", "Satisfaisant", "À améliorer", "Insuffisant"] },
  { id: "q2", l: "Poste : vos missions et objectifs sont-ils clairs et conformes à ce qui vous avait été présenté au recrutement ?", choix: ["Oui", "En partie", "Non"] },
  { id: "q3", l: "Immersion : les rencontres avec les services vous ont-elles permis de comprendre le fonctionnement de l'entreprise et d'identifier vos interlocuteurs clés ? Lesquelles vous ont le plus apporté ?", choix: ["Oui", "Partiellement", "Non"] },
  { id: "q4", l: "Regard neuf : qu'est-ce qui vous a le plus surpris, positivement comme négativement ?" },
  { id: "q5", l: "Améliorations : quels sont les 3 points (organisation, processus, outils, communication) à améliorer en priorité ?" },
  { id: "q6", l: "Ressenti et suite : comment vous sentez-vous aujourd'hui, et de quoi avez-vous besoin pour la suite (formation, outils, point avec manager, RH ou direction) ?", choix: ["Très bien", "Bien", "Mitigé", "En difficulté"] },
];
const MAX_REP = 2000;
const CHEERS = ["Bien joué", "Validé", "Un pas de plus", "Bravo", "Parfait"];

const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const todayIso = () => iso(new Date());
const addDays = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };
const daysBetween = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
// v791 (maquette v791) : une date s'écrit en mots (« 12 nov. », l'année hors année en cours)
const MOIS3 = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const fd = s => { if (!s || String(s).length < 10) return "—"; const y = +String(s).slice(0, 4), m = +String(s).slice(5, 7), d = +String(s).slice(8, 10); if (!y || !m || !d) return "—"; return d + " " + MOIS3[m - 1] + (y !== new Date().getFullYear() ? " " + y : ""); };
const newId = () => "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const okDate = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));
const norm = s => String(s || "").trim().toLowerCase();
const isEntretien = t => t.type === "entretien";

// liste des tâches du parcours, triée par étape, catégorie puis rang (parcours de départ tant que rien n'est enregistré)
export function tachesOf(doc) {
  const T0 = Object.entries((doc && doc.taches) || {}).map(([id, t]) => ({ ...t, id }));
  const L = T0.length ? T0 : PARCOURS_DEPART, ei = t => ETAPES.findIndex(e => e.id === etapeOf(t)), ci = t => CATS.findIndex(c => c[0] === catOf(t));
  return [...L].sort((a, b) => ei(a) - ei(b) || ci(a) - ci(b) || (a.ordre || 0) - (b.ordre || 0) || String(a.l).localeCompare(String(b.l), "fr"));
}
// échéance et état d'une tâche pour une arrivée : fait, nc (non concernée), retard, bientot, afaire, sansdate
export function tacheState(a, t, today = todayIso(), alerteJ = 7) {
  const done = (a.done || {})[t.id], q = (a.quand || {})[t.id], ech = okDate(q) ? q : okDate(a.arrivee) ? addDays(a.arrivee, Number(t.j) || 0) : "";
  if ((a.na || {})[t.id]) return { st: "nc", ech, done: null };
  if (done) return { st: "fait", ech, done };
  if (!ech) return { st: "sansdate", ech, done: null };
  const k = daysBetween(today, ech);
  return { st: k < 0 ? "retard" : k <= alerteJ ? "bientot" : "afaire", ech, done: null, k };
}
// avancement des tâches du parcours d'une arrivée : comptées (hors non concernées), faites, en retard, prochaine à faire
export function etatArrivee(a, taches, today = todayIso(), alerteJ = 7) {
  const L = taches.map(t => ({ t, ...tacheState(a, t, today, alerteJ) })).filter(x => x.st !== "nc");
  const faits = L.filter(x => x.st === "fait").length, retard = L.filter(x => x.st === "retard").length;
  const next = L.filter(x => x.st !== "fait").sort((x, y) => String(x.ech || "9").localeCompare(String(y.ech || "9")))[0] || null;
  const fini = L.length > 0 && faits === L.length;
  return { total: L.length, faits, retard, next, fini, pct: L.length ? Math.round(faits * 100 / L.length) : 0 };
}
// éléments d'une liste propre à l'arrivée (rencontres, formations), dans l'ordre
const listOf = (a, f, pred) => Object.entries(a[f] || {}).map(([id, x]) => ({ ...x, id })).filter(pred || (() => true))
  .sort((x, y) => (x.ordre || 0) - (y.ordre || 0) || String(x.l || x.qui || "").localeCompare(String(y.l || y.qui || ""), "fr"));
// avancement d'une étape : tâches (hors non concernées), rencontres, formations, rapport remis
function stepItems(a, taches, etape) {
  const L = [];
  taches.forEach(t => { if (etapeOf(t) === etape && !(a.na || {})[t.id]) L.push(!!(a.done || {})[t.id]); });
  if (etape === "accueil") listOf(a, "materiel").forEach(m => L.push(!!m.valideLe));
  if (etape === "immersion") listOf(a, "rencontres").forEach(r => L.push(!!r.valideLe));
  if (etape === "appropriation") listOf(a, "formations").forEach(f => L.push(!!f.valideLe));
  if (etape === "etonnement") L.push(!!(a.etonnement || {}).envoyeLe);
  const done = L.filter(Boolean).length;
  return { total: L.length, done, fini: L.length > 0 && done === L.length, pct: L.length ? Math.round(done * 100 / L.length) : 0 };
}
function progres(a, taches, interne = true) {
  let total = 0, done = 0;
  ETAPES.forEach(e => { if (e.interne && !interne) return; const p = stepItems(a, taches, e.id); total += p.total; done += p.done; });
  return { total, done, pct: total ? Math.round(done * 100 / total) : 0, fini: total > 0 && done === total };
}
const etapeEnCours = (a, taches) => ETAPES.find(e => !e.interne && !stepItems(a, taches, e.id).fini) || null;
// état du rapport d'étonnement : à remplir, brouillon, en retard, remis
const RAP_TXT = { afaire: "À remplir", brouillon: "Brouillon", retard: "En retard", envoye: "Remis" };
function etonnementState(a, today, etonJ = 30, alerteJ = 7) {
  const e = a.etonnement || {}, ech = okDate(a.arrivee) ? addDays(a.arrivee, etonJ) : "";
  if (e.envoyeLe) return { st: "envoye", txt: "Remis le " + fd(String(e.envoyeLe).slice(0, 10)), tone: "ok", ech };
  const started = Object.values(e.r || {}).some(v => String(v || "").trim()) || Object.values(e.c || {}).some(Boolean);
  if (ech && ech < today) return { st: "retard", txt: started ? "Brouillon en retard" : "En retard", tone: "bad", ech };
  const soon = ech && daysBetween(today, ech) <= alerteJ;
  return { st: started ? "brouillon" : "afaire", txt: started ? "Brouillon" : "À remplir", tone: soon ? "warn" : "", ech };
}
const formationsDepart = () => FORMATIONS_DEPART.map(([l, avec]) => ({ l, avec }));
const materielDepart = () => MATERIEL_SUGG.filter(m => MATERIEL_DEPART.includes(m.l)).map(m => ({ ...m }));
const servicesDepart = () => SERVICES_DEPART.map(([bu, service]) => ({ type: "service", qui: "", bu, service }));
// écritures sur une arrivée (fiche du manager et page de l'arrivant)
function arrOps(a, api, me) {
  const save = patch => { const n = { ...a, ...patch }; delete n.id; return api.put("arrivees", a.id, n); };
  const setIn = (f, k, v) => { const m = { ...(a[f] || {}) }; if (v === "" || v == null || v === false) delete m[k]; else m[k] = v; return save({ [f]: m }); };
  const toggleDone = t => setIn("done", t.id, (a.done || {})[t.id] ? null : { at: new Date().toISOString(), by: me || "" });
  const putL = (f, id, patch) => { const m = { ...(a[f] || {}) }; m[id] = { ...(m[id] || {}), ...patch }; return save({ [f]: m }); };
  const validL = (f, x) => { const m = { ...(a[f] || {}) }, y = { ...(m[x.id] || {}) };
    if (y.valideLe) { delete y.valideLe; delete y.valideePar; } else { y.valideLe = new Date().toISOString(); y.valideePar = me || ""; }
    m[x.id] = y; return save({ [f]: m }); };
  const addL = (f, o) => putL(f, newId(), { ...o, ordre: Object.keys(a[f] || {}).length });
  const addMany = (f, L) => { const m = { ...(a[f] || {}) }; let n = Object.keys(m).length; L.forEach((o, i) => { m[newId() + i] = { ...o, ordre: n++ }; }); return save({ [f]: m }); };
  return { save, setIn, toggleDone, putL, delL: (f, id) => setIn(f, id, null), validL, addL, addMany };
}

const TABS = [["arrivees", "Arrivées"], ["parcours", "Parcours"], ["orga", "Organigramme"], ["reglages", "Réglages"]]; // v646 : organigramme
// v791 : un statut s'écrit en mot dans sa couleur (point ou coche devant), sans fond ; seul un retard est rouge
const pill = tone => ({ display: "inline-flex", alignItems: "center", gap: 5, padding: "2px 0", fontSize: FZF.xs, fontWeight: 500, whiteSpace: "nowrap", background: "transparent",
  color: tone === "bad" ? T.red600 : tone === "warn" ? T.amber600 : tone === "ok" ? T.emerald600 : T.ink700 });
const Dot = ({ c, late }) => late ? <span aria-hidden="true" style={{ display: "inline-flex", color: c, flexShrink: 0 }}><NavIcon name="clock" size={12} /></span> : <span aria-hidden="true" style={{ width: 7, height: 7, flexShrink: 0, display: "inline-block", background: c, borderRadius: 999 }} />; // v794 : retard = horloge
const tableTh = (o = {}) => ({ textAlign: o.num ? "right" : "left", fontFamily: T.font, fontSize: 12, fontWeight: 600, color: T.ink500, padding: "6px 8px", borderBottom: "1px solid " + T.line, whiteSpace: "nowrap", verticalAlign: "bottom", background: T.card, ...(o.sticky ? { position: "sticky", top: 0, zIndex: 1 } : null) });
const tdS = (o = {}) => ({ padding: "6px 8px", borderBottom: "1px solid " + T.line, fontSize: FZF.sm, color: T.ink900, height: 36, verticalAlign: "middle", textAlign: o.num ? "right" : "left", fontVariantNumeric: "tabular-nums" });
const card = () => ({ background: T.card, border: "1px solid " + T.line, borderRadius: 12, padding: 14, minWidth: 0, boxSizing: "border-box" }); // v791 : un bloc de page porte un filet, pas d'ombre (V728)
// v718 (audit D2) : mêmes valeurs que le bouton commun du site (btn(variante) de theme.js : 34 px, rayon 8, graisse 600)
const bt = (kind = "sec") => ({ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, boxSizing: "border-box", border: "1px solid " + (kind === "pri" ? T.ink900 : kind === "ghost" ? "transparent" : T.line), background: kind === "pri" ? T.ink900 : kind === "ghost" ? "transparent" : T.card,
  color: kind === "pri" ? T.card : kind === "danger" ? T.red600 : kind === "ghost" ? T.ink700 : T.ink900, borderRadius: 8, padding: "0 14px", minHeight: 34, fontSize: FZF.sm, fontWeight: 600, cursor: "pointer", fontFamily: T.font });
const inp = () => ({ border: "1px solid " + T.line, borderRadius: 8, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZF.sm, padding: "6px 8px", minHeight: 32, boxSizing: "border-box", width: "100%" });
const dateInp = () => ({ ...inp(), fontFamily: T.fontMono, fontSize: FZF.xs });
const lab = () => ({ display: "flex", flexDirection: "column", gap: 4, fontSize: FZF.xs, color: T.ink500, minWidth: 0 }); // v691 : lu au rendu (clair / sombre)
const srOnly = { position: "absolute", left: -9999 };
// v850 (lot 9 téléphone) : au téléphone (≤ 700 px), les tableaux de la page passent en cartes (garde typeof window, comme plus bas)
const PHONE_Q = "(max-width: 700px)";
const phoneNow = () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia(PHONE_Q).matches : false);
function usePhone() {
  const [p, setP] = useState(phoneNow);
  useEffect(() => { if (typeof window === "undefined" || !window.matchMedia) return undefined; const m = window.matchMedia(PHONE_Q), on = () => setP(m.matches);
    if (m.addEventListener) m.addEventListener("change", on); else m.addListener(on);
    return () => { if (m.removeEventListener) m.removeEventListener("change", on); else m.removeListener(on); }; }, []);
  return p;
}
const phCardS = () => ({ background: T.card, border: "1px solid " + T.line, borderRadius: 12, padding: "10px 12px", boxSizing: "border-box", width: "100%" });
const h2 = () => ({ fontFamily: T.fontDisplay, fontSize: FZF.md, fontWeight: 500, color: T.ink900 });
const small = () => ({ margin: 0, fontSize: FZF.sm, color: T.ink700 });
const mono = () => ({ fontSize: FZF.sm, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }); // v791 : dates en mots (plus de police à chasse fixe)

// animations (coupées si le poste demande moins de mouvement)
const FX_CSS = "@keyframes onbPop{0%{transform:scale(0) rotate(-25deg)}55%{transform:scale(1.55) rotate(8deg)}75%{transform:scale(.9) rotate(-3deg)}100%{transform:scale(1) rotate(0)}}"
  + "@keyframes onbBox{0%{transform:scale(1)}30%{transform:scale(.78)}65%{transform:scale(1.22)}100%{transform:scale(1)}}"
  + "@keyframes onbGlow{0%{box-shadow:0 0 0 0 var(--g)}100%{box-shadow:0 0 0 14px transparent}}"
  + "@keyframes onbRing{0%{transform:translate(-50%,-50%) scale(.3);opacity:1}100%{transform:translate(-50%,-50%) scale(var(--s));opacity:0}}"
  + "@keyframes onbBurst{0%{transform:translate(0,0) rotate(0) scale(.6);opacity:1}55%{transform:translate(var(--dx),var(--dy)) rotate(var(--r)) scale(1);opacity:1}100%{transform:translate(calc(var(--dx) * 1.15),calc(var(--dy) + 70px)) rotate(calc(var(--r) * 2)) scale(.7);opacity:0}}"
  + "@keyframes onbFall{0%{transform:translate(0,-30px) rotate(0);opacity:1}25%{transform:translate(var(--sx),25vh) rotate(calc(var(--r) * .5))}50%{transform:translate(calc(var(--sx) * -1),55vh) rotate(var(--r))}85%{opacity:1}100%{transform:translate(var(--sx),108vh) rotate(calc(var(--r) * 1.6));opacity:0}}"
  + "@keyframes onbRise{0%{transform:translate(-50%,6px) scale(.5);opacity:0}18%{transform:translate(-50%,-14px) scale(1.12);opacity:1}30%{transform:translate(-50%,-14px) scale(1)}80%{opacity:1}100%{transform:translate(-50%,-52px) scale(.95);opacity:0}}"
  + "@keyframes onbFlashA{0%{background:var(--fl)}70%{background:var(--fl)}100%{background:transparent}}"
  + "@keyframes onbFlashB{0%{background:var(--fl)}70%{background:var(--fl)}100%{background:transparent}}"
  + "@keyframes onbBump{0%{transform:scale(1)}40%{transform:scale(1.35)}100%{transform:scale(1)}}"
  + "@keyframes onbPulse{0%{transform:scale(1)}35%{transform:scale(1.1)}100%{transform:scale(1)}}"
  + "@keyframes onbToast{0%{transform:translate(-50%,40px) scale(.85);opacity:0}8%{transform:translate(-50%,-6px) scale(1.04);opacity:1}14%{transform:translate(-50%,0) scale(1)}90%{transform:translate(-50%,0);opacity:1}100%{transform:translate(-50%,10px);opacity:0}}"
  + "@keyframes onbGlowCard{0%{box-shadow:0 0 0 0 var(--g)}25%{box-shadow:0 0 0 4px var(--g)}100%{box-shadow:0 0 0 0 transparent}}"
  + "@keyframes onbSweep{0%{transform:translateX(-110%)}100%{transform:translateX(110%)}}"
  + "@keyframes onbStamp{0%{transform:scale(2.6) rotate(-18deg);opacity:0}16%{transform:scale(.9) rotate(-5deg);opacity:1}24%{transform:scale(1.06) rotate(-7deg)}32%{transform:scale(1) rotate(-6deg)}82%{transform:scale(1) rotate(-6deg);opacity:1}100%{transform:scale(.96) rotate(-6deg);opacity:0}}"
  + ":is(input,select).onb-q.onb-q.onb-q[style][style]{border-color:transparent!important;background:transparent!important}:is(input,select).onb-q.onb-q.onb-q[style][style]:is(:hover,:focus){border-color:rgba(128,128,128,.55)!important}"
  + "@media (prefers-reduced-motion: reduce){.onb-fx{display:none!important}.onb-anim{animation:none!important;transition:none!important}}";
// effets de validation : onde, gerbe de confettis et message sur la case ; pluie de confettis et bandeau quand une étape se termine
function Fx({ fx }) {
  if (!fx) return null;
  const cols = [T.emerald600, T.amber600, T.teal600], n = fx.big ? 48 : 30, dist = fx.big ? 220 : 120;
  const parts = fx.mid ? Array.from({ length: 44 }, (_, i) => { const kind = i % 3, sp = (fx.w || 400) * 0.9;
    return { dx: (((i * 37) % 44) / 43 - 0.5) * sp, dy: -(70 + ((i * 53) % 11) * 13), c: cols[i % 3], w: kind === 2 ? 4 : 9, h: kind === 2 ? 15 : kind === 1 ? 6 : 9, round: kind === 0, r: 200 + (i * 47) % 400, t: 1 + ((i * 17) % 7) / 10 }; })
    : Array.from({ length: n }, (_, i) => { const ang = (i / n) * Math.PI * 2 + (i % 4) * 0.25, d = dist * (0.45 + ((i * 37) % 11) / 18), kind = i % 3;
    return { dx: Math.cos(ang) * d, dy: Math.sin(ang) * d - (fx.big ? 70 : 30), c: cols[i % 3], w: kind === 2 ? 4 : fx.big ? 10 : 8, h: kind === 2 ? 14 : kind === 1 ? 5 : fx.big ? 10 : 8, round: kind === 0, r: 180 + (i * 53) % 360, t: 0.9 + ((i * 17) % 7) / 10 }; });
  const rain = fx.big ? Array.from({ length: 70 }, (_, i) => ({ x: ((i * 61) % 100), sx: 12 + (i * 13) % 40, c: cols[i % 3], w: i % 3 === 2 ? 4 : 9, h: i % 3 === 2 ? 16 : i % 3 === 1 ? 6 : 9, round: i % 3 === 0, r: 360 + (i * 47) % 540, t: 2.2 + ((i * 29) % 14) / 10, dl: ((i * 7) % 10) / 20 })) : [];
  return <>
    <div className="onb-fx" aria-hidden="true" style={{ position: "fixed", left: fx.x, top: fx.y, width: 0, height: 0, pointerEvents: "none", zIndex: 50 }}>
      {!fx.mid && [0, 1].map(i => <span key={fx.k + "r" + i} style={{ position: "absolute", left: 0, top: 0, width: 40, height: 40, borderRadius: 999, border: "3px solid " + (i ? T.teal600 : T.emerald600), "--s": fx.big ? 9 : 4 + i * 1.5,
        animation: "onbRing " + (0.7 + i * 0.25) + "s cubic-bezier(.2,.7,.3,1) " + i * 0.08 + "s forwards", opacity: 0 }} />)}
      {parts.map((p, i) => <span key={fx.k + "-" + i} style={{ position: "absolute", left: -p.w / 2, top: -p.h / 2, width: p.w, height: p.h, borderRadius: p.round ? 999 : 2, background: p.c,
        "--dx": p.dx + "px", "--dy": p.dy + "px", "--r": p.r + "deg", animation: "onbBurst " + p.t * (fx.big || fx.mid ? 1.5 : 1.1) + "s cubic-bezier(.15,.75,.35,1) forwards" }} />)}
      {fx.word && <span style={{ position: "absolute", left: 0, top: -26, whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 6, fontFamily: T.font, fontSize: FZF.sm, fontWeight: 600, color: T.emerald600,
        background: T.emerald100, border: "1px solid " + T.emerald600, borderRadius: 999, padding: "4px 12px", boxShadow: T.shadowFloat, animation: "onbRise 1.6s cubic-bezier(.2,.7,.3,1) forwards" }}><NavIcon name="check" size={14} />{fx.word}</span>}
    </div>
    {fx.big && <div className="onb-fx" aria-hidden="true" style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 49, overflow: "hidden" }}>
      {rain.map((p, i) => <span key={fx.k + "p" + i} style={{ position: "absolute", left: p.x + "%", top: 0, width: p.w, height: p.h, borderRadius: p.round ? 999 : 2, background: p.c, opacity: 0,
        "--sx": p.sx + "px", "--r": p.r + "deg", animation: "onbFall " + p.t + "s linear " + p.dl + "s forwards" }} />)}
    </div>}
    {fx.msg && <div role="status" className="onb-anim" style={{ position: "fixed", left: "50%", bottom: "calc(var(--e-bottom-safe, 0px) + 32px)", transform: "translateX(-50%)", zIndex: 51, background: T.ink900, color: T.card, borderRadius: 12, padding: "14px 20px",
      display: "flex", gap: 14, alignItems: "center", fontFamily: T.font, fontSize: FZF.lg, boxShadow: T.shadowFloat, animation: "onbToast " + (fx.big ? 4.2 : 3) + "s cubic-bezier(.2,.7,.3,1) forwards", maxWidth: "calc(100vw - 32px)", pointerEvents: "none" }}>
      <span className="onb-anim" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 40, height: 40, borderRadius: 999, background: T.emerald100, color: T.emerald600, flexShrink: 0, animation: "onbPop .7s ease-out .15s both" }}><NavIcon name="check" size={22} /></span>
      <span><b style={{ fontWeight: 600 }}>{fx.msg[0]}</b>{fx.msg[1] ? <span style={{ display: "block", fontSize: FZF.sm, opacity: 0.85 }}>{fx.msg[1]}</span> : null}</span></div>}
  </>;
}
// case « Validé » animée : la case se contracte puis rebondit, la coche tourne en grossissant, un halo s'étend
function Check({ on, onClick, label, disabled, why }) {
  return <button type="button" role="checkbox" aria-checked={!!on} aria-label={label} disabled={disabled} title={disabled ? why : undefined} onClick={onClick} className="onb-anim"
    style={{ width: 28, height: 28, minWidth: 28, borderRadius: 8, border: "2px solid " + (on ? T.emerald600 : T.ink500), background: on ? T.emerald600 : T.card, color: on ? inkOn(T.emerald600) : T.emerald600, display: "inline-flex",
      alignItems: "center", justifyContent: "center", cursor: disabled ? "not-allowed" : "pointer", padding: 0, opacity: disabled ? 0.5 : 1, transition: "background .2s, border-color .2s",
      "--g": T.emerald600, animation: on ? "onbBox .45s ease-out, onbGlow .7s ease-out" : "none" }}>
    {on && <span className="onb-anim" style={{ display: "inline-flex", animation: "onbPop .55s cubic-bezier(.2,.7,.3,1.4)" }}><NavIcon name="check" size={18} /></span>}</button>;
}
function Bar({ pct, tone }) {
  return <span aria-hidden="true" style={{ display: "inline-block", width: 90, height: 6, borderRadius: 4, background: T.surfaceAlt, overflow: "hidden", verticalAlign: "middle" }}>
    <span className="onb-anim" style={{ display: "block", height: "100%", width: pct + "%", background: tone === "bad" ? T.red600 : tone === "ok" ? T.emerald600 : T.teal600, transition: "width .6s cubic-bezier(.2,.7,.3,1)" }} /></span>;
}
function Ring({ pct }) {
  const R0 = 26, C = 2 * Math.PI * R0;
  return <svg width="68" height="68" viewBox="0 0 68 68" role="img" aria-label={pct + " % du parcours validé"} style={{ flexShrink: 0 }}>
    <circle cx="34" cy="34" r={R0} fill="none" stroke={T.surfaceAlt} strokeWidth="7" />
    <circle className="onb-anim" cx="34" cy="34" r={R0} fill="none" stroke={pct === 100 ? T.emerald600 : T.teal600} strokeWidth="7" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} transform="rotate(-90 34 34)" style={{ transition: "stroke-dashoffset .8s cubic-bezier(.2,.7,.3,1), stroke .3s" }} />
    <text x="34" y="39" textAnchor="middle" style={{ fontFamily: T.fontDisplay, fontSize: FZF.md, fontWeight: 600, fill: T.ink900, fontVariantNumeric: "tabular-nums" }}>{pct}%</text></svg>;
}
function Kpi({ l, v, tone, sub }) {
  return <div style={card()}><div style={{ fontSize: 12, color: T.ink500 }}>{l}</div>
    <div style={{ fontFamily: T.fontDisplay, fontSize: 28, fontWeight: 500, fontVariantNumeric: "tabular-nums", color: tone === "bad" && v ? T.red600 : T.ink900 }}>{v}</div>
    {sub && <div style={{ fontSize: FZF.xs, color: T.ink500 }}>{sub}</div>}</div>;
}
// en-tête de catégorie repliable : chevron, titre, compteur
function SecHead({ k, title, d, n, open, onToggle, info }) {
  const fini = n > 0 && d === n, [inf, setInf] = useState(false);
  return <><div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: open || inf ? 8 : 0 }}>
    <button type="button" aria-expanded={open} aria-controls={"onb-sec-" + k} onClick={onToggle} title={open ? "Replier" : "Déplier"}
      style={{ border: "none", background: "transparent", padding: "2px 4px 2px 0", display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer", minHeight: 28, color: T.ink900, fontFamily: T.font }}>
      <span className="onb-anim" style={{ display: "inline-flex", color: T.ink500, transform: open ? "rotate(90deg)" : "rotate(0deg)", transition: "transform .2s ease-out" }}><NavIcon name="arrow" size={14} /></span>
      <b style={h2()}>{title}</b></button>
    {n > 0 && <span className="onb-anim" key={d + "/" + n} style={{ ...pill(fini ? "ok" : ""), animation: d ? (fini ? "onbPop .6s ease-out" : "onbBump .45s ease-out") : "none" }}>{fini && <NavIcon name="check" size={12} />}{d} / {n}</span>}
    {info && <button type="button" onClick={() => setInf(v => !v)} aria-expanded={inf} aria-controls={"onb-info-" + k} aria-label={"À propos : " + title} title={inf ? "Masquer l'explication" : "Comment se passe ce moment"}
      style={{ width: 24, height: 24, minWidth: 24, borderRadius: 999, border: "1px solid " + T.teal600, background: inf ? T.teal600 : T.teal100, color: inf ? T.teal100 : T.teal600, fontFamily: T.fontDisplay, fontSize: FZF.sm, fontWeight: 600, fontStyle: "italic", cursor: "pointer", padding: 0, lineHeight: 1 }}>i</button>}
    {!open && n > 0 && !fini && <span style={{ fontSize: FZF.xs, color: T.ink500 }}>{n - d} à valider</span>}
  </div>
  {info && inf && <div id={"onb-info-" + k} role="note" className="onb-anim" style={{ background: T.teal100, border: "1px solid " + T.line, borderRadius: 8, padding: "10px 14px", marginBottom: 10, maxWidth: 760, display: "flex", flexDirection: "column", gap: 6, animation: "onbPulse .35s ease-out" }}>
    <b style={{ fontSize: FZF.sm, fontWeight: 600, color: T.ink900 }}>{info.titre}</b>
    {info.lignes.map((l, i) => <div key={i} style={{ display: "flex", gap: 8, fontSize: FZF.sm, color: T.ink700, lineHeight: 1.5 }}><span aria-hidden="true" style={{ color: T.teal600, fontWeight: 600 }}>·</span><span><b style={{ fontWeight: 600, color: T.ink900 }}>{l[0]}</b> {l[1]}</span></div>)}
  </div>}</>;
}
// explications des rencontres (bouton « i »)
const INFO_RENC = (autre) => ({ titre: autre ? "Rencontre avec un responsable de service" : "Rencontre avec un membre du service", lignes: [
  ["Durée :", "environ 30 minutes, en tête-à-tête."],
  ["Format :", "informel si vous le souhaitez, autour d'un café, d'un petit gâteau ou en marchant. Le but est d'échanger, pas de passer un entretien."],
  ["L'approche :", "apprendre à connaître la personne : son parcours, ses motivations, son rôle au quotidien et son ressenti chez ENOGIA."],
  autre ? ["Pour aller plus loin :", "si pertinent, demandez-lui ce que fait son service, comment il travaille avec le vôtre et à quelles occasions vous serez amenés à vous solliciter."]
    : ["Pour aller plus loin :", "si pertinent, demandez-lui sur quoi vous travaillerez ensemble et ses conseils pour bien démarrer."],
  ["Après :", "notez vos impressions dans la colonne prévue, elles servent aussi pour votre rapport d'étonnement."]] });
// état replié / déplié : choix de l'utilisateur, sinon déplié tant que la catégorie n'est pas finie (au premier affichage)
function useFold(fold, k, fini) { const [init] = useState(!fini); const open = fold.map[k] !== undefined ? fold.map[k] : init; return [open, () => fold.set(k, !open)]; }
// ligne qui s'illumine juste après une validation
const flashRow = (fl, id) => (fl && fl.id === id ? { "--fl": T.emerald100, animation: (fl.k % 2 ? "onbFlashA" : "onbFlashB") + " 1.4s ease-out" } : null);
// « Qui » par défaut d'une tâche : le nom du manager ou du parrain s'il est connu, sinon le rôle
const quiDef = (a, t) => (t.resp === "manager" && a.manager) || (t.resp === "parrain" && a.parrain) || RESP_LABEL[t.resp] || "";

// état d'avancement choisi : à faire, booké, en cours ; « fait » = case Validé cochée
const ETATS = [["afaire", "À faire"], ["booke", "Booké"], ["encours", "En cours"], ["fait", "Fait"]];
function EtatSelect({ v, onChange, disabled, why, label, title }) {
  // v791 (maquette v791, C1) : l'état s'écrit en point + mot, sans fond ; le menu s'ouvre au clic ; « Fait » suit la case Validé
  const ok = v === "fait", mid = v === "booke" || v === "encours", c = ok ? T.emerald600 : mid ? T.teal600 : T.ink500;
  return <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Dot c={c} />
    <select value={v} disabled={disabled} title={disabled ? why : title} aria-label={label} onChange={e => onChange(e.target.value, e)} className="onb-anim onb-q"
    style={{ border: "1px solid transparent", background: "transparent", color: ok ? T.emerald600 : T.ink900, borderRadius: 6, padding: "3px 4px", minHeight: 28, fontFamily: T.font, fontSize: FZF.sm, fontWeight: 500, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.6 : 1, animation: ok ? "onbBump .45s ease-out" : "none" }}>
    {ETATS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></span>;
}
// échéance proche ou dépassée, affichée à côté de l'élément (rien si fait ou sans date)
function dueOf(date, done, today, alerteJ) { if (done || !okDate(date)) return null; const k = daysBetween(today, date); return k < 0 ? { st: "retard", k } : k <= alerteJ ? { st: "bientot", k } : null; }
function DueBadge({ due }) {
  if (!due) return null;
  return <span className="onb-anim" style={{ ...pill(due.st === "retard" ? "bad" : "warn"), marginLeft: 8, verticalAlign: "middle", animation: "onbBump .5s ease-out" }}>
    {due.st === "retard" && <Dot c={T.red600} late />}{due.st === "retard" ? (due.k === -1 ? "En retard d'un jour" : "En retard de " + -due.k + " jours") : due.k === 0 ? "Bientôt : aujourd'hui" : "Bientôt : dans " + due.k + " j"}</span>;
}

// listes de choix tirées de l'équipe BU ORC (annuaire) : noms (manager, parrain, rencontres) et services
const ACRO = ["ORC", "MES", "SAV", "BU", "EPC", "RH", "HSE", "QHSE", "PDG", "DGD", "IT"];
const capsOnly = s => s === s.toUpperCase() && s !== s.toLowerCase();
// « JEAN-PAUL DUPONT » → « Jean-Paul Dupont » ; « CHEF DE PÔLE MES/SAV » → « Chef de pôle MES/SAV » (texte déjà en casse normale : inchangé)
const casseNom = s => { s = String(s || "").trim().replace(/\s+/g, " "); return capsOnly(s) ? s.toLowerCase().replace(/(^|[\s\-'’])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()) : s; };
const cassePoste = s => { s = String(s || "").trim().replace(/\s+/g, " "); if (!capsOnly(s)) return s;
  const l = s.toLowerCase().replace(/[\p{L}]+/gu, w => (ACRO.includes(w.toUpperCase()) ? w.toUpperCase() : w)); return l.charAt(0).toUpperCase() + l.slice(1); };
// pôles de la BU ORC, rattachés à leur responsable (dans l'ordre d'affichage)
const POLES = []; // v645 : vide dans le dépôt public (noms des responsables de pôle) ; sans pôle connu, l’équipe s’appelle « Équipe <responsable> »
const poleDe = nom => { const p = POLES.find(([n]) => norm(n) === norm(nom)); return p ? p[1] : "Équipe " + nom; };
const ordreService = v => { const i = POLES.findIndex(p => p[1] === v); return i < 0 ? (v === "Direction BU ORC" ? 99 : 50) : i; };
// équipe d'une personne : celle du responsable rattaché à la direction (personne sans manager) ; la direction elle-même : « Direction BU ORC »
function equipeOf(p, byNom) {
  if (!String(p.manager || "").trim()) return "Direction BU ORC";
  let cur = p; const vus = new Set();
  while (!vus.has(norm(cur.nom))) { vus.add(norm(cur.nom)); const m = byNom.get(norm(cur.manager));
    if (!m) return "Équipe " + cur.manager; if (!String(m.manager || "").trim()) return poleDe(cur.nom); cur = m; }
  return "";
}
// équipe BU ORC de départ (collaborateur, poste, manager) : sert tant que rien n'est enregistré dans la collection annuaire
// v645 : dépôt public — aucune liste de collègues dans le code (règle V238). L’équipe se colle dans Réglages › Annuaire (base protégée).
const EQUIPE_BU_ORC = [];
const equipeDepart = () => { const L = EQUIPE_BU_ORC.map(([n, p, m], i) => ({ id: "e" + String(i + 1).padStart(2, "0"), nom: casseNom(n), poste: cassePoste(p), bu: "BU ORC", manager: casseNom(m) }));
  const by = new Map(L.map(x => [norm(x.nom), x])); return L.map(x => ({ ...x, service: equipeOf(x, by) })); };
// qui gère les arrivées (créer, confirmer, supprimer, régler le parcours) : direction de BU et RH. Un prénom seul vaut pour « Prénom Nom »
const GESTION_DEPART = []; // v645 : se règle dans Réglages (params.gestion) — pas de nom dans le dépôt public ; le propriétaire gère toujours
const gestionOf = doc => (Array.isArray((doc.params || {}).gestion) ? doc.params.gestion : GESTION_DEPART);
const estDans = (me, L) => { const b = norm(me); return !!b && L.some(n => { const x = norm(n); return x && (x === b || (!x.includes(" ") && b.split(" ")[0] === x)); }); };
// adresse e-mail : celle saisie dans l'équipe BU ORC, sinon la forme prénom.nom@enogia.com (sans accents ; nom composé avec tiret, à vérifier)
const sansAccent = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const emailSuppose = nom => { const w = sansAccent(nom).toLowerCase().replace(/[^a-z\s-]/g, "").trim().split(/\s+/).filter(Boolean); return w.length > 1 ? w[0] + "." + w.slice(1).join("-") + "@enogia.com" : ""; };
const emailDe = (nom, annuaire) => { const p = annuaire.find(x => norm(x.nom) === norm(nom)); return String((p && p.email) || "").trim() || emailSuppose(nom); };
const dateLongue = s => (okDate(s) ? new Date(s + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "");
// mail de confirmation : au manager et au directeur de BU (personne de l'équipe BU ORC sans manager)
function mailConfirmation(a, annuaire, me) {
  const dirs = annuaire.filter(x => !String(x.manager || "").trim()).map(x => x.nom);
  const dest = [...new Set([a.manager, ...dirs].filter(Boolean))].map(n => ({ nom: n, email: emailDe(n, annuaire), role: dirs.some(d => norm(d) === norm(n)) ? "Directeur de BU" : "Manager" }));
  const prenom = String(a.manager || "").split(" ")[0];
  const objet = "Arrivée confirmée : " + (a.nom || "nouvelle ressource") + (a.poste ? ", " + a.poste : "") + (okDate(a.arrivee) ? ", le " + fd(a.arrivee) : "");
  const texte = ["Bonjour" + (prenom ? " " + prenom : "") + ",", "",
    "L'arrivée de " + (a.nom || "la nouvelle ressource") + (a.poste ? " (" + a.poste + (CT_LABEL[a.contrat] ? ", " + CT_LABEL[a.contrat] : "") + ")" : "") + (a.service ? " au sein du " + a.service : "") + " est confirmée" + (okDate(a.arrivee) ? " pour le " + dateLongue(a.arrivee) : "") + ".",
    "L'offre d'embauche a été approuvée" + (a.offre && okDate(a.offre.le) ? " le " + fd(a.offre.le) : "") + ".",
    "", "Manager : " + (a.manager || "à désigner"), "Parrain ou marraine : " + (a.parrain || "à désigner"), "",
    "Son parcours d'intégration est ouvert dans le Cockpit, page Onboarding RH : vous pouvez dès maintenant préparer son matériel, ses rencontres et ses formations.", "",
    "Confirmé par " + (me || "la RH") + " le " + fd(todayIso()) + "."].join("\n");
  return { dest, objet, texte };
}
// une arrivée est « en préparation » jusqu'à sa confirmation (absent = confirmée, pour les arrivées créées avant ce réglage)
const confirmee = a => a.statut !== "brouillon";
const annuaireOf = doc => { const E = Object.entries((doc && doc.annuaire) || {}).map(([id, x]) => ({ ...x, id }));
  return (E.length ? E : equipeDepart()).sort((x, y) => String(x.nom || "").localeCompare(String(y.nom || ""), "fr")); };
function Choix({ annuaire }) {
  const svc = [...new Set(annuaire.map(x => String(x.service || "").trim()).filter(Boolean))].sort((x, y) => x.localeCompare(y, "fr"));
  return <>
    <datalist id="onb-dl-noms">{annuaire.filter(x => x.nom).map(x => <option key={x.id} value={x.nom}>{[x.poste, x.service].filter(Boolean).join(" · ")}</option>)}</datalist>
    <datalist id="onb-dl-managers">{[...new Set(annuaire.map(x => x.manager).filter(Boolean))].sort((x, y) => x.localeCompare(y, "fr")).map(v => { const p = annuaire.find(x => norm(x.nom) === norm(v));
      return <option key={v} value={v}>{p ? [p.poste, p.service].filter(Boolean).join(" · ") : ""}</option>; })}</datalist>
    <datalist id="onb-dl-services">{svc.map(v => <option key={v} value={v} />)}</datalist></>;
}

// fin de bloc : message propre à chaque bloc, tampon « Bloc terminé », reflet et halo sur la carte
const BLOC_MSG = { prep: "Tout est prêt pour accueillir la ressource", accueil: "Bienvenue officiellement dans l'équipe", materiel: "Vous voilà bien équipé",
  rh: "Dossier administratif complet", points: "Tous les points clés sont faits", poste: "Le poste est bien en main",
  "renc-equipe": "Vous connaissez maintenant toute l'équipe", "renc-service": "Le tour des services est bouclé", formations: "Parcours formation validé" };
const blocCard = (flash, k) => ({ ...card(), position: "relative", overflow: "hidden", ...(flash && flash.blk === k ? { "--g": T.emerald600, animation: "onbGlowCard 1.8s ease-out" } : null) });
function BlocStamp({ flash, k }) {
  if (!flash || flash.blk !== k) return null;
  return <span key={flash.k}>
    <span className="onb-fx" aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 1, background: "linear-gradient(100deg, transparent 25%, " + T.emerald100 + " 50%, transparent 75%)", transform: "translateX(-110%)", animation: "onbSweep 1.2s ease-out .1s forwards" }} />
    <span className="onb-fx" aria-hidden="true" style={{ position: "absolute", top: 8, right: 16, zIndex: 2, pointerEvents: "none", border: "3px solid " + T.emerald600, color: T.emerald600, background: T.card, borderRadius: 8, padding: "4px 12px",
      display: "flex", flexDirection: "column", alignItems: "center", fontFamily: T.fontDisplay, opacity: 0, animation: "onbStamp 3s cubic-bezier(.2,.7,.3,1) .15s forwards", boxShadow: T.shadowFloat }}>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: FZF.lg, fontWeight: 600 }}><NavIcon name="check" size={18} />Bloc terminé</span>
      <span style={{ fontSize: FZF.xs, fontWeight: 500, fontFamily: T.font }}>{BLOC_MSG[k] || "Bravo"}</span></span></span>;
}

// une catégorie de tâches du parcours type : validé, élément, qui, quand, état, commentaire
function TaskSection({ k, title, L, a, ops, canEdit, manager, alerteJ, onCheck, onEtat, flash, fold }) {
  const today = todayIso(), act = L.filter(t => !(a.na || {})[t.id]), d = act.filter(t => (a.done || {})[t.id]).length;
  const [open, toggle] = useFold(fold, k, act.length > 0 && d === act.length);
  return <div data-onb-card={k} style={blocCard(flash, k)}><BlocStamp flash={flash} k={k} /><SecHead k={k} title={title} d={d} n={act.length} open={open} onToggle={toggle} />
    {open && <div id={"onb-sec-" + k} style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", minWidth: manager ? 900 : 780 }}>
      <thead><tr><th style={{ ...tableTh(), width: 56 }}>Validé</th><th style={tableTh()}>Élément</th><th style={{ ...tableTh(), width: 170 }}>Qui</th>
        <th style={{ ...tableTh(), width: 150 }}>Quand</th><th style={{ ...tableTh(), width: 110 }}>État</th><th style={{ ...tableTh(), width: "24%" }}>Commentaire</th>
        {manager && <th style={{ ...tableTh(), width: 120 }}><span style={srOnly}>Concerné</span></th>}</tr></thead>
      <tbody>{L.map(t => { const s = tacheState(a, t, today, alerteJ), nc = s.st === "nc", fait = s.st === "fait", auto = okDate(a.arrivee) ? addDays(a.arrivee, Number(t.j) || 0) : "";
        const com = (a.com || {})[t.id] || "", qui = (a.qui || {})[t.id] || "", qd = quiDef(a, t);
        return <tr key={t.id} className="onb-anim e-act-scope" style={{ opacity: nc ? 0.55 : 1, ...flashRow(flash, t.id) }}>
          <td style={tdS()}><Check on={fait} disabled={!canEdit || nc} why={nc ? "Non concerné" : "Lecture seule"} label={"Validé : " + t.l} onClick={ev => onCheck(t, ev)} /></td>
          <td style={{ ...tdS(), color: fait ? T.ink700 : T.ink900 }}>{t.l}{isEntretien(t) && <span style={{ ...pill(""), marginLeft: 6 }}>Entretien</span>}{!nc && <DueBadge due={dueOf(s.ech, fait, today, alerteJ)} />}</td>
          <td style={tdS()}>{canEdit && !nc ? <input defaultValue={qui} key={qui} placeholder={qd} maxLength={80} aria-label={"Qui : " + t.l} onBlur={e => { const v = e.target.value.trim(); if (v !== qui) ops.setIn("qui", t.id, v); }} className="onb-q" style={{ ...inp(), color: T.ink700 }} />
            : <span style={{ color: T.ink700 }}>{qui || qd || "—"}</span>}</td>
          <td style={tdS()}>{canEdit && !nc && !fait ? <input type="date" value={s.ech || ""} aria-label={"Quand : " + t.l} onChange={e => ops.setIn("quand", t.id, e.target.value && e.target.value !== auto ? e.target.value : null)} style={dateInp()} /> : <span style={mono()}>{fd(s.ech)}</span>}</td>
          <td style={tdS()}>{nc ? <span style={pill("")}>Non concerné</span> : <EtatSelect v={fait ? "fait" : (a.etat || {})[t.id] || "afaire"} disabled={!canEdit} why="Lecture seule" label={"État : " + t.l}
            title={fait && s.done && s.done.at ? "Fait le " + fd(s.done.at.slice(0, 10)) + (s.done.by ? " par " + s.done.by : "") : undefined} onChange={(v, ev) => onEtat(t, v, ev)} />}</td>
          <td style={tdS()}>{canEdit ? <input defaultValue={com} key={com} maxLength={300} aria-label={"Commentaire : " + t.l} onBlur={e => { const v = e.target.value.trim(); if (v !== com) ops.setIn("com", t.id, v); }} style={inp()} /> : <span style={{ color: T.ink700 }}>{com}</span>}</td>
          {manager && <td style={{ ...tdS(), textAlign: "right" }}>{canEdit && <button type="button" className={nc ? undefined : "e-act"} onClick={() => ops.setIn("na", t.id, nc ? null : true)} style={{ ...bt("ghost"), fontSize: FZF.xs, minHeight: 24, padding: "2px 6px" }}>{nc ? "Concerné" : "Non concerné"}</button>}</td>}
        </tr>; })}</tbody></table></div>}</div>;
}

// liste propre à l'arrivée (matériel, rencontres, formations) : validé, colonnes libres, retrait confirmé.
// canManage = ajouter, retirer et renommer (colonnes « admin ») ; canEdit = cocher, dater, commenter. sugg = suggestions en un clic (gestion seulement)
function ListSection({ k, title, info, field, items, cols, ops, canEdit, canManage, onCheck, onEtat, alerteJ, addObj, addLabel, defaults, defaultsLabel, extras, sugg, empty, flash, fold }) {
  const [sure, setSure] = useState(null), d = items.filter(x => x.valideLe).length;
  const [open, toggle] = useFold(fold, k, items.length > 0 && d === items.length);
  const nameOf = x => x[cols[0].k] || addLabel;
  const left = (sugg || []).filter(s => !items.some(x => norm(x.l) === norm(s.l)));
  return <div data-onb-card={k} style={blocCard(flash, k)}><BlocStamp flash={flash} k={k} /><SecHead k={k} title={title} d={d} n={items.length} open={open} onToggle={toggle} info={info} />
    {open && <div id={"onb-sec-" + k}>
      {items.length ? <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", minWidth: 140 * cols.length + 280 }}>
        <thead><tr><th style={{ ...tableTh(), width: 56 }}>Validé</th>{cols.map(c => [<th key={c.k} style={{ ...tableTh(), width: c.w }}>{c.l}</th>, c.type === "date" && <th key="etat" style={{ ...tableTh(), width: 120 }}>État</th>])}
          {canManage && <th style={{ ...tableTh(), width: 48 }}><span style={srOnly}>Retirer</span></th>}</tr></thead>
        <tbody>{items.map(x => <tr key={x.id} className="onb-anim" style={flashRow(flash, x.id) || undefined}>
          <td style={tdS()}><Check on={!!x.valideLe} disabled={!canEdit} why="Lecture seule" label={"Validé : " + nameOf(x)} onClick={ev => onCheck(x, ev)} /></td>
          {cols.map((c, ci) => { const v = x[c.k] || "", al = c.l + " : " + nameOf(x), ed = c.admin ? canManage : canEdit, due = ci === 0 ? dueOf(x.date, !!x.valideLe, todayIso(), alerteJ) : null;
            const etat = c.type === "date" && <td key="etat" style={tdS()}><EtatSelect v={x.valideLe ? "fait" : x.etat || "afaire"} disabled={!canEdit} why="Lecture seule" label={"État : " + nameOf(x)}
              title={x.valideLe ? "Fait le " + fd(String(x.valideLe).slice(0, 10)) + (x.valideePar ? " par " + x.valideePar : "") : undefined} onChange={(nv, ev) => onEtat(x, nv, ev)} /></td>;
            if (due) return [<td key={c.k} style={tdS()}><span style={{ display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap" }}><span style={{ flex: "1 1 120px", minWidth: 0 }}>{ed
              ? <input defaultValue={v} key={v} maxLength={120} aria-label={al} placeholder={c.ph} list={c.dl} onBlur={e => { const n = e.target.value.trim(); if (n !== v) ops.putL(field, x.id, { [c.k]: n }); }} style={inp()} />
              : <span style={{ color: v ? T.ink900 : T.ink500 }}>{v || "—"}</span>}</span><DueBadge due={due} /></span></td>, etat];
            return [<td key={c.k} style={tdS()}>{!ed ? (c.type === "date" ? <span style={mono()}>{fd(v)}</span> : <span style={{ whiteSpace: "pre-wrap", color: v ? (c.admin ? T.ink900 : T.ink700) : T.ink500 }}>{v || "—"}</span>)
              : c.type === "date" ? <input type="date" value={v} aria-label={al} onChange={e => ops.putL(field, x.id, { [c.k]: e.target.value })} style={dateInp()} />
              : c.long ? <textarea defaultValue={v} key={v} rows={1} maxLength={1000} aria-label={al} placeholder={c.ph} onBlur={e => { const n = e.target.value.trim(); if (n !== v) ops.putL(field, x.id, { [c.k]: n }); }} style={{ ...inp(), resize: "vertical", lineHeight: 1.4 }} />
              : <input defaultValue={v} key={v} maxLength={120} aria-label={al} placeholder={c.ph} list={c.dl} onBlur={e => { const n = e.target.value.trim(); if (n !== v) ops.putL(field, x.id, { [c.k]: n }); }} style={inp()} />}</td>, etat]; })}
          {canManage && <td style={{ ...tdS(), textAlign: "right", whiteSpace: "nowrap" }}>{sure === x.id
            ? <><button type="button" onClick={() => { setSure(null); ops.delL(field, x.id); }} style={{ ...bt("danger"), minHeight: 28, padding: "2px 8px" }}>Retirer</button>
              <button type="button" onClick={() => setSure(null)} style={{ ...bt("ghost"), minHeight: 28, padding: "2px 8px" }}>Garder</button></>
            : <button type="button" onClick={() => setSure(x.id)} aria-label={"Retirer : " + nameOf(x)} title="Retirer" style={{ ...bt("ghost"), color: T.red600, padding: "2px 6px", minHeight: 28 }}><NavIcon name="close" size={14} /></button>}</td>}
        </tr>)}</tbody></table></div>
        : <p style={{ ...small(), color: T.ink500 }}>{empty}</p>}
      {canManage && <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap", alignItems: "center" }}>
        {left.length > 0 && <span style={{ fontSize: FZF.xs, color: T.ink500 }}>Suggestions</span>}
        {left.map(s => <button key={s.l} type="button" onClick={() => ops.addL(field, { ...s })} style={{ ...bt(), borderRadius: 999, minHeight: 28, padding: "2px 12px", borderStyle: "dashed", color: T.ink700 }}>＋ {s.l}</button>)}
        <button type="button" onClick={() => ops.addL(field, addObj)} style={bt()}>＋ {addLabel}</button>
        {!items.length && defaults && <button type="button" onClick={() => ops.addMany(field, defaults())} style={bt("ghost")}>{defaultsLabel}</button>}
        {(extras || []).map(x => <button key={x.l} type="button" disabled={!x.L.length} title={x.L.length ? x.t : x.vide} onClick={() => ops.addMany(field, x.L)} style={{ ...bt("ghost"), color: T.teal600, opacity: x.L.length ? 1 : 0.5, cursor: x.L.length ? "pointer" : "not-allowed" }}>{x.l}{x.L.length ? " (" + x.L.length + ")" : ""}</button>)}
        {sugg && <span style={{ fontSize: FZF.xs, color: T.ink500, flexBasis: "100%" }}>Visible par vous seulement : la ressource voit la liste et coche ce qu'elle a reçu</span>}</div>}
    </div>}
  </div>;
}

// dates clés : début de contrat et fins de période d'essai (saisies par le manager)
function DatesCles({ a, ops, canEdit, fold }) {
  const [open, toggle] = useFold(fold, "dates", false);
  const row = (l, k, edit) => <tr key={k}><td style={tdS()}>{l}</td><td style={{ ...tdS(), width: 170 }}>{edit && canEdit
    ? <input type="date" value={a[k] || ""} aria-label={l} onChange={e => ops.save({ [k]: e.target.value })} style={dateInp()} /> : <span style={mono()}>{fd(a[k])}</span>}</td></tr>;
  return <div style={card()}><SecHead k="dates" title="Dates clés" d={0} n={0} open={open} onToggle={toggle} />
    {open && <table id="onb-sec-dates" style={{ width: "100%", borderCollapse: "collapse", maxWidth: 520 }}><tbody>
      {row("Début de contrat", "arrivee", false)}{row("Fin de période d'essai (1)", "finEssai1", true)}{row("Fin de période d'essai (2), si renouvelée", "finEssai2", true)}
    </tbody></table>}</div>;
}

// rapport d'étonnement : choix + précisions, remis au manager
function EtonnementForm({ a, ops, canEdit, etonJ, alerteJ, onRemit }) {
  const e = a.etonnement || {}, c = e.c || {}, sent = !!e.envoyeLe, s = etonnementState(a, todayIso(), etonJ, alerteJ), ro = !canEdit || sent;
  const [r, setR] = useState(e.r || {}), [sure, setSure] = useState(false);
  useEffect(() => { setR((a.etonnement || {}).r || {}); }, [a.etonnement]);
  const store = (extra = {}) => { const x = { ...(a.etonnement || {}), r, majLe: new Date().toISOString(), ...extra }; if (!x.envoyeLe) delete x.envoyeLe; return ops.save({ etonnement: x }); };
  const manque = ETONNEMENT_Q.filter(q => (q.choix ? !c[q.id] : !String(r[q.id] || "").trim())).length;
  const why = sent ? "Rapport remis : rouvrez-le pour le modifier" : "Lecture seule";
  return <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 4 }}>
      <span style={pill(s.tone)}>{s.st === "envoye" && <NavIcon name="check" size={12} />}{s.txt}</span>
      {s.ech && !sent && <span style={{ fontSize: FZF.xs, color: T.ink500 }}>À remettre avant le <span style={mono()}>{fd(s.ech)}</span></span>}
      {e.majLe && <span style={{ fontSize: FZF.xs, color: T.ink500 }}>Mis à jour le <span style={mono()}>{fd(String(e.majLe).slice(0, 10))}</span></span>}
    </div>
    {ETONNEMENT_Q.map((q, i) => <div key={q.id} role="group" aria-labelledby={"onbq-" + q.id} style={{ padding: "12px 0", borderTop: i ? "1px solid " + T.line : "none", display: "flex", flexDirection: "column", gap: 8 }}>
      <div id={"onbq-" + q.id} style={{ fontSize: FZF.sm, fontWeight: 600, color: T.ink900, lineHeight: 1.4 }}>{i + 1}. {q.l}</div>
      {q.choix && <div role="radiogroup" aria-labelledby={"onbq-" + q.id} style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{q.choix.map(o => { const on = c[q.id] === o;
        return <button key={o} type="button" role="radio" aria-checked={on} disabled={ro} title={ro ? why : undefined} onClick={() => store({ c: { ...c, [q.id]: on ? "" : o } })}
          style={{ border: "1px solid " + (on ? T.teal600 : T.line), background: on ? T.teal100 : T.card, color: on ? T.teal600 : T.ink700, borderRadius: 999, padding: "4px 12px", minHeight: 30,
            fontSize: FZF.sm, fontWeight: on ? 600 : 500, cursor: ro ? "default" : "pointer", fontFamily: T.font, display: "inline-flex", alignItems: "center", gap: 4 }}>{on && <NavIcon name="check" size={12} />}{o}</button>; })}</div>}
      <textarea value={r[q.id] || ""} readOnly={ro} maxLength={MAX_REP} rows={q.choix ? 2 : 3} aria-label={(q.choix ? "Précisions, question " : "Réponse, question ") + (i + 1)} placeholder={ro ? "" : q.choix ? "Précisions ou commentaires" : "Votre réponse"}
        onChange={ev => setR({ ...r, [q.id]: ev.target.value })} onBlur={ev => { if (!ro && ((((a.etonnement || {}).r) || {})[q.id] || "") !== ev.target.value) store(); }}
        style={{ ...inp(), resize: "vertical", lineHeight: 1.5, background: ro ? T.surface : T.card }} />
    </div>)}
    {canEdit && <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", paddingTop: 8, borderTop: "1px solid " + T.line }}>
      {sent ? <button type="button" onClick={() => store({ envoyeLe: "" })} style={bt()}>Rouvrir pour modifier</button>
        : sure ? <><span style={{ fontSize: FZF.sm, color: T.ink700 }}>Remettre le rapport à votre manager ?</span>
          <button type="button" onClick={ev => { setSure(false); onRemit(ev); store({ envoyeLe: new Date().toISOString() }); }} style={bt("pri")}>Remettre</button>
          <button type="button" onClick={() => setSure(false)} style={bt()}>Annuler</button></>
        : <button type="button" disabled={manque > 0} title={manque ? "Encore " + manque + " réponse" + (manque > 1 ? "s" : "") + " à donner" : undefined} onClick={() => setSure(true)} style={{ ...bt("pri"), opacity: manque ? 0.5 : 1, cursor: manque ? "not-allowed" : "pointer" }}>Remettre à mon manager</button>}
      {!sent && <span style={{ fontSize: FZF.xs, color: T.ink500 }}>{manque ? "Encore " + manque + " réponse" + (manque > 1 ? "s" : "") + " à donner" : "Tout est rempli"} · chaque réponse s'enregistre quand vous quittez le champ</span>}
    </div>}
  </div>;
}

// parcours d'une arrivée, étape par étape ; manager = voit l'étape interne et les responsables
function Journey({ a, taches, alerteJ, etonJ, canEdit, me, api, manager, annuaire = [] }) {
  const ops = arrOps(a, api, me), steps = ETAPES.filter(e => manager || !e.interne), prog = id => stepItems(a, taches, id);
  const [cur, setCur] = useState(() => (steps.find(e => !prog(e.id).fini) || steps[steps.length - 1]).id);
  const [fx, setFx] = useState(null), [flash, setFlash] = useState(null), [foldMap, setFoldMap] = useState({});
  const fold = { map: foldMap, set: (k, v) => setFoldMap(m => ({ ...m, [k]: v })) };
  // célébration : petite gerbe sur la case, grande gerbe et message quand l'étape (ou tout le parcours) se termine
  const fire = (ev, etape, blk) => {
    const el = ev && ev.currentTarget, r = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null;
    const cardEl = el && el.closest ? el.closest("[data-onb-card]") : null, cr = cardEl ? cardEl.getBoundingClientRect() : null;
    const W = typeof window !== "undefined" ? window.innerWidth : 800, H = typeof window !== "undefined" ? window.innerHeight : 600;
    const p = prog(etape), complete = p.total > 0 && p.done + 1 >= p.total;
    const all = complete && ETAPES.filter(e => !e.interne).every(e => e.id === etape || prog(e.id).fini);
    const k = Date.now(), mid = !complete && !!blk;
    setFx({ k, big: complete, mid, w: cr ? cr.width : 400, x: complete ? W / 2 : mid && cr ? cr.left + cr.width / 2 : r ? r.left + r.width / 2 : W / 2, y: complete ? H - 70 : mid && cr ? cr.top + 24 : r ? r.top + r.height / 2 : H / 2,
      word: complete || mid ? null : CHEERS[k % CHEERS.length],
      msg: all && etape !== "prep" ? ["Parcours d'intégration terminé", "Bienvenue dans l'équipe, et merci pour votre engagement"]
        : complete ? ["Étape terminée : " + ETAPE_L[etape], etape === "etonnement" ? "Merci pour votre regard neuf" : "Bravo, une belle étape de franchie"]
        : mid ? ["Bloc terminé : " + blk.l, BLOC_MSG[blk.k] || "Bravo"] : null });
    setTimeout(() => setFx(f => (f && f.k === k ? null : f)), complete ? 4600 : mid ? 3200 : 1800);
    return mid || complete ? blk && blk.k : null;
  };
  // le bloc (catégorie ou liste) est-il terminé par cette validation ?
  const LIST_BLOC = { materiel: ["materiel", "Matériel"], formations: ["formations", "Parcours formation"] };
  const onTask = (t, ev) => { if (!(a.done || {})[t.id]) { const c = catOf(t), same = taches.filter(x => etapeOf(x) === etapeOf(t) && catOf(x) === c && !(a.na || {})[x.id]);
      const last = same.filter(x => (a.done || {})[x.id]).length + 1 >= same.length, cat = CATS.find(x => x[0] === c);
      const blk = last ? { k: c, l: cat ? cat[2] : "" } : null; fire(ev, etapeOf(t), blk); setFlash({ id: t.id, k: Date.now(), blk: blk && blk.k }); } ops.toggleDone(t); };
  const onList = etape => (field => (x, ev) => { if (!x.valideLe) {
      const svc = field === "rencontres" && x.type === "service", same = listOf(a, field, field === "rencontres" ? (y => (y.type === "service") === svc) : null);
      const last = same.filter(y => y.valideLe).length + 1 >= same.length;
      const bk = field === "rencontres" ? (svc ? ["renc-service", "Rencontres avec les autres services"] : ["renc-equipe", "Rencontres dans le service"]) : LIST_BLOC[field] || [field, field];
      const blk = last ? { k: bk[0], l: bk[1] } : null; fire(ev, etape, blk); setFlash({ id: x.id, k: Date.now(), blk: blk && blk.k }); } ops.validL(field, x); });
  const onEtatTask = (t, v, ev) => { const was = !!(a.done || {})[t.id];
    if (v === "fait") { if (!was) onTask(t, ev); return; }
    const d = { ...(a.done || {}) }, e = { ...(a.etat || {}) }; delete d[t.id]; if (v === "afaire") delete e[t.id]; else e[t.id] = v; ops.save({ done: d, etat: e }); };
  const onEtatList = etape => (field => (x, v, ev) => {
    if (v === "fait") { if (!x.valideLe) onList(etape)(field)(x, ev); return; }
    const m = { ...(a[field] || {}) }, y = { ...(m[x.id] || {}) }; delete y.valideLe; delete y.valideePar; if (v === "afaire") delete y.etat; else y.etat = v; m[x.id] = y; ops.save({ [field]: m }); });
  const E = ETAPES.find(e => e.id === cur) || steps[0], P = prog(E.id);
  const cats = CATS.filter(c => c[1] === E.id).map(c => [c, taches.filter(t => etapeOf(t) === E.id && catOf(t) === c[0])]).filter(([, L]) => L.length);
  const sec = { a, ops, canEdit, manager, alerteJ, flash, fold };
  // rencontres proposées d'après l'équipe BU ORC : collègues de l'équipe du manager, responsables des autres équipes
  const deja = new Set(listOf(a, "rencontres").map(r => norm(r.qui))), soi = [norm(a.nom), norm(a.manager)];
  const mgr = annuaire.find(x => norm(x.nom) === norm(a.manager)), equipe = String((mgr && mgr.service) || a.service || "").trim();
  const collegues = equipe ? annuaire.filter(x => x.service === equipe && !soi.includes(norm(x.nom)) && !deja.has(norm(x.nom))).map(x => ({ type: "equipe", qui: x.nom })) : [];
  const dir = annuaire.filter(x => !String(x.manager || "").trim()).map(x => norm(x.nom));
  const responsables = annuaire.filter(x => dir.includes(norm(x.manager)) && x.service && x.service !== equipe && !soi.includes(norm(x.nom)) && !deja.has(norm(x.nom)))
    .map(x => ({ type: "service", service: x.service.replace(/^Équipe /, "Équipe de "), bu: x.bu || "BU ORC", qui: x.nom }));
  const extrasEq = manager && annuaire.length ? [{ l: "Ajouter les collègues" + (equipe ? " du " + equipe.replace(/^Pôle /, "pôle ") : ""), L: collegues, t: "Ajoute les collègues du même service, sauf le manager", vide: equipe ? "Tous les collègues sont déjà dans la liste" : "Renseignez d'abord le manager ou le service de la fiche" }] : null;
  const extrasSv = manager && annuaire.length ? [{ l: "Ajouter les responsables des autres pôles BU ORC", L: responsables, t: "Un responsable par pôle de la BU ORC, hors pôle de la ressource", vide: "Tous les responsables sont déjà dans la liste" }] : null;
  const keys = [...(E.id === "accueil" ? ["dates", "materiel"] : []), ...cats.map(([c]) => c[0]), ...(E.id === "immersion" ? ["renc-equipe", "renc-service"] : []), ...(E.id === "appropriation" ? ["formations"] : [])];
  const setAll = v => setFoldMap(m => { const n = { ...m }; keys.forEach(k => { n[k] = v; }); return n; });
  const taskSec = ([c, L]) => <TaskSection key={c[0]} k={c[0]} title={c[2]} L={L} {...sec} onCheck={onTask} onEtat={onEtatTask} />;
  return <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <div role="tablist" aria-label="Étapes du parcours" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 8 }}>
      {steps.map(e => { const p = prog(e.id), on = cur === e.id, n = ETAPES.filter(x => !x.interne).findIndex(x => x.id === e.id) + 1;
        return <button key={e.id} type="button" role="tab" aria-selected={on} onClick={() => setCur(e.id)} style={{ textAlign: "left", background: T.card, border: "1px solid " + (on ? T.teal600 : T.line),
          boxShadow: on ? "inset 0 0 0 1px " + T.teal600 : "none", borderRadius: 12, padding: "10px 12px", cursor: "pointer", display: "flex", flexDirection: "column", gap: 8, fontFamily: T.font, color: T.ink900, minHeight: 44 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="onb-anim" key={p.done + (p.fini ? "f" : "n")} style={{ width: 26, height: 26, borderRadius: 999, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: FZF.xs, fontWeight: 600, flexShrink: 0,
              background: p.fini ? T.emerald100 : on ? T.teal100 : T.surfaceAlt, color: p.fini ? T.emerald600 : on ? T.teal600 : T.ink700, animation: p.fini ? "onbPop .6s ease-out" : p.done ? "onbBump .45s ease-out" : "none" }}>{p.fini ? <NavIcon name="check" size={14} /> : e.interne ? e.court : n}</span>
            <span style={{ fontSize: FZF.sm, fontWeight: on ? 600 : 500, lineHeight: 1.25 }}>{e.l}</span></span>
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ flex: 1, height: 6, borderRadius: 4, background: T.surfaceAlt, overflow: "hidden" }}><span className="onb-anim" style={{ display: "block", height: "100%", width: p.pct + "%", background: p.fini ? T.emerald600 : T.teal600, transition: "width .6s cubic-bezier(.2,.7,.3,1)" }} /></span>
            <span style={{ fontSize: FZF.xs, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{p.done} / {p.total}</span></span>
        </button>; })}
    </div>
    <div role="tabpanel" aria-label={E.l} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
        <b style={{ ...h2(), fontSize: FZF.lg }}>{E.l}</b><span style={small()}>Objectif : {E.obj}</span>
        {P.fini && <span className="onb-anim" style={{ ...pill("ok"), animation: "onbPop .5s ease-out" }}><NavIcon name="check" size={12} />Étape terminée</span>}
        <span style={{ flex: 1 }} />
        {keys.length > 1 && <span style={{ display: "inline-flex", gap: 4 }}><button type="button" onClick={() => setAll(false)} style={{ ...bt("ghost"), minHeight: 28, padding: "2px 8px", fontSize: FZF.xs }}>Tout replier</button>
          <button type="button" onClick={() => setAll(true)} style={{ ...bt("ghost"), minHeight: 28, padding: "2px 8px", fontSize: FZF.xs }}>Tout déplier</button></span>}
      </div>
      {E.id === "accueil" && <DatesCles key={"dates" + E.id} a={a} ops={ops} canEdit={canEdit && manager} fold={fold} />}
      {E.id === "accueil" ? <>
        {cats.filter(([c]) => c[0] === "accueil").map(taskSec)}
        <ListSection k="materiel" title="Matériel" field="materiel" items={listOf(a, "materiel")} ops={ops} canEdit={canEdit} canManage={canEdit && manager} onCheck={onList("accueil")("materiel")} onEtat={onEtatList("accueil")("materiel")} alerteJ={alerteJ} flash={flash} fold={fold}
          cols={[{ k: "l", l: "Matériel", ph: "Intitulé", admin: true }, { k: "qui", l: "Qui", w: 170, ph: "Qui le remet" }, { k: "date", l: "Quand", type: "date", w: 150 }, { k: "com", l: "Commentaire", long: true, w: "28%" }]}
          addObj={{ l: "" }} addLabel="Autre matériel" sugg={MATERIEL_SUGG} empty={manager ? "Aucun matériel pour l'instant : choisissez dans les suggestions" : "Aucun matériel prévu pour l'instant"} />
        {cats.filter(([c]) => c[0] !== "accueil").map(taskSec)}
      </> : cats.map(taskSec)}
      {E.id === "immersion" && <>
        <ListSection k="renc-equipe" fold={fold} info={INFO_RENC(false)} title="Rencontres dans le service" field="rencontres" items={listOf(a, "rencontres", x => x.type !== "service")} ops={ops} canEdit={canEdit} canManage={canEdit} onCheck={onList("immersion")("rencontres")} onEtat={onEtatList("immersion")("rencontres")} alerteJ={alerteJ} flash={flash}
          cols={[{ k: "qui", l: "Qui", ph: "Nom du collègue", dl: "onb-dl-noms" }, { k: "date", l: "Quand", type: "date", w: 150 }, { k: "ressenti", l: "Impressions et ressentis", long: true, w: "42%" }]}
          addObj={{ type: "equipe", qui: "" }} extras={extrasEq} addLabel="Rencontre" empty="Aucune rencontre prévue pour l'instant" />
        <ListSection k="renc-service" fold={fold} info={INFO_RENC(true)} title="Rencontres avec les autres services" field="rencontres" items={listOf(a, "rencontres", x => x.type === "service")} ops={ops} canEdit={canEdit} canManage={canEdit} onCheck={onList("immersion")("rencontres")} onEtat={onEtatList("immersion")("rencontres")} alerteJ={alerteJ} flash={flash}
          cols={[{ k: "service", l: "Service", ph: "Service" }, { k: "bu", l: "BU", w: 120 }, { k: "qui", l: "Qui", w: 180, ph: "Responsable du service", dl: "onb-dl-noms" }, { k: "date", l: "Quand", type: "date", w: 150 }, { k: "ressenti", l: "Impressions et ressentis", long: true, w: "28%" }]}
          addObj={{ type: "service", qui: "" }} extras={extrasSv} addLabel="Service" defaults={servicesDepart} defaultsLabel="Ajouter les services type" empty="Aucun service à rencontrer pour l'instant" />
      </>}
      {E.id === "appropriation" && <ListSection k="formations" fold={fold} title="Parcours formation" field="formations" items={listOf(a, "formations")} ops={ops} canEdit={canEdit} canManage={canEdit} onCheck={onList("appropriation")("formations")} onEtat={onEtatList("appropriation")("formations")} alerteJ={alerteJ} flash={flash}
        cols={[{ k: "l", l: "Formation", ph: "Intitulé" }, { k: "avec", l: "Qui", w: 170, ph: "Formateur ou service" }, { k: "date", l: "Quand", type: "date", w: 150 }, { k: "com", l: "Commentaires", long: true, w: "30%" }]}
        addObj={{ l: "" }} addLabel="Formation" defaults={formationsDepart} defaultsLabel="Ajouter les formations type" empty="Aucune formation prévue pour l'instant" />}
      {E.id === "etonnement" && <div style={card()}><EtonnementForm a={a} ops={ops} canEdit={canEdit && !manager} etonJ={etonJ} alerteJ={alerteJ} onRemit={ev => fire(ev, "etonnement")} /></div>}
    </div>
    <Fx fx={fx} />
  </div>;
}

// page de l'arrivant : son parcours d'intégration, rien d'autre
function ArrivantView({ a, taches, alerteJ, etonJ, canEdit, me, api, preview, onExit }) {
  const P = progres(a, taches, false), enC = etapeEnCours(a, taches);
  const intro = [okDate(a.arrivee) ? "Arrivée le " + fd(a.arrivee) : "", a.manager ? "Manager : " + a.manager : "", a.parrain ? "Parrain ou marraine : " + a.parrain : ""].filter(Boolean).join(" · ");
  return <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    {preview && <div style={{ ...card(), background: T.teal100, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
      <span style={{ fontSize: FZF.sm, color: T.ink900 }}>Aperçu de la page de {a.nom || "l'arrivant"} : c'est tout ce qu'il voit. Vos changements ici sont enregistrés</span>
      <span style={{ flex: 1 }} /><button type="button" onClick={onExit} style={bt()}>← Revenir à la fiche</button></div>}
    <div style={{ ...card(), display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
      <span className="onb-anim" key={P.done} style={{ display: "inline-flex", animation: P.done ? "onbPulse .6s ease-out" : "none" }}><Ring pct={P.pct} /></span>
      <div style={{ flex: 1, minWidth: 200, display: "flex", flexDirection: "column", gap: 4 }}>
        <b style={{ ...h2(), fontSize: FZF.lg }}>Parcours d'intégration de {a.nom || "la ressource"}</b>
        {P.fini && <span style={{ ...pill("ok"), alignSelf: "flex-start" }}><NavIcon name="check" size={12} />Parcours terminé, bienvenue dans l'équipe</span>}
        <p style={{ ...small(), maxWidth: 760, lineHeight: 1.5 }}>Cet espace vous accompagne pendant vos premières semaines : découvrir l'entreprise, rencontrer vos collègues et prendre votre poste en main, étape par étape. Mettez à jour l'état de chaque élément au fil de l'eau : votre manager suit votre avancement et reste disponible pour en parler.</p>
        <span style={small()}>{P.done} élément{P.done > 1 ? "s" : ""} validé{P.done > 1 ? "s" : ""} sur {P.total}{enC ? " · étape en cours : " + enC.l : ""}</span>
        {intro && <span style={{ fontSize: FZF.xs, color: T.ink500 }}>{intro}</span>}</div>
    </div>
    <Journey a={a} taches={taches} alerteJ={alerteJ} etonJ={etonJ} canEdit={canEdit} me={me} api={api} manager={false} />
  </div>;
}

// fiche d'une arrivée (manager) : identité puis parcours complet
function Fiche({ a, taches, alerteJ, etonJ, canEdit, me, api, onBack, annuaire = [], role = "gestion", mails = {} }) {
  const [f, setF] = useState(a), [sure, setSure] = useState(false), [apercu, setApercu] = useState(false), [conf, setConf] = useState(false), [fx, setFx] = useState(null);
  const gere = role === "gestion", canId = canEdit && gere;
  const [edId, setEdId] = useState(() => !confirmee(a) || !String(a.nom || "").trim()), [more, setMore] = useState(false); // v791 (B1) : identité lue d'abord
  useEffect(() => { setF(a); }, [a]);
  const save = arrOps(a, api, me).save;
  if (apercu) return <ArrivantView a={a} taches={taches} alerteJ={alerteJ} etonJ={etonJ} canEdit={canEdit} me={me} api={api} preview onExit={() => setApercu(false)} />;
  const field = (k, l, type = "text", opts, dl) => <label style={lab()}>{l}
    {opts ? <select value={f[k] || ""} disabled={!canId} title={canId ? undefined : "Modifiable par la RH et la direction"} onChange={e => { setF({ ...f, [k]: e.target.value }); save({ [k]: e.target.value }); }} style={inp()}><option value="">—</option>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
      : <input type={type} value={f[k] || ""} readOnly={!canId} title={canId ? undefined : "Modifiable par la RH et la direction"} list={dl} placeholder={dl ? "Choisir dans l'équipe BU ORC" : undefined} onChange={e => setF({ ...f, [k]: e.target.value })} onBlur={e => { const v = e.target.value; if ((a[k] || "") === v) return; const patch = { [k]: v };
        if (k === "manager" && (!String(a.service || "").trim() || annuaire.some(x => x.service === a.service))) { const m = annuaire.find(x => norm(x.nom) === norm(v)); if (m && m.service) { patch.service = m.service; setF(o => ({ ...o, service: m.service })); } }
        save(patch); }} style={inp()} />}</label>;
  // listes déroulantes tirées de l'équipe BU ORC ; une valeur saisie avant reste proposée (hors liste)
  const pick = (k, v) => { const patch = { [k]: v };
    if (k === "manager" && (!String(a.service || "").trim() || annuaire.some(x => x.service === a.service))) { const m = annuaire.find(x => norm(x.nom) === norm(v)); if (m && m.service) patch.service = m.service; }
    setF(o => ({ ...o, ...patch })); save(patch); };
  const equipes = [...new Set(annuaire.map(x => x.service).filter(Boolean))].sort((x, y) => ordreService(x) - ordreService(y) || x.localeCompare(y, "fr"));
  const managers = [...new Set(annuaire.map(x => x.manager).filter(Boolean).map(n => (annuaire.find(x => norm(x.nom) === norm(n)) || { nom: n }).nom))].sort((x, y) => x.localeCompare(y, "fr"));
  const posteOf = n => { const p = annuaire.find(x => norm(x.nom) === norm(n)); return p && p.poste ? " · " + p.poste : ""; };
  const hors = (k, L) => (f[k] && !L.some(v => norm(v) === norm(f[k])) ? <option value={f[k]}>{f[k]} (hors liste)</option> : null);
  const sel = (k, l, body, L) => <label style={lab()}>{l}
    <select value={f[k] || ""} disabled={!canId} title={canId ? undefined : "Modifiable par la RH et la direction"} onChange={e => pick(k, e.target.value)} style={inp()}>
      <option value="">{annuaire.length ? "— Choisir —" : "— Liste vide : voir Réglages —"}</option>{hors(k, L)}{body}</select></label>;
  const selService = sel("service", "Service", equipes.map(v => <option key={v} value={v}>{v}</option>), equipes);
  const selManager = sel("manager", "Manager", managers.map(n => <option key={n} value={n}>{n + posteOf(n)}</option>), managers);
  const selParrain = sel("parrain", "Parrain ou marraine", equipes.map(eq => <optgroup key={eq} label={eq}>{annuaire.filter(x => x.service === eq && norm(x.nom) !== norm(a.nom)).map(x => <option key={x.id} value={x.nom}>{x.nom + (x.poste ? " · " + x.poste : "")}</option>)}</optgroup>)
    .concat(annuaire.some(x => !x.service) ? [<optgroup key="_" label="Sans équipe">{annuaire.filter(x => !x.service).map(x => <option key={x.id} value={x.nom}>{x.nom}</option>)}</optgroup>] : []), annuaire.map(x => x.nom));
  const g = progres(a, taches, true), e = etatArrivee(a, taches, todayIso(), alerteJ), prep = !confirmee(a);
  const offreOk = !!(a.offre && okDate(a.offre.le));
  const manque = [!offreOk && "l'offre d'embauche approuvée", !String(a.nom || "").trim() && "le nom", !okDate(a.arrivee) && "la date d'arrivée", !String(a.manager || "").trim() && "le manager"].filter(Boolean);
  const mail = mailConfirmation(a, annuaire, me), sansMail = mail.dest.filter(d => !d.email);
  const mesMails = Object.entries(mails || {}).map(([id, m]) => ({ ...m, id })).filter(m => m.arrivee === a.id).sort((x, y) => String(y.creeLe || "").localeCompare(String(x.creeLe || "")));
  const confirmer = ev => { setConf(false); save({ statut: "confirmee", confirmeLe: new Date().toISOString(), confirmePar: me || "" });
    const a2 = mail.dest.map(d => d.email).filter(Boolean);
    if (a2.length) api.put("mails", newId(), { a: a2, objet: mail.objet, texte: mail.texte, arrivee: a.id, creeLe: new Date().toISOString(), creePar: me || "", statut: "a_envoyer" });
    const k = Date.now(), W = typeof window !== "undefined" ? window.innerWidth : 800, H = typeof window !== "undefined" ? window.innerHeight : 600;
    setFx({ k, big: true, x: W / 2, y: H - 70, msg: ["Arrivée confirmée : " + (a.nom || "la ressource"), "Mail préparé pour " + mail.dest.map(d => d.nom).join(" et ") + " · parcours ouvert" + (a.compte ? " au manager et à la ressource" : " au manager")] });
    setTimeout(() => setFx(o => (o && o.k === k ? null : o)), 4600); };
  return <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <Fx fx={fx} />
    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
      <button type="button" onClick={onBack} style={bt("ghost")}>← {gere ? "Toutes les arrivées" : "Mon équipe"}</button>
      <b style={{ fontFamily: T.fontDisplay, fontSize: FZF.lg, fontWeight: 500 }}>{a.nom || "Sans nom"}</b>
      {prep ? <span style={pill("warn")}><Dot c={T.amber600} />En préparation</span> : <span style={pill("ok")} title={a.confirmeLe ? "Confirmée le " + fd(String(a.confirmeLe).slice(0, 10)) + (a.confirmePar ? " par " + a.confirmePar : "") : undefined}><NavIcon name="check" size={12} />Confirmée</span>}
      <span style={pill(g.fini ? "ok" : "")}>{g.pct} % validé</span>
      {e.retard > 0 && <span style={pill("bad")}><Dot c={T.red600} late />{e.retard} en retard</span>}
      <span style={{ flex: 1 }} />
      <button type="button" onClick={() => setApercu(true)} style={bt()}>Voir comme la ressource <NavIcon name="arrow" size={14} /></button>
      {canId && (sure ? <><span style={{ fontSize: FZF.sm, color: T.red600 }}>Supprimer cette arrivée et son suivi ?</span>
        <button type="button" onClick={async () => { await api.del("arrivees", a.id); onBack(); }} style={bt("danger")}>Supprimer</button>
        <button type="button" onClick={() => setSure(false)} style={bt("ghost")}>Garder</button></>
        : <span style={{ position: "relative" }}><button type="button" aria-label="Autres actions" aria-expanded={more} onClick={() => setMore(m => !m)} style={{ ...bt("ghost"), padding: "0 10px", fontSize: FZF.lg }}>⋯</button>
          {more && <div role="menu" style={{ position: "absolute", right: 0, top: "calc(100% + 4px)", zIndex: 5, background: T.card, borderRadius: 16, boxShadow: T.shadowFloat, padding: 6, display: "flex", flexDirection: "column", minWidth: 220 }}>
            {!prep && <button type="button" role="menuitem" onClick={() => { setMore(false); save({ statut: "brouillon" }); }} title="Masque l'arrivée au manager et à la ressource" style={{ ...bt("ghost"), justifyContent: "flex-start", color: T.ink900, fontWeight: 500 }}>Repasser en préparation</button>}
            <button type="button" role="menuitem" onClick={() => { setMore(false); setSure(true); }} style={{ ...bt("ghost"), justifyContent: "flex-start", color: T.red600, fontWeight: 500 }}>Supprimer l'arrivée</button></div>}</span>)}
    </div>
    {prep && gere && <div style={{ ...card(), background: T.amber100, borderColor: T.amber600, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
      <div style={{ flex: "1 1 320px", display: "flex", flexDirection: "column", gap: 4 }}>
        <b style={{ ...h2(), color: T.amber600 }}>Arrivée en préparation</b>
        <span style={{ fontSize: FZF.sm, color: T.ink900, lineHeight: 1.5 }}>Visible seulement par la RH et la direction. Une fois confirmée, elle apparaît dans le tableau de bord de son manager{a.manager ? " (" + a.manager + ")" : ""} et dans celui de la ressource.</span>
        {!String(a.compte || "").trim() && <span style={{ fontSize: FZF.xs, color: T.ink700 }}>Compte Cockpit de la ressource pas encore renseigné : elle ne verra sa page qu'une fois ce champ rempli</span>}
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginTop: 6, paddingTop: 8, borderTop: "1px solid " + T.amber600 }}>
          <Check on={offreOk} disabled={!canId} why="Réservé à la RH et à la direction" label="Offre d'embauche approuvée" onClick={() => save({ offre: offreOk ? null : { le: todayIso(), par: me || "" } })} />
          <b style={{ fontSize: FZF.sm, fontWeight: 600, color: T.ink900 }}>Offre d'embauche approuvée</b>
          {offreOk ? <><span style={{ fontSize: FZF.xs, color: T.ink700 }}>le</span>{canId ? <input type="date" value={a.offre.le} aria-label="Date d'approbation de l'offre" onChange={e => e.target.value && save({ offre: { ...a.offre, le: e.target.value } })} style={{ ...dateInp(), width: 150 }} /> : <span style={mono()}>{fd(a.offre.le)}</span>}
            {a.offre.par && <span style={{ fontSize: FZF.xs, color: T.ink700 }}>par {a.offre.par}</span>}</>
            : <span style={{ fontSize: FZF.xs, color: T.ink700 }}>Condition pour lancer l'arrivée, en amont du contrat signé</span>}
        </div></div>
      {canId && (conf ? <div role="group" aria-label="Confirmer l'arrivée" style={{ flex: "1 1 100%", background: T.card, border: "1px solid " + T.line, borderRadius: 12, padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          <b style={h2()}>Confirmer l'arrivée de {a.nom} le {fd(a.arrivee)}</b>
          <span style={{ fontSize: FZF.sm, color: T.ink700 }}>Ce mail sera déposé dans le Cockpit, qui l'enverra :</span>
          <div style={{ fontSize: FZF.sm, color: T.ink900, display: "flex", flexDirection: "column", gap: 2 }}>
            <span><b style={{ fontWeight: 600 }}>À :</b> {mail.dest.map(d => d.nom + " (" + (d.role === "Manager" ? "manager" : "directeur de BU") + ")" + (d.email ? " <" + d.email + ">" : " : adresse inconnue")).join(", ")}</span>
            <span><b style={{ fontWeight: 600 }}>Objet :</b> {mail.objet}</span></div>
          <div style={{ whiteSpace: "pre-wrap", fontSize: FZF.sm, color: T.ink700, background: T.surface, border: "1px solid " + T.line, borderRadius: 8, padding: 10, lineHeight: 1.5 }}>{mail.texte}</div>
          {sansMail.length > 0 && <span style={pill("warn")}>Adresse inconnue pour {sansMail.map(d => d.nom).join(", ")} : à compléter dans Réglages, équipe BU ORC</span>}
          <span style={{ fontSize: FZF.xs, color: T.ink500 }}>Adresses de la forme prénom.nom@enogia.com si elles ne sont pas saisies dans Réglages</span>
          <span style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button type="button" onClick={confirmer} style={bt("pri")}><NavIcon name="check" size={14} /> Confirmer et envoyer le mail</button><button type="button" onClick={() => setConf(false)} style={bt()}>Annuler</button></span></div>
        : <button type="button" disabled={manque.length > 0} title={manque.length ? "À compléter : " + manque.join(", ") : undefined} onClick={() => setConf(true)} style={{ ...bt("pri"), opacity: manque.length ? 0.5 : 1, cursor: manque.length ? "not-allowed" : "pointer" }}><NavIcon name="check" size={14} /> Confirmer l'arrivée</button>)}
    </div>}
    {gere && !prep && mesMails.length > 0 && <div style={{ ...card(), display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
      <b style={h2()}>Mail de confirmation</b>
      <span style={pill(mesMails[0].statut === "envoye" ? "ok" : mesMails[0].statut === "erreur" ? "bad" : "")}>{mesMails[0].statut === "envoye" ? "Envoyé" + (mesMails[0].envoyeLe ? " le " + fd(String(mesMails[0].envoyeLe).slice(0, 10)) : "") : mesMails[0].statut === "erreur" ? "Échec de l'envoi" : "En attente d'envoi par le Cockpit"}</span>
      <span style={{ fontSize: FZF.xs, color: T.ink700 }}>À {(mesMails[0].a || []).join(", ")} · déposé le {fd(String(mesMails[0].creeLe || "").slice(0, 10))}</span>
    </div>}
    {!edId ? <div style={{ ...card(), display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "10px 18px" }}>
      {[["Poste", a.poste], ["Service · contrat", [a.service, CT_LABEL[a.contrat]].filter(Boolean).join(" · ")], ["Arrivée", okDate(a.arrivee) ? fd(a.arrivee) : ""], ["Manager", a.manager], ["Parrain ou marraine", a.parrain], ["Compte Cockpit", a.compte], ["Note", a.note]].map(([l, v]) =>
        <div key={l} style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}><span style={{ fontSize: FZF.xs, color: T.ink500 }}>{l}</span><span style={{ fontSize: FZF.sm, color: v ? T.ink900 : T.ink500, overflowWrap: "anywhere" }}>{v || (l === "Compte Cockpit" ? "pas encore" : "—")}</span></div>)}
      {canId && <div style={{ alignSelf: "end" }}><button type="button" onClick={() => setEdId(true)} style={bt()}>Modifier</button></div>}
    </div>
    : <div style={{ ...card(), display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 10 }}>
      {field("nom", "Nom et prénom")}{field("poste", "Poste")}{selService}{field("contrat", "Contrat", "text", CONTRATS)}
      {field("arrivee", "Date d'arrivée", "date")}{selManager}{selParrain}{field("compte", "Compte Cockpit de l'arrivant")}{field("note", "Note")}
      <div style={{ gridColumn: "1 / -1", display: "flex", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
        {!prep && <button type="button" onClick={() => setEdId(false)} style={bt("ghost")}>Fermer</button>}
        <details style={{ fontSize: FZF.xs, color: T.ink500, flex: "1 1 300px" }}><summary style={{ cursor: "pointer", minHeight: 24, color: T.ink700, textDecoration: "underline", textUnderlineOffset: 3 }}>Comment faire ?</summary>
          <p style={{ margin: "4px 0 0", lineHeight: 1.5 }}>Service, manager et parrain ou marraine : listes tirées de l'équipe BU ORC (onglet Réglages). Choisir le manager remplit le service avec son équipe. Compte Cockpit : le nom de l'arrivant tel que le Cockpit l'affiche. Une fois renseigné, l'arrivant ne voit que son propre parcours, sans l'étape « Côté RH et manager »</p></details></div>
    </div>}
    <b style={{ ...h2(), fontSize: FZF.lg, marginTop: 4 }}>Parcours d'intégration de {a.nom || "la ressource"}</b>
    <Journey a={a} taches={taches} alerteJ={alerteJ} etonJ={etonJ} canEdit={canEdit} me={me} api={api} manager annuaire={annuaire} />
  </div>;
}

// « Voir comme la ressource » : le parcours type sur un exemple vierge (rien n'est enregistré) ou la page d'une arrivée choisie
const exempleVierge = () => { const F = {}, R = {}, M = {}; materielDepart().forEach((o, i) => { M["m" + i] = { ...o, ordre: i }; }); formationsDepart().forEach((o, i) => { F["f" + i] = { ...o, ordre: i }; }); servicesDepart().forEach((o, i) => { R["s" + i] = { ...o, ordre: i }; });
  return { id: "apercu", nom: "Nouvelle ressource (exemple)", arrivee: todayIso(), manager: "Son manager", parrain: "Son parrain ou sa marraine", done: {}, na: {}, quand: {}, com: {}, qui: {}, materiel: M, formations: F, rencontres: R, etonnement: {} }; };
function VoirCommeRessource({ all, voir, setVoir, taches, alerteJ, etonJ, canEdit, me, api }) {
  const [ex, setEx] = useState(exempleVierge), type = voir === "type";
  const exApi = { put: async (c, id, data) => { if (c === "arrivees") setEx({ ...data, id }); return true; }, del: async () => true, setParams: async () => true };
  const a = type ? ex : all.find(x => x.id === voir);
  return <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <div style={{ ...card(), background: T.teal100, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
      <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: FZF.sm, fontWeight: 500, color: T.ink900, flexWrap: "wrap" }}>Voir comme la ressource
        <select value={voir} onChange={e => setVoir(e.target.value)} style={{ ...inp(), width: "auto", minWidth: 240 }}>
          <option value="type">Parcours type : nouvelle ressource (exemple)</option>
          {all.map(x => <option key={x.id} value={x.id}>{x.nom || "Sans nom"}</option>)}</select></label>
      <span style={{ fontSize: FZF.xs, color: T.ink700 }}>{type ? "Exemple vierge : cochez et remplissez librement, rien n'est enregistré" : "C'est tout ce que voit cette personne. Vos changements ici sont enregistrés"}</span>
      <span style={{ flex: 1 }} />
      {type && <button type="button" onClick={() => setEx(exempleVierge())} style={bt()}>Remettre à zéro</button>}
      <button type="button" onClick={() => setVoir(null)} style={bt()}>← Revenir à la liste</button>
    </div>
    {a ? <ArrivantView key={a.id} a={a} taches={taches} alerteJ={alerteJ} etonJ={etonJ} canEdit={type || canEdit} me={me} api={type ? exApi : api} />
      : <p style={{ ...small(), color: T.ink500 }}>Cette arrivée n'existe plus</p>}
  </div>;
}

// liste des arrivées
function Arrivees({ doc, taches, alerteJ, etonJ, canEdit, me, api, openId, setOpenId, role = "gestion", moi, onVoirManager }) {
  const gere = role === "gestion";
  const [quoi, setQuoi] = useState("encours"), [voir, setVoir] = useState(null), phone = usePhone();
  // vue manager : seulement les arrivées confirmées dont il est le manager
  const all = useMemo(() => Object.entries(doc.arrivees || {}).map(([id, a]) => ({ ...a, id })).filter(a => gere || (confirmee(a) && norm(a.manager) === norm(moi))), [doc.arrivees, gere, moi]);
  const today = todayIso();
  const rows = useMemo(() => all.map(a => { const g = progres(a, taches, true), ec = etapeEnCours(a, taches);
    return { a, g, e: etatArrivee(a, taches, today, alerteJ), etape: ec ? ec.l : "Terminé", r: etonnementState(a, today, etonJ, alerteJ) }; })
    .filter(x => quoi === "tous" || (quoi === "prep" ? !confirmee(x.a) : quoi === "fini" ? confirmee(x.a) && x.g.fini : confirmee(x.a) && !x.g.fini))
    .sort((x, y) => String(x.a.arrivee || "9").localeCompare(String(y.a.arrivee || "9"))), [all, taches, today, alerteJ, etonJ, quoi]);
  const open = openId && all.find(a => a.id === openId);
  const fc = useColF(rows, { statut: x => (confirmee(x.a) ? "Confirmée" : "En préparation"), service: x => x.a.service, contrat: x => CT_LABEL[x.a.contrat] || "", manager: x => x.a.manager, etape: x => x.etape, rapport: x => RAP_TXT[x.r.st] },
    { nom: x => x.a.nom, arrivee: x => x.a.arrivee || "", pct: x => x.g.pct, retard: x => x.e.retard });
  if (voir) return <VoirCommeRessource all={all} voir={voir} setVoir={setVoir} taches={taches} alerteJ={alerteJ} etonJ={etonJ} canEdit={canEdit} me={me} api={api} />;
  if (open) return <Fiche a={open} taches={taches} alerteJ={alerteJ} etonJ={etonJ} canEdit={canEdit} me={me} api={api} onBack={() => setOpenId(null)} annuaire={annuaireOf(doc)} role={role} mails={doc.mails} />;
  const enCours = all.filter(a => confirmee(a) && !progres(a, taches, true).fini), nPrep = all.filter(a => !confirmee(a)).length;
  const mgrs = [...new Set(Object.values(doc.arrivees || {}).filter(confirmee).map(a => String(a.manager || "").trim()).filter(Boolean))].sort((x, y) => x.localeCompare(y, "fr"));
  const prochaines = all.filter(a => okDate(a.arrivee) && a.arrivee >= today && daysBetween(today, a.arrivee) <= 30).length;
  const nRetard = enCours.reduce((s, a) => s + etatArrivee(a, taches, today, alerteJ).retard, 0);
  const nRap = all.filter(a => etonnementState(a, today, etonJ, alerteJ).st === "retard").length;
  const add = async () => { const id = newId(); await api.put("arrivees", id, nouvelleArrivee(me)); setOpenId(id); };
  // v791 (maquette v791) : choix exclusif = mots + point (plus de pilules en aplat)
  const seg = (v, l) => <button type="button" key={v} onClick={() => setQuoi(v)} aria-pressed={quoi === v} style={{ border: "none", background: "transparent", cursor: "pointer", fontFamily: T.font, fontSize: FZF.sm, fontWeight: quoi === v ? 600 : 500, color: quoi === v ? T.ink900 : T.ink500, padding: "4px 2px", minHeight: 28, display: "inline-flex", alignItems: "center", gap: 6 }}>{quoi === v && <Dot c={T.ink900} />}{l}</button>;
  return <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
      {gere && <Kpi l="Arrivées à confirmer" v={nPrep} tone={nPrep ? "" : "ok"} sub="en préparation, pas encore visibles" />}
      <Kpi l="Ressources en onboarding" v={enCours.length} />
      <Kpi l="Arrivées dans les 30 jours" v={prochaines} />
      <Kpi l="Éléments en retard" v={nRetard} tone={nRetard ? "bad" : "ok"} sub="échéance passée, pas encore validé" />
      <Kpi l="Rapports d'étonnement en retard" v={nRap} tone={nRap ? "bad" : "ok"} sub="pas remis à la date prévue" />
    </div>
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <div role="group" aria-label="Arrivées à montrer" style={{ display: "inline-flex", gap: 14, flexWrap: "wrap" }}>{gere && seg("prep", "À confirmer" + (nPrep ? " " + nPrep : ""))}{seg("encours", "En cours")}{seg("fini", "Terminées")}{seg("tous", "Toutes")}</div>
      <span style={{ fontSize: FZF.xs, color: T.ink500 }}>{fc.rows.length} arrivée{fc.rows.length > 1 ? "s" : ""}</span>
      <span style={{ flex: 1 }} />
      {gere && onVoirManager && <select value="" onChange={e => e.target.value && onVoirManager(e.target.value)} aria-label="Voir comme un manager" title="Voir le tableau de bord d'un manager" style={{ ...inp(), width: "auto", minHeight: 32 }}>
        <option value="">Voir comme un manager</option>{mgrs.map(m => <option key={m} value={m}>{m}</option>)}</select>}
      <button type="button" onClick={() => setVoir("type")} style={bt()}>Voir comme la ressource <NavIcon name="arrow" size={14} /></button>
      {gere && canEdit && <button type="button" onClick={add} style={bt("pri")}>＋ Nouvelle arrivée</button>}
    </div>
    {/* v791 (maquette v791, A1) : cinq colonnes ; poste · service · contrat · manager en ligne grise sous le nom ; rapport et prochaine échéance sous l'étape ; filtres au-dessus */}
    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", fontSize: FZF.xs, color: T.ink500 }}>Filtrer :{(gere ? [["statut", "Statut"]] : []).concat([["service", "Service"], ["contrat", "Contrat"], ["manager", "Manager"], ["etape", "Étape"], ["rapport", "Rapport"]]).map(([c, l]) => <FBtn key={c} label={l} col={c} fc={fc} />)}</div>
    <FBar fc={fc} labels={{ statut: "Statut", service: "Service", contrat: "Contrat", manager: "Manager", etape: "Étape en cours", rapport: "Rapport d'étonnement" }} />
    {phone && fc.rows.length ? <ul aria-label="Arrivées" style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
      {/* v850 (lot 9 téléphone) : une carte par arrivée (nom, date, poste · manager, avancement en barre, étape et prochaine échéance) */}
      {fc.rows.map(({ a, g, e, etape, r }) => {
        return <li key={a.id}><button type="button" onClick={() => setOpenId(a.id)} aria-label={"Ouvrir la fiche de " + (a.nom || "Sans nom")} style={{ ...phCardS(), display: "block", textAlign: "left", cursor: "pointer", fontFamily: T.font, color: T.ink900, minHeight: 44 }}>
          <span style={{ display: "flex", alignItems: "baseline", gap: 8 }}><b style={{ flex: 1, minWidth: 0, fontSize: FZF.md, fontWeight: 600 }}>{a.nom || "Sans nom"}</b>
            <span style={{ fontSize: FZF.sm, color: T.ink700, whiteSpace: "nowrap" }}>{okDate(a.arrivee) ? (a.arrivee >= today ? "arrive le " : "arrivée le ") + fd(a.arrivee) : "date à fixer"}</span></span>
          <span style={{ display: "block", fontSize: FZF.sm, color: T.ink700, marginTop: 2 }}>{[a.poste, a.manager ? "manager : " + a.manager : ""].filter(Boolean).join(" · ") || "—"}</span>
          {gere && !confirmee(a) && <span style={{ ...pill("warn"), marginTop: 4 }}><Dot c={T.amber600} />En préparation</span>}
          <span style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8 }}><Bar pct={g.pct} tone={g.fini ? "ok" : ""} /><span style={{ fontSize: FZF.xs, color: T.ink700, fontVariantNumeric: "tabular-nums" }}>{g.pct} %</span>
            {e.retard ? <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: FZF.xs, color: T.red600, fontWeight: 600 }}><Dot c={T.red600} late />{e.retard} en retard</span> : null}</span>
          <span style={{ display: "block", fontSize: FZF.xs, color: T.ink500, marginTop: 4 }}>{g.fini ? "parcours fini" : [etape, g.total ? g.done + " éléments sur " + g.total : "", e.next ? "prochaine : " + e.next.t.l + ", " + fd(e.next.ech) : ""].filter(Boolean).join(" · ")}{r.st !== "afaire" && RAP_TXT[r.st] ? <span style={{ color: r.tone === "bad" ? T.red600 : T.ink500 }}> · rapport : {String(RAP_TXT[r.st]).toLowerCase()}</span> : null}</span>
        </button></li>; })}</ul>
    : <div style={{ ...card(), padding: "0 6px" }}>
      {fc.rows.length ? <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr><FTh label="Arrivée" col="nom" fc={fc} style={tableTh()} nofilter /><FTh label="Date" col="arrivee" fc={fc} style={tableTh()} nofilter />
          <FTh label="Avancement" col="pct" fc={fc} style={tableTh()} nofilter /><FTh label="En retard" col="retard" fc={fc} style={tableTh({ num: true })} nofilter /><th style={tableTh()}>Étape en cours</th></tr></thead>
        <tbody>{fc.rows.map(({ a, g, e, etape, r }) => <tr key={a.id}>
          <td style={{ ...tdS(), verticalAlign: "top", paddingTop: 9, paddingBottom: 9 }}><button type="button" onClick={() => setOpenId(a.id)} style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer", fontFamily: T.font, fontSize: FZF.sm, fontWeight: 600, color: T.ink900, textAlign: "left", minHeight: 24, textDecoration: "underline", textDecorationColor: T.line, textUnderlineOffset: 3 }}>{a.nom || "Sans nom"}</button>
            {gere && !confirmee(a) && <span style={{ ...pill("warn"), marginLeft: 8 }}><Dot c={T.amber600} />En préparation</span>}
            <div style={{ fontSize: FZF.xs, color: T.ink500, marginTop: 2 }}>{[a.poste, a.service, CT_LABEL[a.contrat], a.manager ? "manager : " + a.manager : ""].filter(Boolean).join(" · ") || "—"}</div></td>
          <td style={{ ...tdS(), ...mono(), verticalAlign: "top", paddingTop: 11 }}>{fd(a.arrivee)}</td>
          <td style={{ ...tdS(), verticalAlign: "top", paddingTop: 11 }}><span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><Bar pct={g.pct} tone={g.fini ? "ok" : ""} /><span style={{ fontSize: FZF.xs, color: T.ink700, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{g.pct} %</span></span></td>
          <td style={{ ...tdS({ num: true }), verticalAlign: "top", paddingTop: 11, color: e.retard ? T.red600 : T.ink500, fontWeight: e.retard ? 600 : 400 }}>{e.retard ? <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Dot c={T.red600} late />{e.retard}</span> : "—"}</td>
          <td style={{ ...tdS(), verticalAlign: "top", paddingTop: 9, paddingBottom: 9 }}>{g.fini ? <span style={pill("ok")}><NavIcon name="check" size={12} />Terminé</span> : etape}
            {(e.next || (r.st !== "afaire" && RAP_TXT[r.st])) && <div style={{ fontSize: FZF.xs, color: T.ink500, marginTop: 2 }}>{e.next ? "prochaine : " + e.next.t.l + ", " + fd(e.next.ech) : ""}{e.next && r.st !== "afaire" ? " · " : ""}{r.st !== "afaire" && RAP_TXT[r.st] ? <span style={{ color: r.tone === "bad" ? T.red600 : T.ink500 }}>rapport : {String(RAP_TXT[r.st]).toLowerCase()}</span> : null}</div>}</td>
        </tr>)}</tbody></table>
        : <p style={{ margin: 0, padding: 20, color: T.ink500, fontSize: FZF.sm }}>{all.length ? "Aucune arrivée dans ce filtre" : gere ? "Aucune arrivée pour l'instant : « Nouvelle arrivée » ouvre une fiche" : "Aucune arrivée confirmée dans votre équipe pour l'instant"}</p>}
    </div>}
  </div>;
}

// parcours type : tâches par étape et catégorie, type, responsable, échéance par rapport à l'arrivée
function Parcours({ doc, taches, canEdit, api }) {
  const saved = Object.keys(doc.taches || {}).length > 0, [sure, setSure] = useState(null), phone = usePhone();
  const strip = t => { const { id, ...v } = t; return v; };
  // le parcours de départ s'enregistre en entier au premier changement
  const ensure = async () => { if (saved) return; for (const t of PARCOURS_DEPART) await api.put("taches", t.id, strip(t)); };
  const put = async (t, patch) => { await ensure(); const n = { ...strip(t), ...patch, etape: etapeOf(t), cat: catOf(t) }; n.phase = phaseFor(n.etape, Number(n.j) || 0); await api.put("taches", t.id, n); };
  const del = async t => { await ensure(); await api.del("taches", t.id); };
  const inCat = c => taches.filter(t => catOf(t) === c[0] && etapeOf(t) === c[1]);
  const add = async c => { await ensure(); const L = inCat(c); await api.put("taches", newId(), { l: "Nouvelle tâche", etape: c[1], cat: c[0], phase: phaseFor(c[1], 0), resp: "rh", j: 0, ordre: L.length ? Math.max(...L.map(t => t.ordre || 0)) + 1 : 0, type: "tache" }); };
  const move = async (t, d, L) => { const i = L.findIndex(x => x.id === t.id), o = L[i + d]; if (!o) return; await ensure(); await put(t, { ordre: o.ordre || 0 }); await put(o, { ordre: t.ordre || 0 }); };
  return <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <p style={small()}>Le parcours type s'applique à toutes les arrivées. L'échéance se compte en jours par rapport à la date d'arrivée (−5 = cinq jours avant, 0 = le jour J) ; chaque arrivée peut ensuite choisir sa date. Les rencontres et les formations se règlent dans chaque fiche.{saved ? "" : " Parcours de départ proposé : il s'enregistre au premier changement."}</p>
    {ETAPES.filter(e => e.id !== "etonnement").map(e => <div key={e.id} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap", marginTop: 4 }}><b style={{ ...h2(), fontSize: FZF.lg }}>{e.l}</b><span style={{ fontSize: FZF.xs, color: T.ink500 }}>{e.interne ? "Visible du manager et des RH seulement · " : ""}{e.obj}</span></div>
      {CATS.filter(c => c[1] === e.id).map(c => { const L = inCat(c);
        return <div key={c[0]} style={card()}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}><b style={h2()}>{c[2]}</b>
            <span style={{ fontSize: FZF.xs, color: T.ink500 }}>{L.length} élément{L.length > 1 ? "s" : ""}</span><span style={{ flex: 1 }} />
            {canEdit && <button type="button" onClick={() => add(c)} style={bt()}>＋ Élément</button>}</div>
          {L.length && phone ? <ul aria-label={"Éléments : " + c[2]} style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
            {/* v850 (lot 9 téléphone) : une carte par élément (libellé, type, responsable, jours / arrivée, ordre et retrait) */}
            {L.map((t, i) => <li key={t.id} style={{ ...phCardS(), background: T.surfaceAlt || T.card }}>
              {canEdit ? <input defaultValue={t.l} key={t.l} aria-label="Libellé" onBlur={ev => { const v = ev.target.value.trim(); if (v && v !== t.l) put(t, { l: v }); }} style={{ ...inp(), minHeight: 44, fontWeight: 600 }} /> : <b style={{ fontSize: FZF.md, fontWeight: 600 }}>{t.l}</b>}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 8 }}>
                <label style={lab()}>Type{canEdit ? <select value={t.type || "tache"} onChange={ev => put(t, { type: ev.target.value })} style={{ ...inp(), minHeight: 44 }}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select> : <span style={{ fontSize: FZF.sm, color: T.ink900 }}>{TYPE_LABEL[t.type || "tache"]}</span>}</label>
                <label style={lab()}>Jours / arrivée{canEdit ? <input type="number" defaultValue={t.j} key={String(t.j)} onBlur={ev => { const v = Number(ev.target.value); if (!isNaN(v) && v !== Number(t.j)) put(t, { j: v }); }} style={{ ...inp(), minHeight: 44, textAlign: "right" }} /> : <span style={{ fontSize: FZF.sm, color: T.ink900 }}>{t.j}</span>}</label>
                <label style={{ ...lab(), gridColumn: "1 / -1" }}>Responsable{canEdit ? <select value={t.resp || ""} onChange={ev => put(t, { resp: ev.target.value })} style={{ ...inp(), minHeight: 44 }}>{RESPONSABLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select> : <span style={{ fontSize: FZF.sm, color: T.ink900 }}>{RESP_LABEL[t.resp] || "—"}</span>}</label>
              </div>
              {canEdit && <div style={{ display: "flex", gap: 4, justifyContent: "flex-end", marginTop: 6 }}>{sure === t.id
                ? <><button type="button" onClick={() => { setSure(null); del(t); }} style={{ ...bt("danger"), minHeight: 44 }}>Retirer</button><button type="button" onClick={() => setSure(null)} style={{ ...bt("ghost"), minHeight: 44 }}>Garder</button></>
                : <><button type="button" disabled={!i} title={i ? undefined : "Déjà en tête"} onClick={() => move(t, -1, L)} aria-label={"Monter « " + t.l + " »"} style={{ ...bt("ghost"), minWidth: 44, minHeight: 44 }}>↑</button>
                  <button type="button" disabled={i === L.length - 1} title={i < L.length - 1 ? undefined : "Déjà en dernier"} onClick={() => move(t, 1, L)} aria-label={"Descendre « " + t.l + " »"} style={{ ...bt("ghost"), minWidth: 44, minHeight: 44 }}>↓</button>
                  <button type="button" onClick={() => setSure(t.id)} aria-label={"Retirer « " + t.l + " »"} title="Retirer" style={{ ...bt("ghost"), color: T.red600, minWidth: 44, minHeight: 44 }}><NavIcon name="close" size={16} /></button></>}</div>}
            </li>)}</ul>
          : L.length ? <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", minWidth: 780 }}>
            <thead><tr><th style={tableTh()}>Élément</th><th style={tableTh()}>Type</th><th style={tableTh()}>Responsable</th><th style={tableTh({ num: true })}>Jours / arrivée</th><th style={tableTh()}><span style={srOnly}>Actions</span></th></tr></thead>
            <tbody>{L.map((t, i) => <tr key={t.id}>
              <td style={tdS()}>{canEdit ? <input defaultValue={t.l} key={t.l} aria-label="Libellé" onBlur={ev => { const v = ev.target.value.trim(); if (v && v !== t.l) put(t, { l: v }); }} style={inp()} /> : t.l}</td>
              <td style={{ ...tdS(), width: 140 }}>{canEdit ? <select value={t.type || "tache"} aria-label="Type" onChange={ev => put(t, { type: ev.target.value })} style={inp()}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select> : TYPE_LABEL[t.type || "tache"]}</td>
              <td style={{ ...tdS(), width: 190 }}>{canEdit ? <select value={t.resp || ""} aria-label="Responsable" onChange={ev => put(t, { resp: ev.target.value })} style={inp()}>{RESPONSABLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select> : RESP_LABEL[t.resp] || "—"}</td>
              <td style={{ ...tdS({ num: true }), width: 120 }}>{canEdit ? <input type="number" defaultValue={t.j} key={String(t.j)} aria-label="Jours par rapport à l'arrivée" onBlur={ev => { const v = Number(ev.target.value); if (!isNaN(v) && v !== Number(t.j)) put(t, { j: v }); }} style={{ ...inp(), textAlign: "right" }} /> : t.j}</td>
              <td style={{ ...tdS(), width: 200, textAlign: "right", whiteSpace: "nowrap" }}>{canEdit && (sure === t.id
                ? <><button type="button" onClick={() => { setSure(null); del(t); }} style={{ ...bt("danger"), padding: "2px 8px", minHeight: 28 }}>Retirer</button>
                  <button type="button" onClick={() => setSure(null)} style={{ ...bt("ghost"), padding: "2px 8px", minHeight: 28 }}>Garder</button></>
                : <><button type="button" disabled={!i} title={i ? undefined : "Déjà en tête"} onClick={() => move(t, -1, L)} aria-label={"Monter « " + t.l + " »"} style={{ ...bt("ghost"), padding: "2px 8px", minHeight: 28 }}>↑</button>
                  <button type="button" disabled={i === L.length - 1} title={i < L.length - 1 ? undefined : "Déjà en dernier"} onClick={() => move(t, 1, L)} aria-label={"Descendre « " + t.l + " »"} style={{ ...bt("ghost"), padding: "2px 8px", minHeight: 28 }}>↓</button>
                  <button type="button" onClick={() => setSure(t.id)} aria-label={"Retirer « " + t.l + " »"} title="Retirer" style={{ ...bt("ghost"), color: T.red600, padding: "2px 8px", minHeight: 28 }}><NavIcon name="close" size={14} /></button></>)}</td>
            </tr>)}</tbody></table></div>
            : <p style={{ ...small(), color: T.ink500 }}>Aucun élément dans cette catégorie</p>}
        </div>; })}
    </div>)}
  </div>;
}

// équipe BU ORC : liste de choix. Collage depuis Excel (Collaborateur, Poste, Équipe, Manager) : les noms et postes en capitales
// sont remis en casse normale et le service de chacun se déduit de la chaîne des managers (pôle du responsable rattaché à la direction)
function Annuaire({ annuaire, saved, canEdit, api }) {
  const [paste, setPaste] = useState(""), [msg, setMsg] = useState(""), phone = usePhone();
  const ensure = async () => { if (saved) return; for (const x of annuaire) { const { id, ...o } = x; await api.put("annuaire", id, o); } };
  const importer = async () => {
    await ensure();
    // v649 (« l'import ne marche pas bien ; le service doit être BU ORC ou BU Back Office ») : une ligne = au moins nom et poste (colonnes
    // séparées par des tabulations) ; les titres et lignes de note sont ignorés ; le service = la BU de la 3e colonne ; une case vide ne
    // remplace jamais une valeur déjà connue (une ligne sans manager ne retire pas le manager)
    const L = paste.split(/\r?\n/).map(l => l.split("\t").map(x => x.trim())).filter(c => c.length >= 2 && c[0] && c[1] && !/:\s*$/.test(c[0]) && !["collaborateur", "nom"].includes(norm(c[0])));
    const lus = L.map(c => ({ nom: casseNom(c[0]), poste: cassePoste(c[1] || ""), bu: buNorm(c[2] || ""), manager: casseNom(c[3] || "") }));
    let n = 0, maj = 0; const vus = new Set();
    for (const x of lus) { const k = norm(x.nom); if (vus.has(k)) continue; vus.add(k);
      const old = annuaire.find(y => norm(y.nom) === k), keep = o => Object.fromEntries(Object.entries(x).filter(([, v]) => String(v || "").trim()));
      const v = { ...keep(x), ...(x.bu ? { service: x.bu } : null) };
      if (old) { const { id, ...o } = old; await api.put("annuaire", id, { ...o, ...v }); maj++; } else { await api.put("annuaire", newId() + n, { bu: "", manager: "", service: "", ...v }); n++; } }
    // (la liste de départ est enregistrée avant le collage : voir ensure)
    setMsg(n + " ajoutée" + (n > 1 ? "s" : "") + (maj ? ", " + maj + " mise" + (maj > 1 ? "s" : "") + " à jour" : "")); setPaste(""); };
  const put = async (x, k, v) => { const { id, ...o } = x; if ((o[k] || "") === v) return; await ensure(); await api.put("annuaire", id, { ...o, [k]: k === "bu" || k === "service" ? buNorm(v) : v }); };
  // v649 : doublons (même nom) — on garde la ligne la plus complète, les autres sont retirées
  const doublons = (() => { const G = new Map(); annuaire.forEach(x => { const k = norm(x.nom); if (k) G.set(k, [...(G.get(k) || []), x]); });
    const plein = x => ["poste", "bu", "manager", "service", "email"].filter(f => String(x[f] || "").trim()).length;
    return [...G.values()].filter(g => g.length > 1).flatMap(g => [...g].sort((a, b) => plein(b) - plein(a)).slice(1)); })();
  const [sureAll, setSureAll] = useState(""), [busy, setBusy] = useState(false);
  // v651 (« pouvoir supprimer plus rapidement ») : un clic retire (sans confirmation), « Annuler » remet les lignes retirées ;
  // cases à cocher pour retirer plusieurs personnes d'un coup
  const [undo, setUndo] = useState(null), [selA, setSelA] = useState(() => new Set());
  const retirer = async (L, txt) => { setBusy(true); await ensure(); for (const x of L) await api.del("annuaire", x.id); setBusy(false); setSureAll(""); setSelA(new Set()); setMsg(""); setUndo({ L, txt }); };
  const annuler = async () => { const u = undo; setUndo(null); if (!u) return; for (const x of u.L) { const { id, ...o } = x; await api.put("annuaire", id, o); } setMsg(u.L.length + " remise" + (u.L.length > 1 ? "s" : "")); };
  const flipSel = id => setSelA(o => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const equipes = [...new Set(annuaire.map(x => x.service).filter(Boolean))].length;
  const COLS = [["nom", "Nom"], ["poste", "Poste"], ["manager", "Manager"], ["service", "Service (BU)"], ["pole", "Pôle (responsable)"], ["email", "E-mail"]]; // v650 : nom du pôle, sur la ligne de son responsable
  return <div style={{ ...card(), display: "flex", flexDirection: "column", gap: 10 }}>
    <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}><b style={h2()}>Équipe BU ORC</b>
      <span style={{ fontSize: FZF.xs, color: T.ink500 }}>{annuaire.length} personne{annuaire.length > 1 ? "s" : ""}{equipes ? " · " + equipes + " service" + (equipes > 1 ? "s" : "") : ""}</span></div>
    <p style={small()}>Liste de choix pour le service, le manager, le parrain ou la marraine et les rencontres de chaque fiche. Le service (pôle) de chacun se déduit de son manager. Modifiez une ligne, ajoutez une personne ou collez des lignes copiées depuis Excel pour la mettre à jour.{saved ? "" : " Liste de départ de la BU ORC : elle s'enregistre au premier changement."}</p>
    {canEdit && (selA.size > 0 || undo) && <div role="status" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", background: undo ? T.surfaceAlt : T.red100, borderRadius: 8, padding: "6px 10px" }}>
      {selA.size > 0 && <><b style={{ fontSize: FZF.sm, color: T.red600 }}>{selA.size} sélectionnée{selA.size > 1 ? "s" : ""}</b>
        <button type="button" disabled={busy} onClick={() => retirer(annuaire.filter(x => selA.has(x.id)), selA.size + " personne" + (selA.size > 1 ? "s retirées" : " retirée"))} style={bt("danger")}>Retirer la sélection</button>
        <button type="button" onClick={() => setSelA(new Set())} style={bt("ghost")}>Tout désélectionner</button></>}
      {undo && !selA.size && <><span style={{ fontSize: FZF.sm, color: T.ink700 }}>{undo.txt}</span><button type="button" onClick={annuler} style={bt()}>Annuler</button></>}
    </div>}
    {annuaire.length > 0 && phone ? <ul aria-label="Équipe BU ORC" style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
      {/* v850 (lot 9 téléphone) : une carte par personne ; les champs en colonne avec leur libellé ; sélection et retrait en tête de carte */}
      {annuaire.map(x => <li key={x.id} style={{ ...phCardS(), background: selA.has(x.id) ? T.red100 : T.surfaceAlt || T.card }}>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          {canEdit && <label style={{ display: "inline-grid", placeItems: "center", width: 44, height: 44, cursor: "pointer", flex: "none" }}><input type="checkbox" aria-label={"Sélectionner " + (x.nom || "")} checked={selA.has(x.id)} onChange={() => flipSel(x.id)} style={{ width: 18, height: 18, margin: 0 }} /></label>}
          <b style={{ flex: 1, minWidth: 0, fontSize: FZF.md, fontWeight: 600, overflowWrap: "anywhere" }}>{x.nom || "Sans nom"}</b>
          {canEdit && <button type="button" disabled={busy} onClick={() => retirer([x], (x.nom || "Ligne") + " retiré")} aria-label={"Retirer : " + (x.nom || "")} title="Retirer (Annuler possible)" style={{ ...bt("ghost"), color: T.red600, minWidth: 44, minHeight: 44 }}><NavIcon name="close" size={16} /></button>}
        </div>
        <div style={{ display: "grid", gap: 8, marginTop: 4 }}>{COLS.map(([k, l]) => <label key={k} style={lab()}>{l}{canEdit
          ? <input defaultValue={x[k] || ""} key={x[k] || ""} maxLength={120} placeholder={k === "email" ? emailSuppose(x.nom) : undefined} list={k === "manager" ? "onb-dl-noms" : k === "service" ? "onb-dl-services" : undefined} onBlur={e => put(x, k, e.target.value.trim())} style={{ ...inp(), minHeight: 44 }} />
          : <span style={{ fontSize: FZF.sm, color: T.ink900, overflowWrap: "anywhere" }}>{x[k] || "—"}</span>}</label>)}</div>
      </li>)}</ul>
    : annuaire.length > 0 && <div style={{ overflowX: "auto", maxHeight: 560, overflowY: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", minWidth: 980 }}>
      <thead><tr>{canEdit && <th style={{ ...tableTh({ sticky: true }), width: 36 }}><label style={{ display: "inline-flex", padding: 4, cursor: "pointer" }}><input type="checkbox" aria-label="Tout sélectionner" checked={selA.size > 0 && selA.size === annuaire.length} onChange={e => setSelA(e.target.checked ? new Set(annuaire.map(x => x.id)) : new Set())} style={{ width: 16, height: 16, margin: 0 }} /></label></th>}
        {COLS.map(([k, l]) => <th key={k} style={tableTh({ sticky: true })}>{l}</th>)}{canEdit && <th style={{ ...tableTh({ sticky: true }), width: 48 }}><span style={srOnly}>Retirer</span></th>}</tr></thead>
      <tbody>{annuaire.map(x => <tr key={x.id} style={{ background: selA.has(x.id) ? T.red100 : "transparent" }}>{canEdit && <td style={tdS()}><label style={{ display: "inline-flex", padding: 4, cursor: "pointer" }}><input type="checkbox" aria-label={"Sélectionner " + (x.nom || "")} checked={selA.has(x.id)} onChange={() => flipSel(x.id)} style={{ width: 16, height: 16, margin: 0 }} /></label></td>}{COLS.map(([k, l]) => <td key={k} style={tdS()}>{canEdit
          ? <input defaultValue={x[k] || ""} key={x[k] || ""} maxLength={120} aria-label={l + " : " + (x.nom || "")} placeholder={k === "email" ? emailSuppose(x.nom) : undefined} list={k === "manager" ? "onb-dl-noms" : k === "service" ? "onb-dl-services" : undefined} onBlur={e => put(x, k, e.target.value.trim())} style={inp()} /> : x[k] || "—"}</td>)}
        {canEdit && <td style={{ ...tdS(), textAlign: "right", whiteSpace: "nowrap" }}><button type="button" disabled={busy} onClick={() => retirer([x], (x.nom || "Ligne") + " retiré")} aria-label={"Retirer : " + (x.nom || "")} title="Retirer (Annuler possible)" style={{ ...bt("ghost"), color: T.red600, padding: "2px 6px", minHeight: 28 }}><NavIcon name="close" size={14} /></button></td>}</tr>)}</tbody></table></div>}
    {canEdit && <><div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}><button type="button" onClick={async () => { await ensure(); await api.put("annuaire", newId(), { nom: "Nouvelle personne", poste: "", bu: "BU ORC", manager: "", service: "BU ORC" }); }} style={bt()}>＋ Personne</button>
        {doublons.length > 0 && <button type="button" disabled={busy} title="La ligne la plus complète de chaque nom est gardée ; Annuler possible" onClick={() => retirer(doublons, doublons.length + " doublon" + (doublons.length > 1 ? "s retirés" : " retiré"))} style={{ ...bt(), color: T.amber600 }}>Supprimer les doublons · {doublons.length}</button>}
        {saved && annuaire.length > 0 && (sureAll === "all" ? <><span style={{ fontSize: FZF.sm, color: T.red600 }}>Vider toute l'équipe ({annuaire.length} personnes) ?</span>
          <button type="button" disabled={busy} onClick={() => retirer(annuaire, "Équipe vidée")} style={bt("danger")}>Vider</button><button type="button" onClick={() => setSureAll("")} style={bt("ghost")}>Garder</button></>
          : <button type="button" onClick={() => setSureAll("all")} style={{ ...bt("ghost"), color: T.red600 }}>Vider l'équipe</button>)}</div>
      <label style={lab()}>Coller depuis Excel : une ligne par personne, colonnes Collaborateur, Poste, BU (BU ORC ou BU Back Office), Manager (les autres colonnes sont ignorées ; une personne déjà présente est mise à jour, une case vide ne change rien)
        <textarea value={paste} onChange={e => setPaste(e.target.value)} rows={3} style={{ ...inp(), resize: "vertical", fontFamily: T.fontMono, fontSize: FZF.xs }} /></label>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <button type="button" disabled={!paste.trim()} title={paste.trim() ? undefined : "Collez d'abord des lignes"} onClick={importer} style={{ ...bt(), opacity: paste.trim() ? 1 : 0.5, cursor: paste.trim() ? "pointer" : "not-allowed" }}>Ajouter les lignes collées</button>
        {msg && <span role="status" style={{ ...pill("ok") }}><NavIcon name="check" size={12} />{msg}</span>}</div></>}
  </div>;
}

function Gestion({ doc, canEdit, api }) {
  const L = gestionOf(doc), [nv, setNv] = useState(""), [sure, setSure] = useState(null);
  const set = M => api.setParams({ ...(doc.params || {}), gestion: M });
  return <div style={{ ...card(), display: "flex", flexDirection: "column", gap: 10 }}>
    <b style={h2()}>Qui gère les arrivées</b>
    <p style={small()}>Ces personnes créent, confirment et suppriment les arrivées, règlent le parcours type et voient toutes les arrivées. Les managers voient seulement les arrivées confirmées de leur équipe, et chaque ressource sa propre page. Indiquez le nom tel que le Cockpit l'affiche ; un prénom seul vaut pour toute personne qui porte ce prénom.</p>
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{L.map(n => <span key={n} style={{ ...pill(""), fontSize: FZF.sm, padding: "4px 6px 4px 12px" }}>{n}
      {canEdit && (sure === n ? <><button type="button" onClick={() => { setSure(null); set(L.filter(x => x !== n)); }} style={{ ...bt("danger"), minHeight: 24, padding: "0 8px", fontSize: FZF.xs }}>Retirer</button><button type="button" onClick={() => setSure(null)} style={{ ...bt("ghost"), minHeight: 24, padding: "0 8px", fontSize: FZF.xs }}>Garder</button></>
        : <button type="button" disabled={L.length < 2} title={L.length < 2 ? "Il faut au moins une personne" : "Retirer"} onClick={() => setSure(n)} aria-label={"Retirer : " + n} style={{ ...bt("ghost"), minHeight: 24, padding: "0 6px", color: T.red600 }}><NavIcon name="close" size={12} /></button>)}</span>)}</div>
    {canEdit && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      <select value={nv} onChange={e => setNv(e.target.value)} aria-label="Personne à ajouter" style={{ ...inp(), width: "auto", minWidth: 240 }}><option value="">Choisir dans l'équipe BU ORC</option>
        {annuaireOf(doc).filter(x => !estDans(x.nom, L)).map(x => <option key={x.id} value={x.nom}>{x.nom + (x.poste ? " · " + x.poste : "")}</option>)}</select>
      <button type="button" disabled={!nv} title={nv ? undefined : "Choisissez d'abord une personne"} onClick={() => { set([...L, nv]); setNv(""); }} style={{ ...bt(), opacity: nv ? 1 : 0.5 }}>＋ Ajouter</button></div>}
  </div>;
}

function Reglages({ doc, canEdit, owner, api }) {
  const p = doc.params || {}, [j, setJ] = useState(String(p.alerteJ == null ? 7 : p.alerteJ)), [ej, setEj] = useState(String(p.etonnementJ == null ? 30 : p.etonnementJ));
  const setNum = (k, s) => { const v = Number(s); if (!isNaN(v) && v >= 0 && v !== p[k]) api.setParams({ ...p, [k]: v }); };
  return <div style={{ display: "flex", flexDirection: "column", gap: 12 }}> {/* v651 : toute la largeur (« rendre la page plus large ») */}
    <div style={{ ...card(), display: "flex", flexDirection: "column", gap: 12 }}>
      <label style={lab()}>Un élément passe « Bientôt » ce nombre de jours avant son échéance
        <input type="number" min="0" value={j} readOnly={!canEdit} onChange={e => setJ(e.target.value)} onBlur={() => setNum("alerteJ", j)} style={{ ...inp(), maxWidth: 120 }} /></label>
      <label style={lab()}>Le rapport d'étonnement est à remettre ce nombre de jours après l'arrivée
        <input type="number" min="0" value={ej} readOnly={!canEdit} onChange={e => setEj(e.target.value)} onBlur={() => setNum("etonnementJ", ej)} style={{ ...inp(), maxWidth: 120 }} /></label></div>
    <Gestion doc={doc} canEdit={canEdit} api={api} />
    <Annuaire annuaire={annuaireOf(doc)} saved={Object.keys(doc.annuaire || {}).length > 0} canEdit={canEdit} api={api} />
    <div style={card()}><b style={h2()}>Page de l'arrivant</b>
      <p style={{ ...small(), marginTop: 6 }}>Quand le champ « Compte Cockpit » d'une fiche correspond à la personne connectée, elle ne voit que son parcours : accueil et fondations, immersion, appropriation et rapport d'étonnement. L'étape « Côté RH et manager » lui reste cachée. Le bouton « Voir comme la ressource » (liste des arrivées ou fiche) montre cette page.</p></div>
    <div style={card()}><b style={h2()}>Accès à la page</b>
      <p style={{ ...small(), marginTop: 6 }}>{owner ? "Les personnes qui voient et modifient cette page se règlent dans le Cockpit (propriétaire) : " : "Les personnes qui ont accès à cette page sont réglées par le propriétaire du Cockpit."}
        {owner && (Array.isArray(doc.access) && doc.access.length ? doc.access.join(", ") : "personne pour l'instant")}</p></div>
  </div>;
}

// v646 (demandé : « garder l'organigramme de la BU ORC, ça permet de bien comprendre la BU ») : organigramme construit à partir de
// l'annuaire (collection annuaire, saisie dans Réglages › Annuaire) — direction en tête, un cadre par pôle avec son responsable et son équipe.
// Aucun nom dans le code (dépôt public) : tout vient des données de la page.
// v649 : nom de BU / service normalisé (« bu orc » → « BU ORC », « back office » → « BU Back Office »)
const buNorm = v => { const t = String(v || "").trim(); if (!t) return ""; const n = norm(t).replace(/^bu\s+/, ""); return n === "orc" ? "BU ORC" : n === "back office" || n === "backoffice" ? "BU Back Office" : t; };
const initialesDe = n => String(n || "").split(/[\s-]+/).filter(w => /^\p{L}/u.test(w)).slice(0, 2).map(w => w[0].toUpperCase()).join("");
// v650 (maquette v649 n° 1 « Arbre par pôles » choisie) ; v651 (« la réalité est moche, fais vraiment le même design ») : mêmes mesures,
// couleurs et traits que la maquette — direction en carte blanche, trait vertical, barre horizontale, une carte de 232 px par pôle (liseré
// de 4 px, initiales à la couleur du pôle : CAT_PALETTE du thème), nom du pôle en couleur, équipe en liste, pied BU + effectif.
// Données : annuaire seulement (aucun nom dans le code) ; nom du pôle = colonne « Pôle » de l'annuaire sur la ligne du responsable.
const ORG_CSS = ".onb-t1{overflow-x:auto;padding:10px 0 30px}.onb-t1-tree{display:flex;flex-direction:column;align-items:center;min-width:max-content}"
  + ".onb-t1-v{width:2px;height:26px;background:var(--org-l)}"
  + ".onb-t1-row{position:relative;display:flex;gap:34px;align-items:flex-start;justify-content:center}"
  + ".onb-t1-row::before{content:'';position:absolute;top:0;left:116px;right:116px;height:2px;background:var(--org-l)}.onb-t1-row.one::before{display:none}"
  + ".onb-t1-pole{position:relative;margin-top:26px;width:232px;border-radius:16px;overflow:hidden}"
  + ".onb-t1-pole::before{content:'';position:absolute;left:50%;top:-26px;height:26px;width:2px;background:var(--org-l)}"
  + ".onb-t1-pole{overflow:visible}.onb-t1-in{border-radius:16px;overflow:hidden}"
  + ".onb-t1-li{display:flex;gap:9px;align-items:center;padding:5px 6px;border-radius:9px}.onb-t1-li:hover{background:var(--org-h)}";
const inkOnLocal = c => { const h = String(c || "").replace("#", ""); if (h.length !== 6) return T.onFill; const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.45 ? T.ink900 : T.onFill; };
function OrgAv({ nom, size, col }) {
  return <span aria-hidden="true" style={{ display: "inline-grid", placeItems: "center", width: size, height: size, borderRadius: 999, background: col, color: inkOnLocal(col), fontSize: Math.round(size * 0.38), fontWeight: 600, flexShrink: 0, fontFamily: T.font }}>{initialesDe(nom)}</span>;
}
function OrgTag({ bu }) { const bo = /back/i.test(String(bu || "")); return bu ? <span style={{ fontSize: 12, fontWeight: 600, borderRadius: 5, padding: "2px 7px", whiteSpace: "nowrap", background: bo ? T.amber100 : T.info100, color: bo ? T.amber600 : T.info600 }}>{bu}</span> : null; }
const MBadge = () => <span title="Manager" style={{ display: "inline-grid", placeItems: "center", width: 18, height: 18, borderRadius: 4, background: CAT_PALETTE[7], color: inkOn(CAT_PALETTE[7]), fontSize: 12, fontWeight: 600, marginLeft: 4, verticalAlign: "1px" }}>M</span>;
const nomBtn = (p, onPerson, st) => <button type="button" onClick={() => onPerson && onPerson(p)} title={"Ouvrir la page de " + p.nom} style={{ border: "none", background: "transparent", padding: 0, margin: 0, font: "inherit", color: "inherit", cursor: onPerson ? "pointer" : "default", textAlign: "left", position: "relative", ...st }}>{p.nom}</button>;
function OrgPole({ c, k, team, kids, onPerson }) {
  const col = CAT_PALETTE[k % CAT_PALETTE.length], soft = (isDarkMode() ? CAT_SOFT_DARK : CAT_SOFT)[k % CAT_SOFT.length];
  return <div className="onb-t1-pole"><div className="onb-t1-in" style={{ background: T.card, boxShadow: T.shadowCard }}>
    <div style={{ padding: "12px 14px 10px", display: "flex", gap: 10, alignItems: "center", borderTop: "4px solid " + col }}><OrgAv nom={c.nom} size={36} col={col} />
      <div style={{ minWidth: 0 }}><div style={{ fontSize: 13.5, fontWeight: 600, color: T.ink900 }}>{nomBtn(c, onPerson)}{team.length > 0 && <MBadge />}</div><div style={{ fontSize: 12, color: T.ink500 }}>{c.poste}</div></div></div>
    <div style={{ fontFamily: T.fontDisplay, fontSize: 12, fontWeight: 600, color: T.ink700, padding: "0 14px 6px", display: "flex", gap: 6, alignItems: "center" }}><i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 3, background: col }} />{c.pole || c.poste || "Équipe"}</div>
    {team.length > 0 && <ul style={{ listStyle: "none", margin: 0, padding: "4px 8px 10px", borderTop: "1px solid " + T.line, "--org-h": soft }}>
      {team.map(x => <li key={x.id} className="onb-t1-li"><OrgAv nom={x.nom} size={24} col={col} />
        <div style={{ minWidth: 0 }}><div style={{ fontSize: 12.5, fontWeight: 500, color: T.ink900 }}>{nomBtn(x, onPerson)}{kids(x).length > 0 && <MBadge />}</div>
          <div style={{ fontSize: 12, color: T.ink500, lineHeight: 1.25 }}>{x.poste}{x.manager && norm(x.manager) !== norm(c.nom) ? " · sous " + String(x.manager).split(" ")[0] : ""}</div></div></li>)}
    </ul>}
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 14px 10px", borderTop: "1px solid " + T.line }}><OrgTag bu={c.bu} /><span style={{ fontSize: 12, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{team.length + 1} pers.</span></div>
  </div></div>;
}
// v850 (lot 9 téléphone) : au téléphone, l'organigramme se lit en liste emboîtée (responsable, poste, nombre de personnes ; trait à gauche par niveau)
function OrgLigne({ p, n, onPerson, col, lead }) {
  return <div style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 44, padding: "4px 0" }}><OrgAv nom={p.nom} size={lead ? 32 : 26} col={col} />
    <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: lead ? FZF.md : FZF.sm, fontWeight: lead ? 600 : 500, color: T.ink900 }}>{nomBtn(p, onPerson, { minHeight: 24 })}</div>
      <div style={{ fontSize: 12, color: T.ink500 }}>{[p.pole && lead ? p.pole : "", p.poste].filter(Boolean).join(" · ")}</div></div>
    {n > 1 && <span style={{ fontSize: 12, color: T.ink500, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{n} pers.</span>}</div>;
}
function OrgBranche({ p, d, kids, all, onPerson, col }) {
  const K = kids(p).sort((x, y) => all(y).length - all(x).length || String(x.nom).localeCompare(String(y.nom), "fr"));
  return <li style={{ listStyle: "none" }}><OrgLigne p={p} n={all(p).length + 1} onPerson={onPerson} col={col} lead={d < 2} />
    {K.length > 0 && d < 10 && <ul style={{ margin: "0 0 0 12px", padding: "0 0 0 12px", borderLeft: "2px solid " + T.line }}>{K.map(c => <OrgBranche key={c.id} p={c} d={d + 1} kids={kids} all={all} onPerson={onPerson} col={col} />)}</ul>}</li>;
}
function Organigramme({ annuaire, onPerson, avecParcours }) {
  const A = annuaire || [], byNom = new Map(A.map(x => [norm(x.nom), x])), phone = usePhone();
  const kids = p => A.filter(x => norm(x.manager) === norm(p.nom) && norm(x.nom) !== norm(p.nom));
  const all = (p, d = 0) => (d > 10 ? [] : kids(p).sort((x, y) => all(y, d + 1).length - all(x, d + 1).length || String(x.nom).localeCompare(String(y.nom), "fr")).flatMap(c => [c, ...all(c, d + 1)]));
  const roots = A.filter(x => !String(x.manager || "").trim() || !byNom.has(norm(x.manager))).sort((x, y) => all(y).length - all(x).length);
  if (!A.length) return <div style={{ ...card(), color: T.ink500, fontSize: FZF.sm }}>L'organigramme se construit à partir de l'annuaire : collez l'équipe dans Réglages › Annuaire (nom, poste, BU, manager).</div>;
  let k = 0;
  if (phone) return <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
    <span style={{ fontSize: FZF.xs, color: T.ink500 }}>{A.length} personne{A.length > 1 ? "s" : ""} · touchez un nom pour ouvrir sa page{avecParcours ? " (" + avecParcours + " avec un parcours d'intégration)" : ""}</span>
    {roots.map(r => <ul key={r.id} aria-label={"Organigramme : " + r.nom} style={{ ...card(), margin: 0, padding: "6px 12px" }}>
      {kids(r).length ? <OrgBranche p={r} d={0} kids={kids} all={all} onPerson={onPerson} col={T.teal500} /> : <li style={{ listStyle: "none" }}><OrgLigne p={r} n={1} onPerson={onPerson} col={T.teal500} lead /></li>}</ul>)}
  </div>;
  return <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
    <style>{ORG_CSS}</style>
    <span style={{ fontSize: FZF.xs, color: T.ink500 }}>{A.length} personne{A.length > 1 ? "s" : ""} · cliquez sur un nom pour ouvrir sa page{avecParcours ? " (" + avecParcours + " avec un parcours d'intégration)" : ""} · nom d'un pôle : colonne « Pôle » de Réglages › Annuaire</span>
    {roots.map(r => { const poles = kids(r).sort((x, y) => all(y).length - all(x).length || String(x.nom).localeCompare(String(y.nom), "fr"));
      return <div key={r.id} className="onb-t1" style={{ "--org-l": T.contour || T.line }}><div className="onb-t1-tree">
        <div style={{ background: T.card, borderRadius: 16, boxShadow: T.shadowCard, padding: "14px 18px", display: "flex", gap: 12, alignItems: "center", minWidth: 250 }}>
          <OrgAv nom={r.nom} size={44} col={T.teal500} />
          <div><div style={{ fontSize: 15, fontWeight: 600, color: T.ink900 }}>{nomBtn(r, onPerson)}{poles.length > 0 && <MBadge />}</div><div style={{ fontSize: 12.5, color: T.ink500 }}>{r.poste}</div>
            <div style={{ marginTop: 6, display: "flex", gap: 6, alignItems: "center" }}><OrgTag bu={r.bu} /><span style={{ fontSize: 12, color: T.ink500 }}>{all(r).length + 1} personnes</span></div></div></div>
        {poles.length > 0 && <><div className="onb-t1-v" />
          <div className={"onb-t1-row" + (poles.length === 1 ? " one" : "")}>{poles.map(c => <OrgPole key={c.id} c={c} k={k++} team={all(c)} kids={kids} onPerson={onPerson} />)}</div></>}
      </div></div>; })}
  </div>;
}
// v652 : une arrivée neuve (bouton « Nouvelle arrivée », ou depuis l'organigramme avec nom / poste / manager / service déjà remplis)
function nouvelleArrivee(me, patch) { const F = {}, Rr = {}, M = {}; materielDepart().forEach((o, i) => { M[newId() + "m" + i] = { ...o, ordre: i }; }); formationsDepart().forEach((o, i) => { F[newId() + i] = { ...o, ordre: i }; }); servicesDepart().forEach((o, i) => { Rr[newId() + "s" + i] = { ...o, ordre: i }; });
  return { nom: "", poste: "", service: "", contrat: "cdi", arrivee: addDays(todayIso(), 14), manager: "", parrain: "", note: "", compte: "", done: {}, na: {}, quand: {}, com: {},
    materiel: M, qui: {}, rencontres: Rr, formations: F, etonnement: {}, statut: "brouillon", creeLe: new Date().toISOString(), creePar: me || "", ...(patch || {}) }; }
// v652 (demandé : « tout lier entre l'organigramme et les parcours : un clic sur le nom d'une personne ouvre sa page en pop-up ») :
// la fenêtre montre son parcours (fiche de l'arrivée) s'il existe, sinon sa carte d'équipe (poste, BU, manager, équipe — chaque nom
// s'ouvre à son tour) avec « Créer son parcours d'intégration ».
function PersonPop({ p, doc, annuaire, arr, onClose, onPerson, ficheProps, canCreate, onCreate }) {
  const box = React.useRef(null);
  useEffect(() => { const k = e => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); if (box.current) box.current.focus(); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const mgr = annuaire.find(x => norm(x.nom) === norm(p.manager)), equipe = annuaire.filter(x => norm(x.manager) === norm(p.nom) && norm(x.nom) !== norm(p.nom));
  const lien = x => <button key={x.id || x.nom} type="button" onClick={() => onPerson(x)} style={{ border: "none", background: "transparent", padding: "2px 0", color: T.info600, fontFamily: T.font, fontSize: FZF.sm, fontWeight: 500, cursor: "pointer", textAlign: "left", minHeight: 24 }}>{x.nom}</button>;
  return <div style={{ position: "fixed", inset: 0, zIndex: 90, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "4vh 12px", overflowY: "auto" }}>
    <div aria-hidden="true" onMouseDown={onClose} style={{ position: "fixed", inset: 0, background: T.navy900, opacity: 0.4 }} />
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={p.nom} style={{ position: "relative", width: arr ? "min(1180px, 100%)" : "min(560px, 100%)", background: T.surface, borderRadius: 20, padding: 18, display: "flex", flexDirection: "column", gap: 12, outline: "none" }}>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <OrgAv nom={p.nom} size={44} col={T.teal500} />
        <div style={{ minWidth: 0, flex: 1 }}><div style={{ fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 500, color: T.ink900 }}>{p.nom}</div>
          <div style={{ fontSize: FZF.sm, color: T.ink500 }}>{[p.poste, p.pole].filter(Boolean).join(" · ")}</div></div>
        <OrgTag bu={p.bu} />
        <button type="button" onClick={onClose} aria-label="Fermer" style={{ ...bt("ghost"), minWidth: 32 }}><NavIcon name="close" size={16} /></button>
      </div>
      {arr ? <Fiche {...ficheProps} a={arr} onBack={onClose} />
        : <div style={{ ...card(), display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "grid", gridTemplateColumns: "120px 1fr", gap: "6px 12px", fontSize: FZF.sm }}>
            <span style={{ color: T.ink500 }}>Manager</span><span>{mgr ? lien(mgr) : p.manager || "—"}</span>
            <span style={{ color: T.ink500 }}>Service</span><span style={{ color: T.ink900 }}>{p.service || p.bu || "—"}</span>
            {p.email && <><span style={{ color: T.ink500 }}>E-mail</span><span style={{ color: T.ink900, overflowWrap: "anywhere" }}>{p.email}</span></>}
            <span style={{ color: T.ink500 }}>Équipe directe</span><span style={{ display: "flex", flexDirection: "column" }}>{equipe.length ? equipe.map(lien) : <span style={{ color: T.ink500 }}>—</span>}</span>
          </div>
          <p style={{ ...small(), margin: 0 }}>Pas de parcours d'intégration pour cette personne.</p>
          {canCreate && <button type="button" onClick={() => onCreate(p)} style={{ ...bt("pri"), alignSelf: "flex-start" }}>Créer son parcours d'intégration</button>}
        </div>}
    </div>
  </div>;
}
export function OnboardingRh({ doc: doc0, api, canEdit, owner, gestion, tabs: tabsOk, me, tab: tabP, onTab }) { // v755 : gestion = Admin de la page (Accès par page) ; tabs = sous-pages permises
  const doc = { ...EMPTY_ONB, ...(doc0 || {}) };
  const TABS_OK = Array.isArray(tabsOk) ? TABS.filter(t => tabsOk.includes(t[0])) : TABS;
  const [tabS, setTabS] = useState("arrivees"), tab0 = tabP && TABS_OK.some(t => t[0] === tabP) ? tabP : tabS, tab = TABS_OK.some(t => t[0] === tab0) ? tab0 : (TABS_OK[0] || [""])[0];
  const setTab = t => { setTabS(t); if (onTab) onTab(t); };
  const [openId, setOpenId] = useState(null), [commeMgr, setCommeMgr] = useState(null), [pers, setPers] = useState(null); // v652 : fenêtre d'une personne
  const taches = useMemo(() => tachesOf(doc), [doc.taches]); // eslint-disable-line react-hooks/exhaustive-deps -- tachesOf ne lit que doc.taches
  const alerteJ = Number((doc.params || {}).alerteJ) >= 0 ? Number((doc.params || {}).alerteJ) : 7;
  const ej0 = (doc.params || {}).etonnementJ, etonJ = ej0 != null && Number(ej0) >= 0 ? Number(ej0) : 30;
  const arr = Object.entries(doc.arrivees || {}).map(([id, a]) => ({ ...a, id }));
  // rôles : gestion (direction de BU, RH, propriétaire) > ressource (sa propre page) > manager (son équipe)
  const gere = !!owner || !!gestion || estDans(me, gestionOf(doc));
  const mine = !gere && norm(me) ? arr.find(a => norm(a.compte) && norm(a.compte) === norm(me)) : null;
  const estManager = !gere && !mine && norm(me) && arr.some(a => confirmee(a) && norm(a.manager) === norm(me));
  const tete = <><style>{FX_CSS}</style><Choix annuaire={annuaireOf(doc)} /></>;
  const wrap = { display: "flex", flexDirection: "column", gap: 12, minWidth: 0 };
  if (mine) return <div style={wrap}>{tete}
    <PageHead title="Mon intégration" sub={"Bienvenue" + (mine.nom ? ", " + mine.nom : "")} />
    {confirmee(mine) ? <ArrivantView a={mine} taches={taches} alerteJ={alerteJ} etonJ={etonJ} canEdit={canEdit} me={me} api={api} />
      : <div style={card()}><b style={h2()}>Votre parcours d'intégration se prépare</b><p style={{ ...small(), marginTop: 6 }}>La RH et votre manager finalisent votre arrivée. Votre parcours apparaîtra ici dès qu'elle sera confirmée.</p></div>}
  </div>;
  // vue manager : la sienne, ou celle d'un manager choisi par la RH ou la direction (aperçu)
  if (estManager || (gere && commeMgr)) { const qui = gere ? commeMgr : me;
    return <div style={wrap}>{tete}
      <PageHead title="Onboarding de mon équipe" sub={"Arrivées dont " + (gere ? qui + " est" : "vous êtes") + " le manager"} />
      {gere && <div style={{ ...card(), background: T.teal100, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <span style={{ fontSize: FZF.sm, color: T.ink900 }}>Aperçu du tableau de bord de {qui} : il ne voit que les arrivées confirmées de son équipe</span><span style={{ flex: 1 }} />
        <button type="button" onClick={() => { setCommeMgr(null); setOpenId(null); }} style={bt()}>← Revenir à la vue RH et direction</button></div>}
      <Arrivees doc={doc} taches={taches} alerteJ={alerteJ} etonJ={etonJ} canEdit={canEdit} me={me} api={api} openId={openId} setOpenId={setOpenId} role="manager" moi={qui} />
    </div>; }
  if (!gere) return <div style={wrap}>{tete}
    <PageHead title="Onboarding RH" sub="Arrivées et parcours d'intégration" />
    <div style={card()}><b style={h2()}>Aucune arrivée à suivre pour l'instant</b><p style={{ ...small(), marginTop: 6 }}>Cette page affiche le parcours des nouvelles ressources que vous accompagnez en tant que manager, ou votre propre parcours si vous venez d'arriver. Les arrivées sont créées et confirmées par la RH et la direction de la BU.</p></div>
  </div>;
  return <div style={wrap}>{tete}
    <PageHead title="Onboarding RH" sub="Arrivées et parcours d'intégration" />
    <div role="tablist" aria-label="Onboarding RH" style={{ display: "flex", gap: 4, borderBottom: "1px solid " + T.line, flexWrap: "wrap" }}>
      {TABS_OK.map(([id, l]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => { setTab(id); setOpenId(null); }}
        style={{ border: "none", background: "transparent", padding: "8px 12px", fontFamily: T.font, fontSize: FZF.sm, fontWeight: tab === id ? 600 : 500, color: tab === id ? T.ink900 : T.ink500, borderBottom: "2px solid " + (tab === id ? T.teal600 : "transparent"), cursor: "pointer", marginBottom: -1 }}>{l}</button>)}
    </div>
    {tab === "arrivees" && <Arrivees doc={doc} taches={taches} alerteJ={alerteJ} etonJ={etonJ} canEdit={canEdit} me={me} api={api} openId={openId} setOpenId={setOpenId} role="gestion" onVoirManager={m => { setOpenId(null); setCommeMgr(m); }} />}
    {tab === "parcours" && <Parcours doc={doc} taches={taches} canEdit={canEdit} api={api} />}
    {tab === "orga" && <Organigramme annuaire={annuaireOf(doc)} onPerson={setPers} avecParcours={annuaireOf(doc).filter(p => arr.some(a => norm(a.nom) === norm(p.nom))).length} />}
    {pers && (() => { const A = annuaireOf(doc), a = arr.find(x => norm(x.nom) === norm(pers.nom));
      return <PersonPop p={pers} doc={doc} annuaire={A} arr={a || null} onClose={() => setPers(null)} onPerson={setPers} canCreate={canEdit}
        ficheProps={{ taches, alerteJ, etonJ, canEdit, me, api, annuaire: A, role: "gestion", mails: doc.mails }}
        onCreate={async p => { await api.put("arrivees", newId(), nouvelleArrivee(me, { nom: p.nom, poste: p.poste || "", manager: p.manager || "", service: p.service || p.bu || "" })); }} />; })()}
    {tab === "reglages" && <Reglages doc={doc} canEdit={canEdit} owner={owner} api={api} />}
  </div>;
}
// ===== FIN PAGE =====
