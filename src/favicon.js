// v525 ; v526 (« la couleur c'est mieux mais le logo non : prendre le logo ENOGIA avec le système de pastille ») : icône d'onglet = le logo
// ENOGIA blanc sur bleu nuit (public/icon.svg) ; la pastille rouge du nombre de la cloche est posée dessus (comme Gmail), mise à jour
// par MentionBell. Le dessin est lu une fois depuis public/icon.svg, puis la pastille est ajoutée au SVG.
let base = null, loading = null, last = -1;
const badge = n => '<circle cx="388" cy="124" r="116" fill="#D92D20" stroke="#03131F" stroke-width="16"/><text x="388" y="' + (n > 9 ? 166 : 172) + '" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="' + (n > 9 ? 118 : 148) + '" fill="#fff">' + (n > 99 ? "99" : n) + "</text>";
// v545 (« la pastille sur l'icône de l'onglet ne fonctionne pas en bêta ») : Chrome gardait favicon.ico (déclaré aussi) et ne relit
// pas une icône modifiée sur place ; on retire toutes les icônes d'onglet et on en pose une neuve à chaque changement. En plus, la
// pastille de l'application installée (navigator.setAppBadge), comme Gmail.
const apply = n => {
  try {
    document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]').forEach(l => l.parentNode.removeChild(l));
    const link = document.createElement("link"); link.rel = "icon"; link.type = "image/svg+xml";
    if (!n || !base) link.href = (process.env.PUBLIC_URL || "") + "/icon.svg";
    else { const i = base.lastIndexOf("</svg>"); link.href = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(base.slice(0, i) + badge(n) + base.slice(i)); }
    document.head.appendChild(link);
  } catch (e) { /* pas de document (tests) */ }
  try { if (typeof navigator !== "undefined" && navigator.setAppBadge) { if (n) navigator.setAppBadge(n).catch(() => {}); else if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {}); } } catch (e) { /* non pris en charge */ }
};
export function setFaviconBadge(n) {
  const k = Math.max(0, Number(n) || 0); if (k === last) return; last = k;
  if (!k || base) { apply(k); return; }
  if (typeof fetch !== "function") return;
  loading = loading || fetch((process.env.PUBLIC_URL || "") + "/icon.svg").then(r => r.text()).then(t => { base = t; }).catch(() => { loading = null; });
  loading.then(() => apply(last));
}
