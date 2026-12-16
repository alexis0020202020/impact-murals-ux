/**
 * /art-for-brands: page copy and media slots. Online but unlisted (noindex, in
 * no sitemap, linked from nowhere).
 *
 * The copy is the owner's brief of 15 December 2026 ("IMPACT MURALS — ART FOR
 * BRANDS LANDING PAGE"), stored exactly as written; tests/art-for-brands.test.mjs
 * holds the same text typed independently and fails if the two ever differ. The
 * only words that are not the owner's are the functional labels (the small
 * contact link, the label over the two contact routes, the arrows), the
 * accessible names of the logo strip and of the video controls, the short
 * factual captions under the two pictures of "WHAT WE DO." and every picture's
 * description (`alt`). Two case-study titles are stored as the lines they are
 * set in (`titleLines`): joined with one space they are the owner's title.
 *
 * Nothing here is invented: no client, project, date, result or claim beyond the
 * owner's words. Presentation lives in src/components/art-for-brands/ and the
 * styles in src/styles/art-for-brands.css, which extends /automotive's.
 *
 * Every media slot names real files: a `still` (a picture, or the poster of a
 * clip) and optionally a `clip`, each as "<folder>/<stem>" where the folder is
 * `art-for-brands`, `events` or `automotive` (src/assets/<folder>/<stem>.jpg,
 * public/videos/<folder>/<stem>.mp4). A slot marked `optional` that has no file
 * is simply not drawn (the Finance House film, see docs/ART-FOR-BRANDS-MEDIA.md).
 */

export interface AfbMediaSource {
  /** "<folder>/<stem>" of the still (or the poster of the clip). */
  still: string;
  /** "<folder>/<stem>" of a muted looping clip in public/videos, when the slot moves. */
  clip?: string;
  /** Address of a clip that lives elsewhere on the site, reused as is (never copied). */
  sharedClip?: "studio";
  /** A slot that may have no file yet: the media is then not drawn at all. */
  optional?: boolean;
}

export const afbMedia = {
  /** The opening: a film cut from the studio's own clips (murals, a painting on canvas, spray cans, a finished wall), 720 x 960, silent, over its first frame. */
  AFB_HERO: { still: "art-for-brands/hero", clip: "art-for-brands/hero" },
  /** The link preview (share picture): a finished mural, cropped to 1200 x 630. Not drawn on the page. */
  SHARE_PREVIEW: { still: "events/gallery-little-prince" },
  /** "WHAT WE DO.": a mural being painted, and a painted artwork. */
  WWD_MURAL: { still: "art-for-brands/mural-eye" },
  WWD_ARTWORK: { still: "art-for-brands/artwork-tiger" },
  /** The BMW project: /automotive's own clip and poster, and the finished car (a photograph of the Events folder), by address, never copied. */
  BMW_PROCESS: { still: "automotive/bmw-binance-main", clip: "automotive/bmw-binance-main" },
  BMW_RESULT: { still: "events/bmw-result" },
  /**
   * The Finance House mural: the underground car-park wall with a boy running between
   * two open yellow doors, signed and dated 2025. The owner confirmed on 15 December
   * 2026 that this is the Finance House project. The photograph is the one the Events
   * folder already holds (a cut of the owner's "Selected Projects" portfolio), by
   * address, never copied. A required slot: the build fails if the file goes missing.
   *
   * There is no film of the finished wall. The only footage of it is the studio clip
   * already shown further down this page, so the section does not repeat it. A film
   * made for this project can still be added: drop
   * `src/assets/art-for-brands/finance-house-film.jpg` (poster) and
   * `public/videos/art-for-brands/finance-house-film.mp4` and the section lays itself
   * out around both (docs/ART-FOR-BRANDS-MEDIA.md).
   */
  FINANCE_HOUSE_FILM: { still: "art-for-brands/finance-house-film", clip: "art-for-brands/finance-house-film", optional: true },
  FINANCE_HOUSE_PHOTO: { still: "events/gallery-car-park-boy" },
  /** The studio clip of the homepage, reused by address; its poster is the first frame the Automotive page already ships. */
  STUDIO_AT_WORK: { still: "automotive/studio-at-work", sharedClip: "studio" }
} as const satisfies Record<string, AfbMediaSource>;

