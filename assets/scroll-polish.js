"use strict";

// Lenis is vendored locally (MIT), and only enhances desktop wheel scrolling.
// Touch, reduced motion and keyboard navigation remain native.
(() => {
  if (typeof window.Lenis !== "function") return;
  const eligible = matchMedia("(hover: hover) and (pointer: fine) and (min-width: 961px) and (prefers-reduced-motion: no-preference)");
  let lenis;
  function sync() {
    if (eligible.matches && !lenis) {
      lenis = new window.Lenis({
        autoRaf: true,
        lerp: 0.15,
        smoothWheel: true,
        syncTouch: false,
        smoothKeyboard: false,
        anchors: false,
        stopInertiaOnNavigate: true,
        respectReducedMotion: true,
      });
    } else if (!eligible.matches && lenis) {
      lenis.destroy();
      lenis = undefined;
    }
  }
  // Avoid double smoothing when Lenis writes a scroll position. Native anchors
  // remain browser-controlled, including hash updates and keyboard focus.
  const style = document.createElement("style");
  style.textContent = "html.lenis.lenis-smooth { scroll-behavior: auto !important; }";
  document.head.append(style);
  eligible.addEventListener("change", sync);
  sync();
})();
