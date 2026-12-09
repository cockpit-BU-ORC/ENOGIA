// Galerie, 09/12/2026 (demandé : « une page récap de toutes les animations, types de boutons etc. pour me rendre compte de l'aspect visuel du site ») :
// planche visuelle faite des composants réels du site (SharedUI, theme, validateFx, leadChips) ; chaque animation a son bouton « Jouer ».
// Rien n'est enregistré. La « Planche des briques » (V451) reste la référence de couverture de npm run check:briques.
import React, { useRef, useState } from "react";
import { T, FZ, CAT_PALETTE, stageSoft, inkOn, glassPanel, navTokens } from "../theme";
import { NavIcon, LateMark, Btn, IconBtn, Segmented, Chip, ChipGroup, Pill, Panel, Tabs, StepRibbon, EmptyState, HowTo, HoverPop, linkBtn, tileBtn, selInk, notify, Toaster, SortTh, useSort, tableTh, tableTd } from "../components/SharedUI";
import { MoreMenu } from "../components/MoreMenu";
import { LeadChip, DateChip } from "../components/leadChips";
import { KpiRow } from "../components/ManagerParts";
import { PjPlate, ETAT_META, getPjMeta } from "../pjMeta";
import { askConfirm } from "../confirm";
import { dateWords } from "../dateWords";
import { useCountUp } from "../countUp";
import { checkOn, stampOn, burstAt, riseAt, savedAt, fxPlay, confetti, celebrate } from "../validateFx";
import { DEMO_ROWS } from "./demoData";

const Sec = ({ title, rule, children }) => <section style={{ display: "flex", flexDirection: "column", gap: 12, paddingTop: 8, borderTop: "1px solid " + T.line }}>
  <div><h2 style={{ margin: 0, fontFamily: T.fontDisplay, fontSize: FZ.lg, fontWeight: 500, color: T.ink900 }}>{title}</h2>
    {rule && <div style={{ fontSize: FZ.xs, color: T.ink500, maxWidth: "90ch", marginTop: 2, lineHeight: 1.5 }}>{rule}</div>}</div>{children}</section>;
const Row = ({ children, gap = 10 }) => <div style={{ display: "flex", gap, flexWrap: "wrap", alignItems: "center" }}>{children}</div>;
const Cap = ({ children }) => <div style={{ fontSize: 12, color: T.ink500, marginTop: 4 }}>{children}</div>;
const Swatch = ({ c, name, sub, ring }) => <div style={{ display: "flex", flexDirection: "column", gap: 4, width: 112 }}>
  <span style={{ height: 40, borderRadius: 8, background: c, border: "1px solid " + (ring ? T.line : "transparent") }} />
  <span style={{ fontSize: 12, color: T.ink900, fontWeight: 500 }}>{name}</span><span style={{ fontSize: 12, color: T.ink500, fontFamily: T.fontMono }}>{sub || c}</span></div>;
const Dot = ({ c, late }) => late ? <LateMark c={c} /> : <span aria-hidden="true" style={{ width: 8, height: 8, background: c, display: "inline-block", borderRadius: 999 }} />;
// une animation : le bouton « Jouer » la lance sur la cible posée à côté
function Fx({ name, rule, play, target }) {
  const ref = useRef(null);
  return <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: 12, border: "1px solid " + T.line, borderRadius: 12, background: T.card, minWidth: 0 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}><b style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900, flex: 1 }}>{name}</b><Btn size="sm" onClick={() => play(ref.current)}>Jouer</Btn></div>
    <div ref={ref} style={{ alignSelf: "flex-start" }}>{target}</div>
    <div style={{ fontSize: 12, color: T.ink500, lineHeight: 1.5 }}>{rule}</div></div>;
}
function CountDemo() {
  const [n, setN] = useState(0), v = useCountUp(n);
  return <Row><span style={{ fontFamily: T.fontDisplay, fontSize: FZ.xl, fontWeight: 500, color: T.ink900, fontVariantNumeric: "tabular-nums", minWidth: 60 }}>{v}</span>
    <Btn size="sm" onClick={() => setN(x => (x === 128 ? 37 : 128))}>Jouer</Btn><span style={{ fontSize: 12, color: T.ink500 }}>Chiffre qui se compte (useCountUp, 300 ms)</span></Row>;
}
function PageInDemo() {
  const [k, setK] = useState(0);
  return <Row><div key={k} className="enogia-page-in" style={{ padding: "10px 14px", border: "1px solid " + T.line, borderRadius: 12, background: T.card, fontSize: FZ.sm }}>Contenu d'une page</div>
    <Btn size="sm" onClick={() => setK(x => x + 1)}>Jouer</Btn><span style={{ fontSize: 12, color: T.ink500 }}>Changement de page (fondu de 150 ms)</span></Row>;
}

