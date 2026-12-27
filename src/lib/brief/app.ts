/**
 * The brief's interface: one controller, two ways of being shown.
 *
 *   - "overlay": a full-screen sheet over whatever page the visitor is reading
 *     (opened by a link carrying `data-brief-service`, see launcher.ts);
 *   - "page": the same form set into /discuss-a-project.
 *
 * It is one screen: project type, description, name, email or phone, send. Both
 * read src/content/brief.ts and use src/lib/brief/engine.ts. Answers live in
 * memory only, for as long as the page does: closing and reopening the sheet, or
 * changing the project type, never loses them, and nothing is written to browser
 * storage.
 */
import "@/styles/brief.css";
import { global } from "@/content/global";
import { DEFAULT_SERVICE, briefCopy, services, type Field, type Step } from "@/content/brief";
import {
  FILE_ACCEPT,
  MAX_FILES,
  MAX_FILE_BYTES,
  asList,
  asText,
  createState,
  fileProblem,
  getService,
  resolveService,
  stepsFor,
  toPayload,
  toggleOption,
  validateStep,
  withDefaultService,
  type BriefState,
  type StepErrors
} from "./engine";
import { sendBrief } from "./transport";

type Gsap = typeof import("gsap").gsap;

const esc = (value: unknown) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const ARROW = '<svg class="brief-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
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
  private errors: StepErrors = {};
  private fileNotice = "";
  private serverError = "";
  private busy = false;
  private sent: { label: string; preview: boolean; dropped: boolean } | null = null;
  private requestId = "";
  private lastSignature = "";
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
    root.classList.add("brief", `brief--${options.mode}`);
    if (options.mode === "overlay") this.dialog = root as HTMLDialogElement;
    this.bind();
    void loadMotion().then((gsap) => {
      this.gsap = gsap;
    });
    if (options.mode === "page") {
      this.isOpen = true;
      this.render(false);
    }
  }

  /* ------------------------------------------------------------- lifecycle */

  open(service?: string, trigger?: HTMLElement | null) {
    const wanted = resolveService(service);
    if (this.sent) this.reset();
    if (wanted) this.state.service = wanted;
    this.trigger = trigger ?? (document.activeElement as HTMLElement | null);
    this.errors = {};
    this.serverError = "";
    this.collect();

    if (this.isOpen) return;
    this.isOpen = true;
    this.session += 1;
    this.render(false);
    const sheet = this.dialog!;
    document.documentElement.style.setProperty("--brief-sbw", `${window.innerWidth - document.documentElement.clientWidth}px`);
    document.documentElement.classList.add("brief-lock");
    sheet.showModal();
    history.pushState({ impactBrief: true }, "");
    window.addEventListener("popstate", this.onPopState);
    this.trackViewport();
    void this.reveal().then(() => this.focusStart());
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
        duration: 0.45,
        ease: "power3.inOut",
        onComplete: () => gsap.set(this.dialog, { clearProps: "clipPath" })
      }
    );
    await new Promise((resolve) => window.setTimeout(resolve, 240));
  }

  private async conceal() {
    const gsap = this.gsap;
    if (!gsap || !this.dialog || reducedMotion()) return;
    await gsap
      .to(this.dialog, { clipPath: "polygon(0% 0%, 0% 0%, -14% 100%, -14% 100%)", duration: 0.35, ease: "power3.inOut" })
      .then(() => gsap.set(this.dialog, { clearProps: "clipPath" }));
  }

  private reset() {
    this.state = createState();
    this.sent = null;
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

  /** The groups of fields of the chosen project type (or of the default one). */
  private get groups(): Step[] {
    return stepsFor(this.state.service || DEFAULT_SERVICE);
  }

  private get fields(): Field[] {
    return this.groups.flatMap((group) => group.fields);
  }

  private hasValue(field: Field) {
    if (field.kind === "files") return this.state.files.length > 0;
    return asList(this.state.answers[field.id]).join("").trim() !== "";
  }

  private validate(): StepErrors {
    const state = withDefaultService(this.state);
    return Object.assign({}, ...this.groups.map((group) => validateStep(group, state)));
  }

  private next() {
    if (this.busy || this.sent) return;
    this.collect();
    this.serverError = "";
    this.errors = this.validate();
    if (Object.keys(this.errors).length) {
      this.render(false);
      this.focusFirstInvalid();
      return;
    }
    void this.submit();
  }

  /** Reads the visible inputs into the state, so that a redraw never loses them. */
  private collect() {
    const form = this.root.querySelector<HTMLFormElement>(".brief-form");
    if (!form || this.sent) return;
    form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[data-answer]").forEach((input) => {
      this.state.answers[input.dataset.answer!] = input.value;
    });
    const trap = form.querySelector<HTMLInputElement>('input[name="website"]');
    if (trap) this.state.website = trap.value;
  }

  /* ---------------------------------------------------------------- render */

  private render(animate = true) {
    const sent = this.sent !== null;

    this.ensureShell();
    this.root.querySelector(".brief-main")!.innerHTML = `<form class="brief-form" data-view="${sent ? "sent" : "form"}" novalidate autocomplete="on">
        <div class="brief-aside">
          <h2 class="brief-title" id="${this.uid}-title" tabindex="-1">${esc(sent ? briefCopy.sentTitle : briefCopy.title)}</h2>
          <p class="brief-intro">${esc(sent ? briefCopy.sentHint : briefCopy.intro)}</p>
        </div>
        ${sent ? "" : this.directHtml()}
        <div class="brief-step">${sent ? this.sentHtml() : this.formHtml()}</div>
        ${sent ? this.directHtml() : ""}
        <div class="brief-trap" aria-hidden="true"><label>Leave this field empty<input name="website" tabindex="-1" autocomplete="off" value="${esc(this.state.website)}"></label></div>
      </form>`;

    if (this.mode === "overlay") this.root.setAttribute("aria-labelledby", `${this.uid}-title`);
    if (animate) this.animate();
  }

  private ensureShell() {
    if (this.root.querySelector(".brief-shell")) return;
    const bar =
      this.mode === "overlay"
        ? `<header class="brief-bar">
            <img class="brief-logo" src="/assets/logo/impact-murals.svg" alt="Impact Murals" width="40" height="17">
            <button type="button" class="brief-close" data-action="close">Close ${CROSS}</button>
          </header>`
        : "";
    this.root.innerHTML = `<div class="brief-shell">${bar}<div class="brief-main"></div></div>`;
  }

  private formHtml() {
    const groups = this.groups;
    const hint = groups[0]?.hint ?? "";
    const main = this.fields.filter((field) => !field.more);
    const more = this.fields.filter((field) => field.more);

    /* Fields that can replace one another (email, phone) share a row, with one line under it. */
    let html = this.serviceHtml();
    for (let i = 0; i < main.length; i += 1) {
      const field = main[i]!;
      if (!("alternative" in field && field.alternative)) {
        html += this.fieldHtml(field, field.kind === "long" ? hint : "");
        continue;
      }
      const pair = [field];
      while (main[i + 1]?.alternative) pair.push(main[++i]!);
      const note = this.errors._step
        ? `<p class="brief-error" id="${this.uid}-reach" role="alert">${esc(this.errors._step)}</p>`
        : `<p class="brief-note" id="${this.uid}-reach">${esc(briefCopy.contactNote)}</p>`;
      html += `<div class="brief-pair-group"><div class="brief-pair">${pair.map((item) => this.fieldHtml(item, "")).join("")}</div>${note}</div>`;
    }

    // The extras stay folded unless the visitor has already used them or one needs attention.
    const open = more.some((field) => this.hasValue(field) || this.errors[field.id]);
    const details = more.length
      ? `<details class="brief-more"${open ? " open" : ""}>
          <summary class="brief-more-toggle"><span class="brief-more-plus" aria-hidden="true"></span>${esc(briefCopy.detailsLabel)}</summary>
          <div class="brief-more-fields">${more.map((field) => this.fieldHtml(field, "")).join("")}</div>
        </details>`
      : "";

    const serverError = this.serverError ? `<p class="brief-banner" role="alert">${esc(this.serverError)}</p>` : "";
    const privacy = global.privacyUrl
      ? `<p class="brief-privacy">${esc(briefCopy.privacy)} <a href="${esc(global.privacyUrl)}" target="_blank" rel="noopener noreferrer">Privacy notice</a>.</p>`
      : "";

    return `<div class="brief-fields">${html}${details}</div>
      ${serverError}
      <div class="brief-actions">
        <button type="submit" class="brief-next" data-primary><span>${esc(briefCopy.sendLabel)}</span>${ARROW}</button>
      </div>
      ${privacy}`;
  }

  private serviceHtml() {
    const id = `${this.uid}-service`;
    const options = services
      .map((service) => `<option value="${esc(service.id)}" ${service.id === this.state.service ? "selected" : ""}>${esc(service.label)}</option>`)
      .join("");
    return `<div class="brief-field">
        <label class="brief-label" for="${id}">${esc(briefCopy.serviceLabel)}<span class="brief-optional"> optional</span></label>
        <div class="brief-select"><select class="brief-input" id="${id}" data-service><option value="">${esc(briefCopy.serviceNone)}</option>${options}</select></div>
      </div>`;
  }

  private fieldHtml(field: Field, hint: string): string {
    const id = `${this.uid}-${field.id}`;
    const error = this.errors[field.id];
    const errorHtml = error ? `<p class="brief-error" id="${id}-error">${esc(error)}</p>` : "";
    const hintHtml = hint ? `<p class="brief-note brief-note--above" id="${id}-hint">${esc(hint)}</p>` : "";
    const reach = field.alternative ? `${this.uid}-reach` : "";
    const describedBy = [hint ? `${id}-hint` : "", error ? `${id}-error` : "", reach].filter(Boolean).join(" ");
    const invalid = error || (field.alternative && this.errors._step);

    if (field.kind === "files") {
      return `<div class="brief-field brief-files" data-field="${esc(field.id)}">
          <p class="brief-label" id="${id}-label">${esc(field.label)}</p>
          <label class="brief-drop" data-drop>
            <input class="brief-file-input" type="file" multiple accept="${FILE_ACCEPT}" aria-labelledby="${id}-label" aria-describedby="${id}-note">
            <span class="brief-drop-plus" aria-hidden="true">+</span>
            <span class="brief-drop-text"><span class="brief-drop-title">Add files</span><span class="brief-drop-note" id="${id}-note">${esc(field.hint ?? "")} Up to ${MAX_FILES} files, ${Math.round(MAX_FILE_BYTES / 1024 / 1024)} MB in total.</span></span>
          </label>
          <ul class="brief-file-list" data-file-list>${this.fileListHtml()}</ul>
          <p class="brief-error" data-file-error role="alert">${esc(this.fileNotice || error || "")}</p>
        </div>`;
    }

    const common = `id="${id}" data-answer="${esc(field.id)}" name="${esc(field.id)}" ${invalid ? 'aria-invalid="true"' : ""} ${describedBy ? `aria-describedby="${describedBy}"` : ""} ${field.required ? "required" : ""}`;
    /* Each field on the first view says whether it must be filled; the pair says it in the line under it. */
    const tag = field.more || field.alternative ? "" : `<span class="brief-optional"> ${field.required ? "required" : "optional"}</span>`;
    const label = `<label class="brief-label" for="${id}">${esc(field.label)}${tag}</label>`;

    if (field.kind === "choice" || field.kind === "multi") {
      const chosen = asList(this.state.answers[field.id]);
      const options = field.options
        .map((option) => `<option value="${esc(option.id)}" ${chosen.includes(option.id) ? "selected" : ""}>${esc(option.label)}</option>`)
        .join("");
      const multiple = field.kind === "multi" ? "multiple" : "";
      return `<div class="brief-field" data-field="${esc(field.id)}">${label}${hintHtml}<div class="brief-select"><select class="brief-input" ${common} ${multiple}>${multiple ? "" : '<option value="">Choose one</option>'}${options}</select></div>${errorHtml}</div>`;
    }

    const value = asText(this.state.answers[field.id]);
    if (field.kind === "long") {
      return `<div class="brief-field" data-field="${esc(field.id)}">${label}${hintHtml}<textarea class="brief-input brief-input--long" ${common} rows="3" maxlength="3000" placeholder="${esc(field.placeholder ?? "")}">${esc(value)}</textarea>${errorHtml}</div>`;
    }
    const inputType = field.input ?? "text";
    const mode = inputType === "tel" ? 'inputmode="tel"' : inputType === "email" ? 'inputmode="email"' : "";
    return `<div class="brief-field" data-field="${esc(field.id)}">${label}${hintHtml}<input class="brief-input" ${common} type="${inputType}" ${mode} value="${esc(value)}" maxlength="254" autocomplete="${esc(field.autocomplete ?? "off")}" placeholder="${esc(field.placeholder ?? "")}">${errorHtml}</div>`;
  }

  private fileListHtml() {
    return this.state.files
      .map(
        (file, i) =>
          `<li><span class="brief-file-name">${esc(file.name)}</span><span class="brief-file-size">${formatSize(file.size)}</span><button type="button" class="brief-link" data-remove-file="${i}" aria-label="Remove ${esc(file.name)}">Remove</button></li>`
      )
      .join("");
  }

  private sentHtml() {
    const sent = this.sent!;
    const note = sent.preview
      ? '<p class="brief-banner">Preview mode: nothing was sent.</p>'
      : sent.dropped
        ? '<p class="brief-banner">Your brief arrived, but the files could not be attached. Please send them by email or WhatsApp.</p>'
        : "";
    const recap = sent.label
      ? `<p class="brief-recap"><span class="brief-label">${esc(briefCopy.serviceLabel)}</span><span class="brief-recap-value">${esc(sent.label)}</span></p>`
      : "";
    return `${recap}
      ${note}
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

  private animate() {
    const gsap = this.gsap;
    if (!gsap || reducedMotion()) return;
    const parts = this.root.querySelectorAll(".brief-aside, .brief-step, .brief-direct");
    gsap.fromTo(
      parts,
      { opacity: 0, y: 10 },
      { opacity: 1, y: 0, duration: 0.4, ease: "power2.out", stagger: 0.05, clearProps: "opacity,transform" }
    );
  }

  private afterViewChange() {
    const main = this.root.querySelector<HTMLElement>(".brief-main");
    if (main) main.scrollTop = 0;
    if (this.mode === "page") {
      const top = this.root.getBoundingClientRect().top;
      // Under the site's fixed header counts as out of sight; the stylesheet's scroll margin clears it.
      const margin = parseFloat(getComputedStyle(this.root).scrollMarginTop) || 0;
      if (top < margin) this.root.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" });
    }
    this.root.querySelector<HTMLElement>(".brief-title")?.focus({ preventScroll: true });
  }

  /** With a real keyboard, the description; on a touch screen the title, so no keyboard jumps up. */
  private focusStart() {
    const target = !this.sent && finePointer() ? "textarea" : ".brief-title";
    this.root.querySelector<HTMLElement>(target)?.focus({ preventScroll: true });
  }

  private focusFirstInvalid() {
    const bad = this.root.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (bad) return void bad.focus();
    const field = this.root.querySelector<HTMLElement>(".brief-error:not(:empty)")?.closest(".brief-field")?.querySelector<HTMLElement>("input, textarea");
    (field ?? this.root.querySelector<HTMLElement>(".brief-title"))?.focus();
  }

  private bind() {
    const root = this.root;

    root.addEventListener("click", (event) => {
      const target = event.target as HTMLElement;
      const action = target.closest<HTMLElement>("[data-action]")?.dataset.action;
      if (action) {
        event.preventDefault();
        if (action === "close") this.requestClose();
        else if (action === "restart") {
          this.reset();
          this.render();
          this.afterViewChange();
        }
        return;
      }
      const remove = target.closest<HTMLElement>("[data-remove-file]");
      if (remove) {
        this.state.files.splice(Number(remove.dataset.removeFile), 1);
        this.fileNotice = "";
        this.refreshFiles();
      }
    });

    root.addEventListener("change", (event) => {
      const target = event.target as HTMLInputElement;
      if (target.matches("select[data-service]")) return this.setService(target.value);
      if (target.matches("select[data-answer]")) {
        const field = this.fields.find((candidate) => candidate.id === target.dataset.answer);
        if (field?.kind === "multi") this.state.answers[field.id] = toggleOption(field, asList(this.state.answers[field.id]), target.value);
        else this.state.answers[target.dataset.answer!] = target.value;
        return;
      }
      if (target.matches("input.brief-file-input")) {
        this.addFiles(Array.from(target.files ?? []));
        target.value = "";
      }
    });

    root.addEventListener("input", (event) => {
      const target = event.target as HTMLInputElement;
      const id = target.dataset?.answer;
      if (!id || target.tagName === "SELECT") return;
      this.state.answers[id] = target.value;
      this.clearError(target, id);
    });

    root.addEventListener("submit", (event) => {
      event.preventDefault();
      this.next();
    });

    // Enter in a one-line field sends the form natively; in the description it takes Ctrl or Cmd.
    root.addEventListener("keydown", (event) => {
      const key = event as KeyboardEvent;
      if (key.key !== "Enter" || !(key.metaKey || key.ctrlKey) || !(key.target as HTMLElement).matches("textarea")) return;
      key.preventDefault();
      this.next();
    });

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

  /** A new project type changes only the prompt under the description: nothing typed is touched. */
  private setService(id: string) {
    this.state.service = resolveService(id);
    const hint = this.root.querySelector(`#${this.uid}-brief-hint`);
    if (hint) hint.textContent = this.groups[0]?.hint ?? "";
    const direct = this.root.querySelector(".brief-direct");
    if (direct) direct.outerHTML = this.directHtml();
  }

  private clearError(input: HTMLElement, id: string) {
    const reach = (id === "email" || id === "phone") && this.errors._step;
    if (reach) {
      delete this.errors._step;
      this.root.querySelectorAll(".brief-pair [aria-invalid]").forEach((field) => field.removeAttribute("aria-invalid"));
      const note = this.root.querySelector(`#${this.uid}-reach`);
      if (note) {
        note.className = "brief-note";
        note.removeAttribute("role");
        note.textContent = briefCopy.contactNote;
      }
    }
    if (input.getAttribute("aria-invalid") === "true" || this.errors[id]) {
      input.removeAttribute("aria-invalid");
      delete this.errors[id];
      input.closest(".brief-field")?.querySelector(".brief-error")?.remove();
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
    if (this.state.website.trim()) {
      // A person never fills the trap field. Look finished, send nothing.
      this.finish(false, false);
      return;
    }
    const state = withDefaultService(this.state);
    const signature = JSON.stringify({ a: state.answers, s: state.service, f: state.files.map((file) => file.name + file.size) });
    if (signature !== this.lastSignature || !this.requestId) {
      this.requestId = crypto.randomUUID();
      this.lastSignature = signature;
    }
    const payload = toPayload(state, this.requestId, window.location.pathname);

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
      const result = await sendBrief(payload, { files: state.files });
      this.busy = false;
      this.finish(false, result.attachments === "dropped");
    } catch {
      this.busy = false;
      this.serverError = "We could not send your brief. Please try again, or write to us by email or WhatsApp.";
      this.render(false);
      this.root.querySelector<HTMLElement>("button.brief-next")?.focus();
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
    this.render();
    if (!preview) document.dispatchEvent(new CustomEvent("impact:enquiry-sent"));
    this.afterViewChange();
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
