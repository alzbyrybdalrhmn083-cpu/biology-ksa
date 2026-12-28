/* =====================================================================
 * biology-ksa — js/models/bio22/ch9.js
 * مجسمات الفصل 9 من «الأحياء 2-2» (الوراثة المعقدة والوراثة البشرية)
 *   b22_9_1  مخطط السلالة: رموزه، ثم مخطط صفة متنحية (تاي - ساكس) ومخطط صفة سائدة لثلاثة أجيال (الأشكال 9-1 إلى 9-3، ص 235–237)
 *   b22_9_2  الكروموسومان الجنسيان X وY: تحديد الجنس، وعمى اللونين، وجسم بار، وفرو قطة الكاليكو (الأشكال 9-9 إلى 9-12، ص 243–245)
 *   b22_9_3  المخطط الكروموسومي لثلاثة وعشرين زوجا، والقطع الطرفية، وعدم الانفصال، ومتلازمة داون (الأشكال 9-16 إلى 9-18، ص 249–252)
 * كل اسم وتعليق من نص الكتاب مع صفحته. يحمل كسولا عبر registry.js.
 * ===================================================================== */
(function () {
  'use strict';
  const D = window.BioModels21.define, U = window.BioModels22, THREE = window.THREE, S3 = window.BioStage3D;
  const LOW = U.LOW, { abs, min, max, sqrt, hypot, sin, cos, pow, exp, floor, PI } = Math;
  const { cl, sst, ell, rc, smin, smax, uni, net, geom, lin, tint, framer, mix, ease } = U;

  /* ================= أدوات الفصل ================= */
  const vcm = (K, glow, o) => U.vc(K, Object.assign({ r: 0.42, m: 0.04, glow: new THREE.Color(glow).multiplyScalar(0.55).getHex() }, o || {}));
  const duo = (hi, lo, p) => { const a = lin(hi), b = lin(lo); return (C, ao) => C.copy(b).lerp(a, cl(0.05 + 1.0 * pow(cl(ao, 0, 1), p || 1.3), 0, 1)); };
  const noise = (x, y, z) => sin(x * 7.3 + 1.9 * sin(y * 4.7)) * sin(y * 6.1 + 1.7 * sin(z * 5.3)) * 0.6 + sin(x * 15.1 + y * 9.7 + 2 * sin(z * 11)) * 0.4;
  const curve = (p, closed) => new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(q[0], q[1], q[2] || 0)), !!closed, 'centripetal');
  const nouv = g => { g.deleteAttribute('uv'); return g; };
  /* نسبة تقدم خطوة: من a إلى b بتسارع ناعم */
  const seg = (t, a, b) => ease(cl((t - a) / (b - a), 0, 1));

  /* ---- كروماتيدات متحركة: لكل خيط محور يحسب في كل إطار، وسطح كروماتين ملتف محفوظ على هيئة نصف قطر لكل رأس ----
   * L: [{ a, b (طولا الذراعين حول السنترومير), r, c: [لون, لون الجزء المتبادل], ux (موضع العبور على المحور), seed }] */
  function strands(L, o) {
    o = o || {};
    const n = o.n || (LOW ? 62 : 116), m = o.m || (LOW ? 11 : 16), cap = LOW ? 3 : 5, nr = n + 1, nv = nr * (m + 1), N = L.length * nv, pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), col = new Float32Array(N * 3), I = [];
    const cs = [], sn = []; for (let j = 0; j <= m; j++) { cs.push(cos(j / m * 2 * PI)); sn.push(sin(j / m * 2 * PI)); }
    const S = L.map((q, k) => {
      const len = q.a + q.b, r0 = q.r, s = new Float32Array(nr), R = new Float32Array(nv), NT = new Float32Array(nv), NC = new Float32Array(nv), sd = q.seed || k * 1.7 + 1, A = new Float32Array(nv * 3), B0 = new Float32Array(nv * 3), pitch = (q.pitch || 1.3) * r0;
      for (let i = 0; i <= n; i++) s[i] = i < cap ? r0 * (1 - cos(PI / 2 * i / cap)) : i > n - cap ? len - r0 * (1 - cos(PI / 2 * (n - i) / cap)) : mix(r0, len - r0, (i - cap) / (n - 2 * cap));
      const rad = (t, a) => {
        const x = t - q.a, d = min(t, len - t), e = d < r0 ? sqrt(max(0, 1 - pow(1 - d / r0, 2))) : 1, w = 1 - 0.46 * exp(-pow(x / (0.95 * r0), 2));
        const ph = a - 2 * PI * t / pitch + 1.3 * sin(t * 11 + sd) + 0.8 * sin(t * 27 + sd * 2) + 0.7 * sin(a * 2 + t * 17 + sd), am = 0.6 + 0.4 * sin(t * 19 + a + sd * 4), h = mix(0.72, pow(0.5 + 0.5 * cos(ph), 0.7), am), nz = sin(a * 2 + t * 31 + sd * 3) * sin(t * 23 - a + sd) * 0.07 + sin(a * 3 - t * 41 + sd) * 0.035;
        return [r0 * e * w * (0.83 + 0.25 * h + nz), h + nz * 4];
      };
      const c0 = duo(q.c[0][0], q.c[0][1], 1.1), cx = q.c[1] || q.c[0], c1 = duo(cx[0], cx[1], 1.1), C = new THREE.Color(), band = q.bands || [], bandX = q.bandsX || band;
      for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
        const v = i * (m + 1) + j, a = j / m * 2 * PI, q0 = rad(s[i], a), e = 0.004, d1 = (rad(min(len, s[i] + e), a)[0] - rad(max(0, s[i] - e), a)[0]) / (min(len, s[i] + e) - max(0, s[i] - e)), d2 = (rad(s[i], a + 0.05)[0] - rad(s[i], a - 0.05)[0]) / 0.1;
        R[v] = q0[0]; NT[v] = cl(-d1, -9, 9); NC[v] = -d2 / max(q0[0], r0 * 0.12); if (i === 0) NT[v] = -30; if (i === n) NT[v] = 30;
        const sh = 0.16 + 0.8 * cl(q0[1], 0, 1), x = s[i] - q.a;
        const paintC = (f, arr, bs) => { let t = null; bs.forEach(b => { if (abs(x - b.at) < (b.w || 0.05)) t = b.c; }); if (t) duo(t[0], t[1], 1.1)(C, 0.45 + 0.55 * sh); else f(C, sh); C.toArray(arr, v * 3); };
        paintC(q.tone ? (C2, h2) => q.tone(C2, h2, x) : c0, A, band); paintC(q.ux !== undefined && (q.up ? x > q.ux : x < q.ux) ? c1 : c0, B0, bandX);
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const v = k * nv + i * (m + 1) + j, w = v + m + 1; I.push(v, v + 1, w, w, v + 1, w + 1); }
      return { q, s, R, NT, NC, A, B: B0, len, mixC: -1, P: new Float32Array(nr * 3) };
    });
    const g = geom(pos, nor, col, I); g.attributes.position.usage = g.attributes.normal.usage = THREE.DynamicDrawUsage;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), o.reach || 1.8); const bx = o.box || [1, 1, 0.3]; g.boundingBox = new THREE.Box3(new THREE.Vector3(-bx[0], -bx[1], -bx[2]), new THREE.Vector3(bx[0], bx[1], bx[2]));
    return {
      geo: g, S,
      /* at(x, out): موضع المحور عند البعد x عن السنترومير؛ rk(x): مضاعف نصف القطر؛ kc: 0 قبل التبادل و1 بعده */
      set(k, at, rk, kc) {
        const s = S[k], P = s.P, o0 = k * nv, out = [0, 0, 0]; let ax = 0, ay = 0, az = 1, first = true;
        for (let i = 0; i <= n; i++) { at(s.s[i] - s.q.a, out); P[i * 3] = out[0]; P[i * 3 + 1] = out[1]; P[i * 3 + 2] = out[2]; }
        for (let i = 0; i <= n; i++) {
          const a = max(0, i - 1) * 3, b = min(n, i + 1) * 3; let tx = P[b] - P[a], ty = P[b + 1] - P[a + 1], tz = P[b + 2] - P[a + 2]; const l = hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
          if (first && abs(tz) > 0.92) { ax = 1; az = 0; } first = false;
          let d = ax * tx + ay * ty + az * tz; ax -= tx * d; ay -= ty * d; az -= tz * d; d = hypot(ax, ay, az) || 1; ax /= d; ay /= d; az /= d;
          const bx2 = ty * az - tz * ay, by = tz * ax - tx * az, bz = tx * ay - ty * ax, f = rk(s.s[i] - s.q.a), px = P[i * 3], py = P[i * 3 + 1], pz = P[i * 3 + 2];
          for (let j = 0; j <= m; j++) {
            const v = i * (m + 1) + j, w = (o0 + v) * 3, c = cs[j], e = sn[j], r = s.R[v] * f, rx = ax * c + bx2 * e, ry = ay * c + by * e, rz = az * c + bz * e, nt = s.NT[v], nc = s.NC[v];
            pos[w] = px + rx * r; pos[w + 1] = py + ry * r; pos[w + 2] = pz + rz * r;
            const qx = rx + tx * nt + (bx2 * c - ax * e) * nc, qy = ry + ty * nt + (by * c - ay * e) * nc, qz = rz + tz * nt + (bz * c - az * e) * nc, h = hypot(qx, qy, qz) || 1; nor[w] = qx / h; nor[w + 1] = qy / h; nor[w + 2] = qz / h;
          }
        }
        kc = kc || 0; if (kc !== s.mixC) { s.mixC = kc; for (let v = 0; v < nv * 3; v++) col[o0 * 3 + v] = s.A[v] + (s.B[v] - s.A[v]) * kc; g.attributes.color.needsUpdate = true; }
      },
      done() { g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; }
    };
  }
  /* كروموسوم ثابت الهيئة: كروماتيدان شقيقان يتلامسان عند السنترومير وتتباعد أذرعهما قليلا (one: كروماتيد واحد) */
  function chromo(o) {
    const L = (o.one ? [0] : [-1, 1]).map((s, i) => ({ a: o.a, b: o.b, r: o.r, c: [o.c, o.x && o.x[i] !== undefined ? o.x[i].c : undefined], ux: o.x && o.x[i] ? o.x[i].ux : undefined, up: o.x && o.x[i] ? o.x[i].up : false, bands: o.bands ? (o.bands[i] && Array.isArray(o.bands[i]) ? o.bands[i] : o.bands) : null, seed: (o.seed || 1) + i * 2.3 }));
    L.forEach(q => { q.pitch = o.pitch; q.tone = o.tone; }); const st = strands(L, { n: o.n, m: o.m, reach: o.a + o.b }), w = o.w === undefined ? 0.16 : o.w, bend = o.bend || 0;
    L.forEach((q, i) => { const s = o.one ? 0 : i ? 1 : -1; st.set(i, (x, p) => { const y = x / (x < 0 ? o.a : o.b); p[0] = s * (o.r * 0.86 + w * pow(abs(y), 1.5) * (o.fan || o.b)) + bend * y * y + 0.05 * sin(x * 5 + (o.seed || 1)) * abs(y); p[1] = x; p[2] = s * 0.12 * o.r * sin(x * 7 + i); }, () => 1, o.x ? 1 : 0); });
    const g = st.geo; g.boundingBox = null; g.boundingSphere = null; return g;
  }

  /* ---- تسميات تتبع موضعها: مرساة في الجزء تنقل كل إطار، وتسكت وحدها ---- */
  function labels(K, B) {
    const L = [];
    return {
      add(part, text, on) {
        const g = new THREE.Group(), c = new THREE.Group(), q = new THREE.OctahedronGeometry(0.004, 0); part.add(g); g.add(c);
        let src = null; part.traverse(o => { if (!src && o.isMesh && !o.userData.calloutLine) src = o; });
        const d = new THREE.Mesh(q, src.material); d.visible = false; d.userData.pin = true; c.add(d); K.lab(c, text, [0, 0, 0], [0.001, 0, 0.6]);
        c.userData.key = part.userData.key; c.userData.mats = []; const e = { g, c, on, at(x, y, z) { g.position.set(x, y, (z || 0) + 0.1); return e; } }; L.push(e); return e;
      },
      tick() { L.forEach(e => { e.c.userData.labelOff = !!(e.on && !e.on()); }); }
    };
  }
  /* مشاهد تتبادل الموضع نفسه، وهندسة المشهد المؤجلة تبنى عند أول ظهور له */
  function scenes(B) {
    const list = []; let now = '';
    return {
      add(p, s) { const g = new THREE.Group(); p.add(g); list.push({ g, s }); return g; },
      /* build(name): ينشئ محتوى المشهد مرة واحدة */
      set(name) {
        if (name === now) return; now = name;
        list.forEach(q => { const on = q.s.indexOf(name) >= 0; q.g.scale.setScalar(on ? 1 : 1e-3); q.g.traverse(o => { if (o.isMesh && !o.userData.calloutLine && !o.userData.pin) { o.visible = on; if (on && o.geometry.userData.mk) { const p = o.geometry; o.geometry = p.userData.mk(); p.dispose(); } } }); });
        B.root.updateMatrixWorld(true);
      },
      get now() { return now; }, of: key => { const q = list.find(r => { let p = r.g.parent; while (p && !p.userData.n) p = p.parent; return p && p.userData.key === key; }); return q ? q.s[0] : ''; }
    };
  }
  function defer(f) { const g = new THREE.BufferGeometry(); let r = null; ['position', 'normal', 'color'].forEach(n => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(9), 3))); g.userData.mk = () => r || (r = f()); return g; }
  /* اختيار جزء من القائمة يظهر المشهد الذي فيه (مستمع واحد للملف كله) */
  if (window.BioKSA && window.BioKSA.on) window.BioKSA.on('model:state', s => { const m = S3.state && S3.state.model, f = m && m.root.userData.onActive9; if (f) f(s.activePart || 'all'); });

  /* غشاء زجاجي: تظهر حوافه ويشف وسطه. uD: تحلل الغلاف النووي (0 سليم، 1 اختفى) */
  function glass(K, c, o) {
    const m = U.MM(K, c, Object.assign({ flatBump: true, op: 0.6, r: 0.3, ei: 0.06 }, o || {})), u = { value: 0 }; m.depthWrite = false; m.userData.uD = u; const k = (o && o.k) || [0.1, 1.5];
    m.onBeforeCompile = s => { s.uniforms.uD = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOb = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb; uniform float uD;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float fz = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))); diffuseColor.a *= ' + k[0].toFixed(3) + ' + ' + k[1].toFixed(3) + ' * fz * fz; if (uD > 0.001) { float dn = 0.5 + 0.25 * (sin(vOb.x * 9.0 + 2.0 * sin(vOb.y * 7.0)) * sin(vOb.y * 8.0 + 1.7 * sin(vOb.z * 6.0)) + sin(vOb.z * 10.0 + 2.0 * sin(vOb.x * 5.0))); if (dn < uD * 1.12 - 0.04) discard; }'); };
    m.customProgramCacheKey = () => 'ch9glass' + k.join(); return m;
  }
  const imesh = (K, g, geo, m, n) => { const im = K.inst(g, geo, m, Array.from({ length: n }, () => ({ p: [0, 0, 0], s: 0.6 }))); im.frustumCulled = false; for (let i = 0; i < n; i++) U.setInst(im, i, [0, 0, 0], null, 1e-4); return im; };
  /* عدد النسخ المرسومة فعلا (بلا المتلاشية) */
  const trim = im => { const a = im.instanceMatrix.array; let n = 0; for (let i = 0; i < im.instanceMatrix.count; i++) if (hypot(a[i * 16], a[i * 16 + 1], a[i * 16 + 2]) > 2e-3) n = i + 1; im.count = max(1, n); im.visible = n > 0; };
  /* كرة خلية: قاع داكن من الداخل يرى من الأمام فقط، وغشاء زجاجي */
  function ball() { const a = lin(0x3d7098), b = lin(0x0c2036); return tint(nouv(new THREE.SphereGeometry(1, LOW ? 24 : 44, LOW ? 16 : 30)), (C, ao, x, y, z) => C.copy(b).lerp(a, 0.35 + 0.5 * (0.5 + 0.5 * noise(x * 1.7, y * 1.7, z * 1.7)))); }
  const cellPair = (K, g, n) => { const m = vcm(K, 0x1c3248, { r: 0.62 }); m.side = THREE.BackSide; const a = imesh(K, g, ball(), m, n), b = imesh(K, g, nouv(new THREE.SphereGeometry(1, LOW ? 24 : 44, LOW ? 16 : 30)), glass(K, 0x8fcdf5, { k: [0, 1.15], ei: 0.02 }), n); b.renderOrder = 6; b.userData.noOcclude = true; return { set(i, p, s) { U.setInst(a, i, p, null, s); U.setInst(b, i, p, null, s); }, trim() { trim(a); trim(b); } }; };
  /* حلقة الجين: حزام مدور ملتصق بالكروموسوم */
  const band = (K, r, h, c) => { const P = []; for (let i = 0; i <= 10; i++) { const t = i / 10 * PI; P.push(new THREE.Vector2(r * (0.8 + 0.4 * pow(sin(t), 0.45)), -cos(t) * h)); } const g = new THREE.LatheGeometry(P, LOW ? 14 : 24); g.computeVertexNormals(); return tint(nouv(g), duo(c[0], c[1]), (x, y) => 0.62 + 0.38 * (1 - pow(abs(y / h), 3))); };
  /* حروف وأرقام من خطوط أنبوبية: L يعني خطا مستقيم الأجزاء، وغيره منحنى ناعم. الارتفاع من 0 إلى 1 */
  const oval = (cx, cy, rx, ry) => Array.from({ length: 9 }, (_, i) => [cx + rx * sin(i / 8 * 2 * PI), cy + ry * cos(i / 8 * 2 * PI)]);
  const GLY = {
    0: [oval(0, 0.5, 0.3, 0.5)], 1: [['L', [-0.18, 0.78], [0.06, 1], [0.06, 0]]], 2: [[[-0.28, 0.74], [0, 1], [0.28, 0.72], [0, 0.34], [-0.3, 0]], ['L', [-0.3, 0], [0.32, 0]]], 3: [[[-0.27, 0.88], [0.04, 1], [0.26, 0.77], [-0.02, 0.55]], [[-0.02, 0.55], [0.3, 0.28], [0.02, 0], [-0.3, 0.13]]],
    4: [['L', [0.12, 0], [0.12, 1], [-0.32, 0.3], [0.32, 0.3]]], 5: [['L', [0.26, 1], [-0.2, 1], [-0.24, 0.54]], [[-0.24, 0.54], [0.06, 0.63], [0.3, 0.32], [0.03, 0], [-0.28, 0.11]]], 6: [[[0.2, 0.98], [-0.18, 0.68], [-0.28, 0.28], [0, 0], [0.28, 0.28], [0.02, 0.55], [-0.26, 0.34]]], 7: [['L', [-0.3, 1], [0.3, 1], [-0.08, 0]]],
    8: [oval(0, 0.77, 0.22, 0.23), oval(0, 0.27, 0.29, 0.27)], 9: [[[-0.2, 0.02], [0.18, 0.32], [0.28, 0.72], [0, 1], [-0.28, 0.72], [-0.02, 0.45], [0.26, 0.66]]],
    I: [['L', [0, 0], [0, 1]]], V: [['L', [-0.33, 1], [0, 0], [0.33, 1]]], X: [['L', [-0.32, 1], [0.32, 0]], ['L', [0.32, 1], [-0.32, 0]]], Y: [['L', [-0.33, 1], [0, 0.48], [0.33, 1]], ['L', [0, 0.48], [0, 0]]], O: [oval(0, 0.5, 0.38, 0.5)],
    A: [['L', [-0.36, 0], [0, 1], [0.36, 0]], ['L', [-0.22, 0.36], [0.22, 0.36]]], a: [['L', [0.26, 0.6], [0.26, 0]], [[0.26, 0.45], [0, 0.61], [-0.28, 0.3], [0, 0], [0.26, 0.16]]],
    B: [['L', [-0.28, 0], [-0.28, 1]], [[-0.28, 1], [0.16, 0.95], [0.18, 0.6], [-0.28, 0.54]], [[-0.28, 0.54], [0.28, 0.47], [0.27, 0.05], [-0.28, 0]]], b: [['L', [-0.26, 1], [-0.26, 0]], [[-0.26, 0.45], [0.02, 0.61], [0.28, 0.3], [0.02, 0], [-0.26, 0.14]]],
    n: [['L', [-0.24, 0.6], [-0.24, 0]], [[-0.24, 0.4], [0.02, 0.61], [0.24, 0.4], [0.25, 0]]], '+': [['L', [-0.26, 0.45], [0.26, 0.45]], ['L', [0, 0.19], [0, 0.71]]], '-': [['L', [-0.24, 0.45], [0.24, 0.45]]]
  }, ADV = { 1: 0.62, I: 0.42, n: 0.78, '+': 0.84, '-': 0.78 };
  function text(str, h, r, at) {
    const G = [], rs = LOW ? 5 : 8, cs = [...String(str)], W = cs.map(c => ADV[c] || 0.92), tot = W.reduce((a, b) => a + b, 0); let x = -tot / 2;
    cs.forEach((c, k) => {
      const X = x + W[k] / 2; x += W[k];
      GLY[c].forEach(l => {
        const sharp = l[0] === 'L', p = (sharp ? l.slice(1) : l).map(q => [(q[0] + X) * h, q[1] * h, 0]);
        if (sharp) { for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], L = hypot(b[0] - a[0], b[1] - a[1]); G.push(nouv(U.moved(new THREE.CylinderGeometry(r, r, L, rs, 1, true), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0]) - PI / 2]))); } p.forEach(q => G.push(nouv(U.moved(new THREE.SphereGeometry(r, rs, LOW ? 4 : 6), q)))); }
        else { G.push(nouv(new THREE.TubeGeometry(curve(p), (LOW ? 2 : 4) * p.length, r, rs))); [p[0], p[p.length - 1]].forEach(q => G.push(nouv(U.moved(new THREE.SphereGeometry(r, rs, LOW ? 4 : 6), q)))); }
      });
    });
    const g = U.merge(G); return at ? U.moved(g, at) : g;
  }
  const GOLD = 0xffd05a, inked = (g, c) => { const k = lin(c); return tint(g, C => C.copy(k)); };
  /* توحيد عموديات الرؤوس المتطابقة الموضع (حواف الخياطة) */
  function weld(g) {
    const p = g.attributes.position.array, n = g.attributes.normal.array, M = {}; for (let i = 0; i < p.length; i += 3) { const k = [0, 1, 2].map(j => Math.round(p[i + j] * 2e3)).join(); (M[k] = M[k] || []).push(i); }
    Object.keys(M).forEach(k => { const L = M[k]; if (L.length < 2) return; let x = 0, y = 0, z = 0; L.forEach(i => { x += n[i]; y += n[i + 1]; z += n[i + 2]; }); const l = hypot(x, y, z) || 1; L.forEach(i => { n[i] = x / l; n[i + 1] = y / l; n[i + 2] = z / l; }); }); return g;
  }
  /* ---- رمز السلالة: لوح مصقول بإطار معدني ووجه من المينا؛ مربع مدور الزوايا أو دائرة.
   * left/right: لونا نصفي الوجه [فاتح، داكن]؛ dish: وجه مقعر يحمل كروموسومات ---- */
  const PEARL = [0x8fb4c6, 0x1f4a60], RUBY = [0x8f0d34, 0x28030f], RIM = [0xc98b2c, 0x3a1f04], NAVY = [0x1f5d74, 0x0a2230], WINE = [0x9c1638, 0x32050f];
  function tile(o) {
    const nT = LOW ? 32 : 64, R = a => { if (!o.sq) return 1; const c = abs(cos(a)), s = abs(sin(a)); return 0.93 / pow(pow(c, 7) + pow(s, 7), 1 / 7); };
    const D0 = o.dish ? -0.13 : 0.07, PF = [], nF = LOW ? 4 : 7; for (let i = 0; i <= nF; i++) { const s = 0.83 * i / nF; PF.push([s, (o.dish ? 0 : 0.1) + D0 * (1 - pow(s / 0.83, o.dish ? 6 : 2.6)), 0, o.dish ? 0.55 + 0.3 * (1 - s) : 0.98 - 0.62 * pow(s / 0.83, 3)]); }
    /* حز ذهبي رفيع مطعم في الوجه */
    if (!o.dish) { const z = s => 0.1 + D0 * (1 - pow(s / 0.83, 2.6)); PF.splice(nF - (LOW ? 1 : 2), LOW ? 1 : 2, ...[[0.655, 0, 0, 0.72], [0.66, -0.006, 1, 0.5], [0.672, 0.01, 1, 1], [0.688, 0.01, 1, 0.9], [0.7, -0.006, 1, 0.45], [0.705, 0, 0, 0.62]].map(q => [q[0], z(q[0]) + q[1], q[2], q[3]])); }
    [[0.835, 0.07, 0.35], [0.848, 0.1, 0.6], [0.868, 0.155, 0.9], [0.9, 0.185, 1], [0.94, 0.175, 0.95], [0.975, 0.13, 0.8], [0.998, 0.06, 0.65], [1, -0.02, 0.5], [0.985, -0.09, 0.35], [0.93, -0.125, 0.25], [0.7, -0.13, 0.2], [0.001, -0.13, 0.2]].forEach(q => PF.push([q[0], q[1], 1, q[2]]));
    const P = [], CC = [], I = [], C = new THREE.Color(), rim = duo(RIM[0], RIM[1], 1.1), F = [duo(o.right[0], o.right[1], 1), duo(o.left[0], o.left[1], 1)], split = o.left !== o.right, A = [];
    for (let j = 0; j <= nT; j++) { const a = -PI / 2 + j / nT * 2 * PI; A.push([a, j < nT / 2 || (j === nT / 2) ? 0 : 1]); if (j === nT / 2 && split) A.push([a, 1]); }
    const m = A.length;
    PF.forEach(q => A.forEach(a => { const r = R(a[0]) * q[0]; P.push(cos(a[0]) * r, sin(a[0]) * r, q[1]); if (q[2]) rim(C, q[3] * (0.86 + 0.14 * sin(a[0] + 0.6))); else F[a[1]](C, q[3] * (0.9 + 0.1 * sin(a[0]))); CC.push(C.r, C.g, C.b); }));
    for (let i = 0; i + 1 < PF.length; i++) for (let j = 0; j + 1 < m; j++) { const v = i * m + j, w = v + m; I.push(v, w, v + 1, v + 1, w, w + 1); }
    let g = weld(geom(P, null, CC, I));
    if (split) { const pts = []; for (let i = 0; i <= 8; i++) { const y = -0.83 + 1.66 * i / 8; pts.push([0, y * R(PI / 2), (o.dish ? 0 : 0.1) + D0 * (1 - pow(abs(y) / 0.83, o.dish ? 6 : 2.6)) + 0.006]); } g = U.merge([g, tint(nouv(U.tubeGeo(K0, pts, 0.026, null, 16, 8)), duo(RIM[0], RIM[1], 1.1), () => 0.85)]); }
    return g;
  }
  const K0 = window.BioModels21.api;
  /* مسار مستقيم الأضلاع مدور الزوايا */
  const bent = (p, r) => { const o = [p[0]]; for (let i = 1; i + 1 < p.length; i++) { const a = p[i - 1], b = p[i], c = p[i + 1], u = (q) => { const l = hypot(q[0] - b[0], q[1] - b[1]) || 1, k = min(r, l * 0.45) / l; return [mix(b[0], q[0], k), mix(b[1], q[1], k), 0]; }; const s = u(a), e = u(c); o.push(s, [(s[0] + e[0]) / 4 + b[0] / 2, (s[1] + e[1]) / 4 + b[1] / 2, 0], e); } o.push(p[p.length - 1]); return o; };
  const bbox = (im, x, y, z) => { im.geometry.boundingBox = new THREE.Box3(new THREE.Vector3(-x, -y, -z), new THREE.Vector3(x, y, z)); im.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), hypot(x, y, z)); return im; };

  /* =================================================================
   * 9-1 مخطط السلالة (ص 232–238)
   * ================================================================= */
  const EX1 = { order: [], axis: [0, 1, 0], gap: 0.02, fixed: ['male', 'female', 'amale', 'afemale', 'cmale', 'cfemale', 'gene', 'geno', 'num', 'couple'], out: { gen: [1, 0, 0], sibs: [0, -1, 0] } };
  D('b22_9_1', {
    name: 'مخطط السلالة لثلاثة أجيال', chapter: 9, lesson: '9-1', sourcePage: 236, explode: EX1,
    alt: 'مخطط سلالة ثلاثي الأبعاد لثلاثة أجيال: المربعات ذكور والدوائر إناث، والرمز الغامق فرد تظهر لديه الصفة، ونصف المظلل حامل للصفة. تربط خطوط بين الآباء والأبناء، وتتبع الخطوات جينا متنحيا في مرض تاي - ساكس، ثم جينا سائدا في تعدد الأصابع، وتستنتج الطرز الجينية.'
  }, (K, B) => {
    const sc = scenes(B), ALL = ['dom', 'rec', 'key'];
    const pM = K.part(B, 'male', 'ذكر طبيعي', 235, 'يمثل الذكور بالمربعات، ومن لا تظهر لديه الصفة يمثل برمز غير مظلل باللون الغامق.', [-1, 0, 0], 0.4), pF = K.part(B, 'female', 'أنثى طبيعية', 235, 'تمثل الإناث بالدوائر، ومن لا تظهر لديها الصفة تمثل برمز غير مظلل باللون الغامق.', [1, 0, 0], 0.4);
    const aM = K.part(B, 'amale', 'ذكر يظهر الصفة', 235, 'مربع مظلل باللون الغامق.', [-1, 0, 0], 0.4), aF = K.part(B, 'afemale', 'أنثى تظهر الصفة', 235, 'دائرة مظللة باللون الغامق.', [1, 0, 0], 0.4);
    const cM = K.part(B, 'cmale', 'ذكر حامل لصفة معينة', 235, 'مربع نصفه مظلل. وحامل الصفة فرد غير متماثل الجينات لاختلال وراثي متنح.', [-1, 0, 0], 0.4), cF = K.part(B, 'cfemale', 'أنثى حاملة لصفة معينة', 235, 'دائرة نصفها مظلل: تحمل الصفة ولا تظهر لديها.', [1, 0, 0], 0.4);
    const co = K.part(B, 'couple', 'آباء', 235, 'يشير الخط الأفقي بين رمزين إلى أنهما أبوان للأبناء الذين أسفلهما.', [0, 1, 0], 0.4), si = K.part(B, 'sibs', 'أبناء', 235, 'يرتبط الأبناء بعضهم مع بعض ومع آبائهم، ويترتبون بحسب ترتيب الولادة من اليمين إلى اليسار.', [0, -1, 0], 0.4);
    const ge = K.part(B, 'gen', 'أجيال (أرقام رومانية)', 236, 'تمثل الأرقام الرومانية I وII وIII الأجيال.', [1, 0, 0], 0.4), nu = K.part(B, 'num', 'أفراد في جيل معين', 236, 'ترقم الأفراد في كل جيل بحسب الولادة، فالفرد II1 هو المولود الأول للجيل II.', [0, -1, 0], 0.4);
    const gn = K.part(B, 'gene', 'الجين المتتبع', 236, 'جين الصفة المنتقل من الآباء إلى الأبناء: متنح في تاي - ساكس، وسائد في تعدد الأصابع.', [0, 0, 1], 0.4), gt = K.part(B, 'geno', 'الطرز الجينية', 237, 'تستنتج بملاحظة الطرز الشكلية لأفراد العائلة. الحرف A هنا للجين السائد وa للمتنحي.', [0, 0, 1], 0.4);

    /* ---- العائلات: الموضع والرمز (0 ذكر، 1 أنثى، 2 ذكر مصاب، 3 أنثى مصابة، 4 ذكر حامل، 5 أنثى حاملة). ترتيب الولادة من اليمين إلى اليسار ---- */
    const X = i => (4 - i) * 0.725, FAM = {
      dom: { r: 0.29, y: [1.32, 0, -1.2], P: [[X(3.4) + 0.05, 0, 0], [X(4.6) - 0.05, 0, 3], [X(1), 1, 0], [X(2), 1, 3], [X(3), 1, 0], [X(4), 1, 1], [X(5), 1, 2], [X(6), 1, 1], [X(7), 1, 0], [X(1.5), 2, 0], [X(6.5), 2, 1]], N: [1, 2, 1, 2, 3, 4, 5, 6, 7, 1, 2], couples: [[0, 1, [3, 4, 5, 6, 7]], [2, 3, [9]], [7, 8, [10]]], gx: X(0.38) },
      rec: { r: 0.52, y: [1.05, -0.9], P: [[0.95, 0, 4], [-0.95, 0, 5], [1.92, 1, 1], [0.64, 1, 0], [-0.64, 1, 3], [-1.92, 1, 0]], N: [1, 2, 1, 2, 3, 4], couples: [[0, 1, [2, 3, 4, 5]]], gx: 2.72 },
      key: { r: 0.7, y: [0.92, -0.92], P: [[1.78, 0, 0], [0, 0, 2], [-1.78, 0, 4], [1.78, 1, 1], [0, 1, 3], [-1.78, 1, 5]], N: [], couples: [], gx: 0 }
    };
    const LOOK = [[pM, true, PEARL, PEARL], [pF, false, PEARL, PEARL], [aM, true, RUBY, RUBY], [aF, false, RUBY, RUBY], [cM, true, RUBY, PEARL], [cF, false, RUBY, PEARL]];
    const iT = LOOK.map((q, i) => { const im = imesh(K, q[0], tile({ sq: q[1], left: q[2], right: q[3] }), vcm(K, i < 2 ? 0x1a3a48 : 0x4a1020, { r: 0.22 }), 6); return bbox(im, i ? 0.1 : 3.0, i ? 0.1 : 1.65, 0.2); });

    /* ---- الخطوط: لكل زوجين خط أفقي، ثم خط نازل وأفقي يتفرع إلى الأبناء ---- */
    const RL = 0.032, tubeL = (p, rr) => nouv(new THREE.TubeGeometry(curve(bent(p, 0.1).map(q => [q[0], q[1], -0.05])), (LOW ? 4 : 8) * p.length, rr || RL, LOW ? 6 : 10)), brass = g => tint(g, duo(0xc98b2c, 0x3f2205, 1), (x, y, z) => 0.62 + 0.38 * sst(-0.03, 0.03, z + 0.05));
    const pos = (f, i) => { const q = f.P[i]; return [q[0], f.y[q[1]]]; }, barY = (f, c) => f.y[f.P[c[0]][1] + 1] + f.r + (f === FAM.rec ? 0.27 : 0.2);
    const downX = (f, c) => (f.P[c[0]][0] + f.P[c[1]][0]) / 2;
    ['dom', 'rec'].forEach(s => {
      const f = FAM[s];
      K.add(sc.add(co, [s]), defer(() => brass(U.merge(f.couples.map(c => { const a = pos(f, c[0]), b = pos(f, c[1]); return tubeL([[a[0], a[1], 0], [(a[0] + b[0]) / 2, a[1], 0], [b[0], b[1], 0]]); })))), vcm(K, 0x4a2c08, { r: 0.28 }));
      K.add(sc.add(si, [s]), defer(() => brass(U.merge([].concat(...f.couples.map(c => { const x = downX(f, c), y = pos(f, c[0])[1], h = barY(f, c); return c[2].map(k => { const e = pos(f, k); return abs(e[0] - x) < 0.02 ? tubeL([[x, y, 0], [x, (y + e[1]) / 2, 0], [x, e[1], 0]]) : tubeL([[x, y, 0], [x, h, 0], [e[0], h, 0], [e[0], e[1], 0]]); }); }))))), vcm(K, 0x4a2c08, { r: 0.28 }));
      K.add(sc.add(ge, [s]), defer(() => inked(U.merge(f.y.map((y, i) => text(['I', 'II', 'III'][i], s === 'dom' ? 0.36 : 0.5, s === 'dom' ? 0.036 : 0.046, [f.gx, y - (s === 'dom' ? 0.18 : 0.25), 0]))), 0xd9982e)), vcm(K, 0x6a4410, { r: 0.3 }));
      K.add(sc.add(nu, [s]), defer(() => inked(U.merge(f.P.map((q, i) => text(f.N[i], s === 'dom' ? 0.2 : 0.3, s === 'dom' ? 0.022 : 0.03, [q[0], f.y[q[1]] - f.r - (s === 'dom' ? 0.27 : 0.4), 0]))), 0x2397b8)), vcm(K, 0x145468, { r: 0.35 }));
    });
    /* مسار الجين من فرد إلى ابنه على الخطوط */
    const route = (f, p, k) => { const c = f.couples.find(q => q[2].indexOf(k) >= 0), a = pos(f, p), e = pos(f, k), x = downX(f, c), h = barY(f, c), z = f.r * 0.1 + 0.03; return curve([...bent(abs(e[0] - x) < 0.02 ? [[a[0], a[1]], [x, a[1]], [x, e[1]]] : [[a[0], a[1]], [x, a[1]], [x, h], [e[0], h], [e[0], e[1]]], 0.12)].map(q => [q[0], q[1], z])); };
    const drop = tint(nouv(new THREE.SphereGeometry(1, LOW ? 14 : 24, LOW ? 10 : 18)), (C, ao, x, y, z) => C.setScalar(0.62 + 0.38 * z)), bR = imesh(K, gn, tint(drop.clone(), duo(0xff5a4c, 0x8a0f1c), (x, y, z) => 0.6 + 0.4 * z), vcm(K, 0xd02a2a, { r: 0.2 }), 10), bP = imesh(K, gn, tint(drop, duo(0x8fe6ff, 0x1c6a8c), (x, y, z) => 0.6 + 0.4 * z), vcm(K, 0x2a90b0, { r: 0.2 }), 6); bR.userData.noOcclude = bP.userData.noOcclude = true;
    const FL = { dom: [[1, 3], [1, 6]], rec: [[0, 4], [1, 4]], none: [[7, 10], [8, 10]] }, RT = { dom: FL.dom.map(q => route(FAM.dom, q[0], q[1])), rec: FL.rec.map(q => route(FAM.rec, q[0], q[1])), none: FL.none.map(q => route(FAM.dom, q[0], q[1])) };
    /* حروف الطرز الجينية على الوجوه: داكنة فوق اللؤلؤي، فاتحة فوق الغامق */
    const DK = 0x0d3344, LT = 0xffe3c0, letters = (f, list, h) => U.merge([].concat(...list.map(q => { const p = pos(f, q[0]), d = f.r * 0.36; return [...q[1]].map((c, i) => inked(text(c, h, h * 0.115, [p[0] + (i ? d : -d), p[1] - h * 0.42, f.r * 0.19]), q[2][i])); })));
    const gD = K.add(sc.add(gt, ['dom']), defer(() => letters(FAM.dom, FAM.dom.P.map((q, i) => q[2] > 1 ? [i, 'Aa', [LT, LT]] : [i, 'aa', [DK, DK]]), 0.2)), vcm(K, 0x3a4448, { r: 0.35 })), gR = K.add(sc.add(gt, ['rec']), defer(() => letters(FAM.rec, [[0, 'aA', [LT, DK]], [1, 'aA', [LT, DK]], [4, 'aa', [LT, LT]]], 0.36)), vcm(K, 0x3a4448, { r: 0.35 }));

    /* ---- الوضعية ---- */
    let step = -1; const pose = (t, e) => {
      const s = sc.now, f = FAM[s], n = [0, 0, 0, 0, 0, 0], grow = step >= 0, sw = step === 2 || step === 3 || step === 6 ? 0 : 1;   /* تسكن الألواح تحت حروف الطرز الجينية */
      f.P.forEach((q, i) => { const k = grow ? seg(e, q[1] * 0.35 + i * 0.05, q[1] * 0.35 + i * 0.05 + 0.6) : 1, ph = q[0] * 0.9 + q[1] * 1.3; U.setInst(iT[q[2]], n[q[2]]++, [q[0], f.y[q[1]], 0.02 * sw * sin(t * 0.7 + ph)], [0.05 * sw * sin(t * 0.6 + ph), 0.13 * sw * sin(t * 0.5 + ph * 0.8), 0], max(1e-4, f.r * k * (s === 'key' ? 1 : 1))); });
      for (let i = 0; i < 6; i++) { for (let j = n[i]; j < 6; j++) U.setInst(iT[i], j, [0, 0, 0], null, 1e-4); trim(iT[i]); }
      /* الجينات المنتقلة: تنطلق من الأب وتستقر عند الابن ثم تتكرر */
      const mode = s === 'rec' ? (step === 3 ? 'rec' : step === 2 ? 'hold' : '') : s === 'dom' ? (step === 5 ? 'none' : step === 6 ? '' : 'dom') : '', C0 = K.V3(0, 0, 0); let a = 0, b = 0; const put = (im, i, p, k) => U.setInst(im, i, p, null, max(1e-4, k));
      if (mode === 'hold') FL.rec.forEach(q => { const p = pos(FAM.rec, q[0]); put(bR, a++, [p[0] - 0.14, p[1], 0.14], 0.0); });
      else if (mode) RT[mode].forEach((c, i) => { const u0 = ((e - 0.9 - (grow ? 0 : i * 1.2)) / (grow ? 4.6 : 6.5)), u = e > 90 ? 0.52 : u0 < 0 ? 0 : u0 % 1, k = seg(u, 0.04, 0.72), z = sst(0, 0.05, u) * sst(1, 0.93, u); for (let j = 0; j < 3; j++) { c.getPointAt(cl(k - j * 0.035 * sin(PI * k), 0, 1), C0); put(mode === 'none' ? bP : bR, mode === 'none' ? b++ : a++, [C0.x, C0.y, C0.z + f.r * 0.12], z * f.r * [0.24, 0.17, 0.11][j]); } });
      for (let i = a; i < 10; i++) put(bR, i, [0, 0, 0], 0); for (let i = b; i < 6; i++) put(bP, i, [0, 0, 0], 0); trim(bR); trim(bP);
      const gs = s === 'dom' ? (step === 6 ? seg(e, 0.8, 1.6) : 0) : step === 2 || step === 3 ? seg(e, 0.8, 1.6) : 0; gD.visible = s === 'dom' && gs > 0; gR.visible = s === 'rec' && gs > 0; gD.position.z = gR.position.z = 0.04 * (gs - 1); L.tick();
    };

    /* ---- التسميات ---- */
    const L = labels(K, B), IN = (...s) => () => s.indexOf(step) >= 0, hd = () => step < 0 && sc.now === 'dom', d = FAM.dom, r = FAM.rec, at = (f, i, dx, dy) => { const p = pos(f, i); return [p[0] + (dx || 0), p[1] + (dy || 0), 0.05]; }, add = (p, tx, on, q) => L.add(p, tx, on).at(q[0], q[1], q[2]);
    add(aF, 'أنثى تظهر الصفة', () => hd() || step === 4, at(d, 1, -0.2, 0.1)); add(pM, 'ذكر طبيعي', hd, at(d, 0, 0.2, 0.1)); add(co, 'آباء', hd, [0, 1.3, 0.03]); add(si, 'أبناء', hd, [X(6) + 0.05, barY(d, d.couples[0]), 0.03]); add(ge, 'الجيل III', hd, [d.gx, -1.3, 0.03]); add(aM, 'ذكر يظهر الصفة', () => hd() || step === 4, at(d, 6, -0.1, -0.2)); add(pF, 'أنثى طبيعية', hd, at(d, 10, -0.2, 0));
    const k = FAM.key; [[pM, 'ذكر طبيعي', 0], [aM, 'ذكر يظهر الصفة', 1], [cM, 'ذكر حامل للصفة', 2], [pF, 'أنثى طبيعية', 3], [aF, 'أنثى تظهر الصفة', 4], [cF, 'أنثى حاملة للصفة', 5]].forEach(q => { const p = pos(k, q[2]); add(q[0], q[1], () => sc.now === 'key', [p[0], p[1] + (q[2] < 3 ? 0.35 : -0.35), 0.08]); });
    add(co, 'خط أفقي بين الأبوين', IN(1), [0, r.y[0], 0.03]); add(si, 'أبناء مرتبون من اليمين إلى اليسار', IN(1), [1.25, barY(r, r.couples[0]), 0.03]); add(ge, 'الجيل II', IN(1), [r.gx, r.y[1], 0.03]); add(nu, 'المولود الأول II1', IN(1), [1.92, r.y[1] - r.r - 0.24, 0.02]);
    add(cM, 'أب حامل للصفة I1', IN(2, 3), at(r, 0, 0.2, 0.2)); add(cF, 'أم حاملة للصفة I2', IN(2, 3), at(r, 1, -0.2, 0.2)); add(aF, 'مصاب بتاي - ساكس II3', IN(3), at(r, 4, 0, -0.25)); add(gn, 'الجين المتنحي', IN(3), [0, barY(r, r.couples[0]) + 0.16, 0.1]);
    add(gn, 'الجين السائد', IN(4), [0, barY(d, d.couples[0]) + 0.2, 0.05]); add(aF, 'II2 مصابة', IN(4), at(d, 3, 0.1, -0.2)); add(pF, 'II6 غير مصابة', IN(5), at(d, 7, 0.05, 0.2)); add(pM, 'II7 غير مصاب', IN(5), at(d, 8, -0.15, 0.15)); add(pF, 'III2 غير مصابة', IN(5), at(d, 10, -0.15, -0.1));
    add(aF, 'I2 غير متماثلة الجينات', IN(6), at(d, 1, -0.15, 0.2)); add(pF, 'II4 متماثلة الجينات المتنحية', IN(6), at(d, 5, 0, -0.2));

    /* ---- الخطوات ---- */
    B.root.rotation.set(0.03, 0.08, 0);
    const fr = framer(B), MAP = ['key', 'rec', 'rec', 'rec', 'dom', 'dom', 'dom']; let last = null, t0 = 0;
    const go = (i, key) => { step = i; t0 = last === null ? 0 : last; let s = MAP[i] || 'dom'; if (i < 0 && (key === 'cmale' || key === 'cfemale')) s = 'key'; sc.set(s); fr.go(s === 'dom' ? [0, 0, 0] : [s === 'rec' ? 0.2 : 0, s === 'rec' ? 0.05 : 0, 0], LOW ? { dom: 2.0, rec: 2.05, key: 2.0 }[s] : { dom: 2.35, rec: 2.4, key: 2.4 }[s]); pose(0, 99); };
    K.idle(B, t => { last = t; pose(t, t - t0); fr.tick(t); });
    B.root.userData.onActive9 = q => { if (step < 0) go(-1, q); };
    const LN = ['couple', 'sibs', 'gen', 'num'], TL = ['male', 'female', 'amale', 'afemale', 'cmale', 'cfemale'];
    K.views(B, {
      steps: [
        { caption: 'مفاتيح الرموز: الذكور مربعات والإناث دوائر. والمظلل باللون الغامق تظهر لديه الصفة، ونصف المظلل حامل لها.', sourcePage: 235, parts: TL },
        { caption: 'يشير الخط الأفقي بين رمزين إلى أنهما أبوان لمن أسفلهما. وتمثل الأرقام الرومانية الأجيال، ويرتب الأبناء بحسب الولادة من اليمين إلى اليسار.', sourcePage: 235, parts: [...TL, ...LN] },
        { caption: 'صفة متنحية (تاي - ساكس): الأبوان I1 وI2 سليمان، لكن لدى كل منهما جينا متنحيا واحدا، فهما حاملان للصفة ونصف رمز كل منهما مظلل.', sourcePage: 236, parts: [...TL, ...LN, 'geno'] },
        { caption: 'ينتقل جين متنح من كل أب، فيولد الطفل II3 متماثل الجينات المتنحية مصابا مع أن أبويه غير مصابين.', sourcePage: 236, parts: [...TL, ...LN, 'gene', 'geno'] },
        { caption: 'صفة سائدة (تعدد الأصابع): يكفي جين سائد واحد لتظهر الصفة. الأنثى I2 مصابة، وقد انتقل الجين منها إلى II2 وII5.', sourcePage: 236, parts: [...TL, ...LN, 'gene'] },
        { caption: 'الأبوان II6 وII7 غير مصابين بتعدد الأصابع، فلا يولد لهما طفل مصاب: III2.', sourcePage: 236, parts: [...TL, ...LN, 'gene'] },
        { caption: 'استنتاج الطرز الجينية: لدى I2 جين سائد وآخر متنح، لأن II3 وII4 لا يظهر لديهما الاختلال.', sourcePage: 237, parts: [...TL, ...LN, 'geno'] }
      ],
      onStep: i => go(i)
    });
    go(-1);
  });

  /* =================================================================
   * 9-2 الكروموسومات الجنسية والصفات المرتبطة مع الجنس (ص 239–248)
   * ================================================================= */
  const ROSE = [0xd63d78, 0x42071f], AZUR = [0x2a86dc, 0x082448];
  /* كروموسوم الطور الاستوائي كما يرى بالمجهر الماسح: كروماتيدان من حلقات كروماتين متراصة */
  function semGeo(o) {
    const lobes = (x, y, z) => { const u = x + 0.05 * sin(y * 13 + z * 9), v = y + 0.05 * sin(x * 12 + z * 11 + 1), w = z + 0.05 * sin(y * 11 + x * 8 + 2), k = o.k || 25; return 0.025 * sin(u * 57 + 3 * v) * sin(v * 61) * sin(w * 53 + 1) + 0.5 + 0.27 * (sin(u * k) * sin(v * k * 0.93 + 1.3) + sin(v * k * 1.04) * sin(w * k + 0.7) + sin(w * k * 0.96 + 2) * sin(u * k * 1.07 + 0.4)); };
    const arm = s => { const P = [], n = 9; for (let i = 0; i <= n; i++) { const y = mix(-o.b, o.a, i / n), t = y / (y < 0 ? o.b : o.a), q = abs(t); P.push([s * (o.r * 0.78 + o.w * pow(q, 1.5)) + (o.bend || 0) * t * q, y, s * 0.03 * sin(y * 5), o.r * (0.7 + 0.32 * sst(0, 0.3, q) - 0.06 * pow(q, 6))]); } return shaftOf(P); };
    const A = arm(-1), B = arm(1), base = (x, y, z) => smin(A(x, y, z), B(x, y, z), 0.035), amp = o.r * 0.36, X = o.r * 2 + o.w + 0.1 + abs(o.bend || 0), Z = o.r + 0.1, c0 = lin(o.c[0]), c1 = lin(o.c[1]), rim = lin(o.c[2] || o.c[0]);
    return net((x, y, z) => { const d = base(x, y, z); return d > amp * 2 ? d : d + amp * (0.62 - lobes(x, y, z)) * 0.8; }, [-X, -o.b - o.r - 0.1, -Z], [X, o.a + o.r + 0.1, Z], o.cell, (C, ao, x, y, z) => { const l = lobes(x, y, z), k = cl(0.03 + 1.0 * pow(ao, 1.6) * (0.1 + 1.15 * l), 0, 1); C.copy(c1).lerp(c0, k).lerp(rim, 0.35 * sst(0.72, 1, l) * ao); if (o.mark) o.mark(C, y, k, x); }, o.r * 0.8, o.low || 1.7);
  }
  const shaftOf = P => U.shaft(P);

  const EX2 = { order: [], axis: [0, 1, 0], gap: 0.03, fixed: ['female', 'male', 'sperm', 'egg', 'genB', 'genb', 'active', 'barr', 'nucleus', 'coat'], out: { chrX: [1, 0, 0], chrY: [-1, 0, 0] } };
  D('b22_9_2', {
    name: 'الكروموسومات الجنسية والصفات المرتبطة مع الجنس', chapter: 9, lesson: '9-2', sourcePage: 243, explode: EX2,
    alt: 'الكروموسومان الجنسيان: X كبير وY أصغر منه بكثير، ثم خطوات انفصالهما إلى الأمشاج واتحادهما بنسبة 1:1 بين الذكور والإناث، وانتقال جين عمى اللونين المتنحي من أم حاملة إلى ابنها، وتوقف أحد كروموسومي X في خلايا الأنثى على هيئة جسم بار، وظهور ذلك في فرو قطة الكاليكو. الأحجام غير متناسبة.'
  }, (K, B) => {
    const sc = scenes(B), HE = ['hero'], FM = ['fam'], BR = ['barr'], CC = ['coat'];
    const cX = K.part(B, 'chrX', 'كروموسوم X', 243, 'أكبر حجما من Y، ويحمل عددا كبيرا من الجينات المختلفة الضرورية لنمو الذكور والإناث.', [1, 0, 0], 0.4), cY = K.part(B, 'chrY', 'كروموسوم Y', 243, 'يحمل جينات مرتبطة بشكل أساسي مع ظهور الصفات الذكرية، ويختلف عن X في الشكل والحجم.', [-1, 0, 0], 0.4);
    const fe = K.part(B, 'female', 'أنثى', 243, 'تحمل خلاياها كروموسومين جنسيين من النوع X، أي XX.', [-1, 0, 0], 0.4), ma = K.part(B, 'male', 'ذكر', 243, 'تحمل خلاياه الكروموسومين X وY، فيتأثر غالبا بالصفات المتنحية المرتبطة مع X أكثر من الأنثى.', [1, 0, 0], 0.4);
    const sp = K.part(B, 'sperm', 'أمشاج مذكرة', 243, 'حيوانات منوية يحمل نصفها X ونصفها الآخر Y، فيتحدد جنس الأبناء باتحادها مع البويضة.', [0, 1, 0], 0.4), eg = K.part(B, 'egg', 'أمشاج مؤنثة', 243, 'بويضات تحمل كل منها كروموسوم X واحدا.', [-1, 0, 0], 0.4);
    const gB = K.part(B, 'genB', 'الجين الطبيعي XB', 245, 'جين سائد محمول على الكروموسوم X، ووجوده على أحد كروموسومي X يمنع ظهور الصفة المتنحية.', [0, 0, 1], 0.4), gb = K.part(B, 'genb', 'جين عمى اللونين Xb', 245, 'جين متنح لعمى اللونين الأحمر والأخضر، محمول على الكروموسوم X.', [0, 0, 1], 0.4);
    const ac = K.part(B, 'active', 'كروموسوم X نشط', 244, 'يبقى كروموسوم X واحد عاملا في كل خلية جسمية أنثوية.', [1, 0, 0], 0.4), ba = K.part(B, 'barr', 'جسم بار', 244, 'كروموسوم X توقف عن العمل، يظهر تركيبا غامق اللون في النواة، ولا يوجد إلا في خلايا الإناث.', [-1, 0, 0], 0.4), nu = K.part(B, 'nucleus', 'النواة', 244, 'توجد فيها أجسام بار عادة. وهي هنا مفتوحة من الأمام.', [0, 0, -1], 0.4);
    const ct = K.part(B, 'coat', 'خلايا فرو قطة الكاليكو', 244, 'يعتمد لون كل بقعة على كروموسوم X النشط، وتوقف أحد الكروموسومين حدث عشوائي تماما.', [0, 0, -1], 0.4);

    /* ---- X وY مضاعفان كما في صورة المجهر الإلكتروني الماسح ---- */
    const hX = K.add(sc.add(cX, HE), semGeo({ a: 0.72, b: 1.02, r: 0.2, w: 0.17, bend: 0.05, c: [...ROSE, 0xf79ab8], cell: 0.027, k: 26, low: 1.75 }), vcm(K, 0x5a1430, { r: 0.42 })), hY = K.add(sc.add(cY, HE), semGeo({ a: 0.24, b: 0.44, r: 0.185, w: 0.13, bend: -0.03, c: [...AZUR, 0x8fd0ff], cell: 0.027, k: 26, low: 1.75 }), vcm(K, 0x103a6a, { r: 0.42 }));
    hX.position.set(0.52, 0.12, 0); hY.position.set(-0.78, -0.46, 0);

    /* ---- مشهد العائلة: أطباق الأفراد، والأمشاج، والكروموسومات المفردة ---- */
    const RX = { a: 0.42, b: 0.6, r: 0.115, bend: 0.05, seed: 2 }, RY = { a: 0.15, b: 0.27, r: 0.115, bend: 0.04, seed: 5 }, axX = y => { const u = y / (y < 0 ? RX.a : RX.b); return RX.bend * u * u + 0.05 * sin(y * 5 + RX.seed) * abs(u); };
    const iX = imesh(K, sc.add(cX, FM), chromo(Object.assign({ one: true, c: ROSE, n: LOW ? 34 : 70, m: LOW ? 8 : 14, pitch: 0.9 }, RX)), vcm(K, 0x5a1430, { r: 0.36 }), 12), iY = imesh(K, sc.add(cY, FM), chromo(Object.assign({ one: true, c: AZUR, n: LOW ? 20 : 40, m: LOW ? 8 : 14, pitch: 0.9 }, RY)), vcm(K, 0x103a6a, { r: 0.36 }), 4);
    const gf = sc.add(fe, FM), gm = sc.add(ma, FM), dm = () => vcm(K, 0x14303c, { r: 0.3 }), dish = (g, sq, l, r, n) => imesh(K, g, tile({ sq, dish: true, left: l, right: r }), dm(), n), dF = dish(gf, false, NAVY, NAVY, 4), dC = dish(gf, false, WINE, NAVY, 3), dM = dish(gm, true, NAVY, NAVY, 3), dA = dish(gm, true, WINE, WINE, 2);
    const nE = cellPair(K, sc.add(eg, FM), 2), nS = cellPair(K, sc.add(sp, FM), 2), tail = tint(nouv(U.tubeGeo(K, [[0, 0.98, 0], [0.04, 1.25, 0.02], [-0.1, 1.6, 0], [0.12, 1.95, 0], [-0.07, 2.3, 0], [0.03, 2.5, 0]], 0.15, t => (1 - 0.82 * t) * (1 + 0.5 * sst(0.12, 0, t)), 40, 9)), duo(0x7cc4ea, 0x1c5a80), (x, y, z) => 0.6 + 0.3 * z / 0.1), iT = imesh(K, sc.add(sp, FM), tail, vcm(K, 0x1c5a80, { r: 0.35 }), 2);
    const YG = 0.34, allele = (g, ch, c, ink) => { const G = [U.moved(band(K, RX.r, 0.075, c), [axX(YG), YG, 0]), inked(text(ch, 0.24, 0.034, [axX(YG) + 0.27, YG - 0.05, 0.09]), ink)]; return imesh(K, g, U.merge(G), vcm(K, 0x5a4a20, { r: 0.3 }), 8); };
    const iB = allele(sc.add(gB, FM), 'B', [0xffc93a, 0x7a4a00], 0xffd257), ib = allele(sc.add(gb, FM), 'b', [0x1c1420, 0x050308], 0xfff0d8);
    const MC = [[-0.02, 1.14], [1.08, 1.14]], ME = [[-1.16, 0.06], [-1.16, -1.06]], KX = [-0.02, 1.08], KY = [0.06, -1.06], l3 = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2] || 0, b[2] || 0, u)];
    let genes = false; const RB = []; let TF = 0, LS = null, LE = null;
    const famPose = (T, t) => {
      TF = T; const a = seg(T, 0, 1), b = seg(T, 1, 1.7), c = seg(T, 1.45, 2), n = { f: 0, c: 0, m: 0, a: 0, x: 0, y: 0, B: 0, b: 0 }, bob = i => 0.012 * sin(t * 0.9 + i * 2.3);
      const put = (im, k, p, r, s) => { U.setInst(im, n[k]++, p, r, max(1e-4, s)); }, rod = (ty, p, s, al) => { const r = [0, 0.12 * sin(t * 0.6 + p[0] * 3), 0]; if (ty) put(iY, 'y', [p[0], p[1], p[2]], r, s); else { put(iX, 'x', p, r, s); if (genes) put(al ? ib : iB, al ? 'b' : 'B', p, r, s); } };
      /* الأبوان: الأم إلى اليسار (حاملة عند تتبع الجين) والأب إلى اليمين */
      const pr = mix(0.9, 0.62, a) * (1 - b), PM = [-0.98, mix(0, 0.72, a), 0], PF = [0.98, mix(0, 0.72, a), 0], sl = (p, r, i) => [p[0] + (genes ? (i ? 0.16 : -0.5) : i ? 0.28 : -0.28) * r, p[1] - 0.08 * r, 0.17 * r + 0.02], RS = 1.16;
      put(genes ? dC : dF, genes ? 'c' : 'f', PM, [0, 0, 0], pr); put(dM, 'm', PF, [0, 0, 0], pr); [0, 1].forEach(i => rod(0, sl(PM, pr, i), pr * RS, genes && i === 0)); rod(0, sl(PF, pr, 0), pr * RS, false); rod(1, sl(PF, pr, 1), pr * RS);
      /* الأمشاج */
      const rg = 0.4, sh = sst(0.1, 0.8, a), one = (p, r) => [p[0] - (genes ? 0.14 : 0) * r, p[1] - 0.1 * r, p[2] + 0.18 * r];
      const E = [0, 1].map(i => { const q = l3(l3(PM, [-1.42 + i * 0.88, -0.72, 0], a), ME[i], b); return [q[0], q[1] + bob(i), q[2]]; }), S = [0, 1].map(i => { const q = l3(l3(PF, [0.54 + i * 0.88, -0.5, 0], a), MC[i], b); return [q[0], q[1] + bob(i + 2), q[2]]; });
      E.forEach((p, i) => { nE.set(i, p, max(1e-4, rg * sh)); rod(0, one(p, rg), max(1e-4, sst(0.02, 0.5, a) * 0.52), genes && i === 1); });
      S.forEach((p, i) => { const r = rg * 0.92 * sh; nS.set(i, p, [max(1e-4, r * 0.84), max(1e-4, r), max(1e-4, r * 0.84)]); U.setInst(iT, i, p, [0, 0, mix(PI, 0, b) + 0.05 * sin(t * 1.7 + i * 2)], [max(1e-4, r), max(1e-4, r * mix(1, 0.86, b)), max(1e-4, r)]); rod(i, one(p, rg), max(1e-4, sst(0.02, 0.5, a) * 0.48), false); });
      if (LS) { LS.at(S[1][0] + 0.16, S[1][1] + 0.14, 0.15); LE.at(E[0][0] - 0.16, E[0][1] + 0.14, 0.15); }
      /* الأبناء الأربعة */
      RB.length = 0; [0, 1].forEach(r => [0, 1].forEach(q => {
        const p = [KX[q], KY[r], 0], k = sst(0.05, 0.6, c), R = 0.52 * k, bad = genes && r === 1; if (q) put(bad ? dA : dM, bad ? 'a' : 'm', p, [0, 0, 0], R); else put(bad ? dC : dF, bad ? 'c' : 'f', p, [0, 0, 0], R);
        const u = sst(0.1, 1, c), vis = c > 0.02 ? 0.52 * RS * sst(0.02, 0.25, c) : 1e-4; rod(0, l3(one(E[r], rg), sl(p, 0.52, 0), u), vis, bad); rod(q, l3(one(S[q], rg), sl(p, 0.52, 1), u), vis, false); RB.push(p);
      }));
      [dF, dC, dM, dA, iX, iY, iB, ib].forEach((im, i) => { const k = ['f', 'c', 'm', 'a', 'x', 'y', 'B', 'b'][i]; for (let j = n[k]; j < im.instanceMatrix.count; j++) U.setInst(im, j, [0, 0, 0], null, 1e-4); trim(im); }); nE.trim(); nS.trim(); trim(iT);
    };

    /* ---- النواة وجسم بار: خيطان من X، يبقى الأول منتشرا نشطا ويتراص الثاني عند الغلاف ---- */
    const DARK = [0x4a1a5c, 0x0b0214], LN = { a: 0.75, b: 0.95, r: 0.12, pitch: 0.9 }, SA = strands([Object.assign({ c: [ROSE], seed: 1.7 }, LN)], { n: LOW ? 150 : 300, m: LOW ? 8 : 12, box: [1.2, 1.2, 0.6] }), SBr = strands([Object.assign({ c: [ROSE, DARK], ux: -9, up: true, seed: 4.2 }, LN)], { n: LOW ? 130 : 260, m: LOW ? 9 : 14, box: [1.2, 1.2, 0.6] });
    K.add(sc.add(ac, BR), SA.geo, vcm(K, 0x5a1430, { r: 0.4 })).frustumCulled = false; K.add(sc.add(ba, BR), SBr.geo, vcm(K, 0x2a0c38, { r: 0.4 })).frustumCulled = false; const nN = cellPair(K, sc.add(nu, BR), 1), BP = [-0.86, -0.42, 0.18];
    const barrPose = (T, t) => {
      const u = seg(T, 0.1, 1); nN.set(0, [0, 0, 0], 1.36);
      SA.set(0, (x, p) => { const v = (x + 0.75) / 1.7 * 17 + 0.4, w = 0.03 * sin(t * 0.7 + v); const q = [0.72 * sin(v * 0.9 + 0.5) * (0.6 + 0.4 * cos(v * 2.1)) + 0.22 + w, 0.78 * cos(v * 1.23) * (0.65 + 0.35 * sin(v * 1.7 + 1)) + 0.1 + w, 0.42 * sin(v * 1.6 + 2)]; p[0] = mix(0.42 + 0.05 * sin(x * 5), q[0], u); p[1] = mix(x, q[1], u); p[2] = mix(0.1, q[2], u); }, () => mix(1, 0.44, u), 0); SA.done();
      SBr.set(0, (x, p) => { const v = (x + 0.75) / 1.7 * 21, r = 0.17 + 0.05 * sin(v * 0.7), h = -1 + 2 * (x + 0.75) / 1.7, e = sqrt(max(0.05, 1 - h * h * 0.8)); p[0] = mix(-0.42 + 0.05 * sin(x * 5 + 1), BP[0] + r * cos(v) * e, u); p[1] = mix(x, BP[1] + h * 0.2 + 0.05 * sin(v * 1.3) + 0.01 * sin(t * 0.8), u); p[2] = mix(0.1, BP[2] + r * sin(v) * e, u); }, () => mix(1, 0.8, u), u > 0.02 ? min(1, u * 1.3) : 0); SBr.done();
    };

    /* ---- فرو الكاليكو: رقعة خلايا، في كل منها X نشط يحدد اللون وجسم بار داكن ---- */
    const coatGeo = (c, nuc) => () => {
      const hex = (x, y) => { let m = 0; for (let i = 0; i < 3; i++) { const a = i / 3 * PI + PI / 6; m += pow(abs(x * cos(a) + y * sin(a)), 9); } return pow(m, 1 / 9); };
      const G = [net((x, y, z) => { const h = hex(x, y), q = 0.34 * pow(max(0, 1 - pow(h / 1.0, 5)), 0.5); return max(h - 0.985, (abs(z) - q - 0.03 * sin(x * 4 + 1) * sin(y * 5)) * 0.72); }, [-1.12, -1.12, -0.45], [1.12, 1.12, 0.45], 0.1, (C, ao, x, y, z) => duo(c[0], c[1])(C, cl((0.25 + 0.75 * ao) * (1 - 0.65 * sst(0.6, 0.98, hex(x, y))) + 0.08 * noise(x, y, z), 0, 1)), 0.3, 1.5)];
      G.push(tint(nouv(U.moved(new THREE.SphereGeometry(1, LOW ? 12 : 22, LOW ? 8 : 14), [0.04, 0.04, 0.27], null, [0.54, 0.5, 0.17])), duo(nuc[0], nuc[1]), (x, y, z) => 0.35 + 0.6 * sst(0.25, 0.44, z)));
      G.push(tint(nouv(U.tubeGeo(K, [[-0.12, 0.28, 0.37], [0.1, 0.2, 0.44], [0.0, 0.05, 0.47], [0.24, 0.0, 0.43], [0.2, -0.18, 0.41], [0.36, -0.2, 0.34]], 0.052, null, 26, 7)), duo(ROSE[0], ROSE[1]), () => 0.9), tint(nouv(K.organic(U.moved(new THREE.SphereGeometry(0.13, LOW ? 8 : 14, LOW ? 6 : 10), [-0.26, -0.12, 0.4]), 0.03, 14, 2)), duo(0x35103f, 0x08010c), (x, y, z) => 0.3 + z));
      return U.merge(G);
    };
    const CL = []; for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) { const s = -q - r; if (abs(s) > 3) continue; const x = 0.475 * (q + r / 2), y = 0.411 * r, d = max(abs(q), abs(r), abs(s)), o = sin(x * 2.3 + 0.9) + sin(y * 2.6 - 0.6) + 0.5 * sin(x * 3 - y * 3.4) > 0.05; CL.push({ x, y, d, o }); }
    const gcf = sc.add(ct, CC), iO = imesh(K, gcf, defer(coatGeo([0x9c4a12, 0x2c0e03], [0xd9924c, 0x6e3410])), vcm(K, 0x5a2a08, { r: 0.45 }), CL.filter(q => q.o).length), iK = imesh(K, gcf, defer(coatGeo([0x34323f, 0x07070c], [0x6f6c86, 0x24222f])), vcm(K, 0x14141c, { r: 0.45 }), CL.filter(q => !q.o).length);
    const coatPose = (t, e) => { let a = 0, b = 0; CL.forEach((q, i) => { const k = seg(e, q.d * 0.55, q.d * 0.55 + 0.8), g = mix(0.75, 1, k), z = -0.06 * (q.x * q.x + q.y * q.y) + 0.012 * sin(t * 0.8 + q.x * 2 + q.y); U.setInst(q.o ? iO : iK, q.o ? a++ : b++, [q.x * g, q.y * g, z], [q.y * 0.12, -q.x * 0.12, 0], max(1e-4, 0.268 * k)); }); };

    /* ---- التسميات ---- */
    let step = -1; const L = labels(K, B), IN = (...s) => () => s.indexOf(step) >= 0, now = s => () => sc.now === s, add = (p, tx, on, x, y, z) => L.add(p, tx, on).at(x, y, z), hd = now('hero');
    add(cX, 'كروموسوم X', hd, 0.88, 0.6, 0.1); add(cX, 'كروماتيدان من X', () => sc.now === 'hero' && step < 0, 0.86, -0.75, 0.1); add(cY, 'كروموسوم Y أصغر حجما', hd, -0.98, -0.72, 0.2);
    add(fe, 'أنثى XX', () => step === 1 && TF > 1.85, KX[0] - 0.3, KY[1] - 0.35, 0.1); add(ma, 'ذكر XY', () => step === 1 && TF > 1.85, KX[1] + 0.4, KY[1] - 0.2, 0.1); LS = add(sp, 'أمشاج مذكرة', () => (step === 1 || step === 4) && TF > 0.6, 0, 0, 0); LE = add(eg, 'أمشاج مؤنثة', () => (step === 1 || step === 4) && TF > 0.6, 0, 0, 0);
    add(fe, 'أم حاملة XBXb', IN(2, 3), -1.4, step < 0 ? 0.6 : 0.6, 0.1); add(ma, 'أب غير مصاب XBY', IN(2, 3), 1.5, 0.7, 0.1); add(gb, 'الجين المتنحي b', IN(2), -1.2, 0.36, 0.2); add(gB, 'الجين الطبيعي B', IN(2), 0.8, 0.36, 0.2);
    add(eg, 'بويضة Xb', () => step === 3 && TF > 0.9, -0.4, -0.95, 0.2); add(sp, 'حيوان منوي Y', () => step === 3 && TF > 0.9, 1.6, -0.4, 0.2);
    add(fe, 'سليمة XBXB', () => step === 4 && TF > 1.85, KX[0] - 0.38, KY[0] + 0.3, 0.1); add(fe, 'حاملة XBXb', () => step === 4 && TF > 1.85, KX[0] - 0.3, KY[1] - 0.36, 0.1); add(ma, 'سليم XBY', () => step === 4 && TF > 1.85, KX[1] + 0.42, KY[0], 0.1); add(ma, 'مصاب XbY', () => step === 4 && TF > 1.85, KX[1] + 0.42, KY[1] - 0.1, 0.1);
    add(ac, 'كروموسوم X نشط', now('barr'), 0.75, 0.62, 0.4); add(ba, 'جسم بار: X غير نشط', now('barr'), BP[0], BP[1] - 0.12, 0.42); add(nu, 'النواة', now('barr'), 0.95, -0.9, 0.1);
    { const o = CL.filter(q => q.o && q.d === 3), k = CL.filter(q => !q.o && q.d === 3), p = o.reduce((a, b) => b.x + b.y > a.x + a.y ? b : a), n = k.reduce((a, b) => b.x - b.y < a.x - a.y ? b : a), c = CL.find(q => q.d === 1 && q.x < 0); add(ct, 'خلايا فرو بنية', now('coat'), p.x, p.y, 0.05); add(ct, 'خلايا فرو سوداء', now('coat'), n.x, n.y, 0.05); add(ct, 'جسم بار داكن', now('coat'), c.x - 0.07, c.y - 0.03, 0.05); }

    /* ---- الخطوات ---- */
    B.root.rotation.set(0.03, 0.12, 0);
    const fr = framer(B), MAP = ['hero', 'fam', 'fam', 'fam', 'fam', 'barr', 'coat'], FROM = [0, 0, 0, 0, 1], END = [0, 2, 0, 1, 2], DUR = [1, 6, 1, 2.6, 3.4]; let last = null, t0 = 0;
    const run = (t, e, still) => { const s = sc.now; if (s === 'fam') { genes = step >= 2 || step < 0; famPose(step < 0 ? 2 : still ? END[step] : mix(FROM[step], END[step], cl((e - 0.4) / DUR[step], 0, 1)), t); } else if (s === 'barr') barrPose(still || step < 0 ? 1 : cl((e - 0.8) / 4, 0, 1), t); else if (s === 'coat') coatPose(t, still || step < 0 ? 99 : e); else { hX.rotation.set(0.04 * sin(t * 0.5), 0.3 * sin(t * 0.4), 0.05 + 0.02 * sin(t * 0.6)); hY.rotation.set(0.04 * sin(t * 0.5 + 1), 0.3 * sin(t * 0.4 + 1.2), -0.08 + 0.02 * sin(t * 0.6 + 2)); } L.tick(); };
    const go = (i, k) => { step = i; t0 = last === null ? 0 : last; sc.set(MAP[i] || (k && k !== 'all' && sc.of(k)) || 'hero'); const s = sc.now; fr.go([s === 'fam' && i !== 2 && i !== 3 ? -0.04 : 0, s === 'fam' && i !== 2 && i !== 3 ? 0.08 : 0, 0], LOW ? { hero: 1.35, fam: i === 2 || i === 3 ? 1.72 : 1.6, barr: 1.45, coat: 1.55 }[s] : { hero: 1.6, fam: i === 2 ? 1.95 : 1.95, barr: 1.8, coat: 1.75 }[s]); run(0, 99, true); };
    K.idle(B, t => { last = t; run(t, t - t0, false); fr.tick(t); });
    B.root.userData.onActive9 = k => { if (step < 0) go(-1, k); };
    const FA = ['chrX', 'chrY', 'female', 'male', 'sperm', 'egg'], GN = [...FA, 'genB', 'genb'];
    K.views(B, {
      steps: [
        { caption: 'الكروموسوم X أكبر حجما من الكروموسوم Y ويحمل عددا كبيرا من الجينات، أما Y فيحمل جينات مرتبطة بشكل أساسي مع ظهور الصفات الذكرية.', sourcePage: 244, parts: ['chrX', 'chrY'] },
        { caption: 'تنفصل الكروموسومات الجنسية إلى أمشاج، وينتج عن الاندماج العشوائي بين الحيوان المنوي والبويضة نسبة 1 ذكور : 1 إناث.', sourcePage: 243, parts: FA },
        { caption: 'عمى اللونين الأحمر والأخضر صفة متنحية مرتبطة مع X. الأم حاملة للجين المتنحي على أحد كروموسومي X، والأب غير مصاب.', sourcePage: 245, parts: GN },
        { caption: 'تحمل بويضة الجين الطبيعي وتحمل الأخرى جين عمى اللونين. أما نصف الأمشاج المذكرة فيحمل الكروموسوم Y.', sourcePage: 245, parts: GN },
        { caption: 'الطفل الوحيد الذي يمكن أن يصاب هو الذكر XbY لأن له كروموسوم X واحدا، أما الأنثى XBXb فيمنع كروموسوم X الثاني ظهور الصفة فيها.', sourcePage: 245, parts: GN },
        { caption: 'توقف عمل الكروموسوم: يتوقف أحد كروموسومي X في كل خلية جسمية أنثوية، ويظهر في النواة تركيبا غامقا يسمى جسم بار.', sourcePage: 244, parts: ['active', 'barr', 'nucleus'] },
        { caption: 'فرو قطة الكاليكو: تنتج البقع البنية عن توقف X الذي يحمل جين اللون الأسود، وتنتج البقع السوداء عن توقف X الذي يحمل جين اللون البني.', sourcePage: 244, parts: ['coat'] }
      ],
      onStep: i => go(i)
    });
    go(-1);
  });

  /* =================================================================
   * 9-3 الكروموسومات ووراثة الإنسان (ص 249–256)
   * ================================================================= */
  /* فصل مثلثات سطح واحد إلى سطحين متلاصقين بلا درز: test(x, y, z) لمركز المثلث */
  function split(g, test) {
    const p = g.attributes.position.array, ix = g.index.array, A = [], Bx = []; for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3; (test((p[a] + p[b] + p[c]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3, (p[a + 2] + p[b + 2] + p[c + 2]) / 3) ? A : Bx).push(ix[i], ix[i + 1], ix[i + 2]); }
    return [A, Bx].map(I => { const M = {}, P = [], N = [], CC = [], J = I.map(v => { if (M[v] === undefined) { M[v] = P.length / 3; [[P, 'position'], [N, 'normal'], [CC, 'color']].forEach(q => { const s = g.attributes[q[1]].array; q[0].push(s[v * 3], s[v * 3 + 1], s[v * 3 + 2]); }); } return M[v]; }); return geom(P, N, CC, J); });
  }
  /* أطوال الأزواج النسبية وموقع التخصر: 1–22 ثم X وY */
  const LEN = [249, 242, 198, 190, 182, 171, 159, 145, 138, 134, 135, 133, 114, 107, 102, 90, 83, 80, 59, 64, 47, 51, 156, 57], PQ = [0.5, 0.39, 0.46, 0.26, 0.27, 0.36, 0.38, 0.31, 0.35, 0.3, 0.4, 0.27, 0.17, 0.17, 0.19, 0.41, 0.29, 0.23, 0.45, 0.44, 0.28, 0.29, 0.39, 0.23];
  const hueC = i => { const h = i === 22 ? 0.93 : i === 23 ? 0.58 : ((0.02 + i * 0.0385) % 1), a = new THREE.Color().setHSL(h, 0.66, 0.5), b = new THREE.Color().setHSL(h, 0.72, 0.1); return [a.getHex(), b.getHex()]; };

  const EX3 = { order: [], axis: [0, 1, 0], gap: 0.03, fixed: ['autos', 'c21', 'order', 'meta', 'chrom', 'band', 'telo', 'dna', 'parA', 'parB', 'mei', 'gam', 'tri', 'mono'], out: { sexc: [1, 0, 0] } };
  D('b22_9_3', {
    name: 'المخطط الكروموسومي للإنسان وعدم الانفصال', chapter: 9, lesson: '9-3', sourcePage: 249, explode: EX3,
    alt: 'مخطط كروموسومي لذكر: ثلاثة وعشرون زوجا من الكروموسومات المصبوغة ذات الأشرطة، مرتبة من الأطول إلى الأقصر ومعها الكروموسومان الجنسيان X وY، ثم خطوات تكبير كروموسوم وقطعه الطرفية، وعدم انفصال الكروموسومات في مرحلتي الانقسام المنصف، والخلية الثلاثية والأحادية، ومتلازمة داون بثلاث نسخ من الكروموسوم 21.'
  }, (K, B) => {
    const sc = scenes(B), KR = ['kar'], ON = ['one'], ME = ['mei'], FE = ['fert'], MF = ['mei', 'fert'], SX = ['sx'];
    const au = K.part(B, 'autos', 'الكروموسومات الجسمية', 249, '22 زوجا من الكروموسومات متطابقة معا، ولكل زوج هنا لون.', [-1, 0, 0], 0.4), sx = K.part(B, 'sexc', 'الكروموسومات الجنسية', 249, 'زوج واحد لا يتطابق فيه الكروموسومان في الذكر: X وY.', [1, 0, 0], 0.4), c21 = K.part(B, 'c21', 'الكروموسوم 21', 252, 'تنتج متلازمة داون عادة عن إضافة كروموسوم إلى الزوج رقم 21، فتسمى ثلاثية المجموعة الكروموسومية 21.', [0, -1, 0], 0.4);
    const od = K.part(B, 'order', 'المخطط الكروموسومي', 249, 'ترتب أزواج الكروموسومات المتماثلة من الأطول إلى الأقصر.', [0, 0, 1], 0.4), mt = K.part(B, 'meta', 'خلية في الطور الاستوائي', 249, 'يتكثف كل كروموسوم على نحو كبير في هذا الطور فتصبغ الكروموسومات وتصور.', [0, 0, -1], 0.4);
    const ch = K.part(B, 'chrom', 'كروماتيدان شقيقان', 249, 'يتكون منهما كل كروموسوم في أثناء الطور الاستوائي من الانقسام المتساوي.', [0, 0, 1], 0.4), bn = K.part(B, 'band', 'الأشرطة المصبوغة', 249, 'تحدد الأماكن المتشابهة على الكروموسومات المتماثلة.', [0, 0, 1], 0.4), te = K.part(B, 'telo', 'القطع الطرفية (التيلوميرات)', 250, 'أغطية واقية عند أطراف الكروموسومات تحمي تركيبها، وقد يكون لها دور في الشيخوخة ومرض السرطان.', [0, 1, 0], 0.4), dn = K.part(B, 'dna', 'DNA مرتبط مع بروتينات', 250, 'تتكون منه القطع الطرفية. رسم توضيحي مكبر.', [0, 1, 0], 0.4);
    const pA = K.part(B, 'parA', 'الكروموسومات البرتقالية', 251, 'تنتج عن أحد الأبوين.', [-1, 0, 0], 0.4), pB = K.part(B, 'parB', 'الكروموسومات الزرقاء', 251, 'تنتج عن الأب الآخر.', [1, 0, 0], 0.4), me = K.part(B, 'mei', 'خلايا الانقسام المنصف', 250, 'قد لا تنفصل الكروموسومات بعضها عن بعض في المرحلة الأولى أو الثانية.', [0, 1, 0], 0.4), ga = K.part(B, 'gam', 'الأمشاج', 250, 'إذا حدث عدم الانفصال فلا تحصل على العدد الصحيح من الكروموسومات.', [0, 0, 1], 0.4);
    const tr = K.part(B, 'tri', 'خلية ثلاثية المجموعة الكروموسومية (2n+1)', 251, 'فيها ثلاثة كروموسومات من النوع نفسه.', [-1, 0, 0], 0.4), mo = K.part(B, 'mono', 'خلية أحادية المجموعة الكروموسومية (2n-1)', 251, 'فيها كروموسوم واحد فقط من النوع نفسه.', [1, 0, 0], 0.4);

    /* ---- المخطط: 24 هندسة، لكل زوج InstancedMesh واحد ---- */
    const H = LEN.map(v => 0.2 + 0.62 * v / 249), DX = 0.53, ROWB = [0.94, 0.12, -0.6, -1.42], RK = 0.044, bandF = (x, s) => sst(-0.12, 0.3, sin(x * 41 + s * 2.1) + 0.75 * sin(x * 23 + s * 3.7) + 0.35 * sin(x * 67 + s));
    const homes = i => { const c = i % 6, r = floor(i / 6); return [(c - 2.5) * DX, ROWB[r]]; }, gK = [sc.add(au, KR), sc.add(sx, KR), sc.add(c21, KR)], IM = LEN.map((_, i) => {
      const a = H[i] * PQ[i], b = H[i] - a, col = hueC(i), f = duo(col[0], col[1], 1), k = lin(col[1]), g = chromo({ a: b, b: a, r: RK, w: 0.1, fan: 0.35, c: col, seed: 1 + i * 0.7, pitch: 1.1, n: LOW ? 26 : 50, m: LOW ? 7 : 11, tone: (C, sh, x) => { f(C, 0.25 + 0.75 * sh); C.lerp(k, 0.8 * bandF(x + 0.7, i + 1) * (0.7 + 0.3 * sh)); } });
      const n = i === 20 ? 3 : i > 21 ? 1 : 2, im = imesh(K, gK[i === 20 ? 2 : i > 21 ? 1 : 0], g, i === 20 || i === 0 || i === 22 ? vcm(K, 0x2c2c34, { r: 0.38 }) : IMAT(i), n); if (!i) bbox(im, 1.6, 1.72, 0.12); if (i === 22 || i === 23) { g.boundingBox = new THREE.Box3(new THREE.Vector3(1.0, -1.4, -0.1), new THREE.Vector3(1.5, -0.7, 0.1)); } return im;
    });
    function IMAT(i) { const p = i > 21 ? sx : au; let m = null; p.traverse(o => { if (!m && o.isInstancedMesh) m = o.material; }); return m || vcm(K, 0x2c2c34, { r: 0.38 }); }
    K.add(sc.add(od, KR), inked(U.merge(LEN.map((_, i) => { const h = homes(i); return text(i === 22 ? 'X' : i === 23 ? 'Y' : i + 1, 0.105, LOW ? 0.0125 : 0.012, [h[0], h[1] - 0.165, 0]); })), 0xd9982e), vcm(K, 0x6a4410, { r: 0.35 }));
    const nM = cellPair(K, sc.add(mt, KR), 1), halo = inked(nouv(new THREE.TorusGeometry(0.34, 0.013, LOW ? 6 : 8, LOW ? 32 : 56)), GOLD), iH = imesh(K, gK[2], halo, vcm(K, 0xffb52e, { r: 0.4 }), 1); iH.userData.noOcclude = true;
    /* مواضع متناثرة في الخلية: توزيع حلزوني يبعد بعضها عن بعض ثم يبدل ترتيبها */
    const SPT = Array.from({ length: 46 }, (_, i) => { const r = 1.4 * sqrt((i + 0.6) / 46), a = i * 2.39996; return [cos(a) * r, sin(a) * r, 0.05 * sin(i * 3)]; });
    { for (let k = 0; k < 60; k++) for (let i = 0; i < 46; i++) for (let j = 0; j < i; j++) { const dx = SPT[i][0] - SPT[j][0], dy = SPT[i][1] - SPT[j][1], d = hypot(dx, dy) || 1, w = 0.42; if (d < w) { const f = (w - d) / d * 0.2; SPT[i][0] += dx * f; SPT[i][1] += dy * f; SPT[j][0] -= dx * f; SPT[j][1] -= dy * f; } [i, j].forEach(q => { const l = hypot(SPT[q][0], SPT[q][1]); if (l > 1.42) { SPT[q][0] *= 1.42 / l; SPT[q][1] *= 1.42 / l; } }); } }
    const karPose = (T, tri, t) => {
      let n = 0; LEN.forEach((_, i) => {
        const h = homes(i), a = H[i] * PQ[i], b = H[i] - a, cnt = i > 21 ? 1 : i === 20 ? 3 : 2; for (let q = 0; q < cnt; q++) {
          if (i === 20 && q === 2) { const u = tri; U.setInst(IM[i], 2, [h[0] + 0.19, h[1] + b + 0.5 * (1 - u), 0.3 * sin(PI * u)], [0, 0, 0.5 * (1 - u)], u > 0.01 ? 0.86 * min(1, u * 3) : 1e-4); continue; }
          const s = SPT[(n * 17 + 5) % 46], k = i, u = T >= 1 ? 1 : seg(T, 0.012 * k, 0.012 * k + 0.7), an = (n * 2.1 + 0.6) % (2 * PI), mv = tri * (i === 20 ? 1 : 0), x = h[0] + (cnt === 1 ? 0 : (q ? 1 : -1) * 0.115 - (q ? 0.115 : 0.075) * mv), y = h[1] + b; n++;
          U.setInst(IM[i], q, [mix(s[0], x, u), mix(s[1] + (b - a) * 0.3 * cos(an), y, u) + 0.0, mix(s[2] + 0.08, 0, u) + 0.35 * sin(PI * u)], [0, 0.18 * sin(t * 0.5 + i * 0.6) * u, (an > PI ? an - 2 * PI : an) * (1 - u) + 0.02 * sin(t * 0.6 + n) * (1 - u)], mix(0.86, 1, u) * (i === 20 ? mix(1, 0.86, tri) : 1));
        } if (i === 20) trim(IM[i]); });
      const k = 1 - sst(0.15, 0.75, T); nM.set(0, [0, 0, -0.1], max(1e-4, 1.72 * k)); nM.trim(); U.setInst(iH, 0, [homes(20)[0], homes(20)[1] + 0.1, 0.08], null, max(1e-4, tri * 1.16 * (1 + 0.03 * sin(t * 2.2)))); trim(iH);
    };

    /* ---- كروموسوم واحد مكبر: أشرطة مصبوغة وقطع طرفية، ثم DNA القطعة الطرفية وبروتيناتها ---- */
    const OA = 0.62, OB = 1.08, OR = 0.215, VIO = [0x8f74f2, 0x1c0c4e, 0xcabcff], BND = [0.38, 0.2, -0.25, -0.5, -0.63, -0.86], bw = [0.07, 0.035, 0.085, 0.035, 0.055, 0.045], inB = y => { let k = 0; BND.forEach((q, i) => { k = max(k, sst(bw[i] + 0.012, bw[i] - 0.012, abs(y - q))); }); return k; }, inT = y => max(sst(OA + 0.055, OA + 0.075, y), sst(-OB - 0.055, -OB - 0.075, y)), wob = (x, y) => y + 0.02 * sin(x * 21) + 0.012 * sin(x * 47);
    let ONE = null; const one = () => { if (ONE) return ONE; const bd = lin(0x140538), td = [lin(0xffb52e), lin(0x5a3000)], g = semGeo({ a: OA, b: OB, r: OR, w: 0.19, bend: 0.05, c: VIO, cell: 0.027, k: 24, low: 1.75, mark: (C, y, k, x) => { const w = wob(x, y); C.lerp(bd, 0.93 * inB(w)); const t = inT(w); if (t > 0) { const c = td[1].clone().lerp(td[0], cl(k * 1.15 + 0.1, 0, 1)); C.lerp(c, t); } } }); const s1 = split(g, (x, y) => inT(wob(x, y)) > 0.5), s2 = split(s1[1], (x, y) => inB(wob(x, y)) > 0.5); return (ONE = [s1[0], s2[0], s2[1]]); };
    K.add(sc.add(te, ON), defer(() => one()[0]), vcm(K, 0x7a5010, { r: 0.4 })); K.add(sc.add(bn, ON), defer(() => one()[1]), vcm(K, 0x2a1a6a, { r: 0.42 })); K.add(sc.add(ch, ON), defer(() => one()[2]), vcm(K, 0x32208a, { r: 0.42 }));
    const TIP = [OR * 0.78 + 0.19 + 0.05, OA + OR * 0.8], gdn = sc.add(dn, ON), loop = curve([[TIP[0], TIP[1] - 0.06, 0], [TIP[0] + 0.02, TIP[1] + 0.12, 0.02], [TIP[0] + 0.24, TIP[1] + 0.26, 0.05], [TIP[0] + 0.3, TIP[1] + 0.52, 0.02], [TIP[0] + 0.02, TIP[1] + 0.66, -0.04], [TIP[0] - 0.26, TIP[1] + 0.5, 0.0], [TIP[0] - 0.22, TIP[1] + 0.26, 0.06], [TIP[0] + 0.0, TIP[1] + 0.22, 0.12], [TIP[0] + 0.12, TIP[1] + 0.36, 0.1]]);
    const helix = f => { const G = [], n = LOW ? 90 : 170, T = 15, fr = loop.computeFrenetFrames(n, false), S = [[], []], at = (i, s) => { const a = i / n * T * 2 * PI + s * PI * 0.8, p = loop.getPointAt(i / n), N = fr.normals[i], Bn = fr.binormals[i]; return p.addScaledVector(N, cos(a) * 0.042).addScaledVector(Bn, sin(a) * 0.042); }; for (let i = 0; i <= n; i++) [0, 1].forEach(s => S[s].push(at(i, s))); if (f < 2) return tint(nouv(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(S[f]), n * 2, 0.0125, LOW ? 5 : 8)), f ? duo(0x3fb8ff, 0x0b3a66) : duo(0xff8a3c, 0x6a2006), () => 0.85); const cy = LOW ? 2 : 2; for (let i = 0; i <= n; i += cy) { const a = S[0][i], b = S[1][i], d = b.clone().sub(a), L = d.length(); G.push(nouv(U.moved(new THREE.CylinderGeometry(0.0065, 0.0065, L, 5, 1, true), [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())))); } return tint(U.merge(G), duo(0xd8ccf6, 0x6a5a9a), () => 0.8); };
    K.add(gdn, defer(() => U.merge([helix(0), helix(1), helix(2)])), vcm(K, 0x4a3a5a, { r: 0.35 }));
    const prot = defer(() => net(uni(0.05, ell(-0.055, 0.0, 0, 0.075, 0.062, 0.062), ell(0.05, 0.03, 0.02, 0.066, 0.075, 0.06), ell(0.01, -0.05, 0.03, 0.055, 0.045, 0.05)), [-0.16, -0.13, -0.1], [0.15, 0.14, 0.12], 0.02, duo(0x22b8a0, 0x04352e), 0.04, 1.4)), PT = [0.17, 0.3, 0.42, 0.55, 0.68, 0.8, 0.94], iP = imesh(K, gdn, prot, vcm(K, 0x0e5a4e, { r: 0.34 }), PT.length);
    const onePose = (t, e) => { PT.forEach((u, i) => { const p = loop.getPointAt(u), d = loop.getTangentAt(u), k = step === 3 || step < 0 ? seg(e, 0.5 + i * 0.22, 1.1 + i * 0.22) : 1; U.setInst(iP, i, [p.x + d.y * 0.07, p.y - d.x * 0.07, p.z + 0.02 + 0.35 * (1 - k)], [0.2 * sin(t * 0.8 + i), 0.2 * cos(t * 0.6 + i), Math.atan2(d.y, d.x)], max(1e-4, 0.72 * k)); }); };

    /* ---- الانقسام المنصف: زوج طويل ينفصل كما يجب، وزوج قصير لا ينفصل ---- */
    const ORG = [0xf07c1c, 0x521c02], BLU = [0x2b86e6, 0x08244e], GRE = [0x2fb56a, 0x083a20], SZ = [[0.3, 0.44], [0.13, 0.23]], rods = (g, c, gl, n) => { const m = vcm(K, gl, { r: 0.36 }); return SZ.map((q, i) => imesh(K, g, defer(() => chromo({ one: true, a: q[0], b: q[1], r: 0.088, c, seed: 2 + i * 3, bend: 0.03, pitch: 0.95, n: LOW ? 26 : 50, m: LOW ? 8 : 13 })), m, n)); };
    const RD = [rods(sc.add(pA, MF), ORG, 0x6a2c06, 6), rods(sc.add(pB, MF), BLU, 0x103a6a, 6), rods(sc.add(ga, FE), GRE, 0x0c4a28, 4)], nK = cellPair(K, sc.add(me, ME), 3), nG = cellPair(K, sc.add(ga, MF), 4), nT = cellPair(K, sc.add(tr, FE), 1), nO = cellPair(K, sc.add(mo, FE), 1);
    const C0 = [0, 1.16, 0], C1 = [[-0.78, 0.08, 0], [0.78, 0.08, 0]], C2 = [-1.2, -0.41, 0.41, 1.2].map(x => [x, -1.0, 0]), R0 = 0.57, R1 = 0.5, R2 = 0.385, l3 = (a, b, u) => [0, 1, 2].map(i => mix(a[i], b[i], u));
    const brass = (p, r) => tint(nouv(new THREE.TubeGeometry(curve(p), LOW ? 10 : 20, r, LOW ? 5 : 8)), duo(0xc98b2c, 0x3f2205), () => 0.8);
    K.add(sc.add(me, ME), defer(() => U.merge([...[-1, 1].map(s => brass([[s * 0.42, 0.8, -0.06], [s * 0.66, 0.68, -0.06], [s * 0.76, 0.56, -0.06]], 0.018)), ...C2.map((c, i) => { const p = C1[i < 2 ? 0 : 1], s = i % 2 ? 1 : -1; return brass([[p[0] + s * 0.24, p[1] - 0.44, -0.06], [mix(p[0] + s * 0.24, c[0], 0.6), -0.48, -0.06], [c[0], -0.64, -0.06]], 0.016); })])), vcm(K, 0x4a2c08, { r: 0.3 }));
    const tags = (l, h, y) => U.merge(l.map(q => inked(text(q[0], h, h * 0.115, [q[1], q[2] === undefined ? y : q[2], 0.05]), q[3] || 0xd9982e))), RED = 0xe0522c, CYA = 0x2397b8, tgA = K.add(sc.add(ga, ME), defer(() => tags([['n+1', C2[0][0], undefined, RED], ['n+1', C2[1][0], undefined, RED], ['n-1', C2[2][0], undefined, CYA], ['n-1', C2[3][0], undefined, CYA]], 0.17, -1.6)), vcm(K, 0x5a3010, { r: 0.35 })), tgB = K.add(sc.add(ga, ME), defer(() => tags([['n+1', C2[0][0], undefined, RED], ['n-1', C2[1][0], undefined, CYA], ['n', C2[2][0]], ['n', C2[3][0]]], 0.17, -1.6)), vcm(K, 0x5a3010, { r: 0.35 }));
    K.add(sc.add(ga, FE), defer(() => tags([['n+1', -1.2, 1.4, RED], ['n', -0.4, 1.4], ['n-1', 0.4, 1.4, CYA], ['n', 1.2, 1.4]], 0.17, 0)), vcm(K, 0x5a3010, { r: 0.35 })); K.add(sc.add(tr, FE), defer(() => tags([['2n+1', -0.8, -1.68, RED]], 0.21, 0)), vcm(K, 0x6a2410, { r: 0.35 })); K.add(sc.add(mo, FE), defer(() => tags([['2n-1', 0.8, -1.68, CYA]], 0.21, 0)), vcm(K, 0x145468, { r: 0.35 }));
    const cnt = RD.map(() => [0, 0]), put = (p, z, at, s, a) => { U.setInst(RD[p][z], cnt[p][z]++, at, [0, 0.1, a || 0], max(1e-4, s)); }, clr = () => cnt.forEach(c => { c[0] = c[1] = 0; }), fin = () => RD.forEach((q, p) => q.forEach((im, z) => { for (let j = cnt[p][z]; j < im.instanceMatrix.count; j++) U.setInst(im, j, [0, 0, 0], null, 1e-4); trim(im); }));
    /* موضع كروموسوم داخل خلية: خانة أفقية s من n */
    const inC = (c, r, s, n, z) => [c[0] + (s - (n - 1) / 2) * r * (n > 3 ? 0.42 : 0.52), c[1] + (z ? -0.02 : -0.08) * r, c[2] + 0.2 * r];
    const meiPose = (T, fail, t) => {
      clr(); const u1 = seg(T, 0.15, 1), u2 = seg(T, 1.15, 2), rs = 0.088 * 0.86; nK.set(0, C0, R0); C1.forEach((c, i) => nK.set(i + 1, l3(C0, c, u1), max(1e-4, R1 * sst(0, 0.7, u1)))); nK.trim(); C2.forEach((c, i) => nG.set(i, l3(C1[i < 2 ? 0 : 1], c, u2), max(1e-4, R2 * sst(0, 0.7, u2)))); nG.trim();
      /* [أب، حجم، خانة في الخلية الأولى، خلية المرحلة الأولى، خانتها، عدد خاناتها] */
      const M = fail === 1 ? [[0, 0, 0, 0, 0, 3], [1, 0, 1, 1, 0, 1], [0, 1, 2, 0, 1, 3], [1, 1, 3, 0, 2, 3]] : [[0, 0, 0, 0, 0, 2], [1, 0, 1, 1, 0, 2], [0, 1, 2, 0, 1, 2], [1, 1, 3, 1, 1, 2]];
      M.forEach(m => [0, 1].forEach(s => {
        const sg = s ? 1 : -1, z = m[1], s0 = 0.64, s1 = 0.6, s2 = 0.52, p0 = inC(C0, R0, m[2], 4, z), p1 = inC(C1[m[3]], R1, m[4], m[5], z); put(m[0], z, [p0[0] + sg * rs * s0, p0[1] + 0.012 * sin(t + m[2]), p0[2]], s0, sg * 0.05);
        const q = l3(p0, p1, u1); put(m[0], z, [q[0] + sg * rs * s1, q[1], q[2] + 0.1 * sin(PI * u1)], u1 > 0.02 ? s1 : 1e-4, sg * 0.05);
        /* المرحلة الثانية: ينفصل الشقيقان، إلا القصير البرتقالي إذا حدث عدم الانفصال فيها */
        const stay = fail === 2 && m[0] === 0 && z === 1, g = m[3] * 2 + (stay ? 0 : s), nS = fail === 2 && m[3] === 0 ? (g === 0 ? 2 : 1) : m[5], p2 = inC(C2[g], R2, fail === 2 && g === 1 ? 0 : m[4], nS, z), d = stay ? sg * rs * s2 : 0, w = l3([p1[0] + sg * rs * s1, p1[1], p1[2]], [p2[0] + d, p2[1], p2[2]], u2);
        put(m[0], z, [w[0], w[1], w[2] + 0.1 * sin(PI * u2)], u2 > 0.02 ? s2 : 1e-4, stay ? sg * 0.05 : 0);
      })); fin(); const k = u2 > 0.7; tgA.visible = fail === 1 && k && sc.now === 'mei'; tgB.visible = fail === 2 && k && sc.now === 'mei';
    };
    const fertPose = (T, t) => {
      clr(); const u = seg(T, 0.1, 1), G = [-1.2, -0.4, 0.4, 1.2].map((x, i) => [x, 0.86 + 0.012 * sin(t + i), 0]), Z = [[-0.8, -0.66, 0], [0.8, -0.66, 0]], RZ = 0.68, z = sst(0.35, 0.9, u); G.forEach((c, i) => nG.set(i, c, R2)); nG.trim(); nT.set(0, l3([-0.8, 0.7, 0], Z[0], u), max(1e-4, RZ * z)); nO.set(0, l3([0.8, 0.7, 0], Z[1], u), max(1e-4, RZ * z)); nT.trim(); nO.trim();
      /* [أب، حجم، مشيج، خانته، عددها، لاقحة، خانتها، عددها] */
      [[0, 0, 0, 0, 3, 0, 0, 5], [0, 1, 0, 1, 3, 0, 2, 5], [1, 1, 0, 2, 3, 0, 3, 5], [2, 0, 1, 0, 2, 0, 1, 5], [2, 1, 1, 1, 2, 0, 4, 5], [1, 0, 2, 0, 1, 1, 0, 3], [2, 0, 3, 0, 2, 1, 1, 3], [2, 1, 3, 1, 2, 1, 2, 3]].forEach(m => { const a = inC(G[m[2]], R2, m[3], m[4], m[1]), b = inC(Z[m[5]], RZ, m[6], m[7], m[1]); if (m[7] === 5) b[0] = Z[0][0] + (m[6] - 2) * 0.225; put(m[0], m[1], a, 0.52, 0); put(m[0], m[1], l3(a, b, u), u > 0.02 ? mix(0.52, 0.86, u) : 1e-4, 0); }); fin();
    };

    /* ---- عدم انفصال الكروموسومات الجنسية: خمسة طرز من الجدول 9-4 ---- */
    const gsx = sc.add(sx, SX), SS = [['XO', [-1.12, 0.72], [0]], ['XXX', [0, 0.72], [0, 0, 0]], ['XXY', [1.12, 0.72], [0, 0, 1]], ['XYY', [-0.57, -0.62], [0, 1, 1]], ['OY', [0.57, -0.62], [1]]], big = (a, b, c, s) => defer(() => chromo({ a, b, r: 0.075, w: 0.14, fan: 0.4, c, seed: s, pitch: 1, n: LOW ? 34 : 60, m: LOW ? 8 : 13 })), iSX = imesh(K, gsx, big(0.4, 0.26, ROSE, 2), vcm(K, 0x5a1430, { r: 0.36 }), 7), iSY = imesh(K, gsx, big(0.19, 0.1, AZUR, 4), vcm(K, 0x103a6a, { r: 0.36 }), 4), nX = cellPair(K, sc.add(mt, SX), 5);
    K.add(sc.add(od, SX), defer(() => tags(SS.map(q => [q[0], q[1][0], q[1][1] - 0.73]), 0.17, 0)), vcm(K, 0x6a4410, { r: 0.35 }));
    const sxPose = (t, e) => { let a = 0, b = 0; SS.forEach((q, i) => { const k = seg(e, i * 0.25, i * 0.25 + 0.6), n = q[2].length; nX.set(i, [q[1][0], q[1][1], -0.05], max(1e-4, 0.52 * k)); q[2].forEach((y, j) => { const p = [q[1][0] + (j - (n - 1) / 2) * 0.29, q[1][1] - 0.02 + (y ? -0.02 : -0.0) + 0.05 * (j % 2), 0.08]; U.setInst(y ? iSY : iSX, y ? b++ : a++, p, [0, 0.2 * sin(t * 0.6 + i + j), 0.06 * (j - (n - 1) / 2)], max(1e-4, 0.74 * k)); }); }); nX.trim(); trim(iSX); trim(iSY); };

    /* ---- التسميات ---- */
    let step = -1; const L = labels(K, B), IN = (...s) => () => s.indexOf(step) >= 0, now = s => () => sc.now === s, add = (p, tx, on, x, y, z) => L.add(p, tx, on).at(x, y, z), hd = () => sc.now === 'kar' && (step < 0 || step === 1), h = homes; let TT = 1;
    add(au, 'الزوج 1 الأطول', () => hd() && TT > 0.9, h(0)[0] - 0.12, h(0)[1] + 0.55, 0.05); add(au, '22 زوجا من الكروموسومات الجسمية', () => hd() && TT > 0.9, h(12)[0] - 0.1, h(12)[1] + 0.2, 0.05); add(sx, 'الكروموسومان الجنسيان X وY', () => hd() && TT > 0.9, h(23)[0], h(23)[1] + 0.15, 0.05); add(c21, 'الكروموسوم 21', () => step < 0 && sc.now === 'kar', h(20)[0] + 0.12, h(20)[1] + 0.12, 0.05);
    add(mt, 'خلية في الطور الاستوائي', IN(0), 1.25, 1.05, 0.1); add(au, 'كروموسومات مصبوغة', IN(0), 0.5, -0.9, 0.2);
    add(ch, 'كروماتيدان شقيقان', () => now('one')() && step !== 3, 0.42, -0.72, 0.2); add(bn, 'أشرطة مصبوغة', () => now('one')() && step !== 3, 0.3, 0.2, 0.2); add(te, 'قطع طرفية', now('one'), TIP[0] - 0.1, TIP[1] - 0.08, 0.15); add(dn, 'DNA', () => now('one')() && step !== 2, TIP[0] + 0.33, TIP[1] + 0.42, 0.05); add(dn, 'بروتينات', () => now('one')() && step !== 2, TIP[0] - 0.26, TIP[1] + 0.52, 0.08);
    add(me, 'خلية 2n', now('mei'), 0.42, 1.42, 0.2); add(pA, 'من أحد الأبوين', IN(4), -0.26, 1.08, 0.15); add(pB, 'من الأب الآخر', IN(4), 0.4, 1.08, 0.15); add(me, 'عدم الانفصال في المرحلة الأولى', () => step === 4 && TT > 0.9, C1[0][0] - 0.25, C1[0][1] + 0.25, 0.2); add(ga, 'أمشاج (n+1)', () => step === 4 && TT > 1.8, C2[0][0] - 0.1, C2[0][1] + 0.2, 0.15); add(ga, 'أمشاج (n-1)', () => step === 4 && TT > 1.8, C2[3][0] + 0.15, C2[3][1] + 0.1, 0.15);
    add(me, 'انفصال طبيعي في المرحلة الأولى', () => step === 5 && TT > 0.9, C1[1][0] + 0.2, C1[1][1] + 0.3, 0.2); add(ga, 'عدم الانفصال في المرحلة الثانية', () => step === 5 && TT > 1.8, C2[0][0] - 0.1, C2[0][1] + 0.2, 0.15); add(ga, 'مشيجان طبيعيان (n)', () => step === 5 && TT > 1.8, C2[3][0] + 0.15, C2[3][1] + 0.1, 0.15);
    add(ga, 'مشيج طبيعي', now('fert'), 1.35, 1.05, 0.15); add(tr, 'خلية ثلاثية (2n+1)', () => now('fert')() && TT > 0.9, -1.25, -0.4, 0.2); add(mo, 'خلية أحادية (2n-1)', () => now('fert')() && TT > 0.9, 1.25, -0.4, 0.2); add(c21, 'ثلاث نسخ من الكروموسوم 21', IN(7), h(20)[0] + 0.19, h(20)[1] + 0.12, 0.05);
    [['متلازمة تيرنر', 0, -0.3], ['أنثى طبيعية تقريبا', 1, 0], ['متلازمة كلينفلتر', 2, 0.3], ['ذكر طبيعي إلى حد كبير', 3, -0.3], ['يسبب الوفاة', 4, 0.3]].forEach(q => { const p = SS[q[1]][1]; add(sx, q[0], now('sx'), p[0] + q[2], p[1] + 0.25, 0.2); });

    /* ---- الخطوات ---- */
    B.root.rotation.set(0.03, 0.08, 0);
    const fr = framer(B), MAP = ['kar', 'kar', 'one', 'one', 'mei', 'mei', 'fert', 'kar', 'sx']; let last = null, t0 = 0;
    const run = (t, e, still) => {
      const s = sc.now; if (s === 'kar') { TT = step === 0 ? 0 : step === 1 && !still ? cl((e - 0.6) / 4, 0, 1) : 1; karPose(TT, step === 7 ? (still ? 1 : seg(e, 0.9, 2.2)) : 0, t); }
      else if (s === 'one') onePose(t, still ? 99 : e); else if (s === 'mei') { TT = still || step < 0 ? 2 : 2 * cl((e - 0.6) / 5.4, 0, 1); meiPose(TT, step === 5 ? 2 : 1, t); } else if (s === 'fert') { TT = still || step < 0 ? 1 : cl((e - 0.8) / 2.6, 0, 1); fertPose(TT, t); } else sxPose(t, still ? 99 : e); L.tick();
    };
    const FR = { kar: [0, 0, 0, 1.75, 1.95], one: [0, -0.23, 0, 1.4, 1.6], mei: [0, -0.1, 0, 1.75, 2.0], fert: [0, -0.06, 0, 1.75, 1.95], sx: [0, -0.05, 0, 1.75, 1.95] };
    const go = (i, k) => { step = i; t0 = last === null ? 0 : last; sc.set(MAP[i] || (k && k !== 'all' && sc.of(k)) || 'kar'); const s = sc.now, f = i === 3 ? [TIP[0], TIP[1] + 0.2, 0, 0.72, 0.85] : i === 7 ? [homes(20)[0] + (LOW ? 0.15 : 0.0), homes(20)[1] + 0.3, 0, 0.85, 0.95] : FR[s]; fr.go(f.slice(0, 3), f[LOW ? 3 : 4]); run(0, 99, true); };
    K.idle(B, t => { last = t; run(t, t - t0, false); fr.tick(t); });
    B.root.userData.onActive9 = k => { if (step < 0) go(-1, k); };
    const KP = ['autos', 'sexc', 'c21', 'order'], MP = ['parA', 'parB', 'mei', 'gam'];
    K.views(B, {
      steps: [
        { caption: 'تصبغ الكروموسومات وتصور في الطور الاستوائي، حيث يتكثف كل كروموسوم على نحو كبير.', sourcePage: 249, parts: ['autos', 'sexc', 'c21', 'meta'], hide: ['order'] },
        { caption: 'المخطط الكروموسومي: ترتب أزواج الكروموسومات المتماثلة من الأطول إلى الأقصر. لدى الإنسان 23 زوجا: 22 زوجا جسميا وزوج جنسي.', sourcePage: 249, parts: [...KP, 'meta'] },
        { caption: 'يتكون كل كروموسوم في الطور الاستوائي من كروماتيدين شقيقين، وتحدد الأشرطة المصبوغة الأماكن المتشابهة على الكروموسومات المتماثلة.', sourcePage: 249, parts: ['chrom', 'band', 'telo'], hide: ['dna'] },
        { caption: 'القطع الطرفية (التيلوميرات) أغطية واقية من DNA مرتبط مع بروتينات، تحمي تركيب الكروموسوم.', sourcePage: 250, parts: ['chrom', 'band', 'telo', 'dna'] },
        { caption: 'عدم الانفصال في المرحلة الأولى من الانقسام المنصف: يتجه الزوج القصير كله إلى خلية واحدة، فلا يحصل أي مشيج على العدد الصحيح.', sourcePage: 250, parts: MP },
        { caption: 'عدم الانفصال في المرحلة الثانية: لا ينفصل الكروماتيدان الشقيقان في إحدى الخليتين، فينتج مشيج فيه نسخة إضافية وآخر تنقصه نسخة.', sourcePage: 250, parts: MP },
        { caption: 'عند الإخصاب ينتج عن المشيج ذي النسخة الإضافية خلية ثلاثية المجموعة الكروموسومية (2n+1)، وعن الآخر خلية أحادية (2n-1).', sourcePage: 251, parts: ['parA', 'parB', 'gam', 'tri', 'mono'] },
        { caption: 'متلازمة داون: ثلاث نسخ من الكروموسوم 21. وتزداد نسبة الولادات المصابة بها بتقدم عمر الأم.', sourcePage: 252, parts: ['c21', 'order'] },
        { caption: 'عدم انفصال الكروموسومات الجنسية: XO متلازمة تيرنر، وXXY متلازمة كلينفلتر، وOY يسبب الوفاة.', sourcePage: 252, parts: ['sexc', 'order', 'meta'] }
      ],
      onStep: i => go(i)
    });
    go(-1);
  });
})();
