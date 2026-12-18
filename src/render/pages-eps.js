import { frame, esc, fmtDate } from "./frame.js";
import { site } from "./site.js";
import { summarize } from "./seo.js";
import { markdown, inline } from "./markdown.js";
import { infoboxRows, relationsHtml } from "./infobox.js";
import { portraitHtml, galleryHtml, imageUrl } from "./illustrations.js";

export const epPage = (e, wiki) => {
  const refs = site(wiki);
  const prev = refs.episode(e.number - 1);
  const next = refs.episode(e.number + 1);
  const cast = e.cast.map((c) => {
    const ch = refs.character(c.slug);
    const name = refs.characterLink(c);
    const traits = ch ? [ch.race, ch.class].filter(Boolean) : [];
    const role = traits.length ? ` <span style="color:var(--muted);font-size:12px">(${esc(traits.join(", "))})</span>` : "";
    return `<li>${name}${role}${c.oneLine ? `: ${refs.linkify(c.oneLine)}` : ""}</li>`;
  });

  return frame({
    path: e.path,
    title: e.title,
    wiki,
    description: summarize(e.summary),
    image: e.thumbnail,
    source: `episodes/${e.slug}.md`,
    body: `
  <div class="crumb"><a href="${refs.href("/all-episodes.html")}">← All episodes</a></div>
  <h1 class="page-title">${esc(e.title)}</h1>
  <div class="clearfix">
    <div class="infobox">
      <div class="ib-title">Episode ${e.number}</div>
      ${e.thumbnail ? `<img class="thumb" src="${esc(e.thumbnail)}" alt="${esc(e.title)}">` : ""}
      <table>
        ${e.infobox ? infoboxRows(e, refs) : ""}
        <tr><th>Watch</th><td><a href="${esc(e.url)}" target="_blank">YouTube ↗</a></td></tr>
      </table>
      <div class="ib-footer">
        ${prev ? `<a href="${refs.url("episodes", prev.slug)}">← ${esc(prev.title)}</a>` : "First episode"}
        ·
        ${next ? `<a href="${refs.url("episodes", next.slug)}">${esc(next.title)} →</a>` : "Latest episode"}
      </div>
    </div>
    <div>
      <h2>Summary</h2>
      ${markdown(e.summary, refs.linkify)}
      ${e.keyEvents.length ? `<h2>Key events</h2><ol>${e.keyEvents.map((k) => `<li>${inline(k, refs.linkify)}</li>`).join("")}</ol>` : ""}
      ${cast.length ? `<h2>Characters in this episode</h2><ul>${cast.join("")}</ul>` : ""}
      ${e.places.length ? `<h2>Locations</h2><ul>${e.places.map((p) => `<li>${refs.placeLink(p)}</li>`).join("")}</ul>` : ""}
      ${galleryHtml(e.illustrations, wiki, { onEpisode: true })}
    </div>
  </div>`,
  });
};

export const placePage = (p, wiki) => {
  const refs = site(wiki);
  const eps = p.appearances.map((n) => refs.episode(n)).filter(Boolean);
  return frame({
    path: p.path,
    title: p.name,
    wiki,
    description: summarize(p.description) || `${p.name}, a place in The ${wiki.series.title} D&D campaign.`,
    image: p.portrait && imageUrl(p.portrait),
    source: `places/${p.slug}.md`,
    body: `
  <div class="crumb"><a href="${refs.href("/all-places.html")}">← All places</a></div>
  <h1 class="page-title">${esc(p.name)}</h1>
  <div class="clearfix">
    <div class="infobox">
      <div class="ib-title">${esc(p.name)}</div>
      ${portraitHtml(p, wiki, `<div class="portrait">🗺<small>place</small></div>`)}
      <table>
        ${infoboxRows(p, refs)}
      </table>
    </div>
    <div>
      <h2>About</h2>
      ${markdown(p.description, refs.linkify)}
      <h2>Appears in</h2>
      <ul>${eps.map((e) => `<li><a class="mw-link" href="${refs.url("episodes", e.slug)}">${esc(e.title)}</a> — Episode ${e.number}</li>`).join("")}</ul>
      ${relationsHtml(p.slug, wiki)}
      ${galleryHtml(p.illustrations, wiki)}
    </div>
  </div>`,
  });
};

export const otherPage = (p, wiki) => {
  const refs = site(wiki);
  const rows = infoboxRows(p, refs);
  return frame({
    path: p.path,
    title: p.name,
    wiki,
    description: summarize(p.body),
    source: `pages/${p.slug}.md`,
    body: `
  <h1 class="page-title">${esc(p.name)}</h1>
  <div class="clearfix">
    ${rows ? `<div class="infobox"><div class="ib-title">${esc(p.name)}</div><table>${rows}</table></div>` : ""}
    <div>
      ${markdown(p.body, refs.linkify)}
      ${relationsHtml(p.slug, wiki)}
      ${galleryHtml(p.illustrations, wiki)}
    </div>
  </div>`,
  });
};
