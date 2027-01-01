import profile from "./profile.js";

export const SITE_ORIGIN = "https://codewithvishuuu.dev";
export const SITE_LASTMOD = "2026-12-30";

export const siteConfig = {
  name: "Vishal Kumar",
  handle: "codewithvishuuu",
  title: "Vishal Kumar (@codewithvishuuu) - Full-Stack, AI/ML & Cloud Developer",
  description:
    "Vishal Kumar (@codewithvishuuu) is a BCA student at DSPMU, Ranchi, building full-stack, AI/ML and cloud projects: VELOUR, POLITE CHAOS, NEXUS, Editorial Studio, CineMatch.",
  language: "en",
  locale: "en_US",
  themeColor: "#fbfaf7",
  ogImage: "/og-image.jpg",
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: "Vishal Kumar — Full-Stack, AI/ML & Cloud Developer (@codewithvishuuu)",
  personImage: "/avatars/anime.webp",
  twitterCard: "summary_large_image",
  sameAs: [
    "https://github.com/codewithvishuuu",
    "https://dev.to/devvisshuuu",
    "https://www.credly.com/users/vishal-kumar.24e6c7a0",
    "https://www.salesforce.com/trailblazer/y8st09uj4wx86uu47z",
    "https://www.linkedin.com/in/vishal-kumar-805248335",
  ],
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

/** Canonical origin is fixed to the portfolio domain; arguments remain for backwards-compatible callers. */
export function resolveOrigin(configured = "", fallback = "") {
  return normalizeOrigin(SITE_ORIGIN) || normalizeOrigin(configured) || normalizeOrigin(fallback);
}

export function absoluteUrl(pathname, origin = "") {
  const base = normalizeOrigin(origin);
  const raw = String(pathname || "/");
  const path = raw === "/" ? "/" : `/${raw.replace(/^\/+|\/+$/g, "")}`;
  return base ? `${base}${path}` : path;
}

const pageTitle = (label) => `${label} — ${siteConfig.name} (@${siteConfig.handle})`;

const ROUTES = [
  {
    path: "/",
    label: "",
    description: siteConfig.description,
    ogType: "website",
    schemaType: "ProfilePage",
  },
  {
    path: "/projects",
    label: "Projects",
    description:
      "Projects by Vishal Kumar (@codewithvishuuu): VELOUR, POLITE CHAOS, NEXUS and Editorial Studio — full-stack, AI/ML and cloud web apps.",
    schemaType: "CollectionPage",
  },
  {
    path: "/experience",
    label: "Experience & Impact",
    description:
      "Experience and impact archive for Vishal Kumar (@codewithvishuuu), Software Developer & BCA student at DSPMU, Ranchi.",
    schemaType: "CollectionPage",
  },
  {
    path: "/shenanigans",
    label: "Shenanigans",
    description: "Weekend experiments, CLI tools and side projects by Vishal Kumar (@codewithvishuuu).",
    schemaType: "CollectionPage",
  },
  {
    path: "/blogs",
    label: "Blogs",
    description: "Thoughts, notes and tutorials by Vishal Kumar (@codewithvishuuu) on the things he builds and breaks.",
    schemaType: "CollectionPage",
  },
  {
    path: "/guestbook",
    label: "Guestbook",
    description: "Leave a public note for Vishal Kumar (@codewithvishuuu) and other visitors in the guestbook.",
    schemaType: "WebPage",
  },
  {
    path: "/resume",
    label: "Resume",
    description:
      "One-page résumé of Vishal Kumar (@codewithvishuuu), full-stack, AI/ML and cloud developer and BCA student at DSPMU, Ranchi.",
    schemaType: "WebPage",
  },
  {
    path: "/highlights",
    label: "Highlights",
    description:
      "Certifications, milestones and recognition from Vishal Kumar (@codewithvishuuu), including Google Cloud, Cisco and Kaggle credentials.",
    schemaType: "CollectionPage",
  },
  {
    path: "/contact",
    label: "Contact",
    description:
      "Contact Vishal Kumar (@codewithvishuuu) by email or public social channels for opportunities and collaborations.",
    schemaType: "ContactPage",
  },
  {
    path: "/pull-requests",
    label: "Pull Requests",
    description: "Open source pull requests and contributions by Vishal Kumar (@codewithvishuuu) on GitHub.",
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
    canonicalUrl: absoluteUrl(path, SITE_ORIGIN),
    title: route.path === "/" ? siteConfig.title : pageTitle(route.label),
    description: route.description,
    ogType: route.ogType || "website",
    schemaType: route.schemaType || "WebPage",
    image: siteConfig.ogImage,
    imageAlt: siteConfig.ogImageAlt,
    imageWidth: siteConfig.ogImageWidth,
    imageHeight: siteConfig.ogImageHeight,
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
      const description = String(project.description || project.tagline || `A project by ${profile.identity.name}.`)
        .replace(/[*=]/g, "")
        .trim()
        .slice(0, 300);
      return {
        path,
        canonicalPath: path,
        canonicalUrl: absoluteUrl(path, SITE_ORIGIN),
        title: pageTitle(project.name),
        description,
        ogType: "article",
        schemaType: "WebPage",
        image: project.cover || project.image || siteConfig.ogImage,
        imageAlt: project.coverAlt || project.imageAlt || `${project.name} preview`,
        imageWidth: project.cover || project.image ? 1440 : siteConfig.ogImageWidth,
        imageHeight: project.cover || project.image ? 900 : siteConfig.ogImageHeight,
        indexable: true,
      };
    }
    return {
      path,
      canonicalPath: null,
      canonicalUrl: null,
      title: pageTitle("Project not found"),
      description: `The project you were looking for could not be found on ${profile.identity.name}'s portfolio.`,
      ogType: "website",
      schemaType: "WebPage",
      image: siteConfig.ogImage,
      imageAlt: siteConfig.ogImageAlt,
      imageWidth: siteConfig.ogImageWidth,
      imageHeight: siteConfig.ogImageHeight,
      indexable: false,
    };
  }

  return {
    path,
    canonicalPath: null,
    canonicalUrl: null,
    title: pageTitle("Page not found"),
    description: `The page you were looking for could not be found on ${profile.identity.name}'s portfolio.`,
    ogType: "website",
    schemaType: "WebPage",
    image: siteConfig.ogImage,
    imageAlt: siteConfig.ogImageAlt,
    imageWidth: siteConfig.ogImageWidth,
    imageHeight: siteConfig.ogImageHeight,
    indexable: false,
  };
}

