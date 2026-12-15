// v262 (demandé : « un onglet spécial pour les Achats / Appro, pour le suivi des appros des composants qu'on installe sur nos ORC ;
// le responsable achats travaille le fond sur son Claude, je lui fournis la forme, comme pour Jérémie ») : page « Achats / Appro ».
// Forme de départ : Accueil (chiffres, à traiter en premier), Par PJ, Commandes, Composants, Fournisseurs, Réglages (propriétaire).
// Les dates de besoin partent de l'arrivée de chaque PJ dans le planning (moins une marge réglable). Données : document Firestore
// planning/achats (préfixe beta_ en bêta), une entrée par élément. Le planning n'est que lu (rows).
// La partie entre les repères DÉBUT PAGE / FIN PAGE est échangée avec le Claude du responsable achats (npm run kit:achats /
// npm run import:achats) : elle n'importe que React, le thème, PageHead et NavIcon.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { T, FZF } from "../theme";
import { PageHead, NavIcon } from "./SharedUI";

// ===== DÉBUT PAGE (kit Achats : tout ce qui suit jusqu’à FIN PAGE est échangé avec le Claude du responsable achats — scripts/achats-kit.js / achats-import.js) =====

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
// le même filtre sans crochet dans le code appelant (tableau rendu dans une fonction ou une condition) :
//   <WithColF rows={lignes} getters={{ … }}>{fc => <>…<FBar fc={fc} labels={…} /><table>… fc.rows …</table></>}</WithColF>
function WithColF({ rows, getters, sortBy, children }) { const fc = useColF(rows, getters, sortBy); return children(fc); }


/* ---------- Modèle de données ----------
   fournisseurs { [id]: { nom, nomOdoo, ltJ, ltTransportJ, note } }      LT fournisseur en jours calendaires ; LT transport en jours ouvrés, toujours appliqué
                (transport géré par Enogia) : ajouté à la date de livraison d'une PO (date chez le fournisseur), retiré pour le rétro-planning
                nomOdoo = nom du fournisseur dans Odoo s'il diffère de nom (facultatif) : sert à relier le fournisseur des PO
                (anciens champs contact, email, tel conservés s'ils existent, plus affichés : doublon avec l'ERP)
   composants   { [id]: { ref, designation, type, famille, fournisseurId, delaiJ, actif, scopes, enfants: [{ ref, qte }], note } }   = articles
                type = "achat" (défaut) ou "orc" (machine produite : pas de fournisseur, LT ni scope) ; ancien champ orc (true/false) encore lu
                familleOrc (machine ORC) = famille de la machine (180LT, 180MT…) = début de la gamme de l'ordo ; à la création d'une fiche, seuls
                les modèles de la famille de la machine sont proposés (aucune famille ne correspond : tous)
                famille = scope de l'article d'achat (nom d'un scope de params.scopes)
                scopes (machine ORC) = { [scope]: { actif, decalJ } } : actif = ligne vide créée dans chaque nouvelle fiche si la nomenclature
                n'a aucun composant dans ce scope ; decalJ = arrivée souhaitée du scope par rapport à l'arrivée machine (− avant, + après)
                ref = code article : E12345, ou E12345-01 pour une option (01 à 99) ; sans la version. Non modifiable après création.
                DEV #14 : version = lettre(s) de version (A, B, C… ; vide = pas de version), non modifiable après création (nouvelle version = nouvel article).
                Clé de l'article (calculée, non enregistrée) = ref + « - » + version (E12345-01-A), ou ref seule sans version : unique.
                C'est cette clé qui sert partout : nomenclatures (enfants.ref), lignes des fiches (ref), modèle des fiches, PO (réf Odoo).
                Dans la page, a.ref vaut la clé ; la réf enregistrée est a.refArt (recopiée dans ref à l'écriture).
                delaiJ = LT article : remplace le LT fournisseur s'il vaut plus de 1 (vide, 0 ou 1 = LT du fournisseur)
                type "orc" : proposé comme modèle dans les fiches ; actif = false : masqué des listes, gardé pour l'historique
                enfants = nomenclature de l'article : [{ ref, qte, option }] (ancien format { composantId, qte } encore lu)
                option = nom d'un groupe d'options (vide = composant standard, toujours ajouté). Les composants d'un même groupe sont des
                alternatives : un seul est retenu à la configuration de la machine. Groupe d'un seul composant = facultatif (inclure ou non).
   projets      { [id]: { projet, machine, modele, marge, dateDebut, note } }       une fiche par machine ; projet = n° de projet de l'ordo (figé) ;
                machine = n° de machine choisi dans l'ordo (pj du planning), unique ; absent de l'ordo : erreur affichée, la fiche n'est jamais supprimée ; modele = réf d'un article ORC ; note = commentaire libre ;
                dateDebut = date d'arrivée retenue, figée sur la fiche (reprise de l'ordo à la création, mise à jour manuelle, modifiable pour simuler).
                Ancienne fiche sans dateDebut : arrivée de l'ordo (machine, sinon projet) jusqu'à ce qu'elle soit figée.
                scopesDecal = { [scope]: decalJ } : décalages des scopes copiés du modèle ORC à la création, puis figés
                config = { statut: "brouillon" | "finalisee", choix: { [clé de groupe]: ref retenue } } : configuration machine si le modèle a des options ;
                clé = nom du groupe (options du modèle, lignes N1) ou « réf N1 › groupe » (options de la nomenclature d'un N1, lignes N2).
                En brouillon, la nomenclature n'est pas encore créée dans la fiche.
                Finalisée avec des groupes « choisir 1 » sans choix (version pas encore connue) : la fiche est « Options à préciser » (calculé, rien de plus
                n'est enregistré) ; chaque groupe sans choix a une ligne vide (ref vide, optKey = clé du groupe, scope des composants du groupe), en alerte.
                verrou = true : configuration verrouillée (verrouLe = date ISO) : plus d'ajout, de modification ni de suppression de lignes ;
                attribution des PO, date d'arrivée, marge et commentaire restent modifiables.
   lignes       { [id]: { projetId, parentId, ref, composantId, designation, famille, fournisseurId, qte, dateBesoin, lieuLiv, poId, note, pj } }
                nomenclature de la fiche, parentId vide = niveau 1. Structure copiée à la création puis figée : une nomenclature modifiée ensuite
                ne change pas les fiches existantes. Désignation, fournisseur et LT suivent l'article (lien par ref) ; designation et fournisseurId
                ne servent que de secours ou pour une réf hors catalogue. ref vide = famille standard à configurer.
                Une ligne avec un PO attribué (non annulé) est verrouillée : il faut retirer le PO pour la modifier ou la supprimer.
                lieuLiv : plus affiché ni exigé (sujet à revoir côté nomenclatures pour les N2 expédiés chez les sous-traitants), conservé s'il existe.
                optKey = clé du groupe d'options dont la ligne est issue (vide = composant standard ou ajout manuel)
                famille = scope ; decalJ = décalage propre à cette machine, en jours, toujours modifiable (même verrouillée).
                livreSansPo = true : ligne livrée sans PO (régularisation, propriétaire de la page seulement) ; livreSansPoLe = date AAAA-MM-JJ.
                Verrouille la ligne comme un PO ; affecter un PO l'efface.
                (anciens champs encore lus s'ils existent : po, statut, datePrevue, dateRecue)
                DEV #13, transport (onglet Transport) : transportNonGere = true : Enogia ne gère pas le transport de ce composant sur cette fiche
                (le LT transport du fournisseur ne s'applique plus à cette ligne ; fournisseur et autres fiches inchangés) ;
                transportStatut = "aplanifier" | "planifie" | "livre" (vide = à planifier, ou livré si la PO est reçue) ;
                transportDate = date de livraison prévue (planifié) ou réelle (livré), AAAA-MM-JJ ; transportNote = transporteur, n° de suivi.
   po           { [id]: { numero, ligne, ref, designation, qte, dateCommande, dateLivraison, statut, projet, fournisseur, fournisseurOdooId,
                          source, odooId, qteRecue, annule, majOdoo, projets } }
                DEV #13 : projets = liste des n° de projet de la ligne (Odoo : étiquettes Many2many, ex. ["PJ0472", "PJ0461"]) ;
                projet = les mêmes n° joints par « , » (texte, gardé pour compatibilité). Une PO peut porter plusieurs projets.
                La page lit projets, sinon découpe projet (virgule, point-virgule) : anciennes lignes et saisies acceptées.
                fournisseur = nom du fournisseur de la commande (Odoo : partner_id de purchase.order ; saisie : nom tapé) ; relié à un fournisseur
                de la page par son nom ou son nomOdoo (sans tenir compte des accents, espaces ni majuscules). Sans fournisseur (anciennes lignes) :
                fournisseur de l'article de même réf. fournisseurOdooId = id du partenaire Odoo (écrit par le serveur seulement).
                saisie manuelle : id = p<numero>_<ligne>, source vide ; import Odoo : id = o<id de purchase.order.line>, source = "odoo", lecture seule ici
   params       { marge, scopes, scopeNiveaux, odoo, odooDemande }   scopes = liste ordonnée des noms de scope (défaut : SCOPES_DEF) ;
                scopeNiveaux = { [scope]: "N1" | "N2" } (absent = N1). Scope N1 : suivi par les chefs de projet, créé par défaut dans les fiches,
                réglé sur les machines ORC. Scope N2 : classement des composants N2, suivi par les achats uniquement ;   marge par défaut des nouvelles fiches (jours) ;
                odoo = { domaine, base, login, protocole, champProjet, depuis, seulementFiches, auto } : connexion Odoo SANS la clé API ;
                odooDemande = date ISO écrite par le bouton « Synchroniser maintenant » ;
                scopeFournisseurs = { [scope]: id de fournisseur } : fournisseur par défaut du scope, pris pour une ligne sans article ni fournisseur
                (son LT donne le rétro-planning théorique et le Gantt avant le choix de l'article)
   odooSync     { etat, debut, fin, nb, ajoutees, maj, annulees, message, cle }   compte rendu écrit UNIQUEMENT par le serveur (jamais par la page)
   access       [ e-mails ]     qui voit et modifie la page (en plus du propriétaire)
   Date de besoin (si non saisie) : N1 = arrivée machine + décalage du scope (fiche) + décalage de la ligne ;
                                    N2 = commande au plus tard du N1 + décalage de la ligne (tous les composants doivent être
                                    disponibles au passage de la commande du N1, pour être envoyés chez son fournisseur).
   Rétro-planning : N1 : livraison cible = besoin − marge ; N2 : livraison cible = besoin (pas de marge en plus).
   Dans les deux cas : commande au plus tard = livraison cible − LT (article, sinon fournisseur) − LT transport du fournisseur.
   Rien de calculé n'est enregistré : tout est recalculé à chaque affichage.

   ---------- Synchronisation Odoo : contrat pour la fonction serveur (à écrire par Gabriel, hors de cette page) ----------
   La page n'appelle jamais Odoo et ne voit jamais la clé API. Une fonction serveur (Cloud Function ou tâche planifiée) :
   - lit la clé dans un coffre de secrets (ex. secret ODOO_API_KEY), jamais dans Firestore ni dans le dépôt ;
   - se déclenche la nuit si params.odoo.auto, et quand params.odooDemande devient plus récent que odooSync.fin ;
   - lit dans Odoo (domaine params.odoo.domaine, base, login ; protocole "jsonrpc" Odoo 14 à 18 ou "json2" Odoo 19+) :
       purchase.order.line [id, order_id, sequence, product_id, name, product_qty, qty_received, date_planned, state, <champProjet>]
       DEV #13 : <champProjet> est maintenant un Many2many (étiquettes de projet PJ0472, PJ0461…) : la valeur lue est une liste d'id ;
       le serveur prend le modèle lié dans fields_get(<champProjet>).relation puis lit display_name de ces id (un seul appel groupé par passage).
       Un ancien champ texte (char) reste accepté : sa valeur est découpée sur la virgule.
       purchase.order      [name, date_approve, date_order, state, partner_id] ; product.product [default_code]
     filtre : commandes non annulées depuis params.odoo.depuis ; si seulementFiches, au moins un des projets de la ligne présent dans projets.*.projet ;
   - écrit chaque ligne dans po["o" + id] : numero = order.name ; ligne = rang de la ligne dans la commande (tri sequence puis id) ;
     ref = default_code ; designation = name ; qte = product_qty ; qteRecue = qty_received ; dateCommande = date_approve sinon date_order (AAAA-MM-JJ) ;
     dateLivraison = date_planned (AAAA-MM-JJ) ; projets = noms des étiquettes du champ champProjet, normalisés (majuscules, sans espace,
     sans zéros en tête, v590 : « pj 0472 » → « PJ472 », comme le reste du Cockpit), sans doublon ; projet = projets joints par « , » (vide si aucun) ;
     fournisseur = nom du partner_id de la commande (texte, vide si absent) ; fournisseurOdooId = id du partner_id ; source = "odoo" ; odooId = id ; majOdoo = date ISO ;
     statut : brouillon ou à approuver → "apasser" ; demande de prix envoyée → "envoyee" ; commande confirmée → "attente" ; qteRecue ≥ qte → "livre" ;
   - ligne annulée ou disparue d'Odoo : annule = true si elle est affectée à une ligne de nomenclature (poId), sinon suppression ;
   - ne modifie jamais les lignes source vide (saisies à la main) ni le champ poId des lignes de nomenclature ;
   - écrit en fin de passage odooSync = { etat: "ok" | "erreur" | "en_cours", debut, fin, nb, ajoutees, maj, annulees, message, cle: true si le secret existe }. */
export const EMPTY_ACHATS = { composants: {}, lignes: {}, fournisseurs: {}, projets: {}, po: {}, params: { marge: 10 }, access: [] };
export const STATUTS = [["apasser", "Cde à passer"], ["envoyee", "Cde envoyée"], ["attente", "Attente de livraison"], ["livre", "Livré"]];
const ST_LABEL = Object.fromEntries(STATUTS);
const LEGACY_ST = { besoin: "apasser", consult: "apasser", commande: "envoyee", confirme: "attente", expedie: "attente", recu: "livre" };
const SCOPES_DEF = ["SKID", "ARMOIRE", "POMPE CYCLE", "AIR COOLER", "VOLUTE", "TURBINE", "POMPE DE LUB", "POMPE DE COOLING",
  "ELEC CTRL", "CHOKE", "ELEC PROTECTION TURBINE", "FLUIDE", "CARTER"];   // liste de départ, modifiable dans Configuration
const SCOPES_NOUVEAUX = ["ELEC CTRL", "CHOKE", "ELEC PROTECTION TURBINE", "FLUIDE", "CARTER"];   // DEV #11 : proposés dans Configuration si la liste est déjà personnalisée
const up = s => String(s == null ? "" : s).trim().toUpperCase();
const fmtJ = n => (n > 0 ? "+" + n : n < 0 ? "−" + Math.abs(n) : "0") + " j";
// Avance de livraison : livraison prévue (PO) avant la livraison cible, en jours (0 sinon). Calculée hors de lineState (dont le résultat est testé).
const avanceOf = st => (st && st.statut !== "apasser" && st.statut !== "nc" && st.prevue && st.cible && st.prevue < st.cible ? daysBetween(st.prevue, st.cible) : 0);
// Écart affiché à côté du statut : retard en rouge, avance en vert
function Ecart({ l }) { const r = l.st.retardJ, a = l.avJ;
  return r > 0 ? <span style={{ marginLeft: 6, fontSize: FZF.xs, color: T.red600, fontWeight: 600, whiteSpace: "nowrap" }} title={l.st.statut === "apasser" ? "Commande en retard" : "Livraison après la date cible"}>{r} j de retard</span>
    : a > 0 ? <span style={{ marginLeft: 6, fontSize: FZF.xs, color: T.emerald600, fontWeight: 600, whiteSpace: "nowrap" }} title="Livraison avant la date cible">{a} j d'avance</span> : null; }

/* ---------- Dates et utilitaires ---------- */
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const isoOf = v => { if (!v) return ""; const s = String(v); if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10); const d = new Date(s); return isNaN(d) ? "" : iso(d); };
const addDays = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };
// v400 (demandé par le responsable achats) : le transport se compte en jours ouvrés (lundi → vendredi), n négatif = vers le passé
export const addWorkDays = (s, n) => { if (!s || !n) return s; const d = new Date(s + "T12:00:00"), k = n > 0 ? 1 : -1; let r = Math.abs(n);
  while (r > 0) { d.setDate(d.getDate() + k); if (d.getDay() !== 0 && d.getDay() !== 6) r--; } return iso(d); };
const daysBetween = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
// v766 (maquette v766-achats) : date en mots (« 20 janv. »), l'année seulement à plus de six mois d'aujourd'hui
const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const fd = s => { if (!s) return "—"; const y = +String(s).slice(0, 4), m = +String(s).slice(5, 7), d = +String(s).slice(8, 10); if (!y || !m || !d) return "—";
  const n = new Date(), loin = Math.abs((y - n.getFullYear()) * 12 + (m - 1) - n.getMonth()) > 6; return d + " " + MOIS[m - 1] + (loin ? " " + y : ""); };
// v766 : pluriel écrit (jamais « ligne(s) ») ; nom de scope en casse normale à l'affichage (les données restent en capitales)
const pl = (n, un, plus) => n + " " + (n > 1 ? plus || un + "s" : un);
const scN = s => { const t = String(s == null ? "" : s).trim(); return t ? t.charAt(0).toUpperCase() + t.slice(1).toLowerCase() : t; };
const newId = () => "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const num = v => (v === "" || v == null || isNaN(Number(v)) ? null : Number(v));
const low = s => String(s == null ? "" : s).trim().toLowerCase();
const cmpNat = (a, b) => String(a == null ? "" : a).localeCompare(String(b == null ? "" : b), "fr", { numeric: true, sensitivity: "base" });
const safeKey = s => String(s == null ? "" : s).trim().replace(/[^A-Za-z0-9-]/g, "_");
const poKey = (n, l) => "p" + safeKey(n) + "_" + safeKey(l);
const projOf = m => String(m || "").trim().replace(/-\d+$/, "");
const uniq = a => [...new Set(a.filter(Boolean))];
const isActif = a => !!a && a.actif !== false;
const fdt = s => { if (!s) return "—"; const d = new Date(s); return isNaN(d) ? "—" : fd(iso(d)) + " à " + d.getHours() + " h " + String(d.getMinutes()).padStart(2, "0"); };
// DEV #13 : n° de projet des PO (Odoo Many2many) : « PJ0472, PJ0461 » ou liste projets ; normalisés pour les filtres (PJ0472, PJ903-1)
// v590 : sans zéros en tête (Odoo « PJ0424 » = « PJ424 » dans le Cockpit)
const normProjet = s => { const t = String(s == null ? "" : s).trim(), m = t.match(/^PJ\s*-?\s*(\d+)(\s*-\s*\d+)?$/i); return m ? "PJ" + String(Number(m[1])) + (m[2] ? "-" + m[2].replace(/[\s-]/g, "") : "") : up(t); };
const projetsOfPo = p => { if (!p) return []; const a = Array.isArray(p.projets) && p.projets.length ? p.projets : String(p.projet == null ? "" : p.projet).split(/[,;|\n]+/);
  return uniq(a.map(x => normProjet(x && typeof x === "object" ? x.name || x.display_name || "" : x))); };
// PO d'un projet : une de ses étiquettes est le n° de projet, ou un n° de machine de ce projet (PJ903-1 pour PJ903)
const poDeProjet = (p, pr) => { const v = normProjet(pr); return !!v && projetsOfPo(p).some(t => t === v || t.startsWith(v + "-")); };
// DEV #13 : transport — statuts suivis à la main dans l'onglet Transport
const TR_ST = [["aplanifier", "Transport à planifier"], ["planifie", "Transport planifié"], ["livre", "Livré"]];
const TR_LABEL = Object.fromEntries(TR_ST);
const lundiOf = s => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d); };
const semaineOf = s => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7); const j4 = new Date(d.getFullYear(), 0, 4, 12);
  return 1 + Math.round((daysBetween(iso(j4), iso(d)) - 3 + (j4.getDay() + 6) % 7) / 7); };
// DEV #14 : article E12345-01-A = réf E12345, option 01 (01 à 99, facultative), version A (facultative). Clé = réf + version.
const cleArt = (ref, version) => { const r = String(ref == null ? "" : ref).trim(), v = up(version); return r && v ? r + "-" + v : r; };
// Réf saisie avec sa version (E12345-01-A, E12345-B) : séparée en réf et version ; une réf sans chiffre avant le tiret n'est pas coupée
const splitRef = s => { const t = String(s == null ? "" : s).trim(), m = t.match(/^(.*\d)-([A-Za-z]{1,2})$/); return m ? { ref: m[1], version: up(m[2]) } : { ref: t, version: "" }; };
const versionErr = v => (v && !/^[A-Z]{1,2}$/.test(v) ? "Version : une ou deux lettres (A, B, C…), ou vide." : "");
const optionErr = ref => { const m = String(ref == null ? "" : ref).match(/^E\d+-(\d+)$/i); return m && !/^(0[1-9]|[1-9]\d)$/.test(m[1]) ? "Option : deux chiffres, de 01 à 99 (E12345-01)." : ""; };
const optionOf = ref => { const m = String(ref == null ? "" : ref).match(/-(\d{2})$/); return m ? m[1] : ""; };
const artNorm = (v, id) => { const refArt = String(v.ref == null ? "" : v.ref).trim(), version = up(v.version), cle = cleArt(refArt, version); return { ...v, id, refArt, version, cle, ref: cle }; };
const PROTOCOLES = [["jsonrpc", "JSON-RPC (Odoo 14 à 18)"], ["json2", "API JSON-2 (Odoo 19 et plus)"]];

