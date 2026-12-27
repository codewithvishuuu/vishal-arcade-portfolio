import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { GitMerge, GitPullRequest, GitPullRequestClosed } from "lucide-react";
import { GitHubIcon } from "./BrandIcons.jsx";

const TABS = [
  { id: "merged", label: "Merged" },
  { id: "open", label: "Open" },
  { id: "closed", label: "Closed" },
];

const STATUS_ICONS = {
  merged: GitMerge,
  open: GitPullRequest,
  closed: GitPullRequestClosed,
};

const PAGE_SIZE = 4;

export default function OpenSourceContributions({ result, profileUrl, archive = false }) {
  const { search } = useLocation();
  const state = new URLSearchParams(search).get("state");
  const [tab, setTab] = useState(archive && TABS.some(item => item.id === state) ? state : "merged");
  const { data: groups, error, loading, retry } = result;
  if (!groups) return <p className="github-note" role="status">{loading ? "Loading pull requests…" : error}{error && retry && <button type="button" onClick={retry}>Try again</button>}</p>;
  const rows = groups[tab];
  const visible = archive ? rows : rows.slice(0, PAGE_SIZE);
  const more = rows.length - visible.length;
  const StatusIcon = STATUS_ICONS[tab];
  function switchTab(event, index) {
    const keys = { ArrowRight: (index + 1) % 3, ArrowLeft: (index + 2) % 3, Home: 0, End: 2 };
    if (!(event.key in keys)) return;
    event.preventDefault();
    const next = keys[event.key];
    setTab(TABS[next].id);
    event.currentTarget.parentElement.querySelectorAll(".contribution-tab")[next].focus();
  }
  const activeTab = Math.max(0, TABS.findIndex(item => item.id === tab));

  return (
    <div className="contributions">
      <div className="contributions-head">
        <div>
          <h2>Open Source Contributions</h2>
        </div>
        <div className="contributions-tabs-wrap">
          <span className="contributions-tabs-deco" aria-hidden="true" />
          <div className="contributions-tabs" role="tablist" aria-label="Contribution status">
            <span className="contributions-tab-indicator" aria-hidden="true" style={{ transform: `translateX(${activeTab * 100}%)` }} />
            {TABS.map((item, index) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`filter-${item.id}`}
                aria-controls="pr-results"
                tabIndex={tab === item.id ? 0 : -1}
                onKeyDown={event => switchTab(event, index)}
                aria-selected={tab === item.id}
                className={`contribution-tab ${tab === item.id ? "is-active" : ""}`}
                onClick={() => setTab(item.id)}
              >
                {item.label}<span>{groups[item.id]?.length || 0}</span>
              </button>
            ))}
          </div>
        </div>
        <span className="contributions-head-rule" aria-hidden="true" />
        <span className="contributions-head-corner is-left" aria-hidden="true" />
        <span className="contributions-head-corner is-right" aria-hidden="true" />
      </div>

      <div id="pr-results" role="tabpanel" aria-labelledby={`filter-${tab}`} key={tab}>
        {!visible.length ? <p className="github-note">No {tab} pull requests.</p> : (
          <ul className="contribution-list">
            {visible.map(row => (
              <li key={row.url}>
                <a className="contribution-row" href={row.url} target="_blank" rel="noreferrer">
                  <span className="contribution-divider" aria-hidden="true" />
                  <span className="contribution-line">
                    <StatusIcon className={`contribution-status-icon status-${tab}`} size={16} aria-hidden="true" />
                    <span className="contribution-title">{row.title}</span>
                  </span>
                  <span className="contribution-meta">
                    <span className="contribution-repo">{row.repo}</span>
                    <span className="contribution-date">{row.date}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
        {groups.moreUrl && <a className="github-note" href={groups.moreUrl} target="_blank" rel="noreferrer">Partial results · See all on GitHub</a>}
      </div>

      {!archive ? (
        <div className="contributions-actions">
          {profileUrl ? (
            <a className="contribution-action" href={profileUrl} target="_blank" rel="noreferrer">
              <span className="contribution-action-deco" aria-hidden="true" />
              <span className="contribution-action-inner">
                <GitHubIcon size={14} /> View Profile
              </span>
            </a>
          ) : null}
          <Link className="contribution-action" to={tab === "merged" ? "/pull-requests" : `/pull-requests?state=${tab}`}>
            <span className="contribution-action-deco" aria-hidden="true" />
            <span className="contribution-action-inner">
              View All{more > 0 ? ` (${more} more)` : ""}
              <svg className="contribution-action-arrow" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                <line x1="12" y1="5" x2="12" y2="19" />
                <polyline points="19 12 12 19 5 12" />
              </svg>
            </span>
          </Link>
        </div>
      ) : null}
    </div>
  );
}
