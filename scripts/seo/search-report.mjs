#!/usr/bin/env node
/**
 * Reads Search Console performance exports (the unzipped "Performance" CSV
 * download, French or English) and reports what to look at.
 *
 * Usage: node scripts/seo/search-report.mjs <export_folder> [--before <folder>] [--dist <build folder>]
 *   --before  an older export of the same length, to see changes
 *   --dist    a local build: lists searched pages that it would not serve (404)
 *
 * A folder may also hold a CSV with both a query and a page column (from the
 * API): it is then used to find queries answered by several pages. The web
 * interface export does not link the two, so without it that check is skipped.
 * Exports stay on this machine: never commit them.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export const SERVICES = {
  "Murals": "/what-we-do/art-for-places/murals/",
  "Large-scale murals": "/what-we-do/public-art/large-scale-murals/",
  "Live painting": "/what-we-do/art-for-brands/live-painting/",
  "Workshops": "/what-we-do/art-for-brands/creative-workshops/",
  "Customisation": "/what-we-do/art-for-brands/product-customisation/",
  "Brand activations": "/what-we-do/art-for-brands/brand-activations/",
  "GCC": "/gcc/",
  "Saudi murals": "/saudi-arabia/murals/",
  "Saudi live painting": "/saudi-arabia/live-painting/",
  "Qatar": "/qatar/",
  "Kuwait": "/kuwait/"
};
const MARKETS = {
  "United Arab Emirates": /united arab emirates|mirats arabes/i,
  "Saudi Arabia": /saudi|arabie saoudite/i,
  "Qatar": /^qatar$/i,
  "Kuwait": /kuwait|kowe/i
};

export function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

const number = (value) => Number(String(value ?? "").replace(/[%\s\u00a0\u202f]/g, "").replace(",", ".")) || 0;

/** { pages, queries, countries, pairs }, each a list of { key, page?, clicks, impressions, position }. */
export function readExport(folder) {
  const out = { pages: [], queries: [], countries: [], pairs: [] };
  for (const name of readdirSync(folder)) {
    if (!name.toLowerCase().endsWith(".csv")) continue;
    const [header, ...rows] = parseCsv(readFileSync(join(folder, name), "utf8").replace(/^\uFEFF/, ""));
    if (!header) continue;
    const find = (pattern) => header.findIndex((h) => pattern.test(h));
    const page = find(/page/i), query = find(/quer|requ/i), country = find(/^(country|pays)/i);
    const clicks = find(/^(clicks|clics)/i), impressions = find(/impression/i), position = find(/position/i);
    if (clicks < 0 || impressions < 0) continue;
    const kind = page >= 0 && query >= 0 ? "pairs" : page >= 0 ? "pages" : query >= 0 ? "queries" : country >= 0 ? "countries" : null;
    if (!kind) continue;
    const column = { pages: page, queries: query, countries: country, pairs: query }[kind];
    for (const r of rows) {
      if (r.length < 2) continue;
      out[kind].push({ key: r[column], page: kind === "pairs" ? r[page] : undefined, clicks: number(r[clicks]), impressions: number(r[impressions]), position: number(r[position]) });
    }
  }
  return out;
}

/** Served form, so that an old address without its trailing slash counts as the same page. */
const path = (url) => {
  let p = url;
  try { p = new URL(url).pathname; } catch {}
  return p.endsWith("/") ? p : p + "/";
};

/** One row per page: clicks and impressions add up, position is weighted by impressions. */
export function mergePages(rows) {
  const merged = new Map();
  for (const row of rows) {
    const key = path(row.key);
    const was = merged.get(key);
    if (!was) { merged.set(key, { ...row, key }); continue; }
    const impressions = was.impressions + row.impressions;
    was.position = impressions ? (was.position * was.impressions + row.position * row.impressions) / impressions : was.position;
    was.impressions = impressions;
    was.clicks += row.clicks;
  }
  return merged;
}

function decoded(url) {
  try { return decodeURIComponent(url); } catch { return url; }
}

/** Addresses that answer with a redirect: still served, so not "gone". */
function redirected(dist) {
  const from = new Set();
  const read = (file) => (existsSync(file) ? readFileSync(file, "utf8") : "");
  for (const line of read(join(dist, "_redirects")).split(/\r?\n/)) {
    if (line.startsWith("/")) from.add(path(line.split(/\s+/)[0]));
  }
  for (const m of read(join(dist, "..", "netlify.toml")).matchAll(/^\s*from\s*=\s*"(\/[^"*:]*)"/gm)) from.add(path(m[1]));
  return from;
}

