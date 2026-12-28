/* =====================================================================
 * biology-ksa — js/models/bio22/ch2.js
 * مجسمات الفصل 2 من «الأحياء 2-2» (الجهاز العصبي)
 *   b22_2_1  الخلية العصبية الميلينية (الشكل 2-1، ص 36) ومعها عقدة مكبرة: الغشاء والقنوات والأيونات (الأشكال 2-3 إلى 2-5، ص 37–39)
 *   b22_2_2  الدماغ والحبل الشوكي (الشكل 2-9، ص 43، ونص ص 44–45)
 *   b22_2_3  التشابك العصبي والدوبامين وطرائق تأثير العقاقير (الشكل 2-12، ص 49، ونص ص 48–52)
 * كل اسم وتعليق من نص الكتاب مع صفحته. يحمل كسولا عبر registry.js.
 * الأسطح العضوية تولد عند البناء من حقول مسافة بأدوات util.js، بلا ملفات ولا صور.
 * ===================================================================== */
(function () {
  'use strict';
  const D = window.BioModels21.define, U = window.BioModels22, THREE = window.THREE;
  const LOW = U.LOW, { abs, min, max, sqrt, hypot, sin, cos, exp, PI } = Math;
  const { cl, sst, ell, rc, smin, smax, uni, cut, net, section, geom, lin, tint, quiet, framer, mix } = U;

  /* نقطة تسمية ثابتة على السطح: مجموعة بلا هندسة، فيثبت المحرك النقطة في الموضع نفسه */
  const pin = (K, part, text, at) => { const g = new THREE.Group(); part.add(g); K.lab(g, text, at, [at[0], at[1], at[2] + 0.002]); return g; };
  const vcm = (K, glow, o) => U.vc(K, Object.assign({ r: 0.42, m: 0.05, glow: new THREE.Color(glow).multiplyScalar(0.6).getHex() }, o || {}));
  const inst = (K, g, geo, m, list) => { const im = K.inst(g, geo, m, list); im.frustumCulled = false; return im; };
  /* تسميات العرض الكامل: ما في off يسكت حتى تبدأ خطوة تعرضه، فلا يزيد الظاهر على ثمان */
  const hush = (B, off, st) => { if (st) quiet(B, st); else B.parts.forEach(p => { p.userData.labelOff = off.indexOf(p.userData.key) >= 0; }); };
  /* تدرج لوني بين لونين مع تعتيم التجاويف */
  const two = (hi, lo) => { const a = lin(hi), b = lin(lo); return (C, ao) => C.copy(b).lerp(a, cl(0.08 + 0.95 * Math.pow(ao, 1.4), 0, 1)); };
  const chain = pts => { const f = pts.slice(1).map((q, i) => rc(pts[i], q, pts[i][3], q[3])); return (x, y, z) => { let d = 1e9; for (let i = 0; i < f.length; i++) { const e = f[i](x, y, z); if (e < d) d = e; } return d; }; };
  /* دمج سلاسل كثيرة بسرعة: كل سلسلة داخل كرة محيطة فتتجاوز البعيدة */
  const bush = (list, k) => {
    const n = list.length, S = new Float64Array(n * 4), F = list.map((pts, i) => { let c = [0, 0, 0], r = 0; pts.forEach(p => { c[0] += p[0] / pts.length; c[1] += p[1] / pts.length; c[2] += p[2] / pts.length; }); pts.forEach(p => { r = max(r, hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) + p[3]); }); S.set([c[0], c[1], c[2], r], i * 4); return chain(pts); });
    return (x, y, z) => { let m = 1e9; for (let i = 0; i < n; i++) { const o = i * 4, a = x - S[o], b = y - S[o + 1], c = z - S[o + 2], lim = m + k + S[o + 3]; if (lim > 0 && a * a + b * b + c * c > lim * lim) continue; m = smin(m, F[i](x, y, z), k); } return m; };
  };
  /* علامتا الشحنة: موجب وسالب بحواف مدورة */
  const bar = (r, l, rot) => U.moved(new THREE.CylinderGeometry(r, r, l, 6, 1), null, rot);
  const plusG = () => U.merge([bar(0.012, 0.075, [0, 0, 0]), bar(0.012, 0.075, [0, 0, PI / 2])]);
  const minusG = () => bar(0.012, 0.075, [0, 0, PI / 2]);

  /* =================================================================
   * 2-1 الخلية العصبية الميلينية — الشكل 2-1 (ص 36)، والسيال العصبي (ص 37–39)
   *   أعلى: خلية عصبية كاملة؛ أسفل: قطعة مكبرة مقطوعة من المحور عند عقدة
   * ================================================================= */
  const EX1 = { order: [], axis: [0, 1, 0], gap: 0.05, fixed: ['axon', 'membrane', 'body'],
    out: { dendrites: [-1, 0.4, 0], nucleus: [0, 0.4, 1], organelles: [0, 0.3, 1], myelin: [0, 1, 0], nodes: [0, 0, 1], terminals: [1, 0, 0], impulse: [0, 0.6, 1], channels: [0, 0, 1], pump: [0, -0.4, 1], sodium: [0, -1, 0], potassium: [0, 0, 1], proteins: [0, -0.3, 1] } };
  D('b22_2_1', {
    name: 'الخلية العصبية والسيال العصبي', chapter: 2, lesson: '2-1', sourcePage: 36, explode: EX1,
    alt: 'مجسم متحرك لخلية عصبية: زوائد شجيرية متفرعة وجسم خلية مفتوح تظهر فيه النواة، ومحور يغلفه الغمد الميليني وبين قطعه عقد ينتقل السيال العصبي بينها وثبا، وتحته قطعة مكبرة من المحور عند عقدة تظهر القنوات والمضخة وأيونات الصوديوم والبوتاسيوم.'
  }, (K, B) => {
    const PAL = K.PAL, SO = [-0.98, 0.92, 0];
    const C_BODY = 0xe8921c, C_DEND = 0xd94f28;

    /* مسار المحور: في المستوى z=0 ليظهر مقطعه كاملا */
    const AX = new THREE.CatmullRomCurve3([[-0.98, 0.92], [-0.66, 0.72], [-0.36, 0.62], [0.02, 0.78], [0.4, 1.12], [0.78, 1.2], [1.08, 0.92], [1.2, 0.56]].map(p => K.V3(p[0], p[1], 0)), false, 'centripetal');
    const S0 = 0.155, S1 = 0.93, NS = 5, GAP = 0.02, seg = i => [mix(S0, S1, i / NS) + GAP / 2, mix(S0, S1, (i + 1) / NS) - GAP / 2];
    const RA = 0.057, RM = 0.124;

    /* ١ الزوائد الشجيرية: أشجار متفرعة تستدق نحو الأطراف */
    const den = K.part(B, 'dendrites', 'الزوائد الشجيرية', 36, 'تستقبل إشارات تسمى السيالات من الخلايا العصبية. وتحوي الخلية العصبية أكثر من مجموعة منها.', [-1, 0.4, 0], 0.4);
    const R = K.rng(23), paths = [], trees = [];
    const grow = (p, a, el, len, r, depth, trail, tree) => {
      const n = 3, pts = [[...p, r]]; let q = p, an = a, e = el;
      for (let i = 1; i <= n; i++) { an += (R() - 0.5) * 0.42; e = e * 0.8 + (R() - 0.5) * 0.4; const l = len / n; q = [q[0] + cos(an) * cos(e) * l, q[1] + sin(an) * cos(e) * l, q[2] + sin(e) * l]; pts.push([...q, max(r * (1 - 0.32 * i / n), 0.0125)]); }
      tree.push(pts); const tr = trail.concat(pts.slice(1));
      if (depth <= 0) { paths.push(tr.slice().reverse()); return; }
      const sp = 0.42 + 0.25 * R(), rr = pts[n][3];
      grow(q, an + sp, e + 0.35 * (R() - 0.5), len * (0.72 + 0.2 * R()), rr * 0.8, depth - 1, tr, tree); grow(q, an - sp * (0.8 + 0.4 * R()), e - 0.35 * (R() - 0.5), len * (0.66 + 0.25 * R()), rr * 0.76, depth - 1, tr, tree);
    };
    const DR = [[1.42, 0.25, 0.34, 0.062], [2.25, -0.3, 0.36, 0.07], [2.95, 0.25, 0.32, 0.062], [3.75, -0.2, 0.34, 0.068], [4.55, 0.25, 0.32, 0.06], [0.62, -0.25, 0.27, 0.05]];
    DR.forEach(d => { const t = [], p = [SO[0] + cos(d[0]) * 0.2, SO[1] + sin(d[0]) * 0.2, SO[2] + sin(d[1]) * 0.1]; grow(p, d[0], d[1], d[2], d[3], 2, [], t); trees.push(t); });
    const dendF = bush([].concat(...trees), 0.03);
    const dA = lin(C_BODY), dB = lin(C_DEND), dC = lin(0x7a2413);
    K.add(den, net(dendF, [-2.2, -0.35, -0.75], [0.3, 2.2, 0.75], 0.0165, (C, ao, x, y, z) => { const r = hypot(x - SO[0], y - SO[1], z); C.copy(dA).lerp(dB, sst(0.24, 0.55, r)).lerp(dC, 0.75 * (1 - sst(0.2, 0.75, ao))); }, 0.05, 1.45), vcm(K, 0x7a3a18));
    { const p = paths[4]; pin(K, den, 'الزوائد الشجيرية', [p[2][0], p[2][1], p[2][2] + 0.03]); }

    /* ٢ جسم الخلية: مفتوح من الأمام على السيتوبلازم */
    const bod = K.part(B, 'body', 'جسم الخلية', 36, 'يحوي النواة والكثير من العضيات.', [0, 1, 0], 0.4);
    const hill = AX.getPointAt(0.1), hill2 = AX.getPointAt(0.17), stubs = DR.map(d => rc([SO[0], SO[1], 0], [SO[0] + cos(d[0]) * 0.36, SO[1] + sin(d[0]) * 0.36, sin(d[1]) * 0.17], 0.13, d[3] * 0.92));
    const somaF = uni(0.11, ell(SO[0], SO[1], 0, 0.31, 0.285, 0.27), ...stubs, rc([SO[0], SO[1], 0], [hill.x, hill.y, 0], 0.15, 0.075), rc([hill.x, hill.y, 0], [hill2.x, hill2.y, 0], 0.075, RA));
    const scoop = ell(SO[0], SO[1], 0.27, 0.235, 0.215, 0.2), openF = cut(0.035, somaF, scoop), sA = lin(C_BODY), sB = lin(0x8a4310), sC = lin(0xf6c67a), sD = lin(0xc0692c);
    K.add(bod, net(openF, [-1.45, 0.45, -0.32], [-0.35, 1.4, 0.34], 0.0195, (C, ao, x, y, z) => {
      if (scoop(x, y, z) < 0.012) { const n = 0.5 + 0.5 * sin(x * 41 + 2.2 * sin(y * 23)) * sin(y * 37 + 1.7 * sin(x * 29)); C.copy(sD).lerp(sC, 0.35 + 0.5 * n); } else C.copy(sB).lerp(sA, cl(0.1 + 0.95 * Math.pow(ao, 1.3), 0, 1));
    }, 0.09, 1.4), vcm(K, 0x7a4a18));
    pin(K, bod, 'جسم الخلية', [SO[0] + 0.13, SO[1] + 0.235, 0.14]);

    /* ٣ النواة */
    const nuc = K.part(B, 'nucleus', 'النواة', 36, 'توجد في جسم الخلية العصبية.', [0, 0.4, 1], 0.4), NP = [SO[0] - 0.02, SO[1] + 0.01, 0.13];
    const nG = U.moved(K.organic(new THREE.SphereGeometry(0.108, K.seg(34), K.seg(24)), 0.004, 30, 3), NP), nA = lin(0x8f6bff), nB = lin(0x4a2bb0);
    K.add(nuc, tint(nG, (C, ao, x, y, z) => { const n = sin(x * 60 + 2 * sin(y * 47)) * sin(y * 53 + z * 40); C.copy(nB).lerp(nA, 0.72 + 0.28 * n); }), vcm(K, 0x3a2a80, { r: 0.3 }));
    pin(K, nuc, 'النواة', [NP[0] - 0.03, NP[1] + 0.02, NP[2] + 0.11]);

    /* ٤ العضيات حول النواة */
    const org = K.part(B, 'organelles', 'العضيات', 36, 'يحوي جسم الخلية العصبية الكثير من العضيات.', [0, 0.3, 1], 0.4), og = [], RO = K.rng(5);
    for (let i = 0; i < (LOW ? 13 : 20); i++) {
      const a = i / (LOW ? 13 : 20) * 2 * PI + 0.34 * RO(), rr = 0.146 + 0.05 * RO(), x = SO[0] + cos(a) * rr * 1.06, y = SO[1] + sin(a) * rr * 0.96, dd = hypot((x - SO[0]) / 0.235, (y - SO[1]) / 0.215), z = 0.27 - 0.2 * sqrt(max(0, 1 - dd * dd)) + 0.006, k = i % 3;
      if (k === 0) og.push(U.paint(U.moved(new THREE.SphereGeometry(1, LOW ? 9 : 14, LOW ? 6 : 9), [x, y, z], [0, 0, a + 1.2 + RO()], [0.036, 0.016, 0.016]), 0xff7a45));
      else if (k === 1) og.push(U.paint(U.moved(new THREE.SphereGeometry(1, 9, 6), [x, y, z], null, 0.0135), 0xd04dff));
      else { const p = []; for (let j = 0; j <= 6; j++) { const t = a - 0.17 + 0.34 * j / 6; p.push([SO[0] + cos(t) * rr * 1.06, SO[1] + sin(t) * rr * 0.96, z + 0.004 * (j % 2)]); } og.push(U.paint(U.tubeGeo(K, p, 0.0085, U.bothEnds(0.4), 16, 6), 0x2ec4b6)); }
    }
    K.add(org, U.merge(og), vcm(K, 0x4a4040, { r: 0.35 }));

    /* ٥ المحور */
    const axo = K.part(B, 'axon', 'المحور', 36, 'ينقل السيالات العصبية من جسم الخلية إلى خلايا عصبية أخرى وإلى العضلات والغدد.', [0, -1, 0], 0.4);
    const sub = (a, b, n) => { const p = []; for (let i = 0; i <= n; i++) { const v = AX.getPointAt(mix(a, b, i / n)); p.push([v.x, v.y, v.z]); } return p; };
    const axT = two(0xe8921c, 0x8a4310), axG = U.tubeGeo(K, sub(0.13, 1, 40), RA, null, 90, LOW ? 9 : 14); tint(axG, axT, () => 0.9); axG.deleteAttribute('uv');
    /* وجه المقطع الطولي: لب المحور وحزام الميلين (يظهر في وضع المقطع) */
    const ribbon = (a, b, f0, f1, n, z, col) => { const P = [], N = [], Cc = [], I = [], c = lin(col); for (let i = 0; i <= n; i++) { const u = i / n, t = mix(a, b, u), p = AX.getPointAt(t), T = AX.getTangentAt(t); [f0(u), f1(u)].forEach(r => { P.push(p.x - T.y * r, p.y + T.x * r, z); N.push(0, 0, 1); Cc.push(c.r, c.g, c.b); }); if (i) { const q = i * 2; I.push(q - 2, q, q - 1, q - 1, q, q + 1); } } return geom(P, N, Cc, I); };
    K.add(axo, U.merge([axG, ribbon(0.13, 1, () => -RA * 0.99, () => RA * 0.99, 60, -0.004, 0x9c5a20), ribbon(0.13, 1, () => -RA * 0.8, () => RA * 0.8, 60, -0.003, 0xffd27a)]), vcm(K, 0x7a4a18, { double: true }));
    { const p = AX.getPointAt(0.155 - 0.02); pin(K, axo, 'المحور', [p.x, p.y, 0.072]); }

    /* ٦ الغمد الميليني: قطع بينها اختناقات */
    const mye = K.part(B, 'myelin', 'الغمد الميليني (النخاعي)', 39, 'طبقة عازلة حول المحور من مواد دهنية تسمى الميلين، لا تستطيع أيونات الصوديوم والبوتاسيوم الانتشار عبرها.', [0, 1, 0], 0.4);
    const mA = lin(0xb9cbe8), mB = lin(0x7189b8), mD = lin(0x52688f), prof = u => RA + 0.004 + (RM - RA) * Math.pow(max(0, 1 - Math.pow(abs(2 * u - 1), 7)), 0.42), mG = [];
    for (let i = 0; i < NS; i++) {
      const s = seg(i), g = U.tubeGeo(K, sub(s[0], s[1], 14), 1, t => prof(t) * (1 + 0.018 * sin(t * 23 + i)), 42, LOW ? 12 : 22), m = K.seg(LOW ? 12 : 22);
      const n = K.seg(42); tint(g, C => C.copy(mA));
      const c = g.attributes.color, C = new THREE.Color();
      for (let v = 0; v < c.count; v++) { const u = Math.floor(v / (m + 1)) / n, w = (v % (m + 1)) / m * 2 * PI, s1 = sin(u * 34 + w * 1), e = sst(0, 0.1, min(u, 1 - u)); C.copy(mA).lerp(mB, 0.28 * sst(0.55, 1, s1)).lerp(mD, 0.65 * (1 - e)); C.toArray(c.array, v * 3); }
      g.deleteAttribute('uv'); mG.push(g);
      [1, -1].forEach(d => { mG.push(ribbon(s[0], s[1], u => d * RA * 1.02, u => d * prof(u) * 0.985, 22, -0.006, 0x7f95bd)); for (let q = 0; q < 3; q++) mG.push(ribbon(s[0], s[1], u => d * mix(RA, prof(u), 0.12 + q * 0.3), u => d * mix(RA, prof(u), 0.3 + q * 0.3), 22, -0.0045, 0xd5e2f6)); });
    }
    const myeM = K.add(mye, U.merge(mG), vcm(K, 0x5a6a86, { r: 0.36, double: true }));
    { const s = seg(2), p = AX.getPointAt((s[0] + s[1]) / 2); pin(K, mye, 'الغمد الميليني', [p.x, p.y + 0.02, RM + 0.006]); }

    /* ٧ العقد: حلقات ضيقة من الغشاء المكشوف تضيء عند وصول السيال */
    const nod = K.part(B, 'nodes', 'العقد', 39, 'اختناقات على طول المحور. تصل الأيونات عندها إلى الغشاء البلازمي، فينتقل جهد الفعل وثبا من عقدة إلى أخرى.', [0, 0, 1], 0.4);
    const NODE = []; for (let i = 0; i <= NS; i++) NODE.push(mix(S0, S1, i / NS));
    const ndM = U.MM(K, 0x35c9a4, { flatBump: true, r: 0.3, ei: 0.1 });
    K.add(nod, U.merge(NODE.slice(1, NS).map(t => U.tubeGeo(K, sub(t - 0.011, t + 0.011, 4), RA * 1.12, u => 0.92 + 0.08 * sin(PI * u), 6, LOW ? 12 : 18))), ndM);
    { const p = AX.getPointAt(NODE[3]); pin(K, nod, 'عقدة', [p.x, p.y, RA * 1.2]); }

    /* ٨ نهايات المحور العصبية */
    const ter = K.part(B, 'terminals', 'نهايات المحور العصبية', 36, 'تفرعات في طرف المحور يصل إليها السيال ليعبر إلى خلايا أخرى.', [1, 0, 0], 0.4);
    const E0 = AX.getPointAt(1), TB = [], tEnds = [];
    [[-0.34, -0.24, 0.05], [-0.13, -0.36, -0.1], [0.09, -0.38, 0.1], [0.3, -0.26, -0.04], [0.36, -0.06, 0.08]].forEach(e => { const a = [E0.x, E0.y + 0.06, 0], m = [E0.x + e[0] * 0.42, E0.y + e[1] * 0.5 + 0.02, e[2] * 0.6], b = [E0.x + e[0], E0.y + e[1], e[2]]; TB.push(rc(a, m, 0.036, 0.022), rc(m, b, 0.022, 0.019), ell(b[0] + e[0] * 0.06, b[1] - 0.02, b[2], 0.055, 0.05, 0.05)); tEnds.push([a, m, b]); });
    K.add(ter, net(uni(0.035, rc([E0.x, E0.y + 0.13, 0], [E0.x, E0.y + 0.02, 0], RA * 1.02, 0.042), ...TB), [E0.x - 0.5, E0.y - 0.55, -0.26], [E0.x + 0.52, E0.y + 0.2, 0.26], 0.0165, two(0xdf5a2c, 0x7a2a13), 0.05, 1.4), vcm(K, 0x7a3a18));
    pin(K, ter, 'نهايات المحور', [tEnds[2][2][0], tEnds[2][2][1] - 0.02, tEnds[2][2][2] + 0.05]);

    /* ٩ السيال العصبي: نبضة مضيئة تسري في الزوائد ثم تثب بين العقد */
    const imp = K.part(B, 'impulse', 'السيال العصبي', 37, 'شحنة كهربائية تنتقل على طول الخلية العصبية، وينتج عن مثير كاللمس أو الصوت. ويسمى أيضا جهد الفعل.', [0, 0.6, 1], 0.4);
    const glM = U.MM(K, 0x16c8f2, { flatBump: true, ei: 0.7, r: 0.3 }), haM = U.MM(K, 0x10b8f0, { flatBump: true, ei: 0.85, r: 0.3 });
    const CR = 0.05, core = inst(K, imp, new THREE.SphereGeometry(CR, K.seg(16), K.seg(11)), glM, [...Array(18)].map(() => ({ p: SO, s: 0.001 })));
    const halo = K.add(imp, new THREE.TorusGeometry(0.122, 0.034, K.seg(12), K.seg(36)), haM); halo.castShadow = false; halo.userData.noOcclude = true;

    /* ================= القطعة المكبرة: محور مقطوع طوليا عند عقدة ================= */
    const IY = -0.8, IX = 1.34, R1 = 0.36, R2 = 0.55, NW = 0.62;
    const ig = p => { const g = new THREE.Group(); g.position.set(0, IY, 0); p.add(g); return g; };
    /* نصف أنبوب خلفي: z ≤ 0، نصف قطره دالة في x */
    const half = (f, x0, x1, n, m, tone, inside) => { const P = [], C = [], I = [], c = new THREE.Color(); n = K.seg(n); m = K.seg(m); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const x = mix(x0, x1, i / n), w = PI * j / m, r = f(x); P.push(x, r * cos(w), -r * sin(w)); tone(c, x, w); C.push(c.r, c.g, c.b); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = i * (m + 1) + j, r = q + m + 1; if (inside) I.push(q, r, q + 1, q + 1, r, r + 1); else I.push(q, q + 1, r, r, q + 1, r + 1); } return geom(P, null, C, I); };
    /* شريط في مستوى المقطع بين نصفي قطرين */
    const strip2 = (f0, f1, x0, x1, n, col, z) => { const G = []; [1, -1].forEach(d => { const P = [], N = [], C = [], I = [], c = lin(col); for (let i = 0; i <= n; i++) { const x = mix(x0, x1, i / n); [f0(x), f1(x)].forEach(r => { P.push(x, d * r, z || 0); N.push(0, 0, 1); C.push(c.r, c.g, c.b); }); if (i) { const q = i * 2; if (d > 0) I.push(q - 2, q, q - 1, q - 1, q, q + 1); else I.push(q - 2, q - 1, q, q, q - 1, q + 1); } } G.push(geom(P, N, C, I)); }); return U.merge(G); };

    /* ١٠ الغشاء البلازمي للمحور */
    const mem = K.part(B, 'membrane', 'الغشاء البلازمي', 38, 'غشاء المحور. تنتشر الأيونات عبره من الوسط الأكثر تركيزا إلى الأقل تركيزا، وتعوق البروتينات فيه انتشارها.', [0, 0, -1], 0.4), gMe = ig(mem);
    const wa = lin(0xe08a2c), wb = lin(0xa04f14), ring = r => () => r;
    K.add(gMe, U.merge([
      half(ring(R1), -IX, IX, 30, 26, (c, x, w) => c.copy(wb).lerp(wa, 0.55 + 0.3 * sin(w))),
      half(ring(R1 - 0.05), -IX, IX, 30, 26, (c, x, w) => { const n = 0.5 + 0.5 * sin(x * 9 + 2 * sin(w * 5)) * sin(w * 7 + x * 4); c.copy(lin(0xe8a850)).lerp(wa, 0.35 + 0.4 * n + 0.3 * (1 - sin(w))); }, true),
      strip2(ring(R1 - 0.05), ring(R1 - 0.031), -IX, IX, 30, 0xb8501a), strip2(ring(R1 - 0.031), ring(R1 - 0.019), -IX, IX, 30, 0xffe9bd), strip2(ring(R1 - 0.019), ring(R1), -IX, IX, 30, 0xb8501a)
    ]), vcm(K, 0x7a4a18, { double: true }));
    pin(K, mem, 'الغشاء البلازمي', [-0.5, IY - R1 + 0.025, 0.02]);

    /* الميلين المقطوع: لفائف متتابعة تنتهي عند العقدة */
    const gMy = ig(mye), NL = LOW ? 5 : 7, mg = [], edge = d => x => { const q = (abs(x) - NW) / 0.34; return R1 + 0.006 + (R2 - R1) * Math.pow(cl(q, 0, 1), 0.5) * (1 + 0.02 * sin(x * 7)) * d; };
    [-1, 1].forEach(s => {
      const a = s < 0 ? -IX : NW, b = s < 0 ? -NW : IX; mg.push(half(edge(1), a, b, 30, 30, (c, x, w) => { const q = sst(0, 0.3, abs(x) - NW), l = 0.5 + 0.5 * sin(x * 30 + w * 2); c.copy(mD).lerp(mA, 0.35 + 0.65 * q).lerp(mB, 0.3 * l); }));
      mg.push(strip2(edge(0), edge(1), a, b, 34, 0x6f86b3, -0.002)); for (let i = 0; i < NL; i++) mg.push(strip2(edge((i + 0.14) / NL), edge((i + 0.8) / NL), a, b, 34, i % 2 ? 0xb3c5e4 : 0xdbe6f8));
    });
    K.add(gMy, U.merge(mg), vcm(K, 0x5a6a86, { r: 0.4, double: true }));

    /* ١١ القنوات: بروتين من نصفين بينهما ممر ينفتح */
    const CHN = [[-0.42, 1, 0], [-0.16, 1, 1], [0.12, 1, 0], [0.4, 1, 1], [-0.36, -1, 1], [0.38, -1, 0]];
    const cha = K.part(B, 'channels', 'القنوات', 38, 'ممرات في الغشاء البلازمي تمر من خلالها الأيونات. تفتح عندما يصل المنبه إلى عتبة التنبيه.', [0, 0, 1], 0.4), gCh = ig(cha);
    const lobe = (() => { const g = new THREE.LatheGeometry([[0.001, -0.075], [0.03, -0.068], [0.041, -0.045], [0.031, -0.012], [0.032, 0.014], [0.043, 0.048], [0.031, 0.07], [0.001, 0.078]].map(p => new THREE.Vector2(p[0], p[1])), K.seg(16)); g.computeVertexNormals(); g.deleteAttribute('uv'); return g; })();
    const chM = [U.MM(K, 0xff8a1f, { flatBump: true, r: 0.32, ei: 0.05 }), U.MM(K, 0x8d5bff, { flatBump: true, r: 0.32, ei: 0.05 })];
    const chI = [0, 1].map(k => { const l = CHN.filter(c => c[2] === k); return { l, im: inst(K, gCh, lobe, chM[k], [...Array(l.length * 3)].map(() => ({ p: [0, 0, 0] }))) }; });
    const setCh = (k, o) => { const q = chI[k]; q.l.forEach((c, i) => { const y = c[1] * (R1 - 0.025), d = 0.031 + 0.022 * o; U.setInst(q.im, i * 3, [c[0] - d, y, 0.012], [0, 0, c[1] * o * 0.12], 1); U.setInst(q.im, i * 3 + 1, [c[0] + d, y, 0.012], [0, 0, -c[1] * o * 0.12], 1); U.setInst(q.im, i * 3 + 2, [c[0], y, -0.045], null, 1); }); };
    pin(K, cha, 'قناة', [CHN[2][0], IY + R1 + 0.03, 0.05]);

    /* ١٢ المضخة */
    const PX = 0.02, pmp = K.part(B, 'pump', 'مضخة الصوديوم والبوتاسيوم', 38, 'بروتينات في الغشاء البلازمي تنقل أيونات الصوديوم خارج الخلية وأيونات البوتاسيوم داخلها بالنقل النشط: 3 أيونات صوديوم مقابل كل أيونين من البوتاسيوم.', [0, -0.4, 1], 0.4), gPu = new THREE.Group(); ig(pmp).add(gPu); gPu.position.set(PX, -R1 + 0.02, 0.01);
    const puF = cut(0.03, uni(0.05, ell(-0.068, 0, 0, 0.052, 0.125, 0.07), ell(0.068, 0, 0, 0.052, 0.12, 0.07), ell(0, 0, -0.05, 0.08, 0.11, 0.045)), rc([0, -0.2, 0.06], [0, 0.2, 0.06], 0.045, 0.045));
    K.add(gPu, net(puF, [-0.16, -0.16, -0.12], [0.16, 0.16, 0.1], 0.0125, two(0xff6f9f, 0x7a1440), 0.03, 1.4), vcm(K, 0x7a2a4a));
    pin(K, pmp, 'المضخة', [PX + 0.06, IY - R1 - 0.05, 0.07]);

    /* ١٣ الصوديوم و١٤ البوتاسيوم و١٥ البروتينات السالبة */
    const na = K.part(B, 'sodium', 'أيونات الصوديوم', 38, 'توجد خارج الخلية أكثر مما في داخلها وقت الراحة، وتدخل سريعا عبر القنوات عند وصول المنبه إلى عتبة التنبيه.', [0, -1, 0], 0.4), gNa = ig(na);
    const po = K.part(B, 'potassium', 'أيونات البوتاسيوم', 38, 'توجد داخل الخلية أكثر مما في خارجها وقت الراحة، وتنتقل إلى الخارج بعد دخول الصوديوم.', [0, 0, 1], 0.4), gK = ig(po);
    const RI = K.rng(9), naL = [], kL = [], inP = () => [mix(-1.25, 1.25, RI()), (R1 - 0.13) * (2 * RI() - 1), -0.12 * RI()];
    const NN = LOW ? 18 : 24, NK = LOW ? 16 : 22;
    for (let i = 0; i < NN; i++) { const c = chI[0].l[i % 3], h = [mix(-0.55, 0.55, ((i * 0.618) % 1)), c[1] * (R1 + 0.11 + 0.13 * RI()), 0.05]; naL.push({ h, c, to: [c[0] + 0.3 * (RI() - 0.5), c[1] * (0.05 + 0.13 * RI()), 0.02], d: RI(), stay: i % 6 === 5 }); }
    for (let i = 0; i < NK; i++) { const c = chI[1].l[i % 3], h = inP(); if (i % 2) h[0] *= 0.42; kL.push({ h, c, to: [c[0] + 0.24 * (RI() - 0.5), c[1] * (R1 + 0.12 + 0.12 * RI()), 0.03], d: RI(), stay: !(i % 2) }); }
    const naI = inst(K, gNa, new THREE.SphereGeometry(0.03, K.seg(16), K.seg(11)), U.MM(K, 0xffa229, { flatBump: true, r: 0.24, ei: 0.12 }), [...Array(NN + 3)].map(() => ({ p: [0, 0.6, 0] })));
    const kI = inst(K, gK, new THREE.SphereGeometry(0.036, K.seg(16), K.seg(11)), U.MM(K, 0x8a5cff, { flatBump: true, r: 0.24, ei: 0.12 }), [...Array(NK + 2)].map(() => ({ p: [0, 0, 0] })));
    pin(K, na, 'أيونات الصوديوم', [naL[2].h[0], IY + 0.5, 0.05]); pin(K, po, 'أيونات البوتاسيوم', [0.75, IY - 0.08, 0.02]);
    const pro = K.part(B, 'proteins', 'بروتينات بشحنة سالبة', 37, 'توجد في السيتوبلازم، وتبقي داخل الخلية مشحونا بشحنة سالبة أكثر من خارجها وقت الراحة.', [0, -0.3, 1], 0.4), gPr = ig(pro);
    const pb = K.organic(new THREE.SphereGeometry(1, K.seg(20), K.seg(14)), 0.22, 2.6, 4).scale(0.06, 0.06, 0.06), pl = [[-1.05, 0.1], [-0.62, -0.14], [-0.22, 0.05], [0.24, -0.08], [0.62, 0.13], [1.12, -0.1]].map((p, i) => ({ p: [p[0], p[1], -0.13], r: [i, i * 2, i], s: [1.25, 0.92, 0.92] }));
    inst(K, gPr, pb, U.MM(K, 0x2fae9b, { flatBump: true, r: 0.4 }), pl);

    /* الشحنات على جانبي الغشاء: تنعكس مؤقتا مع جهد الفعل */
    const QX = []; for (let i = 0; i < 6; i++) QX.push(-0.53 + i * 0.212 + (i % 2 ? 0.01 : 0));
    const gQ = ig(imp), qP = inst(K, gQ, plusG(), U.MM(K, 0xffe14d, { flatBump: true, ei: 0.45 }), [...Array(24)].map(() => ({ p: [0, 0, 0], s: 0.001 }))), qM = inst(K, gQ, minusG(), U.MM(K, 0x6fd3ff, { flatBump: true, ei: 0.45 }), [...Array(24)].map(() => ({ p: [0, 0, 0], s: 0.001 })));
    const setQ = f => { let n = 0; QX.forEach(x => [1, -1].forEach(d => [1, -1].forEach(o => { const v = f(x), p = o > 0 ? v : 1 - v, y = d * (R1 - 0.025 + o * 0.085); U.setInst(qP, n, [x, y, 0.05], null, max(p, 0.001)); U.setInst(qM, n, [x, y, 0.05], null, max(1 - p, 0.001)); n++; }))); };

    /* خطا التكبير من العقدة إلى القطعة */
    const nz = AX.getPointAt(NODE[2]);
    const zoomM = K.add(nod, U.merge([[-0.06, -NW], [0.06, NW]].map(q => U.tubeGeo(K, [[nz.x + q[0], nz.y - 0.05, -0.05], [mix(nz.x, q[1], 0.55), mix(nz.y, IY + R1, 0.55), -0.1], [q[1], IY + R1 + 0.02, -0.02]], 0.006, null, 20, 5))), U.MM(K, 0x35c9a4, { op: 0.5, flatBump: true }));

    /* ================= الحركة ================= */
    const pathAt = (p, u) => { const n = p.length - 1, f = cl(u, 0, 0.9999) * n, i = Math.floor(f), t = f - i; return [mix(p[i][0], p[i + 1][0], t), mix(p[i][1], p[i + 1][1], t), mix(p[i][2], p[i + 1][2], t)]; };
    const DP = paths.filter((p, i) => i % 3 === 0).slice(0, 8), Ycol = K.V3(0, 0, 1), qn = new THREE.Quaternion(), col0 = lin(0x35c9a4), col1 = lin(0x7ef9ff);
    /* زمن دورة السيال 5 ثوان: الزوائد، ثم الجسم، ثم الوثب بين العقد، ثم النهايات */
    const T = 5;
    function wave(u, mode) {
      let n = 0;
      for (let i = 0; i < 8; i++) { const p = DP[i % DP.length], v = cl((u - 0.02 * (i % 4)) / 0.24, 0, 1), on = v > 0 && v < 1 && mode !== 'axon', q = pathAt(p, v); U.setInst(core, n++, [q[0], q[1], q[2] + 0.02], null, on ? 0.68 * sst(0, 0.1, v) : 0.001); }
      const a = u * NS >= 0 ? (u - 0.36) / 0.42 * NS : 0, k = Math.floor(a), f = a - k, s = u < 0.27 || u > 0.8 ? -1 : u < 0.36 ? mix(0.02, NODE[0], (u - 0.27) / 0.09) : mix(NODE[cl(k, 0, NS)], NODE[cl(k + 1, 0, NS)], sst(0.45, 0.95, f)), pause = u >= 0.36 && u < 0.8 ? 1 - sst(0.4, 0.55, f) * (1 - sst(0.9, 1, f)) : 0.4;
      const ok = s >= 0 && mode !== 'dend';
      if (ok) { const p = AX.getPointAt(s), t = AX.getTangentAt(s); qn.setFromUnitVectors(Ycol, t); halo.position.copy(p); halo.quaternion.copy(qn); halo.scale.setScalar(max(0.001, (0.72 + 0.5 * pause) * sst(0.1, 0.15, s))); U.setInst(core, n++, [p.x, p.y, 0], null, 1.2 + 0.24 * pause); } else { U.setInst(core, n++, SO, null, 0.001); halo.scale.setScalar(0.001); }
      for (let i = 0; i < 5; i++) { const v = (u - 0.8) / 0.16, q = pathAt(tEnds[i], v); U.setInst(core, n++, [q[0], q[1], q[2]], null, v > 0 && v < 1 && mode !== 'dend' ? 0.72 : 0.001); }
      const g = ok ? pause : 0; ndM.emissive.copy(col0).lerp(col1, g); 
    }
    /* العقدة المكبرة: v الاستقطاب المعكوس (0 راحة، 1 معكوس)، ns/kk تقدم الأيونات */
    function ions(ns, kk, on, ok, inv, t, pumpOn) {
      setCh(0, on); setCh(1, ok); setQ(x => { const w = cl(inv * 1.8 - (x + 0.55) * 0.7, 0, 1); return 1 - w; });
      const go = (q, e) => { const m = [q.c[0], q.c[1] * (R1 - 0.025), 0.012], j = 0.012, w = [j * sin(t * 1.6 + q.d * 40), j * cos(t * 1.3 + q.d * 70)]; const a = min(1, e * 2), b = max(0, e * 2 - 1), k1 = U.ease(a), k2 = U.ease(b); return [mix(mix(q.h[0], m[0], k1), q.to[0], k2) + w[0] * (1 - sin(PI * e)), mix(mix(q.h[1], m[1], k1), q.to[1], k2) + w[1] * (1 - sin(PI * e)), mix(mix(q.h[2], m[2], k1), q.to[2], k2)]; };
      naL.forEach((q, i) => U.setInst(naI, i, go(q, q.stay ? 0 : cl(ns * 1.7 - q.d * 0.7, 0, 1)), null, 1));
      kL.forEach((q, i) => U.setInst(kI, i, go(q, q.stay ? 0 : cl(kk * 1.7 - q.d * 0.7, 0, 1)), null, 1));
      /* المضخة: 3 صوديوم إلى الخارج (الأسفل) ثم 2 بوتاسيوم إلى الداخل */
      const c = (t * 0.28) % 1, y0 = -R1 + 0.02, a = cl(c / 0.45, 0, 1), b = cl((c - 0.5) / 0.45, 0, 1), sz = v => pumpOn ? sst(0, 0.12, v) * (1 - sst(0.88, 1, v)) : 0;
      for (let i = 0; i < 3; i++) U.setInst(naI, NN + i, [PX + (i - 1) * 0.045 * (0.3 + abs(2 * a - 1)), y0 + mix(0.24, -0.26, U.ease(a)) + (i === 1 ? 0.05 : 0), 0.06], null, max(0.0001, sz(a)));
      for (let i = 0; i < 2; i++) U.setInst(kI, NK + i, [PX + (i - 0.5) * 0.07 * (0.3 + abs(2 * b - 1)), y0 + mix(-0.26, 0.24, U.ease(b)) + i * 0.05, 0.06], null, max(0.0001, sz(b)));
      gPu.rotation.z = pumpOn ? 0.12 * sin(2 * PI * c) : 0;
    }
    const cyc = u => ({ on: sst(0.1, 0.16, u) * (1 - sst(0.42, 0.5, u)), ns: sst(0.12, 0.42, u) * (1 - sst(0.8, 0.97, u)), ok: sst(0.42, 0.48, u) * (1 - sst(0.72, 0.78, u)), k: sst(0.44, 0.72, u) * (1 - sst(0.82, 0.98, u)), inv: sst(0.14, 0.34, u) * (1 - sst(0.5, 0.74, u)) });
    const fr = framer(B); let step = -1, tt = 0, t00 = null;
    const DET = [0, IY, 0], VIEW = [null, [[-1.2, 0.95, 0], 0.85], [[SO[0], SO[1], 0.1], 0.5], [[0.15, 0.75, 0], 1.25], [[0.15, 0.75, 0], 1.25], [DET, 1.05], [DET, 1.05], [DET, 1.05], [[0.1, 0.8, 0], 1.3]];
    const frame = (t, s) => {
      const det = step >= 5 && step <= 7, m = step === 1 ? 'dend' : step === 3 || step === 4 || step === 8 ? 'axon' : '', u = m === 'dend' ? (s / 1.8 % 1) * 0.3 : m === 'axon' ? 0.32 + (s / 4 % 1) * 0.67 : (s / T) % 1;
      wave(step === 2 || det ? 0.999 : u, m);
      if (step === 5) ions(0, 0, 0, 0, 0, t, true);
      else if (step === 6) { const v = s % 6; ions(sst(0.8, 3, v) * (1 - sst(5.4, 6, v)), 0, sst(0.5, 0.8, v) * (1 - sst(5.2, 5.8, v)), 0, sst(1, 2.6, v) * (1 - sst(5.4, 6, v)), t, false); }
      else if (step === 7) { const v = s % 6; ions(1, sst(0.9, 3.2, v) * (1 - sst(5.4, 6, v)), 0, sst(0.6, 0.9, v) * (1 - sst(5, 5.6, v)), 1 - sst(1.4, 3.2, v) * (1 - sst(5.4, 6, v)), t, false); }
      else { const c = cyc((s / 8) % 1); ions(c.ns, c.k, c.on, c.ok, c.inv, t, true); }
    };
    frame(0, 2.6);
    B.root.rotation.set(0.05, -0.1, 0);
    K.idle(B, t => { const dt = t00 === null ? 0 : cl(t - t00, 0, 0.1); t00 = t; tt += dt; frame(t, step < 0 ? tt + 2.6 : tt); fr.tick(t); });
    const OFF = ['membrane', 'pump', 'sodium', 'potassium']; hush(B, OFF, null);
    const CELL = ['dendrites', 'body', 'nucleus', 'organelles', 'terminals'], DT = ['membrane', 'channels', 'pump', 'sodium', 'potassium', 'proteins'];
    K.views(B, {
      xray: ['dendrites', 'body', 'myelin', 'terminals'],
      cutaway: { parts: ['dendrites', 'body', 'axon', 'myelin', 'nodes', 'terminals'], normal: [0, 0, -1], point: [0, 0, 0.002] },
      steps: [
        { caption: 'هناك ثلاثة أجزاء رئيسة للخلية العصبية، هي: الزوائد الشجيرية، وجسم الخلية، والمحور.', sourcePage: 36, parts: ['dendrites', 'body', 'axon'], hide: DT },
        { caption: 'تستقبل الزوائد الشجيرية إشارات تسمى السيالات من الخلايا العصبية.', sourcePage: 36, parts: ['dendrites', 'impulse', 'body'], hide: DT },
        { caption: 'يحوي جسم الخلية العصبية النواة والكثير من العضيات.', sourcePage: 36, parts: ['body', 'nucleus', 'organelles'], hide: DT.concat('impulse') },
        { caption: 'ينقل المحور السيالات العصبية من جسم الخلية إلى خلايا عصبية أخرى وإلى العضلات والغدد.', sourcePage: 36, parts: ['axon', 'terminals', 'impulse', 'body'], hide: DT },
        { caption: 'يشكل الميلين، وهو مادة دهنية، طبقة عازلة حول المحور تسمى الغمد الميليني، وعلى طول المحور اختناقات تسمى العقد.', sourcePage: 39, parts: ['myelin', 'nodes', 'axon', 'impulse'], hide: DT },
        { caption: 'وقت الراحة: يقابل كل أيونين من البوتاسيوم يضخان إلى داخل الخلية ضخ ثلاثة أيونات صوديوم إلى خارجها، فتنتج شحنة موجبة في الخارج وسالبة في الداخل.', sourcePage: 38, parts: DT.concat('impulse'), hide: CELL.concat('axon', 'nodes') },
        { caption: 'عندما يصل المنبه إلى عتبة التنبيه تفتح قنوات في الغشاء، فتدخل أيونات الصوديوم سريعا، ويصبح داخل الخلية مشحونا بشحنة موجبة.', sourcePage: 38, parts: ['membrane', 'channels', 'sodium', 'impulse'], hide: CELL.concat('axon', 'nodes', 'pump') },
        { caption: 'ثم تفتح قنوات أخرى لتنتقل أيونات البوتاسيوم عبرها إلى الخارج، وينتقل هذا التغير في الشحنات على شكل موجات على طول المحور.', sourcePage: 38, parts: ['membrane', 'channels', 'potassium', 'impulse'], hide: CELL.concat('axon', 'nodes', 'pump') },
        { caption: 'ينتقل جهد الفعل وثبا من عقدة إلى أخرى، مما يساعد على زيادة سرعة نقل السيال العصبي على طول المحور.', sourcePage: 39, parts: ['nodes', 'impulse', 'myelin', 'axon', 'terminals'], hide: DT }
      ],
      onStep: i => { step = i; tt = 0; const det = i >= 5 && i <= 7; gMy.visible = i < 0 || det; myeM.visible = !det; zoomM.visible = i < 0; gQ.visible = i < 0 || det; hush(B, OFF, i >= 0 ? B.root.userData.views.steps[i] : null); const v = VIEW[i]; fr.go(v ? v[0] : null, v ? v[1] : 0); if (!B.upd) frame(0, [2.6, 0.9, 0, 1.35, 1.35, 0, 2, 2.2, 1.35][max(i, 0)]); }
    });
  });

  /* =================================================================
   * 2-2 الدماغ والحبل الشوكي — الشكل 2-9 (ص 43) ونص ص 44–45
   *   بالسنتيمتر: x- إلى الأمام، y إلى الأعلى، z نحو القارئ (الجانب الأيسر)؛ المستوى z=0 يفصل نصفي الكرة
   * ================================================================= */
  const EX2 = { order: [], axis: [0, 1, 0], gap: 0.05, fixed: ['pons', 'stem', 'hypothalamus'], out: { cerebrum: [0, 1, 0], cerebellum: [1, 0, 0], pituitary: [-1, -0.2, 0], medulla: [0, -1, 0], cord: [0, -1, 0], nerves: [-1, -0.3, 0], signals: [0, 0, 1] } };
  /* تلافيف المخ: موجات عشوائية متساوية الطول، خطوطها الصفرية أثلام متعرجة */
  const GY = (() => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, w = [], N = 16; for (let i = 0; i < N; i++) { const c = 1 - 2 * (i + 0.5) / N, a = i * 2.39996 + r() * 0.5, q = sqrt(1 - c * c), k = 2 * PI / (2.02 + 0.4 * (r() - 0.5)); w.push(q * cos(a) * k, q * sin(a) * k * 0.92, c * k, r() * 6.283); } const g = sqrt(2 / N); return (x, y, z) => { let v = 0; for (let i = 0; i < w.length; i += 4) v += cos(w[i] * x + w[i + 1] * y + w[i + 2] * z + w[i + 3]); return v * g; }; })();
  const seg2 = (pts) => (x, y) => { let d = 1e9; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], bx = b[0] - a[0], by = b[1] - a[1], h = cl(((x - a[0]) * bx + (y - a[1]) * by) / (bx * bx + by * by), 0, 1), e = hypot(x - a[0] - bx * h, y - a[1] - by * h); if (e < d) d = e; } return d; };
  const callosum = seg2([[-3.3, 0.35], [-4.0, 0.9], [-4.1, 1.7], [-3.4, 2.5], [-1.8, 3.05], [0.2, 3.2], [2.0, 2.85], [3.2, 2.05], [3.5, 1.25]]);
  const hemi = (() => {
    const body = uni(1.5, ell(-3.1, 1.5, 0, 5.5, 5.1, 5.9), ell(1.6, 1.9, 0, 6.3, 5.3, 6.7), ell(5.2, 0.2, 0.4, 3.7, 3.7, 4.7)), temp = uni(1, rc([-3.4, -2.0, 4.1], [2.6, -1.4, 4.7], 1.6, 1.75), rc([2.4, -1.3, 4.5], [5, -0.8, 3.6], 1.75, 1.8)), hole = ell(-0.2, 0.7, 0, 3.6, 2.1, 1.5), under = ell(1.6, -3.4, 0, 3.6, 2.7, 2.6), thal = ell(0.9, 0.75, 0.6, 1.7, 1.05, 1.0);
    return (x, y, z) => {
      let b = smin(smax(body(x, y, z), -2.35 - y + 0.12 * x, 1.6), temp(x, y, z), 0.7);
      const fy = -0.75 + 0.3 * x + 0.12 * sin(x * 1.5), df = y - fy, fis = sqrt(df * df + pow2(max(0, 5.0 - z)) + pow2(max(0, abs(x + 0.2) - 3.6)));   /* الشق الجانبي */
      b = smax(b, 0.42 - fis, 0.5);
      if (b > 1.2 || b < -1.7) { if (z > 1.8) return b; }
      const inner = min(callosum(x, y) - 0.36, hole(x, y, z)); b = smax(b, 0.13 - z, 0.55);
      if (b < 1.2 && b > -1.7) {
        let n = GY(x, y, z); const a = Math.atan2(z, y - 0.5), d = x - (0.9 - 1.9 * a + 0.3 * sin(a * 7) + 0.14 * sin(a * 15)), wc = sst(1.5, 0.85, abs(d)) * sst(0.12, 0.35, a) * sst(1.6, 1.35, a) * sst(0.2, 1, df); if (wc > 0) n = mix(n, 1.15 * sin(PI * d / 1.15), wc);
        const wt = sst(0.15, -0.3, df) * sst(-3.9, -3.2, df) * sst(2, 3.4, z) * sst(5.4, 4.2, abs(x)); if (wt > 0) n = mix(n, 1.1 * sin(PI * (df + 0.25 * sin(x * 1.9)) / 1.2), wt * 0.85);
        const q = cl(sqrt(n * n + 0.03) * 0.95 - 0.1, 0, 1), h = q * (2 - q); b += 0.66 * (1 - h) * (z < 1.6 ? sst(0.05, 0.7, inner) : 1) - 0.12;
      }
      if (z < 3.5) { b = smax(b, -hole(x, y, z), 0.3); b = smax(b, -under(x, y, z), 0.6); b = smin(b, max(callosum(x, y) - 0.36, abs(z) - 1.6, 0.05 - z), 0.12); b = min(b, max(thal(x, y, z), 0.12 - z)); }
      return b;
    };
  })();
  function flipZ(g) {
    const o = g.clone(), p = o.attributes.position.array, n = o.attributes.normal.array, ix = o.index.array;
    for (let i = 2; i < p.length; i += 3) { p[i] = -p[i]; n[i] = -n[i]; } for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } return o;
  }
  function pow2(v) { return v * v; }
  /* المخيخ: صفائح دقيقة تنتشر مروحيا من ساقه */
  const CBC = [2.7, -4.4], cbF = (() => {
    const vent = ell(2.5, -4.6, 0, 0.7, 0.7, 1.1), b0 = uni(0.8, ell(4.9, -4.75, 2.5, 2.75, 2.15, 2.75), ell(4.9, -4.75, -2.5, 2.75, 2.15, 2.75), ell(5, -4.6, 0, 2.5, 2.1, 2.4));
    return (x, y, z) => { let b = smax(b0(x, y, z), -vent(x, y, z), 0.3); if (b > 0.7 || b < -0.9) return b; const a = Math.atan2(y - CBC[1], x - CBC[0]) + 0.07 * sin(z * 0.9) + 0.02 * sin(z * 2.3 + x), f = sin(a * 25 + 0.9 * sin(a * 6 + z * 0.35)), big = exp(-pow2((a - 0.12) / 0.05)) * 0.24 + exp(-pow2((a + 0.62) / 0.045)) * 0.16; return b + 0.13 * (1 - sqrt(abs(f))) + big; };
  })();
  D('b22_2_2', {
    name: 'الدماغ والحبل الشوكي', chapter: 2, lesson: '2-2', sourcePage: 43, explode: EX2,
    alt: 'مجسم للجهاز العصبي المركزي: المخ بتلافيفه، والمخيخ أسفله من الخلف، وجذع الدماغ المكون من القنطرة والنخاع المستطيل، ومنطقة تحت المهاد والغدة النخامية في الداخل، ثم الحبل الشوكي وأعصاب شوكية تخرج منه. يظهر المقطع الأوسط التركيب الداخلي.'
  }, (K, B) => {
    const S = 0.165, OY = 0.62, OX = -0.1, X = (x, y, z) => [OX + x * S, OY + y * S, z * S], grp = p => { const g = new THREE.Group(); g.scale.setScalar(S); g.position.set(OX, OY, 0); p.add(g); return g; };
    const cT = (() => { const a = lin(0xdc7f88), b = lin(0x5a1626), w = lin(0xf0d2b0), v = lin(0x9a5068), th = lin(0xc98a6a), tm = new THREE.Color(); return (C, ao, x, y, z) => { C.copy(b).lerp(a, cl(1.08 * Math.pow(ao, 1.25) - 0.04, 0, 1)); if (z < 1.7) { const d = callosum(x, y); const i = hypot((x + 0.2) / 3.6, (y - 0.7) / 2.1); tm.copy(v).lerp(th, sst(1.12, 0.96, hypot((x - 0.9) / 1.75, (y - 0.75) / 1.1))); C.lerp(tm, 0.85 * sst(1.12, 0.98, i)).lerp(w, 0.94 * sst(0.5, 0.36, d)); } }; })();

    /* ١ المخ: نصفا كرة متناظران */
    const cer = K.part(B, 'cerebrum', 'المخ', 43, 'الجزء الأكبر من الدماغ، ويقسم إلى نصفي كرة. مسؤول عن عمليات التفكير العليا التي تتضمن اللغة والتعلم والذاكرة وحركات الجسم الإرادية (مسرد المصطلحات ص 311).', [0, 1, 0], 0.4), gC = grp(cer);
    const hG = net(hemi, [-9, -5, -0.1], [9.4, 7.7, 7.2], 0.232, cT, 0.7, 1.72), cM = vcm(K, 0x6a2a3a, { r: 0.36 });
    const near = K.add(gC, hG, cM); K.add(gC, flipZ(hG), cM);
    pin(K, cer, 'المخ', X(-2.6, 4.3, 4.6));

    /* ٢ المخيخ، ووجه مقطعه الأوسط */
    const cbl = K.part(B, 'cerebellum', 'المخيخ', 44, 'يقع في الجهة الخلفية أسفل المخ، ويسيطر على اتزان الجسم، ويحافظ على وضعه وتنسيق حركاته، وينظم المهارات الحركية البسيطة التلقائية.', [1, 0, 0], 0.4), gB = grp(cbl);
    const tree = (() => { const f = [], P0 = CBC; for (let i = 0; i < 8; i++) { const a = -1.15 + i * 0.36, l = 3.3 - 0.25 * abs(i - 3.4), m = [P0[0] + cos(a) * l * 0.55, P0[1] + sin(a) * l * 0.55], e = [P0[0] + cos(a + 0.04) * l, P0[1] + sin(a + 0.04) * l]; f.push(rc([P0[0] - 0.2, P0[1], 0], [m[0], m[1], 0], 0.26, 0.13), rc([m[0], m[1], 0], [e[0], e[1], 0], 0.13, 0.06)); [[0.45, 0.45], [0.62, -0.42], [0.8, 0.4], [0.92, -0.36]].forEach(q => { const s = [P0[0] + cos(a) * l * q[0], P0[1] + sin(a) * l * q[0]]; f.push(rc([s[0], s[1], 0], [s[0] + cos(a + q[1] * 1.7) * 0.6, s[1] + sin(a + q[1] * 1.7) * 0.6, 0], 0.07, 0.045)); }); } return (x, y) => { let d = 1e9; for (let i = 0; i < f.length; i++) d = min(d, f[i](x, y, 0)); return d; }; })();
    const bA = lin(0xc77aa8), bB = lin(0x5a2450), bW = lin(0xfbeed8), bG = lin(0xb0688f);
    const cSec = section(cbF, [2, -7.4, 0], [8, -2, 0], 0, 0.1, 0.1, 0xffffff, 0xffffff, 0xffffff); tint(cSec, (C, ao, x, y) => { const d = tree(x, y), e = -cbF(x, y, 0); C.copy(bG).lerp(bB, 0.5 * sst(0.2, 0.02, e)).lerp(bW, sst(0.05, -0.02, d)); }); cSec.translate(0, 0, -0.03);
    K.add(gB, U.merge([net(cbF, [1.8, -7.6, -5.8], [8.3, -2.1, 5.8], 0.2, (C, ao) => C.copy(bB).lerp(bA, cl(0.05 + Math.pow(ao, 1.2), 0, 1)), 0.3, 1.5), cSec]), vcm(K, 0x5a2a4a, { r: 0.42 }));
    pin(K, cbl, 'المخيخ', X(6.3, -4.9, 4.5));

    /* ٣ جذع الدماغ (الجزء العلوي الواصل)، و٤ القنطرة، و٥ النخاع المستطيل، و٦ الحبل الشوكي */
    const stF = uni(0.6, rc([1.75, -1.1, 0], [1.6, -3, 0], 0.95, 1.1, [1, 1, 1.15]), ell(0.9, -2, 0.75, 0.65, 1.1, 0.5), ell(0.9, -2, -0.75, 0.65, 1.1, 0.5));
    const poF = uni(0.5, ell(1.15, -3.5, 0, 1.45, 1.35, 1.75), rc([1.4, -3.6, 1], [3.2, -4.2, 2.1], 0.85, 0.75), rc([1.4, -3.6, -1], [3.2, -4.2, -2.1], 0.85, 0.75)), poG = (x, y, z) => { const b = poF(x, y, z); return abs(b) > 0.6 ? b : b + 0.05 * (0.5 + 0.5 * sin(y * 8 + 0.5 * sin(z * 2))) * sst(1.6, 0.6, x) + 0.16 * exp(-pow2(z / 0.22)) * sst(0.8, 0, x); };
    const CD = [[1.75, -4.6], [2.05, -6], [2.45, -7.6], [2.75, -9.4], [2.75, -11.6], [2.45, -13.8], [2.2, -15.4]], meF = uni(0.45, rc([1.8, -4.4, 0], [2.1, -6.2, 0], 1.05, 0.95, [0.92, 1, 1.12]), rc([2.1, -6.2, 0], [2.5, -7.9, 0], 0.92, 0.66, [0.95, 1, 1.05]), rc([1.15, -5.1, 0.38], [1.55, -6.5, 0.32], 0.36, 0.24), rc([1.15, -5.1, -0.38], [1.55, -6.5, -0.32], 0.36, 0.24), ell(1.75, -5.55, 0.95, 0.4, 0.62, 0.34), ell(1.75, -5.55, -0.95, 0.4, 0.62, 0.34));
    const stem = K.part(B, 'stem', 'جذع الدماغ', 44, 'يربط الدماغ بالحبل الشوكي، ويتكون من جزأين، هما: النخاع المستطيل، والقنطرة.', [0, 0, -1], 0.4);
    K.add(grp(stem), U.merge([net(stF, [-0.4, -3.4, -1.9], [3.2, 1.2, 1.9], 0.2, two(0xe8b878, 0x7a4a1f), 0.4, 1.5), section(stF, [-0.4, -3.4, 0], [3.2, 1.2, 0], -0.03, 0.14, 0.2, 0xd8a060, 0xf5dcb0, 0xeccb96)]), vcm(K, 0x6a4a28));
    const pons = K.part(B, 'pons', 'القنطرة', 44, 'توصل الإشارات بين المخ والمخيخ، وتسيطر على معدل التنفس.', [-1, 0, 0], 0.4);
    K.add(grp(pons), U.merge([net(poG, [-0.7, -5.4, -3.1], [4.2, -1.8, 3.1], 0.2, two(0xee9440, 0x7a3510), 0.35, 1.5), section(poG, [-0.7, -5.4, 0], [4.2, -1.8, 0], -0.03, 0.14, 0.2, 0xd97a28, 0xf7c78a, 0xefb068)]), vcm(K, 0x6a3a18));
    pin(K, pons, 'القنطرة', X(0.2, -3.5, 1.45));
    const med = K.part(B, 'medulla', 'النخاع المستطيل', 44, 'يوصل الإشارات بين الدماغ والحبل الشوكي، ويساعد على تنظيم سرعة التنفس، وسرعة ضربات القلب، وضغط الدم. وفيه مركز رد الفعل المنعكس للبلع والتقيؤ والسعال والعطس.', [0, -1, 0], 0.4);
    K.add(grp(med), U.merge([net(meF, [0.5, -8.9, -1.6], [3.5, -3.1, 1.6], 0.17, two(0xe5613c, 0x74210f), 0.3, 1.5), section(meF, [0.5, -8.9, 0], [3.5, -3.1, 0], -0.03, 0.13, 0.16, 0xc94f2c, 0xf6b498, 0xee9a78)]), vcm(K, 0x6a2a1a));
    pin(K, med, 'النخاع المستطيل', X(1.75, -6.2, 1.0));
    const cord = K.part(B, 'cord', 'الحبل الشوكي', 44, 'عمود عصبي يمتد من الدماغ إلى أسفل الظهر، وتحميه الفقرات. تربط أعصابه أجزاء الجسم بالجهاز العصبي المركزي، وتعالج فيه ردود الفعل المنعكسة.', [0, -1, 0], 0.4), gD = grp(cord);
    const coF = (() => { const f = CD.slice(2).map((p, i, a) => i ? rc([a[i - 1][0], a[i - 1][1], 0], [p[0], p[1], 0], 0.6, 0.6, [1, 1, 1.15]) : null).slice(1); return (x, y, z) => { let d = 1e9; for (let i = 0; i < f.length; i++) d = min(d, f[i](x, y, z)); return max(d + 0.1 * exp(-pow2(z / 0.14)), y + 7.5, -15.2 - y); }; })();
    K.add(gD, U.merge([net(coF, [1.3, -15.7, -0.9], [3.7, -7.2, 0.9], 0.165, two(0xf2cf6a, 0x8a6018), 0.25, 1.45), section(coF, [1.3, -15.7, 0], [3.7, -7.2, 0], -0.03, 0.13, 0.17, 0xfbe9b8, 0xc98f74, 0xbf8168)]), vcm(K, 0x6a5420));
    pin(K, cord, 'الحبل الشوكي', X(2.95, -12.35, 0.74));

    /* ٧ منطقة تحت المهاد، و٨ الغدة النخامية */
    const hyp = K.part(B, 'hypothalamus', 'منطقة تحت المهاد', 44, 'تقع بين جذع الدماغ والمخ. ضرورية للحفاظ على الاتزان الداخلي، وتنظم درجة حرارة الجسم والعطش والشهية للطعام والتوازن المائي والنوم والخوف. وهي بحجم ظفر الإصبع.', [0, 0, 1], 0.4);
    const hyF = uni(0.35, ell(-0.7, -0.75, 0, 1.25, 0.8, 0.85), ell(0.25, -1.0, 0, 0.7, 0.55, 0.6), rc([-1.0, -1.1, 0], [-1.35, -1.9, 0], 0.42, 0.16));
    K.add(grp(hyp), net(hyF, [-2.3, -2.3, -1.1], [1.2, 0.3, 1.1], 0.14, two(0x25c7a0, 0x0c5a4a), 0.3, 1.4), vcm(K, 0x146a56, { r: 0.32 }));
    pin(K, hyp, 'تحت المهاد', X(-0.9, -0.7, 0.86));
    const pit = K.part(B, 'pituitary', 'الغدة النخامية', 43, 'تظهر في الشكل 2-9 أسفل منطقة تحت المهاد.', [-1, -0.2, 0], 0.4);
    K.add(grp(pit), net(uni(0.1, ell(-1.6, -2.3, 0, 0.5, 0.42, 0.6), ell(-1.1, -2.32, 0, 0.34, 0.36, 0.45)), [-2.3, -2.9, -0.8], [-0.6, -1.7, 0.8], 0.11, two(0x8f7bff, 0x33248a), 0.2, 1.4), vcm(K, 0x3a2f8a, { r: 0.3 }));
    pin(K, pit, 'الغدة النخامية', X(-1.7, -2.3, 0.62));

    /* ٩ الأعصاب الشوكية: جذران يلتقيان ثم عصب، على الجانبين */
    const ner = K.part(B, 'nerves', 'الأعصاب الشوكية', 45, '31 زوجا من الأعصاب تخرج من الحبل الشوكي وفروعها، وهي من الجهاز العصبي الطرفي. العصب حزمة من المحاور العصبية.', [-1, -0.3, 0], 0.4), gN = grp(ner), ng = [], NP = [], nT = two(0xf0a63a, 0x8a5212);
    const cx = y => { for (let i = 1; i < CD.length; i++) if (y >= CD[i][1]) return mix(CD[i - 1][0], CD[i][0], (y - CD[i - 1][1]) / (CD[i][1] - CD[i - 1][1])); return CD[CD.length - 1][0]; };
    for (let i = 0; i < 5; i++) { const y = -8.6 - i * 1.42, c = cx(y), L = 3.3 + 0.35 * (i % 2); [1, -1].forEach(s => { const m = [c - 0.35, y - 0.5, s * 1.35], e = [c - L, y - 1.5 - 0.1 * i, s * (1.7 + 0.2 * (i % 3))]; ng.push(U.tubeGeo(K, [[c - 0.45, y, s * 0.3], [c - 0.5, y - 0.2, s * 0.85], m], 0.12, null, 9, 7), U.tubeGeo(K, [[c + 0.42, y + 0.05, s * 0.35], [c + 0.3, y - 0.15, s * 0.9], m], 0.13, t => 1 + 0.75 * exp(-pow2((t - 0.66) / 0.16)), 12, 7), U.tubeGeo(K, [m, [c - 1.4, y - 0.85, s * 1.75], [c - 2.4, y - 1.15, s * 1.8], e], 0.185, t => 1 - 0.35 * t, 22, 8)); [[0.35, 0.55], [-0.25, -0.5]].forEach(q => ng.push(U.tubeGeo(K, [e, [e[0] - 0.45, e[1] + q[0] * 0.5, e[2]], [e[0] - 0.95, e[1] + q[0], e[2] + q[1] * 0.4]], 0.115, t => 1 - 0.6 * t, 8, 6))); if (s > 0) NP.push([[e[0], e[1], e[2]], [c - 1.4, y - 0.85, 1.75], m, [c - 0.1, y - 0.1, 0.85]]); }); }
    ng.forEach(g => { g.deleteAttribute('uv'); tint(g, nT, () => 0.85); }); K.add(gN, U.merge(ng), vcm(K, 0x6a4418));
    pin(K, ner, 'الأعصاب الشوكية', X(NP[2][1][0] - 0.6, NP[2][1][1] - 0.15, 1.95));

    /* ١٠ المعلومات العصبية: نبضات تسري على مسارات الخطوة */
    const sig = K.part(B, 'signals', 'المعلومات العصبية', 45, 'تنتقل من الدماغ وإليه عن طريق الخلايا العصبية الحسية والحركية، فتشبه الأعصاب الشارع ذا الاتجاهين.', [0, 0, 1], 0.4), gS = grp(sig), NG = 20;
    const sI = inst(K, gS, new THREE.SphereGeometry(0.2, K.seg(14), K.seg(10)), U.MM(K, 0x16c8f2, { flatBump: true, ei: 0.75 }), [...Array(NG)].map(() => ({ p: [2.7, -12, 0.8], s: 0.01 })));
    const up = [[2.3, -15, 0.85], [2.7, -11.6, 0.9], [2.75, -9.4, 0.9], [2.4, -7.6, 0.95], [1.9, -5.8, 1.45]], PATH = {
      all: [up, NP[1].concat([[2.72, -9.6, 0.9], [2.4, -7.6, 0.95], [1.9, -5.8, 1.45]]), NP[3].concat([[2.7, -11.4, 0.9], [2.75, -9.4, 0.9], [2.4, -7.6, 0.95]])],
      medulla: [[[2.75, -11, 0.9], [2.75, -9.2, 0.9], [2.4, -7.4, 0.95], [1.9, -5.7, 1.45], [1.2, -4.2, 1.75], [1, -3, 1.75]]],
      pons: [[[1.2, 0.6, 1.4], [1.1, -1.2, 1.5], [0.7, -3, 1.85], [2, -3.8, 2.7], [3.4, -4.2, 3.1], [4.6, -4.3, 3.9]], [[1.6, 0.6, 1.3], [1.5, -1.6, 1.6], [1.1, -3.7, 1.95], [2.4, -4.2, 2.8], [4.4, -5, 4.6]]],
      reflex: [NP[2].concat([[2.5, -11.7, 0.95]], NP[2].slice().reverse())], nerves: NP };
    const at = (p, u) => { const n = p.length - 1, f = cl(u, 0, 0.9999) * n, i = Math.floor(f), t = f - i; return [mix(p[i][0], p[i + 1][0], t), mix(p[i][1], p[i + 1][1], t), mix(p[i][2], p[i + 1][2], t)]; };
    const run = (set, t, one) => { const P = PATH[set]; for (let i = 0; i < NG; i++) { const p = P && P[i % P.length], u = (t * 0.3 + i * 0.618) % 1, dir = !one && i % 4 > 1, q = p ? at(p, dir ? 1 - u : u) : [2.7, -12, 0]; U.setInst(sI, i, q, null, p && i < P.length * 5 ? sst(0, 0.1, u) * (1 - sst(0.9, 1, u)) + 0.001 : 0.001); } };

    B.root.rotation.set(0.04, 0.32, 0);
    const fr = framer(B); let step = -1, tt = 0, t00 = null; const SET = ['all', '', '', 'medulla', 'medulla', 'pons', '', 'reflex', 'nerves'], HID = ['hypothalamus', 'pituitary', 'pons'];
    const VIEW = [null, [X(0, 0.8, 0), 1.55], [X(4, -3.6, 2), 0.95], [X(1.8, -4, 0), 1.0], [X(1.6, -5.4, 0.5), 0.72], [X(2, -3.4, 0.8), 0.75], [X(-0.6, -0.8, 0), 0.8], [X(1.6, -11, 0), 0.95], [X(1.2, -11.6, 0), 0.95]];
    const inside = () => !!(cM.clippingPlanes && cM.clippingPlanes.length) || cM.opacity < 0.6;
    const lbl = () => { if (step >= 0) return; const o = inside(); B.parts.forEach(p => { p.userData.labelOff = HID.indexOf(p.userData.key) >= 0 && !o; }); };
    lbl(); run('all', 1, false);
    K.idle(B, t => { const dt = t00 === null ? 0 : cl(t - t00, 0, 0.1); t00 = t; tt += dt; run(step < 0 ? 'all' : SET[step], tt, step === 7); lbl(); fr.tick(t); });
    const LOWER = ['cord', 'nerves'];
    K.views(B, {
      xray: ['cerebrum', 'cerebellum'],
      cutaway: { parts: ['cerebrum', 'cerebellum', 'stem', 'pons', 'medulla', 'cord'], normal: [0, 0, -1], point: [0, 0, 0] },
      steps: [
        { caption: 'يتكون الجهاز العصبي المركزي من الدماغ والحبل الشوكي. يوصل الرسائل، ويعالج المعلومات، ثم يحلل الاستجابات.', sourcePage: 42, parts: ['cerebrum', 'cerebellum', 'stem', 'pons', 'medulla', 'cord', 'signals'] },
        { caption: 'المخ هو الجزء الأكبر من الدماغ، ويقسم إلى نصفي كرة (الشكل 2-9، والمسرد ص 311).', sourcePage: 43, parts: ['cerebrum'], hide: LOWER.concat('signals') },
        { caption: 'يقع المخيخ في الجهة الخلفية أسفل المخ، ويسيطر على اتزان الجسم، ويحافظ على وضعه وتنسيق حركاته.', sourcePage: 44, parts: ['cerebellum'], hide: ['nerves', 'signals'] },
        { caption: 'يربط جذع الدماغ الدماغ بالحبل الشوكي، ويتكون من جزأين، هما: النخاع المستطيل، والقنطرة.', sourcePage: 44, parts: ['stem', 'pons', 'medulla', 'signals'], hide: ['nerves'] },
        { caption: 'يوصل النخاع المستطيل الإشارات بين الدماغ والحبل الشوكي، ويساعد على تنظيم سرعة التنفس وسرعة ضربات القلب وضغط الدم.', sourcePage: 44, parts: ['medulla', 'cord', 'signals'], hide: ['nerves'] },
        { caption: 'توصل القنطرة الإشارات بين المخ والمخيخ، وتسيطر على معدل التنفس.', sourcePage: 44, parts: ['pons', 'cerebellum', 'signals'], hide: ['nerves'] },
        { caption: 'تقع منطقة تحت المهاد بين جذع الدماغ والمخ. وهي ضرورية للحفاظ على الاتزان الداخلي، وتنظم درجة حرارة الجسم والعطش والشهية للطعام والنوم.', sourcePage: 44, parts: ['hypothalamus', 'pituitary', 'cerebrum'], hide: LOWER.concat('signals') },
        { caption: 'يمتد الحبل الشوكي من الدماغ إلى أسفل الظهر، وتحميه الفقرات، وتعالج فيه ردود الفعل المنعكسة.', sourcePage: 44, parts: ['cord', 'nerves', 'signals'] },
        { caption: 'العصب حزمة من المحاور العصبية. يخرج من الحبل الشوكي 31 زوجا من الأعصاب الشوكية، وتنتقل المعلومات فيها من الدماغ وإليه.', sourcePage: 45, parts: ['nerves', 'signals', 'cord'] }
      ],
      onStep: i => { step = i; tt = 0; near.visible = i < 0 || i !== 6; quiet(B, i >= 0 ? B.root.userData.views.steps[i] : null); lbl(); const v = VIEW[i]; fr.go(v ? v[0] : null, v ? v[1] : 0); if (!B.upd) run(i < 0 ? 'all' : SET[i], 1, i === 7); }
    });
  });

  /* =================================================================
   * 2-3 التشابك العصبي والدوبامين — الشكل 2-12 (ص 49)، وطرائق تأثير العقاقير (ص 48)، والإدمان (ص 51–52)
   *   أعلى: طرف محور مفتوح فيه حويصلات؛ أسفل: خلية بعد التشابك بمستقبلاتها؛ بينهما الشق التشابكي
   * ================================================================= */
  const EX3 = { order: [], axis: [0, 1, 0], gap: 0.05, fixed: ['cleft', 'dopamine'], out: { pre: [0, 1, 0], vesicles: [0, 0.6, 1], reuptake: [0, 0.2, 1], receptors: [0, -0.2, 1], ions: [0, -0.3, 1], post: [0, -1, 0], impulse: [0, 0, 1], drug: [1, 0, 0] } };
  D('b22_2_3', {
    name: 'التشابك العصبي والدوبامين والعقاقير', chapter: 2, lesson: '2-3', sourcePage: 49, explode: EX3,
    alt: 'مجسم متحرك لمنطقة تشابك عصبي مقطوعة: غشاء قبل تشابكي فيه حويصلات تفرز الدوبامين إلى الشق التشابكي، فيرتبط بمستقبلات على الغشاء بعد التشابكي ثم يعاد امتصاصه، وتبين الخطوات كيف تغير العقاقير هذه العملية.'
  }, (K, B) => {
    const ZC = 0.2, ZX = -0.16, YP = 0.36, YR = -0.32, TH = 0.075;
    /* خلية مفتوحة من الأمام: سطح خارجي وسطح داخلي مقلوب، وكلاهما مقصوص عند z=ZC */
    const wall = (f, lo, hi, cell, tone) => U.merge([0, TH].map(o => {
      const g = net((x, y, z) => f(x, y, z) + o, lo, hi, cell, tone, 0.12, 1.55), p = g.attributes.position.array, n = g.attributes.normal.array, ix = g.index.array, I = [];
      for (let i = 0; i < ix.length; i += 3) { const a = ix[i], b = ix[i + 1], c = ix[i + 2]; if (min(p[a * 3 + 2], p[b * 3 + 2], p[c * 3 + 2]) < ZC) I.push(a, o ? c : b, o ? b : c); }
      for (let i = 2; i < p.length; i += 3) if (p[i] > ZC) p[i] = ZC; if (o) for (let i = 0; i < n.length; i++) n[i] = -n[i];
      g.setIndex(I); return g;
    }));
    const paintCell = (out, dark, inn, innD, f) => { const a = lin(out), b = lin(dark), c = lin(inn), d = lin(innD); return (C, ao, x, y, z) => { if (-f(x, y, z) < 0.02) C.copy(b).lerp(a, cl(0.1 + 0.95 * Math.pow(ao, 1.2), 0, 1)); else C.copy(d).lerp(c, cl(0.1 + 0.55 * ao + 0.22 * sin(x * 13 + 2 * sin(y * 9)) * sin(y * 15 + z * 11), 0, 1)); }; };
    /* حافة القطع: طبقتان داكنتان بينهما طبقة فاتحة على امتداد محيط الغشاء عند z */
    const rim = (f, c, z, dk, lt, s) => {
      const n = LOW ? 84 : 150, Q = [], G = []; for (let i = 0; i <= n; i++) { const w = i / n * 2 * PI, dx = sin(w), dy = cos(w); let a = 0, b = 1.6; for (let k = 0; k < 20; k++) { const m = (a + b) / 2; if (f(c[0] + dx * m, c[1] + dy * m, z) < 0) a = m; else b = m; } const x = c[0] + dx * a, y = c[1] + dy * a, e = 0.01, gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), l = hypot(gx, gy) || 1; Q.push([x, y, gx / l, gy / l]); }
      (s ? [[0.012, 0.028, dk, 0.003], [0.026, 0.05, lt, 0.005], [0.048, 0.062, dk, 0.004]] : [[-0.004, 0.024, dk, 0.003], [0.02, 0.056, lt, 0.005], [0.052, TH + 0.006, dk, 0.004]]).forEach(L => { const P = [], N = [], C = [], I = [], k = lin(L[2]); Q.forEach((q, i) => { [L[0], L[1]].forEach(o => { P.push(q[0] - q[2] * o, q[1] - q[3] * o, z + L[3]); N.push(0, 0, 1); C.push(k.r, k.g, k.b); }); if (i) { const t = i * 2; I.push(t - 2, t - 1, t, t, t - 1, t + 1); } }); G.push(geom(P, N, C, I)); }); return U.merge(G);
    };

    /* ١ الغشاء قبل التشابكي */
    const pre = K.part(B, 'pre', 'غشاء قبل تشابكي', 49, 'غشاء الخلية العصبية التي تفرز الدوبامين إلى الشق التشابكي، ثم تعيد امتصاصه.', [0, 1, 0], 0.4);
    const preF = (() => { const b = uni(0.45, ell(0, 1.0, -0.05, 1.18, 0.78, 0.8), rc([0, 1.2, -0.05], [0.06, 2.25, -0.05], 0.34, 0.26)); return (x, y, z) => smax(smax(b(x, y, z), YP - 0.04 - y, 0.22), y - 2.08, 0.04); })();
    K.add(pre, U.merge([wall(preF, [-1.35, 0.2, -1], [1.35, 2.2, 0.36], 0.048, paintCell(0xdf8420, 0x7d3a0e, 0xe9a654, 0x8f4a1c, preF)), rim(preF, [0, 1.05], ZC, 0xb4560f, 0xffdca0), rim(preF, [0, 1.05], ZX, 0xb4560f, 0xffdca0, true)]), vcm(K, 0x6a3f16, { double: true }));
    pin(K, pre, 'غشاء قبل تشابكي', [-1.05, 0.78, 0.22]);

    /* ٢ الغشاء بعد التشابكي */
    const post = K.part(B, 'post', 'غشاء بعد تشابكي', 49, 'غشاء الخلية العصبية الأخرى التي تستقبل الدوبامين بمستقبلاتها.', [0, -1, 0], 0.4);
    const posF = (() => { const b = uni(0.4, ell(0, -1.02, -0.05, 1.3, 0.72, 0.82), rc([0, -1.2, -0.05], [-0.05, -2.1, -0.05], 0.42, 0.34)); return (x, y, z) => smax(smax(b(x, y, z), y - (YR + 0.03 + 0.035 * x * x), 0.2), -1.95 - y, 0.04); })();
    K.add(post, U.merge([wall(posF, [-1.45, -2.05, -1], [1.45, -0.05, 0.36], 0.048, paintCell(0xb04f7c, 0x571a3a, 0xc9789c, 0x6e2f50, posF)), rim(posF, [0, -1.0], ZC, 0x7d2450, 0xffc4da), rim(posF, [0, -1.0], ZX, 0x7d2450, 0xffc4da, true)]), vcm(K, 0x5a2a42, { double: true }));
    pin(K, post, 'غشاء بعد تشابكي', [1.08, -0.72, 0.2]);

    /* ٣ الشق التشابكي */
    const cle = K.part(B, 'cleft', 'شق تشابكي', 49, 'الفراغ الذي ينتقل فيه الدوبامين المتحرر ليتحد مع مستقبلات على غشاء خلية عصبية أخرى.', [0, 0, 1], 0.4);
    const cM = K.add(cle, U.moved(new THREE.SphereGeometry(1, K.seg(48), K.seg(24)), [0, 0.02, -0.05], null, [1.12, 0.26, 0.6]), U.MM(K, 0x6fc4f0, { op: 0.13, flatBump: true, ei: 0.05 })); cM.userData.noOcclude = true; cM.castShadow = false;
    pin(K, cle, 'شق تشابكي', [-1.02, 0.03, 0.12]);

    /* جزيء بحلقة سداسية وطرف: شكل الدوبامين، والعقار يشبهه */
    const mol = (ring, oh, tail, end, k) => { const s = LOW ? [6, 4] : [7, 5], b = (x, y, r, c) => U.paint(new THREE.SphereGeometry(r, s[0], s[1]).translate(x, y, 0), c), t = new THREE.TorusGeometry(0.036, 0.0145, 5, 6); U.paint(t, ring); const g = [t, b(-0.066, 0.022, 0.018, oh), b(-0.05, -0.05, 0.018, oh), b(0.058, 0.012, 0.0155, tail), b(0.088, -0.006, 0.0155, tail), b(0.121, 0.012, 0.021, end)]; if (k) g.push(b(0.0, 0.066, 0.024, end)); const m = U.merge(g); m.translate(-0.02, 0, 0); return m.scale(1.12, 1.12, 1.12); };

    /* ٤ الدوبامين */
    const dop = K.part(B, 'dopamine', 'الدوبامين', 49, 'من النواقل العصبية في الدماغ، له علاقة بتنظيم حركة الجسم ووظائف أخرى، وله دور فعال في شعور الإنسان بالسعادة والراحة.', [0, 0, 1], 0.4);
    const ND = LOW ? 36 : 54, dI = inst(K, dop, mol(0x1fd49a, 0x0fa57a, 0x4fe3b5, 0x9ffbe0), vcm(K, 0x1a7a5a, { r: 0.28 }), [...Array(ND)].map(() => ({ p: [0, 0, 0.1], s: 0.01 })));
    const pD = pin(K, dop, 'الدوبامين', [0, 0, 0.05]);

    /* ٥ الحويصلات */
    const ves = K.part(B, 'vesicles', 'حويصلة', 49, 'كيس صغير في طرف الخلية يحمل الدوبامين، ويتحرر منه إلى الشق التشابكي.', [0, 0.6, 1], 0.4), VR = 0.16;
    const VS = [[-0.72, 0.98, 0.02], [-0.42, 1.24, 0.0], [0.02, 1.42, -0.02], [0.44, 1.2, 0.02], [0.74, 0.92, 0.0], [-0.24, 0.94, 0.08], [0.24, 0.93, 0.06]], SITE = [-0.42, 0, 0.42];
    const vM = U.MM(K, 0xffc163, { op: 0.5, flatBump: true, r: 0.2, ei: 0.05 }), vI = inst(K, ves, new THREE.SphereGeometry(VR, K.seg(26), K.seg(18)), vM, VS.concat(SITE.map(x => [x, 0.6, 0.1])).map(p => ({ p })));
    const vd = []; VS.forEach((v, i) => { const R = K.rng(i + 3); for (let j = 0; j < (LOW ? 4 : 7); j++) { const c = 1 - 2 * (j + 0.5) / (LOW ? 4 : 7), a = j * 2.4 + i, q = sqrt(1 - c * c) * 0.09; vd.push({ p: [v[0] + q * cos(a), v[1] + c * 0.09, v[2] + q * sin(a)], r: [R() * 3, R() * 3, R() * 3], s: 0.78 }); } });
    inst(K, ves, mol(0x1fd49a, 0x0fa57a, 0x4fe3b5, 0x9ffbe0), vcm(K, 0x1a7a5a, { r: 0.28 }), vd);
    pin(K, ves, 'حويصلة', [VS[1][0], VS[1][1] + 0.05, VR]);

    /* ٦ المستقبلات: نصفان بينهما موضع ارتباط، ينفرجان عند الارتباط */
    const rec = K.part(B, 'receptors', 'مستقبلات', 49, 'توجد على غشاء خلية عصبية أخرى. يرتبط الدوبامين معها فتفتح وتنطلق الأيونات، وقد تغلقها بعض العقاقير.', [0, -0.2, 1], 0.4);
    const RC = [[-0.84, 0.07], [-0.42, 0.1], [0, 0.11], [0.42, 0.1], [0.84, 0.07], [-0.62, -0.32], [-0.2, -0.34], [0.22, -0.34], [0.63, -0.32]].map(p => [p[0], YR + 0.015 + 0.035 * p[0] * p[0], p[1]]);
    const petal = net(uni(0.05, rc([0.05, -0.15, 0], [0.047, 0.02, 0], 0.045, 0.043, [1, 1, 1.45]), rc([0.052, 0.02, 0], [0.108, 0.135, 0], 0.045, 0.036, [1, 1, 1.45]), ell(0.115, 0.15, 0, 0.04, 0.035, 0.055)), [-0.03, -0.24, -0.11], [0.2, 0.22, 0.11], 0.0195, two(0x3f86f0, 0x12305f), 0.05, 1.5);
    const rI = inst(K, rec, petal, vcm(K, 0x1c3f7a, { r: 0.32 }), [...Array(RC.length * 2)].map(() => ({ p: [0, YR, 0] })));
    const setR = (j, o) => { const c = RC[j], a = -0.05 + 0.27 * o, d = -0.004 + 0.012 * o; U.setInst(rI, j * 2, [c[0] + d, c[1], c[2]], [0, 0, -a], 1); U.setInst(rI, j * 2 + 1, [c[0] - d, c[1], c[2]], [0, PI, a], 1); };
    pin(K, rec, 'مستقبلات', [RC[4][0] + 0.1, RC[4][1] + 0.1, RC[4][2] + 0.07]);

    /* ٧ إعادة الامتصاص: ممرات في الغشاء قبل التشابكي */
    const reu = K.part(B, 'reuptake', 'إعادة امتصاص', 49, 'يتم التخلص من الدوبامين في الشق التشابكي عندما يعاد امتصاصه من الخلية التي أفرزته.', [0, 0.2, 1], 0.4), TR = [[-0.8, YP + 0.03, 0.08], [0.8, YP + 0.03, 0.08]];
    const tube = net(cut(0.03, uni(0.05, ell(-0.075, 0, 0, 0.06, 0.155, 0.075), ell(0.075, 0, 0, 0.06, 0.155, 0.075), ell(0, 0, -0.065, 0.085, 0.15, 0.05)), rc([0, -0.25, 0.05], [0, 0.25, 0.05], 0.052, 0.052)), [-0.17, -0.2, -0.14], [0.17, 0.2, 0.11], 0.0165, two(0x9a62ff, 0x34157a), 0.05, 1.4);
    K.add(reu, U.merge(TR.map(p => U.moved(tube.clone(), p))), vcm(K, 0x40248a, { r: 0.32 })); tube.dispose();
    pin(K, reu, 'إعادة امتصاص', [TR[1][0] + 0.06, TR[1][1], TR[1][2] + 0.08]);

    /* ٨ الأيونات، و٩ السيال العصبي، و١٠ العقار */
    const ion = K.part(B, 'ions', 'الأيونات', 49, 'تنطلق عبر المستقبلات عندما تفتح بارتباط الدوبامين.', [0, -0.3, 1], 0.4), NI = RC.length * 3;
    const iI = inst(K, ion, new THREE.SphereGeometry(0.03, K.seg(13), K.seg(9)), U.MM(K, 0xffc928, { flatBump: true, r: 0.24, ei: 0.15 }), [...Array(NI)].map(() => ({ p: [0, -0.6, 0], s: 0.01 })));
    const imp = K.part(B, 'impulse', 'سيال عصبي', 49, 'يصل إلى طرف الخلية قبل التشابك فيتحرر الدوبامين، وينشأ في الخلية التالية بعد ارتباط الدوبامين بالمستقبلات.', [0, 0, 1], 0.4);
    const pI = inst(K, imp, new THREE.SphereGeometry(0.07, K.seg(18), K.seg(12)), U.MM(K, 0x16c8f2, { flatBump: true, ei: 0.75 }), [...Array(8)].map(() => ({ p: [0, 1.8, 0.1], s: 0.01 })));
    const drg = K.part(B, 'drug', 'العقار', 48, 'العقاقير مواد طبيعية أو مصنعة تغير وظيفة الجسم. قد تتشابه مع النواقل العصبية في الشكل فتحل محلها.', [1, 0, 0], 0.4), NR = 14;
    const gI = inst(K, drg, mol(0xff3f74, 0xb3123f, 0xff7a9c, 0xffb3c6, true), vcm(K, 0x8a1838, { r: 0.28 }), [...Array(NR)].map(() => ({ p: [1.2, 0, 0.1], s: 1 })));
    const pG = pin(K, drg, 'العقار', [0, 0, 0.05]);

    /* ================= الحركة: كل جزيء يتبع مرحلته في الدورة، والمواضع تلحق أهدافها بنعومة ================= */
    const R = K.rng(17), P = [], cur = [], T = 7, Q = [];
    for (let i = 0; i < ND; i++) { const s = i % 3, k = Math.floor(i / 3), j = k < 3 ? [[0, 1, 5], [2, 6, 7], [3, 4, 8]][s][k] : -1, near = [[0, 1, 5], [2, 6, 7], [3, 4, 8]][s][k % 3]; P.push({ s, k, j, near, jt: 0.05 * R(), h: [RC[near][0] + 0.3 * (R() - 0.5), -0.06 + 0.24 * R(), RC[near][2] + 0.22 * (R() - 0.3)], tr: s === 0 ? 0 : s === 2 ? 1 : k % 2, a: R() * 6.3, v: [0.085 * (R() - 0.5) * 2, 0.085 * (R() - 0.5) * 2, 0.06 * R()], r: [R() * 1.2 - 0.6, R() * 1.2 - 0.6, R() * 6.3] }); cur.push([0, 0.6, 0.1, 0]); }
    for (let i = 0; i < NR; i++) Q.push([1.33 + 0.1 * sin(i * 2), 0.03 + 0.1 * cos(i * 3), 0.1, 0]);
    const open = RC.map(() => 0); let mode = 'rest', T0 = 0;
    const seat = j => [RC[j][0], RC[j][1] + 0.135, RC[j][2] + 0.02], lp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
    const vesAt = (s, u) => { const w = sst(0, 0.12, u); return [mix(SITE[s] * 0.7, SITE[s], w), mix(0.86, YP + 0.12, w), 0.1]; };
    const SHOW = { rest: 8, more: 99, block: 7, stay: 99, mimic: 3, drop: 1 };
    function tick(t, dt, snap) {
      const e = snap ? 1 : 1 - exp(-dt * 7), bound = RC.map(() => 0), wob = i => [0.018 * sin(t * 1.7 + i * 2.1), 0.018 * cos(t * 1.4 + i * 1.3), 0.012 * sin(t * 1.1 + i)], rate = mode === 'more' ? 1.5 : 1;
      for (let i = 0; i < ND; i++) {
        const q = P[i], c = cur[i], u = ((t - T0) * rate / T + q.s / 3 + 0.16 + (mode === 'more' ? (q.k % 2) * 0.12 : 0)) % 1, w = wob(i); let p, s = 1, bind = false;
        const v = vesAt(q.s, u), inV = [v[0] + q.v[0], v[1] + q.v[1], v[2] + q.v[2]], hov = [q.h[0] + w[0] * 2, q.h[1] + w[1] * 2, q.h[2] + w[2]], can = q.j >= 0 && mode !== 'block' && !(mode === 'mimic' && q.j % 2 === 0), tg = can ? seat(q.j) : hov, tr = TR[q.tr];
        if (mode === 'stay') { p = u < 0.5 && can ? tg : hov; bind = u < 0.5 && can; }
        else if (u < 0.15) { p = inV; s = sst(0, 0.05, u) * 0.8; }
        else if (u < 0.24) p = lp(inV, [v[0] + q.v[0] * 2.4, 0.16 + q.v[1], 0.12], sst(0.15, 0.24, u));
        else if (u < 0.38) p = lp([v[0] + q.v[0] * 2.4, 0.16 + q.v[1], 0.12], tg, sst(0.24, 0.38, u));
        else if (u < 0.62) { p = tg; bind = can; }
        else if (u < 0.78) p = lp(tg, [tr[0], tr[1] - 0.24, tr[2] + 0.05], sst(0.62 + q.jt, 0.78, u));
        else if (u < 0.9) p = lp([tr[0], tr[1] - 0.24, tr[2] + 0.05], [tr[0], tr[1] + 0.27, tr[2] + 0.05], sst(0.78 + q.jt, 0.9, u));
        else { p = lp([tr[0], tr[1] + 0.27, tr[2] + 0.05], [tr[0] * 0.8, 0.86, 0.1], sst(0.9, 1, u)); s = 1 - sst(0.93, 0.99, u); }
        if (q.k >= SHOW[mode] || (mode === 'drop' && q.s === 1)) { s = 0; bind = false; }
        if (c[3] < 0.06) { c[0] = p[0]; c[1] = p[1]; c[2] = p[2]; }
        const f = snap ? 1 : 1 - exp(-dt * 11); c[0] += (p[0] - c[0]) * f; c[1] += (p[1] - c[1]) * f; c[2] += (p[2] - c[2]) * f; c[3] += (s - c[3]) * e;
        if (bind && c[3] > 0.5 && hypot(c[0] - p[0], c[1] - p[1]) < 0.05) bound[q.j] = 1;
        const b = bind ? 0 : 1; U.setInst(dI, i, c, [q.r[0] * b, q.r[1] * b, b * (q.r[2] + 0.4 * sin(t * 0.7 + i))], max(c[3], 0.001) * 1.06);
      }
      for (let i = 0; i < NR; i++) {
        let p, s = 1, b = false; const w = wob(i + 60), ap = snap ? 9 : t - T0;
        if (mode === 'block' || mode === 'mimic') { const j = mode === 'block' ? i : i * 2; if (i < (mode === 'block' ? 9 : 5)) { b = ap > 0.5 + 0.12 * i; p = b ? seat(j) : [1.0, 0.1, 0.2]; if (b && mode === 'mimic') bound[j] = 1; } else { p = [RC[i % 9][0] + 0.16 + w[0], 0.08 + w[1], RC[i % 9][2] + 0.1]; s = i < 11 ? 1 : 0; } }
        else if (mode === 'stay') { b = i < 2 && ap > 0.4; p = i < 2 ? [TR[i][0], TR[i][1] - (b ? 0.13 : 0.4), TR[i][2] + 0.06] : [(i % 2 ? 1 : -1) * (1.02 + 0.1 * (i % 3)) + w[0], 0.08 + 0.07 * (i % 3) + w[1], 0.1]; s = i < 6 ? 1.05 : 0; }
        else if (mode === 'more') { p = [(i % 2 ? 1 : -1) * (1.24 - 0.09 * Math.floor(i / 2)) + w[0], 1.0 + 0.15 * Math.floor(i / 2) + w[1], 0.2]; s = i < 8 ? 1 : 0; }
        else { p = [1.33 + 0.12 * sin(i * 2.4) + w[0], 0.02 + 0.11 * (i - 1) + w[1], 0.12]; s = i < 3 && mode !== 'drop' ? 1 : 0; }
        const c = Q[i], f = snap ? 1 : 1 - exp(-dt * 4); if (c[3] < 0.05 && s) { c[0] = p[0] + 0.25; c[1] = p[1] + 0.1; c[2] = p[2] + 0.1; } for (let k = 0; k < 3; k++) c[k] += (p[k] - c[k]) * f; c[3] += (s - c[3]) * e;
        U.setInst(gI, i, c, b ? [0, 0, 0] : [0.4 * sin(t * 0.6 + i), 0.4 * cos(t * 0.5 + i), i + 0.3 * sin(t * 0.6)], max(c[3], 0.001) * 1.08);
      }
      const a = cur[1], g = Q[mode === 'stay' ? 1 : 2], h = snap ? 1 : 1 - exp(-dt * 5); if (a[3] > 0.4 && a[1] < 0.3) for (const k of 'xyz') pD.position[k] += (a['xyz'.indexOf(k)] - pD.position[k]) * h; for (const k of 'xyz') pG.position[k] += (g['xyz'.indexOf(k)] - pG.position[k]) * h;
      let sum = 0; for (let j = 0; j < RC.length; j++) { open[j] += (bound[j] - open[j]) * e; sum += open[j]; setR(j, open[j]); for (let k = 0; k < 3; k++) { const u = (t * 0.55 + k / 3 + j * 0.23) % 1, c = RC[j]; U.setInst(iI, j * 3 + k, [c[0] + 0.05 * sin(j * 5 + k * 2) * sst(0.4, 1, u), c[1] + mix(0.24, -0.62, u), c[2] + 0.045], null, max(0.001, open[j] * sst(0, 0.12, u) * (1 - sst(0.85, 1, u)))); } }
      for (let i = 0; i < VS.length; i++) U.setInst(vI, i, [VS[i][0] + 0.012 * sin(t * 0.8 + i), VS[i][1] + 0.012 * cos(t * 0.7 + i * 2), VS[i][2]], null, 1);
      for (let s = 0; s < 3; s++) { const u = ((t - T0) * rate / T + s / 3 + 0.16) % 1, v = vesAt(s, u), f = sst(0.14, 0.24, u), on = mode !== 'stay' && !(mode === 'drop' && s === 1) ? sst(0, 0.04, u) * (1 - sst(0.2, 0.27, u)) : 0; U.setInst(vI, VS.length + s, [v[0], v[1] - 0.05 * f, v[2]], null, [max(0.001, on * (1 + 0.25 * f)), max(0.001, on * (1 - 0.6 * f)), max(0.001, on * (1 + 0.1 * f))]); }
      for (let i = 0; i < 4; i++) { const s = i % 3, u = ((t - T0) * rate / T + s / 3 + 0.24) % 1, v = cl(u / 0.16, 0, 1), k = i === 3 || mode === 'stay' ? 0 : sst(0, 0.15, v) * (1 - sst(0.8, 1, v)); U.setInst(pI, i, [0.04 * (1 - v), mix(2.0, 1.55, v), 0.1], null, [max(0.001, k * 1.5), max(0.001, k * 0.8), max(0.001, k)]); }
      for (let i = 0; i < 4; i++) { const u = (t * 0.5 + i / 4) % 1, k = cl(sum / 3, 0, 1) * sst(0, 0.15, u) * (1 - sst(0.85, 1, u)); U.setInst(pI, 4 + i, [-0.03 * u, mix(-1.15, -1.9, u), 0.08], null, [max(0.001, k * 1.5), max(0.001, k * 0.7), max(0.001, k)]); }
    }
    tick(1.2, 0, true); tick(1.2, 0, true);
    B.root.rotation.set(0.06, -0.14, 0);
    const MODE = ['rest', 'rest', 'rest', 'more', 'block', 'stay', 'mimic', 'more', 'drop'], fr = framer(B), CL = [0, 0.05, 0.05], VIEW = [null, [CL, 1.15], [[0.35, 0.25, 0.05], 0.95], [[0, 0.5, 0.05], 1.4], [CL, 1.15], [[0, 0.1, 0.05], 1.15], [CL, 1.15], [CL, 1.2], [CL, 1.2]];
    const OFF = ['ions', 'impulse']; hush(B, OFF, null); let t00 = null, tt = 1.2;
    K.idle(B, t => { const dt = t00 === null ? 0 : cl(t - t00, 0, 0.1); t00 = t; tt += dt; tick(tt, dt, false); fr.tick(t); });
    const ALL = ['pre', 'post', 'dopamine', 'vesicles', 'receptors', 'cleft'];
    K.views(B, {
      xray: ['pre', 'post'],
      cutaway: { parts: ['pre', 'post', 'cleft'], normal: [0, 0, -1], point: [0, 0, ZX + 0.012] },
      steps: [
        { caption: 'يتحرر الدوبامين في منطقة التشابك العصبي، وينتقل في الشق التشابكي ليتحد مع مستقبلات على غشاء خلية عصبية أخرى.', sourcePage: 49, parts: ALL.concat('impulse'), hide: ['drug'] },
        { caption: 'يرتبط الدوبامين مع المستقبلات، فتفتح المستقبلات وتنطلق الأيونات (الشكل 2-12).', sourcePage: 49, parts: ['dopamine', 'receptors', 'ions', 'post', 'impulse'], hide: ['drug'] },
        { caption: 'عادة ما يتم التخلص من الدوبامين في الشق التشابكي عندما يعاد امتصاصه من الخلية التي أفرزته.', sourcePage: 49, parts: ['dopamine', 'reuptake', 'pre'], hide: ['drug'] },
        { caption: 'من طرائق تأثير العقاقير: تسبب زيادة إفراز النواقل العصبية إلى منطقة التشابك العصبي، كما يفعل النيكوتين بالدوبامين.', sourcePage: 49, parts: ['drug', 'dopamine', 'vesicles', 'pre'] },
        { caption: 'تثبط بعض العقاقير المستقبلات على الزوائد الشجيرية، فتمنع النواقل العصبية من الارتباط بها.', sourcePage: 48, parts: ['drug', 'receptors', 'dopamine', 'post'] },
        { caption: 'تمنع بعض العقاقير النواقل العصبية من مغادرة منطقة التشابك العصبي؛ فمنع إعادة الامتصاص يزيد الدوبامين.', sourcePage: 48, parts: ['drug', 'reuptake', 'dopamine', 'receptors'] },
        { caption: 'قد تتشابه العقاقير والنواقل العصبية في الشكل، فتحل العقاقير محل النواقل العصبية.', sourcePage: 48, parts: ['drug', 'receptors', 'dopamine', 'post'] },
        { caption: 'الإدمان: يحصل المدمن على الارتياح عند زيادة مستوى الدوبامين، ونتيجة لذلك يتناول كمية أكبر من العقاقير.', sourcePage: 52, parts: ['dopamine', 'receptors', 'drug', 'post', 'pre'] },
        { caption: 'عندما يحاول المدمن التوقف عن تناول العقاقير ينخفض مستوى الدوبامين في الدماغ، مما يجعل الكف عن تناولها أمرا صعبا.', sourcePage: 52, parts: ['dopamine', 'receptors', 'post', 'pre'], hide: ['drug'] }
      ],
      onStep: i => { mode = i < 0 ? 'rest' : MODE[i]; T0 = tt; hush(B, OFF, i >= 0 ? B.root.userData.views.steps[i] : null); const v = VIEW[i]; fr.go(v ? v[0] : null, v ? v[1] : 0); if (!B.upd) { T0 = 0; const s = [1.2, 1.6, 4.2, 1.2, 2, 2, 2, 1.2, 2][max(i, 0)]; tick(s, 0, true); tick(s, 0, true); } }
    });
  });
})();
