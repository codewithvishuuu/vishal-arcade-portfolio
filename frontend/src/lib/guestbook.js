import { useEffect, useState } from "react";
import { getSupabase, supabaseConfigProblem } from "./supabase.js";
import { safeAvatar } from "./safety.js";

class GuestbookError extends Error {
  constructor(message, status, offline = false) {
    super(message);
    this.status = status;
    this.offline = offline;
  }
}

const PAGE_SIZE = 10;
const MAX_MESSAGE = 280;
const SAFE_DB_MESSAGES = [
  "Sign in before posting a note.",
  "Message must be between 1 and 280 characters.",
  "That message contains unsupported characters.",
  "Too many notes. Try again in a minute.",
  "This note was already posted. Try a different message.",
  "You can only change your own note.",
  "Too many changes. Try again in a minute.",
  "That note no longer exists or cannot be removed.",
  "Only the owner can moderate notes.",
  "Too many moderation changes. Try again in a minute.",
  "That note no longer exists.",
];
const FORBIDDEN_MESSAGES = [
  "You can only change your own note.",
  "That note no longer exists or cannot be removed.",
  "Only the owner can moderate notes.",
];

const cleanText = value => typeof value === "string" ? value.trim() : "";

function displayName(user) {
  const meta = user?.user_metadata || {};
  return cleanText(meta.full_name) || cleanText(meta.name) || "Google user";
}

function publicSession(user) {
  return user
    ? { signedIn: true, name: displayName(user), avatar: safeAvatar(user.user_metadata?.avatar_url), moderator: user.app_metadata?.role === "owner" }
    : { signedIn: false };
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function publicEntry(row) {
  return {
    id: row.id,
    name: row.author_name,
    avatar: safeAvatar(row.author_avatar),
    message: row.message,
    date: formatDate(row.created_at),
    createdAt: row.created_at,
    hidden: Boolean(row.hidden),
    mine: Boolean(row.mine),
  };
}

async function client() {
  let supabase = null;
  try {
    supabase = await getSupabase();
  } catch {
    supabase = null;
  }
  if (!supabase) throw new GuestbookError(supabaseConfigProblem || "The guestbook service isn't reachable. Please try again later.", 503, true);
  return supabase;
}

async function call(task, fallback) {
  try {
    return await task();
  } catch (error) {
    if (error instanceof GuestbookError) throw error;
    throw databaseError(error, fallback);
  }
}

function databaseError(error, fallback = "The guestbook couldn’t be reached. Please try again.") {
  const message = typeof error?.message === "string" ? error.message : "";
  const safe = SAFE_DB_MESSAGES.find(item => message === item || message.includes(item));
  if (safe) {
    const status = safe === "Sign in before posting a note." ? 401 : FORBIDDEN_MESSAGES.includes(safe) ? 403 : 400;
    return new GuestbookError(safe, status);
  }
  if (error?.code === "PGRST202" || error?.code === "42883" || /could not find the function|function .+ does not exist/i.test(message)) {
    return new GuestbookError("The guestbook is temporarily unavailable. Please try again later.", 503, true);
  }
  if (error?.code === "42P01" || error?.code === "PGRST205") {
    return new GuestbookError("The guestbook is temporarily unavailable. Please try again later.", 503, true);
  }
  if (error?.code === "PGRST303") return new GuestbookError("Your sign-in expired. Please sign in again.", 401);
  if (error?.code === "42501") return new GuestbookError("You don't have permission to change that note.", 403);
  if (error?.code === "PGRST301" || /permission denied/i.test(message)) {
    return new GuestbookError("Sign in before posting a note.", 401);
  }
  if (message.includes("row-level security")) {
    return new GuestbookError("You can only change your own note.", 403);
  }
  if (error?.status === 401 || error?.status === 403) return new GuestbookError("Sign in before posting a note.", 401);
  if (/fetch|network/i.test(message)) return new GuestbookError("The guestbook service isn’t reachable.", 503, true);
  return new GuestbookError(fallback, 500);
}

async function currentUser(required = false) {
  const auth = (await client()).auth;
  const { data, error } = await call(() => auth.getUser(), "Couldn't verify your sign-in. Please try again.");
  if (error || !data?.user) {
    if (required) throw new GuestbookError("Sign in before posting a note.", 401);
    return null;
  }
  return data.user;
}

function validateMessage(value) {
  const message = cleanText(value);
  if (!message) throw new GuestbookError("Write a short message first.", 400);
  if (message.length > MAX_MESSAGE) throw new GuestbookError(`Keep notes under ${MAX_MESSAGE} characters.`, 400);
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(message)) {
    throw new GuestbookError("That message contains unsupported characters.", 400);
  }
  return message;
}

