(async function () {
  "use strict";

  const N = window.Nihongo;
  const $ = (id) => document.getElementById(id);

  const ctx = await N.bootLesson("grammar");
  if (!ctx) return;

  const { book, n, lesson } = ctx;

  const speakIcon = `
    <svg viewBox="0 0 24 24" fill="currentColor" class="size-3.5" aria-hidden="true">
      <path d="M3 10v4h4l5 5V5L7 10H3z"/>
      <path d="M16.5 12a4.5 4.5 0 0 0-2.5-4.03v8.06A4.5 4.5 0 0 0 16.5 12z"/>
    </svg>`;

  function exampleItem(example, index) {
    return `
      <li class="rounded-lg border border-paper/15 bg-paper/5 p-3">
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-start gap-2">
            <span class="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-(--c) text-[11px] font-bold text-white">${index + 1}</span>
            <p class="leading-loose">${N.furigana(example.jp)}</p>
          </div>
          <button type="button" data-speak="${N.esc(example.speech)}" aria-label="Listen" title="Listen"
                  class="grid size-7 shrink-0 place-items-center rounded-full border border-paper/30 transition hover:bg-paper/10 active:scale-95">${speakIcon}</button>
        </div>
        <p class="pl-7 text-xs text-paper/70">${N.esc(example.en)}</p>
      </li>`;
  }

  $("lessonChip").textContent = N.lessonLabel(book, n);
  $("examples").addEventListener("click", (e) => {
    const button = e.target.closest("[data-speak]");
    if (!button) return;
    e.stopPropagation(); // listening should not flip the card back
    N.speak(button.dataset.speak, 0.85);
  });

  N.createDeck({
    items: lesson.patterns,
    render(item, pos) {
      $("pattern").innerHTML = N.furigana(item.pattern);
      $("numBadge").textContent = pos + 1;
      $("explanation").textContent = item.explanation;
      $("examples").innerHTML = item.examples.map(exampleItem).join("");
      $("examples").parentElement.scrollTop = 0;
    },
  });

  $("stage").classList.remove("hidden");
})();
