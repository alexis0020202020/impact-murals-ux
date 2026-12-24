import { readdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

/**
 * Internal links name the address the host answers 200: with a trailing slash.
 *
 * Links are written without it in components, content files and editorial
 * records, and the host answers each of those with a 301. Rather than relying on
 * every author to remember, the built HTML is normalised once, here.
 *
 * Only an `<a href>` or `<area href>` that points at a page this build actually
 * generated (`<path>/index.html` exists) is rewritten. Assets, files, unknown
 * paths, external addresses, scripts and structured data are never touched.
 */

const TAG = /<(?:a|area)\b(?:[^>"']|"[^"]*"|'[^']*')*>/g;
const SKIP = /(<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<!--[\s\S]*?-->)/g;

export function slashLinks(html, hasPage, origin) {
  const fix = (href) => {
    let prefix = "";
    let rest = href;
    if (origin && rest.startsWith(`${origin}/`)) {
      prefix = origin;
      rest = rest.slice(origin.length);
    }
    if (!rest.startsWith("/") || rest.startsWith("//")) return href;
    const [, pathname, suffix = ""] = rest.match(/^([^?#]*)([?#][\s\S]*)?$/);
    if (pathname.endsWith("/") || !hasPage(pathname)) return href;
    return `${prefix}${pathname}/${suffix}`;
  };
  return html
    .split(SKIP)
    .map((part, i) =>
      i % 2 ? part : part.replace(TAG, (tag) => tag.replace(/(\shref=)(["'])([^"']*)\2/, (_m, name, quote, href) => `${name}${quote}${fix(href)}${quote}`))
    )
    .join("");
}

export default function linkForms() {
  let origin = "";
  return {
    name: "impact-murals:link-forms",
    hooks: {
      "astro:config:done": ({ config }) => {
        origin = config.site ? new URL(config.site).origin : "";
      },
      "astro:build:done": async ({ dir, logger }) => {
        const outDir = fileURLToPath(dir);
        const hasPage = (pathname) => {
          let decoded = pathname;
          try { decoded = decodeURIComponent(pathname); } catch { return false; }
          return !decoded.includes("..") && existsSync(join(outDir, decoded, "index.html"));
        };
        const files = (await readdir(outDir, { recursive: true })).filter((f) => f.endsWith(".html"));
        let changed = 0;
        for (const file of files) {
          const path = join(outDir, file);
          const before = await readFile(path, "utf8");
          const after = slashLinks(before, hasPage, origin);
          if (after !== before) {
            await writeFile(path, after, "utf8");
            changed++;
          }
        }
        logger.info(`Internal links normalised to the served address form in ${changed} page(s).`);
      }
    }
  };
}
