import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { linkForms } from "../src/lib/names.js";
import { site } from "../src/render/site.js";

test("one owner per form; generic words and lowercase single words are not linked", () => {
  const pages = [
    { name: "Leonas", aliases: ["seamstress"], appearances: [1, 2], url: "/l" },
    { name: "The Seamstress", aliases: [], appearances: [3], url: "/s" },
    { name: "Stillborn", aliases: ["Still"], appearances: [1], url: "/b" },
  ];
  assert.equal(linkForms(pages).find((f) => f.t === "seamstress").url, "/l");
  assert.ok(!linkForms(pages).some((f) => f.t === "Still"));
  const wiki = { characters: [{ name: "Rat", slug: "rat", aliases: [] }], places: [], episodes: [] };
  assert.equal(site(wiki).linkify("a rat met Rat").match(/<a /g).length, 1);
});

test("footer dates: created from the file, last edited from git, pending when uncommitted", async () => {
  const { footerDates } = await import("../src/render/frame.js");
  const { gitDates } = await import("../src/lib/gitdates.js");
  const { execFileSync } = await import("node:child_process");
  assert.equal(footerDates({ created: "2026-10-29" }), "Page created October 29, 2026");
  assert.equal(footerDates({ created: "2026-10-29", edited: "2026-12-16" }), "Page created October 29, 2026 · last edited December 16, 2026");
  assert.match(footerDates({ created: "2026-10-29", edited: "2026-12-16", pending: true }), /not committed yet/);

  const repo = fs.mkdtempSync(path.join(os.tmpdir(), "yard-git-"));
  const content = path.join(repo, "content");
  fs.mkdirSync(path.join(content, "characters"), { recursive: true });
  assert.equal(gitDates(content).available, false);
  const g = (...a) => execFileSync("git", ["-C", repo, ...a], { stdio: "ignore", env: { ...process.env, GIT_COMMITTER_DATE: "2026-11-02T12:00:00Z", GIT_AUTHOR_DATE: "2026-11-02T12:00:00Z" } });
  g("init", "-q");
  fs.writeFileSync(path.join(content, "characters", "a.md"), "---\nname: A\n---\n");
  fs.writeFileSync(path.join(content, "characters", "b.md"), "---\nname: B\n---\n");
  g("add", "."); g("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "one");
  fs.writeFileSync(path.join(content, "characters", "b.md"), "---\nname: B2\n---\n");
  const d = gitDates(content);
  assert.equal(d.available, true);
  assert.equal(d.edited.get("characters/a.md"), "2026-11-02");
  assert.ok(d.pending.has("characters/b.md"));
  assert.ok(!d.pending.has("characters/a.md"));
});

test("suggest menu: GitHub file link and an email filled in for the page", async () => {
  const { frame } = await import("../src/render/frame.js");
  const wiki = {
    series: { title: "T", repo: "o/r", suggestEmail: "a@b.org" },
    siteUrl: "https://x.org", characters: [], places: [], episodes: [], pages: [],
  };
  const html = frame({ path: "/characters/a.html", title: "A & B", wiki, body: "", source: "characters/a.md" });
  assert.match(html, /href="https:\/\/github\.com\/o\/r\/edit\/main\/content\/characters\/a\.md"/);
  const mailto = new URL(html.match(/href="(mailto:[^"]+)"/)[1].replaceAll("&amp;", "&"));
  assert.equal(mailto.pathname, "a@b.org");
  assert.equal(mailto.searchParams.get("subject"), "Suggestion: A & B");
  assert.match(mailto.searchParams.get("body"), /^Page: A & B\r\nLink: https:\/\/x\.org\/characters\/a\.html\r\n/);
  assert.match(html, /id="copy-email" data-text="To: a@b\.org&#13;&#10;Subject: Suggestion: A &amp; B&#13;&#10;/);
  assert.doesNotMatch(frame({ path: "/about.html", title: "About", wiki, body: "" }), /id="edit-menu"/);
});
