// v678 (maquette v678f-lancement-tuiles.html validée : « Oui, go ») : la fiche de lancement de fab en tuiles — ce qui sera installé sur la
// machine, lu dans la configuration machine, rangé en cinq grandes catégories ; une ligne = un « Valider ».
//   · Électricité (elec, pow, ctl, soft), Mécanique (turb, hyd, lub, cool, comp et toute catégorie ajoutée), Extra (sup : en plus de la
//     machine), Logistique (dep : départ, transport, emballage), Caisses atelier (état des lieux lu dans Production ORC, voir launchCaisse.js)
//   · une ligne bloque (ne se valide pas) quand sa valeur n'est pas définie, quand le monté diffère du nécessaire, ou quand la pièce arrive
//     après le début de la production ; une ligne validée dont la valeur change est « à revalider » (ancienne valeur montrée)
//   · toutes les lignes se retirent (L.off[id]) sans toucher à la configuration machine ; on en ajoute (L.lines[id] = { f, l, v, note, by, at })
// Données : planning/machines.launch[PJ] — checks[id] = { v, by, at } (validations), lines, off, go = { by, at } (lancée en production).
// Module pur (testé par launchTiles.test.js).

export const LT_GROUPS = [
  { id: "elec", l: "Électricité", icon: "lightning", fams: ["elec", "pow", "ctl", "soft"] },
  { id: "meca", l: "Mécanique", icon: "settings", fams: ["turb", "hyd", "lub", "cool", "comp"] },
  { id: "extra", l: "Extra", icon: "plus", fams: ["sup"] },
  { id: "log", l: "Logistique", icon: "truck", fams: ["dep"] },
  { id: "caisse", l: "Caisses atelier", icon: "box", fams: [] },
];
export const LT_FAM_LABEL = { sup: "En plus de la machine", dep: "Départ et transport", comp: "Composants", soft: "Logiciel et fiche" };
// idées de lignes à ajouter, par tuile
export const LT_IDEAS = {
  elec: ["Câble blindé CEM", "Presse-étoupes M25", "Bornier supplémentaire"],
  meca: ["Bride d'épreuve", "Manomètre étalonné", "Kit de joints"],
  extra: ["Armoire supplémentaire", "Skid de pompage", "Échangeur supplémentaire", "Kit de pièces de rechange"],
  log: ["Emballage", "Conteneur", "Grue au déchargement", "Documents de transport", "Assurance"],
};
const has = v => v != null && String(v).trim() !== "";
const fdd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) : "");
export const groupOfFam = fid => (LT_GROUPS.find(g => g.fams.includes(fid)) || LT_GROUPS[1]).id;

// état de la pièce d'un élément acheté (Achats / Appro, par scope) : livré, attendu le, à commander
export function partOf(scopes, el) {
  if (!el || !el.achat || !el.scope) return null;
  const a = (scopes || {})[String(el.scope).toUpperCase()]; if (!a || !a.lines) return null;
  if (a.livre === a.lines) return { k: "livre" };
  if (a.cmd > 0 || a.due) return { k: "cmd", d: a.due || "", po: (a.pos || [])[0] || "" };
  if (a.apasser > 0) return { k: "apasser" };
  return null;
}
export const partText = (p, need) => !p ? "" : p.k === "livre" ? "livré" : p.k === "apasser" ? "à commander" : (p.d ? "attendu le " + fdd(p.d) : "commandé") + (need ? " · besoin le " + fdd(need) : "");
const SRC = { cfg: "configuration machine", ref: "configuration machine", fab: "fiche de lancement de fab" };

