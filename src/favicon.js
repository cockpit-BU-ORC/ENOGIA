// v525 ; v526 (« la couleur c'est mieux mais le logo non : prendre le logo ENOGIA avec le système de pastille ») : icône d'onglet = le logo
// ENOGIA blanc sur bleu nuit (public/icon.svg) ; le nombre de la cloche est posé dessus (comme Gmail), mis à jour par MentionBell.
// Le dessin est lu une fois depuis public/icon.svg, puis le nombre est ajouté au SVG.
// v546 (« la pastille n'est pas lisible : uniquement le chiffre en rouge, animé ? ») : plus de rond, le chiffre seul en grand, rouge,
// cerné de blanc pour rester lisible sur le logo ; quand le nombre augmente, il pulse deux fois (immobile si « réduire les animations »).
let base = null, loading = null, last = -1, timer = null;
// v551 (« pas belle du tout, la mettre comme Gmail, l'icône de base plus grand ») : logo en grand, pastille ronde rouge en haut à
// droite, nombre blanc, (v552 : « pas en rouge mais plutôt blanc noir » : pastille blanche, nombre noir) cerclée de la couleur du fond pour la détacher du logo ; k = respiration quand le nombre augmente.
// v554 (« sans le rond mais faire un liseré noir (contour) avec un chiffre en blanc ») : plus de pastille, le nombre seul en bas à
// droite, blanc cerné de noir, en grand pour rester lisible à 16 px.
const badge = (n, k = 1) => { const t = n > 99 ? "99+" : String(n), fs = (t.length > 2 ? 200 : t.length > 1 ? 280 : 340) * k, x = 512 - 16, y = 512 - 24;
  return '<text x="' + x + '" y="' + y + '" text-anchor="end" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="' + Math.round(fs)
    + '" fill="#FFFFFF" stroke="#000000" stroke-width="48" stroke-linejoin="round" paint-order="stroke">' + t + '</text>'; };
// v545 : Chrome gardait favicon.ico (déclaré aussi) et ne relit pas une icône modifiée sur place ; on retire toutes les icônes d'onglet
// et on en pose une neuve à chaque changement. En plus, la pastille de l'application installée (navigator.setAppBadge).
const draw = (n, k) => {
  try {
    document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]').forEach(l => l.parentNode.removeChild(l));
    const link = document.createElement("link"); link.rel = "icon"; link.type = "image/svg+xml";
    if (!n || !base) link.href = (process.env.PUBLIC_URL || "") + "/icon.svg";
    else { const i = base.lastIndexOf("</svg>"); link.href = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(base.slice(0, i) + badge(n, k) + base.slice(i)); }
    document.head.appendChild(link);
  } catch (e) { /* pas de document (tests) */ }
};
const calm = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return true; } };
const apply = (n, grew) => {
  clearInterval(timer); draw(n, 1);
  if (grew && n && base && !calm()) { const K = [1.12, 1, 1.12, 1]; let i = 0; timer = setInterval(() => { draw(n, K[i++]); if (i >= K.length) clearInterval(timer); }, 160); }
  try { if (typeof navigator !== "undefined" && navigator.setAppBadge) { if (n) navigator.setAppBadge(n).catch(() => {}); else if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {}); } } catch (e) { /* non pris en charge */ }
};
export function setFaviconBadge(n) {
  const k = Math.max(0, Number(n) || 0); if (k === last) return; const grew = last >= 0 && k > last; last = k;
  if (!k || base) { apply(k, grew); return; }
  if (typeof fetch !== "function") return;
  loading = loading || fetch((process.env.PUBLIC_URL || "") + "/icon.svg").then(r => r.text()).then(t => { base = t; }).catch(() => { loading = null; });
  loading.then(() => apply(last, false));
}
