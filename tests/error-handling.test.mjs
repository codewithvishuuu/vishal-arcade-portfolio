import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("root error boundary shows only a generic recovery message", () => {
  const main = read("frontend/src/main.jsx");
  const boundary = read("frontend/src/components/ErrorBoundary.jsx");

  assert.match(main, /<ErrorBoundary>\s*<BrowserRouter>\s*<App \/>/);
  assert.match(boundary, /Something went wrong/);
  assert.match(boundary, /Please reload the page and try again\./);
  assert.match(boundary, /href="\/"/);
  assert.doesNotMatch(boundary, /\{[^}]*\berror\b|\{[^}]*\.message|\{[^}]*\.stack/i);
});

test("guestbook errors shown to users do not include database or file paths", () => {
  const source = read("frontend/src/lib/guestbook.js");
  assert.doesNotMatch(source, /supabase\/migrations|supabase\/schema\.sql|\.sql\b/i);
});
