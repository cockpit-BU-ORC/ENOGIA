// v637 — Kit « Onboarding RH » pour le Claude du responsable RH (même principe que les kits Achats et Production turbines).
// Fabrique un seul fichier React (artifact claude.ai) : le thème du site (theme.js recopié), de petits équivalents de PageHead /
// NavIcon, la page telle qu'elle est dans le site (entre les repères DÉBUT PAGE / FIN PAGE) et un aperçu avec des données
// d'exemple FICTIVES (src/onboardingDemo.js : aucune vraie personne, le fichier sort de l'entreprise).
// Le retour se réintègre avec scripts/onboarding-import.js.
// Usage : npm run kit:onboarding   → kit-onboarding/OnboardingRh-kit.jsx + Consignes-pour-Claude.md + Marche-a-suivre.md
const fs = require("fs");
const path = require("path");
const { pageBody, hashOf, themeFor, START, END, SHARED } = require("./prodturb-kit");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "src", "components", "OnboardingRh.js");
const DEMO = path.join(ROOT, "src", "onboardingDemo.js");
const THEME = path.join(ROOT, "src", "theme.js");
const OUT = path.join(ROOT, "kit-onboarding");

function build() {
  const body = pageBody(fs.readFileSync(SRC, "utf8"));
  const theme = themeFor(body, THEME);
  const demo = fs.readFileSync(DEMO, "utf8").replace(/\r\n/g, "\n").replace(/^\/\/[^\n]*\n/gm, "").replace(/^export const /gm, "const ");
  const version = (fs.readFileSync(path.join(ROOT, "src", "App.js"), "utf8").match(/APP_BUILD_VERSION\s*=\s*"([^"]+)"/) || [])[1] || "";
  const kit = `// Kit « Onboarding RH » — ENOGIA, Cockpit BU ORC (site ${version || "planning"})
// Fichier unique à ouvrir comme artifact React dans Claude. NE MODIFIER QUE ce qui est entre les repères
// « ===== DÉBUT PAGE » et « ===== FIN PAGE ===== » : le reste reproduit le site (thème, en-tête, icônes) pour l'aperçu.
// Base du kit : ${hashOf(body)} (ne pas modifier cette ligne)
import React, { useEffect, useMemo, useState } from "react";

/* ---------- Thème du site (copie de src/theme.js — ne pas modifier) ---------- */
${theme}

${SHARED}${START} (à modifier) =====
${body}${END}

/* ---------- Aperçu du kit : données d'exemple FICTIVES, enregistrement en mémoire (ne pas modifier) ---------- */
${demo}
const SAFE_COLL = /^[a-z][A-Za-z0-9]{0,30}$/, SAFE_ID = /^[A-Za-z0-9_-]{1,60}$/, RESERVED = ["access", "updatedAt", "updatedBy"];
// mêmes contrôles que le site : collection et identifiant simples, données JSON pures, 50 ko au plus par élément
const check = (c, id, data) => { if (!SAFE_COLL.test(String(c)) || RESERVED.includes(c)) return "Collection refusée par le site : " + c; if (id !== null && !SAFE_ID.test(String(id))) return "Identifiant refusé par le site : " + id;
  const j = JSON.stringify(data); return j && j.length > 50000 ? "Élément trop gros pour le site (50 ko au plus)" : ""; };
export default function KitPreview() {
  const [dark, setDark] = useState(false), [owner, setOwner] = useState(false), [doc, setDoc] = useState(makeDemoOnb), [tab, setTab] = useState("arrivees"), [err, setErr] = useState("");
  setThemeMode(dark, "marine");
  const api = {
    put: async (c, id, data) => { const e = check(c, id, data); if (e) { setErr(e); return false; } const v = JSON.parse(JSON.stringify(data)); setDoc(o => ({ ...o, [c]: { ...(o[c] || {}), [id]: v } })); return true; },
    del: async (c, id) => { const e = check(c, id, null); if (e) { setErr(e); return false; } setDoc(o => { const m = { ...(o[c] || {}) }; delete m[id]; return { ...o, [c]: m }; }); return true; },
    setParams: async p => { setDoc(o => ({ ...o, params: JSON.parse(JSON.stringify(p)) })); return true; },
  };
  const tb = { border: "1px solid " + T.line, background: T.card, color: T.ink700, borderRadius: 8, padding: "3px 10px", fontSize: 12, fontWeight: 500, cursor: "pointer", fontFamily: T.font };
  return (<div style={{ minHeight: "100vh", background: T.surface, color: T.ink900, fontFamily: T.font, padding: 16, boxSizing: "border-box" }}>
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 12, fontSize: 12, color: T.ink500 }}>
      <b style={{ color: T.ink700 }}>Aperçu du kit</b> · données d'exemple fictives, rien n'est enregistré
      {err && <span style={{ color: T.red600 }}>{err}</span>}
      <span style={{ flex: 1 }} />
      <button type="button" style={tb} onClick={() => setDark(v => !v)}>{dark ? "Mode clair" : "Mode sombre"}</button>
      <button type="button" style={tb} onClick={() => setOwner(v => !v)}>{owner ? "Voir comme le responsable RH" : "Voir comme le propriétaire"}</button>
      <button type="button" style={tb} onClick={() => { setDoc(makeDemoOnb()); setErr(""); }}>Réinitialiser les données</button>
    </div>
    <OnboardingRh key={dark ? "d" : "l"} doc={doc} api={api} canEdit owner={owner} me="Vous" tab={tab} onTab={setTab} />
  </div>);
}
`;
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "OnboardingRh-kit.jsx"), kit);
  fs.copyFileSync(path.join(__dirname, "onboarding-consignes.md"), path.join(OUT, "Consignes-pour-Claude.md"));
  fs.copyFileSync(path.join(__dirname, "onboarding-marche-a-suivre.md"), path.join(OUT, "Marche-a-suivre.md"));
  return { lines: kit.split("\n").length, out: OUT };
}

if (require.main === module) {
  const r = build();
  console.log("Kit écrit dans " + r.out + " (" + r.lines + " lignes) : OnboardingRh-kit.jsx + Consignes-pour-Claude.md + Marche-a-suivre.md");
}
module.exports = { build };
