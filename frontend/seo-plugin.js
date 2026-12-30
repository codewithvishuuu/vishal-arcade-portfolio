import { siteConfig } from "./src/data/site.js";
import profile from "./src/data/profile.js";

const escapeHtml = (value) => String(value)
  .replace(/&/g, "&amp;").replace(/"/g, "&quot;")
  .replace(/</g, "&lt;").replace(/>/g, "&gt;");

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

/** Injects the static noscript fallback; route metadata lives in PageMeta and static public/robots.txt + sitemap.xml. */
export default function seoPlugin() {
  return {
    name: "portfolio-seo",
    transformIndexHtml(html) {
      const body = renderNoscript();
      return html.includes("<!--noscript-->")
        ? html.replace("<!--noscript-->", body)
        : html.replace("</body>", `    ${body}\n  </body>`);
    },
  };
}
