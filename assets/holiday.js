(() => {
    const start = Date.parse("2026-12-25T00:00:00Z");
    const end = Date.parse("2027-01-06T00:00:00Z");
    const header = document.querySelector(".site-header");
    try { if (sessionStorage.getItem("holiday-2026") === "dismissed") return; } catch {}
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
  note.querySelector(".holiday-note__star").innerHTML = '<svg viewBox="0 0 40 40" width="34" height="34"><path fill="#f9d86d" d="M20 1l1.3 3 3.2.3-2.5 2 .8 3-2.8-1.6-2.8 1.6.8-3-2.5-2 3.2-.3z"/><path fill="#235842" d="M20 8 12 19h3L9 27h4L7 34h26l-6-7h4l-6-8h3z"/><path fill="#8b5636" d="M18 34h4v4h-4z"/><circle cx="17" cy="22" r="1.3" fill="#f9d86d"/><circle cx="23" cy="28" r="1.3" fill="#f9d86d"/></svg>';
  style.textContent += '.holiday-snow{position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:9999}.holiday-snow span{position:absolute;top:-2rem;color:#fff;opacity:.8;text-shadow:0 1px 3px #39414a;animation:holiday-fall var(--duration) linear infinite;animation-delay:var(--delay);will-change:transform}@keyframes holiday-fall{from{transform:translate3d(0,-4vh,0) rotate(0deg)}to{transform:translate3d(var(--drift),110vh,0) rotate(180deg)}}@media (prefers-reduced-motion:reduce){.holiday-snow{display:none}}';
  const snow = document.createElement("div");
  snow.className = "holiday-snow";
  snow.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 24; i++) { const flake = document.createElement("span"); flake.textContent = i % 3 === 0 ? "✻" : "❄"; flake.style.left = ((i * 37) % 100) + "%"; flake.style.fontSize = (12 + (i % 4) * 3) + "px"; flake.style.setProperty("--duration", (9 + (i % 5) * 2) + "s"); flake.style.setProperty("--delay", -(i % 12) + "s"); flake.style.setProperty("--drift", (i % 2 === 0 ? 35 : -35) + "px"); snow.appendChild(flake); }
  document.body.appendChild(snow);
  window.setTimeout(() => snow.remove(), end - Date.now());
  
    note.querySelector("button").addEventListener("click", () => { note.remove(); snow.remove(); try { sessionStorage.setItem("holiday-2026", "dismissed"); } catch {} });
    window.setTimeout(() => note.remove(), end - Date.now());
})();