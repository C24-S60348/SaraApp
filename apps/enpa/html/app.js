/* =========================================================================
   ENPA (editable HTML rebuild) — app logic
   All wording, numbers, pairs and questions are in content.js.
   ========================================================================= */
(() => {
  const C = window.ENPA_CONTENT;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let history = [];
  let current = "title";
  let soundOn = true;
  let typeTimer = null;
  let typing = false;

  /* --- Optional original ENPA sound effects (from the Construct export) --- */
  const sounds = {
    click: "../export/media/click.webm",
    correct: "../export/media/correct.webm",
    wrong: "../export/media/wrong.webm",
    pickup: "../export/media/drag_pickup.webm",
    snap: "../export/media/drop_snap.webm"
  };
  function play(name) {
    if (!soundOn || !sounds[name]) return;
    try { new Audio(sounds[name]).play().catch(() => {}); } catch (_) {}
  }

  /* --- Table rendering helper --- */
  function tableHTML(spec) {
    const rows = (list) => list.map(([a, b]) => {
      const total = /^total/i.test(a);
      const sec = b === "" && !total;
      return `<tr class="${total ? "total" : sec ? "sec" : ""}"><td>${esc(a)}</td><td>${esc(b)}</td></tr>`;
    }).join("");
    return `<div class="enpa-tbl-wrap">
      <h4>${esc(spec.leftTitle)}</h4>
      <table class="enpa-table"><tbody>${rows(spec.left)}</tbody></table>
    </div>
    <div class="enpa-tbl-wrap">
      <h4>${esc(spec.rightTitle)}</h4>
      <table class="enpa-table"><tbody>${rows(spec.right)}</tbody></table>
    </div>`;
  }

  /* --- Static content rendering (runs once on load) --- */
  function buildStatic() {
    $("#title-kicker").textContent = C.title.tagline;
    $("#title-short").textContent = C.title.short;
    $("#title-full").textContent = C.title.full;
    $("#title-authors").innerHTML = C.title.authors.map(esc).join("<br>");

    $("#intro-kicker").textContent = C.intro.kicker;
    $("#intro-heading").textContent = C.intro.heading;

    $("#menu-heading").textContent = C.menu.heading;
    $("#menu-subtitle").textContent = C.menu.subtitle;
    $("#menu-grid").innerHTML = C.menu.options.map(o => `
      <button class="enpa-option" type="button" data-go="${o.key}">
        <span class="letter">${esc(o.letter)}</span>
        <span class="icon">${esc(o.icon)}</span>
        <span class="name">${esc(o.name)}</span>
        <span class="enpa-muted">${esc(o.caption)}</span>
      </button>`).join("");

    $("#ebook-heading").textContent = C.ebook.heading;
    $("#ebook-sub").textContent = C.ebook.subheading;
    $("#ebook-topics").innerHTML = C.ebook.topics.map(t => `
      <div class="enpa-topic"><h3>${t.n}. ${esc(t.title)}</h3><p>${esc(t.text)}</p></div>`).join("");
    $("#ebook-case").textContent = C.ebook.caseTitle;
    $("#ebook-worked").innerHTML = C.ebook.worked.map(w => `
      <div class="enpa-answer"><h4>${esc(w.title)}</h4>
        <div class="enpa-tables">${tableHTML(w)}</div>
      </div>`).join("");

    $("#question-heading").textContent = C.question.heading;
    $("#question-intro").textContent = C.question.intro;
    $("#question-rp").innerHTML = `<div class="enpa-tables">${tableHTML(C.question.receiptPayment)}</div>`;
    $("#question-add h3").textContent = C.question.additionalHeading;
    $("#question-add table").innerHTML = `<thead><tr><th>Item</th><th>1 Sep 2023</th><th>31 Aug 2024</th></tr></thead><tbody>` +
      C.question.additional.map(r => `<tr>${r.map(esc).map(x => `<td>${x}</td>`).join("")}</tr>`).join("") + `</tbody>`;
    $("#question-note").textContent = C.question.note;
    $("#question-required").innerHTML = C.question.required.map(r => `<li>${esc(r)}</li>`).join("");

    $("#game-heading").textContent = C.game.heading;
    $("#game-sub").textContent = C.game.subheading;
    $("#game-instruction").textContent = C.game.instruction;

    $("#quiz-heading").textContent = C.quiz.heading;
    $("#quiz-sub").textContent = C.quiz.subheading;

    $("#exercise-heading").textContent = C.exercise.heading;
    $("#exercise-sub").textContent = C.exercise.subheading;
    $("#exercise-answers").innerHTML = C.exercise.answers.map(a => {
      const t = C.ebook.worked.find(w => w.title.slice(0, 4) === a.title.slice(0, 4));
      return `<div class="enpa-answer"><h4>${esc(a.title)}</h4>
        ${t ? `<div class="enpa-tables">${tableHTML(t)}</div>` : ""}</div>`;
    }).join("");

    $("#end-heading").textContent = C.end.heading;
    $("#end-sub").textContent = C.end.subheading;
  }

  /* --- Screen router --- */
  const labels = {
    title: "Intro", intro: "Introduction", menu: "Menu", ebook: "eBook",
    question: "Question", game: "Game", quiz: "Quiz", exercise: "Exercise", end: "Thank You"
  };
  function show(name, push = true) {
    if (!C[name] && name !== "title") return;
    stopTypewriter();
    if (push && name !== current) history.push(current);
    current = name;
    $$(".enpa-screen").forEach(el => el.classList.toggle("active", el.id === "screen-" + name));
    $("#crumb").innerHTML = `<span>SaraApp</span> › <span>ENPA</span> › <b>${esc(labels[name] || name)}</b>`;
    $("#btn-back").hidden = history.length === 0;
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (name === "intro") startTypewriter();
    if (name === "game") resetGame();
    if (name === "quiz") resetQuiz();
  }

  /* --- Typewriter for the Introduction screen --- */
  function stopTypewriter() {
    if (typeTimer) clearTimeout(typeTimer);
    typeTimer = null; typing = false;
    $("#intro-body").classList.remove("enpa-cursor");
  }
  function startTypewriter() {
    stopTypewriter();
    const box = $("#intro-body");
    box.innerHTML = "";
    box.classList.add("enpa-cursor");
    $("#btn-intro-next").hidden = true;
    typing = true;
    let p = 0, i = 0;
    const paras = C.intro.paragraphs;
    let cur = document.createElement("p");
    box.appendChild(cur);
    function run() {
      if (!typing) return;
      if (p >= paras.length) { stopTypewriter(); $("#btn-intro-next").hidden = false; return; }
      const text = paras[p];
      if (i < text.length) {
        cur.textContent += text[i];
        i++;
        typeTimer = setTimeout(run, 3);
      } else {
        p++; i = 0;
        if (p < paras.length) {
          cur = document.createElement("p");
          box.appendChild(cur);
          typeTimer = setTimeout(run, 240);
        } else { stopTypewriter(); $("#btn-intro-next").hidden = false; }
      }
    }
    run();
  }
  function skipTypewriter() {
    stopTypewriter();
    $("#intro-body").innerHTML = C.intro.paragraphs.map(p => `<p>${esc(p)}</p>`).join("");
    $("#btn-intro-next").hidden = false;
  }

  /* --- Mix & Match game (tap-to-match + HTML5 drag & drop) --- */
  let selectedTerm = null;
  let placed = {}; // termId -> valueId

  function resetGame() {
    placed = {}; selectedTerm = null;
    $("#game-feedback").textContent = "";
    $("#game-check").disabled = true;
    $("#game-score").textContent = "0 / " + C.game.terms.length;
    renderGame();
  }
  function renderGame() {
    const shuffled = [...C.game.values].sort((a, b) => a.text.localeCompare(b.text));
    $("#game-terms").innerHTML = C.game.terms.map(t => {
      const used = Boolean(placed[t.id]);
      return `<button type="button" class="enpa-chip ${used ? "placed" : ""} ${selectedTerm === t.id ? "selected" : ""}"
        draggable="${!used}" data-term="${esc(t.id)}">${esc(t.text)}</button>`;
    }).join("");
    $("#game-values").innerHTML = shuffled.map(v => {
      const owner = Object.keys(placed).find(k => placed[k] === v.id);
      return `<button type="button" class="enpa-chip ${owner ? "placed" : ""}" draggable="${!owner}" data-value="${esc(v.id)}">${esc(v.text)}</button>`;
    }).join("");
    $("#game-check").disabled = Object.keys(placed).length !== C.game.terms.length;
    $("#game-score").textContent = Object.keys(placed).length + " / " + C.game.terms.length;
  }
  function place(termId, valueId) {
    // Remove any earlier pairing with this value.
    Object.keys(placed).forEach(k => { if (placed[k] === valueId) delete placed[k]; });
    placed[termId] = valueId;
    selectedTerm = null;
    $("#game-feedback").textContent = "";
    play("snap");
    renderGame();
  }
  function initGame() {
    const terms = $("#game-terms"), values = $("#game-values");
    terms.addEventListener("click", e => {
      const b = e.target.closest("[data-term]"); if (!b || b.classList.contains("placed")) return;
      selectedTerm = b.dataset.term; play("pickup"); renderGame();
    });
    values.addEventListener("click", e => {
      const b = e.target.closest("[data-value]"); if (!b || b.classList.contains("placed")) return;
      if (selectedTerm) place(selectedTerm, b.dataset.value);
      else { selectedTerm = null; $("#game-feedback").textContent = "First tap a term on the left."; }
    });
    // Drag & drop
    terms.addEventListener("dragstart", e => {
      const b = e.target.closest("[data-term]"); if (!b) return;
      e.dataTransfer.setData("text/plain", b.dataset.term);
      play("pickup");
    });
    values.addEventListener("dragover", e => {
      const b = e.target.closest("[data-value]"); if (b && !b.classList.contains("placed")) { e.preventDefault(); b.classList.add("drag-over"); }
    });
    values.addEventListener("dragleave", e => e.target.closest("[data-value]")?.classList.remove("drag-over"));
    values.addEventListener("drop", e => {
      const b = e.target.closest("[data-value]"); if (!b) return;
      e.preventDefault(); b.classList.remove("drag-over");
      if (b.classList.contains("placed")) return;
      const term = e.dataTransfer.getData("text/plain");
      if (term) place(term, b.dataset.value);
    });
    $("#game-check").addEventListener("click", () => {
      let ok = 0;
      $$("[data-term]", terms).forEach(b => {
        const right = placed[b.dataset.term] === b.dataset.term;
        b.classList.remove("correct", "wrong");
        if (right) { b.classList.add("correct"); ok++; }
        else b.classList.add("wrong");
      });
      $$("[data-value]", values).forEach(b => {
        const owner = Object.keys(placed).find(k => placed[k] === b.dataset.value);
        b.classList.remove("correct", "wrong");
        if (owner) b.classList.add(owner === b.dataset.value ? "correct" : "wrong");
      });
      play(ok === C.game.terms.length ? "correct" : "wrong");
      $("#game-feedback").textContent = ok === C.game.terms.length
        ? `🎉 All ${ok} matched correctly!`
        : `${ok} / ${C.game.terms.length} correct — try the remaining pairs again.`;
      // Keep correct pairs, clear wrong pairs so the learner can retry them.
      Object.keys(placed).forEach(k => { if (placed[k] !== k) delete placed[k]; });
      renderGame();
      $$("[data-term]", terms).forEach(b => {
        if (placed[b.dataset.term] === b.dataset.term) b.classList.add("correct");
      });
      $$("[data-value]", values).forEach(b => {
        if (placed[b.dataset.value] === b.dataset.value) b.classList.add("correct");
      });
    });
    $("#game-reset").addEventListener("click", resetGame);
  }

  /* --- Quiz --- */
  let qi = 0, qscore = 0, qanswered = false;
  function resetQuiz() { qi = 0; qscore = 0; renderQuiz(); }
  function renderQuiz() {
    const qs = C.quiz.questions;
    if (qi >= qs.length) {
      $("#quiz-body").innerHTML = `<h3 class="enpa-title">Quiz complete!</h3>
        <p>You scored <strong>${qscore} / ${qs.length}</strong>.</p>
        <div class="enpa-actions"><button class="enpa-btn" type="button" id="quiz-retry">Try Again</button>
        <button class="enpa-btn ghost" type="button" data-go="menu">Back to Menu</button></div>`;
      $("#quiz-retry").addEventListener("click", resetQuiz);
      return;
    }
    const q = qs[qi];
    qanswered = false;
    $("#quiz-body").innerHTML = `<div class="enpa-q-progress">Question ${qi + 1} / ${qs.length}</div>
      <div class="enpa-q-text">${esc(q.q)}</div>
      <div>${q.options.map((o, i) => `<button class="enpa-q-opt" type="button" data-opt="${i}">${String.fromCharCode(65 + i)}. ${esc(o)}</button>`).join("")}</div>
      <div id="quiz-explain" hidden></div>
      <div class="enpa-actions"><button class="enpa-btn" type="button" id="quiz-next" hidden>${qi + 1 === qs.length ? "Finish" : "Next →"}</button></div>`;
    $$(".enpa-q-opt").forEach(b => b.addEventListener("click", () => {
      if (qanswered) return;
      qanswered = true;
      const pick = Number(b.dataset.opt);
      if (pick === q.answer) { qscore++; b.classList.add("correct"); play("correct"); }
      else { b.classList.add("wrong"); $$(".enpa-q-opt")[q.answer].classList.add("correct"); play("wrong"); }
      const ex = $("#quiz-explain");
      ex.hidden = false;
      ex.className = "enpa-explain";
      ex.innerHTML = `<strong>${pick === q.answer ? "Correct!" : "Not quite."}</strong> ${esc(q.explain)}`;
      $("#quiz-next").hidden = false;
    }));
    $("#quiz-next").addEventListener("click", () => { qi++; renderQuiz(); });
  }

  /* --- Wire up --- */
  function init() {
    buildStatic();
    document.addEventListener("click", e => {
      const go = e.target.closest("[data-go]");
      if (go) { play("click"); show(go.dataset.go); }
    });
    $("#btn-start").addEventListener("click", () => { play("click"); show("intro"); });
    $("#btn-intro-next").addEventListener("click", () => { play("click"); show("menu"); });
    $("#btn-skip-type").addEventListener("click", skipTypewriter);
    $("#btn-back").addEventListener("click", () => {
      play("click");
      const prev = history.pop() || "menu";
      show(prev, false);
    });
    $("#btn-menu").addEventListener("click", () => { play("click"); history = []; show("menu", false); });
    $("#btn-sound").addEventListener("click", () => {
      soundOn = !soundOn;
      $("#btn-sound").textContent = soundOn ? "🔊 Sound on" : "🔇 Sound off";
      if (soundOn) play("click");
    });
    initGame();
    show("title", false);
  }
  document.addEventListener("DOMContentLoaded", init);
})();
