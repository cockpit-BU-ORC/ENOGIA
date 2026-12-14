// v577 — Production ORC, lot 3a : écran Stock porté de l'app « Checklist Montage » (scStock : indicateurs, familles, recherche, vues Liste /
// À commander / Kanban, bac avec pavé numérique, fiche article, étiquettes QR, scan d'un bac). Logique : ./stockModel et ./terrainModel.
// Fichier du kit : React, thème, NavIcon et ./ seulement ; QR, caméra, impression et presse-papiers arrivent par `ui`.
import React, { useMemo, useState } from "react";
import { T, FZF } from "../theme";
import { NavIcon } from "../components/SharedUI";
import * as K from "./stockModel";
import { stockStatus } from "./terrainModel";
import { useColF, FBtn, FBar } from "./colFilter"; // v594
import { OrcMore } from "./OrcMore"; // v850

const card = () => ({ background: T.card, borderRadius: 12, border: "1px solid " + T.line, padding: "14px 16px" });
const btn = (kind = "sec") => ({ border: kind === "pri" ? "none" : "1px solid " + T.line, background: kind === "pri" ? T.navy900 : "transparent", color: kind === "pri" ? T.onFill : T.ink900,
  borderRadius: 12, minHeight: 40, padding: "0 14px", fontFamily: T.font, fontSize: FZF.sm, fontWeight: 500, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 });
const inp = () => ({ border: "1px solid " + T.fieldLine, borderRadius: 10, background: T.card, color: T.ink900, fontFamily: T.font, fontSize: FZF.sm, minHeight: 40, padding: "0 10px", boxSizing: "border-box", width: "100%" });
const lab = { display: "flex", flexDirection: "column", gap: 4, fontSize: 12, fontWeight: 500, get color() { return T.ink700; } }; // v624 : accesseurs (clair / sombre)
const muted = { fontSize: 12, get color() { return T.ink500; } }; // v624 : accesseurs (clair / sombre)
const th = { textAlign: "left", fontSize: 12, fontWeight: 600, get color() { return T.ink500; }, padding: "6px 8px", get borderBottom() { return "1px solid " + T.line; }, whiteSpace: "nowrap" }; // v624 : accesseurs (clair / sombre)
// v850 (lot 9 téléphone) : au téléphone, un article = une carte (toucher = le bac ; étiquette et modification dans ⋯)
const PhCell = ({ l, children, right }) => <span style={{ minWidth: 0, textAlign: right ? "right" : "left" }}><span style={{ display: "block", fontSize: 12, color: T.ink500 }}>{l}</span>{children}</span>;
function StockCard({ a, onBin, onLabel, onEdit }) { const s = stockStatus(a), al = K.needsOrder(a);
  return <li style={{ ...card(), padding: "10px 12px", display: "flex", flexDirection: "column", gap: 6 }}>
    <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}><button type="button" onClick={onBin} aria-label={"Ouvrir le bac : " + a.designation} style={{ all: "unset", position: "relative", flex: 1, minWidth: 0, cursor: "pointer", minHeight: 44 }}>
      <b style={{ display: "block", fontSize: 15, fontWeight: 600, color: T.ink900 }}>{a.designation}</b>
      <span style={{ display: "block", fontSize: 13, color: T.ink700 }}>{[a.ref, a.emplacement, K.catOf(a)].filter(Boolean).join(" · ")}</span></button>
      <OrcMore label={"Autres actions : " + a.designation} items={[{ label: "Étiquette QR", icon: "printer", onClick: onLabel }, { label: "Modifier l'article", icon: "edit", onClick: onEdit }]} /></div>
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, fontSize: 14, fontVariantNumeric: "tabular-nums" }}>
      <PhCell l="État"><span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Dot s={s} />{K.ST_LBL[s]}</span></PhCell>
      <PhCell l="Stock" right><b>{a.qty == null ? "?" : a.qty}</b> <span style={{ color: T.ink500 }}>/ {a.seuil || 0}{a.seuilMax ? "–" + a.seuilMax : ""}</span></PhCell>
      <PhCell l="À commander" right>{al ? <b>{K.toOrder(a)}</b> : "—"}</PhCell></div>
    {(a.fournisseur || a.manque) && <div style={{ fontSize: 13, color: T.ink700 }}>{a.fournisseur || ""}{a.refFournisseur ? " · réf. " + a.refFournisseur : ""}{a.manque && <b style={{ color: T.red600, fontWeight: 600 }}>{a.fournisseur ? " · " : ""}manque signalé</b>}</div>}
  </li>; }
