// "Last edited" dates for the page files, from git: the date of the last commit
// that changed each file, plus which files have uncommitted changes. Without git
// (or outside a repository) there are no edit dates, and pages show only their
// creation date.
import { execFileSync } from "node:child_process";
import path from "node:path";

const git = (dir, args) => execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });

// -> { available, edited: Map<"characters/x.md", "YYYY-MM-DD">, pending: Set<"characters/x.md"> }
export function gitDates(contentDir) {
  let root;
  try {
    root = git(contentDir, ["rev-parse", "--show-toplevel"]).trim();
  } catch {
    return { available: false, edited: new Map(), pending: new Set() };
  }
  const rel = (f) => path.relative(contentDir, path.join(root, f)).split(path.sep).join("/");
  const edited = new Map();
  let date = null;
  // Newest commit first, so the first date seen for a file is its last edit.
  for (const line of git(contentDir, ["log", "--format=@%cs", "--name-only", "--", "."]).split("\n")) {
    if (line.startsWith("@")) date = line.slice(1);
    else if (line.trim() && !edited.has(rel(line))) edited.set(rel(line), date);
  }
  const pending = new Set(
    git(contentDir, ["status", "--porcelain", "--untracked-files=all", "--", "."])
      .split("\n")
      .filter(Boolean)
      .map((l) => rel(l.slice(3).replace(/^.* -> /, "").replace(/^"|"$/g, ""))),
  );
  return { available: true, edited, pending };
}
