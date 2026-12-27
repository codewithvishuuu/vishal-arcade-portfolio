import { useEffect, useLayoutEffect, useRef, useState } from "react";

/*
 * Social links with one shared, animated hover/focus preview popover.
 * Preview data comes from profile.socials; buttons without preview data
 * render as plain links.
 */

function Avatar({ data, size = 44, className = "" }) {
  const src = data?.avatar || "/avatars/portrait.webp";
  return (
    <span className={`social-pop-avatar ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      <img src={src} alt="" />
    </span>
  );
}

function previewHandle(platform, data) {
  const username = (data?.username || "").replace(/^@/, "");
  if (!username) return "";
  if (platform === "linkedin") return `in/${username.replace(/^in\//, "")}`;
  if (platform === "leetcode") return `u/${username.replace(/^u\//, "")}`;
  if (platform === "trailblazer") return username.replace(/^trailblazer\//, "");
  return `@${username}`;
}

function SocialPreview({ platform, data, name, onMediaLoad }) {
  const [shotFailed, setShotFailed] = useState(false);
  useEffect(() => { setShotFailed(false); }, [data?.screenshot]);
  if (!data) return null;
  const handle = previewHandle(platform, data);
  if (data.screenshot && !shotFailed) {
    return (
      <span className="social-shot">
        <span className="social-shot-frame">
          <img
            src={data.screenshot}
            alt=""
            loading="lazy"
            decoding="async"
            draggable="false"
            onLoad={onMediaLoad}
            onError={() => setShotFailed(true)}
          />
        </span>
        <span className="social-shot-foot">
          <strong>{name}</strong>
          {handle ? <span>&nbsp;· {handle}</span> : null}
        </span>
      </span>
    );
  }
  const description = platform === "linkedin"
    ? data.headline || data.bio
    : data.bio || data.headline || data.subtitle;
  return (
    <>
      <span className="social-pop-banner" aria-hidden="true" />
      <span className="social-pop-body">
        <Avatar data={data} size={64} className="social-pop-portrait" />
        <span className="social-pop-name">{data.name || name}</span>
        {handle ? <span className="social-pop-user">{handle}</span> : null}
        {description ? <span className="social-pop-bio">{description}</span> : null}
      </span>
    </>
  );
}

export function SocialPreviewPopover({ platform, socials, anchorRef, setActivePreview, previewId }) {
  const [currentPlatform, setCurrentPlatform] = useState(null);
  const [previousPlatform, setPreviousPlatform] = useState(null);
  const [cardHeight, setCardHeight] = useState(0);
  const [measureRevision, setMeasureRevision] = useState(0);
  const [gliding, setGliding] = useState(false);
  const [position, setPosition] = useState({ x: 0, arrow: 136 });
  const popRef = useRef(null);
  const contentRef = useRef(null);
  const wasOpenRef = useRef(false);

  useLayoutEffect(() => {
    if (!platform || platform === currentPlatform) return;
    if (currentPlatform) setPreviousPlatform(currentPlatform);
    setCurrentPlatform(platform);
  }, [platform, currentPlatform]);

  useLayoutEffect(() => {
    const isOpen = Boolean(platform);
    if (isOpen && wasOpenRef.current && platform !== currentPlatform) {
      setGliding(true);
    } else if (!isOpen) {
      setGliding(false);
    }
    wasOpenRef.current = isOpen;
  }, [platform, currentPlatform]);

  useEffect(() => {
    if (!gliding) return undefined;
    const timer = window.setTimeout(() => setGliding(false), 460);
    return () => window.clearTimeout(timer);
  }, [gliding, platform]);

  useEffect(() => {
    if (!previousPlatform) return undefined;
    const timer = window.setTimeout(() => setPreviousPlatform(null), 220);
    return () => window.clearTimeout(timer);
  }, [previousPlatform]);

  useLayoutEffect(() => {
    const node = contentRef.current;
    if (!node) return undefined;
    const measure = () => {
      const next = Math.ceil(node.scrollHeight) + 2;
      setCardHeight((current) => (Math.abs(current - next) < 0.5 ? current : next));
    };
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(node);
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [currentPlatform, measureRevision]);

  useLayoutEffect(() => {
    if (!platform) return undefined;
    const place = () => {
      const anchor = anchorRef.current;
      const pop = popRef.current;
      if (!anchor || !pop) return;
      const target = anchor.querySelector(`[data-social-platform="${platform}"]`);
      if (!target) return;
      const anchorRect = anchor.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const viewport = window.visualViewport;
      const vLeft = viewport?.offsetLeft ?? 0;
      const vWidth = viewport?.width ?? document.documentElement.clientWidth;
      const pad = 12;
      const popWidth = pop.offsetWidth;
      const center = targetRect.left + targetRect.width / 2;
      const leftViewport = Math.max(vLeft + pad, Math.min(center - popWidth / 2, vLeft + vWidth - pad - popWidth));
      const next = {
        x: Math.round((leftViewport - anchorRect.left) * 100) / 100,
        arrow: Math.round(Math.max(20, Math.min(center - leftViewport, popWidth - 20)) * 100) / 100,
      };
      setPosition((current) => (
        current.x === next.x && current.arrow === next.arrow ? current : next
      ));
    };
    place();
    const viewport = window.visualViewport;
    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
    viewport?.addEventListener("resize", place);
    viewport?.addEventListener("scroll", place);
    const observer = typeof ResizeObserver !== "undefined" && anchorRef.current
      ? new ResizeObserver(place)
      : null;
    if (observer) observer.observe(anchorRef.current);
    return () => {
      window.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
      viewport?.removeEventListener("resize", place);
      viewport?.removeEventListener("scroll", place);
      observer?.disconnect();
    };
  }, [platform, anchorRef]);

  useEffect(() => {
    if (!platform) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setActivePreview(null);
    };
    const onDown = (event) => {
      if (anchorRef.current && !anchorRef.current.contains(event.target)) setActivePreview(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [platform, anchorRef, setActivePreview]);

  const currentSocial = socials.find((social) => social.platform === currentPlatform) || null;
  const previousSocial = socials.find((social) => social.platform === previousPlatform) || null;
  const open = Boolean(platform);

  return (
    <span
      ref={popRef}
      id={previewId}
      className={`social-pop${open ? " is-open" : ""}${gliding ? " is-gliding" : ""}`}
      role="tooltip"
      aria-hidden={!open}
      style={{
        "--pop-x": `${position.x}px`,
        "--arrow-x": `${position.arrow}px`,
      }}
    >
      <span className="social-pop-inner">
        <span className="social-pop-arrow" aria-hidden="true" />
        <span className="social-pop-card" style={cardHeight ? { height: `${cardHeight}px` } : undefined}>
          {previousSocial?.preview ? (
            <span className="social-pop-content is-leaving" aria-hidden="true">
              <SocialPreview platform={previousSocial.platform} data={previousSocial.preview} name={previousSocial.label} />
            </span>
          ) : null}
          {currentSocial?.preview ? (
            <span key={currentPlatform} className="social-pop-content is-current" ref={contentRef}>
              <SocialPreview
                platform={currentSocial.platform}
                data={currentSocial.preview}
                name={currentSocial.label}
                onMediaLoad={() => setMeasureRevision((value) => value + 1)}
              />
            </span>
          ) : null}
        </span>
      </span>
    </span>
  );
}

export default function SocialButton({
  platform,
  href,
  label,
  Icon,
  preview,
  activePreview,
  setActivePreview,
  previewId,
}) {
  const disabled = !href;
  const open = !disabled && activePreview === platform && Boolean(preview);
  const wrapRef = useRef(null);
  const closeTimer = useRef(null);
  const pointerType = useRef("");

  const close = () => setActivePreview((current) => current === platform ? null : current);
  const scheduleClose = () => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(close, 120);
  };
  const show = () => {
    window.clearTimeout(closeTimer.current);
    if (!disabled && preview) setActivePreview(platform);
  };
  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const onClick = (event) => {
    const touch = event.detail > 0 && pointerType.current === "touch";
    if (preview && touch && !open) {
      event.preventDefault();
      show();
    }
  };

  const content = (
    <>
      <span className="social-pill-bg" aria-hidden="true">
        <span className="social-pill-tint" />
        <span className="social-pill-highlight" />
        <span className="social-pill-shade" />
        <span className="social-pill-sheen" />
      </span>
      <span className="social-pill-label">
        <Icon size={14} aria-hidden="true" />
        {label}
      </span>
    </>
  );

  return (
    <span
      className="social-wrap"
      ref={wrapRef}
      data-social-platform={platform}
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") show();
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "touch" && !wrapRef.current?.querySelector(":focus-visible")) {
          scheduleClose();
        }
      }}
    >
      {disabled ? (
        <button
          type="button"
          className="social-button"
          disabled
          aria-label={`${label} profile link coming soon`}
          title={`${label} profile link coming soon`}
        >
          {content}
        </button>
      ) : (
        <a
          className="social-button"
          href={href}
          target={href.startsWith("/") || href.startsWith("mailto:") ? undefined : "_blank"}
          rel={href.startsWith("/") ? undefined : "noreferrer"}
          aria-describedby={open ? previewId : undefined}
          onFocus={(event) => {
            if (event.currentTarget.matches(":focus-visible")) show();
          }}
          onBlur={scheduleClose}
          onPointerDown={(event) => { pointerType.current = event.pointerType; }}
          onClick={onClick}
        >
          {content}
        </a>
      )}
    </span>
  );
}
