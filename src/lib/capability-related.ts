import type { Capability } from "@/content/capabilities";
import { global } from "@/content/global";
import { loadContentRecords } from "@/lib/content-source";
import { filterPublic } from "@/lib/publishing";
import { LANDING_SEGMENT } from "@/lib/routes";

export interface CapabilityRelatedLink {
  title: string;
  href: string;
}

const relatedPath = (href: string): string => {
  try {
    return new URL(href, global.domain).pathname.replace(/\/$/, "") || "/";
  } catch {
    return href.replace(global.domain, "").replace(/\/$/, "");
  }
};

/**
 * The related guides and insights listed at the foot of a capability page, in
 * the order the page has always listed them: the page's own related pages, then
 * its curated guides that are published, then the published guides of the same
 * offer by rank. At most six.
 *
 * It is the block that used to sit inline in
 * src/pages/what-we-do/[offer]/[capability].astro, moved here unchanged so the
 * murals page, which has its own template, produces the very same links by the
 * very same rule (internal links of the old page must not disappear).
 */
export async function relatedForCapability(capability: Capability): Promise<CapabilityRelatedLink[]> {
  const publishedEditorial = filterPublic(await loadContentRecords());
  const publicByPath = new Map(
    publishedEditorial.map((record) => [
      record.type === "guide" ? `/${LANDING_SEGMENT}/${record.slug}` : `/insights/${record.slug}`,
      record
    ])
  );

  const curatedPublic = capability.relatedGuides
    .map((item) => ({ ...item, href: relatedPath(item.href) }))
    .filter((item) => publicByPath.has(item.href));

  const curatedPaths = new Set(curatedPublic.map((item) => item.href));
  const fallbackRelated = publishedEditorial
    .filter((record) => record.offer === capability.offerKey)
    .map((record) => ({
      title: record.title,
      href: record.type === "guide" ? `/${LANDING_SEGMENT}/${record.slug}` : `/insights/${record.slug}`,
      rank: record.globalRank ?? Number.MAX_SAFE_INTEGER
    }))
    .filter((item) => !curatedPaths.has(item.href))
    .sort((a, b) => a.rank - b.rank);

  return [...(capability.relatedPages ?? []), ...curatedPublic, ...fallbackRelated].slice(0, 6);
}
