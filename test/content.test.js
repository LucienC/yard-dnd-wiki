import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { parsePage, serializePage } from "../src/lib/pagefile.js";
import { loadContent } from "../src/lib/content.js";
import { linkForms } from "../src/lib/names.js";
import { markdown } from "../src/render/markdown.js";
import { esc } from "../src/render/site.js";
import { serve } from "../src/server.js";

function contentDir(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "yard-content-"));
  const all = { "site.json": JSON.stringify({ title: "Yard D&D", channel: "Yard D&D", playlistId: "PLx" }), ...files };
  for (const [rel, text] of Object.entries(all)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
  }
  return dir;
}

test("page files: header and body survive a write/read round trip", () => {
  const fields = [
    { key: "name", value: "Stonebeard" },
    { key: "aliases", value: "Stone Beard, Bowman" },
    { key: "race", value: null },
    { key: "relations", value: ["Até: parent of (ep. 57) — a note: with a colon"] },
  ];
  const text = serializePage(fields, "First paragraph.\n\nSecond.");
  assert.ok(!text.includes("race:"));
  const page = parsePage(text);
  assert.deepEqual(page.fields, fields.filter((f) => f.value));
  assert.equal(page.body, "First paragraph.\n\nSecond.");
  assert.throws(() => parsePage("no header"), /missing the "---" header/);
  assert.throws(() => parsePage("---\nname: A\nname: B\n---\n"), /appears twice/);
});

test("content: appearances are derived from episode cast lists; relations resolve by title or alias", () => {
  const dir = contentDir({
    "characters/stonebeard.md": "---\nname: Stonebeard\naliases: Bowman\nrelations:\n  - Até: parent of (ep. 2) — twins\n  - Goblin Cadets: enemy of\n---\nLore.",
    "characters/ate.md": "---\nname: Até\n---\n",
    "places/the-nexus.md": "---\nname: The Nexus\ntype: city\n---\nA hub.",
    "episodes/episode-1.md": "---\nnumber: 1\ntitle: One\nyoutube: abc\ncast:\n  - Bowman: shows up\nplaces:\n  - The Nexus\n---\nSummary.\n\n## Key events\n\n1. First.\n2. Second.",
    "episodes/episode-2.md": "---\nnumber: 2\ntitle: Two\nyoutube: def\ncast:\n  - Stonebeard\n  - Até\n---\nMore.",
  });
  const { wiki, errors, warnings } = loadContent(dir);
  assert.deepEqual(errors, []);
  const sb = wiki.characters.find((c) => c.slug === "stonebeard");
  assert.deepEqual(sb.appearances, [1, 2]);
  assert.deepEqual(wiki.places[0].appearances, [1]);
  assert.deepEqual(wiki.episodes[0].keyEvents, ["First.", "Second."]);
  assert.equal(wiki.episodes[0].summary, "Summary.");
  assert.equal(wiki.episodes[0].cast[0].name, "Stonebeard");
  const [toAte, toGoblins] = wiki.relations;
  assert.deepEqual([toAte.predicate, toAte.object, toAte.episodes, toAte.note], ["parent_of", "ate", [2], "twins"]);
  assert.equal(toGoblins.objectName, "Goblin Cadets");
  assert.ok(warnings.some((w) => w.includes('"Goblin Cadets" has no page')));
});

test("content: unknown relation types and cast names are errors naming the file", () => {
  const dir = contentDir({
    "characters/a.md": "---\nname: A\nrelations:\n  - B: parnet of\n---\n",
    "episodes/episode-1.md": "---\nnumber: 1\ntitle: One\ncast:\n  - Nobody\n---\n",
  });
  const { errors } = loadContent(dir);
  assert.ok(errors.some((e) => e.startsWith("characters/a.md") && e.includes("parnet of")));
  assert.ok(errors.some((e) => e.startsWith("episodes/episode-1.md") && e.includes('"Nobody"')));
});

