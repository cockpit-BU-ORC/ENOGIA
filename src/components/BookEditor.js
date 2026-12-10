// v731 (maquette maquettes-design/v733-livret-editeur.html, point A validé : « Modifier sur place ») : le livret de configuration se
// corrige dans le site — on écrit directement dans l'étape (titre, textes, instructions, encadrés Attention, tableaux, images), outils au
// survol de chaque bloc (monter, descendre, type, supprimer), « Ajouter » en bas de l'étape ; sommaire : renommer, monter / descendre,
// ajouter ou supprimer une étape ou un chapitre. Rien n'est écrit avant « Enregistrer le livret » (bookApi.save, comme l'import du Word).
// v752 : ouvert depuis un PJ (pj), « Enregistrer » demande si le changement vaut pour tous les PJ (nouvelle version commune) ou
// seulement pour ce PJ (version propre, plans[PJ].book.v, via onSaved) ; le pied dit quelle version on modifie.
// Les identifiants d'étape sont gardés : les réponses des PJ restent attachées à leur étape. Réservé aux admins des tests (règle testbook).
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { T, FZF as FZ, btn } from "../theme";
import { IconBtn, Segmented, Chip, notify } from "./SharedUI";
import { BookImg } from "./TestFiche";
import { BOOK_DOC } from "../testFiche";
import { bookStepsOf } from "../manualImport";
import { shrink } from "../bookImg";
import { askConfirm, askChoice } from "../confirm";
import { bookDiff, diffWords, curVersion } from "../bookVersions"; // v752 : versions du livret
import { useUnsavedGuard } from "../unsavedGuard";
import { savedAt } from "../validateFx"; // v739
import { ChartEdit, CheckEdit, SchemaEdit } from "./BookBlocks"; // v741 : graphique, validation, schéma
import { famColor } from "./FlowParts";
import { renameStep, renameChap, moveStep, moveChap, addStep, addChap, delStep, delChap, KINDS, kindOf, blockOf, setKind, setBlock, moveBlock, delBlock, insBlock,
  tableCell, tableAddRow, tableAddCol, tableDelRow, tableDelCol, cleanBook, sameBook, stepNums, setNoNum } from "../bookEdit";

const cellsOf = rw => (Array.isArray(rw) ? rw : (rw && rw.c) || []);
const bare = extra => ({ display: "block", width: "100%", border: "none", outline: "none", background: "transparent", padding: 0, margin: 0, resize: "none", overflow: "hidden", minHeight: 0, lineHeight: 1.5, boxShadow: "none", fontFamily: T.font, color: T.ink900, boxSizing: "border-box", ...extra });
const tool = { border: "none", background: "transparent", fontFamily: "inherit", fontSize: FZ.xs, fontWeight: 500, color: "inherit", padding: "4px 8px", minHeight: 26, borderRadius: 6, cursor: "pointer" };
const addLink = () => ({ alignSelf: "flex-start", border: "none", background: "transparent", padding: "4px 0", minHeight: 28, fontFamily: T.font, fontSize: FZ.sm, fontWeight: 500, color: T.ink900, textDecoration: "underline", textUnderlineOffset: 3, cursor: "pointer" });

// Zone de texte qui grandit avec son contenu (écrite comme le texte lu)
function Grow({ value, onChange, label, style, onFocus, placeholder, focus }) {
  const ref = useRef(null);
  useEffect(() => { const el = ref.current; if (focus && el) { el.focus(); const n = el.value.length; el.setSelectionRange(n, n); } }, [focus]); // bloc qu'on vient d'ajouter : on écrit tout de suite
  useLayoutEffect(() => { const el = ref.current; if (el) { el.style.height = "auto"; el.style.height = el.scrollHeight + "px"; } }, [value]);
  return <textarea ref={ref} rows={1} value={value} onChange={e => onChange(e.target.value)} onFocus={onFocus} aria-label={label} placeholder={placeholder} style={bare(style)} />;
}

