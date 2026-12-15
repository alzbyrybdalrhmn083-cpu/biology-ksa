/* =====================================================================
 * biology-ksa — js/models/bio21/ch1.js
 * مجسمات الفصل ١ من «أحياء ٢-١» (شوكيات الجلد واللافقاريات الحبلية)
 *   b21_1_1  قنفذ البحر: التركيب الداخلي والجهاز الوعائي المائي (الشكل 1-3، ص ١٤)
 *   b21_1_2  السهيم: الصفات الرئيسة للحبليات (الشكل 1-17، ص ٢٤؛ والشكل 1-16، ص ٢٣)
 * كل تسمية منقولة حرفيا من الكتاب مع صفحتها. يحمل كسولا عبر registry.js.
 * ===================================================================== */
(function () {
  'use strict';
  const D = window.BioModels21.define;
  /* مخطط التفكيك (meta.explode): الغلاف يقشر إلى الأعلى، والأعضاء الداخلية تبقى في أماكنها، وبعض الزوائد تسحب للخارج */
  const EX1 = { order: ['spines', 'test'], axis: [0, 1, 0], gap: 0.06,
      fixed: ['madre', 'stone', 'ring', 'radial', 'ampulla', 'feet', 'stomach', 'intestine', 'nerve'], out: { lantern: [0, -1, 0] } };
  const EX2 = { order: ['skin', 'muscle'], axis: [0, 1, 0], gap: 0.06,
      fixed: ['nerve', 'noto', 'mouth', 'gill', 'intestine', 'anus'], out: { tentacles: [-1, 0, 0], tail: [1, 0, 0], thyroid: [0, -1, 0] } };

  /* ---------- أدوات هندسية مشتركة لهذا الفصل ---------- */
  /* أنبوب على منحنى ناعم بنصف قطر متغير f(t) (يستدق من الطرفين أو من طرف واحد) */
  function tubeGeo(K, pts, r, f, segs, rad) {
    const THREE = K.THREE, n = K.seg(segs || 64), m = K.seg(rad || 12);
    const cu = new THREE.CatmullRomCurve3(pts.map(p => K.V3(p[0], p[1], p[2])), false, 'centripetal');
    const geo = new THREE.TubeGeometry(cu, n, r, m, false);
    if (f) {
      const a = geo.attributes.position;
      for (let i = 0; i <= n; i++) {
        const t = i / n, k = f(t), P = cu.getPointAt(t);
        for (let j = 0; j <= m; j++) {
          const idx = i * (m + 1) + j; if (idx >= a.count) continue;
          a.setXYZ(idx, P.x + (a.getX(idx) - P.x) * k, P.y + (a.getY(idx) - P.y) * k, P.z + (a.getZ(idx) - P.z) * k);
        }
      }
      a.needsUpdate = true;
    }
    geo.computeVertexNormals();
    return geo;
  }
  /* خامة بلا توهج ذاتي تقريبا حتى تبقى ألوان اللوحة مشبعة تحت إضاءة الاستوديو */
  const MM = (K, c, o) => K.M(c, Object.assign({ ei: 0.03, r: 0.5, m: 0.22 }, o || {}));
  /* استدقاق ناعم من الطرفين */
  const bothEnds = (lo, p) => t => lo + (1 - lo) * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), p || 0.5);
  /* قيمة مستكملة من مقطع [r, y] مرتب تصاعديا حسب y */
  function rAt(prof, y) {
    if (y <= prof[0][1]) return prof[0][0];
    for (let i = 1; i < prof.length; i++) if (prof[i][1] >= y) {
      const a = prof[i - 1], b = prof[i], u = (y - a[1]) / Math.max(1e-6, b[1] - a[1]);
      return a[0] + (b[0] - a[0]) * u;
    }
    return prof[prof.length - 1][0];
  }

  /* =================================================================
   * 1-1 قنفذ البحر — الشكل 1-3 (ص ١٤) والجهاز الوعائي المائي (ص ١٥)
   * ================================================================= */
  D('b21_1_1', {
    name: 'التركيب الداخلي لقنفذ البحر', chapter: 1, lesson: '1-1', sourcePage: 14, explode: EX1,
    alt: 'مجسم لقنفذ البحر تظهر فيه القشرة والأشواك والأقدام الأنبوبية والجهاز الوعائي المائي من المصفاة إلى القناة الحجرية فالقناة الحلقية فالقنوات الشعاعية، ومصباح أرسطو والقناة الهضمية والحلقة العصبية.'
  }, (K, B) => {
    const THREE = K.THREE, PAL = K.PAL, PI = Math.PI, R = K.rng(31);
    /* مقطع القشرة: سطح فموي مسطح في الأسفل (الفم) وقبة ظهرية في الأعلى (الشرج والمصفاة) */
    const prof = K.smoothProfile([[0.24, -0.6], [0.52, -0.63], [0.88, -0.5], [1.08, -0.2], [1.1, 0.12], [0.96, 0.45], [0.64, 0.68], [0.28, 0.78], [0.1, 0.8]], 72);
    const N = prof.length - 1;
    /* نقطة على القشرة عند الكسر t (0 الفم ← 1 القمة) والزاوية phi، مزاحة إلى الداخل بمقدار off */
    function surf(t, phi, off) {
      const f = Math.min(N - 1e-4, Math.max(0, t * N)), i = Math.floor(f), u = f - i;
      const a = prof[i], b = prof[Math.min(N, i + 1)];
      const r = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u;
      let nr = b[1] - a[1], ny = -(b[0] - a[0]); const L = Math.hypot(nr, ny) || 1; nr /= L; ny /= L;
      const c = Math.cos(phi), s = Math.sin(phi), o = off || 0;
      return { p: [(r - nr * o) * c, y - ny * o, (r - nr * o) * s], n: [nr * c, ny, nr * s], r: r };
    }
    const AMB = [0, 1, 2, 3, 4].map(k => PI / 2 + PI / 5 + k * 2 * PI / 5);   /* خمسة صفوف للأقدام الأنبوبية (تناظر خماسي) */
    const rotY = phi => [0, PI / 2 - phi, 0];                        /* يدير منحنى مرسوما عند phi=PI/2 إلى phi */

    /* ١ القشرة */
    const test = K.part(B, 'test', 'القشرة', 14, 'الهيكل الداخلي -الذي يسمى في هذه الحالة القشرة- مصنوع من صفائح صلبة من كربونات الكالسيوم، تحمي الأعضاء الداخلية لقنفذ البحر.', [0, 0.25, -1], 1.0);
    K.lathe(test, prof, PAL.fur, { seg: 72, amp: 0.012, freq: 9, seed: 3, r: 0.55, ei: 0.02, double: true });
    K.lab(test, 'القشرة', surf(0.72, PI * 0.78, 0).p, [-2.1, 1.05, 0.4]);

    /* ٢ الشوكة (أشواك متحركة على القشرة، تترك صفوف الأقدام الأنبوبية) */
    const spines = K.part(B, 'spines', 'الشوكة', 14, 'الأشواك المتحركة تحمي قنفذ البحر وتساعده على الحركة.', [0, 0.3, -1], 1.55);
    const spGeo = new THREE.ConeGeometry(0.022, 1, K.seg(8), 1); spGeo.translate(0, 0.5, 0);
    const spList = [], rings = K.seg(27);
    for (let j = 0; j < rings; j++) {
      const t = 0.07 + 0.86 * (j + 0.5) / rings, s0 = surf(t, 0, 0), cnt = Math.round(K.seg(42) * s0.r);
      for (let i = 0; i < cnt; i++) {
        const phi = (i + (j % 2) * 0.5 + (R() - 0.5) * 0.3) / cnt * 2 * PI;
        if (AMB.some(a => { let d = Math.abs(((phi - a) % (2 * PI) + 3 * PI) % (2 * PI) - PI); return d * s0.r < 0.09; })) continue;
        const s = surf(t, phi, -0.005), eq = 1 - Math.abs(t - 0.45) * 1.3;
        const dir = [s.n[0] + (R() - 0.5) * 0.3, s.n[1] + (R() - 0.5) * 0.3 + 0.05, s.n[2] + (R() - 0.5) * 0.3];
        spList.push({ p: s.p, q: K.alignY(dir), s: [1, 0.26 + 0.3 * Math.max(0, eq) + R() * 0.08, 1] });
      }
    }
    K.inst(spines, spGeo, MM(K, PAL.lysosome, { r: 0.35, ei: 0.12 }), spList);
    const spTip = spList[Math.floor(spList.length * 0.55)];
    K.lab(spines, 'الشوكة', spTip.p, [2.2, 0.9, 0.4]);

    /* ٣ المصفاة (فتحة الجهاز الوعائي المائي في القمة) */
    const PM = PI / 2 + 0.2;
    const madre = K.part(B, 'madre', 'المصفاة', 14, 'يمر الماء إلى الجسم عبر المصفاة، وبعدها يمر إلى قناة حلقية، حيث يتوزع إلى الأقدام الأنبوبية.', [0, 1, 0.2], 0.9);
    const mp = surf(0.9, PM, -0.012);
    K.blob(madre, 0.085, PAL.watervasc, { amp: 0.014, freq: 38, seed: 5, ei: 0.25, rot: [0.5 * Math.sin(PM), 0, -0.5 * Math.cos(PM)] }, mp.p, [1, 0.32, 1]);
    K.lab(madre, 'المصفاة', mp.p, [1.6, 1.45, 0.4]);

    /* ٤ القناة الحجرية: من المصفاة نزولا بجانب المريء إلى القناة الحلقية */
    const stone = K.part(B, 'stone', 'القناة الحجرية', 14, 'يندفع الماء في اتجاه المصفاة، وينتقل عبر قناة حجرية إلى القناة الحلقية.', [0.4, 1, 0.3], 0.5);
    const mi = surf(0.9, PM, 0.06).p, cP = Math.cos(PM), sP = Math.sin(PM);
    K.add(stone, tubeGeo(K, [mp.p, mi, [0.2 * cP, 0.42, 0.2 * sP], [0.13 * cP, 0.1, 0.13 * sP], [0.12 * cP, -0.12, 0.12 * sP], [0.14 * cP, -0.21, 0.14 * sP]], 0.022, t => 1 - 0.2 * t, 56, 10), MM(K, PAL.watervasc, { ei: 0.2 }));
    K.lab(stone, 'القناة الحجرية', [0.13 * cP, 0.1, 0.13 * sP], [2.2, 0.45, 0.4]);

    /* ٥ القناة الحلقية (حول المريء فوق مصباح أرسطو) */
    const ring = K.part(B, 'ring', 'القناة الحلقية', 14, 'ينتقل الماء عبر قناة حجرية إلى القناة الحلقية، ثم إلى قناة شعاعية.', [0, -0.3, 1], 0.6);
    K.add(ring, new THREE.TorusGeometry(0.15, 0.026, K.seg(10), K.seg(40)), MM(K, PAL.watervasc, { ei: 0.2 }), [0, -0.22, 0], [PI / 2, 0, 0]);
    K.lab(ring, 'القناة الحلقية', [0, -0.22, 0.15], [-2.2, -0.55, 0.4]);

    /* ٦ قناة شعاعية: خمس قنوات تصعد على الجدار الداخلي للقشرة (هندسة واحدة مكررة بتناظر خماسي) */
    const radial = K.part(B, 'radial', 'قناة شعاعية', 14, 'قناة تتفرع من القناة الحلقية، وينتهي الماء فيها إلى القدم الأنبوبية.', [0, 0, 1], 0.35);
    const rPts = [[0, -0.22, 0.15], [0, -0.32, 0.27]];
    for (let i = 0; i <= 9; i++) rPts.push(surf(0.08 + 0.84 * i / 9, PI / 2, 0.075).p);
    const rGeo = tubeGeo(K, rPts, 0.019, t => 1 - 0.45 * t, 90, 8);
    const rMat = MM(K, PAL.watervasc, { ei: 0.2 });
    K.inst(radial, rGeo, rMat, AMB.map(a => ({ p: [0, 0, 0], r: rotY(a) })));
    K.lab(radial, 'قناة شعاعية', surf(0.55, PI / 2, 0.075).p, [2.25, 0.0, 0.4]);

    /* ٧ و٨ الحويصلات العضلية والأقدام الأنبوبية (صفان لكل قناة شعاعية) */
    const amp = K.part(B, 'ampulla', 'حويصلات عضلية', 15, 'يوجد على نهاية الطرف الداخلي للقدم الأنبوبية كيس عضلي يسمى الحويصلات العضلية؛ عندما تنقبض يندفع الماء إلى القدم الأنبوبية فتتمدد.', [0.5, 0, 1], 0.6);
    const feet = K.part(B, 'feet', 'أقدام أنبوبية', 15, 'أنابيب صغيرة وعضلية تمتلئ بالسائل، وتنتهي بممص قرصي يشبه الفنجان يستعمل في الحركة وجمع الغذاء والتنفس.', [0, 0.2, 1], 0.95);
    const ftGeo = new THREE.LatheGeometry(K.smoothProfile([[0.013, 0], [0.012, 0.12], [0.011, 0.18], [0.024, 0.2], [0.03, 0.212], [0.001, 0.218]], 7).map(p => new THREE.Vector2(Math.max(0.0005, p[0]), p[1])), K.seg(8));
    ftGeo.computeVertexNormals();
    const amGeo = new THREE.SphereGeometry(0.034, K.seg(12), K.seg(9));
    const ftBase = [], amBase = [], rowsT = K.seg(14);
    AMB.forEach(a => [-1, 1].forEach(sd => {
      for (let i = 0; i < rowsT; i++) {
        const t = 0.1 + 0.8 * (i + 0.5) / rowsT, s0 = surf(t, a, 0), phi = a + sd * 0.055 / s0.r;
        const s = surf(t, phi, -0.004), sIn = surf(t, a + sd * 0.07 / s0.r, 0.12);
        ftBase.push({ p: s.p, q: K.alignY([s.n[0], s.n[1] + 0.05, s.n[2]]), L: 0.85 + R() * 0.3 });
        amBase.push({ p: sIn.p, q: K.alignY(s.n), k: 0.9 + R() * 0.2 });
      }
    }));
    const ftIM = K.inst(feet, ftGeo, MM(K, PAL.membrane, { ei: 0.14 }), ftBase.map(f => ({ p: f.p, q: f.q, s: [1, f.L, 1] })));
    const amIM = K.inst(amp, amGeo, MM(K, PAL.fluid, { ei: 0.18 }), amBase.map(f => ({ p: f.p, q: f.q, s: [f.k * 0.8, f.k * 1.35, f.k * 0.8] })));
    K.lab(amp, 'حويصلات عضلية', amBase[Math.floor(rowsT * 0.35)].p, [-2.2, 0.0, 0.4]);
    K.lab(feet, 'أقدام أنبوبية', ftBase[Math.floor(rowsT * 0.6)].p, [-2.2, 0.5, 0.4]);
    /* تمدد الأقدام حين تنقبض الحويصلات (يستعمل في خطوة بخطوة) */
    const m4 = new THREE.Matrix4(), v = new THREE.Vector3();
    function pump(on) {
      ftBase.forEach((f, i) => { m4.compose(v.set(f.p[0], f.p[1], f.p[2]), f.q, new THREE.Vector3(on ? 1.15 : 1, f.L * (on ? 1.9 : 1), on ? 1.15 : 1)); ftIM.setMatrixAt(i, m4); });
      amBase.forEach((f, i) => { const k = f.k * (on ? 0.55 : 1); m4.compose(v.set(f.p[0], f.p[1], f.p[2]), f.q, new THREE.Vector3(k * 0.8, k * 1.35, k * 0.8)); amIM.setMatrixAt(i, m4); });
      ftIM.instanceMatrix.needsUpdate = true; amIM.instanceMatrix.needsUpdate = true;
    }

    /* ٩ مصباح أرسطو: خمس صفائح تشبه الأسنان تحيط بالفم */
    const lant = K.part(B, 'lantern', 'مصباح أرسطو', 14, 'تركيب خماسي الصفائح للفم يسمى مصباح أرسطو، يكشط به قنفذ البحر الطحالب؛ تخيل أن هذه الصفائح تشبه الأسنان التي تتحرك.', [0, -1, 0.3], 0.85);
    const jawGeo = new THREE.LatheGeometry(K.smoothProfile([[0.001, 0.19], [0.06, 0.17], [0.078, 0.08], [0.062, -0.06], [0.03, -0.15], [0.001, -0.19]], 22).map(p => new THREE.Vector2(p[0], p[1])), K.seg(14));
    K.organic(jawGeo, 0.006, 20, 2);
    const lantMat = MM(K, PAL.bone, { r: 0.35, ei: 0.1 });
    K.inst(lant, jawGeo, lantMat, AMB.map(a => ({ p: [0.1 * Math.cos(a + PI / 5), -0.41, 0.1 * Math.sin(a + PI / 5)], q: K.alignY([0.32 * Math.cos(a + PI / 5), 1, 0.32 * Math.sin(a + PI / 5)]), s: [1, 1, 0.8] })));
    const toothGeo = new THREE.ConeGeometry(0.026, 0.17, K.seg(8));
    K.inst(lant, toothGeo, lantMat, AMB.map(a => ({ p: [0.05 * Math.cos(a + PI / 5), -0.61, 0.05 * Math.sin(a + PI / 5)], q: K.alignY([-0.3 * Math.cos(a + PI / 5), -1, -0.3 * Math.sin(a + PI / 5)]) })));
    K.lab(lant, 'مصباح أرسطو', [0.1, -0.45, 0.12], [-2.1, -1.05, 0.4]);

    /* ١٠ المعدة (يصعد إليها المريء من الفم ثم تلتف حول محيط الجسم) */
    const stom = K.part(B, 'stomach', 'المعدة', 14, 'يمر الغذاء من الفم إلى المريء ويتحرك إلى المعدة ثم يدخل إلى الأمعاء.', [-1, -0.2, 0.4], 0.55);
    const P0 = 0.25, sPts = [[0, -0.22, 0], [0, -0.08, 0], [0.06, -0.02, 0.05], [0.35, -0.2, 0.22]];
    for (let i = 0; i <= 30; i++) {
      const ph = P0 + i / 30 * 1.82 * PI, w = Math.sin(5 * ph);
      sPts.push([(0.74 + 0.05 * w) * Math.cos(ph), -0.3 + 0.06 * Math.sin(5 * ph + 1.2), (0.74 + 0.05 * w) * Math.sin(ph)]);
    }
    K.add(stom, tubeGeo(K, sPts, 0.068, t => t < 0.12 ? 0.42 + 0.58 * (t / 0.12) * (t / 0.12) : 1, 200, 14), MM(K, PAL.digestive, { r: 0.38, ei: 0.1 }));
    K.lab(stom, 'المعدة', sPts[12], [2.2, -0.5, 0.4]);

    /* ١١ الأمعاء (تكمل المعدة وتلتف في الاتجاه المعاكس ثم تصعد إلى الشرج في القمة) */
    const gut = K.part(B, 'intestine', 'الأمعاء', 14, 'يدخل الغذاء إلى الأمعاء، ويخرج الغذاء غير المهضوم عن طريق الشرج.', [0.6, 0.9, 0.3], 0.55);
    const end = sPts[sPts.length - 1], PE = P0 + 1.82 * PI, gPts = [end];
    for (let i = 1; i <= 28; i++) {
      const ph = PE - i / 28 * 1.7 * PI, w = Math.sin(5 * ph + 0.6), k = Math.min(1, i / 4);
      gPts.push([(0.7 + 0.04 * w) * Math.cos(ph), -0.3 * (1 - k) + (0.24 + 0.06 * Math.sin(5 * ph)) * k, (0.7 + 0.04 * w) * Math.sin(ph)]);
    }
    gPts.push([0.3, 0.5, 0.1], [0.06, 0.72, 0.02], [0, 0.82, 0]);
    K.add(gut, tubeGeo(K, gPts, 0.056, t => t > 0.88 ? 1 - 0.5 * (t - 0.88) / 0.12 : 1, 200, 14), MM(K, PAL.digestive, { r: 0.36, ei: 0.18 }));
    K.lab(gut, 'الأمعاء', gPts[9], [1.9, -1.0, 0.4]);

    /* ١٢ الحلقة العصبية حول الفم وخمسة حبال عصبية على طول القنوات الشعاعية */
    const nerve = K.part(B, 'nerve', 'الحلقة العصبية', 14, 'تنسق الحلقة العصبية وصول الرسائل الحسية واستجابة الجسم لها. وعموما هناك حلقة عصبية تحيط بالفم مع تفرعات للحبال العصبية تتصل مع مناطق الجسم الأخرى جميعها.', [0, -1, 0.7], 0.5);
    const nMat = MM(K, PAL.nerve, { ei: 0.3 });
    K.add(nerve, new THREE.TorusGeometry(0.2, 0.017, K.seg(8), K.seg(40)), nMat, [0, -0.53, 0], [PI / 2, 0, 0]);
    const nPts = [[0, -0.53, 0.2], [0, -0.56, 0.34]];
    for (let i = 0; i <= 9; i++) nPts.push(surf(0.07 + 0.83 * i / 9, PI / 2 + 0.03, 0.035).p);
    K.inst(nerve, tubeGeo(K, nPts, 0.011, t => 1 - 0.4 * t, 80, 6), nMat, AMB.map(a => ({ p: [0, 0, 0], r: rotY(a) })));
    K.lab(nerve, 'الحلقة العصبية', [0.2 * Math.cos(0.4), -0.53, 0.2 * Math.sin(0.4)], [1.6, -1.45, 0.4]);

    B.root.rotation.x = -0.12;
    K.views(B, {
      xray: ['test', 'spines'],
      cutaway: { parts: ['test', 'spines', 'feet'], normal: [0, 0, -1], point: [0, 0, 0.02] },
      steps: [
        { caption: 'للجهاز الوعائي المائي فتحة تسمى المصفاة، يندفع الماء في اتجاهها.', sourcePage: 15, parts: ['madre'] },
        { caption: 'ينتقل الماء عبر قناة حجرية إلى القناة الحلقية.', sourcePage: 15, parts: ['stone', 'ring'] },
        { caption: 'ثم ينتقل إلى قناة شعاعية لينتهي في القدم الأنبوبية.', sourcePage: 15, parts: ['radial', 'feet'] },
        { caption: 'عندما تنقبض الحويصلات العضلية يندفع الماء إلى القدم الأنبوبية فتتمدد.', sourcePage: 15, parts: ['ampulla', 'feet'] },
        { caption: 'يمر الغذاء من الفم إلى المريء ويتحرك إلى المعدة ثم يدخل إلى الأمعاء.', sourcePage: 14, parts: ['lantern', 'stomach', 'intestine'] }
      ],
      onStep: i => pump(i === 3)
    });
  });

  /* =================================================================
   * 1-2 السهيم — الشكل 1-17 (ص ٢٤) مع الصفات الأربع في الشكل 1-16 (ص ٢٣)
   * المحور الطولي x (الرأس عند -x والذيل عند +x)، الجهة الظهرية +y
   * ================================================================= */
  D('b21_1_2', {
    name: 'السهيم: الصفات الرئيسة للحبليات', chapter: 1, lesson: '1-2', sourcePage: 24, explode: EX2,
    alt: 'مجسم للسهيم بجلد شفاف تظهر فيه الصفات الرئيسة للحبليات: حبل عصبي ظهري أنبوبي، وحبل ظهري، وشقوق خيشومية، وذيل خلف شرجي، مع اللوامس والفم والغدة الدرقية والأمعاء والشرج والعضلات.'
  }, (K, B) => {
    const THREE = K.THREE, PAL = K.PAL, PI = Math.PI;
    /* مقطع الجسم [نصف الارتفاع، الموضع على الطول]: مدبب من الطرفين يشبه جسم السمكة */
    const H = 1.6;
    const body = K.smoothProfile([[0.001, -1.55], [0.07, -1.42], [0.14, -1.18], [0.19, -0.75], [0.2, -0.2], [0.18, 0.4], [0.13, 0.95], [0.06, 1.35], [0.001, 1.58]].map(p => [p[0] * H, p[1]]), 80);
    const r = x => rAt(body, x);
    const BODY_ROT = [0, 0, -PI / 2], ZS = 0.42;     /* الجسم مضغوط جانبيا */

    /* ١ الجلد (طبقة واحدة شفافة) مع زعنفة ظهرية رقيقة */
    const skin = K.part(B, 'skin', 'الجلد', 24, 'يفتقر السهيم إلى الألوان في جلده، ويتكون الجلد من طبقة واحدة من الخلايا شفافة اللون، ويمكن مشاهدة حركة مرور الماء داخل الجسم.', [0, 0.15, -1], 0.4);
    K.lathe(skin, body, PAL.skin, { seg: 56, op: 0.34, ei: 0.12, r: 0.3, double: true }, [0, 0, 0], BODY_ROT, [1, 1, ZS]);
    const fin = [];
    for (let i = 0; i <= 24; i++) { const x = -1.15 + 2.1 * i / 24; fin.push([x, r(x) - 0.01]); }
    for (let i = 24; i >= 0; i--) { const x = -1.15 + 2.1 * i / 24; fin.push([x, r(x) + 0.07 * Math.sin(PI * i / 24) + 0.004]); }
    K.sheet(skin, fin, 0.008, PAL.skin, { op: 0.4, ei: 0.12, bevel: 0.003, curve: 12 });
    K.lab(skin, 'الجلد', [0.2, r(0.2) * 0.86, r(0.2) * ZS * 0.5], [1.3, 1.15, 0.3]);

    /* ٢ عضلات: قطع عضلية على شكل (>) على جانبي الجسم */
    const mus = K.part(B, 'muscle', 'عضلات', 24, 'يمكنك مشاهدة القطع العضلية، وهي شبيهة بالقطع العضلية في اللافقاريات، وتمكن السهيم من السباحة بحركة مماثلة لحركة السمكة.', [0, 0, 1], 0.45);
    const chev = new THREE.Shape(), A = 0.1, W = 0.026;
    [[-A, 1], [0, 0], [-A, -1], [-A + W, -1], [W, 0], [-A + W, 1]].forEach((p, i) => i ? chev.lineTo(p[0], p[1]) : chev.moveTo(p[0], p[1]));
    const cGeo = new THREE.ExtrudeGeometry(chev, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.008, bevelSegments: 2, curveSegments: 4 });
    cGeo.translate(0, 0, -0.015);
    { const a = cGeo.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) - 0.2 * a.getY(i) * a.getY(i)); a.needsUpdate = true; cGeo.computeVertexNormals(); }
    const mList = [], side = [];
    for (let x = -1.2; x <= 1.32; x += 0.062) {
      const h = r(x);
      side.push({ p: [x, 0, -0.42 * h * ZS * 2], r: [PI, 0, 0], s: [1, 0.86 * h, h * ZS * 2] });   /* الجانب البعيد أولا */
      mList.push({ p: [x, 0, 0.42 * h * ZS * 2], r: [0, 0, 0], s: [1, 0.86 * h, h * ZS * 2] });
    }
    K.inst(mus, cGeo, MM(K, PAL.muscle, { op: 0.55, ei: 0.14, r: 0.4 }), side.concat(mList));
    K.lab(mus, 'عضلات', [0.62, 0.02, 0.42 * r(0.62) * ZS * 2], [2.0, 0.75, 0.3]);

    /* ٣ حبل عصبي ظهري أنبوبي (فوق الحبل الظهري، ينتفخ طرفه الأمامي قليلا) */
    const nerve = K.part(B, 'nerve', 'حبل عصبي ظهري أنبوبي', 24, 'في الحبليات يوجد الحبل العصبي الظهري الأنبوبي فوق الجهاز الهضمي، ويتخذ شكل أنبوب أجوف.', [0, 1, 0], 0.45);
    const nPts = []; for (let i = 0; i <= 14; i++) { const x = -1.3 + 2.68 * i / 14; nPts.push([x, 0.6 * r(x), 0]); }
    K.add(nerve, tubeGeo(K, nPts, 0.032, t => (t < 0.06 ? 1.15 : 0.9) * (0.3 + 0.7 * Math.pow(Math.sin(PI * Math.min(1, t * 0.55 + 0.45)), 0.6)), 120, 12), MM(K, PAL.nerve, { ei: 0.28 }));
    K.lab(nerve, 'حبل عصبي ظهري أنبوبي', nPts[4], [-1.0, 1.2, 0.3]);

    /* ٤ حبل ظهري (مرن يشبه الخيط ويمتد على طول الجسم تحت الحبل العصبي) */
    const noto = K.part(B, 'noto', 'حبل ظهري', 23, 'الحبل الظهري مرن، وشكله يشبه الخيط، ويمتد على طول الجسم، ويوجد تحت الحبل العصبي الظهري الأنبوبي.', [0, 1, 0], 0.22);
    const oPts = []; for (let i = 0; i <= 14; i++) { const x = -1.46 + 2.95 * i / 14; oPts.push([x, 0.28 * r(x), 0]); }
    K.add(noto, tubeGeo(K, oPts, 0.05, bothEnds(0.18, 0.35), 120, 14), MM(K, PAL.notochord, { ei: 0.16, r: 0.3 }));
    K.lab(noto, 'حبل ظهري', oPts[10], [0.3, 1.2, 0.3]);

    /* ٥ لوامس حول الفم */
    const tent = K.part(B, 'tentacles', 'لوامس', 24, 'لا أعضاء حس في السهيم إلا مستقبلات الضوء ولوامس حسية صغيرة قرب الفم.', [-1, -0.2, 0], 0.3);
    const mq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 2.25)), MP = K.V3(-1.37, -0.12, 0);
    const axis = K.V3(0, 1, 0).applyQuaternion(mq);
    const tGeo = tubeGeo(K, [[0, 0, 0], [0.012, 0.06, 0], [0.03, 0.12, 0], [0.026, 0.17, 0]], 0.009, t => 1 - 0.6 * t, 16, 6);
    const tList = [];
    for (let i = 0; i < 13; i++) {
      const th = i / 13 * 2 * PI, loc = K.V3(0.062 * Math.cos(th), 0.07, 0.062 * Math.sin(th) * 0.8).applyQuaternion(mq).add(MP);
      const out = loc.clone().sub(MP).sub(axis.clone().multiplyScalar(loc.clone().sub(MP).dot(axis))).normalize();
      const d = axis.clone().multiplyScalar(1).add(out.multiplyScalar(0.75));
      tList.push({ p: [loc.x, loc.y, loc.z], q: K.alignY([d.x, d.y, d.z]), s: 1.15 + 0.4 * ((i * 7) % 5) / 5 });
    }
    K.inst(tent, tGeo, MM(K, PAL.cartilage, { ei: 0.2 }), tList);
    K.lab(tent, 'لوامس', tList[3].p, [-2.0, -0.6, 0.3]);

    /* ٦ فم (القمع الفموي) */
    const mouth = K.part(B, 'mouth', 'فم', 24, 'للحصول على الغذاء يدخل الماء فم السهيم.', [-1, -0.6, 0], 0.2);
    K.lathe(mouth, K.smoothProfile([[0.025, -0.06], [0.04, -0.02], [0.055, 0.03], [0.068, 0.07], [0.062, 0.075]], 18), PAL.digestive, { seg: 24, ei: 0.16, double: true }, [MP.x, MP.y, MP.z], [0, 0, 2.25], [1.35, 1.35, 1.1]);
    K.lab(mouth, 'فم', [MP.x, MP.y, 0.04], [-1.3, -1.1, 0.3]);

    /* ٧ شقوق خيشومية: جدار البلعوم الشفاف وأقواسه المائلة (الشقوق بينها) */
    const gill = K.part(B, 'gill', 'شقوق خيشومية', 24, 'يمر الماء خلال الشقوق الخيشومية البلعومية حيث يرشح الغذاء، ثم يخرج الماء من خلال الشقوق الخيشومية.', [0, -1, 0], 0.2);
    const phx = K.smoothProfile([[0.035, -1.26], [0.08, -1.12], [0.1, -0.8], [0.1, -0.4], [0.075, -0.2], [0.04, -0.1]].map(p => [p[0] * H, p[1]]), 40);
    const PY = -0.065 * H;
    K.lathe(gill, phx, PAL.respiratory, { seg: 32, op: 0.32, ei: 0.16, double: true }, [0, PY, 0], BODY_ROT, [1, 1, 0.62]);
    const arc = []; for (let i = 0; i <= 10; i++) { const s = -0.82 + 1.64 * i / 10; arc.push([0, s, 0.62 * Math.sqrt(1 - s * s)]); }
    const bGeo = tubeGeo(K, arc, 0.012, null, 14, 6);
    const bars = [];
    for (let x = -1.08; x <= -0.32; x += 0.042) {
      const h = rAt(phx, x);
      bars.push({ p: [x, PY, 0], r: [0, PI, 0.42], s: [1, h, h] }, { p: [x, PY, 0], r: [0, 0, -0.42], s: [1, h, h] });
    }
    K.inst(gill, bGeo, MM(K, PAL.gill, { ei: 0.16 }), bars);
    K.lab(gill, 'شقوق خيشومية', [-0.75, PY + 0.02, 0.06], [-0.6, -0.75, 0.3]);

    /* ٨ الغدة الدرقية (على أرضية البلعوم) */
    const thy = K.part(B, 'thyroid', 'الغدة الدرقية', 24, 'تحوي اللافقاريات الحبلية قناة داخلية تفرز خلاياها بروتينات شبيهة بما تفرزه الغدة الدرقية، وتفرز مخاطا يساعد على جمع جزيئات الغذاء.', [0, -1, 0], 0.42);
    const yPts = []; for (let i = 0; i <= 8; i++) { const x = -1.08 + 0.8 * i / 8; yPts.push([x, PY - rAt(phx, x) * 0.93, 0]); }
    K.add(thy, tubeGeo(K, yPts, 0.017, bothEnds(0.35, 0.4), 48, 10), MM(K, PAL.lysosome, { ei: 0.22 }));
    K.lab(thy, 'الغدة الدرقية', yPts[4], [0.0, -1.15, 0.3]);

    /* ٩ أمعاء (من نهاية البلعوم إلى الشرج) */
    const gut = K.part(B, 'intestine', 'أمعاء', 24, 'يمر الغذاء بعد ترشيحه إلى تركيب يشبه المعدة ليهضم.', [0, -1, 0.2], 0.3);
    const gPts = [[-0.16, PY + 0.005, 0], [0.1, -0.07, 0], [0.42, -0.066, 0], [0.72, -0.072, 0], [0.88, -0.085, 0], [0.97, -0.105, 0]].map(p => [p[0], p[1] * H, 0]);
    K.add(gut, tubeGeo(K, gPts, 0.07, t => 1 - 0.55 * t, 80, 12), MM(K, PAL.digestive, { ei: 0.14 }));
    K.lab(gut, 'أمعاء', gPts[2], [0.55, -0.75, 0.3]);

    /* ١٠ شرج */
    const anus = K.part(B, 'anus', 'شرج', 23, 'في معظم الحبليات يمتد الذيل إلى ما بعد فتحة الشرج.', [0.2, -1, 0], 0.48);
    const ax = 0.98, ay = -r(ax) + 0.004;
    K.add(anus, new THREE.TorusGeometry(0.022, 0.009, K.seg(8), K.seg(20)), MM(K, PAL.digestive, { ei: 0.3 }), [ax, ay, 0], [PI / 2, 0, 0], [1, 1, 1]);
    K.lab(anus, 'شرج', [ax, ay, 0], [1.2, -1.15, 0.3]);

    /* ١١ ذيل خلف شرجي (الزعنفة الذيلية حول الطرف الخلفي) */
    const tail = K.part(B, 'tail', 'ذيل خلف شرجي', 23, 'يستعمل الذيل خلف الشرجي أساسا للحركة، ويقع خلف الجهاز الهضمي والشرج.', [1, 0, 0], 0.35);
    const tOut = K.smoothOutline([[0.92, 0.12], [1.18, 0.175], [1.45, 0.12], [1.7, 0.0], [1.45, -0.115], [1.18, -0.165], [1.02, -0.11], [0.98, -0.01], [0.92, 0.12]].map(p => [p[0], p[1] * H]), 60);
    K.sheet(tail, tOut, 0.012, PAL.fin, { op: 0.55, ei: 0.16, bevel: 0.004, curve: 16 });
    K.lab(tail, 'ذيل خلف شرجي', [1.5, 0.05, 0.01], [2.0, -0.6, 0.3]);

    B.root.rotation.set(0.1, -0.2, 0);
    K.views(B, {
      xray: ['skin', 'muscle'],
      cutaway: { parts: ['skin', 'muscle', 'gill'], normal: [0, 0, -1], point: [0, 0, 0.0] },
      steps: [
        { caption: 'للحصول على الغذاء يدخل الماء فم السهيم.', sourcePage: 24, parts: ['tentacles', 'mouth'] },
        { caption: 'يمر الماء خلال الشقوق الخيشومية البلعومية؛ حيث يرشح الغذاء (ترشيحي التغذي).', sourcePage: 24, parts: ['gill'] },
        { caption: 'ثم يمر الغذاء إلى تركيب يشبه المعدة ليهضم.', sourcePage: 24, parts: ['intestine'] },
        { caption: 'ثم يخرج الماء من خلال الشقوق الخيشومية.', sourcePage: 24, parts: ['gill', 'skin'] },
        { caption: 'للحبليات أربع صفات مميزة: حبل عصبي ظهري أنبوبي، وحبل ظهري، وجيوب بلعومية، وذيل خلف شرجي.', sourcePage: 23, parts: ['nerve', 'noto', 'gill', 'tail'] }
      ]
    });
  });
})();
