import { muralsMedia, type MuralsSlot } from "@/content/murals";
import { resolveMoneyMedia, type ResolvedMoneyMedia } from "@/lib/money-page-media";

/**
 * Media lookup for /what-we-do/art-for-places/murals: `muralsMedia` in
 * src/content/murals.ts names each slot's still and clip, and the shared money
 * page lookup (src/lib/money-page-media.ts) finds them. The files are the genuine
 * ones the studio already publishes, read by name and never copied
 * (docs/MURALS-MEDIA.md).
 */

export type ResolvedMuralsMedia = ResolvedMoneyMedia;

/** A slot's media. */
export async function requireMuralsMedia(slot: MuralsSlot): Promise<ResolvedMuralsMedia> {
  return resolveMoneyMedia("/murals", "docs/MURALS-MEDIA.md", slot, muralsMedia[slot]);
}
