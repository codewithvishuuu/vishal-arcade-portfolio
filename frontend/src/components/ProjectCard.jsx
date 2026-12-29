import { Fragment, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, ImageIcon, ShoppingBag } from "lucide-react";
import SkillIcon from "./SkillIcon.jsx";

const SKILL_ALIASES = { "Tailwind CSS": "Tailwind" };

function fallbackPalette(hue) {
  const h = ((Math.round(hue) % 360) + 360) % 360;
  return [
    `hsl(${h} 42% 12%)`,
    `hsl(${h} 82% 56%)`,
    `hsl(${(h + 42) % 360} 85% 64%)`,
    `hsl(${(h + 180) % 360} 70% 56%)`,
    `hsl(${(h + 305) % 360} 78% 78%)`,
  ];
}

/**
 * Decorative artwork revealed behind the preview on hover/focus. Each project
 * picks its own pattern and five-colour palette.
 */
function ProjectHoverArt({ hue = 210, pattern, palette }) {
  const colors = palette?.length >= 5 ? palette : fallbackPalette(hue);
  const [bg, c1, c2, c3, c4, c5 = c4, c6 = c3] = colors;
  const kind = pattern || ["waves", "sunburst", "rings"][Math.abs(Math.round(hue)) % 3];
  let inner;

  if (kind === "sunburst") {
    const rays = [];
    const cx = 160;
    const cy = 248;
    const step = Math.PI / 14;
    for (let i = 0; i < 14; i += 1) {
      const a1 = Math.PI + i * step;
      const a2 = a1 + step;
      rays.push(
        <path
          key={i}
          d={`M ${cx} ${cy} L ${cx + 360 * Math.cos(a1)} ${cy + 360 * Math.sin(a1)} L ${cx + 360 * Math.cos(a2)} ${cy + 360 * Math.sin(a2)} Z`}
          fill={[c1, c2, c3, c4][i % 4]}
        />,
      );
    }
    rays.push(<circle key="hub" cx={cx} cy={cy} r="46" fill={bg} stroke={c1} strokeWidth="8" />);
    rays.push(<circle key="hub-ring" cx={cx} cy={cy} r="72" fill="none" stroke={c2} strokeWidth="4" opacity="0.75" />);
    inner = rays;
  } else if (kind === "rings") {
    const rings = [];
    for (let i = 0; i < 9; i += 1) {
      rings.push(
        <circle key={i} cx="230" cy="104" r={22 + i * 26} fill="none" stroke={[c1, c2, c3, c4][i % 4]} strokeWidth="13" />,
      );
    }
    rings.push(<circle key="dot-a" cx="44" cy="44" r="20" fill={c2} />);
    rings.push(<circle key="dot-b" cx="86" cy="176" r="12" fill={c1} />);
    inner = rings;
  } else if (kind === "radar") {
    const items = [];
    for (let i = 1; i <= 5; i += 1) {
      items.push(
        <circle key={`r${i}`} cx="160" cy="100" r={i * 26} fill="none" stroke={[c1, c2, c3][i % 3]} strokeWidth={i === 5 ? 3 : 6} opacity="0.9" />,
      );
    }
    items.push(<line key="h" x1="0" y1="100" x2="320" y2="100" stroke={c3} strokeWidth="2" opacity="0.8" />);
    items.push(<line key="v" x1="160" y1="0" x2="160" y2="200" stroke={c3} strokeWidth="2" opacity="0.8" />);
    items.push(<path key="sweep" d="M 160 100 L 266 100 A 106 106 0 0 0 235 25 Z" fill={c1} opacity="0.28" />);
    items.push(<circle key="dot-a" cx="82" cy="62" r="6" fill={c4} />);
    items.push(<circle key="dot-b" cx="204" cy="146" r="4" fill={c4} />);
    items.push(<circle key="dot-c" cx="234" cy="62" r="5" fill={c2} />);
    inner = items;
  } else if (kind === "checks") {
    const tiles = [];
    const cellW = 64;
    const cellH = 50;
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 5; col += 1) {
        const x = col * cellW;
        const y = row * cellH;
        const idx = row * 5 + col;
        if ((row + col) % 2 === 0) {
          tiles.push(<rect key={`r${idx}`} x={x} y={y} width={cellW} height={cellH} fill={idx % 4 === 0 ? c1 : c2} />);
        }
        const shape = idx % 4;
        if (shape === 0) {
          tiles.push(<circle key={`c${idx}`} cx={x + cellW / 2} cy={y + cellH / 2} r="17" fill={c3} />);
        } else if (shape === 1) {
          tiles.push(<path key={`p${idx}`} d={`M ${x + cellW} ${y} L ${x + cellW} ${y + cellH} L ${x} ${y + cellH} Z`} fill={c4} />);
        } else if (shape === 2) {
          tiles.push(<circle key={`c${idx}`} cx={x + cellW / 2} cy={y + cellH / 2} r="11" fill={bg} />);
        }
      }
    }
    inner = tiles;
  } else if (kind === "ribbons") {
    inner = (
      <>
        <path d="M-20 22 C 46 4 96 44 166 32 S 272 6 340 28 L340 68 C 272 44 220 76 158 66 S 48 38 -20 64 Z" fill={c2} />
        <path d="M-20 54 C 48 26 104 84 182 60 S 284 20 340 48 L340 86 C 288 62 232 100 166 90 S 52 68 -20 94 Z" fill={c1} />
        <path d="M-20 86 C 54 116 118 72 194 102 S 294 128 340 98 L340 128 C 292 150 236 130 170 122 S 66 144 -20 118 Z" fill={c3} />
        <path d="M-20 110 C 56 138 112 114 190 134 S 288 152 340 124 L340 142 C 290 162 232 150 166 146 S 58 162 -20 136 Z" fill={c4} />
        <path d="M-20 140 C 58 162 118 140 196 160 S 294 178 340 152 L340 174 C 292 190 224 176 162 172 S 62 186 -20 166 Z" fill={c5} />
        <path d="M-20 168 C 48 186 104 160 176 178 S 272 196 340 170 L340 200 L-20 200 Z" fill={c6} opacity="0.5" />
        <path d="M-20 70 C 60 42 110 94 190 72 S 286 40 340 66" fill="none" stroke={c4} strokeWidth="2.5" opacity="0.85" />
        <path d="M-20 124 C 64 150 122 116 198 138 S 292 156 340 132" fill="none" stroke={c6} strokeWidth="2" opacity="0.8" />
        <path d="M-20 38 C 68 74 126 22 206 54 S 286 80 340 46" fill="none" stroke={c5} strokeWidth="2" opacity="0.65" />
      </>
    );
  } else if (kind === "grid") {
    const items = [
      <rect key="floor" x="0" y="118" width="320" height="82" fill={bg} />,
      <circle key="sun" cx="160" cy="78" r="46" fill={c2} />,
      <rect key="horizon" x="0" y="118" width="320" height="3" fill={c1} />,
    ];
    [[28, 28], [70, 58], [118, 24], [208, 34], [262, 22], [292, 62], [46, 88]].forEach(([x, y], i) => {
      items.push(<circle key={`star${i}`} cx={x} cy={y} r={i % 3 === 0 ? 2 : 1.4} fill={c3} opacity="0.85" />);
    });
    [0, 1, 2, 3].forEach((i) => {
      items.push(<rect key={`cut${i}`} x="112" y={86 + i * 8} width="96" height={2.5 + i} fill={bg} />);
    });
    for (let i = -5; i <= 15; i += 1) {
      items.push(
        <line key={`v${i}`} x1="160" y1="118" x2={160 + i * 48} y2="200" stroke={i % 2 === 0 ? c1 : c4} strokeWidth="2" opacity="0.8" />,
      );
    }
    [126, 136, 148, 162, 178, 196].forEach((y, i) => {
      items.push(<line key={`h${i}`} x1="0" y1={y} x2="320" y2={y} stroke={i % 2 ? c3 : c1} strokeWidth={1.5 + i * 0.25} opacity="0.85" />);
    });
    inner = items;
  } else if (kind === "stripes") {
    const bands = [c1, bg, c2, bg, c4, bg, c3, bg];
    inner = (
      <>
        {bands.map((fill, i) => (
          <rect key={`b${i}`} x={i * 40} y="0" width="40" height="200" fill={fill} />
        ))}
        <circle cx="76" cy="62" r="20" fill={c1} stroke="#111111" strokeWidth="3" />
        <circle cx="238" cy="96" r="58" fill={bg} stroke="#111111" strokeWidth="3" />
        <path d="M 180 96 A 58 58 0 0 1 238 38 L 238 96 Z" fill="#111111" />
        <rect x="0" y="164" width="320" height="8" fill="#111111" />
      </>
    );
  } else {
    const rows = [];
    for (let r = 0; r < 7; r += 1) {
      const y = 16 + r * 28;
      const amp = 7 + (r % 3) * 3;
      let d = `M -20 ${y}`;
      for (let x = -20; x <= 320; x += 40) d += ` q 10 ${-amp} 20 0 q 10 ${amp} 20 0`;
      rows.push(
        <path key={r} d={d} fill="none" stroke={[c1, c2, c3, c4][r % 4]} strokeWidth="12" strokeLinecap="round" />,
      );
    }
    inner = rows;
  }

  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <rect width="320" height="200" fill={bg} />
      {inner}
    </svg>
  );
}

