/* =====================================================================
 * biology-ksa — js/models/bio21/ch7.js
 * مجسمات الفصل ٧ من «أحياء ٢-١» (التكاثر في النباتات الزهرية)
 *   b21_7_1  أعضاء الزهرة: زهرة جرسية متدلية (الشكل 7-1، ص ١٧٤؛ وص ١٧٥)
 *   b21_7_2  التلقيح والإخصاب المزدوج وتكوين البذرة (الشكل 7-8 والشكل 7-7، ص ١٨٣؛ والشكل 7-9، ص ١٨٤)
 * كل تسمية منقولة حرفيا من الكتاب مع صفحتها. يحمل كسولا عبر registry.js.
 * ===================================================================== */
(function () {
  'use strict';
  const D = window.BioModels21.define;
  /* مخطط التفكيك (meta.explode): البتلة تنزلق إلى الأسفل والخلف، وأعضاء التكاثر تبقى في أماكنها، والسداة وحبوب اللقاح تسحب للخارج */
  const EX1 = { order: ['petal', 'pedicel', 'ovary', 'sepal', 'ovules', 'style', 'stigma'], axis: [0, -0.55, -1], gap: 0.06,
      fixed: ['pedicel', 'ovary', 'ovules', 'sepal', 'style', 'stigma'],
      out: { filament: [-1, 0.1, 0.4], anther: [-1, -0.5, 0.6], pollen: [1, -0.6, 0.6] } };
  /* المبيض يرجع إلى الخلف والبويضة تبقى مع أنبوب اللقاح، والتراكيب الدقيقة في داخلهما تبقى، وأجزاء البذرة تتباعد */
  const EX2 = { order: ['ovary', 'ovule'], axis: [-0.5, 0, -1], gap: 0.06,
      fixed: ['ovule', 'style', 'stigma', 'tube', 'egg', 'polar', 'sperm', 'endosperm'],
      out: { pollen: [0, 1, 0.4], seedcoat: [1, 0.3, -0.6], embryo: [0.4, -0.2, 1] } };

  /* ---------- أدوات هندسية مشتركة لهذا الفصل ---------- */
  /* أنبوب على منحنى ناعم بنصف قطر متغير f(t)؛ raw = عدد مقاطع ثابت للتراكيب الدقيقة المكررة */
  function tubeGeo(K, pts, r, f, segs, rad, raw) {
    const THREE = K.THREE, n = raw ? segs : K.seg(segs || 64), m = raw ? rad : K.seg(rad || 12);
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
  /* دمج هندسات (الموضع والعمودي فقط) في هندسة واحدة لتكرارها باستدعاء رسم واحد */
  function merge(K, list) {
    const THREE = K.THREE; let n = 0, ni = 0;
    list.forEach(g => { if (!g.attributes.normal) g.computeVertexNormals(); n += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let o = 0, io = 0;
    list.forEach(g => {
      const p = g.attributes.position, q = g.attributes.normal;
      pos.set(p.array, o * 3); nor.set(q.array, o * 3);
      if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i++) idx[io++] = a[i] + o; }
      else for (let i = 0; i < p.count; i++) idx[io++] = o + i;
      o += p.count; g.dispose();
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    return geo;
  }
  /* سطح شبكي من دالة f(u, v) ← [x, y, z]؛ u حول المحور و v على امتداده */
  function gridGeo(K, nu, nv, f) {
    const THREE = K.THREE, pos = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f(i / nu, j / nv); pos.push(p[0], p[1], p[2]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    return geo;
  }
  /* كواترنيون من محاور متعامدة (x عرض، y طول، z عمودي) */
  function basisQ(K, xa, ya) {
    const THREE = K.THREE, Y = K.V3(ya[0], ya[1], ya[2]).normalize(), X = K.V3(xa[0], xa[1], xa[2]);
    X.sub(Y.clone().multiplyScalar(X.dot(Y))).normalize();
    const Z = new THREE.Vector3().crossVectors(X, Y);
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  }
  /* تكرارات مع نسخة واحدة عادية (الأقرب إلى at) تثبت عليها نقطة التسمية */
  function instPin(K, g, geo, mat, list, at) {
    let bi = 0, bd = Infinity;
    list.forEach((it, i) => { const d = Math.hypot(it.p[0] - at[0], it.p[1] - at[1], it.p[2] - at[2]); if (d < bd) { bd = d; bi = i; } });
    const it = list[bi], rest = list.filter((_, i) => i !== bi);
    const im = rest.length ? K.inst(g, geo, mat, rest) : null;
    const me = new K.THREE.Mesh(geo, mat); me.position.set(it.p[0], it.p[1], it.p[2]);
    if (it.q) me.quaternion.copy(it.q); else if (it.r) me.rotation.set(it.r[0], it.r[1], it.r[2]);
    const k = it.s === undefined ? 1 : it.s; if (Array.isArray(k)) me.scale.set(k[0], k[1], k[2]); else me.scale.set(k, k, k);
    g.add(me);
    return { im: im, mesh: me, p: it.p, idx: bi };
  }
  /* خامة بلا توهج ذاتي تقريبا حتى تبقى ألوان اللوحة مشبعة تحت إضاءة الاستوديو */
  const MM = (K, c, o) => K.M(c, Object.assign({ ei: 0.03, r: 0.5, m: 0.22 }, o || {}));
  /* أنسجة نباتية مطفأة: طلاء لامع خفيف حتى لا تبهت الأسطح المتجهة إلى الأعلى */
  const MP = (K, c, o) => { const m = MM(K, c, o); m.clearcoat = 0.08; return m; };
  /* قيمة [r, y] على مقطع مرتب عند الكسر t (0 البداية ← 1 النهاية) */
  function at(prof, t) {
    const f = Math.min(prof.length - 1.0001, Math.max(0, t * (prof.length - 1))), i = Math.floor(f), u = f - i;
    const a = prof[i], b = prof[i + 1];
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  }
  /* نصف جسم دوراني (النصف الخلفي z ≤ 0) مع وجه المقطع المسطح عند z = 0، كمقطع طولي في الكتاب */
  function halfSolid(K, prof, inner) {
    const THREE = K.THREE, PI = Math.PI;
    const shell = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(Math.max(0.0005, p[0]), p[1])), K.seg(36), PI / 2, PI);
    const sh = new THREE.Shape();
    prof.forEach((p, i) => i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]));
    for (let i = prof.length - 1; i >= 0; i--) sh.lineTo(-prof[i][0], prof[i][1]);
    if (inner) {
      const h = new THREE.Path();
      inner.forEach((p, i) => i ? h.lineTo(p[0], p[1]) : h.moveTo(p[0], p[1]));
      for (let i = inner.length - 1; i >= 0; i--) h.lineTo(-inner[i][0], inner[i][1]);
      sh.holes.push(h);
    }
    const face = new THREE.ShapeGeometry(sh, K.seg(12)); face.computeVertexNormals();
    shell.computeVertexNormals();
    return merge(K, [shell.toNonIndexed ? shell : shell, face]);
  }

  /* =================================================================
   * 7-1 الأزهار — الشكل 7-1 (ص ١٧٤): زهرة جرسية متدلية في مقطع:
   * عنق الزهرة في الأعلى، ثم المبيض داخل الكأس الخضراء والسبلات حوله، ثم البتلات الملتحمة على هيئة جرس،
   * وفي داخلها الأسدية (الخيط والمتك) حول القلم، والميسم عند فتحة الجرس
   * ================================================================= */
  D('b21_7_1', {
    name: 'أعضاء الزهرة', chapter: 7, lesson: '7-1', sourcePage: 174, explode: EX1,
    alt: 'مجسم لزهرة نموذجية لها أربعة أعضاء: سبلات خضراء تحمي البراعم، وبتلات ملونة تجذب الملقحات، وأسدية تتكون كل منها من الخيط والمتك الذي تتكون فيه حبوب اللقاح، وكربلة تتكون من الميسم والقلم والمبيض الذي يحتوي على البويضات، وكلها متصلة بعنق الزهرة.'
  }, (K, B) => {
    const THREE = K.THREE, PAL = K.PAL, PI = Math.PI, R = K.rng(71);
    const LOBE = k => PI / 2 + k * 2 * PI / 5;            /* أطراف البتلات الخمس (أحدها نحو الناظر) */
    const ALT = k => LOBE(k) + PI / 5;                    /* السبلات والأسدية تتبادل مع البتلات */

    /* ١ عنق الزهرة: ساق رفيعة يتدلى منها الجرس */
    const ped = K.part(B, 'pedicel', 'عنق الزهرة', 174, 'إذا وجدت السبلات والبتلات فإنها تكون عادة متصلة بعنق الزهرة.', [0, 1, 0], 0.4);
    K.add(ped, tubeGeo(K, [[0, 0.98, 0], [0.01, 1.15, 0], [0.07, 1.33, -0.02], [0.2, 1.48, -0.05], [0.36, 1.56, -0.06]], 0.045, t => 1 - 0.3 * t, 40, 12), MP(K, PAL.stem, { r: 0.5 }));
    K.lab(ped, 'عنق الزهرة', [0.07, 1.33, -0.02], [-1.9, 1.5, 0.4]);

    /* ٢ المبيض: كأس خضراء منتفخة فوق قاعدة الجرس */
    const ovary = K.part(B, 'ovary', 'المبيض', 175, 'تتكون الكربلة من ثلاثة أجزاء، هي: الميسم والقلم والمبيض؛ والقلم هو الجزء الذي يربط الميسم بالمبيض.', [0.5, 1, 0.3], 0.35);
    const oProf = K.smoothProfile([[0.001, 0.58], [0.17, 0.6], [0.245, 0.68], [0.26, 0.8], [0.22, 0.92], [0.13, 0.99], [0.05, 1.02], [0.001, 1.025]], 40);
    K.lathe(ovary, oProf, PAL.pistil, { seg: 40, material: MP(K, PAL.pistil, { r: 0.5, double: true }), amp: 0.006, freq: 14, seed: 2 });
    K.lab(ovary, 'المبيض', [0.22, 0.86, 0.1], [2.0, 0.85, 0.4]);

    /* ٣ البويضات داخل المبيض */
    const ovules = K.part(B, 'ovules', 'البويضات', 184, 'قد يحتوي المبيض على واحدة من البويضات أو على عدة مئات، اعتمادا على نوع النبات.', [-1, 0.5, 0.5], 0.4);
    const ovGeo = new THREE.SphereGeometry(0.034, K.seg(12), K.seg(9)); ovGeo.scale(1, 1.3, 1);
    const ovList = [];
    [0, 1, 2].forEach(c => { const a = PI / 2 + c * 2 * PI / 3; for (let i = 0; i < 4; i++) [-1, 1].forEach(sd => { const aa = a + sd * 0.42, rr = 0.11; ovList.push({ p: [rr * Math.cos(aa), 0.69 + i * 0.07 + (sd > 0 ? 0.03 : 0), rr * Math.sin(aa)], r: [R() * 0.6, R() * PI, R() * 0.6] }); }); });
    const oPin = instPin(K, ovules, ovGeo, MM(K, PAL.ovule, { r: 0.4, ei: 0.06 }), ovList, [-0.1, 0.8, 0.1]);
    K.lab(ovules, 'البويضات', oPin.p, [-2.0, 0.95, 0.4]);

    /* ٤ السبلة: خمس سبلات رفيعة مدببة تنفرج من الكأس */
    const sepal = K.part(B, 'sepal', 'السبلة', 174, 'تحمي السبلات براعم الأزهار، وقد تبدو في صورة أوراق خضراء، أو تشبه أوراق البتلات.', [0.3, 1, 0], 0.4);
    const sOut = K.smoothOutline([[0, 0], [0.05, 0.06], [0.048, 0.22], [0.03, 0.42], [0.01, 0.56], [0, 0.6], [-0.01, 0.56], [-0.03, 0.42], [-0.048, 0.22], [-0.05, 0.06], [0, 0]], 36);
    const sGeo = new THREE.ExtrudeGeometry(new THREE.Shape(sOut.map(p => new THREE.Vector2(p[0], p[1]))), { depth: 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 8 });
    { const a = sGeo.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i); a.setZ(i, a.getZ(i) - 0.006 + 0.32 * y * y + 3 * a.getX(i) * a.getX(i)); } a.needsUpdate = true; }
    sGeo.computeVertexNormals();
    const sList = [0, 1, 2, 3, 4].map(k => {
      const a = ALT(k), c = Math.cos(a), s = Math.sin(a);
      return { p: [0.215 * c, 0.66, 0.215 * s], q: basisQ(K, [-s, 0, c], [c * 0.9, 0.42, s * 0.9]) };
    });
    const sPin = instPin(K, sepal, sGeo, MP(K, PAL.sepal, { r: 0.5, double: true }), sList, [0.6, 0.9, 0.3]);
    const sTip = K.V3(0, 0.42, 0.04).applyQuaternion(sPin.mesh.quaternion).add(K.V3(sPin.p[0], sPin.p[1], sPin.p[2]));
    K.lab(sepal, 'السبلة', [sTip.x, sTip.y, sTip.z], [2.0, 1.45, 0.4]);

    /* ٥ البتلة: خمس بتلات ملتحمة على هيئة جرس بفصوص مدببة منثنية عند الفتحة */
    const petal = K.part(B, 'petal', 'البتلة', 174, 'تكون البتلات ملونة عادة، ويمكن أن تجذب الملقحات، وتوفر لها موضعا للوقوف على الزهرة.', [0, -1, 0.4], 0.5);
    const bell = K.smoothProfile([[0.16, 0.64], [0.23, 0.48], [0.33, 0.2], [0.42, -0.15], [0.5, -0.48], [0.6, -0.74], [0.76, -0.92], [0.9, -1.0]], 60);
    const TH = 0.022;
    function bellPt(u, v, off) {
      const phi = u * 2 * PI, lobe = 0.5 + 0.5 * Math.cos(5 * (phi - PI / 2));
      const vmax = 1 - 0.2 * Math.pow(1 - lobe, 1.4), t = v * vmax, p = at(bell, t);
      const rib = 1 + 0.04 * (lobe - 0.5) * Math.min(1, t * 3);
      const curl = t > 0.78 ? Math.pow((t - 0.78) / 0.22, 2) : 0;
      const r = p[0] * rib + 0.06 * curl * lobe - off, y = p[1] - 0.05 * curl * lobe + (off ? 0.006 : 0);
      return [r * Math.cos(phi), y, r * Math.sin(phi)];
    }
    const NV = K.seg(44);
    const bGeo = gridGeo(K, K.seg(90), NV * 2 + 1, (u, w) => { const s = w * (NV * 2 + 1); return s <= NV ? bellPt(u, s / NV, 0) : bellPt(u, Math.max(0, (NV * 2 + 1 - s) / NV), TH); });
    K.add(petal, bGeo, MP(K, PAL.petal, { r: 0.45, double: true }));
    K.lab(petal, 'البتلة', bellPt(0.25 + 0.1 / 5, 0.85, 0), [-2.0, -1.1, 0.4]);

    /* ٦ القلم: يتدلى من المبيض في وسط الجرس */
    const style = K.part(B, 'style', 'القلم', 175, 'القلم هو الجزء الذي يربط الميسم بالمبيض.', [0.8, -0.3, 0.6], 0.35);
    /* قطعتان متصلتان على المحور نفسه: الجزء السفلي الظاهر بين المتوك والميسم يحمل نقطة التسمية */
    const stMat = MP(K, PAL.pistil, { r: 0.45 });
    K.add(style, tubeGeo(K, [[0, 0.62, 0], [0.005, 0.3, 0.005], [0.01, -0.05, 0.01], [0.011, -0.17, 0.01]], 0.034, t => 1 - 0.19 * t, 32, 12), stMat);
    K.add(style, tubeGeo(K, [[0.011, -0.17, 0.01], [0.0115, -0.3, 0.01], [0.012, -0.42, 0.01]], 0.0276, t => 1 - 0.14 * t, 12, 12), stMat);
    K.lab(style, 'القلم', [0.012, -0.3, 0.03], [2.0, -0.15, 0.4]);

    /* ٧ الميسم: ثلاثة فصوص ملتفة عند طرف القلم */
    const stigma = K.part(B, 'stigma', 'الميسم', 175, 'يشكل الميسم قمة الكربلة، وهو المكان الذي يحدث فيه التلقيح.', [0.6, -1, 0.5], 0.4);
    const SG = [0.012, -0.42, 0.01], stG = [];
    [0, 1, 2].forEach(k => {
      const a = PI / 2 + 0.5 + k * 2 * PI / 3, c = Math.cos(a), s = Math.sin(a);
      stG.push(tubeGeo(K, [SG, [SG[0] + 0.04 * c, SG[1] - 0.08, SG[2] + 0.04 * s], [SG[0] + 0.11 * c, SG[1] - 0.13, SG[2] + 0.11 * s], [SG[0] + 0.16 * c, SG[1] - 0.07, SG[2] + 0.16 * s], [SG[0] + 0.13 * c, SG[1] - 0.01, SG[2] + 0.13 * s]], 0.026, t => 1 - 0.55 * t, 24, 10));
    });
    const knob = new THREE.SphereGeometry(0.038, K.seg(14), K.seg(10)); knob.translate(SG[0], SG[1] - 0.01, SG[2]); stG.push(knob);
    K.add(stigma, merge(K, stG), MM(K, PAL.cuticle, { r: 0.45, ei: 0.05 }));
    K.lab(stigma, 'الميسم', [SG[0], SG[1] - 0.1, SG[2] + 0.1], [2.0, -0.6, 0.4]);

    /* ٨ الخيط: خمسة خيوط قصيرة عريضة القاعدة تخرج من قاعدة الجرس (هندسة واحدة مكررة) */
    const fil = K.part(B, 'filament', 'الخيط', 175, 'تتكون السداة من جزأين، هما: الخيط والمتك، والخيط هو الذي يحمل المتك ويدعمه.', [-1, 0.2, 0.3], 0.4);
    const fGeo = tubeGeo(K, [[0.145, 0.6, 0], [0.135, 0.5, 0], [0.11, 0.4, 0], [0.085, 0.32, 0]], 0.03, t => 1 - 0.6 * t, 16, 8, true);
    const rotY = a => [0, -a, 0];                          /* يدير ما رسم عند الزاوية 0 إلى الزاوية a */
    const fList = [0, 1, 2, 3, 4].map(k => ({ p: [0, 0, 0], r: rotY(ALT(k)) }));
    instPin(K, fil, fGeo, MP(K, PAL.ovule, { r: 0.45 }), fList, [0, 0.4, 0.3]);
    const fAt = K.V3(0.11, 0.42, 0).applyEuler(new THREE.Euler(0, -ALT(0), 0));
    K.lab(fil, 'الخيط', [fAt.x, fAt.y, fAt.z], [-2.0, 0.45, 0.4]);

    /* ٩ المتك: متوك طويلة متموجة تحيط بالقلم */
    const anth = K.part(B, 'anther', 'المتك', 175, 'يوجد داخل المتك خلايا تنقسم انقساما منصفا، ثم تنقسم انقسامات متساوية لتكون حبوب اللقاح.', [-1, -0.4, 0.5], 0.45);
    const aPts = [[0.085, 0.32, 0], [0.078, 0.2, 0.012], [0.072, 0.08, -0.01], [0.07, -0.04, 0.012], [0.075, -0.14, 0]];
    const aGeo = tubeGeo(K, aPts, 0.03, t => 0.55 + 0.45 * Math.pow(Math.sin(PI * Math.min(1, t * 1.05 + 0.04)), 0.5), 28, 10, true);
    K.organic(aGeo, 0.004, 40, 4);
    instPin(K, anth, aGeo, MM(K, PAL.stamen, { r: 0.45, ei: 0.05 }), fList, [0, 0.1, 0.3]);
    const aAt = K.V3(0.072, 0.08, 0).applyEuler(new THREE.Euler(0, -ALT(0), 0));
    K.lab(anth, 'المتك', [aAt.x, aAt.y, aAt.z], [-2.0, -0.05, 0.4]);

    /* ١٠ حبوب اللقاح: على المتوك وبعضها على فصوص الميسم */
    const pol = K.part(B, 'pollen', 'حبوب اللقاح', 175, 'تنقسم خلايا المتك لتكون حبوب اللقاح، ويتكون في النهاية مشيجان مذكران داخل كل حبة لقاح.', [1, -0.6, 0.6], 0.4);
    const pGeo = K.organic(new THREE.SphereGeometry(0.016, K.seg(10), K.seg(8)), 0.0025, 260, 5);
    const pList = [];
    [0, 1, 2, 3, 4].forEach(k => {
      const e = new THREE.Euler(0, -ALT(k), 0);
      for (let i = 0; i < 6; i++) { const y = 0.26 - i * 0.075 - R() * 0.03, sd = R() * 2 * PI, v = K.V3(0.074 + 0.026 * Math.cos(sd), y, 0.026 * Math.sin(sd)).applyEuler(e); pList.push({ p: [v.x, v.y, v.z] }); }
    });
    for (let i = 0; i < 7; i++) { const a = PI / 2 + 0.5 + (i % 3) * 2 * PI / 3 + (R() - 0.5) * 0.3, rr = 0.09 + R() * 0.06; pList.push({ p: [SG[0] + rr * Math.cos(a), SG[1] - 0.11 + R() * 0.05, SG[2] + rr * Math.sin(a)] }); }
    const pPin = instPin(K, pol, pGeo, MM(K, PAL.pollen, { r: 0.4, ei: 0.08 }), pList, [0.05, -0.55, 0.15]);
    K.lab(pol, 'حبوب اللقاح', pPin.p, [-2.0, -0.55, 0.4]);

    B.root.rotation.set(-0.22, 0.3, 0.12);
    K.views(B, {
      xray: ['petal', 'ovary'],
      cutaway: { parts: ['petal', 'ovary'], normal: [0, 0, -1], point: [0, 0, 0.02] },
      steps: [
        { caption: 'للزهرة عموما أربعة أعضاء، هي السبلات والبتلات والأسدية وكربلة واحدة أو أكثر.', sourcePage: 174, parts: ['sepal', 'petal', 'filament', 'anther', 'style', 'stigma', 'ovary'] },
        { caption: 'تحمي السبلات براعم الأزهار، وإذا وجدت السبلات والبتلات فإنها تكون عادة متصلة بعنق الزهرة.', sourcePage: 174, parts: ['sepal', 'pedicel'] },
        { caption: 'تكون البتلات ملونة عادة، ويمكن أن تجذب الملقحات، وتوفر لها موضعا للوقوف على الزهرة.', sourcePage: 174, parts: ['petal'] },
        { caption: 'تتكون السداة من الخيط والمتك، والخيط هو الذي يحمل المتك ويدعمه.', sourcePage: 175, parts: ['filament', 'anther'] },
        { caption: 'داخل المتك خلايا تنقسم لتكون حبوب اللقاح، ويتكون مشيجان مذكران داخل كل حبة لقاح.', sourcePage: 175, parts: ['anther', 'pollen'] },
        { caption: 'الكربلة عضو التكاثر الأنثوي، وتتكون من الميسم والقلم والمبيض.', sourcePage: 175, parts: ['stigma', 'style', 'ovary'] },
        { caption: 'يشكل الميسم قمة الكربلة، وهو المكان الذي يحدث فيه التلقيح.', sourcePage: 175, parts: ['stigma', 'pollen'] },
        { caption: 'قد يحتوي المبيض على واحدة من البويضات أو على عدة مئات، اعتمادا على نوع النبات.', sourcePage: 184, parts: ['ovary', 'ovules'] }
      ]
    });
  });

  /* =================================================================
   * 7-2 النباتات الزهرية — الإخصاب المزدوج (الشكل 7-8، ص ١٨٣) ومرحلة التلقيح في دورة الحياة (الشكل 7-7، ص ١٨٣):
   * كربلة فيها حبة لقاح على الميسم، وأنبوب اللقاح ينمو داخل القلم إلى البويضة عبر فتحة النقير ويحمل مشيجين مذكرين،
   * وفي البويضة البييضة والنواتان القطبيتان؛ وبجانبها بذرة في مقطع طولي (الشكل 7-9، ص ١٨٤)
   * ================================================================= */
  D('b21_7_2', {
    name: 'الإخصاب المزدوج وتكوين البذرة', chapter: 7, lesson: '7-2', sourcePage: 183, explode: EX2,
    alt: 'مجسم لكربلة زهرة استقرت على ميسمها حبة لقاح كونت أنبوب اللقاح الذي ينمو داخل القلم نحو المبيض ويحمل مشيجين مذكرين إلى البويضة، وفيها البييضة والنواتان القطبيتان؛ وبجانبها بذرة في مقطع طولي يظهر فيه غلاف البذرة والإندوسبيرم والجنين.'
  }, (K, B) => {
    const THREE = K.THREE, PAL = K.PAL, PI = Math.PI, R = K.rng(72);
    const X0 = -0.72;                                      /* محور الكربلة */

    /* ١ الميسم: قمة مفصصة عريضة */
    const stigma = K.part(B, 'stigma', 'الميسم', 182, 'عندما تستقر حبة لقاح متطابقة على الميسم فإنها تمتص مواد من الميسم، ويبدأ أنبوب اللقاح في التشكل.', [0, 1, 0.3], 0.35);
    const sgProf = K.smoothProfile([[0.001, 1.0], [0.07, 1.02], [0.15, 1.07], [0.19, 1.13], [0.17, 1.18], [0.09, 1.2], [0.001, 1.19]], 24);
    K.lathe(stigma, sgProf, PAL.cuticle, { seg: 40, material: MM(K, PAL.cuticle, { r: 0.45, ei: 0.05 }), amp: 0.018, freq: 16, seed: 6 }, [X0, 0, 0]);
    K.lab(stigma, 'الميسم', [X0 - 0.15, 1.13, 0.08], [-2.0, 0.85, 0.4]);

    /* ٢ القلم */
    const style = K.part(B, 'style', 'القلم', 182, 'ينمو أنبوب اللقاح عادة نحو الأسفل داخل القلم في اتجاه المبيض.', [-0.6, 0.4, 0.6], 0.3);
    K.add(style, tubeGeo(K, [[X0, 1.03, 0], [X0, 0.7, 0], [X0, 0.35, 0], [X0, 0.04, 0]], 0.062, t => 0.9 + 0.2 * t, 32, 16), MP(K, PAL.pistil, { r: 0.45, op: 0.5, double: true }));
    K.lab(style, 'القلم', [X0 - 0.06, 0.5, 0.02], [-2.0, 0.3, 0.4]);

    /* ٣ المبيض: جدار شفاف تظهر من خلاله البويضة */
    const ovary = K.part(B, 'ovary', 'المبيض', 183, 'تنمو بعد الإخصاب كل من البويضة لتكون البذرة والمبيض ليكون الثمرة.', [-1, 0, -0.4], 0.4);
    const ovProf = K.smoothProfile([[0.001, -1.2], [0.2, -1.17], [0.4, -1.02], [0.47, -0.7], [0.44, -0.35], [0.3, -0.1], [0.12, 0.03], [0.07, 0.1]], 44);
    K.lathe(ovary, ovProf, PAL.sepal, { seg: 48, material: MP(K, PAL.sepal, { r: 0.45, op: 0.42, double: true }), amp: 0.006, freq: 10, seed: 3 }, [X0, 0, 0]);
    K.lab(ovary, 'المبيض', [X0 - 0.43, -0.6, 0.1], [-2.0, -0.85, 0.4]);

    /* ٤ البويضة: أغلفة مفتوحة عند فتحة النقير في الأسفل، وفي داخلها الكيس الجنيني */
    const ovule = K.part(B, 'ovule', 'بويضة', 183, 'يصل أنبوب اللقاح إلى البويضة فيمر عبر فتحة النقير؛ وبعد الإخصاب تنمو البويضة لتكون البذرة.', [0.4, 0.3, -1], 0.35);
    const oProf = K.smoothProfile([[0.045, -0.99], [0.1, -0.97], [0.21, -0.88], [0.27, -0.64], [0.25, -0.38], [0.16, -0.2], [0.001, -0.16]], 36);
    K.lathe(ovule, oProf, PAL.ovule, { seg: 40, material: MM(K, PAL.ovule, { r: 0.45, op: 0.5, double: true, ei: 0.05 }) }, [X0, 0, 0]);
    K.lathe(ovule, K.smoothProfile([[0.001, -0.9], [0.09, -0.86], [0.13, -0.66], [0.11, -0.42], [0.001, -0.34]], 20), PAL.egg, { seg: 28, material: MM(K, PAL.egg, { r: 0.4, op: 0.35, ei: 0.08 }) }, [X0, 0, 0]);
    K.lab(ovule, 'بويضة', [X0 + 0.25, -0.45, 0.08], [2.0, -0.2, 0.4]);

    /* ٥ البييضة: قرب فتحة النقير */
    const egg = K.part(B, 'egg', 'بييضة', 183, 'تتحول واحدة من النوى الثلاث الموجودة قرب فتحة النقير إلى البييضة.', [0.6, -0.4, 1], 0.4);
    K.blob(egg, 0.058, PAL.reproductive, { amp: 0.004, material: MM(K, PAL.reproductive, { r: 0.4, ei: 0.08 }) }, [X0, -0.8, 0], [1, 1.15, 1]);
    K.lab(egg, 'بييضة', [X0 + 0.04, -0.8, 0.05], [2.0, -1.35, 0.4]);

    /* ٦ نواتين قطبيتين: في مركز الكيس الجنيني */
    const polar = K.part(B, 'polar', 'نواتين قطبيتين', 183, 'تنتقل نواتان نحو المركز وتسميان النواتين القطبيتين؛ وتتحد معهما نواة المشيج المذكر الثانية لتتشكل خلية ثلاثية المجموعة الكروموسومية (3n).', [0.6, 0.4, 1], 0.4);
    const pnGeo = new THREE.SphereGeometry(0.04, K.seg(16), K.seg(12));
    const pnGeo2 = pnGeo.clone(); pnGeo.translate(X0 - 0.042, -0.6, 0); pnGeo2.translate(X0 + 0.042, -0.58, 0.01);
    K.add(polar, merge(K, [pnGeo, pnGeo2]), MM(K, PAL.nucleus, { r: 0.4, ei: 0.1 }));   /* هندسة واحدة عادية حتى تقع نقطة التسمية على النواتين */
    K.lab(polar, 'نواتين قطبيتين', [X0 + 0.06, -0.58, 0.02], [2.0, -0.78, 0.4]);

    /* ٧ حبة لقاح: على الميسم، بجدار مزخرف */
    const pollen = K.part(B, 'pollen', 'حبة لقاح', 183, 'عندما يحدث التلقيح تكون حبة اللقاح أنبوب اللقاح، وهو امتداد من حبة اللقاح.', [0, 1, 0.4], 0.4);
    const pgGeo = K.organic(new THREE.SphereGeometry(0.05, K.seg(18), K.seg(14)), 0.006, 90, 7);
    const pgList = [{ p: [X0 + 0.03, 1.245, 0.03] }, { p: [X0 - 0.12, 1.2, -0.05], s: 0.9 }, { p: [X0 + 0.11, 1.19, -0.09], s: 0.85 }];
    instPin(K, pollen, pgGeo, MM(K, PAL.pollen, { r: 0.4, ei: 0.08 }), pgList, pgList[0].p);
    K.lab(pollen, 'حبة لقاح', pgList[0].p, [-2.0, 1.4, 0.4]);

    /* ٨ أنبوب اللقاح: من حبة اللقاح داخل القلم ثم حول البويضة إلى فتحة النقير */
    const tube = K.part(B, 'tube', 'أنبوب اللقاح', 183, 'ينمو أنبوب اللقاح عادة نحو الأسفل داخل القلم في اتجاه المبيض، وتنتقل نواتا حبة اللقاح فيه نحو البويضة.', [-0.6, 0, 1], 0.3);
    const tPts = [[X0 + 0.03, 1.22, 0.03], [X0 + 0.01, 1.08, 0.01], [X0, 0.7, 0], [X0, 0.2, 0], [X0 - 0.1, -0.08, 0.06], [X0 - 0.3, -0.35, 0.14], [X0 - 0.34, -0.75, 0.12], [X0 - 0.2, -1.06, 0.06], [X0 - 0.04, -1.08, 0.01], [X0, -1.0, 0], [X0, -0.92, 0]];
    K.add(tube, tubeGeo(K, tPts, 0.018, t => (t > 0.96 ? 1 - 8 * (t - 0.96) : 1), 120, 10), MM(K, PAL.cambium, { r: 0.4, ei: 0.08 }));
    const tCu = new THREE.CatmullRomCurve3(tPts.map(p => K.V3(p[0], p[1], p[2])), false, 'centripetal');
    const tAt = tCu.getPointAt(0.55);
    K.lab(tube, 'أنبوب اللقاح', [tAt.x, tAt.y, tAt.z], [-2.0, -0.25, 0.4]);

    /* ٩ مشيج مذكر: نواتان في طرف أنبوب اللقاح */
    const sperm = K.part(B, 'sperm', 'مشيج مذكر', 183, 'تنقسم النواة المولدة في أثناء نمو أنبوب اللقاح انقساما متساويا، فتشكل بذلك نواتي مشيجين مذكرين ليس لهما أسواط.', [-0.4, -1, 0.6], 0.35);
    const spGeo = new THREE.SphereGeometry(0.022, K.seg(12), K.seg(9));
    const spList = [0.86, 0.92].map(t => { const P = tCu.getPointAt(t), T = tCu.getTangentAt(t); return { p: [P.x, P.y, P.z + 0.004], q: K.alignY([T.x, T.y, T.z]), s: [1, 1.6, 1] }; });
    const spPin = instPin(K, sperm, spGeo, MM(K, PAL.lysosome, { r: 0.35, ei: 0.12 }), spList, spList[0].p);
    K.lab(sperm, 'مشيج مذكر', spPin.p, [-2.0, -1.4, 0.4]);

    /* البذرة في مقطع طولي (الشكل 7-9): إطارها المحلي مائل قليلا */
    const SC = [1.0, 0.72, 0], SR = -0.38;
    const sm = new THREE.Matrix4().compose(K.V3(SC[0], SC[1], SC[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, SR)), K.V3(1, 1, 1));
    const sp = (x, y, z) => { const v = K.V3(x, y, z).applyMatrix4(sm); return [v.x, v.y, v.z]; };
    const coat = K.smoothProfile([[0.001, -0.5], [0.2, -0.45], [0.33, -0.24], [0.36, 0.06], [0.3, 0.32], [0.17, 0.47], [0.001, 0.51]], 40);
    const endo = coat.map(p => [Math.max(0.001, p[0] * 0.88), p[1] * 0.9 + 0.005]);

    /* ١٠ غلاف البذرة */
    const seedcoat = K.part(B, 'seedcoat', 'غلاف البذرة', 184, 'تتصلب الطبقات الخارجية للبويضة وتشكل نسيجا واقيا يسمى غلاف البذرة، في أثناء نضج الإندوسبيرم.', [1, 0.3, -0.6], 0.35);
    const cGeo = halfSolid(K, coat, endo); cGeo.applyMatrix4(sm);
    K.add(seedcoat, cGeo, MM(K, PAL.seedcoat, { r: 0.5, double: true }));
    K.lab(seedcoat, 'غلاف البذرة', sp(0.3, 0.3, 0.01), [2.0, 1.45, 0.4]);

    /* ١١ الإندوسبيرم: نسيج يملأ معظم البذرة */
    const endosperm = K.part(B, 'endosperm', 'الإندوسبيرم', 183, 'تمر الخلية الثلاثية المجموعة الكروموسومية بعدة انقسامات، ويتشكل نسيج يسمى الإندوسبيرم يوفر التغذية للجنين.', [1, 0, 0], 0.3);
    const eGeo = halfSolid(K, endo); eGeo.applyMatrix4(sm);
    K.add(endosperm, eGeo, MP(K, PAL.endosperm, { r: 0.55, double: true }));
    K.lab(endosperm, 'الإندوسبيرم', sp(0.12, 0.25, 0.005), [2.0, 0.95, 0.4]);

    /* ١٢ الجنين: محور قصير عند طرف البذرة السفلي وفلقة ممتدة على الإندوسبيرم */
    const embryo = K.part(B, 'embryo', 'جنين', 183, 'الانقسامات المتعددة للخلية ثنائية المجموعة الكروموسومية تنتج مجموعة من الخلايا تنمو أخيرا فتصبح جنينا طولي الشكل.', [0.4, -0.2, 1], 0.35);
    const ax = tubeGeo(K, [[0.02, -0.4, 0], [-0.06, -0.3, 0], [-0.1, -0.16, 0], [-0.1, -0.04, 0]], 0.045, t => (t < 0.15 ? 0.55 + 3 * t : 1), 24, 12);
    const cot = new THREE.SphereGeometry(1, K.seg(20), K.seg(14)); cot.scale(0.075, 0.2, 0.04); cot.rotateZ(-0.35); cot.translate(-0.04, 0.1, 0);
    K.organic(cot, 0.004, 30, 9);
    const emGeo = merge(K, [ax, cot]); emGeo.applyMatrix4(sm);
    K.add(embryo, emGeo, MM(K, PAL.embryo, { r: 0.45, ei: 0.06 }));
    K.lab(embryo, 'جنين', sp(-0.1, -0.2, 0.03), [2.0, 0.4, 0.4]);

    B.root.rotation.set(0.12, 0.22, 0);
    K.views(B, {
      xray: ['ovary', 'ovule', 'style'],
      cutaway: { parts: ['ovary', 'ovule', 'style', 'stigma'], normal: [0, 0, -1], point: [0, 0, 0.0] },
      steps: [
        { caption: 'عندما تستقر حبة لقاح متطابقة على الميسم فإنها تمتص مواد منه، ويبدأ أنبوب اللقاح في التشكل.', sourcePage: 182, parts: ['pollen', 'stigma'] },
        { caption: 'ينمو أنبوب اللقاح عادة نحو الأسفل داخل القلم في اتجاه المبيض.', sourcePage: 182, parts: ['tube', 'style', 'ovary'] },
        { caption: 'تنقسم النواة المولدة فتشكل نواتي مشيجين مذكرين، ويمر أنبوب اللقاح عبر فتحة النقير إلى البويضة.', sourcePage: 182, parts: ['sperm', 'tube', 'ovule'] },
        { caption: 'تتحد إحدى النواتين مع البييضة مكونة اللاقحة، وتتحد الثانية مع النواتين القطبيتين لتتشكل خلية ثلاثية المجموعة الكروموسومية (3n)؛ فالإخصاب مزدوج.', sourcePage: 182, parts: ['egg', 'polar', 'sperm'] },
        { caption: 'تنمو بعد الإخصاب كل من البويضة لتكون البذرة والمبيض ليكون الثمرة.', sourcePage: 183, parts: ['ovule', 'ovary', 'seedcoat'] },
        { caption: 'تنمو اللاقحة إلى الجنين، ويتشكل نسيج يسمى الإندوسبيرم يوفر التغذية للجنين.', sourcePage: 183, parts: ['embryo', 'endosperm'] },
        { caption: 'تتصلب الطبقات الخارجية للبويضة وتشكل نسيجا واقيا يسمى غلاف البذرة.', sourcePage: 184, parts: ['seedcoat'] }
      ]
    });
  });
})();
