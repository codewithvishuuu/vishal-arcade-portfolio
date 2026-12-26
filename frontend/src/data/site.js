import profile from "./profile.js";

/**
 * Central SEO/domain configuration.
 *
 * The final custom domain is not decided yet, so SITE_ORIGIN stays empty
 * instead of inventing one. Set VITE_SITE_URL at build time (or connect the
 * domain on Vercel, which provides VERCEL_PROJECT_PRODUCTION_URL) and
 * canonical URLs, Open Graph URLs, robots.txt and sitemap.xml update together.
 */
export const SITE_ORIGIN = "";

export const siteConfig = {
  name: profile.identity.name,
  title: profile.meta.title,
  description: profile.meta.description,
  language: "en",
  locale: "en_US",
  themeColor: "#fbfaf7",
  ogImage: "/og-image.jpg",
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: `${profile.identity.name} — ${profile.identity.role}`,
  twitterCard: "summary_large_image",
};

export function normalizeOrigin(value) {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return "";
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) return "";
    return `${url.protocol}//${url.host}`.replace(/\/+$/, "");
  } catch {
    return "";
  }
}

/** Prefer the configured domain, then the central constant, then a real runtime/Vercel origin. */
export function resolveOrigin(configured = "", fallback = "") {
  return normalizeOrigin(configured) || normalizeOrigin(SITE_ORIGIN) || normalizeOrigin(fallback);
}

export function absoluteUrl(pathname, origin = "") {
  const base = normalizeOrigin(origin);
  const raw = String(pathname || "/");
  const path = raw === "/" ? "/" : `/${raw.replace(/^\/+|\/+$/g, "")}`;
  return base ? `${base}${path}` : path;
}

const pageTitle = (label) => `${label} · ${profile.identity.name}`;

const ROUTES = [
  {
    path: "/",
    label: "",
    description: siteConfig.description,
    ogType: "profile",
    schemaType: "ProfilePage",
  },
  {
    path: "/projects",
    label: "Projects",
    description: "Projects by Vishal Kumar spanning AI/ML, cloud computing, and developer tools.",
    schemaType: "CollectionPage",
  },
  {
    path: "/experience",
    label: "Experience",
    description: "Experience and impact archive for Vishal Kumar, a Computer Science student focused on AI/ML and cloud computing.",
    schemaType: "CollectionPage",
  },
  {
    path: "/shenanigans",
    label: "Shenanigans",
    description: "Weekend experiments, CLI tools, and side projects by Vishal Kumar.",
    schemaType: "CollectionPage",
  },
  {
    path: "/blogs",
    label: "Blogs",
    description: "Thoughts, notes, and tutorials by Vishal Kumar on the things he builds and breaks.",
    schemaType: "CollectionPage",
  },
  {
    path: "/guestbook",
    label: "Guestbook",
    description: "Leave a public note for Vishal Kumar and other visitors in the guestbook.",
    schemaType: "WebPage",
  },
  {
    path: "/resume",
    label: "Resume",
    description: "One-page résumé of Vishal Kumar, a Computer Science student focused on AI, machine learning, and cloud computing.",
    schemaType: "WebPage",
  },
  {
    path: "/highlights",
    label: "Highlights",
    description: "Moments, milestones, and recognition from Vishal Kumar's projects and work.",
    schemaType: "CollectionPage",
  },
  {
    path: "/contact",
    label: "Contact",
    description: "Contact Vishal Kumar by email or public social channels for opportunities and collaborations.",
    schemaType: "ContactPage",
  },
  {
    path: "/pull-requests",
    label: "Pull Requests",
    description: "Open source pull requests and contributions by Vishal Kumar on GitHub.",
    schemaType: "CollectionPage",
  },
];

