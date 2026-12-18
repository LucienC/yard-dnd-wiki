// Loads the wiki from content/: the page files are the source of truth.
//
//   content/site.json             series title, channel, playlist, created
//   content/characters/<slug>.md  name, aliases, race, class, created, relations
//   content/places/<slug>.md      name, type, created
//   content/pages/<slug>.md       one-off page (a crew…): name, aliases, created, relations;
//                                 listed in no menu and never in a cast
//   content/episodes/<slug>.md    number, title, youtube, created, cast, places, illustrations;
//                                 body = summary, then "## Key events" as a numbered list
//   content/images/               illustrations shown in the episodes, one file per
//                                 `illustrations:` line: ep<NN>_<time>_<youtube>.webp (1920x1080),
//                                 and the same name in content/images/4k/ (3840x2160)
//
// The file name is the page's slug (its URL). Appearances are
// derived from the episodes' cast/places lists and never stored on a page.
import fs from "node:fs";
import path from "node:path";
import { parsePage, field } from "./pagefile.js";
import { nameIndex, norm } from "./names.js";
import { parseRelation, RELATIONS } from "./relations.js";

const KINDS = ["characters", "places", "pages", "episodes"];

function readKind(dir, kind) {
  const d = path.join(dir, kind);
  if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).filter((f) => f.endsWith(".md")).sort().map((f) => {
    const rel = `${kind}/${f}`;
    return { ...parsePage(fs.readFileSync(path.join(d, f), "utf8"), rel), slug: f.slice(0, -3), file: rel };
  });
}

const splitList = (v) => (Array.isArray(v) ? v : String(v ?? "").split(",")).map((s) => s.trim()).filter(Boolean);
// Infobox rows: every header field, in file order, except the ones shown elsewhere.
const NOT_IN_INFOBOX = new Set(["name", "relations", "created", "short", "number", "title", "youtube", "cast", "places", "illustrations", "portrait"]);
const infobox = (page) => page.fields.filter((f) => !NOT_IN_INFOBOX.has(f.key));

// "- 0h10m37s: Leonas Azul" or "- 0h20m28s: Shozi, Georg Jr. — a note": an illustration shown
// full screen at that time of the episode. The names are pages (linked, and the picture joins
// their gallery); text that is not a page name is kept as a plain caption.
export const ILLUSTRATION_LINE = /^(\d+)h(\d{2})m(\d{2})s:\s+(.+?)(?:\s+—\s+(.*))?$/;
export const illustrationFile = (number, time, youtube) => `ep${String(number).padStart(2, "0")}_${time}_${youtube}.webp`;

// What whole-site features need of any page. `path` is its address in the site.
const identity = (page, label) => {
  const kind = page.file.split("/")[0];
  return { kind, slug: page.slug, file: page.file, path: `/${kind}/${page.slug}.html`, label: label || page.slug };
};

