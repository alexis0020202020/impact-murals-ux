import { parseMoneyPage, blockText, type MoneyPageContent, type Section } from "@/lib/money-page-parse";
import type { MoneyPageConfig, SectionKind, SectionSetting } from "@/content/money-pages";

/**
 * From a money page's copy and its configuration to the ordered list of sections the
 * template draws: which presentation each one takes and on which surface it stands.
 *
 * The copy decides its own shape; nothing here rewrites or reorders it:
 *   - "Frequently asked questions", "How we work", the last section (the contact) and the
 *     pricing and "related guides" sections are recognised by their titles;
 *   - a section of `###` entries opens as rows (the detail under each title opens on
 *     demand) when the entries are long, and stays open as columns when they are short;
 *     two neighbouring sections are never drawn the same way;
 *   - a section of paragraphs only is prose, the title at the left and the words at the right.
 * A page can override any of it in its configuration (src/content/money-pages.ts).
 */

const files = import.meta.glob<string>("/src/content/money-pages/*.md", { query: "?raw", import: "default", eager: true });

const contents = new Map<string, MoneyPageContent>();
for (const [path, raw] of Object.entries(files)) {
  const content = parseMoneyPage(raw);
  if (path.split("/").pop() !== `${content.id}.md`) throw new Error(`[money-pages] ${path}: the file name must be the page id "${content.id}".`);
  contents.set(content.id, content);
}

export function moneyPageContent(id: string): MoneyPageContent {
  const content = contents.get(id);
  if (!content) throw new Error(`[money-pages] No copy for "${id}" in src/content/money-pages/.`);
  return content;
}

/** The headline in two or three lines of similar length (the opening sets it large, line by line). */
export function splitTitle(title: string): string[] {
  const words = title.split(/\s+/);
  const lineCount = title.length <= 20 ? 1 : title.length <= 34 ? 2 : 3;
  if (lineCount === 1 || words.length < lineCount) return [title];
  let best: string[] = [title];
  let bestScore = Infinity;
  const consider = (cuts: number[]) => {
    const lines: string[] = [];
    let from = 0;
    for (const cut of [...cuts, words.length]) {
      lines.push(words.slice(from, cut).join(" "));
      from = cut;
    }
    const longest = Math.max(...lines.map((line) => line.length));
    const spread = lines.reduce((sum, line) => sum + (line.length - title.length / lines.length) ** 2, 0);
    const score = longest * 1000 + spread;
    if (score < bestScore) {
      best = lines;
      bestScore = score;
    }
  };
  if (lineCount === 2) for (let a = 1; a < words.length; a++) consider([a]);
  else for (let a = 1; a < words.length - 1; a++) for (let b = a + 1; b < words.length; b++) consider([a, b]);
  return best;
}

export type Tone = "ink" | "paper" | "soft";

export interface PlannedSection {
  kind: SectionKind;
  tone: Tone;
  /** The surface above, when it differs (draws the slanted seam). */
  from?: Tone;
  section: Section;
  setting: SectionSetting;
  /** The first section when it is plain prose: it stands inside the introduction, as the Murals page's mural design does. */
  merged?: boolean;
}

const TONES: Record<SectionKind, Tone[]> = {
  prose: ["paper", "soft", "ink"],
  rows: ["soft", "paper"],
  columns: ["paper", "ink"],
  cards: ["soft", "paper"],
  work: ["ink", "paper"],
  process: ["ink"],
  pricing: ["soft", "paper"],
  links: ["paper", "soft"],
  faq: ["paper", "soft"],
  contact: ["ink"]
};

const hasTable = (section: Section) => [...section.blocks, ...section.items.flatMap((item) => item.blocks)].some((block) => block.t === "table");

function guessKind(section: Section, last: boolean, previous?: SectionKind): SectionKind {
  const title = section.title;
  if (/^frequently asked questions$/i.test(title)) return "faq";
  if (/^how we work$/i.test(title)) return "process";
  if (last) return "contact";
  if (/^related guides/i.test(title)) return "links";
  if (/pricing|cost\b|budget/i.test(title)) return "pricing";
  if (/selected .*work|^live painting in action$/i.test(title)) return "work";
  if (!section.items.length) return "prose";
  if (hasTable(section)) return "columns";
  const words = section.items.reduce((sum, item) => sum + blockText(item.blocks).split(/\s+/).length, 0);
  const paragraphs = section.items.reduce((sum, item) => sum + item.blocks.filter((block) => block.t === "p").length, 0) / section.items.length;
  const long = section.items.length >= 3 && (paragraphs >= 2.5 || words / section.items.length > 85);
  const wanted: SectionKind = long ? "rows" : "columns";
  // Two neighbours are not drawn the same way when the shape allows another.
  if (previous === wanted && section.items.length >= 2) return wanted === "rows" ? "columns" : "rows";
  return wanted;
}

export interface PlanOptions {
  /** A block of related guides (on the quiet surface) comes right before the contact: the section before it then avoids the quiet surface. */
  relatedBeforeContact?: boolean;
}

export function planSections(content: MoneyPageContent, config: MoneyPageConfig, options: PlanOptions = {}): PlannedSection[] {
  const planned: Array<Omit<PlannedSection, "tone" | "from">> = [];
  /* A section the page's configuration draws earlier than the copy has it (the words are not touched, only where the block stands). */
  const ordered = [...content.sections];
  for (const [title, before] of Object.entries(config.moveBefore ?? {})) {
    const from = ordered.findIndex((entry) => entry.title === title);
    const to = ordered.findIndex((entry) => entry.title === before);
    if (from < 0 || to < 0 || from === ordered.length - 1) throw new Error(`[money-pages/${config.id}] moveBefore "${title}" -> "${before}": both must be sections of the copy, and the closing section stays last.`);
    const [moved] = ordered.splice(from, 1);
    ordered.splice(ordered.findIndex((entry) => entry.title === before), 0, moved);
  }
  ordered.forEach((section, index) => {
    const empty = !section.blocks.length && !section.items.length;
    if (empty) return; // a heading with nothing under it (the film of a page sits in its opening)
    const setting = config.sections?.[section.title] ?? {};
    const previous = planned[planned.length - 1]?.kind;
    const kind = setting.kind ?? guessKind(section, index === ordered.length - 1, previous);
    planned.push({ kind, section, setting });
  });

  const result: PlannedSection[] = [];
  let before: Tone = "paper"; // the statement under the opening stands on paper
  planned.forEach((entry, at) => {
    if (at === 0 && entry.kind === "prose") {
      result.push({ ...entry, tone: "paper", merged: true });
      return;
    }
    const beforeContact = options.relatedBeforeContact && planned[at + 1]?.kind === "contact";
    const kept = TONES[entry.kind].filter((candidate) => !(beforeContact && candidate === "soft"));
    const allowed = kept.length ? kept : TONES[entry.kind];
    const nextOnly = at + 1 < planned.length && TONES[planned[at + 1].kind].length === 1 ? TONES[planned[at + 1].kind][0] : undefined;
    const tone =
      allowed.find((candidate) => candidate !== before && candidate !== nextOnly) ??
      allowed.find((candidate) => candidate !== before) ??
      allowed[0];
    result.push({ ...entry, tone, from: tone === before ? undefined : before });
    before = tone;
  });
  return result;
}

/** The surface class of a section: ink is the site's dark surface, soft a quiet grey, paper the default. */
export const toneClass = (tone: Tone): string => (tone === "ink" ? "surface-dark" : tone === "soft" ? "mp-soft" : "mp-paper");
