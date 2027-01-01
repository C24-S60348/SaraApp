/* =========================================================================
   ENPA — editable HTML edition (engine)
   -------------------------------------------------------------------------
   All wording, links and Mix & Match answers live in content.js.
   This file only knows the original Construct 3 layout geometry, the
   typewriter/fade timings, sounds, drag-and-drop rules and pop-ups.
   ========================================================================= */
(function () {
  "use strict";

  var C = window.ENPA_CONTENT;
  if (!C) return;

  var STAGE_W = 1920;
  var STAGE_H = 1080;
  var AUDIO_DIR = "assets/audio/";

  var stage = document.getElementById("stage");

  /* ---------- Original table geometry (from the Construct layouts) ---------- */

  var TABLE_RECT = {
    subscription: { x: 945, y: 547, w: 1583.3, h: 440.7 },
    trading: { x: 960, y: 527, w: 1540, h: 482 },
    income: { x: 924, y: 486, w: 1479, h: 452.4 },
    sfp: { x: 928, y: 489, w: 1284, h: 854 }
  };

  // Table cell grid lines measured from each table image. Data rows only
  // (the coloured title row is left out). Used to dim cells that cannot take
  // a chip on the current step; valid cells stay bright.
  var CELL_GRID = {
    subscription: {
      imgW: 1660, imgH: 462,
      cols: [8, 189.5, 508.5, 794.5, 973.5, 1322.5, 1648],
      rows: [66, 163, 260, 356.5, 453]
    },
    trading: {
      imgW: 1540, imgH: 482,
      cols: [14, 374.5, 801.5, 1176.5, 1519.5],
      rows: [101, 151.5, 202.5, 253, 314, 364.5, 415.5, 466]
    },
    income: {
      imgW: 1870, imgH: 572,
      cols: [8.5, 619.5, 895.5, 1613.5, 1855.5],
      rows: [120.5, 189.5, 251.5, 313.5, 375.5, 438, 500.5, 562.5]
    },
    sfp: {
      imgW: 1284, imgH: 854,
      cols: [3, 425.5, 844, 1281],
      rows: [79.5, 125, 170, 215.5, 261, 306, 351.5, 397, 442, 487.5, 533, 578, 623.5, 669, 714, 759, 805, 850]
    }
  };

  function cellIndex(lines, v) {
    var nearest = -1;
    var best = Infinity;
    for (var i = 0; i < lines.length - 1; i++) {
      if (v >= lines[i] && v <= lines[i + 1]) return i;
      var mid = (lines[i] + lines[i + 1]) / 2;
      var d = Math.abs(v - mid);
      if (d < best) { best = d; nearest = i; }
    }
    return nearest;
  }

  /* ---------- Audio ---------- */

  var SFX_FILES = {
    click: "click.webm",
    correct: "correct.webm",
    drag_pickup: "drag_pickup.webm",
    drop_snap: "drop_snap.webm",
    hover: "hover.webm",
    popup_close: "popup_close.webm",
    popup_open: "popup_open.webm",
    wrong: "wrong.webm"
  };

  var sfxCache = {};
  var music = null;
  var typingAudio = null;

  function initAudio() {
    Object.keys(SFX_FILES).forEach(function (name) {
      try {
        var a = new Audio(AUDIO_DIR + SFX_FILES[name]);
        a.preload = "auto";
        sfxCache[name] = a;
      } catch (e) { /* no audio available */ }
    });
    try {
      music = new Audio(AUDIO_DIR + "background_music.webm");
      music.preload = "auto";
      music.loop = true;
      music.volume = Math.pow(10, -5 / 20); // original Audio volume = -5 dB
    } catch (e) { music = null; }
    try {
      typingAudio = new Audio(AUDIO_DIR + "typing-sound.webm");
      typingAudio.preload = "auto";
    } catch (e) { typingAudio = null; }
  }

  function playSfx(name) {
    try {
      var src = sfxCache[name];
      var a = src ? new Audio(src.src) : new Audio(AUDIO_DIR + SFX_FILES[name]);
      a.volume = 1;
      var p = a.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) { /* ignore */ }
  }

  function ensureMusic() {
    if (!music) return;
    if (music.paused) {
      try {
        var p = music.play();
        if (p && p.catch) p.catch(function () {});
      } catch (e) { /* wait for a user gesture */ }
    }
  }

  function playTypingSound() {
    if (!typingAudio) return;
    try {
      typingAudio.pause();
      typingAudio.currentTime = 0;
      var p = typingAudio.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) { /* ignore */ }
  }

  function stopTypingSound() {
    if (!typingAudio) return;
    try {
      typingAudio.pause();
      typingAudio.currentTime = 0;
    } catch (e) { /* ignore */ }
  }

  /* ---------- Timers, typewriter, screen lifecycle ---------- */

  var timeoutIds = new Set();
  var rafIds = new Set();
  var currentScreen = null;
  var screenEl = null;
  var dragCleanup = null;
  var topZ = 100;

  function later(fn, ms) {
    var id = setTimeout(function () {
      timeoutIds.delete(id);
      fn();
    }, ms);
    timeoutIds.add(id);
    return id;
  }

  function typeText(el, full, seconds, delayMs) {
    el.textContent = "";
    later(function () {
      var total = Math.max(1, seconds * 1000);
      var start = performance.now();
      function frame(now) {
        var p = Math.min(1, (now - start) / total);
        var n = p >= 1 ? full.length : Math.floor(full.length * p);
        el.textContent = full.slice(0, n);
        if (p < 1) {
          var id = requestAnimationFrame(frame);
          rafIds.add(id);
        }
      }
      var id = requestAnimationFrame(frame);
      rafIds.add(id);
    }, delayMs || 0);
  }

  function cleanupScreen() {
    timeoutIds.forEach(function (id) { clearTimeout(id); });
    timeoutIds.clear();
    rafIds.forEach(function (id) { cancelAnimationFrame(id); });
    rafIds.clear();
    stopTypingSound();
    if (dragCleanup) {
      try { dragCleanup(); } catch (e) { /* ignore */ }
      dragCleanup = null;
    }
    if (screenEl && screenEl.parentNode) screenEl.parentNode.removeChild(screenEl);
    screenEl = null;
    currentScreen = null;
    topZ = 100;
  }

  /* ---------- DOM helpers ---------- */

  function setRect(el, x, y, w, h) {
    el.style.left = (x - w / 2) + "px";
    el.style.top = (y - h / 2) + "px";
    el.style.width = w + "px";
    el.style.height = h + "px";
  }

  function setCentre(el, cx, cy, w, h) {
    el.style.left = (cx - w / 2) + "px";
    el.style.top = (cy - h / 2) + "px";
  }

  function addImage(parent, src, x, y, w, h, cls) {
    var img = document.createElement("img");
    img.className = "asset" + (cls ? " " + cls : "");
    img.src = src;
    img.alt = "";
    img.draggable = false;
    setRect(img, x, y, w, h);
    parent.appendChild(img);
    return img;
  }

  function addText(parent, text, x, y, w, h, opts) {
    opts = opts || {};
    var el = document.createElement("div");
    el.className = "text" + (opts.align === "left" ? " left" : "");
    setRect(el, x, y, w, h);
    el.style.fontSize = (opts.size || 30) + "px";
    el.style.fontWeight = opts.bold ? "700" : "400";
    el.style.color = opts.color || "#000000";
    el.style.lineHeight = String(opts.lineHeight || 1.2);
    el.textContent = text;
    parent.appendChild(el);
    return el;
  }

  function addArrow(parent, cfg, onClick, visibleAtStart) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "arrow";
    btn.setAttribute("aria-label", "Next");
    var img = document.createElement("img");
    img.src = "assets/btn-arrow.png";
    img.alt = "";
    img.draggable = false;
    btn.appendChild(img);
    setRect(btn, cfg.x, cfg.y, cfg.w, cfg.h);

    function press(e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      btn.classList.add("pressed");
      playSfx("hover");
    }
    function release() {
      btn.classList.remove("pressed");
    }

    btn.addEventListener("pointerdown", press);
    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointerleave", release);
    btn.addEventListener("pointercancel", release);
    btn._handler = onClick; // stepped boards (SFP) can swap this per step
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      playSfx("click");
      release();
      btn._handler();
    });

    if (!visibleAtStart) btn.classList.add("hidden");
    parent.appendChild(btn);
    return btn;
  }

  function addCircleButton(parent, opt, onClick) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "circle-btn";
    btn.setAttribute("aria-label", opt.label);
    var img = document.createElement("img");
    img.src = opt.icon;
    img.alt = "";
    img.draggable = false;
    btn.appendChild(img);
    setRect(btn, opt.button.x, opt.button.y, opt.button.w, opt.button.h);
    // Original event sheet: hovered/touched menu buttons (frames 1-4) play
    // the hover sound and scale to 1.1; moving away scales back to 1.
    btn.addEventListener("pointerenter", function () {
      btn.classList.add("hover-big");
      playSfx("hover");
    });
    btn.addEventListener("pointerdown", function () {
      btn.classList.add("hover-big");
    });
    btn.addEventListener("pointerleave", function () {
      btn.classList.remove("hover-big");
    });
    btn.addEventListener("pointerup", function () {
      btn.classList.remove("hover-big");
    });
    btn.addEventListener("pointercancel", function () {
      btn.classList.remove("hover-big");
    });
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      onClick();
    });
    parent.appendChild(btn);
    return btn;
  }

  function addPopup(parent) {
    var popup = document.createElement("div");
    popup.className = "popup hidden";
    var img = document.createElement("img");
    img.className = "popup-img";
    img.alt = "";
    img.draggable = false;
    setRect(img, 958, 510, 1493.8, 742.8);
    popup.appendChild(img);
    popup.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      playSfx("popup_close");
      popup.classList.add("hidden");
    });
    parent.appendChild(popup);

    return {
      open: function (frame) {
        playSfx("popup_open");
        img.src = C.question.bigImages[frame] || C.question.bigImages[0];
        popup.classList.remove("hidden");
      }
    };
  }

  function clientToStage(clientX, clientY) {
    var r = stage.getBoundingClientRect();
    var sx = r.width / STAGE_W;
    var sy = r.height / STAGE_H;
    return {
      x: (clientX - r.left) / (sx || 1),
      y: (clientY - r.top) / (sy || 1)
    };
  }

  /* ---------- Navigation ---------- */

  function routeTable() {
    var flow = (C.settings && C.settings.flow) || "full";
    if (!C.routes) return {};
    return C.routes[flow] || C.routes.full || {};
  }

  function goNext() {
    var target = routeTable()[currentScreen];
    if (target) navigate(target);
  }

  function navigate(target) {
    var builder = BUILDERS[target];
    if (!builder) return;
    cleanupScreen();
    ensureMusic();
    currentScreen = target;
    var screen = document.createElement("div");
    screen.className = "screen";
    screen.dataset.screen = target;
    stage.appendChild(screen);
    screenEl = screen;
    builder(screen);
  }

  /* ---------- Mix & Match board ---------- */

  function fitChipLabel(chip) {
    var label = chip.label;
    var h = chip.h;
    var fs = h * 0.5;
    var minFs = Math.max(9, h * 0.22);
    label.style.fontSize = fs + "px";
    var guard = 0;
    while (fs > minFs && guard < 90) {
      var tooTall = label.offsetHeight > h - 1;
      var tooWide = label.scrollWidth > label.clientWidth + 0.5;
      if (!tooTall && !tooWide) break;
      fs -= 0.5;
      label.style.fontSize = fs + "px";
      guard++;
    }
  }

  function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return Math.abs(ax - bx) < (aw + bw) / 2 &&
           Math.abs(ay - by) < (ah + bh) / 2;
  }

  function buildBoard(screen, gKey, g, arrow) {
    // Multi-step boards (SFP): g.steps = [{label, chips, slots, checkAfter,
    // scoreTotal, checkButton, score}, ...]. Passing a step swaps the arrow
    // handler to "continue to next step" instead of leaving the screen.
    var steps = (Array.isArray(g.steps) && g.steps.length) ? g.steps : null;
    var stepIdx = 0;
    var curStep = steps ? steps[0] : g;
    var stepEl = null;
    var stepLabelEl = null;

    var slots = [];
    var placedCount = 0;
    var checkBtn = null;
    var scoreEl = null;

    // CHECK ANSWERS result pop-up: how many right / wrong, with the
    // correct chips highlighted green and wrong ones red (see runCheck).
    var MSG = C.messages || {};
    var checkPopup = document.createElement("div");
    checkPopup.className = "check-popup hidden";
    checkPopup.innerHTML =
      '<div class="check-popup-card">' +
      '<div class="check-popup-title"></div>' +
      '<div class="check-popup-score"></div>' +
      '<div class="check-popup-lines"></div>' +
      '<div class="check-popup-msg"></div>' +
      '<button type="button" class="check-popup-btn">' + (MSG.checkOk || "OK") + "</button></div>";
    checkPopup.querySelector(".check-popup-btn").addEventListener("click", function (e) {
      e.preventDefault();
      playSfx("popup_close");
      checkPopup.classList.add("hidden");
    });
    checkPopup.addEventListener("click", function (e) {
      if (e.target === checkPopup) {
        playSfx("popup_close");
        checkPopup.classList.add("hidden");
      }
    });
    screen.appendChild(checkPopup);
    var popTitle = checkPopup.querySelector(".check-popup-title");
    var popScore = checkPopup.querySelector(".check-popup-score");
    var popLines = checkPopup.querySelector(".check-popup-lines");
    var popMsg = checkPopup.querySelector(".check-popup-msg");

    function setPlacedCount(v) {
      placedCount = v;
      if (checkBtn) {
        checkBtn.classList.toggle("hidden", placedCount < (curStep.checkAfter || 0));
      }
    }

    function runCheck() {
      if (!checkBtn) return;
      if (placedCount < (curStep.checkAfter || 0)) return;
      var correct = 0;
      for (var i = 0; i < slots.length; i++) {
        var placed = slots[i].chip;
        if (!placed) continue;
        var accept = slots[i].cfg.accept || [];
        var ok = accept.indexOf(placed.frame) !== -1;
        if (ok) correct++;
        // Highlight: green = already right, red (shake) = needs fixing.
        placed.el.classList.remove("chip-correct", "chip-wrong");
        void placed.el.offsetWidth; // restart the shake animation
        placed.el.classList.add(ok ? "chip-correct" : "chip-wrong");
      }
      scoreEl.textContent = correct + "/" + curStep.scoreTotal;
      var perfect = correct === curStep.scoreTotal;
      popTitle.textContent = perfect ? (MSG.checkPerfectTitle || "Perfect!") : (MSG.checkTitle || "Check Answers");
      popTitle.className = "check-popup-title " + (perfect ? "perfect" : "tryagain");
      popScore.textContent = correct + " / " + curStep.scoreTotal;
      popLines.innerHTML =
        '<span class="pop-ok">Correct: ' + correct + "</span>" +
        '<span class="pop-bad">Wrong: ' + (curStep.scoreTotal - correct) + "</span>";
      popMsg.textContent = perfect
        ? (MSG.checkPerfectMsg || "All answers are correct.")
        : (MSG.checkTryMsg || "");
      checkPopup.classList.remove("hidden");
      if (perfect) {
        playSfx("correct");
        if (arrow) {
          arrow._handler = (steps && stepIdx < steps.length - 1) ? advanceStep : goNext;
          arrow.classList.remove("hidden");
        }
      } else {
        playSfx("wrong");
      }
    }

    function advanceStep() {
      if (stepEl && stepEl.parentNode) stepEl.parentNode.removeChild(stepEl);
      stepIdx++;
      if (arrow) arrow.classList.add("hidden");
      renderStep(steps[stepIdx]);
    }

    function addCheckAndScore(parentEl, step) {
      if (!step.checkButton) return;
      checkBtn = document.createElement("button");
      checkBtn.type = "button";
      checkBtn.className = "check-btn hidden";
      checkBtn.setAttribute("aria-label", "Check answers");
      var img = document.createElement("img");
      img.src = "assets/check-answer.png";
      img.alt = "";
      img.draggable = false;
      checkBtn.appendChild(img);
      setRect(checkBtn, step.checkButton.x, step.checkButton.y, step.checkButton.w, step.checkButton.h);
      checkBtn.addEventListener("click", function (e) {
        e.preventDefault();
        runCheck();
      });
      parentEl.appendChild(checkBtn);

      scoreEl = addText(
        parentEl, "",
        step.score.x, step.score.y, step.score.w, step.score.h,
        { size: 30 }
      );
    }

    function attachDrag(el, chip) {
      el.addEventListener("pointerdown", function (e) {
        if (chip.dragging) return;
        if (e.pointerType === "mouse" && e.button !== 0) return;
        e.preventDefault();

        var p0 = clientToStage(e.clientX, e.clientY);
        var pointerId = e.pointerId;
        chip.dragging = true;
        el.classList.remove("chip-correct", "chip-wrong");
        el.classList.add("dragging");
        el.style.zIndex = String(++topZ);
        playSfx("drag_pickup");

        // Lifting a chip out of a slot frees that slot (original Drag start).
        if (chip.slot !== null) {
          slots[chip.slot].chip = null;
          chip.slot = null;
          setPlacedCount(placedCount - 1);
        }

        var offX = p0.x - chip.cx;
        var offY = p0.y - chip.cy;

        try { el.setPointerCapture(pointerId); } catch (err) { /* ignore */ }

        function onMove(ev) {
          if (ev.pointerId !== pointerId) return;
          var p = clientToStage(ev.clientX, ev.clientY);
          chip.cx = p.x - offX;
          chip.cy = p.y - offY;
          setCentre(el, chip.cx, chip.cy, chip.w, chip.h);
        }

        function finish(ev) {
          if (ev && ev.pointerId !== undefined && ev.pointerId !== pointerId) return;
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", finish);
          window.removeEventListener("pointercancel", finish);
          dragCleanup = null;
          try { el.releasePointerCapture(pointerId); } catch (err) { /* ignore */ }
          el.classList.remove("dragging");
          chip.dragging = false;
          playSfx("drop_snap");

          // Pick the nearest overlapping slot; it must be free.
          var nearest = -1;
          var best = Infinity;
          for (var i = 0; i < slots.length; i++) {
            var s = slots[i].cfg;
            if (!rectsOverlap(chip.cx, chip.cy, chip.w, chip.h, s.x, s.y, s.w, s.h)) continue;
            var dx = chip.cx - s.x;
            var dy = chip.cy - s.y;
            var d = dx * dx + dy * dy;
            if (d < best) {
              best = d;
              nearest = i;
            }
          }

          if (nearest !== -1 && slots[nearest].chip === null) {
            var slot = slots[nearest].cfg;
            chip.cx = slot.x;
            chip.cy = slot.y;
            setCentre(el, chip.cx, chip.cy, chip.w, chip.h);
            slots[nearest].chip = chip;
            chip.slot = nearest;
            setPlacedCount(placedCount + 1);
          } else {
            chip.cx = chip.trayX;
            chip.cy = chip.trayY;
            setCentre(el, chip.cx, chip.cy, chip.w, chip.h);
            chip.slot = null;
            setPlacedCount(placedCount);
          }
        }

        window.addEventListener("pointermove", onMove, { passive: false });
        window.addEventListener("pointerup", finish);
        window.addEventListener("pointercancel", finish);
        dragCleanup = function () {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", finish);
          window.removeEventListener("pointercancel", finish);
        };
      });
    }

    // Background table + dim layer for non-droppable cells
    var rect = TABLE_RECT[gKey];
    var dimLayer = null;
    if (rect) {
      addImage(screen, g.table, rect.x, rect.y, rect.w, rect.h);
      if (CELL_GRID[gKey]) {
        dimLayer = document.createElement("div");
        dimLayer.className = "cell-dim-layer";
        screen.appendChild(dimLayer);
      }
    }

    function renderCellDim(slotsCfg) {
      if (!dimLayer || !rect) return;
      var grid = CELL_GRID[gKey];
      dimLayer.innerHTML = "";
      var left = rect.x - rect.w / 2;
      var top = rect.y - rect.h / 2;
      var sx = rect.w / grid.imgW;
      var sy = rect.h / grid.imgH;
      var cols = grid.cols.map(function (x) { return left + x * sx; });
      var rows = grid.rows.map(function (y) { return top + y * sy; });
      var used = {};
      (slotsCfg || []).forEach(function (slot) {
        var ci = cellIndex(cols, slot.x);
        var ri = cellIndex(rows, slot.y);
        if (ci >= 0 && ri >= 0) used[ri + ":" + ci] = true;
      });
      for (var r = 0; r < rows.length - 1; r++) {
        for (var c = 0; c < cols.length - 1; c++) {
          if (used[r + ":" + c]) continue;
          var cell = document.createElement("div");
          cell.className = "cell-dim";
          cell.style.left = cols[c] + "px";
          cell.style.top = rows[r] + "px";
          cell.style.width = (cols[c + 1] - cols[c]) + "px";
          cell.style.height = (rows[r + 1] - rows[r]) + "px";
          dimLayer.appendChild(cell);
        }
      }
    }

    // Fixed table labels (subscription dates and totals)
    (g.labels || []).forEach(function (l) {
      addText(screen, l.text, l.x, l.y, 287, 84, { size: 22 });
    });

    // Decorative image (green money icon on Subscription)
    (g.decor || []).forEach(function (d) {
      addImage(screen, d.src, d.x, d.y, d.w, d.h);
    });

    // Question thumbnails + pop-up layer
    var popup = addPopup(screen);
    (g.thumbs || []).forEach(function (t) {
      var img = addImage(
        screen,
        C.question.bigImages[t.frame],
        t.x, t.y, t.w, t.h,
        "thumb"
      );
      img.alt = t.frame === 0 ? "View the question" : "View the additional information";
      img.addEventListener("click", function (e) {
        e.stopPropagation();
        popup.open(t.frame);
      });
    });

    // Step label + MAIN MENU button (multi-step boards only, e.g. SFP)
    if (steps) {
      stepLabelEl = addText(screen, "", 143, 430, 262, 150, { size: 27, bold: true });
      var menuBtn = document.createElement("button");
      menuBtn.type = "button";
      menuBtn.className = "main-menu-btn";
      menuBtn.setAttribute("aria-label", "Main menu");
      menuBtn.textContent = "MAIN MENU";
      menuBtn.style.background = "#fe6c59";
      menuBtn.style.color = "#ffffff";
      menuBtn.style.fontFamily = "Arial, Helvetica, sans-serif";
      menuBtn.style.fontWeight = "700";
      menuBtn.style.fontSize = "24px";
      menuBtn.style.borderRadius = "999px";
      setRect(menuBtn, 1745, 470, 250, 58);
      menuBtn.addEventListener("click", function (e) {
        e.preventDefault();
        playSfx("click");
        navigate("menu");
      });
      screen.appendChild(menuBtn);
    }

    function renderStep(step) {
      curStep = step;
      if (stepLabelEl) stepLabelEl.textContent = (step.label || "") + "\nStep " + (stepIdx + 1) + "/" + steps.length;
      var slotsCfg = Array.isArray(step.slots) ? step.slots : [];
      var canDrag = slotsCfg.length > 0;
      var chipSize = step.chipSize || g.chipSize || null;
      renderCellDim(slotsCfg);
      slots = slotsCfg.map(function (cfg) { return { cfg: cfg, chip: null }; });
      placedCount = 0;
      checkBtn = null;
      scoreEl = null;

      stepEl = document.createElement("div");
      stepEl.style.cssText = "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;";
      screen.appendChild(stepEl);

      // Editable answer chips (original pilihanjawapan frames rendered as pills)
      (step.chips || []).forEach(function (c) {
      var cw = chipSize ? chipSize.w : c.w;
      var ch = chipSize ? chipSize.h : c.h;
      var chip = {
        frame: c.frame,
        text: c.text,
        tone: c.tone,
        w: cw,
        h: ch,
        trayX: c.x,
        trayY: c.y,
        cx: c.x,
        cy: c.y,
        slot: null,
        dragging: false,
        el: null,
        label: null
      };
      var el = document.createElement("div");
      el.className = "chip tone-" + c.tone + (canDrag ? " draggable" : "");
      el.style.pointerEvents = "auto";
      setRect(el, c.x, c.y, cw, ch);
      var label = document.createElement("span");
      label.className = "chip-label";
      label.textContent = c.text;
      el.appendChild(label);
      stepEl.appendChild(el);
      chip.el = el;
      chip.label = label;
      fitChipLabel(chip);
      if (canDrag) attachDrag(el, chip);
      });

      addCheckAndScore(stepEl, step);
    }

    renderStep(curStep);
  }

  /* ---------- Screen builders ---------- */

  function buildTitle(screen) {
    addImage(screen, "assets/bg-cream.png", 963, 542.5, 1916.5, 1090.4);
    addImage(screen, "assets/title-dollar.png", 990, 318, 757.8, 521.1, "fade-in");

    var main = addText(screen, "", 929, 688, 1146, 191, { size: 70 });
    var sub = addText(screen, "", 942, 808, 1146, 191, { size: 30 });
    var authors = addText(screen, "", 927, 959, 1146, 191, { size: 20 });

    var arrow = addArrow(screen, { x: 1725, y: 876, w: 198, h: 122 }, goNext, false);

    // Original Layout 1 start: type eNPA at 0 s, subtitle at 1 s, authors at 2 s.
    typeText(main, C.title.main, 1, 0);
    typeText(sub, C.title.subtitle, 1, 1000);
    typeText(authors, C.title.authors, 1, 2000);

    // Arrow hidden for 4 s while the typing sound plays (original event 6).
    playTypingSound();
    later(function () {
      arrow.classList.remove("hidden");
      stopTypingSound();
    }, 4000);
  }

  function buildAsk(screen) {
    addImage(screen, "assets/bg-main.png", 956, 536, 1903.7, 1082.5);
    addImage(screen, "assets/thinking-man.png", 957, 701, 452, 662);

    var kicker = addText(screen, "", 952, 124, 1146, 191, { size: 30 });
    var heading = addText(screen, "", 953, 273, 1146, 191, { size: 70 });

    var arrow = addArrow(screen, { x: 1725, y: 876, w: 198, h: 122 }, goNext, false);

    typeText(kicker, C.ask.kicker, 1, 0);
    typeText(heading, C.ask.heading, 1, 1000);

    playTypingSound();
    later(function () {
      arrow.classList.remove("hidden");
      stopTypingSound();
    }, 4000);
  }

  function buildIntro(screen) {
    addImage(screen, "assets/bg-main.png", 955.9, 536.2, 1903.7, 1082.5);

    addText(screen, C.intro.heading, 930, 103, 1146, 191, { size: 70 });

    // One flowing paragraph: red subtitle (static, as in Layout 3) followed
    // inline by the black body text, which types out right after it on the
    // same line and then wraps naturally. Positions come from the original
    // boxes: subtitle centred at (560, 206), body box 1520 wide at x 879-760.
    var flow = document.createElement("div");
    flow.className = "text left intro-flow";
    flow.style.left = "119px";
    flow.style.top = "150px";
    flow.style.width = "1520px";
    flow.style.height = "auto";
    flow.style.fontSize = "25px";
    flow.style.lineHeight = "1.5";
    flow.style.color = "#000000";
    screen.appendChild(flow);

    var lead = document.createElement("span");
    lead.className = "intro-lead";
    lead.textContent = C.intro.subtitle;
    flow.appendChild(lead);
    flow.appendChild(document.createTextNode(" "));

    var body = document.createElement("span");
    flow.appendChild(body);
    var fullBody = C.intro.paragraphs.join("\n\n");

    addImage(screen, "assets/puzzle.png", 1737, 940, 260, 182);
    var arrow = addArrow(screen, { x: 1734, y: 938, w: 233, h: 116 }, goNext, false);

    typeText(body, fullBody, 15, 0);

    playTypingSound();
    later(function () {
      arrow.classList.remove("hidden");
      stopTypingSound();
    }, 10000);
  }

  function buildMenu(screen) {
    addImage(screen, "assets/bg-main.png", 955.9, 536.2, 1903.7, 1082.5);
    addImage(screen, "assets/menu-strip.png", 964, 543, 1725.7, 348.4);
    addText(screen, C.menu.heading, 938, 175, 1146, 191, { size: 70 });

    C.menu.options.forEach(function (opt) {
      addCircleButton(screen, opt, function () {
        playSfx("click");
        if (opt.action && opt.action.type === "link") {
          window.open(opt.action.url, "_blank", "noopener");
        } else if (opt.action && opt.action.type === "screen") {
          navigate(opt.action.screen);
        }
      });
      addText(screen, opt.label, opt.text.x, opt.text.y, opt.text.w, opt.text.h, {
        size: 30,
        bold: true,
        color: opt.color
      });
    });
  }

  function buildQuestion(screen) {
    addImage(screen, "assets/bg-main.png", 955.9, 536.2, 1903.7, 1082.5);
    addText(screen, C.question.heading, 939, 105, 1146, 191, { size: 70 });

    addImage(screen, C.question.receiptImage, 530.2, 431.7, 1052.4, 523.3);
    addImage(screen, C.question.infoImage, 1465.4, 768.8, 911.1, 618.4);
    addImage(screen, "assets/laptop-man.png", 716, 821, 326, 486, "fade-in");

    var arrow = addArrow(screen, { x: 1758, y: 309, w: 198, h: 122 }, goNext, false);

    playTypingSound();
    later(function () {
      arrow.classList.remove("hidden");
      stopTypingSound();
    }, 4000);
  }

  function buildGame(screen, gKey) {
    var g = C.games[gKey];

    addImage(screen, "assets/bg-main.png", 955.9, 536.2, 1903.7, 1082.5);

    if (g.heading) addText(screen, g.heading, 939, 82.5, 620, 146, { size: 70 });
    if (g.subheading) addText(screen, g.subheading, 940, 149, 510, 146, { size: 30 });

    // Arrow is created before the board so the board can reveal it on success.
    // Subscription starts with the arrow hidden until CHECK ANSWERS gives 12/12.
    // Trading and Income show it immediately, as in Layouts 7-8. Multi-step
    // boards (SFP) start hidden and only appear after each CHECK ANSWERS.
    var arrowVisible = gKey !== "subscription" && !(g.steps && g.steps.length);
    var arrow = g.next
      ? addArrow(screen, g.next, goNext, arrowVisible)
      : null;

    buildBoard(screen, gKey, g, arrow);
  }

  function buildEnd(screen) {
    addImage(screen, "assets/thanks-bg.png", 959.7, 540.7, 1921.4, 1087.5);

    var heading = addText(screen, "", 939, 776, 620, 146, { size: 70 });
    var sub = addText(screen, "", 925, 876, 1006, 146, { size: 30, bold: true });

    // Backdrop copy is typed in after 1 s (original layout start timings).
    typeText(heading, C.end.heading, 0.5, 1000);
    typeText(sub, C.end.subtitle, 1, 1000);
  }

  var BUILDERS = {
    title: buildTitle,
    ask: buildAsk,
    intro: buildIntro,
    menu: buildMenu,
    question: buildQuestion,
    subscription: function (s) { buildGame(s, "subscription"); },
    trading: function (s) { buildGame(s, "trading"); },
    income: function (s) { buildGame(s, "income"); },
    sfp: function (s) { buildGame(s, "sfp"); },
    end: buildEnd
  };

  /* ---------- Stage scaling ---------- */

  function fitStage() {
    var vw = window.innerWidth || STAGE_W;
    var vh = window.innerHeight || STAGE_H;
    var s = Math.min(vw / STAGE_W, vh / STAGE_H);
    var x = (vw - STAGE_W * s) / 2;
    var y = (vh - STAGE_H * s) / 2;
    stage.style.transform = "translate(" + x + "px," + y + "px) scale(" + s + ")";
  }

  /* ---------- Boot ---------- */

  function unlockAudio() {
    ensureMusic();
  }

  function boot() {
    initAudio();
    fitStage();
    window.addEventListener("resize", fitStage);
    window.addEventListener("orientationchange", fitStage);
    window.addEventListener("pointerdown", unlockAudio, { passive: true });
    window.addEventListener("keydown", unlockAudio);
    navigate("title");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
