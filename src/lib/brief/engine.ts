/**
 * The brief's logic, with no DOM in it: which service a link names, the groups of
 * fields of a journey, what each needs before the brief can go, and how a
 * finished brief becomes the payload the studio receives.
 *
 * Everything here is pure and is exercised directly by tests/brief.test.mjs.
 */
import {
  DEFAULT_SERVICE,
  FORM_NAME,
  PILLARS,
  capabilityServices,
  offerServices,
  services,
  type Field,
  type Option,
  type Service,
  type Step
} from "@/content/brief";

export { FORM_NAME };

export type AnswerValue = string | string[];
export type Answers = Record<string, AnswerValue>;

/* ------------------------------------------------------------------ limits */

export const MAX_FILES = 3;
/** Netlify rejects a submission above 8 MB in total; stay clear of it, the text counts too. */
export const MAX_FILE_BYTES = 7 * 1024 * 1024;
export const FILE_ACCEPT = "image/*,.pdf,.ppt,.pptx,.key,.doc,.docx";

export const FIELD_LIMITS = {
  name: 100,
  email: 254,
  phone: 40,
  company: 150,
  org_type: 80,
  brief: 3000,
  location: 200,
  timing: 200,
  budget: 200,
  references: 600,
  interests: 400,
  summary: 6000,
  website: 200
} as const;

/** Every field the Netlify registration form must declare, in one place. */
export const NETLIFY_FIELDS = [
  "request_id",
  "service",
  "service_label",
  "offer",
  "offer_label",
  "interests",
  "brief",
  "location",
  "timing",
  "budget",
  "references",
  "org_type",
  "company",
  "name",
  "email",
  "phone",
  "summary",
  "source_path",
  "website"
] as const;

/** One input per attachment, since Netlify stores each file field under its own name. */
export const NETLIFY_FILE_FIELDS = ["reference_file_1", "reference_file_2", "reference_file_3"] as const;

/* ---------------------------------------------------------------- services */

export function getService(id: string | null | undefined): Service | undefined {
  return services.find((service) => service.id === id);
}

/** The service a link names: a service id, a capability path, or an older offer key. */
export function resolveService(value: string | null | undefined): string {
  const raw = String(value ?? "").trim().toLowerCase();
  if (!raw) return "";
  if (getService(raw)) return raw;
  if (Object.hasOwn(capabilityServices, raw)) return capabilityServices[raw]!;
  if (Object.hasOwn(offerServices, raw)) return offerServices[raw]!;
  return "";
}

/** `service=` wins over the older `offer=`; anything unknown means "ask the visitor". */
export function serviceFromSearch(search: string): string {
  const params = new URLSearchParams(search);
  return resolveService(params.get("service")) || resolveService(params.get("offer"));
}

export function serviceForCapability(offerKey: string, slug: string): string {
  return resolveService(`${offerKey}/${slug}`) || resolveService(offerKey);
}

export function briefHref(service?: string): string {
  const id = resolveService(service);
  return id ? `/discuss-a-project?service=${id}` : "/discuss-a-project";
}

/* ------------------------------------------------------------------- state */

export interface BriefState {
  service: string;
  answers: Answers;
  files: File[];
  /** Honeypot: a person never fills it. */
  website: string;
}

export function createState(service = ""): BriefState {
  return { service: resolveService(service), answers: {}, files: [], website: "" };
}

export function stepsFor(serviceId: string): Step[] {
  return getService(serviceId)?.steps ?? [];
}

/** The visitor need not name a project type: an unnamed one is filed under the default. */
export function withDefaultService(state: BriefState): BriefState {
  return state.service ? state : { ...state, service: DEFAULT_SERVICE };
}

/* ----------------------------------------------------------------- answers */

export const followKey = (fieldId: string) => `${fieldId}:text`;

export function asList(value: AnswerValue | undefined): string[] {
  if (Array.isArray(value)) return value;
  return value ? [value] : [];
}

export function asText(value: AnswerValue | undefined): string {
  return Array.isArray(value) ? value.join(", ") : String(value ?? "");
}

function optionsOf(field: Field): Option[] {
  return field.kind === "choice" || field.kind === "multi" ? field.options : [];
}

/** The readable form of one answer: option labels, plus an option's own short follow-up. */
export function describeAnswer(field: Field, answers: Answers): string {
  if (field.kind === "choice" || field.kind === "multi") {
    return asList(answers[field.id])
      .map((id) => {
        const option = optionsOf(field).find((candidate) => candidate.id === id);
        if (!option) return "";
        const follow = asText(answers[followKey(field.id)]).trim();
        return option.follow && follow ? `${option.label} (${follow})` : option.label;
      })
      .filter(Boolean)
      .join(", ");
  }
  if (field.kind === "files") return "";
  return asText(answers[field.id]).trim();
}

/** Toggle an option of a multiple question, honouring `exclusive`. */
export function toggleOption(field: Field, current: string[], id: string): string[] {
  const option = optionsOf(field).find((candidate) => candidate.id === id);
  if (!option) return current;
  if (current.includes(id)) return current.filter((value) => value !== id);
  if (option.exclusive) return [id];
  const exclusiveIds = optionsOf(field).filter((candidate) => candidate.exclusive).map((candidate) => candidate.id);
  return [...current.filter((value) => !exclusiveIds.includes(value)), id];
}

