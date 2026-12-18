// Shared page parts built from the header fields and the relations.
import { esc } from "./frame.js";
import { site } from "./site.js";
import { inverse, predicateText } from "../lib/relations.js";

// "homeland" -> "Homeland", "home_town" / "home-town" / "homeTown" -> "Home town".
export const fieldLabel = (key) => {
  if (key === "aliases") return "Also known as";
  const words = key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").toLowerCase().trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

// Infobox rows: the page's header fields, in file order.
export function infoboxRows(page, refs) {
  return (page.infobox ?? [])
    .filter((f) => f.value && (!Array.isArray(f.value) || f.value.length))
    .map((f) => {
      const value = Array.isArray(f.value) ? f.value.join(", ") : f.value;
      return `<tr><th>${esc(fieldLabel(f.key))}</th><td>${f.key === "aliases" ? esc(value) : refs.linkify(value)}</td></tr>`;
    })
    .join("\n        ");
}

// Every relation a page takes part in, seen from that page: its own lines, plus
// other pages' lines pointing at it, reversed ("A parent of B" shows on B as
// "child of A"). A relation written on both pages is shown once.
export function relationsFor(slug, wiki) {
  const rows = [];
  const seen = new Set();
  const add = (row) => {
    const key = `${row.predicate}|${row.otherSlug}`;
    if (seen.has(key)) return;
    seen.add(key);
    rows.push(row);
  };
  for (const r of wiki.relations.filter((r) => r.subject === slug))
    add({ predicate: r.predicate, otherSlug: r.object, otherName: r.objectName, episodes: r.episodes ?? [], note: r.note });
  for (const r of wiki.relations.filter((r) => r.object === slug && r.subject !== slug))
    add({ predicate: inverse(r.predicate), otherSlug: r.subject, otherName: r.subjectName, episodes: r.episodes ?? [], note: r.note });
  return rows;
}

export function relationsHtml(slug, wiki) {
  const refs = site(wiki);
  const rows = relationsFor(slug, wiki);
  if (!rows.length) return "";
  return `
      <h2>Relationships</h2>
      <div>${rows
        .map((r) => {
          const note = r.note ? ` <span class="rel-note" style="color:var(--muted)">— ${esc(r.note)}</span>` : "";
          const eps = r.episodes.length
            ? `<span class="rel-note" style="color:var(--muted);font-size:12px"> (ep. ${r.episodes.map((n) => `<a href="${refs.episodeUrl(n)}">${n}</a>`).join(", ")})</span>`
            : "";
          return `<div class="rel-row"><span class="pred">${esc(predicateText(r.predicate))}</span>${refs.refLink(r.otherSlug, r.otherName)}${note}${eps}</div>`;
        })
        .join("")}</div>`;
}
