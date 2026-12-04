(function () {
  var KEY = "eventPlanner.v1";
  var $ = function (id) { return document.getElementById(id); };

  function defaults() {
    return {
      name: "Our Event", date: "", start: "10:00", len: 120, buf: 15,
      timeline: [
        { t: "Welcome & opening address", m: 10, p: "Emcee", d: "Set the context and celebration message" },
        { t: "Traditional lamp-lighting ceremony", m: 10, p: "Emcee", d: "Connect the ceremony with core values; need 1 person to switch off the lights" },
        { t: "Cultural performance", m: 3, p: "Siva", d: "Silambam" },
        { t: "Ramp walk", m: 10, p: "Emcee", d: "Traditional attire walk – 5 pairs, reward with chocolates" },
        { t: "Instrument performance", m: 10, p: "Band", d: "Reveal band name at the end" },
        { t: "Interactive games", m: 15, p: "Afwan", d: "Bingo game – prizes given by HODs" },
        { t: "Impromptu dance", m: 10, p: "Emcee", d: "Invite randomly and reward with chocolates" },
        { t: "Prize-giving", m: 15, p: "Judges", d: "Recognize winners and contributors" },
        { t: "Committee dance", m: 5, p: "Committee", d: "Music by Mavina" },
        { t: "Group photography", m: 10, p: "All", d: "All-employee photos and video" }
      ],
      todo: [
        ["Book place", ""], ["Book food / catering", ""], ["Prepare goodies / door gifts", ""],
        ["Book sound system & mic", ""], ["Invite guests / judges", ""], ["Send reminder to everyone", ""],
        ["Prepare prizes", ""], ["Rehearsal", ""]
      ].map(function (x) { return { x: x[0], p: x[1], c: false }; }),
      deco: [{ i: "Kain Sari", p: "Mimie", n: "" }],
      script: "",
      fb: [
        ["Create Microsoft Form", ""], ["Generate QR code for the form", ""],
        ["Show QR code on screen at the end", ""], ["Set deadline & send reminder", ""],
        ["Review responses & share summary", ""]
      ].map(function (x) { return { x: x[0], p: x[1], c: false }; }),
      formLink: ""
    };
  }

  var S;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!S) { S = defaults(); var d = new Date(); S.date = d.toISOString().slice(0, 10); }
  var editing = -1;

  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function fmt(mins) {
    mins = ((mins % 1440) + 1440) % 1440;
    var h = Math.floor(mins / 60), m = mins % 60, ap = h >= 12 ? "PM" : "AM";
    return ((h % 12) || 12) + ":" + pad(m) + " " + ap;
  }
  function startMins() { var p = (S.start || "00:00").split(":"); return +p[0] * 60 + +p[1]; }

  function renderHead() {
    $("evName").value = S.name; $("evDate").value = S.date; $("evStart").value = S.start;
    $("evLen").value = S.len; $("evBuf").value = S.buf;
    var d = S.date ? new Date(S.date + "T00:00:00") : null;
    $("dcMonth").textContent = d ? d.toLocaleString("en", { month: "short" }) : "---";
    $("dcDay").textContent = d ? d.getDate() : "--";
  }

  function renderTimeline() {
    var cur = startMins(), used = 0, html = "";
    S.timeline.forEach(function (it, i) {
      var from = cur; cur += it.m; used += it.m;
      if (i === editing) {
        html += '<div class="t-item"><div class="t-edit">' +
          '<input id="e_t" value="' + esc(it.t) + '" placeholder="What">' +
          '<input id="e_m" type="number" min="1" value="' + it.m + '">' +
          '<input id="e_p" class="wide" value="' + esc(it.p) + '" placeholder="PIC">' +
          '<input id="e_d" class="wide" value="' + esc(it.d) + '" placeholder="Description"></div>' +
          '<div class="t-actions"><button class="mini" data-a="save" data-i="' + i + '">Save</button>' +
          '<button class="mini" data-a="cancel">Cancel</button></div></div>';
        return;
      }
      html += '<div class="t-item"><div class="t-time">' + fmt(from) + " – " + fmt(cur) + " · " + it.m + ' min</div>' +
        '<div class="t-title">' + esc(it.t) + "</div>" +
        (it.d ? '<div class="t-meta">' + esc(it.d) + "</div>" : "") +
        (it.p ? '<span class="t-pic">👤 ' + esc(it.p) + "</span>" : "") +
        '<div class="t-actions">' +
        '<button class="mini" data-a="up" data-i="' + i + '">↑</button>' +
        '<button class="mini" data-a="down" data-i="' + i + '">↓</button>' +
        '<button class="mini" data-a="edit" data-i="' + i + '">Edit</button>' +
        '<button class="mini danger" data-a="del" data-i="' + i + '">Delete</button></div></div>';
    });
    if (S.buf > 0) {
      html += '<div class="t-item buffer"><div class="t-time">' + fmt(cur) + " – " + fmt(cur + S.buf) + " · " + S.buf + ' min</div>' +
        '<div class="t-title">⏳ Buffer</div><div class="t-meta">Spare time in case something goes wrong</div></div>';
    }
    $("timeline").innerHTML = html;

    var total = S.len || 1, left = S.len - used - S.buf;
    var usedPct = Math.min(100, used / total * 100), bufPct = Math.min(100 - usedPct, S.buf / total * 100);
    $("meter").innerHTML = '<div class="bar"><div class="' + (left < 0 ? "over" : "used") + '" style="width:' + usedPct + '%"></div><div class="buf" style="width:' + bufPct + '%"></div></div>' +
      "Planned <b>" + used + "</b> min + buffer <b>" + S.buf + "</b> of <b>" + S.len + "</b> min · " +
      (left < 0 ? '<span class="warn">Over by ' + (-left) + " min!</span>" : "<b>" + left + "</b> min still free to fill") +
      " · Ends at <b>" + fmt(startMins() + S.len) + "</b>";
  }

  function renderChecks(listId, arr, progId) {
    $(listId).innerHTML = arr.map(function (it, i) {
      return '<li class="' + (it.c ? "done" : "") + '"><input type="checkbox" data-l="' + listId + '" data-i="' + i + '"' + (it.c ? " checked" : "") + '>' +
        '<span class="tx">' + esc(it.x) + "</span>" + (it.p ? '<span class="pic">' + esc(it.p) + "</span>" : "") +
        '<button class="mini danger" data-l="' + listId + '" data-del="' + i + '">✕</button></li>';
    }).join("");
    if (progId) {
      var n = arr.filter(function (x) { return x.c; }).length, pct = arr.length ? n / arr.length * 100 : 0;
      $(progId).innerHTML = n + " / " + arr.length + ' done<div class="bar"><i style="width:' + pct + '%"></i></div>';
    }
  }

  function renderDeco() {
    $("decoList").innerHTML = S.deco.map(function (d, i) {
      return '<div class="deco-card"><b>' + esc(d.i) + "</b>" + (d.p ? "<small>👤 " + esc(d.p) + "</small>" : "") +
        "<p>" + esc(d.n) + '</p><button class="mini" data-dn="' + i + '">Edit note</button> <button class="mini danger" data-dd="' + i + '">✕</button></div>';
    }).join("") || '<p class="hint">No deco items yet.</p>';
  }

  var FB_QS = ["Overall, how would you rate the event? (1–5)", "Which item did you enjoy most?", "How was the food and goodies?",
    "How was the timing and flow of the program?", "How was the venue and decoration?", "What can we improve next time?", "Any other comments? (optional)"];
  var INFO = {
    timeline: ["Welcome / opening speech", "Emcee briefing & rehearsal", "Setup & sound check time", "Transition time between items", "Photo / video time", "Prize-giving and thank-you speeches", "Closing & door gifts", "Buffer for delays (10–20 min)"],
    checklist: ["Venue booking & permission", "Food & drinks (check dietary needs / halal / vegetarian)", "Goodies, door gifts, prizes", "Sound system, mic, projector, music", "Tables, chairs, tray, extension cord", "Decoration & clean-up crew", "Photographer / videographer", "First aid, rubbish bags, tissue, water", "Name tags / sign-in sheet", "Printed program & emcee script", "Invitations & reminders", "Rain plan / backup plan"],
    deco: ["Backdrop & banner", "Flowers / props / lights", "Table cloth & centerpieces", "Photo corner", "Signage & directions", "Who sets up and who takes down"],
    feedback: ["Create the Microsoft Form (Forms → New form)", "Keep it short (under 2 minutes)", "Generate QR code (Share → QR code) and show it on screen", "Allow anonymous responses", "Set a deadline and send a reminder", "Review results and share a summary"]
  };

  function genScript() {
    var cur = startMins();
    var out = ["EMCEE SCRIPT – " + S.name, "Date: " + S.date + " | Start: " + fmt(cur), ""];
    S.timeline.forEach(function (it, i) {
      out.push((i + 1) + ". " + fmt(cur) + " – " + it.t + " (" + it.m + " min)" + (it.p ? " [PIC: " + it.p + "]" : ""));
      var say;
      if (i === 0) say = "Good day everyone and welcome to " + S.name + "! We are so happy to have you here. " + (it.d ? it.d + ". " : "") + "Let's get started!";
      else if (i === S.timeline.length - 1) say = "That brings us to " + it.t.toLowerCase() + ". " + (it.d ? it.d + ". " : "") + "Thank you all for being here, and please enjoy the rest of the day!";
      else say = "Next up, " + it.t.toLowerCase() + "! " + (it.d ? it.d + ". " : "") + (it.p ? "Please give a big round of applause to " + it.p + "!" : "Please give a big round of applause!");
      out.push('   SAY: "' + say + '"', "");
      cur += it.m;
    });
    out.push("Closing: thank the committee, sponsors and everyone. Remind to scan the feedback QR code" + (S.formLink ? " (" + S.formLink + ")" : "") + ".");
    return out.join("\n");
  }

  function renderAll() {
    renderHead(); renderTimeline();
    renderChecks("todoList", S.todo, "todoProgress"); renderChecks("fbList", S.fb);
    renderDeco();
    $("script").value = S.script; $("formLink").value = S.formLink;
    $("fbQs").innerHTML = FB_QS.map(function (q) { return "<li>" + esc(q) + "</li>"; }).join("");
  }

  document.querySelectorAll(".tab").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll(".tab").forEach(function (x) { x.classList.toggle("active", x === b); });
      document.querySelectorAll(".panel").forEach(function (p) { p.classList.toggle("hidden", p.id !== "tab-" + b.dataset.tab); });
    });
  });

  [["evName", "name"], ["evDate", "date"], ["evStart", "start"]].forEach(function (p) {
    $(p[0]).addEventListener("input", function () { S[p[1]] = this.value; save(); renderHead(); renderTimeline(); });
  });
  [["evLen", "len"], ["evBuf", "buf"]].forEach(function (p) {
    $(p[0]).addEventListener("input", function () { S[p[1]] = Math.max(0, +this.value || 0); save(); renderTimeline(); });
  });

  $("timeline").addEventListener("click", function (e) {
    var a = e.target.dataset.a, i = +e.target.dataset.i, T = S.timeline;
    if (!a) return;
    if (a === "del") T.splice(i, 1);
    else if (a === "up" && i > 0) T.splice(i - 1, 0, T.splice(i, 1)[0]);
    else if (a === "down" && i < T.length - 1) T.splice(i + 1, 0, T.splice(i, 1)[0]);
    else if (a === "edit") editing = i;
    else if (a === "cancel") editing = -1;
    else if (a === "save") {
      T[i] = { t: $("e_t").value.trim() || T[i].t, m: Math.max(1, +$("e_m").value || 1), p: $("e_p").value.trim(), d: $("e_d").value.trim() };
      editing = -1;
    }
    save(); renderTimeline();
  });

  $("addForm").addEventListener("submit", function (e) {
    e.preventDefault();
    S.timeline.push({ t: $("aTitle").value.trim(), m: Math.max(1, +$("aMin").value || 1), p: $("aPic").value.trim(), d: $("aDesc").value.trim() });
    this.reset(); $("aMin").value = 10; save(); renderTimeline();
  });

  function bindChecks(formId, listId, arr, textId, picId) {
    $(formId).addEventListener("submit", function (e) {
      e.preventDefault();
      S[arr].push({ x: $(textId).value.trim(), p: picId ? $(picId).value.trim() : "", c: false });
      this.reset(); save(); renderAll();
    });
    $(listId).addEventListener("click", function (e) {
      var t = e.target;
      if (t.type === "checkbox") S[arr][+t.dataset.i].c = t.checked;
      else if (t.dataset.del != null) S[arr].splice(+t.dataset.del, 1);
      else return;
      save(); renderAll();
    });
  }
  bindChecks("todoForm", "todoList", "todo", "tText", "tPic");
  bindChecks("fbForm", "fbList", "fb", "fText", null);

  $("decoForm").addEventListener("submit", function (e) {
    e.preventDefault();
    S.deco.push({ i: $("dItem").value.trim(), p: $("dPic").value.trim(), n: $("dNote").value.trim() });
    this.reset(); save(); renderDeco();
  });
  $("decoList").addEventListener("click", function (e) {
    var t = e.target;
    if (t.dataset.dd != null) S.deco.splice(+t.dataset.dd, 1);
    else if (t.dataset.dn != null) {
      var d = S.deco[+t.dataset.dn], n = prompt("Notes for " + d.i, d.n);
      if (n === null) return; d.n = n;
    } else return;
    save(); renderDeco();
  });

  $("genBtn").addEventListener("click", function () {
    if (S.script && !confirm("Replace the current script?")) return;
    S.script = genScript(); $("script").value = S.script; save();
  });
  $("script").addEventListener("input", function () { S.script = this.value; save(); });
  $("copyScript").addEventListener("click", function () {
    var b = this; (navigator.clipboard ? navigator.clipboard.writeText(S.script) : Promise.reject()).then(function () { b.textContent = "Copied ✓"; setTimeout(function () { b.textContent = "Copy script"; }, 1500); }, function () { $("script").select(); });
  });
  $("formLink").addEventListener("input", function () { S.formLink = this.value; save(); });

  document.querySelectorAll(".info").forEach(function (b) {
    b.addEventListener("click", function () {
      var k = b.dataset.info;
      $("modalTitle").textContent = "💡 Did we forget…?";
      $("modalList").innerHTML = INFO[k].map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("");
      $("modal").classList.remove("hidden");
    });
  });
  $("modalX").addEventListener("click", function () { $("modal").classList.add("hidden"); });
  $("modal").addEventListener("click", function (e) { if (e.target === this) this.classList.add("hidden"); });

  $("resetBtn").addEventListener("click", function () {
    if (!confirm("Reset everything to the sample plan?")) return;
    var date = S.date; S = defaults(); S.date = date; save(); renderAll();
  });

  renderAll();
})();
