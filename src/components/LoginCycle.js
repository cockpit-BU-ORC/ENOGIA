// v450 (maquettes v452 / v453, d'après le schéma de cycle fourni par Gabriel ; « le lancement se fait en même temps que la connexion
// Google ») : cycle ORC animé de l'écran de connexion — pompe en bas, échangeurs verticaux à serpentin, turbine en haut, rouge pour le
// chaud, turquoise pour le froid. À l'arrêt tant qu'on n'a pas cliqué ; `run` = 1 lance le démarrage en cinq étapes (la source chaude
// arrive, le liquide bout, la turbine accélère, la puissance monte, cycle stabilisé) ; `run` = 2 (connexion faite) finit vite ; retour
// à 0 = arrêt. Cet écran a son propre style, plus libre que le reste du site (demandé) : animation continue pilotée image par image,
// sans bibliothèque ; à l'arrêt complet si l'appareil demande moins de mouvement. Chargé à la demande (jamais dans le paquet de départ).
// v466 (demandé : « ça manque de fluidité », « des animations plus poussées », « je dois bien voir que le cycle se lance ») :
//  · à l'arrêt, le circuit est gris ; au démarrage la couleur remonte le circuit depuis la pompe, dans le sens du fluide ;
//  · l'évaporateur se charge en chaleur, le condenseur en froid ; la tuyauterie chaude prend un halo ;
//  · le fluide est fait de traits qui filent (plus de points), chacun à sa vitesse ;
//  · un cadran au centre de la boucle donne la puissance, de 0 à 100 kW, et l'état du cycle ;
//  · des impulsions partent de la turbine vers « Énergie électrique » ; une onde part du cadran quand le cycle est stabilisé.
// v467 (demandé : « revoir les échangeurs et la pompe », « les tuyaux ne sont pas super beaux ») : tuyaux en volume (contour, couleur,
// reflet) aux angles arrondis, brides aux raccords, échangeurs à calandre et plaques, pompe à volute et roue à aubes, turbine sur son
// arbre ; les circuits de la source chaude et du refroidissement sont des tubes pleins où file un trait clair (plus de pointillés).
import React, { useEffect, useRef } from "react";
import { T, cycleTokens } from "../theme";

const KT = [0, .158, .301, .451, .515, .658, .801, 1], RAD = [2.4, 2.4, 4, 4.2, 5.8, 5.8, 2.6, 2.4], OPA = [.95, .95, .9, .9, .6, .6, .95, .95];
const seg = f => { for (let k = 1; k < KT.length; k++) if (f <= KT[k]) return [k - 1, (f - KT[k - 1]) / (KT[k] - KT[k - 1])]; return [KT.length - 2, 1]; };
const N = 64, NE = 4, STEPS = [300, 1600, 3000, 4400, 6000];
const REVEAL = [.14, .48, 1, 1, 1]; // part du circuit en couleur à chaque étape (la couleur avance depuis la pompe)
const ARC = 273.3, CIRC = 364.4;   // cadran : arc de 270° sur un cercle de rayon 58
const STATE = ["à l'arrêt", "la source chaude arrive", "le liquide bout", "la turbine accélère", "la puissance monte", "cycle en marche"];
const fmt = v => v.toFixed(1).replace(".", ",");
const SPIN = { transformBox: "fill-box", transformOrigin: "center", animation: "enogiaSpin 1s linear infinite" };
// v467 : boucle aux angles arrondis ; trois tronçons pour les dégradés (liquide qui chauffe, détente, vapeur qui refroidit)
const LOOP = "M356 530 H257 a22 22 0 0 1 -22 -22 V152 a22 22 0 0 1 22 -22 H513 a22 22 0 0 1 22 22 V508 a22 22 0 0 1 -22 22 H424";
const SEGS = [["M356 530 H257 a22 22 0 0 1 -22 -22 V152 a22 22 0 0 1 22 -22 H345", "url(#lcL)"], ["M435 130 H513", "url(#lcT)"], ["M511 130 H513 a22 22 0 0 1 22 22 V508 a22 22 0 0 1 -22 22 H424", "url(#lcR)"]];
// hélice autour du tuyau : `front` passe devant (trait plein), `back` derrière (trait pâle) ; dir = 1 descend depuis la gauche, -1 monte depuis la droite
const helix = (cx, y0, dir) => { const front = [], back = []; for (let i = 0; i < 7; i++) { const y = y0 + dir * i * 22;
  if (dir > 0) { front.push("M" + (cx - 22) + " " + y + " a22 7 0 0 0 44 11"); back.push("M" + (cx + 22) + " " + (y + 11) + " a22 7 0 0 0 -44 11"); }
  else { front.push("M" + (cx + 22) + " " + y + " a22 7 0 0 1 -44 -11"); back.push("M" + (cx - 22) + " " + (y - 11) + " a22 7 0 0 1 44 -11"); } }
  return [front.join(" "), back.join(" ")]; };
