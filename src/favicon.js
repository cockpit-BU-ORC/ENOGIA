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
// v556 (maquette C choisie, « chiffre cerné », couleur qui ressort, « ne pas utiliser l'or ») : chiffre bleu ciel cerné de noir ; quand le nombre
// augmente, la flamme vacille ~0,7 s comme un brûleur qui s'allume, puis le chiffre apparaît en rebondissant (une seule fois).
const INK = "#F4D35E"; // v558 (« partir sur le Or royal », maquette v558-tons-or.html) : or royal du menu, cerné de noir
const badge = (n, k = 1, op = 1) => { const t = n > 99 ? "99+" : String(n), fs = t.length > 2 ? 200 : t.length > 1 ? 280 : 340, x = 512 - 16, y = 512 - 24;
  return '<g opacity="' + op.toFixed(2) + '" transform="translate(420 400) scale(' + k.toFixed(3) + ') translate(-420 -400)"><text x="' + x + '" y="' + y + '" text-anchor="end" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="' + fs
    + '" fill="' + INK + '" stroke="#000000" stroke-width="48" stroke-linejoin="round" paint-order="stroke">' + t + '</text></g>'; };
const clamp = x => Math.max(0, Math.min(1, x));
const outBack = t => { t = clamp(t); return 1 + 2.9 * Math.pow(t - 1, 3) + 1.9 * Math.pow(t - 1, 2); };
// Image de l'animation à ms millisecondes : flamme (rotation, étirement) puis chiffre ; null = image finale
const DUR = 1100;
const frame = ms => { if (ms == null || ms >= DUR) return { r: 0, sx: 1, sy: 1, k: 1, op: 1 };
  const p = clamp(ms / 700), amp = Math.sin(Math.PI * p), q = clamp((ms - 600) / 420);
  return { r: 7 * amp * Math.sin(ms / 38), sx: 1 - 0.04 * amp, sy: 1 + 0.1 * amp * Math.sin(ms / 55 + 1), k: outBack(q), op: clamp(q * 3) }; };
const flame = (head, z) => (z.r || z.sx !== 1 || z.sy !== 1 ? head.replace("translate(242 276) scale(3.05)", "translate(242 " + (276 + 120 * (1 - z.sy)).toFixed(1) + ") rotate(" + z.r.toFixed(2) + ") scale(" + (3.05 * z.sx).toFixed(3) + " " + (3.05 * z.sy).toFixed(3) + ")") : head);
// v545 : Chrome gardait favicon.ico (déclaré aussi) et ne relit pas une icône modifiée sur place ; on retire toutes les icônes d'onglet
// et on en pose une neuve à chaque changement. En plus, la pastille de l'application installée (navigator.setAppBadge).
const draw = (n, ms) => {
  try {
    document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]').forEach(l => l.parentNode.removeChild(l));
    const link = document.createElement("link"); link.rel = "icon"; link.type = "image/svg+xml";
    if (!n || !base) link.href = (process.env.PUBLIC_URL || "") + "/icon.svg";
    else { const i = base.lastIndexOf("</svg>"), z = frame(ms); link.href = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(flame(base.slice(0, i), z) + (z.op > 0 ? badge(n, z.k, z.op) : "") + base.slice(i)); }
    document.head.appendChild(link);
  } catch (e) { /* pas de document (tests) */ }
};
const calm = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return true; } };
const apply = (n, grew) => {
  clearInterval(timer);
  if (grew && n && base && !calm()) { const t0 = Date.now(); draw(n, 0); timer = setInterval(() => { const ms = Date.now() - t0; draw(n, ms); if (ms >= DUR) clearInterval(timer); }, 40); }
  else draw(n);
  try { if (typeof navigator !== "undefined" && navigator.setAppBadge) { if (n) navigator.setAppBadge(n).catch(() => {}); else if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {}); } } catch (e) { /* non pris en charge */ }
};
export function setFaviconBadge(n) {
  const k = Math.max(0, Number(n) || 0); if (k === last) return; const grew = last >= 0 && k > last; last = k;
  if (!k || base) { apply(k, grew); return; }
  if (typeof fetch !== "function") return;
  loading = loading || fetch((process.env.PUBLIC_URL || "") + "/icon.svg").then(r => r.text()).then(t => { base = t; }).catch(() => { loading = null; });
  loading.then(() => apply(last, false));
}
