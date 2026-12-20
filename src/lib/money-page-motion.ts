import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Motion of the money pages (the studio's SEO master pages), on top of the site's
 * letter fragments (`FragmentMotion.astro`: the drift of the cut letters as a section
 * scrolls by). What moves answers to the identity of the mark:
 *
 *   - `[data-auto-reveal]`: a block rises a few pixels as it comes in (no fade),
 *     and an offer's signal tick is drawn with it.
 *   - `[data-auto-scale]`: a picture settles from a slight enlargement, once.
 *   - `[data-mp-cut]`: a heading is revealed by the slanted wipe, once, as it
 *     enters (the headline of the opening plays it on load, by CSS); the one word
 *     of it that is cut like the mark (`.mp-cut-word`) closes on its seam.
 *   - the opening: the film settles from its size to a slight enlargement and the
 *     cut letters follow the pointer a few pixels, each at its own depth.
 *   - a sequence of steps: each step's rule and numeral fill as it crosses the
 *     screen, led by a signal slash, and empty if the visitor scrolls back.
 *
 * Everything is transform, opacity or a clip, so nothing reflows. The page is
 * complete without this script: a heading, a numeral and the opening are fully
 * visible by default, and under reduced motion it exits before touching anything.
 * No pinned element, no snapping, no scroll hijacking.
 */
export function initMoneyPageMotion(root: ParentNode = document) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const phone = !window.matchMedia("(min-width: 768px)").matches;

  reveals(root);
  cutHeadings(root);
  cutWords(root);
  steps(root, phone);
  if (!phone) opening(root);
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

  root.querySelectorAll<HTMLElement>(".mp-offer").forEach((offer) => {
    gsap.fromTo(
      offer,
      { "--tick": 0 },
      { "--tick": 1, duration: 0.7, delay: 0.1, ease: "power3.out", scrollTrigger: { trigger: offer, start: "top 90%", once: true } }
    );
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

/** A heading arrives through a slanted wipe: `--cut` runs from 0 to 1 (money-page.css draws the clip from it). */
function cutHeadings(root: ParentNode) {
  root.querySelectorAll<HTMLElement>("[data-mp-cut]").forEach((heading) => {
    gsap.fromTo(
      heading,
      { "--cut": 0, x: -10 },
      {
        "--cut": 1,
        x: 0,
        duration: 0.9,
        ease: "power3.out",
        scrollTrigger: { trigger: heading, start: "top 92%", once: true }
      }
    );
  });
}

/**
 * The cut word of a heading closes on its seam as it arrives, once (the homepage's
 * gesture). The words of the opening headline are left as they are: their line has
 * its own entrance on load.
 */
function cutWords(root: ParentNode) {
  root.querySelectorAll<HTMLElement>(".mp-cut-word").forEach((word) => {
    if (word.closest("[data-mp-cut-in]")) return;
    gsap.fromTo(
      word,
      { "--shift": 1 },
      {
        "--shift": 0,
        duration: 1.1,
        ease: "power3.out",
        scrollTrigger: { trigger: word, start: "top 88%", once: true }
      }
    );
  });
}

/** Opening: the film settles slowly as the opening leaves, and the letters follow a fine pointer. */
function opening(root: ParentNode) {
  const hero = root.querySelector<HTMLElement>(".mp-hero");
  if (!hero) return;

  const media = hero.querySelectorAll<HTMLElement>(".mp-hero-film img, .mp-hero-film video");
  if (media.length) {
    gsap.fromTo(
      media,
      { scale: 1 },
      {
        scale: 1.08,
        transformOrigin: "60% 40%",
        ease: "none",
        scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true }
      }
    );
  }

  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const moves = Array.from(hero.querySelectorAll<HTMLElement>("[data-depth]")).map((layer) => ({
    depth: Number(layer.dataset.depth ?? 1),
    x: gsap.quickTo(layer, "x", { duration: 1.1, ease: "power3.out" }),
    y: gsap.quickTo(layer, "y", { duration: 1.1, ease: "power3.out" })
  }));
  if (!moves.length) return;
  const amplitude = 22;

  hero.addEventListener(
    "pointermove",
    (event) => {
      const box = hero.getBoundingClientRect();
      const nx = (event.clientX - box.left) / box.width - 0.5;
      const ny = (event.clientY - box.top) / box.height - 0.5;
      for (const move of moves) {
        move.x(-nx * amplitude * move.depth);
        move.y(-ny * amplitude * move.depth);
      }
    },
    { passive: true }
  );
  hero.addEventListener("pointerleave", () => {
    for (const move of moves) {
      move.x(0);
      move.y(0);
    }
  });
}

/** Each step's rule and numeral of "how we work" fill as it crosses the screen. */
function steps(root: ParentNode, phone: boolean) {
  root.querySelectorAll<HTMLElement>("[data-mp-step]").forEach((step, index) => {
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
