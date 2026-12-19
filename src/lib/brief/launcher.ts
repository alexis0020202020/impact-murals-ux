/**
 * The only brief code every page carries: a click listener that opens the
 * brief over the page when a link names a service (`data-brief-service`).
 *
 * The brief itself (src/lib/brief/app.ts, its stylesheet and the animation
 * library) is fetched the first time it is needed, and warmed up as soon as a
 * visitor hovers, focuses or touches such a link, so it is usually there before
 * the click lands. The link is still a real link to /discuss-a-project: with
 * no script, in a new tab, or if anything fails to load, it simply goes there.
 */
const SELECTOR = "a[data-brief-service]";

type AppModule = typeof import("./app");
let loading: Promise<AppModule> | null = null;
const load = () => (loading ??= import("./app"));

const warm = (event: Event) => {
  if ((event.target as Element | null)?.closest?.(SELECTOR)) void load().catch(() => (loading = null));
};
document.addEventListener("pointerover", warm, { passive: true });
document.addEventListener("focusin", warm);
document.addEventListener("touchstart", warm, { passive: true });

document.addEventListener("click", async (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>(SELECTOR);
  if (!link || link.target === "_blank") return;
  event.preventDefault();
  link.setAttribute("aria-busy", "true");
  try {
    const { openBrief } = await load();
    openBrief({ service: link.dataset.briefService, trigger: link });
  } catch {
    loading = null;
    window.location.href = link.href;
  } finally {
    link.removeAttribute("aria-busy");
  }
});
