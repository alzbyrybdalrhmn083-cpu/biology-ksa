/* =====================================================================
 * biology-ksa (محرك مشترك لكل المقررات) — js/book3d/explode-controller.js
 * العرض المفكك الحقيقي (Exploded View) — بدل «توهج الجزء وشفافية الباقي»
 * مستوحى من Li, Agrawala, Curless & Salesin (SIGGRAPH 2008): رسم بياني للتفكيك يحترم التداخل والطبقات.
 *  - لكل جزء: وضع راحة + اتجاه تفكيك مشتق من البنية:
 *      طبقات متداخلة (قشور) ← تقشير على محور واحد بترتيب الطبقات من الخارج إلى الداخل
 *      زوائد (سوط، أهداب، أرجل…) ← للخارج على امتداد اتصالها بالجسم
 *  - المسافة تُحسب تحليلياً: يُزاح كل جزء على اتجاهه حتى لا يتقاطع صندوقه (AABB) مع أي جزء وُضع قبله
 *    ← لا تداخل بين الأجزاء عند التفكيك الكامل بالبناء.
 *  - قيمة واحدة explode (0→1) مخمّدة حرجياً (SmoothDamp) وقابلة للعكس في منتصف الحركة، مع تتابع من الخارج للداخل.
 *  - خطوط محاور تجميع منقطة رفيعة من موضع الراحة إلى الموضع الحالي.
 * ===================================================================== */
