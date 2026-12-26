// Footer globe scene: 300×86 pixel dome, recovered from the reference
// renderer (centre 150,178 r150; only the northern cap is visible). Palette,
// Bayer dither, polar noise shading, cloud/amber dots, sky events and
// 0.06 rad/s rotation match the reference canvas pixel-for-pixel.

const W = 300;
const H = 86;
const ROTATION = 0.06; // rad/s
const CENTER_X = 150;
const CENTER_Y = 178;
const RADIUS = 150;

const DEEP = "rgb(37,84,200)";
const BLUE = "rgb(59,130,246)";
const LIGHT = "rgb(191,219,254)";
const ICE = "rgb(239,246,255)";
const WHITE = "rgba(255,255,255,0.92)";
const AMBER = "#fcd34d";
const RIM = "rgba(147,197,253,0.55)";
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function hash2(x, y) {
  const v = 43758.5453 * Math.sin(12.9898 * x + 78.233 * y);
  return v - Math.floor(v);
}
function noise(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

let field = null;
function buildField() {
  if (field) return field;
  // Static per-pixel geometry: only the polar noise samples move with rotation.
  const dots = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (x - CENTER_X) / RADIUS;
      const j = (y - CENTER_Y) / RADIUS;
      const d = i * i + j * j;
      if (d > 1) continue;
      const o = Math.sqrt(1 - d);
      dots.push({
        x,
        y,
        j,
        lon: Math.atan2(i, o), // + rotation at draw time
        shade: 0.25 + 0.75 * Math.max(0, 0.75 * o - 0.45 * i - 0.35 * j),
        gate: 0.85 * (BAYER[(y % 4) * 4 + (x % 4)] / 16),
        city: hash2(x, y) > 0.9,
      });
    }
  }
  field = { dots };
  return field;
}

/**
 * Draws one frame. `t` is seconds since mount; callers keep it timestamp-based.
 * Returns the number of canvas draw calls for cheap perf accounting.
 */
export function drawGlobe(ctx, t, dark) {
  const { dots } = buildField();
  const rot = ROTATION * t;
  ctx.clearRect(0, 0, W, H);
  let calls = 0;

  // 70 twinkling stars in the sky band.
  const ink = dark ? "255,255,255" : "39,39,42";
  for (let a = 0; a < 70; a++) {
    const alpha = 0.2 + 0.7 * Math.abs(Math.sin(1.2 * t + 7 * a));
    ctx.fillStyle = `rgba(${ink},${alpha.toFixed(2)})`;
    ctx.fillRect(Math.floor(W * hash2(a, 1)), Math.floor(66 * hash2(a, 2)), 1, 1);
    calls++;
  }

  // Shooting star every 7s (14-pixel trail).
  const shoot = (t % 7) / 1.1;
  if (shoot < 1) {
    const a = Math.floor(t / 7);
    const sx = 20 + 180 * hash2(a, 9);
    const sy = 4 + 18 * hash2(a, 11);
    for (let e = 0; e < 14; e++) {
      const alpha = (1 - e / 14) * (1 - shoot);
      ctx.fillStyle = `rgba(${ink},${(1 - e / 14) * (1 - shoot)})`;
      ctx.fillRect(Math.round(sx + 90 * shoot - 2 * e), Math.round(sy + 30 * shoot - 0.66 * e), 1, 1);
      calls++;
    }
  }

  // Moon drifting left across the sky, 65s cycle.
  const mo = (0.02 * t) % 1.3 - 0.15;
  const mx = Math.round(300 - 300 * mo);
  const my = Math.round(26 - 14 * Math.sin(mo * Math.PI));
  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -4; dx <= 4; dx++) {
      if (dx * dx + dy * dy > 18) continue;
      const crater = (dx === -1 && dy === -1) || (dx === 2 && dy === 1) || (dx === 0 && dy === 2);
      ctx.fillStyle = crater ? "#9ca3af" : dx + dy > 2 ? "#cbd5e1" : "#f1f5f9";
      ctx.fillRect(mx + dx, my + dy, 1, 1);
      calls++;
    }
  }

  // Batched opaque dots: one fillStyle per reference palette tone.
  const batches = { deep: [], blue: [], light: [], ice: [], white: [], amber: [] };
  for (let n = 0; n < dots.length; n++) {
    const dot = dots[n];
    const p = dot.lon + rot;
    const q = 0.7 * noise(3 * p + 10, 3 * dot.j + 4) + 0.3 * noise(7 * p, 7 * dot.j);
    if (dot.shade < dot.gate) {
      if (q > 0.52 && dot.city && Math.sin(2 * t + dot.x * dot.y) > -0.3) {
        batches.amber.push(dot.x, dot.y);
      }
      continue;
    }
    if (dot.shade > 0.45 && noise((p + 0.05 * t) * 5 + 30, 9 * dot.j + 8) > 0.7) {
      batches.white.push(dot.x, dot.y);
      continue;
    }
    const tone = q > 0.62 ? "ice" : q > 0.52 ? "light" : dot.shade > 0.55 ? "blue" : "deep";
    batches[tone].push(dot.x, dot.y);
  }
  const paints = [
    ["deep", DEEP], ["blue", BLUE], ["light", LIGHT],
    ["ice", ICE], ["white", WHITE], ["amber", AMBER],
  ];
  for (const [key, color] of paints) {
    const list = batches[key];
    if (!list.length) continue;
    ctx.fillStyle = color;
    for (let i = 0; i < list.length; i += 2) {
      ctx.fillRect(list[i], list[i + 1], 1, 1);
      calls++;
    }
  }

  // Phased rim highlight along the dome silhouette.
  ctx.fillStyle = RIM;
  for (let x = 0; x < W; x++) {
    const r = (x - CENTER_X) / RADIUS;
    if (Math.abs(r) >= 1) continue;
    const y = Math.round(CENTER_Y - RADIUS * Math.sqrt(1 - r * r)) - 1;
    if (y >= 0 && y < H && (x + Math.floor(4 * t)) % 3) {
      ctx.fillRect(x, y, 1, 1);
      calls++;
    }
  }

  // Orbiting satellite (40s loop).
  const f = (0.035 * t) % 1.4 - 0.2;
  const satX = Math.round(300 * f);
  const satY = Math.round(46 - 18 * Math.sin(f * Math.PI));
  const sprite = ["PP.....PP", "PPP.B.PPP", "PPPBBBPPP", "PPP.B.PPP", "PP.....PP"];
  sprite.forEach((line, row) => {
    [...line].forEach((ch, col) => {
      if (ch === ".") return;
      ctx.fillStyle = ch === "P" ? "#60a5fa" : "#e5e7eb";
      ctx.fillRect(satX + col, satY + row, 1, 1);
      calls++;
    });
  });
  if (Math.floor(2 * t) % 2) {
    ctx.fillStyle = "#f87171";
    ctx.fillRect(satX + 4, satY - 1, 1, 1);
    calls++;
  }
  return calls;
}

export const GLOBE_SIZE = { width: W, height: H };
