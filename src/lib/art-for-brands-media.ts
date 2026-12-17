import { existsSync } from "node:fs";
import { join } from "node:path";
import type { ImageMetadata } from "astro";
import { afbMedia, type AfbMediaSource, type AfbSlot } from "@/content/art-for-brands";

/**
 * Media lookup for /art-for-brands (online, unlisted).
 *
 * `afbMedia` in src/content/art-for-brands.ts names, for each slot, a still and an
 * optional clip as "<folder>/<stem>". This module finds them:
 *
 *   still   src/assets/<folder>/<stem>.<jpg|jpeg|png|webp|avif>
 *           optimised at build time by astro:assets, like every /automotive still
 *   clip    public/videos/<folder>/<stem>.mp4   (muted loop)
 *   file    a clip already elsewhere in public/, by its own address (the
 *           homepage's film in the opening)
 *
 * The folder is `art-for-brands` for the files made for this page, and `events` or
 * `automotive` for the genuine pictures and clips it borrows (the same files,
 * never copies, so a browser that has seen one page already has them, and the
 * Events and Automotive folders stay exactly as they are).
 *
 * A slot whose file is missing throws, so the build fails loudly instead of
 * shipping a hole.
 */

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

function clipFor(slot: AfbSlot, source: AfbMediaSource): { src: string } | undefined {
  const address = source.clip ? `/videos/${source.clip}.mp4` : source.file;
  if (!address) return undefined;
  // process.cwd(), not import.meta.url: a built chunk relocates under dist/.
  if (!existsSync(join(process.cwd(), "public", address))) {
    throw new Error(`/art-for-brands: the clip public${address} is named by ${slot} and does not exist (see docs/ART-FOR-BRANDS-MEDIA.md).`);
  }
  return { src: address };
}

/** A slot's media. */
export async function requireAfbMedia(slot: AfbSlot): Promise<ResolvedAfbMedia> {
  const source: AfbMediaSource = afbMedia[slot];
  const image = findStill(source.still);
  if (!image) {
    throw new Error(`/art-for-brands: ${slot} has no image. Add src/assets/${source.still}.jpg (see docs/ART-FOR-BRANDS-MEDIA.md).`);
  }
  return { slot, image, video: clipFor(slot, source) };
}
