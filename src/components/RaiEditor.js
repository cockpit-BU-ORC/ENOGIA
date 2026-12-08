// v769 (maquette v768b validée : « me laisser la possibilité de modifier les pages, les noms et les sous-noms, un peu comme le livret de
// configuration ; si je change, je peux dire à qui j'applique la modification (par gamme) ») : éditeur du modèle de la RAI.
// Pages (titre), familles (nom), points (nom et précision, contrôlé / vérifié par, photos demandées), ordre, retirer / rétablir.
// Les points se lisent ligne par ligne et s'ouvrent un à un en modification (règle V758). Enregistrer → toutes les gammes,
// certaines gammes ou seulement ce PJ (raiModel.saveModel) ; propriétaire et admins seulement.
import React, { useEffect, useRef, useState } from "react";
import { T, FZ, btn } from "../theme";
import { notify, IconBtn, Segmented, ChipGroup } from "./SharedUI";
import { askConfirm } from "../confirm";
import { useUnsavedGuard } from "../unsavedGuard";
import { AF } from "../autoFocusOk";
import { savedAt } from "../validateFx";
import { raiModelOf } from "../rai";
import { raiModelDoc, saveModel, modelDiff, diffWords, splitLabel, joinLabel, renameSec, renameGroup, addGroup, setItem, addItem, moveItem, BASE_GAMMES, gKey, gBase } from "../raiModel";

const NAME_OF = { sn: ["Composant", "Précision"], doc: ["Famille", "Document"], visu: ["Zone ou élément", "Ce qu'on contrôle"] };
const inp = (x) => ({ minHeight: 32, padding: "0 10px", borderRadius: 8, border: "1px solid " + T.line, background: T.card, color: T.ink900, fontSize: FZ.sm, fontFamily: T.font, boxSizing: "border-box", width: "100%", ...(x || {}) });
const link = (x) => ({ all: "unset", position: "relative", cursor: "pointer", fontSize: FZ.sm, color: T.ink700, textDecoration: "underline", textUnderlineOffset: 3, padding: "4px 0", ...(x || {}) });
const noModel = R => { const { model, ...rest } = R || {}; return rest; }; // pas de valeur « undefined » envoyée à Firestore
const dw = iso => { const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }); };

function PointRow({ x, kind, open, onOpen, onSet, onMove, first, last }) {
  const [a, b] = splitLabel(x.label), L = NAME_OF[kind] || NAME_OF.visu;
  if (!open) return <div className="e-act-scope" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: 10, alignItems: "center", padding: "8px 10px", borderBottom: "1px solid " + T.line, opacity: x.off ? 0.55 : 1 }}>
    <button type="button" onClick={onOpen} style={{ all: "unset", cursor: "pointer", minWidth: 0, position: "relative" }} aria-label={"Modifier le point " + x.label}>
      <span style={{ fontSize: FZ.sm, color: T.ink900, fontWeight: 500, textDecoration: x.off ? "line-through" : "none" }}>{a}</span>{b && <span style={{ fontSize: FZ.sm, color: T.ink500 }}> · {b}</span>}
      <span style={{ display: "block", fontSize: FZ.xs, color: T.ink500 }}>{x.off ? "retiré : caché sur les RAI, réponses gardées" : [x.svc && "contrôlé par " + x.svc, x.verif && "vérifié par " + x.verif, x.photos > 0 && x.photos + " photo" + (x.photos > 1 ? "s" : "") + " demandée" + (x.photos > 1 ? "s" : "")].filter(Boolean).join(" · ")}</span>
    </button>
    <span className="e-act" style={{ display: "flex", gap: 2, color: T.ink500 }}>
      <button type="button" style={btn("ghost", "sm")} disabled={first} onClick={() => onMove(-1)} aria-label={"Monter " + x.label}>↑</button>
      <button type="button" style={btn("ghost", "sm")} disabled={last} onClick={() => onMove(1)} aria-label={"Descendre " + x.label}>↓</button>
    </span>
  </div>;
  return <div style={{ display: "grid", gap: 8, padding: "12px 10px", borderBottom: "1px solid " + T.line, background: T.surface }}>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 8 }}>
      <label style={{ display: "grid", gap: 4, fontSize: FZ.xs, color: T.ink500 }}>{L[0]}<input autoFocus={AF} value={a} onChange={e => onSet({ label: joinLabel(e.target.value, b) })} style={inp()} /></label>
      <label style={{ display: "grid", gap: 4, fontSize: FZ.xs, color: T.ink500 }}>{L[1]} (facultatif)<input value={b} onChange={e => onSet({ label: joinLabel(a, e.target.value) })} style={inp()} /></label>
      <label style={{ display: "grid", gap: 4, fontSize: FZ.xs, color: T.ink500 }}>Contrôlé par<input value={x.svc || ""} onChange={e => onSet({ svc: e.target.value })} style={inp()} /></label>
      <label style={{ display: "grid", gap: 4, fontSize: FZ.xs, color: T.ink500 }}>Vérifié par<input value={x.verif || ""} onChange={e => onSet({ verif: e.target.value })} style={inp()} /></label>
      {kind !== "doc" && <label style={{ display: "grid", gap: 4, fontSize: FZ.xs, color: T.ink500 }}>Photos demandées<input type="number" min={0} max={9} value={x.photos || 0} onChange={e => onSet({ photos: Math.max(0, Math.min(9, +e.target.value || 0)) || undefined })} style={inp({ width: 96 })} /></label>}
    </div>
    <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
      <button type="button" style={btn("sec", "sm")} onClick={onOpen}>Fermer</button>
      <button type="button" style={link({ color: x.off ? T.ink700 : T.red600 })} onClick={() => onSet({ off: x.off ? undefined : true })}>{x.off ? "Rétablir le point" : "Retirer le point"}</button>
      <span style={{ fontSize: FZ.xs, color: T.ink500 }}>Un point retiré reste dans les RAI déjà remplies, seulement caché</span>
    </div>
  </div>;
}

