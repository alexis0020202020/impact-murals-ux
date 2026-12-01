/**
 * /events: page copy and media slots. Unlisted page (noindex, in no sitemap).
 *
 * The copy is the owner's new version of 28 November 2026 (sections 01 to 08),
 * stored as written: it supersedes COPYWRITING V3 (22 October 2026) entirely, and
 * nothing of V3 is kept here. The section names of that document (HERO, SELECTED
 * WORK, ARTISTIC RANGE, OUR APPROACH, PRODUCTION, PROCESS, CONTACT) are its own
 * outline and are not drawn on the page. The only words that are not the owner's
 * are the SEO title and description (not covered: see `eventsSeo`), the label of
 * the link to AGMC's article (kept from the previous version on the owner's yes,
 * 28 November 2026) and the functional labels (the small contact link, the
 * location, the site link, the arrows). Offer and step names are stored in the owner's sentence case and set
 * in capitals by the stylesheet, like the rest of the page. Change words here
 * only, and update the approved-copy fixture in tests/events.test.mjs with them.
 * Presentation lives in src/components/events/ and reuses the /automotive
 * stylesheet.
 *
 * Nothing here is invented: no client, event, date, visitor count or result. The
 * gallery's pieces are real work of the studio shown as examples of its range
 * and are never described as event projects: a permanent mural is never
 * presented as an executed event.
 *
 * Media is provisional. Every slot below names real files: a `still` (a picture,
 * or the poster of a clip) and optionally a `clip`, each as "<folder>/<stem>"
 * where the folder is `events` or `automotive` (src/assets/<folder>/<stem>.jpg,
 * public/videos/<folder>/<stem>.mp4). To replace a picture, change the stem or
 * drop a better file under the same stem. The map of what is used where, and
 * what should replace it, is docs/EVENTS-MEDIA.md.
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
  /** An artist spray-painting a large wall (portfolio photograph, 1000 x 1246): the opening. */
  EVENTS_HERO: { still: "events/events-hero" },
  /** The four offers of "WHAT WE DO.", one picture each, all 4:3: an artist painting live, a guest taking part, a painted artwork, hands at a workshop table. */
  OFFER_LIVE: { still: "events/offer-live-painting" },
  OFFER_PARTICIPATORY: { still: "events/offer-participatory" },
  OFFER_SPACES: { still: "events/offer-event-spaces" },
  OFFER_WORKSHOPS: { still: "events/offer-workshop" },
  /** The four pieces of the production section ("ART THAT WORKS IN THE SPACE."): a painter at height, a hand at the wall, the materials, the site. */
  ART_HEIGHT: { still: "events/art-height" },
  ART_DETAIL: { still: "events/art-detail" },
  ART_MATERIALS: { still: "events/art-materials" },
  ART_SITE: { still: "events/art-site" },
  BMW_PROCESS: { still: "automotive/bmw-binance-main", clip: "automotive/bmw-binance-main" },
  /** The finished BMW M5 Touring (portfolio photograph, cut to 4:3). */
  BMW_RESULT: { still: "events/bmw-result" },
  /** The artistic range ("ART TAKES MANY FORMS."): three finished pieces of the studio's wider portfolio, a wide mural then two more. */
  GALLERY_LITTLE_PRINCE: { still: "events/gallery-little-prince" },
  GALLERY_CAR_PARK: { still: "events/gallery-car-park-boy" },
  GALLERY_FACADE: { still: "events/gallery-facade-eyes" },
  /** The studio clip of the homepage, reused by address; its poster is the first frame the Automotive page already ships. */
  STUDIO_AT_WORK: { still: "automotive/studio-at-work", sharedClip: "studio" }
} as const satisfies Record<string, EventMediaSource>;

export type EventSlot = keyof typeof eventsMedia;

/**
 * The new copy does not cover the title and the description, so they are
 * unchanged: the brief's, with "participatory art" for "interactive art" on the
 * owner's instruction (22 October 2026).
 */
export const eventsSeo = {
  /** BaseLayout adds " | Impact Murals". */
  title: "Live Art & Event Activations in Dubai",
  description:
    "Live painting, participatory art and bespoke event artwork for brands and agencies in Dubai and across the UAE. Artist-led creative direction and production."
} as const;

