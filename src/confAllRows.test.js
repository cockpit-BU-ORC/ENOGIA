import { confAllRows } from "./legacyMachines";
import { parseConfigTable, importPlan } from "./passport";

test("v634 : Configurations = planning + parc SAV + machines connues seulement du passeport", () => {
  const data = [{ pj: "PJ900", etat: "MONTAGE" }];
  const parc = { PJ100: { nom: "Ancienne", gamme: "20LT" }, PJ900: { nom: "déjà au planning" } };
  const doc = { pass: { PJ050: { gamme: "40LT", nom: "Hors planning" }, PJ100: {}, PJ900: {} } };
  const rows = confAllRows(data, parc, doc);
  expect(rows.map(r => r.pj)).toEqual(["PJ900", "PJ100", "PJ050"]);
  expect(rows[2]).toMatchObject({ legacy: true, gamme: "40LT", nomProjet: "Hors planning", etat: "SHIPPED" });
});

test("v634 : l'import garde le nom et la gamme d'une machine du tableau", () => {
  const t = parseConfigTable([["", "PJ", "Nom PJ", "S/N ORC", "ORC", "Volute"], ["", "PJ050", "Client X", "2024-001", "20MT", "20-V1"]]);
  expect(t.machines.PJ050).toMatchObject({ gamme: "20MT", nom: "Client X" });
  const p = importPlan({ pass: {}, standards: {} }, t, {}, "test");
  expect(p.pass.PJ050).toMatchObject({ gamme: "20MT", nom: "Client X", cfg: { volute: "20-V1" } });
});
