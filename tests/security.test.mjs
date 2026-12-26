import test, { after } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = path => readFileSync(join(root, path), "utf8");
const tempDir = mkdtempSync(join(tmpdir(), "vk-security-test-"));
const localVisitorStore = join(tempDir, "visitors.json");

after(() => rmSync(tempDir, { recursive: true, force: true }));

const ENV_KEYS = [
  "VERCEL", "VERCEL_ENV", "NODE_ENV",
  "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN",
  "KV_REST_API_URL", "KV_REST_API_TOKEN",
  "TINYROBOT_API_KEY", "TINYROBOT_API_URL", "MUSIC_STATE_FILE", "GUESTBOOK_STORE",
];

async function withEnv(values, fn) {
  const saved = Object.fromEntries(ENV_KEYS.map(key => [key, process.env[key]]));
  for (const key of ENV_KEYS) delete process.env[key];
  Object.assign(process.env, values);
  try {
    return await fn();
  } finally {
    for (const key of ENV_KEYS) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  }
}

async function withFetch(handler, fn) {
  const original = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => handler(String(input), init);
  try {
    return await fn();
  } finally {
    globalThis.fetch = original;
  }
}

async function invoke(handler, { method = "GET", headers = {}, body, remoteAddress = "127.0.0.1" } = {}) {
  const chunks = body === undefined
    ? []
    : [Buffer.from(typeof body === "string" ? body : JSON.stringify(body))];
  const req = Readable.from(chunks);
  req.method = method;
  req.headers = headers;
  req.socket = { remoteAddress };
  let status = 200;
  const responseHeaders = {};
  let text = "";
  const res = {
    writeHead(code, values = {}) {
      status = code;
      for (const [key, value] of Object.entries(values)) responseHeaders[key.toLowerCase()] = value;
    },
    setHeader(key, value) {
      responseHeaders[key.toLowerCase()] = value;
    },
    end(chunk) {
      if (chunk !== undefined) text += chunk.toString();
    },
  };
  await handler(req, res);
  let parsed = null;
  try { parsed = JSON.parse(text); } catch { /* non-JSON response */ }
  return { status, headers: responseHeaders, body: parsed, text };
}

const json = (value, status = 200) => new Response(JSON.stringify(value), {
  status,
  headers: { "content-type": "application/json" },
});

const TRACK_ID = "4uLU6hMCjMI75M1A2tKUQC";
const playingPayload = {
  isPlaying: true,
  songName: "Test Song",
  artists: [{ name: "Test Artist" }],
  songUri: `spotify:track:${TRACK_ID}`,
  albumName: "Test Album",
};

test("safety helpers allow only safe avatar and link values", async () => {
  const { safeAvatar, safeHref, isExternalHref } = await import("../frontend/src/lib/safety.js");

  assert.equal(safeAvatar("https://lh3.googleusercontent.com/a/abc=s96-c"), "https://lh3.googleusercontent.com/a/abc=s96-c");
  assert.equal(safeAvatar("https://avatars.githubusercontent.com/u/1?v=4"), "https://avatars.githubusercontent.com/u/1?v=4");
  for (const bad of [
    "http://lh3.googleusercontent.com/a/abc",
    "https://evil.example/avatar.png",
    "https://googleusercontent.com.evil.example/a",
    "https://lh3.googleusercontent.com/a/\"x",
    "https://lh3.googleusercontent.com/a/\\x",
    "https://lh3.googleusercontent.com/a/ x",
    "javascript:alert(1)",
    `https://lh3.googleusercontent.com/${"a".repeat(1000)}`,
    null, undefined, 42,
  ]) {
    assert.equal(safeAvatar(bad), "", `avatar rejected: ${String(bad).slice(0, 60)}`);
  }

  assert.equal(safeHref("https://cal.com/vishal"), "https://cal.com/vishal");
  assert.equal(safeHref("http://localhost:5173/x"), "http://localhost:5173/x");
  assert.equal(safeHref("mailto:hi@example.com"), "mailto:hi@example.com");
  assert.equal(safeHref("tel:+123"), "tel:+123");
  assert.equal(safeHref("/projects/abc"), "/projects/abc");
  assert.equal(safeHref("#section"), "#section");
  for (const bad of [
    "javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
    "//evil.example/path",
    "https://ok.example/\npath",
    "file:///etc/passwd",
    "", "   ", null, 7,
  ]) {
    assert.equal(safeHref(bad), null, `href rejected: ${String(bad).slice(0, 60)}`);
  }
  assert.equal(isExternalHref("https://github.com/x"), true);
  assert.equal(isExternalHref("/projects"), false);
});

