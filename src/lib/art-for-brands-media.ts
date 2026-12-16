import { existsSync } from "node:fs";
import { join } from "node:path";
import type { ImageMetadata } from "astro";
import { afbMedia, type AfbMediaSource, type AfbSlot } from "@/content/art-for-brands";
import { studio } from "@/content/studio";

/**
 * Media lookup for /art-for-brands (online, unlisted).
 *
 * `afbMedia` in src/content/art-for-brands.ts names, for each slot, a still and an
 * optional clip as "<folder>/<stem>". This module finds them:
 *
 *   still   src/assets/<folder>/<stem>.<jpg|jpeg|png|webp|avif>
 *           optimised at build time by astro:assets, like every /automotive still
 *   clip    public/videos/<folder>/<stem>.mp4   (muted loop, optional)
 *
 * The folder is `art-for-brands` for the files made for this page, and `events` or
 * `automotive` for the genuine pictures and clips it borrows (the same files,
 * never copies, so a browser that has seen one page already has them, and the
 * Events and Automotive folders stay exactly as they are). A clip that lives
 * elsewhere on the site is reused by address (`sharedClips`).
 *
 * A required slot with no still throws, so the build fails loudly instead of
 * shipping a hole. An `optional` slot with no still resolves to `undefined` and
 * whatever owns it is simply not drawn; an optional slot whose clip is missing
 * keeps its still.
 */

const sharedClips = {
  /** The clip of the homepage's "ARTIST-LED. PROJECT-DRIVEN." section, read from the same source it reads. */
  studio: studio.media.video
} as const;

const stills = import.meta.glob<{ default: ImageMetadata }>(
  "/src/assets/{art-for-brands,events,automotive}/*.{jpg,jpeg,png,webp,avif}",
  { eager: true }
);

export interface ResolvedAfbMedia {
  slot: AfbSlot;
  /** The still, or the poster of a clip. */
  image: ImageMetadata;
  /** A muted loop for this slot. */
  video?: { src: string };
}

function findStill(reference: string): ImageMetadata | undefined {
  const wanted = `/src/assets/${reference}.`;
  for (const [path, module] of Object.entries(stills)) {
    if (path.toLowerCase().startsWith(wanted)) return module.default;
  }
  return undefined;
}

function publicFile(relative: string): boolean {
  // process.cwd(), not import.meta.url: a built chunk relocates under dist/.
  return existsSync(join(process.cwd(), "public", relative));
}

function clipFor(slot: AfbSlot, source: AfbMediaSource): { src: string } | undefined {
  if (source.sharedClip) return { src: sharedClips[source.sharedClip] };
  if (!source.clip) return undefined;
  const file = `videos/${source.clip}.mp4`;
  if (!publicFile(file)) {
    if (source.optional) return undefined;
    throw new Error(`/art-for-brands: the clip public/${file} is named by ${slot} and does not exist (see docs/ART-FOR-BRANDS-MEDIA.md).`);
  }
  return { src: `/${file}` };
}

/** A slot's media, or `undefined` for an optional slot that has no file yet. */
export async function resolveAfbMedia(slot: AfbSlot): Promise<ResolvedAfbMedia | undefined> {
  const source: AfbMediaSource = afbMedia[slot];
  const image = findStill(source.still);
  if (!image) {
    if (source.optional) return undefined;
    throw new Error(`/art-for-brands: ${slot} has no image. Add src/assets/${source.still}.jpg (see docs/ART-FOR-BRANDS-MEDIA.md).`);
  }
  return { slot, image, video: clipFor(slot, source) };
}

/** A required slot's media: never `undefined`. */
export async function requireAfbMedia(slot: AfbSlot): Promise<ResolvedAfbMedia> {
  const media = await resolveAfbMedia(slot);
  if (!media) throw new Error(`/art-for-brands: ${slot} has no image (see docs/ART-FOR-BRANDS-MEDIA.md).`);
  return media;
}
