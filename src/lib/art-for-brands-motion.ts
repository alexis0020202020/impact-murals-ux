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
 *   - the opening: the film settles from a slight enlargement and the type rises a
 *     little as the opening scrolls away; the cut letters behind the type follow
 *     the pointer a few pixels, each at its own depth (fine pointers only).
 *   - "what we do": the two pictures drift against each other by a few pixels
 *     (screens only).
 *   - "how we work": each numeral fills with a slanted wipe as its step crosses
 *     the screen, led by a signal slash, and empties if the visitor scrolls back.
 *
 * Everything is transform, opacity or a clip, so nothing reflows. The page is
 * complete without this script: a heading, a numeral and the opening are fully
 * visible by default, and under reduced motion it exits before touching anything.
 * No pinned element, no snapping, no scroll hijacking.
 */
export function initAfbMotion(root: ParentNode = document) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const phone = !window.matchMedia("(min-width: 768px)").matches;
  const screen = window.matchMedia("(min-width: 1024px)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  reveals(root);
  cutHeadings(root);
  steps(root, phone);
  if (!phone) opening(root, fine);
  if (screen) launchPair(root);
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

/** The numerals of "how we work" fill as their step crosses the screen. */
function steps(root: ParentNode, phone: boolean) {
  root.querySelectorAll<HTMLElement>("[data-afb-step]").forEach((step, index) => {
    const numeral = step.querySelector<HTMLElement>("[data-afb-numeral]");
    if (!numeral) return;
    // Side by side, the three would fill at once: each starts a little later than the one before it.
    const lag = phone ? 0 : index * 7;
    gsap.fromTo(
      numeral,
      { "--p": 0 },
      {
        "--p": 100,
        ease: "none",
        scrollTrigger: { trigger: step, start: `top ${90 - lag}%`, end: `top ${52 - lag}%`, scrub: 0.6 }
      }
    );
  });
}

/** Opening: the film settles slowly as the opening leaves, the type rises, the letters follow the pointer. */
function opening(root: ParentNode, fine: boolean) {
  const hero = root.querySelector<HTMLElement>(".afb-hero");
  if (!hero) return;

  const media = hero.querySelectorAll<HTMLElement>(".afb-hero-film img, .afb-hero-film video");
  if (media.length) {
    gsap.fromTo(
      media,
      { scale: 1 },
      {
        scale: 1.1,
        transformOrigin: "60% 40%",
        ease: "none",
        scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true }
      }
    );
  }

  const copy = hero.querySelector<HTMLElement>(".auto-hero-copy");
  if (copy) {
    gsap.to(copy, {
      yPercent: -9,
      ease: "none",
      scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true }
    });
  }

  if (!fine) return;
  const layers = Array.from(hero.querySelectorAll<HTMLElement>("[data-depth]"));
  if (!layers.length) return;
  const moves = layers.map((layer) => ({
    depth: Number(layer.dataset.depth ?? 1),
    x: gsap.quickTo(layer, "x", { duration: 1.1, ease: "power3.out" }),
    y: gsap.quickTo(layer, "y", { duration: 1.1, ease: "power3.out" })
  }));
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

/** The two pictures of "what we do" drift against each other, by a few pixels. */
function launchPair(root: ParentNode) {
  const drifts: Array<[string, number, number]> = [
    ["[data-afb-drift='a']", 10, -10],
    ["[data-afb-drift='b']", 18, -18]
  ];
  for (const [selector, from, to] of drifts) {
    const element = root.querySelector<HTMLElement>(selector);
    if (!element) continue;
    gsap.fromTo(
      element,
      { y: from },
      {
        y: to,
        ease: "none",
        scrollTrigger: { trigger: element.closest("section") ?? element, start: "top bottom", end: "bottom top", scrub: 0.8 }
      }
    );
  }
}
