// v454 (demandé : « est-ce que la connexion peut être un pop-up qui ne cache pas le cycle ») : connexion Google par la petite carte du
// navigateur (Google Identity Services, « One Tap » / FedCM) au lieu de la grande fenêtre centrée. Le script de Google n'est chargé
// qu'au clic sur « Continuer avec Google ». La carte renvoie un jeton d'identité, échangé contre une session Firebase par
// signInWithCredential (LoginScreen.js). Si la carte ne peut pas s'afficher (pas de compte Google ouvert dans le navigateur, carte
// refusée auparavant, navigateur qui ne la propose pas), on le signale et la fenêtre habituelle reste proposée.
let loading = null;
const gsi = () => (typeof window !== "undefined" && window.google && window.google.accounts && window.google.accounts.id) || null;

export function loadGsi(timeout = 5000) {
  if (gsi()) return Promise.resolve(true);
  if (typeof document === "undefined") return Promise.resolve(false);
  if (!loading) loading = new Promise(res => {
    const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true;
    const done = ok => { if (!ok) loading = null; res(ok); };
    s.onload = () => done(!!gsi()); s.onerror = () => done(false); document.head.appendChild(s); setTimeout(() => done(!!gsi()), timeout);
  });
  return loading;
}

// Affiche la carte. onCredential(jeton) quand la personne a choisi son compte ; onGone() si la carte n'a pas pu s'afficher ou a été fermée.
export function oneTap({ clientId, hd, onCredential, onGone }) {
  const id = gsi(); if (!id) { onGone(); return; }
  let got = false;
  try {
    id.initialize({ client_id: clientId, hd, context: "signin", auto_select: false, cancel_on_tap_outside: false, use_fedcm_for_prompt: true, itp_support: true,
      callback: r => { if (r && r.credential) { got = true; onCredential(r.credential); } else onGone(); } });
    id.prompt(n => { try {
      const skipped = n && n.isSkippedMoment && n.isSkippedMoment(), hidden = n && n.isNotDisplayed && n.isNotDisplayed();
      const closed = n && n.isDismissedMoment && n.isDismissedMoment() && !(n.getDismissedReason && n.getDismissedReason() === "credential_returned");
      if (!got && (skipped || hidden || closed)) onGone();
    } catch (e) { /* le navigateur ne donne pas l'état de la carte : la fenêtre reste proposée à l'écran */ } });
  } catch (e) { console.warn("Carte de connexion Google :", e && e.message); onGone(); }
}
export const cancelOneTap = () => { try { const id = gsi(); if (id) id.cancel(); } catch (e) { /* rien */ } };
