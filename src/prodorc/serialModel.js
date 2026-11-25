// v582 — Production ORC, lot 5a : lecture du n° de série (index.html l. 6955-7090), partie logique et testée. Le texte lu sur la photo
// (OCR local, ou code-barres) est découpé en candidats, puis corrigé d'après les numéros déjà saisis pour ce composant (O/0, I/1, S/5,
// B/8…) et trié par ressemblance. La caméra et l'OCR sont des services du Cockpit (ui.SerialScan). Fichier du kit.
export const L2D = { O: "0", Q: "0", D: "0", I: "1", L: "1", T: "1", Z: "2", S: "5", B: "8", G: "6" }, D2L = { 0: "O", 1: "I", 2: "Z", 5: "S", 8: "B", 6: "G" };
// numéros déjà saisis pour ce composant, toutes machines confondues (gabarit lettres / chiffres et suggestions)
export function snHistory(sessions, compKey) { const set = new Set();
  (sessions || []).forEach(s => (s.steps || []).forEach(st => { const v = st.snData && st.snData[compKey]; if (v && String(v).trim().length > 3) set.add(String(v).trim().toUpperCase()); })); return [...set]; }
export function snFixWithHistory(c, hist) {
  const pool = [...new Set([...hist, ...hist.flatMap(h => h.split(" "))])], same = pool.filter(h => h.length === c.length); if (!same.length) return c;
  const ref = same[0]; let out = "";
  for (let i = 0; i < c.length; i++) { const ch = c[i], r = ref[i];
    if (/\d/.test(r) && L2D[ch]) out += L2D[ch]; else if (/[A-Z]/.test(r) && D2L[ch]) out += D2L[ch]; else if (/[-_/.# ]/.test(r) && /[^A-Z0-9]/.test(ch)) out += r; else out += ch; }
  return out;
}
export function lev(a, b) { const m = a.length, n = b.length; if (!m) return n; if (!n) return m; let p = [...Array(n + 1).keys()];
  for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; }
// candidats (8 au plus) : après « S/N », « SERIAL », « N° SÉRIE » d'abord, puis lignes et mots mêlant lettres et chiffres
export function snCandidates(text, hist = []) {
  const raw = String(text || "").toUpperCase().replace(/[‐–—]/g, "-"), score = {};
  const add = (t, s) => { t = t.replace(/\s+/g, " ").replace(/^[^A-Z0-9]+|[^A-Z0-9]+$/g, ""); if (t.length < 4 || t.length > 64 || !/\d/.test(t)) return; score[t] = (score[t] || 0) + s; };
  const kw = raw.match(/(?:S\/?N|SERIAL(?:\s*N[O0])?|N[O0°]\s*S[EÉ]RIE)[\s:.#-]*([A-Z0-9][A-Z0-9\-/._# ]{3,})/); if (kw) add(kw[1].trim(), 100);
  raw.split(/\n+/).forEach(line => { const l = line.replace(/[^A-Z0-9\-/._# ]/g, " ").trim(); if (l.length >= 6) add(l, 20 + Math.min(l.length, 30) / 3); });
  raw.split(/[\s\n]+/).forEach(tok => { const t = tok.replace(/[^A-Z0-9\-/._#]/g, ""); if (/^(SN|S\/N|SERIAL|TYPE|MODEL)$/.test(t)) return; add(t, (/[A-Z]/.test(t) && /\d/.test(t) ? 12 : 4) + Math.min(t.length, 16) / 2 + ((t.match(/[-_]/g) || []).length * 3)); });
  let list = Object.entries(score).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  if (hist.length) { list = list.map(c => snFixWithHistory(c, hist)); list.sort((a, b) => Math.min(...hist.map(h => lev(a, h))) - Math.min(...hist.map(h => lev(b, h)))); }
  return [...new Set(list)].slice(0, 8);
}
// numéros déjà vus proches d'un candidat (proposés sous le résultat)
export const snSimilar = (list, hist) => hist.filter(h => list.some(c => lev(c, h) <= Math.max(2, Math.round(h.length * 0.15))) && !list.includes(h)).slice(0, 3);
export const snClean = v => String(v || "").trim().toUpperCase().replace(/\s+/g, " ");
