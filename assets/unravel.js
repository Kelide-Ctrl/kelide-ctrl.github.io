"use strict";

/*
 * Headings start as a tangle of letters and straighten out, left to right,
 * the first time they come into view. Other blocks unroll. The text itself is
 * always in the page, so nothing depends on this script.
 */
(async () => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("animate" in Element.prototype)) return;

  const texts = [...document.querySelectorAll("main h2:not(.hidden-label), .lede, .email")];
  const rolls = [...document.querySelectorAll("[data-unroll]")];
  const spread = (size) => (Math.random() - 0.5) * 2 * size;

  // Wait for the fonts, or letters would be measured in the fallback face.
  await Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, 1500))]);

  function unravel(element) {
    const original = [...element.childNodes];
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    // Note where every letter sits, so the loose ones land exactly on the real text.
    const base = element.getBoundingClientRect();
    const range = document.createRange();
    const letters = [];
    for (const node of nodes) {
      for (let index = 0; index < node.length; index += 1) {
        const letter = node.data[index];
        if (!letter.trim()) continue;
        range.setStart(node, index);
        range.setEnd(node, index + 1);
        const box = range.getBoundingClientRect();
        letters.push({ letter, x: box.left - base.left, y: box.top - base.top });
      }
    }

    const style = getComputedStyle(element);
    const size = parseFloat(style.fontSize);
    const tangle = document.createElement("span");
    tangle.className = "tangle";
    tangle.setAttribute("aria-hidden", "true");
    const step = Math.min(34, 900 / letters.length);
    const running = letters.map(({ letter, x, y }, index) => {
      const span = document.createElement("span");
      span.textContent = letter;
      span.style.left = `${x}px`;
      span.style.top = `${y}px`;
      tangle.append(span);
      // Pulled towards a loose knot a little further along the line.
      const pull = Math.min(size * 2.2, 130);
      const start = `translate(${pull * 0.5 + spread(pull)}px, ${spread(size * 0.75)}px) rotate(${spread(200)}deg) scale(${0.55 + Math.random() * 0.5}, ${1 + Math.random() * 0.7})`;
      const middle = `translate(${spread(size * 0.12)}px, ${spread(size * 0.16)}px) rotate(${spread(16)}deg)`;
      return span.animate(
        [{ transform: start, opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: middle, opacity: 1, offset: 0.68 }, { transform: "none", opacity: 1 }],
        { duration: 950, delay: index * step, easing: "cubic-bezier(0.3, 0.7, 0.2, 1)", fill: "both" },
      );
    });
    element.append(tangle);
    element.classList.replace("to-unravel", "unravelling");
    Promise.allSettled(running.map((animation) => animation.finished)).then(() => {
      tangle.remove();
      element.classList.remove("unravelling");
      element.replaceChildren(...original);
    });
  }

  const watcher = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      watcher.unobserve(target);
      if (target.classList.contains("to-unravel")) unravel(target);
      else target.classList.remove("rolled");
    }
  }, { rootMargin: "0px 0px -12% 0px" });

  for (const element of texts) element.classList.add("to-unravel");
  for (const element of rolls) element.classList.add("rolled");
  for (const element of [...texts, ...rolls]) watcher.observe(element);
})();
