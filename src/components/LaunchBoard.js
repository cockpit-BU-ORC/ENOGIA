// v520 (maquette v520-lancement-fab.html : « j'aime bien le lancement de fab, faisons un test pour voir à quoi ça ressemble en vrai ; ne pas
// oublier toutes les pages, sous-pages ou pop-up où on peut marquer les infos ») : la fiche de lancement de fab sur une page, pensée en série.
//   · à gauche, « Peut-on lancer ? » : 9 conditions calculées (configuration, plans, pièces, turbine, créneau, équipe, exigences client,
//     points d'arrêt, retours des machines précédentes) et les 3 signatures (chef de projet, chef d'atelier, Achats / Appro)
//   · six blocs : Quoi (configuration et écarts à la série), Quand (créneaux, heures, marge), Avec quoi (pièces, turbine), Comment (révisions
//     des plans, modification de série), Qualité (points d'arrêt, retours des machines de la même gamme), Qui (équipe, client, logistique)
//   · chaque bloc a sa fenêtre de saisie (« Modifier ») ; « Copier depuis PJxxx » reprend la dernière machine de la même gamme.
// Données : planning/machines.launch[PJ] (setLaunch) — nouveaux champs : txt.config, txt.client, cfgOk, rexOk, diffs [{ id, t }],
//   hours { meca, elec, pack }, docs { bom | pid | elec | gamme | print : { rev, url } }, holds [{ id, t, when, who }], team { atelier, meca, elec, testeur, achats }, from.
import React, { useState } from "react";
import { createPortal } from "react-dom";
import { T, btn, glassPanel } from "../theme";
import { Pill, IconBtn, notify, Tabs } from "./SharedUI";
import { LaunchTiles } from "./LaunchTiles"; // v678
import { askConfirm } from "../confirm";
import { checkOn, validated, stampOn, savedAt } from "../validateFx"; // v524 ; v672 : « Valider » d'une fenêtre
import { AF } from "../autoFocusOk";
import { myMail } from "../myMail"; // v568
import { LaunchSheet } from "./PassportFull";
import { turbCfgOf, mountedOf } from "../turbCfg"; // v667
import { cfgFallback, sibLaunchOf } from "../passportConfigs"; // v677
import { machineCodeOf } from "../machineCodeOf"; // v768
import { signRolesOf, launchState, signLaunch, offRef, refOf, ELEC_LABEL, designFieldsOf, prevLaunchOf, copyLaunch, READY_PCT, QUALITY } from "../launchFab";

const has = v => v != null && String(v).trim() !== "";
const fd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) + "/" + String(iso).slice(0, 4) : "");
const fdd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) : "");
const days = (a, b) => Math.round((new Date(String(b).slice(0, 10) + "T12:00:00") - new Date(String(a).slice(0, 10) + "T12:00:00")) / 864e5);
const uid = () => "x" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const isUrl = s => /^https?:\/\//i.test(String(s || "").trim());
const DOCS = [["bom", "Nomenclature (BOM)"], ["pid", "P&ID"], ["elec", "Schéma électrique"], ["gamme", "Gamme de montage"], ["print", "Fichiers à imprimer"]];

// champ qui s'enregistre en sortant (Entrée), Échap annule
function Field({ label, value, onSave, placeholder, area, type, ro, list }) {
  const [v, setV] = useState(value || ""), [last, setLast] = useState(value || "");
  if ((value || "") !== last) { setLast(value || ""); setV(value || ""); }
  const p = { className: "lfb-in", value: v, placeholder, "aria-label": label, readOnly: ro, list, onChange: e => setV(e.target.value), onBlur: e => { if (v.trim() !== String(value || "").trim()) { onSave(v.trim()); savedAt(e.currentTarget); } },
    onKeyDown: e => { if (e.key === "Enter" && !area) e.currentTarget.blur(); else if (e.key === "Escape") { setV(value || ""); e.currentTarget.blur(); } } };
  return <label className="lfb-f"><span>{label}</span>{area ? <textarea {...p} /> : <input type={type || "text"} {...p} />}</label>;
}
// fenêtre de saisie d'un bloc
// v672 (demandé : « à chaque fois qu'on ouvre un pop-up sur la fiche de lancement, je dois pouvoir fermer ou valider ; validé = vert et
// c'est bon pour la suite ») : « Valider » met au vert les conditions de la fenêtre (L.valid[k]), tout reste modifiable ensuite
function EditPop({ title, sub, onClose, children, vars, valid, onValid, onUnvalid }) {
  return createPortal(<div className="lfb-veil" style={vars} onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}>
    <div role="dialog" aria-modal="true" aria-label={title} className="pp2 lfb-pop" style={{ ...glassPanel(), border: "none", borderRadius: 20, boxShadow: T.shadowLg, fontFamily: T.font, color: T.ink900 }}>
      <div className="lfb-poph"><span><b>{title}</b>{sub && <small>{sub}</small>}</span><IconBtn icon="close" label="Fermer" onClick={onClose} autoFocus={AF} /></div>
      <div className="lfb-popb">{children}</div>
      <div className="lfb-popf">{valid ? <span className="lfb-valid" style={{ color: T.emerald600, fontWeight: 500 }}>✓ Validé{valid.by ? " par " + valid.by : ""}{valid.at ? " le " + fd(valid.at) : ""}{onUnvalid && <button type="button" className="lfb-link" style={{ marginLeft: 8 }} onClick={onUnvalid}>Retirer la validation</button>}</span> : <span>Enregistré à chaque modification</span>}
        <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}><button type="button" style={{ ...btn("ghost", "md"), minHeight: 44 }} onClick={onClose}>Fermer</button>
          {/* v812 : la validation d'une rubrique en grand */}
          {onValid && !valid && <button type="button" style={{ ...btn("pri", "md"), minHeight: 44, padding: "0 20px", fontSize: 15, fontWeight: 600 }} onClick={e => onValid(e.currentTarget)}>Valider « {title} »</button>}</span></div>
    </div></div>, document.body);
}
// une condition du go / no-go
const Cond = ({ st, t, s, onGo }) => <button type="button" className="lfb-cond" data-st={st} onClick={onGo} aria-label={t + " : " + (st === "ok" ? "remplie" : st === "wait" ? "à surveiller" : "pas remplie") + ". " + s}>
  <i aria-hidden="true">{st === "ok" ? "✓" : st === "wait" ? "!" : "✕"}</i><span><b>{t}</b><small>{s}</small></span></button>;
