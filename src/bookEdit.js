// v731 (maquette maquettes-design/v733-livret-editeur.html, point A validé : « Modifier sur place ») : modifications du livret de
// configuration (planning/testbook) dans le site, sans repasser par le Word. Fonctions pures : chaque appel rend un nouveau livret.
// L'identifiant d'une étape ne change jamais (renommée ou déplacée), pour garder les réponses déjà saisies sur les PJ (rows[id]).
// Blocs : { t: "p", text, list?, cap?, warn? } · { t: "table", rows: [{ c: [cellules] }] } · { t: "img", src }.
// v741 (maquette v743 validée) : { t: "chart", title, unit, pts: [{ l, v }] } (graphique en barres) · { t: "check", label, expect } (validation
// de l'étape, OK / NOK avec la valeur lue) · { t: "sch", items: [{ id, k: "box" | "tag" | "txt", x, y, text }], links: [{ a, b }], bg } (schéma annoté,
// repère 1000 × 400).
const clone = b => ({ ...b, chapters: ((b && b.chapters) || []).map(c => ({ ...c, steps: c.steps.map(s => ({ ...s, blocks: s.blocks.slice() })) })) });
const ids = b => new Set(((b && b.chapters) || []).flatMap(c => [c.id, ...c.steps.map(s => s.id)]));
export const newId = (b, pre) => { const u = ids(b); let i = 1, id; do { id = pre + "-" + Date.now().toString(36) + (i > 1 ? "-" + i : ""); i++; } while (u.has(id)); return id; };
const find = (b, sid) => { for (const c of b.chapters) { const j = c.steps.findIndex(s => s.id === sid); if (j >= 0) return { c, j, s: c.steps[j] }; } return null; };
const swap = (a, i, k) => { if (i < 0 || k < 0 || i >= a.length || k >= a.length) return false; const x = a[i]; a[i] = a[k]; a[k] = x; return true; };

export function editStep(book, sid, fn) { const b = clone(book), f = find(b, sid); if (!f) return book; f.c.steps[f.j] = fn({ ...f.s, blocks: f.s.blocks.slice() }); return b; }
export const renameStep = (book, sid, title) => editStep(book, sid, s => ({ ...s, title }));
export const renameChap = (book, cid, title) => { const b = clone(book); b.chapters = b.chapters.map(c => (c.id === cid ? { ...c, title } : c)); return b; };

// Étapes : monter / descendre dans le chapitre, passer au chapitre voisin aux bords
export function moveStep(book, sid, dir) {
  const b = clone(book), ci = b.chapters.findIndex(c => c.steps.some(s => s.id === sid)); if (ci < 0) return book;
  const c = b.chapters[ci], j = c.steps.findIndex(s => s.id === sid);
  if (swap(c.steps, j, j + dir)) return b;
  const o = b.chapters[ci + dir]; if (!o) return book;
  const [s] = c.steps.splice(j, 1); if (dir < 0) o.steps.push(s); else o.steps.unshift(s);
  return b;
}
export function moveChap(book, cid, dir) { const b = clone(book), i = b.chapters.findIndex(c => c.id === cid); return swap(b.chapters, i, i + dir) ? b : book; }
export function addStep(book, cid, title = "Nouvelle étape") {
  const b = clone(book), c = b.chapters.find(x => x.id === cid); if (!c) return { book, id: null };
  const id = newId(b, "e"); c.steps.push({ id, title, path: [c.title], level: 2, blocks: [{ t: "p", text: "" }] }); return { book: b, id };
}
export function addChap(book, title = "Nouveau chapitre") {
  const b = clone(book), cid = newId(b, "c"); b.chapters.push({ id: cid, title, steps: [] });
  const r = addStep(b, cid, "Nouvelle étape"); return { book: r.book, id: r.id, chap: cid };
}
export function delStep(book, sid) { const b = clone(book); b.chapters.forEach(c => { c.steps = c.steps.filter(s => s.id !== sid); }); return b; }
export function delChap(book, cid) { const b = clone(book); b.chapters = b.chapters.filter(c => c.id !== cid); return b; }

// Blocs d'une étape
export const KINDS = [["text", "Texte"], ["list", "Instruction"], ["warn", "Attention"], ["cap", "Légende"]];
export const kindOf = x => (x.t !== "p" ? x.t : x.list ? "list" : x.warn ? "warn" : x.cap ? "cap" : "text");
export const blockOf = kind => kind === "chart" ? { t: "chart", title: "", unit: "", pts: [{ l: "P1", v: "" }, { l: "P2", v: "" }, { l: "P3", v: "" }] }
  : kind === "check" ? { t: "check", label: "", expect: "" }
  : kind === "sch" ? { t: "sch", items: [{ id: "b1", k: "box", x: 140, y: 170, text: "Élément 1" }, { id: "b2", k: "box", x: 560, y: 170, text: "Élément 2" }], links: [{ a: "b1", b: "b2" }] }
  : kind === "table" ? { t: "table", rows: [{ c: ["Paramètre", "Valeur"] }, { c: ["", ""] }] }
  : kind === "warn" ? { t: "p", text: "Attention : ", warn: true } : { t: "p", text: "", ...(kind === "list" ? { list: true } : kind === "cap" ? { cap: true } : {}) };
