// v450 (maquettes v452 / v453, d'après le schéma de cycle fourni par Gabriel ; « le lancement se fait en même temps que la connexion
// Google ») : cycle ORC animé de l'écran de connexion — pompe en bas, échangeurs verticaux à serpentin, turbine en haut, rouge pour le
// chaud, turquoise pour le froid. À l'arrêt tant qu'on n'a pas cliqué ; `run` = 1 lance le démarrage en cinq étapes (la source chaude
// arrive, le liquide bout, la turbine accélère, la puissance monte, cycle stabilisé) ; `run` = 2 (connexion faite) finit vite ; retour
// à 0 = arrêt. Cet écran a son propre style, plus libre que le reste du site (demandé) : animation continue pilotée image par image,
// sans bibliothèque ; à l'arrêt complet si l'appareil demande moins de mouvement. Chargé à la demande (jamais dans le paquet de départ).
import React, { useEffect, useRef } from "react";
import { T, cycleTokens } from "../theme";

const KT = [0, .158, .301, .451, .515, .658, .801, 1], RAD = [2.4, 2.4, 4, 4.2, 5.8, 5.8, 2.6, 2.4], OPA = [.95, .95, .9, .9, .6, .6, .95, .95];
const seg = f => { for (let k = 1; k < KT.length; k++) if (f <= KT[k]) return [k - 1, (f - KT[k - 1]) / (KT[k] - KT[k - 1])]; return [KT.length - 2, 1]; };
const N = 58, STEPS = [300, 1600, 3000, 4400, 6000];
const fmt = v => v.toFixed(1).replace(".", ",");
const SPIN = { transformBox: "fill-box", transformOrigin: "center", animation: "enogiaSpin 1s linear infinite" };
export const CYCLE_STEPS = ["La source chaude arrive", "Le liquide bout, la pression monte", "La turbine accélère", "La puissance monte", "Cycle stabilisé"];

