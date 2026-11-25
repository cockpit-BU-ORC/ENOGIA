// v568 : adresse du compte connecté, écrite dans chaque signature (RAI, fiche de lancement de fab) — les règles Firestore
// ne laissent changer ou retirer une signature qu'à son auteur (ou au propriétaire et aux admins).
import { auth } from "./firebase";
export const myMail = () => { try { return String((auth && auth.currentUser && auth.currentUser.email) || "").toLowerCase(); } catch (e) { return ""; } };
