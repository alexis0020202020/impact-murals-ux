import type { ContentRecord } from "./types";

/**
 * Guides withheld from publication.
 *
 * The series below were produced in bulk by filling a template: each section
 * pastes its own heading into nearly every sentence, so the text does not read.
 * The rows stay in the editorial source, untouched. They are simply never
 * built: no page, no index entry, no related link, no sitemap line. Because the
 * rule lives here and not in the source, a scheduled rebuild cannot bring them
 * back, whatever their approval field says.
 *
 * To republish one once it has been rewritten, add its Content ID to RELEASED.
 * The text check below still applies to it, and to every new record.
 */
const WITHHELD_SERIES = /^(PI|PJ|PR|PS)-\d+$/;

const RELEASED = new Set<string>([]);

const plain = (value: string) =>
  value
    .replace(/\*\*|__|`/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/**
 * True when a body keeps pasting its section headings into the sections.
 *
 * A section counts when its own heading comes back at least twice in its text.
 * Ordinary writing does that now and then; a body is refused only when three
 * sections or more do it and they are at least 40% of all sections. On the
 * catalogue this was calibrated on, healthy pages scored none and the generated
 * ones 70% or more.
 */
export function repeatsItsHeadings(body: string): boolean {
  let sections = 0;
  let repeating = 0;
  for (const block of body.split(/(?=^#{2,4} )/m)) {
    const match = block.match(/^#{2,4} (.+)$/m);
    if (!match) continue;
    const heading = plain(match[1].replace(/[?:.!\s]+$/, ""));
    if (!heading) continue;
    sections += 1;
    const text = plain(block.slice(block.indexOf(match[0]) + match[0].length));
    if (text.split(heading).length - 1 >= 2) repeating += 1;
  }
  return repeating >= 3 && repeating / sections >= 0.4;
}

export function isQuarantined(record: Pick<ContentRecord, "id" | "type" | "body">): boolean {
  if (record.type === "guide" && WITHHELD_SERIES.test(record.id) && !RELEASED.has(record.id)) return true;
  return repeatsItsHeadings(record.body);
}

/**
 * A withheld record is treated as a draft, so every consumer of the publishing
 * rule (pages, indexes, related links, sitemaps, redirects, deploy manifest)
 * leaves it out without needing to know why.
 */
export function applyQuarantine(records: ContentRecord[]): ContentRecord[] {
  return records.map((record) => (isQuarantined(record) ? { ...record, status: "draft" } : record));
}