(function () {
  'use strict';
  const THREE = window.THREE;

  function isGuide(o) { return o.isSprite || (o.userData && (o.userData.calloutLine || o.userData.exGuide)); }
  function boxOf(obj, inv, out) {
    out.makeEmpty(); const tb = new THREE.Box3(), m = new THREE.Matrix4();
    obj.traverse(o => {
      if (!o.isMesh || !o.geometry || isGuide(o)) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      tb.copy(o.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld)); out.union(tb);
    });
    return out;
  }
  /* أقل إزاحة t ≥ tMin على الاتجاه d تجعل الصندوق b حراً من كل العوائق (مع هامش gap) */
  function freeT(b, d, obstacles, gap, tMin) {
    const blocked = [];
    obstacles.forEach(o => {
      let lo = -Infinity, hi = Infinity;
      for (let k = 0; k < 3; k++) {
        const ax = k === 0 ? 'x' : k === 1 ? 'y' : 'z', dk = d[ax];
        const a0 = o.min[ax] - gap - b.max[ax], a1 = o.max[ax] + gap - b.min[ax];   // تداخل حين a0 < t·dk < a1
        if (Math.abs(dk) < 1e-9) { if (!(a0 < 0 && 0 < a1)) { lo = 1; hi = 0; break; } continue; }
        let t0 = a0 / dk, t1 = a1 / dk; if (t0 > t1) { const s = t0; t0 = t1; t1 = s; }
        lo = Math.max(lo, t0); hi = Math.min(hi, t1);
      }
      if (lo < hi) blocked.push([lo, hi]);
    });
    blocked.sort((p, q) => p[0] - q[0]);
    let t = tMin;
    for (let i = 0; i < blocked.length; i++) { const bl = blocked[i]; if (bl[1] <= t) continue; if (bl[0] < t + 1e-6) t = bl[1] + 1e-4; else break; }
    /* المرور مرة ثانية لأن القفز قد يُدخل في مجال سابق مرتب */
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < blocked.length; i++) { const bl = blocked[i]; if (t > bl[0] - 1e-6 && t < bl[1]) t = bl[1] + 1e-4; }
    return t;
  }
  function vol(b) { const s = b.getSize(new THREE.Vector3()); return Math.max(s.x, 1e-4) * Math.max(s.y, 1e-4) * Math.max(s.z, 1e-4); }
  function overlapFrac(a, b) {
    const i = a.clone().intersect(b); if (i.isEmpty()) return 0; return vol(i) / Math.min(vol(a), vol(b));
  }

  /**
   * plan(model, spec) — يُحسب مرة واحدة عند بناء المجسم (في فضاء B.root قبل التحجيم)
   * model: { root, parts }
   */
  function plan(model, spec) {
    spec = spec || {};
    const root = model.root, parts = model.parts;
    root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const info = parts.map(p => ({ p: p, key: p.userData.key, box: boxOf(p, inv, new THREE.Box3()), off: new THREE.Vector3(), dir: new THREE.Vector3(), t: 0, rank: 0, kind: 'nested' }));
    const live = info.filter(i => !i.box.isEmpty());
    const all = new THREE.Box3(); live.forEach(i => all.union(i.box));
    const base = [];
    root.children.forEach(ch => { if (parts.indexOf(ch) >= 0 || isGuide(ch)) return; const b = boxOf(ch, inv, new THREE.Box3()); if (!b.isEmpty()) { base.push(b); all.union(b); } });
    const size = all.getSize(new THREE.Vector3()), S = Math.max(size.x, size.y, size.z, 1e-3), ctr = all.getCenter(new THREE.Vector3());
    const gap = (spec.gap != null ? spec.gap : 0.1) * S;
    const out = spec.out || {}, fixed = spec.fixed || [];
    /* المحور: من السجل، وإلا أقصر أبعاد المجسم (التقشير عبر أنحف اتجاه يُبقي التفكيك مضغوطاً) */
    let axis = spec.axis ? new THREE.Vector3().fromArray(spec.axis).normalize() : null;
    if (!axis) axis = size.y <= size.x ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    /* التصنيف: زائدة أم طبقة متداخلة */
    live.forEach(i => {
      if (out[i.key]) { i.kind = 'out'; i.dir.fromArray(out[i.key]).normalize(); return; }
      if (spec.order && spec.order.indexOf(i.key) >= 0) { i.kind = 'nested'; return; }
      const nested = live.some(j => j !== i && overlapFrac(i.box, j.box) > 0.35);
      if (nested) { i.kind = 'nested'; return; }
      i.kind = 'out';
      const c = i.box.getCenter(new THREE.Vector3()).sub(ctr);
      if (c.length() < S * 0.06 && i.p.userData.dir) c.copy(i.p.userData.dir);
      if (c.length() < 1e-5) c.copy(axis);
      i.dir.copy(c.normalize());
    });
    /* ترتيب الطبقات: من السجل، وإلا الأكبر حجماً = الأبعد للخارج */
    const ord = spec.order ? spec.order.slice() : [];
    live.slice().sort((a, b) => vol(b.box) - vol(a.box)).forEach(i => { if (ord.indexOf(i.key) < 0) ord.push(i.key); });
    const rankOf = k => { const r = ord.indexOf(k); return r < 0 ? ord.length : r; };
    live.forEach(i => { i.rank = rankOf(i.key); });
    /* الثوابت: من السجل، وإلا أعمق طبقة متداخلة (القلب) */
    const nestedList = live.filter(i => i.kind === 'nested').sort((a, b) => b.rank - a.rank);   // من الداخل إلى الخارج
    const isFixed = i => fixed.length ? fixed.indexOf(i.key) >= 0 : (nestedList.length > 1 && i === nestedList[0]);
    const placed = base.slice();
    live.filter(isFixed).forEach(i => { i.t = 0; placed.push(i.box.clone()); });
    const tb = new THREE.Box3();
    nestedList.forEach(i => {
      if (isFixed(i)) return;
      i.dir.copy(axis);
      i.t = freeT(i.box, i.dir, placed, gap, S * 0.05);
      tb.copy(i.box).translate(i.off.copy(i.dir).multiplyScalar(i.t)); placed.push(tb.clone());
    });
    live.filter(i => i.kind === 'out').sort((a, b) => a.rank - b.rank).forEach(i => {
      i.t = freeT(i.box, i.dir, placed, gap, S * 0.12);
      tb.copy(i.box).translate(i.off.copy(i.dir).multiplyScalar(i.t)); placed.push(tb.clone());
    });
    const exBox = new THREE.Box3(); placed.forEach(b => exBox.union(b));
    const maxRank = live.reduce((m, i) => Math.max(m, i.rank), 0);
    live.forEach(i => { i.delay = maxRank ? (i.rank / maxRank) * 0.38 : 0; i.home = i.p.position.clone(); i.center = i.box.getCenter(new THREE.Vector3()); });
    return { items: live, restBox: all.clone(), exBox: exBox, moving: live.filter(i => i.t > 1e-6).length };
  }

  /* SmoothDamp (Game Programming Gems 4) — نابض حرج التخميد قابل للمقاطعة */
  function smoothDamp(s, target, smoothTime, dt) {
    const omega = 2 / Math.max(smoothTime, 1e-4), x = omega * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const change = s.v0 - target, temp = (s.vel + omega * change) * dt;
    s.vel = (s.vel - omega * temp) * e; s.v0 = target + (change + temp) * e;
    if (Math.abs(s.v0 - target) < 1e-4 && Math.abs(s.vel) < 1e-3) { s.v0 = target; s.vel = 0; }
    return s.v0;
  }
  const smooth = t => t * t * (3 - 2 * t);

  /**
   * create(model, spec, opts) — متحكم مجسم واحد (يُتلف مع المجسم)
   */
  function create(model, spec, opts) {
    opts = opts || {};
    const P = plan(model, spec);
    const st = { v0: 0, vel: 0, target: 0 };
    /* خطوط محاور التجميع المنقطة: مخزن ثابت الحجم بلا تخصيص في كل إطار */
    const n = P.items.filter(i => i.t > 1e-6).length;
    let guides = null, gPos = null, gDist = null;
    if (n) {
      const geo = new THREE.BufferGeometry();
      gPos = new Float32Array(n * 6); gDist = new Float32Array(n * 2);
      geo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
      geo.setAttribute('lineDistance', new THREE.BufferAttribute(gDist, 1));
      const S = P.restBox.getSize(new THREE.Vector3()).length();
      const m = new THREE.LineDashedMaterial({ color: opts.guideColor || 0xc9a24b, dashSize: S * 0.018, gapSize: S * 0.014, transparent: true, opacity: 0, depthWrite: false });
      guides = new THREE.LineSegments(geo, m); guides.userData.exGuide = true; guides.frustumCulled = false; guides.renderOrder = 2;
      model.root.add(guides);
    }
    const _a = new THREE.Vector3();
    const rR = P.restBox.getSize(new THREE.Vector3()).length() / 2, rE = P.exBox.getSize(new THREE.Vector3()).length() / 2;
    const cR = P.restBox.getCenter(new THREE.Vector3()), cE = P.exBox.getCenter(new THREE.Vector3());
    function apply(E) {
      let gi = 0;
      P.items.forEach(i => {
        const k = smooth(Math.min(1, Math.max(0, (E - i.delay) / (1 - 0.38))));
        i.p.position.copy(i.home).addScaledVector(i.off, k);
        if (gPos && i.t > 1e-6) {
          _a.copy(i.center); gPos[gi * 6] = _a.x; gPos[gi * 6 + 1] = _a.y; gPos[gi * 6 + 2] = _a.z;
          _a.addScaledVector(i.off, k); gPos[gi * 6 + 3] = _a.x; gPos[gi * 6 + 4] = _a.y; gPos[gi * 6 + 5] = _a.z;
          gDist[gi * 2] = 0; gDist[gi * 2 + 1] = i.t * k; gi++;
        }
      });
      if (guides) {
        guides.geometry.attributes.position.needsUpdate = true; guides.geometry.attributes.lineDistance.needsUpdate = true;
        guides.material.opacity = 0.75 * smooth(Math.min(1, E * 1.6)); guides.visible = E > 0.01;
      }
    }
    apply(0);
    return {
      plan: P,
      hasParts: P.moving > 0,
      set(on) { st.target = on ? 1 : 0; },
      get target() { return st.target; },
      get value() { return st.v0; },
      animating() { return st.v0 !== st.target || st.vel !== 0; },
      update(dt, reduced) {
        if (st.v0 === st.target && st.vel === 0) return false;
        smoothDamp(st, st.target, reduced ? 0.06 : 0.32, dt);
        apply(st.v0); return true;
      },
      snap(v) { st.v0 = st.target = v; st.vel = 0; apply(v); },
      /* نصف قطر الإحاطة الحالي (للملاءمة في وضع الفحص) */
      radius() { return rR + (rE - rR) * smooth(st.v0); },
      center(out) { return out.copy(cR).lerp(cE, smooth(st.v0)); },
      dispose() { if (guides) { model.root.remove(guides); guides.geometry.dispose(); guides.material.dispose(); guides = null; } }
    };
  }

  /* للاختبار: هل تتقاطع صناديق الأجزاء عند التفكيك الكامل؟ */
  function intersections(P) {
    let n = 0; const bs = P.items.map(i => i.box.clone().translate(i.off));
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) if (bs[i].intersectsBox(bs[j]) && !bs[i].clone().intersect(bs[j]).getSize(new THREE.Vector3()).toArray().some(v => v < 1e-6)) n++;
    return n;
  }

  window.BioExplode = { create: create, plan: plan, intersections: intersections, smoothDamp: smoothDamp };
})();
