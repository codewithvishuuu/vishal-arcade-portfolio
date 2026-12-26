import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

function useCountUp(target, duration = 1400) {
  const [value, setValue] = useState(target == null ? null : 0);
  useEffect(() => {
    if (target == null) {
      setValue(null);
      return undefined;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return undefined;
    }
    let raf = 0;
    const start = performance.now();
    const tick = now => {
      const p = Math.min(1, (now - start) / duration);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

/** Visitor badge on the footer globe: measured reference pill + count-up. */
export default function VisitorsPill({ visitors }) {
  const count = useCountUp(visitors);
  return (
    <Link
      className="visitors-pill"
      to="/guestbook"
      aria-label={visitors != null ? `${visitors} visitors so far. Sign the guestbook` : "Sign the guestbook"}
    >
      <span className="visitors-sheen" aria-hidden="true" />
      <span className="visitors-live" aria-hidden="true">
        <span className="visitors-ping" />
        <span className="visitors-dot" />
      </span>
      {visitors != null ? (
        <span className="visitors-figures">
          <strong className="visitors-count">{String(count ?? 0).padStart(3, "0")}</strong>
          <span className="visitors-label" title="Total visits, counted once per browser session">visitors</span>
        </span>
      ) : null}
      <span className="visitors-button">
        Sign the guestbook <ArrowUpRight size={13} aria-hidden="true" />
      </span>
    </Link>
  );
}
