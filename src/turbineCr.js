// v534 (maquette v533-cr-turbines.html, « Go les deux ») : compte rendu hebdomadaire des turbines.
// Chaque semaine, la première ouverture de la page Turbines par une personne qui peut la modifier enregistre une photo des besoins et du stock
// (planning/prodTurbines.crSnaps["AAAA-SS"], 12 semaines gardées). Le CR compare la situation du moment à la photo de la semaine d'avant :
// chiffres, changements (nouveaux besoins, allocations, installations, dates, retards), besoins en retard et à venir sous 30 jours, puis la
// tendance (besoins par mois en 100 / 20 kW, retards sur 8 semaines, stock) et la liste complète. Document HTML ouvert pour l'imprimer en PDF.
export const SOON_DAYS = 30;
export const CR_KEEP = 12;
const isoToday = () => new Date().toLocaleDateString("sv-SE");
export const crWeekKey = iso => { const d = new Date(String(iso).slice(0, 10) + "T12:00:00"); const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const n = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - n); const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return t.getUTCFullYear() + "-" + String(Math.ceil(((t - y) / 864e5 + 1) / 7)).padStart(2, "0"); };
const days = (a, b) => Math.round((new Date(String(b).slice(0, 10) + "T12:00:00") - new Date(String(a).slice(0, 10) + "T12:00:00")) / 864e5);
const fd = iso => (iso ? String(iso).slice(8, 10) + "/" + String(iso).slice(5, 7) : "—");
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// état d'un besoin, comme sur la page : installé, prêt, en retard, bientôt (≤ 30 j), dans les temps
export function needState(n, today = isoToday()) {
  const live = n.slots.filter(x => !x.extra), done = live.length > 0 && live.every(x => x.installee);
  const dd = n.date ? days(today, n.date) : null;
  return done ? "done" : n.allReady ? "ready" : n.late || (dd != null && dd < 0) ? "late" : dd != null && dd <= SOON_DAYS ? "soon" : "ok";
}
// photo de la page : un objet par besoin, et le stock libre
export function crSnapshot(needs, free, today = isoToday()) {
  const N = {};
  (needs || []).forEach(n => { const live = n.slots.filter(x => !x.extra);
    const miss = [live.some(x => !x.t) && "turbine", live.some(x => !x.roueOk) && "roue", live.some(x => !x.inj) && "injecteur"].filter(Boolean);
    const worst = live.filter(x => !x.installee && x.ecart != null).reduce((m, x) => (m == null || x.ecart < m ? x.ecart : m), null);
    N[n.key] = { l: n.label, k: n.kind, g: n.cfg.g, d: n.date || null, st: needState(n, today), w: n.want, t: live.map(x => (x.t ? x.t.num || "?" : "")).filter(Boolean), r: live.filter(x => x.roueOk).length, i: live.filter(x => x.inj).length,
      inst: live.filter(x => x.installee).length, miss: miss.join(", "), ec: worst, lateT: live.filter(x => x.t && !x.installee && x.ecart != null && x.ecart < 0).map(x => x.t.num || "?") }; });
  const F = (free || []).filter(x => !x.livree);
  return { at: today, week: crWeekKey(today), needs: N, stock: { readyRoue: F.filter(x => x.ready).length, readyNoRoue: F.filter(x => x.sansRoue).length, fab: F.filter(x => !x.dispo).length, g100: F.filter(x => x.gamme === "100").length, g20: F.filter(x => x.gamme === "20").length } };
}
const counts = S => { const L = Object.values((S && S.needs) || {}), open = L.filter(n => n.st !== "done");
  return { open: open.length, o100: open.filter(n => n.g === "100").length, o20: open.filter(n => n.g === "20").length, late: L.filter(n => n.st === "late").length, soon: L.filter(n => n.st === "soon").length, ready: (S && S.stock ? S.stock.readyRoue + S.stock.readyNoRoue : 0), readyRoue: S && S.stock ? S.stock.readyRoue : 0 }; };
