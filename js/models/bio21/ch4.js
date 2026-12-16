/* =====================================================================
 * biology-ksa — js/models/bio21/ch4.js
 * مجسمات الفصل ٤ من «أحياء ٢-١» (الثدييات)
 *   b21_4_1  القلب ودوران الدم في الثدييات (الشكل 4-7، ص ١٠٣؛ والحجاب الحاجز: الشكل 4-6، ص ١٠٣)
 *   b21_4_2  طرائق التكاثر في تحت طوائف الثدييات (الشكل 4-10، ص ١٠٧؛ الشكل 4-12، ص ١٠٨؛ والنص ص ١٠٥ و١٠٩)
 * كل تسمية منقولة حرفيا من الكتاب مع صفحتها. يحمل كسولا عبر registry.js.
 * ===================================================================== */
(function () {
  'use strict';
  const D = window.BioModels21.define;
  /* مخطط التفكيك (meta.explode): شبكتا الأوعية تتقدمان نحو الناظر، والقلب وحاجزه ثابتان، وبقية الأعضاء تسحب للخارج */
  const EX1 = { order: ['oxy', 'deoxy'], axis: [0, 0, 1], gap: 0.06,
      fixed: ['heart', 'septum'],
      out: { capUp: [0, 1, 0], capLow: [0, -1, 0], lung: [0, 0.6, -1], diaphragm: [0.3, 0, 1], liver: [-1, -0.3, 0], gut: [1, -0.6, 0] } };
  /* الأغلفة (القشرة، الجراب، الرحم) تقشر إلى الخلف، وما بداخلها ثابت، والغدد اللبنية والمشيمة تسحبان للخارج */
  const EX2 = { order: ['egg', 'pouch', 'uterus'], axis: [0, 0.5, -1], gap: 0.06,
      fixed: ['monoEmb', 'joey', 'fetus'],
      out: { glands: [0, -1, 0.4], placenta: [1, 0.6, 0] } };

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
    geo.userData.ring = m + 1;
    return geo;
  }
  /* دمج عدة هندسات مفهرسة في هندسة واحدة (استدعاء رسم واحد) */
  function merge(K, list) {
    const THREE = K.THREE, names = ['position', 'normal', 'uv', 'color'].filter(n => list.every(g => g.attributes[n]));
    const out = new THREE.BufferGeometry(), idx = []; let off = 0;
    const buf = {}; names.forEach(n => { buf[n] = []; });
    list.forEach(g => {
      names.forEach(n => { const a = g.attributes[n].array; for (let i = 0; i < a.length; i++) buf[n].push(a[i]); });
      const ix = g.index.array; for (let i = 0; i < ix.length; i++) idx.push(ix[i] + off);
      off += g.attributes.position.count; g.dispose();
    });
    names.forEach(n => out.setAttribute(n, new THREE.Float32BufferAttribute(buf[n], n === 'uv' ? 2 : 3)));
    out.setIndex(idx); return out;
  }
  /* خامة بلا توهج ذاتي تقريبا حتى تبقى ألوان اللوحة مشبعة تحت إضاءة الاستوديو */
  const MM = (K, c, o) => K.M(c, Object.assign({ ei: 0.03, r: 0.5, m: 0.22 }, o || {}));
  /* استدقاق ناعم من الطرفين */
  const bothEnds = (lo, p) => t => lo + (1 - lo) * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), p || 0.5);
  /* نافذة ممزقة الحافة في الجهة الأمامية (+z) من غلاف مفهرس: مركزها c=[x,y] ونصفا قطريها w=[wx,wy] */
  function cutWindow(geo, c, w, seed) {
    const a = geo.attributes.position, idx = geo.index.array, keep = [];
    for (let i = 0; i < idx.length; i += 3) {
      let cx = 0, cy = 0, cz = 0;
      for (let j = 0; j < 3; j++) { cx += a.getX(idx[i + j]); cy += a.getY(idx[i + j]); cz += a.getZ(idx[i + j]); }
      cx /= 3; cy /= 3; cz /= 3;
      if (cz > 0) {
        const dx = (cx - c[0]) / w[0], dy = (cy - c[1]) / w[1], ang = Math.atan2(dy, dx);
        const edge = 1 + 0.08 * Math.sin(ang * 7 + seed) + 0.05 * Math.sin(ang * 13 + seed * 2.3);
        if (Math.hypot(dx, dy) < edge) continue;
      }
      keep.push(idx[i], idx[i + 1], idx[i + 2]);
    }
    geo.setIndex(keep); return geo;
  }

  /* =================================================================
   * 4-1 القلب ودوران الدم — الشكل 4-7 (ص ١٠٣) والحجاب الحاجز (الشكل 4-6، ص ١٠٣)
   * مخطط عمودي كالشكل: أعلى الجسم فوق، والقلب والرئتان في الوسط، ثم الحجاب الحاجز والكبد والقناة الهضمية، وأسفل الجسم تحت
   * ================================================================= */
  D('b21_4_1', {
    name: 'القلب ودوران الدم في الثدييات', chapter: 4, lesson: '4-1', sourcePage: 103, explode: EX1,
    alt: 'مجسم لدوران الدم في الثدييات: قلب رباعي الحجرات يفصل فيه حاجز الدم المؤكسج عن الدم غير المؤكسج، ورئتان تحتهما الحجاب الحاجز، وأوعية تنقل الدم إلى الكبد والقناة الهضمية والشعيرات الدموية في أعلى الجسم وأسفله.'
  }, (K, B) => {
    const THREE = K.THREE, PAL = K.PAL;
    const HC = [0, 0.33, 0.04], HS = 1.4;   /* مركز القلب ومقياسه */
    const H = (x, y, z) => [HC[0] + x * HS, HC[1] + y * HS, HC[2] + (z || 0) * HS];

    /* ١ قلب: غلاف شفاف تظهر خلاله الحجرات الأربع (الأيمن غير مؤكسج أزرق، والأيسر مؤكسج أحمر) */
    const heart = K.part(B, 'heart', 'قلب', 103, 'للثدييات قلب رباعي الحجرات؛ تنقل أوعية دموية خاصة الدم المحمل بالأكسجين إلى القلب، الذي يضخه إلى جميع أجزاء الجسم.', [0, 0.2, 1], 0.5);
    const hProf = K.smoothProfile([[0.001, -0.27], [0.07, -0.23], [0.16, -0.12], [0.215, 0.02], [0.21, 0.14], [0.16, 0.22], [0.07, 0.255], [0.001, 0.26]], 44);
    K.lathe(heart, hProf, PAL.heart, { seg: 40, amp: 0.006, freq: 9, seed: 2, material: MM(K, PAL.heart, { op: 0.42, ei: 0.05, r: 0.35, double: true }) }, HC, [0, 0, -0.12], [1.08 * HS, HS, 0.82 * HS]);
    const chO = MM(K, PAL.artery, { ei: 0.06, r: 0.38 }), chD = MM(K, PAL.vein, { ei: 0.06, r: 0.38 });
    K.blob(heart, 0.08 * HS, PAL.vein, { amp: 0.006, freq: 20, seed: 3, material: chD }, H(-0.095, 0.11, 0), [1, 0.85, 0.85]);
    K.blob(heart, 0.08 * HS, PAL.artery, { amp: 0.006, freq: 20, seed: 4, material: chO }, H(0.095, 0.11, 0), [1, 0.85, 0.85]);
    K.blob(heart, 0.1 * HS, PAL.vein, { amp: 0.006, freq: 18, seed: 5, material: chD }, H(-0.08, -0.07, 0), [0.8, 1.25, 0.8]);
    K.blob(heart, 0.1 * HS, PAL.artery, { amp: 0.006, freq: 18, seed: 6, material: chO }, H(0.08, -0.07, 0), [0.8, 1.25, 0.8]);
    K.lab(heart, 'قلب', H(-0.17, -0.06, 0.1), [-1.8, 0.4, 0.4]);

    /* ٢ حاجز: جدار عضلي بين نصفي القلب */
    const sep = K.part(B, 'septum', 'حاجز', 103, 'للثدييات قلب رباعي الحجرات، ينفصل فيه الأذينان عن البطينين بحاجز.', [0, 0.5, 1], 0.45);
    const sOut = K.smoothOutline([[0, -0.24], [0.09, -0.14], [0.12, 0.02], [0.1, 0.17], [0, 0.21], [-0.1, 0.17], [-0.12, 0.02], [-0.09, -0.14], [0, -0.24]], 40);
    K.sheet(sep, sOut, 0.02, PAL.muscle, { material: MM(K, PAL.muscle, { ei: 0.05, r: 0.4, double: true }), bevel: 0.008, curve: 16 }, H(0, 0, 0), [0, Math.PI / 2, 0], [HS, HS, HS]);
    K.lab(sep, 'حاجز', H(0, 0.16, 0.06), [-1.25, 1.3, 0.4]);

    /* ٣ رئة (رئتان على جانبي القلب) */
    const lung = K.part(B, 'lung', 'رئة', 103, 'يدخل الأكسجين إلى الرئتين من خلال عملية التنفس، ثم ينتقل بعملية الانتشار إلى الأوعية الدموية.', [0, 0.6, -1], 0.5);
    const lMat = MM(K, PAL.respiratory, { ei: 0.06, r: 0.42 });
    const lungs = [1, -1].map(sd => K.blob(lung, 0.22, PAL.respiratory, { amp: 0.016, freq: 11, seed: 7 + sd, material: lMat, rot: [0, 0, -0.1 * sd] }, [0.57 * sd, 0.37, -0.04], [1, 1.6, 0.9]));
    K.lab(lung, 'رئة', [0.68, 0.5, 0.14], [1.85, 0.85, 0.4]);

    /* ٤ الحجاب الحاجز: قبة عضلية تحت الرئتين */
    const dia = K.part(B, 'diaphragm', 'الحجاب الحاجز', 103, 'الحجاب الحاجز طبقة عضلية تقع تحت الرئتين، وتفصل بين التجويف الصدري والتجويف البطني.', [0, -0.3, 1], 0.45);
    const dProf = K.smoothProfile([[0.001, 0.14], [0.24, 0.12], [0.45, 0.05], [0.62, -0.05], [0.7, -0.12]], 30);
    const dome = K.lathe(dia, dProf, PAL.muscle, { seg: 48, amp: 0.006, freq: 8, seed: 9, material: MM(K, PAL.muscle, { op: 0.42, ei: 0.05, r: 0.45, double: true }) }, [0, -0.22, 0], null, [1, 1, 0.6]);
    K.lab(dia, 'الحجاب الحاجز', [0.55, -0.22, 0.2], [1.9, 0.15, 0.4]);

    /* ٥ كبد */
    const liv = K.part(B, 'liver', 'كبد', 103, 'تنقل أوعية دموية خاصة الدم إلى القلب، الذي يضخه إلى جميع أجزاء الجسم (الشكل 4-7).', [-1, -0.3, 0], 0.5);
    K.blob(liv, 0.22, PAL.liver, { amp: 0.02, freq: 9, seed: 11, material: MM(K, PAL.liver, { ei: 0.05, r: 0.35 }), rot: [0, 0, 0.12] }, [-0.1, -0.5, 0.04], [1.5, 0.55, 0.85]);
    K.lab(liv, 'كبد', [-0.3, -0.48, 0.18], [-1.85, -0.3, 0.4]);

    /* ٦ قناة هضمية (عروة من الأمعاء) */
    const gut = K.part(B, 'gut', 'قناة هضمية', 103, 'تكيفت الأجهزة الهضمية في الثدييات لتقوم بهضم الغذاء وامتصاصه بشكل فعال.', [1, -0.6, 0], 0.5);
    const gPts = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16; gPts.push([-0.3 + 0.6 * t, -0.82 + 0.07 * Math.sin(t * Math.PI * 4), 0.04 + 0.07 * Math.cos(t * Math.PI * 4)]); }
    K.add(gut, tubeGeo(K, gPts, 0.045, bothEnds(0.75, 0.4), 120, 12), MM(K, PAL.digestive, { ei: 0.05, r: 0.4 }));
    K.lab(gut, 'قناة هضمية', [0.16, -0.79, 0.1], [1.75, -1.0, 0.4]);

    /* ٧، ٨ شعيرات دموية: شبكة يتدرج لونها من الأحمر (مؤكسج) إلى الأزرق (غير مؤكسج) */
    const cA = new THREE.Color(PAL.artery).convertSRGBToLinear(), cV = new THREE.Color(PAL.vein).convertSRGBToLinear();
    function bed(y0, dir, seed) {
      const geos = [];
      for (let i = 0; i < 7; i++) {
        const u = (i - 3) / 3, dep = 0.07 + 0.16 * (1 - Math.abs(u) * 0.5), z = u * 0.14;
        const pts = [[0.31, y0, 0], [0.18, y0 + dir * dep * 0.7, z * 0.6], [0.06 * Math.sin(i + seed), y0 + dir * dep, z], [-0.18, y0 + dir * dep * 0.7, z * 0.6], [-0.31, y0, 0]];
        const g = tubeGeo(K, pts, 0.013, null, 40, 6), n = g.attributes.position.count, ring = g.userData.ring, col = new Float32Array(n * 3);
        for (let v = 0; v < n; v++) { const t = Math.floor(v / ring) / Math.max(1, (n / ring) - 1), c = cA.clone().lerp(cV, Math.min(1, Math.max(0, (t - 0.3) / 0.4))); col[v * 3] = c.r; col[v * 3 + 1] = c.g; col[v * 3 + 2] = c.b; }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3)); geos.push(g);
      }
      return merge(K, geos);
    }
    const capMat = () => { const m = K.M(PAL.centriole, { ei: 0, r: 0.4, m: 0.15, flatBump: true }); m.vertexColors = true; return m; };
    const capUp = K.part(B, 'capUp', 'شعيرات دموية في أعلى الجسم', 103, 'يضخ القلب الدم إلى جميع أجزاء الجسم؛ ويبقى الدم المؤكسج منفصلا تماما عن الدم غير المؤكسج.', [0, 1, 0], 0.4);
    K.add(capUp, bed(1.08, 1, 1), capMat());
    K.lab(capUp, 'شعيرات دموية في أعلى الجسم', [0.12, 1.26, 0.05], [1.05, 1.55, 0.4]);
    const capLow = K.part(B, 'capLow', 'شعيرات دموية في أسفل الجسم', 103, 'يضخ القلب الدم إلى جميع أجزاء الجسم؛ ويبقى الدم المؤكسج منفصلا تماما عن الدم غير المؤكسج.', [0, -1, 0], 0.4);
    K.add(capLow, bed(-1.15, -1, 4), capMat());
    K.lab(capLow, 'شعيرات دموية في أسفل الجسم', [0.12, -1.33, 0.05], [1.0, -1.6, 0.4]);

    /* ٩ الدم المؤكسج: الأوعية من الرئتين إلى القلب، ومنه إلى أعلى الجسم وأسفله */
    const oxy = K.part(B, 'oxy', 'الدم المؤكسج', 103, 'عندما يحمل الدم بالأكسجين تنقله أوعية دموية خاصة إلى القلب، الذي يضخه إلى جميع أجزاء الجسم.', [1, 0, 0.4], 0.4);
    const oMat = MM(K, PAL.artery, { ei: 0.06, r: 0.38 });
    const ao = [H(0.07, 0.12, 0.02), H(0.05, 0.3, 0), [0.08, 0.86, -0.06], [0.26, 0.92, -0.14], [0.3, 0.7, -0.24], [0.22, 0.2, -0.27], [0.22, -0.4, -0.24], [0.25, -0.9, -0.15], [0.31, -1.15, 0]];
    K.add(oxy, tubeGeo(K, ao, 0.05, t => 1 - 0.4 * t, 120, 12), oMat);
    K.add(oxy, tubeGeo(K, [[0.1, 0.88, -0.06], [0.22, 1.0, -0.03], [0.31, 1.08, 0]], 0.032, null, 16, 10), oMat);
    K.add(oxy, tubeGeo(K, [[0.22, -0.42, -0.24], [0.14, -0.48, -0.12], [0.04, -0.5, -0.02]], 0.025, t => 1 - 0.3 * t, 20, 8), oMat);
    K.add(oxy, tubeGeo(K, [[0.23, -0.7, -0.22], [0.3, -0.78, -0.08], [0.3, -0.82, 0.04]], 0.025, null, 16, 8), oMat);
    [1, -1].forEach(sd => K.add(oxy, tubeGeo(K, sd > 0 ? [[0.4, 0.36, -0.1], [0.28, 0.4, -0.1], H(0.1, 0.11, -0.05)] : [[-0.4, 0.36, -0.1], [-0.2, 0.4, -0.26], [0.06, 0.42, -0.22], H(0.1, 0.12, -0.06)], 0.028, null, 24, 8), oMat));
    K.lab(oxy, 'الدم المؤكسج', [0.22, -0.25, -0.22], [1.85, -0.45, 0.4]);

    /* ١٠ الدم غير المؤكسج: الأوعية من الجسم إلى القلب، ومنه إلى الرئتين */
    const deo = K.part(B, 'deoxy', 'الدم غير المؤكسج', 103, 'يبقى الدم المؤكسج منفصلا تماما عن الدم غير المؤكسج، وهذا الفصل يجعل توصيل المواد الغذائية والأكسجين أكثر فاعلية.', [-1, 0, 0.4], 0.4);
    const dMat = MM(K, PAL.vein, { ei: 0.06, r: 0.38 });
    K.add(deo, tubeGeo(K, [[-0.31, 1.08, 0], [-0.31, 0.86, 0.02], [-0.2, 0.68, 0.04], H(-0.1, 0.13, 0.02)], 0.042, null, 40, 12), dMat);
    K.add(deo, tubeGeo(K, [[-0.31, -1.15, 0], [-0.42, -0.9, -0.1], [-0.38, -0.5, -0.14], [-0.28, -0.18, -0.06], H(-0.14, -0.14, 0.02), H(-0.1, 0.02, 0.02)], 0.048, null, 90, 12), dMat);
    K.add(deo, tubeGeo(K, [[-0.3, -0.82, 0.04], [-0.36, -0.68, 0.08], [-0.28, -0.53, 0.12]], 0.025, null, 16, 8), dMat);
    const pa = [H(-0.06, -0.04, 0.06), H(-0.03, 0.2, 0.13), [0, 0.8, 0.16]];
    K.add(deo, tubeGeo(K, pa, 0.036, null, 24, 10), dMat);
    [1, -1].forEach(sd => K.add(deo, tubeGeo(K, [[0, 0.8, 0.16], [0.22 * sd, 0.74, 0.1], [0.4 * sd, 0.58, 0.04]], 0.028, t => 1 - 0.2 * t, 20, 8), dMat));
    K.lab(deo, 'الدم غير المؤكسج', [-0.42, -0.85, -0.08], [-1.8, -1.0, 0.4]);

    /* انقباض الحجاب الحاجز في الشهيق (يستعمل في خطوة بخطوة) */
    function breathe(on) {
      dome.scale.set(1, on ? 0.3 : 1, 0.6); dome.position.y = on ? -0.26 : -0.22;
      lungs.forEach(l => l.scale.set(on ? 1.1 : 1, 1.6 * (on ? 1.08 : 1), 0.9 * (on ? 1.1 : 1)));
    }

    B.root.rotation.set(0.12, -0.25, 0);
    K.views(B, {
      xray: ['heart'],
      cutaway: { parts: ['heart', 'lung', 'liver', 'diaphragm'], normal: [0, 0, -1], point: [0, 0, 0.0] },
      steps: [
        { caption: 'الحجاب الحاجز طبقة عضلية تقع تحت الرئتين، وتفصل بين التجويف الصدري والتجويف البطني.', sourcePage: 103, parts: ['diaphragm', 'lung'] },
        { caption: 'عندما تنقبض عضلة الحجاب الحاجز يستقيم ويصبح مستويا، فيزداد حجم التجويف الصدري ويدخل الهواء إلى الرئتين.', sourcePage: 103, parts: ['diaphragm', 'lung'] },
        { caption: 'عندما يدخل الهواء إلى الرئتين ينتقل الأكسجين بعملية الانتشار إلى الأوعية الدموية.', sourcePage: 103, parts: ['lung', 'oxy'] },
        { caption: 'عندما يحمل الدم بالأكسجين تنقله أوعية دموية خاصة إلى القلب، الذي يضخه إلى جميع أجزاء الجسم.', sourcePage: 103, parts: ['heart', 'oxy', 'capUp', 'capLow'] },
        { caption: 'للثدييات قلب رباعي الحجرات، وكما في الطيور يبقى الدم المؤكسج منفصلا تماما عن الدم غير المؤكسج.', sourcePage: 103, parts: ['heart', 'septum'] },
        { caption: 'فصل الدم المؤكسج عن الدم غير المؤكسج يجعل توصيل المواد الغذائية والأكسجين أكثر فاعلية.', sourcePage: 103, parts: ['deoxy', 'liver', 'gut', 'capLow'] }
      ],
      onStep: i => breathe(i === 1)
    });
  });

  /* =================================================================
   * 4-2 طرائق التكاثر في تحت طوائف الثدييات الثلاث
   *   يسار: الثدييات الأولية — البيض وجنين منقار البط (الشكل 4-10، ص ١٠٧)
   *   وسط: الثدييات الكيسية — الجراب وصغير الكنغر والغدد اللبنية (الشكل 4-12 والنص، ص ١٠٨)
   *   يمين: الثدييات المشيمية — الرحم والمشيمة والجنين (النص، ص ١٠٥ و١٠٩)
   * ================================================================= */
  D('b21_4_2', {
    name: 'طرائق التكاثر في الثدييات', chapter: 4, lesson: '4-2', sourcePage: 107, explode: EX2,
    alt: 'مجسم يقارن طرائق تكاثر تحت طوائف الثدييات الثلاث: بيضة مفتوحة فيها جنين منقار البط من الثدييات الأولية، وجراب من الجلد والشعر يطل منه صغير الكنغر وفيه الغدد اللبنية من الثدييات الكيسية، ورحم ينمو فيه الجنين وتغذيه المشيمة من الثدييات المشيمية.'
  }, (K, B) => {
    const THREE = K.THREE, PAL = K.PAL, PI = Math.PI;
    const XA = -1.2, XC = 1.2;   /* مركزا المحطتين الجانبيتين */

    /* ١ البيض: بيضة جلدية مفتوحة من الأمام */
    const egg = K.part(B, 'egg', 'البيض', 107, 'الثدييات الأولية ثدييات تتكاثر بوضع البيض؛ يضع منقار البط بيضا كالبيض الذي تضعه الزواحف.', [0, 0.3, -1], 0.8);
    const eg = new THREE.SphereGeometry(1, K.seg(64), K.seg(44)), ea = eg.attributes.position;
    for (let i = 0; i < ea.count; i++) { const y = ea.getY(i), t = 1 - 0.07 * y; ea.setXYZ(i, ea.getX(i) * 0.36 * t, y * 0.47, ea.getZ(i) * 0.36 * t); }
    cutWindow(eg, [0, 0.02], [0.24, 0.3], 1.7);
    K.add(egg, K.organic(eg, 0.006, 6, 2), MM(K, PAL.shell, { r: 0.55, ei: 0.05, m: 0.05, double: true }), [XA, 0, 0]);
    K.lab(egg, 'البيض', [XA - 0.3, 0.25, 0.12], [-2.0, 1.1, 0.4]);

    /* ٢ جنين منقار البط: جسم ملتف ومنقار يشبه منقار البطة */
    const me = K.part(B, 'monoEmb', 'جنين منقار البط', 107, 'عندما تفقس البيضة يحصل الجنين على الغذاء من غدد الحليب الخاصة بأمه.', [-1, -0.3, 1], 0.5);
    const eMat = MM(K, PAL.brain, { r: 0.45, ei: 0, m: 0.3 });
    const A = (x, y, z) => [XA + x, y, z || 0];
    K.add(me, tubeGeo(K, [A(-0.06, 0.12, 0), A(0.08, 0.14, 0), A(0.16, 0.02, 0), A(0.14, -0.13, 0), A(0.03, -0.2, 0), A(-0.08, -0.15, 0), A(-0.06, -0.06, 0.02)], 0.1, t => t < 0.15 ? 0.8 + 1.3 * t : Math.max(0.25, 1 - 0.85 * (t - 0.15)), 70, 14), eMat);
    K.blob(me, 0.1, PAL.brain, { amp: 0.006, freq: 18, seed: 3, material: eMat }, A(-0.11, 0.13, 0.02), [1.05, 0.95, 0.9]);
    K.lathe(me, K.smoothProfile([[0.001, 0], [0.05, 0.02], [0.065, 0.08], [0.06, 0.14], [0.001, 0.17]], 18), PAL.co2, { seg: 20, material: MM(K, PAL.co2, { r: 0.35, ei: 0.04 }) }, A(-0.17, 0.08, 0.04), [0.4, 0, 2.3], [1, 1, 0.45]);
    K.inst(me, new THREE.SphereGeometry(0.016, K.seg(10), K.seg(8)), MM(K, PAL.eye, { r: 0.2 }), [{ p: A(-0.14, 0.17, 0.08) }, { p: A(-0.14, 0.17, -0.08) }]);
    const bud = tubeGeo(K, [[0, 0, 0], [0.03, -0.04, 0.02], [0.05, -0.07, 0.03]], 0.025, t => 1 - 0.4 * t, 8, 8);
    K.inst(me, bud, eMat, [{ p: A(0.0, 0.0, 0.07) }, { p: A(0.0, 0.0, -0.07), r: [PI, 0, PI] }, { p: A(0.08, -0.1, 0.07), r: [0, 0, 0.8] }, { p: A(0.08, -0.1, -0.07), r: [PI, 0, PI - 0.8] }]);
    K.lab(me, 'جنين منقار البط', A(0.12, -0.08, 0.08), [-2.05, -0.9, 0.4]);

    /* ٣ الجراب: كيس من الجلد والشعر على جسم الأم الخارجي */
    const pouch = K.part(B, 'pouch', 'الجراب', 108, 'يزحف الصغير بعد الولادة مباشرة نحو الجراب المكون من الجلد والشعر على جسم الأم الخارجي.', [0, 0.3, -1], 0.8);
    const fur = MM(K, PAL.fur, { r: 0.55, ei: 0, m: 0.0, double: true });
    /* جدار بطن الأم خلف الجراب */
    const wOut = K.smoothOutline([[0, -0.7], [0.34, -0.58], [0.44, -0.15], [0.42, 0.25], [0.28, 0.5], [0, 0.56], [-0.28, 0.5], [-0.42, 0.25], [-0.44, -0.15], [-0.34, -0.58], [0, -0.7]], 56);
    K.sheet(pouch, wOut, 0.05, PAL.fur, { material: fur, bend: -0.55, bevel: 0.02, curve: 20 }, [0, 0.02, -0.18]);
    /* الكيس: نصف دوراني أمام الجدار، فوهته إلى الأعلى */
    const pProf = K.smoothProfile([[0.001, -0.6], [0.2, -0.56], [0.34, -0.4], [0.38, -0.18], [0.36, 0.02], [0.33, 0.14]], 36);
    const pg = new THREE.LatheGeometry(pProf.map(p => new THREE.Vector2(p[0], p[1])), K.seg(40), -PI / 2, PI);
    K.organic(pg, 0.008, 6, 5);
    K.add(pouch, pg, fur, [0, 0, -0.16], null, [1, 1, 1.15]);
    const rim = []; for (let i = 0; i <= 12; i++) { const ph = -PI / 2 + PI * i / 12; rim.push([0.33 * Math.sin(ph), 0.14, -0.16 + 0.33 * 1.15 * Math.cos(ph)]); }
    K.add(pouch, tubeGeo(K, rim, 0.028, null, 40, 8), fur);
    /* الشعر على سطح الكيس الخارجي (تكرارات بخامة واحدة) */
    const hair = new THREE.ConeGeometry(0.008, 0.05, 5, 1); hair.translate(0, 0.025, 0);
    const hl = [], R = K.rng(7);
    for (let i = 0; i < 220; i++) {
      const y = -0.52 + 0.64 * R(), ph = -PI / 2 + 0.08 + (PI - 0.16) * R(), r = Math.max(0.05, (function () { for (let k = 1; k < pProf.length; k++) if (pProf[k][1] >= y) return pProf[k][0]; return 0.33; })());
      const n = [Math.sin(ph), 0.15, Math.cos(ph) * 1.15];
      hl.push({ p: [r * Math.sin(ph), y, -0.16 + r * 1.15 * Math.cos(ph)], q: K.alignY(n), s: 0.8 + 0.5 * R() });
    }
    K.inst(pouch, hair, MM(K, PAL.fur, { r: 0.55, ei: 0, m: 0.0 }), hl);
    K.lab(pouch, 'الجراب', [-0.2, -0.32, 0.22], [-0.75, -1.45, 0.4]);

    /* ٤ صغير الكنغر: جسمه داخل الجراب ورأسه يطل من فوهته */
    const joey = K.part(B, 'joey', 'صغير الكنغر', 108, 'يستمر نمو الصغير داخل الجراب، في حين يغذى بالحليب الذي تفرزه الغدد اللبنية للأم.', [0, 1, 0.4], 0.5);
    const jMat = MM(K, PAL.brain, { r: 0.5, ei: 0, m: 0.3 });
    K.blob(joey, 0.22, PAL.brain, { amp: 0.012, freq: 9, seed: 8, material: jMat }, [0, -0.2, 0.0], [1, 1.02, 0.85]);
    K.add(joey, tubeGeo(K, [[0, -0.06, 0.03], [0, 0.05, 0.06], [0, 0.14, 0.09]], 0.1, t => 1 - 0.2 * t, 12, 14), jMat);
    K.blob(joey, 0.12, PAL.brain, { amp: 0.006, freq: 14, seed: 9, material: jMat }, [0, 0.21, 0.1], [0.9, 0.85, 1.1]);
    K.lathe(joey, K.smoothProfile([[0.07, 0], [0.062, 0.06], [0.044, 0.11], [0.02, 0.15], [0.001, 0.16]], 18), PAL.brain, { seg: 20, material: jMat }, [0, 0.19, 0.18], [1.3, 0, 0], [1, 1, 0.85]);
    K.inst(joey, new THREE.SphereGeometry(0.017, K.seg(10), K.seg(8)), MM(K, PAL.eye, { r: 0.2 }), [{ p: [0.06, 0.25, 0.2] }, { p: [-0.06, 0.25, 0.2] }, { p: [0, 0.17, 0.34], s: 0.9 }]);
    const ear = K.smoothOutline([[0, 0], [0.05, 0.06], [0.045, 0.16], [0, 0.22], [-0.045, 0.16], [-0.05, 0.06], [0, 0]], 24);
    [1, -1].forEach(sd => K.sheet(joey, ear, 0.012, PAL.brain, { material: jMat, bend: 2.2, bevel: 0.005, curve: 12 }, [0.06 * sd, 0.29, 0.06], [-0.3, 0, -0.4 * sd]));
    [1, -1].forEach(sd => K.add(joey, tubeGeo(K, [[0.11 * sd, -0.04, 0.12], [0.11 * sd, 0.07, 0.2], [0.1 * sd, 0.13, 0.24]], 0.03, t => 1 - 0.35 * t, 12, 8), jMat));
    K.lab(joey, 'صغير الكنغر', [-0.07, 0.27, 0.15], [-0.55, 1.45, 0.4]);

    /* ٥ الغدد اللبنية: على الجدار الداخلي للجراب */
    const gl = K.part(B, 'glands', 'الغدد اللبنية', 108, 'يغذى الصغير داخل الجراب بالحليب الذي تفرزه الغدد اللبنية للأم.', [0, -1, 0.4], 0.45);
    const gMat = MM(K, PAL.adp, { r: 0.45, ei: 0.05 });
    const GP = [[-0.12, -0.46], [0.12, -0.46], [-0.2, -0.32], [0.2, -0.32]];
    GP.forEach((p, i) => K.blob(gl, 0.07, PAL.adp, { amp: 0.01, freq: 26, seed: 12 + i, material: gMat }, [p[0], p[1], -0.04], [1.1, 0.8, 0.7]));
    K.inst(gl, new THREE.ConeGeometry(0.018, 0.05, K.seg(10), 1), MM(K, PAL.reproductive, { r: 0.4, ei: 0.05 }), GP.map(p => ({ p: [p[0], p[1], 0.02], r: [PI / 2, 0, 0] })));
    K.lab(gl, 'الغدد اللبنية', [0.13, -0.46, 0.02], [0.75, -1.45, 0.4]);

    /* ٦ الرحم: عضو عضلي يشبه الكيس، مفتوح من الأمام */
    const ut = K.part(B, 'uterus', 'الرحم', 105, 'الرحم عضو عضلي يشبه الكيس، ينمو فيه الجنين في معظم الثدييات.', [0, 0.3, -1], 0.8);
    const uProf = K.smoothProfile([[0.001, -0.64], [0.1, -0.62], [0.12, -0.52], [0.22, -0.42], [0.37, -0.22], [0.44, 0.04], [0.4, 0.3], [0.25, 0.47], [0.001, 0.52]], 48);
    [[1, PAL.reproductive, 0.55], [0.9, PAL.petal, 0.5]].forEach((L, i) => {
      const g = new THREE.LatheGeometry(uProf.map(p => new THREE.Vector2(p[0] * L[0], p[1] * (i ? 0.95 : 1))), K.seg(48));
      cutWindow(g, [0, 0.0], [0.3, 0.38], 3.1 + i);
      K.organic(g, 0.006, 6, 7 + i);
      K.add(ut, g, MM(K, L[1], { r: L[2], ei: 0.05, m: 0.08, double: true }), [XC, 0, 0]);
    });
    K.lab(ut, 'الرحم', [XC + 0.4, -0.2, 0.12], [2.1, -0.95, 0.4]);

    /* ٧ المشيمة: قرص على الجدار الداخلي للرحم، يتصل بالجنين */
    const pl = K.part(B, 'placenta', 'المشيمة', 105, 'المشيمة هي العضو الذي يوفر الغذاء والأكسجين للجنين، ويخلصه من الفضلات.', [1, 0.6, 0], 0.45);
    const plMat = MM(K, PAL.liver, { r: 0.4, ei: 0.05 });
    K.lathe(pl, K.smoothProfile([[0.001, -0.035], [0.12, -0.03], [0.2, -0.008], [0.21, 0.01], [0.15, 0.03], [0.001, 0.04]], 24), PAL.liver, { seg: 32, amp: 0.008, freq: 22, seed: 13, material: plMat }, [XC + 0.06, 0.22, -0.25], [-1.0, 0, -0.25]);
    K.lab(pl, 'المشيمة', [XC + 0.18, 0.3, -0.2], [1.55, 1.35, 0.4]);

    /* ٨ الجنين: ملتف داخل الرحم */
    const fe = K.part(B, 'fetus', 'الجنين', 105, 'يتم تغذية الجنين عن طريق المشيمة في أثناء نموه داخل الرحم قبل أن يولد.', [1, -0.2, 1], 0.45);
    const fMat = MM(K, PAL.brain, { r: 0.45, ei: 0, m: 0.3 });
    const F = (x, y, z) => [XC + x, y, z || 0];
    K.add(fe, tubeGeo(K, [F(-0.08, 0.08, 0), F(0.04, 0.04, 0), F(0.1, -0.08, 0), F(0.08, -0.22, 0), F(-0.02, -0.3, 0), F(-0.12, -0.26, 0.02)], 0.11, t => t < 0.15 ? 0.85 + t : Math.max(0.3, 1 - 0.8 * (t - 0.15)), 64, 14), fMat);
    K.blob(fe, 0.14, PAL.brain, { amp: 0.006, freq: 14, seed: 14, material: fMat }, F(-0.08, 0.13, 0.02), [1, 0.95, 0.92]);
    K.inst(fe, new THREE.SphereGeometry(0.015, K.seg(10), K.seg(8)), MM(K, PAL.eye, { r: 0.2 }), [{ p: F(-0.17, 0.17, 0.1) }, { p: F(-0.17, 0.17, -0.1) }]);
    const limb = tubeGeo(K, [[0, 0, 0], [-0.05, -0.04, 0], [-0.09, -0.04, 0]], 0.026, t => 1 - 0.35 * t, 10, 8);
    K.inst(fe, limb, fMat, [{ p: F(-0.02, -0.02, 0.08) }, { p: F(-0.02, -0.02, -0.08) }, { p: F(0.02, -0.24, 0.08), r: [0, 0, 0.5] }, { p: F(0.02, -0.24, -0.08), r: [0, 0, 0.5] }]);
    K.lab(fe, 'الجنين', F(-0.1, 0.13, 0.13), [2.15, 0.4, 0.4]);

    B.root.rotation.set(-0.12, -0.08, 0);
    K.views(B, {
      xray: ['egg', 'pouch', 'uterus'],
      cutaway: { parts: ['egg', 'pouch', 'uterus'], normal: [0, 0, -1], point: [0, 0, 0.02] },
      steps: [
        { caption: 'تقسم طائفة الثدييات إلى ثلاث تحت طوائف اعتمادا على طريقة تكاثرها: الثدييات الأولية، والثدييات الكيسية، والثدييات المشيمية.', sourcePage: 107, parts: ['egg', 'pouch', 'uterus'] },
        { caption: 'الثدييات الأولية ثدييات تتكاثر بوضع البيض، ومنها منقار البط الذي يضع بيضا كالبيض الذي تضعه الزواحف.', sourcePage: 107, parts: ['egg', 'monoEmb'] },
        { caption: 'عندما تفقس البيضة يحصل الجنين على الغذاء من غدد الحليب الخاصة بأمه.', sourcePage: 107, parts: ['monoEmb'] },
        { caption: 'الثدييات الكيسية لها كيس (جراب) وفترة حمل قصيرة جدا؛ حيث يزحف الصغير بعد الولادة مباشرة نحو الجراب.', sourcePage: 108, parts: ['pouch', 'joey'] },
        { caption: 'يستمر نمو الصغير داخل الجراب، في حين يغذى بالحليب الذي تفرزه الغدد اللبنية للأم.', sourcePage: 108, parts: ['joey', 'glands'] },
        { caption: 'الثدييات المشيمية لها مشيمة، وهي العضو الذي يوفر الغذاء والأكسجين للجنين، ويخلصه من الفضلات.', sourcePage: 109, parts: ['placenta', 'fetus'] },
        { caption: 'ينمو الجنين في رحم الأنثى، وتلد الثدييات المشيمية صغيرا لا يحتاج أن ينمو داخل كيس.', sourcePage: 109, parts: ['uterus', 'fetus'] }
      ]
    });
  });
})();
