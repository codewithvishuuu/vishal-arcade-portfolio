import { useEffect, useId, useLayoutEffect, useRef } from "react";
import { MapPin } from "lucide-react";
import VKAvatar from "./VKAvatar.jsx";

/*
 * Social link with an accessible hover/focus preview popover.
 * Preview data is optional and comes from profile.socials; when a platform
 * has no data the button renders as a plain link (no popover).
 */

function Avatar({ data, size = 44, className = "" }) {
  const src = data?.avatar;
  return (
    <span className={`social-pop-avatar ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      {src ? <img src={src} alt="" /> : <VKAvatar />}
    </span>
  );
}

function Meta({ icon: Icon, children }) {
  return (
    <span className="social-pop-meta">
      <Icon size={12} aria-hidden="true" />
      {children}
    </span>
  );
}

function SocialPreview({ platform, data, name }) {
  if (!data) return null;
  if (platform === "github") {
    return (
      <>
        <span className="social-pop-head">
          <Avatar data={data} />
          <span>
            <span className="social-pop-name">{data.name || name}</span>
            <span className="social-pop-user">{data.username ? `@${data.username.replace(/^@/, "")}` : ""}</span>
          </span>
        </span>
        {data.bio ? <span className="social-pop-bio">{data.bio}</span> : null}
        {data.location ? <Meta icon={MapPin}>{data.location}</Meta> : null}
      </>
    );
  }
  if (platform === "leetcode") {
    return (
      <>
        <span className="social-pop-band" aria-hidden="true" />
        <span className="social-pop-head social-pop-overlap">
          <Avatar data={data} />
          <span>
            <span className="social-pop-name">{data.name || name}</span>
            <span className="social-pop-user">{data.username ? `u/${data.username.replace(/^u\//, "")}` : ""}</span>
          </span>
        </span>
        {data.bio ? <span className="social-pop-bio">{data.bio}</span> : null}
        {[data.totalSolved, data.easy, data.medium, data.hard].some((value) => value != null) ? (
          <>
            <span className="social-pop-divider" aria-hidden="true" />
            <span className="social-pop-stats">
              {data.totalSolved != null ? <span><strong>{data.totalSolved}</strong> Solved</span> : null}
              {data.easy != null ? <span><strong>{data.easy}</strong> Easy</span> : null}
              {data.medium != null ? <span><strong>{data.medium}</strong> Medium</span> : null}
              {data.hard != null ? <span><strong>{data.hard}</strong> Hard</span> : null}
            </span>
          </>
        ) : null}
      </>
    );
  }
  if (platform === "linkedin") {
    return (
      <>
        <span className="social-pop-cover" aria-hidden="true" />
        <span className="social-pop-head social-pop-overlap-lg">
          <Avatar data={data} size={56} />
          <span>
            <span className="social-pop-name">{data.name || name}</span>
            <span className="social-pop-user">{data.username ? `in/${data.username.replace(/^in\//, "")}` : ""}</span>
          </span>
        </span>
        {data.headline ? <span className="social-pop-bio">{data.headline}</span> : null}
        {data.location ? <Meta icon={MapPin}>{data.location}</Meta> : null}
      </>
    );
  }
  if (platform === "npm") {
    return (
      <>
        <span className="social-pop-band" aria-hidden="true" />
        <span className="social-pop-head social-pop-overlap">
          <Avatar data={data} />
          <span>
            <span className="social-pop-name">{data.name || name}</span>
            {data.username ? <span className="social-pop-user">~{data.username.replace(/^~/, "")}</span> : null}
          </span>
        </span>
        {data.packages?.length ? (
          <span className="social-pop-bio">Open-source packages: {data.packages.join(", ")}.</span>
        ) : data.bio ? (
          <span className="social-pop-bio">{data.bio}</span>
        ) : null}
        {data.packageCount != null || data.downloads ? (
          <>
            <span className="social-pop-divider" aria-hidden="true" />
            <span className="social-pop-stats">
              {data.packageCount != null ? <span><strong>{data.packageCount}</strong> Packages</span> : null}
              {data.downloads ? <span><strong>{data.downloads}</strong> Downloads</span> : null}
            </span>
          </>
        ) : null}
      </>
    );
  }
  if (platform === "trailblazer") {
    return (
      <>
        <span className="social-pop-band" aria-hidden="true" />
        <span className="social-pop-head social-pop-overlap">
          <Avatar data={data} />
          <span>
            <span className="social-pop-name">{data.name || name}</span>
            <span className="social-pop-user">{data.username ? `trailblazer/${data.username.replace(/^trailblazer\//, "")}` : ""}</span>
          </span>
        </span>
        {data.bio ? <span className="social-pop-bio">{data.bio}</span> : null}
      </>
    );
  }
  if (platform === "discord" || platform === "devto") {
    return (
      <>
        <span className="social-pop-band" aria-hidden="true" />
        <span className="social-pop-head social-pop-overlap">
          <Avatar data={data} />
          <span>
            <span className="social-pop-name">{data.name || name}</span>
            {data.username ? <span className="social-pop-user">@{data.username.replace(/^@/, "")}</span> : null}
          </span>
        </span>
        {data.bio ? <span className="social-pop-bio">{data.bio}</span> : null}
      </>
    );
  }
  return null;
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
      const gap = 10;
      const left = viewport?.offsetLeft ?? 0;
      const top = viewport?.offsetTop ?? 0;
      const right = left + (viewport?.width ?? document.documentElement.clientWidth);
      const bottom = top + (viewport?.height ?? window.innerHeight);
      const centeredLeft = anchor.left + (anchor.width - pop.offsetWidth) / 2;
      const fittedLeft = Math.max(left + pad, Math.min(centeredLeft, right - pad - pop.offsetWidth));
      const below = bottom - anchor.bottom - gap - pad;
      const above = anchor.top - top - gap - pad;
      const flip = below < pop.scrollHeight + 2 && above > below;
      pop.dataset.placement = flip ? "above" : "below";
      pop.style.marginLeft = `${fittedLeft - centeredLeft}px`;
      pop.style.maxHeight = `${Math.max(0, flip ? above : below)}px`;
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
          className={`social-pop${platform === "linkedin" ? " has-cover" : ""}`}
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