function cleanAuthUrl() {
  const params = new URLSearchParams(window.location.search);
  if (![...params.keys()].some(key => ["code", "error", "error_description", "error_code", "state"].includes(key))) return;
  window.history.replaceState({}, "", window.location.pathname);
}

async function currentSession() {
  const params = new URLSearchParams(window.location.search);
  const callbackError = params.has("error_description") || params.has("error") || params.has("error_code");
  const callbackCode = params.has("code");
  const callback = callbackError || callbackCode || params.has("state");
  const auth = await client();
  let session = null;
  let authError = "";
  try {
    // getSession awaits Supabase's detectSessionInUrl PKCE exchange for ?code=...
    const { data, error } = await auth.auth.getSession();
    if (error) authError = "Google sign-in couldn't be completed. Please try again.";
    session = data?.session ?? null;
  } catch {
    authError = "Google sign-in couldn't be completed. Please try again.";
  }
  if (session) {
    authError = "";
  } else if (callbackError) {
    authError = "Google sign-in was cancelled or could not be completed.";
  } else if (callbackCode) {
    authError = authError || "Google sign-in couldn't be completed. Please try again.";
  }
  return { auth, session, authError, callback };
}

async function listPage(auth, { limit = PAGE_SIZE, before = null } = {}) {
  const safeLimit = Math.max(1, Math.min(Number(limit) || PAGE_SIZE, 50));
  const { data, error } = await call(() => auth.rpc("guestbook_list", {
    p_limit: safeLimit,
    p_before_created_at: before?.createdAt ?? null,
    p_before_id: before?.id ?? null,
  }), "Couldn't load the guestbook. Please try again.");
  if (error) throw databaseError(error, "Couldn’t load the guestbook. Please try again.");
  const rows = Array.isArray(data) ? data : [];
  return {
    entries: rows.map(publicEntry),
    total: rows.length ? Number(rows[0].total_count) : null,
  };
}

function singleRow(data, fallback) {
  const row = Array.isArray(data) ? data[0] : null;
  if (!row) throw new GuestbookError(fallback, 500);
  return row;
}

