/**
 * /what-we-do/art-for-places/murals: the commercial murals page, the first
 * "master page" of the SEO plan. Copy and media slots.
 *
 * The copy is the owner's final editorial version (IMPACT_MURALS_COMMERCIAL_MURALS_COPY_FINAL.md,
 * 19 December 2026, "Plain-English copy review", section 2), stored word for word.
 * It replaces the earlier wording entirely: nothing of the previous version is kept
 * and nothing is rewritten here. Changes against the document, all mechanical:
 *   - no em dash in public copy (project rule): the Abu Dhabi caption's dash is a comma;
 *   - internal links use the site's own address form, without a trailing slash,
 *     which is the form every other link, canonical and sitemap entry uses;
 *   - the accessible names (links, films) and every picture's description (`alt`) are
 *     functional text, not copy.
 * The copy keeps the document's reading order; where the page shows a passage
 * elsewhere than the document does (the opening paragraph sits under the selected
 * work, not in the opening), it is still the same words.
 *
 * A paragraph may carry inline links written `[label](/path)`; the Rich component
 * draws them as real, crawlable anchors.
 *
 * Nothing is invented: no client, project, date, result, price, guarantee or review.
 * The gallery shows only the one mural whose identity the owner confirmed
 * (docs/MURALS-MEDIA.md). Presentation: src/components/murals/, src/styles/murals.css.
 */

export interface MuralsMediaSource {
  /** "<folder>/<stem>" of the still, in src/assets (or the poster of a clip). */
  still: string;
  /** "<folder>/<stem>" of a muted looping clip in public/videos. */
  clip?: string;
  /** A clip that already lives elsewhere in public/, by its own address (never a copy). */
  file?: string;
  /** A poster already in public/, by its own address, when the clip has no still in src/assets. */
  posterFile?: string;
}

/*
 * The media are the studio's own, chosen by the owner's brief of 20 December 2026:
 * the four films already published under public/videos (read by name, never copied)
 * and photographs from the owner's "Selected Projects" archive, cropped to the
 * work (the white margins of the framed ones removed, no retouching). Derived
 * stills live in src/assets/murals/ (docs/MURALS-MEDIA.md).
 */
export const muralsMedia = {
  /** The opening: the studio film (a hand spraying a blue wall, the painter on the scaffold, the unveiling), 16:9, over its first frame. */
  HERO: { still: "murals/studio-hero-poster", file: "/videos/impact-murals-studio.mp4" },
  /** "Mural styles": the studio's Art for Brands film (3:4, portrait), over its own first frame (a staircase wrapped in lettering). */
  STYLES: { still: "murals/styles-film-poster", file: "/videos/impact-murals-art-for-brands.mp4" },
  /** "Where we paint": two blue eyes in lettering across a yellow garage wall, cropped under the roof, behind the section's title. */
  BAND: { still: "murals/eyes-blue-band" },
  /** "Planning mural production": the studio's film of a lifting platform, a spray can and a painter on a ladder, over a frame of the platform and the skyline. */
  ON_SITE: { still: "murals/platform-poster", file: "/videos/impact-murals-public-art-large-scale-murals.mp4" },
  /** "Dubai, Abu Dhabi and the wider GCC": the studio's Art for Places film, over a frame of a painter on a scaffold at a large black and white wall. */
  REGION: { still: "murals/places-poster", file: "/videos/impact-murals-art-for-places.mp4" }
} as const satisfies Record<string, MuralsMediaSource>;

export type MuralsSlot = keyof typeof muralsMedia;

/** The owner's SEO settings (section 1). The title is complete: BaseLayout's template is not applied. */
export const muralsSeo = {
  title: "Mural Artists in Dubai | Commercial Murals | Impact Murals",
  description:
    "Artist-led mural design and hand-painted wall art for offices, restaurants, retail and commercial spaces in Dubai, Abu Dhabi and across the UAE.",
  /** The offer this page belongs to. */
  offerKey: "art-for-places",
  /** The brief service its calls to action open (src/content/brief.ts). */
  service: "murals"
} as const;

export const CTA_PRIMARY = "Discuss a project";
export const CTA_BRIEF = "Discuss your brief";
/** The two quiet routes under the primary button. The address and number are read from src/content/global.ts. */
export const CTA_EMAIL = "Send us an email";
export const CTA_WHATSAPP = "Message us on WhatsApp";

