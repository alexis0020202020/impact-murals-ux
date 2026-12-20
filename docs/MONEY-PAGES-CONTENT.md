# Money pages: where the words come from

Ten SEO pages run on one template. Five replace the generic capability page at the same address, five are new.

| Page | Address | Copy file |
| --- | --- | --- |
| Large-Scale Murals | `/what-we-do/public-art/large-scale-murals` | `src/content/money-pages/large-scale-murals.md` |
| Live Painting | `/what-we-do/art-for-brands/live-painting` | `live-painting.md` |
| Creative Workshops | `/what-we-do/art-for-brands/creative-workshops` | `creative-workshops.md` |
| Product Customisation | `/what-we-do/art-for-brands/product-customisation` | `product-customisation.md` |
| Brand Activations | `/what-we-do/art-for-brands/brand-activations` | `brand-activations.md` |
| GCC | `/gcc` | `gcc.md` |
| Saudi Arabia: Murals | `/saudi-arabia/murals` | `saudi-arabia-murals.md` |
| Saudi Arabia: Live Painting | `/saudi-arabia/live-painting` | `saudi-arabia-live-painting.md` |
| Qatar | `/qatar` | `qatar.md` |
| Kuwait | `/kuwait` | `kuwait.md` |

The Murals page (`/what-we-do/art-for-places/murals`) keeps its own components and content (`src/content/murals.ts`). It is the visual reference and was not changed, except for one sentence with two links to the GCC pages in its regional paragraph.

## Provenance

The public copy is the owner's three final documents (December 2026), the single source of truth:

- `IMPACT_MURALS_LARGE_SCALE_MURALS_COPY_FINAL.md`, section 2 (public copy);
- `IMPACT_MURALS_EVENT_MONEY_PAGES_COPY_FINAL.md`, the four "WEBSITE COPY" pages;
- `IMPACT_MURALS_GCC_MONEY_PAGES_COPY_FINAL (1).md`, the sections between `PUBLIC COPY START` and `PUBLIC COPY END`.

`scripts/extract-money-pages.mjs` reads them (paths from `MONEY_COPY_LARGE`, `MONEY_COPY_EVENTS`, `MONEY_COPY_GCC`, or the Downloads folder) and writes the ten `.md` files with the SEO title and description of each page as front matter. Internal notes, audits and integration instructions never reach the output. Nothing is retyped by hand.

```
node scripts/extract-money-pages.mjs          # rewrite the ten files
node scripts/extract-money-pages.mjs --check  # exit 1 if a file differs from what the sources give
node scripts/extract-money-pages.mjs --diff   # every line the edits below changed against the source
```

The generated files are committed so the build never depends on the owner's Downloads folder. Change a sentence in the sources or in `EDITS`, run the script, commit the result. Do not edit the `.md` files by hand (`--check` would flag them).

## The only changes made to the source copy

Owner brief of 20 December 2026 ("localised adjustments, no new general editorial revision"). Each edit is asserted in the script: if the text it targets is not found exactly once, the script stops.

1. **One process on ten pages.** Every page has "How we work" in four steps: 01 Scope & quotation, 02 Project confirmation, 03 Design & approval, 04 Production. On the five service pages the five-step process of the source was merged into these four (every sentence kept, see below). Step 2 names the deposit before the detailed design and gives no figure: "Once the proposal is approved, an initial deposit confirms the commission and allows us to begin the detailed design." The five regional pages already had the four steps and the deposit; one sentence was added to their step 2 ("The deposit allows us to begin the detailed design.").
2. **Comparison tables removed, answered in the FAQ.** "A hand-painted mural or a large printed graphic?" (Large-Scale) and "Hand-painted customisation or printed and engraved personalisation?" (Product) are gone. Each is now a question ("Should we choose a hand-painted mural or a large printed graphic?", "Should we choose hand-painted customisation, printing or engraving?") whose short answer keeps the content of the three rows and the closing sentence of the table.
3. **One primary call to action.** Every standalone call to action reads "Discuss a project" (the source had "Discuss a large-scale mural", "Discuss your event" and so on). Email and WhatsApp stay as the two alternatives.
4. **Art direction and early involvement.** One sentence each, added at the end of the introductory paragraph, on Live Painting ("Bringing us in early lets the artwork shape the programme, the venue layout and any reveal, instead of being fitted in afterwards."), Creative Workshops ("Involving us early lets us shape the format, the artwork and the participation around your team's objective."), Product Customisation ("Involving us early lets us shape the designs, the product choice and the guest flow together."), Brand Activations ("Involving us at the start of the campaign lets the art help shape the concept, rather than being added once the idea is fixed."), Saudi Arabia Live Painting and Kuwait ("We can join the campaign at the concept stage, so the art helps shape the idea rather than decorate it."). No claim, figure or reference was added.
5. **Three generic section titles simplified.** "Collaborative work" became "Selected workshop work" (Workshops), "Mural work" became "Selected work" (Saudi Arabia Murals) and "A look at our work" became "Selected work" (Qatar). The H1 of every page, the SEO titles and the descriptions are the sources' own.
6. **Contextual geographic links** (owner brief of the first message): each service page's regional paragraph ends with a link to `/gcc`, and where one national page answers the same intent, to it (Large-Scale → `/saudi-arabia/murals`; Live Painting and Brand Activations → `/saudi-arabia/live-painting`). The Murals page gets the same sentence in `src/content/murals.ts`.
7. One sentence the merge of the product process would have dropped was kept ("Where a larger quantity of objects is required, the visual direction and the planned guest interaction are considered together.").

A sentence-level comparison of the sources and the pages finds nine source sentences that are not word for word on a page: two are the introductions of the two removed tables, four begin with "Once the commission is confirmed, we develop..." (now "We develop...", because step 2 says it) and three begin "We propose..." (now "We then propose..." after the merge). Nothing else differs.

No page contains an em dash or an en dash (the script refuses to write one, `tests/money-pages.test.mjs` checks the files).

## What the template reads

`src/lib/money-page-parse.ts` turns a copy file into blocks (paragraph, caption line, list, table, call to action), sections and items. `src/lib/money-page-plan.ts` plans the sequence of sections (tone, seams, which sections merge) from the page's configuration in `src/content/money-pages.ts`. Nothing is rewritten on the way: the words on the page are the words of the file.

Configuration per page (`src/content/money-pages.ts`): address, capability record it replaces, brief service preselected by the buttons, hero (film, variant, cut word), strip of marks (caption), media map, per-section settings (`kind`, band picture, cut word), the word cut like the mark in the closing headline (`contactCut`), the legacy anchors (below) and the Service structured data (name, type, areas served). A test checks that every cut word is a word of its headline, because `CutText` ignores a word it cannot find.

## Anchors kept

The generic page had a table of contents whose targets were the ids `designed-to-read-at-the-right-distance`, `possible-workshop-formats` and so on. Those ids stay on the section that now answers the same question (`legacyAnchors`, one `span.mpx-anchor` of height 0 before the section), so a link from another site to `page#anchor` still lands in the right place.
