/**
 * /events: page copy and media slots. Unlisted page (noindex, in no sitemap).
 *
 * The copy is the owner's modification brief of 1 December 2026, stored exactly
 * as written. Two sections take their words from /automotive, as the brief asks,
 * word for word: the BMW project (eyebrow, title and description, without the
 * year) and "ARTIST-LED. PROJECT-DRIVEN."; a test compares them with
 * src/content/automotive.ts, so a change there is noticed here. The
 * only words that are not the owner's are the SEO title and description (left as
 * they were) and the functional labels (the small contact link, the label over
 * the two contact routes, the location, the site link, the arrows). Offer and
 * step names are stored in the owner's sentence case and set in capitals by the
 * stylesheet. Change words here only, and update the approved-copy fixture in
 * tests/events.test.mjs with them. Presentation lives in
 * src/components/events/ and reuses the /automotive stylesheet.
 *
 * Nothing here is invented: no client, event, date, visitor count or result
 * beyond the owner's words. L'Oréal is never presented as a direct client.
 *
 * Every media slot names real files: a `still` (a picture, or the poster of a
 * clip) and optionally a `clip`, each as "<folder>/<stem>" where the folder is
 * `events` or `automotive` (src/assets/<folder>/<stem>.jpg,
 * public/videos/<folder>/<stem>.mp4).
 */

export interface EventMediaSource {
  /** "<folder>/<stem>" of the still (or the poster of the clip). */
  still: string;
  /** "<folder>/<stem>" of a muted looping clip in public/videos, when the slot moves. */
  clip?: string;
  /** Address of a clip that lives elsewhere on the site, reused as is (never copied). */
  sharedClip?: "studio";
  /** A slot that may have no file yet: the section that owns it is then not drawn at all. */
  optional?: boolean;
}

export const eventsMedia = {
  /** The opening: the studio's "Art for Brands" film, a lighter copy made for this page (720 x 960, silent), over its first frame. */
  EVENTS_HERO: { still: "events/hero-art-for-brands", clip: "events/hero-art-for-brands" },
  /** Not drawn on the page any more: the photograph that opened the page before the film. It is the link preview (the share picture), unchanged. */
  WHAT_WE_DO_MAIN: { still: "events/events-hero" },
  BMW_PROCESS: { still: "automotive/bmw-binance-main", clip: "automotive/bmw-binance-main" },
  /** The finished BMW M5 Touring (portfolio photograph, cut to 4:3). */
  BMW_RESULT: { still: "events/bmw-result" },
  /** The L'Oréal / Al Noor Center workshop: one photograph, cut to hands, table and artwork. */
  LOREAL_WORKSHOP: { still: "events/loreal-workshop" },
  /** Beside the offers of "WHAT WE DO.": the two clips /automotive already shows, the same files. */
  JETOUR_LAUNCH: { still: "automotive/jetour-launch", clip: "automotive/jetour-launch" },
  ICAUR_LAUNCH: { still: "automotive/icaur-launch", clip: "automotive/icaur-launch" },
  /** The studio clip of the homepage, reused by address; its poster is the first frame the Automotive page already ships. */
  STUDIO_AT_WORK: { still: "automotive/studio-at-work", sharedClip: "studio" }
} as const satisfies Record<string, EventMediaSource>;

export type EventSlot = keyof typeof eventsMedia;

/**
 * Left as they were: the owner's brief asks not to change the SEO configuration.
 * (The description says "participatory art" on the owner's instruction of 22
 * October 2026.)
 */
export const eventsSeo = {
  /** BaseLayout adds " | Impact Murals". */
  title: "Live Art & Event Activations in Dubai",
  description:
    "Live painting, participatory art and bespoke event artwork for brands and agencies in Dubai and across the UAE. Artist-led creative direction and production."
} as const;

/** 01. Hero: the headline, one paragraph and the film. No button. */
export const hero = {
  /** The page's one headline, in three lines so it breaks the same way at every width (the ampersand never ends a line). */
  statementLines: ["LIVE PAINTING,", "ART ACTIVATIONS", "& WORKSHOPS."],
  intro: ["We work with brands and event agencies to develop original art experiences, bringing together the right artists for each project."],
  /** The small navigation at the top right, as on /automotive: the same jump to the contact block. */
  jump: "CONTACT",
  alt: "A film of the studio at work: a venue stairway, artists spray-painting cars, a launch stand and a workshop with students",
  /** The accessible names of the film's pause and play button. */
  pauseLabel: "Pause video",
  playLabel: "Play video"
} as const;

/**
 * 02. Studio references, directly under the hero, in one quiet row, no heading
 * and no caption. They are evidence of studio relationships, not a claim that
 * each brand commissioned an event activation. Two of /automotive's marks (BMW
 * Group, Louis Vuitton, from src/assets/automotive-brands/, a folder this page
 * does not touch) and four of this page's own (Binance, World Art Dubai, Sikka
 * Art & Design Festival, Finance House, in src/assets/events-brands/), each
 * trimmed to its ink with no change to the artwork. Majid Al Futtaim was
 * removed on the owner's request. The strip is six marks in a row from 768 px,
 * three then three below. `id` is the file's name; `source` is the folder it
 * lives in; `ariaLabel` and `alt` are for screen readers only.
 */
export const brands = {
  ariaLabel: "Brands we have worked with",
  items: [
    { id: "bmw-group", source: "automotive-brands", alt: "BMW Group" },
    { id: "binance", source: "events-brands", alt: "Binance" },
    { id: "world-art-dubai", source: "events-brands", alt: "World Art Dubai" },
    { id: "sikka", source: "events-brands", alt: "Sikka Art & Design Festival" },
    { id: "finance-house", source: "events-brands", alt: "Finance House" },
    { id: "louis-vuitton", source: "automotive-brands", alt: "Louis Vuitton" }
  ]
} as const;

