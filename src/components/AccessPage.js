// v305 → v308 (demandé : « trop complexe ; une sous-page pour gérer les rôles (création et attribution de personnes) et une page avec
// les accès pour chaque page / sous-page ») : Régler › Accès — super admin seul, deux sous-pages (même sélecteur que le reste du site).
//  · Rôles : liste des rôles (nombre de personnes) ; le rôle choisi montre ses membres (× = retirer → Autres personnes) et
//    « Ajouter des personnes » (recherche, cases à cocher, rôle actuel affiché). Nouveau rôle, renommer, supprimer (rôles créés ici).
//  · Accès : un rôle à la fois ; chaque page et chaque sous-page a son niveau (Masqué, Lecture, Modifier, Admin) ; changer une page
//    change ses sous-pages ; « Copier les accès de… » ; aperçu du menu du rôle. Activation des nouveaux accès en tête.
// Brouillon commun aux deux sous-pages : « Enregistrer » écrit planning/profiles (rôles des personnes) et planning/access.
import React, { useMemo, useState } from "react";
import { T, btn } from "../theme";
import { PlanSwitch } from "./PlanSwitch";
import { PageHead } from "./SharedUI";
import { askConfirm } from "../confirm";
import { useUnsavedGuard } from "../unsavedGuard";
import { profileOf, setProfile, isRemoved } from "../profiles";
import { ACCESS_PAGES, LEVELS, LEVEL_LABEL, levelsOf, rolesOf, slugRole, setLevel, copyRole, BUILTIN_ROLE_IDS, peoplePages } from "../access";
import { tableTh, tableTd } from "./SharedUI";
import { useColFilters, FilterTh, FilterChips } from "./ColFilter";
import { useFitHeight } from "../fitHeight";
import { AF } from "../autoFocusOk";
import { MoreMenu } from "./MoreMenu";
import { nameFromEmail } from "../mentions";
import { useIsPhone } from "../useIsPhone";

const card = { get background() { return T.card; }, borderRadius: 12, padding: "14px 16px", minWidth: 0  }; // v346 : accesseurs (suivent le clair / sombre)
const h3 = { margin: "0 0 4px", fontFamily: T.fontDisplay, fontSize: 16, fontWeight: 600, get color() { return T.ink900; } }; // v433 (audit, C1) : accesseur, sinon le titre garde l'encre du clair en sombre
const hint = { margin: "0 0 10px", fontSize: 13, get color() { return T.ink500; } }; // v346 : accesseurs (suivent le clair / sombre)
const initials = (name, email) => { const s = String(name || email || "?").replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean); return ((s[0] || "?")[0] + ((s[1] || "")[0] || "")).toUpperCase(); };
const Avatar = ({ p }) => <span aria-hidden="true" style={{ width: 28, height: 28, borderRadius: 999, background: T.surfaceAlt, color: T.ink700, display: "grid", placeItems: "center", fontFamily: T.fontDisplay, fontWeight: 600, fontSize: 12, flex: "0 0 28px" }}>{initials(p.name, p.email)}</span>;
const field = { minHeight: 34, get border() { return "1px solid " + T.line; }, borderRadius: 8, get background() { return T.card; }, get color() { return T.ink900; }, padding: "0 10px", get fontFamily() { return T.font; }, fontSize: 13, minWidth: 0  }; // v346 : accesseurs (suivent le clair / sombre)

// Choix du niveau : 4 segments (Masqué, Lecture, Modifier, Admin)
// v785 (maquette v785) : niveaux en mots à l'encre, point devant le choix (Segmented, V723) — plus de cases colorées
function LevelPicker({ value, onChange, label, min }) {
  return <div role="radiogroup" aria-label={label} style={{ display: "inline-flex", gap: 6, flexShrink: 0, flexWrap: "wrap" }}>
    {LEVELS.map(l => { const on = value === l, off = min && LEVELS.indexOf(l) < LEVELS.indexOf(min);
      return <button className="e-hov-ink e-seg" key={l} type="button" role="radio" aria-checked={on} disabled={off} onClick={() => onChange(l)} title={off ? "Cette page reste toujours visible" : LEVEL_LABEL[l]}
        style={{ "--e-hov-ink": T.ink900, position: "relative", border: "none", borderRadius: 8, minHeight: 30, padding: "0 6px", cursor: off ? "not-allowed" : "pointer", fontFamily: T.font, fontSize: 13, fontWeight: on ? 600 : 500, opacity: off ? .45 : 1, background: "transparent", color: on ? T.ink900 : T.ink500 }}>{LEVEL_LABEL[l]}{on && <span aria-hidden="true" style={{ position: "absolute", left: "50%", bottom: 1, width: 5, height: 5, marginLeft: -2.5, borderRadius: 999, background: T.ink900 }} />}</button>; })}
  </div>;
}

