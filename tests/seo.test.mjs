import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import profile from "../frontend/src/data/profile.js";
import {
  SITE_ORIGIN, siteConfig, normalizeOrigin, resolveOrigin, absoluteUrl,
  getRouteMeta, buildStructuredData, buildRobots, buildSitemap, publicRoutes,
} from "../frontend/src/data/site.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFileSync(join(root, path), "utf8");
const size = (path) => statSync(join(root, path)).size;

test("site config is centralized, profile-driven and never invents a domain", () => {
  assert.equal(SITE_ORIGIN, "");
  assert.equal(siteConfig.name, profile.identity.name);
  assert.equal(siteConfig.title, profile.meta.title);
  assert.equal(siteConfig.description, profile.meta.description);
  assert.equal(normalizeOrigin("https://Example.com/"), "https://example.com");
  assert.equal(normalizeOrigin("example.com"), "https://example.com");
  for (const bad of ["javascript:alert(1)", "https://user:pass@example.com", "http://", "", null]) {
    assert.equal(normalizeOrigin(bad), "", `rejects ${String(bad)}`);
  }
  assert.equal(resolveOrigin("", ""), "", "unset domain stays empty");
  assert.equal(resolveOrigin("https://configured.example/", "http://localhost:4173"), "https://configured.example");
  assert.equal(resolveOrigin("", "http://localhost:4173"), "http://localhost:4173");
  assert.equal(absoluteUrl("/projects", ""), "/projects");
  assert.equal(absoluteUrl("/", "https://configured.example"), "https://configured.example/");
  assert.equal(absoluteUrl("/projects", "https://configured.example"), "https://configured.example/projects");
});

test("route metadata is unique, accurate and handles dynamic and unknown project routes", () => {
  const home = getRouteMeta("/");
  assert.equal(home.title, profile.meta.title);
  assert.equal(home.description, profile.meta.description);
  assert.equal(home.canonicalPath, "/");
  assert.equal(home.schemaType, "ProfilePage");
  assert.equal(home.ogType, "profile");
  assert.equal(home.indexable, true);

  const titles = new Set([home.title]);
  for (const path of ["/projects", "/experience", "/shenanigans", "/blogs", "/guestbook", "/resume", "/highlights", "/contact", "/pull-requests"]) {
    const meta = getRouteMeta(path);
    assert.equal(meta.indexable, true, `${path} indexable`);
    assert.equal(meta.canonicalPath, path);
    assert.ok(meta.title.endsWith(` · ${profile.identity.name}`), `${path} title suffix`);
    assert.ok(meta.description.length >= 50 && meta.description.length <= 180, `${path} description length`);
    assert.ok(!titles.has(meta.title), `${path} title unique`);
    titles.add(meta.title);
  }
  assert.equal(getRouteMeta("/blogs/").canonicalPath, "/blogs");
  assert.equal(getRouteMeta("/projects?ref=x").canonicalPath, "/projects");

  for (const [path, title] of [["/projects/unknown", "Project not found · Vishal Kumar"], ["/missing-page", "Page not found · Vishal Kumar"]]) {
    const meta = getRouteMeta(path);
    assert.equal(meta.indexable, false);
    assert.equal(meta.canonicalPath, null);
    assert.equal(meta.title, title);
  }

  profile.projects.push({ id: "demo-project", name: "Demo Project", tagline: "A **demo** project tagline." });
  try {
    const meta = getRouteMeta("/projects/demo-project");
    assert.equal(meta.title, "Demo Project · Vishal Kumar");
    assert.equal(meta.description, "A demo project tagline.");
    assert.equal(meta.ogType, "article");
    assert.equal(meta.indexable, true);
    assert.ok(publicRoutes().includes("/projects/demo-project"));
  } finally {
    profile.projects.pop();
  }
});

test("JSON-LD graph exposes Person, WebSite and page nodes with real profile data", () => {
  const origin = "https://configured.example";
  const home = getRouteMeta("/");
  const data = buildStructuredData(home, origin);
  assert.equal(data["@context"], "https://schema.org");
  assert.deepEqual(data["@graph"].map((node) => node["@type"]), ["Person", "WebSite", "ProfilePage"]);
  const [person, website, page] = data["@graph"];
  assert.equal(person.name, profile.identity.name);
  assert.equal(person.url, `${origin}/`);
  assert.equal(person.image, `${origin}${profile.identity.avatar}`);
  assert.equal(person.jobTitle, profile.identity.role);
  assert.equal(person.email, profile.links.email);
  assert.deepEqual(person.sameAs, [profile.links.github, profile.links.linkedin, profile.links.leetcode, profile.links.devto, profile.links.trailblazer, profile.links.discord]);
  assert.ok(person.knowsAbout.includes("AI/ML"));
  assert.equal(website.url, `${origin}/`);
  assert.equal(website.publisher["@id"], person["@id"]);
  assert.equal(page.url, `${origin}/`);
  assert.equal(page.mainEntity["@id"], person["@id"]);
  assert.equal(page.primaryImageOfPage.url, `${origin}${siteConfig.ogImage}`);

  const projects = buildStructuredData(getRouteMeta("/projects"), origin);
  assert.deepEqual(projects["@graph"].map((node) => node["@type"]), ["Person", "WebSite", "CollectionPage"]);
  assert.equal(projects["@graph"][2].url, `${origin}/projects`);
  assert.equal(projects["@graph"][2].mainEntity, undefined);

  const contact = buildStructuredData(getRouteMeta("/contact"), origin);
  assert.equal(contact["@graph"][2]["@type"], "ContactPage");

  const withoutDomain = buildStructuredData(home, "");
  assert.equal(withoutDomain["@graph"][0].url, "/");
  assert.equal(withoutDomain["@graph"][2].url, "/");
});

