/**
 * /art-for-brands: page copy and media slots. Online but unlisted (noindex, in
 * no sitemap, linked from nowhere).
 *
 * The copy is the owner's final copywriting of 17 December 2026, stored exactly as
 * written;
 * tests/art-for-brands.test.mjs holds the same text typed independently and fails
 * if the two ever differ. The only words that are not the owner's are the
 * functional labels (the small contact link, the label over the two contact
 * routes), the accessible names (logo strip, logo link, video controls) and every
 * picture's description (`alt`). Two case-study titles are stored as the lines they are set in
 * (`titleLines`): joined with one space they are the owner's title.
 *
 * Nothing here is invented: no client, project, date, result or claim beyond the
 * owner's words. Presentation lives in src/components/art-for-brands/ and the
 * styles in src/styles/art-for-brands.css, which extends /automotive's.
 *
 * Every media slot names real files: a `still` (a picture, or the poster of a
 * clip) and optionally a `clip`, each as "<folder>/<stem>" where the folder is
 * `art-for-brands`, `events` or `automotive` (src/assets/<folder>/<stem>.jpg,
 * public/videos/<folder>/<stem>.mp4). A missing file stops the build. Sources and
 * crops: docs/ART-FOR-BRANDS-MEDIA.md.
 */

export interface AfbMediaSource {
  /** "<folder>/<stem>" of the still (or the poster of the clip). */
  still: string;
  /** "<folder>/<stem>" of a muted looping clip in public/videos, when the slot moves. */
  clip?: string;
  /** A clip that already lives elsewhere in public/, by its own address (never a copy of it). */
  file?: string;
}

export const afbMedia = {
  /**
   * The opening: the very film of the homepage's "Art for Brands" section, by its
   * address. Its poster is the same frame as the homepage's small poster (2.5 s
   * in), taken at the film's full size so it stays sharp on a large panel.
   */
  AFB_HERO: { still: "art-for-brands/hero", file: "/videos/impact-murals-art-for-brands.mp4" },
  /** The link preview (share picture): the finished BMW art car, cropped to 1200 x 630. */
  SHARE_PREVIEW: { still: "events/bmw-result" },
  /** The BMW project: /automotive's own clip and poster, and the finished car (a photograph of the Events folder), by address, never copied. */
  BMW_PROCESS: { still: "automotive/bmw-binance-main", clip: "automotive/bmw-binance-main" },
  BMW_RESULT: { still: "events/bmw-result" },
  /**
   * The Finance House mural: the underground car-park wall with a boy running
   * between two open yellow doors. The owner confirmed on 15 December 2026 that
   * this is the Finance House project. The film is cut from the studio's own clip
   * of that wall; the photograph is the one the Events folder already holds.
   */
  FINANCE_HOUSE_FILM: { still: "art-for-brands/finance-house-film", clip: "art-for-brands/finance-house-film" },
  FINANCE_HOUSE_PHOTO: { still: "events/gallery-car-park-boy" },
  /** "ARTIST-LED. PROJECT-DRIVEN.": artists at work on different jobs, cut from the studio's own clips. */
  STUDIO_AT_WORK: { still: "art-for-brands/studio", clip: "art-for-brands/studio" }
} as const satisfies Record<string, AfbMediaSource>;

export type AfbSlot = keyof typeof afbMedia;

/** The owner's SEO fields. BaseLayout adds " | Impact Murals" to the title. */
export const afbSeo = {
  title: "Art for Brands & Campaigns",
  description:
    "Dubai-based artist-led studio developing and producing murals, custom artworks and brand activations for brands and creative agencies across the GCC."
} as const;

/** 01. Hero: the headline, one paragraph and the film. No button. */
export const hero = {
  /** The owner's title in three lines, so it breaks the same way at every width. Joined with one space it is "ART FOR BRANDS & CAMPAIGNS." */
  statementLines: ["ART FOR", "BRANDS &", "CAMPAIGNS."],
  intro: [
    "We work with agencies and creative teams to bring an artistic perspective to campaigns, product launches, branded spaces and experiences. We develop ideas, explore artistic techniques and take care of production with our team of artists."
  ],
  /** The small navigation at the top right: the jump to the contact block (a functional label, as on /events). */
  jump: "CONTACT",
  /** Accessible name of the logo, which leads to the studio's main page. */
  homeLabel: "Impact Murals home",
  alt: "A hand spraying paint from a can onto a curved panel in blue and pink light, from the studio's film of its work for brands",
  /** The accessible names of the film's pause and play button. */
  pauseLabel: "Pause video",
  playLabel: "Play video"
} as const;

/**
 * 02. Client logos, directly under the hero, in one quiet row, no heading and no
 * caption. Only authentic files that exist: BMW Group, Louis Vuitton, Jetour and
 * iCAUR are the files the owner approved for /automotive (src/assets/automotive-brands/),
 * Finance House and Binance are the owner's own images from their portfolio document
 * (src/assets/events-brands/). The order alternates industries. L'Oréal is on the
 * owner's list and has no file: it is not drawn (no mark is ever drawn or redrawn).
 * Majid Al Futtaim and Carrefour are never shown.
 */
export const brands = {
  ariaLabel: "Brands we have worked with",
  items: [
    { id: "bmw-group", source: "automotive-brands", alt: "BMW Group" },
    { id: "louis-vuitton", source: "automotive-brands", alt: "Louis Vuitton" },
    { id: "finance-house", source: "events-brands", alt: "Finance House" },
    { id: "binance", source: "events-brands", alt: "Binance" },
    { id: "jetour", source: "automotive-brands", alt: "Jetour" },
    { id: "icaur", source: "automotive-brands", alt: "iCAUR" }
  ]
} as const;