function VelourMini() {
  return (
    <span className="project-mini project-mini-velour" aria-hidden="true">
      <span className="mini-head">
        <ShoppingBag size={11} strokeWidth={2} aria-hidden="true" />
        <span className="mini-title">Bag</span>
        <span className="mini-ready"><span className="mini-ready-dot" />Ready</span>
      </span>
      <span className="mini-velour-body">
        <span className="mini-row"><span className="mini-swatch" /><span className="mini-bar" /></span>
        <span className="mini-row"><span className="mini-swatch" /><span className="mini-bar mini-bar-short" /></span>
      </span>
      <span className="mini-paypal">PayPal</span>
    </span>
  );
}

function PoliteMini() {
  return (
    <span className="project-mini project-mini-fan project-mini-polite" aria-hidden="true">
      {[1, 2, 3].map((n) => (
        <span key={n} className={`fan-card polite-card polite-card-${n}`}>
          <span className="polite-dot" />
          <span className="polite-bar" />
          <span className="polite-bar polite-bar-short" />
        </span>
      ))}
    </span>
  );
}

function EditorialMini() {
  return (
    <span className="project-mini project-mini-fan project-mini-editorial" aria-hidden="true">
      <span className="fan-card ed-card ed-card-1">
        <span className="ed-aa">Aa</span>
        <span className="ed-hairline" />
      </span>
      <span className="fan-card ed-card ed-card-2">
        <span className="ed-grid"><span /><span /><span /><span /></span>
      </span>
      <span className="fan-card ed-card ed-card-3">
        <span className="ed-circle" />
        <span className="ed-rule" />
        <span className="ed-rule ed-rule-short" />
      </span>
    </span>
  );
}

