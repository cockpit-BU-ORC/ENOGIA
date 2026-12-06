// v688 (maquette v687-achats-passeport.html, « Go achats ») : avancement des achats d'une machine, dans l'étape « Appro / Achats »
// du passeport — barre de toutes les lignes, gros composants (configuration machine), une barre par famille d'Achats, commandes repliées.
// Calculs : src/approBoard.js (testé). Lecture seule : on modifie dans Achats / Appro.
import React, { useRef, useState } from "react";
import { T } from "../theme";
import { Pill } from "./SharedUI";
import { APPRO_LABEL } from "../approBoard";
import { useCountUp } from "../countUp"; // v716 : « % livré » qui se compte avec la barre

const fd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) : "");
const fdy = iso => (iso ? fd(iso) + "/" + String(iso).slice(0, 4) : "");
const ORDER = ["livre", "attente", "envoyee", "apasser"];
// couleurs d'état (jetons) ; « à commander » hachuré = second signe que la couleur (V348)
const colorOf = k => ({ livre: T.emerald600, attente: T.amber500, envoyee: T.ink300, apasser: T.red600, nc: T.red600 })[k];
const fillOf = k => (k === "apasser" ? "repeating-linear-gradient(45deg," + T.red600 + " 0 3px,transparent 3px 6px)" : colorOf(k));
const SHORT = { livre: "Livré", attente: "En attente de livraison", envoyee: "Commandé", apasser: "À commander" };
const toneOf = (st, late) => (late || st === "nc" || st === "apasser" ? "bad" : st === "livre" ? "ok" : st === "attente" ? "warn" : "neutral");
const plural = (n, s) => n + " " + s + (n > 1 ? "s" : "");

function StackBar({ o, h = 10, label }) {
  return <span role="img" aria-label={label} className="ab-bar" style={{ height: h, borderRadius: h / 2, background: T.surfaceAlt || T.surface }}>
    {ORDER.map((k, i) => o[k] ? <i key={k} style={{ width: (o[k] / o.n * 100) + "%", background: fillOf(k), animationDelay: (i * 60) + "ms" }} /> : null)}
  </span>;
}

