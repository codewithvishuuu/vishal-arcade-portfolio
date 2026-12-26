import { useEffect, useState } from "react";

/**
 * Original, short UI cues generated with the Web Audio API.
 * The context is created on the first user gesture, so autoplay policies
 * never block the page. Sound is optional and persisted per browser.
 */
const STORAGE_KEY = "vk-sound";
let enabled = true;
try {
  enabled = localStorage.getItem(STORAGE_KEY) !== "off";
} catch {
  /* storage can be unavailable */
}

let ctx = null;
let master = null;
let analyser = null;
let streamDestination = null;
let recorder = null;
let chunks = [];
let lastCue = null;
let avatarVoice = null;
let avatarBuffer = null;
let lastThemeBuffer = null;
const lastPlayed = new Map();
const listeners = new Set();
const GAP_MS = 55;

function notify() {
  for (const listener of listeners) listener(enabled);
}

export function getEnabled() {
  return enabled;
}

export function setEnabled(next) {
  enabled = Boolean(next);
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? "on" : "off");
  } catch {
    /* ignore */
  }
  if (!enabled) {
    if (avatarVoice && ctx) {
      const now = ctx.currentTime;
      avatarVoice.amp.gain.cancelScheduledValues(now);
      avatarVoice.amp.gain.setValueAtTime(0.0001, now);
      try { avatarVoice.source.stop(now); } catch { /* already stopped */ }
      avatarVoice = null;
    }
    if (ctx?.state === "running") ctx.suspend().catch(() => {});
  }
  notify();
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSoundEnabled() {
  const [value, setValue] = useState(enabled);
  useEffect(() => subscribe(setValue), []);
  return value;
}

function ensure() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.055;
    analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    streamDestination = ctx.createMediaStreamDestination();
    master.connect(analyser);
    analyser.connect(ctx.destination);
    master.connect(streamDestination);
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

// One-time unlock on the first real gesture.
if (typeof window !== "undefined") {
  const unlock = () => {
    if (enabled) ensure();
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
  };
  window.addEventListener("pointerdown", unlock, { once: true });
  window.addEventListener("keydown", unlock, { once: true });
}

function tone({ freq, to, dur = 0.09, type = "sine", gain = 1, delay = 0 }) {
  const c = ensure();
  if (!c) return;
  const start = c.currentTime + delay;
  const osc = c.createOscillator();
  const amp = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + dur);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.linearRampToValueAtTime(gain, start + 0.008);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(amp);
  amp.connect(master);
  osc.start(start);
  osc.stop(start + dur + 0.03);
}

