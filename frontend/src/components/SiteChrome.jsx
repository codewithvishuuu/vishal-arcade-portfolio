import { useEffect, useId, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Folder,
  House,
  MessageSquareText,
  PenLine,
  FileText,
  ArrowUpRight,
} from "lucide-react";
import PixelBanner from "./PixelBanner.jsx";
import VKAvatar from "./VKAvatar.jsx";
import { CommandButton, ThemeToggle, BackButton, Clock } from "./Controls.jsx";
import { StickerButton } from "./PixelSticker.jsx";
import { GitHubIcon, LinkedInIcon, XIcon, MailIcon, LeetCodeIcon, TrailblazerIcon } from "./BrandIcons.jsx";
import Reveal from "./Reveal.jsx";
import profile from "../data/profile.js";
import { play } from "../lib/sound.js";

const INDEX_LINKS = [
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "opensource", label: "Open Source" },
  { id: "skills", label: "Skills" },
  { id: "blogs", label: "Blog" },
  { id: "highlights", label: "Highlights" },
].filter(({ id }) => id === "experience" ? profile.experience.length
  : id === "projects" ? profile.projects.length
  : id === "skills" ? profile.skills.some(group => group.items.length)
  : true);

const PAGE_LINKS = [
  { to: "/projects", label: "Projects" },
  { to: "/shenanigans", label: "Shenanigans" },
  { to: "/blogs", label: "Blogs" },
  { to: "/guestbook", label: "GuestBook" },
  { to: "/resume", label: "Resume" },
];

/** Fixed edge stickers advance on the same 700px scroll cadence as the reference. */
function SectionStickers() {
  const { pathname } = useLocation();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (pathname !== "/") {
      return;
    }
    const compute = () => {
      const atFooter = window.scrollY > 0
        && document.documentElement.scrollHeight - window.scrollY - window.innerHeight < 140;
      setIndex(atFooter ? 6 : Math.floor(window.scrollY / 700));
    };
    compute();
    window.addEventListener("scroll", compute, { passive: true });
    window.addEventListener("resize", compute);
    return () => {
      window.removeEventListener("scroll", compute);
      window.removeEventListener("resize", compute);
    };
  }, [pathname]);

  if (pathname !== "/") return null;

  return (
    <div className="stickers">
      <StickerButton index={index + 1} side="left" />
      <StickerButton index={index} side="right" />
    </div>
  );
}

export function SiteChrome({ children, onOpenCommand }) {
  return (
    <div className="site">
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="site-rails" aria-hidden="true">
        <span className="rail rail-left" />
        <span className="rail rail-right" />
        <span className="rule rule-banner" />
        <span className="rule rule-header" />
        <span className="junction junction-a" />
        <span className="junction junction-b" />
        <span className="junction junction-c" />
        <span className="junction junction-d" />
      </div>
      <div className="site-column">
        {children}
      </div>
      <NavRail />
      <MobileNav />
      <SectionStickers />
      <div className="mobile-command">
        <CommandButton onClick={onOpenCommand} />
      </div>
    </div>
  );
}

function useStatusTime(timezone) {
  const [label, setLabel] = useState(null);
  useEffect(() => {
    if (!timezone) return undefined;
    let formatter;
    try {
      formatter = new Intl.DateTimeFormat("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
        timeZoneName: "short",
        timeZone: timezone,
      });
    } catch {
      return undefined;
    }
    const update = () => {
      const parts = formatter.formatToParts(new Date());
      const zone = parts.find((part) => part.type === "timeZoneName")?.value;
      const time = parts.filter((part) => part.type !== "timeZoneName").map((part) => part.value).join("").trim().toLowerCase();
      setLabel({ time, zone });
    };
    update();
    const timer = setInterval(update, 30000);
    return () => clearInterval(timer);
  }, [timezone]);
  return label;
}

function ClockIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" strokeLinecap="round" />
    </svg>
  );
}

const AVATAR_REVEAL_MS = 640; // keep in sync with .avatar-reveal transition in styles.css

