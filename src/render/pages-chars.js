import { frame, esc } from "./frame.js";
import { infoboxRows, relationsHtml } from "./infobox.js";
import { site } from "./site.js";
import { summarize } from "./seo.js";
import { markdown } from "./markdown.js";
import { portraitHtml, galleryHtml, imageUrl } from "./illustrations.js";

export const charPage = (c, wiki) => {
  const refs = site(wiki);
  const eps = c.appearances.map((n) => refs.episode(n)).filter(Boolean);
  const initial = (c.name[0] || "?").toUpperCase();

  return frame({
    path: c.path,
    title: c.name,
    wiki,
    description: summarize(c.lore) || `${c.name}, a character in The ${wiki.series.title} D&D campaign.`,
    image: c.portrait && imageUrl(c.portrait),
    source: `characters/${c.slug}.md`,
    body: `
  <h1 class="page-title">${esc(c.name)}</h1>
  <div class="clearfix">
    <div class="infobox">
      <div class="ib-title">${esc(c.name)}</div>
      ${portraitHtml(c, wiki, `<div class="portrait">${esc(initial)}<small>portrait not available</small></div>`)}
      <table>
        ${infoboxRows(c, refs)}
      </table>
      <div class="ib-footer"><a href="${refs.href("/all-characters.html")}">All characters</a></div>
    </div>
    <div>
      <h2>Lore</h2>
      ${markdown(c.lore, refs.linkify)}
      <h2>Appearances</h2>
      <ul>${eps.map((e) => `<li><a class="mw-link" href="${refs.url("episodes", e.slug)}">${esc(e.title)}</a> — Episode ${e.number}</li>`).join("")}</ul>
      ${relationsHtml(c.slug, wiki)}
      ${galleryHtml(c.illustrations, wiki)}
    </div>
  </div>`,
  });
};
