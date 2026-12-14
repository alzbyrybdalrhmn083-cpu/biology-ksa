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

    registerSim(labId, mountFn) {
      simRegistry.set(labId, mountFn);
    },

    mountSim(labId, containerEl) {
      if (typeof activeSimCleanup === "function") {
        try { activeSimCleanup(); } catch (_) {}
        activeSimCleanup = null;
      }
      if (!containerEl) return false;
      containerEl.innerHTML = "";
      const factory = simRegistry.get(labId);
      if (!factory) return false;
      const cleanup = factory(containerEl, this.getState());
      if (typeof cleanup === "function") activeSimCleanup = cleanup;
      return true;
    }
  };

  window.BioKSA = BioKSA;
})();