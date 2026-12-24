/**
 * The one form of a page address.
 *
 * The host serves every page at the address with a trailing slash and answers the
 * form without it with a 301. Canonical tags, sitemaps, structured data and
 * internal links must all name the address that answers 200, so they all go
 * through here (internal links through src/integrations/link-forms.mjs, which
 * applies the same rule to the built HTML).
 *
 * A path whose last segment carries an extension is a file, not a page, and is
 * left alone. Query strings and fragments are preserved.
 */
export function pageUrlPath(path: string): string {
  const [, pathname = "", suffix = ""] = path.match(/^([^?#]*)([?#].*)?$/s) ?? [];
  if (!pathname || pathname.endsWith("/")) return pathname + suffix || "/";
  const last = pathname.slice(pathname.lastIndexOf("/") + 1);
  return (last.includes(".") ? pathname : `${pathname}/`) + suffix;
}

/** Absolute address of a page on the canonical host. */
export function pageUrl(path: string, base: string): string {
  return `${base.replace(/\/+$/, "")}${pageUrlPath(path.startsWith("/") ? path : `/${path}`)}`;
}