/** The strip of marks under the first button: the studio's own list, as /art-for-brands shows it (docs/MURALS-MEDIA.md). */
export const brands = {
  ariaLabel: "Brands we have worked with",
  items: [
    { id: "bmw-group", alt: "BMW Group" },
    { id: "louis-vuitton", alt: "Louis Vuitton" },
    { id: "finance-house", alt: "Finance House" },
    { id: "binance", alt: "Binance" },
    { id: "jetour", alt: "Jetour" },
    { id: "icaur", alt: "iCAUR" }
  ]
} as const;

/** Hero. The H1 is set in three lines (joined with one space it is the owner's H1). */
export const hero = {
  h1Lines: ["Custom murals", "for commercial", "spaces"],
  /** The one word of the headline cut like the mark (a hairline along the slant, no change to the text). */
  cut: "murals",
  sub: "Creative direction, mural design and hand-painted artwork for brands, commercial spaces and developments across the UAE and the wider GCC.",
  alt: "A hand in a thin glove spraying green paint from a can onto a blue wall, the black outline of a mural already drawn beside it"
} as const;

/** The studio, in the opening paragraph and the line after it. */
export const statement = {
  lead: "Impact Murals is an artist-led mural studio based in Dubai. We design and hand-paint custom murals for offices, restaurants, retail, hospitality and commercial developments, working with brands, architects, interior designers and creative agencies across the UAE and on selected commissions throughout the GCC.",
  line: "We can develop a mural from your initial brief or work with an approved design from your own creative team."
} as const;

/**
 * Creative direction and mural design. The first paragraph is the owner's (20 December 2026);
 * the second is the earlier opening paragraph, lightly reworded so it does not repeat it
 * ("we design murals for the wall" became "each mural is conceived for its wall").
 */
export const design = {
  headline: "Creative direction & mural design",
  cut: "direction",
  body: [
    "Bring us in early, while the creative direction is still open. We work with brands, architects, interior designers and creative agencies to develop the artistic concept, design the artwork and produce it on site.",
    "Each mural is conceived for its specific wall, taking into account the layout of the space, the lighting, the materials and how people will see the painting.",
    "On a long corridor, we can develop a composition that changes as people move through the space. For a reception, we consider the view from the entrance and where to position the main subject. In restaurants, seating and lighting affect how much of the painting will be visible.",
    "These details help us decide on the composition, colours, focal points and level of detail before painting."
  ]
} as const;

/** Where we paint: six sectors. The title is set in two lines (joined with one space it is the owner's H3). */
export const sectors = {
  headline: "Where we paint",
  cut: "paint",
  items: [
    {
      lines: ["Office and", "workplace murals"],
      lead: "Custom artwork for reception areas, collaboration spaces, meeting rooms and the routes that connect them.",
      body: [
        "In an office, we might illustrate the company's industry, use colours from its brand identity or introduce a bold composition into a neutral interior. Incorporating the logo is optional.",
        "We place the main elements where they will remain visible once the furniture and signage are in position, with a painting programme suited to the workplace."
      ]
    },
    {
      lines: ["Restaurant and", "café murals"],
      lead: "Custom paintings for restaurants, cafés and food and beverage concepts, with colours and subjects chosen alongside the interior design.",
      body: [
        "A bold illustration might suit a casual restaurant, while a more restrained use of colour, pattern or illustration could suit a quieter dining room. We consider the character of the business, its materials and the atmosphere you want to create.",
        "For established venues, we plan painting around agreed operational constraints. For new openings, we coordinate the proposed production dates with the fit-out schedule."
      ]
    },
    {
      lines: ["Retail, showrooms and", "branded interiors"],
      lead: "Murals for stores, flagship spaces, automotive showrooms and other customer-facing environments.",
      body: [
        "We can place a mural behind a product display, paint a main feature near the entrance or use recurring colours and forms across a showroom. We take account of how products are displayed and how visitors move through the space.",
        "Brand colours, typography and campaign imagery can inform the design without dominating it. Where a project calls for a more explicit brand or campaign narrative, our [branded murals service](/what-we-do/art-for-brands/branded-murals) focuses on that creative brief."
      ]
    },
    {
      lines: ["Hospitality and", "guest environments"],
      lead: "Murals for hotel lobbies, lounges, dining areas and other guest spaces.",
      body: [
        "We can draw on the location, local references or the story behind a hotel. A lobby painting needs to work from the entrance, while a lounge mural may be seen at much closer range. We discuss colours, furnishings and lighting with the designers."
      ]
    },
    {
      lines: ["Gyms, sports and", "leisure spaces"],
      lead: "Custom murals for fitness studios, training facilities, sports clubs and entertainment environments.",
      body: [
        "Graphic forms, lettering and painted figures can reflect a club's identity. We also take account of training equipment and how much space people have around it: a mural seen from across a gym can use larger shapes than one viewed beside the equipment.",
        "For several locations, we can develop connected designs adapted to the proportions and layout of each site."
      ]
    },
    {
      lines: ["Property developments", "and shared spaces"],
      lead: "Murals for commercial buildings, shared amenities, car parks and other parts of a development where artwork can contribute to the character of the environment.",
      body: [
        "We can design one painting for the entrance or a series of murals for several spaces. We consider which walls are most visible and how the different paintings will sit together.",
        "For façades, extensive exterior surfaces and large-scale wall programmes, explore our dedicated [large-scale mural service](/what-we-do/public-art/large-scale-murals)."
      ]
    }
  ]
} as const;

