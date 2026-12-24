import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { register } from "node:module";
import { pathToFileURL } from "node:url";

/**
 * The ten SEO money pages (docs/MONEY-PAGES-CONTENT.md): the five capability pages that
 * already existed and the five regional pages, one template, their words in
 * src/content/money-pages/*.md. These tests pin what must not regress: every page and its
 * copy exist, the copy follows the owner's rules (the four-step process with the deposit, the
 * one call to action, no long dash, the comparison tables answered in the questions), each
 * address is indexed with its own canonical and is in the sitemap, the Murals page is untouched
 * but for its link to the GCC, and the internal linking is a hub with its spokes, with no page
 * left unreachable and no link that goes nowhere.
 */
register("./ts-loader.mjs", pathToFileURL("./tests/"));

const { parseMoneyPage, blockText, parseBlocks } = await import("../src/lib/money-page-parse.ts");
const { moneyPages, moneyCapabilityKeys } = await import("../src/content/money-pages.ts");
const { buildRoutes, sitemapRoutes, breadcrumbsFor } = await import("../src/lib/routes.ts");
const { capabilities } = await import("../src/content/capabilities.ts");

const read = (path) => readFileSync(path, "utf8");
const dir = "src/content/money-pages";
const contents = new Map(readdirSync(dir).map((file) => [file.replace(/\.md$/, ""), parseMoneyPage(read(`${dir}/${file}`))]));
const all = (content) => [...content.intro, ...content.sections.flatMap((s) => [...s.blocks, ...s.items.flatMap((i) => i.blocks)])];
const IDS = [
  "large-scale-murals", "live-painting", "creative-workshops", "product-customisation", "brand-activations",
  "gcc", "saudi-arabia-murals", "saudi-arabia-live-painting", "qatar", "kuwait"
];
const FIVE = IDS.slice(0, 5);
const REGIONAL = IDS.slice(5);

/* ------------------------------------------------------------------ the parser */

test("the parser reads paragraphs, captions, labelled lists, tables and calls to action", () => {
  const blocks = parseBlocks([
    "**A caption**", "", "A paragraph with a [link](/gcc).", "",
    "- **Scope:** the idea", "- plain", "",
    "| Format | Note |", "| --- | --- |", "| One | Two |", "",
    "**Discuss a project** · **Email**"
  ]);
  assert.deepEqual(blocks.map((b) => b.t), ["p", "p", "ul", "table", "cta"]);
  assert.equal(blocks[0].strong, true);
  assert.deepEqual(blocks[2].items[0], { label: "Scope", text: "the idea" });
  assert.deepEqual(blocks[3].rows, [["One", "Two"]]);
  assert.match(blocks[1].text, /A paragraph with a \[link\]\(\/gcc\)/, "the link survives in the block, for the renderer");
  assert.equal(blockText([blocks[1]]), "A paragraph with a link.", "and is plain text where only the words are wanted");
});

/* ------------------------------------------------------------- the ten pages */

test("ten pages are configured, each with its copy, and the copy files match", () => {
  assert.deepEqual(moneyPages.map((p) => p.id), IDS);
  assert.deepEqual([...contents.keys()].sort(), [...IDS].sort());
  for (const page of moneyPages) {
    const content = contents.get(page.id);
    assert.equal(content.id, page.id);
    assert.equal(content.path, page.path, `${page.id}: the copy and the configuration agree on the address`);
    assert.ok(content.title.length > 20 && content.title.length <= 70, `${page.id}: title length (${content.title.length})`);
    assert.ok(content.description.length > 80 && content.description.length <= 175, `${page.id}: description length (${content.description.length})`);
    assert.ok(content.h1.length > 10, `${page.id}: H1`);
  }
  assert.equal(moneyCapabilityKeys.size, 5, "five existing capability pages are replaced");
  for (const key of moneyCapabilityKeys) {
    const [offerKey, slug] = key.split("/");
    assert.ok(capabilities.some((c) => c.offerKey === offerKey && c.slug === slug), `${key} is a capability record`);
  }
});