/* ---------- Lecture des tableaux collés depuis Excel ou des fichiers CSV ---------- */
const normH = s => String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const parseBool = s => { const x = normH(s); if (!x) return null; if (["1", "true", "t", "vrai", "v", "oui", "o", "yes", "y", "x"].includes(x)) return true; if (["0", "false", "f", "faux", "non", "n", "no"].includes(x)) return false; return undefined; };
const parseNum = s => { const x = String(s == null ? "" : s).trim().replace(/\s/g, "").replace(",", "."); if (!x) return null; const n = Number(x); return isNaN(n) ? undefined : n; };
// Cellules copiées depuis Excel (tabulations) ou CSV (point-virgule ou virgule), guillemets gérés
const parseTable = txt => {
  const s = String(txt || "").replace(/^\uFEFF/, ""); if (!s.trim()) return [];
  const first = s.split(/\r?\n/)[0], sep = first.includes("\t") ? "\t" : (first.split(";").length >= first.split(",").length ? ";" : ",");
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < s.length; i++) { const ch = s[i];
    if (q) { if (ch === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"' && cell === "") q = true;
    else if (ch === sep) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && s[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += ch; }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows;
};

// Date de besoin : saisie sur la ligne, sinon date de début de prod de la machine (row.dateDebut, ou arrivée du PJ dans l'ordo)
export function besoinOf(line, row, params) {
  if (line && line.dateBesoin) return line.dateBesoin;
  return row ? isoOf(row.dateDebut || row.arrivee) : "";
}
// Calculs d'une ligne de nomenclature (jours calendaires) :
//   livraison cible = besoin − marge ; commande au plus tard = livraison cible − LT transport (jours ouvrés) − LT fournisseur
//   v400 : livraison prévue d'une PO = date de livraison Odoo (chez le fournisseur) + LT transport du fournisseur en jours ouvrés
// ext = { four (fournisseur), poLine (ligne de PO affectée), besoin (date déjà résolue), ltArticle (LT de l'article), sansMarge (ligne N2 : cible = besoin) }
// k : done (livré), nc, late (commande ou livraison en retard), soon (commande à passer sous 14 j), todo (à passer), ok (commandé, dans les temps)
export function lineState(line, row, params, todayIso, ext) {
  const x = ext || {}, t = todayIso || iso(today0()), l = line || {};
  const besoin = x.besoin != null ? x.besoin : besoinOf(l, row, params);
  const mf = num(row && row.marge), marge = x.sansMarge ? 0 : mf != null ? mf : (num(params && params.marge) || 0);
  const cible = besoin ? addDays(besoin, -marge) : "";
  const la = num(x.ltArticle), ltSrc = la != null && la > 1 ? "article" : "fournisseur";
  // DEV #13 : transport non géré par Enogia sur cette ligne (transportNonGere) : pas de LT transport
  const lt = ltSrc === "article" ? la : num(x.four && x.four.ltJ), ltT = l.transportNonGere ? 0 : num(x.four && x.four.ltTransportJ);
  const auPlusTard = cible && lt != null ? addDays(addWorkDays(cible, -(ltT || 0)), -lt) : "";
  const p = x.poLine || null;
  const statut = p ? (p.statut || "envoyee") : l.statut === "nc" ? "nc" : l.livreSansPo ? "livre" : (LEGACY_ST[l.statut] || "apasser");
  const prevueFour = p ? (p.dateLivraison || "") : "", prevue = p ? (prevueFour ? addWorkDays(prevueFour, ltT || 0) : "") : (l.datePrevue || "");
  const base = { besoin, cible, auPlusTard, lt, ltSrc, ltT, marge, prevue, prevueFour, statut, retardJ: 0 };
  if (statut === "livre") return { ...base, k: "done", l: !p && l.livreSansPo ? "Livré sans PO" : "Livré" };
  if (statut === "nc") return { ...base, k: "nc", l: "Non conforme" };
  if (statut === "apasser") {
    if (!besoin) return { ...base, k: "todo", l: "Date de besoin manquante" };
    if (!x.four) return { ...base, k: "todo", l: "Fournisseur manquant" };
    if (lt == null) return { ...base, k: "todo", l: "LT manquant" };
    const d = daysBetween(t, auPlusTard);
    if (d < 0) return { ...base, k: "late", l: "Cde en retard", retardJ: -d };
    if (d <= 14) return { ...base, k: "soon", l: d === 0 ? "Cde à passer aujourd'hui" : "Cde à passer sous " + d + " j" };
    return { ...base, k: "todo", l: "Cde à passer" };
  }
  const ref = prevue || (cible && t > cible ? t : "");
  const r = cible && ref && ref > cible ? daysBetween(cible, ref) : 0;
  if (r > 0) return { ...base, k: "late", l: "Retard livraison", retardJ: r };
  return { ...base, k: "ok", l: ST_LABEL[statut] || "Commandé" };
}
const TONE = () => ({
  late: { bg: T.red100, ink: T.red600 }, nc: { bg: T.red100, ink: T.red600 },
  soon: { bg: T.amber100, ink: T.amber600 }, todo: { bg: T.surfaceAlt, ink: T.ink700 },
  ok: { bg: T.emerald100, ink: T.emerald600 }, done: { bg: T.surfaceAlt, ink: T.ink500 },
});

/* ---------- Petits composants ---------- */
// v766 (règle V728) : une carte porte un filet, jamais une ombre (l'ombre reste aux fenêtres)
const CARD = () => ({ background: T.card, border: "1px solid " + T.line, borderRadius: 12, padding: "14px 16px", boxSizing: "border-box" });
// v766 (règles V724, V727) : une note de page n'a pas de fond — trait en tête à la couleur du jugement, texte en encre
const NOTE = k => ({ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", boxShadow: "inset 2px 0 0 " + (k === "bad" ? T.red600 : k === "warn" ? T.amber600 : T.line), color: T.ink700, padding: "4px 0 4px 12px", fontSize: FZF.sm, margin: "6px 0" });
const lnk = () => ({ border: "none", background: "transparent", padding: "4px 2px", minHeight: 28, cursor: "pointer", fontFamily: T.font, fontSize: FZF.sm, color: T.ink700, textDecoration: "underline", textDecorationColor: T.ink500, textUnderlineOffset: 4 });
const gbtn = () => ({ ...btn(false), border: "1px solid transparent", background: "transparent", color: T.ink700 });
// v850 (lot 9 téléphone) : au téléphone (≤ 700 px), un tableau large devient une carte par ligne (règle V842) — titre, n° à droite,
// ligne grise, grille libellé / valeur ; toucher la carte = clic sur la ligne au bureau ; les contrôles de la ligne restent sous la carte
function PhList({ label, children }) { return <ul aria-label={label} style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>{children}</ul>; }
function PhCell({ l, children }) { return <span style={{ display: "block", minWidth: 0 }}><span style={{ display: "block", fontSize: FZF.xs, color: T.ink500 }}>{l}</span><span style={{ display: "block", fontSize: FZF.md, color: T.ink900, overflowWrap: "anywhere" }}>{children}</span></span>; }
function PhCard({ title, right, sub, cells, onOpen, openLabel, bad, actions, muted }) {
  const inner = <>
    <span style={{ display: "flex", alignItems: "baseline", gap: 8 }}><b style={{ flex: 1, minWidth: 0, fontSize: FZF.lg, fontWeight: 600, color: muted ? T.ink500 : T.ink900, overflowWrap: "anywhere" }}>{title}</b>
      {right ? <span style={{ fontFamily: T.fontMono, fontSize: FZF.sm, color: T.ink700, whiteSpace: "nowrap" }}>{right}</span> : null}</span>
    {sub ? <span style={{ display: "block", fontSize: FZF.sm, color: T.ink500, marginTop: 2, overflowWrap: "anywhere" }}>{sub}</span> : null}
    {cells && cells.length ? <span style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: "8px 12px", marginTop: 8 }}>{cells.filter(Boolean).map(([l, v], i) => <PhCell key={i} l={l}>{v}</PhCell>)}</span> : null}</>;
  const box = { display: "block", width: "100%", boxSizing: "border-box", textAlign: "left", fontFamily: T.font, color: T.ink900, background: T.card, border: "1px solid " + T.line, borderRadius: 12, padding: "10px 12px", boxShadow: bad ? "inset 3px 0 0 " + T.red600 : "none" };
  return <li style={{ minWidth: 0 }}>
    {onOpen ? <button type="button" onClick={onOpen} aria-label={openLabel} style={{ ...box, cursor: "pointer", minHeight: 44 }}>{inner}</button> : <div style={box}>{inner}</div>}
    {actions ? <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", padding: "4px 4px 0" }}>{actions}</div> : null}</li>;
}
const Dm = ({ c }) => <span aria-hidden="true" style={{ display: "inline-flex", color: c }}><NavIcon name="clock" size={12} /></span>; // v794 : écart à l'ordo = horloge (ex-◆)
// v766 (règle V758) : menu ⋯ des actions rares, sans document (un voile transparent le ferme au clic dehors, Échap au clavier)
function AchMore({ items, label = "Autres actions" }) {
  const [open, setOpen] = useState(false), L = items.filter(Boolean), stop = e => e.stopPropagation();
  if (!L.length) return null;
  return <div style={{ position: "relative", display: "inline-block" }} onClick={stop} onPointerDown={stop} onKeyDown={e => { if (e.key === "Escape" && open) { e.stopPropagation(); setOpen(false); } }}>
    <button type="button" aria-haspopup="menu" aria-expanded={open} aria-label={label} title={label} onClick={() => setOpen(o => !o)}
      style={{ border: "none", background: "transparent", color: T.ink700, borderRadius: 8, minHeight: 32, minWidth: 32, padding: "0 8px", fontFamily: T.font, fontSize: FZF.md, letterSpacing: 1, cursor: "pointer" }}>⋯</button>
    {open && <>
      <div aria-hidden="true" onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 39 }} />
      <div role="menu" aria-label={label} style={{ position: "absolute", right: 0, top: "calc(100% + 4px)", zIndex: 40, minWidth: 230, background: T.card, borderRadius: 16, boxShadow: T.shadowCard, padding: 6, display: "flex", flexDirection: "column", textAlign: "left" }}>
        {L.map(it => <button key={it.label} type="button" role="menuitem" disabled={it.disabled} title={it.hint} onClick={() => { setOpen(false); it.onClick(); }}
          style={{ border: "none", borderTop: it.danger ? "1px solid " + T.line : "none", background: "transparent", textAlign: "left", borderRadius: 8, minHeight: 36, padding: "0 10px", fontFamily: T.font, fontSize: FZF.sm, color: it.disabled ? T.ink500 : it.danger ? T.red600 : T.ink900, cursor: it.disabled ? "default" : "pointer", whiteSpace: "nowrap" }}>{it.label}</button>)}
      </div></>}
  </div>;
}
// V498 : étiquette en tête de ligne (chiffre + unité), rouge si mauvais, orange si vigilance, gris sinon
const leadTag = k => ({ width: 58, height: 40, flexShrink: 0, borderRadius: 10, display: "inline-flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1, fontFamily: T.fontDisplay, fontSize: 17, lineHeight: 1, fontWeight: 600, fontVariantNumeric: "tabular-nums", background: "transparent", color: k === "bad" ? T.red600 : k === "warn" ? T.amber600 : T.ink700 });
const BACKDROP = { position: "fixed", inset: 0, zIndex: 10010, background: "rgba(10,20,30,.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 };
// v718 (audit D2) : mêmes valeurs que le bouton commun du site (btn(variante) de theme.js : 34 px, rayon 8, graisse 600)
const btn = primary => ({ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, boxSizing: "border-box", minHeight: 34, padding: "0 14px", borderRadius: 8, border: "1px solid " + (primary ? T.ink900 : T.line), background: primary ? T.ink900 : T.card, color: primary ? T.card : T.ink900, fontFamily: T.font, fontSize: FZF.sm, fontWeight: 600, cursor: "pointer" });
const sbtn = () => ({ ...btn(false), minHeight: 26, padding: "0 8px", fontSize: FZF.xs, maxWidth: "100%", whiteSpace: "normal" }); // v691 : passe à la ligne plutôt que déborder (téléphone)
const field = () => ({ padding: "5px 8px", minHeight: 32, borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZF.sm, boxSizing: "border-box", width: "100%" });
// Brique « en-tête de tableau » du site (même signature et mêmes valeurs que tableTh de SharedUI, recopiée ici car la page d'un kit
// n'importe que React, theme, PageHead et NavIcon). Tout en-tête de tableau de cette page passe par elle : tableTh({ num, sticky, bg }).
const tableTh = (o = {}) => ({ textAlign: o.num ? "right" : o.align || "left", fontFamily: T.font, fontSize: 12, fontWeight: 600, color: T.ink500, padding: "6px 8px", borderBottom: "1px solid " + T.line, whiteSpace: "nowrap", verticalAlign: "bottom",
  ...(o.sticky ? { position: "sticky", top: 0, zIndex: 1, background: o.bg || T.surface } : {}) });
const th = right => tableTh({ num: right, sticky: true, bg: T.card }); // v458 : en-tête commun du site
const td = () => ({ padding: "6px 10px", borderBottom: "1px solid " + T.line, fontSize: FZF.sm, color: T.ink900, verticalAlign: "middle" });
const empty = () => ({ ...td(), color: T.ink500, textAlign: "center", padding: 18 });
const SR = { position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" };
const LBL = { display: "flex", flexDirection: "column", gap: 4, fontSize: 12, fontWeight: 600, get color() { return T.ink700; } }; // V509 : accesseur (suit le clair / sombre)
// v766 (règle V724) : pastille = point de couleur + mot, losange pour un retard ; jamais de fond
function Pill({ k, l }) { const t = TONE()[k] || TONE().todo, bad = k === "late" || k === "nc";
  return <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: T.ink900, fontSize: FZF.sm, whiteSpace: "nowrap" }}>{bad ? <span aria-hidden="true" style={{ display: "inline-flex", color: T.red600, flexShrink: 0 }}><NavIcon name="clock" size={12} /></span> : null}<span aria-hidden="true" style={{ display: bad ? "none" : undefined, width: 7, height: 7, flexShrink: 0, borderRadius: "50%", background: k === "todo" || k === "done" ? T.ink500 : t.ink }} />{l}</span>; }
function useEscape(onClose) {
  const ref = useRef(onClose); ref.current = onClose;
  useEffect(() => { const k = e => { if (e.key === "Escape") ref.current(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);
}
const sugList = s => { const seen = new Set(); return (s || []).map(x => (Array.isArray(x) ? x : [x, ""])).filter(([v]) => v && !seen.has(v) && seen.add(v)); };

// Fenêtre de saisie commune : fields = [{ k, l, type: text|number|date|select|textarea|static, opts, req, ro, hint, warn, suggest, val }]
// opts, suggest, ro, hint, warn peuvent dépendre des valeurs (fonction). derive(nouvelles valeurs, anciennes, champ) remplit d'autres champs.
// onSave peut renvoyer un texte d'erreur ; extra = [[libellé, fonction(valeurs)]] : boutons supplémentaires (ex. Dupliquer).
// Configuration machine : un groupe par option (boutons radio « choisir 1 », case à cocher si facultatif).
// plan(choix) renvoie { n1, groups, manquants } ; « Enregistrer le brouillon » garde les choix sans créer la nomenclature.
function ConfigDialog({ titre, sousTitre, plan, initial, brouillon, onDraft, onApply, onClose }) {
  const [c, setC] = useState(initial || {}); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  useEscape(() => { if (!busy) onClose(); });
  const P = plan(c), multi = P.groups.filter(g => g.multi), faits = multi.length - P.manquants.length, std = P.n1.filter(x => !x.optKey);
  const run = async fn => { setErr(""); setBusy(true); const r = await fn(c); setBusy(false); if (typeof r === "string") setErr(r); };
  return (<div onMouseDown={e => { if (e.target === e.currentTarget && !busy) onClose(); }} style={BACKDROP}>
    <div role="dialog" aria-modal="true" aria-label={titre} style={{ ...CARD(), width: "min(720px,100%)", maxHeight: "90vh", overflow: "auto", boxShadow: T.shadowLg, padding: "16px 18px" }}>
      <div style={{ fontFamily: T.fontDisplay, fontSize: FZF.lg, fontWeight: 600, color: T.ink900 }}>{titre}</div>
      <div style={{ fontSize: FZF.sm, color: T.ink500 }}>{sousTitre}</div>
      <div role="status" style={{ fontSize: FZF.sm, fontWeight: 600, color: P.manquants.length ? T.amber600 : T.emerald600, margin: "8px 0 10px", fontVariantNumeric: "tabular-nums" }}>
        {multi.length ? faits + " choix sur " + multi.length + " faits" : "Aucun choix obligatoire"}{P.manquants.length ? " · reste : " + P.manquants.map(g => g.nom + (g.parent ? " (" + g.parent.ref + ")" : "")).join(", ") : " · configuration complète"}</div>
      <div style={{ display: "grid", gap: 10 }}>
        {P.groups.map(g => { const miss = P.manquants.includes(g); return (
          <fieldset key={g.key} style={{ border: "1px solid " + (miss ? T.amber600 : T.line), borderRadius: 8, padding: "6px 12px 8px", margin: 0, background: miss ? T.amber100 : T.card }}>
            <legend style={{ fontSize: FZF.sm, fontWeight: 600, color: T.ink900, padding: "0 4px" }}>{g.nom}{g.parent && <span style={{ fontWeight: 400, color: T.ink700 }}> · dans {g.parent.ref}</span>} <span style={{ fontWeight: 400, color: T.ink500, fontSize: FZF.xs }}>{g.multi ? "choisir 1 parmi " + g.items.length : "facultatif"}</span></legend>
            {g.items.map(i => { const on = low(g.val) === low(i.ref), dis = !i.art; return (
              <label key={i.ref} style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 30, cursor: dis ? "default" : "pointer", fontSize: FZF.sm, color: dis ? T.ink500 : T.ink900 }}>
                <input type={g.multi ? "radio" : "checkbox"} name={"opt-" + g.key} checked={on} disabled={dis} onChange={e => setC(o => ({ ...o, [g.key]: g.multi ? i.ref : (e.target.checked ? i.ref : "") }))} style={{ width: 16, height: 16, margin: 0 }} />
                <span style={{ fontFamily: T.fontMono, fontWeight: 600 }}>{i.ref}</span>
                <span style={{ color: T.ink700, flex: 1, minWidth: 0 }}>{i.art ? i.art.designation : "absent des articles"}</span>
                <span style={{ color: T.ink500, fontVariantNumeric: "tabular-nums" }}>× {i.qte}</span>
              </label>); })}
            {g.multi && g.val && <button type="button" style={{ ...sbtn(), marginTop: 4 }} onClick={() => setC(o => ({ ...o, [g.key]: "" }))}>Retirer le choix (option à définir)</button>}
          </fieldset>); })}
        {!P.groups.length && <div style={{ fontSize: FZF.sm, color: T.ink500 }}>Ce modèle n'a pas d'options.</div>}
      </div>
      <details style={{ marginTop: 12, fontSize: FZF.sm, color: T.ink700 }}>
        <summary style={{ cursor: "pointer", minHeight: 24 }}>Composants standard, toujours inclus ({std.length})</summary>
        <div style={{ marginTop: 6, display: "grid", gap: 2, fontVariantNumeric: "tabular-nums" }}>{std.map(x => <div key={x.k.ref}><span style={{ fontFamily: T.fontMono }}>{x.k.ref}</span> {x.k.art ? x.k.art.designation : ""} × {x.k.qte}</div>)}</div>
      </details>
      {err && <div role="alert" style={{ color: T.red600, fontWeight: 600, fontSize: FZF.sm, marginTop: 10 }}>{err}</div>}
      <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
        <span style={{ flex: 1 }} />
        <button type="button" style={btn(false)} disabled={busy} onClick={onClose}>Annuler</button>
        {brouillon && <button type="button" style={btn(false)} disabled={busy} onClick={() => run(onDraft)}>Enregistrer le brouillon</button>}
        <button type="button" style={btn(true)} disabled={busy} onClick={() => run(onApply)}>{P.manquants.length ? (brouillon ? "Créer, options à préciser" : "Appliquer, options à préciser") : brouillon ? "Créer la nomenclature" : "Appliquer les changements"}</button>
      </div>
      {P.manquants.length > 0 && <div role="note" style={{ fontSize: FZF.sm, color: T.amber600, background: T.amber100, borderRadius: 8, padding: "6px 10px", marginTop: 10 }}>Version pas encore connue ? Vous pouvez {brouillon ? "créer la nomenclature" : "appliquer"} sans ces choix : chaque option non choisie devient une ligne vide de son scope, en alerte, et la fiche est marquée « Options à préciser » jusqu'à ce que vous les choisissiez ici.</div>}
      <div style={{ fontSize: FZF.xs, color: T.ink500, marginTop: 8 }}>{brouillon ? "Le brouillon garde vos choix sans créer la nomenclature." : "Seules les lignes des options modifiées sont remplacées. Une option décochée ou un choix retiré redevient à définir. Impossible pour une option dont la ligne a un PO attribué : retirez d'abord le PO."}</div>
    </div>
  </div>);
}

// Paramètres par scope d'une machine ORC : créé par défaut (oui/non) et arrivée souhaitée (jours par rapport à l'arrivée machine)
function ScopesEditor({ value, scopes, onChange }) {
  const v = value || {}, set = (s, x) => onChange({ ...v, [s]: { actif: true, decalJ: 0, ...(v[s] || {}), ...x } });
  return (<div style={{ border: "1px solid " + T.line, borderRadius: 8, overflow: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontVariantNumeric: "tabular-nums" }}>
    <thead><tr><th style={th()}>Scope</th><th style={th()}>Créé par défaut</th><th style={th(true)}>Arrivée (j)</th></tr></thead>
    <tbody>{scopes.map(s => { const c = v[s] || { actif: false, decalJ: 0 }; return (<tr key={s} style={{ height: 36 }}>
      <td style={{ ...td(), fontWeight: 600 }}>{s}</td>
      <td style={td()}><input type="checkbox" checked={!!c.actif} aria-label={"Scope " + s + " créé par défaut"} onChange={e => set(s, { actif: e.target.checked })} style={{ width: 16, height: 16 }} /></td>
      <td style={{ ...td(), textAlign: "right" }}><input type="number" step={1} value={c.decalJ == null ? "" : c.decalJ} aria-label={"Arrivée du scope " + s + ", en jours par rapport à l'arrivée machine"} onChange={e => set(s, { decalJ: e.target.value === "" ? "" : Number(e.target.value) })} style={{ ...field(), width: 80, textAlign: "right" }} /></td>
    </tr>); })}</tbody>
  </table></div>);
}

function FormDialog({ title, vals, fields: allFields, onSave, onDelete, deleteLabel, derive, extra, lecture, note, onClose, delOk }) { // v413 : delOk = suppression permise même en lecture seule (admins de la page)
  const [v, setV] = useState(vals); const [err, setErr] = useState(""); const [conf, setConf] = useState(false); const [confX, setConfX] = useState(""); const [busy, setBusy] = useState(false);
  useEscape(onClose);
  const fields = allFields.filter(f => !f.show || f.show(v));
  const set = (k, val) => setV(o => { const n = { ...o, [k]: val }; return derive ? derive(n, o, k) : n; });
  const save = async () => {
    const miss = fields.find(f => f.req && f.type !== "static" && f.type !== "scopes" && !String(v[f.k] == null ? "" : v[f.k]).trim());
    if (miss) { setErr("« " + miss.l + " » est obligatoire."); return; }
    setErr(""); setBusy(true); const r = await onSave(v); setBusy(false); if (typeof r === "string") setErr(r);
  };
  return (<div onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} style={BACKDROP}>
    <div role="dialog" aria-modal="true" aria-label={title} style={{ ...CARD(), width: "min(620px,100%)", maxHeight: "90vh", overflow: "auto", boxShadow: T.shadowLg, padding: "16px 18px" }}>
      <div style={{ fontFamily: T.fontDisplay, fontSize: FZF.lg, fontWeight: 600, marginBottom: note ? 4 : 12, color: T.ink900 }}>{title}</div>
      {note && <div style={{ fontSize: FZF.sm, color: T.ink500, marginBottom: 12 }}>{note}</div>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 10 }}>
        {fields.map(f => {
          const ro = lecture || (typeof f.ro === "function" ? f.ro(v) : !!f.ro), hint = typeof f.hint === "function" ? f.hint(v) : f.hint, warn = f.warn ? f.warn(v) : "";
          const opts = typeof f.opts === "function" ? f.opts(v) : f.opts, sug = typeof f.suggest === "function" ? f.suggest(v) : f.suggest;
          const wide = f.type === "textarea" || f.type === "scopes" || f.wide, val = v[f.k] == null ? "" : v[f.k];
          const roStyle = ro ? { background: T.surfaceAlt, color: T.ink700 } : null;
          const ctl = f.type === "select" ? <select value={val} disabled={ro} onChange={e => set(f.k, e.target.value)} style={{ ...field(), ...roStyle }}>{opts.map(([o, l]) => <option key={o} value={o}>{l}</option>)}</select>
            : f.type === "textarea" ? <textarea rows={3} value={val} readOnly={ro} onChange={e => set(f.k, e.target.value)} style={{ ...field(), resize: "vertical" }} />
              : f.type === "scopes" ? <ScopesEditor value={v[f.k]} scopes={f.scopes} onChange={x => set(f.k, x)} />
              : f.type === "static" ? <span style={{ fontWeight: 400, fontSize: FZF.sm, color: T.ink900, minHeight: 32, display: "flex", alignItems: "center", fontVariantNumeric: "tabular-nums" }}>{f.val(v)}</span>
                : <><input type={f.type || "text"} value={val} readOnly={ro} list={sug ? "dl-" + f.k : undefined} onChange={e => set(f.k, f.type === "number" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value)} style={{ ...field(), ...roStyle, fontFamily: f.mono ? T.fontMono : T.font }} />
                  {sug && <datalist id={"dl-" + f.k}>{sugList(sug).map(([s, l]) => <option key={s} value={s}>{l}</option>)}</datalist>}</>;
          const Wrap = f.type === "static" || f.type === "scopes" ? "div" : "label";
          return <Wrap key={f.k} style={{ ...LBL, gridColumn: wide ? "1 / -1" : undefined }}><span>{f.l}{f.req ? " *" : ""}</span>{ctl}{warn ? <span style={{ fontWeight: 600, color: T.red600 }}>{warn}</span> : hint && <span style={{ fontWeight: 400, color: T.ink500 }}>{hint}</span>}</Wrap>;
        })}
      </div>
      {err && <div role="alert" style={{ color: T.red600, fontWeight: 600, fontSize: FZF.sm, marginTop: 10 }}>{err}</div>}
      <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
        {(!lecture || delOk) && onDelete && (conf ? <button type="button" style={{ ...btn(false), color: T.red600, borderColor: T.red600 }} onClick={onDelete}>Confirmer la suppression</button>
          : <button type="button" style={{ ...btn(false), color: T.red600 }} onClick={() => setConf(true)}>{deleteLabel || "Supprimer"}</button>)}
        {(extra || []).map(([l, fn, cf]) => cf && confX === l ? <button key={l} type="button" style={{ ...btn(false), color: T.red600, borderColor: T.red600 }} onClick={() => fn(v)}>{cf}</button>
          : <button key={l} type="button" style={btn(false)} onClick={() => (cf ? setConfX(l) : fn(v))}>{l}</button>)}
        <span style={{ flex: 1 }} />
        <button type="button" style={btn(!!lecture)} onClick={onClose}>{lecture ? "Fermer" : "Annuler"}</button>
        {!lecture && <button type="button" style={btn(true)} disabled={busy} onClick={save}>Enregistrer</button>}
      </div>
    </div>
  </div>);
}

// Import par lot : coller des cellules Excel (avec la ligne d'en-tête) ou choisir un fichier CSV, vérifier, puis importer.
// cols = [{ k, l, req, alias: [en-têtes acceptés, sans accents ni espaces] }] ; analyze(lignes) → { lignes: [texte], err: [texte], n, apply(progression) }
function ImportDialog({ title, intro, cols, exemple, fichier, analyze, onClose }) {
  const [txt, setTxt] = useState(""), [res, setRes] = useState(null), [busy, setBusy] = useState(false), [prog, setProg] = useState("");
  useEscape(() => { if (!busy) onClose(); });
  const lire = file => { if (!file) return; const fr = new FileReader();
    fr.onload = () => { const t = String(fr.result || ""); if (!t.includes("\uFFFD")) { setTxt(t); setRes(null); return; }
      const f2 = new FileReader(); f2.onload = () => { setTxt(String(f2.result || "")); setRes(null); }; f2.readAsText(file, "windows-1252"); };
    fr.readAsText(file, "utf-8"); };
  const analyser = () => {
    const t = parseTable(txt); if (t.length < 2) { setRes({ err: ["Rien à importer : collez les cellules avec la ligne d'en-tête et au moins une ligne."] }); return; }
    const head = t[0].map(normH), idx = {}; cols.forEach(c => { idx[c.k] = head.findIndex(h => c.alias.includes(h)); });
    const miss = cols.filter(c => c.req && idx[c.k] < 0);
    if (miss.length) { setRes({ err: ["Colonne(s) introuvable(s) : " + miss.map(c => c.l).join(", ") + ". En-tête lu : " + t[0].join(" | ")] }); return; }
    const rows = t.slice(1).map((r, i) => { const o = { _ligne: i + 2 }; cols.forEach(c => { o[c.k] = idx[c.k] >= 0 ? String(r[idx[c.k]] == null ? "" : r[idx[c.k]]).trim() : null; }); return o; })
      .filter(o => cols.some(c => o[c.k]));
    setRes(analyze(rows));
  };
  const go = async () => { setBusy(true); const ok = await res.apply(setProg); setBusy(false); if (ok) onClose(); };
  const trame = () => { const csv = "\uFEFF" + [cols.map(c => c.l), ...exemple].map(r => r.join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); const a = document.createElement("a");
    a.href = url; a.download = fichier; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500); };
  const errs = (res && res.err) || [];
  return (<div onMouseDown={e => { if (e.target === e.currentTarget && !busy) onClose(); }} style={BACKDROP}>
    <div role="dialog" aria-modal="true" aria-label={title} style={{ ...CARD(), width: "min(760px,100%)", maxHeight: "90vh", overflow: "auto", boxShadow: T.shadowLg, padding: "16px 18px" }}>
      <div style={{ fontFamily: T.fontDisplay, fontSize: FZF.lg, fontWeight: 600, color: T.ink900, marginBottom: 6 }}>{title}</div>
      <div style={{ fontSize: FZF.sm, color: T.ink700, marginBottom: 8 }}>{intro}</div>
      <div style={{ fontSize: FZF.sm, color: T.ink700, marginBottom: 10 }}>Colonnes : <span style={{ fontFamily: T.fontMono }}>{cols.map(c => c.l + (c.req ? " *" : "")).join(" ; ")}</span>
        <button type="button" style={{ ...sbtn(), marginLeft: 8 }} onClick={trame}>Télécharger la trame</button></div>
      <label style={LBL}>Cellules copiées depuis Excel (Ctrl+C puis Ctrl+V ici), ligne d'en-tête comprise
        <textarea rows={7} value={txt} onChange={e => { setTxt(e.target.value); setRes(null); }} style={{ ...field(), resize: "vertical", fontFamily: T.fontMono, fontSize: FZF.xs }} /></label>
      <label style={{ ...LBL, marginTop: 8 }}>Ou un fichier CSV (Excel : Enregistrer sous › CSV)
        <input type="file" accept=".csv,.txt,.tsv,text/csv,text/plain" onChange={e => lire(e.target.files && e.target.files[0])} style={{ fontFamily: T.font, fontSize: FZF.sm, color: T.ink700, minHeight: 28 }} /></label>
      {res && <div role="status" style={{ marginTop: 12, padding: "8px 10px", borderRadius: 8, background: T.surfaceAlt, fontSize: FZF.sm, color: T.ink900, fontVariantNumeric: "tabular-nums" }}>
        {(res.lignes || []).filter(Boolean).map(l => <div key={l}>{l}</div>)}
        {errs.length > 0 && <div style={{ color: T.red600, marginTop: res.lignes ? 6 : 0 }}>{errs.slice(0, 12).map((e, i) => <div key={i}>{e}</div>)}{errs.length > 12 && <div>… et {errs.length - 12} autre(s).</div>}</div>}
      </div>}
      {prog && <div style={{ marginTop: 8, fontSize: FZF.sm, color: T.ink700, fontVariantNumeric: "tabular-nums" }}>Import en cours : {prog}</div>}
      <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
        <span style={{ flex: 1 }} />
        <button type="button" style={btn(false)} disabled={busy} onClick={onClose}>Annuler</button>
        <button type="button" style={btn(false)} disabled={busy || !txt.trim()} onClick={analyser}>Vérifier</button>
        <button type="button" style={btn(true)} disabled={busy || !res || !res.apply || !res.n} onClick={go}>{res && res.n ? "Importer (" + res.n + ")" : "Importer"}</button>
      </div>
    </div>
  </div>);
}

// Choix d'une ligne de PO pour une ligne de nomenclature : filtres actifs par défaut (n° de projet de la fiche, code article de la ligne,
// fournisseur de la ligne, lignes affectées à 100 % masquées), chacun désactivable ou modifiable ; recherche par n° de PO en plus.
// fourOfPo(p) → { id, nom, src, relie } : fournisseur de la commande, sinon celui de l'article (anciennes lignes sans fournisseur).
// Une ligne de PO entièrement affectée est grisée et ne peut plus être choisie ; ses affectations peuvent être retirées ici.
// owner : bouton « Marquer livré sans PO » (régularisation) — v400 : propriétaire ou admin de la page (responsable achats), prop admin de la page.
function PoPicker({ line, po, affects, fours, fourOfPo, onPick, onClear, onUnassign, canEdit, owner, onRegul, onClose }) {
  const projDef = (line.fiche && line.fiche.projet) || projOf(line.pj), refDef = line.refEff || "", fourDef = line.four ? line.four.id : "";
  const [q, setQ] = useState(""); const inRef = useRef(null);
  const [f, setF] = useState({ proj: !!projDef, projV: normProjet(projDef), ref: !!refDef, refV: refDef, four: !!fourDef, fourV: fourDef, plein: true });
  const setK = (k, x) => setF(o => ({ ...o, [k]: x }));
  useEscape(onClose);
  useEffect(() => { if (inRef.current) inRef.current.focus(); }, []);
  const s = low(q), maQte = num(line.qte) || 0, pv = low(f.projV), rv = low(f.refV);
  const pleinOf = p => { const pq = num(p.qte), a = affects[p.id]; return pq != null && pq > 0 && !!a && a.qte >= pq; };
  const tests = [
    f.proj && pv ? p => poDeProjet(p, f.projV) : null,   // DEV #13 : une PO peut porter plusieurs projets (Odoo Many2many)
    f.ref && rv ? p => low(p.ref).includes(rv) : null,
    f.four && f.fourV ? p => fourOfPo(p).id === f.fourV : null,
    f.plein ? p => !pleinOf(p) : null,
  ].filter(Boolean);
  const actif = s || tests.length > 0;
  const res = useMemo(() => (!actif ? [] : po.filter(p => p.id === line.poId || ((!s || low(p.numero).includes(s)) && tests.every(t => t(p))))
    .sort((a, b) => (b.id === line.poId) - (a.id === line.poId) || cmpNat(a.numero, b.numero) || cmpNat(a.ligne, b.ligne))),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tests dépend de f (listé)
    [po, s, f, affects, line.poId]);
  const shown = res.slice(0, 60), projets = uniq([normProjet(projDef), ...po.flatMap(projetsOfPo)]).sort(cmpNat);
  const chip = (k, label, ctl) => (<div style={{ display: "flex", alignItems: "center", gap: 6, border: "1px solid " + (f[k] ? T.ink700 : T.line), borderRadius: 8, padding: "2px 8px", background: f[k] ? T.surfaceAlt : T.card, minHeight: 32 }}>
    <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: FZF.sm, fontWeight: 600, color: f[k] ? T.ink900 : T.ink500, cursor: "pointer", minHeight: 24 }}>
      <input type="checkbox" checked={!!f[k]} onChange={e => setK(k, e.target.checked)} style={{ width: 16, height: 16, margin: 0 }} />{label}</label>{ctl}</div>);
  const ctlS = { ...field(), width: "auto", minHeight: 26, padding: "2px 6px", fontSize: FZF.xs };
  return (<div onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} style={BACKDROP}>
    <div role="dialog" aria-modal="true" aria-label="Affecter une ligne de PO" style={{ ...CARD(), width: "min(1280px,100%)", maxHeight: "90vh", overflowY: "auto", overflowX: "hidden", boxShadow: T.shadowLg, padding: "16px 18px" }}>
      <div style={{ fontFamily: T.fontDisplay, fontSize: FZF.lg, fontWeight: 600, color: T.ink900 }}>Affecter une ligne de PO</div>
      <div style={{ fontSize: FZF.sm, color: T.ink500, marginBottom: 10 }}><span style={{ fontFamily: T.fontMono }}>{line.refEff || "—"}</span> {line.desEff}, quantité {line.qte || "—"}{line.fiche ? ", machine " + line.fiche.machine : ""}</div>
      {line.livreSansPo && <div role="note" style={{ fontSize: FZF.sm, color: T.ink700, background: T.surfaceAlt, borderRadius: 8, padding: "6px 10px", marginBottom: 10 }}>Ligne marquée livrée sans PO{line.livreSansPoLe ? " le " + fd(line.livreSansPoLe) : ""} (régularisation). Affecter une ligne de PO annule ce marquage.</div>}
      <div role="group" aria-label="Filtres des lignes de PO" style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 8 }}>
        {chip("proj", "N° projet", <select value={f.projV} aria-label="N° de projet filtré" onChange={e => setF(o => ({ ...o, projV: e.target.value, proj: true }))} style={{ ...ctlS, fontFamily: T.fontMono }}>{projets.map(x => <option key={x} value={x}>{x}</option>)}{!projets.length && <option value="">—</option>}</select>)}
        {chip("ref", "Code article", <input type="text" value={f.refV} aria-label="Code article filtré" onChange={e => setF(o => ({ ...o, refV: e.target.value, ref: true }))} style={{ ...ctlS, width: 130, fontFamily: T.fontMono }} />)}
        {chip("four", "Fournisseur", <select value={f.fourV} aria-label="Fournisseur filtré" onChange={e => setF(o => ({ ...o, fourV: e.target.value, four: !!e.target.value }))} style={ctlS}><option value="">—</option>{fours.map(x => <option key={x.id} value={x.id}>{x.nom}</option>)}</select>)}
        {chip("plein", "Masquer les lignes affectées à 100 %", null)}
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
        <label style={{ ...LBL, width: 240 }}>N° de PO (facultatif)
          <input ref={inRef} type="search" value={q} onChange={e => setQ(e.target.value)} style={{ ...field(), fontFamily: T.fontMono }} /></label>
        <span style={{ fontSize: FZF.sm, color: T.ink500, fontVariantNumeric: "tabular-nums", minHeight: 32, display: "flex", alignItems: "center" }}>{actif ? res.length + " ligne(s) sur " + po.length : ""}</span>
        <span style={{ flex: 1 }} />
        <button type="button" style={sbtn()} onClick={() => setF({ proj: !!projDef, projV: normProjet(projDef), ref: !!refDef, refV: refDef, four: !!fourDef, fourV: fourDef, plein: true })}>Filtres par défaut</button>
      </div>
      {f.four && f.fourV && <div style={{ fontSize: FZF.xs, color: T.ink500, marginBottom: 6 }}>Fournisseur d'une ligne de PO : celui de la commande (Odoo ou saisie), sinon celui de l'article de même code. Un fournisseur « non relié » est exclu : ajoutez son nom Odoo dans l'onglet Fournisseurs.</div>}
      {!actif ? <div style={{ color: T.ink500, fontSize: FZF.sm, padding: "8px 0" }}>Activez un filtre ou saisissez un n° de PO pour voir les lignes.</div>
        : !res.length ? <div style={{ color: T.ink500, fontSize: FZF.sm, padding: "8px 0" }}>Aucune ligne de PO avec ces filtres. Désactivez ou changez un filtre, ou créez la ligne dans l'onglet PO.</div>
          : <div style={{ overflowX: "hidden" }}><table style={{ width: "100%", borderCollapse: "collapse", fontVariantNumeric: "tabular-nums" }}>
            <thead><tr><th style={th()}>N° PO</th><th style={th()}>Ligne</th><th style={th()}>Référence</th><th style={th()}>Désignation</th><th style={th()}>Fournisseur</th><th style={th(true)}>Qté</th><th style={th(true)}>Affectée</th><th style={th()}>Livraison</th><th style={th()}>Statut</th><th style={th()}>Projet</th><th style={th()}><span style={SR}>Action</span></th></tr></thead>
            <tbody>{shown.map(p => {
              const cur = p.id === line.poId, same = p.ref && low(p.ref) === low(line.refEff), a = affects[p.id] || { qte: 0, lines: [] }, pq = num(p.qte);
              const plein = pq != null && pq > 0 && a.qte >= pq && !cur, depasse = !cur && !plein && pq != null && pq > 0 && a.qte + maQte > pq;
              const g = plein ? { color: T.ink500 } : null, tdx = x => ({ ...td(), ...x, ...g, borderBottom: a.lines.length ? "none" : td().borderBottom });
              return (<React.Fragment key={p.id}>
                <tr onClick={plein ? undefined : () => onPick(p.id)} style={{ cursor: plein ? "default" : "pointer", height: 36, background: cur || plein ? T.surfaceAlt : "transparent" }}>
                  <td style={tdx({ fontFamily: T.fontMono, fontWeight: 600 })}>{p.numero}</td><td style={tdx({ fontFamily: T.fontMono })}>{p.ligne}</td>
                  <td style={tdx({ fontFamily: T.fontMono })}>{p.ref || "—"}{same && <span style={{ marginLeft: 6, fontFamily: T.font, fontSize: FZF.xs, fontWeight: 600, color: plein ? T.ink500 : T.emerald600 }}>même réf.</span>}</td>
                  <td style={tdx()}>{p.designation || "—"}</td><td style={tdx({ color: plein ? T.ink500 : T.ink700 })}>{(() => { const fo = fourOfPo(p); return <>{fo.nom || "—"}{fo.src === "article" && <span style={{ marginLeft: 6, fontSize: FZF.xs, color: T.ink500 }}>(article)</span>}{!fo.relie && <span style={{ marginLeft: 6, fontSize: FZF.xs, fontWeight: 600, color: plein ? T.ink500 : T.amber600 }}>non relié</span>}</>; })()}</td><td style={tdx({ textAlign: "right" })}>{pq == null ? "—" : pq}</td>
                  <td style={tdx({ textAlign: "right", whiteSpace: "nowrap", fontWeight: 600, color: plein ? T.ink500 : depasse ? T.amber600 : T.ink700 })}>{a.qte} / {pq == null ? "—" : pq}</td>
                  <td style={tdx({ whiteSpace: "nowrap" })}>{fd(p.dateLivraison)}</td><td style={tdx({ whiteSpace: "nowrap", color: T.ink700 })}>{ST_LABEL[p.statut] || "—"}</td>
                  <td style={tdx({ fontFamily: T.fontMono, color: T.ink700 })}>{projetsOfPo(p).join(", ") || "—"}</td>
                  <td style={tdx({ whiteSpace: "nowrap", textAlign: "right" })}>{cur ? <span style={{ fontSize: FZF.xs, color: T.ink500, fontWeight: 600 }}>Affectée ici</span>
                    : plein ? <span style={{ fontSize: FZF.xs, fontWeight: 600 }}>Complète</span>
                      : <>{depasse && <span style={{ fontSize: FZF.xs, color: T.amber600, fontWeight: 600, marginRight: 6 }}>dépassera</span>}<button type="button" style={sbtn()} onClick={e => { e.stopPropagation(); onPick(p.id); }}>Choisir</button></>}</td>
                </tr>
                {a.lines.length > 0 && <tr style={{ background: cur || plein ? T.surfaceAlt : "transparent" }}><td colSpan={11} style={{ ...td(), paddingTop: 0, fontSize: FZF.xs, color: T.ink700 }}>
                  <span style={{ color: T.ink500, marginRight: 6 }}>Affectée à :</span>
                  {a.lines.map(x => <span key={x.id} style={{ display: "inline-flex", alignItems: "center", gap: 4, marginRight: 10, whiteSpace: "nowrap" }}>
                    <span style={{ fontFamily: T.fontMono }}>{x.machine}</span> · <span style={{ fontFamily: T.fontMono }}>{x.ref}</span> × {x.qte}{x.id === line.id ? " (cette ligne)" : ""}
                    {canEdit && <button type="button" aria-label={"Retirer l'affectation de " + x.ref + " sur " + x.machine} style={{ ...sbtn(), minHeight: 24, padding: "0 6px" }} onClick={() => onUnassign(x.id)}>Retirer</button>}</span>)}
                </td></tr>}
              </React.Fragment>); })}</tbody>
          </table></div>}
      {res.length > shown.length && <div style={{ fontSize: FZF.xs, color: T.ink500, marginTop: 6 }}>{shown.length} premières lignes sur {res.length} : ajoutez un filtre ou précisez le n° de PO.</div>}
      <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
        {line.poId && <button type="button" style={{ ...btn(false), color: T.red600 }} onClick={onClear}>Retirer le PO de cette ligne</button>}
        {owner && !line.poId && (line.livreSansPo ? <button type="button" style={btn(false)} onClick={() => onRegul(false)}>Annuler « Livré sans PO »</button>
          : <button type="button" style={btn(false)} title="Régularisation, réservée au propriétaire et aux admins de la page : la ligne passe au statut Livré sans numéro de PO." onClick={() => onRegul(true)}>Marquer livré sans PO</button>)}
        <span style={{ flex: 1 }} />
        <button type="button" style={btn(false)} onClick={onClose}>Fermer</button>
      </div>
    </div>
  </div>);
}

// Réglages de la connexion Odoo : tout sauf la clé API, qui reste côté serveur
// v569 (audit sécurité) : domaine, base, identifiant et version de l'API = propriétaire seul (la clé API part vers ce domaine) ; règle Firestore assortie
function OdooReglages({ odoo, sync, texte, demandeEnCours, onSave, onSync, canConn }) {
  const [v, setV] = useState(() => ({ domaine: "", base: "", login: "", protocole: "jsonrpc", champProjet: "", depuis: "", seulementFiches: true, auto: true, ...odoo }));
  const [err, setErr] = useState("");
  const set = (k, x) => { setV(o => ({ ...o, [k]: x })); setErr(""); };
  const save = () => {
    const domaine = String(v.domaine || "").trim().replace(/^[a-z]+:\/\//i, "").replace(/\/+$/, "");
    if (!domaine || !String(v.base || "").trim() || !String(v.login || "").trim()) { setErr("Domaine, base de données et identifiant sont obligatoires."); return; }
    if (/[\s/]/.test(domaine)) { setErr("Domaine seul, sans chemin ni espace (par exemple enogia.odoo.com)."); return; }
    const keep = canConn ? {} : { domaine: (odoo && odoo.domaine) || "", base: (odoo && odoo.base) || "", login: (odoo && odoo.login) || "", protocole: odoo && odoo.protocole };
    onSave({ ...v, domaine, base: String(v.base).trim(), login: String(v.login).trim(), champProjet: String(v.champProjet || "").trim(), ...keep });
  };
  const CONN = ["domaine", "base", "login"], ro = k => !canConn && CONN.includes(k);
  const inp = (k, l, extra, hint) => <label style={LBL}>{l}<input value={v[k] || ""} readOnly={ro(k)} aria-readonly={ro(k) || undefined} onChange={e => set(k, e.target.value)} style={{ ...field(), ...(extra || {}), ...(ro(k) ? { background: T.panelDim, color: T.ink700 } : {}) }} />{hint && <span style={{ fontWeight: 400, color: T.ink500 }}>{hint}</span>}</label>;
  const chk = (k, l) => <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: FZF.sm, color: T.ink700, minHeight: 28, cursor: "pointer" }}><input type="checkbox" checked={!!v[k]} onChange={e => set(k, e.target.checked)} style={{ width: 16, height: 16 }} />{l}</label>;
  const pret = !!(odoo && odoo.domaine && odoo.base && odoo.login);
  return (<div style={{ display: "grid", gap: 10 }}>
    <div style={{ fontFamily: T.fontDisplay, fontSize: FZF.md, fontWeight: 600, color: T.ink900 }}>Connexion Odoo (PO)</div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 10 }}>
      {inp("domaine", "Domaine Odoo *", { fontFamily: T.fontMono }, "Par exemple enogia.odoo.com. Connexion toujours chiffrée.")}
      {inp("base", "Base de données *", { fontFamily: T.fontMono })}
      {inp("login", "Identifiant du compte technique *", null, "Compte Odoo dédié, en lecture seule sur les achats.")}
      <label style={LBL}>Version de l'API<select value={v.protocole || "jsonrpc"} disabled={!canConn} onChange={e => set("protocole", e.target.value)} style={field()}>{PROTOCOLES.map(([o, l]) => <option key={o} value={o}>{l}</option>)}</select></label>
      {inp("champProjet", "Champ Odoo des projets", { fontFamily: T.fontMono }, "Nom technique du champ Many2many des étiquettes de projet (PJ0472, PJ0461…), à demander à l'administrateur Odoo. Une PO peut porter plusieurs projets.")}
      <label style={LBL}>Commandes depuis<input type="date" value={v.depuis || ""} onChange={e => set("depuis", e.target.value)} style={field()} /><span style={{ fontWeight: 400, color: T.ink500 }}>Vide : toutes les commandes.</span></label>
    </div>
    {!canConn && <div style={{ fontSize: FZF.sm, color: T.ink500 }}>Domaine, base, identifiant et version de l'API : réglés par le propriétaire seul (la clé API du serveur part vers ce domaine)</div>}
    <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>{chk("seulementFiches", "Seulement les projets ayant une fiche machine")}{chk("auto", "Synchronisation automatique chaque nuit")}</div>
    <div role="note" style={{ borderRadius: 8, padding: "8px 10px", fontSize: FZF.sm, background: sync.cle ? T.emerald100 : T.amber100, color: sync.cle ? T.emerald600 : T.amber600 }}>
      <b>Clé API : {sync.cle ? "enregistrée sur le serveur." : "pas encore enregistrée sur le serveur."}</b> Elle ne se saisit jamais dans cette page : tout ce qui est enregistré ici est lisible par les utilisateurs de la page. Gabriel la range dans le coffre de secrets du serveur, seul endroit d'où Odoo est appelé.
    </div>
    <div style={{ fontSize: FZF.sm, color: sync.etat === "erreur" && !demandeEnCours ? T.red600 : T.ink700, fontVariantNumeric: "tabular-nums" }}>{pret ? texte : "Connexion pas encore enregistrée."}</div>
    {err && <div role="alert" style={{ color: T.red600, fontWeight: 600, fontSize: FZF.sm }}>{err}</div>}
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      <button type="button" style={btn(true)} onClick={save}>Enregistrer la connexion</button>
      <button type="button" style={btn(false)} disabled={!pret || demandeEnCours || sync.etat === "en_cours"} onClick={onSync}>Synchroniser maintenant</button>
    </div>
  </div>);
}