/** Mural styles and painting techniques. */
export const styles = {
  headline: "Mural styles and painting techniques",
  lead: "Alexis, the founder of Impact Murals, has around fifteen years of artistic experience in graffiti, figurative painting and abstraction. We develop the design for each commission, using the painting techniques and level of detail that suit the project.",
  items: [
    {
      title: "Figurative painting and realism",
      body: "We paint stylised characters, illustrated scenes and detailed portraits. The level of realism and detail depends on the subject, the viewing distance and the desired finish."
    },
    {
      title: "Abstract and graphic murals",
      body: "Abstract murals can be built around colour, geometric shapes, patterns or expressive brushwork. The forms can follow the proportions of the wall or contrast with the surrounding interior."
    },
    {
      title: "Contemporary street art and graffiti",
      body: "We work with expressive lettering, bold outlines, characters and compositions influenced by street art. Depending on the brief, the painting can have a raw graffiti style or a more controlled graphic finish."
    },
    {
      title: "Brand-inspired artwork",
      body: "Brand colours, typography and approved imagery can inform the composition, whether the brief calls for recognisable brand elements or a looser artistic interpretation."
    }
  ],
  closing: "We can also explore textured finishes and mixed-media techniques, depending on the wall and the installation requirements.",
  /** The studio's Art for Brands film. A description of the picture, not a claim about a client or a place. */
  film: {
    alt: "Artists at work with spray paint: a staircase wrapped in lettering, a painter lettering a car door, gloved hands working pink and yellow paint on a table"
  }
} as const;

/** Working with your creative and project teams. */
export const collaboration = {
  headline: "Working with your creative and project teams",
  lead: "Bring us in at the stage that suits your project. We can take the artistic lead, collaborate with your designers or produce hand-painted work from approved artwork.",
  items: [
    {
      title: "Creative direction from the start",
      body: "If you have a space in mind but no design yet, we discuss the artistic possibilities and agree on the scope. Once the commission is confirmed, we develop the concept and artwork for approval."
    },
    {
      title: "Collaboration with your designers",
      body: "If your agency or interior designer has already defined a concept, we can work from their references, material palettes, elevations and brand guidelines."
    },
    {
      title: "Painting from approved artwork",
      body: "If the artwork has already been created, we assess how it translates to the physical surface and the intended painting technique. We agree any necessary adaptations with the responsible designer before execution, and work from material that the project has the rights to use."
    }
  ],
  closing:
    "Before work starts, we agree who will handle design approval, wall preparation, site access and painting. That allows the project team to schedule the mural alongside other work."
} as const;

/**
 * Our process: the owner's four steps (20 December 2026), word for word. The number
 * is drawn by the page from the step's position, so it is not part of the title.
 */
export const process = {
  headline: "Our process",
  steps: [
    {
      title: "Scope & quotation",
      body: "We discuss your project, artistic direction, site requirements, budget and timeline before preparing a tailored proposal."
    },
    {
      title: "Project confirmation",
      body: "Once the proposal is approved, an initial deposit confirms the commission and allows us to begin the detailed design."
    },
    {
      title: "Design & approval",
      body: "We develop the mural design and refine it with your feedback before final approval."
    },
    {
      title: "On-site production",
      body: "We coordinate with your team, carry out the painting on site and review the completed artwork before handover."
    }
  ]
} as const;

/**
 * The ids the page's sections carried before the redesign. They are kept, each on
 * the section (or paragraph) that now says the same thing, so a link or bookmark
 * made to the old page still lands on the matching passage:
 *
 *   start-with-the-interior                  "Mural design"
 *   where-murals-can-work                    "Where we paint"
 *   from-design-narrative-to-artwork         "Mural styles and painting techniques"
 *   open-brief-or-existing-direction         "Working with your creative and project teams"
 *   the-real-wall-shapes-the-composition     the paragraph on corridors, receptions and seating
 *   production-within-the-project-programme  "Working with an active site or fit-out programme"
 */
