// v858 (demandé : « le lecteur de S/N ne doit pas tourner quand je bascule le téléphone ») : tenir une vue en portrait au téléphone.
// Android : plein écran puis verrouillage de l'orientation (screen.orientation.lock). Ailleurs (iPhone : verrouillage refusé),
// turnOf() donne l'angle dont la vue doit tourner pour rester droite par rapport au téléphone couché.
const coarse = () => { try { return window.matchMedia("(pointer: coarse)").matches; } catch (e) { return false; } };
export function holdPortrait() {
  let entered = false, locked = false;
  if (!coarse()) return { locked: Promise.resolve(false), release: () => {} };
  const p = (async () => {
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement && el.requestFullscreen) { await el.requestFullscreen({ navigationUI: "hide" }); entered = true; }
      await window.screen.orientation.lock("portrait"); locked = true; return true;
    } catch (e) { if (entered && document.fullscreenElement) { try { await document.exitFullscreen(); } catch (x) { /* rien */ } } entered = false; return false; }
  })();
  return { locked: p, release: async () => { await p.catch(() => {});
    try { if (locked) window.screen.orientation.unlock(); } catch (e) { /* rien */ }
    if (entered && document.fullscreenElement) { try { await document.exitFullscreen(); } catch (e) { /* rien */ } } } };
}
// angle (degrés, sens CSS) qui remet la vue en portrait quand le téléphone est couché ; 0 sinon
export function turnOf() {
  if (!coarse()) return 0;
  let a = typeof window.orientation === "number" ? window.orientation : (window.screen && window.screen.orientation ? window.screen.orientation.angle : 0);
  a = ((a % 360) + 360) % 360; if (a === 270) a = -90;
  return a === 90 || a === -90 ? -a : 0;
}
