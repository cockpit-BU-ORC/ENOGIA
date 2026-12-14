import React, { useState, useEffect, useMemo, useRef } from "react";
import { glassPanel, T, FZ, btn, stageSoft, stripeHues } from "../theme";
import { NavIcon, Hl, HowTo } from "./SharedUI";
import { MoreMenu } from "./MoreMenu";
import { dateWords } from "../dateWords";
import { RELEASES } from "../releaseNotes";
import { RELEASE_CATALOG } from "../releaseCatalog";

// v324 : logique « vu » dans releaseSeen.js (module léger) ; ici, les notes du code par défaut
import { mergeReleases as mergeR, pickUnseen, useUnseenReleases as useUnseenR } from "../releaseSeen";
export { pickUnseen };
export const mergeReleases = (stored, code = RELEASES) => mergeR(stored, code);
export const useUnseenReleases = (userKey, isAdmin, releases = RELEASES) => useUnseenR(userKey, isAdmin, releases);

// v453 (maquette v453-nouveautes.html, « Ok pour le journal ») : la fenêtre des nouveautés en journal — tout sur une page, rangé par page
// du site (le libellé `t` de chaque ligne), avec la couleur de la page en repère et un bouton « Voir » quand la page s'ouvre. Elle reprend
// les briques du site (rayon 12, bouton commun, quadrillage pâle, surligneur) ; plus de bandeau marine ni d'icône dans un carré teinté.
// Page du site et couleur d'un libellé : première règle qui correspond ; sans règle, pas de bouton « Voir » et le repère est gris.
const PAGE_OF = [[/demande/i, "demandes", "note"], [/commentaire|mention/i, "comments", "note"], [/accueil|cloche|cadran|widget/i, "home", "warn"], [/liste|planning|colonne/i, "table", "brand"], [/gantt/i, "gantt", "tests"],
  [/calendrier/i, "calendar", "fin"], [/planificateur/i, "planner", "brand"], [/modification/i, "changes", "late"], [/sav|compétence/i, "sav", "dep"], [/achat|appro/i, "achats", "fin"], [/turbine/i, "turbines", "dep"],
  [/cash/i, "cashin", "fin"], [/test|checklist|rai|pv /i, "tests", "arr"], [/kpi|fiche|projet|manager|personne|réglage|machines orc/i, "manager", "brand"]];
export function pageOfLabel(t) { const m = PAGE_OF.find(([re]) => re.test(t || "")); return m ? { view: m[1], hue: m[2] } : { view: "", hue: "" }; }
// lignes des versions non vues, regroupées par libellé (ordre d'apparition gardé)
export function journalGroups(releases) { const by = new Map();
  (releases || []).forEach(r => (r.items || []).forEach(i => { if (!i || !i.t) return; if (!by.has(i.t)) by.set(i.t, []); if (i.d && !by.get(i.t).includes(i.d)) by.get(i.t).push(i.d); }));
  return [...by.entries()].map(([t, lines]) => ({ t, lines, ...pageOfLabel(t) })); }