export const legacyAnchors = {
  intro: "start-with-the-interior",
  sectors: "where-murals-can-work",
  directions: "from-design-narrative-to-artwork",
  collaboration: "open-brief-or-existing-direction",
  composition: "the-real-wall-shapes-the-composition",
  production: "production-within-the-project-programme"
} as const;

/** Planning mural production in the UAE. */
export const production = {
  headline: "Planning mural production in the UAE",
  alt: "A painter in high-visibility gear working from a blue lifting platform raised against a wall, a hazy city skyline behind",
  items: [
    {
      title: "Surface condition and preparation",
      body: [
        "The surface matters to both the appearance and longevity of the painting. Before production, we review the substrate, its condition, existing finish and intended use.",
        "Concrete, plaster, painted walls and prepared panels can all require different approaches. Moisture issues, loose coatings or recent construction work may need to be addressed before a mural can be produced. We agree the preparation requirements and who will be responsible for them as part of the project scope."
      ]
    },
    {
      title: "Materials and the finished environment",
      body: [
        "The painting method is selected around the art direction and the space itself. Water-based acrylics, suitable spray paints and other compatible materials offer different qualities of coverage, texture and detail.",
        "An interior mural in an occupied workspace has different material and ventilation considerations from artwork on an exterior wall. Outside, direct sun, heat, humidity and dust influence the choice of coatings and the production schedule. Surfaces subject to frequent contact or cleaning may also need a different finishing approach."
      ]
    },
    {
      title: "Working with an active site or fit-out programme",
      body: [
        "For operating businesses, we plan production around the venue's staff, visitors and customers. On new developments, we coordinate painting with wall readiness, other trades and the intended handover date.",
        "We agree access, protection, ventilation requirements where necessary, equipment arrangements and working windows with the responsible project team. If work requires special access or property approvals, these must be identified before the on-site phase is confirmed."
      ]
    }
  ]
} as const;

/** Dubai, Abu Dhabi and the wider GCC. */
export const region = {
  headline: "Dubai, Abu Dhabi and the wider GCC",
  alt: "A painter on a scaffold at a large black and white mural in a showroom, a winged figure beside a vintage car and the number 77",
  body: [
    "Based in Dubai, we work across the UAE, including Abu Dhabi. We also consider projects in Saudi Arabia, Qatar, Kuwait, Bahrain, Oman and Europe. For each commission outside Dubai, we agree the travel, artist availability and local production arrangements.",
    "If the project includes several locations, we can develop a shared design direction and coordinate the work at each site. Our [GCC overview](/gcc) explains how we plan commissions across several markets, and our page on [commercial murals in Saudi Arabia](/saudi-arabia/murals) covers the Kingdom."
  ]
} as const;

/** Mural pricing and timing: cost, budget and timing. */
export const pricing = {
  headline: "Mural pricing and timing",
  cost: {
    title: "What determines the cost of a commercial mural?",
    body: [
      "We quote each mural individually, based on the design, materials and on-site production. We do not use a fixed rate per square metre.",
      "Two walls of the same dimensions may require very different work. A restrained graphic composition might use a small palette and simplified forms, while a detailed figurative painting may involve longer production, more complex design development and different painting techniques. High access or restricted working hours can change the production requirements independently of the artwork itself."
    ],
    factorsIntro: "The main cost factors are:",
    factors: [
      { label: "Creative scope", text: "concept development, design adaptation and artwork complexity." },
      { label: "Scale", text: "dimensions, height and the number of walls or locations." },
      { label: "Surface and finish", text: "condition, materials, preparation and any required finishing treatment." },
      { label: "Production", text: "artist time, equipment, access, site restrictions and logistics." },
      { label: "Programme", text: "approval deadlines, completion dates and any phased work." }
    ]
  },
  budget: {
    title: "Working towards an existing budget",
    body: [
      "Our service covers commissioned mural artwork, including the agreed design work and artistic production.",
      "If you already have a project budget, share it with us. We can adjust the amount of detail, choose where to concentrate more complex painting or prioritise particular walls before starting the design."
    ]
  },
  timing: {
    title: "When should a mural be commissioned?",
    body: [
      "As early as possible once the locations and design objectives are known. Where a mural forms part of a fit-out or opening, allow time for design development and approval as well as the painting itself.",
      "If the opening date is fixed, tell us from the start so the artistic scope can be planned around the real time available."
    ]
  }
} as const;

