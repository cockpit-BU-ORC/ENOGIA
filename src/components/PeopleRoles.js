import React, { useMemo, useState } from "react";
import { T, FZ } from "../theme";
import { PjPlate, chipStyle, notify, HowTo, Chip, Segmented, selInk, tableTh, tableTd } from "./SharedUI";
import { btn } from "../theme";
import { MoreMenu } from "./MoreMenu";
import { SKILLS, skillsOf, setTesterSkill, cotechNext, setCorrecteurSkill } from "../skills";
import { useMentions } from "../mentionContext";
import { RAI_POLES, poleName } from "../raiPoles";
import { ROLES as ROLES0, ROLE_BLOCKS, profileOf, setProfile, chefNames, pjsOfProfile, removePerson, parsePeopleList } from "../profiles";
import { nameFromEmail } from "../mentions";
import { askConfirm } from "../confirm";

// v188 — Manager › Réglages › Personnes et rôles : pour chaque compte, le rôle (donc l'accueil qu'il voit) et ses PJ.
// Les PJ s'associent un par un, ou d'un coup en choisissant un nom de chef de projet (tous ses PJ, y compris les futurs).
// v238 : retirer une personne (gardée à part, « Rétablir ») ; coller une liste d'adresses @enogia.com — les personnes ajoutées
// reçoivent un rôle et peuvent être taguées (@) avant leur première connexion.
const lc = v => String(v || "").trim().toLowerCase();
const chip = chipStyle; // v311 : puce commune
const field = () => ({ padding: "6px 10px", borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontSize: FZ.sm, fontFamily: T.font, minHeight: 32, boxSizing: "border-box" });

