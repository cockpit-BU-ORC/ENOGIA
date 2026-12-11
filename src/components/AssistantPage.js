// v832 (maquette maquettes-design/v832-assistant-documents.html ; « Go, on code l'assistant documentaire, sans rajouter de texte de notre
// part à chaque doc ») : Demander au Cockpit. Une question → Claude lit les documents déposés par les admins (P&ID, schémas, manuels,
// checklists…) que la personne peut lire, et répond avec ses sources ; un clic sur un numéro montre le passage à droite. Pas de réponse
// inventée : « introuvable » → la question est gardée pour les admins. Onglet Documents (Admin de la page) : déposer, lecteurs, retirer.
// Tout passe par la fonction serveur (api, src/assistantApi.js) ; la galerie passe une api fictive. Calculs : src/assistantModel.js (testé).
import React, { useMemo, useRef, useState } from "react";
import { T, FZ } from "../theme";
import { PageHead, Tabs, Btn, Chip, Panel, HowTo, notify, tableTh, tableTd, linkBtn } from "./SharedUI";
import { MoreMenu } from "./MoreMenu";
import { askConfirm } from "../confirm";
import { dateWords } from "../dateWords";
import { paragraphsOf, docList, pagesOf, readersWord, sizeWord, isAssistFile, MAX_PAGES, MAX_Q } from "../assistantModel";
import { readAssistFile } from "../assistantFiles";

const EXAMPLES = ["À quoi sert TT03 et où est-il placé ?", "Que faire si la pression PT05 dépasse son seuil ?", "Quels contrôles avant le premier démarrage au banc ?"];
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const fieldSt = () => ({ border: "1px solid " + T.fieldLine, borderRadius: 8, background: T.card, color: T.ink900, font: "inherit", fontSize: FZ.sm, padding: "8px 10px", boxSizing: "border-box", width: "100%" });
const plainOf = (a, q) => (q ? "Question : " + q + "\n\n" : "") + paragraphsOf(a.parts).map(p => p.map(x => x.text + x.cites.map(n => " [" + n + "]").join("")).join("")).join("\n\n")
  + (a.sources.length ? "\n\nSources :\n" + a.sources.map(s => "[" + s.n + "] " + s.title + (s.where ? ", " + s.where : "")).join("\n") : "");

// ouvre un document (PDF à la page citée) dans un nouvel onglet : l'onglet s'ouvre tout de suite (pas bloqué), le fichier suit
async function openDoc(api, id, page) {
  const w = window.open("", "_blank");
  try {
    const r = await api.open(id), bin = atob(r.data), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([u], { type: r.type }));
    if (r.type === "application/pdf" && w) w.location.href = url + (page ? "#page=" + page : "");
    else { const a = document.createElement("a"); a.href = url; a.download = r.name; a.click(); if (w) w.close(); }
    setTimeout(() => URL.revokeObjectURL(url), 10 * 60 * 1000);
  } catch (e) { if (w) w.close(); notify(e.message); }
}

function Cite({ n, on, onClick }) {
  return <button type="button" onClick={onClick} aria-pressed={on} aria-label={"Source " + n}
    style={{ border: "1px solid " + (on ? T.ink900 : T.fieldLine), background: on ? T.ink900 : T.surface, color: on ? T.card : T.ink900, borderRadius: 6, minWidth: 24, height: 24, padding: "0 5px",
      margin: "0 2px", fontFamily: T.font, fontSize: 12, fontWeight: 600, fontVariantNumeric: "tabular-nums", cursor: "pointer", verticalAlign: "baseline", lineHeight: "22px" }}>{n}</button>;
}

