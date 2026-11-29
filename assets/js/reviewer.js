(function () {
  "use strict";

  const { esc, shuffle } = window.Nihongo;
  const { terms: D, verbs: V, adjectives: A } = window.REVIEWER_DATA;

  // ---- configuration -------------------------------------------------------
  const SEC = {
    "1 Counters": { t: "もんだい1　COUNTERS", k: "list" },
    "2 Position": { t: "もんだい2　PREPOSITION", k: "list" },
    "3 Time": { t: "もんだい3　TIME", k: "list" },
    "4 Months·Dates": { t: "もんだい4　MONTHS・CALENDARS", k: "list" },
    "5 Body": { t: "もんだい5　PARTS OF THE BODY", k: "list" },
    "6 Verbs": { t: "もんだい1　VERB CONJUGATION", k: "verb" },
    "7 Adjective": { t: "もんだい2　ADJECTIVE CONJUGATION", k: "adj" },
    "8 Noun": { t: "もんだい2　NOUN CONJUGATION", k: "adj" },
  };
  const POOL = {
    "1 Position": ["Position"],
    "2 Time": ["Time"],
    "3 Months·Dates": ["Months", "Dates"],
    "4 Body": ["Body"],
    "5 Counter Suffixes": ["Counter Suffix"],
    "Everything": ["Counters", "Position", "Time", "Months", "Dates", "Body", "Counter Suffix"],
  };

  // Reusable class strings (kept as literals so Tailwind can see them).
  const BTN = "flex-1 rounded-2xl px-2 py-3.5 text-base font-bold transition active:scale-95 disabled:pointer-events-none disabled:opacity-35";
  const BTN_PRIMARY = `${BTN} bg-ink text-paper`;
  const BTN_NO = `${BTN} bg-red-100 text-red-800`;
  const BTN_YES = `${BTN} bg-emerald-100 text-emerald-800`;
  const BTN_GHOST = `${BTN} bg-paper-deep text-ink`;
  const ROUND = "grid size-11 shrink-0 place-items-center rounded-full border border-line bg-white text-2xl leading-none transition hover:border-gold active:scale-95";
  const CHIP = "rounded-full border border-line bg-white px-3 py-2 text-sm transition hover:border-gold active:scale-95";
  const FACE = "face gap-2.5 p-5 text-center";
  const PILL = "rounded-full px-3 py-0.5 text-[11px] uppercase tracking-widest";

  // ---- helpers -------------------------------------------------------------
  const $ = (id) => document.getElementById(id);
  const norm = (s) => s.replace(/[\s　・]/g, "").replace(/[ァ-ン]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96));
  const CTR = ["Counters", "Counter Suffix"];
  // Counter questions are the same when the answer is the same ("1st" vs "1 番"), so key them by answer.
  const uniq = (items) => {
    const seen = new Set();
    return items.filter((d) => {
      const k = CTR.includes(d.c) ? `ctr|${norm(d.a)}` : `${d.c}|${d.p}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  };
  const pick = (cats, n) => uniq(shuffle(D.filter((d) => [].concat(cats).includes(d.c)))).slice(0, n);
  const answersOf = (a) => a.split("/").join(" / ");
  const matches = (answer, value) => answer.split("/").some((x) => norm(x) === norm(value));

  // ---- state ---------------------------------------------------------------
  let mode = "table";
  let cur = "1 Counters";
  let cells = [];
  const scores = {};

  let fmode = "flip";
  let fcat = "1 Position";
  let fdeck = [];
  let fi = 0;
  let fok = 0;
  let ftry = 0;
  let fdone = false;
  const fmiss = new Set();

  // ---- table test ----------------------------------------------------------
  function cell(answer) {
    const wrap = document.createElement("div");
    wrap.className = "min-w-0 flex-1";
    wrap.innerHTML = `
      <input lang="ja" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Answer" class="answer">
      <div data-fix class="mt-0.5 hidden text-xs text-seal data-[show=true]:text-navy"></div>`;
    const c = { input: wrap.firstElementChild, fix: wrap.lastElementChild, answer };
    cells.push(c);
    c.input.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || e.isComposing) return;
      const next = cells[cells.indexOf(c) + 1];
      next ? next.input.focus() : check();
    });
    return wrap;
  }

  function listRows(items) {
    const list = document.createElement("div");
    list.className = "grid gap-x-8 md:grid-cols-2";
    items.forEach((d, k) => {
      const row = document.createElement("div");
      row.className = "flex items-end gap-2 border-b border-line/70 py-1.5";
      row.innerHTML = `
        <span class="w-5 pb-1 text-xs text-ink/35">${k + 1}</span>
        <span class="w-32 shrink-0 pb-1 text-sm font-semibold">${esc(d.p)}</span>`;
      row.appendChild(cell(d.a));
      list.appendChild(row);
    });
    return list;
  }

  function table(heads, rows) {
    const wrap = document.createElement("div");
    wrap.className = "overflow-x-auto";
    const t = document.createElement("table");
    t.className = "w-full min-w-[640px] border-collapse";
    t.innerHTML =
      "<thead><tr>" +
      heads.map((h) => `<th class="border border-line bg-paper-deep px-2 py-2 text-sm font-semibold">${esc(h)}</th>`).join("") +
      "</tr></thead>";
    const tb = document.createElement("tbody");
    rows.forEach((r) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td class="border border-line bg-paper px-2 py-2 text-sm font-semibold">${esc(r[0])}</td>`;
      r.slice(1).forEach((a) => {
        const td = document.createElement("td");
        td.className = "border border-line p-1.5 align-top";
        td.appendChild(cell(a));
        tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    wrap.appendChild(t);
    return wrap;
  }

  const REMARK_ADJ = `<b>Remarks（い-adjectives）</b><ul class="mt-1.5 list-disc space-y-1 pl-5">
    <li>ない: drop <b>い</b> → <b>くないです</b> (あつい → あつくないです)</li>
    <li>past: drop <b>い</b> → <b>かったです</b></li>
    <li>past negative: drop <b>い</b> → <b>くなかったです</b></li>
    <li><b>いいです</b> is irregular: it uses <b>よ</b> → よくないです, よかったです, よくなかったです</li></ul>`;
  const REMARK_NOUN = `<b>Remarks（nouns / な-adjectives）</b><ul class="mt-1.5 list-disc space-y-1 pl-5">
    <li>negative: <b>じゃないです</b> / <b>ではありません</b> / <b>じゃありません</b></li>
    <li>past: <b>でした</b></li>
    <li>past negative: <b>じゃなかったです</b> / <b>ではありませんでした</b> / <b>じゃありませんでした</b></li>
    <li>たいせつ and きらい are な-adjectives, but they conjugate the same way as nouns like はれ.</li></ul>`;

  function renderTable() {
    const s = SEC[cur];
    cells = [];
    $("title").textContent = s.t;
    $("score").textContent = "–";
    $("check").textContent = "Check";
    const body = $("body");
    body.replaceChildren();

    if (s.k === "list") {
      const items =
        cur === "4 Months·Dates" ? [...pick("Months", 12), ...pick("Dates", 18)]
        : cur === "1 Counters" ? pick(CTR, 20)
        : cur === "2 Position" ? pick("Position", 20)
        : cur === "3 Time" ? pick("Time", 20)
        : pick("Body", 30);
      body.appendChild(listRows(items));
    } else if (s.k === "verb") {
      body.appendChild(table(
        ["ます FORM", "て FORM", "たい FORM", "ない FORM", "じしょ FORM", "た FORM"],
        shuffle(V).slice(0, 6)
      ));
    } else {
      const isAdj = cur === "7 Adjective";
      body.appendChild(table(
        ["です", "ない (negative)", "た (past)", "なかった (past negative)"],
        shuffle(isAdj ? A.slice(0, 3) : A.slice(3))
      ));
      const remarks = document.createElement("div");
      remarks.className = "mt-4 rounded-xl border border-gold/40 bg-amber-50 px-4 py-3 text-sm leading-relaxed";
      remarks.innerHTML = isAdj ? REMARK_ADJ : REMARK_NOUN;
      body.appendChild(remarks);
    }
    renderTabs();
    cells[0]?.input.focus();
  }

  function check() {
    let ok = 0;
    cells.forEach((c) => {
      const good = matches(c.answer, c.input.value);
      if (good) ok++;
      c.input.dataset.state = good ? "ok" : "bad";
      c.fix.dataset.show = "false";
      c.fix.classList.toggle("hidden", good);
      c.fix.textContent = good ? "" : `→ ${answersOf(c.answer)}`;
    });
    scores[cur] = `${ok}/${cells.length}`;
    $("score").textContent = scores[cur];
    renderTabs();
  }

  function showAnswers() {
    cells.forEach((c) => {
      c.fix.classList.remove("hidden");
      c.fix.dataset.show = "true";
      c.fix.textContent = `→ ${answersOf(c.answer)}`;
    });
  }

  // ---- flashcards ----------------------------------------------------------
  function newDeck(list) {
    fdeck = list || pick(POOL[fcat], Infinity);
    fi = 0; fok = 0; ftry = 0;
    renderTabs();
    showCard();
  }

  const showCard = () => (fmode === "flip" ? flipCard() : typeCard());
  const nextCard = () => {
    if (fi < fdeck.length - 1) fi++;
    else { alert("End of deck!"); fi = 0; }
    showCard();
  };
  const prevCard = () => { if (fi > 0) fi--; showCard(); };

  function flashHead() {
    $("title").textContent = `FLASHCARDS　${fcat}`;
    $("score").textContent = `${fok}/${ftry}`;
  }

  const fxHead = () => `
    <div class="mb-3 flex justify-between px-0.5 text-sm text-ink/55">
      <span class="tabular-nums">Card ${fi + 1} of ${fdeck.length}</span>
      <span><b class="text-emerald-600">✓ ${fok}</b> <b class="text-seal">✗ ${ftry - fok}</b></span>
    </div>`;

  const fxTools = () => `
    <div class="flex items-center gap-2">
      <button id="fprev" type="button" class="${ROUND}" aria-label="Previous">‹</button>
      <div class="flex flex-1 flex-wrap justify-center gap-1.5">
        <button id="fshuf" type="button" class="${CHIP}">Shuffle</button>
        <button id="fmode" type="button" class="${CHIP}">${fmode === "flip" ? "Typing" : "Flip cards"}</button>
        <button id="fmiss" type="button" class="${CHIP}">Missed (${fmiss.size})</button>
      </div>
      <button id="fnext" type="button" class="${ROUND}" aria-label="Next">›</button>
    </div>`;

  function wireTools() {
    $("fprev").onclick = prevCard;
    $("fnext").onclick = nextCard;
    $("fshuf").onclick = () => { fdeck = shuffle(fdeck); fi = 0; showCard(); };
    $("fmiss").onclick = () => (fmiss.size ? newDeck([...fmiss]) : alert("No missed cards yet!"));
    $("fmode").onclick = () => { fmode = fmode === "flip" ? "type" : "flip"; showCard(); };
  }

  function record(card, good) {
    if (fdone) return;
    fdone = true;
    ftry++;
    if (good) { fok++; fmiss.delete(card); } else fmiss.add(card);
  }

  function typeCard() {
    const d = fdeck[fi];
    fdone = false;
    flashHead();
    $("body").innerHTML = `<div class="mx-auto max-w-md">${fxHead()}
      <div class="relative h-56">
        <div class="${FACE} bg-navy text-paper shadow-card">
          <span class="${PILL} bg-white/20">${esc(d.c)}</span>
          <div class="text-3xl font-extrabold leading-tight break-words">${esc(d.p)}</div>
        </div>
      </div>
      <input id="fin" lang="ja" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ひらがなで入力" class="answer mt-4 text-center text-xl">
      <div id="fres" class="mt-2 min-h-10 text-center text-xl"></div>
      <div class="mb-3 mt-2 flex gap-2.5">
        <button id="frev" type="button" class="${BTN_GHOST}">Show answer</button>
        <button id="fchk" type="button" class="${BTN_PRIMARY}">Check</button>
      </div>${fxTools()}</div>`;

    const ans = esc(answersOf(d.a));
    const settle = (good) => {
      record(d, good);
      flashHead();
      $("fmiss").textContent = `Missed (${fmiss.size})`;
    };
    const run = () => {
      if (fdone) return nextCard();
      const good = matches(d.a, $("fin").value);
      settle(good);
      $("fin").dataset.state = good ? "ok" : "bad";
      $("fres").innerHTML = good
        ? `<span class="text-emerald-600">✓ ${ans}</span>`
        : `<span class="text-seal">✗</span> ${ans}`;
    };
    $("fchk").onclick = run;
    $("fin").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) run(); });
    $("frev").onclick = () => { settle(false); $("fres").innerHTML = `<span class="text-navy">${ans}</span>`; };
    wireTools();
    $("fin").focus();
  }

  function flipCard() {
    const d = fdeck[fi];
    fdone = false;
    flashHead();
    $("body").innerHTML = `<div class="mx-auto max-w-md">${fxHead()}
      <div id="fcard" data-open="false" class="group cursor-pointer select-none perspective-[1200px]">
        <div class="relative h-56 transform-3d transition-transform duration-500 ease-flip motion-reduce:transition-none group-data-[open=true]:rotate-y-180">
          <div class="${FACE} bg-navy text-paper shadow-card">
            <span class="${PILL} bg-white/20">${esc(d.c)}</span>
            <div class="text-3xl font-extrabold leading-tight break-words">${esc(d.p)}</div>
            <div class="absolute bottom-3.5 text-xs opacity-70">Tap to flip</div>
          </div>
          <div class="${FACE} rotate-y-180 border-2 border-navy bg-white text-navy">
            <span class="${PILL} bg-navy/10 text-navy">${esc(d.p)}</span>
            <div class="text-3xl font-extrabold break-words">${esc(answersOf(d.a))}</div>
          </div>
        </div>
      </div>
      <div class="mb-3 mt-4 flex gap-2.5">
        <button id="fno" type="button" class="${BTN_NO}" disabled>✗ Again</button>
        <button id="fturn" type="button" class="${BTN_PRIMARY}">⟳ Flip</button>
        <button id="fyes" type="button" class="${BTN_YES}" disabled>✓ Got it</button>
      </div>${fxTools()}</div>`;

    const turn = () => {
      const open = $("fcard").dataset.open !== "true";
      $("fcard").dataset.open = String(open);
      $("fno").disabled = $("fyes").disabled = !open;
    };
    const judge = (good) => { record(d, good); nextCard(); };
    $("fcard").onclick = turn;
    $("fturn").onclick = turn;
    $("fno").onclick = () => judge(false);
    $("fyes").onclick = () => judge(true);
    wireTools();
  }

  document.addEventListener("keydown", (e) => {
    if (mode !== "flash" || fmode !== "flip" || !$("fcard")) return;
    if (e.key === " " || e.key === "Enter") { e.preventDefault(); $("fturn").click(); }
    else if (e.key === "ArrowRight") nextCard();
    else if (e.key === "ArrowLeft") prevCard();
  });

  // ---- shell ---------------------------------------------------------------
  function renderTabs() {
    const flash = mode === "flash";
    const keys = Object.keys(flash ? POOL : SEC);
    const active = flash ? fcat : cur;
    $("tabs").replaceChildren(...keys.map((k) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pill group";
      b.dataset.on = String(k === active);
      b.innerHTML = esc(k) + (!flash && scores[k] ? ` <b class="text-seal group-data-[on=true]:text-amber-300">${scores[k]}</b>` : "");
      b.onclick = () => {
        if (flash) { fcat = k; newDeck(); }
        else { cur = k; render(); }
      };
      return b;
    }));
  }

  function render() {
    $("bar").classList.toggle("hidden", mode === "flash");
    if (mode === "flash") newDeck();
    else renderTable();
  }

  function setMode(m) {
    mode = m;
    $("modeTable").dataset.on = String(m === "table");
    $("modeFlash").dataset.on = String(m === "flash");
    render();
  }

  $("check").onclick = check;
  $("show").onclick = showAnswers;
  $("again").onclick = render;
  $("modeTable").onclick = () => setMode("table");
  $("modeFlash").onclick = () => setMode("flash");

  render();
})();
