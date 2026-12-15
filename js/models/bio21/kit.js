/* =====================================================================
 * biology-ksa — js/models/bio21/kit.js
 * النظام المشترك لمجسمات «أحياء ٢-١» (يُحمَّل كسولاً مع أول مجسم يُطلب، لا في الحزمة الأولى)
 *
 * العقد: BioModels21.define(key, meta, build)
 *   meta  = { name, chapter, lesson, sourcePage, alt, explode? }   — explode: مخطط التفكيك (order/axis/gap/fixed/out)
 *   build = (K, B) => { ... }   — K: أدوات المجموعة، B: باني «أحياء ١» (B.part / B.root / B.upd)
 *   داخل build:
 *     const p = K.part(B, 'key', 'الاسم كما في الكتاب', صفحة, 'شرح قصير من الكتاب', [اتجاه], مسافة)
 *       ← جزء مرقّم (١، ٢، …) يظهر رقمه في بطاقة التسمية وفي قائمة الأجزاء
 *     K.lab(p, 'نص التسمية', [نقطة على الجزء], [موضع البطاقة])   ← تسمية بخط إرشادي (تُرقَّم برقم الجزء)
 *     K.views(B, { xray:[...], cutaway:{...}, steps:[...] })    ← أوضاع العرض التعليمية
 *     K.idle(B, t => {...})                                     ← حركة هادئة (تُلغى مع تقليل الحركة)
 * الإضاءة: بيئة الاستوديو المشتركة في المحرك (PMREM) وأضواؤه — لا أضواء خاصة بأي مجسم.
 * الإتلاف: يتولاه المحرك (disposeModel) لكل هندسة وخامة وخريطة؛ InstancedMesh تُتلف هندستها وخامتها بالمسار نفسه.
 * ===================================================================== */