function Answer({ t, sel, onSel, api }) {
  const [rep, setRep] = useState(null), a = t.answer;
  const copy = () => { try { navigator.clipboard.writeText(plainOf(a, t.q)); notify("Réponse copiée", "success"); } catch (e) { notify("Copie impossible"); } };
  const send = async () => { try { await api.report(t.q, plainOf(a), rep); setRep(null); notify("Merci : le signalement part aux admins de la page", "success"); } catch (e) { notify(e.message); } };
  return <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
    <div style={{ fontSize: 12, color: T.ink500 }}>{a.found ? "Cockpit · d'après " + a.sources.length + " source" + (a.sources.length > 1 ? "s" : "") : "Cockpit"}</div>
    {!a.found && <div style={{ fontSize: FZ.md, fontWeight: 500, color: T.ink900 }}>Je ne trouve pas cette information dans les documents</div>}
    {paragraphsOf(a.parts).map((p, i) => <p key={i} style={{ margin: 0, fontSize: FZ.md, lineHeight: 1.6, color: T.ink900, whiteSpace: "pre-wrap", maxWidth: "75ch" }}>
      {p.map((x, j) => <React.Fragment key={j}>{x.text}{x.cites.map(n => <Cite key={n} n={n} on={sel && sel.t === t.id && sel.n === n} onClick={() => onSel({ t: t.id, n })} />)}</React.Fragment>)}</p>)}
    {!a.found && !a.empty && <div style={{ fontSize: FZ.sm, color: T.ink500 }}>La question est notée pour les admins : ils compléteront les documents</div>}
    {a.sources.length > 0 && <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 2, borderTop: "1px solid " + T.line, paddingTop: 8 }}>
      {a.sources.map(s => { const on = sel && sel.t === t.id && sel.n === s.n; return <li key={s.n}>
        <button type="button" onClick={() => onSel({ t: t.id, n: s.n })} aria-pressed={on} className="e-hov" style={{ display: "flex", gap: 10, alignItems: "baseline", width: "100%", textAlign: "left", border: "none", background: on ? T.surface : "transparent", "--e-hov-bg": T.surface, borderRadius: 8, padding: "6px 8px", minHeight: 32, cursor: "pointer", fontFamily: T.font, fontSize: FZ.sm, color: T.ink900 }}>
          <span style={{ fontWeight: 600, fontVariantNumeric: "tabular-nums", color: T.ink500, minWidth: 14 }}>{s.n}</span><span style={{ minWidth: 0, flex: 1 }}>{s.title}</span><span style={{ color: T.ink500, whiteSpace: "nowrap" }}>{s.where}</span></button></li>; })}
    </ol>}
    <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
      <span style={{ fontSize: 12, color: T.ink500, flex: 1, minWidth: 180 }}>Réponse limitée aux documents que vous pouvez lire</span>
      {!a.empty && <button type="button" style={linkBtn()} onClick={() => setRep(r => (r == null ? "" : null))}>Pas juste : le signaler</button>}
      <button type="button" style={linkBtn()} onClick={copy}>Copier</button>
    </div>
    {rep != null && <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: T.ink500 }}>Ce qui n'est pas juste (facultatif)
        <textarea value={rep} onChange={e => setRep(e.target.value)} rows={2} maxLength={500} style={{ ...fieldSt(), resize: "vertical" }} /></label>
      <div style={{ display: "flex", gap: 8 }}><Btn v="sec" size="sm" onClick={send}>Envoyer aux admins</Btn><Btn v="ghost" size="sm" onClick={() => setRep(null)}>Annuler</Btn></div>
    </div>}
  </div>;
}