export function ReleasePopup({ releases, userName, onClose, onGo, canGo }) {
  const okRef = useRef(null);
  useEffect(() => { if (okRef.current) okRef.current.focus(); }, []);
  useEffect(() => {
    const onKey = e => { if (e.key === "Escape" || (e.key === "Enter" && e.target === okRef.current)) onClose(); };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const first = (userName || "").split(/[\s@]/)[0], groups = journalGroups(releases), total = groups.reduce((a, g) => a + Math.max(1, g.lines.length), 0);
  const S = stageSoft(), H = stripeHues(), HUE = { note: H.note, warn: H.warn, late: H.late, brand: H.brand, tests: S.tests.solid, fin: S.finProd.solid, dep: S.depart.solid, arr: S.arrivee.solid };
  const grid = "linear-gradient(" + T.surfaceAlt + " 1px,transparent 1px),linear-gradient(90deg," + T.surfaceAlt + " 1px,transparent 1px)";
  return (<div className="enogia-modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} style={{ position: "fixed", inset: 0, zIndex: 10001, background: "rgba(10,20,34,.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
    <div role="dialog" aria-modal="true" aria-labelledby="rel-title" className="enogia-modal-pop" style={{ ...glassPanel(), border: "none", color: T.ink900, borderRadius: 20, boxShadow: T.shadowFloat, width: "min(620px,100%)", maxHeight: "90dvh", display: "flex", flexDirection: "column", fontFamily: T.font, overflow: "hidden" }}>
      <div style={{ flexShrink: 0, padding: "18px 22px 14px", borderBottom: "1px solid " + T.line, backgroundColor: T.card, backgroundImage: grid, backgroundSize: "40px 40px" }}>
        <div style={{ fontSize: FZ.xs, color: T.ink500 }}>Depuis votre dernière visite · {total} nouveauté{total > 1 ? "s" : ""}</div>
        <h2 id="rel-title" style={{ margin: "2px 0 0", fontFamily: T.fontDisplay, fontSize: 28, lineHeight: 1.1, fontWeight: 600 }}>{first ? "Bonjour " + first + ", " : ""}<Hl color={T.amber500} style={{ whiteSpace: "nowrap" }}>{first ? "quoi de neuf" : "Quoi de neuf"}</Hl></h2>
      </div>
      <div className="enogia-stagger" style={{ padding: "2px 22px 8px", overflowY: "auto", flex: "1 1 auto", minHeight: 0 }}>
        {groups.map(g => { const c = HUE[g.hue] || T.ink300, go = g.view && onGo && (!canGo || canGo(g.view));
          return <section key={g.t} aria-label={g.t} style={{ marginTop: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 28 }}><span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 2, background: c, flexShrink: 0 }} /><h3 style={{ margin: 0, flex: 1, minWidth: 0, fontFamily: T.font, fontSize: FZ.sm, fontWeight: 600, color: T.ink900 }}>{g.t}</h3>
              {go && <button type="button" onClick={() => { onClose(); onGo(g.view); }} aria-label={"Voir " + g.t} style={btn("sec", "sm")}>Voir</button>}</div>
            {g.lines.map(d => <div key={d} style={{ padding: "8px 0 8px 12px", marginLeft: 4, borderTop: "1px solid " + T.line, boxShadow: "inset 3px 0 0 " + c, fontSize: FZ.sm, color: T.ink700, lineHeight: 1.5, overflowWrap: "anywhere" }}>{d}</div>)}
          </section>; })}
      </div>
      <div style={{ display: "flex", flexShrink: 0, justifyContent: "flex-end", padding: "12px 22px 16px", borderTop: "1px solid " + T.line }}>
        <button ref={okRef} type="button" onClick={onClose} style={btn("pri", "md")}>C'est compris</button>
      </div>
    </div>
  </div>);
}

// ── Éditeur (super admin) : choisir ce qui s'affiche dans le pop-up « Nouveautés » ───────────────────────────────
// Enregistrer = modifie le texte sans le réafficher à ceux qui l'ont déjà vu. Publier = nouvelle publication, réaffichée à tout le monde.
const INP = { width: "100%", boxSizing: "border-box", get border() { return "1px solid " + T.line; }, borderRadius: 8, padding: "6px 9px", fontSize: FZ.sm, get fontFamily() { return T.font; }, get color() { return T.ink900; }, get background() { return T.card; } }; // v346 : accesseurs (suivent le clair / sombre)
const BTN = (primary, dis) => ({ ...btn(primary ? "pri" : "sec", "md"), ...(dis ? { opacity: .45, cursor: "not-allowed" } : {}) }); // v286 : bouton commun
export function ReleaseEditor({ releases, onSave, authorName }) {
  const latest = releases[0] || { id: "", date: new Date().toISOString().slice(0, 10), title: "Ce qui change dans le planning", items: [] };
  const [d, setD] = useState(() => JSON.parse(JSON.stringify(latest)));
  const [msg, setMsg] = useState("");
  const [preview, setPreview] = useState(false);
  const setItem = (i, patch) => setD(x => ({ ...x, items: x.items.map((it, j) => j === i ? { ...it, ...patch } : it) }));
  const move = (i, k) => setD(x => { const a = [...x.items], j = i + k; if (j < 0 || j >= a.length) return x; [a[i], a[j]] = [a[j], a[i]]; return { ...x, items: a }; });
  const clean = () => ({ ...d, title: (d.title || "").trim() || "Ce qui change dans le planning", items: d.items.filter(i => (i.t || "").trim()).map(i => ({ ...i, t: i.t.trim(), d: (i.d || "").trim() })) });
  const others = releases.slice(1, 6);
  const save = async (fresh) => {
    const rel = clean();
    if (fresh) { rel.id = "r" + Date.now().toString(36); rel.date = new Date().toISOString().slice(0, 10); delete rel.off; }
    else if (!rel.id) rel.id = "r" + Date.now().toString(36);
    const list = [rel, ...others.filter(o => o.id !== rel.id)];
    setMsg("Enregistrement…");
    try { await onSave(list); setD(JSON.parse(JSON.stringify(rel))); setMsg(fresh ? "✓ Publié : le pop-up s'affichera à la prochaine connexion de chacun." : "✓ Enregistré (sans le réafficher à ceux qui l'ont déjà vu)."); }
    catch (e) { setMsg("Échec de l'enregistrement : " + (e && e.message ? e.message : e)); }
  };
  const shownCount = d.items.filter(i => !i.hidden && (i.t || "").trim()).length;
  return (<div style={{ background: T.card, border: "1px solid " + T.line, borderRadius: 12, padding: 16, display: "flex", flexDirection: "column", gap: 12, fontFamily: T.font }}>
    <div>
      <div style={{ fontSize: FZ.md, fontWeight: 600, color: T.ink900 }}>Pop-up « Nouveautés » à la connexion</div>
      <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 2 }}>Choisissez les lignes à afficher (case cochée = affichée), reformulez-les, ajoutez-en. « Publier » le réaffiche à tout le monde ; « Enregistrer » corrige le texte sans le réafficher. Ce réglage est propre à cette version du site (test ou production).</div>
    </div>
    <label style={{ display: "flex", flexDirection: "column", gap: 3, fontSize: FZ.xs, fontWeight: 500, color: T.ink500 }}>Titre
      <input value={d.title || ""} onChange={e => setD({ ...d, title: e.target.value })} style={INP} /></label>
    <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: FZ.sm, color: T.ink700, fontWeight: 600 }}>
      <input type="checkbox" checked={!d.off} onChange={e => setD({ ...d, off: !e.target.checked })} /> Afficher ce pop-up aux utilisateurs</label>
    <div style={{ display: "flex", flexDirection: "column", gap: 8, opacity: d.off ? .5 : 1 }}>
      {d.items.map((it, i) => (<div key={i} style={{ display: "grid", gridTemplateColumns: "auto 1fr auto", gap: 8, alignItems: "start", border: "1px solid " + T.line, borderRadius: 12, padding: 8, background: it.hidden ? T.surfaceAlt : T.surface }}>
        <input type="checkbox" title="Afficher cette ligne" checked={!it.hidden} onChange={e => setItem(i, { hidden: !e.target.checked })} style={{ marginTop: 9 }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 5, minWidth: 0 }}>
          <input value={it.t || ""} placeholder="Titre court" onChange={e => setItem(i, { t: e.target.value })} style={{ ...INP, fontWeight: 600 }} />
          <textarea value={it.d || ""} placeholder="Une phrase pour expliquer" rows={2} onChange={e => setItem(i, { d: e.target.value })} style={{ ...INP, resize: "vertical" }} />
          <label style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: FZ.xs, color: T.ink500 }}><input type="checkbox" checked={!!it.admin} onChange={e => setItem(i, { admin: e.target.checked })} /> Réservé au super admin (ex. Cash in)</label>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <button onClick={() => move(i, -1)} title="Monter" style={BTN(false)}>↑</button>
          <button onClick={() => move(i, 1)} title="Descendre" style={BTN(false)}>↓</button>
          <button onClick={() => setD(x => ({ ...x, items: x.items.filter((_, j) => j !== i) }))} title="Supprimer la ligne" aria-label="Supprimer la ligne" style={{ ...BTN(false), color: T.red500, display: "inline-flex", alignItems: "center" }}><NavIcon name="close" size={13}/></button>
        </div>
      </div>))}
      <div><button onClick={() => setD(x => ({ ...x, items: [...x.items, { t: "", d: "" }] }))} style={BTN(false)}>+ Ajouter une nouveauté</button></div>
    </div>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <button onClick={() => setPreview(true)} disabled={!shownCount} style={BTN(false)}>Aperçu</button>
      <button onClick={() => save(false)} style={BTN(false)}>Enregistrer</button>
      <button onClick={() => save(true)} disabled={!shownCount} style={BTN(true, !shownCount)}>Publier et réafficher à tous</button>
      <span style={{ fontSize: FZ.xs, color: msg.startsWith("✓") ? T.emerald500 : T.ink500, fontWeight: 500 }}>{msg}</span>
    </div>
    {preview && <ReleasePopup releases={[{ ...clean(), items: clean().items.filter(i => !i.hidden) }]} userName={authorName} onClose={() => setPreview(false)} />}
  </div>);
}