export function loadContent(dir) {
  const errors = [];
  const warnings = [];
  const site = JSON.parse(fs.readFileSync(path.join(dir, "site.json"), "utf8"));
  const pages = Object.fromEntries(KINDS.map((k) => [k, readKind(dir, k)]));

  const characters = pages.characters.map((p) => ({
    ...identity(p, field(p, "name")),
    name: field(p, "name") || p.slug,
    aliases: splitList(field(p, "aliases")),
    shortNames: splitList(field(p, "short")),
    race: field(p, "race") || null,
    class: field(p, "class") || null,
    created: field(p, "created") || null,
    infobox: infobox(p),
    lore: p.body,
    appearances: [],
    portraitField: field(p, "portrait") || null,
    illustrations: [],
  }));
  const places = pages.places.map((p) => ({
    ...identity(p, field(p, "name")),
    name: field(p, "name") || p.slug,
    aliases: splitList(field(p, "aliases")),
    shortNames: splitList(field(p, "short")),
    type: field(p, "type") || "Place",
    created: field(p, "created") || null,
    infobox: infobox(p),
    description: p.body,
    appearances: [],
    portraitField: field(p, "portrait") || null,
    illustrations: [],
  }));
  const others = pages.pages.map((p) => ({
    ...identity(p, field(p, "name")),
    name: field(p, "name") || p.slug,
    aliases: splitList(field(p, "aliases")),
    shortNames: splitList(field(p, "short")),
    created: field(p, "created") || null,
    infobox: infobox(p),
    body: p.body,
    portraitField: field(p, "portrait") || null,
    illustrations: [],
  }));
  const bySlug = Object.fromEntries(Object.entries({ characters, places, pages: others }).map(([k, list]) => [k, new Map(list.map((x) => [x.slug, x]))]));

  // Which page a name in a page file means (see names.js). Episodes have no names.
  const named = [...characters, ...places, ...others];
  for (const p of pages.characters.concat(pages.places, pages.pages)) if (!field(p, "name")) errors.push(`${p.file}: missing "name:"`);
  const titles = new Map();
  for (const x of named) {
    const k = norm(x.name);
    if (titles.has(k)) errors.push(`${x.file}: the title "${x.name}" is already used by ${titles.get(k).file}`);
    else titles.set(k, x);
  }
  const { resolve } = nameIndex(named);

  const episodes = pages.episodes.map((p) => {
    const number = Number(field(p, "number"));
    if (!Number.isInteger(number) || number < 1) errors.push(`${p.file}: "number:" must be a positive whole number`);
    const youtube = field(p, "youtube") || "";
    const [summary, events = ""] = p.body.split(/^##\s+Key events\s*$/m);
    const cast = [];
    for (const line of Array.isArray(field(p, "cast")) ? field(p, "cast") : []) {
      const [, name, oneLine = ""] = line.match(/^(.+?)(?::\s+(.*))?$/);
      const hit = resolve(name.trim());
      if (!hit || hit.kind !== "characters") { errors.push(`${p.file}: cast "${name}" is not a character page title or alias`); continue; }
      cast.push({ slug: hit.slug, name: hit.name, oneLine: oneLine.trim() });
    }
    const eplaces = [];
    for (const name of Array.isArray(field(p, "places")) ? field(p, "places") : []) {
      const hit = resolve(name);
      if (!hit || hit.kind !== "places") { errors.push(`${p.file}: place "${name}" is not a place page title or alias`); continue; }
      eplaces.push({ slug: hit.slug, name: hit.name });
    }
    const illustrations = [];
    for (const line of Array.isArray(field(p, "illustrations")) ? field(p, "illustrations") : []) {
      const m = line.match(ILLUSTRATION_LINE);
      if (!m) { errors.push(`${p.file}: illustration "${line}" — expected "0h10m37s: Name, Name — optional note"`); continue; }
      const [, h, min, sec, who, note] = m;
      const time = `${Number(h)}h${min}m${sec}s`;
      const file = illustrationFile(number, time, youtube);
      for (const f of [file, `4k/${file}`])
        if (!fs.existsSync(path.join(dir, "images", f))) errors.push(`${p.file}: illustration ${time} has no image file images/${f}`);
      const names = who.split(",").map((s) => s.trim()).filter(Boolean);
      const hits = names.map(resolve);
      if (hits.some(Boolean) && !hits.every(Boolean))
        warnings.push(`${p.file}: illustration ${time}: ${names.filter((_, i) => !hits[i]).map((n) => `"${n}"`).join(", ")} has no page (shown as plain text)`);
      const subjects = hits.every(Boolean)
        ? hits.map(({ kind, slug, name }) => ({ kind, slug, name }))
        : [];
      illustrations.push({
        episode: number, time, seconds: Number(h) * 3600 + Number(min) * 60 + Number(sec), file, subjects,
        caption: subjects.length ? null : who.trim(), note: note?.trim() || null,
        watch: `https://www.youtube.com/watch?v=${youtube}&t=${Number(h) * 3600 + Number(min) * 60 + Number(sec)}s`,
      });
    }
    return {
      ...identity(p, field(p, "title")),
      number,
      title: field(p, "title") || p.slug,
      youtubeId: youtube,
      url: `https://www.youtube.com/watch?v=${youtube}`,
      thumbnail: youtube ? `https://i.ytimg.com/vi/${youtube}/hqdefault.jpg` : null,
      created: field(p, "created") || null,
      infobox: infobox(p),
      summary: summary.trim(),
      keyEvents: events.split("\n").map((l) => l.match(/^\s*\d+\.\s+(.*)$/)?.[1]).filter(Boolean),
      cast,
      places: eplaces,
      illustrations,
    };
  }).sort((a, b) => a.number - b.number);
  for (let i = 1; i < episodes.length; i++)
    if (episodes[i].number === episodes[i - 1].number) errors.push(`${episodes[i].slug}: episode number ${episodes[i].number} is used twice`);

  // Derived: appearances, from the episodes' cast and places lists.
  for (const e of episodes) {
    for (const c of e.cast) bySlug.characters.get(c.slug).appearances.push(e.number);
    for (const p of e.places) bySlug.places.get(p.slug).appearances.push(e.number);
  }
  for (const x of [...characters, ...places]) x.appearances = [...new Set(x.appearances)];

  // Derived: each page's gallery, from the episodes' illustrations lists, and its portrait:
  // the "portrait:" file if given, else the first picture of that page alone without a note.
  for (const e of episodes)
    for (const ill of e.illustrations)
      for (const s of ill.subjects) bySlug[s.kind].get(s.slug).illustrations.push(ill);
  for (const [kind, list] of [["characters", characters], ["places", places], ["pages", others]])
    for (const x of list) {
      const alone = x.illustrations.filter((i) => i.subjects.length === 1);
      x.portrait = alone.find((i) => !i.note) ?? alone[0] ?? null;
      if (x.portraitField) {
        const want = x.portraitField.replace(/\.webp$/, "");
        const hit = episodes.flatMap((e) => e.illustrations).find((i) => i.file === `${want}.webp`);
        if (hit) x.portrait = hit;
        else errors.push(`${kind}/${x.slug}.md: portrait "${x.portraitField}" is not an illustration listed on an episode page`);
      }
    }
  for (const c of characters) {
    if (!c.appearances.length) warnings.push(`characters/${c.slug}.md: not in any episode's cast list`);
  }

  // Stable order for lists: first appearance, then most appearances, then name.
  const order = (a, b) => (a.appearances[0] ?? 1e9) - (b.appearances[0] ?? 1e9) || b.appearances.length - a.appearances.length || a.name.localeCompare(b.name);
  characters.sort(order);
  places.sort(order);

  const relations = [];
  for (const p of [...pages.characters, ...pages.pages]) {
    const subject = bySlug[p.file.split("/")[0]].get(p.slug);
    for (const line of Array.isArray(field(p, "relations")) ? field(p, "relations") : []) {
      const r = parseRelation(line);
      if (!r) {
        errors.push(`${p.file}: relation "${line}" — expected "Name: <type>" with a type from: ${Object.keys(RELATIONS).join(", ")}`);
        continue;
      }
      const { target, predicate, ...rest } = r;
      const obj = resolve(target);
      if (!obj) warnings.push(`${p.file}: relation target "${target}" has no page (shown as plain text)`);
      relations.push({
        subject: subject.slug,
        subjectName: subject.name,
        predicate,
        object: obj ? obj.slug : target.toLowerCase(),
        objectName: obj ? obj.name : target,
        ...rest,
      });
    }
  }

  const wiki = {
    series: { id: site.playlistId, title: site.title, channel: site.channel, created: site.created ?? null, repo: site.repo ?? "", branch: site.branch ?? "main", artCredit: site.artCredit ?? null, artCreditUrl: site.artCreditUrl ?? null, kofiUrl: site.kofiUrl ?? null, suggestEmail: site.suggestEmail ?? null, analyticsToken: site.cloudflareAnalyticsToken ?? null, episodeCount: episodes.length, generatedAt: new Date().toISOString() },
    episodes,
    characters,
    places,
    pages: others,
    // Every page once, for features that cover the whole site.
    allPages: [...characters, ...episodes, ...places, ...others],
    relations,
    imagesDir: path.join(dir, "images"),
  };
  return { wiki, errors, warnings };
}