test("short: names resolve and auto-link but are not infobox rows or aliases", () => {
  const dir = contentDir({
    "characters/rone.md": "---\nname: Rone Callidus\naliases: Ran Kaladus\nshort: Rone\nrace: Changeling\nrelations:\n  - Stonebeard: friend of (ep. 1)\n---\nLore.",
    "characters/stonebeard.md": "---\nname: Stonebeard\nshort: Stone\n---\n",
    "episodes/episode-1.md": "---\nnumber: 1\ntitle: One\nyoutube: abc\ncast:\n  - Rone: arrives\n---\nSummary.",
  });
  const { wiki, errors } = loadContent(dir);
  assert.deepEqual(errors, []);
  const rone = wiki.characters.find((c) => c.slug === "rone");
  assert.deepEqual(rone.aliases, ["Ran Kaladus"]);
  assert.deepEqual(rone.shortNames, ["Rone"]);
  assert.deepEqual(rone.infobox.map((f) => f.key), ["aliases", "race"]);
  assert.deepEqual(rone.appearances, [1]);
  const forms = linkForms(wiki.characters.map((c) => ({ ...c, url: `/${c.slug}` })));
  assert.equal(forms.find((f) => f.t === "Rone")?.url, "/rone");
});

test("markdown: paragraphs, lists, emphasis and links, with names auto-linked", () => {
  const linkify = (t) => esc(t).replace(/Stonebeard/g, '<a href="/s">Stonebeard</a>');
  assert.equal(markdown("Hi *My Baby* and **Stonebeard**.\n\nNext", linkify),
    '<p>Hi <em>My Baby</em> and <strong><a href="/s">Stonebeard</a></strong>.</p><p>Next</p>');
  assert.equal(markdown("- a\n- b", linkify), "<ul><li>a</li><li>b</li></ul>");
  assert.equal(markdown("## Title", linkify), "<h2>Title</h2>");
  assert.match(markdown("[wiki](https://x.org) <b>", linkify), /<a class="mw-link" href="https:\/\/x.org" target="_blank">wiki<\/a> &lt;b&gt;/);
});

test("markdown: links to javascript: or data: addresses stay plain text", () => {
  const linkify = (t) => esc(t);
  for (const bad of ["javascript:alert`1`", "JavaScript:x", "data:text/html,x", "vbscript:x"])
    assert.equal(markdown(`[click](${bad})`, linkify), `<p>[click](${esc(bad)})</p>`);
  assert.match(markdown("[a](/about.html) [b](#top) [c](http://x.org)", linkify), /href="\/about.html".*href="#top".*href="http:\/\/x.org"/);
});

test("preview server: a malformed address gets 400 and the server keeps running; only this computer can connect", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wiki-serve-"));
  fs.writeFileSync(path.join(dir, "index.html"), "home");
  const server = serve(dir, 0);
  await new Promise((r) => server.once("listening", r));
  try {
    const { address, port } = server.address();
    assert.equal(address, "127.0.0.1");
    assert.equal((await fetch(`http://127.0.0.1:${port}/%E0%A4%A`)).status, 400);
    const res = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(res.status, 200);
    assert.equal(await res.text(), "home");
  } finally {
    server.close();
  }
});

test("site in a subfolder: every root link gets the base, external links do not", async () => {
  const { buildSite } = await import("../src/render/pages-index.js");
  const dir = contentDir({
    "characters/ra.md": "---\nname: Ra\n---\nSee [places](/all-places.html) and [the web](https://x.org).",
    "places/the-nexus.md": "---\nname: The Nexus\n---\nRa lives here.",
    "pages/resume.md": "---\nname: Resume\n---\nStory.",
    "episodes/episode-1.md": "---\nnumber: 1\ntitle: One\nyoutube: abc\ncast:\n  - Ra\nplaces:\n  - The Nexus\nillustrations:\n  - 0h01m00s: Ra\n---\nSummary.",
    "images/ep01_0h01m00s_abc.webp": "x", "images/4k/ep01_0h01m00s_abc.webp": "x",
  });
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "yard-out-"));
  buildSite(loadContent(dir).wiki, out, { base: "/yard/" });
  for (const f of fs.readdirSync(out, { recursive: true }).filter((f) => f.endsWith(".html"))) {
    const html = fs.readFileSync(path.join(out, f), "utf8");
    for (const [, url] of html.matchAll(/(?:href|src|action|data-4k)="(\/[^"]*)"/g)) assert.ok(url.startsWith("/yard/"), `${f}: ${url}`);
    assert.match(html, /window\.BASE="\/yard";/);
  }
  for (const e of JSON.parse(fs.readFileSync(path.join(out, "search-index.json"), "utf8"))) assert.ok(e.url.startsWith("/yard/"), e.url);
});

test("content: a one-off page is a relation target and needs no cast entry", () => {
  const dir = contentDir({
    "characters/ra.md": "---\nname: Ra\nrelations:\n  - The Five: member of\n---\n",
    "pages/the-five.md": "---\nname: The Five\n---\nTODO",
    "episodes/episode-1.md": "---\nnumber: 1\ntitle: One\nyoutube: abc\ncast:\n  - Ra\n---\n",
  });
  const { wiki, errors, warnings } = loadContent(dir);
  assert.deepEqual(errors, []);
  assert.deepEqual(warnings, []);
  assert.equal(wiki.relations[0].object, "the-five");
});