// ── Catalogue : choisir, parmi toutes les nouveautés depuis la V146.5, celles à annoncer à la production ─────────────
// Sur le site bêta : « Publier vers la production » écrit le pop-up dans le document de la production (planning/overrides).
// Sur la production : « Publier ici ». La sélection en cours est mémorisée (overrides.releaseSelection) pour y revenir.
const keyOf = (v, i) => v + "#" + i;
// v790 (maquette v790, A1) : une version qui a sa note (releaseNotes.js, « V789 : … ») propose les lignes de la note, écrites pour
// l'utilisateur (clés « v#n0 ») ; le texte du catalogue (technique) se replie sous le groupe (« Détail technique »)
const NOTE_OF = (() => { const m = {}; RELEASES.forEach(r => { const x = /^V([0-9]+(?:[.][0-9]+)?) :/.exec(r.title || ""); if (x && !m[x[1]]) m[x[1]] = r; }); return m; })();
export const catalogLines = g => { const n = NOTE_OF[g.v];
  return n && (n.items || []).length ? { date: n.date, tech: g.items.map(it => it[1]), rows: n.items.map((x, i) => ({ k: keyOf(g.v, "n" + i), it: [x.t, x.d, x.admin ? "admin" : ""] })) }
    : { date: "", tech: [], rows: g.items.map((it, i) => ({ k: keyOf(g.v, i), it })) }; };
