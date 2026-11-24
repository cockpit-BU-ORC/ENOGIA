// v550 (demandé : « rajouter un bouton pour intégrer les données en excel ») : lit le tableur CoTech exporté en Excel
// (onglet des sujets « CT_… » et onglet des actions « ACT-… », colonnes dans l'ordre du tableur) et rend un fichier
// d'import { kind: "cotech-import", sessions, topics, actions } passé ensuite à importPatch (ajouts seulement).
// Colonnes des sujets : N°, priorité, type, statut, sujet, gamme, porteur, timing, description, documents, préparation, CoTech.
// Colonnes des actions : N°, CoTech, sujet(s), qui, quoi, échéance, statut, commentaire.

// Texte d'une cellule ExcelJS (texte, nombre, date, texte enrichi, formule, lien)
export function cellText(v) {
  if (v == null) return "";
  if (v instanceof Date) return isNaN(v) ? "" : v.toISOString().slice(0, 10);
  if (typeof v === "object") {
    if (Array.isArray(v.richText)) return v.richText.map(x => x.text || "").join("");
    if (v.result !== undefined) return cellText(v.result);
    if (v.text !== undefined) return cellText(v.text);
    return "";
  }
  return String(v);
}

const TST = { "go": "go", "renvoyé": "renvoye", "renvoye": "renvoye", "no go": "refuse", "refusé": "refuse", "a présenter": "apresenter", "à présenter": "apresenter", "clos": "clos" };
const AST = { "en cours": "encours", "à faire": "afaire", "a faire": "afaire", "fait": "fait" };
const sessNum = s => { const m = String(s || "").match(/N°\s*(\d+)/i); return m ? Number(m[1]) : null; };

// Date de séance « N°2 12/11 » : jour et mois du texte ; l'année est celle qui met la date le plus près d'aujourd'hui
function sessDate(s, today) {
  const m = String(s || "").match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/); if (!m) return "";
  const p = n => String(n).padStart(2, "0"), y0 = Number(String(today).slice(0, 4));
  if (m[3]) return (m[3].length === 2 ? "20" + m[3] : m[3]) + "-" + p(m[2]) + "-" + p(m[1]);
  const best = [y0 - 1, y0, y0 + 1].map(y => y + "-" + p(m[2]) + "-" + p(m[1])).sort((a, b) => Math.abs(new Date(a) - new Date(today)) - Math.abs(new Date(b) - new Date(today)))[0];
  return best;
}
// Vendredi de la semaine ISO w (année choisie pour être la plus proche d'aujourd'hui)
function friday(w, today) {
  const y0 = Number(String(today).slice(0, 4));
  const of = y => { const jan4 = new Date(Date.UTC(y, 0, 4)), mon1 = new Date(jan4); mon1.setUTCDate(jan4.getUTCDate() - ((jan4.getUTCDay() || 7) - 1)); const d = new Date(mon1); d.setUTCDate(mon1.getUTCDate() + (w - 1) * 7 + 4); return d.toISOString().slice(0, 10); };
  return [y0 - 1, y0, y0 + 1].map(of).sort((a, b) => Math.abs(new Date(a) - new Date(today)) - Math.abs(new Date(b) - new Date(today)))[0];
}
export function dueOf(s, today) {
  s = String(s || "").trim(); let m = s.match(/^[WS]\s*(\d{1,2})\b/i); if (m) return friday(Number(m[1]), today);
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0];
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); return m ? m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0") : "";
}

// v551 (« c'est interverti entre le quoi et le qui ») : les colonnes sont reconnues par leur titre ; l'ordre du tableur ne sert qu'à défaut.
const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
const T_KEYS = [["prio", /^prio/], ["type", /^type/], ["st", /^(statut|etat|decision)/], ["gamme", /^gamme/], ["porteur", /^(porteur|qui|responsable|pilote)/], ["timing", /^(timing|quand|application)/],
  ["desc", /^(desc|contexte|probleme|detail)/], ["docs", /^doc/], ["prep", /^(prep|attendu|a preparer)/], ["ct", /(cotech|seance|reunion)/], ["t", /^(sujet|titre|intitule|nom)/]];
const A_KEYS = [["ct", /(cotech|seance|reunion)/], ["tref", /^(sujet|ct|lie|ref)/], ["qui", /^(qui|porteur|responsable|pilote)/], ["quoi", /^(quoi|action|tache|descr)/],
  ["ech", /^(echeance|date|delai|deadline|pour le)/], ["st", /^(statut|etat|avancement)/], ["com", /^(comment|remarque|note)/]];
