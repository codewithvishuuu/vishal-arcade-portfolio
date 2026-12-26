import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

export default function EmptyState({
  icon: Icon,
  title,
  body,
  actionLabel,
  actionTo,
  actionHref,
  compact = false,
  children,
}) {
  return (
    <div className={`empty-state ${compact ? "empty-state-compact" : ""}`}>
      <div className="empty-pixel" aria-hidden="true">
        <span className="empty-pixel-corner tl" />
        <span className="empty-pixel-corner tr" />
        <span className="empty-pixel-corner bl" />
        <span className="empty-pixel-corner br" />
        {Icon ? <Icon size={18} strokeWidth={1.7} /> : <span className="empty-pixel-dot" />}
      </div>
      <div className="empty-copy">
        <h3>{title}</h3>
        {body ? <p>{body}</p> : null}
        {children}
        {actionTo ? (
          <Link className="text-link" to={actionTo}>
            {actionLabel} <ArrowUpRight size={12} aria-hidden="true" />
          </Link>
        ) : null}
        {actionHref ? (
          <a className="text-link" href={actionHref} target="_blank" rel="noreferrer">
            {actionLabel} <ArrowUpRight size={12} aria-hidden="true" />
          </a>
        ) : null}
      </div>
    </div>
  );
}
