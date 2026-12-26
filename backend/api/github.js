import profile from "../../frontend/src/data/profile.js";

const CACHE_MS = 300000;
const MAX_PR_PAGES = 10;

const calendarQuery = `query Portfolio($login: String!) {
  user(login: $login) {
    login
    topRepos: repositories(first: 5, privacy: PUBLIC, ownerAffiliations: OWNER, isFork: false,
                            orderBy: {field: STARGAZERS, direction: DESC}) {
      nodes { name url description stargazerCount createdAt primaryLanguage { name } }
    }
    recentRepos: repositories(first: 100, privacy: PUBLIC, ownerAffiliations: OWNER, isFork: false,
                              orderBy: {field: CREATED_AT, direction: DESC}) {
      nodes { createdAt }
    }
    contributionsCollection {
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
    }
  }
}`;

const cache = new Map();
const pending = new Map();

function cached(key) {
  const entry = cache.get(key);
  return entry && Date.now() - entry.at < CACHE_MS ? entry.value : null;
}

function remember(key, value) {
  cache.set(key, { at: Date.now(), value });
  return value;
}

async function cachedLoad(key, loader) {
  const hit = cached(key);
  if (hit) return { status: 200, value: hit };
  if (pending.has(key)) return pending.get(key);
  const promise = loader()
    .then(result => {
      if (result.status === 200) remember(key, result.value);
      return result;
    })
    .finally(() => pending.delete(key));
  pending.set(key, promise);
  return promise;
}

function githubHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "portfolio-activity",
  };
}

function rateLimited(response, body) {
  return response.status === 429 ||
    (response.status === 403 && response.headers.get("x-ratelimit-remaining") === "0") ||
    response.headers.has("retry-after") ||
    body?.errors?.some(error => error?.type === "RATE_LIMITED");
}

function validDay(day) {
  if (!day || typeof day.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day.date) ||
      !Number.isInteger(day.count) || day.count < 0) return false;
  const when = new Date(`${day.date}T00:00:00Z`);
  return Number.isFinite(when.getTime()) && when.toISOString().slice(0, 10) === day.date;
}

async function calendar(token, login) {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { ...githubHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify({ query: calendarQuery, variables: { login } }),
    signal: AbortSignal.timeout(12000),
  });
  const result = await response.json().catch(() => null);
  if (rateLimited(response, result)) return { status: 429 };
  const user = result?.data?.user;
  if (!response.ok || result?.errors?.length || !user) return { status: 502 };

  const { contributionCalendar } = user.contributionsCollection || {};
  const weeks = contributionCalendar?.weeks;
  if (!Array.isArray(weeks)) return { status: 502 };
  const days = weeks.flatMap(week => Array.isArray(week?.contributionDays) ? week.contributionDays : []);
  const normalizedDays = days.map(day => ({ date: day?.date, count: day?.contributionCount }));
  if (!normalizedDays.length || !normalizedDays.every(validDay)) return { status: 502 };
  const daySet = new Set(normalizedDays.map(day => day.date));

  let orgs = [];
  try {
    orgs = await organizations(token, login);
  } catch {
    orgs = [];
  }

  const repos = (user.topRepos?.nodes || []).map(repo => ({
    name: typeof repo?.name === "string" ? repo.name : "",
    url: typeof repo?.url === "string" ? repo.url : "",
    description: typeof repo?.description === "string" ? repo.description : null,
    stars: Number.isInteger(repo?.stargazerCount) ? repo.stargazerCount : 0,
    language: typeof repo?.primaryLanguage?.name === "string" ? repo.primaryLanguage.name : null,
    created: typeof repo?.createdAt === "string" ? repo.createdAt.slice(0, 10) : null,
  })).filter(repo => repo.name && /^https:\/\/github\.com\//.test(repo.url));

  const newRepoDates = [...new Set((user.recentRepos?.nodes || [])
    .map(repo => typeof repo?.createdAt === "string" ? repo.createdAt.slice(0, 10) : "")
    .filter(date => daySet.has(date)))].sort();

  return {
    status: 200,
    value: {
      login,
      days: normalizedDays,
      orgs,
      repos,
      newRepoDates,
      syncedAt: new Date().toISOString(),
    },
  };
}