export const setKind = (x, kind) => { const { list, cap, warn, ...rest } = x; return { ...rest, ...(kind === "list" ? { list: true } : kind === "warn" ? { warn: true } : kind === "cap" ? { cap: true } : {}) }; };
export const setBlock = (book, sid, i, patch) => editStep(book, sid, s => { s.blocks[i] = typeof patch === "function" ? patch(s.blocks[i]) : { ...s.blocks[i], ...patch }; return s; });
export const moveBlock = (book, sid, i, dir) => editStep(book, sid, s => { swap(s.blocks, i, i + dir); return s; });
export const delBlock = (book, sid, i) => editStep(book, sid, s => { s.blocks.splice(i, 1); return s; });
export const insBlock = (book, sid, at, x) => editStep(book, sid, s => { s.blocks.splice(at == null ? s.blocks.length : at, 0, x); return s; });

// Tableaux : une ligne = { c: [cellules] } (Firestore refuse les tableaux de tableaux)
const cellsOf = rw => (Array.isArray(rw) ? rw : (rw && rw.c) || []);
export const tableCell = (x, r, k, v) => ({ ...x, rows: x.rows.map((rw, i) => ({ c: cellsOf(rw).map((c, j) => (i === r && j === k ? v : c)) })) });
export const tableAddRow = x => { const w = Math.max(1, ...x.rows.map(r => cellsOf(r).length)); return { ...x, rows: [...x.rows.map(r => ({ c: cellsOf(r) })), { c: Array(w).fill("") }] }; };
export const tableAddCol = x => ({ ...x, rows: x.rows.map(r => ({ c: [...cellsOf(r), ""] })) });
export const tableDelRow = (x, r) => (x.rows.length > 1 ? { ...x, rows: x.rows.filter((_, i) => i !== r).map(rw => ({ c: cellsOf(rw) })) } : x);
export const tableDelCol = (x, k) => { const w = Math.max(...x.rows.map(r => cellsOf(r).length)); return w > 1 ? { ...x, rows: x.rows.map(r => ({ c: cellsOf(r).filter((_, j) => j !== k) })) } : x; };

// v741 : graphique (points { l, v })
export const chartPt = (x, i, patch) => ({ ...x, pts: x.pts.map((p, j) => (j === i ? { ...p, ...patch } : p)) });
export const chartAdd = x => ({ ...x, pts: [...x.pts, { l: "P" + (x.pts.length + 1), v: "" }] });
export const chartDel = (x, i) => (x.pts.length > 1 ? { ...x, pts: x.pts.filter((_, j) => j !== i) } : x);
export const chartMax = x => Math.max(0, ...((x && x.pts) || []).map(p => Number(String(p.v).replace(",", ".")) || 0));

// v741 : schéma annoté (éléments déplaçables dans un repère 1000 × 400, flèches entre deux éléments)
export const SCH_W = 1000, SCH_H = 400;
const clamp = (v, a, b) => Math.max(a, Math.min(b, Math.round(v)));
export function schAdd(x, k) {
  const items = (x.items || []).slice(), n = items.length, used = new Set(items.map(i => i.id)); let i = n + 1; while (used.has(k[0] + i)) i++;
  const text = k === "tag" ? String(items.filter(q => q.k === "tag").length + 1) : k === "txt" ? "Texte" : "Élément " + (items.filter(q => q.k === "box").length + 1);
  return { x: { ...x, items: [...items, { id: k[0] + i, k, x: 120 + (n * 90) % 700, y: 80 + (n * 60) % 240, text }] }, id: k[0] + i };
}
export const schMove = (x, id, px, py) => ({ ...x, items: x.items.map(i => (i.id === id ? { ...i, x: clamp(px, 0, SCH_W), y: clamp(py, 0, SCH_H) } : i)) });
export const schText = (x, id, text) => ({ ...x, items: x.items.map(i => (i.id === id ? { ...i, text } : i)) });
export const schDel = (x, id) => ({ ...x, items: x.items.filter(i => i.id !== id), links: (x.links || []).filter(l => l.a !== id && l.b !== id) });
// relier deux éléments : une deuxième fois sur la même paire retire la flèche
export function schLink(x, a, b) {
  if (!a || !b || a === b) return x; const L = x.links || [], has = L.some(l => (l.a === a && l.b === b) || (l.a === b && l.b === a));
  return { ...x, links: has ? L.filter(l => !((l.a === a && l.b === b) || (l.a === b && l.b === a))) : [...L, { a, b }] };
}
// la validation d'une étape (premier bloc « check »)
export const checkOf = step => ((step && step.blocks) || []).find(b => b.t === "check") || null;

// Avant l'enregistrement : textes vides retirés, étapes sans titre nommées, chapitres vides gardés seulement s'ils ont un titre
export function cleanBook(book) {
  const b = clone(book);
  b.chapters = b.chapters.map(c => ({ ...c, title: (c.title || "").trim() || "Sans titre", steps: c.steps.map(s => ({ ...s, title: (s.title || "").trim() || "Sans titre",
    blocks: s.blocks.filter(x => x.t !== "p" || (x.text || "").trim()).map(x => (x.t === "p" ? { ...x, text: x.text.replace(/\s+$/, "") } : x)) })) }));
  return b;
}
export const sameBook = (a, b) => JSON.stringify((a && a.chapters) || []) === JSON.stringify((b && b.chapters) || []) && !!(a && a.noNum) === !!(b && b.noNum);
// v796 : numéro d'une étape (« 2.1 ») ; vide pour toutes si le livret est réglé sans numéros (book.noNum)
export function stepNums(book) { const m = {}; ((book && book.chapters) || []).forEach((c, i) => c.steps.forEach((x, j) => { m[x.id] = book.noNum ? "" : (i + 1) + "." + (j + 1); })); return m; }
export const withNum = (n, t, sep = " ") => (n ? n + sep + t : t);
export const setNoNum = (book, off) => { const { noNum, ...rest } = book || {}; return off ? { ...rest, noNum: true } : rest; };
