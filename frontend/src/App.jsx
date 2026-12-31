import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Routes, Route, useLocation, useNavigate } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import { ThemeProvider, useTheme } from "./lib/theme.jsx";
import { CommandProvider } from "./lib/command.jsx";
import { play } from "./lib/sound.js";
import { getRouteMeta } from "./data/site.js";
import { sanitizeAnalyticsEvent } from "./lib/analytics.js";
import profile from "./data/profile.js";
import { SiteChrome, Footer } from "./components/SiteChrome.jsx";
import PageMeta from "./components/PageMeta.jsx";
import Terminal from "./components/Terminal.jsx";
import CommandPalette from "./components/CommandPalette.jsx";
import Home from "./pages/Home.jsx";
const Projects = lazy(() => import("./pages/Projects.jsx"));
const ProjectDetail = lazy(() => import("./pages/ProjectDetail.jsx"));
const Experience = lazy(() => import("./pages/Experience.jsx"));
const Shenanigans = lazy(() => import("./pages/Shenanigans.jsx"));
const Blogs = lazy(() => import("./pages/Blogs.jsx"));
const Guestbook = lazy(() => import("./pages/Guestbook.jsx"));
const Resume = lazy(() => import("./pages/Resume.jsx"));
const Highlights = lazy(() => import("./pages/Highlights.jsx"));
const Contact = lazy(() => import("./pages/Contact.jsx"));
const PullRequests = lazy(() => import("./pages/PullRequests.jsx"));
const NotFound = lazy(() => import("./pages/NotFound.jsx"));

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      const frame = requestAnimationFrame(() => {
        const target = document.getElementById(id);
        if (target) {
          target.scrollIntoView({ block: "start" });
        } else {
          window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        }
      });
      return () => cancelAnimationFrame(frame);
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    return undefined;
  }, [pathname, hash]);

  return null;
}

function TitleManager() {
  const { pathname } = useLocation();
  useEffect(() => {
    const { title: routeTitle } = getRouteMeta(pathname);
    let welcomeTimer = null;
    const applyRouteTitle = () => {
      document.title = routeTitle;
    };
    if (document.hidden) document.title = "come back, the tab misses you";
    else applyRouteTitle();
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        if (welcomeTimer) clearTimeout(welcomeTimer);
        document.title = "come back, the tab misses you";
      } else {
        document.title = "oh hey, welcome back";
        welcomeTimer = setTimeout(applyRouteTitle, 1500);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      if (welcomeTimer) clearTimeout(welcomeTimer);
    };
  }, [pathname]);
  return null;
}

function typing(event) {
  return event.isComposing || event.target?.isContentEditable ||
    event.target?.closest?.("input, textarea, select, form, [role=textbox], [role=combobox]");
}

function ShortcutManager({ disabled = false }) {
  const { toggle, setMode } = useTheme();
  const navigate = useNavigate();
  useEffect(() => {
    if (disabled) return undefined;
    const sections = {
      E: profile.experience.length && "experience",
      P: profile.projects.length && "projects",
      B: "blogs", O: "opensource",
      S: profile.skills.some(group => group.items.length) && "skills",
    };
    const arrows = { ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→" };
    const code = "↑↑↓↓←→←→ba";
    let keys = "";
    const reset = () => { keys = ""; };
    const onKey = (event) => {
      if (event.defaultPrevented || typing(event) || event.metaKey || event.ctrlKey || event.altKey ||
          event.repeat || document.querySelector("dialog[open]")) return reset();
      if (event.key === "Shift") return;
      const key = arrows[event.key] || event.key.toLowerCase();
      keys = key.length === 1 ? (keys + key).slice(-code.length) : "";
      const egg = keys === code ? "konami" : ["sudo", "hire", "matrix", "roll"].find(word => keys.endsWith(word));
      if (egg) {
        event.preventDefault();
        if (egg === "sudo") window.dispatchEvent(new CustomEvent("vk-open-terminal"));
        else window.dispatchEvent(new CustomEvent("vk-egg", { detail: { name: egg } }));
        reset();
      } else if (keys === code.slice(0, -1)) {
        event.preventDefault(); // Shift+B belongs to the sequence here, not the Blogs shortcut.
      } else if (event.key === "p") {
        toggle();
      } else if (sections[event.key]) {
        navigate(`/#${sections[event.key]}`);
      } else if (event.key === "C") {
        navigator.clipboard?.writeText(window.location.href).catch(() => {});
      } else if (event.key === "T") {
        setMode("light");
      } else if (event.key === "D") {
        setMode("dark");
      } else if (event.key === "Y") {
        setMode("system");
      }
    };
    window.addEventListener("focusin", reset);
    window.addEventListener("blur", reset);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("focusin", reset);
      window.removeEventListener("blur", reset);
      window.removeEventListener("keydown", onKey);
    };
  }, [disabled, navigate, setMode, toggle]);
  return null;
}

export default function App() {
  const { pathname, key } = useLocation();
  const [paletteRoute, setPaletteRoute] = useState(null);
  const paletteOpen = paletteRoute === key;
  const openPalette = useCallback(() => { play("click"); setPaletteRoute(key); }, [key]);
  const closePalette = useCallback(() => setPaletteRoute(null), []);

  useEffect(() => {
    if (paletteRoute !== null && paletteRoute !== key) closePalette();
  }, [key, paletteRoute, closePalette]);

  useEffect(() => {
    const onKey = (event) => {
      if (!event.repeat && !event.defaultPrevented && !event.isComposing &&
          (event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
        if (document.querySelector("dialog[open]") || (!paletteOpen && typing(event))) return;
        event.preventDefault();
        if (paletteOpen) closePalette();
        else openPalette();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paletteOpen, openPalette, closePalette]);

  return (
    <ThemeProvider>
      <CommandProvider value={openPalette}>
        <ScrollManager />
        <PageMeta />
        <TitleManager />
        <ShortcutManager disabled={paletteOpen} />
        <SiteChrome onOpenCommand={openPalette}>
          <Suspense fallback={null}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/projects/:slug" element={<ProjectDetail />} />
              <Route path="/experience" element={<Experience />} />
              <Route path="/shenanigans" element={<Shenanigans />} />
              <Route path="/blogs" element={<Blogs />} />
              <Route path="/guestbook" element={<Guestbook />} />
              <Route path="/resume" element={<Resume />} />
              <Route path="/highlights" element={<Highlights />} />
              <Route path="/pull-requests" element={<PullRequests />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
          {["/", "/blogs", "/resume", "/guestbook", "/shenanigans"].includes(pathname) && <Footer profile={profile} />}
        </SiteChrome>
        <Terminal />
        <CommandPalette open={paletteOpen} onClose={closePalette} />
      </CommandProvider>
      <Analytics debug={false} beforeSend={sanitizeAnalyticsEvent} />
    </ThemeProvider>
  );
}
