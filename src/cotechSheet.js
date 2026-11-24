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

// sheets = [{ name, rows: [[cellule, …], …] }] (valeurs déjà converties en texte) → fichier d'import
export function sheetsToImport(sheets, today = new Date().toLocaleDateString("sv-SE")) {
  const out = { kind: "cotech-import", from: "fichier Excel", sessions: {}, topics: {}, actions: {} };
  const addSess = s => { const n = sessNum(s); if (n == null) return ""; const id = "s_" + n, date = sessDate(s, today);
    if (!out.sessions[id] || (!out.sessions[id].date && date)) out.sessions[id] = { id, n, date }; return id; };
  const atOf = (s, h) => { const n = sessNum(s), x = n != null && out.sessions["s_" + n]; return ((x && x.date) || today) + "T" + h + ":00:00.000Z"; };
  (sheets || []).forEach(sh => (sh.rows || []).forEach(raw => {
    const r = raw.map(x => String(x == null ? "" : x).trim()), ref = r[0];
    if (/^CT[_-]?\d+$/i.test(ref)) {
      const [, prio, type, st, t, gamme, porteur, timing, desc, docs, prep, ct] = r; if (!t) return;
      const session = addSess(ct);
      out.topics["t_" + ref] = { id: "t_" + ref, ref, t, type: type || "", gamme: gamme || "", desc: desc || "", timing: timing || "", docs: docs || "", prep: prep || "",
        by: "", byName: porteur || "", pole: "", at: atOf(ct, "09"), status: TST[String(st || "").toLowerCase()] || "avalider", prio: prio || "", session };
    } else if (/^ACT[_-]?\d+$/i.test(ref)) {
      const [, ct, tref, qui, quoi, ech, st, com] = r; if (!quoi) return;
      const refs = String(tref || "").split(/[,;]\s*/).map(x => x.trim()).filter(Boolean), due = dueOf(ech, today), session = addSess(ct);
      out.actions["a_" + ref] = { id: "a_" + ref, ref, topic: refs[0] ? "t_" + refs[0] : "", topics: refs, session, t: quoi, who: "", whoName: qui || "", due, due0: due,
        status: AST[String(st || "").toLowerCase()] || "afaire", at: atOf(ct, "12"), by: "Tableur CoTech", hist: com ? [{ at: today + "T08:00:00.000Z", by: "Tableur CoTech", t: com }] : [] };
    }
  }));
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
