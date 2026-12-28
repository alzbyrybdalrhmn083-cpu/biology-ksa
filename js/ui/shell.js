/* ==========================================================================
   biology-ksa — js/ui/shell.js
   غلاف الواجهة: الشريط العلوي، اللوحة الجانبية (تجربة / مجسم / اختبار)،
   التنقل، وضع القراءة، السبورة، وضع العرض، البحث، والربط عبر window.BioKSA.
   ========================================================================== */
(function () {
  "use strict";

  var D = window.BioDataLoader;
  var B = window.BioKSA || createFallbackBus();
  var C = window.BioCourses;

  /* المقرر النشط من سجلّ المقررات (js/courses) */
  function course() { return (C && C.active()) || null; }
  function lastKey() { return C ? C.storageKey("last") : "bioksa:last"; }

  /* ناقل أحداث احتياطي إن تعذّر تحميل bridge.js (حتى لا تتعطل الواجهة) */
  function createFallbackBus() {
    var h = {}, st = {};
    return {
      setState: function (p) { for (var k in p) st[k] = p[k]; },
      getState: function () { return st; },
      emit: function (n, d) { (h[n] || []).slice().forEach(function (f) { try { f(d); } catch (e) { console.error(e); } }); },
      on: function (n, f) { (h[n] = h[n] || []).push(f); return function () { h[n] = (h[n] || []).filter(function (x) { return x !== f; }); }; }
    };
  }

  /* ------------------------------ أدوات ------------------------------ */

  var AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
  var LETTERS = ["أ", "ب", "ج", "د", "هـ", "و"];

  function n2ar(n) { return String(n).replace(/\d/g, function (d) { return AR_DIGITS[d]; }); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function g(id) { return document.getElementById(id); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* ------------------------------ الحالة ------------------------------ */

  var S = {
    pages: [],
    idx: -1,
    theme: "dark",
    tab: "sim",
    rotating: false,
    exploded: false,
    labels: lsGet("bioksa:labels") !== "0",
    inspect: false,
    canExplode: false,
    bookMode: "",
    model: { modelKey: null, modelKeys: [], parts: [], activePart: null },
    quiz: {},
    present: false,
    draw: false,
    lastFocus: null,
    /* المقرر متعدد الصفحات (course.book.pager): الورقة الحالية داخل الدرس والترقيم العام للكتاب.
       تبقى على قيمها الافتراضية في «أحياء ١» فلا يتغير شيء فيه */
    leaf: 0, leaves: 1, pageNo: 0, pageTotal: 0, anchor: 0
  };

  var el = {};
  function cacheEls() {
    ["topbar", "chapter-title", "lesson-title", "panel", "panel-body", "panel-min", "panel-hide", "panel-fab",
      "model-title", "model-switch", "model-parts", "part-info", "quiz-root", "sim-empty",
      "pager", "prev", "next", "lesson-select", "progress", "progress-fill", "page-num",
      "scrim", "drawer", "drawer-body", "reader", "reader-body", "search", "search-input", "search-results",
      "draw-canvas", "draw-bar", "draw-size", "draw-eraser", "present-pill", "pp-num", "close-book", "labels-switch",
      "toast", "loader", "loader-text", "loader-retry", "theme-ic"
    ].forEach(function (id) { el[id] = g("ui-" + id); });
  }

  function curPage() { return S.pages[S.idx] || null; }

  /* ------------------------------ المظهر ------------------------------ */

  function applyTheme(t, silent) {
    S.theme = t === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", S.theme);
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", S.theme === "dark" ? "#04101b" : "#e8f4f1");
    var use = $("use", el["theme-ic"]);
    if (use) use.setAttribute("href", S.theme === "dark" ? "#i-sun" : "#i-moon");
    lsSet("bioksa:theme", S.theme);
    if (!silent) B.emit("theme:change", { theme: S.theme });
  }

  /* ------------------------------ إشعارات ------------------------------ */

  var toastTimer;
  function toast(msg, ms) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.hidden = true; }, ms || 2600);
  }

  /* ------------------------------ التنقل ------------------------------ */

  function pagerCourse() { var c = course(); return !!(c && c.book && c.book.pager); }

  function goTo(i, opts) {
    if (!S.pages.length) return;
    i = Math.max(0, Math.min(S.pages.length - 1, i));
    if (i === S.idx && !(opts && opts.force)) {
      /* الانتقال إلى الدرس المعروض نفسه (من الفهرس/القائمة) يعيد إلى افتتاحيته */
      if (S.leaf > 0 && !(opts && opts.leaf)) B.emit("book:leaf-goto", { leaf: 0 });
      return;
    }

    var dir = S.idx < 0 ? 0 : (i > S.idx ? 1 : -1);
    S.idx = i;
    S.leaf = 0; S.leaves = 1; S.anchor = 0;
    var p = S.pages[i];

    resetModelUI();
    renderStatic();

    B.setState({ pages: S.pages, pageIndex: i, lesson: p.lesson, chapterTitle: p.chapterTitle });
    var payload = {
      lesson: p.lesson,
      chapterTitle: p.chapterTitle,
      pageIndex: i,
      totalPages: S.pages.length,
      dir: dir
    };
    /* الهبوط على الافتتاحية دائماً، إلا عند الرجوع من الدرس التالي فعلى آخر ورقة */
    if (pagerCourse()) payload.leaf = (opts && opts.leaf) || 0;
    B.emit("lesson:change", payload);

    lsSet(lastKey(), String(p.lesson.id));
    try { history.replaceState(null, "", "#" + encodeURIComponent(p.lesson.id)); } catch (e) {}
  }
  /* التالي/السابق: داخل الدرس متعدد الصفحات ورقةً ورقة أولاً، ثم إلى الدرس المجاور */
  function next() {
    if (S.leaf < S.leaves - 1) { B.emit("book:leaf-step", { dir: 1 }); return; }
    goTo(S.idx + 1);
  }
  function prev() {
    if (S.leaf > 0) { B.emit("book:leaf-step", { dir: -1 }); return; }
    if (S.pageTotal && S.idx > 0) { goTo(S.idx - 1, { leaf: "last" }); return; }
    goTo(S.idx - 1);
  }

  function renderStatic() {
    var p = curPage();
    if (!p) return;
    el["chapter-title"].textContent = p.chapterTitle;
    el["lesson-title"].textContent = p.view.title;
    el["lesson-title"].title = p.view.title;
    var c = course();
    document.title = p.view.title + (c ? " | " + ((c.book && c.book.docTitle) || c.title) : "");

    el["lesson-select"].value = String(S.idx);
    renderNav();

    renderQuiz();
    if (!el.reader.hidden) renderReader();
    if (!el.drawer.hidden) renderDrawer();
  }

  /* رقم الصفحة وشريط التقدم وحالة أزرار التنقل. في المقرر متعدد الصفحات الترقيم عام للكتاب كله */
  function renderNav() {
    var total = S.pages.length, paged = S.pageTotal > 0;
    var label = paged ? n2ar(S.pageNo) + " / " + n2ar(S.pageTotal) : n2ar(S.idx + 1) + " / " + n2ar(total);
    el["page-num"].textContent = label;
    el["pp-num"].textContent = label;
    var pct = paged ? (S.pageTotal > 1 ? Math.round(((S.pageNo - 1) / (S.pageTotal - 1)) * 100) : 100)
      : (total > 1 ? Math.round((S.idx / (total - 1)) * 100) : 100);
    el["progress-fill"].style.width = Math.max(pct, 3) + "%";
    el.progress.setAttribute("aria-valuenow", String(pct));
    el.prev.disabled = S.idx <= 0 && S.leaf <= 0;
    el.next.disabled = S.idx >= total - 1 && S.leaf >= S.leaves - 1;
    g("ui-pp-prev").disabled = el.prev.disabled;
    g("ui-pp-next").disabled = el.next.disabled;
    updateCloseBook();
  }

  /* إعلان صوتي مهذب لقارئ الشاشة عند تقليب ورقة داخل الدرس */
  var srLive = null;
  function announce(msg) {
    if (!srLive) {
      srLive = document.createElement("div");
      srLive.setAttribute("aria-live", "polite");
      srLive.setAttribute("role", "status");
      srLive.style.cssText = "position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0";
      document.body.appendChild(srLive);
    }
    srLive.textContent = msg;
  }

  function buildSelect() {
    var html = "", cur = -1;
    S.pages.forEach(function (p) {
      if (p.chapterIndex !== cur) {
        if (cur !== -1) html += "</optgroup>";
        html += '<optgroup label="' + esc(p.chapterTitle) + '">';
        cur = p.chapterIndex;
      }
      html += '<option value="' + p.index + '">' + esc(n2ar(p.index + 1) + ". " + p.view.title) + "</option>";
    });
    if (cur !== -1) html += "</optgroup>";
    el["lesson-select"].innerHTML = html;
  }

  /* «إغلاق الكتاب»: يحل مكان «السابق» فقط عندما يكون الكتاب مفتوحاً على الصفحة الأولى */
  function updateCloseBook() {
    if (!el["close-book"]) return;
    var on = S.idx === 0 && S.leaf === 0 && S.bookMode === "open";
    el["close-book"].hidden = !on;
    el.prev.hidden = on;
  }

  /* ------------------------------ التبويبات ------------------------------ */

  function setTab(name) {
    S.tab = name;
    $$(".ui-tab").forEach(function (b) {
      var on = b.dataset.tab === name;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
      b.tabIndex = on ? 0 : -1;
    });
    ["sim", "model", "quiz"].forEach(function (n) { g("ui-pane-" + n).hidden = n !== name; });
    el["panel-body"].scrollTop = 0;
    if (el.panel.classList.contains("is-min")) setMin(false);
  }

  /* ------------------------------ اللوحة ------------------------------ */

  function setMin(on) {
    el.panel.classList.toggle("is-min", on);
    el["panel-min"].setAttribute("aria-expanded", String(!on));
    el["panel-min"].title = on ? "تكبير اللوحة" : "تصغير اللوحة";
  }
  function setPanelHidden(on) {
    el.panel.classList.toggle("is-hidden", on);
    el.panel.setAttribute("aria-hidden", String(on));
    el["panel-fab"].hidden = !on;
  }

  /* ------------------------------ المجسم 3D ------------------------------ */

  function partKey(p) {
    if (p == null) return "";
    if (typeof p !== "object") return String(p);
    var k = p.key != null ? p.key : (p.id != null ? p.id : (p.name != null ? p.name : p.label));
    return String(k == null ? "" : k);
  }
  function partLabel(p) {
    if (p == null) return "";
    if (typeof p !== "object") return String(p);
    return String(p.label || p.name || p.title || p.nameAr || partKey(p));
  }
  function partDesc(p) {
    if (!p || typeof p !== "object") return "";
    return String(p.description || p.desc || p.info || p.text || p.explanation || p.details || "");
  }

  function resetModelUI() {
    S.rotating = false; S.exploded = false; S.inspect = false;
    S.model = { modelKey: null, modelKeys: [], parts: [], activePart: null };
    renderModel();
  }

  function renderModel() {
    var p = curPage();
    var has = !!(p && p.view.modelKey) || S.model.parts.length > 0;

    el["model-title"].textContent = has
      ? ((p && p.view.modelTitle) || "المجسم ثلاثي الأبعاد")
      : (S.model.soon ? "المجسم قيد الإعداد" : "لا يوجد مجسم لهذا الدرس");

    $$("[data-model-action]").forEach(function (b) {
      var a = b.dataset.modelAction;
      b.disabled = !has;
      if (a === "explode") { b.disabled = !has || !S.canExplode; b.setAttribute("aria-pressed", String(S.exploded)); }
      if (a === "inspect") b.setAttribute("aria-pressed", String(S.inspect));
      if (a === "rotate") {
        /* مفتاح «دوران تلقائي»: مضغوط = يعمل، والافتراضي متوقف */
        b.setAttribute("aria-pressed", String(S.rotating));
        b.title = S.rotating ? "إيقاف الدوران التلقائي للمجسم" : "تشغيل الدوران التلقائي للمجسم";
        b.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/></svg><span>دوران تلقائي</span>';
      }
    });

    /* مفتاح «إظهار التسميات» (يتزامن مع الاختصار L) */
    if (el["labels-switch"]) {
      el["labels-switch"].setAttribute("aria-checked", String(S.labels));
      el["labels-switch"].classList.toggle("is-on", S.labels);
      el["labels-switch"].disabled = !has;
    }

    /* تبديل المجسمات */
    var keys = S.model.modelKeys || [];
    if (keys.length > 1) {
      el["model-switch"].hidden = false;
      el["model-switch"].innerHTML = keys.map(function (k) {
        var key = partKey(k), label = (k && typeof k === "object") ? (k.title || k.label || k.name || key) : key;
        return '<button type="button" class="ui-chip' + (key === String(S.model.modelKey) ? " is-active" : "") +
          '" data-switch-model="' + esc(key) + '">' + esc(label) + "</button>";
      }).join("");
    } else {
      el["model-switch"].hidden = true;
      el["model-switch"].innerHTML = "";
    }

    /* الأجزاء */
    var active = S.model.activePart != null ? partKey(S.model.activePart) : "";
    el["model-parts"].innerHTML = S.model.parts.map(function (part) {
      var key = partKey(part);
      return '<button type="button" class="ui-chip' + (key === active && active !== "" ? " is-active" : "") +
        '" data-part="' + esc(key) + '">' + esc(partLabel(part)) + "</button>";
    }).join("");

    /* شرح الجزء المحدد */
    var info = "";
    if (active) {
      var found = null;
      S.model.parts.forEach(function (x) { if (partKey(x) === active) found = x; });
      if (!found && S.model.activePart && typeof S.model.activePart === "object") found = S.model.activePart;
      var d = partDesc(found);
      info = "<h4>" + esc(partLabel(found || active)) + "</h4>" +
        (d ? "<p>" + esc(d) + "</p>" : '<p class="ui-hint">لا يوجد شرح لهذا الجزء.</p>');
    } else if (S.model.parts.length) {
      info = '<p class="ui-hint">اختر جزءاً من المجسم لعرض شرحه.</p>';
    } else if (has) {
      info = '<p class="ui-hint">بانتظار تحميل المجسم وأجزائه…</p>';
    } else {
      info = '<p class="ui-hint">هذا الدرس لا يحتوي على مجسم ثلاثي الأبعاد.</p>';
    }
    el["part-info"].innerHTML = info;
  }

  function modelCommand(action, value) {
    B.emit("model:command", { action: action, value: value });
  }
  function toggleLabels() {
    S.labels = !S.labels; lsSet("bioksa:labels", S.labels ? "1" : "0");
    modelCommand("labels", S.labels); renderModel();
    toast(S.labels ? "إظهار التسميات" : "إخفاء التسميات", 1200);
  }

  function onModelClick(e) {
    var btn = e.target.closest("[data-model-action]");
    if (btn && !btn.disabled) {
      var a = btn.dataset.modelAction;
      if (a === "explode") { S.exploded = !S.exploded; modelCommand("explode", S.exploded); }
      else if (a === "inspect") { modelCommand("inspect", !S.inspect); }
      else if (a === "rotate") { S.rotating = !S.rotating; modelCommand("rotate", S.rotating); }
      else if (a === "reset") {
        S.rotating = false; S.exploded = false; S.model.activePart = null;
        modelCommand("reset", null);
      }
      renderModel();
      return;
    }
    var part = e.target.closest("[data-part]");
    if (part) {
      S.model.activePart = part.dataset.part;
      modelCommand("select-part", part.dataset.part);
      renderModel();
      return;
    }
    var sw = e.target.closest("[data-switch-model]");
    if (sw) {
      S.model.modelKey = sw.dataset.switchModel;
      S.model.activePart = null;
      modelCommand("switch-model", sw.dataset.switchModel);
      renderModel();
    }
  }

  /* ------------------------------ اختبر فهمك ------------------------------ */

  function renderQuiz() {
    var p = curPage();
    var root = el["quiz-root"];
    if (!p) { root.innerHTML = ""; return; }
    if (window.BioBank && window.BioBank.render(root, p, course())) return;   /* مقرر له بنك أسئلة (book.bank) */
    var qs = p.view.quiz;
    if (!qs.length) {
      root.innerHTML = '<div class="ui-empty">لا توجد أسئلة تقويم لهذا الدرس.</div>';
      return;
    }
    var st = S.quiz[p.view.id] || (S.quiz[p.view.id] = {});
    var scroll = el["panel-body"].scrollTop;
    var answered = 0, correct = 0;

    var cards = qs.map(function (q, qi) {
      var chosen = st[qi], done = chosen !== undefined;
      if (done) { answered++; if (q.answer >= 0 && chosen === q.answer) correct++; }

      var opts = q.options.map(function (o, oi) {
        var cls = "ui-opt";
        if (done) {
          cls += " is-locked";
          if (oi === q.answer) cls += " is-correct";
          else if (oi === chosen) cls += " is-wrong";
        }
        return '<button type="button" class="' + cls + '" data-q="' + qi + '" data-o="' + oi + '"' +
          (done ? ' aria-disabled="true"' : "") + '><span class="ui-opt-mark">' + (LETTERS[oi] || n2ar(oi + 1)) +
          '</span><span class="ui-opt-text">' + esc(o) + "</span></button>";
      }).join("");

      var fb = "";
      if (done) {
        var known = q.answer >= 0, ok = known && chosen === q.answer;
        var head = !known ? "تم تسجيل إجابتك" : (ok ? "إجابة صحيحة ✓" : "إجابة غير صحيحة ✗");
        var right = (!ok && known) ? "الإجابة الصحيحة: " + (LETTERS[q.answer] || "") + ") " + q.options[q.answer] : "";
        fb = '<div class="ui-fb ' + (!known ? "" : (ok ? "is-ok" : "is-bad")) + '" role="status"><strong>' + esc(head) + "</strong>" +
          (right ? "<p>" + esc(right) + "</p>" : "") +
          (q.explanation ? "<p>" + esc(q.explanation) + "</p>" : "") + "</div>";
      }

      return '<div class="ui-quiz-q"><div class="ui-quiz-qtext"><span class="ui-quiz-num">' + n2ar(qi + 1) +
        "</span><span>" + esc(q.q) + "</span></div>" + opts + fb + "</div>";
    }).join("");

    var head = '<div class="ui-quiz-head"><span>أجبت عن ' + n2ar(answered) + " من " + n2ar(qs.length) +
      " · الصحيحة: " + n2ar(correct) + '</span>' +
      (answered ? '<button type="button" class="ui-btn" data-quiz-reset style="min-height:32px;padding:2px 12px">إعادة</button>' : "") + "</div>";

    var final = "";
    if (answered === qs.length) {
      var gradable = qs.filter(function (q) { return q.answer >= 0; }).length || qs.length;
      var pct = Math.round((correct / gradable) * 100);
      final = '<div class="ui-quiz-final">نتيجتك: ' + n2ar(correct) + " / " + n2ar(gradable) + " (" + n2ar(pct) + "٪) — " +
        (pct === 100 ? "ممتاز! أتقنت الدرس" : pct >= 60 ? "أحسنت، راجع الأخطاء لتتقنها" : "راجع الدرس في وضع القراءة ثم أعد المحاولة") + "</div>";
    }

    root.innerHTML = head + cards + final;
    el["panel-body"].scrollTop = scroll;
  }

  function onQuizClick(e) {
    var p = curPage();
    if (!p) return;
    if (window.BioBank && window.BioBank.click(e)) return;
    if (e.target.closest("[data-quiz-reset]")) {
      delete S.quiz[p.view.id];
      renderQuiz();
      el["panel-body"].scrollTop = 0;
      return;
    }
    var o = e.target.closest(".ui-opt");
    if (!o) return;
    var st = S.quiz[p.view.id] || (S.quiz[p.view.id] = {});
    var qi = +o.dataset.q;
    if (st[qi] !== undefined) return;
    st[qi] = +o.dataset.o;
    renderQuiz();
  }

  /* ------------------------------ وضع القراءة ------------------------------ */

  function ul(items) {
    return items.length ? "<ul>" + items.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" : "";
  }

  /* ---- القارئ للدرس متعدد الصفحات: كتل الكتاب نفسها بـ HTML دلالي، ولكل كتلة رقم صفحتها ---- */
  var LATIN_RUN = /[A-Za-z][A-Za-z0-9.'’\-]*(?:[ \u00A0]+[A-Za-z0-9][A-Za-z0-9.'’\-]*)*/g;
  function rich(t) {
    t = String(t == null ? "" : t);
    var out = "", last = 0, m;
    LATIN_RUN.lastIndex = 0;
    while ((m = LATIN_RUN.exec(t))) {
      out += esc(t.slice(last, m.index)) + '<bdi lang="en" dir="ltr">' + esc(m[0]) + "</bdi>";
      last = m.index + m[0].length;
    }
    return out + esc(t.slice(last));
  }
  function srcTag(n) { return n ? ' <span class="ui-src" title="رقم الصفحة في كتاب الطالب">ص ' + n2ar(n) + "</span>" : ""; }
  function blocksHTML(p) {
    var bl = p.lesson.blocks, h = '<article class="ui-doc ui-doc-blocks"><header><div class="ui-doc-chapter">' + esc(p.chapterTitle) + "</div>";
    bl.forEach(function (b, i) {
      var id = ' id="ui-blk-' + i + '" data-source-page="' + (b.sourcePage || "") + '"';
      switch (b.type) {
        case "opener":
          h += '<h2 class="ui-doc-title"' + id + ">" + rich(b.title) + (b.titleEn ? ' <bdi class="ui-doc-en" lang="en" dir="ltr">' + esc(b.titleEn) + "</bdi>" : "") + srcTag(b.sourcePage) + "</h2></header>";
          if (b.mainIdea && b.mainIdea.text) h += '<section class="ui-doc-idea"><h3>الفكرة الرئيسة</h3><p>' + rich(b.mainIdea.text) + srcTag(b.mainIdea.sourcePage) + "</p></section>";
          if (b.objectives && b.objectives.length) h += '<section class="ui-doc-sec"><h3>الأهداف</h3><ul>' + b.objectives.map(function (o) { return "<li>" + rich(o.text) + "</li>"; }).join("") + "</ul></section>";
          if (b.vocabulary && b.vocabulary.length) {
            h += '<section class="ui-doc-sec"><h3>المفردات الجديدة</h3><dl class="ui-vocab">' + b.vocabulary.map(function (v) {
              return "<dt>" + rich(v.term) + (v.termEn ? ' <bdi lang="en" dir="ltr">' + esc(v.termEn) + "</bdi>" : "") + "</dt><dd>" + rich(v.definition) +
                ' <span class="ui-src">' + (v.source === "margin" ? "الهامش" : "المسرد") + ": ص " + n2ar(v.sourcePage) + "</span></dd>";
            }).join("") + "</dl></section>";
          }
          break;
        case "heading":
          h += (b.level === 1 ? "<h3" : '<h4 class="ui-doc-h4"') + id + ">" + rich(b.text) + (b.textEn ? ' <bdi class="ui-doc-en" lang="en" dir="ltr">' + esc(b.textEn) + "</bdi>" : "") + (b.level === 1 ? "</h3>" : "</h4>");
          break;
        case "bullets":
          h += '<ul class="ui-bullets"' + id + ">" + b.items.map(function (x) {
            return "<li>" + (x.lead ? "<b>" + rich(x.lead) + "</b> " : "") + rich(x.text) + srcTag(x.sourcePage) + "</li>";
          }).join("") + "</ul>";
          break;
        case "definition": {
          var dv = (bl[0] && bl[0].vocabulary || []).filter(function (v) { return v.term === b.term; })[0];
          if (dv) h += '<aside class="ui-doc-card ui-def"' + id + ' role="note"><h4>' + rich(dv.term) + (dv.termEn ? ' <bdi lang="en" dir="ltr">' + esc(dv.termEn) + "</bdi>" : "") + "</h4><p>" + rich(dv.definition) + srcTag(dv.sourcePage) + "</p></aside>";
          break;
        }
        case "paragraph":
          h += "<p" + id + ">" + rich(b.text) + srcTag(b.sourcePage) + "</p>";
          break;
        case "definitionCard":
          h += '<aside class="ui-doc-card ui-def"' + id + ' role="note"><h4>' + rich(b.term) + (b.termEn ? ' <bdi lang="en" dir="ltr">' + esc(b.termEn) + "</bdi>" : "") + "</h4><p>" + rich(b.text) + srcTag(b.sourcePage) + "</p></aside>";
          break;
        case "example":
          h += '<aside class="ui-callout ui-example"' + id + ' role="note"><h3>مثال</h3><p>' + rich(b.text) + srcTag(b.sourcePage) + "</p></aside>";
          break;
        case "figureNote":
          h += '<figure class="ui-fig-note"' + id + "><figcaption><b>" + rich(b.figure) + "</b> " + rich(b.text) + srcTag(b.sourcePage) + "</figcaption></figure>";
          break;
        case "table":
          h += '<div class="ui-table-wrap"' + id + '><table class="ui-table"><caption>' + rich(b.title) + srcTag(b.sourcePage) + "</caption><thead><tr>" +
            b.headers.map(function (x) { return '<th scope="col">' + rich(x) + "</th>"; }).join("") + "</tr></thead><tbody>" +
            b.rows.map(function (r) {
              return "<tr>" + r.map(function (c, ci) {
                var inner = Array.isArray(c) ? "<ul>" + c.map(function (x) { return "<li>" + rich(x) + "</li>"; }).join("") + "</ul>" : rich(c);
                return ci === 0 ? '<th scope="row">' + inner + "</th>" : "<td>" + inner + "</td>";
              }).join("") + "</tr>";
            }).join("") + "</tbody></table></div>";
          break;
        case "keyPoints":
          h += '<section class="ui-doc-idea ui-keypoints"' + id + "><h3>" + esc(b.title || "نقاط مهمة") + "</h3><ul>" +
            b.points.map(function (x) { return "<li>" + rich(x.text) + srcTag(x.sourcePage) + "</li>"; }).join("") + "</ul></section>";
          break;
        default: break;   /* modelSlot: خانة المجسم محجوزة في الصفحة اليسرى من الكتاب */
      }
    });
    return h + "</article>";
  }

  function readerHTML(p) {
    if (p.lesson && Array.isArray(p.lesson.blocks) && p.lesson.blocks.length) return blocksHTML(p);
    var v = p.view;
    var h = '<article class="ui-doc"><header><div class="ui-doc-chapter">' + esc(p.chapterTitle) +
      '</div><h2 class="ui-doc-title">' + esc(v.title) + "</h2></header>";

    if (v.mainIdea) h += '<section class="ui-doc-idea"><h3>الفكرة الرئيسة</h3><p>' + esc(v.mainIdea) + "</p></section>";
    if (v.goals.length) h += '<section class="ui-doc-sec"><h3>أهداف الدرس</h3>' + ul(v.goals) + "</section>";

    v.sections.forEach(function (s) {
      h += '<section class="ui-doc-sec">';
      if (s.title) h += "<h3>" + esc(s.title) + "</h3>";
      s.paragraphs.forEach(function (t) { h += "<p>" + esc(t) + "</p>"; });
      h += ul(s.bullets);
      if (s.cards.length) {
        h += '<div class="ui-doc-cards">' + s.cards.map(function (c) {
          return '<div class="ui-doc-card">' + (c.title ? "<h4>" + esc(c.title) + "</h4>" : "") +
            (c.text ? "<p>" + esc(c.text) + "</p>" : "") + ul(c.bullets) + "</div>";
        }).join("") + "</div>";
      }
      h += "</section>";
    });

    if (v.terms.length) {
      h += '<section class="ui-doc-sec"><h3>المصطلحات</h3><div class="ui-terms">' + v.terms.map(function (t) {
        return '<div class="ui-term"><b>' + esc(t.term) + "</b>" + (t.def ? " — " + esc(t.def) : "") + "</div>";
      }).join("") + "</div></section>";
    }

    var c = v.comparison;
    if (c && (c.rows.length || c.headers.length)) {
      h += '<section class="ui-doc-sec"><h3>جدول المقارنة</h3><div class="ui-table-wrap"><table class="ui-table">';
      if (c.title) h += "<caption>" + esc(c.title) + "</caption>";
      if (c.headers.length) h += "<thead><tr>" + c.headers.map(function (x) { return '<th scope="col">' + esc(x) + "</th>"; }).join("") + "</tr></thead>";
      h += "<tbody>" + c.rows.map(function (r) {
        return "<tr>" + r.map(function (x) { return "<td>" + esc(x) + "</td>"; }).join("") + "</tr>";
      }).join("") + "</tbody></table></div></section>";
    }

    if (v.examTip) h += '<section class="ui-callout"><h3>تنبيه الاختبار</h3><p>' + esc(v.examTip) + "</p></section>";

    if (v.qa.length) {
      h += '<section class="ui-doc-sec"><h3>حلول التقويم</h3>' + v.qa.map(function (x) {
        return '<div class="ui-qa-item"><div class="ui-qa-q">' + esc(x.q) + '</div><div class="ui-qa-a">' + esc(x.a) + "</div></div>";
      }).join("") + "</section>";
    }
    return h + "</article>";
  }

  function renderReader() {
    var p = curPage();
    if (!p) return;
    el["reader-body"].innerHTML = readerHTML(p);
    el["reader-body"].scrollTop = 0;
    scrollReaderToAnchor();
  }

  /* القارئ يفتح عند الكتلة الأولى من الورقة المعروضة في الكتاب (بعد ظهوره، فالعنصر المخفي لا يُقاس) */
  function scrollReaderToAnchor() {
    if (!(S.anchor > 0)) return;
    requestAnimationFrame(function () {
      var body = el["reader-body"], a = g("ui-blk-" + S.anchor);
      if (!a || el.reader.hidden) return;
      body.scrollTop = Math.max(0, a.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - 12);
    });
  }

  function openModal(node, focusEl) {
    S.lastFocus = document.activeElement;
    node.hidden = false;
    if (focusEl) setTimeout(function () { focusEl.focus(); }, 30);
  }
  function closeModal(node) {
    node.hidden = true;
    if (S.lastFocus && S.lastFocus.focus) { try { S.lastFocus.focus(); } catch (e) {} }
  }

  function openReader() {
    if (S.present) setPresent(false);
    renderReader();
    openModal(el.reader, $('[data-close="reader"]', el.reader));
    scrollReaderToAnchor();
  }

  /* ------------------------------ درج الفصول ------------------------------ */

  function renderDrawer() {
    var chapters = D.getChapters();
    var cur = curPage();
    var groups = chapters.map(function () { return []; });
    S.pages.forEach(function (p) { groups[p.chapterIndex].push(p); });

    el["drawer-body"].innerHTML = chapters.map(function (ch, ci) {
      var isCur = !!cur && cur.chapterIndex === ci;
      return '<section class="ui-ch' + (isCur ? " is-open is-current" : "") + '">' +
        '<button type="button" class="ui-ch-head" data-ch-toggle aria-expanded="' + isCur + '"><span>' + esc(ch.title) +
        '</span><span class="ui-ch-count">' + n2ar(groups[ci].length) + " دروس</span></button>" +
        '<ul class="ui-ch-list">' + groups[ci].map(function (p) {
          return '<li><button type="button" class="ui-ch-item' + (cur && cur.index === p.index ? " is-active" : "") +
            '" data-goto="' + p.index + '"><span class="ui-ch-n">' + n2ar(p.index + 1) + "</span><span>" + esc(p.view.title) + "</span></button></li>";
        }).join("") + "</ul></section>";
    }).join("");
  }

  function openDrawer() {
    renderDrawer();
    el.drawer.hidden = false; el.scrim.hidden = false;
    g("ui-btn-chapters").setAttribute("aria-expanded", "true");
    var act = $(".ui-ch-item.is-active", el.drawer);
    if (act) act.scrollIntoView({ block: "center" });
  }
  function closeDrawer() {
    el.drawer.hidden = true; el.scrim.hidden = true;
    g("ui-btn-chapters").setAttribute("aria-expanded", "false");
  }

  /* ------------------------------ البحث ------------------------------ */

  var searchPick = null; /* معالج اختيار النتيجة عند فتح البحث من الواجهة الرئيسية */

  function renderSearch() {
    var q = el["search-input"].value.trim();
    var box = el["search-results"];
    if (!q) {
      box.innerHTML = '<div class="ui-search-hint">اكتب كلمة مثل اسم عضية أو مصطلح، وسأدلّك على تعريفه والدرس المناسب.</div>';
      return;
    }
    var terms = D.searchTerms ? D.searchTerms(q, 5) : [];
    var res = D.search(q, 10);
    if (!res.length && !terms.length) {
      box.innerHTML = '<div class="ui-search-hint">لم أجد نتائج لـ «' + esc(q) + "». جرّب كلمة أخرى أو أبسط.</div>";
      return;
    }
    var tk = D.tokenize ? D.tokenize(q) : [];
    function hl(t) { return D.highlight ? D.highlight(t, tk) : esc(t); }
    var h = "";
    if (terms.length) {
      h += '<div class="ui-res-group">المصطلحات</div>' + terms.map(function (r) {
        var def = r.def.length > 170 ? r.def.slice(0, 170) + "…" : r.def;
        return '<button type="button" class="ui-res ui-res-term" data-goto="' + r.index + '"><strong>' + hl(r.term) + "</strong>" +
          (def ? '<span class="ui-res-def">' + hl(def) + "</span>" : "") +
          "<small>افتح الدرس: " + esc(r.title) + "</small></button>";
      }).join("");
    }
    if (res.length) {
      h += '<div class="ui-res-group">الدروس</div>' + res.map(function (r) {
        return '<button type="button" class="ui-res" data-goto="' + r.index + '"><strong>' + hl(r.title) + "</strong><small>" +
          esc(r.chapterTitle) + (r.label ? " · " + esc(r.label) : "") + "</small>" +
          (r.snippet ? "<span>" + hl(r.snippet) + "</span>" : "") + "</button>";
      }).join("");
    }
    box.innerHTML = h;
  }

  /* opts.onPick(index): يُستدعى بدل goTo (مثلاً من الواجهة الرئيسية)، opts.overPortal: فوق البوابة */
  function openSearch(opts) {
    opts = opts && typeof opts === "object" && !opts.type ? opts : {};
    searchPick = typeof opts.onPick === "function" ? opts.onPick : null;
    el.search.classList.toggle("ui-modal-over", !!opts.overPortal);
    if (S.present && !opts.overPortal) setPresent(false);
    el["search-input"].value = "";
    renderSearch();
    openModal(el.search, el["search-input"]);
  }

  function portalVisible() {
    var pr = g("bio-portal-root");
    return !!(pr && !pr.classList.contains("is-hidden"));
  }

  /* ------------------------------ السبورة ------------------------------ */

  var wb = { strokes: [], cur: null, color: "#10b981", size: 5, erase: false, ctx: null, dpr: 1 };

  function wbResize() {
    var c = el["draw-canvas"];
    wb.dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(window.innerWidth * wb.dpr);
    c.height = Math.round(window.innerHeight * wb.dpr);
    wb.ctx = c.getContext("2d");
    wb.ctx.setTransform(wb.dpr, 0, 0, wb.dpr, 0, 0);
    wbRedraw();
  }
  function wbStyle(ctx, s) {
    ctx.globalCompositeOperation = s.erase ? "destination-out" : "source-over";
    ctx.strokeStyle = ctx.fillStyle = s.color;
    ctx.lineWidth = s.size; ctx.lineCap = "round"; ctx.lineJoin = "round";
  }
  function wbDraw(s) {
    var ctx = wb.ctx, p = s.pts;
    ctx.save(); wbStyle(ctx, s);
    if (p.length === 1) {
      ctx.beginPath(); ctx.arc(p[0].x, p[0].y, s.size / 2, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y);
      for (var i = 1; i < p.length - 1; i++) {
        ctx.quadraticCurveTo(p[i].x, p[i].y, (p[i].x + p[i + 1].x) / 2, (p[i].y + p[i + 1].y) / 2);
      }
      ctx.lineTo(p[p.length - 1].x, p[p.length - 1].y);
      ctx.stroke();
    }
    ctx.restore();
  }
  function wbRedraw() {
    if (!wb.ctx) return;
    wb.ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    wb.strokes.forEach(wbDraw);
  }
  function wbPoint(e) { return { x: e.clientX, y: e.clientY }; }

  function wbDown(e) {
    if (!S.draw) return;
    e.preventDefault();
    try { el["draw-canvas"].setPointerCapture(e.pointerId); } catch (x) {}
    wb.cur = { color: wb.color, size: wb.erase ? wb.size * 4 : wb.size, erase: wb.erase, pts: [wbPoint(e)] };
    wb.strokes.push(wb.cur);
    wbDraw(wb.cur);
  }
  function wbMove(e) {
    if (!wb.cur) return;
    e.preventDefault();
    var pt = wbPoint(e), last = wb.cur.pts[wb.cur.pts.length - 1];
    wb.cur.pts.push(pt);
    var ctx = wb.ctx;
    ctx.save(); wbStyle(ctx, wb.cur);
    ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(pt.x, pt.y); ctx.stroke();
    ctx.restore();
  }
  function wbUp() { wb.cur = null; }

  function setDraw(on) {
    S.draw = on;
    document.body.classList.toggle("ui-draw", on);
    el["draw-bar"].hidden = !on;
    g("ui-btn-draw").setAttribute("aria-pressed", String(on));
    if (on) { wbResize(); toast("السبورة مفعّلة — ارسم فوق الشاشة", 2000); }
  }

  /* ------------------------------ وضع العرض / ملء الشاشة / اللقطة ------------------------------ */

  function setPresent(on) {
    S.present = on;
    document.body.classList.toggle("ui-present", on);
    el["present-pill"].hidden = !on;
    if (on) {
      closeDrawer();
      if (!el.reader.hidden) closeModal(el.reader);
      if (!el.search.hidden) closeModal(el.search);
      toast("وضع العرض — اضغط Esc للخروج، والأسهم للتنقل", 2600);
    }
  }

  function toggleFull() {
    var d = document, r = d.documentElement;
    var isFull = d.fullscreenElement || d.webkitFullscreenElement;
    try {
      if (isFull) {
        (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      } else {
        var fn = r.requestFullscreen || r.webkitRequestFullscreen;
        if (!fn) { toast("متصفحك لا يدعم ملء الشاشة"); return; }
        var pr = fn.call(r);
        if (pr && pr.catch) pr.catch(function () { toast("تعذّر تفعيل ملء الشاشة"); });
      }
    } catch (e) { toast("تعذّر تفعيل ملء الشاشة"); }
  }

  function snapshot() {
    var p = curPage();
    var d = new Date();
    function z(n) { return n < 10 ? "0" + n : "" + n; }
    var stamp = d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + "-" + z(d.getHours()) + z(d.getMinutes()) + z(d.getSeconds());
    var id = p ? String(p.lesson.id).replace(/[^\w\u0600-\u06FF-]+/g, "_") : "stage";
    B.emit("stage:snapshot", { filename: "biology-ksa-" + id + "-" + stamp + ".png" });
    toast("جارٍ التقاط لقطة من المسرح…", 1800);
  }

  /* ------------------------------ الإغلاق بـ Esc ------------------------------ */

  function closeTopmost() {
    if (!el.search.hidden) { closeModal(el.search); return true; }
    if (!el.reader.hidden) { closeModal(el.reader); return true; }
    if (!el.drawer.hidden) { closeDrawer(); return true; }
    if (S.draw) { setDraw(false); return true; }
    if (S.present) { setPresent(false); return true; }
    return false;
  }

  /* ------------------------------ قياس الشريط العلوي ------------------------------ */

  function measureTop() {
    document.documentElement.style.setProperty("--ui-top", (el.topbar.offsetHeight + 12) + "px");
  }

  /* ------------------------------ الربط والأحداث ------------------------------ */

  function bind() {
    g("ui-btn-chapters").addEventListener("click", function () { el.drawer.hidden ? openDrawer() : closeDrawer(); });
    g("ui-btn-reader").addEventListener("click", openReader);
    g("ui-btn-draw").addEventListener("click", function () { setDraw(!S.draw); });
    g("ui-btn-present").addEventListener("click", function () { setPresent(!S.present); });
    g("ui-btn-snap").addEventListener("click", snapshot);
    g("ui-btn-full").addEventListener("click", toggleFull);
    g("ui-btn-theme").addEventListener("click", function () { applyTheme(S.theme === "dark" ? "light" : "dark"); });
    g("ui-btn-search").addEventListener("click", openSearch);
    g("ui-reader-print").addEventListener("click", function () { window.print(); });

    el.prev.addEventListener("click", prev);
    el.next.addEventListener("click", next);
    el["close-book"].addEventListener("click", function () { B.emit("book:command", { action: "close" }); });
    el["labels-switch"].addEventListener("click", function () { toggleLabels(); });
    g("ui-pp-prev").addEventListener("click", prev);
    g("ui-pp-next").addEventListener("click", next);
    g("ui-pp-draw").addEventListener("click", function () { setDraw(!S.draw); });
    g("ui-pp-exit").addEventListener("click", function () { setPresent(false); });
    el["lesson-select"].addEventListener("change", function () { goTo(+this.value); this.blur(); });

    el["panel-min"].addEventListener("click", function () { setMin(!el.panel.classList.contains("is-min")); });
    el["panel-hide"].addEventListener("click", function () { setPanelHidden(true); });
    el["panel-fab"].addEventListener("click", function () { setPanelHidden(false); });

    $$(".ui-tab").forEach(function (t) {
      t.addEventListener("click", function () { setTab(t.dataset.tab); });
      t.addEventListener("keydown", function (e) {
        var order = ["sim", "model", "quiz"], i = order.indexOf(t.dataset.tab);
        if (e.key === "ArrowLeft") i = (i + 1) % 3; else if (e.key === "ArrowRight") i = (i + 2) % 3; else return;
        e.preventDefault(); e.stopPropagation();
        setTab(order[i]); g("ui-tab-" + order[i]).focus();
      });
    });

    g("ui-pane-model").addEventListener("click", onModelClick);
    el["quiz-root"].addEventListener("click", onQuizClick);

    el.scrim.addEventListener("click", closeDrawer);
    $$("[data-close]").forEach(function (b) {
      b.addEventListener("click", function () {
        var w = b.dataset.close;
        if (w === "drawer") closeDrawer();
        else if (w === "reader") closeModal(el.reader);
        else if (w === "search") closeModal(el.search);
      });
    });
    [el.reader, el.search].forEach(function (m) {
      m.addEventListener("mousedown", function (e) { if (e.target === m) closeModal(m); });
    });

    /* الانتقال إلى درس من الدرج / نتائج البحث */
    document.addEventListener("click", function (e) {
      var t = e.target.closest("[data-goto]");
      if (t) {
        var fromSearch = !el.search.hidden && el.search.contains(t);
        if (fromSearch && searchPick) {
          var pick = searchPick; searchPick = null;
          closeModal(el.search);
          pick(+t.dataset.goto);
          return;
        }
        goTo(+t.dataset.goto);
        if (!el.search.hidden) closeModal(el.search);
        closeDrawer();
        return;
      }
      var h = e.target.closest("[data-ch-toggle]");
      if (h) {
        var sec = h.parentNode, open = !sec.classList.contains("is-open");
        sec.classList.toggle("is-open", open);
        h.setAttribute("aria-expanded", String(open));
      }
    });

    el["search-input"].addEventListener("input", renderSearch);
    el["search-input"].addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        var first = $(".ui-res", el["search-results"]);
        if (first) first.click();
      } else if (e.key === "ArrowDown") {
        var f = $(".ui-res", el["search-results"]);
        if (f) { e.preventDefault(); f.focus(); }
      }
    });
    el["search-results"].addEventListener("keydown", function (e) {
      var items = $$(".ui-res", el["search-results"]), i = items.indexOf(document.activeElement);
      if (e.key === "ArrowDown" && i < items.length - 1) { e.preventDefault(); items[i + 1].focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); (i > 0 ? items[i - 1] : el["search-input"]).focus(); }
    });

    /* السبورة */
    var cv = el["draw-canvas"];
    cv.addEventListener("pointerdown", wbDown);
    cv.addEventListener("pointermove", wbMove);
    cv.addEventListener("pointerup", wbUp);
    cv.addEventListener("pointercancel", wbUp);
    $$(".ui-swatch").forEach(function (s) {
      s.addEventListener("click", function () {
        wb.color = s.dataset.color; wb.erase = false;
        el["draw-eraser"].setAttribute("aria-pressed", "false");
        $$(".ui-swatch").forEach(function (x) { x.classList.toggle("is-active", x === s); });
      });
    });
    el["draw-size"].addEventListener("input", function () { wb.size = +this.value; });
    el["draw-eraser"].addEventListener("click", function () {
      wb.erase = !wb.erase;
      this.setAttribute("aria-pressed", String(wb.erase));
    });
    g("ui-draw-undo").addEventListener("click", function () { wb.strokes.pop(); wbRedraw(); });
    g("ui-draw-clear").addEventListener("click", function () { wb.strokes = []; wbRedraw(); });
    g("ui-draw-close").addEventListener("click", function () { setDraw(false); });

    window.addEventListener("resize", function () { measureTop(); if (S.draw) wbResize(); });
    if (window.ResizeObserver) new ResizeObserver(measureTop).observe(el.topbar);

    el["loader-retry"].addEventListener("click", boot);

    /* لوحة المفاتيح */
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { if (closeTopmost()) e.preventDefault(); return; }
      var t = e.target, tag = t && t.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t && t.isContentEditable)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (!el.search.hidden) return;
      if ((e.key === "l" || e.key === "L" || e.key === "م") && !portalVisible()) { e.preventDefault(); toggleLabels(); return; }
      if (e.key === "ArrowLeft") { e.preventDefault(); next(); }        /* في الواجهة العربية اليسار = التالي */
      else if (e.key === "ArrowRight") { e.preventDefault(); prev(); }
      else if (e.key === "/" && !portalVisible()) { e.preventDefault(); openSearch(); }
    });
    

    window.addEventListener("hashchange", function () {
      var id = decodeURIComponent(location.hash.slice(1));
      var i = id ? D.findPageIndex(id) : -1;
      if (i >= 0 && i !== S.idx) goTo(i);
    });

    /* مزامنة حالة المجسم (تفكيك/دوران/تسميات/فحص) والكتاب (مفتوح/مغلق) */
    B.on("model:state", function (d) {
      if (!d) return;
      S.exploded = !!d.explode; S.rotating = !!d.rotate; S.inspect = !!d.inspect; S.canExplode = !!d.canExplode;
      if (typeof d.labels === "boolean") { S.labels = d.labels; lsSet("bioksa:labels", S.labels ? "1" : "0"); }
      if (d.activePart !== undefined) S.model.activePart = d.activePart === "all" ? null : d.activePart;
      renderModel();
    });
    B.on("book:state", function (d) { S.bookMode = (d && d.mode) || ""; updateCloseBook(); });

    /* الكتاب متعدد الصفحات: الورقة المعروضة وترقيمها (يصل من المسرح بعد كل تقليب أو إعادة تخطيط) */
    B.on("book:leaf", function (d) {
      if (!d || d.pageIndex !== S.idx) return;
      var moved = d.leaf !== S.leaf || d.pageNo !== S.pageNo;
      S.leaf = d.leaf | 0; S.leaves = Math.max(1, d.leaves | 0); S.pageNo = d.pageNo | 0; S.pageTotal = d.total | 0; S.anchor = d.anchor | 0;
      renderNav();
      var p = curPage();
      if (moved && p && S.leaves > 1) announce("صفحة " + n2ar(S.leaf + 1) + " من " + n2ar(S.leaves) + " في درس " + p.view.title);
    });

    /* أحداث المجسم القادمة من مطور الـ 3D */
    B.on("model:parts-ready", function (d) {
      d = d || {};
      S.canExplode = !!d.canExplode;
      S.model = {
        modelKey: d.modelKey != null ? d.modelKey : null,
        modelKeys: Array.isArray(d.modelKeys) ? d.modelKeys : [],
        parts: Array.isArray(d.parts) ? d.parts : [],
        activePart: d.activePart != null ? d.activePart : null,
        soon: !!d.soon
      };
      renderModel();
    });
  }

  /* ------------------------------ الإقلاع ------------------------------ */

  function setLoader(msg, isError) {
    el.loader.classList.remove("is-done", "is-preparing");
    var t = $(".ui-loader-title", el.loader); if (t) t.remove();
    el.loader.classList.toggle("is-error", !!isError);
    el["loader-text"].textContent = msg;
    el["loader-retry"].hidden = !isError;
  }

  /* هوية المقرر في الشريط العلوي (قبل وصول أول درس) */
  function applyCourseChrome() {
    var c = course();
    if (!c) return;
    var brand = $(".ui-brand");
    if (brand) brand.textContent = c.shortTitle || c.title.charAt(0);
    if (S.idx < 0) el["chapter-title"].textContent = c.title;
  }

  /* تبديل المقرر: تفريغ حالة المقرر السابق ثم تحميل بيانات الجديد */
  function onCourseChange() {
    S.pages = []; S.idx = -1; S.quiz = {};
    B.setState({ pages: [], pageIndex: 0, lesson: null, chapterTitle: "" });
    if (typeof B.mountSim === "function") B.mountSim("", g("bio-sim-mount"));   /* تفريغ تجربة المقرر السابق */
    resetModelUI();
    renderQuiz();
    el["lesson-select"].innerHTML = "";
    if (!el.reader.hidden) closeModal(el.reader);
    if (!el.drawer.hidden) closeDrawer();
    applyCourseChrome();
    boot();
  }

  /* مقرر بياناته لم تصل بعد: حالة عربية واضحة بدل خطأ، والكتاب يبقى قابلاً للفتح */
  function showPreparing(c) {
    setLoader("نعمل على تجهيز دروس «" + c.title + "» ومجسماتها ثلاثية الأبعاد، وستظهر هنا فور اكتمالها.", false);
    el.loader.classList.add("is-preparing");
    var h = document.createElement("p");
    h.className = "ui-loader-title";
    h.textContent = "محتوى المقرر قيد الإعداد";
    el.loader.insertBefore(h, el["loader-text"]);
    el["chapter-title"].textContent = c.title;
    el["lesson-title"].textContent = "قيد الإعداد";
    el["lesson-title"].title = "";
    document.title = "قيد الإعداد | " + ((c.book && c.book.docTitle) || c.title);
    el["page-num"].textContent = el["pp-num"].textContent = n2ar(0) + " / " + n2ar(0);
    el["progress-fill"].style.width = "0%";
    el.progress.setAttribute("aria-valuenow", "0");
    el.prev.disabled = el.next.disabled = true;
    g("ui-pp-prev").disabled = g("ui-pp-next").disabled = true;
    renderQuiz();
  }

  function boot() {
    if (!D) { setLoader("تعذّر تحميل وحدة البيانات (data-loader.js).", true); return; }
    setLoader("جارٍ تحميل محتوى الدروس…", false);

    D.load(true).then(function () {
      S.pages = D.getPages();
      buildSelect();
      el.loader.classList.add("is-done");

      var errs = D.getErrors();
      if (errs.length) toast("تعذّر تحميل " + n2ar(errs.length) + " ملف من ملفات الفصول", 4500);

      var start = 0, hash = decodeURIComponent(location.hash.slice(1));
      var found = hash ? D.findPageIndex(hash) : -1;
      if (found < 0) { var last = lsGet(lastKey()); if (last) found = D.findPageIndex(last); }
      if (found >= 0) start = found;
      /* محتوى الدروس متعدد الصفحات يُحمَّل عند الحاجة: فصل الدرس الأول قبل عرضه، وبقية الفصول بعده في وقت الخمول */
      var chs = D.loadContent ? D.contentChapters() : [];
      if (!chs.length) { goTo(start, { force: true }); return; }
      var cid = course() && course().id, firstCh = S.pages[start] && S.pages[start].chapterId;
      var stillHere = function () { return course() && course().id === cid && S.pages === D.getPages(); };
      (chs.indexOf(firstCh) >= 0 ? D.loadContent(firstCh) : Promise.resolve(false)).then(function () {
        if (!stillHere()) return;
        goTo(start, { force: true });
        var rest = chs.filter(function (c) { return c !== firstCh; });
        (function nextCh() {
          if (!rest.length || !stillHere()) return;
          var c = rest.shift();
          var go = function () {
            D.loadContent(c).then(function (ok) {
              if (!stillHere()) return;
              if (ok) { B.emit("content:ready", { chapterId: c }); if (!el.reader.hidden) renderReader(); }
              nextCh();
            });
          };
          if (window.requestIdleCallback) window.requestIdleCallback(go, { timeout: 1500 }); else setTimeout(go, 200);
        })();
      });
    }).catch(function (err) {
      if (err && err.stale) return;   /* تحميل أقدم أُلغي بتبديل المقرر */
      if (err && err.preparing) { showPreparing(err.course); return; }
      console.error("[biology-ksa]", err);
      setLoader("تعذّر تحميل المحتوى: " + (err && err.message ? err.message : "خطأ غير معروف"), true);
    });
  }

  function init() {
    cacheEls();
    applyTheme(document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark", true);
    bind();
    measureTop();
    setTab("sim");
    /* الجوال: تبدأ اللوحة مصغّرة حتى تأخذ صفحة القراءة المساحة كاملة (تُكبَّر بلمسة) */
    if (window.matchMedia && window.matchMedia("(max-width: 720px)").matches) setMin(true);
    renderModel();
    applyCourseChrome();
    B.on("course:change", onCourseChange);
    boot();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  /* واجهة صغيرة للتصحيح والتحكم الخارجي */
  window.BioShell = { openSearch: openSearch, goTo: goTo, next: next, prev: prev, setTab: setTab, toast: toast, getIndex: function () { return S.idx; } };
})();
