import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Homepage motion, on top of what the page already does (the mark's break and
 * reassembly, the fracture of the offer pictures, the drift of the cut letters).
 *
 *   - the offer rail marks the offer being read;
 *   - the cut word of a heading closes on its seam as it arrives;
 *   - "the art comes from the project" comes up word by word;
 *   - the line of "bring us in early" draws itself;
 *   - from 768 px the sections arrive gently, as they already do on a phone.
 *
 * The page is complete without this script. Under reduced motion only the rail's
 * "you are here" mark is set.
 */
export function initHomeMotion(root: ParentNode = document) {
  offerRail(root);

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  cuts(root);
  wordFill(root);
  drawLine(root);
  if (window.matchMedia("(min-width: 768px)").matches) rises(root);

  document.fonts?.ready.then(() => ScrollTrigger.refresh()).catch(() => {});
}

/** The offer being read is the last one whose top has passed the middle of the screen. */
function offerRail(root: ParentNode) {
  const links = Array.from(root.querySelectorAll<HTMLAnchorElement>("[data-rail-link]"));
  const chapters = links.map((link) => root.querySelector<HTMLElement>(link.hash));
  if (!links.length) return;

  let queued = false;
  const mark = () => {
    queued = false;
    const middle = window.innerHeight * 0.5;
    let current = -1;
    chapters.forEach((chapter, index) => {
      if (chapter && chapter.getBoundingClientRect().top < middle) current = index;
    });
    links.forEach((link, index) => {
      if (index === current) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  };
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(mark);
  };

  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue, { passive: true });
  mark();
}

function cuts(root: ParentNode) {
  root.querySelectorAll<HTMLElement>(".hm-cut").forEach((cut) => {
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

/** Words start dim but legible (large text still clears 3:1 on the ink ground). */
function wordFill(root: ParentNode) {
  root.querySelectorAll<HTMLElement>("[data-fill]").forEach((heading) => {
    gsap.fromTo(
      heading.querySelectorAll(".hm-w"),
      { opacity: 0.42 },
      {
        opacity: 1,
        stagger: 0.18,
        ease: "none",
        scrollTrigger: { trigger: heading, start: "top 84%", end: "top 46%", scrub: 0.4 }
      }
    );
  });
}

function drawLine(root: ParentNode) {
  root.querySelectorAll<HTMLElement>("[data-line]").forEach((line) => {
    const fill = line.querySelector("[data-line-fill]");
    if (!fill) return;
    gsap.fromTo(
      fill,
      { scaleX: 0 },
      { scaleX: 1, ease: "none", scrollTrigger: { trigger: line, start: "top 92%", end: "top 55%", scrub: 0.5 } }
    );
  });
}

function rises(root: ParentNode) {
  root.querySelectorAll<HTMLElement>("[data-reveal]").forEach((item) => {
    gsap.from(item, {
      y: 18,
      opacity: 0,
      duration: 0.7,
      ease: "power2.out",
      scrollTrigger: { trigger: item, start: "top 90%", once: true }
    });
  });
}