function Tools({ children }) {
  return <div className="e-act" role="toolbar" aria-label="Outils du bloc" style={{ position: "absolute", right: 6, top: -15, display: "flex", gap: 2, background: T.card, boxShadow: "inset 0 0 0 1px " + T.line, borderRadius: 8, padding: 2, color: T.ink700, zIndex: 2 }}>{children}</div>;
}

function EditBlock({ x, i, num, sel, fresh, onSel, set, move, del, img, onImg, last, bookApi, book, color, bgImg }) {
  const k = kindOf(x), on = sel === i;
  const box = { position: "relative", borderRadius: 8, padding: "6px 10px", margin: "0 -10px 8px", boxShadow: on ? "inset 0 0 0 1.5px " + T.ink900 : undefined };
  const common = <>
    <button type="button" style={tool} disabled={i === 0} onClick={() => move(-1)} aria-label="Monter le bloc" title={i === 0 ? "Déjà en tête" : "Monter"}>↑</button>
    <button type="button" style={tool} disabled={last} onClick={() => move(1)} aria-label="Descendre le bloc" title={last ? "Déjà en bas" : "Descendre"}>↓</button></>;
  const rm = <button type="button" style={{ ...tool, color: T.red600 }} onClick={del}>Supprimer</button>;
  if (x.t === "p") {
    const st = k === "warn" ? { fontSize: 14, lineHeight: 1.5, color: T.ink700 } : k === "cap" ? { fontSize: 12, color: T.ink500 } : { fontSize: 15, lineHeight: 1.6, color: T.ink700 };
    const txt = <Grow value={x.text || ""} onChange={v => set({ text: v })} onFocus={onSel} focus={fresh} label={KINDS.find(q => q[0] === k)[1] + " " + (i + 1)} style={st} placeholder={k === "list" ? "Instruction…" : "Texte…"} />;
    return <div className="e-act-scope" style={box} onMouseDown={onSel}>
      <Tools>{common}{KINDS.map(([kk, l]) => <button key={kk} type="button" style={{ ...tool, ...(kk === k ? { color: T.ink900, fontWeight: 600, boxShadow: "inset 0 -2px 0 " + T.ink900, borderRadius: 0 } : {}) }} aria-pressed={kk === k} onClick={() => set(y => setKind(y, kk))}>{l}</button>)}{rm}</Tools>
      {k === "list" ? <div style={{ display: "grid", gridTemplateColumns: "24px 1fr", gap: 10, alignItems: "start" }}>
        <span aria-hidden="true" style={{ width: 24, height: 24, borderRadius: "50%", boxShadow: "inset 0 0 0 1.5px " + T.ink900, color: T.ink900, display: "grid", placeItems: "center", fontFamily: T.fontDisplay, fontSize: 13 }}>{num}</span>{txt}</div>
        : k === "warn" ? <div style={{ padding: "10px 14px", borderLeft: "3px solid " + T.amber500, background: T.surface, borderRadius: "0 8px 8px 0" }}>{txt}</div> : txt}
    </div>;
  }
  if (x.t === "table") {
    const rows = x.rows.map(cellsOf), w = Math.max(1, ...rows.map(r => r.length));
    return <div className="e-act-scope" style={box} onMouseDown={onSel}>
      <Tools>{common}<button type="button" style={tool} onClick={() => set(tableAddRow)}>+ Ligne</button><button type="button" style={tool} onClick={() => set(tableAddCol)}>+ Colonne</button>{rm}</Tools>
      <table style={{ borderCollapse: "collapse", width: "100%", maxWidth: 680, fontSize: 14 }}><tbody>
        {rows.map((r, ri) => <tr key={ri}>{Array.from({ length: w }, (_, ci) => { const H = ri === 0;
          return <td key={ci} style={{ padding: "6px 10px", borderBottom: "1px solid " + (H ? T.ink300 : T.line), verticalAlign: "top" }}>
            <Grow value={r[ci] || ""} onChange={v => set(y => tableCell(y, ri, ci, v))} onFocus={onSel} focus={fresh && ri === 0 && ci === 0} label={(H ? "En-tête, colonne " : "Ligne " + ri + ", colonne ") + (ci + 1)} style={H ? { fontSize: 12, color: T.ink500, fontWeight: 500 } : { fontSize: 14, fontVariantNumeric: "tabular-nums" }} /></td>; })}
          {on && <td style={{ width: 28, padding: 0 }}>{ri > 0 && <IconBtn icon="close" size={28} label={"Retirer la ligne " + ri} onClick={() => set(y => tableDelRow(y, ri))} />}</td>}</tr>)}
        {on && w > 1 && <tr>{Array.from({ length: w }, (_, ci) => <td key={ci} style={{ padding: "2px 10px" }}><button type="button" style={{ ...tool, padding: 0, color: T.ink500 }} onClick={() => set(y => tableDelCol(y, ci))}>Retirer la colonne</button></td>)}</tr>}
      </tbody></table>
    </div>;
  }
  // v741 : graphique, validation et schéma (modifiable en direct)
  if (x.t === "chart") return <div className="e-act-scope" style={box} onMouseDown={onSel}><Tools>{common}{rm}</Tools><ChartEdit x={x} set={set} color={color} /></div>;
  if (x.t === "check") return <div className="e-act-scope" style={box} onMouseDown={onSel}><Tools>{common}{rm}</Tools><CheckEdit x={x} set={set} /></div>;
  if (x.t === "sch") return <div className="e-act-scope" style={box} onMouseDown={onSel}><Tools>{common}{rm}</Tools><SchemaEdit x={x} set={set} book={book} bookApi={bookApi} onBg={onImg} bgUrl={bgImg} /></div>;
  return <div className="e-act-scope" style={box} onMouseDown={onSel}>
    <Tools>{common}<button type="button" style={tool} onClick={onImg}>Remplacer l'image</button>{rm}</Tools>
    <figure style={{ margin: "6px 0", borderRadius: 12, border: "1px solid " + T.line, background: T.surface, padding: 14, display: "grid", placeItems: "center" }}>
      {img ? <img src={img} alt="" style={{ display: "block", maxWidth: "100%", height: "auto", borderRadius: 4, background: "#FFFFFF" }} /> : <BookImg src={x.src} k={(book.images || {})[x.src]} bookApi={bookApi} />}
    </figure>
  </div>;
}

