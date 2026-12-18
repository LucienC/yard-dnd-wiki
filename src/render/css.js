export const CSS = `
:root {
  --link: #3366cc;
  --visited: #54499a;
  --text: #202122;
  --muted: #54595d;
  --border: #a2a9b1;
  --border-light: #c8ccd1;
  --bg-box: #f8f9fa;
  --bg-page: #ffffff;
  --bg-content: #fff;
  --sidebar-bg: #f6f6f6;
}
* { box-sizing: border-box; }
html { font-size: 14px; }
body {
  margin: 0; color: var(--text); background: var(--bg-page);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  line-height: 1.6;
}
a { color: var(--link); text-decoration: none; cursor: pointer; }
a:visited { color: var(--visited); }
a:hover { text-decoration: underline; }
.mw-link { color: var(--link); }
code { background: #f4f4f4; padding: 0 3px; border-radius: 2px; font-size: 13px; }

/* ---------- layout ---------- */
#topbar {
  display: flex; align-items: center; gap: 16px;
  padding: 8px 16px; border-bottom: 1px solid var(--border-light);
  background: var(--bg-page); position: sticky; top: 0; z-index: 10;
}
#logo {
  font-family: "Linux Libertine", "Times New Roman", Georgia, serif;
  font-size: 24px; font-weight: 400; letter-spacing: 0.5px; color: var(--text);
  display: flex; align-items: center; gap: 8px; white-space: nowrap;
}
#logo img { border-radius: 50%; }
#logo:hover { text-decoration: none; }
/* Phones only: opens and closes the menu. */
#menu-button { display: none; }
#tagline { font-size: 12px; color: var(--muted); font-style: italic; white-space: nowrap; }
#search {
  margin-left: auto; display: flex; align-items: center; position: relative;
}
#search input {
  width: 220px; padding: 5px 8px; font-size: 13px;
  border: 1px solid var(--border); border-radius: 3px 0 0 3px;
}
#search button {
  padding: 5px 12px; font-size: 13px; border: 1px solid var(--border); border-left: none;
  border-radius: 0 3px 3px 0; background: #f8f9fa; cursor: pointer;
}
#search button:hover { background: #eee; }
#suggest {
  position: absolute; top: 100%; right: 0; width: 100%; min-width: 260px;
  background: var(--bg-page); border: 1px solid var(--border); border-radius: 3px;
  box-shadow: 0 4px 12px rgba(0,0,0,.12); font-size: 13px;
}
#suggest[hidden] { display: none; }
#suggest a { display: flex; justify-content: space-between; gap: 8px; padding: 5px 8px; }
#suggest a:hover, #suggest a.active { background: #eaecef; text-decoration: none; }
#suggest .hit-type { font-size: 11px; color: var(--muted); text-transform: uppercase; }

#layout { display: flex; min-height: calc(100vh - 50px); }
#sidebar {
  width: 170px; flex: 0 0 170px; padding: 14px 10px 60px;
  background: var(--sidebar-bg); border-right: 1px solid var(--border-light);
  font-size: 13px;
}
#sidebar h3 {
  margin: 10px 0 4px; font-size: 12px; font-weight: 700; color: var(--muted);
  text-transform: uppercase; letter-spacing: 0.4px;
}
#sidebar a { display: block; padding: 2px 6px; border-radius: 3px; }
#sidebar a.all { font-size: 12px; }
#sidebar a:hover { background: #eaecef; text-decoration: none; }
/* The Ko-fi button starts where the headings do, without a link's indent. */
#sidebar a.kofi {
  display: flex; align-items: center; justify-content: center; gap: 6px; width: max-content;
  margin-top: 18px; padding: 8px 10px; border-radius: 10px; white-space: nowrap;
  background: #202020; color: #fff; font-size: 13px; font-weight: 700;
}
#sidebar a.kofi:hover { background: #202020; opacity: .85; }
#sidebar a.kofi img { flex: none; }
/* The GitHub logo stays at the bottom of the screen, under the menu. */
#sidebar a.github { position: fixed; left: 10px; bottom: 10px; padding: 4px; width: 32px; color: var(--muted); background: var(--sidebar-bg); border-radius: 50%; }
#sidebar a.github:hover { background: var(--sidebar-bg); }
#sidebar a.github svg { display: block; }

#content { flex: 1; padding: 18px 28px 60px; min-width: 0; max-width: 1100px; }
#edit-menu { float: right; position: relative; font-size: 13px; margin-top: 10px; }
/* The way back to the list, above the title; the edit menu stays level with the title. */
.crumb { font-size: 13px; margin-bottom: 4px; }
#content:has(> .crumb) #edit-menu { margin-top: 32px; }
#edit-menu summary { list-style: none; cursor: pointer; color: var(--link, #3366cc); }
#edit-menu summary::-webkit-details-marker { display: none; }
#edit-menu summary:hover { text-decoration: underline; }
#edit-menu div {
  position: absolute; top: 100%; right: 0; z-index: 10; margin-top: 4px; white-space: nowrap;
  background: var(--bg-page); border: 1px solid var(--border); border-radius: 3px;
  box-shadow: 0 4px 12px rgba(0,0,0,.12);
}
#edit-menu a, #edit-menu button {
  display: block; width: 100%; padding: 6px 14px; text-align: left; font: inherit;
  color: var(--link, #3366cc); background: none; border: 0; cursor: pointer;
}
#edit-menu a:hover, #edit-menu button:hover { background: #eaecef; text-decoration: none; }

/* ---------- article chrome ---------- */
h1.page-title {
  font-size: 25px; font-weight: 400; margin: 0 0 4px;
  padding-bottom: 4px; border-bottom: 1px solid var(--border);
  font-family: "Linux Libertine", Georgia, serif;
}
.from-line { font-size: 13px; font-style: italic; color: var(--muted); margin: 6px 0 14px; }
h2 {
  font-size: 19px; font-weight: 700; margin: 22px 0 10px;
  padding-bottom: 3px; border-bottom: 1px solid var(--border);
  font-family: "Linux Libertine", Georgia, serif; font-weight: 400;
}
h3 { font-size: 16px; margin: 18px 0 8px; }
p { margin: 8px 0; }
ul, ol { margin: 8px 0; padding-left: 26px; }
li { margin: 3px 0; }

/* ---------- infobox ---------- */
.infobox {
  /* -6px: the picture's top lines up with the rule under the first heading beside it. */
  float: right; clear: right; width: 300px; margin: -6px 0 16px 20px;
  border: 1px solid var(--border); background: var(--bg-box);
  font-size: 13px; padding: 0;
}
.infobox .ib-title {
  background: #eef2f7; text-align: center; padding: 8px 10px;
  font-weight: 700; font-size: 14px; border-bottom: 1px solid var(--border);
}
.infobox .portrait {
  width: 100%; text-align: center; background: #e6ebf2;
  font-family: Georgia, serif; font-size: 52px; color: #3c4754;
  padding: 26px 0; border-bottom: 1px solid var(--border-light);
}
.infobox .portrait small { display: block; font-size: 11px; color: var(--muted); font-family: sans-serif; padding-top: 6px; }
.infobox table { width: 100%; border-collapse: collapse; }
.infobox th, .infobox td { padding: 5px 10px; text-align: left; vertical-align: top; border-bottom: 1px solid var(--border-light); }
.infobox th { width: 38%; font-weight: 700; background: #f1f4f8; }
.infobox table:last-child tr:last-child > * { border-bottom: 0; }
.infobox .ib-footer { padding: 6px 10px; font-size: 12px; color: var(--muted); }
.infobox .thumb { width: 100%; display: block; border-bottom: 1px solid var(--border-light); }
.infobox .portrait-img img { width: 100%; display: block; }
.infobox .portrait-caption { font-size: 11px; color: var(--muted); text-align: center; padding: 3px 6px; border-bottom: 1px solid var(--border-light); line-height: 1.5; }

/* ---------- illustrations ---------- */
.gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; margin: 8px 0; }
.gallery figure { margin: 0; border: 1px solid var(--border-light); background: #f8f9fa; }
.gallery img { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; display: block; }
.gallery figcaption { font-size: 12px; padding: 5px 7px; line-height: 1.45; }
.gallery .zoom, .infobox .zoom { cursor: zoom-in; }
.art-credit { font-size: 11px; color: var(--muted); }
.art-credit a { color: inherit; text-decoration: underline; }

/* ---------- lightbox: a picture shown large over the page ---------- */
.lightbox { display: none; position: fixed; inset: 0; z-index: 1000; background: rgba(0, 0, 0, 0.88); align-items: center; justify-content: center; }
.lightbox.open { display: flex; }
/* The caption has a fixed height, so the picture + caption block is the same size for every
   picture (they are all 16:9) and stays centered in the same place whatever the caption. */
.lightbox figure { margin: 0; max-width: 92vw; text-align: center; }
.lightbox img { max-width: 92vw; max-height: calc(100vh - 6.5em - 48px); display: block; margin: 0 auto; box-shadow: 0 4px 30px rgba(0, 0, 0, 0.6); }
.lightbox figcaption { color: #ddd; font-size: 14px; height: 6.5em; box-sizing: border-box; padding: 8px 0 0; line-height: 1.5; overflow: auto; }
.lightbox figcaption a, .lightbox .art-credit { color: #9cc3ff; }
.lightbox button { position: absolute; background: none; border: 0; color: #fff; font-size: 44px; line-height: 1; cursor: pointer; opacity: 0.75; padding: 8px 16px; }
.lightbox button:hover { opacity: 1; }
.lightbox.loading img { opacity: 0.6; }
.lightbox button { z-index: 2; background: rgba(0, 0, 0, 0.45); border-radius: 6px; }
.lightbox .lb-stage img { cursor: zoom-in; user-select: none; }
.lightbox.zoomed .lb-stage { position: fixed; inset: 0; z-index: 1; overflow: auto; background: rgba(0, 0, 0, 0.95); cursor: grab; }
.lightbox.zoomed .lb-stage:active { cursor: grabbing; }
.lightbox.zoomed .lb-stage img { max-width: none; max-height: none; margin: 0 auto; box-shadow: none; cursor: inherit; }
.lightbox.zoomed figcaption { visibility: hidden; }
.lightbox .lb-bar { position: absolute; top: 12px; right: 12px; z-index: 2; display: flex; align-items: center; gap: 6px; padding: 4px; background: rgba(20, 20, 20, 0.85); border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 10px; box-shadow: 0 2px 12px rgba(0, 0, 0, 0.5); }
.lightbox .lb-bar button { position: static; height: 32px; padding: 0 12px; border-radius: 7px; background: none; font: 600 14px/32px sans-serif; opacity: 1; color: rgba(255, 255, 255, 0.6); }
.lightbox .lb-bar button:hover { color: #fff; background: rgba(255, 255, 255, 0.08); }
.lightbox .lb-size { display: flex; gap: 2px; padding: 2px; background: rgba(255, 255, 255, 0.06); border-radius: 8px; }
.lightbox .lb-size[hidden] { display: none; }
.lightbox .lb-size button { height: 28px; line-height: 28px; border-radius: 6px; }
.lightbox .lb-size button[aria-pressed="true"] { background: #fff; color: #111; cursor: default; }
.lightbox .lb-bar .lb-close { width: 32px; padding: 0; font-size: 24px; font-weight: 400; color: #fff; }
.lightbox .lb-prev { left: 8px; top: 50%; transform: translateY(-50%); }
.lightbox .lb-next { right: 8px; top: 50%; transform: translateY(-50%); }

/* ---------- tables ---------- */
table.wiki-table { border-collapse: collapse; width: 100%; margin: 12px 0; font-size: 13px; }
table.wiki-table th {
  border: 1px solid var(--border); background: #eaf3ff; padding: 6px 10px; text-align: left; font-weight: 700;
}
table.wiki-table td { border: 1px solid var(--border-light); padding: 6px 10px; }
table.wiki-table tr:nth-child(even) td { background: #fafbfc; }

/* ---------- TOC ---------- */
.toc {
  float: right; margin: 0 0 14px 20px; width: 240px;
  border: 1px solid var(--border); background: var(--bg-box); padding: 8px 12px; font-size: 13px;
}
.toc b { font-size: 13px; }
.toc ul { margin: 4px 0 0; padding-left: 18px; }
.toc a { font-weight: 400; }

/* ---------- main page ---------- */
.main-lead { font-size: 15px; }
.ep-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 10px; }
.ep-card {
  border: 1px solid var(--border-light); background: var(--bg-box);
  padding: 8px 10px; display: flex; gap: 10px; align-items: center;
}
.ep-card:hover { border-color: var(--border); background: #f2f4f8; }
.ep-card .num { font-weight: 700; font-size: 15px; width: 28px; color: var(--muted); text-align: center; }
.ep-card a { font-size: 13px; line-height: 1.3; display: block; }
.ep-card small { color: var(--muted); font-size: 11px; display: block; }

.char-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 10px; }
.char-card { border: 1px solid var(--border-light); background: var(--bg-box); padding: 10px; }
.char-card img { display: block; width: 100%; aspect-ratio: 16 / 9; object-fit: cover; margin-bottom: 6px; }
.char-card:hover { border-color: var(--border); }
.char-card h4 { margin: 0 0 2px; font-size: 14px; font-weight: 700; text-align: center; }
.char-card small { color: var(--muted); display: block; margin-bottom: 6px; }

.rel-row { display: flex; gap: 8px; align-items: baseline; padding: 4px 0; border-bottom: 1px dotted var(--border-light); }
.rel-row .pred { color: var(--muted); font-style: italic; min-width: 140px; }

.search-results { border: 1px solid var(--border); background: var(--bg-box); padding: 10px 14px; margin: 10px 0; }
.search-results .hit-title { font-weight: 700; }
.search-results .hit-type { font-size: 11px; color: var(--muted); text-transform: uppercase; }
.search-results .hit-snip { font-size: 13px; color: var(--muted); }

#footer { margin-top: 40px; padding-top: 10px; border-top: 1px solid var(--border-light); font-size: 12px; color: var(--muted); }
.badge { display: inline-block; background: #eaf3ff; border: 1px solid #b7d2f5; color: #1b3f6e; border-radius: 8px; padding: 0 8px; font-size: 12px; }
.clearfix::after { content: ""; display: block; clear: both; }

/* ---------- phones ---------- */
@media (max-width: 720px) {
  #topbar { flex-wrap: wrap; gap: 8px; }
  #search { margin-left: 0; width: 100%; }
  #search input { flex: 1; width: auto; min-width: 0; }
  #layout { flex-direction: column; }
  #sidebar { padding: 8px 10px 14px; width: auto; flex: none; font-size: 15px; border-right: none; border-bottom: 1px solid var(--border-light); }
  #sidebar a { padding: 7px 6px; }
  #sidebar a.all { font-size: 14px; }
  #sidebar a.github { position: static; margin-top: 12px; }
  /* Without scripts the menu stays open: there is nothing to open it with. */
  .js #menu-button {
    display: block; margin-left: auto; padding: 4px 12px; font-size: 22px; line-height: 1.2;
    background: #f8f9fa; border: 1px solid var(--border); border-radius: 3px; color: inherit; cursor: pointer;
  }
  .js #sidebar:not(.open) { display: none; }
  #content { padding: 14px 14px 48px; overflow-wrap: break-word; }
  .infobox { float: none; width: 100%; margin: 12px 0; }
  .wiki-table { display: block; overflow-x: auto; }
}
`;
