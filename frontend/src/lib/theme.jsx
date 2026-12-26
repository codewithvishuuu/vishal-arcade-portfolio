import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { play } from "./sound.js";

const ThemeContext = createContext(null);
const STORAGE_KEY = "vk-theme";

function systemPrefersDark() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function applyTheme(mode) {
  const dark = mode === "dark" || (mode === "system" && systemPrefersDark());
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", dark ? "#000000" : "#fbfaf7");
  return dark;
}

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) || "system";
    } catch {
      return "system";
    }
  });
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const switching = useRef(false);
  const requestedDark = useRef(dark);
  const toggleSequence = useRef(0);

  useEffect(() => {
    const nextDark = applyTheme(mode);
    requestedDark.current = nextDark;
    setDark(nextDark);
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      /* storage can be unavailable in private mode */
    }
  }, [mode]);

  useEffect(() => {
    if (mode !== "system") return undefined;
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      const nextDark = applyTheme("system");
      requestedDark.current = nextDark;
      setDark(nextDark);
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [mode]);

  const toggle = useCallback(() => {
    const next = requestedDark.current ? "light" : "dark";
    requestedDark.current = next === "dark";
    const sequence = ++toggleSequence.current;
    play("theme");
    const apply = () => {
      if (sequence !== toggleSequence.current) return;
      flushSync(() => {
        setMode(next);
        setDark(applyTheme(next));
      });
    };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Rapid repeat: apply instantly instead of ignoring the click.
    if (!document.startViewTransition || reduced || switching.current) {
      apply();
      return;
    }
    // Matches vid01: the triangle grows from the viewport centre (50% 50%).
    document.documentElement.style.setProperty("--theme-x", "50%");
    document.documentElement.style.setProperty("--theme-y", "50%");
    switching.current = true;
    const reset = () => { switching.current = false; };
    const transition = document.startViewTransition(apply);
    transition.finished.finally(reset);
    setTimeout(reset, 900);
  }, []);

  const value = useMemo(() => ({ mode, setMode, toggle, dark }), [mode, toggle, dark]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme must be used inside ThemeProvider");
  return value;
}