// ce qui a changé entre deux photos : [besoin, gamme, changement, effet, tonalité]
export function crChanges(cur, prev) {
  if (!prev) return []; // première photo : rien à comparer
  const out = [], C = cur.needs || {}, P = prev.needs || {};
  Object.entries(C).forEach(([k, n]) => { const p = P[k];
    if (!p) { out.push([n.l, n.g, "nouveau besoin" + (n.k === "sav" ? " (SAV)" : ""), "besoin le " + fd(n.d) + (n.miss ? " · à allouer : " + n.miss : ""), "new"]); return; }
    const addT = n.t.filter(x => !p.t.includes(x));
    if (addT.length) out.push([n.l, n.g, "turbine " + addT.join(", ") + " allouée", n.lateT.some(x => addT.includes(x)) ? "prête après le besoin" + (n.ec != null ? " · " + -n.ec + " j" : "") : n.st === "ready" ? "complet, prêt · à installer" : "", n.lateT.some(x => addT.includes(x)) ? "hatch" : "ok"]);
    if (n.r > p.r || n.i > p.i) out.push([n.l, n.g, [n.r > p.r && "roue", n.i > p.i && "injecteur"].filter(Boolean).join(" et ") + " alloué" + (n.r > p.r && n.i > p.i ? "s" : ""), n.st === "ready" ? "complet, prêt · à installer" : n.miss ? "reste : " + n.miss : "", "ok"]);
    if (n.inst > p.inst) out.push([n.l, n.g, (n.inst - p.inst) + " turbine" + (n.inst - p.inst > 1 ? "s" : "") + " installée" + (n.inst - p.inst > 1 ? "s" : ""), n.st === "done" ? "besoin terminé" : "", "ok"]);
    if (n.d && p.d && n.d !== p.d) out.push([n.l, n.g, "date de besoin " + fd(p.d) + " → " + fd(n.d), n.st === "late" ? "en retard" : p.st === "late" ? "plus en retard" : "", n.st === "late" ? "bad" : "ok"]);
    else if (n.st === "late" && p.st !== "late") out.push([n.l, n.g, "passe en retard", n.miss ? "manque : " + n.miss : n.ec != null ? -n.ec + " j" : "", "bad"]);
    else if (p.st === "late" && n.st !== "late") out.push([n.l, n.g, "n'est plus en retard", n.st === "ready" ? "prêt · à installer" : "", "ok"]);
  });
  Object.entries(P).forEach(([k, p]) => { if (!C[k]) out.push([p.l, p.g, "besoin clos", p.st === "done" || p.inst ? "turbines installées" : "retiré de la liste", "ok"]); });
  return out;
}
const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);
const dlt = (a, b, good) => { if (b == null) return "<small class=\"mut\">pas de S-1</small>"; const d = a - b; if (!d) return "<small class=\"mut\">= S-1</small>"; const ok = good === "down" ? d < 0 : d > 0; return "<small class=\"" + (ok ? "ok" : "bad") + "\">" + (d > 0 ? "+" : "−") + Math.abs(d) + " vs S-1</small>"; };
const tg = g => "<span class=\"tg t" + esc(g) + "\">" + esc(g) + " kW</span>";
const ST = { late: ["bad", "en retard"], soon: ["warn", "bientôt"], ready: ["ok", "prêt · à installer"], done: ["ok", "installé"], ok: ["mut", "dans les temps"] };

