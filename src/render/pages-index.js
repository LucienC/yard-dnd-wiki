import fs from "node:fs";
import path from "node:path";
import { frame, esc } from "./frame.js";
import { site } from "./site.js";
import { CSS } from "./css.js";
import { charPage } from "./pages-chars.js";
import { epPage, placePage, otherPage } from "./pages-eps.js";
import { log } from "../config.js";
import { imageUrl } from "./illustrations.js";
import { sitemap, robots } from "./seo.js";

// The main page's "Main characters", by page file name, in display order.
const MAIN_CHARACTERS = ["leonas-azul", "georg", "rone-callidus", "stonebeard"];

const mainPage = (wiki) => {
  const s = wiki.series;
  const featured = MAIN_CHARACTERS.map((slug) => wiki.characters.find((c) => c.slug === slug)).filter(Boolean);
  return frame({
    path: "/index.html",
    wiki,
    description: `Fan wiki of The ${s.title} Dungeons & Dragons campaign: characters, places, relationships and recaps of all ${s.episodeCount} episodes.`,
    body: `
  <h1 class="page-title">Welcome to The ${esc(s.title)} Wiki</h1>
  <p class="main-lead">${esc(s.title)} is a ${s.episodeCount}-episode Dungeons &amp; Dragons series by <strong>${esc(s.channel)}</strong>,
  published on <a href="https://www.youtube.com/playlist?list=${esc(s.id)}" target="_blank">YouTube</a> and on <a href="https://www.patreon.com/cw/theyard" target="_blank">The Yard Patreon</a>.</p>
  <h2>Main characters</h2>
  <div class="char-grid">${featured.map((c) => `
    <div class="char-card">${c.portrait ? `
      <a href="${site(wiki).url("characters", c.slug)}"><img src="${site(wiki).href(imageUrl(c.portrait))}" alt="${esc(c.name)}"></a>` : ""}
      <h4><a class="mw-link" href="${site(wiki).url("characters", c.slug)}">${esc(c.name)}</a></h4>
    </div>`).join("")}</div>
  <h2>Episodes</h2>
  <div class="ep-grid">${wiki.episodes.map((e) => `
    <div class="ep-card">
      <div class="num">${e.number}</div>
      <div>
        <a class="mw-link" href="${site(wiki).url("episodes", e.slug)}">${esc(e.title)}</a>
      </div>
    </div>`).join("")}</div>
  <h2>Places</h2>
  <p>${wiki.places.map((p) => `<a class="mw-link" href="${site(wiki).url("places", p.slug)}">${esc(p.name)}</a>`).join(" · ")}</p>`,
  });
};

const allChars = (wiki) =>
  frame({
    path: "/all-characters.html",
    title: "All characters",
    description: `All ${wiki.characters.length} characters of The ${wiki.series.title} D&D campaign, with their race and class.`,
    wiki,
    body: `
  <h1 class="page-title">Characters</h1>
  <div class="from-line">A list of all characters in ${esc(wiki.series.title)}</div>
  <table class="wiki-table">
    <tr><th>Name</th><th>Race</th><th>Class</th></tr>
    ${[...wiki.characters]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(
        (c) => `<tr>
      <td><a class="mw-link" href="${site(wiki).url("characters", c.slug)}">${esc(c.name)}</a>${c.aliases.length ? ` <small style="color:var(--muted)">a.k.a. ${c.aliases.map(esc).join(", ")}</small>` : ""}</td>
      <td>${esc(c.race || "—")}</td><td>${esc(c.class || "—")}</td></tr>`
      )
      .join("")}
  </table>`,
  });

const allEps = (wiki) =>
  frame({
    path: "/all-episodes.html",
    title: "All episodes",
    description: `All ${wiki.series.episodeCount} episodes of The ${wiki.series.title} D&D campaign, each with a recap.`,
    wiki,
    body: `
  <h1 class="page-title">Episodes</h1>
  <div class="from-line">All ${wiki.series.episodeCount} episodes of ${esc(wiki.series.title)}</div>
  <table class="wiki-table">
    <tr><th>#</th><th>Title</th></tr>
    ${wiki.episodes
      .map(
        (e) => `<tr>
      <td>${e.number}</td>
      <td><a class="mw-link" href="${site(wiki).url("episodes", e.slug)}">${esc(e.title)}</a></td></tr>`
      )
      .join("")}
  </table>`,
  });

const allPlaces = (wiki) =>
  frame({
    path: "/all-places.html",
    title: "All places",
    description: `All ${wiki.places.length} places of The ${wiki.series.title} D&D campaign.`,
    wiki,
    body: `
  <h1 class="page-title">Places</h1>
  <div class="from-line">A list of all places in ${esc(wiki.series.title)}</div>
  <table class="wiki-table">
    <tr><th>Name</th><th>Type</th></tr>
    ${[...wiki.places]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(
        (p) => `<tr>
      <td><a class="mw-link" href="${site(wiki).url("places", p.slug)}">${esc(p.name)}</a></td>
      <td>${esc(p.type)}</td></tr>`
      )
      .join("")}
  </table>`,
  });

const searchPage = (wiki) =>
  frame({
    path: "/search.html",
    title: "Search",
    noindex: true,
    wiki,
    body: `
  <h1 class="page-title">Search</h1>
  <div id="results"><p class="from-line">Type to search ${esc(wiki.series.episodeCount + wiki.characters.length + wiki.places.length)} pages instantly.</p></div>`,
  });

