"use strict";

/* ---------- The hash ---------- */

function setupHash() {
  // Browsers only offer this on https and localhost.
  if (!window.crypto?.subtle) return;
  const input = document.querySelector("#hash-text");
  const grid = document.querySelector("#bits");
  const note = document.querySelector("#hash-note");
  const cells = Array.from({ length: 256 }, (_, index) => {
    const cell = document.createElement("i");
    cell.style.setProperty("--at", index);
    return grid.appendChild(cell);
  });
  let previous = null;
  let latest = 0;

  async function update() {
    latest += 1;
    const ticket = latest;
    const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input.value)));
    if (ticket !== latest) return;
    const bits = cells.map((cell, index) => (bytes[index >> 3] >> (7 - (index % 8))) & 1);
    const flipped = previous ? bits.filter((bit, index) => bit !== previous[index]).length : 0;
    cells.forEach((cell, index) => cell.classList.toggle("on", Boolean(bits[index])));
    note.textContent = previous ? `${flipped} of the 256 squares changed.` : "";
    previous = bits;
  }

  input.addEventListener("input", update);
  document.querySelector("#hash").hidden = false;
  update();
}

setupHash();
