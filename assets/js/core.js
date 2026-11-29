/* Shared helpers: catalog lookups, lesson loading, text utilities, speech. */
(function () {
  "use strict";

  const root = document.documentElement.dataset.root || "";
  const catalog = window.NIHONGO_CATALOG;

  const KINDS = {
    vocab: { page: "vocab.html", tag: "ことば", title: "ことばカード" },
    grammar: { page: "grammar.html", tag: "文型", title: "文型レビュー" },
  };

  const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);

  /** Escapes text, then turns {kanji|reading} markup into <ruby>. */
  const furigana = (text) =>
    esc(text).replace(/\{([^|{}]+)\|([^{}]+)\}/g, "<ruby>$1<rt>$2</rt></ruby>");

  const shuffle = (list) => {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const prefersReducedMotion = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /*
   * The default Japanese voice is often a flat, robotic one. Prefer the natural
   * voices a browser may offer for free (Edge "Natural", Chrome "Google 日本語",
   * Apple Premium/Enhanced), and fall back to whatever Japanese voice exists.
   */
  let jaVoice = null;
  const voiceScore = (v) =>
    (/natural/i.test(v.name) ? 5 : 0) +
    (/online/i.test(v.name) ? 4 : 0) +
    (/google/i.test(v.name) ? 3 : 0) +
    (/premium|enhanced/i.test(v.name) ? 3 : 0) +
    (v.localService ? 0 : 1);

  function pickVoice() {
    if (!("speechSynthesis" in window)) return;
    const ja = window.speechSynthesis
      .getVoices()
      .filter((v) => v.lang.replace("_", "-").toLowerCase().startsWith("ja"));
    jaVoice = ja.sort((a, b) => voiceScore(b) - voiceScore(a))[0] || null;
  }
  if ("speechSynthesis" in window) {
    pickVoice();
    // Browsers load their voice list asynchronously.
    window.speechSynthesis.addEventListener?.("voiceschanged", pickVoice);
  }

  function speak(text, rate = 0.9) {
    if (!("speechSynthesis" in window)) return;
    // Voice lists can appear after the page loads; refresh on each user request.
    pickVoice();
    if (!jaVoice) {
      window.alert("No Japanese speech voice is installed. Add a Japanese voice in your browser or system settings, then reload this page.");
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "ja-JP";
    utter.voice = jaVoice;
    utter.rate = rate;
    window.speechSynthesis.speak(utter);
  }

  function stopSpeaking() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }

  const findBook = (kind, id) => (catalog[kind] || []).find((b) => b.id === id);
  const lessonLabel = (book, n) => book.label.replace("{n}", n);
  const lessonUrl = (kind, bookId, n) =>
    `${root}pages/${KINDS[kind].page}?book=${encodeURIComponent(bookId)}&lesson=${n}`;

  /** Loads data/<kind>/<book>/lesson-NN.js (a classic script so it works from file://). */
  function loadLesson(kind, bookId, n) {
    return new Promise((resolve, reject) => {
      delete window.__LESSON__;
      const script = document.createElement("script");
      script.src = `${root}data/${kind}/${bookId}/lesson-${String(n).padStart(2, "0")}.js`;
      script.onload = () => {
        const lesson = window.__LESSON__;
        delete window.__LESSON__;
        script.remove();
        lesson ? resolve(lesson) : reject(new Error("Lesson file is empty."));
      };
      script.onerror = () => reject(new Error("Lesson file could not be loaded."));
      document.head.appendChild(script);
    });
  }

  function showError(message) {
    document.getElementById("stage")?.classList.add("hidden");
    const box = document.getElementById("lessonError");
    if (!box) return;
    box.querySelector("[data-message]").textContent = message;
    box.classList.remove("hidden");
  }

  function navLink(href, label, align) {
    const base =
      "flex-1 rounded-xl border border-line bg-white px-4 py-3 text-sm transition " +
      "hover:border-(--c) hover:bg-paper-deep active:scale-[0.98] " + align;
    return href
      ? `<a href="${href}" class="${base}">${label}</a>`
      : `<span class="${base} pointer-events-none opacity-35">${label}</span>`;
  }

  /**
   * Reads ?book=&lesson=, validates it, fills the shared lesson chrome
   * (breadcrumbs, heading, prev/next lesson links) and loads the data file.
   * Resolves to { kind, book, n, lesson } or null when the page showed an error.
   */
  async function bootLesson(kind) {
    const q = new URLSearchParams(location.search);
    const book = findBook(kind, q.get("book"));
    const n = parseInt(q.get("lesson"), 10);

    if (!book || !(n >= 1 && n <= book.available)) {
      showError("That lesson does not exist.");
      return null;
    }

    const label = lessonLabel(book, n);
    const info = KINDS[kind];
    document.title = `${label} ${info.title} · ${book.name}`;
    document.getElementById("main").style.setProperty("--c", book.color);
    document.getElementById("kicker").textContent = `${book.name} · ${info.tag}`;
    document.getElementById("title").textContent = `${label} ${info.title}`;

    document.getElementById("crumbs").innerHTML = `
      <a href="${root}index.html#${kind}" class="hover:text-(--c)">Home</a>
      <span aria-hidden="true">›</span>
      <a href="${root}index.html#${kind}/${book.id}" class="hover:text-(--c)">${esc(book.name)}</a>
      <span aria-hidden="true">›</span>
      <span class="text-ink/80" aria-current="page">${esc(label)}</span>`;

    document.getElementById("lessonNav").innerHTML =
      navLink(
        n > 1 ? lessonUrl(kind, book.id, n - 1) : "",
        `← ${n > 1 ? esc(lessonLabel(book, n - 1)) : "First lesson"}`,
        "text-left"
      ) +
      navLink(
        n < book.available ? lessonUrl(kind, book.id, n + 1) : "",
        `${n < book.available ? esc(lessonLabel(book, n + 1)) : "Last lesson"} →`,
        "text-right"
      );

    try {
      const lesson = await loadLesson(kind, book.id, n);
      return { kind, book, n, lesson };
    } catch (err) {
      showError(err.message);
      return null;
    }
  }

  window.Nihongo = {
    root, catalog, KINDS,
    esc, furigana, shuffle, prefersReducedMotion,
    speak, stopSpeaking,
    findBook, lessonLabel, lessonUrl, loadLesson, bootLesson,
  };
})();