export function ApproBoard({ B, launch }) {
  const [open, setOpen] = useState(null), [showPo, setShowPo] = useState(false), bigRef = useRef(null), pct = useCountUp(B ? B.pct : 0, true, bigRef);
  if (!B) return <p className="pp2-sub">Les commandes de la fiche machine d'Achats / Appro s'afficheront ici</p>;
  const t = B.tot, cur = open && B.comps.find(c => c.id === open);
  const bits = [t.attente ? t.attente + " en attente de livraison" : "", t.envoyee ? plural(t.envoyee, "commandée") : ""].filter(Boolean);
  return <div className="ab">
    <div className="ab-head">
      <div style={{ minWidth: 0 }}>
        <span className="ab-big" ref={bigRef}><span>{pct}</span> %<span className="ab-bigs"> livré · {t.livre} / {t.n} ligne{t.n > 1 ? "s" : ""}</span></span>
        <div className="ab-hsub">{bits.join(" · ")}{t.apasser ? <>{bits.length ? " · " : ""}<b style={{ color: T.red600 }}>{t.apasser} à commander</b></> : null}
          {B.retards ? <> · <b style={{ color: T.red600 }}>{plural(B.retards, "commande")} en retard</b></> : null}{t.nc ? <> · <b style={{ color: T.red600 }}>{t.nc} non conforme{t.nc > 1 ? "s" : ""}</b></> : null}</div>
        <StackBar o={t} h={14} label={t.livre + " livrées, " + t.attente + " en attente, " + t.envoyee + " commandées, " + t.apasser + " à commander sur " + t.n + " lignes"} />
        <div className="ab-leg">{ORDER.map(k => <span key={k}><i style={{ background: fillOf(k) }} />{SHORT[k]} {t[k]}</span>)}</div>
      </div>
      <div className="ab-side">
        {launch ? <Pill tone={launch.done ? "ok" : B.pct >= 90 ? "ok" : "warn"} emo={false}>{launch.done ? "Fab lancée le " + fdy(launch.at) : "Lancement de la fab : 90 % attendus"}</Pill> : null}
        {t.due ? <span>dernière livraison prévue le {fdy(t.due)}</span> : t.n && t.livre === t.n ? <span>tout est livré</span> : null}
      </div>
    </div>

    {B.comps.length > 0 && <div>
      <h4 className="ab-h">Gros composants <small>configuration machine · {B.enRoute} sur {B.comps.length} livrés ou en route</small></h4>
      <div className="ab-comps">{B.comps.map(c => { const s = c.stage === "nc" ? 3 : ["apasser", "envoyee", "attente", "livre"].indexOf(c.stage);
        const st = c.late ? "En retard" : APPRO_LABEL[c.stage] || "—", d = c.date ? (c.stage === "livre" ? "le " : "prévu le ") + fd(c.date) : c.stage === "apasser" ? "pas encore commandé" : "";
        return <button key={c.id} type="button" className={"ab-comp" + (c.late || c.stage === "nc" ? " ab-late" : "") + (open === c.id ? " ab-on" : "")} aria-expanded={open === c.id}
          aria-label={c.l + " : " + st + (d ? ", " + d : "") + ". Voir ses lignes"} onClick={() => setOpen(open === c.id ? null : c.id)} style={{ "--c": colorOf(c.stage) }}>
          <b>{c.l}</b><span className="ab-ref">{[c.ref, c.byScope ? "famille " + c.scope.toLowerCase() : ""].filter(Boolean).join(" · ")}</span>
          <span className="ab-track" aria-hidden="true">{[0, 1, 2, 3].map(k => <i key={k} className={k <= s ? "on" : ""} />)}</span>
          <span className="ab-cst"><Pill tone={toneOf(c.stage, c.late)} emo={false}>{st}</Pill><span>{d}</span></span>
        </button>; })}</div>
      {cur && <div className="ab-lines" role="region" aria-label={"Lignes d'achat : " + cur.l}>
        <p className="pp2-sub" style={{ margin: "0 0 6px" }}>{cur.byScope ? "Aucune ligne à son nom : toutes les lignes de la famille " + cur.scope.toLowerCase() : plural(cur.n, "ligne") + " à son nom"}</p>
        {cur.lines.map(x => <div key={x.id} className="ab-po"><span>{x.label || "—"}{x.ref && x.ref !== x.label ? <span className="ab-mono"> {x.ref}</span> : null}</span>
          <span className="ab-mono">{x.po || "sans commande"}</span><span>{x.late ? <Pill tone="bad" emo={false}>en retard</Pill> : APPRO_LABEL[x.st]}</span><span className="ab-muted">{x.due ? "livraison " + fd(x.due) : ""}</span></div>)}
      </div>}
    </div>}

    {B.fams.length > 0 && <div>
      <h4 className="ab-h">Par famille <small>familles d'Achats / Appro</small></h4>
      <div className="ab-fams">{B.fams.map(f => <div key={f.k} className="ab-fam"><b>{f.l}</b>
        <StackBar o={f} label={f.livre + " livrées sur " + f.n} />
        <span className="ab-n">{f.livre} / {f.n}</span>
        <span className="ab-st">{f.late ? <Pill tone="bad" emo={false}>{f.late} en retard</Pill> : f.apasser ? <Pill tone="bad" emo={false}>{f.apasser} à commander</Pill> : f.nc ? <Pill tone="bad" emo={false}>{f.nc} non conforme{f.nc > 1 ? "s" : ""}</Pill> : f.livre === f.n ? <Pill tone="ok" emo={false}>tout livré</Pill> : <Pill emo={false}>en route</Pill>}</span></div>)}</div>
    </div>}

    {B.pos.length > 0 && <div className="ab-pos">
      <button type="button" className="ab-fold" aria-expanded={showPo} onClick={() => setShowPo(!showPo)}>
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        {B.pos.length > 1 ? "Les " + B.pos.length + " commandes (PO)" : "La commande (PO)"}</button>
      {showPo && B.pos.map(p => <div key={p.numero} className="ab-po"><span className="ab-mono">{p.numero}</span><span className="ab-muted">{plural(p.lignes, "ligne")}</span>
        <span>{p.retard ? <Pill tone="bad" emo={false}>en retard</Pill> : APPRO_LABEL[p.stage] || "—"}</span><span className="ab-muted">{p.livraison ? (p.stage === "livre" ? "livrée le " : "livraison ") + fd(p.livraison) : "sans date"}</span></div>)}
    </div>}
    {!B.tot.n && <p className="pp2-sub">Aucune ligne d'achat dans la fiche machine pour l'instant</p>}
  </div>;
}
