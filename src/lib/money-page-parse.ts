/**
 * Parser of a money page's public copy (src/content/money-pages/<id>.md).
 *
 * The files are written by scripts/extract-money-pages.mjs from the owner's final
 * copywriting documents: a small header (`key: value` between two `---` lines), the H1,
 * then `## ` sections whose `### ` entries are the items. Only the Markdown the copy uses
 * is understood: paragraphs, bullet and numbered lists (an item may open with a bold
 * label), tables, bold-only lines (a call to action, or a caption) and `[label](href)`
 * links, which stay inside the paragraph text for the page to draw as real anchors.
 *
 * Pure functions, no build-tool feature, so the tests load this file directly.
 */

export interface ListItem {
  /** The bold label an item opens with (`- **Creative scope:** concept ...`). */
  label?: string;
  text: string;
}

export type Block =
  | { t: "p"; text: string; strong?: boolean }
  | { t: "ul" | "ol"; items: ListItem[] }
  | { t: "table"; head: string[]; rows: string[][] }
  | { t: "cta"; primary: string; secondary?: string; contact?: boolean };

export interface Item {
  title: string;
  blocks: Block[];
}

export interface Section {
  title: string;
  id: string;
  /** What stands between the H2 and its first H3. */
  blocks: Block[];
  items: Item[];
}

export interface MoneyPageContent {
  id: string;
  path: string;
  title: string;
  description: string;
  source: string;
  h1: string;
  /** What stands between the H1 and the first H2, the call to action taken out. */
  intro: Block[];
  cta?: { primary: string; secondary?: string };
  sections: Section[];
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['\u2019]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const BOLD_ONLY = /^\*\*([^*]+)\*\*(?:\s+\u00b7\s+\*\*[^*]+\*\*)*$/;

function parseCells(line: string): string[] {
  return line.replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map((cell) => cell.replace(/\\\|/g, "|").trim());
}

function parseListItem(raw: string): ListItem {
  const labelled = /^\*\*([^*]+?)[.:]?\*\*[:.]?\s*(.*)$/.exec(raw);
  if (labelled) return { label: labelled[1].replace(/[.:]$/, ""), text: labelled[2] };
  return { text: raw };
}

/** Blocks of a run of lines (no headings in it). */
export function parseBlocks(lines: string[]): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (!paragraph.length) return;
    const text = paragraph.join(" ").trim();
    paragraph = [];
    if (!text) return;
    if (BOLD_ONLY.test(text)) {
      const labels = [...text.matchAll(/\*\*([^*]+)\*\*/g)].map((match) => match[1]);
      if (/^(Discuss|Tell us)/.test(labels[0])) {
        const rest = labels.slice(1);
        const contact = rest.some((label) => /^(Email|WhatsApp)$/.test(label));
        blocks.push({ t: "cta", primary: labels[0], secondary: contact ? undefined : rest[0], contact });
        return;
      }
      blocks.push({ t: "p", text: labels.join(" "), strong: true });
      return;
    }
    blocks.push({ t: "p", text });
  };

  for (let at = 0; at < lines.length; at++) {
    const line = lines[at].trimEnd();
    const trimmed = line.trim();
    if (!trimmed) {
      flush();
      continue;
    }
    if (trimmed.startsWith("|")) {
      flush();
      const rows: string[][] = [];
      while (at < lines.length && lines[at].trim().startsWith("|")) {
        rows.push(parseCells(lines[at].trim()));
        at++;
      }
      at--;
      const [head, , ...body] = rows;
      blocks.push({ t: "table", head, rows: body });
      continue;
    }
    const bullet = /^[-*]\s+(.*)$/.exec(trimmed);
    const numbered = /^\d+\.\s+(.*)$/.exec(trimmed);
    if (bullet || numbered) {
      flush();
      const kind = bullet ? "ul" : "ol";
      const items: ListItem[] = [];
      while (at < lines.length) {
        const entry = lines[at].trim();
        const match = kind === "ul" ? /^[-*]\s+(.*)$/.exec(entry) : /^\d+\.\s+(.*)$/.exec(entry);
        if (!match) break;
        items.push(parseListItem(match[1]));
        at++;
      }
      at--;
      blocks.push({ t: kind, items });
      continue;
    }
    paragraph.push(trimmed);
  }
  flush();
  return blocks;
}

export function parseMoneyPage(raw: string): MoneyPageContent {
  const text = raw.replace(/\r\n/g, "\n");
  const header = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (!header) throw new Error("Money page: the header between two --- lines is missing.");
  const meta: Record<string, string> = {};
  for (const line of header[1].split("\n")) {
    const at = line.indexOf(":");
    if (at > 0) meta[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  for (const key of ["id", "path", "title", "description"]) {
    if (!meta[key]) throw new Error(`Money page: "${key}" is missing from the header.`);
  }

  const body = text.slice(header[0].length).split("\n");
  let h1 = "";
  const intro: string[] = [];
  const sections: Array<{ title: string; lines: string[]; items: Array<{ title: string; lines: string[] }> }> = [];

  for (const line of body) {
    const heading = /^(#{1,4})\s+(.+?)\s*$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      const title = heading[2];
      if (level === 1) {
        h1 = title;
        continue;
      }
      if (level === 2) {
        sections.push({ title, lines: [], items: [] });
        continue;
      }
      const current = sections[sections.length - 1];
      if (!current) throw new Error(`Money page ${meta.id}: "${title}" has no section above it.`);
      current.items.push({ title, lines: [] });
      continue;
    }
    const current = sections[sections.length - 1];
    if (!current) intro.push(line);
    else if (current.items.length) current.items[current.items.length - 1].lines.push(line);
    else current.lines.push(line);
  }
  if (!h1) throw new Error(`Money page ${meta.id}: no H1.`);

  const introBlocks = parseBlocks(intro);
  const ctaBlock = introBlocks.find((block): block is Extract<Block, { t: "cta" }> => block.t === "cta");

  return {
    id: meta.id,
    path: meta.path,
    title: meta.title,
    description: meta.description,
    source: meta.source ?? "",
    h1,
    intro: introBlocks.filter((block) => block.t !== "cta"),
    cta: ctaBlock ? { primary: ctaBlock.primary, secondary: ctaBlock.secondary } : undefined,
    sections: sections.map((section) => ({
      title: section.title,
      id: slugify(section.title),
      blocks: parseBlocks(section.lines),
      items: section.items.map((item) => ({ title: item.title, blocks: parseBlocks(item.lines) }))
    }))
  };
}

/** Text of a block run without the Markdown marks: used to count words and to test the copy. */
export function blockText(blocks: Block[]): string {
  return blocks
    .map((block) => {
      if (block.t === "p") return block.text;
      if (block.t === "cta") return [block.primary, block.secondary].filter(Boolean).join(" ");
      if (block.t === "table") return [...block.head, ...block.rows.flat()].join(" ");
      return block.items.map((item) => [item.label, item.text].filter(Boolean).join(" ")).join(" ");
    })
    .join(" ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
}
