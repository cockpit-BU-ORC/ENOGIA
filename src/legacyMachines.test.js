import { legacyRows } from "./legacyMachines";

test("v413 : machines du parc SAV absentes du planning = passeports « avant l'ordo »", () => {
  const data = [{ pj: "PJ903-1" }, { pj: "PJ903-2" }, { pj: "PJ910" }];
  const parc = { PJ214: { nom: "Ancien site", gamme: "20LTV2", sn: ["2021-004-020"], mes: "2022-10-20" }, PJ903: { nom: "Dans l'ordo" }, PJ100: { sn: "A, B" }, X: { nom: "pas un PJ" }, PJ5: null };
  const L = legacyRows(data, parc);
  expect(L.map(r => r.pj)).toEqual(["PJ100-1", "PJ100-2", "PJ214"]);
  expect(L[2]).toMatchObject({ legacy: true, etat: "SHIPPED", gamme: "20LTV2", nomProjet: "Ancien site", sn: ["2021-004-020"], mes: "2022-10-20" });
  expect(L[0].sn).toEqual(["A"]); expect(L[1].sn).toEqual(["B"]);
  expect(legacyRows(null, null)).toEqual([]);
});

test("v779 : un projet du parc à plusieurs ORC = une ligne par machine (PJ337-1 à PJ337-40)", () => {
  const sn = Array.from({ length: 40 }, (_, i) => "2024-" + String(i + 1).padStart(3, "0") + "-20");
  const L = legacyRows([], { PJ337: { nom: "Projet", gamme: "20LTV2", nbOrc: 40, sn: [...sn].reverse() } });
  expect(L).toHaveLength(40);
  expect(L[0]).toMatchObject({ pj: "PJ337-1", sn: [sn[0]], gamme: "20LTV2", legacy: true });
  expect(L[39]).toMatchObject({ pj: "PJ337-40", sn: [sn[39]] });
  expect(legacyRows([], { PJ400: { nbOrc: 3 } }).map(r => r.pj)).toEqual(["PJ400-1", "PJ400-2", "PJ400-3"]);
  expect(legacyRows([], { "PJ401-2": { sn: ["A", "B"] } }).map(r => r.pj)).toEqual(["PJ401-2"]);
  expect(legacyRows([{ pj: "PJ337-1" }], { PJ337: { nbOrc: 40 } })).toEqual([]);
});
