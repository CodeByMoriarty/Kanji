/*
 * Flip-card deck shared by the vocabulary and grammar pages.
 * Expects these elements: #scene, #card, #prev, #next, #shuffle, #counter, #progress.
 */
(function () {
  "use strict";

  const { shuffle, stopSpeaking, prefersReducedMotion } = window.Nihongo;
  const SWAP_DELAY_MS = 260; // swap content once the flipped card is edge-on

  function createDeck({ items, render }) {
    const $ = (id) => document.getElementById(id);
    const card = $("card");
    const scene = $("scene");
    const counter = $("counter");
    const progress = $("progress");

    let order = items.map((_, i) => i);
    let pos = 0;
    let flipped = false;
    let swapTimer = 0;

    function update() {
      render(items[order[pos]], pos);
      const pct = ((pos + 1) / items.length) * 100;
      counter.textContent = `${pos + 1} / ${items.length}`;
      progress.style.width = `${pct}%`;
      progress.parentElement.setAttribute("aria-valuenow", Math.round(pct));
    }

    function setFlipped(value) {
      flipped = value;
      card.dataset.flipped = String(value);
    }

    function flip() {
      setFlipped(!flipped);
    }

    function go(delta) {
      stopSpeaking();
      clearTimeout(swapTimer);
      const wasFlipped = flipped;
      setFlipped(false);
      pos = (pos + delta + order.length) % order.length;
      // Wait for the card to turn away before changing the answer side.
      if (wasFlipped && !prefersReducedMotion()) swapTimer = setTimeout(update, SWAP_DELAY_MS);
      else update();
    }

    function reshuffle() {
      stopSpeaking();
      clearTimeout(swapTimer);
      order = shuffle(order);
      pos = 0;
      setFlipped(false);
      update();
    }

    scene.addEventListener("click", flip);
    $("prev").addEventListener("click", () => go(-1));
    $("next").addEventListener("click", () => go(1));
    $("shuffle").addEventListener("click", reshuffle);

    document.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target.closest("input, textarea, select, a")) return;
      if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); flip(); }
      else if (e.code === "ArrowRight") go(1);
      else if (e.code === "ArrowLeft") go(-1);
    });

    // Horizontal swipe on touch screens.
    let startX = 0;
    let startY = 0;
    scene.addEventListener("touchstart", (e) => {
      startX = e.changedTouches[0].clientX;
      startY = e.changedTouches[0].clientY;
    }, { passive: true });
    scene.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
    }, { passive: true });

    update();
    return { flip, go, reshuffle };
  }

  window.Nihongo.createDeck = createDeck;
})();
