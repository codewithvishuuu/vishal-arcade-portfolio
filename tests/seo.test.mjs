import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import profile from "../frontend/src/data/profile.js";
import {
  SITE_ORIGIN, SITE_LASTMOD, siteConfig, normalizeOrigin, resolveOrigin, absoluteUrl,
  getRouteMeta, buildStructuredData, buildRobots, buildSitemap, publicRoutes,
} from "../frontend/src/data/site.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFileSync(join(root, path), "utf8");
const size = (path) => statSync(join(root, path)).size;
const TITLE = "Vishal Kumar — Full-Stack, AI/ML & Cloud Developer (@codewithvishuuu)";
const DESCRIPTION = "Vishal Kumar (@codewithvishuuu) — BCA student at DSPMU, Ranchi — builds full-stack, AI/ML and cloud projects: VELOUR, POLITE CHAOS, NEXUS, Editorial Studio and CineMatch.";
const SAME_AS = [
  "https://github.com/codewithvishuuu",
  "https://dev.to/devvisshuuu",
  "https://www.credly.com/users/vishal-kumar.24e6c7a0",
  "https://www.salesforce.com/trailblazer/y8st09uj4wx86uu47z",
  "https://www.linkedin.com/in/vishal-kumar-805248335",
];
const LEGACY_BRAND = new RegExp("(code\\s*with\\s*vishu(?!u)|codewithvish" + "u(?!u))", "i");

test("site config is fixed to codewithvishuuu.dev with exact branding and verified profiles", () => {
  assert.equal(SITE_ORIGIN, "https://codewithvishuuu.dev");
  assert.equal(SITE_LASTMOD, "2026-12-30");
  assert.equal(siteConfig.name, "Vishal Kumar");
  assert.equal(siteConfig.handle, "codewithvishuuu");
  assert.equal(siteConfig.title, TITLE);
  assert.equal(siteConfig.description, DESCRIPTION);
  for (const token of ["Vishal Kumar", "@codewithvishuuu", "BCA student at DSPMU, Ranchi", "VELOUR", "POLITE CHAOS", "NEXUS", "Editorial Studio", "CineMatch"]) {
    assert.ok(siteConfig.description.includes(token), `description mentions ${token}`);
  }
  assert.deepEqual(siteConfig.sameAs, SAME_AS);
  assert.doesNotMatch(JSON.stringify(siteConfig), LEGACY_BRAND);

  assert.equal(normalizeOrigin("https://Example.com/"), "https://example.com");
  assert.equal(normalizeOrigin("example.com"), "https://example.com");
  for (const bad of ["javascript:alert(1)", "https://user:pass@example.com", "http://", "", null]) {
    assert.equal(normalizeOrigin(bad), "", `rejects ${String(bad)}`);
  }
  assert.equal(resolveOrigin("https://configured.example/", "http://localhost:4173"), SITE_ORIGIN);
  assert.equal(resolveOrigin("", "http://localhost:4173"), SITE_ORIGIN);
  assert.equal(absoluteUrl("/projects", ""), "/projects");
  assert.equal(absoluteUrl("/", SITE_ORIGIN), "https://codewithvishuuu.dev/");
  assert.equal(absoluteUrl("/projects", SITE_ORIGIN), "https://codewithvishuuu.dev/projects");
});

test("route metadata is unique, branded and handles dynamic and unknown project routes", () => {
  const home = getRouteMeta("/");
  assert.equal(home.title, TITLE);
  assert.equal(home.description, DESCRIPTION);
  assert.equal(home.canonicalPath, "/");
  assert.equal(home.canonicalUrl, "https://codewithvishuuu.dev/");
  assert.equal(home.ogType, "website");
  assert.equal(home.image, "/og-image.jpg");
  assert.equal(home.indexable, true);

  const titles = new Set([home.title]);
  for (const path of ["/projects", "/experience", "/shenanigans", "/blogs", "/guestbook", "/resume", "/highlights", "/contact", "/pull-requests"]) {
    const meta = getRouteMeta(path);
    assert.equal(meta.indexable, true, `${path} indexable`);
    assert.equal(meta.canonicalPath, path);
    assert.equal(meta.canonicalUrl, `${SITE_ORIGIN}${path}`);
    assert.ok(meta.title.endsWith(" — Vishal Kumar (@codewithvishuuu)"), `${path} title suffix`);
    assert.ok(meta.description.length >= 50 && meta.description.length <= 180, `${path} description length`);
    assert.ok(!titles.has(meta.title), `${path} title unique`);
    assert.doesNotMatch(JSON.stringify(meta), LEGACY_BRAND);
    titles.add(meta.title);
  }
  assert.equal(getRouteMeta("/blogs/").canonicalPath, "/blogs");
  assert.equal(getRouteMeta("/projects?ref=x").canonicalPath, "/projects");

  const velour = getRouteMeta("/projects/velour");
  assert.equal(velour.title, "VELOUR — Vishal Kumar (@codewithvishuuu)");
  assert.equal(velour.description, profile.projects[0].description);
  assert.equal(velour.canonicalUrl, `${SITE_ORIGIN}/projects/velour`);
  assert.equal(velour.image, "/projects/velour.webp");
  assert.equal(velour.ogType, "article");
  assert.equal(velour.imageWidth, 1440);
  assert.equal(velour.imageHeight, 900);
  assert.equal(velour.indexable, true);

  for (const [path, title] of [["/projects/unknown", "Project not found — Vishal Kumar (@codewithvishuuu)"], ["/missing-page", "Page not found — Vishal Kumar (@codewithvishuuu)"]]) {
    const meta = getRouteMeta(path);
    assert.equal(meta.indexable, false);
    assert.equal(meta.canonicalPath, null);
    assert.equal(meta.canonicalUrl, null);
    assert.equal(meta.title, title);
  }

  assert.deepEqual(publicRoutes(), [
    "/", "/projects", "/experience",
    "/projects/velour", "/projects/polite-chaos-motionlab", "/projects/nexus-game-vault", "/projects/editorial-studio",
  ]);

  profile.projects.push({ id: "demo-project", name: "Demo Project", tagline: "A **demo** project tagline." });
  try {
    const meta = getRouteMeta("/projects/demo-project");
    assert.equal(meta.title, "Demo Project — Vishal Kumar (@codewithvishuuu)");
    assert.equal(meta.description, "A demo project tagline.");
    assert.equal(meta.ogType, "article");
    assert.equal(meta.indexable, true);
    assert.ok(publicRoutes().includes("/projects/demo-project"));
  } finally {
    profile.projects.pop();
  }
});