export function ReleaseCatalog({ isBeta, selection, onSaveSelection, onPublish, authorName }) {
  const [sel, setSel] = useState(() => new Set((selection && selection.keys) || []));
  const [title, setTitle] = useState((selection && selection.title) || "Ce qui change dans le planning");
  const [hideAdmin, setHideAdmin] = useState(false);
  const [msg, setMsg] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [preview, setPreview] = useState(false);
  const loaded = useRef(false);
  useEffect(() => { if (!loaded.current && selection) { loaded.current = true; setSel(new Set(selection.keys || [])); if (selection.title) setTitle(selection.title); } }, [selection]);
  const flip = k => { setConfirm(false); setSel(a => { const n = new Set(a); n.has(k) ? n.delete(k) : n.add(k); return n; }); };
  const visible = (g) => g.items.map((it, i) => ({ it, k: keyOf(g.v, i) })).filter(x => !(hideAdmin && x.it[2] === "admin"));
  const setMany = (keys, on) => { setConfirm(false); setSel(a => { const n = new Set(a); keys.forEach(k => on ? n.add(k) : n.delete(k)); return n; }); };
  const chosen = useMemo(() => RELEASE_CATALOG.map(g => ({ g, rows: g.items.map((it, i) => ({ it, k: keyOf(g.v, i) })).filter(x => sel.has(x.k)) })).filter(x => x.rows.length), [sel]);
  const nChosen = chosen.reduce((a, x) => a + x.rows.length, 0);
  const build = (off) => ({ id: "r" + Date.now().toString(36), date: new Date().toISOString().slice(0, 10), title: title.trim() || "Ce qui change dans le planning", replaceCode: true, ...(off ? { off: true } : {}),
    items: chosen.flatMap(x => x.rows.map(r => ({ t: r.it[0], d: r.it[1], ...(r.it[2] === "admin" ? { admin: true } : {}) }))) });
  const previewRel = () => [build()];
  const saveDraft = async () => { setMsg("Enregistrement…"); try { await onSaveSelection({ keys: [...sel], title, by: authorName || "", at: new Date().toISOString() }); setMsg("✓ Sélection enregistrée sur ce site"); } catch (e) { setMsg("Échec : " + (e && e.message ? e.message : e)); } };
  const sel0 = () => ({ keys: [...sel], title, by: authorName || "", at: new Date().toISOString() });
  // « Préparer » : le pop-up est écrit sur la production mais désactivé ; il ne s'affiche à personne et masque les notes du code.
  // On l'active ensuite depuis la production (Réglages › Nouveautés › case « Afficher ce pop-up » puis « Publier et réafficher à tous »).
  const prepare = async () => {
    setMsg("Préparation…");
    try { await onSaveSelection(sel0()); await onPublish(build(true), sel0()); setConfirm(false); setMsg(isBeta ? "✓ Préparé sur la production, sans pop-up : à activer depuis la production (Réglages › Nouveautés)." : "✓ Préparé, sans pop-up : cochez « Afficher ce pop-up » dans l'éditeur ci-dessous pour l'activer."); }
    catch (e) { setMsg("Échec : " + (e && e.code === "permission-denied" ? "écriture refusée par les règles Firestore." : (e && e.message ? e.message : e))); }
  };
  const publish = async () => {
    if (!confirm) { setConfirm(true); return; }
    setMsg("Publication…");
    try { await onSaveSelection(sel0()); await onPublish(build(), sel0()); setConfirm(false); setMsg(isBeta ? "✓ Publié sur la production : le pop-up s'affichera à la prochaine connexion de chacun." : "✓ Publié : le pop-up s'affichera à la prochaine connexion de chacun."); }
    catch (e) { setConfirm(false); setMsg("Échec de la publication : " + (e && e.code === "permission-denied" ? "écriture refusée par les règles Firestore." : (e && e.message ? e.message : e))); }
  };
  const copy = async () => {
    const txt = chosen.map(x => "V" + x.g.v + " — " + x.g.t + "\n" + x.rows.map(r => "- " + r.it[0] + " : " + r.it[1]).join("\n")).join("\n\n");
    try { await navigator.clipboard.writeText(txt); setMsg("✓ Texte copié"); } catch (e) { setMsg("Copie impossible sur ce navigateur."); }
  };
  const CB = { accentColor: T.teal600 };
  return (<div style={{ background: T.card, border: "1px solid " + T.line, borderRadius: 12, padding: 16, display: "flex", flexDirection: "column", gap: 12, fontFamily: T.font, marginBottom: 14 }}>
    <div>
      <div style={{ fontSize: FZ.md, fontWeight: 600, color: T.ink900 }}>Nouveautés à annoncer{isBeta ? " à la production" : ""}</div>
      <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 2 }}>Toutes les évolutions depuis la V146.5. Cochez celles à annoncer ; « {isBeta ? "Publier vers la production" : "Publier"} » crée le pop-up « Nouveautés » affiché une fois à chaque personne{isBeta ? " du site de production" : ""}, à sa prochaine connexion. Il remplace les notes de version intégrées au code.</div>
    </div>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <input value={title} onChange={e => setTitle(e.target.value)} aria-label="Titre du pop-up" style={{ ...INP, flex: "1 1 240px", width: "auto", fontWeight: 600 }} />
      <button onClick={() => setMany(RELEASE_CATALOG.flatMap(g => visible(g).map(x => x.k)), true)} style={BTN(false)}>Tout cocher</button>
      <button onClick={() => setMany(RELEASE_CATALOG.flatMap(g => g.items.map((_, i) => keyOf(g.v, i))), false)} style={BTN(false)}>Tout décocher</button>
      <label style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: FZ.xs, color: T.ink500, fontWeight: 500 }}><input type="checkbox" style={CB} checked={hideAdmin} onChange={e => setHideAdmin(e.target.checked)} /> Masquer les lignes admin</label>
    </div>
    <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 460, overflowY: "auto", paddingRight: 4 }}>
      {[...RELEASE_CATALOG].reverse().map(g => { const rows = visible(g); if (!rows.length) return null; const n = rows.filter(x => sel.has(x.k)).length, all = n === rows.length;
        return (<div key={g.v} style={{ border: "1px solid " + T.line, borderRadius: 12, overflow: "hidden", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, padding: "7px 12px", background: T.surface, borderBottom: "1px solid " + T.line, flexWrap: "wrap" }}>
            <b style={{ fontSize: FZ.sm, color: T.ink900 }}>V{g.v}</b><span style={{ fontSize: FZ.xs, color: T.ink500, flex: 1, minWidth: 0 }}>{g.t}</span>
            <span style={{ fontSize: FZ.xs, color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{n} / {rows.length}</span>
            <button onClick={() => setMany(rows.map(x => x.k), !all)} style={{ border: "none", background: "transparent", color: T.teal600, fontSize: FZ.xs, fontWeight: 500, cursor: "pointer", padding: "2px 4px" }}>{all ? "Aucune" : "Toutes"}</button>
          </div>
          {rows.map(({ it, k }) => (<label key={k} style={{ display: "grid", gridTemplateColumns: "auto minmax(0,1fr)", gap: 10, padding: "8px 12px", borderTop: "1px solid " + T.line, cursor: "pointer", background: sel.has(k) ? T.teal100 : "transparent", alignItems: "start" }}>
            <input type="checkbox" style={{ ...CB, marginTop: 3 }} checked={sel.has(k)} onChange={() => flip(k)} />
            <span style={{ minWidth: 0 }}>
              <span style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900 }}>{it[0]}{it[2] === "admin" && <span style={{ marginLeft: 8, fontSize:12, fontWeight: 500, letterSpacing: ".01em", color: T.ink500, border: "1px solid " + T.line, borderRadius: 999, padding: "0 6px" }}>Admin</span>}</span>
              <span style={{ display: "block", fontSize: FZ.xs, color: T.ink500, marginTop: 1 }}>{it[1]}</span>
            </span>
          </label>))}
        </div>); })}
    </div>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <b style={{ fontSize: FZ.sm, color: T.ink900, fontVariantNumeric: "tabular-nums" }}>{nChosen} nouveauté{nChosen > 1 ? "s" : ""} cochée{nChosen > 1 ? "s" : ""}</b>
      <button onClick={() => setPreview(true)} disabled={!nChosen} style={BTN(false)}>Aperçu</button>
      <button onClick={copy} disabled={!nChosen} style={BTN(false)}>Copier le texte</button>
      <button onClick={saveDraft} style={BTN(false)} title="Mémorise vos coches sur ce site uniquement, sans rien publier">Enregistrer la sélection</button>
      <button onClick={prepare} disabled={!nChosen} style={BTN(false)} title="Écrit le pop-up sur la production sans l'afficher : vous l'activerez plus tard depuis la production">{isBeta ? "Préparer pour la production (sans pop-up)" : "Préparer sans afficher"}</button>
      <button onClick={publish} disabled={!nChosen} style={BTN(true, !nChosen)}>{confirm ? "Confirmer : publier" + (isBeta ? " sur la production" : "") + " (" + nChosen + ")" : isBeta ? "Publier vers la production" : "Publier et réafficher à tous"}</button>
      {confirm && <button onClick={() => setConfirm(false)} style={BTN(false)}>Annuler</button>}
      <span style={{ fontSize: FZ.xs, color: msg.startsWith("✓") ? T.emerald500 : T.ink500, fontWeight: 500 }}>{msg}</span>
    </div>
    {preview && <ReleasePopup releases={previewRel()} userName={authorName} onClose={() => setPreview(false)} />}
  </div>);
}

