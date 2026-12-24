# SEO watch

Three small tools. Nothing here writes to the site, to Google or to any account.
Search Console exports and reports stay on this machine: never commit them.

| Question | Command |
|---|---|
| Is the site healthy (sales pages, sitemaps, canonical, noindex, structured data)? | `npm run seo:check` (add `-- --all` to read every URL) |
| What moved in search (pages, markets, queries within reach, pages searched but gone)? | `npm run seo:report -- <export folder> --before <older export> --dist dist` |
| Did pages get slower or break on a phone? | `npm run seo:lab -- <url> <out> <chrome profile folder>` then `npm run seo:compare -- <reference.csv> <new.csv>` |

Every build also refuses to publish (`scripts/validate-content.mjs`) if a sales
page is missing or noindex, structured data does not parse, template-filled text
comes back, or a link or sitemap entry points nowhere.

## Routine

- **Right after a deploy:** `npm run seo:check -- https://www.impactmurals.ae --against <last saved file>`,
  then `--save <file>` for next time. Keep visits rare: each one costs hosting credit.
- **A week later:** Search Console, Pages report: errors, and the indexing of each sales page.
- **Every two weeks (from early January):** Performance, last 28 days, Export, CSV; unzip;
  `seo:report` against the previous export. Look first at sales pages, then markets,
  then queries in position 4 to 20.
- **At four and eight weeks:** repeat the same Google searches and AI questions as the
  baseline (kept with the local SEO notes), from the same place, once each.

## Reading the numbers

- A few days of data prove nothing: compare periods of equal length, 28 days or more.
- Average position is not a fixed rank.
- The web export does not say which page answered which query. To check two pages
  competing for one query, filter a query in Search Console and open its "Pages" tab,
  or drop a `query,page` CSV from the API into the export folder.
- Lab speed is a simulation. Real visitor figures appear in Search Console
  (Core Web Vitals) only with enough traffic.