/** 03. What we do: an introduction and the three offers, without pictures. */
export const whatWeDo = {
  headline: "WHAT WE DO.",
  intro: "We explore how art can contribute to a creative brief, whether the idea is already defined or still taking shape.",
  offers: [
    {
      title: "CAMPAIGNS & BRANDED SPACES",
      /** Where the title breaks on screen; joined with one space it is the title. */
      lines: ["CAMPAIGNS &", "BRANDED SPACES"],
      body: "Hand-painted murals, artistic installations and painted environments developed around brand identities, advertising campaigns, retail spaces and creative concepts."
    },
    {
      title: "PRODUCTS & ARTISTIC COLLABORATIONS",
      /** Where the title breaks on screen; joined with one space it is the title. */
      lines: ["PRODUCTS & ARTISTIC", "COLLABORATIONS"],
      body: "Artistic interpretations of products and brand identities through custom-painted objects, vehicles, commissioned artworks and limited-edition pieces."
    },
    {
      title: "LIVE ART & ACTIVATIONS",
      /** Where the title breaks on screen; joined with one space it is the title. */
      lines: ["LIVE ART &", "ACTIVATIONS"],
      body: "Live painting performances, product customisation and interactive artworks for launches, campaigns and brand experiences."
    }
  ]
} as const;

/** 04. The BMW project, in the owner's words. The title is set in two lines (it joins with one space into the owner's title). */
export const bmw = {
  titleLines: ["BMW M5 TOURING /", "BINANCE BLOCKCHAIN WEEK."],
  body: [
    "For AGMC's activation at Binance Blockchain Week in Dubai, Alexis turned a BMW M5 Touring into a canvas, creating a temporary hand-painted interpretation of the vehicle.",
    "The artwork was created live outside Coca-Cola Arena, making the artistic process part of the brand experience."
  ],
  /** AGMC's own article, the same link as /automotive and /events (new tab). */
  article: {
    label: "FEATURED BY AGMC",
    href: "https://www.agmc.com/en/news/agmc-supported-the-future-of-blockchain-with-binance-blockchain-week-2025"
  },
  alt: "A BMW painted live during Binance Blockchain Week: an artist at work on the hood, then close views of the finished livery",
  detailAlt: "The finished BMW M5 Touring seen from behind, hand-painted in blue, yellow and red, parked at sunset with a surfboard on its roof"
} as const;

/**
 * 05. The Finance House mural, in the owner's words, with a film of the wall and
 * its photograph. The section never shows another project's mural.
 */
export const financeHouse = {
  titleLines: ["FINANCE HOUSE /", "ABU DHABI."],
  body: [
    "A large-scale mural transforming a car park wall into an imagined opening onto a garden.",
    "Through figurative painting and perspective, the artwork plays with the architecture of the space, creating the impression of a scene extending beyond the wall."
  ],
  filmAlt: "The Finance House mural in the car park: a visitor photographs the finished wall, painters work from a ladder and on the boy's face, then a close view of the figure",
  photoAlt: "The Finance House mural in Abu Dhabi: a smiling boy in a hat runs between two open yellow doors into a garden, hand-painted on a car park wall"
} as const;

/** 06. About the studio, in the owner's words. */
export const about = {
  headline: "ARTIST-LED. PROJECT-DRIVEN.",
  body: [
    "Impact Murals is a Dubai-based art studio led by Alexis, a French artist and creative director with 15 years of hands-on experience.",
    "From realism and graphic compositions to calligraphy and mixed media, we work across different artistic styles and techniques, bringing together the artists and specialists best suited to each project.",
    "Alexis leads the artistic direction and remains personally involved throughout production.",
    "Based in Dubai, working across the GCC and Europe."
  ],
  alt: "The studio at work: an artist with a spray can at a launch, an artist painting a vehicle, another painting a large wall and an artist explaining a project"
} as const;

/** 07. Scope and budget (the key keeps its earlier name): no range, no amount and no percentage. */
export const pricing = {
  headline: "SCOPE & BUDGET.",
  lead: "Each project is priced individually, depending on the artistic approach, scale, materials and production requirements.",
  flexible:
    "If you have a budget in mind, we can explore different approaches and formats to find the most suitable direction for your project.",
  deposit: "A deposit is required to confirm the project and begin creative development."
} as const;

/** 08. How we work, in four steps. */
export const process = {
  headline: "HOW WE WORK.",
  steps: [
    {
      title: "THE BRIEF",
      body: "We discuss your ideas, the brand, the creative objectives and any specific requirements. It's also an opportunity to exchange ideas and explore what could work for the project."
    },
    {
      title: "THE PROPOSAL",
      body: "Based on our discussion, we put together a proposal outlining the recommended artistic direction, possible formats, scope of work, timeline and quotation."
    },
    {
      title: "CREATIVE DEVELOPMENT",
      body: "Once the project is confirmed, we develop the agreed artistic direction in collaboration with your team, refining the design and technical details according to the project's needs."
    },
    {
      title: "THE PRODUCTION",
      body: "We coordinate the artists, materials and production requirements, managing the execution whether in the studio or on site."
    }
  ]
} as const;

/** 09. Contact. The contact values come from src/content/global.ts, as on /events. */
export const contact = {
  headline: "LET'S TALK IDEAS.",
  body: [
    "Tell us what you're working on. We'd be happy to explore how art could contribute to your next project."
  ],
  /** The label over the two direct routes. */
  routes: "GET IN TOUCH",
  site: { label: "EXPLORE IMPACT MURALS" },
  whatsapp: "WHATSAPP",
  email: "EMAIL",
  location: "Dubai, UAE"
} as const;