/** 01. Hero */
export const hero = {
  /** The page's one headline, in three lines so it breaks the same way at every width (the ampersand never ends a line). */
  statementLines: ["LIVE PAINTING,", "ART ACTIVATIONS", "& WORKSHOPS."],
  intro: ["Original art for brands and agencies. Conceived around the project, created for the occasion."],
  /** The call to action, a button under the paragraph (and again after the artistic range). */
  primary: "GET IN TOUCH",
  primaryArrow: "→",
  /** The small navigation at the top right, as on /automotive: the same jump to the contact block. */
  jump: "CONTACT",
  alt: "An artist in a respirator and a dark T-shirt spray-painting a large wall, a can raised in one hand, with blue outlines and pink and blue shapes behind"
} as const;

/**
 * 02. Studio references, directly under the hero, in one quiet row, no heading
 * and no caption. They are evidence of studio relationships, not a claim that
 * each brand commissioned an event activation. Three of /automotive's marks (BMW
 * Group, Majid Al Futtaim, Louis Vuitton, from src/assets/automotive-brands/, a
 * folder this page does not touch) and four of this page's own (Binance, World
 * Art Dubai, Sikka Art & Design Festival, Finance House, in
 * src/assets/events-brands/), each trimmed to its ink with no change to the
 * artwork. The strip is seven marks in a row from 1024 px, four then three
 * below. `id` is the file's name; `source` is the folder it lives in;
 * `ariaLabel` and `alt` are for screen readers only.
 */
export const brands = {
  ariaLabel: "Brands we have worked with",
  items: [
    { id: "bmw-group", source: "automotive-brands", alt: "BMW Group" },
    { id: "binance", source: "events-brands", alt: "Binance" },
    { id: "world-art-dubai", source: "events-brands", alt: "World Art Dubai" },
    { id: "sikka", source: "events-brands", alt: "Sikka Art & Design Festival" },
    { id: "finance-house", source: "events-brands", alt: "Finance House" },
    { id: "majid-al-futtaim", source: "automotive-brands", alt: "Majid Al Futtaim" },
    { id: "louis-vuitton", source: "automotive-brands", alt: "Louis Vuitton" }
  ]
} as const;

/**
 * 02. What we do. Each offer is a name and one paragraph. Each has its own
 * picture (`slot`, `alt`), shown beside it and never captioned: it illustrates
 * the offer and is not a project.
 */
export const whatWeDo = {
  headline: "WHAT WE DO.",
  intro: [
    "A product can become a canvas, a set can become an artwork, and guests can become part of the creative process.",
    "We develop artistic concepts around the brand, the occasion and the people experiencing it."
  ],
  offers: [
    {
      title: "Live painting",
      body: "Original artwork created in front of an audience, turning the creative process into part of the experience.",
      slot: "OFFER_LIVE",
      alt: "An artist in a black cap spraying the green iris of a giant painted eye, in front of a wall of bright blue and orange shapes"
    },
    {
      title: "Participatory art",
      body: "Collective creations that invite guests to leave their own mark on an artwork.",
      slot: "OFFER_PARTICIPATORY",
      alt: "A guest in a white hard hat and a yellow safety vest reaching up to spray paint on a concrete block wall"
    },
    {
      title: "Artwork for event spaces",
      body: "Bespoke artworks, painted installations and artistic elements designed to complement the scenography and visual identity of the event.",
      slot: "OFFER_SPACES",
      alt: "Close view of a painted tiger's face in black, orange, white and red, with red eyes, on a large artwork"
    },
    {
      title: "Workshops & live customisation",
      body: "Hands-on creative experiences and bespoke artwork on objects, products and unexpected surfaces.",
      slot: "OFFER_WORKSHOPS",
      alt: "Gloved hands working on a sprayed artwork in bright pink, red and yellow, laid flat on a table"
    }
  ] as ReadonlyArray<{ title: string; body: string; slot: EventSlot; alt: string }>
} as const;

/**
 * 06. Production (drawn after "our approach"). Two paragraphs, a list of four
 * points and a wall of pieces, in reading order: a painter at height, a hand at
 * the wall, the materials, the site before the work. They show the process and
 * the artist at work, not a finished event: no piece is a permanent mural
 * presented as an event. Descriptions are for screen readers; nothing on the
 * page captions a piece.
 */
export const editorial = {
  headline: "ART THAT WORKS IN THE SPACE.",
  body: [
    "The artwork is only one part of the project. Its scale, materials, location and relationship with the audience matter just as much.",
    "We consider these elements from the outset, working with event producers, designers and technical teams to develop artwork that fits the realities of live production."
  ],
  points: ["Materials & surfaces", "Spatial integration", "On-site execution", "Production coordination"],
  art: [
    {
      slot: "ART_HEIGHT",
      alt: "A painter in a safety vest and a beanie standing on a blue lifting platform, rolling paint onto the tall wall of a building, with a hazy city skyline behind"
    },
    {
      slot: "ART_DETAIL",
      alt: "An artist's hand holding a spray can against the painted face of a boy in a sun hat, on a mural under a bright blue sky"
    },
    {
      slot: "ART_MATERIALS",
      alt: "Two aerosol paint cans in close view, one silver with yellow, one dark blue with orange"
    },
    {
      slot: "ART_SITE",
      alt: "A painter in a hard hat and a safety vest climbing a stepladder in front of a bare concrete wall, a spray can in hand"
    }
  ]
} as const;