// le menu latéral : copie d'aspect du menu d'App.js (mêmes classes, mêmes jetons navTokens), le vrai ne vit que dans le site
const MENU = [["", [["home", "Accueil"]]], ["Opérations", [["navPlanning", "Planning", 0, 0, ["Liste", "Gantt", "Calendrier", "Modifications"]], ["navTests", "Tests", 3], ["navSav", "SAV / MES", 2, true]]],
  ["Pilotage", [["navProjets", "Projets"], ["euro", "Finance"], ["navPilotage", "KPI"]]]];
function SideMenu() {
  const NAV = navTokens(), [cur, setCur] = useState("Gantt"), [open, setOpen] = useState(true), [shut, setShut] = useState(() => new Set());
  const sub = ["Liste", "Gantt", "Calendrier", "Modifications"].includes(cur);
  return <nav aria-label="Menu (exemple)" style={{ width: 248, flexShrink: 0, background: NAV.bg, border: "1px solid " + NAV.border, borderRadius: 16, padding: "12px 8px", display: "flex", flexDirection: "column", gap: 4, fontFamily: T.font }}>
    {MENU.map(([g, items]) => { const closed = shut.has(g); return <React.Fragment key={g || "top"}>
      {g && <button type="button" className="e-hov" aria-expanded={!closed} onClick={() => setShut(o => { const n = new Set(o); if (n.has(g)) n.delete(g); else n.add(g); return n; })}
        style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 36, marginTop: 8, padding: "0 10px", border: "none", borderRadius: 8, background: "transparent", cursor: "pointer", fontFamily: T.font, fontSize: 14, fontWeight: 600, color: NAV.industrial ? NAV.group : T.accentInk, "--e-hov-bg": NAV.hover }}>
        <span style={{ flex: 1, textAlign: "left" }}>{g}</span><span aria-hidden="true" style={{ display: "inline-flex", opacity: .7, transform: closed ? "rotate(-90deg)" : "none", transition: "transform var(--e-dur-menu) var(--e-ease)" }}><NavIcon name="chevronDown" size={14} /></span></button>}
      {!closed && items.map(([icon, l, n, late, subs]) => { const on = subs ? sub : cur === l; return <React.Fragment key={l}>
        <div style={{ position: "relative" }}><button type="button" className="enogia-nav-btn e-hov e-hov-ink" aria-current={on ? "page" : undefined} onClick={() => setCur(subs ? "Gantt" : l)}
          style={{ position: "relative", width: "100%", height: 40, borderRadius: 12, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 12, padding: "0 12px", background: on ? NAV.bgOn : "transparent", color: on ? NAV.inkOn : NAV.ink, fontFamily: T.font, fontSize: FZ.sm, fontWeight: on ? 600 : 500, whiteSpace: "nowrap", "--nav-mark": NAV.mark, "--e-hov-bg": NAV.hover, "--e-hov-ink": NAV.hoverInk }}>
          <NavIcon name={icon} size={19} fill={on} /><span style={{ flex: 1, textAlign: "left" }}>{l}</span>
          {!!n && <span style={{ minWidth: 20, textAlign: "right", fontVariantNumeric: "tabular-nums", fontSize: 13, fontWeight: late ? 600 : 500, color: late ? T.red600 : NAV.ink }}>{n}</span>}{subs && <span aria-hidden="true" style={{ width: 28 }} />}</button>
          {subs && <button type="button" aria-label={(open ? "Replier" : "Déplier") + " les pages de " + l} aria-expanded={open} onClick={() => setOpen(v => !v)} style={{ position: "absolute", right: 4, top: 6, width: 28, height: 28, borderRadius: 8, border: "none", background: "transparent", color: on ? NAV.inkOn : NAV.ink, display: "inline-grid", placeItems: "center", cursor: "pointer", opacity: .75 }}>
            <span style={{ display: "inline-flex", transform: open ? "none" : "rotate(-90deg)", transition: "transform var(--e-dur-menu) var(--e-ease)" }}><NavIcon name="chevronDown" size={13} /></span></button>}</div>
        {subs && open && <div className="enogia-cl-in" style={{ display: "flex", flexDirection: "column", margin: "0 0 4px 30px", paddingLeft: 8, borderLeft: "1px solid " + (NAV.industrial ? "rgba(255,255,255,.16)" : T.line) }}>
          {subs.map(sb => <button key={sb} type="button" className="enogia-nav-sub" aria-current={cur === sb ? "page" : undefined} onClick={() => setCur(sb)} style={{ position: "relative", border: "none", background: "transparent", textAlign: "left", cursor: "pointer", padding: "6px 8px", minHeight: 30, borderRadius: 8, fontFamily: T.font, fontSize: FZ.sm, fontWeight: cur === sb ? 600 : 500, color: cur === sb ? NAV.inkOn : NAV.ink }}>{sb}</button>)}</div>}
      </React.Fragment>; })}</React.Fragment>; })}
  </nav>;
}
// un menu de choix : lignes de texte, fond pâle au survol, coche pour le choix (V724)
function ChoiceMenu() {
  const [open, setOpen] = useState(false), [v, setV] = useState("Tests"), OPTS = ["Montage méca", "Montage élec", "Tests", "Packaging", "Expédiée"];
  return <div style={{ position: "relative" }} onKeyDown={e => { if (e.key === "Escape") setOpen(false); }}><button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(o => !o)} style={{ ...linkBtn(), fontSize: 14, color: T.ink900, display: "inline-flex", alignItems: "center", gap: 6 }}>État : {v}<NavIcon name="chevronDown" size={14} /></button>
    {open && <div role="listbox" aria-label="État" className="enogia-cl-in" style={{ ...glassPanel(), position: "absolute", top: "100%", left: 0, marginTop: 6, borderRadius: 16, padding: 6, minWidth: 200, zIndex: 5, display: "flex", flexDirection: "column" }}>
      {OPTS.map(o => <button key={o} type="button" role="option" aria-selected={o === v} className="e-hov" onClick={() => { setV(o); setOpen(false); }} style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 34, padding: "0 10px", border: "none", borderRadius: 8, background: "transparent", cursor: "pointer", fontFamily: T.font, fontSize: 14, color: T.ink900, fontWeight: o === v ? 600 : 400, textAlign: "left", "--e-hov-bg": T.surface }}>
        <span style={{ width: 14, display: "inline-flex" }}>{o === v && <NavIcon name="check" size={14} />}</span>{o}</button>)}</div>}</div>;
}

