// v665 (demandé : « check mes mails pour l'attribution des turbines aux PJ, on pourra les mettre dans le cockpit. Si tu as des doutes
// prépare-moi un mode pour dire oui ou non. Ça permettra de mettre à jour les anciens projets ») :
// les rapports d'essai des turbines (« Cette turbine est attribuée au châssis PJ461-3 accompagnée de son injecteur EDP avec 3/11 bouchages »)
// sont relevés hors du site dans un fichier JSON (jamais dans le dépôt : vraies données). Le propriétaire le charge dans Besoins turbines ›
// « Attributions des mails » et répond oui / non ligne par ligne ; rien n'est écrit sans son « Oui ».
//   · oui : la turbine (Production turbines) reçoit besoin = « pj:PJ » ; absente du stock (ancienne turbine) = elle est créée, déjà livrée ;
//     PJ expédié = turbine marquée installée (date de départ du PJ) ; la fiche projet reçoit l'injecteur et les bouchages s'ils sont vides.
// Calculs purs, testés dans turbMailImport.test.js.
const U = v => String(v == null ? "" : v).trim().toUpperCase();
export const normPj = v => { const m = /PJ\s*0*(\d+)(?:\s*[-_]\s*(\d+))?/i.exec(String(v || "")); return m ? "PJ" + m[1] + (m[2] ? "-" + m[2] : "") : ""; };
export const gammeOfNum = num => (/^20/.test(U(num)) ? "20" : "100");
const isoOf = v => { const s = String(v || "").slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ""; };

// fichier relevé → lignes propres (n° de turbine obligatoire, une ligne par turbine : la plus récente gagne)
export function readMailAttribs(raw) {
  const L = Array.isArray(raw) ? raw : raw && Array.isArray(raw.turbines) ? raw.turbines : [];
  const by = new Map();
  L.forEach(x => {
    const num = U(x && x.num); if (!num) return;
    const it = { num, pj: normPj(x.pj), sav: U(x.sav), inj: String(x.inj || "").trim(), bouch: x.bouch == null || x.bouch === "" ? null : +x.bouch, ouv: x.ouv == null || x.ouv === "" ? null : +x.ouv,
      date: isoOf(x.date), conforme: x.conforme !== false, sure: x.sure === true, doute: String(x.doute || "").trim(), phrase: String(x.phrase || "").trim().slice(0, 300), thread: String(x.thread || "") };
    const o = by.get(num); if (!o || it.date >= o.date) by.set(num, it);
  });
  return [...by.values()].sort((a, b) => a.num.localeCompare(b.num, "fr", { numeric: true }));
}

const turbOf = (doc, num) => { const e = Object.entries((doc && doc.turbines) || {}).find(([, t]) => t && U(t.num) === U(num)); return e ? { id: e[0], t: e[1] } : null; };
const pjOfBesoin = b => (String(b || "").startsWith("pj:") ? String(b).slice(3) : "");

// état de chaque ligne face au site : fait (déjà ainsi), conflit (attribuée ailleurs dans le site), sans PJ, PJ inconnu, à faire
export function mailAttribState(doc, rows, it) {
  const tu = turbOf(doc, it.num), cur = tu ? pjOfBesoin(tu.t.besoin) : "", row = it.pj ? (rows || []).find(r => r && U(r.pj) === U(it.pj)) : null;
  const st = !it.pj ? "nopj" : tu && cur && U(cur) === U(it.pj) ? "fait" : tu && cur ? "conflit" : !row ? "inconnu" : "afaire";
  const tg = tu && tu.t.gamme ? (String(tu.t.gamme) === "20" ? "20" : "100") : gammeOfNum(it.num), rg = row && row.gamme ? (/^(20|40)/.test(String(row.gamme)) ? "20" : "100") : "", badG = !!rg && rg !== tg;
  const why = [];
  if (!it.sure) why.push(it.doute || "à confirmer");
  if (!it.conforme) why.push("turbine non conforme dans le rapport");
  if (st === "conflit") why.push("déjà attribuée à " + cur + " dans le site");
  if (badG) why.push("turbine " + tg + " kW, " + it.pj + " est un " + row.gamme);
  if (st === "inconnu") why.push(it.pj + " n'est pas dans le planning");
  if (!tu && it.pj) why.push("absente de Production turbines : elle sera créée");
  if (tu && tu.t.besoin && String(tu.t.besoin).startsWith("sav:")) why.push("réservée pour un besoin SAV dans le site");
  return { ...it, st, cur, exists: !!tu, row: row || null, shipped: !!(row && row.etat === "SHIPPED"), why, doubt: st !== "fait" && !!(!it.sure || !it.conforme || badG || st === "conflit" || st === "inconnu" || (tu && /^sav:/.test(String(tu.t.besoin || "")))) };
}
export const mailAttribStates = (doc, rows, list) => (list || []).map(it => mailAttribState(doc, rows, it));

// écritures d'un « Oui » : { writes: [{ c, id, data }], meta: { pj, patch } | null, msg }
export function mailAttribOps(doc, x, { meta = {}, today = "", newId = n => "mail_" + U(n).replace(/[^A-Z0-9]/g, "") } = {}) {
  if (!x || !x.pj) return { error: "Aucun PJ pour " + ((x && x.num) || "cette turbine") };
  const tu = turbOf(doc, x.num), day = x.date || today, besoin = "pj:" + x.pj;
  const t = tu ? { ...tu.t } : { num: x.num, gamme: gammeOfNum(x.num), step: "ok", livree: day, sortieOrc: day, source: "mail" };
  delete t.id; t.besoin = besoin; t.affaire = x.pj;
  if (x.inj && !t.injDemande) t.injDemande = x.inj + (x.bouch != null ? " · " + x.bouch + (x.ouv ? "/" + x.ouv : "") + " bouchages" : "");
  if (x.inj && !t.injRef) { t.injRef = x.inj; if (x.bouch != null) t.injB = x.bouch; } // v666 : lu par le passeport (injecteur monté)
  if (x.shipped && !t.installee) t.installee = isoOf(x.row && x.row.depart) || day;
  const patch = {};
  if (x.inj && !String(meta.turbInj || "").trim()) patch.turbInj = x.inj;
  if (x.bouch != null && meta.turbInjB == null) patch.turbInjB = x.bouch;
  return { writes: [{ c: "turbines", id: tu ? tu.id : newId(x.num), data: t }], meta: Object.keys(patch).length ? { pj: x.pj, patch } : null,
    msg: x.num + " attribuée à " + x.pj + (tu ? "" : " (ajoutée à Production turbines)") + (t.installee && !(tu && tu.t.installee) ? ", installée" : "") };
}
