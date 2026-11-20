// v451 (chantier « premium », lot 3 : « d'abord les briques, puis toutes les pages ») : la planche des huit briques communes, faite des
// composants réels du site (SharedUI, theme, pjMeta). C'est la référence : une page qui écrit l'un de ces éléments à la main s'écarte de
// la planche. Le tableau de couverture (npm run check:briques) dit, page par page, où l'on en est.
import React, { useState } from "react";
import { T, FZ, stripeBg, stageSoft } from "../theme";
import { PageHead, Btn, Segmented, ChipGroup, Chip, Panel, EmptyState, Pill, SortTh, useSort, tableTh, tableTd, notify, Toaster, Tabs, tileBtn, linkBtn, IconBtn, StepRibbon } from "../components/SharedUI";
import { PjPlate } from "../pjMeta";
import { askConfirm } from "../confirm";
import { DEMO_ROWS } from "./demoData";

const Sec = ({ n, title, rule, children }) => <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
  <div><h2 style={{ margin: 0, fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600, color: T.ink900 }}>{n} · {title}</h2><div style={{ fontSize: FZ.xs, color: T.ink500, maxWidth: "80ch" }}>{rule}</div></div>{children}</section>;
const GET = { pj: r => r.pj, gamme: r => r.gamme, depart: r => String(r.depart || ""), drift: r => Number(r.drift) || 0 };
const fd = v => (v ? new Date(v).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }) : "—");

