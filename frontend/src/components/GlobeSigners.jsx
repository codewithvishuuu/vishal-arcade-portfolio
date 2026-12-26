import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useReducedMotion } from "../lib/hooks.js";

// Reference orbit: avatars ride an arc above the dome, one full slow sweep
// every ~22s; depth drives size and opacity, hover pauses the orbit.
const ORBIT_SPEED = 0.000045; // per ms

export default function GlobeSigners({ signers }) {
  const boxRef = useRef(null);
  const [paused, setPaused] = useState(null);
  const pausedRef = useRef(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    pausedRef.current = paused !== null;
  }, [paused]);

  useEffect(() => {
    const box = boxRef.current;
    if (!box || !signers.length) return undefined;

    const place = offset => {
      const width = box.clientWidth || 1;
      const height = box.clientHeight || 1;
      const scale = Math.max(width / 300, height / 86);
      const radius = 150 * scale + 34;
      const cx = width / 2;
      const cy = height + 92 * scale;
      const items = box.querySelectorAll(".globe-signer");
      items.forEach((node, index) => {
        const s = (offset + index / items.length) % 1;
        const angle = Math.PI * (0.7 - 0.4 * s);
        const x = cx + radius * Math.cos(angle);
        const y = cy - radius * Math.sin(angle);
        const depth = Math.sin(s * Math.PI);
        node.style.transform = `translate(${x - 18}px, ${y - 18}px) scale(${0.65 + 0.45 * depth})`;
        node.style.opacity = String(Math.min(1, 2.2 * depth));
      });
    };

    place(0.1);
    if (reduced) return undefined;

    let offset = 0;
    let last = performance.now();
    let raf = 0;
    let running = false;
    let visible = false;
    const frame = now => {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      if (!pausedRef.current) {
        offset += (now - last) * ORBIT_SPEED;
        place(offset);
      }
      last = now;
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
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }, { threshold: 0.01 });
    observer.observe(box);
    document.addEventListener("visibilitychange", sync);

    const resize = new ResizeObserver(() => place(offset));
    resize.observe(box);
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      resize.disconnect();
    };
  }, [signers.length, reduced]);

  if (!signers.length) return null;
  return (
    <div className="globe-orbit" ref={boxRef}>
      {signers.map((signer, index) => (
        <Link
          key={`${signer.name}-${index}`}
          to="/guestbook"
          className="globe-signer"
          aria-label={`${signer.name} signed the guestbook`}
          onMouseEnter={() => setPaused(index)}
          onMouseLeave={() => setPaused(null)}
          onFocus={() => setPaused(index)}
          onBlur={() => setPaused(null)}
        >
          {signer.avatar ? (
            <img src={signer.avatar} width="32" height="32" alt="" referrerPolicy="no-referrer" loading="lazy" decoding="async" />
          ) : (
            <span className="globe-signer-initial" aria-hidden="true">
              {signer.name.trim().charAt(0).toUpperCase()}
            </span>
          )}
          <span className="globe-signer-tip" aria-hidden="true">
            <b>{signer.name}</b>
            <span>signed the guestbook</span>
          </span>
        </Link>
      ))}
    </div>
  );
}
