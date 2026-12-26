import { readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { durableConfigured, onServerlessPlatform, redis } from "./durable-store.js";

const CACHE_MS = 10000;
const ERROR_BACKOFF_MS = 15000;
const ARTWORK_MS = 300000;
const MUSIC_KEY = "vk:portfolio:music:last-track";
const DEFAULT_PLAYBACK_URL = "https://nowplaying-api.tinyrobot.co/playbackstate";
// Local preview only; production uses the durable Redis/KV store.
const stateFile = process.env.MUSIC_STATE_FILE || join(tmpdir(), "vishal-portfolio-last-track.json");

let cached, pending, retryUntil = 0, lastTrack, artwork;
let restored;
let persisting = Promise.resolve();

function validSavedTrack(saved) {
  if (!saved || typeof saved !== "object") return false;
  if (typeof saved.title !== "string" || !saved.title || typeof saved.artist !== "string" || !saved.artist) return false;
  if (!/^https:\/\/open\.spotify\.com\/track\/[A-Za-z0-9]{22}$/.test(saved.url)) return false;
  if (saved.cover && !/^https:\/\/(?:i\.scdn\.co|[A-Za-z0-9.-]+\.spotifycdn\.com)\//.test(saved.cover)) return false;
  return true;
}

function playbackUrl() {
  try {
    const configured = new URL(process.env.TINYROBOT_API_URL || "");
    if (configured.protocol === "https:" && configured.hostname === "nowplaying-api.tinyrobot.co") {
      if (!configured.pathname || configured.pathname === "/") configured.pathname = "/playbackstate";
      return configured;
    }
  } catch { /* Fall back to the public endpoint. */ }
  return new URL(DEFAULT_PLAYBACK_URL);
}

async function loadSaved() {
  try {
    let saved = null;
    if (durableConfigured()) {
      const raw = await redis("GET", MUSIC_KEY);
      saved = typeof raw === "string" && raw ? JSON.parse(raw) : null;
    } else if (!onServerlessPlatform()) {
      saved = JSON.parse(await readFile(stateFile, "utf8"));
    }
    if (!validSavedTrack(saved)) return null;
    return {
      title: saved.title,
      artist: saved.artist,
      album: typeof saved.album === "string" ? saved.album : "",
      url: saved.url,
      cover: typeof saved.cover === "string" ? saved.cover : "",
      playing: false,
    };
  } catch {
    return null;
  }
}

function restore() {
  restored ||= loadSaved().then(saved => {
    if (saved && !lastTrack) lastTrack = saved;
  });
  return restored;
}

async function persist(track) {
  const record = JSON.stringify({ ...track, playing: false });
  if (durableConfigured()) {
    await redis("SET", MUSIC_KEY, record);
    return;
  }
  // shortcut: without durable storage configured on Vercel, only the warm instance remembers the last track.
  if (onServerlessPlatform()) return;
  const run = persisting.then(async () => {
    const temporary = `${stateFile}.${process.pid}.${Date.now()}.tmp`;
    try {
      await writeFile(temporary, record, { mode: 0o600 });
      await rename(temporary, stateFile);
    } catch (error) {
      await rm(temporary, { force: true }).catch(() => {});
      throw error;
    }
  });
  persisting = run.catch(() => {});
  await run;
}

async function remember(track) {
  const changed = !lastTrack || lastTrack.url !== track.url || lastTrack.cover !== track.cover ||
    lastTrack.title !== track.title || lastTrack.artist !== track.artist || lastTrack.album !== track.album;
  lastTrack = track;
  if (!changed) return;
  try {
    await persist(track);
  } catch { /* Live playback still works if state persistence is unavailable. */ }
}

function retrySeconds(response) {
  const raw = response.headers.get("retry-after");
  const seconds = Number(raw);
  if (Number.isFinite(seconds) && seconds > 0) return Math.ceil(seconds);
  const date = Date.parse(raw || "");
  return Number.isFinite(date) ? Math.max(1, Math.ceil((date - Date.now()) / 1000)) : 30;
}

function parseTrack(data) {
  const title = typeof data.songName === "string" ? data.songName.trim() : "";
  const artist = Array.isArray(data.artists)
    ? data.artists.map(item => typeof item?.name === "string" ? item.name.trim() : "").filter(Boolean).join(", ")
    : "";
  const match = /^spotify:track:([A-Za-z0-9]{22})$/.exec(data.songUri || "");
  if (!title || !artist || !match) return null;
  return {
    title, artist,
    album: typeof data.albumName === "string" ? data.albumName : "",
    url: `https://open.spotify.com/track/${match[1]}`,
    cover: "",
    playing: data.isPlaying === true,
  };
}

async function withCover(track) {
  if (artwork?.url === track.url && Date.now() - artwork.at < ARTWORK_MS) {
    return { ...track, cover: artwork.cover };
  }
  let cover = "";
  try {
    const response = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(track.url)}`, {
      signal: AbortSignal.timeout(5000),
      headers: { Accept: "application/json" },
    });
    if (response.ok) {
      const image = new URL((await response.json()).thumbnail_url);
      if (image.protocol === "https:" && (image.hostname === "i.scdn.co" || image.hostname.endsWith(".spotifycdn.com"))) {
        cover = image.href;
      }
    }
  } catch { /* Optional public artwork; the card already has a cassette fallback. */ }
  artwork = { url: track.url, cover, at: Date.now() };
  return { ...track, cover };
}

async function load() {
  await restore();
  const url = playbackUrl();
  url.searchParams.set("key", process.env.TINYROBOT_API_KEY);
  const response = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { Accept: "application/json" } });
  if (response.status === 429) {
    retryUntil = Date.now() + retrySeconds(response) * 1000;
    throw new Error("rate-limited");
  }
  if (response.status === 401 || response.status === 403) retryUntil = Date.now() + 300000;
  if (!response.ok) throw new Error("music service unavailable");
  const data = await response.json();
  if (typeof data?.isPlaying !== "boolean") throw new Error("invalid music response");

  // TinyRobot returns no track metadata on pause/stop, so keep the last
  // observed track (restored from durable state or the local fallback).
  if (!data.isPlaying) return { track: lastTrack ? { ...lastTrack, playing: false } : null };
  const track = parseTrack(data);
  if (!track) throw new Error("invalid track");
  await remember(await withCover(track));
  return { track: lastTrack };
}

export default async function music(req, res) {
  const send = (status, body, retryAfter) => {
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      ...(retryAfter ? { "Retry-After": String(retryAfter) } : {}),
    });
    res.end(JSON.stringify(body));
  };
  if (req.method !== "GET") return send(405, { error: "Method not allowed." });
  if (!process.env.TINYROBOT_API_KEY) return send(503, { error: "Music is not configured." });
  if (cached && Date.now() - cached.at < CACHE_MS) return send(200, cached.value);
  if (Date.now() < retryUntil) {
    const seconds = Math.ceil((retryUntil - Date.now()) / 1000);
    return lastTrack
      ? send(200, { track: { ...lastTrack, playing: false }, stale: true }, seconds)
      : send(503, { error: "Music is temporarily unavailable." }, seconds);
  }
  try {
    pending ||= load().finally(() => { pending = null; });
    const value = await pending;
    cached = { value, at: Date.now() };
    send(200, value);
  } catch {
    retryUntil = Math.max(retryUntil, Date.now() + ERROR_BACKOFF_MS);
    const seconds = Math.ceil((retryUntil - Date.now()) / 1000);
    return lastTrack
      ? send(200, { track: { ...lastTrack, playing: false }, stale: true }, seconds)
      : send(503, { error: "Music is temporarily unavailable." }, seconds);
  }
}