export function Briques() {
  const [tab, setTab] = useState("resume"), [step, setStep] = useState("tests");
  const [seg, setSeg] = useState("open"), [chips, setChips] = useState(["tests"]), [one, setOne] = useState("all"), S = stageSoft();
  const rows = DEMO_ROWS.filter(r => r.etat !== "SLOT_LIBRE").slice(0, 5), { sorted, sort, setSort } = useSort(rows, GET);
  return <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
    <Sec n="1" title="Titre de page" rule="Un seul titre par page, avec une phrase qui dit à quoi elle sert, un trait à la couleur de la page et ses actions à droite. Jamais de titre écrit à la main">
      <PageHead inline title="Demandes" sub="Ce qu'on vous demande et ce que vous avez demandé, sur tous les PJ" accent={S.tests.solid} right={<Btn v="pri" size="sm">Nouvelle demande</Btn>} /></Sec>
    <Sec n="2" title="Boutons" rule="Quatre rôles, deux tailles. Un seul bouton principal par écran. Un bouton désactivé dit pourquoi au survol. Tous répondent à l'appui">
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}><Btn v="pri">Principal</Btn><Btn>Secondaire</Btn><Btn v="ghost">Discret</Btn><Btn v="dan">Supprimer</Btn><Btn disabled title="Choisissez d'abord une machine">Désactivé</Btn>
        <Btn v="pri" size="sm">Petit principal</Btn><Btn size="sm">Petit</Btn><Btn v="ghost" size="sm">Petit discret</Btn></div></Sec>
    <Sec n="3" title="Filtres" rule="Deux à quatre valeurs exclusives : une piste. Plus de valeurs, ou plusieurs à la fois : des puces, avec leur nombre. Les filtres d'une page se retrouvent quand on y revient">
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
        <Segmented label="Demandes affichées" value={seg} onChange={setSeg} options={[["open", "Ouvertes · 9"], ["done", "Faites · 23"], ["team", "Toute l'équipe"]]} />
        <ChipGroup label="États" multi value={chips} onChange={setChips} options={[["meca", "Montage méca", 2], ["elec", "Montage élec", 1], ["tests", "Tests", 1], ["pack", "Packaging", 1]]} />
        <ChipGroup label="Gamme" value={one} onChange={setOne} options={[["all", "Toutes"], ["20", "20LT"], ["180", "180LT"]]} /><Chip on={false} onClick={() => {}} count={3}>En retard</Chip></div></Sec>
    <Sec n="4" title="Tableau" rule="En-têtes gris de 12 px, triables. Lignes de 36 px au moins. Chiffres alignés à droite. La plaque du PJ porte la couleur de son état. Une valeur absente est un tiret gris. Au téléphone, le tableau devient des cartes">
      <div style={{ background: T.card, border: "1px solid " + T.line, borderRadius: 12, padding: "4px 8px", overflowX: "auto" }}><table style={{ borderCollapse: "collapse", width: "100%", minWidth: 520 }}>
        <thead><tr><SortTh label="N° PJ" col="pj" sort={sort} onSort={setSort} /><SortTh label="Gamme" col="gamme" sort={sort} onSort={setSort} /><th style={tableTh()}>État</th><SortTh label="Départ" col="depart" sort={sort} onSort={setSort} num /><SortTh label="Écart" col="drift" sort={sort} onSort={setSort} num /></tr></thead>
        <tbody>{sorted.map(r => <tr key={r.pj}><td style={tableTd()}><PjPlate pj={r.pj} /></td><td style={tableTd()}>{r.gamme}</td><td style={tableTd()}><Pill tone={r.etat === "TESTS" ? "warn" : "neutral"}>{r.etat === "TESTS" ? "Tests" : "En cours"}</Pill></td>
          <td style={tableTd({ num: true })}>{fd(r.depart)}</td><td style={{ ...tableTd({ num: true }), color: r.drift > 0 ? T.red500 : T.ink500, fontWeight: r.drift > 0 ? 600 : 400 }}>{r.drift ? (r.drift > 0 ? "+" : "−") + Math.abs(r.drift) + " j" : "—"}</td></tr>)}</tbody></table></div></Sec>
    <Sec n="5" title="Carte" rule="Fond blanc, filet, rayon de 12 px, marge de 14 px. Un liseré de 4 px en haut quand la carte porte une couleur de sens (étape, alerte). Chiffre clé : libellé gris au-dessus, chiffre en grand, explication dessous">
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12 }}>
        <Panel level={3} title="Carte simple"><div style={{ fontSize: FZ.sm, color: T.ink700 }}>Un titre, un contenu, une action éventuelle à droite du titre</div></Panel>
        <Panel level={3} title="Carte à liseré" style={{ background: stripeBg(S.tests.solid, T.card) }}><div style={{ fontSize: FZ.sm, color: T.ink700 }}>Le liseré reprend la couleur de l'étape ou de l'alerte</div></Panel>
        <div style={{ background: T.card, border: "1px solid " + T.line, borderRadius: 12, padding: "12px 14px" }}><div style={{ fontSize: 13, color: T.ink500 }}>En retard sur l'initial</div><div style={{ fontFamily: T.fontDisplay, fontSize: 28, fontWeight: 600, color: T.red500, fontVariantNumeric: "tabular-nums" }}>2</div><div style={{ fontSize: 12, color: T.ink500 }}>au plus PJ903-1, +11 j</div></div></div></Sec>
    <Sec n="6" title="État vide" rule="Une page ou une liste vide dit pourquoi et quoi faire. Grand format pour une page entière, format en ligne dans une carte. Jamais un blanc">
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 12 }}>
        <Panel level={3}><EmptyState compact icon="inbox" title="Aucune demande pour l'instant" hint="Taguez quelqu'un avec @ dans le commentaire d'un PJ et donnez une échéance" /></Panel>
        <Panel level={3} title="Mes demandes"><EmptyState inline title="Rien à faire pour l'instant" /></Panel></div></Sec>
    <Sec n="7" title="Fenêtre" rule="Fond assombri, entrée en 240 ms et sortie plus rapide, fermeture par Échap, le clavier reste dans la fenêtre. Toute suppression passe par une confirmation qui nomme ce qu'on supprime">
      <div><Btn onClick={() => askConfirm({ title: "Supprimer l'action 2 ?", message: "Étiquettes de câbles à refaire côté armoire", confirmLabel: "Supprimer", danger: true })}>Ouvrir une confirmation</Btn></div></Sec>
    <Sec n="8" title="Message" rule="Chaque action répond par un message court, en bas à droite. Quand l'action se défait, le message propose « Annuler » pendant 7 secondes. Une erreur dit quoi faire">
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><Btn onClick={() => notify("Demande faite : PJ901", "ok", { label: "Annuler", onClick: () => notify("Demande rouverte") })}>Message avec « Annuler »</Btn>
        <Btn onClick={() => notify("Enregistré", "ok")}>Message simple</Btn><Btn onClick={() => notify("Erreur lors de l'enregistrement : vérifiez votre réseau et réessayez")}>Message d'erreur</Btn></div><Toaster /></Sec>
    <Sec n="9" title="Onglets" rule="Les rubriques d'une fiche ou d'une fenêtre : texte souligné pour l'onglet ouvert, pastille pour un nombre, rouge quand quelque chose demande attention">
      <Tabs label="Rubriques" value={tab} onChange={setTab} tabs={[{ id: "resume", label: "Résumé" }, { id: "tests", label: "Tests", badge: "1 NOK", warn: true }, { id: "turbine", label: "Turbine" }, { id: "comments", label: "Commentaires", badge: 3 }]} /></Sec>
    <Sec n="10" title="Tuile, lien et bouton d'icône" rule="Une tuile est une carte que l'on clique en entier. Un lien discret sert dans une phrase. Un bouton d'une seule icône porte toujours son nom, lu par les lecteurs d'écran et affiché au survol">
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-start" }}><button type="button" style={{ ...tileBtn(), minWidth: 220 }}><b style={{ fontWeight: 600 }}>Tests</b><span style={{ fontSize: FZ.xs, color: T.ink700 }}>2 tests sur 7 renseignés</span></button>
        <button type="button" style={{ ...tileBtn({ soft: true }), minWidth: 260 }}>« Châssis posé, câblage de l'armoire demain » <span style={{ fontSize: FZ.xs, color: T.ink500 }}>Lou Martin, hier</span></button>
        <button type="button" style={linkBtn()}>Modifier</button><IconBtn icon="close" label="Fermer" soft /><IconBtn icon="edit" label="Changer la date" size={28} /></div></Sec>
    <Sec n="11" title="Ruban d'étapes" rule="Une barre par étape : faites en clair avec une coche, l'étape en cours à la couleur de l'état, les suivantes en gris. Un clic montre le détail de l'étape">
      <StepRibbon label="Parcours de la machine" cur={3} focus={step} onFocus={setStep} color={S.tests.solid} steps={[{ id: "pre", label: "Avant production", flex: 3 }, { id: "meca", label: "Montage méca" }, { id: "elec", label: "Montage élec" }, { id: "tests", label: "Tests" }, { id: "pack", label: "Packaging", flex: 1 }, { id: "dep", label: "Départ", flex: 1 }]} /></Sec>
  </div>;
}
