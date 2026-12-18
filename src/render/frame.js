import { CSS } from "./css.js";
import { esc, site } from "./site.js";
import { metaTags, pageUrl } from "./seo.js";

const fmtDate = (iso) => {
  if (!iso) return "";
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  if (isNaN(d)) return iso;
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
};

// The footer line of one page. `d` is { created, edited, pending } (any may be
// missing): created from the page file's header, edited from git.
export function footerDates(d = {}) {
  const parts = [];
  if (d.created) parts.push(`Page created ${fmtDate(d.created)}`);
  if (d.pending) parts.push("last edited: not committed yet");
  else if (d.edited) parts.push(`last edited ${fmtDate(d.edited)}`);
  return parts.join(" · ");
}

// The menu's shortcuts: the five pages in the most episodes. Ties keep the list's
// order (first appearance, then name).
const mostSeen = (list, href) =>
  list.filter((p) => p.appearances.length)
    .sort((a, b) => b.appearances.length - a.appearances.length)
    .slice(0, 5)
    .map((p) => `
    <a href="${href(p.path)}">${esc(p.name)}</a>`)
    .join("");

// GitHub's logo: "mark-github-24" from GitHub's Octicons (MIT licence).
const GITHUB_MARK = `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M10.226 17.284c-2.965-.36-5.054-2.493-5.054-5.256 0-1.123.404-2.336 1.078-3.144-.292-.741-.247-2.314.09-2.965.898-.112 2.111.36 2.83 1.01.853-.269 1.752-.404 2.853-.404 1.1 0 1.999.135 2.807.382.696-.629 1.932-1.1 2.83-.988.315.606.36 2.179.067 2.942.72.854 1.101 2 1.101 3.167 0 2.763-2.089 4.852-5.098 5.234.763.494 1.28 1.572 1.28 2.807v2.336c0 .674.561 1.056 1.235.786 4.066-1.55 7.255-5.615 7.255-10.646C23.5 6.188 18.334 1 11.978 1 5.62 1 .5 6.188.5 12.545c0 4.986 3.167 9.12 7.435 10.669.606.225 1.19-.18 1.19-.786V20.63a2.9 2.9 0 0 1-1.078.224c-1.483 0-2.359-.808-2.987-2.313-.247-.607-.517-.966-1.034-1.033-.27-.023-.359-.135-.359-.27 0-.27.45-.471.898-.471.652 0 1.213.404 1.797 1.235.45.651.921.943 1.483.943.561 0 .92-.202 1.437-.719.382-.381.674-.718.944-.943"/></svg>`;

// The "Suggest an edit" menu of one page: its file on GitHub (with a repo
// configured), or an email already filled in for this page (with an address).
function suggestMenu({ wiki, path, title, source }) {
  const s = wiki.series;
  const items = [];
  if (s.repo)
    items.push(`<a href="https://github.com/${esc(s.repo)}/edit/${esc(s.branch || "main")}/content/${esc(source)}" target="_blank" rel="noopener" title="Propose a correction to this page on GitHub">GitHub</a>`);
  if (s.suggestEmail) {
    const subject = `Suggestion: ${title}`;
    // Without the published address (local preview), the page's path.
    const link = wiki.siteUrl ? pageUrl(wiki.siteUrl, path) : path;
    const body = [`Page: ${title}`, `Link: ${link}`, "", "Episode and timestamp (if you can):", "", "What is wrong or missing:", "", "Suggested correction:", ""].join("\r\n");
    const mailto = `mailto:${s.suggestEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const text = `To: ${s.suggestEmail}\r\nSubject: ${subject}\r\n\r\n${body}`;
    // Line breaks as character references, so the attribute stays on one line.
    items.push(`<a href="${esc(mailto)}">Email</a>`, `<button type="button" id="copy-email" data-text="${esc(text).replace(/\r/g, "&#13;").replace(/\n/g, "&#10;")}">Copy email text</button>`);
  }
  return items.length
    ? `<details id="edit-menu"><summary>✎ Suggest an edit</summary><div>${items.join("")}</div></details>`
    : "";
}

// ---------- page frame ----------
// `source` is the page's file under content/ (e.g. "characters/stonebeard.md"): with
// a GitHub repo or an email address configured, the page gets a "Suggest an edit" menu.
// `path` is the page's address in the site ("/about.html"): its footer dates and
// its published address follow from it.
export function frame({ path, title, wiki, body, source, description, image, noindex }) {
  const s = wiki.series;
  const { href } = site(wiki);
  const siteName = `The ${s.title} Wiki`;
  const fullTitle = title ? `${title} — ${siteName}` : siteName;
  const edit = source ? suggestMenu({ wiki, path, title, source }) : "";
  const allLink = (kind, list) => `<a class="all" href="${href(`/all-${kind}.html`)}">All ${list.length} ${kind} →</a>`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>${metaTags({ title: fullTitle, siteName, description, image, noindex, siteUrl: wiki.siteUrl, path })}
<link rel="icon" type="image/jpeg" href="${href("/images/logo.jpg")}">
<link rel="stylesheet" href="${href("/wiki.css")}">
<script src="${href("/search.js")}" defer></script>
<script>window.BASE=${JSON.stringify(wiki.base ?? "").replace(/</g, "\\u003c")};document.documentElement.classList.add("js");</script>
</head>
<body>
<div id="topbar">
  <a id="logo" href="${href("/")}"><img src="${href("/images/logo.jpg")}" alt="" width="32" height="32">The ${esc(s.title)} <span style="font-size:16px">Wiki</span></a>
  <button type="button" id="menu-button" aria-label="Menu" aria-controls="sidebar" aria-expanded="false">☰</button>
  <form id="search" action="${href("/search.html")}" method="get">
    <input type="text" name="q" placeholder="Search the wiki..." autocomplete="off">
    <button type="submit">Search</button>
    <div id="suggest" hidden></div>
  </form>
</div>
<div id="layout">
  <nav id="sidebar">
    <a href="${href("/")}">Home</a>${wiki.pages.some((p) => p.slug === "resume") ? `
    <a href="${href("/pages/resume.html")}">Resume</a>` : ""}
    <h3>Characters</h3>${mostSeen(wiki.characters, href)}
    ${allLink("characters", wiki.characters)}
    <h3>Episodes</h3>
    ${allLink("episodes", wiki.episodes)}
    <h3>Places</h3>${mostSeen(wiki.places, href)}
    ${allLink("places", wiki.places)}
    <h3>About</h3>
    <a href="${href("/about.html")}">About this wiki</a>${s.kofiUrl ? `
    <a class="kofi" href="${esc(s.kofiUrl)}" target="_blank" rel="noopener"><img src="${href("/images/kofi-cup.png")}" alt="" width="26" height="21">Buy me a coffee</a>` : ""}${s.repo ? `
    <a class="github" href="https://github.com/${esc(s.repo)}" target="_blank" rel="noopener" aria-label="The wiki on GitHub">${GITHUB_MARK}</a>` : ""}
  </nav>
  <main id="content">${edit}${body}
  <div id="footer">${footerDates(wiki.dates?.[path])}</div>
  </main>
</div>${s.analyticsToken && wiki.siteUrl ? `
<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon="${esc(JSON.stringify({ token: s.analyticsToken }))}"></script>` : ""}
</body>
</html>`;
}

export { fmtDate, esc };
