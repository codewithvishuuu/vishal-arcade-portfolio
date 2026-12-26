import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronDown, ExternalLink, Flame, Trophy, Star } from "lucide-react";
import { login, useGitHub } from "../lib/github.js";

const flags = {
  best: ["⭐", "Best day"],
  top5: ["🔥", "Top 5 days"],
  repo: ["💗", "New repo"],
};
const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const fullDate = new Intl.DateTimeFormat("en-US", { dateStyle: "full" });
const weekday = new Intl.DateTimeFormat("en-US", { weekday: "long" });
const month = new Intl.DateTimeFormat("en-US", { month: "short" });

function summarize({ days, repos = [], newRepoDates = [] }) {
  const created = new Set((newRepoDates.length ? newRepoDates : repos.map(repo => repo.created).filter(Boolean)).sort().slice(-6));
  const weekdays = new Map();
  let contributions = 0, longestStreak = 0, run = 0;
  const calendar = days.map(({ date, count, flag }) => {
    const when = new Date(`${date}T00:00:00`);
    const name = weekday.format(when);
    weekdays.set(name, (weekdays.get(name) || 0) + count);
    contributions += count;
    run = count ? run + 1 : 0;
    longestStreak = Math.max(longestStreak, run);
    return { date, count, when, flag: created.has(date) ? "repo" : flag };
  });
  let currentStreak = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].count) currentStreak++;
    else if (i !== days.length - 1) break;
  }
  const top = calendar.filter(day => day.count).sort((a, b) => b.count - a.count).slice(0, 6);
  if (top.length) {
    top[0].flag = "best";
    top.slice(1).forEach(day => { if (!created.has(day.date)) day.flag = "top5"; });
  }
  const bestDay = top.length ? `${top[0].count} · ${shortDate.format(top[0].when)}` : "—";
  const mostActiveDay = contributions ? [...weekdays].sort((a, b) => b[1] - a[1])[0][0] : "—";
  return { calendar, contributions, currentStreak, longestStreak, bestDay, mostActiveDay };
}

function SyncStatus({ syncedAt }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!syncedAt) return;
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [syncedAt]);
  const minutes = Math.floor((now - Date.parse(syncedAt)) / 60000);
  const age = minutes < 1 ? "just now" : minutes < 60 ? `${minutes}m ago` : `${Math.floor(minutes / 60)}h ago`;
  return (
    <a className="activity-live" href={`https://github.com/${login}`} target="_blank" rel="noreferrer">
      <span aria-hidden="true" />
      <time dateTime={syncedAt} title={new Date(syncedAt).toLocaleString()}>Synced {age}</time>
    </a>
  );
}