const aboutPage = (wiki) =>
  frame({
    path: "/about.html",
    title: "About",
    description: `About the fan wiki of The ${wiki.series.title} D&D campaign: how it was made.`,
    wiki,
    body: `
  <h1 class="page-title">About The ${esc(wiki.series.title)} Wiki</h1>
  <p>A fan wiki of The Yard D&amp;D campaign, drafted from the transcripts of the
  <a href="https://www.youtube.com/playlist?list=${esc(wiki.series.id)}" target="_blank">${esc(wiki.series.title)} YouTube playlist</a>
  and then reviewed and corrected by hand.</p>
  <h2>Mistakes and corrections</h2>
  <p>The story is long and complex, so there may be mistakes or misspelled names.
  </p>
  <p>Participation, corrections and modifications are welcome: ${wiki.series.repo ? `create a
  <a href="https://github.com/${esc(wiki.series.repo)}/pulls" target="_blank" rel="noopener">pull request</a> on GitHub
  ("✎ Suggest an edit" at the top of a page, then "GitHub", starts one)` : "create a pull request on GitHub"}${wiki.series.suggestEmail ? `, or send an
  email to <a href="mailto:${esc(wiki.series.suggestEmail)}">${esc(wiki.series.suggestEmail)}</a>` : ""}.</p>${wiki.series.suggestEmail ? `
  <p>For an email, choose "Email" in the same menu: it opens a message with the page already filled in. If no
  mail app opens, "Copy email text" copies it, to paste into your webmail.
  Add the episode and timestamp if you can. Suggestions are checked against
  the episodes before they're added. You probably won't get a reply.</p>` : ""}
  <p>This is a small project, so for now these are the only ways to suggest an edit. If enough people show
  interest, I'll add others.</p>
  <h2>Illustrations</h2>
  <p>The illustrations were extracted directly from the YouTube videos, in 1080p and 4K.
  Click a picture to see it large, then use the "4K" button to switch size.</p>`,
  });

// Served by GitHub Pages (and the preview) for an address that has no page.
const notFoundPage = (wiki) =>
  frame({
    path: "/404.html",
    title: "Page not found",
    noindex: true,
    wiki,
    body: `
  <h1 class="page-title">Page not found</h1>
  <p>There is no page at this address. Try the search box, or go to the <a href="${site(wiki).href("/")}">main page</a>.</p>`,
  });

// How each kind of page is drawn, and how it shows in the search index.
const KINDS = {
  characters: {
    type: "character", draw: charPage,
    search: (c) => [c.name, ...c.aliases, c.race, c.class, c.lore],
  },
  episodes: {
    type: "episode", draw: epPage,
    title: (e) => `Episode ${e.number}: ${e.title}`,
    search: (e) => [e.title, e.summary, ...e.keyEvents, ...e.cast.map((c) => c.name)],
  },
  places: { type: "place", draw: placePage, search: (p) => [p.name, p.type, p.description] },
  pages: { type: "page", draw: otherPage, search: (p) => [p.name, ...p.aliases, p.body] },
};

// `dates` maps a page's address ("/characters/stonebeard.html") to its footer
// dates. `base` is the subfolder the site is served from, `siteUrl` its full address.
export function buildSite(wiki, outDir, { dates = {}, base = "", siteUrl = "" } = {}) {
  base = base.replace(/\/+$/, "");
  siteUrl = siteUrl.replace(/\/+$/, "");
  // A copy that also carries what every page needs to know about this build.
  wiki = { ...wiki, base, siteUrl, dates };
  const { href } = site(wiki);
  const listed = []; // pages for sitemap.xml
  // Wipe first: pages for renamed/dropped characters would otherwise linger
  // and keep being served (build only overwrites, never deletes).
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  const write = (p, text) => {
    const file = path.join(outDir, p);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
    if (p.endsWith(".html") && !["/search.html", "/404.html"].includes(p)) listed.push({ path: p, date: dates[p]?.edited });
  };

  write("/wiki.css", CSS);
  // Illustrations: copied as they are (content/images/ -> images/).
  if (wiki.imagesDir && fs.existsSync(wiki.imagesDir)) fs.cpSync(wiki.imagesDir, path.join(outDir, "images"), { recursive: true });
  write("/index.html", mainPage(wiki));
  write("/all-characters.html", allChars(wiki));
  write("/all-episodes.html", allEps(wiki));
  write("/all-places.html", allPlaces(wiki));
  write("/search.html", searchPage(wiki));
  write("/about.html", aboutPage(wiki));
  write("/404.html", notFoundPage(wiki));

  for (const p of wiki.allPages) write(p.path, KINDS[p.kind].draw(p, wiki));

  // client-side search index
  const index = [
    { type: "series", title: wiki.series.title, url: href("/"), text: wiki.series.title },
    ...wiki.allPages.map((p) => {
      const kind = KINDS[p.kind];
      return {
        type: kind.type,
        title: kind.title ? kind.title(p) : p.label,
        ...(p.aliases ? { aliases: [...p.aliases, ...p.shortNames] } : {}),
        url: href(p.path),
        text: kind.search(p).join(" "),
      };
    }),
  ];
  write("/search-index.json", JSON.stringify(index));
  write("/search.js", fs.readFileSync(new URL("./search-client.js", import.meta.url), "utf8"));
  write("/lightbox.js", fs.readFileSync(new URL("./lightbox-client.js", import.meta.url), "utf8"));

  if (siteUrl) {
    write("/sitemap.xml", sitemap(siteUrl, listed));
    write("/robots.txt", robots(siteUrl));
  }

  log(`site built: ${1 + wiki.allPages.length + 6} pages → ${outDir}`);
}
