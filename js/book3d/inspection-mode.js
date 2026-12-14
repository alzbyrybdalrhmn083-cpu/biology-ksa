/* =====================================================================
 * biology-ksa (محرك مشترك لكل المقررات) — js/book3d/inspection-mode.js
 * «فحص المجسم»: نقر مزدوج (أو نقر مزدوج باللمس) على المجسم يرفعه عن الصفحة ويقرّبه إلى مركز الشاشة
 *  - انتقال بنابض حرج التخميد (SmoothDamp) مع قوس رفع خفيف، قابل للمقاطعة والعكس في أي لحظة
 *  - تعتيم لطيف للكتاب والخلفية بطبقة شاشة كاملة (دون المساس بـ js/background)
 *  - تدوير مداري بقصور ذاتي، تكبير بالعجلة/إصبعين بحدود معقولة، ولوحة مفاتيح (الأسهم، +/-، Esc، E)
 *  - الخروج: Esc، أو نقر مزدوج على فراغ، أو زر «إغلاق» — يعود المجسم إلى وضعه الأصلي على الصفحة بدقة
 *  - لا تتسرب أحداث المؤشر إلى تقليب الصفحات أثناء الفحص
 *  - prefers-reduced-motion: انتقال قصير بلا قوس
 * كل ما يُنشأ هنا (مشهد، أضواء، خامة، هندسة، عناصر DOM، مستمعات) له مسار إتلاف في dispose().
 * ===================================================================== */
