// v673 (maquette v672-passeport-accueil.html : « Go, code l'accueil » ; demandé en v671 : « quand on arrive sur Passeport ORC, propose-moi
// plutôt une page d'accueil », puis « pas assez jolie, ça manque d'animation de design, fais-toi plaisir ») : accueil de Passeport ORC.
//   · bandeau : recherche (PJ, nom, S/N ; Ctrl K), machines à la une qui défilent (gamme en image, étiquettes de leur état)
//   · 4 chiffres : en cours, configuration à modifier, étapes clôturées, fiches de lancement de fab lancées
//   · À traiter (configuration, RAI, achats, fiche de fab), ouverts récemment (ce poste), conformité du parc, le parc étape par étape
// Calculs dans passportHome.js (testés). Animations : transform / opacity, rien si « réduire les animations ».
import React, { useEffect, useMemo, useRef, useState } from "react";
import { T, stageSoft } from "../theme";
import { PjPlate } from "../pjMeta";
import { homeModel, recentPass, gammeImg, compIndex, compMatches } from "../passportHome";
import { AF } from "../autoFocusOk";
import { Segmented } from "./SharedUI";

const reduced = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
const ago = iso => { const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000); if (!(m >= 0)) return ""; if (m < 2) return "à l'instant"; if (m < 60) return "il y a " + m + " min";
  const h = Math.round(m / 60); if (h < 24) return "il y a " + h + " h"; const d = Math.round(h / 24); return d === 1 ? "hier" : "il y a " + d + " j"; };
const img = g => { const k = gammeImg(g); return k ? process.env.PUBLIC_URL + "/img/orc/orc-" + k + ".png" : ""; };

