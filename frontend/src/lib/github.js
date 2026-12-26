import { useEffect, useState } from "react";
import profile from "../data/profile.js";

export const login = profile.activity.githubUsername;

class GitHubError extends Error {}

async function json(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (response.status === 429 || (response.status === 403 && (response.headers.get("x-ratelimit-remaining") === "0" || response.headers.has("retry-after")))) {
    throw new GitHubError("GitHub rate limit reached. Try again later.");
  }
  if (response.status === 503 && url === "/api/github") throw new GitHubError("The GitHub calendar isn’t connected yet.");
  if (response.status === 503) throw new GitHubError("The GitHub connection isn’t configured yet.");
  if (!response.ok) throw new GitHubError("GitHub is unavailable. Please try again later.");
  return response.json();
}

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const when = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(when.getTime()) && when.toISOString().slice(0, 10) === value;
}

function validRows(rows) {
  return Array.isArray(rows) && rows.every(row =>
    row && typeof row.title === "string" && row.title &&
    typeof row.repo === "string" && row.repo &&
    typeof row.date === "string" && row.date &&
    typeof row.url === "string" && /^https:\/\/github\.com\/[^/]+\/[^/]+\/pull\/\d+$/.test(row.url));
}

async function calendar() {
  const data = await json("/api/github");
  if (!data || data.login !== login || !Array.isArray(data.days) || !data.days.length ||
      !data.days.every(day => day && validDate(day.date) && Number.isInteger(day.count) && day.count >= 0) ||
      !Array.isArray(data.orgs) || !data.orgs.every(org => org && typeof org.name === "string" && org.name) ||
      !Array.isArray(data.repos) || !data.repos.every(repo => repo && typeof repo.name === "string" && repo.name &&
        typeof repo.url === "string" && /^https:\/\/github\.com\//.test(repo.url)) ||
      !Array.isArray(data.newRepoDates) || !data.newRepoDates.every(validDate) ||
      !Number.isFinite(Date.parse(data.syncedAt))) {
    throw new GitHubError("GitHub calendar data is unavailable.");
  }
  return data;
}

async function pullRequests() {
  const data = await json("/api/github?resource=pullRequests");
  if (!data || !validRows(data.merged) || !validRows(data.open) || !validRows(data.closed) ||
      (data.moreUrl != null && typeof data.moreUrl !== "string")) {
    throw new GitHubError("GitHub pull requests data is unavailable.");
  }
  return data;
}

const loaders = { calendar, pullRequests };
const requests = {};

export function useGitHub(resource) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!login) return;
    let active = true;
    if (!requests[resource] || Date.now() > requests[resource].expires) {
      const promise = loaders[resource]().then(data => ({ data })).catch(error => {
        if (requests[resource]?.promise === promise) delete requests[resource];
        return { error: error instanceof GitHubError ? error.message : "Couldn’t load GitHub data. Please try again later." };
      });
      requests[resource] = { promise, expires: Date.now() + 300000 };
    }
    requests[resource].promise.then(value => { if (active) setResult(value); });
    return () => { active = false; };
  }, [resource, attempt]);
  if (!login) return { error: "No GitHub account connected." };
  return { ...(result || { loading: true }), retry: () => {
    delete requests[resource];
    setResult(null);
    setAttempt(value => value + 1);
  } };
}