(function () {
  'use strict';
  if (window.BioModels21) return;
  const THREE = window.THREE, S = window.BioStage3D, KT = S.kit;
  const { V3, PI, mat, add, rng, toArabicDigits } = KT;

  /* ---------------- لوحة الألوان العلمية (ترميز أجهزة الجسم والعضيات) ---------------- */
  const PAL = {
    /* أجهزة الحيوان */
    skin: 0xc9a27e, scales: 0x7fa38a, shell: 0xd9c9a3, bone: 0xe8dcc0, cartilage: 0xbfd6d2, muscle: 0xc4565a,
    digestive: 0xe0a24a, liver: 0x8f3b2e, artery: 0xd9363e, vein: 0x3d6fd9, heart: 0xb8323a, blood: 0xc0272d,
    respiratory: 0xf08da0, gill: 0xe0566a, nerve: 0xf4d35e, brain: 0xf2b8c6, notochord: 0xa8e0d0, kidney: 0x9c4a6b,
    reproductive: 0xb48ce0, egg: 0xf3e4c0, yolk: 0xf2b134, fluid: 0x9fd8ff, membrane: 0x7ad7c5, watervasc: 0x4fb3d9,
    feather: 0xe9e3d3, fin: 0xd6b25a, fur: 0x9b7653, eye: 0x1c2733,
    /* النبات */
    epidermis: 0xb6e3a1, cuticle: 0xe6f2b0, mesophyll: 0x3fa34d, chloroplast: 0x2e9e4f, xylem: 0x4a90d9, phloem: 0xe08a3c,
    cambium: 0xd9c44a, cortex: 0xcfe3a8, pith: 0xf0ead0, root: 0xd8c39a, stem: 0x6fa84f, leaf: 0x4caf50, petal: 0xe86a9a,
    sepal: 0x6dbb5a, stamen: 0xf4d35e, pollen: 0xffd84d, pistil: 0x9ccc65, ovule: 0xfff1c9, seedcoat: 0xa0703a,
    endosperm: 0xf7e7b4, embryo: 0xc5e17a, moss: 0x5aa83c, spore: 0xc08a3e, cone: 0x8d5a34, frond: 0x3d8c40,
    /* الخلية والجزيئات */
    plasma: 0x58c4dd, nucleus: 0x8b6cff, nucleolus: 0x3b1f9e, mito: 0xff7a45, er: 0x2ec4b6, golgi: 0xffc233,
    ribosome: 0x0e8f7a, lysosome: 0xd04dff, vacuole: 0x7fb7ff, cellwall: 0x9bd16b, centriole: 0xf2f2f2, cytoskeleton: 0xbfe8ff,
    carbon: 0x404040, hydrogen: 0xf2f2f2, oxygen: 0xe0413a, nitrogen: 0x3f6fe0, phosphate: 0xf29f05, sugar: 0xf2c94c,
    atp: 0xffb627, adp: 0xf4d58d, light: 0xfff3b0, electron: 0x7ef9ff, proton: 0xff6f91, glucose: 0xf2c94c, co2: 0x9aa5b1, o2: 0x7fd3ff, h2o: 0x5bc0eb
  };

  /* ---------------- مستوى الجودة (عدد المقاطع ودقة البكسل يتبعان الشاشة والجهاز) ---------------- */
  function tier() {
    const w = Math.min(window.innerWidth || 1024, window.innerHeight ? Math.max(window.innerWidth, window.innerHeight) : 1024);
    const mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
    return (w < 760 || mem <= 4 || cores <= 4) ? 'low' : 'high';
  }
  const TIER = tier();
  const Q = TIER === 'low' ? 0.6 : 1;           /* مضاعف المقاطع */
  const seg = n => Math.max(6, Math.round(n * Q));
  /* حدود الميزانية لكل مجسم (مثلثات / استدعاءات رسم) — يتحقق منها BioModels21.stats واختبار المتصفح */
  const BUDGET = { low: { tris: 60000, calls: 70 }, high: { tris: 140000, calls: 110 } };

  /* ---------------- ضجيج ناعم للإزاحة العضوية ---------------- */
  function noise3(x, y, z, sd) {
    const s = sd || 0;
    return (Math.sin(x * 1.7 + s) * Math.cos(y * 1.3 + s * 0.7) + Math.sin(y * 2.1 + z * 1.1 + s * 1.3) * 0.6 +
      Math.cos(z * 2.6 + x * 0.9 + s * 0.4) * 0.4) / 2;
  }
  /* إزاحة رؤوس الهندسة على امتداد العمودي ثم تنعيم العموديات (بلا مظهر مضلّع) */
  function organic(geo, amp, freq, seed) {
    if (!amp) { geo.computeVertexNormals(); return geo; }
    geo.computeVertexNormals();
    const a = geo.attributes.position, n = geo.attributes.normal, f = freq || 2.2;
    /* الرؤوس المتطابقة (خياطة UV) تُزاح بالقيمة نفسها لأن الضجيج دالة في الموضع */
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i), y = a.getY(i), z = a.getZ(i), d = noise3(x * f, y * f, z * f, seed || 0) * amp;
      a.setXYZ(i, x + n.getX(i) * d, y + n.getY(i) * d, z + n.getZ(i) * d);
    }
    a.needsUpdate = true; geo.computeVertexNormals(); return geo;
  }

  /* ---------------- خامات: فيزيائية ناعمة مضبوطة للصفحة الداكنة ---------------- */
  function M(color, o) {
    o = Object.assign({ r: 0.42, ei: 0.08 }, o || {});
    /* ألوان اللوحة مكتوبة بفضاء sRGB؛ تحويلها إلى الخطي يحفظ تشبعها بعد ترميز الإخراج sRGB وتعيين الألوان ACES في المحرك */
    const m = mat(new THREE.Color(color).convertSRGBToLinear(), o);
    if (o.flatBump) { m.bumpMap = null; m.bumpScale = 0; }
    if (o.trans) { m.transmission = 0; }   /* r128: الشفافية عبر opacity؛ transmission مكلف فلا يُستعمل */
    if (o.double) m.side = THREE.DoubleSide;
    return m;
  }

  /* ---------------- هندسة عضوية ---------------- */
  /* جسم دوراني من مقطع [r, y] (بيضة، بذرة، حجرة، غلاف عضية، جسم سمكة) */
  function lathe(g, profile, color, o, pos, rot, sc) {
    o = o || {};
    const pts = profile.map(p => new THREE.Vector2(Math.max(0.0001, p[0]), p[1]));
    let geo = new THREE.LatheGeometry(pts, seg(o.seg || 48), o.phiStart || 0, o.phi || PI * 2);
    if (o.amp) organic(geo, o.amp, o.freq, o.seed); else geo.computeVertexNormals();
    return add(g, geo, o.material || M(color, o), pos, rot, sc);
  }
  /* مقطع منحنٍ ناعم: نقاط تحكم [r,y] تُنعَّم بمنحنى Catmull-Rom قبل الدوران */
  function smoothProfile(ctrl, n) {
    const c = new THREE.SplineCurve(ctrl.map(p => new THREE.Vector2(p[0], p[1])));
    return c.getPoints(n || 40).map(v => [v.x, v.y]);
  }
  /* كرة عضوية (خلية، عضية، كتلة) */
  function blob(g, r, color, o, pos, sc) {
    o = o || {};
    const geo = organic(new THREE.SphereGeometry(r, seg(o.w || 40), seg(o.h || 28)), o.amp !== undefined ? o.amp : r * 0.05, o.freq || 2.4 / r, o.seed || 1);
    return add(g, geo, o.material || M(color, o), pos, o.rot || null, sc);
  }
  /* أنبوب على منحنى ناعم، مع استدقاق اختياري (أوعية، قنوات، أنابيب أقدام، قناة هضمية) */
  function vessel(g, pts, r, color, o) {
    o = o || {};
    const cu = new THREE.CatmullRomCurve3(pts.map(p => V3(p[0], p[1], p[2])), !!o.closed, 'centripetal');
    const tubSeg = seg(o.seg || 64), radSeg = seg(o.rad || 12);
    const geo = new THREE.TubeGeometry(cu, tubSeg, r, radSeg, !!o.closed);
    if (o.taper !== undefined) {
      /* استدقاق خطي: نصف القطر يتدرج من r عند البداية إلى r*taper عند النهاية */
      const a = geo.attributes.position, fr = cu.computeFrenetFrames(tubSeg, !!o.closed);
      for (let i = 0; i <= tubSeg; i++) {
        const t = i / tubSeg, k = 1 + (o.taper - 1) * t, P = cu.getPointAt(t);
        for (let j = 0; j <= radSeg; j++) {
          const idx = i * (radSeg + 1) + j; if (idx >= a.count) continue;
          a.setXYZ(idx, P.x + (a.getX(idx) - P.x) * k, P.y + (a.getY(idx) - P.y) * k, P.z + (a.getZ(idx) - P.z) * k);
        }
      }
      void fr; a.needsUpdate = true; geo.computeVertexNormals();
    }
    return add(g, geo, o.material || M(color, o));
  }
  /* صفيحة مشطوفة من شكل ثنائي الأبعاد (ورقة، بتلة، زعنفة، صمام، مقطع عرضي) مع انحناء اختياري */
  function sheet(g, outline, depth, color, o, pos, rot, sc) {
    o = o || {};
    const sh = new THREE.Shape(); outline.forEach((p, i) => i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]));
    if (o.holes) o.holes.forEach(h => { const ph = new THREE.Path(); h.forEach((p, i) => i ? ph.lineTo(p[0], p[1]) : ph.moveTo(p[0], p[1])); sh.holes.push(ph); });
    const bev = o.bevel !== undefined ? o.bevel : depth * 0.45;
    const geo = new THREE.ExtrudeGeometry(sh, { depth: depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev * 0.8, bevelSegments: seg(3), curveSegments: seg(o.curve || 24) });
    geo.translate(0, 0, -depth / 2);
    if (o.bend) {
      /* انحناء لطيف حول المحور الطولي (y): z += bend * x² */
      const a = geo.attributes.position;
      for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) + o.bend * a.getX(i) * a.getX(i) + (o.curl || 0) * a.getY(i) * a.getY(i));
      a.needsUpdate = true;
    }
    geo.computeVertexNormals();
    return add(g, geo, o.material || M(color, Object.assign({ double: true }, o)), pos, rot, sc);
  }
  /* منحنى ناعم مغلق من نقاط تحكم (لحواف الأوراق والبتلات) */
  function smoothOutline(ctrl, n) {
    const c = new THREE.SplineCurve(ctrl.map(p => new THREE.Vector2(p[0], p[1])));
    return c.getPoints(n || 48).map(v => [v.x, v.y]);
  }
  /* تكرارات كثيرة بخامة واحدة واستدعاء رسم واحد (رايبوسومات، أقدام أنبوبية، ثغور، قشور، أقراص) */
  function inst(g, geo, material, list) {
    const im = new THREE.InstancedMesh(geo, material, list.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = V3(1, 1, 1), p = V3(0, 0, 0);
    list.forEach((it, i) => {
      p.set(it.p[0], it.p[1], it.p[2]);
      if (it.q) q.copy(it.q); else { e.set((it.r || [0, 0, 0])[0], (it.r || [0, 0, 0])[1], (it.r || [0, 0, 0])[2]); q.setFromEuler(e); }
      const k = it.s === undefined ? 1 : it.s; if (Array.isArray(k)) s.set(k[0], k[1], k[2]); else s.set(k, k, k);
      m4.compose(p, q, s); im.setMatrixAt(i, m4);
    });
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere && im.computeBoundingSphere();
    g.add(im); return im;
  }
  /* اتجاه (كواترنيون) من المحور y إلى متجه */
  function alignY(dir) { return new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), V3(dir[0], dir[1], dir[2]).normalize()); }

  /* ---------------- الأجزاء المرقّمة والتسميات ---------------- */
  function num(n) { return toArabicDigits(n); }
  function part(B, key, labelAr, sourcePage, desc, dir, dist) {
    const n = B.parts.length + 1;
    const g = B.part(key, num(n) + '. ' + labelAr, desc || '', dir, dist);
    g.userData.n = n; g.userData.labelAr = labelAr; g.userData.sourcePage = sourcePage;
    return g;
  }
  /* تسمية مرقّمة برقم جزئها (النص من الكتاب حرفياً) */
  function lab(g, text, at, pos, o) {
    let p = g; while (p && !(p.userData && p.userData.n)) p = p.parent;
    KT.callout(g, (p ? num(p.userData.n) + ' ' : '') + text, at, pos, o);
  }
  /* أوضاع العرض: xray = مفاتيح الأجزاء الخارجية التي تشف، cutaway = { parts, normal, point }، steps = [{ caption, sourcePage, parts }] */
  function views(B, v) { B.root.userData.views = v; }
  /* حركة هادئة تساعد الفهم فقط؛ تُلغى تماماً مع prefers-reduced-motion */
  function idle(B, fn) {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce) B.upd = fn;
  }

  /* ---------------- قياس الميزانية ---------------- */
  function stats(root) {
    let tris = 0, calls = 0;
    root.traverse(o => {
      if (!o.isMesh || !o.geometry || !o.visible) return;
      const g = o.geometry, n = g.index ? g.index.count / 3 : (g.attributes.position ? g.attributes.position.count / 3 : 0);
      const k = o.isInstancedMesh ? o.count : 1; tris += n * k; calls += 1;
    });
    return { tris: Math.round(tris), calls: calls, tier: TIER, budget: BUDGET[TIER] };
  }

  /* ---------------- التعريف ---------------- */
  const META = {};
  function define(key, meta, build) {
    META[key] = meta;
    /* مخطط التفكيك (اختياري): meta.explode = { order, axis, gap, fixed, out } بصيغة سجل المجسمات نفسها */
    const REG = window.BioModelRegistry;
    if (meta.explode && REG && REG.SPEC) REG.SPEC[key] = Object.assign({}, REG.SPEC[key], { explode: meta.explode });
    S.models[key] = {
      name: meta.name,
      build: B => {
        build(api, B);
        B.root.userData.bio21 = { key: key, meta: meta };
        /* الأغلفة الخارجية (قائمة xray) لا تخفي بطاقات الأعضاء التي تحتها: البطاقة تبقى ظاهرة ونقطتها على العضو */
        const xr = (B.root.userData.views && B.root.userData.views.xray) || [];
        B.parts.forEach(p => { if (xr.indexOf(p.userData.key) >= 0) p.traverse(o => { if (o.isMesh) o.userData.noOcclude = true; }); });
        KT.labelsOnTop(B);
      }
    };
  }

  const api = { THREE, PAL, TIER, Q, seg, M, mat, add, organic, lathe, smoothProfile, blob, vessel, sheet, smoothOutline, inst, alignY, part, lab, views, idle, rng, V3, PI,
    sph: KT.sph, cyl: KT.cyl, tor: KT.tor, cone: KT.cone, tube: KT.tube, link: KT.link, caps: KT.caps, ringMesh: KT.ringMesh };
  window.BioModels21 = { define: define, meta: META, stats: stats, PAL: PAL, BUDGET: BUDGET, TIER: TIER, api: api };
})();
