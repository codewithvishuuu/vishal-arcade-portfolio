import { randomUUID } from "node:crypto";

/**
 * Development-only mock inbox for the contact form.
 * Nothing is emailed: messages stay in this process's memory while the DEV
 * server runs. The production preview never mounts this handler, so the UI
 * reports that delivery is unavailable instead of faking a send.
 */
const MAX_NAME = 80;
const MAX_EMAIL = 254;
const MAX_MESSAGE = 2000;
const RATE_LIMIT = 40;
const RATE_WINDOW_MS = 60_000;
const DUPLICATE_WINDOW_MS = 15_000;
const LATENCY_MS = 450;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const messages = [];
const byRequestId = new Map();
const recentAttempts = new Map();

function send(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(data));
}

function readBody(req, limit = 12 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let tooLarge = false;
    const chunks = [];
    req.on("data", chunk => {
      size += chunk.length;
      if (size > limit) {
        tooLarge = true;
        chunks.length = 0;
        return;
      }
      if (!tooLarge) chunks.push(chunk);
    });
    req.on("end", () => {
      if (tooLarge) reject(Object.assign(new Error("The message is too large."), { status: 413 }));
      else resolve(Buffer.concat(chunks).toString("utf8"));
    });
    req.on("error", reject);
  });
}

const hasControl = value => /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value);

function validate(data) {
  const fields = {};
  const name = typeof data.name === "string" ? data.name.trim() : "";
  const email = typeof data.email === "string" ? data.email.trim() : "";
  const message = typeof data.message === "string" ? data.message.trim() : "";
  if (!name) fields.name = "Enter your name.";
  else if (name.length > MAX_NAME) fields.name = `Keep your name under ${MAX_NAME} characters.`;
  else if (hasControl(name)) fields.name = "Your name contains unsupported characters.";
  if (!email) fields.email = "Enter your email address.";
  else if (email.length > MAX_EMAIL) fields.email = `Keep your email under ${MAX_EMAIL} characters.`;
  else if (!EMAIL_PATTERN.test(email) || hasControl(email)) fields.email = "Enter a valid email address, like you@example.com.";
  if (!message) fields.message = "Write a message first.";
  else if (message.length > MAX_MESSAGE) fields.message = `Keep your message under ${MAX_MESSAGE.toLocaleString("en-US")} characters.`;
  else if (hasControl(message.replace(/\n/g, " ").replace(/\t/g, " "))) fields.message = "Your message contains unsupported characters.";
  return { fields, clean: { name, email, message } };
}

function reserveAttempt(key) {
  const now = Date.now();
  if (!recentAttempts.has(key) && recentAttempts.size >= 500) {
    for (const [other, times] of recentAttempts) {
      if (!times.length || now - times[times.length - 1] > RATE_WINDOW_MS) recentAttempts.delete(other);
    }
    if (recentAttempts.size >= 500) recentAttempts.delete(recentAttempts.keys().next().value);
  }
  const attempts = (recentAttempts.get(key) || []).filter(time => now - time <= RATE_WINDOW_MS);
  if (attempts.length >= RATE_LIMIT) {
    recentAttempts.set(key, attempts);
    return false;
  }
  attempts.push(now);
  recentAttempts.set(key, attempts);
  return true;
}

function deliveryDisabled() {
  return Boolean(process.env.VERCEL || process.env.VERCEL_ENV) || process.env.NODE_ENV === "production";
}

export default async function contact(req, res) {
  // No email provider is wired yet; the in-memory mock must never answer outside local dev.
  if (deliveryDisabled()) {
    return send(res, 503, {
      error: "Contact delivery isn’t configured in this build, so nothing was sent. Use a public channel below instead.",
      code: "contact_unavailable",
      delivered: false,
    });
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return send(res, 405, { error: "Use POST to send a message." });
  }
  let data;
  try {
    data = JSON.parse((await readBody(req)) || "{}");
  } catch (error) {
    return send(res, error.status || 400, { error: error.status ? error.message : "Invalid request body." });
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return send(res, 400, { error: "Invalid request body." });

  const { fields, clean } = validate(data);
  if (Object.keys(fields).length) {
    return send(res, 400, { error: "Please fix the highlighted fields.", fields });
  }

  const requestId = typeof data.requestId === "string" ? data.requestId.trim().slice(0, 80) : "";
  if (requestId && byRequestId.has(requestId)) {
    return send(res, 200, { ok: true, duplicate: true, id: byRequestId.get(requestId), mode: "dev-mock", delivered: false });
  }
  if (!reserveAttempt(req.socket.remoteAddress || "local")) {
    return send(res, 429, { error: "Too many messages in a row. Wait a minute and try again." });
  }

  await new Promise(resolve => setTimeout(resolve, LATENCY_MS));

  const recent = messages.find(entry => entry.email === clean.email && entry.message === clean.message && Date.now() - entry.createdAt < DUPLICATE_WINDOW_MS);
  if (recent) {
    if (requestId) byRequestId.set(requestId, recent.id);
    return send(res, 200, { ok: true, duplicate: true, id: recent.id, mode: "dev-mock", delivered: false });
  }

  const entry = { id: randomUUID(), ...clean, createdAt: Date.now() };
  messages.push(entry);
  if (messages.length > 200) messages.shift();
  if (requestId) {
    byRequestId.set(requestId, entry.id);
    if (byRequestId.size > 500) byRequestId.delete(byRequestId.keys().next().value);
  }
  return send(res, 200, { ok: true, duplicate: false, id: entry.id, mode: "dev-mock", delivered: false, stored: messages.length });
}