export type AfbSlot = keyof typeof afbMedia;

/** The owner's SEO fields. BaseLayout adds " | Impact Murals" to the title. */
export const afbSeo = {
  title: "Art for Brands & Creative Collaborations in Dubai",
  description:
    "Artist-led studio creating murals, custom artworks and brand activations for creative agencies, marketing teams and brands across Dubai and the GCC."
} as const;

/** 01. Hero: the headline, one paragraph and the film. No button. */
export const hero = {
  /** The owner's title in three lines, so it breaks the same way at every width. Joined with one space it is "MURALS, CUSTOM ART & BRAND ACTIVATIONS." */
  statementLines: ["MURALS,", "CUSTOM ART &", "BRAND ACTIVATIONS."],
  intro: [
    "We work with brands, agencies and creative teams to create art for campaigns, product launches and branded spaces, from the initial concept to the finished artwork."
  ],
  /** The small navigation at the top right: the jump to the contact block (a functional label, as on /events). */
  jump: "CONTACT",
  alt: "A film of the studio at work: spray paint on a blue wall, a painter on a scaffold, a painting taking shape on canvas, a painter on a lift above the city, spray cans and a finished mural",
  /** The accessible names of the film's pause and play button. */
  pauseLabel: "Pause video",
  playLabel: "Play video"
} as const;

/**
 * 02. Client logos, directly under the hero, in one quiet row, no heading and no
 * caption. Only authentic files that exist: BMW Group, Louis Vuitton, Jetour and
 * iCAUR are the files the owner approved for /automotive (src/assets/automotive-brands/),
 * Finance House and Binance are the owner's own images from their portfolio document
 * (src/assets/events-brands/). L'Oréal is on the owner's list and has no file: it is not
 * drawn (no mark is ever drawn or redrawn). Majid Al Futtaim and Carrefour are never shown.
 * `id` is the file's name; `source` is the folder it lives in; `ariaLabel` and `alt` are
 * for screen readers only.
 */
export const brands = {
  ariaLabel: "Brands we have worked with",
  items: [
    { id: "bmw-group", source: "automotive-brands", alt: "BMW Group" },
    { id: "finance-house", source: "events-brands", alt: "Finance House" },
    { id: "louis-vuitton", source: "automotive-brands", alt: "Louis Vuitton" },
    { id: "jetour", source: "automotive-brands", alt: "Jetour" },
    { id: "icaur", source: "automotive-brands", alt: "iCAUR" },
    { id: "binance", source: "events-brands", alt: "Binance" }
  ]
} as const;

/**
 * 03. What we do: the three offers at the left and, at the right, two pictures of
 * the studio's work at one height: a mural being painted and a painted artwork.
 * `pictures` holds the factual captions (descriptions of what is shown, no project
 * names: none is recorded for these two) and the pictures' descriptions.
 */
export const whatWeDo = {
  headline: "WHAT WE DO.",
  offers: [
    {
      title: "MURALS & PAINTED SPACES",
      body: "Hand-painted murals for advertising campaigns, retail environments, offices and branded spaces. We develop artwork around your message, visual identity or existing creative direction."
    },
    {
      title: "CUSTOM ART & BRAND COLLABORATIONS",
      body: "Artistic interpretations of products, objects and brand identities. From painted vehicles and custom pieces to installations and limited-edition creations, developed around a specific concept or campaign."
    },
    {
      title: "LIVE ART & BRAND ACTIVATIONS",
      body: "Live painting, interactive installations and collaborative artworks for launches, campaigns and brand experiences, where the creative process itself becomes part of the activation."
    }
  ]
} as const;

export const pictures = {
  mural: {
    caption: "Hand-painted mural",
    alt: "An artist in a cap spray-painting the green iris of a giant eye on a mural, in blue, orange and yellow"
  },
  artwork: {
    caption: "Painted artwork",
    alt: "A hand-painted tiger's face in black, orange, red and white, on a large artwork"
  }
} as const;

/**
 * 04. The BMW project, in the owner's words. The title is set in two lines (it joins
 * with one space into the owner's title); there is no eyebrow.
 */