test("the copy has no long dash, no internal note and the one call to action", () => {
  for (const [id, content] of contents) {
    const raw = read(`${dir}/${id}.md`);
    assert.doesNotMatch(raw, /\u2014|\u2013/, `${id}: no em or en dash`);
    assert.doesNotMatch(raw, /<!--|\[INTERNAL|INTERNAL NOTE|PUBLIC COPY|TODO|lorem/i, `${id}: no marker or note`);
    assert.equal(content.cta?.primary, "Discuss a project", `${id}: the primary call to action`);
    const ctas = all(content).filter((b) => b.t === "cta");
    assert.ok(ctas.length >= 2, `${id}: the process and the close each carry it`);
    for (const cta of ctas) assert.equal(cta.primary, "Discuss a project", `${id}: every call to action reads the same`);
    assert.doesNotMatch(JSON.stringify(ctas), /Start a project|Get a quote|Tell us about/, `${id}: no other primary label`);
  }
});

test("the introduction holds no link (it is drawn as plain text)", () => {
  for (const [id, content] of contents) assert.doesNotMatch(JSON.stringify(content.intro), /\]\(/, id);
});

test("every page runs on the four-step process, the deposit before the detailed design, no percentage", () => {
  const names = ["Scope & quotation", "Project confirmation", "Design & approval", "Production"];
  for (const [id, content] of contents) {
    const process = content.sections.find((s) => s.title === "How we work");
    assert.ok(process, `${id}: "How we work"`);
    assert.deepEqual(process.items.map((i) => i.title.replace(/^\d+\.\s*/, "")), names, id);
    const confirmation = blockText(process.items[1].blocks);
    assert.match(confirmation, /deposit/i, `${id}: the deposit is named in step two`);
    assert.match(confirmation, /detailed design/i, `${id}: before the detailed design`);
    assert.doesNotMatch(confirmation, /%|per cent|percent/i, `${id}: no percentage is invented`);
  }
});

test("the comparison tables of the large-scale and product pages are answered in their questions", () => {
  const faq = (id) => contents.get(id).sections.find((s) => /^frequently asked/i.test(s.title)).items.map((i) => i.title);
  assert.ok(faq("large-scale-murals").includes("Should we choose a hand-painted mural or a large printed graphic?"));
  assert.ok(faq("product-customisation").includes("Should we choose hand-painted customisation, printing or engraving?"));
  for (const id of ["large-scale-murals", "product-customisation"]) {
    assert.ok(!contents.get(id).sections.some((s) => /hand-painted .* or .*print|printing/i.test(s.title)), `${id}: no comparison section is left`);
  }
});

test("each page keeps its questions as real content, answers present", () => {
  for (const [id, content] of contents) {
    const faq = content.sections.find((s) => /^frequently asked/i.test(s.title));
    assert.ok(faq && faq.items.length >= 6, `${id}: at least six questions`);
    for (const item of faq.items) {
      assert.equal(item.blocks.length, 1, `${id}: "${item.title}" has one paragraph answer`);
      assert.equal(item.blocks[0].t, "p");
      assert.ok(item.blocks[0].text.length > 40, `${id}: "${item.title}" is answered`);
    }
  }
});

test("a word cut like the mark is a word of its headline", () => {
  for (const page of moneyPages) {
    const content = contents.get(page.id);
    if (page.hero.cut) assert.ok(content.h1.includes(page.hero.cut), `${page.id}: "${page.hero.cut}" in "${content.h1}"`);
    const contact = content.sections[content.sections.length - 1].title;
    assert.ok(contact.includes(page.contactCut), `${page.id}: "${page.contactCut}" in "${contact}"`);
    for (const [title, setting] of Object.entries(page.sections ?? {})) {
      assert.ok(content.sections.some((s) => s.title === title), `${page.id}: the setting names a section "${title}"`);
      if (setting.cut) assert.ok(title.includes(setting.cut), `${page.id}: "${setting.cut}" in "${title}"`);
    }
    for (const target of Object.values(page.legacyAnchors ?? {})) assert.ok(content.sections.some((s) => s.title === target), `${page.id}: legacy anchor target "${target}"`);
    if (page.workAnchor) assert.ok(content.sections.some((s) => s.title === page.workAnchor), `${page.id}: work anchor`);
  }
});

test("the media a page names are defined, and no page shows UAE work as done elsewhere", () => {
  for (const page of moneyPages) {
    const used = [page.hero.media, ...Object.values(page.sections ?? {}).flatMap((s) => [s.band, s.media, ...(s.workMedia ?? []).flat()])].filter(Boolean);
    for (const key of used) assert.ok(page.media[key], `${page.id}: media "${key}" is defined`);
    for (const [key, entry] of Object.entries(page.media)) {
      assert.ok(entry.alt.length > 20, `${page.id}: ${key} is described`);
      assert.doesNotMatch(entry.alt, /Saudi|Riyadh|Jeddah|Qatar|Doha|Kuwait/i, `${page.id}: ${key}'s description claims no place outside the UAE`);
      assert.ok(entry.clip || entry.file || existsSync(`src/assets/${entry.still}.jpg`) || existsSync(`src/assets/${entry.still}.png`) || existsSync(`src/assets/${entry.still}.webp`), `${page.id}: ${key} has a still`);
    }
    if (page.hero.variant !== "type") assert.ok(page.hero.media, `${page.id}: a film for a film opening`);
    if (["saudi-arabia-murals", "saudi-arabia-live-painting", "qatar", "kuwait"].includes(page.id)) {
      assert.ok(page.brands.caption, `${page.id}: the strip of marks says what it covers`);
    }
  }
  /* The Large-Scale page uses the Public Art film made for that offer. */
  const large = moneyPages.find((p) => p.id === "large-scale-murals");
  assert.equal(large.media[large.hero.media].file, "/videos/impact-murals-public-art-large-scale-murals.mp4");
  assert.ok(existsSync("public/videos/impact-murals-public-art-large-scale-murals.mp4"));
});

/* -------------------------------------------------------------------- routing */

test("the five regional addresses are in the registry, indexed, in the sitemap, under the GCC hub", async () => {
  const routes = await buildRoutes();
  const sitemap = await sitemapRoutes();
  for (const page of moneyPages) {
    const route = routes.find((r) => r.path === page.path);
    assert.ok(route, `${page.path} is a route`);
    assert.equal(route.noIndex, false, `${page.path} is indexable`);
    assert.ok(sitemap.includes(page.path), `${page.path} is in the sitemap`);
    const trail = await breadcrumbsFor(page.path);
    assert.ok(trail.length >= 2, `${page.path} has a breadcrumb trail`);
  }
  for (const path of ["/saudi-arabia/murals", "/saudi-arabia/live-painting", "/qatar", "/kuwait"]) {
    assert.equal(routes.find((r) => r.path === path).parent, "/gcc");
  }
  assert.equal(routes.find((r) => r.path === "/gcc").parent, "/");
});

test("one page per address: the generic capability template leaves the five out", () => {
  const generic = read("src/pages/what-we-do/[offer]/[capability].astro");
  assert.match(generic, /moneyCapabilityKeys\.has/);
  const route = read("src/pages/[...money].astro");
  assert.match(route, /moneyPages\.map/);
  assert.doesNotMatch(route, /noindex|noIndex/i, "a money page never asks not to be indexed");
  const template = read("src/components/money-page/MoneyPage.astro");
  assert.match(template, /canonical = pageUrl\(config\.path, global\.domain\)/, "a self-referencing canonical, in the served (trailing slash) form");
  assert.doesNotMatch(template, /noindex|noIndex/i);
  assert.match(template, /relatedForCapability\(capability\)/, "the five keep the guides the site computes for them");
});

test("each address is linked from a page that exists: no orphan, and the hub has its spokes", async () => {
  const routes = await buildRoutes();
  const known = new Set(routes.map((r) => r.path));
  const linksOf = (id) => new Set([...read(`${dir}/${id}.md`).matchAll(/\]\((\/[^)\s#]*)\)/g)].map((m) => m[1]));
  const incoming = new Map(IDS.map((id) => [moneyPages.find((p) => p.id === id).path, []]));
  for (const id of IDS) for (const href of linksOf(id)) if (incoming.has(href)) incoming.get(href).push(id);
  incoming.get("/what-we-do/art-for-places/murals") ?? 0;
  const murals = read("src/content/murals.ts");
  assert.match(murals, /\]\(\/gcc\)/, "the Murals page links to the GCC hub");
  for (const [path, from] of incoming) assert.ok(from.length > 0, `${path} is linked from another money page`);
  for (const id of FIVE) assert.ok(linksOf(id).has("/gcc"), `${id} links to the GCC hub`);
  const hub = linksOf("gcc");
  for (const path of ["/saudi-arabia/murals", "/saudi-arabia/live-painting", "/qatar", "/kuwait"]) assert.ok(hub.has(path), `/gcc links to ${path}`);
  for (const id of REGIONAL.slice(1)) assert.ok(linksOf(id).has("/gcc"), `${id} links back to the hub`);
  /* No all-to-all: a service page does not link to the four national pages in a row. */
  for (const id of FIVE) {
    const nationals = ["/saudi-arabia/murals", "/saudi-arabia/live-painting", "/qatar", "/kuwait"].filter((p) => linksOf(id).has(p));
    assert.ok(nationals.length <= 1, `${id}: at most one national page (${nationals.join(", ")})`);
  }
  /* Every internal link of the copy goes somewhere: a page of the registry, or a guide / insight. */
  for (const id of IDS) {
    for (const href of linksOf(id)) {
      if (/^\/(guides|insights)\/[a-z0-9-]+$/.test(href)) continue;
      assert.ok(known.has(href), `${id}: ${href} is not a route`);
    }
  }
});

test("the Murals page keeps its own template and gains only the link to the GCC", () => {
  const page = read("src/pages/what-we-do/art-for-places/murals.astro");
  assert.doesNotMatch(page, /MoneyPage\.astro|content\/money-pages/, "Murals does not go through the money page template");
  assert.match(page, /import "@\/styles\/murals\.css"/);
  const region = read("src/components/murals/Region.astro");
  assert.match(region, /<Rich text=\{several\}/, "the paragraph with the link is drawn with its anchors");
});

test("the Art for Brands page's independence holds: the money pages read none of its files", () => {
  const files = [
    "src/components/money-page/MoneyPage.astro", "src/lib/money-page-plan.ts", "src/content/money-pages.ts",
    ...readdirSync("src/components/money-page").map((f) => `src/components/money-page/${f}`)
  ];
  for (const file of files) {
    const source = read(file);
    assert.doesNotMatch(source, /art-for-brands\.css|\/afb-|"afb-|\.afb-|components\/art-for-brands|lib\/art-for-brands/, file);
  }
  assert.doesNotMatch(read("src/styles/money-pages.css"), /\.afb-/);
});
