# Money page base: the shared visual layer for the SEO master pages

First used by `/what-we-do/art-for-places/murals`. Extracted on 19 December 2026 from what Murals had been reusing of the Art for Brands page, so the next master pages build on a neutral base and Murals no longer depends on Art for Brands in any way. Art for Brands was not changed (its files are untouched; its built HTML is identical before and after).

## What is in the base

| Piece | File | Replaces, for Murals |
| --- | --- | --- |
| Styles | `src/styles/money-page.css` | the `afb-*` rules Murals used from Art for Brands' stylesheet (type scale tokens `--mp-*`, cut letters, hero letters, offer/project rows, ledger of steps, contact, slanted seams, the `--cut` / `--tick` / `--p` properties, the wipe) |
| Motion | `src/lib/money-page-motion.ts`, `initMoneyPageMotion(document)` | `initAfbMotion` (reveals, pictures settling, wipe on `[data-mp-cut]`, opening parallax, step fill on `[data-mp-step]`) |
| Drawn arrow | `src/components/money-page/Arrow.astro` (`.mp-arrow`) | Art for Brands' arrow |
| Media frame | `src/components/money-page/MoneyMedia.astro` | the Art for Brands frame and Murals' own fork of it |
| Media lookup | `src/lib/money-page-media.ts`, `resolveMoneyMedia(page, notes, slot, source)` | the Art for Brands lookup and Murals' copy of its rules |

| Buttons (added with the Murals redesign, 19 Dec 2026) | `.mp-btn` (+ `--ink` for light surfaces, `--lg` for the closing one, `.mp-btn-arrow`), `.mp-link` (underlined inline link) in `src/styles/money-page.css` | the page's own `murals-cta` / `murals-link` rules |
| Rows that open | `.mp-disclosures` / `.mp-disclosure` (+ `--compact`, `.mp-disclosure-icon`) | the page's own disclosure rules. Native `<details>`: all text stays in the HTML, `name="..."` on a group keeps one open at a time, the signal tick is drawn on the open row, the plus folds into a minus. Used for the sectors and the questions. |

Naming: classes `mp-*`, data attributes `data-mp-*`, custom properties `--mp-*`, root class `mp-page`. Only the rules, classes and keyframes that Murals actually renders were carried over (extracted mechanically from the old stylesheet, then renamed), so the file holds no Art for Brands-only layout (no logo strip, no BMW or Finance House rows).

## How a new master page uses it

1. Page root: `<div class="auto-page mp-page <page>-page">`, with `import "@/styles/automotive.css"; import "@/styles/money-page.css"; import "@/styles/<page>.css";` in that order.
2. Page content in `src/content/<page>.ts`; media slots as `{ still, clip?, file?, posterFile? }`, resolved with `resolveMoneyMedia` (a few lines, see `src/lib/murals-media.ts`).
3. Page components in `src/components/<page>/`, using `mp-h2`, `mp-letter`, `data-mp-cut`, `data-mp-step`, `Arrow` and `MoneyMedia`.
4. Scripts: `initAutomotiveVideo` and `initMoneyPageMotion`.
5. Anything the base lacks goes in the page's own stylesheet, not in the base, unless a second page needs it too.
6. The page's own scale: override `--mp-h2`, `--mp-h3`, `--mp-step`, `--mp-lead`, `--mp-body` on `.<page>-page` (Murals uses a lower scale than the outreach pages: a title is a sentence, not a slogan). Heading margins set on a page class must be written `.<page>-page .<class>` because `.mp-page .mp-h2` (0,2,0) resets them.
7. Composition rules proven on Murals (reuse them for the next money pages): opening = headline, one sentence, one button, one picture; proof directly after it; each long argument is cut into levels (a first read, a muted second paragraph, rows that open for the detail); a call to action every two or three sections, all of them the same brief link (`<BriefCta service="...">`); the contact section closes with the brief first, then email and WhatsApp.

## Guard rails

- `tests/art-for-brands.test.mjs` is unchanged and passes: no file outside Art for Brands refers to its files or classes.
- Existing media may be read by name from `src/assets/{art-for-brands,events,automotive,murals}` and `public/videos/...`; they are never copied (`src/assets/murals/` holds only stills derived for Murals, see `docs/MURALS-MEDIA.md`).
- Known limit: the base still leans on `automotive.css` (tokens, frames, video controls, ledger, contact rows), as Art for Brands does. That shared dependency was not touched.

## The ten money pages (20 December 2026)

Ten pages share one configurable template built on this base: `src/pages/[...money].astro` renders `src/components/money-page/MoneyPage.astro` for each entry of `src/content/money-pages.ts`; the words come from `src/content/money-pages/*.md` (see `docs/MONEY-PAGES-CONTENT.md`, media in `docs/MONEY-PAGES-MEDIA.md`, links in `docs/seo-geo/money-pages-links-after.md`). The five capability pages (large-scale murals, live painting, creative workshops, product customisation, brand activations) keep their addresses; `/gcc`, `/saudi-arabia/murals`, `/saudi-arabia/live-painting`, `/qatar` and `/kuwait` are new.

- The shared parts of the Murals page (`Hero`, `Cta`, `Brands`, `Process`, `Faq`, `Related`, `ContactCta`) take optional props (data, service, track, variant); without them they render exactly what Murals rendered, byte for byte (compared with the previous build). The Murals page itself is otherwise unchanged.
- New parts in `src/components/money-page/`: `Statement`, `SectionHead`, `Rows`, `Columns`, `Cards`, `Prose`, `Work`, `PricingSection`, `Links`, `Blocks`, `Rich`. `planSections` (`src/lib/money-page-plan.ts`) picks each section's kind from the copy and alternates ink, soft and paper surfaces; a page's configuration overrides a choice.
- Three openings: film in a portrait frame (`portrait`), the film across the whole stage, as on Murals (`stage`), and a typographic opening with no picture (`type`). On a phone the headline is sized from its last line (portrait, stage) or its longest line (type) so the animated mark never covers a word.
- Additions to the shared stylesheet live in `src/styles/money-pages.css`, not in `money-page.css` or `murals.css`.
- Adding an eleventh page: a copy file, an entry in `money-pages.ts`, a route entry if the address is new (`src/lib/routes.ts`) and the sources in `scripts/extract-money-pages.mjs`. `tests/money-pages.test.mjs` then checks the page's links, canonical and cut words.

