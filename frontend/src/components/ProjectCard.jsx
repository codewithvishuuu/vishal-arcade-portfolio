import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, ImageIcon, Pin } from "lucide-react";

/**
 * Decorative artwork revealed behind the preview on hover. Each project
 * gets its own pattern type (waves / sunburst / rings), tinted by hue.
 */
function ProjectHoverArt({ hue = 210, pattern }) {
  const kind = pattern || (Math.abs(Math.round(hue)) % 3 === 0 ? "waves" : Math.abs(Math.round(hue)) % 3 === 1 ? "sunburst" : "rings");
  const c1 = `hsl(${hue} 55% 32%)`;
  const c2 = `hsl(${(hue + 35) % 360} 62% 48%)`;
  const c3 = `hsl(${hue + 70} 45% 62%)`;
  const dark = `hsl(${hue} 38% 10%)`;
  let inner = null;
  if (kind === "sunburst") {
    const rays = [];
    const cx = 128;
    const cy = -46;
    const cols = [c2, c3, "#e8dcc0", "#22304a", "#d9483b", c1];
    for (let i = 0; i < 18; i++) {
      const a1 = ((-95 + i * 10) * Math.PI) / 180;
      const a2 = (((-95 + i * 10 + 10) * Math.PI) / 180);
      const r = 340;
      rays.push(
        <path
          key={i}
          d={`M ${cx} ${cy} L ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)} L ${cx + r * Math.cos(a2)} ${cy + r * Math.sin(a2)} Z`}
          fill={cols[i % cols.length]}
        />,
      );
    }
    inner = rays;
  } else if (kind === "rings") {
    const rings = [];
    const cols = [c1, c2, c3, "#e8dcc0"];
    for (let i = 0; i < 9; i++) {
      rings.push(
        <circle key={i} cx={72} cy={36} r={14 + i * 17} fill="none" stroke={cols[i % cols.length]} strokeWidth={10} />,
      );
    }
    inner = rings;
  } else {
    const rows = [];
    const waveColors = [dark, c1, c3, `hsl(${hue} 45% 18%)`, c2];
    for (let r = 0; r < 9; r++) {
      const y = 8 + r * 21;
      const amp = 6 + (r % 3) * 2;
      let d = `M -10 ${y}`;
      for (let x = -10; x <= 267; x += 28) {
        d += ` q 14 ${x % 56 < 28 ? -amp : amp} 28 0`;
      }
      rows.push(<path key={r} d={d} fill="none" stroke={waveColors[r % waveColors.length]} strokeWidth={9} />);
    }
    inner = rows;
  }
  return (
    <svg viewBox="0 0 257 183" preserveAspectRatio="none" aria-hidden="true">
      <rect width="257" height="183" fill={dark} />
      {inner}
    </svg>
  );
}

export function StatusBadge({ status }) {
  const tone = status === "Live" ? "live" : "neutral";
  return (
    <span className={`status-badge tone-${tone}`}>
      <span aria-hidden="true" />
      {status}
    </span>
  );
}

export default function ProjectCard({ project }) {
  const mediaRef = useRef(null);
  const isLive = Boolean(project.liveUrl);
  const hasRepo = Boolean(project.repoUrl);
  const detailTo = `/projects/${project.id}`;
  const overlayLabel = isLive ? "Open live" : hasRepo ? "View code" : "View project";
  const overlay = (
    <>
      <span className="project-overlay-label" aria-hidden="true">{overlayLabel}</span>
      <span className="project-overlay-wrap" aria-hidden="true">
        <span className="project-overlay-circle">
          <ArrowUpRight size={18} />
        </span>
      </span>
    </>
  );

  // Overlay action: Open Live (has liveUrl), View Code (repo-only), or View project
  const overlayAction = isLive ? (
    <a
      className="project-overlay-action"
      href={project.liveUrl || "/"}
      target="_blank"
      rel="noreferrer"
      aria-label={`Open live ${project.name}`}
    >
      {overlay}
    </a>
  ) : hasRepo ? (
    <a
      className="project-overlay-action"
      href={project.repoUrl}
      target="_blank"
      rel="noreferrer"
      aria-label={`View ${project.name} code on GitHub`}
    >
      {overlay}
    </a>
  ) : (
    <Link className="project-overlay-action" to={detailTo} aria-label={`View ${project.name} project`}>
      {overlay}
    </Link>
  );

  useEffect(() => {
    const media = mediaRef.current;
    if (!media || !window.matchMedia("(hover: none)").matches || !("IntersectionObserver" in window)) return;
    const threshold = 0.4;
    const observer = new IntersectionObserver(
      ([entry]) => media.toggleAttribute("data-revealed", entry.isIntersecting && entry.intersectionRatio >= threshold),
      { threshold, rootMargin: "-30% 0px -30% 0px" },
    );
    observer.observe(media);
    return () => observer.disconnect();
  }, []);

  return (
    <article className="project-card">
      <div ref={mediaRef} className={`project-media ${project.image ? "" : "is-empty"}`}>
        <Link className="project-preview-link" to={detailTo} aria-label={`Open ${project.name} details`}>
          <span className="project-frame" aria-hidden="true">
            {project.hoverArt ? (
              <img src={project.hoverArt} alt="" />
            ) : (
              <ProjectHoverArt hue={project.hue ?? 210} pattern={project.hoverPattern} />
            )}
            <span className="project-overlay-darkness" />
          </span>
          <span className="project-preview">
            {project.image ? (
              <img src={project.image} alt={project.imageAlt || project.name || "Project preview"} loading="lazy" decoding="async" />
            ) : (
              <span
                className="media-placeholder"
                style={
                  project.hue
                    ? { background: `linear-gradient(135deg, hsl(${project.hue} 45% 22%), hsl(${project.hue + 40} 55% 12%))` }
                    : undefined
                }
              >
                <ImageIcon size={20} strokeWidth={1.5} aria-hidden="true" />
                <span>{project.name}</span>
              </span>
            )}
          </span>
        </Link>
        {overlayAction}
        {project.pinned ? (
          <span className="project-pin" aria-label="Pinned project" title="Pinned project">
            <Pin size={11} aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <div className="project-body">
        <div className="project-title-row">
          <Link className="project-title-link" to={detailTo}><h3>{project.name}</h3></Link>
          {project.status ? <StatusBadge status={project.status} /> : null}
        </div>
        <p>{project.description}</p>
        {project.stack?.length ? (
          <ul className="chip-row chip-row-small">
            {project.stack.slice(0, 4).map((tag) => (
              <li key={tag} className="chip chip-static">{tag}</li>
            ))}
            {project.stack.length > 4 ? <li className="chip chip-static">+{project.stack.length - 4}</li> : null}
          </ul>
        ) : null}
        <Link className="project-link" to={detailTo}>
          View Project <ArrowUpRight size={12} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
