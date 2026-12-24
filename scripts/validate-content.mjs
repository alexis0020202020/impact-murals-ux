#!/usr/bin/env node
/**
 * Content and indexation health check, run against the built site.
 *
 * Everything here is measured on the actual output in dist, not on the model
 * that produced it. That is the point: it can catch a disagreement between what
 * the code intended and what was written to disk.
 *
 * It checks, in order:
 *   - per page: canonical, description, exactly one h1, no fixture content
 *   - structured data that parses, and no studio byline typed as a person
 *   - the pages that sell the studio still exist and are still indexable
 *   - no template-filled text (the rule that withholds the generated guides)
 *   - internal links that point nowhere
 *   - reachability: every page must be findable by following links from /
 *   - the sitemap index and its sub-sitemaps
 *   - agreement between meta robots, canonical and sitemap membership
 *   - lastmod format
 *
 * Read-only: it opens no connection and writes nothing.
 *
 * Usage: npm run content:check   (after npm run build)
 */

import { readdir, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, relative, sep } from "node:path";
import process from "node:process";

const DIST = "dist";

/*
  Pages that are online on purpose without being part of the site: reached only by
  someone who is sent the address. Each is excused from the orphan rule, and only
  while it is marked noindex (which also keeps it out of the sitemaps, checked
  below). Adding a route here is a publication decision of the site's owner.
*/
const UNLISTED = new Set(["/events", "/art-for-brands"]);

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

function toRoute(file) {
  const rel = relative(DIST, file).split(sep).join("/");
  const route = "/" + rel.replace(/index\.html$/, "").replace(/\.html$/, "").replace(/\/$/, "");
  return route || "/";
}

function normaliseHref(href) {
  const clean = href.split("#")[0].split("?")[0];
  if (!clean.startsWith("/")) return null;
  return clean.replace(/\/$/, "") || "/";
}

/*
  The pages that bring enquiries. A build that loses one, or tells search engines
  to drop it, must not replace the site that is online. Removing a route here is
  a decision of the site's owner.
*/
const PROTECTED = [
  "/",
  "/what-we-do",
  "/what-we-do/art-for-places/murals",
  "/what-we-do/public-art/large-scale-murals",
  "/what-we-do/art-for-brands/live-painting",
  "/what-we-do/art-for-brands/creative-workshops",
  "/what-we-do/art-for-brands/product-customisation",
  "/what-we-do/art-for-brands/brand-activations",
  "/gcc",
  "/saudi-arabia/murals",
  "/saudi-arabia/live-painting",
  "/qatar",
  "/kuwait",
  "/studio",
  "/discuss-a-project",
  "/automotive",
  "/what-we-do/art-for-brands",
  "/what-we-do/art-for-places",
  "/what-we-do/public-art"
];

/* A protected page emptied of its text is as lost as a missing one. The form page is short by nature. */
const MIN_WORDS = 100;
const SHORT = new Set(["/discuss-a-project"]);

/** Every object of a structured data block, however deeply it sits. */
function* nodes(value) {
  if (Array.isArray(value)) for (const item of value) yield* nodes(item);
  else if (value && typeof value === "object") {
    yield value;
    for (const item of Object.values(value)) yield* nodes(item);
  }
}

function wordsOf(html) {
  const main = html.match(/<main[\s>][\s\S]*<\/main>/)?.[0] ?? "";
  const text = main.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ");
  return text.split(/\s+/).filter(Boolean).length;
}

