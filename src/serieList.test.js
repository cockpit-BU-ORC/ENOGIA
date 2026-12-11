import { parseSerieList } from "./serieList";

test("fichier Suivi numéros de série : le S/N à tirets, même suivi de l'année et de la gamme", () => {
  const t = "PJ\tCUSTOMER\tS/N NUMBER\tPRODUCTION YEAR\tORC SIZE\tMANUFACTURED\nPJ901\tCLIENT A\tORC-1233-20-901\t2023\t20LT\tY\nPJ902-2\tCLIENT B\t2023-010-20\t2023\t20LT\tY";
  expect(parseSerieList(t)).toEqual([
    { line: 2, code: "PJ901", client: "CLIENT A", sn: "ORC-1233-20-901" },
    { line: 3, code: "PJ902-2", client: "CLIENT B", sn: "2023-010-20" },
  ]);
});

test("anciens formats : dernière colonne chiffrée, ou lignes séparées par des espaces", () => {
  expect(parseSerieList("PJ903\tClient C\t24017")[0].sn).toBe("24017");
  expect(parseSerieList("PJ904 Client D 2024-001-40")[0]).toMatchObject({ code: "PJ904", sn: "2024-001-40" });
  expect(parseSerieList("PJ905 | Client E | ")[0].sn).toBe("");
});
