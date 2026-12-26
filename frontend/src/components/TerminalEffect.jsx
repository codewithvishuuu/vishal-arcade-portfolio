import { memo, useEffect, useState } from "react";
import { X } from "lucide-react";
import PixelSticker from "./PixelSticker.jsx";

export const ALL_FOUND = "all six found. you're officially one of us.";
const colors = ["#f59e0b", "#58a6ff", "#e879b9", "#2dd4bf", "#a78bfa"];
const glyphs = "VK0123456789<>+*{}アイウカナ";
const streams = Array.from({ length: 100 }, (_, i) =>
  Array.from({ length: 34 }, (_, j) => glyphs[(i * 7 + j * j + i * j) % glyphs.length]).join(""));

export default memo(function TerminalEffect({ effect, setEffect }) {
  const { name, global, progress, complete, command, text, action } = effect;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasVisual = name === "matrix" || name === "roll" || name === "konami";
  // One lifecycle for both the backdrop effect and the toast; reduced motion skips the visuals entirely.
  const [visual, setVisual] = useState(hasVisual && !reduced);

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => setEffect(null);
    const escape = event => { if (event.key === "Escape") stop(); };
    const visualDuration = name === "roll" ? 1100 : 5000;
    const totalDuration = global ? (name === "commit" ? 9000 : 6000) : visualDuration;
    let spin;
    if (!motion.matches && visual && name === "roll") {
      // Rotate around the visible viewport even when launched from the footer.
      const origin = `50% ${window.scrollY + innerHeight / 2}px`;
      spin = document.querySelector(".site")?.animate(
        [{ transform: "rotate(0deg)", transformOrigin: origin }, { transform: "rotate(360deg)", transformOrigin: origin }],
        { duration: visualDuration, easing: "cubic-bezier(.65,0,.35,1)" },
      );
    }
    const visualTimer = window.setTimeout(() => {
      spin?.cancel();
      setVisual(false);
    }, visualDuration);
    const timer = window.setTimeout(stop, totalDuration);
    motion.addEventListener("change", stop);
    if (global) window.addEventListener("keydown", escape);
    return () => {
      spin?.cancel();
      window.clearTimeout(visualTimer);
      window.clearTimeout(timer);
      motion.removeEventListener("change", stop);
      window.removeEventListener("keydown", escape);
    };
  }, [name, global, setEffect]);

  return (
    <>
      {hasVisual && (
        <div className={`terminal-effect egg-${name}`} aria-hidden="true">
          {visual && !reduced && name === "matrix" && streams.map((line, i) => (
            <span key={i} style={{ animationDelay: `${-(i * 37 % 97) / 20}s`, animationDuration: `${3 + i % 5 * .45}s` }}>{line}</span>
          ))}
          {visual && !reduced && name === "konami" && colors.map((color, row) => (
            <div key={color} style={{ animationDelay: `${row * .45}s` }}>
              {Array.from({ length: 9 }, (_, i) => (
                <PixelSticker key={i} kind="invader" color={colors[(i + row) % colors.length]} />
              ))}
            </div>
          ))}
        </div>
      )}
      {global && (
        <aside className="egg-toast" aria-label="Discovery">
          <div role="status">
            <div className="egg-score">Easter egg <span>{progress}</span></div>
            <strong>❯ {command}</strong>
            <p className="egg-message">{text}</p>
            {action?.href && <a className="egg-action" href={action.href} target="_blank" rel="noreferrer">{action.label}</a>}
            {complete && <p className="egg-complete">{ALL_FOUND}</p>}
          </div>
          <button type="button" aria-label="Dismiss discovery" onClick={() => setEffect(null)}><X size={15} /></button>
        </aside>
      )}
    </>
  );
});
