// v826 / v827 : adresse du connecteur Claude (fonction mcpCockpit) et demande de connexion en attente (?mcpAuth=…).
// Petit module : App le lit au démarrage sans charger l'écran d'autorisation (McpConsent, chargé à la demande).
import { IS_BETA } from "./appDocs";

export const MCP_URL = "https://europe-west1-enogia-planning.cloudfunctions.net/" + (IS_BETA ? "mcpCockpitBeta" : "mcpCockpit");
const KEY = "enogia_mcp_auth";

// lit ?mcpAuth= (Claude renvoie la personne ici pour qu'elle accepte), le garde le temps de la connexion et le retire de l'adresse
export function mcpAuthPending() {
  try {
    const u = new URL(window.location.href), id = u.searchParams.get("mcpAuth");
    if (id && /^[A-Za-z0-9_-]{8,64}$/.test(id)) {
      sessionStorage.setItem(KEY, id); u.searchParams.delete("mcpAuth");
      window.history.replaceState(window.history.state, "", u.pathname + (u.search || "") + u.hash);
      return id;
    }
    return sessionStorage.getItem(KEY) || null;
  } catch (e) { return null; }
}
export const mcpAuthDone = () => { try { sessionStorage.removeItem(KEY); } catch (e) { /* rien */ } };
