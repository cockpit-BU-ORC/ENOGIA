import { livAtelierList } from "./livAtelier";

test("ORC à faire livrer à l'atelier (v543)", () => {
  const rows = [
    { pj: "PJ1", arrivee: "2026-12-01", etat: "FNR" },
    { pj: "PJ2", arrivee: "2026-11-20", etat: "FNR" }, // dépassée, toujours pas à l'atelier
    { pj: "PJ3", arrivee: "2026-12-03", etat: "MONTAGE" }, // déjà à l'atelier
    { pj: "PJ4", arrivee: "2027-03-01", etat: "FNR" }, // au-delà de 6 semaines
    { pj: "PJ5", arrivee: "2026-12-10", etat: "NOT ORDERED" },
  ];
  const L = livAtelierList(rows, { PJ1: { date: "2026-12-01", by: "A" }, PJ5: { date: "2026-12-05", by: "B" } }, "2026-11-24");
  expect(L.map(x => x.r.pj)).toEqual(["PJ2", "PJ5", "PJ1"]); // à prendre en compte d'abord, par date ; PJ5 : date changée
  expect(L[0].inDays).toBe(-4);
  expect(L[1].changed).toBe("2026-12-05");
  expect(L[2].ack.by).toBe("A");
});
