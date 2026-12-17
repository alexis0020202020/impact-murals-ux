import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Motion of /art-for-brands (the /events motion, forked so the two pages stay
 * independent), on top of the site's letter fragments (`FragmentMotion.astro`: the
 * drift of the cut letters as a section scrolls by). /automotive's shared scroll
 * fade is not used here: it held sections almost invisible during a quick scroll.
 * What moves is small, short, starts before it is seen and never dims the content:
 *
 *   - `[data-auto-reveal]`: a block rises a few pixels as it comes in (no fade).
 *   - `[data-auto-scale]`: a picture settles from a slight enlargement, once.
 *   - `[data-afb-cut]`: a heading is revealed by a slanted wipe, the angle of the
 *     logo's signal tick, once, just before it enters.
 *   - `.hm-cut`: the homepage's cut word (lib/home-motion.ts, the same tween)
 *     closes on its seam as it arrives; the words in the opening close by CSS.
 *   - the opening is left alone: its film is never enlarged or cut by the scroll.
 *   - "how we work": each step's rule and numeral fill as it crosses the screen,
 *     led by a signal slash, and empty if the visitor scrolls back.
 *
 * Everything is transform, opacity or a clip, so nothing reflows. The page is
 * complete without this script: a heading, a numeral and the opening are fully
 * visible by default, and under reduced motion it exits before touching anything.
 * No pinned element, no snapping, no scroll hijacking.
 */
export function initAfbMotion(root: ParentNode = document) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const phone = !window.matchMedia("(min-width: 768px)").matches;

  reveals(root);
  cutHeadings(root);
  cutWords(root);
  steps(root, phone);
}

/** Blocks rise and pictures settle as they reach the screen. Nothing fades, so content is never dimmed however fast the scroll. */
function reveals(root: ParentNode) {
  root.querySelectorAll<HTMLElement>("[data-auto-reveal]").forEach((element) => {
    gsap.from(element, {
      y: 18,
      duration: 0.35,
      ease: "power2.out",
      scrollTrigger: { trigger: element, start: "top bottom", once: true }
    });
  });

  root.querySelectorAll<HTMLElement>("[data-auto-scale]").forEach((element) => {
    // A clip and its poster settle together, so the loop never slides against its own still.
    const media = element.querySelectorAll<HTMLElement>("img, video");
    if (!media.length) return;
    gsap.fromTo(
      media,
      { scale: 1.04, transformOrigin: "50% 50%" },
      { scale: 1, duration: 0.6, ease: "power2.out", scrollTrigger: { trigger: element, start: "top bottom", once: true } }
    );
  });
}

/** A heading arrives through a slanted wipe: `--cut` runs from 0 to 1 (art-for-brands.css draws the clip from it). */
function cutHeadings(root: ParentNode) {
  root.querySelectorAll<HTMLElement>("[data-afb-cut]").forEach((heading) => {
    gsap.fromTo(
      heading,
      { "--cut": 0, x: -10 },
      {
        "--cut": 1,
        x: 0,
        duration: 0.4,
        ease: "power3.out",
        scrollTrigger: { trigger: heading, start: "top bottom+=80", once: true }
      }
    );
  });
}

/** The homepage's cut word, outside the opening (whose words close on load). */
function cutWords(root: ParentNode) {
  root.querySelectorAll<HTMLElement>(".auto-section .hm-cut").forEach((cut) => {
    gsap.fromTo(
      cut,
      { "--shift": 1 },
      {
        "--shift": 0,
        duration: 1.1,
        ease: "power3.out",
        scrollTrigger: { trigger: cut, start: "top 86%", once: true }
      }
    );
  });
}

/** Each step's rule and numeral of "how we work" fill as it crosses the screen. */
function steps(root: ParentNode, phone: boolean) {
  root.querySelectorAll<HTMLElement>("[data-afb-step]").forEach((step, index) => {
    // Side by side, they would fill at once: each starts a little later than the one before it.
    const lag = phone ? 0 : index * 7;
    gsap.fromTo(
      step,
      { "--p": 0 },
      {
        "--p": 100,
        ease: "none",
        scrollTrigger: { trigger: step, start: `top ${90 - lag}%`, end: `top ${52 - lag}%`, scrub: 0.6 }
      }
    );
  });
}
