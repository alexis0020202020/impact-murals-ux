import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readExport, report } from "../scripts/seo/search-report.mjs";

const PAGE = "https://www.impactmurals.ae/what-we-do/art-for-places/murals";

test("a French Search Console export is read and both address forms count as one page", () => {
  const dir = mkdtempSync(join(tmpdir(), "seo-report-"));
  try {
    writeFileSync(join(dir, "pages.csv"), `Pages les plus populaires,Clics,Impressions,CTR,Position\n${PAGE},1,10,10%,8\n${PAGE}/,2,30,"6,7 %",4\n`);
    writeFileSync(join(dir, "requetes.csv"), `Requêtes les plus fréquentes,Clics,Impressions,CTR,Position\n"mural, dubai",0,12,0%,11.5\n`);
    writeFileSync(join(dir, "pays.csv"), "Pays,Clics,Impressions,CTR,Position\nÉmirats arabes unis,2,228,1%,9\n");
    const text = report(readExport(dir), null, null);
    assert.match(text, /- Murals: 3 clicks, 40 impressions, position 5\.0/);
    assert.match(text, /"mural, dubai": position 11\.5, 12 impressions/);
    assert.match(text, /United Arab Emirates: 2 clicks, 228 impressions/);
    assert.match(text, /does not link queries to pages/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a query answered by two pages is reported when the export links them", () => {
  const rows = [{ key: "live painting", page: PAGE + "/", impressions: 9 }, { key: "live painting", page: "https://www.impactmurals.ae/guides/x/", impressions: 5 }];
  assert.match(report({ pages: [], queries: [], countries: [], pairs: rows }, null, null), /"live painting": .*murals\/ \(9\), \/guides\/x\/ \(5\)/);
});

test("the two address forms of a page are not two pages competing", () => {
  const rows = [{ key: "gcc", page: "https://www.impactmurals.ae/gcc", impressions: 9 }, { key: "gcc", page: "https://www.impactmurals.ae/gcc/", impressions: 5 }];
  assert.doesNotMatch(report({ pages: [], queries: [], countries: [], pairs: rows }, null, null), /"gcc":/);
});
