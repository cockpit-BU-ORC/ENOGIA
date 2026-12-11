// v825 (demandé : « mesurons » la lenteur du site sur les vraies données) : relevé des gels (tâches longues > 50 ms) de tout le site,
// rangés par page et par action (clic, défilement, clavier, ouverture de page, données reçues). Rien n'est envoyé : le relevé reste
// dans ce navigateur (localStorage), le propriétaire le copie et le transmet s'il veut.
export const SPEED_KEY = "enogia_mesure", SPEED_LOG_KEY = "enogia_mesure_log";
const WORST = 25;

export const emptySpeedLog = (at = Date.now()) => ({ since: at, pages: {}, worst: [] });

// ajoute un gel { page, act, ms, at } ; renvoie le relevé (même objet, modifié)
export function addFreeze(log, f) {
  const p = log.pages[f.page] || (log.pages[f.page] = { n: 0, ms: 0, max: 0, acts: {} });
  p.n += 1; p.ms += f.ms; p.max = Math.max(p.max, f.ms);
  const a = p.acts[f.act] || (p.acts[f.act] = { n: 0, ms: 0 }); a.n += 1; a.ms += f.ms;
  log.worst.push({ page: f.page, act: f.act, ms: f.ms, at: f.at }); log.worst.sort((x, y) => y.ms - x.ms); if (log.worst.length > WORST) log.worst.length = WORST;
  return log;
}

// pages triées du plus lent au plus rapide (temps gelé cumulé)
export const speedPages = log => Object.entries(log.pages || {}).map(([page, p]) => ({ page, ...p })).sort((a, b) => b.ms - a.ms);
export const speedTotal = log => speedPages(log).reduce((s, p) => ({ n: s.n + p.n, ms: s.ms + p.ms }), { n: 0, ms: 0 });
const sec = ms => (ms / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " s";

export function speedText(log, now = Date.now(), ua = "") {
  const tot = speedTotal(log), mins = Math.max(1, Math.round((now - log.since) / 60000));
  const out = ["Relevé de vitesse du Cockpit — " + new Date(now).toLocaleString("fr-FR") + " — " + mins + " min de mesure" + (ua ? " — " + ua : ""),
    "Gels (le site ne répond plus pendant plus de 50 ms) : " + tot.n + ", " + sec(tot.ms) + " en tout", "", "Par page (du plus lent au plus rapide) :"];
  speedPages(log).forEach(p => {
    out.push("  " + p.page + " : " + p.n + " gel" + (p.n > 1 ? "s" : "") + ", " + sec(p.ms) + ", le plus long " + p.max + " ms");
    Object.entries(p.acts).sort((a, b) => b[1].ms - a[1].ms).slice(0, 5).forEach(([act, a]) => out.push("      " + act + " : " + a.n + " × , " + sec(a.ms)));
  });
  out.push("", "Les plus longs :");
  (log.worst || []).forEach(w => out.push("  " + w.ms + " ms · " + w.page + " · " + w.act + " · " + new Date(w.at).toLocaleTimeString("fr-FR")));
  return out.join("\n");
}
