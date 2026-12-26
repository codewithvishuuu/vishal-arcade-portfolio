import { useEffect, useRef } from "react";
import { useReducedMotion } from "../lib/hooks.js";
import { useTheme } from "../lib/theme.jsx";
import { Clock } from "./Controls.jsx";
import { createWindmillScene } from "./windmillScene.js";

const W = 320;
const H = 110;

function seeded(seed) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

export default function PixelBanner({ variant = "home" }) {
  const canvasRef = useRef(null);
  const { dark } = useTheme();
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    if (variant !== "contact") {
      const draw = createWindmillScene(canvas, dark);
      const startedAt = performance.now();
      draw(0);
      if (reduced) return undefined;
      let frameId;
      const frame = (now) => {
        draw((now - startedAt) / 1000);
        frameId = requestAnimationFrame(frame);
      };
      frameId = requestAnimationFrame(frame);
      return () => cancelAnimationFrame(frameId);
    }

    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    const rand = seeded(dark ? 71 : 43);
    const stars = Array.from({ length: 60 }, () => ({
      x: Math.floor(rand() * W),
      y: Math.floor(rand() * 52),
      size: rand() > 0.82 ? 2 : 1,
    }));
    const px = (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };

    function frameContact(now) {
      const light = !dark;
      const skyBands = light
        ? ["#e6f4f8", "#d9eef5", "#cde7f0", "#c0dfeb", "#b3d7e6"]
        : ["#05081a", "#081028", "#0b1836", "#0e2142", "#122a4e"];
      for (let y = 0; y < 66; y++) {
        const t = (y / 66) * (skyBands.length - 1);
        const i = Math.min(skyBands.length - 2, Math.floor(t));
        const a = skyBands[i];
        const b = skyBands[i + 1];
        const mix = t - i;
        const pa = [1, 3, 5].map((s) => parseInt(a.slice(s, s + 2), 16));
        const pb = [1, 3, 5].map((s) => parseInt(b.slice(s, s + 2), 16));
        const rgb = pa.map((v, k) => Math.round(v + (pb[k] - v) * mix));
        px(0, y, W, 1, `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`);
      }
      if (light) {
        const sunX = 250;
        const sunY = 22;
        ctx.fillStyle = "#f2bf4d";
        ctx.beginPath();
        ctx.arc(sunX, sunY, 12, 0, Math.PI * 2);
        ctx.fill();
        for (const [cx, cy] of [[30, 18], [132, 10], [286, 30]]) {
          px(cx, cy, 32, 4, "rgba(255,255,255,0.85)");
          px(cx + 6, cy - 4, 20, 4, "rgba(255,255,255,0.7)");
        }
        for (let i = 0; i < 40; i++) {
          const speed = 0.008 + (i % 4) * 0.002;
          const drift = reduced ? i * 11 : (now * speed + i * 37) % 120;
          const x = (i * 79 + drift * 0.3) % W;
          const y = -2 + ((i * 23 + drift) % 66);
          px(x, y, 2, 2, i % 3 === 0 ? "#ffffff" : "#bcdfe9");
        }
      } else {
        for (let i = 0; i < stars.length; i += 2) {
          const star = stars[i];
          px(star.x, star.y, 1, 1, "#aebfe0");
        }
        const mx = 250;
        const my = 10;
        ctx.fillStyle = "#eef1f8";
        ctx.beginPath();
        ctx.arc(mx + 11, my + 11, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#0a1730";
        ctx.beginPath();
        ctx.arc(mx + 18, my + 8, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      const ridges = light
        ? [
            { base: 62, amp: 7, color: "#d6e7de", step: 46 },
            { base: 72, amp: 6, color: "#bed8ca", step: 34 },
            { base: 84, amp: 5, color: "#a2c4b5", step: 58 },
          ]
        : [
            { base: 62, amp: 7, color: "#1b3552", step: 46 },
            { base: 72, amp: 6, color: "#142a44", step: 34 },
            { base: 84, amp: 5, color: "#0c1c30", step: 58 },
          ];
      for (const ridge of ridges) {
        for (let x = 0; x < W; x += 4) {
          const h = ridge.amp + Math.round(3 * Math.sin((x + ridge.step) / 27));
          px(x, ridge.base - h, 4, h + (H - ridge.base), ridge.color);
        }
      }
      if (!light) {
        const petalCount = 30;
        for (let i = 0; i < petalCount; i++) {
          const speed = 0.010 + (i % 5) * 0.0028;
          const fall = reduced ? i * 13 : (now * speed + i * 41) % 150;
          const sway = reduced ? 0 : Math.sin(now / 900 + i * 1.9) * 3;
          const x = (i * 83 + fall * 0.22 + sway) % W;
          const y = -4 + ((i * 29 + fall) % 104);
          ctx.fillStyle = i % 3 === 0 ? "#d7e6f8" : "#9db8d8";
          ctx.save();
          ctx.translate(Math.round(x), Math.round(y));
          ctx.rotate((i % 7) * 0.4);
          ctx.fillRect(-3, -1, 6, 3);
          ctx.restore();
        }
        for (let i = 0; i < 90; i++) {
          const x = (i * 53 + 17) % W;
          const y = 92 + ((i * 37) % 15);
          const tw = Math.sin(now / 700 + i * 1.7) > 0.2;
          px(x, y, 1, 1, tw ? "#e8ddc0" : "#7d8aa0");
        }
      }
      const fade = ctx.createLinearGradient(0, H - 22, 0, H);
      fade.addColorStop(0, "rgba(0,0,0,0)");
      fade.addColorStop(1, light ? "rgba(255,255,255,0.92)" : "rgba(3,4,8,0.85)");
      ctx.fillStyle = fade;
      ctx.fillRect(0, H - 22, W, 22);
    }

    const frame = () => frameContact(Date.now());
    frame();
    if (reduced) return undefined;
    const timer = setInterval(frame, 90);
    return () => clearInterval(timer);
  }, [dark, reduced, variant]);

  return (
    <div className={`banner ${variant === "contact" ? "banner-contact" : "banner-windmill"}`} aria-hidden="true">
      <canvas ref={canvasRef} width={variant === "contact" ? W : 240} height={variant === "contact" ? H : 84} className="banner-canvas" />
      <div className="banner-fade banner-fade-bottom" />
      <div className="banner-fade banner-fade-left" />
      <div className="banner-fade banner-fade-right" />
      <Clock className="banner-clock" />
    </div>
  );
}
