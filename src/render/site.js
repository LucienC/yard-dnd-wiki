// References between pages: URL shapes, what a slug is, and name auto-linking.
// Built once per wiki.
import { linkForms, norm, SENTENCE_WORDS } from "../lib/names.js";

export const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const cache = new WeakMap();

export function site(wiki) {
  if (cache.has(wiki)) return cache.get(wiki);
  // Every address in the site: `path` starts with "/", and wiki.base ("/<repo>")
  // goes in front when the site is served from a subfolder (GitHub Pages).
  const href = (path) => (wiki.base ?? "") + path;
  const url = (kind, slug) => href(`/${kind}/${slug}.html`);
  const characters = new Map(wiki.characters.map((c) => [c.slug, c]));
  const places = new Map(wiki.places.map((p) => [p.slug, p]));
  const pages = new Map((wiki.pages ?? []).map((p) => [p.slug, p]));
  const episodes = new Map(wiki.episodes.map((e) => [e.number, e]));

  const link = (href, label) => `<a class="mw-link" href="${href}">${esc(label)}</a>`;
  const characterLink = (c, label = c.name) => link(url("characters", c.slug), label);
  const placeLink = (p, label = p.name) => link(url("places", p.slug), label);
  const episodeUrl = (n) => url("episodes", `episode-${n}`);
  // A relation endpoint: a character, a place, a one-off page, or plain text.
  const refLink = (slug, label) =>
    characters.has(slug) ? characterLink({ slug }, label) : places.has(slug) ? placeLink({ slug }, label) : pages.has(slug) ? link(url("pages", slug), label) : esc(label);

  const forms = linkForms([
    ...wiki.characters.map((c) => ({ ...c, url: url("characters", c.slug) })),
    ...wiki.places.map((p) => ({ ...p, url: url("places", p.slug) })),
    ...(wiki.pages ?? []).map((p) => ({ ...p, url: url("pages", p.slug), exactCase: true })),
  ]).map((f) => ({ ...f, re: new RegExp(`(^|[^A-Za-z0-9])(${escapeRegex(esc(f.t))})(?=[^A-Za-z0-9]|$)`, f.exactCase ? "g" : "gi") }));

  // Escape prose and link the names in it (longest first, token pass).
  const linkify = (text) => {
    const tokens = [];
    let html = esc(text);
    for (const { re, url: href, t } of forms)
      html = html.replace(re, (m, pre, found, at, all) => {
        if (SENTENCE_WORDS.has(norm(t)) && /(^|[.!?])(\s|&quot;|\()*$/.test(all.slice(0, at + pre.length))) return m;
        return `${pre}\u0000${tokens.push(`<a class="mw-link" href="${href}">${found}</a>`) - 1}\u0000`;
      });
    return html.replace(/\u0000(\d+)\u0000/g, (_m, i) => tokens[Number(i)]);
  };

  linkify.href = href; // for the "/…" links written in a page's Markdown

  const api = {
    href, url, episodeUrl, characterLink, placeLink, refLink, linkify,
    character: (slug) => characters.get(slug),
    episode: (n) => episodes.get(n),
  };
  cache.set(wiki, api);
  return api;
}