export function LoginCycle({ run = 0, onStep }) {
  const C = cycleTokens(), svg = useRef(null), loop = useRef(null), dots = useRef([]), R = useRef({}), st = useRef({ flow: 0, power: 0, press: 1, temp: 20, mouse: 1, boost: 0, S: -1, t0: 0, last: 0, f: null, run: 0 });
  const runRef = useRef(0), stepCb = useRef(onStep); stepCb.current = onStep;
  // changement d'ordre : départ, fin accélérée (connexion faite) ou arrêt
  useEffect(() => { const s = st.current, now = performance.now();
    if (run === 1 && runRef.current !== 1) s.t0 = now;
    if (run === 2) { s.t2 = now; s.base = s.S >= 0 ? STEPS[s.S] : 0; } // on repart de l'étape atteinte, à quatre fois la vitesse
    runRef.current = run; }, [run]);
  useEffect(() => {
    const s = st.current, el = svg.current, path = loop.current; if (!el || !path || !path.getTotalLength) return undefined; // navigateur sans mesure de tracé : le schéma reste fixe
    const LEN = path.getTotalLength(), reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (!s.f) s.f = Array.from({ length: N }, (_, i) => i / N);
    const rate = (node, r) => { const a = node && node.getAnimations ? node.getAnimations() : []; if (a[0]) a[0].playbackRate = Math.max(.001, r); };
    const setStep = n => { if (s.S === n) return; s.S = n; ["hot", "bub", "drop", "elec"].forEach((k, i) => { const g = R.current[k]; if (g) g.style.opacity = n >= [0, 1, 2, 3][i] ? 1 : .18; }); if (stepCb.current) stepCb.current(n); };
    const place = () => { for (let i = 0; i < N; i++) { const c = dots.current[i]; if (!c) continue; const p = path.getPointAtLength(s.f[i] * LEN), [a, u] = seg(s.f[i]);
      c.setAttribute("cx", p.x.toFixed(1)); c.setAttribute("cy", p.y.toFixed(1)); c.setAttribute("r", (RAD[a] + (RAD[a + 1] - RAD[a]) * u).toFixed(1)); c.setAttribute("opacity", (OPA[a] + (OPA[a + 1] - OPA[a]) * u).toFixed(2)); } };
    const write = () => { const r = R.current; if (r.rT) r.rT.textContent = Math.round(s.temp) + " °C"; if (r.rP) r.rP.textContent = fmt(s.press) + " bar"; if (r.kw) r.kw.textContent = Math.round(s.power) + " kW"; };
    if (reduce) { // pas de mouvement : à l'arrêt, ou stabilisé dès que la connexion est demandée
      const sync = () => { const on = runRef.current > 0; setStep(on ? 4 : -1); s.temp = on ? 112 : 20; s.press = on ? 11.4 : 1; s.power = on ? 100 : 0; if (R.current.dots) R.current.dots.style.opacity = on ? 1 : 0; place(); write(); };
      try { el.pauseAnimations(); } catch (e) { /* rien */ } el.querySelectorAll("[data-spin],[data-coil]").forEach(n => { n.style.animation = "none"; });
      sync(); const id = setInterval(sync, 400); return () => clearInterval(id); }
    let raf = 0; s.last = performance.now();
    const frame = now => { const dt = Math.min(50, now - s.last) / 1000; s.last = now; const mode = runRef.current;
      if (mode === 0) setStep(-1); else { const e2 = mode === 2 ? (s.base || 0) + (now - (s.t2 || now)) * 4 : now - s.t0; for (let n = STEPS.length - 1; n >= 0; n--) if (e2 >= STEPS[n]) { if (s.S < n) setStep(n); break; } }
      const target = s.S >= 2 ? 1 : 0; s.flow += (target * s.mouse + s.boost - s.flow) * Math.min(1, dt * 1.6); s.boost *= Math.pow(.25, dt);
      const k = mode === 2 ? 3 : 1;
      s.temp += ((s.S >= 0 ? 112 : 20) - s.temp) * Math.min(1, dt * .9 * k); s.press += ((s.S >= 1 ? 11.4 : 1) - s.press) * Math.min(1, dt * .8 * k); s.power += ((s.S >= 3 ? 100 * Math.min(1.12, s.flow) : 0) - s.power) * Math.min(1, dt * 1.1 * k);
      write(); rate(R.current.rotor, s.flow * 1.5); rate(R.current.imp, s.flow * .8); if (R.current.dots) R.current.dots.style.opacity = Math.min(1, s.flow * 1.5);
      for (let i = 0; i < N; i++) s.f[i] = (s.f[i] + dt * s.flow * .075) % 1; place();
      raf = requestAnimationFrame(frame); };
    raf = requestAnimationFrame(frame);
    const vis = () => { if (document.hidden) cancelAnimationFrame(raf); else { s.last = performance.now(); raf = requestAnimationFrame(frame); } };
    document.addEventListener("visibilitychange", vis);
    return () => { cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", vis); };
  }, []);
  const ref = k => n => { R.current[k] = n; };
  const move = e => { const b = e.currentTarget.getBoundingClientRect(); st.current.mouse = .7 + .6 * Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)); };
  const fx = { opacity: .18, transition: "opacity .8s ease" }, box = { fill: C.pan, strokeWidth: 1.5 }, lab = { fontFamily: T.font, fontSize: 15, fontWeight: 500, fill: C.txt }, cap = { fontFamily: T.font, fontSize: 14, fontWeight: 600, fill: C.txt, letterSpacing: ".02em" }, bt = { fontFamily: T.font, fontSize: 15, fontWeight: 600 }, val = { fontFamily: T.fontMono, fontSize: 14, fontWeight: 600 };
  return <svg ref={svg} viewBox="0 0 760 650" role="img" aria-label="Cycle ORC : la pompe met le liquide sous pression, l'évaporateur le vaporise, la turbine le détend et produit l'électricité, le condenseur le ramène à l'état liquide"
    onPointerMove={move} onPointerLeave={() => { st.current.mouse = 1; }} style={{ width: "100%", height: "auto", maxHeight: "min(660px, 92dvh)", display: "block" }}>
    <defs>
      <linearGradient id="lcL" gradientUnits="userSpaceOnUse" x1="0" y1="530" x2="0" y2="130"><stop offset="0" stopColor={C.cold} /><stop offset=".3" stopColor={C.cold} /><stop offset=".75" stopColor={C.hot} /><stop offset="1" stopColor={C.hot} /></linearGradient>
      <linearGradient id="lcT" gradientUnits="userSpaceOnUse" x1="435" y1="0" x2="535" y2="0"><stop offset="0" stopColor={C.hot} /><stop offset="1" stopColor={C.lp} /></linearGradient>
      <linearGradient id="lcR" gradientUnits="userSpaceOnUse" x1="0" y1="130" x2="0" y2="530"><stop offset="0" stopColor={C.lp} /><stop offset=".3" stopColor={C.lp} /><stop offset=".75" stopColor={C.cold} /><stop offset="1" stopColor={C.cold} /></linearGradient>
      <linearGradient id="lcH" gradientUnits="userSpaceOnUse" x1="0" y1="245" x2="0" y2="405"><stop offset="0" stopColor={C.hot} /><stop offset="1" stopColor={C.cold} /></linearGradient>
      <linearGradient id="lcC" gradientUnits="userSpaceOnUse" x1="0" y1="410" x2="0" y2="245"><stop offset="0" stopColor={C.cold} /><stop offset="1" stopColor={C.warm} /></linearGradient>
    </defs>
    <path ref={loop} d="M356 530 H235 V130 H535 V530 H424 Z" fill="none" stroke="none" />
    <g fill="none" strokeWidth="12" strokeLinejoin="round"><path d="M356 530 H235 V130" stroke="url(#lcL)" /><path d="M235 130 H345" stroke={C.hot} /><path d="M435 130 H535" stroke="url(#lcT)" /><path d="M535 130 V530 H424" stroke="url(#lcR)" /></g>
    <path d="M225 478 l10 -18 l10 18 Z" fill={C.cold} /><path d="M225 196 l10 -18 l10 18 Z" fill={C.hot} /><path d="M525 168 l10 18 l10 -18 Z" fill={C.lp} /><path d="M525 468 l10 18 l10 -18 Z" fill={C.cold} />
    <g ref={ref("dots")} style={{ opacity: 0 }}>{Array.from({ length: N }, (_, i) => <circle key={i} ref={n => { dots.current[i] = n; }} r="3" fill={C.dot} />)}</g>
    {/* évaporateur et source chaude */}
    <rect x="205" y="230" width="60" height="200" fill={C.hx} stroke={C.hxs} strokeWidth="1.5" />
    <g ref={ref("hot")} style={fx}><path data-coil="1" className="e-cyc-coil" d="M150 245 H245 q-22 16 0 32 q22 16 0 32 q-22 16 0 32 q22 16 0 32 q-22 16 0 32 H190" fill="none" stroke="url(#lcH)" strokeWidth="7" strokeLinejoin="round" /><path d="M160 233 l22 12 l-22 12 Z" fill={C.hot} /><path d="M190 393 l-22 12 l22 12 Z" fill={C.cold} /></g>
    <g ref={ref("bub")} style={fx} fill={C.dot}>{Array.from({ length: 10 }, (_, i) => { const d = (1.6 + (i % 3) * .45) + "s", b = (-i * .31) + "s";
      return <circle key={i} cx={215 + (i % 4) * 13} cy="420" r="2"><animate attributeName="cy" values="424;236" dur={d} begin={b} repeatCount="indefinite" /><animate attributeName="r" values="1.2;3.6" dur={d} begin={b} repeatCount="indefinite" /><animate attributeName="opacity" values="0;.95;0" dur={d} begin={b} repeatCount="indefinite" /></circle>; })}</g>
    <rect x="35" y="215" width="125" height="58" {...box} stroke={C.hot} /><text x="97" y="240" textAnchor="middle" style={bt} fill={C.hot}>Source</text><text x="97" y="260" textAnchor="middle" style={bt} fill={C.hot}>chaude</text>
    <text ref={ref("rT")} x="97" y="296" textAnchor="middle" style={val} fill={C.hot}>20 °C</text>
    {/* turbine et énergie électrique */}
    <g ref={ref("elec")} style={fx}><path data-coil="1" className="e-cyc-coil" d="M385 90 V25 H470" fill="none" stroke={C.hot} strokeWidth="7" /><path d="M468 10 l26 15 l-26 15 Z" fill={C.hot} /></g>
    <path d="M345 105 L435 70 V190 L345 155 Z" fill={C.hx} stroke={C.hxs} strokeWidth="1.5" onClick={() => { st.current.boost = 1.2; }} style={{ cursor: "pointer" }} />
    <g ref={ref("rotor")} data-spin="1" style={{ ...SPIN, pointerEvents: "none" }}><circle cx="392" cy="130" r="26" fill="none" /><g fill={C.hxs}><path d="M392 130 L392 106 Q404 108 407 117 Z" /><path d="M392 130 L412.8 118 Q417 129 410 137 Z" /><path d="M392 130 L412.8 142 Q405 152 395 151 Z" /><path d="M392 130 L392 154 Q380 152 377 143 Z" /><path d="M392 130 L371.2 142 Q367 131 374 123 Z" /><path d="M392 130 L371.2 118 Q379 108 389 109 Z" /></g><circle cx="392" cy="130" r="4.5" fill={C.pan} stroke={C.hxs} strokeWidth="1.5" /></g>
    <rect x="495" y="5" width="200" height="40" {...box} stroke={C.hot} /><text x="595" y="31" textAnchor="middle" style={bt} fill={C.hot}>Énergie électrique</text>
    <text ref={ref("kw")} x="595" y="66" textAnchor="middle" style={val} fill={C.hot}>0 kW</text>
    <text x="390" y="218" textAnchor="middle" style={cap}>TURBINE</text>
    {/* condenseur et refroidissement */}
    <rect x="505" y="230" width="60" height="200" fill={C.hx} stroke={C.hxs} strokeWidth="1.5" />
    <path data-coil="1" className="e-cyc-coil" d="M605 410 H520 q22 -16 0 -32 q-22 -16 0 -32 q22 -16 0 -32 q-22 -16 0 -32 q22 -16 0 -32 H580" fill="none" stroke="url(#lcC)" strokeWidth="7" strokeLinejoin="round" /><path d="M578 233 l22 12 l-22 12 Z" fill={C.warm} /><path d="M612 398 l-22 12 l22 12 Z" fill={C.cold} />
    <g ref={ref("drop")} style={fx} fill={C.dot}>{Array.from({ length: 9 }, (_, i) => { const d = (1.5 + (i % 3) * .4) + "s", b = (-i * .29) + "s";
      return <circle key={i} cx={548 + (i % 3) * 6} cy="240" r="2"><animate attributeName="cy" values="238;424" dur={d} begin={b} repeatCount="indefinite" /><animate attributeName="opacity" values="0;.95;0" dur={d} begin={b} repeatCount="indefinite" /></circle>; })}</g>
    <rect x="610" y="385" width="140" height="48" {...box} stroke={C.cold} /><text x="680" y="415" textAnchor="middle" style={bt} fill={C.coldInk}>Refroidissement</text>
    {/* pompe */}
    <circle cx="390" cy="530" r="34" fill={C.hx} stroke={C.hxs} strokeWidth="1.5" />
    <g ref={ref("imp")} data-spin="1" style={SPIN}><circle cx="390" cy="530" r="30" fill="none" /><path d="M390 530 q18 -5 22 -20 M390 530 q5 18 20 22 M390 530 q-18 5 -22 20 M390 530 q-5 -18 -20 -22" fill="none" stroke={C.hxs} strokeWidth="3" strokeLinecap="round" opacity=".7" /></g>
    <path d="M408 512 L372 530 L408 548 Z" fill="none" stroke={C.hxs} strokeWidth="2" strokeLinejoin="round" />
    <text x="390" y="484" textAnchor="middle" style={cap}>POMPE</text>
    {/* les quatre états du fluide */}
    <text ref={ref("rP")} x="232" y="60" textAnchor="middle" style={val} fill={C.hot}>1,0 bar</text>
    <text x="232" y="84" textAnchor="middle" style={lab}>Vapeur</text><text x="232" y="104" textAnchor="middle" style={lab}>haute pression</text>
    <text x="548" y="84" textAnchor="middle" style={lab}>Vapeur</text><text x="548" y="104" textAnchor="middle" style={lab}>basse pression</text>
    <text x="232" y="566" textAnchor="middle" style={lab}>Liquide</text><text x="232" y="586" textAnchor="middle" style={lab}>haute pression</text>
    <text x="548" y="566" textAnchor="middle" style={lab}>Liquide</text><text x="548" y="586" textAnchor="middle" style={lab}>basse pression</text>
  </svg>;
}
