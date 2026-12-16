/**
 * /art-for-brands: page copy and media slots. Online but unlisted (noindex, in
 * no sitemap, linked from nowhere).
 *
 * The copy is the owner's final brief of 16 December 2026 ("FINAL ART DIRECTION,
 * UX & IMPLEMENTATION PASS"), stored exactly as written;
 * tests/art-for-brands.test.mjs holds the same text typed independently and fails
 * if the two ever differ. The only words that are not the owner's are the
 * functional labels (the small contact link, the label over the two contact
 * routes), the accessible names (logo strip, logo link, video controls), the one
 * factual caption under the workshop photograph and every picture's description
 * (`alt`). Two case-study titles are stored as the lines they are set in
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
}

export const afbMedia = {
  /** The opening: a film of different kinds of work (mural, art car, brush lettering, fine painting, large artwork, lift), silent, over its first frame. */
  AFB_HERO: { still: "art-for-brands/hero", clip: "art-for-brands/hero" },
  /** The link preview (share picture): the finished BMW art car, cropped to 1200 x 630. */
  SHARE_PREVIEW: { still: "events/bmw-result" },
  /** "WHAT WE DO.": a painted facade (a space) and a participatory artwork made with a brand's products. Events' own pictures, by address. */
  WWD_SPACE: { still: "events/gallery-facade-eyes" },
  WWD_COLLABORATION: { still: "events/loreal-workshop" },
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
  title: "Art for Brands & Creative Collaborations in Dubai",
  description:
    "Dubai-based artist-led studio developing and producing murals, custom artworks and brand activations for brands and creative agencies across the GCC."
} as const;

/** 01. Hero: the headline, one paragraph and the film. No button. */
export const hero = {
  /** The owner's title in three lines, so it breaks the same way at every width. Joined with one space it is "MURALS, CUSTOM ART & BRAND ACTIVATIONS." */
  statementLines: ["MURALS,", "CUSTOM ART &", "BRAND ACTIVATIONS."],
  intro: [
    "We work with brands, agencies and creative teams to develop and produce art for campaigns, products and branded spaces, from the first creative idea to the finished piece."
  ],
  /** The small navigation at the top right: the jump to the contact block (a functional label, as on /events). */
  jump: "CONTACT",
  /** Accessible name of the logo, which leads to the studio's main page. */
  homeLabel: "Impact Murals home",
  alt: "A film of the studio's work: a finished playground mural, Arabic calligraphy on a car at a brand launch, brush lettering, a detailed painting taking shape, a large tiger artwork being unrolled and painters on a lift above the city",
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

/** 03. What we do: the three offers and two pictures of different kinds of work. */
export const whatWeDo = {
  headline: "WHAT WE DO.",
  offers: [
    {
      title: "MURALS & PAINTED SPACES",
      body: "Hand-painted murals for advertising campaigns, retail environments and branded spaces. We develop artwork around your message, visual identity or existing creative direction."
    },
    {
      title: "CUSTOM ART & BRAND COLLABORATIONS",
      body: "From custom objects and temporary vehicle painting to artistic installations and limited-edition pieces, we explore different ways of interpreting a product, a brand's identity or a campaign concept through art."
    },
    {
      title: "LIVE ART & ACTIVATIONS",
      body: "Live painting, product customisation and participatory artworks for launches and campaigns, giving audiences the opportunity to watch the artwork take shape or contribute to the creative process."
    }
  ]
} as const;

/** The two pictures of "what we do". The facade has no recorded name or client, so it has no caption. */
export const pictures = {
  space: {
    alt: "Two large green eyes and orange lettering hand-painted across the yellow facade of a building"
  },
  collaboration: {
    caption: "L’Oréal / Al Noor Center workshop",
    alt: "Hands in blue gloves around a large sheet of brown cardboard marked with black lines, setting pink and red lip products into pools of pink paint"
  }
} as const;

/** 04. The BMW project, in the owner's words. The title is set in two lines (it joins with one space into the owner's title). */
export const bmw = {
  titleLines: ["BMW M5 TOURING /", "BINANCE BLOCKCHAIN WEEK."],
  body: [
    "For AGMC's activation at Binance Blockchain Week in Dubai, Alexis transformed a BMW M5 Touring into a hand-painted art piece.",
    "Created live outside Coca-Cola Arena, the artwork offered visitors a different way to experience the vehicle, with its transformation becoming part of the activation itself."
  ],
  /** AGMC's own article, the same link as /automotive and /events (new tab). */
  article: {
    label: "FEATURED BY AGMC: READ THE ARTICLE",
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
    "A large-scale mural created for Finance House in Abu Dhabi, transforming a car park wall into an imaginative scene through figurative painting and perspective.",
    "The painted doors and garden create the impression of a space beyond the wall, bringing an unexpected artistic dimension to an everyday environment."
  ],
  filmAlt: "The Finance House mural in the car park: a visitor photographs the finished wall, painters work from a ladder and on the boy's face, then a close view of the figure",
  photoAlt: "The Finance House mural in Abu Dhabi: a smiling boy in a hat runs between two open yellow doors into a garden, hand-painted on a car park wall"
} as const;

/** 06. About the studio, in the owner's words. */
export const about = {
  headline: "ARTIST-LED. PROJECT-DRIVEN.",
  body: [
    "Impact Murals is a Dubai-based art studio working across the GCC and Europe, led by Alexis, a French artist and creative director with 15 years of hands-on experience.",
    "We work across different artistic styles, mediums and techniques, bringing together the artists and production specialists best suited to each project's creative direction.",
    "Alexis leads the artistic direction and remains involved throughout production, whether painting himself or directing a larger team."
  ],
  alt: "The studio at work: an artist with a spray can at a launch, an artist painting a vehicle, another painting a large wall and an artist explaining a project"
} as const;

/** 07. How we work, in three steps. */
export const process = {
  headline: "HOW WE WORK.",
  steps: [
    {
      title: "THE BRIEF",
      body: "We discuss your objectives, audience, existing creative direction and any practical requirements for the project."
    },
    {
      title: "THE CONCEPT",
      body: "We can develop artistic concepts from your brief, explore ideas alongside your creative team or work directly from an existing design."
    },
    {
      title: "THE PRODUCTION",
      body: "We coordinate the artists, materials and technical preparation, working directly with your team to deliver the finished artwork."
    }
  ]
} as const;

/** 08. Pricing: no range and no percentage. Only the first sentence is emphasised. */
export const pricing = {
  headline: "PRICING.",
  lead: "Each project is priced individually.",
  scope: "Pricing depends on the scope, artistic complexity, materials and production requirements.",
  flexible:
    "If you have a defined budget, we can explore different creative approaches, formats and scales before confirming the scope of the project.",
  deposit: "Detailed design development begins once the project is confirmed with a deposit."
} as const;

/** 09. Contact. The contact values come from src/content/global.ts, as on /events. */
export const contact = {
  headline: "LET'S TALK IDEAS.",
  body: [
    "Tell us what you're working on, whether you have a clear creative brief or are simply exploring how art could fit into a project."
  ],
  /** The label over the two direct routes. */
  routes: "GET IN TOUCH",
  site: { label: "EXPLORE IMPACT MURALS" },
  whatsapp: "WHATSAPP",
  email: "EMAIL",
  location: "Dubai, UAE"
} as const;
