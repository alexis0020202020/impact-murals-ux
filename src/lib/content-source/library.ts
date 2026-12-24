import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ContentRecord, ContentType } from "./types";
import type { OfferKey } from "@/content/offers";
import { repeatsItsHeadings } from "./quarantine";

/**
 * The editorial library: articles and guides kept as Markdown files in the
 * repository, laid over the Airtable snapshot at build time.
 *
 * Nothing here writes to Airtable. A file whose `id` matches an Airtable record
 * replaces that record's text and keeps its URL and publication date. Any other
 * file adds a page. A file with `mode: append` adds its text after the source
 * text instead of replacing it, so later edits in Airtable still show. Deleting
 * a file, or switching the library off, brings the site back to exactly what
 * Airtable holds.
 *
 * Airtable keeps the last word on an existing page: unticking its approval
 * takes it offline, and a later publication date is respected.
 *
 * Off switch: `"enabled": false` in content-library/config.json, or
 * EDITORIAL_LIBRARY=off in the build environment.
 */

export interface LibraryConfig {
  enabled: boolean;
  /** Publication date per wave. A wave whose date has not arrived is not applied. */
  waves: Record<string, string>;
}

export interface LibraryEntry {
  id: string;
  type: ContentType;
  wave: string;
  /** Add the text after the source text instead of replacing it. */
  append: boolean;
  /** Only the fields the file actually sets. */
  fields: Partial<ContentRecord>;
  updated: string;
  file: string;
}

const KEYS = new Set([
  "id", "slug", "title", "seo_title", "description", "offer", "hub", "topics",
  "related", "parent", "author", "intent", "wave", "updated", "rank", "mode",
  /* Working notes kept with the text, never rendered. */
  "primary_query", "sources", "review", "replaces"
]);

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DEFAULT_AUTHOR = "Impact Murals Studio";

export function libraryRoot(): string {
  return join(process.cwd(), "content-library");
}

export function readLibraryConfig(root = libraryRoot()): LibraryConfig {
  const path = join(root, "config.json");
  if (!existsSync(path)) return { enabled: false, waves: {} };
  const raw = JSON.parse(readFileSync(path, "utf8"));
  const waves = raw.waves ?? {};
  for (const [wave, date] of Object.entries(waves)) {
    if (typeof date !== "string" || !DATE.test(date)) {
      throw new Error(`content-library/config.json: wave ${wave} needs a YYYY-MM-DD date.`);
    }
  }
  const switchedOff = process.env.EDITORIAL_LIBRARY === "off";
  return { enabled: raw.enabled === true && !switchedOff, waves };
}

const list = (value: string) =>
  value.split(",").map((item) => item.trim()).filter(Boolean);

/** A deliberately small front matter format: one `key: value` per line. */
export function parseEntry(source: string, type: ContentType, file: string): LibraryEntry {
  const text = source.replace(/^﻿/, "").replace(/\r\n/g, "\n");
  const match = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw new Error(`${file}: missing front matter.`);

  const meta: Record<string, string> = {};
  for (const line of match[1].split("\n")) {
    if (!line.trim()) continue;
    const pair = line.match(/^([a-z_]+):\s*(.*)$/);
    if (!pair) throw new Error(`${file}: unreadable front matter line "${line}".`);
    if (!KEYS.has(pair[1])) throw new Error(`${file}: unknown front matter key "${pair[1]}".`);
    meta[pair[1]] = pair[2].trim().replace(/^"(.*)"$/, "$1");
  }

  const body = match[2].trim();
  if (!meta.id) throw new Error(`${file}: "id" is required.`);
  if (!meta.wave) throw new Error(`${file}: "wave" is required.`);
  if (!DATE.test(meta.updated ?? "")) throw new Error(`${file}: "updated" needs a YYYY-MM-DD date.`);
  if (!body) throw new Error(`${file}: the text is empty.`);
  if (repeatsItsHeadings(body)) throw new Error(`${file}: the text pastes its headings into its sections.`);

  if (meta.mode && meta.mode !== "append") throw new Error(`${file}: the only mode is "append".`);

  const fields: Partial<ContentRecord> = { body };
  if (meta.slug) fields.slug = meta.slug;
  if (meta.title) fields.title = meta.title;
  if (meta.seo_title) fields.seoTitle = meta.seo_title;
  if (meta.description) fields.description = meta.description;
  if (meta.offer) fields.offer = meta.offer as OfferKey;
  if (meta.hub) fields.commercialHubCode = meta.hub;
  if (meta.topics) fields.topics = list(meta.topics);
  if (meta.related) fields.relatedIds = list(meta.related);
  if (meta.parent) fields.primaryParentId = meta.parent;
  if (meta.author) fields.author = meta.author;
  if (meta.intent) fields.intent = meta.intent;
  if (meta.rank) fields.globalRank = Number(meta.rank);

  return { id: meta.id, type, wave: meta.wave, append: meta.mode === "append", fields, updated: meta.updated, file };
}