const HOT = helix(235, 252, 1), COLD = helix(535, 406, -1), ELEC = "M385 68 V25 H470";
export const CYCLE_STEPS = ["La source chaude arrive", "Le liquide bout, la pression monte", "La turbine accélère", "La puissance monte", "Cycle stabilisé"];

export function LoginCycle({ run = 0, onStep }) {
  const C = cycleTokens(), svg = useRef(null), loop = useRef(null), dots = useRef([]), sparks = useRef([]), R = useRef({});
  const st = useRef({ flow: 0, power: 0, press: 1, temp: 20, mouse: 1, boost: 0, S: -1, t0: 0, last: 0, f: null, v: null, p: 0, heat: 0, cool: 0, e: 0 });
  const runRef = useRef(0), stepCb = useRef(onStep); stepCb.current = onStep;
  // changement d'ordre : départ, fin accélérée (connexion faite) ou arrêt
  useEffect(() => { const s = st.current, now = performance.now();
    if (run === 1 && runRef.current !== 1) s.t0 = now;
    if (run === 2) { s.t2 = now; s.base = s.S >= 0 ? STEPS[s.S] : 0; } // on repart de l'étape atteinte, à quatre fois la vitesse
    runRef.current = run; }, [run]);
  useEffect(() => {
    const s = st.current, el = svg.current, path = loop.current; if (!el || !path || !path.getTotalLength) return undefined; // navigateur sans mesure de tracé : le schéma reste fixe
    const r = R.current, LEN = path.getTotalLength(), ELEN = r.epath ? r.epath.getTotalLength() : 0, reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (!s.f) { s.f = Array.from({ length: N }, (_, i) => i / N); s.v = Array.from({ length: N }, (_, i) => .82 + ((i * 37) % 17) / 17 * .36); }
    if (r.mask) r.mask.setAttribute("stroke-dasharray", LEN + " " + LEN);
    const rate = (node, k) => { const a = node && node.getAnimations ? node.getAnimations() : []; if (a[0]) a[0].playbackRate = Math.max(.001, k); };
    const setStep = n => { if (s.S === n) return; s.S = n; ["hot", "bub", "drop", "elec", "coldc"].forEach((k, i) => { const g = r[k]; if (g) g.style.opacity = n >= [0, 1, 2, 3, 2][i] ? 1 : .18; });
      if (r.state) r.state.textContent = STATE[n + 1];
      if (n === 4 && r.ring && r.ring.animate && !reduce) r.ring.animate([{ transform: "scale(1)", opacity: .75 }, { transform: "scale(2.7)", opacity: 0 }], { duration: 1200, easing: "cubic-bezier(.16,1,.3,1)" });
      if (stepCb.current) stepCb.current(n); };
    // fluide : des traits qui filent le long de la boucle, plus épais et plus pâles en vapeur
    const place = () => { const tail = 6 + 16 * Math.min(1, s.flow); for (let i = 0; i < N; i++) { const c = dots.current[i]; if (!c) continue; const d = s.f[i] * LEN, p = path.getPointAtLength(d), q = path.getPointAtLength(Math.max(0, d - tail)), [a, u] = seg(s.f[i]);
      c.setAttribute("x1", p.x.toFixed(1)); c.setAttribute("y1", p.y.toFixed(1)); c.setAttribute("x2", q.x.toFixed(1)); c.setAttribute("y2", q.y.toFixed(1));
      c.setAttribute("stroke-width", ((RAD[a] + (RAD[a + 1] - RAD[a]) * u) * 1.5).toFixed(1)); c.setAttribute("opacity", (OPA[a] + (OPA[a + 1] - OPA[a]) * u).toFixed(2)); } };
    const paint = () => {
      if (r.rT) r.rT.textContent = Math.round(s.temp) + " °C"; if (r.rP) r.rP.textContent = fmt(s.press) + " bar"; if (r.kw) r.kw.textContent = Math.round(s.power);
      if (r.mask) r.mask.setAttribute("stroke-dashoffset", (LEN * (1 - s.p)).toFixed(1));
      if (r.glow) r.glow.style.opacity = (Math.min(1, s.p) * (.35 + .25 * Math.min(1, s.flow))).toFixed(2);
      if (r.heat) { r.heat.setAttribute("y", (438 - 216 * s.heat).toFixed(1)); r.heat.setAttribute("height", (216 * s.heat).toFixed(1)); }
      if (r.cool) r.cool.setAttribute("height", (216 * s.cool).toFixed(1));
      if (r.dial) { r.dial.setAttribute("stroke-dasharray", (ARC * Math.min(1, s.power / 100)).toFixed(1) + " " + CIRC); r.dial.style.opacity = s.power > .6 ? 1 : 0; }
      if (r.halo) { r.halo.setAttribute("r", (30 + 10 * Math.min(1.2, s.flow)).toFixed(1)); r.halo.style.opacity = (.32 * Math.min(1, s.flow)).toFixed(2); }
      if (r.dots) r.dots.style.opacity = Math.min(1, s.flow * 1.5).toFixed(2);
      for (let i = 0; i < NE; i++) { const c = sparks.current[i]; if (!c || !r.epath) continue; const k = (s.e + i / NE) % 1, p = r.epath.getPointAtLength(k * ELEN);
        c.setAttribute("cx", p.x.toFixed(1)); c.setAttribute("cy", p.y.toFixed(1)); c.setAttribute("opacity", (Math.min(1, s.power / 60) * Math.sin(Math.PI * k)).toFixed(2)); } };
    if (reduce) { // pas de mouvement : à l'arrêt, ou stabilisé dès que la connexion est demandée
      const sync = () => { const on = runRef.current > 0; setStep(on ? 4 : -1); s.temp = on ? 112 : 20; s.press = on ? 11.4 : 1; s.power = on ? 100 : 0; s.p = s.heat = s.cool = s.flow = on ? 1 : 0; place(); paint(); };
      try { el.pauseAnimations(); } catch (e) { /* rien */ } el.querySelectorAll("[data-spin],[data-coil]").forEach(n => { n.style.animation = "none"; });
      sync(); const id = setInterval(sync, 400); return () => clearInterval(id); }
    let raf = 0; s.last = performance.now();
    const to = (cur, goal, k, dt) => cur + (goal - cur) * Math.min(1, dt * k);
    const frame = now => { const dt = Math.min(50, now - s.last) / 1000; s.last = now; const mode = runRef.current;
      if (mode === 0) setStep(-1); else { const e2 = mode === 2 ? (s.base || 0) + (now - (s.t2 || now)) * 4 : now - s.t0; for (let n = STEPS.length - 1; n >= 0; n--) if (e2 >= STEPS[n]) { if (s.S < n) setStep(n); break; } }
      const k = mode === 2 ? 3 : 1, target = s.S >= 2 ? 1 : 0;
      s.flow = to(s.flow, target * s.mouse + s.boost, 1.6, dt); s.boost *= Math.pow(.25, dt);
      s.p = to(s.p, s.S >= 0 ? REVEAL[s.S] : 0, (s.S >= 0 ? 1.5 : 2.4) * k, dt);          // la couleur avance dans la tuyauterie (et se retire à l'arrêt)
      s.heat = to(s.heat, s.S >= 0 ? 1 : 0, .9 * k, dt); s.cool = to(s.cool, s.S >= 2 ? 1 : 0, .9 * k, dt);
      s.temp = to(s.temp, s.S >= 0 ? 112 : 20, .9 * k, dt); s.press = to(s.press, s.S >= 1 ? 11.4 : 1, .8 * k, dt); s.power = to(s.power, s.S >= 3 ? 100 * Math.min(1.12, s.flow) : 0, 1.1 * k, dt);
      s.e = (s.e + dt * (.35 + .5 * Math.min(1, s.power / 100))) % 1;
      rate(r.rotor, s.flow * 1.5); rate(r.imp, s.flow * .8);
      for (let i = 0; i < N; i++) s.f[i] = (s.f[i] + dt * s.flow * .075 * s.v[i]) % 1;
      place(); paint();
      raf = requestAnimationFrame(frame); };
    raf = requestAnimationFrame(frame);
    const vis = () => { if (document.hidden) cancelAnimationFrame(raf); else { s.last = performance.now(); raf = requestAnimationFrame(frame); } };
    document.addEventListener("visibilitychange", vis);
    return () => { cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", vis); };
  }, []);
  const ref = k => n => { R.current[k] = n; };
  const move = e => { const b = e.currentTarget.getBoundingClientRect(); st.current.mouse = .7 + .6 * Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)); };
  const fx = { opacity: .18, transition: "opacity .8s ease" }, box = { fill: C.pan, strokeWidth: 1.5 }, lab = { fontFamily: T.font, fontSize: 15, fontWeight: 500, fill: C.txt }, cap = { fontFamily: T.font, fontSize: 14, fontWeight: 600, fill: C.txt, letterSpacing: ".02em" }, bt = { fontFamily: T.font, fontSize: 15, fontWeight: 600 }, val = { fontFamily: T.fontMono, fontSize: 14, fontWeight: 600 };
  // tuyau en volume : contour, couleur, reflet au centre
  const tube = (d, stroke, w, key) => <g key={key} fill="none" strokeLinejoin="round"><path d={d} stroke={C.edge} strokeWidth={w + 3} /><path d={d} stroke={stroke} strokeWidth={w} /><path d={d} stroke={C.shine} strokeWidth={w * .24} /></g>;
  // circuit annexe (source chaude, refroidissement, électricité) : tube plein où file un trait clair
  const feed = (d, stroke) => <g fill="none" strokeLinejoin="round" strokeLinecap="round"><path d={d} stroke={C.edge} strokeWidth="11" /><path d={d} stroke={stroke} strokeWidth="8" /><path data-coil="1" className="e-cyc-coil" d={d} stroke={C.dot} strokeOpacity=".7" strokeWidth="2.2" /></g>;
  const flangeH = (x, y) => <rect x={x - 15} y={y - 4} width="30" height="8" rx="2" fill={C.hxs} />;
  const flangeV = (x, y) => <rect x={x - 4} y={y - 14} width="8" height="28" rx="2" fill={C.hxs} />;
  // échangeur à serpentin : calandre translucide (le tuyau du fluide se voit au travers), fonds, brides ; `clip` découpe la charge
  // serpentin de la source ou du refroidissement, enroulé autour du tuyau : [devant, derrière]
  const coil = ([front, back], stroke) => <g fill="none" strokeLinecap="round"><path d={back} stroke={stroke} strokeWidth="5" strokeOpacity=".4" /><path d={front} stroke={C.edge} strokeWidth="9" /><path d={front} stroke={stroke} strokeWidth="6.5" /><path data-coil="1" className="e-cyc-coil" d={front} stroke={C.dot} strokeOpacity=".7" strokeWidth="2" /></g>;
  const exch = (x, clip) => <g>
    <clipPath id={clip}><rect x={x} y="222" width="60" height="216" rx="20" /></clipPath>
    <rect x={x} y="222" width="60" height="216" rx="20" fill={C.hx} fillOpacity=".6" stroke={C.hxs} strokeWidth="2" />
    <g fill={C.hxs} fillOpacity=".3" clipPath={"url(#" + clip + ")"}><rect x={x} y="222" width="60" height="16" /><rect x={x} y="422" width="60" height="16" /></g>
    {flangeH(x + 30, 218)}{flangeH(x + 30, 442)}</g>;
  return <svg ref={svg} viewBox="0 0 760 650" role="img" aria-label="Cycle ORC : la pompe met le liquide sous pression, l'évaporateur le vaporise, la turbine le détend et produit l'électricité, le condenseur le ramène à l'état liquide"
    onPointerMove={move} onPointerLeave={() => { st.current.mouse = 1; }} style={{ width: "100%", height: "auto", maxHeight: "min(660px, 92dvh)", display: "block" }}>
    <defs>
      <linearGradient id="lcL" gradientUnits="userSpaceOnUse" x1="0" y1="530" x2="0" y2="130"><stop offset="0" stopColor={C.cold} /><stop offset=".3" stopColor={C.cold} /><stop offset=".75" stopColor={C.hot} /><stop offset="1" stopColor={C.hot} /></linearGradient>
      <linearGradient id="lcT" gradientUnits="userSpaceOnUse" x1="435" y1="0" x2="535" y2="0"><stop offset="0" stopColor={C.hot} /><stop offset="1" stopColor={C.lp} /></linearGradient>
      <linearGradient id="lcR" gradientUnits="userSpaceOnUse" x1="0" y1="130" x2="0" y2="530"><stop offset="0" stopColor={C.lp} /><stop offset=".3" stopColor={C.lp} /><stop offset=".75" stopColor={C.cold} /><stop offset="1" stopColor={C.cold} /></linearGradient>
      <linearGradient id="lcH" gradientUnits="userSpaceOnUse" x1="0" y1="245" x2="0" y2="405"><stop offset="0" stopColor={C.hot} /><stop offset="1" stopColor={C.cold} /></linearGradient>
      <linearGradient id="lcC" gradientUnits="userSpaceOnUse" x1="0" y1="410" x2="0" y2="245"><stop offset="0" stopColor={C.cold} /><stop offset="1" stopColor={C.warm} /></linearGradient>
      <linearGradient id="lcD" gradientUnits="userSpaceOnUse" x1="327" y1="0" x2="443" y2="0"><stop offset="0" stopColor={C.cold} /><stop offset="1" stopColor={C.hot} /></linearGradient>
      <filter id="lcG" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7" /></filter>
      {/* la couleur n'apparaît que sur la partie du circuit déjà gagnée par le fluide */}
      <mask id="lcM" maskUnits="userSpaceOnUse" x="0" y="0" width="760" height="650"><path ref={ref("mask")} d={LOOP} fill="none" stroke="#fff" strokeWidth="40" strokeLinejoin="round" strokeDasharray="1500 1500" strokeDashoffset="1500" /></mask>
    </defs>
    <path ref={loop} d={LOOP + " Z"} fill="none" stroke="none" />
    {/* tuyauterie à l'arrêt, puis sa couleur et son halo */}
    {tube(LOOP, C.idle, 12)}
    <g ref={ref("glow")} mask="url(#lcM)" filter="url(#lcG)" style={{ opacity: 0 }} fill="none">{SEGS.map(([d, c]) => <path key={d} d={d} stroke={c} strokeWidth="18" />)}</g>
    <g mask="url(#lcM)">{SEGS.map(([d, c]) => tube(d, c, 12, d))}</g>
    <g ref={ref("dots")} style={{ opacity: 0 }} stroke={C.dot} strokeLinecap="round">{Array.from({ length: N }, (_, i) => <line key={i} ref={n => { dots.current[i] = n; }} strokeWidth="4" />)}</g>
    {/* évaporateur et source chaude */}
    {exch(205, "lcE1")}
    <rect ref={ref("heat")} x="205" y="430" width="60" height="0" fill={C.hot} opacity=".22" clipPath="url(#lcE1)" />
    <g ref={ref("hot")} style={fx}>{feed("M160 252 H213", C.hot)}{feed("M213 406 H190", C.cold)}{coil(HOT, "url(#lcH)")}<path d="M160 240 l22 12 l-22 12 Z" fill={C.hot} /><path d="M190 394 l-22 12 l22 12 Z" fill={C.cold} /></g>
    <g ref={ref("bub")} style={fx} fill={C.dot}>{Array.from({ length: 10 }, (_, i) => { const d = (1.6 + (i % 3) * .45) + "s", b = (-i * .31) + "s";
      return <circle key={i} cx={215 + (i % 4) * 13} cy="420" r="2"><animate attributeName="cy" values="424;236" dur={d} begin={b} repeatCount="indefinite" /><animate attributeName="r" values="1.2;3.6" dur={d} begin={b} repeatCount="indefinite" /><animate attributeName="opacity" values="0;.95;0" dur={d} begin={b} repeatCount="indefinite" /></circle>; })}</g>
    <rect x="35" y="215" width="125" height="58" rx="8" {...box} stroke={C.hot} /><text x="97" y="240" textAnchor="middle" style={bt} fill={C.hot}>Source</text><text x="97" y="260" textAnchor="middle" style={bt} fill={C.hot}>chaude</text>
    <text ref={ref("rT")} x="97" y="296" textAnchor="middle" style={val} fill={C.hot}>20 °C</text>
    {/* turbine sur son arbre, et énergie électrique */}
    <path ref={ref("epath")} d={ELEC} fill="none" stroke="none" />
    <g ref={ref("elec")} style={fx}>{feed(ELEC, C.hot)}<path d="M468 10 l26 15 l-26 15 Z" fill={C.hot} /></g>
    <g fill={C.dot}>{Array.from({ length: NE }, (_, i) => <circle key={i} ref={n => { sparks.current[i] = n; }} r="4.5" opacity="0" />)}</g>
    <circle ref={ref("halo")} cx="392" cy="130" r="30" fill={C.hot} filter="url(#lcG)" style={{ opacity: 0 }} />
    <rect x="377" y="58" width="16" height="22" rx="3" fill={C.hx} stroke={C.hxs} strokeWidth="1.5" />
    <path d="M345 103 L435 68 V192 L345 157 Z" fill={C.hx} stroke={C.hxs} strokeWidth="2" strokeLinejoin="round" onClick={() => { st.current.boost = 1.2; }} style={{ cursor: "pointer" }} />
    {flangeV(341, 130)}{flangeV(439, 130)}
    <circle cx="392" cy="130" r="31" fill={C.pan} fillOpacity=".55" stroke={C.hxs} strokeOpacity=".55" strokeWidth="1.5" style={{ pointerEvents: "none" }} />
    <g ref={ref("rotor")} data-spin="1" style={{ ...SPIN, pointerEvents: "none" }}><circle cx="392" cy="130" r="26" fill="none" /><g fill={C.hxs}><path d="M392 130 L392 106 Q404 108 407 117 Z" /><path d="M392 130 L412.8 118 Q417 129 410 137 Z" /><path d="M392 130 L412.8 142 Q405 152 395 151 Z" /><path d="M392 130 L392 154 Q380 152 377 143 Z" /><path d="M392 130 L371.2 142 Q367 131 374 123 Z" /><path d="M392 130 L371.2 118 Q379 108 389 109 Z" /></g><circle cx="392" cy="130" r="5" fill={C.pan} stroke={C.hxs} strokeWidth="1.5" /></g>
    <rect x="495" y="5" width="200" height="40" rx="8" {...box} stroke={C.hot} /><text x="595" y="31" textAnchor="middle" style={bt} fill={C.hot}>Énergie électrique</text>
    <text x="390" y="220" textAnchor="middle" style={cap}>TURBINE</text>
    {/* condenseur et refroidissement */}
    {exch(505, "lcE2")}
    <rect ref={ref("cool")} x="505" y="222" width="60" height="0" fill={C.cold} opacity=".24" clipPath="url(#lcE2)" />
    <g ref={ref("coldc")} style={fx}>{feed("M605 406 H557", C.cold)}{feed("M557 252 H580", C.warm)}{coil(COLD, "url(#lcC)")}<path d="M578 240 l22 12 l-22 12 Z" fill={C.warm} /><path d="M612 394 l-22 12 l22 12 Z" fill={C.cold} /></g>
    <g ref={ref("drop")} style={fx} fill={C.dot}>{Array.from({ length: 9 }, (_, i) => { const d = (1.5 + (i % 3) * .4) + "s", b = (-i * .29) + "s";
      return <circle key={i} cx={548 + (i % 3) * 6} cy="240" r="2"><animate attributeName="cy" values="238;424" dur={d} begin={b} repeatCount="indefinite" /><animate attributeName="opacity" values="0;.95;0" dur={d} begin={b} repeatCount="indefinite" /></circle>; })}</g>
    <rect x="610" y="385" width="140" height="48" rx="8" {...box} stroke={C.cold} /><text x="680" y="415" textAnchor="middle" style={bt} fill={C.coldInk}>Refroidissement</text>
    {/* cadran central : la puissance monte de 0 à 100 kW pendant le démarrage */}
    <circle ref={ref("ring")} cx="385" cy="330" r="58" fill="none" stroke={C.cold} strokeWidth="3" style={{ opacity: 0, transformBox: "fill-box", transformOrigin: "center" }} />
    <circle cx="385" cy="330" r="58" fill="none" stroke={C.idle} strokeWidth="9" strokeLinecap="round" strokeDasharray={ARC + " " + CIRC} transform="rotate(135 385 330)" />
    <circle ref={ref("dial")} cx="385" cy="330" r="58" fill="none" stroke="url(#lcD)" strokeWidth="9" strokeLinecap="round" strokeDasharray={"0 " + CIRC} transform="rotate(135 385 330)" style={{ opacity: 0 }} />
    <text ref={ref("kw")} x="385" y="341" textAnchor="middle" style={{ fontFamily: T.fontDisplay, fontSize: 40, fontWeight: 600, fill: C.txt, fontVariantNumeric: "tabular-nums" }}>0</text>
    <text x="385" y="362" textAnchor="middle" style={{ fontFamily: T.font, fontSize: 14, fontWeight: 500, fill: C.txt }}>kW</text>
    <text ref={ref("state")} x="385" y="412" textAnchor="middle" style={{ fontFamily: T.font, fontSize: 14, fontWeight: 500, fill: C.txt }}>à l'arrêt</text>
    {/* pompe : socle, volute, brides, roue à aubes */}
    <path d="M366 562 h48 l10 14 h-68 Z" fill={C.hxs} fillOpacity=".55" />
    <circle cx="390" cy="530" r="36" fill={C.hx} stroke={C.hxs} strokeWidth="2" />
    <circle cx="390" cy="530" r="27" fill={C.pan} fillOpacity=".55" stroke={C.hxs} strokeOpacity=".55" strokeWidth="1.5" />
    {flangeV(350, 530)}{flangeV(430, 530)}
    <g ref={ref("imp")} data-spin="1" style={SPIN}><circle cx="390" cy="530" r="25" fill="none" /><g fill="none" stroke={C.hxs} strokeWidth="3.4" strokeLinecap="round">{[0, 60, 120, 180, 240, 300].map(a => <path key={a} d="M390 530 q11 -11 5 -24" transform={"rotate(" + a + " 390 530)"} />)}</g><circle cx="390" cy="530" r="5" fill={C.pan} stroke={C.hxs} strokeWidth="1.5" /></g>
    <text x="390" y="482" textAnchor="middle" style={cap}>POMPE</text>
    {/* les quatre états du fluide */}
    <text ref={ref("rP")} x="232" y="60" textAnchor="middle" style={val} fill={C.hot}>1,0 bar</text>
    <text x="232" y="84" textAnchor="middle" style={lab}>Vapeur</text><text x="232" y="104" textAnchor="middle" style={lab}>haute pression</text>
    <text x="548" y="84" textAnchor="middle" style={lab}>Vapeur</text><text x="548" y="104" textAnchor="middle" style={lab}>basse pression</text>
    <text x="232" y="566" textAnchor="middle" style={lab}>Liquide</text><text x="232" y="586" textAnchor="middle" style={lab}>haute pression</text>
    <text x="548" y="566" textAnchor="middle" style={lab}>Liquide</text><text x="548" y="586" textAnchor="middle" style={lab}>basse pression</text>
  </svg>;
}