async function resolveOrgOwner(token, owner) {
  const response = await fetch(`https://api.github.com/users/${encodeURIComponent(owner)}`, {
    headers: githubHeaders(token),
    signal: AbortSignal.timeout(12000),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || data?.type !== "Organization" || typeof data.login !== "string" || !data.login) return null;
  const login = data.login;
  return {
    name: login,
    login,
    avatar: `https://github.com/${encodeURIComponent(login)}.png?size=80`,
    url: typeof data.html_url === "string" && /^https:\/\/github\.com\//.test(data.html_url)
      ? data.html_url : `https://github.com/${login}`,
  };
}

async function organizations(token, login) {
  const pull = await cachedLoad(`${login}:pullData`, () => pullData(token, login));
  if (pull.status !== 200) return [];
  const owners = pull.value.owners || [];
  const resolved = await Promise.all(owners.map(async owner => {
    try {
      const org = await resolveOrgOwner(token, owner.login);
      return org ? { ...org, merged: owner.merged, open: owner.open, count: owner.count } : null;
    } catch {
      return null;
    }
  }));
  const merged = new Map();
  for (const org of resolved.filter(Boolean)) {
    const key = org.login.toLowerCase();
    const current = merged.get(key);
    if (current) {
      current.merged += org.merged;
      current.open += org.open;
      current.count += org.count;
    } else {
      merged.set(key, org);
    }
  }
  return [...merged.values()]
    .sort((a, b) => b.merged - a.merged || b.open - a.open || b.count - a.count || a.name.localeCompare(b.name))
    .map(({ count, ...org }) => org);
}

async function pullData(token, login) {
  const groups = { merged: [], open: [], closed: [] };
  const owners = new Map();
  const seen = new Set();
  const query = encodeURIComponent(`is:pr is:public author:${login}`);
  let moreUrl;

  for (let page = 1; page <= MAX_PR_PAGES; page++) {
    const response = await fetch(
      `https://api.github.com/search/issues?q=${query}&sort=created&order=desc&per_page=100&page=${page}`,
      { headers: githubHeaders(token), signal: AbortSignal.timeout(12000) }
    );
    const result = await response.json().catch(() => null);
    if (rateLimited(response, result)) return { status: 429 };
    if (!response.ok || !Array.isArray(result?.items)) return { status: 502 };

    for (const item of result.items) {
      if (!item?.pull_request || typeof item.html_url !== "string" || !item.html_url ||
          typeof item.title !== "string" || seen.has(item.html_url)) continue;
      const repo = typeof item.repository_url === "string" ? item.repository_url.split("/repos/")[1] : "";
      if (!repo) continue;
      const state = item.pull_request.merged_at ? "merged" : item.state;
      if (!Object.hasOwn(groups, state)) continue;
      const timestamp = state === "merged" ? item.pull_request.merged_at
        : state === "closed" ? (item.closed_at || item.created_at) : item.created_at;
      const when = new Date(timestamp);
      if (!Number.isFinite(when.getTime())) continue;
      seen.add(item.html_url);
      groups[state].push({
        title: item.title,
        repo,
        url: item.html_url,
        date: when.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }),
        at: when.getTime(),
      });
      const owner = repo.split("/")[0];
      if (owner && owner.toLowerCase() !== login.toLowerCase()) {
        const ownerKey = owner.toLowerCase();
        const stats = owners.get(ownerKey) || { login: owner, merged: 0, open: 0, count: 0 };
        stats.count++;
        if (state === "merged") stats.merged++;
        else if (state === "open") stats.open++;
        owners.set(ownerKey, stats);
      }
    }
    if (result.incomplete_results || result.total_count > 1000) {
      moreUrl = `https://github.com/search?type=pullrequests&q=${query}`;
    }
    if (page * 100 >= result.total_count || result.items.length < 100) break;
  }

  for (const key of Object.keys(groups)) {
    groups[key].sort((a, b) => b.at - a.at);
    groups[key] = groups[key].map(({ at, ...row }) => row);
  }
  if (moreUrl) groups.moreUrl = moreUrl;
  return {
    status: 200,
    value: {
      groups,
      owners: [...owners.values()],
    },
  };
}

export default async function github(req, res) {
  const login = (process.env.GITHUB_USERNAME || profile.activity.githubUsername).trim();
  const token = process.env.GITHUB_TOKEN;
  function send(status, data) {
    res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify(data));
  }
  if (req.method !== "GET") return send(405, {});
  if (!login || !token) return send(503, { error: "unconfigured" });

  const resource = new URL(req.url || "/", "http://localhost").searchParams.get("resource") || "calendar";
  const key = resource === "calendar" ? "calendar"
    : ["pullRequests", "pull-requests", "prs"].includes(resource) ? "pullRequests" : null;
  if (!key) return send(404, { error: "unknown_resource" });

  try {
    let result;
    if (key === "calendar") {
      result = await cachedLoad(`${login}:calendar`, () => calendar(token, login));
    } else {
      const pull = await cachedLoad(`${login}:pullData`, () => pullData(token, login));
      result = pull.status === 200 ? { status: 200, value: pull.value.groups } : pull;
    }
    if (result.status !== 200) return send(result.status, {});
    send(200, result.value);
  } catch {
    send(502, {});
  }
}