export function readLibrary(root = libraryRoot()): LibraryEntry[] {
  const entries: LibraryEntry[] = [];
  const seen = new Map<string, string>();
  for (const type of ["insight", "guide"] as const) {
    const folder = join(root, `${type}s`);
    if (!existsSync(folder)) continue;
    for (const name of readdirSync(folder).sort()) {
      if (!name.endsWith(".md")) continue;
      const file = `content-library/${type}s/${name}`;
      const entry = parseEntry(readFileSync(join(folder, name), "utf8"), type, file);
      const other = seen.get(entry.id);
      if (other) throw new Error(`${file}: id ${entry.id} is already used by ${other}.`);
      seen.set(entry.id, file);
      entries.push(entry);
    }
  }
  return entries;
}

/** Local preview only: brings every wave forward to one date. */
function previewDate(): string | undefined {
  const value = process.env.EDITORIAL_LIBRARY_DATE;
  if (!value || process.env.NETLIFY === "true") return undefined;
  if (!DATE.test(value)) throw new Error("EDITORIAL_LIBRARY_DATE needs a YYYY-MM-DD date.");
  return value;
}

/**
 * Lay the library over the source records.
 *
 * An existing page keeps its slug, type and first publication date, so no URL
 * moves. Records added by the library alone are marked, because the deploy
 * confirmation must not look for them in Airtable.
 */
export function applyLibrary(
  records: ContentRecord[],
  entries: LibraryEntry[],
  config: LibraryConfig,
  now: Date = new Date(),
  unapproved: Set<string> = new Set()
): ContentRecord[] {
  if (!config.enabled) return records;

  const byId = new Map(records.map((record) => [record.id, record]));
  const added: ContentRecord[] = [];
  const waiting: LibraryEntry[] = [];
  const forced = previewDate();

  for (const entry of entries) {
    const release = forced ?? config.waves[entry.wave];
    if (!release) throw new Error(`${entry.file}: wave "${entry.wave}" has no date in config.json.`);
    if (new Date(release) > now) {
      if (!entry.append) waiting.push(entry);
      continue;
    }

    const current = byId.get(entry.id);
    if (current && unapproved.has(entry.id)) {
      if (!entry.append) waiting.push(entry);
      continue;
    }
    if (current) {
      if (current.type !== entry.type) {
        throw new Error(`${entry.file}: ${entry.id} is a ${current.type} in Airtable; move the file.`);
      }
      if (entry.fields.slug && current.slug && entry.fields.slug !== current.slug) {
        throw new Error(`${entry.file}: ${entry.id} already lives at "${current.slug}"; keep that slug.`);
      }
      const kept = current.publishAt || release;
      /* A supplement never brings a draft online. */
      if (entry.append && current.status !== "published") continue;
      byId.set(entry.id, {
        ...current,
        ...entry.fields,
        ...(entry.append ? { body: `${current.body}\n\n${entry.fields.body}` } : {}),
        status: entry.append ? current.status : "published",
        publishAt: kept,
        updatedAt: entry.updated,
        sourceEditedAt: current.sourceEditedAt,
        libraryUpdated: entry.updated
      });
      continue;
    }

    /* A supplement without its page has nothing to complete. */
    if (entry.append) continue;

    const fields = entry.fields;
    for (const key of ["slug", "title", "description", "offer"] as const) {
      if (!fields[key]) throw new Error(`${entry.file}: "${key}" is required for a new page.`);
    }
    added.push({
      topics: [],
      author: DEFAULT_AUTHOR,
      ...(fields as Pick<ContentRecord, "slug" | "title" | "description" | "offer" | "body">),
      id: entry.id,
      type: entry.type,
      status: "published",
      publishAt: release,
      updatedAt: entry.updated > release ? entry.updated : undefined,
      libraryUpdated: entry.updated,
      libraryOnly: true
    });
  }

  const result = [...records.map((record) => byId.get(record.id) ?? record), ...added];

  /* A page from a later wave does not exist yet: keep the words, drop the link. */
  const online = new Set(result.filter((record) => record.status === "published").map((record) => record.id));
  const hidden = new Set(
    waiting
      .filter((entry) => !online.has(entry.id))
      .map((entry) => `/${entry.type}s/${entry.fields.slug ?? byId.get(entry.id)?.slug}`)
  );
  if (hidden.size === 0) return result;

  return result.map((record) =>
    record.libraryUpdated && record.body
      ? {
          ...record,
          body: record.body.replace(
            /\[([^\]]+)\]\((\/(?:guides|insights)\/[a-z0-9-]+)\/?\)/g,
            (link: string, words: string, path: string) => (hidden.has(path) ? words : link)
          )
        }
      : record
  );
}
