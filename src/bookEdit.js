// v731 (maquette maquettes-design/v733-livret-editeur.html, point A validé : « Modifier sur place ») : modifications du livret de
// configuration (planning/testbook) dans le site, sans repasser par le Word. Fonctions pures : chaque appel rend un nouveau livret.
// L'identifiant d'une étape ne change jamais (renommée ou déplacée), pour garder les réponses déjà saisies sur les PJ (rows[id]).
// Blocs : { t: "p", text, list?, cap?, warn? } · { t: "table", rows: [{ c: [cellules] }] } · { t: "img", src }.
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
export const blockOf = kind => kind === "table" ? { t: "table", rows: [{ c: ["Paramètre", "Valeur"] }, { c: ["", ""] }] }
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

// Avant l'enregistrement : textes vides retirés, étapes sans titre nommées, chapitres vides gardés seulement s'ils ont un titre
export function cleanBook(book) {
  const b = clone(book);
  b.chapters = b.chapters.map(c => ({ ...c, title: (c.title || "").trim() || "Sans titre", steps: c.steps.map(s => ({ ...s, title: (s.title || "").trim() || "Sans titre",
    blocks: s.blocks.filter(x => x.t !== "p" || (x.text || "").trim()).map(x => (x.t === "p" ? { ...x, text: x.text.replace(/\s+$/, "") } : x)) })) }));
  return b;
}
export const sameBook = (a, b) => JSON.stringify((a && a.chapters) || []) === JSON.stringify((b && b.chapters) || []);