export function BookEditor({ book, bookApi, startId, onRead, onClose, pj, onSaved }) {
  const [draft, setDraft] = useState(book), [imgs, setImgs] = useState({}), [busy, setBusy] = useState(false);
  const all = bookStepsOf(draft), [curId, setCurId] = useState(() => (all.find(x => x.id === startId) || all[0] || {}).id), [sel, setSel] = useState(-1), [fresh, setFresh] = useState(-1);
  const s = all.find(x => x.id === curId) || all[0], dirty = !sameBook(draft, book) || Object.keys(imgs).length > 0;
  const fileRef = useRef(null), imgAt = useRef(null), artRef = useRef(null), saveRef = useRef(null);
  useUnsavedGuard(dirty);
  const num = stepNums(draft);
  const go = id => { setCurId(id); setSel(-1); setFresh(-1); if (artRef.current) artRef.current.scrollTop = 0; };
  const leave = async then => { if (!dirty || await askConfirm({ title: "Quitter sans enregistrer ?", message: "Les modifications du livret seront perdues.", confirmLabel: "Quitter sans enregistrer" })) then(); };
  const live = useRef(); live.current = () => leave(onClose);
  useEffect(() => { const k = e => { if (e.key === "Escape") live.current(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);
  const upd = fn => setDraft(b => fn(b));
  const save = async () => { if (!bookApi || busy) return; const clean = cleanBook(draft); let opt;
    if (pj) { const c = await askChoice({ title: "Appliquer ce changement à tous les PJ ?", message: "Changement : " + diffWords(bookDiff(book, clean)) + ".\n\nTous les PJ : le livret commun passe à une nouvelle version, suivie par chaque PJ qui n'a pas sa propre version. Les réponses déjà saisies restent.\nSeulement " + pj + " : ce PJ garde sa propre version ; les autres restent sur la version commune.",
      choices: [{ id: "all", label: "Appliquer à tous les PJ" }, { id: "pj", label: "Seulement " + pj }] });
      if (!c) return; opt = c === "pj" ? { pj } : {}; }
    setBusy(true); const res = await bookApi.save(clean, imgs, null, opt); setBusy(false);
    if (res) { setDraft(clean); setImgs({}); savedAt(saveRef.current); if (onSaved) onSaved(res); } }; // v739 : coche sur « Enregistrer »
  const pickImg = async e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f || !s) return;
    const d = await shrink(await f.arrayBuffer(), (f.name.split(".").pop() || "").toLowerCase()); if (!d) { notify("Image illisible ou trop lourde (PNG, JPEG, GIF, WebP)", "warn"); return; }
    const key = "ed-" + Date.now().toString(36), src = "ed/" + key, at = imgAt.current;
    setImgs(m => ({ ...m, [key]: d }));
    upd(b => { const b2 = { ...b, images: { ...(b.images || {}), [src]: key } }; return at && at.i != null ? setBlock(b2, s.id, at.i, at.bg ? { bg: src } : { src }) : insBlock(b2, s.id, null, { t: "img", src }); }); }; // v741 : at.bg = photo de fond d'un schéma
  const askImg = (i, bg) => { imgAt.current = { i, bg }; if (fileRef.current) fileRef.current.click(); };
  const rmStep = async x => { if (await askConfirm({ title: "Supprimer l'étape « " + x.title + " » ?", message: "Elle disparaît du livret à l'enregistrement ; les réponses déjà saisies sur les PJ pour cette étape ne s'affichent plus.", confirmLabel: "Supprimer l'étape", danger: true })) { const n = all.filter(y => y.id !== x.id); upd(b => delStep(b, x.id)); if (x.id === curId) go((n[0] || {}).id); } };
  const rmChap = async c => { if (await askConfirm({ title: "Supprimer le chapitre « " + c.title + " » ?", message: c.steps.length + " étape" + (c.steps.length > 1 ? "s" : "") + " supprimée" + (c.steps.length > 1 ? "s" : "") + " avec lui, à l'enregistrement.", confirmLabel: "Supprimer le chapitre", danger: true })) { upd(b => delChap(b, c.id)); if (c.steps.some(x => x.id === curId)) go((all.find(x => x.chap !== c.id) || {}).id); } };
  let run = 0;
  return <div role="dialog" aria-modal="true" aria-label="Modifier le livret de configuration" className="enogia-book-reader" onMouseDown={e => { if (e.target === e.currentTarget) leave(onClose); }}
    style={{ position: "fixed", inset: 0, zIndex: 10020, background: "rgba(10,20,30,.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 12, fontFamily: T.font }}>
    <div style={{ width: "min(1600px,100%)", height: "96dvh", display: "flex", flexDirection: "column", background: T.card, borderRadius: 20, boxShadow: T.shadowLg, overflow: "hidden", color: T.ink900 }}>
      <header style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 20px", borderBottom: "1px solid " + T.line, flexWrap: "wrap" }}>
        <span style={{ fontFamily: T.fontDisplay, fontSize: FZ.lg, fontWeight: 500 }}>{draft.title || BOOK_DOC.title}</span>
        {draft.ref && <span style={{ fontSize: 13, color: T.ink500, fontFamily: T.fontMono }}>{draft.ref}</span>}
        <span style={{ flex: 1 }} />
        <Chip toggle on={!draft.noNum} onClick={() => upd(b => setNoNum(b, !b.noNum))} title="Afficher « 2.1 », « 4.5 »… devant le titre de chaque étape">Numéros devant les titres</Chip>
        <Segmented label="Mode du livret" size="md" value="edit" onChange={v => v === "read" && leave(() => onRead(s && s.id))} options={[["read", "Lire"], ["edit", "Modifier"]]} />
        <IconBtn icon="close" label="Fermer le livret" onClick={() => leave(onClose)} />
      </header>
      <div className="enogia-book-cols" style={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "300px minmax(0,1fr)" }}>
        <nav aria-label="Sommaire du livret" style={{ borderRight: "1px solid " + T.line, background: T.surface, padding: "10px 12px", overflowY: "auto", display: "flex", flexDirection: "column", gap: 2 }}>
          {draft.chapters.map((c, i) => <div key={c.id}>
            <div className="e-act-scope" style={{ display: "flex", alignItems: "center", gap: 4, padding: "10px 0 4px 8px" }}>
              {!draft.noNum && <span style={{ fontSize: 12, fontWeight: 600, color: T.ink500 }}>{i + 1}</span>}
              <input value={c.title} onChange={e => { const v = e.target.value; upd(b => renameChap(b, c.id, v)); }} aria-label={"Titre du chapitre " + (i + 1)} style={bare({ fontSize: 13, fontWeight: 600, flex: 1, minWidth: 0, padding: "2px 4px", borderRadius: 4 })} />
              <span className="e-act" style={{ display: "flex", color: T.ink500 }}>
                <button type="button" style={tool} disabled={i === 0} onClick={() => upd(b => moveChap(b, c.id, -1))} aria-label={"Monter le chapitre " + c.title}>↑</button>
                <button type="button" style={tool} disabled={i === draft.chapters.length - 1} onClick={() => upd(b => moveChap(b, c.id, 1))} aria-label={"Descendre le chapitre " + c.title}>↓</button>
                <IconBtn icon="close" size={26} label={"Supprimer le chapitre " + c.title} onClick={() => rmChap(c)} /></span>
            </div>
            {c.steps.map(x => { const on = s && x.id === s.id;
              return <div key={x.id} className="e-act-scope" style={{ display: "flex", alignItems: "center", borderRadius: 6, background: on ? T.card : "transparent", boxShadow: on ? "0 0 0 1px " + T.line : "none" }}>
                <button type="button" onClick={() => go(x.id)} aria-current={on ? "page" : undefined} style={{ flex: 1, minWidth: 0, display: "flex", gap: 8, alignItems: "center", padding: "6px 8px", minHeight: 32, border: "none", background: "transparent", cursor: "pointer", textAlign: "left", fontFamily: T.font, fontSize: 13, fontWeight: on ? 600 : 500, color: on ? T.ink900 : T.ink700 }}>
                  {num[x.id] && <span style={{ fontFamily: T.fontMono, fontSize: 12, color: T.ink500, width: 30, flex: "none" }}>{num[x.id]}</span>}<span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{x.title || "Sans titre"}</span></button>
                <span className="e-act" style={{ display: "flex", color: T.ink500, flex: "none" }}>
                  <button type="button" style={tool} onClick={() => upd(b => moveStep(b, x.id, -1))} aria-label={"Monter l'étape " + x.title}>↑</button>
                  <button type="button" style={tool} onClick={() => upd(b => moveStep(b, x.id, 1))} aria-label={"Descendre l'étape " + x.title}>↓</button>
                  <IconBtn icon="close" size={26} label={"Supprimer l'étape " + x.title} onClick={() => rmStep(x)} /></span>
              </div>; })}
            <button type="button" style={{ ...addLink(), fontSize: 13, color: T.ink500, marginLeft: 8 }} onClick={() => { const r = addStep(draft, c.id); setDraft(r.book); go(r.id); }}>+ Ajouter une étape</button>
          </div>)}
          <button type="button" style={{ ...addLink(), fontSize: 13, marginLeft: 8, marginTop: 8 }} onClick={() => { const r = addChap(draft); setDraft(r.book); go(r.id); }}>+ Ajouter un chapitre</button>
        </nav>
        <article ref={artRef} aria-label={s ? "Modifier l'étape " + s.title : "Livret"} style={{ overflowY: "auto", padding: "26px 40px 32px", minWidth: 0 }}>
          {s ? <div key={s.id} style={{ maxWidth: 820 }}>
            <div style={{ fontSize: 12, color: T.ink500, marginBottom: 8 }}>{num[s.id] ? "Étape " + num[s.id] + " · " : ""}{s.chapTitle}</div>
            <div style={{ display: "flex", gap: 10, alignItems: "baseline", margin: "0 0 18px" }}>
              {num[s.id] && <span style={{ fontFamily: T.fontDisplay, fontSize: 28, color: T.ink300 }}>{num[s.id]}</span>}
              <Grow value={s.title} onChange={v => upd(b => renameStep(b, s.id, v))} label="Titre de l'étape" placeholder="Titre de l'étape" style={{ fontFamily: T.fontDisplay, fontSize: 28, fontWeight: 500, lineHeight: 1.2, letterSpacing: "-.01em" }} />
            </div>
            {s.blocks.map((x, i) => { run = x.t === "p" && x.list ? run + 1 : 0;
              return <EditBlock key={i} x={x} i={i} num={run} sel={sel} fresh={fresh === i} onSel={() => setSel(i)} last={i === s.blocks.length - 1} book={draft} bookApi={bookApi} img={x.t === "img" ? imgs[(draft.images || {})[x.src]] : null} color={famColor(Math.max(0, draft.chapters.findIndex(c => c.id === s.chap)))} bgImg={x.t === "sch" && x.bg ? imgs[(draft.images || {})[x.bg]] : null}
                set={p => upd(b => setBlock(b, s.id, i, p))} move={d => { upd(b => moveBlock(b, s.id, i, d)); setSel(i + d); }} del={() => { upd(b => delBlock(b, s.id, i)); setSel(-1); }} onImg={() => askImg(i, x.t === "sch")} />; })}
            {!s.blocks.length && <div style={{ fontSize: FZ.sm, color: T.ink500, margin: "8px 0" }}>Étape vide : ajoutez un texte, des instructions, un tableau, une image, un graphique, une validation ou un schéma</div>}
            <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap", fontSize: FZ.sm, color: T.ink500, paddingTop: 12, marginTop: 16, borderTop: "1px dashed " + T.ink300 }}>Ajouter :
              {[["text", "Texte"], ["list", "Instructions numérotées"], ["warn", "Attention"], ["table", "Tableau"], ["chart", "Graphique"], ["check", "Validation"], ["sch", "Schéma"]].map(([kk, l]) => <button key={kk} type="button" style={addLink()} onClick={() => { upd(b => insBlock(b, s.id, null, blockOf(kk))); setSel(s.blocks.length); setFresh(s.blocks.length); }}>{l}</button>)}
              <button type="button" style={addLink()} onClick={() => askImg(null)}>Image</button>
            </div>
          </div> : <div style={{ color: T.ink500, fontSize: FZ.sm }}>Le livret est vide : ajoutez un chapitre</div>}
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/gif,image/webp" onChange={pickImg} aria-label="Image à ajouter au livret" style={{ display: "none" }} />
        </article>
      </div>
      <footer style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 20px", borderTop: "1px solid " + T.line, fontSize: 13, color: T.ink500, flexWrap: "wrap" }}>
        <span role="status">{busy ? "Enregistrement…" : dirty ? "Modifié · non enregistré" : "Enregistré"}</span>
        <span style={{ fontVariantNumeric: "tabular-nums" }}>{book.pj ? "Version V" + book.v + ", propre à " + book.pj : "Version commune V" + curVersion(book)}</span><span style={{ flex: 1 }} />
        <button type="button" style={btn("ghost")} disabled={!dirty || busy} title={dirty ? undefined : "Aucune modification"} onClick={() => { setDraft(book); setImgs({}); setSel(-1); }}>Annuler les modifications</button>
        <button type="button" ref={saveRef} style={btn("pri")} disabled={!dirty || busy || !bookApi} title={dirty ? undefined : "Aucune modification à enregistrer"} onClick={save}>Enregistrer le livret</button>
      </footer>
    </div>
  </div>;
}
