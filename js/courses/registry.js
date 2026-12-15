/* ==========================================================================
   biology-ksa — js/courses/registry.js
   سجلّ المقررات: المصدر الوحيد لكل ما يخص مقرراً بعينه (العنوان، الغلاف، ألوان
   الكتاب، ملف البيانات، خريطة الفصول، مفاتيح التخزين). المحرك المشترك (الكتاب
   ثلاثي الأبعاد، الغلاف، البوابة، مقرراتي، الخلفيات الحية) يقرأ من المقرر النشط.

   - يُعرَّف كل مقرر في ملف مستقل: js/courses/<id>.js عبر BioCourses.register({...})
   - بيانات المقرر (manifest + ملفات الفصول) لا تُحمَّل إلا عند تفعيله (fetch عند الطلب)
   - المسار: المقرر الافتراضي يبقى على روابطه القديمة كما هي (/#<lessonId>)،
     وأي مقرر آخر يُفتح بـ ?course=<id>#<lessonId>
   - التخزين: مفاتيح المقرر الافتراضي القديمة ثابتة (storage في إعداده)،
     والمقررات الجديدة تُعزل تلقائياً: bioksa:<courseId>:<name>

   إضافة مقرر جديد (مثال: bio2-1):
     1) البيانات: data/<id>/manifest.json + ملفات الفصول بالبنية نفسها لـ data/bio1
     2) الإعداد: js/courses/<id>.js (انسخ bio1.js): id, title, shortTitle, subtitle, desc, code, icon,
        theme, cover (imageUrl + title + ألوان الجلد), book (brand/docTitle), chapters (motif/world/caption),
        assets.chapterImages, data.manifestUrl, available: true — ولا تضع storage (تُعزل المفاتيح تلقائياً)
     3) احذف بطاقته من js/courses/upcoming.js وأضف <script src="js/courses/<id>.js"> في index.html بعد bio1.js
     4) الأغلفة: assets/covers/<id>.png وصور الفصول: assets/chapters/<id>/ch1.png …
     5) شغّل: node tests/course-registry.test.js
     قبل وصول البيانات: available: true + preparing: true يُظهر المقرر ويفتح كتابه بحالة «قيد الإعداد».
   لا تغيّر id أو storage لـ bio1: الطلاب يعتمدون عليهما لحفظ تقدّمهم.

   الواجهة العامة: window.BioCourses
   الحدث: BioKSA.emit('course:change', { course, prevId })
   ========================================================================== */