(function () {
  'use strict';
  const THREE = window.THREE;

  function create(ctx) {
    const PI = Math.PI, camera = ctx.camera, renderer = ctx.renderer, root = ctx.root;
    const reduce = !!ctx.reduceMotion;

    /* ---- مشهد الفحص: المجسم يُنقل إليه مؤقتاً مع نسخ من الأضواء ---- */
    const iScene = new THREE.Scene(); iScene.fog = ctx.scene.fog;
    const rig = new THREE.Group(); iScene.add(rig);
    const L = ctx.lights, lights = {
      hemi: new THREE.HemisphereLight(), key: new THREE.DirectionalLight(), fill: new THREE.DirectionalLight(), rim: new THREE.DirectionalLight()
    };
    Object.keys(lights).forEach(k => iScene.add(lights[k]));
    const _fillOff = new THREE.Vector3(-2, 3, 0);
    function syncLights() {
      Object.keys(lights).forEach(k => { const a = L[k], b = lights[k]; b.color.copy(a.color); b.intensity = a.intensity; if (b.groundColor && a.groundColor) b.groundColor.copy(a.groundColor); b.position.copy(a.position); });
      /* إضاءة أمامية خفيفة من جهة القارئ حتى يبقى الوجه المقابل مقروءاً */
      lights.fill.position.copy(camera.position).add(_fillOff);
    }

    /* ---- طبقة التعتيم (تدرّج شعاعي: أغمق عند الأطراف) ---- */
    const vcv = document.createElement('canvas'); vcv.width = vcv.height = 256;
    (function () { const x = vcv.getContext('2d'), g = x.createRadialGradient(128, 128, 20, 128, 128, 181); g.addColorStop(0, 'rgba(2,10,8,0.74)'); g.addColorStop(1, 'rgba(2,10,8,0.95)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); })();
    const vTex = new THREE.CanvasTexture(vcv);
    const dimMat = new THREE.MeshBasicMaterial({ map: vTex, transparent: true, opacity: 0, depthTest: false, depthWrite: false });
    dimMat.toneMapped = false;
    const dimGeo = new THREE.PlaneGeometry(2, 2), dimScene = new THREE.Scene(), dimCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    dimScene.add(new THREE.Mesh(dimGeo, dimMat));

    /* ---- الحالة ---- */
    const S = { on: false, want: 0, s: 0, vel: 0, parent: null, zoom: 1, vYaw: 0, vPitch: 0, drag: null, ptrs: new Map(), pinch: 0, lastTap: 0, lastX: 0, lastY: 0, hint: 0 };
    const saved = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), scale: new THREE.Vector3() };
    const home = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), scale: new THREE.Vector3() };
    const userQ = new THREE.Quaternion(), startQ = new THREE.Quaternion();
    const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _ndc = new THREE.Vector3();
    const _ax = new THREE.Vector3(), _ray = new THREE.Raycaster(), _n2 = new THREE.Vector2(), _ctr = new THREE.Vector3();
    const pivot = ctx.pivot;

    /* ---- لوحة أدوات الفحص (RTL، أهداف لمس ≥ 44px، تركيز ظاهر) ---- */
    if (!document.getElementById('bk-insp-css')) {
      const st = document.createElement('style'); st.id = 'bk-insp-css';
      st.textContent =
        '.bk-insp{position:absolute;z-index:6;left:50%;transform:translate(-50%,12px);display:flex;gap:6px;align-items:center;direction:rtl;padding:6px;border-radius:18px;' +
        'background:rgba(8,24,18,0.78);border:1px solid rgba(201,162,75,0.45);box-shadow:0 10px 30px rgba(0,0,0,0.35);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);' +
        'opacity:0;pointer-events:none;transition:opacity .22s ease,transform .22s ease}' +
        '.bk-insp.on{opacity:1;pointer-events:auto;transform:translate(-50%,0)}' +
        '.bk-insp button{min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:0 14px;border-radius:13px;border:1px solid transparent;' +
        'background:transparent;color:#f3ebd8;font:700 14px/1 ' + ctx.font + ';cursor:pointer;transition:background .18s,border-color .18s,color .18s}' +
        '.bk-insp button:hover{background:rgba(201,162,75,0.14)}' +
        '.bk-insp button:focus-visible{outline:2px solid #f3d98b;outline-offset:2px}' +
        '.bk-insp button[aria-pressed="true"],.bk-insp button[aria-checked="true"]{background:rgba(201,162,75,0.2);border-color:rgba(201,162,75,0.7);color:#f6dc92}' +
        '.bk-insp button:disabled{opacity:.4;cursor:not-allowed}' +
        '.bk-insp svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}' +
        '.bk-insp .sep{width:1px;align-self:stretch;margin:6px 2px;background:rgba(243,235,216,0.18)}' +
        '.bk-insp-hint{position:absolute;z-index:6;left:50%;transform:translateX(-50%);direction:rtl;white-space:nowrap;font:600 13px/1.5 ' + ctx.font + ';color:rgba(243,235,216,0.86);' +
        'padding:6px 14px;border-radius:999px;background:rgba(8,24,18,0.6);opacity:0;pointer-events:none;transition:opacity .3s ease}' +
        '.bk-insp-hint.on{opacity:1}' +
        '@media (max-width:560px){.bk-insp button .t{display:none}.bk-insp button{padding:0 12px}.bk-insp-hint{font-size:12px;white-space:normal;width:calc(100% - 32px);text-align:center}}' +
        '@media (prefers-reduced-motion:reduce){.bk-insp,.bk-insp-hint{transition:none}}';
      document.head.appendChild(st);
    }
    const ICO = {
      explode: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v5M12 16v5M3 12h5M16 12h5"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M5 5l2.5 2.5M19 5l-2.5 2.5M5 19l2.5-2.5M19 19l-2.5-2.5"/></svg>',
      labels: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>',
      reset: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>',
      close: '<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>'
    };
    const hud = document.createElement('div'); hud.className = 'bk-insp'; hud.setAttribute('role', 'toolbar'); hud.setAttribute('aria-label', 'أدوات فحص المجسم');
    hud.innerHTML =
      '<button type="button" data-a="explode" aria-pressed="false" title="تفكيك المجسم إلى طبقاته (E)">' + ICO.explode + '<span class="t">تفكيك</span></button>' +
      '<button type="button" data-a="labels" role="switch" aria-checked="true" title="إظهار التسميات (L)">' + ICO.labels + '<span class="t">التسميات</span></button>' +
      '<button type="button" data-a="reset" title="إعادة زاوية النظر">' + ICO.reset + '<span class="t">إعادة الضبط</span></button>' +
      '<span class="sep" aria-hidden="true"></span>' +
      '<button type="button" data-a="close" title="إغلاق الفحص (Esc)" aria-label="إغلاق وضع الفحص">' + ICO.close + '<span class="t">إغلاق</span></button>';
    const hint = document.createElement('div'); hint.className = 'bk-insp-hint'; hint.setAttribute('aria-live', 'polite');
    hint.textContent = 'اسحب للتدوير • العجلة أو إصبعان للتقريب • انقر مرتين على الفراغ أو Esc للخروج';
    root.appendChild(hud); root.appendChild(hint);
    const btn = a => hud.querySelector('[data-a="' + a + '"]');
    const onHud = e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      const a = b.dataset.a;
      if (a === 'close') exit();
      else if (a === 'reset') resetView();
      else if (a === 'explode') ctx.actions.explode();
      else if (a === 'labels') ctx.actions.labels();
      ctx.poke();
    };
    hud.addEventListener('click', onHud);
    function syncHud() {
      const ex = ctx.getExplode && ctx.getExplode();
      const eb = btn('explode'); eb.disabled = !(ex && ex.hasParts); const on = !!(ex && ex.target > 0.5);
      eb.setAttribute('aria-pressed', String(on)); eb.querySelector('.t').textContent = on ? 'تجميع' : 'تفكيك';
      eb.title = on ? 'إعادة تجميع الأجزاء (E)' : 'تفكيك المجسم إلى طبقاته (E)';
      btn('labels').setAttribute('aria-checked', String(!!ctx.labelsOn()));
    }
    function placeHud() {
      const r = ctx.freeRect(); if (!r) return;
      hud.style.top = Math.round(r.y1 - 56) + 'px';
      hint.style.top = Math.round(r.y0 + 6) + 'px';
    }

    /* ---- الدخول والخروج ---- */
    function enter() {
      if (S.on && S.want === 1) return;
      const m = ctx.getModel(); if (!m) return;
      if (!S.on) {
        S.parent = pivot.parent; if (!S.parent) return;
        saved.pos.copy(pivot.position); saved.quat.copy(pivot.quaternion); saved.scale.copy(pivot.scale);
        S.parent.updateMatrixWorld(true);
        rig.attach(pivot);
        startQ.copy(pivot.quaternion); userQ.identity(); S.zoom = 1; S.vYaw = S.vPitch = 0;
        S.on = true; S.s = 0; S.vel = 0; S.hint = 0;
        document.documentElement.classList.add('bk-inspecting');
      }
      S.want = 1; hud.classList.add('on'); hint.classList.add('on'); syncHud(); placeHud();
      ctx.onChange(true);
      setTimeout(() => { if (S.on && S.want === 1) { const c = btn('close'); try { c.focus({ preventScroll: true }); } catch (_) { c.focus(); } } }, 60);
    }
    function exit(instant) {
      if (!S.on) return;
      S.want = 0; hud.classList.remove('on'); hint.classList.remove('on');
      if (hud.contains(document.activeElement)) { try { document.activeElement.blur(); } catch (_) { } }
      ctx.onChange(false);
      if (instant) { S.s = 0; S.vel = 0; finishExit(); }
    }
    function finishExit() {
      if (!S.on) return;
      S.parent.add(pivot);
      pivot.position.copy(saved.pos); pivot.quaternion.copy(saved.quat); pivot.scale.copy(saved.scale);
      S.on = false; S.parent = null; S.ptrs.clear(); S.drag = null;
      document.documentElement.classList.remove('bk-inspecting');
      ctx.onExited && ctx.onExited();
    }
    function resetView() { userQ.identity(); S.zoom = 1; S.vYaw = S.vPitch = 0; }

    /* ---- الوضعيتان: على الصفحة (حيّة) وأمام القارئ ---- */
    function homePose() {
      _m.compose(saved.pos, saved.quat, saved.scale);
      _m2.multiplyMatrices(S.parent.matrixWorld, _m);
      _m2.decompose(home.pos, home.quat, home.scale);
    }
    const ins = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), scale: 1 };
    function inspectPose() {
      const r = ctx.freeRect(), W = root.clientWidth || 1, H = root.clientHeight || 1;
      const rw = r ? r.x1 - r.x0 : W, rh = r ? r.y1 - r.y0 : H;
      /* حجز عمود البطاقات: على الجانبين في الشاشات الواسعة، وعلى جانب واحد (يمين) في الضيقة مع إزاحة المجسم يساراً */
      const res = S.res || 0, one = rw < 560;
      const rwE = res ? (one ? Math.max(rw * 0.5, rw - res) : Math.max(rw * 0.42, rw - 2 * res)) : rw;
      const cx = (r ? (r.x0 + r.x1) / 2 : W / 2) - (one ? (rw - rwE) / 2 : 0), cy = r ? (r.y0 + r.y1) / 2 : H / 2;
      const camDist = camera.position.distanceTo(ctx.look), dI = camDist * 0.62;
      /* شعاع من الكاميرا عبر مركز المساحة الحرة على عمق dI */
      _ndc.set(cx / W * 2 - 1, -(cy / H) * 2 + 1, 0.5).unproject(camera).sub(camera.position).normalize();
      ins.pos.copy(camera.position).addScaledVector(_ndc, dI);
      const tanH = Math.tan(camera.fov * PI / 360), worldPerPx = 2 * dI * tanH / H;
      const rTarget = 0.42 * Math.min(rwE, rh * 1.15) * worldPerPx;
      const rl = Math.max(ctx.modelRadius(), 1e-3);
      ins.scale = rTarget / rl * S.zoom;
      ins.quat.multiplyQuaternions(userQ, startQ);
      /* توسيط مركز الإحاطة (يتغير مع التفكيك) على نقطة الهدف */
      ctx.modelCenter(_ctr).multiplyScalar(ins.scale).applyQuaternion(ins.quat);
      ins.pos.sub(_ctr);
    }

    /* SmoothDamp للتقدم s */
    function damp(target, smoothTime, dt) {
      const omega = 2 / smoothTime, x = omega * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
      const change = S.s - target, temp = (S.vel + omega * change) * dt;
      S.vel = (S.vel - omega * temp) * e; S.s = target + (change + temp) * e;
      if (Math.abs(S.s - target) < 5e-4 && Math.abs(S.vel) < 5e-3) { S.s = target; S.vel = 0; }
    }
    const easeIO = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    function update(dt) {
      if (!S.on) return false;
      damp(S.want, reduce ? 0.07 : 0.3, dt);
      /* قصور ذاتي للتدوير بعد الإفلات */
      if (!S.drag && (Math.abs(S.vYaw) > 1e-4 || Math.abs(S.vPitch) > 1e-4)) { rotateBy(S.vYaw * dt, S.vPitch * dt); const f = Math.exp(-dt * 4.2); S.vYaw *= f; S.vPitch *= f; }
      /* الحجز لعمود البطاقات يتغير بنعومة (إظهار/إخفاء التسميات لا يقفز بالمجسم) */
      const resT = ctx.labelReserve ? ctx.labelReserve() : 0;
      S.res = (S.res == null || S.s <= 0.001) ? resT : S.res + (resT - S.res) * (1 - Math.exp(-dt * 6));
      homePose(); inspectPose();
      const e = easeIO(Math.min(1, Math.max(0, S.s)));
      pivot.position.lerpVectors(home.pos, ins.pos, e);
      if (!reduce) pivot.position.y += Math.sin(PI * e) * 0.35 * (S.want ? 1 : 0.6);
      pivot.quaternion.slerpQuaternions(home.quat, ins.quat, e);
      pivot.scale.copy(home.scale).lerp(_v.setScalar(ins.scale), e);
      dimMat.opacity = 0.86 * e;
      syncLights(); placeHud();
      if (S.want === 0 && S.s <= 0) finishExit();
      return true;
    }
    function rotateBy(yaw, pitch) {
      _ax.set(0, 1, 0).applyQuaternion(camera.quaternion); _q.setFromAxisAngle(_ax, yaw);
      _ax.set(1, 0, 0).applyQuaternion(camera.quaternion); _q2.setFromAxisAngle(_ax, pitch);
      userQ.premultiply(_q).premultiply(_q2);
    }

    /* ---- الرسم: المشهد الأساسي ثم التعتيم ثم المجسم فوقه ---- */
    function render(drawMain) {
      drawMain();
      if (!S.on) return;
      const ac = renderer.autoClear; renderer.autoClear = false;
      if (dimMat.opacity > 0.002) renderer.render(dimScene, dimCam);
      renderer.clearDepth();
      renderer.render(iScene, camera);
      renderer.autoClear = ac;
    }

    /* ---- المؤشر (يُستدعى من مستمعات المسرح؛ يعيد true إن استُهلك الحدث) ---- */
    function hitModel(e) {
      const r = renderer.domElement.getBoundingClientRect();
      _n2.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      _ray.setFromCamera(_n2, camera);
      return _ray.intersectObject(pivot, true).find(h => h.object.isMesh && h.object.visible && !(h.object.userData && h.object.userData.calloutLine)) || null;
    }
    function down(e) {
      if (!S.on || S.want === 0) return false;
      S.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() });
      if (S.ptrs.size === 1) { S.drag = { id: e.pointerId, moved: 0, lt: performance.now() }; S.vYaw = S.vPitch = 0; }
      if (S.ptrs.size === 2) { const a = Array.from(S.ptrs.values()); S.pinch = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); }
      return true;
    }
    function move(e) {
      if (!S.on || S.want === 0) return false;
      const p = S.ptrs.get(e.pointerId); if (!p) return S.on;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (S.ptrs.size === 2) {
        const a = Array.from(S.ptrs.values()), d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
        if (S.pinch) S.zoom = Math.min(2.6, Math.max(0.55, S.zoom * d / S.pinch)); S.pinch = d; if (S.drag) S.drag.moved += 10; return true;
      }
      if (S.drag && S.drag.id === e.pointerId) {
        const k = 0.0085, now = performance.now(), mdt = Math.max((now - S.drag.lt) / 1000, 0.008); S.drag.lt = now;
        rotateBy(dx * k, dy * k); S.drag.moved += Math.abs(dx) + Math.abs(dy);
        S.vYaw += (dx * k / mdt - S.vYaw) * 0.4; S.vPitch += (dy * k / mdt - S.vPitch) * 0.4;
      }
      return true;
    }
    function up(e) {
      if (!S.on) return false;
      const p = S.ptrs.get(e.pointerId); S.ptrs.delete(e.pointerId); if (S.ptrs.size < 2) S.pinch = 0;
      const d = S.drag; if (d && d.id === e.pointerId) {
        S.drag = null;
        if (performance.now() - d.lt > 90) { S.vYaw = S.vPitch = 0; }
        if (d.moved < 6 && e.type === 'pointerup' && p) {
          S.vYaw = S.vPitch = 0;
          const now = performance.now(), dbl = now - S.lastTap < 320 && Math.hypot(e.clientX - S.lastX, e.clientY - S.lastY) < 30;
          S.lastTap = dbl ? 0 : now; S.lastX = e.clientX; S.lastY = e.clientY;
          const h = hitModel(e);
          if (dbl && !h) exit();
          else if (h && ctx.onPartTap) ctx.onPartTap(h.object);
        }
      }
      return true;
    }
    function wheel(e) { if (!S.on || S.want === 0) return false; S.zoom = Math.min(2.6, Math.max(0.55, S.zoom * Math.exp(-e.deltaY * 0.0015))); return true; }
    function key(e) {
      if (!S.on || S.want === 0) return false;
      const t = e.target, tag = t && t.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return false;
      const k = e.key, step = 0.18;
      if (k === 'Escape') exit();
      else if (k === 'ArrowLeft') rotateBy(-step, 0); else if (k === 'ArrowRight') rotateBy(step, 0);
      else if (k === 'ArrowUp') rotateBy(0, -step); else if (k === 'ArrowDown') rotateBy(0, step);
      else if (k === '+' || k === '=') S.zoom = Math.min(2.6, S.zoom * 1.15); else if (k === '-' || k === '_') S.zoom = Math.max(0.55, S.zoom / 1.15);
      else if ((k === 'e' || k === 'E' || k === 'ث') && !e.ctrlKey && !e.metaKey) ctx.actions.explode();
      else return false;
      e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); ctx.poke();
      return true;
    }
    const onKey = e => key(e);
    window.addEventListener('keydown', onKey, true);

    function dispose() {
      exit(true);
      window.removeEventListener('keydown', onKey, true);
      hud.removeEventListener('click', onHud);
      [hud, hint].forEach(n => { if (n.parentNode) n.parentNode.removeChild(n); });
      dimGeo.dispose(); dimMat.dispose(); vTex.dispose();
      Object.keys(lights).forEach(k => { iScene.remove(lights[k]); if (lights[k].dispose) lights[k].dispose(); });
      document.documentElement.classList.remove('bk-inspecting');
    }

    return {
      get on() { return S.on; }, get active() { return S.on && S.want === 1; }, get k() { return S.on ? easeIO(Math.min(1, Math.max(0, S.s))) : 0; },
      animating() { return S.on && (S.s !== S.want || S.vel !== 0 || Math.abs(S.vYaw) > 1e-4 || Math.abs(S.vPitch) > 1e-4 || !!S.drag || S.ptrs.size > 0); },
      enter: enter, exit: exit, update: update, render: render, syncHud: syncHud, hitModel: hitModel,
      down: down, move: move, up: up, wheel: wheel, dispose: dispose
    };
  }

  window.BioInspection = { create: create };
})();