// v524 (« les rôles ne se mettent pas à jour sur la sous-page Personnes ») : la liste des rôles est celle de Gestion des accès › Rôles (ajouts, noms)
export function PeopleRoles({ profiles, saveProfiles, data, roles, testsDoc, saveTests, prodAt, setCorrecteurs }) {
  const ROLES = Array.isArray(roles) && roles.length ? roles : ROLES0;
  const ctx = useMentions();
  const rows = useMemo(() => (data || []).filter(r => r && r.pj && r.etat !== "SLOT_LIBRE"), [data]);
  const chefs = useMemo(() => chefNames(rows), [rows]);
  const [q, setQ] = useState(""), [newEmail, setNewEmail] = useState(""), [open, setOpen] = useState(null), [err, setErr] = useState("");
  const [bulk, setBulk] = useState(null), [bulkMsg, setBulkMsg] = useState(""), [showRemoved, setShowRemoved] = useState(false);
  const [sortBy, setSortBy] = useState("nom"); // v540 (demandé : « classer les rôles par ordre alphabétique ») : tri par nom, rôle ou pôle
  const [rf, setRf] = useState("*"); // v283 : filtre par rôle (« * » = toutes, « » = automatique)
  const removed = useMemo(() => Object.values((profiles && profiles.byEmail) || {}).filter(p => p && p.email && p.removed).sort((a, b) => (a.name || a.email).localeCompare(b.name || b.email, "fr")), [profiles]);
  const people = useMemo(() => {
    const m = new Map();
    (ctx.options || []).forEach(o => { if (o.email) m.set(lc(o.email), { email: lc(o.email), name: o.name || nameFromEmail(o.email) }); });
    Object.values((profiles && profiles.byEmail) || {}).forEach(p => { if (p && p.email && !p.removed && !m.has(lc(p.email))) m.set(lc(p.email), { email: lc(p.email), name: p.name || nameFromEmail(p.email) }); });
    return [...m.values()].sort((a, b) => a.name.localeCompare(b.name, "fr"));
  }, [ctx.options, profiles]);
  const roleLabel = id => ((ROLES.find(x => x[0] === id) || [0, "Automatique"])[1]);
  const shown = people.filter(p => (!q.trim() || (p.name + " " + p.email).toLowerCase().includes(q.trim().toLowerCase())) && (rf === "*" || (profileOf(profiles, p.email).role || "") === rf))
    .sort((a, b) => { const pa = profileOf(profiles, a.email), pb = profileOf(profiles, b.email), k = x => (sortBy === "role" ? roleLabel(x.role) : sortBy === "pole" ? poleName(x.pole) || "~" : "");
      return (sortBy === "nom" ? 0 : k(pa).localeCompare(k(pb), "fr")) || a.name.localeCompare(b.name, "fr"); });
  const ROLES_AZ = [...ROLES].sort((a, b) => a[1].localeCompare(b[1], "fr"));
  const save = (email, patch) => saveProfiles(setProfile(profiles, email, patch));
  // v707 (audit R3) : compétences cochables, chacune écrite dans sa source (src/skills.js) ; une source absente = case masquée
  const skillOk = k => (k === "testeur" ? !!saveTests && !!testsDoc : k === "correcteur" ? !!setCorrecteurs && !!prodAt : true);
  const flipSkill = async (p, pr, k, on) => {
    if (k === "testeur") { const r = setTesterSkill(testsDoc, { email: p.email, name: pr.name || p.name }, on); if (r.error) { notify(r.error); return; } if (r.doc !== testsDoc) await saveTests(r.doc); return; }
    if (k === "correcteur") { await setCorrecteurs(setCorrecteurSkill(prodAt.correcteurs, p.email, on)); return; }
    save(p.email, { cotech: cotechNext(pr.cotech || "", k, on), name: pr.name || p.name });
  };
  const add = () => {
    const v = lc(newEmail);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { setErr("Adresse e-mail invalide."); return; }
    setErr(""); const pr = profileOf(profiles, v); saveProfiles(setProfile(profiles, v, { name: pr.name || nameFromEmail(v), removed: false })); setNewEmail(""); setOpen(v);
  };
  const remove = async p => { if (await askConfirm({ title: "Retirer " + p.name + " de la liste ?", message: "Son rôle et ses PJ sont effacés ; vous pourrez la rétablir (Personnes retirées).", confirmLabel: "Retirer la personne", danger: true })) { saveProfiles(removePerson(profiles, p.email)); if (open === p.email) setOpen(null); } };
  const addBulk = () => {
    const list = parsePeopleList(bulk);
    if (!list.length) { setBulkMsg("Aucune adresse @enogia.com trouvée."); return; }
    let next = profiles, n = 0;
    list.forEach(({ email, name }) => { const pr = profileOf(next, email), known = people.some(x => x.email === email); if (!known) n++; next = setProfile(next, email, { name: pr.name || name || nameFromEmail(email), removed: false }); });
    saveProfiles(next); setBulk(null); setBulkMsg(n + " personne" + (n > 1 ? "s" : "") + " ajoutée" + (n > 1 ? "s" : "") + (list.length > n ? ", " + (list.length - n) + " déjà dans la liste" : "") + ".");
  };
  const counts = [["*", "Toutes", people.length], ...ROLES.map(([id, l]) => [id, l, people.filter(p => profileOf(profiles, p.email).role === id).length]), ["", "Automatique", people.filter(p => !profileOf(profiles, p.email).role).length]].filter(x => x[0] === "*" || x[2] > 0);

  // v785 (maquette v785, A1) : tableau en lecture (V772) ; une ligne s'ouvre en modification au clic : rôle, pôle, compétences
  // en interrupteurs, accueil et PJ, « Retirer » en texte rouge ; explication dans « Comment faire ? », actions rares dans ⋯
  const skillNames = (pr, p) => { const sk = skillsOf({ profile: pr, testsDoc, prodAt, email: p.email }); return SKILLS.filter(([k]) => skillOk(k) && sk[k]).map(([, l]) => l); };
  const th = tableTh(), td = tableTd();
  return (<div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <div className="e-tb" style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher une personne" aria-label="Rechercher une personne" style={{ ...field(), flex: "1 1 200px", maxWidth: 280 }} />
      <input value={newEmail} onChange={e => { setNewEmail(e.target.value); setErr(""); }} onKeyDown={e => { if (e.key === "Enter") add(); }} placeholder="prenom.nom@enogia.com" aria-label="Ajouter une personne par e-mail" style={{ ...field(), flex: "1 1 220px", maxWidth: 280 }} />
      <button className="e-btn e-btn-sec" type="button" onClick={add} style={btn("sec", "md")}>Ajouter</button>
      <HowTo>Le rôle choisit la page d'accueil de la personne. Associez-lui ses PJ un par un, ou tous ceux d'un chef de projet d'un coup (les prochains PJ de ce chef s'ajoutent tout seuls). « Automatique » : direction pour vous, testeur si la personne est dans la liste des testeurs, chef de projet si son nom figure sur des fiches. Les compétences (testeur, CoTech, correcteur des temps) s'ajoutent au rôle et s'enregistrent directement dans Tests, CoTech et Production ORC. Un clic sur une ligne l'ouvre en modification ; chaque changement s'enregistre tout de suite</HowTo>
      <span style={{ marginLeft: "auto" }}><MoreMenu items={[{ label: "Coller une liste d'adresses", onClick: () => { setBulk(""); setBulkMsg(""); } }, ...(removed.length ? [{ label: (showRemoved ? "Cacher" : "Voir") + " les personnes retirées (" + removed.length + ")", onClick: () => setShowRemoved(v => !v) }] : [])]} /></span>
      {bulk !== null && <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 6 }}>
        <textarea value={bulk} onChange={e => { setBulk(e.target.value); setBulkMsg(""); }} rows={6} aria-label="Liste de personnes à ajouter" placeholder={"Une personne par ligne :\nPrénom NOM <prenom.nom@enogia.com>\nou simplement prenom.nom@enogia.com"} style={{ ...field(), width: "100%", fontFamily: T.fontMono, fontSize: FZ.xs, resize: "vertical" }} />
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <button className="e-btn e-btn-pri" type="button" onClick={addBulk} style={btn("pri", "sm")}>Ajouter {parsePeopleList(bulk).length || ""} personne{parsePeopleList(bulk).length > 1 ? "s" : ""}</button>
          <button className="e-btn e-btn-ghost" type="button" onClick={() => setBulk(null)} style={btn("ghost", "sm")}>Annuler</button>
          <span style={{ fontSize: FZ.xs, color: T.ink500 }}>Seules les adresses @enogia.com sont gardées. Les personnes ajoutées peuvent être taguées avant leur première connexion</span>
        </div>
      </div>}
      {bulkMsg && <span role="status" style={{ fontSize: FZ.xs, color: T.ink700, fontWeight: 500 }}>{bulkMsg}</span>}
      {err && <span role="alert" style={{ fontSize: FZ.xs, color: T.red600, fontWeight: 500 }}>{err}</span>}
    </div>
    <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
      <label style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: FZ.xs, color: T.ink500 }}>Rôle<select className="e-sel" value={rf} onChange={e => setRf(e.target.value)} style={selInk()}>{counts.map(([id, l, n]) => <option key={id || "auto"} value={id}>{l} ({n})</option>)}</select></label>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: FZ.xs, color: T.ink500 }}>Trier par<Segmented label="Trier" options={[["nom", "Nom"], ["role", "Rôle"], ["pole", "Pôle"]]} value={sortBy} onChange={setSortBy} /></span>
    </div>
    <div className="e-people" style={{ overflowX: "auto", containerType: "inline-size", containerName: "epeople" }}>
      {shown.length === 0 && <div style={{ padding: 16, fontSize: FZ.sm, color: T.ink500 }}>{rf !== "*" ? "Aucune personne avec ce rôle" : "Aucune personne. Les comptes apparaissent ici après leur première connexion, ou ajoutez-les par e-mail"}</div>}
      {shown.length > 0 && <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr><th style={th}>Personne</th><th className="e-pp-hide" style={th}>Adresse</th><th style={th}>Rôle</th><th className="e-pp-hide" style={th}>Pôle</th><th className="e-pp-hide" style={th}>Compétences</th><th className="e-pp-hide" style={{ ...th, textAlign: "right" }}>PJ</th></tr></thead>
        <tbody>{shown.map((p, i) => {
          const pr = profileOf(profiles, p.email), mine = pjsOfProfile(pr, rows), isOpen = open === p.email, sk = skillNames(pr, p);
          if (!isOpen) return (<tr key={p.email} className="e-hov" tabIndex={0} onClick={() => setOpen(p.email)} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(p.email); } }} aria-label={"Modifier " + p.name} style={{ "--e-hov-bg": T.surface, cursor: "pointer" }}>
            <td style={{ ...td, fontWeight: 600, color: T.ink900, whiteSpace: "nowrap" }}>{p.name}</td>
            <td className="e-pp-hide" style={{ ...td, fontFamily: T.fontMono, fontSize: FZ.xs, color: T.ink500, maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={p.email}>{p.email}</td>
            <td style={{ ...td, color: pr.role ? T.ink900 : T.ink500 }}>{pr.role ? roleLabel(pr.role) : "Automatique"}</td>
            <td className="e-pp-hide" style={{ ...td, color: pr.pole ? T.ink900 : T.ink500 }}>{poleName(pr.pole) || "—"}</td>
            <td className="e-pp-hide" style={{ ...td, color: sk.length ? T.ink900 : T.ink500 }}>{sk.length ? sk.join(" · ") : "—"}</td>
            <td className="e-pp-hide" style={{ ...td, textAlign: "right", fontVariantNumeric: "tabular-nums", color: mine.length ? T.ink900 : T.ink500 }}>{mine.length || "—"}</td>
          </tr>);
          return (<tr key={p.email}><td colSpan={6} style={{ ...td, background: T.surface, padding: "12px 14px" }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap", marginBottom: 10 }}><b style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900 }}>{p.name}</b><span style={{ fontSize: FZ.xs, color: T.ink500, fontFamily: T.fontMono, overflowWrap: "anywhere" }}>{p.email}</span></div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,200px),1fr))", gap: "10px 16px" }}>
              <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: FZ.xs, color: T.ink500 }}>Rôle
                <select value={pr.role} onChange={e => save(p.email, { role: e.target.value, name: pr.name || p.name })} style={field()}><option value="">Automatique</option>{ROLES_AZ.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select></label>
              <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: FZ.xs, color: T.ink500 }} title="Pôle : les actions de RAI de ce pôle apparaissent dans ses Demandes">Pôle
                <select value={poleName(pr.pole)} onChange={e => save(p.email, { pole: e.target.value, name: pr.name || p.name })} style={field()}><option value="">Sans pôle</option>{RAI_POLES.map(x => <option key={x} value={x}>{x}</option>)}</select></label>
            </div>
            {/* v707 (audit R3) : compétences en plus du rôle ; v785 : interrupteurs (V723) */}
            <div style={{ fontSize: FZ.xs, color: T.ink500, margin: "12px 0 4px" }}>Compétences</div>
            <div role="group" aria-label={"Compétences de " + p.name} style={{ display: "flex", gap: "4px 12px", flexWrap: "wrap" }}>{(() => { const skm = skillsOf({ profile: pr, testsDoc, prodAt, email: p.email }); return SKILLS.filter(([k]) => skillOk(k)).map(([k, l, d]) => <Chip toggle key={k} on={!!skm[k]} title={d} onClick={() => flipSkill(p, pr, k, !skm[k])}>{l}</Chip>); })()}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {/* v191 : le super admin choisit les blocs de l'accueil de chaque personne (plus de sélecteur sur l'accueil lui-même) */}
            <div>
              <div style={{ fontSize: FZ.xs, fontWeight: 500, color: T.ink700, margin: "8px 0 6px" }}>Blocs de son accueil</div>
              {!pr.role ? <span style={{ fontSize: FZ.xs, color: T.ink500 }}>Choisissez d'abord un rôle : « Automatique » garde l'accueil général.</span>
                : <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{(ROLE_BLOCKS[pr.role] || []).map(([id, l]) => { const all = (ROLE_BLOCKS[pr.role] || []).map(x => x[0]), cur = pr.blocks || all, on = cur.includes(id); return (
                  <button className="e-chip" key={id} type="button" aria-pressed={on} onClick={() => save(p.email, { name: pr.name || p.name, blocks: on ? cur.filter(x => x !== id) : [...cur, id] })} style={chip(on)}>{on ? "✓ " : ""}{l}</button>); })}</div>}
            </div>
            <div>
              <div style={{ fontSize: FZ.xs, fontWeight: 500, color: T.ink700, margin: "8px 0 6px" }}>Tous les PJ d'un chef de projet</div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {chefs.length === 0 && <span style={{ fontSize: FZ.xs, color: T.ink500 }}>Aucun chef de projet renseigné dans les fiches</span>}
                {chefs.map(c => { const on = pr.chefs.map(lc).includes(lc(c.name)); return (
                  <button className="e-chip" key={c.name} type="button" aria-pressed={on} onClick={() => save(p.email, { name: pr.name || p.name, chefs: on ? pr.chefs.filter(x => lc(x) !== lc(c.name)) : [...pr.chefs, c.name] })} style={chip(on)}>{c.name} <span style={{ fontWeight: 500, color: on ? T.teal600 : T.ink500 }}>{c.n}</span></button>); })}
              </div>
            </div>
            <div>
              <div style={{ fontSize: FZ.xs, fontWeight: 500, color: T.ink700, margin: "0 0 6px" }}>PJ ajoutés un par un</div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                {pr.pjs.map(pj => <span key={pj} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><PjPlate pj={pj} /><button className="e-hov" type="button" aria-label={"Retirer " + pj} onClick={() => save(p.email, { pjs: pr.pjs.filter(x => x !== pj) })} style={{ "--e-hov-bg": T.surfaceAlt, border: "none", background: "transparent", color: T.ink500, cursor: "pointer", minWidth: 24, minHeight: 24, fontSize: 14 }}>×</button></span>)}
                <input list={"pjs-" + i} placeholder="Ajouter un PJ" aria-label={"Ajouter un PJ à " + p.name} style={{ ...field(), width: 150 }}
                  onKeyDown={e => { if (e.key === "Enter") { const v = e.target.value.trim().toUpperCase(); if (rows.some(r => r.pj === v) && !pr.pjs.includes(v)) { save(p.email, { name: pr.name || p.name, pjs: [...pr.pjs, v] }); e.target.value = ""; } } }} />
                <datalist id={"pjs-" + i}>{rows.map(r => <option key={r.pj} value={r.pj}>{getNom(r)}</option>)}</datalist>
              </div>
            </div>
            {mine.length > 0 && <div style={{ fontSize: FZ.xs, color: T.ink500 }}>Au total : {mine.slice(0, 30).join(", ")}{mine.length > 30 ? "…" : ""}</div>}
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 12 }}>
              {lc(p.email) !== lc(ctx.me) && <button className="e-btn e-btn-dan" type="button" onClick={() => remove(p)} style={btn("dan", "sm")}>Retirer {p.name}</button>}
              <button className="e-btn e-btn-sec" type="button" onClick={() => setOpen(null)} style={{ ...btn("sec", "sm"), marginLeft: "auto" }}>Fermer</button>
            </div>
          </td></tr>);
        })}</tbody>
      </table>}
    </div>
    {removed.length > 0 && showRemoved && <div style={{ borderTop: "1px solid " + T.line }}>
      <div style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900, padding: "10px 0 4px" }}>Personnes retirées ({removed.length})</div>
      {removed.map(p => <div key={p.email} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderTop: "1px solid " + T.line }}>
        <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: FZ.sm, color: T.ink700 }}>{p.name || nameFromEmail(p.email)}</div><div style={{ fontSize: FZ.xs, color: T.ink500, fontFamily: T.fontMono }}>{p.email}</div></div>
        <button className="e-btn e-btn-sec" type="button" onClick={() => saveProfiles(removePerson(profiles, p.email, false))} style={btn("sec", "sm")}>Rétablir</button>
      </div>)}
    </div>}
  </div>);
}
const getNom = r => String(r.nomProjet || r.client || "");