/** The same test the publishing rule applies to source text, read from the built page. */
function repeatsItsHeadings(html) {
  const plain = (value) =>
    value
      .replace(/<[^>]+>/g, " ")
      .replace(/&#x27;|&#39;/g, "'")
      .replace(/&amp;/g, "&")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  let sections = 0;
  let repeating = 0;
  for (const block of html.split(/(?=<h[234][\s>])/)) {
    const match = block.match(/^<h([234])[^>]*>([\s\S]*?)<\/h\1>/);
    if (!match) continue;
    const heading = plain(match[2]).replace(/[?:.!\s]+$/, "");
    if (!heading) continue;
    sections += 1;
    if (plain(block.slice(match[0].length)).split(heading).length - 1 >= 2) repeating += 1;
  }
  return repeating >= 3 && repeating / sections >= 0.4;
}

const ASSET = /\.(svg|png|jpe?g|webp|avif|gif|css|js|xml|txt|ico|json|woff2?|pdf)$/i;

const allFiles = await walk(DIST).catch(() => []);
const files = allFiles.filter((f) => f.endsWith(".html"));

if (!files.length) {
  console.error(`No HTML found in ${DIST}. Run "npm run build" first.`);
  process.exit(1);
}

const problems = [];
const warnings = [];

/*
  A stress build is a local measurement, never a deployable artefact. Its
  records are labelled, and the label is only tolerated when this very run was
  the one that asked for them.
*/
const isStressBuild = process.env.CONTENT_SOURCE === "stress";
let stressPages = 0;

/* ------------------------------------------------------------------ pages */

/** route -> { canonical, noindex, links } */
const pages = new Map();
const routes = new Set(files.map(toRoute));

for (const file of files) {
  const route = toRoute(file);
  const html = await readFile(file, "utf8");

  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (!canonical) problems.push(`${route}: no canonical URL.`);

  const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
  if (!description?.trim()) problems.push(`${route}: empty meta description.`);

  const h1Count = (html.match(/<h1[\s>]/g) ?? []).length;
  if (h1Count !== 1) problems.push(`${route}: expected exactly one h1, found ${h1Count}.`);

  const robots = html.match(/<meta name="robots" content="([^"]*)"/)?.[1] ?? "";
  const noindex = /noindex|\bnone\b/i.test(robots);
  if (noindex && /^\/(guides|insights)\/./.test(route)) {
    problems.push(`${route}: an editorial page is marked noindex.`);
  }

  // The host answers 200 at the trailing-slash form only; anything else is a 301.
  if (canonical && !new URL(canonical).pathname.endsWith("/")) {
    problems.push(`${route}: canonical "${canonical}" is not the served (trailing slash) form.`);
  }
  for (const match of html.replace(/<script\b[\s\S]*?<\/script>/g, "").matchAll(/<a\b[^>]*?\shref="(\/[^"/][^"]*)"/g)) {
    const pathname = match[1].split("#")[0].split("?")[0];
    if (!pathname.endsWith("/") && routes.has(normaliseHref(pathname))) {
      problems.push(`${route}: internal link "${match[1]}" points at the redirecting form.`);
    }
  }

  const declared = new Set();
  const referred = new Set();
  for (const match of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    let data;
    try {
      data = JSON.parse(match[1]);
    } catch {
      problems.push(`${route}: structured data is not valid JSON.`);
      continue;
    }
    for (const node of nodes(data)) {
      if (node["@id"]) (node["@type"] ? declared : referred).add(node["@id"]);
      if (node["@type"] === "Person" && /impact murals/i.test(node.name ?? "")) {
        problems.push(`${route}: the studio is declared as a person in structured data.`);
      }
    }
  }
  for (const id of referred) {
    if (!declared.has(id)) problems.push(`${route}: structured data refers to "${id}", which the page does not describe.`);
  }

  /* Our own address written in full is an internal link too. */
  const origin = canonical ? new URL(canonical).origin : null;
  const anchors = html.replace(/<script\b[\s\S]*?<\/script>/g, "");
  for (const match of anchors.matchAll(/<a\b[^>]*?\shref="(https?:\/\/[^"]*)"/g)) {
    if (!origin || !match[1].startsWith(origin + "/")) continue;
    const href = normaliseHref(match[1].slice(origin.length));
    if (href && !ASSET.test(href) && !routes.has(href)) {
      problems.push(`${route}: internal link "${match[1]}" does not match a generated route.`);
    }
  }

  /* Pictures and films the page names must be in the build. */
  const media = new Set();
  for (const match of anchors.matchAll(/\s(?:src|poster|data-src|data-src-narrow)="(\/[^"/][^"]*)"/g)) media.add(match[1]);
  for (const match of anchors.matchAll(/\ssrcset="([^"]+)"/g)) {
    for (const candidate of match[1].split(",")) media.add(candidate.trim().split(/\s+/)[0]);
  }
  for (const source of media) {
    if (!source.startsWith("/") || source.startsWith("//")) continue;
    let file = source.split("#")[0].split("?")[0];
    try { file = decodeURIComponent(file); } catch {}
    if (!existsSync(join(DIST, file))) problems.push(`${route}: missing file "${source}".`);
  }

  if (PROTECTED.includes(route) && !SHORT.has(route) && wordsOf(html) < MIN_WORDS) {
    problems.push(`${route}: a page that brings enquiries has almost no text.`);
  }

  if (!isStressBuild && /^\/(guides|insights)\/(?!page\/)./.test(route)) {
    /* The written text only: the shared template keeps it in "editorial-body". */
    const text =
      html.match(/editorial-body"[^>]*>([\s\S]*?)<\/section>/)?.[1] ??
      html.match(/<main[\s>][\s\S]*<\/main>/)?.[0];
    if (!text) {
      problems.push(`${route}: no written text found to check.`);
    } else if (repeatsItsHeadings(text)) {
      problems.push(`${route}: template-filled text (sections keep repeating their own heading).`);
    }
  }

  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "";

  const links = new Set();
  for (const match of html.matchAll(/href="(\/[^"]*)"/g)) {
    const href = normaliseHref(match[1]);
    if (!href) continue;
    if (ASSET.test(href)) continue;
    links.add(href);
    if (!routes.has(href)) {
      problems.push(`${route}: internal link "${href}" does not match a generated route.`);
    }
  }

  if (html.includes("TEST FIXTURE") || html.includes("template-test") || html.includes("Placeholder for ")) {
    problems.push(`${route}: contains test fixture content in a build output.`);
  }
  /*
    Stress output is expected only in a build that deliberately asked for it.
    Anywhere else it is a shipping accident, so it fails the build.
  */
  if (html.includes("STRESS TEST") || html.includes("stress-article-")) {
    if (isStressBuild) {
      stressPages++;
    } else {
      problems.push(`${route}: contains stress test content in a build output.`);
    }
  }

  pages.set(route, { canonical, noindex, links, title });
}

