import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowDown, ArrowUp, CornerDownLeft } from "lucide-react";
import profile from "../data/profile.js";
import TerminalEffect, { ALL_FOUND } from "./TerminalEffect.jsx";

const pages = ["home", "projects", "experience", "shenanigans", "blogs", "guestbook", "resume", "highlights", "contact", "pull-requests"];
const EGG_NAMES = ["sudo", "hire", "matrix", "roll", "konami", "commit"];
const EGG_KEY = "vk-easter-eggs";
const terminalMuted = [/^last login:/i, /^type help/i];
const terminalErrors = [/^zsh:/i, /^cat:/i, /^rm:/i, /^goto:/i, /^usage:/i, /^E37:/i, /^visitor is not in the sudoers file/i, /^this incident will be reported/i, /^owner login is disabled/i, /^no owner session/i, /^no credentials are requested/i, /^PDF unavailable/i, /^Booking unavailable/i];
function terminalLineKind(line) {
  if (typeof line !== "string") return "out";
  if (line.startsWith("❯ ")) return "command";
  if (/^egg |^all six found/i.test(line)) return "accent";
  if (terminalMuted.some(pattern => pattern.test(line))) return "dim";
  if (terminalErrors.some(pattern => pattern.test(line))) return "err";
  return "out";
}
const help = [
  "whoami · pwd · date      who and where you are",
  "ls [-a|-la] · cat <file> virtual files",
  "about · neofetch         profile and stack",
  "projects · socials       work and channels",
  "resume · hire            PDF or calendar",
  "goto <page> · cd <page>  visit a page (cd .. stays)",
  "echo <text> · history    repeat or recall",
  "matrix · roll · konami   arcade tricks",
  "smile · batman           swap the avatar cover",
  "sudo <command>           go on, i'm listening",
  "git · vim · coffee · ping · clear · exit",
];
const { identity, links, projects } = profile;
const about = [identity.name, profile.intro.replace(/\*+/g, ""), profile.chips.map(c => c.label).join(" · ")].filter(Boolean);
const files = "about.txt  contact.txt  projects/  resume.pdf";
const GIT_LOG = [
  "a11ce01  feat: ship the arcade",
  "b0b4f2e  fix: everything",
  "c0ffee2  chore: more coffee",
  "0000000  initial commit",
];
const EGG_INFO = {
  hire: { command: "hire --vishal", text: "excellent judgement. my calendar's open." },
  matrix: { command: "matrix", text: "Signal acquired. Green rain incoming." },
  roll: { command: "roll", text: "One full turn. Back to level." },
  konami: { command: "./arcade --konami", text: "Pixel swarm incoming. +30 lives." },
  commit: { command: "git log --oneline -4", text: GIT_LOG.join("\n") },
};

function storedEggs() {
  try {
    const saved = JSON.parse(localStorage.getItem(EGG_KEY) || "[]");
    return Array.isArray(saved) ? saved.filter(name => EGG_NAMES.includes(name)) : [];
  } catch {
    return [];
  }
}

function channels(names) {
  const rows = names.filter(name => links[name]).map(name => `${name.padEnd(12)}${links[name]}`);
  return rows.length ? rows : ["No public contact links configured."];
}

function destination(value) {
  if (!value) return null;
  try {
    const url = value.startsWith("/") ? new URL(value, location.origin) : new URL(value);
    if (url.protocol === "https:" || (url.origin === location.origin && url.protocol === "http:")) return url.href;
  } catch {
    return null;
  }
  return null;
}

