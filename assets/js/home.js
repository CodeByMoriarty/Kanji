(function () {
  "use strict";

  const N = window.Nihongo;
  const grid = document.getElementById("seriesGrid");
  const slot = document.getElementById("panelSlot");
  const tabButtons = document.querySelectorAll("[data-tab]");
  const compact = window.matchMedia("(max-width: 639px)");

  let tab = "vocab";
  let openId = null;

  // Location hash keeps the view shareable and lets lesson pages link back: #grammar/irodori-3
  function syncHash() {
    const hash = openId ? `#${tab}/${openId}` : `#${tab}`;
    history.replaceState(null, "", hash);
  }

  function closePanel() {
    document.querySelectorAll("[data-panel]").forEach((p) => p.remove());
    grid.querySelectorAll("[aria-expanded]").forEach((c) => c.setAttribute("aria-expanded", "false"));
    openId = null;
  }

  function lessonTile(book, n) {
    const label = N.esc(N.lessonLabel(book, n));
    if (n > book.available) {
      return `
        <div class="flex flex-col items-center justify-center rounded-xl border border-dashed border-line py-3 opacity-45 sm:py-4" title="Coming soon">
          <span class="text-xl font-bold leading-none sm:text-2xl">${n}</span>
          <span class="mt-1 text-[10px] sm:text-xs">soon</span>
        </div>`;
    }
    return `
      <a href="${N.lessonUrl(tab, book.id, n)}"
         class="flex flex-col items-center justify-center rounded-xl border border-line bg-white py-3 transition hover:-translate-y-0.5 hover:border-(--c) hover:bg-paper-deep active:scale-95 sm:py-4">
        <span class="text-xl font-bold leading-none text-(--c) sm:text-2xl">${n}</span>
        <span class="mt-1 text-[10px] text-ink/50 sm:text-xs">${label}</span>
      </a>`;
  }

  function buildPanel(book) {
    const panel = document.createElement("div");
    panel.dataset.panel = "";
    panel.setAttribute("role", "region");
    panel.setAttribute("aria-label", `${book.name} lessons`);
    panel.style.setProperty("--c", book.color);
    panel.className =
      "col-span-full animate-pop rounded-2xl border border-(--c) bg-white p-4 motion-reduce:animate-none sm:p-6";

    const tiles = Array.from({ length: book.total }, (_, i) => lessonTile(book, i + 1)).join("");
    panel.innerHTML = `
      <div class="mb-4 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <p class="text-base font-bold text-(--c) sm:text-lg">${N.esc(book.name)}</p>
          <p class="text-xs text-ink/50">${N.esc(book.sub)} · ${book.available} lessons</p>
        </div>
        <button type="button" data-close
                class="shrink-0 rounded-full border border-line px-3 py-1.5 text-xs transition hover:bg-paper-deep sm:text-sm">Close ✕</button>
      </div>
      <div class="grid grid-cols-4 gap-2 sm:grid-cols-6 sm:gap-3 lg:grid-cols-9">${tiles}</div>`;
    panel.querySelector("[data-close]").addEventListener("click", () => { closePanel(); syncHash(); });
    return panel;
  }

  function openBook(book, card) {
    const wasOpen = openId === book.id;
    closePanel();
    if (wasOpen) return syncHash();
    openId = book.id;
    card.setAttribute("aria-expanded", "true");
    const panel = buildPanel(book);
    // Accordion under the tapped card on phones, below the grid elsewhere.
    if (compact.matches) card.insertAdjacentElement("afterend", panel);
    else slot.appendChild(panel);
    panel.scrollIntoView({ behavior: N.prefersReducedMotion() ? "auto" : "smooth", block: "nearest" });
    syncHash();
  }

  function seriesCard(book) {
    const soon = book.available === 0;
    const card = document.createElement("button");
    card.type = "button";
    card.disabled = soon;
    card.setAttribute("aria-expanded", "false");
    card.style.setProperty("--c", book.color);
    card.className =
      "group flex w-full items-center gap-4 rounded-2xl border border-line bg-white p-4 text-left transition " +
      "enabled:hover:-translate-y-0.5 enabled:hover:shadow-lift enabled:active:scale-[0.98] " +
      "aria-expanded:border-(--c) aria-expanded:ring-2 aria-expanded:ring-(--c) disabled:opacity-55 sm:p-5";
    card.innerHTML = `
      <span class="grid size-12 shrink-0 place-items-center rounded-xl bg-(--c) text-xl font-black text-white sm:size-14 sm:text-2xl">${N.esc(book.badge)}</span>
      <span class="min-w-0 flex-1">
        <span class="block text-base font-bold leading-snug sm:text-lg">${N.esc(book.name)}</span>
        <span class="mt-0.5 block text-xs text-ink/55">${N.esc(book.sub)}</span>
        <span class="mt-1 block text-[11px] text-ink/40">${soon ? "Coming soon" : `${book.available} lessons`}</span>
      </span>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
           class="size-5 shrink-0 text-ink/40 transition-transform group-aria-expanded:rotate-180 ${soon ? "hidden" : ""}" aria-hidden="true">
        <path d="M6 9l6 6 6-6"/>
      </svg>`;
    if (!soon) card.addEventListener("click", () => openBook(book, card));
    return card;
  }

  function renderSeries() {
    closePanel();
    grid.replaceChildren(...N.catalog[tab].map(seriesCard));
    tabButtons.forEach((b) => {
      const on = b.dataset.tab === tab;
      b.dataset.on = String(on);
      b.setAttribute("aria-selected", String(on));
    });
  }

  function applyHash() {
    const [t, id] = location.hash.slice(1).split("/");
    tab = N.catalog[t] ? t : "vocab";
    renderSeries();
    const book = id && N.findBook(tab, id);
    if (book && book.available) {
      const index = N.catalog[tab].indexOf(book);
      openBook(book, grid.children[index]);
    }
  }

  tabButtons.forEach((b) =>
    b.addEventListener("click", () => {
      tab = b.dataset.tab;
      renderSeries();
      syncHash();
    })
  );

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && openId) { closePanel(); syncHash(); }
  });
  compact.addEventListener("change", () => { closePanel(); syncHash(); });
  window.addEventListener("hashchange", applyHash);

  applyHash();
})();