test("JSON-LD graph exposes WebSite, Person and ItemList with real profile data", () => {
  const home = getRouteMeta("/");
  const data = buildStructuredData(home, SITE_ORIGIN);
  assert.equal(data["@context"], "https://schema.org");
  assert.deepEqual(data["@graph"].map((node) => node["@type"]), ["WebSite", "Person", "ItemList"]);
  const [website, person, list] = data["@graph"];

  assert.equal(website["@id"], `${SITE_ORIGIN}/#website`);
  assert.equal(website.url, `${SITE_ORIGIN}/`);
  assert.equal(website.name, "Vishal Kumar");
  assert.deepEqual(website.alternateName, ["codewithvishuuu", "codewithvishuuu.dev"]);

  assert.equal(person["@id"], `${SITE_ORIGIN}/#person`);
  assert.equal(person.name, "Vishal Kumar");
  assert.deepEqual(person.alternateName, ["codewithvishuuu"]);
  assert.equal(person.url, `${SITE_ORIGIN}/`);
  assert.equal(person.jobTitle, "Software Developer & BCA Student");
  assert.deepEqual(person.affiliation, {
    "@type": "CollegeOrUniversity",
    name: "Dr. Shyama Prasad Mukherjee University, Ranchi",
  });
  assert.equal(person.image, `${SITE_ORIGIN}/avatars/anime.webp`);
  assert.deepEqual(person.sameAs, SAME_AS);
  assert.ok(person.sameAs.every((url) => !url.includes("/u/me")));

  assert.equal(list.numberOfItems, profile.projects.length);
  assert.equal(list.itemListElement.length, profile.projects.length);
  profile.projects.forEach((project, index) => {
    const item = list.itemListElement[index];
    assert.equal(item["@type"], "ListItem");
    assert.equal(item.position, index + 1);
    assert.equal(item.url, `${SITE_ORIGIN}/projects/${project.id}`);
    assert.equal(item.name, project.name);
    assert.equal(item.description, project.description);
    assert.equal(item.image, `${SITE_ORIGIN}${project.image}`);
    assert.ok(existsSync(join(root, "frontend/public", project.image.replace(/^\//, ""))));
  });
});

test("robots.txt and sitemap.xml use the fixed domain and exact public routes", () => {
  const robots = buildRobots();
  assert.match(robots, /^User-agent: \*$/m);
  assert.match(robots, /^Allow: \/$/m);
  assert.match(robots, /^Sitemap: https:\/\/codewithvishuuu\.dev\/sitemap\.xml$/m);
  assert.equal(read("frontend/public/robots.txt"), robots);

  const sitemap = buildSitemap();
  assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(sitemap, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.deepEqual(locs, [
    "https://codewithvishuuu.dev/",
    "https://codewithvishuuu.dev/projects",
    "https://codewithvishuuu.dev/experience",
    "https://codewithvishuuu.dev/projects/velour",
    "https://codewithvishuuu.dev/projects/polite-chaos-motionlab",
    "https://codewithvishuuu.dev/projects/nexus-game-vault",
    "https://codewithvishuuu.dev/projects/editorial-studio",
  ]);
  assert.equal((sitemap.match(/<lastmod>2026-12-30<\/lastmod>/g) || []).length, locs.length);
  assert.equal(read("frontend/public/sitemap.xml"), sitemap);
  assert.match(buildSitemap(SITE_ORIGIN, "2026-12-25"), /<lastmod>2026-12-25<\/lastmod>/);
});

test("SEO assets, head template, PageMeta wiring and cache headers stay wired up", () => {
  for (const [path, maxBytes] of [
    ["frontend/public/og-image.jpg", 120_000],
    ["frontend/public/avatars/portrait.webp", 50_000],
    ["frontend/public/avatars/anime.webp", 120_000],
    ["frontend/public/assets/bmc-cup.webp", 100_000],
    ["frontend/public/fonts/caveat.woff2", 30_000],
    ["frontend/public/favicon.ico", 20_000],
    ["frontend/public/favicon.png", 10_000],
    ["frontend/public/favicon-48x48.png", 10_000],
    ["frontend/public/favicon-192x192.png", 80_000],
    ["frontend/public/favicon-512x512.png", 400_000],
    ["frontend/public/apple-touch-icon.png", 60_000],
  ]) {
    assert.ok(existsSync(join(root, path)), `${path} exists`);
    assert.ok(size(path) <= maxBytes, `${path} stays within ${maxBytes} bytes (${size(path)})`);
  }
  const animeMagic = readFileSync(join(root, "frontend/public/avatars/anime.webp")).subarray(0, 12).toString("latin1");
  assert.ok(animeMagic.startsWith("RIFF") && animeMagic.endsWith("WEBP"), "anime avatar is a real WebP file");
  assert.ok(!existsSync(join(root, "frontend/public", ["vishal", "kumar.jpg"].join("-"))), "real portrait photo is absent from public assets");
  assert.ok(size("frontend/public/avatars/portrait.webp") < size("frontend/public/og-image.jpg") * 2, "portrait avatar is optimized for display size");

  const html = read("frontend/index.html");
  assert.match(html, /<title>Vishal Kumar — Full-Stack, AI\/ML & Cloud Developer \(@codewithvishuuu\)<\/title>/);
  assert.ok(html.includes(`<meta name="description" content="${DESCRIPTION}" />`));
  assert.match(html, /<meta name="robots" content="index, follow, max-image-preview:large" \/>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/codewithvishuuu\.dev\/" \/>/);
  assert.match(html, /<meta property="og:type" content="website" \/>/);
  assert.match(html, /<meta property="og:site_name" content="Vishal Kumar" \/>/);
  assert.match(html, /<meta property="og:url" content="https:\/\/codewithvishuuu\.dev\/" \/>/);
  assert.match(html, /<meta property="og:image" content="https:\/\/codewithvishuuu\.dev\/og-image\.jpg" \/>/);
  assert.match(html, /<meta name="twitter:card" content="summary_large_image" \/>/);
  assert.match(html, /<link rel="icon" href="\/favicon\.ico"/);
  assert.match(html, /<link rel="icon" type="image\/png" sizes="32x32" href="\/favicon\.png" \/>/);
  assert.match(html, /<link rel="icon" type="image\/png" sizes="48x48" href="\/favicon-48x48\.png" \/>/);
  assert.match(html, /<link rel="icon" type="image\/png" sizes="192x192" href="\/favicon-192x192\.png" \/>/);
  assert.match(html, /<link rel="icon" type="image\/png" sizes="512x512" href="\/favicon-512x512\.png" \/>/);
  assert.match(html, /rel="apple-touch-icon" href="\/apple-touch-icon\.png" sizes="180x180"/);
  assert.match(html, /<script src="\/theme-init\.js" defer><\/script>/);
  assert.match(html, /<!--noscript-->/);
  assert.doesNotMatch(html, LEGACY_BRAND);

  const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(ldMatch, "inline JSON-LD exists");
  const parsed = JSON.parse(ldMatch[1]);
  assert.deepEqual(parsed, buildStructuredData(getRouteMeta("/"), SITE_ORIGIN));
  const withoutJsonLd = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "");
  assert.doesNotMatch(withoutJsonLd, /<script(?![^>]*\bsrc=)[^>]*>/i, "no executable inline scripts in the HTML template");

  const pageMeta = read("frontend/src/components/PageMeta.jsx");
  for (const token of ["document.title", "canonical", "og:title", "og:description", "og:url", "og:image", "twitter:title", "twitter:description"]) {
    assert.ok(pageMeta.includes(token), `PageMeta updates ${token}`);
  }
  assert.doesNotMatch(pageMeta, LEGACY_BRAND);
  for (const page of ["Home", "Projects", "Experience", "ProjectDetail"]) {
    const source = read(`frontend/src/pages/${page}.jsx`);
    assert.match(source, /import PageMeta from "\.\.\/components\/PageMeta\.jsx";/, `${page} imports PageMeta`);
    assert.match(source, /<PageMeta \/>/, `${page} renders PageMeta`);
  }
  assert.match(read("frontend/src/App.jsx"), /<PageMeta \/>/);
  assert.ok(existsSync(join(root, "frontend/public/robots.txt")));
  assert.ok(existsSync(join(root, "frontend/public/sitemap.xml")));

  assert.match(read("frontend/vite.config.js"), /seoPlugin/);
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
