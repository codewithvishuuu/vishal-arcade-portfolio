const url = (import.meta.env.VITE_SUPABASE_URL || "").trim().replace(/\/+$/, "");
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || "").trim();

function validUrl(value) {
  try {
    const parsed = new URL(value);
    if (parsed.protocol === "https:") return true;
    return import.meta.env.DEV && parsed.protocol === "http:" && ["localhost", "127.0.0.1"].includes(parsed.hostname);
  } catch {
    return false;
  }
}

export const supabaseConfigProblem = !url || !anonKey
  ? "Google sign-in isn’t configured for this build."
  : !validUrl(url)
    ? "The Supabase project URL isn’t valid."
    : "";

let client = null;
let loading = null;

/**
 * Loads the Supabase SDK on first use so pages that never touch the guestbook
 * do not pay for it in the initial bundle.
 */
export function getSupabase() {
  if (supabaseConfigProblem) return Promise.resolve(null);
  if (client) return Promise.resolve(client);
  loading ||= import("@supabase/supabase-js").then(({ createClient }) => {
    client = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce",
        storageKey: "vk-guestbook-auth",
      },
    });
    return client;
  });
  return loading;
}
