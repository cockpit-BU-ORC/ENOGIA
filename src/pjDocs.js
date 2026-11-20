// v447 (« GO pour le bilan de fin de PJ et la liste de colisage ») : deux documents imprimables d'une page, ouverts depuis la fiche
// d'un PJ. Même principe que le dossier machine : fenêtre + impression ; chaque valeur est échappée (règle V354) ; une seule adresse
// (règle V438). Module chargé à la demande (jamais importé par le paquet de départ).
const x = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fd = v => { const s = v ? (v instanceof Date ? v.toISOString() : String(v)).slice(0, 10) : ""; return s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "—"; };
const CSS = "@page{size:A4;margin:14mm}body{font:12.5px/1.45 Roboto,Arial,sans-serif;color:#18202E}h1{font-size:22px;margin:0}h2{font-size:14px;margin:18px 0 6px;border-bottom:2px solid #18202E;padding-bottom:3px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #BFBFBF;padding:5px 7px;text-align:left;vertical-align:top}th{background:#E7E9EE;font-weight:600}.muted{color:#5F6979}.num{text-align:right;font-variant-numeric:tabular-nums}.id td:nth-child(odd){background:#F3F4F6;font-weight:600;width:18%}.bad{color:#A82F15;font-weight:600}.foot{margin-top:22px;border-top:1px solid #BFBFBF;padding-top:6px;font-size:10.5px;color:#5F6979}.sign td{height:54px}";
const FOOT = '<div class="foot">ENOGIA – 43, avenue de Boisbaudran, 13015 Marseille – www.enogia.com</div>';
const page = (title, body) => '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>' + x(title) + "</title><style>" + CSS + "</style></head><body>" + body + FOOT
  + "<script>window.onload=function(){setTimeout(function(){window.print()},400)}" + ["</", "script>"].join("") + "</body></html>";
const head = (title, r, m, today) => '<div class="muted">ENOGIA · BU ORC</div><h1>' + x(title) + '</h1><div class="muted">Édité le ' + x(fd(today)) + "</div>"
  + '<table class="id" style="margin-top:10px"><tr><td>Projet</td><td>' + x(r.pj) + "</td><td>Nom du projet</td><td>" + x(m.nomProjet && m.nomProjet !== "—" ? m.nomProjet : "—") + "</td></tr><tr><td>Gamme</td><td>" + x(r.gamme || "—") + "</td><td>N° de série</td><td>" + x(m.numSerie || "—")
  + "</td></tr><tr><td>Pays</td><td>" + x(m.pays || "—") + "</td><td>Chef de projet</td><td>" + x(m.chefProjet || "—") + "</td></tr></table>";