export function RaiEditor({ r, R, api, put, who, onClose }) {
  const res = raiModelOf(r.gamme, R), base = res.m;
  const [draft, setDraft] = useState(() => JSON.parse(JSON.stringify(base))), [sid, setSid] = useState("comps"), [gk, setGk] = useState(null);
  const [open, setOpen] = useState(null), [ask, setAsk] = useState(false), [busy, setBusy] = useState(false), [logOn, setLogOn] = useState(false);
  const [scope, setScope] = useState(R && R.model && !R.model.frozen ? "pj" : "gammes"), [gs, setGs] = useState(() => [gBase(r.gamme)].filter(Boolean)), [note, setNote] = useState("");
  const saveRef = useRef(null), doc = raiModelDoc() || {}, frozen = !!(R && R.model && R.model.frozen); // RAI signée : elle ne change plus
  const d = modelDiff(base, draft), dirty = d.added || d.removed || d.changed || d.back || d.moved;
  useUnsavedGuard(!!dirty);
  const leave = async () => { if (!dirty || await askConfirm({ title: "Quitter sans enregistrer ?", message: "Les modifications de la RAI seront perdues.", confirmLabel: "Quitter sans enregistrer" })) onClose(); };
  const live = useRef(); live.current = leave;
  useEffect(() => { const k = e => { if (e.key === "Escape") live.current(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);
  const sec = draft.secs.find(s => s.id === sid) || draft.secs[0], grp = sec.groups.find(g => g.key === gk) || sec.groups[0];
  const gammes = [...new Set([...BASE_GAMMES, gKey(r.gamme), ...Object.keys(doc.g || {})].filter(Boolean))];
  const save = async () => {
    if (scope === "gammes" && !gs.length) { notify("Choisissez au moins une gamme", "warn"); return; }
    const o = { scope: scope === "pj" ? "pj" : scope === "all" ? "all" : "gammes", gammes: gs, pj: r.pj, note: note.trim() };
    if (o.scope === "all" && Object.keys(doc.g || {}).length && !(await askConfirm({ title: "Appliquer à toutes les gammes ?", message: "Les réglages propres à une gamme (" + Object.keys(doc.g).join(", ") + ") sont remplacés par ce modèle ; ils restent dans les versions.", confirmLabel: "Appliquer à toutes les gammes" }))) return;
    setBusy(true); const out = saveModel(doc, base, draft, o, new Date().toISOString(), who || "");
    const ok = await api.saveRaiModel(out.next);
    if (ok && out.pjModel) put({ ...(R || {}), model: out.pjModel });
    else if (ok && R && R.model && !R.model.frozen) put(noModel(R)); // ce PJ revient au modèle commun
    setBusy(false); if (!ok) return;
    savedAt(saveRef.current); notify("RAI V" + out.v + " enregistrée · " + (o.scope === "pj" ? "seulement " + r.pj : o.scope === "all" ? "toutes les gammes" : "gammes " + gs.join(", ")) + " · les RAI signées ne changent pas", "ok");
    setAsk(false); setNote(""); onClose();
  };
  const upd = f => setDraft(m => f(m));
  return <div role="dialog" aria-modal="true" aria-label="Modifier la RAI" onMouseDown={e => { if (e.target === e.currentTarget) leave(); }}
    style={{ position: "fixed", inset: 0, zIndex: 10020, background: "rgba(10,20,30,.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 12, fontFamily: T.font }}>
    <div style={{ width: "min(1400px,100%)", height: "96dvh", display: "flex", flexDirection: "column", background: T.card, borderRadius: 20, boxShadow: T.shadowLg, overflow: "hidden", color: T.ink900 }}>
      <header style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 20px", borderBottom: "1px solid " + T.line, flexWrap: "wrap" }}>
        <span style={{ fontFamily: T.fontDisplay, fontSize: FZ.lg, fontWeight: 500 }}>Modifier la RAI</span>
        <span style={{ fontSize: FZ.sm, color: T.ink500 }}>{r.pj} · {r.gamme || "gamme ?"} · modèle suivi : {res.src === "origine" ? "modèle d'origine" : res.src === "pj" ? "propre à " + r.pj : res.src === "figée" ? "RAI signée, figée" : res.src}{res.v ? " · V" + res.v : ""}</span>
        <span style={{ flex: 1 }} />
        <button type="button" style={link()} onClick={() => setLogOn(v => !v)} aria-expanded={logOn}>Versions{doc.log && doc.log.length ? " · " + doc.log.length : ""}</button>
        <IconBtn icon="close" label="Fermer l'éditeur de la RAI" onClick={leave} />
      </header>
      <div style={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "280px minmax(0,1fr)" }}>
        <nav aria-label="Pages et familles de la RAI" style={{ borderRight: "1px solid " + T.line, background: T.surface, padding: "10px 12px", overflowY: "auto", display: "grid", alignContent: "start", gap: 2 }}>
          {draft.secs.map(s => <div key={s.id} style={{ display: "grid", gap: 2, paddingBottom: 8 }}>
            <input value={s.title} onChange={e => { const v = e.target.value; upd(m => renameSec(m, s.id, v)); }} aria-label={"Titre de la page " + s.title} style={inp({ fontWeight: 600, background: "transparent", border: "1px solid transparent", padding: "0 6px" })} />
            {s.groups.map(g => { const on = s.id === sec.id && g.key === grp.key, n = g.items.filter(x => !x.off).length;
              return <button key={g.key} type="button" aria-current={on ? "true" : undefined} onClick={() => { setSid(s.id); setGk(g.key); setOpen(null); }}
                style={{ all: "unset", position: "relative", cursor: "pointer", display: "flex", gap: 8, alignItems: "center", padding: "6px 10px", minHeight: 30, borderRadius: 6, fontSize: FZ.sm, background: on ? T.card : "transparent", boxShadow: on ? "0 0 0 1px " + T.line : "none" }}>
                <span style={{ flex: 1, minWidth: 0 }}>{g.name || (s.kind === "doc" ? "Tous les documents" : "Tous les points")}</span><span style={{ color: T.ink500, fontVariantNumeric: "tabular-nums" }}>{n}</span></button>; })}
            {s.kind !== "doc" && <button type="button" style={link({ fontSize: FZ.xs, color: T.ink500, marginLeft: 10 })} onClick={() => { const name = "Nouvelle famille"; upd(m => addGroup(m, s.id, name)); setSid(s.id); setGk(null); notify("Famille ajoutée en bas de la page : renommez-la", "ok"); }}>+ Ajouter une famille</button>}
          </div>)}
        </nav>
        <article aria-label={"Points de " + (grp.name || sec.title)} style={{ overflowY: "auto", padding: "20px 28px 28px", minWidth: 0 }}>
          {logOn ? <div style={{ maxWidth: 760 }}>
            <h3 style={{ fontFamily: T.fontDisplay, fontWeight: 500, fontSize: FZ.lg, margin: "0 0 10px" }}>Versions de la RAI</h3>
            {!(doc.log || []).length && <p style={{ fontSize: FZ.sm, color: T.ink500 }}>Aucune version enregistrée : toutes les RAI suivent le modèle d'origine</p>}
            {[...(doc.log || [])].reverse().map(e => <div key={e.v} style={{ padding: "8px 0", borderBottom: "1px solid " + T.line, fontSize: FZ.sm }}>
              <b style={{ fontWeight: 600 }}>V{e.v}</b> · {e.scope} · <span style={{ color: T.ink500 }}>{dw(e.at)}{e.by ? " par " + e.by : ""}</span><div style={{ color: T.ink700 }}>{e.note}</div></div>)}
            <button type="button" style={{ ...btn("sec", "sm"), marginTop: 12 }} onClick={() => setLogOn(false)}>Revenir aux points</button>
          </div> : <div style={{ maxWidth: 900 }}>
            <div style={{ fontSize: FZ.xs, color: T.ink500, marginBottom: 6 }}>{sec.title}</div>
            {sec.kind !== "doc" ? <input value={grp.name} onChange={e => { const v = e.target.value; upd(m => renameGroup(m, sec.id, grp.key, v)); }} aria-label="Nom de la famille"
              style={inp({ fontFamily: T.fontDisplay, fontSize: FZ.xl, fontWeight: 500, minHeight: 44, border: "1px solid transparent", padding: "0 4px", marginBottom: 12 })} />
              : <h3 style={{ fontFamily: T.fontDisplay, fontSize: FZ.xl, fontWeight: 500, margin: "0 0 12px" }}>{sec.title}</h3>}
            <div style={{ borderTop: "1px solid " + T.line }}>
              {grp.items.map((x, i) => <PointRow key={x.id} x={x} kind={sec.kind} open={open === x.id} onOpen={() => setOpen(o => (o === x.id ? null : x.id))} first={i === 0} last={i === grp.items.length - 1}
                onSet={p => upd(m => setItem(m, sec.id, x.id, p))} onMove={dd => upd(m => moveItem(m, sec.id, x.id, dd))} />)}
              {!grp.items.length && <p style={{ fontSize: FZ.sm, color: T.ink500, padding: "10px 0" }}>Aucun point dans cette famille</p>}
            </div>
            <button type="button" style={link({ marginTop: 10 })} onClick={() => { const out = addItem(draft, sec.id, grp.key, sec.kind === "doc" ? "Famille · Nouveau document" : "Nouveau point"); setDraft(out.m); setOpen(out.id); }}>+ Ajouter un point</button>
          </div>}
        </article>
      </div>
      {ask && <div style={{ borderTop: "1px solid " + T.line, padding: "14px 20px", display: "grid", gap: 10, background: T.surface }}>
        <b style={{ fontWeight: 600 }}>À qui appliquer ce changement ? <span style={{ fontWeight: 400, color: T.ink500 }}>{diffWords(d)}</span></b>
        <Segmented label="À qui appliquer" size="md" value={scope} onChange={setScope} options={[["all", "Toutes les gammes"], ["gammes", "Ces gammes"], ...(frozen ? [] : [["pj", "Seulement " + r.pj]])]} />
        {scope === "gammes" && <ChipGroup multi label="Gammes" value={gs} onChange={setGs} options={gammes.map(g => [g, g])} />}
        <span style={{ fontSize: FZ.xs, color: T.ink500 }}>{scope === "gammes" ? "Une gamme de base (180LT) couvre aussi ses versions (180LTV2, 180LTV3) qui n'ont pas leur propre réglage" : scope === "pj" ? "Seule la RAI de " + r.pj + " change ; les autres gardent leur modèle" : "Toutes les RAI non signées suivent ce modèle"}{frozen ? " · la RAI de " + r.pj + " est signée : elle garde son modèle" : ""} · les RAI déjà signées ne changent jamais</span>
        <label style={{ display: "grid", gap: 4, fontSize: FZ.xs, color: T.ink500, maxWidth: 560 }}>Note de version (facultatif)<input value={note} onChange={e => setNote(e.target.value)} placeholder={diffWords(d)} style={inp()} /></label>
        <div style={{ display: "flex", gap: 10 }}><button type="button" ref={saveRef} style={btn("pri")} disabled={busy} onClick={save}>{busy ? "Enregistrement…" : "Enregistrer la RAI"}</button><button type="button" style={btn("ghost")} onClick={() => setAsk(false)}>Annuler</button></div>
      </div>}
      <footer style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 20px", borderTop: "1px solid " + T.line, fontSize: FZ.sm, color: T.ink500, flexWrap: "wrap" }}>
        <span role="status">{dirty ? "Modifié · " + diffWords(d) : "Aucune modification"}</span><span style={{ flex: 1 }} />
        {R && R.model && !R.model.frozen && !dirty && <button type="button" style={link()} onClick={async () => { if (await askConfirm({ title: "Revenir au modèle commun ?", message: r.pj + " suivra de nouveau le modèle de sa gamme. Les réponses sont gardées.", confirmLabel: "Revenir au modèle commun" })) { put(noModel(R)); onClose(); } }}>Revenir au modèle commun</button>}
        <button type="button" style={btn("ghost")} disabled={!dirty || busy} title={dirty ? undefined : "Aucune modification"} onClick={() => { setDraft(JSON.parse(JSON.stringify(base))); setOpen(null); }}>Annuler les modifications</button>
        {!ask && <button type="button" style={btn("pri")} disabled={!dirty} title={dirty ? undefined : "Aucune modification à enregistrer"} onClick={() => setAsk(true)}>Enregistrer…</button>}
      </footer>
    </div>
  </div>;
}