export const bmw = {
  titleLines: ["BMW M5 TOURING /", "BINANCE BLOCKCHAIN WEEK."],
  body: [
    "For AGMC's activation at Binance Blockchain Week in Dubai, Alexis hand-painted a BMW M5 Touring, using the vehicle itself as a canvas.",
    "The project brought a different visual interpretation to the car, with the artwork taking shape live in front of visitors outside Coca-Cola Arena."
  ],
  /** AGMC's own article, the same link as /automotive and /events (new tab). The arrow is drawn separately, hidden from screen readers. */
  article: {
    label: "FEATURED BY AGMC: READ THE ARTICLE",
    arrow: "→",
    href: "https://www.agmc.com/en/news/agmc-supported-the-future-of-blockchain-with-binance-blockchain-week-2025"
  },
  alt: "A BMW painted live during Binance Blockchain Week: an artist at work on the hood, then close views of the finished livery",
  detailAlt: "The finished BMW M5 Touring seen from behind, hand-painted in blue, yellow and red, parked at sunset with a surfboard on its roof"
} as const;

/**
 * 05. The Finance House mural, in the owner's words, with the photograph of the
 * wall (`afbMedia.FINANCE_HOUSE_PHOTO`, confirmed by the owner as this project).
 * The section never shows another project's mural.
 */
export const financeHouse = {
  titleLines: ["FINANCE HOUSE /", "ABU DHABI."],
  body: [
    "A hand-painted mural created for Finance House in Abu Dhabi, bringing a large-scale artwork into a corporate environment.",
    "The project explores a different way of introducing art into a brand's physical surroundings, making it an integral part of the space."
  ],
  /** Descriptions of the media (the film's is used only if a film is added). */
  filmAlt: "The Finance House mural being painted in Abu Dhabi",
  photoAlt: "The Finance House mural in Abu Dhabi: a smiling boy in a hat runs between two open yellow doors into a garden, hand-painted on a car park wall"
} as const;

/** 06. About the studio, in the owner's words. The clip beside it is the homepage's studio clip. */
export const about = {
  headline: "ARTIST-LED. PROJECT-DRIVEN.",
  body: [
    "Impact Murals is a Dubai-based art studio led by Alexis, a French artist and creative director with 15 years of hands-on experience.",
    "We work alongside brands and creative teams, bringing our artistic perspective to their projects and exploring how different styles, mediums and techniques can serve their ideas.",
    "For each project, we bring together the right artists and production specialists, with Alexis leading the artistic direction and remaining involved throughout production."
  ],
  alt: "The studio at work: an artist spray-painting a large mural, then the finished wall, with the people gathered around it"
} as const;

/** 07. Pricing: three sentences, no range and no percentage. */
export const pricing = {
  headline: "PRICING.",
  body: "Projects are priced individually, depending on the scope, artistic complexity, materials and production requirements.",
  flexible:
    "If you're working within a defined budget, we can explore different creative approaches, formats and scales to develop something that works within it.",
  deposit: "A deposit is required to confirm the project and begin creative development."
} as const;

/** 08. How we work, in three steps. */
export const process = {
  headline: "HOW WE WORK.",
  steps: [
    {
      title: "THE BRIEF",
      body: "We discuss your project, the brand, the message you want to communicate and any creative or production requirements."
    },
    {
      title: "THE CONCEPT",
      body: "We can develop artistic concepts from your brief, explore ideas alongside your creative team or work directly from an existing design."
    },
    {
      title: "THE PRODUCTION",
      body: "We select the artists, techniques and materials, coordinate the preparation and manage the artistic execution through to completion."
    }
  ]
} as const;

/** 09. Contact. The contact values come from src/content/global.ts, as on /events. */
export const contact = {
  headline: "LET'S TALK IDEAS.",
  body: [
    "Tell us what you're working on, whether you have a clear creative brief or are simply exploring how art could fit into a project."
  ],
  /** The label over the two direct routes. */
  routes: "GET IN TOUCH",
  site: { label: "EXPLORE IMPACT MURALS", arrow: "→" },
  whatsapp: "WHATSAPP",
  email: "EMAIL",
  location: "Dubai, UAE"
} as const;
