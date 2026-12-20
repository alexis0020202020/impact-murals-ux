# Money pages: media

Every picture and film on the ten money pages is a file already in the repository, read by name through `resolveMoneyMedia` (`src/lib/money-page-media.ts`). Nothing was copied, generated or downloaded. The entries are declared once in `src/content/money-pages.ts` (`studioFilm`, `bmwFilm`, `bmwResult`, `carPark`, `collaborative`, `jetour`, `icaur`, `studioAtWork`, plus the per-page ones) and each page names those it uses in its own `media` map. A test checks that every name a page uses is defined, that each has a description and a still, and that no description names a place outside the UAE.

## What each page shows

| Page | Opening | Selected work and other pictures |
| --- | --- | --- |
| Large-Scale Murals | Public Art film (`public/videos/impact-murals-public-art-large-scale-murals.mp4`, 10 MB: a painter on a lifting platform) | facade with eyes and lettering (`events/gallery-facade-eyes`) in the band of "Large murals for buildings and developments" |
| Live Painting | BMW M5 Touring live activation clip (`automotive/bmw-binance-main`) | the finished car (`events/bmw-result`) under "Live painting in action" |
| Creative Workshops | still: gloved hands spreading paint on a canvas (`events/offer-workshop`), no film | gloved hands at a workshop table (`events/loreal-workshop`) under "Selected workshop work" |
| Product Customisation | still: the hand-painted BMW M5 Touring at the event (`automotive/bmw-binance-detail`), no film | none (the copy carries the page) |
| Brand Activations | the Art for Brands film, as the validated Art for Brands page opens (`public/videos/art-for-brands/hero-film.mp4`, poster `art-for-brands/hero`) | Jetour and iCAUR launch clips (`automotive/jetour-launch`, `icaur-launch`) under "Selected activation work" |
| GCC | studio film (`public/videos/impact-murals-studio.mp4`, 9.9 MB) | BMW clip, car park mural (`events/gallery-car-park-boy`), workshop hands |
| Saudi Arabia: Murals | Art for Places film (`public/videos/impact-murals-art-for-places.mp4`: an artist on a ladder painting a large wall) | car park mural, studio at work (`automotive/studio-at-work`) |
| Saudi Arabia: Live Painting | still: an artist spraying the iris of a painted eye (`events/offer-live-painting`), no film | BMW clip, Jetour and iCAUR clips, workshop hands |
| Qatar | studio film (`public/videos/impact-murals-studio.mp4`) | car park mural, Jetour clip |
| Kuwait | iCAUR launch clip | Jetour clip, workshop hands, under "Selected work from the UAE" |

## Rules held

- **No UAE work presented as done elsewhere.** The regional pages show the studio's work without saying where it was made. The strip of marks on those pages carries the caption "Brands we have worked with in the UAE"; it says what the strip is.
- **Large-Scale uses the Public Art film**, as the brief asked, not the studio film.
- Films load lazily, with a still as poster, and stop under reduced motion, as on the Murals page (`money-page-hero-video.ts`, `automotive-video.ts`).
- Alt text describes what is visible and names no person, place or claim beyond it.

## To confirm with the owner (rights and permissions)

These are existing files, used under the studio's own rights as the repository records them. A few deserve a check before the pages go live:

1. **Identifiable people.** `events/gallery-car-park-boy` is a painted figure, not a photograph of a child; `events/loreal-workshop` shows gloved hands only. The clips show an artist at work or guests with a vehicle: check that the people in them agreed to appear on the site.
2. **Brand marks and vehicles.** The BMW M5 Touring (Binance Blockchain Week 2025, AGMC), Jetour and iCAUR clips and the strip of marks carry other companies' marks. They are existing site assets; their usage permissions are the studio's to confirm, as for the Murals page and `/automotive`.
3. **Portfolio photos marked "Consistent, to confirm"** in `docs/EVENTS-MEDIA.md`: `events/gallery-car-park-boy` (a mural of a boy, signed and dated 2025) and `events/gallery-facade-eyes`. They are used because they are the authentic pictures of those subjects already in the repository.
4. **The caption of the strip of marks on the regional pages** ("in the UAE") is a wording choice to confirm: it is accurate, and it avoids implying regional work.

## Weight

The three films used as openings weigh 10 MB (Public Art), 9.9 MB (studio) and 2 to 3 MB each for the clips. The two large ones are the same files the Murals page and the site already serve; they are lazy-loaded with a poster, but a re-encode to about 3 MB (same length, 720p for the phone) would help the mobile score. Not done here: it replaces files other pages use.

## Openings (finishing pass of 20 December 2026)

- The ten openings now carry a picture. The typographic opening (no picture) is still in the template but no page uses it: three pages showed an all-black first screen.
- The upright film or picture takes the right two thirds of the stage, flush with the edge of the screen, and melts into the ink at its left, so the headline lies over its soft edge like the Murals page. It used to be a narrow strip at the right.
- The four main films (Public Art, studio, Art for Places, Art for Brands) open Large-Scale Murals, GCC and Qatar (studio), Saudi Arabia Murals and Brand Activations.
- `automotive/workshop-mural-main` and `automotive/canvas-process` are not used on any of the ten pages (owner's request).
- Three photographs of the owner's "Selected Projects" archive (sent in chat on 20 December 2026, "to furnish a little") are used as bands behind the title of a section of rows, with no caption, cropped to the width of the Murals page's band (1920 x 745) from the original 1920 x 1080 slides: `murals/band-scaffold` (Live Painting, "Live painting formats"), `murals/band-blue-face` (GCC, "Making a regional idea work in each market"), `murals/band-garden-wall` (Saudi Arabia: Murals, "Large-scale and exterior murals"). The other photographs are 16:9 slides with white bands or low-resolution portraits and are not used. Their usage rights are the studio's to confirm, like the other portfolio pictures.
