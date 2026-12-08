// v764 (demandé : « quand on défile sur des listes, un système de ressort quand on arrive à la fin ») : à la molette ou au pavé
// tactile, une zone qui défile (Liste, Gantt, Calendrier, tableaux…) arrivée en haut ou en bas s'étire un peu dans le sens du
// geste puis revient en place (ressort). Seulement le contenu de la zone bouge (transform), jamais son cadre.
// Pas sur Mac / iPhone / iPad (le navigateur le fait déjà), pas au doigt (Chrome Android étire déjà la page), rien si « réduire
// les animations ». La page elle-même n'est pas concernée, ni une zone dont un parent peut encore défiler dans ce sens (le
// défilement passe alors au parent, comme avant). Une zone peut refuser le ressort avec l'attribut data-no-spring.

// Résistance croissante (formule du rubber-banding d'iOS) : plus on pousse, moins le contenu suit ; jamais plus de 0,55 × la hauteur.
export function rubber(raw, dim, c = 0.55) {
  const a = Math.abs(raw), d = Math.max(1, dim);
  const v = (a * d * c) / (d + c * a);
  return Math.sign(raw) * v;
}

const MAX_RAW = 600, RELEASE_MS = 140, CAP = 56; // étirement visible plafonné à 56 px

const canScroll = (n, dir) => {
  if (!n || n.scrollHeight <= n.clientHeight + 1) return false;
  const oy = getComputedStyle(n).overflowY;
  if (!/(auto|scroll)/.test(oy)) return false;
  return dir < 0 ? n.scrollTop > 0 : n.scrollTop + n.clientHeight < n.scrollHeight - 1;
};
const isScroller = n => { if (!n || n.scrollHeight <= n.clientHeight + 1) return false; return /(auto|scroll)/.test(getComputedStyle(n).overflowY); };

export function installOverscroll(win = typeof window !== "undefined" ? window : null) {
  if (!win || win.__enogiaSpring) return;
  const nav = win.navigator || {};
  if (/Mac|iPhone|iPad|iPod/.test(nav.platform || nav.userAgent || "")) return;
  win.__enogiaSpring = true;
  const doc = win.document, root = doc.scrollingElement || doc.documentElement;
  const reduce = () => !!(win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const st = new WeakMap();
  const release = sc => {
    const s = st.get(sc); if (!s || !s.kid) return;
    const kid = s.kid; s.raw = 0; clearTimeout(s.t);
    kid.style.transition = "transform var(--e-dur-menu, 240ms) var(--e-ease, cubic-bezier(.16,1,.3,1))";
    kid.style.transform = "";
    const done = () => { if (!s.raw) { kid.style.transition = ""; kid.style.willChange = ""; } kid.removeEventListener("transitionend", done); };
    kid.addEventListener("transitionend", done);
  };
  win.addEventListener("wheel", e => {
    if (e.ctrlKey || e.defaultPrevented || reduce()) return;
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
    if (!dy || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const dir = dy < 0 ? -1 : 1;
    // zone qui défile la plus proche du pointeur
    let sc = null;
    for (let n = e.target instanceof win.Element ? e.target : null; n && n !== doc.body && n !== root; n = n.parentElement) {
      if (n.hasAttribute("data-no-spring")) return;
      if (isScroller(n)) { sc = n; break; }
    }
    if (!sc) return;
    const s = st.get(sc) || {}; st.set(sc, s);
    if (canScroll(sc, dir)) { if (s.raw) release(sc); return; }
    // un parent (ou la page) peut encore défiler dans ce sens : on le laisse faire
    for (let n = sc.parentElement; n && n !== doc.body; n = n.parentElement) if (canScroll(n, dir)) return;
    if (canScroll(root, dir)) return;
    const kid = sc.firstElementChild;
    if (!kid || (kid.style.transform && !s.raw)) return; // contenu déjà transformé par la page : on n'y touche pas
    s.kid = kid;
    s.raw = Math.max(-MAX_RAW, Math.min(MAX_RAW, (s.raw || 0) - dy * 0.5)); // un cran de molette ≈ 25 px
    if (Math.sign(s.raw) === dir) { release(sc); return; } // geste inversé
    const off = Math.max(-CAP, Math.min(CAP, rubber(s.raw, sc.clientHeight)));
    kid.style.transition = "none"; kid.style.willChange = "transform";
    kid.style.transform = "translateY(" + off.toFixed(1) + "px)";
    clearTimeout(s.t); s.t = setTimeout(() => release(sc), RELEASE_MS);
  }, { passive: true });
}