test("illustrations: listed on episodes, they make galleries and portraits, and the build copies them", async () => {
  const { buildSite } = await import("../src/render/pages-index.js");
  const dir = contentDir({
    "characters/ra.md": "---\nname: Ra\naliases: Sun\n---\n",
    "characters/bo.md": "---\nname: Bo\n---\n",
    "places/the-nexus.md": "---\nname: The Nexus\n---\n",
    "episodes/episode-1.md": "---\nnumber: 1\ntitle: One\nyoutube: abc\ncast:\n  - Ra\n  - Bo\nillustrations:\n  - 0h01m05s: Ra — angry\n  - 0h02m00s: Sun, Bo\n  - 1h00m00s: Opening titles — a dragon\n  - 1h00m09s: Ra\n  - 1h01m00s: The Nexus\n---\n",
    "images/ep01_0h01m05s_abc.webp": "x", "images/ep01_0h02m00s_abc.webp": "x", "images/ep01_1h00m00s_abc.webp": "x",
    "images/ep01_1h00m09s_abc.webp": "x", "images/ep01_1h01m00s_abc.webp": "x",
    ...Object.fromEntries(["0h01m05s", "0h02m00s", "1h00m00s", "1h00m09s", "1h01m00s"].map((t) => [`images/4k/ep01_${t}_abc.webp`, "x"])),
  });
  const { wiki, errors, warnings } = loadContent(dir);
  assert.deepEqual(errors, []);
  assert.deepEqual(warnings, []);
  const [ep] = wiki.episodes;
  assert.equal(ep.illustrations.length, 5);
  assert.equal(ep.illustrations[2].caption, "Opening titles");
  assert.equal(ep.illustrations[3].watch, "https://www.youtube.com/watch?v=abc&t=3609s");
  const ra = wiki.characters.find((c) => c.slug === "ra");
  assert.deepEqual(ra.illustrations.map((i) => i.time), ["0h01m05s", "0h02m00s", "1h00m09s"]);
  assert.equal(ra.portrait.time, "1h00m09s"); // first one alone without a note
  assert.equal(wiki.characters.find((c) => c.slug === "bo").portrait, null); // only shown with Ra
  assert.equal(wiki.places[0].portrait.time, "1h01m00s");
  assert.ok(!ra.infobox.some((r) => r.key === "portrait"));

  const out = fs.mkdtempSync(path.join(os.tmpdir(), "yard-out-"));
  buildSite(wiki, out);
  assert.ok(fs.existsSync(path.join(out, "images", "ep01_0h01m05s_abc.webp")));
  const raPage = fs.readFileSync(path.join(out, "characters", "ra.html"), "utf8");
  assert.match(raPage, /portrait-img[^]*ep01_1h00m09s_abc\.webp/);
  assert.match(raPage, /<h2>Illustrations<\/h2>/);
  assert.ok(fs.existsSync(path.join(out, "lightbox.js")));
  assert.match(raPage, /<a class="zoom" href="\/images\/ep01_0h01m05s_abc\.webp" data-4k="\/images\/4k\/ep01_0h01m05s_abc\.webp">/);
  assert.ok(fs.existsSync(path.join(out, "images", "4k", "ep01_0h01m05s_abc.webp")));

  const bad = contentDir({
    "characters/ra.md": "---\nname: Ra\nportrait: ep09_0h00m01s_zzz\n---\n",
    "episodes/episode-1.md": "---\nnumber: 1\ntitle: One\nyoutube: abc\nillustrations:\n  - 0h01m05s: Ra\n  - at some point: Ra\n---\n",
  });
  const r = loadContent(bad);
  assert.ok(r.errors.some((e) => e.includes("has no image file images/ep01_0h01m05s_abc.webp")));
  assert.ok(r.errors.some((e) => e.includes("has no image file images/4k/ep01_0h01m05s_abc.webp")));
  assert.ok(r.errors.some((e) => e.includes('illustration "at some point: Ra"')));
  assert.ok(r.errors.some((e) => e.includes('portrait "ep09_0h00m01s_zzz"')));
});

