// v832 : appels à la fonction serveur assistantCockpit (Demander au Cockpit). Petit module : la page le reçoit en prop (api), la galerie
// passe une api fictive. Le jeton Firebase de la personne part en Authorization ; la clé de Claude reste sur le serveur.
import { auth } from "./firebase";
import { IS_BETA } from "./appDocs";

export const ASSIST_URL = "https://europe-west1-enogia-planning.cloudfunctions.net/" + (IS_BETA ? "assistantCockpitBeta" : "assistantCockpit");

async function call(action, body) {
  const u = auth.currentUser; if (!u) throw new Error("Connexion requise");
  let r;
  try { r = await fetch(ASSIST_URL, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + (await u.getIdToken()) }, body: JSON.stringify({ ...body, action }) }); }
  catch (e) { throw new Error("Serveur injoignable : vérifiez la connexion ou réessayez (fonction pas encore déployée ?)"); }
  let j = {}; try { j = await r.json(); } catch (e) { /* réponse vide */ }
  if (!r.ok) throw new Error(j.error || "Erreur " + r.status);
  return j;
}

export const assistantApi = {
  ask: q => call("ask", { q }),
  report: (q, a, note) => call("report", { q, a, note }),
  open: id => call("open", { id }),
  add: (f, readers, id) => call("add", { ...f, readers, id }),
  meta: (id, patch) => call("meta", { id, ...patch }),
  del: id => call("del", { id }),
  dismiss: (kind, id) => call("dismiss", { kind, id }),
};
