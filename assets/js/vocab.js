(async function () {
  "use strict";

  const N = window.Nihongo;
  const $ = (id) => document.getElementById(id);

  const ctx = await N.bootLesson("vocab");
  if (!ctx) return;

  const { book, n, lesson } = ctx;
  let current = null;

  // Long entries (phrases, sentences) get smaller type so they still fit the card.
  function wordSize(word) {
    const length = [...word].length;
    if (length <= 4) return "text-6xl leading-none sm:text-7xl";
    if (length <= 8) return "text-4xl leading-tight sm:text-5xl";
    return "text-3xl leading-snug sm:text-4xl";
  }

  $("seal").textContent = N.lessonLabel(book, n);
  $("speak").addEventListener("click", (e) => {
    e.stopPropagation();
    if (current) N.speak(current.reading);
  });

  N.createDeck({
    items: lesson.words,
    render(entry) {
      current = entry;
      $("word").textContent = entry.word;
      $("word").className = `text-center font-bold break-words ${wordSize(entry.word)}`;
      $("reading").textContent = entry.reading;
      $("meaning").textContent = entry.meaning;
      $("wordSmall").textContent = entry.word;
    },
  });

  $("stage").classList.remove("hidden");
})();
