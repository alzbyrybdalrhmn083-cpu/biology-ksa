/* =====================================================================
 * biology-ksa — js/sims/bio22/registry.js
 * سجل تجارب «الأحياء 2-2»: كل درس له تجربة يُسجَّل مصنعه في الناقل بمعرف المقرر،
 * ويُحمَّل ملف فصله (js/sims/bio22/chN.js) مع العدة المشتركة (kit.js) عند أول فتح للدرس فقط.
 *
 * العقد: BioLabs22.define('1-2', (el, K) => cleanup)
 *   el: حاوية فارغة داخل تبويب «التجربة التفاعلية»، K: أدوات js/sims/bio22/kit.js
 *   cleanup: توقف كل حركة ومستمع. ملف يصل بعد مغادرة الدرس لا يُركَّب.
 * ===================================================================== */
(function () {
  'use strict';
  const BK = window.BioKSA; if (!BK) return;
  const COURSE = 'bio2-2', BASE = 'js/sims/bio22/';
  /* الفصل ← دروسه التي لها تجربة */
  const LABS = {
    1: ['1-2'],
    2: ['2-1', '2-2', '2-3'],
    3: ['3-1', '3-2', '3-3'],
    4: ['4-1', '4-2', '4-3'],
    5: ['5-1'],
    6: ['6-1'],
    7: ['7-1', '7-3'],
    8: ['8-2', '8-3'],
    9: ['9-1', '9-2'],
    10: ['10-2', '10-3']
  };
  const defs = {}, loads = {};
  function load(url) {
    if (!loads[url]) loads[url] = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = url; s.async = false; s.onload = res;
      s.onerror = () => { delete loads[url]; s.remove(); rej(new Error('load ' + url)); };
      document.head.appendChild(s);
    });
    return loads[url];
  }
  function factory(ch, id) {
    return el => {
      let gone = false, inner = null;
      const start = () => {
        el.innerHTML = '<div class="lab22-wait" role="status">جارٍ تحميل التجربة…</div>';
        load(BASE + 'kit.js').then(() => load(BASE + 'ch' + ch + '.js')).then(() => {
          if (gone) return;
          el.innerHTML = '';
          if (!defs[id]) throw new Error('lab ' + id + ' is not defined');
          inner = window.BioLabs22.kit.mount(el, defs[id]);
        }).catch(e => {
          if (gone) return;
          console.error('[bio22-labs]', e);
          el.innerHTML = '<div class="ui-empty" role="alert">تعذر تحميل التجربة. <button type="button" class="ui-btn">إعادة المحاولة</button></div>';
          el.querySelector('button').addEventListener('click', start);
        });
      };
      start();
      return () => { gone = true; if (typeof inner === 'function') inner(); inner = null; };
    };
  }
  window.BioLabs22 = { labs: LABS, define: (id, fn) => { defs[id] = fn; }, kit: null };
  Object.keys(LABS).forEach(ch => LABS[ch].forEach(id => BK.registerSim(id, factory(ch, id), COURSE)));
})();
