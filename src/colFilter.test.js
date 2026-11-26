// v595 : filtre + tri des tableaux (useColFilters)
import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react";
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let box; const render = el => { box = document.createElement("div"); document.body.appendChild(box); act(() => { createRoot(box).render(el); }); };
const btnBy = re => [...box.querySelectorAll("th button")].find(b => re.test(b.textContent));
const screen = { getAllByRole: () => [...box.querySelectorAll("td")], getByRole: (r, o) => btnBy(o.name), queryByRole: (r, o) => box.querySelector("[aria-label=\"" + o.name + "\"]") };
const fireEvent = { click: el => act(() => { el.click(); }) };
import { useColFilters, FilterTh } from "./components/ColFilter";

const rows = [{ n: "b", d: "2026-03-01", st: "GO" }, { n: "a", d: "", st: "Renvoyé" }, { n: "c", d: "2026-01-01", st: "GO" }];
function Tbl() {
  const fc = useColFilters(rows, { st: r => r.st }, { sortBy: { n: r => r.n, d: r => r.d } });
  return <table><thead><tr><FilterTh label="Nom" col="n" fc={fc} nofilter /><FilterTh label="Date" col="d" fc={fc} nofilter /><FilterTh label="Statut" col="st" fc={fc} /></tr></thead>
    <tbody>{fc.rows.map(r => <tr key={r.n}><td>{r.n}</td></tr>)}</tbody></table>;
}
const order = () => screen.getAllByRole("cell").map(c => c.textContent).join("");
test("un clic trie, deux clics inversent, trois reviennent à l'ordre d'origine ; vides toujours en bas", () => {
  render(<Tbl />);
  expect(order()).toBe("bac");
  fireEvent.click(screen.getByRole("button", { name: /Nom/ })); expect(order()).toBe("abc");
  fireEvent.click(screen.getByRole("button", { name: /Nom/ })); expect(order()).toBe("cba");
  fireEvent.click(screen.getByRole("button", { name: /Nom/ })); expect(order()).toBe("bac");
  fireEvent.click(screen.getByRole("button", { name: /^Date/ })); expect(order()).toBe("cba");
  fireEvent.click(screen.getByRole("button", { name: /^Date/ })); expect(order()).toBe("bca");
  expect(screen.queryByRole("button", { name: "Filtrer la colonne Nom" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /^Statut/ })); expect(order()).toBe("bca".split("").sort((x, y) => ({ b: 0, c: 0, a: 1 }[x] - { b: 0, c: 0, a: 1 }[y])).join(""));
});
