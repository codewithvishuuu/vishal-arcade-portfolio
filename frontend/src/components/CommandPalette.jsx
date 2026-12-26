import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowDown, ArrowUp, BookOpen, Briefcase, Code, Copy, CornerDownLeft,
  FileText, FolderGit2, Laptop, LayoutDashboard, Moon, Search, Sun, Volume2, VolumeX, X,
} from "lucide-react";
import { GitHubIcon } from "./BrandIcons.jsx";
import profile from "../data/profile.js";
import { useTheme } from "../lib/theme.jsx";
import { commandScore } from "../lib/commandScore.js";
import { useSoundEnabled, setEnabled as setSoundEnabled, play } from "../lib/sound.js";

const GROUPS = [
  { name: "Sections", entries: [
    { label: "Experience", key: "E", to: "/#experience", icon: Briefcase },
    { label: "Projects", key: "P", to: "/#projects", icon: Code },
    { label: "Blogs", key: "B", to: "/#blogs", icon: FileText },
    { label: "Open Source", key: "O", to: "/#opensource", icon: GitHubIcon },
    { label: "Skills", key: "S", to: "/#skills", icon: BookOpen },
  ].filter(({ key }) => key === "E" ? profile.experience.length
    : key === "P" ? profile.projects.length
    : key === "S" ? profile.skills.some(group => group.items.length)
    : true) },
  { name: "Pages", entries: ["Projects", "Shenanigans", "Blogs", "GuestBook", "Resume"].map((label) => ({
    label, to: `/${label.toLowerCase()}`, icon: FileText,
  })) },
  { name: "General", entries: [{ label: "Copy Link", key: "C", icon: Copy }] },
  { name: "Theme", entries: [
    { label: "Light Mode", key: "T", mode: "light", icon: Sun },
    { label: "Dark Mode", key: "D", mode: "dark", icon: Moon },
    { label: "System", key: "Y", mode: "system", icon: Laptop },
  ] },
  { name: "Preferences", entries: [{ soundToggle: true, label: "Mute interface sounds", icon: VolumeX }] },
];
if (profile.projects.length) GROUPS.push({
  name: "Projects",
  entries: profile.projects.map((project) => ({
    label: project.name, to: `/projects/${project.id}`, icon: FolderGit2,
    keywords: [project.tagline, project.kind, ...(project.stack ?? [])].filter(Boolean).join(" "),
  })),
});
const shortcuts = new Map(GROUPS.flatMap(({ entries }) => entries.filter((entry) => entry.key).map((entry) => [entry.key, entry])));