export function Masthead({ profile, onOpenCommand }) {
  const [revealed, setRevealed] = useState(false);
  const [hintRevealed, setHintRevealed] = useState(false);
  const [cover, setCover] = useState(() => document.documentElement.dataset.avatarCover || "default");
  const [statusOpen, setStatusOpen] = useState(false);
  const statusId = useId();
  const wrapRef = useRef(null);
  useEffect(() => {
    const changeCover = () => {
      setCover(document.documentElement.dataset.avatarCover);
      setRevealed(false);
      setHintRevealed(false);
    };
    window.addEventListener("vk-avatar-cover", changeCover);
    return () => window.removeEventListener("vk-avatar-cover", changeCover);
  }, []);

  // Browsers can keep :focus-visible after a pointer click that follows keyboard use; track the last input so the ring stays keyboard-only.
  useEffect(() => {
    const onKey = (event) => {
      if (!event.metaKey && !event.ctrlKey && !event.altKey) document.documentElement.dataset.focusInput = "keyboard";
    };
    const onPointer = () => { document.documentElement.dataset.focusInput = "pointer"; };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onPointer, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onPointer, true);
    };
  }, []);

  // Hint copy waits for the geometric transition to finish before switching.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setHintRevealed(revealed);
      return undefined;
    }
    const timer = window.setTimeout(() => setHintRevealed(revealed), AVATAR_REVEAL_MS);
    return () => window.clearTimeout(timer);
  }, [revealed]);

  const hasPhoto = Boolean(profile.identity.avatar);
  const statusText = profile.identity.status || "";
  const timeLabel = useStatusTime(statusText ? profile.identity.timezone : "");
  const statusLocation = [timeLabel?.zone, profile.identity.location].filter(Boolean).join(" · ");

  useEffect(() => {
    if (!statusOpen) return undefined;
    const onKey = (event) => { if (event.key === "Escape") setStatusOpen(false); };
    const onDown = (event) => { if (!wrapRef.current?.contains(event.target)) setStatusOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [statusOpen]);

  const cycle = () => {
    setRevealed((value) => !value);
    play("avatar");
  };
  return (
    <header className="masthead">
      <div className="masthead-inner">
        <div className="identity-block">
          <div
            className="avatar-wrap"
            ref={wrapRef}
            onPointerEnter={(event) => { if (statusText && event.pointerType === "mouse") setStatusOpen(true); }}
            onPointerDown={(event) => { if (statusText && event.pointerType === "touch") setStatusOpen(value => !value); }}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse" && !document.activeElement?.matches(":focus-visible")) setStatusOpen(false);
            }}
          >
            <button
              type="button"
              className="avatar-button"
              onClick={cycle}
              aria-label={revealed ? (cover === "default" ? "Show anime avatar" : "Show illustrated avatar") : hasPhoto ? "Reveal my photo" : "Reveal alternate pixel avatar"}
              aria-pressed={revealed}
              aria-describedby={statusOpen && statusText ? statusId : undefined}
              onFocus={(event) => { if (statusText && event.currentTarget.matches(":focus-visible")) setStatusOpen(true); }}
              onBlur={() => setStatusOpen(false)}
            >
              <span className="avatar-frame">
                <span className="avatar-cover">
                  {profile.identity.avatarAnime && cover === "default"
                    ? <img src={profile.identity.avatarAnime} width="82" height="82" alt="" draggable="false" fetchPriority="high" />
                    : <VKAvatar variant={cover} />}
                </span>
                <span className={`avatar-reveal${revealed ? " is-revealed" : ""}`} aria-hidden="true">
                  {hasPhoto ? <img className="avatar-portrait" src={profile.identity.avatar} width="82" height="82" alt="" draggable="false" decoding="async" /> : <VKAvatar variant="wink" />}
                </span>
              </span>
            </button>
            {statusOpen && statusText ? (
              <span className="status-popover" id={statusId} role="tooltip">
                <span className="status-pop-title">
                  <span className="status-pop-dot" aria-hidden="true" />
                  {statusText.toUpperCase()}
                </span>
                {timeLabel || statusLocation ? (
                  <span className="status-pop-pill">
                    <ClockIcon />
                    {timeLabel ? <strong>{timeLabel.time}</strong> : null}
                    {statusLocation ? <span>{statusLocation}</span> : null}
                  </span>
                ) : null}
              </span>
            ) : null}
            <span className="avatar-hint" aria-hidden="true" key={hintRevealed ? "back" : "reveal"}>
              <span>{hintRevealed ? "Back to anime?" : "Tap to reveal"}</span>
              <svg className="avatar-hint-arrow" viewBox="0 0 32 22" fill="none" aria-hidden="true">
                <path d="M2 17 C 9 7, 20 6, 29.5 12" />
                <path d="M24 12.6 L 29.5 12 L 26 17.4" />
              </svg>
            </span>
          </div>
          <div className="identity-copy">
            <h1>
              <span className="name-underline">
                {profile.identity.name}
                <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M2 5 C19 2.2 36 6.5 53 4.2 S82 5.5 98 2.8" fill="none" stroke="var(--accent)" strokeWidth="2.6" strokeLinecap="round" pathLength={100} />
                </svg>
              </span>
            </h1>
            <p>{profile.identity.role}</p>
          </div>
        </div>
        <div className="masthead-controls">
          <div className="masthead-controls-inner">
            <CommandButton onClick={onOpenCommand} />
            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
}

