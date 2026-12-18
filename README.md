# The Yard D&D wiki

The source of <https://yard-dnd-wiki.com/>, a fan wiki of
[The Yard D&D campaign](https://www.youtube.com/playlist?list=PLtiWkKVZkCXXx1JdFvTmaXQC7vti83Vt4)

Every page of the wiki is a Markdown file in [`content/`](content/).

## Contributing

Participation, corrections and additions are welcome.

- **On GitHub:** click "✎ Suggest an edit" at the top of a page, then "GitHub". GitHub opens the
  file, and your change becomes a pull request. You need a GitHub account.
- **By email:** in the same menu, "Email" opens a message with the page already filled in
  ("Copy email text" if no mail app opens). You can also write to <contact@yard-dnd-wiki.com>:
  name the page and, if you can, the episode and timestamp.

## Preview your changes

You need [Node.js](https://nodejs.org/) 20 or later and git.

```bash
node src/cli.js serve   # http://localhost:3000, rebuilt each time you save a page
node src/cli.js build   # write the site to out/
npm test
```

## Page files

`content/characters/stonebeard.md`:

```markdown
---
name: Stonebeard
aliases: Stone Beard, Bowman
race: Githyanki
class: Fighter
created: 2026-10-29
relations:
  - Até: parent of (ep. 57) — Até and Abaddon are the children of Stonebeard and Sirius.
  - Sirius: lover of (ep. 28, 29)
---
Stonebeard is a veteran of the war against the demons…
```

- **The file name is the page's address** (`stonebeard.md` becomes `/characters/stonebeard.html`).
  Changing `name:` changes the title, not the address.
- **The infobox shows every header line, in the order written**, labelled from its name: add
  `homeland: The Nexus` between `race` and `class` and it appears there, on that page only.
  `name`, `relations` and `created` are not infobox rows; `aliases` shows as "Also known as".
  `short:` lists short forms of the title (`short: Rone` on Rone Callidus): they link in the text and
  resolve in casts and relations, but are not shown anywhere on the page.
- **The text below the header is Markdown**: paragraphs, `## headings`, `- lists`, `**bold**`,
  `*italic*`, `[links](https://…)`. Page titles and aliases in the text link themselves.
- **Places** (`content/places/`) have `name`, `type` (and optionally `aliases`), with the
  description as the text.
- **Episodes** (`content/episodes/episode-N.md`) have `number`, `title`, `youtube` (the video ID)
  and `created`, a `cast:` list (`- Stonebeard: what he does in this episode`) and a `places:`
  list. The text is the summary, then `## Key events` as a numbered list.
  An `illustrations:` list names the art shown full screen in the episode:
  `- 0h10m37s: Leonas Azul`, several names separated by commas, and an optional note after
  ` — `. The picture is `content/images/ep01_0h10m37s_<youtube>.webp` (the episode number on
  two digits, the time, the video ID), at 1920x1080, with the same name at 3840x2160 in
  `content/images/4k/`. Pages show the 1080p file; a click shows it large, and the "4K" button
  (or the K key) switches to the 4K file. Clicking the large picture (or Z) zooms to its real
  size; drag to move around, click again to fit it back. Names that are pages link and put the picture in those
  pages' galleries; anything else (`Opening titles`) is shown as a plain caption.
- **Portrait:** a character, place or one-off page shows, at the top of its infobox, the first
  illustration of that page alone with no note. To choose another, add
  `portrait: ep50_1h30m37s_<youtube>` (an illustration listed on an episode page).

- **One-off pages** (`content/pages/`) are for what is neither a character nor a place, such as
  a crew: `name` (and optionally `aliases`), then the text. They are in no menu and no cast
  list, except `resume.md` (the story so far, written by hand), which is linked in the left menu. A relation can point at one (`- The Five: member of`), and the page lists its members.

### What is computed

- **Appearances** come from the episodes' `cast:` and `places:` lists. To
  add someone to an episode, add them to that episode's cast; every page updates.
- **Galleries.** A page's "Illustrations" section lists every picture its name is on, from the
  episodes' `illustrations:` lists, with the episode and a link to that moment of the video.
- **Reverse relations.** A relation is written once, on one page:
  `- Até: parent of` on Stonebeard's page shows "child of Stonebeard" on Até's page.
- **Dates.** "Page created" is the `created:` line. "Last edited" is the date of the last git
  commit that changed the file ("not committed yet" in the preview for unsaved work).

### Relation types

| Written | Shown on the other page |
|---|---|
| parent of / child of | child of / parent of |
| mentor of / student of | student of / mentor of |
| employer of / servant of | servant of / employer of |
| guardian of / ward of | ward of / guardian of |
| member of / has member | has member / member of |
| sibling of, cousin of, married to, divorced from, engaged to, ex-partner of, lover of, friend of, ally of, enemy of, rival of, acquaintance of, alter ego of | the same |

A target with no page (e.g. "Goblin Cadets") is shown as plain text, and the build lists it as a
warning, so typos show up. An unknown type is an error.

## Layout

```
content/          the wiki: one Markdown file per page, and the illustrations
src/              the site builder and the local preview
test/             its tests
.github/          the check and publishing workflows
```