/** Frequently asked questions. Rendered as native, accessible disclosures; the text is always in the HTML. */
export const faq = {
  headline: "Frequently asked questions",
  items: [
    {
      q: "Do you paint murals directly on the wall?",
      a: "Yes. We design and hand-paint murals directly on walls or suitable prepared surfaces, selecting the materials and painting techniques according to each project."
    },
    {
      q: "How much does a mural artist cost in Dubai?",
      a: "The cost of a commercial mural in Dubai depends on the design, dimensions, materials, access and time needed to paint it. Send us the wall dimensions, photos, your brief and an indicative budget if you have one. We can then prepare a project-specific quote."
    },
    {
      q: "Can you develop a concept if we do not have a design yet?",
      a: "Yes. We can start with photographs or elevations and discuss your ideas. Once the project is confirmed, we develop the artwork for approval."
    },
    {
      q: "Can you paint a design created by our own agency or designer?",
      a: "Yes, provided the artwork can be translated to the surface and the necessary usage rights are in place. We discuss any adjustments required for scale, technique and site conditions before production."
    },
    {
      q: "How long will it take to complete a mural?",
      a: "Creative development and approval, wall readiness, artwork complexity, height and working hours all affect the schedule. We establish the expected design and production programme when preparing your proposal. If you have an opening or launch date, include it in your initial brief."
    },
    {
      q: "Can you work while a restaurant, shop or office is open?",
      a: "Where the working environment allows, painting can be planned in agreed phases or outside the busiest operating hours. For occupied premises, the agreed painting method, access and ventilation requirements determine whether this is practical."
    },
    {
      q: "Can murals be painted using low-odour or water-based materials?",
      a: "Water-based acrylic and spray paint options are available for suitable projects. Tell us if the venue has specific material or emissions requirements. We select products and assess ventilation needs for the intended painting technique and site conditions."
    },
    {
      q: "How do I prepare a wall for mural painting?",
      a: "Send photographs of the wall, any known information about its existing finish and details of damage or moisture problems. We assess whether it is suitable for the proposed artwork and specify any preparation requirements that need to be resolved before painting."
    },
    {
      q: "How should a finished commercial mural be maintained?",
      a: "Care depends on the paint and any specified protective finish. Let us know if the wall will be exposed to frequent contact, cleaning or other wear, so these conditions can inform the proposed finish. Care requirements are discussed at handover for the materials actually used."
    },
    {
      q: "Can outdoor murals withstand the climate in Dubai?",
      a: "Yes, with a suitable surface and paint system for the conditions. Direct sun, weather and the condition of the underlying wall affect longevity, so material and finish requirements are assessed for each project. For extensive outdoor surfaces, see our [large-scale murals service](/what-we-do/public-art/large-scale-murals)."
    },
    {
      q: "Can a mural be produced on a removable panel instead of the wall?",
      a: "For projects where the artwork needs to be relocated or the building cannot be painted directly, a suitable painted panel may be an option. The dimensions, substrate, installation and eventual use need to be established as part of the commission."
    },
    {
      q: "Can the artwork be repeated across several locations?",
      a: "Yes. We can adapt a common design direction to the walls and identity of each location. For multi-site projects we agree the painting schedule and artist availability in advance."
    },
    {
      q: "Can we use images of the finished mural in our marketing?",
      a: "Intended use of the artwork, including photography, campaign assets and reproduction, should be discussed at the briefing stage. The relevant creative rights and usage arrangements are agreed for the commission, taking into account any artwork supplied by your agency or another rights holder."
    },
    {
      q: "Do you work outside Dubai?",
      a: "We work across the UAE and consider commercial commissions throughout the GCC and Europe. Tell us where the artwork will be produced so we can assess the location, schedule and production arrangements."
    }
  ]
} as const;

/** The close. The contact values come from src/content/global.ts. */
export const contact = {
  id: "contact",
  headline: "Let's discuss your mural project",
  cut: "project",
  lead: "Tell us about the space and what you have in mind. We can discuss an initial idea or work from a design your team has already approved.",
  listIntro: "To help us assess the commission, please include:",
  list: [
    "Project location and type of space.",
    "Photographs, drawings or approximate wall dimensions.",
    "A brief description, brand guidelines or creative references if available.",
    "Your target completion date.",
    "An indicative project budget, if already established."
  ],
  email: "Email",
  whatsapp: "WhatsApp"
} as const;

/** Labels of the related guides block: kept as the page has always worded them. */
export const related = {
  heading: "RELATED GUIDES & INSIGHTS"
} as const;