export function Planche({ Fiche }) {
  const S = stageSoft();
  const [seg, setSeg] = useState("open"), [tg, setTg] = useState(true), [tg2, setTg2] = useState(false), [chips, setChips] = useState(["tests"]), [tab, setTab] = useState("resume"), [step, setStep] = useState("tests"), [sel, setSel] = useState("all"), [ok, setOk] = useState(null);
  const rows = DEMO_ROWS.filter(r => r.etat !== "SLOT_LIBRE").slice(0, 4), { sorted, sort, setSort } = useSort(rows, { pj: r => r.pj, depart: r => String(r.depart || "") });
  const glowRef = useRef(null);
  return <div style={{ display: "flex", flexDirection: "column", gap: 28, maxWidth: 1200 }}>
    <div><h1 style={{ margin: 0, fontFamily: T.fontDisplay, fontSize: FZ.xl, fontWeight: 500, color: T.ink900 }}>Planche visuelle du Cockpit</h1>
      <div style={{ fontSize: FZ.sm, color: T.ink700, marginTop: 4, maxWidth: "80ch" }}>Toutes les briques du site sur une page : couleurs, textes, boutons, choix, statuts, tableaux, cartes, fenêtres, messages et animations. Composants réels ; passez en sombre et en téléphone avec la barre de la galerie. Rien n'est enregistré</div></div>

    <Sec title="Couleurs" rule="L'encre fait la structure ; la couleur ne sert qu'à dire quelque chose (état, étape, jugement). Rouge = retard ou défaut seulement, vert = validé">
      <Row gap={14}><Swatch c={T.bg || T.surface} name="Fond de page" ring /><Swatch c={T.surface} name="Surface" ring /><Swatch c={T.card} name="Carte" ring /><Swatch c={T.line} name="Filet" ring />
        <Swatch c={T.ink900} name="Encre" /><Swatch c={T.ink700} name="Texte" /><Swatch c={T.ink500} name="Texte gris" /><Swatch c={T.ink300} name="Discret" /></Row>
      <Row gap={14}><Swatch c={T.red600} name="Retard, défaut" /><Swatch c={T.amber600} name="Vigilance" /><Swatch c={T.emerald600} name="Validé, OK" /><Swatch c={T.info600} name="Information" /><Swatch c={T.violet600} name="Mention @" /></Row>
      <Cap>États d'un PJ</Cap>
      <Row gap={14}>{Object.entries(ETAT_META).map(([k, m]) => <Swatch key={k} c={m.base || m.dot || T.ink300} name={m.label} />)}</Row>
      <Cap>Étapes (Gantt, Calendrier)</Cap>
      <Row gap={14}>{[["arrivee", "Arrivée"], ["production", "Production"], ["tests", "Tests"], ["finProd", "Packing"], ["depart", "Départ"]].map(([k, l]) => <Swatch key={k} c={S[k].solid} name={l} />)}</Row>
      <Cap>Catégories (camemberts : pays, chefs, gammes)</Cap>
      <Row gap={6}>{CAT_PALETTE.map(c => <span key={c} title={c} style={{ width: 40, height: 24, borderRadius: 4, background: c }} />)}</Row>
    </Sec>

    <Sec title="Textes" rule="Funnel Display pour les titres et les chiffres, Satoshi pour le texte et les identifiants (deux polices seulement). Une seule échelle ; rien sous 12 px ; graisses 400, 500, 600">
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {[["hero", 44], ["xxl", 36], ["xl", 28], ["lg", 20]].map(([k, s]) => <div key={k} style={{ fontFamily: T.fontDisplay, fontSize: s, fontWeight: 500, color: T.ink900, lineHeight: 1.15 }}>Titre {s} px <span style={{ fontSize: 12, color: T.ink500, fontFamily: T.font }}>FZ.{k}</span></div>)}
        {[["md", 16], ["sm", 14], ["xs", 12]].map(([k, s]) => <div key={k} style={{ fontSize: s, color: T.ink900 }}>Texte courant {s} px, la machine part le {dateWords("2026-12-30")} <span style={{ fontSize: 12, color: T.ink500 }}>FZ.{k}</span></div>)}
        <div style={{ fontSize: 14, color: T.ink900 }}>Identifiant <span style={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>PJ903-1 · INT-086</span> · chiffres tabulaires <span style={{ fontVariantNumeric: "tabular-nums" }}>1 234,50 €</span></div>
        <div style={{ fontSize: 14, color: T.ink900 }}>Dates en mots : {dateWords("2026-12-09")} · {dateWords("2027-01-03")} · une mention s'écrit <span style={{ color: T.violet600, fontWeight: 500 }}>@Lou Martin</span></div>
      </div>
    </Sec>

    <Sec title="Formes" rule="Rayons 4 · 8 · 12 · 16 · 20. Une carte porte un filet, jamais une ombre ; seul ce qui flotte (menu, bulle, fenêtre) a une ombre et un fond plein">
      <Row gap={14}>{[4, 8, 12, 16, 20].map(r => <div key={r} style={{ width: 90, height: 60, borderRadius: r, border: "1px solid " + T.line, background: T.card, display: "grid", placeItems: "center", fontSize: 12, color: T.ink500 }}>{r} px</div>)}
        <div style={{ width: 160, height: 60, borderRadius: 12, border: "1px solid " + T.line, background: T.card, display: "grid", placeItems: "center", fontSize: 12, color: T.ink700 }}>Carte (filet)</div>
        <div style={{ ...glassPanel(), width: 160, height: 60, borderRadius: 16, display: "grid", placeItems: "center", fontSize: 12, color: T.ink700 }}>Menu, bulle (ombre)</div></Row>
    </Sec>

    <Sec title="Boutons" rule="Pas de fond au repos sauf l'action principale (une seule par écran, en encre) ; secondaire = filet fin ; discret et danger = texte. Un bouton désactivé dit pourquoi au survol">
      <Row><Btn v="pri">Principal</Btn><Btn v="pri" arrow>Ouvrir la fiche</Btn><Btn>Secondaire</Btn><Btn v="ghost">Discret</Btn><Btn v="dan">Supprimer</Btn><Btn disabled title="Choisissez d'abord une machine">Désactivé</Btn></Row>
      <Row><Btn v="pri" size="sm">Petit principal</Btn><Btn size="sm">Petit</Btn><Btn v="ghost" size="sm">Petit discret</Btn><Btn v="dan" size="sm">Petit danger</Btn></Row>
      <Row><IconBtn icon="close" label="Fermer" /><IconBtn icon="edit" label="Modifier" soft /><IconBtn icon="trash" label="Supprimer" size={28} />
        <button type="button" style={linkBtn()}>Lien discret</button><span style={{ fontSize: 14, color: T.ink900, textDecoration: "underline", textUnderlineOffset: 3, textDecorationColor: T.ink300 }}>Lien d'accueil souligné</span>
        <MoreMenu label="Autres actions (exemple)" items={[{ label: "Importer un fichier", onClick: () => notify("Importer (exemple)") }, { label: "Rétablir le modèle", onClick: () => notify("Rétablir (exemple)") }]} /><span style={{ fontSize: 12, color: T.ink500 }}>⋯ = actions rares</span></Row>
      <Row><button type="button" style={{ ...tileBtn(), minWidth: 220 }}><b style={{ fontWeight: 600 }}>Tuile</b><span style={{ fontSize: FZ.xs, color: T.ink700 }}>une carte cliquable en entier</span></button>
        <div className="e-act-scope" style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 12px", border: "1px solid " + T.line, borderRadius: 8, minWidth: 320 }}><span style={{ flex: 1, fontSize: 14 }}>Ligne d'une liste (survolez-la)</span><button type="button" className="e-act" style={linkBtn()}>✓ Fait</button></div></Row>
    </Sec>

    <Sec title="Menus" rule="Menu latéral : rubriques qui se replient, entrée active en gras avec repère, nombre à droite en gris (rouge seulement pour un retard), le chevron seul déplie les sous-pages. Menu de choix : lignes de texte, coche pour le choix ; menu ⋯ : les actions rares">
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "flex-start" }}><SideMenu />
        <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingTop: 8 }}><ChoiceMenu />
          <Row><MoreMenu label="Autres actions (exemple)" items={[{ label: "Importer un fichier", onClick: () => notify("Importer (exemple)") }, { label: "Rétablir le modèle", onClick: () => notify("Rétablir (exemple)") }, { label: "Supprimer", onClick: () => notify("Supprimer (exemple)") }]} /><span style={{ fontSize: 12, color: T.ink500 }}>menu ⋯ (cliquez)</span></Row></div></div>
    </Sec>

    <Sec title="Fiche d'un PJ" rule="Une seule fenêtre pour la Liste, le Gantt, le Calendrier et l'accueil : anneau d'avancement, étape et sa signification, ruban des étapes, mini-frise, pastilles, dernier commentaire, actions. Au téléphone elle monte du bas">
      {Fiche ? <Fiche /> : <span style={{ fontSize: 14, color: T.ink500 }}>La fiche s'ouvre depuis la galerie</span>}
    </Sec>

    <Sec title="Choix et filtres" rule="Choix exclusif = mots + point (Segmented) ; bascule = interrupteur (Chip toggle) ; filtres multiples = puces avec leur nombre ; liste de choix = texte avec chevron">
      <Row gap={18}><Segmented label="Exemple" value={seg} onChange={setSeg} options={[["open", "Ouvertes 9"], ["done", "Faites 23"], ["all", "Toutes"]]} />
        <Chip toggle on={tg} onClick={() => setTg(v => !v)}>Week-ends</Chip><Chip toggle on={tg2} onClick={() => setTg2(v => !v)}>Par projet</Chip>
        <select value={sel} onChange={e => setSel(e.target.value)} aria-label="Gamme" className="e-sel" style={selInk()}><option value="all">Toutes les gammes</option><option value="20">20LT</option><option value="180">180LT</option></select></Row>
      <ChipGroup label="États" multi value={chips} onChange={setChips} options={[["meca", "Montage méca", 2], ["elec", "Montage élec", 1], ["tests", "Tests", 1], ["pack", "Packaging", 1]]} />
      <Row><span style={{ fontSize: 14, color: T.ink700 }}>Checklist :</span>
        {["ok", "nok"].map(k => { const on = ok === k, c = k === "ok" ? T.emerald600 : T.red600; return <button key={k} type="button" aria-pressed={on} onClick={e => { setOk(on ? null : k); if (!on && k === "ok") checkOn(e.currentTarget); }}
          style={{ minHeight: 32, padding: "0 14px", borderRadius: 8, border: "1px solid " + (on ? c : T.line), background: on ? c : "transparent", color: on ? inkOn(c) : T.ink900, fontFamily: T.font, fontSize: 14, fontWeight: 600, cursor: "pointer" }}>{k === "ok" ? "OK" : "NOK"}</button>; })}
        <span style={{ fontSize: 12, color: T.ink500 }}>OK vert plein, NOK rouge plein</span></Row>
    </Sec>

    <Sec title="Statuts et repères" rule="Un statut = point + mot, sans fond ; un retard = petite horloge rouge + mot ; un autre défaut = point rouge ; un repère en tête de ligne n'a pas de fond (chiffre dans la couleur du jugement)">
      <Row gap={16}><Pill tone="ok">Validé</Pill><Pill tone="warn">En attente</Pill><Pill tone="bad">En retard</Pill><Pill tone="neutral">Brouillon</Pill><Pill tone="muted">Archivé</Pill>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: T.red600, fontWeight: 600 }}><Dot c={T.red600} late />14 en retard</span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: T.ink900 }}><Dot c={T.emerald600} />Confirmée</span></Row>
      <Row gap={16}>{rows.map(r => <PjPlate key={r.pj} pj={r.pj} />)}</Row>
      <Row gap={18}><DateChip d="2026-12-17" /><DateChip d="2026-12-02" tone="bad" /><LeadChip tone="bad">+7 j</LeadChip><LeadChip>0</LeadChip>
        <HoverPop render={() => <div style={{ fontSize: 13, color: T.ink900 }}>Bulle d'information au survol : détail court</div>}><span style={{ fontSize: 14, color: T.ink900, textDecoration: "underline dotted", textUnderlineOffset: 3 }}>Survolez-moi</span></HoverPop></Row>
    </Sec>

    <Sec title="Chiffres clés et tableau" rule="Libellé gris au-dessus, chiffre en grand, explication dessous ; tableau : en-têtes 12 px gris triables, lignes de 36 px, chiffres à droite, tiret gris pour une valeur absente">
      <KpiRow band items={[[12, "En production"], [4, "Départs à 30 jours"], [3, "En retard", T.red600, "sur le départ initial"], [0, "Rapports en retard"]]} />
      <div style={{ background: T.card, border: "1px solid " + T.line, borderRadius: 12, padding: "4px 8px", overflowX: "auto" }}><table style={{ borderCollapse: "collapse", width: "100%", minWidth: 420 }}>
        <thead><tr><SortTh label="N° PJ" col="pj" sort={sort} onSort={setSort} /><th style={tableTh()}>Projet</th><SortTh label="Départ" col="depart" sort={sort} onSort={setSort} num /></tr></thead>
        <tbody>{sorted.map(r => <tr key={r.pj}><td style={tableTd()}><PjPlate pj={r.pj} /></td><td style={tableTd()}>{getPjMeta(r.pj, r).nomProjet || "—"}</td><td style={tableTd({ num: true })}>{dateWords(String(r.depart || "").slice(0, 10))}</td></tr>)}</tbody></table></div>
    </Sec>

    <Sec title="Blocs" rule="Carte à filet, onglets soulignés (le trait glisse), ruban d'étapes, mode d'emploi replié, état vide qui dit quoi faire">
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 12 }}>
        <Panel level={3} title="Carte" right={<Btn v="ghost" size="sm">Action</Btn>}><div style={{ fontSize: FZ.sm, color: T.ink700 }}>Un titre, un contenu, une action à droite du titre</div><HowTo>Le mode d'emploi se replie ici, jamais en phrase sous la vue</HowTo></Panel>
        <Panel level={3}><EmptyState compact icon="inbox" title="Aucune demande pour l'instant" hint="Taguez quelqu'un avec @ dans le commentaire d'un PJ" /></Panel></div>
      <Tabs label="Rubriques" value={tab} onChange={setTab} tabs={[{ id: "resume", label: "Résumé" }, { id: "tests", label: "Tests", badge: "1 NOK", warn: true }, { id: "turbine", label: "Turbine" }, { id: "comments", label: "Commentaires", badge: 3 }]} />
      <StepRibbon label="Parcours de la machine" cur={3} focus={step} onFocus={setStep} color={S.tests.solid} steps={[{ id: "pre", label: "Avant production", flex: 3 }, { id: "meca", label: "Montage méca" }, { id: "elec", label: "Montage élec" }, { id: "tests", label: "Tests" }, { id: "pack", label: "Packing" }, { id: "dep", label: "Départ" }]} />
    </Sec>

    <Sec title="Fenêtres et messages" rule="Fenêtre : fond assombri, entrée 240 ms, Échap ferme, « Annuler » sans cadre. Message court en bas ; « Annuler » quand l'action se défait ; une erreur dit quoi faire">
      <Row><Btn onClick={() => askConfirm({ title: "Supprimer l'action 2 ?", message: "Étiquettes de câbles à refaire côté armoire", confirmLabel: "Supprimer", danger: true })}>Ouvrir une confirmation</Btn>
        <Btn onClick={() => notify("Demande faite : PJ901", "ok", { label: "Annuler", onClick: () => notify("Demande rouverte") })}>Message avec « Annuler »</Btn>
        <Btn onClick={() => notify("Enregistré", "ok")}>Message simple</Btn><Btn onClick={() => notify("Erreur lors de l'enregistrement : vérifiez votre réseau et réessayez")}>Message d'erreur</Btn></Row>
    </Sec>

    <Sec title="Animations" rule="150 à 300 ms, transform et opacité seulement ; jamais au premier affichage ; tout s'arrête si le poste demande moins de mouvement (dans ce cas « Jouer » ne fait rien). Confettis réservés aux moments rares (expédition)">
      <CountDemo /><PageInDemo />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 12 }}>
        <Fx name="Coche validée" rule="checkOn : une case ou un OK de checklist qui passe à « fait »" play={el => checkOn(el.firstChild)} target={<span style={{ display: "inline-grid", placeItems: "center", width: 28, height: 28, borderRadius: 8, background: T.emerald600, color: inkOn(T.emerald600), fontWeight: 600 }}>✓</span>} />
        <Fx name="Tampon « VALIDÉ »" rule="stampOn / validated : une rubrique ou une fiche validée" play={el => stampOn(el.firstChild)} target={<div style={{ padding: "10px 16px", border: "1px solid " + T.line, borderRadius: 12, fontSize: 14 }}>Rubrique électrique</div>} />
        <Fx name="Gerbe" rule="burstAt / validated({ big }) : tout est validé (RAI signée, checklist complète)" play={el => burstAt(el.firstChild)} target={<Btn v="pri" size="sm">Signer</Btn>} />
        <Fx name="Champ enregistré" rule="savedAt : pulsation + « ✓ » qui monte sur un champ modifié" play={el => savedAt(el.firstChild)} target={<input defaultValue="R-160" aria-label="Exemple de champ" style={{ border: "1px solid " + T.line, borderRadius: 8, padding: "6px 10px", fontFamily: T.font, fontSize: 14, background: T.card, color: T.ink900 }} />} />
        <Fx name="« +1 » qui monte" rule="riseAt : un compteur qui augmente" play={el => riseAt(el.firstChild, "+1")} target={<span style={{ fontFamily: T.fontDisplay, fontSize: 28, color: T.ink900 }}>7</span>} />
        <Fx name="Carte qui s'illumine" rule="fxPlay(…, « e-fx-glowcard ») : une rubrique complète" play={() => fxPlay(glowRef.current, "e-fx-glowcard")} target={<div ref={glowRef} style={{ padding: "10px 16px", border: "1px solid " + T.line, borderRadius: 12, fontSize: 14, background: T.card }}>Rubrique mécanique</div>} />
        <Fx name="Pulsation" rule="fxPlay(…, « e-fx-pulse ») : une valeur qui vient de changer" play={el => fxPlay(el.firstChild, "e-fx-pulse")} target={<Pill tone="ok">Acceptée</Pill>} />
        <Fx name="Bandeau de réussite" rule="celebrate : un moment marquant (arrivée confirmée, machine expédiée)" play={() => celebrate({ title: "Machine expédiée : PJ901", sub: "Papeterie du Nord" })} target={<span style={{ fontSize: 12, color: T.ink500 }}>bandeau en bas de l'écran</span>} />
        <Fx name="Confettis" rule="confetti : réservé à l'expédition d'une machine" play={() => confetti()} target={<span style={{ fontSize: 12, color: T.ink500 }}>sur tout l'écran</span>} />
      </div>
      <Cap>Animations continues permises (immobiles si moins de mouvement) : cycle ORC de l'écran de connexion, halo de la carte des PJ, véhicules du widget transports, halo de « RAI ! » dans la Liste</Cap>
    </Sec>
    <Toaster />
  </div>;
}
