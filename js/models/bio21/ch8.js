/* =====================================================================
 * biology-ksa — js/models/bio21/ch8.js
 * مجسمات الفصل ٨ من «أحياء ٢-١» (تركيب الخلية ووظائفها)
 *   b21_8_1  خلية حيوانية وعضياتها (الشكل 8-6 A، ص ٢٠٤)
 *   b21_8_2  الأحماض النووية والبروتينات: النيوكليوتيد والحمض النووي (الشكل 8-24، ص ٢٢٢)
 *            وتركيب الحمض الأميني وثنائي الببتيد (الشكل 8-21، ص ٢١٩)
 * كل تسمية منقولة حرفيا من الكتاب مع صفحتها. يحمل كسولا عبر registry.js.
 * ===================================================================== */
(function () {
  'use strict';
  const D = window.BioModels21.define;
  /* مخطط التفكيك (meta.explode): الغشاء البلازمي والسيتوبلازم يقشران إلى الأعلى، والنواة والشبكة الإندوبلازمية الخشنة تبقيان، والعضيات الأخرى تسحب للخارج */
  const EX1 = { order: ['membrane', 'cyto'], axis: [0, 1, 0], gap: 0.06,
      fixed: ['nucleus', 'nucleolus', 'rer', 'ribo', 'micro'],
      out: { golgi: [1, 0.1, 0.4], mito: [0.7, 0.5, 0.6], lyso: [-0.6, -0.6, 0.7], centriole: [-1, 0.2, 0.5], ser: [0.3, -1, 0.6] } };
  /* الجزيء: كل مجموعة تسحب بعيدا عن مركز السلسلة أو ثنائي الببتيد */
  const EX2 = { order: [], axis: [0, 0, 1], gap: 0.05, fixed: [],
      out: { phosphate: [0.1, 0.4, 1], sugar: [0, 0, 1], base: [0, -1, 0.3], amino: [-1, 0.3, 0.2], calpha: [0, 0.2, 1],
        hatom: [0.2, -0.3, 1], rgroup: [0, 1, 0.2], carboxyl: [1, 0.2, 0.2], peptide: [0.1, 0.3, -1] } };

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
  /* دمج هندسات (الموضع والعمودي فقط) في هندسة واحدة باستدعاء رسم واحد */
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
  /* تحويل هندسة (موضع، دوران أويلر، تحجيم) قبل دمجها */
  function xf(K, geo, pos, rot, sc) {
    const THREE = K.THREE, m = new THREE.Matrix4(), s = sc === undefined ? [1, 1, 1] : (Array.isArray(sc) ? sc : [sc, sc, sc]);
    m.compose(K.V3(pos[0], pos[1], pos[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler((rot || [0, 0, 0])[0], (rot || [0, 0, 0])[1], (rot || [0, 0, 0])[2])), K.V3(s[0], s[1], s[2]));
    geo.applyMatrix4(m); return geo;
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
  /* درجة أغمق من لون اللوحة نفسه */
  const dark = (K, c, k) => new K.THREE.Color(c).multiplyScalar(k).getHex();
  /* كرة (ذرة أو حبيبة) في موضع */
  function ball(K, r, p, w, h) { const g = new K.THREE.SphereGeometry(r, K.seg(w || 20), K.seg(h || 14)); g.translate(p[0], p[1], p[2]); return g; }
  /* عصا رابطة بين نقطتين */
  function stick(K, a, b, r) {
    const THREE = K.THREE, A = K.V3(a[0], a[1], a[2]), Bv = K.V3(b[0], b[1], b[2]), d = Bv.clone().sub(A), L = d.length();
    const g = new THREE.CylinderGeometry(r, r, L, K.seg(10), 1, true);
    g.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(Bv).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(K.V3(0, 1, 0), d.normalize()), K.V3(1, 1, 1)));
    return g;
  }

  /* =================================================================
   * 8-1 خلية حيوانية — الشكل 8-6 A (ص ٢٠٤)
   * خلية مفلطحة غير منتظمة يحيط بها الغشاء البلازمي، وفي داخلها النواة مقطوعة الربع الأمامي العلوي فتظهر النوية،
   * تلتف حولها الشبكة الإندوبلازمية الخشنة وعليها الرايبوسومات، وتليها الشبكة الإندوبلازمية الملساء وجهاز جولجي،
   * والميتوكندريا والأجسام المحللة والمريكز والأنيبيبات الدقيقة في السيتوبلازم
   * ================================================================= */
  D('b21_8_1', {
    name: 'الخلية الحيوانية وعضياتها', chapter: 8, lesson: '8-1', sourcePage: 204, explode: EX1,
    alt: 'مجسم لخلية حيوانية يحيط بها الغشاء البلازمي وفي السيتوبلازم داخلها النواة والنوية والشبكة الإندوبلازمية الخشنة والملساء والرايبوسومات وجهاز جولجي والميتوكندريا والجسم المحلل والمريكز والأنيبيبات الدقيقة.'
  }, (K, B) => {
    const THREE = K.THREE, PAL = K.PAL, PI = Math.PI, R = K.rng(81);
    const EA = 1.5, EB = 0.78, EC = 1.1;                       /* أنصاف أقطار الخلية */
    const NC = [-0.42, 0.08, -0.06], NR = 0.42;                 /* مركز النواة ونصف قطرها */
    const inCell = (p, k) => (p[0] / EA) ** 2 + (p[1] / EB) ** 2 + (p[2] / EC) ** 2 < k * k;
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    function cellGeo(k, seed) {
      const g = new THREE.SphereGeometry(1, K.seg(72), K.seg(48));
      K.organic(g, 0.07, 1.8, seed); g.scale(EA * k, EB * k, EC * k);
      /* قاع أكثر تسطحا قليلا كما في الشكل */
      const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i); if (y < 0) a.setY(i, y * 0.86); }
      a.needsUpdate = true; g.computeVertexNormals(); return g;
    }

    /* ١ غشاء بلازمي */
    const mem = K.part(B, 'membrane', 'غشاء بلازمي', 204, 'الغشاء البلازمي حاجز خاص يساعد على ضبط ما يدخل إلى الخلية وما يخرج منها، وتشترك جميع الخلايا في هذه الصفة الشكلية.', [0, 1, 0], 0.8);
    K.add(mem, cellGeo(1, 3), MM(K, PAL.plasma, { op: 0.3, r: 0.32, ei: 0.04, double: true }));
    K.lab(mem, 'غشاء بلازمي', [0.2, -0.55, 0.9], [-0.5, -1.45, 0.6]);

    /* ٢ سيتوبلازم */
    const cyto = K.part(B, 'cyto', 'سيتوبلازم', 204, 'البيئة داخل الخلية شبه سائلة وتسمى السيتوبلازم؛ والعضيات لا تسبح في الخلية، ولكن تدعمها تراكيب داخل السيتوبلازم.', [0, 0.6, 0], 0.5);
    K.add(cyto, cellGeo(0.955, 3), MM(K, PAL.fluid, { op: 0.13, r: 0.3, ei: 0.05 }));
    K.lab(cyto, 'سيتوبلازم', [0.9, 0.45, 0.2], [2.1, 1.05, 0.4]);

    /* ٣ نواة: غلاف نووي مقطوع ربعه الأمامي العلوي، وعليه ثقوب نووية */
    const nuc = K.part(B, 'nucleus', 'نواة', 204, 'النواة هي التركيب الذي ينظم عمليات الخلية وتحوي معظم DNA الخلية؛ وتحاط بغشاء مزدوج يسمى الغلاف النووي، له ثقوب تسمح للمواد الأكبر حجما بدخول النواة والخروج منها.', [-0.4, 0.6, 0.3], 0.3);
    const top = new THREE.SphereGeometry(NR, K.seg(44), K.seg(16), 3 * PI / 4, 1.5 * PI, 0, PI / 2);
    const bot = new THREE.SphereGeometry(NR, K.seg(44), K.seg(16), 0, 2 * PI, PI / 2, PI / 2);
    const inner = new THREE.SphereGeometry(NR * 0.93, K.seg(36), K.seg(14), 3 * PI / 4, 1.5 * PI, 0, PI / 2);
    [top, bot, inner].forEach(g => K.organic(g, 0.006, 9, 2));
    const nGeo = merge(K, [top, bot]); nGeo.translate(NC[0], NC[1], NC[2]);
    K.add(nuc, nGeo, MM(K, PAL.nucleus, { r: 0.45, double: true }));
    inner.translate(NC[0], NC[1], NC[2]);
    K.add(nuc, inner, MM(K, dark(K, PAL.nucleus, 0.62), { r: 0.6, double: true }));   /* الطبقة الداخلية للغلاف المزدوج */
    /* المادة الكروماتينية: كتلة داخلية خافتة */
    const chrom = new THREE.SphereGeometry(NR * 0.86, K.seg(32), K.seg(20)); K.organic(chrom, 0.03, 7, 5); chrom.translate(NC[0], NC[1], NC[2]);
    K.add(nuc, chrom, MM(K, dark(K, PAL.nucleus, 0.82), { op: 0.42, r: 0.6 }));
    const pores = [];
    for (let i = 0; i < 46; i++) {
      const y = 1 - 2 * (i + 0.5) / 46, rr = Math.sqrt(1 - y * y), th = i * PI * (3 - Math.sqrt(5));
      const d = [Math.cos(th) * rr, y, Math.sin(th) * rr];
      const phi = Math.atan2(d[2] / rr || 0, -d[0] / rr || 0); let ph = (phi + 2 * PI) % (2 * PI);
      if (y > 0.02 && ph > PI / 4 && ph < 3 * PI / 4) continue;          /* لا ثقوب في الجزء المقطوع */
      pores.push({ p: [NC[0] + d[0] * NR, NC[1] + d[1] * NR, NC[2] + d[2] * NR], q: K.alignY(d), s: 1 });
    }
    const pGeo = new THREE.TorusGeometry(0.022, 0.008, 6, K.seg(12)); pGeo.rotateX(PI / 2);
    K.inst(nuc, pGeo, MM(K, dark(K, PAL.nucleus, 0.45), { r: 0.6 }), pores);
    K.lab(nuc, 'نواة', [NC[0] - 0.3, NC[1] + 0.2, NC[2] + 0.2], [-2.1, 1.05, 0.4]);

    /* ٤ نوية */
    const nol = K.part(B, 'nucleolus', 'نوية', 204, 'يتم إنتاج الرايبوسومات في النوية داخل النواة.', [0, 1, 0.5], 0.45);
    K.blob(nol, 0.13, PAL.nucleolus, { amp: 0.008, freq: 22, seed: 4, material: MM(K, PAL.nucleolus, { r: 0.35, ei: 0.06 }) }, [NC[0] + 0.02, NC[1] + 0.05, NC[2] + 0.06]);
    K.lab(nol, 'نوية', [NC[0] + 0.05, NC[1] + 0.12, NC[2] + 0.15], [-0.45, 1.5, 0.6]);

    /* ٥ شبكة إندوبلازمية خشنة: صفائح منحنية حول النواة من الأمام واليمين والأسفل، عليها رايبوسومات */
    const rer = K.part(B, 'rer', 'شبكة إندوبلازمية خشنة', 204, 'عندما ترتبط الرايبوسومات مع منطقة على الشبكة الإندوبلازمية فإن هذه المنطقة تسمى الشبكة الإندوبلازمية الخشنة، وتبدو كثيرة النتوءات والبروزات.', [0.3, -0.5, 1], 0.35);
    const shells = [], studs = [], RS = [0.52, 0.6, 0.68];
    RS.forEach((r, i) => {
      const p0 = PI * 0.38 + i * 0.06, pl = PI * 0.78 - i * 0.12, t0 = PI * 0.5 + 0.06, tl = PI * (0.34 - i * 0.03);
      const g = new THREE.SphereGeometry(r, K.seg(40), K.seg(14), p0, pl, t0, tl);
      /* حواف متموجة وانثناءات */
      const a = g.attributes.position;
      for (let k = 0; k < a.count; k++) { const x = a.getX(k), y = a.getY(k), z = a.getZ(k), w = 1 + 0.035 * Math.sin(Math.atan2(z, x) * 14 + i) * Math.cos(y * 18); a.setXYZ(k, x * w, y * w, z * w); }
      a.needsUpdate = true; g.computeVertexNormals(); g.translate(NC[0], NC[1], NC[2]); shells.push(g);
      for (let k = 0; k < K.seg(60); k++) {
        const ph = p0 + R() * pl, th = t0 + R() * tl, rr = r + 0.012;
        const d = [-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)];
        studs.push({ p: [NC[0] + d[0] * rr, NC[1] + d[1] * rr, NC[2] + d[2] * rr], s: 1 });
      }
    });
    K.add(rer, merge(K, shells), MM(K, PAL.er, { r: 0.45, double: true }));
    K.inst(rer, new THREE.SphereGeometry(0.016, 8, 6), MM(K, dark(K, PAL.ribosome, 0.85), { r: 0.5 }), studs);
    K.lab(rer, 'شبكة إندوبلازمية خشنة', [NC[0] + 0.2, NC[1] - 0.35, NC[2] + 0.55], [-2.1, -0.35, 0.4]);

    /* ٦ شبكة إندوبلازمية ملساء: قنوات أنبوبية متصلة بلا رايبوسومات */
    const ser = K.part(B, 'ser', 'شبكة إندوبلازمية ملساء', 204, 'الأجزاء من الشبكة الإندوبلازمية التي لا ترتبط معها رايبوسومات تسمى الشبكة الإندوبلازمية الملساء، ومن وظائفها بناء الكربوهيدرات والدهون المعقدة.', [0.3, -1, 0.6], 0.3);
    const SC = [0.12, -0.36, 0.5], serG = [];
    for (let i = 0; i < 5; i++) {
      const pts = [];
      for (let k = 0; k <= 6; k++) {
        const t = k / 6;
        pts.push([SC[0] - 0.3 + t * 0.6 + 0.05 * Math.sin(t * 9 + i), SC[1] + (i - 2) * 0.045 + 0.04 * Math.sin(t * 7 + i * 2), SC[2] - 0.12 + (i % 3) * 0.1 + 0.06 * Math.cos(t * 6 + i)]);
      }
      serG.push(tubeGeo(K, pts, 0.024, t => 0.8 + 0.2 * Math.sin(t * 12 + i), 40, 10));
    }
    for (let i = 0; i < 4; i++) {   /* وصلات بين القنوات */
      const x = SC[0] - 0.2 + i * 0.13;
      serG.push(tubeGeo(K, [[x, SC[1] - 0.09, SC[2] - 0.05], [x + 0.03, SC[1], SC[2] + 0.02], [x, SC[1] + 0.09, SC[2] + 0.05]], 0.018, null, 12, 8));
    }
    K.add(ser, merge(K, serG), MM(K, dark(K, PAL.er, 0.78), { r: 0.42 }));
    K.lab(ser, 'شبكة إندوبلازمية ملساء', [SC[0], SC[1] - 0.05, SC[2] + 0.1], [0.95, -1.45, 0.6]);

    /* ٧ رايبوسومات حرة في السيتوبلازم */
    const ribo = K.part(B, 'ribo', 'رايبوسومات', 204, 'الرايبوسومات عضيات تساعد الخلية على صنع البروتين، وتتكون من RNA والبروتين ولا تحاط بغشاء؛ يسبح بعضها بحرية في السيتوبلازم ويرتبط بعضها الآخر مع الشبكة الإندوبلازمية.', [0.5, 0.4, 1], 0.3);
    const rib = [], GC = [0.68, -0.02, 0.22];
    while (rib.length < K.seg(130)) {
      const p = [(R() * 2 - 1) * EA, (R() * 2 - 1) * EB * 0.8, (R() * 2 - 1) * EC];
      if (!inCell(p, 0.86) || dist(p, NC) < 0.76 || dist(p, GC) < 0.3 || dist(p, SC) < 0.3) continue;
      rib.push({ p: p, s: 0.8 + R() * 0.4 });
    }
    const rPin = instPin(K, ribo, new THREE.SphereGeometry(0.02, 10, 8), MM(K, PAL.ribosome, { r: 0.45 }), rib, [1.0, -0.25, 0.55]);
    K.lab(ribo, 'رايبوسومات', rPin.p, [2.1, -0.9, 0.4]);

    /* ٨ جهاز جولجي: أكياس غشائية مسطحة متراصة منحنية، وحويصلات حولها */
    const golgi = K.part(B, 'golgi', 'جهاز جولجي', 204, 'جهاز جولجي مكون من مجموعة من الأغشية المتراصة تعدل البروتينات وترتبها وتغلفها داخل أكياس تسمى الحويصلات، ثم تلتحم الحويصلات بالغشاء البلازمي لتحرر البروتينات.', [1, 0.1, 0.4], 0.35);
    const gG = [], vG = [];
    for (let i = 0; i < 5; i++) {
      const L = 0.27 - Math.abs(i - 2) * 0.03, W = 0.075, yy = (i - 2) * 0.055;
      const out = K.smoothOutline([[-L, 0], [-L * 0.85, W * 0.8], [-L * 0.4, W], [0, W * 0.8], [L * 0.4, W], [L * 0.85, W * 0.8], [L, 0], [L * 0.85, -W * 0.8], [L * 0.4, -W], [0, -W * 0.8], [-L * 0.4, -W], [-L * 0.85, -W * 0.8], [-L, 0]], 40);
      const sh = new THREE.Shape(out.map(p => new THREE.Vector2(p[0], p[1])));
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.011, bevelSize: 0.009, bevelSegments: 2, curveSegments: K.seg(16) });
      /* انحناء الكيس: طرفاه يرتفعان (شكل هلالي) ويلتف قليلا حول النواة */
      const a = g.attributes.position; for (let k = 0; k < a.count; k++) { const x = a.getX(k), y = a.getY(k); a.setZ(k, a.getZ(k) + 1.5 * x * x + 0.6 * y * y); }
      a.needsUpdate = true;
      g.rotateX(-PI / 2); g.rotateY(0.55); g.rotateZ(0.12); g.translate(GC[0], GC[1] + yy, GC[2]); g.computeVertexNormals();
      gG.push(g);
      /* حويصلات تنبثق عند طرفي الكيس */
      [-1, 1].forEach(s => { const ex = s * (L + 0.04); vG.push(ball(K, 0.026 - Math.abs(i - 2) * 0.003, [GC[0] + ex * Math.cos(0.55), GC[1] + yy + 1.5 * ex * ex + 0.02, GC[2] - ex * Math.sin(0.55)], 12, 8)); });
    }
    K.add(golgi, merge(K, gG), MM(K, PAL.golgi, { r: 0.42, double: true }));
    K.add(golgi, merge(K, vG), MM(K, dark(K, PAL.golgi, 0.9), { r: 0.4 }));
    K.lab(golgi, 'جهاز جولجي', [GC[0] + 0.1, GC[1], GC[2] + 0.12], [2.1, 0.0, 0.4]);

    /* ٩ ميتوكندريا: غشاء خارجي مفتوح من الأمام يظهر الغشاء الداخلي الكثير الطيات */
    const mito = K.part(B, 'mito', 'ميتوكندريا', 204, 'الميتوكندريا عضيات تنتج الطاقة، تحول جزيئات المواد المغذية إلى طاقة قابلة للاستخدام؛ ولها غشاء خارجي وغشاء داخلي كثير الطيات.', [0.7, 0.5, 0.6], 0.35);
    const mProf = K.smoothProfile([[0.001, -0.22], [0.06, -0.205], [0.1, -0.15], [0.11, 0], [0.1, 0.15], [0.06, 0.205], [0.001, 0.22]], 30);
    const mOut = new THREE.LatheGeometry(mProf.map(p => new THREE.Vector2(p[0], p[1])), K.seg(32), 0.32 * PI, 1.36 * PI); mOut.computeVertexNormals();
    /* الغشاء الداخلي: حافة كبسولة مع طيات عميقة متناوبة من الجانبين */
    const cw = (y, ph) => { const w = Math.sqrt(Math.max(0, 1 - (y / 0.2) ** 2)) * 0.09, f = Math.sin(((y + 0.19) / 0.38) * PI * 6 + ph); return w * (f > 0.55 ? 0.2 : 1); };
    const crO = [];
    for (let k = 0; k <= 60; k++) { const y = -0.19 + 0.38 * k / 60; crO.push([cw(y, 0), y]); }
    for (let k = 60; k >= 0; k--) { const y = -0.19 + 0.38 * k / 60; crO.push([-cw(y, PI), y]); }
    const crS = new THREE.Shape(crO.map(p => new THREE.Vector2(p[0], p[1])));
    const crG = new THREE.ExtrudeGeometry(crS, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.008, bevelSegments: 2, curveSegments: 4 }); crG.translate(0, 0, -0.015); crG.computeVertexNormals();
    const MT = [{ p: [0.95, -0.22, 0.42], r: [0.2, 0.3, PI / 2 + 0.25] }, { p: [0.3, 0.42, -0.35], r: [-0.3, 0.2, PI / 2 - 0.4] }];
    const moMat = MM(K, PAL.mito, { r: 0.42, double: true }), miMat = MM(K, dark(K, PAL.mito, 0.72), { r: 0.5 });
    MT.forEach(t => { [[mOut, moMat], [crG, miMat]].forEach(gm => { const me = new THREE.Mesh(gm[0], gm[1]); me.position.set(t.p[0], t.p[1], t.p[2]); me.rotation.set(t.r[0], t.r[1], t.r[2]); mito.add(me); }); });
    K.lab(mito, 'ميتوكندريا', [MT[0].p[0], MT[0].p[1] + 0.05, MT[0].p[2] + 0.1], [2.1, -0.45, 0.4]);

    /* ١٠ جسم محلل: حويصلة تحوي إنزيمات هاضمة */
    const lyso = K.part(B, 'lyso', 'جسم محلل', 204, 'الأجسام المحللة حويصلات تحوي مواد تهضم أو تحلل العضيات وجزيئات المواد المغذية الزائدة، وتهضم أيضا البكتيريا والفيروسات التي تدخل الخلية.', [-0.6, -0.6, 0.7], 0.3);
    const LS = [[-0.95, -0.3, 0.45], [0.05, 0.4, 0.52]];
    const lMat = MM(K, PAL.lysosome, { op: 0.72, r: 0.35, ei: 0.05 }), lgMat = MM(K, dark(K, PAL.lysosome, 0.5), { r: 0.5 });
    LS.forEach((c, i) => {
      K.blob(lyso, 0.095 - i * 0.015, PAL.lysosome, { amp: 0.006, freq: 30, seed: 6 + i, material: lMat }, c);
      const gr = []; for (let k = 0; k < 7; k++) gr.push(ball(K, 0.018, [c[0] + (R() - 0.5) * 0.09, c[1] + (R() - 0.5) * 0.09, c[2] + (R() - 0.5) * 0.09], 8, 6));
      K.add(lyso, merge(K, gr), lgMat);
    });
    K.lab(lyso, 'جسم محلل', [LS[0][0] - 0.05, LS[0][1] - 0.04, LS[0][2] + 0.05], [-2.1, -0.95, 0.4]);

    /* ١١ مريكز: حزمتان متعامدتان، كل منهما تسع مجموعات ثلاثية من الأنيبيبات الدقيقة */
    const cen = K.part(B, 'centriole', 'مريكز', 204, 'يتكون المريكز من مجموعة من الأنيبيبات الدقيقة، ويعمل في أثناء انقسام الخلية؛ وتوجد المريكزات في سيتوبلازم الخلايا الحيوانية وهي قريبة من النواة.', [-1, 0.2, 0.5], 0.3);
    const CC = [-1.0, 0.04, 0.32], cRods = [];
    [[0, 0, 0], [PI / 2, 0, 0.3]].forEach((rot, b) => {
      for (let k = 0; k < 9; k++) for (let j = 0; j < 3; j++) {
        const a = k / 9 * 2 * PI + j * 0.16, r = 0.05 + j * 0.008;
        const g = new THREE.CylinderGeometry(0.0085, 0.0085, 0.17, 6, 1);
        g.translate(r * Math.cos(a), 0, r * Math.sin(a));
        xf(K, g, [CC[0] + b * 0.06, CC[1] + b * 0.02, CC[2] - b * 0.04], [rot[0] + 0.3, rot[2], -0.5]);
        cRods.push(g);
      }
    });
    K.add(cen, merge(K, cRods), MM(K, dark(K, PAL.centriole, 0.92), { r: 0.45 }));
    K.lab(cen, 'مريكز', [CC[0], CC[1] + 0.05, CC[2] + 0.08], [-2.1, 0.35, 0.4]);

    /* ١٢ أنيبيب دقيق: أسطوانات طويلة رفيعة مجوفة من البروتين في السيتوبلازم */
    const micro = K.part(B, 'micro', 'أنيبيب دقيق', 204, 'الأنيبيبات الدقيقة تراكيب أسطوانية طويلة مجوفة من البروتين تكون هيكلا صلبا للخلية، وتساعد على حركة المواد داخل الخلية.', [0, 1, -0.4], 0.3);
    const mtG = [];
    [[[-1.25, 0.15, -0.25], [-0.95, 0.42, -0.45], [-0.45, 0.55, -0.55], [0.1, 0.52, -0.6]],
     [[-1.2, 0.3, 0.15], [-0.85, 0.5, 0.05], [-0.35, 0.58, -0.1], [0.25, 0.58, -0.2], [0.75, 0.42, -0.3]],
     [[-1.0, 0.1, 0.62], [-0.7, 0.36, 0.55], [-0.25, 0.5, 0.45]],
     [[0.5, 0.48, 0.3], [0.9, 0.35, 0.15], [1.2, 0.15, -0.05]]].forEach(pts => {
      if (pts.every(p => inCell(p, 0.95))) mtG.push(tubeGeo(K, pts, 0.014, null, 48, 8));
      else mtG.push(tubeGeo(K, pts.map(p => [p[0] * 0.9, p[1] * 0.9, p[2] * 0.9]), 0.014, null, 48, 8));
    });
    K.add(micro, merge(K, mtG), MM(K, dark(K, PAL.cytoskeleton, 0.9), { r: 0.4, ei: 0.05 }));
    K.lab(micro, 'أنيبيب دقيق', [-0.9, 0.45, -0.1], [-1.45, 1.5, 0.6]);

    void rPin;
    B.root.rotation.set(0.42, -0.22, 0);
    K.views(B, {
      xray: ['membrane', 'cyto'],
      cutaway: { parts: ['membrane', 'cyto'], normal: [0, 0, -1], point: [0, 0, 0.15] },
      steps: [
        { caption: 'الغشاء البلازمي حاجز خاص يساعد على ضبط ما يدخل إلى الخلية وما يخرج منها.', sourcePage: 199, parts: ['membrane'] },
        { caption: 'البيئة داخل الخلية شبه سائلة وتسمى السيتوبلازم، والأنيبيبات الدقيقة تكون هيكلا صلبا للخلية.', sourcePage: 205, parts: ['cyto', 'micro'] },
        { caption: 'النواة هي التركيب الذي ينظم عمليات الخلية، ويتم إنتاج الرايبوسومات في النوية داخل النواة.', sourcePage: 206, parts: ['nucleus', 'nucleolus'] },
        { caption: 'تساعد الرايبوسومات الخلية على صنع البروتين؛ يسبح بعضها بحرية في السيتوبلازم ويرتبط بعضها مع الشبكة الإندوبلازمية الخشنة.', sourcePage: 206, parts: ['ribo', 'rer'] },
        { caption: 'الشبكة الإندوبلازمية الملساء لا ترتبط معها رايبوسومات، ومن وظائفها بناء الكربوهيدرات والدهون المعقدة.', sourcePage: 206, parts: ['ser'] },
        { caption: 'ينتقل بعض البروتين بحويصلات من الشبكة الإندوبلازمية إلى جهاز جولجي الذي يعدله ويرتبه ويغلفه.', sourcePage: 207, parts: ['rer', 'golgi'] },
        { caption: 'الميتوكندريا تحول جزيئات المواد المغذية إلى طاقة قابلة للاستخدام.', sourcePage: 209, parts: ['mito'] },
        { caption: 'الأجسام المحللة تهضم أو تحلل العضيات وجزيئات المواد المغذية الزائدة.', sourcePage: 208, parts: ['lyso'] },
        { caption: 'يتكون المريكز من مجموعة من الأنيبيبات الدقيقة، ويعمل في أثناء انقسام الخلية.', sourcePage: 209, parts: ['centriole', 'micro'] }
      ]
    });
  });

  /* =================================================================
   * 8-2 الأحماض النووية والبروتينات — الشكل 8-24 (ص ٢٢٢) والشكل 8-21 (ص ٢١٩)
   * أسفل: سلسلة حمض نووي من ثلاثة نيوكليوتيدات، كل منها مجموعة فوسفات وسكر خماسي حلقي وقاعدة نيتروجينية،
   * يرتبط سكر كل نيوكليوتيد بفوسفات النيوكليوتيد التالي. أعلى: ثنائي الببتيد بالكرات والعصي؛ حول كل ذرة كربون مركزية
   * مجموعة أمين أو رابطة ببتيدية، وذرة هيدروجين، ومجموعة متغيرة، ومجموعة كاربوكسيل
   * ================================================================= */
  D('b21_8_2', {
    name: 'الأحماض النووية والبروتينات', chapter: 8, lesson: '8-2', sourcePage: 222, explode: EX2,
    alt: 'مجسم جزيئي لسلسلة حمض نووي من نيوكليوتيدات يتكون كل منها من مجموعة فوسفات وسكر وقاعدة نيتروجينية، وبجانبها ثنائي الببتيد الذي يحوي حول كل ذرة كربون مركزية مجموعة أمين وذرة هيدروجين والمجموعة المتغيرة ومجموعة كاربوكسيل، ويرتبط الحمضان الأمينيان برابطة ببتيدية.'
  }, (K, B) => {
    const THREE = K.THREE, PAL = K.PAL, PI = Math.PI;
    const RC = 0.072, RN = 0.072, RO = 0.068, RH = 0.046, ST = 0.02;   /* أنصاف أقطار الذرات والعصي (ثنائي الببتيد) */
    const rc = 0.05, rn = 0.056, ro = 0.056, rp = 0.08;                      /* ذرات أصغر في السلسلة حتى تظهر الحلقات */

    /* ---- النيوكليوتيد في إطاره المحلي: مركز حلقة السكر عند الأصل ---- */
    const SN = 1.2, sc3 = v => [v[0] * SN, v[1] * SN, v[2] * SN];
    const pent = [90, 18, -54, -126, 162].map(d => sc3([0.13 * Math.cos(d * PI / 180), 0.13 * Math.sin(d * PI / 180), 0]));
    const O4 = pent[0], C1 = pent[1], C2 = pent[2], C3 = pent[3], C4 = pent[4];
    const C5 = sc3([-0.25, 0.14, 0.02]), O2 = sc3([0.13, -0.24, 0.07]);
    const P = sc3([-0.32, 0.42, 0]), OP5 = sc3([-0.29, 0.27, 0.01]), OPf = sc3([-0.48, 0.45, 0.02]), OPu = sc3([-0.27, 0.58, -0.05]), OPd = sc3([-0.35, 0.43, 0.17]);
    const NUp = 0.75 * SN, C3prev = [C3[0], C3[1] + NUp, C3[2]];
    const HX = sc3([0.39, 0.05, 0]), hexA = [180, 120, 60, 0, -60, -120];
    const hex = hexA.map(d => [HX[0] + 0.14 * SN * Math.cos(d * PI / 180), HX[1] + 0.14 * SN * Math.sin(d * PI / 180), 0]);
    const N1 = hex[0], C2b = hex[1], N3 = hex[2], C4b = hex[3];
    const Ob = [C2b[0] - 0.07, C2b[1] + 0.12, 0.02], Nb = [C4b[0] + 0.14, C4b[1], 0.02];
    /* ثلاثة نيوكليوتيدات متتالية في سلسلة أفقية أسفل المجسم: الإطار المحلي يدار ربع دورة فتتدلى القواعد إلى الأسفل */
    const CY = -0.42;
    const NL = [0, 1, 2].map(i => ({ p: [(1 - i) * NUp, CY, 0], r: [0, 0, -PI / 2] }));
    const W = v => [v[1], -v[0], v[2]];                  /* من الإطار المحلي إلى إحداثيات المجسم (دون الإزاحة) */
    const wp = (i, v) => { const q = W(v); return [NL[i].p[0] + q[0], NL[i].p[1] + q[1], NL[i].p[2] + q[2]]; };

    /* ١ مجموعة فوسفات */
    const ph = K.part(B, 'phosphate', 'مجموعة فوسفات', 222, 'يرتبط سكر الرايبوز في أحد النيوكليوتيدات مع مجموعة فوسفات لنيوكليوتيد آخر في الأحماض النووية مثل DNA وRNA.', [-1, 0.2, 0], 0.3);
    const phAt = wp(1, P);
    instPin(K, ph, ball(K, rp, P), MM(K, PAL.phosphate, { r: 0.38 }), NL, phAt);
    instPin(K, ph, merge(K, [OP5, OPf, OPu, OPd].map(o => ball(K, ro, o))), MM(K, PAL.oxygen, { r: 0.4 }), NL, phAt);
    instPin(K, ph, merge(K, [stick(K, P, OP5, ST), stick(K, P, OPf, ST), stick(K, P, OPu, ST), stick(K, P, OPd, ST * 1.25), stick(K, OP5, C5, ST), stick(K, OPu, C3prev, ST)]), MM(K, dark(K, PAL.phosphate, 0.8), { r: 0.45 }), NL, phAt);
    K.lab(ph, 'مجموعة فوسفات', phAt, [-2.1, 0.05, 0.4]);

    /* ٢ سكر: حلقة خماسية (أربع ذرات كربون وذرة أكسجين) مع مجموعة CH2 */
    const sg = K.part(B, 'sugar', 'سكر', 222, 'تحوي نيوكليوتيدات الـ DNA سكر الرايبوز المنقوص الأكسجين، في حين تحوي نيوكليوتيدات RNA سكر الرايبوز.', [-0.3, -0.2, 1], 0.3);
    const sgAt = wp(1, [0, 0, 0]);
    const ringG = [tubeGeo(K, pent, 0.032, null, 40, 10, true), ball(K, rc, C1), ball(K, rc, C2), ball(K, rc, C3), ball(K, rc, C4), ball(K, rc, C5), stick(K, C4, C5, ST)];
    instPin(K, sg, merge(K, ringG), MM(K, PAL.sugar, { r: 0.4 }), NL, sgAt);
    instPin(K, sg, merge(K, [ball(K, ro, O4), ball(K, ro, O2), stick(K, C2, O2, ST)]), MM(K, PAL.oxygen, { r: 0.42 }), NL, sgAt);
    K.lab(sg, 'سكر', sgAt, [-2.1, -0.55, 0.4]);

    /* ٣ قاعدة نيتروجينية: حلقة سداسية تبرز خارج السلسلة */
    const bs = K.part(B, 'base', 'قاعدة نيتروجينية', 222, 'القاعدة النيتروجينية تبرز خارج السلسلة، فهي قابلة لتكوين رابطة هيدروجينية مع قواعد أخرى في نيوكليوتيدات أخرى.', [0.3, -0.4, 0.9], 0.3);
    const bsAt = wp(2, HX);
    const bRing = [tubeGeo(K, hex, 0.032, null, 48, 10, true), stick(K, C1, N1, ST), ball(K, rc, hex[1]), ball(K, rc, hex[3]), ball(K, rc, hex[4]), ball(K, rc, hex[5]), stick(K, C2b, Ob, ST), stick(K, C4b, Nb, ST)];
    instPin(K, bs, merge(K, bRing), MM(K, PAL.proton, { r: 0.42 }), NL, bsAt);
    instPin(K, bs, merge(K, [ball(K, rn, N1), ball(K, rn, N3), ball(K, rn, Nb)]), MM(K, PAL.nitrogen, { r: 0.4 }), NL, bsAt);
    instPin(K, bs, ball(K, ro, Ob), MM(K, dark(K, PAL.oxygen, 0.95), { r: 0.42 }), NL, bsAt);
    K.lab(bs, 'قاعدة نيتروجينية', bsAt, [-2.0, -1.2, 0.4]);

    /* ---- ثنائي الببتيد: N–C–C(=O)–N(H)–C–C(=O)–OH كما في الشكل 8-21 ---- */
    const X0 = -0.82, Y0 = 0.62, DX = 0.27, zz = k => (k % 2 ? 0.05 : -0.03);
    const at = (i, dy, dz) => [X0 + i * DX, Y0 + zz(i) + (dy || 0), dz || 0];
    const aN1 = at(0), aCa1 = at(1), aC1 = at(2), aN2 = at(3), aCa2 = at(4), aC2 = at(5), aOH = at(6, -0.03);
    const aHa = [aN1[0] - 0.13, aN1[1] + 0.13, 0.05], aHb = [aN1[0] - 0.13, aN1[1] - 0.13, 0.05];
    const aR1 = at(1, 0.3, 0.06), aR2 = at(4, 0.3, 0.06), aH1 = at(1, -0.21, 0.07), aH2 = at(4, -0.21, 0.07);
    const aO1 = at(2, -0.25, 0), aHn = at(3, 0.2, 0), aO2 = at(5, -0.25, 0), aHo = [aOH[0] + 0.11, aOH[1] + 0.1, 0.02];
    /* هالة شفافة لكل مجموعة (مثل المربعات الملونة في الشكل) */
    function halo(g, c, center, sc) { K.blob(g, 1, c, { amp: 0, material: MM(K, c, { op: 0.16, r: 0.3, ei: 0.08 }) }, center, sc); }
    const atom = (g, r, p, mat) => K.add(g, ball(K, r, p, 22, 16), mat);

    /* ٤ مجموعة أمين */
    const am = K.part(B, 'amino', 'مجموعة أمين', 219, 'ترتبط ذرة الكربون المركزية بمجموعة الأمين (-NH2)، وتتكون الرابطة الببتيدية بين مجموعة الأمين لحمض أميني ومجموعة الكاربوكسيل لحمض أميني آخر.', [-0.4, 1, 0.3], 0.3);
    atom(am, RN, aN1, MM(K, PAL.nitrogen, { r: 0.4 }));
    const hM = MM(K, PAL.hydrogen, { r: 0.45 });
    atom(am, RH, aHa, hM); atom(am, RH, aHb, hM);
    K.add(am, merge(K, [stick(K, aN1, aHa, ST), stick(K, aN1, aHb, ST)]), MM(K, dark(K, PAL.nitrogen, 0.8), { r: 0.45 }));
    halo(am, PAL.proton, [aN1[0] - 0.06, aN1[1], 0], [0.17, 0.22, 0.12]);
    K.lab(am, 'مجموعة أمين', aN1, [-2.0, 0.9, 0.4]);

    /* ٥ ذرة كربون مركزية */
    const ca = K.part(B, 'calpha', 'ذرة كربون مركزية', 219, 'توجد ذرة كربون مركزية في الأحماض الأمينية، ويكون الكربون أربع روابط مشتركة.', [0, 0.1, 1], 0.3);
    const cM = MM(K, PAL.carbon, { r: 0.4 });
    atom(ca, RC, aCa1, cM); atom(ca, RC, aCa2, cM);
    K.add(ca, merge(K, [stick(K, aN1, aCa1, ST), stick(K, aCa1, aC1, ST), stick(K, aN2, aCa2, ST), stick(K, aCa2, aC2, ST)]), MM(K, dark(K, PAL.carbon, 1.6), { r: 0.45 }));
    K.lab(ca, 'ذرة كربون مركزية', [aCa2[0], aCa2[1], 0.05], [1.9, 1.3, 0.4]);

    /* ٦ ذرة هيدروجين */
    const hh = K.part(B, 'hatom', 'ذرة هيدروجين', 219, 'إحدى الروابط الأربع لذرة الكربون المركزية تكون مع الهيدروجين.', [0, -1, 0.3], 0.3);
    const hM2 = MM(K, PAL.hydrogen, { r: 0.45 });
    atom(hh, RH, aH1, hM2); atom(hh, RH, aH2, hM2);
    K.add(hh, merge(K, [stick(K, aCa1, aH1, ST), stick(K, aCa2, aH2, ST)]), MM(K, dark(K, PAL.yolk, 0.9), { r: 0.45 }));
    halo(hh, PAL.yolk, aH1, [0.08, 0.08, 0.08]); halo(hh, PAL.yolk, aH2, [0.08, 0.08, 0.08]);
    K.lab(hh, 'ذرة هيدروجين', aH2, [2.0, 0.25, 0.4]);

    /* ٧ المجموعة المتغيرة (R) */
    const rg = K.part(B, 'rgroup', 'المجموعة المتغيرة', 219, 'تجعل المجموعة المتغيرة (-R) كل حمض أميني مختلفا عن الآخر، وهناك 20 مجموعة متغيرة مختلفة.', [0, 1, 0.2], 0.3);
    const rM = MM(K, PAL.leaf, { r: 0.4 });
    K.blob(rg, 0.085, PAL.leaf, { amp: 0.012, freq: 30, seed: 3, material: rM }, aR1, [1, 1.1, 1]);
    K.blob(rg, 0.085, PAL.leaf, { amp: 0.012, freq: 30, seed: 9, material: rM }, aR2, [1.1, 1, 1]);
    K.add(rg, merge(K, [stick(K, aCa1, aR1, ST), stick(K, aCa2, aR2, ST)]), MM(K, dark(K, PAL.leaf, 0.75), { r: 0.45 }));
    K.lab(rg, 'المجموعة المتغيرة', aR1, [-1.4, 1.5, 0.4]);

    /* ٨ مجموعة كاربوكسيل: C(=O)–OH في طرف ثنائي الببتيد */
    const cx = K.part(B, 'carboxyl', 'مجموعة كاربوكسيل', 219, 'ترتبط ذرة الكربون المركزية بمجموعة الكاربوكسيل (-COOH).', [1, 0, 0.2], 0.3);
    atom(cx, RC, aC2, MM(K, dark(K, PAL.carbon, 1.15), { r: 0.4 }));
    const oM = MM(K, PAL.oxygen, { r: 0.42 });
    atom(cx, RO, aO2, oM); atom(cx, RO, aOH, oM); atom(cx, RH, aHo, MM(K, PAL.hydrogen, { r: 0.45 }));
    K.add(cx, merge(K, [stick(K, aC2, aO2, ST * 1.25), stick(K, aC2, aOH, ST), stick(K, aOH, aHo, ST)]), MM(K, dark(K, PAL.oxygen, 0.75), { r: 0.45 }));
    halo(cx, PAL.fluid, [aC2[0] + 0.08, aC2[1] - 0.08, 0], [0.24, 0.22, 0.12]);
    K.lab(cx, 'مجموعة كاربوكسيل', [aC2[0] + 0.1, aC2[1] - 0.05, 0.03], [2.05, 0.8, 0.4]);

    /* ٩ رابطة ببتيدية: بين مجموعة الكاربوكسيل للحمض الأول ومجموعة الأمين للثاني (C(=O)–N(H)) */
    const pb = K.part(B, 'peptide', 'رابطة ببتيدية', 219, 'تربط عدة روابط مشتركة تسمى الروابط الببتيدية الأحماض الأمينية معا لتكون البروتينات، وتتكون نتيجة تفاعل كيميائي.', [0.1, -1, -0.4], 0.3);
    atom(pb, RC, aC1, MM(K, dark(K, PAL.carbon, 1.15), { r: 0.4 }));
    atom(pb, RO, aO1, MM(K, PAL.oxygen, { r: 0.42 }));
    atom(pb, RN, aN2, MM(K, PAL.nitrogen, { r: 0.4 }));
    atom(pb, RH, aHn, MM(K, PAL.hydrogen, { r: 0.45 }));
    K.add(pb, stick(K, aC1, aN2, ST * 1.6), MM(K, PAL.atp, { r: 0.35, ei: 0.12 }));
    K.add(pb, merge(K, [stick(K, aC1, aO1, ST * 1.25), stick(K, aN2, aHn, ST)]), MM(K, dark(K, PAL.atp, 0.75), { r: 0.45 }));
    halo(pb, PAL.atp, [(aC1[0] + aN2[0]) / 2, (aC1[1] + aN2[1]) / 2 - 0.03, 0], [0.26, 0.26, 0.12]);
    K.lab(pb, 'رابطة ببتيدية', [(aC1[0] + aN2[0]) / 2, (aC1[1] + aN2[1]) / 2, 0.03], [2.0, -0.3, 0.4]);

    B.root.rotation.set(0.22, -0.28, 0);
    K.views(B, {
      steps: [
        { caption: 'يتكون الحمض النووي من وحدات بنائية صغيرة مكررة تسمى النيوكليوتيدات، كلها تحوي ثلاث وحدات: الفوسفات والقاعدة النيتروجينية وسكر الرايبوز الخماسي.', sourcePage: 221, parts: ['phosphate', 'sugar', 'base'] },
        { caption: 'يرتبط سكر الرايبوز في أحد النيوكليوتيدات مع مجموعة فوسفات لنيوكليوتيد آخر.', sourcePage: 222, parts: ['sugar', 'phosphate'] },
        { caption: 'القاعدة النيتروجينية تبرز خارج السلسلة، فهي قابلة لتكوين رابطة هيدروجينية مع قواعد أخرى.', sourcePage: 222, parts: ['base'] },
        { caption: 'توجد ذرة كربون مركزية في الأحماض الأمينية، ويكون الكربون أربع روابط مشتركة.', sourcePage: 219, parts: ['calpha'] },
        { caption: 'إحدى هذه الروابط مع الهيدروجين، والثلاث الأخرى مع مجموعة الأمين ومجموعة الكاربوكسيل والمجموعة المتغيرة.', sourcePage: 219, parts: ['hatom', 'amino', 'carboxyl', 'rgroup'] },
        { caption: 'تجعل المجموعة المتغيرة كل حمض أميني مختلفا عن الآخر، وهناك 20 مجموعة متغيرة مختلفة.', sourcePage: 219, parts: ['rgroup'] },
        { caption: 'تتكون الرابطة الببتيدية بين مجموعة الأمين لحمض أميني ومجموعة الكاربوكسيل لحمض أميني آخر.', sourcePage: 219, parts: ['peptide'] }
      ]
    });
  });
})();
