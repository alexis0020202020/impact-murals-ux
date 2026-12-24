/**
 * The brief's interface: one controller, two ways of being shown.
 *
 *   - "overlay": a full-screen sheet over whatever page the visitor is reading
 *     (opened by a link carrying `data-brief-service`, see launcher.ts);
 *   - "page": the same sheet set into /discuss-a-project.
 *
 * Both read src/content/brief.ts and use src/lib/brief/engine.ts. Answers live
 * in memory only, for as long as the page does: going back, closing and
 * reopening the sheet, or changing service never loses them, and nothing is
 * written to browser storage.
 */
import "@/styles/brief.css";
import { global } from "@/content/global";
import { briefCopy, services, type Field, type Option, type Step } from "@/content/brief";
import {
  FILE_ACCEPT,
  MAX_FILES,
  MAX_FILE_BYTES,
  asList,
  asText,
  createState,
  fileProblem,
  firstInvalidStep,
  followKey,
  getService,
  resolveService,
  stepsFor,
  toPayload,
  toggleOption,
  validateStep,
  type BriefState,
  type StepErrors
} from "./engine";
import { sendBrief } from "./transport";

type Direction = -1 | 0 | 1;
type Gsap = typeof import("gsap").gsap;

const PICKER = "__service";
const LETTERS = "ABCDEFGHIJKLMNOP";

const esc = (value: unknown) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const ARROW = '<svg class="brief-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
const ARROW_BACK = '<svg class="brief-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20 12H5M11 6l-6 6 6 6"/></svg>';
const CROSS = '<svg class="brief-cross" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg>';

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

