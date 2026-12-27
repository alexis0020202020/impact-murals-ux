/**
 * The enquiry: every service and its wording.
 *
 * One system serves the whole site. A page never owns a form; it only names a
 * service (`<BriefCta service="murals">`) and the same short enquiry opens with
 * that service already chosen. Adding a service is one `journey(...)` line in
 * this file (the engine in src/lib/brief/ reads it).
 *
 * The enquiry is one screen. A journey's "steps" are only groups of fields (the
 * project, then the contact): they are drawn together and checked together.
 *
 * Rules for what is written here:
 *   - No price, minimum order, budget range or timescale is ever stated or
 *     implied. Budget is an optional free line that the visitor fills or not.
 *   - No em dash in public copy.
 *   - The first contact stays light: this is not the commercial process.
 *
 * Answers are keyed by field id. Every journey shares its ids, so what a visitor
 * has typed is kept when the service changes.
 */

export type PillarId = "brands" | "places" | "public-art" | "unsure";

export const PILLARS: Record<PillarId, string> = {
  brands: "Art for Brands",
  places: "Art for Places",
  "public-art": "Public Art & Large-Scale Murals",
  unsure: "Other"
};

/** Payload fields a question can fill. Questions without a slot appear in the written summary only. */
export type Slot =
  | "interests"
  | "location"
  | "timing"
  | "budget"
  | "references"
  | "brief"
  | "org_type"
  | "company"
  | "name"
  | "email"
  | "phone";

export interface Option {
  id: string;
  label: string;
  hint?: string;
  /** Choosing it clears the other choices of a multiple question (and the reverse). */
  exclusive?: boolean;
  /** An optional short answer that opens under the option when it is chosen. */
  follow?: { label: string; placeholder?: string };
}

interface FieldBase {
  id: string;
  /** Used in the written summary and as the visible label inside a grouped step. */
  label: string;
  slot?: Slot;
  required?: boolean;
  hint?: string;
  /** Leave the "optional" tag off a field that is optional only because another one can replace it. */
  alternative?: boolean;
  /** Tucked under the quiet "add details" link of its step instead of shown straight away. */
  more?: boolean;
}

export type Field =
  | (FieldBase & { kind: "choice"; options: Option[]; layout?: "rows" | "chips" })
  | (FieldBase & { kind: "multi"; options: Option[] })
  | (FieldBase & {
      kind: "text";
      input?: "text" | "email" | "tel";
      placeholder?: string;
      autocomplete?: string;
    })
  | (FieldBase & { kind: "long"; placeholder?: string })
  | (FieldBase & { kind: "files" });

export interface Step {
  id: string;
  /** A few words, shown beside the step counter. */
  topic: string;
  /** The question. */
  title: string;
  hint?: string;
  fields: Field[];
}

export interface Service {
  id: string;
  /** The name the visitor sees and the studio receives. */
  label: string;
  pillar: PillarId;
  steps: Step[];
}

/* ------------------------------------------------------------------ shared */

/**
 * Every journey asks the same short things on one screen: a free description,
 * a name, and an email or a phone number. Company, location, timing, budget and
 * references sit under one quiet "add details" link. Only the name and one way
 * to reach the visitor are required.
 *
 * Field ids are shared by every service, so what a visitor has typed survives a
 * change of service.
 */
const DETAILS_LABEL = "Add files, date, budget or other details";

function projectStep(hint: string): Step {
  return {
    id: "project",
    topic: "Your project",
    title: "Tell us about your project",
    hint,
    fields: [
      { id: "brief", kind: "long", label: "Your project", slot: "brief" },
      { id: "location", kind: "text", label: "Location", slot: "location", more: true, input: "text", autocomplete: "off", placeholder: "City, venue or area" },
      { id: "timing", kind: "text", label: "Date or timing", slot: "timing", more: true, input: "text", autocomplete: "off", placeholder: "A date, a month or flexible" },
      { id: "budget", kind: "text", label: "Budget", slot: "budget", more: true, input: "text", autocomplete: "off", placeholder: "A figure, or not defined yet" },
      {
        id: "links",
        kind: "text",
        label: "Links to references",
        slot: "references",
        more: true,
        input: "text",
        autocomplete: "off",
        placeholder: "Instagram, Pinterest or a link"
      },
      { id: "files", kind: "files", label: "Photos, plans or a brief", hint: "Anything that helps us see it.", more: true }
    ]
  };
}

