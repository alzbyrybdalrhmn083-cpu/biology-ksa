/**
 * عقد الربط الموحد لمنصة biology-ksa
 * ثابت — يُمنع تعديله من أي وحدة فرعية (UI / Book3D / Sims)
 */
(() => {
  const listeners = new Map();
  const simRegistry = new Map();
  let activeSimCleanup = null;

  const state = {
    courseId: null,      // يضبطه سجلّ المقررات (js/courses/registry.js) بالمقرر النشط
    theme: "dark",
    pages: [],
    pageIndex: 0,
    lesson: null,
    chapterTitle: ""
  };

  const BioKSA = {
    version: "2.0.0",

    getState() {
      return { ...state };
    },

    setState(patch) {
      Object.assign(state, patch);
    },

    on(event, handler) {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event).add(handler);
      return () => listeners.get(event)?.delete(handler);
    },

    emit(event, payload) {
      const set = listeners.get(event);
      if (!set) return;
      set.forEach((fn) => {
        try { fn(payload); } catch (err) { console.error(`[BioKSA:${event}]`, err); }
      });
    },

    /* التجارب مرتبطة بمقرر: معرّفات الدروس (1-1 …) تتكرر بين المقررات.
       courseId غير المُمرَّر = المقرر الافتراضي (تجارب «أحياء ١» الحالية)،
       والمعرّفات التي تبدأ بـ "__" (مثل __flashcards__) مشتركة بين كل المقررات. */
    simKey(labId, courseId) {
      const id = String(labId);
      if (id.startsWith("__")) return id;
      const C = window.BioCourses;
      const course = courseId || state.courseId || (C && C.defaultId && C.defaultId()) || "";
      return course + ":" + id;
    },

    registerSim(labId, mountFn, courseId) {
      const C = window.BioCourses;
      simRegistry.set(this.simKey(labId, courseId || (C && C.defaultId && C.defaultId())), mountFn);
    },

    mountSim(labId, containerEl) {
      const factory = labId ? simRegistry.get(this.simKey(labId)) : null;
      /* تجربة غير مسجّلة لهذا المقرر: لا نمسّ ما هو معروض (يركّب المستدعي البديل) */
      if (labId && !factory) return false;
      if (typeof activeSimCleanup === "function") {
        try { activeSimCleanup(); } catch (_) {}
        activeSimCleanup = null;
      }
      if (!containerEl) return false;
      containerEl.innerHTML = "";
      if (!factory) return false;
      const cleanup = factory(containerEl, this.getState());
      if (typeof cleanup === "function") activeSimCleanup = cleanup;
      return true;
    }
  };

  window.BioKSA = BioKSA;
})();