// chiffre qui se compte (une fois, à l'arrivée)
function Count({ n }) {
  const [v, setV] = useState(() => (reduced() ? n : 0));
  useEffect(() => { if (reduced()) { setV(n); return undefined; } let raf = 0; const t0 = performance.now(), d = 900;
    const f = t => { const p = Math.min(1, (t - t0) / d); setV(Math.round(n * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf); }, [n]);
  return <>{v}</>;
}
// anneau (part) : dessiné d'un coup, il entre en tournant
function Ring({ p, color }) {
  const L = 2 * Math.PI * 24, off = L * (1 - Math.max(0, Math.min(1, p || 0)));
  return <svg className="ph-ring" viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r="24" className="ph-ring-bg" />
    <circle cx="29" cy="29" r="24" stroke={color} strokeDasharray={L} strokeDashoffset={off} className="ph-ring-fg" /></svg>;
}
function Donut({ parts }) {
  const L = 2 * Math.PI * 46, tot = parts.reduce((s, x) => s + x.n, 0) || 1; let off = 0;
  return <svg className="ph-donut" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="46" stroke={T.surfaceAlt} />
    {parts.filter(x => x.n).map(x => { const len = x.n / tot * L, el = <circle key={x.k} cx="60" cy="60" r="46" stroke={x.c} strokeDasharray={Math.max(0, len - 2) + " " + L} strokeDashoffset={-off} />; off += len; return el; })}</svg>;
}
// machine à la une : image de la gamme et trois étiquettes de son état
function Feature({ list, onOpen }) {
  const [i, setI] = useState(0), [out, setOut] = useState(false), n = list.length;
  useEffect(() => { if (n < 2 || reduced()) return undefined; const t = setInterval(() => go(i + 1), 5600); return () => clearInterval(t); });
  const go = k => { if (!n) return; setOut(true); setTimeout(() => { setI(((k % n) + n) % n); setOut(false); }, reduced() ? 0 : 220); };
  if (!n) return <div className="ph-stage" />;
  const f = list[Math.min(i, n - 1)], src = img(f.r.gamme);
  return <div className="ph-stage">
    {src && <button type="button" className="ph-mach-b" onClick={() => onOpen(f.r.pj)} aria-label={"Ouvrir le passeport de " + f.r.pj}><img key={f.r.pj} className="ph-mach" data-out={out ? "1" : undefined} src={src} alt={"Machine ORC de la gamme " + (f.r.gamme || "")} /></button>}
    <div className="ph-floor" aria-hidden="true" />
    <div key={f.r.pj + "t"} data-out={out ? "1" : undefined} className="ph-tags">{f.tags.map((t, k) => <button key={k} type="button" className={"ph-tag ph-t" + (k + 1)} onClick={() => onOpen(f.r.pj)}>
      <i style={{ background: ({ stage: T.amber500, bad: T.red600, ok: T.emerald600, warn: T.amber600, navy: T.ink500 })[t.tone] }} aria-hidden="true" /><b>{t.k}</b>{t.v}</button>)}</div>
    {n > 1 && <div className="ph-dots" role="group" aria-label="Machines à la une">{list.map((x, k) => <button key={x.r.pj} type="button" aria-pressed={k === i} aria-label={"Machine à la une : " + x.r.pj} onClick={() => go(k)} />)}</div>}
  </div>;
}

const EX = ["PJ", "client", "n° de série"];
export function PassportHome({ data, old, doc, achatsDoc, onOpen, onConf }) {
  const M = useMemo(() => homeModel({ data, old, doc, achatsDoc }), [data, old, doc, achatsDoc]);
  const recent = useMemo(() => recentPass().map(x => ({ ...x, r: M.byPj[x.pj] })).filter(x => x.r).slice(0, 6), [M]);
  const [q, setQ] = useState(""), [ph, setPh] = useState(""), [f, setF] = useState("*"), [ok, setOk] = useState(false), qRef = useRef(null);
  useEffect(() => { const t = setTimeout(() => setOk(true), 30); return () => clearTimeout(t); }, []);
  // exemples qui s'écrivent dans la recherche
  useEffect(() => { if (reduced()) return undefined; const W = [...M.examples, ...EX].slice(0, 4); let w = 0, c = 0, del = false, t;
    const step = () => { const s = W[w] || ""; setPh(s.slice(0, c)); if (!del && c < s.length) c++; else if (!del) { del = true; t = setTimeout(step, 1400); return; } else if (c > 0) c--; else { del = false; w = (w + 1) % W.length; }
      t = setTimeout(step, del ? 40 : 90); };
    step(); return () => clearTimeout(t); }, [M.examples]);
  useEffect(() => { const k = e => { if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === "k") { e.preventDefault(); qRef.current && qRef.current.focus(); } };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);
  const found = useMemo(() => { const s = q.trim().toLowerCase(); return s ? M.search.filter(x => x.hay.includes(s)).slice(0, 6) : []; }, [q, M]);
  // v833 : composants de la configuration machine (index calculé à la première recherche de 2 caractères)
  const want = q.trim().length >= 2, idx = useMemo(() => (want ? compIndex(Object.values(M.byPj), doc) : null), [want, M, doc]);
  const comps = useMemo(() => (idx ? compMatches(idx, q, 8) : []), [idx, q]); // v836 : 8 groupes (une recherche par élément, « filtre », en donne plusieurs)
  const todo = M.todo.filter(x => f === "*" || x.f === f), st = stageSoft();
  const FILTERS = [["*", "Tout"], ["cfg", "Configuration"], ["rai", "RAI"], ["ach", "Achats"], ["fab", "Fiche de fab"]].filter(([k]) => k === "*" || M.todo.some(x => x.f === k));
  const vars = { "--ph-card": T.card, "--ph-alt": T.surfaceAlt, "--ph-ink": T.ink900, "--ph-ink7": T.ink700, "--ph-ink5": T.ink500, "--ph-line": T.line, "--ph-sh": T.shadowCard,
    "--ph-navy": T.navy900, "--ph-on": T.onFill, "--ph-gold": T.amber500, "--ph-red": T.red600, "--ph-redbg": T.red100, "--ph-amb": T.amber600, "--ph-ambbg": T.amber100,
    "--ph-ok": T.emerald600, "--ph-okbg": T.emerald100, "--ph-acc": T.accentInk, "--ph-disp": T.fontDisplay };
  const COLS = [["avant", "Avant production", st.arrivee.ring], ["fab", "Fabrication", st.production.ring], ["tests", "Tests", st.tests.ring], ["depart", "Départ", st.finProd.ring], ["ship", "Expédiées", st.depart.ring], ["old", "Avant l'ordo", T.ink500]];
  return <div className="ph" data-in={ok ? "1" : undefined} style={vars}>
    <section className="ph-hero" aria-label="Passeport ORC">
      <div className="ph-hl">
        <span className="ph-eye"><i className="ph-live" aria-hidden="true" />Parc à jour · {M.total} machines suivies</span>
        <h2 className="ph-h">Passeport <em>ORC</em></h2>
        <p>Toute la vie de chaque machine, de la commande au SAV : configuration, fiche de lancement de fab, tests, RAI, départ</p>
        <div className="ph-search"><svg width="20" height="20" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M229.66 218.34l-50.07-50.06a88.11 88.11 0 1 0-11.31 11.31l50.06 50.07a8 8 0 0 0 11.32-11.32ZM40 112a72 72 0 1 1 72 72a72.08 72.08 0 0 1-72-72Z" /></svg>
          <input ref={qRef} value={q} style={{ background: "transparent", color: T.ink900 }} onChange={e => setQ(e.target.value)} autoFocus={AF} aria-label="Ouvrir le passeport d'une machine : PJ, nom, n° de série, composant" placeholder={ph ? "Chercher « " + ph + " »" : "PJ, nom, n° de série, composant"}
            onKeyDown={e => { if (e.key === "Enter" && found[0]) onOpen(found[0].pj); else if (e.key === "Escape") setQ(""); }} />
          <kbd>Ctrl K</kbd></div>
        {found.length > 0 && <div className="ph-res" role="listbox" aria-label="Machines trouvées">{found.map(x => <button key={x.pj} type="button" role="option" aria-selected="false" onClick={() => onOpen(x.pj)}>
          <PjPlate pj={x.pj} etat={x.legacy ? false : x.etat} /><span>{x.nom}</span><small>{x.phase}</small></button>)}</div>}
        {comps.length > 0 && <div className="ph-res ph-comp" role="group" aria-label="Composants trouvés">{comps.map(g => <div key={g.col + g.val} className="ph-cg">
          <div className="ph-cg-h"><b>{g.val}</b><small>{g.col} · {g.pjs.length} machine{g.pjs.length > 1 ? "s" : ""}</small></div>
          <div className="ph-cg-pj">{g.pjs.map(p => <button key={p.pj} type="button" onClick={() => onOpen(p.pj)} title={"Ouvrir le passeport de " + p.pj + (p.kind === "monté" ? " (monté)" : "")} aria-label={"Ouvrir le passeport de " + p.pj}><PjPlate pj={p.pj} etat={p.legacy ? false : p.etat} /></button>)}</div></div>)}</div>}
        {comps.all > comps.length && <div className="ph-res"><span className="ph-none">et {comps.all - comps.length} autre{comps.all - comps.length > 1 ? "s" : ""} : précisez la recherche (ex. le modèle)</span></div>}
        {q.trim() && !found.length && !comps.length && <div className="ph-res"><span className="ph-none">Aucune machine ni composant</span></div>}
        <div className="ph-chips">{M.chips.map(c => <button key={c.l} type="button" className="ph-chip" onClick={() => onOpen(c.pj)} title={"Ouvrir " + c.pj}>{c.l}</button>)}</div>
      </div>
      <Feature list={M.featured} onOpen={onOpen} />
    </section>

    <div className="ph-kpis">
      {[{ l: "Machines en cours", n: M.k.open, s: M.k.ship + " expédiées · " + M.k.old + " avant l'ordo", p: M.total ? M.k.open / M.total : 0, c: st.production.ring },
        { l: "Configuration à modifier", n: M.k.diff, s: "installé ≠ nécessaire · " + M.k.diffM + " machine" + (M.k.diffM > 1 ? "s" : ""), p: M.k.open ? M.k.diffM / M.k.open : 0, c: T.red600, bad: M.k.diff > 0, go: onConf },
        { l: "Étapes clôturées", n: M.k.closed, s: "sur " + M.k.steps + " étapes des machines en cours", p: M.k.steps ? M.k.closed / M.k.steps : 0, c: T.amber500 },
        { l: "Fiches de lancement de fab", n: M.k.launched, s: "lancées sur " + M.k.open + " machines en cours", p: M.k.open ? M.k.launched / M.k.open : 0, c: T.emerald600 }].map((k, i) =>
        <button key={k.l} type="button" className="ph-card ph-kpi ph-rv" style={{ "--d": i * 70 + "ms" }} onClick={k.go} disabled={!k.go} title={k.go ? "Ouvrir Configurations du Parc Machines" : undefined}>
          <Ring p={k.p} color={k.c} /><span><span className="ph-kl">{k.l}</span><span className="ph-kv" style={k.bad ? { color: T.red600 } : undefined}><Count n={k.n} /></span><span className="ph-ks">{k.s}</span></span></button>)}
    </div>

    <div className="ph-mid">
      <section className="ph-card ph-rv" style={{ "--d": "280ms" }} aria-labelledby="ph-todo">
        <h3 id="ph-todo">À traiter <span className="ph-cnt">{M.todo.length}</span></h3>
        <p className="ph-sub">Ce qui bloque un passeport, du plus urgent au moins urgent · clic = le passeport de la machine</p>
        {FILTERS.length > 2 && <div style={{ margin: "12px 0 6px" }}><Segmented label="Filtrer ce qui est à traiter" value={f} onChange={setF} options={FILTERS} /></div>}
        <div className="ph-todo" key={f}>{todo.slice(0, 9).map((x, i) => <button key={x.key} type="button" className="ph-row" data-t={x.t} style={{ "--d": i * 40 + "ms" }} onClick={() => onOpen(x.pj)}>
          <i className="ph-sev" aria-hidden="true" /><PjPlate pj={x.pj} etat={x.etat} /><span className="ph-what">{x.what}<small>{x.sub}</small></span>
          <span className={"ph-pill ph-" + x.t}>{x.pill}</span><span className="ph-go" aria-hidden="true">›</span></button>)}
          {!todo.length && <p className="ph-sub" style={{ padding: "12px 0" }}>Rien à traiter : tous les passeports en cours sont à jour</p>}
          {todo.length > 9 && <p className="ph-sub">+ {todo.length - 9} autre{todo.length - 9 > 1 ? "s" : ""} : ouvrez les passeports par la recherche</p>}</div>
        <p className="ph-how">À traiter = élément de configuration « À modifier » ; RAI pas acceptée à moins de 30 jours du départ ; achat en retard (sauf étape Appro clôturée) ; fiche de lancement de fab pas lancée à moins de 14 jours de l'arrivée</p>
      </section>
      <div className="ph-side">
        <section className="ph-card ph-rv" style={{ "--d": "350ms" }} aria-labelledby="ph-rec">
          <h3 id="ph-rec">Ouverts récemment</h3><p className="ph-sub">Vos derniers passeports, sur ce poste · barre = étapes clôturées</p>
          {recent.length ? <div className="ph-recent">{recent.map(x => { const s = img(x.r.gamme), m = M.info[x.pj] || {};
            return <button key={x.pj} type="button" className="ph-rc" onClick={() => onOpen(x.pj)}>
              {s ? <img src={s} alt="" /> : <span className="ph-rc-ph" aria-hidden="true" />}<PjPlate pj={x.pj} etat={x.r.legacy ? false : x.r.etat} />
              <span className="ph-rc-n">{m.nom || "—"} · {ago(x.at)}</span><span className="ph-bar" aria-label={(m.closed || 0) + " étapes clôturées sur " + M.nSteps}><i style={{ transform: "scaleX(" + ((m.closed || 0) / M.nSteps) + ")" }} /></span></button>; })}</div>
            : <p className="ph-sub" style={{ padding: "10px 0" }}>Les passeports ouverts sur ce poste apparaîtront ici</p>}
        </section>
        <section className="ph-card ph-rv" style={{ "--d": "420ms" }} aria-labelledby="ph-conf">
          <h3 id="ph-conf">Conformité du parc</h3><p className="ph-sub">Éléments de configuration des {M.k.open} machines en cours</p>
          <div className="ph-dn"><Donut parts={[{ k: "ok", n: M.conf.ok, c: T.emerald600 }, { k: "diff", n: M.conf.diff, c: T.red600 }, { k: "undef", n: M.conf.undef, c: T.ink500 }]} />
            <div className="ph-lg">{[["Conformes", M.conf.ok, T.emerald600], ["À modifier", M.conf.diff, T.red600], ["À définir", M.conf.undef, T.ink500]].map(([l, n, c]) =>
              <span key={l}><i style={{ background: c }} aria-hidden="true" />{l}<b>{M.conf.all ? Math.round(n / M.conf.all * 100) : 0} %</b></span>)}
              {onConf && <button type="button" className="ph-link" onClick={onConf}>Ouvrir Configurations du Parc Machines ›</button>}</div></div>
          <p className="ph-how">Conforme = installé égal au nécessaire (fiche de lancement de fab, configuration voulue ou référence de la gamme) ; à définir = nécessaire encore inconnu</p>
        </section>
      </div>
    </div>

    <section className="ph-card ph-rv" style={{ "--d": "490ms" }} aria-labelledby="ph-flow">
      <h3 id="ph-flow">Le parc, étape par étape</h3><p className="ph-sub">Chaque machine à sa place dans la vie du passeport</p>
      <div className="ph-flow"><div className="ph-rail" aria-hidden="true"><i /></div>
        {COLS.map(([k, l, c]) => { const L = M.cols[k] || []; return <div key={k} className="ph-col" style={{ "--c": c }}>
          <h4><span className="ph-bul" aria-hidden="true" />{l}<em><Count n={L.length} /></em></h4>
          {L.slice(0, k === "ship" || k === "old" ? 2 : 4).map(x => <button key={x.pj} type="button" className="ph-m" onClick={() => onOpen(x.pj)}>
            <PjPlate pj={x.pj} etat={x.legacy ? false : x.etat} /><span>{(M.info[x.pj] || {}).nom || ""}</span>{M.flag.has(x.pj) && <b>à traiter</b>}</button>)}
          {L.length > (k === "ship" || k === "old" ? 2 : 4) && <span className="ph-more">+ {L.length - (k === "ship" || k === "old" ? 2 : 4)} autres</span>}
        </div>; })}
      </div>
    </section>
  </div>;
}
