// v696 (audit S9) : lance les tests des règles Firestore dans l'émulateur (projet fictif demo-cockpit, jamais la vraie base).
// Sous Windows, Java bute sur le dossier temporaire de l'utilisateur (espace / nom court) pour ses canaux internes :
// on lui donne un dossier simple (C:\Users\Public\jtmp). Java 11+ requis (Temurin 21 installé le 04/12/2026).
const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const env = { ...process.env };
if (process.platform === "win32") {
  const tmp = "C:/Users/Public/jtmp";
  try { fs.mkdirSync(tmp, { recursive: true }); } catch (e) { /* déjà là */ }
  env.JAVA_TOOL_OPTIONS = ((env.JAVA_TOOL_OPTIONS || "") + " -Djdk.net.unixdomain.tmpdir=" + tmp).trim();
  // Java installé dans cette session : pas encore dans le PATH d'un terminal ouvert avant
  const root = "C:/Program Files/Eclipse Adoptium";
  const pk = Object.keys(env).find(k => k.toUpperCase() === "PATH") || "PATH"; // sous Windows : « Path »
  try { const jre = fs.readdirSync(root).map(d => path.join(root, d, "bin")).find(d => fs.existsSync(path.join(d, "java.exe"))); if (jre && !String(env[pk] || "").includes(jre)) env[pk] = jre + ";" + (env[pk] || ""); } catch (e) { /* Java ailleurs */ }
}
const r = spawnSync("firebase", ["emulators:exec", "--only", "firestore", "--project", "demo-cockpit", "\"node --test rules-test/firestore.rules.test.js\""], { stdio: "inherit", env, shell: true });
process.exit(r.status == null ? 1 : r.status);
