import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SPONSORED_TOURNAMENT_SLUG, sponsorLinkProps, sponsorsFor } from "./sponsors";

test("27 Dec 2026 sponsors appear in level order", () => {
  const list = sponsorsFor(SPONSORED_TOURNAMENT_SLUG);
  assert.ok(list);
  assert.deepEqual(
    [list.coHost, ...list.sponsors].map((s) => [s.level, s.name]),
    [
      ["Co-host", "Nagarathar Sangam of North America (NSNA)"],
      ["Platinum", "Nagarathar Sangam of North America (NSNA)"],
      ["Diamond", "Ultra Ready Mix Concrete"],
      ["Gold", "VKV Travels"],
      ["Ruby", "Thiruvengadam Catering Service"],
      ["Silver", "MPN"],
      ["Bronze I", "Murugan Builders"],
      ["Bronze II", "Moon Staar"],
      ["Bronze III", "Nandhu Airflow Engineering Company"],
    ]
  );
});

test("sponsors don't appear on other tournaments", () => {
  assert.equal(sponsorsFor("nagarathar-s-chess-championship-mvok48fj"), null);
  assert.equal(sponsorsFor(""), null);
});

test("each logo file exists with the declared size, and alt text names the sponsor and level", () => {
  const list = sponsorsFor(SPONSORED_TOURNAMENT_SLUG)!;
  for (const s of list.sponsors) {
    const png = readFileSync(join(process.cwd(), "public", s.logo.src));
    assert.equal(png.toString("ascii", 1, 4), "PNG", s.logo.src);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [s.logo.width, s.logo.height], s.logo.src);
    assert.equal(s.alt, `${s.name}, ${s.level} sponsor`);
  }
});

test("a sponsor website opens in a new tab as a sponsored link", () => {
  assert.deepEqual(sponsorLinkProps("https://example.com"), {
    href: "https://example.com",
    target: "_blank",
    rel: "noopener noreferrer sponsored",
  });
});
