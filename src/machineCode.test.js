import { machineCode, gammeParts } from "./machineCode";

test("v768 : gamme lue en plage, puissance, version (V1 par défaut)", () => {
  expect(gammeParts("180LTV3")).toEqual({ range: "LT", power: "180", ver: "3" });
  expect(gammeParts("100 MT")).toEqual({ range: "MT", power: "100", ver: "1" });
  expect(gammeParts("")).toBe(null);
});

test("v768 : code calculé, « ? » pour un choix vide, application en repli", () => {
  const v = { elecPuissance: "Inovance MD500", fluide: "Solstice R1233zd", plc: "4G Europe (750-8217/025-000)", normes: "CE (Europe)", application: "Terrestre" };
  const r = machineCode({ gamme: "180LTV3", get: id => v[id] });
  expect(r.calc).toBe("LT180-3-I-S-B-E-?-X");
  expect(r.missing.map(p => p.k)).toEqual(["valves"]);
  expect(r.code).toBe(r.calc);
});

test("v768 : un code écrit à la main l'emporte, l'écart est nommé", () => {
  const v = { elecPuissance: "Yaskawa", fluide: "TMC-1230", plc: "PLC spécial", normes: "Japon", vannesBC: "By-pass boucle chaude", special: "Géothermie" };
  const r = machineCode({ gamme: "40LT", get: id => v[id], manual: { v: "LT40-1-Y-T-E-J-O-M" } });
  expect(r.calc).toBe("LT40-1-Y-T-E-J-O-G");
  expect(r.code).toBe("LT40-1-Y-T-E-J-O-M");
  expect(r.diff).toEqual(["machine spéciale"]);
});