const td = { padding: "8px", get borderBottom() { return "1px solid " + T.line; }, fontVariantNumeric: "tabular-nums" }; // v624 : accesseurs (clair / sombre)
const DOT = () => ({ rupture: T.red600, a_commander: T.amber500, commande: T.info600, ok: T.emerald600, inv: T.ink500 });
const Dot = ({ s }) => <span title={K.ST_LBL[s]} aria-label={K.ST_LBL[s]} style={{ display: "inline-block", width: 10, height: 10, borderRadius: 99, background: DOT()[s], flexShrink: 0 }} />;
function Dialog({ title, onClose, children, wide }) {
  return <div role="dialog" aria-modal="true" aria-label={title} style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(0,0,0,.35)", display: "grid", placeItems: "center", padding: 16 }}>
    <div style={{ ...card(), borderRadius: 20, border: "none", boxShadow: T.shadowCard, width: wide ? "min(640px,100%)" : "min(460px,100%)", maxHeight: "92dvh", overflow: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}><b style={{ flex: 1, fontSize: FZF.md }}>{title}</b><button type="button" onClick={onClose} aria-label="Fermer" style={{ ...btn(), minHeight: 36, padding: "0 10px" }}><NavIcon name="close" size={14} /></button></div>
      {children}</div></div>;
}

export function StockTab({ terrain, orcApi, ui, ref0, machines, bin, setBin }) {
  const list = terrain.stockList, [q, setQ] = useState(""), [cat, setCat] = useState(""), [stat, setStat] = useState(""), [view, setView] = useState("list"), [sort, setSort] = useState({ k: "stat", dir: 1 }), [limit, setLimit] = useState(120);
  const [edit, setEdit] = useState(null);
  const cnt = useMemo(() => K.stockCounts(list), [list]), cats = K.STOCK_CATS.filter(c => list.some(a => K.catOf(a) === c));
  const L = useMemo(() => K.stockSorted(K.stockFiltered(list, { q, cat, stat }), sort), [list, q, cat, stat, sort]);
  const fc = useColF(L, { empl: a => a.emplacement, four: a => a.fournisseur }); // v594 : filtres de colonne
  const put = a => orcApi.put("stock", a.id, a);
  const labels = arts => ui.printBinLabels(K.labelOrder(arts).map(a => ({ title: a.designation, ref: a.ref, empl: a.emplacement || "", url: ui.link({ stk: a.id }) })));
  const scan = async () => { const t = await ui.scanQR(); if (!t) return; const m = String(t).match(/[?&]stk=([^&]+)/); if (m) setBin({ id: decodeURIComponent(m[1]) }); else ui.notify("Ce QR code n'est pas une étiquette de bac", "warn"); };
  const sortTh = (k, l, right) => <th style={{ ...th, textAlign: right ? "right" : "left" }} aria-sort={sort.k === k ? (sort.dir > 0 ? "ascending" : "descending") : "none"}>
    <button type="button" onClick={() => setSort(s => s.k === k ? { k, dir: -s.dir } : { k, dir: 1 })} style={{ all: "unset", position: "relative", cursor: "pointer" }}>{l}{sort.k === k ? (sort.dir > 0 ? " ▲" : " ▼") : ""}</button>{(k === "empl" || k === "four") && <> <FBtn label={l} col={k} fc={fc} bare /></>}</th>;
  const og = view === "order" ? K.orderGroups(list, { q, cat }) : null, phone = ui && ui.isPhone ? ui.isPhone() : false; // v850
  return (<div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <span style={{ flex: 1, minWidth: 200, ...muted }}>{list.length} article{list.length > 1 ? "s" : ""} · relié aux manques pièces et aux andons</span>
      <button type="button" onClick={() => setEdit({ a: null })} style={btn()}><NavIcon name="plus" size={15} />Article</button>
      <button type="button" onClick={() => labels(K.stockFiltered(list, { q, cat, stat }))} disabled={!L.length} title={L.length ? "Étiquettes des articles affichés" : "Aucun article affiché"} style={btn()}><NavIcon name="printer" size={15} />Étiquettes</button>
      <button type="button" onClick={scan} style={btn("pri")}><NavIcon name="search" size={15} />Scanner un bac</button>
    </div>
    <div role="group" aria-label="Filtrer par état" style={{ display: "flex", gap: 18, flexWrap: "wrap", borderBottom: "1px solid " + T.line }}>
      {[["", "Tous", list.length], ["rupture", "Rupture", cnt.rupture || 0], ["a_commander", "À commander", cnt.a_commander || 0], ["commande", "Commandé", cnt.commande || 0], ["ok", "En stock", cnt.ok || 0], ["inv", "À inventorier", cnt.inv || 0]].map(([k, l, n]) =>
        <button key={k || "all"} type="button" aria-pressed={stat === k} onClick={() => { setStat(s => s === k ? "" : k); setLimit(120); }} style={{ border: "none", background: "transparent", cursor: "pointer", padding: "6px 0", minHeight: 36, marginBottom: -1, fontFamily: T.font, fontSize: FZF.sm, fontWeight: stat === k ? 600 : 500, color: stat === k ? T.ink900 : T.ink500, borderBottom: "2px solid " + (stat === k ? T.ink900 : "transparent"), display: "inline-flex", alignItems: "center", gap: 6 }}>
          {k && <Dot s={k} />}{l}<span style={{ fontWeight: 400, color: (k === "rupture" || k === "a_commander") && n ? T.amber600 : T.ink500, fontVariantNumeric: "tabular-nums" }}>{n}</span></button>)}</div>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <input type="search" aria-label="Rechercher un article" value={q} onChange={e => { setQ(e.target.value); setLimit(120); }} placeholder="Référence, désignation, emplacement, fournisseur…" style={{ ...inp(), flex: "1 1 260px", width: "auto" }} />
      {cats.length > 0 && <select aria-label="Famille" value={cat} onChange={e => { setCat(e.target.value); setLimit(120); }} style={{ ...inp(), width: "auto" }}><option value="">Toutes familles</option>{cats.map(c => <option key={c} value={c}>{c} ({list.filter(a => K.catOf(a) === c).length})</option>)}</select>}
      <div role="tablist" aria-label="Vue du stock" style={{ display: "inline-flex", gap: 2, background: T.surface, borderRadius: 10, padding: 2 }}>{[["list", "Liste"], ["order", "À commander"], ["kanban", "Kanban"]].map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={view === k} onClick={() => { setView(k); setLimit(120); }} style={{ border: "none", borderRadius: 8, minHeight: 34, padding: "0 12px", cursor: "pointer", fontFamily: T.font, fontSize: FZF.sm, fontWeight: view === k ? 600 : 500, color: view === k ? T.ink900 : T.ink500, background: view === k ? T.card : "transparent", boxShadow: view === k ? "0 0 0 1px " + T.line : "none" }}>{l}</button>)}</div>
    </div>
    {!list.length ? <div style={{ ...card(), display: "flex", flexDirection: "column", gap: 10, alignItems: "flex-start" }}><span style={muted}>Aucun article. Créez vos articles un par un, ou partez de la liste de base tirée des checklists</span>
      {ref0 && Array.isArray(ref0.STOCK_SEED) && <button type="button" onClick={async () => { for (const a of K.seedArticles(ref0.STOCK_SEED)) await put(a); ui.notify("Articles de base créés", "ok"); }} style={btn("pri")}>Créer les articles de base</button>}</div>
    : view === "list" ? <div style={card()}>
      <div style={{ ...muted, marginBottom: 8 }}>{L.length} article{L.length > 1 ? "s" : ""}{q || cat || stat ? " (filtrés)" : ""} · touchez une ligne pour faire une sortie, une entrée ou un inventaire</div>
      <FBar fc={fc} labels={{ empl: "Empl.", four: "Fournisseur" }} />
      {phone ? <ul aria-label="Articles" style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 8 }}>{fc.rows.slice(0, limit).map(a => <StockCard key={a.id} a={a} onBin={() => setBin({ id: a.id })} onLabel={() => labels([a])} onEdit={() => setEdit({ a })} />)}</ul>
      : <div style={{ overflowX: "auto", minWidth: 0 }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: FZF.sm }}><thead><tr>{sortTh("stat", "État")}{sortTh("ref", "Réf. ENOGIA")}{sortTh("des", "Désignation")}{sortTh("empl", "Empl.")}{sortTh("qty", "Qté", true)}<th style={{ ...th, textAlign: "right" }}>Min / Max</th><th style={{ ...th, textAlign: "right" }}>À commander</th>{sortTh("four", "Fournisseur")}<th style={th}><span className="enogia-sr">Actions</span></th></tr></thead>
        <tbody>{fc.rows.slice(0, limit).map(a => { const s = stockStatus(a), al = K.needsOrder(a);
          return <tr key={a.id} className="e-act-scope"><td style={td}><Dot s={s} /></td><td style={{ ...td, fontFamily: T.fontMono }}><button type="button" onClick={() => setBin({ id: a.id })} style={{ all: "unset", position: "relative", cursor: "pointer", textDecoration: "underline" }} aria-label={"Ouvrir le bac : " + a.designation}>{a.ref || "—"}</button></td>
            <td style={td}>{a.designation}<div style={muted}>{K.catOf(a)}{a.manque && <b style={{ color: T.red600 }}> · manque signalé</b>}{a.forceOrder ? " · bac vide" : ""}</div></td><td style={td}>{a.emplacement || "—"}</td>
            <td style={{ ...td, textAlign: "right", fontWeight: 600 }}>{a.qty == null ? "?" : a.qty}</td><td style={{ ...td, textAlign: "right" }}>{a.seuil || 0}{a.seuilMax ? " / " + a.seuilMax : ""}</td><td style={{ ...td, textAlign: "right" }}>{al && <b>{K.toOrder(a)}</b>}</td>
            <td style={td}>{a.fournisseur || ""}<div style={muted}>{a.refFournisseur || ""}</div></td>
            <td style={{ ...td, whiteSpace: "nowrap", textAlign: "right" }}><button type="button" className="e-act" onClick={() => labels([a])} aria-label={"Étiquette QR : " + a.designation} title="Étiquette QR" style={{ ...btn(), border: "none", color: T.ink700, minHeight: 32, padding: "0 6px" }}><NavIcon name="printer" size={14} /></button><button type="button" className="e-act" onClick={() => setEdit({ a })} aria-label={"Modifier : " + a.designation} title="Modifier" style={{ ...btn(), border: "none", color: T.ink700, minHeight: 32, padding: "0 6px" }}><NavIcon name="edit" size={14} /></button></td></tr>; })}</tbody></table></div>}
      {L.length > limit && <button type="button" onClick={() => setLimit(n => n + 200)} style={{ ...btn(), marginTop: 10 }}>Afficher {Math.min(200, L.length - limit)} articles de plus ({L.length - limit} restants)</button>}
    </div>
    : view === "order" ? <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <span style={muted}>{og.need.length} article{og.need.length > 1 ? "s" : ""} à commander chez {og.order.length} fournisseur{og.order.length > 1 ? "s" : ""} · quantité calculée avec seuil MAX et MOQ</span>
      {og.order.length ? og.order.map(f => <section key={f} aria-label={"Commande " + f} style={card()}>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}><b style={{ flex: 1 }}>{f}</b><span style={muted}>{og.groups[f].length} réf.</span>
          <button type="button" onClick={async () => { const ok = await ui.copy(K.orderText(list, f)); ui.notify(ok ? "Commande " + f + " copiée (" + K.orderLines(list, f).length + " lignes)" : "Copie impossible", ok ? "ok" : "warn"); }} style={btn()}>Copier la commande</button>
          <button type="button" onClick={async () => { const Lf = K.orderLines(list, f); if (!Lf.length || !(await ui.confirm({ title: "Marquer " + Lf.length + " article(s) " + f + " comme commandés ?", confirmLabel: "Marquer commandé" }))) return; for (const a of Lf) await put(K.orderedPatch(a)); ui.notify(Lf.length + " article(s) passés en « Commandé »", "ok"); }} style={btn("pri")}>Marquer commandé</button></div>
        {phone ? og.groups[f].map(a => <div key={a.id} style={{ display: "flex", alignItems: "center", gap: 10, borderTop: "1px solid " + T.line, padding: "8px 0", fontSize: 14 }}><Dot s={stockStatus(a)} />
          <span style={{ flex: 1, minWidth: 0 }}>{a.designation}<span style={{ display: "block", fontSize: 12, color: T.ink500 }}>{[a.ref, a.refFournisseur && "réf. " + a.refFournisseur, "stock " + (a.qty == null ? "?" : a.qty), a.moq && "MOQ " + a.moq].filter(Boolean).join(" · ")}</span></span>
          <b style={{ fontVariantNumeric: "tabular-nums" }}>{K.toOrder(a)}</b></div>)
        : <div style={{ overflowX: "auto", minWidth: 0 }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: FZF.sm }}><thead><tr>{["", "Réf. ENOGIA", "Désignation", "Réf. fournisseur", "Stock", "Min / Max", "MOQ", "À commander"].map((h, i) => <th key={i} style={{ ...th, textAlign: i >= 4 ? "right" : "left" }}>{h}</th>)}</tr></thead>
          <tbody>{og.groups[f].map(a => <tr key={a.id}><td style={td}><Dot s={stockStatus(a)} /></td><td style={{ ...td, fontFamily: T.fontMono }}>{a.ref}</td><td style={td}>{a.designation}</td><td style={td}>{a.refFournisseur || "—"}</td><td style={{ ...td, textAlign: "right" }}>{a.qty == null ? "?" : a.qty}</td><td style={{ ...td, textAlign: "right" }}>{a.seuil || 0}{a.seuilMax ? " / " + a.seuilMax : ""}</td><td style={{ ...td, textAlign: "right" }}>{a.moq || "—"}</td><td style={{ ...td, textAlign: "right", fontWeight: 600 }}>{K.toOrder(a)}</td></tr>)}</tbody></table></div>}
      </section>) : <div style={{ ...card(), color: T.emerald600, fontSize: FZF.sm }}>Rien à commander : tous les articles sont au-dessus de leur seuil</div>}
      {og.onOrder.length > 0 && <section aria-label="En commande" style={card()}><b>En commande · {og.onOrder.length} réf.</b>
        {og.onOrder.map(a => <div key={a.id} style={{ display: "flex", gap: 10, alignItems: "center", borderTop: "1px solid " + T.line, padding: "8px 0", flexWrap: "wrap" }}><span style={{ fontFamily: T.fontMono }}>{a.ref}</span><span style={{ flex: 1 }}>{a.designation}</span><span style={muted}>{a.fournisseur || ""}</span><span style={muted}>stock {a.qty ?? "?"}</span>
          <button type="button" onClick={() => setBin({ id: a.id, mode: "in" })} style={btn()}>Réceptionner</button></div>)}</section>}
    </div>
    : <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(230px,1fr))", gap: 10, alignItems: "start" }}>
      {K.STOCK_COLS.map(([k, t]) => { const items = K.stockFiltered(list, { q, cat }).filter(a => stockStatus(a) === k);
        return <section key={k} aria-label={t} style={{ ...card(), padding: 10, background: T.surface, boxShadow: "none" }}>
          <div style={{ display: "flex", gap: 6, alignItems: "center", fontWeight: 600, fontSize: FZF.sm, marginBottom: 8 }}><Dot s={k} />{t}<span style={{ marginLeft: "auto", ...muted }}>{items.length}</span></div>
          {items.map(a => { const cov = K.stockCover(a); return <div key={a.id} style={{ ...card(), padding: 10, marginBottom: 8, display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ display: "flex", gap: 6 }}><b style={{ flex: 1, fontSize: FZF.sm }}>{a.designation}</b><span style={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{a.qty == null ? "?" : a.qty}{a.unit ? " " + a.unit : ""}</span></div>
            <div style={muted}>{K.catOf(a)} · {a.ref}{a.emplacement ? " · " + a.emplacement : ""} · seuil {a.seuil || 0}{cov != null ? " · couvre " + cov + " machine" + (cov > 1 ? "s" : "") : ""}</div>
            {(k === "a_commander" || k === "rupture") && a.seuilMax && <div style={{ fontSize: 12 }}>À commander : <b>{K.kanbanOrder(a)}</b>{a.fournisseur ? " · " + a.fournisseur : ""}{a.refFournisseur ? " · réf. " + a.refFournisseur : ""}</div>}
            {a.manque && (a.linked || []).length > 0 && <div style={{ fontSize: 12, color: T.red600 }}>Manque signalé : {(a.linked || []).map(l => l.sn || "").join(", ")}</div>}
            {a.aReferencer && <div style={{ fontSize: 12, color: T.amber600 }}>Créé depuis un manque pièce : à compléter</div>}
            <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}><button type="button" onClick={() => setBin({ id: a.id, mode: "out" })} style={{ ...btn(), minHeight: 34, padding: "0 8px" }}>− Sortie</button><button type="button" onClick={() => setBin({ id: a.id, mode: "in" })} style={{ ...btn(), minHeight: 34, padding: "0 8px" }}>+ Entrée</button>
              {k === "inv" && <button type="button" onClick={() => setBin({ id: a.id, mode: "inv" })} style={{ ...btn(), minHeight: 34, padding: "0 8px" }}>= Inventaire</button>}
              {(k === "a_commander" || k === "rupture") && <button type="button" onClick={() => put({ ...a, commande: true })} style={{ ...btn(), minHeight: 34, padding: "0 8px" }}>Commandé</button>}
              <button type="button" onClick={() => labels([a])} aria-label={"Étiquette QR : " + a.designation} style={{ ...btn(), minHeight: 34, padding: "0 8px" }}><NavIcon name="printer" size={13} /></button>
              <button type="button" onClick={() => setEdit({ a })} aria-label={"Modifier : " + a.designation} style={{ ...btn(), minHeight: 34, padding: "0 8px" }}><NavIcon name="edit" size={13} /></button></div></div>; })}</section>; })}</div>}
    {bin && <BinDialog bin={bin} setBin={setBin} terrain={terrain} machines={machines} />}
    {edit && <ArticleDialog edit={edit} setEdit={setEdit} put={put} del={id => orcApi.del("stock", id)} ui={ui} labels={labels} catDefault={cat} />}
  </div>);
}

