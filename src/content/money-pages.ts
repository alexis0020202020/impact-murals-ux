import type { MoneyMediaSource } from "@/lib/money-page-media";

/**
 * Configuration of the SEO money pages that share one template
 * (src/components/money-page/MoneyPage.astro, routed by src/pages/[...money].astro):
 *
 *   /what-we-do/public-art/large-scale-murals          /gcc
 *   /what-we-do/art-for-brands/live-painting           /saudi-arabia/murals
 *   /what-we-do/art-for-brands/creative-workshops      /saudi-arabia/live-painting
 *   /what-we-do/art-for-brands/product-customisation   /qatar
 *   /what-we-do/art-for-brands/brand-activations       /kuwait
 *
 * The words are not here: each page's public copy is src/content/money-pages/<id>.md,
 * extracted from the owner's final documents (scripts/extract-money-pages.mjs). This
 * file holds what is not copy: the address, the brief service its buttons open, the
 * opening (variant, film, picture description), the media of the sections that carry
 * one, and the few sections whose presentation is not what their shape suggests
 * (docs/MONEY-PAGES-CONTENT.md). To add a page: its Markdown file, one entry here, and
 * a route entry in src/lib/routes.ts for a new address.
 *
 * Murals (src/pages/what-we-do/art-for-places/murals.astro) is the validated page this
 * template comes from and keeps its own composition.
 */

/** How a section is drawn. Chosen from the section's shape when a page does not say (src/lib/money-page-plan.ts). */
export type SectionKind = "prose" | "rows" | "columns" | "cards" | "work" | "process" | "pricing" | "links" | "faq" | "contact";

export interface MoneyMediaEntry extends MoneyMediaSource {
  /** What the picture shows: a description, never a claim about a client or a place. */
  alt: string;
}

export interface SectionSetting {
  kind?: SectionKind;
  /** A media entry shown across the top of the section, behind its title (the band of "Where we paint" on Murals). */
  band?: string;
  /** The word of the title cut like the mark. */
  cut?: string;
  /** For a `work` section: the media of each item, by position (one or two entries). */
  workMedia?: string[][];
  /** For a `work` section made of a caption only (no H3): its picture. */
  media?: string;
}

export interface MoneyPageConfig {
  id: string;
  path: string;
  /** The capability record the page replaces, for the pages that already exist (breadcrumb, related guides). */
  capability?: { offerKey: string; slug: string };
  /** The brief service its buttons open (src/content/brief.ts). Empty: the visitor picks. */
  service: string;
  /** The label of the page in the visible breadcrumb. */
  crumb: string;
  hero: {
    /** stage: the film across the width; portrait: an upright film at the right of the stage; type: no picture, the mark and the headline. */
    variant: "stage" | "portrait" | "type";
    media?: string;
    /** The word of the headline cut like the mark. */
    cut: string;
    /** Where the picture is anchored when the frame crops it (CSS object-position). */
    position?: string;
  };
  /** The strip of marks under the first button: a caption says what it covers where the page is not about the UAE. */
  brands: { caption?: string };
  media: Record<string, MoneyMediaEntry>;
  sections?: Record<string, SectionSetting>;
  /** A section drawn earlier than the copy has it: its title, then the title of the section it stands before (the hub puts its markets near the top). */
  moveBefore?: Record<string, string>;
  /**
   * The ids the page's previous version carried (its table of contents linked to them, and a visitor or another
   * site may link to one): each is kept as an anchor on the section that now answers the same question, by title.
   */
  legacyAnchors?: Record<string, string>;
  /** Where "Explore selected work" goes when the page has no section of selected work: the title of the section that shows it. */
  workAnchor?: string;
  /** The contact block: the word of the title cut like the mark. */
  contactCut: string;
  schema: { name: string; serviceType: string; areas: Array<{ type: "City" | "Country"; name: string }> };
}

/* ---------------------------------------------------------- shared media */

/**
 * The studio's own films and pictures, read by name and never copied (docs/MONEY-PAGES-MEDIA.md).
 * A page names the entries it uses in its own `media` map, so a picture is described once.
 */
