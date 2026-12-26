import { test } from "node:test";
import assert from "node:assert/strict";
import { resultLinksFor } from "./result-links";

test("27 Dec 2026 result links: three categories with their chess-results pages", () => {
  assert.deepEqual(resultLinksFor("nagarthar-s-chess-championship-mv6su84w"), [
    { label: "Under-11", url: "https://s1.chess-results.com/tnr1572191.aspx?lan=1&SNode=S0" },
    { label: "Under-19", url: "https://s2.chess-results.com/tnr1572190.aspx?lan=1&SNode=S0" },
    { label: "Above-19", url: "https://s1.chess-results.com/tnr1572192.aspx?lan=1&SNode=S0" },
  ]);
});

test("result links don't appear on other tournaments", () => {
  assert.equal(resultLinksFor("nagarathar-s-chess-championship-mvok48fj"), null);
  assert.equal(resultLinksFor(""), null);
});