export default function CommandPalette({ open, onClose }) {
  const navigate = useNavigate();
  const { setMode } = useTheme();
  const soundEnabled = useSoundEnabled();
  const dialogRef = useRef(null);
  const backdropRef = useRef(null);
  const inputRef = useRef(null);
  const closeRef = useRef(null);
  const listRef = useRef(null);
  const copyRequest = useRef(null);
  const [present, setPresent] = useState(false);
  const [query, setQuery] = useState("");
  const [selection, setSelection] = useState(0);
  const [copyError, setCopyError] = useState(false);
  const groups = useMemo(() => GROUPS.map(({ name, entries }) => ({
    name,
    matches: entries.map((item) => {
      const entry = item.soundToggle
        ? { ...item, label: soundEnabled ? "Mute interface sounds" : "Enable interface sounds",
          icon: soundEnabled ? VolumeX : Volume2 }
        : item;
      if (!query) return { entry, score: 1 };
      const badge = entry.key ? `shift + ${entry.key}` : "";
      const aliasMatch = entry.keywords !== undefined && query.trim() &&
        `${entry.to} ${entry.keywords}`.toLowerCase().includes(query.toLowerCase());
      return { entry, score: Math.max(commandScore(entry.label + badge, query), aliasMatch ? 0.5 : 0) };
    }).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score),
  })).filter(({ matches }) => matches.length), [query, soundEnabled]);
  const items = groups.flatMap(({ matches }) => matches.map(({ entry }) => entry));
  const active = Math.min(selection, items.length - 1);

  useLayoutEffect(() => {
    if (!open) {
      if (!present) return;
      const animations = dialogRef.current?.getAnimations() ?? [];
      if (!animations.length) {
        setPresent(false);
        return;
      }
      const duration = Math.max(...animations.map((animation) => animation.effect.getComputedTiming().endTime));
      const remove = setTimeout(() => setPresent(false), duration);
      return () => clearTimeout(remove);
    }
    setPresent(true);
    setQuery("");
    setSelection(0);
    setCopyError(false);
    if (listRef.current) listRef.current.scrollTop = 0;
    const previous = document.activeElement;
    const bodyOverflow = document.body.style.overflow;
    const site = document.querySelector(".site");
    const siteWasInert = site?.inert;
    const viewport = window.visualViewport;
    const backdrop = backdropRef.current;
    const resize = () => {
      if (!viewport || !backdrop) return;
      backdrop.style.setProperty("--palette-x", `${viewport.offsetLeft}px`);
      backdrop.style.setProperty("--palette-y", `${viewport.offsetTop}px`);
      backdrop.style.setProperty("--palette-width", `${viewport.width}px`);
      backdrop.style.setProperty("--palette-height", `${viewport.height}px`);
    };
    resize();
    viewport?.addEventListener("resize", resize);
    viewport?.addEventListener("scroll", resize);
    document.body.style.overflow = "hidden";
    inputRef.current?.focus({ preventScroll: true });
    if (site) site.inert = true;
    return () => {
      viewport?.removeEventListener("resize", resize);
      viewport?.removeEventListener("scroll", resize);
      copyRequest.current = null;
      document.body.style.overflow = bodyOverflow;
      if (site) site.inert = siteWasInert;
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
      if (dialogRef.current?.contains(document.activeElement)) document.activeElement.blur();
    };
  }, [open]); // `present` tracks the exit animation and must not restart the open session.

  useLayoutEffect(() => {
    if (!open) return;
    const list = listRef.current;
    const row = list?.querySelector('[aria-selected="true"]');
    if (!row) return;
    const viewport = list.getBoundingClientRect();
    const selected = row.getBoundingClientRect();
    if (selected.top < viewport.top) list.scrollTop += selected.top - viewport.top - 4;
    else if (selected.bottom > viewport.bottom) list.scrollTop += selected.bottom - viewport.bottom + 4;
  }, [open, active, query]);

  if (!open && !present) return null;

  async function copyLink() {
    if (copyRequest.current) return;
    const request = {};
    copyRequest.current = request;
    try {
      await navigator.clipboard.writeText(window.location.href);
      if (copyRequest.current === request) onClose();
    } catch {
      if (copyRequest.current === request) setCopyError(true);
    } finally {
      if (copyRequest.current === request) copyRequest.current = null;
    }
  }

  function run(entry) {
    if (!entry) return;
    if (entry.key === "C") {
      void copyLink();
      return;
    }
    if (entry.soundToggle) {
      setSoundEnabled(!soundEnabled);
      if (!soundEnabled) play("click");
      onClose();
      return;
    }
    onClose();
    if (entry.to) navigate(entry.to);
    else if (entry.mode) setMode(entry.mode);
  }

  function keyDown(event) {
    if (event.nativeEvent.isComposing) return;
    const key = event.key;
    if (key === "Escape") {
      event.preventDefault();
      onClose();
    } else if (key === "Tab") {
      event.preventDefault();
      const target = document.activeElement === inputRef.current ? closeRef : inputRef;
      target.current.focus({ preventScroll: true });
    } else if (event.shiftKey && !event.metaKey && !event.ctrlKey && !event.altKey && shortcuts.has(key.toUpperCase())) {
      event.preventDefault();
      if (!event.repeat) run(shortcuts.get(key.toUpperCase()));
    } else if (event.target === inputRef.current) {
      const vimDirection = event.ctrlKey && !event.altKey && !event.metaKey
        ? { n: 1, j: 1, p: -1 }[key.toLowerCase()]
        : undefined;
      if (key === "Enter") {
        event.preventDefault();
        if (!event.repeat) run(items[active]);
      } else if ((vimDirection || ["ArrowDown", "ArrowUp", "Home", "End"].includes(key)) && items.length) {
        event.preventDefault();
        const last = items.length - 1;
        const direction = vimDirection ?? (key === "ArrowDown" ? 1 : -1);
        if (key === "Home" || (event.metaKey && direction < 0)) setSelection(0);
        else if (key === "End" || event.metaKey) setSelection(last);
        else if (event.altKey) {
          const group = groups.findIndex(({ matches }) => matches.some(({ entry }) => entry === items[active]));
          const next = groups[group + direction];
          if (next) setSelection(items.indexOf(next.matches[0].entry));
        } else setSelection((index) => Math.max(0, Math.min(last, index + direction)));
      }
    }
  }

  return (
    <div ref={backdropRef} className={`palette-backdrop${open ? "" : " is-closing"}`} inert={!open}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <span className="palette-veil" aria-hidden="true" />
      <div className={`palette${open ? "" : " is-closing"}`} ref={dialogRef}
        role="dialog" aria-modal="true" aria-labelledby="palette-title" aria-describedby="palette-description" onKeyDown={keyDown}>
        <div className="palette-head">
          <span className="palette-head-icon" aria-hidden="true"><LayoutDashboard size={20} /></span>
          <div>
            <h2 id="palette-title">Navigation Menu</h2>
            <p id="palette-description">Quickly jump to sections or actions</p>
          </div>
          <button ref={closeRef} type="button" className="palette-close" onClick={onClose} aria-label="Close command menu">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="palette-input-row">
          <Search size={16} aria-hidden="true" />
          <input ref={inputRef} value={query}
            onChange={(event) => { setQuery(event.target.value); setSelection(0); listRef.current.scrollTop = 0; }}
            placeholder="Search for actions..." aria-label="Search actions" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false}
            role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="palette-list"
            aria-activedescendant={active >= 0 ? `palette-item-${active}` : undefined} />
        </div>
        <div className="palette-list" id="palette-list" role="listbox" aria-label="Suggestions" ref={listRef}>
          {!items.length && <p className="palette-empty" role="status">No results found.</p>}
          {groups.map(({ name, matches }, groupIndex) => (
            <div className="palette-section" key={name} role="group" aria-label={name}>
              {groupIndex > 0 && !query && <div className="palette-separator" aria-hidden="true" />}
              <p className="palette-group" aria-hidden="true">{name}</p>
              {matches.map(({ entry }) => {
                const index = items.indexOf(entry);
                const Icon = entry.icon;
                const current = index === active;
                return (
                  <button type="button" key={entry.label} id={`palette-item-${index}`} role="option" tabIndex={-1}
                    aria-selected={current} aria-keyshortcuts={entry.key ? `Shift+${entry.key}` : undefined}
                    className={`palette-item${current ? " is-active" : ""}`}
                    onPointerMove={(event) => { if (event.pointerType === "mouse") setSelection(index); }}
                    onMouseDown={(event) => event.preventDefault()} onClick={() => run(entry)}>
                    <span className="palette-item-icon" aria-hidden="true"><Icon size={16} /></span>
                    <span>{entry.label}</span>
                    {entry.key && <kbd className="palette-keys">shift + {entry.key}</kbd>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        {copyError && <p className="palette-copy-error" role="alert">Couldn’t copy the link. Try again or copy it from the address bar.</p>}
        <div className="palette-footer" aria-hidden="true">
          <span><ArrowUp size={12} /><ArrowDown size={12} /> to navigate</span>
          <span><CornerDownLeft size={12} /> to select</span>
          <span><kbd>esc</kbd> to close</span>
        </div>
      </div>
    </div>
  );
}
