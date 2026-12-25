/*
  Starts the opening film as soon as it is in the page, without waiting for the
  animation scripts. Same rules as src/lib/money-page-hero-video.ts, which takes
  over afterwards (pause button, off screen, hidden tab): the picture stays still
  for reduced motion, data saver, or a 3G connection or slower.
*/
(function () {
  var frame = document.currentScript && document.currentScript.closest(".auto-frame");
  var video = frame && frame.querySelector("video[data-hero-video]");
  if (!video) return;
  var connection = navigator.connection || {};
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (connection.saveData || /^(slow-2g|2g|3g)$/.test(connection.effectiveType || "")) return;
  var source = (matchMedia("(max-width: 767px)").matches && video.dataset.srcNarrow) || video.dataset.src;
  if (!source) return;
  video.addEventListener("playing", function () {
    frame.dataset.videoState = "playing";
    video.classList.add("is-live");
  }, { once: true });
  /* A film that fails this early must leave the picture showing. */
  video.addEventListener("error", function () {
    frame.dataset.videoState = "idle";
    video.classList.remove("is-live");
  }, { once: true });
  video.muted = true;
  video.preload = "auto";
  video.src = source;
  var started = video.play();
  if (started) started.catch(function () {});
})();