(function (global) {
  "use strict";

  var QUERY_KEY = "course";
  var courses = Object.create(null);
  var order = [];
  var activeId = null;
  var request = null;   // { id, status: 'ok' | 'not-found' | 'unavailable' | 'default' }

  function freeze(o) {
    if (!o || typeof o !== "object" || Object.isFrozen(o)) return o;
    Object.keys(o).forEach(function (k) { freeze(o[k]); });
    return Object.freeze(o);
  }

  function register(cfg) {
    if (!cfg || typeof cfg.id !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(cfg.id)) {
      throw new Error("[BioCourses] معرّف مقرر غير صالح: " + (cfg && cfg.id));
    }
    if (courses[cfg.id]) throw new Error("[BioCourses] المقرر مسجّل مسبقاً: " + cfg.id);
    if (cfg.available && !cfg.preparing && !(cfg.data && cfg.data.manifestUrl)) {
      throw new Error("[BioCourses] المقرر المتاح يحتاج data.manifestUrl (أو preparing: true حتى تصل بياناته): " + cfg.id);
    }
    var c = freeze(Object.assign({ order: order.length + 1, available: false, chapters: {}, storage: {} }, cfg));
    courses[c.id] = c;
    order.push(c.id);
    order.sort(function (a, b) { return courses[a].order - courses[b].order; });
    return c;
  }

  function get(id) { return id != null && courses[id] ? courses[id] : null; }
  function list() { return order.map(function (id) { return courses[id]; }); }

  function defaultId() {
    for (var i = 0; i < order.length; i++) if (courses[order[i]].isDefault && courses[order[i]].available) return order[i];
    for (var j = 0; j < order.length; j++) if (courses[order[j]].available) return order[j];
    return null;
  }

  function readQuery() {
    try { return new URLSearchParams(global.location.search).get(QUERY_KEY); } catch (e) { return null; }
  }

  /* يُحسم المقرر الأول عند أول قراءة (بعد تسجيل كل ملفات المقررات) */
  function resolveInitial() {
    var q = readQuery(), dflt = defaultId();
    if (q == null || q === "") request = { id: dflt, status: "default" };
    else if (!courses[q]) request = { id: q, status: "not-found" };
    else if (!courses[q].available) request = { id: q, status: "unavailable" };
    else request = { id: q, status: "ok" };
    activeId = request.status === "ok" ? q : dflt;
    syncBus();
  }

  function syncBus() {
    var bk = global.BioKSA;
    if (bk && typeof bk.setState === "function" && activeId) bk.setState({ courseId: activeId });
  }

  function active() {
    if (activeId === null) resolveInitial();
    return get(activeId);
  }

  /* عنوان الصفحة لمقرر: الافتراضي بلا ?course (روابطه القديمة كما هي) */
  function urlFor(id, hash) {
    var u;
    try { u = new URL(global.location.href); } catch (e) { return null; }
    if (id === defaultId()) u.searchParams.delete(QUERY_KEY); else u.searchParams.set(QUERY_KEY, id);
    u.hash = hash ? "#" + encodeURIComponent(hash) : "";
    return u.pathname + u.search + u.hash;
  }

  /* تفعيل مقرر: يعيد false (بلا أي تغيير) إن كان غير موجود أو غير متاح */
  function setActive(id) {
    var c = get(id);
    if (!c || !c.available) return false;
    if (activeId === null) resolveInitial();
    if (id === activeId) return true;
    var prevId = activeId;
    activeId = id;
    request = { id: id, status: "ok" };
    var url = urlFor(id, "");
    if (url) { try { global.history.replaceState(null, "", url); } catch (e) {} }
    syncBus();
    var bk = global.BioKSA;
    if (bk && typeof bk.emit === "function") bk.emit("course:change", { course: c, prevId: prevId });
    return true;
  }

  /* مفتاح تخزين خاص بالمقرر: القديم من إعداده إن وُجد، وإلا مفتاح معزول بمعرّف المقرر */
  function storageKey(name, courseId) {
    var c = courseId ? get(courseId) : active();
    if (!c) return "bioksa:" + name;
    return (c.storage && c.storage[name]) || ("bioksa:" + c.id + ":" + name);
  }

  /* بيانات فصل داخل المقرر (الزخرفة/العالم الحي/التعليق)، مع قيم محايدة لأي فصل غير معرّف */
  var CHAPTER_DEFAULTS = Object.freeze({ motif: 1, world: 1, caption: "" });
  function chapterMeta(chapterId, courseId) {
    var c = courseId ? get(courseId) : active();
    var m = c && c.chapters && c.chapters[String(chapterId == null ? "" : chapterId)];
    return Object.assign({}, CHAPTER_DEFAULTS, (c && c.chapterDefaults) || {}, m || {});
  }

  /* رسالة عربية واضحة لطلب مقرر غير موجود أو غير متاح (null إن كان الطلب سليماً) */
  function requestIssue() {
    if (activeId === null) resolveInitial();
    if (!request || request.status === "ok" || request.status === "default") return null;
    var fallback = get(activeId), id = String(request.id);
    if (request.status === "unavailable") {
      return {
        id: id, status: request.status,
        title: "المقرر «" + get(id).title + "» قيد الإعداد",
        message: "هذا المقرر غير متاح بعد. عرضنا لك " + (fallback ? "«" + fallback.title + "»" : "المقررات المتاحة") + " حتى يكتمل."
      };
    }
    return {
      id: id, status: request.status,
      title: "لم نعثر على هذا المقرر",
      message: "الرابط يشير إلى مقرر غير موجود (" + id + "). عرضنا لك " + (fallback ? "«" + fallback.title + "»" : "المقررات المتاحة") + " بدلاً منه."
    };
  }

  /* إزالة طلب المقرر الخاطئ من الرابط بعد إظهار الرسالة */
  function clearRequestIssue() {
    if (!requestIssue()) return;
    request = { id: activeId, status: "default" };
    var url = urlFor(activeId, global.location.hash.slice(1) ? decodeURIComponent(global.location.hash.slice(1)) : "");
    if (url) { try { global.history.replaceState(null, "", url); } catch (e) {} }
  }

  var api = {
    QUERY_KEY: QUERY_KEY,
    register: register,
    get: get,
    has: function (id) { return !!get(id); },
    list: list,
    defaultId: defaultId,
    active: active,
    activeId: function () { var c = active(); return c ? c.id : null; },
    setActive: setActive,
    urlFor: urlFor,
    storageKey: storageKey,
    chapterMeta: chapterMeta,
    requestIssue: requestIssue,
    clearRequestIssue: clearRequestIssue
  };

  global.BioCourses = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