/**
 * 03. What we do, composed like /automotive's: the three offers grouped at the
 * left, and at the right the two vehicle launch clips (`launches`, below).
 * No introduction.
 */
export const whatWeDo = {
  headline: "WHAT WE DO.",
  offers: [
    {
      title: "Live painting & art activations",
      body: "Artists creating original work live at launches, exhibitions and brand events. Guests can also take part in the creative process, contributing to a collective artwork."
    },
    {
      title: "Artwork for event spaces",
      body: "Custom artworks, painted installations and artistic elements developed around the event's visual identity and scenography."
    },
    {
      title: "Workshops & live customisation",
      body: "Hands-on creative experiences and personalised artwork on products, merchandise and objects that guests can take home."
    }
  ]
} as const;

/**
 * 04. The BMW project: /automotive's eyebrow, title and description, word for
 * word, without the year ("2025" is left out of the eyebrow and of the event's
 * name, on the owner's request of 1 December 2026; the link below is unchanged).
 */
export const bmw = {
  eyebrow: "BMW M5 TOURING / DUBAI",
  title: "LIVE VEHICLE PAINTING.",
  body: [
    "As part of AGMC's activation at Binance Blockchain Week, Alexis live-painted a BMW M5 Touring outside Dubai's Coca-Cola Arena.",
    "Visitors could watch the spray-painted artwork take shape directly on the vehicle."
  ],
  /** AGMC's own article, the same link as /automotive (new tab). The arrow is drawn separately, hidden from screen readers. */
  article: {
    label: "FEATURED BY AGMC: READ THE ARTICLE",
    arrow: "→",
    href: "https://www.agmc.com/en/news/agmc-supported-the-future-of-blockchain-with-binance-blockchain-week-2025"
  },
  alt: "A BMW painted live during Binance Blockchain Week: an artist at work on the hood, then close views of the finished livery",
  detailAlt: "The finished BMW M5 Touring seen from behind, hand-painted in blue, yellow and red, parked at sunset with a surfboard on its roof"
} as const;

/**
 * 05. The workshop with L'Oréal and Al Noor Center, in the owner's words, with
 * no claim beyond them. One photograph, cut to the hands, the table and the
 * artwork.
 */
export const loreal = {
  eyebrow: "L’ORÉAL / AL NOOR CENTER.",
  title: "CREATING ART TOGETHER.",
  body: [
    "A creative workshop inviting children from Al Noor Center to transform recycled materials into a collective artwork.",
    "The idea was to give the children a space to express themselves and create something together."
  ],
  alt: "Hands in blue gloves around a large sheet of brown cardboard marked with black lines, setting pink and red lip products into pools of pink paint on its surface"
} as const;

/**
 * The two vehicle launches, shown beside the offers of "WHAT WE DO." (they have
 * no section of their own): the names only, no descriptions.
 */
export const launches = {
  jetour: { name: "JETOUR", alt: "Live graffiti artwork being painted on a Jetour SUV at a launch event" },
  /** Mixed case on purpose: the marque is written iCAUR, so this title is never upper-cased. */
  icaur: { name: "iCAUR", alt: "Arabic calligraphy hand-painted on an iCAUR SUV at a launch event" }
} as const;

/** 06. About the studio: /automotive's title and words, exactly. The clip beside it is the homepage's studio clip. */
export const about = {
  headline: "ARTIST-LED. PROJECT-DRIVEN.",
  body: [
    "Impact Murals is a Dubai-based art studio led by Alexis, a French artist and creative director with 15 years of hands-on experience.",
    "We bring together a carefully selected team of artists and production specialists according to the style, technique and scale of each project.",
    "Alexis leads the creative direction and remains involved throughout production, whether painting himself or directing a larger team."
  ],
  alt: "The studio at work: an artist spray-painting a large mural, then the finished wall, with the people gathered around it"
} as const;

/**
 * 07. Pricing: /automotive's investment note with the owner's heading and
 * figures for events. The range is written with an en dash, as supplied (the
 * non-breaking space keeps the dash with the first figure).
 */
export const investment = {
  headline: "PRICING.",
  figure: "AED 5,000\u00a0– 15,000",
  body: "Typical project budget, depending on scale, artistic complexity and production requirements.",
  flexible: "If you're working within a defined budget, we can usually shape the concept and format around it.",
  deposit: "A deposit is required to secure the project and begin creative development, typically 50%."
} as const;

/** 08. How we work, in three steps. */
export const process = {
  headline: "HOW WE WORK.",
  steps: [
    {
      title: "The brief",
      body: "We discuss the brand, the event, the audience and your creative direction."
    },
    {
      title: "The concept",
      body: "We develop the artistic concept and select the artists, techniques and format that best fit the project."
    },
    {
      title: "The production",
      body: "We coordinate the artists, materials and preparation, working directly with your event team."
    }
  ]
} as const;

/** 09. Contact. The contact values come from src/content/global.ts, as on /automotive. */
export const contact = {
  headline: "LET'S TALK IDEAS.",
  body: ["Tell us what you're planning, whether you have a clear brief or just an early idea."],
  /** The label over the two direct routes. */
  routes: "GET IN TOUCH",
  site: { label: "EXPLORE IMPACT MURALS", arrow: "→" },
  whatsapp: "WHATSAPP",
  email: "EMAIL",
  location: "Dubai, UAE"
} as const;
