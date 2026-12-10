// v814 : une case remise « à définir » affiche « ? » même avec une référence de gamme
import { machineState } from "./passportConfigs";
import { setCfg, rowOf, UNDEF } from "./passport";

test("v814 : UNDEF = rien de prévu ni de monté, malgré la référence", () => {
  const doc = { pass: { PJ1: { cfg: { pompe: UNDEF } } } };
  const st = machineState({ doc, pj: "PJ1", std: { pompe: "CRN45" } }, "pompe", null, { fab: "", live: { act: { v: "CRN32", src: "SAV" } } });
  expect(st.state).toBe("undef"); expect(st.need).toBe(""); expect(st.ref).toBe("CRN45");
  const st2 = machineState({ doc: { pass: { PJ1: { cfg: { pompe: UNDEF }, real: { pompe: { v: "CRN32" } } } } }, pj: "PJ1", std: {} }, "pompe", null, { fab: "" });
  expect(st2.state).toBe("ok"); expect(st2.act).toBe("CRN32");
});
test("v814 : setCfg écrit UNDEF puis un choix le remplace", () => {
  const P = setCfg({ pass: {} }, "PJ1", "20LTV3", "pompe", UNDEF, "moi");
  expect(P.cfg.pompe).toBe(UNDEF);
  expect(rowOf({ pass: { PJ1: P } }, "PJ1", "20LTV3", { id: "pompe" }).planned).toBe("");
  const P2 = setCfg({ pass: { PJ1: P } }, "PJ1", "20LTV3", "pompe", "CRN45", "moi");
  expect(P2.cfg.pompe).toBe("CRN45");
});
