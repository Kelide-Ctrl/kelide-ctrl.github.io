"use strict";

/* The letter. Sending posts it to a small function on Vercel, which alerts Emmanuel.
   The page folds into an envelope, and the rider only leaves once it has really been sent. */
(() => {
  const post = document.querySelector("#post");
  const form = document.querySelector("#message-form");
  const note = document.querySelector("#message-note");
  const button = form.querySelector("button");
  const rider = document.querySelector("#rider");
  const envelope = document.querySelector("#envelope");
  const [flap, flapOpen, seal] = [".flap", ".flap-open", ".seal"].map((name) => envelope.querySelector(name));
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const url = location.hostname === "kelide-ctrl.github.io" ? "https://emmanuel-odewale.vercel.app/api/message" : "/api/message";
  const failed = "It didn’t send. Your message is still here, so try again or email me.";
  const problems = {
    email: "That email address doesn’t look right. Fix it or leave it empty.",
    many: "That’s a lot of letters at once. Try again in ten minutes, or email me.",
    long: "That’s too long to send. Shorten it a little.",
  };
  const ease = "cubic-bezier(0.16, 1, 0.3, 1)";
  let busy = false;
  let moves = [];

  const pause = (time) => new Promise((done) => setTimeout(done, time));

  /* The timer covers tabs in the background, where animations can stall. */
  function move(element, frames, duration, easing = ease) {
    if (still.matches) return Promise.resolve();
    const animation = element.animate(frames, { duration, easing, fill: "both" });
    moves.push(animation);
    return Promise.race([animation.finished.catch(() => {}), pause(duration + 300)]);
  }

  function say(text, bad = false) {
    note.textContent = text;
    note.classList.toggle("bad", bad);
  }

  async function send(body) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        signal: AbortSignal.timeout(20000),
      });
      if (response.ok) return null;
      const { error } = await response.json().catch(() => ({}));
      return error ?? "failed";
    } catch {
      return "failed";
    }
  }

  /* Where the letter has to go to sit inside the envelope, near the button that was pressed. */
  function places() {
    const letter = form.getBoundingClientRect();
    const [wide, high] = [envelope.clientWidth, envelope.clientHeight];
    const x = (letter.width - wide) / 2;
    const y = letter.height - high - 24;
    const small = `translate(0, ${y + high / 2 - letter.height / 2}px) scale(${(wide * 0.86) / letter.width}, ${(high * 0.8) / letter.height})`;
    return { x, y, small, folded: `scale(1, 0.36)` };
  }

  async function fold() {
    if (still.matches) return;
    envelope.removeAttribute("hidden");
    const { x, y, small, folded } = places();
    envelope.style.transform = `translate(${x}px, ${y}px)`;
    move(envelope, { opacity: [0, 0, 1] }, 620);
    move(flap, { transform: ["scaleY(0)", "scaleY(0)"] }, 1);
    move(seal, { opacity: [0, 0] }, 1);
    await move(form, [
      { transform: "none", opacity: 1 },
      { transform: folded, opacity: 1, offset: 0.45 },
      { transform: small, opacity: 1, offset: 0.9 },
      { transform: small, opacity: 0 },
    ], 900, "ease-in-out");
    await move(flapOpen, { transform: ["scaleY(1)", "scaleY(0)"] }, 160, "ease-in");
    await move(flap, { transform: ["scaleY(0)", "scaleY(1)"] }, 200, "ease-out");
    await move(seal, [{ opacity: 0, transform: "scale(1.9)" }, { opacity: 1, transform: "scale(1)" }], 240);
  }

  async function unfold(fromEnvelope) {
    if (still.matches) return;
    const { small, folded } = places();
    if (fromEnvelope) {
      await move(seal, { opacity: [1, 0] }, 120);
      await move(flap, { transform: ["scaleY(1)", "scaleY(0)"] }, 140, "ease-in");
      await move(flapOpen, { transform: ["scaleY(0)", "scaleY(1)"] }, 140, "ease-out");
      move(envelope, { opacity: [1, 0] }, 300);
      await move(form, [{ transform: small, opacity: 0 }, { transform: small, opacity: 1, offset: 0.1 }, { transform: folded, opacity: 1, offset: 0.55 }, { transform: "none", opacity: 1 }], 700, "ease-in-out");
    } else {
      await move(form, [{ transform: "translateY(1.5rem)", opacity: 0 }, { transform: "none", opacity: 1 }], 600);
    }
  }

  async function handOver() {
    if (still.matches) return;
    const from = envelope.getBoundingClientRect();
    const to = rider.querySelector(".box").getBoundingClientRect();
    const x = parseFloat(envelope.style.transform.slice(10));
    const y = parseFloat(envelope.style.transform.split(",")[1]);
    const dx = to.left + to.width / 2 - from.left - from.width / 2;
    const dy = to.top + to.height / 2 - from.top - from.height / 2;
    const size = (to.width * 0.7) / from.width;
    rider.classList.add("open");
    await move(envelope, [
      { transform: `translate(${x}px, ${y}px)`, opacity: 1 },
      { transform: `translate(${x + dx * 0.75}px, ${y + Math.min(dy, 0) - 90}px) scale(${size * 1.5}) rotate(10deg)`, offset: 0.55 },
      { transform: `translate(${x + dx}px, ${y + dy - to.height}px) scale(${size}) rotate(0deg)`, opacity: 1, offset: 0.85 },
      { transform: `translate(${x + dx}px, ${y + dy}px) scale(${size})`, opacity: 0 },
    ], 1000, "ease-in-out");
    envelope.setAttribute("hidden", "");
    rider.classList.remove("open", "waiting");
    rider.classList.add("waving");
    await pause(800);
    rider.classList.remove("waving");
    await pause(250);
  }

  async function ride(way) {
    if (still.matches) return;
    const box = rider.getBoundingClientRect();
    const shift = new DOMMatrix(getComputedStyle(rider).transform).e;
    const away = way === "off" ? innerWidth - (box.left - shift) + box.width * 0.2 : -(box.right - shift) - box.width * 0.2;
    rider.classList.add("riding");
    if (way === "off") await move(rider, { transform: ["none", `translateX(${away}px)`] }, 1500, "cubic-bezier(0.6, 0, 0.85, 0.5)");
    else await move(rider, { transform: [`translateX(${away}px)`, "none"] }, 1700, "cubic-bezier(0.2, 0.6, 0.3, 1)");
    rider.classList.remove("riding");
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!form.elements.message.value.trim()) {
      say("Enter a message before sending.", true);
      form.elements.message.focus();
      return;
    }
    busy = true;
    form.setAttribute("aria-busy", "true");
    const body = JSON.stringify(Object.fromEntries(new FormData(form)));
    form.inert = true;
    post.classList.remove("writing");
    rider.classList.add("waiting");
    say("Sending…");
    const [error] = await Promise.all([send(body), fold()]);

    if (error) {
      rider.classList.remove("waiting");
      await unfold(true);
      say(problems[error] ?? failed, true);
    } else {
      form.reset();
      say("Message sent. Thank you for getting in touch.");
      await handOver();
      await ride("off");
      ride("in");
      await unfold(false);
    }

    envelope.setAttribute("hidden", "");
    const riding = rider.getAnimations().filter((animation) => animation.playState === "running");
    moves.forEach((animation) => riding.includes(animation) || animation.cancel());
    moves = riding;
    rider.classList.remove("waiting");
    form.inert = false;
    form.removeAttribute("aria-busy");
    busy = false;
    (error === "email" ? form.elements.email : button).focus({ preventScroll: true });
  });

  form.addEventListener("focusin", (event) => post.classList.toggle("writing", event.target !== button));
  form.addEventListener("focusout", () => post.classList.remove("writing"));

  /* A double click on Send should not select the text around the letter. */
  post.addEventListener("mousedown", (event) => busy && event.preventDefault());

  post.hidden = false;

  /* The rider pulls up the first time his road comes into view. */
  if (!still.matches && "IntersectionObserver" in window) {
    rider.style.visibility = "hidden";
    const road = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      road.disconnect();
      rider.style.visibility = "";
      ride("in");
    }, { threshold: 0.4 });
    road.observe(rider.parentElement);
  }
})();
