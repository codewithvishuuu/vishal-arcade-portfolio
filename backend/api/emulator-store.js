import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

/**
 * Local-only visitor counter fallback. Never used on Vercel: production requires
 * the durable store configured in durable-store.js.
 */
const file = process.env.GUESTBOOK_STORE || join(tmpdir(), "vk-guestbook-emulator.json");
const seed = { visitors: 127 };

let cached;
let writing = Promise.resolve();

async function load() {
  if (cached) return cached;
  try {
    const parsed = JSON.parse(await readFile(file, "utf8"));
    if (!Number.isInteger(parsed.visitors) || parsed.visitors < 0) throw new Error("invalid store");
    cached = { visitors: parsed.visitors };
  } catch {
    cached = structuredClone(seed);
  }
  return cached;
}

export async function readVisitors() {
  return (await load()).visitors;
}

export function incrementVisitors() {
  const run = writing.then(async () => {
    const store = await load();
    const next = { visitors: store.visitors + 1 };
    await writeFile(file, JSON.stringify(next), "utf8");
    cached = next;
    return next.visitors;
  });
  writing = run.catch(() => {});
  return run;
}