function SourceView({ src, api }) {
  if (!src) return <div style={{ fontSize: FZ.sm, color: T.ink500, lineHeight: 1.5 }}>Un clic sur un numéro de la réponse montre ici le passage du document.</div>;
  const page = (String(src.where).match(/p\. (\d+)/) || [])[1];
  return <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
    <div style={{ fontSize: 12, color: T.ink500 }}>Source {src.n}</div>
    <div style={{ fontFamily: T.fontDisplay, fontSize: FZ.lg, fontWeight: 600, color: T.ink900, lineHeight: 1.25, overflowWrap: "anywhere" }}>{src.title}</div>
    {src.where && <div style={{ fontSize: FZ.sm, color: T.ink500 }}>{src.where}</div>}
    {src.quotes.map((q, i) => <blockquote key={i} style={{ margin: 0, padding: "8px 10px", borderLeft: "3px solid " + T.amber500, background: T.surface, borderRadius: "0 8px 8px 0", fontSize: FZ.sm, lineHeight: 1.55, color: T.ink900, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{q}</blockquote>)}
    {!src.quotes.length && <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Passage lu sur l'image de la page (plan ou schéma)</div>}
    <Btn v="sec" size="sm" style={{ alignSelf: "flex-start" }} onClick={() => openDoc(api, src.id, page)}>Ouvrir le document{page ? " à la page " + page : ""}</Btn>
  </div>;
}

function AskTab({ api, thread, setThread }) {
  const [q, setQ] = useState(""), [sel, setSel] = useState(null), busy = thread.some(t => t.status === "wait"), end = useRef(null);
  const ask = async text => {
    const s = String(text || "").trim(); if (!s || busy) return;
    const id = rid(); setQ(""); setThread(L => [...L, { id, q: s, status: "wait" }]);
    setTimeout(() => end.current && end.current.scrollIntoView({ block: "nearest" }), 30);
    try { const r = await api.ask(s); setThread(L => L.map(t => (t.id === id ? { ...t, status: "ok", answer: r.answer } : t)));
      if (r.answer && r.answer.sources.length) setSel({ t: id, n: 1 }); }
    catch (e) { setThread(L => L.map(t => (t.id === id ? { ...t, status: "err", error: e.message } : t))); }
  };
  const src = useMemo(() => { const t = sel && thread.find(x => x.id === sel.t); return t && t.answer ? t.answer.sources.find(s => s.n === sel.n) : null; }, [sel, thread]);
  return <div className="e-assist" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(260px, 360px)", gap: 16, alignItems: "start" }}>
    <div style={{ display: "flex", flexDirection: "column", gap: 14, minWidth: 0 }}>
      <form onSubmit={e => { e.preventDefault(); ask(q); }} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <label htmlFor="e-assist-q" style={{ fontSize: 12, color: T.ink500 }}>Votre question</label>
        <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
          <textarea id="e-assist-q" value={q} onChange={e => setQ(e.target.value)} maxLength={MAX_Q} rows={2} placeholder="À quoi sert TT03 ?"
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(q); } }} style={{ ...fieldSt(), resize: "vertical", minHeight: 44, fontSize: FZ.md }} />
          <Btn v="pri" type="submit" disabled={busy || !q.trim()} title={busy ? "Une réponse est en cours" : !q.trim() ? "Écrivez une question" : undefined} style={{ minHeight: 44 }}>Demander</Btn>
        </div>
        <div style={{ display: "flex", gap: "4px 14px", flexWrap: "wrap", alignItems: "center", fontSize: 12, color: T.ink500 }}>
          <span>Exemples</span>{EXAMPLES.map(x => <button key={x} type="button" style={linkBtn()} disabled={busy} onClick={() => ask(x)}>{x}</button>)}
        </div>
      </form>
      {!thread.length && <HowTo label="Comment ça marche ?">L'assistant lit les documents déposés par les admins (P&amp;ID, schémas électriques, manuels, checklists, tables Modbus, défauts) et recoupe ce qu'ils disent. Chaque phrase renvoie à sa source : un clic sur le numéro montre le passage. Si l'information n'est dans aucun document, il le dit et la question part aux admins. Il ne lit que les documents que vous avez le droit de lire. Une réponse prend de quelques secondes à une minute.</HowTo>}
      {thread.map(t => <section key={t.id} aria-label={"Question : " + t.q} style={{ display: "flex", flexDirection: "column", gap: 10, borderTop: "1px solid " + T.line, paddingTop: 14 }}>
        <div style={{ fontSize: 12, color: T.ink500 }}>Vous</div>
        <div style={{ fontSize: FZ.md, fontWeight: 500, color: T.ink900, whiteSpace: "pre-wrap" }}>{t.q}</div>
        {t.status === "wait" && <div role="status" style={{ fontSize: FZ.sm, color: T.ink500 }}>Cockpit · lit les documents…</div>}
        {t.status === "err" && <div role="alert" style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", fontSize: FZ.sm, color: T.red600 }}>{t.error}
          <button type="button" style={linkBtn()} onClick={() => { setThread(L => L.filter(x => x.id !== t.id)); ask(t.q); }}>Réessayer</button></div>}
        {t.status === "ok" && <Answer t={t} sel={sel} onSel={setSel} api={api} />}
      </section>)}
      <div ref={end} />
    </div>
    <aside aria-label="Source" style={{ position: "sticky", top: 12, background: T.card, border: "1px solid " + T.line, borderRadius: 12, padding: 14, maxHeight: "calc(100dvh - 120px)", overflowY: "auto" }}>
      <SourceView src={src} api={api} />
    </aside>
  </div>;
}

