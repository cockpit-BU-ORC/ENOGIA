// v446 (« GO pour la boucle du réel vers le Planificateur ») : durées constatées sur les machines expédiées, par gamme, pour corriger
// les modèles. Les dates sont celles du planning publié à l'expédition : début de production, début et fin des tests, fin du packing.
//   production = du début de production à la veille des tests ; tests = du début à la fin des tests ; packing = du lendemain des tests
//   à la fin du packing — en jours ouvrés (lundi à vendredi ; les fermetures de l'atelier ne sont pas retirées).
// La médiane est retenue : une machine restée bloquée ne tire pas le modèle. Logique pure.
const D = v => { if (!v) return null; const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v instanceof Date ? v.toISOString() : String(v)); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; };
// jours ouvrés de a (inclus) à b (inclus) ; 0 si b est avant a
export function workDays(a, b) {
  const x = D(a), y = D(b); if (!x || !y) return null; let n = 0;
  for (const d = new Date(x); d <= y; d.setUTCDate(d.getUTCDate() + 1)) { const w = d.getUTCDay(); if (w !== 0 && w !== 6) n++; }
  return n;
}
const next = (v, k) => { const d = D(v); if (!d) return null; d.setUTCDate(d.getUTCDate() + k); return d; };
const median = L => { const s = L.slice().sort((p, q) => p - q), m = Math.floor(s.length / 2); return s.length ? Math.round(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : null; };

export function realOfRow(r) {
  return { production: r.debutProd && r.tests ? workDays(r.debutProd, next(r.tests, -1)) : null, tests: r.tests && r.testsFin ? workDays(r.tests, r.testsFin) : null,
    finProd: r.testsFin && r.finProd ? workDays(next(r.testsFin, 1), r.finProd) : null };
}
// { [gamme]: { n, production, tests, finProd } } — n = machines expédiées de la gamme ; une étape sans date est ignorée
export function realByGamme(rows) {
  const by = {};
  (rows || []).forEach(r => { if (!r || r.etat !== "SHIPPED" || !r.gamme) return; const d = realOfRow(r), g = (by[r.gamme] = by[r.gamme] || { n: 0, production: [], tests: [], finProd: [] });
    g.n++; ["production", "tests", "finProd"].forEach(k => { if (d[k] != null && d[k] > 0) g[k].push(d[k]); }); });
  return Object.fromEntries(Object.entries(by).map(([g, x]) => [g, { n: x.n, production: median(x.production), tests: median(x.tests), finProd: median(x.finProd) }]));
}