function Calendar({ days }) {
  const [mobile, setMobile] = useState(() => matchMedia("(max-width: 639px)").matches);
  const [tip, setTip] = useState(null);
  const [hover, setHover] = useState(null);
  const [cursor, setCursor] = useState(days.length - 1);
  const wrap = useRef(null);
  const tapped = useRef(null);
  function dismiss() {
    tapped.current = null;
    setTip(null);
  }
  function track(event) {
    if (event.pointerType !== "mouse") return;
    const origin = wrap.current.getBoundingClientRect();
    const x = event.clientX - origin.left, y = event.clientY - origin.top;
    const cell = [...wrap.current.querySelectorAll(".heatmap-link")].find(node =>
      x >= node.offsetLeft && x <= node.offsetLeft + node.offsetWidth &&
      y >= node.offsetTop && y <= node.offsetTop + node.offsetHeight);
    if (!cell) {
      if (hover !== null) { setHover(null); dismiss(); }
      return;
    }
    const index = Number(cell.dataset.index);
    if (hover !== index) setHover(index);
    if (tip?.label !== cell.dataset.tooltip) show(cell);
  }
  useEffect(() => {
    const query = matchMedia("(max-width: 639px)");
    const resize = () => { setMobile(query.matches); dismiss(); };
    let frame = 0;
    const onResize = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(resize); };
    const outside = event => { if (!event.target.closest(".heatmap-link")) dismiss(); };
    const escape = event => { if (event.key === "Escape") dismiss(); };
    query.addEventListener("change", resize);
    window.addEventListener("resize", onResize);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      query.removeEventListener("change", resize);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  function show(cell) {
    setTip({ label: cell.dataset.tooltip, x: cell.offsetLeft + cell.offsetWidth / 2, y: cell.offsetTop,
      below: cell.getBoundingClientRect().top < 85 });
  }
  function move(event, index) {
    const targets = { ArrowLeft: index - 7, ArrowRight: index + 7, ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: days.length - 1 };
    if (!(event.key in targets)) return;
    event.preventDefault();
    wrap.current.querySelectorAll(".heatmap-link")[Math.max(0, Math.min(targets[event.key], days.length - 1))].focus();
  }

  const today = new Date().toDateString();
  function renderCell(day, index, col, bandWeeks) {
    const { count, date, when, flag } = day;
    const isToday = when.toDateString() === today;
    const level = count === 0 ? 0 : count <= 3 ? 1 : count <= 9 ? 2 : count <= 16 ? 3 : 4;
    const label = `${count} contribution${count === 1 ? "" : "s"} on ${fullDate.format(when)}${isToday ? " · Today" : ""}${flag ? ` · ${flags[flag][1]}` : ""}`;
    const glyph = flags[flag]?.[0];
    const fontSize = `${((glyph ? 0.66 : count >= 10 ? 0.45 : 0.55) / bandWeeks * 100).toFixed(6)}cqw`;
    return (
      <a key={date} className={`heatmap-cell heat-${level} heatmap-link${glyph ? " is-flagged" : ""}${isToday ? " is-today" : ""}${hover === index ? " is-hovered" : ""}`}
         href={`https://github.com/${login}?tab=overview&from=${date}&to=${date}`} target="_blank" rel="noreferrer"
         aria-label={label} data-tooltip={`${count} contribution${count === 1 ? "" : "s"} on ${shortDate.format(when)}, ${when.getFullYear()}`}
         data-index={index}
         style={{ "--col": col, fontSize }}
         aria-current={isToday ? "date" : undefined} tabIndex={index === cursor ? 0 : -1}
        onFocus={event => { setCursor(index); show(event.currentTarget); }}
        onBlur={dismiss} onKeyDown={event => move(event, index)}
         onPointerEnter={event => { if (event.pointerType === "mouse") { setHover(index); show(event.currentTarget); } }}
         onPointerLeave={event => {
           if (event.pointerType === "mouse" && !wrap.current.contains(event.relatedTarget)) {
             setHover(null);
             dismiss();
           }
         }}
        onClick={event => {
          if (event.nativeEvent.pointerType !== "touch" && !(event.detail && matchMedia("(hover: none)").matches)) return;
          if (tapped.current === date) return dismiss();
          event.preventDefault();
          tapped.current = date;
          show(event.currentTarget);
        }}>
        {glyph || (count > 0 ? count : null)}
        {isToday && <span className="today-ping" aria-hidden="true" />}
      </a>
    );
  }

  // Split only at week boundaries; the final week always ends on the latest day.
  const pad = days[0].when.getDay();
  const weeks = Math.ceil((pad + days.length) / 7);
  const mobileWeeks = Math.ceil(weeks / 4);
  const ranges = mobile ? [0, 1, 2, 3, 4].map(n => Math.min(n * mobileWeeks * 7, weeks * 7)) : [0, weeks * 7];
  let lastMonth = null;
  return (
    <div className="heatmap-wrap" ref={wrap} onPointerMove={track}
      onPointerLeave={event => { if (event.pointerType === "mouse") { setHover(null); dismiss(); } }}
      role="group" aria-label="Contribution calendar. Arrow keys move by day or week. Home and End jump to the first and last day.">
      {ranges.slice(1).map((end, band) => {
        const start = ranges[band];
        const bandWeeks = mobile ? mobileWeeks : weeks;
        const cells = days.slice(Math.max(0, start - pad), Math.max(0, end - pad));
        const gap = Math.min(end - start, Math.max(0, pad - start));
        const labels = [];
        let seenCol = -1;
        cells.forEach(({ when }, i) => {
          const col = Math.min(Math.floor((gap + i) / 7), bandWeeks - 1);
          if (col === seenCol) return;
          seenCol = col;
          const name = month.format(when);
          if (name === lastMonth) return;
          lastMonth = name;
          labels.push({ name, col: Math.min(col, bandWeeks - (mobile ? 1 : 3)) });
        });
        const spaced = labels.filter((label, i) => !labels[i + 1] || labels[i + 1].col - label.col >= 2);
        return (
          <div className="heatmap-band" key={`${band}-${start}`} style={{ "--weeks": bandWeeks }}>
            <div className="heatmap-months" aria-hidden="true">
              {spaced.map(({ name, col }) => <span key={col} style={{ left: `${(col / bandWeeks) * 100}%` }}>{name}</span>)}
            </div>
            <div className={mobile ? "heatmap-band-grid" : "heatmap"}>
              {Array.from({ length: gap }, (_, n) => <span key={n} aria-hidden="true" />)}
              {cells.map((day, i) => renderCell(day, i + Math.max(0, start - pad), Math.floor((gap + i) / 7), bandWeeks))}
            </div>
          </div>
        );
      })}
      {tip && <div className={`heatmap-tip${tip.below ? " below" : ""}`} role="tooltip" style={{ "--x": `${tip.x}px`, top: tip.y }}>{tip.label}</div>}
      <div className="heatmap-legend">
        <span className="legend-item">Less {[0, 1, 2, 3, 4].map(level => <span key={level} className={`heatmap-cell heat-${level}`} />)} More</span>
        {Object.entries(flags).map(([id, [glyph, text]]) => (
          <span key={id} className="legend-item">{glyph} {text}</span>
        ))}
        <span className="legend-item"><span className="legend-today" aria-hidden="true" />Today</span>
      </div>
    </div>
  );
}

function Organizations({ orgs = [], repos = [], groups }) {
  const [open, setOpen] = useState(false);
  const orgCount = (org, state) => {
    if (Number.isInteger(org[state])) return org[state];
    return groups?.[state]?.filter(row => row.repo.split("/")[0].toLowerCase() === org.name.toLowerCase()).length || 0;
  };
  const avatar = (org, i) => <span className="org-avatar" key={org.name}
    style={{ "--spread": `${i * 3}px`, zIndex: 10 - i }}>
    {org.avatar
      ? <img src={org.avatar} alt={org.name} title={org.name} />
      : <span role="img" aria-label={org.name} title={org.name}>{org.name.slice(0, 1).toUpperCase()}</span>}
  </span>;
  return (
    <div className="activity-orgs-wrap">
      <button className="activity-orgs" type="button" aria-expanded={open} aria-controls="github-details" onClick={() => setOpen(!open)}>
        <span className="orgs-label">Top organizations:</span>
        <span className="orgs-control">
          <span className="org-stack">
            {orgs.slice(0, 5).map(avatar)}
            {orgs.length > 5 && <span className="org-avatar org-more">+{orgs.length - 5}</span>}
          </span>
          <span className="org-toggle"><ChevronDown size={16} aria-hidden="true" className={open ? "is-up" : ""} /></span>
        </span>
      </button>
      <div id="github-details" className={`org-details${open ? " is-open" : ""}`} aria-hidden={!open} inert={!open}>
        <div className="org-details-inner">
          {orgs.length ? (
            <div className="org-list">
              {orgs.map((org, index) => (
                <a className="org-chip" key={org.name} target="_blank" rel="noreferrer" style={{ "--org-i": index }}
                  href={`https://github.com/pulls?q=${encodeURIComponent(`is:pr author:${login} org:${org.name}`)}`}>
                  {org.avatar
                    ? <img className="org-chip-avatar" src={org.avatar} alt="" />
                    : <span className="org-chip-avatar is-letter" aria-hidden="true">{org.name.slice(0, 1).toUpperCase()}</span>}
                  <span className="org-chip-name">{org.name}</span>
                  {["merged", "open"].map(state => {
                    const count = orgCount(org, state);
                    return count ? <span key={state} className={`org-badge org-badge-${state}`}>{count} {state}</span> : null;
                  })}
                  <ExternalLink className="org-external" size={12} aria-hidden="true" />
                </a>
              ))}
            </div>
          ) : <p className="org-empty">No organization contributions yet.</p>}
          {repos.length > 0 && <h3>My top repos</h3>}
          {repos.length > 0 && (
            <ul className="repo-list">
              {repos.map(repo => (
                <li key={repo.url}>
                  <a className="repo-link" href={repo.url} target="_blank" rel="noreferrer">
                    <span className="repo-copy">
                      <span className="repo-name" title={repo.name}>{repo.name}</span>
                      {repo.description && <span className="repo-desc" title={repo.description}>{repo.description}</span>}
                    </span>
                    {(repo.language || repo.stars != null) && (
                      <span className="repo-meta">
                        {repo.language && <span>{repo.language}</span>}
                        {repo.stars != null && <span className="repo-stars"><Star size={12} aria-hidden="true" /> {repo.stars}</span>}
                      </span>
                    )}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export default function GitHubActivity({ groups }) {
  const { data, error, loading, retry } = useGitHub("calendar");
  const stats = useMemo(() => data?.days.length ? summarize(data) : null, [data]);
  if (!stats) return <p className="github-note" role="status">{loading ? "Loading GitHub activity…" : error || "No GitHub activity this year."}{error && retry && <button type="button" onClick={retry}>Try again</button>}</p>;
  const metrics = [
    [Flame, "Longest streak", `${stats.longestStreak} days`],
    [CalendarDays, "Current streak", `${stats.currentStreak} days`],
    [Trophy, "Best day", stats.bestDay],
    [Star, "Most active on", stats.mostActiveDay],
  ];
  return (
    <div className="activity-card">
      <div className="activity-card-head">
        <p className="activity-total"><strong>{stats.contributions.toLocaleString("en-US")}</strong>contributions in the last year</p>
        <SyncStatus syncedAt={data.syncedAt} />
      </div>
      <div className="activity-stats">
        {metrics.map(([Icon, label, value], i) => <div className="activity-stat" key={label} style={{ "--stat-i": i }}>
          <p><Icon size={12} aria-hidden="true" /> {label}</p>
          <strong>{value}</strong>
        </div>)}
      </div>
      <Calendar days={stats.calendar} />
      <Organizations orgs={data.orgs} repos={data.repos} groups={groups} />
    </div>
  );
}
