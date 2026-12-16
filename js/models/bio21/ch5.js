/* =====================================================================
 * biology-ksa — js/models/bio21/ch5.js
 * مجسمات الفصل ٥ من «أحياء ٢-١» (مقدمة في النباتات)
 *   b21_5_1  النباتات اللاوعائية: الحزازيات القائمة والحشائش البوقية والحشائش الكبدية (الشكل 5-1، ص ١٢٤؛ 5-3، ص ١٢٦؛ 5-4، ص ١٢٧)
 *   b21_5_2  الخنشار: الطور البوغي والطور المشيجي (الشكل 5-8، ص ١٣١؛ والشكل 5-9، ص ١٣٢)
 *   b21_5_3  المخروطيات: المخاريط والبذور (ص ١٣٣ و١٣٦ و١٣٧؛ والشكل 5-15، ص ١٣٨)
 * كل تسمية منقولة حرفيا من الكتاب مع صفحتها. يحمل كسولا عبر registry.js.
 * ===================================================================== */
(function () {
  'use strict';
  const D = window.BioModels21.define;
  /* مخطط التفكيك (meta.explode): التربة تنزل إلى الأسفل، والنباتات تبقى في أماكنها، وبعض التراكيب تسحب للخارج */
  const EX1 = { order: ['soil'], axis: [0, -1, 0], gap: 0.06,
      fixed: ['carpet', 'stem', 'rhizoids', 'hornG', 'thallus'],
      out: { leaves: [-0.7, 0.5, 0.6], hornS: [0.2, 1, 0], nostoc: [0.5, 0.3, 0.8], leafy: [0, -0.2, 1] } };
  const EX2 = { order: ['soil'], axis: [0, -1, 0], gap: 0.06,
      fixed: ['fronds', 'rhizome', 'roots'],
      out: { veins: [0, 1, 0.5], sori: [0, 0.5, -1], sporangium: [1, 0.4, 0], spores: [1, -0.2, 0.6], gameto: [0.6, -0.3, 1], young: [0.4, 0.4, 1] } };
  const EX3 = { order: ['seedcoat', 'wing'], axis: [0.4, -1, 0.6], gap: 0.06,
      fixed: ['branch', 'needles', 'female', 'embryo', 'cot'],
      out: { male: [-0.6, -0.7, 0.8], pollen: [0, 1, 0.6] } };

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
    list.forEach(g => { n += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; });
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
  /* ورقة صغيرة مغزلية (كرة مسطحة) قاعدتها عند الأصل ومحورها y */
  function leafGeo(K, L, w, th, ws, hs) {
    const g = new K.THREE.SphereGeometry(1, ws || 6, hs || 4);
    g.scale(L * w, L * 0.5, L * th); g.translate(0, L * 0.5, 0);
    return g;
  }
  /* كواترنيون من محاور متعامدة (x عرض، y طول، z عمودي) */
  function basisQ(K, xa, ya) {
    const THREE = K.THREE, Y = K.V3(ya[0], ya[1], ya[2]).normalize(), X = K.V3(xa[0], xa[1], xa[2]);
    X.sub(Y.clone().multiplyScalar(X.dot(Y))).normalize();
    const Z = new THREE.Vector3().crossVectors(X, Y);
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  }
  /* تكرارات مع نسخة واحدة عادية (الأقرب إلى at) تثبت عليها نقطة التسمية: تخطيط التسميات يبحث عن أقرب شبكة إلى البطاقة */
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
  /* أنسجة نباتية مطفأة: طلاء لامع خفيف حتى لا تبهت الأسطح المتجهة إلى الأعلى تحت انعكاس الاستوديو */
  const MP = (K, c, o) => { const m = MM(K, c, o); m.clearcoat = 0.08; return m; };
  /* طبقة تربة بيضوية بسطح علوي مقبب قليلا: ارتفاع السطح عند (x, z) */
  function soilBed(K, g, sx, sz, top, bot, mat) {
    const prof = [[0.001, bot], [0.9, bot], [0.97, bot + 0.04], [1.0, bot + 0.12], [1.0, top - 0.12], [0.985, top - 0.07]];
    for (let i = 0; i <= 12; i++) { const r = 0.95 * (1 - i / 12); prof.push([Math.max(0.001, r), top - 0.074 * r * r]); }
    K.lathe(g, prof, 0, { seg: 56, material: mat }, [0, 0, 0], null, [sx, 1, sz]);
    return (x, z) => { const r2 = (x / sx) * (x / sx) + (z / sz) * (z / sz); return top - 0.074 * r2; };
  }

  /* =================================================================
   * 5-1 النباتات اللاوعائية — الشكل 5-1 (B) ص ١٢٤، الشكل 5-3 ص ١٢٦، الشكل 5-4 ص ١٢٧
   * طبقة تربة رطبة: سجادة الحزازيات القائمة يسارا، والحشائش البوقية خلفا يمينا، والحشائش الكبدية أماما يمينا
   * ================================================================= */
  D('b21_5_1', {
    name: 'النباتات اللاوعائية', chapter: 5, lesson: '5-1', sourcePage: 124, explode: EX1,
    alt: 'مجسم لنباتات لاوعائية صغيرة على تربة رطبة: سجادة من الحزازيات القائمة لكل منها سيقان ورقية وتراكيب شبيهة بالأوراق وأشباه جذور تثبتها في التربة، وحشائش بوقية طورها البوغي يشبه البوق ملتحم بالطور المشيجي، وحشائش كبدية ثالوسية وورقية.'
  }, (K, B) => {
    const THREE = K.THREE, PAL = K.PAL, PI = Math.PI, R = K.rng(51);

    /* ١ التربة */
    const soil = K.part(B, 'soil', 'التربة', 124, 'تنتج الحزازيات القائمة أشباه جذور عديدة الخلايا لتثبتها في التربة أو غيرها من السطوح.', [0, -1, 0], 0.6);
    const gy = soilBed(K, soil, 1.5, 0.95, -0.5, -0.86, MP(K, PAL.cone, { op: 0.72, r: 0.55, double: true }));
    K.lab(soil, 'التربة', [-0.2, -0.72, 0.9], [-0.9, -1.55, 0.4]);

    /* ساق حزاز: منحنى الساق ومواضع أوراقها */
    function shoot(H, n, leafL, seed, ws, hs) {
      const r = K.rng(seed), a = (r() - 0.5) * 0.12, b = (r() - 0.5) * 0.12;
      const pts = [[0, 0, 0], [a * 0.3, H * 0.35, b * 0.3], [a * 0.7, H * 0.7, b * 0.7], [a, H, b]];
      const cu = new THREE.CatmullRomCurve3(pts.map(p => K.V3(p[0], p[1], p[2])));
      const leaves = [];
      for (let i = 0; i < n; i++) {
        const t = 0.1 + 0.88 * i / n, P = cu.getPointAt(t), phi = i * 2.4 + r() * 0.3, tilt = 1.05 - 0.6 * t;
        const L = leafL * (1 - 0.3 * t), g = leafGeo(K, L, 0.22, 0.06, ws, hs);
        g.rotateZ(-tilt); g.rotateY(phi); g.translate(P.x, P.y, P.z); leaves.push(g);
      }
      return { pts: pts, leaves: leaves };
    }
    /* خصلة أشباه جذور: خيوط رفيعة تتدلى في التربة */
    function rhizoidGeo(Lr, k, seed) {
      const r = K.rng(seed), list = [];
      for (let i = 0; i < k; i++) {
        const ang = i / k * 2 * PI + r(), sp = 0.04 + r() * 0.05, L = Lr * (0.7 + r() * 0.4), pts = [];
        for (let j = 0; j <= 4; j++) { const u = j / 4; pts.push([Math.cos(ang) * sp * u + 0.012 * Math.sin(u * 7 + i), -L * u, Math.sin(ang) * sp * u + 0.012 * Math.cos(u * 6 + i)]); }
        list.push(tubeGeo(K, pts, 0.0045, t => 1 - 0.6 * t, 6, 3, true));
      }
      return merge(K, list);
    }

    /* ٢ سجادة من الحزازيات (سيقان صغيرة متكررة بخامة واحدة) */
    const carpet = K.part(B, 'carpet', 'سجادة من الحزازيات', 124, 'السجادة الخضراء من الحزازيات القائمة تتكون من مئات من النباتات الحزازية، كل منها له سيقان ورقية وأشباه جذور.', [-1, 0.3, 0], 0.5);
    const sh = shoot(1, 13, 0.24, 7, 5, 3);
    const shGeo = merge(K, [tubeGeo(K, sh.pts, 0.012, t => 1 - 0.5 * t, 8, 6, true)].concat(sh.leaves));
    const spots = [];
    for (let tries = 0; spots.length < 42 && tries < 1500; tries++) {
      const x = -1.32 + R() * 1.2, z = -0.85 + R() * 1.7;
      if ((x / 1.42) * (x / 1.42) + (z / 0.9) * (z / 0.9) > 0.92) continue;
      if (Math.hypot(x + 0.5, z - 0.5) < 0.2) continue;   /* مكان الساق المكبرة */
      if (spots.some(s => Math.hypot(s[0] - x, s[1] - z) < 0.12)) continue;
      spots.push([x, z, 0.36 + R() * 0.2]);
    }
    const cPin = instPin(K, carpet, shGeo, MP(K, PAL.moss, { r: 0.55 }), spots.map(s => ({ p: [s[0], gy(s[0], s[1]) - 0.01, s[1]], r: [(R() - 0.5) * 0.2, R() * 2 * PI, (R() - 0.5) * 0.2], s: [s[2], s[2], s[2]] })), [-1.1, -0.4, -0.3]);
    K.lab(carpet, 'سجادة من الحزازيات', [cPin.p[0], cPin.p[1] + 0.25, cPin.p[2]], [-2.0, 1.25, 0.4]);

    /* ٣ و٤ نبات حزازي مكبر في المقدمة: سيقان ورقية وتراكيب شبيهة بالأوراق */
    const HX = -0.5, HZ = 0.5, HY = gy(HX, HZ) - 0.01, HH = 0.95;
    const stem = K.part(B, 'stem', 'سيقان ورقية', 124, 'كل نبات حزازي له سيقان ورقية وأشباه جذور؛ وبعض الحزازيات له سيقان تنمو عموديا، ولبعضها الآخر سيقان متدلية.', [-0.4, 0.4, 1], 0.5);
    const hs = shoot(HH, 26, 0.2, 21, 8, 5);
    K.add(stem, tubeGeo(K, hs.pts, 0.022, t => 1 - 0.45 * t, 24, 8), MP(K, PAL.stem, { r: 0.5 }), [HX, HY, HZ]);
    K.lab(stem, 'سيقان ورقية', [HX + hs.pts[1][0], HY + HH * 0.32, HZ + 0.02], [-2.1, 0.35, 0.4]);
    const leaves = K.part(B, 'leaves', 'تراكيب شبيهة بالأوراق', 124, 'ليس للحزازيات أوراق حقيقية إلا أن لها تراكيب شبيهة بالأوراق تقوم بعملية البناء الضوئي، وتتكون عادة من طبقة واحدة من الخلايا.', [-0.8, 0.6, 0.6], 0.6);
    K.add(leaves, merge(K, hs.leaves), MP(K, PAL.leaf, { r: 0.5, double: true }), [HX, HY, HZ]);
    K.lab(leaves, 'تراكيب شبيهة بالأوراق', [HX - 0.12, HY + HH * 0.62, HZ + 0.05], [-2.0, 0.95, 0.4]);

    /* ٥ أشباه الجذور (تحت كل ساق في التربة) */
    const rhiz = K.part(B, 'rhizoids', 'أشباه الجذور', 124, 'تنتج الحزازيات القائمة أشباه جذور عديدة الخلايا لتثبتها في التربة، ويمكن للماء وما فيه من مواد مذابة أن تنتشر إلى أشباه الجذور.', [0, -1, 0.4], 0.5);
    const rMat = MM(K, PAL.root, { r: 0.5, ei: 0.05 });
    K.inst(rhiz, rhizoidGeo(0.22, 3, 3), rMat, spots.map(s => ({ p: [s[0], gy(s[0], s[1]) - 0.01, s[1]], r: [0, s[2] * 20, 0], s: [1, 0.8 + s[2], 1] })));
    K.add(rhiz, rhizoidGeo(0.3, 9, 5), rMat, [HX, HY, HZ]);
    K.lab(rhiz, 'أشباه الجذور', [HX + 0.02, HY - 0.2, HZ + 0.03], [-2.0, -0.85, 0.4]);

    /* ٦ الطور المشيجي للحشائش البوقية: وريدة مفصصة مسطحة على التربة */
    const GC = [0.62, 0, -0.32]; GC[1] = gy(GC[0], GC[2]) + 0.01;
    const hornG = K.part(B, 'hornG', 'الطور المشيجي', 126, 'في الحشائش البوقية يلتحم الطور البوغي بالطور المشيجي، وفي كل خلية من خلايا الطورين بلاستيدة خضراء واحدة كبيرة.', [0.6, -0.2, -0.6], 0.4);
    const gOut = [];
    for (let i = 0; i < 72; i++) { const th = i / 72 * 2 * PI; const r = 0.4 * (1 + 0.12 * Math.sin(7 * th) + 0.05 * Math.sin(13 * th + 1)); gOut.push([r * Math.cos(th), r * Math.sin(th)]); }
    gOut.push(gOut[0]);
    K.sheet(hornG, gOut, 0.03, PAL.chloroplast, { material: MP(K, PAL.chloroplast, { r: 0.55, double: true }), bevel: 0.012, bend: 0.32, curl: 0.32 }, GC, [-PI / 2, 0, 0], [1, 0.95, 1]);
    K.lab(hornG, 'الطور المشيجي', [GC[0] + 0.3, GC[1] + 0.05, GC[2] + 0.1], [2.1, 0.45, 0.4]);

    /* ٧ الطور البوغي للحشائش البوقية: قرون رفيعة تخرج من الطور المشيجي */
    const hornS = K.part(B, 'hornS', 'الطور البوغي', 126, 'سميت الحشائش البوقية بهذا الاسم لأن الطور البوغي فيها يشبه البوق (القرن)، وهو ملتحم بالطور المشيجي.', [0.2, 1, 0], 0.5);
    const hGeo = tubeGeo(K, [[0, 0, 0], [0.01, 0.3, 0], [0.035, 0.62, 0.01], [0.03, 0.95, 0]], 0.026, t => (t < 0.08 ? 1.35 - 4 * t : 1.03 - 0.85 * t), 20, 8);
    const horns = [];
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + R() * 0.4, rr = 0.05 + 0.17 * Math.sqrt((i + 0.5) / 11);
      horns.push({ p: [GC[0] + rr * Math.cos(a), GC[1] + 0.02, GC[2] + rr * Math.sin(a)], r: [Math.sin(a) * 0.18, R() * PI, -Math.cos(a) * 0.18], s: [1, 0.75 + R() * 0.45, 1] });
    }
    const hPin = instPin(K, hornS, hGeo, MP(K, PAL.spore, { r: 0.5 }), horns, [GC[0] + 0.2, GC[1], GC[2] + 0.1]);
    K.lab(hornS, 'الطور البوغي', [hPin.p[0] + 0.02, GC[1] + 0.6, hPin.p[2]], [2.0, 1.4, 0.4]);

    /* ٨ البكتيريا الخضراء المزرقة (نوستك): بقع داكنة ضمن نسيج الطور المشيجي */
    const nos = K.part(B, 'nostoc', 'البكتيريا الخضراء المزرقة', 126, 'تنمو البكتيريا الخضراء المزرقة من نوع النوستك في المادة المخاطية داخل أنسجة الحشائش البوقية، وتظهر معها علاقة تعايش.', [0.5, 0.3, 0.8], 0.35);
    const dots = [];
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4 + 0.7, rr = 0.1 + 0.24 * Math.sqrt((i + 0.5) / 22), x = rr * Math.cos(a), y = rr * Math.sin(a);
      dots.push({ p: [GC[0] + x, GC[1] + 0.03 + 0.32 * (x * x + y * y * 0.9), GC[2] - y * 0.95], s: [1, 0.4, 1] });
    }
    const nPin = instPin(K, nos, new THREE.SphereGeometry(0.024, 8, 6), MM(K, PAL.ribosome, { r: 0.35, ei: 0.05 }), dots, [GC[0] + 0.3, GC[1], GC[2] + 0.15]);
    K.lab(nos, 'البكتيريا الخضراء المزرقة', nPin.p, [2.1, -0.2, 0.4]);

    /* ٩ ثالوس الحشائش الكبدية: فصوص مسطحة متفرعة ذات طرف مشقوق */
    const TC = [0.95, 0, 0.42]; TC[1] = gy(TC[0], TC[2]) + 0.01;
    const thal = K.part(B, 'thallus', 'ثالوس الحشائش الكبدية', 127, 'يشبه شكل ثالوس الحشائش الكبدية أجزاء الكبد؛ فجسم الحشائش الثالوسية له تركيب مجزأ ولين، وتنمو موازية لسطح الأرض.', [0.8, -0.3, 0.6], 0.4);
    const lobe = K.smoothOutline([[-0.045, 0], [-0.08, 0.12], [-0.095, 0.26], [-0.07, 0.36], [-0.03, 0.375], [0, 0.34], [0.03, 0.375], [0.07, 0.36], [0.095, 0.26], [0.08, 0.12], [0.045, 0], [-0.045, 0]], 40);
    const lShape = new THREE.Shape(lobe.map(p => new THREE.Vector2(p[0], p[1])));
    const lGeo = new THREE.ExtrudeGeometry(lShape, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 8 });
    { const a = lGeo.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) + 2.6 * a.getX(i) * a.getX(i)); a.needsUpdate = true; }
    lGeo.rotateX(-PI / 2); lGeo.computeVertexNormals();
    const lobes = [];
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * 2 * PI + 0.3, k = 0.9 + R() * 0.3;
      lobes.push({ p: [TC[0], TC[1] + 0.004 * i, TC[2]], r: [0, a, 0], s: [k, 1, k] });
      /* تفرع ثنائي: فصان أصغر عند طرف الفص */
      [-0.42, 0.42].forEach(d => { const L = 0.3 * k, x = TC[0] - Math.sin(a) * L, z = TC[2] - Math.cos(a) * L; lobes.push({ p: [x, TC[1] + 0.01, z], r: [0, a + d, 0], s: [0.6, 1, 0.6] }); });
    }
    const tPin = instPin(K, thal, lGeo, MP(K, PAL.mesophyll, { r: 0.55 }), lobes, [TC[0] + 0.3, TC[1], TC[2] + 0.2]);
    K.lab(thal, 'ثالوس الحشائش الكبدية', tPin.p, [2.1, -0.85, 0.4]);

    /* ١٠ الحشائش الكبدية الورقية: ساق زاحفة تحمل صفين من تراكيب مسطحة رقيقة تشبه الورقة */
    const leafy = K.part(B, 'leafy', 'الحشائش الكبدية الورقية', 127, 'للحشائش الكبدية الورقية سيقان تحمل تراكيب مسطحة رقيقة تشبه الورقة، ولكنها ليست أوراقا حقيقية.', [0, -0.2, 1], 0.4);
    const lp = [[-0.08, 0, 0.66], [0.12, 0, 0.74], [0.32, 0, 0.73], [0.5, 0, 0.66]].map(p => [p[0], gy(p[0], p[2]) + 0.03, p[2]]);
    const lMat = MP(K, PAL.sepal, { r: 0.55 });
    K.add(leafy, tubeGeo(K, lp, 0.014, t => 1 - 0.4 * t, 30, 8), lMat);
    const lcu = new THREE.CatmullRomCurve3(lp.map(p => K.V3(p[0], p[1], p[2]))), lls = [];
    for (let i = 0; i < 24; i++) {
      const t = 0.03 + 0.94 * i / 24, P = lcu.getPointAt(t), T = lcu.getTangentAt(t), s = i % 2 ? 1 : -1, k = 1 - 0.35 * t;
      const side = K.V3(-T.z, 0, T.x).normalize().multiplyScalar(s);
      lls.push({ p: [P.x + side.x * 0.04 * k, P.y + 0.012, P.z + side.z * 0.04 * k], q: basisQ(K, [T.x, T.y, T.z], [side.x, 0.32, side.z]), s: [k, k, k] });
    }
    K.inst(leafy, leafGeo(K, 0.1, 0.42, 0.1, 10, 6), lMat, lls);
    K.lab(leafy, 'الحشائش الكبدية الورقية', [lp[2][0], lp[2][1] + 0.02, lp[2][2]], [1.3, -1.45, 0.4]);

    B.root.rotation.set(0.32, -0.15, 0);
    K.views(B, {
      xray: ['soil'],
      cutaway: { parts: ['soil'], normal: [0, 0, -1], point: [0, 0, 0.1] },
      steps: [
        { caption: 'النباتات اللاوعائية صغيرة، وتنمو عادة في البيئات الرطبة، وتنقل المواد بالانتشار والخاصية الأسموزية.', sourcePage: 124, parts: ['carpet', 'hornG', 'thallus', 'leafy'] },
        { caption: 'ليس للحزازيات أوراق حقيقية إلا أن لها تراكيب شبيهة بالأوراق على سيقانها الورقية.', sourcePage: 124, parts: ['stem', 'leaves'] },
        { caption: 'تنتج الحزازيات القائمة أشباه جذور عديدة الخلايا لتثبتها في التربة.', sourcePage: 124, parts: ['rhizoids', 'stem'] },
        { caption: 'الطور البوغي في الحشائش البوقية يشبه البوق (القرن) ملتحم بالطور المشيجي.', sourcePage: 126, parts: ['hornS', 'hornG'] },
        { caption: 'تنمو البكتيريا الخضراء المزرقة في المادة المخاطية داخل أنسجة الحشائش البوقية، وتظهر معها علاقة تعايش.', sourcePage: 126, parts: ['nostoc', 'hornG'] },
        { caption: 'تصنف الحشائش الكبدية إلى الثالوسية (جسمية) أو ورقية.', sourcePage: 127, parts: ['thallus', 'leafy'] }
      ]
    });
  });

  /* =================================================================
   * 5-2 الخنشار — الشكل 5-8 (ص ١٣١) والشكل 5-9 (ص ١٣٢)
   * الطور البوغي: رايزوم تحت التربة تخرج منه جذور وأوراق (السعفة) تحمل الأكياس البوغية على سطحها السفلي؛
   * ومحفظة أبواغ مكبرة تنطلق منها الأبواغ نحو الطور المشيجي الصغير الذي ينمو منه الطور البوغي الصغير
   * ================================================================= */
  D('b21_5_2', {
    name: 'الطور البوغي والطور المشيجي للخنشار', chapter: 5, lesson: '5-2', sourcePage: 131, explode: EX2,
    alt: 'مجسم للخنشار: طوره البوغي له جذور وساق سميكة تحت الأرض تسمى الرايزوم، وأوراق (السعفة) بها أنسجة وعائية متفرعة، وتقع الأكياس البوغية على السطح السفلي للأوراق وتتكون فيها الأبواغ داخل محفظة الأبواغ؛ والطور المشيجي الدقيق ينمو من بوغ، وينمو منه الطور البوغي بعد الإخصاب.'
  }, (K, B) => {
    const THREE = K.THREE, PAL = K.PAL, PI = Math.PI, R = K.rng(52);

    /* ١ التربة */
    const soil = K.part(B, 'soil', 'التربة', 131, 'للطور البوغي ساق سميكة تحت الأرض تسمى الرايزوم؛ وتموت التراكيب الواقعة فوق سطح التربة لبعض أنواع الخنشار في نهاية فصل النمو.', [0, -1, 0], 0.6);
    const gy = soilBed(K, soil, 1.5, 0.95, -0.55, -1.12, MM(K, PAL.fur, { op: 0.6, r: 0.55, ei: 0.02, m: 0.05, double: true }));
    K.lab(soil, 'التربة', [-1.1, -0.75, 0.55], [-2.0, -1.45, 0.4]);

    /* ٢ الرايزوم: ساق سميكة زاحفة تحت سطح التربة */
    const rhizome = K.part(B, 'rhizome', 'الرايزوم', 131, 'يكون الطور البوغي ساقا سميكة تحت الأرض تسمى الرايزوم، وهو عضو لخزن الغذاء؛ وعندما يبدأ النمو يتحلل الرايزوم المخزن للغذاء ليحرر الطاقة اللازمة.', [0, -0.4, 1], 0.4);
    const rzPts = [[-1.05, -0.74, 0.12], [-0.7, -0.7, 0.02], [-0.3, -0.72, -0.05], [0.1, -0.69, 0.0], [0.42, -0.72, 0.08], [0.62, -0.76, 0.14]];
    K.add(rhizome, tubeGeo(K, rzPts, 0.075, t => (t < 0.06 ? 0.5 + 8 * t : t > 0.9 ? 1 - 4 * (t - 0.9) : 0.98 + 0.06 * Math.sin(t * 19)), 72, 14), MM(K, PAL.seedcoat, { r: 0.5, ei: 0.04 }));
    K.lab(rhizome, 'الرايزوم', [-0.7, -0.66, 0.08], [-2.1, -0.75, 0.4]);
    const rzCu = new THREE.CatmullRomCurve3(rzPts.map(p => K.V3(p[0], p[1], p[2])), false, 'centripetal');

    /* ٣ جذور تخرج من الرايزوم */
    const roots = K.part(B, 'roots', 'جذور', 131, 'يكون الطور البوغي للخنشار جذورا تخرج من الرايزوم في التربة.', [0, -1, 0], 0.4);
    const rootList = [];
    for (let i = 0; i < 13; i++) {
      const P = rzCu.getPointAt(0.05 + 0.9 * i / 12), a = R() * 2 * PI, L = 0.2 + R() * 0.16, pts = [];
      for (let j = 0; j <= 5; j++) { const u = j / 5; pts.push([P.x + Math.cos(a) * 0.1 * u + 0.02 * Math.sin(u * 6 + i), P.y - 0.05 - L * u, P.z + Math.sin(a) * 0.1 * u]); }
      rootList.push(tubeGeo(K, pts, 0.012, t => 1 - 0.75 * t, 12, 5, true));
    }
    K.add(roots, merge(K, rootList), MM(K, PAL.root, { r: 0.5, ei: 0.04 }));
    K.lab(roots, 'جذور', [0.1, -0.9, 0.02], [-1.0, -1.6, 0.4]);

    /* السعفة في إطارها المحلي: عرق رئيس يتقوس في المستوى xy، ووريقات على الجانبين (±z) */
    const rachis = [[0, 0, 0], [0.04, 0.4, 0], [0.18, 0.85, 0], [0.42, 1.15, 0], [0.72, 1.27, 0], [1.0, 1.18, 0]];
    const rCu = new THREE.CatmullRomCurve3(rachis.map(p => K.V3(p[0], p[1], p[2])), false, 'centripetal');
    const pinGeos = [], veinGeos = [], soriLocal = [], NP = 15, ZH = K.V3(0, 0, 1);
    for (let k = 0; k < NP; k++) {
      const t = 0.17 + 0.8 * k / NP, P = rCu.getPointAt(t), T = rCu.getTangentAt(t);
      const L = 0.36 * Math.pow(Math.sin(PI * Math.min(1, (t - 0.1) / 0.95)), 0.55) * (1.08 - 0.45 * t) + 0.05;
      const Nn = new THREE.Vector3().crossVectors(T, ZH).normalize();   /* عمودي الوريقة (السطح العلوي) */
      if (Nn.y < 0) Nn.negate();
      [-1, 1].forEach(sd => {
        const dir = ZH.clone().multiplyScalar(sd * 0.92).add(T.clone().multiplyScalar(0.4)).normalize();
        const X = new THREE.Vector3().crossVectors(dir, Nn).normalize(), Nn2 = new THREE.Vector3().crossVectors(X, dir).normalize();
        const m4 = new THREE.Matrix4().makeBasis(X, dir, Nn2).setPosition(P);
        const g = new THREE.SphereGeometry(1, 8, 5); g.scale(0.045, L * 0.5, 0.008); g.translate(0, L * 0.5, 0);
        /* حافة مسننة خفيفة وانحناء الوريقة إلى الأسفل نحو طرفها */
        const a = g.attributes.position;
        for (let i = 0; i < a.count; i++) { const y = a.getY(i), x = a.getX(i); a.setXYZ(i, x * (1 + 0.12 * Math.sin(y * 70)), y, a.getZ(i) - 0.25 * y * y - 1.4 * x * x); }
        g.computeVertexNormals(); g.applyMatrix4(m4); pinGeos.push(g);
        /* عرق الوريقة (نسيج وعائي) فوق سطحها العلوي */
        const vp = []; for (let j = 0; j <= 3; j++) { const y = L * (0.04 + 0.86 * j / 3); vp.push(K.V3(0, y, 0.011 - 0.25 * y * y).applyMatrix4(m4)); }
        veinGeos.push(tubeGeo(K, vp.map(v => [v.x, v.y, v.z]), 0.0045, t => 1 - 0.6 * t, 6, 3, true));
        /* الأكياس البوغية على السطح السفلي */
        if (k >= 2) [0.36, 0.66].forEach(f => [-1, 1].forEach(s2 => { const y = L * f; soriLocal.push(K.V3(s2 * 0.021, y, -0.012 - 0.25 * y * y - 1.4 * 0.021 * 0.021).applyMatrix4(m4)); }));
      });
    }
    const rTube = tubeGeo(K, rachis, 0.02, t => 1 - 0.8 * t, 40, 7);
    const frondGeo = merge(K, [rTube].concat(pinGeos));
    const rv = []; for (let i = 0; i <= 10; i++) { const P = rCu.getPointAt(0.04 + 0.92 * i / 10), T = rCu.getTangentAt(0.04 + 0.92 * i / 10), Nn = new THREE.Vector3().crossVectors(T, ZH).normalize(); if (Nn.y < 0) Nn.negate(); rv.push([P.x + Nn.x * 0.017, P.y + Nn.y * 0.017, P.z]); }
    const veinGeo = merge(K, veinGeos), rvGeo = tubeGeo(K, rv, 0.006, t => 1 - 0.6 * t, 30, 4, true);
    /* مواضع السعفات على الرايزوم واتجاهاتها (psi حول y) */
    const FR = [[0.2, PI, 1.0], [0.42, 0.55 * PI, 1.08], [0.6, PI * 0.82, 0.95], [0.5, 0.2 * PI, 1.0], [0.78, 0.02, 0.92], [0.3, -0.7 * PI, 0.7]];
    const fInst = FR.map(f => { const P = rzCu.getPointAt(f[0]); return { p: [P.x, P.y + 0.04, P.z], r: [0, f[1], 0], s: [f[2], f[2], f[2]] }; });

    /* ٤ الأوراق (السعفة) */
    const fronds = K.part(B, 'fronds', 'الأوراق (السعفة)', 131, 'الجزء المألوف من الخنشار هو تراكيبه الورقية التي تقوم بعملية البناء الضوئي وتسمى الأوراق (السعفة)، وتشكل جزءا من الطور البوغي.', [0, 1, 0], 0.4);
    instPin(K, fronds, frondGeo, MP(K, PAL.frond, { r: 0.5, double: true }), fInst, fInst[0].p);
    K.lab(fronds, 'الأوراق (السعفة)', [-0.95, 0.55, 0.06], [-2.1, 1.25, 0.4]);

    /* ٥ أنسجة وعائية متفرعة في الأوراق */
    const veins = K.part(B, 'veins', 'أنسجة وعائية', 131, 'تشكل الأوراق جزءا من الطور البوغي للخنشار، وبها أنسجة وعائية متفرعة.', [0, 1, 0.5], 0.4);
    const vMat = MM(K, PAL.xylem, { r: 0.4, ei: 0.08 });
    K.inst(veins, veinGeo, vMat, fInst);
    instPin(K, veins, rvGeo, vMat, fInst, fInst[0].p);   /* عرق السعفة الرئيس (المتصل بالرايزوم) */
    /* موضع تسمية على عرق السعفة اليسرى */
    const fm = new THREE.Matrix4().compose(K.V3(fInst[0].p[0], fInst[0].p[1], fInst[0].p[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, FR[0][1], 0)), K.V3(1, 1, 1));
    const vAt = K.V3(rv[5][0], rv[5][1], rv[5][2]).applyMatrix4(fm);
    K.lab(veins, 'أنسجة وعائية', [vAt.x, vAt.y, vAt.z], [-2.0, 0.55, 0.4]);

    /* ٦ أكياس بوغية على السطح السفلي لأوراق السعفتين المتجهتين نحو الناظر */
    const sori = K.part(B, 'sori', 'أكياس بوغية', 132, 'تكون تكتلات محافظ الأبواغ كيسا بوغيا (بثرة)، وتقع الأكياس البوغية عادة على السطح السفلي للأوراق.', [0, 0.5, -1], 0.35);
    const sList = [];
    [5, 0].forEach(fi => {
      const f = FR[fi], P = rzCu.getPointAt(f[0]);
      const m4 = new THREE.Matrix4().compose(K.V3(P.x, P.y + 0.04, P.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, f[1], 0)), K.V3(f[2], f[2], f[2]));
      soriLocal.forEach(v => { const w = v.clone().applyMatrix4(m4); sList.push({ p: [w.x, w.y, w.z], s: [1, 1, 1] }); });
    });
    const sAt = sList.reduce((a, b) => (b.p[2] + 0.25 * b.p[1] > a.p[2] + 0.25 * a.p[1] ? b : a)).p;
    instPin(K, sori, new THREE.SphereGeometry(0.015, 6, 4), MM(K, PAL.phloem, { r: 0.45, ei: 0.06 }), sList, sAt);
    K.lab(sori, 'أكياس بوغية', sAt, [-2.0, 0.0, 0.4]);

    /* ٧ محفظة الأبواغ (مكبرة): كيس بوغي واحد مقطوع تظهر فيه محافظ الأبواغ على أعناقها */
    const SC = [1.25, 0.95, 0.15];
    const spor = K.part(B, 'sporangium', 'محفظة الأبواغ', 131, 'تتكون أبواغ الخنشار في تراكيب تسمى محفظة الأبواغ، وتكون تكتلات المحافظ كيسا بوغيا (بثرة).', [1, 0.4, 0], 0.4);
    const capProf = K.smoothProfile([[0.001, 0], [0.012, 0.01], [0.012, 0.09], [0.05, 0.13], [0.062, 0.18], [0.05, 0.23], [0.001, 0.25]], 20);
    const capGeo = new THREE.LatheGeometry(capProf.map(p => new THREE.Vector2(Math.max(0.001, p[0]), p[1])), K.seg(14));
    K.organic(capGeo, 0.004, 40, 3);
    const caps = [];
    for (let i = 0; i < 9; i++) { const a = i * 2.4, rr = 0.03 + 0.07 * Math.sqrt(i / 9); caps.push({ p: [SC[0] + rr * Math.cos(a), SC[1], SC[2] + rr * Math.sin(a)], q: K.alignY([Math.cos(a) * rr * 5, 1, Math.sin(a) * rr * 5]), s: [1, 0.85 + 0.25 * R(), 1] }); }
    K.inst(spor, capGeo, MM(K, PAL.cone, { r: 0.4, ei: 0.05 }), caps);
    K.lathe(spor, K.smoothProfile([[0.001, -0.03], [0.1, -0.025], [0.15, -0.01], [0.13, 0.005], [0.001, 0.01]], 16), PAL.frond, { seg: 28, material: MM(K, PAL.frond, { r: 0.5, ei: 0.04 }) }, SC);
    K.lab(spor, 'محفظة الأبواغ', [SC[0], SC[1] + 0.2, SC[2]], [2.0, 1.5, 0.4]);

    /* ٨ أبواغ تنطلق من المحفظة نحو التربة */
    const spores = K.part(B, 'spores', 'أبواغ', 131, 'البوغ خلية تكاثرية أحادية المجموعة الكروموسومية ولها غلاف خارجي صلب، ويمكن أن تنتج مخلوقا حيا جديدا دون أن تتحد بالمشيج.', [1, -0.2, 0.6], 0.35);
    const spList = [];
    for (let i = 0; i < 26; i++) { const u = i / 25, x = SC[0] + 0.05 - 0.05 * u + 0.08 * Math.sin(i * 1.7), y = SC[1] + 0.12 - 1.45 * u, z = SC[2] + 0.12 * u + 0.08 * Math.cos(i * 2.3); spList.push({ p: [x, y, z], s: [1 - 0.3 * u, 1 - 0.3 * u, 1 - 0.3 * u] }); }
    instPin(K, spores, K.organic(new THREE.SphereGeometry(0.02, 8, 6), 0.002, 120, 2), MM(K, PAL.spore, { r: 0.4, ei: 0.06 }), spList, spList[17].p);
    K.lab(spores, 'أبواغ', spList[17].p, [2.1, 0.55, 0.4]);

    /* ٩ الطور المشيجي: صفيحة خضراء صغيرة على شكل قلب فوق التربة */
    const GP = [1.0, 0, 0.42]; GP[1] = gy(GP[0], GP[2]) + 0.015;
    const gameto = K.part(B, 'gameto', 'الطور المشيجي', 131, 'يكون الطور المشيجي الدقيق أصغر من الدبوس عادة، فهو ينمو من بوغ، وله تراكيب تكاثرية ذكرية وأخرى أنثوية.', [0.6, -0.3, 1], 0.4);
    const heart = K.smoothOutline([[0, -0.2], [0.12, -0.12], [0.2, 0.02], [0.17, 0.13], [0.08, 0.16], [0, 0.09], [-0.08, 0.16], [-0.17, 0.13], [-0.2, 0.02], [-0.12, -0.12], [0, -0.2]], 48);
    K.sheet(gameto, heart, 0.02, PAL.sepal, { material: MP(K, PAL.sepal, { r: 0.5, double: true }), bevel: 0.008, bend: 0.9, curl: 0.4 }, GP, [-PI / 2, 0, 0.4]);
    K.lab(gameto, 'الطور المشيجي', [GP[0] - 0.1, GP[1] + 0.02, GP[2] + 0.06], [2.1, -0.75, 0.4]);

    /* ١٠ الطور البوغي الصغير: ينمو من الطور المشيجي بعد الإخصاب */
    const young = K.part(B, 'young', 'الطور البوغي الصغير', 131, 'بعد الإخصاب ينمو الطور البوغي من الطور المشيجي، ويكون معتمدا عليه لفترة وجيزة.', [0.4, 0.4, 1], 0.4);
    const YB = [GP[0] + 0.04, GP[1] + 0.01, GP[2] - 0.04];
    const yMat = MP(K, PAL.leaf, { r: 0.5, double: true });
    K.add(young, tubeGeo(K, [YB, [YB[0] - 0.01, YB[1] + 0.12, YB[2]], [YB[0] + 0.02, YB[1] + 0.24, YB[2] + 0.01]], 0.01, t => 1 - 0.4 * t, 14, 6), yMat);
    const yl = [];
    [[0.24, 0.7], [0.2, -0.9], [0.14, 2.2]].forEach((o, i) => yl.push({ p: [YB[0] + 0.02 - 0.01 * i, YB[1] + o[0], YB[2]], q: K.alignY([Math.cos(o[1]), 0.7, Math.sin(o[1])]), s: [1, 1, 1] }));
    K.inst(young, leafGeo(K, 0.16, 0.5, 0.08, 10, 6), yMat, yl);
    K.lab(young, 'الطور البوغي الصغير', [YB[0], YB[1] + 0.2, YB[2]], [2.1, -0.1, 0.4]);

    B.root.rotation.set(0.22, -0.2, 0);
    K.views(B, {
      xray: ['soil'],
      cutaway: { parts: ['soil'], normal: [0, 0, -1], point: [0, 0, 0.05] },
      steps: [
        { caption: 'تتكون أبواغ الخنشار في تراكيب تسمى محفظة الأبواغ، وتكون تكتلات المحافظ كيسا بوغيا (بثرة).', sourcePage: 131, parts: ['sporangium', 'spores'] },
        { caption: 'تقع الأكياس البوغية عادة على السطح السفلي للأوراق.', sourcePage: 131, parts: ['sori', 'fronds'] },
        { caption: 'يكون الطور المشيجي الدقيق أصغر من الدبوس عادة، فهو ينمو من بوغ، وله تراكيب تكاثرية ذكرية وأخرى أنثوية.', sourcePage: 131, parts: ['gameto', 'spores'] },
        { caption: 'بعد الإخصاب ينمو الطور البوغي من الطور المشيجي، ويكون معتمدا عليه لفترة وجيزة.', sourcePage: 131, parts: ['young', 'gameto'] },
        { caption: 'يكون الطور البوغي جذورا، وساقا سميكة تحت الأرض تسمى الرايزوم، وهو عضو لخزن الغذاء.', sourcePage: 131, parts: ['rhizome', 'roots'] },
        { caption: 'التراكيب الورقية التي تقوم بعملية البناء الضوئي تسمى الأوراق (السعفة)، وبها أنسجة وعائية متفرعة.', sourcePage: 131, parts: ['fronds', 'veins'] }
      ]
    });
  });

  /* =================================================================
   * 5-3 النباتات الوعائية البذرية: غصن صنوبر — المخاريط الذكرية والأنثوية (ص ١٣٦)، والمخروط الخشبي (الشكل 5-15، ص ١٣٨)،
   * وبذرة صنوبر مكبرة لها تراكيب تشبه الأجنحة (الشكل 5-10، ص ١٣٣) وفيها طور بوغي صغير وفلقات (ص ١٣٣)
   * ================================================================= */
  D('b21_5_3', {
    name: 'المخاريط والبذور في المخروطيات', chapter: 5, lesson: '5-3', sourcePage: 136, explode: EX3,
    alt: 'مجسم لغصن صنوبر له أوراق إبرية، ومخاريط ذكرية صغيرة تنتج حبوب اللقاح التي تنتشر عن طريق الرياح، ومخروط أنثوي كبير خشبي يبقى على النبات إلى أن تنضج البذور، وبذرة صنوبر مكبرة لها تراكيب تشبه الأجنحة، وتحتوي على طور بوغي صغير يحيط به نسيج لحمايته، وفلقات.'
  }, (K, B) => {
    const THREE = K.THREE, PAL = K.PAL, PI = Math.PI, R = K.rng(53);

    /* ١ أغصان: غصن رئيس تتفرع منه أغصان أصغر */
    const branch = K.part(B, 'branch', 'أغصان', 136, 'معظم المخروطيات لها مخاريط مذكرة ومخاريط مؤنثة على أغصان مختلفة من الشجرة أو الشجيرة نفسها.', [0, -0.3, -1], 0.3);
    const bMat = MM(K, PAL.cone, { r: 0.55, ei: 0.03 });
    const main = [[-1.45, -0.55, -0.1], [-0.8, -0.2, -0.12], [-0.1, 0.12, -0.1], [0.55, 0.42, -0.08], [1.15, 0.62, -0.05]];
    const twigU = [[-0.25, 0.06, -0.1], [-0.35, 0.45, 0.0], [-0.55, 0.85, 0.06]];   /* غصن علوي للمخاريط الذكرية */
    const twigF = [[0.35, 0.33, -0.09], [0.6, 0.12, 0.0], [0.82, -0.02, 0.04]];     /* غصن يحمل المخروط الأنثوي */
    const twigL = [[-0.95, -0.27, -0.12], [-1.2, 0.1, -0.05], [-1.35, 0.42, 0.0]];
    K.add(branch, merge(K, [
      tubeGeo(K, main, 0.07, t => 1 - 0.55 * t, 60, 12),
      tubeGeo(K, twigU, 0.035, t => 1 - 0.5 * t, 20, 8),
      tubeGeo(K, twigF, 0.04, t => 1 - 0.3 * t, 20, 8),
      tubeGeo(K, twigL, 0.032, t => 1 - 0.5 * t, 20, 8)
    ]), bMat);
    K.lab(branch, 'أغصان', [-0.8, -0.2, -0.05], [-2.0, -1.2, 0.4]);

    /* ٢ أوراق إبرية حول نهايات الأغصان */
    const needles = K.part(B, 'needles', 'أوراق إبرية', 137, 'لمعظم المخروطيات أوراق إبرية، تغطيها طبقة شمعية خارجية من الكيوتين تقلل من فقد الماء.', [0, 0.6, 0.6], 0.3);
    const nGeo = new THREE.CylinderGeometry(0.004, 0.0085, 0.4, 5, 1); nGeo.translate(0, 0.2, 0);
    const nList = [];
    const addNeedles = (pts, from, to, n, spread) => {
      const cu = new THREE.CatmullRomCurve3(pts.map(p => K.V3(p[0], p[1], p[2])));
      for (let i = 0; i < n; i++) {
        const t = from + (to - from) * i / n, P = cu.getPointAt(t), T = cu.getTangentAt(t), a = i * 2.4 + R();
        const side = new THREE.Vector3(-T.y, T.x, 0).normalize(), up = new THREE.Vector3().crossVectors(T, side);
        const d = side.multiplyScalar(Math.cos(a)).add(up.multiplyScalar(Math.sin(a))).multiplyScalar(spread).add(T.clone().multiplyScalar(0.55));
        nList.push({ p: [P.x, P.y, P.z], q: K.alignY([d.x, d.y, d.z]), s: [1, 0.75 + R() * 0.35, 1] });
      }
    };
    addNeedles(main, 0.6, 1.0, 130, 1);
    addNeedles(twigU, 0.35, 1.0, 80, 1);
    addNeedles(twigL, 0.15, 1.0, 100, 1);
    addNeedles(twigF, 0.05, 0.6, 50, 1);
    addNeedles(main, 0.12, 0.42, 60, 1);
    const ndPin = instPin(K, needles, nGeo, MM(K, PAL.leaf, { r: 0.4, ei: 0.04 }), nList, [-1.4, 0.4, 0.1]);
    K.lab(needles, 'أوراق إبرية', ndPin.p, [-2.0, 1.2, 0.4]);

    /* ٣ المخاريط الذكرية: عنقود من مخاريط صغيرة عند قاعدة الغصن العلوي */
    const male = K.part(B, 'male', 'المخاريط الذكرية', 136, 'تنتج المخاريط الذكرية الصغيرة حبوب اللقاح، وتتكون من حراشف تكاثرية تحتوي على المئات من محافظ الأبواغ.', [-0.6, -0.7, 0.8], 0.4);
    const mProf = K.smoothProfile([[0.001, 0], [0.03, 0.01], [0.04, 0.05], [0.04, 0.1], [0.03, 0.14], [0.001, 0.16]], 16);
    const mGeo = new THREE.LatheGeometry(mProf.map(p => new THREE.Vector2(p[0], p[1])), K.seg(14));
    /* حراشف بارزة صغيرة (تموج على الامتداد والدوران) */
    { const a = mGeo.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), ang = Math.atan2(z, x), k = 1 + 0.12 * Math.max(0, Math.sin(y * 120 + ang * 3)); a.setXYZ(i, x * k, y, z * k); } }
    mGeo.computeVertexNormals();
    const mcu = new THREE.CatmullRomCurve3(twigU.map(p => K.V3(p[0], p[1], p[2]))), mList = [];
    for (let i = 0; i < 12; i++) {
      const t = 0.12 + 0.2 * (i / 12), P = mcu.getPointAt(t), a = i * 2.4;
      mList.push({ p: [P.x + 0.04 * Math.cos(a), P.y, P.z + 0.04 * Math.sin(a)], q: K.alignY([Math.cos(a), 0.5, Math.sin(a)]), s: [1, 0.9 + R() * 0.3, 1] });
    }
    const mPin = instPin(K, male, mGeo, MM(K, PAL.stamen, { r: 0.45, ei: 0.05 }), mList, [-0.5, 0.2, 0.1]);
    K.lab(male, 'المخاريط الذكرية', mPin.p, [-2.1, 0.35, 0.4]);

    /* ٤ حبوب اللقاح: تنطلق من المخاريط الذكرية وتحملها الرياح */
    const pollen = K.part(B, 'pollen', 'حبوب اللقاح', 136, 'تتألف حبوب اللقاح -الطور المشيجي للنبات- من أربعة خلايا تنمو من البوغ الصغير، وتنتشر عن طريق الرياح.', [0, 1, 0.6], 0.35);
    const MC = mcu.getPointAt(0.2), pBase = [];
    for (let i = 0; i < 40; i++) { const u = i / 39; pBase.push({ a: [MC.x + 0.1 * Math.sin(i * 2.1), MC.y + 0.05 + 0.08 * Math.cos(i * 1.3), MC.z + 0.12 + 0.08 * Math.sin(i * 3.7)], b: [-0.4 + 1.5 * u + 0.1 * Math.sin(i * 2.9), 0.5 + 0.45 * Math.sin(u * PI) + 0.12 * Math.cos(i * 1.7), 0.3 + 0.12 * Math.sin(i * 4.1)], u: u }); }
    const pGeo = new THREE.SphereGeometry(0.02, 8, 6);
    const pPin = instPin(K, pollen, pGeo, MM(K, PAL.pollen, { r: 0.4, ei: 0.08 }), pBase.map(q => ({ p: q.b })), pBase[20].b), pIM = pPin.im;
    K.lab(pollen, 'حبوب اللقاح', pBase[20].b, [-0.6, 1.6, 0.4]);
    const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), qI = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1);
    function drift(f) {   /* f = 0 عند المخاريط الذكرية ← 1 منتشرة في الهواء */
      let j = 0;
      pBase.forEach((q, i) => {
        const k = Math.min(1, Math.max(0, f * 1.2 - q.u * 0.2)); v.set(q.a[0] + (q.b[0] - q.a[0]) * k, q.a[1] + (q.b[1] - q.a[1]) * k, q.a[2] + (q.b[2] - q.a[2]) * k);
        if (i === pPin.idx) { pPin.mesh.position.copy(v); return; }
        m4.compose(v, qI, s1); pIM.setMatrixAt(j++, m4);
      });
      pIM.instanceMatrix.needsUpdate = true;
    }

    /* ٥ المخاريط الأنثوية: مخروط خشبي كبير متدل من الغصن */
    const female = K.part(B, 'female', 'المخاريط الأنثوية', 136, 'تبقى المخاريط الأنثوية الكبيرة على النبات إلى أن تنضج البذور؛ ويمكن أن توصف مخاريط المخروطيات الأنثوية بأنها خشبية أو لحمية أو عنبية.', [0.8, -0.2, 0.6], 0.4);
    const FC = K.V3(twigF[2][0] + 0.05, twigF[2][1] - 0.02, twigF[2][2]), FD = K.V3(0.25, -1, 0.05).normalize();
    const fq = new THREE.Quaternion().setFromUnitVectors(K.V3(0, 1, 0), FD), FL = 0.78;
    const fMat = MM(K, PAL.cone, { r: 0.5, ei: 0.04 });
    const axGeo = new THREE.LatheGeometry(K.smoothProfile([[0.001, 0], [0.05, 0.02], [0.08, 0.2], [0.07, 0.5], [0.04, 0.7], [0.001, FL]], 20).map(p => new THREE.Vector2(p[0], p[1])), K.seg(16));
    axGeo.computeVertexNormals();
    const ax = K.add(female, axGeo, fMat, [FC.x, FC.y, FC.z]); ax.quaternion.copy(fq);
    /* حرشفة خشبية: لسان سميك ينحني إلى الخارج وطرفه مقبب */
    const scGeo = new THREE.SphereGeometry(1, 10, 6); scGeo.scale(0.085, 0.03, 0.12); scGeo.translate(0, 0, 0.1);
    { const a = scGeo.attributes.position; for (let i = 0; i < a.count; i++) { const z = a.getZ(i); a.setY(i, a.getY(i) + 0.9 * (z - 0.05) * (z - 0.05) * (z > 0.05 ? 1 : 0) + (z > 0.15 ? 0.025 : 0)); } }
    scGeo.computeVertexNormals();
    const scales = [], seedsIn = [], NS = 84;
    for (let i = 0; i < NS; i++) {
      const u = (i + 0.5) / NS, h = 0.05 + 0.68 * u, ang = i * 2.39996, rad = 0.05 + 0.03 * Math.sin(PI * u);
      const w = Math.sin(PI * Math.min(1, u * 1.05 + 0.05)), k = 0.55 + 0.6 * Math.pow(w, 0.7);
      const local = K.V3(rad * Math.cos(ang), h, rad * Math.sin(ang));
      const out = K.V3(Math.cos(ang), 0.35, Math.sin(ang)).normalize();
      /* المحور z للحرشفة يتجه إلى الخارج ومائل نحو قاعدة المخروط */
      const qq = new THREE.Quaternion().setFromUnitVectors(K.V3(0, 0, 1), K.V3(out.x, -0.35, out.z).normalize());
      const wp = local.applyQuaternion(fq).add(FC), wq = fq.clone().multiply(qq);
      scales.push({ p: [wp.x, wp.y, wp.z], q: wq, s: [k, k, k] });
      if (i % 3 === 0 && u > 0.15 && u < 0.85) { const sp = K.V3((rad + 0.06) * Math.cos(ang), h + 0.015, (rad + 0.06) * Math.sin(ang)).applyQuaternion(fq).add(FC); seedsIn.push({ p: [sp.x, sp.y, sp.z], q: wq, s: [0.9, 0.9, 0.9] }); }
    }
    K.inst(female, scGeo, fMat, scales);
    K.inst(female, new THREE.SphereGeometry(0.03, 8, 6), MM(K, PAL.seedcoat, { r: 0.45, ei: 0.04 }), seedsIn.map(s => ({ p: s.p, q: s.q, s: [0.8, 0.6, 1.2] })));
    const fAt = FC.clone().add(FD.clone().multiplyScalar(0.4)).add(K.V3(0.12, 0, 0.1));
    K.lab(female, 'المخاريط الأنثوية', [fAt.x, fAt.y, fAt.z], [2.1, 1.25, 0.4]);

    /* بذرة صنوبر مكبرة في المقدمة: جسم البذرة وجناحها، وداخلها الطور البوغي الصغير والفلقات */
    const SD = [-0.15, -0.95, 0.0], SQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.15, 0.25, -0.75)), SS = 1.35;
    const sp = (x, y, z) => { const w = K.V3(x * SS, y * SS, z * SS).applyQuaternion(SQ); return [SD[0] + w.x, SD[1] + w.y, SD[2] + w.z]; };
    const SE = new THREE.Euler().setFromQuaternion(SQ);

    /* ٦ بذور الصنوبر (غلاف البذرة) */
    const seed = K.part(B, 'seedcoat', 'بذور الصنوبر', 133, 'تنتج النباتات الوعائية البذرية بذورا تحتوي كل واحدة منها عادة على طور بوغي صغير يحيط به نسيج لحمايته.', [0.3, -1, 0.6], 0.4);
    const sProf = K.smoothProfile([[0.001, -0.2], [0.06, -0.185], [0.105, -0.1], [0.115, 0.02], [0.095, 0.12], [0.05, 0.19], [0.001, 0.21]], 30);
    K.lathe(seed, sProf, PAL.seedcoat, { seg: 36, amp: 0.004, freq: 20, seed: 4, material: MM(K, PAL.seedcoat, { op: 0.42, r: 0.45, ei: 0.04, double: true }) }, SD, [SE.x, SE.y, SE.z], [SS, SS, SS * 0.82]);
    K.lab(seed, 'بذور الصنوبر', sp(0.05, -0.12, 0.09), [-1.1, -1.5, 0.4]);

    /* ٧ تراكيب تشبه الأجنحة */
    const wing = K.part(B, 'wing', 'تراكيب تشبه الأجنحة', 133, 'لبذور الصنوبر تراكيب تشبه الأجنحة تمكنها من الانتقال بوساطة الرياح.', [0.4, 1, 0.2], 0.35);
    const wOut = K.smoothOutline([[-0.07, 0.12], [-0.13, 0.3], [-0.15, 0.55], [-0.1, 0.74], [0.0, 0.8], [0.09, 0.72], [0.12, 0.5], [0.11, 0.3], [0.07, 0.12], [0, 0.1], [-0.07, 0.12]], 48);
    K.sheet(wing, wOut, 0.008, PAL.seedcoat, { material: MM(K, PAL.seedcoat, { op: 0.8, r: 0.4, ei: 0.04, double: true }), bevel: 0.004, bend: 0.5, curl: 0.04 }, SD, [SE.x, SE.y, SE.z], [SS, SS, SS]);
    K.lab(wing, 'تراكيب تشبه الأجنحة', sp(0.0, 0.55, 0.02), [-2.0, -0.45, 0.4]);

    /* ٨ طور بوغي صغير (الجنين) داخل البذرة */
    const emb = K.part(B, 'embryo', 'طور بوغي صغير', 133, 'تحتوي البذرة عادة على طور بوغي صغير يحيط به نسيج لحمايته.', [0, -1, 1], 0.35);
    K.add(emb, tubeGeo(K, [sp(0, -0.16, 0), sp(0, -0.06, 0), sp(0, 0.04, 0), sp(0, 0.09, 0)], 0.026 * SS, t => (t < 0.12 ? 0.55 + 3.7 * t : 1 - 0.25 * t), 24, 10), MM(K, PAL.embryo, { r: 0.4, ei: 0.06 }));
    K.lab(emb, 'طور بوغي صغير', sp(0, -0.1, 0.02), [0.9, -1.6, 0.4]);

    /* ٩ الفلقة: فلقات رفيعة عند طرف الطور البوغي الصغير */
    const cot = K.part(B, 'cot', 'الفلقة', 133, 'للبذور فلقة واحدة أو أكثر؛ والفلقة تركيب يخزن الغذاء أو يساعد النبات البوغي الصغير على امتصاص الغذاء.', [1, -0.4, 0.6], 0.35);
    const cList = [];
    for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI, d = K.V3(0.28 * Math.cos(a), 1, 0.28 * Math.sin(a)).applyQuaternion(SQ); cList.push({ p: sp(0.01 * Math.cos(a), 0.09, 0.01 * Math.sin(a)), q: K.alignY([d.x, d.y, d.z]), s: [SS, SS, SS] }); }
    instPin(K, cot, leafGeo(K, 0.085, 0.16, 0.12, 8, 5), MM(K, PAL.pistil, { r: 0.4, ei: 0.06 }), cList, sp(0.05, 0.2, 0.05));
    K.lab(cot, 'الفلقة', sp(0.02, 0.14, 0.02), [2.1, -0.9, 0.4]);

    B.root.rotation.set(0.12, -0.12, 0);
    K.views(B, {
      xray: ['seedcoat'],
      cutaway: { parts: ['seedcoat', 'female'], normal: [0, 0, -1], point: [0, 0, 0.0] },
      steps: [
        { caption: 'تنمو التراكيب التكاثرية لمعظم المخروطيات في مخاريط؛ مخاريط مذكرة ومخاريط مؤنثة على أغصان مختلفة من الشجرة نفسها.', sourcePage: 136, parts: ['male', 'female', 'branch'] },
        { caption: 'تتكون المخاريط الذكرية من حراشف تكاثرية تحتوي على المئات من محافظ الأبواغ، وتنتج حبوب اللقاح.', sourcePage: 136, parts: ['male', 'pollen'] },
        { caption: 'تنتشر حبوب اللقاح عن طريق الرياح.', sourcePage: 136, parts: ['pollen'] },
        { caption: 'تبقى المخاريط الأنثوية الكبيرة على النبات إلى أن تنضج البذور.', sourcePage: 136, parts: ['female'] },
        { caption: 'تحتوي البذرة عادة على طور بوغي صغير يحيط به نسيج لحمايته، وللبذور فلقة واحدة أو أكثر.', sourcePage: 133, parts: ['seedcoat', 'embryo', 'cot'] },
        { caption: 'لبذور الصنوبر تراكيب تشبه الأجنحة تمكنها من الانتقال بوساطة الرياح.', sourcePage: 133, parts: ['wing', 'seedcoat'] },
        { caption: 'تغطي أوراق المخروطيات الإبرية طبقة شمعية خارجية من الكيوتين تقلل من فقد الماء.', sourcePage: 137, parts: ['needles'] }
      ],
      onStep: i => drift(i === 1 ? 0.15 : 1)
    });
  });
})();
