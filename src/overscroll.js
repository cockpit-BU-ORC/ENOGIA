// v764 (demandé : « quand on défile sur des listes, un système de ressort quand on arrive à la fin ») : à la molette ou au pavé
// tactile, une zone qui défile (Liste, Gantt, Calendrier, tableaux…) arrivée en bas (v770 : plus en haut) s'étire un peu dans le sens du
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

const MAX_RAW = 600, RELEASE_MS = 160, CAP = 48; // étirement visible plafonné à 48 px
// v769 (demandé : « l'effet ressort doit être plus smooth ») : le contenu ne saute plus d'un cran de molette à l'autre — un ressort
// sans rebond (amortissement critique) le mène vers sa cible à chaque image : vite pendant le geste, plus doucement au retour.
export const RESP_PULL = 0.11, RESP_BACK = 0.42; // temps de réponse du ressort (s) : suivre le geste / revenir en place
export function springStep(pos, vel, target, resp, dt) {
  const k = Math.pow((2 * Math.PI) / resp, 2), c = 2 * Math.sqrt(k); // amortissement critique : pas de dépassement
  let p = pos, v = vel; const T = Math.min(dt, 1 / 30), n = Math.ceil(T * 480), h = T / n; // petits pas : stable même pour un ressort raide
  for (let i = 0; i < n; i++) { v += (k * (target - p) - c * v) * h; p += v * h; }
  return { pos: p, vel: v };
}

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
  const raf = win.requestAnimationFrame ? win.requestAnimationFrame.bind(win) : fn => win.setTimeout(() => fn(Date.now()), 16);
  const loop = (sc, s) => { if (s.run) return; s.run = true; let last = null;
    const tick = t => { const dt = last == null ? 1 / 60 : Math.max(0.001, (t - last) / 1000); last = t;
      const n = springStep(s.pos || 0, s.vel || 0, s.target || 0, s.target ? RESP_PULL : RESP_BACK, dt); s.pos = n.pos; s.vel = n.vel;
      const kid = s.kid; if (!kid) { s.run = false; return; }
      if (!s.target && Math.abs(s.pos) < 0.15 && Math.abs(s.vel) < 2) { s.pos = 0; s.vel = 0; s.run = false; kid.style.transform = ""; kid.style.willChange = ""; return; }
      kid.style.transform = "translate3d(0," + s.pos.toFixed(2) + "px,0)"; raf(tick); };
    raf(tick); };
  const release = sc => { const s = st.get(sc); if (!s || !s.kid) return; s.raw = 0; s.target = 0; clearTimeout(s.t); loop(sc, s); };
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
    if (dir < 0) { if (s.raw) release(sc); return; } // v770 (« pas d'effet ressort vers le haut, uniquement en bas ») : seulement en bas de la zone
    // un parent (ou la page) peut encore défiler dans ce sens : on le laisse faire
    for (let n = sc.parentElement; n && n !== doc.body; n = n.parentElement) if (canScroll(n, dir)) return;
    if (canScroll(root, dir)) return;
    const kid = sc.firstElementChild;
    if (!kid || (kid.style.transform && !s.raw && !s.run)) return; // contenu déjà transformé par la page : on n'y touche pas
    s.kid = kid;
    s.raw = Math.max(-MAX_RAW, Math.min(MAX_RAW, (s.raw || 0) - dy * 0.4)); // un cran de molette ≈ 20 px
    if (Math.sign(s.raw) === dir) { release(sc); return; } // geste inversé
    s.target = Math.max(-CAP, Math.min(CAP, rubber(s.raw, sc.clientHeight)));
    kid.style.transition = "none"; kid.style.willChange = "transform"; loop(sc, s);
    clearTimeout(s.t); s.t = setTimeout(() => release(sc), RELEASE_MS);
  }, { passive: true });
}