function formatSize(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

let motion: Promise<Gsap | null> | null = null;
function loadMotion(): Promise<Gsap | null> {
  if (reducedMotion()) return Promise.resolve(null);
  motion ??= import("gsap").then((module) => module.gsap).catch(() => null);
  return motion;
}

export interface BriefOptions {
  mode: "overlay" | "page";
  service?: string;
}

export class BriefApp {
  readonly mode: BriefOptions["mode"];
  readonly root: HTMLElement;
  private state: BriefState;
  /** -1: the service picker. 0..n-1: the journey. n: sent. */
  private index = -1;
  /** Where the visitor was in the journey when they went to change service. */
  private resumeIndex = 0;
  private errors: StepErrors = {};
  private fileNotice = "";
  private serverError = "";
  private busy = false;
  private sent: { label: string; preview: boolean; dropped: boolean } | null = null;
  private requestId = "";
  private lastSignature = "";
  private advanceTimer = 0;
  private trigger: HTMLElement | null = null;
  private isOpen = false;
  /** Counts openings, so a late close request never closes a sheet that has been reopened since. */
  private session = 0;
  private gsap: Gsap | null = null;
  private uid = `brief-${Math.random().toString(36).slice(2, 8)}`;
  private dialog: HTMLDialogElement | null = null;

  constructor(root: HTMLElement, options: BriefOptions) {
    this.mode = options.mode;
    this.root = root;
    this.state = createState(options.service);
    this.index = this.state.service ? 0 : -1;
    root.classList.add("brief", `brief--${options.mode}`);
    if (options.mode === "overlay") this.dialog = root as HTMLDialogElement;
    this.bind();
    void loadMotion().then((gsap) => {
      this.gsap = gsap;
    });
    if (options.mode === "page") {
      this.isOpen = true;
      this.render(0, false);
    }
  }

  /* ------------------------------------------------------------- lifecycle */

  open(service?: string, trigger?: HTMLElement | null) {
    const wanted = resolveService(service);
    if (this.sent) this.reset();
    if (wanted && wanted !== this.state.service) {
      this.state.service = wanted;
      this.index = 0;
      this.resumeIndex = 0;
    } else if (!this.state.service) {
      this.index = wanted ? 0 : -1;
      this.state.service = wanted;
    }
    this.trigger = trigger ?? (document.activeElement as HTMLElement | null);
    this.errors = {};
    this.serverError = "";

    if (this.isOpen) return;
    this.isOpen = true;
    this.session += 1;
    this.render(0, false);
    const sheet = this.dialog!;
    document.documentElement.style.setProperty("--brief-sbw", `${window.innerWidth - document.documentElement.clientWidth}px`);
    document.documentElement.classList.add("brief-lock");
    sheet.showModal();
    history.pushState({ impactBrief: true }, "");
    window.addEventListener("popstate", this.onPopState);
    this.trackViewport();
    void this.reveal().then(() => this.focusStep());
  }

  /** The visitor asked to close: step back through history so the browser's own Back button stays honest. */
  requestClose() {
    if (!this.isOpen || this.mode !== "overlay") return;
    if (history.state?.impactBrief) {
      history.back();
      // A browser may skip a history entry it considers untouched; never leave the sheet stuck open.
      const session = this.session;
      window.setTimeout(() => session === this.session && void this.finishClose(), 400);
    } else void this.finishClose();
  }

  private onPopState = () => {
    if (this.isOpen && !history.state?.impactBrief) void this.finishClose();
  };

  private async finishClose() {
    if (!this.isOpen) return;
    this.isOpen = false;
    window.removeEventListener("popstate", this.onPopState);
    window.clearTimeout(this.advanceTimer);
    await this.conceal();
    this.dialog?.close();
    document.documentElement.classList.remove("brief-lock");
    this.untrackViewport();
    const back = this.trigger && document.contains(this.trigger) ? this.trigger : null;
    back?.focus({ preventScroll: true });
  }

  private async reveal() {
    const gsap = this.gsap ?? (await loadMotion());
    if (!gsap || !this.dialog) return;
    this.gsap = gsap;
    // The fracture of the logo as a wipe: the sheet opens along a slanted edge.
    gsap.fromTo(
      this.dialog,
      { clipPath: "polygon(0% 0%, 0% 0%, -14% 100%, -14% 100%)" },
      {
        clipPath: "polygon(0% 0%, 140% 0%, 126% 100%, 0% 100%)",
        duration: 0.62,
        ease: "power3.inOut",
        onComplete: () => gsap.set(this.dialog, { clearProps: "clipPath" })
      }
    );
    await new Promise((resolve) => window.setTimeout(resolve, 380));
  }

  private async conceal() {
    const gsap = this.gsap;
    if (!gsap || !this.dialog || reducedMotion()) return;
    await gsap
      .to(this.dialog, { clipPath: "polygon(0% 0%, 0% 0%, -14% 100%, -14% 100%)", duration: 0.45, ease: "power3.inOut" })
      .then(() => gsap.set(this.dialog, { clearProps: "clipPath" }));
  }

  private reset() {
    this.state = createState();
    this.sent = null;
    this.index = -1;
    this.resumeIndex = 0;
    this.errors = {};
    this.fileNotice = "";
    this.serverError = "";
    this.requestId = "";
    this.lastSignature = "";
  }

  /** Keeps the sheet the height of what is actually visible when a phone's keyboard is up. */
  private viewportHandler = () => {
    const height = window.visualViewport?.height;
    if (height) this.root.style.setProperty("--brief-vh", `${Math.round(height)}px`);
  };
  private trackViewport() {
    window.visualViewport?.addEventListener("resize", this.viewportHandler);
    this.viewportHandler();
  }
  private untrackViewport() {
    window.visualViewport?.removeEventListener("resize", this.viewportHandler);
    this.root.style.removeProperty("--brief-vh");
  }

  /* ---------------------------------------------------------------- model */

  private get steps(): Step[] {
    return stepsFor(this.state.service);
  }

  private get step(): Step | null {
    if (this.index === -1) return this.pickerStep();
    return this.steps[this.index] ?? null;
  }

  private pickerStep(): Step {
    return {
      id: "picker",
      topic: briefCopy.pickerTopic,
      title: briefCopy.pickerTitle,
      fields: [
        {
          id: PICKER,
          kind: "choice",
          label: "Project type",
          required: true,
          options: services.map((service) => ({ id: service.id, label: service.label }))
        }
      ]
    };
  }

  private valueOf(field: Field): string | string[] {
    if (field.id === PICKER) return this.state.service;
    return this.state.answers[field.id] ?? (field.kind === "multi" ? [] : "");
  }

  private hasValue(field: Field) {
    if (field.kind === "files") return this.state.files.length > 0;
    return asList(this.state.answers[field.id]).join("").trim() !== "";
  }

  /* ------------------------------------------------------------ navigation */

  private go(target: number, direction: Direction) {
    window.clearTimeout(this.advanceTimer);
    this.errors = {};
    this.serverError = "";
    if (this.index >= 0) this.resumeIndex = this.index;
    this.index = target;
    this.render(direction);
    this.afterStepChange();
  }

  private next() {
    if (this.busy) return;
    const step = this.step;
    if (!step) return;
    this.collect();
    if (this.index === -1) {
      if (!this.state.service) {
        this.errors = { [PICKER]: "Please choose one." };
        this.render(0, false);
        this.focusFirstInvalid();
        return;
      }
      this.go(this.resumeIndex < this.steps.length ? this.resumeIndex : 0, 1);
      return;
    }
    const errors = validateStep(step, this.state);
    if (Object.keys(errors).length) {
      this.errors = errors;
      this.render(0, false);
      this.focusFirstInvalid();
      return;
    }
    if (this.index === this.steps.length - 1) {
      void this.submit();
      return;
    }
    this.go(this.index + 1, 1);
  }

  private back() {
    if (this.busy) return;
    this.collect();
    if (this.index === -1) return;
    this.go(this.index === 0 ? -1 : this.index - 1, -1);
  }

  private chooseService(id: string) {
    const changed = id !== this.state.service;
    this.state.service = id;
    this.errors = {};
    this.go(changed ? 0 : Math.min(this.resumeIndex, this.steps.length - 1), 1);
  }

  /** Reads the visible inputs into the state (text, follow-ups); choices are written as they are picked. */
  private collect() {
    const form = this.root.querySelector<HTMLFormElement>(".brief-form");
    if (!form) return;
    form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[data-answer]").forEach((input) => {
      this.state.answers[input.dataset.answer!] = input.value;
    });
    const trap = form.querySelector<HTMLInputElement>('input[name="website"]');
    if (trap) this.state.website = trap.value;
  }

  /* ---------------------------------------------------------------- render */

  private render(direction: Direction, animate = true) {
    const step = this.step;
    const sentView = this.sent !== null;
    const total = this.steps.length;
    const service = getService(this.state.service);
    const position = sentView ? total : this.index + 1;
    const title = sentView ? briefCopy.sentTitle : step?.title ?? "";

    const progress = sentView ? 1 : this.index < 0 ? 0 : (this.index + 1) / total;
    const counter =
      !sentView && this.index >= 0
        ? `<span class="brief-count"><span>${String(position).padStart(2, "0")}</span><span class="brief-count-total"> / ${String(total).padStart(2, "0")}</span></span>`
        : "";
    const topic = sentView ? briefCopy.sentTopic : step?.topic ?? "";
    const chip =
      service && !sentView
        ? `<p class="brief-service"><span class="brief-service-label">${esc(service.label)}</span>${
            this.index >= 0 ? '<button type="button" class="brief-link" data-action="change-service">Change</button>' : ""
          }</p>`
        : "";

    this.ensureShell();
    const bar = this.root.querySelector<HTMLElement>(".brief-progress")!;
    bar.style.setProperty("--p", String(progress));
    bar.setAttribute("aria-valuemax", String(total || 1));
    bar.setAttribute("aria-valuenow", String(sentView ? total : Math.max(0, this.index)));

    this.root.querySelector(".brief-main")!.innerHTML = `<form class="brief-form" novalidate autocomplete="on">
        <aside class="brief-meta">
          ${counter}
          <p class="brief-topic">${esc(topic)}</p>
          ${chip}
        </aside>
        <div class="brief-step" data-step="${esc(sentView ? "sent" : step?.id ?? "")}">
          <h2 class="brief-title" id="${this.uid}-title" tabindex="-1">${esc(title)}</h2>
          ${this.hintHtml(step, sentView)}
          ${sentView ? this.sentHtml() : this.fieldsHtml(step!)}
          ${sentView ? "" : this.actionsHtml(step!)}
        </div>
        ${this.directHtml()}
        <div class="brief-trap" aria-hidden="true"><label>Leave this field empty<input name="website" tabindex="-1" autocomplete="off" value="${esc(this.state.website)}"></label></div>
      </form>`;

    if (this.mode === "overlay") this.root.setAttribute("aria-labelledby", `${this.uid}-title`);
    this.root.dataset.index = String(this.index);
    if (animate) this.animate(direction);
  }

  /** The frame (bar, progress line, scrolling area) is built once, so the progress line can animate between steps. */
  private ensureShell() {
    if (this.root.querySelector(".brief-shell")) return;
    const bar =
      this.mode === "overlay"
        ? `<header class="brief-bar">
            <img class="brief-logo" src="/assets/logo/impact-murals.svg" alt="Impact Murals" width="40" height="17">
            <button type="button" class="brief-close" data-action="close">Close ${CROSS}</button>
          </header>`
        : "";
    this.root.innerHTML = `<div class="brief-shell">${bar}
      <div class="brief-progress" role="progressbar" aria-label="Brief progress" aria-valuemin="0">
        <span class="brief-progress-fill"></span><span class="brief-progress-tick"></span>
      </div>
      <div class="brief-main"></div>
    </div>`;
  }

  private hintHtml(step: Step | null, sentView: boolean) {
    const hint = sentView ? briefCopy.sentHint : step?.hint;
    return hint ? `<p class="brief-hint" id="${this.uid}-hint">${esc(hint)}</p>` : "";
  }

  private fieldsHtml(step: Step) {
    const main = step.fields.filter((field) => !field.more);
    const more = step.fields.filter((field) => field.more);
    const lone = main.length === 1;
    // The extras stay folded unless the visitor has already used them or one needs attention.
    const open = more.some((field) => this.hasValue(field) || this.errors[field.id]);
    const details = more.length
      ? `<details class="brief-more"${open ? " open" : ""}>
          <summary class="brief-more-toggle"><span class="brief-more-plus" aria-hidden="true"></span>${esc(briefCopy.detailsLabel)}</summary>
          <div class="brief-more-fields">${more.map((field) => this.fieldHtml(field, step, false)).join("")}</div>
        </details>`
      : "";
    return `<div class="brief-fields">${main.map((field) => this.fieldHtml(field, step, lone)).join("")}${details}</div>`;
  }

  private fieldHtml(field: Field, step: Step, lone: boolean): string {
    const error = this.errors[field.id];
    const errorHtml = error ? `<p class="brief-error" id="${this.uid}-${field.id}-error">${esc(error)}</p>` : "";
    const labelledBy = lone ? `${this.uid}-title` : `${this.uid}-${field.id}-label`;
    const visibleLabel = lone
      ? ""
      : `<p class="brief-label" id="${this.uid}-${field.id}-label">${esc(field.label)}${field.required || field.alternative || field.more ? "" : '<span class="brief-optional"> optional</span>'}</p>`;
    const describedBy = [step.hint && lone ? `${this.uid}-hint` : "", error ? `${this.uid}-${field.id}-error` : ""].filter(Boolean).join(" ");

    switch (field.kind) {
      case "choice":
      case "multi": {
        const chips = field.kind === "choice" && field.layout === "chips";
        const value = asList(this.valueOf(field));
        const type = field.kind === "multi" ? "checkbox" : "radio";
        const group = field.kind === "multi" ? "group" : "radiogroup";
        const items = field.options.map((option, i) => this.optionHtml(field, option, i, type, value.includes(option.id), chips)).join("");
        return `<div class="brief-field" data-field="${esc(field.id)}">${visibleLabel}
          <div class="${chips ? "brief-chips" : field.id === PICKER || field.options.length >= 7 ? "brief-options brief-options--grid" : "brief-options"}" role="${group}" aria-labelledby="${labelledBy}" ${describedBy ? `aria-describedby="${describedBy}"` : ""}>${items}</div>
          ${errorHtml}</div>`;
      }
      case "text":
      case "long": {
        const value = asText(this.state.answers[field.id]);
        const inputType = field.kind === "text" ? field.input ?? "text" : "";
        const mode = inputType === "tel" ? 'inputmode="tel"' : inputType === "email" ? 'inputmode="email"' : "";
        const common = `id="${this.uid}-${field.id}" data-answer="${esc(field.id)}" name="${esc(field.id)}" ${error ? 'aria-invalid="true"' : ""} ${describedBy ? `aria-describedby="${describedBy}"` : ""} ${field.required ? "required" : ""}`;
        const label = lone
          ? `<label class="brief-sr" for="${this.uid}-${field.id}">${esc(field.label)}</label>`
          : `<label class="brief-label" for="${this.uid}-${field.id}">${esc(field.label)}${field.required || field.alternative || field.more ? "" : '<span class="brief-optional"> optional</span>'}</label>`;
        const control =
          field.kind === "long"
            ? `<textarea class="brief-input brief-input--long" ${common} rows="${lone ? 5 : 3}" maxlength="3000" placeholder="${esc(field.placeholder ?? "")}">${esc(value)}</textarea>`
            : `<input class="brief-input${lone ? " brief-input--lone" : ""}" ${common} type="${inputType}" ${mode} value="${esc(value)}" maxlength="254" autocomplete="${esc(field.autocomplete ?? "off")}" placeholder="${esc(field.placeholder ?? "")}">`;
        return `<div class="brief-field" data-field="${esc(field.id)}">${label}${control}${errorHtml}</div>`;
      }
      case "files":
        return `<div class="brief-field brief-files" data-field="${esc(field.id)}">
          <p class="brief-label" id="${this.uid}-files-label">${esc(field.label)}</p>
          <label class="brief-drop" data-drop>
            <input class="brief-file-input" type="file" multiple accept="${FILE_ACCEPT}" aria-labelledby="${this.uid}-files-label" aria-describedby="${this.uid}-files-note">
            <span class="brief-drop-plus" aria-hidden="true">+</span>
            <span class="brief-drop-text"><span class="brief-drop-title">Add files</span><span class="brief-drop-note" id="${this.uid}-files-note">${esc(field.hint ?? "")} Up to ${MAX_FILES} files, ${Math.round(MAX_FILE_BYTES / 1024 / 1024)} MB in total.</span></span>
          </label>
          <ul class="brief-file-list" data-file-list>${this.fileListHtml()}</ul>
          <p class="brief-error" data-file-error role="alert">${esc(this.fileNotice || error || "")}</p>
        </div>`;
    }
  }

  private optionHtml(field: Field, option: Option, i: number, type: "radio" | "checkbox", checked: boolean, chips: boolean) {
    const name = `${this.uid}-${field.id}`;
    const input = `<input class="brief-pick" type="${type}" name="${name}" value="${esc(option.id)}" data-field-id="${esc(field.id)}" ${checked ? "checked" : ""}>`;
    if (chips) return `<label class="brief-chip">${input}<span>${esc(option.label)}</span></label>`;
    const follow = option.follow
      ? `<div class="brief-follow" data-follow-for="${esc(option.id)}" ${checked ? "" : "hidden"}>
          <label class="brief-label" for="${name}-${option.id}-follow">${esc(option.follow.label)}<span class="brief-optional"> optional</span></label>
          <input class="brief-input" id="${name}-${option.id}-follow" data-answer="${esc(followKey(field.id))}" type="text" maxlength="200" autocomplete="off" value="${esc(asText(this.state.answers[followKey(field.id)]))}" placeholder="${esc(option.follow.placeholder ?? "")}">
        </div>`
      : "";
    return `<label class="brief-option" data-option="${esc(option.id)}">
        ${input}
        <span class="brief-key" aria-hidden="true">${LETTERS[i] ?? ""}</span>
        <span class="brief-option-body"><span class="brief-option-label">${esc(option.label)}</span>${option.hint ? `<span class="brief-option-hint">${esc(option.hint)}</span>` : ""}</span>
        <span class="brief-mark" aria-hidden="true"></span>
      </label>${follow}`;
  }

  private fileListHtml() {
    return this.state.files
      .map(
        (file, i) =>
          `<li><span class="brief-file-name">${esc(file.name)}</span><span class="brief-file-size">${formatSize(file.size)}</span><button type="button" class="brief-link" data-remove-file="${i}" aria-label="Remove ${esc(file.name)}">Remove</button></li>`
      )
      .join("");
  }

  private actionsHtml(step: Step) {
    const last = this.index === this.steps.length - 1;
    const picking = this.index === -1;
    if (picking && !this.state.service) return "";
    const label = last ? briefCopy.sendLabel : "Continue";
    const privacy =
      last && global.privacyUrl
        ? `<p class="brief-privacy">${esc(briefCopy.privacy)} <a href="${esc(global.privacyUrl)}" target="_blank" rel="noopener noreferrer">Privacy notice</a>.</p>`
        : "";
    const stepError = this.errors._step ? `<p class="brief-error" role="alert">${esc(this.errors._step)}</p>` : "";
    const serverError = this.serverError ? `<p class="brief-banner" role="alert">${esc(this.serverError)}</p>` : "";
    return `${stepError}${serverError}${privacy}
      <div class="brief-actions">
        ${picking ? "<span></span>" : `<button type="button" class="brief-back" data-action="back">${ARROW_BACK}<span>Back</span></button>`}
        <button type="submit" class="brief-next" data-primary><span>${esc(label)}</span>${ARROW}</button>
        ${step.fields.some((field) => field.kind === "long") ? "" : '<span class="brief-enter" aria-hidden="true">or press Enter</span>'}
      </div>`;
  }

  private sentHtml() {
    const sent = this.sent!;
    const note = sent.preview
      ? '<p class="brief-banner">Preview mode: nothing was sent.</p>'
      : sent.dropped
        ? '<p class="brief-banner">Your brief arrived, but the files could not be attached. Please send them by email or WhatsApp.</p>'
        : "";
    return `<div class="brief-fields">
        <p class="brief-recap"><span class="brief-label">Project</span><span class="brief-recap-value">${esc(sent.label)}</span></p>
        ${note}
      </div>
      <div class="brief-actions brief-actions--end">
        <button type="button" class="brief-next" data-action="${this.mode === "overlay" ? "close" : "restart"}" data-primary><span>${this.mode === "overlay" ? "Close" : briefCopy.another}</span>${this.mode === "overlay" ? "" : ARROW}</button>
        ${this.mode === "overlay" ? `<button type="button" class="brief-link" data-action="restart">${briefCopy.another}</button>` : ""}
      </div>`;
  }

  private directHtml() {
    const email = global.contact.email;
    const number = global.contact.whatsappNumber;
    const topic = getService(this.state.service)?.label.toLowerCase();
    const text = `Hi, I’d like to discuss ${topic ? `a project: ${topic}` : "a project"} with Impact Murals.`;
    return `<p class="brief-direct">${esc(briefCopy.directIntro)}
      <a href="mailto:${esc(email)}?subject=${encodeURIComponent("Impact Murals project enquiry")}">Email</a>
      <span aria-hidden="true">/</span>
      <a href="https://wa.me/${esc(number)}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener noreferrer">WhatsApp</a></p>`;
  }

  /* ------------------------------------------------------------- behaviour */

  private animate(direction: Direction) {
    const gsap = this.gsap;
    if (!gsap || reducedMotion()) return;
    const step = this.root.querySelector(".brief-step");
    if (!step) return;
    const parts = step.querySelectorAll(".brief-title, .brief-hint, .brief-option, .brief-chip, .brief-field, .brief-actions");
    gsap.fromTo(
      parts,
      { opacity: 0, x: direction * 26, y: direction === 0 ? 8 : 0 },
      { opacity: 1, x: 0, y: 0, duration: 0.5, ease: "power3.out", stagger: 0.035, clearProps: "opacity,transform" }
    );
    gsap.fromTo(this.root.querySelector(".brief-meta"), { opacity: 0 }, { opacity: 1, duration: 0.4, ease: "power1.out", clearProps: "opacity" });
  }

  private afterStepChange() {
    const main = this.root.querySelector<HTMLElement>(".brief-main");
    if (main) main.scrollTop = 0;
    if (this.mode === "page") {
      const top = this.root.getBoundingClientRect().top;
      if (top < 0) this.root.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" });
    }
    this.focusStep();
  }

  /** On a text step with a real keyboard, the field; otherwise the question itself, for screen readers. */
  private focusStep() {
    const first = this.step?.fields[0];
    if (!this.sent && first && (first.kind === "text" || first.kind === "long") && finePointer()) {
      this.root.querySelector<HTMLElement>(`#${this.uid}-${CSS.escape(first.id)}`)?.focus({ preventScroll: true });
      return;
    }
    this.root.querySelector<HTMLElement>(".brief-title")?.focus({ preventScroll: true });
  }

  private focusFirstInvalid() {
    const bad = this.root.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (bad) return void bad.focus();
    const field = this.root.querySelector<HTMLElement>(".brief-error")?.closest(".brief-field")?.querySelector<HTMLElement>("input, textarea");
    (field ?? this.root.querySelector<HTMLElement>(".brief-title"))?.focus();
  }

  private bind() {
    const root = this.root;

    root.addEventListener("click", (event) => {
      const target = event.target as HTMLElement;
      const action = target.closest<HTMLElement>("[data-action]")?.dataset.action;
      if (action) {
        event.preventDefault();
        if (action === "back") this.back();
        else if (action === "close") this.requestClose();
        else if (action === "change-service") {
          this.collect();
          this.go(-1, -1);
        } else if (action === "restart") {
          this.reset();
          this.go(-1, 0);
        }
        return;
      }
      const remove = target.closest<HTMLElement>("[data-remove-file]");
      if (remove) {
        this.state.files.splice(Number(remove.dataset.removeFile), 1);
        this.fileNotice = "";
        this.refreshFiles();
        return;
      }
    });

    // A chip that is already chosen can be un-chosen when its question is optional. The browser
    // sends no change event for a radio that is clicked twice, so this runs after the click settles.
    root.addEventListener(
      "click",
      (event) => {
        const input = (event.target as HTMLElement).closest(".brief-chip")?.querySelector<HTMLInputElement>("input.brief-pick");
        if (!input || !input.checked) return;
        const id = input.dataset.fieldId!;
        if (this.step?.fields.find((field) => field.id === id)?.required) return;
        window.setTimeout(() => {
          input.checked = false;
          delete this.state.answers[id];
        }, 0);
      },
      true
    );

    root.addEventListener("change", (event) => {
      const target = event.target as HTMLInputElement;
      if (target.matches("input.brief-pick")) return this.onPick(target);
      if (target.matches("input.brief-file-input")) {
        this.addFiles(Array.from(target.files ?? []));
        target.value = "";
      }
    });

    root.addEventListener("input", (event) => {
      const target = event.target as HTMLInputElement;
      if (target.dataset?.answer) {
        this.state.answers[target.dataset.answer] = target.value;
        if (target.getAttribute("aria-invalid") === "true") {
          target.removeAttribute("aria-invalid");
          delete this.errors[target.dataset.answer];
          target.closest(".brief-field")?.querySelector(".brief-error")?.remove();
        }
      }
    });

    root.addEventListener("submit", (event) => {
      event.preventDefault();
      this.next();
    });

    root.addEventListener("keydown", (event) => this.onKey(event as KeyboardEvent));

    // Dragging files onto the drop area (desktop).
    root.addEventListener("dragover", (event) => {
      if ((event.target as HTMLElement).closest("[data-drop]")) {
        event.preventDefault();
        (event.target as HTMLElement).closest("[data-drop]")!.classList.add("is-over");
      }
    });
    root.addEventListener("dragleave", (event) => (event.target as HTMLElement).closest("[data-drop]")?.classList.remove("is-over"));
    root.addEventListener("drop", (event) => {
      const zone = (event.target as HTMLElement).closest("[data-drop]");
      if (!zone) return;
      event.preventDefault();
      zone.classList.remove("is-over");
      this.addFiles(Array.from((event as DragEvent).dataTransfer?.files ?? []));
    });

    if (this.mode === "overlay") {
      // Escape: close through our own path so the exit animation and history stay in step.
      root.addEventListener("cancel", (event) => {
        event.preventDefault();
        this.requestClose();
      });
    }
  }

  private onPick(input: HTMLInputElement) {
    const fieldId = input.dataset.fieldId!;
    const step = this.step!;
    const field = step.fields.find((candidate) => candidate.id === fieldId)!;
    delete this.errors[fieldId];
    this.root.querySelector(`[data-field="${CSS.escape(fieldId)}"] > .brief-error`)?.remove();

    if (fieldId === PICKER) {
      window.clearTimeout(this.advanceTimer);
      this.advanceTimer = window.setTimeout(() => this.chooseService(input.value), reducedMotion() ? 0 : 260);
      return;
    }

    if (field.kind === "multi") {
      this.state.answers[fieldId] = toggleOption(field, asList(this.state.answers[fieldId]), input.value);
    } else {
      this.state.answers[fieldId] = input.value;
    }
    this.markSelection(field);

    // A single question with nothing left to say moves on by itself, as the options settle.
    const option = (field.kind === "choice" || field.kind === "multi" ? field.options : []).find((candidate) => candidate.id === input.value);
    const alone = step.fields.length === 1 && field.kind === "choice" && field.layout !== "chips";
    window.clearTimeout(this.advanceTimer);
    if (alone && !option?.follow && this.index < this.steps.length - 1) {
      this.advanceTimer = window.setTimeout(() => this.next(), reducedMotion() ? 0 : 280);
    }
  }

  /** Mirrors the chosen options into the page without redrawing it (keeps focus, keeps animation calm). */
  private markSelection(field: Field) {
    if (field.kind !== "choice" && field.kind !== "multi") return;
    const chosen = field.id === PICKER ? [this.state.service] : asList(this.state.answers[field.id]);
    const wrap = this.root.querySelector(`[data-field="${CSS.escape(field.id)}"]`);
    wrap?.querySelectorAll<HTMLInputElement>("input.brief-pick").forEach((input) => {
      input.checked = chosen.includes(input.value);
    });
    wrap?.querySelectorAll<HTMLElement>("[data-follow-for]").forEach((follow) => {
      const show = chosen.includes(follow.dataset.followFor!);
      follow.hidden = !show;
      if (show && finePointer()) follow.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
    });
  }

  private onKey(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing) return;
    const target = event.target as HTMLElement;
    const typing = target.matches("input[type=text], input[type=email], input[type=tel], textarea");

    if (event.key === "Enter") {
      if (target.closest("button, a, summary") || target.matches("input[type=file]")) return;
      if (target.matches("textarea") && !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      this.next();
      return;
    }

    // A, B, C… choose the matching option of a choice question, as in the options' own keys.
    if (!typing && !event.metaKey && !event.ctrlKey && !event.altKey && /^[a-z]$/i.test(event.key) && !this.sent) {
      const step = this.step;
      const field = step?.fields[0];
      if (!step || !field || step.fields.length !== 1 || (field.kind !== "choice" && field.kind !== "multi") || (field.kind === "choice" && field.layout === "chips")) return;
      const index = LETTERS.indexOf(event.key.toUpperCase());
      const option = field.options[index];
      if (!option) return;
      event.preventDefault();
      const input = this.root.querySelector<HTMLInputElement>(`input.brief-pick[value="${CSS.escape(option.id)}"]`);
      if (!input) return;
      if (field.kind === "multi") input.checked = !input.checked;
      else input.checked = true;
      input.dispatchEvent(new Event("change", { bubbles: true }));
      input.focus({ preventScroll: true });
    }
  }

  /* ----------------------------------------------------------------- files */

  private addFiles(incoming: File[]) {
    const accepted = incoming.filter((file) => /^image\//.test(file.type) || /\.(pdf|pptx?|key|docx?)$/i.test(file.name));
    this.fileNotice = accepted.length < incoming.length ? "Some files were skipped. Please attach images, PDFs or presentations." : "";
    for (const file of accepted) {
      if (this.state.files.some((known) => known.name === file.name && known.size === file.size)) continue;
      if (this.state.files.length >= MAX_FILES) {
        this.fileNotice = `Please attach up to ${MAX_FILES} files.`;
        break;
      }
      this.state.files.push(file);
    }
    const problem = fileProblem(this.state.files);
    if (problem) {
      this.state.files.pop();
      this.fileNotice = problem;
    }
    this.refreshFiles();
  }

  private refreshFiles() {
    const list = this.root.querySelector("[data-file-list]");
    const note = this.root.querySelector("[data-file-error]");
    if (list) list.innerHTML = this.fileListHtml();
    if (note) note.textContent = this.fileNotice;
  }

  /* ---------------------------------------------------------------- submit */

  private async submit() {
    this.collect();
    const bad = firstInvalidStep(this.state);
    if (bad !== -1) {
      this.go(bad, -1);
      this.errors = validateStep(this.steps[bad]!, this.state);
      this.render(0, false);
      this.focusFirstInvalid();
      return;
    }
    if (this.state.website.trim()) {
      // A person never fills the trap field. Look finished, send nothing.
      this.finish(false, false);
      return;
    }
    const signature = JSON.stringify({ a: this.state.answers, s: this.state.service, f: this.state.files.map((file) => file.name + file.size) });
    if (signature !== this.lastSignature || !this.requestId) {
      this.requestId = crypto.randomUUID();
      this.lastSignature = signature;
    }
    const payload = toPayload(this.state, this.requestId, window.location.pathname);

    if (global.enquiry.mode === "preview") {
      this.finish(true, false);
      return;
    }

    this.busy = true;
    this.root.querySelector(".brief-form")?.setAttribute("aria-busy", "true");
    this.root.querySelectorAll<HTMLButtonElement>(".brief-actions button").forEach((button) => (button.disabled = true));
    const primary = this.root.querySelector<HTMLElement>("button.brief-next[data-primary] > span:first-child");
    if (primary) primary.textContent = "Sending";
    try {
      const result = await sendBrief(payload, { files: this.state.files });
      this.busy = false;
      this.finish(false, result.attachments === "dropped");
    } catch {
      this.busy = false;
      this.serverError = "We could not send your brief. Please try again, or write to us by email or WhatsApp.";
      this.render(0, false);
    }
  }

  private finish(preview: boolean, dropped: boolean) {
    const label = getService(this.state.service)?.label ?? "";
    this.sent = { label, preview, dropped };
    // Personal details leave memory as soon as the brief is accepted.
    this.state = createState(this.state.service);
    this.requestId = "";
    this.lastSignature = "";
    this.serverError = "";
    this.index = this.steps.length;
    this.render(1);
    if (!preview) document.dispatchEvent(new CustomEvent("impact:enquiry-sent"));
    this.afterStepChange();
  }
}

/* ------------------------------------------------------------ entry points */

let overlay: BriefApp | null = null;

/** Opens the sheet over the current page, creating it the first time. */
export function openBrief(options: { service?: string; trigger?: HTMLElement | null } = {}) {
  if (!overlay) {
    const dialog = document.createElement("dialog");
    dialog.setAttribute("aria-modal", "true");
    document.body.append(dialog);
    overlay = new BriefApp(dialog, { mode: "overlay" });
  }
  overlay.open(options.service, options.trigger);
}

/** Sets the brief into its own page (/discuss-a-project). */
export function mountBriefPage(root: HTMLElement, service?: string) {
  return new BriefApp(root, { mode: "page", service });
}
