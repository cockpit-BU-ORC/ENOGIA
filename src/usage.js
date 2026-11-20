// v444 (« GO pour la mesure de l'usage ») : quelles pages sont ouvertes, par quel poste, semaine par semaine — sans nom ni adresse.
// planning/usage = { w: { "2026-S47": { "cdp|table": 12, … } } } : une unité = une personne qui ouvre une page dans sa journée.
// Logique pure, sans React ni Firestore (l'écriture est dans useAppData.js).

// semaine ISO d'une date : « 2026-S47 »
export function weekKey(d = new Date()) {
  const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), n = x.getUTCDay() || 7;
  x.setUTCDate(x.getUTCDate() + 4 - n);
  const y0 = new Date(Date.UTC(x.getUTCFullYear(), 0, 1));
  return x.getUTCFullYear() + "-S" + String(Math.ceil(((x - y0) / 86400000 + 1) / 7)).padStart(2, "0");
}
export const usageField = (role, page) => String(role || "auto").replace(/[^a-z0-9]/gi, "") + "|" + String(page || "").replace(/[^a-z0-9.-]/gi, "");

// une seule écriture par page et par jour sur ce poste (sessionStorage : une « personne-jour », pas un clic)
export function shouldLog(page, store, day = new Date().toLocaleDateString("sv-SE")) {
  const k = "enogia_usage_" + day;
  try { const seen = JSON.parse(store.getItem(k) || "[]"); if (seen.includes(page)) return false; store.setItem(k, JSON.stringify([...seen, page])); return true; } catch (e) { return false; }
}

// Tableaux de lecture : les `n` dernières semaines connues, pages triées par total décroissant, puis le même total par poste
export function usageTable(doc, n = 8) {
  const W = (doc && doc.w) || {}, weeks = Object.keys(W).sort().slice(-n), pages = {}, roles = {};
  weeks.forEach((w, i) => Object.entries(W[w] || {}).forEach(([k, v]) => { const [role, page] = k.split("|"), c = +v || 0; if (!page || !c) return;
    const p = (pages[page] = pages[page] || { page, total: 0, perWeek: weeks.map(() => 0), byRole: {} });
    p.total += c; p.perWeek[i] += c; p.byRole[role] = (p.byRole[role] || 0) + c; roles[role] = (roles[role] || 0) + c; }));
  return { weeks, rows: Object.values(pages).sort((a, b) => b.total - a.total || a.page.localeCompare(b.page)), roles: Object.entries(roles).sort((a, b) => b[1] - a[1]).map(([role, total]) => ({ role, total })) };
}