// lignes de base : la configuration machine (mVals de PassportBook), l'armoire supplémentaire, le départ et les exigences du client
export function baseLines({ mVals, L, r, supOn, scopes, elements }) {
  const els = Object.fromEntries((elements || []).map(e => [e.id, e])), need = (r && r.debutProd) || "", out = [];
  (mVals || []).forEach(m => { const st = (m.x && m.x.st) || {}, c = m.c || {}; if (st.state === "na") return;
    const v = st.state === "undef" ? "" : String(st.act || st.need || "");
    out.push({ id: "c:" + String(c.k).replace(/\./g, "_"), f: c.fid, fl: c.fam, fc: c.fcolor, l: c.l, v, src: st.needSrc === "live" ? st.needLive || "autre page du site" : st.actSrc && st.actSet ? st.actSrc : SRC[st.needSrc] || "configuration machine",
      diff: st.state === "diff" ? st.need : "", part: partOf(scopes, els[c.el]), need, undef: "à définir dans la configuration machine" }); });
  const sup = (L && L.elecSup) || {};
  if (supOn && !(mVals || []).some(m => m.c && m.c.sup)) out.push({ id: "x:armSup", f: "sup", l: "Armoire supplémentaire", v: ["neutre", "freq", "tension"].map(k => sup[k]).filter(has).join(" · ") || "Oui", src: "fiche de lancement de fab", need });
  out.push({ id: "x:depart", f: "dep", l: "Départ", v: r && r.depart ? "le " + fdd(r.depart) + "/" + String(r.depart).slice(0, 4) : "", src: "planning", undef: "pas encore de date de départ dans le planning" });
  const cl = ((L && L.txt) || {}).client; if (has(cl)) out.push({ id: "x:client", f: "dep", l: "Exigences du client", v: String(cl), src: "fiche de lancement de fab" });
  return out;
}
// toutes les lignes de la fiche avec leur état : ok (validée et inchangée), blk (raison du blocage), changed (à revalider)
export function launchLines(base, L) {
  const off = (L && L.off) || {}, chk = (L && L.checks) || {}, added = Object.entries((L && L.lines) || {}).filter(([, x]) => x && has(x.l))
    .sort((a, b) => String(a[1].at || "").localeCompare(String(b[1].at || ""))).map(([id, x]) => ({ id: "m:" + id, key: id, f: x.f || "comp", l: x.l, v: has(x.v) ? String(x.v) : "—", note: x.note || "", src: x.f === "sup" || x.f === "dep" ? "élément du projet" : "ajoutée à la fiche", manual: true, by: x.by || "", at: x.at || "" }));
  return [...(base || []), ...added].filter(x => !off[x.id]).map(x => {
    const late = x.part && x.part.k === "cmd" && x.part.d && x.need && x.part.d > x.need;
    const blk = !has(x.v) ? x.undef || "à définir" : x.diff ? "monté « " + x.v + " », nécessaire « " + x.diff + " » : à reprendre dans la configuration machine" : late ? "arrive le " + fdd(x.part.d) + ", besoin le " + fdd(x.need) : "";
    const o = chk[x.id], changed = !!o && !blk && String(o.v) !== String(x.v);
    return { ...x, g: groupOfFam(x.f), blk, ok: !!o && !changed && !blk, changed, check: o || null };
  });
}
// compte d'une tuile ; caisse = { seen, late, fill, miss } (launchCaisse.js) ou null (pas lue)
export function tileStats(lines, caisse) {
  const out = {};
  LT_GROUPS.forEach(g => { if (g.id === "caisse") return; const G = lines.filter(x => x.g === g.id); out[g.id] = { n: G.length, ok: G.filter(x => x.ok).length, bad: G.filter(x => x.blk).length, chg: G.filter(x => x.changed).length }; });
  const c = caisse || {};
  out.caisse = { n: 1, ok: c.seen && !c.late ? 1 : 0, bad: c.late ? 1 : 0, chg: c.changed ? 1 : 0, fill: c.fill || 0, miss: c.miss || 0, none: !caisse };
  const tot = Object.values(out).reduce((a, s) => a + s.n, 0), ok = Object.values(out).reduce((a, s) => a + s.ok, 0), bad = Object.values(out).reduce((a, s) => a + s.bad, 0), chg = Object.values(out).reduce((a, s) => a + s.chg, 0);
  return { by: out, tot, ok, bad, chg, done: tot > 0 && ok === tot };
}
// familles d'une tuile dans l'ordre des lignes (catégories réglées dans le passeport + Extra / Logistique)
export function famsOf(group, lines) {
  const seen = [], g = LT_GROUPS.find(x => x.id === group) || {};
  lines.filter(x => x.g === group).forEach(x => { if (!seen.some(f => f.id === x.f)) seen.push({ id: x.f, l: x.fl || LT_FAM_LABEL[x.f] || x.f, c: x.fc || "" }); });
  (g.fams || []).filter(f => f === "sup" || f === "dep").forEach(f => { if (!seen.some(s => s.id === f)) seen.push({ id: f, l: LT_FAM_LABEL[f], c: "" }); });
  return seen;
}
