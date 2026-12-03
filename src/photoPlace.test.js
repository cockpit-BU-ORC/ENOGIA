import { placeBySn, placeByName, searchPoints, normSn } from "./photoPlace";

const P = [{ id: "c-pompe", label: "Pompe cycle", group: "Skid" }, { id: "c-turb", label: "Turbine", group: "Skid" }, { id: "v-arm", label: "Armoire électrique", group: "Électricité" }];
const K = [{ id: "c-pompe", sn: "PC-2025-0147" }, { id: "c-turb", sn: "100N4-0031" }];

test("v672 : le S/N lu sur la plaque range la photo chez son composant", () => {
  expect(normSn("pc 2025/0147")).toBe("PC20250147");
  expect(placeBySn(["XYZ", "PC 2025 0147"], K)).toEqual({ id: "c-pompe", sn: "PC-2025-0147" });
  expect(placeBySn(["SN100N4-0031X"], K).id).toBe("c-turb"); // le S/N est dans un texte plus long
  expect(placeBySn(["PC20250999"], K)).toBe(null); // trop d'écart : pas de rangement
  expect(placeBySn(["PC20250148"], K).id).toBe("c-pompe"); // un caractère d'écart sur un long S/N
  expect(placeBySn(["IMG-20250702-WA0001.jpg"], K)).toBe(null);
  expect(placeBySn(["PC-2025-0147"], [])).toBe(null);
});

test("v672 : le nom du fichier cite un composant", () => {
  expect(placeByName("pompe cycle.jpg", P).id).toBe("c-pompe");
  expect(placeByName("IMG-20250702-WA0001.jpg", P)).toBe(null);
  expect(placeByName("armoire_electrique_2.jpg", P).id).toBe("v-arm");
});

test("v672 : la recherche du composant propose les emplacements", () => {
  expect(searchPoints("pomp", P).map(p => p.id)).toEqual(["c-pompe"]);
  expect(searchPoints("electrique", P).map(p => p.id)).toEqual(["v-arm"]);
  expect(searchPoints("skid", P).length).toBe(2);
  expect(searchPoints("", P)).toEqual([]);
});

// v672 : désignation et S/N séparés ; composants ajoutés / retirés dans la RAI d'un PJ
const { splitNameSn, raiSections, newCompId, raiVerdict } = require("./rai");
test("v672 : « Grundfos CR10 // S/N : 1234 » donne la désignation et le S/N", () => {
  expect(splitNameSn("Grundfos CR10 // S/N : 1234")).toEqual({ nm: "Grundfos CR10", sn: "1234" });
  expect(splitNameSn("ABB ACS880 - SN: 9X77")).toEqual({ nm: "ABB ACS880", sn: "9X77" });
  expect(splitNameSn("PC-2025-0147")).toEqual({ nm: "", sn: "PC-2025-0147" });
  expect(splitNameSn("")).toEqual({ nm: "", sn: "" });
});
test("v672 : un composant ajouté ou retiré change la liste et le verdict", () => {
  const base = raiSections("180").find(s => s.id === "comps").groups.find(g => g[0] === "Skid")[1];
  const R = { compAdd: [{ id: "cx-1", label: "Pompe de relevage", group: "Skid" }], compOff: [base[0].id] };
  const L = raiSections("180", R).find(s => s.id === "comps").groups.find(g => g[0] === "Skid")[1];
  expect(L.some(x => x.id === "cx-1")).toBe(true);
  expect(L.some(x => x.id === base[0].id)).toBe(false);
  expect(newCompId(R)).toBe("cx-2");
  expect(raiVerdict(R, "180").todo).toBe(raiVerdict({}, "180").todo); // +1 ajouté, −1 retiré
});
