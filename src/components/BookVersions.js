// v752 (demandé : « la version Word déjà imbriquée partout pareil ; dès qu'on modifie sur 1 PJ, proposer si ça s'applique à tous les
// autres (versionning) ») : Tests › Checklists › Livret de configuration — les versions du livret (la plus récente en haut) : version,
// date en mots, auteur, pour qui (tous les PJ ou un seul), ce qui a changé ; « Lire » une ancienne version, « Rétablir » une version
// commune ou « Appliquer à tous » une version propre à un PJ (= nouvelle version commune, rien n'est écrasé) ; PJ qui suivent leur
// propre version, avec « Remettre la version commune ». Données : planning/testbook (v, top, log), planning/testbook_v<N>, plans[PJ].book.v.
import React, { useState } from "react";
import { T, FZF as FZ } from "../theme";
import { tableTh, tableTd, linkBtn, notify } from "./SharedUI";
import { askConfirm } from "../confirm";
import { curVersion, snapOf, pinnedOf } from "../bookVersions";
import { BookReader } from "./TestFiche";
import { useIsPhone } from "../useIsPhone";

const dmy = iso => { if (!iso) return "—"; const d = new Date(iso); if (isNaN(d)) return "—"; return d.toLocaleDateString("fr-FR", d.getFullYear() === new Date().getFullYear() ? { day: "numeric", month: "long" } : { day: "numeric", month: "long", year: "numeric" }); };