test("robots.txt and sitemap.xml derive every absolute URL from the configured origin", () => {
  const origin = "https://configured.example";
  const robots = buildRobots(origin);
  assert.match(robots, /^User-agent: \*$/m);
  assert.match(robots, /^Allow: \/$/m);
  assert.match(robots, /^Disallow: \/api\/$/m);
  assert.match(robots, /^Sitemap: https:\/\/configured\.example\/sitemap\.xml$/m);

  const sitemap = buildSitemap(origin, "2026-12-25");
  assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(sitemap, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.equal(locs.length, publicRoutes().length);
  for (const path of ["/", "/projects", "/guestbook", "/contact", "/pull-requests"]) {
    assert.ok(locs.includes(path === "/" ? `${origin}/` : `${origin}${path}`), `sitemap includes ${path}`);
  }
  assert.ok(locs.every((loc) => loc.startsWith(`${origin}/`)));
  assert.match(sitemap, /<lastmod>2026-12-25<\/lastmod>/);

  const localRobots = buildRobots("");
  assert.match(localRobots, /^User-agent: \*$/m);
  assert.doesNotMatch(localRobots, /Sitemap:/);
  const localSitemap = buildSitemap("", "2026-12-25");
  assert.doesNotMatch(localSitemap, /<loc>/);
  assert.doesNotMatch(localSitemap, /https:\/\/configured\.example/);
});

test("SEO assets, head template and cache headers stay wired up", () => {
  for (const [path, maxBytes] of [
    ["frontend/public/og-image.jpg", 120_000],
    ["frontend/public/avatars/portrait.webp", 50_000],
    ["frontend/public/avatars/anime.webp", 30_000],
    ["frontend/public/assets/bmc-cup.webp", 100_000],
    ["frontend/public/fonts/caveat.woff2", 30_000],
    ["frontend/public/favicon.ico", 20_000],
    ["frontend/public/favicon.png", 10_000],
    ["frontend/public/apple-touch-icon.png", 60_000],
  ]) {
    assert.ok(existsSync(join(root, path)), `${path} exists`);
    assert.ok(size(path) <= maxBytes, `${path} stays within ${maxBytes} bytes (${size(path)})`);
  }
  assert.ok(size("frontend/public/avatars/portrait.webp") < size("frontend/public/og-image.jpg") * 2, "portrait avatar is optimized for display size");

  const html = read("frontend/index.html");
  assert.match(html, /<!--seo-->/);
  assert.match(html, /<!--noscript-->/);
  assert.match(html, /<script src="\/theme-init\.js" defer><\/script>/);
  assert.match(html, /rel="icon" href="\/favicon\.ico"/);
  assert.match(html, /rel="apple-touch-icon" href="\/apple-touch-icon\.png"/);
  assert.match(html, /rel="preload" href="\/avatars\/anime\.webp" as="image"/);
  assert.match(html, /rel="preload" href="\/fonts\/geist\.woff2"/);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i, "no inline scripts in the HTML template");
  assert.match(read("frontend/vite.config.js"), /seoPlugin/);
  assert.match(read("frontend/seo-plugin.js"), /configurePreviewServer/);
  assert.match(read("frontend/seo-plugin.js"), /VERCEL_PROJECT_PRODUCTION_URL/);
  assert.doesNotMatch(read("frontend/src/lib/seo.js"), /dangerouslySetInnerHTML/);
  assert.doesNotMatch(read("frontend/src/data/profile.js"), /fixtures\.js/, "dev fixtures are isolated from the production profile module");
  assert.ok(existsSync(join(root, "frontend/src/data/profile-dev.js")));

  const config = JSON.parse(read("vercel.json"));
  const cacheRule = (source) => config.headers.find((entry) => entry.source === source)?.headers.find((h) => h.key === "Cache-Control")?.value;
  assert.equal(cacheRule("/assets/index-(.*)"), "public, max-age=31536000, immutable");
  assert.equal(cacheRule("/assets/bmc-(.*)"), "public, max-age=604800");
  assert.equal(cacheRule("/fonts/(.*)"), "public, max-age=2592000");
  assert.equal(cacheRule("/avatars/(.*)"), "public, max-age=2592000");
  assert.equal(cacheRule("/og-image.jpg"), "public, max-age=604800");
  for (const path of ["/favicon.ico", "/favicon.png", "/apple-touch-icon.png"]) assert.equal(cacheRule(path), "public, max-age=604800");
  assert.equal(read(".env.example").includes("VITE_SITE_URL"), true, "domain env variable is documented");
});
