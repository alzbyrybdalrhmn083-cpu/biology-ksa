/* =====================================================================
 * biology-ksa — js/ui/question-bank.js
 * بنك الأسئلة في تبويب «اختبر فهمك» للمقررات التي تعرّف book.bank (الفصل ← ملف JSON).
 * الملف يُحمَّل عند أول فتح لدرس من الفصل. بقية المقررات تبقى على مسار الأسئلة الأصلي في shell.js.
 *
 * المخطط bio-bank/1: { course, chapter, schema, items: [{ id, lesson, origin, page, type, q, options?, answer, explain, proofPage }] }
 *   type: "mcq" (answer = رقم الخيار من 0) أو "short" (answer = نص الإجابة)
 *   origin: "تقويم الفصل" أو "اختبار مقنن"، page: صفحة السؤال، proofPage: صفحة الدرس التي تثبت الإجابة
 * ===================================================================== */
(function () {
  "use strict";
  var LETTERS = ["أ", "ب", "ج", "د", "هـ", "و"], ALL = "*";
  var files = {};      /* الرابط ← { data | error | promise } */
  var ui = {};         /* المقرر:الفصل ← { lesson, ans: {id: خيار}, shown: {id: true}, self: {id: true|false} } */
  var root = null, page = null, crs = null;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function url(p, c) { var b = c && c.book && c.book.bank; return (b && p && b[p.chapterId]) || null; }
  function key() { return crs.id + ":" + page.chapterId; }
  function st() { var k = key(); return ui[k] || (ui[k] = { lesson: null, at: null, ans: {}, shown: {}, self: {} }); }
  function load(u) {
    var f = files[u];
    if (f && (f.data || f.promise)) return;
    f = files[u] = {};
    f.promise = fetch(u).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) { f.data = d; }, function (e) { f.error = e; console.error("[bank]", u, e); })
      .then(function () { f.promise = null; if (root && page && url(page, crs) === u) draw(); });
  }
  /* النتيجة: الاختيار من متعدد يُصحح آلياً، والإجابة القصيرة يقيّمها الطالب بعد إظهار الإجابة */
  function score(items, s) {
    var done = 0, right = 0;
    items.forEach(function (q) {
      if (q.type === "mcq") { if (s.ans[q.id] !== undefined) { done++; if (s.ans[q.id] === q.answer) right++; } }
      else if (s.self[q.id] !== undefined) { done++; if (s.self[q.id]) right++; }
    });
    return { done: done, right: right, total: items.length };
  }
  function card(q, n, s) {
    var h = '<div class="ui-quiz-q" data-bank-id="' + esc(q.id) + '"><div class="bank-meta"><span>' + esc(q.origin) + " · ص " + q.page + "</span><span>الدرس " + esc(q.lesson) + "</span></div>" +
      '<div class="ui-quiz-qtext"><span class="ui-quiz-num">' + n + '</span><span class="bank-q">' + esc(q.q) + "</span></div>";
    var proof = "<p>" + esc(q.explain) + ' <span class="ui-src">ص ' + q.proofPage + "</span></p>";
    if (q.type === "mcq") {
      var c = s.ans[q.id], done = c !== undefined, ok = c === q.answer;
      h += q.options.map(function (o, i) {
        var cls = "ui-opt" + (done ? " is-locked" + (i === q.answer ? " is-correct" : i === c ? " is-wrong" : "") : "");
        return '<button type="button" class="' + cls + '" data-bank-o="' + i + '"' + (done ? ' aria-disabled="true"' : "") + '><span class="ui-opt-mark">' + LETTERS[i] + '</span><span class="ui-opt-text">' + esc(o) + "</span></button>";
      }).join("");
      if (done) h += '<div class="ui-fb ' + (ok ? "is-ok" : "is-bad") + '" role="status"><strong>' + (ok ? "إجابة صحيحة ✓" : "إجابة غير صحيحة ✗") + "</strong>" +
        (ok ? "" : "<p>الإجابة الصحيحة: " + LETTERS[q.answer] + ") " + esc(q.options[q.answer]) + "</p>") + proof + "</div>";
    } else if (!s.shown[q.id]) h += '<button type="button" class="ui-btn" data-bank-show>أظهر الإجابة</button>';
    else {
      h += '<div class="ui-fb" role="status"><strong>الإجابة</strong><p>' + esc(q.answer) + "</p>" + proof + "</div>" +
        '<div class="bank-self" role="group" aria-label="قيّم إجابتك"><button type="button" class="ui-btn" data-bank-self="1" aria-pressed="' + (s.self[q.id] === true) + '">أجبت صواباً</button>' +
        '<button type="button" class="ui-btn" data-bank-self="0" aria-pressed="' + (s.self[q.id] === false) + '">أحتاج مراجعة</button></div>';
    }
    return h + "</div>";
  }
  function lessonsOf(d) { var o = []; d.items.forEach(function (q) { if (o.indexOf(q.lesson) < 0) o.push(q.lesson); }); return o; }
  function draw() {
    var u = url(page, crs), f = files[u], s = st(), lid = String(page.lesson.id);
    if (!f || f.promise) { root.innerHTML = '<div class="ui-empty" role="status">جارٍ تحميل بنك الأسئلة…</div>'; return; }
    if (f.error) { root.innerHTML = '<div class="ui-empty" role="alert">تعذر تحميل بنك الأسئلة. <button type="button" class="ui-btn" data-bank-reload>إعادة المحاولة</button></div>'; return; }
    /* الانتقال إلى درس آخر يعيد التصفية إليه */
    var ls = lessonsOf(f.data);
    if (s.at !== lid) { s.at = lid; s.lesson = ls.indexOf(lid) >= 0 ? lid : ALL; }
    var items = f.data.items.filter(function (q) { return s.lesson === ALL || q.lesson === s.lesson; }), sc = score(items, s);
    var fil = '<div class="bank-filter" role="group" aria-label="تصفية الأسئلة حسب الدرس">' + ls.concat(ALL).map(function (l) {
      return '<button type="button" class="ui-btn" data-bank-lesson="' + esc(l) + '" aria-pressed="' + (l === s.lesson) + '">' + (l === ALL ? "الفصل كله" : "الدرس " + esc(l)) + "</button>";
    }).join("") + "</div>";
    var head = '<div class="ui-quiz-head"><span aria-live="polite">أجبت عن ' + sc.done + " من " + sc.total + " · الصحيحة: " + sc.right + "</span>" +
      (sc.done || items.some(function (q) { return s.shown[q.id]; }) ? '<button type="button" class="ui-btn" data-bank-reset>إعادة</button>' : "") + "</div>";
    var pct = sc.total ? Math.round(sc.right / sc.total * 100) : 0;
    var end = sc.total && sc.done === sc.total ? '<div class="ui-quiz-final">نتيجتك: ' + sc.right + " / " + sc.total + " (" + pct + "%): " + (pct === 100 ? "ممتاز! أتقنت الأسئلة" : pct >= 60 ? "أحسنت، راجع الأخطاء لتتقنها" : "راجع الدرس ثم أعد المحاولة") + "</div>" : "";
    root.innerHTML = fil + head + items.map(function (q, i) { return card(q, i + 1, s); }).join("") + end;
  }
  function click(e) {
    var t = e.target.closest("button"), s = st(), body = document.getElementById("ui-panel-body"), top = body ? body.scrollTop : 0;
    if (!t || !root.contains(t)) return;
    var d = t.dataset, qEl = t.closest("[data-bank-id]"), id = qEl && qEl.dataset.bankId, data = (files[url(page, crs)] || {}).data, sel = "";
    if (d.bankReload !== undefined) { delete files[url(page, crs)]; load(url(page, crs)); draw(); return; }
    if (!data) return;
    if (d.bankLesson !== undefined) { s.lesson = d.bankLesson; top = 0; sel = '[data-bank-lesson="' + s.lesson + '"]'; }
    else if (d.bankReset !== undefined) { data.items.forEach(function (q) { if (s.lesson === ALL || q.lesson === s.lesson) { delete s.ans[q.id]; delete s.shown[q.id]; delete s.self[q.id]; } }); top = 0; sel = "[data-bank-lesson][aria-pressed=true]"; }
    else if (d.bankO !== undefined) { if (s.ans[id] !== undefined) return; s.ans[id] = +d.bankO; sel = '[data-bank-id="' + id + '"] [data-bank-o="' + d.bankO + '"]'; }
    else if (d.bankShow !== undefined) { s.shown[id] = true; sel = '[data-bank-id="' + id + '"] [data-bank-self="1"]'; }
    else if (d.bankSelf !== undefined) { s.self[id] = d.bankSelf === "1"; sel = '[data-bank-id="' + id + '"] [data-bank-self="' + d.bankSelf + '"]'; }
    else return;
    draw();
    if (body) body.scrollTop = top;
    var f = sel && root.querySelector(sel); if (f) f.focus({ preventScroll: true });
  }
  window.BioBank = {
    /* يعيد true إن كان للفصل بنك (يتولى التبويب كله)، وإلا false فيكمل shell.js مساره الأصلي */
    render: function (el, p, c) {
      if (!url(p, c)) { page = null; return false; }
      root = el; page = p; crs = c; load(url(p, c)); draw(); return true;
    },
    click: function (e) { if (!page) return false; click(e); return true; },
    score: score
  };
})();
