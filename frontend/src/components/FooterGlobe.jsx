import { useEffect, useRef } from "react";
import { useReducedMotion } from "../lib/hooks.js";
import { useTheme } from "../lib/theme.jsx";
import { drawGlobe, GLOBE_SIZE } from "./footerGlobeScene.js";

const FRAME_MS = 110; // reference redraw cadence
const MAX_STEP_MS = 200; // clamp after tab/off-screen stalls

/**
 * Pixel-earth dome along the footer's bottom edge. The scene is drawn at
 * 300×86 (measured reference resolution) and scaled by CSS; rendering pauses
 * while off-screen and stays static under prefers-reduced-motion.
 */
export default function FooterGlobe() {
  const canvasRef = useRef(null);
  const elapsed = useRef(0); // seconds of animation already played
  const { dark } = useTheme();
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    ctx.imageSmoothingEnabled = false;

    drawGlobe(ctx, elapsed.current, dark);
    if (reduced) return undefined;

    let raf = 0;
    let last = 0;
    let drawn = elapsed.current;
    let running = false;
    let visible = false;

    const frame = now => {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      const step = last ? Math.min(now - last, MAX_STEP_MS) : 0;
      last = now;
      elapsed.current += step / 1000;
      if ((elapsed.current - drawn) * 1000 < FRAME_MS) return;
      drawn = elapsed.current;
      drawGlobe(ctx, elapsed.current, dark);
    };
    const sync = () => {
      if (document.hidden || !visible) {
        if (running) {
          running = false;
          cancelAnimationFrame(raf);
        }
        return;
      }
      if (!running) {
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        sync();
      },
      { threshold: 0.01 },
    );
    observer.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [dark, reduced]);

  return (
    <canvas
      ref={canvasRef}
      width={GLOBE_SIZE.width}
      height={GLOBE_SIZE.height}
      className="footer-globe-canvas"
      aria-hidden="true"
    />
  );
}