export const guestbook = {
  async load({ limit = PAGE_SIZE } = {}) {
    const { auth, session, authError, callback } = await currentSession();
    try {
      const page = await listPage(auth, { limit });
      return {
        entries: page.entries,
        total: page.total ?? 0,
        session: publicSession(session?.user ?? null),
        authError,
      };
    } finally {
      // Clean after the query so StrictMode's parallel load() calls both see the callback params.
      if (callback) cleanAuthUrl();
    }
  },

  async more({ before, limit = PAGE_SIZE } = {}) {
    const auth = await client();
    return listPage(auth, { limit, before });
  },

  async recent(limit = 3) {
    const { auth, session, authError, callback } = await currentSession();
    try {
      const page = await listPage(auth, { limit });
      return {
        entries: page.entries,
        total: page.total ?? 0,
        session: publicSession(session?.user ?? null),
        authError,
      };
    } catch (error) {
      if (error instanceof GuestbookError) throw error;
      throw databaseError(error, "Couldn’t load the guestbook. Please try again.");
    } finally {
      if (callback) cleanAuthUrl();
    }
  },

  async signIn() {
    const auth = await client();
    const { data, error } = await call(() => auth.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/guestbook`,
      },
    }), "Google sign-in couldn't start. Please try again.");
    if (error || !data?.url) throw new GuestbookError("Google sign-in couldn't start. Please try again.", 502);
    return { redirecting: true };
  },

  async signOut() {
    const auth = await client();
    const { error } = await call(() => auth.auth.signOut(), "Signing out failed. Please try again.");
    if (error) throw new GuestbookError("Signing out failed. Please try again.", 500);
    return { session: { signedIn: false } };
  },

  async post(value) {
    const auth = await client();
    const message = validateMessage(value);
    await currentUser(true);
    const { data, error } = await call(() => auth.rpc("guestbook_post", { p_message: message }), "The note couldn't be posted. Please try again.");
    if (error) throw databaseError(error, "The note couldn’t be posted. Please try again.");
    const row = singleRow(data, "The note couldn’t be posted. Please try again.");
    return { entry: publicEntry(row), total: Number(row.total_count) };
  },

  async edit(id, value) {
    const auth = await client();
    const message = validateMessage(value);
    await currentUser(true);
    const { data, error } = await call(() => auth.rpc("guestbook_update", { p_id: id, p_message: message }), "The note couldn't be updated. Please try again.");
    if (error) throw databaseError(error, "The note couldn’t be updated. Please try again.");
    return { entry: publicEntry(singleRow(data, "The note couldn’t be updated. Please try again.")) };
  },

  async remove(id) {
    const auth = await client();
    await currentUser(true);
    const { data, error } = await call(() => auth.rpc("guestbook_delete", { p_id: id }), "The note couldn't be removed. Please try again.");
    if (error) throw databaseError(error, "The note couldn’t be removed. Please try again.");
    if (data !== true) throw new GuestbookError("That note no longer exists or cannot be removed.", 403);
    return { ok: true };
  },

  async moderate(id, hidden) {
    const auth = await client();
    await currentUser(true);
    const { data, error } = await call(() => auth.rpc("guestbook_moderate", { p_id: id, p_hidden: Boolean(hidden) }), "The note couldn't be moderated. Please try again.");
    if (error) throw databaseError(error, "The note couldn’t be moderated. Please try again.");
    return { entry: publicEntry(singleRow(data, "The note couldn’t be moderated. Please try again.")) };
  },

  onAuthChange(listener) {
    let subscription;
    let cancelled = false;
    getSupabase().then(supabase => {
      if (!supabase || cancelled) return;
      const { data } = supabase.auth.onAuthStateChange((event, session) => {
        listener({ event, session: publicSession(session?.user) });
      });
      subscription = data.subscription;
    }).catch(() => {});
    return () => {
      cancelled = true;
      subscription?.unsubscribe();
    };
  },

  async footer() {
    const supabase = await getSupabase().catch(() => null);
    if (!supabase) return null;
    try {
      const { data, error } = await supabase.rpc("guestbook_signers");
      if (error || !Array.isArray(data)) return null;
      return data.slice(0, 4).map(row => ({
        name: cleanText(row.author_name) || "Google user",
        avatar: safeAvatar(row.author_avatar),
      }));
    } catch {
      return null;
    }
  },
};

export const unavailable = error => Boolean(error?.offline);

const visitors = () => fetch("/api/visitors", { credentials: "same-origin" })
  .then(response => (response.headers.get("content-type") || "").includes("application/json") ? response.json() : null)
  .catch(() => null);

let visitorsPromise;
function visitorsRequest() {
  visitorsPromise ||= visitors();
  return visitorsPromise;
}

let signersPromise;
function signersRequest() {
  signersPromise ||= guestbook.footer().catch(() => null);
  return signersPromise;
}

/** Backend summary for the footer; visitors load immediately, Supabase signers only near the footer. */
export function useGuestbookFooter(targetRef) {
  const [value, setValue] = useState(null);
  useEffect(() => {
    let active = true;
    const setPart = (part) => {
      if (!active) return;
      setValue(previous => ({
        signers: part.signers ?? previous?.signers ?? null,
        visitors: part.visitors ?? previous?.visitors ?? null,
      }));
    };

    visitorsRequest().then(result => {
      if (result && typeof result.count === "number") setPart({ visitors: result.count });
    });

    let started = false;
    let observer = null;
    let fallback = null;
    const startSigners = () => {
      if (started || !active) return;
      started = true;
      clearTimeout(fallback);
      observer?.disconnect();
      signersRequest().then(signers => { if (signers) setPart({ signers }); });
    };

    const node = targetRef?.current;
    if ("IntersectionObserver" in window && node) {
      observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) startSigners();
      }, { rootMargin: "300px 0px" });
      observer.observe(node);
    } else {
      startSigners();
    }
    fallback = window.setTimeout(startSigners, 8000);

    return () => {
      active = false;
      clearTimeout(fallback);
      observer?.disconnect();
    };
  }, [targetRef]);
  return value;
}
