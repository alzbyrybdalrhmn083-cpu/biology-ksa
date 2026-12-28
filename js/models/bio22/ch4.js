/* =====================================================================
 * biology-ksa — js/models/bio22/ch4.js
 * مجسمات الفصل 4 من «الأحياء 2-2» (الجهاز الهضمي والتغذية وجهاز الغدد الصم)
 *   b22_4_1  القناة الهضمية وملحقاتها (الأشكال 4-1 إلى 4-4، ص 94–97) والخملات المعوية (الشكل 4-6، ص 99)
 *   b22_4_2  الهرم الغذائي الجديد (الشكل 4-10، ص 104) ونواتج هضم المغذيات (ص 102–103)
 *   b22_4_3  خريطة الغدد الصم (الشكل 4-15، ص 110) وآلية عمل الهرمونات (ص 108–109) وتفاصيل الغدد (ص 111–115)
 * كل اسم وتعليق من نص الكتاب مع صفحته. يحمل كسولا عبر registry.js.
 * في كل مجسم موضوع رئيس يملأ الصفحة، ومشاهد أخرى تحل محله في خطواتها (scenes) أو عند اختيار جزء منها من القائمة.
 * الحركات تحسبها البطاقة الرسومية: دوال إزاحة وتوهج تضاف إلى خامات العدة (hook) بمتغيرات مشتركة.
 * ===================================================================== */