test("build: search engine tags; addresses and sitemap only with a site URL", async () => {
  const { buildSite } = await import("../src/render/pages-index.js");
  const dir = contentDir({ "characters/ra.md": "---\nname: Ra\n---\nRa is the **sun** [god](x).\n" });
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "yard-out-"));
  const read = (...p) => fs.readFileSync(path.join(out, ...p), "utf8");
  buildSite(loadContent(dir).wiki, out);
  assert.match(read("characters", "ra.html"), /<meta name="description" content="Ra is the sun god\.">/);
  assert.doesNotMatch(read("characters", "ra.html"), /canonical|<!--seo/);
  assert.ok(!fs.existsSync(path.join(out, "sitemap.xml")));
  buildSite(loadContent(dir).wiki, out, { siteUrl: "https://x.github.io/w/", base: "/w" });
  assert.match(read("characters", "ra.html"), /<link rel="canonical" href="https:\/\/x\.github\.io\/w\/characters\/ra\.html">/);
  assert.match(read("index.html"), /<link rel="canonical" href="https:\/\/x\.github\.io\/w\/">/);
  assert.match(read("sitemap.xml"), /<loc>https:\/\/x\.github\.io\/w\/characters\/ra\.html<\/loc>/);
  assert.doesNotMatch(read("sitemap.xml"), /search\.html/);
  assert.match(read("search.html"), /content="noindex"/);
  assert.match(read("404.html"), /href="\/w\/images\/logo\.jpg"/);
  assert.doesNotMatch(read("404.html"), /canonical/);
  assert.doesNotMatch(read("sitemap.xml"), /404\.html/);
  assert.match(read("robots.txt"), /Sitemap: https:\/\/x\.github\.io\/w\/sitemap\.xml/);
});

test("auto-links: a name that is also a sentence word is not linked at the start of a sentence", async () => {
  const { site } = await import("../src/render/site.js");
  const dir = contentDir({ "characters/then.md": "---\nname: Then\n---\n" });
  const { linkify } = site(loadContent(dir).wiki);
  assert.doesNotMatch(linkify("Then they left. Then more came."), /<a /);
  assert.match(linkify("Thick and Then fought."), />Then<\/a>/);
});

test("search: ignores accents, takes words in any order, keeps capitals in snippets", async () => {
  const input = { value: "", focus: () => {}, addEventListener: (_, fn) => (input.type = fn) };
  const form = { querySelector: () => input, addEventListener: () => {} };
  const box = { innerHTML: "" };
  const items = [{ type: "character", title: "Até", url: "/a", text: "Até Daughter of Stonebeard" }];
  Object.assign(globalThis, {
    document: { getElementById: (id) => ({ search: form, results: box })[id] ?? null },
    location: { search: "" },
    fetch: async () => ({ json: async () => items }),
  });
  await import("../src/render/search-client.js");
  const search = async (q) => {
    input.value = q;
    input.type();
    await new Promise((r) => setImmediate(r));
    return box.innerHTML;
  };
  assert.match(await search("ate"), /Até Daughter of Stonebeard/);
  assert.match(await search("stonebeard daughter"), /href="\/a"/);
  assert.match(await search("stonebeard cat"), /No results/);
});

test("search box: suggests pages by name or alias, arrows and Enter open one", async () => {
  const on = {};
  const input = { value: "", focus: () => {}, addEventListener: (t, fn) => (on[t] = fn) };
  const list = { innerHTML: "", hidden: true, addEventListener: () => {} };
  const form = { querySelector: () => input, contains: () => false, addEventListener: (t, fn) => (on[t] = fn) };
  const items = [
    { type: "character", title: "Bowman", url: "/b", aliases: ["Old Stone"], text: "" },
    { type: "character", title: "Stonebeard", url: "/s", text: "" },
    { type: "place", title: "Nexus", url: "/n", text: "stone walls" },
  ];
  Object.assign(globalThis, {
    document: { getElementById: (id) => ({ search: form, suggest: list })[id] ?? null },
    location: { search: "", href: "" },
    fetch: async () => ({ json: async () => items }),
  });
  await import("../src/render/search-client.js?suggest");
  input.value = "Stone";
  on.input();
  await new Promise((r) => setImmediate(r));
  assert.equal(list.hidden, false);
  assert.match(list.innerHTML, /Stonebeard[^]*Bowman/);
  assert.doesNotMatch(list.innerHTML, /Nexus/);
  on.keydown({ key: "ArrowDown", preventDefault: () => {} });
  on.submit({ preventDefault: () => {} });
  assert.equal(location.href, "/s");
  on.focusout({});
  assert.equal(list.hidden, true);
});
