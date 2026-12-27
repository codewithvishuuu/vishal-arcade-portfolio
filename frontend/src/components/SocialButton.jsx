import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

/*
 * Social link with an accessible hover/focus preview popover.
 * Preview data is optional and comes from profile.socials; when a platform
 * has no data the button renders as a plain link (no popover).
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
  if (platform === "resume") return data?.path || "";
  const username = (data?.username || "").replace(/^@/, "");
  if (!username) return "";
  if (platform === "linkedin") return `in/${username.replace(/^in\//, "")}`;
  if (platform === "leetcode") return `u/${username.replace(/^u\//, "")}`;
  if (platform === "trailblazer") return username.replace(/^trailblazer\//, "");
  return `@${username}`;
}

function SocialPreview({ platform, data, name }) {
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
    : platform === "resume"
      ? data.subtitle || data.bio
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

export default function SocialButton({ platform, href, label, Icon, preview, activePreview, setActivePreview }) {
  const disabled = !href;
  const open = !disabled && activePreview === platform && Boolean(preview);
  const popId = useId();
  const wrapRef = useRef(null);
  const popRef = useRef(null);
  const closeTimer = useRef(null);
  const pointerType = useRef("");

  const close = () => setActivePreview((current) => current === platform ? null : current);
  const show = () => {
    clearTimeout(closeTimer.current);
    if (!disabled && preview) setActivePreview(platform);
  };
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setActivePreview(null);
    };
    const onOutside = (event) => {
      if (!wrapRef.current.contains(event.target)) setActivePreview(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onOutside);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onOutside);
    };
  }, [open, setActivePreview]);

  useLayoutEffect(() => {
    if (!open) return undefined;
    const pop = popRef.current;
    const viewport = window.visualViewport;
    const place = () => {
      const anchor = wrapRef.current.getBoundingClientRect();
      const pad = 12;
      const left = viewport?.offsetLeft ?? 0;
      const right = left + (viewport?.width ?? document.documentElement.clientWidth);
      const centeredLeft = anchor.left + (anchor.width - pop.offsetWidth) / 2;
      const fittedLeft = Math.max(left + pad, Math.min(centeredLeft, right - pad - pop.offsetWidth));
      // Every social popover opens below its button; only horizontal clamping is needed.
      pop.dataset.placement = "below";
      pop.style.marginLeft = `${fittedLeft - centeredLeft}px`;
    };
    place();
    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
    viewport?.addEventListener("resize", place);
    viewport?.addEventListener("scroll", place);
    return () => {
      window.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
      viewport?.removeEventListener("resize", place);
      viewport?.removeEventListener("scroll", place);
    };
  }, [open]);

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
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") show();
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "touch" && !wrapRef.current.querySelector(":focus-visible")) {
          clearTimeout(closeTimer.current);
          closeTimer.current = setTimeout(close, 120);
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
          aria-describedby={open ? popId : undefined}
          onFocus={(event) => {
            if (event.currentTarget.matches(":focus-visible")) show();
          }}
          onBlur={close}
          onPointerDown={(event) => { pointerType.current = event.pointerType; }}
          onClick={onClick}
        >
          {content}
        </a>
      )}
      {open && preview ? (
        <span
          className="social-pop"
          id={popId}
          role="tooltip"
          ref={popRef}
        >
          <SocialPreview platform={platform} data={preview} name={label} />
        </span>
      ) : null}
    </span>
  );
}
