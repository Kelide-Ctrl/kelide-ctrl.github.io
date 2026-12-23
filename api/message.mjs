/* Receives a message from the contact form and sends it to Emmanuel on Telegram and by email.
   Runs on Vercel. The keys live in the project's environment variables, never in this file:
   TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, RESEND_API_KEY */

const INBOX = "odewaleemma001@gmail.com";
const SITES = ["https://emmanuel-odewale.vercel.app", "https://kelide-ctrl.github.io"];
const LIMITS = { message: 2000, name: 80, email: 200 };
const PER_VISITOR = 5;
const WINDOW = 10 * 60 * 1000;
const seen = new Map();

function tooMany(visitor) {
  const now = Date.now();
  for (const [key, times] of seen) if (now - times.at(-1) > WINDOW) seen.delete(key);
  const times = (seen.get(visitor) ?? []).filter((time) => now - time < WINDOW);
  if (times.length >= PER_VISITOR) return true;
  seen.set(visitor, [...times, now]);
  return false;
}

async function post(url, body, headers = {}) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`status ${response.status}`);
}

function deliver({ message, name, email }) {
  const { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, RESEND_API_KEY } = process.env;
  const text = `${message}\n\nFrom: ${name || "no name given"}\nEmail: ${email || "none given"}`;
  const sends = {};
  if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
    sends.telegram = post(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      chat_id: TELEGRAM_CHAT_ID,
      text: `New message from your website\n\n${text}`,
      link_preview_options: { is_disabled: true },
    });
  }
  if (RESEND_API_KEY) {
    sends.email = post("https://api.resend.com/emails", {
      from: "Portfolio <onboarding@resend.dev>",
      to: [INBOX],
      subject: name ? `Website message from ${name}` : "New message from your website",
      text,
      ...(email && { reply_to: email }),
    }, { Authorization: `Bearer ${RESEND_API_KEY}` });
  }
  return sends;
}

async function handle(request) {
  const origin = request.headers.get("origin");
  const local = !process.env.VERCEL && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin ?? "");
  const allowed = SITES.includes(origin) || local;
  const headers = { Vary: "Origin", "Cache-Control": "no-store" };
  if (allowed) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "POST";
    headers["Access-Control-Allow-Headers"] = "Content-Type";
  }
  const reply = (status, error) => Response.json(error ? { error } : { ok: true }, { status, headers });

  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return reply(405, "method");
  if (!allowed) return reply(403, "origin");

  let body;
  try {
    const raw = await request.text();
    if (raw.length > 20000) return reply(413, "long");
    body = JSON.parse(raw);
  } catch {
    return reply(400, "format");
  }
  if (!body || typeof body !== "object") return reply(400, "format");

  // Only a bot fills in the hidden field. Say yes and send nothing.
  if (body.website) return reply(200);

  const clean = (key) => (typeof body[key] === "string" ? body[key].trim() : "");
  const note = { message: clean("message"), name: clean("name").replace(/\s+/g, " "), email: clean("email") };
  if (!note.message) return reply(400, "empty");
  if (Object.keys(LIMITS).some((key) => note[key].length > LIMITS[key])) return reply(400, "long");
  if (note.email && !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(note.email)) return reply(400, "email");
  if (tooMany(request.headers.get("x-real-ip") ?? "unknown")) return reply(429, "many");

  const sends = deliver(note);
  const names = Object.keys(sends);
  const results = await Promise.allSettled(Object.values(sends));
  // Log which one failed, never the message or the keys.
  results.forEach((result, i) => {
    if (result.status === "rejected") console.error(`${names[i]} failed: ${/^status \d+$/.test(result.reason?.message) ? result.reason.message : "no answer"}`);
  });
  if (!names.length) console.error("No keys are set, so the message could not be sent.");
  return results.some((result) => result.status === "fulfilled") ? reply(200) : reply(502, "undelivered");
}

export default { fetch: handle };