(function () {
  'use strict';
  const D = window.BioModels21.define, U = window.BioModels22, THREE = window.THREE, S3 = window.BioStage3D;
  const LOW = U.LOW, { abs, min, max, sqrt, hypot, sin, cos, exp, PI } = Math;
  const { cl, sst, ell, rc, shaft, smin, smax, uni, net, geom, lin, tint, section, framer, mix, ease } = U;

  /* ================= أدوات الفصل ================= */
  /* إضافة إزاحة رؤوس وتوهج إلى خامة العدة؛ المتغيرات u مشتركة بين خامات المشهد فتتحرك أجزاؤه معا */
  function hook(m, u, o) {
    m.onBeforeCompile = s => {
      Object.keys(u).forEach(k => { s.uniforms[k] = u[k]; });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + o.decl + '\nvarying vec3 vQ;' + (o.vdecl || ''))
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (o.normal || ''))
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = transformed;\n' + (o.vert || ''));
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + o.decl + '\nvarying vec3 vQ;' + (o.fdecl || ''))
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (o.frag || ''));
    };
    m.customProgramCacheKey = () => 'ch4' + (o.decl + o.vert + o.normal + o.frag + o.vdecl);
    return m;
  }
  /* تقسيم سطح واحد متصل إلى أجزاء ملونة ومسماة بلا فجوات عند الحدود: fn(مركز المثلث) → رقم الجزء */
  function split(g, fn, n) {
    const p = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, ix = g.index.array, out = [];
    for (let i = 0; i < n; i++) out.push({ P: [], N: [], C: [], I: [], m: new Map() });
    for (let i = 0; i < ix.length; i += 3) {
      const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, o = out[fn((p[a] + p[b] + p[c]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3, (p[a + 2] + p[b + 2] + p[c + 2]) / 3)];
      for (let j = 0; j < 3; j++) { const v = ix[i + j]; let q = o.m.get(v); if (q === undefined) { q = o.P.length / 3; o.m.set(v, q); for (let e = 0; e < 3; e++) { o.P.push(p[v * 3 + e]); o.N.push(N[v * 3 + e]); o.C.push(C[v * 3 + e]); } } o.I.push(q); }
    }
    g.dispose(); return out.map(o => geom(o.P, o.N, o.C, o.I));
  }
  /* مشاهد تتبادل الموضع نفسه: كل مجموعة تسجل باسم مشهدها، والمخفية تصغر إلى نقطة فلا تدخل في صندوق المجسم */
  function scenes(B, first) {
    const list = [];
    let now = '';
    const set = name => {
      if (name === now) return; now = name;
      list.forEach(q => {
        const on = q.s.indexOf(name) >= 0, k = q.k && q.k[name];
        q.g.scale.setScalar(on ? (k ? k[0] : 1) : 1e-3); q.g.position.set(0, 0, 0); if (on && k) q.g.position.set(k[1], k[2], k[3] || 0);
        q.g.traverse(o => { if (o.isMesh && !o.userData.calloutLine && !o.userData.pin) o.visible = on; });
        const p = q.g.parent; p.userData.sceneOff = !on && !list.some(r => r !== q && r.g.parent === p && r.s.indexOf(name) >= 0);
      });
      B.root.updateMatrixWorld(true);
    };
    return {
      add(p, s, k) { const g = new THREE.Group(); p.add(g); list.push({ g, s, k }); return g; },
      set, pick: (key, s) => list.find(q => q.g.parent.userData.key === key && q.s.indexOf(s) >= 0).g, home: () => set(first), get now() { return now; }, of: key => { const q = list.find(r => r.g.parent.userData.key === key); return q ? (q.s.indexOf(first) >= 0 ? first : q.s[0]) : first; },
      /* تسكت تسميات المشاهد المخفية والأجزاء خارج الخطوة المقربة */
      mute(st) { B.parts.forEach(p => { p.userData.labelOff = !!p.userData.sceneOff || !!p.userData.mute || (!!st && st.parts.indexOf(p.userData.key) < 0); }); list.forEach(q => { if (q.g.userData.tag) q.g.userData.tag.userData.labelOff = q.s.indexOf(now) < 0 || q.g.parent.userData.labelOff; }); }
    };
  }
  /* اختيار جزء من القائمة يظهر مشهده (مستمع واحد للملف كله) */
  if (window.BioKSA && window.BioKSA.on) window.BioKSA.on('model:state', s => { const m = S3.state && S3.state.model, f = m && m.root.userData.onActive; if (f) f(s.activePart || 'all'); });
  /* تسمية بنقطة تثبيت محددة تماما: مثلث خفي عند النقطة (يصلح للمشاهد المخفية وقت البناء) */
  function tag(K, g, text, at, pos, own) {
    /* own: للجزء تسمية في أكثر من مشهد، فتحمل كل تسمية مفتاحه وتسكت وحدها */
    const c = new THREE.Group(), q = new THREE.OctahedronGeometry(0.004, 0); q.translate(at[0], at[1], at[2]); g.add(c);
    const src = (() => { let m = null; g.parent.traverse(o => { if (!m && o.isMesh && !o.userData.calloutLine) m = o; }); return m; })();
    const d = new THREE.Mesh(q, src.material); d.visible = false; d.userData.pin = true; c.add(d); K.lab(c, text, at, pos);
    if (own) { c.userData.key = g.parent.userData.key; c.userData.mats = []; g.userData.tag = c; }
  }
  /* مصفوفة نقاط متساوية المسافة على منحنى ناعم */
  const curve = (p, closed) => new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(q[0], q[1], q[2] || 0)), !!closed, 'centripetal');
  /* حقل مسافة لأنبوب على منحنى: قطع مخروطية متتابعة، r رقم أو دالة t */
  const pipe = (pts, r, n) => {
    const c = curve(pts).getPoints(n || pts.length * 3), R = t => typeof r === 'function' ? r(t) : r, m = c.length - 1, S = new Float64Array(m * 9), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < m; i++) { const a = c[i], b = c[i + 1], x = b.x - a.x, y = b.y - a.y, z = b.z - a.z; S.set([a.x, a.y, a.z, x, y, z, 1 / (x * x + y * y + z * z || 1e-9), R(i / m), R((i + 1) / m) - R(i / m)], i * 9); }
    c.forEach((q, i) => ['x', 'y', 'z'].forEach((a, j) => { lo[j] = min(lo[j], q[a] - R(i / m)); hi[j] = max(hi[j], q[a] + R(i / m)); }));
    const [x0, y0, z0] = lo, [x1, y1, z1] = hi, M = S.length;
    /* خارج صندوق الأنبوب بمسافة كافية تكفي مسافة الصندوق (تسريع) */
    return (x, y, z) => {
      const a = x < x0 ? x0 - x : x > x1 ? x - x1 : 0, b = y < y0 ? y0 - y : y > y1 ? y - y1 : 0, e = z < z0 ? z0 - z : z > z1 ? z - z1 : 0, q = a * a + b * b + e * e; if (q > 0.0484) return sqrt(q) + 0.02;
      let d = 1e9, lim = 1e9; for (let i = 0; i < M; i += 9) {
        let px = x - S[i], py = y - S[i + 1], pz = z - S[i + 2], h = (px * S[i + 3] + py * S[i + 4] + pz * S[i + 5]) * S[i + 6]; h = h < 0 ? 0 : h > 1 ? 1 : h;
        px -= S[i + 3] * h; py -= S[i + 4] * h; pz -= S[i + 5] * h; const l = px * px + py * py + pz * pz; if (l > lim) continue;
        const v = sqrt(l) - S[i + 7] - S[i + 8] * h; if (v < d) { d = v; lim = (v + 0.25) * (v + 0.25); if (v < -0.25) lim = 0; }
      } return d; };
  };
  /* خلية دم حمراء: قرص مقعر الوجهين */
  const rbc = K => { const g = new THREE.LatheGeometry([[0.001, 0.12], [0.35, 0.16], [0.7, 0.3], [0.93, 0.2], [1, 0], [0.93, -0.2], [0.7, -0.3], [0.35, -0.16], [0.001, -0.12]].reverse().map(p => new THREE.Vector2(p[0], p[1])), LOW ? 9 : 14); g.computeVertexNormals(); return g; };

  /* أنبوب عضوي على منحنى: r(t, a) نصف القطر عند الموضع t والزاوية a، وtone(C, ao, x, y, z, t, a)؛ uv.x يحمل t لموجات الحركة الدودية */
  function limb(K, pts, r, n, m, tone, o) {
    o = o || {}; n = K.seg(n); m = K.seg(m);
    const cu = pts.getPointAt ? pts : curve(pts), F = cu.computeFrenetFrames(n, false), P = [], N = [], C = [], T = [], I = [], w = m + 1, k = new THREE.Color(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const flat2 = o.flat || 1;
    for (let i = 0; i <= n; i++) { const t = i / n, p = cu.getPointAt(t); for (let j = 0; j <= m; j++) { const an = (j % m) / m * 2 * PI, q = r(t, an), x = cos(an) * q, y = sin(an) * q; P.push(p.x + F.normals[i].x * x + F.binormals[i].x * y, p.y + F.normals[i].y * x + F.binormals[i].y * y, p.z + (F.normals[i].z * x + F.binormals[i].z * y) * flat2); T.push(t, j / m); } }
    const at = (v, i, j) => { const q = (i * w + ((j % m) + m) % m) * 3; return v.set(P[q], P[q + 1], P[q + 2]); };
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      at(a, min(n, i + 1), j).sub(at(b, max(0, i - 1), j)); at(b, i, j + 1).sub(at(c, i, j - 1)); a.cross(b).normalize().negate(); if (a.lengthSq() < 0.5) a.copy(F.tangents[i]).multiplyScalar(i ? 1 : -1);
      const q = (i * w + j) * 3, t = i / n, an = (j % m) / m * 2 * PI; N.push(a.x, a.y, a.z); tone(k, o.ao ? o.ao(P[q], P[q + 1], P[q + 2], a, t) : 0.85, P[q], P[q + 1], P[q + 2], t, an); C.push(k.r, k.g, k.b);
      if (i < n && j < m) { const s = i * w + j; I.push(s, s + 1, s + w, s + w, s + 1, s + w + 1); }
    }
    const g = geom(P, N, C, I); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(T), 2)); return g;
  }
  /* لون بين غامق وفاتح بحسب الإضاءة المخبوزة مع تبقع غير منتظم */
  const skin = (hi, lo, o) => { const a = lin(hi), b = lin(lo), f = o && o.f || 9, w = o && o.w !== undefined ? o.w : 0.14; return (C, ao, x, y, z) => { const n = sin(x * f + 2.1 * sin(y * f * 0.7 + z * 3)) * sin(y * f * 0.9 + 1.7 * sin(z * f * 0.8 + x * 2)); C.copy(b).lerp(a, cl(0.12 + 0.95 * Math.pow(ao, 1.25) + w * n, 0, 1)); }; };
  /* زجاج محايد: شفاف في الوسط وظاهر عند الحواف، ويتلاشى أسفل المستوى fy[0] وأعلى fy[1] عند الحاجة */
  function glass(K, col, o) {
    o = o || {}; const m = U.MM(K, col, { flatBump: true, r: 0.35, ei: 0.25, op: 0.96, m: 0 }); m.depthWrite = false; const fy = o.fy || [-99, -98], fz = o.fz || [98, 99];
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY4;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY4 = position.y;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY4;').replace('#include <tonemapping_fragment>', 'float fr4 = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), ' + (o.p || 2.2).toFixed(2) + ');\ngl_FragColor.a *= mix(' + (o.lo || 0.06).toFixed(3) + ', ' + (o.hi || 0.7).toFixed(3) + ', fr4) * smoothstep(' + fy[0].toFixed(3) + ', ' + fy[1].toFixed(3) + ', vY4) * (1.0 - smoothstep(' + fz[0].toFixed(3) + ', ' + fz[1].toFixed(3) + ', vY4));\n#include <tonemapping_fragment>');
    };
    m.customProgramCacheKey = () => 'ch4glass' + JSON.stringify([o.p, o.lo, o.hi, fy, fz]); return m;
  }
  /* غلاف زجاجي لا يلقي ظلا ولا يحجب التسميات */
  const shell = (K, g, geo, m) => { const q = K.add(g, geo, m); q.userData.noOcclude = true; q.renderOrder = 3; Object.defineProperty(q, 'castShadow', { get: () => false, set: () => { } }); return q; };
  /* كرة مزاحة الرؤوس قليلا (قطيرات وحبيبات) */
  const bead = (n, amp) => { const g = new THREE.SphereGeometry(1, LOW ? max(6, n - 3) : n, LOW ? max(5, n - 5) : n - 2), a = g.attributes.position; if (amp) { for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = 1 + amp * sin(x * 4 + y * 3) * sin(y * 5 - z * 4); a.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); } return g; };
  /* مجموعة حبيبات متحركة باستدعاء رسم واحد */
  const swarm = (K, g, n, geo, col, o) => { geo.scale(0.05, 0.05, 0.05); const im = K.inst(g, geo, U.MM(K, col, Object.assign({ flatBump: true, r: 0.28, ei: 0.18 }, o || {})), Array.from({ length: n }, () => ({ p: [0, 0, 0], s: 1e-3 }))); im.frustumCulled = false; im.userData.noOcclude = true; return im; };
  /* هندسة الحبيبات مصغرة كي لا توسع صندوق المجسم، والمقياس يعوض ذلك */
  const place = (im, i, p, r, s) => U.setInst(im, i, p, r, Array.isArray(s) ? s.map(v => v * 20) : s * 20);
  const apart = () => { const m = S3.state && S3.state.model; return !!(m && m.ex && m.ex.target > 0.5); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z || 0);

  /* =================================================================
   * 4-1 الجهاز الهضمي: القناة الهضمية كاملة داخل غلاف زجاجي محايد، والرأس جانبي كما في الشكل 4-1
   * ================================================================= */
  const GUT = (() => {
    /* مسار الأمعاء الدقيقة: حبل متلاصق لا يتقاطع (حسب مسبقا بالتنافر)، بالمئات من الوحدة */
    const SI = '20,-84,-6;23,-94,-10;19,-95,-12;10,-95,-12;5,-95,-12;-6,-92,-12;-7,-90,-12;-3,-79,-12;6,-79,-12;7,-79,-12;17,-77,-12;33,-81,-10;35,-90,-1;25,-95,9;10,-94,8;-3,-89,4;-11,-79,2;-12,-79,1;-19,-79,-9;-19,-79,-12;-31,-81,-12;-33,-88,-10;-24,-95,-4;-11,-103,-1;4,-111,1;18,-120,1;31,-130,1;42,-140,-1;45,-146,-8;39,-149,-12;33,-151,-12;23,-152,-12;20,-152,-12;16,-142,-7;4,-138,-4;-10,-139,0;-23,-138,1;-35,-135,3;-42,-126,2;-52,-120,-2;-57,-112,-4;-57,-109,4;-57,-107,8;-57,-107,19;-52,-103,19;-53,-94,17;-50,-90,18;-45,-86,17;-41,-84,12;-38,-83,10;-30,-81,4;-27,-80,4;-23,-79,16;-21,-79,18;-14,-85,20;-8,-84,20;-4,-78,19;5,-79,19;7,-79,19;8,-78,8;14,-79,7;18,-79,7;23,-79,17;25,-80,18;34,-81,13;38,-83,13;45,-86,12;50,-90,12;54,-96,12;56,-103,18;57,-108,19;57,-116,19;44,-118,20;30,-119,21;14,-119,22;-2,-120,22;-19,-121,22;-34,-123,21;-46,-128,20;-50,-137,19;-46,-145,18;-41,-148,18;-35,-150,18;-29,-152,15;-25,-152,14;-16,-153,9;-12,-153,19;-11,-149,20;-1,-140,22;13,-138,22;26,-138,21;39,-138,20;47,-145,14;40,-149,13;36,-150,10;29,-152,7;24,-152,7;19,-153,14;15,-153,14;6,-154,19;3,-154,18;1,-153,5;1,-153,2;4,-154,-8;4,-153,-12;-7,-153,-12;-11,-153,-12;-18,-153,-7;-24,-152,-7;-30,-152,-7;-36,-150,-6;-41,-148,-5;-47,-145,-3;-51,-141,-1;-55,-136,3;-60,-132,6'.split(';').map(s => s.split(',').map(v => v / 100));
    const st = [[0.34, 0.16, -0.04, 0.165], [0.46, 0.02, 0.0, 0.205], [0.46, -0.16, 0.03, 0.2], [0.34, -0.33, 0.06, 0.155], [0.14, -0.4, 0.05, 0.105], [0.0, -0.39, 0.02, 0.07]];
    const stO = uni(0.12, shaft(st), rc([0.13, 0.24, -0.06], [0.3, 0.08, -0.03], 0.05, 0.09));
    const DU = [[-0.02, -0.39, 0.02], [-0.16, -0.36, 0], [-0.3, -0.42, -0.04], [-0.36, -0.58, -0.08], [-0.32, -0.75, -0.1], [-0.16, -0.83, -0.12], [0.04, -0.82, -0.1], [0.2, -0.84, -0.06]];
    const CO = [[-0.72, -1.46, 0.04], [-0.74, -1.3, 0.05], [-0.76, -1.0, 0.03], [-0.74, -0.66, 0.02], [-0.62, -0.52, 0.1], [-0.36, -0.62, 0.22], [0, -0.68, 0.26], [0.36, -0.6, 0.2], [0.64, -0.42, 0.06], [0.76, -0.56, -0.02], [0.78, -0.95, 0], [0.76, -1.3, 0.02], [0.6, -1.56, 0.08], [0.36, -1.62, 0.12], [0.16, -1.7, 0.06], [0.04, -1.68, -0.02]];
    const RE = [[0.04, -1.68, -0.02], [-0.01, -1.76, -0.06], [0.01, -1.88, -0.06], [0.0, -2.0, -0.02], [0.0, -2.08, 0]];
    const ES = [[0.09, 1.0, 0], [0.08, 0.8, -0.02], [0.05, 0.55, -0.05], [0.03, 0.36, -0.07], [0.12, 0.24, -0.06], [0.2, 0.15, -0.05]];
    return { SI, st, stO, DU, CO, RE, ES };
  })();
  const EX1 = { order: [], axis: [0, 0, 1], gap: 0.03, fixed: ['small', 'body', 'throat', 'epig', 'cardiac', 'pyloric', 'pepsin', 'muscle', 'food', 'bileduct', 'panduct', 'villi', 'caps', 'lacteal', 'artery', 'vein', 'nutri', 'teeth', 'tongue', 'glands'],
    out: { eso: [0, 1, 0], stomach: [1, 0.3, 0], liver: [-1, 0.3, 0], gall: [-1, 0, 0], pancreas: [1, 0, 0], colon: [0, -1, 0], rectum: [0, -1, 0], appendix: [-1, -0.4, 0] } };

  D('b22_4_1', {
    name: 'الجهاز الهضمي والخملات المعوية', chapter: 4, lesson: '4-1', sourcePage: 95, explode: EX1,
    alt: 'مجسم للجهاز الهضمي كاملا داخل جسم زجاجي محايد: الفم واللسان والأسنان والغدد اللعابية والبلعوم والمريء والمعدة والأمعاء الدقيقة والغليظة، والأعضاء الملحقة: الكبد والحوصلة الصفراوية والبنكرياس، ثم مشاهد مقربة للحركة الدودية والمعدة المفتوحة والخملات المعوية.'
  }, (K, B) => {
    const G = GUT, sc = scenes(B, 'tract'), R = K.rng(4), M = o => U.vc(K, Object.assign({ r: 0.4, m: 0.02 }, o || {}));
    /* مقاييس المشاهد: تكبير الأعضاء نفسها في موضع المجسم */
    const kM = { mouth: [2.55, 0.32, -2.85, 0] }, kA = { acc: [1.75, 0.22, 0.42, 0] }, kS = { stom: [2.65, -0.62, 0.0, 0] };
    const u = { uT: { value: 0 }, uB: { value: -1 }, uG: { value: 0 } }, DECL = 'uniform float uT, uB, uG;';
    /* موجة دودية على طول الأنبوب: amp سعتها وk عدد الموجات */
    const wave = (m, amp, k) => hook(m, u, { decl: DECL, vert: 'transformed -= objectNormal * ' + amp.toFixed(4) + ' * pow(max(0.0, sin(uv.x * ' + k.toFixed(1) + ' - uT * 1.5)), 6.0);' });

    /* ---- الغلاف الزجاجي: رأس جانبي وجذع محايد بلا تفاصيل ---- */
    const bodyF = uni(0.07, uni(0.15, uni(0.1, ell(0.14, 1.46, 0, 0.42, 0.37, 0.31), ell(-0.08, 1.2, 0, 0.3, 0.3, 0.23)), rc([0.14, 1.2, 0], [0.08, 0.72, -0.02], 0.2, 0.22), rc([-0.6, 0.42, -0.03], [0.6, 0.42, -0.03], 0.2, 0.2), ell(0, 0.0, 0, 0.93, 0.78, 0.42), ell(0, -1.0, 0, 0.95, 0.95, 0.42), ell(0, -1.6, 0, 0.98, 0.6, 0.42)), rc([-0.33, 1.4, 0], [-0.47, 1.235, 0], 0.045, 0.058), rc([-0.36, 1.16, 0], [-0.43, 1.135, 0], 0.05, 0.034), rc([-0.36, 1.06, 0], [-0.42, 1.075, 0], 0.05, 0.03), ell(-0.35, 0.965, 0, 0.09, 0.07, 0.1));
    const bd = K.part(B, 'body', 'القناة الهضمية', 94, 'أنبوب طويل ينتقل فيه الغذاء، يقطع الطعام ويحلله إلى مواد مغذية يسهل امتصاصها، ثم يتخلص من المواد التي لا يمكن هضمها.', [0, 0, 1], 0.4);
    const bdG = sc.add(bd, ['tract', 'mouth'], kM), white = C => C.setRGB(1, 1, 1);
    shell(K, bdG, net(bodyF, [-0.62, 0.6, -0.42], [0.62, 1.92, 0.42], 0.05, white, 0.2, 1.5), glass(K, 0x5b87a3, { fy: [0.64, 0.74], lo: 0.05, hi: 0.95, p: 2.0 }));
    shell(K, bdG, net(bodyF, [-1.15, -2.15, -0.52], [1.15, 0.8, 0.52], 0.092, white, 0.2, 1.4), glass(K, 0x5b87a3, { fy: [-2.12, -1.5], fz: [0.64, 0.74], lo: 0.05, hi: 0.95, p: 2.0 }));

    /* ---- الفم والبلعوم: تجويف مفتوح من جهة الناظر ---- */
    const oral = uni(0.05, ell(-0.17, 1.1, 0, 0.22, 0.115, 0.15), ell(-0.36, 1.1, 0, 0.06, 0.03, 0.09)), phar = shaft([[0.06, 1.3, 0, 0.055], [0.1, 1.16, 0, 0.066], [0.1, 1.02, 0, 0.062], [0.09, 0.94, 0, 0.05]]), cav = uni(0.05, oral, phar);
    const TR = [[0.0, 1.0, 0], [-0.045, 0.9, 0], [-0.06, 0.74, 0.01], [-0.06, 0.4, 0.02]], trI = shaft(curve(TR).getPoints(4).map(p => [p.x, p.y, p.z, 0.05]));
    const thT = (C, ao, x, y, z) => { const c = cav(x, y, z), t = trI(x, y, z); if (min(c, t) < 0.012) C.copy(lin(0x7c2630)).lerp(lin(0xe58a8c), cl(ao * 1.05, 0, 1)); else if (z > -0.012) C.copy(lin(0xf2b9a8)).lerp(lin(0xd98b80), 0.4 + 0.3 * sin(x * 60 + y * 40)); else C.copy(lin(0x8c4b48)).lerp(lin(0xd99c90), cl(ao, 0, 1)); };
    const thF = (x, y, z) => { const a = min(cav(x, y, z) - 0.05, y < 1.0 ? trI(x, y, z) - 0.03 : 9); if (a > 0.2) return a; return smax(smax(smin(cav(x, y, z) - 0.045, trI(x, y, z) - 0.026, 0.03), -min(cav(x, y, z), max(trI(x, y, z), y - 0.985, 0.9 - y)), 0.012), max(min(z, max(y - 0.87, x - 0.03, trI(x, y, z) - 0.05)), 0.42 - y, -0.4 - x), 0.012); };
    const th = K.part(B, 'throat', 'البلعوم', 94, 'ينتقل الطعام عبره من الفم إلى المريء.', [0, 0, 1], 0.4), thG = sc.add(th, ['tract', 'mouth'], kM);
    K.add(thG, net(thF, [-0.48, 0.38, -0.24], [0.22, 1.42, 0.06], 0.021, thT, 0.07, 1.6), M());
    /* اللسان */
    const tgF = uni(0.05, ell(-0.2, 1.045, 0, 0.17, 0.05, 0.1), rc([-0.1, 1.05, 0], [-0.045, 0.985, 0], 0.07, 0.035, [1, 1, 1.25]), ell(-0.33, 1.06, 0, 0.055, 0.026, 0.07));
    const tg = K.part(B, 'tongue', 'اللسان', 94, 'يدفع الطعام بحركته إلى الجزء العلوي من المريء.', [0, 0, 1], 0.4), tgG = sc.add(tg, ['tract', 'mouth'], kM), rough = (x, y, z) => LOW ? 0 : 0.0022 * sin(x * 130 + 3 * sin(z * 50)) * sin(z * 140 + 2 * sin(x * 60));
    K.add(tgG, net((x, y, z) => { const d = tgF(x, y, z); return d > 0.1 ? d : smax(d - rough(x, y, z), 0.012 - hypot(z * 1.4, (y - 1.108) * 0.8), 0.03); }, [-0.42, 0.9, -0.16], [0.08, 1.16, 0.16], 0.0145, skin(0xe8788a, 0x8a2c40, { f: 60, w: 0.1 }), 0.05, 1.7), M({ r: 0.36 }));
    /* الأسنان: صفان مقوسان، قواطع في الأمام وأضراس في الخلف */
    const te = K.part(B, 'teeth', 'الأسنان', 94, 'تمضغ الطعام وتقطعه قطعا صغيرة، ويبدأ بذلك الهضم الميكانيكي في الفم.', [0, 0, 1], 0.4), teG = sc.add(te, ['tract', 'mouth'], kM), tl = [];
    const tooth = (w, h, d, mol) => { const g = new THREE.SphereGeometry(1, LOW ? 8 : 12, LOW ? 7 : 10), a = g.attributes.position; for (let i = 0; i < a.count; i++) { let x = a.getX(i), y = a.getY(i), z = a.getZ(i); const e = (v, p) => Math.sign(v) * Math.pow(abs(v), p), k = y > 0 ? 1 - 0.28 * y : 1; x = e(x, 0.62) * k; z = e(z, 0.62) * k; y = e(y, 0.7); if (mol && y < -0.4) y += 0.2 * cos(x * 3.6) * cos(z * 3.6) - 0.1; a.setXYZ(i, x * w, y * h, z * d); } g.computeVertexNormals(); return g; };
    const ivory = (C, ao, x, y) => C.copy(lin(0xd9c49a)).lerp(lin(0xfffaf0), cl(ao, 0, 1));
    [1, -1].forEach(s => { for (let i = 0; i < 8; i++) for (let q = 0; q < (i < 3 ? 2 : 1); q++) { const an = (q ? 1 : -1) * (0.1 + i * 0.19 + (i > 4 ? (i - 4) * 0.05 : 0)), mol = i > 3, w = mol ? 0.027 : i === 2 ? 0.016 : 0.0165, h = mol ? 0.026 : i === 2 ? 0.034 : 0.031, d = mol ? 0.024 : 0.011, rx = (s > 0 ? 0.21 : 0.195), px = -0.15 - rx * cos(an * 0.95), pz = 0.13 * sin(an * 1.02), py = s > 0 ? 1.146 + (mol ? 0.004 : 0) : 1.066;
      const g = tooth(w, h, d, mol); if (s < 0) g.rotateX(PI); g.rotateY(PI / 2 - an * 1.05); g.translate(px, py, pz); tl.push(tint(g, ivory, (x, y) => 0.35 + 0.75 * cl((s > 0 ? 1.175 - y : y - 1.035) / 0.05, 0, 1))); } });
    K.add(teG, U.merge(tl), M({ r: 0.22, glow: 0x3a352c }));
    /* الغدد اللعابية: فصيصات عنبية وقناة دقيقة */
    const gl = K.part(B, 'glands', 'غدد لعابية', 94, 'ترطب إفرازاتها الطعام، ويحلل إنزيم الأميليز الموجود في اللعاب النشا إلى سكريات بسيطة.', [0, 0, 1], 0.4), glG = sc.add(gl, ['tract', 'mouth'], kM);
    const lob = (c, r, n, k) => { const q = []; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, a = i * 2.4, w = sqrt(1 - y * y); q.push([c[0] + r[0] * cos(a) * w * 0.72, c[1] + r[1] * y * 0.78, c[2] + r[2] * sin(a) * w * 0.7]); } const e = ell(c[0], c[1], c[2], r[0] * 0.82, r[1] * 0.82, r[2] * 0.82); return (x, y, z) => { let d = e(x, y, z); if (d > 0.1) return d; for (let i = 0; i < n; i++) { const p = q[i]; d = smin(d, hypot(x - p[0], y - p[1], z - p[2]) - k, 0.01); } return d; }; };
    const gF = [[[0.21, 1.13, 0.1], [0.06, 0.115, 0.05], 22, 0.03], [[-0.1, 0.925, 0.09], [0.085, 0.045, 0.045], 14, 0.024], [[-0.26, 0.985, 0.085], [0.075, 0.03, 0.035], 10, 0.02]].map(p => lob(...p)), gB = [[0.12, 0.98, 0.03, 0.3, 1.27, 0.18], [-0.21, 0.86, 0.02, 0.01, 0.99, 0.16], [-0.36, 0.94, 0.03, -0.16, 1.03, 0.14]], gT = skin(0xf6c65a, 0x9a5e12, { f: 40, w: 0.1 });
    K.add(glG, U.merge([...gF.map((f, i) => net(f, gB[i].slice(0, 3), gB[i].slice(3), 0.0125, gT, 0.04, 1.6)), ...[[[0.17, 1.19, 0.135], [0.06, 1.2, 0.155], [-0.05, 1.185, 0.15], [-0.08, 1.16, 0.13]], [[-0.13, 0.94, 0.09], [-0.2, 0.98, 0.075], [-0.28, 1.03, 0.045]]].map(p => tint(U.tubeGeo(K, p, 0.009, null, 22, 7), C => C.copy(lin(0xf6c65a))))]), M({ r: 0.38, glow: 0x4a3208 }));
    /* لسان المزمار يميل ليغطي القصبة عند مرور الطعام */
    const ep = K.part(B, 'epig', 'لسان المزمار', 95, 'صفيحة غضروفية صغيرة تغطي القصبة الهوائية عندما يبتلع الإنسان الطعام.', [0, 0, 1], 0.4), epG = sc.add(ep, ['tract', 'mouth'], kM), flap = new THREE.Group(), HINGE = [-0.05, 0.99, -0.005]; epG.add(flap); flap.position.set(...HINGE);
    const eL = ell(0.0, 0.074, 0, 0.12, 0.086, 0.058); K.add(flap, net((x, y, z) => { const b = 0.35 * y * y * 5; return smax(eL(x, y, z), abs(x + b * 0.4 - 0.006) - 0.015, 0.014); }, [-0.1, -0.02, -0.08], [0.08, 0.18, 0.08], 0.011, skin(0xffd98a, 0xa8641c), 0.03, 1.5), M({ r: 0.4 }));
    const wp = K.part(B, 'windpipe', 'القصبة الهوائية', 95, 'يغطيها لسان المزمار عند البلع، فإذا لم تغلق فقد يدخل الطعام إليها مما يسبب الغصة.', [0, 0, 1], 0.4), wpG = sc.add(wp, ['tract', 'mouth'], kM);
    K.add(wpG, U.merge(Array.from({ length: 9 }, (_, i) => { const t = 0.2 + i * 0.09, p = curve(TR).getPointAt(t), g = new THREE.TorusGeometry(0.076, 0.0125, 7, K.seg(26), PI * 1.5); g.rotateZ(PI * 0.25 + PI * 0.0); g.rotateX(PI / 2); g.rotateY(-PI * 0.5 + PI); g.scale(1, 1, 0.95); g.translate(p.x, p.y, p.z); return tint(g, C => C.copy(lin(0xbfe0e2))); })), M({ r: 0.35, glow: 0x24383a }));

    /* ---- المريء: أنبوب عضلي بألياف حلقية ---- */
    const es = K.part(B, 'eso', 'المريء', 95, 'أنبوب عضلي يربط البلعوم بالمعدة، يبلغ طوله 25 cm تقريبا، ويدفع الطعام بالحركة الدودية.', [0, 1, 0], 0.4), esG = sc.add(es, ['tract', 'mouth'], kM);
    const esT = (C, ao, x, y, z, t, a) => { const f = 0.5 + 0.5 * sin(t * 190 + 1.2 * sin(a * 3)); C.copy(lin(0x7a2a24)).lerp(lin(0xd97a66), cl(ao * 0.6 + 0.35 * f, 0, 1)); };
    const esM = o => hook(M(o), u, { decl: DECL, vert: 'transformed += objectNormal * (0.034 * exp(-pow((uv.x - uB) / 0.075, 2.0)) - 0.016 * exp(-pow((uv.x - uB + 0.13) / 0.06, 2.0)));' });
    K.add(esG, limb(K, G.ES, t => 0.062 + 0.012 * sst(0.9, 1, t), 90, 20, esT), esM());

    /* ---- المعدة ---- */
    const stP = K.part(B, 'stomach', 'المعدة', 95, 'تتكون جدرانها من ثلاث طبقات متداخلة من العضلات الملساء تدخل في الهضم الميكانيكي، ووسطها شديد الحموضة.', [1, 0.3, 0], 0.4), stG = sc.add(stP, ['tract']);
    const sl = [lin(0x74201f), lin(0xdf6f5f), lin(0xf2a08e)], stT = (C, ao, x, y, z) => { const r = hypot(x - 0.1, y + 0.04), a = Math.atan2(y + 0.04, x - 0.1), f = 0.5 + 0.5 * sin(r * 95 + 2.4 * sin(a * 3 + z * 5) + z * 8), v = abs(sin(a * 4.2 + 1.8 * sin(r * 9) + 1.2 * sin(z * 7))); C.copy(sl[0]).lerp(sl[1], cl(0.1 + 1.0 * ao, 0, 1)).lerp(sl[2], 0.2 * f * ao).lerp(lin(0xb8403c), 0.4 * sst(0.1, 0.0, v) * ao); };
    K.add(stG, net(G.stO, [-0.1, -0.6, -0.3], [0.74, 0.42, 0.32], 0.034, stT, 0.1, 1.45), hook(M({ r: 0.34 }), u, { decl: DECL, vert: '{ float w4 = pow(max(0.0, sin((position.x * 1.0 + position.y * 2.2) * 7.0 + uT * 1.3)), 4.0) * smoothstep(0.1, -0.25, position.y); transformed -= objectNormal * 0.016 * w4; }' }));

    /* ---- الكبد والحوصلة الصفراوية ---- */
    const lvF = (() => { const a = uni(0.16, ell(-0.46, 0.06, 0.0, 0.44, 0.31, 0.32), ell(-0.62, -0.12, 0.02, 0.26, 0.26, 0.27), ell(-0.05, 0.14, 0.09, 0.4, 0.17, 0.2), rc([0.1, 0.17, 0.14], [0.34, 0.16, 0.17], 0.09, 0.03)); return (x, y, z) => { const d = a(x, y, z); if (d > 0.2) return d; const under = 0.62 * (x + 0.75) * 0.62 - 0.36 - y - 0.12 * z; const s = smax(d, under, 0.07); return s + 0.03 * exp(-pow2((x + 0.07 + 0.16 * (y - 0.1)) / 0.026)) * sst(-0.05, 0.12, z) + 0.05 * exp(-pow2((x + 0.36) / 0.07) - pow2((y + 0.2) / 0.1)); }; })();
    function pow2(v) { return v * v; }
    const lvT = skin(0x8f3424, 0x2c0a07, { f: 13, w: 0.12 }), lvg = net(lvF, [-0.98, -0.5, -0.36], [0.46, 0.44, 0.4], 0.047, lvT, 0.12, 1.45);
    const lv = K.part(B, 'liver', 'الكبد', 97, 'من أكبر الأعضاء الداخلية في الجسم، ويعمل على إنتاج المادة الصفراء التي تساعد على تحليل الدهون، بنحو لتر يوميا.', [-1, 0.4, 0], 0.4), lvG = sc.add(lv, ['tract']); K.add(lvG, lvg, M({ r: 0.42 }));
    const lvA = sc.add(lv, ['acc'], { acc: [1.75, 0.22, 0.72, -0.12] }); K.add(lvA, lvg.clone(), M({ r: 0.42 }));
    const gb = K.part(B, 'gall', 'الحوصلة الصفراوية', 97, 'تخزن الزائد من المادة الصفراء إلى أن تحتاج إليها الأمعاء الدقيقة.', [-1, 0, 0], 0.4), gbG = sc.add(gb, ['tract', 'acc'], kA);
    K.add(gbG, net(uni(0.05, ell(-0.47, -0.32, 0.16, 0.085, 0.12, 0.085), rc([-0.43, -0.22, 0.13], [-0.32, -0.16, 0.06], 0.05, 0.022)), [-0.6, -0.48, 0.02], [-0.26, -0.1, 0.28], 0.022, skin(0x86b84a, 0x2c5414, { f: 22, w: 0.08 }), 0.06, 1.5), M({ r: 0.22, glow: 0x24380e }));
    const du1 = K.part(B, 'bileduct', 'القناة الصفراوية', 97, 'تنتقل عبرها المادة الصفراء إلى الأمعاء الدقيقة.', [0, 0, 1], 0.4), BD = [[-0.32, -0.16, 0.06], [-0.24, -0.2, 0.03], [-0.2, -0.32, 0.02], [-0.2, -0.46, 0.03], [-0.26, -0.58, 0.03], [-0.33, -0.63, -0.01]], HD = [[-0.3, 0.06, 0.02], [-0.24, -0.06, 0.03], [-0.235, -0.2, 0.03]];
    const grn = C => C.copy(lin(0x6fa836)); K.add(sc.add(du1, ['tract', 'acc'], kA), U.merge([tint(U.tubeGeo(K, BD, 0.024, null, 46, 10), grn), tint(U.tubeGeo(K, HD, 0.021, null, 24, 10), grn), tint(U.tubeGeo(K, [[-0.42, 0.14, 0.02], [-0.34, 0.12, 0.02], [-0.29, 0.04, 0.02]], 0.015, null, 14, 8), grn)]), M({ r: 0.3, glow: 0x24380e }));

    /* ---- البنكرياس: فصيصات، مفتوح من الأمام على قناته ---- */
    const PD = [[0.62, -0.38, -0.12], [0.42, -0.42, -0.1], [0.2, -0.5, -0.06], [0.0, -0.55, -0.03], [-0.16, -0.6, -0.01], [-0.33, -0.64, -0.03]], pdI = pipe(PD, 0.02, 14);
    const pnC = shaft([[-0.2, -0.62, -0.03, 0.125], [-0.04, -0.56, -0.04, 0.1], [0.2, -0.5, -0.08, 0.085], [0.42, -0.42, -0.12, 0.075], [0.64, -0.37, -0.14, 0.05]], [1, 1.05, 0.8]);
    const pnF = (x, y, z) => { const d = pnC(x, y, z); if (d > 0.12) return d; const n = sin(x * 46 + 2 * sin(y * 30)) * sin(y * 50 + 2 * sin(z * 32 + x * 20)) * sin(z * 44 + x * 12); return d + 0.011 * n; }, pnT = skin(0xf0b85a, 0x7c3f0c, { f: 45, w: 0.16 });
    const pz = x => x < 0 ? -0.03 - 0.03 * x / 0.33 : -0.03 - 0.145 * x;
    const pn = K.part(B, 'pancreas', 'البنكرياس', 97, 'يفرز إنزيمات لهضم الكربوهيدرات والبروتينات والدهون، وسائلا قلويا يرفع الرقم الهيدروجيني في الأمعاء الدقيقة إلى أكثر من 7.', [1, 0, 0], 0.4), pnG = sc.add(pn, ['tract']), pnB = [[-0.36, -0.78, -0.2], [0.72, -0.28, 0.1]];
    K.add(pnG, net(pnF, pnB[0], pnB[1], 0.026, pnT, 0.06, 1.6), M({ glow: 0x4a3010 }));
    K.add(sc.add(pn, ['acc'], kA), net((x, y, z) => { const d = pnF(x, y, z); return d > 0.1 ? d : smax(smax(d, z - pz(x) - 0.012, 0.01), -max(pdI(x, y, z) - 0.008, pz(x) - 0.02 - z), 0.006); }, pnB[0], pnB[1], 0.0215, pnT, 0.05, 1.6), M({ glow: 0x4a3010 }));
    const du2 = K.part(B, 'panduct', 'القناة البنكرياسية', 97, 'تنتقل عبرها إنزيمات البنكرياس وسائله القلوي إلى الأمعاء الدقيقة.', [0, 0, 1], 0.4); K.add(sc.add(du2, ['acc'], kA), tint(U.tubeGeo(K, PD, 0.021, t => 0.6 + 0.5 * t, 60, 10), C => C.copy(lin(0x3aa6c8))), M({ r: 0.3, glow: 0x0c3a48 }));

    /* ---- الأمعاء الدقيقة ---- */
    const si = K.part(B, 'small', 'الأمعاء الدقيقة', 97, 'أطول جزء في القناة الهضمية، طولها نحو 6 m وقطرها 2.5 cm، ويكتمل فيها الهضم الكيميائي ويحدث معظم الامتصاص.', [0, 0, 1], 0.4), siC = curve(G.SI), sp = siC.getSpacedPoints(260);
    /* إعتام التلاصق: كلما اقتربت لفة أخرى من السطح اسود الشق بينهما */
    const sf = new Float32Array(sp.length * 3); sp.forEach((q, i) => q.toArray(sf, i * 3));
    const siA = (x, y, z, n, t) => { let d = 9; const i0 = t * 260, X = x + n.x * 0.04, Y = y + n.y * 0.04, W = z + n.z * 0.04; for (let i = 0; i <= 260; i += 2) { if (i > i0 - 6 && i < i0 + 6) continue; const a = X - sf[i * 3], b = Y - sf[i * 3 + 1], c = W - sf[i * 3 + 2], l = a * a + b * b + c * c; if (l < d) d = l; } return cl((sqrt(d) - 0.05) / 0.11, 0, 1) * (0.72 + 0.28 * cl(0.6 + n.z, 0, 1)); };
    const siT = (C, ao, x, y, z, t, a) => { const f = 0.5 + 0.5 * sin(t * 1000 + 0.8 * sin(a * 2)); C.copy(lin(0x6b2408)).lerp(lin(0xf09a4c), cl(0.95 * ao + 0.12 * f - 0.08, 0, 1)); };
    const siG = sc.add(si, ['tract']); K.add(siG, limb(K, [[-0.56, -1.04, 0.02], [-0.4, -1.0, -0.01], [-0.2, -1.05, 0.01], [0, -1.02, -0.02], [0.2, -1.09, 0], [0.36, -1.05, -0.04]], () => 0.079, 90, 12, siT, { ao: (x, y, z, n) => 0.75 * siA(x, y, z, n, -1) + 0.12 }), M({ r: 0.32 })); K.add(siG, limb(K, siC, () => 0.079, LOW ? 620 : 640, 12, siT, { ao: siA }), wave(M({ r: 0.32 }), 0.014, 260));
    K.add(siG, net(ell(0, -1.15, -0.19, 0.54, 0.34, 0.03), [-0.65, -1.6, -0.25], [0.65, -0.7, -0.1], 0.05, C => C.copy(lin(0x8a4422)), 0.1, 1.5), M({ r: 0.5 }));
    const duT = (C, ao, x, y, z, t, a) => { const f = 0.5 + 0.5 * sin(t * 95 + 0.8 * sin(a * 2)); C.copy(lin(0x6b2408)).lerp(lin(0xf09a4c), cl(0.82 * ao + 0.14 * f, 0, 1)); };
    K.add(siG, limb(K, G.DU, t => 0.074 + 0.012 * sst(0, 0.2, t), 60, 14, duT), M({ r: 0.32 }));
    /* الاثنا عشر سنتيمترا الأولى مفتوحة من الأمام في مشهد الأعضاء الملحقة: الثنيات الداخلية ومصب القناتين */
    const duI = pipe(G.DU, 0.062, 18), duF = (x, y, z) => { const i = duI(x, y, z); if (i > 0.2) return i; const f = 0.005 * sin((x * 1.0 + y * 1.6) * 95); return max(smax(smax(i - 0.034, -(i + f), 0.008), z - 0.24 * (y + 0.36), 0.008), x - 0.12); };
    K.add(sc.add(si, ['acc'], kA), net(duF, [-0.48, -0.95, -0.24], [0.16, -0.26, 0.06], 0.0195, (C, ao, x, y, z) => { const i = duI(x, y, z); if (i > 0.006 && z > 0.24 * (y + 0.36) - 0.012) C.copy(lin(0xf9c79a)); else C.copy(lin(0x7c2f12)).lerp(lin(i < 0.006 ? 0xf08a5c : 0xf3a868), cl(ao * 1.05, 0, 1)); }, 0.05, 1.6), M({ r: 0.34 }));

    /* ---- الأمعاء الغليظة: أكياس متتابعة وثلاثة أشرطة طولية ---- */
    const co = K.part(B, 'colon', 'القولون (الأمعاء الغليظة)', 99, 'يصل طول الأمعاء الغليظة إلى 1.5 m، ويمتص القولون الماء مما تبقى من الكيموس، وتعيش فيه أنواع من البكتيريا تنتج فيتامين K وبعض فيتامينات B.', [0, -1, 0], 0.4), coG = sc.add(co, ['tract']);
    const hau = (t, a, n) => { const s = abs(sin(t * PI * n + 0.35 * sin(a + t * 9))), b = Math.pow(abs(cos(1.5 * a)), 14); return (0.118 + 0.026 * Math.pow(s, 0.55)) * (1 - 0.1 * b); }, coR = (t, a) => hau(t, a, 31) * (0.55 + 0.45 * sst(-0.01, 0.022, t)) * (1 - 0.3 * sst(0.8, 1, t));
    const coT = (C, ao, x, y, z, t, a) => { const s = abs(sin(t * PI * 31 + 0.35 * sin(a + t * 9))), b = Math.pow(abs(cos(1.5 * a)), 14); C.copy(lin(0x47122c)).lerp(lin(0xc25673), cl(0.02 + 1.0 * Math.pow(s, 0.7) * ao * 1.12, 0, 1)).lerp(lin(0xeaa3aa), 0.55 * b); };
    const CEC = tint(U.moved(new THREE.SphereGeometry(0.118, LOW ? 14 : 22, LOW ? 9 : 14), [-0.72, -1.46, 0.04], null, [1.02, 0.9, 1.02]), (C, ao, x, y) => C.copy(lin(0x47122c)).lerp(lin(0xc25673), 0.85));
    K.add(coG, U.merge([limb(K, G.CO, coR, LOW ? 190 : 250, 20, coT), CEC]), wave(M({ r: 0.36 }), 0.012, 60));
    const re = K.part(B, 'rectum', 'المستقيم', 99, 'تدفع الحركة الدودية البراز نحوه فتتمدد جدرانه، ويؤدي ذلك إلى ارتخاء العضلة العاصرة في نهايته.', [0, -1, 0], 0.4);
    K.add(sc.add(re, ['tract']), limb(K, G.RE, t => 0.084 + 0.05 * sin(PI * cl(t * 1.05, 0, 1)) - 0.03 * sst(0.8, 1, t), 40, 20, (C, ao, x, y, z, t, a) => C.copy(lin(0x5a2348)).lerp(lin(0xb9688e), 0.75 + 0.2 * sin(a * 5 + t * 9))), M({ r: 0.36 }));
    const ap = K.part(B, 'appendix', 'الزائدة الدودية', 99, 'جزء من الأمعاء الغليظة، ويمكن إزالتها جراحيا إذا تعرضت للالتهاب أو التضخم.', [-1, -0.4, 0], 0.4);
    K.add(sc.add(ap, ['tract']), limb(K, [[-0.7, -1.54, 0.08], [-0.67, -1.64, 0.12], [-0.6, -1.7, 0.14], [-0.6, -1.8, 0.13], [-0.66, -1.86, 0.12]], t => 0.034 * (1 - 0.15 * t) * sqrt(max(0, 1 - Math.pow(t, 12))) + 1e-3, 36, 12, (C) => C.copy(lin(0xe0405a))), M({ r: 0.32, glow: 0x5a1020 }));
    /* ---- وجوه المقطع: جدران وتجاويف حقيقية عند مستوى القص (مخفية داخل الأعضاء في العرض العادي) ---- */
    const ZC = 0.035, capOf = (g, f, lo, hi, cell, t) => K.add(g, tint(section(f, lo, hi, ZC - 0.004, cell, 0.05, 0xffffff, 0xffffff, 0xffffff), t), M({ double: true }));
    const siP = pipe(G.SI, 0.07, 260), coP = pipe(G.CO, 0.112, 60), siT2 = lin(0xf6b77c), siT3 = lin(0x8a3a14), fleck = (x, y, f) => sin(x * f + 2 * sin(y * f * 0.7)) * sin(y * f * 1.1 + 1.6 * sin(x * f * 0.8));
    capOf(siG, (x, y, z) => { const d = siP(x, y, z); return max(d, -(d + 0.055)); }, [-0.7, -1.62, 0], [0.7, -0.72, 0], 0.0165, (C, ao, x, y) => { const d = siP(x, y, ZC); C.copy(siT3).lerp(siT2, sst(-0.05, -0.012, d)); });
    capOf(coG, (x, y, z) => { const d = coP(x, y, z); return max(d, -(d + 0.05)); }, [-0.92, -1.72, 0], [0.92, -0.36, 0], 0.02, (C, ao, x, y) => { const d = coP(x, y, ZC); C.copy(lin(0x8a2f4a)).lerp(lin(0xf0b3b6), sst(-0.045, -0.015, d)); });
    const layers = (C, d, x, y) => { /* العضلات الملساء ثلاث طبقات ثم البطانة */ const q = -d / 0.055, k = q * 4; C.copy(lin(0xa83430)).lerp(lin(0xe88a72), sst(0.6, 1.2, k)).lerp(lin(0xb03c34), sst(1.7, 2.2, k)).lerp(lin(0xf9cdb8), sst(2.7, 3.2, k)); };
    capOf(stG, (x, y, z) => { const d = G.stO(x, y, z) + 0.004; return max(d, -(d + 0.055 + 0.02 * max(0, sin(hypot(x - 0.1, y + 0.04) * 75)))); }, [-0.1, -0.62, 0], [0.76, 0.42, 0], 0.0145, (C, ao, x, y) => layers(C, G.stO(x, y, ZC), x, y));
    capOf(lvG, (x, y, z) => lvF(x, y, z) + 0.01, [-0.98, -0.5, 0], [0.46, 0.44, 0], 0.03, (C, ao, x, y) => { const v = min(hypot(x + 0.5, y - 0.12) - 0.045, hypot(x + 0.62, y + 0.12) - 0.03, hypot(x + 0.3, y - 0.05) - 0.05, hypot(x + 0.7, y - 0.05) - 0.025); C.copy(lin(0x7a2a1c)).lerp(lin(0x9c4030), 0.5 + 0.5 * fleck(x, y, 34)); if (v < 0) C.copy(lin(0x35527e)); });

    /* ================= مشهد الحركة الدودية (الشكل 4-3): قطعة مكبرة من المريء مفتوحة طوليا ================= */
    const mu = K.part(B, 'muscle', 'العضلات الملساء', 95, 'تنقبض العضلات الملساء المبطنة لجدار المريء بتتابع، فتدفع الطعام عبر الجهاز الهضمي.', [0, 0, 1], 0.4), H0 = 1.62, OFF = -0.1;
    const half = (r0, r1, tone, nT) => { /* نصف أنبوب خلفي سميك: وجه داخلي وخارجي وحافتان وطرفان */
      const P = [], C = [], T = [], I = [], ny = K.seg(120), k = new THREE.Color(), put = (r, a, i, w) => { const y = H0 - 2 * H0 * i / ny; const rr = typeof r === 'function' ? r(a, i / ny) : r; P.push(cos(a) * rr, y + OFF, sin(a) * rr); T.push(i / ny, w); tone(k, w, cos(a) * rr, y, sin(a) * rr, a, rr); C.push(k.r, k.g, k.b); };
      const strip = (fn, n, flip) => { const b = P.length / 3; for (let i = 0; i <= ny; i++) for (let j = 0; j <= n; j++) fn(i, j / n); for (let i = 0; i < ny; i++) for (let j = 0; j < n; j++) { const a = b + i * (n + 1) + j, c = a + n + 1; if (flip) I.push(a, a + 1, c, c, a + 1, c + 1); else I.push(a, c, a + 1, a + 1, c, c + 1); } };
      strip((i, v) => put(r0, PI + PI * v, i, 0), K.seg(nT), true); strip((i, v) => put(r1, PI + PI * v, i, 1), K.seg(30), false);
      strip((i, v) => put(typeof r0 === 'function' ? mix(r0(PI, i / ny), r1, v) : mix(r0, r1, v), PI, i, 2 + v), 5, false); strip((i, v) => put(mix(typeof r0 === 'function' ? r0(2 * PI, i / ny) : r0, r1, v), 2 * PI, i, 2 + v), 5, true);
      const g = geom(P, null, C, I); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(T), 2)); return g;
    };
    /* الانقباض خلف الطعام يضيق التجويف ويثخن العضلة، والانبساط أمامه يوسعه */
    const SQ = 'vec2 rd = position.xz; float r4 = max(length(rd), 0.001); rd /= r4; float in4 = 1.0 - smoothstep(0.46, 0.92, r4) * 0.62; float sq4 = 0.3 * exp(-pow((uv.x - uB + 0.2) / 0.085, 2.0)) - 0.09 * exp(-pow((uv.x - uB) / 0.13, 2.0)); transformed.xz -= rd * sq4 * in4;';
    const PM = o => hook(M(Object.assign({ double: true }, o)), u, { decl: DECL, vert: SQ });
    const muT = (C, w, x, y, z, a, r) => { const f = 0.5 + 0.5 * sin(y * 34 + 1.5 * sin(a * 4 + y * 3)), dk = w >= 2 && r < 0.74 ? 1 : 0; C.copy(lin(0x7d1f22)).lerp(lin(0xe0685a), 0.25 + 0.7 * f); if (dk) { const g = 0.5 + 0.5 * sin(y * 34 + 1.3 * sin(r * 8 + y * 2.3)); C.copy(lin(0x9c2c2c)).lerp(lin(0xf08a74), 0.2 + 0.7 * g); } };
    const wr = LOW ? 7 : 9, inR = a => 0.5 + 0.022 * sin(a * 2 * wr), inT = (C, w, x, y, z, a, r) => { if (w >= 2) { C.copy(lin(0xf6cdb8)).lerp(lin(0xe9a58f), 0.4 * (0.5 + 0.5 * sin(y * 40 + r * 60))); return; } const v = 0.5 - 0.5 * sin(a * 2 * wr); C.copy(lin(0xa84a48)).lerp(lin(0xf5a99a), cl(0.15 + 0.85 * v, 0, 1)); };
    K.add(sc.add(mu, ['peris']), half(0.6, 0.84, muT, 24), PM()); K.add(sc.add(es, ['peris']), half(inR, 0.6, inT, 90), PM());
    const fd = K.part(B, 'food', 'الطعام', 96, 'ينتقل من الفم إلى المعدة، ويستمر في الاندفاع نحوها حتى لو وقف الإنسان رأسا على عقب.', [0, 0, 1], 0.4);
    const bol = (r, n) => { const g = new THREE.SphereGeometry(1, LOW ? 28 : 46, LOW ? 20 : 34), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = 1 + 0.075 * sin(x * 5 + 2 * y) * sin(y * 6 - z * 3) + 0.02 * sin(x * 11 + z * 7) * sin(y * 10 + z * 5); a.setXYZ(i, x * r[0] * k, y * r[1] * k, z * r[2] * k); } g.computeVertexNormals(); const c = [0xc98a3c, 0x8a5522, 0x6e9a34, 0xd0532c, 0xe6c07a].map(lin); return tint(g, (C, o, x, y, z) => { const s = 9 / r[0] * 0.4, v = sin(x * s + 2 * sin(y * s)) * sin(y * s * 1.2 + 2 * sin(z * s)), w = sin(x * s * 1.7 + 4) * sin(z * s * 1.9 + y * s * 1.3); C.copy(c[0]).lerp(c[1], cl(0.5 + 0.6 * v, 0, 1)); if (w > 0.62) C.copy(c[2]); else if (w < -0.66) C.copy(c[3]); else if (v > 0.75) C.copy(c[4]); }); };
    const bolP = K.add(sc.add(fd, ['peris']), bol([0.5, 0.5, 0.46]), M({ r: 0.5 })), bolM = K.add(sc.add(fd, ['mouth'], kM), bol([0.055, 0.05, 0.055]), M({ r: 0.5 }));
    /* لقيمات تعبر القناة كلها (تظهر في وضع الأشعة) */
    const WAY = [...[[-0.36, 1.12, 0.02], [-0.18, 1.13, 0.03], [0.02, 1.12, 0.02]], ...G.ES, [0.4, -0.02, 0], [0.42, -0.22, 0.03], [0.24, -0.38, 0.05], ...G.DU, ...G.SI, ...G.CO, ...G.RE], wayC = curve(WAY), wayP = wayC.getSpacedPoints(400), nF = LOW ? 34 : 56, bits = swarm(K, sc.add(fd, ['tract']), nF, bead(9, 0.12), 0xffc23c, { ei: 0.35 });

    /* ================= مشهد المعدة المفتوحة ================= */
    const eI = rc([0.02, 0.48, -0.07], [0.2, 0.18, -0.05], 0.03, 0.036), pI = uni(0.02, rc([0.06, -0.4, 0.03], [-0.13, -0.365, 0.0], 0.024, 0.024), rc([-0.13, -0.365, 0], [-0.3, -0.42, -0.02], 0.045, 0.06));
    const eO = rc([0.02, 0.48, -0.07], [0.13, 0.24, -0.06], 0.062, 0.062), pO = rc([-0.09, -0.37, 0.01], [-0.3, -0.42, -0.02], 0.075, 0.095), ZS = 0.0;
    const rug = (x, y, z) => { const r = hypot(x - 0.1, y + 0.04), a = Math.atan2(y + 0.04, x - 0.1); return 0.013 * sin(r * 72 + 2.2 * sin(a * 3.1 + 1) + 1.2 * sin(a * 7 + z * 9)); };
    const stL = (x, y, z, s) => smin(smin((s === undefined ? G.stO(x, y, z) : s) + 0.062, eI(x, y, z), 0.05), pI(x, y, z), 0.03);
    const oF = (x, y, z) => { const s = G.stO(x, y, z), o = smin(smin(s, eO(x, y, z), 0.05), pO(x, y, z), 0.05); if (o > 0.15 || o < -0.15) return abs(o); const l = stL(x, y, z, s); return max(smax(smax(o, -(l + (l > 0.05 ? 0 : rug(x, y, z) * sst(0.02, -0.02, s + 0.05))), 0.012), z - ZS, 0.007), y - 0.42, -0.26 - x); };
    const oT = (C, ao, x, y, z) => { const o = G.stO(x, y, z), l = stL(x, y, z); if (z > ZS - 0.009 && o > -0.075) { layers(C, o, x, y); return; } if (l < 0.03) { const f = cl(0.5 + rug(x, y, z) / 0.024, 0, 1); C.copy(lin(0x7a1e24)).lerp(lin(0xf08d80), cl(0.05 + 0.6 * ao + 0.45 * f, 0, 1)); return; } stT(C, ao, x, y, z); };
    K.add(sc.add(stP, ['stom'], kS), net(oF, [-0.3, -0.62, -0.3], [0.74, 0.46, 0.04], 0.0185, oT, 0.055, 1.75), M({ r: 0.33 }));
    /* العضلتان العاصرتان: حلقتان عضليتان تظهران مقطوعتين على جانبي الممر */
    const ringF = (c, n, Rr, r) => { const l = hypot(n[0], n[1], n[2]), q = n.map(v => v / l); return (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; const h = x * q[0] + y * q[1] + z * q[2], p = sqrt(max(0, x * x + y * y + z * z - h * h)); return smax(hypot(p - Rr, h * 0.62) - r, z + c[2] - ZS - 0.012, 0.012); }; };
    const spT = (C, ao, x, y, z) => { const f = 0.5 + 0.5 * sin((x * 0.6 - y) * 230); C.copy(lin(0x5a1a4a)).lerp(lin(0xc55a9a), cl(0.25 + 0.5 * ao + 0.25 * f, 0, 1)); };
    const cs = K.part(B, 'cardiac', 'العضلة العاصرة الفؤادية', 95, 'عضلة عاصرة في أعلى المعدة يمر عبرها الطعام، وإذا سمحت بتسرب الحمض إلى المريء شعر الإنسان بالحموضة.', [0, 0, 1], 0.4), ps = K.part(B, 'pyloric', 'العضلة العاصرة البوابية', 96, 'عضلة عاصرة في الجزء السفلي من المعدة، يتحرك الكيموس عبرها ببطء إلى الأمعاء الدقيقة.', [0, 0, 1], 0.4);
    K.add(sc.add(cs, ['stom'], kS), net(ringF([0.145, 0.255, -0.06], [0.52, -0.85, 0.05], 0.052, 0.022), [0.03, 0.14, -0.17], [0.27, 0.37, 0.04], 0.0125, spT, 0.03, 1.5), M()); K.add(sc.add(ps, ['stom'], kS), net(ringF([-0.03, -0.382, 0.015], [1, -0.18, 0.1], 0.046, 0.026), [-0.12, -0.5, -0.1], [0.07, -0.26, 0.04], 0.0125, spT, 0.03, 1.5), M());
    /* الكيموس: كتلة كثيفة في قاع المعدة تموج مع الانقباضات */
    const cy = K.part(B, 'chyme', 'الكيموس', 96, 'سائل كثيف يشبه معجون الطماطم يتحول إليه الطعام في المعدة، ويتحرك ببطء إلى الأمعاء الدقيقة.', [0, 0, 1], 0.4);
    const cyF = (x, y, z) => { const l = stL(x, y, z) + 0.004; if (l > 0.12) return l; return smax(smax(smax(l, y + 0.12 + 0.02 * sin(x * 14), 0.07), z - 0.03 - 0.03 * sst(0, -0.06, l), 0.035), -0.24 - x, 0.02); };
    const cyM = hook(U.vc(K, { r: 0.18, m: 0.02, glow: 0x4a1406 }), u, { decl: DECL, vert: 'transformed.y += 0.012 * sin(position.x * 13.0 + uT * 1.8) * smoothstep(-0.3, -0.1, position.y); transformed.z += 0.008 * sin(position.x * 19.0 - uT * 2.1 + position.y * 15.0) * smoothstep(0.0, 0.03, position.z);' });
    K.add(sc.add(cy, ['stom'], kS), net(cyF, [-0.3, -0.6, -0.28], [0.7, -0.04, 0.09], 0.023, skin(0xe8562a, 0x8f1e08, { f: 26, w: 0.2 }), 0.05, 1.6), cyM);
    const nP = LOW ? 22 : 36, nC2 = LOW ? 12 : 20, pe = K.part(B, 'pepsin', 'الببسين', 96, 'الإنزيم الذي يدخل في عملية هضم البروتينات، ويحتاج عمله إلى الوسط الحمضي للمعدة.', [0, 0, 1], 0.4), peI = swarm(K, sc.add(pe, ['stom'], kS), nP, bead(9), 0x49d6c0, { ei: 0.3 }), chI = swarm(K, sc.add(fd, ['stom'], kS), nC2, bead(10, 0.16), 0xe0a040, { r: 0.45 });
    /* نقاط على البطانة تفرز منها القطيرات */
    const glnd = []; for (let i = 0; i < 400 && glnd.length < nP; i++) { const x = 0.05 + 0.62 * R(), y = -0.05 + 0.4 * R() - 0.02, d = stL(x, y, -0.03); if (abs(d + 0.012) < 0.012) glnd.push([x, y]); } while (glnd.length < nP) glnd.push([0.3, 0.2]);

    /* ================= مشهد الخملات المعوية (الشكل 4-6) ================= */
    const VL = [[0, 0.02, 1.62, 0.4, 0], [-0.98, -0.1, 1.3, 0.27, -0.06], [0.98, -0.12, 1.38, 0.27, 0.07], [-0.52, -0.82, 1.4, 0.27, -0.03], [0.5, -0.85, 1.55, 0.27, 0.03], [-1.22, -0.75, 1.15, 0.24, -0.05], [1.22, -0.78, 1.22, 0.24, 0.05]], YB = -0.72;
    const vF = VL.map(v => rc([v[0], YB - 0.1, v[1]], [v[0] + v[4], YB + v[2], v[1]], v[3], v[3] * 0.8)), vRest = (x, y, z) => { let d = 9; for (let i = 1; i < 7; i++) { const v = VL[i]; if (abs(x - v[0]) < 0.62 && abs(z - v[1]) < 0.62) d = smin(d, vF[i](x, y, z), 0.1); } return d; };
    const base = (x, y, z) => smax(smax(smax(y - YB - 0.03 * sin(x * 5 + 1) * sin(z * 6), -1.62 - y, 0.1), abs(x) - 1.38 - 0.03 * sin(y * 5), 0.12), max(z - 0.3, -1.15 - z), 0.1);
    const ZV = 0.06, vI = rc([0, YB - 0.15, 0.02], [0, YB + 1.6, 0.02], 0.4 - 0.095, 0.32 - 0.085);
    const vAll = (x, y, z) => { const s = smin(min(vF[0](x, y, z), vRest(x, y, z)), base(x, y, z), 0.14); return s > 0.2 ? s : smax(smax(s, -vI(x, y, z), 0.02), -max(vF[0](x, y, z) - 0.03, ZV - z, YB - 0.02 - y), 0.012); };
    const vT = (C, ao, x, y, z) => {
      const d = vF[0](x, y, z), b = base(x, y, z);
      if (d < 0.02 && vI(x, y, z) < 0.012 && y > YB - 0.2) { C.copy(lin(0x9c4338)).lerp(lin(0xf3b09c), cl(ao, 0, 1)); return; }
      if (abs(z - ZV) < 0.016 && d < 0.02 && y > YB) { C.copy(lin(0xf6b9a2)); return; }
      if (z > 0.26 && y < YB - 0.02 || abs(x) > 1.33 && y < YB) { const w = y + 0.03 * sin(x * 6); if (w > -0.9) C.copy(lin(0xef9d88)); else if (w > -1.36) C.copy(lin(0xf6d3b4)).lerp(lin(0xe2ab84), 0.35 + 0.35 * fleck(x, y, 22)); else C.copy(lin(0xa63a38)).lerp(lin(0xe0776a), 0.5 + 0.5 * sin(y * 95 + 2 * sin(x * 5))); return; }
      const n = LOW ? 0 : sin(x * 34 + 3 * sin(y * 11)) * sin(y * 36 + 3 * sin(z * 12 + x * 9)) * sin(z * 34); C.copy(lin(0x7c2a28)).lerp(lin(0xf3a08c), cl(0.06 + 0.95 * Math.pow(ao, 1.15) + 0.1 * n, 0, 1)).lerp(lin(0xffcdb6), 0.35 * sst(YB + 0.7, YB + 1.6, y));
    };
    const vi = K.part(B, 'villi', 'الخملات المعوية', 99, 'بروزات إصبعية الشكل في بطانة الأمعاء الدقيقة، تزيد مساحة سطحها لتصبح بمساحة ملعب تنس تقريبا.', [0, 0, 1], 0.4);
    K.add(sc.add(vi, ['villi']), net(vAll, [-1.5, -1.7, -1.25], [1.5, 1.32, 0.45], 0.055, vT, 0.19, 1.35), hook(M({ r: 0.36 }), u, { decl: DECL, vert: 'float s4 = smoothstep(-0.7, 1.0, position.y) * smoothstep(0.36, 0.62, length(position.xz)); transformed.x += 0.045 * s4 * sin(uT * 1.1 + position.x * 1.3 + position.z * 2.0); transformed.z += 0.03 * s4 * sin(uT * 0.9 + position.x * 2.0);' }));
    /* وجه جدار الخملة المفتوحة: خلايا عمودية متراصة ونواها */
    { const n = LOW ? 210 : 300, m = 6, P = [], N = [], C = [], I = [], k = new THREE.Color(), L1 = 1.6, tot = 2 * L1 + PI * 0.28, cells = 46;
      for (let i = 0; i <= n; i++) { const s = i / n * tot, a = s < L1 ? 0 : s > tot - L1 ? PI : (s - L1) / 0.28, y0 = s < L1 ? YB + s : s > tot - L1 ? YB + tot - s : YB + L1, h = cl((y0 - YB + 0.1) / 1.7, 0, 1), ro = mix(0.4, 0.32, h) + 0.004, ri = mix(0.305, 0.235, h) - 0.004;
        for (let j = 0; j <= m; j++) { const q = j / m, r2 = mix(ri, ro, q); P.push(-cos(a) * r2, y0 + sin(a) * r2, ZV + 0.004); N.push(0, 0, 1); const c = abs(sin(PI * i / n * cells)); k.copy(lin(0xc9705e)).lerp(lin(0xffdcc8), sst(0.1, 0.5, c)); if (abs(q - 0.34) < 0.12 && c > 0.62) k.copy(lin(0x7b4699)); if (j === m) k.copy(lin(0xfff0dc)); C.push(k.r, k.g, k.b); if (i < n && j < m) { const b = i * (m + 1) + j; I.push(b, b + 1, b + m + 1, b + m + 1, b + 1, b + m + 2); } } }
      K.add(sc.pick('villi', 'villi'), geom(P, N, C, I), M({ double: true })); }
    const cR2 = lin(0xd6262f), cB2 = lin(0x3157c0), cM2 = lin(0x8a3a90), grad = (C, t) => C.copy(cR2).lerp(cM2, min(1, t * 2)).lerp(cB2, max(0, t * 2 - 1));
    const cp = K.part(B, 'caps', 'شبكة من الشعيرات الدموية', 99, 'تنتشر المواد المغذية إلى الشعيرات الدموية الموجودة داخل الخملات لتصل إلى خلايا الجسم بوساطة الدم.', [0, 0, 1], 0.4), cw = [], Yt = YB + 1.62, wid = y => 0.225 * (y > Yt - 0.12 ? sqrt(max(0.05, 1 - pow2((y - Yt + 0.12) / 0.34))) : 1);
    const tb = (p, r, c, n, f) => tint(U.tubeGeo(K, p, r, f, n, 8), c);
    cw.push(tb([[-0.3, -1.05, 0.2], [-0.24, -0.82, 0.12], ...[-0.55, -0.2, 0.15, 0.5, 0.75].map((y, i) => [-wid(y) + 0.02 * sin(i * 2), y, 0.04 + 0.03 * sin(i * 3)]), [-0.1, 1.03, 0.04], [0.1, 1.04, 0.03], ...[0.75, 0.5, 0.15, -0.2, -0.55].map((y, i) => [wid(y) + 0.02 * sin(i * 2.4), y, 0.04 + 0.03 * cos(i * 3)]), [0.26, -0.85, 0.12], [0.34, -1.2, 0.2]], 0.034, (C, o, x) => grad(C, cl(0.5 + x / 0.42, 0, 1)), 110));
    for (let i = 0; i < 12; i++) { const y = YB + 0.14 + i * 0.128, w = wid(y + 0.05), s = i % 3 === 1 ? 1 : -1, dz = s > 0 ? 0.13 : 0.2, y2 = y + 0.13 * (R() - 0.4); cw.push(tb([[-w, y, 0.05], [-w * 0.55, y + 0.05 * (R() - 0.3), 0.04 + s * dz * 0.8], [0.03, (y + y2) / 2 + 0.05 * (R() - 0.5), 0.02 + s * dz], [w * 0.6, y2 - 0.04 * R(), 0.04 + s * dz * 0.75], [w, y2, 0.05]], 0.0185, (C, o, x) => grad(C, cl(0.5 + x / 0.42, 0, 1)), 26));
      if (i < 11 && s > 0) cw.push(tb([[-w * 0.5, y + 0.02, 0.05 + dz * 0.75], [-w * 0.62, y + 0.15, 0.13], [-w * 0.4, y + 0.27, 0.05 + dz * 0.4]], 0.015, C => grad(C, 0.3), 12), tb([[w * 0.45, y2, 0.05 + dz * 0.8], [w * 0.6, y2 + 0.14, 0.14], [w * 0.5, y2 + 0.26, 0.08]], 0.015, C => grad(C, 0.72), 12)); }
    K.add(sc.add(cp, ['villi']), U.merge(cw), M({ r: 0.3 }));
    const la = K.part(B, 'lacteal', 'الوعاء الليمفي', 99, 'تساعد الأوعية الليمفية في الخملات على امتصاص الدهون المهضومة والفيتامينات الدهنية الذائبة لنقلها إلى الأوردة.', [0, 0, 1], 0.4), lac = lin(0x5fb04a);
    K.add(sc.add(la, ['villi']), U.merge([limb(K, [[0.02, -1.44, 0.3], [0.0, -1.1, 0.16], [0, -0.6, 0.04], [0.01, 0.1, 0.03], [0, 0.72, 0.03]], t => 0.078 * sqrt(max(1e-4, 1 - Math.pow(t, 26))), 60, 14, (C, ao, x, y, z, t, a) => C.copy(lin(0x2f6a24)).lerp(lin(0x9ada74), 0.72 + 0.2 * sin(t * 60))), limb(K, [[-1.4, -1.47, 0.31], [-0.5, -1.45, 0.33], [0.5, -1.46, 0.33], [1.4, -1.45, 0.31]], t => 0.07 + 0.006 * sin(t * 40), 60, 14, (C, ao, x, y, z, t, a) => C.copy(lin(0x2f6a24)).lerp(lin(0x9ada74), 0.72 + 0.2 * sin(t * 90)))]), M({ r: 0.28, glow: 0x16380e }));
    const ar = K.part(B, 'artery', 'شريان', 99, 'وعاء دموي يغذي شبكة الشعيرات الدموية في الخملات.', [0, 0, 1], 0.4), ve = K.part(B, 'vein', 'وريد', 99, 'تنقل إليه المواد المغذية الممتصة، ثم توزع إلى جميع أجزاء الجسم عبر القلب.', [0, 0, 1], 0.4);
    const trunk = (y, z, r, c, d, br) => U.merge([limb(K, [[-1.4, y, z], [-0.5, y + 0.02, z + 0.02], [0.5, y - 0.01, z + 0.02], [1.4, y + 0.01, z]], () => r, 50, 14, (C, ao, x, yy, zz, t, a) => C.copy(lin(d)).lerp(lin(c), 0.8 + 0.16 * sin(a * 3 + t * 30))), ...br.map(q => tb([[q[0], y, z], [q[0] + q[2] * 0.4, y + (q[1] - y) * 0.55, z - 0.02], [q[0] + q[2], q[1], q[3]]], r * 0.45, C => C.copy(lin(c)), 14, t => 1 - 0.35 * t))]);
    K.add(sc.add(ar, ['villi']), trunk(-1.05, 0.31, 0.07, 0xd6262f, 0x6a0c14, [[-1.12, -0.84, 0.06, 0.05], [0.86, -0.84, 0.04, 0.05]]), M({ r: 0.3 })); K.add(sc.add(ve, ['villi']), trunk(-1.25, 0.32, 0.085, 0x3157c0, 0x101c5a, [[-0.8, -0.84, -0.04, 0.05], [1.16, -0.84, -0.05, 0.05]]), M({ r: 0.3 }));
    const nu = K.part(B, 'nutri', 'المواد المغذية', 99, 'يتم امتصاص معظمها من الأمعاء الدقيقة إلى مجرى الدم عبر الخملات المعوية.', [0, 0, 1], 0.4), nuG = sc.add(nu, ['villi']), nN = LOW ? 26 : 42, nL2 = LOW ? 12 : 20, nuI = swarm(K, nuG, nN, bead(10), 0xffd23c, { ei: 0.3 }), faI = swarm(K, nuG, nL2, bead(10, 0.06), 0xff8a2a, { ei: 0.25 });
    /* عصارات الأعضاء الملحقة: قطيرات خضراء في القناة الصفراوية وزرقاء في البنكرياسية */
    const nJ = LOW ? 10 : 16, biI = swarm(K, sc.add(du1, ['acc'], kA), nJ, bead(9), 0xb6ff4a, { ei: 0.4 }), paI = swarm(K, sc.add(du2, ['acc'], kA), nJ, bead(9), 0x8ff0ff, { ei: 0.4 });

    /* ---- التسميات ---- */
    const T = (g, t, a, p, own) => tag(K, g, t, a, p, own);
    T(tgG, 'اللسان', [-0.2, 1.09, 0.08], [-1.6, 1.3, 0.4]); T(teG, 'الأسنان', [-0.35, 1.145, 0.03], [-1.6, 1.6, 0.4]); T(glG, 'غدد لعابية', [0.21, 1.15, 0.15], [1.6, 1.4, 0.4]); T(thG, 'البلعوم', [0.1, 1.1, -0.03], [1.5, 1.1, 0.4]); T(epG, 'لسان المزمار', [-0.03, 1.07, 0.04], [-1.5, 0.9, 0.4]); T(wpG, 'القصبة الهوائية', [-0.06, 0.7, 0.09], [-1.5, 0.6, 0.4]);
    T(esG, 'المريء', [0.05, 0.6, 0.02], [1.5, 0.7, 0.4], true); T(stG, 'المعدة', [0.6, 0.02, 0.17], [1.6, 0.1, 0.4], true); T(lvG, 'الكبد', [-0.62, 0.05, 0.3], [-1.6, 0.2, 0.4], true); T(gbG, 'الحوصلة الصفراوية', [-0.48, -0.36, 0.24], [-1.6, -0.3, 0.4]); T(pnG, 'البنكرياس', [0.12, -0.53, 0.0], [1.6, -0.4, 0.4], true); T(siG, 'الأمعاء الدقيقة', [0.05, -1.1, 0.29], [1.6, -1.0, 0.4], true); T(coG, 'القولون', [0.78, -0.95, 0.12], [1.6, -0.8, 0.4]); T(ap.children[0], 'الزائدة الدودية', [-0.6, -1.74, 0.17], [-1.6, -1.6, 0.4]); T(re.children[0], 'المستقيم', [0.02, -1.88, 0.06], [1.5, -1.8, 0.4]);
    T(lvA, 'الكبد', [-0.62, 0.05, 0.3], [-1.6, 0.8, 0.4], true); T(sc.pick('bileduct', 'acc'), 'القناة الصفراوية', [-0.2, -0.36, 0.05], [1.5, 0.3, 0.4]); T(sc.pick('panduct', 'acc'), 'القناة البنكرياسية', [0.3, -0.46, -0.05], [1.6, -0.6, 0.4]); T(sc.pick('pancreas', 'acc'), 'البنكرياس', [0.42, -0.36, -0.08], [1.6, -0.1, 0.4], true); T(sc.pick('small', 'acc'), 'الأمعاء الدقيقة', [-0.42, -0.6, -0.08], [-1.6, -0.8, 0.4], true);
    T(sc.pick('muscle', 'peris'), 'العضلات الملساء', [-0.74, 0.5, 0.0], [-1.6, 0.6, 0.4]); T(sc.pick('eso', 'peris'), 'المريء', [0.3, -0.9, -0.38], [1.5, -0.8, 0.4], true); const fdT = sc.pick('food', 'peris'); T(fdT, 'الطعام', [0.3, 0.1, 0.4], [1.5, 0.3, 0.4], true);
    T(sc.pick('cardiac', 'stom'), 'العضلة العاصرة الفؤادية', [0.1, 0.225, 0.012], [-1.6, 1.2, 0.4]); T(sc.pick('pyloric', 'stom'), 'العضلة العاصرة البوابية', [-0.03, -0.33, 0.012], [-1.6, -0.6, 0.4]); T(sc.pick('stomach', 'stom'), 'المعدة', [0.645, -0.02, 0.0], [1.6, 0.2, 0.4], true); T(sc.pick('chyme', 'stom'), 'الكيموس', [0.42, -0.26, 0.06], [1.6, -0.6, 0.4]); T(sc.pick('pepsin', 'stom'), 'الببسين', [0.5, 0.12, -0.14], [1.6, 0.8, 0.4]);
    T(sc.pick('villi', 'villi'), 'الخملات المعوية', [-0.98, 0.35, 0.14], [-1.6, 1, 0.4]); T(sc.pick('caps', 'villi'), 'شبكة من الشعيرات الدموية', [0.22, 0.4, 0.08], [1.6, 0.8, 0.4]); T(sc.pick('lacteal', 'villi'), 'الوعاء الليمفي', [0.02, -0.1, 0.12], [1.6, 0, 0.4]); T(sc.pick('artery', 'villi'), 'شريان', [-0.55, -1.03, 0.4], [-1.6, -0.9, 0.4]); T(sc.pick('vein', 'villi'), 'وريد', [0.55, -1.25, 0.41], [1.6, -1.2, 0.4]);

    /* ================= الحركة والخطوات ================= */
    B.root.rotation.set(0.03, 0.12, 0);
    const fr = framer(B), pt = V(0, 0, 0), sd = Array.from({ length: 60 }, () => [R(), R(), R(), R()]); let step = -1, last = null;
    const mthC = curve([[-0.36, 1.115, 0.03], [-0.2, 1.125, 0.05], [-0.04, 1.12, 0.03], [0.07, 1.06, 0.01], [0.09, 0.98, 0], ...G.ES.slice(1)]), bdC = curve(BD), hdC = curve(HD), pdC = curve(PD), inC = curve([[0.045, 0.42, -0.05], [0.13, 0.27, -0.05], [0.24, 0.14, -0.04], [0.37, 0.05, -0.02], [0.42, -0.16, 0]]), capL = curve([[-0.72, 0.1, 0.5], [-0.3, 0.1, 0.1], [-0.05, 0.2, 0.16], [0.24, 0.1, 0.06], [0.24, -0.5, 0.05], [0.3, -0.95, 0.16], [0.34, -1.24, 0.33], [1.4, -1.24, 0.33]]);
    const pose = t => {
      u.uT.value = t; const now = sc.now;
      if (now === 'tract') { const off = apart(); u.uB.value = ((t * 0.16) % 1) * 1.5 - 0.25; for (let i = 0; i < nF; i++) { const q = ((i + sd[i][0] * 0.6) / nF + t * 0.012) % 1, k = q * 400, j = min(399, Math.floor(k)); pt.copy(wayP[j]).lerp(wayP[j + 1], k - j); place(bits, i, [pt.x + 0.025 * (sd[i][1] - 0.5), pt.y + 0.025 * (sd[i][2] - 0.5), pt.z], [i, i * 2, 0], off ? 1e-4 : 0.024 + 0.012 * sd[i][3]); } }
      else if (now === 'mouth') {
        /* مضغ ثم بلع: يميل لسان المزمار لحظة عبور اللقمة البلعوم */
        const c = ((t * 0.2) % 1), chew = step === 3 ? 0.12 : 0.55, m = c < chew ? 0.16 * sst(0, 0.1, c) + 0.02 * sin(t * 7) : 0.16 + 0.84 * (c - chew) / (1 - chew); mthC.getPointAt(cl(m, 0, 1), pt); bolM.position.copy(pt); if (c < chew) bolM.position.y += 0.012 * sin(t * 9); const vis = sst(0, 0.03, c) * (pt.y > 0.9 ? 1 : 0); bolM.scale.setScalar(max(1e-3, vis * (1 - 0.18 * sst(0.25, 0.4, m)))); bolM.rotation.set(t * 0.5, t * 0.3, 0);
        const cover = sst(0.26, 0.34, m) * sst(0.62, 0.5, m); flap.rotation.z = 0.2 - 1.6 * cover; u.uB.value = m > 0.4 ? (m - 0.4) / 0.6 * 1.15 : -1;
      } else if (now === 'peris') { const c = (t * 0.16 + 0.2) % 1, y = c * 1.3 - 0.14; u.uB.value = y; bolP.position.set(0, H0 - 2 * H0 * y + OFF, 0.02); bolP.rotation.set(0.2 * sin(t * 0.7), 0.3 * sin(t * 0.5), 0.12 * sin(t * 0.9)); const l = fdT.userData.tag; if (l) l.position.y = bolP.position.y - 0.1; }
      else if (now === 'stom') {
        for (let i = 0; i < nP; i++) { const s = sd[i % 60], f = (s[0] + t * 0.16) % 1, g = glnd[i], a = 0.2 * f; place(peI, i, [mix(g[0], 0.36, a + 0.25 * f), mix(g[1], -0.14, f * f), mix(-0.1, 0.0, f)], null, 0.0155 * sst(0, 0.12, f) * sst(1, 0.9, f)); }
        for (let i = 0; i < nC2; i++) { const s = sd[(i * 3) % 60], f = (i / nC2 + t * 0.055) % 1; if (f < 0.35) { const q = f / 0.35; inC.getPointAt(q, pt); pt.x += 0.1 * sst(0.5, 1, q) * (s[1] - 0.4); } else { const w = (f - 0.35) / 0.65, a = w * 9 + i * 2; pt.set(0.36 + 0.17 * cos(a) * (0.4 + 0.6 * s[1]), -0.24 + 0.075 * sin(a * 1.3) * (0.4 + 0.6 * s[2]) - 0.03, 0.045 + 0.015 * sin(a)); } place(chI, i, [pt.x, pt.y, pt.z], [i + t, i * 2, t], (0.02 + 0.014 * s[3]) * sst(0, 0.04, f) * (1 - 0.75 * sst(0.4, 1, f)) * sst(1, 0.96, f)); }
      } else if (now === 'acc') {
        for (let i = 0; i < nJ; i++) { const f = (i / nJ + t * 0.09) % 1; (i % 3 ? bdC : hdC).getPointAt(f, pt); place(biI, i, [pt.x, pt.y, pt.z + 0.024], null, 0.0145 * sst(0, 0.06, f) * sst(1, 0.94, f)); pdC.getPointAt(f, pt); place(paI, i, [pt.x, pt.y, pt.z + 0.018], null, 0.013 * sst(0, 0.06, f) * sst(1, 0.94, f)); }
      } else if (now === 'villi') {
        for (let i = 0; i < nN; i++) { const s = sd[i], f = (i / nN + t * 0.06) % 1, y0 = -0.45 + 1.25 * s[1], side = i % 2 ? 1 : -1; if (f < 0.3) { const q = f / 0.3; pt.set(side * mix(0.78 + 0.35 * s[2], 0.4, q), mix(1.35 - 0.4 * s[3], y0, sst(0, 1, q)), mix(0.55, 0.12, q) + 0.1 * sin(q * 5 + i)); } else if (f < 0.42) { const q = (f - 0.3) / 0.12; pt.set(side * mix(0.4, 0.24, q), y0, mix(0.12, 0.08, q)); } else { const q = (f - 0.42) / 0.58; if (side < 0 && q < 0.25) pt.set(mix(-0.24, 0.24, q / 0.25), y0 + 0.06 * sin(q * 12), 0.06 + 0.16 * sin(PI * q / 0.25)); else { const w = side < 0 ? (q - 0.25) / 0.75 : q; capL.getPointAt(0.52 + 0.48 * w, pt); if (w < 0.45) { pt.x = 0.24; pt.y = mix(y0, -0.6, w / 0.45); pt.z = 0.09; } else capL.getPointAt(0.68 + 0.32 * (w - 0.45) / 0.55, pt); } } place(nuI, i, [pt.x, pt.y, pt.z], null, 0.034 * sst(0, 0.05, f) * sst(1, 0.95, f)); }
        for (let i = 0; i < nL2; i++) { const s = sd[59 - i], f = (i / nL2 + t * 0.045) % 1, y0 = -0.35 + 0.95 * s[1], side = i % 2 ? 1 : -1; if (f < 0.45) { const q = f / 0.45; pt.set(side * mix(0.9, 0.05, sst(0, 1, q)), mix(1.2, y0, sst(0, 0.8, q)), mix(0.6, 0.12, q)); } else { const q = (f - 0.45) / 0.55; pt.set(0.01, mix(y0, -1.42, min(1, q * 1.5)), mix(0.12, 0.38, sst(0.3, 0.66, q))); if (q > 0.66) pt.set(-(q - 0.66) / 0.34 * 1.35, -1.43, 0.4); } place(faI, i, [pt.x, pt.y, pt.z], null, 0.042 * sst(0, 0.05, f) * sst(1, 0.95, f)); }
      }
    };
    const TR0 = ['eso', 'stomach', 'liver', 'gall', 'pancreas', 'small', 'colon', 'rectum', 'appendix', 'throat', 'tongue', 'teeth', 'glands', 'epig', 'windpipe', 'body'], MO = ['tongue', 'teeth', 'glands', 'throat', 'epig', 'windpipe', 'eso', 'food', 'body'];
    const MAP = ['tract', 'mouth', 'mouth', 'mouth', 'peris', 'stom', 'stom', 'acc', 'acc', 'villi', 'villi', 'tract', 'tract'];
    const NM = { '-1': ['eso', 'stomach', 'liver', 'gall', 'pancreas', 'small', 'colon', 'rectum'], 0: ['tongue', 'eso', 'stomach', 'small', 'colon'], 1: ['tongue', 'teeth', 'throat', 'eso'], 2: ['glands', 'tongue', 'teeth'], 3: ['epig', 'windpipe', 'throat', 'eso'], 4: ['muscle', 'food', 'eso'], 5: ['cardiac', 'stomach', 'pyloric'], 6: ['pepsin', 'chyme', 'pyloric'], 7: ['pancreas', 'panduct', 'small'], 8: ['liver', 'gall', 'bileduct', 'small'], 9: ['villi', 'caps', 'lacteal'], 10: ['caps', 'lacteal', 'artery', 'vein'], 11: ['colon', 'rectum', 'appendix', 'small'], 12: ['eso', 'stomach', 'small', 'colon', 'tongue'] };
    const SN = { mouth: MO, peris: ['muscle', 'food', 'eso'], stom: ['cardiac', 'pyloric', 'stomach', 'chyme', 'pepsin'], acc: ['liver', 'gall', 'bileduct', 'pancreas', 'panduct', 'small'], villi: ['villi', 'caps', 'lacteal', 'artery', 'vein'], tract: NM[-1] };
    const FIT = { tract: LOW ? [[0, 0, 0], 1.95] : null, mouth: [[-0.1, -0.1, 0], 1.42], peris: [[0, -0.1, 0], 1.85], stom: [[-0.05, -0.1, 0], 1.62], acc: [[0.1, -0.1, 0], 1.75], villi: [[0, -0.15, 0], 1.85] };
    const go = (i, act) => {
      act = act || 'all'; step = i; sc.set(MAP[i] || (act !== 'all' ? sc.of(act) : 'tract'));
      const n = i < 0 ? SN[sc.now] : NM[i]; B.parts.forEach(p => { const k = p.userData.key; p.userData.mute = n.indexOf(k) < 0 && k !== act; }); sc.mute(null);
      const v = i === 11 ? [[0, -1.0, 0], 1.45] : FIT[sc.now]; fr.go(v ? v[0] : null, v ? v[1] : 0); if (!B.upd || last === null) pose({ 1: 1, 2: 1, 3: 2.2, 4: 1.7 }[i] || 2.6);
    };
    K.idle(B, t => { last = t; pose(t); fr.tick(t); });
    B.root.userData.onActive = k => { if (step < 0) go(-1, k); };
    K.views(B, {
      xray: ['stomach', 'liver', 'colon', 'small', 'eso', 'rectum'],
      cutaway: { parts: ['stomach', 'liver', 'colon', 'small', 'eso', 'rectum', 'pancreas', 'gall'], normal: [0, 0, -1], point: [0, 0, ZC] },
      steps: [
        { caption: 'للجهاز الهضمي ثلاث وظائف رئيسة: يقطع الطعام ويطحنه، ويحلله إلى مواد مغذية يسهل امتصاصها، ثم يتخلص من المواد التي لا يمكن هضمها.', sourcePage: 94, parts: TR0 },
        { caption: 'الفم: يبدأ الهضم الميكانيكي بمضغ الطعام وتقطيعه قطعا صغيرة، ثم تدفعه حركة اللسان إلى الجزء العلوي من المريء.', sourcePage: 94, parts: ['tongue', 'teeth', 'throat', 'food', 'eso', 'body'] },
        { caption: 'يبدأ الهضم الكيميائي في الفم: يحلل إنزيم الأميليز الموجود في اللعاب جزيئات النشا المعقدة إلى سكريات بسيطة.', sourcePage: 95, parts: ['glands', 'tongue', 'teeth', 'food', 'body'] },
        { caption: 'عند البلع يغطي لسان المزمار القصبة الهوائية حتى لا يدخل الطعام إليها ويسبب الغصة.', sourcePage: 95, parts: ['epig', 'windpipe', 'throat', 'food', 'eso', 'body'] },
        { caption: 'الحركة الدودية: تنقبض العضلات الملساء خلف الطعام وتنبسط أمامه بتتابع، فتدفعه عبر المريء ثم على طول القناة الهضمية.', sourcePage: 95, parts: ['muscle', 'food', 'eso'] },
        { caption: 'يدخل الطعام المعدة عبر العضلة العاصرة الفؤادية، وتتكون جدرانها من ثلاث طبقات متداخلة من العضلات الملساء تفتت الطعام وتخلطه بإفرازات الغدد.', sourcePage: 95, parts: ['cardiac', 'stomach', 'food', 'pyloric', 'chyme', 'pepsin'] },
        { caption: 'الوسط الداخلي للمعدة شديد الحموضة، ودرجة حموضته 2، وهو ضروري لعمل الببسين الذي يهضم البروتينات. ويتحرك الكيموس ببطء عبر العضلة العاصرة البوابية إلى الأمعاء الدقيقة.', sourcePage: 96, parts: ['pepsin', 'chyme', 'pyloric', 'stomach', 'food', 'cardiac'] },
        { caption: 'يفرز البنكرياس إنزيمات تهضم الكربوهيدرات والبروتينات والدهون، وسائلا قلويا يرفع الرقم الهيدروجيني في الأمعاء الدقيقة إلى أكثر من 7.', sourcePage: 97, parts: ['pancreas', 'panduct', 'small'] },
        { caption: 'ينتج الكبد المادة الصفراء التي تساعد على تحليل الدهون، ويخزن الزائد منها في الحوصلة الصفراوية إلى أن تحتاج إليها الأمعاء الدقيقة.', sourcePage: 97, parts: ['liver', 'gall', 'bileduct', 'small'] },
        { caption: 'الأمعاء الدقيقة أطول جزء في القناة الهضمية، وفي بطانتها خملات تشبه الأصابع تزيد مساحة سطحها لتصبح بمساحة ملعب تنس تقريبا.', sourcePage: 99, parts: ['villi', 'caps', 'lacteal', 'artery', 'vein', 'nutri'] },
        { caption: 'الامتصاص: تنتشر المواد المغذية إلى الشعيرات الدموية داخل الخملة، ويمتص الوعاء الليمفي الدهون المهضومة لينقلها إلى الأوردة.', sourcePage: 99, parts: ['nutri', 'caps', 'lacteal', 'artery', 'vein'] },
        { caption: 'يمتص القولون الماء مما تبقى من الكيموس فيصبح صلب القوام، وتدفعه الحركة الدودية نحو المستقيم للتخلص منه.', sourcePage: 99, parts: ['colon', 'rectum', 'appendix', 'small'] },
        { caption: 'مدة بقاء الطعام: 5-30 ثانية في الفم، و10 ثوان في المريء، و2-24 ساعة في المعدة، و3-4 ساعات في الأمعاء الدقيقة، و18-48 ساعة في الأمعاء الغليظة.', sourcePage: 100, parts: TR0 }
      ],
      onStep: i => go(i)
    });
    go(-1);
  });

  /* =================================================================
   * 4-2 الهرم الغذائي الجديد (الشكل 4-10): هرم متدرج بأشرطة ملونة، وعلى درجاته أغذية كل مجموعة
   * ================================================================= */
  const EX2 = { order: [], axis: [0, 0, 1], gap: 0.05, fixed: ['fruit', 'plinth', 'carb', 'sugar', 'fat', 'fatty', 'gly', 'prot', 'amino'], out: { grains: [-1, -0.25, 0], veg: [-0.55, 1, 0], oils: [0.15, 1, 0], milk: [1, 0.75, 0], meat: [1, -0.25, 0] } };
  D('b22_4_2', {
    name: 'الهرم الغذائي ونواتج هضم المغذيات', chapter: 4, lesson: '4-2', sourcePage: 104, explode: EX2,
    alt: 'مجسم للهرم الغذائي الجديد كما في الشكل 4-10: ستة أشرطة ملونة تلتقي في القمة، وعلى درجاتها أغذية منحوتة لكل مجموعة: الحبوب والخضراوات والفاكهة والزيوت والحليب ومشتقاته واللحوم والبقوليات، ثم مشاهد لتحلل الكربوهيدرات والدهون والبروتينات إلى وحدات صغيرة.'
  }, (K, B) => {
    const sc = scenes(B, 'pyr'), R = K.rng(9), M = o => U.vc(K, Object.assign({ r: 0.42, m: 0.02 }, o || {})), L = lin, seg = K.seg;
    const TOP = 1.5, BOT = -1.3, HX = 1.78, tAt = y => (TOP - y) / (TOP - BOT), FR = [0, 0.255, 0.48, 0.645, 0.715, 0.875, 1], bx = (i, y) => (FR[i] * 2 - 1) * HX * tAt(y), mid = (i, y) => (bx(i, y) + bx(i + 1, y)) / 2;
    /* مقطع الهرم الجانبي المتدرج: [الارتفاع، العمق الأمامي] بحواف مدورة */
    const Y1 = -0.86, Y2 = -0.24, PF = [[BOT, 0.98], [-1.0, 0.97], [-0.9, 0.955], [Y1, 0.91], [Y1 + 0.004, 0.8], [Y1 + 0.004, 0.66], [Y1 + 0.02, 0.61], [-0.7, 0.595], [-0.4, 0.58], [-0.28, 0.565], [Y2, 0.53], [Y2 + 0.004, 0.44], [Y2 + 0.004, 0.35], [Y2 + 0.02, 0.31], [0.1, 0.27], [0.5, 0.2], [1.0, 0.105], [1.35, 0.035], [1.47, 0.012]];
    const band = (i, hi, lo) => {
      const m = LOW ? 24 : 36, P = [], N = [], C = [], I = [], k = new THREE.Color(), st = []; PF.forEach((p, q) => { if (q) { const a = PF[q - 1], n = q > 13 ? 3 : 1; for (let e = 1; e <= n; e++) st.push([mix(a[0], p[0], e / n), mix(a[1], p[1], e / n)]); } else st.push(p); });
      st.forEach((p, q) => { const t = tAt(p[0]), g = 0.013 * min(1, t * 3), x0 = bx(i, p[0]) + g, x1 = bx(i + 1, p[0]) - g, zf = p[1], zb = -0.62 * t, cx = (x0 + x1) / 2, cz = (zf + zb) / 2, hx = max(0.002, (x1 - x0) / 2), hz = max(0.004, (zf - zb) / 2), rr = min(0.045, hx * 0.8, hz * 0.8);
        for (let j = 0; j <= m; j++) { const a = (j % m) / m * 2 * PI + PI / m, c = cos(a), s = sin(a), l = max(abs(c), abs(s)), ux = cl(c / l * 1.18, -1, 1), uz = cl(s / l * 1.18, -1, 1); let x = ux * hx, z = uz * hz; const ex = abs(x) - (hx - rr), ez = abs(z) - (hz - rr); if (ex > 0 && ez > 0) { const d = hypot(ex, ez), f = min(1, rr / d); x = Math.sign(x) * (hx - rr + ex * f); z = Math.sign(z) * (hz - rr + ez * f); } P.push(cx + x, p[0], cz + z); k.copy(lo).lerp(hi, cl(0.35 + 0.35 * (1 - t) + 0.5 * sst(-0.2, 0.6, zf - 0.2) * (z > 0 ? 1 : 0) - 0.12 + (q === 4 || q === 5 ? -0.2 : 0), 0, 1)); C.push(k.r, k.g, k.b); if (q && j < m) { const b = q * (m + 1) + j, e = b - m - 1; I.push(e, b, e + 1, e + 1, b, b + 1); } } });
      /* قاعدة وقمة مغلقتان */
      const n = st.length - 1, w = m + 1; [[0, 1], [n, -1]].forEach(q => { const c = P.length / 3; let sx = 0, sz = 0; for (let j = 0; j < m; j++) { sx += P[(q[0] * w + j) * 3]; sz += P[(q[0] * w + j) * 3 + 2]; } P.push(sx / m, st[q[0]][0], sz / m); C.push(hi.r, hi.g, hi.b); for (let j = 0; j < m; j++) q[1] > 0 ? I.push(c, q[0] * w + j, q[0] * w + j + 1) : I.push(c, q[0] * w + j + 1, q[0] * w + j); });
      return geom(P, null, C, I);
    };
    /* ---- أدوات نحت الأغذية ---- */
    const mv = (g, p, r, s) => U.moved(g, p, r, s), col = (g, f) => tint(g, f), one = c => { const k = L(c); return C => C.copy(k); };
    const two = (a, b, f) => { const p = L(a), q = L(b); return (C, ao, x, y, z) => C.copy(p).lerp(q, cl(f(x, y, z, ao), 0, 1)); };
    const spin = (pr, n) => { const g = new THREE.LatheGeometry(pr.map(p => new THREE.Vector2(max(1e-4, p[0]), p[1])), seg(n || 28)); g.computeVertexNormals(); return g; }, prof = (c, n) => K.smoothProfile(c, LOW ? Math.round(n * 0.65) : n);
    const ball = (n, m) => new THREE.SphereGeometry(1, LOW ? max(6, Math.round(n * 0.65)) : n, LOW ? max(4, Math.round(m * 0.65)) : m);
    const warp = (g, f) => { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const p = f(a.getX(i), a.getY(i), a.getZ(i)); a.setXYZ(i, p[0], p[1], p[2]); } g.computeVertexNormals(); return g; };
    const ns = (x, y, z, f) => sin(x * f + 1.9 * sin(y * f * 0.8)) * sin(y * f * 1.1 + 1.7 * sin(z * f * 0.9)) * 0.6 + 0.4 * sin(z * f * 1.3 + 2 * sin(x * f * 0.7));
    const pile = (n, r, h, one) => { const g = []; for (let i = 0; i < n; i++) { const a = i * 2.4, q = sqrt((i + 0.5) / n), d = r * q * (0.92 + 0.12 * R()); g.push(one(i, [d * cos(a), h * (1 - q * q) + 0.01 * R(), d * sin(a)])); } return g; };
    const FOOD = {
      loaf() { /* رغيف خبز مقطوع يظهر لبه، وشريحة أمامه */
        const f = uni(0.05, ...[-0.2, -0.07, 0.07, 0.19].map((x, i) => ell(x, 0.15 + 0.012 * (i % 2), 0, 0.13, 0.13, 0.15)), rc([-0.19, 0.09, 0], [0.19, 0.09, 0], 0.09, 0.09, [1, 1, 1.5])), cr = L(0xb8692a), dk = L(0x6b3410), cm = L(0xffeec8), cm2 = L(0xf3cf92);
        const t = cx => (C, ao, x, y, z) => { const d = f(x, y, z), n = ns(x, y, z, 30); if (abs(x - cx) < 0.007 || abs(x - cx + 0.04) < 0.005 && cx > 0.2) C.copy(d > -0.016 ? cr : cm).lerp(cm2, d > -0.016 ? 0 : 0.35 + 0.35 * ns(y, z, x, 60)); else C.copy(dk).lerp(cr, cl(0.2 + 0.8 * ao + 0.15 * n, 0, 1)).lerp(cm, 0.45 * sst(0.93, 1, abs(sin(x * 24 + 0.4))) * sst(0.2, 0.26, y)); };
        const a = net((x, y, z) => max(smax(f(x, y, z), -y, 0.02), x - 0.12), [-0.36, -0.02, -0.2], [0.16, 0.31, 0.2], 0.0195, t(0.12), 0.06, 1.5), b = net((x, y, z) => max(smax(f(x - 0.06, y, z), -y, 0.02), abs(x) - 0.02), [-0.04, -0.02, -0.2], [0.04, 0.31, 0.2], 0.0145, (C, ao, x, y, z) => { const d = f(x - 0.06, y, z); C.copy(d > -0.014 ? cr : cm).lerp(cm2, d > -0.014 ? 0 : 0.35 + 0.35 * ns(y, z, x, 60)); }, 0.06, 1.4);
        return U.merge([mv(a, [0, 0, 0], [0, -0.55, 0]), mv(b, [0.24, 0.005, 0.14], [0.0, -0.95, -0.28])]); },
      biscuits() { const g = []; [0, 1, 2, 3].forEach(i => { const q = col(warp(spin(prof([[0, 0], [0.1, 0.0], [0.128, 0.018], [0.122, 0.036], [0.08, 0.044], [0, 0.042]], 14), 26), (x, y, z) => { const a = Math.atan2(z, x), k = 1 + 0.03 * cos(a * 14); return [x * k, y, z * k]; }), two(0xe0a455, 0xa86a28, (x, y, z) => 0.35 + 0.5 * sst(0.1, 0.13, hypot(x, z)) + 0.2 * ns(x, y, z, 40))); const dots = []; for (let j = 0; j < 7; j++) { const a = j * 1.05, r = j ? 0.062 : 0; dots.push(col(mv(ball(7, 5), [r * cos(a), 0.042, r * sin(a)], null, [0.012, 0.007, 0.012]), one(0x4a2410))); } const s = i < 3 ? [[0.01 * (i % 2), i * 0.043, 0.006 * i], [0, i, 0]] : [[0.13, 0.115, 0.08], [0, 0, -1.25]]; g.push(...[q, ...dots].map(e => mv(e, s[0], s[1]))); }); return U.merge(g); },
      bowl(c, r) { return col(spin(prof([[0, 0.0], [0.09, 0], [0.1, 0.02], [0.17, 0.07], [0.215, 0.15], [0.222, 0.2], [0.212, 0.203], [0.2, 0.15], [0.12, 0.09], [0, 0.085]], 30).map(p => [p[0] * r, p[1] * r]), 40), two(0xfbf6ea, c, (x, y) => (y > 0.125 * r && y < 0.165 * r ? 1 : 0))); },
      rice() { const g = [FOOD.bowl(0xd9822b, 1.12), col(mv(ball(24, 14), [0, 0.18, 0], null, [0.2, 0.13, 0.2]), one(0xe9dfc4))]; const n = LOW ? 90 : 190; for (let i = 0; i < n; i++) { const a = i * 2.4, q = sqrt((i + 0.5) / n), ph = q * 1.42, d = [sin(ph) * cos(a), cos(ph), sin(ph) * sin(a)]; g.push(col(mv(ball(7, 5), [d[0] * 0.205, 0.18 + d[1] * 0.135, d[2] * 0.205], [R() * 3, R() * 3, R() * 3], [0.0095, 0.03, 0.0095]), one(i % 5 ? 0xfffaf0 : 0xf0e6cc))); } return U.merge(g); },
      flakes() { return U.merge(pile(LOW ? 16 : 26, 0.14, 0.13, (i, p) => { const s = 0.045 + 0.02 * R(), e = R() * 6; return col(mv(warp(ball(12, 8), (x, y, z) => { const k = 1 + 0.16 * sin(Math.atan2(z, x) * 3 + e) + 0.1 * sin(Math.atan2(z, x) * 5 + e * 2); return [x * k, y * 0.16 + 0.38 * (x * x * 0.8 - z * z * 0.4) + 0.05 * sin(x * 7 + e), z * k]; }), [p[0], p[1] + 0.03, p[2]], [0.7 * (R() - 0.5), R() * 6, 0.7 * (R() - 0.5)], s), two(0xf6b638, 0xc97a18, (x, y, z) => 0.4 + 0.5 * ns(x, y, z, 50))); })); },
      pasta() { /* أقلام معكرونة مجوفة */
        const pen = () => { const o = [], n = LOW ? 9 : 14; o.push([0.024, -0.075], [0.034, -0.075], [0.034, 0.075], [0.024, 0.075], [0.024, -0.075]); const g = new THREE.LatheGeometry(o.flatMap((p, i) => i ? [new THREE.Vector2(p[0], p[1]), new THREE.Vector2(p[0], p[1])].slice(0, i < 4 ? 2 : 1) : [new THREE.Vector2(p[0], p[1])]), n), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) + a.getX(i) * 0.9); g.computeVertexNormals(); return g; };
        return U.merge(pile(LOW ? 13 : 19, 0.15, 0.11, (i, p) => col(mv(pen(), [p[0], p[1] + 0.034, p[2]], [PI / 2 + 0.35 * (R() - 0.5), 0, i * 1.1 + R()].slice(0, 3), 1), two(0xf3c766, 0xd89a38, (x, y, z) => 0.35 + 0.4 * sin(x * 260 + z * 120))))); },
      broccoli() { const fl = [[0, 0.33, 0, 0.12], [-0.12, 0.27, 0.03, 0.095], [0.12, 0.28, 0.02, 0.1], [0.02, 0.27, 0.12, 0.095], [0, 0.27, -0.11, 0.095], [-0.075, 0.33, 0.08, 0.075], [0.085, 0.35, 0.075, 0.07]], st = uni(0.03, rc([0, 0, 0], [0, 0.16, 0], 0.052, 0.06), ...fl.slice(1, 5).map(p => rc([0, 0.12, 0], [p[0] * 0.8, 0.22, p[2] * 0.8], 0.034, 0.04))); const hd = (x, y, z) => { let d = 9; fl.forEach(p => { d = min(d, hypot(x - p[0], (y - p[1]) * 1.12, z - p[2]) - p[3]); }); if (d > 0.05) return d; return d + 0.0115 * sin(x * 78 + 2 * sin(y * 41)) * sin(y * 82 + 2 * sin(z * 37)) * sin(z * 76 + 2 * sin(x * 43)); };
        return net((x, y, z) => min(max(st(x, y, z), -y), hd(x, y, z)), [-0.25, -0.02, -0.24], [0.26, 0.48, 0.25], 0.0172, (C, ao, x, y, z) => { if (hd(x, y, z) < 0.006) C.copy(L(0x0f3a12)).lerp(L(0x4c9a34), cl(0.02 + 1.05 * ao + 0.12 * ns(x, y, z, 60), 0, 1)); else C.copy(L(0x7da04a)).lerp(L(0xc9dc94), cl(ao, 0, 1)); }, 0.034, 1.2); },
      carrot() { const pr = []; for (let i = 0; i <= 26; i++) { const t = i / 26; pr.push([0.066 * Math.pow(sin(PI * Math.pow(1 - t, 0.42) * 0.94 + 0.06), 0.55) * (1 - 0.72 * t) * (1 + 0.035 * sin(t * 60 + 3 * sin(t * 17))), -t * 0.44]); } pr[0][0] = 0.012; const g = [col(spin(pr.reverse(), 20), two(0xf07818, 0xa9440a, (x, y) => 0.12 + 0.7 * sst(0.75, 1, abs(sin(y * 68 + 3 * sin(y * 17))))))]; for (let i = 0; i < 7; i++) { const a = i * 0.9; g.push(col(U.tubeGeo(K, [[0, -0.01, 0], [0.02 * cos(a), 0.06, 0.02 * sin(a)], [0.07 * cos(a), 0.15 + 0.02 * (i % 3), 0.07 * sin(a)]], 0.011, t => 0.8 + 1.1 * sin(PI * t) - 0.5 * t, 10, 6), one(i % 2 ? 0x3f8a2e : 0x5aa83c))); } return U.merge(g); },
      beans() { const c = [0x8a1f24, 0xe9c98a, 0x5a2a18, 0xd9a24a]; return U.merge([FOOD.bowl(0x3f9a45, 1.05), col(mv(ball(20, 12), [0, 0.165, 0], null, [0.19, 0.06, 0.19]), one(0x3a1a10)), ...pile(LOW ? 26 : 40, 0.18, 0.075, (i, p) => col(mv(warp(ball(12, 8), (x, y, z) => [x, y + 0.35 * x * x, z]), [p[0], p[1] + 0.175, p[2]], [R() * 6, R() * 6, R() * 6], [0.04, 0.023, 0.025]), one(c[i % 4])))]); },
      pumpkin() { return U.merge([col(warp(ball(44, 22), (x, y, z) => { const a = Math.atan2(z, x), r = hypot(x, z), k = 1 - 0.1 * Math.pow(abs(cos(a * 4.5)), 5) ; const d = 1 - 0.32 * exp(-r * r * 9); return [x * k * 0.17, y * 0.125 * d + 0.12, z * k * 0.17]; }), two(0xf08a1c, 0xa34a0a, (x, y, z) => 0.85 * Math.pow(abs(cos(Math.atan2(z, x) * 4.5)), 6))), col(U.tubeGeo(K, [[0, 0.19, 0], [0.005, 0.24, 0], [0.035, 0.28, 0.01]], 0.022, t => 1.2 - 0.5 * t, 8, 7), one(0x5d7a32))]); },
      apple() { return U.merge([col(warp(ball(34, 24), (x, y, z) => { const r = hypot(x, z), a = Math.atan2(z, x); const k = 1 - 0.13 * (y < 0 ? y * y : 0) + (y < -0.4 ? 0.03 * cos(a * 5) : 0); const yy = y - 0.36 * exp(-r * r * 11) * (y > 0 ? 1 : 0) + 0.24 * exp(-r * r * 12) * (y < 0 ? 1 : 0); return [x * k * 0.165, yy * 0.152 + 0.145, z * k * 0.165]; }), (C, ao, x, y, z) => { const a = Math.atan2(z, x), s = 0.5 + 0.5 * sin(a * 23 + 3 * sin(a * 7)) , t = sst(0.02, 0.09, hypot(x, z)); C.copy(L(0xd9b83a)).lerp(L(0xc01f24), cl(t * (0.72 + 0.3 * s) + 0.1 * sin(a * 2), 0, 1)).multiplyScalar(0.65 + 0.35 * sst(0, 0.12, y)); }), col(U.tubeGeo(K, [[0, 0.22, 0], [0.004, 0.27, 0], [0.025, 0.325, 0.005]], 0.0085, t => 0.8 + 0.6 * t * t, 8, 6), one(0x4a2c14)), col(mv(warp(ball(12, 8), (x, y, z) => [x * 0.085, y * 0.008 + 0.03 * x * x, z * 0.036 * (1 - 0.5 * x)]), [0.085, 0.3, 0.01], [0, 0.3, 0.5]), one(0x4f9a36))]); },
      peach() { /* نصف دراق بنواته، ونصف كامل خلفه */
        const h = warp(ball(30, 20), (x, y, z) => { const a = Math.atan2(y, x); return [x * 0.15 * (1 - 0.06 * exp(-pow3(a - PI / 2) * 9)), y * 0.15, z > 0 ? Math.pow(z, 6) * 0.004 : z * 0.13]; }); function pow3(v) { return v * v; }
        const cutT = (C, ao, x, y, z) => { const r = hypot(x, y) / 0.15, a = Math.atan2(y, x); if (z > -0.004) C.copy(L(0xffd27a)).lerp(L(0xf59a3c), 0.4 * r).lerp(L(0xd6402e), sst(0.55, 0.3, r + 0.05 * sin(a * 13))).lerp(L(0xd9583a), sst(0.94, 1, r)); else C.copy(L(0xf3a53c)).lerp(L(0xd6452f), cl(0.45 + 0.5 * sin(a + 0.6) + 0.15 * ns(x, y, z, 20), 0, 1)); };
        const st = col(mv(warp(ball(18, 12), (x, y, z) => { const n = 1 + 0.07 * sin(x * 9 + 3 * sin(y * 5)) * sin(y * 11 + z * 6); return [x * n * 0.05, y * n * 0.063, z * n * 0.03]; }), [0, 0, 0.012]), two(0x8a4a22, 0x4a200c, (x, y, z) => 0.5 + 0.7 * ns(x, y, z, 70)));
        return U.merge([col(h, cutT), st].map(g => mv(g, [0, 0.145, 0], [-0.32, 0, 0]))); },
      grapes() { const g = [], P = []; for (let l = 0; l < 6; l++) { const n = [1, 3, 5, 6, 5, 4][l], r = [0, 0.045, 0.085, 0.105, 0.09, 0.07][l]; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + l * 0.7; P.push([r * cos(a), 0.05 + l * 0.062, r * sin(a) * 0.85]); } } P.forEach((p, i) => g.push(col(mv(ball(14, 10), p, null, [0.046, 0.05, 0.046]), two(0x7a2f8f, 0x32104a, (x, y, z) => cl(0.75 - 2.6 * hypot(x, z) * 1.6 - (y - p[1]) * 4, 0, 1))))); g.push(col(U.tubeGeo(K, [[0, 0.3, 0], [0, 0.42, 0], [0.06, 0.47, 0]], 0.011, null, 8, 6), one(0x6f8a3a))); return U.merge(g); },
      berry() { const g = [col(warp(ball(26, 20), (x, y, z) => { const k = 1 - 0.42 * Math.pow(cl((1 - y) / 2, 0, 1), 1.6); return [x * 0.12 * k, y * 0.14 + 0.14, z * 0.12 * k]; }), two(0xe02a2c, 0x8f0f18, (x, y) => 0.55 - y * 2.4))]; for (let i = 0; i < (LOW ? 26 : 46); i++) { const y = 0.88 - 1.72 * (i + 0.5) / (LOW ? 26 : 46), a = i * 2.4, w = sqrt(1 - y * y), k = 1 - 0.42 * Math.pow((1 - y) / 2, 1.6); g.push(col(mv(ball(6, 4), [cos(a) * w * 0.12 * k, y * 0.14 + 0.14, sin(a) * w * 0.12 * k], null, [0.006, 0.009, 0.006]), one(0xf6d878))); } for (let i = 0; i < 7; i++) { const a = i * 0.9; g.push(col(U.tubeGeo(K, [[0, 0.272, 0], [0.05 * cos(a), 0.29, 0.05 * sin(a)], [0.105 * cos(a), 0.262, 0.105 * sin(a)]], 0.017, t => 0.4 + sin(PI * t) * 0.8 - 0.3 * t, 8, 6), one(0x3f9a34))); } return U.merge(g); },
      nuts() { /* الفول السوداني */ return U.merge([[-0.04, 0.045, 0.02, 0.5, 0.3], [0.045, 0.045, 0.1, -0.7, 0.1], [0.0, 0.115, 0.04, 1.4, -0.2]].map(q => col(mv(warp(ball(26, 18), (x, y, z) => { const w = 0.72 + 0.3 * x * x + 0.05 * (x > 0 ? 1 : 0), n = 1 + 0.05 * sin(x * 16) * sin(Math.atan2(z, y) * 6); return [x * 0.098, y * 0.05 * w * n, z * 0.05 * w * n]; }), [q[0], q[1], q[2]], [0, q[3], q[4]]), two(0xe2b46c, 0x93602a, (x, y, z) => 0.4 + 0.6 * sin(x * 190) * sin(y * 160 + z * 120))))); },
      oil() { const pr = prof([[0, 0.012], [0.085, 0.012], [0.094, 0.05], [0.094, 0.36], [0.085, 0.42], [0.04, 0.5], [0.032, 0.56], [0.032, 0.64], [0.038, 0.66], [0, 0.66]], 40); return [U.merge([col(spin(pr.filter(p => p[1] < 0.44).map(p => [p[0] * 0.9, p[1] + 0.006]).concat([[0, 0.446]]), 26), two(0xf2b21a, 0xb8740a, (x, y) => 0.7 - y * 1.6)), col(spin([[0, 0.63], [0.027, 0.63], [0.031, 0.72], [0.026, 0.745], [0, 0.747]], 16), two(0xc99a62, 0x8a5c30, (x, y, z) => 0.4 + 0.5 * ns(x, y, z, 90)))]), spin(pr, 30)]; },
      cheese() { const hs = [[0.16, 0.2, 0.09, 0.05], [0.02, 0.1, 0.155, 0.045], [-0.1, 0.18, 0.17, 0.034], [0.1, 0.05, 0.12, 0.028], [-0.16, 0.07, 0.19, 0.03], [0.02, 0.25, -0.02, 0.045], [-0.08, 0.25, 0.09, 0.024]].map(h => ell(h[0], h[1], h[2], h[3], h[3], h[3])); const a = -0.36, w = (x, y, z) => max(z * cos(a) + (x + 0.22) * sin(-a) * 0.0 + (x - 0.24) * 0.42 - 0.02, -z - 0.13 - 0.1 * x);
        const f = (x, y, z) => { let d = smax(smax(max(w(x, y, z), hypot(x - 0.24, z + 0.02) - 0.5), abs(y - 0.125) - 0.125, 0.02), -0.26 - x, 0.02); hs.forEach(h => { d = smax(d, -h(x, y, z), 0.008); }); return d; };
        return net(f, [-0.3, -0.02, -0.18], [0.32, 0.27, 0.3], 0.0165, (C, ao, x, y, z) => { C.copy(L(0xb8700e)).lerp(L(0xffcf4a), cl(0.05 + 1.0 * ao, 0, 1)); if (hypot(x - 0.24, z + 0.02) > 0.486) C.copy(L(0xe08a2c)); }, 0.05, 1.3); },
      milk() { const gl = prof([[0, 0.0], [0.09, 0.0], [0.096, 0.02], [0.115, 0.4], [0.112, 0.402], [0.104, 0.39], [0.09, 0.035], [0, 0.03]], 34); return [U.merge([col(spin([[0, 0.032], [0.087, 0.034], [0.1025, 0.33], [0.096, 0.334], [0, 0.332]], 30), two(0xffffff, 0xe6e9f0, (x, y) => 0.7 - y * 2))]), spin(gl, 32)]; },
      yogurt() { const g = [col(spin(prof([[0, 0], [0.085, 0], [0.092, 0.015], [0.125, 0.19], [0.132, 0.2], [0.125, 0.206], [0.112, 0.19], [0, 0.18]], 26), 30), two(0xf4f7ff, 0x3f74d0, (x, y) => (y > 0.05 && y < 0.15 ? 0.9 : 0)))]; g.push(col(warp(spin(prof([[0.118, 0.185], [0.1, 0.215], [0.06, 0.235], [0.03, 0.27], [0, 0.285]], 18).reverse(), 30), (x, y, z) => { const r = hypot(x, z), a = Math.atan2(z, x), k = 0.012 * sin(a * 2 + r * 90) * sst(0, 0.03, r) * sst(0.118, 0.08, r); return [x, y + k, z]; }), one(0xfffdf6))); return U.merge(g); },
      steak() { const f = (x, y, z) => { const b = uni(0.08, ell(-0.06, 0, 0, 0.17, 0.17, 0.2), ell(0.09, -0.03, 0, 0.12, 0.13, 0.2))(x, y, 0); return smax(b, abs(z) - 0.035, 0.03); }; return mv(net(f, [-0.27, -0.21, -0.06], [0.25, 0.21, 0.06], 0.013, (C, ao, x, y, z) => { const d = f(x, y, 0), bn = hypot(x + 0.16, y - 0.02) - 0.032, mr = ns(x, y, 0.3, 26); C.copy(L(0x9c1f24)).lerp(L(0xd2564c), 0.5 + 0.4 * ns(x, y, 0, 12)); if (mr > 0.62) C.lerp(L(0xf6d8c4), 0.75); if (d > -0.032) C.copy(L(0xf4dcc0)); if (bn < 0) C.copy(L(0xf2e6cc)); if (bn < -0.016) C.copy(L(0xb86a50)); }, 0.05, 1.5), [0, 0.185, 0], [-0.42, 0, 0]); },
      drum() { return net(uni(0.05, ell(0, 0.22, 0, 0.125, 0.145, 0.12), rc([0.0, 0.16, 0], [0.1, 0.0, 0.02], 0.085, 0.034), rc([0.1, 0.0, 0.02], [0.15, -0.09, 0.03], 0.021, 0.02), ell(0.168, -0.1, 0.035, 0.032, 0.026, 0.026), ell(0.14, -0.118, 0.03, 0.026, 0.026, 0.026)), [-0.16, -0.17, -0.15], [0.23, 0.4, 0.16], 0.0145, (C, ao, x, y, z) => { const b = y < -0.02 + 0.02 * sin(x * 60); if (b) C.copy(L(0xc9b48c)).lerp(L(0xfff4dc), ao); else C.copy(L(0x6a2a0a)).lerp(L(0xd8873a), cl(0.1 + 0.75 * ao + 0.22 * ns(x, y, z, 17) + 0.1 * ns(x, y, z, 60), 0, 1)); }, 0.05, 1.55); },
      fish() { const b = uni(0.03, (x, y, z) => ell(-0.03, 0, 0, 0.25, 0.1, 0.055)(x, y, z), rc([0.14, 0, 0], [0.24, 0, 0], 0.045, 0.024, [1, 1, 0.6])), fin = (a, bb, c) => U.tri(a, bb, c, 0.007), tl = [fin([0.22, 0, 0], [0.34, 0.11, 0], [0.3, 0.01, 0]), fin([0.22, 0, 0], [0.34, -0.1, 0], [0.3, 0.01, 0]), fin([-0.1, 0.08, 0], [0.08, 0.08, 0], [0.05, 0.145, 0]), fin([0.02, -0.08, 0], [0.12, -0.06, 0], [0.11, -0.125, 0]), fin([-0.1, -0.03, 0.05], [-0.01, 0.0, 0.066], [-0.0, -0.05, 0.068])];
        const all = (x, y, z) => { let d = b(x, y, z); for (let i = 0; i < 5; i++) d = smin(d, tl[i](x, y, z), 0.012); return d; };
        const g = net(all, [-0.3, -0.15, -0.08], [0.37, 0.17, 0.09], LOW ? 0.0105 : 0.0125, (C, ao, x, y, z) => { const sc4 = 0.5 + 0.5 * sin(x * 110 + 8 * abs(sin(y * 48))); if (b(x, y, z) > 0.006) { C.copy(L(0x3f6078)).lerp(L(0x9ab8c4), 0.5 + 0.4 * sin((x * 0.6 + y * 1.4) * 150)); return; } C.copy(L(0xf1efe6)).lerp(L(0x3a6a86), sst(-0.03, 0.045, y)).lerp(L(0x9cc4d2), 0.25 * sc4); if (abs(hypot(x + 0.13, y * 0.8) - 0.0) < 9 && abs(x + 0.135 - 0.25 * y * y * 12) < 0.007) C.multiplyScalar(0.45); if (y < 0.0 && x > -0.13 && abs(y + 0.0) < 0.012) C.lerp(L(0xe89a8a), 0.4); }, 0.03, 1.5);
        const eye = s => [col(mv(ball(12, 9), [-0.205, 0.022, s * 0.037], null, [0.018, 0.018, 0.009]), one(0xf6e9b0)), col(mv(ball(10, 8), [-0.206, 0.022, s * 0.043], null, [0.01, 0.01, 0.006]), one(0x0c1014))]; return U.merge([g, ...eye(1), ...eye(-1)]); }
    };
    /* ---- الأجزاء ---- */
    const pl = K.part(B, 'plinth', 'مخطط الهرم الغذائي الشخصي', 104, 'أداة تساعد على اختيار الطعام وتناول الكمية المناسبة، وحل محل الهرم القديم الذي كان رمزا للتغذية الجيدة منذ عام 1992.', [0, -1, 0], 0.4);
    K.add(sc.add(pl, ['pyr']), col(warp(new THREE.SphereGeometry(1, seg(72), seg(30)), (x, y, z) => { const e = (v, p) => Math.sign(v) * Math.pow(abs(v), p), l = hypot(x, z) || 1, a = Math.atan2(z, x), q = Math.pow(Math.pow(abs(cos(a)), 5) + Math.pow(abs(sin(a)), 5), -1 / 5), h = Math.pow(l, 0.35); return [x / l * h * q * 2.02, e(y, 0.55) * 0.09 - 1.392, z / l * h * q * 1.16 + 0.32]; }), two(0xf3ecdc, 0xcfc2a4, (x, y) => (y < -1.36 ? 0.8 : 0.1))), M({ r: 0.28 }));
    const PARTS = [
      K.part(B, 'grains', 'الحبوب', 104, 'الشريط البرتقالي: الحبوب ورقائق الذرة والأرز والبسكويت والمعكرونة، وهي من الأغذية الغنية بالكربوهيدرات.', [-1, 0, 0], 0.4),
      K.part(B, 'veg', 'الخضراوات والبقوليات', 104, 'الشريط الأخضر: الخضراوات الخضراء الداكنة والبرتقالية والبقوليات الجافة.', [-0.5, 1, 0], 0.4),
      K.part(B, 'fruit', 'الفاكهة', 104, 'فاكهة متنوعة، ومنها الدراق. وتحتوي الفاكهة على سكريات بسيطة وثنائية.', [0, 1, 0], 0.4),
      K.part(B, 'oils', 'الزيوت', 104, 'الشريط الأصفر: زيوت نباتية وأسماك ومكسرات، ومنها الفول السوداني، وهو من أصغر أجزاء الهرم.', [0.3, 1, 0], 0.4),
      K.part(B, 'milk', 'الحليب والأجبان والألبان', 104, 'الحليب والأجبان والألبان، وهي غنية بالأحماض الأمينية الأساسية، ومنها ما هو غني بالدهون المشبعة.', [1, 0.6, 0], 0.4),
      K.part(B, 'meat', 'اللحوم والأسماك', 104, 'الشريط البنفسجي: لحوم قليلة الدهن ودواجن وأسماك وبقوليات ومكسرات.', [1, 0, 0], 0.4)];
    const BC = [[0xf08a24, 0x9c4708], [0x4fae3c, 0x1d5a1c], [0xe0383c, 0x7a1016], [0xf7cf2e, 0xb07f08], [0x3f82e0, 0x163c86], [0x8d5bc4, 0x42206e]];
    const G0 = BOT + 0.005, z0 = 1.2, z1 = 0.77, z2 = 0.435, y1 = Y1 + 0.006, y2 = Y2 + 0.006, PLC = [
      [['loaf', mid(0, BOT) - 0.13, G0, z0 - 0.02, 0, 1.42], ['biscuits', mid(0, BOT) + 0.36, G0, z0 + 0.04, 0.3, 1.02], ['rice', mid(0, Y1) - 0.14, y1, z1, 0, 1.0], ['flakes', mid(0, Y1) + 0.23, y1, z1 + 0.01, 0, 0.98], ['pasta', mid(0, Y2), y2, z2, 0, 1.12]],
      [['broccoli', mid(1, BOT) - 0.12, G0, z0 - 0.1, 0.4, 1.2], ['carrot', mid(1, BOT) + 0.27, G0 + 0.07, z0 + 0.2, [0.1, 0.25, -1.62], 1.12], ['beans', mid(1, Y1), y1, z1, 0, 1.18], ['pumpkin', mid(1, Y2), y2, z2, 0.3, 1.12]],
      [['apple', mid(2, BOT) - 0.09, G0, z0 - 0.08, 0.2, 1.15], ['peach', mid(2, BOT) + 0.13, G0, z0 + 0.16, -0.12, 1.02], ['grapes', mid(2, Y1) + 0.02, y1, z1, 0, 1.12], ['berry', mid(2, Y2), y2, z2, 0, 1.02]],
      [['oil', mid(3, BOT) + 0.01, G0, z0 - 0.06, 0, 1.08], ['nuts', mid(3, Y1), y1, z1, 0.2, 0.98]],
      [['cheese', mid(4, BOT) - 0.03, G0, z0 - 0.04, -0.12, 1.05], ['milk', mid(4, Y1), y1, z1, 0, 1.2], ['yogurt', mid(4, Y2), y2, z2, 0, 1.12]],
      [['fish', mid(5, BOT) + 0.05, G0 + 0.125, z0 + 0.0, 0.35, 0.88], ['steak', mid(5, Y1), y1, z1 - 0.03, -0.1, 0.95], ['drum', mid(5, Y2) - 0.03, y2 + 0.13, z2 + 0.03, 0, 0.98]]];
    const gls = () => glass(K, 0xbfd8e6, { lo: 0.12, hi: 0.85, p: 1.6 }), grp = PARTS.map(p => sc.add(p, ['pyr']));
    grp.forEach((g, i) => {
      K.add(g, band(i, L(BC[i][0]), L(BC[i][1])), M({ r: 0.24 }));
      const list = []; PLC[i].forEach(q => { const f = FOOD[q[0]](), r = Array.isArray(q[4]) ? q[4] : [0, q[4], 0], a = Array.isArray(f) ? f : [f]; list.push(mv(a[0], [q[1], q[2], q[3]], r, q[5])); if (a[1]) shell(K, g, mv(a[1], [q[1], q[2], q[3]], r, q[5]), gls()); });
      const mm = K.add(g, U.merge(list), M({ r: 0.4 })); mm.userData.noOcclude = false;
    });

    /* ================= نواتج الهضم: سلسلة تتفكك إلى وحداتها ================= */
    const V0 = o => U.MM(K, 0xffffff, o);
    const cb = K.part(B, 'carb', 'الكربوهيدرات المعقدة', 102, 'جزيئات كبيرة، ومنها النشا الذي يتكون من سلاسل طويلة من السكريات. وفي 1 g من الكربوهيدرات 4 سعرات حرارية.', [0, 0, 1], 0.4), su = K.part(B, 'sugar', 'سكريات بسيطة', 102, 'ينتج عن تحلل الكربوهيدرات المعقدة في الفم والأمعاء الدقيقة سكريات بسيطة يسهل امتصاصها بوساطة الخملات المعوية.', [0, 0, 1], 0.4);
    const ft = K.part(B, 'fat', 'الدهون', 102, 'أكبر مصدر للطاقة في الجسم، وفي 1 g منها 9 سعرات حرارية.', [0, 0, 1], 0.4), fa = K.part(B, 'fatty', 'حموض دهنية', 103, 'تنتج عن هضم الدهون في الأمعاء الدقيقة، وتمتصها الخملات المعوية وتنقلها عبر الدم إلى خلايا الجسم.', [0, 0, 1], 0.4), gy = K.part(B, 'gly', 'جليسرول', 103, 'ينتج مع الحموض الدهنية عن هضم الدهون في الأمعاء الدقيقة.', [0, 0, 1], 0.4);
    const pr = K.part(B, 'prot', 'البروتينات', 103, 'المكونات البنائية الأساسية في جميع الخلايا، وتتحلل في المعدة والأمعاء الدقيقة إلى وحداتها البنائية. وفي 1 g منها 4 سعرات حرارية.', [0, 0, 1], 0.4), am = K.part(B, 'amino', 'الأحماض الأمينية', 103, 'وحدات بناء البروتينات، يحتاج الجسم إلى 20 حمضا أمينيا مختلفا، ومنها 8 أساسية يجب أن تكون ضمن الغذاء.', [0, 0, 1], 0.4);
    /* حلقة سداسية مدورة لوحدة السكر */
    const hexG = () => { const g = new THREE.TorusGeometry(0.72, 0.27, LOW ? 8 : 12, LOW ? 24 : 36), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), q = Math.atan2(y, x), s = cos(PI / 6) / cos(((q % (PI / 3)) + PI / 3) % (PI / 3) - PI / 6), k = mix(1, s, 0.9) * 1.06; a.setXYZ(i, x * k, y * k, a.getZ(i) * 1.1); } g.computeVertexNormals(); return g; };
    const PC = curve([[-1.5, 0.55, 0], [-1.25, 1.12, 0.1], [-0.72, 1.2, 0], [-0.42, 0.72, -0.1], [0.02, 0.62, 0.08], [0.38, 1.05, 0.12], [0.86, 1.2, 0], [1.28, 0.86, -0.08], [1.18, 0.32, 0.05]]), nU = 17, CH = 9.2;
    const jnt = (g, c) => { const im = swarm(K, g, 11, bead(9), c); return im; };
    const conv = (gA, gB, geo, cols, r, bond) => { /* gA للوحدات في السلسلة وgB للمتحررة: نسختان تتبادلان الظهور */ const mk = g => cols.map((c, j) => swarm(K, g, Math.ceil(nU / cols.length), geo(), c, { r: 0.26 })); const A = mk(gA), C = mk(gB), J = jnt(gA, bond), q = V(0, 0, 0), e = V(0, 0, 0), tg = V(0, 0, 0);
      return t => { const at = p => { PC.getPointAt(cl(p / CH, 0, 1), q); return q; }; const pos = i => ((i + t * 0.28) % nU);
        for (let i = 0; i < nU; i++) { const p = pos(i), j = i % cols.length, k = Math.floor(i / cols.length), on = p < CH; at(p); let s = r * sst(0, 0.8, p), rt = [0, 0, p * 0.4]; if (!on) { const f = (p - CH) / (nU - CH), h = (i * 0.618) % 1; tg.set(1.4 - 2.8 * (i % 8) / 7, (i % 2 ? -1.18 : -0.55) - 0.08 * h, 0.12 * sin(i)); e.copy(q).lerp(tg, sst(0, 0.5, f)); q.copy(e); q.y -= 0.12 * f; s *= sst(1, 0.88, f); rt = [0.5 * sin(t + i), 0.5 * cos(t * 0.8 + i), p * 0.4]; } place(A[j], k, [q.x, q.y, q.z], rt, on ? s : 1e-4); place(C[j], k, [q.x, q.y, q.z], rt, on ? 1e-4 : s); }
        const f0 = (t * 0.28) % 1; for (let i = 0; i < 11; i++) { const p = i + f0 + 0.5; if (p < 0.5 || p > CH - 0.5) { place(J, i, [0, 0.5, 0], null, 1e-4); continue; } at(p); place(J, i, [q.x, q.y, q.z], null, r * 0.36 * sst(0.4, 1.3, p)); } }; };
    const cC = sc.add(cb, ['dc']), sC = sc.add(su, ['dc']), pP = sc.add(pr, ['dp']), aP = sc.add(am, ['dp']);
    const runC = conv(cC, sC, hexG, [0xf59a24], 0.222, 0xffe0a0), runP = conv(pP, aP, () => bead(LOW ? 16 : 24, 0.05), [0x3f9be8, 0xe8537a, 0x46b87a, 0xf2b134, 0x9b6bff].slice(0, 5), 0.235, 0xe9e4d8);
    /* وحدة متحررة ثابتة في الوسط تحمل تسمية الناتج */
    const mdl = (g, geo, c) => K.add(g, mv(geo, [0.02, -0.02, 0.1], [0.25, 0.3, 0.2], 0.235), U.MM(K, c, { flatBump: true, r: 0.26, ei: 0.18 })), freeS = mdl(sC, hexG(), 0xf59a24), freeA = mdl(aP, bead(LOW ? 16 : 24, 0.05), 0x46b87a);
    /* الدهن: جليسرول وثلاثة حموض دهنية */
    const fT = sc.add(ft, ['df']), aT = sc.add(fa, ['df']), gT = sc.add(gy, ['df']), tail = i => { const pts = []; for (let k = 0; k <= 16; k++) pts.push([k * 0.115, 0.06 * (k % 2 ? 1 : -1) * (k ? 1 : 0), 0]); return U.merge([col(U.tubeGeo(K, pts, 0.062, t => 1 - 0.12 * t, 90, 12), two(0xf7b71c, 0x9c5f04, x => 0.25 + 0.4 * sst(1, 1.9, x))), ...pts.slice(1).map(p => col(mv(ball(14, 10), [p[0], p[1], 0], null, 0.082), two(0xffbe26, 0xa86808, (x, y) => 0.3 - 2 * (y - p[1])))), col(mv(ball(20, 14), [-0.05, 0, 0], null, 0.125), two(0xe8483a, 0x9c1e16, (x, y) => 0.4 - 2.5 * y))]); };
    const tails = [0, 1, 2].map(i => { const g = new THREE.Group(); aT.add(g); K.add(g, tail(i), M({ r: 0.3 })); return g; }), glyG = new THREE.Group(); gT.add(glyG);
    K.add(glyG, U.merge([col(U.tubeGeo(K, [[0, 0.62, 0], [-0.05, 0.3, 0], [0, 0, 0], [-0.05, -0.3, 0], [0, -0.62, 0]], 0.1, null, 40, 14), one(0x2f8f86)), ...[0.56, 0, -0.56].map(y => col(mv(ball(22, 16), [0, y, 0], null, 0.19), two(0x5cc8b8, 0x1f6f68, (x, yy) => 0.45 - 1.8 * (yy - y)))), ...[0.56, 0, -0.56].map(y => col(U.tubeGeo(K, [[0.1, y, 0], [0.28, y, 0]], 0.06, null, 4, 10), one(0x3fa89a)))]), M({ r: 0.3 }));
    /* إطار الجزيء الكامل: هالة زجاجية تجمع أجزاء الدهن قبل تحلله */
    const halo = shell(K, fT, col(warp(ball(36, 24), (x, y, z) => [x * 1.62, y * 0.92, z * 0.42]), one(0xffffff)), glass(K, 0xe0a010, { lo: 0.05, hi: 0.6, p: 1.8 })); halo.position.set(-0.05, 0.1, 0);

    /* ---- التسميات ---- */
    const T = (g, t, a, p) => tag(K, g, t, a, p);
    T(grp[0], 'الحبوب', [mid(0, 0.15), 0.15, 0.27], [-2.2, 0.4, 0.4]); T(grp[1], 'الخضراوات والبقوليات', [mid(1, 0.55), 0.55, 0.2], [-2, 1.1, 0.4]); T(grp[2], 'الفاكهة', [mid(2, 0.95), 0.95, 0.12], [0.4, 2, 0.4]); T(grp[3], 'الزيوت', [mid(3, 0.6), 0.6, 0.19], [2, 1.3, 0.4]); T(grp[4], 'الحليب والأجبان والألبان', [mid(4, 0.25), 0.25, 0.25], [2.1, 0.6, 0.4]); T(grp[5], 'اللحوم والأسماك', [mid(5, -0.05), -0.05, 0.28], [2.3, 0, 0.4]);
    T(cC, 'الكربوهيدرات المعقدة', [-0.72, 1.2, 0.1], [-1.4, 1.8, 0.4]); T(sC, 'سكريات بسيطة', [0.14, 0.12, 0.17], [-1.5, -1.5, 0.4]); T(pP, 'البروتينات', [-0.72, 1.2, 0.1], [-1.4, 1.8, 0.4]); T(aP, 'الأحماض الأمينية', [0.02, -0.02, 0.32], [-1.5, -1.5, 0.4]);
    tag(K, tails[0], 'حموض دهنية', [1.2, 0.1, 0.05], [1.6, 0.6, 0.4]); tag(K, glyG, 'جليسرول', [0, 0, 0.19], [-1.5, 0.2, 0.4]); T(fT, 'الدهون', [0.2, 0.9, 0.2], [0.8, 1.4, 0.4]);

    /* ================= الخطوات ================= */
    B.root.rotation.set(0.1, -0.1, 0);
    const fr = framer(B), GR = ['grains', 'veg', 'fruit', 'oils', 'milk', 'meat']; let step = -1, last = null, bump = null, t0 = 0;
    const pose = t => {
      if (sc.now === 'dc') runC(t); else if (sc.now === 'dp') runP(t);
      else if (sc.now === 'df') { const c = (t * 0.13) % 1, o = sst(0.22, 0.5, c) * sst(1, 0.9, c); tails.forEach((g, i) => { const y = 0.66 - i * 0.56; g.position.set(-0.86 + 0.34 * o + 0.1 * o * i, y + o * (0.3 - 0.3 * i) + 0.03 * sin(t * 1.3 + i) * o, 0.02); g.rotation.set(0.2 * sin(t * 0.7 + i) * o, 0, (0.1 - 0.1 * i) * o + 0.03 * sin(t + i * 2) * o); }); glyG.position.set(-1.24 - 0.18 * o, 0.1, 0); glyG.rotation.z = 0.12 * o * sin(t * 0.9); halo.material.color.setScalar(1).copy(lin(0xe0a010)); halo.scale.setScalar(1 + 0.12 * o); }
      else grp.forEach((g, i) => { const on = bump && bump.indexOf(GR[i]) >= 0, k = on ? 0.5 - 0.5 * cos((t - t0) * 1.6) : 0; g.position.z = 0.09 * k; });
    };
    const MAP = [, , , 'dc', , 'df', , 'dp']; for (let i = 0; i < 11; i++) if (!MAP[i]) MAP[i] = 'pyr';
    const FOC = [null, ['grains', 'veg'], ['grains'], null, ['oils', 'meat', 'milk'], null, ['meat', 'milk'], null, ['grains', 'veg'], null, null];
    const FIT = { dc: [[0, 0.05, 0], 1.85], dp: [[0, 0.05, 0], 1.85], df: [[-0.05, 0.1, 0], 1.75] };
    const go = (i, act) => { act = act || 'all'; step = i; sc.set(MAP[i] || (act !== 'all' ? sc.of(act) : 'pyr')); bump = i >= 0 ? FOC[i] : act !== 'all' ? [act] : null; t0 = last || 0; const n = sc.now === 'pyr' ? (i >= 0 && FOC[i] ? FOC[i] : GR) : { dc: ['carb', 'sugar'], dp: ['prot', 'amino'], df: ['fatty', 'gly', 'fat'] }[sc.now];
      B.parts.forEach(p => { p.userData.mute = n.indexOf(p.userData.key) < 0; }); sc.mute(null); grp.forEach(g => { if (sc.now === 'pyr') g.position.z = 0; }); const v = FIT[sc.now]; fr.go(v ? v[0] : null, v ? v[1] : 0); if (!B.upd || last === null) pose(3.2); };
    K.idle(B, t => { last = t; pose(t); fr.tick(t); });
    B.root.userData.onActive = k => { if (step < 0) go(-1, k); };
    K.views(B, {
      steps: [
        { caption: 'الهرم الغذائي الشخصي مخطط جديد حل محل الهرم القديم، يساعدك على اختيار طعامك وتناول الكمية التي تناسبك.', sourcePage: 104, parts: [...GR, 'plinth'] },
        { caption: 'الأجزاء الملونة بالبرتقالي والأخضر أكبر من الأجزاء الملونة بالبنفسجي والأصفر، فالإنسان يحتاج إلى الحبوب والخضراوات أكثر مما يحتاج إلى اللحوم والدهون.', sourcePage: 104, parts: ['grains', 'veg', 'plinth'] },
        { caption: 'الشوفان والقمح والمعكرونة والبطاطس والأرز تحتوي على نسبة كبيرة من الكربوهيدرات، وهي مصدر رئيس للطاقة.', sourcePage: 102, parts: ['grains', 'plinth'] },
        { caption: 'تتحلل الكربوهيدرات المعقدة إلى سكريات بسيطة في الفم والأمعاء الدقيقة، ليسهل امتصاصها ونقلها عبر الشعيرات الدموية إلى الجسم.', sourcePage: 102, parts: ['carb', 'sugar'] },
        { caption: 'اللحوم والأجبان ومنتجات الألبان غنية بالدهون المشبعة، أما النباتات فمصدر رئيس للدهون غير المشبعة التي لا ترتبط مع أمراض القلب.', sourcePage: 103, parts: ['oils', 'meat', 'milk', 'plinth'] },
        { caption: 'تهضم الدهون في الأمعاء الدقيقة، فينتج عنها حموض دهنية وجليسرول، وتمتص الخملات المعوية الحموض الدهنية.', sourcePage: 103, parts: ['fatty', 'gly', 'fat'] },
        { caption: 'اللحوم والأسماك والدواجن والبيض ومنتجات الألبان من المصادر الغنية بالأحماض الأمينية الأساسية.', sourcePage: 103, parts: ['meat', 'milk', 'plinth'] },
        { caption: 'تتحلل البروتينات في المعدة والأمعاء الدقيقة إلى أحماض أمينية تمتص إلى مجرى الدم، ثم تجمعها الخلايا في بروتينات جديدة.', sourcePage: 103, parts: ['prot', 'amino'] },
        { caption: 'لا يوجد نبات واحد يحتوي على الأحماض الأمينية الأساسية الثمانية، لكن الجمع بين البقوليات والأرز يزود الجسم بها جميعا.', sourcePage: 103, parts: ['grains', 'veg', 'plinth'] },
        { caption: 'يحوي 1 g من الكربوهيدرات أو البروتينات 4 سعرات حرارية، في حين يحوي 1 g من الدهون 9 سعرات حرارية.', sourcePage: 101, parts: [...GR, 'plinth'] },
        { caption: 'يحتاج الجسم أيضا إلى الفيتامينات بكميات قليلة وإلى الأملاح المعدنية: فيتامينات A وD وK تذوب في الدهون، وفيتامينات B وC تذوب في الماء.', sourcePage: 104, parts: [...GR, 'plinth'] }
      ],
      onStep: i => go(i)
    });
    go(-1);
  });

  /* =================================================================
   * 4-3 خريطة الغدد الصم (الشكل 4-15) داخل جسم زجاجي محايد، ثم مشاهد مكبرة لعمل الهرمونات
   * ================================================================= */
  const EX3 = { order: [], axis: [0, 0, 1], gap: 0.04, fixed: ['body', 'blood', 'horm', 'kidney', 'pitA', 'pitP', 'axons', 'adh', 'oxyt', 'gh', 'para', 'bone', 'ca', 'ct', 'pth', 'liver', 'glyco', 'glu', 'ins', 'gluc', 'cortex', 'medulla', 'corth', 'epi', 'cell', 'nucleus', 'recept', 'ster', 'amh', 'prot'],
    out: { hypo: [-1, 0.3, 0], pit: [1, 0.35, 0], pineal: [1, 1, 0], thyroid: [-1, 0.2, 0], thymus: [1, 0, 0], adrenal: [-1, -0.2, 0], pancreas: [1, -0.3, 0], ovary: [-1, -0.6, 0], testes: [1, -0.6, 0] } };
  D('b22_4_3', {
    name: 'خريطة الغدد الصم وعمل الهرمونات', chapter: 4, lesson: '4-3', sourcePage: 110, explode: EX3,
    alt: 'مجسم تخطيطي لجسم زجاجي محايد تظهر داخله الغدد الصم في مواقعها: النخامية والصنوبرية والدرقية وجارات الدرقية والزعترية والكظرية والبنكرياس والمبيضان والخصيتان، ومجرى الدم الذي ينقل الهرمونات، ثم مشاهد مكبرة لتحت المهاد والغدة النخامية، وتنظيم الكالسيوم والجلوكوز، والخلية الهدف.'
  }, (K, B) => {
    const sc = scenes(B, 'map'), R = K.rng(12), M = o => U.vc(K, Object.assign({ r: 0.38, m: 0.02 }, o || {})), L = lin, two = (a, b, f) => { const p = L(a), q = L(b); return (C, ao, x, y, z) => C.copy(p).lerp(q, cl(f(x, y, z, ao), 0, 1)); }, one = c => { const k = L(c); return C => C.copy(k); };
    const nz = (x, y, z, f) => sin(x * f + 2 * sin(y * f * 0.7)) * sin(y * f * 1.1 + 2 * sin(z * f * 0.8 + x * f * 0.4)) * sin(z * f * 0.95 + 1.3), tub = (p, r, c, f, n, m) => tint(U.tubeGeo(K, p, r, f, n || p.length * 9, m || 10), typeof c === 'function' ? c : one(c));
    const sml = (g, p, r, s) => U.moved(g, p, r, s);
    /* ---- الجسم المحايد ---- */
    const bodyF = uni(0.17, ell(0, 1.45, 0, 0.31, 0.37, 0.34), ell(0, 1.24, 0.04, 0.225, 0.25, 0.25), rc([0, 1.1, 0], [0, 0.78, -0.02], 0.145, 0.16), rc([-0.58, 0.6, -0.02], [0.58, 0.6, -0.02], 0.165, 0.165), ell(0, 0.24, 0, 0.64, 0.62, 0.32), ell(0, -0.45, 0, 0.55, 0.7, 0.29), ell(0, -1.12, 0, 0.64, 0.55, 0.32)), limbs = uni(0.09, bodyF, U.sym(uni(0.05, rc([0.74, 0.52, -0.02], [0.92, -0.55, 0], 0.135, 0.1), rc([0.92, -0.55, 0], [1.02, -1.55, 0.04], 0.1, 0.075), rc([0.31, -1.35, 0], [0.33, -2.1, 0], 0.27, 0.22))));
    const bd = K.part(B, 'body', 'جهاز الغدد الصم', 108, 'جهاز يتكون من غدد تعمل عمل نظام اتصال، وتقع غدده الرئيسة في جميع أنحاء الجسم.', [0, 0, 1], 0.4), bdG = sc.add(bd, ['map']);
    shell(K, bdG, net(limbs, [-1.18, -1.95, -0.42], [1.18, 1.95, 0.46], 0.068, C => C.setRGB(1, 1, 1), 0.2, 1.5), glass(K, 0x5b87a3, { fy: [-1.92, -1.25], lo: 0.05, hi: 0.95, p: 1.9 }));

    /* ---- مجرى الدم ---- */
    const bl = K.part(B, 'blood', 'مجرى الدم', 108, 'تطلق إليه الغدد الصم الهرمونات، فتوزع إلى خلايا الجسم.', [0, 0, 1], 0.4), blG = sc.add(bl, ['map']);
    const TRK = [[0, 1.3, -0.06], [0.0, 1.0, -0.07], [0.0, 0.5, -0.09], [0, 0, -0.1], [0, -0.55, -0.09], [0, -0.85, -0.06]], BR = [[[0, 1.25, -0.06], [0.03, 1.36, -0.02], [0.0, 1.45, -0.02]], [[0, 0.86, -0.07], [-0.09, 0.92, -0.02], [-0.12, 0.96, 0.0]], [[0, 0.8, -0.07], [0.09, 0.87, -0.02], [0.12, 0.92, 0.0]], [[0, 0.46, -0.09], [0.08, 0.44, -0.04], [0.1, 0.4, -0.01]], [[0, -0.05, -0.1], [-0.16, -0.08, -0.06], [-0.26, -0.1, -0.03]], [[0, -0.1, -0.1], [0.16, -0.12, -0.06], [0.26, -0.13, -0.03]], [[0, -0.22, -0.1], [0.1, -0.3, -0.04], [0.16, -0.34, 0]], [[0, -0.85, -0.06], [-0.2, -1.05, 0.02], [-0.45, -1.3, 0.12], [-0.6, -1.42, 0.2]], [[0, -0.85, -0.06], [0.2, -1.05, 0.02], [0.45, -1.3, 0.12], [0.6, -1.42, 0.2]], [[0, 0.66, -0.08], [-0.35, 0.64, -0.06], [-0.72, 0.5, -0.02], [-0.84, 0.0, 0], [-0.92, -0.6, 0], [-1.0, -1.3, 0.03]], [[0, 0.66, -0.08], [0.35, 0.64, -0.06], [0.72, 0.5, -0.02], [0.84, 0.0, 0], [0.92, -0.6, 0], [1.0, -1.3, 0.03]]];
    const rd = two(0xd8323a, 0x7a1420, (x, y, z) => 0.3 + 0.3 * sin(y * 9)); K.add(blG, U.merge([tub(TRK, 0.036, rd, null, 70, 12), ...BR.map((p, i) => tub(p, i > 8 ? 0.021 : 0.019, rd, t => 1 - 0.45 * t, i > 6 ? 40 : 18, 8))]), M({ op: 0.62, r: 0.3 }));

    /* ---- الغدد في مواقعها ---- */
    const Z0 = 0.02, capP = (g, f, lo, hi, cell, t) => K.add(g, tint(section(f, lo, hi, Z0 - 0.003, cell, 0.05, 0xffffff, 0xffffff, 0xffffff), t), M({ double: true }));
    const HS = g => sml(g, [0, 1.44 * -0.4, -0.012], null, 1.4);
    const hy = K.part(B, 'hypo', 'تحت المهاد', 114, 'منطقة تحافظ على الاتزان الداخلي للجسم، بوصفها حلقة وصل بين الجهاز العصبي وجهاز الغدد الصم.', [-1, 0.3, 0], 0.4), hyG = sc.add(hy, ['map']);
    K.add(hyG, HS(net(uni(0.04, ell(0, 1.5, 0.0, 0.115, 0.07, 0.085), rc([0, 1.46, 0.02], [0, 1.4, 0.045], 0.045, 0.02)), [-0.16, 1.36, -0.12], [0.16, 1.6, 0.12], 0.018, skin(0x5fc4a0, 0x1c5a48, { f: 34, w: 0.1 }), 0.05, 1.4)), M());
    const pi = K.part(B, 'pit', 'الغدة النخامية', 110, 'تقع في قاعدة الدماغ، قطرها نحو 1 cm، وتسمى سيدة الغدد الصم لأنها تنظم العديد من وظائف الجسم وعمل غدد أخرى.', [1, 0.35, 0], 0.4), piG = sc.add(pi, ['map']);
    K.add(piG, HS(net(uni(0.015, ell(-0.022, 1.345, 0.055, 0.05, 0.05, 0.05), ell(0.034, 1.345, 0.04, 0.036, 0.042, 0.042), rc([0, 1.36, 0.05], [0, 1.41, 0.045], 0.016, 0.016)), [-0.09, 1.28, -0.02], [0.09, 1.43, 0.12], 0.0105, skin(0xb08cff, 0x3a1f8a, { f: 60, w: 0.1 }), 0.03, 1.4)), M({ glow: 0x2a1a5a }));
    const pc = K.part(B, 'pineal', 'الغدة الصنوبرية', 110, 'إحدى الغدد التي يضمها جهاز الغدد الصم.', [1, 1, 0], 0.4), pcG = sc.add(pc, ['map']);
    K.add(pcG, HS(net(uni(0.02, ell(0.13, 1.56, -0.06, 0.03, 0.042, 0.03), rc([0.13, 1.58, -0.06], [0.1, 1.62, -0.06], 0.017, 0.008)), [0.06, 1.48, -0.12], [0.2, 1.66, 0.0], 0.0105, skin(0xff8fc0, 0x8a2458, { f: 60, w: 0.1 }), 0.03, 1.4)), M({ glow: 0x5a1a3a }));
    /* الدرقية: فصان يصلهما برزخ، بسطح حبيبي */
    const thF = uni(0.06, U.sym(uni(0.05, rc([0.115, 0.05, -0.03], [0.1, -0.07, 0], 0.052, 0.07, [1, 1, 0.8]), rc([0.115, 0.05, -0.03], [0.1, 0.15, -0.045], 0.05, 0.022, [1, 1, 0.8]))), rc([-0.08, -0.06, 0.025], [0.08, -0.06, 0.025], 0.036, 0.036)), thN = (x, y, z) => { const d = thF(x, y, z); return d > 0.06 ? d : d + 0.0035 * nz(x, y, z, 95); };
    const thT = (C, ao, x, y, z) => { const v = abs(sin(x * 34 + 2.2 * sin(y * 28)) * sin(y * 30 + 2 * sin(x * 22 + z * 20))); C.copy(L(0x6e1420)).lerp(L(0xe05a66), cl(0.05 + 0.95 * ao, 0, 1)).lerp(L(0xff9a94), 0.35 * sst(0.4, 0.9, v)).lerp(L(0xa01c2c), 0.5 * sst(0.08, 0.0, v)); }, TY = 0.94;
    const thg = net(thN, [-0.21, -0.17, -0.12], [0.21, 0.2, 0.1], 0.0125, thT, 0.035, 1.5);
    const ty = K.part(B, 'thyroid', 'الغدة الدرقية', 111, 'تفرز هرمون الثيروكسين الذي يزيد معدل الأيض في خلايا الجسم، وهرمون الكالسيتونين.', [-1, 0.2, 0], 0.4), tyG = sc.add(ty, ['map']); K.add(tyG, sml(thg.clone(), [0, TY, 0.05]), M());
    capP(tyG, (x, y, z) => thF(x, y - TY, z - 0.05) + 0.005, [-0.21, TY - 0.17, 0], [0.21, TY + 0.2, 0], 0.012, (C, ao, x, y) => C.copy(L(0xf0a29a)).lerp(L(0xa82a38), 0.5 + 0.5 * nz(x, y, 0.4, 130)));
    const paP = [[0.1, 0.085, -0.078], [0.105, -0.04, -0.062], [-0.1, 0.09, -0.076], [-0.105, -0.045, -0.062]], paG = () => U.merge(paP.map((q, i) => tint(sml(new THREE.SphereGeometry(1, LOW ? 10 : 16, LOW ? 8 : 12), q, [0, 0, 0.3 * (i % 2)], [0.021, 0.029, 0.018]), two(0xffc62e, 0xa86a08, (x, y) => 0.35 - 14 * (y - q[1])))));
    const pr = K.part(B, 'para', 'الغدد جارات الدرقية', 111, 'أربع كتل صغيرة على الدرقية، تزيد إنتاج الهرمون الجاردرقي عندما ينخفض مستوى الكالسيوم في الدم.', [0, 0, 1], 0.4), prG = sc.add(pr, ['map']); K.add(prG, sml(paG(), [0, TY, 0.05]), M({ glow: 0x5a3a08 }));
    /* الزعترية */
    const tm = K.part(B, 'thymus', 'الغدة الزعترية', 110, 'إحدى الغدد التي يضمها جهاز الغدد الصم.', [1, 0, 0], 0.4), tmF0 = uni(0.03, rc([-0.06, 0.52, 0.02], [-0.1, 0.33, 0.03], 0.055, 0.085, [1, 1, 0.6]), rc([0.055, 0.54, 0.02], [0.09, 0.36, 0.03], 0.05, 0.08, [1, 1, 0.6]), rc([-0.05, 0.55, 0.01], [-0.06, 0.68, 0], 0.035, 0.018), rc([0.05, 0.56, 0.01], [0.065, 0.67, 0], 0.035, 0.018)), tmF = (x, y, z) => { const d = tmF0(x, y, z); return d > 0.08 ? d : d - 0.012 * Math.pow(abs(nz(x, y, z, 42)), 0.6) + 0.005; };
    K.add(sc.add(tm, ['map']), net(tmF, [-0.23, 0.2, -0.08], [0.22, 0.73, 0.13], 0.0165, skin(0xff8f8a, 0x7a2438, { f: 40, w: 0.08 }), 0.045, 1.5), M()); capP(sc.pick('thymus', 'map'), (x, y, z) => tmF(x, y, z) + 0.005, [-0.23, 0.2, 0], [0.22, 0.73, 0], 0.016, (C, ao, x, y) => C.copy(L(0xffd2c4)).lerp(L(0xb05a68), 0.5 + 0.5 * nz(x, y, 0.4, 70)));
    /* الكليتان والكظريتان */
    const knF = cut4(ell(0, 0, 0, 0.125, 0.19, 0.085), ell(-0.15, 0, 0.0, 0.085, 0.075, 0.09)); function cut4(a, b) { return (x, y, z) => smax(a(x, y, z), -b(x, y, z), 0.05); }
    const KP = [0.28, -0.36], knS = (x, y, z) => knF(abs(x) - KP[0], y - KP[1] - (x > 0 ? 0.02 : 0), z + 0.01), knT = skin(0xb0523f, 0x4a140e, { f: 24, w: 0.08 });
    const kn = K.part(B, 'kidney', 'الكلية', 110, 'تقع الغدتان الكظريتان في أعلى الكليتين، وتؤثر في الكلية هرمونات منها الألدوستيرون والهرمون المانع لإدرار البول.', [0, 0, 1], 0.4), knG = sc.add(kn, ['map']); K.add(knG, net(knS, [-0.44, -0.58, -0.11], [0.44, -0.12, 0.1], 0.0225, knT, 0.06, 1.4), M());
    const pyramids = (C, x, y, k) => { const a = Math.atan2(y, x + 0.03), r = hypot(x + 0.03, y * 0.62), w = 0.5 + 0.5 * cos(a * 7); C.copy(L(0xe09a78)); if (r < 0.088) C.lerp(L(0x9c3a34), sst(0.35, 0.6, w) * sst(0.088, 0.08, r)); if (r < 0.035) C.copy(L(0xf2d6a0)); };
    capP(knG, (x, y, z) => knS(x, y, z) + 0.005, [-0.44, -0.58, 0], [0.44, -0.12, 0], 0.0135, (C, ao, x, y) => pyramids(C, abs(x) - KP[0], y - KP[1] - (x > 0 ? 0.02 : 0)));
    const adF = (() => { const f = uni(0.02, U.tri([-0.09, -0.02, 0], [0.085, -0.045, 0], [-0.015, 0.075, 0], 0.024), rc([-0.09, -0.02, 0], [-0.115, -0.05, 0], 0.024, 0.018)); return (x, y, z) => { const d = f(x, y - 0.1 * x * x * 6, z); return d > 0.05 ? d : d + 0.003 * nz(x, y, z, 80); }; })(), AP = [0.255, -0.145], adS = (x, y, z) => adF(abs(x) - AP[0], y - AP[1] - (x > 0 ? 0.02 : 0), z), adT = skin(0xffc23a, 0x9a5a06, { f: 50, w: 0.1 });
    const ad = K.part(B, 'adrenal', 'الغدد الكظرية', 113, 'تقع في أعلى الكليتين، وتساعد الجسم على الاستجابة للضغوطات والمواقف العصيبة.', [-1, -0.2, 0], 0.4), adG = sc.add(ad, ['map']); K.add(adG, net(adS, [-0.41, -0.24, -0.05], [0.41, -0.02, 0.05], 0.0125, adT, 0.03, 1.4), M({ glow: 0x5a3a08 }));
    capP(adG, (x, y, z) => adS(x, y, z) + 0.002, [-0.41, -0.24, 0], [0.41, -0.02, 0], 0.0085, (C, ao, x, y) => C.copy(adS(x, y, 0.017) < -0.013 ? L(0xa82a4a) : L(0xffd66a)));
    /* البنكرياس */
    const pnC = shaft([[-0.36, -0.13, 0, 0.13], [-0.18, -0.05, 0.01, 0.105], [0.1, 0.02, 0, 0.09], [0.36, 0.1, -0.02, 0.075], [0.6, 0.17, -0.04, 0.045]], [1, 1.05, 0.72]), pnF = (x, y, z) => { const d = pnC(x, y, z); return d > 0.1 ? d : d + 0.0125 * nz(x, y, z, 42); }, pnT = skin(0xffb347, 0x86400c, { f: 42, w: 0.14 }), png = net(pnF, [-0.52, -0.3, -0.13], [0.68, 0.25, 0.13], 0.025, pnT, 0.06, 1.35), PS = 0.44, PO = [0.06, -0.37, 0.1];
    const pn = K.part(B, 'pancreas', 'البنكرياس', 112, 'يفرز هرموني الأنسولين والجلوكاجون اللذين يعملان معا للحفاظ على مستوى السكر في الدم.', [1, -0.3, 0], 0.4), pnG = sc.add(pn, ['map']); K.add(pnG, sml(png.clone(), PO, null, PS), M({ glow: 0x4a3010 }));
    /* المبيضان والخصيتان: عدستان تخطيطيتان محايدتان على جانبي الشكل */
    const lens = (g, x, f, c, d) => { shell(K, g, sml(new THREE.SphereGeometry(1, K.seg(32), K.seg(20)), [x, -1.5, 0.22], null, [0.27, 0.27, 0.2]), glass(K, 0x86b4cc, { lo: 0.1, hi: 0.9, p: 1.6 })); K.add(g, net((a, b, e) => f(a - x, b + 1.5, e - 0.22), [x - 0.24, -1.68, 0.08], [x + 0.24, -1.32, 0.36], 0.0155, skin(c, d, { f: 36, w: 0.12 }), 0.05, 1.4), M()); };
    const ov = K.part(B, 'ovary', 'المبيضان', 110, 'من غدد جهاز الغدد الصم، وتنظم عملهما الغدة النخامية.', [-1, -0.6, 0], 0.4), te = K.part(B, 'testes', 'الخصيتان', 110, 'من غدد جهاز الغدد الصم، وتنظم عملهما الغدة النخامية.', [1, -0.6, 0], 0.4);
    lens(sc.add(ov, ['map']), -0.66, (x, y, z) => ell(0.095, 0.01, 0, 0.075, 0.05, 0.05)(abs(x), y - 0.12 * (abs(x) - 0.09), z), 0xe86ab4, 0x6a1a4a); lens(sc.add(te, ['map']), 0.66, (x, y, z) => ell(0.082, 0, 0, 0.055, 0.075, 0.055)(abs(x), y, z), 0x5f86ec, 0x1c2c78);
    const hm = K.part(B, 'horm', 'الهرمونات', 108, 'مواد كيميائية تؤثر في خلايا وأنسجة مستهدفة معينة لتعطي استجابة محددة، وتنتقل عن طريق مجرى الدم.', [0, 0, 1], 0.4), hmG = sc.add(hm, ['map']), HC = [0xc9a8ff, 0xff8a94, 0xffd84a, 0x5fc8ff], nH = LOW ? 9 : 14, hI = HC.map(c => swarm(K, hmG, nH, bead(9), c, { ei: 0.4 }));

    /* ================= مشهد تحت المهاد والنخامية (الشكل 4-20) ================= */
    const sPit = 'pit', hyC = (x, y, z) => { const o = uni(0.12, ell(0.1, 0.95, 0, 0.98, 0.42, 0.42), rc([0.12, 0.7, 0], [0.18, 0.12, 0], 0.26, 0.15))(x, y, z); if (o > 0.2) return o; const i = uni(0.12, ell(0.1, 0.95, 0, 0.88, 0.32, 0.36), rc([0.12, 0.7, 0], [0.18, 0.12, 0], 0.17, 0.075), rc([0.18, 0.12, 0], [0.2, -0.2, 0], 0.075, 0.075))(x, y, z); return max(smax(smax(o, -i, 0.02), z - 0.02, 0.012), -0.06 - y); };
    K.add(sc.add(hy, [sPit]), net(hyC, [-0.98, -0.12, -0.5], [1.2, 1.45, 0.08], 0.046, (C, ao, x, y, z) => { if (z > 0) C.copy(L(0xb6ecd8)); else C.copy(L(0x1f6a54)).lerp(L(0x62c8a6), cl(0.1 + 0.95 * ao + 0.1 * nz(x, y, z, 14), 0, 1)); }, 0.15, 1.45), M());
    const pA = K.part(B, 'pitA', 'الجزء الأمامي للغدة النخامية', 114, 'يفرز الهرمونات إلى مجرى الدم، ومنها هرمون النمو وهرمونات تنظم عمل غدد أخرى.', [0, 0, 1], 0.4), pB = K.part(B, 'pitP', 'الجزء الخلفي للغدة النخامية', 114, 'يخزن الهرمون المانع لإدرار البول والأكسيتوسين اللذين تنتجهما منطقة تحت المهاد لحين الحاجة إليهما.', [0, 0, 1], 0.4);
    const cells = (x, y, z) => { const q = nz(x, y, z, 17); return q; }; K.add(sc.add(pA, [sPit]), net((x, y, z) => { const d = uni(0.1, ell(-0.42, -0.62, 0, 0.5, 0.52, 0.42), rc([-0.1, -0.35, 0], [0.02, 0.05, 0.02], 0.16, 0.07))(x, y, z); return d > 0.1 ? d : smax(d - 0.018 * cells(x, y, z), -ell(0.36, -0.62, 0, 0.43, 0.5, 0.4)(x, y, z) + 0.02, 0.04); }, [-0.98, -1.22, -0.48], [0.16, 0.14, 0.48], 0.043, skin(0xa184f2, 0x35207c, { f: 15, w: 0.16 }), 0.13, 1.45), M({ glow: 0x2a1a5a }));
    K.add(sc.add(pB, [sPit]), net((x, y, z) => { const o = uni(0.08, ell(0.4, -0.62, 0, 0.42, 0.48, 0.38), rc([0.3, -0.25, 0], [0.19, 0.0, 0], 0.17, 0.135))(x, y, z); if (o > 0.2) return o; return max(smax(smax(o, -uni(0.08, ell(0.4, -0.62, 0, 0.345, 0.405, 0.31), rc([0.3, -0.25, 0], [0.19, 0.05, 0], 0.1, 0.075))(x, y, z), 0.02), z - 0.03, 0.012), y + 0.05); }, [-0.06, -1.16, -0.44], [0.88, 0.02, 0.08], 0.037, (C, ao, x, y, z) => { if (z > 0.01) C.copy(L(0xf0c8f4)); else C.copy(L(0x5a2270)).lerp(L(0xd58ae0), cl(0.1 + 0.95 * ao, 0, 1)); }, 0.12, 1.45), M());
    const ax = K.part(B, 'axons', 'المحاور العصبية', 115, 'ينتقل عبرها الهرمون المانع لإدرار البول والأكسيتوسين من تحت المهاد إلى نهاياتها التي تقع في الغدة النخامية.', [0, 0, 1], 0.4), AX = [[[-0.42, 1.02, 0.02], [-0.1, 0.72, 0.03], [0.1, 0.3, 0.02], [0.16, 0.0, 0.0], [0.2, -0.35, 0.02], [0.2, -0.72, 0.08]], [[-0.02, 1.12, -0.02], [0.08, 0.8, 0.0], [0.17, 0.35, 0.0], [0.2, 0.02, 0.0], [0.3, -0.3, 0.02], [0.4, -0.86, 0.08]], [[0.42, 1.04, 0.02], [0.28, 0.76, 0.03], [0.22, 0.35, 0.02], [0.23, 0.0, 0.0], [0.4, -0.3, 0.02], [0.6, -0.7, 0.08]], [[0.76, 0.96, 0.0], [0.45, 0.78, 0.04], [0.26, 0.42, 0.03], [0.25, 0.04, 0.02], [0.42, -0.24, 0.0], [0.6, -0.46, 0.06]]], neu = [];
    AX.forEach((p, i) => { const c = p[0]; neu.push(net((x, y, z) => { let d = ell(c[0], c[1], c[2], 0.1, 0.105, 0.085)(x, y, z); for (let q = 0; q < 6; q++) { const a = q * 1.05 + 0.5 + i, l = 0.19 + 0.05 * (q % 2); if (sin(a) < -0.75) continue; d = smin(d, rc(c, [c[0] + cos(a) * l, c[1] + sin(a) * l * 0.85, c[2] + 0.03 * sin(q * 2)], 0.045, 0.009)(x, y, z), 0.05); } return d; }, [c[0] - 0.27, c[1] - 0.25, c[2] - 0.12], [c[0] + 0.27, c[1] + 0.25, c[2] + 0.12], 0.021, (C, ao, x, y, z) => { const n = hypot(x - c[0], y - c[1]); C.copy(L(0xb07a10)).lerp(L(0xffe07a), cl(ao, 0, 1)); if (n < 0.042 && z > c[2]) C.copy(L(0x8a4a1a)); }, 0.05, 1.5), tub(p, 0.021, two(0xffe07a, 0xc08a1c, () => 0.3), null, 60, 8), tint(sml(new THREE.SphereGeometry(1, 12, 9), p[5], null, [0.06, 0.05, 0.05]), one(0xffd45a))); });
    K.add(sc.add(ax, [sPit]), U.merge(neu), M({ glow: 0x5a4208, r: 0.34 }));
    const AXC = AX.map(p => curve(p)), cap2 = [[0.95, -1.35, 0.16], [0.75, -1.18, 0.26], [0.78, -0.75, 0.3], [0.56, -0.5, 0.28], [0.3, -0.72, 0.3], [0.38, -1.12, 0.32], [0.05, -1.32, 0.3], [-0.5, -1.3, 0.4], [-0.98, -1.08, 0.3], [-1.12, -0.6, 0.24], [-1.08, 0.0, 0.1]], cC2 = curve(cap2); K.add(sc.add(bl, [sPit]), tub(cap2, 0.062, rd, t => 1 + 0.12 * sin(t * 40), 110, 12), M({ op: 0.72, r: 0.3 }));
    const adh = K.part(B, 'adh', 'الهرمون المانع لإدرار البول (ADH)', 115, 'يحافظ على اتزان الماء: يتحد مع مستقبلات في خلايا الكلية فيزيد إعادة امتصاص الماء ويقلل كميته في البول.', [0, 0, 1], 0.4), oxt = K.part(B, 'oxyt', 'الأكسيتوسين', 116, 'يؤثر في العضلات الملساء للرحم، ويساعد على زيادة تقلصاتها وحدوث الطلق وسرعة عملية الولادة.', [0, 0, 1], 0.4), gh = K.part(B, 'gh', 'هرمون النمو', 110, 'يساعد على تنظيم نمو كتلة الجسم عن طريق تحفيز انقسام الخلايا في العضلات والنسيج العظمي، وينشط أثناء الطفولة والبلوغ.', [0, 0, 1], 0.4);
    const nV = LOW ? 14 : 22, iA = swarm(K, sc.add(adh, [sPit]), nV, bead(10), 0x2fb4ff, { ei: 0.35 }), iO = swarm(K, sc.add(oxt, [sPit]), nV, bead(10), 0xff6fae, { ei: 0.35 }), iG = swarm(K, sc.add(gh, [sPit]), nV, bead(10), 0x6cf08a, { ei: 0.3 });

    /* ================= مشهدا التغذية الراجعة: غدة ← مجرى الدم ← عضو هدف ================= */
    const VES = [[-1.45, -0.12, 0], [-0.5, -0.06, 0.02], [0.5, -0.1, 0.02], [1.45, -0.04, 0]], vesO = pipe(VES, 0.265, 10), vesI = pipe(VES, 0.185, 10);
    const vesG = net((x, y, z) => { const o = vesO(x, y, z); return o > 0.15 ? o : max(smax(smax(o, -vesI(x, y, z), 0.012), min(z - 0.0, 9), 0.01), abs(x) - 1.36); }, [-1.42, -0.42, -0.3], [1.42, 0.26, 0.06], 0.037, (C, ao, x, y, z) => { if (z > -0.016) C.copy(L(0xf4a8a0)); else C.copy(L(0x6a0f1a)).lerp(L(vesI(x, y, z) < 0.02 ? 0xd84a50 : 0xb8323a), cl(0.1 + 0.95 * ao, 0, 1)); }, 0.1, 1.45);
    K.add(sc.add(bl, ['thy', 'pan']), vesG, M());
    const rG = sc.add(bl, ['thy', 'pan']), nR = LOW ? 9 : 14, rI = (() => { const g = rbc(K); return swarm(K, rG, nR, g, 0xb3202c, { r: 0.32, ei: 0.1 }); })();
    /* الدرقية مكبرة، تدور لتكشف جاراتها على ظهرها */
    const TS = 3.6, thyG = sc.add(ty, ['thy']), parG = sc.add(pr, ['thy']), spinA = new THREE.Group(), spinB = new THREE.Group(); thyG.add(spinA); parG.add(spinB); [spinA, spinB].forEach(g => g.position.set(0, 0.92, -0.05)); K.add(spinA, sml(thg, [0, 0, 0], null, TS), M()); K.add(spinB, sml(paG(), [0, 0, 0], null, [TS, TS, TS]), M({ glow: 0x5a3a08 }));
    /* قطعة عظم مقطوعة تظهر العظم الإسفنجي */
    const bn = K.part(B, 'bone', 'العظام', 111, 'يخزن الكالسيوم في العظام أو يطلق منها إلى الدم بحسب الهرمون الذي يصل إليها.', [0, 0, 1], 0.4), bnO = uni(0.12, rc([-1.05, -1.02, 0], [1.05, -1.02, 0], 0.27, 0.27), ell(-1.15, -0.9, 0, 0.3, 0.27, 0.3), ell(-1.15, -1.18, 0, 0.3, 0.25, 0.3), ell(1.15, -0.9, 0, 0.3, 0.27, 0.3), ell(1.15, -1.18, 0, 0.3, 0.25, 0.3));
    const bnF = (x, y, z) => { const o = bnO(x, y, z); if (o > 0.15) return o; const h = max(o + 0.07, 0.0 - z - 0.22), por = LOW ? 0.02 : 0.05 * nz(x, y, z, 21) + 0.02; return smax(smax(o, -(max(h, -por) + 0.0), 0.02), z - 0.06, 0.012); };
    K.add(sc.add(bn, ['thy']), net(bnF, [-1.52, -1.5, -0.36], [1.52, -0.56, 0.1], 0.042, (C, ao, x, y, z) => { const o = bnO(x, y, z); if (o < -0.06) C.copy(L(0x8a4a2a)).lerp(L(0xf0c48c), cl(0.05 + 1.0 * ao + 0.2 * nz(x, y, z, 21), 0, 1)); else C.copy(L(0xa88a5c)).lerp(L(0xfff3d6), cl(0.1 + 0.95 * ao, 0, 1)); }, 0.09, 1.45), M());
    const ca = K.part(B, 'ca', 'الكالسيوم', 111, 'معدن مهم جدا في تكوين العظام وتجلط الدم، وفي القيام بوظائف الخلايا العصبية وانقباض العضلات.', [0, 0, 1], 0.4), ct = K.part(B, 'ct', 'الكالسيتونين (CT)', 111, 'يخفض مستوى الكالسيوم في الدم: يرسل إشارات إلى العظام لتزيد من امتصاصه، وإلى الكليتين لإفراز المزيد منه مع البول.', [0, 0, 1], 0.4), pt4 = K.part(B, 'pth', 'الهرمون الجاردرقي (PTH)', 111, 'يزيد من مستوى الكالسيوم في الدم: يحفز العظام على إطلاقه، والكليتين على إعادة امتصاصه، ويزيد امتصاص الأمعاء له من الغذاء.', [0, 0, 1], 0.4);
    const nQ = LOW ? 22 : 34, nM = LOW ? 12 : 18, iCa = swarm(K, sc.add(ca, ['thy']), nQ, bead(11), 0xfff2c2, { ei: 0.3 }), iCt = swarm(K, sc.add(ct, ['thy']), nM, bead(9), 0x3fd0e8, { ei: 0.4 }), iPt = swarm(K, sc.add(pt4, ['thy']), nM, bead(9), 0xffa21a, { ei: 0.4 });
    /* البنكرياس والكبد */
    K.add(sc.add(pn, ['pan']), sml(png, [-0.16, 0.92, 0], null, 2.0), M({ glow: 0x4a3010 }));
    const lv = K.part(B, 'liver', 'الكبد', 112, 'يحول الجلوكوز إلى جلايكوجين ويخزنه، ثم يعيده إلى جلوكوز عندما يرتبط الجلوكاجون بخلاياه.', [0, 0, 1], 0.4), lvO = uni(0.2, ell(-0.55, -0.98, 0, 0.72, 0.42, 0.4), ell(0.5, -0.88, 0, 0.68, 0.27, 0.3)), lvF = (x, y, z) => { const o = lvO(x, y, z); return o > 0.15 ? o : smax(o, -max(o + 0.075, -0.1 - z), 0.03); };
    K.add(sc.add(lv, ['pan']), net((x, y, z) => { const d = lvF(x, y, z); return d > 0.15 ? d : smax(d, z - 0.08, 0.015); }, [-1.34, -1.48, -0.44], [1.26, -0.52, 0.12], 0.047, (C, ao, x, y, z) => { const o = lvO(x, y, z); if (o < -0.05 && z < 0.05) { const c = nz(x, y, 0.4, 16); C.copy(L(0x5e1c12)).lerp(L(0xb85a44), cl(0.35 + 0.6 * abs(c) + 0.3 * ao, 0, 1)); } else C.copy(L(0x34100a)).lerp(L(z > 0.05 ? 0xc06a54 : 0x8f3626), cl(0.1 + ao, 0, 1)); }, 0.13, 1.45), M({ r: 0.4 }));
    const hexG = () => { const g = new THREE.TorusGeometry(0.72, 0.28, LOW ? 6 : 9, LOW ? 18 : 24), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), q = Math.atan2(y, x), k = cos(PI / 6) / cos(((q % (PI / 3)) + PI / 3) % (PI / 3) - PI / 6) * 1.06; a.setXYZ(i, x * k, y * k, a.getZ(i) * 1.1); } g.computeVertexNormals(); return g; };
    const gc = K.part(B, 'glyco', 'الجلايكوجين', 112, 'مادة يتحول إليها الجلوكوز وتخزن في الكبد.', [0, 0, 1], 0.4), gu = K.part(B, 'glu', 'الجلوكوز', 112, 'سكر ينظم مستواه في الدم هرمونا الأنسولين والجلوكاجون.', [0, 0, 1], 0.4), is = K.part(B, 'ins', 'الأنسولين', 112, 'يفرزه البنكرياس عندما يرتفع مستوى الجلوكوز، فيرسل إشارة إلى خلايا الكبد والعضلات لتسريع تحويل الجلوكوز إلى جلايكوجين.', [0, 0, 1], 0.4), gn = K.part(B, 'gluc', 'الجلوكاجون', 112, 'يفرزه البنكرياس عندما ينخفض مستوى الجلوكوز، فيرتبط بخلايا الكبد لتحول الجلايكوجين إلى جلوكوز وتطلقه في الدم.', [0, 0, 1], 0.4);
    /* سلسلة جلايكوجين متفرعة: مواضع وحداتها ثابتة */
    const GS = []; [[-1.0, 0.12, 6], [-0.95, -0.14, 6], [0.05, 0.08, 6]].forEach((q, b) => { for (let i = 0; i < q[2]; i++) GS.push([q[0] + i * 0.17, -0.98 + q[1] * 1.2 + 0.05 * sin(i * 1.4 + b), 0.03]); }); const nG = GS.length, iGy = swarm(K, sc.add(gc, ['pan']), nG, hexG(), 0xe8862a, { r: 0.26 }), iGu = swarm(K, sc.add(gu, ['pan']), nG, hexG(), 0xffd23c, { r: 0.26, ei: 0.25 }), iIn = swarm(K, sc.add(is, ['pan']), nM, bead(9), 0x2fb4ff, { ei: 0.4 }), iGn = swarm(K, sc.add(gn, ['pan']), nM, bead(9), 0xff5fa0, { ei: 0.4 });

    /* ================= مشهد الكظرية فوق الكلية ================= */
    const kA = { adr: [4.6, -1.22, 1.33, 0] }, onO = (x, y, z) => adF(x - AP[0], y - AP[1], z), zA = 0.002; const lens2 = (x, y, z) => onO(x, y, z) + 0.017;
    K.add(sc.add(kn, ['adr'], kA), net((x, y, z) => smax(knF(x - KP[0], y - KP[1], z + 0.01), z - 0.012, 0.01), [0.12, -0.58, -0.11], [0.43, -0.15, 0.03], 0.0125, (C, ao, x, y, z) => { if (z > 0.002) pyramids(C, x - KP[0], y - KP[1]); else knT(C, ao, x, y, z); }, 0.05, 1.5), M());
    K.add(sc.pick('kidney', 'adr'), tint(section((x, y, z) => knF(x - KP[0], y - KP[1], z + 0.01) + 0.002, [0.12, -0.58, 0], [0.43, -0.15, 0], 0.0135, 0.0056, 0.05, 0xffffff, 0xffffff, 0xffffff), (C, ao, x, y) => pyramids(C, x - KP[0], y - KP[1])), M({ double: true }));
    const cx = K.part(B, 'cortex', 'قشرة الغدة الكظرية', 113, 'الجزء الخارجي من الغدة، يبني الهرمون الستيرويدي ألدوستيرون ومجموعة الهرمونات القشرية السكرية، ومنها الكورتيزول.', [0, 0, 1], 0.4), md = K.part(B, 'medulla', 'الجزء الداخلي من الغدة الكظرية', 113, 'يفرز الإبينفرين (الأدرينالين) والنورإبينفرين (النورأدرينالين).', [0, 0, 1], 0.4);
    K.add(sc.add(cx, ['adr'], kA), net((x, y, z) => { const o = onO(x, y, z); return o > 0.03 ? o : smax(smax(o, -lens2(x, y, z), 0.003), z - zA, 0.003); }, [0.11, -0.22, -0.04], [0.38, -0.04, 0.02], 0.0063, (C, ao, x, y, z) => { if (z > zA - 0.004) { const d = -onO(x, y, z) / 0.017; C.copy(L(0xffe08a)).lerp(L(0xe89a1c), 0.5 + 0.5 * sin(d * 9 + 0.6 * nz(x, y, z, 200))); } else adT(C, ao, x, y, z); }, 0.02, 1.55), M({ glow: 0x5a3a08 }));
    K.add(sc.add(md, ['adr'], kA), net((x, y, z) => { const d = lens2(x, y, z) + 0.001; return d > 0.03 ? d : smax(d + 0.0012 * nz(x, y, z, 260), z - 0.007, 0.004); }, [0.12, -0.2, -0.03], [0.36, -0.06, 0.02], 0.0066, skin(0xd8405c, 0x5c0c26, { f: 120, w: 0.2 }), 0.014, 1.5), M());
    const VA = [[0.02, -0.02, 0.035], [0.12, -0.03, 0.03], [0.2, -0.015, 0.03], [0.3, -0.02, 0.03], [0.4, -0.04, 0.03], [0.5, -0.05, 0.03]], vA = curve(VA); K.add(sc.add(bl, ['adr'], kA), tub(VA, 0.0125, rd, null, 50, 12), M({ op: 0.65, r: 0.3 }));
    const ch = K.part(B, 'corth', 'الألدوستيرون والكورتيزول', 113, 'يؤثر الألدوستيرون في الكليتين وهو ضروري لإعادة امتصاص الصوديوم، ويساعد الكورتيزول على زيادة مستوى الجلوكوز في الدم ويقلل من الالتهابات.', [0, 0, 1], 0.4), ei = K.part(B, 'epi', 'الإبينفرين والنورإبينفرين', 113, 'يعملان معا على زيادة معدل نبض القلب وضغط الدم ومعدل التنفس ومستوى السكر في الدم في المواقف العصيبة.', [0, 0, 1], 0.4), iCo = swarm(K, sc.add(ch, ['adr'], kA), nV, bead(9), 0x46e0c0, { ei: 0.4 }), iEp = swarm(K, sc.add(ei, ['adr'], kA), nV, bead(9), 0xff8ad0, { ei: 0.4 });

    /* ================= الخلية الهدف (الشكلان 4-12 و4-13) ================= */
    const cE = K.part(B, 'cell', 'الخلية الهدف', 109, 'تحمل مستقبلات خاصة بالهرمون: داخل الخلية للهرمون الستيرويدي، وعلى سطح الغشاء البلازمي لهرمون الحمض الأميني.', [0, 0, 1], 0.4), nu = K.part(B, 'nucleus', 'النواة', 109, 'يرتبط فيها الهرمون ومستقبله المتحدان مع DNA، فيحفز ذلك جينات محددة لبناء بروتينات معينة.', [0, 0, 1], 0.4), rP = K.part(B, 'recept', 'المستقبل', 109, 'تركيب يرتبط به هرمون معين، فتبدأ الاستجابة المرغوبة للخلية.', [0, 0, 1], 0.4);
    const ceO = (x, y, z) => ell(0, -0.12, 0, 1.45, 1.2, 0.9)(x, y, z) + 0.03 * sin(x * 4 + 1) * sin(y * 4.5), ceF = (x, y, z) => { const o = ceO(x, y, z); return o > 0.2 ? o : smax(smax(o, -(o + 0.15), 0.02), z - 0.1, 0.02); };
    K.add(sc.add(cE, ['cell']), net(ceF, [-1.58, -1.42, -0.98], [1.58, 1.18, 0.16], 0.066, (C, ao, x, y, z) => { const o = ceO(x, y, z); if (z > 0.075) { C.copy(L(0xffd9a0)).lerp(L(0xe08a4a), 0.5 + 0.5 * cos(PI * 2 * (o / 0.15))); } else C.copy(L(0x1e4a66)).lerp(L(o > -0.07 ? 0x5aa8c8 : 0x9ad4e4), cl(0.12 + 0.9 * ao, 0, 1)); }, 0.2, 1.4), M({ r: 0.36 }));
    const nuF = (x, y, z) => { const o = ell(-0.35, -0.5, -0.25, 0.52, 0.46, 0.42)(x, y, z); return o > 0.15 ? o : smax(smax(o, -(o + 0.095), 0.015), z + 0.02, 0.015); }, dna = [0, PI].map(p => { const q = []; for (let i = 0; i <= 26; i++) { const t = i / 26; q.push([-0.72 + 0.74 * t, -0.5 + 0.16 * sin(t * 4) + 0.075 * cos(t * 17 + p), -0.18 + 0.075 * sin(t * 17 + p)]); } return tub(q, 0.02, p ? 0xf2b134 : 0x4fa3e0, null, 70, 7); }), rung = []; for (let i = 1; i < 20; i++) { const t = i / 20, y = -0.5 + 0.16 * sin(t * 4), x = -0.72 + 0.74 * t, a = t * 17; rung.push(tub([[x, y + 0.07 * cos(a), -0.18 + 0.07 * sin(a)], [x, y - 0.07 * cos(a), -0.18 - 0.07 * sin(a)]], 0.01, 0xe8ecf4, null, 6, 5)); }
    K.add(sc.add(nu, ['cell']), U.merge([net(nuF, [-0.92, -1.0, -0.72], [0.22, 0.0, 0.03], 0.043, (C, ao, x, y, z) => { if (z > -0.04) C.copy(L(0xd4c0ff)); else C.copy(L(0x36207a)).lerp(L(0x9478e8), cl(0.1 + 0.95 * ao, 0, 1)); }, 0.1, 1.45), ...dna, ...rung]), M({ glow: 0x2a1a5a }));
    /* مستقبل السطح ومستقبل داخلي على هيئة كأس */
    const cup = s => tint(sml(new THREE.LatheGeometry(K.smoothProfile([[0.001, -0.12], [0.1, -0.1], [0.14, 0.02], [0.15, 0.12], [0.115, 0.13], [0.085, 0.05], [0.001, 0.015]], LOW ? 14 : 22).map(p => new THREE.Vector2(max(1e-3, p[0]), p[1])), K.seg(24)), [0, 0, 0], null, s), two(0x5a9aff, 0x1a3f9a, (x, y) => 0.5 - 3 * y));
    const rcG = sc.add(rP, ['cell']), RSF = [0.62, 0.86, 0.1], rS = new THREE.Group(), rIn = new THREE.Group(); rcG.add(rS, rIn); K.add(rS, U.merge([cup(1.15), tint(sml(new THREE.CylinderGeometry(0.055, 0.05, 0.34, 14), [0, -0.27, 0]), one(0x2f62c8)), tint(sml(bead(16), [0, -0.46, 0], null, [0.12, 0.09, 0.12]), one(0xff9a3c))]), M({ glow: 0x142c5a })); rS.position.set(...RSF); rS.rotation.z = -0.42; K.add(rIn, cup(1.1), M({ glow: 0x142c5a }));
    const sH = K.part(B, 'ster', 'هرمون ستيرويدي', 108, 'هرمون دهني يذوب في الدهون فينتشر عبر الغشاء البلازمي، ومنه الإستروجين والبروجستيرون والتستوستيرون.', [0, 0, 1], 0.4), aH = K.part(B, 'amh', 'هرمون حمض أميني', 109, 'يتكون من أحماض أمينية، ومنه الأنسولين وهرمونات النمو، ولا يستطيع الانتشار عبر الغشاء البلازمي.', [0, 0, 1], 0.4), pO = K.part(B, 'prot', 'بروتين', 108, 'يحفز الهرمون الستيرويدي عملية بنائه في الخلية.', [0, 0, 1], 0.4);
    const four = () => { const g = []; [[-0.09, -0.045], [-0.015, 0.0], [0.055, 0.05]].forEach(p => g.push(sml(hexG(), [p[0], p[1], 0], [0, 0, PI / 6], 0.044))); g.push(sml(hexG(), [0.12, 0.09, 0], null, 0.036)); return tint(U.merge(g), one(0xffb02e)); }, sG = sc.add(sH, ['cell']), aG = sc.add(aH, ['cell']);
    const sM = K.add(sG, sml(four(), [0, 0, 0], null, 1.25), M({ glow: 0x6a4208 })), aM = K.add(aG, U.merge(Array.from({ length: 9 }, (_, i) => tint(sml(bead(12), [0.09 * cos(i * 1.9) * (0.4 + 0.07 * i), -0.06 + 0.028 * i, 0.08 * sin(i * 1.9)], null, 0.045), one([0xff6f91, 0xffc233, 0x7bd66f][i % 3])))), M({ glow: 0x4a1a2a })), prI = swarm(K, sc.add(pO, ['cell']), 14, bead(10, 0.05), 0x54d17a, { ei: 0.3 });

    /* ---- التسميات ---- */
    const T = (g, t, a, p, own) => tag(K, g, t, a, p, own), pk = sc.pick;
    T(hyG, 'تحت المهاد', [-0.13, 1.52, 0.05], [-1.5, 1.7, 0.4], true); T(piG, 'الغدة النخامية', [0.02, 1.3, 0.13], [1.5, 1.3, 0.4]); T(pcG, 'الغدة الصنوبرية', [0.18, 1.61, -0.05], [1.5, 1.7, 0.4]); T(tyG, 'الغدة الدرقية', [-0.12, 0.93, 0.12], [-1.5, 1, 0.4], true); T(pk('thymus', 'map'), 'الغدة الزعترية', [0.09, 0.4, 0.1], [1.5, 0.6, 0.4]); T(adG, 'الغدد الكظرية', [-0.26, -0.13, 0.03], [-1.5, 0, 0.4]); T(knG, 'الكلية', [-0.36, -0.38, 0.05], [-1.5, -0.5, 0.4], true); T(pnG, 'البنكرياس', [0.22, -0.29, 0.13], [1.5, -0.2, 0.4], true); T(pk('ovary', 'map'), 'المبيضان', [-0.66, -1.49, 0.42], [-1.6, -1.4, 0.4]); T(pk('testes', 'map'), 'الخصيتان', [0.66, -1.49, 0.42], [1.6, -1.4, 0.4]); T(blG, 'مجرى الدم', [0.84, 0.0, 0.02], [1.5, 0.2, 0.4], true); T(prG, 'جارات الدرقية', [0.1, 1.03, -0.02], [1.5, 1.05, 0.4], true);
    T(pk('hypo', sPit), 'تحت المهاد', [-0.8, 1.05, 0.02], [-1.6, 1.3, 0.4], true); T(pk('pitA', sPit), 'الجزء الأمامي للغدة النخامية', [-0.6, -0.6, 0.4], [-1.7, -0.3, 0.4]); T(pk('pitP', sPit), 'الجزء الخلفي للغدة النخامية', [0.79, -0.6, 0.03], [1.7, -0.5, 0.4]); T(pk('axons', sPit), 'المحاور العصبية', AX[2][2], [1.7, 0.5, 0.4]); T(pk('blood', sPit), 'مجرى الدم', [-0.5, -1.3, 0.45], [-1.6, -1.4, 0.4], true); T(pk('adh', sPit), 'ADH', AX[1][5], [1.7, -1.2, 0.4]); T(pk('oxyt', sPit), 'الأكسيتوسين', AX[2][5], [1.7, -0.9, 0.4]); T(pk('gh', sPit), 'هرمون النمو', [-0.98, -1.08, 0.36], [-1.7, -0.9, 0.4]);
    T(thyG, 'الغدة الدرقية', [-0.42, 0.9, 0.15], [-1.7, 1.1, 0.4], true); const parT = parG; tag(K, parT, 'الغدد جارات الدرقية', [0.38, 0.8, 0.24], [1.7, 1.1, 0.4], true); T(rG, 'الدم', [1.0, 0.1, 0.03], [1.7, 0.1, 0.4], true); T(pk('bone', 'thy'), 'العظام', [1.2, -0.82, 0.08], [1.7, -0.9, 0.4]); T(pk('ca', 'thy'), 'الكالسيوم', [-0.6, -0.12, 0.1], [-1.7, -0.1, 0.4]); T(pk('ct', 'thy'), 'الكالسيتونين (CT)', [0.42, 0.42, 0.1], [1.7, 0.5, 0.4]); T(pk('pth', 'thy'), 'الهرمون الجاردرقي (PTH)', [0.42, 0.42, 0.1], [1.7, 0.5, 0.4]);
    T(pk('pancreas', 'pan'), 'البنكرياس', [-0.8, 0.72, 0.2], [-1.7, 0.9, 0.4], true); T(pk('liver', 'pan'), 'الكبد', [-1.05, -0.9, 0.08], [-1.7, -0.9, 0.4]); T(pk('glyco', 'pan'), 'الجلايكوجين', [0.5, -0.95, 0.1], [1.7, -1, 0.4]); T(pk('glu', 'pan'), 'الجلوكوز', [-0.6, -0.12, 0.1], [-1.7, -0.1, 0.4]); T(pk('ins', 'pan'), 'الأنسولين', [0.42, 0.42, 0.1], [1.7, 0.5, 0.4]); T(pk('gluc', 'pan'), 'الجلوكاجون', [0.42, 0.42, 0.1], [1.7, 0.5, 0.4]);
    T(pk('cortex', 'adr'), 'قشرة الغدة الكظرية', [0.176, -0.133, 0.004], [-1.6, 0.9, 0.4]); T(pk('medulla', 'adr'), 'الجزء الداخلي من الغدة', [0.25, -0.13, 0.01], [1.6, 0.6, 0.4]); T(pk('kidney', 'adr'), 'الكلية', [0.37, -0.36, 0.01], [1.6, -0.6, 0.4], true); T(pk('blood', 'adr'), 'مجرى الدم', [0.42, -0.04, 0.045], [1.6, 1, 0.4], true); T(pk('corth', 'adr'), 'الألدوستيرون والكورتيزول', [0.19, -0.05, 0.03], [-1.6, 1.2, 0.4]); T(pk('epi', 'adr'), 'الإبينفرين والنورإبينفرين', [0.27, -0.05, 0.035], [1.6, 1.2, 0.4]);
    T(pk('cell', 'cell'), 'الغشاء البلازمي', [-1.33, 0.2, 0.1], [-1.8, 0.4, 0.4]); T(pk('nucleus', 'cell'), 'النواة', [-0.78, -0.72, -0.02], [-1.8, -0.8, 0.4]); tag(K, rcG, 'المستقبل', [0.71, 0.72, 0.24], [1.8, 0.6, 0.4], true); const tS = tag(K, sG, 'هرمون ستيرويدي', [0, 0, 0.06], [-1.7, 1.3, 0.4], true), tA = tag(K, aG, 'هرمون حمض أميني', [0, 0, 0.1], [1.7, 1.3, 0.4], true); T(pk('prot', 'cell'), 'بروتين', [0.62, -0.7, 0.05], [1.8, -0.8, 0.4]);

    /* ================= الحركة ================= */
    B.root.rotation.set(0.03, 0.1, 0);
    const fr = framer(B), q = V(0, 0, 0), sd = Array.from({ length: 60 }, () => [R(), R(), R(), R()]); let step = -1, last = null, yaw = 0;
    const PATH = [0, 1, 4, 6].map((b, j) => [9, 10, 7].map((e, k) => { const a = BR[b].slice().reverse(), o = BR[j === 3 && k === 2 ? 5 : e], y0 = BR[b][0][1], y1 = o[0][1], m = []; const n = Math.max(1, Math.round(abs(y1 - y0) / 0.3)); for (let i = 1; i < n; i++) m.push([0, mix(y0, y1, i / n), -0.09]); return curve([...a, ...m, ...o]); }));
    const vesY = x => curveY(x), VC = curve(VES); function curveY(x) { return VC.getPoint(cl((x + 1.45) / 2.9, 0, 1), q).y; }
    /* مواد تنتقل بين الدم والعضو الهدف: dir = 1 إلى العضو، -1 إلى الدم؛ slot موضع الوحدة في العضو */
    const shuttle = (im, n, t, dir, s, slot, im2) => { for (let i = 0; i < n; i++) { const f = ((t * 0.09 + sd[i][0]) % 1), a = dir > 0 ? f : 1 - f, x0 = -1.2 + 2.4 * ((i * 0.618) % 1), p = slot(i), w = sst(0.35, 0.72, a), x = mix(x0 + 0.25 * sin(t * 0.4 + i) * (1 - w) + (a - 0.2) * 0.5 * (1 - w), p[0], w), yb = vesY(cl(x, -1.3, 1.3)) + 0.12 * (sd[i][1] - 0.5) * 2, y = mix(yb, p[1], w), z = mix(0.05 + 0.1 * sd[i][2], p[2] + 0.06, w) + 0.16 * sin(PI * w), k = s * sst(0, 0.05, f) * sst(1, 0.95, f), inT = im2 && a > 0.78; place(im, i, [x, y, z], im2 ? [0.4 * (1 - w) * sin(t + i), 0.4 * (1 - w), 0.5 * (1 - w)] : null, inT ? 1e-4 : k); if (im2) place(im2, i, p, null, inT ? k : 1e-4); } };
    /* هرمون من الغدة إلى مجرى الدم ثم إلى العضو الهدف */
    const send = (im, on, n, t, src, s, ty0) => { for (let i = 0; i < n; i++) { const f = (i / n + t * 0.11) % 1, g = src(i), x1 = cl(g[0] * 1.25 + 0.5 * (sd[i][1] - 0.5), -1.1, 1.1), x2 = cl(x1 + 0.5 * (sd[i][2] - 0.5), -1.05, 1.05); if (f < 0.38) { const k = sst(0, 0.38, f); q.set(mix(g[0], x1, k), mix(g[1], vesY(x1) + 0.05, k), mix(g[2], 0.1, k) + 0.12 * sin(PI * k)); } else if (f < 0.62) { const k = (f - 0.38) / 0.24, x = mix(x1, x2, k), y = vesY(x) + 0.05; q.set(x, y, 0.1); } else { const k = sst(0.62, 1, f), y = vesY(x2) + 0.05; q.set(x2, mix(y, ty0, k), 0.1 + 0.16 * sin(PI * k)); } place(im, i, [q.x, q.y, q.z], null, on ? s * sst(0, 0.05, f) * sst(1, 0.93, f) : 1e-4); } };
    const pose = (t, dt) => {
      const now = sc.now;
      if (now === 'map') { for (let j = 0; j < 4; j++) for (let i = 0; i < nH; i++) { const f = (i / nH + t * 0.05 + 0.03 * sd[i][0]) % 1, w = PATH[j][i % 3]; w.getPointAt(f, q); place(hI[j], i, [q.x + 0.014 * (sd[i][1] - 0.5), q.y, q.z + 0.03], null, 0.0215 * sst(0, 0.05, f) * sst(1, 0.93, f)); } }
      else if (now === sPit) { const V6 = (im, j0) => { for (let i = 0; i < nV; i++) { const f = (i / nV + t * 0.045 + 0.04 * sd[i][0]) % 1, c = AXC[(i * 2 + j0) % 4]; let s = 0.036; if (f < 0.72) { c.getPointAt(f / 0.72, q); q.x += 0.022 * sin(i * 2); q.z += 0.035; if (f > 0.66) { q.x += 0.05 * sin(i * 3); q.y += 0.05 * cos(i * 5); } } else { const k = (f - 0.72) / 0.28, e = AX[(i * 2 + j0) % 4][5]; cC2.getPointAt(mix(0.24, 0.04, k), VT); q.set(e[0], e[1], e[2]).lerp(VT, sst(0, 0.5, k)); q.z += 0.05; } place(im, i, [q.x, q.y, q.z], null, s * sst(0, 0.05, f) * sst(1, 0.95, f)); } }; V6(iA, 0); V6(iO, 1);
        for (let i = 0; i < nV; i++) { const f = (i / nV + t * 0.06) % 1, a = i * 2.4; if (f < 0.4) { const k = f / 0.4; q.set(-0.42 + 0.36 * cos(a), -0.6 + 0.3 * sin(a), 0.36); cC2.getPointAt(0.55 + 0.2 * sd[i][1], VT); q.lerp(VT, sst(0.1, 1, k)); q.z += 0.08; } else { cC2.getPointAt(mix(0.55 + 0.2 * sd[i][1], 1, (f - 0.4) / 0.6), q); q.z += 0.05; } place(iG, i, [q.x, q.y, q.z], null, 0.036 * sst(0, 0.06, f) * sst(1, 0.94, f)); } }
      else if (now === 'thy' || now === 'pan') {
        for (let i = 0; i < nR; i++) { const x = -1.3 + 2.6 * ((i / nR + t * 0.05) % 1); place(rI, i, [x, vesY(x) + 0.16 * (sd[i][1] - 0.5), -0.06 + 0.05 * sd[i][2]], [t * 0.6 + i, i * 2, t * 0.4], 0.085 * sst(-1.3, -1.15, x) * sst(1.3, 1.15, x)); }
        if (now === 'thy') { const back = step === 6, tgt = back ? PI : 0.35 * sin(t * 0.5); yaw = dt ? yaw + (tgt - yaw) * (1 - Math.exp(-dt * 2.5)) : tgt; spinA.rotation.y = spinB.rotation.y = yaw;
          shuttle(iCa, nQ, t, back ? -1 : 1, 0.047, i => [-1.05 + 2.1 * ((i * 0.382) % 1), -1.02 + 0.22 * (sd[i][3] - 0.5), 0.02]); send(iCt, !back, nM, t, i => [0.36 * (i % 2 ? 1 : -1) + 0.14 * sin(i), 0.86 + 0.2 * cos(i * 2), 0.2], 0.036, -0.9); send(iPt, back, nM, t, i => { const p = paP[i % 4]; return [-p[0] * TS, 0.92 + p[1] * TS, 0.3]; }, 0.036, -0.9); place(back ? iPt : iCt, nM - 1, [0.42, 0.42, 0.1], null, 0.04); place(iCa, nQ - 1, [-0.6, -0.12, 0.1], null, 0.05); }
        else { const low = step === 8; shuttle(iGu, nG, t, low ? -1 : 1, 0.088, i => GS[i], iGy); const src = i => [-0.8 + 1.7 * sd[i][3], 0.72 + 0.42 * sd[i][3], 0.2]; send(iIn, !low, nM, t, src, 0.036, -0.85); send(iGn, low, nM, t, src, 0.036, -0.85); place(low ? iGn : iIn, nM - 1, [0.42, 0.42, 0.1], null, 0.04); place(iGu, nG - 1, [-0.6, -0.12, 0.1], null, 0.088); place(iGy, nG - 1, [0, 0, 0], null, 1e-4); } }
      else if (now === 'adr') { const go2 = (im, on, src) => { for (let i = 0; i < nV; i++) { const f = (i / nV + t * 0.07) % 1, g = src(i), v = 0.22 + 0.3 * sd[i][1]; if (f < 0.45) { vA.getPointAt(v, VT); q.set(g[0], g[1], g[2]).lerp(VT, sst(0, 1, f / 0.45)); q.z += 0.014; } else { vA.getPointAt(mix(v, 1, (f - 0.45) / 0.55), q); q.z += 0.011; } place(im, i, [q.x, q.y, q.z], null, 0.0066 * sst(0, 0.06, f) * sst(1, 0.94, f)); } }; go2(iCo, true, i => [0.2 + 0.1 * sd[i][2], -0.1 - 0.06 * sd[i][3], 0.012]); go2(iEp, true, i => [0.225 + 0.05 * sd[i][3], -0.13 - 0.02 * sd[i][2], 0.012]); place(iCo, nV - 1, [0.19, -0.05, 0.03], null, 0.0072); place(iEp, nV - 1, [0.27, -0.05, 0.035], null, 0.0072); }
      else if (now === 'cell') {
        const s1 = step === 1, c = (t * 0.115) % 1, SP = SPC.getPointAt(cl(sst(0, 0.72, c), 0, 1), q); sM.position.copy(SP); sM.scale.setScalar(max(1e-3, sst(0, 0.05, c) * sst(1, 0.95, c))); sM.rotation.set(0.3 * sin(t), 0.4 * sin(t * 0.7), t * 0.15); const jn = c > 0.4 && c < 0.96; rIn.position.set(jn ? SP.x : -0.62, jn ? SP.y - 0.14 : 0.14, 0.12); if (s1 && rcG.userData.tag) rcG.userData.tag.position.set(rIn.position.x - 0.71, rIn.position.y - 0.72, 0.16);
        const a = sst(0.02, 0.35, c), off = sst(0.88, 1, c), bx = RSF[0] + 0.05, by = RSF[1] + 0.12; aM.position.set(mix(1.35, bx, a) + 0.3 * off, mix(1.5, by, a) + 0.3 * off, 0.12); aM.scale.setScalar(max(1e-3, sst(0, 0.05, c) * sst(1, 0.95, c))); aM.rotation.y = t * 0.6; const hit = c > 0.33 && c < 0.88 ? 1 : 0; rS.scale.setScalar(1 + 0.05 * hit * sin(t * 9));
        [[sG, sM], [aG, aM]].forEach(p => { if (p[0].userData.tag) p[0].userData.tag.position.copy(p[1].position); });
        for (let i = 0; i < 14; i++) { const f = ((c - (s1 ? 0.62 : 0.4) + 1) % 1) / 0.6 - i * 0.03, vis = sst(0, 0.12, f) * sst(1.15, 0.95, f), an = i * 1.35; if (s1) q.set(0.15 + 0.075 * i * 0.62 + 0.1 * f, -0.72 + 0.06 * sin(an) + 0.02 * i, 0.02 + 0.06 * cos(an)); else q.set(0.42 + 0.3 * cos(i * 2.4) * f * sqrt(i / 14) - 0.2 * f, 0.3 - 0.75 * f * (0.4 + 0.6 * sd[i][1]) , 0.02); place(prI, i, [q.x, q.y, q.z], null, s1 ? 0.052 * vis : 1e-4); }
      }
    };
    const VT = V(0, 0, 0), SPC = curve([[-1.12, 1.08, 0.14], [-0.95, 0.85, 0.12], [-0.62, 0.32, 0.12], [-0.52, 0.0, 0.12], [-0.42, -0.36, 0.0]]);
    /* ================= الخطوات ================= */
    const GL = ['hypo', 'pit', 'pineal', 'thyroid', 'para', 'thymus', 'adrenal', 'kidney', 'pancreas', 'ovary', 'testes', 'blood', 'horm', 'body'];
    const MAP = ['map', 'cell', 'cell', sPit, 'map', 'thy', 'thy', 'pan', 'pan', 'adr', 'adr', sPit, 'map'], NM = { '-1': ['pit', 'pineal', 'thyroid', 'thymus', 'adrenal', 'pancreas', 'ovary', 'testes'], 0: ['pit', 'thyroid', 'adrenal', 'pancreas', 'blood'], 1: ['cell', 'nucleus', 'recept', 'ster', 'prot'], 2: ['cell', 'recept', 'amh', 'nucleus'], 3: ['pitA', 'gh', 'blood', 'hypo', 'pitP'], 4: ['hypo', 'pit', 'thyroid', 'adrenal', 'ovary', 'testes'], 5: ['thyroid', 'ct', 'ca', 'bone', 'blood'], 6: ['para', 'pth', 'ca', 'bone', 'blood'], 7: ['pancreas', 'ins', 'glu', 'liver', 'glyco'], 8: ['pancreas', 'gluc', 'glu', 'liver', 'glyco'], 9: ['cortex', 'corth', 'kidney', 'blood'], 10: ['medulla', 'epi', 'blood'], 11: ['hypo', 'axons', 'pitP', 'adh', 'oxyt'], 12: ['pit', 'thyroid', 'pancreas', 'adrenal', 'blood'] };
    const SN = { map: NM[-1], pit: ['hypo', 'pitA', 'pitP', 'axons', 'adh', 'oxyt', 'gh'], thy: ['thyroid', 'bone', 'ca', 'blood', 'ct'], pan: ['pancreas', 'liver', 'glu', 'glyco', 'ins'], adr: ['cortex', 'medulla', 'kidney', 'corth', 'epi'], cell: NM[1] }, FIT = { map: LOW ? [[0, 0, 0], 1.82] : null, pit: [[0, 0, 0], 1.75], thy: [[0, 0.05, 0], 1.78], pan: [[0, 0, 0], 1.75], adr: [[0, 0, 0], 1.6], cell: [[0, 0, 0], 1.85] };
    const go = (i, act) => { act = act || 'all'; step = i; const own = { cortex: 'adr', medulla: 'adr' }; sc.set(MAP[i] || (act !== 'all' ? own[act] || sc.of(act) : 'map')); const n = i < 0 ? SN[sc.now] : NM[i]; B.parts.forEach(p => { const k = p.userData.key; p.userData.mute = n.indexOf(k) < 0 && k !== act; }); sc.mute(null); sG.visible = i !== 2; aG.visible = i === 2; rIn.visible = i !== 2; rS.visible = i === 2; if (rcG.userData.tag) rcG.userData.tag.position.set(...(i === 2 ? [0, 0, 0] : [-1.33, -0.55, 0])); const v = FIT[sc.now]; fr.go(v ? v[0] : null, v ? v[1] : 0); if (!B.upd || last === null) pose(i === 1 ? 7.5 : i === 2 ? 4.5 : 3.4, 0); };
    K.idle(B, t => { const dt = last === null ? 0 : cl(t - last, 0, 0.1); last = t; pose(t, dt); fr.tick(t); });
    B.root.userData.onActive = k => { if (step < 0) go(-1, k); };
    K.views(B, {
      xray: ['thyroid', 'thymus', 'pancreas', 'kidney'],
      cutaway: { parts: ['thyroid', 'thymus', 'kidney', 'adrenal', 'para'], normal: [0, 0, -1], point: [0, 0, Z0] },
      steps: [
        { caption: 'ينتج جهاز الغدد الصم الهرمونات التي تطلق إلى مجرى الدم، ويتم توزيعها إلى خلايا الجسم، فتؤثر في خلايا وأنسجة مستهدفة معينة.', sourcePage: 108, parts: GL },
        { caption: 'الهرمون الستيرويدي يذوب في الدهون فينتشر عبر الغشاء البلازمي، ويرتبط مع المستقبل داخل الخلية، ثم يرتبطان معا مع DNA في النواة فيحفز ذلك بناء البروتين.', sourcePage: 109, parts: ['cell', 'nucleus', 'recept', 'ster', 'prot'] },
        { caption: 'هرمون الحمض الأميني لا يستطيع الانتشار خلال الغشاء، فيرتبط مع مستقبل على سطحه، وينشط المستقبل إنزيما داخل الغشاء يبدأ مسارا كيميائيا يؤدي إلى الاستجابة.', sourcePage: 109, parts: ['cell', 'recept', 'amh', 'nucleus'] },
        { caption: 'الغدة النخامية سيدة الغدد الصم، ويحفز هرمون النمو الذي تفرزه انقسام الخلايا في العضلات والنسيج العظمي، وينشط خصوصا في الطفولة ومرحلة البلوغ.', sourcePage: 110, parts: ['pitA', 'gh', 'blood', 'hypo', 'pitP', 'axons'] },
        { caption: 'تنظم هرمونات الغدة النخامية عمل غدد صم أخرى، منها الدرقية والكظرية والمبيضان والخصيتان.', sourcePage: 110, parts: ['pit', 'thyroid', 'adrenal', 'ovary', 'testes', 'blood', 'horm', 'body', 'hypo'] },
        { caption: 'عندما يرتفع مستوى الكالسيوم في الدم تفرز الغدة الدرقية الكالسيتونين، فيرسل إشارات إلى العظام لتزيد من امتصاص الكالسيوم، فينخفض مستواه في الدم.', sourcePage: 111, parts: ['thyroid', 'para', 'ct', 'ca', 'bone', 'blood'] },
        { caption: 'عندما ينخفض مستوى الكالسيوم تزيد الغدد جارات الدرقية إنتاج الهرمون الجاردرقي، فيحفز العظام على إطلاق الكالسيوم إلى الدم. هكذا تعمل الغدتان معا بتأثيرات متضادة.', sourcePage: 111, parts: ['para', 'thyroid', 'pth', 'ca', 'bone', 'blood'] },
        { caption: 'عندما يرتفع مستوى الجلوكوز في الدم يفرز البنكرياس الأنسولين، فيتحول الجلوكوز إلى جلايكوجين يخزن في الكبد، ويقل جلوكوز الدم.', sourcePage: 112, parts: ['pancreas', 'ins', 'glu', 'glyco', 'liver', 'blood'] },
        { caption: 'عندما ينخفض مستوى الجلوكوز في الدم يفرز البنكرياس الجلوكاجون، فتحول خلايا الكبد الجلايكوجين إلى جلوكوز وتطلقه في الدم.', sourcePage: 112, parts: ['pancreas', 'gluc', 'glu', 'glyco', 'liver', 'blood'] },
        { caption: 'تقع الغدد الكظرية في أعلى الكليتين، وتبني قشرتها الألدوستيرون الضروري لإعادة امتصاص الصوديوم، والكورتيزول الذي يزيد مستوى الجلوكوز ويقلل من الالتهابات.', sourcePage: 113, parts: ['cortex', 'corth', 'medulla', 'kidney', 'blood'] },
        { caption: 'يفرز الجزء الداخلي من الغدة الكظرية الإبينفرين والنورإبينفرين، فيزيدان معدل نبض القلب وضغط الدم ومعدل التنفس ومستوى السكر في الدم.', sourcePage: 113, parts: ['medulla', 'epi', 'cortex', 'blood'] },
        { caption: 'تنتج منطقة تحت المهاد الهرمون المانع لإدرار البول والأكسيتوسين، وينتقلان عبر المحاور العصبية ويخزنان في نهاياتها في الغدة النخامية إلى حين الحاجة إليهما.', sourcePage: 115, parts: ['hypo', 'axons', 'pitP', 'adh', 'oxyt', 'pitA', 'blood'] },
        { caption: 'التغذية الراجعة السلبية تعيد النظام إلى النقطة المرجعية بمجرد انحرافه عنها، وبها يحافظ جهاز الغدد الصم على الاتزان الداخلي للجسم.', sourcePage: 109, parts: GL }
      ],
      onStep: i => go(i)
    });
    go(-1);
  });
})();
