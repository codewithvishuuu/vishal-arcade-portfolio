import { siteConfig, getRouteMeta, buildStructuredData, absoluteUrl, resolveOrigin } from "../data/site.js";

function setMeta(attribute, key, content) {
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!content) {
    element?.remove();
    return;
  }
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute("content", content);
}

function setCanonical(href) {
  let element = document.head.querySelector('link[rel="canonical"]');
  if (!href) {
    element?.remove();
    return;
  }
  if (!element) {
    element = document.createElement("link");
    element.setAttribute("rel", "canonical");
    document.head.appendChild(element);
  }
  element.setAttribute("href", href);
}

function setStructuredData(data) {
  let script = document.getElementById("vk-structured-data");
  if (!data) {
    script?.remove();
    return;
  }
  if (!script) {
    script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = "vk-structured-data";
    document.head.appendChild(script);
  }
  // Escape "<" so profile strings can never close the JSON-LD data block.
  script.textContent = JSON.stringify(data).replace(/</g, "\\u003c");
}

/** Applies route-specific title, description, canonical, Open Graph, Twitter and JSON-LD metadata. */
export function applyRouteSeo(pathname, origin) {
  const meta = getRouteMeta(pathname);
  const runtimeOrigin = resolveOrigin(
    import.meta.env.VITE_SITE_URL,
    origin || (typeof window !== "undefined" ? window.location.origin : ""),
  );
  const url = absoluteUrl(meta.canonicalPath || meta.path, runtimeOrigin);
  const image = absoluteUrl(meta.image || siteConfig.ogImage, runtimeOrigin);
  const imageAlt = meta.imageAlt || siteConfig.ogImageAlt;

  document.title = meta.title;

  setMeta("name", "description", meta.description);
  setMeta("name", "robots", meta.indexable ? "index, follow, max-image-preview:large" : "noindex, follow");
  setCanonical(meta.indexable ? url : null);

  setMeta("property", "og:site_name", siteConfig.name);
  setMeta("property", "og:locale", siteConfig.locale);
  setMeta("property", "og:type", meta.ogType);
  setMeta("property", "og:title", meta.title);
  setMeta("property", "og:description", meta.description);
  setMeta("property", "og:url", meta.indexable ? url : null);
  setMeta("property", "og:image", image);
  setMeta("property", "og:image:width", meta.imageWidth ? String(meta.imageWidth) : "");
  setMeta("property", "og:image:height", meta.imageHeight ? String(meta.imageHeight) : "");
  setMeta("property", "og:image:alt", imageAlt);

  setMeta("name", "twitter:card", siteConfig.twitterCard);
  setMeta("name", "twitter:title", meta.title);
  setMeta("name", "twitter:description", meta.description);
  setMeta("name", "twitter:image", image);
  setMeta("name", "twitter:image:alt", imageAlt);

  setStructuredData(meta.indexable ? buildStructuredData(meta, runtimeOrigin) : null);
  return meta;
}