/* ----------------------------------------------------------- crawl access */

const robotsFile = join(DIST, "robots.txt");
if (existsSync(robotsFile)) {
  let everyone = false;
  let grouping = false;
  for (const line of (await readFile(robotsFile, "utf8")).split(/\r?\n/)) {
    const agent = line.match(/^\s*user-agent:\s*(\S+)/i)?.[1];
    if (agent) {
      everyone = (grouping && everyone) || agent === "*";
      grouping = true;
      continue;
    }
    if (line.trim()) grouping = false;
    if (everyone && /^\s*disallow:\s*\/\s*$/i.test(line)) problems.push("robots.txt blocks the whole site.");
  }
}

const headersFile = join(DIST, "_headers");
if (existsSync(headersFile)) {
  let rule = "";
  for (const line of (await readFile(headersFile, "utf8")).split(/\r?\n/)) {
    if (/^\S/.test(line)) rule = line.trim();
    else if ((rule === "/*" || rule === "/") && /x-robots-tag:.*(noindex|none)/i.test(line)) {
      problems.push(`_headers: ${rule} is sent with noindex.`);
    }
  }
}

/* -------------------------------------------------------- protected pages */

for (const route of PROTECTED) {
  const page = pages.get(route);
  if (!page) problems.push(`${route}: a page that brings enquiries is missing from the build.`);
  else if (page.noindex) problems.push(`${route}: a page that brings enquiries is marked noindex.`);
}

/* Titles typed in the editorial source can collide: reported, never blocking. */
const titles = new Map();
for (const [route, page] of pages) {
  if (page.noindex || !page.title) continue;
  if (titles.has(page.title)) {
    warnings.push(`${route}: same title as ${titles.get(page.title)}.`);
  } else titles.set(page.title, route);
}

/* ----------------------------------------------------------- reachability */

/*
  A page nobody links to is invisible whatever the sitemap says. This walks the
  real anchors in the real output, starting from the homepage, and reports
  anything it never arrives at.

  "/404" is exempt: Astro serves it automatically for any unmatched route, so
  by convention nothing ever links to it on purpose. That is not the same
  defect as a real page falling out of the link graph.
*/
const reached = new Set(["/", "/404"]);
const queue = ["/"];
while (queue.length) {
  const current = queue.shift();
  for (const href of pages.get(current)?.links ?? []) {
    if (!pages.has(href) || reached.has(href)) continue;
    reached.add(href);
    queue.push(href);
  }
}

for (const [route, page] of pages) {
  if (UNLISTED.has(route)) {
    if (!page.noindex) problems.push(`${route}: listed as unlisted but not marked noindex.`);
    continue;
  }
  if (!reached.has(route)) problems.push(`${route}: orphan. No path of links reaches it from the homepage.`);
}

/* --------------------------------------------------------------- sitemaps */