export default function Terminal() {
  const dialog = useRef(null);
  const input = useRef(null);
  const body = useRef(null);
  const history = useRef([]);
  const cursor = useRef(0);
  const draft = useRef("");
  const discoveries = useRef(null);
  if (!discoveries.current) discoveries.current = new Set(storedEggs());
  const serial = useRef(0);
  const vimMode = useRef(false);
  const timers = useRef(new Set());
  const helpRun = useRef(null);
  const helpSerial = useRef(0);
  const [effect, setEffect] = useState(null);
  const [value, setValue] = useState("");
  const [cursorAt, setCursorAt] = useState(0);
  const [lines, setLines] = useState(() => [
    `last login: ${new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}`,
    "Welcome, visitor. This shell is simulated.",
    "Type help to see the commands.",
  ]);
  const navigate = useNavigate();
  const location = useLocation();

  function later(ms, fn) {
    const id = window.setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
    return id;
  }

  function cancelTimers() {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current.clear();
    helpRun.current = null;
  }

  function flushHelp() {
    const run = helpRun.current;
    if (!run) return;
    for (const id of run.timers) {
      window.clearTimeout(id);
      timers.current.delete(id);
    }
    helpRun.current = null;
    const remaining = run.lines.slice(run.next);
    if (remaining.length) setLines(prev => [...prev.slice(-300), ...remaining]);
    if (dialog.current?.open) input.current?.focus({ preventScroll: true });
  }

  function printHelp(output) {
    if (helpRun.current) flushHelp();
    if (!output.length) return input.current?.focus({ preventScroll: true });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setLines(prev => [...prev.slice(-300), ...output]);
      if (dialog.current?.open) input.current?.focus({ preventScroll: true });
      return;
    }
    // Reference terminal staggers help lines at 18ms each with no per-line easing.
    const run = { id: ++helpSerial.current, lines: output, next: 0, timers: [] };
    helpRun.current = run;
    output.forEach((line, index) => {
      const id = later(index * 18, () => {
        if (helpRun.current?.id !== run.id) return;
        run.next = index + 1;
        setLines(prev => [...prev.slice(-300), line]);
        if (run.next === output.length) {
          helpRun.current = null;
          if (dialog.current?.open) input.current?.focus({ preventScroll: true });
        }
      });
      run.timers.push(id);
    });
  }

  function discover(name, global = false) {
    if (!EGG_NAMES.includes(name)) return null;
    const added = !discoveries.current.has(name);
    if (added) {
      discoveries.current.add(name);
      try { localStorage.setItem(EGG_KEY, JSON.stringify([...discoveries.current])); } catch { /* storage can be unavailable */ }
    }
    const count = discoveries.current.size;
    const progress = `${"■".repeat(count)}${"□".repeat(6 - count)} ${count}/6`;
    const complete = added && count === 6;
    if (global) {
      const info = EGG_INFO[name];
      if (info) {
        const href = name === "hire" ? destination(profile.bookingFixtureUrl || links.cal) : null;
        setEffect({
          name, id: ++serial.current, global: true, progress, complete, ...info,
          text: name === "hire" && !href ? "excellent judgement. the calendar link isn't configured here." : info.text,
          action: href ? { href, label: "book a call ↗" } : null,
        });
      }
    } else if (name !== "hire" && name !== "sudo") {
      setEffect({ name, id: ++serial.current, global: false, progress, complete });
    }
    return { progress, complete };
  }

  useEffect(() => {
    const el = dialog.current;
    const viewport = window.visualViewport;
    const fitKeyboard = () => {
      if (!el.open || !viewport) return;
      el.style.setProperty("--visible-height", `${viewport.height}px`);
      el.style.setProperty("--keyboard", `${innerHeight - viewport.height - viewport.offsetTop}px`);
      body.current.scrollTop = body.current.scrollHeight;
    };
    const open = () => {
      if (document.querySelector("dialog[open], .palette")) return;
      const found = discover("sudo");
      setEffect(null);
      el.showModal();
      input.current.focus({ preventScroll: true });
      fitKeyboard();
      if (found?.complete) {
        setLines(prev => [...prev.slice(-298), `egg ${found.progress}`, ALL_FOUND]);
      }
    };
    const konami = () => discover("konami", true);
    const egg = event => {
      const name = event.detail?.name;
      if (name && name !== "sudo") discover(name, true);
    };
    viewport?.addEventListener("resize", fitKeyboard);
    window.addEventListener("vk-open-terminal", open);
    window.addEventListener("vk-konami", konami);
    window.addEventListener("vk-egg", egg);
    return () => {
      viewport?.removeEventListener("resize", fitKeyboard);
      window.removeEventListener("vk-open-terminal", open);
      window.removeEventListener("vk-konami", konami);
      window.removeEventListener("vk-egg", egg);
    };
  }, []);

  useEffect(() => () => cancelTimers(), []);

  useEffect(() => {
    dialog.current.close();
    setEffect(null);
  }, [location.key]);

  useEffect(() => {
    body.current.scrollTop = body.current.scrollHeight;
  }, [lines]);

  function syncCursor(target) {
    const next = target.value;
    setCursorAt(Math.max(0, Math.min(target.selectionStart ?? next.length, next.length)));
  }

  function recall(step) {
    const entries = history.current;
    if (cursor.current === entries.length) draft.current = value;
    cursor.current = Math.max(0, Math.min(entries.length, cursor.current + step));
    const next = entries[cursor.current] ?? draft.current;
    setValue(next);
    setCursorAt(next.length);
    input.current.focus();
  }

  function submit(event) {
    event.preventDefault();
    const raw = value.trim();
    if (!raw) return;
    if (helpRun.current && raw.toLowerCase().replace(/\s+/g, " ") !== "clear") flushHelp();
    setValue("");
    setCursorAt(0);
    input.current.focus();
    history.current = [...history.current.slice(-99), raw];
    cursor.current = history.current.length;
    draft.current = "";
    const command = raw.toLowerCase().replace(/\s+/g, " ");
    const print = (...output) => setLines(prev => [...prev.slice(-300), `❯ ${raw}`, ...output]);
    const eggLines = name => {
      const found = discover(name);
      return found ? [`egg ${found.progress}`, ...(found.complete ? [ALL_FOUND] : [])] : [];
    };
    const close = () => dialog.current.close();
    const applyCover = kind => {
      document.documentElement.dataset.avatarCover = kind === "smile" ? "wink" : "mask";
      window.dispatchEvent(new Event("vk-avatar-cover"));
      print(`Cover → ${kind}. Only on your screen.`);
    };
    const openHire = () => {
      const url = destination(profile.bookingFixtureUrl || links.cal);
      if (!url) return print("Booking unavailable. Try contact.", ...eggLines("hire"));
      window.open(url, "_blank", "noopener,noreferrer");
      return print(
        <a href={url} target="_blank" rel="noreferrer">Opening calendar ↗</a>,
        profile.bookingFixtureUrl ? "Development calendar preview." : "Choose a time in the calendar.",
        ...eggLines("hire"),
      );
    };

    // The terminal is a browser-only simulation: every command is an allowlisted string.
    if (vimMode.current) {
      if ([":q", ":q!", ":wq", ":x", "exit", "logout", "quit"].includes(command)) return close();
      return print("E37: no write since last change. type :q to quit.");
    }

    if (command === "echo") return print("");
    if (command.startsWith("echo ")) return print(raw.replace(/^echo\s+/i, ""));

    if (command === "cd") return print("you're already where the fun is.");
    if (command === "cd .." || command === "cd /") return print("nope. you stay here with me.");
    const nav = command.match(/^(?:goto|cd)\s+(.+)$/);
    if (nav || (pages.includes(command) && !["projects", "resume", "contact"].includes(command))) {
      const page = (nav ? nav[1] : command).replace(/^\/+/, "").trim();
      if (!pages.includes(page)) return print(`goto: no such page: ${page}. Try: ${pages.join(", ")}`);
      print(`Opening ${page}…`);
      close();
      return navigate(page === "home" ? "/" : `/${page}`);
    }

    if (command === "sudo" || command.startsWith("sudo ")) {
      const rest = command.slice(5);
      if (!rest) return print("usage: sudo <command>. go on, i'm listening.");
      if (rest === "smile" || rest === "batman") return applyCover(rest);
      if (/^rm\s+-rf\b/.test(rest)) return print(
        "removing /node_modules ...",
        "removing /home/visitor/side-projects ...",
        "removing /usr/bin/coffee ...",
        "...",
        "relax. nothing was deleted.",
        "please never run that on a real server.",
      );
      if (rest === "make me a sandwich") return print("okay.");
      if (["su", "-i", "-s"].includes(rest)) return print("nice try. root is reserved for coffee.");
      if (rest === "hire") return openHire();
      if (rest === "login" || rest.startsWith("login ")) return print("owner login is disabled in this simulated shell.", "no credentials are requested or stored here.");
      if (rest === "logout" || rest === "logout --owner") return print("no owner session to log out of.");
      return print("visitor is not in the sudoers file.", "this incident will be reported.");
    }

    const cat = command.match(/^cat(?: (.*))?$/);
    if (cat) {
      const file = cat[1]?.trim();
      if (!file) return print("cat: give me a file. try ls");
      if (file === "about.txt") return print(...about);
      if (file === "contact.txt") return print(...channels(["email", "github", "linkedin", "leetcode", "cal"]), "Contact page: goto contact");
      if (file === ".secrets.txt") return print("There are six easter eggs on this site.", "One needs an old arcade sequence. One is hiding in the footer.");
      if (file === "resume.pdf") return print("That's a binary file. Try: resume");
      return print(`cat: ${file}: no such file`);
    }

    if (command === "ls") return print(files);
    if (/^ls -(?:a|la|al)$/.test(command)) return print(`.  ..  .secrets.txt  ${files}`);
    if (command === "ls projects" || command === "ls projects/") return print(projects.map(p => p.name).join("  ") || "No projects yet.");
    if (command === "rm" || command.startsWith("rm ")) return print("rm: permission denied. you'd need sudo for that.");
    if (command === "logout --owner") return print("no owner session to log out of.");

    switch (command) {
      case "help":
        setLines(prev => [...prev.slice(-300), `❯ ${raw}`]);
        printHelp(help);
        return;
      case "whoami": return print("visitor — exploring this portfolio.");
      case "pwd": return print("/home/visitor");
      case "date": return print(new Date().toString());
      case "smile":
      case "batman": return applyCover(command);
      case "about": return print(...about);
      case "contact": return print(...channels(["email", "linkedin", "cal"]), "Contact page: goto contact");
      case "neofetch": {
        const stack = profile.skills.flatMap(group => group.items).slice(0, 6);
        return print(identity.name, identity.role, ...[identity.location, identity.status, stack.join(" · ")].filter(Boolean));
      }
      case "socials": return print(...channels(["email", "github", "linkedin", "leetcode", "npm", "x", "trailblazer", "website"]));
      case "projects": return projects.length
        ? print(...projects.slice(0, 8).map(p => `${p.name} — ${p.description || p.tagline}`), "Archive: goto projects")
        : print("No projects yet.");
      case "resume": {
        const url = destination(profile.resume.url);
        if (!url) return print("PDF unavailable. Try goto resume.");
        window.open(url, "_blank", "noopener,noreferrer");
        return print(<a href={url} target="_blank" rel="noreferrer">Opening resume.pdf ↗</a>);
      }
      case "hire": return openHire();
      case "matrix":
      case "roll":
      case "konami": {
        const messages = { matrix: "Signal acquired. Green rain incoming.", roll: "One full turn. Back to level.", konami: "Pixel swarm incoming. +30 lives." };
        return print(messages[command], ...eggLines(command));
      }
      case "history":
        return print(...history.current.slice(0, -1).slice(-30).map((entry, index) => `${index + 1}  ${entry}`));
      case "git": return print(GIT_LOG[0], GIT_LOG[1], GIT_LOG[3]);
      case "vim":
      case "vi":
        vimMode.current = true;
        return print("~ vim (simulated). nothing to edit here. type :q to quit.");
      case "emacs": return print("this is a vim household.");
      case "ping": return print("pong.");
      case "coffee":
        print("brewing ...");
        return later(400, () => setLines(prev => [...prev.slice(-300), "☕ done. you've earned it."]));
      case "clear":
        cancelTimers();
        return setLines([]);
      case "exit":
      case "quit":
      case "logout": return close();
      default: return print(`zsh: command not found: ${command.split(" ")[0]}. Type help.`);
    }
  }

  return (
    <>
      {effect && <TerminalEffect key={effect.id} effect={effect} setEffect={setEffect} />}
      <dialog ref={dialog} className="terminal-backdrop" aria-label="Portfolio terminal"
        onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}
        onKeyDown={event => {
          if (event.key !== "Tab") return;
          const items = [...event.currentTarget.querySelectorAll("button, input, a[href]")]
            .filter(el => !el.disabled && el.tabIndex >= 0 && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0);
          if (!items.length) return;
          const first = items[0], last = items[items.length - 1], active = document.activeElement;
          if (event.shiftKey && (active === first || !event.currentTarget.contains(active))) { event.preventDefault(); last.focus(); }
          else if (!event.shiftKey && (active === last || !event.currentTarget.contains(active))) { event.preventDefault(); first.focus(); }
        }}
        onClose={event => {
          if (event.currentTarget.open) return;
          setEffect(null);
          setValue("");
          setCursorAt(0);
          vimMode.current = false;
          cursor.current = history.current.length;
          cancelTimers();
        }}>
        <div className="terminal-window">
          <div className="terminal-head">
            <span className="terminal-dots">
              <button type="button" className="terminal-dot dot-red" aria-label="Close terminal" onClick={() => dialog.current.close()} />
              <span className="terminal-dot dot-yellow" aria-hidden="true" />
              <span className="terminal-dot dot-green" aria-hidden="true" />
            </span>
            <span className="terminal-title">visitor@{identity.name.split(" ")[0].toLowerCase()} — zsh</span>
            <span className="terminal-head-right">
              {effect && <button type="button" className="terminal-stop-effect" onClick={() => { setEffect(null); input.current.focus(); }}>Stop effect</button>}
              <span className="terminal-hint">esc to close</span>
            </span>
          </div>
          <div className="terminal-body" ref={body} onClick={event => {
            if (event.target.closest("a,button") || !window.getSelection().isCollapsed) return;
            input.current.focus();
          }}>
            <div role="log" aria-label="Terminal output">
              {lines.map((line, index) => {
                const kind = terminalLineKind(line);
                return (
                  <p key={index} className={`terminal-line terminal-line-${kind}`}>
                    {kind === "command" ? <><span className="terminal-command-prompt">❯</span> {line.slice(2)}</> : line}
                  </p>
                );
              })}
            </div>
            <form className="terminal-form" onSubmit={submit}>
              <span className="terminal-prompt-mark" aria-hidden="true">❯</span>
              <span className="terminal-input-wrap">
                <input ref={input} value={value} onChange={event => { setValue(event.target.value); syncCursor(event.target); }}
                  onSelect={event => syncCursor(event.currentTarget)}
                  onKeyUp={event => syncCursor(event.currentTarget)}
                  onClick={event => syncCursor(event.currentTarget)}
                  onKeyDown={event => {
                    if (event.nativeEvent.isComposing || !["ArrowUp", "ArrowDown"].includes(event.key)) return;
                    event.preventDefault();
                    recall(event.key === "ArrowUp" ? -1 : 1);
                  }}
                  aria-label="Terminal input" enterKeyHint="send" autoComplete="off" maxLength={1024}
                  autoCapitalize="off" autoCorrect="off" spellCheck={false} />
                <span className="terminal-block-cursor" aria-hidden="true" style={{ "--cursor-col": cursorAt }} />
              </span>
              <button type="button" aria-label="Previous command" onClick={() => recall(-1)}><ArrowUp size={17} /></button>
              <button type="button" aria-label="Next command" onClick={() => recall(1)}><ArrowDown size={17} /></button>
              <button type="submit" aria-label="Run command"><CornerDownLeft size={17} /></button>
            </form>
          </div>
        </div>
      </dialog>
    </>
  );
}
