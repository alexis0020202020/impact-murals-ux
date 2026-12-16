/**
 * Playback for the opening film of /art-for-brands (`video[data-hero-video]`, drawn by
 * src/components/art-for-brands/Hero.astro). It is the /events script, forked so the two pages stay independent. The clips lower down use the shared script
 * (src/lib/automotive-video.ts), which waits for the visitor to scroll; this one
 * is on the first screen, so it starts by itself, but only once the page has
 * loaded and the browser is idle: the poster, the fonts and the text never
 * compete with it. It stays a still for a visitor who prefers reduced motion,
 * asks to save data or is on a 3G connection or slower. It pauses off screen and
 * in a hidden tab, and the visitor can pause it (WCAG 2.2.2).
 */
type SavingConnection = { saveData?: boolean; effectiveType?: string };

export function initAfbHeroVideo(root: ParentNode = document) {
  const video = root.querySelector<HTMLVideoElement>("video[data-hero-video]");
  const frame = video?.closest<HTMLElement>(".auto-frame");
  const source = video?.dataset.src;
  if (!video || !frame || !source || !("IntersectionObserver" in window)) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const connection = (navigator as Navigator & { connection?: SavingConnection }).connection;
  if (reduced.matches || connection?.saveData || /^(slow-2g|2g|3g)$/.test(connection?.effectiveType ?? "")) return;

  const toggle = frame.querySelector<HTMLButtonElement>("[data-video-toggle]");
  let visible = true;
  let ready = false;
  let userPaused = false;
  let blocked = false;
  let stopped = false;

  const syncToggle = () => {
    if (!toggle) return;
    const offerPlay = userPaused || blocked;
    toggle.dataset.paused = String(offerPlay);
    const label = offerPlay ? toggle.dataset.labelPlay : toggle.dataset.labelPause;
    if (label) toggle.setAttribute("aria-label", label);
  };

  const update = () => {
    if (!ready || stopped) return;
    if (visible && !userPaused && !document.hidden) {
      if (!video.getAttribute("src")) {
        video.preload = "auto";
        video.muted = true;
        video.src = source;
      }
      video.play()?.catch(() => {
        // Autoplay refused (battery saver, data saver): keep the poster; the button offers play.
        blocked = true;
        syncToggle();
      });
    } else if (!video.paused) {
      video.pause();
    }
  };

  const stop = () => {
    stopped = true;
    video.pause();
    video.classList.remove("is-live");
    frame.dataset.videoState = "idle";
    if (toggle) toggle.hidden = true;
  };

  video.addEventListener("playing", () => {
    blocked = false;
    frame.dataset.videoState = "playing";
    video.classList.add("is-live");
    syncToggle();
  });
  video.addEventListener("pause", () => {
    if (!stopped) frame.dataset.videoState = "paused";
  });
  // A clip that cannot be read simply never appears: the poster is the picture.
  video.addEventListener("error", stop);

  toggle?.addEventListener("click", () => {
    if (video.paused) {
      userPaused = false;
      blocked = false;
    } else {
      userPaused = true;
    }
    update();
    syncToggle();
  });

  new IntersectionObserver(
    (records) => {
      visible = records[records.length - 1]?.isIntersecting ?? visible;
      update();
    },
    { threshold: 0.2 }
  ).observe(frame);

  const begin = () => {
    if (stopped) return;
    ready = true;
    if (toggle) toggle.hidden = false;
    syncToggle();
    update();
  };
  const arm = () => {
    // Safari has no requestIdleCallback.
    if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(() => begin(), { timeout: 2000 });
    else setTimeout(begin, 200);
  };
  if (document.readyState === "complete") arm();
  else window.addEventListener("load", arm, { once: true });

  document.addEventListener("visibilitychange", update);
  reduced.addEventListener("change", () => {
    if (reduced.matches) stop();
  });
}
