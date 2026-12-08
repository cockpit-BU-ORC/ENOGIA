// v678 (maquette v678f-lancement-tuiles.html validée : « Oui, go ») : la fiche de lancement de fab en tuiles. Tout d'un coup : cinq grandes
// catégories (Électricité, Mécanique, Extra, Logistique, Caisses atelier), chacune avec son anneau qui se remplit au fil des « Valider » et
// sa coche quand elle est complète ; un clic ouvre ses lignes dessous, rangées par famille. Une ligne = ce qui sera installé (configuration
// machine), sa source, l'état de la pièce ; « Valider » trace sa coche. Toutes les lignes se retirent (la configuration ne change pas) ;
// on en ajoute (composant ou élément du projet). Caisses atelier = état des lieux lu dans Production ORC (launchCaisse.js).
// Calculs : src/launchTiles.js (testé) ; données : planning/machines.launch[PJ] (checks, lines, off, go).
import React, { useEffect, useMemo, useRef, useState } from "react";
import { T, btn } from "../theme";
import { FAMILY_COLOR } from "../passport";
import { notify, NavIcon } from "./SharedUI";
import { stampOn, checkOn } from "../validateFx";
import { AF } from "../autoFocusOk";
import { LT_GROUPS, LT_IDEAS, baseLines, launchLines, tileStats, famsOf, partText } from "../launchTiles";
import { caisseReport, caisseSentence } from "../launchCaisse";
import { useLaunchCaisse } from "../useLaunchCaisse";
import { MachineCodeBox } from "./MachineCodeBox"; // v768

const fd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) + "/" + String(iso).slice(0, 4) : "");
const calm = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const R27 = 2 * Math.PI * 27;
// couleur d'une grande catégorie : celle de sa famille principale (palette des catégories) ou un jeton du thème
const gColor = id => ({ elec: FAMILY_COLOR.elec, meca: FAMILY_COLOR.hyd, extra: T.amber600, log: T.info600, caisse: FAMILY_COLOR.lub })[id] || T.ink500;
const SPARK = () => [T.amber500, T.emerald600, T.info500, T.red500];