function ReadersPick({ value, onChange, roles }) {
  const v = value || [];
  return <div role="group" aria-label="Qui peut le lire" style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
    <Chip on={!v.length} onClick={() => onChange([])}>Tout le monde</Chip>
    {roles.map(([id, name]) => <Chip key={id} on={v.includes(id)} onClick={() => onChange(v.includes(id) ? v.filter(x => x !== id) : [...v, id])}>{name}</Chip>)}
  </div>;
}

function DocRow({ d, roles, api, open, onToggle }) {
  const [name, setName] = useState(d.name), [readers, setReaders] = useState(d.readers || []), [busy, setBusy] = useState(false), rep = useRef(null);
  const dirty = name.trim() !== d.name || JSON.stringify(readers) !== JSON.stringify(d.readers || []);
  const save = async () => { setBusy(true); try { await api.meta(d.id, { name: name.trim(), readers }); notify("Document modifié", "success"); onToggle(); } catch (e) { notify(e.message); } setBusy(false); };
  const replace = async f => { if (!f) return; setBusy(true); try { notify("Lecture de " + f.name + "…", "info"); await api.add(await readAssistFile(f), readers, d.id); notify("Nouvelle révision déposée", "success"); } catch (e) { notify(e.message); } setBusy(false); };
  const remove = async () => { if (!(await askConfirm({ title: "Retirer « " + d.name + " » ?", message: "L'assistant ne le lira plus. Le fichier est supprimé du Cockpit.", confirmLabel: "Retirer", danger: true }))) return;
    try { await api.del(d.id); notify("Document retiré", "success"); } catch (e) { notify(e.message); } };
  return <>
    <tr className="e-hov" onClick={onToggle} style={{ cursor: "pointer", "--e-hov-bg": T.surface }}>
      <td style={{ ...tableTd({ ink: T.ink900, wrap: true }), fontWeight: 500 }}><button type="button" aria-expanded={open} onClick={e => { e.stopPropagation(); onToggle(); }} style={{ all: "unset", position: "relative", cursor: "pointer", overflowWrap: "anywhere" }}>{d.name}</button></td>
      <td style={tableTd({ wrap: true })}>{readersWord(d.readers, roles)}</td>
      <td style={tableTd({ num: true })}>{d.pages || "—"}</td>
      <td style={tableTd({ num: true })}>{sizeWord(d.size)}</td>
      <td style={tableTd()}>{dateWords(d.at)}</td>
    </tr>
    {open && <tr><td colSpan={5} style={{ ...tableTd({ wrap: true, h: "auto" }), background: T.surface, padding: 12 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 760 }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: T.ink500 }}>Nom<input value={name} maxLength={160} onChange={e => setName(e.target.value)} style={fieldSt()} /></label>
        <div style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: T.ink500 }}>Qui peut le lire<ReadersPick value={readers} onChange={setReaders} roles={roles} /></div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <Btn v="sec" size="sm" disabled={!dirty || busy || !name.trim()} title={!dirty ? "Rien n'a changé" : undefined} onClick={save}>Enregistrer</Btn>
          <Btn v="ghost" size="sm" onClick={onToggle}>Fermer</Btn>
          <span style={{ flex: 1 }} />
          <input ref={rep} type="file" hidden accept=".pdf,.docx,.xlsx,.txt" onChange={e => { replace(e.target.files[0]); e.target.value = ""; }} />
          <MoreMenu items={[{ label: "Ouvrir le document", onClick: () => openDoc(api, d.id) }, { label: "Remplacer par une nouvelle révision…", onClick: () => rep.current && rep.current.click() }, { label: "Retirer le document", danger: true, onClick: remove }]} />
        </div>
      </div>
    </td></tr>}
  </>;
}

