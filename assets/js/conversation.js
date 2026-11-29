/* 会話項目 flashcards: 212 questions from data/conversation.js. */
(function () {
  "use strict";

  const N = window.Nihongo;
  const $ = (id) => document.getElementById(id);

  const CARDS = window.NIHONGO_CONVERSATION;
  const BY_NO = new Map(CARDS.map((c) => [c.n, c]));
  const SWAP_DELAY_MS = 260; // swap the text once the flipped card is edge-on
  const STORE = "nihongo.conversation";

  // ---- today's date, for the "what day is it" questions ----------------------
  const WEEKDAYS = ["にち", "げつ", "か", "すい", "もく", "きん", "ど"];
  const MONTHS = ["いち", "に", "さん", "し", "ご", "ろく", "しち", "はち", "く", "じゅう", "じゅういち", "じゅうに"];
  const DAYS = [
    "ついたち", "ふつか", "みっか", "よっか", "いつか", "むいか", "なのか", "ようか", "ここのか", "とおか",
    "じゅういちにち", "じゅうににち", "じゅうさんにち", "じゅうよっか", "じゅうごにち", "じゅうろくにち",
    "じゅうしちにち", "じゅうはちにち", "じゅうくにち", "はつか", "にじゅういちにち", "にじゅうににち",
    "にじゅうさんにち", "にじゅうよっか", "にじゅうごにち", "にじゅうろくにち", "にじゅうしちにち",
    "にじゅうはちにち", "にじゅうくにち", "さんじゅうにち", "さんじゅういちにち",
  ];
  const DIGITS = ["", "いち", "に", "さん", "よん", "ご", "ろく", "なな", "はち", "きゅう"];

  function yearReading(y) {
    const r = y % 100;
    const tens = Math.floor(r / 10);
    const ones = r % 10;
    const ten = tens ? (tens > 1 ? DIGITS[tens] : "") + "じゅう" : "";
    const one = ones === 4 ? "よ" : ones === 9 ? "く" : DIGITS[ones];
    return `にせん${ten}${one}ねん`;
  }

  function dateTokens() {
    const d = new Date();
    const y = d.getFullYear();
    return {
      weekday: `{${"日月火水木金土"[d.getDay()]}曜日|${WEEKDAYS[d.getDay()]}ようび}`,
      month: `{${d.getMonth() + 1}月|${MONTHS[d.getMonth()]}がつ}`,
      day: `{${d.getDate()}日|${DAYS[d.getDate() - 1]}}`,
      year: y >= 2000 && y < 2100 ? `{${y}年|${yearReading(y)}}` : `${y}年`,
    };
  }

  // ---- text helpers ----------------------------------------------------------
  const plainLength = (s) => [...s.replace(/\{([^|}]+)\|[^}]+\}/g, "$1")].length;
  const questionSize = (n) => (n <= 12 ? "text-3xl leading-snug sm:text-4xl" : n <= 24 ? "text-2xl leading-snug sm:text-3xl" : "text-xl leading-snug sm:text-2xl");
  const answerSize = (n) => (n <= 12 ? "text-2xl leading-snug sm:text-3xl" : n <= 24 ? "text-xl leading-snug sm:text-2xl" : "text-lg leading-snug sm:text-xl");

  /** Replaces {{weekday}} style tokens with today's date. */
  function fill(s) {
    const tokens = dateTokens();
    return s.replace(/\{\{(\w+)\}\}/g, (m, k) => tokens[k] ?? m);
  }
  /** Text for the speech voice: furigana readings replace their kanji. */
  const spoken = (s) => fill(s).replace(/\{([^|}]+)\|([^}]+)\}/g, "$2");

  // ---- saved progress --------------------------------------------------------
  function load() {
    try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; }
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify({ known: [...known], furi })); } catch { /* storage unavailable */ }
  }

  // ---- state -----------------------------------------------------------------
  const saved = load();
  const known = new Set((saved.known || []).filter((n) => BY_NO.has(n)));
  let furi = saved.furi !== false;
  let hideKnown = false;
  let order = CARDS.map((c) => c.n);
  let pos = 0;
  let flipped = false;
  let current = null;
  let swapTimer = 0;

  const visible = () => (hideKnown ? order.filter((n) => !known.has(n)) : order);

  // ---- rendering -------------------------------------------------------------
  function show() {
    const list = visible();
    const empty = list.length === 0;
    $("empty").classList.toggle("hidden", !empty);
    $("scene").classList.toggle("hidden", empty);
    $("prev").disabled = $("next").disabled = $("known").disabled = empty;

    if (empty) {
      current = null;
      $("counter").textContent = `0 / 0 · ${known.size} known`;
      $("progress").style.width = "0%";
      return;
    }

    pos = Math.min(Math.max(pos, 0), list.length - 1);
    const card = BY_NO.get(list[pos]);
    current = card;

    const question = fill(card.q);

    $("no").textContent = `#${card.n}`;
    $("question").className = `text-center font-bold break-words ${questionSize(plainLength(question))}`;
    $("question").innerHTML = N.furigana(question);

    $("answers").innerHTML = card.a
      .map((line) => {
        const text = fill(line);
        return `<p class="font-medium break-words ${answerSize(plainLength(text))}">${N.furigana(text)}</p>`;
      })
      .join("");
    $("tag").classList.toggle("hidden", !card.sample);
    $("note").textContent = card.note || "";
    $("note").classList.toggle("hidden", !card.note);

    const isKnown = known.has(card.n);
    $("known").dataset.on = String(isKnown);
    $("known").textContent = isKnown ? "✗ Unmark" : "✓ Known";

    const pct = ((pos + 1) / list.length) * 100;
    $("counter").textContent = `${pos + 1} / ${list.length} · ${known.size} known`;
    $("progress").style.width = `${pct}%`;
    $("progress").parentElement.setAttribute("aria-valuenow", Math.round(pct));
  }

  function setFlipped(value) {
    flipped = value;
    $("card").dataset.flipped = String(value);
    $("front").setAttribute("aria-hidden", String(value));
    $("back").setAttribute("aria-hidden", String(!value));
  }

  /** Re-renders now, or once a flipped card has turned away so the next answer is not spoiled. */
  function update(wait) {
    N.stopSpeaking();
    clearTimeout(swapTimer);
    if (wait && !N.prefersReducedMotion()) swapTimer = setTimeout(show, SWAP_DELAY_MS);
    else show();
  }

  function restart(index) {
    const wasFlipped = flipped;
    pos = index;
    setFlipped(false);
    update(wasFlipped);
  }

  function go(delta) {
    const length = visible().length;
    if (!length) return;
    const wasFlipped = flipped;
    setFlipped(false);
    pos = (pos + delta + length) % length;
    update(wasFlipped);
  }

  function flip() {
    if (current) setFlipped(!flipped);
  }

  function setHide(value) {
    hideKnown = value;
    $("hide").dataset.on = String(value);
    $("hide").setAttribute("aria-pressed", String(value));
  }

  function setFuri(value) {
    furi = value;
    $("stage").dataset.furi = value ? "on" : "off";
    $("furi").dataset.on = String(value);
    $("furi").setAttribute("aria-pressed", String(value));
  }

  function toggleKnown() {
    if (!current) return;
    if (known.has(current.n)) {
      known.delete(current.n);
      save();
      show();
      return;
    }
    known.add(current.n);
    save();
    if (!hideKnown) return go(1);
    // The card just left the list, so the same position now holds the next card.
    const wasFlipped = flipped;
    setFlipped(false);
    update(wasFlipped);
  }

  function jump(n) {
    if (!BY_NO.has(n)) return;
    if (hideKnown && known.has(n)) setHide(false);
    restart(visible().indexOf(n));
  }

  // ---- controls --------------------------------------------------------------
  $("scene").addEventListener("click", flip);
  $("speak").addEventListener("click", (e) => {
    e.stopPropagation();
    if (current) N.speak(current.a.map(spoken).join(" "), 0.9, "en-US");
  });
  $("prev").addEventListener("click", () => go(-1));
  $("next").addEventListener("click", () => go(1));
  $("known").addEventListener("click", toggleKnown);

  $("shuffle").addEventListener("click", () => {
    order = N.shuffle(order);
    restart(0);
  });
  $("order").addEventListener("click", () => {
    const keep = current ? current.n : null;
    order = CARDS.map((c) => c.n);
    restart(Math.max(0, visible().indexOf(keep)));
  });
  $("hide").addEventListener("click", () => {
    const keep = current ? current.n : null;
    setHide(!hideKnown);
    restart(Math.max(0, visible().indexOf(keep)));
  });
  $("showAll").addEventListener("click", () => {
    setHide(false);
    restart(0);
  });
  $("furi").addEventListener("click", () => {
    setFuri(!furi);
    save();
  });

  $("go").addEventListener("change", (e) => {
    jump(Number(e.target.value));
    e.target.value = "";
    e.target.blur();
  });

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    if (e.target.closest("input, textarea, select, a")) return;
    if (e.code === "ArrowRight") go(1);
    else if (e.code === "ArrowLeft") go(-1);
    else if ((e.code === "Space" || e.code === "Enter") && !e.target.closest("button")) {
      e.preventDefault();
      flip();
    }
  });

  // Horizontal swipe on touch screens.
  let startX = 0;
  let startY = 0;
  $("scene").addEventListener("touchstart", (e) => {
    startX = e.changedTouches[0].clientX;
    startY = e.changedTouches[0].clientY;
  }, { passive: true });
  $("scene").addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - startX;
    const dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  }, { passive: true });

  setFuri(furi);
  show();
})();
