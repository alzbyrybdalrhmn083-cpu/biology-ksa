/* =====================================================================
 * biology-ksa (محرك مشترك لكل المقررات) — js/book3d/reading-camera.js
 * «وضعية القراءة»: كاميرا شبه عمودية على الصفحتين (ميل ٢٠° عن عمود الصفحة، عدسة ٣٠°)
 *  - measureFreeRect: المساحة الظاهرة فعلاً من المسرح بعد الشريط العلوي والسفلي واللوحة والحواف الآمنة (notch)
 *  - fit: أصغر مسافة تُظهر الزوايا المطلوبة داخل تلك المساحة + إزاحة مركز الإسقاط لتوسيطها (setViewOffset)
 *  - pxPerUnit: كم بكسل CSS تشغله وحدة واحدة من سطح الصفحة عند هذه الوضعية (لضبط حجم الخط العربي)
 * أبحاث القراءة: الميل حتى ±٦٠° لا يغيّر زمن القراءة (Grossman 2007)؛ نختار ٢٠° لنبقى بعيداً جداً عن العتبة.
 * ===================================================================== */
(function () {
  'use strict';
  const THREE = window.THREE;
  const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _v = new THREE.Vector3(), _p = new THREE.Vector3();

  let probe = null;
  function safeInsets() {
    if (!probe) {
      probe = document.createElement('div');
      probe.setAttribute('aria-hidden', 'true');
      probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;' +
        'padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
      document.body.appendChild(probe);
    }
    const cs = getComputedStyle(probe);
    return { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
  }
  function shown(el) {
    if (!el || el.hidden) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false;
    return !el.classList.contains('is-hidden');
  }
  /* المستطيل الحر داخل جذر المسرح (بإحداثيات CSS نسبةً للجذر) */
  function measureFreeRect(root, margin) {
    const rb = root.getBoundingClientRect(), W = rb.width, H = rb.height, m = margin == null ? 12 : margin, s = safeInsets();
    let x0 = s.l, y0 = s.t, x1 = W - s.r, y1 = H - s.b;
    const top = document.getElementById('ui-topbar'), pager = document.getElementById('ui-pager'), panel = document.getElementById('ui-panel');
    if (shown(top)) y0 = Math.max(y0, top.getBoundingClientRect().bottom - rb.top);
    if (shown(pager)) y1 = Math.min(y1, pager.getBoundingClientRect().top - rb.top);
    /* شريط التنقل العائم (أعلى الشاشة في الحاسوب، فوق شريط الصفحات في الجوال) */
    const fnav = document.getElementById('prtl-floating-nav');
    if (shown(fnav)) { const f = fnav.getBoundingClientRect(); if (f.height > 0 && f.height < H * 0.3) { if (f.top - rb.top > H / 2) y1 = Math.min(y1, f.top - rb.top); else y0 = Math.max(y0, f.bottom - rb.top); } }
    /* اللوحة المصغّرة (is-min) لا تحجز مساحة: تبقى منها أيقونة صغيرة فقط */
    if (shown(panel) && !panel.classList.contains('is-min') && panel.getBoundingClientRect().height > 60) {
      const p = panel.getBoundingClientRect();
      const narrow = p.width > W * 0.6;
      if (narrow) { if (p.top - rb.top > H / 2) y1 = Math.min(y1, p.top - rb.top); }   /* الجوال: اللوحة في الأسفل */
      else if (p.left - rb.left < W / 2) x0 = Math.max(x0, p.right - rb.left); /* الحاسوب: اللوحة يساراً */
      else x1 = Math.min(x1, p.left - rb.left);
    }
    x0 += m; y0 += m; x1 -= m; y1 -= m;
    if (x1 - x0 < 120) { x0 = m; x1 = W - m; }
    if (y1 - y0 < 120) { y0 = m; y1 = H - m; }
    return { x0: x0, y0: y0, x1: x1, y1: y1, W: W, H: H };
  }

  /* إسقاط نقطة بكاميرا افتراضية (موضع + اتجاه) دون تعديل الكاميرا الحقيقية */
  function basis(dirToCam) {
    _f.copy(dirToCam).multiplyScalar(-1).normalize();                 // اتجاه النظر
    _r.crossVectors(_f, THREE.Object3D.DefaultUp); if (_r.lengthSq() < 1e-8) _r.set(1, 0, 0); _r.normalize();
    _u.crossVectors(_r, _f).normalize();
  }
  function projectPx(pt, camPos, tanH, aspect, W, H, out) {
    _v.subVectors(pt, camPos);
    const z = _v.dot(_f), x = _v.dot(_r), y = _v.dot(_u);
    out.x = (x / (z * tanH * aspect) * 0.5 + 0.5) * W;
    out.y = (-y / (z * tanH) * 0.5 + 0.5) * H;
    return out;
  }
  /**
   * fit({ fov, W, H, rect, corners:[Vector3], look:Vector3, dirToCam:Vector3, margin })
   * النتيجة: { dist, offX, offY } — offX/offY لـ camera.setViewOffset(W,H,offX,offY,W,H)
   */
  function fit(o) {
    const tanH = Math.tan(o.fov * Math.PI / 360), aspect = o.W / o.H, rw = Math.max(o.rect.x1 - o.rect.x0, 40), rh = Math.max(o.rect.y1 - o.rect.y0, 40);
    basis(o.dirToCam);
    let d = o.start || 12; const q = { x: 0, y: 0 };
    let bx0 = 0, by0 = 0, bx1 = 0, by1 = 0;
    for (let it = 0; it < 8; it++) {
      _p.copy(o.look).addScaledVector(o.dirToCam, d);
      bx0 = by0 = Infinity; bx1 = by1 = -Infinity;
      for (let i = 0; i < o.corners.length; i++) { projectPx(o.corners[i], _p, tanH, aspect, o.W, o.H, q); bx0 = Math.min(bx0, q.x); bx1 = Math.max(bx1, q.x); by0 = Math.min(by0, q.y); by1 = Math.max(by1, q.y); }
      const s = Math.max((bx1 - bx0) / rw, (by1 - by0) / rh);
      if (Math.abs(s - 1) < 0.002) break;
      d *= 1 + (s - 1) * 0.92;
    }
    const cx = (o.rect.x0 + o.rect.x1) / 2, cy = (o.rect.y0 + o.rect.y1) / 2;
    return { dist: d, offX: (bx0 + bx1) / 2 - cx, offY: (by0 + by1) / 2 - cy };
  }
  /* بكسلات CSS لكل وحدة على سطح أفقي عند نقطة معينة (متوسط المحورين لتعويض الميل) */
  function pxPerUnit(o, at, dist) {
    const tanH = Math.tan(o.fov * Math.PI / 360), aspect = o.W / o.H; basis(o.dirToCam);
    _p.copy(o.look).addScaledVector(o.dirToCam, dist);
    const a = projectPx(at, _p, tanH, aspect, o.W, o.H, { x: 0, y: 0 });
    const bx = projectPx(_v.copy(at).add(new THREE.Vector3(0.5, 0, 0)), _p, tanH, aspect, o.W, o.H, { x: 0, y: 0 });
    const bz = projectPx(new THREE.Vector3(at.x, at.y, at.z + 0.5), _p, tanH, aspect, o.W, o.H, { x: 0, y: 0 });
    return { x: Math.hypot(bx.x - a.x, bx.y - a.y) * 2, z: Math.hypot(bz.x - a.x, bz.y - a.y) * 2 };
  }

  window.BioReadingCamera = { measureFreeRect: measureFreeRect, fit: fit, pxPerUnit: pxPerUnit, safeInsets: safeInsets };
})();
