// Relation types between pages: the words written in a header, the stored
// predicate, the reverse shown on the other page, and the line format.

export const RELATIONS = {
  "parent of": "parent_of", "child of": "child_of", "sibling of": "sibling_of", "cousin of": "cousin_of",
  "married to": "married_to", "divorced from": "divorced_from", "engaged to": "engaged_to",
  "ex-partner of": "ex_partner_of", "lover of": "lover_of", "friend of": "friend_of", "ally of": "ally_of",
  "enemy of": "enemy_of", "rival of": "rival_of", "mentor of": "mentor_of", "student of": "student_of",
  "servant of": "servant_of", "employer of": "employer_of", "guardian of": "guardian_of",
  "acquaintance of": "acquaintance_of", "member of": "member_of", "alter ego of": "alter_ego_of",
  "ward of": "ward_of", "has member": "has_member",
};
const WORDS = Object.fromEntries(Object.entries(RELATIONS).map(([words, p]) => [p, words]));
export const predicateText = (p) => WORDS[p] ?? p.replace(/_/g, " ");

// What the other page shows: "A parent of B" appears on B's page as "child of A".
// Types not listed here read the same both ways (friend, sibling, enemy…).
const INVERSE = {
  parent_of: "child_of", child_of: "parent_of", mentor_of: "student_of", student_of: "mentor_of",
  employer_of: "servant_of", servant_of: "employer_of", guardian_of: "ward_of", ward_of: "guardian_of",
  member_of: "has_member", has_member: "member_of",
};
export const inverse = (predicate) => INVERSE[predicate] ?? predicate;

// "- Georg: child of (ep. 1, 29) — a note". Null if the line is not a relation.
const LINE = /^(.+?):\s+([a-z][a-z -]*?)(?:\s+\(ep\.\s*([\d,\s]+)\))?(?:\s+—\s+(.*))?$/;
export function parseRelation(line) {
  const m = line.match(LINE);
  const predicate = m && RELATIONS[m[2].trim()];
  if (!predicate) return null;
  return {
    target: m[1].trim(),
    predicate,
    episodes: m[3] ? m[3].split(",").map((s) => Number(s.trim())).filter(Boolean) : [],
    ...(m[4] ? { note: m[4].trim() } : {}),
  };
}
