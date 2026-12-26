import { createHash } from "node:crypto";
import { readVisitors, incrementVisitors } from "./emulator-store.js";
import { durableConfigured, onServerlessPlatform, pipeline, redis } from "./durable-store.js";

const VISITORS_KEY = "vk:portfolio:visitors";
const COOKIE = "vk_visit";
const RATE_LIMIT = 10;
const RATE_WINDOW_SECONDS = 60;

const localAttempts = new Map();

function send(res, status, data, headers = {}) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers });
  res.end(JSON.stringify(data));
}

function hasVisitCookie(header) {
  return new RegExp(`(?:^|;\\s*)${COOKIE}=1(?:;|$)`).test(header || "");
}

function cookieHeader(req) {
  const proto = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim();
  const secure = proto === "https" || req.socket?.encrypted === true ? "; Secure" : "";
  return `${COOKIE}=1; Path=/; HttpOnly; SameSite=Lax${secure}`;
}

function clientIp(req) {
  if (!onServerlessPlatform()) return req.socket?.remoteAddress || "local";
  const forwarded = req.headers["x-vercel-forwarded-for"] || req.headers["x-forwarded-for"] || req.headers["x-real-ip"] || "";
  return String(forwarded).split(",")[0].trim() || "unknown";
}

function ipKey(ip) {
  return createHash("sha256").update(ip).digest("hex").slice(0, 24);
}

async function readCount() {
  if (durableConfigured()) {
    const value = Number(await redis("GET", VISITORS_KEY));
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  }
  if (onServerlessPlatform()) {
    throw Object.assign(new Error("Visitor counter storage is not configured."), { status: 503 });
  }
  return readVisitors();
}

function localAllowed(ip) {
  const now = Date.now();
  const bucket = Math.floor(now / (RATE_WINDOW_SECONDS * 1000));
  const entry = localAttempts.get(ip);
  const current = entry?.bucket === bucket ? entry.count : 0;
  if (current >= RATE_LIMIT) return false;
  if (localAttempts.size > 500) localAttempts.clear();
  localAttempts.set(ip, { bucket, count: current + 1 });
  return true;
}

async function bump(req) {
  const ip = clientIp(req);
  if (durableConfigured()) {
    const bucket = Math.floor(Date.now() / (RATE_WINDOW_SECONDS * 1000));
    const rateKey = `vk:portfolio:visitors:rate:${bucket}:${ipKey(ip)}`;
    const [attempts] = await pipeline([
      ["INCR", rateKey],
      ["EXPIRE", rateKey, RATE_WINDOW_SECONDS * 2],
    ]);
    if (Number(attempts) > RATE_LIMIT) return { count: await readCount(), limited: true };
    return { count: Math.floor(Number(await redis("INCR", VISITORS_KEY))), limited: false };
  }
  if (onServerlessPlatform()) {
    throw Object.assign(new Error("Visitor counter storage is not configured."), { status: 503 });
  }
  if (!localAllowed(ip)) return { count: await readVisitors(), limited: true };
  return { count: await incrementVisitors(), limited: false };
}

/**
 * Counts at most one visit per browser session (via the `vk_visit` cookie).
 * Increment abuse is bounded per IP, and production state requires Redis/KV.
 */
export default async function visitors(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return send(res, 405, { error: "Method not allowed." });
  }
  try {
    if (hasVisitCookie(req.headers.cookie)) return send(res, 200, { count: await readCount() });
    const result = await bump(req);
    return send(res, 200, { count: result.count }, result.limited ? {} : { "Set-Cookie": cookieHeader(req) });
  } catch (error) {
    return send(res, error.status || 503, {
      error: error.status ? error.message : "Visitor counter is temporarily unavailable.",
    });
  }
}