const studioFilm: MoneyMediaEntry = {
  still: "murals/studio-hero-poster",
  file: "/videos/impact-murals-studio.mp4",
  alt: "A hand in a thin glove spraying green paint from a can onto a blue wall, the black outline of a mural already drawn beside it"
};
const bmwFilm: MoneyMediaEntry = {
  still: "automotive/bmw-binance-main",
  clip: "automotive/bmw-binance-main",
  alt: "An artist painting by hand on the bonnet of a BMW M5 Touring during a live activation"
};
const bmwResult: MoneyMediaEntry = {
  still: "events/bmw-result",
  alt: "The finished BMW M5 Touring, painted with blue and yellow diamond shapes, parked at sunset outside the venue"
};
const carPark: MoneyMediaEntry = {
  still: "events/gallery-car-park-boy",
  alt: "A mural in a car park of a small boy sitting between two open yellow doors, in a painted garden"
};
const collaborative: MoneyMediaEntry = {
  still: "events/loreal-workshop",
  alt: "Hands in blue gloves working together on a large cardboard artwork at a workshop table"
};
const jetour: MoneyMediaEntry = {
  still: "automotive/jetour-launch",
  clip: "automotive/jetour-launch",
  alt: "A white SUV with a guest inside, shown at a brand launch event"
};
const icaur: MoneyMediaEntry = {
  still: "automotive/icaur-launch",
  clip: "automotive/icaur-launch",
  alt: "A white SUV beneath launch banners at a brand event"
};
const studioAtWork: MoneyMediaEntry = {
  still: "automotive/studio-at-work",
  file: "/videos/impact-murals-studio.mp4",
  alt: "The studio at work: an artist spraying a wall, a painter on a scaffold, guests at an unveiling"
};

/* Pictures with no film, the opening of the pages that had none (a still is a complete opening; no film is forced). */
const workshopHands: MoneyMediaEntry = {
  still: "events/offer-workshop",
  alt: "Gloved hands spreading pink and yellow paint across a canvas at an art workshop"
};
const paintedBmw: MoneyMediaEntry = {
  still: "automotive/bmw-binance-detail",
  alt: "A BMW M5 Touring hand-painted with blue and yellow graphics, shown on a platform at a brand event with the city behind"
};
const eyeMural: MoneyMediaEntry = {
  still: "events/offer-live-painting",
  alt: "An artist in a black cap spraying the green iris of a large painted eye on a wall"
};
/* The Art for Brands film, as the validated Art for Brands page opens: its poster is the artist lettering a car door. */
const artForBrandsFilm: MoneyMediaEntry = {
  still: "art-for-brands/hero",
  file: "/videos/art-for-brands/hero-film.mp4",
  alt: "An artist in a black shirt painting blue lettering by hand on the door of a car"
};

/* Pictures from the studio's own portfolio archive, laid behind the title of a section of rows (the "Where we paint" pattern of the Murals page). No caption. */
const bandScaffold: MoneyMediaEntry = {
  still: "murals/band-scaffold",
  alt: "An artist in a yellow hard hat and a respirator spraying a wall from a scaffold, a ladder beside them"
};
const bandGardenWall: MoneyMediaEntry = {
  still: "murals/band-garden-wall",
  alt: "A mural of flowers, a smiling sun and paper boats painted along two garden walls beside houses and palm trees"
};
const bandBlueFace: MoneyMediaEntry = {
  still: "murals/band-blue-face",
  alt: "A woman's face with closed eyes painted in orange, white and blue on a blue wall"
};

const UAE_STRIP = { caption: "Brands we have worked with in the UAE" } as const;
const area = (type: "City" | "Country", name: string) => ({ type, name }) as const;

/* ----------------------------------------------------------------- pages */