// ── v244 : un seul réglage pour le pop-up « Nouveautés » ──────────────────────────────────────────────────────────────
// Demandé : « je ne comprends pas pourquoi il y a 2 pop-up, je dois en avoir un seul, sélectionner ce que je veux afficher (et pouvoir
// le modifier) sans marquer le numéro de la version ». On coche dans le catalogue, chaque ligne cochée se reformule sur place,
// on peut ajouter des lignes libres ; « Enregistrer » corrige le pop-up en ligne sans le réafficher, « Publier » le réaffiche à tous.
// La sélection garde les reformulations (selection.edits[clé] = { t, d }) et les lignes libres (selection.extra = [{ t, d }]).
export function ReleaseManager({ isBeta, selection, releases, onSaveSelection, onPublish, authorName }) {
  const s0 = selection || {};
  const [sel, setSel] = useState(() => new Set(s0.keys || []));
  const [edits, setEdits] = useState(() => s0.edits || {});
  const [extra, setExtra] = useState(() => s0.extra || []);
  const [title, setTitle] = useState(s0.title || "Ce qui change dans le planning");
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [preview, setPreview] = useState(false);
  const loaded = useRef(!!selection);
  useEffect(() => { if (!loaded.current && selection) { loaded.current = true; setSel(new Set(selection.keys || [])); setEdits(selection.edits || {}); setExtra(selection.extra || []); if (selection.title) setTitle(selection.title); } }, [selection]);
  const touch = () => { setConfirm(false); setMsg(""); };
  const flip = k => { touch(); setSel(a => { const n = new Set(a); n.has(k) ? n.delete(k) : n.add(k); return n; }); };
  const lineOf = (k, it) => { const e = edits[k] || {}; return { t: e.t != null ? e.t : it[0], d: e.d != null ? e.d : it[1], admin: it[2] === "admin" }; };
  const setEdit = (k, patch) => { touch(); setEdits(x => ({ ...x, [k]: { ...(x[k] || {}), ...patch } })); };
  // lignes choisies, de la plus récente à la plus ancienne ; les lignes libres en tête
  const chosen = useMemo(() => [...RELEASE_CATALOG].reverse().flatMap(g => catalogLines(g).rows.filter(x => sel.has(x.k))), [sel]);
  const items = () => [...extra, ...chosen.map(x => lineOf(x.k, x.it))]
    .map(x => ({ t: String(x.t || "").trim(), d: String(x.d || "").trim(), ...(x.admin ? { admin: true } : {}) })).filter(x => x.t);
  const n = items().length;
  const top = (releases || []).find(r => r && r.replaceCode);
  const sel0 = () => ({ keys: [...sel], edits, extra, title, by: authorName || "", at: new Date().toISOString() });
  const build = keep => ({ id: keep && top ? top.id : "r" + Date.now().toString(36), date: keep && top ? top.date : new Date().toISOString().slice(0, 10), title: title.trim() || "Ce qui change dans le planning", replaceCode: true, items: items() });
  const err = e => "Échec : " + (e && e.code === "permission-denied" ? "écriture refusée par les règles Firestore." : (e && e.message ? e.message : e));
  const save = async () => {
    setMsg("Enregistrement…");
    try {
      await onSaveSelection(sel0());
      if (top && !isBeta && n) await onPublish(build(true), sel0()); // corrige le pop-up en ligne sans le réafficher à ceux qui l'ont vu
      setMsg(top && !isBeta && n ? "✓ Enregistré : le pop-up en ligne est corrigé, sans être réaffiché" : "✓ Sélection enregistrée");
    } catch (e) { setMsg(err(e)); }
  };
  const publish = async () => {
    if (!confirm) { setConfirm(true); return; }
    setMsg("Publication…");
    try { await onSaveSelection(sel0()); await onPublish(build(false), sel0()); setConfirm(false); setMsg("✓ Publié : le pop-up s'affichera une fois à chacun, à sa prochaine connexion" + (isBeta ? " (site de production)" : "") + "."); }
    catch (e) { setConfirm(false); setMsg(err(e)); }
  };
  const CB = { accentColor: T.ink900, width: 16, height: 16, marginTop: 3 };
  const ql = q.trim().toLowerCase();
  const groups = [...RELEASE_CATALOG].reverse().map(g => { const c = catalogLines(g); return { g, date: c.date, tech: c.tech, rows: c.rows.filter(x => !ql || (x.it[0] + " " + x.it[1] + " " + g.t + " " + c.tech.join(" ")).toLowerCase().includes(ql)) }; }).filter(x => x.rows.length);
  const noLine = "Cochez au moins une ligne";
  const setX = (j, patch) => { touch(); setExtra(a => a.map((y, m) => m === j ? { ...y, ...patch } : y)); };
  // v790 (maquette v790, A1 B1 C1) : bloc à filet ; mode d'emploi dans HowTo ; ligne cochée = case à l'encre + trait à gauche (sans fond) ;
  // groupe = nom + date en mots ; « Tout décocher » dans ⋯ ; barre de publication collée en bas du bloc
  return (<div style={{ background: T.card, border: "1px solid " + T.line, borderRadius: 12, padding: "16px 16px 0", display: "flex", flexDirection: "column", gap: 12, fontFamily: T.font, marginBottom: 14 }}>
    <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
      <div style={{ fontSize: FZ.md, fontWeight: 600, color: T.ink900 }}>Pop-up « Nouveautés »</div>
      <span style={{ marginLeft: "auto" }}><HowTo>Cochez ce que vous voulez annoncer ; chaque ligne cochée peut être reformulée. « Publier » l'affiche une fois à chacun, à sa prochaine connexion{isBeta ? " sur le site de production" : ""}. « Enregistrer » garde vos choix{isBeta ? "" : " et corrige le pop-up déjà publié sans le réafficher"}</HowTo></span>
    </div>
    <label style={{ display: "flex", flexDirection: "column", gap: 3, fontSize: FZ.xs, fontWeight: 500, color: T.ink500 }}>Titre du pop-up
      <input value={title} onChange={e => { touch(); setTitle(e.target.value); }} style={{ ...INP, fontWeight: 600 }} /></label>
    {extra.map((x, j) => (<div key={"x" + j} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: 8, borderLeft: "2px solid " + T.ink900, paddingLeft: 10 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 5, minWidth: 0 }}>
        <input value={x.t || ""} placeholder="Titre court" aria-label="Titre de la ligne" onChange={e => setX(j, { t: e.target.value })} style={{ ...INP, fontWeight: 600 }} />
        <textarea value={x.d || ""} placeholder="Une phrase pour expliquer" aria-label="Explication" rows={2} onChange={e => setX(j, { d: e.target.value })} style={{ ...INP, resize: "vertical" }} />
      </div>
      <button type="button" onClick={() => { touch(); setExtra(a => a.filter((_, m) => m !== j)); }} title="Supprimer la ligne" aria-label="Supprimer la ligne" style={{ ...btn("ghost", "sm"), alignSelf: "start", display: "inline-flex", alignItems: "center" }}><NavIcon name="close" size={13} /></button>
    </div>))}
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <button type="button" onClick={() => { touch(); setExtra(a => [...a, { t: "", d: "" }]); }} style={BTN(false)}>＋ Ajouter une ligne</button>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Chercher une nouveauté…" aria-label="Chercher une nouveauté" style={{ ...INP, flex: "1 1 220px", width: "auto" }} />
      <MoreMenu items={[{ label: "Tout décocher", disabled: !sel.size, onClick: () => { touch(); setSel(new Set()); } }]} />
    </div>
    <div style={{ display: "flex", flexDirection: "column", maxHeight: 520, overflowY: "auto", paddingRight: 4 }}>
      {groups.map(({ g, date, tech, rows }) => (<div key={g.v} style={{ borderTop: "1px solid " + T.line, flexShrink: 0, paddingBottom: 6 }}>
        <div style={{ display: "flex", gap: 10, alignItems: "baseline", padding: "12px 0 4px", fontSize: FZ.xs, color: T.ink500 }}><b style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900 }}>{g.t}</b>{date && <span>{dateWords(date)}</span>}</div>
        {rows.map(({ it, k }) => { const on = sel.has(k), L = lineOf(k, it);
          return (<div key={k} style={{ display: "grid", gridTemplateColumns: "auto minmax(0,1fr)", gap: 10, padding: "6px 0 6px 10px", borderLeft: "2px solid " + (on ? T.ink900 : "transparent"), alignItems: "start" }}>
            <label style={{ display: "grid", placeItems: "center", minWidth: 40, minHeight: 40, margin: "-10px -8px", cursor: "pointer" }}><input type="checkbox" style={CB} checked={on} onChange={() => flip(k)} aria-label={"Annoncer : " + it[0]} /></label>{/* v437 (audit, B10) : zone de 40 px autour de la case */}
            {on ? <div style={{ display: "flex", flexDirection: "column", gap: 5, minWidth: 0 }}>
              <input value={L.t} aria-label="Titre de la ligne" onChange={e => setEdit(k, { t: e.target.value })} style={{ ...INP, fontWeight: 600 }} />
              <textarea value={L.d} aria-label="Explication" rows={2} onChange={e => setEdit(k, { d: e.target.value })} style={{ ...INP, resize: "vertical" }} />
              {edits[k] && <button type="button" onClick={() => { touch(); setEdits(x => { const y = { ...x }; delete y[k]; return y; }); }} style={{ alignSelf: "flex-start", border: "none", background: "transparent", color: T.ink700, textDecoration: "underline", textUnderlineOffset: 3, fontSize: FZ.xs, fontWeight: 500, cursor: "pointer", padding: 0, minHeight: 24, fontFamily: T.font }}>Revenir au texte d'origine</button>}
            </div> : <div onClick={() => flip(k)} style={{ minWidth: 0, cursor: "pointer" }}>
              <span style={{ fontSize: FZ.sm, fontWeight: 600, color: T.ink900 }}>{it[0]}{it[2] === "admin" && <span style={{ fontSize: FZ.xs, fontWeight: 400, color: T.ink500 }}> · réservé au propriétaire</span>}</span>
              <span style={{ display: "block", fontSize: FZ.xs, color: T.ink500, marginTop: 1 }}>{it[1]}</span>
            </div>}
          </div>); })}
        {tech.length > 0 && <details style={{ margin: "2px 0 0 48px", fontSize: FZ.xs, color: T.ink500 }}><summary style={{ cursor: "pointer", minHeight: 24, textDecoration: "underline", textUnderlineOffset: 3 }}>Détail technique</summary>{tech.map((x, i) => <div key={i} style={{ marginTop: 4, lineHeight: 1.45 }}>{x}</div>)}</details>}
      </div>))}
    </div>
    <div style={{ position: "sticky", bottom: "var(--e-bottom-safe, 0px)", background: T.card, borderTop: "1px solid " + T.line, padding: "12px 0", display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", zIndex: 1 }}>
      <b style={{ fontSize: FZ.sm, color: T.ink900, fontVariantNumeric: "tabular-nums" }}>{n} ligne{n > 1 ? "s" : ""} dans le pop-up</b>
      <button type="button" onClick={() => setPreview(true)} disabled={!n} title={n ? undefined : noLine} style={{ ...btn("ghost", "md"), ...(n ? {} : { opacity: .45, cursor: "not-allowed" }) }}>Aperçu</button>
      <button type="button" onClick={save} style={BTN(false)}>Enregistrer</button>
      <button type="button" onClick={publish} disabled={!n} title={n ? undefined : noLine} style={BTN(true, !n)}>{confirm ? "Confirmer : publier (" + n + ")" : "Publier et afficher à tous"}</button>
      {confirm && <button type="button" onClick={() => setConfirm(false)} style={btn("ghost", "md")}>Annuler</button>}
      {!n && !msg && <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{noLine} pour publier</span>}
      <span role="status" style={{ fontSize: FZ.xs, color: msg.startsWith("✓") ? T.emerald600 : T.ink500, fontWeight: 500 }}>{msg}</span>
    </div>
    {preview && <ReleasePopup releases={[build(false)]} userName={authorName} onClose={() => setPreview(false)} />}
  </div>);
}
