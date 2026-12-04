// v697 (retours du SAV : « préparation d'intervention → ajouter le feuillet d'intervention » ; réponse : « avoir les champs dans l'outil Cockpit
// et pouvoir l'exporter ») : champs du feuillet saisis dans l'intervention (i.fe) et page imprimable (PDF par « Imprimer » du navigateur).
// Chaque valeur est échappée (règle V354). Module pur, testé par savSheet.test.js.
export const SHEET_FIELDS = [
  ["site", "Adresse du site", "Adresse complète, bâtiment, point de rendez-vous"],
  ["contact", "Contact sur site", "Nom, fonction, téléphone"],
  ["acces", "Horaires et accès", "Horaires d'ouverture, badge, accueil, stationnement"],
  ["securite", "Sécurité et EPI", "Plan de prévention, permis, consignes, EPI à prévoir"],
  ["materiel", "Matériel et pièces à emporter", "Outillage, pièces de rechange, consommables"],
  ["travaux", "Travaux prévus", "Ce qui doit être fait sur site"],
  ["realises", "Travaux réalisés", "À remplir pendant ou après l'intervention"],
  ["obs", "Observations et réserves du client", "Remarques, réserves, suites à donner"],
];
const x = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fdl = s => (s ? String(s).slice(8, 10) + "/" + String(s).slice(5, 7) + "/" + String(s).slice(0, 4) : "");
// nombre de champs remplis du feuillet
export const sheetFilled = i => SHEET_FIELDS.filter(([k]) => String(((i && i.fe) || {})[k] || (k === "travaux" ? (i && i.obj) || "" : "")).trim()).length;

export function sheetHtml({ id, i, nom, prepItems, site }) {
  const fe = (i && i.fe) || {}, team = [i.resp, ...(i.who || [])].filter(Boolean), prep = new Set(i.prep || []);
  const val = k => fe[k] || (k === "travaux" ? i.obj || "" : "");
  const box = ([k, l]) => '<section><h3>' + x(l) + '</h3><div class="v">' + (val(k) ? x(val(k)).replace(/\n/g, "<br>") : '<span class="empty">&nbsp;</span>') + "</div></section>";
  return "<!DOCTYPE html><html lang=\"fr\"><head><meta charset=\"utf-8\"><title>Feuillet d'intervention " + x(id) + "</title><style>"
    + "body{font-family:Satoshi,Arial,sans-serif;color:#1c2230;margin:0;padding:28px 32px;font-size:12.5px}header{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #1B2A55;padding-bottom:10px;margin-bottom:14px}"
    + "h1{font-size:21px;margin:0;font-weight:600}h2{font-size:13px;margin:16px 0 6px;font-weight:600;color:#1B2A55}h3{font-size:11.5px;margin:0 0 4px;font-weight:600;color:#4a5468}.id{font-family:monospace;font-size:13px;font-weight:600}"
    + "table{border-collapse:collapse;width:100%}td{border:1px solid #cfd5df;padding:5px 8px;vertical-align:top}td.l{width:24%;color:#4a5468;font-weight:600;background:#f3f5f8}"
    + "section{border:1px solid #cfd5df;border-radius:6px;padding:7px 9px;margin-bottom:8px;break-inside:avoid}.v{min-height:30px;white-space:normal}.empty{display:block;min-height:34px}"
    + "ul{margin:0;padding:0;list-style:none;columns:2}li{margin:2px 0}.sig{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:14px}.sig div{border:1px solid #cfd5df;border-radius:6px;height:78px;padding:6px 9px;color:#4a5468;font-weight:600}"
    + "footer{margin-top:16px;font-size:10.5px;color:#6b7486}@page{size:A4;margin:12mm}@media print{body{padding:0}}</style></head><body>"
    + "<header><div><div class=\"id\">" + x(id) + "</div><h1>Feuillet d'intervention</h1></div><div style=\"text-align:right\"><b>" + x(i.pj || "") + "</b><br>" + x(nom || "") + "</div></header>"
    + "<table><tr><td class=\"l\">Type</td><td>" + x(i.type || "") + "</td><td class=\"l\">Ticket</td><td>" + x(i.tk || "—") + "</td></tr>"
    + "<tr><td class=\"l\">Arrivée sur site</td><td>" + x(fdl(i.a) || "à planifier") + "</td><td class=\"l\">Départ du site</td><td>" + x(fdl(i.b) || "") + "</td></tr>"
    + "<tr><td class=\"l\">Équipe</td><td colspan=\"3\">" + x(team.join(", ") || "à affecter") + "</td></tr>"
    + "<tr><td class=\"l\">Objectif</td><td colspan=\"3\">" + x(i.obj || "") + "</td></tr></table>"
    + "<h2>Préparation</h2><ul>" + (prepItems || []).map(p => "<li>" + (prep.has(p) ? "☑" : "☐") + " " + x(p) + "</li>").join("") + "</ul>"
    + "<h2>Sur site</h2>" + SHEET_FIELDS.map(box).join("")
    + "<div class=\"sig\"><div>Technicien ENOGIA — nom, date, signature</div><div>Client — nom, date, signature</div></div>"
    + "<footer>" + x(site || "Cockpit BU ORC") + " · feuillet édité le " + x(fdl(new Date().toISOString().slice(0, 10))) + "</footer></body></html>";
}
