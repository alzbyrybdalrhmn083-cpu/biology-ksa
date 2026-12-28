/* =====================================================================
 * biology-ksa — js/models/bio22/ch7.js
 * مجسمات الفصل 7 من «الأحياء 2-2» (التكاثر الخلوي)
 *   b22_7_1  ثلاث خلايا مكعبة 1 و2 و4 μm: مساحة السطح إلى الحجم والانتشار والتواصل الخلوي (الشكل 7-1 ص 172، ونص ص 173–174)
 *   b22_7_2  الانقسام المتساوي متحركا من الطور البيني إلى النهائي، ثم التخصر في الخلية الحيوانية والصفيحة الخلوية في النباتية (الأشكال 7-4 إلى 7-9 ص 177–182)
 *   b22_7_3  حلقة دورة الخلية G1 وS وG2 وM وC ونقاط الفحص والبروتين الحلقي مع CDK (الشكل 7-10 ص 183)، ثم السرطان (ص 184) وموت الخلية المبرمج (ص 186)
 * كل اسم وتعليق من نص الكتاب مع صفحته. يحمل كسولا عبر registry.js.
 * الخلية هنا جدار خلفي ملون يرى من الداخل، وأمامه غشاء زجاجي تظهر حوافه، فيبقى الداخل واضحا على صفحة الكتاب الفاتحة.
 * ===================================================================== */