export function BookVersions({ book, bookApi, plans, onUnpin }) {
  const [all, setAll] = useState(false), [read, setRead] = useState(null), [busy, setBusy] = useState(0), phone = useIsPhone();
  const cv = curVersion(book), log = ((book && book.log) || []).slice().reverse();
  if (log.length && !log.some(e => e.v === 1)) log.push({ v: 1, note: "Version d'origine", at: null });
  const rows = all ? log : log.slice(0, 6), pins = pinnedOf(plans);
  const load = async v => { setBusy(v); const s = bookApi && bookApi.loadVersion ? await bookApi.loadVersion(v) : null; setBusy(0); if (!s) notify("Version V" + v + " introuvable", "warn"); return s; };
  const makeCommon = async (e, verb) => {
    if (!(await askConfirm({ title: verb + " la version V" + e.v + " pour tous les PJ ?", message: "Elle devient la nouvelle version commune (V" + (Math.max(book.top || 0, cv) + 1) + "). La version actuelle V" + cv + " reste dans l'historique ; les PJ qui ont leur propre version la gardent.", confirmLabel: verb + " pour tous les PJ" }))) return;
    const s = await load(e.v); if (s) await bookApi.save(snapOf(s), {}, null, { note: (verb === "Rétablir" ? "Rétablie depuis V" : "Version de " + (e.pj || "") + " appliquée à tous, depuis V") + e.v });
  };
  return <section aria-label="Versions du livret" style={{ background: T.card, border: "1px solid " + T.line, borderRadius: 12, padding: "12px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
    <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
      <span style={{ fontSize: 16, fontWeight: 600, color: T.ink900 }}>Versions du livret</span>
      <span style={{ fontSize: 13, color: T.ink500 }}>Version commune V{cv}, suivie par tous les PJ{pins.length ? " sauf " + pins.length : ""}. Chaque enregistrement crée une version, gardée ici.</span>
    </div>
    {log.length > 0 && phone ? <ul aria-label="Versions" style={{ listStyle: "none", margin: 0, padding: 0 }}>{/* v852 (lot 11 téléphone) : une ligne par version */}
      {rows.map(e => { const cur = !e.pj && e.v === cv;
        return <li key={e.v} style={{ borderTop: "1px solid " + T.line, padding: "8px 0" }}>
          <div style={{ display: "flex", gap: 8, alignItems: "baseline", fontSize: FZ.sm, color: T.ink900 }}><b style={{ fontWeight: 600 }}>V{e.v}</b>{cur && <span style={{ color: T.ink500 }}>en cours</span>}
            <span style={{ flex: 1 }} /><span style={{ color: e.pj ? T.ink900 : T.ink700 }}>{e.pj ? "Seulement " + e.pj : "Tous les PJ"}</span></div>
          <div style={{ fontSize: FZ.sm, color: T.ink700, marginTop: 2 }}>{e.note || "—"}</div>
          <div style={{ fontSize: FZ.xs, color: T.ink500, marginTop: 2 }}>{dmy(e.at)}{e.by ? " · " + e.by : ""}</div>
          <div style={{ display: "flex", gap: 16, marginTop: 4 }}>
            <button type="button" disabled={!!busy} onClick={async () => { const s = await load(e.v); if (s) setRead(s); }} style={{ ...linkBtn(), color: T.ink700, fontSize: FZ.sm, minHeight: 44 }} aria-label={"Lire la version V" + e.v}>{busy === e.v ? "Lecture…" : "Lire"}</button>
            {!cur && bookApi && <button type="button" disabled={!!busy} onClick={() => makeCommon(e, e.pj ? "Appliquer" : "Rétablir")} style={{ ...linkBtn(), fontSize: FZ.sm, minHeight: 44 }}>{e.pj ? "Appliquer à tous" : "Rétablir"}</button>}</div>
        </li>; })}</ul>
    : log.length > 0 && <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontVariantNumeric: "tabular-nums" }}>
      <thead><tr><th style={tableTh()}>Version</th><th style={tableTh()}>Date</th><th style={tableTh()}>Par</th><th style={tableTh()}>Pour</th><th style={tableTh()}>Changement</th><th style={tableTh()} aria-label="Actions" /></tr></thead>
      <tbody>{rows.map(e => { const cur = !e.pj && e.v === cv;
        return <tr key={e.v} className="e-act-scope">
          <td style={tableTd({ ink: T.ink900 })}><b style={{ fontWeight: 600 }}>V{e.v}</b>{cur && <span style={{ color: T.ink500, marginLeft: 8 }}>en cours</span>}</td>
          <td style={tableTd()}>{dmy(e.at)}</td>
          <td style={tableTd()}>{e.by || "—"}</td>
          <td style={tableTd({ ink: e.pj ? T.ink900 : T.ink700 })}>{e.pj ? "Seulement " + e.pj : "Tous les PJ"}</td>
          <td style={tableTd()}>{e.note || "—"}</td>
          <td style={{ ...tableTd(), textAlign: "right", whiteSpace: "nowrap" }}>
            <span className="e-act" style={{ display: "inline-flex", gap: 14 }}>
              <button type="button" disabled={!!busy} onClick={async () => { const s = await load(e.v); if (s) setRead(s); }} style={{ ...linkBtn(), color: T.ink700, fontSize: FZ.sm, minHeight: 44, minWidth: 44 }} aria-label={"Lire la version V" + e.v}>{busy === e.v ? "Lecture…" : "Lire"}</button>
              {!cur && bookApi && <button type="button" disabled={!!busy} onClick={() => makeCommon(e, e.pj ? "Appliquer" : "Rétablir")} style={{ ...linkBtn(), fontSize: FZ.sm }}>{e.pj ? "Appliquer à tous" : "Rétablir"}</button>}
            </span></td>
        </tr>; })}</tbody>
    </table></div>}
    {log.length > 6 && <button type="button" onClick={() => setAll(a => !a)} style={{ ...linkBtn(), alignSelf: "flex-start", fontSize: FZ.sm }}>{all ? "Voir les 6 dernières" : "Voir les " + log.length + " versions"}</button>}
    {pins.length > 0 && <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <span style={{ fontSize: 13, color: T.ink500 }}>PJ sur leur propre version</span>
      {pins.map(p => <div key={p.pj} className="e-act-scope" style={{ display: "flex", gap: 14, alignItems: "baseline", fontSize: FZ.sm, color: T.ink900, minHeight: 28 }}>
        <span style={{ minWidth: 120 }}><b style={{ fontWeight: 600 }}>{p.pj}</b> <span style={{ color: T.ink500 }}>V{p.v}</span></span>
        {onUnpin && <button type="button" className="e-act" onClick={async () => { if (await askConfirm({ title: p.pj + " : remettre la version commune ?", message: "Le PJ suivra la version commune V" + cv + ". Sa version V" + p.v + " reste dans l'historique ; les réponses déjà saisies restent.", confirmLabel: "Remettre la version commune" })) onUnpin(p.pj); }} style={{ ...linkBtn(), fontSize: FZ.sm }}>Remettre la version commune</button>}
      </div>)}
    </div>}
    {read && <BookReader r={null} book={read} bookApi={bookApi} canMark={false} io={null} focus={null} onClose={() => setRead(null)} />}
  </section>;
}
