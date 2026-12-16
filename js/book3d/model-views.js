/* =====================================================================
 * biology-ksa — js/book3d/model-views.js
 * أوضاع العرض التعليمية لمجسمات «أحياء ٢-١» (js/models/bio21/):
 *   - الأشعة (x-ray): تشف الأغلفة الخارجية فتظهر الأعضاء الداخلية
 *   - المقطع (cutaway): قص بمستوى (clippingPlanes + localClippingEnabled)
 *   - الخطوات (steps): خطوة بخطوة للعمليات مع تعليق عربي من الكتاب ورقم الصفحة
 *   - إبراز الجزء المختار من قائمة الأجزاء وتأطيره داخل وضع الفحص
 * لا يعمل إلا إذا حمل المجسم root.userData.views (مجسمات «أحياء ١» لا تحمله فلا يتغير سلوكها).
 * لا أضواء ولا خامات جديدة: يعدّل الشفافية والتوهج والقص على خامات المجسم نفسها ثم يعيدها.
 * ===================================================================== */
(function () {
  'use strict';
  const BK = window.BioKSA; if (!BK || !window.THREE) return;
  const THREE = window.THREE, AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const DEBUG_MEM = /[?&]debug=[^&]*mem/.test(location.search);
  const st = { key: '', xray: false, cut: false, step: -1, active: 'all', bar: null, plane: new THREE.Plane(), _n: new THREE.Vector3(), _p: new THREE.Vector3() };

  const S3 = () => window.BioStage3D || {};
  const model = () => { const s = S3().state; return s && s.model ? s.model : null; };
  const views = () => { const m = model(); return m && m.root.userData.views ? m.root.userData.views : null; };
  const poke = () => { const f = S3().poke; if (f) f(); };
  const partKey = p => p.userData.key;
  function eachMat(p, f) { p.traverse(o => { if (o.isMesh && o.material && !(o.userData && o.userData.calloutLine)) (Array.isArray(o.material) ? o.material : [o.material]).forEach(mt => f(mt, o)); }); }

  /* ---------- الشفافية والتوهج: حساب واحد يجمع الأوضاع كلها ---------- */
  function applyLook() {
    const m = model(), v = views(); if (!m || !v) return;
    const xr = st.xray ? (v.xray || []) : [];
    const stepObj = st.step >= 0 && v.steps ? v.steps[st.step] : null;
    const focus = stepObj ? (stepObj.parts || []) : (st.active !== 'all' ? [st.active] : []);
    const hidden = stepObj && stepObj.hide ? stepObj.hide : [];
    m.parts.forEach(p => {
      const k = partKey(p), isX = xr.indexOf(k) >= 0, isF = focus.indexOf(k) >= 0, dim = focus.length && !isF;
      /* الأجزاء المذكورة في show لأي خطوة لا تظهر إلا في خطواتها؛ hide يخفي جزءاً في خطوته */
      const managed = stepObj && v.steps.some(s => (s.show || []).indexOf(k) >= 0);
      p.visible = !stepObj || ((!managed || (stepObj.show || []).indexOf(k) >= 0) && hidden.indexOf(k) < 0);
      eachMat(p, mt => {
        const u = mt.userData; if (u.mvOp === undefined) { u.mvOp = mt.opacity; u.mvEI = mt.emissiveIntensity || 0; u.mvDW = mt.depthWrite; }
        let op = u.mvOp; if (isX) op = Math.min(op, 0.16); if (dim) op = Math.min(op, isX ? 0.08 : 0.22);
        mt.opacity = op; mt.transparent = op < 0.995; mt.depthWrite = op > 0.9 ? u.mvDW : false;
        if (mt.emissiveIntensity !== undefined) mt.emissiveIntensity = isF ? Math.max(u.mvEI, 0.32) : u.mvEI;
      });
    });
    poke();
  }
  function restoreLook(m) {
    if (!m) return;
    m.parts.forEach(p => { p.visible = true; eachMat(p, mt => { const u = mt.userData; if (u.mvOp === undefined) return; mt.opacity = u.mvOp; mt.transparent = u.mvOp < 0.995; mt.depthWrite = u.mvDW; if (mt.emissiveIntensity !== undefined) mt.emissiveIntensity = u.mvEI; }); });
  }

  /* ---------- المقطع: مستوى قص ثابت بالنسبة للمجسم (يتبع دورانه وتكبيره) ---------- */
  function cutHook(renderer, scene, camera, geo, mtl) {
    const m = model(), c = views() && views().cutaway; if (!m || !c) return;
    const n = c.normal || [0, 0, -1], pt = c.point || [0, 0, 0];
    st._n.set(n[0], n[1], n[2]).transformDirection(m.root.matrixWorld);
    st._p.set(pt[0], pt[1], pt[2]).applyMatrix4(m.root.matrixWorld);
    st.plane.setFromNormalAndCoplanarPoint(st._n, st._p);
  }
  function setCut(on) {
    const m = model(), v = views(); if (!m || !v || !v.cutaway) return;
    st.cut = !!on; const R = S3().renderer; if (R) R.localClippingEnabled = true;
    const keys = v.cutaway.parts || m.parts.map(partKey);
    m.parts.forEach(p => {
      if (keys.indexOf(partKey(p)) < 0) return;
      p.traverse(o => {
        if (!o.isMesh || !o.material || (o.userData && o.userData.calloutLine)) return;
        if (st.cut) { if (!o.userData.mvCut) { o.userData.mvCut = { obr: o.onBeforeRender }; o.onBeforeRender = cutHook; } }
        else if (o.userData.mvCut) { o.onBeforeRender = o.userData.mvCut.obr; delete o.userData.mvCut; }
      });
      eachMat(p, mt => {
        const u = mt.userData;
        if (st.cut) { if (u.mvSide === undefined) u.mvSide = mt.side; mt.clippingPlanes = [st.plane]; mt.side = THREE.DoubleSide; }
        else { mt.clippingPlanes = null; if (u.mvSide !== undefined) { mt.side = u.mvSide; delete u.mvSide; } }
        mt.needsUpdate = true;
      });
    });
    poke();
  }

  /* ---------- التأطير: مركز الجزء المختار يصبح مركز الفحص ---------- */
  function setFocus(k) {
    const m = model(); if (!m) return;
    const p = k && k !== 'all' ? m.parts.find(q => partKey(q) === k) : null;
    if (!p) { delete m.root.userData.focusCenter; delete m.root.userData.focusRadius; poke(); return; }
    m.fit.updateWorldMatrix(true, true);
    const box = new THREE.Box3(), tb = new THREE.Box3(), inv = new THREE.Matrix4().copy(m.fit.matrixWorld).invert();
    p.traverse(o => { if (o.isMesh && o.geometry && !(o.userData && o.userData.calloutLine)) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); tb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).applyMatrix4(inv); box.union(tb); } });
    if (box.isEmpty()) return;
    m.root.userData.focusCenter = box.getCenter(new THREE.Vector3());
    /* لا يُكبَّر الجزء الصغير أكثر من ٢٫٢ ضعف حتى يبقى سياقه ظاهراً */
    const whole = (m.ex ? m.ex.radius() : m.size.length() / 2);
    m.root.userData.focusRadius = Math.max(box.getSize(new THREE.Vector3()).length() / 2, whole / 2.2);
    poke();
  }

  /* ---------- الشريط في لوحة المجسم ---------- */
  function btn(label, act, pressed) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ui-btn mv-btn'; b.dataset.mv = act; b.textContent = label;
    if (pressed !== undefined) b.setAttribute('aria-pressed', String(!!pressed)); return b;
  }
  function removeBar() { if (st.bar && st.bar.parentNode) st.bar.parentNode.removeChild(st.bar); st.bar = null; }
  function buildBar() {
    removeBar();
    const v = views(), m = model(), pane = document.getElementById('ui-pane-model'), parts = document.getElementById('ui-model-parts');
    if (!v || !m || !pane || !parts) return;
    const meta = (m.root.userData.bio21 || {}).meta || {};
    const bar = document.createElement('div'); bar.className = 'mv-bar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'أوضاع عرض المجسم');
    const row = document.createElement('div'); row.className = 'mv-row';
    if (v.xray && v.xray.length) row.appendChild(btn('أشعة', 'xray', st.xray));
    if (v.cutaway) row.appendChild(btn('مقطع', 'cut', st.cut));
    if (v.steps && v.steps.length) row.appendChild(btn('خطوة بخطوة', 'steps', st.step >= 0));
    if (row.children.length) bar.appendChild(row);
    if (v.steps && v.steps.length) {
      const sp = document.createElement('div'); sp.className = 'mv-steps'; sp.hidden = st.step < 0; sp.setAttribute('aria-live', 'polite');
      sp.innerHTML = '<div class="mv-step-nav"><button type="button" class="ui-btn" data-mv="next" aria-label="الخطوة التالية">التالي ›</button><span class="mv-count"></span><button type="button" class="ui-btn" data-mv="prev" aria-label="الخطوة السابقة">‹ السابق</button></div><p class="mv-caption"></p>';
      bar.appendChild(sp);
    }
    if (meta.alt) { const a = document.createElement('p'); a.className = 'mv-alt'; a.textContent = meta.alt + (meta.sourcePage ? ' (ص ' + AR(meta.sourcePage) + ')' : ''); bar.appendChild(a); }
    if (!bar.children.length) return;
    parts.parentNode.insertBefore(bar, parts); st.bar = bar; syncSteps();
  }
  function syncSteps() {
    const v = views(); if (!st.bar || !v || !v.steps) return;
    const sp = st.bar.querySelector('.mv-steps'); if (!sp) return;
    sp.hidden = st.step < 0;
    const sb = st.bar.querySelector('[data-mv="steps"]'); if (sb) sb.setAttribute('aria-pressed', String(st.step >= 0));
    if (st.step < 0) return;
    const s = v.steps[st.step];
    sp.querySelector('.mv-count').textContent = AR(st.step + 1) + ' / ' + AR(v.steps.length);
    sp.querySelector('.mv-caption').textContent = s.caption + (s.sourcePage ? ' (ص ' + AR(s.sourcePage) + ')' : '');
    sp.querySelector('[data-mv="prev"]').disabled = st.step === 0;
    sp.querySelector('[data-mv="next"]').disabled = st.step === v.steps.length - 1;
  }
  function goStep(i) {
    const v = views(); if (!v || !v.steps) return;
    st.step = i < 0 ? -1 : Math.max(0, Math.min(v.steps.length - 1, i));
    if (typeof v.onStep === 'function') { try { v.onStep(st.step); } catch (e) { console.error('[model-views]', e); } }
    syncSteps(); applyLook();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.mv-bar [data-mv]'); if (!b) return;
    const a = b.dataset.mv;
    if (a === 'xray') { st.xray = !st.xray; b.setAttribute('aria-pressed', String(st.xray)); applyLook(); }
    else if (a === 'cut') { setCut(!st.cut); b.setAttribute('aria-pressed', String(st.cut)); }
    else if (a === 'steps') goStep(st.step >= 0 ? -1 : 0);
    else if (a === 'next') goStep(st.step + 1);
    else if (a === 'prev') goStep(st.step - 1);
  });

  /* ---------- ربط بأحداث المحرك ---------- */
  function reset(prevModel) { st.xray = false; st.cut = false; st.step = -1; st.active = 'all'; if (prevModel) restoreLook(prevModel); }
  let lastModel = null;
  BK.on('model:loading', () => {
    removeBar();
    const parts = document.getElementById('ui-model-parts'); if (!parts) return;
    const sk = document.createElement('div'); sk.className = 'mv-bar mv-loading'; sk.setAttribute('role', 'status'); sk.textContent = 'جارٍ تحميل المجسم…';
    parts.parentNode.insertBefore(sk, parts); st.bar = sk;
  });
  BK.on('model:parts-ready', p => {
    const m = model();
    if (m !== lastModel) { reset(null); lastModel = m; }
    if (!p || !p.modelKey || !views()) { removeBar(); st.key = ''; return; }
    if (st.key !== p.modelKey || !st.bar) { st.key = p.modelKey; buildBar(); }
    if (DEBUG_MEM && window.BioModels21 && m) {
      const R = S3().renderer, s = window.BioModels21.stats(m.root);
      console.info('[m3d]', p.modelKey, JSON.stringify({ tris: s.tris, calls: s.calls, tier: s.tier, budget: s.budget, mem: R ? R.info.memory : null }));
    }
  });
  BK.on('model:state', s => {
    if (!s || !views()) return;
    const a = s.activePart || 'all';
    if (a !== st.active) { st.active = a; setFocus(s.inspect ? a : 'all'); applyLook(); }
    else if (s.inspect !== st.insp) setFocus(s.inspect ? a : 'all');
    st.insp = s.inspect;
  });
  /* إعادة الضبط من زر «إعادة الضبط» تعيد الأوضاع كذلك */
  BK.on('model:command', c => {
    if (!c || c.action !== 'reset' || !views()) return;
    if (st.cut) setCut(false); st.xray = false; st.step = -1; st.active = 'all'; setFocus('all');
    const v = views(); if (v && typeof v.onStep === 'function') { try { v.onStep(-1); } catch (_) { } }
    applyLook(); buildBar();
  });
})();
