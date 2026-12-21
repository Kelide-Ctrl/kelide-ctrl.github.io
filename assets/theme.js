"use strict";

/* White or dark. The page starts white; a small script in the head restores the visitor's last choice. */
(() => {
  const root = document.documentElement;
  const button = document.querySelector("#theme");
  let settled = 0;

  function show() {
    const dark = root.dataset.theme === "dark";
    button.setAttribute("aria-label", dark ? "Switch to the white page" : "Switch to the dark page");
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--ground-target").trim();
  }

  button.addEventListener("click", () => {
    root.classList.add("theming");
    if (root.dataset.theme === "dark") delete root.dataset.theme;
    else root.dataset.theme = "dark";
    try {
      localStorage.setItem("theme", root.dataset.theme ?? "white");
    } catch { /* private windows may not store it */ }
    show();
    window.dispatchEvent(new Event("themechange"));
    clearTimeout(settled);
    settled = setTimeout(() => root.classList.remove("theming"), 600);
  });

  button.hidden = false;
  show();
})();