// ═════ Bac : sortie / entrée / inventaire au pavé numérique (renderBin)
export function BinDialog({ bin, setBin, terrain, machines }) {
  const a = terrain.stockList.find(x => x.id === bin.id), [mode, setMode] = useState(bin.mode || (a ? K.binDefaultMode(a) : "out")), [val, setVal] = useState(""), [machine, setMachine] = useState(""), [msg, setMsg] = useState(""), [err, setErr] = useState("");
  if (!a) return <Dialog title="Article introuvable" onClose={() => setBin(null)}><span style={muted}>L'étiquette correspond peut-être à un article supprimé</span></Dialog>;
  const st = stockStatus(a), verb = { out: "Sortie", in: "Entrée", inv: "Inventaire" }[mode];
  const ok = async () => { const n = parseFloat(val); if (isNaN(n) || (mode !== "inv" && n <= 0)) { setErr("Saisissez une quantité"); return; } setErr("");
    await terrain.moveStock(a.id, mode, n, machine); const after = { ...a, qty: mode === "inv" ? n : mode === "in" ? (a.qty || 0) + n : Math.max(0, (a.qty || 0) - n) }; setMsg(K.binMessage(mode, n, after)); setVal(""); };
  const key = k => { setMsg(""); setVal(v => K.binKeyApply(v, k)); };
  return (<Dialog title={a.designation} onClose={() => setBin(null)}>
    <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}><span style={{ flex: 1, ...muted }}>{a.ref}{a.emplacement ? " · " + a.emplacement : ""}</span>
      <span style={{ textAlign: "right" }}><b style={{ fontSize: 28, fontVariantNumeric: "tabular-nums" }}>{a.qty == null ? "?" : a.qty}</b><span style={{ display: "flex", gap: 6, alignItems: "center", ...muted }}>{a.unit || "pcs"} · <Dot s={st} />{K.ST_LBL[st]}</span></span></div>
    <div role="tablist" aria-label="Mouvement" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 6 }}>{[["out", "− Sortie"], ["in", "+ Entrée"], ["inv", "= Inventaire"]].map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={mode === k} onClick={() => { setMode(k); setVal(""); setMsg(""); }} style={btn(mode === k ? "pri" : "sec")}>{l}</button>)}</div>
    <span style={muted}>{{ out: "Quantité prise dans le bac", in: "Quantité reçue et rangée dans le bac", inv: "Quantité réellement présente dans le bac (quantité de base)" }[mode]}</span>
    <output aria-live="polite" style={{ fontSize: 40, fontWeight: 600, textAlign: "center", background: T.surface, borderRadius: 14, padding: "8px 0", fontVariantNumeric: "tabular-nums" }}>{val || "0"}</output>
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{[1, 2, 5, 10].map(n => <button key={n} type="button" onClick={() => { setMsg(""); setVal(String(n)); }} style={btn()}>{n}</button>)}{a.parMachine ? <button type="button" onClick={() => setVal(String(a.parMachine))} style={btn()}>1 machine ({a.parMachine})</button> : null}</div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 6 }}>{["7", "8", "9", "4", "5", "6", "1", "2", "3", "C", "0", "⌫"].map(k => <button key={k} type="button" onClick={() => key(k)} aria-label={k === "⌫" ? "Effacer un chiffre" : k === "C" ? "Tout effacer" : k} style={{ ...btn(), minHeight: 52, fontSize: FZF.lg, justifyContent: "center" }}>{k}</button>)}</div>
    {mode === "out" && machines.length > 0 && <label style={lab}>Pour quelle machine ? (facultatif)<select value={machine} onChange={e => setMachine(e.target.value)} style={inp()}><option value="">—</option>{machines.map(m => <option key={m}>{m}</option>)}</select></label>}
    {err && <div role="alert" style={{ color: T.red600, fontSize: FZF.sm, fontWeight: 500 }}>{err}</div>}
    {msg && <div role="status" style={{ color: T.emerald600, fontSize: FZF.sm, fontWeight: 500 }}>{msg}</div>}
    <button type="button" onClick={ok} style={{ ...btn("pri"), minHeight: 52, justifyContent: "center" }}>Valider {verb.toLowerCase()}{val ? " de " + val : ""}</button>
    <button type="button" onClick={async () => { await terrain.binEmpty(a.id); setBin(null); }} style={{ ...btn(), justifyContent: "center", color: T.amber600 }}>Bac vide → à commander</button>
    {(a.history || []).length > 0 && <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>{a.history.slice(0, 4).map((h, i) => <span key={i} style={muted}>{new Date(h.at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })} · {h.mode === "empty" ? "bac vide signalé" : h.mode === "inv" ? "inventaire → " + h.qty : (h.d > 0 ? "+" : "") + h.d}{h.machine ? " · " + h.machine : ""} · {h.by || ""}</span>)}</div>}
  </Dialog>);
}

