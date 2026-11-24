import { sheetsToImport, dueOf, cellText } from "./cotechSheet";

test("le tableur CoTech en Excel devient un fichier d'import", () => {
  const f = sheetsToImport([
    { name: "Sujets", rows: [["N°", "Priorité"], ["CT_001", "P1", "Quick win", "GO", "Potentiomètre", "ALL", "Benoit", "", "desc", "", "", "N°1 29/10"]] },
    { name: "Actions", rows: [["ID"], ["ACT-001", "N°2 12/11", "CT_001, CT_002", "Achats", "Stock à demander", "W48", "En cours", "relancé"]] },
  ], "2026-11-24");
  expect(f.kind).toBe("cotech-import");
  expect(f.topics.t_CT_001).toMatchObject({ t: "Potentiomètre", status: "go", session: "s_1", byName: "Benoit" });
  expect(f.sessions.s_1.date).toBe("2026-10-29");
  expect(f.actions["a_ACT-001"]).toMatchObject({ topic: "t_CT_001", topics: ["CT_001", "CT_002"], status: "encours", due: "2026-11-27", session: "s_2" });
  expect(f.actions["a_ACT-001"].hist[0].t).toBe("relancé");
});

test("échéances et cellules", () => {
  expect(dueOf("06/11/2026", "2026-11-24")).toBe("2026-11-06");
  expect(dueOf("2026-12-01", "2026-11-24")).toBe("2026-12-01");
  expect(dueOf("N/A", "2026-11-24")).toBe("");
  expect(cellText({ richText: [{ text: "a" }, { text: "b" }] })).toBe("ab");
  expect(cellText(new Date("2026-11-06T00:00:00Z"))).toBe("2026-11-06");
});

test("v551 : colonnes lues par leur titre (quoi avant qui), type Quick win / Deep stuff", () => {
  const f = sheetsToImport([
    { name: "Actions", rows: [["N°", "CoTech", "Sujet", "Quoi", "Qui", "Échéance", "Statut"], ["ACT-002", "N°1 29/10", "CT_012", "Redesign carter", "Pôle produit", "", "À faire"]] },
    { name: "Sujets", rows: [["N°", "Priorité", "Type", "Statut", "Sujet"], ["CT_003", "P3", "Deep Stuff", "GO", "Chokes"]] },
  ], "2026-11-24");
  expect(f.actions["a_ACT-002"]).toMatchObject({ t: "Redesign carter", whoName: "Pôle produit" });
  expect(f.topics.t_CT_003.type).toBe("Deep stuff");
});
