import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Play, Pause } from "lucide-react";
import { siSpotify } from "simple-icons";
import { useReducedMotion } from "../lib/hooks.js";
import PixelSticker from "./PixelSticker.jsx";

/** Only http(s) destinations are rendered as a link. */
function externalLink(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

function Cover({ cover }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="last-played-art" aria-hidden="true">
      {cover && !failed ? <img src={cover} width="40" height="40" alt="" decoding="async" onError={() => setFailed(true)} /> : <PixelSticker kind="cassette" />}
    </span>
  );
}

function SpotifyMark() {
  return (
    <svg className="last-played-spotify" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={siSpotify.path} />
    </svg>
  );
}

/** Compact card kept visible while loading or when no track data is available. */
function MusicStatus({ title, detail }) {
  return (
    <div className="last-played last-played-status" role="status">
      <Cover cover="" />
      <span className="last-played-copy">
        <span className="last-played-label">
          <span aria-hidden="true" />
          Spotify
          <SpotifyMark />
        </span>
        <span className="last-played-title">{title}</span>
        <span className="last-played-artist">{detail}</span>
      </span>
    </div>
  );
}

const REFRESH_MS = 10000;
const RETRY_FALLBACK_MS = 15000;
const MAX_RETRY_MS = 120000;

function retryDelay(response) {
  const raw = response?.headers.get("retry-after");
  const seconds = Number(raw);
  if (Number.isFinite(seconds) && seconds > 0) return Math.min(MAX_RETRY_MS, Math.max(1000, seconds * 1000));
  const at = Date.parse(raw || "");
  if (Number.isFinite(at)) return Math.min(MAX_RETRY_MS, Math.max(1000, at - Date.now()));
  return RETRY_FALLBACK_MS;
}

/** Desktop "Last played" card shown under the socials on wider screens. */
function LiveMusic() {
  const [state, setState] = useState({ track: null, error: "", loaded: false });
  useEffect(() => {
    let active = true, timer, request;
    async function refresh() {
      if (document.hidden) return;
      request?.abort();
      const own = new AbortController();
      request = own;
      let delay = REFRESH_MS, responded = false;
      try {
        const response = await fetch("/api/music", { signal: own.signal, cache: "no-store" });
        responded = true;
        if (!response.ok) {
          delay = retryDelay(response);
          throw new Error("Music is temporarily unavailable.");
        }
        const data = await response.json();
        if (data.stale) delay = retryDelay(response);
        if (!active || request !== own) return;
        setState(previous => ({
          track: data.track || (previous.track ? { ...previous.track, playing: false } : null),
          error: data.stale ? "Music is temporarily unavailable." : "",
          loaded: true,
        }));
      } catch {
        if (!active || request !== own || own.signal.aborted) return;
        if (!responded) delay = RETRY_FALLBACK_MS;
        setState(previous => ({
          track: previous.track ? { ...previous.track, playing: false } : null, error: "Music is temporarily unavailable.",
          loaded: true,
        }));
      } finally {
        if (active && request === own && !document.hidden) timer = setTimeout(refresh, delay);
      }
    }
    const visibility = () => {
      clearTimeout(timer);
      request?.abort();
      request = undefined;
      if (document.hidden) setState(previous => ({
        ...previous, track: previous.track ? { ...previous.track, playing: false } : null,
      }));
      else void refresh();
    };
    document.addEventListener("visibilitychange", visibility);
    void refresh();
    return () => {
      active = false;
      clearTimeout(timer);
      request?.abort();
      request = undefined;
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  const { track, error, loaded } = state;
  if (!track && !error) {
    return loaded
      ? <MusicStatus title="Nothing playing right now" detail="Play something on Spotify and it will show up here." />
      : <MusicStatus title="Checking Spotify…" detail="Loading the latest track." />;
  }
  if (!track) return <MusicStatus title="Music temporarily unavailable" detail="Please try again in a moment." />;
  const link = externalLink(track.url);
  const content = (
    <>
      <Cover key={track.cover} cover={track.cover} />
      <span className="last-played-copy" aria-live="polite" aria-atomic="true">
        <span className="last-played-label">
          <span aria-hidden="true" />
          {track.playing && !error && <span className="last-played-eq" aria-hidden="true"><span /><span /><span /></span>}
          {track.playing && !error ? "Now playing" : error ? "Last played · offline" : "Last played"}
          <SpotifyMark />
        </span>
        <span className="last-played-title">{track.title}</span>
        <span className="last-played-artist">by: {track.artist}</span>
      </span>
      {link && <span className="last-played-button" aria-hidden="true"><ArrowUpRight size={15} /></span>}
    </>
  );
  return link
    ? <a className="last-played last-played-link" href={link} target="_blank" rel="noreferrer"
        aria-label={`Open in Spotify: ${track.title} by ${track.artist}`} title="Open in Spotify">{content}</a>
    : <div className="last-played" role="status">{content}</div>;
}

function LegacyMusic({ music }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const reduced = useReducedMotion();

  if (!music?.enabled) return null;
  const link = externalLink(music.url);

  if (link) {
    return (
      <a
        className="last-played last-played-link"
        href={link}
        target="_blank"
        rel="noreferrer"
        aria-label={`Last played: ${music.title} by ${music.artist} (opens in a new tab)`}
      >
        <Cover cover={music.cover} />
        <span className="last-played-copy">
          <span className="last-played-label">
            <span aria-hidden="true" /> Last played
          </span>
          <span className="last-played-title">{music.title}</span>
          <span className="last-played-artist">by: {music.artist}</span>
        </span>
        <span className="last-played-button" aria-hidden="true">
          <Play size={13} />
        </span>
      </a>
    );
  }

  if (!music.src) return null;

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    setError("");
    if (audio.paused) {
      try {
        await audio.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
        setError("Audio couldn’t start. The file may be unavailable in this browser.");
      }
    } else {
      audio.pause();
      setPlaying(false);
    }
  };

  return (
    <div className="last-played" aria-label={`Last played: ${music.title} by ${music.artist}`}>
      <Cover cover={music.cover} />
      <div className="last-played-copy">
        <p className="last-played-label">
          {playing ? (
            <span className="last-played-eq" aria-hidden="true"><span /><span /><span /></span>
          ) : (
            <span aria-hidden="true" />
          )}
          Last played
        </p>
        <p className="last-played-title">{music.title}</p>
        <p className="last-played-artist">by: {music.artist}</p>
        {error ? (
          <p className="last-played-error" role="alert">{error}</p>
        ) : playing ? (
          <span className="last-played-bar" aria-hidden="true">
            <span style={{ width: `${Math.round(progress * 100)}%` }} />
          </span>
        ) : null}
      </div>
      <button
        type="button"
        className="last-played-button"
        onClick={toggle}
        aria-pressed={playing}
        aria-label={playing ? `Pause ${music.title}` : `Play ${music.title}`}
      >
        {playing ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
      </button>
      <audio
        ref={audioRef}
        src={music.src}
        preload="none"
        loop={!reduced}
        onError={() => {
          setPlaying(false);
          setError("The audio file couldn’t load.");
        }}
        onTimeUpdate={(event) => {
          const audio = event.currentTarget;
          setProgress(audio.duration ? audio.currentTime / audio.duration : 0);
        }}
        onEnded={() => {
          setPlaying(false);
          setProgress(0);
        }}
      />
    </div>
  );
}

export default function LastPlayed({ music }) {
  if (!music?.enabled) return null;
  return music.live ? <LiveMusic /> : <LegacyMusic music={music} />;
}