// chiffre qui se compte (300 ms), immobile si « réduire les animations »
function useCount(to) {
  const [v, setV] = useState(to), cur = useRef(to);
  useEffect(() => { const from = cur.current; cur.current = to; if (from === to || calm()) { setV(to); return undefined; }
    let raf, t0; const f = n => { if (t0 == null) t0 = n; const p = Math.min(1, (n - t0) / 300), e = 1 - Math.pow(1 - p, 3); setV(Math.round(from + (to - from) * e)); if (p < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf); }, [to]);
  return v;
}
// bouton « Valider » : case dont la coche se trace
function VBtn({ on, blk, label, onClick }) {
  return <button type="button" className="lt-vbtn" aria-pressed={on} aria-disabled={blk ? true : undefined} title={blk ? "Ne peut pas être validée : " + blk : undefined} onClick={onClick}>
    <svg viewBox="0 0 18 18" aria-hidden="true"><rect className="bx" x="1.5" y="1.5" width="15" height="15" rx="4" /><path className="ck" d="M5 9.3l2.7 2.7L13 6.4" /></svg>{label}</button>;
}
function Ring({ p, pb, ready }) {
  return <svg className="lt-ring" viewBox="0 0 64 64" aria-hidden="true"><circle className="bg" cx="32" cy="32" r="27" />
    <circle className="bd" cx="32" cy="32" r="27" strokeDasharray={R27} strokeDashoffset={ready ? R27 * (1 - pb) : R27} transform={"rotate(" + p * 360 + " 32 32)"} />
    <circle className="fg" cx="32" cy="32" r="27" strokeDasharray={R27} strokeDashoffset={ready ? R27 * (1 - p) : R27} /></svg>;
}
function Tile({ g, s, on, i, burst, ready, onClick, R }) {
  const c = gColor(g.id), cx = g.id === "caisse", p = cx ? (s.ok ? 1 : s.fill) : s.n ? s.ok / s.n : 0, pb = cx ? 0 : s.n ? s.bad / s.n : 0, done = s.n > 0 && s.ok === s.n, todo = s.n - s.ok - s.bad - s.chg;
  return <button type="button" className={"lt-tile" + (done ? " done" : "") + (burst ? " burst" : "")} aria-pressed={on} onClick={onClick} style={{ "--c": c, "--p": ready ? p : 0, "--i": i }}
    aria-label={g.l + " : " + (cx ? (s.none ? "état des lieux non lu" : "état des lieux" + (s.ok ? ", vu" : "")) : s.ok + " sur " + s.n + " validées") + (s.bad ? ", " + s.bad + " bloque" : "")}>
    <span className="lt-badge" aria-hidden="true" />
    {SPARK().concat(SPARK()).map((col, k) => <span key={k} className="lt-spark" aria-hidden="true" style={{ background: col, "--x": Math.round(Math.cos(k / 8 * 6.28) * 34) + "px", "--y": Math.round(Math.sin(k / 8 * 6.28) * 34) + "px" }} />)}
    <span className="lt-top"><span className="lt-ico" aria-hidden="true"><NavIcon name={g.icon} size={22} /></span><span className="lt-h">{g.l}</span></span>
    <span className="lt-fams">{cx && <span>lu dans Production ORC</span>}{!cx && (s.fams || []).map(f => <span key={f.id}><i style={{ background: f.c || c }} />{f.l}</span>)}</span>
    <span className="lt-ringw"><Ring p={p} pb={pb} ready={ready} /><span className="lt-rnum">{cx ? <><b>{s.none ? "—" : Math.round(s.fill * 100) + " %"}</b><span>des lignes en caisse</span></> : <><b>{s.ok} / {s.n}</b><span>validées</span></>}</span></span>
    <span className="lt-pills">{cx ? <>{R && R.late && <span className="lt-pill bad">appro trop tard</span>}{R && R.state === "ok" && <span className={"lt-pill " + (R.miss.length ? "warn" : "ok")}>{R.miss.length ? R.miss.length + " manque" + (R.miss.length > 1 ? "nt" : "") : "rien ne manque"}</span>}{s.chg ? <span className="lt-pill warn">à revoir</span> : s.ok ? <span className="lt-pill ok">vu</span> : null}</>
      : <>{s.bad > 0 && <span className="lt-pill bad">{s.bad} bloque{s.bad > 1 ? "nt" : ""}</span>}{s.chg > 0 && <span className="lt-pill warn">{s.chg} à revalider</span>}{todo > 0 && <span className="lt-pill n">{todo} à valider</span>}{done && <span className="lt-pill ok">tout est validé</span>}{!s.n && <span className="lt-pill n">aucune ligne</span>}</>}</span>
  </button>;
}
function Line({ x, onOk, onDel }) {
  const pt = partText(x.part, x.need);
  return <li className={"lt-ln" + (x.ok ? " isok" : "") + (x.fresh ? " fresh" : "")}>
    <span className="lt-l">{x.l}{x.manual && <small>ajoutée{x.by ? " par " + x.by : ""}{x.at ? " le " + fd(x.at) : ""}</small>}</span>
    <span className="lt-v">{x.v ? <b>{x.v}</b> : <span className="bad">{x.blk || "à définir"}</span>}<small>{[x.src, pt, x.note].filter(Boolean).join(" · ")}</small>
      {x.blk && x.v ? <small className="bad">{x.blk}</small> : x.changed ? <small className="chg">changée depuis la validation (était « {String(x.check.v)} »)</small> : null}</span>
    <span className="lt-val">{x.ok && <span className="lt-vby">{[x.check.by, fd(x.check.at)].filter(Boolean).join(" · ")}</span>}
      <VBtn on={x.ok} blk={x.blk} label={x.ok ? "Validé" : x.changed ? "Revalider" : "Valider"} onClick={e => onOk(x, e.currentTarget)} />
      <button type="button" className="lt-ib" aria-label={"Retirer la ligne " + x.l} title="Retirer la ligne de la fiche" onClick={() => onDel(x)}><NavIcon name="close" size={14} /></button></span></li>;
}
function AddForm({ gid, fams, onAdd, onCancel }) {
  const [f, setF] = useState(fams[0] ? fams[0].id : ""), [l, setL] = useState(""), [v, setV] = useState(""), [n, setN] = useState(""), proj = gid === "log" || gid === "extra";
  const go = () => { if (!l.trim()) return; onAdd({ f, l: l.trim(), v: v.trim(), note: n.trim() }); };
  return <div className="lt-form" role="group" aria-label="Ajouter une ligne" onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); go(); } else if (e.key === "Escape") { e.stopPropagation(); onCancel(); } }}>
    <div className="lt-chips"><span className="lt-muted">Rangée dans</span>{fams.map(x => <button key={x.id} type="button" className="lt-chip" aria-pressed={f === x.id} onClick={() => setF(x.id)}>{x.l}</button>)}
      <span className="lt-muted" style={{ marginLeft: 8 }}>Idées</span>{(LT_IDEAS[gid] || []).map(s => <button key={s} type="button" className="lt-chip" onClick={() => setL(s)}>{s}</button>)}</div>
    <div className="lt-frow"><label>{proj ? "Élément" : "Composant"}<input className="lfb-in" value={l} autoFocus={AF} onChange={e => setL(e.target.value)} placeholder={gid === "log" ? "ex. emballage maritime" : gid === "extra" ? "ex. skid de pompage" : "ex. bride d'épreuve"} /></label>
      <label>Précision<input className="lfb-in" value={v} onChange={e => setV(e.target.value)} placeholder={gid === "log" ? "ex. caisse bois, fumigée" : "ex. DN50 PN40 · × 1"} /></label>
      <label>Note (facultatif)<input className="lfb-in" value={n} onChange={e => setN(e.target.value)} placeholder="ex. à prendre en caisse" /></label>
      <span className="lt-fbtn"><button type="button" style={btn("pri", "sm")} onClick={go} title={l.trim() ? undefined : "Écrivez d'abord le nom de la ligne"}>Ajouter</button><button type="button" style={btn("sec", "sm")} onClick={onCancel}>Annuler</button></span></div>
  </div>;
}
function CaisseDetail({ R, res, chk, onSeen, onOpen }) {
  if (!res) return <p className="lt-muted">Lecture des caisses dans Production ORC…</p>;
  if (res.error) return <p className="lt-muted">{res.error === "access" ? "Les caisses se lisent avec l'accès à Production ORC (propriétaire ou « Accès à la page » de Production ORC)" : "Les caisses n'ont pas pu être lues dans Production ORC"}</p>;
  if (!R || R.state !== "ok") return <p className="lt-muted">{R && R.state === "nobom" ? "Nomenclatures « Caisse atelier » absentes dans Production ORC" : R && R.state === "removed" ? "La caisse de ce PJ a été retirée dans Production ORC › Caisses" : "Ce PJ n'a pas encore de caisse dans Production ORC (arrivée du skid hors des 12 prochaines semaines, ou gamme sans nomenclature)"}</p>;
  const seen = chk && !R.late && chk.v === R.sig, again = chk && chk.v !== R.sig && !R.late;
  return <div className="lt-cx">
    <div className="lt-crates">{R.byType.map(b => <div key={b.type} className={"lt-crate" + (b.f < b.n ? " part" : "")}><b>{b.type}</b><span className="lt-m"><i style={{ width: (b.n ? b.f / b.n * 100 : 0) + "%" }} /></span>
      <span className="lt-muted num">{b.f} / {b.n} ligne{b.n > 1 ? "s" : ""} en caisse</span></div>)}</div>
    <div>
      <p className="lt-cxsum" style={{ color: R.late ? T.red600 : undefined }}>{caisseSentence(R)}</p>
      <p className="lt-muted" style={{ margin: "0 0 8px" }}>Caisse prête pour le {fd(R.due)} (J-14 de l'arrivée du skid) · {R.filled} / {R.total} lignes en caisse{R.notIn ? " · " + R.notIn + " au stock, pas encore en caisse" : ""}</p>
      {R.miss.length > 0 ? <table className="lt-miss"><thead><tr><th>Sous-ensemble</th><th>Ce qui manque</th><th>Qté</th><th>Où en est-on</th></tr></thead>
        <tbody>{R.miss.map((m, i) => <tr key={i}><td>{m.type}</td><td>{m.des}</td><td className="num">{m.q ? "× " + m.q : "—"}</td><td className={"s-" + m.k}>{m.how}</td></tr>)}</tbody></table>
        : <p className="lt-muted">Rien ne manque au stock pour cette caisse</p>}
      <div className="lt-cxact"><VBtn on={!!seen} blk={R.late ? "un appro long arrive après la date de la caisse" : ""} label={seen ? "Vu" : again ? "Revoir l'état des lieux" : "État des lieux vu"} onClick={e => onSeen(e.currentTarget, seen)} />
        {seen && <span className="lt-vby">{[chk.by, fd(chk.at)].filter(Boolean).join(" · ")}</span>}
        {again && <span className="lt-muted" style={{ color: T.amber600 }}>la caisse a changé depuis le dernier état des lieux</span>}
        {onOpen && <button type="button" style={btn("sec", "sm")} onClick={onOpen}>Ouvrir dans Production ORC ↗</button>}</div>
    </div></div>;
}

export function LaunchTiles({ L, saveL, canL, ro, authorName, r, mVals, supOn, scopes, elements, appros, rows, onOrc, mcode }) {
  const [sel, setSel] = useState("elec"), [adding, setAdding] = useState(null), [ready, setReady] = useState(false), [burst, setBurst] = useState({}), [fresh, setFresh] = useState(null);
  const res = useLaunchCaisse(true);
  const R = useMemo(() => { if (!res || res.error) return null; try { return caisseReport({ orc: res.orc, rows: rows || [r], pj: r.pj, appros: res.appros || appros, today: new Date().toLocaleDateString("sv-SE") }); } catch (e) { console.warn("Caisses : état des lieux ignoré", e); return null; } }, [res, rows, r, appros]);
  const base = useMemo(() => baseLines({ mVals, L, r, supOn, scopes, elements }), [mVals, L, r, supOn, scopes, elements]);
  const lines = useMemo(() => launchLines(base, L).map(x => (x.key && x.key === fresh ? { ...x, fresh: true } : x)), [base, L, fresh]);
  const chkCx = ((L && L.checks) || {}).cx || null;
  const cxState = R && R.state === "ok" ? { seen: !!chkCx && chkCx.v === R.sig && !R.late, late: R.late, changed: !!chkCx && chkCx.v !== R.sig && !R.late, fill: R.fill, miss: R.miss.length } : null;
  const S = tileStats(lines, cxState), count = useCount(S.ok), go = L && L.go;
  LT_GROUPS.forEach(g => { if (g.id !== "caisse") S.by[g.id].fams = famsOf(g.id, lines); });
  // les anneaux partent de zéro au premier affichage ; étincelles quand une tuile vient de se compléter (jamais au premier affichage)
  useEffect(() => { const a = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true))); return () => cancelAnimationFrame(a); }, []);
  const doneKey = LT_GROUPS.map(g => (S.by[g.id].n > 0 && S.by[g.id].ok === S.by[g.id].n ? 1 : 0)).join(""), prevDone = useRef(null);
  useEffect(() => { const P = prevDone.current; prevDone.current = doneKey; if (P == null || calm()) return undefined; const on = {}; LT_GROUPS.forEach((g, i) => { if (P[i] === "0" && doneKey[i] === "1") on[g.id] = true; });
    if (!Object.keys(on).length) return undefined; setBurst(on); const t = setTimeout(() => setBurst({}), 700); return () => clearTimeout(t); }, [doneKey]);
  const by = authorName || "", now = () => new Date().toISOString();
  const guard = f => (...a) => (canL ? f(...a) : ro());
  const onOk = guard((x, el) => { if (x.blk) { notify("Ne peut pas être validée : " + x.blk, "warn"); return; }
    if (x.ok) { const prev = x.check; saveL("checks." + x.id, null); notify("Validation retirée : " + x.l, "info", { label: "Annuler", onClick: () => saveL("checks." + x.id, prev) }); return; }
    checkOn(el); saveL("checks." + x.id, { v: x.v, by, at: now() }); });
  const onDel = guard(x => { if (x.manual) { const prev = (L.lines || {})[x.key]; saveL("lines." + x.key, null); notify("Ligne « " + x.l + " » retirée", "ok", { label: "Annuler", onClick: () => saveL("lines." + x.key, prev) }); return; }
    saveL("off." + x.id, true); notify("Ligne « " + x.l + " » retirée de la fiche (la configuration machine ne change pas)", "ok", { label: "Annuler", onClick: () => saveL("off." + x.id, null) }); });
  const onAdd = guard(o => { const k = uid(); saveL("lines." + k, { ...o, by, at: now() }); setAdding(null); setFresh(k); notify("Ligne « " + o.l + " » ajoutée", "ok"); });
  const allOk = guard(gid => { const todo = lines.filter(x => x.g === gid && !x.ok && !x.blk); if (!todo.length) return;
    saveL(null, null, cur => { const n = JSON.parse(JSON.stringify(cur || {})); n.checks = n.checks || {}; todo.forEach(x => { n.checks[x.id] = { v: x.v, by, at: now() }; }); n.at = now(); n.by = by; return n; }, true);
    notify(todo.length + " ligne" + (todo.length > 1 ? "s" : "") + " validée" + (todo.length > 1 ? "s" : ""), "ok", { label: "Annuler", onClick: () => saveL(null, null, cur => { const n = JSON.parse(JSON.stringify(cur || {})); todo.forEach(x => { if (n.checks) delete n.checks[x.id]; }); return n; }, true) }); });
  const onSeen = guard((el, seen) => { if (R && R.late) { notify("Un appro long arrive après la date de la caisse : voyez Achats / Appro", "warn"); return; }
    if (seen) { saveL("checks.cx", null); return; } checkOn(el); saveL("checks.cx", { v: R.sig, by, at: now() }); });
  const launch = guard(el => { if (!S.done) { notify("Il reste " + (S.tot - S.ok) + " ligne" + (S.tot - S.ok > 1 ? "s" : "") + " à valider avant de lancer", "warn"); return; }
    saveL("go", { by, at: now() }); stampOn(el.closest(".lt-head"), "LANCÉE"); notify("Machine lancée en production", "ok", { label: "Annuler", onClick: () => saveL("go", null) }); });
  const g = LT_GROUPS.find(x => x.id === sel), G = lines.filter(x => x.g === sel), s = S.by[sel], fams = sel === "caisse" ? [] : famsOf(sel, lines);
  const todoN = S.tot - S.ok - S.bad;

  return <div className="lt">
    <div className="lt-head">
      <div><span className="lt-big"><span className="num">{count}</span><small> / {S.tot} validées</small></span>
        <div className="lt-hsub">{S.bad > 0 && <b style={{ color: T.red600 }}>{S.bad} bloque{S.bad > 1 ? "nt" : ""} · </b>}{todoN > 0 ? <><b>{todoN}</b> à valider</> : "plus rien à valider"}{S.chg > 0 && <>, dont <b style={{ color: T.amber600 }}>{S.chg} à revalider</b></>}</div></div>
      <div className="lt-act">{go ? <span className="lt-launched">Lancée en production{go.by ? " par " + go.by : ""} le {fd(go.at)}</span>
        : <button type="button" className="lt-go" aria-disabled={!S.done || undefined} title={S.done ? undefined : "S'ouvre quand toutes les lignes et l'état des lieux des caisses sont validés"} onClick={e => launch(e.currentTarget)}>Lancer en production</button>}
        <small>{go ? "" : S.done ? "tout est validé" : "s'ouvre quand les 5 tuiles sont cochées"}</small></div>
    </div>
    {mcode && <div className="lt-code"><span className="lt-muted">Code machine</span><MachineCodeBox mc={mcode} canEdit={canL} who={authorName} onSave={v => saveL("code", v)} onPick={(id, v) => saveL("design." + id, v || null)} /></div>}
    <div className="lt-tiles">{LT_GROUPS.map((x, i) => <Tile key={x.id} g={x} s={S.by[x.id]} on={sel === x.id} i={i} burst={!!burst[x.id]} ready={ready} R={x.id === "caisse" ? R : null} onClick={() => { setSel(x.id); setAdding(null); }} />)}</div>
    <div className="lt-detail" key={sel}>
      <div className="lt-dhead"><span className="lt-ico sm" aria-hidden="true" style={{ "--c": gColor(sel) }}><NavIcon name={g.icon} size={18} /></span><h3>{sel === "caisse" ? "Caisses atelier · état des lieux" : g.l}</h3>
        <span className="lt-muted num">{sel === "caisse" ? "lu dans Production ORC › Caisses" : s.ok + " / " + s.n + " validées"}</span><span style={{ flex: 1 }} />
        {sel !== "caisse" && G.some(x => !x.ok && !x.blk) && <button type="button" style={btn("sec", "sm")} onClick={() => allOk(sel)}>Tout valider</button>}</div>
      {sel === "caisse" ? <CaisseDetail R={R} res={res} chk={chkCx} onSeen={onSeen} onOpen={onOrc} />
        : <>{fams.map(f => { const F = G.filter(x => x.f === f.id); return <div key={f.id} className="lt-sub"><div className="lt-subh"><i style={{ background: f.c || gColor(sel) }} />{f.l}<span className="lt-muted num">{F.filter(x => x.ok).length} / {F.length}</span></div>
            <ul className="lt-lines">{F.length ? F.map(x => <Line key={x.id} x={x} onOk={onOk} onDel={onDel} />) : <li className="lt-muted" style={{ padding: "6px 10px" }}>Aucune ligne</li>}</ul></div>; })}
          {adding === sel ? <AddForm gid={sel} fams={fams.length ? fams : [{ id: "comp", l: "Composants" }]} onAdd={onAdd} onCancel={() => setAdding(null)} />
            : <button type="button" className="lt-addrow" onClick={() => (canL ? setAdding(sel) : ro())}>＋ Ajouter une ligne : {sel === "log" ? "emballage, conteneur, grue…" : sel === "extra" ? "un élément en plus de la machine" : "un composant"}</button>}</>}
    </div>
  </div>;
}
