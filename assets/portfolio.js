"use strict";

/* ---------- The hash ---------- */

function setupHash() {
  // Browsers only offer this on https and localhost.
  if (!window.crypto?.subtle) return;
  const input = document.querySelector("#hash-text");
  const grid = document.querySelector("#bits");
  const note = document.querySelector("#hash-note");
  const figure = document.querySelector("#hash-figure");
  const cells = Array.from({ length: 256 }, () => {
    return grid.appendChild(document.createElement("i"));
  });
  let previous = null;
  let latest = 0;

  async function update() {
    latest += 1;
    const ticket = latest;
    const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input.value)));
    if (ticket !== latest) return;
    const bits = cells.map((cell, index) => (bytes[index >> 3] >> (7 - (index % 8))) & 1);
    const flipped = previous ? [...bits.keys()].filter((index) => bits[index] !== previous[index]) : [];
    if (flipped.length) {
      // The wave starts under the letter that was edited.
      const caret = Math.min(1, (input.selectionStart ?? 0) / Math.max(26, input.value.length));
      grid.dispatchEvent(new CustomEvent("flip", { detail: { from: Math.round(caret * 31), flipped } }));
    }
    cells.forEach((cell, index) => cell.classList.toggle("on", Boolean(bits[index])));
    note.textContent = previous ? `${flipped.length} of the 256 squares changed.` : "";
    if (flipped.length) {
      figure.querySelector("strong").textContent = flipped.length;
      figure.querySelector("span").textContent = "of the 256 squares just changed";
    }
    previous = bits;
  }

  input.addEventListener("input", update);
  document.querySelector("#hash").hidden = false;
  update();
}

setupHash();
