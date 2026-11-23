// v525 (« pour l'icône, garder la pastille de notification et une couleur bien sombre, bleu premium, proche d'ENOGIA ») : icône d'onglet =
// le cadran de pilotage sur un bleu nuit tiré du pétrole du logo ENOGIA (#00465E), arc turquoise ENOGIA ; pastille rouge = nombre de
// choses qui attendent dans la cloche (comme Gmail), mise à jour par MentionBell. Même dessin que public/icon.svg (sans pastille).
export function iconSvg(n) {
  const badge = n > 0 ? '<circle cx="384" cy="128" r="118" fill="#D92D20" stroke="#04192A" stroke-width="16"/><text x="384" y="' + (n > 9 ? 170 : 176) + '" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="' + (n > 9 ? 120 : 150) + '" fill="#fff">' + (n > 99 ? "99" : n) + "</text>" : "";
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">'
    + '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0A2E45"/><stop offset="1" stop-color="#03131F"/></linearGradient>'
    + '<linearGradient id="a" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#0096A8"/><stop offset="1" stop-color="#3FD0C9"/></linearGradient></defs>'
    + '<rect width="512" height="512" rx="112" fill="url(#g)"/><rect x="8" y="8" width="496" height="496" rx="104" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="4"/>'
    + '<path d="M112 330a144 144 0 1 1 288 0" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="52" stroke-linecap="round"/>'
    + '<path d="M112 330a144 144 0 0 1 218-123" fill="none" stroke="url(#a)" stroke-width="52" stroke-linecap="round"/>'
    + '<path d="M256 330 L336 228" stroke="#fff" stroke-width="30" stroke-linecap="round"/><circle cx="256" cy="330" r="34" fill="#fff"/>'
    + badge + "</svg>";
}
let last = -1;
export function setFaviconBadge(n) {
  const k = Math.max(0, Number(n) || 0); if (k === last) return; last = k;
  try {
    let link = document.querySelector('link[rel="icon"][type="image/svg+xml"]');
    if (!link) { link = document.createElement("link"); link.rel = "icon"; link.type = "image/svg+xml"; document.head.appendChild(link); }
    link.href = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(iconSvg(k));
  } catch (e) { /* pas de document (tests) */ }
}