test("vercel.json configures the SPA build, API separation, headers and CSP", () => {
  const config = JSON.parse(read("vercel.json"));
  assert.equal(config.buildCommand, "npm run build");
  assert.equal(config.outputDirectory, "dist");
  assert.ok(!/vite/.test(JSON.stringify(config.framework || "")), "does not depend on the Vite framework preset");
  assert.equal(config.rewrites.length, 1);
  assert.match(config.rewrites[0].source, /\\?!api\//, "SPA fallback excludes /api routes");
  assert.equal(config.rewrites[0].destination, "/index.html");

  const block = config.headers.find(entry => entry.source === "/(.*)");
  assert.ok(block, "global headers block exists");
  const headers = Object.fromEntries(block.headers.map(({ key, value }) => [key.toLowerCase(), value]));
  const csp = headers["content-security-policy"];
  assert.ok(csp, "CSP is configured");
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /script-src 'self'(?:;|$)/, "no inline or remote scripts");
  assert.doesNotMatch(csp, /unsafe-eval|unsafe-inline[^;]*(?:default-src|script-src)/);
  assert.doesNotMatch(csp, /upgrade-insecure-requests/);
  assert.match(csp, /frame-ancestors 'self'/);
  assert.match(csp, /frame-src[^;]*'self'/);
  assert.match(csp, /frame-src[^;]*https:\/\/app\.cal\.com/);
  assert.match(csp, /img-src[^;]*https:\/\/\*\.googleusercontent\.com/);
  assert.match(csp, /img-src[^;]*https:\/\/\*\.githubusercontent\.com/);
  assert.match(csp, /img-src[^;]*https:\/\/\*\.supabase\.co/);
  assert.match(csp, /img-src[^;]*https:\/\/i\.scdn\.co/);
  assert.match(csp, /img-src[^;]*https:\/\/\*\.spotifycdn\.com/);
  assert.match(csp, /connect-src[^;]*'self'/);
  assert.match(csp, /connect-src[^;]*https:\/\/\*\.supabase\.co/);
  assert.match(csp, /connect-src[^;]*wss:\/\/\*\.supabase\.co/);
  assert.match(csp, /style-src 'self' 'unsafe-inline'/, "React inline styles stay allowed");
  assert.equal(headers["x-content-type-options"], "nosniff");
  assert.equal(headers["x-frame-options"], "SAMEORIGIN");
  assert.match(headers["strict-transport-security"], /max-age=31536000/);
  assert.equal(headers["referrer-policy"], "strict-origin-when-cross-origin");
  assert.match(headers["permissions-policy"], /camera=\(\)/);
  assert.equal(headers["cross-origin-opener-policy"], "same-origin-allow-popups");
});

test("production start uses Vercel and root api wrappers re-export backend handlers", () => {
  const pkg = JSON.parse(read("package.json"));
  assert.equal(pkg.type, "module");
  assert.match(pkg.scripts.start, /^vercel dev\b/);
  assert.doesNotMatch(pkg.scripts.start, /vite/);
  assert.match(pkg.scripts.dev, /^vite\b/);
  assert.match(pkg.scripts.preview, /^vite preview\b/);
  assert.equal(pkg.scripts.test, "node --test");

  for (const route of ["github", "music", "contact", "visitors"]) {
    const wrapper = read(`api/${route}.js`).trim();
    assert.equal(wrapper, `export { default } from "../backend/api/${route}.js";`);
    assert.match(read(`backend/api/${route}.js`), /export default async function/, `${route} backend handler exists`);
  }
  const viteConfig = read("frontend/vite.config.js");
  assert.match(viteConfig, /\/api\/contact/);
  assert.match(viteConfig, /\/api\/visitors/);
  assert.match(viteConfig, /productionHeaders/);
});