// DEV #13 : calendrier des transports (vue jours ou semaines). Une ligne par composant :
//   barre = transport, de la date de pick-up possible (livraison de la PO chez le fournisseur) à l'arrivée au plus tôt (+ LT transport, jours ouvrés) ;
//   trait ambre = pick-up au plus tard pour tenir la livraison attendue ; trait foncé = livraison attendue (date de besoin de la fiche) ;
//   rond vert = livraison prévue saisie (transport planifié ou livré) ; sans PO : cadre pointillé du pick-up au plus tard à la livraison attendue.
// v851 (lot 10 téléphone, règle V841) : au téléphone, la frise se lit en agenda — une carte par transport, rangée par pick-up au plus tard
// (sinon arrivée au plus tôt) ; la frise reste accessible par « Voir la frise »
function TransportAgenda({ items, tIso, onOpen, onFrise }) {
  const key = t => t.puMax || t.dispo || t.attendue || t.prevue || "9999";
  const L = [...items].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
  return <div style={{ display: "grid", gap: 8 }}>
    <button type="button" onClick={onFrise} style={{ ...lnk(), justifySelf: "start", minHeight: 44 }}>Voir la frise</button>
    <PhList label="Transports, par date">{L.map(t => { const l = t.l, tone = TONE()[t.k] || TONE().todo, late = !!(t.puMax && t.puMax < tIso && t.statut === "aplanifier");
      return <PhCard key={t.id} title={l.desEff || l.refEff || l.famEff || "—"} right={t.machine} bad={late} onOpen={onOpen ? () => onOpen(t) : null} openLabel={"Transport de " + (l.refEff || l.famEff) + ", machine " + t.machine}
        sub={[l.refEff, l.four && l.four.nom, l.poNum ? "PO " + l.poNum : "sans PO"].filter(Boolean).join(" · ")}
        cells={[t.puMax && ["Pick-up au plus tard", <span style={{ color: late ? T.red600 : T.amber600, fontWeight: 600 }}>{fd(t.puMax)}</span>], t.dispo && ["Pick-up possible", fd(t.dispo)],
          t.auPlusTot && ["Arrivée au plus tôt", fd(t.auPlusTot)], t.attendue && ["Livraison attendue", fd(t.attendue)], t.prevue && [t.statut === "livre" ? "Livré le" : "Livraison prévue", fd(t.prevue)],
          ["Où en est-il", <span style={{ color: tone.ink, fontWeight: 600 }}>{t.info}</span>]]} />; })}</PhList></div>;
}
function TransportCalendrier({ items, tIso, echelle, onOpen }) {
  const box = useRef(null);
  const dates = [tIso, ...items.flatMap(t => [t.dispo, t.auPlusTot, t.puMax, t.attendue, t.prevue])].filter(Boolean).sort();
  const d0 = lundiOf(addDays(dates[0], -3)), d1 = addDays(lundiOf(addDays(dates[dates.length - 1], 10)), 6), nj = daysBetween(d0, d1) + 1;
  const jours = echelle === "jours", px = jours ? 30 : 9, W = nj * px, LW = 240, RH = 54, HH = 46, x = s => daysBetween(d0, s) * px, c = s => x(s) + px / 2;
  const liste = Array.from({ length: nj }, (_, i) => addDays(d0, i)), lundis = liste.filter((s, i) => i % 7 === 0);
  // à l'ouverture et au changement d'échelle : aujourd'hui en vue, une semaine avant à gauche
  useEffect(() => { const el = box.current; if (el) el.scrollLeft = Math.max(0, x(tIso) - 7 * px); }, [echelle, d0]); // eslint-disable-line react-hooks/exhaustive-deps -- seulement à l'ouverture et au changement d'échelle, pas à chaque défilement
  const dm = s => (s ? s.slice(8, 10) + "/" + s.slice(5, 7) : "");
  const nomMois = s => new Date(s + "T12:00:00").toLocaleDateString("fr-FR", { month: "short" });
  const lab = (left, top, txt, color, avant, gras) => <span style={{ position: "absolute", left, top, transform: avant ? "translateX(-100%)" : "none", padding: "0 4px", fontSize: FZF.xs, lineHeight: "14px", color, fontWeight: gras ? 700 : 500, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", pointerEvents: "none" }}>{txt}</span>;
  const Tag = onOpen ? "button" : "div";
  return (<div ref={box} style={{ overflowX: "auto", border: "1px solid " + T.line, borderRadius: 12 }}>
    <div style={{ position: "relative", width: LW + W, minWidth: "100%" }}>
      {/* week-ends (vue jours) et lundis, sur toute la hauteur */}
      <div aria-hidden="true" style={{ position: "absolute", left: LW, top: 0, width: W, height: HH + items.length * RH, pointerEvents: "none" }}>
        {jours && liste.filter(s => { const k = new Date(s + "T12:00:00").getDay(); return k === 0 || k === 6; }).map(s => <span key={s} style={{ position: "absolute", left: x(s), top: 0, bottom: 0, width: px, background: T.surfaceAlt }} />)}
        {lundis.map(s => <span key={s} style={{ position: "absolute", left: x(s), top: 0, bottom: 0, borderLeft: "1px solid " + T.line }} />)}
        <span title={"Aujourd'hui " + fd(tIso)} style={{ position: "absolute", left: c(tIso), top: 0, bottom: 0, borderLeft: "1px dashed " + T.ink500 }} />
      </div>
      <div style={{ display: "flex", height: HH, position: "sticky", top: 0, zIndex: 3, background: T.card, borderBottom: "1px solid " + T.line }}>
        <div style={{ width: LW, flex: "0 0 " + LW + "px", position: "sticky", left: 0, zIndex: 4, background: T.card, borderRight: "1px solid " + T.line, padding: "0 8px", display: "flex", alignItems: "flex-end", paddingBottom: 6, boxSizing: "border-box", fontSize: 12, fontWeight: 600, color: T.ink500 }}>Composant</div>
        <div style={{ position: "relative", width: W, flex: "0 0 " + W + "px", fontVariantNumeric: "tabular-nums" }}>
          {lundis.map(s => <span key={s} style={{ position: "absolute", left: x(s) + 4, top: 4, fontSize: FZF.xs, fontWeight: 600, color: T.ink700, whiteSpace: "nowrap" }}>S{semaineOf(s)}{jours ? " · " + nomMois(s) : ""}</span>)}
          {jours ? liste.map(s => { const d = new Date(s + "T12:00:00"), we = d.getDay() === 0 || d.getDay() === 6, auj = s === tIso;
            return <span key={s} style={{ position: "absolute", left: x(s), width: px, top: 22, textAlign: "center", fontSize: FZF.xs, lineHeight: "11px", color: auj ? T.ink900 : we ? T.ink300 : T.ink500, fontWeight: auj ? 700 : 500 }}>
              {"DLMMJVS"[d.getDay()]}<br />{d.getDate()}</span>; })
            : lundis.map(s => <span key={s} style={{ position: "absolute", left: x(s) + 4, top: 24, fontSize: FZF.xs, color: T.ink500, whiteSpace: "nowrap" }}>{dm(s)}</span>)}
        </div>
      </div>
      {items.map(t => { const tone = TONE()[t.k] || TONE().todo, l = t.l, bar = !!(t.dispo && t.auPlusTot);
        const fin = bar ? Math.max(c(t.auPlusTot), c(t.dispo) + 2) : 0;
        return (<div key={t.id} style={{ display: "flex", height: RH, borderTop: "1px solid " + T.line, position: "relative" }}>
          <div style={{ width: LW, flex: "0 0 " + LW + "px", position: "sticky", left: 0, zIndex: 2, background: T.card, borderRight: "1px solid " + T.line, boxSizing: "border-box", display: "flex" }}>
            <Tag {...(onOpen ? { type: "button", onClick: () => onOpen(t), "aria-label": "Transport de " + (l.refEff || l.famEff) + ", machine " + t.machine } : {})}
              style={{ flex: 1, minWidth: 0, background: "transparent", border: "none", padding: "0 8px", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "flex-start", textAlign: "left", cursor: onOpen ? "pointer" : "default", fontFamily: T.font, color: T.ink900 }}>
              <span style={{ maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: FZF.xs, fontWeight: 600 }}><span style={{ fontFamily: T.fontMono }}>{l.refEff || l.famEff || "—"}</span> {l.desEff}</span>
              <span style={{ maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: FZF.xs, color: T.ink500 }}>
                <span style={{ fontFamily: T.fontMono }}>{t.machine}</span>{" · " + l.four.nom + (l.poNum ? " · PO " + l.poNum : " · sans PO")}</span>
              <span style={{ fontSize: FZF.xs, fontWeight: 600, color: tone.ink, whiteSpace: "nowrap" }}>{t.info}</span>
            </Tag>
          </div>
          <div style={{ position: "relative", width: W, flex: "0 0 " + W + "px" }}>
            {bar ? <>
              <div title={"Transport : pick-up possible " + fd(t.dispo) + ", arrivée au plus tôt " + fd(t.auPlusTot) + " (" + t.lt + " j ouvrés)"}
                style={{ position: "absolute", top: 9, height: 14, left: c(t.dispo), width: fin - c(t.dispo), boxSizing: "border-box", background: tone.bg, border: "1px solid " + tone.ink, borderRadius: 4 }} />
              {lab(c(t.dispo), 9, dm(t.dispo), T.ink700, true)}{lab(fin, 9, dm(t.auPlusTot), T.ink900, false, true)}
            </> : t.puMax && t.attendue ? <>
              <div title={"Sans PO : pick-up au plus tard " + fd(t.puMax) + " pour une livraison le " + fd(t.attendue)}
                style={{ position: "absolute", top: 9, height: 14, left: c(t.puMax), width: Math.max(2, c(t.attendue) - c(t.puMax)), boxSizing: "border-box", border: "1px dashed " + T.ink500, borderRadius: 4 }} />
              {lab(c(t.puMax), 9, "PO à venir", T.ink500, true)}
            </> : null}
            {t.prevue && t.statut !== "aplanifier" && <span title={(t.statut === "livre" ? "Livré le " : "Livraison prévue le ") + fd(t.prevue)} style={{ position: "absolute", left: c(t.prevue) - 6, top: 10, width: 12, height: 12, borderRadius: 999, boxSizing: "border-box", background: t.statut === "livre" ? T.ink500 : T.emerald600, border: "2px solid " + T.card, zIndex: 1 }} />}
            {t.puMax && <><span title={"Pick-up au plus tard " + fd(t.puMax) + " pour tenir le " + fd(t.attendue)} style={{ position: "absolute", left: c(t.puMax) - 1, top: 27, height: 22, width: 2, background: T.amber600 }} />
              {lab(c(t.puMax), 33, "Pick-up ≤ " + dm(t.puMax), T.amber600, true, true)}</>}
            {t.attendue && <><span title={"Livraison attendue (fiche) " + fd(t.attendue)} style={{ position: "absolute", left: c(t.attendue) - 1, top: 5, height: 44, width: 2, background: T.ink900 }} />
              {lab(c(t.attendue), 33, "Attendue " + dm(t.attendue), T.ink900, false, true)}</>}
          </div>
        </div>); })}
    </div>
  </div>);
}

const TABS = [["projets", "Projets"], ["synthese", "Synthèse Appro"], ["transport", "Transport"], ["po", "PO"], ["fournisseurs", "Fournisseurs"], ["articles", "Articles"], ["nomenclatures", "Nomenclatures"], ["configuration", "Configuration"], ["reglages", "Réglages"]];
const PAGE = 25;
const COLS_ART = [
  { k: "ref", l: "REF", req: true, alias: ["ref", "refenogia", "reference", "code", "codearticle", "article"] },
  { k: "version", l: "VERSION", alias: ["version", "indice", "rev", "revision"] },   // DEV #14
  { k: "designation", l: "DESIGNATION", alias: ["designation", "libelle", "description"] },
  { k: "type", l: "TYPE", alias: ["type", "typearticle"] },
  { k: "famille", l: "SCOPE", alias: ["scope", "famille", "family"] },
  { k: "fournisseur", l: "FOURNISSEUR", alias: ["fournisseur", "frs", "supplier"] },
  { k: "lt", l: "LT", alias: ["lt", "leadtime", "ltarticle", "ltjours", "delai"] },
  { k: "orc", l: "ORC", alias: ["orc"] },
  { k: "actif", l: "ACTIF", alias: ["actif", "active"] },
  { k: "familleOrc", l: "FAMILLE ORC", alias: ["familleorc", "famorc", "famillemachine"] },
];
const COLS_NOM = [
  { k: "compose", l: "COMPOSE", req: true, alias: ["compose", "refcompose", "refenogiacompose", "parent"] },
  { k: "composant", l: "COMPOSANT", req: true, alias: ["composant", "refcomposant", "refenogiacomposant", "ref", "refenogia"] },
  { k: "qte", l: "QTE", alias: ["qte", "quantite", "qty", "quantity"] },
  { k: "option", l: "OPTION", alias: ["option", "groupe", "groupeoption", "variante"] },
];

/* ---------- Page ---------- */
// doc : document planning/achats ; api : put(collection, id, data), del(collection, id), setParams(p), setAccess(liste)
// rows : lignes du planning (pj, nomProjet, gamme, etat, arrivee, depart), en lecture seule ; canEdit : modifier ; owner : propriétaire
// v407 : tab / onTab (facultatifs) = onglet piloté par le menu de gauche du site ; sans eux, la page garde son propre onglet
// v720 (choix de Gabriel : animations reprises d’Onboarding RH) : une ligne qui passe « Livré » pendant qu’on regarde clignote en vert ;
// une fiche dont toutes les lignes sont livrées s’entoure de vert avec un reflet. Jamais au premier affichage ; rien si « réduire les animations ».
const ACH_FX_CSS = "@media (prefers-reduced-motion: no-preference){"
  + "@keyframes achFlash{0%,70%{background:var(--ach-fl)}100%{background:transparent}}"
  + "@keyframes achGlowCard{0%{box-shadow:0 0 0 0 var(--ach-g)}25%{box-shadow:0 0 0 4px var(--ach-g)}100%{box-shadow:0 0 0 0 transparent}}"
  + "@keyframes achSweep{0%{transform:translateX(-110%)}100%{transform:translateX(110%)}}"
  + ".ach-fx-row>td{animation:achFlash 1.4s ease-out}.ach-fx-card{animation:achGlowCard 1.8s ease-out}.ach-fx-sweep{animation:achSweep 1s ease-out forwards}}";
// ids des lignes livrées et des fiches entièrement livrées → ce qui vient de changer (vidé après 2 s)
function useLivreFx(linesByFiche) {
  const sig = useMemo(() => { const rowsD = [], fichesD = []; Object.entries(linesByFiche).forEach(([fid, L]) => { let all = L.length > 0; L.forEach(l => { if (l.st && l.st.k === "done") rowsD.push(l.id); else all = false; }); if (all) fichesD.push(fid); });
    return rowsD.sort().join(",") + "|" + fichesD.sort().join(","); }, [linesByFiche]);
  const prev = useRef(sig), [fx, setFx] = useState({ rows: new Set(), fiches: new Set() });
  useEffect(() => { const p = prev.current; prev.current = sig; if (p === sig) return; const [r0, f0] = p.split("|").map(x => new Set(x ? x.split(",") : [])), [r1, f1] = sig.split("|").map(x => (x ? x.split(",") : []));
    const rows = new Set(r1.filter(id => !r0.has(id))), fiches = new Set(f1.filter(id => !f0.has(id))); if (!rows.size && !fiches.size) return;
    setFx({ rows, fiches }); const t = setTimeout(() => setFx({ rows: new Set(), fiches: new Set() }), 2000); return () => clearTimeout(t); }, [sig]);
  return fx;
}

export function Achats({ doc, api, rows, canEdit, owner, admin, tab: tabP, onTab }) {
  const regulOk = !!(owner || admin); // v400 : « Livré sans PO » réservé au propriétaire et aux admins de la page (rôle du responsable achats)
  const S = useMemo(() => { const d = doc || {}, o = { ...EMPTY_ACHATS, ...d, params: { ...EMPTY_ACHATS.params, ...(d.params || {}) }, access: Array.isArray(d.access) ? d.access : [] };
    // DEV #14 : un article porte sa clé (réf + version) dans ref ; sa réf enregistrée est dans refArt
    ["composants", "lignes", "fournisseurs", "projets", "po"].forEach(c => { o[c] = Object.fromEntries(Object.entries(d[c] || {}).map(([k, v]) => [k, c === "composants" ? artNorm(v || {}, k) : { ...v, id: k }])); }); return o; }, [doc]);
  const byPj = useMemo(() => { const m = {}; (rows || []).forEach(r => { if (r && r.pj) m[r.pj] = r; }); return m; }, [rows]);
  const tIso = iso(today0());
  const pref = (k, ok, def) => { try { const v = localStorage.getItem(k); return ok.includes(v) ? v : def; } catch (e) { return def; } };
  const [tabS, setTabS] = useState(() => pref("enogia_achats_tab", TABS.map(t => t[0]), "projets"));
  const tab = TABS.some(t => t[0] === tabP) ? tabP : tabS, setTab = v => { setTabS(v); if (onTab) onTab(v); };
  // v842 (lot 6 du téléphone) : au téléphone (≤ 700 px), la nomenclature s'ouvre en Cartes ; Tableau et Gantt restent à l'ordinateur
  const phone = (() => { try { return !!(window.matchMedia && window.matchMedia("(max-width: 700px)").matches); } catch (e) { return false; } })();
  const [vue, setVue] = useState(() => (phone ? "cartes" : pref("enogia_achats_vue", ["tableau", "cartes", "scopes", "gantt"], "tableau")));
  // Vue tableau : sous-lignes N2 affichées par défaut (réglage global) ; chaque N1 peut être replié ou déplié (n2Ouv, non enregistré)
  const [n2Vis, setN2Vis] = useState(() => pref("enogia_achats_n2", ["oui", "non"], "oui") === "oui"), [n2Ouv, setN2Ouv] = useState({});
  // Vue par scope : scopes N2 affichés (réglage enregistré) ; scope ouvert et références dépliées (non enregistrés)
  const [scN2, setScN2] = useState(() => pref("enogia_achats_scn2", ["oui", "non"], "oui") === "oui"), [scSel, setScSel] = useState(""), [scRefOuv, setScRefOuv] = useState({});
  // Synthèse Appro : filtre de statut, recherche, scope sélectionné
  const [synF, setSynF] = useState(() => pref("enogia_achats_synth", ["tout", "commander", "livrer", "livree"], "tout")), [synQ, setSynQ] = useState("");
  useEffect(() => { try { localStorage.setItem("enogia_achats_tab", tab); localStorage.setItem("enogia_achats_vue", vue); localStorage.setItem("enogia_achats_n2", n2Vis ? "oui" : "non"); localStorage.setItem("enogia_achats_synth", synF); localStorage.setItem("enogia_achats_scn2", scN2 ? "oui" : "non"); } catch (e) { /* stockage indisponible */ } }, [tab, vue, n2Vis, synF, scN2]);
  const [cfg, setCfg] = useState(null);
  const [seulDiff, setSeulDiff] = useState(false), [deverr, setDeverr] = useState(false);
  const [ficheSel, setFicheSel] = useState(null), [qFiche, setQFiche] = useState(""), [qFour, setQFour] = useState(""), [qPo, setQPo] = useState(""), [poLimit, setPoLimit] = useState(PAGE), [poProj, setPoProj] = useState("");
  // DEV #13 : onglet Transport — vue (liste, calendrier), échelle du calendrier, filtre de statut, recherche, composants sans PO, transports non gérés
  const [phF, setPhF] = useState("suivre"); // v866 (reste de la V842) : au téléphone, filtre des cartes — à suivre, en retard, toutes
  const [trFrise, setTrFrise] = useState(false); // v851 : frise des transports ouverte au téléphone
  const [trVue, setTrVue] = useState(() => pref("enogia_achats_trvue", ["liste", "calendrier"], "liste")), [trEch, setTrEch] = useState(() => pref("enogia_achats_trech", ["jours", "semaines"], "jours"));
  const [trF, setTrF] = useState("encours"), [trQ, setTrQ] = useState(""), [trSansPo, setTrSansPo] = useState(false), [trNonGere, setTrNonGere] = useState(false);
  useEffect(() => { try { localStorage.setItem("enogia_achats_trvue", trVue); localStorage.setItem("enogia_achats_trech", trEch); } catch (e) { /* stockage indisponible */ } }, [trVue, trEch]);
  const [typeArt, setTypeArt] = useState("tous"), [delScope, setDelScope] = useState(null), [newScope, setNewScope] = useState(""), [newNiv, setNewNiv] = useState("N1"), [scopeErr, setScopeErr] = useState("");
  const [qArt, setQArt] = useState(""), [artLimit, setArtLimit] = useState(50), [voirInactifs, setVoirInactifs] = useState(false);
  const [nomSel, setNomSel] = useState(null), [qNom, setQNom] = useState(""), [nomAdd, setNomAdd] = useState({ ref: "", qte: 1 }), [nomErr, setNomErr] = useState(""), [nomDel, setNomDel] = useState(false);
  const [form, setForm] = useState(null), [pick, setPick] = useState(null), [imp, setImp] = useState(null), [toast, setToast] = useState(null); const tRef = useRef(null);
  const notify = (msg, err) => { setToast({ msg, err }); clearTimeout(tRef.current); tRef.current = setTimeout(() => setToast(null), err ? 5200 : 3000); };
  // DEV #14 : un article s'enregistre avec sa réf sans version (refArt) ; la clé calculée n'est pas enregistrée
  const write = async (c, id, data) => { const d = { ...data }; delete d.id; if (c === "composants") { if (d.refArt != null) d.ref = d.refArt; delete d.refArt; delete d.cle; d.version = up(d.version); } return api.put(c, id, d); };
  const put = async (c, id, data) => { const ok = await write(c, id, data); notify(ok ? "Enregistré." : "Enregistrement impossible, réessayez dans un instant.", !ok); return ok; };
  const del = async (c, id) => { const ok = await api.del(c, id); notify(ok ? "Supprimé." : "Suppression impossible, réessayez dans un instant.", !ok); return ok; };

  /* ---- articles (clé : code article) et nomenclatures ---- */
  const arts = useMemo(() => Object.values(S.composants), [S]);
  const artByRef = useMemo(() => { const m = {}; arts.forEach(a => { const k = low(a.ref); if (k && !m[k]) m[k] = a; }); return m; }, [arts]);
  // Scopes : liste ordonnée (Configuration) ; paramètres par machine ORC (créé par défaut, arrivée en jours)
  const scopeList = useMemo(() => (Array.isArray(S.params.scopes) && S.params.scopes.length ? S.params.scopes : SCOPES_DEF), [S]);
  const scIdx = f => { const i = scopeList.indexOf(up(f)); return i < 0 ? 99 : i; };
  const niveauOf = s => ((S.params.scopeNiveaux || {})[up(s)] === "N2" ? "N2" : "N1");
  const scopesN1 = scopeList.filter(s => niveauOf(s) === "N1");
  // Fournisseur par défaut d'un scope (Configuration) : pris pour une ligne sans article ni fournisseur
  const fourDefOf = fam => S.fournisseurs[(S.params.scopeFournisseurs || {})[up(fam)]] || null;
  // Choix de scope : niv = "N1" ou "N2" pour ne proposer que ce niveau (plus la valeur actuelle) ; sans niv, tous, avec leur niveau
  const scOpts = (cur, niv) => [["", "—"], ...uniq([...scopeList.filter(s => !niv || niveauOf(s) === niv), up(cur)]).map(x => [x, niv ? x : x + " (" + niveauOf(x) + ")"])];
  const isOrc = a => !!a && (a.type ? a.type === "orc" : !!a.orc);
  const cfgOf = a => { const c = isOrc(a) && a.scopes; return Object.fromEntries(scopeList.map(s => [s, niveauOf(s) === "N2" ? { actif: false, decalJ: 0 }
    : c ? { actif: !!(c[s] && c[s].actif), decalJ: num(c[s] && c[s].decalJ) || 0 } : { actif: true, decalJ: 0 }])); };
  const decalsOf = a => Object.fromEntries(Object.entries(cfgOf(a)).filter(([, c]) => c.decalJ).map(([s, c]) => [s, c.decalJ]));
  const kidsOf = a => (a && Array.isArray(a.enfants) ? a.enfants : []).map(e => { const ref = e.ref || ((S.composants[e.composantId] || {}).ref) || "";
    return { ref, qte: num(e.qte) || 1, option: up(e.option), art: artByRef[low(ref)] || null }; }).filter(e => e.ref);
  // Groupes d'options d'une nomenclature : [{ nom, items, multi }] ; multi = choisir 1 parmi plusieurs, sinon facultatif
  const groupsOf = a => { const m = {}; kidsOf(a).forEach(k => { if (k.option) (m[k.option] = m[k.option] || []).push(k); });
    return Object.keys(m).sort(cmpNat).map(nom => ({ nom, items: m[nom], multi: m[nom].length > 1 })); };
  const hasOptions = a => groupsOf(a).length > 0 || kidsOf(a).some(k => k.art && groupsOf(k.art).length > 0);
  // Plan de configuration d'une machine : lignes N1 retenues (standard + options choisies) et groupes à choisir (modèle, puis N1)
  // v400 : retires = groupes dont le choix a été retiré (facultatif décoché compris) : « à préciser » tant qu'ils n'ont pas de choix
  const planOf = (mArt, choix, retires) => { const c = choix || {}, groups = [], n1 = [], R = retires || [];
    kidsOf(mArt).filter(k => !k.option).forEach(k => n1.push({ k, optKey: "" }));
    groupsOf(mArt).forEach(g => { const v = c[g.nom] || ""; groups.push({ key: g.nom, nom: g.nom, parent: null, items: g.items, multi: g.multi, val: v });
      const it = g.items.find(i => low(i.ref) === low(v)); if (it) n1.push({ k: it, optKey: g.nom }); });
    // DEV #13 : un groupe n'est compté qu'une fois, même si son N1 apparaît deux fois dans le modèle (sinon lignes créées en double)
    n1.forEach(x => { if (x.k.art) groupsOf(x.k.art).forEach(g => { const key = x.k.art.ref + " › " + g.nom; if (!groups.some(y => y.key === key)) groups.push({ key, nom: g.nom, parent: x.k.art, items: g.items, multi: g.multi, val: c[key] || "" }); }); });
    return { n1, groups, manquants: groups.filter(g => (g.multi || R.includes(g.key)) && !g.items.some(i => i.art && low(i.ref) === low(g.val))) }; };
  const artOf = l => (l.ref && artByRef[low(l.ref)]) || (!l.ref && l.composantId && S.composants[l.composantId]) || null;
  const actifs = useMemo(() => arts.filter(isActif).sort((a, b) => cmpNat(a.ref, b.ref)), [arts]);
  const refSugg = actifs.filter(a => !isOrc(a)).map(a => [a.ref, a.designation || ""]);
  const orcArts = actifs.filter(isOrc);

  /* ---- fiches machine (dates reprises de l'ordo à chaque affichage) ---- */
  // Une fiche n'est reliée à l'ordo que par son n° de machine (DEV #12 : plus de repli sur le n° de projet)
  const ordoOf = machine => byPj[String(machine || "").trim()] || null;
  const fiches = useMemo(() => Object.values(S.projets).map(f => { const r = ordoOf(f.machine), m = num(f.marge), ordoDate = r ? isoOf(r.arrivee) : "", fige = isoOf(f.dateDebut);
    return { ...f, row: r, horsOrdo: !r, ordoDate, fige: !!fige, dateDebutEff: fige || ordoDate, ecartOrdo: fige && ordoDate && fige !== ordoDate ? daysBetween(ordoDate, fige) : 0, modeleEff: f.modele || (r && r.gamme) || "", margeEff: m != null ? m : (num(S.params.marge) || 0),
      decal: f.scopesDecal && typeof f.scopesDecal === "object" ? f.scopesDecal : decalsOf(artByRef[low(f.modele)]) }; })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ordoOf / decalsOf dépendent de byPj, artByRef, scopeList (déjà listés)
    .sort((a, b) => cmpNat(a.projet, b.projet) || cmpNat(a.machine, b.machine)), [S, byPj, artByRef, scopeList]);
  const ficheById = useMemo(() => Object.fromEntries(fiches.map(f => [f.id, f])), [fiches]);
  const ficheByMachine = useMemo(() => Object.fromEntries(fiches.map(f => [f.machine, f])), [fiches]);

  /* ---- calcul de toutes les lignes de nomenclature (jamais figé) ---- */
  const calc = useMemo(() => {
    const out = {};
    const one = (l, depth) => {
      if (out[l.id]) return out[l.id];
      const pRaw = depth < 2 && l.parentId && l.parentId !== l.id ? S.lignes[l.parentId] : null;
      const parent = pRaw ? one(pRaw, depth + 1) : null;
      const fi = (l.projetId && ficheById[l.projetId]) || (!l.projetId && l.pj && ficheByMachine[l.pj]) || (parent && parent.fiche) || null;
      const art = artOf(l), four0 = (art && S.fournisseurs[art.fournisseurId]) || S.fournisseurs[l.fournisseurId] || null;
      const poRaw = (l.poId && S.po[l.poId]) || null, poAnnule = !!(poRaw && poRaw.annule), poLine = poAnnule ? null : poRaw;
      const famEff = l.famille || (art && art.famille) || "", dLigne = num(l.decalJ) || 0, dScope = !parent && fi ? (num(fi.decal[up(famEff)]) || 0) : 0;
      const four = four0 || fourDefOf(famEff), regul = !poRaw && !!l.livreSansPo;   // sans fournisseur : celui du scope ; regul = livrée sans PO
      const besoin = l.dateBesoin || (parent ? (parent.st.auPlusTard ? addDays(parent.st.auPlusTard, dLigne) : "") : fi && fi.dateDebutEff ? addDays(fi.dateDebutEff, dScope + dLigne) : "");
      const st = lineState(l, fi ? { dateDebut: fi.dateDebutEff, marge: fi.margeEff } : null, S.params, tIso, { four, poLine, besoin, ltArticle: art && art.delaiJ, sansMarge: !!parent });
      const refEff = l.ref || (art && art.ref) || "";
      const manque = [!refEff && "référence", !four && "fournisseur", four && st.lt == null && "LT", !st.besoin && "date de besoin", !(num(l.qte) > 0) && "quantité", poAnnule && "PO annulé dans Odoo"].filter(Boolean);
      const r = { ...l, fiche: fi, art, four, fourScope: !four0 && !!four, regul, poLine, poAnnule, poVerrou: (!!poRaw && !poAnnule) || regul, parent, st, manque, refEff, desEff: (art && art.designation) || l.designation || "",
        famEff, avJ: avanceOf(st), decScope: dScope, decLigne: dLigne, poNum: poRaw ? poRaw.numero : (l.po || ""), poLig: poRaw ? poRaw.ligne : "" };
      out[l.id] = r; return r;
    };
    Object.values(S.lignes).forEach(l => one(l, 0));
    return out;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- artOf dépend de artByRef (déjà listé)
  }, [S, artByRef, ficheById, ficheByMachine, tIso, scopeList]);
  const allLines = useMemo(() => Object.values(calc), [calc]);
  const linesByFiche = useMemo(() => { const m = {}; allLines.forEach(l => { if (l.fiche) (m[l.fiche.id] = m[l.fiche.id] || []).push(l); }); return m; }, [allLines]);
  const livreFx = useLivreFx(linesByFiche);
  // Affectations par ligne de PO : quantité affectée (somme des qté des lignes de nomenclature) et détail
  const affects = useMemo(() => { const m = {}; allLines.forEach(l => { if (!l.poId) return; const a = m[l.poId] = m[l.poId] || { qte: 0, n: 0, lines: [] };
    a.qte += num(l.qte) || 0; a.n++; a.lines.push({ id: l.id, machine: l.fiche ? l.fiche.machine : (l.pj || "?"), ref: l.refEff || l.famEff || "—", qte: num(l.qte) || 0 }); }); return m; }, [allLines]);
  const poUsage = useMemo(() => Object.fromEntries(Object.entries(affects).map(([k, a]) => [k, a.n])), [affects]);
  const poPlein = p => { const q = num(p && p.qte), a = affects[p && p.id]; return q != null && q > 0 && !!a && a.qte >= q; };
  const poList = useMemo(() => Object.values(S.po), [S]);
  // Fournisseur d'une ligne de PO : nom venu d'Odoo ou saisi, relié par nom ou nomOdoo ; sinon (ancienne ligne sans nom) fournisseur de l'article de même réf.
  // { id : fournisseur de la page ou "", nom : nom à afficher, src : "po" | "article" | "", relie : false si le nom du PO ne correspond à aucun fournisseur }
  const fourByNom = useMemo(() => { const m = {}; Object.values(S.fournisseurs).forEach(f => [f.nom, f.nomOdoo].forEach(n => { const k = normH(n); if (k && !m[k]) m[k] = f; })); return m; }, [S]);
  const fourOfPo = p => { const n = String((p && p.fournisseur) || "").trim();
    if (n) { const f = fourByNom[normH(n)]; return { id: f ? f.id : "", nom: f ? f.nom : n, src: "po", relie: !!f }; }
    const a = p && p.ref && artByRef[low(p.ref)], f = a && S.fournisseurs[a.fournisseurId]; return f ? { id: f.id, nom: f.nom, src: "article", relie: true } : { id: "", nom: "", src: "", relie: true }; };
  const odoo = S.params.odoo || {}, sync = (doc && doc.odooSync) || {}, odooPret = !!(odoo.domaine && odoo.base && odoo.login);
  // v295 : une demande restée sans réponse plus de 5 min (serveur pas encore en place, arrêté…) ne bloque plus le bouton
  const demandeOuverte = !!S.params.odooDemande && (!sync.fin || String(sync.fin) < String(S.params.odooDemande)) && sync.etat !== "erreur";
  const demandeSansReponse = demandeOuverte && Date.now() - Date.parse(S.params.odooDemande) > 5 * 60 * 1000;
  const demandeEnCours = demandeOuverte && !demandeSansReponse;
  const demanderSync = async () => { const ok = await api.setParams({ ...S.params, odooDemande: new Date().toISOString() });
    notify(ok ? "Synchronisation demandée : le serveur la traite dans quelques instants." : "Demande impossible, réessayez dans un instant.", !ok); };
  const syncTexte = () => sync.etat === "en_cours" ? "Synchronisation en cours depuis " + fdt(sync.debut) + "."
    : demandeEnCours ? "Synchronisation demandée le " + fdt(S.params.odooDemande) + ", en attente du serveur."
    : demandeSansReponse ? "La demande du " + fdt(S.params.odooDemande) + " est restée sans réponse du serveur : cliquez de nouveau sur « Synchroniser maintenant »."
      : sync.fin ? "Dernière synchronisation " + fdt(sync.fin) + (sync.etat === "erreur" ? " en échec" + (sync.message ? " : " + sync.message : ".") : " : " + (sync.nb || 0) + " ligne(s), " + (sync.ajoutees || 0) + " ajoutée(s), " + (sync.maj || 0) + " mise(s) à jour, " + (sync.annulees || 0) + " annulée(s)." + (sync.message ? " " + sync.message : ""))
        : "Jamais synchronisé.";
  // Ordre de la nomenclature : niveau 1 par famille puis référence, chaque ligne suivie de ses sous-lignes (niveau 2)
  const tree = list => { const ids = new Set(list.map(l => l.id)), kids = {};
    list.forEach(l => { if (l.parentId && ids.has(l.parentId)) (kids[l.parentId] = kids[l.parentId] || []).push(l); });
    const res = []; list.filter(l => !(l.parentId && ids.has(l.parentId))).sort((a, b) => scIdx(a.famEff) - scIdx(b.famEff) || cmpNat(a.famEff, b.famEff) || cmpNat(a.refEff, b.refEff))
      .forEach(r => { res.push({ ...r, niv: 1 }); (kids[r.id] || []).sort((a, b) => cmpNat(a.refEff, b.refEff)).forEach(k => res.push({ ...k, niv: 2 })); });
    return res; };
  const fourOpts = [["", "—"], ...Object.values(S.fournisseurs).sort((a, b) => cmpNat(a.nom, b.nom)).map(f => [f.id, f.nom])];

  /* ---- création de lignes depuis le catalogue (copie figée de la nomenclature) ---- */
  const lineFrom = (fiche, art, qte, extra) => ({ projetId: fiche.id, pj: fiche.machine, parentId: "", composantId: art ? art.id : "", ref: art ? art.ref : "", designation: art ? art.designation || "" : "",
    famille: art ? String(art.famille || "").toUpperCase() : "", fournisseurId: (art && art.fournisseurId) || "", qte, dateBesoin: "", lieuLiv: "", poId: "", note: "", ...extra });
  // Ligne vide d'un groupe « choisir 1 » sans choix (version pas encore connue) : scope et quantité des composants du groupe, réf vide (en alerte)
  const videOf = (fiche, g, qteParent, extra) => { const fams = uniq(g.items.map(i => i.art && up(i.art.famille))), qs = uniq(g.items.map(i => String(i.qte)));
    return lineFrom(fiche, null, (qs.length === 1 ? Number(qs[0]) : 1) * (qteParent || 1), { famille: fams[0] || "", designation: "Option à préciser : " + g.nom, optKey: g.key || g.nom, ...extra }); };
  // Sous-lignes d'un N1 : composants standard + options retenues dans choix (clé « réf N1 › groupe ») ; sans choix, options ignorées ;
  // vides = true (configuration machine) : un groupe « choisir 1 » sans choix donne une sous-ligne vide à préciser
  const addKids = async (fiche, parentId, art, qteParent, lieu, choix, vides) => { let n = 0;
    for (const e of kidsOf(art)) { if (!e.art || e.art.id === art.id) continue; let optKey = "";
      if (e.option) { const key = art.ref + " › " + e.option; if (!choix || low(choix[key]) !== low(e.ref)) continue; optKey = key; }
      if (await write("lignes", newId(), lineFrom(fiche, e.art, e.qte * qteParent, { parentId, lieuLiv: lieu || "", optKey }))) n++; }
    if (vides) for (const g of groupsOf(art)) { const key = art.ref + " › " + g.nom;
      if (g.multi && !g.items.some(i => i.art && low(i.ref) === low((choix || {})[key])) && await write("lignes", newId(), videOf(fiche, { ...g, key }, qteParent, { parentId, lieuLiv: lieu || "" }))) n++; }
    return n; };
  const addN1 = async (fiche, art, qte, optKey, choix) => { const id = newId(); if (!(await write("lignes", id, lineFrom(fiche, art, qte, { optKey: optKey || "" })))) return 0; return 1 + await addKids(fiche, id, art, qte, "", choix, true); };
  // DEV #13 : options lues dans les lignes de la fiche (une seule vérité : la configuration et ses lignes vont ensemble)
  // Lignes d'un groupe : celles issues du groupe (optKey) ou ajoutées à la main avec une réf du groupe, au bon niveau (N1, ou sous le N1 parent).
  // null : le N1 parent du groupe n'est pas dans la fiche.
  const parDe = (L, g) => (g.parent ? L.find(l => !l.parentId && low(l.refEff) === low(g.parent.ref)) || null : null);
  const lignesDuGroupe = (L, g, mArt, par0) => { const par = par0 !== undefined ? par0 : parDe(L, g); if (g.parent && !par) return null;
    const refs = g.items.map(i => low(i.ref)), std = new Set(kidsOf(g.parent || mArt).filter(k => !k.option).map(k => low(k.ref)));
    return L.filter(l => (g.parent ? l.parentId === par.id : !l.parentId) && (l.optKey === g.key || (!l.optKey && l.refEff && refs.includes(low(l.refEff)) && !std.has(low(l.refEff))))); };
  // Choix effectifs : ceux de la configuration, corrigés par les lignes (un composant du groupe présent dans la fiche vaut choix)
  const choixEffOf = (f, L0) => { const m = f && artByRef[low(f.modele)], c = { ...((f && f.config && f.config.choix) || {}) }; if (!m) return c; const L = L0 || linesByFiche[f.id] || [];
    for (let pass = 0; pass < 3; pass++) planOf(m, c, []).groups.forEach(g => { const G = lignesDuGroupe(L, g, m) || [], dit = c[g.key];
      if (dit && G.some(l => low(l.refEff) === low(dit))) return;
      const it = g.items.find(i => i.art && G.some(l => low(l.refEff) === low(i.ref))); if (it) c[g.key] = it.ref; });
    return c; };
  // État des options d'une fiche finalisée : manquants = options à préciser (une ligne vide chacune) ;
  // aRanger = groupes dont les lignes ne suivent pas la configuration (doublon, ligne vide en trop ou absente, choix sans ligne)
  const optEtatOf = f => { if (!f || !f.config || f.config.statut !== "finalisee") return null; const m = artByRef[low(f.modele)]; if (!m || !hasOptions(m)) return null;
    const L = linesByFiche[f.id] || [], c = choixEffOf(f, L), P = planOf(m, c, f.config.retires || []), aRanger = [], manquants = [];
    P.groups.forEach(g => { const G = lignesDuGroupe(L, g, m); if (!G) return; const pleines = G.filter(l => l.refEff), vides = G.filter(l => !l.refEff);
      const cible = g.items.find(i => i.art && low(i.ref) === low(g.val)), manq = !cible && !pleines.length && (g.multi || (f.config.retires || []).includes(g.key));
      if (manq) manquants.push(g);
      const ok = cible ? pleines.length === 1 && !vides.length : pleines.length ? !vides.length : manq ? vides.length === 1 : !vides.length;
      if (!ok) aRanger.push(g); });
    const orphelines = L.filter(l => l.optKey && !l.refEff && !P.groups.some(g => g.key === l.optKey));
    return { manquants, aRanger, orphelines, choix: c, n: P.groups.length }; };
  const optEtats = useMemo(() => Object.fromEntries(fiches.map(f => [f.id, optEtatOf(f)])),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- optEtatOf dépend de artByRef, linesByFiche, S (listés)
    [fiches, linesByFiche, artByRef, S]);
  // Fiche « Options à préciser » : configuration finalisée et options sans choix (chacune a sa ligne vide, en alerte)
  const aPreciser = f => ((f && optEtats[f.id]) || { manquants: [] }).manquants;
  const nbARanger = f => { const e = f && optEtats[f.id]; return e ? e.aRanger.length + e.orphelines.length : 0; };
  const scopesManquants = (modele, fams) => { const c = cfgOf(artByRef[low(modele)]); return scopeList.filter(s => c[s].actif && !fams.has(s)); };
  const addStd = async (fiche, modele, fams) => { let n = 0; for (const s of scopesManquants(modele, fams)) if (await write("lignes", newId(), lineFrom(fiche, null, 1, { famille: s }))) n++; return n; };
  const famsN1 = L => new Set(L.filter(l => !l.parentId).map(l => String(l.famEff || "").toUpperCase()));

  /* ---- fiche machine ---- */
  const openFiche = f => {
    const isNew = !f, raw = isNew ? { id: newId(), projet: "", machine: "", modele: "", marge: S.params.marge, dateDebut: "", note: "" } : { ...S.projets[f.id], dateDebut: isoOf(S.projets[f.id].dateDebut) || f.dateDebutEff || "" };
    const live = (rows || []).filter(r => r && r.pj && r.etat !== "SHIPPED" && r.etat !== "SLOT_LIBRE");
    const projList = uniq([...live.map(r => projOf(r.pj)), ...(isNew ? [] : [raw.projet])]).sort(cmpNat);
    const taken = fiches.filter(x => x.id !== raw.id).map(x => low(x.machine));
    // N° machine : uniquement une machine de l'ordo (planning) du projet, pas déjà prise par une autre fiche
    const machinesOf = pr => live.filter(r => projOf(r.pj) === pr && !taken.includes(low(r.pj))).map(r => r.pj).sort(cmpNat);
    const machOpts = v => { const L = machinesOf(v.projet), m = String(v.machine || "").trim(), o = [["", L.length ? "— choisir" : "— aucune machine libre dans l'ordo"], ...L.map(x => [x, x])];
      if (m && !L.includes(m)) o.push([m, m + (byPj[m] ? "" : " (absente de l'ordo)")]); return o; };
    // Famille ORC de la machine : la plus longue famille par laquelle commence la gamme de l'ordo (180LT pour 180LTV3) ; null sans gamme
    const famDe = v => { const r = ordoOf(v.machine), g = normH(r && r.gamme); if (!g || !orcArts.length) return null;
      const m = orcArts.filter(a => normH(a.familleOrc) && g.startsWith(normH(a.familleOrc))); if (!m.length) return { gamme: r.gamme, fam: "", list: [] };
      const n = Math.max(...m.map(a => normH(a.familleOrc).length)), list = m.filter(a => normH(a.familleOrc).length === n); return { gamme: r.gamme, fam: up(list[0].familleOrc), list }; };
    const modOptsOf = v => { const F = famDe(v), base = !orcArts.length ? uniq([...(rows || []).map(r => r && r.gamme), ...fiches.map(x => x.modele)]).sort(cmpNat).map(x => [x, x])
      : (F && F.list.length ? F.list : orcArts).map(a => [a.ref, a.ref + (a.designation ? " · " + a.designation : "")]);
      const o = [["", "—"], ...base]; if (v.modele && !o.some(x => x[0] === v.modele)) o.push([v.modele, v.modele + (F && F.fam ? " (hors famille " + F.fam + ")" : "")]); return o; };
    const modeleFromOrdo = r => { if (!r || !r.gamme) return ""; if (!orcArts.length) return r.gamme; const a = orcArts.find(a => low(a.ref) === low(r.gamme) || low(a.designation) === low(r.gamme));
      if (a) return a.ref; const F = famDe({ machine: r.pj }); return F && F.list.length === 1 ? F.list[0].ref : ""; };
    const autoModele = (n, o) => { const mO = modeleFromOrdo(ordoOf(o.machine)), mN = modeleFromOrdo(ordoOf(n.machine)); return mN && (!o.modele || o.modele === mO) ? mN : n.modele; };
    const machineErr = v => { const m = String(v.machine || "").trim(), pr = String(v.projet || "").trim();
      if (!m) return "";
      if (!byPj[m]) return "N° machine absent de l'ordo : choisissez une machine présente dans le planning. La fiche et ses lignes sont conservées.";
      if (pr && projOf(m) !== pr) return "Cette machine n'appartient pas au projet " + pr + ".";
      return taken.includes(low(m)) ? "« " + m + " » est déjà utilisé par une autre fiche." : ""; };
    const ordoD = v => { const r = ordoOf(v.machine); return r ? isoOf(r.arrivee) : ""; };
    const withDate = (n, o) => (!o.dateDebut || o.dateDebut === ordoD(o) ? { ...n, dateDebut: ordoD(n) || n.dateDebut } : n);
    const lines = linesByFiche[raw.id] || [];
    setForm({ title: isNew ? "Nouvelle fiche machine" : "Fiche " + raw.machine, vals: raw,
      derive: (n0, o, k) => {
        const n = k === "projet" || k === "machine" ? withDate(n0, o) : n0;
        if (k === "projet") { const x = withDate({ ...n, machine: machinesOf(n.projet)[0] || "" }, o); return { ...x, modele: autoModele(x, o) }; }
        if (k === "machine") return { ...n, modele: autoModele(n, o) };
        return n; },
      fields: [
        { k: "projet", l: "N° projet", type: "select", req: true, ro: !isNew, opts: [["", "— choisir"], ...projList.map(x => [x, x])], hint: isNew ? "Projets présents dans l'ordo. Figé après création." : "Figé." },
        { k: "machine", l: "N° machine", type: "select", req: true, opts: machOpts, warn: machineErr,
          hint: v => { const r = ordoOf(v.machine); return r ? "Ordo : " + [r.nomProjet, r.gamme, "arrivée " + fd(isoOf(r.arrivee))].filter(Boolean).join(", ") + "." : "Machines du projet présentes dans l'ordo (hors expédiées), une seule fiche par machine."; } },
        { k: "modele", l: "Modèle machine", type: "select", opts: modOptsOf,
          hint: v => { const F = famDe(v), fam = !F ? "" : F.fam ? "Famille ORC " + F.fam + " (gamme " + F.gamme + " dans l'ordo) : seuls ses modèles sont proposés. "
              : "Gamme " + F.gamme + " : aucune famille ORC ne correspond, tous les modèles sont proposés (famille ORC à renseigner dans Articles). ";
            if (!isNew) return fam + "Changer le modèle ne modifie pas la nomenclature déjà créée."; const k = kidsOf(artByRef[low(v.modele)]).length;
            const sc = scopeList.filter(s => cfgOf(artByRef[low(v.modele)])[s].actif).length;
            const mo = artByRef[low(v.modele)], op = isOrc(mo) && hasOptions(mo);
            return fam + (orcArts.length ? "Machines ORC actives. " : "Aucune machine ORC : liste tirée de l'ordo. ") + (op ? "Ce modèle a des options : la configuration machine s'ouvrira après l'enregistrement pour les choisir. " : k ? "Sa nomenclature (" + k + " article(s)) sera copiée" : "Pas de nomenclature") + (op ? "" : ", plus les scopes actifs sans composant (" + sc + " scope(s) actif(s)).") + " Décalages d'arrivée par scope copiés et figés."; } },
        { k: "marge", l: "Marge (jours)", type: "number", hint: "Lignes N1 : livraison cible = date de besoin moins la marge." },
        { k: "dateDebut", l: "Date d'arrivée (fiche)", type: "date", req: true,
          hint: v => { const r = ordoOf(v.machine); if (!r) return "Absente de l'ordo : saisissez la date.";
            const od = isoOf(r.arrivee); return "Ordo (" + r.pj + ") : " + fd(od) + (v.dateDebut && v.dateDebut !== od ? ", écart de " + daysBetween(od, v.dateDebut) + " j." : ".") + " Figée sur la fiche, mise à jour manuelle."; } },
        { k: "note", l: "Commentaire", type: "textarea" },
      ],
      note: isNew ? null : regulOk && (raw.verrou || lines.some(l => l.poVerrou)) ? "Fiche verrouillée ou avec des PO attribués : en tant qu'admin de la page, vous pouvez quand même la supprimer (les PO restent dans l'onglet PO)." : raw.verrou ? "Configuration verrouillée : suppression de la fiche impossible." : lines.some(l => l.poVerrou) ? "Des PO sont attribués (ou des lignes livrées sans PO) : retirez-les avant de pouvoir supprimer la fiche." : null,
      deleteLabel: lines.length ? "Supprimer la fiche et ses " + lines.length + " ligne(s)" : "Supprimer la fiche",
      onDelete: isNew || (!regulOk && (raw.verrou || lines.some(l => l.poVerrou))) ? null : async () => { for (const l of lines) await api.del("lignes", l.id); if (await del("projets", raw.id)) { setFicheSel(null); setForm(null); } },
      onSave: async v => {
        const pr = String(v.projet || "").trim(), machine = String(v.machine || "").trim();
        if (!machine) return "Choisissez le n° de machine dans la liste de l'ordo.";
        // fiche existante dont la machine a disparu de l'ordo : erreur affichée, mais ses autres champs restent modifiables
        const e = machineErr(v), garde = !isNew && machine === raw.machine && !byPj[machine]; if (e && !garde) return e;
        const d = { projet: pr, machine, modele: v.modele || "", marge: num(v.marge) == null ? "" : num(v.marge), dateDebut: v.dateDebut, note: v.note || "" };
        if (!isNew) { if (await put("projets", v.id, d)) setForm(null); return; }
        d.scopesDecal = decalsOf(artByRef[low(d.modele)]);
        const mArt = artByRef[low(d.modele)], avecOptions = isOrc(mArt) && hasOptions(mArt);
        if (avecOptions) d.config = { statut: "brouillon", choix: {} };
        if (!(await write("projets", v.id, d))) { notify("Enregistrement impossible, réessayez dans un instant.", true); return; }
        if (avecOptions) { notify("Fiche créée : choisissez les options de la machine."); setFicheSel(v.id); setForm(null); setCfg(v.id); return; }
        const fi = { id: v.id, machine }, fams = new Set(); let n = 0;
        for (const k of kidsOf(mArt)) { if (!k.art || k.option || k.art.id === (mArt && mArt.id)) continue; n += await addN1(fi, k.art, k.qte); if (k.art.famille) fams.add(String(k.art.famille).toUpperCase()); }
        n += await addStd(fi, d.modele, fams);
        notify("Fiche créée avec " + n + " ligne(s)."); setFicheSel(v.id); setForm(null);
      } });
  };
  // Configuration machine (DEV #13 : rapprochement, sans doublon) : chaque groupe d'options est comparé aux lignes de la fiche.
  //   choix fait : une seule ligne avec la réf choisie (une ligne déjà là, même ajoutée à la main, est reprise ; doublons et ancienne réf retirés) ;
  //   option à préciser (« choisir 1 » sans choix, ou choix retiré) : une seule ligne vide ; option facultative non retenue : aucune ligne.
  //   En brouillon, les composants standard du modèle et les scopes actifs sont ajoutés s'ils manquent. Refusé si une ligne à retirer a un PO.
  //   Appliquer deux fois de suite ne change rien : « Appliquer » remet aussi en ordre une fiche abîmée.
  const appliquerConfig = async (fiche, choix0) => {
    const raw = S.projets[fiche.id], mArt = artByRef[low(fiche.modele)];
    if (!raw || !mArt) return "Modèle machine introuvable dans les articles : impossible d'appliquer la configuration.";
    const brouillon = !raw.config || raw.config.statut !== "finalisee", L = linesByFiche[fiche.id] || [];
    const choix = Object.fromEntries(Object.entries(choix0 || {}).filter(([, v]) => v)), avant = choixEffOf(fiche, L);
    // v400 : un choix retiré (facultatif décoché compris) reste « à préciser » jusqu'à un nouveau choix
    const retires = [...new Set([...((raw.config && raw.config.retires) || []), ...Object.keys(avant).filter(k => avant[k] && !choix[k])])].filter(k => !choix[k]);
    const P = planOf(mArt, choix, retires), fi = { id: fiche.id, machine: fiche.machine };
    const lock = l => l.poVerrou || L.some(k => k.parentId === l.id && k.poVerrou), parLock = l => (lock(l) ? 1 : 0);
    const aSuppr = new Set(), racines = new Set(), ops = [], nouveaux = new Set(); const cpt = { n: 0 };   // compteur partagé par les opérations (objet : pas de variable modifiée dans une boucle)
    const retirer = l => { if (aSuppr.has(l.id)) return; aSuppr.add(l.id); racines.add(l.id); L.filter(k => k.parentId === l.id).forEach(k => aSuppr.add(k.id)); };
    const refus = g => "Option « " + g.nom + " »" + (g.parent ? " de " + g.parent.ref : "") + " : un PO est attribué à une ligne à retirer (ou elle est livrée sans PO). Retirez-le d'abord.";
    // 1. composants standard du modèle (brouillon) : ajoutés seulement s'ils ne sont pas déjà dans la fiche
    if (brouillon) for (const x of P.n1.filter(x => !x.optKey)) { if (!x.k.art || x.k.art.id === mArt.id) continue;
      if (L.some(l => !l.parentId && !l.optKey && low(l.refEff) === low(x.k.ref)) || nouveaux.has(low(x.k.ref))) continue;
      nouveaux.add(low(x.k.ref)); ops.push(async () => { cpt.n += await addN1(fi, x.k.art, x.k.qte, "", choix); }); }
    // 2. groupes d'options (modèle, puis N1)
    for (const g of P.groups) {
      if (g.parent && nouveaux.has(low(g.parent.ref))) continue;   // N1 ajouté ici : ses options sont faites avec lui
      const par = g.parent ? L.find(l => !l.parentId && !aSuppr.has(l.id) && low(l.refEff) === low(g.parent.ref)) || null : null;
      if (g.parent && !par) continue;
      const G = (lignesDuGroupe(L, g, mArt, par) || []).filter(l => !aSuppr.has(l.id)), qteP = g.parent ? (num(par.qte) || 1) : 1;
      const cible = g.items.find(i => i.art && low(i.ref) === low(g.val)) || null;
      if (cible) {
        const garde = G.filter(l => low(l.refEff) === low(cible.ref)).sort((a, b) => parLock(b) - parLock(a))[0] || null, autres = G.filter(l => l !== garde);
        if (autres.some(lock)) return refus(g);
        autres.forEach(retirer);
        if (garde && garde.optKey !== g.key) ops.push(async () => { await write("lignes", garde.id, { ...S.lignes[garde.id], optKey: g.key }); });
        if (!garde && !g.parent) { nouveaux.add(low(cible.ref)); ops.push(async () => { cpt.n += await addN1(fi, cible.art, cible.qte, g.key, choix); }); }
        if (!garde && g.parent) ops.push(async () => { if (await write("lignes", newId(), lineFrom(fi, cible.art, cible.qte * qteP, { parentId: par.id, optKey: g.key }))) cpt.n++; });
        continue;
      }
      let pleines = G.filter(l => l.refEff); const vides = G.filter(l => !l.refEff).sort((a, b) => parLock(b) - parLock(a));
      if (avant[g.key]) { if (pleines.some(lock)) return refus(g); pleines.forEach(retirer); pleines = []; }   // choix retiré
      const manq = !pleines.length && (g.multi || retires.includes(g.key));
      // réf saisie à la main hors de la liste du groupe : l'option est précisée, la ligne est gardée
      if (manq) { vides.slice(1).filter(l => !lock(l)).forEach(retirer);
        if (!vides.length) ops.push(async () => { if (await write("lignes", newId(), videOf(fi, g, qteP, g.parent ? { parentId: par.id } : {}))) cpt.n++; }); }
      else vides.filter(l => !lock(l)).forEach(retirer);
    }
    // 3. lignes vides d'une option qui n'existe plus (N1 retiré, nomenclature changée)
    L.filter(l => l.optKey && !l.refEff && !aSuppr.has(l.id) && !lock(l) && !P.groups.some(g => g.key === l.optKey)).forEach(retirer);
    // exécution : suppressions, puis ajouts, puis scopes actifs manquants (brouillon)
    for (const id of aSuppr) await api.del("lignes", id);
    for (const op of ops) await op();
    if (brouillon) { const fams = new Set([...L.filter(l => !l.parentId && !aSuppr.has(l.id)).map(l => up(l.famEff)),
      ...P.n1.map(x => x.k.art && up(x.k.art.famille)), ...P.groups.filter(g => !g.parent).flatMap(g => g.items.map(i => i.art && up(i.art.famille)))].filter(Boolean));
      cpt.n += await addStd(fi, fiche.modele, fams); }
    const choixOk = Object.fromEntries(P.groups.filter(g => g.val && g.items.some(i => i.art && low(i.ref) === low(g.val))).map(g => [g.key, g.val]));   // les choix qui ne s'appliquent plus (N1 retiré) sont effacés
    const ok = await write("projets", fiche.id, { ...raw, config: { statut: "finalisee", choix: choixOk, retires: retires.filter(k => P.groups.some(g => g.key === k)) } }), s = racines.size, reste = P.manquants.length ? " " + P.manquants.length + " option(s) à préciser." : " Options précisées.";
    notify(!ok ? "Enregistrement impossible, réessayez dans un instant." : (brouillon ? "Nomenclature créée : " + cpt.n + " ligne(s)." : cpt.n || s ? "Options appliquées : " + s + " ligne(s) retirée(s), " + cpt.n + " ajoutée(s)." : "Aucun changement.") + reste, !ok);
    return ok;
  };
  const saveFiche = (f, patch) => put("projets", f.id, { ...S.projets[f.id], ...patch });
  const verrouiller = async (f, on) => { const ok = await write("projets", f.id, { ...S.projets[f.id], verrou: on, verrouLe: on ? new Date().toISOString() : "" });
    notify(ok ? (on ? "Configuration verrouillée." : "Configuration déverrouillée.") : "Enregistrement impossible, réessayez dans un instant.", !ok); setDeverr(false); };
  const completeStd = async fiche => { if (fiche.verrou) return; const n = await addStd(fiche, fiche.modele, famsN1(linesByFiche[fiche.id] || [])); notify(n + " scope(s) ajouté(s)."); };

  /* ---- ligne de nomenclature d'une fiche ---- */
  const openLine = (l, fiche, parent) => {
    if (!l && fiche.verrou) return;
    const isNew = !l, stored = !isNew && S.lignes[l.id];
    const lockFiche = !isNew && !!fiche.verrou, lockPo = !isNew && !!l.poVerrou, lecture = lockFiche || lockPo;
    const raw = isNew ? { id: newId(), projetId: fiche.id, parentId: parent ? parent.id : "", composantId: "", ref: "", designation: "", famille: "", fournisseurId: "", qte: 1, dateBesoin: "", lieuLiv: parent ? (parent.lieuLiv || "") : "", poId: "", note: "" }
      : { ...stored, ref: stored.ref || l.refEff, designation: l.desEff, famille: stored.famille || l.famEff, fournisseurId: l.four ? l.four.id : (stored.fournisseurId || "") };
    const dScopeOf = v => (parent ? 0 : num(fiche.decal[up(v.famille || (A0(v) && A0(v).famille))]) || 0);
    const autoB = v => { const dl = num(v.decalJ) || 0; return parent ? (parent.st.auPlusTard ? addDays(parent.st.auPlusTard, dl) : "") : fiche.dateDebutEff ? addDays(fiche.dateDebutEff, dScopeOf(v) + dl) : ""; };
    const kids = isNew ? [] : Object.values(S.lignes).filter(x => x.parentId === raw.id);
    const A = v => artByRef[low(v.ref)] || null, A0 = A;
    const kidsPo = kids.filter(k => k.poId && S.po[k.poId] && !S.po[k.poId].annule).length;
    setForm({ lecture,
      note: lockFiche ? "Configuration de la machine verrouillée le " + fdt(fiche.verrouLe) + ". Seule l'attribution du PO reste possible."
        : lockPo ? (l.regul ? "Ligne livrée sans PO (régularisation) : verrouillée. Le propriétaire de la page peut annuler ce marquage depuis « Attribuer PO »."
          : "PO " + l.poNum + (l.poLig ? " ligne " + l.poLig : "") + " attribué : ligne verrouillée. Retirez le PO pour la modifier.")
          : kidsPo ? kidsPo + " sous-ligne(s) ont un PO attribué : suppression impossible tant qu'ils ne sont pas retirés." : null,
      extra: isNew ? null : [[l.poId ? "Changer ou retirer le PO" : "Attribuer PO", () => { setForm(null); setPick(l.id); }],
        ...(!lecture && !kidsPo && l.refEff ? [["Retirer l'article, garder le scope", () => retirerArticle(l, fiche, kids), kids.length ? "Confirmer : retirer l'article et ses " + kids.length + " sous-ligne(s)" : null]] : [])],
      title: isNew ? (parent ? "Sous-ligne de " + (parent.refEff || "la ligne") : "Nouvelle ligne · " + fiche.machine) : (l.famEff || "Ligne") + (raw.ref ? " · " + raw.ref : "") + " · " + fiche.machine, vals: raw,
      derive: (n, o, k) => { if (k !== "ref") return n; const a = A(n);
        return a ? { ...n, composantId: a.id, designation: a.designation || "", famille: n.famille || String(a.famille || "").toUpperCase(), fournisseurId: a.fournisseurId || n.fournisseurId } : { ...n, composantId: "" }; },
      fields: [
        { k: "ref", l: "Réf Enogia", req: true, mono: true, suggest: refSugg,
          hint: v => { const a = A(v); if (!String(v.ref || "").trim()) return "Choisissez un article du catalogue (liste des articles actifs).";
            if (!a) return "Hors catalogue : désignation et fournisseur saisis sur la ligne.";
            const k = kidsOf(a).length; return (isActif(a) ? "Article du catalogue." : "Article inactif.") + (!parent && k ? " Sa nomenclature (" + k + ") sera ajoutée en niveau 2." : ""); } },
        { k: "designation", l: "Désignation", ro: v => !!A(v), hint: v => (A(v) ? "Suit l'article." : "") },
        { k: "famille", l: "Scope", type: "select", opts: v => scOpts(v.famille, parent ? "N2" : "N1") },
        { k: "fournisseurId", l: "Fournisseur", type: "select", opts: fourOpts, ro: v => { const a = A(v); return !!(a && a.fournisseurId); }, hint: v => { const a = A(v); if (a && a.fournisseurId) return "Fournisseur de l'article."; const d = fourDefOf(v.famille || (a && a.famille)); return d && !v.fournisseurId ? "Vide : fournisseur par défaut du scope (" + d.nom + ")." : ""; } },
        { k: "qte", l: "Quantité", type: "number", req: true },
        { k: "decalJ", l: "Décalage propre à cette machine (j)", type: "number", hint: v => (parent ? "S'ajoute à la date de commande au plus tard du N1." : "S'ajoute au décalage du scope (" + fmtJ(dScopeOf(v)) + ").") + " Négatif = plus tôt, positif = plus tard." },
        { k: "dateBesoin", l: "Date de besoin", type: "date", hint: v => "Vide : " + (parent ? "commande au plus tard du N1" : "arrivée machine") + " + décalages = " + fd(autoB(v)) + ", suivie automatiquement. Une date saisie est fixe et ignore les décalages." + (parent ? " Composant à envoyer chez le fournisseur du N1 au passage de sa commande : pas de marge en plus." : "") },
        { k: "_calc", l: "Rétro-planning", type: "static", val: v => { const a = A(v), four = (a && S.fournisseurs[a.fournisseurId]) || S.fournisseurs[v.fournisseurId] || fourDefOf(v.famille || (a && a.famille)) || null;
          const s = lineState(v, { dateDebut: fiche.dateDebutEff, marge: fiche.margeEff }, S.params, tIso, { four, poLine: (v.poId && S.po[v.poId]) || null, besoin: v.dateBesoin || autoB(v), ltArticle: a && a.delaiJ, sansMarge: !!parent });
          return "Besoin " + fd(s.besoin) + ", livraison cible " + fd(s.cible) + ", commande au plus tard " + fd(s.auPlusTard) + (s.lt == null ? " (LT inconnu)" : " (LT " + s.ltSrc + " " + s.lt + " j + transport " + (s.ltT || 0) + " j ouvrés)"); } },
        { k: "note", l: "Note", type: "textarea" },
      ],
      deleteLabel: kids.length ? "Supprimer avec ses " + kids.length + " sous-ligne(s)" : "Supprimer",
      onDelete: isNew || (!regulOk && (lecture || kidsPo)) ? null : async () => { for (const k of kids) await api.del("lignes", k.id); if (await del("lignes", raw.id)) setForm(null); }, delOk: regulOk,
      onSave: async v => {
        const a = A(v);
        if (!(a && a.fournisseurId) && !v.fournisseurId && !fourDefOf(v.famille || (a && a.famille))) return a ? "L'article n'a pas de fournisseur : choisissez-en un." : "Choisissez un fournisseur.";
        const d = { ...v, decalJ: num(v.decalJ) == null ? "" : Math.round(num(v.decalJ)), projetId: fiche.id, pj: fiche.machine, ref: a ? a.ref : String(v.ref).trim(), composantId: a ? a.id : "", famille: v.famille || (a ? String(a.famille || "").toUpperCase() : "") };
        delete d._calc;
        if (!(await write("lignes", d.id, d))) { notify("Enregistrement impossible, réessayez dans un instant.", true); return; }
        const nouveau = a && !d.parentId && !Object.values(S.lignes).some(x => x.parentId === d.id);
        const n = nouveau ? await addKids(fiche, d.id, a, num(d.qte) || 1, d.lieuLiv) : 0, go = nouveau ? groupsOf(a).length : 0;
        notify((n ? "Enregistré, " + n + " sous-ligne(s) ajoutée(s)." : "Enregistré.") + (go ? " " + go + " groupe(s) d'options non ajouté(s) : ajoutez le composant voulu avec ＋ Sous-ligne." : "")); setForm(null);
      } });
  };
  // Retirer l'article d'une ligne sans supprimer le scope : la ligne redevient vide (« à attribuer », en alerte) ; quantité, décalage, date de besoin
  // et note sont gardés ; ses sous-lignes (nomenclature de l'article) sont supprimées. Ligne issue d'une option : le choix est effacé de la
  // configuration (avec les choix de ses sous-options), la fiche passe « Options à préciser ».
  const retirerArticle = async (l, fiche, kids) => {
    const raw = S.lignes[l.id]; if (!raw || fiche.verrou || l.poVerrou) return;
    const famille = up(raw.famille || l.famEff), groupe = raw.optKey ? raw.optKey.split(" › ").pop() : "";
    for (const k of kids) await api.del("lignes", k.id);
    const ok = await write("lignes", l.id, { ...raw, ref: "", composantId: "", designation: groupe ? "Option à préciser : " + groupe : "", fournisseurId: "", famille });
    const fr = S.projets[fiche.id];
    if (ok && raw.optKey && fr && fr.config && fr.config.choix) { const ref0 = l.refEff, choix = { ...fr.config.choix };
      delete choix[raw.optKey]; if (!raw.parentId) Object.keys(choix).forEach(k => { if (low(k).startsWith(low(ref0) + " › ")) delete choix[k]; });
      // DEV #13 : l'option retirée reste « à préciser » (facultative comprise), sa ligne vide reste visible
      const retires = uniq([...(fr.config.retires || []), raw.optKey]);
      await write("projets", fiche.id, { ...fr, config: { ...fr.config, choix, retires } }); }
    notify(ok ? "Article retiré : le scope " + (famille || "") + " reste, à compléter." : "Enregistrement impossible, réessayez dans un instant.", !ok); if (ok) setForm(null);
  };
  // Décalage propre à une ligne : modifiable même si la ligne ou la fiche est verrouillée (planification, pas configuration)
  const assignPo = async (lineId, poId) => { const raw = S.lignes[lineId]; if (!raw) return;
    if (await put("lignes", lineId, { ...raw, poId, ...(poId && raw.livreSansPo ? { livreSansPo: false, livreSansPoLe: "" } : {}) })) setPick(null); };
  // Régularisation (propriétaire seulement) : ligne livrée sans n° de PO, ou retour à l'état précédent
  const setRegul = async (lineId, on) => { const raw = S.lignes[lineId]; if (!regulOk || !raw || (on && raw.poId)) return;
    const ok = await write("lignes", lineId, { ...raw, livreSansPo: on, livreSansPoLe: on ? tIso : "" });
    notify(ok ? (on ? "Ligne marquée livrée sans PO." : "Marquage « Livré sans PO » annulé.") : "Enregistrement impossible, réessayez dans un instant.", !ok); if (ok) setPick(null); };
  const unassign = async lineId => { const raw = S.lignes[lineId]; if (!raw) return; const ok = await write("lignes", lineId, { ...raw, poId: "" }); notify(ok ? "Affectation retirée." : "Enregistrement impossible, réessayez dans un instant.", !ok); };

  /* ---- article ---- */
  const openComp = (c, copy) => {
    const isNew = !c, src = c ? S.composants[c.id] : copy;
    const vSuiv = copy && copy._nv ? (() => { const vs = arts.filter(x => low(x.refArt) === low(copy.refArt)).map(x => x.version).filter(x => /^[A-Z]$/.test(x)).sort();
      const m = vs[vs.length - 1]; return !m ? "A" : m === "Z" ? "" : String.fromCharCode(m.charCodeAt(0) + 1); })() : "";
    const raw = c ? { ...src, ref: src.refArt, _cle: src.cle } : { id: newId(), ref: copy && copy._nv ? copy.refArt : "", version: vSuiv, designation: copy ? copy.designation || "" : "", type: copy && isOrc(copy) ? "orc" : "achat", famille: copy ? up(copy.famille) : "", fournisseurId: copy ? copy.fournisseurId || "" : "",
      delaiJ: copy ? copy.delaiJ : "", familleOrc: copy ? copy.familleOrc || "" : "", actif: true, scopes: copy && copy.scopes ? copy.scopes : null, enfants: copy ? kidsOf(copy).map(e => ({ ref: e.ref, qte: e.qte })) : [], note: "" };
    const used = isNew ? 0 : Object.values(S.lignes).filter(l => (l.ref && low(l.ref) === low(raw._cle)) || l.composantId === raw.id).length;
    const nk = kidsOf(raw).length, ORC = v => v.type === "orc", ACH = v => v.type !== "orc";
    setForm({ title: copy ? (copy._nv ? "Nouvelle version de " + copy.refArt : "Copie de " + copy.ref) : isNew ? "Nouvel article" : "Article " + (raw._cle || raw.designation),
      vals: { ...raw, type: isOrc(raw) ? "orc" : "achat", actif: raw.actif === false ? "non" : "oui", scopes: cfgOf({ ...raw, type: "orc" }) },
      fields: [{ k: "ref", l: "Réf Enogia", req: true, mono: true, ro: !isNew, warn: v => (isNew ? optionErr(splitRef(v.ref).ref) : ""),
          hint: isNew ? "E12345, ou E12345-01 pour une option (01 à 99), sans la version. Non modifiable ensuite." : "Non modifiable." },
        { k: "version", l: "Version", mono: true, ro: !isNew, warn: v => (isNew ? versionErr(up(v.version)) : ""), hint: isNew ? "A, B, C… ; vide s'il n'y a pas de version. Non modifiable ensuite : une nouvelle version est un nouvel article." : "Non modifiable : « Nouvelle version » crée l'article suivant." },
        { k: "_cle", l: "Clé (réf + version)", type: "static", val: v => { const s = splitRef(v.ref), k = cleArt(s.ref, up(v.version) || s.version); return k ? <span style={{ fontFamily: T.fontMono, fontWeight: 600 }}>{k}</span> : "—"; } },
        { k: "type", l: "Type d'article", type: "select", opts: [["achat", "Achat"], ["orc", "Machine ORC"]], hint: v => (ORC(v) ? "Machine produite par Enogia : modèle des fiches machine." : "Composant acheté, placé dans un scope.") },
        { k: "familleOrc", l: "Famille ORC", mono: true, show: ORC, suggest: uniq(arts.filter(isOrc).map(a => up(a.familleOrc))).sort(cmpNat),
          hint: "Début de la gamme de l'ordo (180LT pour 180LTV3, 180MT…). À la création d'une fiche, seuls les modèles de la famille de la machine sont proposés." },
        { k: "designation", l: "Désignation", req: true, wide: true },
        { k: "famille", l: "Scope", type: "select", opts: v => scOpts(v.famille), show: ACH, hint: "N1 : suivi projet ; N2 : classement achats des sous-composants." },
        { k: "fournisseurId", l: "Fournisseur", type: "select", opts: fourOpts, show: ACH },
        { k: "delaiJ", l: "LT article (jours)", type: "number", hint: "Vide, 0 ou 1 : LT du fournisseur.", show: ACH },
        { k: "actif", l: "Actif", type: "select", opts: [["oui", "Oui"], ["non", "Non"]], hint: "Non : masqué des listes, conservé dans les fiches existantes." },
        { k: "scopes", l: "Scopes N1 de la machine", type: "scopes", scopes: scopesN1, show: ORC,
          hint: "Créé par défaut : une ligne vide est créée dans chaque nouvelle fiche si la nomenclature n'a aucun composant dans ce scope. Arrivée : jours par rapport à l'arrivée machine (−5 = 5 jours avant)." },
        { k: "_nom", l: "Nomenclature", type: "static", val: () => (nk ? nk + " composant(s)" + (groupsOf(raw).length ? ", dont " + groupsOf(raw).length + " groupe(s) d'options" : "") + (copy ? ", copiée avec l'article" : "") + ". Modifiable dans l'onglet Nomenclatures." : "Aucune. À définir dans l'onglet Nomenclatures.") },
        { k: "note", l: "Note", type: "textarea" }],
      extra: isNew ? null : [["Nouvelle version", v => openComp(null, { ...src, _nv: true, designation: v.designation, type: v.type, familleOrc: v.familleOrc, famille: v.famille, fournisseurId: v.fournisseurId, delaiJ: v.delaiJ, scopes: v.scopes })],
        ["Dupliquer", v => openComp(null, { ...src, designation: v.designation, type: v.type, familleOrc: v.familleOrc, famille: v.famille, fournisseurId: v.fournisseurId, delaiJ: v.delaiJ, scopes: v.scopes })]],
      deleteLabel: used ? "Supprimer (utilisé sur " + used + " ligne(s), préférez Inactif)" : "Supprimer",
      onDelete: isNew ? null : async () => { if (await del("composants", raw.id)) setForm(null); },
      onSave: async v => { const s0 = isNew ? splitRef(v.ref) : { ref: String(v.ref).trim(), version: "" }, ref = s0.ref, version = isNew ? up(String(v.version || "").trim()) || s0.version : up(v.version);
        if (isNew && (optionErr(ref) || versionErr(version))) return optionErr(ref) || versionErr(version);
        const cle = cleArt(ref, version);
        if (arts.some(x => x.id !== v.id && low(x.cle) === low(cle))) return "L'article " + cle + " existe déjà.";
        const orc = v.type === "orc";
        const sc = orc ? Object.fromEntries(scopesN1.map(s => { const x = (v.scopes || {})[s] || {}; return [s, { actif: !!x.actif, decalJ: Math.round(num(x.decalJ) || 0) }]; })) : null;
        const d = { ...v, ref, version, type: orc ? "orc" : "achat", familleOrc: orc ? up(v.familleOrc).replace(/\s+/g, "") : "", famille: orc ? "" : up(v.famille), fournisseurId: orc ? "" : v.fournisseurId || "", delaiJ: orc || num(v.delaiJ) == null ? "" : Math.max(0, num(v.delaiJ)), actif: v.actif !== "non", scopes: sc };
        delete d._nom; delete d.orc; delete d._cle; delete d._nv; delete d.refArt; delete d.cle;
        if (await put("composants", v.id, d)) setForm(null); } });
  };

  /* ---- scopes (Configuration) ---- */
  const setScopes = async (list, niveaux) => { const nv = { ...(S.params.scopeNiveaux || {}), ...(niveaux || {}) }; Object.keys(nv).forEach(k => { if (!list.includes(k) || nv[k] !== "N2") delete nv[k]; });
    const sf = { ...(S.params.scopeFournisseurs || {}) }; Object.keys(sf).forEach(k => { if (!list.includes(k)) delete sf[k]; });
    const ok = await api.setParams({ ...S.params, scopes: list, scopeNiveaux: nv, scopeFournisseurs: sf }); notify(ok ? "Scopes enregistrés." : "Enregistrement impossible, réessayez dans un instant.", !ok); return ok; };
  const setScopeFour = async (scope, fid) => { const sf = { ...(S.params.scopeFournisseurs || {}) }; if (fid) sf[scope] = fid; else delete sf[scope];
    const ok = await api.setParams({ ...S.params, scopeFournisseurs: sf }); notify(ok ? "Fournisseur par défaut enregistré." : "Enregistrement impossible, réessayez dans un instant.", !ok); };
  // Renommer un scope met à jour articles, lignes de fiches, paramètres des machines ORC et décalages figés des fiches
  const openScope = old => setForm({ title: "Renommer le scope " + old, vals: { id: "scope-" + old, nom: old },
    fields: [{ k: "nom", l: "Nouveau nom", req: true, hint: "Mis à jour partout : articles, fiches machine (même verrouillées) et paramètres des machines ORC." }],
    onSave: async v => { const nouv = up(v.nom); if (nouv === old) { setForm(null); return; } if (scopeList.includes(nouv)) return nouv + " existe déjà.";
      let ko = 0, n = 0;
      for (const a of arts) { const d = { ...a }; let ch = false;
        if (up(a.famille) === old) { d.famille = nouv; ch = true; }
        if (a.scopes && a.scopes[old]) { const sc = { ...a.scopes }; sc[nouv] = sc[old]; delete sc[old]; d.scopes = sc; ch = true; }
        if (ch) { n++; if (!(await write("composants", a.id, d))) ko++; } }
      for (const l of Object.values(S.lignes)) if (up(l.famille) === old) { n++; if (!(await write("lignes", l.id, { ...l, famille: nouv }))) ko++; }
      for (const f of Object.values(S.projets)) if (f.scopesDecal && Object.prototype.hasOwnProperty.call(f.scopesDecal, old)) {
        const sc = { ...f.scopesDecal }; sc[nouv] = sc[old]; delete sc[old]; n++; if (!(await write("projets", f.id, { ...f, scopesDecal: sc }))) ko++; }
      const nv = { ...(S.params.scopeNiveaux || {}) }; if (nv[old]) { nv[nouv] = nv[old]; delete nv[old]; }
      const sf = { ...(S.params.scopeFournisseurs || {}) }; if (sf[old]) { sf[nouv] = sf[old]; delete sf[old]; }
      const ok = await api.setParams({ ...S.params, scopes: scopeList.map(s => (s === old ? nouv : s)), scopeNiveaux: nv, scopeFournisseurs: sf });
      notify(ko || !ok ? "Renommage incomplet : relancez-le." : "Scope renommé (" + n + " élément(s) mis à jour).", !!(ko || !ok)); setForm(null); } });

  /* ---- fournisseur ---- */
  const openFour = f => {
    const isNew = !f, raw = isNew ? { id: newId(), nom: "", nomOdoo: "", ltJ: "", ltTransportJ: "", note: "" } : { nomOdoo: "", ...S.fournisseurs[f.id] };
    const nomsPo = uniq(poList.map(p => String(p.fournisseur || "").trim())).filter(n => !fourByNom[normH(n)] || fourByNom[normH(n)].id === raw.id).sort(cmpNat);
    const used = allLines.filter(l => l.four && l.four.id === raw.id).length;
    setForm({ title: isNew ? "Nouveau fournisseur" : raw.nom, vals: raw,
      fields: [{ k: "nom", l: "Nom", req: true, wide: true },
        { k: "nomOdoo", l: "Nom dans Odoo", wide: true, suggest: nomsPo, hint: v => { const n = poList.filter(p => p.fournisseur && [v.nom, v.nomOdoo].some(x => normH(x) && normH(x) === normH(p.fournisseur))).length;
          return "À remplir si le nom des PO diffère du nom ci-dessus. Liste : noms de PO pas encore reliés. " + n + " ligne(s) de PO reliée(s)."; } },
        { k: "ltJ", l: "LT fournisseur (jours)", type: "number", hint: "Remplacé par le LT de l'article s'il est défini." }, { k: "ltTransportJ", l: "LT transport (jours ouvrés)", type: "number", hint: "Transport géré par Enogia, en jours ouvrés : ajouté à la date de livraison des PO (date chez le fournisseur) et retiré pour la commande au plus tard. Suivi dans l'onglet Transport ; une ligne peut y être marquée « non gérée »." },
        { k: "note", l: "Note", type: "textarea" }],
      deleteLabel: used ? "Supprimer (utilisé sur " + used + " ligne(s))" : "Supprimer",
      onDelete: isNew ? null : async () => { if (await del("fournisseurs", raw.id)) setForm(null); },
      onSave: async v => { const nom = String(v.nom).trim();
        if (Object.values(S.fournisseurs).some(x => x.id !== v.id && low(x.nom) === low(nom))) return "Un fournisseur porte déjà ce nom.";
        const nomOdoo = String(v.nomOdoo || "").trim(), autre = nomOdoo && Object.values(S.fournisseurs).find(x => x.id !== v.id && [x.nom, x.nomOdoo].some(y => normH(y) === normH(nomOdoo)));
        if (autre) return "Ce nom Odoo est déjà relié à « " + autre.nom + " ».";
        if (await put("fournisseurs", v.id, { ...v, nom, nomOdoo, ltJ: num(v.ltJ) == null ? "" : Math.max(0, num(v.ltJ)), ltTransportJ: num(v.ltTransportJ) == null ? "" : Math.max(0, num(v.ltTransportJ)) })) setForm(null); } });
  };

  /* ---- ligne de PO ---- */
  const openPo = p => {
    const isNew = !p, raw = isNew ? { id: "", numero: qPo.trim(), ligne: "", ref: "", designation: "", qte: "", dateCommande: tIso, dateLivraison: "", statut: "envoyee", projet: "", fournisseur: "" } : { fournisseur: "", ...S.po[p.id] };
    const used = isNew ? 0 : (poUsage[raw.id] || 0), fromOdoo = raw.source === "odoo";
    setForm({ title: isNew ? "Nouvelle ligne de PO" : "PO " + raw.numero + " · ligne " + raw.ligne, vals: raw, lecture: fromOdoo,
      note: fromOdoo ? (raw.annule ? "Annulée dans Odoo. " : "") + "Importée d'Odoo le " + fdt(raw.majOdoo) + ". Modifiable uniquement dans Odoo." + (used ? " Affectée à " + used + " ligne(s)." : "") : null,
      fields: [{ k: "numero", l: "N° PO", req: true, mono: true, ro: !isNew }, { k: "ligne", l: "N° ligne", req: true, mono: true, ro: !isNew, hint: isNew ? "N° de PO et de ligne ne se modifient plus ensuite." : undefined },
        { k: "ref", l: "Référence", mono: true, suggest: refSugg }, { k: "designation", l: "Désignation" }, { k: "qte", l: "Quantité", type: "number" },
        { k: "statut", l: "Statut PO", type: "select", opts: STATUTS }, { k: "dateCommande", l: "Date de commande", type: "date" }, { k: "dateLivraison", l: "Date de livraison", type: "date" },
        { k: "projet", l: "N° projet(s)", suggest: fiches.flatMap(x => [x.projet, x.machine]), hint: "Plusieurs projets séparés par une virgule : PJ0472, PJ0461." },
        { k: "fournisseur", l: "Fournisseur", suggest: Object.values(S.fournisseurs).map(f => f.nom).sort(cmpNat), hint: v => { const fo = fourOfPo(v);
          return fromOdoo ? (fo.src === "po" ? (fo.relie ? "Relié à « " + fo.nom + " »." : "Pas relié : ajoutez ce nom Odoo à un fournisseur.") : "Pas de fournisseur dans Odoo pour cette ligne.")
            : fo.src === "po" ? (fo.relie ? "Fournisseur de la page." : "Inconnu : choisissez un nom de la liste.") : fo.src === "article" ? "Vide : celui de l'article (" + fo.nom + ")." : ""; } },
        ...(fromOdoo ? [{ k: "qteRecue", l: "Quantité reçue", type: "number" }] : [])],
      deleteLabel: (used ? "Supprimer (affectée à " + used + " ligne(s))" : "Supprimer") + (fromOdoo ? " · ne reviendra plus d'Odoo" : ""), delOk: fromOdoo && regulOk,
      onDelete: isNew || (fromOdoo && !regulOk) ? null : async () => { for (const l of Object.values(S.lignes).filter(l => l.poId === raw.id)) await write("lignes", l.id, { ...l, poId: "" });
        if (fromOdoo && !(await api.setParams({ ...S.params, poIgnores: { ...(S.params.poIgnores || {}), [raw.id]: { at: new Date().toISOString(), numero: raw.numero, ligne: raw.ligne } } }))) return; // v413 : la synchronisation ne la remet plus
        if (await del("po", raw.id)) setForm(null); },
      onSave: async v => { const numero = String(v.numero).trim(), ligne = String(v.ligne).trim(), id = isNew ? poKey(numero, ligne) : v.id;
        if (isNew && S.po[id]) return "La ligne " + ligne + " du PO " + numero + " existe déjà.";
        const projets = projetsOfPo({ projet: v.projet });   // DEV #13 : même format que les PO venues d'Odoo
        if (await put("po", id, { ...v, numero, ligne, fournisseur: String(v.fournisseur || "").trim(), projets, projet: projets.join(", ") })) setForm(null); } });
  };

  /* ---- nomenclatures du catalogue ---- */
  const setKids = async (a, list, quiet) => { const d = { ...S.composants[a.id], enfants: list.map(e => (e.option ? { ref: e.ref, qte: e.qte, option: up(e.option) } : { ref: e.ref, qte: e.qte })) }; return quiet ? write("composants", a.id, d) : put("composants", a.id, d); };
  const openNomNew = () => setForm({ title: "Nouvelle nomenclature", vals: { cible: "" },
    fields: [{ k: "cible", l: "Article composé", req: true, mono: true, suggest: actifs.filter(a => !kidsOf(a).length).map(a => [a.ref, a.designation || ""]), hint: "Machine ORC ou article. Ses composants se saisissent ensuite." }],
    onSave: async v => { const a = artByRef[low(v.cible)]; if (!a) return "Article introuvable : créez-le d'abord dans l'onglet Articles.";
      setNomSel(a.id); setNomErr(""); setForm(null); } });
  const openNomDup = a => setForm({ title: "Dupliquer la nomenclature de " + a.ref, vals: { cible: "" },
    fields: [{ k: "cible", l: "Vers l'article", req: true, mono: true, suggest: actifs.filter(x => x.id !== a.id).map(x => [x.ref, x.designation || ""]),
      warn: v => { const c = artByRef[low(v.cible)]; return c && kidsOf(c).length ? "Sa nomenclature actuelle (" + kidsOf(c).length + ") sera remplacée." : ""; } }],
    onSave: async v => { const c = artByRef[low(v.cible)]; if (!c) return "Article introuvable."; if (c.id === a.id) return "Choisissez un autre article.";
      if (await setKids(c, kidsOf(a).filter(k => low(k.ref) !== low(c.ref)))) { setNomSel(c.id); setForm(null); } } });

  /* ---- imports ---- */
  const analyzeArticles = rows => {
    const err = [], seen = {}, newFours = {}, fourByName = {}, famInc = new Set();
    Object.values(S.fournisseurs).forEach(f => { fourByName[low(f.nom)] = f; });
    rows.forEach(r => {
      if (!r.ref) { err.push("Ligne " + r._ligne + " : référence vide, ignorée."); return; }
      // DEV #14 : version dans sa colonne, sinon lue à la fin de la réf (E12345-01-A) ; clé = réf + version
      const sp = r.version ? { ref: String(r.ref).trim(), version: up(r.version) } : splitRef(r.ref), ref = cleArt(sp.ref, sp.version);
      if (versionErr(sp.version) || optionErr(sp.ref)) { err.push("Ligne " + r._ligne + " : " + (versionErr(sp.version) || optionErr(sp.ref)) + " Ligne ignorée."); return; }
      const ty = normH(r.type), typ = !ty ? null : ["orc", "machineorc", "machine"].includes(ty) ? "orc" : ["achat", "achats", "buy"].includes(ty) ? "achat" : undefined;
      if (typ === undefined) err.push("Ligne " + r._ligne + " : TYPE « " + r.type + " » illisible (Achat ou ORC), ignoré.");
      const key = low(ref), lt = r.lt == null ? null : parseNum(r.lt), orc = r.orc == null ? null : parseBool(r.orc), act = r.actif == null ? null : parseBool(r.actif);
      if (seen[key]) err.push("Ligne " + r._ligne + " : " + ref + " déjà présente plus haut, cette ligne complète la précédente.");
      if (lt === undefined) err.push("Ligne " + r._ligne + " : LT « " + r.lt + " » illisible, ignoré.");
      if (orc === undefined) err.push("Ligne " + r._ligne + " : ORC « " + r.orc + " » illisible (T/F, oui/non), ignoré.");
      if (act === undefined) err.push("Ligne " + r._ligne + " : ACTIF « " + r.actif + " » illisible (T/F, oui/non), ignoré.");
      let fid = "";
      if (r.fournisseur) { const f = fourByName[low(r.fournisseur)]; if (f) fid = f.id; else { const k = low(r.fournisseur); newFours[k] = newFours[k] || { id: newId(), nom: r.fournisseur.trim() }; fid = newFours[k].id; } }
      const d = seen[key] ? seen[key] : artByRef[key] ? { ...artByRef[key] } : { id: newId(), ref: sp.ref, version: sp.version, designation: "", type: "achat", famille: "", fournisseurId: "", delaiJ: "", actif: true, enfants: [], note: "" };
      if (r.designation) d.designation = r.designation;
      if (r.famille) { d.famille = up(r.famille); if (!scopeList.includes(d.famille)) famInc.add(d.famille); }
      if (fid) d.fournisseurId = fid;
      if (lt != null && lt !== undefined) d.delaiJ = Math.max(0, Math.round(lt));
      if (typ) d.type = typ; else if (orc === true || orc === false) d.type = orc ? "orc" : "achat";
      if (r.familleOrc) d.familleOrc = up(r.familleOrc).replace(/\s+/g, "");
      if (d.type === "orc") { d.famille = ""; d.fournisseurId = ""; d.delaiJ = ""; } else if (d.familleOrc) d.familleOrc = "";
      delete d.orc;
      if (act === true || act === false) d.actif = act;
      seen[key] = d;
    });
    const F = ["designation", "type", "famille", "fournisseurId", "delaiJ", "actif", "familleOrc"];
    const all = Object.entries(seen), nouveaux = all.filter(([k]) => !artByRef[k]).map(e => e[1]);
    const modifs = all.filter(([k, d]) => artByRef[k] && F.some(f => String(artByRef[k][f] == null ? "" : artByRef[k][f]) !== String(d[f] == null ? "" : d[f]))).map(e => e[1]);
    const nf = Object.values(newFours), ops = [...nouveaux, ...modifs];
    if (famInc.size) err.push("Scope(s) absent(s) de la Configuration, acceptés : " + [...famInc].join(", ") + ". Ajoutez-les dans l'onglet Configuration.");
    return { err, n: ops.length + nf.length,
      lignes: [all.length + " article(s) lu(s) : " + nouveaux.length + " nouveau(x), " + modifs.length + " mis à jour, " + (all.length - nouveaux.length - modifs.length) + " inchangé(s).",
        nf.length ? nf.length + " fournisseur(s) créé(s), LT à renseigner : " + nf.map(f => f.nom).join(", ") + "." : "", "Cellule vide = valeur actuelle conservée."],
      apply: async prog => { let i = 0, ko = 0; const tot = nf.length + ops.length;
        for (const f of nf) { if (!(await write("fournisseurs", f.id, { nom: f.nom, ltJ: "", ltTransportJ: "", note: "" }))) ko++; prog(++i + " / " + tot); }
        for (const d of ops) { if (!(await write("composants", d.id, d))) ko++; prog(++i + " / " + tot); }
        notify(ko ? ko + " écriture(s) en échec sur " + tot + ". Relancez l'import." : "Import terminé : " + ops.length + " article(s), " + nf.length + " fournisseur(s).", !!ko); return !ko; } };
  };
  const analyzeNomenclatures = rows => {
    const err = [], groups = {};
    rows.forEach(r => {
      const L = "Ligne " + r._ligne + " : ";
      if (!r.compose || !r.composant) { err.push(L + "composé ou composant vide, ignorée."); return; }
      const pa = artByRef[low(r.compose)], ka = artByRef[low(r.composant)];
      if (!pa) { err.push(L + "composé " + r.compose + " absent des articles, ignorée."); return; }
      if (!ka) { err.push(L + "composant " + r.composant + " absent des articles, ignorée."); return; }
      if (pa.id === ka.id) { err.push(L + r.compose + " ne peut pas se contenir lui-même."); return; }
      const q = r.qte == null || r.qte === "" ? 1 : parseNum(r.qte);
      if (q === undefined || q == null || q <= 0) { err.push(L + "quantité « " + r.qte + " » illisible, ignorée."); return; }
      const opt = up(r.option), g = groups[pa.id] = groups[pa.id] || { art: pa, items: {} }, prev = g.items[low(ka.ref)];
      if (prev && prev.option !== opt) { err.push(L + ka.ref + " apparaît deux fois dans " + pa.ref + " avec des options différentes, ligne ignorée."); return; }
      if (prev) err.push(L + ka.ref + " en double dans " + pa.ref + ", quantités additionnées.");
      g.items[low(ka.ref)] = { ref: ka.ref, qte: (prev ? prev.qte : 0) + q, option: opt };
    });
    const G = Object.values(groups), nNew = G.filter(g => !kidsOf(g.art).length).length, nl = G.reduce((s, g) => s + Object.keys(g.items).length, 0);
    const nOpt = G.reduce((s, g) => s + new Set(Object.values(g.items).map(i => i.option).filter(Boolean)).size, 0);
    return { err, n: G.length,
      lignes: [G.length + " nomenclature(s), " + nl + " ligne(s) : " + nNew + " nouvelle(s), " + (G.length - nNew) + " remplacée(s) en entier.", nOpt ? nOpt + " groupe(s) d'options." : "", "Les fiches machine existantes ne changent pas."],
      apply: async prog => { let i = 0, ko = 0;
        for (const g of G) { if (!(await setKids(g.art, Object.values(g.items), true))) ko++; prog(++i + " / " + G.length); }
        notify(ko ? ko + " nomenclature(s) en échec. Relancez l'import." : "Import terminé : " + G.length + " nomenclature(s).", !!ko); return !ko; } };
  };
  const IMPORTS = {
    articles: { title: "Importer des articles", cols: COLS_ART, fichier: "trame-articles.csv", analyze: analyzeArticles,
      exemple: [["E12345-01", "A", "Exemple de désignation", "Achat", "SKID", "Fournisseur exemple", "60", "", "T", ""], ["ORC-EXEMPLE", "", "Machine ORC exemple", "ORC", "", "", "", "", "T", "180LT"]],
      intro: "Crée les articles nouveaux et met à jour les existants (même REF et même VERSION). REF : E12345, ou E12345-01 pour une option. VERSION : A, B… ou vide ; une REF écrite E12345-01-A est aussi comprise. TYPE : Achat ou ORC. Fournisseur reconnu par son nom, créé s'il n'existe pas. ACTIF : T/F ou oui/non (ancienne colonne ORC encore acceptée). FAMILLE ORC : pour les machines ORC (180LT, 180MT…), début de la gamme de l'ordo." },
    nomenclatures: { title: "Importer des nomenclatures", cols: COLS_NOM, fichier: "trame-nomenclatures.csv", analyze: analyzeNomenclatures,
      exemple: [["ORC-EXEMPLE", "SKID-EXEMPLE", "1", ""], ["ORC-EXEMPLE", "POMPE-A", "1", "POMPE CYCLE"], ["ORC-EXEMPLE", "POMPE-B", "1", "POMPE CYCLE"]],
      intro: "Une ligne par composant. OPTION (facultative) : même nom de groupe = alternatives, un seul composant retenu à la configuration de la machine ; vide = composant standard. Chaque composé présent dans le fichier voit sa nomenclature remplacée en entier. Composés et composants doivent exister dans les articles." },
  };

  /* ---- transport (DEV #13) : composants dont Enogia organise le transport (fournisseur avec un LT transport) ---- */
  // Par ligne de fiche : pick-up possible = date de livraison de la PO (chez le fournisseur) ; arrivée au plus tôt = pick-up + LT transport (jours ouvrés) ;
  // livraison attendue = date de besoin de la ligne (fiche) ; pick-up au plus tard = livraison attendue − LT transport (jours ouvrés).
  // Statut suivi à la main (transportStatut) ; sans statut : « Livré » si la PO est reçue (ou ligne livrée sans PO), sinon « à planifier ».
  const transports = useMemo(() => allLines.filter(l => l.fiche && l.four && (num(l.four.ltTransportJ) || 0) > 0).map(l => {
    const lt = num(l.four.ltTransportJ), p = l.poLine, dispo = p ? isoOf(p.dateLivraison) : "", auPlusTot = dispo ? addWorkDays(dispo, lt) : "";
    const attendue = l.st.besoin || "", puMax = attendue ? addWorkDays(attendue, -lt) : "", cible = l.st.cible || attendue;
    const saisi = TR_LABEL[l.transportStatut] ? l.transportStatut : "", recu = l.st.k === "done", statut = saisi || (recu ? "livre" : "aplanifier");
    const prevue = statut !== "aplanifier" ? (isoOf(l.transportDate) || auPlusTot) : auPlusTot, ecart = prevue && attendue ? daysBetween(attendue, prevue) : null;
    const pu = dispo ? daysBetween(tIso, dispo) : null, puM = puMax ? daysBetween(tIso, puMax) : null;
    let k = "todo", info = TR_LABEL[statut];
    if (statut === "livre") { k = "done"; info = saisi ? "Livré" : "Livré (PO reçue)"; }
    else if (ecart != null && ecart > 0) { k = "late"; info = "Arrivée après la date attendue (+" + ecart + " j)"; }
    else if (statut === "aplanifier" && !dispo) { k = puM != null && puM < 0 ? "late" : "todo"; info = puM != null && puM < 0 ? "Sans PO, pick-up au plus tard dépassé" : "PO pas encore passée"; }
    else if (statut === "aplanifier" && (pu <= 7 || (puM != null && puM <= 7))) { k = "soon"; info = pu <= 0 ? "Pick-up possible, à organiser" : "Pick-up possible sous " + pu + " j"; }
    else if (statut === "planifie" && prevue > cible) { k = "soon"; info = "Planifié, dans la marge"; }
    else if (statut === "planifie") k = "ok";
    return { id: l.id, l, lt, dispo, auPlusTot, attendue, puMax, cible, statut, saisi, prevue, ecart, k, info, gere: !l.transportNonGere, machine: l.fiche.machine, projet: l.fiche.projet };
  }), [allLines, tIso]);
  const saveTransport = async (id, patch) => { const raw = S.lignes[id]; if (!raw) return false; return put("lignes", id, { ...raw, ...patch }); };
  const setTrStatut = (t, v) => saveTransport(t.id, { transportStatut: v, transportDate: v === "aplanifier" ? "" : (isoOf(S.lignes[t.id] && S.lignes[t.id].transportDate) || (v === "livre" ? tIso : t.auPlusTot || "")) });
  const openTransport = t => { const raw = S.lignes[t.id]; if (!raw) return; const l = t.l;
    setForm({ title: "Transport · " + (l.refEff || l.famEff || "ligne") + " · " + t.machine, lecture: !canEdit,
      note: l.four.nom + (l.poNum ? ", PO " + l.poNum + (l.poLig ? " ligne " + l.poLig : "") : ", pas encore de PO") + ". Statut suivi à la main ; il ne change pas le statut de la PO.",
      vals: { transportStatut: t.statut, transportDate: t.statut === "aplanifier" ? "" : t.prevue, transportNote: raw.transportNote || "", gere: t.gere ? "oui" : "non" },
      derive: (n, o, k) => (k === "transportStatut" && n.transportStatut !== "aplanifier" && !n.transportDate ? { ...n, transportDate: n.transportStatut === "livre" ? tIso : t.auPlusTot || "" } : n),
      fields: [
        { k: "_dates", l: "Dates", type: "static", wide: true, val: () => (t.dispo ? "Pick-up possible " + fd(t.dispo) + ", arrivée au plus tôt " + fd(t.auPlusTot) : "Pas de date de PO") + " (LT transport " + t.lt + " j ouvrés). Pick-up au plus tard " + fd(t.puMax) + " pour la livraison attendue du " + fd(t.attendue) + "." },
        { k: "transportStatut", l: "Statut transport", type: "select", opts: TR_ST },
        { k: "transportDate", l: "Date de livraison", type: "date", show: v => v.transportStatut !== "aplanifier", hint: v => (v.transportStatut === "livre" ? "Date de livraison chez Enogia." : "Date prévue avec le transporteur.") },
        { k: "gere", l: "Transport de ce composant", type: "select", opts: [["oui", "Géré par Enogia"], ["non", "Non géré par Enogia"]], hint: "Non géré : pour cette ligne de cette fiche seulement. Le LT transport ne s'y applique plus ; le fournisseur et les autres fiches ne changent pas." },
        { k: "transportNote", l: "Note (transporteur, n° de suivi)", type: "textarea" },
      ],
      onSave: async v => { if (v.transportStatut !== "aplanifier" && !v.transportDate) return "Saisissez la date de livraison.";
        if (await saveTransport(t.id, { transportStatut: v.transportStatut, transportDate: v.transportStatut === "aplanifier" ? "" : v.transportDate, transportNote: v.transportNote || "", transportNonGere: v.gere === "non" })) setForm(null); } });
  };

  /* ---- affichage ---- */
  const visibleTabs = TABS.filter(t => t[0] !== "reglages" || owner || canEdit); // v297 : Réglages ouverts à ceux qui modifient la page (responsable achats)
  const nDiff = fiches.filter(f => f.ecartOrdo).length;
  const fichesF = fiches.filter(f => (!seulDiff || f.ecartOrdo) && (!low(qFiche) || [f.machine, f.projet, f.modeleEff].some(s => low(s).includes(low(qFiche)))));
  const cur = (ficheSel && ficheById[ficheSel]) || fichesF[0] || null;
  const addBtn = !canEdit ? null : tab === "projets" ? ["＋ Fiche machine", () => openFiche(null)] : tab === "po" ? ["＋ Ligne de PO", () => openPo(null)]
    : tab === "fournisseurs" ? ["＋ Fournisseur", () => openFour(null)] : tab === "articles" ? ["＋ Article", () => openComp(null)] : tab === "nomenclatures" ? ["＋ Nomenclature", openNomNew] : null;
  const dateCell = (s, color) => <td style={{ ...td(), whiteSpace: "nowrap", color: color || T.ink900 }}>{fd(s)}</td>;
  const toolbar = { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 8 };

  // Sous-lignes N2 repliables, vues Tableau et Gantt : réglage global (n2Vis, enregistré), puis chaque N1 (n2Ouv, non enregistré)
  const n2Of = all => { const kids = {}; all.forEach(l => { if (l.niv === 2) (kids[l.parentId] = kids[l.parentId] || []).push(l); });
    const ouvert = id => (n2Ouv[id] == null ? n2Vis : n2Ouv[id]), list = all.filter(l => l.niv !== 2 || ouvert(l.parentId)), nN2 = all.length - all.filter(l => l.niv === 1).length;
    const tout = v => { setN2Vis(v); setN2Ouv({}); };
    const barre = nN2 > 0 ? <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", fontSize: FZF.sm, color: T.ink700, marginBottom: 6 }}>
      <span>Sous-lignes N2 ({nN2}) :</span>
      <button type="button" aria-pressed={n2Vis && !Object.values(n2Ouv).includes(false)} style={sbtn()} onClick={() => tout(true)}>Tout déplier</button>
      <button type="button" aria-pressed={!n2Vis && !Object.values(n2Ouv).includes(true)} style={sbtn()} onClick={() => tout(false)}>Tout replier</button>
      <span style={{ fontSize: FZF.xs, color: T.ink500 }}>Ou la flèche devant chaque article N1.</span></div> : null;
    const fleche = (l, k, ouv) => (k.length ? <button type="button" aria-expanded={ouv} aria-label={(ouv ? "Masquer" : "Afficher") + " les " + k.length + " sous-ligne(s) de " + (l.refEff || l.famEff || "cette ligne")}
      onClick={e => { e.stopPropagation(); setN2Ouv(o => ({ ...o, [l.id]: !ouv })); }} style={{ width: 24, height: 24, flex: "0 0 24px", marginRight: 4, padding: 0, border: "none", borderRadius: 4, background: "transparent", color: T.ink700, cursor: "pointer", fontFamily: T.font, fontSize: FZF.sm, verticalAlign: "middle" }}>{ouv ? "▾" : "▸"}</button>
      : <span style={{ display: "inline-block", width: 28, flex: "0 0 28px" }} />);
    return { kids, ouvert, list, barre, fleche }; };

  const renderTableau = (fiche, all) => { const { kids, ouvert, list, barre, fleche } = n2Of(all);
    return (<div>
    {barre}
    <div style={{ overflowX: "auto" }}>
    <table style={{ width: "100%", borderCollapse: "collapse", fontVariantNumeric: "tabular-nums" }}>
      <thead><tr>
        <th style={th()}>Réf. et désignation</th><th style={th()}>Fournisseur</th><th style={th()}>Scope</th><th style={th(true)}>Qté</th>
        <th style={th()}>Besoin</th><th style={th(true)} title="Délai fournisseur + délai de transport">Délai</th><th style={th()}>Cde au plus tard</th>
        <th style={th()}>PO</th><th style={th()}>Statut</th>
        <th style={th()}><span style={SR}>Actions</span></th>
      </tr></thead>
      <tbody>
        {list.map(l => { const s = l.st, n2 = l.niv === 2, k = !n2 ? kids[l.id] || [] : [], ouv = ouvert(l.id), kBad = !ouv ? k.filter(x => x.st.k === "late" || x.st.k === "nc").length : 0; return (
          <tr key={l.id} className={livreFx.rows.has(l.id) ? "ach-fx-row" : undefined} onClick={canEdit ? () => openLine(l, fiche, l.parent) : undefined} style={{ "--ach-fl": T.emerald100, cursor: canEdit ? "pointer" : "default", height: 36, background: n2 ? T.surface : "transparent" }}>
            <td style={{ ...td(), fontFamily: T.fontMono, fontWeight: n2 ? 500 : 600, whiteSpace: "nowrap", paddingLeft: n2 ? 40 : 6, ...(s.k === "late" || s.k === "nc" ? { boxShadow: "inset 3px 0 0 " + T.red600 } : null) }}>
              {!n2 && fleche(l, k, ouv)}
              {l.refEff || <span style={{ fontFamily: T.font, fontWeight: 600, color: T.red600 }}>À attribuer</span>}
              {!n2 && !ouv && k.length > 0 && <span style={{ marginLeft: 6, fontFamily: T.font, fontSize: FZF.xs, fontWeight: 600, color: kBad ? T.red600 : T.ink500 }}>{k.length} N2{kBad ? ", " + kBad + " en retard" : ""}</span>}
              <span style={{ display: "block", fontFamily: T.font, fontWeight: 400, fontSize: FZF.sm, color: T.ink500, whiteSpace: "normal", maxWidth: 220 }}>{l.desEff || "—"}</span></td>
            <td style={{ ...td(), color: l.four ? T.ink700 : T.red600, minWidth: 90, maxWidth: 150, lineHeight: 1.25, overflowWrap: "anywhere" }}>{l.four ? <>{l.four.nom}{l.fourScope && <span style={{ display: "block", fontSize: FZF.xs, color: T.ink500 }}>défaut du scope</span>}</> : "—"}</td>
            <td style={{ ...td(), color: T.ink700 }}>{scN(l.famEff) || "—"}</td>
            <td style={{ ...td(), textAlign: "right" }}>{l.qte === "" || l.qte == null ? "—" : l.qte}</td>
            <td style={{ ...td(), whiteSpace: "nowrap" }} title={l.dateBesoin ? "Date de besoin fixée : décalages ignorés." : undefined}>{fd(s.besoin)}{l.dateBesoin && <span style={{ marginLeft: 6, fontSize: FZF.xs, color: T.ink500 }}>fixée</span>}
              <span style={{ display: "block", fontSize: FZF.xs, color: T.ink500 }}>cible {fd(s.cible)}{!n2 && (l.decScope || l.decLigne) ? " · décalage " + fmtJ((l.decScope || 0) + (l.decLigne || 0)) : n2 && l.decLigne ? " · décalage " + fmtJ(l.decLigne) : ""}</span></td>
            <td style={{ ...td(), textAlign: "right", color: T.ink700, whiteSpace: "nowrap" }} title={[s.lt == null ? "" : "Fournisseur " + s.lt + " j (" + s.ltSrc + ")", l.transportNonGere ? "transport non géré par Enogia" : s.ltT == null ? "" : "transport " + s.ltT + " j ouvrés"].filter(Boolean).join(", ") || undefined}>
              {s.lt == null ? "—" : s.lt}{l.transportNonGere ? "" : s.ltT ? " + " + s.ltT : ""} j</td>
            <td style={{ ...td(), whiteSpace: "nowrap", color: s.statut === "apasser" ? (s.k === "late" ? T.red600 : s.k === "soon" ? T.amber600 : T.ink900) : T.ink500 }}>
              {s.statut === "apasser" ? <>{fd(s.auPlusTard)}{s.auPlusTard && s.auPlusTard < tIso && <span style={{ display: "block", fontSize: FZF.xs }}>{pl(daysBetween(s.auPlusTard, tIso), "j")} de retard</span>}</> : "✓ commandée"}</td>
            <td style={{ ...td(), fontFamily: T.fontMono, color: l.poAnnule ? T.red600 : T.ink700, whiteSpace: "nowrap" }}>{l.poNum || (l.regul ? <span style={{ fontFamily: T.font, fontSize: FZF.xs, fontWeight: 600 }}>Sans PO</span> : "—")}{l.poNum && l.poLig ? <span style={{ color: T.ink500 }}> / {l.poLig}</span> : null}{l.poAnnule && <span style={{ fontFamily: T.font, fontSize: FZF.xs, fontWeight: 600, marginLeft: 6 }}>annulé</span>}</td>
            <td style={{ ...td() }}><span style={{ whiteSpace: "nowrap" }}><Pill k={s.k} l={s.l} /></span>
              <span style={{ display: "block", fontSize: FZF.xs, color: T.ink500, whiteSpace: "nowrap" }}>{s.prevue ? (s.statut === "livre" || s.k === "done" ? "livrée le " : "prévue le ") + fd(s.prevue) : ""}<Ecart l={l} /></span></td>
            <td style={{ ...td(), whiteSpace: "nowrap" }} onClick={e => e.stopPropagation()}>
              {canEdit && <AchMore label={"Actions sur " + (l.refEff || l.famEff || "cette ligne")} items={[{ label: l.poId ? "Changer la PO" : "Affecter une PO", onClick: () => setPick(l.id) },
                !n2 && !fiche.verrou && !l.poVerrou && { label: "＋ Sous-ligne", onClick: () => openLine(null, fiche, l) }]} />}
            </td>
          </tr>); })}
        {!list.length && <tr><td colSpan={10} style={empty()}>Nomenclature vide. Ajoutez les lignes de niveau 1 avec « ＋ Ligne ».</td></tr>}
      </tbody>
    </table>
  </div></div>); };

  // Vue cartes : niveau 1 seulement ; carte rouge si la configuration est incomplète
  const PH_F = { suivre: l => l.st.k !== "done", late: l => l.st.k === "late", all: () => true };
  const renderCartes = (fiche, list) => { const n0 = list.filter(l => l.niv === 1), n1 = phone ? n0.filter(PH_F[phF] || PH_F.all) : n0;
    const phBar = phone && n0.length ? <div role="group" aria-label="Lignes affichées" style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
      {[["suivre", "À suivre"], ["late", "En retard"], ["all", "Toutes"]].map(([k, lb]) => <button key={k} type="button" aria-pressed={phF === k} onClick={() => setPhF(k)} style={{ ...segBtn(phF === k), border: "1px solid " + T.line, borderRadius: 999, minHeight: 32 }}>{lb} · {n0.filter(PH_F[k]).length}</button>)}</div> : null;
    if (n0.length && !n1.length) return <>{phBar}<div style={{ color: T.ink500, fontSize: FZF.sm, padding: 18, textAlign: "center" }}>{phF === "late" ? "Aucune ligne en retard" : "Tout est livré"}</div></>;
    if (!n1.length) return <div style={{ color: T.ink500, fontSize: FZF.sm, padding: 18, textAlign: "center" }}>Nomenclature vide. Ajoutez les lignes de niveau 1 avec « ＋ Ligne ».</div>;
    return (<>{phBar}<div style={{ display: "grid", gridTemplateColumns: phone ? "minmax(0,1fr)" : "repeat(auto-fill,minmax(210px,1fr))", gap: phone ? 8 : 10 }}>
      {n1.map(l => { const s = l.st, bad = l.manque.length > 0, Tag = canEdit ? "button" : "div";
        return (<Tag key={l.id} {...(canEdit ? { type: "button", onClick: () => openLine(l, fiche, null) } : {})}
          aria-label={canEdit ? "Modifier " + (l.famEff || "la ligne") + (l.desEff ? ", " + l.desEff : "") : undefined}
          style={{ textAlign: "left", display: "flex", flexDirection: "column", gap: phone ? 4 : 6, padding: phone ? "10px 12px" : "12px 14px", borderRadius: 14, minHeight: phone ? 0 : 128, boxSizing: "border-box",
            border: "none", boxShadow: bad ? "inset 0 0 0 1.5px " + T.red600 : T.shadowCard, background: bad ? T.red100 : T.card, cursor: canEdit ? "pointer" : "default", fontFamily: T.font, color: T.ink900 }}>
          <span style={{ fontFamily: T.fontDisplay, fontSize: FZF.md, fontWeight: 600, lineHeight: 1.2 }}>{l.famEff || "Sans scope"}</span>
          <span style={{ fontSize: FZF.xs, color: bad ? T.ink700 : T.ink500, lineHeight: 1.35 }}>{l.desEff || (l.refEff ? l.refEff : "Référence non attribuée")}</span>
          <span style={{ flex: 1 }} />
          {phone && (l.refEff || l.four) && <span style={{ fontSize: FZF.xs, color: T.ink500 }}>{[l.refEff, l.four && l.four.nom].filter(Boolean).join(" · ")}</span>}
          <span style={{ fontSize: FZF.sm, color: T.ink700 }}>{phone && s.cible ? <>Besoin le {fd(s.cible)} · </> : null}Livraison prévue <b style={{ fontVariantNumeric: "tabular-nums", color: s.k === "late" && s.statut !== "apasser" ? T.red600 : T.ink900 }}>{fd(s.prevue)}</b></span>
          <span><Pill k={s.k} l={s.l} /><Ecart l={l} /></span>
          {bad && <span style={{ fontSize: FZF.xs, fontWeight: 600, color: T.red600 }}>À configurer : {l.manque.join(", ")}</span>}
        </Tag>); })}
    </div></>); };

  // Vue Gantt, deux pistes par ligne (N1 et N2) :
  //   théorique (en haut, pastel) : commande au plus tard → production (LT fournisseur, info) → transport (violet) → livraison cible ;
  //   réel (en bas) : v419 (demandé : « distinguer le LT commande et le LT transport ») — barre pleine = commande (date de commande → fin de la PO
  //   chez le fournisseur), puis barre hachurée = transport (N jours ouvrés → livraison prévue) ; verte si à temps, rouge si après la livraison cible.
  // Trait vertical = arrivée de la machine ; pointillé = aujourd'hui.
  const renderGantt = (fiche, all) => { const { kids, ouvert, list, barre, fleche } = n2Of(all);
    const G = list.map(l => { const s = l.st, th = !!(s.auPlusTard && s.cible && s.lt != null), dep = th ? addDays(s.cible, -(s.ltT || 0)) : "", p = l.poLine;
      return { l, s, th, deb: s.auPlusTard, dep, fin: s.cible, cde: p ? isoOf(p.dateCommande) : "", four: p && s.prevueFour ? isoOf(s.prevueFour) : "", liv: s.prevue || "" }; });
    if (!G.some(g => g.th || g.liv)) return <div style={{ color: T.ink500, fontSize: FZF.sm, padding: 18, textAlign: "center" }}>Aucune ligne datée : il manque la date d'arrivée, le fournisseur ou le LT.</div>;
    const ds = [tIso, fiche.dateDebutEff, ...G.flatMap(g => [g.th && g.deb, g.th && g.fin, g.cde, g.liv])].filter(Boolean).sort();
    const d0 = addDays(ds[0], -21), d1 = addDays(ds[ds.length - 1], 21), nj = Math.max(1, daysBetween(d0, d1));
    const px = Math.max(3, Math.min(14, 1000 / nj)), W = Math.round(nj * px), LW = 250, x = d => daysBetween(d0, d) * px;
    const mois = []; const m = new Date(d0 + "T12:00:00"); m.setDate(1); m.setMonth(m.getMonth() + 1);
    while (iso(m) <= d1) { mois.push(iso(m)); m.setMonth(m.getMonth() + 1); }
    const nomMois = s => new Date(s + "T12:00:00").toLocaleDateString("fr-FR", { month: "short", year: "2-digit" });
    const dm = s => (s ? s.slice(8, 10) + "/" + s.slice(5, 7) : "");
    const arr = fiche.dateDebutEff, LabelTag = canEdit ? "button" : "div";
    const sw = (st, txt) => <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><span style={{ display: "inline-block", width: 16, height: 9, borderRadius: 4, boxSizing: "border-box", ...st }} />{txt}</span>;
    const pt = (left, top, color, title) => <span title={title} style={{ position: "absolute", left: left - 4, top, width: 8, height: 8, borderRadius: 999, background: color, border: "1px solid " + T.card, zIndex: 1 }} />;
    const lab = (style, color, txt) => <span style={{ position: "absolute", top: 23, fontSize: FZF.xs, lineHeight: "12px", color, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", ...style }}>{txt}</span>;
    return (<div>
      {barre}
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: FZF.xs, color: T.ink700, marginBottom: 8, alignItems: "center" }}>
        <b style={{ color: T.ink900 }}>Théorique</b>
        {sw({ background: T.info100, border: "1px solid " + T.info500 }, "Production (LT fournisseur)")}{sw({ background: T.violet100, border: "1px solid " + T.violet500 }, "Transport")}
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><span style={{ width: 8, height: 8, borderRadius: 999, background: T.ink700 }} />Cde au plus tard / livraison cible</span>
        <b style={{ color: T.ink900, marginLeft: 6 }}>Réel (PO)</b>
        {sw({ background: T.emerald600 }, "Commande (PO)")}{sw({ background: "repeating-linear-gradient(135deg," + T.emerald600 + " 0 3px," + T.emerald100 + " 3px 6px)", border: "1px solid " + T.emerald600 }, "Transport")}<span>vert = à temps, rouge = après la livraison cible</span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><span style={{ width: 2, height: 12, background: T.ink900 }} />Arrivée {fd(arr)}</span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><span style={{ width: 0, height: 12, borderLeft: "1px dashed " + T.ink500 }} />Aujourd'hui</span>
      </div>
      <div style={{ overflowX: "auto", border: "1px solid " + T.line, borderRadius: 8 }}>
        <div style={{ position: "relative", width: LW + W, minWidth: "100%" }}>
          <div style={{ display: "flex", height: 28 }}>
            <div style={{ width: LW, flex: "0 0 " + LW + "px", position: "sticky", left: 0, zIndex: 3, background: T.card, borderRight: "1px solid " + T.line, padding: "0 8px", display: "flex", alignItems: "center", fontSize: 12, fontWeight: 500, color: T.ink500 }}>Élément</div>
            <div style={{ position: "relative", width: W, flex: "0 0 " + W + "px" }}>
              {mois.map(s => <span key={s} style={{ position: "absolute", left: x(s), top: 0, bottom: 0, borderLeft: "1px solid " + T.line, paddingLeft: 4, fontSize: FZF.xs, color: T.ink500, lineHeight: "28px", whiteSpace: "nowrap" }}>{nomMois(s)}</span>)}
            </div>
          </div>
          {G.map(({ l, s, th, deb, dep, fin, cde, four, liv }) => {
            const n2 = l.niv === 2, enRetard = liv && fin && liv > fin, done = s.k === "done", reelCol = done ? T.ink500 : enRetard ? T.red600 : T.emerald600;
            const k = !n2 ? kids[l.id] || [] : [], ouv = ouvert(l.id), kBad = !ouv ? k.filter(x => x.st.k === "late" || x.st.k === "nc").length : 0;
            const cdeRetard = s.statut === "apasser" && deb && deb < tIso;
            const tr = !!(cde && four && liv && four >= cde && liv > four); // v419 : commande puis transport
            const soft = done ? T.surfaceAlt : enRetard ? T.red100 : T.emerald100, hatch = "repeating-linear-gradient(135deg," + reelCol + " 0 3px," + soft + " 3px 6px)";
            return (<div key={l.id} style={{ display: "flex", height: tr ? 54 : 44, borderTop: "1px solid " + T.line }}>
              <div style={{ width: LW, flex: "0 0 " + LW + "px", position: "sticky", left: 0, zIndex: 2, background: n2 ? T.surface : T.card, borderRight: "1px solid " + T.line, boxSizing: "border-box",
                display: "flex", alignItems: "center", paddingLeft: n2 ? 36 : 4, minWidth: 0 }}>
                {!n2 && fleche(l, k, ouv)}
                <LabelTag {...(canEdit ? { type: "button", onClick: () => openLine(l, fiche, l.parent), "aria-label": "Ouvrir " + (l.refEff ? l.refEff + " - " + (l.desEff || "") : l.famEff) } : {})}
                  style={{ flex: 1, alignSelf: "stretch", minWidth: 0, background: "transparent", border: "none", padding: "0 8px 0 2px", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "flex-start",
                    textAlign: "left", cursor: canEdit ? "pointer" : "default", fontFamily: T.font, color: T.ink900 }}>
                  <span style={{ maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: FZF.xs, fontWeight: n2 ? 500 : 600, color: l.refEff ? T.ink900 : T.red600 }}>
                    {l.refEff ? <><span style={{ fontFamily: T.fontMono }}>{l.refEff}</span> - {l.desEff || "—"}</> : (l.famEff || "Sans scope") + " · à attribuer"}</span>
                  <span style={{ maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: FZF.xs, color: kBad ? T.red600 : T.ink500 }}>
                    {[l.famEff, l.poNum ? "PO " + l.poNum : l.regul ? "livrée sans PO" : "", l.fourScope && "frs du scope : " + l.four.nom, k.length && !ouv ? k.length + " N2 masquée(s)" + (kBad ? ", " + kBad + " en retard" : "") : ""].filter(Boolean).join(" · ")}</span>
                </LabelTag>
              </div>
              <div style={{ position: "relative", width: W, flex: "0 0 " + W + "px" }}>
                {th ? <>
                  <div title={"Production (LT fournisseur) : commande au plus tard " + fd(deb) + ", départ " + fd(dep) + " (" + s.lt + " j)"} style={{ position: "absolute", top: 7, height: 11, left: x(deb), width: Math.max(2, x(dep) - x(deb)), boxSizing: "border-box", background: T.info100, border: "1px solid " + T.info500, borderRadius: s.ltT ? "3px 0 0 3px" : 3 }} />
                  {s.ltT > 0 && <div title={"Transport : départ " + fd(dep) + ", livraison cible " + fd(fin) + " (" + s.ltT + " j)"} style={{ position: "absolute", top: 7, height: 11, left: x(dep), width: Math.max(2, x(fin) - x(dep)), boxSizing: "border-box", background: T.violet100, border: "1px solid " + T.violet500, borderLeft: "none", borderRadius: "0 3px 3px 0" }} />}
                  {pt(x(deb), 8.5, cdeRetard ? T.red600 : T.ink700, "Commande au plus tard " + fd(deb))}{pt(x(fin), 8.5, T.ink700, "Livraison cible " + fd(fin))}
                </> : <span style={{ position: "absolute", left: 8, top: 4, fontSize: FZF.xs, color: T.ink500, whiteSpace: "nowrap" }}>Théorique incomplet{l.manque.length ? " : " + l.manque.join(", ") : ""}</span>}
                {tr ? <>
                  <div title={"Commande : du " + fd(cde) + " au " + fd(four) + " (" + daysBetween(cde, four) + " j, fin de la PO chez le fournisseur)"} style={{ position: "absolute", top: 23, height: 12, left: x(cde), width: Math.max(3, x(four) - x(cde)), background: reelCol, borderRadius: "4px 0 0 4px" }} />
                  <div title={"Transport : " + (s.ltT || daysBetween(four, liv)) + " j ouvrés, du " + fd(four) + " au " + fd(liv) + (enRetard ? ", " + daysBetween(fin, liv) + " j après la cible" : "")} style={{ position: "absolute", top: 23, height: 12, left: x(four), width: Math.max(3, x(liv) - x(four)), boxSizing: "border-box", background: hatch, border: "1px solid " + reelCol, borderLeft: "2px solid " + T.card, borderRadius: "0 4px 4px 0" }} />
                  {lab({ right: W - x(cde) + 4 }, T.ink700, dm(cde))}
                  <span style={{ position: "absolute", top: 37, left: x(four), transform: "translateX(-50%)", fontSize: 12, lineHeight: "13px", color: T.ink700, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>PO {dm(four)} · +{s.ltT || daysBetween(four, liv)} j transport</span>
                  {lab({ left: x(liv) + 4, fontWeight: 600 }, reelCol, dm(liv) + (enRetard && !done ? " +" + daysBetween(fin, liv) + " j" : l.avJ > 0 ? " −" + l.avJ + " j" : ""))}
                </> : cde && liv ? <>
                  <div title={"Réel : commandé le " + fd(cde) + ", livraison prévue " + fd(liv) + (enRetard ? ", " + daysBetween(fin, liv) + " j après la cible" : "")} style={{ position: "absolute", top: 23, height: 12, left: x(cde), width: Math.max(3, x(liv) - x(cde)), background: reelCol, borderRadius: 4 }} />
                  {lab({ right: W - x(cde) + 4 }, T.ink700, dm(cde))}{lab({ left: x(liv) + 4, fontWeight: 600 }, reelCol, dm(liv) + (enRetard && !done ? " +" + daysBetween(fin, liv) + " j" : l.avJ > 0 ? " −" + l.avJ + " j" : ""))}
                </> : liv ? <>
                  {pt(x(liv), 25, reelCol, "Livraison prévue " + fd(liv) + " (date de commande inconnue)")}{lab({ left: x(liv) + 6, fontWeight: 600 }, reelCol, dm(liv) + (enRetard && !done ? " +" + daysBetween(fin, liv) + " j" : l.avJ > 0 ? " −" + l.avJ + " j" : ""))}
                </> : l.regul ? lab({ left: th ? x(fin) + 8 : 8 }, T.ink500, "Livrée sans PO (régularisation)")
                  : th ? lab({ left: x(deb) + 2 }, cdeRetard ? T.red600 : T.ink500, cdeRetard ? "Non commandé, en retard" : "Non commandé") : null}
              </div>
            </div>); })}
          {arr && <div aria-hidden="true" style={{ position: "absolute", top: 0, bottom: 0, left: LW + x(arr) - 1, width: 2, background: T.ink900, zIndex: 1 }}>
            <span style={{ position: "absolute", top: 5, left: 5, fontSize: FZF.xs, fontWeight: 600, color: T.ink900, background: T.card, padding: "0 4px", borderRadius: 4, whiteSpace: "nowrap" }}>Arrivée {fd(arr)}</span></div>}
          <div aria-hidden="true" style={{ position: "absolute", top: 28, bottom: 0, left: LW + x(tIso), borderLeft: "1px dashed " + T.ink500, zIndex: 1 }} />
        </div>
      </div>
    </div>);
  };

  // Vue par scope (DEV #12), en lecture seule : une carte par scope de la fiche, scopes N2 masquables. Livraison au plus tard = la plus
  // tardive des lignes du scope (livraison prévue du PO, sinon livraison cible). Au clic : références du scope, puis les lignes de chacune.
  const RANG = { late: 0, nc: 0, soon: 1, todo: 2, ok: 3, done: 4 }, rang = k => (RANG[k] == null ? 2 : RANG[k]);
  const renderScopes = (fiche, all) => {
    if (!all.length) return <div style={{ color: T.ink500, fontSize: FZF.sm, padding: 18, textAlign: "center" }}>Nomenclature vide. Ajoutez les lignes de niveau 1 avec « ＋ Ligne ».</div>;
    const livOf = l => (l.st.prevue ? [l.st.prevue, "prévue"] : l.st.cible ? [l.st.cible, "cible"] : ["", ""]);
    const resume = L => { let d = "", src = "", pire = L[0];
      L.forEach(l => { const [x, w] = livOf(l); if (x && x > d) { d = x; src = w; } if (rang(l.st.k) < rang(pire.st.k)) pire = l; });
      return { d, src, pire, retard: L.filter(l => l.st.k === "late" || l.st.k === "nc").length, livre: L.filter(l => l.st.k === "done").length, vide: L.filter(l => !l.refEff).length }; };
    const parScope = {}; all.forEach(l => { const k = up(l.famEff) || "SANS SCOPE"; (parScope[k] = parScope[k] || []).push(l); });
    const nivOf = k => (k === "SANS SCOPE" ? "N1" : niveauOf(k)), tous = Object.keys(parScope).sort((a, b) => scIdx(a) - scIdx(b) || cmpNat(a, b));
    const nN2 = tous.filter(k => nivOf(k) === "N2").length, scopes = tous.filter(k => scN2 || nivOf(k) !== "N2"), sel = scopes.includes(scSel) ? scSel : "";
    const refsOf = L => { const m = {}; L.forEach(l => { const k = low(l.refEff); (m[k] = m[k] || []).push(l); });
      return Object.keys(m).sort((a, b) => (!a) - (!b) || cmpNat(a, b)).map(k => ({ k, ref: m[k][0].refEff, des: m[k][0].desEff, L: m[k], r: resume(m[k]) })); };
    const dateTxt = r => (r.d ? <><b style={{ fontFamily: T.fontDisplay, fontVariantNumeric: "tabular-nums", color: r.retard ? T.red600 : T.ink900 }}>{fd(r.d)}</b>{r.src === "cible" && <span style={{ fontSize: FZF.xs, color: T.ink500 }}> (cible)</span>}</> : <span style={{ color: T.ink500 }}>—</span>);
    const detail = sel ? refsOf(parScope[sel]) : [], thS = right => ({ ...th(right), background: T.surfaceAlt, position: "static" });
    const flecheRef = (x, ouv) => <button type="button" aria-expanded={ouv} aria-label={(ouv ? "Masquer" : "Afficher") + " les lignes de " + (x.ref || "la référence à attribuer")}
      onClick={e => { e.stopPropagation(); setScRefOuv(o => ({ ...o, [x.k]: !ouv })); }} style={{ width: 24, height: 24, marginRight: 4, padding: 0, border: "none", borderRadius: 4, background: "transparent", color: T.ink700, cursor: "pointer", fontFamily: T.font, fontSize: FZF.sm, verticalAlign: "middle" }}>{ouv ? "▾" : "▸"}</button>;
    return (<div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", fontSize: FZF.sm, color: T.ink700, marginBottom: 8 }}>
        {nN2 > 0 && <label style={{ display: "flex", alignItems: "center", gap: 6, minHeight: 28, cursor: "pointer" }}>
          <input type="checkbox" checked={scN2} onChange={e => setScN2(e.target.checked)} style={{ width: 16, height: 16, margin: 0 }} />Afficher les scopes N2 ({nN2})</label>}
        <span style={{ fontSize: FZF.xs, color: T.ink500 }}>Lecture seule. Livraison au plus tard : livraison prévue du PO, sinon livraison cible. Cliquez sur un scope pour voir ses références.</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(210px,1fr))", gap: 10 }}>
        {scopes.map(k => { const L = parScope[k], r = resume(L), refs = refsOf(L), on = sel === k, bad = r.retard > 0 || r.vide > 0;
          return (<button key={k} type="button" aria-expanded={on} aria-controls="achats-scope-detail" onClick={() => { setScSel(on ? "" : k); setScRefOuv({}); }}
            style={{ textAlign: "left", display: "flex", flexDirection: "column", gap: 6, padding: "12px 14px", borderRadius: 14, minHeight: 128, boxSizing: "border-box",
              border: "none", boxShadow: on ? "inset 0 0 0 2px " + T.ink900 : bad ? "inset 0 0 0 1.5px " + T.red600 : T.shadowCard, background: on ? T.surfaceAlt : T.card, cursor: "pointer", fontFamily: T.font, color: T.ink900 }}>
            <span style={{ display: "flex", alignItems: "baseline", gap: 8, width: "100%" }}>
              <span style={{ flex: 1, minWidth: 0, fontFamily: T.fontDisplay, fontSize: FZF.md, fontWeight: 600, lineHeight: 1.2 }}>{k}</span>
              <span style={{ fontSize: FZF.xs, fontWeight: 600, color: T.ink500 }}>{nivOf(k)}</span></span>
            <span style={{ fontSize: FZF.xs, color: T.ink500, lineHeight: 1.35 }}>{refs.length === 1 ? (refs[0].ref ? refs[0].ref + " - " + (refs[0].des || "—") : "Référence non attribuée") : refs.length + " références"} · {L.length} ligne(s)</span>
            <span style={{ flex: 1 }} />
            <span style={{ fontSize: FZF.sm, color: T.ink700 }}>Livraison au plus tard {dateTxt(r)}</span>
            <span style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}><Pill k={r.pire.st.k} l={r.pire.st.l} />
              {r.retard > 0 && <span style={{ fontSize: FZF.xs, fontWeight: 600, color: T.red600 }}>{r.retard} en retard</span>}
              <span style={{ fontSize: FZF.xs, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{r.livre}/{L.length} livrée(s)</span></span>
            {r.vide > 0 && <span style={{ fontSize: FZF.xs, fontWeight: 600, color: T.red600 }}>{r.vide} ligne(s) à attribuer</span>}
          </button>); })}
      </div>
      {!scopes.length && <div style={{ color: T.ink500, fontSize: FZF.sm, padding: 18, textAlign: "center" }}>Cette fiche n'a que des scopes N2 : cochez « Afficher les scopes N2 ».</div>}
      {sel && <section id="achats-scope-detail" aria-label={"Détail du scope " + sel} style={{ ...CARD(), marginTop: 12 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap", marginBottom: 6 }}>
          <span style={{ fontFamily: T.fontDisplay, fontSize: FZF.md, fontWeight: 600, color: T.ink900 }}>{sel}</span>
          <span style={{ fontSize: FZF.sm, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{nivOf(sel)} · {detail.length} référence(s) · {parScope[sel].length} ligne(s)</span>
          <span style={{ flex: 1 }} />
          <button type="button" style={sbtn()} onClick={() => setScSel("")}>Fermer le détail</button></div>
        <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontVariantNumeric: "tabular-nums" }}>
          <thead><tr><th style={th()}>Réf Enogia</th><th style={th()}>Désignation</th><th style={th(true)}>Lignes</th><th style={th(true)}>Qté</th><th style={th()}>Livraison au plus tard</th><th style={th()}>Statut</th></tr></thead>
          <tbody>{detail.map(x => { const ouv = !!scRefOuv[x.k], q = x.L.reduce((a, l) => a + (num(l.qte) || 0), 0); return (<React.Fragment key={x.k || "_vide"}>
            <tr onClick={() => setScRefOuv(o => ({ ...o, [x.k]: !ouv }))} style={{ cursor: "pointer", height: 36, background: ouv ? T.surfaceAlt : "transparent" }}>
              <td style={{ ...td(), whiteSpace: "nowrap" }}>{flecheRef(x, ouv)}{x.ref ? <span style={{ fontFamily: T.fontMono, fontWeight: 600 }}>{x.ref}</span> : <span style={{ fontWeight: 600, color: T.red600 }}>À attribuer</span>}</td>
              <td style={{ ...td(), color: T.ink700 }}>{x.des || "—"}</td>
              <td style={{ ...td(), textAlign: "right" }}>{x.L.length}</td>
              <td style={{ ...td(), textAlign: "right" }}>{q || "—"}</td>
              <td style={{ ...td(), whiteSpace: "nowrap" }}>{dateTxt(x.r)}</td>
              <td style={{ ...td(), whiteSpace: "nowrap" }}><Pill k={x.r.pire.st.k} l={x.r.pire.st.l} />{x.r.retard > 0 && x.L.length > 1 && <span style={{ marginLeft: 6, fontSize: FZF.xs, fontWeight: 600, color: T.red600 }}>{x.r.retard} en retard</span>}</td>
            </tr>
            {ouv && <tr><td colSpan={6} style={{ ...td(), padding: "0 10px 10px 38px", background: T.surfaceAlt }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontVariantNumeric: "tabular-nums" }}>
                <thead><tr><th style={thS()}>Niveau</th><th style={thS(true)}>Qté</th><th style={thS()}>Fournisseur</th><th style={thS()}>PO</th><th style={thS()}>Liv. cible</th><th style={thS()}>Liv. prévue</th><th style={thS()}>Statut appro</th></tr></thead>
                <tbody>{x.L.map(l => (<tr key={l.id} style={{ height: 36 }}>
                  <td style={{ ...td(), whiteSpace: "nowrap", color: T.ink700 }}>{l.niv === 2 ? <>N2 de <span style={{ fontFamily: T.fontMono }}>{(l.parent && l.parent.refEff) || "—"}</span></> : "N1"}</td>
                  <td style={{ ...td(), textAlign: "right" }}>{l.qte === "" || l.qte == null ? "—" : l.qte}</td>
                  <td style={{ ...td(), color: l.four ? T.ink700 : T.red600 }}>{l.four ? l.four.nom + (l.fourScope ? " (défaut du scope)" : "") : "—"}</td>
                  <td style={{ ...td(), fontFamily: l.poNum ? T.fontMono : T.font, whiteSpace: "nowrap", color: l.poAnnule ? T.red600 : T.ink700 }}>{l.poNum ? l.poNum + (l.poLig ? " / " + l.poLig : "") : l.regul ? "Sans PO" : "—"}</td>
                  {dateCell(l.st.cible)}
                  {dateCell(l.st.prevue, l.st.k === "late" && l.st.statut !== "apasser" ? T.red600 : l.avJ > 0 ? T.emerald600 : null)}
                  <td style={{ ...td(), whiteSpace: "nowrap" }}><Pill k={l.st.k} l={l.st.l} /><Ecart l={l} /></td>
                </tr>))}</tbody>
              </table></td></tr>}
          </React.Fragment>); })}</tbody>
        </table></div>
      </section>}
    </div>);
  };

  const segBtn = on => ({ ...sbtn(), borderRadius: 0, border: "none", background: on ? T.surfaceAlt : T.card, color: on ? T.ink900 : T.ink500, minHeight: 28, padding: "0 10px" });

  return (<div style={{ fontFamily: T.font, color: T.ink900 }}>
    <PageHead title="Achats / Appro" sub="Nomenclatures par machine et rétro-planning des approvisionnements" right={addBtn ? <button type="button" style={btn(true)} onClick={addBtn[1]}>{addBtn[0]}</button> : null} />
    <style>{".ach-tabs{scrollbar-width:none}.ach-tabs::-webkit-scrollbar{display:none}.ach-nav{flex:0 0 260px}@media (max-width:700px){.ach-nav{flex:1 1 100%;max-width:none!important}.ach-tabs{-webkit-mask-image:linear-gradient(90deg,#000 82%,transparent);mask-image:linear-gradient(90deg,#000 82%,transparent)}}"}</style>
    <div role="tablist" aria-label="Sous-pages" className="ach-tabs" style={{ display: "flex", gap: 18, borderBottom: "1px solid " + T.line, marginBottom: 14, flexWrap: "nowrap", overflowX: "auto", whiteSpace: "nowrap" }}>
      {visibleTabs.map(([id, l]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} style={{ border: "none", background: "transparent", padding: "8px 0", minHeight: 32, cursor: "pointer", fontFamily: T.font, fontSize: FZF.sm, fontWeight: tab === id ? 600 : 500, color: tab === id ? T.ink900 : T.ink500, flexShrink: 0, borderBottom: "2px solid " + (tab === id ? T.ink900 : "transparent"), marginBottom: -1 }}>{l}</button>)}
    </div>

    {tab === "projets" && <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-start" }}>{/* v691 : la liste passe au-dessus de la fiche sur téléphone */}
      <nav aria-label="Fiches machine" className="ach-nav" style={{ ...CARD(), maxWidth: 260, padding: 10, maxHeight: "75vh", overflow: "auto" }}>
        <input type="search" placeholder="Rechercher" aria-label="Rechercher une machine ou un projet" value={qFiche} onChange={e => setQFiche(e.target.value)} style={{ ...field(), marginBottom: 6 }} />
        {nDiff > 0 && <div role="note" style={{ ...NOTE("warn"), margin: "2px 0 6px" }}>
          {pl(nDiff, "fiche")} avec une arrivée différente de l'ordo
          <button type="button" aria-pressed={seulDiff} style={lnk()} onClick={() => setSeulDiff(x => !x)}>{seulDiff ? "Tout voir" : "Voir"}</button></div>}
        {fichesF.map(f => { const L = linesByFiche[f.id] || [], bad = L.filter(l => l.st.k === "late" || l.st.k === "nc").length, cfg = L.filter(l => !l.parentId && l.manque.length).length, on = cur && cur.id === f.id; return (
          <button key={f.id} type="button" onClick={() => { setFicheSel(f.id); setDeverr(false); }} aria-current={on ? "true" : undefined} style={{ display: "flex", width: "100%", alignItems: "center", gap: 10, border: "none", borderRadius: 12, padding: "6px", minHeight: 52, background: on ? T.surfaceAlt : "transparent", cursor: "pointer", textAlign: "left", fontFamily: T.font, color: T.ink900 }}>
            <span aria-hidden="true" style={leadTag(bad ? "bad" : cfg ? "warn" : "")}>{bad || cfg || L.length || "—"}<span style={{ fontFamily: T.font, fontSize: 12, fontWeight: 500 }}>{bad ? "retard" : cfg ? "à conf." : "lignes"}</span></span>
            <span style={{ flex: 1, minWidth: 0 }}><b style={{ fontFamily: T.fontMono, fontSize: FZF.sm }}>{f.machine}</b>
              <span style={{ display: "block", fontSize: FZF.xs, color: T.ink500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{[f.modeleEff, "arrivée le " + fd(f.dateDebutEff), f.verrou && "verrouillée"].filter(Boolean).join(" · ")}</span>
              {f.horsOrdo && <span style={{ display: "block", fontSize: FZF.xs, color: T.red600, fontWeight: 600 }}>N° machine absent de l'ordo</span>}
              {f.config && f.config.statut !== "finalisee" && <span style={{ display: "block", fontSize: FZF.xs, color: T.amber600, fontWeight: 600 }}>Configuration en brouillon</span>}
              {(() => { const e = optEtats[f.id]; if (!e) return null; const m = e.manquants.length, r = nbARanger(f); // DEV #13 : statut des options
                return <span style={{ display: "block", fontSize: FZF.xs, color: m || r ? T.amber600 : T.emerald600, fontWeight: 600 }}>{m ? "Options à préciser (" + m + ")" : r ? "Options à remettre en ordre" : "Options précisées"}</span>; })()}
              {f.ecartOrdo !== 0 && <span style={{ display: "block", fontSize: FZF.xs, color: T.ink700, fontVariantNumeric: "tabular-nums" }}><Dm c={T.amber600} /> {Math.abs(f.ecartOrdo)} j {f.ecartOrdo > 0 ? "après" : "avant"} l'ordo</span>}</span>
            <span className="sr-only" style={SR}>{bad ? bad + " en retard" : cfg ? cfg + " à configurer" : L.length + " lignes"}</span>
          </button>); })}
        {!fiches.length && <div style={{ padding: 10, color: T.ink500, fontSize: FZF.sm }}>Aucune fiche. Créez une fiche par machine avec « ＋ Fiche machine ».</div>}
        {fiches.length > 0 && !fichesF.length && <div style={{ padding: 10, color: T.ink500, fontSize: FZF.sm }}>Aucune fiche ne correspond.</div>}
      </nav>
      {cur ? (() => { const L = linesByFiche[cur.id] || [], late = L.filter(l => l.st.k === "late" || l.st.k === "nc").length, soon = L.filter(l => l.st.k === "soon").length, todo = L.filter(l => l.st.statut === "apasser").length, done = L.filter(l => l.st.k === "done").length;
        const cfg = L.filter(l => !l.parentId && l.manque.length).length, fams = famsN1(L), missStd = scopesManquants(cur.modele, fams), brouillon = !!(cur.config && cur.config.statut !== "finalisee");
        const full = livreFx.fiches.has(cur.id);
        return (<section aria-label={"Fiche " + cur.machine} className={full ? "ach-fx-card" : undefined} style={{ ...CARD(), flex: "1 1 360px", minWidth: 0, "--ach-g": T.emerald600, ...(full ? { position: "relative", overflow: "hidden" } : null) }}>
          <style>{ACH_FX_CSS}</style>
          {full && <span className="ach-fx-sweep" aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 1, background: "linear-gradient(100deg, transparent 25%, " + T.emerald100 + " 50%, transparent 75%)", transform: "translateX(-110%)" }} />}
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 4 }}>
            <b style={{ fontFamily: T.fontMono, fontSize: FZF.md }}>{cur.machine}</b>
            <span style={{ color: T.ink500, fontSize: FZF.sm, fontVariantNumeric: "tabular-nums" }}>{[cur.projet && "projet " + cur.projet, cur.modeleEff, "arrivée le " + fd(cur.dateDebutEff) + (cur.fige ? " (fiche)" : cur.row ? " (ordo)" : ""), "marge " + cur.margeEff + " j"].filter(Boolean).join(" · ")}</span>
            <span style={{ flex: 1 }} />
            <div role="group" aria-label="Affichage de la nomenclature" style={{ display: "inline-flex", flexWrap: "wrap", maxWidth: "100%", border: "1px solid " + T.line, borderRadius: 8, overflow: "hidden" }}>
              {!phone && <button type="button" aria-pressed={vue === "tableau"} style={segBtn(vue === "tableau")} onClick={() => setVue("tableau")}>Tableau</button>}
              <button type="button" aria-pressed={vue === "cartes"} style={{ ...segBtn(vue === "cartes"), borderLeft: phone ? "none" : "1px solid " + T.line }} onClick={() => setVue("cartes")}>Cartes</button>
              <button type="button" aria-pressed={vue === "scopes"} style={{ ...segBtn(vue === "scopes"), borderLeft: "1px solid " + T.line }} onClick={() => setVue("scopes")}>Par scope</button>
              {!phone && <button type="button" aria-pressed={vue === "gantt"} style={{ ...segBtn(vue === "gantt"), borderLeft: "1px solid " + T.line }} onClick={() => setVue("gantt")}>Gantt</button>}
            </div>
            {canEdit && !cur.verrou && <button type="button" style={gbtn()} onClick={() => openLine(null, cur, null)}>＋ Ligne</button>}
            {canEdit && <AchMore label={"Autres actions sur " + cur.machine} items={[{ label: "Modifier la fiche", onClick: () => openFiche(cur) },
              !cur.verrou && !brouillon && hasOptions(artByRef[low(cur.modele)]) && { label: "Options machine", onClick: () => setCfg(cur.id) },
              !cur.verrou && { label: "Verrouiller la configuration", onClick: () => verrouiller(cur, true) }]} />}
          </div>
          {canEdit && !phone ? <textarea key={"n" + cur.id + ":" + (cur.note || "")} rows={1} defaultValue={cur.note || ""} placeholder="Commentaire libre" aria-label={"Commentaire de la fiche " + cur.machine}
              onBlur={e => { if (e.target.value !== (cur.note || "")) saveFiche(cur, { note: e.target.value }); }} style={{ ...field(), resize: "vertical", margin: "4px 0 8px", color: T.ink700 }} />
            : cur.note ? <div style={{ fontSize: FZF.sm, color: T.ink700, margin: "2px 0 8px", whiteSpace: "pre-wrap" }}>{cur.note}</div> : null}
          {cur.horsOrdo && <div role="alert" style={NOTE("bad")}>
            N° machine {cur.machine} absent de l'ordo : la machine a été supprimée ou renommée dans le planning. La fiche et ses lignes sont conservées, les calculs utilisent la date d'arrivée de la fiche.
            {canEdit && <button type="button" style={lnk()} onClick={() => openFiche(cur)}>Choisir la machine de l'ordo</button>}</div>}
          {phone ? <div style={{ fontSize: FZF.sm, color: T.ink700, marginBottom: 6 }}>{cur.ecartOrdo !== 0 ? <><Dm c={T.amber600} /> {Math.abs(cur.ecartOrdo)} j {cur.ecartOrdo > 0 ? "de plus" : "de moins"} que l'ordo ({cur.row ? fd(cur.ordoDate) : "absente"}) : la date se change par ⋯ › Modifier la fiche</> : cur.fige && cur.row ? <span style={{ color: T.emerald600 }}>✓ arrivée identique à l'ordo</span> : null}</div>
          : <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap", fontSize: FZF.sm, color: T.ink700, marginBottom: 6, fontVariantNumeric: "tabular-nums" }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600, flexWrap: "wrap", minWidth: 0 }}>Arrivée retenue (fiche)
              {canEdit ? <input type="date" key={"d" + cur.id + ":" + cur.dateDebutEff} defaultValue={cur.dateDebutEff} onBlur={e => { const v = e.target.value; if (v && v !== isoOf(cur.dateDebut)) saveFiche(cur, { dateDebut: v }); }}
                onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }} style={{ ...field(), width: 160, maxWidth: "100%", fontFamily: T.fontDisplay, fontWeight: 600 }} />
                : <b style={{ fontFamily: T.fontDisplay, color: T.ink900 }}>{fd(cur.dateDebutEff)}</b>}</label>
            <span>Arrivée ordo{cur.row ? " (" + cur.row.pj + ")" : ""} : <b style={{ fontFamily: T.fontDisplay, color: T.ink900 }}>{cur.row ? fd(cur.ordoDate) : "absente de l'ordo"}</b></span>
            {cur.ecartOrdo !== 0 ? <span style={{ display: "inline-flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}><Dm c={T.amber600} />{Math.abs(cur.ecartOrdo)} j {cur.ecartOrdo > 0 ? "de plus" : "de moins"} que l'ordo ; les calculs suivent la fiche
              {canEdit && cur.ordoDate && <button type="button" style={lnk()} onClick={() => saveFiche(cur, { dateDebut: cur.ordoDate })}>Reprendre la date de l'ordo</button>}</span>
              : cur.fige && cur.row ? <span style={{ color: T.emerald600 }}>✓ identique à l'ordo</span> : null}
          </div>}
          {Object.keys(cur.decal).some(s => cur.decal[s] && niveauOf(s) === "N1") && <div style={{ fontSize: FZF.sm, color: T.ink700, marginBottom: 6, fontVariantNumeric: "tabular-nums" }}>
            <span style={{ fontWeight: 600 }}>Arrivée par scope{cur.scopesDecal ? "" : " (modèle " + (cur.modele || "—") + ")"} : </span>
            {scopesN1.filter(s => cur.decal[s]).concat(Object.keys(cur.decal).filter(s => cur.decal[s] && !scopeList.includes(s))).map(s => scN(s) + " " + fmtJ(cur.decal[s])).join(" · ")}</div>}
          {!cur.fige && cur.dateDebutEff && <div role="note" style={NOTE()}>
            Date d'arrivée pas encore figée : elle suit l'ordo.{canEdit && <button type="button" style={lnk()} onClick={() => saveFiche(cur, { dateDebut: cur.ordoDate })}>La figer au {fd(cur.ordoDate)}</button>}</div>}
          {!cur.dateDebutEff && <div role="note" style={NOTE("warn")}>Date d'arrivée inconnue : les dates de la nomenclature ne peuvent pas être calculées. Saisissez-la ci-dessus.</div>}
          {cur.verrou && <div role="note" style={NOTE()}>
            <b>Configuration verrouillée{cur.verrouLe ? " le " + fdt(cur.verrouLe) : ""}.</b><span style={{ color: T.ink700 }}>Lignes, quantités et sous-lignes ne sont plus modifiables. Attribution des PO, date d'arrivée et commentaire restent possibles.</span>
            {canEdit && (deverr ? <button type="button" style={{ ...lnk(), color: T.red600 }} onClick={() => verrouiller(cur, false)}>Confirmer le déverrouillage</button>
              : <button type="button" style={lnk()} onClick={() => setDeverr(true)}>Déverrouiller</button>)}</div>}
          {brouillon && (() => { const P = planOf(artByRef[low(cur.modele)], cur.config.choix), m = P.groups.filter(g => g.multi).length;
            return (<div role="note" style={NOTE("warn")}>
              Configuration machine en brouillon : {m - P.manquants.length} choix sur {m} faits. La nomenclature sera créée une fois les options choisies.
              {canEdit && !cur.verrou && <button type="button" style={lnk()} onClick={() => setCfg(cur.id)}>Configurer la machine</button>}</div>); })()}
          {aPreciser(cur).length > 0 && (() => { const m = aPreciser(cur); return (<div role="note" style={NOTE("warn")}>
            Options à préciser : version de la machine pas encore connue. {m.length} option(s) sans choix : {m.map(g => g.nom + (g.parent ? " (" + g.parent.ref + ")" : "")).join(", ")}. Leurs lignes restent en alerte.
            {canEdit && !cur.verrou && <button type="button" style={lnk()} onClick={() => setCfg(cur.id)}>Préciser les options</button>}</div>); })()}
          {nbARanger(cur) > 0 && <div role="note" style={NOTE("warn")}>
            Lignes d'options à remettre en ordre ({nbARanger(cur)}) : doublon, ligne vide en trop ou option choisie sans ligne. Les choix de la configuration ne changent pas.
            {canEdit && !cur.verrou && <button type="button" style={lnk()} onClick={async () => { const r = await appliquerConfig(cur, choixEffOf(cur)); if (typeof r === "string") notify(r, true); }}>Remettre en ordre</button>}
            {cur.verrou && <span style={{ fontWeight: 400 }}>Déverrouillez la configuration pour les remettre en ordre.</span>}</div>}
          {optEtats[cur.id] && !aPreciser(cur).length && !nbARanger(cur) && <div role="status" style={{ display: "flex", alignItems: "center", gap: 6, color: T.emerald600, fontSize: FZF.sm, fontWeight: 600, margin: "4px 0" }}>
            <NavIcon name="check" size={14} />Options précisées : aucune option à définir.</div>}
          {canEdit && !cur.verrou && !brouillon && missStd.length > 0 && <div role="note" style={NOTE()} title={missStd.map(scN).join(", ")}>
            {missStd.length > 1 ? missStd.length + " scopes du modèle absents de la fiche" : "Scope du modèle absent de la fiche : " + scN(missStd[0])}<button type="button" style={lnk()} onClick={() => completeStd(cur)}>{missStd.length > 1 ? "Les ajouter" : "L'ajouter"}</button></div>}
          <div style={{ fontSize: FZF.sm, color: T.ink700, margin: "2px 0 10px", fontVariantNumeric: "tabular-nums" }}>
            {L.length ? <>{pl(L.length, "ligne")} · {done ? pl(done, "livrée") : "aucune livrée"} · {todo ? pl(todo, "commande") + " à passer" : "aucune commande à passer"}{soon ? <>, dont <span style={{ color: T.amber600 }}>{soon} sous 14 j</span></> : null}{late ? <> · <span style={{ color: T.red600 }}>{late} en retard</span></> : null}{cfg ? <> · <span style={{ color: T.red600 }}>{cfg} à configurer</span></> : null}</> : "Aucune ligne pour l'instant."}
          </div>
          {vue === "cartes" ? renderCartes(cur, tree(L)) : vue === "scopes" ? renderScopes(cur, tree(L)) : vue === "gantt" ? renderGantt(cur, tree(L)) : renderTableau(cur, tree(L))}
        </section>); })()
        : <section style={{ ...CARD(), flex: "1 1 360px", minWidth: 0, color: T.ink500, fontSize: FZF.sm }}>Sélectionnez ou créez une fiche machine.</section>}
    </div>}

    {tab === "synthese" && (() => {
      // Synthèse Appro : toutes les lignes des fiches, par scope. Catégorie : à commander (statut « Cde à passer »), à livrer (commandé, pas livré,
      // ou non conforme), livrée. Le tableau de résumé suit la recherche ; le détail suit aussi le filtre de statut et le scope choisi.
      const catOf = l => (l.st.statut === "livre" ? "livree" : l.st.statut === "apasser" ? "commander" : "livrer");
      const q = low(synQ), retard = l => l.st.k === "late" || l.st.k === "nc";
      const base = allLines.filter(l => l.fiche && (!q || [l.fiche.machine, l.fiche.projet, l.refEff, l.desEff, l.four && l.four.nom, l.poNum].some(x => low(x).includes(q))));
      const scopeOf = l => up(l.famEff) || "SANS SCOPE";
      const parScope = {}; base.forEach(l => { (parScope[scopeOf(l)] = parScope[scopeOf(l)] || []).push(l); });
      const scopes = Object.keys(parScope).sort((a, b) => scIdx(a) - scIdx(b) || cmpNat(a, b));
      const cnt = L => { const c = { n: L.length, cmd: 0, cmdR: 0, liv: 0, livR: 0, ok: 0, avance: 0, prochaine: "" };
        L.forEach(l => { const k = catOf(l); if (k === "commander") { c.cmd++; if (retard(l)) c.cmdR++; if (l.st.auPlusTard && (!c.prochaine || l.st.auPlusTard < c.prochaine)) c.prochaine = l.st.auPlusTard; }
          else if (k === "livrer") { c.liv++; if (retard(l)) c.livR++; else if (l.avJ > 0) c.avance++; } else c.ok++; }); return c; };
      const tot = cnt(base), keep = l => synF === "tout" || catOf(l) === synF;
      const echeance = l => (catOf(l) === "commander" ? l.st.auPlusTard : l.st.prevue || l.st.cible) || "9999";
      // v766 (maquette v766, choix C) : un seul tableau groupé par scope ; la ligne du groupe porte ses compteurs
      const flat = scopes.flatMap(s => parScope[s].filter(keep).sort((a, b) => (retard(b) - retard(a)) || echeance(a).localeCompare(echeance(b)) || cmpNat(a.fiche.machine, b.fiche.machine)));
      const grpTxt = s => { const c = cnt(parScope[s]), p = [pl(c.n, "ligne")];
        if (c.cmd) p.push(c.cmdR ? <span key="c" style={{ color: T.red600 }}>{pl(c.cmdR, "commande")} en retard</span> : pl(c.cmd, "commande") + " à passer");
        if (c.liv) p.push(c.livR ? <span key="l" style={{ color: T.red600 }}>{pl(c.livR, "livraison")} en retard</span> : c.liv + " à livrer");
        if (c.avance) p.push(c.avance + " en avance"); if (c.ok) p.push(pl(c.ok, "livrée")); if (c.prochaine) p.push("prochaine commande le " + fd(c.prochaine));
        return p.reduce((o, x, i) => (i ? [...o, " · ", x] : [x]), []); };
      const F = [["tout", "Tout voir", tot.n, 0], ["commander", "À commander", tot.cmd, tot.cmdR], ["livrer", "À livrer", tot.liv, tot.livR], ["livree", "Livrées", tot.ok, 0]];
      return (<section aria-label="Synthèse Appro par scope" style={CARD()}>
          <div style={toolbar}>
            <div role="tablist" aria-label="Lignes affichées" style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
              {F.map(([k, lb, n, r]) => <button key={k} type="button" role="tab" aria-selected={synF === k} onClick={() => setSynF(k)} style={{ border: "none", background: "transparent", padding: "6px 0", minHeight: 32, cursor: "pointer", fontFamily: T.font, fontSize: FZF.sm, fontWeight: synF === k ? 600 : 500, color: synF === k ? T.ink900 : T.ink500, borderBottom: "2px solid " + (synF === k ? T.ink900 : "transparent") }}>
                {lb}<span style={{ marginLeft: 6, fontWeight: r ? 600 : 400, color: r ? T.red600 : T.ink500, fontVariantNumeric: "tabular-nums" }}>{n}</span></button>)}
            </div>
            <span style={{ flex: 1 }} />
            <input type="search" placeholder="Machine, projet, réf., fournisseur, PO" aria-label="Rechercher dans la synthèse" value={synQ} onChange={e => setSynQ(e.target.value)} style={{ ...field(), width: 300, maxWidth: "100%" }} />
          </div>
          <WithColF rows={flat} sortBy={{ ref: l => l.refEff, cde: l => l.st.auPlusTard, cible: l => l.st.cible, prevue: l => l.st.prevue }} getters={{ scope: l => scN(scopeOf(l)), machine: l => l.fiche.machine, four: l => (l.four ? l.four.nom : ""), statut: l => l.st.l }}>{fc => { let prev = null; const grp = !(fc.sort.col && fc.sort.dir); return <><FBar fc={fc} labels={{ scope: "Scope", machine: "Machine", four: "Fournisseur", statut: "Statut" }} />{phone ? <PhList label="Lignes de la synthèse">
            {fc.rows.map(l => { const s2 = l.st, sc = scopeOf(l), head = grp && sc !== prev; prev = sc; const go = canEdit ? () => { setFicheSel(l.fiche.id); setTab("projets"); openLine(l, l.fiche, l.parent); } : undefined;
              const cde = s2.statut === "apasser" ? <span style={{ color: s2.k === "late" ? T.red600 : s2.k === "soon" ? T.amber600 : T.ink900 }}>{fd(s2.auPlusTard)}{s2.auPlusTard && s2.auPlusTard < tIso ? ", " + pl(daysBetween(s2.auPlusTard, tIso), "j") + " de retard" : ""}</span> : <span style={{ color: T.ink500 }}>✓ commandée</span>;
              return <React.Fragment key={l.id}>{head && <li style={{ padding: "8px 2px 0" }}><b style={{ fontWeight: 600, color: T.ink900 }}>{scN(sc)}</b><span style={{ display: "block", color: T.ink500, fontSize: FZF.sm }}>{grpTxt(sc)}</span></li>}
                <PhCard title={l.desEff || l.refEff || "À attribuer"} right={l.fiche.machine} bad={retard(l)} onOpen={go} openLabel={"Ouvrir la ligne " + (l.refEff || "") + " de " + l.fiche.machine}
                  sub={[l.refEff || "réf. à attribuer", l.four ? l.four.nom : "fournisseur à choisir", (l.qte === "" || l.qte == null ? "" : "qté " + l.qte), grp ? "" : scN(sc)].filter(Boolean).join(" · ")}
                  cells={[["Commander avant", cde], ["Livraison cible", fd(s2.cible)], ["PO", l.poNum ? l.poNum + (l.poLig ? " / " + l.poLig : "") : l.regul ? "Sans PO" : "—"],
                    ["Livraison prévue", <span style={{ color: s2.k === "late" && s2.statut !== "apasser" ? T.red600 : l.avJ > 0 ? T.emerald600 : T.ink900 }}>{fd(s2.prevue)}</span>], ["Statut", <><Pill k={s2.k} l={s2.l} /><Ecart l={l} /></>]]} /></React.Fragment>; })}
            {!fc.rows.length && <li style={{ ...empty() }}>{!allLines.some(l => l.fiche) ? "Aucune ligne : créez des fiches machine dans l'onglet Projets." : !base.length ? "Aucune ligne ne correspond à la recherche." : "Aucune ligne"}</li>}</PhList> : <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontVariantNumeric: "tabular-nums" }}>
            <thead><tr><FTh label="Machine" col="machine" fc={fc} style={th()} /><FTh label="Réf. et désignation" col="ref" fc={fc} style={th()} nofilter /><FTh label="Fournisseur" col="four" fc={fc} style={th()} /><th style={th(true)}>Qté</th><FTh label="Cde au plus tard" col="cde" fc={fc} style={th()} nofilter /><FTh label="Liv. cible" col="cible" fc={fc} style={th()} nofilter /><th style={th()}>PO</th><FTh label="Liv. prévue" col="prevue" fc={fc} style={th()} nofilter /><FTh label="Statut" col="statut" fc={fc} style={th()} /><FTh label="Scope" col="scope" fc={fc} style={{ ...th(), width: 1 }} nofilter /></tr></thead>
            <tbody>{fc.rows.map(l => { const s2 = l.st, sc = scopeOf(l), head = grp && sc !== prev; prev = sc; const go = canEdit ? () => { setFicheSel(l.fiche.id); setTab("projets"); openLine(l, l.fiche, l.parent); } : undefined; const bad = retard(l); return (<React.Fragment key={l.id}>
              {head && <tr><td colSpan={10} style={{ ...td(), background: T.surface, paddingTop: 12 }}><b style={{ fontWeight: 600, color: T.ink900 }}>{scN(sc)}</b><span style={{ marginLeft: 10, color: T.ink500, fontSize: FZF.sm }}>{grpTxt(sc)}</span></td></tr>}
              <tr onClick={go} style={{ cursor: go ? "pointer" : "default", height: 36 }}>
                <td style={{ ...td(), fontFamily: T.fontMono, fontWeight: 600, whiteSpace: "nowrap", ...(bad ? { boxShadow: "inset 3px 0 0 " + T.red600 } : null) }}>{l.fiche.machine}</td>
                <td style={td()}><span style={{ fontFamily: T.fontMono, whiteSpace: "nowrap" }}>{l.refEff || <span style={{ fontFamily: T.font, fontWeight: 600, color: T.red600 }}>À attribuer</span>}</span>{l.parent && <span style={{ marginLeft: 6, fontSize: FZF.xs, color: T.ink500 }}>N2</span>} <span style={{ color: T.ink500 }}>{l.desEff || ""}</span></td>
                <td style={{ ...td(), color: l.four ? T.ink700 : T.red600, minWidth: 90, maxWidth: 150, lineHeight: 1.25, overflowWrap: "anywhere" }}>{l.four ? <>{l.four.nom}{l.fourScope && <span style={{ display: "block", fontSize: FZF.xs, color: T.ink500 }}>défaut du scope</span>}</> : "—"}</td>
                <td style={{ ...td(), textAlign: "right" }}>{l.qte === "" || l.qte == null ? "—" : l.qte}</td>
                <td style={{ ...td(), whiteSpace: "nowrap", color: s2.statut === "apasser" ? (s2.k === "late" ? T.red600 : s2.k === "soon" ? T.amber600 : T.ink900) : T.ink500 }}>{s2.statut === "apasser" ? <>{fd(s2.auPlusTard)}{s2.auPlusTard && s2.auPlusTard < tIso ? " · " + pl(daysBetween(s2.auPlusTard, tIso), "j") + " de retard" : ""}</> : "✓ commandée"}</td>
                {dateCell(s2.cible)}
                <td style={{ ...td(), fontFamily: T.fontMono, color: l.poAnnule ? T.red600 : T.ink700, whiteSpace: "nowrap" }}>{l.poNum || (l.regul ? "Sans PO" : "—")}{l.poLig ? <span style={{ color: T.ink500 }}> / {l.poLig}</span> : ""}</td>
                {dateCell(s2.prevue, s2.k === "late" && s2.statut !== "apasser" ? T.red600 : l.avJ > 0 ? T.emerald600 : null)}
                <td style={{ ...td(), whiteSpace: "nowrap" }}><Pill k={s2.k} l={s2.l} /><Ecart l={l} /></td>
                <td style={{ ...td(), color: T.ink500, whiteSpace: "nowrap" }}>{grp ? "" : scN(sc)}</td>
              </tr></React.Fragment>); })}
              {!fc.rows.length && <tr><td colSpan={10} style={empty()}>{!allLines.some(l => l.fiche) ? "Aucune ligne : créez des fiches machine dans l'onglet Projets." : !base.length ? "Aucune ligne ne correspond à la recherche." : synF === "commander" ? "Aucune commande à passer" : synF === "livrer" ? "Aucune livraison attendue" : synF === "livree" ? "Aucune ligne livrée" : "Aucune ligne"}</td></tr>}</tbody>
          </table></div>}</>; }}</WithColF>
      </section>); })()}

    {tab === "transport" && (() => {
      // DEV #13 : transports à organiser, en liste ou en calendrier
      const q = low(trQ), nonGeres = transports.filter(t => !t.gere);
      const base = transports.filter(t => (trNonGere ? !t.gere : t.gere) && (trSansPo || t.dispo || t.statut !== "aplanifier")
        && (!q || [t.machine, t.projet, t.l.refEff, t.l.desEff, t.l.four.nom, t.l.poNum].some(x => low(x).includes(q))));
      const garde = t => trF === "tous" || (trF === "encours" ? t.statut !== "livre" : t.statut === trF);
      const ech = t => t.dispo || t.puMax || "9999";
      const list = base.filter(garde).sort((a, b) => ech(a).localeCompare(ech(b)) || cmpNat(a.machine, b.machine) || cmpNat(a.l.refEff, b.l.refEff));
      const nb = s => base.filter(t => t.statut === s).length, nbAlerte = base.filter(t => t.statut === "aplanifier" && (t.k === "soon" || t.k === "late")).length;
      const sansPo = transports.filter(t => t.gere && !t.dispo && t.statut === "aplanifier").length;
      return (<section aria-label="Transport" style={CARD()}>
        <div style={toolbar}>
          <div role="tablist" aria-label="Statut des transports affichés" style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
            {[["encours", "En cours", base.filter(t => t.statut !== "livre").length], ["aplanifier", "À planifier", nb("aplanifier")], ["planifie", "Planifiés", nb("planifie")], ["livre", "Livrés", nb("livre")], ["tous", "Tous", base.length]].map(([k, lb, n]) => <button key={k} type="button" role="tab" aria-selected={trF === k} onClick={() => setTrF(k)} style={{ border: "none", background: "transparent", padding: "6px 0", minHeight: 32, cursor: "pointer", fontFamily: T.font, fontSize: FZF.sm, fontWeight: trF === k ? 600 : 500, color: trF === k ? T.ink900 : T.ink500, borderBottom: "2px solid " + (trF === k ? T.ink900 : "transparent") }}>
              {lb}<span style={{ marginLeft: 6, fontWeight: k === "aplanifier" && nbAlerte ? 600 : 400, color: k === "aplanifier" && nbAlerte ? T.red600 : T.ink500, fontVariantNumeric: "tabular-nums" }}>{n}</span></button>)}
          </div>
          <span style={{ flex: 1 }} />
          <input type="search" placeholder="Machine, projet, réf., fournisseur, PO" aria-label="Rechercher dans les transports" value={trQ} onChange={e => setTrQ(e.target.value)} style={{ ...field(), width: 260, maxWidth: "100%" }} />
          <div role="group" aria-label="Affichage des transports" style={{ display: "inline-flex", border: "1px solid " + T.line, borderRadius: 8, overflow: "hidden" }}>
            <button type="button" aria-pressed={trVue === "liste"} style={segBtn(trVue === "liste")} onClick={() => setTrVue("liste")}>Liste</button>
            <button type="button" aria-pressed={trVue === "calendrier"} style={{ ...segBtn(trVue === "calendrier"), borderLeft: "1px solid " + T.line }} onClick={() => setTrVue("calendrier")}>Calendrier</button>
          </div>
          {trVue === "calendrier" && !(phone && !trFrise) && <div role="group" aria-label="Échelle du calendrier" style={{ display: "inline-flex", border: "1px solid " + T.line, borderRadius: 8, overflow: "hidden" }}>
            <button type="button" aria-pressed={trEch === "jours"} style={segBtn(trEch === "jours")} onClick={() => setTrEch("jours")}>Jours</button>
            <button type="button" aria-pressed={trEch === "semaines"} style={{ ...segBtn(trEch === "semaines"), borderLeft: "1px solid " + T.line }} onClick={() => setTrEch("semaines")}>Semaines</button>
          </div>}
          <AchMore label="Autres affichages des transports" items={[{ label: (trSansPo ? "Masquer" : "Afficher") + " les composants sans PO (" + sansPo + ")", onClick: () => setTrSansPo(x => !x) },
            { label: trNonGere ? "Revenir aux transports gérés" : "Voir les transports non gérés (" + nonGeres.length + ")", onClick: () => setTrNonGere(x => !x) }]} />
        </div>
        {nbAlerte > 0 && <div role="note" style={NOTE("warn")}>{nbAlerte > 1 ? nbAlerte + " transports à organiser sous 7 j ou en retard" : "1 transport à organiser sous 7 j ou en retard"}</div>}
        {trSansPo && <div role="note" style={NOTE()}>Composants sans PO affichés<button type="button" style={lnk()} onClick={() => setTrSansPo(false)}>Les masquer</button></div>}
        {trNonGere && <div role="note" style={NOTE()}>Composants pour lesquels Enogia ne gère pas le transport sur cette fiche : le LT transport ne s'y applique pas. « Gérer » les remet dans le suivi.<button type="button" style={lnk()} onClick={() => setTrNonGere(false)}>Revenir aux transports gérés</button></div>}
        {!list.length ? <div style={{ color: T.ink500, fontSize: FZF.sm, padding: 18, textAlign: "center" }}>{!transports.length ? "Aucun transport à suivre : renseignez le LT transport des fournisseurs dont Enogia organise le transport (onglet Fournisseurs)." : trNonGere ? "Aucun transport non géré." : "Aucun transport avec ces filtres." + (sansPo && !trSansPo ? " Cochez « Composants sans PO » pour voir ceux dont la PO n'est pas encore passée." : "")}</div>
          : trVue === "calendrier" ? <>
            {!(phone && !trFrise) && <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: FZF.xs, color: T.ink700, marginBottom: 8, alignItems: "center" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><span style={{ width: 22, height: 10, borderRadius: 4, background: T.surfaceAlt, border: "1px solid " + T.ink700 }} />Transport : pick-up possible → arrivée au plus tôt</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><span style={{ width: 2, height: 12, background: T.amber600 }} />Pick-up au plus tard</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><span style={{ width: 2, height: 12, background: T.ink900 }} />Livraison attendue (fiche)</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><span style={{ width: 10, height: 10, borderRadius: 999, background: T.emerald600 }} />Livraison prévue (planifié)</span>
              <span>Couleur de la barre : rouge = arrivée après la date attendue, ambre = à organiser sous 7 j, vert = planifié, gris = à venir ou livré.</span>
            </div>}
            {phone && !trFrise ? <TransportAgenda items={list} tIso={tIso} onOpen={openTransport} onFrise={() => setTrFrise(true)} /> : <TransportCalendrier items={list} tIso={tIso} echelle={trEch} onOpen={openTransport} />}</>
          : <WithColF rows={list} sortBy={{ dispo: t => t.dispo, tot: t => t.auPlusTot, pu: t => t.puMax, att: t => t.attendue }} getters={{ machine: t => t.machine, four: t => t.l.four.nom, statut: t => TR_LABEL[t.statut] }}>{fc => <><FBar fc={fc} labels={{machine: "Machine", four: "Fournisseur", statut: "Statut transport"}} />{phone ? <PhList label="Transports">
            {fc.rows.map(t => { const l = t.l, late = t.k === "late", tone = TONE()[t.k] || TONE().todo;
              return <PhCard key={t.id} title={l.desEff || l.refEff || scN(l.famEff) || "—"} right={t.machine} bad={late} sub={[l.refEff, l.four.nom, l.poNum ? "PO " + l.poNum + (l.poLig ? " / " + l.poLig : "") : "sans PO"].filter(Boolean).join(" · ")}
                onOpen={canEdit && !t.gere ? undefined : () => openTransport(t)} openLabel={(canEdit ? "Modifier" : "Voir") + " le transport de " + (l.refEff || l.famEff) + ", " + t.machine}
                cells={[["Pick-up", <>{t.dispo ? (t.dispo <= tIso ? "possible depuis le " : "possible le ") + fd(t.dispo) : "date de la PO inconnue"}<span style={{ display: "block", fontSize: FZF.xs, color: t.statut === "aplanifier" && t.puMax && t.puMax < tIso ? T.red600 : T.ink500 }}>au plus tard le {fd(t.puMax)}</span></>],
                  ["Arrivée", <span style={{ color: late && t.statut === "aplanifier" ? T.red600 : T.ink900 }}>{t.auPlusTot ? "au plus tôt le " + fd(t.auPlusTot) : "—"}<span style={{ display: "block", fontSize: FZF.xs, color: T.ink500 }}>attendue le {fd(t.attendue)}</span></span>],
                  ["Livraison prévue", t.statut === "aplanifier" ? "—" : <span style={{ color: tone.ink === T.red600 ? T.red600 : T.ink900 }}>{fd(t.prevue)}</span>],
                  ["Statut", <span style={{ color: late ? T.red600 : T.ink900 }}>{TR_LABEL[t.statut]}{t.info !== TR_LABEL[t.statut] ? <span style={{ display: "block", fontSize: FZF.xs, color: late ? T.red600 : T.ink500 }}>{t.info}</span> : null}</span>]]}
                actions={canEdit ? (t.gere ? <select value={t.statut} aria-label={"Statut du transport de " + (l.refEff || l.famEff) + ", " + t.machine} onChange={e => setTrStatut(t, e.target.value)} style={{ ...field(), width: "auto", minHeight: 44 }}>{TR_ST.map(([v, lb]) => <option key={v} value={v}>{lb}</option>)}</select>
                  : <button type="button" style={{ ...gbtn(), minHeight: 44 }} onClick={() => saveTransport(t.id, { transportNonGere: false })}>Gérer</button>) : null} />; })}</PhList> : <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontVariantNumeric: "tabular-nums" }}>
            <thead><tr><FTh label="Machine" col="machine" fc={fc} style={th()} /><FTh label="Composant et fournisseur" col="four" fc={fc} style={th()} /><th style={th()}>PO</th><FTh label="Pick-up" col="dispo" fc={fc} style={th()} nofilter />
              <FTh label="Arrivée" col="tot" fc={fc} style={th()} nofilter /><FTh label="Statut" col="statut" fc={fc} style={th()} /><th style={th()}>Livraison prévue</th><th style={th()}><span style={SR}>Actions</span></th></tr></thead>
            <tbody>{fc.rows.map(t => { const l = t.l, tone = TONE()[t.k] || TONE().todo, late = t.k === "late"; return (
              <tr key={t.id} style={{ height: 36 }}>
                <td style={{ ...td(), fontFamily: T.fontMono, fontWeight: 600, whiteSpace: "nowrap", ...(late || (t.statut === "aplanifier" && t.k === "soon") ? { boxShadow: "inset 3px 0 0 " + (late ? T.red600 : T.amber600) } : null) }}>{t.machine}</td>
                <td style={{ ...td(), minWidth: 160 }}><span style={{ fontFamily: T.fontMono, fontWeight: 600 }}>{l.refEff || "—"}</span>{l.parentId ? <span style={{ marginLeft: 6, fontSize: FZF.xs, color: T.ink500 }}>N2</span> : null}
                  <span style={{ display: "block", fontSize: FZF.xs, color: T.ink500 }}>{[l.desEff || scN(l.famEff) || "—", l.four.nom].join(" · ")}</span></td>
                <td style={{ ...td(), fontFamily: T.fontMono, whiteSpace: "nowrap", color: T.ink700 }}>{l.poNum ? <>{l.poNum}{l.poLig ? <span style={{ color: T.ink500 }}> / {l.poLig}</span> : null}</> : <span style={{ fontFamily: T.font, fontSize: FZF.xs, color: T.ink500 }}>sans PO</span>}</td>
                <td style={{ ...td(), lineHeight: 1.35 }} title={"Délai de transport : " + t.lt + " j ouvrés"}>{t.dispo ? (t.dispo <= tIso ? "possible depuis le " : "possible le ") + fd(t.dispo) : <span style={{ color: T.ink500 }}>date de la PO inconnue</span>}
                  <span style={{ display: "block", fontSize: FZF.xs, color: t.statut === "aplanifier" && t.puMax && t.puMax < tIso ? T.red600 : T.ink500 }}>au plus tard le {fd(t.puMax)}</span></td>
                <td style={{ ...td(), lineHeight: 1.35, color: late && t.statut === "aplanifier" ? T.red600 : T.ink900 }}>{t.auPlusTot ? "au plus tôt le " + fd(t.auPlusTot) : "—"}
                  <span style={{ display: "block", fontSize: FZF.xs, color: T.ink500 }}>attendue le {fd(t.attendue)}</span></td>
                <td style={{ ...td(), whiteSpace: "nowrap" }}>
                  {canEdit && t.gere ? <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>{late ? <span aria-hidden="true" style={{ display: "inline-flex", color: T.red600, flexShrink: 0 }}><NavIcon name="clock" size={12} /></span> : null}<span aria-hidden="true" style={{ display: late ? "none" : undefined, width: 7, height: 7, borderRadius: "50%", background: t.statut === "livre" ? T.ink500 : t.statut === "planifie" ? T.emerald600 : late ? T.red600 : t.k === "soon" ? T.amber600 : T.ink500 }} />
                    <select value={t.statut} aria-label={"Statut du transport de " + (l.refEff || l.famEff) + ", " + t.machine} onChange={e => setTrStatut(t, e.target.value)} style={{ border: "none", background: "transparent", color: T.ink900, fontFamily: T.font, fontSize: FZF.sm, padding: "4px 0", minHeight: 28, cursor: "pointer" }}>{TR_ST.map(([v, lb]) => <option key={v} value={v}>{lb}</option>)}</select></span>
                    : <span style={{ color: T.ink700 }}>{TR_LABEL[t.statut]}</span>}
                  {t.info !== TR_LABEL[t.statut] && <span style={{ display: "block", fontSize: FZF.xs, color: late ? T.red600 : T.ink500 }}>{t.info}</span>}</td>
                <td style={{ ...td(), whiteSpace: "nowrap" }}>{t.statut === "aplanifier" ? <span style={{ color: T.ink500 }}>—</span> : <span style={{ color: tone.ink === T.red600 ? T.red600 : T.ink900 }}>{fd(t.prevue)}</span>}
                  {t.ecart != null && t.statut !== "livre" && <span style={{ display: "block", fontSize: FZF.xs, color: t.ecart > 0 ? T.red600 : t.prevue > t.cible ? T.amber600 : T.emerald600 }}>{t.ecart > 0 ? t.ecart + " j après l'attendue" : t.ecart === 0 ? "le jour attendu" : -t.ecart + " j avant l'attendue"}</span>}</td>
                <td style={{ ...td(), whiteSpace: "nowrap", textAlign: "right" }}>
                  {canEdit && !t.gere ? <button type="button" style={gbtn()} onClick={() => saveTransport(t.id, { transportNonGere: false })}>Gérer</button>
                    : <button type="button" style={gbtn()} onClick={() => openTransport(t)}>{canEdit ? "Modifier" : "Détail"}</button>}</td>
              </tr>); })}</tbody>
          </table></div>}</>}</WithColF>}
        <details style={{ fontSize: FZF.sm, color: T.ink500, marginTop: 10 }}><summary style={{ cursor: "pointer", color: T.ink700, minHeight: 24 }}>Règle de calcul</summary>
          Composants dont Enogia organise le transport (fournisseur avec un délai de transport). Pick-up possible = date de livraison de la PO chez le fournisseur ; arrivée au plus tôt = pick-up + délai de transport en jours ouvrés ; pick-up au plus tard = livraison attendue (date de besoin de la fiche) − délai de transport.</details>
      </section>); })()}

    {tab === "po" && (() => { const s = low(qPo);
      // DEV #13 : recherche aussi sur les projets de la PO ; filtre par projet (une PO à plusieurs projets apparaît sous chacun)
      const projPo = uniq(poList.flatMap(projetsOfPo)).sort(cmpNat);
      const list = poList.filter(p => (!poProj || poDeProjet(p, poProj)) && (!s || low(p.numero).includes(s) || low(fourOfPo(p).nom).includes(s) || low(p.fournisseur).includes(s) || projetsOfPo(p).some(t => low(t).includes(s)))).sort((a, b) => cmpNat(a.numero, b.numero) || String(a.dateLivraison || "9").localeCompare(String(b.dateLivraison || "9")) || cmpNat(a.ligne, b.ligne));
      const shown = list.slice(0, poLimit);
      return (<section aria-label="PO" style={CARD()}>
        <div role="status" style={{ ...NOTE(sync.etat === "erreur" && !demandeEnCours ? "bad" : ""), margin: "0 0 10px", fontVariantNumeric: "tabular-nums" }}>
          <b style={{ color: T.ink900 }}>Odoo</b>
          <span style={{ flex: 1, minWidth: 200 }}>{odooPret ? syncTexte() : "Connexion non configurée" + (owner || canEdit ? " : voir Réglages." : " : à faire par le propriétaire de la page.")}</span>
          {canEdit && odooPret && <button type="button" style={lnk()} disabled={demandeEnCours || sync.etat === "en_cours"} title={demandeEnCours || sync.etat === "en_cours" ? "Synchronisation en cours" : undefined} onClick={demanderSync}>Synchroniser maintenant</button>}
        </div>
        <div style={toolbar}>
          <input type="search" placeholder="N° de PO, fournisseur ou projet" aria-label="Filtrer par n° de PO, fournisseur ou projet" value={qPo} onChange={e => { setQPo(e.target.value); setPoLimit(PAGE); }} style={{ ...field(), width: 260, maxWidth: "100%" }} />
          <select value={poProj} aria-label="Projet" onChange={e => { setPoProj(e.target.value); setPoLimit(PAGE); }} style={{ ...field(), width: "auto" }}>
            <option value="">Tous les projets</option>{projPo.map(x => <option key={x} value={x}>{x}</option>)}</select>
          <span style={{ fontSize: FZF.sm, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{list.length ? (shown.length === list.length ? pl(list.length, "ligne") : shown.length + " lignes affichées sur " + list.length) : ""}</span>
        </div>
        <WithColF rows={list} sortBy={{ num: p => p.numero, cde: p => p.dateCommande, liv: p => p.dateLivraison }} getters={{ four: p => fourOfPo(p).nom, statut: p => (p.annule ? "Annulée dans Odoo" : ST_LABEL[p.statut]), projet: p => projetsOfPo(p), source: p => (p.source === "odoo" ? "Odoo" : "Saisie") }}>{fc => <><FBar fc={fc} labels={{four: "Fournisseur", statut: "Statut PO", projet: "Projet", source: "Source"}} />{phone ? <PhList label="Lignes de PO">
          {fc.rows.slice(0, poLimit).map(p => { const lateLiv = p.statut !== "livre" && p.dateLivraison && p.dateLivraison < tIso, a = affects[p.id], pq = num(p.qte), plein = poPlein(p), fo = fourOfPo(p);
            return <PhCard key={p.id} title={p.designation || p.ref || "—"} right={p.numero + (p.ligne ? " / " + p.ligne : "")} muted={plein} bad={lateLiv && !plein} onOpen={canEdit ? () => openPo(p) : undefined} openLabel={"Modifier la ligne " + p.ligne + " du PO " + p.numero}
              sub={[p.ref, (fo.nom || "fournisseur inconnu") + (!fo.relie ? " (non relié)" : ""), pq == null ? "" : "qté " + pq].filter(Boolean).join(" · ")}
              cells={[["Commande", fd(p.dateCommande)], ["Livraison", <span style={{ color: lateLiv ? T.red600 : T.ink900 }}>{fd(p.dateLivraison)}{lateLiv ? ", " + pl(daysBetween(p.dateLivraison, tIso), "j") + " de retard" : ""}</span>],
                ["Statut", <span style={{ color: p.annule ? T.red600 : T.ink900 }}>{p.annule ? "Annulée dans Odoo" : ST_LABEL[p.statut] || "—"}</span>], ["Projet", projetsOfPo(p).join(", ") || "—"],
                ["Affectée / qté", (a ? a.qte + " / " + (pq == null ? "—" : pq) : "—") + (plein ? " · complète" : "")], ["Source", p.source === "odoo" ? "Odoo" : "Saisie"]]} />; })}
          {!list.length && <li style={empty()}>{poList.length ? "Aucun PO ne correspond à cette recherche ou à ce projet." : "Aucune ligne de PO."}</li>}</PhList> : <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontVariantNumeric: "tabular-nums" }}>
          <thead><tr><FTh label="N° PO" col="num" fc={fc} style={th()} nofilter /><th style={th()}>Ligne</th><th style={th()}>Référence</th><th style={th()}>Désignation</th><FTh label="Fournisseur" col="four" fc={fc} style={th()} /><th style={th(true)}>Qté</th><FTh label="Commande" col="cde" fc={fc} style={th()} nofilter /><FTh label="Livraison" col="liv" fc={fc} style={th()} nofilter /><FTh label="Statut PO" col="statut" fc={fc} style={th()} /><FTh label="Projet" col="projet" fc={fc} style={th()} /><FTh label="Source" col="source" fc={fc} style={th()} /><th style={th(true)}>Affectée / qté</th></tr></thead>
          <tbody>{fc.rows.slice(0, poLimit).map(p => { const lateLiv = p.statut !== "livre" && p.dateLivraison && p.dateLivraison < tIso, a = affects[p.id], pq = num(p.qte), plein = poPlein(p);
            const c = (x, col) => ({ ...td(), ...x, color: plein ? T.ink500 : col || T.ink900 }); return (
            <tr key={p.id} onClick={canEdit ? () => openPo(p) : undefined} style={{ cursor: canEdit ? "pointer" : "default", height: 36, background: "transparent" }}>
              <td style={c({ fontFamily: T.fontMono, fontWeight: 600, whiteSpace: "nowrap" })}>{p.numero}</td><td style={c({ fontFamily: T.fontMono })}>{p.ligne}</td>
              <td style={c({ fontFamily: T.fontMono }, T.ink700)}>{p.ref || "—"}</td><td style={c()}>{p.designation || "—"}</td>
              {(() => { const fo = fourOfPo(p); return <td style={c({ whiteSpace: "nowrap" }, T.ink700)} title={fo.src === "article" ? "Pas de fournisseur sur la ligne de PO : celui de l'article." : !fo.relie ? "Nom inconnu dans l'onglet Fournisseurs : ajoutez-le en « Nom dans Odoo »." : undefined}>
                {fo.nom || "—"}{fo.src === "article" && <span style={{ marginLeft: 6, fontSize: FZF.xs, color: T.ink500 }}>(article)</span>}{!fo.relie && <span style={{ marginLeft: 6, fontSize: FZF.xs, fontWeight: 600, color: plein ? T.ink500 : T.amber600 }}>non relié</span>}</td>; })()}
              <td style={c({ textAlign: "right" })}>{pq == null ? "—" : pq}</td>
              <td style={c({ whiteSpace: "nowrap" }, T.ink700)}>{fd(p.dateCommande)}</td><td style={c({ whiteSpace: "nowrap", ...(lateLiv && !plein ? { boxShadow: "inset 3px 0 0 " + T.red600 } : null) }, lateLiv ? T.red600 : null)}>{fd(p.dateLivraison)}{lateLiv && <span style={{ display: "block", fontSize: FZF.xs }}>{pl(daysBetween(p.dateLivraison, tIso), "j")} de retard</span>}</td>
              <td style={c({ whiteSpace: "nowrap", fontWeight: p.annule ? 600 : 400 }, p.annule ? T.red600 : p.statut === "livre" ? T.ink500 : T.ink700)}>{p.annule ? "Annulée dans Odoo" : ST_LABEL[p.statut] || "—"}</td>
              <td style={c({ fontFamily: T.fontMono }, T.ink700)}>{projetsOfPo(p).join(", ") || "—"}</td>
              <td style={c({ fontSize: FZF.xs }, T.ink500)}>{p.source === "odoo" ? "Odoo" : "Saisie"}</td>
              <td style={c({ textAlign: "right", whiteSpace: "nowrap", fontWeight: a ? 600 : 400 }, a && pq != null && a.qte > pq ? T.amber600 : T.ink700)} title={a ? a.lines.map(x => x.machine + " " + x.ref + " × " + x.qte).join(", ") : undefined}>
                {a ? a.qte + " / " + (pq == null ? "—" : pq) : "—"}{plein && <span style={{ marginLeft: 6, fontSize: FZF.xs }}>complète</span>}</td>
            </tr>); })}
            {!list.length && <tr><td colSpan={12} style={empty()}>{poList.length ? "Aucun PO ne correspond à cette recherche ou à ce projet." : odooPret ? "Aucune ligne de PO. Lancez une synchronisation Odoo." : "Aucune ligne de PO. Configurez Odoo dans Réglages, ou ajoutez-les avec « ＋ Ligne de PO »."}</td></tr>}</tbody>
        </table></div>}</>}</WithColF>
        {list.length > shown.length && <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
          <button type="button" style={btn(false)} onClick={() => setPoLimit(n => n + PAGE)}>Afficher {Math.min(PAGE, list.length - shown.length)} de plus</button>
          {list.length <= 500 && <button type="button" style={btn(false)} onClick={() => setPoLimit(list.length)}>Tout afficher</button>}
        </div>}
      </section>); })()}

    {tab === "fournisseurs" && (() => { const s = low(qFour), list = Object.values(S.fournisseurs).filter(f => !s || low(f.nom).includes(s)).sort((a, b) => cmpNat(a.nom, b.nom));
      const ltInput = (f, k, lab) => canEdit
        ? <input key={f.id + k + String(f[k])} type="number" min={0} defaultValue={f[k] == null ? "" : f[k]} aria-label={lab + " de " + f.nom}
          onBlur={e => { const val = e.target.value === "" ? "" : Math.max(0, Number(e.target.value) || 0); if (String(val) !== String(f[k] == null ? "" : f[k])) put("fournisseurs", f.id, { ...S.fournisseurs[f.id], [k]: val }); }}
          onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }} style={{ ...field(), width: 90, textAlign: "right", fontVariantNumeric: "tabular-nums" }} />
        : (num(f[k]) == null ? "—" : f[k] + " j");
      return (<section aria-label="Fournisseurs" style={CARD()}>
        <div style={toolbar}>
          <input type="search" placeholder="Rechercher un fournisseur" aria-label="Rechercher un fournisseur" value={qFour} onChange={e => setQFour(e.target.value)} style={{ ...field(), width: 260 }} />
          <span style={{ fontSize: FZF.sm, color: T.ink500 }}>{pl(Object.keys(S.fournisseurs).length, "fournisseur")}</span>
        </div>
        {phone ? <PhList label="Fournisseurs">{list.map(f => { const a = num(f.ltJ), b = num(f.ltTransportJ);
          return <PhCard key={f.id} title={f.nom} sub={f.nomOdoo ? "Odoo : " + f.nomOdoo : ""}
            cells={[["LT fournisseur", ltInput(f, "ltJ", "LT fournisseur")], ["LT transport", ltInput(f, "ltTransportJ", "LT transport")], ["LT total", a == null ? "—" : (a + (b || 0)) + " j"], ["Lignes en cours", allLines.filter(l => l.four && l.four.id === f.id && l.st.k !== "done").length]]}
            actions={canEdit ? <button type="button" style={{ ...gbtn(), minHeight: 44 }} onClick={() => openFour(f)}>Modifier</button> : null} />; })}
          {!list.length && <li style={empty()}>{Object.keys(S.fournisseurs).length ? "Aucun fournisseur ne correspond." : "Aucun fournisseur. Ajoutez-les avec « ＋ Fournisseur »."}</li>}</PhList>
        : <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontVariantNumeric: "tabular-nums" }}>
          <thead><tr><th style={th()}>Nom du fournisseur</th><th style={th(true)}>LT fournisseur</th><th style={th(true)}>LT transport</th><th style={th(true)}>LT total</th><th style={th(true)}>Lignes en cours</th><th style={th()}><span style={SR}>Actions</span></th></tr></thead>
          <tbody>{list.map(f => { const a = num(f.ltJ), b = num(f.ltTransportJ); return (
            <tr key={f.id} style={{ height: 36 }}>
              <td style={{ ...td(), fontWeight: 600 }}>{f.nom}{f.nomOdoo && <span style={{ display: "block", fontWeight: 400, fontSize: FZF.xs, color: T.ink500 }}>Odoo : {f.nomOdoo}</span>}</td>
              <td style={{ ...td(), textAlign: "right" }}>{ltInput(f, "ltJ", "LT fournisseur")}</td>
              <td style={{ ...td(), textAlign: "right" }}>{ltInput(f, "ltTransportJ", "LT transport")}</td>
              <td style={{ ...td(), textAlign: "right", color: T.ink700 }}>{a == null ? "—" : (a + (b || 0)) + " j"}</td>
              <td style={{ ...td(), textAlign: "right", color: T.ink700 }}>{allLines.filter(l => l.four && l.four.id === f.id && l.st.k !== "done").length}</td>
              <td style={{ ...td(), textAlign: "right" }}>{canEdit && <button type="button" style={gbtn()} onClick={() => openFour(f)}>Modifier</button>}</td>
            </tr>); })}
            {!list.length && <tr><td colSpan={6} style={empty()}>{Object.keys(S.fournisseurs).length ? "Aucun fournisseur ne correspond." : "Aucun fournisseur. Ajoutez-les avec « ＋ Fournisseur »."}</td></tr>}</tbody>
        </table></div>}
      </section>); })()}

    {tab === "articles" && (() => { const s = low(qArt);
      const list = arts.filter(a => (voirInactifs || isActif(a)) && (!s || low(a.ref).includes(s) || low(a.refArt).includes(s) || low(a.designation).includes(s) || low(a.familleOrc).includes(s)))
        .filter(a => typeArt === "tous" || (typeArt === "orc") === isOrc(a))
        .sort((a, b) => (isOrc(b) ? 1 : 0) - (isOrc(a) ? 1 : 0) || scIdx(a.famille) - scIdx(b.famille) || cmpNat(a.famille, b.famille) || cmpNat(a.ref, b.ref));
      const shown = list.slice(0, artLimit), nIn = arts.filter(a => !isActif(a)).length;
      return (<section aria-label="Articles" style={CARD()}>
        <div style={toolbar}>
          <input type="search" placeholder="Référence ou désignation" aria-label="Rechercher un article" value={qArt} onChange={e => { setQArt(e.target.value); setArtLimit(50); }} style={{ ...field(), width: 260 }} />
          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: FZF.sm, color: T.ink700, minHeight: 28, cursor: "pointer" }}>
            <input type="checkbox" checked={voirInactifs} onChange={e => setVoirInactifs(e.target.checked)} style={{ width: 16, height: 16 }} />Afficher les inactifs ({nIn})</label>
          <select aria-label="Type d'article" value={typeArt} onChange={e => { setTypeArt(e.target.value); setArtLimit(50); }} style={{ ...field(), width: "auto" }}>
            <option value="tous">Tous les types</option><option value="achat">Achat</option><option value="orc">Machine ORC</option></select>
          <span style={{ fontSize: FZF.sm, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{shown.length} sur {list.length}</span>
          <span style={{ flex: 1 }} />
          {canEdit && <AchMore label="Autres actions sur les articles" items={[{ label: "Importer depuis Excel", onClick: () => setImp("articles") }]} />}
        </div>
        <WithColF rows={list} sortBy={{ ref: c => c.refArt, des: c => c.designation }} getters={{ type: c => (isOrc(c) ? "Machine ORC" : "Achat"), fam: c => (isOrc(c) ? c.familleOrc : ""), scope: c => (isOrc(c) ? "" : c.famille), four: c => (isOrc(c) ? "" : (S.fournisseurs[c.fournisseurId] || {}).nom), actif: c => (isActif(c) ? "Oui" : "Non") }}>{fc => <><FBar fc={fc} labels={{type: "Type", fam: "Famille ORC", scope: "Scope", four: "Fournisseur", actif: "Actif"}} />{phone ? <PhList label="Articles">
          {fc.rows.slice(0, artLimit).map(c => { const off = !isActif(c), k = kidsOf(c).length;
            return <PhCard key={c.id} title={c.designation || c.refArt || "—"} right={c.refArt || "—"} muted={off} onOpen={canEdit ? () => openComp(c) : undefined} openLabel={"Modifier l'article " + (c.refArt || c.designation || "")}
              sub={(isOrc(c) ? ["Machine ORC", c.familleOrc || "famille à renseigner"] : ["Achat", c.famille, (S.fournisseurs[c.fournisseurId] || {}).nom]).filter(Boolean).join(" · ")}
              cells={[["Version", c.version || "—"], ["Option", optionOf(c.refArt) || "—"], !isOrc(c) && ["LT article", num(c.delaiJ) > 1 ? c.delaiJ + " j" : "frs"], ["Nomenclature", k ? k + " comp." : "—"], ["Actif", off ? "Non" : "Oui"]]} />; })}
          {!list.length && <li style={empty()}>{arts.length ? "Aucun article ne correspond." : "Aucun article. Ajoutez-les avec « ＋ Article »."}</li>}</PhList> : <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontVariantNumeric: "tabular-nums" }}>
          <thead><tr><FTh label="Réf Enogia" col="ref" fc={fc} style={th()} nofilter /><th style={th()}>Option</th><th style={th()}>Version</th><th style={th()}>Clé (réf + version)</th><FTh label="Désignation" col="des" fc={fc} style={th()} nofilter /><FTh label="Type" col="type" fc={fc} style={th()} /><FTh label="Famille ORC" col="fam" fc={fc} style={th()} /><FTh label="Scope" col="scope" fc={fc} style={th()} /><FTh label="Fournisseur" col="four" fc={fc} style={th()} /><th style={th(true)}>LT article</th><FTh label="Actif" col="actif" fc={fc} style={th()} /><th style={th(true)}>Nomenclature</th></tr></thead>
          <tbody>{fc.rows.slice(0, artLimit).map(c => { const off = !isActif(c), k = kidsOf(c).length; return (
            <tr key={c.id} onClick={canEdit ? () => openComp(c) : undefined} style={{ cursor: canEdit ? "pointer" : "default", height: 36 }}>
              <td style={{ ...td(), fontFamily: T.fontMono, fontWeight: 600, whiteSpace: "nowrap", color: off ? T.ink500 : T.ink900 }}>{c.refArt || "—"}</td>
              <td style={{ ...td(), fontFamily: T.fontMono, color: T.ink700 }}>{optionOf(c.refArt) || "—"}</td>
              <td style={{ ...td(), fontFamily: T.fontMono, fontWeight: c.version ? 700 : 400, color: c.version ? (off ? T.ink500 : T.ink900) : T.ink500 }}>{c.version || "—"}</td>
              <td style={{ ...td(), fontFamily: T.fontMono, whiteSpace: "nowrap", color: off ? T.ink500 : T.ink700 }}>{c.cle || "—"}</td><td style={{ ...td(), color: off ? T.ink500 : T.ink900 }}>{c.designation}</td>
              <td style={{ ...td(), whiteSpace: "nowrap", color: isOrc(c) ? T.ink900 : T.ink700, fontWeight: isOrc(c) ? 700 : 400 }}>{isOrc(c) ? "Machine ORC" : "Achat"}</td>
              <td style={{ ...td(), whiteSpace: "nowrap", fontFamily: c.familleOrc ? T.fontMono : T.font, color: isOrc(c) && !c.familleOrc ? T.amber600 : T.ink700, fontWeight: isOrc(c) && !c.familleOrc ? 700 : 400 }}>{!isOrc(c) ? "—" : c.familleOrc || "À renseigner"}</td>
              <td style={{ ...td(), color: T.ink700 }}>{isOrc(c) ? "—" : c.famille || "—"}</td><td style={{ ...td(), color: T.ink700 }}>{isOrc(c) ? "—" : (S.fournisseurs[c.fournisseurId] || {}).nom || "—"}</td>
              <td style={{ ...td(), textAlign: "right", color: num(c.delaiJ) > 1 ? T.ink900 : T.ink500 }}>{isOrc(c) ? "—" : num(c.delaiJ) > 1 ? c.delaiJ + " j" : "frs"}</td>
              <td style={{ ...td(), color: off ? T.ink500 : T.ink700 }}>{off ? "Non" : "Oui"}</td>
              <td style={{ ...td(), textAlign: "right", color: T.ink700 }}>{k ? k + " comp." : "—"}</td>
            </tr>); })}
            {!list.length && <tr><td colSpan={12} style={empty()}>{arts.length ? "Aucun article ne correspond." : "Aucun article. Ajoutez-les avec « ＋ Article » ou importez-les depuis Excel."}</td></tr>}</tbody>
        </table></div>}</>}</WithColF>
        {list.length > shown.length && <div style={{ marginTop: 10 }}><button type="button" style={btn(false)} onClick={() => setArtLimit(n => n + 50)}>Afficher {Math.min(50, list.length - shown.length)} de plus</button></div>}
      </section>); })()}

    {tab === "nomenclatures" && (() => { const s = low(qNom);
      const list = arts.filter(a => (kidsOf(a).length || a.id === nomSel) && (!s || low(a.ref).includes(s) || low(a.designation).includes(s)))
        .sort((a, b) => (isOrc(b) ? 1 : 0) - (isOrc(a) ? 1 : 0) || cmpNat(a.ref, b.ref));
      const nc = (nomSel && S.composants[nomSel]) || list[0] || null, K = nc ? kidsOf(nc) : [];
      const majKid = (ref, x) => setKids(nc, K.map(k => (low(k.ref) === low(ref) ? { ...k, ...x } : k))), retirerKid = ref => setKids(nc, K.filter(k => low(k.ref) !== low(ref)));
      const groupes = nc ? groupsOf(nc) : [], nomsOpt = groupes.map(g => g.nom);
      const ajouter = async () => { setNomErr(""); const a = artByRef[low(nomAdd.ref)], q = num(nomAdd.qte);
        if (!a) { setNomErr("Référence introuvable dans les articles."); return; } if (a.id === nc.id) { setNomErr("Un article ne peut pas se contenir lui-même."); return; }
        if (K.some(k => low(k.ref) === low(a.ref))) { setNomErr(a.ref + " est déjà dans la nomenclature : modifiez sa quantité ou son option."); return; }
        if (!(q > 0)) { setNomErr("Quantité invalide."); return; }
        if (await setKids(nc, [...K, { ref: a.ref, qte: q, option: up(nomAdd.option) }])) setNomAdd({ ref: "", qte: 1, option: nomAdd.option || "" }); };
      return (<div style={{ display: "grid", gridTemplateColumns: phone ? "minmax(0,1fr)" : "minmax(210px,260px) minmax(0,1fr)", gap: 12, alignItems: "start" }}>{/* v850 (lot 9 téléphone) : une colonne, la page ne s'élargit plus */}
        <nav aria-label="Nomenclatures" style={{ ...CARD(), padding: 6, ...(phone ? null : { maxHeight: "75vh", overflow: "auto" }) }}>
          <input type="search" placeholder="Rechercher" aria-label="Rechercher une nomenclature" value={qNom} onChange={e => setQNom(e.target.value)} style={{ ...field(), marginBottom: 6 }} />
          {list.map(a => { const on = nc && nc.id === a.id; return (
            <button key={a.id} type="button" onClick={() => { setNomSel(a.id); setNomErr(""); setNomDel(false); }} aria-current={on ? "true" : undefined} style={{ display: "flex", width: "100%", alignItems: "center", gap: 8, border: "none", borderRadius: 8, padding: "6px 8px", minHeight: 36, background: on ? T.surfaceAlt : "transparent", cursor: "pointer", textAlign: "left", fontFamily: T.font, color: T.ink900 }}>
              <span style={{ flex: 1, minWidth: 0 }}><b style={{ fontFamily: T.fontMono, fontSize: FZF.sm, color: isActif(a) ? T.ink900 : T.ink500 }}>{a.ref}</b>
                <span style={{ display: "block", fontSize: FZF.xs, color: T.ink500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{(isOrc(a) ? "Machine ORC · " : "") + (a.designation || "")}</span></span>
              <span style={{ fontSize: FZF.xs, color: T.ink500, fontWeight: 600, fontVariantNumeric: "tabular-nums", textAlign: "right" }}>{kidsOf(a).length}{groupsOf(a).length ? <span style={{ display: "block", fontWeight: 400 }}>{groupsOf(a).length} opt.</span> : null}</span>
            </button>); })}
          {!list.length && <div style={{ padding: 10, color: T.ink500, fontSize: FZF.sm }}>{s ? "Aucune nomenclature ne correspond." : "Aucune nomenclature. Créez-en une avec « ＋ Nomenclature » ou importez-les depuis Excel."}</div>}
          {canEdit && <button type="button" style={{ ...lnk(), marginTop: 6 }} onClick={() => setImp("nomenclatures")}>Importer depuis Excel</button>}
        </nav>
        {nc ? <section aria-label={"Nomenclature " + nc.ref} style={{ ...CARD(), minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 4 }}>
            <b style={{ fontFamily: T.fontMono, fontSize: FZF.md }}>{nc.ref}</b>
            <span style={{ color: T.ink500, fontSize: FZF.sm }}>{[isOrc(nc) && "machine ORC", nc.designation, !isActif(nc) && "inactif"].filter(Boolean).join(" · ")}</span>
            <span style={{ flex: 1 }} />
            {canEdit && K.length > 0 && nomDel && <><button type="button" style={{ ...lnk(), color: T.red600 }} onClick={async () => { if (await setKids(nc, [])) setNomDel(false); }}>Confirmer la suppression</button><button type="button" style={lnk()} onClick={() => setNomDel(false)}>Annuler</button></>}
            {canEdit && K.length > 0 && !nomDel && <AchMore label={"Autres actions sur " + nc.ref} items={[{ label: "Dupliquer vers…", onClick: () => openNomDup(nc) }, { label: "Supprimer la nomenclature", danger: true, onClick: () => setNomDel(true) }]} />}
          </div>
          <div style={{ fontSize: FZF.sm, color: T.ink500, margin: "2px 0 10px" }}>{isOrc(nc) ? "Copiée dans chaque nouvelle fiche machine de ce modèle : ses composants deviennent les lignes N1." : "Ajoutée en niveau 2 quand l'article est mis en N1 dans une fiche."} Une modification ne change pas les fiches déjà créées.
            {" "}Option : les composants qui portent le même nom d'option sont des alternatives, un seul est retenu à la configuration de la machine ; une option d'un seul composant est facultative.</div>
          <datalist id="dl-nomopt">{nomsOpt.map(o => <option key={o} value={o} />)}</datalist>
          {phone ? <div style={{ display: "grid", gap: 8 }}>{/* v851 (lot 10 téléphone) : composants de la nomenclature en cartes, quantité et option modifiables sur place */}
            {!K.length && <div style={empty()}>Nomenclature vide. Ajoutez un composant ci-dessous.</div>}
            {[{ nom: "", items: K.filter(k => !k.option) }, ...groupes].map(g => g.items.length ? <div key={"g:" + g.nom}>
              {g.nom && <div style={{ fontSize: FZF.sm, fontWeight: 600, color: T.ink900, margin: "6px 2px" }}>Option {g.nom} <span style={{ fontWeight: 400, color: T.ink700 }}>· {g.multi ? "choisir 1 parmi " + g.items.length : "facultative (1 composant)"}</span></div>}
              <PhList label={g.nom ? "Option " + g.nom : "Composants standard"}>{g.items.map(k => <PhCard key={k.ref} title={k.art ? k.art.designation : "Absent des articles"} right={k.ref} bad={!k.art}
                sub={[(k.art && k.art.famille) || "", (k.art && (S.fournisseurs[k.art.fournisseurId] || {}).nom) || ""].filter(Boolean).join(" · ")}
                cells={[["Quantité", canEdit ? <input key={k.ref + ":" + k.qte} type="number" min={0} step="any" defaultValue={k.qte} aria-label={"Quantité de " + k.ref}
                  onBlur={e => { const q = num(e.target.value); if (q > 0 && q !== k.qte) majKid(k.ref, { qte: q }); else e.target.value = k.qte; }}
                  onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }} style={{ ...field(), width: "100%", minHeight: 44, textAlign: "right" }} /> : k.qte],
                  ["Option", canEdit ? <input key={k.ref + ":o:" + k.option} list="dl-nomopt" defaultValue={k.option} placeholder="Standard" aria-label={"Option de " + k.ref}
                  onBlur={e => { const o = up(e.target.value); if (o !== k.option) majKid(k.ref, { option: o }); }}
                  onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }} style={{ ...field(), width: "100%", minHeight: 44 }} /> : k.option || "Standard"]]}
                actions={canEdit ? <AchMore label={"Autres actions sur " + k.ref} items={[{ label: "Retirer de la nomenclature", danger: true, onClick: () => retirerKid(k.ref) }]} /> : null} />)}</PhList></div> : null)}
          </div>
          : <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontVariantNumeric: "tabular-nums" }}>
            <thead><tr><th style={th()}>Réf composant</th><th style={th()}>Désignation</th><th style={th()}>Scope</th><th style={th()}>Fournisseur</th><th style={th(true)}>Qté</th><th style={th()}>Option</th><th style={th()}><span style={SR}>Actions</span></th></tr></thead>
            <tbody>{[{ nom: "", items: K.filter(k => !k.option) }, ...groupes].map(g => (<React.Fragment key={"g:" + g.nom}>
              {g.nom && <tr><td colSpan={7} style={{ ...td(), background: T.surfaceAlt, fontWeight: 600, fontSize: FZF.xs, color: T.ink900, padding: "5px 10px" }}>
                Option {g.nom} <span style={{ fontWeight: 400, color: T.ink700 }}>· {g.multi ? "choisir 1 parmi " + g.items.length : "facultative (1 composant)"}</span></td></tr>}
              {g.items.map(k => (<tr key={k.ref} style={{ height: 36 }}>
                <td style={{ ...td(), fontFamily: T.fontMono, fontWeight: 600, color: k.art ? T.ink900 : T.red600, paddingLeft: g.nom ? 22 : 10 }}>{k.ref}</td>
                <td style={{ ...td(), color: k.art ? T.ink900 : T.red600 }}>{k.art ? k.art.designation : "Absent des articles"}</td>
                <td style={{ ...td(), color: T.ink700 }}>{(k.art && k.art.famille) || "—"}</td>
                <td style={{ ...td(), color: T.ink700 }}>{(k.art && (S.fournisseurs[k.art.fournisseurId] || {}).nom) || "—"}</td>
                <td style={{ ...td(), textAlign: "right" }}>{canEdit ? <input key={k.ref + ":" + k.qte} type="number" min={0} step="any" defaultValue={k.qte} aria-label={"Quantité de " + k.ref}
                  onBlur={e => { const q = num(e.target.value); if (q > 0 && q !== k.qte) majKid(k.ref, { qte: q }); else e.target.value = k.qte; }}
                  onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }} style={{ ...field(), width: 80, textAlign: "right" }} /> : k.qte}</td>
                <td style={td()}>{canEdit ? <input key={k.ref + ":o:" + k.option} list="dl-nomopt" defaultValue={k.option} placeholder="Standard" aria-label={"Option de " + k.ref}
                  onBlur={e => { const o = up(e.target.value); if (o !== k.option) majKid(k.ref, { option: o }); }}
                  onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }} style={{ ...field(), width: 160 }} /> : k.option || "Standard"}</td>
                <td style={{ ...td(), textAlign: "right" }}>{canEdit && <button type="button" aria-label={"Retirer " + k.ref} style={{ ...sbtn(), width: 28, padding: 0, display: "inline-flex", alignItems: "center", justifyContent: "center" }} onClick={() => retirerKid(k.ref)}><NavIcon name="close" size={13} /></button>}</td>
              </tr>))}
            </React.Fragment>))}
              {!K.length && <tr><td colSpan={7} style={empty()}>Nomenclature vide. Ajoutez un composant ci-dessous.</td></tr>}</tbody>
          </table></div>}
          {canEdit && <div style={{ display: "flex", gap: 8, alignItems: "flex-end", flexWrap: "wrap", marginTop: 10 }}>
            <label style={{ ...LBL, flex: "1 1 220px" }}>Ajouter un composant
              <input list="dl-nomadd" value={nomAdd.ref} onChange={e => setNomAdd(o => ({ ...o, ref: e.target.value }))} onKeyDown={e => { if (e.key === "Enter") ajouter(); }} placeholder="Réf Enogia" style={{ ...field(), fontFamily: T.fontMono }} />
              <datalist id="dl-nomadd">{sugList(actifs.filter(a => a.id !== nc.id && !isOrc(a) && !K.some(k => low(k.ref) === low(a.ref))).map(a => [a.ref, a.designation || ""])).map(([r, l]) => <option key={r} value={r}>{l}</option>)}</datalist></label>
            <label style={{ ...LBL, width: 90 }}>Quantité
              <input type="number" min={0} step="any" value={nomAdd.qte} onChange={e => setNomAdd(o => ({ ...o, qte: e.target.value }))} style={{ ...field(), textAlign: "right" }} /></label>
            <label style={{ ...LBL, width: 180 }}>Option (vide = standard)
              <input list="dl-nomopt" value={nomAdd.option || ""} onChange={e => setNomAdd(o => ({ ...o, option: e.target.value }))} onKeyDown={e => { if (e.key === "Enter") ajouter(); }} style={field()} /></label>
            <button type="button" style={btn(false)} onClick={ajouter}>Ajouter</button>
          </div>}
          {nomErr && <div role="alert" style={{ color: T.red600, fontWeight: 600, fontSize: FZF.sm, marginTop: 6 }}>{nomErr}</div>}
        </section> : <section style={{ ...CARD(), color: T.ink500, fontSize: FZF.sm }}>Sélectionnez ou créez une nomenclature.</section>}
      </div>); })()}

    {tab === "configuration" && (() => {
      const nArt = s => arts.filter(a => !isOrc(a) && up(a.famille) === s).length, nLig = s => allLines.filter(l => up(l.famEff) === s).length, nOrc = s => arts.filter(a => isOrc(a) && cfgOf(a)[s].actif).length;
      const hors = uniq([...arts.filter(a => !isOrc(a)).map(a => up(a.famille)), ...allLines.map(l => up(l.famEff))]).filter(s => !scopeList.includes(s)).sort(cmpNat);
      const ajouter = async () => { const s = up(newScope); setScopeErr("");
        if (!s) { setScopeErr("Saisissez un nom de scope."); return; } if (scopeList.includes(s)) { setScopeErr(s + " existe déjà."); return; }
        if (await setScopes([...scopeList, s], { [s]: newNiv })) setNewScope(""); };
      const bouger = (i, d) => { const l = [...scopeList], j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; setScopes(l); };
      return (<section aria-label="Configuration des scopes" style={{ ...CARD(), maxWidth: 1000 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 6 }}><span style={{ fontFamily: T.fontDisplay, fontSize: FZF.md, fontWeight: 600, color: T.ink900 }}>Scopes</span><span style={{ fontSize: FZF.sm, color: T.ink500 }}>{scopeList.length} · dans l'ordre des fiches</span></div>
        <details style={{ fontSize: FZF.sm, color: T.ink500, marginBottom: 10 }}><summary style={{ cursor: "pointer", color: T.ink700, minHeight: 24 }}>Ce qu'est un scope</summary>Un scope est un composant ou un lot de composants de la machine. Chaque article d'achat appartient à un scope. Scope N1 : suivi par les chefs de projet, créé par défaut dans les fiches ; sa création et son arrivée (en jours par rapport à l'arrivée machine) se règlent sur chaque machine ORC, dans l'onglet Articles. Scope N2 : classement des sous-composants, suivi par les achats uniquement, jamais créé par défaut. L'ordre ci-dessous est celui des fiches. Fournisseur par défaut : pris pour une ligne du scope sans article ni fournisseur, son LT donne le délai théorique (Gantt) avant le choix de l'article.</details>
        {phone ? <PhList label="Scopes">{scopeList.map((s, i) => { const na = nArt(s), nl = nLig(s), used = na + nl, fid = (S.params.scopeFournisseurs || {})[s] || "", f = S.fournisseurs[fid];
          return <PhCard key={s} title={scN(s)} right={"n° " + (i + 1)}
            cells={[["Niveau", canEdit ? <select aria-label={"Niveau du scope " + s} value={niveauOf(s)} onChange={e => setScopes(scopeList, { [s]: e.target.value })} style={{ ...field(), minHeight: 44 }}><option value="N1">N1</option><option value="N2">N2</option></select> : niveauOf(s)],
              ["Actif sur ORC", niveauOf(s) === "N2" ? "—" : nOrc(s) + " / " + arts.filter(isOrc).length], ["Articles", na || "—"], ["Lignes en fiches", nl || "—"]]}
            actions={<>
              <span style={{ flex: "1 1 100%", fontSize: FZF.xs, color: T.ink500 }}>Fournisseur par défaut{f ? (num(f.ltJ) == null ? " · LT fournisseur manquant" : " · LT " + f.ltJ + " j + transport " + (num(f.ltTransportJ) || 0) + " j") : ""}</span>
              {canEdit ? <select aria-label={"Fournisseur par défaut du scope " + s} value={f ? fid : ""} onChange={e => setScopeFour(s, e.target.value)} style={{ ...field(), flex: 1, minHeight: 44 }}>{fourOpts.map(([o, l]) => <option key={o} value={o}>{l}</option>)}</select> : <span style={{ flex: 1, fontSize: FZF.md }}>{f ? f.nom : "—"}</span>}
              {canEdit && (delScope === s ? <><button type="button" style={{ ...lnk(), color: T.red600, minHeight: 44 }} onClick={async () => { if (await setScopes(scopeList.filter(x => x !== s))) setDelScope(null); }}>Confirmer la suppression</button><button type="button" style={{ ...lnk(), minHeight: 44 }} onClick={() => setDelScope(null)}>Annuler</button></>
                : <AchMore label={"Actions sur le scope " + scN(s)} items={[{ label: "Monter", disabled: !i, onClick: () => bouger(i, -1) }, { label: "Descendre", disabled: i === scopeList.length - 1, onClick: () => bouger(i, 1) }, { label: "Renommer", onClick: () => openScope(s) },
                  { label: "Supprimer", danger: true, disabled: !!used, hint: used ? "Utilisé par " + pl(na, "article") + " et " + pl(nl, "ligne") + " : renommez-le ou changez-les d'abord" : undefined, onClick: () => setDelScope(s) }]} />)}</>} />; })}</PhList>
        : <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontVariantNumeric: "tabular-nums" }}>
          <thead><tr><th style={th(true)}>#</th><th style={th()}>Scope</th><th style={th()}>Niveau</th><th style={th()}>Fournisseur par défaut</th><th style={th(true)}>Articles</th><th style={th(true)}>Lignes en fiches</th><th style={th(true)}>Actif sur ORC</th><th style={th()}><span style={SR}>Actions</span></th></tr></thead>
          <tbody>{scopeList.map((s, i) => { const na = nArt(s), nl = nLig(s), used = na + nl; return (<tr key={s} style={{ height: 36 }}>
            <td style={{ ...td(), textAlign: "right", color: T.ink500, width: 1 }}>{i + 1}</td>
            <td style={{ ...td(), fontWeight: 600 }} title={s}>{scN(s)}</td>
            <td style={td()}>{canEdit ? <select aria-label={"Niveau du scope " + s} value={niveauOf(s)} onChange={e => setScopes(scopeList, { [s]: e.target.value })} style={{ ...field(), width: 76, minHeight: 28, padding: "2px 6px" }}>
              <option value="N1">N1</option><option value="N2">N2</option></select> : niveauOf(s)}</td>
            <td style={td()}>{(() => { const fid = (S.params.scopeFournisseurs || {})[s] || "", f = S.fournisseurs[fid];
              return canEdit ? <select aria-label={"Fournisseur par défaut du scope " + s} value={f ? fid : ""} onChange={e => setScopeFour(s, e.target.value)} style={{ ...field(), width: 190, minHeight: 28, padding: "2px 6px" }}>
                {fourOpts.map(([o, l]) => <option key={o} value={o}>{l}</option>)}</select> : f ? f.nom : <span style={{ color: T.ink500 }}>—</span>; })()}
              {(() => { const f = S.fournisseurs[(S.params.scopeFournisseurs || {})[s]]; return f ? <span style={{ display: "block", fontSize: FZF.xs, color: num(f.ltJ) == null ? T.amber600 : T.ink500, fontVariantNumeric: "tabular-nums" }}>{num(f.ltJ) == null ? "LT fournisseur manquant" : "LT " + f.ltJ + " j + transport " + (num(f.ltTransportJ) || 0) + " j"}</span> : null; })()}</td>
            <td style={{ ...td(), textAlign: "right", color: T.ink700 }}>{na || "—"}</td><td style={{ ...td(), textAlign: "right", color: T.ink700 }}>{nl || "—"}</td>
            <td style={{ ...td(), textAlign: "right", color: T.ink700 }}>{niveauOf(s) === "N2" ? "—" : nOrc(s) + " / " + arts.filter(isOrc).length}</td>
            <td style={{ ...td(), textAlign: "right", whiteSpace: "nowrap" }}>{canEdit && (delScope === s ? <>
              <button type="button" style={{ ...lnk(), color: T.red600 }} onClick={async () => { if (await setScopes(scopeList.filter(x => x !== s))) setDelScope(null); }}>Confirmer la suppression</button>
              <button type="button" style={lnk()} onClick={() => setDelScope(null)}>Annuler</button></>
              : <AchMore label={"Actions sur le scope " + scN(s)} items={[{ label: "Monter", disabled: !i, onClick: () => bouger(i, -1) }, { label: "Descendre", disabled: i === scopeList.length - 1, onClick: () => bouger(i, 1) },
                { label: "Renommer", onClick: () => openScope(s) },
                { label: "Supprimer", danger: true, disabled: !!used, hint: used ? "Utilisé par " + pl(na, "article") + " et " + pl(nl, "ligne") + " : renommez-le ou changez-les d'abord" : undefined, onClick: () => setDelScope(s) }]} />)}</td>
          </tr>); })}</tbody>
        </table></div>}
        {canEdit && <div style={{ display: "flex", gap: 8, alignItems: "flex-end", flexWrap: "wrap", marginTop: 10 }}>
          <label style={{ ...LBL, flex: "0 1 280px" }}>Nouveau scope<input value={newScope} onChange={e => { setNewScope(e.target.value); setScopeErr(""); }} onKeyDown={e => { if (e.key === "Enter") ajouter(); }} placeholder="Par exemple ÉCHANGEUR" style={field()} /></label>
          <label style={{ ...LBL, width: 90 }}>Niveau<select value={newNiv} onChange={e => setNewNiv(e.target.value)} style={field()}><option value="N1">N1</option><option value="N2">N2</option></select></label>
          <button type="button" style={gbtn()} onClick={ajouter}>Ajouter</button></div>}
        {scopeErr && <div role="alert" style={{ color: T.red600, fontWeight: 600, fontSize: FZF.sm, marginTop: 6 }}>{scopeErr}</div>}
        {canEdit && SCOPES_NOUVEAUX.some(x => !scopeList.includes(x)) && <div role="note" style={{ ...NOTE(), marginTop: 12 }}>
          Nouveaux scopes standard pas encore dans la liste : {SCOPES_NOUVEAUX.filter(x => !scopeList.includes(x)).map(scN).join(", ")}<button type="button" style={lnk()} onClick={() => setScopes([...scopeList, ...SCOPES_NOUVEAUX.filter(x => !scopeList.includes(x))])}>Les ajouter (N1)</button></div>}
        {hors.length > 0 && <div role="note" style={{ ...NOTE("warn"), marginTop: 12 }}>
          Utilisés mais absents de la liste : {hors.map(scN).join(", ")}{canEdit && <button type="button" style={lnk()} onClick={() => setScopes([...scopeList, ...hors])}>Les ajouter</button>}</div>}
      </section>); })()}

    {tab === "reglages" && (owner || canEdit) && <section aria-label="Réglages" style={{ ...CARD(), display: "grid", gap: 14, maxWidth: 720 }}>
      <label style={{ ...LBL, maxWidth: 320 }}>Marge par défaut des nouvelles fiches (jours)
        <input key={"m" + S.params.marge} type="number" min={0} defaultValue={S.params.marge} onBlur={e => { const n = Math.max(0, Number(e.target.value) || 0); if (n !== S.params.marge) api.setParams({ ...S.params, marge: n }).then(ok => notify(ok ? "Marge enregistrée." : "Enregistrement impossible.", !ok)); }} style={field()} />
        <span style={{ fontWeight: 400, color: T.ink500 }}>Chaque fiche machine a sa propre marge ; celle-ci sert de valeur de départ et pour les fiches sans marge.</span></label>
      <div style={{ borderTop: "1px solid " + T.line, paddingTop: 14 }}>
        <OdooReglages key={JSON.stringify(odoo)} canConn={!!owner} odoo={odoo} sync={sync} texte={syncTexte()} demandeEnCours={demandeEnCours} onSync={demanderSync}
          onSave={async cfg => { const ok = await api.setParams({ ...S.params, odoo: cfg }); notify(ok ? "Connexion Odoo enregistrée." : "Enregistrement impossible.", !ok); }} />
      </div>
      {owner && <div style={{ borderTop: "1px solid " + T.line, paddingTop: 14 }}>
        {/* v766 (maquette v766, choix B) : plus de liste d'adresses — les droits viennent d'Accès par page (règle V698) */}
        <div style={{ fontSize: 12, fontWeight: 600, color: T.ink700, marginBottom: 4 }}>Accès à la page</div>
        <div style={{ fontSize: FZF.sm, color: T.ink700 }}>Qui voit et modifie la page se règle dans Personnes et accès › Accès par page.</div>
      </div>}
    </section>}

    {form && <FormDialog key={form.vals.id || form.title} {...form} onClose={() => setForm(null)} />}
    {cfg && ficheById[cfg] && (() => { const f = ficheById[cfg], mArt = artByRef[low(f.modele)], br = !f.config || f.config.statut !== "finalisee", ch0 = choixEffOf(f); // DEV #13 : choix lus aussi dans les lignes
      return <ConfigDialog key={cfg} titre={"Configuration machine · " + f.machine} sousTitre={"Modèle " + (f.modele || "—") + (br ? ", brouillon : nomenclature pas encore créée." : ", nomenclature déjà créée.")}
        plan={c => planOf(mArt, c, [...new Set([...((f.config && f.config.retires) || []), ...Object.keys(ch0).filter(k => ch0[k] && !c[k])])])} initial={ch0} brouillon={br} onClose={() => setCfg(null)}
        onDraft={async c => { const ok = await write("projets", f.id, { ...S.projets[f.id], config: { statut: "brouillon", choix: c } }); notify(ok ? "Brouillon enregistré." : "Enregistrement impossible, réessayez dans un instant.", !ok); if (ok) setCfg(null); }}
        onApply={async c => { const r = await appliquerConfig(f, c); if (typeof r === "string") return r; if (r) setCfg(null); }} />; })()}
    {imp && <ImportDialog {...IMPORTS[imp]} onClose={() => setImp(null)} />}
    {pick && calc[pick] && <PoPicker line={calc[pick]} po={poList.filter(p => !p.annule)} affects={affects} fours={Object.values(S.fournisseurs).sort((a, b) => cmpNat(a.nom, b.nom))} fourOfPo={fourOfPo} onUnassign={unassign} canEdit={canEdit} owner={regulOk} onRegul={on => setRegul(pick, on)} onPick={id => assignPo(pick, id)} onClear={() => assignPo(pick, "")} onClose={() => setPick(null)} />}
    {toast && <div role="status" style={{ position: "fixed", bottom: "calc(var(--e-bottom-safe, 0px) + 18px)", left: "50%", transform: "translateX(-50%)", zIndex: 10020, background: toast.err ? T.red600 : T.ink900, color: T.card, padding: "8px 14px", borderRadius: 8, fontSize: FZF.sm, fontWeight: 600, display: "flex", gap: 6, alignItems: "center" }}><NavIcon name={toast.err ? "warning" : "check"} size={15} />{toast.msg}</div>}
  </div>);
}
// ===== FIN PAGE =====