export function PageHeader({ title, subtitle, fallback = "/", backTo, onOpenCommand, bannerVariant = null, className = "", showClock = true }) {
  const navigate = useNavigate();
  const canGoBack = (window.history.state?.idx ?? 0) > 0;
  return (
    <>
      {bannerVariant ? (
        <PixelBanner variant={bannerVariant} />
      ) : (
        <div className="page-top">
          {showClock && <Clock className="page-clock" />}
        </div>
      )}
      <header className={`masthead page-masthead ${className}`}>
        <div className="masthead-inner">
          <div className="page-identity">
            <BackButton onClick={() => (backTo ? navigate(backTo) : canGoBack ? navigate(-1) : navigate(fallback))} />
            <div className="page-identity-copy">
              <h1>{title}</h1>
              {subtitle ? <p>{subtitle}</p> : null}
            </div>
          </div>
          <div className="masthead-controls">
            <div className="masthead-controls-inner">
              <CommandButton onClick={onOpenCommand} />
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>
    </>
  );
}

function useActiveSection(pathname) {
  const [active, setActive] = useState("experience");
  useEffect(() => {
    if (pathname !== "/") return undefined;
    const sections = INDEX_LINKS.map(({ id }) => document.getElementById(id)).filter(Boolean);
    if (!sections.length) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-25% 0px -60% 0px", threshold: 0 },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [pathname]);
  return active;
}

/* Figma-style inspect overlay for the desktop Index rail. Spring/tween constants mirror the reference. */
const INSPECT_MOVE = { k: 500, c: 40 };
const INSPECT_SCALE = { k: 500, c: 28 };
const INSPECT_ROTATE = { k: 300, c: 18 };
const INSPECT_BADGE_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

function inspectBezier(x1, y1, x2, y2) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sample = (t, a, b, c) => ((a * t + b) * t + c) * t;
  const slope = (t, a, b) => (3 * a * t + 2 * b) * t + cx;
  return (x) => {
    let t = x;
    for (let i = 0; i < 6; i++) {
      const dx = sample(t, ax, bx, cx) - x;
      const d = slope(t, ax, bx);
      if (Math.abs(d) < 1e-6) break;
      t = Math.max(0, Math.min(1, t - dx / d));
    }
    return sample(t, ay, by, cy);
  };
}

const INSPECT_SHOW_OPACITY = inspectBezier(0, 0, 0.58, 1);
const INSPECT_HIDE_SCALE = inspectBezier(0.4, 0, 1, 1);
const INSPECT_HIDE_OPACITY = inspectBezier(0.7, 0, 1, 1);
const INSPECT_BADGE_WIDTH = inspectBezier(0.22, 1, 0.36, 1);
const INSPECT_ROLL_FRAMES = [
  [{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(-100%)", opacity: 0 }],
  [{ transform: "translateY(100%)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 }],
];
const INSPECT_ROLL_OPTIONS = { duration: 400, easing: INSPECT_BADGE_EASE, fill: "forwards" };

const newInspectSpring = () => ({ pos: 0, target: 0, from: 0, t0: 0, vel: 0, mode: "static", cfg: INSPECT_MOVE });

function inspectSpringAt(spring, now) {
  if (spring.mode !== "spring") return { pos: spring.pos, vel: 0 };
  const { k, c } = spring.cfg;
  const w0 = Math.sqrt(k);
  const zeta = c / (2 * w0);
  const wd = w0 * Math.sqrt(1 - zeta * zeta);
  const dt = Math.max(0, (now - spring.t0) / 1000);
  const a = spring.from - spring.target;
  const b = (spring.vel + zeta * w0 * a) / wd;
  const decay = Math.exp(-zeta * w0 * dt);
  const cos = Math.cos(wd * dt);
  const sin = Math.sin(wd * dt);
  return {
    pos: spring.target + decay * (a * cos + b * sin),
    vel: decay * ((b * wd - zeta * w0 * a) * cos - (a * wd + zeta * w0 * b) * sin),
  };
}

function inspectSpringAdvance(spring, now) {
  if (spring.mode !== "spring") return false;
  const { pos, vel } = inspectSpringAt(spring, now);
  if ((Math.abs(pos - spring.target) <= 0.01 && Math.abs(vel) <= 2) || now - spring.t0 > 2000) {
    spring.pos = spring.target;
    spring.vel = 0;
    spring.mode = "static";
    return false;
  }
  spring.pos = pos;
  spring.vel = vel;
  return true;
}

function inspectSpringTo(spring, target, animate, now, cfg = spring.cfg) {
  const current = inspectSpringAt(spring, now);
  if (animate && (Math.abs(target - current.pos) > 0.001 || Math.abs(current.vel) > 0.001)) {
    spring.pos = current.pos;
    spring.vel = current.vel;
    spring.from = current.pos;
    spring.target = target;
    spring.t0 = now;
    spring.mode = "spring";
    spring.cfg = cfg;
    return;
  }
  spring.pos = target;
  spring.target = target;
  spring.from = target;
  spring.vel = 0;
  spring.mode = "static";
}

function newInspectState() {
  return {
    visible: false,
    selectedEl: null,
    lastHideAt: -Infinity,
    reduced: false,
    x: newInspectSpring(),
    y: newInspectSpring(),
    w: newInspectSpring(),
    h: newInspectSpring(),
    scale: newInspectSpring(),
    rot: 0,
    rotVel: 0,
    lastFrame: 0,
    opacity: 0,
    opacityTween: null,
    scaleTween: null,
    badgeWidth: 0,
    badgeAnim: null,
    badgeText: "0 × 0",
  };
}

function useNavInspect() {
  const navRef = useRef(null);
  const overlayRef = useRef(null);
  const badgeRef = useRef(null);
  const measureRef = useRef(null);
  const rollCurRef = useRef(null);
  const rollPrevRef = useRef(null);
  const stateRef = useRef(null);
  if (!stateRef.current) stateRef.current = newInspectState();
  const rafRef = useRef(0);
  const hideTimerRef = useRef(0);
  const tapTimerRef = useRef(0);
  const keyboardRef = useRef(true);
  const pointerTypeRef = useRef("keyboard");
  const hoverElRef = useRef(null);
  const focusElRef = useRef(null);

  const ensureLoop = () => {
    if (!rafRef.current) rafRef.current = requestAnimationFrame(frame);
  };

  const stepTween = (tween, now) => {
    const t = Math.min(1, Math.max(0, (now - tween.t0) / tween.dur));
    return {
      done: (now - tween.t0) / tween.dur >= 1,
      pos: tween.from + (tween.to - tween.from) * tween.ease(t),
    };
  };

  function applyStyles() {
    const s = stateRef.current;
    const overlay = overlayRef.current;
    if (overlay) {
      overlay.style.width = `${s.w.pos}px`;
      overlay.style.height = `${s.h.pos}px`;
      overlay.style.opacity = `${s.opacity}`;
      overlay.style.transform = `translate3d(${s.x.pos}px, ${s.y.pos}px, 0) rotate(${s.rot}deg) scale(${s.scale.pos})`;
    }
    const badge = badgeRef.current;
    if (badge) {
      badge.style.width = `${s.badgeWidth}px`;
      // Cancels the overlay's x translation so the badge stays just right of the rail.
      badge.style.left = `${(navRef.current?.offsetWidth ?? 87) + 7 - s.x.pos}px`;
    }
  }

  const frame = (now) => {
    rafRef.current = 0;
    const s = stateRef.current;
    let active = false;

    const xActive = inspectSpringAdvance(s.x, now);
    const yActive = inspectSpringAdvance(s.y, now);
    const wActive = inspectSpringAdvance(s.w, now);
    const hActive = inspectSpringAdvance(s.h, now);
    active = xActive || yActive || wActive || hActive;

    const scaleActive = inspectSpringAdvance(s.scale, now);
    if (scaleActive) active = true;
    if (s.scaleTween) {
      const step = stepTween(s.scaleTween, now);
      s.scale.pos = step.pos;
      if (step.done) s.scaleTween = null;
      else active = true;
    }
    if (s.opacityTween) {
      const step = stepTween(s.opacityTween, now);
      s.opacity = step.pos;
      if (step.done) s.opacityTween = null;
      else active = true;
    }
    if (s.badgeAnim) {
      const step = stepTween(s.badgeAnim, now);
      s.badgeWidth = step.pos;
      if (step.done) s.badgeAnim = null;
      else active = true;
    }

    const dt = s.lastFrame ? Math.min(0.05, Math.max(0, (now - s.lastFrame) / 1000)) : 1 / 60;
    s.lastFrame = now;
    if (s.reduced) {
      s.rot = 0;
      s.rotVel = 0;
    } else {
      const target = Math.max(-5, Math.min(5, (s.y.vel / 1500) * 5));
      const steps = Math.max(1, Math.ceil(dt / 0.008));
      const h = dt / steps;
      for (let i = 0; i < steps; i++) {
        const acc = INSPECT_ROTATE.k * (target - s.rot) - INSPECT_ROTATE.c * s.rotVel;
        s.rotVel += acc * h;
        s.rot += s.rotVel * h;
      }
      if (xActive || Math.abs(target) > 0.005 || Math.abs(s.rot) > 0.005 || Math.abs(s.rotVel) > 0.05) active = true;
      else {
        s.rot = 0;
        s.rotVel = 0;
      }
    }

    applyStyles();

    if (active) rafRef.current = requestAnimationFrame(frame);
    else s.lastFrame = 0;
  };

  const clearHideTimer = () => {
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = 0;
    }
  };

  const clearTapTimer = () => {
    if (tapTimerRef.current) {
      window.clearTimeout(tapTimerRef.current);
      tapTimerRef.current = 0;
    }
  };

  const startShow = (now) => {
    const s = stateRef.current;
    if (s.reduced) {
      s.scaleTween = null;
      s.scale.mode = "static";
      s.scale.pos = 1;
    } else {
      s.scaleTween = null;
      inspectSpringTo(s.scale, 1, true, now, INSPECT_SCALE);
    }
    s.opacityTween = { from: s.opacity, to: 1, t0: now, dur: 100, ease: INSPECT_SHOW_OPACITY };
    ensureLoop();
  };

  const startHide = (now) => {
    const s = stateRef.current;
    if (s.reduced) {
      s.scaleTween = null;
      s.scale.mode = "static";
      s.scale.pos = 1;
    } else {
      s.scale.mode = "static";
      s.scale.vel = 0;
      s.scaleTween = { from: s.scale.pos, to: 0, t0: now, dur: 180, ease: INSPECT_HIDE_SCALE };
    }
    s.opacityTween = { from: s.opacity, to: 0, t0: now, dur: 180, ease: INSPECT_HIDE_OPACITY };
    ensureLoop();
  };

  const hideNow = () => {
    const s = stateRef.current;
    clearHideTimer();
    if (!s.selectedEl && !s.visible) return;
    s.selectedEl = null;
    s.visible = false;
    s.lastHideAt = performance.now();
    startHide(s.lastHideAt);
  };

  const scheduleHide = (delay) => {
    clearHideTimer();
    hideTimerRef.current = window.setTimeout(() => {
      hideTimerRef.current = 0;
      hideNow();
    }, delay);
  };

  const findLink = (target) => {
    const nav = navRef.current;
    if (!(target instanceof Element) || !nav) return null;
    const link = target.closest(".nav-rail-link");
    return link && nav.contains(link) ? link : null;
  };

  const select = (link) => {
    const nav = navRef.current;
    if (!nav || !link) return;
    const s = stateRef.current;
    clearHideTimer();
    clearTapTimer();
    const now = performance.now();
    const roll = (s.selectedEl !== null || now - s.lastHideAt < 180) && !s.reduced;
    const linkRect = link.getBoundingClientRect();
    const navRect = nav.getBoundingClientRect();
    const width = link.offsetWidth;
    const height = link.offsetHeight;
    const targets = [
      [s.x, linkRect.left + linkRect.width / 2 - navRect.left - width / 2 - 4],
      [s.y, linkRect.top - navRect.top - 4],
      [s.w, width + 8],
      [s.h, height + 8],
    ];
    for (const [spring, value] of targets) inspectSpringTo(spring, value, roll, now, INSPECT_MOVE);

    const wasVisible = s.visible;
    s.visible = true;
    s.selectedEl = link;

    const text = `${Math.round(width)} × ${Math.round(height)}`;
    if (measureRef.current) measureRef.current.textContent = text;
    const targetBadgeWidth = measureRef.current ? measureRef.current.offsetWidth : 0;
    if (roll) {
      s.badgeAnim = { from: s.badgeWidth, to: targetBadgeWidth, t0: now, dur: 400, ease: INSPECT_BADGE_WIDTH };
    } else {
      s.badgeAnim = null;
      s.badgeWidth = targetBadgeWidth;
      if (badgeRef.current) badgeRef.current.style.width = `${targetBadgeWidth}px`;
    }

    const cur = rollCurRef.current;
    const prev = rollPrevRef.current;
    if (text !== s.badgeText && cur && prev) {
      for (const node of [cur, prev]) {
        for (const animation of node.getAnimations?.() ?? []) animation.cancel();
      }
      if (roll) {
        prev.textContent = s.badgeText;
        cur.textContent = text;
        prev.style.opacity = "";
        prev.style.transform = "";
        cur.style.opacity = "";
        cur.style.transform = "";
        const oldText = s.badgeText;
        const clearPrev = () => {
          if (prev.textContent !== oldText) return;
          prev.textContent = "";
          prev.style.opacity = "0";
          prev.style.transform = "none";
        };
        prev.animate(INSPECT_ROLL_FRAMES[0], INSPECT_ROLL_OPTIONS).finished.then(clearPrev).catch(() => {});
        cur.animate(INSPECT_ROLL_FRAMES[1], INSPECT_ROLL_OPTIONS);
      } else {
        prev.textContent = "";
        prev.style.opacity = "0";
        prev.style.transform = "none";
        cur.textContent = text;
        cur.style.opacity = "1";
        cur.style.transform = "none";
      }
      s.badgeText = text;
    }

    if (!roll) applyStyles();
    if (!wasVisible) startShow(now);
    else ensureLoop();
  };

  const scheduleTapHide = (link) => {
    clearTapTimer();
    tapTimerRef.current = window.setTimeout(() => {
      tapTimerRef.current = 0;
      if (stateRef.current.selectedEl === link) hideNow();
    }, 900);
  };

  const onPointerOver = (event) => {
    if (event.pointerType !== "mouse") return;
    const link = findLink(event.target);
    hoverElRef.current = link;
    if (!link) return;
    if (link !== stateRef.current.selectedEl) select(link);
    else clearHideTimer();
  };

  const onPointerOut = (event) => {
    if (event.pointerType !== "mouse") return;
    const nav = navRef.current;
    if (!nav) return;
    const related = event.relatedTarget;
    const inside = related instanceof Node && nav.contains(related);
    hoverElRef.current = inside ? findLink(related) : null;
    const s = stateRef.current;
    if (!s.selectedEl) return;
    if (!inside && focusElRef.current && s.selectedEl === focusElRef.current) return;
    scheduleHide(inside ? 300 : 90);
  };

  const onPointerDown = (event) => {
    keyboardRef.current = false;
    pointerTypeRef.current = event.pointerType || "mouse";
    if (event.pointerType === "mouse") return;
    const link = findLink(event.target);
    if (!link) return;
    focusElRef.current = null;
    clearTapTimer();
    if (link !== stateRef.current.selectedEl) select(link);
    else clearHideTimer();
  };

  const onClick = (event) => {
    const link = findLink(event.target);
    if (!link) return;
    if (link !== stateRef.current.selectedEl) select(link);
    else clearHideTimer();
    if (pointerTypeRef.current === "touch" || pointerTypeRef.current === "pen") scheduleTapHide(link);
  };

  const onFocus = (event) => {
    const link = findLink(event.target);
    if (!link || !keyboardRef.current) return;
    focusElRef.current = link;
    if (link !== stateRef.current.selectedEl) select(link);
    else clearHideTimer();
  };

  const onBlur = (event) => {
    const link = findLink(event.target);
    if (!link) return;
    if (focusElRef.current === link) focusElRef.current = null;
    const nav = navRef.current;
    if (event.relatedTarget instanceof Node && nav && nav.contains(event.relatedTarget)) return;
    if (stateRef.current.selectedEl === link && hoverElRef.current !== link) scheduleHide(90);
  };

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      const s = stateRef.current;
      s.reduced = mq.matches;
      if (s.reduced) {
        s.rot = 0;
        s.rotVel = 0;
        s.scaleTween = null;
        s.scale.mode = "static";
        s.scale.pos = 1;
      } else if (!s.visible) {
        s.scale.pos = 0;
      }
      ensureLoop();
    };
    sync();
    mq.addEventListener?.("change", sync);
    const onKeyDown = (event) => {
      if (event.key === "Tab" || event.key === "Enter" || event.key === " " || event.key.startsWith("Arrow")) {
        keyboardRef.current = true;
        pointerTypeRef.current = "keyboard";
      }
    };
    const onDocPointerDown = (event) => {
      const nav = navRef.current;
      if (!nav || (event.target instanceof Node && nav.contains(event.target))) return;
      const s = stateRef.current;
      if (s.selectedEl || s.visible) hideNow();
    };
    window.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("pointerdown", onDocPointerDown, true);
    return () => {
      mq.removeEventListener?.("change", sync);
      window.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("pointerdown", onDocPointerDown, true);
      clearHideTimer();
      clearTapTimer();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    };
  }, []);

  return {
    navRef,
    overlayRef,
    badgeRef,
    measureRef,
    rollCurRef,
    rollPrevRef,
    onPointerOver,
    onPointerOut,
    onPointerDown,
    onClick,
    onFocus,
    onBlur,
  };
}

function NavRailInner({ active }) {
  const inspect = useNavInspect();
  return (
    <nav
      ref={inspect.navRef}
      className="nav-rail"
      aria-label="Index and pages"
      onPointerOver={inspect.onPointerOver}
      onPointerOut={inspect.onPointerOut}
      onPointerDown={inspect.onPointerDown}
      onClick={inspect.onClick}
      onFocus={inspect.onFocus}
      onBlur={inspect.onBlur}
    >
      <h2>Index</h2>
      <span className="nav-rail-group">
        {INDEX_LINKS.map((link) => (
          <Link
            key={link.id}
            to={`/#${link.id}`}
            data-inspect="true"
            className={`nav-rail-link ${active === link.id ? "is-active" : ""}`}
          >
            <span className="nav-rail-tick" aria-hidden="true" />
            {link.label}
          </Link>
        ))}
      </span>
      <h2 className="nav-rail-heading-pages">Pages</h2>
      <span className="nav-rail-group">
        {PAGE_LINKS.map((link) => (
          <Link key={link.to} to={link.to} data-inspect="true" className="nav-rail-link">
            <span className="nav-rail-tick" aria-hidden="true" />
            {link.label}
          </Link>
        ))}
      </span>
      <div ref={inspect.overlayRef} aria-hidden="true" className="nav-inspect" style={{ opacity: 0, transform: "scale(0)" }}>
        <span className="nav-inspect-handle nav-inspect-handle-tl" />
        <span className="nav-inspect-handle nav-inspect-handle-tr" />
        <span className="nav-inspect-handle nav-inspect-handle-bl" />
        <span className="nav-inspect-handle nav-inspect-handle-br" />
        <span ref={inspect.badgeRef} className="nav-inspect-badge" style={{ width: 0 }}>
          <span ref={inspect.measureRef} className="nav-inspect-measure">
            0 × 0
          </span>
          <span ref={inspect.rollPrevRef} className="nav-inspect-roll" aria-hidden="true" />
          <span ref={inspect.rollCurRef} className="nav-inspect-roll" aria-hidden="true">
            0 × 0
          </span>
        </span>
      </div>
    </nav>
  );
}

export function NavRail() {
  const { pathname } = useLocation();
  const active = useActiveSection(pathname);
  if (pathname !== "/") return null;
  return <NavRailInner active={active} />;
}

const MOBILE_ITEMS = [
  { to: "/", label: "Home", icon: House, end: true },
  { to: "/projects", label: "Projects", icon: Folder },
  { to: "/blogs", label: "Blogs", icon: PenLine },
  { to: "/guestbook", label: "Guestbook", icon: MessageSquareText },
  { to: "/resume", label: "Resume", icon: FileText },
];

export function MobileNav() {
  const { pathname } = useLocation();
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    setHidden(false);
    lastY.current = window.scrollY;
  }, [pathname]);

  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        const delta = y - lastY.current;
        if (y < 24 || Math.abs(delta) > 4) {
          setHidden(y >= 24 && delta > 0);
          lastY.current = y;
        }
      });
    };
    const onFocusIn = () => setHidden(false);
    window.addEventListener("scroll", onScroll, { passive: true });
    const nav = document.querySelector(".mobile-nav");
    nav?.addEventListener("focusin", onFocusIn);
    return () => {
      window.removeEventListener("scroll", onScroll);
      nav?.removeEventListener("focusin", onFocusIn);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <nav className={`mobile-nav${hidden ? " is-hidden" : ""}`} aria-label="Primary">
      {MOBILE_ITEMS.map((item) => {
        const active = item.end
          ? pathname === "/"
          : pathname === item.to || pathname.startsWith(`${item.to}/`);
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={`mobile-nav-item ${active ? "is-active" : ""}`}
            aria-label={item.label}
          >
            <Icon size={18} strokeWidth={1.7} aria-hidden="true" />
            {active ? <span>{item.label}</span> : null}
          </NavLink>
        );
      })}
    </nav>
  );
}

