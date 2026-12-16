// Model apartment galleries (residencial.html): tabs switch between the two
// model apartments, and a thumbnail opens a full-screen carousel of that
// gallery's photos. One shared <dialog> for every gallery.
// Keys: ←/→ to move, Esc to close. Touch: swipe left/right.
(function () {
  // Tabs that switch between the model apartments (69.5 m² / 105 m²)
  document.querySelectorAll("[data-model-tabs]").forEach((wrap) => {
    const tabs = Array.from(wrap.querySelectorAll("[data-model-tab]"));
    function select(i, focus) {
      tabs.forEach((tab, k) => {
        const on = k === i;
        tab.classList.toggle("is-active", on);
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.tabIndex = on ? 0 : -1;
        document.getElementById(tab.getAttribute("aria-controls")).hidden = !on;
      });
      if (focus) tabs[i].focus();
    }
    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => select(i));
      tab.addEventListener("keydown", (e) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        select((i + step + tabs.length) % tabs.length, true);
      });
    });
  });

  const galleries = document.querySelectorAll("[data-gallery]");
  if (!galleries.length) return;

  const box = document.createElement("dialog");
  box.className = "gallery-lightbox";
  box.setAttribute("aria-label", "Galería de fotos");
  box.innerHTML =
    '<div class="gallery-lightbox__stage">' +
    '  <img class="gallery-lightbox__img" alt="" />' +
    "</div>" +
    '<p class="gallery-lightbox__caption" aria-live="polite"></p>' +
    '<button class="gallery-lightbox__close" type="button" aria-label="Cerrar">&times;</button>' +
    '<button class="gallery-lightbox__arrow gallery-lightbox__arrow--prev" type="button" aria-label="Foto anterior">&#10094;</button>' +
    '<button class="gallery-lightbox__arrow gallery-lightbox__arrow--next" type="button" aria-label="Foto siguiente">&#10095;</button>';
  document.body.appendChild(box);

  const img = box.querySelector(".gallery-lightbox__img");
  const caption = box.querySelector(".gallery-lightbox__caption");
  const stage = box.querySelector(".gallery-lightbox__stage");

  let items = []; // [{ src, label, alt }] of the gallery that was opened
  let index = 0;
  let opener = null;

  function show(i) {
    index = (i + items.length) % items.length;
    const item = items[index];
    img.classList.remove("is-loaded");
    img.onload = () => img.classList.add("is-loaded");
    img.src = item.src;
    img.alt = item.alt;
    if (img.complete) img.classList.add("is-loaded");
    caption.textContent = item.label + "  ·  " + (index + 1) + " / " + items.length;
    // Warm up the neighbours so moving through the carousel feels instant
    [index + 1, index - 1].forEach((k) => {
      new Image().src = items[(k + items.length) % items.length].src;
    });
  }

  function open(gallery, i, button) {
    items = Array.from(gallery.querySelectorAll("[data-gallery-item]")).map((b) => ({
      src: b.dataset.full,
      label: b.querySelector(".model-gallery__caption").textContent.trim(),
      alt: b.querySelector("img").alt,
    }));
    opener = button;
    show(i);
    box.showModal();
    document.documentElement.classList.add("has-lightbox");
  }

  galleries.forEach((gallery) => {
    gallery.querySelectorAll("[data-gallery-item]").forEach((button, i) => {
      button.addEventListener("click", () => open(gallery, i, button));
    });
  });

  box.querySelector(".gallery-lightbox__arrow--prev").addEventListener("click", () => show(index - 1));
  box.querySelector(".gallery-lightbox__arrow--next").addEventListener("click", () => show(index + 1));
  box.querySelector(".gallery-lightbox__close").addEventListener("click", () => box.close());

  // Click on the dark area around the photo closes it
  box.addEventListener("click", (e) => {
    if (e.target === box || e.target === stage) box.close();
  });

  box.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") show(index - 1);
    else if (e.key === "ArrowRight") show(index + 1);
  });

  box.addEventListener("close", () => {
    document.documentElement.classList.remove("has-lightbox");
    img.removeAttribute("src");
    if (opener) opener.focus();
  });

  // Swipe
  let startX = null;
  let startY = 0;
  stage.addEventListener(
    "touchstart",
    (e) => {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    },
    { passive: true }
  );
  stage.addEventListener(
    "touchend",
    (e) => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      startX = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show(index + (dx < 0 ? 1 : -1));
    },
    { passive: true }
  );
})();
