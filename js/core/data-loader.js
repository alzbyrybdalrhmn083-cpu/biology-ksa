/* ==========================================================================
   biology-ksa — js/core/data-loader.js
   قراءة manifest.json وملفات الفصول، تطبيع بنية الدروس، بناء قائمة الصفحات،
   وفهرس بحث عربي لمساعد "أين أجد…؟".
   الواجهة العامة: window.BioDataLoader
   ========================================================================== */
(function (global) {
  "use strict";

  /* ملف manifest يأتي من المقرر النشط في سجلّ المقررات (js/courses/registry.js) */
  function activeCourse() {
    return global.BioCourses && typeof global.BioCourses.active === "function" ? global.BioCourses.active() : null;
  }

  var state = {
    courseId: null,
    loaded: false,
    manifest: null,
    chapters: [],   // [{ id, title, file, lessons: [rawLesson] }]
    pages: [],      // [{ index, chapterIndex, chapterId, chapterTitle, lesson, view }]
    ref: null,      // محتوى ref.json إن لم يكن بصيغة فصل
    errors: []      // ملفات تعذّر تحميلها
  };
  var inflight = null;

  /* ---------------------------- أدوات مساعدة ---------------------------- */

  function asArr(v) {
    if (Array.isArray(v)) return v;
    return v == null || v === "" ? [] : [v];
  }

  function str(v) {
    if (v == null) return "";
    if (typeof v === "string") return v.trim();
    if (typeof v === "number" || typeof v === "boolean") return String(v);
    return "";
  }

  function pick(o, keys) {
    if (!o || typeof o !== "object") return undefined;
    for (var i = 0; i < keys.length; i++) {
      var v = o[keys[i]];
      if (v != null && v !== "") return v;
    }
    return undefined;
  }

  /* نص من عنصر قد يكون نصاً أو كائناً أو مصفوفة */
  function toText(item) {
    if (item == null) return "";
    if (typeof item === "string" || typeof item === "number") return String(item).trim();
    if (Array.isArray(item)) return item.map(toText).filter(Boolean).join(" ");
    if (typeof item === "object") {
      return str(pick(item, ["text", "body", "content", "t", "label", "title", "name"]));
    }
    return "";
  }

  function joinText(v, sep) {
    return asArr(v).map(toText).filter(Boolean).join(sep || "\n");
  }

  function fetchJSON(url) {
    return fetch(url, { cache: "no-cache" }).then(function (res) {
      if (!res.ok) throw new Error(url + " (HTTP " + res.status + ")");
      return res.json();
    });
  }

  /* تطبيع النص العربي للبحث */
  function normalize(s) {
    return String(s == null ? "" : s)
      .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/ؤ/g, "و")
      .replace(/ئ/g, "ي")
      .replace(/[٠-٩]/g, function (d) { return String("٠١٢٣٤٥٦٧٨٩".indexOf(d)); })
      .toLowerCase();
  }

  /* ---------------------------- تطبيع الدرس ---------------------------- */

  function normCard(c) {
    if (c == null) return null;
    if (typeof c !== "object") {
      var t = toText(c);
      return t ? { title: "", text: t, bullets: [] } : null;
    }
    return {
      title: str(pick(c, ["title", "name", "heading", "head", "h", "term"])),
      text: joinText(pick(c, ["text", "body", "content", "desc", "description", "def", "definition", "d"]), "\n"),
      bullets: asArr(pick(c, ["points", "bullets", "list", "items"])).map(toText).filter(Boolean)
    };
  }

  function normSection(s) {
    if (s == null) return null;
    if (typeof s !== "object") {
      var t = toText(s);
      return t ? { title: "", paragraphs: [t], bullets: [], cards: [] } : null;
    }
    var sec = {
      title: str(pick(s, ["title", "heading", "name", "h", "head"])),
      paragraphs: asArr(pick(s, ["body", "text", "content", "paragraphs", "p", "description"])).map(toText).filter(Boolean),
      bullets: [],
      cards: []
    };
    asArr(pick(s, ["points", "bullets", "list", "items"])).forEach(function (it) {
      if (it != null && typeof it === "object" && !Array.isArray(it)) {
        var card = normCard(it);
        if (card && (card.title || card.text)) sec.cards.push(card);
      } else {
        var tx = toText(it);
        if (tx) sec.bullets.push(tx);
      }
    });
    asArr(s.cards).forEach(function (c) {
      var card = normCard(c);
      if (card && (card.title || card.text || card.bullets.length)) sec.cards.push(card);
    });
    return sec;
  }

  function normComparison(c) {
    if (!c) return null;
    var title = "", headers = [], rows = [];

    if (Array.isArray(c)) {
      if (!c.length) return null;
      if (Array.isArray(c[0])) {
        headers = c[0].map(toText);
        rows = c.slice(1).map(function (r) { return asArr(r).map(toText); });
      } else if (typeof c[0] === "object") {
        headers = Object.keys(c[0]);
        rows = c.map(function (r) { return headers.map(function (h) { return toText(r[h]); }); });
      }
    } else if (typeof c === "object") {
      title = str(pick(c, ["title", "caption", "name"]));
      headers = asArr(pick(c, ["headers", "columns", "cols", "head", "heads"])).map(toText);
      var rawRows = asArr(pick(c, ["rows", "data", "items", "body"]));
      if (!headers.length && rawRows.length && rawRows[0] && typeof rawRows[0] === "object" && !Array.isArray(rawRows[0])) {
        headers = Object.keys(rawRows[0]);
      }
      rows = rawRows.map(function (r) {
        if (Array.isArray(r)) return r.map(toText);
        if (r && typeof r === "object") {
          var hasAll = headers.length && headers.every(function (h) { return r[h] != null; });
          if (hasAll) return headers.map(function (h) { return toText(r[h]); });
          return Object.keys(r).map(function (k) { return toText(r[k]); });
        }
        return [toText(r)];
      });
    } else {
      return null;
    }
    rows = rows.filter(function (r) { return r.some(Boolean); });
    if (!headers.length && !rows.length) return null;
    return { title: title, headers: headers, rows: rows };
  }

  function normPairs(v, kA, kB) {
    /* يقبل مصفوفة كائنات أو كائناً {مفتاح: قيمة} */
    var out = [];
    if (Array.isArray(v)) {
      v.forEach(function (it) {
        if (it && typeof it === "object") {
          var a = toText(pick(it, kA)), b = toText(pick(it, kB));
          if (a || b) out.push([a, b]);
        } else if (typeof it === "string") {
          var m = it.split(/\s*[:：–—-]\s*/);
          out.push([m.shift(), m.join(": ")]);
        }
      });
    } else if (v && typeof v === "object") {
      Object.keys(v).forEach(function (k) { out.push([k, toText(v[k])]); });
    }
    return out;
  }

  var LETTERS = { "a": 0, "b": 1, "c": 2, "d": 3, "e": 4, "f": 5, "أ": 0, "ا": 0, "ب": 1, "ج": 2, "د": 3, "ه": 4, "هـ": 4, "و": 5 };

  function normQuiz(q) {
    if (!q || typeof q !== "object") return null;
    var text = toText(pick(q, ["q", "question", "text", "prompt", "title"]));
    var rawOpts = asArr(pick(q, ["options", "choices", "answers", "opts"]));
    var flaggedCorrect = -1;
    var options = rawOpts.map(function (o, i) {
      if (o && typeof o === "object" && (o.correct === true || o.isCorrect === true)) flaggedCorrect = i;
      return toText(o);
    });
    if (!text || options.length < 2) return null;

    var a = pick(q, ["answer", "correct", "correctIndex", "correctAnswer", "ans", "right", "a"]);
    var idx = flaggedCorrect;
    if (idx < 0 && a != null) {
      if (typeof a === "number") {
        idx = (a >= 0 && a < options.length) ? a : (a === options.length ? a - 1 : -1);
      } else if (typeof a === "string") {
        var s = a.trim();
        if (/^\d+$/.test(s)) {
          var n = parseInt(s, 10);
          idx = (n >= 0 && n < options.length) ? n : (n === options.length ? n - 1 : -1);
        } else {
          var low = s.toLowerCase().replace(/[.)\s]+$/, "");
          if (Object.prototype.hasOwnProperty.call(LETTERS, low) && LETTERS[low] < options.length) {
            idx = LETTERS[low];
          } else {
            var ns = normalize(s);
            for (var i = 0; i < options.length; i++) {
              if (normalize(options[i]) === ns) { idx = i; break; }
            }
          }
        }
      }
    }
    return {
      q: text,
      options: options,
      answer: idx,
      explanation: joinText(pick(q, ["explanation", "why", "reason", "rationale", "reasoning", "exp", "feedback"]), "\n")
    };
  }

  function normalizeLesson(raw, chapter, n) {
    if (raw.id == null || raw.id === "") raw.id = (chapter.id || "ch") + "-" + n;
    var m3 = raw.model3d;
    var modelKey = "";
    if (typeof m3 === "string") modelKey = m3;
    else if (m3 && typeof m3 === "object") modelKey = str(pick(m3, ["key", "id", "name", "model"]));
    else if (m3 === true) modelKey = String(raw.id);

    return {
      id: String(raw.id),
      title: str(raw.title) || ("درس " + n),
      mainIdea: joinText(raw.mainIdea, "\n"),
      goals: asArr(raw.goals).map(toText).filter(Boolean),
      modelKey: modelKey,
      modelTitle: str(raw.modelTitle),
      lab: raw.lab,
      sections: asArr(raw.sections).map(normSection).filter(function (s) {
        return s && (s.title || s.paragraphs.length || s.bullets.length || s.cards.length);
      }),
      comparison: normComparison(raw.comparison),
      examTip: joinText(raw.examTip, "\n"),
      terms: normPairs(raw.terms, ["term", "name", "t", "word", "title"], ["def", "definition", "meaning", "d", "desc", "text"])
        .map(function (p) { return { term: p[0], def: p[1] }; }),
      qa: normPairs(raw.qa, ["q", "question", "ask"], ["a", "answer", "ans", "solution"])
        .map(function (p) { return { q: p[0], a: p[1] }; }),
      quiz: asArr(raw.quiz).map(normQuiz).filter(Boolean)
    };
  }

  /* ----------------------------- التحميل ----------------------------- */

  function build(results) {
    state.chapters = [];
    state.pages = [];
    state.errors = [];
    state.ref = null;

    results.forEach(function (r) {
      if (r.error) { state.errors.push({ file: r.file, message: String(r.error && r.error.message || r.error) }); return; }
      var d = r.data;
      if (d && Array.isArray(d.lessons)) {
        var ci = state.chapters.length;
        state.chapters.push({
          id: d.id != null ? String(d.id) : "ch" + (ci + 1),
          title: str(d.title) || ("الفصل " + (ci + 1)),
          file: r.file,
          lessons: d.lessons.filter(function (l) { return l && typeof l === "object"; })
        });
      } else if (d != null) {
        state.ref = d;   // ref.json بصيغة مرجعية وليست فصلاً
      }
    });

    state.chapters.forEach(function (ch, ci) {
      ch.lessons.forEach(function (lesson, li) {
        var view = normalizeLesson(lesson, ch, li + 1);
        state.pages.push({
          index: state.pages.length,
          chapterIndex: ci,
          chapterId: ch.id,
          chapterTitle: ch.title,
          lesson: lesson,
          view: view
        });
      });
    });
  }

  var loadSeq = 0;

  function load(force) {
    var course = activeCourse();
    if (inflight && !force && course && course.id === state.courseId) return inflight;
    state.loaded = false;
    contentReq = {};
    var seq = ++loadSeq;

    if (course && course.preparing) {
      /* مقرر مُعلن وبياناته لم تصل بعد: حالة «قيد الإعداد» وليست خطأ */
      state.courseId = course.id; state.chapters = []; state.pages = []; state.manifest = null; state.errors = [];
      var prep = new Error("محتوى «" + course.title + "» قيد الإعداد");
      prep.preparing = true; prep.course = course;
      return Promise.reject(prep);
    }
    if (!course || !course.data || !course.data.manifestUrl) {
      return Promise.reject(new Error("لا يوجد مقرر متاح للعرض"));
    }
    state.courseId = course.id;

    /* تحميل أحدث يُلغي نتيجة أي تحميل أقدم (تبديل المقرر أثناء التحميل) */
    function current(v) {
      if (seq !== loadSeq) { var e = new Error("stale"); e.stale = true; throw e; }
      return v;
    }

    inflight = fetchJSON(course.data.manifestUrl).then(current).then(function (manifest) {
      state.manifest = manifest;
      var files = asArr(manifest && manifest.chapterFiles);
      if (!files.length) throw new Error("ملف manifest.json لا يحتوي على المصفوفة chapterFiles");

      return Promise.all(files.map(function (f) {
        return fetchJSON(f).then(
          function (data) { return { file: f, data: data }; },
          function (error) { return { file: f, error: error }; }
        );
      }));
    }).then(current).then(function (results) {
      build(results);
      if (!state.pages.length) {
        var why = state.errors.length ? " — تعذّر تحميل: " + state.errors.map(function (e) { return e.file; }).join("، ") : "";
        throw new Error("لا توجد دروس صالحة للعرض" + why);
      }
      state.loaded = true;
      if (global.BioKSA && typeof global.BioKSA.emit === "function") {
        global.BioKSA.emit("data:ready", { courseId: state.courseId, chapters: state.chapters, pages: state.pages, errors: state.errors });
      }
      return api;
    }).catch(function (err) {
      if (seq === loadSeq) inflight = null;
      throw err;
    });

    return inflight;
  }

  /* ------------------------------ البحث ------------------------------ */

  var STOP = {};
  ("اين اجد ابحث عن ما ماذا كيف هل هو هي هذا هذه في من الي علي و او ثم مع درس موضوع شرح ابي ابغي ابغا وين").split(" ")
    .forEach(function (w) { STOP[w] = 1; });

  function pageFields(p) {
    if (p._fields) return p._fields;
    var v = p.view, f = [];
    function add(label, text, w) {
      text = cleanMarks(text);
      if (text) f.push({ label: label, text: text, norm: normalize(text), w: w });
    }
    add("عنوان الدرس", v.title, 12);
    add("الفصل", p.chapterTitle, 3);
    add("الفكرة الرئيسة", v.mainIdea, 5);
    v.goals.forEach(function (g) { add("الأهداف", g, 3); });
    v.terms.forEach(function (t) { add("مصطلح: " + t.term, t.term + " " + t.def, 7); });
    v.sections.forEach(function (s) {
      if (s.title) add("قسم: " + s.title, s.title, 6);
      s.paragraphs.forEach(function (t) { add(s.title ? "قسم: " + s.title : "الشرح", t, 2); });
      s.bullets.forEach(function (t) { add(s.title ? "قسم: " + s.title : "الشرح", t, 2); });
      s.cards.forEach(function (c) { add("بطاقة: " + (c.title || s.title || ""), (c.title + " " + c.text + " " + c.bullets.join(" ")), 3); });
    });
    if (v.comparison) {
      add("جدول المقارنة", (v.comparison.title + " " + v.comparison.headers.join(" ") + " " +
        v.comparison.rows.map(function (r) { return r.join(" "); }).join(" ")), 2);
    }
    add("تنبيه الاختبار", v.examTip, 2);
    v.qa.forEach(function (x) { add("حلول التقويم", x.q + " " + x.a, 2); });
    p._fields = f;
    return f;
  }

  /* يزيل وسوم [[المصطلح]] من النص المعروض في نتائج البحث */
  function cleanMarks(t) {
    return String(t == null ? "" : t).replace(/\[\[(.*?)\]\]/g, "$1").trim();
  }

  function escHTML(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* خريطة من النص المطبَّع إلى مواضع الحروف في النص الأصلي (لتجاهل التشكيل والتطويل) */
  function normMap(text) {
    var norm = "", map = [];
    for (var i = 0; i < text.length; i++) {
      var n = normalize(text.charAt(i));
      for (var k = 0; k < n.length; k++) { norm += n.charAt(k); map.push(i); }
    }
    return { norm: norm, map: map };
  }

  /* نطاقات التطابق [بداية، نهاية) في النص الأصلي */
  function matchRanges(text, tokens) {
    var nm = normMap(text), ranges = [];
    tokens.forEach(function (vs) {
      vs.forEach(function (v) {
        if (!v) return;
        var from = 0, at;
        while ((at = nm.norm.indexOf(v, from)) !== -1) {
          var s = nm.map[at], e = nm.map[at + v.length - 1] + 1;
          while (e < text.length && !normalize(text.charAt(e))) e++; /* ضمّ التشكيل اللاحق */
          ranges.push([s, e]);
          from = at + v.length;
        }
      });
    });
    ranges.sort(function (a, b) { return a[0] - b[0] || b[1] - a[1]; });
    var out = [];
    ranges.forEach(function (r) {
      var last = out[out.length - 1];
      if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
      else out.push([r[0], r[1]]);
    });
    return out;
  }

  /* مقتطف حول أول تطابق */
  function snippet(text, tokens, len) {
    text = cleanMarks(text);
    len = len || 120;
    if (text.length <= len) return text;
    var r = matchRanges(text, tokens)[0];
    var start = r ? Math.max(0, r[0] - Math.floor(len / 3)) : 0;
    if (start > 0) { var sp = text.indexOf(" ", start); if (sp !== -1 && sp < start + 15) start = sp + 1; }
    var end = Math.min(text.length, start + len);
    return (start > 0 ? "…" : "") + text.slice(start, end).trim() + (end < text.length ? "…" : "");
  }

  /* يعيد HTML آمناً مع تمييز الكلمات المطابقة بوسم <mark> */
  function highlight(text, query) {
    text = String(text == null ? "" : text);
    var tokens = typeof query === "string" ? tokenize(query) : (query || []);
    if (!tokens.length) return escHTML(text);
    var html = "", pos = 0;
    matchRanges(text, tokens).forEach(function (r) {
      html += escHTML(text.slice(pos, r[0])) + '<mark class="ui-hl">' + escHTML(text.slice(r[0], r[1])) + "</mark>";
      pos = r[1];
    });
    return html + escHTML(text.slice(pos));
  }

  function tokenize(query) {
    return normalize(query).split(/[\s،,؟?!.:؛;]+/).filter(function (t) {
      return t.length >= 2 && !STOP[t];
    }).map(function (t) {
      var variants = [t];
      if (t.length > 4 && t.indexOf("ال") === 0) variants.push(t.slice(2));
      if (t.length > 4 && /^[وفبل]ال/.test(t)) variants.push(t.slice(3));
      return variants;
    });
  }

  function search(query, limit) {
    var tokens = tokenize(query);
    if (!tokens.length) return [];
    var out = [];

    state.pages.forEach(function (p) {
      var fields = pageFields(p), score = 0, best = null, bestW = -1, matchedTokens = {};
      fields.forEach(function (fl) {
        var hits = 0;
        tokens.forEach(function (vs, ti) {
          for (var k = 0; k < vs.length; k++) {
            if (fl.norm.indexOf(vs[k]) !== -1) { hits++; matchedTokens[ti] = 1; break; }
          }
        });
        if (hits) {
          score += fl.w * hits;
          var rank = fl.w * hits;
          if (rank > bestW) { bestW = rank; best = fl; }
        }
      });
      var covered = Object.keys(matchedTokens).length;
      if (!covered) return;
      if (covered === tokens.length) score += 12;
      out.push({
        index: p.index,
        score: score,
        title: p.view.title,
        chapterTitle: p.chapterTitle,
        label: best ? best.label : "",
        snippet: best ? snippet(best.text, tokens, 120) : ""
      });
    });

    out.sort(function (a, b) { return b.score - a.score || a.index - b.index; });
    return out.slice(0, limit || 12);
  }

  /* بحث المصطلحات: يعيد المصطلح وتعريفه والدرس الذي ورد فيه */
  function searchTerms(query, limit) {
    var tokens = tokenize(query);
    if (!tokens.length) return [];
    var best = {};
    state.pages.forEach(function (p) {
      p.view.terms.forEach(function (t) {
        var term = cleanMarks(t.term), def = cleanMarks(t.def);
        if (!term) return;
        var nt = normalize(term).trim(), nd = normalize(def), score = 0, all = true;
        tokens.forEach(function (vs) {
          var s = 0;
          vs.forEach(function (v) {
            if (nt === v) s = Math.max(s, 100);
            else if (nt.indexOf(v) === 0) s = Math.max(s, 60);
            else if (nt.indexOf(v) !== -1) s = Math.max(s, 40);
            else if (nd.indexOf(v) !== -1) s = Math.max(s, 8);
          });
          if (!s) all = false;
          score += s;
        });
        if (!score || (tokens.length > 1 && !all && score < 40)) return;
        if (all) score += 10;
        if (!best[nt] || best[nt].score < score) {
          best[nt] = { index: p.index, score: score, term: term, def: def, title: p.view.title, chapterTitle: p.chapterTitle };
        }
      });
    });
    return Object.keys(best).map(function (k) { return best[k]; })
      .sort(function (a, b) { return b.score - a.score || a.term.length - b.term.length || a.index - b.index; })
      .slice(0, limit || 6);
  }

  /* --------------------- محتوى الدروس متعدد الصفحات --------------------- */
  /* ملف لكل فصل (course.book.content[chapterId]) فيه كتل الدروس (blocks) — يُحمَّل عند الحاجة فقط
     ويُلحق بكائن الدرس الخام نفسه (page.lesson.blocks) الذي يستهلكه الكتاب والقارئ */
  var contentReq = {};
  function contentMap() {
    var c = activeCourse();
    return (c && c.book && c.book.content) || null;
  }
  function loadContent(chapterId) {
    var urls = contentMap(), cid = state.courseId;
    if (!urls || !urls[chapterId] || !state.loaded) return Promise.resolve(false);
    var key = cid + "|" + chapterId;
    if (contentReq[key]) return contentReq[key];
    contentReq[key] = fetchJSON(urls[chapterId]).then(function (doc) {
      if (state.courseId !== cid || !doc || !doc.lessons) return false;
      var ch = null;
      state.chapters.forEach(function (c) { if (c.id === chapterId) ch = c; });
      if (!ch) return false;
      var n = 0;
      ch.lessons.forEach(function (raw) {
        var e = doc.lessons[String(raw.id)];
        if (e && Array.isArray(e.blocks) && e.blocks.length) { raw.blocks = e.blocks; n++; }
      });
      return n > 0;
    }, function (err) {
      delete contentReq[key];
      state.errors.push({ file: urls[chapterId], message: String(err && err.message || err) });
      return false;
    });
    return contentReq[key];
  }
  function contentChapters() {
    var urls = contentMap();
    return urls ? Object.keys(urls) : [];
  }

  /* ------------------------------ الواجهة ------------------------------ */

  var api = {
    load: load,
    isLoaded: function () { return state.loaded; },
    getCourseId: function () { return state.courseId; },
    getManifest: function () { return state.manifest; },
    getChapters: function () { return state.chapters; },
    getPages: function () { return state.pages; },
    getRef: function () { return state.ref; },
    getErrors: function () { return state.errors.slice(); },
    findPageIndex: function (lessonId) {
      for (var i = 0; i < state.pages.length; i++) {
        if (String(state.pages[i].lesson.id) === String(lessonId)) return i;
      }
      return -1;
    },
    loadContent: loadContent,
    contentChapters: contentChapters,
    search: search,
    searchTerms: searchTerms,
    highlight: highlight,
    tokenize: tokenize,
    normalize: normalize
  };

  global.BioDataLoader = api;
})(window);
