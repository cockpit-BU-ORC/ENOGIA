// v640 (demandé : « toujours lent sur la vraie page, ajoute le relevé des temps ») : relevé des temps d'une page, sans dépendance.
// probeStart() remet le relevé à zéro (ouverture de la page) ; probe(étape, durée, détail) note une étape ; les « tâches longues » du
// navigateur (> 50 ms, ce que l'utilisateur ressent comme un gel) sont relevées tant que le relevé est ouvert.
// Rien n'est envoyé nulle part : le relevé reste dans la page, l'utilisateur le copie s'il veut le transmettre.
const R = { t0: 0, steps: [], long: [], obs: null, label: "" };
const MAX = 120;
const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export function probeStart(label) {
  R.t0 = now(); R.steps = []; R.long = []; R.label = label || "";
  if (!R.obs && typeof PerformanceObserver !== "undefined") {
    try { R.obs = new PerformanceObserver(l => l.getEntries().forEach(e => { R.long.push({ at: Math.round(e.startTime - R.t0), ms: Math.round(e.duration) }); if (R.long.length > MAX) R.long.shift(); })); R.obs.observe({ type: "longtask", buffered: false }); }
    catch (e) { R.obs = null; /* navigateur sans relevé des tâches longues */ }
  }
}
export function probe(name, ms, extra) {
  R.steps.push({ name, at: Math.round(now() - R.t0), ms: ms == null ? null : Math.round(ms), extra: extra == null ? "" : String(extra) });
  if (R.steps.length > MAX) R.steps.shift();
}
export function probeTime(name, fn, extra) { const t = now(), r = fn(); probe(name, now() - t, typeof extra === "function" ? extra(r) : extra); return r; }
export const probeSnapshot = () => ({ label: R.label, steps: [...R.steps], long: [...R.long], since: Math.round(now() - R.t0) });
// texte à copier (relevé à transmettre)
export function probeText() {
  const s = probeSnapshot(), tot = s.long.reduce((a, x) => a + x.ms, 0);
  return ["Relevé des temps — " + s.label + " — " + new Date().toLocaleString("fr-FR") + " — navigateur : " + (typeof navigator !== "undefined" ? navigator.userAgent : ""),
    "Étapes (à = ms depuis l'ouverture ; durée en ms) :",
    ...s.steps.map(x => "  à " + x.at + " · " + x.name + (x.ms != null ? " · " + x.ms + " ms" : "") + (x.extra ? " · " + x.extra : "")),
    "Gels (tâches longues > 50 ms) : " + s.long.length + ", total " + tot + " ms",
    ...s.long.map(x => "  à " + x.at + " · " + x.ms + " ms")].join("\n");
}