function cleanPath(pathname) {
  const raw = String(pathname || "/").split(/[?#]/)[0];
  if (!raw || raw === "/") return "/";
  return `/${raw.replace(/^\/+|\/+$/g, "")}`;
}

function metaFor(route, path) {
  return {
    path,
    canonicalPath: path,
    title: route.path === "/" ? siteConfig.title : pageTitle(route.label),
    description: route.description,
    ogType: route.ogType || "website",
    schemaType: route.schemaType || "WebPage",
    indexable: true,
  };
}

/** Route metadata for runtime <head> updates and for build-time sitemap generation. */
export function getRouteMeta(pathname = "/") {
  const path = cleanPath(pathname);
  const route = ROUTES.find((item) => item.path === path);
  if (route) return metaFor(route, path);

  if (path.startsWith("/projects/")) {
    const project = profile.projects.find((item) => `/projects/${item.id}` === path);
    if (project) {
      const description = String(project.tagline || project.description || `A project by ${profile.identity.name}.`)
        .replace(/[*=]/g, "")
        .trim()
        .slice(0, 300);
      return {
        path,
        canonicalPath: path,
        title: pageTitle(project.name),
        description,
        ogType: "article",
        schemaType: "WebPage",
        indexable: true,
      };
    }
    return {
      path,
      canonicalPath: null,
      title: pageTitle("Project not found"),
      description: "The project you were looking for could not be found on Vishal Kumar's portfolio.",
      ogType: "website",
      schemaType: "WebPage",
      indexable: false,
    };
  }

  return {
    path,
    canonicalPath: null,
    title: pageTitle("Page not found"),
    description: "The page you were looking for could not be found on Vishal Kumar's portfolio.",
    ogType: "website",
    schemaType: "WebPage",
    indexable: false,
  };
}

export function publicRoutes() {
  return [
    ...ROUTES.map((route) => route.path),
    ...profile.projects.map((project) => `/projects/${project.id}`),
  ];
}

function socialProfiles() {
  const { links } = profile;
  return [
    links.github, links.linkedin, links.leetcode, links.devto, links.npm,
    links.x, links.trailblazer, links.discord, links.website,
  ].filter((value) => typeof value === "string" && /^https?:\/\//i.test(value));
}

/** JSON-LD graph: Person + WebSite + the current page (ProfilePage/CollectionPage/WebPage). */
export function buildStructuredData(meta, origin = "") {
  const base = normalizeOrigin(origin);
  const home = absoluteUrl("/", base);
  const pageUrl = absoluteUrl(meta.canonicalPath || meta.path, base);
  const personId = `${home}#person`;
  const websiteId = `${home}#website`;
  const image = absoluteUrl(profile.identity.avatar, base);
  const sameAs = socialProfiles();

  const person = {
    "@type": "Person",
    "@id": personId,
    name: profile.identity.name,
    url: home,
    image,
    jobTitle: profile.identity.role,
    description: profile.intro,
    knowsAbout: (profile.chips || []).map((chip) => chip.label).filter(Boolean),
    ...(profile.links.email ? { email: profile.links.email } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };

  const website = {
    "@type": "WebSite",
    "@id": websiteId,
    name: siteConfig.name,
    url: home,
    description: siteConfig.description,
    inLanguage: siteConfig.language,
    publisher: { "@id": personId },
  };

  const webpage = {
    "@type": meta.schemaType || "WebPage",
    "@id": `${pageUrl}#webpage`,
    url: pageUrl,
    name: meta.title,
    description: meta.description,
    isPartOf: { "@id": websiteId },
    about: { "@id": personId },
    inLanguage: siteConfig.language,
    primaryImageOfPage: {
      "@type": "ImageObject",
      url: absoluteUrl(siteConfig.ogImage, base),
      width: siteConfig.ogImageWidth,
      height: siteConfig.ogImageHeight,
    },
    ...(meta.schemaType === "ProfilePage" ? { mainEntity: { "@id": personId } } : {}),
  };

  return { "@context": "https://schema.org", "@graph": [person, website, webpage] };
}

const xmlEscape = (value) => String(value)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export function buildRobots(origin = "") {
  const base = normalizeOrigin(origin);
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /api/",
    ...(base ? ["", `Sitemap: ${base}/sitemap.xml`] : []),
    "",
  ].join("\n");
}

export function buildSitemap(origin = "", lastmod = new Date().toISOString().slice(0, 10)) {
  const base = normalizeOrigin(origin);
  const routes = base
    ? publicRoutes().map((path) => [
      "  <url>",
      `    <loc>${xmlEscape(absoluteUrl(path, base))}</loc>`,
      `    <lastmod>${xmlEscape(lastmod)}</lastmod>`,
      "  </url>",
    ].join("\n"))
    : [];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    base
      ? '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
      : '<!-- Set VITE_SITE_URL (or deploy on Vercel) to populate absolute sitemap URLs. -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...routes,
    "</urlset>",
    "",
  ].join("\n");
}