(function () {
  'use strict';
  const D = window.BioModels21.define, U = window.BioModels22, THREE = window.THREE, S3 = window.BioStage3D;
  const LOW = U.LOW, { abs, min, max, sqrt, hypot, sin, cos, PI } = Math;
  const { cl, sst, ell, rc, smin, smax, uni, net, geom, lin, tint, framer, mix, merge, moved } = U;
  const V = (x, y, z) => new THREE.Vector3(x, y, z || 0);

  /* ================= أدوات الفصل ================= */
  /* هندسة مؤجلة: تبنى عند أول ظهور لمشهدها فقط، فيبقى فتح الدرس سريعا */
  function defer(f) { const g = new THREE.BufferGeometry(); let r = null; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(9), 3)); g.userData.mk = () => r || (r = f()); return g; }
  /* مشاهد تتبادل الموضع نفسه: المخفي منها يصغر إلى نقطة فلا يدخل في صندوق المجسم */
  function scenes(B, first) {
    const list = []; let now = '';
    return {
      add(p, s) { const g = new THREE.Group(); p.add(g); list.push({ g, s }); return g; },
      set(name) {
        if (name === now) return; now = name;
        list.forEach(q => {
          const on = q.s.indexOf(name) >= 0; q.g.scale.setScalar(on ? 1 : 1e-3);
          q.g.traverse(o => { if (o.isMesh && !o.userData.calloutLine && !o.userData.pin && !o.userData.cap) o.visible = on; if (on && o.isMesh && o.geometry.userData.mk) { const p = o.geometry; o.geometry = p.userData.mk(); p.dispose(); } });
          const p = q.g.parent; p.userData.sceneOff = !on && !list.some(r => r !== q && r.g.parent === p && r.s.indexOf(name) >= 0);
        });
        B.root.updateMatrixWorld(true);
      },
      get now() { return now; }, of: key => { const q = list.find(r => r.g.parent.userData.key === key); return !q || q.s.indexOf(first) >= 0 ? first : q.s[0]; },
      mute() { B.parts.forEach(p => { p.userData.labelOff = !!p.userData.sceneOff || !!p.userData.mute; }); list.forEach(q => { (q.g.userData.tags || []).forEach(c => { c.userData.labelOff = q.s.indexOf(now) < 0 || q.g.parent.userData.labelOff || (c.userData.only && c.userData.only() === false); }); }); }
    };
  }
  /* اختيار جزء من القائمة يظهر مشهده (مستمع واحد للملف كله) */
  if (window.BioKSA && window.BioKSA.on) window.BioKSA.on('model:state', s => { const m = S3.state && S3.state.model, f = m && m.root.userData.onActive7; if (f) f(s.activePart || 'all'); });
  /* تسمية بنقطة تثبيت محددة: مثلث خفي عند النقطة. host مجموعة متحركة اختيارية تتبعها التسمية */
  function tag(K, g, text, at, only, host) {
    const c = new THREE.Group(), q = new THREE.OctahedronGeometry(0.004, 0); q.translate(at[0], at[1], at[2]); (host || g).add(c);
    let src = null; g.parent.traverse(o => { if (!src && o.isMesh && !o.userData.calloutLine) src = o; });
    const d = new THREE.Mesh(q, src.material); d.visible = false; d.userData.pin = true; c.add(d); K.lab(c, text, at, [at[0] < 0 ? -2 : 2, at[1], 0.5]);
    c.userData.key = g.parent.userData.key; c.userData.mats = []; c.userData.only = only; (g.userData.tags = g.userData.tags || []).push(c); return c;
  }
  const curve = (p, closed) => new THREE.CatmullRomCurve3(p.map(q => V(q[0], q[1], q[2])), !!closed, 'centripetal');
  const two = (hi, lo, p) => { const a = lin(hi), b = lin(lo); return (C, ao) => C.copy(b).lerp(a, cl(0.05 + 0.98 * Math.pow(cl(ao, 0, 1), p || 1.3), 0, 1)); };
  const vcm = (K, glow, o) => U.vc(K, Object.assign({ r: 0.42, m: 0.03, glow: new THREE.Color(glow).multiplyScalar(0.5).getHex() }, o || {}));
  const noise = (x, y, z) => sin(x * 7.3 + 1.9 * sin(y * 4.7)) * sin(y * 6.1 + 1.7 * sin(z * 5.3)) * 0.6 + sin(x * 15.1 + y * 9.7 + 2 * sin(z * 11)) * 0.4;
  function rand(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const fib = n => Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + 0.5) / n, r = sqrt(1 - y * y), a = i * 2.39996; return [cos(a) * r, y, sin(a) * r]; });
  /* تكرارات بمواضع تحدث في كل إطار، ولون لكل نسخة عند الحاجة */
  function many(K, g, geo, m, n, cols) {
    const im = K.inst(g, geo, m, Array.from({ length: n }, () => ({ p: [0, 0, 0], s: 1e-3 }))); im.frustumCulled = false; im.userData.noOcclude = true;
    if (cols) { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) lin(cols(i)).toArray(a, i * 3); im.instanceColor = new THREE.InstancedBufferAttribute(a, 3); }
    return im;
  }
  const loose = (g, x, y, z) => { g.boundingSphere = new THREE.Sphere(V(0, 0, 0), 3); g.boundingBox = new THREE.Box3(V(-x, -y, -z), V(x, y, z)); return g; };
  /* غشاء زجاجي: تظهر حوافه ويشف وسطه */
  function glass(K, c, lo, hi, pw, o) {
    const m = U.MM(K, c, Object.assign({ op: 0.9, r: 0.24, flatBump: true, ei: 0.05 }, o || {})); m.depthWrite = false;
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float fz = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))); diffuseColor.a *= clamp(' + lo.toFixed(3) + ' + ' + hi.toFixed(3) + ' * pow(fz, ' + pw.toFixed(2) + '), 0.0, 1.0);'); };
    m.customProgramCacheKey = () => 'ch7g' + lo + hi + pw; return m;
  }
  /* الجدار الخلفي للخلية: يرى من الداخل فقط */
  const wallMat = (K, glow, o) => vcm(K, glow, Object.assign({ side: THREE.BackSide, r: 0.55 }, o || {}));
  /* وجه يظهر في وضع المقطع وحده: يتبع مستويات القص على خامة m */
  function onCut(m, meshes) {
    let v = null; meshes.forEach(o => { o.userData.cap = true; o.userData.noOcclude = true; o.visible = false; });
    Object.defineProperty(m, 'clippingPlanes', { configurable: true, enumerable: true, get: () => v, set: x => { v = x; meshes.forEach(o => { o.visible = !!x; }); } });
  }
  /* مكعب مدور الحواف منتفخ الأوجه قليلا، بعموديات محسوبة من الدالة نفسها */
  function rcube(h, r, n, bulge, wob, tone) {
    const H = Array.isArray(h) ? h : [h, h, h], g = new THREE.BoxGeometry(2, 2, 2, n, n, n), a = g.attributes.position, N = g.attributes.normal, e = 1e-3, q = [0, 0, 0];
    const f = (x, y, z) => {
      const p = [x * H[0], y * H[1], z * H[2]], c = p.map((v, i) => cl(v, -H[i] + r, H[i] - r)), d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]], l = hypot(d[0], d[1], d[2]) || 1e-9, b = (bulge || 0) * (1 - x * x) * (1 - y * y) + (bulge || 0) * (1 - z * z) * (1 - y * y) + (bulge || 0) * (1 - x * x) * (1 - z * z), k = r + b + (wob ? wob * noise(x, y, z) : 0);
      return V(c[0] + d[0] / l * k, c[1] + d[1] / l * k, c[2] + d[2] / l * k);
    };
    for (let i = 0; i < a.count; i++) {
      /* نقاط أكثر كثافة قرب الحواف المدورة */
      const nx = [N.getX(i), N.getY(i), N.getZ(i)], w = [a.getX(i), a.getY(i), a.getZ(i)].map((v, j) => abs(nx[j]) > 0.5 ? v : sin(v * PI / 2) * 0.55 + v * 0.45), k = nx.findIndex(v => abs(v) > 0.5), u = (k + 1) % 3, v = (k + 2) % 3;
      const P = f(w[0], w[1], w[2]); q[0] = w[0]; q[1] = w[1]; q[2] = w[2]; q[u] += e; const A = f(q[0], q[1], q[2]); q[u] -= e; q[v] += e; const C = f(q[0], q[1], q[2]);
      const m = A.sub(P).cross(C.sub(P)).multiplyScalar(nx[k]).normalize(); a.setXYZ(i, P.x, P.y, P.z); N.setXYZ(i, m.x, m.y, m.z);
    }
    return tone ? tint(g, tone) : g;
  }
  /* حلقة مربعة مدورة عند مستوى المقطع بين السطح الخارجي والداخلي */
  function rring(h, r, t, z, c0, c1) {
    const P = [], N = [], C = [], I = [], n = 72, a = lin(c0), b = lin(c1), at = (th, H, R) => { const x = cos(th), y = sin(th); let k = 0; for (let s = 0.5; s > 1e-5; s /= 2) { const X = (k + s) * x * 2 * H, Y = (k + s) * y * 2 * H, dx = max(abs(X) - H + R, 0), dy = max(abs(Y) - H + R, 0); if (hypot(dx, dy) < R) k += s; } return [k * 2 * H * x, k * 2 * H * y]; };
    for (let i = 0; i <= n; i++) { const th = i / n * 2 * PI; [[h, r, a], [h - t * 0.36, r - t * 0.36, a], [h - t * 0.4, r - t * 0.4, b], [h - t * 0.62, r - t * 0.62, b], [h - t * 0.66, r - t * 0.66, a], [h - t, r - t, a]].forEach(q => { const p = at(th, q[0], q[1]); P.push(p[0], p[1], z); N.push(0, 0, 1); C.push(q[2].r, q[2].g, q[2].b); }); if (i) for (let j = 0; j < 5; j++) { const o = (i - 1) * 6 + j; I.push(o + 1, o, o + 6, o + 1, o + 6, o + 7); } }
    return geom(P, N, C, I);
  }

  /* ---- النواة المفتوحة من الأمام: غلاف بثقوب، وداخله الكروماتين والنوية (نصف القطر 1) ---- */
  const nucleusGeo = (() => { const cache = {}; return small => {
    let c = cache[!!small]; if (!c) {
      const S1 = small ? 1.45 : 1;
      const PO = fib(64), pore = (x, y, z) => { let m = 9; for (let i = 0; i < 64; i++) { const p = PO[i], d = (x - p[0]) * (x - p[0]) + (y - p[1]) * (y - p[1]) + (z - p[2]) * (z - p[2]); if (d < m) m = d; } return sqrt(m); };
      const win = (x, y, z) => hypot(x + 0.12, y - 0.1, z - 1.05) - 0.92 - 0.03 * sin(Math.atan2(y, x) * 5);
      const sh = (x, y, z) => { const r = hypot(x, y, z); if (abs(r - 0.96) > 0.3) return abs(r - 0.96) - 0.05; return smax(abs(r - 0.96) - 0.045 + (r > 0.96 ? 0.04 * sst(0.11, 0.03, pore(x, y, z)) : 0), -win(x, y, z), 0.03); };
      const a = lin(0x9a7bff), b = lin(0x3c1f9c), cR = lin(0xd9ccff), cI = lin(0x4a2bb0), g1 = net(sh, [-1.1, -1.1, -1.1], [1.1, 1.1, 1.1], 0.085 * S1, (C, ao, x, y, z) => { const r = hypot(x, y, z); if (r < 0.93) C.copy(cI).lerp(b, 0.5 - 0.5 * ao); else C.copy(b).lerp(a, cl(0.12 + ao, 0, 1)); if (win(x, y, z) < 0.045) C.lerp(cR, 0.75); }, 0.18, 1.35);
      /* الكروماتين: خيوط ملتفة تملأ النواة */
      const R = rand(9), T = [], th = lin(0xc79bff), tl = lin(0x6b34c8);
      for (let k = 0; k < (small ? 3 : LOW ? 4 : 5); k++) { const p = []; let q = V(R() - 0.5, R() - 0.5, R() - 0.5), d = V(R() - 0.5, R() - 0.5, R() - 0.5); for (let i = 0; i < 26; i++) { d.add(V(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(1.5)).normalize(); q = q.clone().addScaledVector(d, 0.3); if (q.length() > 0.8) { q.setLength(0.8); d.addScaledVector(q, -1); } p.push([q.x, q.y, q.z]); } T.push(tint(U.tubeGeo({ V3: V, seg: x => x }, p, 0.05, t => 1 + 0.25 * sin(t * 260), small ? (LOW ? 44 : 70) : LOW ? 80 : 130, 5), (C, ao) => C.copy(tl).lerp(th, ao), (x, y, z) => cl(0.35 + 0.65 * z + 0.35 * hypot(x, y), 0, 1))); }
      const nu = net((x, y, z) => hypot(x + 0.1, y - 0.12, z - 0.12) - 0.3 + 0.025 * sin(x * 17 + 2 * sin(y * 13)) * sin(y * 15 + z * 14), [-0.5, -0.3, -0.3], [0.32, 0.54, 0.56], 0.07 * S1, two(0x5b2fd0, 0x1d0a5c), 0.1, 1.3);
      c = cache[!!small] = merge([g1, nu, ...T]);
    }
    return c.clone();
  }; })();

  /* ================= 7-1 الخلايا المكعبة ================= */
  D('b22_7_1', {
    name: 'حدود حجم الخلية', chapter: 7, lesson: '7-1', sourcePage: 172,
    explode: { order: [], axis: [0, 1, 0], gap: 0.03, fixed: ['cell4', 'cell2', 'cell1', 'nucleus', 'cytoplasm', 'organelles', 'ribosomes', 'nutrients', 'waste', 'signals', 'area', 'volume'], out: { membrane: [0, 1, 0] } },
    alt: 'مجسم لثلاث خلايا مكعبة الشكل طول أضلاعها 1 و2 و4 ميكرومتر، لكل منها غشاء بلازمي شفاف ونواة وعضيات. تبين الخطوات أن نسبة مساحة السطح إلى الحجم تقل من 6:1 إلى 3:1 ثم 3:2 كلما كبرت الخلية، وأن المواد المغذية تصل إلى وسط الخلية الصغيرة ولا تكاد تصل إلى وسط الكبيرة.'
  }, (K, B) => {
    const sc = scenes(B, 'all'), A = ['all'], R = rand(77), T = (g, t, a, only, host) => tag(K, g, t, a, only, host), I = s => '\u2066' + s.replace(' ', '\u00a0') + '\u2069';
    /* الوحدة: 1 μm = 0.5؛ مراكز الخلايا الثلاث */
    const CE = [{ c: [-0.7, 0, 0], h: 1, n: 4, r: 0.2 }, { c: [1.16, -0.5, 0], h: 0.5, n: 2, r: 0.11 }, { c: [1.16, 0.62, 0], h: 0.25, n: 1, r: 0.06 }], KEY = ['cell4', 'cell2', 'cell1'];
    const c4 = K.part(B, 'cell4', 'خلية طول ضلعها 4 μm', 172, 'مساحة سطحها 96 μm2 وحجمها 64 μm3، فنسبة مساحة السطح إلى الحجم 3:2.', [-1, 0, 0], 0.4), c2 = K.part(B, 'cell2', 'خلية طول ضلعها 2 μm', 173, 'مساحة سطحها 24 μm2 وحجمها 8 μm3، فالنسبة 3:1.', [1, 0, 0], 0.4), c1 = K.part(B, 'cell1', 'خلية طول ضلعها 1 μm', 172, 'هذا هو حجم الخلية البكتيرية تقريبا. مساحة سطحها 6 μm2 وحجمها 1 μm3، فالنسبة 6:1.', [1, 1, 0], 0.4);
    const mem = K.part(B, 'membrane', 'الغشاء البلازمي', 172, 'مساحة السطح هي المساحة التي يغطيها الغشاء البلازمي.', [0, 1, 0], 0.4), nuc = K.part(B, 'nucleus', 'النواة', 172, 'تصدر عنها تعليمات التواصل، ونقل هذه التعليمات يحدد حجم الخلية.', [0, 0, 1], 0.4);
    const cyt = K.part(B, 'cytoplasm', 'السيتوبلازم', 174, 'مادة الخلية التي تتحرك خلالها المواد والإشارات.', [0, 0, 1], 0.4), org = K.part(B, 'organelles', 'العضيات', 174, 'ترسل إليها الإشارات لتقوم بوظائفها على أتم وجه.', [0, 0, 1], 0.4), rib = K.part(B, 'ribosomes', 'الرايبوسوم', 174, 'تصل إليه الإشارات التي تحفز بناء البروتين.', [0, 0, 1], 0.4);
    const nut = K.part(B, 'nutrients', 'المواد المغذية', 173, 'مع نمو الخلية يزداد حجمها مقارنة بمساحة سطحها، فيصعب الحصول عليها.', [0, 0, 1], 0.4), was = K.part(B, 'waste', 'الفضلات', 173, 'يصعب على الخلية الكبيرة التخلص منها.', [0, 0, 1], 0.4), sig = K.part(B, 'signals', 'الإشارات', 174, 'قد لا تصل بسرعة كافية إذا أصبحت الخلية كبيرة جدا.', [0, 0, 1], 0.4);
    const are = K.part(B, 'area', 'مساحة السطح', 172, 'نضرب الطول في العرض في عدد أوجه المكعب.', [0, 0, 1], 0.4), vol = K.part(B, 'volume', 'الحجم', 172, 'نضرب الطول في العرض في الارتفاع.', [0, 0, 1], 0.4);
    const gm = sc.add(mem, A), gn = sc.add(nuc, A), gy = sc.add(cyt, A), go = sc.add(org, A), gr = sc.add(rib, A), gu = sc.add(nut, A), gw = sc.add(was, A), gs = sc.add(sig, A), ga = sc.add(are, A), gv = sc.add(vol, A);

    /* الأغلفة: زجاج أمامي لكل خلية، وجدار خلفي */
    const wA = lin(0x2a9aa8), wB = lin(0x0b4250), wC = lin(0x59c9c8), gc = [], wc = [], wm = wallMat(K, 0x0d4a55);
    CE.forEach((q, i) => {
      const g = sc.add([c4, c2, c1][i], A), n = [LOW ? 12 : 22, LOW ? 8 : 14, LOW ? 6 : 10][i], s = new THREE.Group(); s.position.set(...q.c); g.add(s); gc.push(s);
      const me = K.add(s, rcube(q.h, q.r, n, 0.02 * q.h, 0.008 * q.h), glass(K, 0xa8f0ea, 0.05, 1.05, 2.1)); me.renderOrder = 6;
      const w = new THREE.Group(); w.position.set(...q.c); gm.add(w); wc.push(w);
      K.add(w, rcube(q.h * 0.975, q.r * 0.95, n, 0.02 * q.h, 0.008 * q.h, (C, ao, x, y, z) => { const e = [abs(x), abs(y), abs(z)].sort((a, b) => b - a)[1] / q.h; C.copy(wA).lerp(wB, 0.25 + 0.55 * sst(0.35, 0.95, e) + 0.14 * noise(x * 1.2, y * 1.2, z * 1.2)); C.lerp(wC, 0.55 * sst(0.93, 1, e)); }), wm);
    });
    const capM = vcm(K, 0x2f6f74, { double: true, r: 0.5 }), caps = CE.map((q, i) => K.add(wc[i], rring(q.h * 1.004, q.r, 0.05 + 0.02 * q.h, 0.002, 0x8fe8e0, 0x2c8f9c), capM));
    const gelM = U.MM(K, 0x3fb6bd, { op: 0.34, r: 0.35, flatBump: true, double: true }), gel = CE.map((q, i) => K.add(wc[i], (() => { const sh = new THREE.Shape(), a = q.h * 0.95, r = q.r * 0.8; sh.moveTo(-a + r, -a); sh.lineTo(a - r, -a); sh.quadraticCurveTo(a, -a, a, -a + r); sh.lineTo(a, a - r); sh.quadraticCurveTo(a, a, a - r, a); sh.lineTo(-a + r, a); sh.quadraticCurveTo(-a, a, -a, a - r); sh.lineTo(-a, -a + r); sh.quadraticCurveTo(-a, -a, -a + r, -a); return new THREE.ShapeGeometry(sh, 6); })(), gelM));
    onCut(wm, [...caps, ...gel]);

    /* النوى الثلاث */
    const NC = [[0.1, 0.06, -0.05], [0.05, 0.02, 0], [0.02, 0.01, 0]], ns = [0.42, 0.24, 0.13], ng = CE.map((q, i) => { const s = new THREE.Group(); s.position.set(q.c[0] + NC[i][0], q.c[1] + NC[i][1], q.c[2] + NC[i][2]); gn.add(s); return s; }), nm = vcm(K, 0x4a2bb0, { r: 0.38 });
    { ng.forEach((s, i) => { const m = K.add(s, nucleusGeo(i > 0), nm); m.scale.setScalar(ns[i]); m.rotation.set(-0.25, -0.35 - i * 0.1, 0.2 * i); }); }

    /* العضيات: ميتوكندريا مفتوحة، وشبكة حول النواة، وجولجي، وحويصلات */
    const mitoF = (() => { const c = uni(0.05, rc([-0.5, -0.05, 0], [0, 0.05, 0], 0.27, 0.29), rc([0, 0.05, 0], [0.5, -0.05, 0], 0.29, 0.27)); return (x, y, z) => { const d = c(x, y, z); if (d > 0.15) return d; const w = sin(x * 19 + 1.3 * sin(y * 8)), rim = sst(-0.05, -0.075, d); return smax(d, z - 0.05 + rim * (0.1 - 0.1 * w), 0.03); }; })();
    const mO = lin(0xff8a45), mD = lin(0x8f2c10), mL = lin(0xffd0a0), mito = net(mitoF, [-0.86, -0.4, -0.36], [0.86, 0.42, 0.2], 0.055, (C, ao, x, y, z) => { C.copy(mD).lerp(mO, cl(0.1 + ao, 0, 1)); if (z > -0.1 && z < 0.04) C.lerp(mL, 0.55 * sst(-0.09, 0.03, z)); }, 0.12, 1.5);
    const er = net((x, y, z) => { const r = hypot(x, y * 0.95, z), a = Math.atan2(y, -x), w = 0.02 * sin(a * 6 + z * 7); let d = 9; for (let k = 0; k < 3; k++) { const e = 0.53 + k * 0.085 + w; d = min(d, hypot(max(abs(a - 0.1 + 0.12 * sin(k * 2)) - (1.05 - k * 0.16), 0) * r, abs(r - e)) - 0.022 - 0.008 * sin(a * 17 + k * 2)); } return smax(d, abs(z + 0.02) - 0.26 - 0.03 * sin(a * 8), 0.03); }, [-0.8, -0.72, -0.36], [0.1, 0.78, 0.34], 0.034, two(0x35d3c0, 0x0c5a58, 1.1), 0.07, 1.55);
    const golgi = net((x, y, z) => { let d = 9; for (let k = 0; k < 4; k++) { const w = 0.34 - 0.035 * k, X = x, Y = y - k * 0.085 - 0.55 * x * x, e = hypot(X / w, z / (w * 0.62)); d = min(d, max(hypot(max(e - 0.86, 0) * w, Y) - 0.026 - 0.016 * sst(0.7, 1, e), e * w - w * 1.02)); } return d; }, [-0.42, -0.08, -0.26], [0.42, 0.42, 0.26], 0.03, two(0xffd257, 0x9a5c06, 1.1), 0.05, 1.5);
    const om = vcm(K, 0x5a3a20, { r: 0.36 }), mt = (p, r, s) => moved(mito.clone(), p, r, s), cen = (q, p) => [q.c[0] + p[0], q.c[1] + p[1], q.c[2] + p[2]];
    const ves = new THREE.SphereGeometry(1, LOW ? 9 : 14, LOW ? 7 : 10), vs = (p, s, c, d) => moved(tint(ves.clone(), two(c, d), (x, y, z) => 0.75 + 0.25 * y), p, null, s);
    const OG = CE.map(() => { const s = new THREE.Group(); go.add(s); return s; });
    K.add(OG[0], merge([moved(er, cen(CE[0], NC[0]), [0, 0.15, 0.1]), moved(golgi, cen(CE[0], [0.68, 0.3, 0.32]), [0.3, -0.2, -1.2], 0.82),
      mt(cen(CE[0], [-0.52, -0.62, 0.5]), [0.1, 0.1, 0.45], 0.32), mt(cen(CE[0], [0.42, -0.58, 0.5]), [0, -0.1, -0.35], 0.35), mt(cen(CE[0], [-0.42, 0.68, 0.42]), [0.2, 0.2, -0.3], 0.3), mt(cen(CE[0], [0.35, 0.72, -0.1]), [0.3, 0, 0.3], 0.3), mt(cen(CE[0], [0.7, -0.35, -0.4]), [0, 0, 1.3], 0.3), mt(cen(CE[0], [-0.72, -0.1, -0.5]), [0, 0.3, 1.2], 0.28),
      vs(cen(CE[0], [0.02, -0.74, 0.62]), 0.085, 0xd77bff, 0x5a1a8a), vs(cen(CE[0], [-0.76, 0.42, 0.45]), 0.075, 0xd77bff, 0x5a1a8a), vs(cen(CE[0], [0.74, -0.05, 0.62]), 0.055, 0xffe08a, 0xa06a10), vs(cen(CE[0], [0.48, 0.62, 0.55]), 0.05, 0xffe08a, 0xa06a10), vs(cen(CE[0], [0.78, 0.68, 0.3]), 0.07, 0xd77bff, 0x5a1a8a)]), om);
    K.add(OG[1], merge([mt(cen(CE[1], [-0.2, -0.32, 0.2]), [0.1, 0.1, 0.25], 0.19), mt(cen(CE[1], [0.27, 0.3, 0.12]), [0, -0.1, -0.5], 0.17), vs(cen(CE[1], [0.32, -0.26, 0.24]), 0.045, 0xd77bff, 0x5a1a8a), vs(cen(CE[1], [-0.32, 0.3, 0.2]), 0.036, 0xffe08a, 0xa06a10)]), om);
    K.add(OG[2], merge([mt(cen(CE[2], [-0.04, -0.17, 0.07]), [0.1, 0, 0.1], 0.09), vs(cen(CE[2], [0.15, 0.15, 0.08]), 0.022, 0xd77bff, 0x5a1a8a)]), om);
    /* الرايبوسومات */
    const RB = []; CE.forEach((q, i) => { const n = [LOW ? 60 : 110, 16, 5][i]; for (let k = 0; k < n;) { const p = [0, 1, 2].map(() => (R() * 2 - 1) * q.h * 0.84), d = hypot(p[0] - NC[i][0], p[1] - NC[i][1], p[2] - NC[i][2]); if (d < ns[i] * 1.12) continue; RB.push({ p: cen(q, p), s: [0.024, 0.02, 0.017][i] * (0.85 + 0.3 * R()), i }); k++; } });
    const ribG = merge([tint(moved(new THREE.SphereGeometry(1, 7, 5), [0, 0, 0], null, [1, 0.8, 1]), two(0xfff1cf, 0xb98d4a), () => 0.9), tint(moved(new THREE.SphereGeometry(0.72, 7, 5), [0.1, 0.72, 0]), two(0xffd9a0, 0xb98d4a), () => 0.8)]), iR = many(K, gr, ribG, vcm(K, 0x6a5a2a), RB.length);
    /* حبيبات السيتوبلازم */
    const dot = new THREE.IcosahedronGeometry(1, 0), CY = []; CE.forEach((q, i) => { for (let k = 0; k < [LOW ? 70 : 150, 20, 5][i]; k++) CY.push({ p: cen(q, [0, 1, 2].map(() => (R() * 2 - 1) * q.h * 0.88)), s: 0.008 + 0.006 * R(), i, a: R() * 6 }); });
    const iY = many(K, gy, dot, U.MM(K, 0x9ff5ea, { flatBump: true, ei: 0.25, op: 0.8 }), CY.length);
    /* المواد المغذية تدخل والفضلات تخرج: العدد يتناسب مع مساحة السطح، وعمق ما تقطعه واحد في الخلايا الثلاث */
    const NU = []; const spot = q => { const k = Math.floor(R() * 6), s = k % 2 ? 1 : -1, a = k >> 1, p = [0, 0, 0], n = [0, 0, 0]; n[a] = s; p[a] = s * q.h; p[(a + 1) % 3] = (R() * 2 - 1) * q.h * 0.82; p[(a + 2) % 3] = (R() * 2 - 1) * q.h * 0.82; return { p: cen(q, p), n, q }; };
    CE.forEach((q, i) => { for (let k = 0; k < [LOW ? 56 : 84, 20, 8][i]; k++) NU.push(Object.assign(spot(q), { i, ph: R(), w: k % 3 === 2 })); });
    const sg = tint(new THREE.IcosahedronGeometry(1, 1), two(0xffd23c, 0xc06a00), (x, y) => 0.7 + 0.3 * y), sw = tint(K.organic(new THREE.IcosahedronGeometry(1, 1), 0.25, 3, 2), two(0xc98d6a, 0x4a2a1c), (x, y) => 0.7 + 0.3 * y);
    const NI = NU.filter(s => !s.w), WI = NU.filter(s => s.w), iN = many(K, gu, sg, vcm(K, 0x8a5a00, { r: 0.3 }), NI.length), iW = many(K, gw, sw, vcm(K, 0x4a2a1c), WI.length);
    /* إشارات من النواة إلى الرايبوسومات */
    const SG = RB.filter(r => r.i === 0).slice(0, LOW ? 26 : 40), iS = many(K, gs, new THREE.IcosahedronGeometry(1, 1), U.MM(K, 0xff1f7a, { flatBump: true, r: 0.3, ei: 0.3 }), SG.length * 3);
    /* وحدات مساحة السطح (1 μm2) ووحدات الحجم (1 μm3) */
    const TL = [], UC = []; CE.forEach((q, i) => {
      for (let a = 0; a < 3; a++) for (const s of [1, -1]) for (let u = 0; u < q.n; u++) for (let v = 0; v < q.n; v++) { const p = [0, 0, 0], n = [0, 0, 0]; n[a] = s; p[a] = s * q.h; p[(a + 1) % 3] = (u + 0.5) * 0.5 - q.h; p[(a + 2) % 3] = (v + 0.5) * 0.5 - q.h; TL.push({ i, p, n, o: (u + v * 0.35 + a * q.n * 0.5 + (s < 0 ? q.n * 1.5 : 0)) / (q.n * 3.2), q: new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), V(...n)) }); }
      for (let u = 0; u < q.n; u++) for (let v = 0; v < q.n; v++) for (let w = 0; w < q.n; w++) UC.push({ i, p: [(u + 0.5) * 0.5 - q.h, (v + 0.5) * 0.5 - q.h, (w + 0.5) * 0.5 - q.h] });
    });
    const tileG = rcube([0.225, 0.225, 0.028], 0.026, 3, 0.004, 0, (C, ao, x, y) => C.copy(lin(0xf29a12)).lerp(lin(0xffd672), 0.8*sst(0.12, 0.2, max(abs(x), abs(y))))), iT = many(K, ga, tileG, vcm(K, 0x2a1a00, { r: 0.35 }), TL.length);
    const unitG = rcube(0.235, 0.045, LOW ? 4 : 5, 0.008, 0, (C, ao, x, y, z) => { const e = [abs(x), abs(y), abs(z)].sort((a, b) => b - a)[1]; C.copy(lin(0x0c6f86)).lerp(lin(0x43c3c6), 0.85*sst(0.12, 0.22, e)); }), iU = many(K, gv, unitG, vcm(K, 0x04202a, { r: 0.35 }), UC.length);

    /* ---------------- التسميات ---------------- */
    let step = -1; const st = (...a) => () => a.indexOf(step) >= 0, not = (...a) => () => a.indexOf(step) < 0;
    const G4 = c4.children[0], G2 = c2.children[0], G1 = c1.children[0];
    T(G4, 'خلية '+I('4 μm'), [-1.69, 0.72, -0.35], st(-1, 0)); T(G2, 'خلية '+I('2 μm'), [1.62, -0.55, 0.45], st(-1, 0)); T(G1, 'خلية '+I('1 μm'), [1.38, 0.62, 0.22], st(-1, 0));
    T(G4, 'النسبة ' + I('3:2'), [-1.69, 0.72, -0.35], st(4)); T(G2, 'النسبة ' + I('3:1'), [1.62, -0.55, 0.45], st(4)); T(G1, 'النسبة ' + I('6:1'), [1.38, 0.62, 0.22], st(4));
    T(gm, 'الغشاء البلازمي', [-1.69, -0.6, -0.3]); T(gn, 'النواة', [-0.62, 0.02, 0.3]); T(go, 'العضيات', [-1.16, 0.06, -0.06]);
    T(gr, 'الرايبوسوم', SG[0].p, st(5)); T(gu, 'المواد المغذية', [-1.75, 0.35, 0.9]); T(gw, 'الفضلات', [0.25, -0.35, 1.05]); T(gs, 'الإشارات', [-0.35, 0.35, 0.35]);
    const TX = [[['96 μm2', '64 μm3'], [-0.7, 1], 1], [['24 μm2', '8 μm3'], [1.16, 0], 0.5], [['6 μm2', '1 μm3'], [1.16, 0.87], 0.25]], AT = [3, 2, 1];
    CE.forEach((q, i) => { const X = q.c[0], Y = q.c[1], h = q.h; T(ga, 'مساحة السطح ' + I(TX[i][0][0]), [X - h * 0.8, Y + h * 0.4, h * 1.05], st(AT[i])); T(gv, 'الحجم ' + I(TX[i][0][1]), [X + h * 0.9, Y - h * 0.4, h], st(AT[i])); });

    /* ================= الحركة والخطوات ================= */
    B.root.rotation.set(0.3, 0.4, 0);
    const fr = framer(B), p = [0, 0, 0]; let last = null, t0 = 0;
    const pose = t => {
      const e = t - t0, fo = step >= 1 && step <= 3 ? 3 - step : -1, w = fo < 0 ? 0 : (e / 11) % 1;
      /* لكل خلية: تغطى أوجهها بوحدات المساحة، ثم تنفصل إلى وحدات الحجم */
      const out = fo < 0 ? 0 : sst(0.44, 0.54, w) * sst(1, 0.95, w), sp = fo < 0 ? 0 : sst(0.5, 0.62, w) * sst(0.98, 0.9, w);
      CE.forEach((q, i) => { const s = fo >= 0 && (i !== fo || out > 0.5) ? 1e-3 : 1; [gc[i], wc[i], ng[i], OG[i]].forEach(g => { g.scale.setScalar(s); g.visible = s > 0.5; }); }); iR.visible = fo < 0;
      TL.forEach((k, j) => { const on = k.i === fo ? sst(0, 0.05, w - 0.03 - 0.3 * k.o) * (1 - sst(0.46, 0.56, w)) : 0, q = CE[k.i], l = 0.03 + (1 - sst(0, 0.05, w - 0.03 - 0.3 * k.o)) * 0.35 + sst(0.46, 0.56, w) * 0.2; if (on > 0.12) { for (let a = 0; a < 3; a++) p[a] = q.c[a] + k.p[a] + k.n[a] * l; U.setInst(iT, j, p, k.q, on); } else U.setInst(iT, j, p, null, 1e-3); });
      UC.forEach((k, j) => { const q = CE[k.i]; if (k.i === fo && out > 0.02) { for (let a = 0; a < 3; a++) p[a] = q.c[a] + k.p[a] * (1 + 0.3 * sp); U.setInst(iU, j, p, null, 1); } else U.setInst(iU, j, p, null, 1e-3); });
      iT.visible = fo >= 0 && w < 0.565; iU.visible = fo >= 0 && out > 0.02;
      RB.forEach((r, j) => U.setInst(iR, j, r.p, [j, t * 0.15 + j, 0], fo >= 0 && (r.i !== fo || out > 0.5) ? 1e-3 : r.s));
      CY.forEach((r, j) => { p[0] = r.p[0] + 0.012 * sin(t * 0.8 + r.a); p[1] = r.p[1] + 0.012 * cos(t * 0.7 + r.a * 2); p[2] = r.p[2]; U.setInst(iY, j, p, null, fo >= 0 && (r.i !== fo || out > 0.5) ? 1e-3 : r.s); });
      const dif = step === 4 || step < 1;
      const go1 = (im, L, inn) => { im.visible = dif; if (!dif) return; L.forEach((s, j) => {
        const u = (s.ph + t * 0.11) % 1, reach = 0.4, far = 0.3, d = inn ? far - (far + reach) * sst(0, 0.9, u) : -reach * 0.9 + (far + reach * 0.9) * sst(0.1, 1, u), lim = s.q.h * 0.95, dd = max(d, -lim);
        for (let a = 0; a < 3; a++) { let v = s.p[a] + s.n[a] * dd + 0.015 * sin(t * 1.3 + j + a * 2); if (dd < 0 && !s.n[a]) v = mix(v, s.q.c[a] + (v - s.q.c[a]) * 0.7, -dd / 0.4); p[a] = v; }
        U.setInst(im, j, p, [t * 0.5 + j, j, 0], (inn ? 0.036 : 0.03) * (step === 4 ? 1.12 : 0.85) * (s.i === 2 ? 0.75 : 1) * sst(0, 0.1, u) * sst(1, 0.88, u)); }); };
      go1(iN, NI, true); go1(iW, WI, false);
      iS.visible = step === 5; if (step === 5) SG.forEach((r, j) => { for (let k = 0; k < 3; k++) { const u = (t * 0.16 + j * 0.37 + k * 0.055) % 1, a = sst(0, 0.85, u), q = CE[0].c; for (let c = 0; c < 3; c++) { const s = q[c] + NC[0][c], d = r.p[c] - s; p[c] = s + d * mix(0.42 / hypot(r.p[0] - q[0] - NC[0][0], r.p[1] - q[1] - NC[0][1], r.p[2] - q[2] - NC[0][2]), 1, a) + 0.05 * sin(a * PI) * sin(j * 2 + c * 2); } U.setInst(iS, j * 3 + k, p, null, (0.036 - 0.008 * k) * sst(0, 0.06, u) * sst(1, 0.88, u)); } });
    };
    const CELLS = ['cell4', 'cell2', 'cell1'], IN = ['membrane', 'nucleus', 'organelles', 'ribosomes', 'cytoplasm'], NAMES = [[...CELLS, 'nucleus', 'membrane'], ['area', 'volume'], ['area', 'volume'], ['area', 'volume'], [...CELLS, 'nutrients', 'waste'], ['signals', 'ribosomes', 'nucleus', 'organelles']];
    const at = (i, r) => { const v = V(...CE[i].c).applyEuler(B.root.rotation); return [CE[i].c, r]; }, VIEW = { 1: at(2, 0.72), 2: at(1, 1.05), 3: at(0, 2.05), 5: at(0, 1.6) };
    const goTo = (i, act) => {
      step = i; act = act || 'all'; if (last !== null) t0 = last; sc.set('all');
      const n = i < 0 ? [...CELLS, 'nucleus', 'membrane', 'organelles'] : NAMES[i];
      B.parts.forEach(q => { q.userData.mute = n.indexOf(q.userData.key) < 0 && q.userData.key !== act; }); sc.mute();
      const v = VIEW[i] || (LOW ? [[0, 0, 0], 1.75] : null); fr.go(v ? v[0] : null, v ? v[1] : 0);
      if (!B.upd || last === null) pose(t0 + (i >= 1 && i <= 3 ? 8 : 4));
    };
    K.idle(B, t => { last = t; pose(t); fr.tick(t); });
    B.root.userData.onActive7 = k => { if (step < 0) goTo(-1, k); };
    K.views(B, {
      xray: [...CELLS, 'membrane'],
      cutaway: { parts: [...CELLS, 'membrane', 'organelles', 'ribosomes', 'cytoplasm', 'nutrients', 'waste'], normal: [0, 0, -1], point: [0, 0, 0] },
      steps: [
        { caption: 'ثلاث خلايا مكعبة الشكل طول أضلاعها 1 و2 و4 μm. العامل الرئيس الذي يحدد حجم الخلية هو نسبة مساحة سطحها إلى حجمها.', sourcePage: 172, parts: [...CELLS, ...IN] },
        { caption: 'الخلية 1 μm: مساحة السطح 6 أوجه × 1 × 1 = 6 μm2، والحجم 1 μm3، فالنسبة 6:1.', sourcePage: 172, parts: ['cell1', ...IN, 'area', 'volume'], show: ['area', 'volume'] },
        { caption: 'الخلية 2 μm: مساحة السطح 24 μm2، والحجم 8 μm3، فالنسبة 3:1، وهي أقل مما كانت عليه عندما كانت الخلية أصغر.', sourcePage: 173, parts: ['cell2', ...IN, 'area', 'volume'], show: ['area', 'volume'] },
        { caption: 'الخلية 4 μm: مساحة السطح 96 μm2، والحجم 64 μm3، فالنسبة 3:2. تقل النسبة كلما ازداد حجم الخلية.', sourcePage: 172, parts: ['cell4', ...IN, 'area', 'volume'], show: ['area', 'volume'] },
        { caption: 'مع نمو الخلية يزداد حجمها مقارنة بمساحة سطحها، فيصعب الحصول على المواد المغذية والتخلص من الفضلات. أما الصغيرة فتحافظ على بقائها بسهولة.', sourcePage: 173, parts: [...CELLS, ...IN, 'nutrients', 'waste'] },
        { caption: 'الاتصال الخلوي: إذا أصبحت الخلية كبيرة جدا فقد لا تصل الإشارات التي تحفز بناء البروتين بسرعة كافية إلى الرايبوسوم.', sourcePage: 174, parts: ['cell4', ...IN, 'signals'], show: ['signals'] }
      ],
      onStep: i => goTo(i)
    });
    goTo(-1);
  });

  /* ================= أنابيب تتحرك رؤوسها في كل إطار ================= */
  /* L أنبوبا، لكل منها n حلقة من m رأسا؛ at(l, i) يملأ P وR للأنبوب l عند الحلقة i */
  function ropes(L, n, m, tone) {
    const nv = L * n * (m + 1), pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), ix = [], C = new THREE.Color(), cs = [], sn = [], X = new Float32Array(n * 3), R = new Float32Array(n);
    for (let j = 0; j <= m; j++) { cs.push(cos(j / m * 2 * PI)); sn.push(sin(j / m * 2 * PI)); }
    for (let l = 0; l < L; l++) for (let i = 0; i < n; i++) for (let j = 0; j <= m; j++) { const v = (l * n + i) * (m + 1) + j; tone(C, l, i / (n - 1), j / m * 2 * PI); C.toArray(col, v * 3); if (i < n - 1 && j < m) { const w = v + m + 1; ix.push(v, v + 1, w, w, v + 1, w + 1); } }
    const g = loose(geom(pos, nor, col, ix), 1.6, 1, 1);
    return { g, step(at, bump) {
      let k = 0;
      for (let l = 0; l < L; l++) {
        for (let i = 0; i < n; i++) at(l, i, i / (n - 1), X, R);
        let nx = 0.31, ny = 0.42, nz = 0.85;
        for (let i = 0; i < n; i++) {
          const a = max(0, i - 1) * 3, b = min(n - 1, i + 1) * 3; let tx = X[b] - X[a], ty = X[b + 1] - X[a + 1], tz = X[b + 2] - X[a + 2], q = hypot(tx, ty, tz) || 1; tx /= q; ty /= q; tz /= q;
          q = nx * tx + ny * ty + nz * tz; nx -= tx * q; ny -= ty * q; nz -= tz * q; q = hypot(nx, ny, nz) || 1; nx /= q; ny /= q; nz /= q;
          const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx;
          for (let j = 0; j <= m; j++) { const c = cs[j], s = sn[j], ox = nx * c + bx * s, oy = ny * c + by * s, oz = nz * c + bz * s, r = R[i] * (bump ? bump(i / (n - 1), j / m * 2 * PI) : 1); nor[k] = ox; nor[k + 1] = oy; nor[k + 2] = oz; pos[k++] = X[i * 3] + ox * r; pos[k++] = X[i * 3 + 1] + oy * r; pos[k++] = X[i * 3 + 2] + oz * r; }
        }
      }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    } };
  }
  /* خلية تنقسم: سطح دوراني حول محور المغزل x، يستطيل ثم يتخصر وسطه */
  function cellBody(nu, nv) {
    const N = (nu + 1) * (nv + 1), ix = [], mk = () => geom(new Float32Array(N * 3), new Float32Array(N * 3), new Float32Array(N * 3), ix);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    const out = loose(mk(), 2.25, 1.6, 1.5), inn = loose(mk(), 2.25, 1.6, 1.5), S = { a: 2, b: 1.6, k: 0, gap: 0 };
    const prof = u => { const s = u <= PI / 2 ? -1 : 1, w = s < 0 ? u : PI - u, k = S.k, x = mix(S.a * cos(w), 1.2 + 1.16 * cos(2 * w), k), r = mix(S.b * sin(w), 1.32 * sin(2 * w), k); return [s * (x + S.gap * k), max(r, 1e-4)]; };
    const c = inn.attributes.color.array, A = lin(0x2f7cc0), Bc = lin(0x0b2654), C = new THREE.Color(); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu * PI, v = j / nv * 2 * PI; C.copy(A).lerp(Bc, 0.42 + 0.22 * noise(cos(u) * 1.6, sin(u) * cos(v), sin(u) * sin(v)) + 0.25 * sst(0.5, 1, abs(cos(u)))); C.toArray(c, (i * (nv + 1) + j) * 3); }
    /* حلقة المقطع عند z=0 */
    const rn = nu * 2 + 1, rp = [], ri = [], rc0 = lin(0xa9d8ff), rc1 = lin(0x3a86c8), rcol = []; for (let i = 0; i < rn; i++) { for (let j = 0; j < 4; j++) { rp.push(0, 0, 0); (j === 0 || j === 3 ? rc0 : rc1).toArray(rcol, rcol.length); } if (i) for (let j = 0; j < 3; j++) { const o = (i - 1) * 4 + j; ri.push(o, o + 1, o + 4, o + 1, o + 5, o + 4); } }
    const rn3 = rp.map((_, i) => i % 3 === 2 ? 1 : 0), ring = loose(geom(rp, rn3, rcol, ri), 2.25, 1.6, 0.1);
    const step = t => {
      const P = out.attributes.position.array, Q = inn.attributes.position.array, M = out.attributes.normal.array, W = inn.attributes.normal.array; let k = 0;
      for (let i = 0; i <= nu; i++) {
        const u = i / nu * PI, p = prof(u), p1 = prof(min(PI, u + 0.01)), p0 = prof(max(0, u - 0.01)); let nx = -(p1[1] - p0[1]), nr = p1[0] - p0[0]; const l = hypot(nx, nr) || 1; nx /= l; nr /= l;
        for (let j = 0; j <= nv; j++) { const v = j / nv * 2 * PI, cv = cos(v), sv = sin(v), w = 1 + 0.012 * sin(p[0] * 3 + 2 * cv + t * 0.5) * sin(3 * v + 0.0001) * min(1, p[1]); P[k] = p[0]; P[k + 1] = p[1] * cv * w; P[k + 2] = p[1] * sv * w; Q[k] = p[0] - nx * 0.05; Q[k + 1] = (p[1] - nr * min(0.05, p[1])) * cv * w; Q[k + 2] = (p[1] - nr * min(0.05, p[1])) * sv * w; M[k] = W[k] = nx; M[k + 1] = W[k + 1] = nr * cv; M[k + 2] = W[k + 2] = nr * sv; k += 3; }
      }
      const G = ring.attributes.position.array; k = 0;
      for (let i = 0; i < rn; i++) { const f = i / (rn - 1) * 2, s = f <= 1 ? 1 : -1, u = (f <= 1 ? f : 2 - f) * PI, p = prof(u), p1 = prof(min(PI, u + 0.01)), p0 = prof(max(0, u - 0.01)); let nx = -(p1[1] - p0[1]), nr = p1[0] - p0[0]; const l = hypot(nx, nr) || 1; nx /= l; nr /= l; for (let j = 0; j < 4; j++) { const d = 0.1 * j / 3; G[k++] = p[0] - nx * d; G[k++] = s * max(0, p[1] - nr * d); G[k++] = 0.004; } }
      [out, inn, ring].forEach(g => { g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; });
    };
    return { out, inn, ring, S, prof, step };
  }
  /* غلاف يتفكك: نسبة البقاء uK من 0 إلى 1 */
  function dissolve(m, K0) {
    const prev = m.onBeforeCompile, key = m.customProgramCacheKey && m.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey ? m.customProgramCacheKey() : '';
    m.onBeforeCompile = s => { if (key) prev(s); s.uniforms.uK = K0; s.vertexShader = 'varying vec3 vOb;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOb = position;');
      s.fragmentShader = 'varying vec3 vOb; uniform float uK;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n { vec3 q = normalize(vOb) * 3.1; float n = 0.5 + 0.28 * sin(q.x * 2.7 + 1.7 * sin(q.y * 2.1)) * sin(q.y * 3.1 + 1.3 * sin(q.z * 2.3)) + 0.22 * sin(q.z * 4.3 + q.x * 2.9); if (n > uK * 1.05) discard; }'); };
    m.customProgramCacheKey = () => key + 'ch7d'; return m;
  }
  /* مريكزان متعامدان، كل منهما أسطوانة من تسع مجموعات */
  const centrioleGeo = () => { const one = () => { const g = new THREE.LatheGeometry([[0.045, -0.13], [0.085, -0.13], [0.085, 0.13], [0.045, 0.13], [0.045, -0.13]].map(p => new THREE.Vector2(p[0], p[1])), LOW ? 27 : 54), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), r = hypot(x, z), t = Math.atan2(z, x), k = r > 0.06 ? 1 + 0.2 * abs(cos(t * 4.5)) : 1; a.setXYZ(i, x * k, a.getY(i), z * k); } g.computeVertexNormals(); return tint(g, two(0xffe9a8, 0x9a6a12), (x, y, z) => cl((hypot(x, z) - 0.07) / 0.035, 0, 1)); }; return merge([moved(one(), [0, 0, 0], [0.2, 0, 0.25]), moved(one(), [0.17, 0.05, 0.02], [0.2, 0, 1.75], 0.92)]); };

  /* ================= 7-2 الانقسام المتساوي وانقسام السيتوبلازم ================= */
  D('b22_7_2', {
    name: 'الانقسام المتساوي وانقسام السيتوبلازم', chapter: 7, lesson: '7-2', sourcePage: 178,
    explode: { order: [], axis: [0, 1, 0], gap: 0.06, fixed: ['envelope', 'nucleolus', 'chromatin', 'chromosomes', 'centromere', 'spindle', 'aster', 'centrioles', 'cytoplasm', 'furrow', 'plate', 'wall', 'daughters'], out: { membrane: [0, 1, 0] } },
    alt: 'مجسم متحرك لخلية حيوانية شفافة تمر بأطوار الانقسام المتساوي: يتكثف الكروماتين إلى كروموسومات، ويتكون الجهاز المغزلي بين قطبي الخلية، ثم تصطف الكروموسومات عند خط الاستواء، وتنفصل الكروماتيدات الشقيقة، ويتكون غشاءان نوويان، ثم تتخصر الخلية الحيوانية، وتتكون صفيحة خلوية في الخلية النباتية.'
  }, (K, B) => {
    const sc = scenes(B, 'cell'), AN = ['cell'], PL = ['plant'], R = rand(1207), T = (g, t, a, only, host) => tag(K, g, t, a, only, host);
    const mem = K.part(B, 'membrane', 'الغشاء البلازمي', 182, 'يحيط بالخلية، ويغطيه في الخلايا النباتية جدار صلب.', [0, 1, 0], 0.4), env = K.part(B, 'envelope', 'الغلاف النووي', 179, 'يختفي عند نهاية الطور التمهيدي، ويبدأ تكون غشاءين نوويين جديدين في الطور النهائي.', [0, 0, 1], 0.4), nlo = K.part(B, 'nucleolus', 'النوية', 179, 'تختفي مع استمرار الطور التمهيدي، وتبدأ في الظهور مرة أخرى في الطور النهائي.', [0, 0, 1], 0.4);
    const cht = K.part(B, 'chromatin', 'الكروماتين', 177, 'يرتبط بعضه مع بعض في الطور التمهيدي ويتكثف إلى كروموسومات.', [0, 0, 1], 0.4), chr = K.part(B, 'chromosomes', 'الكروموسومات', 177, 'كل كروموسوم كروماتيدان شقيقان في صورة حرف X، يحويان نسخا متطابقة من DNA.', [0, 0, 1], 0.4), cmr = K.part(B, 'centromere', 'السنترومير', 177, 'تركيب في منتصف الكروموسوم يربط الكروماتيدات الشقيقة، ويضمن انتقال نسخة كاملة من DNA إلى الخلايا الجديدة.', [0, 0, 1], 0.4);
    const spi = K.part(B, 'spindle', 'الخيوط المغزلية', 179, 'تراكيب من الأنيبيبات الدقيقة ترتبط مع الكروماتيدات الشقيقة على جانبي السنترومير وبأقطاب الخلية المتقابلة.', [0, 0, 1], 0.4), ast = K.part(B, 'aster', 'الألياف النجمية', 179, 'أنيبيبات دقيقة تخرج من المريكزات ولها شكل يشبه النجم.', [1, 0, 0], 0.4), cen = K.part(B, 'centrioles', 'المريكزات', 179, 'تنتقل إلى قطبي الخلية، وليست جزءا من الجهاز المغزلي في الخلايا النباتية.', [1, 0, 0], 0.4);
    const cyt = K.part(B, 'cytoplasm', 'السيتوبلازم', 181, 'ينقسم بعد انتهاء الانقسام المتساوي، فتنتج خليتان بنواتين متطابقتين.', [0, 0, 1], 0.4), fur = K.part(B, 'furrow', 'التخصر', 181, 'مكان ضغط السيتوبلازم في الخلايا الحيوانية بوساطة الأنيبيبات الدقيقة.', [0, 0, 1], 0.4);
    const pla = K.part(B, 'plate', 'الصفيحة الخلوية', 182, 'تتكون بين نوى الخلايا النباتية الجديدة بدلا من التخصر.', [0, 0, 1], 0.4), wal = K.part(B, 'wall', 'الجدار الخلوي', 182, 'جدار صلب يغطي الغشاء البلازمي في الخلايا النباتية، وتتكون الجدر الجديدة على جانبي الصفيحة الخلوية.', [0, -1, 0], 0.4), dau = K.part(B, 'daughters', 'نواتا الخليتين الجديدتين', 181, 'نواتان متطابقتان ينتج عنهما خليتان متطابقتان وراثيا.', [0, 0, 1], 0.4);

    /* ---------------- الخلية الحيوانية ---------------- */
    const body = cellBody(LOW ? 44 : 72, LOW ? 28 : 44), gm = sc.add(mem, AN), wm = wallMat(K, 0x0f2f63, { r: 0.6 }); K.add(gm, body.inn, wm).userData.noOcclude = true;
    const gl = K.add(gm, body.out, glass(K, 0xb9dcff, 0.05, 1.05, 2.0)); gl.renderOrder = 6; const ringM = K.add(gm, body.ring, vcm(K, 0x2a5a8a, { double: true })); onCut(wm, [ringM]); gm.children.forEach(o => { o.frustumCulled = false; });
    /* الغلاف النووي: زجاج أمامي وجدار خلفي وثقوب، يتفكك قطعا */
    const ek = [{ value: 1 }, { value: 0 }], gE = sc.add(env, AN), sph = new THREE.SphereGeometry(1, LOW ? 26 : 44, LOW ? 18 : 30), wallE = tint(sph.clone(), (C, ao, x, y, z) => C.copy(lin(0x7a5cf0)).lerp(lin(0x2a1470), 0.5 + 0.3 * noise(x, y, z))), po = fib(LOW ? 40 : 70), pg = merge(po.map(p => moved(new THREE.TorusGeometry(0.045, 0.017, 4, LOW ? 6 : 8), p, new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), V(...p)))));
    const mg = [0, 1].map(i => dissolve(glass(K, 0xcdbcff, 0.1, 1.0, 1.7), ek[i])), mw = [0, 1].map(i => dissolve(wallMat(K, 0x2a1470), ek[i])), mp = [0, 1].map(i => dissolve(U.MM(K, 0xb7a2ff, { flatBump: true, op: 0.75 }), ek[i]));
    const EN = [0, 1, 1].map(i => { const g = new THREE.Group(); gE.add(g); K.add(g, wallE, mw[i]); K.add(g, sph, mg[i]).renderOrder = 4; K.add(g, pg, mp[i]).renderOrder = 4; return g; });
    const gN = sc.add(nlo, AN), nuG = net((x, y, z) => hypot(x, y, z) - 1 + 0.09 * sin(x * 5 + 2 * sin(y * 4)) * sin(y * 5 + z * 4), [-1.2, -1.2, -1.2], [1.2, 1.2, 1.2], 0.2, two(0x6a45ff, 0x1d0a5c), 0.3, 1.4), nuM = vcm(K, 0x2a1470), NL = [0, 1, 2].map(() => K.add(gN, nuG, nuM));

    /* ---------------- الكروموسومات: أربعة، لكل منها كروماتيدان شقيقان ---------------- */
    const NC = 4, n = LOW ? 52 : 104, m = LOW ? 7 : 12, turns = LOW ? 7 : 10, HUE = [[0xff4b78, 0x7a0c30], [0xffb02e, 0x8a4304], [0x9d74ff, 0x31138a], [0xa6e24a, 0x36660c]].map(c => c.map(lin));
    /* المواضع: L نصف الطول، q موضع مبعثر داخل النواة، r دورانه، y وz على خط الاستواء */
    const CH = [{ L: 0.31, q: [-0.34, 0.36, 0.25], r: [0.3, 0.3, 0.7], y: 0.98, z: 0.05, t: 0.15 }, { L: 0.33, q: [0.4, 0.3, 0.1], r: [-0.3, 0.2, -0.8], y: 0.32, z: 0.3, t: -0.12 }, { L: 0.31, q: [-0.3, -0.4, 0.05], r: [0.2, -0.3, 2.1], y: -0.34, z: -0.2, t: 0.2 }, { L: 0.32, q: [0.32, -0.38, 0.3], r: [0.1, 0.4, 0.35], y: -0.98, z: 0.12, t: -0.1 }];
    CH.forEach((c, k) => {
      c.Q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(...c.r)); c.Q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(c.t * 2, 0, c.t)); c.q3 = new THREE.Quaternion(); c.o = V(0, 0, 0);
      const r = rand(31 + k * 7), pts = []; let p = V(...c.q).multiplyScalar(0.8), d = V(r() - 0.5, r() - 0.5, r() - 0.5); for (let i = 0; i < 24; i++) { d.add(V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.7)).normalize(); p = p.clone().addScaledVector(d, 0.32); if (p.length() > 0.8) { p.setLength(0.8); d.addScaledVector(p, -1.2); } pts.push(p); }
      const cu = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); c.tg = []; for (let i = 0; i < n; i++) { const q = cu.getPoint(i / (n - 1)); c.tg.push([q.x, q.y, q.z]); }
    });
    const cid = ropes(NC * 2, n, m, (C, l, u, a) => { const h = HUE[l >> 1], g = 0.5 + 0.5 * cos(a + u * turns * 2 * PI); C.copy(h[1]).lerp(h[0], cl(0.3 + 0.8 * Math.pow(g, 0.7), 0, 1)); if (l & 1) C.multiplyScalar(0.86); });
    const gT = sc.add(cht, AN), gC = sc.add(chr, AN), mT = K.add(gT, cid.g, vcm(K, 0x3a1840, { r: 0.36 })), mC = K.add(gC, cid.g, vcm(K, 0x3a1020, { r: 0.34 })); [mT, mC].forEach(o => { o.frustumCulled = false; o.userData.noOcclude = true; });
    const gk = sc.add(cmr, AN), kinG = tint(moved(new THREE.SphereGeometry(1, LOW ? 10 : 16, LOW ? 8 : 12), [0, 0, 0], null, [0.55, 1, 1]), two(0xfff3c4, 0xc89a2a), (x, y) => 0.75 + 0.25 * y), iK = many(K, gk, kinG, vcm(K, 0x8a6a1a, { r: 0.3 }), NC * 2);
    /* الخيوط المغزلية: ثلاثة لكل كروماتيد، وأقواس بين القطبين */
    const KF = [], PF = []; for (let k = 0; k < NC * 2; k++) for (let j = 0; j < 3; j++) KF.push({ k, s: k & 1 ? -1 : 1, a: j / 3 * 2 * PI + k }); const np = LOW ? 7 : 11; for (let s = -1; s < 2; s += 2) for (let j = 0; j < np; j++) PF.push({ s, a: (j + (s > 0 ? 0.35 : 0)) / np * 2 * PI, r: 0.72 + 0.5 * R() });
    const nf = LOW ? 11 : 18, FL = KF.length + PF.length, fA = lin(0xf2f8ff), fB = lin(0x8fb8ee), fib0 = ropes(FL, nf, LOW ? 4 : 6, (C, l) => C.copy(l < KF.length ? fA : fB)), gS = sc.add(spi, AN), mS = K.add(gS, fib0.g, vcm(K, 0x9cc4ff, { ei: 0.14, r: 0.4 })); mS.frustumCulled = false; mS.userData.noOcclude = true;
    const rayG = merge(fib(LOW ? 34 : 54).map((p, i) => { const l = 0.36 + 0.2 * ((i * 0.618) % 1), g = new THREE.ConeGeometry(0.011, l, 5, 1, true); g.translate(0, l / 2 + 0.06, 0); return moved(g, [0, 0, 0], K.alignY(p)); })), gA = sc.add(ast, AN), aM = vcm(K, 0x5ac8c0, { ei: 0.12 }), AS = [1, -1].map(() => K.add(gA, rayG, aM)); tint(rayG, (C, ao) => C.copy(lin(0x9ff0e2)));
    const gO = sc.add(cen, AN), cG = centrioleGeo(), oM = vcm(K, 0x8a6210, { r: 0.32 }), CO = [1, -1].map(s => { const o = K.add(gO, cG, oM); o.scale.setScalar(1.05); o.rotation.y = s < 0 ? PI : 0; return o; });
    /* حبيبات السيتوبلازم تتبع شكل الخلية */
    const gy = sc.add(cyt, AN), CY = Array.from({ length: LOW ? 90 : 170 }, () => ({ u: Math.acos(1 - 2 * R()), v: R() * 2 * PI, r: Math.cbrt(R()) * 0.9, s: 0.012 + 0.012 * R() })), iY = many(K, gy, new THREE.IcosahedronGeometry(1, LOW ? 0 : 1), U.MM(K, 0x8fc4f5, { flatBump: true, ei: 0.12, op: 0.7 }), CY.length);
    /* حزام التخصر */
    const gF = sc.add(fur, AN), belt = ropes(5, LOW ? 40 : 64, LOW ? 5 : 7, (C, l, u) => C.copy(lin(0xff9a4a)).lerp(lin(0xffd08a), 0.5 + 0.5 * sin(u * 2 * PI * 12 + l * 2))), mF = K.add(gF, belt.g, vcm(K, 0x8a3a08, { r: 0.35 })); mF.frustumCulled = false; mF.userData.noOcclude = true;

    /* ---------------- الخلية النباتية ---------------- */
    const HP = [2.1, 1.42, 1.05], gW = sc.add(wal, PL), box = (h, r) => (x, y, z) => { const a = abs(x) - h[0] + r, b = abs(y) - h[1] + r, c = abs(z) - h[2] + r; return hypot(max(a, 0), max(b, 0), max(c, 0)) + min(0, max(a, b, c)) - r; };
    const wO = box(HP, 0.26), wI = box([HP[0] - 0.15, HP[1] - 0.15, HP[2] - 0.13], 0.2), wF = (x, y, z) => { const d = wO(x, y, z); if (d > 0.2 || d < -0.45) return abs(d); return smax(smax(d + 0.014 * noise(x * 0.8, y * 0.8, z * 0.8), -wI(x, y, z), 0.04), -max(box([HP[0] - 0.24, HP[1] - 0.24, 2], 0.24)(x, y, z - 1.6), 0.3 - z), 0.05); };
    K.add(gW, defer(() => net(wF, [-2.2, -1.53, -1.15], [2.2, 1.53, 1.15], 0.075, (C, ao, x, y, z) => { C.copy(lin(0x1f4a10)).lerp(lin(0x6fae33), cl(0.05 + ao * 0.95 + 0.1 * noise(x * 2, y * 2, z * 2), 0, 1)); if (wI(x, y, z) < 0.03 && z < 0.8) C.lerp(lin(0x1f6a4a), 0.55); }, 0.16, 1.45)), vcm(K, 0x2a4a14, { r: 0.55 }));
    const gM = sc.add(mem, PL), HM = [HP[0] - 0.17, HP[1] - 0.17, HP[2] - 0.15]; K.add(gM, defer(() => rcube(HM, 0.2, LOW ? 8 : 14, 0.01, 0, (C, ao, x, y, z) => C.copy(lin(0x3f9fb8)).lerp(lin(0x0e3f56), 0.45 + 0.25 * noise(x * 0.8, y * 0.8, z * 0.8)))), wallMat(K, 0x0e3f56)); K.add(gM, defer(() => rcube(HM, 0.2, LOW ? 8 : 14, 0.03, 0.008)), glass(K, 0xb0f0ff, 0.03, 0.8, 2.2)).renderOrder = 6;
    const gD = sc.add(dau, PL), dG = defer(() => nucleusGeo()), dM = vcm(K, 0x4a2bb0, { r: 0.38 }), DN = [1, -1].map(s => { const o = K.add(gD, dG, dM); o.position.set(s * 1.08, 0, 0); o.scale.setScalar(0.54); o.rotation.set(-0.2, s * -0.1 - 0.15, s); return o; });
    const dg = dG.userData.mk; DN[1].geometry = defer(() => dg());
    const gP = sc.add(pla, PL), plG = defer(() => net((x, y, z) => { const e = max(abs(y) / 1.13, abs(z) / 0.87); return max(abs(x) - 0.05 - 0.018 * sin(y * 13 + 2 * sin(z * 9)) * sin(z * 12 + y * 4), box([0.2, 1.21, 0.88], 0.16)(x, y, z)) + 0 * e; }, [-0.15, -1.27, -0.95], [0.15, 1.27, 0.95], 0.052, two(0xffe28a, 0xa8721a, 1.1), 0.09, 1.5)), mP = K.add(gP, plG, vcm(K, 0x7a5410, { r: 0.34 }));
    const nV = LOW ? 60 : 110, VS = Array.from({ length: nV }, (_, i) => ({ a: R() * 2 * PI, x: (R() < 0.5 ? -1 : 1) * (0.25 + 0.35 * R()), p: R(), k: 0.75 + 0.5 * R() })), iV = many(K, gP, new THREE.SphereGeometry(1, LOW ? 7 : 10, LOW ? 5 : 8), U.MM(K, 0xffd76a, { flatBump: true, r: 0.3, ei: 0.08 }), nV);
    const slab = defer(() => net((x, y, z) => box([0.075, 1.24, 0.92], 0.06)(x, y, z) + 0.008 * noise(x * 2, y * 2, z * 2), [-0.14, -1.32, -1], [0.14, 1.32, 1], 0.05, two(0x5f9f2c, 0x1f4a10, 1.1), 0.08, 1.5)), sM = vcm(K, 0x2a4a14, { r: 0.55 }), smk = slab.userData.mk, SL = [1, -1].map((s, i) => K.add(gW, i ? defer(() => smk()) : slab, sM));
    const gpy = sc.add(cyt, PL), PY = Array.from({ length: LOW ? 60 : 110 }, () => [(R() * 2 - 1) * 1.75, (R() * 2 - 1) * 1.02, (R() * 2 - 1) * 0.8]), iP = many(K, gpy, new THREE.IcosahedronGeometry(1, LOW ? 0 : 1), U.MM(K, 0xa6e8f5, { flatBump: true, ei: 0.12, op: 0.7 }), PY.length); PY.forEach((p, i) => U.setInst(iP, i, p, null, 0.014 + 0.01 * ((i * 0.37) % 1)));

    /* ================= الحالة عند اللحظة p =================
       0 بيني، 1 تكثفت الكروموسومات، 2 نهاية التمهيدي، 3 استوائي، 4 انفصالي، 5 نهائي، 6 تم انقسام السيتوبلازم */
    B.root.rotation.set(0.1, -0.22, 0);
    const host = {}; const mkHost = (k, g) => { const h = new THREE.Group(); g.add(h); host[k] = h; return h; };
    let P = 3, step = -1, last = null, t0 = 0, now = 3; const tmp = V(0, 0, 0), loc = V(0, 0, 0), pole = [V(1.5, 0, 0), V(-1.5, 0, 0)], KP = Array.from({ length: NC * 2 }, () => V(0, 0, 0));
    const state = (p, t) => {
      now = p; const S = body.S, el = sst(3.2, 4.4, p), co = sst(4.75, 6, p); S.a = 2 + 0.36 * el; S.b = 1.62 - 0.2 * el - 0.02 * co; S.k = 0.995 * co; S.gap = 0.05 * sst(5.6, 6, p); body.step(t);
      const cond = sst(0, 1, p) * (1 - 0.95 * sst(4.45, 5.7, p)), al = sst(1.95, 2.95, p), sp = sst(3.02, 4, p), tel = sst(4.3, 5.3, p), gr = sst(1.05, 1.95, p) * (1 - sst(4.35, 5, p)), mv = sst(0.55, 1.95, p), xd = mix(0.075, 1.2, sp) + 0.02 * tel;
      /* القطبان: من جوار النواة إلى طرفي الخلية */
      [1, -1].forEach((s, i) => { const a = mix(PI / 2 - 0.24, 0, mv), r = mix(1.2, 1.56 + 0.16 * el, mv); pole[i].set(s * r * cos(a), r * sin(a) * 1.02, 0.12 * (1 - mv)); CO[i].position.copy(pole[i]); CO[i].rotation.z = 0.12 * sin(t * 0.6 + i); AS[i].position.copy(pole[i]); AS[i].scale.setScalar(max(1e-3, gr * (0.96 + 0.04 * sin(t * 1.4 + i)))); AS[i].visible = gr > 0.02; });
      /* الكروموسومات */
      const jig = al * (1 - sp) * (1 - tel);
      CH.forEach((c, k) => { c.q3.copy(c.Q0).slerp(c.Q1, al); c.o.set(mix(c.q[0], 0.035 * sin(t * 1.1 + k * 2) * jig, al), mix(c.q[1], c.y, al), mix(c.q[2], c.z, al)); const y1 = c.o.y * mix(1, 0.72, sp), z1 = c.o.z * mix(1, 0.72, sp); c.o.y = y1; c.o.z = z1; });
      cid.step((l, i, u, X, Rr) => {
        const c = CH[l >> 1], s = l & 1 ? -1 : 1, w = 2 * u - 1, aw = abs(w), g = c.tg[i], o = i * 3;
        /* قضيب مكثف: ذراعان يلتقيان عند السنترومير، وعند الانفصال تتأخر الأذرع خلفه */
        loc.set(s * (0.075 + 0.24 * Math.pow(aw, 1.5) * (1 - sp)), c.L * w * mix(1, 0.8, sp), 0.05 * sin(3 * w + l) * (1 + aw)); loc.applyQuaternion(c.q3);
        const ax = s * (xd - 0.075), tr = -s * sp * 0.42 * Math.pow(aw, 1.2), rx = c.o.x + loc.x + ax + tr, ry = c.o.y + loc.y, rz = c.o.z + loc.z;
        const f = tel > 0 ? 0.6 : 1, bx = g[0] * f + (tel > 0 ? s * 1.24 : 0) + s * 0.018, by = g[1] * f + s * 0.022, bz = g[2] * f; const e = cl(cond * 1.12 - 0.12 * aw, 0, 1);
        X[o] = mix(bx, rx, e); X[o + 1] = mix(by, ry, e); X[o + 2] = mix(bz, rz, e);
        const end = sqrt(max(0, 1 - Math.pow(aw, 22))), wa = 1 - 0.42 * Math.exp(-w * w / 0.012) * cond; Rr[i] = mix(tel > 0 ? 0.021 : 0.026, 0.092, cond * cond) * end * wa + 1e-4;
      }, (u, a) => 1 + (0.03 + 0.11 * cond) * cos(a + u * turns * 2 * PI));
      mT.visible = cond < 0.55; mC.visible = !mT.visible;
      for (let k = 0; k < NC * 2; k++) { const c = CH[k >> 1], s = k & 1 ? -1 : 1; loc.set(s * 0.09, 0, 0).applyQuaternion(c.q3); KP[k].set(c.o.x + loc.x + s * (xd - 0.075), c.o.y + loc.y, c.o.z + loc.z); const v = sst(0.75, 1, cond); U.setInst(iK, k, [KP[k].x, KP[k].y, KP[k].z], c.q3, max(1e-3, 0.068 * v)); }
      iK.visible = cond > 0.7;
      /* الخيوط */
      mS.visible = gr > 0.01; if (mS.visible) fib0.step((l, i, u, X, Rr) => {
        const o = i * 3;
        if (l < KF.length) { const f = KF[l], a = pole[f.s > 0 ? 0 : 1], b = KP[f.k], v = u * gr, bow = 0.075 * sin(v * PI); X[o] = mix(a.x, b.x, v); X[o + 1] = mix(a.y, b.y, v) + bow * cos(f.a) + 0.12 * sin(v * PI) * b.y; X[o + 2] = mix(a.z, b.z, v) + bow * sin(f.a) + 0.12 * sin(v * PI) * b.z; Rr[i] = 0.0125; }
        else { const f = PF[l - KF.length], a = pole[f.s > 0 ? 0 : 1], v = u * gr * 0.62, w = f.r * (1 - 0.25 * sp) * Math.pow(sin(v * PI), 0.8); X[o] = a.x * (1 - 2 * v); X[o + 1] = a.y + w * cos(f.a) * 1.15; X[o + 2] = w * sin(f.a); Rr[i] = 0.0095; }
      });
      /* الغلاف والنوية */
      ek[0].value = 1 - sst(1.25, 1.95, p); ek[1].value = sst(4.45, 5.35, p); EN[0].visible = ek[0].value > 0.01; EN[0].scale.setScalar(0.98 + 0.05 * (1 - ek[0].value));
      const nx = 1.24; [1, -1].forEach((s, i) => { const g = EN[i + 1]; g.visible = ek[1].value > 0.01; g.position.set(s * nx, 0, 0); g.scale.setScalar(0.62); NL[i + 1].position.set(s * nx + 0.05, -0.06, 0.12); NL[i + 1].scale.setScalar(max(1e-3, 0.15 * sst(4.9, 5.6, p))); NL[i + 1].visible = p > 4.9; });
      NL[0].position.set(0.12, -0.1, 0.15); NL[0].scale.setScalar(max(1e-3, 0.25 * (1 - sst(0.8, 1.5, p)))); NL[0].visible = p < 1.49;
      CY.forEach((q, i) => { const f = body.prof(q.u), v = q.v + 0.06 * sin(t * 0.3 + i); U.setInst(iY, i, [f[0] * (0.35 + 0.6 * q.r), f[1] * q.r * cos(v), f[1] * q.r * sin(v)], null, q.s); });
      const fv = sst(4.72, 4.95, p) * (1 - sst(5.8, 5.98, p)); mF.visible = fv > 0.02; if (mF.visible) { const rr = body.prof(PI / 2)[1]; belt.step((l, i, u, X, Rr) => { const a = u * 2 * PI, x = (l - 2) * 0.05, r = rr + 0.012 + x * x * 1.6 * co + 0.01 * sin(a * 9 + l * 2); X[i * 3] = x; X[i * 3 + 1] = r * cos(a); X[i * 3 + 2] = r * sin(a); Rr[i] = 0.022 * fv; }); }
      if (host.chr) { host.chr.position.copy(KP[0]).y += CH[0].L * 0.5; host.cen.position.copy(KP[6]); host.pole.position.copy(pole[0]); host.poleL.position.copy(pole[1]); host.ct1.position.copy(CH[1].o); host.ct1.quaternion.copy(CH[1].q3); host.mem.position.set(-S.a * 0.8 - S.gap, body.prof(0.64)[1], 0); host.nu.position.copy(NL[p < 3 ? 0 : 1].position); host.env.position.set(p < 3 ? -0.62 : -1.24 - 0.35, p < 3 ? -0.68 : -0.44, 0.2); host.fib.position.set(mix(pole[1].x, KP[7].x, 0.5), mix(pole[1].y, KP[7].y, 0.5) - 0.04, 0.03); host.ctn.position.set(...CH[1].tg[n >> 1]).multiplyScalar(p > 4 ? 0.6 : 1); if (p > 4) host.ctn.position.x += 1.24; host.fur.position.set(0, -body.prof(PI / 2)[1] * 0.75, body.prof(PI / 2)[1] * 0.66); }
    };
    /* الخلية النباتية: g نمو الصفيحة، w نمو الجدر على جانبيها */
    const plant = (g, w, t) => {
      mP.scale.set(1, max(0.02, g), max(0.02, g)); if (host.pl) host.pl.position.z = 0.87 * g; SL.forEach((o, i) => { o.visible = w > 0.01; o.position.x = (i ? -1 : 1) * (0.11 + 0.03 * w); o.scale.set(0.3 + 0.7 * w, max(0.02, w), max(0.02, w)); });
      VS.forEach((v, i) => { const u = (v.p + t * 0.16) % 1, e = sst(0, 1, u), k = (1 - sst(0.93, 1, g)) * v.k, y = cos(v.a) * mix(0.55, 1, 1) * g * 1.12, z = sin(v.a) * g * 0.86; U.setInst(iV, i, [v.x * (1 - e), y * mix(0.7, 1, e) + 0.05 * sin(i), z * mix(0.7, 1, e)], null, max(1e-3, 0.05 * k * sst(0, 0.15, u) * sst(1.05, 0.9, u))); }); iV.visible = g < 0.99;
      DN.forEach((o, i) => { o.position.y = -0.08 + 0.03 * sin(t * 0.7 + i * 2); });
    };
    /* ---------------- التسميات ---------------- */
    const on = (a, b) => () => sc.now === 'cell' && now >= a && now <= b && step !== 3, z3 = () => step === 3;
    mkHost('chr', gC); mkHost('cen', gk); mkHost('pole', gO); mkHost('poleL', gA); mkHost('ct1', gC); mkHost('mem', gm); mkHost('nu', gN); mkHost('env', gE); mkHost('fib', gS); mkHost('ctn', gT); mkHost('fur', gF); mkHost('pl', gP);
    T(gC, 'كروموسوم', [0.1, 0, 0.08], on(0.8, 4.4), host.chr); T(gC, 'كروماتيد شقيق', [0.26, 0.3, 0.06], z3, host.ct1); T(gC, 'كروماتيد شقيق', [-0.22, -0.26, 0.06], z3, host.ct1); T(gk, 'السنترومير', [0, 0, 0.06], on(1.9, 3.4), host.cen); { const c = new THREE.Group(); gk.add(c); host.cz = c; T(gk, 'السنترومير', [0, 0, 0.08], z3, host.cz); }
    T(gO, 'المريكزات', [0, 0, 0.1], on(0, 4.6), host.pole); T(gA, 'ألياف نجمية', [-0.22, 0.26, 0.1], on(1.7, 4.4), host.poleL); T(gm, 'الغشاء البلازمي', [0, 0, 0.05], () => step !== 3, host.mem); T(gN, 'النوية', [0, 0, 0.1], () => now < 1 || now > 5.2, host.nu); T(gE, 'الغلاف النووي', [0, 0, 0], on(0, 1.4), host.env); T(gE, 'غشاء نووي جديد', [0, 0, 0], on(4.8, 6), host.env); T(gS, 'خيوط مغزلية', [0, 0, 0], () => now > 1.7 && now < 4.4, host.fib); T(gT, 'الكروماتين', [0, 0, 0.02], () => mT.visible, host.ctn); T(gF, 'التخصر', [0, 0, 0], () => mF.visible, host.fur);
    T(gW, 'الجدار الخلوي', [-1.7, -1.24, 0.95]); T(gM, 'الغشاء البلازمي', [-1.7, -0.75, -0.8]); T(gD, 'نواة', [-1.1, 0.1, 0.5]); T(gD, 'نواة', [1.15, 0.1, 0.5]); T(gP, 'الصفيحة الخلوية', [0, -0.12, 0.02], null, host.pl); T(gW, 'جدار خلوي جديد', [0.15, 0.75, 0.9], () => step === 9);

    /* ================= الحركة والخطوات ================= */
    const fr = framer(B), PH = [[0, 0], [0, 1], [1, 2], [2.45, 2.45], [2, 3], [3, 4], [4, 5.1], [4.8, 6]], POSE = { chromatin: 0, nucleolus: 0, envelope: 0, furrow: 5.4 };
    let rest = 3, lastMute = 0; const pose = t => {
      const e = t - t0;
      if (sc.now === 'plant') { if (step === 9) plant(1, sst(0.4, 3.6, e), t); else plant(0.18 + 0.82 * sst(0.3, 6, e), 0, t); }
      else { const q = PH[step]; state(q ? mix(q[0], q[1], cl((e - 0.3) / 4.2, 0, 1)) : rest, t); host.cz.position.copy(CH[1].o); }
      const k = Math.floor(now * 5) + 100 * step; if (k !== lastMute) { lastMute = k; sc.mute(); }
    };
    const DIV = ['chromosomes', 'centromere', 'spindle', 'aster', 'centrioles'], ALLC = ['membrane', 'envelope', 'nucleolus', 'chromatin', ...DIV, 'cytoplasm'], NM = [...ALLC, 'furrow', 'plate', 'wall', 'daughters'];
    const NAMES = [['membrane', 'envelope', 'nucleolus', 'chromatin', 'centrioles'], ['envelope', 'nucleolus', 'chromatin', 'chromosomes', 'centrioles'], ['chromosomes', 'spindle', 'aster', 'centrioles', 'envelope'], ['chromosomes', 'centromere', 'spindle'], DIV, DIV, ['envelope', 'nucleolus', 'chromosomes', 'chromatin', 'membrane'], ['furrow', 'envelope', 'nucleolus', 'membrane', 'chromatin'], ['plate', 'wall', 'daughters', 'membrane'], ['plate', 'wall', 'daughters', 'membrane']];
    const goTo = (i, act) => {
      step = i; act = act || 'all'; if (last !== null) t0 = last; const plantAct = ['plate', 'wall', 'daughters'].indexOf(act) >= 0; sc.set(i >= 8 || (i < 0 && plantAct) ? 'plant' : 'cell'); rest = POSE[act] === undefined ? 3 : POSE[act];
      const nn = i < 0 ? (act === 'all' ? [...DIV, 'membrane'] : NM) : NAMES[i]; B.parts.forEach(q => { q.userData.mute = nn.indexOf(q.userData.key) < 0 && q.userData.key !== act; });
      if (i === 3) fr.go([0.2, 0.28, 0.2], 0.95); else fr.go(LOW ? [0, 0, 0] : null, LOW ? 1.9 : 0);
      if (!B.upd || last === null) pose(t0 + (i === 8 ? 3.4 : 9)); lastMute = -1; sc.mute();
    };
    K.idle(B, t => { last = t; pose(t); fr.tick(t); });
    B.root.userData.onActive7 = k => { if (step < 0) goTo(-1, k); };
    K.views(B, {
      xray: ['membrane', 'envelope', 'wall'],
      cutaway: { parts: ['membrane', 'envelope', 'cytoplasm'], normal: [0, 0, -1], point: [0, 0, 0] },
      steps: [
        { caption: 'الطور البيني: تنمو الخلية وتقوم بوظائفها، ويتضاعف DNA. المادة الوراثية خيوط من الكروماتين داخل النواة.', sourcePage: 178, parts: ALLC },
        { caption: 'الطور التمهيدي، أول الأطوار وأطولها: يتكثف الكروماتين إلى كروموسومات في صورة حرف X.', sourcePage: 177, parts: ALLC },
        { caption: 'مع استمرار الطور التمهيدي تختفي النوية، وتنتقل المريكزات إلى قطبي الخلية، وتتكون الخيوط المغزلية، ويختفي الغلاف النووي في نهايته.', sourcePage: 179, parts: ALLC },
        { caption: 'كل نصف من الكروموسوم كروماتيد شقيق، ويجمعهما السنترومير. تحوي الكروماتيدات الشقيقة نسخا متطابقة من DNA.', sourcePage: 177, parts: ['chromosomes', 'centromere', 'spindle', 'membrane'] },
        { caption: 'الطور الاستوائي: تسحب الكروماتيدات الشقيقة على طول الجهاز المغزلي، وتصطف في الوسط على خط استواء الخلية.', sourcePage: 179, parts: ALLC },
        { caption: 'الطور الانفصالي: تقصر الأنيبيبات الدقيقة، فتنفصل الكروماتيدات الشقيقة كلها في الوقت نفسه وتسحب نحو قطبي الخلية.', sourcePage: 180, parts: ALLC },
        { caption: 'الطور النهائي: تصل الكروموسومات إلى الأقطاب وترتخي، ويتكون غشاءان نوويان، وتظهر النويات، ويتحلل الجهاز المغزلي.', sourcePage: 181, parts: ALLC },
        { caption: 'انقسام السيتوبلازم في الخلية الحيوانية: تضغط الأنيبيبات الدقيقة على السيتوبلازم عند التخصر حتى تنفصل خليتان.', sourcePage: 181, parts: [...ALLC, 'furrow'] },
        { caption: 'في الخلية النباتية جدار صلب، فلا تتخصر، بل تتكون صفيحة خلوية بين نواتي الخليتين الجديدتين.', sourcePage: 182, parts: ['plate', 'wall', 'daughters', 'membrane', 'cytoplasm'] },
        { caption: 'تتكون الجدر الخلوية على جانبي الصفيحة الخلوية، وباكتمالها تنتج خليتان متطابقتان وراثيا.', sourcePage: 182, parts: ['plate', 'wall', 'daughters', 'membrane', 'cytoplasm'] }
      ],
      onStep: i => goTo(i)
    });
    goTo(-1);
  });

  /* ================= 7-3 حلقة دورة الخلية ================= */
  /* سطح بروتيني: لب بيضاوي تغطيه نتوءات بحجم الحمض الأميني */
  function lump(c, r, n, sr, seed) {
    const Rn = rand(seed), core = ell(c[0], c[1], c[2], r[0] * 0.88, r[1] * 0.88, r[2] * 0.88), S = fib(n).map(p => { const k = 0.84 + 0.12 * Rn(); return [c[0] + p[0] * r[0] * k, c[1] + p[1] * r[1] * k, c[2] + p[2] * r[2] * k, sr * (0.8 + 0.5 * Rn())]; });
    return (x, y, z) => { let d = core(x, y, z); if (d > 0.4) return d; for (let i = 0; i < n; i++) { const s = S[i], e = x - s[0], f = y - s[1], g = z - s[2], l = e * e + f * f + g * g, m = d + 0.05 + s[3]; if (m > 0 && l < m * m) d = smin(d, sqrt(l) - s[3], 0.045); } return d; };
  }
  const RR = 1.6, SEG = [['g1', 128, 0x12906c, 0x0a4a3c], ['s', 94, 0x1c63dc, 0x0d2f7a], ['g2', 62, 0x7440e0, 0x321488], ['m', 48, 0xd92850, 0x6e0f2a], ['c', 28, 0xe88a0c, 0x7a4304]]; { let a = 90; SEG.forEach(s => { s.a0 = a; s.mid = a - s[1] / 2; a -= s[1]; s.a1 = a; }); }
  const polar = (deg, r, z) => [cos(deg * PI / 180) * (r || RR), sin(deg * PI / 180) * (r || RR), z || 0];
  /* قطعة من الحلقة على شكل سهم في اتجاه الدورة (مع عقارب الساعة)، وسطحها مجرى ضحل */
  function band(s) {
    const len = s[1] * PI / 180, w = 0.3, a0 = s.a0 * PI / 180, f = (x, y, z) => {
      const r = hypot(x, y), q = r - RR; if (abs(q) > w + 0.35) return abs(q) - w; let t = a0 - Math.atan2(y, x); while (t < -PI + len / 2) t += 2 * PI; while (t > PI + len / 2) t -= 2 * PI;
      const tip = 0.13 * (1 - abs(q) / w), lo = (tip + 0.02 - t) * RR, hi = (t - len - tip + 0.02) * RR, h = 0.115 - 0.05 * sst(0.24, 0.05, abs(q)) ;
      return smax(smax(abs(q) - w, abs(z) - h, 0.09), smax(lo, hi, 0.05) * 0.8, 0.07);
    };
    const n = Math.ceil(len / 0.1), B0 = [9, 9], B1 = [-9, -9]; for (let i = -2; i <= n + 3; i++) { const a = a0 - len * i / n; [RR - w, RR + w].forEach(r => { const x = cos(a) * r, y = sin(a) * r; B0[0] = min(B0[0], x); B0[1] = min(B0[1], y); B1[0] = max(B1[0], x); B1[1] = max(B1[1], y); }); }
    const hi = lin(s[2]), lo = lin(s[3]), ed = lin(s[2]).lerp(new THREE.Color(1, 1, 1), 0.2);
    return net(f, [B0[0] - 0.06, B0[1] - 0.06, -0.18], [B1[0] + 0.06, B1[1] + 0.06, 0.18], 0.042, (C, ao, x, y, z) => { const q = abs(hypot(x, y) - RR); C.copy(lo).lerp(hi, cl(0.1 + ao * 0.95 - 0.35 * sst(0.2, 0.04, q) * (z > 0 ? 1 : 0), 0, 1)); C.lerp(ed, 0.6 * sst(0.2, 0.25, q) * sst(0.29, 0.26, q) * (z > 0.05 ? 1 : 0)); }, 0.09, 1.5);
  }
  /* خلية مصغرة: كرة أو فصان متخصران */
  function shell(a, b, k) { const e = LOW ? [22, 14] : [36, 24], g = new THREE.SphereGeometry(1, e[0], e[1]); g.rotateZ(PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), s = 1 - (k || 0) * Math.exp(-x * x / 0.06); p.setXYZ(i, x * a, p.getY(i) * b * s, p.getZ(i) * b * s); } g.computeVertexNormals(); return g; }
  const inner = (g, hi, lo) => { const o = g.clone(); o.applyMatrix4(new THREE.Matrix4().makeScale(0.95, 0.95, 0.95)); return tint(o, (C, ao, x, y, z) => C.copy(lin(hi)).lerp(lin(lo), 0.5 + 0.25 * noise(x * 3, y * 3, z * 3))); };
  const KS = { V3: V, seg: x => x };
  /* كروموسومات ومغزل خلية الانقسام المصغرة؛ bad: كروموسوم لم يرتبط بخيوطه */
  function mitosisGeo(a, b, bad) {
    const out = [], H = [[0xff5a86, 0x8a0f38], [0xffc04a, 0x8f4a08], [0xb99aff, 0x3f1fa0], [0xb4ea5a, 0x3f6f10]], Y = [0.62, 0.2, -0.22, -0.64], Z = [0.1, 0.32, -0.25, 0.1];
    H.forEach((h, k) => { const off = bad && k === 1; [1, -1].forEach(s => { const c = off ? [-0.5 * a, 0.42 * b, 0.45 * b] : [0, Y[k] * b, Z[k] * b], L = 0.19 * b, p = [-1, -0.5, 0, 0.5, 1].map(u => [c[0] + s * b * (0.045 + 0.13 * Math.pow(abs(u), 1.5)) + (off ? u * 0.05 : 0), c[1] + u * L, c[2] + 0.02 * u]); out.push(tint(U.tubeGeo(KS, p, 0.052 * b, t => (1 + 0.14 * sin(t * 44)) * sqrt(max(0.02, 1 - Math.pow(abs(2 * t - 1), 12))), LOW ? 18 : 40, LOW ? 6 : 9), two(h[0], h[1]), (x, y, z) => 0.7 + 0.3 * sin((y - c[1]) / L * 20))); }); });
    const F = (p, q, w, c) => out.push(tint(U.tubeGeo(KS, [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + w[0], (p[2] + q[2]) / 2 + w[1]], q], (c ? 0.022 : 0.0085) * b / 0.4, null, LOW ? 6 : 12, 4), C => C.copy(lin(c || 0xe6f0ff))));
    [1, -1].forEach(s => { const P = [s * 0.82 * a, 0, 0]; Y.forEach((y, k) => { if (bad && k === 1) { if (s < 0) return; F(P, [s * 0.3 * a, 0.3 * b, 0.3 * b], [0.04, 0.02], 0xff3b30); F(P, [s * 0.42 * a, 0.18 * b, 0.42 * b], [0.05, 0.05], 0xff3b30); return; } F(P, [s * 0.05 * b, y * b, Z[k] * b], [y * 0.09 * b, 0.02]); F(P, [s * 0.05 * b, (y - 0.05) * b, Z[k] * b], [y * 0.14 * b, 0.05]); }); });
    fib(LOW ? 6 : 9).forEach((p, i) => { const t = i / (LOW ? 6 : 9) * 2 * PI; out.push(tint(U.tubeGeo(KS, [[-0.82 * a, 0, 0], [-0.4 * a, cos(t) * 0.62 * b, sin(t) * 0.62 * b], [0.4 * a, cos(t) * 0.62 * b, sin(t) * 0.62 * b], [0.82 * a, 0, 0]], 0.014 * b, null, LOW ? 12 : 22, 4), C => C.copy(lin(0x9fc4f0)))); });
    const cg = centrioleGeo(); [1, -1].forEach(s => out.push(moved(cg.clone(), [s * 0.84 * a, 0, 0], [0, s < 0 ? PI : 0, 0], 0.52 * b))); cg.dispose(); return merge(out);
  }

  D('b22_7_3', {
    name: 'تنظيم دورة الخلية', chapter: 7, lesson: '7-3', sourcePage: 183,
    explode: { order: [], axis: [0, 0, 1], gap: 0.03, fixed: ['cyclin', 'cdk', 'signals', 'dna', 'spindle', 'checks', 'normal', 'cancer', 'apoptosis', 'hand', 'web'], out: { g1: [1, 0.25, 0], s: [0, -1, 0], g2: [-1, -0.2, 0], m: [-0.75, 0.75, 0], c: [-0.12, 1, 0] } },
    alt: 'مجسم لدورة الخلية على شكل حلقة من أسهم ملونة: G1 ثم S ثم G2 ثم الانقسام المتساوي M ثم انقسام السيتوبلازم C، وعلى كل مرحلة خلية تبين ما يحدث فيها. في الوسط بروتين حلقي مرتبط بإنزيم CDK يرسل الإشارات، وعلى الحلقة نقاط فحص. تتبع ذلك مشاهد للخلايا السرطانية ولموت الخلية المبرمج.'
  }, (K, B) => {
    const RI = ['ring'], sc = scenes(B, 'ring'), R = rand(503), T = (g, t, a, only, host) => tag(K, g, t, a, only, host);
    const pg1 = K.part(B, 'g1', 'طور النمو الأول G1', 184, 'من الطور البيني، وفيه ينشأ عن ارتباط البروتين الحلقي مع CDK إشارة لبدء دورة الخلية.', [1, 0, 0], 0.4), ps = K.part(B, 's', 'مرحلة البناء S', 184, 'من الطور البيني، وفيها يتضاعف DNA، وتضبطها نقطة سيطرة.', [0, -1, 0], 0.4), pg2 = K.part(B, 'g2', 'المرحلة G2', 184, 'من الطور البيني، وفيها نقطة سيطرة بعد تضاعف DNA.', [-1, 0, 0], 0.4);
    const pm = K.part(B, 'm', 'الانقسام المتساوي M', 184, 'فيه نقطة سيطرة في أثناء تكوين الخيوط المغزلية.', [-1, 1, 0], 0.4), pc = K.part(B, 'c', 'انقسام السيتوبلازم C', 184, 'قد توقف الدورة قبله إذا كشف عن خلل في الخيوط المغزلية.', [0, 1, 0], 0.4);
    const cyc = K.part(B, 'cyclin', 'البروتين الحلقي (السايكلين)', 183, 'يرتبط مع إنزيم CDK في الطور البيني والانقسام المتساوي لبدء النشاطات المختلفة في دورة الخلية.', [0, 0, 1], 0.4), cdk = K.part(B, 'cdk', 'الإنزيم المفسفر المعتمد على البروتين الحلقي CDK', 183, 'تسيطر مجموعات مختلفة منه ومن البروتين الحلقي على نشاطات متنوعة في مراحل مختلفة من الدورة.', [0, 0, 1], 0.4), sig = K.part(B, 'signals', 'الإشارات', 183, 'ترسلها المجموعة المكونة من البروتين الحلقي و CDK لبدء دورة الخلية وتضاعف DNA وبناء البروتين والانقسام النووي.', [0, 0, 1], 0.4);
    const chk = K.part(B, 'checks', 'نقاط الفحص', 183, 'تراقب حدوث الأخطاء المحتملة في دورة الخلية، وتستطيع إيقاف الدورة في حال حدوث خطأ ما.', [0, 0, 1], 0.4), dna = K.part(B, 'dna', 'تلف DNA', 184, 'تراقبه نقطة السيطرة الموجودة في نهاية المرحلة G1.', [0, 0, 1], 0.4), spi = K.part(B, 'spindle', 'خلل في الخيوط المغزلية', 184, 'إذا كشف عنه فقد يتم إيقاف الدورة قبل عملية انقسام السيتوبلازم.', [0, 0, 1], 0.4);
    const nor = K.part(B, 'normal', 'خلايا طبيعية', 184, 'تضغط عليها الخلايا السرطانية وتزاحمها، فيفقد النسيج وظيفته.', [0, 0, 1], 0.4), can = K.part(B, 'cancer', 'خلايا سرطانية', 184, 'شكلها غير طبيعي وغير منتظم، وتقضي وقتا أقل في الطور البيني، وتنمو وتنقسم بصورة غير منظمة.', [0, 0, 1], 0.4);
    const apo = K.part(B, 'apoptosis', 'موت الخلية المبرمج', 186, 'تنكمش الخلايا التي تمر به وتتقلص ضمن عملية منظمة، ويتم في جميع الخلايا الحيوانية والنباتية.', [0, 0, 1], 0.4), han = K.part(B, 'hand', 'يد الإنسان في أثناء نموها', 186, 'عندما تبدأ اليدان في النمو تحتل الخلايا الفراغات بين الأصابع.', [0, 0, 1], 0.4), web = K.part(B, 'web', 'النسيج بين الأصابع', 186, 'يمر بعملية الموت المبرمج طبيعيا، فلا يتكون في المخلوق المكتمل النمو.', [0, 0, 1], 0.4);

    /* ---------------- الحلقة وخلاياها ---------------- */
    const PT = [pg1, ps, pg2, pm, pc], GR = [], CZ = 0.47, cellAt = SEG.map(s => polar(s.mid, RR, CZ)), CL = [];
    SEG.forEach((s, i) => {
      const g = sc.add(PT[i], RI); GR.push(g); K.add(g, band(s), vcm(K, s[3], { r: 0.36 }));
      const c = new THREE.Group(); c.position.set(...cellAt[i]); c.rotation.set(0.3, 0, i > 2 ? (s.mid + 90) * PI / 180 : 0); g.add(c); CL.push(c);
      const sh = [[0.36, 0.36], [0.4, 0.4], [0.44, 0.42], [0.47, 0.4], [0.4, 0.245, 0.62]][i], G = shell(...sh);
      K.add(c, inner(G, [0x4fc4a4, 0x5a9cf2, 0x9b80ea, 0x4a86c8, 0xd99a4a][i], [0x0f4a40, 0x15336e, 0x33206e, 0x122a5a, 0x5a3208][i]), wallMat(K, s[3])); K.add(c, G, glass(K, 0xe6f6ff, 0.05, 1.0, 1.9)).renderOrder = 6;
      const ct = new THREE.Group(); c.add(ct); c.userData.ct = ct;
      if (i < 3) { const m = K.add(ct, nucleusGeo(true), vcm(K, 0x4a2bb0, { r: 0.38 })); m.scale.setScalar([0.21, 0.24, 0.25][i]); m.rotation.set(-0.25, -0.1, i);
        /* في S وG2 نسخة ثانية من DNA */
        if (i) { const q = [], r = rand(5 + i); for (let k = 0; k < 2; k++) { const p = []; let v = V(r() - 0.5, r() - 0.5, 0.3), d = V(1, 0, 0); for (let j = 0; j < 16; j++) { d.add(V(r() - 0.5, r() - 0.5, (r() - 0.5) * 0.6).multiplyScalar(1.6)).normalize(); v = v.clone().addScaledVector(d, 0.3); if (v.length() > 0.78) { v.setLength(0.78); d.addScaledVector(v, -1); } p.push([v.x, v.y, max(v.z, 0.05)]); } q.push(tint(U.tubeGeo(KS, p, 0.055, null, LOW ? 44 : 80, 5), C => C.copy(lin(0x5ff0e6)))); } K.add(m, merge(q), vcm(K, 0x1a7a74)); }
        if (i === 2) { const o = K.add(ct, centrioleGeo(), vcm(K, 0x8a6210)); o.position.set(-0.1, 0.33, 0.08); o.scale.setScalar(0.42); }
      } else if (i === 3) K.add(ct, mitosisGeo(0.45, 0.38), vcm(K, 0x4a3a5a, { r: 0.36 }));
      else [1, -1].forEach(q => { const m = K.add(ct, nucleusGeo(true), vcm(K, 0x4a2bb0, { r: 0.38 })); m.scale.setScalar(0.115); m.position.set(q * 0.22, 0, 0); m.rotation.set(-0.25, 0, q); });
    });

    /* ---------------- البروتين الحلقي وإنزيم CDK ---------------- */
    const F2 = lump([0.2, 0.3, 0], [0.31, 0.3, 0.3], 60, 0.07, 3), F3 = lump([0.24, -0.27, 0], [0.38, 0.35, 0.33], 76, 0.07, 8), Y1 = lump([-0.36, 0.05, 0.02], [0.38, 0.44, 0.33], 84, 0.07, 5);
    const cdF = (x, y, z) => smin(F2(x, y, z), F3(x, y, z), 0.12), ap = (f, g) => (x, y, z) => { const d = f(x, y, z); if (d > 0.12) return d; return max(d, (d - g(x, y, z)) * 0.5 + 0.008); };
    const gy = sc.add(cyc, RI), gk = sc.add(cdk, RI), yG = new THREE.Group(), kG = new THREE.Group(); gy.add(yG); gk.add(kG);
    K.add(yG, net(ap(Y1, cdF), [-0.85, -0.5, -0.45], [0.2, 0.6, 0.45], 0.04, two(0xf0860c, 0x642403), 0.1, 1.55), vcm(K, 0x5a2c04, { r: 0.38 })); K.add(kG, net(ap(cdF, Y1), [-0.35, -0.75, -0.45], [0.75, 0.72, 0.45], 0.04, two(0x1c9cc4, 0x062c4a), 0.1, 1.55), vcm(K, 0x07394a, { r: 0.38 }));
    /* إشارات تنطلق من المجموعة إلى المراحل */
    const TO = [[0, 40, 0], [1, 0, 1], [2, 0, 2], [3, 0, 3]].map(q => cellAt[q[0]]), nS = LOW ? 44 : 64, sP = Array.from({ length: nS }, (_, i) => ({ k: i % 4, o: R(), a: (R() - 0.5) * 0.5 })), iS = many(K, sc.add(sig, RI), new THREE.IcosahedronGeometry(1, 1), U.MM(K, 0xffe45c, { flatBump: true, r: 0.25, ei: 0.4 }), nS);

    /* ---------------- نقاط الفحص ---------------- */
    const CP = [SEG[0].a1 + 8, SEG[1].a1 + 14, SEG[2].a1 + 5, SEG[3].a1 + 3], hoop = (() => { const o = new THREE.TorusGeometry(1, 0.075, LOW ? 6 : 10, LOW ? 30 : 48), a = o.attributes.position; for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * 0.4, a.getY(i) * 0.255, a.getZ(i) * 0.42); o.computeVertexNormals(); const l = rcube([0.085, 0.05, 0.06], 0.045, 4, 0, 0); l.translate(0, 0.275, 0); return merge([o, l]); })(); tint(hoop, C => C.setRGB(1, 1, 1));
    const iC = many(K, sc.add(chk, RI), hoop, U.vc(K, { r: 0.28, m: 0.35, glow: 0x3a3a2a }), 4, () => 0xffffff); iC.userData.noOcclude = false; const okC = lin(0xf2c14a), noC = lin(0xff2a1f), hq = CP.map(d => { const t = d * PI / 180, m = new THREE.Matrix4().makeBasis(V(cos(t), sin(t), 0), V(0, 0, 1), V(sin(t), -cos(t), 0)); return new THREE.Quaternion().setFromRotationMatrix(m); });
    /* تلف DNA عند نقطة الفحص في نهاية G1 */
    const gd = sc.add(dna, RI), DG = (() => { const o = [], n = LOW ? 60 : 110, br = u => abs(u - 0.5), fr = (s, u0, u1) => { const p = []; for (let i = 0; i <= 14; i++) { const u = mix(u0, u1, i / 14), a = u * PI * 5 + s * PI * 0.8, w = sst(0.14, 0.03, br(u)); p.push([(u - 0.5) * 1.05, cos(a) * 0.15 + w * (s ? 0.09 : -0.06), sin(a) * 0.15]); } return tint(U.tubeGeo(KS, p, 0.034, t => sqrt(max(0.02, 1 - Math.pow(abs(2 * t - 1), 14))), n >> 1, LOW ? 6 : 9), (C, ao, x) => C.copy(lin(s ? 0x4aa6ff : 0x8fd0ff)).lerp(lin(0xff2a1f), sst(0.13, 0.05, abs(x)))); };
      [0, 1].forEach(s => { o.push(fr(s, 0, 0.455 - s * 0.03), fr(s, 0.545 + s * 0.02, 1)); }); const cs = [0xff7a59, 0xffd23c, 0x5fd17a, 0xc77dff]; for (let i = 0; i < 17; i++) { const u = (i + 0.5) / 17; if (br(u) < 0.07) continue; const a = u * PI * 5, b = a + PI * 0.8, y0 = cos(a) * 0.15, z0 = sin(a) * 0.15, y1 = cos(b) * 0.15, z1 = sin(b) * 0.15, x = (u - 0.5) * 1.05; [[y0, z0, cs[i % 4]], [y1, z1, cs[(i % 4) ^ 1]]].forEach(q => { const ym = (y0 + y1) / 2, zm = (z0 + z1) / 2, L = hypot(q[0] - ym, q[1] - zm), g = new THREE.CylinderGeometry(0.02, 0.02, L, 7); o.push(tint(moved(g, [x, (q[0] + ym) / 2, (q[1] + zm) / 2], K.alignY([0, q[0] - ym, q[1] - zm])), C => C.copy(lin(q[2])))); }); } return merge(o); })();
    const dm = K.add(gd, DG, vcm(K, 0x6a2a2a, { r: 0.32 })), dA = CP[0] + 24; dm.position.set(...polar(dA, RR, 0.42)); const bad = K.add(sc.add(spi, RI), defer(() => mitosisGeo(0.45, 0.38, true)), vcm(K, 0x5a2a2a, { r: 0.36 })); bad.position.copy(CL[3].position); bad.rotation.copy(CL[3].rotation);

    /* ---------------- السرطان ---------------- */
    const cellTop = (f, a, b, n0, n1, nr, lo, hi) => net(f, lo, hi, 0.075, (C, ao, x, y, z) => { C.copy(lin(b)).lerp(lin(a), cl(0.05 + ao + 0.06 * noise(x * 2, y * 2, z * 2), 0, 1)); const d = hypot((x - nr[0]) / nr[2], (y - nr[1]) / nr[3]) - 1 + 0.1 * noise(x, y, z); if (z > 0) C.lerp(lin(n1).lerp(lin(n0), cl(ao, 0, 1)), 0.92 * sst(0.1, -0.06, d)); }, 0.14, 1.35);
    const hexF = (x, y, z) => { let h = 0; for (let k = 0; k < 3; k++) { const a = k * PI / 3 + PI / 6; h = max(h, abs(x * cos(a) + y * sin(a))); } const nu = hypot(x, y, (z - 0.12) * 1.1) - 0.24; return smin(smax(h - 0.43, abs(z) - 0.17, 0.16), nu, 0.08); }, NG = defer(() => cellTop(hexF, 0xdf7f74, 0x7a262c, 0x6a34b8, 0x2a0c5a, [0, 0, 0.24, 0.24], [-0.6, -0.6, -0.3], [0.6, 0.6, 0.45]));
    const canF = (x, y, z) => smin(uni(0.2, ell(0, 0, 0, 0.42, 0.34, 0.3), ell(0.24, 0.16, 0.05, 0.24, 0.22, 0.22), ell(-0.25, -0.14, 0.02, 0.24, 0.2, 0.2), rc([0.1, -0.2, 0], [0.34, -0.42, -0.05], 0.12, 0.05), rc([-0.2, 0.2, 0], [-0.44, 0.38, -0.05], 0.12, 0.05))(x, y, z) + 0.035 * sin(x * 13 + 2 * sin(y * 9)) * sin(y * 12 + z * 11), ell(-0.02, 0.02, 0.16, 0.27, 0.22, 0.2)(x, y, z), 0.05), CG = defer(() => cellTop(canF, 0x9c2a68, 0x300828, 0x3a1268, 0x14042c, [-0.02, 0.02, 0.28, 0.23], [-0.65, -0.65, -0.45], [0.65, 0.65, 0.5]));
    const NP = []; for (let j = -4; j <= 4; j++) for (let i = -5; i <= 5; i++) { const x = (i + (j & 1 ? 0.5 : 0)) * 0.47, y = j * 0.41; if (Math.pow(abs(x) / 2.45, 3) + Math.pow(abs(y) / 1.72, 3) < 1) NP.push([x, y]); }
    const iN = many(K, sc.add(nor, ['cancer']), NG, vcm(K, 0x3a1614, { r: 0.46 }), NP.length), CP2 = fib(LOW ? 26 : 34).map((p, i) => { const k = sqrt((i + 0.5) / (LOW ? 26 : 34)), a = i * 2.39996; return { x: cos(a) * k * 0.98, y: sin(a) * k * 0.8, z: 0.12 + (1 - k * k) * 0.42, r: [0.5 * (R() - 0.5), 0.5 * (R() - 0.5), R() * 6], s: 0.42 + 0.22 * R(), o: k * 0.75 + 0.1 * R() }; }), iX = many(K, sc.add(can, ['cancer']), CG, vcm(K, 0x3a0a34, { r: 0.36 }), CP2.length);

    /* ---------------- موت الخلية المبرمج ---------------- */
    const gp = sc.add(apo, ['apoptosis']), AG = new THREE.IcosahedronGeometry(1, LOW ? 10 : 18), aP = AG.attributes.position, dir = new Float32Array(aP.array), BL = fib(17).map((p, i) => ({ p, h: 0.13 + 0.1 * ((i * 0.618) % 1), o: ((i * 0.38) % 1) * 0.35 })), bl = new Float32Array(aP.count), bo = new Float32Array(aP.count);
    tint(AG, (C, ao, x, y, z) => C.copy(lin(0x4aa0b8)).lerp(lin(0x103c54), 0.5 + 0.28 * noise(x, y, z))); loose(AG, 1.5, 1.5, 1.5);
    for (let i = 0; i < aP.count; i++) { let m = 0, o = 0; BL.forEach(b => { const d = 1 - (dir[i * 3] * b.p[0] + dir[i * 3 + 1] * b.p[1] + dir[i * 3 + 2] * b.p[2]), v = b.h * sst(0.085, 0.0, d); if (v > m) { m = v; o = b.o; } }); bl[i] = m; bo[i] = o; }
    const aw = K.add(gp, AG, wallMat(K, 0x103c54)), ag = K.add(gp, AG, glass(K, 0xd0f4ff, 0.06, 1.05, 1.8)), ghost = K.add(gp, new THREE.SphereGeometry(1.45, LOW ? 30 : 48, LOW ? 20 : 32), glass(K, 0xffffff, 0.0, 0.5, 3)); ag.renderOrder = 6; ghost.renderOrder = 7; [aw, ag, ghost].forEach(o => { o.frustumCulled = false; o.userData.noOcclude = true; });
    const an = K.add(gp, defer(() => nucleusGeo()), vcm(K, 0x4a2bb0, { r: 0.38 })), NB = fib(9).map((p, i) => ({ p, s: 0.13 + 0.07 * ((i * 0.618) % 1) })), iB = many(K, gp, tint(new THREE.IcosahedronGeometry(1, 2), two(0x9a7bff, 0x32158a), (x, y, z) => 0.7 + 0.3 * noise(x, y, z)), vcm(K, 0x32158a), NB.length);
    const mD = LOW ? 26 : 44, mdP = fib(mD), iD = many(K, gp, tint(moved(new THREE.IcosahedronGeometry(1, 1), [0, 0, 0], null, [1.7, 1, 1]), two(0xff9a55, 0xa03c14), (x, y) => 0.7 + 0.3 * y), vcm(K, 0x7a3410), mD);

    /* ---------------- اليد في أثناء نموها ---------------- */
    const FN = [[[-0.55, -0.62, 0.05], [-1.2, 0.02, 0.1], 0.2, 0.165], [[-0.45, 0, 0], [-0.78, 1.08, 0.02], 0.19, 0.165], [[-0.14, 0.08, 0], [-0.22, 1.4, 0.02], 0.19, 0.17], [[0.18, 0.05, 0], [0.32, 1.32, 0.02], 0.185, 0.165], [[0.46, -0.06, 0], [0.8, 0.98, 0.02], 0.17, 0.145]];
    const hG = defer(() => { const f = FN.map(q => { const c = rc(q[0], q[1], q[2], q[3], [1, 1, 0.9]), m = [0, 1, 2].map(i => mix(q[0][i], q[1][i], 0.56)), e = ell(q[1][0], q[1][1], q[1][2] - 0.01, q[3] * 1.0, q[3] * 1.06, q[3] * 0.94), k = ell(m[0], m[1], m[2], q[2] * 0.97, q[2] * 1.1, q[2] * 0.92); return uni(0.1, c, e, k); }), pm1 = uni(0.25, ell(0, -0.42, 0, 0.66, 0.58, 0.26), ell(-0.36, -0.62, 0.07, 0.3, 0.36, 0.2), rc([0.02, -0.8, 0], [0.04, -1.5, 0], 0.4, 0.34, [1, 1, 0.68]));
      const h = (x, y, z) => { let d = pm1(x, y, z); f.forEach(g => { d = smin(d, g(x, y, z), 0.13); }); return smax(d, -1.42 - y, 0.12); };
      return net(h, [-1.5, -1.55, -0.45], [1.1, 1.65, 0.45], 0.05, (C, ao, x, y, z) => { C.copy(lin(0x7a2f22)).lerp(lin(0xd98c6e), cl(0.02 + ao * 1.02 + 0.05 * noise(x, y, z), 0, 1)); }, 0.15, 1.5); });
    const gh = K.add(sc.add(han, ['hand']), hG, vcm(K, 0x3a1a12, { r: 0.55 })), WC = []; for (let w = 0; w < 4; w++) { const a = FN[w], b = FN[w + 1], nv = 9, nu = LOW ? 4 : 5; for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const t = (v + 0.5 * (u & 1)) / nv * (w ? 0.86 : 0.8) + (w ? 0.06 : 0.0), q = (u + 0.5) / nu; const p = [0, 1, 2].map(i => mix(mix(a[0][i], a[1][i], t), mix(b[0][i], b[1][i], t), q)); p[1] -= 0.14 * sin(q * PI) * t; WC.push({ p: [p[0] + 0.03 * (R() - 0.5), p[1] + 0.03 * (R() - 0.5), 0.05 * (R() - 0.3)], t, s: (0.104 + 0.024 * R()) * (w ? 0.9 + 0.35 * t : 0.8 + 0.7 * t), a: R() * 6 }); } }
    const iW = many(K, sc.add(web, ['hand']), defer(() => tint(K.organic(new THREE.SphereGeometry(1, LOW ? 9 : 16, LOW ? 7 : 11), 0.08, 2.2, 3), (C, ao, x, y, z) => C.copy(lin(0xc83a58)).lerp(lin(0x3a0c40), z > 0 ? 0.85 * sst(0.45, 0.32, hypot(x, y)) : 0))), vcm(K, 0x5a1a2a, { r: 0.4 }), WC.length); void gh;

    /* ---------------- التسميات ---------------- */
    let step = -1; const o = (d, r, z) => polar(d, r, z), only = (...a) => () => a.indexOf(step) >= 0;
    T(GR[0], 'طور النمو الأول G1', o(SEG[0].mid + 34, RR + 0.1, 0.1)); T(GR[1], 'مرحلة البناء S', o(SEG[1].mid - 24, RR + 0.12, 0.1)); T(GR[2], 'المرحلة G2', o(SEG[2].mid - 19, RR + 0.15, 0.1)); T(GR[3], 'الانقسام المتساوي M', [cellAt[3][0] - 0.2, cellAt[3][1] + 0.15, 0.78]); T(GR[4], 'انقسام السيتوبلازم C', [cellAt[4][0], cellAt[4][1] + 0.1, 0.66]);
    T(gy, 'البروتين الحلقي', [-0.5, 0.1, 0.3], null, yG); T(gk, 'إنزيم CDK', [0.3, 0.32, 0.36], null, kG); T(iS.parent, 'الإشارات', [0.72, 0.38, 0.2]);
    T(iC.parent, 'نقطة فحص', o(CP[0], RR + 0.3, 0.2)); T(iC.parent, 'نقطة فحص', o(CP[1], RR + 0.3, 0.2), only(3)); T(iC.parent, 'نقطة فحص', o(CP[2], RR + 0.3, 0.2), only(3)); T(iC.parent, 'نقطة فحص', o(CP[3], RR + 0.3, 0.2), only(3, 5));
    T(gd, 'تلف DNA', o(dA, RR, 0.5)); T(bad.parent, 'خلل في الخيوط المغزلية', (() => { const v = V(0.17, 0.13, 0.13).applyEuler(CL[3].rotation).add(CL[3].position); return [v.x, v.y, v.z]; })());
    T(iN.parent, 'خلايا طبيعية', [-1.9, 0.4, 0.25]); T(iX.parent, 'خلايا سرطانية', [0.3, 0.1, 0.65]); T(gp, 'خلية تنكمش وتتقلص', [0.45, 0.3, 0.7]); T(iW.parent, 'النسيج بين الأصابع', [0.05, 0.6, 0.12]); T(gh.parent, 'يد الإنسان', [0.05, -0.65, 0.33]);

    /* ================= الحركة والخطوات ================= */
    B.root.rotation.set(-0.28, 0.1, 0); const fr = framer(B), p = [0, 0, 0]; let last = null, t0 = 0;
    const pose = t => {
      const e = t - t0;
      if (sc.now === 'ring') {
        /* ارتباط البروتين الحلقي مع الإنزيم */
        const w = step === 1 ? (e / 7) % 1 : 0.5, ap1 = step === 1 ? 1 - sst(0.06, 0.4, w) * sst(1, 0.92, w) : 0.02 + 0.02 * sin(t * 1.1); yG.position.set(-0.45 * ap1, 0.1 * ap1, 0.05 * ap1); yG.rotation.set(0.05 * sin(t * 0.7), 0.5 * ap1, 0.5 * ap1); kG.position.set(0.4 * ap1, -0.05 * ap1, 0); kG.rotation.set(0.05 * sin(t * 0.7), -0.25 * ap1, 0);
        const go = step === 1 ? sst(0.42, 0.5, w) * sst(0.95, 0.88, w) : step === 4 || step === 5 ? 0 : 1; iS.visible = go > 0.01;
        if (iS.visible) sP.forEach((s, i) => { const u = (s.o + t * 0.22) % 1, q = TO[s.k], L = hypot(q[0], q[1]), a = Math.atan2(q[1], q[0]) + s.a * (1 - 0.6 * u) + 0.1 * sin(u * 5 + i), r = mix(0.5, L - 0.42, sst(0, 1, u)), k = step === 2 ? 1.25 : 0.95; U.setInst(iS, i, [cos(a) * r, sin(a) * r, 0.1 + 0.28 * sin(u * PI)], null, 0.032 * k * go * sst(0, 0.12, u) * sst(1, 0.85, u)); });
        CL.forEach((c, i) => { const s = 1 + 0.018 * sin(t * 1.3 + i * 1.3); c.scale.setScalar(s); c.userData.ct.rotation.z = i < 3 ? 0.12 * sin(t * 0.5 + i) : 0; });
        CL[3].userData.ct.visible = step !== 5; bad.visible = step === 5;
        CP.forEach((d, i) => { const hot = (step === 4 && i === 0) || (step === 5 && i === 3), pu = hot ? 1.04 + 0.05 * sin(t * 4) : step === 3 ? 1 + 0.07 * max(0, sin(t * 1.6 - i * PI / 2)) : 1; U.setInst(iC, i, polar(d, RR, 0.03), hq[i], pu); (hot ? noC : okC).toArray(iC.instanceColor.array, i * 3); }); iC.instanceColor.needsUpdate = true;
        dm.visible = step === 4; if (dm.visible) { const k = sst(0, 2.4, e), a = dA + 30 * (1 - k); dm.position.set(...polar(a, RR, 0.44)); dm.rotation.set(t * 0.35, 0, 0); dm.rotation.order = 'ZYX'; dm.rotation.z = (a - 90) * PI / 180; }
      } else if (sc.now === 'cancer') {
        const g = 0.25 + 0.75 * sst(0.2, 6, e);
        CP2.forEach((c, i) => { const k = sst(c.o * 0.9 - 0.12, c.o * 0.9 + 0.12, g); U.setInst(iX, i, [c.x * (0.55 + 0.45 * g), c.y * (0.55 + 0.45 * g), c.z * (0.5 + 0.5 * g)], [c.r[0], c.r[1], c.r[2] + 0.04 * sin(t * 0.8 + i)], max(1e-3, c.s * k * (1 + 0.02 * sin(t * 1.4 + i)) * 1.15)); });
        /* الكتلة تدفع الخلايا الطبيعية المجاورة وتضغطها */
        NP.forEach((q, i) => { const d = hypot(q[0] / 1.05, q[1] / 0.88) || 0.01, r = g * 1.0, nd = d < 1.9 ? sqrt(d * d * (1 - r * r * 0.27) + r * r * 0.98) : d, k = max(1, nd / d), sq = cl(1 - (nd - d) * 0.45, 0.45, 1), a = Math.atan2(q[1], q[0]); p[0] = q[0] * k; p[1] = q[1] * k; p[2] = -0.02; const hid = 1; U.setInst(iN, i, p, [0, 0, sq < 0.98 ? a : 0], hid === 1 ? [0.5 * sq, 0.5 * min(1.35, k), 0.52] : 1e-3); });
      } else if (sc.now === 'apoptosis') {
        const w = (e / 11) % 1, a = B.upd ? sst(0.08, 0.7, w) * sst(1, 0.96, w) : 0.75, Rr = mix(1.4, 0.8, a), A = aP.array;
        for (let i = 0; i < aP.count; i++) { const x = dir[i * 3], y = dir[i * 3 + 1], z = dir[i * 3 + 2], q = Rr * (1 + 0.012 * sin(x * 5 + t) * sin(y * 4 + z * 3)) + bl[i] * 1.25 * sst(bo[i], bo[i] + 0.5, a) * (1 + 0.1 * sin(t * 2 + bo[i] * 40)); A[i * 3] = x * q; A[i * 3 + 1] = y * q; A[i * 3 + 2] = z * q; }
        aP.needsUpdate = true; AG.computeVertexNormals(); const nk = sst(0.35, 0.75, a); an.scale.setScalar(max(1e-3, 0.58 * (1 - 0.35 * a) * (1 - sst(0.45, 0.72, a)))); an.visible = a < 0.71; an.rotation.set(-0.25, -0.2, 0.2 * sin(t * 0.3));
        NB.forEach((b, i) => U.setInst(iB, i, b.p.map(v => v * mix(0.14, 0.42, nk) * Rr / 0.85), null, max(1e-3, b.s * nk)));
        mdP.forEach((q, i) => { const r = (0.62 + 0.3 * ((i * 0.38) % 1)) * Rr * 0.9; U.setInst(iD, i, [q[0] * r, q[1] * r, q[2] * r], [i, i * 2, 0.2 * sin(t * 0.5 + i)], 0.058 * (1 - 0.25 * a)); });
      } else {
        const w = B.upd ? sst(0.2, 0.75, (e / 10) % 1) * sst(1, 0.95, (e / 10) % 1) : 0.45;
        WC.forEach((c, i) => { const k = 1 - sst(0, 0.32, w * 1.36 - (1 - c.t) * 0.95 - 0.05 * sin(c.a)); U.setInst(iW, i, [c.p[0], c.p[1] - 0.05 * (1 - k), c.p[2]], [0.2 * sin(c.a), 0.2 * cos(c.a), c.a], max(1e-3, c.s * k * (1 + 0.03 * sin(t * 1.5 + c.a)))); });
      }
    };
    const PH5 = ['g1', 's', 'g2', 'm', 'c'], RG = [...PH5, 'cyclin', 'cdk', 'signals', 'checks'], MAP = ['ring', 'ring', 'ring', 'ring', 'ring', 'ring', 'cancer', 'apoptosis', 'hand'];
    const NAMES = [[...PH5, 'cyclin', 'cdk'], ['cyclin', 'cdk', 'signals'], [...PH5, 'signals'], ['checks'], ['dna', 'checks', 'g1', 's'], ['spindle', 'checks', 'm', 'c'], ['normal', 'cancer'], ['apoptosis'], ['hand', 'web']];
    const cp0 = polar(CP[0] + 14, RR, 0.2), VIEW = { 1: [[0, 0, 0], 1.12], 4: [cp0, 1.0], 5: [polar(SEG[3].mid - 6, RR, 0.2), 0.82], 6: [[0, 0, 0], 2.15], 7: [[0, 0, 0], 1.75], 8: [[-0.1, 0.05, 0], 1.85] };
    const goTo = (i, act) => {
      step = i; act = act || 'all'; if (last !== null) t0 = last; sc.set(MAP[i] || (act !== 'all' ? sc.of(act) : 'ring'));
      const nn = i < 0 ? (sc.now === 'ring' ? [...PH5, 'cyclin', 'cdk', 'checks'] : [...NAMES[6], ...NAMES[7], ...NAMES[8]]) : NAMES[i]; B.parts.forEach(q => { q.userData.mute = nn.indexOf(q.userData.key) < 0 && q.userData.key !== act; }); sc.mute();
      const v = VIEW[i] || (LOW ? [[0, 0, 0], 2.05] : null); fr.go(v ? v[0] : null, v ? v[1] * (LOW ? 0.95 : 1) : 0);
      if (!B.upd || last === null) pose(t0 + 6);
    };
    K.idle(B, t => { last = t; pose(t); fr.tick(t); });
    B.root.userData.onActive7 = k => { if (step < 0) goTo(-1, k); };
    K.views(B, {
      xray: [...PH5],
      steps: [
        { caption: 'دورة الخلية: الطور البيني G1 ثم S ثم G2، يتبعه الانقسام المتساوي M ثم انقسام السيتوبلازم C. تتحكم فيها آلية تتضمن بروتينات وإنزيمات خاصة.', sourcePage: 183, parts: RG },
        { caption: 'يرتبط البروتين الحلقي (السايكلين) مع الإنزيم المفسفر CDK، فترسل إشارة لبدء عملية التكاثر الخلوي.', sourcePage: 183, parts: ['cyclin', 'cdk', 'signals'], hide: ['g1', 's', 'g2', 'm', 'c', 'checks'] },
        { caption: 'في G1 تبدأ الإشارة دورة الخلية، ثم تبدأ ارتباطات أخرى تضاعف DNA وبناء البروتين والانقسام النووي، وترسل المجموعة نفسها إشارة لإنهاء الدورة.', sourcePage: 184, parts: RG },
        { caption: 'نقاط فحص خاصة تراقب حدوث الأخطاء المحتملة في دورة الخلية، وتستطيع إيقاف الدورة في حال حدوث خطأ ما.', sourcePage: 183, parts: RG },
        { caption: 'نقطة السيطرة في نهاية G1 تراقب أي تلف في DNA، وقد توقف الدورة قبل دخولها مرحلة البناء S.', sourcePage: 184, parts: [...RG, 'dna'], show: ['dna'] },
        { caption: 'نقطة سيطرة في أثناء تكوين الخيوط المغزلية: إذا كشف عن خلل فيها فقد توقف الدورة قبل انقسام السيتوبلازم.', sourcePage: 184, parts: [...RG, 'spindle'], show: ['spindle'] },
        { caption: 'السرطان: نمو الخلايا وانقسامها بشكل غير منتظم. تضغط الخلايا السرطانية على الخلايا الطبيعية وتزاحمها، فيفقد النسيج وظيفته.', sourcePage: 184, parts: ['normal', 'cancer'] },
        { caption: 'موت الخلية المبرمج: تنكمش الخلية وتتقلص ضمن عملية منظمة. ويزيل خلايا تالفة قد تؤدي إلى حدوث السرطان.', sourcePage: 186, parts: ['apoptosis'] },
        { caption: 'مثال على الموت المبرمج: تحتل الخلايا الفراغات بين الأصابع في أثناء نمو اليد، ثم يموت هذا النسيج في الوقت الملائم.', sourcePage: 186, parts: ['hand', 'web'] }
      ],
      onStep: i => goTo(i)
    });
    goTo(-1);
  });
})();