/* -------------------------------------------------------------- validation */

export type StepErrors = Record<string, string>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidPhone(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return /^\+?[\d\s().-]+$/.test(value) && digits.length >= 7 && digits.length <= 15;
}

export function fileProblem(files: File[]): string {
  if (files.length > MAX_FILES) return `Please attach up to ${MAX_FILES} files.`;
  const total = files.reduce((sum, file) => sum + file.size, 0);
  if (total > MAX_FILE_BYTES) return "These files are too large to send here. Please attach less, or send them by email afterwards.";
  return "";
}

const LIMIT_BY_SLOT: Record<string, number> = FIELD_LIMITS;

function limitOf(field: Field): number {
  if (field.kind === "long") return field.slot ? LIMIT_BY_SLOT[field.slot] ?? 3000 : 3000;
  if (field.kind === "text") return field.slot ? LIMIT_BY_SLOT[field.slot] ?? 200 : 200;
  return 200;
}

/** What stops this step from letting the visitor on. Keys are field ids ("_step" for the step itself). */
export function validateStep(step: Step, state: BriefState): StepErrors {
  const errors: StepErrors = {};
  const { answers } = state;

  for (const field of step.fields) {
    if (field.kind === "choice" || field.kind === "multi") {
      const picked = asList(answers[field.id]).filter((id) => optionsOf(field).some((option) => option.id === id));
      if (field.required && picked.length === 0) {
        errors[field.id] = field.kind === "multi" ? "Please choose at least one." : "Please choose one.";
      }
      continue;
    }
    if (field.kind === "files") {
      const problem = fileProblem(state.files);
      if (problem) errors[field.id] = problem;
      continue;
    }
    const value = asText(answers[field.id]).trim();
    if (field.required && !value) {
      errors[field.id] = field.id === "name" ? "Please add your name." : "Please answer this one.";
      continue;
    }
    if (value.length > limitOf(field)) errors[field.id] = `Please keep this under ${limitOf(field)} characters.`;
  }

  if (step.id === "contact") {
    const email = asText(answers.email).trim();
    const phone = asText(answers.phone).trim();
    if (!email && !phone) errors._step = "Add an email address or a phone number, whichever you prefer.";
    if (email && !EMAIL.test(email)) errors.email = "Please check your email address.";
    if (phone && !isValidPhone(phone)) errors.phone = "Please check your phone number. Include a country code if you can.";
  }
  return errors;
}

/** The first step of the journey that is not valid, or -1. */
export function firstInvalidStep(state: BriefState): number {
  return stepsFor(state.service).findIndex((step) => Object.keys(validateStep(step, state)).length > 0);
}

/* ----------------------------------------------------------------- payload */

export interface BriefPayload extends Record<string, string> {}

export function safeSourcePath(value = "/"): string {
  // Only the page's own path: never a search string, a referrer, campaign tags or anything a person typed.
  try {
    return new URL(value, "https://example.invalid").pathname.slice(0, 500);
  } catch {
    return "/";
  }
}

/** The whole brief as readable lines, in the order it was asked. This is what the studio reads first. */
export function summarise(state: BriefState): string {
  const service = getService(state.service);
  if (!service) return "";
  const lines: string[] = [`Service: ${service.label}`];
  for (const step of service.steps) {
    for (const field of step.fields) {
      const value = describeAnswer(field, state.answers);
      if (value) lines.push(`${field.label}: ${value}`);
    }
  }
  if (state.files.length) lines.push(`Files attached: ${state.files.map((file) => file.name).join(", ")}`);
  return lines.join("\n");
}

export function toPayload(state: BriefState, requestId: string, sourcePath = "/"): BriefPayload {
  const service = getService(state.service);
  if (!service) throw new Error("Please choose a project type.");
  const firstBad = firstInvalidStep(state);
  if (firstBad !== -1) throw new Error("Please check your answers.");

  const slots: Record<string, string[]> = {};
  for (const step of service.steps) {
    for (const field of step.fields) {
      if (!field.slot) continue;
      const value = describeAnswer(field, state.answers);
      if (value) (slots[field.slot] ??= []).push(value);
    }
  }
  const clip = (key: keyof typeof FIELD_LIMITS, join = " | ") => (slots[key] ?? []).join(join).slice(0, FIELD_LIMITS[key]);

  return {
    request_id: requestId,
    service: service.id,
    service_label: service.label,
    offer: service.pillar,
    offer_label: PILLARS[service.pillar],
    interests: clip("interests"),
    brief: clip("brief", "\n\n"),
    location: clip("location"),
    timing: clip("timing"),
    budget: clip("budget"),
    references: clip("references"),
    org_type: clip("org_type"),
    company: clip("company"),
    name: clip("name"),
    email: clip("email"),
    phone: clip("phone"),
    summary: summarise(state).slice(0, FIELD_LIMITS.summary),
    source_path: safeSourcePath(sourcePath),
    website: state.website.trim().slice(0, FIELD_LIMITS.website)
  };
}
