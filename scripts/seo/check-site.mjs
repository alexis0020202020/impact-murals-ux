#!/usr/bin/env node
/**
 * Health check of a running copy of the site: the live one after a deploy, or a
 * local one. Read-only GET requests, kept few on purpose (each live visit costs
 * hosting credit): the sales pages plus a sample of the rest.
 *
 * Usage: node scripts/seo/check-site.mjs [base] [--all] [--save <file>] [--against <file>]
 *   base       default https://www.impactmurals.ae
 *   --all      request every URL of the sitemaps
 *   --save     write what was seen, to compare a later run with it
 *   --against  report URLs that left the sitemaps, and titles that changed
 */
import { readFileSync, writeFileSync } from "node:fs";

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); return i < 0 ? null : args[i + 1]; };
const PROD = "https://www.impactmurals.ae";
/* The address may come before or after the options; a mistake must never fall back to the live site. */
const free = args.filter((a, i) => !a.startsWith("--") && !["--save", "--against"].includes(args[i - 1]));
const unknown = args.filter((a) => a.startsWith("--") && !["--all", "--save", "--against"].includes(a));
if (free.length > 1 || unknown.length || (free[0] && !/^https?:\/\//.test(free[0]))) {
  console.error("Usage: node scripts/seo/check-site.mjs [http(s)://base] [--all] [--save <file>] [--against <file>]");
  process.exit(2);
}
const base = (free[0] ?? PROD).replace(/\/$/, "");
const local = (url) => url.replace(PROD, base);

const SALES = ["/", "/what-we-do/art-for-places/murals/", "/what-we-do/public-art/large-scale-murals/",
  "/what-we-do/art-for-brands/live-painting/", "/what-we-do/art-for-brands/creative-workshops/",
  "/what-we-do/art-for-brands/product-customisation/", "/what-we-do/art-for-brands/brand-activations/",
  "/gcc/", "/saudi-arabia/murals/", "/saudi-arabia/live-painting/", "/qatar/", "/kuwait/", "/discuss-a-project/"];
const UNLISTED = ["/events/", "/art-for-brands/"];

const problems = [];
const get = (url) => fetch(url, { redirect: "manual", headers: { "User-Agent": "site-health-check" }, signal: AbortSignal.timeout(30000) });

const robots = await get(base + "/robots.txt");
const robotsText = await robots.text();
if (robots.status !== 200) problems.push(`robots.txt answers ${robots.status}`);
if (/^Disallow:\s*\/\s*$/m.test(robotsText)) problems.push("robots.txt blocks the whole site");
if (!robotsText.includes("/sitemap.xml")) problems.push("robots.txt no longer names the sitemap");

const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const index = await get(base + "/sitemap.xml");
if (index.status !== 200) problems.push(`sitemap.xml answers ${index.status}`);
const urls = [];
for (const child of locs(await index.text())) {
  const r = await get(local(child));
  if (r.status !== 200) problems.push(`${child} answers ${r.status}`);
  else urls.push(...locs(await r.text()));
}
if (new Set(urls).size !== urls.length) problems.push("a URL is listed twice in the sitemaps");
for (const url of urls) if (!url.startsWith(PROD + "/") || !url.endsWith("/")) problems.push(`sitemap URL not in the served form: ${url}`);
for (const path of SALES) if (!urls.includes(PROD + path)) problems.push(`sales page absent from the sitemaps: ${path}`);

const others = urls.filter((u) => !SALES.includes(u.replace(PROD, "")));
const step = Math.max(1, Math.floor(others.length / 12));
const sample = args.includes("--all") ? others : others.filter((_, i) => i % step === 0);
const seen = {};
for (const url of [...SALES.map((p) => PROD + p), ...sample, ...UNLISTED.map((p) => PROD + p)]) {
  const path = url.replace(PROD, "");
  const r = await get(local(url));
  if (r.status !== 200) { problems.push(`${path} answers ${r.status}`); continue; }
  const html = await r.text();
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "";
  const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "";
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1] ?? "";
  const noindex = /<meta name="robots" content="[^"]*(noindex|\bnone\b)/i.test(html) || /noindex|\bnone\b/i.test(r.headers.get("x-robots-tag") ?? "");
  if (UNLISTED.includes(path)) { if (!noindex) problems.push(`${path} must stay noindex`); continue; }
  if (noindex) problems.push(`${path} is marked noindex`);
  if (canonical !== url) problems.push(`${path} declares canonical ${canonical || "none"}`);
  if (!title || !description) problems.push(`${path} has no title or description`);
  if ((html.match(/<h1[\s>]/g) ?? []).length !== 1) problems.push(`${path} does not have exactly one h1`);
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch { problems.push(`${path} has invalid structured data`); }
  }
  seen[path] = title;
}

const before = flag("--against");
if (before) {
  const old = JSON.parse(readFileSync(before, "utf8"));
  const gone = old.urls.filter((u) => !urls.includes(u));
  console.log(`Since ${old.date}: ${urls.length - old.urls.length + gone.length} URL(s) added, ${gone.length} removed.`);
  gone.slice(0, 40).forEach((u) => console.log("  removed: " + u.replace(PROD, "")));
  for (const [path, title] of Object.entries(seen)) {
    if (old.titles[path] && old.titles[path] !== title) console.log(`  title changed on ${path}: "${old.titles[path]}" -> "${title}"`);
  }
}
const save = flag("--save");
if (save) writeFileSync(save, JSON.stringify({ date: new Date().toISOString().slice(0, 10), base, urls, titles: seen }, null, 1));

console.log(`${base}: ${urls.length} URL(s) in the sitemaps, ${Object.keys(seen).length + UNLISTED.length} page(s) read.`);
if (problems.length) {
  console.error(`${problems.length} problem(s):`);
  problems.slice(0, 40).forEach((p) => console.error("  - " + p));
  process.exit(1);
}
console.log("No problems found.");
