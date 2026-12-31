import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sanitizeAnalyticsEvent } from "../frontend/src/lib/analytics.js";

test("analytics events keep only the page origin and path", () => {
  assert.deepEqual(
    sanitizeAnalyticsEvent({ type: "pageview", url: "https://codewithvishuuu.dev/guestbook?code=secret&state=abc#frag" }),
    { type: "pageview", url: "https://codewithvishuuu.dev/guestbook" },
  );
  assert.deepEqual(
    sanitizeAnalyticsEvent({ type: "event", url: "https://codewithvishuuu.dev/?email=user@example.com" }),
    { type: "event", url: "https://codewithvishuuu.dev/" },
  );
  assert.deepEqual(
    sanitizeAnalyticsEvent({ type: "pageview", url: "not a url" }),
    { type: "pageview", url: "/" },
  );
});

test("Vercel Analytics is wired to sanitize events and suppress debug logging", () => {
  const source = readFileSync(new URL("../frontend/src/App.jsx", import.meta.url), "utf8");
  assert.match(source, /<Analytics\s+debug=\{false\}\s+beforeSend=\{sanitizeAnalyticsEvent\}\s*\/>/);
});
