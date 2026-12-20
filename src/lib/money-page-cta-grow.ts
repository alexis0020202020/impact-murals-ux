/**
 * The primary button of a money page grows into the brief.
 *
 * A link marked `data-cta-grow` is also a brief link (`data-brief-service`, drawn
 * by <BriefCta>). On a plain click this script lets the button's own shape grow, in
 * its own colour, until it fills the screen, and opens the existing brief over it
 * (src/lib/brief/app.ts, untouched: its slanted wipe is what reveals the form on top
 * of the colour). Then the colour fades away. The brief is not rebuilt, restyled or
 * reached any other way: this only decides what the eye sees in the half second
 * before it opens.
 *
 * It steps aside, and the page's ordinary brief script (src/lib/brief/launcher.ts)
 * does its usual job, for a visitor who prefers reduced motion, for a click with a
 * modifier key or a middle button, and for a browser without the Web Animations API.
 * It is still a real link to /discuss-a-project in every one of those cases and with
 * no script at all; if the brief cannot be loaded it goes there.
 */
const SELECTOR = "a[data-cta-grow][data-brief-service]";
const GROW_MS = 560;
/** The brief starts opening while the colour is still growing, so the two read as one movement. */
const OPEN_AT_MS = 400;
const SETTLE_MS = 760;

type BriefModule = typeof import("./brief/app");
let loading: Promise<BriefModule> | null = null;
const load = () => (loading ??= import("./brief/app"));

export function initCtaGrow(root: ParentNode = document) {
  const links = Array.from(root.querySelectorAll<HTMLAnchorElement>(SELECTOR));
  if (!links.length || typeof Element.prototype.animate !== "function") return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let busy = false;

  for (const link of links) {
    // Same warm-up as the page's brief script: by the click, the form is usually already loaded.
    const warm = () => void load().catch(() => (loading = null));
    link.addEventListener("pointerenter", warm, { passive: true, once: true });
    link.addEventListener("focus", warm, { once: true });
    link.addEventListener("touchstart", warm, { passive: true, once: true });

    link.addEventListener("click", async (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (reduced.matches || link.target === "_blank") return;

      // From here the script owns the click: the page's own brief script must not open the form twice.
      event.preventDefault();
      event.stopPropagation();
      if (busy) return;
      busy = true;

      const rect = link.getBoundingClientRect();
      const width = document.documentElement.clientWidth;
      const height = document.documentElement.clientHeight;
      const layer = document.createElement("div");
      layer.className = "mp-grow";
      layer.setAttribute("aria-hidden", "true");
      document.body.append(layer);
      link.setAttribute("aria-busy", "true");

      const grow = layer.animate(
        [
          { clipPath: `inset(${rect.top}px ${width - rect.right}px ${height - rect.bottom}px ${rect.left}px)` },
          { clipPath: "inset(0px 0px 0px 0px)" }
        ],
        { duration: GROW_MS, easing: "cubic-bezier(0.7, 0, 0.2, 1)", fill: "forwards" }
      );

      const cleanup = () => {
        layer.remove();
        link.removeAttribute("aria-busy");
        busy = false;
      };

      try {
        const [{ openBrief }] = await Promise.all([load(), new Promise((resolve) => window.setTimeout(resolve, OPEN_AT_MS))]);
        openBrief({ service: link.dataset.briefService, trigger: link });
        await grow.finished.catch(() => undefined);
        await new Promise((resolve) => window.setTimeout(resolve, Math.max(0, SETTLE_MS - (GROW_MS - OPEN_AT_MS))));
        await layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: "ease-out", fill: "forwards" }).finished.catch(() => undefined);
        cleanup();
      } catch {
        // The brief could not be loaded: the link's own address is the fallback.
        loading = null;
        window.location.href = link.href;
      }
    });
  }
}
