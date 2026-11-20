// v464 : le pop-up de la cloche est chargé à la demande, donc enveloppé dans un Suspense — les marques « Vu » / « Plus tard »
// doivent quand même arriver à la page (elles étaient données au Suspense et se perdaient).
import React from "react";
import { createRoot } from "react-dom/client";
import { MentionBell } from "./MentionBell";

const act = React.act || require("react-dom/test-utils").act; // React 18.3 : act vient de "react"

test("la cloche donne ses marques au panneau, même enveloppé dans un Suspense", () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const box = document.createElement("div"); document.body.appendChild(box);
  const Page = ({ bell }) => <button type="button" data-k={Object.keys(bell.local).join(",")} onClick={() => bell.mark("q:test", "seen")}>vu</button>;
  const root = createRoot(box);
  act(() => { root.render(<MentionBell me="moi@exemple.fr" comments={{}} data={[]} onOpen={() => {}} closeKey="x" panel={bell => <React.Suspense fallback={null}><Page bell={bell} /></React.Suspense>} />); });
  act(() => { box.querySelector("button[aria-haspopup]").click(); });
  const vu = [...box.querySelectorAll("button")].find(b => b.textContent === "vu");
  expect(vu).toBeTruthy();
  act(() => { vu.click(); });
  expect([...box.querySelectorAll("button")].find(b => b.textContent === "vu").getAttribute("data-k")).toBe("q:test");
  expect(JSON.parse(localStorage.getItem("enogia_bell_moi@exemple.fr"))["q:test"].s).toBe("seen");
  act(() => root.unmount());
});