test(".env.example has placeholders only and never contains real secret values", () => {
  const example = read(".env.example");
  if (existsSync(join(root, ".env.local"))) {
    const local = read(".env.local");
    const values = local.split(/\r?\n/)
      .map(line => line.trim())
      .filter(line => line && !line.startsWith("#"))
      .map(line => line.slice(line.indexOf("=") + 1).trim().replace(/^['"]|['"]$/g, ""))
      .filter(value => value.length >= 8);
    for (const value of values) {
      assert.ok(!example.includes(value), "example must not contain a real env value");
      assert.ok(!read("vercel.json").includes(value), "vercel.json must not contain a real env value");
    }
  }
  const keys = example.split(/\r?\n/).filter(line => line && !line.startsWith("#")).map(line => line.split("=")[0]);
  assert.deepEqual(keys.sort(), [
    "GITHUB_TOKEN", "GITHUB_USERNAME", "TINYROBOT_API_KEY", "TINYROBOT_API_URL",
    "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN",
    "VITE_SUPABASE_URL", "VITE_SUPABASE_ANON_KEY",
  ].sort());
  assert.doesNotMatch(example, /service_role/i);
});

test("frontend sources keep inline scripts out and guestbook APIs through RPCs", () => {
  const html = read("frontend/index.html");
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i, "no inline scripts in index.html");
  assert.match(html, /<script src="\/theme-init\.js" defer><\/script>/);
  assert.ok(existsSync(join(root, "frontend/public/theme-init.js")));

  const guestbook = read("frontend/src/lib/guestbook.js");
  for (const rpc of ["guestbook_list", "guestbook_post", "guestbook_update", "guestbook_delete", "guestbook_moderate", "guestbook_signers"]) {
    assert.match(guestbook, new RegExp(`rpc\\("${rpc}"`), `client calls ${rpc}`);
  }
  assert.doesNotMatch(guestbook, /\.from\s*\(/, "client never reads/writes tables directly");
  assert.doesNotMatch(guestbook, /guestbook_messages/);
  assert.doesNotMatch(guestbook, /skipBrowserRedirect|window\.open\s*\(/, "Google OAuth redirects in the same tab");
  assert.match(guestbook, /redirectTo: `\$\{window\.location\.origin\}\/guestbook`/, "Google OAuth returns to /guestbook");
  for (const file of ["frontend/src/pages/Guestbook.jsx", "frontend/src/components/HomeGuestbook.jsx"]) {
    assert.doesNotMatch(read(file), /Sign-in window closed before Google sign-in completed|vk-google-auth-complete|window\.opener/, `${file} has no popup OAuth flow`);
  }

  const home = read("frontend/src/pages/Home.jsx");
  assert.match(home, /safeHref\(link\[2\]\)/);
  assert.match(read("frontend/src/components/BookingButton.jsx"), /sandbox=\{live \? undefined : ""\}/);

  const walk = dir => readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
  for (const file of walk(join(root, "frontend/src"))) {
    if (!/\.(?:jsx?|mjs)$/.test(file)) continue;
    assert.doesNotMatch(readFileSync(file, "utf8"), /dangerouslySetInnerHTML/, `no raw HTML sink in ${file.slice(root.length)}`);
  }
});

test("visitors: local fallback counts once per cookie, rate limits per IP, and adds Secure on HTTPS", async () => {
  await withEnv({ GUESTBOOK_STORE: localVisitorStore }, async () => {
    const { default: visitors } = await import("../backend/api/visitors.js?local");
    rmSync(localVisitorStore, { force: true });
    const first = await invoke(visitors, { remoteAddress: "198.51.100.7", headers: { "x-forwarded-proto": "https" } });
    assert.equal(first.status, 200);
    assert.equal(first.body.count, 128);
    assert.match(first.headers["set-cookie"], /^vk_visit=1; Path=\/; HttpOnly; SameSite=Lax; Secure$/);

    const withCookie = await invoke(visitors, { remoteAddress: "198.51.100.7", headers: { cookie: "vk_visit=1" } });
    assert.equal(withCookie.status, 200);
    assert.equal(withCookie.body.count, 128);
    assert.equal(withCookie.headers["set-cookie"], undefined, "cookie holders only read the count");

    // Fixed bucket so the assertion cannot straddle a minute boundary.
    const realNow = Date.now;
    Date.now = () => 1_800_000_000_000;
    try {
      let lastCount = 128;
      for (let i = 0; i < 10; i++) {
        const allowed = await invoke(visitors, { remoteAddress: "203.0.113.9" });
        assert.equal(allowed.status, 200);
        assert.ok(allowed.headers["set-cookie"], `burst ${i + 1} increments and sets cookie`);
        assert.equal(allowed.body.count, lastCount + 1);
        lastCount = allowed.body.count;
      }
      for (let i = 0; i < 2; i++) {
        const blocked = await invoke(visitors, { remoteAddress: "203.0.113.9" });
        assert.equal(blocked.status, 200);
        assert.equal(blocked.headers["set-cookie"], undefined, "rate-limited request gets no cookie");
        assert.equal(blocked.body.count, lastCount, "rate-limited request does not increment");
      }
    } finally {
      Date.now = realNow;
    }
  });
});

test("visitors: Vercel refuses fake durability without Redis/KV and rejects unsafe Redis URLs", async () => {
  const { default: visitors } = await import("../backend/api/visitors.js?vercel-nostore");
  await withEnv({ VERCEL: "1", GUESTBOOK_STORE: localVisitorStore }, async () => {
    const response = await invoke(visitors, { headers: { "x-forwarded-for": "203.0.113.44" } });
    assert.equal(response.status, 503);
    assert.match(response.body.error, /storage is not configured/i);
  });

  for (const [index, url] of ["http://redis.example.com", "https://user:pass@redis.example.com"].entries()) {
    let fetched = false;
    await withEnv({
      VERCEL: "1",
      UPSTASH_REDIS_REST_URL: url,
      UPSTASH_REDIS_REST_TOKEN: "test-token",
      GUESTBOOK_STORE: localVisitorStore,
    }, async () => {
      await withFetch(() => {
        fetched = true;
        throw new Error("insecure durable store must not be called");
      }, async () => {
        const { default: insecure } = await import(`../backend/api/visitors.js?vercel-insecure-${index}`);
        const response = await invoke(insecure, { headers: { "x-forwarded-for": "203.0.113.45" } });
        assert.equal(response.status, 503);
        assert.match(response.body.error, /storage is not configured/i);
      });
    });
    assert.equal(fetched, false, `no request leaves for ${url}`);
  }
});

test("visitors: Upstash path rate limits per hashed IP and persists the count", async () => {
  const { default: visitors } = await import("../backend/api/visitors.js?upstash");
  const calls = [];
  let attempts = 0;
  await withEnv({
    VERCEL: "1",
    UPSTASH_REDIS_REST_URL: "https://redis.example.upstash.io",
    UPSTASH_REDIS_REST_TOKEN: "test-token",
    GUESTBOOK_STORE: localVisitorStore,
  }, async () => {
    await withFetch(async (url, init) => {
      calls.push({ url, init });
      assert.equal(init.headers.Authorization, "Bearer test-token");
      const body = JSON.parse(init.body);
      if (url === "https://redis.example.upstash.io/pipeline") {
        attempts++;
        assert.equal(body[0][0], "INCR");
        assert.match(body[0][1], /^vk:portfolio:visitors:rate:\d+:[a-f0-9]{24}$/);
        assert.deepEqual(body[1].slice(0, 2), ["EXPIRE", body[0][1]]);
        return json([{ result: attempts }, { result: 1 }]);
      }
      assert.equal(url, "https://redis.example.upstash.io");
      if (body[0] === "INCR") return json({ result: 43 });
      if (body[0] === "GET") return json({ result: 42 });
      throw new Error(`unexpected redis command ${body[0]}`);
    }, async () => {
      const accepted = await invoke(visitors, {
        remoteAddress: "10.0.0.5",
        headers: { "x-forwarded-for": "203.0.113.10, 10.0.0.1", "x-forwarded-proto": "https" },
      });
      assert.equal(accepted.status, 200);
      assert.equal(accepted.body.count, 43);
      assert.match(accepted.headers["set-cookie"], /HttpOnly; SameSite=Lax; Secure/);

      const cookieOnly = await invoke(visitors, {
        remoteAddress: "10.0.0.5",
        headers: { cookie: "vk_visit=1", "x-forwarded-for": "203.0.113.10", "x-forwarded-proto": "https" },
      });
      assert.equal(cookieOnly.status, 200);
      assert.equal(cookieOnly.body.count, 42);
      assert.equal(cookieOnly.headers["set-cookie"], undefined);

      attempts = 99;
      const limited = await invoke(visitors, {
        remoteAddress: "10.0.0.5",
        headers: { "x-forwarded-for": "203.0.113.10", "x-forwarded-proto": "https" },
      });
      assert.equal(limited.status, 200);
      assert.equal(limited.body.count, 42);
      assert.equal(limited.headers["set-cookie"], undefined);
    });
  });
  assert.ok(calls.length >= 5);
});

test("contact: disabled with JSON 503 on Vercel/production and still works as a bounded dev mock", async () => {
  const { default: contact } = await import("../backend/api/contact.js?test");
  const payload = {
    name: "Test Person",
    email: "person@example.com",
    message: "Hello from the test.",
    requestId: "req-test-1",
  };

  await withEnv({ VERCEL: "1" }, async () => {
    const production = await invoke(contact, { method: "POST", body: payload });
    assert.equal(production.status, 503);
    assert.equal(production.body.code, "contact_unavailable");
    assert.equal(production.body.delivered, false);
    assert.doesNotMatch(production.text, /dev-mock/);
  });

  await withEnv({ NODE_ENV: "production" }, async () => {
    const production = await invoke(contact, { method: "GET" });
    assert.equal(production.status, 503);
    assert.equal(production.body.code, "contact_unavailable");
  });

  await withEnv({ NODE_ENV: "development" }, async () => {
    const invalid = await invoke(contact, { method: "GET" });
    assert.equal(invalid.status, 405);

    const sent = await invoke(contact, { method: "POST", body: payload });
    assert.equal(sent.status, 200);
    assert.equal(sent.body.ok, true);
    assert.equal(sent.body.duplicate, false);
    assert.equal(sent.body.delivered, false);
    assert.equal(sent.body.mode, "dev-mock");

    const duplicate = await invoke(contact, { method: "POST", body: payload });
    assert.equal(duplicate.status, 200);
    assert.equal(duplicate.body.duplicate, true);
    assert.equal(duplicate.body.id, sent.body.id);

    const badFields = await invoke(contact, { method: "POST", body: { name: "", email: "nope", message: "" } });
    assert.equal(badFields.status, 400);
    assert.deepEqual(Object.keys(badFields.body.fields).sort(), ["email", "message", "name"]);
  });
});

test("music: live playback feeds cover artwork and persists last track locally across restarts", async () => {
  const stateFile = join(tempDir, "music-local.json");
  let tinyUrl = "";
  await withEnv({ TINYROBOT_API_KEY: "test-key", MUSIC_STATE_FILE: stateFile }, async () => {
    await withFetch(url => {
      if (url.startsWith("https://nowplaying-api.tinyrobot.co/playbackstate")) {
        tinyUrl = url;
        return json(playingPayload);
      }
      if (url.startsWith("https://open.spotify.com/oembed")) {
        return json({ thumbnail_url: "https://i.scdn.co/image/abc" });
      }
      throw new Error(`unexpected fetch ${url}`);
    }, async () => {
      const { default: music } = await import("../backend/api/music.js?local-a");
      const response = await invoke(music);
      assert.equal(response.status, 200);
      assert.equal(response.body.track.title, "Test Song");
      assert.equal(response.body.track.artist, "Test Artist");
      assert.equal(response.body.track.cover, "https://i.scdn.co/image/abc");
      assert.equal(response.body.track.playing, true);
      assert.equal(new URL(tinyUrl).searchParams.get("key"), "test-key");
    });

    const saved = JSON.parse(readFileSync(stateFile, "utf8"));
    assert.equal(saved.playing, false);
    assert.equal(saved.url, `https://open.spotify.com/track/${TRACK_ID}`);

    await withFetch(url => {
      assert.ok(url.startsWith("https://nowplaying-api.tinyrobot.co/playbackstate"));
      return json({ isPlaying: false });
    }, async () => {
      const { default: music } = await import("../backend/api/music.js?local-b");
      const response = await invoke(music);
      assert.equal(response.status, 200);
      assert.equal(response.body.track.title, "Test Song");
      assert.equal(response.body.track.cover, "https://i.scdn.co/image/abc");
      assert.equal(response.body.track.playing, false);
    });
  });
});

test("music: Vercel without durable storage does not write local files and rejects non-allowlisted API URLs", async () => {
  const stateFile = join(tempDir, "music-vercel-none.json");
  let called = "";
  await withEnv({
    VERCEL: "1",
    TINYROBOT_API_KEY: "test-key",
    MUSIC_STATE_FILE: stateFile,
    TINYROBOT_API_URL: "http://evil.example/steal",
  }, async () => {
    await withFetch(url => {
      called = url;
      return json({ isPlaying: false });
    }, async () => {
      const { default: music } = await import("../backend/api/music.js?vercel-none");
      const response = await invoke(music);
      assert.equal(response.status, 200);
      assert.equal(response.body.track, null);
    });
  });
  assert.ok(called.startsWith("https://nowplaying-api.tinyrobot.co/playbackstate?"));
  assert.ok(!called.includes("evil.example"));
  assert.equal(existsSync(stateFile), false);
});

test("music: Upstash stores and restores last track without touching local files", async () => {
  const stateFile = join(tempDir, "music-vercel-kv.json");
  let stored = null;
  await withEnv({
    VERCEL: "1",
    TINYROBOT_API_KEY: "test-key",
    MUSIC_STATE_FILE: stateFile,
    UPSTASH_REDIS_REST_URL: "https://redis.example.upstash.io",
    UPSTASH_REDIS_REST_TOKEN: "test-token",
  }, async () => {
    let playing = true;
    await withFetch(async (url, init) => {
      if (url.startsWith("https://redis.example.upstash.io")) {
        assert.equal(init.headers.Authorization, "Bearer test-token");
        const command = JSON.parse(init.body);
        if (command[0] === "GET") {
          assert.deepEqual(command, ["GET", "vk:portfolio:music:last-track"]);
          return json({ result: stored });
        }
        if (command[0] === "SET") {
          assert.equal(command[1], "vk:portfolio:music:last-track");
          stored = command[2];
          return json({ result: "OK" });
        }
        throw new Error(`unexpected redis command ${command[0]}`);
      }
      if (url.startsWith("https://nowplaying-api.tinyrobot.co/playbackstate")) {
        return json(playing ? playingPayload : { isPlaying: false });
      }
      if (url.startsWith("https://open.spotify.com/oembed")) {
        return json({ thumbnail_url: "https://i.scdn.co/image/abc" });
      }
      throw new Error(`unexpected fetch ${url}`);
    }, async () => {
      const { default: first } = await import("../backend/api/music.js?vercel-kv-a");
      const live = await invoke(first);
      assert.equal(live.status, 200);
      assert.equal(live.body.track.title, "Test Song");
      assert.ok(stored, "track was persisted to Redis");
      assert.equal(JSON.parse(stored).playing, false);

      playing = false;
      const { default: restarted } = await import("../backend/api/music.js?vercel-kv-b");
      const paused = await invoke(restarted);
      assert.equal(paused.status, 200);
      assert.equal(paused.body.track.title, "Test Song");
      assert.equal(paused.body.track.cover, "https://i.scdn.co/image/abc");
      assert.equal(paused.body.track.playing, false);
    });
  });
  assert.equal(existsSync(stateFile), false);
});
