// v581 — Production ORC, lot 4c : cartographie de la chaîne de valeur (VSM) de l'app « Checklist Montage » (index.html l. 5586-5935),
// logique pure et testée. Étapes, flux parallèles et flux d'information viennent de la référence (VSM_STEPS, VSM_PAR, VSM_IFLOWS).
// Écarts voulus : les valeurs modifiées sont enregistrées (orc_planConfig/vsm, l'origine les perdait au rechargement) ; l'analyse des
// goulots est vraiment triée (l'origine oubliait la clé de tri et gardait l'ordre du flux).
export const vsmFmt = m => { m = +m || 0; if (m <= 0) return "-"; if (m < 60) return Math.round(m) + " min"; if (m < 1440) return String(Math.round(m / 6) / 10).replace(".", ",") + " h"; return String(Math.round(m / 144) / 10).replace(".", ",") + " j"; };
export const FIELDS = ["tc", "ta", "op", "qual", "va"];
// étapes de la référence + valeurs enregistrées ({ steps: { id: { tc, ta, op, qual, va } } })
export function vsmSteps(ref, saved) { const base = (ref && Array.isArray(ref.VSM_STEPS) && ref.VSM_STEPS) || [], o = (saved && saved.steps) || {};
  return base.map(s => { const x = o[s.id] || {}; const r = { ...s }; FIELDS.forEach(k => { if (x[k] != null) r[k] = x[k]; }); return r; }); }
export const parOf = ref => (ref && Array.isArray(ref.VSM_PAR) && ref.VSM_PAR) || [];
export const iflowsOf = ref => (ref && Array.isArray(ref.VSM_IFLOWS) && ref.VSM_IFLOWS) || [];
export const LAST = "clie2"; // client final (réception et mise en service)
// lead time = étapes en série (temps de cycle + attente) + la plus longue des branches parallèles
export function vsmKpis(steps, par) {
  const main = steps.filter(s => !par.includes(s.id) && s.id !== LAST), P = steps.filter(s => par.includes(s.id));
  const lt = main.reduce((a, s) => a + s.tc + s.ta, 0) + (P.length ? Math.max(...P.map(s => s.tc + s.ta)) : 0);
  const vaTC = [...main, ...P].filter(s => s.va).reduce((a, s) => a + s.tc, 0), actv = [...main, ...P].filter(s => s.type !== "ext");
  return { lt, vaTC, nva: lt - vaTC, ratio: lt > 0 ? Math.round(vaTC / lt * 100) : 0, avgQ: actv.length ? Math.round(actv.reduce((a, s) => a + s.qual, 0) / actv.length * 10) / 10 : 0, ta: main.reduce((a, s) => a + s.ta, 0) };
}
// score de goulot : temps de cycle 50 %, attente 30 %, non-qualité 20 % (relatifs au maximum) ; > 0,6 goulot, > 0,35 à surveiller
export function vsmScores(steps) { const all = steps.filter(s => s.type !== "ext" && s.id !== LAST); if (!all.length) return [];
  const mTC = Math.max(1, ...all.map(s => s.tc)), mTA = Math.max(1, ...all.map(s => s.ta));
  return all.map(s => { const sc = (s.tc / mTC) * 0.5 + (s.ta / mTA) * 0.3 + ((100 - s.qual) / 100) * 0.2; return { s, sc, tag: sc > 0.6 ? "bad" : sc > 0.35 ? "warn" : "ok", lbl: sc > 0.6 ? "Goulot" : sc > 0.35 ? "À surveiller" : "OK" }; })
    .sort((a, b) => b.sc - a.sc); }
export const isBottleneck = (scores, id) => { const x = scores.find(o => o.s.id === id); return !!(x && x.tag === "bad"); };
export function setStepPatch(saved, id, key, val) { const o = { ...((saved && saved.steps) || {}) }; o[id] = { ...(o[id] || {}), [key]: key === "va" ? !!val : (Math.max(0, parseFloat(val)) || 0) };
  if (key === "qual") o[id].qual = Math.min(100, o[id].qual); return { steps: o }; }
// disposition du dessin (mêmes mesures que l'origine) : 5 étapes avant, 2 branches parallèles, 5 étapes après, frise du lead time
export function vsmLayout(steps, par) {
  const BW = 112, BH = 54, GX = 58, PAD = 40, R1 = 95, R2 = 210, R3 = 295, TY = 405, ids = steps.map(s => s.id);
  const pi = ids.findIndex(id => par.includes(id)), before = ids.slice(0, pi < 0 ? ids.length : pi).filter(id => !par.includes(id)), after = pi < 0 ? [] : ids.slice(pi).filter(id => !par.includes(id));
  const xm = {}; before.forEach((id, i) => { xm[id] = PAD + i * (BW + GX); });
  const parX = PAD + before.length * (BW + GX); par.forEach(id => { xm[id] = parX; });
  const afterX = parX + (par.length ? BW + GX : 0); after.forEach((id, i) => { xm[id] = afterX + i * (BW + GX); });
  const lastX = after.length ? xm[after[after.length - 1]] : before.length ? xm[before[before.length - 1]] : PAD;
  const rows = {}; par.forEach((id, i) => { rows[id] = i ? R3 : R2; });
  return { BW, BH, GX, PAD, R1, R2, R3, TY, before, after, xm, parX, rows, W: lastX + BW + PAD, H: TY + 70 };
}
// frise : attente puis temps de cycle de chaque étape en série (+ la première branche parallèle), à l'échelle du lead time
export function vsmTimeline(steps, par, k, width) { let cx = 0; const out = [], tot = k.lt || 1;
  steps.filter(s => s.id !== LAST && s.type !== "ext" && !par.slice(1).includes(s.id)).forEach(s => {
    const w = s.ta > 0 ? Math.max(s.ta / tot * width * 0.72, 3) : 0, c = s.tc > 0 ? Math.max(s.tc / tot * width * 0.72, 3) : 0;
    if (w) { out.push({ x: cx, w, kind: "wait", s }); cx += w; } if (c) { out.push({ x: cx, w: c, kind: s.va ? "va" : "nva", s }); cx += c; } });
  return { segs: out, end: cx }; }