const Box = ({ title, q, state, onEdit, children, k, v }) => <section className="lfb-box" aria-labelledby={"lfb-" + k} style={v ? { boxShadow: "inset 0 3px 0 " + T.emerald500 } : undefined}>
  <h3 id={"lfb-" + k}>{title}<span className="lfb-q">{q}</span>{v ? <span className="lfb-valid"><Pill tone="ok">✓ validé</Pill></span> : state}{onEdit && <button type="button" className="lfb-edit" onClick={onEdit}>Modifier</button>}</h3>{children}</section>;

// v676 : open = rubrique demandée par une tuile du passeport (gen, desc, fab, tur, comp, qual, log, val) → fenêtre à ouvrir
const OPEN_OF = { gen: "quand", desc: "quoi", fab: "comment", tur: "avec", comp: "avec", qual: "qual", log: "qui" };
// v678 (maquette v678f validée) : la fiche s'ouvre sur les tuiles (lignes à valider, LaunchTiles) ; le dossier (conditions, rubriques,
// signatures) reste dans le second onglet, ouvert directement quand une tuile du passeport demande une rubrique
export function LaunchBoard(p) {
  const [tab, setTab] = useState(() => (p.open && OPEN_OF[p.open] ? "dossier" : "lignes"));
  return <div className="lfb">
    <Tabs label="Fiche de lancement de fab" value={tab} onChange={setTab} style={{ flex: "none" }} tabs={[{ id: "lignes", label: "Lignes à valider" }, { id: "dossier", label: "Dossier et signatures" }]} />
    {tab === "lignes" ? <LaunchTiles L={p.L} saveL={p.saveL} canL={p.canL} ro={p.ro} authorName={p.authorName} r={p.r} mVals={p.mVals} supOn={p.supOn} scopes={p.scopes} elements={p.elements} appros={p.appros} rows={p.rows} onOrc={p.onOrc} mcode={p.doc && p.r ? machineCodeOf(p.doc, p.r.pj, p.r.gamme, p.L) : null} />
      : <LaunchDossier {...p} />}
  </div>;
}
function LaunchDossier({ open, vars, L, saveL, canL, ro, gk, doc, info, ready, comps, scopes, authorName, r, meta, turb, rows, std, certifTxt, cd, pop, onTurb, closed }) {
  const DESIGN_FIELDS = designFieldsOf(doc); // v809 : liste Design réglable
  const [ed, setEd] = useState(() => OPEN_OF[open] || null);
  const st = launchState(L), t = L.txt || {}, design = L.design || {}, elec = L.elec || {}, cv = L.comps || {}, tc = turbCfgOf(L, meta, mountedOf(turb)); // v667 : configuration turbine lue dans Turbines
  const docs = L.docs || {}, hours = L.hours || {}, holds = L.holds || [], diffs = L.diffs || [], valid = L.valid || {}, okL = L.ok || {};
  // v677 : d'abord une autre machine du même projet (PJ461-1 → PJ461-2), sinon la dernière de la même gamme
  const sibP = sibLaunchOf(doc, info.pj), prev = sibP ? { ...sibP, sib: true } : prevLaunchOf(doc, rows, info.pj, r.gamme), P = prev ? prev.L : null;
  const ev = k => (has(elec[k]) ? elec[k] : cfgFallback(doc, info.pj, r.gamme, k)), dv = id => (has(design[id]) ? design[id] : cfgFallback(doc, info.pj, r.gamme, id)); // v677 : configuration machine si la fiche est vide
  const nSerie = (rows || []).filter(x => x && String(x.gamme || "").trim() === String(r.gamme || "").trim()).sort((a, b) => String(a.arrivee || a.depart || "").localeCompare(String(b.arrivee || b.depart || ""))).findIndex(x => x.pj === info.pj) + 1;
  // ce qui change par rapport à la série : références de la gamme, machine précédente, écarts écrits à la main
  const auto = [];
  [["Roue", tc.roue.v, std.roue], ["Injecteur", tc.injecteur.v, std.injecteur]].forEach(([l, v, ref]) => { if (offRef(v, ref)) auto.push({ t: l + " " + v, s: "référence " + gk + " : " + ref }); });
  comps.filter(c => c.kind !== "achat").forEach(c => { const v = cv[c.id], ref = refOf(c, gk); if (offRef(v, ref)) auto.push({ t: c.label + " " + v, s: "référence " + gk + " : " + ref }); });
  if (P) {
    ["neutre", "freq", "tension"].forEach(k => { const a = elec[k], b = (P.elec || {})[k]; if (has(a) && has(b) && a !== b) auto.push({ t: ELEC_LABEL[k] + " " + a, s: prev.pj + " : " + b }); });
    DESIGN_FIELDS.filter(f => f.opts.length).forEach(f => { const a = design[f.id], b = (P.design || {})[f.id]; if (has(a) && has(b) && a !== b) auto.push({ t: f.label + " : " + a, s: prev.pj + " : " + b }); });
  }
  // retours des machines précédentes de la même gamme : actions de leur RAI (les plus récentes)
  const sameG = new Set((rows || []).filter(x => x && x.pj !== info.pj && String(x.gamme || "").trim() === String(r.gamme || "").trim()).map(x => x.pj));
  const rex = Object.entries(doc.rai || {}).filter(([k]) => sameG.has(k)).flatMap(([k, R]) => ((R && R.actions) || []).map(a => ({ pj: k, t: a.t, at: a.at || "" }))).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 4);
  const notes = Object.entries(doc.rai || {}).filter(([k]) => sameG.has(k)).flatMap(([k, R]) => Object.entries((R && R.rows) || {}).filter(([, x]) => x && x.ok === "NOK" && x.c).map(([, x]) => ({ pj: k, t: x.c, at: x.at || "" })));
  const REX = [...rex, ...notes].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 4);
  // créneaux et marge
  const dl = cd && (cd.mad || cd.deadline), marge = r.depart && dl ? days(r.depart, dl) : null;
  const allouee = turb ? turb.slots.filter(s => s.allouee) : [];
  // les 9 conditions
  const cfgN = [...["neutre", "freq", "tension"].map(ev), ...DESIGN_FIELDS.filter(f => f.opts.length).map(f => dv(f.id))].filter(has).length, cfgT = 3 + DESIGN_FIELDS.filter(f => f.opts.length).length;
  const docN = ["bom", "pid", "elec"].filter(k => has((docs[k] || {}).rev) || (k === "pid" && has(design.pid))).length;
  const C = [
    { k: "quoi", t: "Configuration figée", st: L.cfgOk ? "ok" : cfgN === cfgT ? "wait" : "no", s: L.cfgOk ? "figée" + (L.cfgBy ? " par " + L.cfgBy : "") : cfgN + " / " + cfgT + " choix faits · à figer par le CdP" },
    { k: "comment", t: "Plans et BOM à la bonne révision", st: docN === 3 ? "ok" : docN ? "wait" : "no", s: ["bom", "pid", "elec"].map(k => (DOCS.find(d => d[0] === k) || [])[1] + " " + ((docs[k] || {}).rev || (k === "pid" ? design.pid : "") || "—")).join(" · ") },
    { k: "avec", t: "Pièces pour démarrer", st: !ready ? "wait" : ready.pct >= READY_PCT ? "ok" : ready.pct >= 70 ? "wait" : "no", s: ready ? ready.pct + " % des lignes reçues" + (ready.waiting.length ? " · " + ready.waiting.length + " commande" + (ready.waiting.length > 1 ? "s" : "") + " attendue" + (ready.waiting.length > 1 ? "s" : "") : "") : "aucune fiche machine dans Achats / Appro" },
    { k: "avec", t: "Turbine allouée", st: allouee.length ? "ok" : "no", s: allouee.length ? allouee.map(s => s.num).join(", ") : turb ? "aucune turbine allouée · voir Turbines" : "pas de suivi dans Turbines" },
    { k: "quand", t: "Créneau atelier et banc", st: r.debutProd && r.tests ? "ok" : r.debutProd || r.tests ? "wait" : "no", s: [r.debutProd && "production " + fdd(r.debutProd), r.tests && "banc " + (r.banc ? r.banc + " " : "") + fdd(r.tests)].filter(Boolean).join(" · ") || "pas encore dans le planning" },
    { k: "qui", t: "Exigences client connues", st: has(t.client) ? "ok" : "no", s: has(t.client) ? String(t.client).slice(0, 70) : "peinture, plaques, certification, visites…" },
    { k: "qual", t: "Points d'arrêt qualité planifiés", st: (holds.length && holds.every(h => has(h.when))) || QUALITY.every(([k]) => okL[k] === "ok") ? "ok" : holds.length || QUALITY.some(([k]) => okL[k]) ? "wait" : "no", /* v672 : contrôles qualité tous OK = vert */ s: holds.length ? holds.length + " point" + (holds.length > 1 ? "s" : "") + (holds.some(h => !has(h.when)) ? " · " + holds.filter(h => !has(h.when)).length + " à dater" : "") : "aucun point d'arrêt" },
    { k: "qual", t: "Retours des machines précédentes lus", st: L.rexOk || !REX.length ? "ok" : "wait", s: REX.length ? REX.length + " retour" + (REX.length > 1 ? "s" : "") + " sur la " + (r.gamme || "gamme") + (L.rexOk ? " · lus" : "") : "aucun retour enregistré sur la gamme" },
  ];
  // v672 : une fenêtre validée met ses conditions au vert (« Pièces pour démarrer » aussi quand l'étape Appro du passeport est clôturée)
  C.forEach(c => { const v = valid[c.k] || (c.t === "Pièces pour démarrer" && closed && closed.appro); if (v && c.st !== "ok") { c.st = "ok"; c.s = (valid[c.k] ? "validé" : "Appro clôturée dans le passeport") + (v.by ? " par " + v.by : "") + " · " + c.s; } });
  const nOk = C.filter(c => c.st === "ok").length, allOk = nOk === C.length;
  const vProps = k => ({ valid: valid[k] || null, onValid: canL ? () => { saveL("valid." + k, { by: authorName || "", at: new Date().toISOString() }); setEd(null);
      // v676 (« l'animation reste en fond après que le pop-up soit parti ») : le tampon se pose sur la rubrique qui passe au vert, une fois la fenêtre fermée
      requestAnimationFrame(() => requestAnimationFrame(() => { const h = document.getElementById("lfb-" + k), b = h && h.closest("section"); if (b) { b.scrollIntoView({ block: "nearest" }); stampOn(b, "VALIDÉ"); } })); notify("Validé : la rubrique passe au vert", "ok", { label: "Annuler", onClick: () => saveL("valid." + k, null) }); } : null,
    onUnvalid: canL ? () => saveL("valid." + k, null) : null });
  const head = st.launched ? { tone: "ok", t: "Lancée le " + fd(st.at) } : allOk ? { tone: "ok", t: "Prête à lancer" } : { tone: "warn", t: "Pas encore prête" };
  const doCopy = async () => { if (!prev) return; if (!canL) { ro(); return; }
    if (!(await askConfirm({ title: "Copier depuis " + prev.pj + " ?", message: "Configuration, composants, turbine, révisions des plans, heures et points d'arrêt de " + prev.pj + (prev.sib ? " (même projet)" : " (même gamme)") + " remplacent ceux de cette fiche. Les dates, l'équipe, les contrôles et les signatures ne bougent pas.", confirmLabel: "Copier" }))) return;
    saveL("from", null, cur => copyLaunch(cur, { ...prev.L, pj: prev.pj }, authorName), true); notify("Fiche reprise de " + prev.pj + " : vérifiez les écarts", "ok"); };
  const sign = (role, el) => { const s = (L.signs || {})[role]; saveL("signs." + role, null, cur => signLaunch(cur, role, authorName, !s, undefined, myMail()), true);
    if (s) return; const after = launchState(signLaunch(L, role, authorName, true)); checkOn(el);
    if (after.launched) validated({ el: el && el.closest(".lfb"), word: "LANCÉE", text: "Fabrication lancée · " + after.signed + " / " + after.total + " signatures" }); else notify("Signé · " + after.signed + " / " + after.total + " signatures", "ok"); };
  const list = (path, arr, item) => saveL(path, null, cur => { const n = JSON.parse(JSON.stringify(cur || {})); const keys = path.split("."); let o = n; keys.slice(0, -1).forEach(k => { o[k] = o[k] || {}; o = o[k]; }); o[keys[keys.length - 1]] = item(arr); n.at = new Date().toISOString(); n.by = authorName || ""; return n; });
  const mcode = machineCodeOf(doc, info.pj, r.gamme, L); // v768 : code machine (remplace la configuration écrite à la main)
  const sheet = only => <LaunchSheet L={L} saveL={saveL} canL={canL} ro={ro} gk={gk} doc={doc} info={info} ready={ready} comps={comps} scopes={scopes} authorName={authorName} only={only} turb={turb} onTurb={onTurb} />;
  const go = k => setEd(k);

  return <div className="lfb">
    <div className="lfb-top">
      <span className="lfb-sub">{[info.client, r.gamme && (nSerie > 0 ? nSerie + "e machine " + r.gamme : r.gamme), info.chef && "CdP " + info.chef].filter(Boolean).join(" · ")}</span>
      <span style={{ flex: 1 }} />
      <Pill tone={head.tone}>{head.t} · {nOk} / {C.length} conditions · {st.signed} / {st.total} signatures</Pill>
      {prev && <button type="button" style={btn("sec", "sm")} onClick={doCopy} title={prev.sib ? "Autre machine du même projet" : "Dernière machine de la même gamme"}>Copier depuis {prev.pj}{prev.sib ? " (même projet)" : ""}</button>}
      {pop && <button type="button" style={btn("sec", "sm")} onClick={() => pop("table")}>Planning ↗</button>}
    </div>
    <div className="lfb-grid">
      <section className="lfb-box lfb-go" aria-labelledby="lfb-go"><h3 id="lfb-go">Peut-on lancer ?<span className="lfb-q">{C.length} conditions</span></h3>
        <div className="lfb-conds">{C.map((c, i) => <Cond key={i} {...c} onGo={() => go(c.k)} />)}</div>
        <div className="lfb-sigs">{signRolesOf(L).map(role => { const s = (L.signs || {})[role];
          return <div key={role} className="lfb-sig" data-done={s ? "1" : undefined}><span className="lfb-av" aria-hidden="true">{{ "Responsable projet": "CdP", "Chef d'atelier": "AT", "Achats / Appro": "AC", "Responsable production": "RP", "Qualité ou RPI": "Q", "Chef BE": "BE" }[role] || role.slice(0, 2)}</span>
            <span style={{ flex: 1, minWidth: 0 }}><b>{role}</b><small>{s ? s.by + " · " + fd(s.at) : "à signer"}</small></span>
            <button type="button" className="lfb-link" onClick={e => (!s || canL || (s.email && s.email === myMail()) || s.by === authorName ? sign(role, e.currentTarget) : notify("Seul " + s.by + " (ou le chef de projet, un admin) peut retirer cette signature", "warn"))}>{s ? "Retirer" : "Signer"}</button></div>; })}</div>
        <p className="lfb-note">{st.launched ? "La fabrication est lancée." : allOk ? "Tout est vert : les trois signatures lancent la fabrication." : "On peut signer, mais " + (C.length - nOk) + " condition" + (C.length - nOk > 1 ? "s ne sont" : " n'est") + " pas encore remplie" + (C.length - nOk > 1 ? "s" : "") + "."}</p>
      </section>

      <Box k="quoi" v={valid.quoi} title="Quoi ?" q="la machine à construire" state={<Pill tone={L.cfgOk ? "ok" : "warn"}>{L.cfgOk ? "figée" : "à figer"}</Pill>} onEdit={() => go("quoi")}>
        <div className="lfb-kv"><span>Code machine</span><b className="lfb-mono">{mcode.code}</b></div>{mcode.missing.length > 0 && !mcode.manual && <div className="lfb-kv"><span /><small style={{ color: T.red600 }}>à choisir : {mcode.missing.map(p => (p.label === "PLC" ? p.label : p.label.toLowerCase())).join(", ")}</small></div>}
        <div className="lfb-kv"><span>Électrique</span><b>{["neutre", "freq", "tension"].map(ev).filter(Boolean).join(" · ") || "—"}</b></div>
        {(design.armoireSup === "Oui" || L.elecSup) && <div className="lfb-kv"><span>Armoire supplémentaire</span><b>{["neutre", "freq", "tension"].map(k => (L.elecSup || {})[k]).filter(Boolean).join(" · ") || "à renseigner"}</b></div>} {/* v643 : infos électriques de l’armoire supplémentaire (EPC) */}
        <div className="lfb-kv"><span>Design</span><b>{DESIGN_FIELDS.filter(f => f.opts.length && has(dv(f.id))).map(f => f.label + " " + dv(f.id)).join(" · ") || "—"}</b></div>
        <div className="lfb-cap">Ce qui change par rapport à la série{prev ? " (" + prev.pj + ")" : ""}</div>
        {[...auto, ...diffs.map(d => ({ t: d.t, s: "écrit par le CdP" }))].map((d, i) => <div key={i} className="lfb-diff"><span><b>{d.t}</b><small>{d.s}</small></span><Pill tone="warn">écart</Pill></div>)}
        {!auto.length && !diffs.length && <p className="lfb-note">Aucun écart : machine conforme à la série{prev ? " " + prev.pj : ""}</p>}
      </Box>

      <Box k="quand" v={valid.quand} title="Quand ?" q="créneaux et heures" state={<Pill tone={r.debutProd && r.tests ? "ok" : "warn"}>{r.debutProd && r.tests ? "réservé" : "à planifier"}</Pill>} onEdit={() => go("quand")}>
        {[["Lancement", L.date && fd(L.date)], ["Production", r.debutProd && fd(r.debutProd)], ["Tests" + (r.banc ? " · banc " + r.banc : ""), r.tests && fd(r.tests) + (r.testsFin ? " → " + fd(r.testsFin) : "")], ["Départ", r.depart && fd(r.depart)]].map(([k, v]) => <div key={k} className="lfb-kv"><span>{k}</span><b>{v || "—"}</b></div>)}
        <div className="lfb-hours">{[["meca", "Méca"], ["elec", "Élec"], ["pack", "Packaging"]].map(([k, l]) => <div key={k}><small>{l}</small><b>{has(hours[k]) ? hours[k] + " h" : "—"}</b></div>)}</div>
        <div className="lfb-kv"><span>Marge</span><b style={{ color: marge != null && marge < 0 ? T.red600 : undefined }}>{marge == null ? "échéance contractuelle inconnue" : marge >= 0 ? marge + " j avant l'échéance du " + fd(dl) : -marge + " j après l'échéance du " + fd(dl)}</b></div>
      </Box>

      <Box k="avec" v={valid.avec} title="Avec quoi ?" q="pièces et turbine" state={ready ? <Pill tone={ready.pct >= READY_PCT ? "ok" : "warn"}>{ready.pct} %</Pill> : null} onEdit={() => go("avec")}>
        {ready ? <><div className="lfb-big"><b>{ready.pct} %</b><span>des lignes reçues · {ready.n} / {ready.t}</span></div>
          <span className="lfb-bar" aria-hidden="true"><i style={{ transform: "scaleX(" + ready.n / ready.t + ")" }} /></span>
          {ready.waiting.length > 0 && <div className="lfb-th"><span>Attendu</span><span>arrive</span><span>besoin</span></div>}
          {ready.waiting.slice(0, 4).map(w => <div key={w.numero} className="lfb-miss"><span>{w.numero}</span><b style={{ color: w.retard ? T.red600 : undefined }}>{fdd(w.livraison) || "—"}</b><b>{fdd(r.debutProd) || "—"}</b></div>)}
          {ready.waiting.length > 4 && <p className="lfb-note">et {ready.waiting.length - 4} autre{ready.waiting.length > 5 ? "s" : ""} dans Achats</p>}</>
          : <p className="lfb-note">Aucune fiche machine dans Achats / Appro pour ce PJ</p>}
        <div className="lfb-kv"><span>Turbine</span><b>{allouee.length ? allouee.map(s => s.num).join(", ") : "pas encore allouée"}{tc.roue.v ? " · roue " + tc.roue.v : ""}{tc.injecteur.v ? " · injecteur " + tc.injecteur.v : ""}</b></div>
        {pop && <div className="lfb-links"><button type="button" className="lfb-link" onClick={() => pop("achats")}>Achats / Appro ↗</button><button type="button" className="lfb-link" onClick={() => pop("turbines")}>Turbines ↗</button></div>}
      </Box>

      <Box k="comment" v={valid.comment} title="Comment ?" q="dossier de fabrication" state={<Pill tone={docN === 3 ? "ok" : "warn"}>{DOCS.filter(([k]) => has((docs[k] || {}).rev) || (k === "pid" && has(design.pid))).length} / {DOCS.length}</Pill>} onEdit={() => go("comment")}>
        {DOCS.map(([k, l]) => { const d = docs[k] || {}, rev = d.rev || (k === "pid" ? design.pid : "");
          return <div key={k} className="lfb-doc"><span>{l}{rev ? <small> · rév. {rev}</small> : null}</span>{has(rev) ? <Pill tone="ok">à jour</Pill> : <Pill tone="neutral">à renseigner</Pill>}
            {isUrl(d.url) ? <a className="lfb-link" href={String(d.url).trim()} target="_blank" rel="noopener noreferrer">Ouvrir</a>
              : has(d.url) ? <button type="button" className="lfb-link" title={String(d.url)} onClick={() => { try { navigator.clipboard.writeText(String(d.url).trim()); notify("Lien réseau copié : collez-le dans l'explorateur de fichiers", "ok"); } catch (e) { notify(String(d.url), "info"); } }}>Copier le lien</button> : <span />}</div>; })}
        {has(t.mods) && <div className="lfb-rex"><b>Modification en cours sur la série</b>{t.mods}</div>}
      </Box>

      <Box k="qual" v={valid.qual} title="Qualité" q="points d'arrêt et retours" state={holds.length ? <Pill tone={holds.every(h => has(h.when)) ? "ok" : "warn"}>{holds.length} point{holds.length > 1 ? "s" : ""}</Pill> : null} onEdit={() => go("qual")}>
        {holds.map((h, i) => <div key={h.id} className="lfb-hold"><span className="lfb-n">{i + 1}</span><span>{h.t}<small>{[h.who, h.when && fd(h.when)].filter(Boolean).join(" · ") || "à dater"}</small></span></div>)}
        {!holds.length && <p className="lfb-note">Aucun point d'arrêt : test de pression, contrôle câblage, FAT…</p>}
        {REX.map((x, i) => <div key={i} className="lfb-rex"><b>Retour {x.pj}</b>{x.t}</div>)}
        {REX.length > 0 && <button type="button" className="lfb-link" onClick={() => (canL ? saveL("rexOk", L.rexOk ? null : true) : ro())}>{L.rexOk ? "✓ Retours lus" : "Marquer les retours comme lus"}</button>}
      </Box>

      <Box k="qui" v={valid.qui} title="Pour qui ?" q="client, logistique, risques" onEdit={() => go("qui")}>
        <div className="lfb-kv"><span>Client</span><b>{[t.client, certifTxt && "certification " + certifTxt].filter(Boolean).join(" · ") || "—"}</b></div>
        <div className="lfb-kv"><span>Risques</span><b>{t.risk || "—"}</b></div>
      </Box>
    </div>

    {ed === "quoi" && <EditPop vars={vars} {...vProps("quoi")} title="Quoi ? La machine à construire" sub="Configuration, choix électriques et de design, écarts à la série" onClose={() => setEd(null)}>
      <div className="lfb-form"><Field label="Code de configuration" value={t.config} placeholder="ex. LT-100-3-I-S-C-E-O-X" ro={!canL} onSave={v => saveL("txt.config", v)} /></div>
      {sheet("desc")}
      <h4 className="lfb-h4">Écarts à la série écrits à la main</h4>
      {diffs.map(d => <div key={d.id} className="lfb-diff"><span><b>{d.t}</b></span><button type="button" className="lfb-link" onClick={() => list("diffs", diffs, a => a.filter(x => x.id !== d.id))}>Retirer</button></div>)}
      <AddLine label="Nouvel écart (ex. peinture RAL 7035 au lieu de 9010)" onAdd={v => list("diffs", diffs, a => [...a, { id: uid(), t: v }])} disabled={!canL} />
      <div className="lfb-row"><button type="button" style={btn(L.cfgOk ? "sec" : "pri", "sm")} onClick={() => (canL ? saveL("cfgOk", null, cur => ({ ...cur, cfgOk: !cur.cfgOk, cfgBy: !cur.cfgOk ? authorName || "" : "", at: new Date().toISOString(), by: authorName || "" }), true) : ro())}>{L.cfgOk ? "Défiger la configuration" : "Figer la configuration"}</button>
        <span className="lfb-note">Une configuration figée ne change plus sans prévenir l'atelier</span></div>
    </EditPop>}
    {ed === "quand" && <EditPop vars={vars} {...vProps("quand")} title="Quand ? Créneaux et heures" sub="Les dates viennent du planning ; les heures prévues se saisissent ici" onClose={() => setEd(null)}>
      {sheet("gen")}
      <div className="lfb-form">{[["meca", "Heures de montage méca"], ["elec", "Heures de montage élec"], ["pack", "Heures de packaging"]].map(([k, l]) => <Field key={k} label={l} type="number" value={hours[k]} ro={!canL} onSave={v => saveL("hours." + k, v)} />)}</div>
      <p className="lfb-note">Production, banc et départ se changent dans le planning (planificateur){pop ? "" : ""}.</p>
      {pop && <button type="button" style={btn("sec", "sm")} onClick={() => pop("table")}>Ouvrir le planning ↗</button>}
    </EditPop>}
    {ed === "avec" && <EditPop vars={vars} {...vProps("avec")} title="Avec quoi ? Pièces et turbine" sub="Les commandes viennent d'Achats / Appro ; les choix de composants et la turbine se font ici" onClose={() => setEd(null)}>
      {sheet("comp")}<h4 className="lfb-h4">Turbine</h4>{sheet("tur")}
      {pop && <div className="lfb-row"><button type="button" style={btn("sec", "sm")} onClick={() => pop("achats")}>Achats / Appro ↗</button><button type="button" style={btn("sec", "sm")} onClick={() => pop("turbines")}>Turbines ↗</button></div>}
    </EditPop>}
    {ed === "comment" && <EditPop vars={vars} {...vProps("comment")} title="Comment ? Dossier de fabrication" sub="La révision et le lien de chaque document ; la modification de série en cours" onClose={() => setEd(null)}>
      {/* v672 (« le Comment n'est pas clair : une petite case pour la révision et à côté le lien réseau ») : une ligne par document */}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(120px,170px) 76px minmax(0,1fr)", gap: "6px 10px", alignItems: "end" }}>
        <span style={{ fontSize: 12, color: T.ink500 }}>Document</span><span style={{ fontSize: 12, color: T.ink500 }}>Révision</span><span style={{ fontSize: 12, color: T.ink500 }}>Lien réseau ou adresse</span>
        {DOCS.map(([k, l]) => <React.Fragment key={k}><b style={{ fontSize: 13, fontWeight: 500, alignSelf: "center" }}>{l}</b>
          <DocIn label={l + " · révision"} value={(docs[k] || {}).rev || (k === "pid" ? design.pid : "")} placeholder="ex. D" ro={!canL} onSave={v => saveL("docs." + k + ".rev", v)} />
          <DocIn label={l + " · lien réseau"} value={(docs[k] || {}).url} placeholder={"\\\\serveur\\dossier… ou https://…"} ro={!canL} onSave={v => saveL("docs." + k + ".url", v)} /></React.Fragment>)}
      </div>
      <div className="lfb-form"><Field label="Modification de série en cours (à appliquer sur cette machine)" area value={t.mods} ro={!canL} onSave={v => saveL("txt.mods", v)} /></div>
    </EditPop>}
    {ed === "qual" && <EditPop vars={vars} {...vProps("qual")} title="Qualité : points d'arrêt et contrôles" sub="Les points où l'atelier s'arrête pour un contrôle (pression, câblage, FAT, NOBO)" onClose={() => setEd(null)}>
      {holds.map((h, i) => <div key={h.id} className="lfb-form lfb-form3"><Field label={"Point " + (i + 1)} value={h.t} ro={!canL} onSave={v => list("holds", holds, a => a.map(x => (x.id === h.id ? { ...x, t: v } : x)))} />
        <Field label="Qui contrôle" value={h.who} ro={!canL} onSave={v => list("holds", holds, a => a.map(x => (x.id === h.id ? { ...x, who: v } : x)))} />
        <Field label="Date" type="date" value={h.when} ro={!canL} onSave={v => list("holds", holds, a => a.map(x => (x.id === h.id ? { ...x, when: v } : x)))} />
        <button type="button" className="lfb-link" onClick={() => list("holds", holds, a => a.filter(x => x.id !== h.id))}>Retirer</button></div>)}
      <AddLine label="Nouveau point d'arrêt (ex. test de pression avec le NOBO)" onAdd={v => list("holds", holds, a => [...a, { id: uid(), t: v, who: "", when: "" }])} disabled={!canL} />
      <h4 className="lfb-h4">Contrôles qualité de la fiche</h4>{sheet("qual")}
    </EditPop>}
    {ed === "qui" && <EditPop vars={vars} {...vProps("qui")} title="Pour qui ? Client et logistique" sub="Les exigences du client, la logistique et les risques" onClose={() => setEd(null)}>
      <div className="lfb-form"><Field label="Exigences du client (peinture, plaques, langue, visites, emballage…)" area value={t.client} ro={!canL} onSave={v => saveL("txt.client", v)} /></div>
      {sheet("log")}
    </EditPop>}
  </div>;
}
// v672 : case sans libellé visible (la grille des documents porte les titres)
function DocIn({ label, value, onSave, placeholder, ro }) {
  const [v, setV] = useState(value || ""), [last, setLast] = useState(value || "");
  if ((value || "") !== last) { setLast(value || ""); setV(value || ""); }
  return <input className="lfb-in" value={v} placeholder={placeholder} aria-label={label} readOnly={ro} onChange={e => setV(e.target.value)} style={{ width: "100%", minWidth: 0 }}
    onBlur={e => { if (v.trim() !== String(value || "").trim()) { onSave(v.trim()); savedAt(e.currentTarget); } }} onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); else if (e.key === "Escape") { setV(value || ""); e.currentTarget.blur(); } }} />;
}
// ajouter une ligne (écart, point d'arrêt)
function AddLine({ label, onAdd, disabled }) {
  const [v, setV] = useState("");
  const add = () => { if (!v.trim()) return; onAdd(v.trim()); setV(""); };
  return <div className="lfb-row"><input className="lfb-in" style={{ flex: 1 }} value={v} placeholder={label} aria-label={label} disabled={disabled} onChange={e => setV(e.target.value)} onKeyDown={e => { if (e.key === "Enter") add(); }} />
    <button type="button" style={btn("sec", "sm")} onClick={add} disabled={!v.trim() || disabled} title={disabled ? "Lecture seule" : !v.trim() ? "Écrivez d'abord la ligne" : undefined}>＋ Ajouter</button></div>;
}
