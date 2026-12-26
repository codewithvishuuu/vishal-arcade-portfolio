/**
 * Durable serverless state over the Upstash Redis REST API.
 * Vercel's Upstash/KV integrations expose either pair of variable names.
 */
function storageConfig() {
  const rawUrl = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "").trim().replace(/\/+$/, "");
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "").trim();
  if (!rawUrl || !token) return null;
  try {
    const parsed = new URL(rawUrl);
    const local = parsed.protocol === "http:" && ["127.0.0.1", "localhost"].includes(parsed.hostname);
    if ((parsed.protocol !== "https:" && !local) || parsed.username || parsed.password) return null;
  } catch {
    return null;
  }
  return { url: rawUrl, token };
}

export const durableConfigured = () => Boolean(storageConfig());
export const onServerlessPlatform = () => Boolean(process.env.VERCEL || process.env.VERCEL_ENV);

async function request(url, token, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`Durable storage responded ${response.status}.`);
  return response.json();
}

export async function redis(...command) {
  const config = storageConfig();
  if (!config) throw new Error("Durable storage is not configured.");
  const data = await request(config.url, config.token, command);
  if (data?.error) throw new Error("Durable storage command failed.");
  return data?.result;
}

export async function pipeline(commands) {
  const config = storageConfig();
  if (!config) throw new Error("Durable storage is not configured.");
  const data = await request(`${config.url}/pipeline`, config.token, commands);
  if (!Array.isArray(data)) throw new Error("Durable storage pipeline failed.");
  return data.map(item => {
    if (item?.error) throw new Error("Durable storage command failed.");
    return item?.result;
  });
}