// Bilan de fin de PJ : dates, dérive du départ, retards déclarés et leurs causes, tests, RAI, demandes
// tests = { total, ok1, fails, pct } (kpiQuality.firstPass sur ce seul PJ) ; verdict = raiVerdict(R) ; dem = demandes du PJ (allDemandes)
export function bilanHtml({ r, meta, delays, tests, R, verdict, dem, today = new Date().toISOString().slice(0, 10) }) {
  const m = meta || {}, D = delays || [], drift = Number(r.drift) || 0, sum = D.reduce((s, d) => s + (Number(d.days) || 0), 0), acts = (R && R.actions) || [], L = dem || [];
  const byCause = {}; D.forEach(d => { byCause[d.type || "Autre"] = (byCause[d.type || "Autre"] || 0) + (Number(d.days) || 0); });
  const dates = [["Arrivée", r.arrivee], ["Début de production", r.debutProd], ["Début des tests", r.tests], ["Fin des tests", r.testsFin], ["Fin de production", r.finProd], ["Départ", r.depart]];
  const open = L.filter(d => d.st !== "fait" && d.st !== "refus").length;
  return page("Bilan de fin de projet " + r.pj, head("Bilan de fin de projet", r, m, today)
    + "<h2>1 Dates</h2><table><thead><tr>" + dates.map(([l]) => "<th>" + x(l) + "</th>").join("") + "</tr></thead><tbody><tr>" + dates.map(([, v]) => "<td>" + x(fd(v)) + "</td>").join("") + "</tr></tbody></table>"
    + "<p>Dérive du départ par rapport au planning initial : <span" + (drift > 0 ? ' class="bad"' : "") + ">" + (drift ? (drift > 0 ? "+" : "−") + Math.abs(drift) + " jour" + (Math.abs(drift) > 1 ? "s" : "") : "aucune") + "</span>"
    + (drift > 0 ? " · retards déclarés : " + sum + " jour" + (sum > 1 ? "s" : "") + (sum < drift ? " (" + (drift - sum) + " j non expliqués)" : "") : "") + "</p>"
    + "<h2>2 Retards déclarés</h2>" + (D.length ? "<table><thead><tr><th>Cause</th><th class=\"num\">Jours</th><th>Note</th><th>Déclaré par</th><th>Date</th></tr></thead><tbody>"
      + D.map(d => "<tr><td>" + x(d.type) + '</td><td class="num">' + x(d.days) + "</td><td>" + x(d.note) + "</td><td>" + x(d.author) + "</td><td>" + x(fd(d.date)) + "</td></tr>").join("")
      + "</tbody></table><p>Par cause : " + x(Object.entries(byCause).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + " " + v + " j").join(" · ")) + "</p>" : "<p>Aucun retard déclaré.</p>")
    + "<h2>3 Tests</h2><p>" + (tests && tests.total ? x(tests.total) + " test" + (tests.total > 1 ? "s" : "") + " terminé" + (tests.total > 1 ? "s" : "") + " · " + x(tests.ok1) + " réussi" + (tests.ok1 > 1 ? "s" : "") + " du premier coup (" + x(tests.pct) + " %) · " + x(tests.fails) + " avec au moins un échec" : "Aucun test terminé enregistré.") + "</p>"
    + "<h2>4 Rapport d'acceptation interne</h2><p>" + (verdict ? x(verdict.label) + " — " + x(verdict.signed) + " / " + x(verdict.signers) + " signatures · " + x(verdict.nok) + " NOK · " + x(verdict.openActs) + " action(s) ouverte(s)" : "RAI non commencé.") + "</p>"
    + (acts.length ? "<table><thead><tr><th>Action</th><th>Bloquante</th><th>Pôle</th><th>Échéance</th><th>Validée</th><th>NC</th></tr></thead><tbody>" + acts.map(a => "<tr><td>" + x(a.t) + "</td><td>" + (a.bloq ? "Oui" : "Non") + "</td><td>" + x(a.pole) + "</td><td>" + x(a.due ? fd(a.due) : "") + "</td><td>" + x(a.done ? fd(a.done) : "") + "</td><td>" + x(a.nc) + "</td></tr>").join("") + "</tbody></table>" : "")
    + "<h2>5 Demandes</h2><p>" + (L.length ? x(L.length) + " demande" + (L.length > 1 ? "s" : "") + " sur ce projet · " + x(open) + " encore ouverte" + (open > 1 ? "s" : "") : "Aucune demande enregistrée.") + "</p>"
    + "<h2>6 À retenir pour les prochains projets</h2><table class=\"sign\"><tr><td></td></tr><tr><td></td></tr></table>");
}

// Liste de colisage : la machine en première ligne (dimensions et poids de sa gamme s'ils sont réglés), puis des lignes à remplir à la main
export function colisageHtml({ r, meta, dims, lines = 8, today = new Date().toISOString().slice(0, 10) }) {
  const m = meta || {}, d = dims || null;
  const row = (n, des, cond, dim, poids) => "<tr><td class=\"num\">" + n + "</td><td>" + x(des) + "</td><td>" + x(cond) + "</td><td>" + x(dim) + '</td><td class="num">' + x(poids) + "</td><td></td></tr>";
  let rows = row(1, "ORC " + (r.gamme || "") + (m.numSerie ? " · S/N " + m.numSerie : ""), "", d ? [d.L, d.l, d.H].filter(Boolean).join(" × ") : "", d ? d.P || "" : "");
  for (let i = 2; i <= lines; i++) rows += row(i, "", "", "", "");
  return page("Liste de colisage " + r.pj, head("Liste de colisage", r, m, today)
    + '<table class="id" style="margin-top:6px"><tr><td>Départ prévu</td><td>' + x(fd(r.depart)) + "</td><td>Destination</td><td>" + x(m.pays || "") + "</td></tr><tr><td>Transporteur</td><td></td><td>Incoterm</td><td></td></tr></table>"
    + "<h2>Colis</h2><table><thead><tr><th style=\"width:6%\">N°</th><th>Désignation</th><th style=\"width:18%\">Conditionnement</th><th style=\"width:20%\">Dimensions (L × l × H)</th><th style=\"width:12%\" class=\"num\">Poids brut</th><th style=\"width:10%\">Contrôlé</th></tr></thead><tbody>" + rows + "</tbody></table>"
    + (d ? "" : '<p class="muted">Dimensions et poids de la gamme non réglés dans le Cockpit (fiche de lancement de fab › dimensions) : à remplir à la main.</p>')
    + '<h2>Validation</h2><table class="sign"><thead><tr><th>Préparé par</th><th>Contrôlé par</th><th>Transporteur</th></tr></thead><tbody><tr><td></td><td></td><td></td></tr></tbody></table>');
}

// ouvre un document dans une nouvelle fenêtre ; false si le navigateur l'a bloquée
export function openDoc(html) { const w = window.open("", "_blank"); if (!w) return false; w.document.open(); w.document.write(html); w.document.close(); return true; }