export const moneyPages: MoneyPageConfig[] = [
  {
    id: "large-scale-murals",
    path: "/what-we-do/public-art/large-scale-murals",
    capability: { offerKey: "public-art", slug: "large-scale-murals" },
    service: "public-art",
    crumb: "Large-Scale Murals",
    hero: { variant: "portrait", media: "HERO", cut: "murals" },
    brands: {},
    media: {
      /* The Public Art film, made for this offer: a painter on a lifting platform, a spray can, the wall being finished. */
      HERO: {
        still: "murals/platform-poster",
        file: "/videos/impact-murals-public-art-large-scale-murals.mp4",
        alt: "A painter in high-visibility gear working from a blue lifting platform raised against a wall, a hazy city skyline behind"
      },
      FACADE: { still: "events/gallery-facade-eyes", alt: "Green eyes and orange lettering painted across a yellow building facade" }
    },
    sections: { "Large murals for buildings and developments": { kind: "rows", band: "FACADE", cut: "buildings" } },
    workAnchor: "Large murals for buildings and developments",
    legacyAnchors: {
      "designed-to-read-at-the-right-distance": "Designing large-scale murals",
      "large-scale-changes-the-project": "Designing large-scale murals",
      "surface-and-materials": "Exterior murals in the Gulf climate",
      "access-is-part-of-the-production-plan": "Site access and production requirements",
      "team-sequencing-and-site-coordination": "Site access and production requirements",
      "approved-artwork-or-open-brief": "How we work",
      "what-to-send": "Discuss your large-scale mural project"
    },
    contactCut: "mural",
    schema: {
      name: "Large-scale and exterior murals",
      serviceType: "Large-scale mural design and hand-painted exterior murals",
      areas: [area("City", "Dubai"), area("City", "Abu Dhabi"), area("Country", "United Arab Emirates")]
    }
  },
  {
    id: "live-painting",
    path: "/what-we-do/art-for-brands/live-painting",
    capability: { offerKey: "art-for-brands", slug: "live-painting" },
    service: "live-painting",
    crumb: "Live Painting",
    hero: { variant: "portrait", media: "HERO", cut: "painting", position: "50% 38%" },
    brands: {},
    media: { HERO: bmwFilm, RESULT: bmwResult, BAND: bandScaffold },
    sections: { "Live painting in action": { kind: "work", workMedia: [["RESULT"]] }, "Live painting formats": { kind: "rows", band: "BAND", cut: "formats" } },
    /* The process stands after the formats, not after the seventh section. */
    moveBefore: { "How we work": "Live painting for different event environments" },
    legacyAnchors: {
      "live-art-can-take-different-forms": "Live painting formats",
      "developed-around-the-brand-and-moment": "Live painting concepts",
      "planned-for-real-event-conditions": "Venue and setup requirements",
      "the-artist-changes-the-experience": "Live painting for launches and events",
      "when-the-process-is-part-of-the-experience": "Live painting in action",
      "content-can-come-naturally-from-the-process": "Live painting in action"
    },
    contactCut: "painting",
    schema: {
      name: "Live painting for events",
      serviceType: "Artist-led live painting for brand events",
      areas: [area("City", "Dubai"), area("City", "Abu Dhabi"), area("Country", "United Arab Emirates")]
    }
  },
  {
    id: "creative-workshops",
    path: "/what-we-do/art-for-brands/creative-workshops",
    capability: { offerKey: "art-for-brands", slug: "creative-workshops" },
    service: "workshops",
    crumb: "Creative Workshops",
    hero: { variant: "portrait", media: "HERO", cut: "workshops", position: "50% 50%" },
    brands: {},
    media: { HERO: workshopHands, WORKSHOP: collaborative },
    sections: { "Selected workshop work": { kind: "work", media: "WORKSHOP" } },
    moveBefore: { "How we work": "Workshops for company events" },
    legacyAnchors: {
      "possible-workshop-formats": "Creative workshop formats",
      "start-with-the-people-in-the-room": "Art workshops for corporate teams",
      "the-artist-leads-the-experience": "Artists and workshop concepts",
      "what-should-people-leave-with": "Collaborative artwork for your workplace",
      "practical-planning": "Planning the workshop at your venue",
      "one-session-or-a-repeatable-programme": "Planning workshops for large groups"
    },
    contactCut: "workshop",
    schema: {
      name: "Corporate art workshops and team building",
      serviceType: "Artist-led corporate art workshops",
      areas: [area("City", "Dubai"), area("City", "Abu Dhabi"), area("Country", "United Arab Emirates")]
    }
  },
  {
    id: "product-customisation",
    path: "/what-we-do/art-for-brands/product-customisation",
    capability: { offerKey: "art-for-brands", slug: "product-customisation" },
    service: "live-customisation",
    crumb: "Product Customisation",
    hero: { variant: "portrait", media: "HERO", cut: "customisation", position: "70% 60%" },
    brands: {},
    media: { HERO: paintedBmw },
    moveBefore: { "How we work": "Guest flow and artist capacity" },
    legacyAnchors: {
      "developed-around-the-brand": "Product artwork and design options",
      "from-one-hero-object-to-live-personalisation": "Live customisation formats",
      "live-or-pre-produced": "Customisation for different quantities",
      "materials-durability-and-use": "Product suitability and preparation",
      "throughput-changes-the-creative-system": "Guest flow and artist capacity",
      "what-can-be-customised": "Hand-painted products and objects"
    },
    contactCut: "customisation",
    schema: {
      name: "Live product customisation for events",
      serviceType: "Hand-painted live product personalisation",
      areas: [area("City", "Dubai"), area("City", "Abu Dhabi"), area("Country", "United Arab Emirates")]
    }
  },
  {
    id: "brand-activations",
    path: "/what-we-do/art-for-brands/brand-activations",
    capability: { offerKey: "art-for-brands", slug: "brand-activations" },
    service: "brand-activations",
    crumb: "Brand Activations",
    hero: { variant: "portrait", media: "HERO", cut: "activations", position: "50% 40%" },
    brands: {},
    media: {
      /* The Art for Brands montage, in the lighter copy made for the Events page. */
      HERO: artForBrandsFilm,
      JETOUR: jetour,
      ICAUR: icaur
    },
    sections: { "Selected activation work": { kind: "work", workMedia: [["JETOUR", "ICAUR"]] } },
    moveBefore: { "How we work": "Industries and event types" },
    legacyAnchors: {
      "built-into-the-event": "Art for campaigns and launches",
      "from-campaign-direction-to-physical-experience": "Creative and production coordination",
      "possible-activation-formats": "Artistic formats for brand activations",
      "what-role-should-the-art-play": "Choosing an activation format",
      "working-with-the-wider-team": "Working with brands and agencies"
    },
    contactCut: "campaign",
    schema: {
      name: "Art-led brand activations",
      serviceType: "Art direction and artistic production for brand activations",
      areas: [area("City", "Dubai"), area("Country", "United Arab Emirates")]
    }
  },
  {
    id: "gcc",
    path: "/gcc",
    service: "",
    crumb: "GCC",
    hero: { variant: "stage", media: "HERO", cut: "GCC" },
    brands: UAE_STRIP,
    media: { HERO: studioFilm, BMW: bmwFilm, CAR_PARK: carPark, COLLAB: collaborative, BAND: bandBlueFace },
    sections: {
      "Selected work": { kind: "work", workMedia: [["BMW"], ["CAR_PARK"], ["COLLAB"]] },
      "Making a regional idea work in each market": { kind: "rows", band: "BAND", cut: "market" },
      Markets: { kind: "cards" }
    },
    moveBefore: { Markets: "Selected work" },
    contactCut: "regional",
    schema: {
      name: "Art direction and production across the GCC",
      serviceType: "Regional art direction, murals and live art commissions",
      areas: [
        area("Country", "United Arab Emirates"),
        area("Country", "Saudi Arabia"),
        area("Country", "Qatar"),
        area("Country", "Kuwait")
      ]
    }
  },
  {
    id: "saudi-arabia-murals",
    path: "/saudi-arabia/murals",
    service: "murals",
    crumb: "Saudi Arabia: Murals",
    hero: { variant: "portrait", media: "HERO", cut: "mural", position: "50% 45%" },
    brands: UAE_STRIP,
    media: {
      /* The Art for Places film: an artist on a ladder painting a large black and white figure on a tall interior wall. */
      HERO: {
        still: "murals/places-poster",
        file: "/videos/impact-murals-art-for-places.mp4",
        alt: "An artist standing on a ladder beside a scaffold tower, painting a large black and white winged figure on a tall wall"
      },
      CAR_PARK: carPark,
      STUDIO: studioAtWork,
      BAND: bandGardenWall
    },
    sections: {
      "Selected work": { kind: "work", workMedia: [["CAR_PARK"], ["STUDIO"]] },
      "Large-scale and exterior murals": { kind: "rows", band: "BAND", cut: "exterior" }
    },
    contactCut: "mural",
    schema: {
      name: "Commercial murals in Saudi Arabia",
      serviceType: "Hand-painted commercial and large-scale murals",
      areas: [area("City", "Riyadh"), area("City", "Jeddah"), area("Country", "Saudi Arabia")]
    }
  },
  {
    id: "saudi-arabia-live-painting",
    path: "/saudi-arabia/live-painting",
    service: "live-painting",
    crumb: "Saudi Arabia: Live Painting",
    hero: { variant: "portrait", media: "HERO", cut: "Saudi Arabia", position: "30% 50%" },
    brands: UAE_STRIP,
    media: { HERO: eyeMural, BMW: bmwFilm, LAUNCH: jetour, LAUNCH_B: icaur, COLLAB: collaborative },
    sections: { "Selected work": { kind: "work", workMedia: [["BMW"], ["LAUNCH", "LAUNCH_B"], ["COLLAB"]] } },
    contactCut: "campaign",
    schema: {
      name: "Live painting and brand activations in Saudi Arabia",
      serviceType: "Live painting, art-led brand activations and participatory art",
      areas: [area("City", "Riyadh"), area("Country", "Saudi Arabia")]
    }
  },
  {
    id: "qatar",
    path: "/qatar",
    service: "",
    crumb: "Qatar",
    hero: { variant: "stage", media: "HERO", cut: "Doha" },
    brands: UAE_STRIP,
    media: {
      HERO: studioFilm,
      CAR_PARK: carPark,
      LAUNCH: icaur
    },
    sections: { "Selected work": { kind: "work", workMedia: [["CAR_PARK"], ["LAUNCH"]] } },
    contactCut: "Qatar",
    schema: {
      name: "Murals and live painting in Qatar",
      serviceType: "Commercial murals, commissioned artwork and live painting",
      areas: [area("City", "Doha"), area("Country", "Qatar")]
    }
  },
  {
    id: "kuwait",
    path: "/kuwait",
    service: "live-painting",
    crumb: "Kuwait",
    hero: { variant: "portrait", media: "HERO", cut: "Kuwait" },
    brands: UAE_STRIP,
    media: { HERO: icaur, LAUNCH: jetour, COLLAB: collaborative },
    sections: { "Selected work from the UAE": { kind: "work", workMedia: [["LAUNCH"], ["COLLAB"]] } },
    contactCut: "Kuwait",
    schema: {
      name: "Live painting and art for brands in Kuwait",
      serviceType: "Live painting, art-led retail activations and corporate art workshops",
      areas: [area("Country", "Kuwait")]
    }
  }
];

export const moneyPageById = (id: string): MoneyPageConfig => {
  const page = moneyPages.find((entry) => entry.id === id);
  if (!page) throw new Error(`[money-pages] No configuration for "${id}".`);
  return page;
};

/** Capability records the template renders in place of the generic capability page. */
export const moneyCapabilityKeys = new Set(
  moneyPages.filter((page) => page.capability).map((page) => `${page.capability!.offerKey}/${page.capability!.slug}`)
);

/** The money pages' own headline of a media group in the contact and Related blocks. */
export const MONEY_PAGE_RELATED_HEADING = "RELATED GUIDES & INSIGHTS";
