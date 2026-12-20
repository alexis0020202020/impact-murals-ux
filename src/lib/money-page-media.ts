import { existsSync } from "node:fs";
import { join } from "node:path";
import type { ImageMetadata } from "astro";

/**
 * Media lookup shared by the money pages (the studio's SEO master pages).
 *
 * A page's content module names, for each slot, a still and an optional clip:
 *
 *   still   src/assets/<folder>/<stem>.<jpg|jpeg|png|webp|avif>, optimised at
 *           build time by astro:assets
 *   clip    public/videos/<folder>/<stem>.mp4 (muted loop), or a clip already
 *           elsewhere in public/ by its own address (`file`)
 *   poster  a poster already in public/, by its own address (`posterFile`), when
 *           the clip has no still in src/assets
 *
 * The files are the genuine ones the studio already publishes, read by name from
 * the folders that exist for other pages, never copied, so a browser that has seen
 * one page already has them. A slot whose file is missing throws, so the build
 * fails loudly instead of shipping a hole.
 */

export interface MoneyMediaSource {
  /** "<folder>/<stem>" of the still, in src/assets (or the poster of a clip). */
  still: string;
  /** "<folder>/<stem>" of a muted looping clip in public/videos. */
  clip?: string;
  /** A clip that already lives elsewhere in public/, by its own address (never a copy). */
  file?: string;
  /** A poster already in public/, by its own address, when the clip has no still in src/assets. */
  posterFile?: string;
}

export interface ResolvedMoneyMedia {
  slot: string;
  /** The still, or the poster of a clip, when it is an optimised image. */
  image?: ImageMetadata;
  /** A poster served as it is from public/ (no optimisation). */
  poster?: { src: string };
  /** A muted loop for this slot. */
  video?: { src: string };
}

const stills = import.meta.glob<{ default: ImageMetadata }>(
  "/src/assets/{art-for-brands,events,automotive,murals}/*.{jpg,jpeg,png,webp,avif}",
  { eager: true }
);

function findStill(reference: string): ImageMetadata | undefined {
  if (!reference) return undefined;
  const wanted = `/src/assets/${reference}.`;
  for (const [path, module] of Object.entries(stills)) {
    if (path.toLowerCase().startsWith(wanted)) return module.default;
  }
  return undefined;
}

/**
 * A slot's media. `page` and `notes` only word the error (the page's name and the
 * document that records where its media come from).
 */
export function resolveMoneyMedia(page: string, notes: string, slot: string, source: MoneyMediaSource): ResolvedMoneyMedia {
  const requirePublic = (address: string): string => {
    // process.cwd(), not import.meta.url: a built chunk relocates under dist/.
    if (!existsSync(join(process.cwd(), "public", address))) {
      throw new Error(`${page}: public${address} is named by ${slot} and does not exist (see ${notes}).`);
    }
    return address;
  };
  const image = findStill(source.still);
  const poster = source.posterFile ? { src: requirePublic(source.posterFile) } : undefined;
  if (!image && !poster) {
    throw new Error(`${page}: ${slot} has no image. Add src/assets/${source.still}.jpg (see ${notes}).`);
  }
  const clipAddress = source.clip ? `/videos/${source.clip}.mp4` : source.file;
  const video = clipAddress ? { src: requirePublic(clipAddress) } : undefined;
  return { slot, image, poster, video };
}
