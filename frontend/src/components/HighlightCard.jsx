import { ArrowUpRight, ExternalLink, Hash } from "lucide-react";

const HUES = [210, 265, 24, 150, 330, 190];

export default function HighlightCard({ item, index = 0, featured = false, duplicate = false, archive = false }) {
  const hue = item.hue ?? HUES[index % HUES.length];
  const url = URL.canParse(item.href) ? new URL(item.href) : null;
  const linked = url?.protocol === "https:" && (!item.featured || item.verified === true);
  const linkProps = linked ? { href: url.href, target: "_blank", rel: "noopener noreferrer" } : {};
  const description = item.description || item.detail;
  if (featured) {
    const status = item.status || item.label || "Featured";
    const metric = item.value == null ? "" : String(item.value).replace(/^#/, "");
    return (
      <article className="highlight-feature">
        {metric && <span className="feature-watermark" aria-hidden="true">{metric}</span>}
        <div className="feature-body">
          <div className="feature-top">
            <div className="feature-heading">
              <p className="feature-label"><span className="feature-dot" aria-hidden="true" />{status}</p>
              <h3>{item.title}</h3>
              {item.date && <p className="feature-date">{item.date}</p>}
            </div>
            {metric && (
              <div className="feature-metric">
                <p className="feature-number"><span aria-hidden="true">#</span>{metric}{item.metricLabel && <em>{item.metricLabel}</em>}</p>
                {item.badge && <p className="feature-badge">{item.badge}</p>}
              </div>
            )}
          </div>
          {description && <p className="feature-description">{description}</p>}
          {(linked || item.project) && (
            <div className="feature-footer">
              {linked && <a className="feature-link" {...linkProps}><ExternalLink size={14} aria-hidden="true" /> VIEW_POST</a>}
              {item.project && <span className="feature-project"><Hash size={12} aria-hidden="true" />{item.project}</span>}
            </div>
          )}
        </div>
      </article>
    );
  }
  const Tag = linked ? "a" : "article";
  return (
    <Tag className="highlight-card-v2" {...linkProps} aria-hidden={duplicate || undefined} tabIndex={duplicate && linked ? -1 : undefined}>
      <div className="highlight-card-shell">
        <div className="highlight-media">
          {item.image ? (
            <img src={item.image} alt={item.imageAlt || item.title} loading="lazy" decoding="async" />
          ) : (
            <span
              className="highlight-media-fallback"
              style={{
                background: `linear-gradient(150deg, hsl(${hue} 50% 26%), hsl(${(hue + 36) % 360} 55% 12%))`,
              }}
              aria-hidden="true"
            >
              <strong>{item.value || item.label}</strong>
            </span>
          )}
        </div>
        <div className="highlight-sep" aria-hidden="true" />
        <div className="highlight-info">
          <div className="highlight-info-row">
            <span className="highlight-chip">{item.label}</span>
            <span className="highlight-meta">
              {archive && <span className="highlight-index">{String(index + 1).padStart(2, "0")}</span>}
              {linked && <ArrowUpRight className="highlight-arrow" size={14} aria-hidden="true" />}
            </span>
          </div>
          <h3>{item.title}</h3>
        </div>
      </div>
    </Tag>
  );
}