const T_POS = { prio: 1, type: 2, st: 3, t: 4, gamme: 5, porteur: 6, timing: 7, desc: 8, docs: 9, prep: 10, ct: 11 };
const A_POS = { ct: 1, tref: 2, qui: 3, quoi: 4, ech: 5, st: 6, com: 7 };
// Ligne de titres : la dernière ligne avant les données dont au moins 3 cellules sont reconnues
function headerMap(rows, keys) {
  let best = null;
  for (const r of rows) {
    if (/^(CT|ACT)[_-]?\d+$/i.test(String(r[0] || "").trim())) break;
    const m = {}; r.forEach((c, i) => { if (i === 0) return; const h = norm(c); if (!h) return; const k = keys.find(([key, re]) => m[key] === undefined && re.test(h)); if (k) m[k[0]] = i; });
    if (Object.keys(m).length >= 3) best = m;
  }
  return best;
}

// sheets = [{ name, rows: [[cellule, …], …] }] (valeurs déjà converties en texte) → fichier d'import
export function sheetsToImport(sheets, today = new Date().toLocaleDateString("sv-SE")) {
  const out = { kind: "cotech-import", from: "fichier Excel", sessions: {}, topics: {}, actions: {} };
  const addSess = s => { const n = sessNum(s); if (n == null) return ""; const id = "s_" + n, date = sessDate(s, today);
    if (!out.sessions[id] || (!out.sessions[id].date && date)) out.sessions[id] = { id, n, date }; return id; };
  const atOf = (s, h) => { const n = sessNum(s), x = n != null && out.sessions["s_" + n]; return ((x && x.date) || today) + "T" + h + ":00:00.000Z"; };
  (sheets || []).forEach(sh => { const rows = (sh.rows || []).map(raw => raw.map(x => String(x == null ? "" : x).trim()));
    const TM = { ...T_POS, ...(headerMap(rows, T_KEYS) || {}) }, AM = { ...A_POS, ...(headerMap(rows, A_KEYS) || {}) };
    rows.forEach(r => { const ref = r[0];
    if (/^CT[_-]?\d+$/i.test(ref)) {
      const g = k => r[TM[k]] || "", prio = g("prio"), type = g("type"), st = g("st"), t = g("t"), gamme = g("gamme"), porteur = g("porteur"), timing = g("timing"), desc = g("desc"), docs = g("docs"), prep = g("prep"), ct = g("ct"); if (!t) return;
      const session = addSess(ct);
      out.topics["t_" + ref] = { id: "t_" + ref, ref, t, type: /deep/i.test(type) ? "Deep stuff" : "Quick win", gamme: gamme || "", desc: desc || "", timing: timing || "", docs: docs || "", prep: prep || "",
        by: "", byName: porteur || "", pole: "", at: atOf(ct, "09"), status: TST[String(st || "").toLowerCase()] || "avalider", prio: prio || "", session };
    } else if (/^ACT[_-]?\d+$/i.test(ref)) {
      const g = k => r[AM[k]] || "", ct = g("ct"), tref = g("tref"), qui = g("qui"), quoi = g("quoi"), ech = g("ech"), st = g("st"), com = g("com"); if (!quoi) return;
      const refs = String(tref || "").split(/[,;]\s*/).map(x => x.trim()).filter(Boolean), due = dueOf(ech, today), session = addSess(ct);
      out.actions["a_" + ref] = { id: "a_" + ref, ref, topic: refs[0] ? "t_" + refs[0] : "", topics: refs, session, t: quoi, who: "", whoName: qui || "", due, due0: due,
        status: AST[String(st || "").toLowerCase()] || "afaire", at: atOf(ct, "12"), by: "Tableur CoTech", hist: com ? [{ at: today + "T08:00:00.000Z", by: "Tableur CoTech", t: com }] : [] };
    }
  }); });
  return out;
}

// Lecture d'un fichier .xlsx (navigateur) → fichier d'import
export async function readCotechXlsx(file) {
  const { loadExcel } = await import("./exportExcel");
  const ExcelJS = await loadExcel(), wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await file.arrayBuffer());
  const sheets = wb.worksheets.map(ws => { const rows = []; ws.eachRow({ includeEmpty: false }, row => { const a = []; for (let i = 1; i <= Math.max(12, row.cellCount); i++) a.push(cellText(row.getCell(i).value)); rows.push(a); }); return { name: ws.name, rows }; });
  return sheetsToImport(sheets);
}
