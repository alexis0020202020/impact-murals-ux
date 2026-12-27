/**
 * The master films and the home page's own film ship a smaller file for phones, next to the full
 * one (`name.mp4` and `name-mobile.mp4`). Components ask here instead of
 * guessing, so a film without a phone file is never pointed at a missing one.
 */
const WITH_NARROW = new Set([
  "/videos/impact-murals-art-for-brands.mp4",
  "/videos/impact-murals-art-for-places.mp4",
  "/videos/impact-murals-home.mp4",
  "/videos/impact-murals-public-art-large-scale-murals.mp4",
  "/videos/impact-murals-studio.mp4"
]);

/** Matches the site's phone layout; used in `<source media>` and by the players that attach `src` by script. */
export const NARROW_VIDEO_QUERY = "(max-width: 767px)";

export function narrowRendition(src: string | undefined): string | undefined {
  return src && WITH_NARROW.has(src) ? src.replace(/\.mp4$/, "-mobile.mp4") : undefined;
}
