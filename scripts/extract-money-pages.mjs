#!/usr/bin/env node
/**
 * Deterministic extraction of the money pages' public copy.
 *
 *   node scripts/extract-money-pages.mjs            write src/content/money-pages/*.md
 *   node scripts/extract-money-pages.mjs --check    fail if the files on disk differ from a fresh extraction
 *
 * Input: the owner's three final copywriting documents (December 2026). Their paths are
 * read from MONEY_COPY_LARGE, MONEY_COPY_EVENTS and MONEY_COPY_GCC, or default to the
 * owner's Downloads folder. Only the public copy is taken (section 2 of the large-scale
 * document, the four "WEBSITE COPY" pages of the events document, the sections between the
 * PUBLIC COPY markers of the GCC document) with each page's SEO title and description.
 * Internal notes, audits and integration instructions never reach the output.
 *
 * Between the source and the written file, only the owner's localised editorial
 * adjustments of 20 December 2026 are applied (EDITS below). Each one is asserted: if the
 * text it targets is not found exactly once, the script stops. docs/MONEY-PAGES-CONTENT.md
 * lists them. Nothing else is rewritten.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "src", "content", "money-pages");
const downloads = join(homedir(), "Downloads");
const SOURCES = {
  large: process.env.MONEY_COPY_LARGE ?? join(downloads, "IMPACT_MURALS_LARGE_SCALE_MURALS_COPY_FINAL.md"),
  events: process.env.MONEY_COPY_EVENTS ?? join(downloads, "IMPACT_MURALS_EVENT_MONEY_PAGES_COPY_FINAL.md"),
  gcc: process.env.MONEY_COPY_GCC ?? join(downloads, "IMPACT_MURALS_GCC_MONEY_PAGES_COPY_FINAL (1).md")
};

const read = (path) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const unescapeCell = (value) => value.replace(/\\\|/g, "|").trim();

/* ------------------------------------------------------------------ sources */

function tableRows(lines) {
  return lines
    .filter((line) => line.startsWith("|") && !/^\|\s*-/.test(line))
    .map((line) => line.replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map(unescapeCell));
}

function extractLarge(text) {
  const lines = text.split("\n");
  const settingsAt = lines.findIndex((line) => line.startsWith("## 1. SEO settings"));
  const copyAt = lines.findIndex((line) => line.startsWith("## 2. WEBSITE COPY"));
  const endAt = lines.findIndex((line) => line.startsWith("## 3. Integration requirements"));
  if (settingsAt < 0 || copyAt < 0 || endAt < 0) throw new Error("Large-scale document: section markers not found.");
  const settings = Object.fromEntries(tableRows(lines.slice(settingsAt, copyAt)).map(([k, v]) => [k, v]));
  const body = lines.slice(copyAt + 1, endAt);
  return [
    {
      id: "large-scale-murals",
      path: "/what-we-do/public-art/large-scale-murals",
      title: settings["Title"],
      description: settings["Meta description"],
      source: "IMPACT_MURALS_LARGE_SCALE_MURALS_COPY_FINAL.md, section 2",
      body: trimRules(body)
    }
  ];
}

