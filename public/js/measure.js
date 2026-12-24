/* Counts contact intentions. Loaded only when a measurement id is configured
   (src/lib/measurement.ts). Sends event names only, never anything typed. */
(() => {
  const send = (name) => window.umami && window.umami.track(name);
  document.addEventListener(
    "click",
    (event) => {
      const link = event.target instanceof Element && event.target.closest("a[href], [data-track]");
      if (!link) return;
      const href = link.getAttribute("href") || "";
      if (href.startsWith("https://wa.me/")) send("contact_whatsapp");
      else if (href.startsWith("mailto:")) send("contact_email");
      else if (href.startsWith("tel:")) send("contact_phone");
      else if (href.startsWith("/discuss-a-project")) send("open_enquiry_form");
      else if (link.dataset.track) send(link.dataset.track);
    },
    { capture: true, passive: true }
  );
  document.addEventListener("impact:enquiry-sent", () => send("enquiry_sent"));
})();
