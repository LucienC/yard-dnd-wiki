// What search engines and link previews read: descriptions, preview pictures,
// canonical addresses, sitemap.xml and robots.txt. Addresses need the site's full
// URL, which only the publishing workflow knows (SITE_URL).
import { esc } from "./site.js";

// The start of a page's Markdown as one line of plain text, cut at a word.
export function summarize(markdown, max = 160) {
  const text = String(markdown ?? "")
    .replace(/^#{1,6}\s.*$/gm, " ")
    .replace(/^\s*(?:[-*]|\d+\.)\s+/gm, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).replace(/\s+\S*$/, "").replace(/[,;:.]$/, "")}…`;
}

// `siteUrl` is the published site's address, subfolder included; `path` the page's
// address inside the site, and `image` a picture's (or a full URL).
export function metaTags({ title, siteName, description, image, noindex, siteUrl, path }) {
  const meta = (attr, name, value) => (value ? `\n<meta ${attr}="${name}" content="${esc(value)}">` : "");
  return [
    noindex ? meta("name", "robots", "noindex") : "",
    meta("name", "description", description),
    meta("property", "og:site_name", siteName),
    meta("property", "og:type", "article"),
    meta("property", "og:title", title),
    meta("property", "og:description", description),
    `\n${addresses(siteUrl, path, image)}`,
  ].join("");
}

// The address a page is published at; the main page is the folder itself.
export const pageUrl = (siteUrl, path) => `${siteUrl}${path === "/index.html" ? "/" : path}`;

// The tags that need the published address. None without one, nor on the
// "page not found" page, which is served at any address.
function addresses(siteUrl, path, image) {
  if (!siteUrl || path === "/404.html") return "";
  const url = esc(pageUrl(siteUrl, path));
  const src = !image ? "" : /^https?:/.test(image) ? image : `${siteUrl}${image}`;
  return `<link rel="canonical" href="${url}">\n<meta property="og:url" content="${url}">${src ? `\n<meta property="og:image" content="${esc(src)}">\n<meta name="twitter:card" content="summary_large_image">` : ""}`;
}

export const sitemap = (siteUrl, pages) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(({ path, date }) => `  <url><loc>${esc(pageUrl(siteUrl, path))}</loc>${date ? `<lastmod>${date.slice(0, 10)}</lastmod>` : ""}</url>`).join("\n")}
</urlset>
`;

export const robots = (siteUrl) => `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`;
