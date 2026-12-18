// One wiki page = one Markdown file: a header between "---" lines, then the body.
//
//   ---
//   name: Stonebeard
//   aliases: Stone Beard, Bowman
//   race: githyanki
//   relations:
//     - Até: parent of (ep. 12) — a note
//   ---
//   Body text (Markdown)…
//
// Header rules (deliberately strict, no YAML library): one "key: value" per line;
// a key with no value followed by "  - item" lines is a list. Values are kept as
// text, in file order. `aliases` is comma-separated.

export function parsePage(text, file = "page") {
  const src = text.replace(/\r\n/g, "\n");
  const m = src.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file}: missing the "---" header block at the top`);
  const fields = [];
  let list = null;
  m[1].split("\n").forEach((line, i) => {
    if (!line.trim() || line.trim().startsWith("#")) return;
    const item = line.match(/^\s+-\s+(.*)$/);
    if (item) {
      if (!list) throw new Error(`${file}: header line ${i + 2}: list item without a "key:" line above it`);
      list.value.push(item[1].trim());
      return;
    }
    const kv = line.match(/^([A-Za-z][\w-]*):(?:\s+(.*))?$/);
    if (!kv) throw new Error(`${file}: header line ${i + 2}: expected "key: value", got "${line}"`);
    const [, key, value] = kv;
    if (fields.some((f) => f.key === key)) throw new Error(`${file}: header key "${key}" appears twice`);
    const f = value === undefined || value.trim() === "" ? { key, value: [] } : { key, value: value.trim() };
    list = Array.isArray(f.value) ? f : null;
    fields.push(f);
  });
  return { fields, body: m[2].replace(/^\n+/, "").replace(/\s+$/, "") };
}

// fields: [{ key, value }] in display order; value is a string, a list of strings,
// or null/empty (skipped).
export function serializePage(fields, body) {
  const lines = ["---"];
  for (const { key, value } of fields) {
    if (value == null || value === "" || (Array.isArray(value) && !value.length)) continue;
    if (Array.isArray(value)) lines.push(`${key}:`, ...value.map((v) => `  - ${String(v).replace(/\s*\n\s*/g, " ")}`));
    else lines.push(`${key}: ${String(value).replace(/\s*\n\s*/g, " ")}`);
  }
  lines.push("---", "");
  return lines.join("\n") + (body ? body.trim() + "\n" : "");
}

export const field = (page, key) => page.fields.find((f) => f.key === key)?.value;
