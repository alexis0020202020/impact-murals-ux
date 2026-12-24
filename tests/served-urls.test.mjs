// The host answers 200 only on the trailing-slash form of a page and 301 on the
// other one. Canonicals, sitemaps, structured data and internal links must all
// name the 200 form.
import assert from "node:assert/strict";
import test from "node:test";
import { slashLinks } from "../src/integrations/link-forms.mjs";
import { pageUrl, pageUrlPath } from "../src/lib/urls.ts";

test("pageUrlPath names pages with a trailing slash and leaves files alone", () => {
  assert.equal(pageUrlPath("/gcc"), "/gcc/");
  assert.equal(pageUrlPath("/gcc/"), "/gcc/");
  assert.equal(pageUrlPath("/"), "/");
  assert.equal(pageUrlPath(""), "/");
  assert.equal(pageUrlPath("/discuss-a-project?service=murals"), "/discuss-a-project/?service=murals");
  assert.equal(pageUrlPath("/studio#team"), "/studio/#team");
  assert.equal(pageUrlPath("/sitemap.xml"), "/sitemap.xml");
  assert.equal(pageUrl("qatar", "https://www.impactmurals.ae/"), "https://www.impactmurals.ae/qatar/");
});

test("built links to a generated page take the served form, nothing else changes", () => {
  const pages = new Set(["/gcc", "/discuss-a-project"]);
  const rewrite = (html) => slashLinks(html, (path) => pages.has(path), "https://www.impactmurals.ae");

  assert.equal(rewrite('<a class="x" href="/gcc">GCC</a>'), '<a class="x" href="/gcc/">GCC</a>');
  assert.equal(rewrite("<a href='/discuss-a-project?offer=public-art'>"), "<a href='/discuss-a-project/?offer=public-art'>");
  assert.equal(rewrite('<a href="https://www.impactmurals.ae/gcc#kuwait">'), '<a href="https://www.impactmurals.ae/gcc/#kuwait">');
  for (const untouched of [
    '<a href="/unknown">',
    '<a href="/gcc/">',
    '<a href="//example.com/gcc">',
    '<a href="https://example.com/gcc">',
    '<a data-href="/gcc">',
    '<link rel="preload" href="/gcc">',
    '<script>const a = \'<a href="/gcc">\';</script>',
    '<!-- <a href="/gcc"> -->',
  ]) assert.equal(rewrite(untouched), untouched);
});
