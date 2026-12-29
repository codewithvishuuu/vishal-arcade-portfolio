import { useEffect, useState } from "react";
import { Moon, Sun, Command } from "lucide-react";
import { Link } from "react-router-dom";
import { useTheme } from "../lib/theme.jsx";

export function formatClock(date = new Date()) {
  return [date.getHours(), date.getMinutes(), date.getSeconds()]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

export function Clock({ className = "" }) {
  const [time, setTime] = useState(() => formatClock());
  useEffect(() => {
    const timer = setInterval(() => setTime(formatClock()), 1000);
    return () => clearInterval(timer);
  }, []);
  const [hh, mm, ss] = time.split(":");
  return (
    <span className={`clock ${className}`} aria-hidden="true">
      <span>{hh}</span>
      <span className="clock-dot">:</span>
      <span>{mm}</span>
      <span className="clock-dot">:</span>
      <span>{ss}</span>
    </span>
  );
}

export function CommandButton({ onClick, label = "Open command menu" }) {
  function open(event) {
    // WebKit doesn't focus a tapped button before invoking its click handler.
    event.currentTarget.focus({ preventScroll: true });
    onClick(event);
  }
  return (
    <button className="command-button" type="button" onClick={open} aria-label={label}
      aria-keyshortcuts="Control+K Meta+K" title={`${label} (Ctrl+K / ⌘K)`}>
      <span className="command-glyph" aria-hidden="true"><Command size={12} strokeWidth={2.2} /></span>
      <span className="command-key" aria-hidden="true">K</span>
    </button>
  );
}

export function ThemeToggle({ compact = false }) {
  const { dark, toggle } = useTheme();
  return (
    <span className="theme-toggle-wrap">
      <button
        className={compact ? "icon-button icon-button-small theme-toggle-button" : "icon-button theme-toggle-button"}
        type="button"
        onClick={toggle}
        aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
        title={dark ? "Light mode" : "Dark mode"}
      >
        {dark ? <Sun className="theme-icon" key="sun" size={18} aria-hidden="true" /> : <Moon className="theme-icon" key="moon" size={18} aria-hidden="true" />}
      </button>
      <span className="theme-tooltip" aria-hidden="true">
        Toggle Mode <kbd>P</kbd>
      </span>
    </span>
  );
}

export function BackButton({ onClick, to }) {
  const icon = (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path d="M10.5 3 5.5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
  if (to) {
    return (
      <Link className="back-button" to={to} aria-label="Go back">
        {icon}
      </Link>
    );
  }
  return (
    <button className="back-button" type="button" onClick={onClick} aria-label="Go back">
      {icon}
    </button>
  );
}
