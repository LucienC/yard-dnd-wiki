// Builds the site from content/, once or at every save (the preview).
import fs from "node:fs";
import { buildSite } from "./render/pages-index.js";
import { log, OUT_DIR, CONTENT_DIR } from "./config.js";
import { loadContent } from "./lib/content.js";
import { gitDates } from "./lib/gitdates.js";

// Footer dates per output page: "created" from each file's header, "last edited"
// from git. List pages (main page, All …) show the wiki's latest edit.
function pageDates(wiki, contentDir) {
  const git = gitDates(contentDir);
  const dates = {};
  for (const p of wiki.allPages)
    dates[p.path] = { created: p.created, edited: git.edited.get(p.file), pending: git.pending.has(p.file) };
  const latest = [...git.edited.values()].sort().at(-1);
  const pending = git.pending.size > 0;
  for (const p of ["/index.html", "/all-characters.html", "/all-episodes.html", "/all-places.html", "/about.html"])
    dates[p] = { created: wiki.series.created, edited: latest, pending };
  return dates;
}

// Rebuild the site shortly after any file in content/ changes (the local preview).
// A broken page is reported and the last good build stays up.
export function watchContent(deps = {}) {
  const dir = deps.contentDir || CONTENT_DIR;
  let timer = null;
  fs.watch(dir, { recursive: true }, (_event, file) => {
    if (file && !/\.(md|json)$/.test(file)) return;
    clearTimeout(timer);
    timer = setTimeout(async () => {
      try {
        await build(deps);
      } catch (e) {
        log(`build failed, still showing the previous version: ${e.message}`);
      }
    }, 300);
  });
  log(`watching ${dir}: saving a page rebuilds the site`);
}

export async function build(deps = {}) {
  const contentDir = deps.contentDir || CONTENT_DIR;
  const { wiki, errors, warnings } = loadContent(contentDir);
  for (const m of warnings) log(`warning: ${m}`);
  if (errors.length) throw new Error(`${errors.length} problem(s) in content/:\n  ${errors.join("\n  ")}`);
  wiki.dates = pageDates(wiki, contentDir);
  // On GitHub, the workflow sets SITE_BASE (the Pages subfolder) and GITHUB_REPOSITORY
  // (for the "Suggest an edit" links); content/site.json "repo" works locally too.
  wiki.series.repo = wiki.series.repo || process.env.GITHUB_REPOSITORY || "";
  buildSite(wiki, deps.outDir || OUT_DIR, { dates: wiki.dates, base: deps.base ?? process.env.SITE_BASE ?? "", siteUrl: deps.siteUrl ?? process.env.SITE_URL ?? "" });
}