function extractEvents(text) {
  const lines = text.split("\n");
  const routes = {
    "LIVE PAINTING": "live-painting",
    "CREATIVE WORKSHOPS": "creative-workshops",
    "PRODUCT CUSTOMISATION": "product-customisation",
    "BRAND ACTIVATIONS": "brand-activations"
  };
  const settingsEnd = lines.findIndex((line) => line.startsWith("# PAGE 1"));
  const rows = tableRows(lines.slice(0, settingsEnd));
  const titleByPath = new Map();
  const descriptionByName = new Map();
  for (const row of rows) {
    const route = /`(\/what-we-do\/art-for-brands\/[a-z-]+)`/.exec(row[0]);
    if (route) titleByPath.set(route[1], row[1]);
    else if (row.length === 2 && ["Live Painting", "Creative Workshops", "Product Customisation", "Brand Activations"].includes(row[0]))
      descriptionByName.set(row[0].toUpperCase(), row[1]);
  }
  const pages = [];
  const starts = lines.map((line, index) => ({ index, match: /^# PAGE (\d) \u2014 (.+) \(WEBSITE COPY\)$/.exec(line) })).filter((entry) => entry.match);
  const endMarker = lines.findIndex((line) => line.startsWith("# COMMON INTEGRATION NOTES"));
  starts.forEach((entry, at) => {
    const name = entry.match[2];
    const slug = routes[name];
    if (!slug) throw new Error(`Events document: unknown page "${name}".`);
    const path = `/what-we-do/art-for-brands/${slug}`;
    const end = at + 1 < starts.length ? starts[at + 1].index : endMarker;
    const title = titleByPath.get(path);
    const description = descriptionByName.get(name);
    if (!title || !description) throw new Error(`Events document: SEO settings of ${path} not found.`);
    pages.push({
      id: slug,
      path,
      title,
      description,
      source: `IMPACT_MURALS_EVENT_MONEY_PAGES_COPY_FINAL.md, page ${entry.match[1]}`,
      body: trimRules(lines.slice(entry.index + 1, end))
    });
  });
  return pages;
}

function extractGcc(text) {
  const lines = text.split("\n");
  const pages = [
    { marker: "GCC", id: "gcc", path: "/gcc" },
    { marker: "SAUDI MURALS", id: "saudi-arabia-murals", path: "/saudi-arabia/murals" },
    { marker: "SAUDI LIVE ART", id: "saudi-arabia-live-painting", path: "/saudi-arabia/live-painting" },
    { marker: "QATAR", id: "qatar", path: "/qatar" },
    { marker: "KUWAIT", id: "kuwait", path: "/kuwait" }
  ];
  return pages.map((page) => {
    const start = lines.findIndex((line) => line.trim() === `<!-- PUBLIC COPY START: ${page.marker} -->`);
    const end = lines.findIndex((line) => line.trim() === `<!-- PUBLIC COPY END: ${page.marker} -->`);
    if (start < 0 || end < start) throw new Error(`GCC document: public copy markers of ${page.marker} not found.`);
    // The settings block sits above the START marker, below the previous END marker (or the top).
    let from = start;
    while (from > 0 && !lines[from - 1].startsWith("## ")) from--;
    const settings = lines.slice(from, start);
    const field = (label) => {
      const line = settings.find((entry) => entry.startsWith(`**${label}:**`));
      if (!line) throw new Error(`GCC document: "${label}" of ${page.marker} not found.`);
      return line.replace(`**${label}:**`, "").trim();
    };
    return {
      id: page.id,
      path: page.path,
      title: field("SEO title"),
      description: field("Meta description"),
      source: `IMPACT_MURALS_GCC_MONEY_PAGES_COPY_FINAL.md, ${page.marker}`,
      body: trimRules(lines.slice(start + 1, end))
    };
  });
}

function trimRules(lines) {
  const out = [...lines];
  while (out.length && (out[0].trim() === "" || out[0].trim() === "---")) out.shift();
  while (out.length && (out[out.length - 1].trim() === "" || out[out.length - 1].trim() === "---")) out.pop();
  return out.join("\n");
}

/* --------------------------------------------------------------- operations */

function once(haystack, needle, what) {
  const first = haystack.indexOf(needle);
  if (first < 0 || haystack.indexOf(needle, first + 1) >= 0) throw new Error(`EDIT failed (${what}): the text must occur exactly once.\n--- ${needle.slice(0, 120)}`);
  return first;
}

/** Index range of the `## heading` section: from its heading line to the next `## ` line (or the end). */
function sectionRange(md, heading) {
  const marker = `\n## ${heading}\n`;
  const at = once(`\n${md}`, marker, `section "${heading}"`);
  const start = at; // offset inside `\n${md}` minus the leading newline
  const rest = `\n${md}`.slice(at + marker.length);
  const next = rest.search(/\n## /);
  const end = next < 0 ? md.length : start + marker.length - 1 + next;
  return [start, end];
}

const ops = {
  /** Every standalone call to action reads "Discuss a project" (owner, 20 December 2026). */
  ctaLabels(md) {
    return md
      .split("\n")
      .map((line) => line.replace(/^\*\*(?:Discuss|Tell us)[^*]*\*\*/, "**Discuss a project**"))
      .join("\n");
  },
  rename(md, { from, to, level = 2 }) {
    const hashes = "#".repeat(level);
    once(md, `\n${hashes} ${from}\n`, `heading "${from}"`);
    return md.replace(`\n${hashes} ${from}\n`, `\n${hashes} ${to}\n`);
  },
  replaceSection(md, { heading, markdown }) {
    const [start, end] = sectionRange(md, heading);
    return `${md.slice(0, start)}${markdown.trim()}\n${md.slice(end)}`.replace(/\n{3,}/g, "\n\n");
  },
  removeSection(md, { heading }) {
    const [start, end] = sectionRange(md, heading);
    return `${md.slice(0, start)}${md.slice(end)}`.replace(/\n{3,}/g, "\n\n");
  },
  appendToSection(md, { heading, markdown }) {
    const [, end] = sectionRange(md, heading);
    return `${md.slice(0, end).replace(/\s+$/, "")}\n\n${markdown.trim()}\n${md.slice(end)}`.replace(/\n{3,}/g, "\n\n");
  },
  /** Add a sentence at the end of the one paragraph that starts with `startsWith`. */
  appendToParagraph(md, { startsWith, text }) {
    const lines = md.split("\n");
    const hits = lines.map((line, index) => (line.startsWith(startsWith) ? index : -1)).filter((index) => index >= 0);
    if (hits.length !== 1) throw new Error(`EDIT failed (paragraph): "${startsWith.slice(0, 60)}" matches ${hits.length} lines.`);
    lines[hits[0]] = `${lines[hits[0]]} ${text}`;
    return lines.join("\n");
  }
};

/* ------------------------------------------------------------------- edits */

const STEP2 = "Once the proposal is approved, an initial deposit confirms the commission and allows us to begin the detailed design.";
const DISCUSS = "**Discuss a project**";
const EARLY_CAMPAIGN = "We can join the campaign at the concept stage, so the art helps shape the idea rather than decorate it.";

const EDITS = {
  "large-scale-murals": [
    { op: "removeSection", heading: "A hand-painted mural or a large printed graphic?" },
    {
      op: "replaceSection",
      heading: "From creative brief to finished mural",
      markdown: `## How we work

### 01. Scope & quotation

We review photos, drawings or elevations, wall dimensions, height and main viewing points. We also discuss your ideas, schedule, working budget and any designs already developed.

You may be commissioning the artistic concept from the beginning, collaborating with an existing design team or working from approved artwork. Our proposal establishes the creative and production scope for your project, including the information still required to confirm site arrangements.

### 02. Project confirmation

${STEP2}

### 03. Design & approval

We develop the agreed creative direction for approval. Depending on the scope, this can involve alternative approaches to composition, colour studies and visualisations in the context of the building.

Where artwork has already been approved, we assess its translation to the real surface and agree any adaptations with the responsible designers. The artwork, its intended use and any required creative rights are established within the commission.

### 04. Production

We identify what the artists will need for the painting, including suitable wall readiness, approved access, the proposed working sequence, material arrangements and the expected coordination with the site team.

A taller wall may require specialist access equipment. Several separate walls may need to be painted in phases. At an operating property, we may need to schedule painting around loading, deliveries or other activities. These details affect the number of artists and the production schedule.

For projects that require several artists, we organise the artistic production around a shared composition and agreed direction. The team is defined according to the scale, technique, complexity and programme of the commission.

When several artists work on one mural, the creative lead checks the proportions, colours and treatment of detail across the different sections.

We check the finished mural against the approved design, complete any finishing work included in the proposal and discuss care for the painting. If the project is phased, we review and hand over each section as agreed.

${DISCUSS}`
    },
    {
      op: "appendToSection",
      heading: "Frequently asked questions",
      markdown: `### Should we choose a hand-painted mural or a large printed graphic?

A hand-painted mural suits a composition developed for the surface, with artist-led interpretation, brushwork, spray application and finishes selected as part of the artistic result. Printed wall graphics suit reproducing a prepared image, repeatable patterns or standardised visuals on an appropriate material, and an architectural surface finish suits a specification focused on the material quality, texture or architectural treatment. Impact Murals specialises in commissioned mural painting. If the artwork also involves a particular architectural material or finish, we assess it with the relevant project specialists. We do not supply standard wall coverings or signage.`
    }
  ],

  "live-painting": [
    {
      op: "appendToParagraph",
      startsWith: "We develop the artwork, select the artists and organise the live painting at your event.",
      text: "Bringing us in early lets the artwork shape the programme, the venue layout and any reveal, instead of being fitted in afterwards."
    },
    {
      op: "replaceSection",
      heading: "From brief to live production",
      markdown: `## How we work

### 01. Scope & quotation

We start with the brand, occasion, venue, audience, programme and any existing creative direction. We establish what role the artwork should play, whether it should be a central performance, a developing feature or an element leading to a specific reveal.

We also discuss the preferred format, intended final piece and indicative budget. We then propose the live painting format, artwork, number of artists and production requirements, and establish what will be included in the quote.

### 02. Project confirmation

${STEP2}

### 03. Design & approval

The artwork is developed within the agreed direction for approval. Where an agency supplies approved artwork, we agree the adaptations needed for the live painting method.

### 04. Production

Before the event, we align the artwork, materials, access, working area and planned sequence with the responsible organisers. If there is a specific reveal or participation moment, it is coordinated with the running order.

We confirm the agreed responsibilities for the support, setup, protection, venue arrangements and any equipment or preparation needed.

The artists paint within the approved design and agreed schedule, either throughout the event or during a dedicated performance slot. Where guest involvement is included, the artist guides their contributions and maintains the direction of the overall composition.

Before the event we agree whether the painting will be finished on the day or need final touches afterwards, and plan any drying, handling or delivery requirements.

${DISCUSS}`
    }
  ],

  "creative-workshops": [
    {
      op: "appendToParagraph",
      startsWith: "Participants can paint individual pieces, work in small groups",
      text: "Involving us early lets us shape the format, the artwork and the participation around your team's objective."
    },
    { op: "rename", from: "Collaborative work", to: "Selected workshop work" },
    {
      op: "replaceSection",
      heading: "How a corporate art workshop is developed",
      markdown: `## How we work

### 01. Scope & quotation

We discuss the occasion, number of participants, time, venue and what you want the group to make. Any theme, brand identity or company materials can be part of the brief.

We also agree whether the priority is individual pieces, a collective artwork, the process of creating together or a combination of these. We then propose the artwork, participant structure and resources required, including concept development, preparation, artists and materials. Where the event has a defined budget, we can adapt the scale or format without losing the purpose of the creative experience.

### 02. Project confirmation

${STEP2}

### 03. Design & approval

We develop the workshop concept and define the areas or elements participants will work on. We submit the design for approval if required.

Materials, creative activities, the artists' responsibilities and the proposed sequence of participation are planned to suit the session.

### 04. Production

The artists introduce the creative direction, demonstrate the appropriate techniques and guide the group through the activity. Depending on the format, participants work individually, in teams or in rotations around the artwork. The artists coordinate the contributions so the individual pieces or sections work together.

For a shared piece, final artistic refinements may be included in the commission. The work may remain at the venue, be retained by the company or be prepared for another destination according to the agreed format and requirements.

We agree any installation, framing, transport or finishing work in the proposal.

${DISCUSS}`
    }
  ],

  "product-customisation": [
    {
      op: "appendToParagraph",
      startsWith: "We develop painted designs around the product and campaign.",
      text: "Involving us early lets us shape the designs, the product choice and the guest flow together."
    },
    { op: "removeSection", heading: "Hand-painted customisation or printed and engraved personalisation?" },
    {
      op: "replaceSection",
      heading: "How a live customisation project works",
      markdown: `## How we work

### 01. Scope & quotation

We review the product, material, brand brief, recipients and event programme. We also discuss the expected quantity, how guests will participate and the available budget.

The surface and its existing finish are important to the artistic method. We establish the information or product samples needed to assess suitability. We then propose the live or prepared painting format, designs, artist requirements and product arrangements, and identify any samples or quantities still to be confirmed. Where a larger quantity of objects is required, the visual direction and the planned guest interaction are considered together.

### 02. Project confirmation

${STEP2}

### 03. Design & approval

We develop the agreed motifs, colours or artwork for approval. Where required by the product and the proposed painting method, we assess or test a representative item before live production.

The assessment helps us establish suitable painting materials, finish and handling for the actual product.

### 04. Production

The artists are selected according to the creative direction, the assessed production requirements and availability. Where multiple artists are involved, the approved visual system gives them a consistent approach to the work. We coordinate the station, artists, materials, item supply and guest flow with the event team.

During the event, the artists paint the approved elements within the agreed format. Some items may require particular drying, handling or collection arrangements; these are planned according to the actual material and painting method.

If part of the commission is prepared or completed outside the event itself, the relevant scope and handover arrangements are established beforehand.

${DISCUSS}`
    },
    {
      op: "appendToSection",
      heading: "Frequently asked questions",
      markdown: `### Should we choose hand-painted customisation, printing or engraving?

Hand-painted customisation suits an artist-led experience in which expressive painting, illustration, lettering or another painted detail forms part of the finished object. Printing suits reproducing a consistent image, graphic or logo on a compatible product or surface, and engraving or other marking methods suit precise marks, names or repeatable decorative details on suitable materials. We specialise in artistic painting on objects, including the interaction with the artist. If you need identical logos reproduced in large quantities, printing or engraving may be a better fit.`
    }
  ],

  "brand-activations": [
    {
      op: "appendToParagraph",
      startsWith: "We develop the art concept and organise its production,",
      text: "Involving us at the start of the campaign lets the art help shape the concept, rather than being added once the idea is fixed."
    },
    {
      op: "replaceSection",
      heading: "How we develop a brand activation",
      markdown: `## How we work

### 01. Scope & quotation

We discuss the brand, campaign, event, audience and existing creative references, then propose the concept and agree the artistic format and the work included in the proposal.

### 02. Project confirmation

${STEP2}

### 03. Design & approval

Once the commission is confirmed, we develop the agreed designs for approval, using supplied brand assets where appropriate.

### 04. Production

We coordinate the artists, materials, schedule and venue requirements with the event team, then carry out the agreed artistic production and handover.

${DISCUSS}`
    }
  ],

  "saudi-arabia-murals": [{ op: "rename", from: "Mural work", to: "Selected work" }],

  "saudi-arabia-live-painting": [
    {
      op: "appendToParagraph",
      startsWith: "From the visual idea to the finished artwork, we develop and produce live painting",
      text: EARLY_CAMPAIGN
    }
  ],

  qatar: [{ op: "rename", from: "A look at our work", to: "Selected work" }],

  kuwait: [
    {
      op: "appendToParagraph",
      startsWith: "We are Impact Murals, an artist-led creative studio developing the artworks and experiences behind the activation.",
      text: EARLY_CAMPAIGN
    }
  ]
};

/*
  Contextual geographic links (owner brief of 20 December 2026): each service page's regional
  paragraph points to the GCC hub, and where one national page answers the same intent, to it.
  Hub and spokes only: no page links to all the others. The Murals page gets its own sentence in
  src/content/murals.ts (the only change that page receives).
*/
const GCC_LINKS = {
  "large-scale-murals": [
    {
      op: "appendToParagraph",
      startsWith: "We work across the UAE, including Dubai and Abu Dhabi, and take enquiries for large-scale projects",
      text: "Our [GCC overview](/gcc) explains how we plan commissions across several markets, and our page on [commercial murals in Saudi Arabia](/saudi-arabia/murals) covers the Kingdom."
    }
  ],
  "live-painting": [
    {
      op: "appendToParagraph",
      startsWith: "We take enquiries for selected live art projects in Saudi Arabia",
      text: "Our [GCC overview](/gcc) explains how we plan campaigns across several markets, and you can read about [live painting in Saudi Arabia](/saudi-arabia/live-painting)."
    }
  ],
  "creative-workshops": [
    {
      op: "appendToParagraph",
      startsWith: "We take enquiries from teams and agencies organising creative programmes",
      text: "Our [GCC overview](/gcc) explains how we plan work across several markets."
    }
  ],
  "product-customisation": [
    {
      op: "appendToParagraph",
      startsWith: "We also consider activations in Saudi Arabia, Qatar, Kuwait",
      text: "Our [GCC overview](/gcc) explains how we plan regional campaigns."
    }
  ],
  "brand-activations": [
    {
      op: "appendToParagraph",
      startsWith: "We also consider projects in Saudi Arabia, Qatar, Kuwait, Bahrain, Oman and Europe.",
      text: "Our [GCC overview](/gcc) and our page on [live painting and brand activations in Saudi Arabia](/saudi-arabia/live-painting) show how we approach regional campaigns."
    }
  ]
};
for (const [id, edits] of Object.entries(GCC_LINKS)) EDITS[id].push(...edits);

/*
  The regional pages keep their validated four steps. Their second step already names the deposit; one short
  sentence says what it releases, as on the five service pages (owner brief, 20 December 2026: "the deposit
  before the detailed design", no percentage).
*/
const DEPOSIT_RELEASES = "The deposit allows us to begin the detailed design.";
const REGIONAL_STEP2 = {
  gcc: "Once the scope and arrangements are agreed, the project is confirmed with a deposit.",
  kuwait: "The commission is confirmed with a deposit once the scope and arrangements have been agreed.",
  qatar: "Once that scope and the relevant production arrangements are agreed, the project is confirmed with a deposit.",
  "saudi-arabia-live-painting": "Once the proposal and production requirements are agreed, the project is confirmed with a deposit.",
  "saudi-arabia-murals": "The project is confirmed with a deposit once the scope, schedule and relevant site arrangements are agreed."
};
for (const [id, startsWith] of Object.entries(REGIONAL_STEP2)) {
  (EDITS[id] ??= []).push({ op: "appendToParagraph", startsWith, text: DEPOSIT_RELEASES });
}

/* ------------------------------------------------------------------- build */

function build(page) {
  let md = `${page.body}\n`;
  for (const edit of EDITS[page.id] ?? []) md = ops[edit.op](md, edit);
  md = ops.ctaLabels(md).replace(/\n{3,}/g, "\n\n");
  if (/\u2014/.test(md)) throw new Error(`${page.id}: an em dash is left in the public copy (project rule: none).`);
  if (!md.startsWith("# ")) throw new Error(`${page.id}: the public copy must start with the H1.`);
  const header = [
    "---",
    `id: ${page.id}`,
    `path: ${page.path}`,
    `title: ${page.title}`,
    `description: ${page.description}`,
    `source: ${page.source}`,
    "---",
    ""
  ].join("\n");
  return `${header}${md.trimEnd()}\n`;
}

const pages = [
  ...extractLarge(read(SOURCES.large)),
  ...extractEvents(read(SOURCES.events)),
  ...extractGcc(read(SOURCES.gcc))
];
if (pages.length !== 10) throw new Error(`Expected 10 pages, extracted ${pages.length}.`);

/* `--diff`: print, per page, every line the documented edits changed or added against the source copy (a fidelity report; writes nothing). */
if (process.argv.includes("--diff")) {
  for (const page of pages) {
    const source = new Set(page.body.split("\n").map((line) => line.trim()).filter(Boolean));
    const built = build(page).split("\n").slice(7).map((line) => line.trim()).filter(Boolean);
    const final = new Set(built);
    const added = built.filter((line) => !source.has(line));
    const removed = [...source].filter((line) => !final.has(line));
    console.log(`\n## ${page.id}: ${removed.length} source lines changed or removed, ${added.length} lines added or changed`);
    for (const line of removed) console.log(`  - ${line}`);
    for (const line of added) console.log(`  + ${line}`);
  }
  process.exit(0);
}

const check = process.argv.includes("--check");
mkdirSync(outDir, { recursive: true });
let drift = 0;
for (const page of pages) {
  const file = join(outDir, `${page.id}.md`);
  const next = build(page);
  if (check) {
    if (!existsSync(file) || read(file) !== next) {
      drift++;
      console.error(`DRIFT ${page.id}`);
    }
  } else {
    writeFileSync(file, next, "utf8");
    console.log(`wrote ${page.id}.md (${next.split(/\s+/).length} words)`);
  }
}
if (check && drift) process.exit(1);
