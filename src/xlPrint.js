// v443 (audit V433, G1) : mise en page d'impression commune aux exports Excel — titre et date en en-tête, « page n / N » en pied,
// ligne d'en-tête répétée sur chaque page. Rien n'est ajouté dans la feuille (les plages de filtre ne bougent pas).
export function xlPrint(ws, title, headRow = 1, at = new Date()) {
  const t = String(title || "").replace(/&/g, "&&");
  ws.headerFooter = { oddHeader: "&L&B" + t + "&B&RExtrait du Cockpit BU ORC le " + at.toLocaleDateString("fr-FR"), oddFooter: "&CPage &P / &N" };
  ws.pageSetup = { ...(ws.pageSetup || {}), printTitlesRow: headRow + ":" + headRow };
  return ws;
}
