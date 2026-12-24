export const editorialCommercial = {
  eyebrow: "IMPACT MURALS",
  heading: "ART DIRECTION & PRODUCTION FOR BRANDS, PLACES & PUBLIC SPACES.",
  body: "From murals and commissioned artworks to brand activations and large-scale art projects, we help shape the artistic direction and take the work through production.",
  ctaLabel: "DISCUSS A PROJECT",
  ctaHref: "/discuss-a-project",
  video: {
    /**
     * Fallback only. Each guide/insight now shows its own pillar's master
     * video automatically (EditorialCommercialIntro looks it up from
     * src/content/offers.ts by the record's `offer` field), so this rarely
     * matters in practice. Leave empty: it only applies on the defensive
     * path where `offer` is unexpectedly absent, and an empty value there
     * means "no video" rather than one unrelated to the page's content.
     */
    src: "",
    poster: ""
  }
} as const;

/** The line over the list of the service and related pages, on every guide and article. */
export const editorialRelated = "The service behind this subject, and the pages that go further.";

/** What makes a first message useful, by offer. Nothing here is a condition or a promise. */
const closeLists = {
  "art-for-brands": ["The occasion, the date and the venue", "The number of guests or pieces", "Your brand guidelines, if the work must follow them"],
  "art-for-places": ["Photographs of the space and the walls", "Approximate dimensions", "The interior concept and your opening date"],
  "public-art": ["The site, with photographs or drawings", "The scale you have in mind", "Who owns the site and approves the work"]
} as const;

/** The close of a guide or article, in the shape the money pages' contact block reads. */
export const editorialClose = (offer: keyof typeof closeLists) => ({
  id: "contact",
  headline: "Discuss your project",
  cut: "project",
  lead: "Tell us where it is, what you have in mind and when. A finished brief is not required.",
  listIntro: "What helps us answer:",
  list: closeLists[offer],
  email: "Email",
  whatsapp: "WhatsApp"
});
