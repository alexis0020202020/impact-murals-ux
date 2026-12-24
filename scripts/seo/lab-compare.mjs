#!/usr/bin/env node
/**
 * Flags speed regressions between two runs of lab.mjs (same machine, same
 * number of runs). Lab figures are simulations, never visitor measurements.
 *
 * Usage: node scripts/seo/lab-compare.mjs <reference.csv> <new.csv>
 */
import { readFileSync } from "node:fs";
import { parseCsv } from "./search-report.mjs";

const [a, b] = process.argv.slice(2);
if (!a || !b) { console.error("Usage: node scripts/seo/lab-compare.mjs <reference.csv> <new.csv>"); process.exit(2); }
const read = (file) => {
  const [header, ...rows] = parseCsv(readFileSync(file, "utf8"));
  return new Map(rows.filter((r) => r.length > 1).map((r) => { const o = Object.fromEntries(header.map((h, i) => [h, r[i]])); return [o.path + " " + o.profile, o]; }));
};
const before = read(a), after = read(b);
const found = [];
if (!before.size || !after.size) found.push(`${after.size ? "the reference" : "the new run"} has no measurement: it did not finish`);
for (const key of before.keys()) if (after.size && !after.has(key)) found.push(`${key}: not measured this time`);
for (const [key, now] of after) {
  const was = before.get(key);
  if (Number(now.status) !== 200) found.push(`${key}: answers ${now.status}`);
  if (Number(now.cls) > 0.1) found.push(`${key}: layout shift ${now.cls}`);
  if (Number(now.overflow_x) > 0) found.push(`${key}: scrolls sideways`);
  if (Number(now.broken_images) > 0 || Number(now.failed_requests) > 0) found.push(`${key}: a file failed to load`);
  if (!was) continue;
  const worse = (field, floor) => Number(now[field]) - Number(was[field]) > floor && Number(now[field]) > Number(was[field]) * 1.25;
  if (worse("lcp_ms", 500)) found.push(`${key}: main content ${was.lcp_ms} -> ${now.lcp_ms} ms`);
  if (worse("kb_total", 500)) found.push(`${key}: weight ${was.kb_total} -> ${now.kb_total} KB`);
}
if (found.length) { console.error(`${found.length} to check (re-run once before concluding):`); found.forEach((f) => console.error("  - " + f)); process.exit(1); }
console.log(`${after.size} measurement(s) compared: no regression.`);