// v708 (audit V690, R4) : « Qui a quoi » — une ligne par personne, une colonne par page, le niveau dans chaque case (lecture seule,
// brouillon compris). Lettre + couleur (second signe) : L Lecture, M Modifier, A Admin, tiret = masqué. Clic sur un rôle = ses accès.
const LV_WORD = { n: "—", r: "lecture", w: "modifier", a: "admin" }; // v785 (C1) : le mot en clair, plus de lettre ni de fond
const LV_RANK = { n: 0, r: 1, w: 2, a: 3 };
function WhoHasWhat({ rows, roleName, onRole }) {
  const get = { nom: r => r.name || r.email, role: r => (r.owner ? "Propriétaire" : roleName(r.role)) };
  const sortBy = { admin: r => r.admin, ...Object.fromEntries(ACCESS_PAGES.map(p => [p.id, r => LV_RANK[r.lv[p.id]]])) };
  const fc = useColFilters(rows, { ...get, ...sortBy }, { sortBy });
  const [fitRef, fitH] = useFitHeight({ min: 320 });
  const nAdm = rows.filter(r => !r.owner && r.admin > 0).length, phone = useIsPhone();
  // v850 (lot 9 téléphone, maquette v850-telephone-lot9) : au téléphone, une carte par personne — rôle, puis ses pages groupées par niveau
  const byLv = r => ["a", "w", "r"].map(l => [l, ACCESS_PAGES.filter(p => r.lv[p.id] === l).map(p => p.l)]).filter(([, a]) => a.length);
  if (phone) return <section style={{ display: "flex", flexDirection: "column", gap: 8 }} aria-labelledby="qui-h">
    <h2 id="qui-h" style={h3}>Qui a quoi</h2>
    <p style={{ ...hint, margin: 0 }}>Le niveau de chaque personne sur chaque page, tiré de son rôle (brouillon compris). Toucher un rôle ouvre ses accès</p>
    <FilterChips fc={fc} labels={{ role: "Rôle" }} />
    <ul aria-label="Qui a quoi" style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
      {fc.rows.map(r => <li key={r.email} style={{ background: T.card, borderRadius: 12, padding: "10px 12px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 32 }}><b style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 600, color: T.ink900, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.name || r.email}</b>
          {r.owner ? <span style={{ fontSize: 13, color: T.ink700 }}>Propriétaire</span> : <button type="button" onClick={() => onRole(r.role)} style={{ all: "unset", position: "relative", cursor: "pointer", fontSize: 13, color: T.ink700, textDecoration: "underline", textDecorationColor: T.ink300, textUnderlineOffset: 3, minHeight: 44, display: "inline-flex", alignItems: "center" }}>{roleName(r.role)}</button>}</div>
        {r.owner ? <div style={{ fontSize: 13, color: T.ink700 }}>Admin partout</div> : byLv(r).map(([l, a]) => <div key={l} style={{ fontSize: 13, color: T.ink700, marginTop: 2 }}><span style={{ color: T.ink900, fontWeight: l === "a" ? 600 : 500 }}>{LEVEL_LABEL[l]}</span> : {a.join(", ")}</div>)}
        {!r.owner && !byLv(r).length && <div style={{ fontSize: 13, color: T.ink500 }}>Aucune page</div>}
      </li>)}</ul>
  </section>;
  return <section style={{ ...card, display: "flex", flexDirection: "column", gap: 10 }} aria-labelledby="qui-h">
    <h2 id="qui-h" style={h3}>Qui a quoi</h2>
    <p style={{ ...hint, margin: 0 }}>Le niveau de chaque personne sur chaque page, tiré de son rôle (brouillon compris). {nAdm ? nAdm + (nAdm > 1 ? " personnes sont Admin" : " personne est Admin") + " sur au moins une page, en plus du propriétaire" : "Personne n'est Admin en dehors du propriétaire"}. Un clic sur un rôle ouvre ses accès</p>
    <FilterChips fc={fc} labels={{ role: "Rôle" }} />
    <div ref={fitRef} style={{ overflow: "auto", maxHeight: fitH || undefined, isolation: "isolate", minWidth: 0 }}>
      <table style={{ borderCollapse: "separate", borderSpacing: 0, minWidth: "100%" }}>
        <thead><tr>
          <FilterTh label="Personne" col="nom" fc={fc} nofilter style={{ ...tableTh({ sticky: true }), left: 0, zIndex: 3, minWidth: 180 }} />
          <FilterTh label="Rôle" col="role" fc={fc} style={{ ...tableTh({ sticky: true }), minWidth: 130 }} />
          {ACCESS_PAGES.map(p => <FilterTh key={p.id} label={p.l} col={p.id} fc={fc} nofilter title={p.d || p.l} style={{ ...tableTh({ sticky: true, align: "center" }), whiteSpace: "nowrap" }} />)}
          <FilterTh label="Admin sur" col="admin" fc={fc} nofilter num style={{ ...tableTh({ sticky: true, num: true }), whiteSpace: "nowrap" }} />
        </tr></thead>
        <tbody>{fc.rows.map(r => <tr key={r.email}>
          <td style={{ ...tableTd(), position: "sticky", left: 0, zIndex: 1, background: T.card, maxWidth: 240 }}><div style={{ fontWeight: 500, color: T.ink900, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={r.email}>{r.name || r.email}</div></td>
          <td style={tableTd()}>{r.owner ? <span style={{ color: T.ink700 }}>Propriétaire</span> : <button type="button" className="e-hov" onClick={() => onRole(r.role)} title="Régler les accès de ce rôle" style={{ all: "unset", position: "relative", cursor: "pointer", color: T.ink900, textDecoration: "underline", textDecorationColor: T.ink300, textUnderlineOffset: 3, minHeight: 24, display: "inline-flex", alignItems: "center" }}>{roleName(r.role)}</button>}</td>
          {ACCESS_PAGES.map(p => { const l = r.lv[p.id]; return <td key={p.id} style={{ ...tableTd({ align: "center" }), textAlign: "center" }}><span title={p.l + " : " + LEVEL_LABEL[l]} aria-label={p.l + " : " + LEVEL_LABEL[l]} style={{ fontSize: 13, fontWeight: l === "a" ? 600 : 500, color: l === "n" ? T.ink300 : l === "a" ? T.ink900 : T.ink700 }}>{LV_WORD[l]}</span></td>; })}
          <td style={{ ...tableTd({ num: true }), fontVariantNumeric: "tabular-nums" }}>{r.admin || "—"}</td>
        </tr>)}</tbody>
      </table>
    </div>
  </section>;
}

// v320 (demandé : « lier les pages Accès et Personnes et site ») : une seule entrée « Personnes et accès » — Personnes (Manager) · Rôles · Accès par page
export default function AccessPage({ profiles, saveProfiles, accessDoc, saveAccess, people, ownerEmails, sub: subP, onSub, onPeople }) {
  const owners = useMemo(() => (ownerEmails || []).map(e => String(e).toLowerCase()), [ownerEmails]);
  const base = useMemo(() => ({ roles: rolesOf(accessDoc), levels: levelsOf(accessDoc) }), [accessDoc]);
  const [sub0, setSub0] = useState("roles");
  const [openSubs, setOpenSubs] = useState(() => new Set()); // v437 (audit, D11) : sous-pages repliées par défaut
  const sub = subP || sub0, setSub = id => { if (id === "personnes") { if (onPeople) onPeople(); return; } (onSub || setSub0)(id); };
  const [roles, setRoles] = useState(null), [levels, setLevels] = useState(null), [roleOf, setRoleOf] = useState({}), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const R = roles || base.roles, L = levels || base.levels;
  const roleName = k => (R.find(r => r[0] === k) || ["", "Autres personnes"])[1];
  const list = useMemo(() => {
    const seen = new Map();
    (people || []).forEach(p => { const e = String(p.email || "").toLowerCase(); if (e && !seen.has(e) && !isRemoved(profiles, e) && !owners.includes(e)) seen.set(e, { email: e, name: p.name || profileOf(profiles, e).name || "" }); });
    return [...seen.values()].sort((a, b) => (a.name || a.email).localeCompare(b.name || b.email, "fr"));
  }, [people, profiles, owners]);
  const savedRole = e => profileOf(profiles, e).role || "autre";
  const roleNow = e => { const r = roleOf[e] != null ? roleOf[e] : savedRole(e); return R.some(x => x[0] === r) ? r : "autre"; };
  const members = k => list.filter(p => roleNow(p.email) === k);
  const [cur, setCur] = useState("cdp"), [adding, setAdding] = useState(false), [pick, setPick] = useState({}), [q, setQ] = useState(""), [newRole, setNewRole] = useState(null), [prevRole, setPrevRole] = useState("cdp");
  const curRole = R.some(r => r[0] === cur) ? cur : R[0][0];
  const whoRows = useMemo(() => peoplePages({ people: [...owners.map(e => ({ email: e, name: profileOf(profiles, e).name || nameFromEmail(e) })), ...list], owners, roleOf: e => roleNow(e), levels: L })
    .sort((a, b) => (b.owner - a.owner) || (a.name || a.email).localeCompare(b.name || b.email, "fr")), [owners, list, profiles, L, roleOf, R]); // eslint-disable-line react-hooks/exhaustive-deps -- les fonctions de tri sont recréées à chaque rendu ; leurs données sont listées
  const peopleChanged = Object.keys(roleOf).filter(e => (roleOf[e] || "autre") !== savedRole(e));
  const levelChanges = levels ? Object.keys(L).reduce((n, id) => n + R.filter(([k]) => (L[id] || {})[k] !== (base.levels[id] || {})[k]).length, 0) : 0;
  const roleChanges = roles ? (R.length !== base.roles.length || R.some(([k, n], i) => !base.roles[i] || base.roles[i][0] !== k || base.roles[i][1] !== n) ? 1 : 0) : 0;
  const nChanges = peopleChanged.length + levelChanges + roleChanges;
  useUnsavedGuard(nChanges > 0); // v340
  // v698 (audit R1) : accès toujours appliqués ; une page ajoutée au site (ex. Production ORC) n'a pas encore de niveaux enregistrés :
  // les règles Firestore ne lisent que ce qui est enregistré, donc seul le propriétaire y entre tant qu'on n'a pas enregistré
  const unsaved = ACCESS_PAGES.filter(p => !(accessDoc && accessDoc.levels && accessDoc.levels[p.id]));

  const assign = (emails, k) => setRoleOf(m => { const n = { ...m }; emails.forEach(e => { n[e] = k; }); return n; });
  const addRole = () => { const name = String(newRole || "").trim(); if (!name) { setNewRole(null); return; } const id = slugRole(name, R.map(r => r[0]));
    setRoles([...R.filter(r => r[0] !== "autre"), [id, name], ...R.filter(r => r[0] === "autre")]);
    setLevels(Object.fromEntries(Object.entries(L).map(([pid, m]) => [pid, { ...m, [id]: pid === "home" ? "r" : "n" }]))); setNewRole(null); setCur(id); };
  const renameRole = (k, name) => setRoles(R.map(r => r[0] === k ? [k, name] : r));
  const deleteRole = async k => {
    const n = members(k).length;
    if (!(await askConfirm({ title: "Supprimer le rôle « " + roleName(k) + " » ?", message: (n ? n + " personne" + (n > 1 ? "s passent" : " passe") + " dans « Autres personnes ». " : "") + "Effectif après « Enregistrer ».", confirmLabel: "Supprimer", danger: true }))) return;
    assign(members(k).map(p => p.email), "autre"); setRoles(R.filter(r => r[0] !== k)); setCur("autre");
  };
  const cancel = () => { setRoles(null); setLevels(null); setRoleOf({}); setMsg(""); setAdding(false); setPick({}); };
  const persist = async () => {
    setBusy(true); let ok = true;
    if (peopleChanged.length) { let next = profiles || {}; peopleChanged.forEach(e => { next = setProfile(next, e, { role: roleOf[e] === "autre" ? "" : roleOf[e] }); }); ok = await saveProfiles(next); }
    if (ok) ok = await saveAccess({ on: true, roles: R.map(([id, name]) => ({ id, name })), removed: BUILTIN_ROLE_IDS.filter(id => id !== "autre" && !R.some(r => r[0] === id)), levels: L }); // v562 : rôles intégrés supprimés
    setBusy(false); return ok;
  };
  const save = async () => { if (await persist()) { cancel(); setMsg("✓ Enregistré : chacun voit son nouveau menu à sa prochaine ouverture"); } };

  // v785 (B1) : même liste des rôles à gauche dans Rôles et Accès par page
  // v850 (lot 9 téléphone) : au téléphone, la rangée des rôles devient une liste à choisir
  const roleNav = (sel, pick, extra) => phone ? <div style={{ display: "flex", flexDirection: "column", gap: 6 }}><label style={{ fontSize: 12, color: T.ink500 }}>Rôle
      <select value={sel} onChange={e => pick(e.target.value)} style={{ ...field, display: "block", width: "100%", minHeight: 44, fontSize: 15, marginTop: 4 }}>{R.map(([k, l]) => <option key={k} value={k}>{l + " · " + members(k).length}</option>)}</select></label>{extra}</div>
    : <nav aria-label="Rôles" className="e-acc-roles" style={{ display: "flex", flexDirection: "column", gap: 2 }}>
    {R.map(([k, l]) => { const on = k === sel, n = members(k).length; return <button className="e-hov" data-on={on ? "1" : "0"} key={k} type="button" onClick={() => pick(k)} aria-current={on ? "true" : undefined}
      style={{ "--e-hov-bg": T.surfaceAlt, display: "flex", alignItems: "center", gap: 8, border: "none", borderRadius: 8, minHeight: 36, padding: "0 10px", cursor: "pointer", textAlign: "left", fontFamily: T.font, fontSize: 13, background: on ? T.surfaceAlt : "transparent", color: T.ink900, fontWeight: on ? 600 : 500, flexShrink: 0 }}>
      <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{l}</span><span style={{ fontSize: 12, color: T.ink500, fontVariantNumeric: "tabular-nums", fontWeight: 500 }}>{n}</span></button>; })}
    {extra}
  </nav>;
  const [renaming, setRenaming] = useState(false), phone = useIsPhone();
  // ---------- Rôles ----------
  const rolesView = <div style={{ display: "grid", gridTemplateColumns: "minmax(200px,240px) minmax(0,1fr)", gap: 20, alignItems: "start" }} className="enogia-access-grid">
    {roleNav(curRole, k => { setCur(k); setAdding(false); setPick({}); setRenaming(false); }, <>
      {newRole == null ? <button className="e-btn e-btn-ghost" type="button" onClick={() => setNewRole("")} style={{ ...btn("ghost", "sm"), marginTop: 6, justifyContent: "flex-start" }}>＋ Nouveau rôle</button>
        : <div style={{ display: "flex", gap: 4, marginTop: 6 }}><input autoFocus={AF} value={newRole} onChange={e => setNewRole(e.target.value)} onKeyDown={e => { if (e.key === "Enter") addRole(); if (e.key === "Escape") setNewRole(null); }} placeholder="Nom du rôle" aria-label="Nom du nouveau rôle" style={{ ...field, flex: 1 }} /><button className="e-btn e-btn-sec" type="button" onClick={addRole} style={{ ...btn("sec", "sm") }}>Créer</button></div>}
    </>)}
    <section aria-label={"Rôle " + roleName(curRole)} style={card}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
        {/* v785 : nom en titre ; « Renommer » et « Supprimer le rôle » dans ⋯ (V758) */}
        {renaming ? <input autoFocus={AF} value={roleName(curRole)} onChange={e => renameRole(curRole, e.target.value)} onBlur={() => setRenaming(false)} onKeyDown={e => { if (e.key === "Enter" || e.key === "Escape") setRenaming(false); }} aria-label="Nom du rôle" style={{ ...field, fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 600, minHeight: 38, flex: "1 1 220px" }} />
          : <h2 style={{ margin: 0, fontFamily: T.fontDisplay, fontSize: 20, fontWeight: 500, color: T.ink900, flex: "1 1 220px", minWidth: 0 }}>{roleName(curRole)}</h2>}
        <button className="e-btn e-btn-sec" type="button" onClick={() => { setPrevRole(curRole); setSub("acces"); }} style={{ ...btn("sec", "sm") }}>Voir ses accès</button>
        <MoreMenu items={[{ label: "Renommer le rôle", onClick: () => setRenaming(true) }, ...(!BUILTIN_ROLE_IDS.includes(curRole) ? [{ label: "Supprimer le rôle", danger: true, onClick: () => deleteRole(curRole) }] : [])]} />
      </div>
      <p style={hint}>{curRole === "autre" ? "Rôle par défaut : toute personne sans rôle choisi en fait partie" : (members(curRole).length ? members(curRole).length + " personne" + (members(curRole).length > 1 ? "s" : "") : "Personne") + " dans ce rôle. Une personne n'a qu'un rôle : l'ajouter ici la retire de son rôle actuel"}</p>
      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {members(curRole).map(p => { const chg = (roleOf[p.email] || null) && roleNow(p.email) !== savedRole(p.email);
          return <li key={p.email} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 44, borderBottom: "1px solid " + T.line }}>
            <Avatar p={p} /><span style={{ flex: 1, minWidth: 0 }}><b style={{ display: "block", fontSize: 13, color: T.ink900 }}>{p.name || p.email.replace(/@.*/, "")}{chg && <span style={{ marginLeft: 8, fontSize: 12, fontWeight: 500, color: T.accentInk }}>nouveau</span>}</b><span style={{ fontSize: 12, color: T.ink500 }}>{p.email}</span></span>
            {curRole !== "autre" && <button className="e-btn e-btn-ghost" type="button" onClick={() => assign([p.email], "autre")} aria-label={"Retirer " + (p.name || p.email) + " du rôle"} title="Retirer du rôle (passe dans Autres personnes)" style={{ ...btn("ghost", "sm"), minWidth: 32 }}>×</button>}
          </li>; })}
      </ul>
      {curRole !== "autre" && (!adding ? <button className="e-btn e-btn-sec" type="button" onClick={() => setAdding(true)} style={{ ...btn("sec", "md"), marginTop: 10 }}>＋ Ajouter des personnes</button>
        : <div style={{ marginTop: 12, border: "1px solid " + T.line, borderRadius: 12, padding: 10 }}>
          <input type="search" autoFocus={AF} value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher une personne" aria-label="Rechercher une personne à ajouter" style={{ ...field, width: "100%" }} />
          <div style={{ maxHeight: 280, overflowY: "auto", marginTop: 6 }}>
            {list.filter(p => roleNow(p.email) !== curRole && (!q || (p.name + " " + p.email).toLowerCase().includes(q.toLowerCase()))).map(p => <label key={p.email} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 40, padding: "0 4px", cursor: "pointer", borderBottom: "1px solid " + T.line }}>
              <input type="checkbox" checked={!!pick[p.email]} onChange={e => setPick({ ...pick, [p.email]: e.target.checked })} />
              <Avatar p={p} /><span style={{ flex: 1, minWidth: 0, fontSize: 13 }}><b style={{ color: T.ink900 }}>{p.name || p.email.replace(/@.*/, "")}</b> <span style={{ color: T.ink500 }}>{p.email}</span></span>
              <span style={{ fontSize: 12, color: T.ink500, whiteSpace: "nowrap" }}>{roleName(roleNow(p.email))}</span></label>)}
          </div>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8 }}>
            <button className="e-btn e-btn-ghost" type="button" onClick={() => { setAdding(false); setPick({}); setQ(""); }} style={{ ...btn("ghost", "sm") }}>Fermer</button>
            <button className="e-btn e-btn-pri" type="button" disabled={!Object.values(pick).some(Boolean)} onClick={() => { assign(Object.keys(pick).filter(e => pick[e]), curRole); setPick({}); setAdding(false); setQ(""); }} style={{ ...btn("pri", "sm") }}>Ajouter ({Object.values(pick).filter(Boolean).length})</button>
          </div></div>)}
    </section>
  </div>;

  // ---------- Accès ----------
  const aRole = R.some(r => r[0] === prevRole) ? prevRole : R[0][0];
  const lv = id => (L[id] || {})[aRole] || "n";
  const change = (id, v) => setLevels(setLevel(L, id, aRole, v));
  const groups = ["Opérations", "Pilotage", "Administration"]; // v314 : noms plus pro (ex-Travailler, Suivre, Régler)
  const accesView = <div style={{ display: "grid", gridTemplateColumns: "minmax(200px,240px) minmax(0,1fr) minmax(220px,260px)", gap: 20, alignItems: "start" }} className="enogia-access-grid e-acc3">
    {roleNav(aRole, setPrevRole)}
    <section aria-label="Accès par page" style={{ ...card, padding: 0 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 6 }}>
        <span style={{ fontSize: 13, color: T.ink500, flex: 1 }}>Accès du rôle <b style={{ color: T.ink900 }}>{roleName(aRole)}</b> ; une page règle aussi ses sous-pages</span>
        <label style={{ fontSize: 13, color: T.ink700, display: "inline-flex", gap: 6, alignItems: "center" }}>Copier les accès de
          <select value="" onChange={e => { if (e.target.value) setLevels(copyRole(L, e.target.value, aRole)); }} style={field}><option value="">choisir un rôle</option>{R.filter(r => r[0] !== aRole).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      </div>
      {groups.map(g => <div key={g}>
        <div style={{ fontFamily: T.fontDisplay, fontWeight: 600, fontSize: 13, color: T.ink500, padding: "12px 0 4px" }}>{g}</div>
        {ACCESS_PAGES.filter(p => p.g === g).map(p => <div key={p.id} style={{ borderTop: "1px solid " + T.line }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 48, flexWrap: "wrap", padding: "4px 0" }}>
            <span style={{ flex: "1 1 220px", minWidth: 0 }}><b style={{ display: "block", fontSize: 14, color: T.ink900 }}>{p.l}</b><span style={{ fontSize: 12, color: T.ink500 }}>{p.d}{p.adm ? " · Admin : " + p.adm : ""}</span></span>
            <LevelPicker label={"Accès à " + p.l} value={lv(p.id)} min={p.min} onChange={v => change(p.id, v)} />
          </div>
          {(p.subs || []).length > 0 && (() => { const diff = p.subs.filter(([x]) => lv(p.id + "." + x) !== lv(p.id)).length, open = openSubs.has(p.id);
            return <button className="e-hov" type="button" aria-expanded={open} onClick={() => setOpenSubs(S => { const n = new Set(S); if (n.has(p.id)) n.delete(p.id); else n.add(p.id); return n; })} style={{ "--e-hov-bg": T.surfaceAlt, border: "none", background: "transparent", color: T.accentInk, fontFamily: T.font, fontSize: 12, fontWeight: 500, cursor: "pointer", padding: "2px 0 8px", minHeight: 28 }}>{open ? "Replier les sous-pages" : p.subs.length + " sous-page" + (p.subs.length > 1 ? "s" : "") + (diff ? " · " + diff + " réglée" + (diff > 1 ? "s" : "") + " à part" : " · même niveau")}</button>; })()}
          {openSubs.has(p.id) && (p.subs || []).map(([s, sl]) => { const id = p.id + "." + s; return <div key={id} style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 40, flexWrap: "wrap", paddingLeft: 22, borderLeft: "2px solid " + T.line, marginLeft: 6, marginBottom: 2 }}>
            <span style={{ flex: "1 1 200px", fontSize: 13, color: T.ink700 }}>{sl}</span>
            <LevelPicker label={"Accès à " + p.l + " › " + sl} value={lv(id)} onChange={v => change(id, v)} /></div>; })}
        </div>)}
      </div>)}
      <p style={{ ...hint, margin: "12px 0 0" }}>Planificateur, Personnes et site et Accès restent à vous seul.</p>
    </section>
    <aside aria-label="Aperçu du menu" className="e-acc-menu" style={{ ...card, padding: 0 }}>
      <div style={{ fontSize: 12, color: T.ink500 }}>Menu de « {roleName(aRole)} »</div>
      <div style={{ marginTop: 8, borderRadius: 8, background: T.mode === "dark" ? T.surface : T.ink900, color: T.mode === "dark" ? T.ink900 : T.card, padding: 8, fontSize: 13 }}>
        {groups.map(g => { const its = ACCESS_PAGES.filter(p => p.g === g && lv(p.id) !== "n"); return its.length ? <div key={g}>
          <div style={{ fontSize: 12, fontWeight: 500, opacity: .65, padding: "6px 6px 2px" }}>{g}</div>
          {its.map(p => <div key={p.id}><div style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "3px 8px" }}><span>{p.l}</span><span style={{ fontSize: 12, opacity: .8 }}>{{ r: "lecture", w: "modifier", a: "admin" }[lv(p.id)]}</span></div>
            {(p.subs || []).filter(([s]) => lv(p.id + "." + s) !== "n").map(([s, sl]) => <div key={s} style={{ padding: "1px 8px 1px 22px", fontSize: 12, opacity: .8 }}>{sl}</div>)}</div>)}</div> : null; })}
      </div>
    </aside>
  </div>;

  return (<div style={{ display: "flex", flexDirection: "column", gap: 14, paddingBottom: 70, containerType: "inline-size", containerName: "eacc" }}>
    {/* v325 (demandé : « pas de titre en haut à gauche ; nom Gestion des accès ; boutons aux mêmes endroits ») : même en-tête que le Manager
        (titre, phrase, sélecteur dessous) sur Personnes, Rôles et Accès par page */}
    <header style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {/* v382 (option B) : titre, phrase (bulle « i ») et sous-pages dans la barre du haut */}
      <PageHead title="Personnes et accès" accent={T.amber500} sub="Personnes, rôles et accès par page" right={<PlanSwitch label="Sous-pages : Personnes et accès" value={sub} onGo={setSub} tools={[]} views={[...(onPeople ? [{ id: "personnes", l: "Personnes" }] : []), { id: "roles", l: "Rôles" }, { id: "acces", l: "Accès par page" }, { id: "qui", l: "Qui a quoi" }]} />} />
    </header>
    {/* v785 : une ligne à trait orange en tête (plus de bandeau plein), la liste se déplie */}
    {unsaved.length > 0 && <div role="status" style={{ borderLeft: "3px solid " + T.amber500, padding: "4px 12px", display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
      <span style={{ fontSize: 13, color: T.ink900 }}><b style={{ fontWeight: 600 }}>{unsaved.length} page{unsaved.length > 1 ? "s" : ""}</b> sans niveaux enregistrés : seul le propriétaire y entre</span>
      <details style={{ fontSize: 13, color: T.ink700 }}><summary style={{ cursor: "pointer", textDecoration: "underline", textUnderlineOffset: 3, textDecorationColor: T.ink300, minHeight: 24, display: "inline-flex", alignItems: "center" }}>Voir la liste</summary><div style={{ marginTop: 4 }}>{unsaved.map(p => p.l).join(", ")}</div></details>
      <button className="e-btn e-btn-sec" type="button" disabled={busy} onClick={save} style={{ ...btn("sec", "sm") }}>Enregistrer les niveaux</button>
    </div>}
    {sub === "roles" ? rolesView : sub === "qui" ? <WhoHasWhat rows={whoRows} roleName={roleName} onRole={k => { setCur(k); setPrevRole(k); setSub("acces"); }} /> : accesView}
    {(nChanges > 0 || msg) && <div style={{ position: "sticky", bottom: "calc(var(--e-bottom-safe, 0px) + 8px)", zIndex: 5, ...card, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", boxShadow: "0 -1px 0 " + T.line + ", " + T.shadowFloat }}>
      <p role="status" style={{ margin: 0, flex: "1 1 300px", fontSize: 13, color: T.ink700 }}>{nChanges ? <><b>{nChanges} changement{nChanges > 1 ? "s" : ""}</b> pas encore enregistré{nChanges > 1 ? "s" : ""}</> : msg}</p>
      {nChanges > 0 && <><button className="e-btn e-btn-ghost" type="button" disabled={busy} onClick={cancel} style={{ ...btn("ghost", "md") }}>Annuler</button>
      <button className="e-btn e-btn-pri" type="button" disabled={busy} onClick={save} style={{ ...btn("pri", "md") }}>{busy ? "Enregistrement…" : "Enregistrer"}</button></>}
    </div>}
  </div>);
}
