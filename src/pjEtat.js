// v449 : état de chaque PJ, déposé par App à chaque lecture du planning, pour que la plaque commune (PjPlate) porte la couleur de
// l'état sans que chaque page la lui passe. Petit module sans dépendance.
let map = {};
export function setPjEtats(rows) { const m = {}; (rows || []).forEach(r => { if (r && r.pj) m[r.pj] = r.etat || ""; }); map = m; }
export const etatOfPj = pj => map[pj] || "";
