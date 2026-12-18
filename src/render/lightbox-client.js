// Clicking an illustration (a link with class "zoom") shows it large over the page, with its
// caption, instead of opening the image file. It opens in 1080p (the link's href); the "4K"
// button (or the K key) switches to the link's data-4k file and back, and the choice is kept
// while going through the page's pictures with the arrows or ←/→.
// Clicking the picture (or the Z key) zooms to its real size, one image pixel per screen pixel
// (at least twice the fitted size), centred on the clicked point; drag or scroll to move around,
// click again (or Z) to fit it back. Switching 1080p/4K while zoomed keeps the same view, to compare. A click outside the picture, × or Escape closes it (Escape
// first leaves the zoom). Without JavaScript the link still opens the 1080p image.
(() => {
  if (window.__lightbox) return; // the script tag can appear twice on a page
  window.__lightbox = true;

  let box, stage, img, caption, sizeBtn, links = [], at = 0, use4k = false, zoomed = false;
  let drag = null; // {x, y, left, top, moved} while the mouse button is down on a zoomed picture

  function captionOf(link) {
    const fig = link.closest("figure");
    const cap = fig ? fig.querySelector("figcaption") : link.nextElementSibling;
    return cap ? cap.innerHTML : "";
  }

  // Where the picture's centre of view is, as fractions of its size, to keep it across a switch.
  function viewCentre() {
    if (!zoomed) return null;
    return [(stage.scrollLeft + stage.clientWidth / 2) / img.width, (stage.scrollTop + stage.clientHeight / 2) / img.height];
  }

  // `width`: keep this displayed width (switching 1080p/4K while zoomed keeps the same view).
  function zoomTo(fx, fy, width) {
    if (!width) {
      const fitted = img.getBoundingClientRect().width;
      const real = img.naturalWidth / (window.devicePixelRatio || 1);
      width = Math.max(real, fitted * 2);
    }
    zoomed = true;
    box.classList.add("zoomed");
    img.style.width = `${width}px`;
    stage.scrollLeft = fx * width - stage.clientWidth / 2;
    stage.scrollTop = fy * (width * img.naturalHeight / img.naturalWidth) - stage.clientHeight / 2;
  }

  function unzoom() {
    zoomed = false;
    box.classList.remove("zoomed");
    img.style.width = "";
  }

  function show(i, keepZoom = false) {
    const centre = keepZoom ? viewCentre() : null;
    const width = centre ? img.width : null;
    if (!keepZoom) unzoom();
    at = (i + links.length) % links.length;
    const want = use4k && links[at].dataset["4k"] ? new URL(links[at].dataset["4k"], location.href).href : links[at].href;
    if (img.src !== want) {
      box.classList.add("loading");
      img.onload = () => {
        box.classList.remove("loading");
        if (centre) zoomTo(...centre, width);
      };
      img.onerror = () => box.classList.remove("loading");
      img.src = want;
    }
    sizeBtn.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.size === "4k") === use4k)));
    sizeBtn.hidden = !links[at].dataset["4k"];
    img.alt = links[at].querySelector("img")?.alt ?? "";
    caption.innerHTML = captionOf(links[at]);
    box.querySelectorAll(".lb-prev, .lb-next").forEach((b) => (b.hidden = links.length < 2));
  }

  function toggleZoom(e) {
    if (zoomed) return unzoom();
    const r = img.getBoundingClientRect();
    if (e) zoomTo((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    else zoomTo(0.5, 0.5);
  }

  function open(link) {
    if (!box) {
      box = document.createElement("div");
      box.className = "lightbox";
      box.innerHTML = `<div class="lb-bar">
          <div class="lb-size" role="group" aria-label="Picture size (K)"><button data-size="1080" title="1080p (K)">1080p</button><button data-size="4k" title="4K (K)">4K</button></div>
          <button class="lb-close" title="Close (Esc)">×</button>
        </div>
        <button class="lb-prev" title="Previous (←)">‹</button>
        <figure><div class="lb-stage"><img title="Click to zoom (Z)"></div><figcaption></figcaption></figure>
        <button class="lb-next" title="Next (→)">›</button>`;
      stage = box.querySelector(".lb-stage");
      img = box.querySelector("img");
      img.draggable = false;
      caption = box.querySelector("figcaption");
      sizeBtn = box.querySelector(".lb-size");
      box.addEventListener("click", (e) => {
        const sizeChoice = e.target.closest(".lb-size button");
        if (sizeChoice) { if ((sizeChoice.dataset.size === "4k") !== use4k) toggleSize(); }
        else if (e.target.closest(".lb-size, .lb-bar") && !e.target.closest(".lb-close")) return;
        else if (e.target.closest(".lb-prev")) show(at - 1);
        else if (e.target.closest(".lb-next")) show(at + 1);
        else if (e.target.closest(".lb-close")) close();
        else if (e.target.closest(".lb-stage")) {
          if (drag?.moved) return; // the end of a drag, not a click
          if (e.target === img || zoomed) toggleZoom(e);
          else close();
        } else if (!e.target.closest("figure")) close();
      });
      stage.addEventListener("mousedown", (e) => {
        if (!zoomed || e.button !== 0) return;
        drag = { x: e.clientX, y: e.clientY, left: stage.scrollLeft, top: stage.scrollTop, moved: false };
        e.preventDefault();
      });
      window.addEventListener("mousemove", (e) => {
        if (!drag || e.buttons !== 1) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
        stage.scrollLeft = drag.left - dx;
        stage.scrollTop = drag.top - dy;
      });
      window.addEventListener("mouseup", () => setTimeout(() => (drag = null)));
      document.body.append(box);
    }
    links = [...document.querySelectorAll("a.zoom")];
    show(links.indexOf(link));
    box.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function toggleSize() {
    use4k = !use4k;
    show(at, true);
  }

  function close() {
    unzoom();
    box.classList.remove("open");
    document.body.style.overflow = "";
  }

  document.addEventListener("click", (e) => {
    const link = e.target.closest("a.zoom");
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    open(link);
  });
  document.addEventListener("keydown", (e) => {
    if (!box?.classList.contains("open")) return;
    if (e.key === "Escape") zoomed ? unzoom() : close();
    else if (e.key === "ArrowLeft") show(at - 1);
    else if (e.key === "ArrowRight") show(at + 1);
    else if (e.key === "k" || e.key === "K") toggleSize();
    else if (e.key === "z" || e.key === "Z") toggleZoom();
  });
})();