/** Sitemap routes: home, projects archive, experience archive and every real project detail page. */
export function publicRoutes() {
  return [
    "/",
    "/projects",
    "/experience",
    ...profile.projects.map((project) => `/projects/${project.id}`),
  ];
}

/** JSON-LD graph: WebSite + Person + ItemList of all real profile projects. */
export function buildStructuredData() {
  const personId = `${SITE_ORIGIN}/#person`;
  const websiteId = `${SITE_ORIGIN}/#website`;

  const website = {
    "@type": "WebSite",
    "@id": websiteId,
    url: `${SITE_ORIGIN}/`,
    name: siteConfig.name,
    alternateName: [siteConfig.handle, "codewithvishuuu.dev"],
  };

  const person = {
    "@type": "Person",
    "@id": personId,
    name: siteConfig.name,
    alternateName: [siteConfig.handle],
    url: `${SITE_ORIGIN}/`,
    jobTitle: "Software Developer & BCA Student",
    affiliation: {
      "@type": "CollegeOrUniversity",
      name: "Dr. Shyama Prasad Mukherjee University, Ranchi",
    },
    image: absoluteUrl(siteConfig.personImage, SITE_ORIGIN),
    sameAs: [...siteConfig.sameAs],
  };

  const itemList = {
    "@type": "ItemList",
    "@id": `${SITE_ORIGIN}/#projects`,
    name: `${siteConfig.name} Projects`,
    numberOfItems: profile.projects.length,
    itemListElement: profile.projects.map((project, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: `${SITE_ORIGIN}/projects/${project.id}`,
      name: project.name,
      description: project.description,
      image: absoluteUrl(project.cover || project.image, SITE_ORIGIN),
    })),
  };

  return {
    "@context": "https://schema.org",
    "@graph": [website, person, itemList],
  };
}

const xmlEscape = (value) => String(value)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export function buildRobots(origin = SITE_ORIGIN) {
  const base = normalizeOrigin(origin) || SITE_ORIGIN;
  return [
    "User-agent: *",
    "Allow: /",
    "",
    `Sitemap: ${base}/sitemap.xml`,
    "",
  ].join("\n");
}

export function buildSitemap(origin = SITE_ORIGIN, lastmod = SITE_LASTMOD) {
  const base = normalizeOrigin(origin) || SITE_ORIGIN;
  const routes = publicRoutes().map((path) => [
    "  <url>",
    `    <loc>${xmlEscape(absoluteUrl(path, base))}</loc>`,
    `    <lastmod>${xmlEscape(lastmod || SITE_LASTMOD)}</lastmod>`,
    "  </url>",
  ].join("\n"));
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...routes,
    "</urlset>",
    "",
  ].join("\n");
}
