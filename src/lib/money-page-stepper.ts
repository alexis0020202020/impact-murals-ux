/**
 * The interactive process of a money page (`[data-mp-stepper]`, drawn by
 * src/components/murals/Process.astro).
 *
 * The markup is complete without this script: every step is a numeral, a name and
 * its sentence. The script makes it an accordion in which one step is open at a time:
 *
 *   - each name becomes a real button (`aria-expanded`, `aria-controls`) and each
 *     sentence a labelled region; Enter and Space open a step, the arrow keys, Home
 *     and End move between the names;
 *   - `data-state` (done, active, todo) on each step is what the stylesheet draws:
 *     the rules and numerals of the steps already passed stay filled;
 *   - the first time the process is mostly on screen, it shows the four steps once,
 *     a step each 1.2 seconds, then rests on the first. That is under five seconds and
 *     any pointer, key or focus inside the list ends it, so nothing keeps moving
 *     under a reader. It never runs for a visitor who prefers reduced motion.
 */
const STEP_MS = 1200;
const REST_MS = 900;

export function initMoneyStepper(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>("[data-mp-stepper]").forEach(setup);
}

function setup(list: HTMLElement) {
  const items = Array.from(list.querySelectorAll<HTMLElement>("[data-mp-step-item]"));
  if (items.length < 2 || list.dataset.ready !== undefined) return;

  const uid = `mp-step-${Math.random().toString(36).slice(2, 7)}`;
  const buttons: HTMLButtonElement[] = [];
  const panels: HTMLElement[] = [];

  items.forEach((item, index) => {
    const head = item.querySelector<HTMLElement>("[data-mp-step-head]");
    const panel = item.querySelector<HTMLElement>("[data-mp-step-panel]");
    if (!head || !panel) return;

    const button = document.createElement("button");
    button.type = "button";
    button.className = head.className;
    button.id = `${uid}-${index}`;
    button.setAttribute("aria-controls", `${uid}-${index}-panel`);
    button.append(...Array.from(head.childNodes));
    head.replaceWith(button);

    panel.id = `${uid}-${index}-panel`;
    panel.setAttribute("role", "region");
    panel.setAttribute("aria-labelledby", button.id);

    buttons.push(button);
    panels.push(panel);
    button.addEventListener("click", () => {
      interrupt();
      select(index);
    });
  });

  let timer = 0;
  let playing = false;

  function select(index: number) {
    list.dataset.active = String(index);
    items.forEach((item, at) => {
      item.dataset.state = at < index ? "done" : at === index ? "active" : "todo";
      buttons[at]?.setAttribute("aria-expanded", String(at === index));
    });
  }

  function interrupt() {
    window.clearTimeout(timer);
    playing = false;
  }

  list.addEventListener("keydown", (event) => {
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (at < 0) return;
    const keys: Record<string, number> = {
      ArrowDown: (at + 1) % buttons.length,
      ArrowRight: (at + 1) % buttons.length,
      ArrowUp: (at - 1 + buttons.length) % buttons.length,
      ArrowLeft: (at - 1 + buttons.length) % buttons.length,
      Home: 0,
      End: buttons.length - 1
    };
    if (!(event.key in keys)) return;
    event.preventDefault();
    interrupt();
    buttons[keys[event.key]].focus();
  });
  list.addEventListener("pointerdown", interrupt, { passive: true });
  list.addEventListener("focusin", interrupt);

  list.dataset.ready = "";
  select(0);

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduced.matches || !("IntersectionObserver" in window)) return;

  const observer = new IntersectionObserver(
    (records) => {
      if (!records.some((record) => record.isIntersecting)) return;
      observer.disconnect();
      playing = true;
      const advance = (next: number) => {
        if (!playing) return;
        if (next < items.length) {
          select(next);
          timer = window.setTimeout(() => advance(next + 1), STEP_MS);
        } else {
          timer = window.setTimeout(() => {
            if (playing) select(0);
            playing = false;
          }, REST_MS);
        }
      };
      timer = window.setTimeout(() => advance(1), STEP_MS + 300);
    },
    { threshold: 0.55 }
  );
  observer.observe(list);
}
