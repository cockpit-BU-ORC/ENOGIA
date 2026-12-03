// v676 : lecture du récapitulatif des pompes cycle et propositions par machine (données fictives)
import { readPumpRows, gammeParts, pumpProposals, pumpValue } from "./pumpCycle";

const head = ["", "Gamme ORC ENO-", "Gamme température", "Gamme pression", "Delta de pression de bascule", "Pression d'évaporation et débit max", "Description pompe", "Référence pompe", "Quantité par ORC", "Prix Unitaire Net HT"];
const sheets = [{ name: "Synthèse", rows: [["", "ORC LT"]] }, { name: "Détail", rows: [["", "", "", "", "", "", "", "", "", "Calcul auto"], head,
  ["", "10", "LT", "BP", "", "", "", "", "", 0],
  ["", "20", "LT", "BP", "6 bar", "7bar a - 4m3/h", "POMPE-A 3x400", "111", 1, 3000],
  ["", "20", "LT", "HP", "", "13bar a - 5m3/h", "POMPE-B 3x400", "222", 1, 3500],
  ["", "20", "MT", "BP", "-", "15bar a - 5m3/h", "POMPE-B 3x400", "222", 1, 3500],
  ["", "20", "MT", "HP", "", "", "POMPE-B 3x400", "222", 1, 3500],
  ["", "180", "MT", "BP", "9 bar", "10bar a - 29m3/h", "POMPE-C 3x690", "", 2, 5000],
  ["", "", "", "", "", "", "Supposé"]] }];

test("lit la feuille Détail sans les prix, cases fusionnées reprises", () => {
  const r = readPumpRows(sheets);
  expect(r.sheet).toBe("Détail");
  expect(r.list).toHaveLength(5);
  expect(r.list[1]).toEqual({ size: "20", temp: "LT", pres: "HP", switch: "6 bar", point: "13bar a - 5m3/h", desc: "POMPE-B 3x400", ref: "222", qty: 1 });
  expect(r.list[3].point).toBe("15bar a - 5m3/h");
  expect(r.list[2].switch).toBe("");
  expect(JSON.stringify(r.list)).not.toMatch(/3500|5000/);
  expect(readPumpRows([{ name: "x", rows: [["a", "b"]] }])).toBeNull();
});

test("gamme d'une machine", () => {
  expect(gammeParts("180LTV3")).toEqual({ size: "180", temp: "LT" });
  expect(gammeParts("ENO-100MTV3")).toEqual({ size: "100", temp: "MT" });
  expect(gammeParts("40")).toEqual({ size: "40", temp: "" });
  expect(gammeParts("")).toEqual({ size: "", temp: "" });
});

test("propositions par taille et température", () => {
  const doc = { pumpCycle: { list: readPumpRows(sheets).list } };
  expect(pumpProposals(doc, "20LTV3").map(p => p.v)).toEqual(["POMPE-A 3x400", "POMPE-B 3x400"]);
  const mt = pumpProposals(doc, "20 MT");
  expect(mt).toHaveLength(1); expect(mt[0].d).toMatch(/20 MT BP/); expect(mt[0].d).toMatch(/MT HP/);
  expect(pumpProposals(doc, "20").length).toBe(2); // sans température : LT et MT, une fois chaque pompe
  expect(pumpProposals(doc, "180MTV3")[0].v).toBe("2 × POMPE-C 3x690");
  expect(pumpProposals({}, "20LT")).toEqual([]);
  expect(pumpValue({ qty: 1, desc: "X" })).toBe("X");
});