const indexPath = join(DIST, "sitemap.xml");
if (!existsSync(indexPath)) {
  problems.push("sitemap.xml is missing.");
} else {
  const indexXml = await readFile(indexPath, "utf8");

  if (!indexXml.includes("<sitemapindex")) {
    problems.push("sitemap.xml is not a sitemap index.");
  }

  const referenced = [...indexXml.matchAll(/<sitemap><loc>([^<]+)<\/loc><\/sitemap>/g)].map(
    (m) => m[1]
  );

  if (!referenced.length) problems.push("sitemap.xml references no sub-sitemap.");

  const origin = referenced[0] ? new URL(referenced[0]).origin : null;

  // robots.txt must still point at the index.
  const robotsPath = join(DIST, "robots.txt");
  if (existsSync(robotsPath)) {
    const robots = await readFile(robotsPath, "utf8");
    if (!/Sitemap:\s*\S+\/sitemap\.xml/.test(robots)) {
      problems.push("robots.txt does not reference /sitemap.xml.");
    }
  } else {
    problems.push("robots.txt is missing.");
  }

  // Sub-sitemaps present on disk but not referenced, and the reverse.
  const onDisk = allFiles
    .map((f) => relative(DIST, f).split(sep).join("/"))
    .filter((f) => /^sitemap-.*\.xml$/.test(f));

  const referencedNames = referenced.map((loc) => new URL(loc).pathname.replace(/^\//, ""));

  for (const name of onDisk) {
    if (!referencedNames.includes(name)) {
      problems.push(`${name} exists but is not referenced by the sitemap index.`);
    }
  }

  const inSitemaps = new Map();
const page0 = (p) => pages.get(p);

  for (const name of referencedNames) {
    const file = join(DIST, name);
    if (!existsSync(file)) {
      problems.push(`Sitemap index references ${name}, which was not generated.`);
      continue;
    }

    const xml = await readFile(file, "utf8");
    const entries = [...xml.matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/g)];

    if (!entries.length) {
      problems.push(`${name} is empty. An empty sitemap should not be referenced.`);
      continue;
    }

    for (const [, loc, lastmod] of entries) {
      const path = normaliseHref(new URL(loc).pathname);

      if (origin && new URL(loc).origin !== origin && page0(path)?.canonical !== loc) {
        problems.push(`${name}: ${loc} is on a different origin from the sitemap index.`);
      }

      const page = pages.get(path);
      if (!page) {
        problems.push(`${name}: ${loc} has no page in this build.`);
        continue;
      }

      if (page.noindex) {
        problems.push(`${name}: ${loc} is listed but the page is marked noindex.`);
      }

      if (page.canonical && page.canonical !== loc) {
        problems.push(
          `${name}: ${loc} does not match the canonical on the page (${page.canonical}).`
        );
      }

      if (lastmod && !/^\d{4}-\d{2}-\d{2}$/.test(lastmod)) {
        problems.push(`${name}: ${loc} has a malformed lastmod "${lastmod}".`);
      }

      if (inSitemaps.has(path)) {
        problems.push(`${path} appears in two sitemaps: ${inSitemaps.get(path)} and ${name}.`);
      }
      inSitemaps.set(path, name);
    }
  }

  // Every indexable page must be listed exactly once.
  for (const [route, page] of pages) {
    if (page.noindex) continue;
    if (!inSitemaps.has(route)) {
      problems.push(`${route}: indexable but absent from every sitemap.`);
    }
  }

  // And nothing noindex may be listed. Checked above per entry, restated here
  // as a count so the report says how coherent the two sides are.
  const noindexCount = [...pages.values()].filter((p) => p.noindex).length;
  console.log(
    `Sitemaps: ${referencedNames.length} group(s), ${inSitemaps.size} URL(s) listed, ` +
      `${noindexCount} page(s) marked noindex and excluded.`
  );
}

/* ------------------------------------------------------------ duplication */

const seen = new Map();
for (const file of files) {
  const route = toRoute(file);
  const slug = route.split("/").pop();
  if (!slug) continue;
  const key = route.split("/").slice(0, -1).join("/") + "|" + slug;
  if (seen.has(key)) problems.push(`Duplicate route generated: ${route}`);
  seen.set(key, route);
}

/* ---------------------------------------------------------------- report */

if (isStressBuild) {
  console.log(
    `STRESS BUILD: ${stressPages} page(s) carry synthetic content. ` +
      "This output is for measurement only and must never be deployed."
  );
}

console.log(
  `Checked ${files.length} pages, all reachable from the homepage (unlisted pages aside): ` +
    `${[...pages.keys()].every((route) => reached.has(route) || UNLISTED.has(route))}.\n`
);

if (warnings.length) {
  console.log(`${warnings.length} warning(s):`);
  warnings.slice(0, 30).forEach((w) => console.log(`  - ${w}`));
  if (warnings.length > 30) console.log(`  ... and ${warnings.length - 30} more`);
  console.log("");
}

if (problems.length) {
  console.error(`${problems.length} problem(s):`);
  problems.slice(0, 40).forEach((p) => console.error(`  - ${p}`));
  if (problems.length > 40) console.error(`  ... and ${problems.length - 40} more`);
  process.exit(1);
}

console.log("No problems found.");
