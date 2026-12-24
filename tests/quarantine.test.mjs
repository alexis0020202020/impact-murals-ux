import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { register } from "node:module";
import { pathToFileURL } from "node:url";

register("./ts-loader.mjs", pathToFileURL("./tests/"));

const { repeatsItsHeadings, isQuarantined, applyQuarantine } = await import(
  "../src/lib/content-source/quarantine.ts"
);
const { isPublic } = await import("../src/lib/publishing.ts");

const stuffed = ["Objective", "Narrative", "Visual language", "Capacity"]
  .map((h) => `## ${h}\n\nThe first test for ${h.toLowerCase()} is the outcome. Those ${h.toLowerCase()} facts define the work.`)
  .join("\n\n");

const written = [
  "## Live car painting\n\nLive car painting turns the vehicle into the surface. Live car painting needs a performance window.",
  "## Materials\n\nAutomotive finishes are specialist surfaces and need care.",
  "## Timing\n\nAllow for drying before the vehicle moves."
].join("\n\n");

const record = (over) => ({
  id: "IM-001", type: "guide", slug: "a", title: "T", description: "D", offer: "public-art",
  status: "published", publishAt: "2026-01-01", body: written, author: "A", topics: [], ...over
});

test("a body that pastes its headings into its sections is refused, ordinary writing is not", () => {
  assert.equal(repeatsItsHeadings(stuffed), true);
  assert.equal(repeatsItsHeadings(written), false);
});

test("the withheld series never publish, even when approved and readable", () => {
  for (const id of ["PI-0314", "PJ-0535", "PR-002", "PS-0001"]) {
    const [screened] = applyQuarantine([record({ id })]);
    assert.equal(screened.status, "draft", id);
    assert.equal(isPublic(screened, new Date("2027-01-01"), false), false, id);
  }
});

test("healthy guides and insights are left alone", () => {
  assert.equal(isQuarantined(record({})), false);
  assert.equal(isQuarantined(record({ id: "IM-002", type: "insight" })), false);
});

test("stuffed text is refused whatever its identifier or type", () => {
  assert.equal(isQuarantined(record({ id: "ZZ-1", body: stuffed })), true);
  assert.equal(isQuarantined(record({ id: "IM-003", type: "insight", body: stuffed })), true);
});

test("no page written in the site itself links to a guide that has been withdrawn", () => {
  const dir = "src/content/money-pages";
  const gone = [
    "art-murals-for-farms-factories-and-production-site-visitor-experiences-uae",
    "participatory-art-creative-workshops-for-seasonal-destinations-themed-attractions-in-the-uae",
    "when-recycling-operators-running-art-led-awareness-programmes-should-use-art-commercial-trigger-scenarios-uae"
  ];
  for (const file of readdirSync(dir)) {
    const text = readFileSync(`${dir}/${file}`, "utf8");
    for (const slug of gone) assert.ok(!text.includes(slug), `${file} -> ${slug}`);
  }
});