// le document à imprimer
export function crHtml(cur, prev, history, { logo, title } = {}) {
  const c = counts(cur), p = prev ? counts(prev) : null, ch = crChanges(cur, prev), wk = Number(cur.week.slice(5)), pw = prev ? Number(prev.week.slice(5)) : null;
  const L = Object.entries(cur.needs).map(([k, n]) => ({ k, ...n })), open = L.filter(n => n.st !== "done").sort((a, b) => String(a.d || "9").localeCompare(String(b.d || "9")));
  const late = open.filter(n => n.st === "late"), soon = open.filter(n => n.st === "soon");
  const alloc = ch.filter(x => /allouée?s?$/.test(x[2]) || / alloué/.test(x[2])).length, inst = ch.filter(x => / installée/.test(x[2])).length;
  const kp = (l, v, sub, cls) => "<div class=\"k " + (cls || "") + "\"><span>" + l + "</span><b>" + v + "</b>" + sub + "</div>";
  const rowsCh = ch.length ? ch.map(x => "<tr><td><b>" + esc(x[0]) + "</b></td><td>" + tg(x[1]) + "</td><td>" + (x[4] === "new" ? "<span class=\"chg new\">" + esc(x[2]) + "</span>" : esc(x[2])) + "</td><td class=\"r " + (x[4] === "bad" ? "bad" : x[4] === "ok" ? "ok" : "") + "\">" + (x[4] === "hatch" ? "<span class=\"hatch\">" + esc(x[3]) + "</span>" : esc(x[3])) + "</td></tr>").join("")
    : "<tr><td colspan=\"4\" class=\"mut\">" + (prev ? "Rien n'a changé depuis la semaine " + pw : "Première photo enregistrée : les changements s'afficheront la semaine prochaine") + "</td></tr>";
  const tbl = (list, cols) => list.length ? "<table><tbody>" + list.map(cols).join("") + "</tbody></table>" : "<p class=\"mut\">Aucun</p>";
  const months = {}; open.forEach(n => { const m = String(n.d || "").slice(0, 7) || "9999-99"; months[m] = months[m] || { a: 0, b: 0 }; months[m][n.g === "20" ? "b" : "a"]++; });
  const mk = Object.keys(months).sort().filter(m => m !== "9999-99").slice(0, 8), mx = Math.max(1, ...mk.map(m => months[m].a + months[m].b));
  const hist = [...(history || []).filter(h => h.week < cur.week), cur].sort((a, b) => a.week.localeCompare(b.week)).slice(-8), hx = Math.max(1, ...hist.map(h => counts(h).late));
  const mName = m => new Date(m + "-01T12:00:00").toLocaleDateString("fr-FR", { month: "short" });
  const st = cur.stock || {}, ps = prev ? prev.stock || {} : null;
  return "<!doctype html><html lang=\"fr\"><head><meta charset=\"utf-8\"><title>" + esc(title || "CR turbines · semaine " + wk) + "</title><style>" +
    "@page{size:A4 landscape;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Roboto,Segoe UI,Arial,sans-serif;color:#0F1726;font-size:11px;-webkit-print-color-adjust:exact;print-color-adjust:exact}" +
    ".page{width:297mm;height:210mm;padding:11mm 12mm 9mm;display:flex;flex-direction:column;gap:5mm;page-break-after:always;overflow:hidden}.top{display:flex;align-items:flex-end;gap:12px;border-bottom:2px solid #071B2B;padding-bottom:3mm}" +
    "h1{margin:0;font-size:24px;font-weight:600}.sp{flex:1}.mut{color:#667085}.bad{color:#A82F15}.ok{color:#2F6420}.warn{color:#8A5700}" +
    ".kpis{display:grid;grid-template-columns:repeat(6,1fr);gap:3mm}.k{border-radius:10px;background:#F4F6F9;padding:3mm 3.5mm}.k span{display:block;font-size:10.5px;color:#667085}.k b{display:block;font-size:24px;font-weight:600;line-height:1.1}.k small{font-size:10.5px;font-weight:600}.k.bad{background:#FDE7E4}.k.warn{background:#FDF0D5}" +
    ".row2{display:grid;grid-template-columns:1.35fr 1fr;gap:5mm;flex:1;min-height:0}.card{border:1px solid rgba(16,24,34,.12);border-radius:12px;padding:3.5mm 4mm;display:flex;flex-direction:column;gap:2.5mm;min-width:0;overflow:hidden}" +
    "h2{margin:0;font-size:13px;font-weight:600}h2 small{font-weight:400;color:#667085;font-size:10.5px;margin-left:6px}table{border-collapse:collapse;width:100%}td{padding:4px 5px;border-bottom:1px solid rgba(16,24,34,.1);vertical-align:top}td.r{text-align:right}" +
    ".tg{white-space:nowrap;display:inline-block;font-size:10px;font-weight:600;border-radius:999px;padding:0 6px;line-height:16px}.t20{background:#EEE8F8;color:#6D4AA8}.t100{background:#E3EEF8;color:#2563A8}" +
    ".hatch{background:repeating-linear-gradient(135deg,#FDE7E4 0 5px,#E3EEF8 5px 10px);color:#A82F15;font-weight:600;border-radius:4px;padding:0 5px}.chg{font-size:10px;font-weight:600;border-radius:4px;padding:0 5px;background:#FDF0D5;color:#8A5700}.new{background:#E4F0DC;color:#2F6420}" +
    ".cols3{display:grid;grid-template-columns:repeat(3,1fr);gap:5mm}.bars{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:2mm;align-items:end;height:30mm}.bars div{display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:1mm;height:100%}.bars i{display:block;width:60%}.bars small{font-size:9.5px;color:#667085}" +
    ".foot{display:flex;gap:10px;font-size:9.5px;color:#98A2B3;border-top:1px solid rgba(16,24,34,.1);padding-top:2mm;margin-top:auto}" +
    "</style></head><body>" +
    "<section class=\"page\"><div class=\"top\"><div><span class=\"mut\">Compte rendu de la semaine · généré le " + esc(fd(isoToday())) + "</span><h1>Turbines · semaine " + wk + "</h1><span class=\"mut\">" + (prev ? "comparée à la semaine " + pw + " (photo du " + esc(fd(prev.at)) + ")" : "première photo : pas encore de comparaison") + "</span></div><span class=\"sp\"></span>" + (logo ? "<img alt=\"ENOGIA\" src=\"" + esc(logo) + "\" style=\"height:20px\">" : "") + "</div>" +
    "<div class=\"kpis\">" + kp("Besoins ouverts", c.open, dlt(c.open, p && p.open) + "<br><small class=\"mut\">" + c.o100 + " × 100 kW · " + c.o20 + " × 20 kW</small>") + kp("En retard", c.late, dlt(c.late, p && p.late, "down"), c.late ? "bad" : "") + kp("Bientôt (≤ 30 j), pas prêts", c.soon, dlt(c.soon, p && p.soon, "down"), c.soon ? "warn" : "") +
      kp("Allocations cette semaine", prev ? alloc : "—", "<small class=\"mut\">turbines, roues, injecteurs</small>") + kp("Installations cette semaine", prev ? inst : "—", "<small class=\"mut\">depuis la semaine " + (pw || "—") + "</small>") + kp("Turbines prêtes en stock", c.ready, dlt(c.ready, p && p.ready) + "<br><small class=\"mut\">" + c.readyRoue + " avec roue</small>") + "</div>" +
    "<div class=\"row2\"><div class=\"card\"><h2>Ce qui a changé cette semaine<small>allocations, installations, nouveaux besoins, dates</small></h2><table><tbody>" + rowsCh + "</tbody></table></div>" +
    "<div style=\"display:flex;flex-direction:column;gap:5mm;min-width:0\"><div class=\"card\"><h2>Besoins en retard<small>à traiter en premier</small></h2>" + tbl(late, n => "<tr><td><b>" + esc(n.l) + "</b></td><td>" + tg(n.g) + "</td><td>" + esc(fd(n.d)) + "</td><td>" + (n.lateT.length ? "<span class=\"hatch\">turbine prête trop tard</span>" : esc(n.miss || "à installer")) + "</td><td class=\"r bad\">" + (n.d ? "+" + Math.max(0, days(n.d, isoToday())) + " j" : "") + "</td></tr>") + "</div>" +
    "<div class=\"card\"><h2>À venir sous 30 jours<small>pas encore prêts</small></h2>" + tbl(soon, n => "<tr><td><b>" + esc(n.l) + "</b></td><td>" + tg(n.g) + "</td><td>" + esc(fd(n.d)) + "</td><td>" + esc(n.miss || "à installer") + "</td><td class=\"r warn\">J-" + Math.max(0, days(isoToday(), n.d)) + "</td></tr>") + "</div></div></div>" +
    "<div class=\"foot\"><span>Source : page Turbines · photo de la semaine " + wk + (prev ? " comparée à celle de la semaine " + pw : "") + "</span><span class=\"sp\"></span><span>Hachuré rouge et bleu = turbine allouée prête après le besoin · orange = besoin sous 30 j pas prêt · vert = prêt ou installé</span><span>1 / 2</span></div></section>" +
    "<section class=\"page\"><div class=\"top\"><h1 style=\"font-size:20px\">Tendance et stock</h1><span class=\"sp\"></span><span class=\"mut\">semaine " + wk + "</span></div><div class=\"cols3\">" +
    "<div class=\"card\"><h2>Besoins ouverts par mois<small>100 kW · 20 kW</small></h2><div class=\"bars\">" + (mk.length ? mk.map(m => "<div><i style=\"height:" + pct(months[m].a, mx) + "%;background:#2563A8\"></i><i style=\"height:" + pct(months[m].b, mx) + "%;background:#6D4AA8\"></i><small>" + esc(mName(m)) + "</small></div>").join("") : "<p class=\"mut\">Aucun</p>") + "</div></div>" +
    "<div class=\"card\"><h2>Besoins en retard<small>photo de chaque semaine</small></h2><div class=\"bars\">" + hist.map(h => "<div><i style=\"height:" + pct(counts(h).late, hx) + "%;background:#C1121F\"></i><small>S" + Number(h.week.slice(5)) + " · " + counts(h).late + "</small></div>").join("") + "</div></div>" +
    "<div class=\"card\"><h2>Stock libre<small>vs semaine " + (pw || "—") + "</small></h2><table><tbody>" + [["Turbines prêtes avec roue", "readyRoue"], ["Turbines prêtes sans roue", "readyNoRoue"], ["En fabrication", "fab"], ["100 kW", "g100"], ["20 kW", "g20"]].map(([l, k]) => "<tr><td>" + l + "</td><td class=\"r\"><b>" + (st[k] || 0) + "</b></td><td class=\"r mut\">" + (ps ? "S" + pw + " : " + (ps[k] || 0) : "") + "</td></tr>").join("") + "</tbody></table></div></div>" +
    "<div class=\"card\" style=\"flex:1\"><h2>Tous les besoins ouverts<small>par date de besoin</small></h2><table><tbody>" + open.slice(0, 18).map(n => "<tr><td><b>" + esc(n.l) + "</b>" + (n.k === "sav" ? " <small class=\"mut\">SAV</small>" : "") + "</td><td>" + tg(n.g) + "</td><td>" + esc(fd(n.d)) + "</td><td>" + (n.lateT.length ? "<span class=\"hatch\">" + esc(n.t.join(", ")) + "</span>" : esc(n.t.join(", ") || "—")) + "</td><td>" + n.r + " / " + n.w + " roue" + (n.w > 1 ? "s" : "") + "</td><td>" + n.i + " / " + n.w + " injecteur" + (n.w > 1 ? "s" : "") + "</td><td class=\"r " + ST[n.st][0] + "\">" + ST[n.st][1] + "</td></tr>").join("") + (open.length > 18 ? "<tr><td colspan=\"7\" class=\"mut\">… " + (open.length - 18) + " autre(s)</td></tr>" : "") + "</tbody></table></div>" +
    "<div class=\"foot\"><span>Généré depuis le Cockpit BU ORC · ENOGIA</span><span class=\"sp\"></span><span>2 / 2</span></div></section>" +
    "<script>setTimeout(function(){window.print()},400)</script></body></html>";
}