const contact: Step = {
  id: "contact",
  topic: "Contact",
  title: "Your contact details",
  hint: "Your name and an email or phone number are enough.",
  fields: [
    { id: "name", kind: "text", label: "Name", slot: "name", required: true, input: "text", autocomplete: "name" },
    { id: "company", kind: "text", label: "Company", slot: "company", more: true, input: "text", autocomplete: "organization" },
    { id: "email", kind: "text", label: "Email", slot: "email", alternative: true, input: "email", autocomplete: "email", placeholder: "you@example.com" },
    { id: "phone", kind: "text", label: "Phone or WhatsApp", slot: "phone", alternative: true, input: "tel", autocomplete: "tel", placeholder: "+971 …" }
  ]
};

const journey = (id: string, label: string, pillar: PillarId, hint: string): Service => ({
  id,
  label,
  pillar,
  steps: [projectStep(hint), contact]
});

/* ---------------------------------------------------------------- services */

export const services: Service[] = [
  journey("murals", "Murals & architectural artwork", "places", "Where the wall is, how big it is and what you would like on it. A rough idea is enough."),
  journey("public-art", "Public art & large-scale projects", "public-art", "The site, the scale and what you have in mind for it. A rough idea is enough."),
  journey("live-painting", "Live painting", "brands", "The occasion, the number of guests and the setting."),
  journey("workshops", "Creative workshops", "brands", "Who it is for, how many people and where."),
  journey("live-customisation", "Live product customisation", "brands", "What you would like customised, how many pieces, and whether it is live or prepared."),
  journey("brand-activations", "Brand activations & campaigns", "brands", "The moment, the audience and the role you imagine for the art."),
  journey("other", "Other creative projects", "unsure", "What you would like to create. It can still be taking shape."),
  journey("exploring", "Still exploring ideas", "unsure", "What you are thinking about. Even a rough thought is a good start.")
];

/* ----------------------------------------------------------------- routing */

/**
 * Which service a page's call to action preselects.
 *
 * A capability page (/what-we-do/{offer}/{slug}) names its service here, so a
 * future money page is wired by adding one line. Anything not listed falls back
 * to its offer's default below, then to the service picker.
 */
export const capabilityServices: Record<string, string> = {
  "art-for-brands/brand-activations": "brand-activations",
  "art-for-brands/live-painting": "live-painting",
  "art-for-brands/participatory-art": "workshops",
  "art-for-brands/creative-workshops": "workshops",
  "art-for-brands/product-customisation": "live-customisation",
  "art-for-brands/artist-collaborations": "brand-activations",
  "art-for-brands/branded-murals": "murals",
  "art-for-brands/commissioned-brand-artwork": "brand-activations",
  "art-for-places/commissioned-paintings": "murals",
  "art-for-places/murals": "murals",
  "art-for-places/site-specific-artworks": "murals",
  "art-for-places/coordinated-artworks": "murals",
  "art-for-places/art-consulting": "other",
  "art-for-places/multi-site-art-programmes": "public-art",
  "public-art/large-scale-murals": "public-art",
  "public-art/facade-artwork": "public-art",
  "public-art/site-specific-artworks": "public-art",
  "public-art/ground-pavement-art": "public-art",
  "public-art/community-art": "public-art",
  "public-art/multi-site-public-art": "public-art"
};

/**
 * Links written before the brief existed (`/discuss-a-project?offer=...`) keep
 * working: an offer lands on its closest service, which the visitor can change.
 */
export const offerServices: Record<string, string> = {
  "art-for-brands": "brand-activations",
  "art-for-places": "murals",
  "public-art": "public-art",
  brands: "brand-activations",
  places: "murals",
  unsure: "exploring"
};

/** What an enquiry is filed under when the visitor names no project type. */
export const DEFAULT_SERVICE = "other";

export const briefCopy = {
  title: "Tell us about your project",
  intro: "A few lines are enough. We read every enquiry ourselves and will come back to you personally.",
  serviceLabel: "Project type",
  serviceNone: "Choose one",
  contactNote: "An email or a phone number is enough.",
  detailsLabel: DETAILS_LABEL,
  sentTitle: "Thank you. We have your enquiry.",
  sentHint: "We read every enquiry ourselves and will come back to you personally.",
  sendLabel: "Send enquiry",
  another: "Send another enquiry",
  privacy: "We use your details only to respond to this enquiry.",
  directIntro: "Prefer to talk?"
} as const;

export const FORM_NAME = "impact-project-enquiry";