function ProjectMiniWidget({ id }) {
  if (id === "velour") return <VelourMini />;
  if (id === "polite-chaos-motionlab") return <PoliteMini />;
  if (id === "editorial-studio") return <EditorialMini />;
  return null;
}

export function StatusBadge({ status }) {
  const live = status === "Live";
  return (
    <span className={`status-badge tone-${live ? "live" : "open"}`}>
      {live ? <span className="status-dot" aria-hidden="true" /> : null}
      {status}
    </span>
  );
}

export default function ProjectCard({ project }) {
  const mediaRef = useRef(null);
  const isLive = Boolean(project.liveUrl);
  const status = project.status || (isLive ? "Live" : "Open Source");
  const detailTo = `/projects/${project.id}`;
  const iconStack = project.cardStack?.icons ?? project.stack?.slice(0, 3) ?? [];
  const pillStack = project.cardStack?.pills ?? project.stack?.slice(3, 5) ?? [];
  const overlay = (
    <>
      <span className="project-hover-open" aria-hidden="true">OPEN LIVE</span>
      <span className="project-hover-center" aria-hidden="true">
        <span className="project-hover-stack">
          <span className="project-hover-halo" />
          <span className="project-hover-halo project-hover-halo-delay" />
          <span className="project-hover-action">
            <ArrowUpRight size={19} strokeWidth={2} aria-hidden="true" />
          </span>
        </span>
      </span>
      <ProjectMiniWidget id={project.id} />
    </>
  );

  const overlayAction = (
    <Link className="project-overlay-action" to={detailTo} aria-label={`Open ${project.name} details`}>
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
              <ProjectHoverArt hue={project.hue ?? 210} pattern={project.hoverPattern} palette={project.palette} />
            )}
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
      </div>
      <div className="project-body">
        <div className="project-title-row">
          <Link className="project-title-link" to={detailTo}><h3>{project.name}</h3></Link>
          {status ? <StatusBadge status={status} /> : null}
        </div>
        <p>{project.description}</p>
        <div className="project-footer">
          {project.stack?.length ? (
            <div className="project-stack">
              <span className="sr-only">Tech stack: {project.stack.join(", ")}</span>
              <span className="project-tech-icons">
                {iconStack.map((tag) => (
                  <span key={tag} className="project-tech-icon" tabIndex={0} aria-label={tag}>
                    <SkillIcon name={SKILL_ALIASES[tag] || tag} />
                    <span className="project-tech-tooltip" role="tooltip">{tag}</span>
                  </span>
                ))}
              </span>
              {pillStack.length ? (
                <span className="project-tech-pills">
                  {pillStack.map((tag) => (
                    <span key={tag} className="project-tech-pill">{tag}</span>
                  ))}
                </span>
              ) : null}
            </div>
          ) : <span />}
          <Link className="project-link" to={detailTo}>
            View Project <ArrowUpRight className="project-link-arrow" size={12} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

function ProjectRowRule({ className = "" }) {
  return (
    <div className={`project-row-rule ${className}`.trim()} aria-hidden="true">
      <span />
      <span />
      <span />
    </div>
  );
}

export function ProjectGrid({ projects }) {
  const rows = [];
  for (let i = 0; i < projects.length; i += 2) rows.push(projects.slice(i, i + 2));
  return (
    <div className="project-rows">
      {rows.map((row, index) => (
        <Fragment key={index}>
          {index > 0 ? <ProjectRowRule /> : null}
          <div className="project-grid">
            {row.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        </Fragment>
      ))}
      {rows.length ? <ProjectRowRule className="project-row-rule-last" /> : null}
    </div>
  );
}