function noise({ dur = 0.02, gain = 0.5, freq = 2400, q = 1.2, delay = 0 }) {
  const c = ensure();
  if (!c) return;
  const length = Math.max(2, Math.ceil(c.sampleRate * dur));
  const buffer = c.createBuffer(1, length, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = c.createBufferSource();
  source.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.Q.value = q;
  const amp = c.createGain();
  amp.gain.value = gain;
  source.connect(filter);
  filter.connect(amp);
  amp.connect(master);
  source.start(c.currentTime + delay);
}

function themeClick({ gain = 19.8, peak = 0.37 } = {}) {
  const c = ensure();
  if (!c) return;
  const sr = c.sampleRate;
  const length = Math.ceil(sr * 0.0074);
  const buffer = c.createBuffer(1, length, sr);
  const data = buffer.getChannelData(0);
  // Tab-output measurement: a sharp onset and a roughly 7 ms resonant tail.
  const attack = 0.00008;
  const tau = 0.0018;
  const fade = Math.max(1, Math.round(sr * 0.0006));
  let max = 0;
  for (let i = 0; i < length; i++) {
    const t = i / sr;
    const env = t < attack ? t / attack : Math.exp(-(t - attack) / tau);
    const v =
      0.78 * Math.sin(2 * Math.PI * 2420 * t) +
      0.38 * Math.sin(2 * Math.PI * 1650 * t) +
      0.07 * Math.sin(2 * Math.PI * 3450 * t) +
      0.06 * Math.sin(2 * Math.PI * 95 * t) +
      0.03 * (Math.random() * 2 - 1) * Math.exp(-t / 0.0006);
    const tail = i > length - fade ? (length - i) / fade : 1;
    const sample = v * env * tail;
    data[i] = sample;
    max = Math.max(max, Math.abs(sample));
  }
  const norm = peak / (max || 1);
  for (let i = 0; i < length; i++) data[i] *= norm;
  lastThemeBuffer = { sampleRate: sr, data: Float32Array.from(data) };
  const source = c.createBufferSource();
  source.buffer = buffer;
  const amp = c.createGain();
  amp.gain.value = gain;
  source.connect(amp);
  amp.connect(master);
  source.start();
}

// Original avatar click: a short noise tick over a damped two-tone body and a soft low thock.
function buildAvatarClick(c) {
  const sr = c.sampleRate;
  const length = Math.ceil(sr * 0.09);
  const buffer = c.createBuffer(1, length, sr);
  const data = buffer.getChannelData(0);
  let seed = 0x9e3779b9;
  const noise = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
  let max = 0;
  for (let i = 0; i < length; i++) {
    const t = i / sr;
    const env = tau => Math.exp(-t / tau);
    const attack = Math.min(1, t / 0.0004);
    const tail = Math.min(1, (length - i) / (sr * 0.012));
    const v = 0.55 * Math.sin(2 * Math.PI * 1880 * t) * env(0.0045)
      + 0.42 * Math.sin(2 * Math.PI * 960 * t) * env(0.017)
      + 0.34 * Math.sin(2 * Math.PI * 180 * t) * env(0.022)
      + 0.22 * noise() * env(0.0012);
    const sample = v * attack * tail;
    data[i] = sample;
    max = Math.max(max, Math.abs(sample));
  }
  const norm = 1 / (max || 1);
  for (let i = 0; i < length; i++) data[i] *= norm;
  return buffer;
}

const CUES = {
  theme: () => {
    themeClick();
  },
  click: () => {
    tone({ freq: 320, to: 260, dur: 0.035, type: "triangle", gain: 0.4 });
  },
  avatar: () => {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    if (avatarVoice) {
      const old = avatarVoice;
      old.amp.gain.cancelScheduledValues(now);
      old.amp.gain.setValueAtTime(old.amp.gain.value, now);
      old.amp.gain.linearRampToValueAtTime(0.0001, now + 0.012);
      try { old.source.stop(now + 0.014); } catch { /* already stopped */ }
    }
    if (!avatarBuffer || avatarBuffer.sampleRate !== c.sampleRate) avatarBuffer = buildAvatarClick(c);
    const source = c.createBufferSource();
    source.buffer = avatarBuffer;
    const amp = c.createGain();
    // The shared master sits at 0.055 for quiet UI ticks; the avatar click is gain-staged here to peak near 0.24 at the destination.
    amp.gain.value = 4.4;
    source.connect(amp);
    amp.connect(master);
    source.start(now);
    const voice = { source, amp };
    avatarVoice = voice;
    source.onended = () => {
      if (avatarVoice === voice) avatarVoice = null;
      amp.disconnect();
    };
  },
  bookingOpen: () => {
    tone({ freq: 480, to: 720, dur: 0.11, type: "sine", gain: 0.6 });
  },
  bookingClose: () => {
    tone({ freq: 700, to: 430, dur: 0.09, type: "sine", gain: 0.5 });
  },
};

export function play(name) {
  if (!enabled || !CUES[name]) return false;
  const now = performance.now();
  // Avatar is a replaceable single voice, so quick deliberate clicks are retriggered instead of silently dropped.
  if (name !== "avatar" && now - (lastPlayed.get(name) || 0) < GAP_MS) return false;
  lastPlayed.set(name, now);
  try {
    CUES[name]();
    lastCue = { name, at: Math.round(now) };
    if (typeof window !== "undefined") window.__vkSoundLast = lastCue;
    return true;
  } catch {
    return false;
  }
}

export function level() {
  if (!analyser) return 0;
  const data = new Uint8Array(analyser.fftSize);
  analyser.getByteTimeDomainData(data);
  let sum = 0;
  for (const value of data) {
    const x = (value - 128) / 128;
    sum += x * x;
  }
  return Math.sqrt(sum / data.length);
}

export function startRecording() {
  const c = ensure();
  if (!c || !streamDestination || typeof MediaRecorder === "undefined") return false;
  try {
    chunks = [];
    recorder = new MediaRecorder(streamDestination.stream);
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    recorder.start();
    return true;
  } catch {
    recorder = null;
    return false;
  }
}

export function stopRecording() {
  return new Promise(resolve => {
    if (!recorder) return resolve(null);
    recorder.onstop = async () => {
      const type = recorder.mimeType || "audio/webm";
      const blob = new Blob(chunks, { type });
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let binary = "";
      for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      }
      recorder = null;
      resolve({ type, base64: btoa(binary) });
    };
    recorder.stop();
  });
}

if (typeof window !== "undefined") {
  window.__vkAudio = {
    play,
    level,
    enabled: () => enabled,
    state: () => (ctx ? ctx.state : "none"),
    setEnabled,
    startRecording,
    stopRecording,
    last: () => lastCue,
    avatarVoices: () => (avatarVoice ? 1 : 0),
    themeSamples: () => (lastThemeBuffer
      ? { sampleRate: lastThemeBuffer.sampleRate, data: Array.from(lastThemeBuffer.data) }
      : null),
  };
}
