// Illustrations: the portrait at the top of an infobox, and the galleries on character,
// place, one-off and episode pages. The pictures are listed on episode pages
// (`illustrations:`); content.js attaches each one to the pages it names.
// Pages show the 1080p file (/images/<file>); a click shows it large (lightbox-client.js, served
// as /lightbox.js), where the viewer can switch to the 4K file (/images/4k/<file>, data-4k).
import { esc } from "./frame.js";
import { site } from "./site.js";

export const imageUrl = (ill) => `/images/${ill.file}`;
// "0h10m37s" -> "0:10:37", "1h05m35s" -> "1:05:35"
const clock = (ill) => ill.time.replace(/^(\d+)h(\d{2})m(\d{2})s$/, "$1:$2:$3");
const script = (refs) => `<script src="${refs.href("/lightbox.js")}" defer></script>`;

// "Art by Kuro_Lines", under every picture.
function credit(wiki) {
  const { artCredit, artCreditUrl } = wiki.series;
  if (!artCredit) return "";
  const who = artCreditUrl ? `<a href="${esc(artCreditUrl)}" target="_blank">${esc(artCredit)}</a>` : esc(artCredit);
  return `<span class="art-credit">Art by ${who}</span>`;
}

const zoomLink = (ill, refs, alt, lazy) =>
  `<a class="zoom" href="${refs.href(imageUrl(ill))}" data-4k="${refs.href(`/images/4k/${ill.file}`)}"><img src="${refs.href(imageUrl(ill))}"${lazy ? ` loading="lazy"` : ""} alt="${esc(alt)}"></a>`;

// The infobox picture, or `fallback` (the placeholder) when the page has none.
export function portraitHtml(page, wiki, fallback) {
  const ill = page.portrait;
  if (!ill) return fallback;
  const refs = site(wiki);
  return `<div class="portrait-img">${zoomLink(ill, refs, page.name, false)}<div class="portrait-caption">${esc(page.name)}${ill.note ? ` — ${esc(ill.note)}` : ""}<br>Episode <a href="${refs.episodeUrl(ill.episode)}">${ill.episode}</a>, <a href="${esc(ill.watch)}" target="_blank">${clock(ill)}</a><br>${credit(wiki)}</div></div>${script(refs)}`;
}

// `onEpisode`: on an episode page, captions name who is shown; elsewhere they name the episode.
export function galleryHtml(list, wiki, { onEpisode = false } = {}) {
  if (!list?.length) return "";
  const refs = site(wiki);
  const figures = list.map((ill) => {
    const who = ill.subjects.length ? ill.subjects.map((s) => refs.refLink(s.slug, s.name)).join(", ") : esc(ill.caption);
    const when = `<a href="${esc(ill.watch)}" target="_blank" title="Watch on YouTube">${clock(ill)} ▶</a>`;
    const lines = onEpisode
      ? [who, ill.note && esc(ill.note), when]
      : [ill.subjects.length > 1 ? `With ${who}` : null, ill.note && esc(ill.note), `<a href="${refs.episodeUrl(ill.episode)}">Episode ${ill.episode}</a> · ${when}`];
    lines.push(credit(wiki));
    const alt = ill.subjects.map((s) => s.name).join(", ") || ill.caption;
    return `<figure>${zoomLink(ill, refs, alt, true)}<figcaption>${lines.filter(Boolean).join("<br>")}</figcaption></figure>`;
  });
  return `
      <h2>Illustrations</h2>
      <div class="gallery">${figures.join("")}</div>${script(refs)}`;
}
