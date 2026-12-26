// Public-content sinks in the profile and guestbook only accept safe URLs.
const AVATAR_PATTERN = /^https:\/\/(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:googleusercontent|githubusercontent)\.com(?:\/[^\s"'<>\\]*)?$/i;
const EXTERNAL_HREF = /^https?:\/\//i;
const SAFE_SCHEMES = /^(?:https?:\/\/|mailto:|tel:)/i;

export function safeAvatar(value) {
  return typeof value === "string" && value.length <= 1000 && AVATAR_PATTERN.test(value) ? value : "";
}

export function safeHref(value) {
  if (typeof value !== "string") return null;
  const href = value.trim();
  if (!href || /[\u0000-\u001f\u007f]/.test(href)) return null;
  if (SAFE_SCHEMES.test(href)) return href;
  if ((href.startsWith("/") && !href.startsWith("//")) || href.startsWith("#")) return href;
  return null;
}

export function isExternalHref(href) {
  return EXTERNAL_HREF.test(href);
}
