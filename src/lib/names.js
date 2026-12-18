// Which page a name means: the one place for how names are compared, used both to
// read the page files (content.js) and to auto-link prose (linkForms below).

// "Até" -> "ate", "Mrs. Pog" -> "mrs pog". Case, accents and punctuation do not count.
export const norm = (s) =>
  String(s || "")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

// `pages`: [{ name, aliases, shortNames }]. `titled` is the page with that title;
// `claimants` the pages that have it as an alias or short name.
export function nameIndex(pages) {
  const byName = new Map();
  const byAlias = new Map();
  for (const p of pages) {
    if (!byName.has(norm(p.name))) byName.set(norm(p.name), p);
    for (const a of [...(p.aliases || []), ...(p.shortNames || [])]) {
      const k = norm(a);
      if (k) byAlias.set(k, (byAlias.get(k) ?? new Set()).add(p));
    }
  }
  const titled = (form) => byName.get(norm(form)) ?? null;
  const claimants = (form) => [...(byAlias.get(norm(form)) ?? [])];
  return {
    titled,
    claimants,
    // Strict, for what a page file names (cast, places, relations): the title,
    // else an alias only one page has.
    resolve: (form) => titled(form) ?? (claimants(form).length === 1 ? claimants(form)[0] : null),
  };
}

// Aliases that are ordinary English: never auto-linked in prose.
const GENERIC = new Set(["queen", "king", "prince", "princess", "still", "the book", "book", "the one", "mother", "captain", "general", "sergeant", "the king", "the queen"]);

// Names that are also words a sentence often opens with (the demon Then): never
// linked as the first word of a sentence.
export const SENTENCE_WORDS = new Set(["then"]);

const weight = (p) => p.appearances?.length || 0;

// Surface forms to auto-link in prose, longest first. `pages`: [{ name, aliases, shortNames, url }].
export function linkForms(pages) {
  // Looser than `resolve`: a shared alias links to the page seen the most (the
  // first one on a tie), since prose has to link somewhere.
  const { titled, claimants } = nameIndex(pages);
  const owner = (form) => titled(form) ?? claimants(form).reduce((best, p) => (best && weight(best) >= weight(p) ? best : p), null);
  const forms = new Map();
  for (const p of pages)
    for (const [i, t] of [p.name, ...(p.aliases || []), ...(p.shortNames || [])].entries()) {
      const k = norm(t);
      if (!k || forms.has(k) || (i > 0 && GENERIC.has(k))) continue;
      if (owner(t) !== p) continue;
      // single words must match case ("Rat" the character, not "a rat")
      forms.set(k, { t, url: p.url, exactCase: p.exactCase || !/\s/.test(t.trim()) });
    }
  return [...forms.values()].sort((a, b) => b.t.length - a.t.length);
}
