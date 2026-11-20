// v451 : tableau de couverture des briques communes (npm run check:briques). Pour chaque page, compte ce qui passe par les briques de
// la planche (galerie › « Planche des briques ») et ce qui est encore écrit à la main. C'est un comptage sur le texte du code, donc
// approximatif : il sert à suivre la tendance d'un lot à l'autre, pas à juger une ligne. Sortie : tableau à l'écran et, avec --html,
// audit-out/briques.html.
"use strict";
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "..", "..");
const PAGES = [["Accueil", ["components/HomeView.js", "components/RoleHome.js"]], ["Liste", ["components/TableView.js"]], ["Gantt", ["components/GanttView.js"]], ["Calendrier", ["components/CalendarView.js", "components/CalendarMonth.js"]],
  ["Planificateur", ["planner/Planner.js", "planner/PlannerGantt.js", "planner/PlannerLanes.js", "planner/PlannerLoad.js"]], ["Modifications", ["components/ChangesView.js", "components/ChangesTable.js"]],
  ["Tests", ["components/TestsTab.js", "components/TestFiche.js"]], ["Turbines", ["components/TurbinesHub.js"]], ["Turbines › Production (kit)", ["components/ProdTurbines.js"]], ["Achats / Appro (kit)", ["components/Achats.js"]],
  ["SAV / MES", ["components/SavPage.js", "components/SavSkillsPage.js"]], ["Commentaires", ["components/CommentsView.js", "components/CommentsKanban.js"]], ["Demandes", ["components/DemandesPage.js"]], ["Cloche", ["components/InboxPage.js"]],
  ["Fiche d'un PJ", ["components/RowDetail.js", "components/ProjectModal.js"]], ["Manager › Fiches projet", ["components/ManagerFiche.js"]], ["Manager › KPI", ["components/KpiPilotage.js", "components/KpiViews.js", "components/KpiBilan.js", "components/KpiQualite.js"]],
  ["Manager › autres", ["components/ManagerPanel.js", "components/PointHebdo.js", "components/PeopleRoles.js"]], ["Cash in (cadre)", ["components/CashInTab.js"]], ["Gestion des accès", ["components/AccessPage.js"]], ["Connexion", ["components/LoginScreen.js"]]];