/** 03. Selected work: the BMW painted live. */
export const bmw = {
  eyebrow: "BMW.",
  title: "LIVE ART IN AN AUTOMOTIVE SETTING.",
  body: [
    "Working directly on the vehicle, the artistic process became part of the live experience, bringing together automotive design and original artwork."
  ],
  /** AGMC's own article, the same link as /automotive (new tab). The arrow is drawn separately, hidden from screen readers. */
  article: {
    label: "FEATURED BY AGMC: READ THE ARTICLE",
    arrow: "→",
    href: "https://www.agmc.com/en/news/agmc-supported-the-future-of-blockchain-with-binance-blockchain-week-2025"
  },
  alt: "A BMW being painted live: an artist at work on the hood, then close views of the finished livery",
  detailAlt: "The finished BMW M5 Touring seen from behind, hand-painted in blue, yellow and red, parked at sunset with a surfboard on its roof"
} as const;

/**
 * 04. Artistic range: an editorial gallery of finished pieces from the studio's
 * wider portfolio, in two rows: one wide mural across the page, then two pieces
 * side by side (each piece keeping its own proportion, the two standing level).
 * Real work of the studio. None is presented
 * as an event, and the page names no client, title or place for any of them.
 * Descriptions are for screen readers; nothing on the page captions a piece.
 */
export const gallery = {
  headline: "ART TAKES MANY FORMS.",
  body: [
    "From a single painted object to a large-scale installation, the format is part of the creative process.",
    "We work across different artistic styles, materials and surfaces, developing an approach that responds to the identity of the brand and the character of the project."
  ],
  rows: [
    [
      {
        slot: "GALLERY_LITTLE_PRINCE",
        alt: "A painted mural under a wooden ceiling: a boy in a red scarf runs beside a fox, under a crescent moon and stars"
      }
    ],
    [
      {
        slot: "GALLERY_CAR_PARK",
        alt: "A car park mural of a smiling boy in a long robe and a sun hat running between two open yellow doors, framed by a tree and leaves"
      },
      {
        slot: "GALLERY_FACADE",
        alt: "A pair of large green eyes and orange lettering painted across the yellow side wall of a residential building"
      }
    ]
  ] as ReadonlyArray<ReadonlyArray<{ slot: EventSlot; alt: string }>>
} as const;

/** 05. Our approach. The clip beside it is the homepage's studio clip, reused by address. */
export const about = {
  headline: "ARTIST-LED. PROJECT-DRIVEN.",
  body: [
    "Impact Murals is an independent, artist-led studio working at the intersection of art, brands and physical spaces.",
    "Some clients come to us with an existing concept. Others involve us while the artistic direction is still open.",
    "We enjoy both approaches, working alongside creative teams and bringing our own artistic perspective whenever there is room to explore."
  ],
  alt: "The studio at work: an artist spray-painting a large mural, then the finished wall, with the people gathered around it"
} as const;

/** 07. Process. */
export const process = {
  headline: "HOW WE WORK.",
  steps: [
    {
      title: "The conversation",
      body: "Understanding the event, the creative direction and where art could fit."
    },
    {
      title: "The approach",
      body: "Defining the artistic direction, format, scope and production requirements."
    },
    {
      title: "The development",
      body: "Developing the artwork in coordination with your team."
    },
    {
      title: "The execution",
      body: "Producing and delivering the project, on-site or in the studio."
    }
  ]
} as const;

/** 08. Contact. The contact values come from src/content/global.ts, as on /automotive. */
export const contact = {
  headline: "LET'S MAKE SOMETHING TOGETHER.",
  body: [
    "Whether you're developing a new concept, working on an upcoming event or simply looking for new artistic collaborators, we'd be happy to hear from you."
  ],
  /** The call to action of the block, over its two direct routes. */
  routes: "GET IN TOUCH",
  site: { label: "EXPLORE IMPACT MURALS", arrow: "→" },
  whatsapp: "WHATSAPP",
  email: "EMAIL",
  location: "Dubai, UAE"
} as const;
