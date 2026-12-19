"use strict";

/*
 * Light movement for the projects, made with Anime.js. The page is complete
 * without it: nothing is hidden unless this script is there to show it again.
 */
(() => {
  if (!window.anime || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { animate, createTimeline, stagger, utils } = window.anime;

  /* Numbers run from zero to where they end. */
  function count(number) {
    const end = number.textContent;
    const value = { now: Number(number.dataset.from) };
    let shown = end;
    number.style.setProperty("--digits", `${number.offsetWidth}px`);
    animate(value, {
      now: Number(end),
      duration: 1600,
      delay: 250,
      ease: "inOutQuad",
      onUpdate: () => {
        // Typing in the fingerprint box takes the number over.
        if (number.textContent !== shown) return;
        shown = String(Math.round(value.now));
        number.textContent = shown;
      },
    });
  }

  /* Each project draws its line, then its text settles in, once. */
  for (const project of document.querySelectorAll(".project")) {
    const parts = project.querySelectorAll(".project-text > *");
    utils.set(project, { "--line": 0 });
    utils.set(parts, { opacity: 0, translateY: 22 });
    const watcher = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watcher.disconnect();
      const number = project.querySelector(".figure strong");
      if (number) count(number);
      createTimeline({ defaults: { ease: "outExpo" } })
        .add(project, { "--line": 1, duration: 1300 })
        .add(parts, {
          opacity: 1,
          translateY: 0,
          duration: 900,
          delay: stagger(80),
          // Give the buttons their own hover and press movement back.
          onComplete: () => parts.forEach((part) => part.removeAttribute("style")),
        }, 150);
    }, { rootMargin: "0px 0px -22% 0px" });
    watcher.observe(project);
  }

  /* Sheets straighten as they land, and what they cover falls back. */
  const sheets = [...document.querySelectorAll(".sheet")];
  const clamp = (value) => Math.min(1, Math.max(0, value));
  let queued = false;
  function settle() {
    queued = false;
    const height = window.innerHeight;
    const boxes = sheets.map((sheet) => sheet.getBoundingClientRect());
    sheets.forEach((sheet, index) => {
      const { top, bottom } = boxes[index];
      if (bottom < -height || top > height * 1.5) return;
      sheet.style.setProperty("--slant", clamp((top / height - 0.12) / 0.88).toFixed(4));
      if (!sheet.matches(".project")) return;
      const covered = clamp((bottom - boxes[index + 1].top) / height);
      const wrap = sheet.querySelector(".wrap");
      wrap.style.translate = covered ? `0 ${(-70 * covered).toFixed(1)}px` : "";
      wrap.style.opacity = covered ? (1 - 0.65 * covered).toFixed(3) : "";
      const shot = sheet.querySelector(".shot");
      if (shot) shot.style.translate = `0 ${(60 * clamp(top / height)).toFixed(1)}px`;
    });
  }
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(settle);
  };
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  settle();

  /* One changed letter spreads through the fingerprint as a wave. */
  const bits = document.querySelector("#bits");
  bits.addEventListener("flip", ({ detail: { from, flipped } }) => {
    const cells = [...bits.children];
    const columns = getComputedStyle(bits).gridTemplateColumns.split(" ").length;
    const wait = (index) => Math.hypot((index % columns) - (from % columns), Math.floor(index / columns) - Math.floor(from / columns)) * 16;
    for (const index of flipped) {
      cells[index].style.transitionDelay = `${wait(index) + 90}ms`;
      animate(cells[index], { scale: [1, 0.25, 1], duration: 420, delay: wait(index), ease: "outQuad", composition: "replace" });
    }
  });

  /* Tabbing to a link on a covered project brings that project back. */
  for (const [index, project] of [...document.querySelectorAll(".project")].entries()) {
    project.addEventListener("focusin", ({ target }) => {
      if (getComputedStyle(project).position !== "sticky" || !target.matches(":focus-visible")) return;
      const gap = sheets[index + 1].getBoundingClientRect().top - window.innerHeight;
      if (gap < -1) window.scrollBy({ top: gap, behavior: "instant" });
    });
  }
})();