// ═════ Fiche article (créer, modifier, dupliquer, supprimer)
function ArticleDialog({ edit, setEdit, put, del, ui, labels, catDefault }) {
  const a = edit.a, [v, setV] = useState(() => ({ designation: a ? a.designation : "", ref: a ? a.ref : "", cat: a ? K.catOf(a) : (catDefault || K.STOCK_CATS[0]), emplacement: a ? a.emplacement || "" : "", qty: a && a.qty != null ? String(a.qty) : "", unit: a ? a.unit || "pcs" : "pcs", seuil: a ? String(a.seuil || 0) : "0", parMachine: a ? String(a.parMachine || 0) : "0" })), [err, setErr] = useState("");
  const f = (k, l, type) => <label key={k} style={lab}>{l}<input type={type || "text"} value={v[k]} onChange={e => setV(o => ({ ...o, [k]: e.target.value }))} autoComplete="off" style={inp()} /></label>;
  const save = async () => { const r = K.articleFromForm(a && a.id ? a : null, v); if (r.error) { setErr(r.error); return; } await put(r.a); setEdit(null);
    if (!(a && a.id) && (await ui.confirm({ title: "Article créé", message: "Imprimer son étiquette QR pour le bac ?", confirmLabel: "Imprimer" }))) labels([r.a]); };
  return (<Dialog title={a && a.id ? "Modifier l'article" : "Nouvel article"} onClose={() => setEdit(null)} wide>
    {f("designation", "Désignation")}{f("ref", "Référence")}
    <label style={lab}>Famille<select value={v.cat} onChange={e => setV(o => ({ ...o, cat: e.target.value }))} style={inp()}>{K.STOCK_CATS.map(c => <option key={c}>{c}</option>)}</select></label>
    {f("emplacement", "Emplacement (rack / niveau)")}
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>{f("qty", "Quantité en stock (réelle)", "number")}{f("unit", "Unité (pcs, m…)")}{f("seuil", "Seuil de commande", "number")}{f("parMachine", "Quantité par machine", "number")}</div>
    <p style={{ margin: 0, fontSize: 12, color: T.ink700 }}>La quantité en stock est ce qu'il y a vraiment dans le bac. La quantité par machine est ce qu'une machine consomme : elle est prélevée au démarrage d'une checklist (0 pour une pièce hors nomenclature : jamais déduite automatiquement). Le seuil déclenche le passage en « À commander »</p>
    {err && <div role="alert" style={{ color: T.red600, fontSize: FZF.sm, fontWeight: 500 }}>{err}</div>}
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
      {a && a.id && <button type="button" onClick={async () => { if (await ui.confirm({ title: "Supprimer cet article ?", message: a.designation, confirmLabel: "Supprimer", danger: true })) { const old = a; await del(a.id); setEdit(null); ui.notify("Article supprimé", "info", { label: "Annuler", onClick: () => put(old) }); } }} style={{ ...btn(), color: T.red600 }}>Supprimer</button>}
      {a && a.id && <button type="button" onClick={() => setEdit({ a: K.dupArticle(a) })} style={btn()}>Dupliquer</button>}
      <button type="button" onClick={() => setEdit(null)} style={btn()}>Annuler</button><button type="button" onClick={save} style={btn("pri")}>Enregistrer</button></div>
  </Dialog>);
}
