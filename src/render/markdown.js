// A small Markdown renderer for page bodies (zero dependencies). Supports
// paragraphs, "## headings", "- " and "1. " lists, **bold**, *italic* and
// [text](url) links. Plain text goes through `linkify` (escapes it and
// auto-links page names), so names inside bold or italic are linked too.

import { esc } from "./site.js";

// Link addresses allowed in page Markdown: site paths, anchors and web links.
// Anything else (javascript:, data:…) stays as plain text.
const SAFE_HREF = /^(\/|#|https?:\/\/)/i;

export function inline(text, linkify) {
  const links = [];
  const withLinks = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, href) =>
    !SAFE_HREF.test(href) ? m : `\u0001${links.push(`<a class="mw-link" href="${esc(/^\/(?!\/)/.test(href) && linkify.href ? linkify.href(href) : href)}"${/^https?:/.test(href) ? ' target="_blank"' : ""}>${esc(label)}</a>`) - 1}\u0001`);
  return linkify(withLinks)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?![*\w])/g, "$1<em>$2</em>")
    .replace(/\u0001(\d+)\u0001/g, (_m, i) => links[Number(i)]);
}

export function markdown(text, linkify) {
  const out = [];
  for (const block of String(text ?? "").trim().split(/\n\s*\n/)) {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    const h = lines[0].match(/^(#{2,4})\s+(.*)$/);
    if (h && lines.length === 1) out.push(`<h${h[1].length}>${inline(h[2], linkify)}</h${h[1].length}>`);
    else if (lines.every((l) => /^[-*]\s+/.test(l)))
      out.push(`<ul>${lines.map((l) => `<li>${inline(l.replace(/^[-*]\s+/, ""), linkify)}</li>`).join("")}</ul>`);
    else if (lines.every((l) => /^\d+\.\s+/.test(l)))
      out.push(`<ol>${lines.map((l) => `<li>${inline(l.replace(/^\d+\.\s+/, ""), linkify)}</li>`).join("")}</ol>`);
    else out.push(`<p>${inline(lines.join(" "), linkify)}</p>`);
  }
  return out.join("");
}
