(() => {
    const start = Date.parse("2026-12-25T00:00:00Z");
    const end = Date.parse("2027-01-02T00:00:00Z");
    const header = document.querySelector(".site-header");
    if (!header || Date.now() < start || Date.now() >= end) return;
    const style = document.createElement("style");
    style.textContent =
        ".holiday-note { box-sizing: border-box; width: min(1120px, calc(100% - 40px)); margin: 6px auto 18px; display: flex; align-items: center; gap: 14px; padding: 12px 16px; border: 1px solid #d4c2a3; border-radius: 10px; background: #f8f0df; color: #203c30; box-shadow: 0 4px 0 #d6c6af; }" +
        ".holiday-note__star { flex: none; display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; background: #b64b2f; color: #fff7de; font-size: 24px; }" +
        ".holiday-note__copy { flex: 1; min-width: 0; }" +
        ".holiday-note__eyebrow { display: block; color: #70492b; font: 700 10px/1.2 system-ui, sans-serif; letter-spacing: .12em; text-transform: uppercase; }" +
        ".holiday-note__greeting { display: block; margin-top: 3px; font: 700 clamp(16px, 2.4vw, 22px)/1.15 Georgia, serif; }" +
        ".holiday-note__close { flex: none; width: 36px; height: 36px; border: 1px solid #b7a88b; border-radius: 50%; background: transparent; color: #203c30; font: 24px/1 system-ui, sans-serif; cursor: pointer; }" +
        ".holiday-note__close:focus-visible { outline: 3px solid #b64b2f; outline-offset: 2px; }";
    document.head.appendChild(style);
    const note = document.createElement("aside");
    note.className = "holiday-note";
    note.setAttribute("aria-label", "Season's greetings");
    note.innerHTML =
        '<span class="holiday-note__star" aria-hidden="true">✦</span>' +
        '<span class="holiday-note__copy"><span class="holiday-note__eyebrow">Season’s greetings · 2026 → 2027</span>' +
        '<strong class="holiday-note__greeting">Merry Christmas &amp; Happy New Year</strong></span>' +
        '<button class="holiday-note__close" type="button" aria-label="Dismiss holiday greeting">×</button>';
    header.insertAdjacentElement("afterend", note);
    const positionNote = () => { note.style.marginTop = (header.offsetHeight + 12) + "px"; };
    positionNote();
    window.addEventListener("resize", positionNote);
    
    note.querySelector("button").addEventListener("click", () => note.remove());
    window.setTimeout(() => note.remove(), end - Date.now());
})();