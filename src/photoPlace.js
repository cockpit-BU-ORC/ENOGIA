// v672 (demandé : « lier le S/N aux photos pour pré-positionner les photos en fonction des S/N, et une recherche en marquant le nom du
// composant qui me propose un emplacement ») : où ranger une photo importée dans la RAI.
//   · placeBySn : un S/N lu sur la plaque (OCR, code-barres) ou écrit dans le nom du fichier → le composant qui porte ce S/N
//   · placeByName : le nom du fichier cite un composant (« pompe », « turbine »…) → ce point
//   · searchPoints : la recherche « nom du composant » → les emplacements proposés, du plus proche au moins proche
import { lev } from "./prodorc/serialModel";

const fold = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export const normSn = s => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const words = s => fold(s).split(/[^a-z0-9]+/).filter(w => w.length >= 3);

// known = [{ id, sn }] ; cands = textes lus (ou nom de fichier) ; renvoie { id, sn } du composant reconnu, sinon null
export function placeBySn(cands, known) {
  const K = (known || []).map(k => ({ ...k, n: normSn(k.sn) })).filter(k => k.n.length >= 4);
  if (!K.length) return null;
  const C = (cands || []).map(normSn).filter(c => c.length >= 4);
  for (const c of C) { const k = K.find(k => k.n === c); if (k) return { id: k.id, sn: k.sn }; }
  for (const c of C) { const k = K.find(k => k.n.length >= 6 && c.includes(k.n)); if (k) return { id: k.id, sn: k.sn }; }
  for (const c of C) { const k = K.find(k => k.n.length >= 6 && Math.abs(c.length - k.n.length) <= 1 && lev(c, k.n) <= 1); if (k) return { id: k.id, sn: k.sn }; }
  return null;
}

// points = [{ id, label, group }] ; q = texte tapé ; renvoie les points dont le libellé contient tous les mots tapés (début de mot d'abord)
export function searchPoints(q, points, max = 6) {
  const Q = fold(q).split(/[^a-z0-9]+/).filter(Boolean);
  if (!Q.length) return [];
  return (points || []).map(p => { const hay = fold((p.group ? p.group + " " : "") + p.label), W = hay.split(/[^a-z0-9]+/);
    if (!Q.every(w => hay.includes(w))) return null;
    return { p, s: Q.reduce((m, w) => m + (W.some(x => x === w) ? 3 : W.some(x => x.startsWith(w)) ? 2 : 1), 0) - hay.length / 200 }; })
    .filter(Boolean).sort((a, b) => b.s - a.s).slice(0, max).map(x => x.p);
}

// le nom du fichier cite un composant : le point dont le plus de mots (≥ 3 lettres) se retrouvent dans le nom ; « IMG-2025… » ne donne rien
export function placeByName(fileName, points) {
  const F = new Set(words(String(fileName || "").replace(/\.[a-z0-9]+$/i, "")).filter(w => !/^\d+$/.test(w) && !/^(img|wa\d*|dsc|pxl|jpg|jpeg|photo|image)$/.test(w)));
  if (!F.size) return null;
  let best = null, bs = 0;
  (points || []).forEach(p => { const W = words(p.label), n = W.filter(w => F.has(w)).length; if (n && n / W.length > bs) { bs = n / W.length; best = p; } });
  return best && bs >= 0.5 ? best : null;
}
