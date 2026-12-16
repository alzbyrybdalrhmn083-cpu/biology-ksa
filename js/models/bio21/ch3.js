/* =====================================================================
 * biology-ksa — js/models/bio21/ch3.js
 * مجسمات الفصل ٣ من «أحياء ٢-١» (الزواحف والطيور)
 *   b21_3_1  البيضة الرهلية (الأمنيونية) (الشكل 3-2، ص ٦٩)
 *   b21_3_2  الجهاز التنفسي والجهاز الهضمي في الطائر (الشكل 3-15، ص ٧٩؛ والشكل 3-17، ص ٨١)
 * كل تسمية منقولة حرفيا من الكتاب مع صفحتها. يحمل كسولا عبر registry.js.
 * ===================================================================== */
(function () {
  'use strict';
  const D = window.BioModels21.define;
  /* مخطط التفكيك (meta.explode): القشرة ثم غشاء الكوريون يقشران إلى الأعلى والخلف، والجنين داخل الغشاء الرهلي ثابت، وكيس المح وكيس الممبار يسحبان للخارج */
  const EX1 = { order: ['shell', 'chorion'], axis: [0, 0.7, -1], gap: 0.06,
      fixed: ['embryo', 'fluid', 'amnion'], out: { yolk: [0, -1, 0], allantois: [1, 0, 0] } };
  /* الريش المحيطي يقشر إلى الأعلى، وتبقى القناة الهضمية والرئة في أماكنها، وتسحب الأكياس الهوائية والكبد والمذرق للخارج */
  const EX2 = { order: ['feathers'], axis: [0, 1, 0], gap: 0.06,
      fixed: ['trachea', 'lung', 'esoph', 'crop', 'stomach', 'gizzard', 'intestine'],
      out: { antsacs: [-1, 0.2, 0], postsacs: [1, 0.5, 0], liver: [-0.4, -1, 0], cloaca: [1, -0.4, 0] } };

  /* ---------- أدوات هندسية مشتركة لهذا الفصل ---------- */
  /* أنبوب على منحنى ناعم بنصف قطر متغير f(t) */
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
   * 3-1 البيضة الرهلية — الشكل 3-2 (ص ٦٩)
   * المحور الطولي للبيضة x، والنافذة المكسورة في القشرة تواجه الناظر (+z)
   * ================================================================= */
  D('b21_3_1', {
    name: 'البيضة الرهلية (الأمنيونية)', chapter: 3, lesson: '3-1', sourcePage: 69, explode: EX1,
    alt: 'مجسم للبيضة الرهلية في الزواحف، تحاط بقشرة جلدية وأغشية مملوءة بسائل: غشاء الكوريون أسفل القشرة، والغشاء الرهلي حول الجنين والسائل الرهلي، وكيس المح الذي يغذي الجنين، وكيس الممبار الذي يحتوي الفضلات.'
  }, (K, B) => {
    const THREE = K.THREE, PAL = K.PAL, PI = Math.PI;
    const EX = 1.42, ER = 1.0;   /* نصف الطول ونصف العرض */
    /* بيضة من كرة مشوهة، مع نافذة ممزقة الحافة في الجهة الأمامية (win = [نصف عرض، نصف ارتفاع] على الكرة الواحدية) */
    function eggGeo(k, win, seed, amp) {
      const g = new THREE.SphereGeometry(1, K.seg(72), K.seg(48)), a = g.attributes.position, idx = g.index.array, keep = [];
      for (let i = 0; i < idx.length; i += 3) {
        let cx = 0, cy = 0, cz = 0;
        for (let j = 0; j < 3; j++) { cx += a.getX(idx[i + j]); cy += a.getY(idx[i + j]); cz += a.getZ(idx[i + j]); }
        cx /= 3; cy /= 3; cz /= 3;
        if (win && cz > 0) {
          const ang = Math.atan2(cy / win[1], cx / win[0]), rr = Math.hypot(cx / win[0], cy / win[1]);
          const edge = 1 + 0.08 * Math.sin(ang * 7 + seed) + 0.05 * Math.sin(ang * 13 + seed * 2.3);
          if (rr < edge) continue;
        }
        keep.push(idx[i], idx[i + 1], idx[i + 2]);
      }
      g.setIndex(keep);
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i), t = 1 - 0.06 * x;   /* طرف أعرض قليلا من الآخر */
        a.setXYZ(i, x * EX * k, a.getY(i) * ER * k * t, a.getZ(i) * ER * k * t);
      }
      a.needsUpdate = true;
      return K.organic(g, amp, 3.2, seed);
    }
    /* نقطة على سطح البيضة باتجاه (ux, uy, uz) على الكرة الواحدية */
    const onEgg = (k, ux, uy, uz) => { const L = Math.hypot(ux, uy, uz), x = ux / L, t = 1 - 0.06 * x; return [x * EX * k, uy / L * ER * k * t, uz / L * ER * k * t]; };

    /* ١ القشرة الجلدية */
    const shell = K.part(B, 'shell', 'القشرة الجلدية', 69, 'في الزواحف تحمي القشرة الجلدية السوائل الداخلية والجنين، وتحمي البيضة من الجفاف على اليابسة.', [0, 0.3, -1], 1.1);
    K.add(shell, eggGeo(1, [0.72, 0.76], 1.3, 0.012), MM(K, PAL.shell, { r: 0.55, ei: 0.05, m: 0.05, double: true }));
    K.lab(shell, 'القشرة الجلدية', onEgg(1, -0.72, 0.42, 0.55), [-2.0, 1.15, 0.4]);

    /* ٢ غشاء الكوريون (أسفل القشرة مباشرة) */
    const chorion = K.part(B, 'chorion', 'غشاء الكوريون', 69, 'يسمى الغشاء الخارجي للجنين (أسفل القشرة مباشرة) غشاء الكوريون، ويسمح بدخول الأكسجين، ويحفظ السائل داخل البيضة.', [0, 0.2, -1], 0.7);
    K.add(chorion, eggGeo(0.95, [0.62, 0.67], 4.1, 0.01), MM(K, PAL.respiratory, { r: 0.4, ei: 0.06, double: true }));
    K.lab(chorion, 'غشاء الكوريون', onEgg(0.95, -0.45, -0.4, 0.62), [-2.1, -0.55, 0.4]);

    /* ٣ كيس المح: كيس منتفخ في الأسفل بعنق يصعد إلى بطن الجنين، وعليه أوعية دموية */
    const yolk = K.part(B, 'yolk', 'كيس المح', 69, 'يحصل الجنين داخل البيضة على الغذاء اللازم لنموه من كيس المح.', [0, -1, 0.3], 0.6);
    const yProf = K.smoothProfile([[0.001, -0.8], [0.36, -0.77], [0.58, -0.6], [0.64, -0.38], [0.52, -0.16], [0.24, -0.04], [0.11, 0.06], [0.08, 0.17], [0.001, 0.2]], 48);
    const YS = 1.35, YX = -0.08;
    K.lathe(yolk, yProf, PAL.yolk, { seg: 48, amp: 0.012, freq: 6, seed: 2, material: MM(K, PAL.yolk, { r: 0.38, ei: 0.08 }) }, [YX, 0, 0], null, [YS, 1, 1]);
    const vMat = MM(K, PAL.artery, { ei: 0.1, r: 0.35 });
    [-0.9, -0.45, 0.0, 0.45, 0.9].forEach((p0, n) => {
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const y = -0.12 - 0.62 * i / 12, ph = p0 + 0.22 * Math.sin(i * 0.9 + n * 1.7), r = rAt(yProf, y) + 0.012;
        pts.push([YX + YS * r * Math.sin(ph), y, r * Math.cos(ph)]);
      }
      K.add(yolk, tubeGeo(K, pts, 0.011, t => 1 - 0.55 * t, 40, 6), vMat);
    });
    /* عنق كيس المح يصل إلى بطن الجنين */
    K.add(yolk, tubeGeo(K, [[YX, 0.12, 0], [-0.09, 0.24, 0.01], [-0.06, 0.36, 0.02], [-0.04, 0.46, 0.02]], 0.05, t => 1 - 0.4 * t, 16, 10), MM(K, PAL.yolk, { r: 0.4, ei: 0.08 }));
    K.lab(yolk, 'كيس المح', [YX + YS * 0.5 * Math.sin(-0.3), -0.55, 0.62 * Math.cos(-0.3)], [-1.5, -1.25, 0.4]);

    /* ٤ كيس الممبار (إلى جانب الجنين، يحتوي الفضلات) */
    const alla = K.part(B, 'allantois', 'كيس الممبار', 69, 'كيس الممبار غشاء يكون كيسا يحتوي على الفضلات التي ينتجها الجنين.', [1, -0.2, 0.3], 0.6);
    const AC = [0.9, -0.08, 0.02];
    K.blob(alla, 1, PAL.kidney, { amp: 0.05, freq: 2.2, seed: 6, material: MM(K, PAL.kidney, { r: 0.4, ei: 0.08 }) }, AC, [0.29, 0.5, 0.52]);
    K.add(alla, tubeGeo(K, [[0.16, 0.42, 0.03], [0.36, 0.24, 0.06], [0.58, 0.12, 0.08], [0.7, 0.05, 0.08]], 0.03, t => 1 - 0.3 * t, 18, 8), MM(K, PAL.kidney, { r: 0.4, ei: 0.08 }));
    const aMat = MM(K, PAL.artery, { ei: 0.1, r: 0.35 });
    [-0.5, 0.15, 0.7].forEach((v0, n) => {
      const pts = [];
      for (let i = 0; i <= 10; i++) {
        const th = -1.2 + 2.4 * i / 10, ph = v0 + 0.15 * Math.sin(i * 1.3 + n);
        pts.push([AC[0] + 0.3 * Math.cos(th) * Math.sin(ph + 0.6) * 0.95, AC[1] + 0.51 * Math.sin(th), AC[2] + 0.53 * Math.cos(th) * Math.cos(ph + 0.6)]);
      }
      K.add(alla, tubeGeo(K, pts, 0.009, t => 1 - 0.4 * Math.abs(t - 0.5), 32, 6), aMat);
    });
    K.lab(alla, 'كيس الممبار', [AC[0] + 0.12, AC[1] - 0.25, AC[2] + 0.42], [2.0, -0.95, 0.4]);

    /* ٥ الغشاء الرهلي (يحيط بالجنين في الأعلى) */
    const AMC = [-0.1, 0.42, 0];
    const amnion = K.part(B, 'amnion', 'الغشاء الرهلي', 69, 'يحيط بالجنين داخل الغشاء الرهلي سائل يسمى السائل الرهلي.', [0, 1, 0.3], 0.55);
    K.blob(amnion, 1, PAL.membrane, { amp: 0.03, freq: 2, seed: 9, material: MM(K, PAL.membrane, { op: 0.26, ei: 0.06, r: 0.25, double: true }) }, AMC, [0.86, 0.46, 0.58]);
    K.lab(amnion, 'الغشاء الرهلي', [AMC[0] - 0.35, AMC[1] + 0.34, 0.3], [-1.3, 1.55, 0.4]);

    /* ٦ السائل الرهلي */
    const fluid = K.part(B, 'fluid', 'السائل الرهلي', 69, 'السائل الرهلي يحيط بالجنين، ويشبه البيئة المائية لأجنة الأسماك والبرمائيات.', [0, 0.6, 1], 0.4);
    K.blob(fluid, 1, PAL.fluid, { amp: 0.02, freq: 2, seed: 11, material: MM(K, PAL.fluid, { op: 0.16, ei: 0.08, r: 0.15 }) }, AMC, [0.8, 0.41, 0.52]);
    K.lab(fluid, 'السائل الرهلي', [AMC[0] - 0.58, AMC[1] - 0.05, 0.25], [-2.1, 0.45, 0.4]);

    /* ٧ جنين: جسم ملتف على شكل حرف C ورأس كبير وذيل ملتف وبراعم أطراف */
    const emb = K.part(B, 'embryo', 'جنين', 69, 'يحصل الجنين داخل البيضة على الغذاء اللازم لنموه من كيس المح، ويحيط به السائل الرهلي.', [0, 1, 1], 0.5);
    const ES = 1.2, E = (x, y, z) => [AMC[0] + x * ES, AMC[1] + y * ES, AMC[2] + (z || 0) * ES];
    const ePts = [E(-0.38, -0.08), E(-0.3, 0.06), E(-0.14, 0.15), E(0.06, 0.16), E(0.24, 0.08), E(0.33, -0.05), E(0.3, -0.17), E(0.2, -0.21), E(0.13, -0.14), E(0.17, -0.07), E(0.22, -0.1)];
    const eMat = MM(K, PAL.skin, { r: 0.42, ei: 0.03, m: 0.3 });
    K.add(emb, tubeGeo(K, ePts, 0.11 * ES, t => t < 0.1 ? 0.75 + 2.5 * t : (t < 0.5 ? 1 : Math.max(0.12, 1 - 1.75 * (t - 0.5))), 90, 14), eMat);
    K.blob(emb, 0.15 * ES, PAL.skin, { amp: 0.008, freq: 14, seed: 3, material: eMat }, E(-0.42, -0.12, 0), [1.15, 0.92, 0.85]);
    K.blob(emb, 0.035 * ES, PAL.eye, { amp: 0, material: MM(K, PAL.eye, { r: 0.2 }) }, E(-0.48, -0.1, 0.11));
    [[-0.16, 0.04, 0.09, -1], [-0.16, 0.04, -0.09, -1], [0.18, 0.02, 0.09, 1], [0.18, 0.02, -0.09, 1]].forEach(l => {
      const s = E(l[0], l[1], l[2]);
      K.add(emb, tubeGeo(K, [s, [s[0] + 0.035 * l[3], s[1] - 0.07, s[2] + Math.sign(l[2]) * 0.05], [s[0] + 0.07 * l[3], s[1] - 0.12, s[2] + Math.sign(l[2]) * 0.06]], 0.036, t => 1 - 0.45 * t, 8, 8), eMat);
    });
    K.lab(emb, 'جنين', E(0.06, 0.16, 0.08), [1.7, 1.3, 0.4]);

    B.root.rotation.set(-0.55, -0.1, 0);   /* النافذة المكسورة تميل نحو الناظر من الأعلى */
    K.views(B, {
      xray: ['shell', 'chorion'],
      cutaway: { parts: ['shell', 'chorion', 'amnion', 'fluid', 'allantois'], normal: [0, 0, -1], point: [0, 0, 0.04] },
      steps: [
        { caption: 'تحاط البيضة الرهلية بقشرة واقية؛ وفي الزواحف تحمي القشرة الجلدية الجنين، وتحمي البيضة من الجفاف على اليابسة.', sourcePage: 69, parts: ['shell'] },
        { caption: 'غشاء الكوريون أسفل القشرة مباشرة، يسمح بدخول الأكسجين، ويحفظ السائل داخل البيضة.', sourcePage: 69, parts: ['chorion'] },
        { caption: 'يحيط بالجنين داخل الغشاء الرهلي سائل يسمى السائل الرهلي.', sourcePage: 69, parts: ['amnion', 'fluid', 'embryo'] },
        { caption: 'يحصل الجنين داخل البيضة على الغذاء اللازم لنموه من كيس المح.', sourcePage: 69, parts: ['yolk', 'embryo'] },
        { caption: 'كيس الممبار غشاء يكون كيسا يحتوي على الفضلات التي ينتجها الجنين.', sourcePage: 69, parts: ['allantois'] }
      ]
    });
  });

  /* =================================================================
   * 3-2 الطائر — الجهاز التنفسي (الشكل 3-15، ص ٧٩) والجهاز الهضمي (الشكل 3-17، ص ٨١)
   * إطار الجسم: s على طول الجسم (الصدر -، الذيل +)، d نحو الظهر، والجسم مائل كطائر واقف ورأسه إلى اليسار
   * ================================================================= */
  D('b21_3_2', {
    name: 'الجهازان التنفسي والهضمي في الطائر', chapter: 3, lesson: '3-2', sourcePage: 79, explode: EX2,
    alt: 'مجسم لطائر يغطيه الريش المحيطي، تظهر فيه القصبة الهوائية والرئة والأكياس الهوائية الأمامية والخلفية التي يمر فيها الهواء في اتجاه واحد، وأعضاء الجهاز الهضمي: المريء والحوصلة والمعدة والقانصة والأمعاء والكبد والمذرق.'
  }, (K, B) => {
    const THREE = K.THREE, PAL = K.PAL, PI = Math.PI;
    const A = 0.55, cA = Math.cos(A), sA = Math.sin(A);
    const T = (s, d, z) => [s * cA + d * sA, -s * sA + d * cA, z || 0];
    const BODY_ROT = [0, 0, Math.atan2(-cA, -sA)];   /* يدير محور الدوران (y) إلى اتجاه الذيل */
    const ALONG = [0, 0, -A];                          /* يدير المحور x المحلي إلى اتجاه الذيل */

    /* ١ الريش المحيطي: الجسم والعنق والرأس والجناحان والذيل (مع المنقار والرجلين) */
    const fe = K.part(B, 'feathers', 'الريش المحيطي', 78, 'الريش الذي يغطي الجسم والأجنحة وذيل الطائر يسمى الريش المحيطي؛ ويمنع الريش فقدان الحرارة.', [0, 0.3, -1], 1.0);
    const bProf = K.smoothProfile([[0.001, -0.7], [0.22, -0.64], [0.38, -0.5], [0.48, -0.26], [0.5, 0.02], [0.45, 0.3], [0.33, 0.55], [0.19, 0.74], [0.09, 0.84], [0.001, 0.88]], 60);
    const fMat = MM(K, PAL.feather, { op: 0.38, ei: 0.08, r: 0.55, m: 0.05, double: true });
    K.lathe(fe, bProf, PAL.feather, { seg: 48, amp: 0.01, freq: 7, seed: 4, material: fMat }, [0, 0, 0], BODY_ROT, [1, 1, 0.84]);
    const neckA = T(-0.42, 0.06), HC = [-0.72, 0.9, 0];
    K.add(fe, tubeGeo(K, [neckA, [-0.6, 0.45, 0], [-0.67, 0.68, 0], HC], 0.24, t => 1 - 0.3 * Math.sin(PI * t), 24, 18), fMat);
    K.blob(fe, 0.25, PAL.feather, { amp: 0.008, freq: 9, seed: 5, material: fMat }, HC, [1.08, 0.96, 0.84]);
    K.lathe(fe, K.smoothProfile([[0.075, 0], [0.06, 0.1], [0.035, 0.22], [0.001, 0.33]], 14), PAL.co2, { seg: 16, material: MM(K, PAL.co2, { r: 0.3 }) }, [-0.92, 0.88, 0], [0, 0, 1.68], [1, 1, 0.8]);
    K.inst(fe, new THREE.SphereGeometry(0.038, K.seg(12), K.seg(9)), MM(K, PAL.eye, { r: 0.15 }), [{ p: [-0.83, 0.97, 0.19] }, { p: [-0.83, 0.97, -0.19] }]);
    /* الجناحان المطويان على جانبي الظهر */
    const wOut = K.smoothOutline([[-0.12, 0.06], [0.25, 0.15], [0.7, 0.12], [1.15, 0.02], [1.38, -0.06], [0.95, -0.08], [0.45, -0.12], [0.05, -0.1], [-0.12, 0.06]], 56);
    const wMat = MM(K, PAL.feather, { op: 0.62, ei: 0.06, r: 0.55, m: 0.05, double: true });
    [1, -1].forEach(sd => K.sheet(fe, wOut, 0.03, PAL.feather, { material: wMat, bend: -0.05 * sd, curl: -0.9 * sd, bevel: 0.012, curve: 16 }, T(-0.38, 0.26, 0.36 * sd), ALONG));
    /* ريشات الطيران في طرف الجناح وريشات الذيل (تكرارات بخامة واحدة) */
    const featherGeo = new THREE.ExtrudeGeometry(new THREE.Shape(K.smoothOutline([[0, -0.035], [0.25, -0.04], [0.5, 0], [0.25, 0.04], [0, 0.035], [0, -0.035]], 20).map(p => new THREE.Vector2(p[0], p[1]))), { depth: 0.008, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1, curveSegments: 8 });
    featherGeo.computeVertexNormals();
    const fl = [];
    [1, -1].forEach(sd => { for (let i = 0; i < 5; i++) { const p = T(0.55 + i * 0.09, 0.2 - i * 0.025, 0.37 * sd); fl.push({ p: p, r: [0, 0, -A - 0.06 - i * 0.03], s: [1.1 + i * 0.05, 1, 1] }); } });
    for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, p = T(0.72, 0.04, u * 0.09); fl.push({ p: p, r: [u * 0.18, -u * 0.32, -A - 0.12], s: [1.45 - Math.abs(u) * 0.15, 1.3, 1] }); }
    K.inst(fe, featherGeo, MM(K, PAL.co2, { r: 0.5, ei: 0.04, m: 0.05 }), fl);
    /* الرجلان والأصابع */
    const lMat = MM(K, PAL.co2, { r: 0.4 });
    [0.11, -0.11].forEach(z => K.add(fe, tubeGeo(K, [T(0.16, -0.38, z), [0.0, -0.72, z], [-0.02, -0.98, z]], 0.028, t => 1 - 0.3 * t, 16, 8), lMat));
    const toeGeo = tubeGeo(K, [[0, 0, 0], [0.09, -0.015, 0], [0.17, -0.04, 0]], 0.014, t => 1 - 0.5 * t, 10, 6);
    const toes = [];
    [0.11, -0.11].forEach(z => [-0.5, 0, 0.5, PI].forEach(a => toes.push({ p: [-0.02, -0.98, z], r: [0, PI + a, 0] })));
    K.inst(fe, toeGeo, lMat, toes);
    K.lab(fe, 'الريش المحيطي', T(-0.05, 0.47, 0.18), [1.2, 1.5, 0.4]);

    /* ٢ قصبة هوائية: من قاعدة المنقار عبر العنق، ثم تتفرع إلى الرئتين */
    const tra = K.part(B, 'trachea', 'قصبة هوائية', 79, 'يتحرك الهواء الغني بالأكسجين في عملية الشهيق عبر القصبة الهوائية إلى الأكياس الهوائية الخلفية.', [-1, 0.6, 0], 0.5);
    const trPts = [[-0.88, 0.84, 0.04], [-0.8, 0.72, 0.05], [-0.72, 0.52, 0.05], [-0.62, 0.32, 0.04], T(-0.42, -0.05, 0.03), T(-0.3, 0.03, 0)];
    const tMat = MM(K, PAL.respiratory, { ei: 0.06, r: 0.4 });
    K.add(tra, tubeGeo(K, trPts, 0.032, null, 40, 10), tMat);
    [1, -1].forEach(sd => K.add(tra, tubeGeo(K, [T(-0.3, 0.03, 0), T(-0.24, 0.1, 0.06 * sd), T(-0.18, 0.17, 0.11 * sd)], 0.022, t => 1 - 0.2 * t, 12, 8), tMat));
    /* حلقات القصبة الهوائية */
    const ringCu = new THREE.CatmullRomCurve3(trPts.map(p => K.V3(p[0], p[1], p[2])), false, 'centripetal'), rings = [];
    for (let i = 1; i < 18; i++) { const t = i / 18, P = ringCu.getPointAt(t), D = ringCu.getTangentAt(t); rings.push({ p: [P.x, P.y, P.z], q: K.alignY([D.x, D.y, D.z]) }); }
    const rg = new THREE.TorusGeometry(0.034, 0.008, K.seg(6), K.seg(16)); rg.rotateX(PI / 2);
    K.inst(tra, rg, MM(K, PAL.cartilage, { ei: 0.06, r: 0.4 }), rings);
    K.lab(tra, 'قصبة هوائية', trPts[2], [-2.0, 0.85, 0.4]);

    /* ٣ رئة (على الجهة الظهرية) */
    const lung = K.part(B, 'lung', 'رئة', 79, 'يتحرك الهواء المؤكسج فقط داخل الرئتين في اتجاه واحد؛ حيث يحدث تبادل الغازات.', [0, 1, 0], 0.45);
    const lMat2 = MM(K, PAL.gill, { ei: 0.06, r: 0.42 });
    [1, -1].forEach(sd => K.blob(lung, 0.15, PAL.gill, { amp: 0.018, freq: 16, seed: 7 + sd, material: lMat2, rot: ALONG }, T(-0.06, 0.24, 0.13 * sd), [1.7, 0.72, 0.62]));
    K.lab(lung, 'رئة', T(-0.06, 0.3, 0.17), [0.25, 1.6, 0.4]);

    /* ٤ أكياس هوائية أمامية */
    const sacGeo = K.organic(new THREE.SphereGeometry(1, K.seg(28), K.seg(20)), 0.04, 2.4, 3);
    const ant = K.part(B, 'antsacs', 'أكياس هوائية أمامية', 79, 'في الشهيق يسحب الهواء الموجود في الرئتين نحو الأكياس الهوائية الأمامية، وفي الزفير يطرد منها الهواء غير المؤكسج.', [-1, 0.3, 0.4], 0.5);
    const antBase = [
      { p: T(-0.44, -0.02, 0.2), s: [0.12, 0.1, 0.1] }, { p: T(-0.44, -0.02, -0.2), s: [0.12, 0.1, 0.1] },
      { p: T(-0.3, 0.12, 0.22), s: [0.1, 0.08, 0.08] }, { p: T(-0.3, 0.12, -0.22), s: [0.1, 0.08, 0.08] }
    ];
    const antIM = K.inst(ant, sacGeo, MM(K, PAL.respiratory, { op: 0.5, ei: 0.08, r: 0.3 }), antBase.map(b => ({ p: b.p, r: ALONG, s: b.s })));
    K.lab(ant, 'أكياس هوائية أمامية', antBase[0].p, [-2.0, 0.2, 0.4]);

    /* ٥ أكياس هوائية خلفية */
    const post = K.part(B, 'postsacs', 'أكياس هوائية خلفية', 79, 'يتحرك الهواء الغني بالأكسجين في الشهيق إلى الأكياس الهوائية الخلفية، ومنها يتجه في الزفير إلى الرئتين.', [1, 0.6, 0.4], 0.55);
    const postBase = [
      { p: T(0.28, 0.0, 0.19), s: [0.17, 0.13, 0.11] }, { p: T(0.28, 0.0, -0.19), s: [0.17, 0.13, 0.11] },
      { p: T(0.52, 0.02, 0.15), s: [0.15, 0.12, 0.1] }, { p: T(0.52, 0.02, -0.15), s: [0.15, 0.12, 0.1] }
    ];
    const postIM = K.inst(post, sacGeo.clone(), MM(K, PAL.respiratory, { op: 0.5, ei: 0.08, r: 0.3 }), postBase.map(b => ({ p: b.p, r: ALONG, s: b.s })));
    K.lab(post, 'أكياس هوائية خلفية', T(0.52, 0.02, 0.22), [2.05, 0.55, 0.4]);
    /* انتفاخ الأكياس الهوائية في الشهيق (يستعمل في خطوة بخطوة) */
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(ALONG[0], ALONG[1], ALONG[2])), v = new THREE.Vector3(), sv = new THREE.Vector3();
    function inflate(kA, kP) {
      antBase.forEach((b, i) => { m4.compose(v.set(b.p[0], b.p[1], b.p[2]), q, sv.set(b.s[0] * kA, b.s[1] * kA, b.s[2] * kA)); antIM.setMatrixAt(i, m4); });
      postBase.forEach((b, i) => { m4.compose(v.set(b.p[0], b.p[1], b.p[2]), q, sv.set(b.s[0] * kP, b.s[1] * kP, b.s[2] * kP)); postIM.setMatrixAt(i, m4); });
      antIM.instanceMatrix.needsUpdate = true; postIM.instanceMatrix.needsUpdate = true;
    }

    /* ٦ المريء (من الفم عبر العنق إلى الحوصلة) */
    const eso = K.part(B, 'esoph', 'المريء', 81, 'توجد الحوصلة أسفل المريء.', [-1, 0.4, -0.4], 0.45);
    const CR = T(-0.58, -0.2, 0);
    K.add(eso, tubeGeo(K, [[-0.86, 0.86, -0.04], [-0.76, 0.72, -0.05], [-0.67, 0.53, -0.05], [-0.6, 0.34, -0.02], [CR[0] + 0.03, CR[1] + 0.1, 0.03]], 0.028, null, 36, 10), MM(K, PAL.digestive, { ei: 0.06, r: 0.4 }));
    K.lab(eso, 'المريء', [-0.73, 0.65, -0.05], [-1.85, 1.45, 0.4]);

    /* ٧ الحوصلة (حجرة تخزين أسفل المريء) */
    const crop = K.part(B, 'crop', 'الحوصلة', 81, 'للعديد من الطيور حجرة تخزين تسمى الحوصلة، توجد أسفل المريء، تخزن فيها الغذاء الذي تبتلعه.', [-1, -0.2, 0.3], 0.45);
    K.blob(crop, 0.13, PAL.atp, { amp: 0.012, freq: 14, seed: 12, material: MM(K, PAL.atp, { ei: 0.06, r: 0.4 }), rot: [0, 0, 0.5] }, CR, [0.85, 1.2, 0.9]);
    K.lab(crop, 'الحوصلة', [CR[0] - 0.1, CR[1], CR[2] + 0.06], [-2.05, -0.35, 0.4]);

    /* ٨ المعدة (بين الحوصلة والقانصة) */
    const sto = K.part(B, 'stomach', 'المعدة', 81, 'يتحرك الطعام من الحوصلة إلى المعدة.', [0, -0.3, 1], 0.45);
    const sPts = [[CR[0] + 0.04, CR[1] - 0.1, 0.05], T(-0.38, -0.2, 0.05), T(-0.22, -0.14, 0.06), T(-0.1, -0.13, 0.05)];
    K.add(sto, tubeGeo(K, sPts, 0.055, bothEnds(0.45, 0.8), 40, 12), MM(K, PAL.phloem, { ei: 0.06, r: 0.4 }));
    K.lab(sto, 'المعدة', sPts[3], [0.6, -1.55, 0.4]);

    /* ٩ القانصة (كيس عضلي سميك في النهاية الخلفية للمعدة) */
    const giz = K.part(B, 'gizzard', 'القانصة', 81, 'النهاية الخلفية للمعدة كيس عضلي سميك يسمى القانصة، تحوي عادة حجارة صغيرة تقوم بطحن الطعام.', [0.3, -0.4, 1], 0.6);
    const GC = T(0.05, -0.19, 0.03);
    K.blob(giz, 0.15, PAL.mito, { amp: 0.014, freq: 18, seed: 13, material: MM(K, PAL.mito, { ei: 0.06, r: 0.32 }), rot: ALONG }, GC, [1.05, 0.88, 0.7]);
    K.lab(giz, 'القانصة', T(0.06, -0.2, 0.14), [2.05, 0.05, 0.4]);

    /* ١٠ الأمعاء (ملتفة من القانصة إلى المذرق) */
    const gut = K.part(B, 'intestine', 'الأمعاء', 81, 'يتم هضم الطعام وامتصاصه بشكل رئيس في الأمعاء الدقيقة.', [0.4, -1, 0.4], 0.55);
    const gPts = [T(0.18, -0.26, 0.06), T(0.3, -0.36, 0.12), T(0.44, -0.31, 0.15), T(0.36, -0.22, 0.17), T(0.26, -0.27, 0.17), T(0.3, -0.38, 0.05), T(0.44, -0.39, -0.04), T(0.56, -0.29, 0.0), T(0.48, -0.21, 0.09), T(0.6, -0.18, 0.1), T(0.68, -0.2, 0.05), T(0.74, -0.17, 0)];
    K.add(gut, tubeGeo(K, gPts, 0.04, t => t > 0.9 ? 1 + 0.4 * (t - 0.9) / 0.1 : 1, 120, 10), MM(K, PAL.digestive, { ei: 0.06, r: 0.38 }));
    K.lab(gut, 'الأمعاء', gPts[2], [2.0, -0.45, 0.4]);

    /* ١١ الكبد (فصان أمام القانصة) */
    const liv = K.part(B, 'liver', 'الكبد', 81, 'تساعد إفرازات البنكرياس والكبد على عملية الهضم.', [-0.4, -1, 0.3], 0.5);
    const lvMat = MM(K, PAL.liver, { ei: 0.05, r: 0.35 });
    [1, -1].forEach(sd => K.blob(liv, 0.14, PAL.liver, { amp: 0.012, freq: 14, seed: 15 + sd, material: lvMat, rot: [0, 0, -A + 0.3] }, T(-0.24, -0.3, 0.13 * sd), [1.2, 0.8, 0.62]));
    K.lab(liv, 'الكبد', T(-0.28, -0.34, 0.2), [-1.75, -1.0, 0.4]);

    /* ١٢ المذرق (المجمع) */
    const clo = K.part(B, 'cloaca', 'المذرق (المجمع)', 81, 'للطيور مجمع (مذرق) يتم فيه إعادة امتصاص الماء من حمض البوليك.', [1, -0.5, 0], 0.4);
    const CC = T(0.76, -0.16, 0);
    K.blob(clo, 0.07, PAL.digestive, { amp: 0.006, freq: 20, seed: 17, material: MM(K, PAL.adp, { ei: 0.06, r: 0.4 }), rot: ALONG }, CC, [1.35, 0.9, 0.9]);
    K.lab(clo, 'المذرق (المجمع)', CC, [1.75, -1.1, 0.4]);

    B.root.rotation.set(-0.22, -0.12, 0);
    K.views(B, {
      xray: ['feathers'],
      cutaway: { parts: ['feathers', 'liver'], normal: [0, 0, -1], point: [0, 0, 0.0] },
      steps: [
        { caption: 'في الشهيق يتحرك الهواء الغني بالأكسجين عبر القصبة الهوائية إلى الأكياس الهوائية الخلفية.', sourcePage: 79, parts: ['trachea', 'postsacs'] },
        { caption: 'وفي الوقت نفسه يسحب الهواء الموجود في الرئتين نحو الأكياس الهوائية الأمامية.', sourcePage: 79, parts: ['lung', 'antsacs'] },
        { caption: 'في الزفير يطرد الهواء غير المؤكسج الموجود في الأكياس الهوائية الأمامية من الجهاز التنفسي.', sourcePage: 79, parts: ['antsacs', 'trachea'] },
        { caption: 'ويحل محله الهواء المؤكسج الذي يتجه من الأكياس الهوائية الخلفية إلى الرئتين؛ فيمر الهواء في اتجاه واحد.', sourcePage: 79, parts: ['postsacs', 'lung'] },
        { caption: 'تخزن الحوصلة الغذاء الذي تبتلعه، ثم يتحرك الطعام إلى المعدة، والقانصة تطحنه بمساعدة حجارة صغيرة.', sourcePage: 80, parts: ['esoph', 'crop', 'stomach', 'gizzard'] },
        { caption: 'يتم هضم الطعام وامتصاصه بشكل رئيس في الأمعاء الدقيقة، وتساعد إفرازات الكبد على عملية الهضم.', sourcePage: 80, parts: ['intestine', 'liver'] },
        { caption: 'للطيور مجمع (مذرق) يتم فيه إعادة امتصاص الماء من حمض البوليك.', sourcePage: 80, parts: ['cloaca'] }
      ],
      onStep: i => (i === 0 || i === 1) ? inflate(1.18, 1.25) : (i === 2 || i === 3) ? inflate(0.8, 0.82) : inflate(1, 1)
    });
  });
})();
