// Client-side full-text search + search-box redirect. Loaded from all pages.
const esc = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Lower case without accents, so "ate" finds "Até". On NFC text every character
// folds to one character, so positions in the result match the original.
const fold = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// The subfolder the site is served from, set by every page (see frame.js).
const base = globalThis.BASE ?? "";

async function init() {
  const form = document.getElementById("search");
  const input = form.querySelector("input");
  const box = document.getElementById("results"); // only on the search page
  let data = null;
  const getData = async () => {
    if (!data) data = await (await fetch(base + "/search-index.json")).json();
    return data;
  };
  // Suggestions under the box: pages whose name or alias contains what is typed.
  // The search page has none, since its results already update while typing.
  const list = document.getElementById("suggest");
  let found = [];
  let active = -1;
  const draw = () => {
    list.hidden = !found.length;
    list.innerHTML = found
      .map((it, i) => `<a href="${it.url}"${i === active ? ' class="active"' : ""}>${esc(it.title)} <span class="hit-type">${esc(it.type)}</span></a>`)
      .join("");
  };
  const suggest = async () => {
    const q = fold(input.value.trim());
    const items = q ? await getData() : [];
    if (q !== fold(input.value.trim())) return; // typed on while loading
    // 0: the name starts with it, 1: the name contains it, 2: an alias does.
    const rank = (it) => {
      const title = fold(it.title);
      if (title.startsWith(q)) return 0;
      if (title.includes(q)) return 1;
      return (it.aliases ?? []).some((a) => fold(a).includes(q)) ? 2 : 3;
    };
    found = items
      .map((it) => ({ it, r: rank(it) }))
      .filter((x) => x.r < 3)
      .sort((a, b) => a.r - b.r || a.it.title.localeCompare(b.it.title))
      .slice(0, 8)
      .map((x) => x.it);
    active = -1;
    draw();
  };
  const close = () => {
    found = [];
    active = -1;
    draw();
  };
  if (!box) {
    input.addEventListener("input", suggest);
    input.addEventListener("focus", suggest);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Escape") return close();
      if (!found.length || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
      e.preventDefault();
      // -1 is the box itself: the arrows go round through it.
      const n = found.length + 1;
      active = ((active + 1 + (e.key === "ArrowDown" ? 1 : n - 1)) % n) - 1;
      draw();
    });
    // Leaving the box and its list closes it.
    form.addEventListener("focusout", (e) => {
      if (!form.contains(e.relatedTarget)) close();
    });
    // Keeps the focus in the box while a suggestion is clicked (Safari would drop it).
    list.addEventListener("mousedown", (e) => e.preventDefault());
  }
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (box) run(q);
    else if (found[active]) location.href = found[active].url;
    else if (q) location.href = base + "/search.html?q=" + encodeURIComponent(q);
  });
  if (!box) return;
  const run = async (q) => {
    const items = await getData();
    const ql = fold(q);
    const words = ql.split(/\s+/).filter(Boolean);
    // Every word must be in the page, in any order. The whole phrase ranks higher.
    const hits = (words.length ? items : [])
      .map((it) => {
        const title = fold(it.title);
        const shown = it.text.normalize("NFC");
        const text = fold(shown);
        if (!words.every((w) => title.includes(w) || text.includes(w))) return { score: 0 };
        let score = 1;
        if (title === ql) score += 20;
        if (title.includes(ql)) score += 10;
        if (title.startsWith(ql)) score += 5;
        score += 3 * words.filter((w) => title.includes(w)).length;
        if (text.includes(ql)) score += 2;
        let ti = text.indexOf(ql);
        if (ti < 0) ti = text.indexOf(words.find((w) => text.includes(w)));
        return { it, score, ti, shown };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 30);
    box.innerHTML = hits.length
      ? hits
          .map(({ it, ti, shown }) => {
            const start = Math.max(0, ti - 60);
            const snip =
              (start > 0 ? "…" : "") +
              shown.slice(start, start + 160) +
              (start + 160 < shown.length ? "…" : "");
            return `<div class="search-results"><span class="hit-type">${esc(it.type)}</span>
              <a class="hit-title" href="${it.url}">${esc(it.title)}</a><div class="hit-snip">${esc(snip)}</div></div>`;
          })
          .join("")
      : `<div class="search-results"><em>No results for “${esc(q)}”.</em></div>`;
  };
  input.addEventListener("input", () => run(input.value.trim()));
  input.value = (new URLSearchParams(location.search).get("q") || "").trim();
  input.focus();
  if (input.value) run(input.value);
}
// The "Suggest an edit" menu: copies the email, closes on Escape or a click elsewhere.
function initEditMenu() {
  const menu = document.getElementById("edit-menu");
  if (!menu) return;
  document.addEventListener("click", (e) => {
    if (!menu.contains(e.target)) menu.open = false;
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") menu.open = false;
  });
  const copy = document.getElementById("copy-email");
  copy?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(copy.dataset.text);
      copy.textContent = "Copied ✓";
    } catch {
      copy.textContent = "Copy failed";
    }
    setTimeout(() => (copy.textContent = "Copy email text"), 2000);
  });
}
// The phone menu. The list sits at the top of the page, under the bar that stays
// on screen: opening it goes there, closing it returns to where the reader was.
function initMenu() {
  const button = document.getElementById("menu-button");
  if (!button) return;
  const menu = document.getElementById("sidebar");
  let back = 0;
  const set = (open) => {
    menu.classList.toggle("open", open);
    button.setAttribute("aria-expanded", String(open));
  };
  button.addEventListener("click", () => {
    const open = !menu.classList.contains("open");
    if (open) back = window.scrollY;
    set(open);
    window.scrollTo(0, open ? 0 : back);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") set(false);
  });
}
init();
initEditMenu();
initMenu();