const count = (s, re) => (s.match(re) || []).length;
function measure(files) {
  const o = { btnMain: 0, btnOk: 0, thMain: 0, thOk: 0, h1: 0, vide: 0, hex: 0, lignes: 0 };
  files.forEach(f => { const p = path.join(ROOT, "src", f); if (!fs.existsSync(p)) return; const s = fs.readFileSync(p, "utf8"); o.lignes += s.split("\n").length;
    s.split("<button").slice(1).forEach(seg => { const head = seg.slice(0, 420);
      if (/all: ?"unset"|border: ?"none", ?background: ?"(transparent|none)"/.test(head)) return; // bouton sans habillage (plaque, lien, icône) : hors compte
      if (/btn\(|Btn\(|\.\.\.btn\b|\bBTN\b|BTN_P|BTN\(|\bB\("|chipStyle|iconBtn\(|tileBtn\(|linkBtn\(|style=\{tile\}|field\(\)|className="(e-chip|nav|enogia-homelink|pb-|opt)/.test(head)) { o.btnOk++; return; }
      const st = (head.match(/style=\{\{([^}]*)/) || [])[1]; if (st == null) { o.btnOk++; return; }
      // v456 : barre, tuile, ligne ou case cliquable (placée, pleine largeur, en grille) : ce n'est pas un bouton de la planche
      if (/position: ?"absolute"|width: ?"100%"|display: ?"(grid|block|none)"|aspectRatio|flex: ?1\b/.test(st) || !/border/.test(st) || !/(padding|minHeight|height)/.test(st)) return;
      o.btnMain++; });
    o.btnOk += count(s, /<Btn\b/g) + count(s, /<Chip\b/g) + count(s, /<Segmented\b/g) + count(s, /<OpenIn\b/g) + count(s, /<Tabs\b/g) + count(s, /<IconBtn\b/g) + count(s, /<StepRibbon\b/g);
    // v457 : constantes locales bâties sur l'en-tête commun (const th = { ...tableTh(), … } ou = tableTh())
    const thConst = new Set(); s.replace(/\b(\w+) *= *(?:\w+ *=> *)?\(?(?:\{ *\.\.\.)?tableTh\(/g, (m, n) => { if (n !== "tableTh") thConst.add(n); return m; });
    for (let pass = 0; pass < 2; pass++) s.replace(/\b(\w+) *= *(?:\w+ *=> *)?\(?\{ *\.\.\.(\w+)\b/g, (m, n, base) => { if (thConst.has(base)) thConst.add(n); return m; }); // dérivées (thS = { ...th(…) })
    s.split("<th").slice(1).forEach(seg => { if (!/^[ >]/.test(seg) || /^ ?\/>/.test(seg)) return; const head = seg.slice(0, 160), m = /style=\{(?:\{ *\.\.\.)?(\w+)/.exec(head);
      if (/tableTh\(/.test(head) || (m && thConst.has(m[1]))) o.thOk++; else o.thMain++; }); o.thOk += count(s, /<SortTh\b/g);
    o.h1 += count(s, /<h1\b/g); o.vide += count(s, /<EmptyState\b|<EmptyNote\b|empty\(/g); o.hex += count(s, /["']#[0-9A-Fa-f]{6}["']/g); });
  return o;
}
const rows = PAGES.map(([name, files]) => ({ name, ...measure(files) }));
const pct = (a, b) => (a + b ? Math.round((a / (a + b)) * 100) : null);
const total = rows.reduce((t, r) => { Object.keys(r).forEach(k => { if (k !== "name") t[k] = (t[k] || 0) + r[k]; }); return t; }, {});
const line = r => [r.name.padEnd(30), String(r.btnMain).padStart(5), String(r.btnOk).padStart(6), (pct(r.btnOk, r.btnMain) == null ? "—" : pct(r.btnOk, r.btnMain) + " %").padStart(6), String(r.thMain).padStart(5), String(r.thOk).padStart(6), String(r.h1).padStart(4), String(r.vide).padStart(5), String(r.hex).padStart(5)].join(" ");
console.log(["Page".padEnd(30), "b.main", "b.com", "  %", "th.m", "th.com", " h1", " vide", "  hex"].join(" "));
rows.forEach(r => console.log(line(r)));
console.log(line({ name: "TOTAL", ...total }));
if (process.argv.includes("--html")) {
  const out = path.join(ROOT, "audit-out"); fs.mkdirSync(out, { recursive: true });
  const td = v => "<td style=\"padding:6px 10px;border-bottom:1px solid #DDE2EA;text-align:right;font-variant-numeric:tabular-nums\">" + v + "</td>";
  const tr = r => "<tr><td style=\"padding:6px 10px;border-bottom:1px solid #DDE2EA\">" + r.name + "</td>" + [r.btnMain, r.btnOk, pct(r.btnOk, r.btnMain) == null ? "—" : pct(r.btnOk, r.btnMain) + " %", r.thMain, r.thOk, r.h1, r.vide, r.hex].map(td).join("") + "</tr>";
  fs.writeFileSync(path.join(out, "briques.html"), "<!doctype html><meta charset=\"utf-8\"><title>Couverture des briques</title><body style=\"font:14px/1.45 system-ui,sans-serif;max-width:1000px;margin:24px auto;color:#101828\"><h1 style=\"font-size:22px\">Couverture des briques communes</h1><p style=\"color:#52607A\">Comptage approximatif sur le code, le " + new Date().toLocaleDateString("fr-FR") + ".</p><table style=\"border-collapse:collapse;width:100%\"><tr>" + ["Page", "Boutons à la main", "Boutons communs", "Part commune", "En-têtes à la main", "En-têtes communs", "Titres h1 à la main", "États vides", "Couleurs en dur"].map((h, i) => "<th style=\"padding:6px 10px;text-align:" + (i ? "right" : "left") + ";font-size:12px;color:#52607A;border-bottom:1px solid #DDE2EA\">" + h + "</th>").join("") + "</tr>" + rows.map(tr).join("") + tr({ name: "<b>Total</b>", ...total }) + "</table></body>");
  console.log("→ audit-out/briques.html");
}