import FooterGlobe from "./FooterGlobe.jsx";
import GlobeSigners from "./GlobeSigners.jsx";
import VisitorsPill from "./VisitorsPill.jsx";
import CoffeeButton from "./CoffeeButton.jsx";
import integrations from "../data/integrations.js";
import { useGuestbookFooter } from "../lib/guestbook.js";

const GLOBE_WORDS = ["ping!", "pong", "hello?", "beep"];

export function Footer({ profile }) {
  const { pathname } = useLocation();
  const links = [
    profile.links.github && { href: profile.links.github, label: "GitHub", icon: GitHubIcon },
    profile.links.leetcode && { href: profile.links.leetcode, label: "LeetCode", icon: LeetCodeIcon },
    profile.links.linkedin && { href: profile.links.linkedin, label: "LinkedIn", icon: LinkedInIcon },
    profile.links.trailblazer && { href: profile.links.trailblazer, label: "Trailblazer", icon: TrailblazerIcon },
    profile.links.email && { href: `mailto:${profile.links.email}`, label: "Email", icon: MailIcon },
    profile.links.x && { href: profile.links.x, label: "X", icon: XIcon },
  ].filter(Boolean).slice(0, 5);
  const footerRef = useRef(null);
  const live = useGuestbookFooter(footerRef);
  const signers = live?.signers ?? profile.guestbook?.recentSigners ?? [];
  const visitors = live?.visitors ?? profile.guestbook?.visitors ?? null;
  const [pings, setPings] = useState([]);
  const pingSeq = useRef(0);
  const commitClicks = useRef([]);
  const tapCommit = () => {
    const now = Date.now();
    commitClicks.current = [...commitClicks.current.filter(at => now - at < 2500), now];
    if (commitClicks.current.length >= 5) {
      commitClicks.current = [];
      window.dispatchEvent(new CustomEvent("vk-egg", { detail: { name: "commit" } }));
    }
  };
  const pingGlobe = event => {
    if (event.target.closest("a,button")) return;
    const box = event.currentTarget.getBoundingClientRect();
    const id = ++pingSeq.current;
    setPings(list => [...list.slice(-4), {
      id,
      x: event.clientX - box.left,
      y: event.clientY - box.top,
      word: GLOBE_WORDS[id % GLOBE_WORDS.length],
    }]);
    window.setTimeout(() => setPings(list => list.filter(ping => ping.id !== id)), 1400);
  };

  const blogQuote = ["/blogs", "/shenanigans"].includes(pathname) && profile.blogQuote ? profile.blogQuote : null;
  const quote = blogQuote || { text: profile.quote, author: profile.identity.name };
  const callContent = (
    <>
      <span className="footer-call-avatar" aria-hidden="true">
        <img className="footer-call-photo" src={profile.identity.avatar} width="22" height="22" alt="" draggable="false" loading="lazy" decoding="async" />
        <span className="footer-call-dot" />
      </span>
      Book a call
    </>
  );

  return (
    <footer ref={footerRef} className="site-footer">
      <FooterRules />
      <Reveal>
        <figure className="blog-quote">
          <blockquote>&ldquo;{quote.text}&rdquo;</blockquote>
          <figcaption>~ {quote.author}</figcaption>
        </figure>
      </Reveal>
      <FooterRules />

      <div className="footer-call-row">
        {integrations.booking.live && integrations.booking.url ? (
          <a className="footer-call" href={integrations.booking.url} target="_blank" rel="noreferrer">
            {callContent}
          </a>
        ) : (
          <Link className="footer-call" to="/contact">{callContent}</Link>
        )}
      </div>

      <div className="footer-connect">
        <div className="footer-connect-copy">
          <h2>{profile.footerLine}</h2>
          {profile.links.email ? (
            <a className="footer-email" href={`mailto:${profile.links.email}`}>
              <MailIcon size={16} aria-hidden="true" />
              {profile.links.email}
            </a>
          ) : null}
        </div>
        <div className="footer-socials">
          {links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              target={link.href.startsWith("mailto:") ? undefined : "_blank"}
              rel="noreferrer"
              aria-label={link.label}
              title={link.label}
            >
              <link.icon aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>

      {integrations.coffee.url ? (
        <>
          <FooterRules />
          <div className="footer-coffee-row">
            <CoffeeButton integration={integrations.coffee} />
          </div>
        </>
      ) : null}

      <div className="footer-bottom">
        <p className="footer-copyright">
          © 2026 {profile.identity.name} · <span className="commit-chip" data-egg="commit" onClick={tapCommit}>git <span className="tk-kw">commit</span> -m <span className="tk-str">&quot;still building&quot;</span></span>
        </p>
        <button
          type="button"
          className="footer-terminal"
          aria-haspopup="dialog"
          onClick={event => {
            event.currentTarget.focus({ preventScroll: true });
            window.dispatchEvent(new CustomEvent("vk-open-terminal"));
          }}
          title="Open the simulated terminal"
        >
          <span className="terminal-prompt">❯</span>
          <span className="terminal-hint-desktop">know your way around a shell? type</span>
          <kbd className="terminal-chip terminal-hint-desktop">sudo</kbd>
          <span className="terminal-hint-desktop">anywhere</span>
          <span className="terminal-hint-mobile">know your way around a shell? tap to try</span>
          <span className="terminal-cursor" aria-hidden="true" />
        </button>
      </div>

      <FooterRules />
      <div className="footer-globe-wrap" onClick={pingGlobe}>
        <FooterGlobe />
        <div className="footer-globe-glow" aria-hidden="true">
          <span className="aurora-a" />
          <span className="aurora-b" />
        </div>
        <GlobeSigners signers={signers.slice(0, 8)} />
        <div className="footer-globe-fade" aria-hidden="true" />
        {pings.map(ping => (
          <span key={ping.id} className="globe-ping" style={{ left: ping.x, top: ping.y }} aria-hidden="true">
            {ping.word}
          </span>
        ))}
        <VisitorsPill visitors={visitors} />
      </div>
    </footer>
  );
}

function FooterRules() {
  return (
    <div className="footer-rules" aria-hidden="true">
      {[0, 1].map(i => <div className="footer-rule" key={i}><span /></div>)}
    </div>
  );
}

function RevealQuote({ quote }) {
  return (
    <blockquote className="footer-quote">
      <span className="quote-mark" aria-hidden="true">“</span>
      <p>{quote}</p>
      <span className="quote-mark quote-mark-end" aria-hidden="true">”</span>
    </blockquote>
  );
}
