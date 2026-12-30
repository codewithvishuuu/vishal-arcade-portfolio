import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { SITE_ORIGIN, absoluteUrl, getRouteMeta, siteConfig } from "../data/site.js";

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

/** Updates the document head for the given pathname; returns the applied metadata. */
export function applyPageMeta(pathname) {
  const meta = getRouteMeta(pathname);
  const url = meta.indexable ? meta.canonicalUrl || absoluteUrl(meta.canonicalPath || meta.path, SITE_ORIGIN) : "";
  const image = absoluteUrl(meta.image || siteConfig.ogImage, SITE_ORIGIN);
  const imageAlt = meta.imageAlt || siteConfig.ogImageAlt;

  document.title = meta.title;

  setMeta("name", "description", meta.description);
  setMeta("name", "robots", meta.indexable ? "index, follow, max-image-preview:large" : "noindex, follow");
  setCanonical(url);

  setMeta("property", "og:type", meta.ogType || "website");
  setMeta("property", "og:site_name", siteConfig.name);
  setMeta("property", "og:title", meta.title);
  setMeta("property", "og:description", meta.description);
  setMeta("property", "og:url", url);
  setMeta("property", "og:image", image);
  setMeta("property", "og:image:width", meta.imageWidth ? String(meta.imageWidth) : "");
  setMeta("property", "og:image:height", meta.imageHeight ? String(meta.imageHeight) : "");
  setMeta("property", "og:image:alt", imageAlt);

  setMeta("name", "twitter:card", siteConfig.twitterCard);
  setMeta("name", "twitter:title", meta.title);
  setMeta("name", "twitter:description", meta.description);
  setMeta("name", "twitter:image", image);
  setMeta("name", "twitter:image:alt", imageAlt);

  return meta;
}

export default function PageMeta() {
  const { pathname } = useLocation();

  useEffect(() => {
    applyPageMeta(pathname);
  }, [pathname]);

  return null;
}
