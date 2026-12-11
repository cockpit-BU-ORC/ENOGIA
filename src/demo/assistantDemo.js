// v832 : Demander au Cockpit dans la galerie — documents, réponses et questions fictifs ; l'api imite la fonction serveur (rien n'est envoyé).
import React, { useMemo, useState } from "react";
import { AssistantPage } from "../components/AssistantPage";
import { DEFAULT_ROLES } from "../access";
import { notify } from "../components/SharedUI";

const D0 = () => ({
  docs: {
    d1: { name: "P&ID ORC 100LT (exemple).pdf", ext: "pdf", pages: 12, size: 2300000, readers: [], at: "2026-12-02", state: "ok", fileId: "f1" },
    d2: { name: "Définition des défauts (exemple).pdf", ext: "pdf", pages: 8, size: 640000, readers: [], at: "2026-11-28", state: "ok", fileId: "f2" },
    d3: { name: "Checklist de debug (exemple).docx", ext: "docx", pages: 4, size: 88000, readers: ["testeur", "atelier"], at: "2026-11-14", state: "ok", fileId: "f3" },
    d4: { name: "Table Modbus (exemple).xlsx", ext: "xlsx", pages: 6, size: 51000, readers: ["direction"], at: "2026-11-03", state: "ok", fileId: "f4" },
  },
  unanswered: { u1: { q: "Quel couple de serrage pour les brides de la volute ?", at: "2026-12-10T08:00:00Z", role: "atelier" }, u2: { q: "Durée de préchauffage avant le premier démarrage ?", at: "2026-12-05T08:00:00Z", role: "testeur" } },
  usage: { [new Date().toISOString().slice(0, 7)]: { q: 37 } },
});
const ANSWER = { found: true, parts: [
  { text: "TT03 est la sonde de température du fluide organique en sortie d'évaporateur, juste avant l'entrée de la turbine (une par turbine : TT03A et TT03B).", cites: [1] },
  { text: "\n\nL'automate s'en sert pour calculer la surchauffe avec la pression PT03. Un avertissement apparaît à 3 °C du seuil de défaut, puis la turbine se met en sécurité.", cites: [2, 1] },
  { text: "\n\nAu banc, débrancher la sonde doit afficher 850 °C dans la supervision : c'est le contrôle de câblage de la checklist de debug.", cites: [3] }],
  sources: [
    { n: 1, id: "d1", title: "P&ID ORC 100LT (exemple).pdf", where: "p. 3", quotes: ["TT-03A · PT1000 · ligne vapeur HP, entre l'évaporateur HE-01 et la turbine TU-A"] },
    { n: 2, id: "d2", title: "Définition des défauts (exemple).pdf", where: "p. 4", quotes: ["Surchauffe basse : avertissement à 3 °C du seuil, défaut au seuil (TT03 / PT03)"] },
    { n: 3, id: "d3", title: "Checklist de debug (exemple).docx", where: "", quotes: ["Débrancher TT03A : la supervision affiche 850 °C"] }] };
const NOT_FOUND = { found: false, sources: [], parts: [{ text: "Aucun document déposé ne donne le couple de serrage des brides de la volute.", cites: [] }] };
const wait = ms => new Promise(r => setTimeout(r, ms));

export function AssistantDemo({ manage = true }) {
  const [doc, setDoc] = useState(D0);
  const api = useMemo(() => ({
    ask: async q => { await wait(700); return { answer: /couple|serrage/i.test(q) ? NOT_FOUND : ANSWER }; },
    report: async () => ({ ok: true }),
    open: async () => { notify("Dans le site : le document s'ouvre à la page citée", "info"); throw new Error("Galerie : pas de fichier réel"); },
    add: async (f, readers, id) => { await wait(500); const k = id || "n" + Date.now();
      setDoc(d => ({ ...d, docs: { ...d.docs, [k]: { name: f.name, ext: f.name.split(".").pop(), pages: 3, size: f.data.length * 0.75, readers: readers || [], at: new Date().toISOString(), state: "ok", fileId: "x" } } })); return { id: k }; },
    meta: async (id, p) => { setDoc(d => ({ ...d, docs: { ...d.docs, [id]: { ...d.docs[id], ...p } } })); return { ok: true }; },
    del: async id => { setDoc(d => { const docs = { ...d.docs }; delete docs[id]; return { ...d, docs }; }); return { ok: true }; },
    dismiss: async (kind, id) => { setDoc(d => { const m = { ...(d[kind] || {}) }; delete m[id]; return { ...d, [kind]: m }; }); return { ok: true }; },
  }), []);
  return <AssistantPage api={api} doc={manage ? doc : null} manage={manage} roles={DEFAULT_ROLES} />;
}
