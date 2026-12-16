/* =====================================================================
 * biology-ksa — js/models/bio21/ch9.js
 * مجسمات الفصل ٩ من «أحياء ٢-١» (الطاقة الخلوية)
 *   b21_9_1  جزيء ATP وتحوله إلى ADP (الشكل 9-4، ص ٢٣٩؛ ونص ص ٢٤٠)
 *   b21_9_2  البلاستيدة الخضراء ومرحلتا البناء الضوئي (الشكل 9-5، ص ٢٤٢؛ والشكل 9-8، ص ٢٤٥؛ والشكل 9-9، ص ٢٤٧)
 *   b21_9_3  الميتوكندريون ومراحل التنفس الخلوي (الشكل 9-11، ص ٢٤٩؛ والشكل 9-12، ص ٢٥٠؛ والشكل 9-14، ص ٢٥٢)
 * كل تسمية منقولة حرفيا من الكتاب مع صفحتها. يحمل كسولا عبر registry.js.
 * ===================================================================== */
(function () {
  'use strict';
  const D = window.BioModels21.define;
  /* مخطط التفكيك (meta.explode) */
  const EX1 = { order: ['adp'], axis: [0, 0, 1], gap: 0.05, fixed: ['adp'],
      out: { adenine: [-0.5, 1, 0], ribose: [0, 1, 0.6], triP: [0.4, 1, 0], bond: [0.5, 1, 0.6], h2o: [1, 0.6, 0], phos: [0.3, -1, 0.3], energy: [1, -0.5, 0] } };
  const EX2 = { order: ['outer', 'inner', 'stroma', 'grana', 'thylakoid', 'calvin'], axis: [0, 1, 0], gap: 0.06,
      fixed: ['grana', 'thylakoid', 'calvin'],
      out: { light: [-1, 1, 0], h2o: [-1, -1, 0.3], co2: [1, 1, 0], atp: [0.2, 1, 1], nadph: [0.2, -1, 1], g3p: [1, -1, 0] } };
  const EX3 = { order: ['shell', 'matrix', 'inner', 'etc', 'synthase', 'krebs'], axis: [0, 1, 0], gap: 0.06,
      fixed: ['inner', 'etc', 'synthase', 'krebs'],
      out: { glucose: [-1, 0.5, 0], pyruvate: [-1, -0.4, 0.3], co2: [0, 1, 0.5], nadh: [0.1, -1, 0.6], fadh2: [0.6, -1, 0.4], atp: [1, 0.4, 0.6] } };

  /* ---------- أدوات هندسية مشتركة لهذا الفصل ---------- */
  /* أنبوب على منحنى ناعم بنصف قطر متغير f(t) */
  function tubeGeo(K, pts, r, f, segs, rad, closed) {
    const THREE = K.THREE, n = K.seg(segs || 64), m = K.seg(rad || 12);
    const cu = new THREE.CatmullRomCurve3(pts.map(p => K.V3(p[0], p[1], p[2])), !!closed, 'centripetal');
    const geo = new THREE.TubeGeometry(cu, n, r, m, !!closed);
    if (f) {
      const a = geo.attributes.position;
      for (let i = 0; i <= n; i++) {
        const t = i / n, k = f(t), P = cu.getPointAt(Math.min(1, t));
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
  /* دمج هندسات (الموضع والعمودي فقط) في هندسة واحدة */
  function merge(K, list) {
    const THREE = K.THREE; let n = 0, ni = 0;
    list.forEach(g => { n += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let o = 0, io = 0;
    list.forEach(g => {
      if (!g.attributes.normal) g.computeVertexNormals();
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
  /* أسطح نباتية: طلاء لامع خفيف حتى لا تبهت */
  const MP = (K, c, o) => { const m = MM(K, c, o); m.clearcoat = 0.08; return m; };
  /* مضلع منتظم مستدير الزوايا (حلقات الأدينين والرايبوز ورمز الفوسفات كما في الشكل 9-4) */
  function rpoly(n, r, rot, round) {
    const v = [], out = [], k = round === undefined ? 0.28 : round;
    for (let i = 0; i < n; i++) { const a = rot + i * 2 * Math.PI / n; v.push([r * Math.cos(a), r * Math.sin(a)]); }
    for (let i = 0; i < n; i++) {
      const p = v[(i + n - 1) % n], c = v[i], q = v[(i + 1) % n];
      const a = [c[0] + (p[0] - c[0]) * k * 0.5, c[1] + (p[1] - c[1]) * k * 0.5], b = [c[0] + (q[0] - c[0]) * k * 0.5, c[1] + (q[1] - c[1]) * k * 0.5];
      for (let s = 0; s <= 4; s++) { const t = s / 4, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); }
    }
    out.push(out[0]);
    return out;
  }
  /* صفيحة مشطوفة من مضلع (هندسة فقط، في المستوى xy حول الأصل) */
  function polyGeo(K, outline, depth) {
    const THREE = K.THREE, sh = new THREE.Shape();
    outline.forEach((p, i) => i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: depth, bevelEnabled: true, bevelThickness: depth * 0.4, bevelSize: depth * 0.35, bevelSegments: 2, curveSegments: 4 });
    geo.translate(0, 0, -depth / 2); geo.computeVertexNormals();
    return geo;
  }
  /* سهم: أنبوب ناعم ينتهي برأس مخروطي في اتجاه المماس */
  function arrowGeo(K, pts, r, head) {
    const THREE = K.THREE, cu = new THREE.CatmullRomCurve3(pts.map(p => K.V3(p[0], p[1], p[2])), false, 'centripetal');
    const L = cu.getLength(), hl = head || r * 5, tEnd = Math.max(0.5, 1 - hl / L);
    const body = tubeGeo(K, cu.getPoints(24).filter((_, i, a) => i / (a.length - 1) <= tEnd + 1e-6).map(v => [v.x, v.y, v.z]), r, null, 40, 10);
    const E = cu.getPointAt(tEnd), T = cu.getTangentAt(1);
    const cone = new THREE.ConeGeometry(r * 2.4, hl, K.seg(16)); cone.translate(0, hl / 2, 0);
    cone.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(K.V3(0, 1, 0), T))); cone.translate(E.x, E.y, E.z);
    return merge(K, [body, cone]);
  }
  /* نجمة مسننة (رمز «طاقة» و ATP في أشكال الكتاب): ثماني عشري الوجوه تبرز رؤوسه الأصلية */
  function starGeo(K, r, spike) {
    const THREE = K.THREE, g = new THREE.IcosahedronGeometry(r, 1), a = g.attributes.position, base = new THREE.IcosahedronGeometry(1, 0).attributes.position, v = K.V3(0, 0, 0), b = K.V3(0, 0, 0);
    for (let i = 0; i < a.count; i++) {
      v.set(a.getX(i), a.getY(i), a.getZ(i)); const d = v.clone().normalize(); let best = 0;
      for (let j = 0; j < base.count; j++) { b.set(base.getX(j), base.getY(j), base.getZ(j)).normalize(); best = Math.max(best, d.dot(b)); }
      if (best > 0.999) v.multiplyScalar(spike); a.setXYZ(i, v.x, v.y, v.z);
    }
    base.array && void 0; g.computeVertexNormals();
    return g;
  }
  /* سلسلة ذرات كربون (جلوكوز، بيروفيت، G3P كما ترسمها أشكال الكتاب) مع روابط قصيرة */
  function chainGeo(K, n, r, step, zig) {
    const THREE = K.THREE, list = [], x0 = -(n - 1) * step / 2;
    for (let i = 0; i < n; i++) { const s = new THREE.SphereGeometry(r, K.seg(16), K.seg(12)); s.translate(x0 + i * step, (i % 2 ? 1 : -1) * (zig || 0), 0); list.push(s); }
    for (let i = 0; i < n - 1; i++) {
      const c = new THREE.CylinderGeometry(r * 0.28, r * 0.28, step, K.seg(8)); c.rotateZ(Math.PI / 2 - Math.atan2(2 * (zig || 0) * (i % 2 ? -1 : 1), step));
      c.translate(x0 + (i + 0.5) * step, 0, 0); list.push(c);
    }
    return merge(K, list);
  }
  /* حبة ناقل إلكترون (NADH / NADPH / FADH2): كبسولة ناعمة */
  function pillGeo(K, w, r) {
    const THREE = K.THREE, prof = K.smoothProfile([[0.001, -w / 2 - r], [r * 0.7, -w / 2 - r * 0.7], [r, -w / 2], [r, w / 2], [r * 0.7, w / 2 + r * 0.7], [0.001, w / 2 + r]], 18);
    const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), K.seg(16)); g.rotateZ(Math.PI / 2); g.computeVertexNormals();
    return g;
  }
  /* جزيء CO2: كربون في الوسط وذرتا أكسجين (خامتان، شبكتان) */
  function co2Geo(K, r) {
    const THREE = K.THREE, c = new THREE.SphereGeometry(r * 0.85, K.seg(16), K.seg(12));
    const o1 = new THREE.SphereGeometry(r, K.seg(16), K.seg(12)); o1.translate(-r * 1.55, 0, 0);
    const o2 = new THREE.SphereGeometry(r, K.seg(16), K.seg(12)); o2.translate(r * 1.55, 0, 0);
    return { c: c, o: merge(K, [o1, o2]) };
  }

  /* =================================================================
   * 9-1 جزيء ATP — الشكل 9-4 (ص ٢٣٩): في الأعلى جزيء ATP (أدينين وسكر رايبوز ومجموعة فوسفات ثلاثية) مع الماء،
   * وفي الأسفل ADP (مجموعة فوسفات ثنائية) وفوسفات وطاقة؛ سهمان يكملان الدورة
   * ================================================================= */
  D('b21_9_1', {
    name: 'جزيء الطاقة ATP', chapter: 9, lesson: '9-1', sourcePage: 239, explode: EX1,
    alt: 'مجسم لجزيء ATP الذي يتكون من قاعدة نيتروجينية هي الأدينين وسكر الرايبوز وثلاث مجموعات من الفوسفات، وعند تكسر الرابطة بين مجموعة الفوسفات الثانية والثالثة بوجود الماء يتكون جزيء ADP ومجموعة فوسفات حرة وتتحرر طاقة، ثم يرتبط ADP مع مجموعة فوسفات ليتكون ATP من جديد.'
  }, (K, B) => {
    const THREE = K.THREE, PAL = K.PAL, PI = Math.PI;
    const TY = 0.5, BY = -0.62, TH = 0.1;     /* صف ATP وصف ADP، وسمك الصفائح */
    /* أشكال جزيء النيوكليوتيد (تستعمل في ATP وفي ADP) */
    const hexO = rpoly(6, 0.2, PI / 6, 0.3), penO = rpoly(5, 0.165, 0, 0.3), ribO = rpoly(5, 0.15, PI / 2, 0.3), triO = rpoly(3, 0.105, PI / 2, 0.45);
    const purine = (x, y) => { const h = polyGeo(K, hexO, TH); h.translate(x, y, 0); const p = polyGeo(K, penO, TH); p.translate(x + 0.315, y + 0.0, 0); return merge(K, [h, p]); };
    const bondG = (a, b, r) => tubeGeo(K, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.01], b], r || 0.02, null, 8, 8);

    /* ١ أدينين */
    const ad = K.part(B, 'adenine', 'أدينين', 239, 'جزيء ATP نيوكليوتيد يتكون من قاعدة نيتروجينية هي الأدينين، وسكر الرايبوز، وثلاث مجموعات من الفوسفات.', [-1, 0.5, 0], 0.4);
    const AX = -1.12, AY = TY + 0.36;
    K.add(ad, purine(AX, AY), MM(K, PAL.nitrogen, { r: 0.4, ei: 0.05 }));
    K.add(ad, bondG([AX + 0.2, AY - 0.16, 0], [-0.86, TY + 0.08, 0], 0.018), MM(K, PAL.carbon, { r: 0.5 }));
    K.lab(ad, 'أدينين', [AX, AY, TH], [-2.05, 1.25, 0.4]);

    /* ٢ سكر رايبوز */
    const rib = K.part(B, 'ribose', 'سكر رايبوز', 239, 'سكر الرايبوز أحد مكونات نيوكليوتيد ATP، ويرتبط به الأدينين ومجموعات الفوسفات الثلاث.', [-0.4, -0.3, 0.6], 0.35);
    const RX = -0.78;
    const rg = polyGeo(K, ribO, TH); rg.translate(RX, TY, 0);
    K.add(rib, rg, MM(K, PAL.sepal, { r: 0.45 }));
    K.lab(rib, 'سكر رايبوز', [RX, TY - 0.05, TH], [-2.05, 0.35, 0.4]);

    /* ٣ مجموعة فوسفات ثلاثية: ثلاثة رموز فوسفات متصلة */
    const PX = [-0.44, -0.12, 0.2];
    const tri = K.part(B, 'triP', 'مجموعة فوسفات ثلاثية', 239, 'يتكون جزيء ATP من الأدينين وسكر الرايبوز وثلاث مجموعات من الفوسفات.', [0, 1, 0.2], 0.35);
    const tGeos = PX.map(x => { const g = polyGeo(K, triO, TH * 0.9); g.translate(x, TY - 0.01, 0); return g; });
    tGeos.push(bondG([RX + 0.15, TY, 0], [PX[0] - 0.09, TY, 0]), bondG([PX[0] + 0.09, TY, 0], [PX[1] - 0.09, TY, 0]));
    K.add(tri, merge(K, tGeos), MM(K, PAL.phosphate, { r: 0.4, ei: 0.05 }));
    K.lab(tri, 'مجموعة فوسفات ثلاثية', [PX[1], TY + 0.04, TH], [-0.35, 1.55, 0.4]);

    /* ٤ الرابطة الفوسفاتية: بين مجموعة الفوسفات الثانية والثالثة */
    const bond = K.part(B, 'bond', 'الرابطة الفوسفاتية', 240, 'تختزن الطاقة في الرابطة الفوسفاتية التي تتشكل عندما يرتبط جزيء ADP مع مجموعة فوسفات أخرى ليتكون جزيء ATP؛ ويحرر ATP الطاقة عندما تتكسر الرابطة بين مجموعة الفوسفات الثانية والثالثة.', [0.4, 1, 0.4], 0.3);
    K.add(bond, tubeGeo(K, [[PX[1] + 0.08, TY, 0], [(PX[1] + PX[2]) / 2, TY + 0.02, 0.01], [PX[2] - 0.08, TY, 0]], 0.03, t => 0.75 + 0.25 * Math.sin(PI * t), 16, 10), MM(K, PAL.atp, { r: 0.3, ei: 0.3 }));
    K.lab(bond, 'الرابطة الفوسفاتية', [(PX[1] + PX[2]) / 2, TY + 0.02, 0.04], [1.15, 1.45, 0.4]);

    /* ٥ H2O: جزيء ماء يضاف إلى ATP */
    const w = K.part(B, 'h2o', 'H2O', 239, 'يتحلل جزيء ATP بوجود الماء، وينتج عن تحلله طاقة تدعم الأنشطة الخلوية في المخلوقات الحية.', [1, 0.4, 0], 0.35);
    const WX = 0.78;
    K.blob(w, 0.12, PAL.h2o, { material: MM(K, PAL.h2o, { r: 0.3, ei: 0.06 }), amp: 0 }, [WX, TY, 0]);
    const hG = merge(K, [-1, 1].map(s => { const g = new THREE.SphereGeometry(0.07, K.seg(16), K.seg(12)); g.translate(WX + s * 0.1, TY + 0.085, 0.02); return g; }));
    K.add(w, hG, MM(K, PAL.hydrogen, { r: 0.35 }));
    K.lab(w, 'H2O', [WX, TY, 0.1], [2.05, 0.85, 0.4]);

    /* ٦ ADP: أدينين وسكر رايبوز ومجموعة فوسفات ثنائية (في الأسفل كما في الشكل) */
    const adp = K.part(B, 'adp', 'ADP', 239, 'يحرر جزيء ATP الطاقة عندما تتكسر الرابطة بين مجموعة الفوسفات الثانية والثالثة، مكونا جزيئا يسمى أدينوسين ثنائي الفوسفات (ADP) ومجموعة فوسفات حرة.', [0, -1, 0], 0.3);
    const DX = -0.22;
    K.add(adp, purine(AX + DX, BY + 0.36), MM(K, PAL.nitrogen, { r: 0.4, ei: 0.05 }));
    const dr = polyGeo(K, ribO, TH); dr.translate(RX + DX, BY, 0);
    K.add(adp, dr, MM(K, PAL.sepal, { r: 0.45 }));
    const dGeos = PX.slice(0, 2).map(x => { const g = polyGeo(K, triO, TH * 0.9); g.translate(x + DX, BY - 0.01, 0); return g; });
    dGeos.push(bondG([RX + DX + 0.15, BY, 0], [PX[0] + DX - 0.09, BY, 0]), bondG([PX[0] + DX + 0.09, BY, 0], [PX[1] + DX - 0.09, BY, 0]));
    K.add(adp, merge(K, dGeos), MM(K, PAL.phosphate, { r: 0.4, ei: 0.05 }));
    K.add(adp, bondG([AX + DX + 0.2, BY + 0.2, 0], [RX + DX - 0.08, BY + 0.08, 0], 0.018), MM(K, PAL.carbon, { r: 0.5 }));
    /* السهم الصاعد: ADP يرتبط بمجموعة فوسفات فيتكون ATP */
    K.add(adp, arrowGeo(K, [[-1.42, BY + 0.08, 0], [-1.68, -0.1, 0], [-1.6, 0.35, 0], [-1.38, TY + 0.22, 0]], 0.035, 0.16), MM(K, PAL.heart, { r: 0.4, ei: 0.05 }));
    K.lab(adp, 'ADP', [PX[0] + DX, BY, TH], [-2.05, -0.6, 0.4]);

    /* ٧ فوسفات: مجموعة فوسفات حرة */
    const ph = K.part(B, 'phos', 'فوسفات', 239, 'عند تكسر الرابطة بين مجموعة الفوسفات الثانية والثالثة ينتج ADP ومجموعة فوسفات حرة.', [0.3, -1, 0.2], 0.35);
    const FX = 0.42;
    const pg = polyGeo(K, triO, TH * 0.9); pg.translate(FX, BY - 0.01, 0);
    K.add(ph, pg, MM(K, PAL.phosphate, { r: 0.4, ei: 0.05 }));
    K.lab(ph, 'فوسفات', [FX, BY - 0.02, TH], [0.15, -1.5, 0.4]);

    /* ٨ طاقة: تتحرر عند تحلل ATP (السهم الهابط) */
    const en = K.part(B, 'energy', 'طاقة', 239, 'ينتج عن تحلل جزيء ATP طاقة تدعم الأنشطة الخلوية في المخلوقات الحية.', [1, -0.4, 0], 0.35);
    const EXp = [1.02, BY, 0];
    const star = K.add(en, starGeo(K, 0.16, 1.65), MM(K, PAL.atp, { r: 0.3, ei: 0.35, m: 0.1 }), EXp);
    K.add(en, arrowGeo(K, [[1.12, TY + 0.12, 0], [1.5, 0.2, 0], [1.52, -0.2, 0], [1.24, BY + 0.18, 0]], 0.035, 0.16), MM(K, PAL.heart, { r: 0.4, ei: 0.05 }));
    K.lab(en, 'طاقة', EXp, [2.05, -0.55, 0.4]);

    /* دوران بطيء للنجمة فقط (يدل على الطاقة المتحررة) */
    K.idle(B, t => { star.rotation.z = t * 0.25; });
    B.root.rotation.set(0.18, -0.22, 0);
    K.views(B, {
      steps: [
        { caption: 'جزيء ATP نيوكليوتيد يتكون من قاعدة نيتروجينية هي الأدينين، وسكر الرايبوز، وثلاث مجموعات من الفوسفات.', sourcePage: 239, parts: ['adenine', 'ribose', 'triP', 'bond'] },
        { caption: 'تختزن الطاقة في الرابطة الفوسفاتية التي تتشكل عندما يرتبط جزيء ADP مع مجموعة فوسفات أخرى.', sourcePage: 240, parts: ['bond'] },
        { caption: 'يحرر جزيء ATP الطاقة عندما تتكسر الرابطة بين مجموعة الفوسفات الثانية والثالثة.', sourcePage: 240, parts: ['bond', 'h2o', 'energy'] },
        { caption: 'ينتج جزيء يسمى أدينوسين ثنائي الفوسفات (ADP) ومجموعة فوسفات حرة.', sourcePage: 240, parts: ['adp', 'phos'] },
        { caption: 'ينتج عن تحلل جزيء ATP طاقة تدعم الأنشطة الخلوية في المخلوقات الحية.', sourcePage: 239, parts: ['energy'] },
        { caption: 'يمكن أن تتحول جزيئات ATP وADP بإضافة أو حذف مجموعة فوسفات.', sourcePage: 240, parts: ['adp', 'phos', 'triP'] }
      ]
    });
  });

  /* =================================================================
   * 9-2 البلاستيدة الخضراء — الشكل 9-5 (ص ٢٤٢): غشاء خارجي وغشاء داخلي، وثايلاكويدات في رزم (الغرانا) تحيط بها الحشوة؛
   * التفاعلات الضوئية في الثايلاكويد (الشكل 9-8، ص ٢٤٥) وحلقة كالفن في الحشوة (الشكل 9-9، ص ٢٤٧)
   * ================================================================= */
  D('b21_9_2', {
    name: 'البلاستيدة الخضراء والبناء الضوئي', chapter: 9, lesson: '9-2', sourcePage: 242, explode: EX2,
    alt: 'مجسم لبلاستيدة خضراء لها غشاء خارجي وغشاء داخلي، وفي داخلها ثايلاكويدات مرتبة في رزم متراصة تسمى الغرانا يحيط بها سائل الحشوة؛ يمتص الضوء في الثايلاكويد ويتحلل الماء وتتكون جزيئات ATP وNADPH التي تستخدم في حلقة كالفن داخل الحشوة لتثبيت ثاني أكسيد الكربون وإنتاج G3P.'
  }, (K, B) => {
    const THREE = K.THREE, PAL = K.PAL, PI = Math.PI, R = K.rng(92);
    const LA = 1.3, LR = 0.78, SY = 0.78;      /* نصف الطول (x)، نصف القطر (z)، وتسطيح y */
    const lensR = x => LR * Math.pow(Math.max(0, 1 - (x / LA) * (x / LA)), 0.55);
    /* غلاف عدسي على المحور x مع انتفاخ علوي خفيف (شكل الحبة في الشكل 9-5) */
    function lensGeo(k, amp, seed) {
      const prof = []; for (let i = 0; i <= 40; i++) { const y = -LA * k + 2 * LA * k * i / 40; prof.push([lensR(y / k) * k, y]); }
      const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(Math.max(0.0001, p[0]), p[1])), K.seg(48));
      g.rotateZ(PI / 2); g.scale(1, SY, 1);
      const a = g.attributes.position;
      for (let i = 0; i < a.count; i++) { const x = a.getX(i); a.setY(i, a.getY(i) + 0.07 * k * (1 - (x / LA) * (x / LA))); }
      a.needsUpdate = true; K.organic(g, amp, 2.2, seed);
      return g;
    }

    /* ١ الغشاء الخارجي */
    const outer = K.part(B, 'outer', 'الغشاء الخارجي', 242, 'البلاستيدات الخضراء عضيات تشبه القرص تمتص الطاقة الضوئية، وتوجد في النباتات بشكل رئيس في خلايا الأوراق.', [0, 1, 0], 0.5);
    K.add(outer, lensGeo(1, 0.012, 2), MP(K, PAL.epidermis, { op: 0.34, r: 0.35, double: true }));
    K.lab(outer, 'الغشاء الخارجي', [-0.5, 0.55, 0.25], [-2.05, 1.3, 0.4]);

    /* ٢ الغشاء الداخلي */
    const inner = K.part(B, 'inner', 'الغشاء الداخلي', 242, 'تحاط البلاستيدة الخضراء بغشاءين: خارجي وداخلي، ويحيط الغشاء الداخلي بالحشوة والثايلاكويدات.', [0, 1, 0.3], 0.4);
    K.add(inner, lensGeo(0.93, 0.008, 5), MP(K, PAL.leaf, { op: 0.3, r: 0.4, double: true }));
    K.lab(inner, 'الغشاء الداخلي', [-0.95, 0.33, 0.25], [-2.05, 0.72, 0.4]);

    /* ٣ الحشوة (اللحمة): سائل يملأ الفراغات المحيطة بالغرانا */
    const stroma = K.part(B, 'stroma', 'الحشوة (اللحمة)', 242, 'الحشوة (اللحمة) سائل يملأ الفراغات المحيطة بالغرانا، وتعد مكان حدوث التفاعلات اللاضوئية في المرحلة الثانية من عملية البناء الضوئي.', [0, -1, 0.3], 0.3);
    K.add(stroma, lensGeo(0.89, 0, 1), MM(K, PAL.cuticle, { op: 0.2, r: 0.3, ei: 0.05 }));
    K.lab(stroma, 'الحشوة (اللحمة)', [0.35, -0.42, 0.3], [0.45, -1.6, 0.4]);

    /* ٤ الغرانا: رزم متراصة من الثايلاكويدات */
    const DR = 0.125, DH = 0.034, DS = 0.048;
    const discG = (r, h) => { const g = new THREE.LatheGeometry(K.smoothProfile([[0.001, -h / 2], [r * 0.85, -h / 2], [r, -h * 0.2], [r, h * 0.2], [r * 0.85, h / 2], [0.001, h / 2]], 8).map(p => new THREE.Vector2(p[0], p[1])), K.seg(18)); g.computeVertexNormals(); return g; };
    const STACKS = [[-0.95, 0.02, 0.0], [-0.66, -0.04, -0.36], [-0.68, 0.03, 0.36], [-0.25, 0.0, -0.32], [0.1, 0.03, 0.04], [0.18, -0.03, -0.45], [0.58, 0.0, -0.25], [0.97, 0.01, -0.08]];
    const TS = [-0.28, 0.0, 0.33];
    const grana = K.part(B, 'grana', 'الغرانا', 242, 'الثايلاكويدات مجموعة من الأغشية المسطحة تشبه الكيس، تترتب في رزم متراصة تسمى الغرانا.', [0, 0, -1], 0.3);
    const gl = [];
    STACKS.forEach((s, si) => { const n = 6 + (si % 3); for (let k = 0; k < n; k++) gl.push({ p: [s[0], s[1] + (k - (n - 1) / 2) * DS, s[2]], r: [0, R() * PI, 0], s: [1 + (R() - 0.5) * 0.08, 1, 1 + (R() - 0.5) * 0.08] }); });
    const gPin = instPin(K, grana, discG(DR, DH), MP(K, PAL.chloroplast, { r: 0.45 }), gl, [-0.68, 0.03, 0.36 + DR]);
    /* أغشية تصل بين الرزم (كما في الشكل 9-5) */
    const lam = [];
    [[0, 2], [2, 4], [1, 3], [3, 5], [4, 6], [6, 7], [0, 1], [3, 4]].forEach((e, i) => { const a = STACKS[e[0]], b = STACKS[e[1]], y = (i % 2 ? 1 : -1) * DS; lam.push(tubeGeo(K, [[a[0], a[1] + y, a[2]], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + y * 1.4, (a[2] + b[2]) / 2], [b[0], b[1] + y, b[2]]], 0.014, null, 10, 6)); });
    lam.forEach(g => g.scale(1, 0.55, 1));
    K.add(grana, merge(K, lam), MP(K, PAL.chloroplast, { r: 0.45 }));
    K.lab(grana, 'الغرانا', gPin.p, [-2.05, 0.1, 0.4]);

    /* ٥ ثايلاكويد: رزمة مكشوفة في المقدمة (مكان حدوث المرحلة الأولى للبناء الضوئي) */
    const thy = K.part(B, 'thylakoid', 'ثايلاكويد', 242, 'الثايلاكويدات أغشية مسطحة تشبه الكيس، وتحدث فيها التفاعلات الضوئية؛ وتوجد الأصباغ التي تمتص الضوء في أغشية الثايلاكويد.', [0, 0.2, 1], 0.45);
    const tl = []; for (let k = 0; k < 8; k++) tl.push({ p: [TS[0], TS[1] + (k - 3.5) * DS, TS[2]] });
    const tPin = instPin(K, thy, discG(DR * 1.05, DH), MP(K, PAL.cambium, { r: 0.4, ei: 0.05 }), tl, [TS[0], TS[1] - 1.5 * DS, TS[2]]);
    K.lab(thy, 'ثايلاكويد', [TS[0] - 0.05, TS[1] - 1.5 * DS, TS[2] + DR], [-2.05, -0.5, 0.4]);

    /* ٦ ضوء: ثلاثة أشعة متموجة تصل إلى الثايلاكويد */
    const light = K.part(B, 'light', 'ضوء', 245, 'يعد امتصاص الضوء الخطوة الأولى في عملية البناء الضوئي؛ وتمتص الأصباغ في أغشية الثايلاكويد أطوالا موجية محددة من الضوء.', [-1, 1, 0], 0.4);
    const rays = [];
    [[-1.45, 1.08, 0.62], [-1.18, 1.18, 0.5], [-0.88, 1.24, 0.42]].forEach((s, i) => {
      const e = [TS[0] - 0.06 + i * 0.07, TS[1] + 0.26, TS[2] + 0.02], pts = [];
      for (let k = 0; k <= 12; k++) { const t = k / 12, d = Math.sin(t * PI * 4) * 0.045 * (1 - t * 0.4); pts.push([s[0] + (e[0] - s[0]) * t + d, s[1] + (e[1] - s[1]) * t + d * 0.6, s[2] + (e[2] - s[2]) * t]); }
      rays.push(arrowGeo(K, pts, 0.016, 0.09));
    });
    K.add(light, merge(K, rays), MM(K, PAL.pollen, { r: 0.3, ei: 0.2, m: 0.05 }));
    K.lab(light, 'ضوء', [-1.18, 1.18, 0.5], [-1.0, 1.75, 0.4]);

    /* ٧ H2O: يتحلل في النظام الضوئي II */
    const h2o = K.part(B, 'h2o', 'H2O', 245, 'تؤدي الطاقة الضوئية إلى تحلل جزيء الماء منتجة إلكترونا وأيون هيدروجين، وكذلك الأكسجين (O2) بوصفه ناتجا غير مستخدم.', [-1, -1, 0.3], 0.35);
    const WP = [-0.62, -0.32, 0.42];
    K.blob(h2o, 0.075, PAL.h2o, { material: MM(K, PAL.h2o, { r: 0.3, ei: 0.06 }), amp: 0 }, WP);
    K.add(h2o, merge(K, [-1, 1].map(s => { const g = new THREE.SphereGeometry(0.044, K.seg(14), K.seg(10)); g.translate(WP[0] + s * 0.065, WP[1] + 0.055, WP[2] + 0.01); return g; })), MM(K, PAL.hydrogen, { r: 0.35 }));
    K.lab(h2o, 'H2O', WP, [-2.05, -1.1, 0.4]);

    /* ٨ ATP: يتكون في الحشوة كلما انتقلت أيونات H+ عبر إنزيمات بناء الطاقة */
    const atp = K.part(B, 'atp', 'ATP', 245, 'كلما انتقلت أيونات H+ عبر إنزيمات بناء الطاقة تكون ATP في الحشوة؛ ويستخدم في حلقة كالفن.', [0.2, 1, 1], 0.35);
    const aL = [[0.26, 0.22, 0.44], [0.4, 0.33, 0.18], [0.12, 0.3, 0.22]].map(p => ({ p: p, r: [R(), R(), R()] }));
    const aPin = instPin(K, atp, starGeo(K, 0.055, 1.6), MM(K, PAL.atp, { r: 0.3, ei: 0.3, m: 0.1 }), aL, [0.26, 0.22, 0.44]);
    K.lab(atp, 'ATP', aPin.p, [2.05, 0.0, 0.4]);

    /* ٩ NADPH: ناقل إلكترون مخزن للطاقة */
    const nad = K.part(B, 'nadph', 'NADPH', 245, 'ينقل بروتين فيرودوكسين الإلكترونات إلى ناقل الإلكترون NADP+ مكونا الجزيء المخزن للطاقة NADPH.', [0.2, -1, 1], 0.35);
    const nL = [[0.28, -0.2, 0.44], [0.4, -0.3, 0.2], [0.1, -0.26, 0.24]].map((p, i) => ({ p: p, r: [0, 0, (i - 1) * 0.5] }));
    const nPin = instPin(K, nad, pillGeo(K, 0.07, 0.04), MM(K, PAL.electron, { r: 0.35, ei: 0.08 }), nL, [0.28, -0.2, 0.44]);
    K.lab(nad, 'NADPH', nPin.p, [2.05, -0.55, 0.4]);

    /* ١٠ حلقة كالفن: ثلاثة أسهم تكون دائرة في الحشوة (الشكل 9-9) */
    const CC = [0.74, 0.0, 0.34], CR = 0.22;
    const calvin = K.part(B, 'calvin', 'حلقة كالفن', 247, 'حلقة كالفن هي المرحلة الثانية من البناء الضوئي، يتم فيها تخزين الطاقة في جزيئات عضوية مثل الجلوكوز، ولا تعتمد على الضوء.', [0.3, 0, 1], 0.4);
    const arcs = [0, 1, 2].map(k => { const pts = []; for (let i = 0; i <= 10; i++) { const a = PI / 2 - (k * 2 * PI / 3) - i / 10 * (2 * PI / 3 - 0.42); pts.push([CC[0] + CR * Math.cos(a), CC[1] + CR * Math.sin(a), CC[2]]); } return arrowGeo(K, pts, 0.026, 0.1); });
    K.add(calvin, merge(K, arcs), MM(K, PAL.heart, { r: 0.4, ei: 0.06 }));
    K.lab(calvin, 'حلقة كالفن', [CC[0] + CR, CC[1] + 0.05, CC[2]], [2.05, 0.55, 0.4]);

    /* ١١ CO2: يدخل حلقة كالفن */
    const co2 = K.part(B, 'co2', 'CO2', 246, 'في الخطوة الأولى من حلقة كالفن تتحد ستة جزيئات من CO2 الجوي مع ستة جزيئات من سكر خماسي الكربون (تثبيت الكربون).', [1, 1, 0], 0.4);
    const cg = co2Geo(K, 0.045), cList = [{ p: [0.86, 0.36, 0.36], r: [0, 0, -0.4] }, { p: [1.42, 0.5, 0.3], r: [0, 0, 0.3] }];
    const cPin = instPin(K, co2, cg.c, MM(K, PAL.carbon, { r: 0.45 }), cList, [0.86, 0.36, 0.36]);
    instPin(K, co2, cg.o, MM(K, PAL.oxygen, { r: 0.4 }), cList, [0.86, 0.36, 0.36]);
    K.lab(co2, 'CO2', cPin.p, [2.05, 1.15, 0.4]);

    /* ١٢ G3P: يخرج من الحلقة لإنتاج الجلوكوز */
    const g3p = K.part(B, 'g3p', 'G3P', 247, 'يخرج جزيئا G3P من حلقة كالفن ليستخدما في إنتاج الجلوكوز ومركبات عضوية أخرى.', [1, -1, 0], 0.4);
    const gp = [0.86, -0.36, 0.38];
    K.add(g3p, chainGeo(K, 3, 0.042, 0.095, 0.02), MM(K, PAL.sugar, { r: 0.4, ei: 0.05 }), gp, [0, 0, -0.35]);
    K.lab(g3p, 'G3P', gp, [2.05, -1.1, 0.4]);

    void tPin;
    B.root.rotation.set(0.32, -0.12, 0);
    K.views(B, {
      xray: ['outer', 'inner', 'stroma'],
      cutaway: { parts: ['outer', 'inner', 'stroma'], normal: [0, 0, -1], point: [0, 0, 0.12] },
      steps: [
        { caption: 'البلاستيدات الخضراء عضيات تشبه القرص، وتحتوي على جزأين ضروريين لعملية البناء الضوئي.', sourcePage: 242, parts: ['outer', 'inner'] },
        { caption: 'الثايلاكويدات أغشية مسطحة تشبه الكيس، تترتب في رزم متراصة تسمى الغرانا، وتحدث فيها التفاعلات الضوئية.', sourcePage: 242, parts: ['thylakoid', 'grana'] },
        { caption: 'الحشوة (اللحمة) سائل يملأ الفراغات المحيطة بالغرانا، وتعد مكان حدوث التفاعلات اللاضوئية.', sourcePage: 242, parts: ['stroma'] },
        { caption: 'تمتص الأصباغ في أغشية الثايلاكويد أطوالا موجية محددة من الضوء.', sourcePage: 242, parts: ['light', 'thylakoid'] },
        { caption: 'تحفز الطاقة الضوئية الإلكترونات في النظام الضوئي II، وتؤدي إلى تحلل جزيء الماء، ويتحرر الأكسجين (O2) ناتجا غير مستخدم.', sourcePage: 244, parts: ['h2o', 'light', 'thylakoid'] },
        { caption: 'ينقل بروتين فيرودوكسين الإلكترونات إلى ناقل الإلكترون NADP+ مكونا الجزيء المخزن للطاقة NADPH.', sourcePage: 244, parts: ['nadph', 'thylakoid'] },
        { caption: 'كلما انتقلت أيونات H+ عبر إنزيمات بناء الطاقة تكون ATP في الحشوة.', sourcePage: 244, parts: ['atp', 'thylakoid'] },
        { caption: 'في الخطوة الأولى من حلقة كالفن تتحد ستة جزيئات من CO2 الجوي مع ستة جزيئات من سكر خماسي الكربون.', sourcePage: 246, parts: ['co2', 'calvin'] },
        { caption: 'تنتقل الطاقة الكيميائية المخزنة في جزيئات ATP وNADPH لتكوين جزيئات G3P.', sourcePage: 246, parts: ['atp', 'nadph', 'calvin'] },
        { caption: 'يخرج جزيئا G3P من الحلقة ليستخدما في إنتاج الجلوكوز ومركبات عضوية أخرى.', sourcePage: 246, parts: ['g3p', 'calvin'] },
        { caption: 'يحول إنزيم روبيسكو جزيئات G3P المتبقية إلى جزيئات خماسية الكربون لإعادة الحلقة مرة أخرى.', sourcePage: 246, parts: ['calvin'] }
      ]
    });
  });

  /* =================================================================
   * 9-3 الميتوكندريون — الشكل 9-11 (ص ٢٤٩): التحلل السكري في السيتوبلازم، ثم ينتقل البيروفيت إلى الحشوة حيث حلقة كربس،
   * وسلسلة نقل الإلكترون وإنزيم بناء ATP على غشاء الميتوكندريون الداخلي (الشكل 9-14، ص ٢٥٢)
   * ================================================================= */
  D('b21_9_3', {
    name: 'الميتوكندريون والتنفس الخلوي', chapter: 9, lesson: '9-3', sourcePage: 249, explode: EX3,
    alt: 'مجسم لميتوكندريون مقطوع يظهر غشاءه الداخلي المطوي والحشوة، وخارجه سكر الجلوكوز الذي يتحلل في التحلل السكري إلى جزيئين من البيروفيت ينتقلان إلى الحشوة حيث حلقة كربس التي تنتج CO2 وATP وNADH وFADH2، ثم سلسلة نقل الإلكترون وإنزيم بناء ATP على الغشاء الداخلي.'
  }, (K, B) => {
    const THREE = K.THREE, PAL = K.PAL, PI = Math.PI, R = K.rng(93);
    const MA = 1.18, MR = 0.56, MZ = 1.08;     /* نصف الطول، نصف القطر (y)، ومضاعف z */
    const capR = x => MR * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / MA, 2.6)), 0.5);
    function capGeo(k, amp, seed) {
      const prof = []; for (let i = 0; i <= 44; i++) { const y = -MA * k + 2 * MA * k * i / 44; prof.push([capR(y / k) * k, y]); }
      const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(Math.max(0.0001, p[0]), p[1])), K.seg(48));
      g.rotateZ(PI / 2); g.scale(1, 1, MZ); K.organic(g, amp, 2.4, seed);
      return g;
    }

    /* ١ ميتوكندريون: الغلاف الخارجي */
    const shell = K.part(B, 'shell', 'ميتوكندريون', 249, 'يحدث التنفس الخلوي في الميتوكندريا التي تعد مصنع الطاقة في الخلية.', [0, 1, 0], 0.5);
    K.add(shell, capGeo(1, 0.014, 3), MM(K, PAL.mito, { op: 0.4, r: 0.45, double: true }));
    K.lab(shell, 'ميتوكندريون', [-0.6, 0.48, 0.2], [-2.05, 0.75, 0.4]);

    /* ٢ غشاء الميتوكندريون الداخلي: غلاف داخلي وطيات (أعراف) متعاقبة من الأعلى والأسفل */
    const inner = K.part(B, 'inner', 'غشاء الميتوكندريون الداخلي', 252, 'تنتقل الإلكترونات على طول غشاء الميتوكندريا الداخلي من بروتين إلى آخر، ويتم ضخ أيونات H+ من الحشوة عبر الغشاء الداخلي للميتوكندريا.', [0, 0.3, -1], 0.3);
    K.add(inner, capGeo(0.9, 0.01, 7), MM(K, PAL.gill, { op: 0.28, r: 0.45, double: true }));
    const folds = [], FX = [];
    for (let i = 0; i < 9; i++) FX.push(-0.86 + i * 0.215);
    FX.forEach((x, i) => {
      /* لسان مستدير الطرف في المستوى zy: حافته الخارجية تتبع الغلاف الداخلي فلا تبرز منه، وطرفه يتجاوز المنتصف */
      const top = i % 2 === 0, sg = top ? 1 : -1, ry = capR(x / 0.9) * 0.9, rz = ry * MZ, depth = ry * (1.2 + R() * 0.15);
      const zA = -0.86 * rz, zB = 0.3 * rz, zc = (zA + zB) / 2, hw = (zB - zA) / 2, yEnd = sg * (ry - depth);
      const eY = z => sg * 0.95 * ry * Math.sqrt(Math.max(0, 1 - (z / rz) * (z / rz)));
      const arc = []; for (let k = 0; k <= 14; k++) { const z = zA + (zB - zA) * k / 14; arc.push([z, eY(z)]); }
      const mid = z => (eY(z) + yEnd) / 2;
      const tip = K.smoothOutline([[zB, eY(zB)], [zc + hw * 0.92, mid(zB)], [zc + hw * 0.55, yEnd + sg * 0.05], [zc, yEnd], [zc - hw * 0.55, yEnd + sg * 0.05], [zc - hw * 0.92, mid(zA)], [zA, eY(zA)]], 24);
      const g = polyGeo(K, arc.concat(tip.slice(1)), 0.035); g.rotateY(-PI / 2); g.translate(x, 0, 0);
      const a = g.attributes.position; for (let j = 0; j < a.count; j++) a.setX(j, a.getX(j) + 0.025 * Math.sin(a.getZ(j) * 5 + i));
      a.needsUpdate = true; g.computeVertexNormals(); folds.push(g);
    });
    K.add(inner, merge(K, folds), MM(K, PAL.gill, { r: 0.45, ei: 0.04 }));
    K.lab(inner, 'غشاء الميتوكندريون الداخلي', [FX[6], 0.12, 0.0], [2.0, 0.6, 0.4]);

    /* ٣ حشوة الميتوكندريون */
    const matrix = K.part(B, 'matrix', 'حشوة الميتوكندريون', 252, 'ينتقل البيروفيت في وجود الأكسجين إلى الحشوة في الميتوكندريا، حيث يتحول في النهاية إلى CO2 خلال حلقة كربس.', [0, -1, 0.3], 0.3);
    K.add(matrix, capGeo(0.86, 0, 1), MM(K, PAL.fluid, { op: 0.18, r: 0.3, ei: 0.06 }));
    K.lab(matrix, 'حشوة الميتوكندريون', [-0.55, -0.3, 0.3], [-2.05, -0.5, 0.4]);

    /* ٤ سكر الجلوكوز: في السيتوبلازم خارج الميتوكندريون */
    const glu = K.part(B, 'glucose', 'سكر الجلوكوز', 250, 'يتحلل الجلوكوز في السيتوبلازم خلال عملية التحلل السكري، ويتكون جزيئان من ATP وجزيئان من NADH عند تحلل جزيء واحد من الجلوكوز.', [-1, 0.5, 0], 0.4);
    const GP = [-1.55, 0.95, 0.3];
    K.add(glu, chainGeo(K, 6, 0.045, 0.1, 0.02), MM(K, PAL.glucose, { r: 0.4, ei: 0.05 }), GP);
    /* سهم التحلل السكري: من الجلوكوز إلى البيروفيت */
    K.add(glu, arrowGeo(K, [[GP[0], GP[1] - 0.08, GP[2]], [GP[0] - 0.05, 0.6, GP[2]], [-1.55, 0.36, 0.3]], 0.022, 0.1), MM(K, PAL.heart, { r: 0.4 }));
    K.lab(glu, 'سكر الجلوكوز', GP, [-2.05, 1.4, 0.4]);

    /* ٥ بيروفيت: جزيئان ثلاثيا الكربون ينتقلان إلى الحشوة */
    const pyr = K.part(B, 'pyruvate', 'بيروفيت', 250, 'تتحول المركبات الثلاثية الكربون أخيرا إلى جزيئين من بيروفيت، وفي الوقت نفسه يتم إنتاج أربعة جزيئات ATP.', [-1, -0.4, 0.3], 0.35);
    const pG = chainGeo(K, 3, 0.042, 0.095, 0.015), pMat = MM(K, PAL.yolk, { r: 0.4, ei: 0.05 });
    const pyL = [{ p: [-1.62, 0.25, 0.3] }, { p: [-1.48, 0.12, 0.38] }];
    const pyPin = instPin(K, pyr, pG, pMat, pyL, pyL[0].p);
    K.add(pyr, arrowGeo(K, [[-1.4, 0.1, 0.36], [-1.05, 0.05, 0.4], [-0.62, 0.02, 0.4]], 0.022, 0.1), MM(K, PAL.heart, { r: 0.4 }));
    K.lab(pyr, 'بيروفيت', pyPin.p, [-2.05, 0.15, 0.4]);

    /* ٦ حلقة كربس: ثلاثة أسهم تكون دائرة في الحشوة */
    const KC = [-0.36, 0.02, 0.36], KR = 0.2;
    const krebs = K.part(B, 'krebs', 'حلقة كربس', 251, 'تسمى سلسلة التفاعلات التي يتحلل فيها البيروفيت إلى ثاني أكسيد الكربون حلقة كربس، ويشار إليها أيضا بحلقة حمض الستريك.', [0.3, 0, 1], 0.4);
    const kArcs = [0, 1, 2].map(k => { const pts = []; for (let i = 0; i <= 10; i++) { const a = PI / 2 + (k * 2 * PI / 3) + i / 10 * (2 * PI / 3 - 0.42); pts.push([KC[0] + KR * Math.cos(a), KC[1] + KR * Math.sin(a), KC[2]]); } return arrowGeo(K, pts, 0.024, 0.09); });
    K.add(krebs, merge(K, kArcs), MM(K, PAL.heart, { r: 0.4, ei: 0.06 }));
    K.lab(krebs, 'حلقة كربس', [KC[0] - KR, KC[1] - 0.05, KC[2]], [-2.05, -1.1, 0.4]);

    /* ٧ سلسلة نقل الإلكترون: بروتينات على طيات الغشاء الداخلي */
    const etc = K.part(B, 'etc', 'سلسلة نقل الإلكترون', 252, 'تعد سلسلة نقل الإلكترون الخطوة النهائية في تحلل الجلوكوز، وفيها تنتقل الإلكترونات على طول غشاء الميتوكندريا من بروتين إلى آخر.', [0.4, 0.3, 1], 0.35);
    const eL = [];
    FX.forEach((x, i) => { if (i < 3) return; const top = i % 2 === 0, ry = capR(x / 0.9) * 0.9; [0.25, 0.5, 0.75].forEach((u, j) => { const y = top ? ry - u * ry * 1.1 : -ry + u * ry * 1.1; eL.push({ p: [x + 0.035, y, -0.02 + (j % 2) * 0.09], r: [0, 0, PI / 2], s: [1, 1, 1] }); }); });
    const eGeo = K.organic(new THREE.SphereGeometry(0.042, K.seg(14), K.seg(10)), 0.004, 40, 2); eGeo.scale(1, 0.75, 1.15);
    const ePin = instPin(K, etc, eGeo, MM(K, PAL.electron, { r: 0.4, ei: 0.08 }), eL, [FX[5] + 0.035, 0, 0.07]);
    K.lab(etc, 'سلسلة نقل الإلكترون', ePin.p, [2.0, 0.0, 0.4]);

    /* ٨ إنزيم بناء ATP: رأس كروي على ساق في الغشاء الداخلي */
    const syn = K.part(B, 'synthase', 'إنزيم بناء ATP', 252, 'تنتشر أيونات H+ إلى الحشوة عبر الغشاء الداخلي مرورا بجزيئات إنزيم بناء ATP بواسطة العملية الأسموزية الكيميائية.', [1, -0.3, 0.6], 0.35);
    const sProf = K.smoothProfile([[0.001, 0], [0.02, 0.0], [0.018, 0.06], [0.03, 0.08], [0.06, 0.11], [0.065, 0.15], [0.045, 0.19], [0.001, 0.2]], 18);
    const sGeo = new THREE.LatheGeometry(sProf.map(p => new THREE.Vector2(p[0], p[1])), K.seg(16)); sGeo.computeVertexNormals();
    const sL = [];
    FX.forEach((x, i) => { if (i < 4) return; const top = i % 2 === 0, ry = capR(x / 0.9) * 0.9, y = top ? ry * 0.15 : -ry * 0.15; sL.push({ q: K.alignY([1, 0, 0.3]), p: [x + 0.02, y, 0.08], s: 1 }); });
    const sPin = instPin(K, syn, sGeo, MM(K, PAL.adp, { r: 0.4, ei: 0.06 }), sL, [FX[6], 0, 0.08]);
    K.lab(syn, 'إنزيم بناء ATP', [sPin.p[0] + 0.15, sPin.p[1], sPin.p[2]], [2.0, -0.55, 0.4]);

    /* ٩ NADH */
    const nadh = K.part(B, 'nadh', 'NADH', 249, 'تتحد الإلكترونات وأيونات H+ مع NAD+ فيتكون NADH؛ وتنقل جزيئات NADH الإلكترونات العالية الطاقة إلى سلسلة نقل الإلكترون.', [0.1, -1, 0.6], 0.35);
    const nL = [{ p: [-1.38, 0.62, 0.36] }, { p: [-0.92, -0.18, 0.42] }, { p: [-0.1, -0.24, 0.42] }, { p: [0.05, -0.1, 0.42] }].map((o, i) => ({ p: o.p, r: [0, 0, (i - 1.5) * 0.4] }));
    const nPin = instPin(K, nadh, pillGeo(K, 0.07, 0.038), MM(K, PAL.nerve, { r: 0.4, ei: 0.06 }), nL, [-0.1, -0.24, 0.42]);
    K.lab(nadh, 'NADH', nPin.p, [-0.5, -1.6, 0.4]);

    /* ١٠ FADH2 */
    const fad = K.part(B, 'fadh2', 'FADH2', 249, 'ينتج عن حلقة كربس جزيء واحد من FADH2 في كل دورة؛ ويعد FAD ناقلا إلكترونيا آخر شبيها بجزيء NAD+.', [0.6, -1, 0.4], 0.35);
    const fp = [0.02, -0.36, 0.38];
    K.add(fad, pillGeo(K, 0.07, 0.038), MM(K, PAL.phloem, { r: 0.4, ei: 0.06 }), fp, [0, 0, 0.3]);
    K.lab(fad, 'FADH2', fp, [0.75, -1.6, 0.4]);

    /* ١١ CO2: يتحرر في تفاعل التحول وفي حلقة كربس */
    const co2 = K.part(B, 'co2', 'CO2', 249, 'يتحرر غاز CO2 عند تفاعل البيروفيت مع مرافق الإنزيم-أ، وتنتج حلقة كربس جزيئين من CO2 في كل دورة.', [0, 1, 0.5], 0.4);
    const cg = co2Geo(K, 0.042), cList = [{ p: [-0.78, 0.3, 0.38], r: [0, 0, 0.3] }, { p: [-0.3, 0.33, 0.4], r: [0, 0, -0.2] }];
    const cPin = instPin(K, co2, cg.c, MM(K, PAL.carbon, { r: 0.45 }), cList, [-0.3, 0.33, 0.4]);
    instPin(K, co2, cg.o, MM(K, PAL.oxygen, { r: 0.4 }), cList, [-0.3, 0.33, 0.4]);
    K.lab(co2, 'CO2', cPin.p, [0.3, 1.45, 0.4]);

    /* ١٢ ATP: من التحلل السكري وحلقة كربس، ومعظمه عند إنزيم بناء ATP */
    const atp = K.part(B, 'atp', 'ATP', 249, 'تتمثل وظيفة التنفس الخلوي في جمع الإلكترونات من المركبات الكربونية مثل الجلوكوز، واستخدام طاقتها في إنتاج جزيء ATP الذي يزود الخلايا بالطاقة.', [1, 0.4, 0.6], 0.4);
    const aL = [[-1.75, 0.6, 0.32], [-0.08, 0.2, 0.42], [0.62, 0.3, 0.36], [0.78, -0.22, 0.38], [1.0, 0.12, 0.34]].map(p => ({ p: p, r: [R(), R(), R()] }));
    const aPin = instPin(K, atp, starGeo(K, 0.05, 1.6), MM(K, PAL.atp, { r: 0.3, ei: 0.3, m: 0.1 }), aL, [0.62, 0.3, 0.36]);
    K.lab(atp, 'ATP', aPin.p, [2.0, 1.15, 0.4]);

    B.root.rotation.set(0.22, -0.3, 0);
    K.views(B, {
      xray: ['shell', 'matrix', 'inner'],
      cutaway: { parts: ['shell', 'inner', 'matrix'], normal: [0, 0, -1], point: [0, 0, 0.05] },
      steps: [
        { caption: 'يتحلل الجلوكوز في السيتوبلازم خلال عملية التحلل السكري، ويتكون جزيئان من ATP وجزيئان من NADH.', sourcePage: 250, parts: ['glucose', 'atp', 'nadh'] },
        { caption: 'تتحول المركبات الثلاثية الكربون أخيرا إلى جزيئين من بيروفيت.', sourcePage: 250, parts: ['glucose', 'pyruvate'] },
        { caption: 'ينتقل البيروفيت في وجود الأكسجين إلى الحشوة في الميتوكندريا.', sourcePage: 251, parts: ['pyruvate', 'matrix'] },
        { caption: 'يتفاعل البيروفيت مع مرافق إنزيم-أ فينتج أستيل مرافق الإنزيم-أ، ويتحرر غاز CO2، ويتحول NAD+ إلى NADH.', sourcePage: 251, parts: ['pyruvate', 'co2', 'nadh'] },
        { caption: 'تبدأ حلقة كربس بارتباط أستيل CoA مع مركب رباعي الكربون لتكوين مركب سداسي الكربون يسمى حمض الستريك.', sourcePage: 251, parts: ['krebs', 'matrix'] },
        { caption: 'يتحلل حمض الستريك منتجا جزيئين من CO2 وجزيئا من ATP وثلاثة جزيئات NADH وجزيئا من FADH2.', sourcePage: 251, parts: ['krebs', 'co2', 'atp', 'nadh', 'fadh2'] },
        { caption: 'تنتقل الإلكترونات على طول غشاء الميتوكندريا من بروتين إلى آخر، وتتحرر من نواقل الإلكترون NADH وFADH2.', sourcePage: 252, parts: ['etc', 'inner', 'nadh', 'fadh2'] },
        { caption: 'تنتشر أيونات H+ إلى الحشوة عبر الغشاء الداخلي مرورا بجزيئات إنزيم بناء ATP بواسطة العملية الأسموزية الكيميائية.', sourcePage: 252, parts: ['synthase', 'atp', 'inner'] },
        { caption: 'يعد الأكسجين المستقبل النهائي للإلكترون في سلسلة نقل الإلكترون؛ حيث تنتقل البروتونات والإلكترونات إلى الأكسجين لإنتاج الماء.', sourcePage: 252, parts: ['etc'] }
      ]
    });
  });
})();
