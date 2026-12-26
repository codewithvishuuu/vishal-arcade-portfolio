import {
  siteConfig, getRouteMeta, buildStructuredData, buildRobots, buildSitemap,
  absoluteUrl, normalizeOrigin, resolveOrigin,
} from "./src/data/site.js";
import profile from "./src/data/profile.js";

const escapeHtml = (value) => String(value)
  .replace(/&/g, "&amp;").replace(/"/g, "&quot;")
  .replace(/</g, "&lt;").replace(/>/g, "&gt;");

const escapeJsonLd = (value) => JSON.stringify(value).replace(/</g, "\\u003c");

function vercelOrigin(env) {
  const host = env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || "";
  return host ? `https://${String(host).replace(/^https?:\/\//, "").replace(/\/+$/, "")}` : "";
}

/** Origin used for build-time canonical/OG/sitemap files. Never invents a custom domain. */
export function resolveBuildOrigin(env) {
  const configured = env.VITE_SITE_URL || env.SITE_URL || process.env.VITE_SITE_URL || process.env.SITE_URL || "";
  return resolveOrigin(configured, vercelOrigin(env));
}

export function renderHeadTags(meta, origin = "") {
  const base = normalizeOrigin(origin);
  const canonicalUrl = absoluteUrl(meta.canonicalPath || meta.path, base);
  const image = base ? absoluteUrl(siteConfig.ogImage, base) : siteConfig.ogImage;
  const tags = [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="robots" content="${meta.indexable ? "index, follow, max-image-preview:large" : "noindex, follow"}" />`,
    meta.indexable && base ? `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />` : "",
    `<meta property="og:site_name" content="${escapeHtml(siteConfig.name)}" />`,
    `<meta property="og:locale" content="${escapeHtml(siteConfig.locale)}" />`,
    `<meta property="og:type" content="${escapeHtml(meta.ogType)}" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    meta.indexable && base ? `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />` : "",
    `<meta property="og:image" content="${escapeHtml(image)}" />`,
    `<meta property="og:image:width" content="${siteConfig.ogImageWidth}" />`,
    `<meta property="og:image:height" content="${siteConfig.ogImageHeight}" />`,
    `<meta property="og:image:alt" content="${escapeHtml(siteConfig.ogImageAlt)}" />`,
    `<meta name="twitter:card" content="${escapeHtml(siteConfig.twitterCard)}" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(image)}" />`,
    `<meta name="twitter:image:alt" content="${escapeHtml(siteConfig.ogImageAlt)}" />`,
    `<script type="application/ld+json" id="vk-structured-data">${escapeJsonLd(buildStructuredData(meta, base))}</script>`,
  ];
  return tags.filter(Boolean).join("\n    ");
}

function renderNoscript() {
  const name = escapeHtml(siteConfig.name);
  const role = escapeHtml(profile.identity.role);
  const description = escapeHtml(siteConfig.description);
  const links = [];
  if (profile.links.email) links.push(`<a href="mailto:${escapeHtml(profile.links.email)}">Email</a>`);
  if (profile.links.github) links.push(`<a href="${escapeHtml(profile.links.github)}">GitHub</a>`);
  links.push('<a href="/projects">Projects</a>', '<a href="/resume">Résumé</a>', '<a href="/guestbook">Guestbook</a>');
  return `<noscript>
      <h1>${name}</h1>
      <p>${role}</p>
      <p>${description}</p>
      <p>${links.join(" · ")}</p>
    </noscript>`;
}

/** Vercel/Vite build + local preview/dev handler for robots.txt, sitemap.xml and static head metadata. */
export default function seoPlugin(env = {}) {
  const buildOrigin = resolveBuildOrigin(env);
  const homeMeta = getRouteMeta("/");

  function middleware(req, res, next) {
    const pathname = new URL(req.url || "/", "http://localhost").pathname;
    if (pathname !== "/robots.txt" && pathname !== "/sitemap.xml") return next();
    const host = req.headers.host || "localhost";
    const forwarded = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim();
    const proto = forwarded || (req.socket?.encrypted ? "https" : "http");
    const origin = buildOrigin || normalizeOrigin(`${proto}://${host}`);
    res.statusCode = 200;
    res.setHeader("Content-Type", pathname === "/robots.txt" ? "text/plain; charset=utf-8" : "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache");
    res.end(pathname === "/robots.txt" ? buildRobots(origin) : buildSitemap(origin));
  }

  return {
    name: "portfolio-seo",
    transformIndexHtml(html) {
      const head = renderHeadTags(homeMeta, buildOrigin);
      const body = renderNoscript();
      let output = html.includes("<!--seo-->")
        ? html.replace("<!--seo-->", head)
        : html.replace("</head>", `    ${head}\n  </head>`);
      output = output.includes("<!--noscript-->")
        ? output.replace("<!--noscript-->", body)
        : output.replace("</body>", `    ${body}\n  </body>`);
      return output;
    },
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "robots.txt", source: buildRobots(buildOrigin) });
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: buildSitemap(buildOrigin) });
    },
  };
}