function DocsTab({ doc, api, roles }) {
  const list = useMemo(() => docList(doc && doc.docs), [doc]), pages = pagesOf(list), [readers, setReaders] = useState([]), [ups, setUps] = useState([]), [open, setOpen] = useState(null), inp = useRef(null);
  const month = new Date().toISOString().slice(0, 7), use = ((doc && doc.usage) || {})[month] || {};
  const unanswered = Object.entries((doc && doc.unanswered) || {}).sort((a, b) => String(b[1].at).localeCompare(String(a[1].at)));
  const reports = Object.entries((doc && doc.reports) || {}).sort((a, b) => String(b[1].at).localeCompare(String(a[1].at)));
  const roleName = id => ((roles.find(r => r[0] === id) || [])[1]) || "";
  const upload = async files => {
    const L = Array.from(files || []), bad = L.filter(f => !isAssistFile(f.name));
    if (bad.length) notify(bad.map(f => f.name).join(", ") + " : format non lu (PDF, Word .docx, Excel .xlsx ou texte)");
    for (const f of L.filter(f => isAssistFile(f.name))) {
      const k = rid(); setUps(u => [...u, { k, name: f.name }]);
      try { await api.add(await readAssistFile(f), readers); notify(f.name + " : déposé", "success"); } catch (e) { notify(e.message); }
      setUps(u => u.filter(x => x.k !== k));
    }
  };
  const dismiss = async (kind, id) => { try { await api.dismiss(kind, id); } catch (e) { notify(e.message); } };
  const qRow = (kind, [id, x]) => <li key={id} className="e-act-scope" style={{ display: "flex", gap: 12, alignItems: "baseline", padding: "8px 0", borderBottom: "1px solid " + T.line }}>
    <span style={{ flex: 1, minWidth: 0, fontSize: FZ.sm, color: T.ink900 }}>{x.q}{x.note ? <span style={{ display: "block", color: T.ink500, marginTop: 2 }}>{x.note}</span> : null}</span>
    <span style={{ fontSize: 12, color: T.ink500, whiteSpace: "nowrap" }}>{[roleName(x.role), dateWords(x.at)].filter(Boolean).join(" · ")}</span>
    <button type="button" className="e-act" style={linkBtn()} onClick={() => dismiss(kind, id)}>✓ Fait</button></li>;
  return <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
    <Panel level={2} title="Documents lus par l'assistant" right={<span style={{ fontSize: FZ.sm, color: pages > MAX_PAGES ? T.red600 : T.ink500, fontVariantNumeric: "tabular-nums" }}>{list.length} document{list.length > 1 ? "s" : ""} · {pages} page{pages > 1 ? "s" : ""}{pages > MAX_PAGES ? " : au-delà de " + MAX_PAGES + ", réservez des documents à un rôle" : ""}{use.q ? " · " + use.q + " question" + (use.q > 1 ? "s" : "") + " ce mois" : ""}</span>}>
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <input ref={inp} type="file" hidden multiple accept=".pdf,.docx,.xlsx,.txt" onChange={e => { upload(e.target.files); e.target.value = ""; }} />
        <Btn v="pri" onClick={() => inp.current && inp.current.click()} disabled={ups.length > 0} title={ups.length ? "Un dépôt est en cours" : undefined}>Déposer un document</Btn>
        <span style={{ fontSize: 12, color: T.ink500 }}>Qui pourra le lire</span>
        <ReadersPick value={readers} onChange={setReaders} roles={roles} />
      </div>
      {ups.map(u => <div key={u.k} role="status" style={{ fontSize: FZ.sm, color: T.ink500 }}>{u.name} · en lecture…</div>)}
      {list.length ? <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr><th style={tableTh()}>Document</th><th style={tableTh()}>Qui peut le lire</th><th style={tableTh({ num: true })}>Pages</th><th style={tableTh({ num: true })}>Taille</th><th style={tableTh()}>Mis à jour</th></tr></thead>
        <tbody>{list.map(d => <DocRow key={d.id + (d.at || "")} d={d} roles={roles} api={api} open={open === d.id} onToggle={() => setOpen(o => (o === d.id ? null : d.id))} />)}</tbody>
      </table></div>
        : <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Aucun document : déposez les P&amp;ID, schémas électriques, manuels, checklists, tables Modbus. Rien d'autre à écrire, l'assistant les lit tels quels.</div>}
      <HowTo>PDF (plans et schémas compris : l'assistant lit aussi l'image des pages), Word (.docx) ou Excel (.xlsx), 20 Mo au plus par fichier. Une nouvelle révision d'un document se dépose par la ligne (⋯ « Remplacer ») pour ne pas garder deux versions. « Qui peut le lire » : personne d'autre ne verra une réponse tirée de ce document. Chaque question relit tous les documents permis : au-delà de {MAX_PAGES} pages, réservez certains documents à un rôle.</HowTo>
    </Panel>
    <Panel level={2} title="Questions sans réponse" right={<span style={{ fontSize: FZ.sm, color: T.ink500 }}>{unanswered.length}</span>}>
      {unanswered.length ? <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>{unanswered.map(e => qRow("unanswered", e))}</ul>
        : <div style={{ fontSize: FZ.sm, color: T.ink500 }}>Aucune : chaque question a trouvé sa réponse dans les documents</div>}
    </Panel>
    {reports.length > 0 && <Panel level={2} title="Réponses signalées" right={<span style={{ fontSize: FZ.sm, color: T.ink500 }}>{reports.length}</span>}>
      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>{reports.map(e => qRow("reports", e))}</ul></Panel>}
  </div>;
}

// api = assistantApi (ou fictive) ; doc = planning/assistant (admins seulement, sinon null) ; manage = Admin de la page ; roles = [[id, nom]]
export function AssistantPage({ api, doc, manage, roles = [] }) {
  const [tab, setTab] = useState("ask"), [thread, setThread] = useState([]);
  const nDocs = Object.keys((doc && doc.docs) || {}).length, nUn = Object.keys((doc && doc.unanswered) || {}).length;
  return <div className="e-assist-wrap" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
    <PageHead title="Demander au Cockpit" accent={T.violet500} sub="Une question sur une machine, un repère, une procédure : la réponse vient des documents déposés, avec ses sources" />
    {manage && <Tabs label="Demander au Cockpit" value={tab} onChange={setTab} tabs={[{ id: "ask", label: "Poser une question" }, { id: "docs", label: "Documents", badge: nDocs + (nUn ? " · " + nUn + " sans réponse" : "") }]} />}
    {tab === "docs" && manage ? <DocsTab doc={doc} api={api} roles={roles} /> : <AskTab api={api} thread={thread} setThread={setThread} />}
  </div>;
}
