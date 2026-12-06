// v712 (audit V690, §7 n° 4 « Journal des modifications par PJ ») : qui a changé quoi, quand, au-delà du planning —
// passeport (configuration, étapes), RAI, fiche de lancement de fab, achats (lignes et commandes).
// Une entrée par rafale de saisie (les enregistrements d'un même PJ et d'une même source sont regroupés tant qu'on tape,
// puis écrits après PAUSE_MS sans saisie, ou quand on quitte la page). Les entrées vont dans la collection pjlog
// (beta_pjlog en bêta) : chacun crée les siennes (adresse = la sienne), personne ne les modifie ni ne les supprime
// (règles Firestore ; seul le propriétaire peut en supprimer). Les valeurs sont courtes : pas d'image, pas de signature en clair.
export const PAUSE_MS = 20000;
export const MAX_CH = 20;
export const SRC_LABEL = { passeport: "Passeport", rai: "RAI", fab: "Fiche de lancement de fab", achats: "Achats" };

const SKIP = new Set(["updatedAt", "updatedBy", "savedAt", "lastPj", "photos"]);
// libellés lisibles des clés les plus courantes (le reste garde son nom)
const LABELS = {
  cfg: "Configuration", closed: "Étapes clôturées", signs: "Signature", checks: "Validation", valid: "Rubrique validée", off: "Retiré",
  add: "Ajouté", links: "Machines liées", sn: "N° de série", notes: "Notes", inj: "Turbine", roue: "Roue", injecteur: "Injecteur", plugs: "Bouchages",
  elecSup: "Infos électriques", rows: "Points", st: "Statut", nm: "Désignation", com: "Commentaire", statut: "Statut", dateLivraison: "Livraison attendue",
  dateCommande: "Commande", numero: "N° de PO", designation: "Désignation", qte: "Quantité", fournisseur: "Fournisseur", poId: "PO", ref: "Référence",
};
const isObj = v => v && typeof v === "object" && !Array.isArray(v);
const short = v => {
  if (v == null || v === "") return "";
  if (typeof v === "boolean") return v ? "oui" : "non";
  let s = typeof v === "string" ? v : JSON.stringify(v);
  if (/^data:|^https?:\/\//.test(s)) return "(fichier)";
  s = s.replace(/\s+/g, " ").trim();
  return s.length > 80 ? s.slice(0, 79) + "…" : s;
};
// signature → « signée » (jamais l'adresse ni le nom recopiés dans le journal)
const signView = o => (isObj(o) ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v ? "signée" : ""])) : o);
function flat(o, pre, out, depth) {
  if (!isObj(o)) { out[pre] = short(o); return out; }
  Object.entries(o).forEach(([k, v]) => {
    if (SKIP.has(k)) return;
    const p = pre ? pre + "." + k : k;
    const w = k === "signs" ? signView(v) : v;
    if (isObj(w) && depth < 4) flat(w, p, out, depth + 1); else out[p] = short(w);
  });
  return out;
}
export const labelOf = path => path.split(".").map(k => LABELS[k] || k).join(" › ");

// changements entre deux états (objets quelconques) : [{ k: libellé, a: avant, b: après }], au plus MAX_CH, + n = nombre total
export function diffOf(before, after, prefix = "") {
  const A = flat(before || {}, "", {}, 0), B = flat(after || {}, "", {}, 0);
  const keys = [...new Set([...Object.keys(A), ...Object.keys(B)])].filter(k => (A[k] || "") !== (B[k] || "")).sort();
  const ch = keys.map(k => ({ k: (prefix ? prefix + " › " : "") + labelOf(k), a: A[k] || "", b: B[k] || "" }));
  return { ch: ch.slice(0, MAX_CH), n: ch.length };
}

// PJ d'une ligne d'achat (fiche machine d'Achats / Appro, comme approLines) ; d'une commande : PJ de ses lignes
export function achatsPjOfLine(doc, l) {
  if (!l) return "";
  const f = (doc && doc.projets && doc.projets[l.projetId]) || null;
  return String((f && (f.machine || f.projet)) || l.pj || "").trim();
}
export function achatsPjsOfPo(doc, poId) {
  return [...new Set(Object.values((doc && doc.lignes) || {}).filter(l => l && l.poId === poId).map(l => achatsPjOfLine(doc, l)).filter(Boolean))];
}
export const pjBase = pj => String(pj || "").split("-")[0];

// regroupement des saisies : add(clé, pj, src, avant, après, préfixe) garde le premier « avant » et le dernier « après »
// d'une rafale ; flush écrit (send) une entrée par clé qui a vraiment changé.
export function makeLogBuffer(send, who, pause = PAUSE_MS) {
  const pend = new Map();
  const flushKey = key => {
    const p = pend.get(key); if (!p) return; pend.delete(key); clearTimeout(p.timer);
    const d = diffOf(p.before, p.after, p.prefix); if (!d.n) return;
    const w = who() || {};
    send({ pj: p.pj, src: p.src, t: new Date().toISOString(), by: w.by || "", email: w.email || "", ch: d.ch, n: d.n });
  };
  const flush = () => [...pend.keys()].forEach(flushKey);
  const add = (key, pj, src, before, after, prefix) => {
    if (!pj) return;
    const p = pend.get(key);
    if (p) { clearTimeout(p.timer); p.after = after; }
    else pend.set(key, { pj, src, before, after, prefix });
    const q = pend.get(key); q.timer = setTimeout(() => flushKey(key), pause);
  };
  return { add, flush, size: () => pend.size };
}

// galerie : journal fictif (jamais Firestore)
let DEMO = null;
export const setPjLogDemo = list => { DEMO = list; };
export const pjLogDemo = () => DEMO;
