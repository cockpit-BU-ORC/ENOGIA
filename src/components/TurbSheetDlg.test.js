import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { TurbSheetDlg } from "./TurbSheetDlg";

// données fictives : un fichier CSV chargé dans la fenêtre, une ligne sûre validée par « Oui »
test("charge un tableau CSV et écrit la ligne validée", async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const csv = "PJ,ACTUEL : Injecteur,ACTUEL : Nb bouchages,ACTUELLE : Roue\nPJ901,DC048,3/12,Min\n";
  const ctx = { meta: () => ({}), row: () => ({ pj: "PJ901" }), roues: ["Min"], injs: ["DC048"], holes: () => 12 };
  const got = [], div = document.createElement("div"); document.body.appendChild(div);
  const root = createRoot(div);
  await act(async () => { root.render(<TurbSheetDlg ctx={ctx} version={0} onApply={async x => { got.push(x.patch); return true; }} onClose={() => {}} />); });
  const input = document.querySelector('input[type="file"]');
  const file = new File([csv], "tableau.csv", { type: "text/csv" }); file.text = async () => csv;
  Object.defineProperty(input, "files", { value: [file] });
  await act(async () => { input.dispatchEvent(new Event("change", { bubbles: true })); await new Promise(r => setTimeout(r, 0)); });
  expect(document.body.textContent).toMatch(/PJ901/);
  const oui = document.querySelector('button[aria-label="Oui : configuration de PJ901"]');
  await act(async () => { oui.click(); });
  expect(got).toEqual([{ turbRoue: "Min", turbInj: "DC048", turbInjB: 3 }]);
  act(() => root.unmount());
});
