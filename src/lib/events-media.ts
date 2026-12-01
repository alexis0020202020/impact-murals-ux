import { existsSync } from "node:fs";
import { join } from "node:path";
import type { ImageMetadata } from "astro";
import { eventsMedia, type EventMediaSource, type EventSlot } from "@/content/events";
import { studio } from "@/content/studio";

/**
 * Media lookup for /events (unlisted page).
 *
 * `eventsMedia` in src/content/events.ts names, for each slot, a still and an
 * optional clip as "<folder>/<stem>". This module finds them:
 *
 *   still   src/assets/<folder>/<stem>.<jpg|jpeg|png|webp|avif>
 *           optimised at build time by astro:assets, like every /automotive still
 *   clip    public/videos/<folder>/<stem>.mp4   (muted loop, optional)
 *
 * The folder is `events` for pictures made for this page and `automotive` for
 * the genuine projects it borrows provisionally (the same files, never copies,
 * so a browser that has seen one page already has them). A clip that lives
 * elsewhere on the site is reused by address (`sharedClips`).
 *
 * A required slot with no still throws, so the build fails loudly instead of
 * shipping a hole. An `optional` slot with no still resolves to `undefined` and
 * the section that owns it is simply not drawn.
 */

const sharedClips = {
  /** The clip of the homepage's "ARTIST-LED. PROJECT-DRIVEN." section, read from the same source it reads. */
  studio: studio.media.video
} as const;

const stills = import.meta.glob<{ default: ImageMetadata }>(
  "/src/assets/{events,automotive}/*.{jpg,jpeg,png,webp,avif}",
  { eager: true }
);

export interface ResolvedEventMedia {
  slot: EventSlot;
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

function clipFor(source: EventMediaSource): { src: string } | undefined {
  if (source.sharedClip) return { src: sharedClips[source.sharedClip] };
  if (!source.clip) return undefined;
  const file = `videos/${source.clip}.mp4`;
  if (!publicFile(file)) {
    throw new Error(`/events: the clip public/${file} is named by a slot and does not exist (see docs/EVENTS-MEDIA.md).`);
  }
  return { src: `/${file}` };
}

/** A slot's media, or `undefined` for an optional slot that has no file yet. */
export async function resolveEventMedia(slot: EventSlot): Promise<ResolvedEventMedia | undefined> {
  const source: EventMediaSource = eventsMedia[slot];
  const image = findStill(source.still);
  if (!image) {
    if (source.optional) return undefined;
    throw new Error(`/events: ${slot} has no image. Add src/assets/${source.still}.jpg (see docs/EVENTS-MEDIA.md).`);
  }
  return { slot, image, video: clipFor(source) };
}

/** A required slot's media: never `undefined`. */
export async function requireEventMedia(slot: EventSlot): Promise<ResolvedEventMedia> {
  const media = await resolveEventMedia(slot);
  if (!media) throw new Error(`/events: ${slot} has no image (see docs/EVENTS-MEDIA.md).`);
  return media;
}