export function report(current, before, dist) {
  const lines = [];
  const say = (line = "") => lines.push(line);
  const change = (now, old, digits = 0) => (old === undefined ? "" : ` (${now - old >= 0 ? "+" : ""}${(now - old).toFixed(digits)})`);
  const by = (list, key) => new Map(list.map((row) => [key(row), row]));
  const oldPages = before && mergePages(before.pages);
  const oldCountries = before && by(before.countries, (r) => r.key);
  const oldQueries = before && by(before.queries, (r) => r.key);
  const pages = mergePages(current.pages);

  say("## Sales pages");
  for (const [service, url] of Object.entries(SERVICES)) {
    const row = pages.get(url), old = oldPages?.get(url);
    if (!row) say(`- ${service}: no impression${old ? ` (had ${old.impressions})` : ""}`);
    else say(`- ${service}: ${row.clicks} clicks${change(row.clicks, old?.clicks)}, ${row.impressions} impressions${change(row.impressions, old?.impressions)}, position ${row.position.toFixed(1)}${change(row.position, old?.position, 1)}`);
  }

  say();
  say("## Markets");
  for (const [market, pattern] of Object.entries(MARKETS)) {
    const row = current.countries.find((r) => pattern.test(r.key));
    const old = row && oldCountries?.get(row.key);
    say(row ? `- ${market}: ${row.clicks} clicks${change(row.clicks, old?.clicks)}, ${row.impressions} impressions${change(row.impressions, old?.impressions)}` : `- ${market}: none`);
  }

  say();
  say("## Queries within reach (position 4 to 20, 5 impressions or more)");
  current.queries
    .filter((r) => r.position >= 4 && r.position <= 20 && r.impressions >= 5)
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 25)
    .forEach((r) => say(`- "${r.key}": position ${r.position.toFixed(1)}${change(r.position, oldQueries?.get(r.key)?.position, 1)}, ${r.impressions} impressions, ${r.clicks} clicks`));

  if (before) {
    say();
    say("## Pages that lost the most (impressions, then check them)");
    [...oldPages.values()]
      .map((old) => ({ page: old.key, lost: old.impressions - (pages.get(old.key)?.impressions ?? 0) }))
      .filter((r) => r.lost >= 10)
      .sort((a, b) => b.lost - a.lost)
      .slice(0, 15)
      .forEach((r) => say(`- ${r.page}: -${r.lost}`));
  }

  say();
  say("## Queries answered by several pages");
  if (!current.pairs.length) say("Not checked: this export does not link queries to pages.");
  else {
    const groups = new Map();
    for (const r of current.pairs) (groups.get(r.key) ?? groups.set(r.key, []).get(r.key)).push(r);
    /* The two address forms of one page are one page. */
    for (const [query, rows] of groups) groups.set(query, [...mergePages(rows.map((r) => ({ ...r, key: r.page }))).values()].map((r) => ({ ...r, page: r.key })));
    [...groups]
      .filter(([, rows]) => rows.filter((r) => r.impressions >= 3).length > 1)
      .slice(0, 20)
      .forEach(([query, rows]) => say(`- "${query}": ${rows.map((r) => `${path(r.page)} (${r.impressions})`).join(", ")}`));
  }

  if (dist) {
    say();
    say("## Searched pages the build does not serve");
    const moved = redirected(dist);
    const gone = [...pages].filter(([url]) => !moved.has(url) && !existsSync(join(dist, decoded(url), "index.html")));
    say(gone.length ? `${gone.length} of ${pages.size}:` : "None.");
    gone.sort((a, b) => b[1].clicks - a[1].clicks || b[1].impressions - a[1].impressions)
      .slice(0, 30)
      .forEach(([url, r]) => say(`- ${url}: ${r.clicks} clicks, ${r.impressions} impressions`));
  }
  return lines.join("\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const flag = (name) => { const i = args.indexOf(name); return i < 0 ? null : args[i + 1]; };
  if (!args[0] || args[0].startsWith("--")) {
    console.error("Usage: node scripts/seo/search-report.mjs <export_folder> [--before <folder>] [--dist <build folder>]");
    process.exit(2);
  }
  const load = (folder) => {
    const data = folder && existsSync(folder) ? readExport(folder) : null;
    if (!data || (!data.pages.length && !data.queries.length)) {
      console.error(`No Search Console performance CSV found in ${folder ?? "(no folder given)"}.`);
      process.exit(1);
    }
    return data;
  };
  for (const name of ["--before", "--dist"]) {
    if (args.includes(name) && !(flag(name) && existsSync(flag(name)))) {
      console.error(`${name} needs an existing folder.`);
      process.exit(2);
    }
  }
  console.log(report(load(args[0]), args.includes("--before") ? load(flag("--before")) : null, flag("--dist")));
}
