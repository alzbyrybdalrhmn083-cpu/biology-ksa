/* =====================================================================
 * biology-ksa — js/models/bio22/ch10.js
 * مجسمات الفصل 10 من «الأحياء 2-2» (الوراثة الجزيئية)
 *   b22_10_1  جزيء DNA: النيوكليوتيد والقواعد وروابطها، والسلم، والتوازي المتعاكس، والحلزون المزدوج، ثم الجسيم النووي والليف الكروماتيني والكروموسوم (ص 269–273)
 *   b22_10_2  شوكة تضاعف DNA متحركة: فك الالتواء، والبادئ، والسلسلة الرئيسة والسلسلة الثانوية بقطع أوكازاكي، والربط، والتضاعف شبه المحافظ (ص 274–276)
 *   b22_10_3  الترجمة على الرايبوسوم بمواقعه A وP وE، مع النسخ ومعالجة mRNA (ص 278–282)
 *   b22_10_4  المنطقة الفعالة في بدائية النوى، والبروتينات النشطة والمثبطة وتداخل RNA في حقيقية النوى، ثم أنواع الطفرات (ص 283–288)
 * كل اسم وتعليق من نص الكتاب مع صفحته. يحمل كسولا عبر registry.js.
 * القواعد النيتروجينية مبنية من مواضع الذرات القياسية في زوج القواعد، والحلزون أيمن الالتفاف (10.5 أزواج في اللفة).
 * ===================================================================== */
(function () {
  'use strict';
  const D = window.BioModels21.define, U = window.BioModels22, THREE = window.THREE, S3 = window.BioStage3D;
  const LOW = U.LOW, { abs, min, max, sqrt, hypot, sin, cos, pow, exp, floor, round, PI } = Math;
  const { cl, sst, ell, rc, smin, smax, uni, net, geom, lin, tint, section, framer, mix, ease } = U;

  /* ================= أدوات الفصل ================= */
  const COL = { A: [0x24a03c, 0x07330f], T: [0xd62440, 0x4a0612], G: [0xf2b705, 0x6e4200], C: [0x1c7fe0, 0x062a5c], U: [0xa046d2, 0x33094c],
    s1: [0x4450e0, 0x10134f], s2: [0x10a392, 0x033a34], P: [0xee6c12, 0x5e2002], S: [0xe0bb84, 0x6a4a20], N: [0xffb52e, 0x7a3f04], R: [0xf2477c, 0x5a0a28] };
  const PAIR = { A: 'T', T: 'A', G: 'C', C: 'G' };
  const vcm = (K, glow, o) => U.vc(K, Object.assign({ r: 0.4, m: 0.04, glow: new THREE.Color(glow).multiplyScalar(0.55).getHex() }, o || {}));
  const duo = (hi, lo, p) => { const a = lin(hi), b = lin(lo); return (C, ao) => C.copy(b).lerp(a, cl(0.05 + 1.0 * pow(cl(ao, 0, 1), p || 1.25), 0, 1)); };
  const nouv = g => { g.deleteAttribute('uv'); return g; };
  const seg = (t, a, b) => ease(cl((t - a) / (b - a), 0, 1));
  const l3 = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2] || 0, b[2] || 0, u)];
  const V = (x, y, z) => new THREE.Vector3(x, y, z || 0), QX = a => new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), a), QY = a => new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a), QZ = a => new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a);
  const curve = (p, closed) => new THREE.CatmullRomCurve3(p.map(q => V(q[0], q[1], q[2])), !!closed, 'centripetal');
  function rand(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---- أنابيب متحركة: لكل أنبوب n نقطة محور ونصف قطر ولون، وطرفاه مدوران ---- */
  function tubes(L, o) {
    o = o || {};
    const cp = LOW ? 2 : 3, T = [], I = []; let nv = 0;
    L.forEach(q => { const m = q.m || (LOW ? 6 : 10), nr = q.n + 2 * cp; T.push({ n: q.n, m, nr, o: nv, P: new Float32Array(q.n * 3), R: new Float32Array(q.n), C: new Float32Array(q.n * 3) }); for (let i = 0; i < nr - 1; i++) for (let j = 0; j < m; j++) { const v = nv + i * (m + 1) + j, w = v + m + 1; I.push(v, v + 1, w, w, v + 1, w + 1); } nv += nr * (m + 1); });
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), g = geom(pos, nor, col, I);
    ['position', 'normal', 'color'].forEach(k => { g.attributes[k].usage = THREE.DynamicDrawUsage; });
    const b = o.box || [1, 1, 0.4]; g.boundingBox = new THREE.Box3(V(-b[0], -b[1], -b[2]), V(b[0], b[1], b[2])); g.boundingSphere = new THREE.Sphere(V(0, 0, 0), hypot(b[0], b[1], b[2]) * 1.2);
    return {
      geo: g, T,
      set(k) {
        const t = T[k], { n, m, P, R, C } = t; let ax = 0, ay = 0, az = 1, w = t.o * 3;
        const ring = (x, y, z, r, tx, ty, tz, sl, i) => { const bx = ty * az - tz * ay, by = tz * ax - tx * az, bz = tx * ay - ty * ax, h = 1 / sqrt(1 + sl * sl); for (let j = 0; j <= m; j++) { const a = j / m * 2 * PI, c = cos(a), s = sin(a), nx = ax * c + bx * s, ny = ay * c + by * s, nz = az * c + bz * s; pos[w] = x + nx * r; pos[w + 1] = y + ny * r; pos[w + 2] = z + nz * r; nor[w] = (nx - tx * sl) * h; nor[w + 1] = (ny - ty * sl) * h; nor[w + 2] = (nz - tz * sl) * h; col[w] = C[i * 3]; col[w + 1] = C[i * 3 + 1]; col[w + 2] = C[i * 3 + 2]; w += 3; } };
        for (let i = 0; i < n; i++) {
          const a = max(0, i - 1), b2 = min(n - 1, i + 1); let tx = P[b2 * 3] - P[a * 3], ty = P[b2 * 3 + 1] - P[a * 3 + 1], tz = P[b2 * 3 + 2] - P[a * 3 + 2]; const l = hypot(tx, ty, tz) || 1e-6; tx /= l; ty /= l; tz /= l;
          if (i === 0 && abs(tz) > 0.9) { ax = 1; az = 0; }
          let d = ax * tx + ay * ty + az * tz; ax -= tx * d; ay -= ty * d; az -= tz * d; d = hypot(ax, ay, az) || 1; ax /= d; ay /= d; az /= d;
          const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], r = R[i];
          if (i === 0) for (let c = 0; c < cp; c++) { const u = (c + 0.02) / cp * PI / 2, e = r * cos(u); ring(x - tx * e, y - ty * e, z - tz * e, r * sin(u), tx, ty, tz, cl(cos(u) / max(sin(u), 0.02), 0, 20), 0); }
          ring(x, y, z, r, tx, ty, tz, cl((R[b2] - R[a]) / l, -2, 2), i);
          if (i === n - 1) for (let c = cp - 1; c >= 0; c--) { const u = (c + 0.02) / cp * PI / 2, e = r * cos(u); ring(x + tx * e, y + ty * e, z + tz * e, r * sin(u), tx, ty, tz, -cl(cos(u) / max(sin(u), 0.02), 0, 20), n - 1); }
        }
      },
      off(k) { const t = T[k]; t.P.fill(0); t.R.fill(0); this.set(k); },
      done() { g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.color.needsUpdate = true; }
    };
  }
  /* أنبوب ثابت من دالة: f(t) → [x, y, z, r, C] */
  function still(n, m, f) { const T = tubes([{ n, m }]), t = T.T[0], c = new THREE.Color(); for (let i = 0; i < n; i++) { const q = f(i / (n - 1), c); t.P.set([q[0], q[1], q[2]], i * 3); t.R[i] = q[3]; t.C.set([c.r, c.g, c.b], i * 3); } T.set(0); T.geo.boundingBox = T.geo.boundingSphere = null; return T.geo; }
  /* نسخ قالب واحد مرات كثيرة في هندسة واحدة مع لون لكل نسخة: L = [{ m: Matrix4, c: [فاتح, داكن] }] */
  function stamp(g, L) {
    const p = g.attributes.position.array, n = g.attributes.normal.array, ix = g.index.array, nv = p.length / 3, P = new Float32Array(L.length * nv * 3), N = new Float32Array(P.length), Cc = new Float32Array(P.length), I = new Uint32Array(L.length * ix.length), c = g.attributes.color ? g.attributes.color.array : null;
    L.forEach((q, k) => { const e = q.m.elements, a = lin(q.c[0]), b = lin(q.c[1]), o = k * nv * 3; const s = 1 / hypot(e[0], e[1], e[2]);
      for (let i = 0; i < nv * 3; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2], u = n[i] , v = n[i + 1], w = n[i + 2], h = c ? c[i] : 0.85; P[o + i] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[o + i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[o + i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; N[o + i] = (e[0] * u + e[4] * v + e[8] * w) * s; N[o + i + 1] = (e[1] * u + e[5] * v + e[9] * w) * s; N[o + i + 2] = (e[2] * u + e[6] * v + e[10] * w) * s; Cc[o + i] = mix(b.r, a.r, h); Cc[o + i + 1] = mix(b.g, a.g, h); Cc[o + i + 2] = mix(b.b, a.b, h); }
      for (let i = 0; i < ix.length; i++) I[k * ix.length + i] = ix[i] + k * nv; });
    g.dispose(); return geom(P, N, Cc, I);
  }
  const grey = g => tint(g, (C, ao) => C.setRGB(ao, ao, ao), () => 0.88);
  const M4 = (p, q, s) => new THREE.Matrix4().compose(V(p[0], p[1], p[2]), q || new THREE.Quaternion(), Array.isArray(s) ? V(...s) : V(s || 1, s || 1, s || 1));

  const imesh = (K, g, geo, m, n) => { const im = K.inst(g, geo, m, Array.from({ length: n }, () => ({ p: [0, 0, 0], s: 0.6 }))); im.frustumCulled = false; for (let i = 0; i < n; i++) U.setInst(im, i, [0, 0, 0], null, 1e-4); return im; };
  const trim = im => { const a = im.instanceMatrix.array; let n = 0; for (let i = 0; i < im.instanceMatrix.count; i++) if (hypot(a[i * 16], a[i * 16 + 1], a[i * 16 + 2]) > 2e-3) n = i + 1; im.count = max(1, n); im.visible = n > 0; };
  /* تسميات تتبع موضعها كل إطار وتسكت وحدها */
  function labels(K, B) {
    const L = [];
    return {
      add(part, text, on, x, y, z) {
        const g = new THREE.Group(), c = new THREE.Group(), q = new THREE.OctahedronGeometry(0.004, 0); part.add(g); g.add(c);
        let src = null; part.traverse(o => { if (!src && o.isMesh && !o.userData.calloutLine) src = o; });
        const d = new THREE.Mesh(q, src.material); d.visible = false; d.userData.pin = true; c.add(d); K.lab(c, text, [0, 0, 0], [0.001, 0, 0.6]);
        c.userData.key = part.userData.key; c.userData.mats = []; const e = { g, c, on, at(a, b, f) { g.position.set(a, b, f || 0); return e; } }; if (x !== undefined) e.at(x, y, z); L.push(e); return e;
      },
      tick() { L.forEach(e => { e.c.userData.labelOff = !!(e.on && !e.on()); }); }
    };
  }
  /* مشاهد تتبادل الموضع نفسه، وهندسة المشهد المؤجلة تبنى عند أول ظهور له */
  function scenes(B) {
    const list = []; let now = '';
    return {
      add(p, s) { const g = new THREE.Group(); p.add(g); list.push({ g, s }); return g; },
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
  if (window.BioKSA && window.BioKSA.on) window.BioKSA.on('model:state', s => { const m = S3.state && S3.state.model, f = m && m.root.userData.onActive10; if (f) f(s.activePart || 'all'); });

  /* ---- بروتين: كتل بيضاوية تغطيها نتوءات بحجم الحمض الأميني، ولكل كتلة لونها ---- */
  function lump(q, seed) {
    const R = rand(seed), r = q.r, n = q.n || 46, sr = q.sr || 0.07, c = q.c, core = ell(0, 0, 0, r[0] * 0.88, r[1] * 0.88, r[2] * 0.88), S = new Float64Array(n * 4), far = max(r[0], r[1], r[2]) + sr;
    for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, h = sqrt(1 - y * y), t = i * 2.39996 + 0.6 * (R() - 0.5), k = 0.84 + 0.13 * R(); S.set([h * cos(t) * r[0] * k, y * r[1] * k, h * sin(t) * r[2] * k, sr * (0.75 + 0.6 * R())], i * 4); }
    const cz = cos(q.a || 0), sz = sin(q.a || 0), kk = sr * 0.55;
    return (x, y, z) => {
      x -= c[0]; y -= c[1]; z -= c[2]; const l0 = sqrt(x * x + y * y + z * z); if (l0 > far + 0.2) return l0 - far;
      const u = x * cz + y * sz; y = y * cz - x * sz; x = u; let d = core(x, y, z);
      for (let i = 0; i < S.length; i += 4) { const e = x - S[i], f = y - S[i + 1], g = z - S[i + 2], l = e * e + f * f + g * g, m = d + kk + S[i + 3]; if (m <= 0 || l >= m * m) continue; d = smin(d, sqrt(l) - S[i + 3], kk); }
      return d;
    };
  }
  /* LB: [{ c, r, n, sr, a, col }]، o: { cell, lowK, ao, k, cut(d, x, y, z) } */
  function protein(LB, o) {
    const F = LB.map((q, i) => lump(q, (o.seed || 5) + i * 17)), k = o.k || 0.06, lo = [9, 9, 9], hi = [-9, -9, -9], pal = LB.map(q => q.col.map(lin)), W = new Float32Array(LB.length);
    LB.forEach(q => { const e = max(q.r[0], q.r[1]) + (q.sr || 0.07) + 0.03, ex = q.a ? [e, e, q.r[2] + (q.sr || 0.07) + 0.03] : q.r.map(v => v + (q.sr || 0.07) + 0.03); for (let i = 0; i < 3; i++) { lo[i] = min(lo[i], q.c[i] - ex[i]); hi[i] = max(hi[i], q.c[i] + ex[i]); } });
    const f0 = (x, y, z) => { let d = 9; for (let i = 0; i < F.length; i++) d = smin(d, F[i](x, y, z), k); return d; }, f = o.cut ? (x, y, z) => o.cut(f0(x, y, z), x, y, z) : f0, T = new THREE.Color(), T2 = new THREE.Color();
    const g = net(f, lo, hi, o.cell, (C, ao, x, y, z) => {
      let best = 9, w = 0; T.setRGB(0, 0, 0); T2.setRGB(0, 0, 0); for (let i = 0; i < F.length; i++) { W[i] = F[i](x, y, z); best = min(best, W[i]); }
      for (let i = 0; i < F.length; i++) { const e = exp(-(W[i] - best) / 0.03); w += e; T.add(C.copy(pal[i][0]).multiplyScalar(e)); T2.add(C.copy(pal[i][1]).multiplyScalar(e)); }
      const s = cl(0.05 + 1.02 * pow(cl(ao * 1.06, 0, 1), 1.3), 0, 1), n = 0.5 + 0.5 * sin(x * 9 + 2 * sin(y * 7)) * sin(y * 8 + z * 9); C.copy(T2).lerp(T, s * (0.86 + 0.14 * n)).multiplyScalar(1 / w); if (o.tone) o.tone(C, s, x, y, z);
    }, o.ao || 0.1, o.lowK || 1.55);
    g.userData.f = f; return g;
  }

  /* ---- القواعد النيتروجينية من مواضع الذرات في زوج القواعد القياسي (أنجستروم؛ x نحو الأخدود، y نحو السلسلة) ---- */
  const AT = {
    A: { p: [[-1.291, 4.498], [0.024, 4.897], [0.877, 3.902], [0.071, 2.771], [0.369, 1.398], [-0.668, 0.532], [-1.912, 1.023], [-2.32, 2.29], [-1.267, 3.124]], s: [[4, 1.611, 0.909]], hb: [[1.611, 0.909], [-0.668, 0.532]] },
    G: { p: [[-1.289, 4.551], [0.023, 4.962], [0.87, 3.969], [0.071, 2.833], [0.424, 1.46], [-0.7, 0.641], [-1.999, 1.087], [-2.342, 2.364], [-1.265, 3.177]], s: [[4, 1.554, 0.955], [6, -2.949, 0.139]], hb: [[1.554, 0.955], [-0.7, 0.641], [-2.949, 0.139]] },
    C: { p: [[-1.285, 4.542], [-1.472, 3.158], [-0.391, 2.344], [0.837, 2.868], [1.056, 4.275], [-0.023, 5.068]], s: [[1, -2.628, 2.709], [3, 1.875, 2.027]], hb: [[1.875, 2.027], [-0.391, 2.344], [-2.628, 2.709]] },
    T: { p: [[-1.284, 4.5], [-1.462, 3.135], [-0.298, 2.407], [0.994, 2.897], [1.106, 4.338], [-0.024, 5.057]], s: [[1, -2.562, 2.608], [3, 1.944, 2.119], [4, 2.466, 4.961]], hb: [[1.944, 2.119], [-0.298, 2.407]] }
  };
  AT.U = { p: AT.T.p, s: AT.T.s.slice(0, 2), hb: AT.T.hb };
  const RINGS = { A: [[0, 1, 2, 3, 8], [3, 4, 5, 6, 7, 8]], C: [[0, 1, 2, 3, 4, 5]] }; RINGS.G = RINGS.A; RINGS.T = RINGS.U = RINGS.C;
  const mid = L => [L.reduce((s, p) => s + p[0], 0) / L.length, L.reduce((s, p) => s + p[1], 0) / L.length];
  /* مركز القاعدة (لوضع الحرف) */
  const BC = {}; Object.keys(AT).forEach(k => { BC[k] = mid(RINGS[k][RINGS[k].length - 1].map(i => AT[k].p[i])); });
  /* قاعدة السلسلة الأولى: x المحلي = -y، z المحلي = -x، والسمك على y */
  function baseGeo(k, s, cell, lowK, open) {
    const a = AT[k], P = p => [-p[1] * s, 0, -p[0] * s], f = [], c1 = [-2.48, 5.37], bond = (p, q, r) => f.push(rc(P(p), P(q), r * s, r * s, [1, 1, 1]));
    RINGS[k].forEach(R => { R.forEach((i, j) => bond(a.p[i], a.p[R[(j + 1) % R.length]], open ? 0.5 : 0.6)); const c = mid(R.map(i => a.p[i])), q = P(c), rr = (R.length > 5 ? 1.2 : 1.0) * s; if (!open) f.push(ell(q[0], 0, q[2], rr, 0.42 * s, rr)); });
    a.s.forEach(q => { bond(a.p[q[0]], [q[1], q[2]], 0.5); const p = P([q[1], q[2]]); f.push(ell(p[0], 0, p[2], 0.72 * s, 0.68 * s, 0.72 * s)); }); bond(a.p[0], c1, 0.46);
    return net(uni((open ? 0.22 : 0.35) * s, ...f), [-6.3 * s, -0.9 * s, -3.6 * s], [0.75 * s, 0.9 * s, 4 * s], cell, duo(COL[k][0], COL[k][1]), 0.8 * s, lowK || 1.6);
  }
  /* السكر: حلقة خماسية في المستوى x-y */
  function sugarGeo(s, cell, lowK, open) {
    const f = [], p = i => { const a = i / 5 * 2 * PI; return [cos(a) * 1.3 * s, sin(a) * 1.3 * s, (i % 2 ? 0.16 : -0.16) * s]; };
    for (let i = 0; i < 5; i++) f.push(rc(p(i), p((i + 1) % 5), 0.56 * s, 0.56 * s)); if (!open) f.push(ell(0, 0, 0, 1.1 * s, 1.1 * s, 0.36 * s));
    return net(uni(0.3 * s, ...f), [-2 * s, -2 * s, -0.95 * s], [2 * s, 2 * s, 0.95 * s], cell, duo(COL.S[0], COL.S[1]), 0.8 * s, lowK || 1.6);
  }
  /* الفوسفات: ذرة مركزية تحيط بها ذرات أكسجين مندمجة */
  function phosGeo(s, cell, lowK) { const T = [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]].map(q => ell(q[0] * 0.6 * s, q[1] * 0.6 * s, q[2] * 0.6 * s, 0.86 * s, 0.86 * s, 0.86 * s)); return net(uni(0.9 * s, ell(0, 0, 0, 1.3 * s, 1.3 * s, 1.3 * s), ...T), [-1.9 * s, -1.9 * s, -1.9 * s], [1.9 * s, 1.9 * s, 1.9 * s], cell, duo(COL.P[0], COL.P[1]), 0.8 * s, lowK || 1.6); }

  /* ---- حروف القواعد: خطوط أنبوبية؛ الارتفاع 1 والمركز عند الأصل ---- */
  const GLY = { A: [[[-0.36, -0.5], [0, 0.5], [0.36, -0.5]], [[-0.23, -0.14], [0.23, -0.14]]], T: [[[-0.36, 0.5], [0.36, 0.5]], [[0, 0.5], [0, -0.5]]], U: [[[-0.32, 0.5], [-0.32, -0.16], [-0.17, -0.45], [0.17, -0.45], [0.32, -0.16], [0.32, 0.5]]],
    C: [[[0.33, 0.3], [0.08, 0.5], [-0.24, 0.36], [-0.36, 0], [-0.24, -0.36], [0.08, -0.5], [0.33, -0.3]]], G: [[[0.33, 0.32], [0.08, 0.5], [-0.24, 0.36], [-0.36, 0], [-0.24, -0.36], [0.08, -0.5], [0.33, -0.36], [0.35, -0.04], [0.1, -0.04]]] };
  const LT = (h, r, col) => { const o = {}; return k => o[k] || (o[k] = (() => { const G = []; GLY[k].forEach(l => { const p = l.map(q => V(q[0] * h, q[1] * h, 0)), c = k === 'A' || l.length < 3 ? null : new THREE.CatmullRomCurve3(p, false, 'centripetal'), run = (a, n) => { G.push(nouv(new THREE.TubeGeometry(a, n, r, LOW ? 5 : 7))); }; if (c) run(c, LOW ? 10 : 18); else for (let i = 0; i + 1 < p.length; i++) run(new THREE.LineCurve3(p[i], p[i + 1]), 1); (c ? [p[0], p[p.length - 1]] : p).forEach(q => G.push(nouv(U.moved(new THREE.SphereGeometry(r, LOW ? 5 : 7, LOW ? 4 : 6), [q.x, q.y, 0])))); }); return tint(U.merge(G), C => C.copy(lin(col === undefined ? 0xffffff : col))); })()); };

  /* ---- حلزون مزدوج ثابت على منحنى: P(u) بالطول القوسي، مع سلسلتين وقواعد نصفية ملونة ----
   * o: { R, rise, tw, seq, c1, c2, rb, ph, m, spn } */
  function duplex(pts, o) {
    const cu = curve(pts), L = cu.getLength(), N = floor(L / o.rise), n = N * (o.spn || (LOW ? 2 : 3)) + 1; cu.arcLengthDivisions = 400; cu.updateArcLengths();
    const FR = [], T = V(), A = V(0, 0, 1), W = V(); for (let i = 0; i < n; i++) { const u = i / (n - 1), p = cu.getPointAt(u); cu.getTangentAt(u, T); if (!i && abs(T.z) > 0.9) A.set(1, 0, 0); A.addScaledVector(T, -A.dot(T)).normalize(); W.crossVectors(T, A); FR.push({ p, a: A.clone(), b: W.clone(), t: T.clone() }); }
    const at = (k, off, r) => { const x = cl(k / N * (n - 1), 0, n - 1), i = min(n - 2, floor(x)), f = x - i, A0 = FR[i], A1 = FR[i + 1], th = k * o.tw + (o.ph || 0) + off, c = cos(th) * r, s = sin(th) * r; return [0, 1, 2].map(j => { const e = 'xyz'[j]; return mix(A0.p[e] + A0.a[e] * c + A0.b[e] * s, A1.p[e] + A1.a[e] * c + A1.b[e] * s, f); }); };
    const HB = 1.25, bb = (off, col) => { const c = duo(col[0], col[1]); return still(n, o.m || (LOW ? 5 : 8), (t, C) => { const k = t * N, w = 0.5 + 0.5 * cos(2 * PI * (k - 0.5)), p = at(k, off, o.R * (0.95 + 0.05 * w)); c(C, 0.72 + 0.28 * w); if (o.zone) o.zone(C, k, N); return [p[0], p[1], p[2], (o.rb || o.R * 0.2) * (0.84 + 0.3 * w)]; }); };
    const list = [], q = new THREE.Quaternion(), mm = new THREE.Matrix4(), rod = grey(nouv(new THREE.SphereGeometry(1, LOW ? 6 : 9, LOW ? 4 : 6)));
    for (let k = 0; k < N; k++) { const b = o.seq[k % o.seq.length], p1 = at(k + 0.5, -HB, o.R * 0.86), p2 = at(k + 0.5, HB, o.R * 0.86), sp = 'AG'.indexOf(b) >= 0 ? 0.56 : 0.42, c = l3(p1, p2, sp), t = FR[min(n - 1, round((k + 0.5) / N * (n - 1)))].t; [[p1, c, b], [p2, c, PAIR[b]]].forEach(e => { const d = V(e[1][0] - e[0][0], e[1][1] - e[0][1], e[1][2] - e[0][2]), l = d.length(); d.normalize(); const z = V().crossVectors(d, t).normalize(), y = V().crossVectors(z, d); q.setFromRotationMatrix(mm.makeBasis(d, y, z)); list.push({ m: M4(l3(e[0], e[1], 0.5), q, [l * 0.54, o.rise * 0.36, o.R * 0.2]), c: o.bc ? o.bc(e[2], k, N) : COL[e[2]] }); }); }
    return { a: bb(-HB, o.c1 || COL.s1), b: bb(HB, o.c2 || COL.s2), bases: stamp(rod, list), at, N, L, FR };
  }

  /* =================================================================
   * 10-1 المادة الوراثية: DNA (ص 266–273)
   * ================================================================= */
  const AQ = 0.062, TW = 2 * PI / 10.5, SEQ1 = 'CTAGATCGACTGCATGC', NP = 17, LAD = 0.44;
  const EX1 = { order: [], axis: [0, 1, 0], gap: 0.03, fixed: ['A', 'T', 'G', 'C', 'hbond', 'histone', 'nucleosome', 'fibre', 'chromosome', 'centromere'], out: { strand1: [-1, 0, 0], strand2: [1, 0, 0], sugar: [-1, 0, 0], phos: [1, 0, 0] } };
  D('b22_10_1', {
    name: 'جزيء DNA الحلزوني المزدوج', chapter: 10, lesson: '10-1', sourcePage: 270, explode: EX1,
    alt: 'مجسم لجزيء DNA الحلزوني المزدوج: سلسلتان خارجيتان من السكر والفوسفات ملتفتان إحداهما حول الأخرى باتجاهين متعاكسين، وبينهما أزواج القواعد الملونة، الأدينين مع الثايمين برابطتين هيدروجينيتين والجوانين مع السايتوسين بثلاث، ثم خطوات تبين النيوكليوتيد والسلم المبسوط والتفاف DNA حول الهستونات حتى الكروموسوم.'
  }, (K, B) => {
    const sc = scenes(B), HX = ['helix'];
    const s1 = K.part(B, 'strand1', 'السلسلة الأولى', 272, 'سلسلة من النيوكليوتيدات تترتب من 5′ إلى 3′، وهي متممة للسلسلة الأخرى.', [-1, 0, 0], 0.4), s2 = K.part(B, 'strand2', 'السلسلة الثانية', 272, 'تترتب موازية للأولى في الاتجاه المعاكس، من 3′ إلى 5′، ويسمى ذلك التوازي المتعاكس.', [1, 0, 0], 0.4);
    const su = K.part(B, 'sugar', 'السكر المنقوص الأكسجين', 269, 'سكر خماسي الكربون، يشكل بالتبادل مع الفوسفات حاجز الحماية في السلم.', [0, 1, 0], 0.4), ph = K.part(B, 'phos', 'مجموعة الفوسفات', 269, 'تحمل شحنة سالبة، وتتبادل مع السكر في السلسلتين الخارجيتين.', [0, -1, 0], 0.4);
    const pA = K.part(B, 'A', 'الأدينين A', 270, 'من البيورينات ثنائية الحلقات، ويرتبط مع الثايمين برابطتين هيدروجينيتين.', [0, 0, 1], 0.4), pT = K.part(B, 'T', 'الثايمين T', 270, 'من البيريميدينات أحادية الحلقة، ويرتبط مع الأدينين.', [0, 0, 1], 0.4), pG = K.part(B, 'G', 'الجوانين G', 270, 'من البيورينات ثنائية الحلقات، ويرتبط مع السايتوسين بثلاث روابط هيدروجينية.', [0, 0, 1], 0.4), pC = K.part(B, 'C', 'السايتوسين C', 270, 'من البيريميدينات أحادية الحلقة، ويرتبط مع الجوانين.', [0, 0, 1], 0.4);
    const hb = K.part(B, 'hbond', 'الروابط الهيدروجينية', 270, 'ثلاث روابط بين السايتوسين والجوانين، ورابطتان بين الثايمين والأدينين.', [0, 0, 1], 0.4);
    const hi = K.part(B, 'histone', 'الهستونات', 273, 'بروتينات موجبة الشحنة تشبه الخرز، تجذب DNA السالب الشحنة فيلتف حولها.', [0, 0, 1], 0.4), nu = K.part(B, 'nucleosome', 'الجسيم النووي (نيوكليوسوم)', 273, 'يتكون من DNA ملتف حول الهستونات.', [0, 0, 1], 0.4), fi = K.part(B, 'fibre', 'الليف الكروماتيني', 273, 'تتجمع النيوكليوسومات معا لتكون أليافا كروماتينية.', [0, 0, 1], 0.4), kr = K.part(B, 'chromosome', 'الكروموسوم', 273, 'تركيب من DNA يتكون من التفاف ألياف الكروماتين بعضها على بعض، ويكون واضحا في الطور الاستوائي.', [0, 0, 1], 0.4), cn = K.part(B, 'centromere', 'السنترومير', 273, 'موضع يظهر على الكروموسوم في الشكل 10-9 بين الكروماتيدين.', [0, 0, 1], 0.4);

    /* ---- الجزيء نفسه: يلتف وينبسط سلما في الخطوات ---- */
    const BP = { A: pA, T: pT, G: pG, C: pC }, cell = 0.03, RN = LOW ? 5 : 8, nR = NP * RN + 1, TB = [s1, s2].map(() => tubes([{ n: nR, m: LOW ? 7 : 12 }], { box: [0.86, 1.68, 0.62] }));
    const iB = {}, iL = {}, letter = LT(0.115, 0.0125);
    const GLOW = { A: 0x1c5a28, T: 0x6a1c26, G: 0x6a500c, C: 0x164a78 };
    [s1, s2].forEach((p, i) => { K.add(sc.add(p, HX), TB[i].geo, vcm(K, i ? 0x0d5a52 : 0x2b328c, { r: 0.34 })).frustumCulled = false; });
    const iS = imesh(K, sc.add(su, HX), sugarGeo(AQ, 0.031, 1.35), vcm(K, 0x6a5a38, { r: 0.4 }), NP * 2), iP = imesh(K, sc.add(ph, HX), phosGeo(AQ, 0.036, 1.35), vcm(K, 0x743208, { r: 0.34 }), NP * 2 + 2);
    'ATGC'.split('').forEach(k => { const g = sc.add(BP[k], HX), m = vcm(K, GLOW[k], { r: 0.36 }); iB[k] = imesh(K, g, baseGeo(k, AQ, cell, 1.3), m, NP); iL[k] = imesh(K, g, letter(k), m, NP); iL[k].userData.noOcclude = true; });
    const dash = (() => { const G = []; for (let i = 0; i < 3; i++) G.push(nouv(U.moved(new THREE.SphereGeometry(0.0145, LOW ? 6 : 9, LOW ? 5 : 7), [(i - 1) * 0.052, 0, 0]))); return tint(U.merge(G), C => C.copy(lin(0xdffcff))); })(), iH = imesh(K, sc.add(hb, HX), dash, vcm(K, 0x8fd8e6, { r: 0.3 }), NP * 3); iH.userData.noOcclude = true;
    const Y = V(0, 1, 0), Q1 = QZ(PI), CA = [duo(COL.s1[0], COL.s1[1]), duo(COL.s2[0], COL.s2[1])], tc = new THREE.Color();
    const ld = {}, KS = ['A', 'T', 'G', 'C'];
    /* موضع نقطة محلية (x, z نحو الأخدود الصغير، y) عند الزوج c؛ h: 0 حلزون و1 سلم منبسط */
    const place = (c, h, spin) => { const th = c * TW * (1 - h) + spin * (1 - h), y = c * mix(0.201, LAD, h), a = h * PI / 2, ct = cos(th), st = sin(th), sa = sin(a), ca = cos(a); return (x, z, yy) => { const z1 = z * ca, y1 = y - z * sa + (yy || 0); return [x * ct + z1 * st, y1, -x * st + z1 * ct]; }; };
    const SPIN = t => 0.35 + 0.55 * sin(t * 0.32), VISN = 3.6;
    let SP0 = 0.35, HH = 0;
    const helixPose = (h, t) => {
      const spin = SPIN(t), n = { A: 0, T: 0, G: 0, C: 0 }; let ns = 0, np = 0, nh = 0; const cm = mix(NP / 2 - 0.02, 3.5, h), ls = sst(0.75, 1, h); SP0 = spin; HH = h;
      [0, 1].forEach(s => { const T = TB[s].T[0], sg = s ? 1 : -1; for (let i = 0; i < nR; i++) { const c = mix(-cm, cm, i / (nR - 1)), w = 0.5 + 0.5 * cos(2 * PI * (c - 0.5)), p = place(c, h, spin)(sg * AQ * (8.55 + 0.6 * w), AQ * (2.7 + 0.2 * w)); T.P.set(p, i * 3); T.R[i] = AQ * (1.12 + 0.1 * w); CA[s](tc, 0.8 + 0.16 * w); T.C.set([tc.r, tc.g, tc.b], i * 3); } TB[s].set(0); TB[s].done(); });
      for (let k = 0; k < NP; k++) {
        const c = k - (NP - 1) / 2, vis = abs(c) < VISN ? 1 : 1 - sst(0.02, 0.35, h), b = SEQ1[k], P = place(c, h, spin), q0 = QY(c * TW * (1 - h) + spin * (1 - h)), qb = q0.clone().multiply(QX(h * PI / 2)), v = max(vis, 1e-4);
        [[b, 0], [PAIR[b], 1]].forEach(e => {
          const s = e[1], sg = s ? 1 : -1, i = n[e[0]]++; U.setInst(iB[e[0]], i, P(0, 0), s ? qb.clone().multiply(Q1) : qb, v);
          U.setInst(iS, ns++, P(sg * 6.95 * AQ, 2.62 * AQ), s ? q0.clone().multiply(Q1) : q0, v);
          const m = BC[e[0]], lp = P(sg * m[1] * AQ, -m[0] * AQ); lp[2] += 0.055; U.setInst(iL[e[0]], i, lp, null, max(ls * vis, 1e-4));
        });
        const a = AT[b].hb, d = AT[PAIR[b]].hb; a.forEach((p, i) => { const g = P((d[i][1] - p[1]) / 2 * AQ, -(p[0] + d[i][0]) / 2 * AQ); U.setInst(iH, nh++, g, qb, v); });
      }
      for (let k = 0; k <= NP; k++) { const c = k - NP / 2, vis = abs(c) < VISN ? 1 : 1 - sst(0.02, 0.35, h); [0, 1].forEach(s => { if ((s ? 0 : NP) === k && h < 0.5) return; if (h >= 0.5 && abs(c - (s ? -3.5 : 3.5)) < 0.1) return; const sg = s ? 1 : -1; U.setInst(iP, np++, place(c, h, spin)(sg * 9.2 * AQ, 2.9 * AQ), QY(c * 1.3), max(vis, 1e-4)); }); }
      while (nh < NP * 3) U.setInst(iH, nh++, [0, 0, 0], null, 1e-4); while (np < NP * 2 + 2) U.setInst(iP, np++, [0, 0, 0], null, 1e-4);
      KS.forEach(k => { for (let i = n[k]; i < NP; i++) { U.setInst(iB[k], i, [0, 0, 0], null, 1e-4); U.setInst(iL[k], i, [0, 0, 0], null, 1e-4); } trim(iB[k]); trim(iL[k]); }); [iH, iP, iS].forEach(trim);
    };
    /* أسهم الاتجاه من 5′ إلى 3′ تنزلق على السلسلتين في خطوة التوازي المتعاكس */
    const arr = tint(nouv(U.merge([U.moved(new THREE.ConeGeometry(0.052, 0.12, LOW ? 8 : 14), [0, 0.1, 0]), U.moved(new THREE.CylinderGeometry(0.02, 0.02, 0.14, LOW ? 6 : 10), [0, -0.02, 0])])), C => C.copy(lin(0xfff2b0))), iR = [s1, s2].map(p => { const im = imesh(K, sc.add(p, HX), arr, p.children[0].children[0].material, 6); im.userData.noOcclude = true; return im; });
    const arrows = (on, t) => iR.forEach((im, s) => { for (let i = 0; i < 6; i++) { const u = (i / 6 + (s ? 1 - t * 0.09 % 1 : t * 0.09 % 1)) % 1, c = mix(-3.4, 3.4, u), p = place(c, HH, SP0)((s ? 1 : -1) * 10.9 * AQ, 2.7 * AQ); U.setInst(im, i, p, s ? QZ(PI) : null, on ? max(1e-4, sst(0, 0.1, u) * sst(1, 0.9, u)) : 1e-4); } trim(im); });

    /* ---- النيوكليوتيد مفردا ثم القواعد الأربع ---- */
    const NU = ['nuc'], jB = {}, jL = {}, fine = LOW ? 0.036 : 0.019, NS = imesh(K, sc.add(su, NU), defer(() => sugarGeo(AQ, fine, 1, true)), iS.material, 4), NF = imesh(K, sc.add(ph, NU), defer(() => phosGeo(AQ, fine * 1.15, 1)), iP.material, 4), link = still(14, LOW ? 8 : 18, (t, C) => { duo(COL.s1[0], COL.s1[1])(C, 0.9); const p = l3([-8.6, -2.7], [-9.1, -5.6], t); return [p[0] * AQ, p[1] * AQ - 0.02, 0, AQ * 0.95]; }), NB = imesh(K, sc.add(s1, NU), link, vcm(K, 0x2b328c, { r: 0.34 }), 4);
    KS.forEach(k => { const g = sc.add(BP[k], NU); jB[k] = imesh(K, g, defer(() => baseGeo(k, AQ, fine, 1, true)), iB[k].material, 1); jL[k] = imesh(K, g, iL[k].geometry, iL[k].material, 1); jL[k].userData.noOcclude = true; });
    const NC = [-0.33, -0.14], NG = { A: [-0.05, 0.86], G: [-0.05, -0.76], T: [1.4, 0.86], C: [1.4, -0.76] }, NW = {};
    const nucPose = (e, t) => KS.forEach((k, i) => {
      const s = i ? 2.2 * seg(e, 0.4 + i * 0.25, 1.4 + i * 0.25) : mix(3.3, 2.2, seg(e, 0, 1.2)), g = l3([-0.12, 0.1], [NG[k][0] - 0.65, NG[k][1]], i ? 1 : seg(e, 0, 1.2)), q = QY(0.22 * sin(t * 0.5 + i)), sq = max(s, 1e-4);
      const at = (x, y, z) => { const v = V((x - NC[0]) * sq, (y - NC[1]) * sq, (z || 0) * sq).applyQuaternion(q); return [g[0] + v.x, g[1] + v.y, v.z]; }; NW[k] = at;
      U.setInst(jB[k], 0, at(0, 0), q.clone().multiply(QX(PI / 2)), sq); U.setInst(NS, i, at(-6.95 * AQ, -2.62 * AQ), q, sq); U.setInst(NF, i, at(-9.2 * AQ, -6.4 * AQ), q, sq); U.setInst(NB, i, at(0, 0), q, sq); const m = BC[k]; U.setInst(jL[k], 0, at(-m[1] * AQ, m[0] * AQ, 0.045), q, sq); [jB[k], jL[k]].forEach(trim); if (i === 3) [NS, NF, NB].forEach(trim);
    });

    /* ---- الجسيم النووي: 1.65 لفة يسارية من DNA حول ثمانية هستونات ---- */
    const NM = ['nuc8'], WR = 0.86, wrap = (() => { const P = [], A0 = 1.65 * PI; for (let i = 0; i <= 40; i++) { const a = mix(-A0, A0, i / 40); P.push([-sin(a) * WR, a / (2 * PI) * 0.5, cos(a) * WR]); } const e = (sg) => { const a = sg * A0, x = -sin(a) * WR, z = cos(a) * WR, tx = -cos(a) * sg, tz = -sin(a) * sg, y = a / (2 * PI) * 0.5; return [0.3, 0.62, 0.95, 1.3].map((d, i) => [x + tx * d * 0.95 + x * 0.05 * i, y + sg * 0.04 * i, z + tz * d + z * 0.12 * i]); }; return [...e(-1).reverse(), ...P, ...e(1)]; })();
    const NQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.92, 0, 0.0)), nd = sc.add(nu, NM), nh = sc.add(hi, NM); [nd, nh].forEach(g => { g.quaternion.copy(NQ); });
    let WD = null; const wd = () => WD || (WD = duplex(wrap, { R: 0.205, rise: 0.0714, tw: TW, seq: 'GATCCTAGGCATTCGA', rb: 0.05 }));
    const mDn = vcm(K, 0x2b328c, { r: 0.36 }); K.add(nd, defer(() => wd().a), mDn); K.add(nd, defer(() => wd().b), mDn); K.add(nd, defer(() => wd().bases), vcm(K, 0x4a4a4a, { r: 0.4 }));
    const HC = [[0xb07ad6, 0x32104c], [0xd070b0, 0x4a0f38], [0x8a74dc, 0x20124f], [0xdc8a9c, 0x561a2c]], hist = defer(() => { const LB = []; for (let i = 0; i < 8; i++) { const a = -i / 8 * 2 * PI * 1.0 + 0.4, y = i % 2 ? 0.17 : -0.17; LB.push({ c: [-sin(a) * 0.36, y, cos(a) * 0.36], r: [0.27, 0.25, 0.27], n: LOW ? 22 : 34, sr: 0.075, col: HC[i % 4] }); } LB.push({ c: [0, 0, 0], r: [0.24, 0.3, 0.24], n: 20, sr: 0.07, col: HC[0] }); return protein(LB, { cell: 0.042, lowK: 1.6, ao: 0.1, k: 0.05 }); });
    K.add(nh, hist, vcm(K, 0x4a2466, { r: 0.4 }));

    /* ---- الليف الكروماتيني: نيوكليوسومات على خيط تتجمع في ليف ---- */
    const FB = ['fib'], NF2 = LOW ? 26 : 30, mini = defer(() => { const w = []; for (let i = 0; i <= 30; i++) { const a = mix(-1.65 * PI, 1.65 * PI, i / 30); w.push([-sin(a), a / (2 * PI) * 0.62, cos(a)]); } return still(LOW ? 40 : 90, LOW ? 5 : 8, (t, C) => { const p = curveAt(w, t), u = 0.5 + 0.5 * sin(t * 150); duo(0x4a62f0, 0x0d1550)(C, 0.6 + 0.4 * u); return [p[0], p[1], p[2], 0.23 + 0.03 * u]; }); });
    const curveAt = (() => { let k = null, c = null; return (w, t) => { if (k !== w) { k = w; c = curve(w); } const p = c.getPoint(t); return [p.x, p.y, p.z]; }; })();
    const core = defer(() => { const g = nouv(new THREE.SphereGeometry(1, LOW ? 14 : 24, LOW ? 9 : 16)), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.05 * sin(x * 7 + 1) * sin(z * 6 + y * 5); p.setXYZ(i, x * 0.9 * n, y * 0.72, z * 0.9 * n); } g.computeVertexNormals(); return tint(g, duo(0xc774d0, 0x3c1050), (x, y, z) => 0.62 + 0.3 * sin(x * 7 + 1) * sin(z * 6 + y * 5)); });
    const iN = imesh(K, sc.add(nu, FB), mini, vcm(K, 0x2b328c, { r: 0.36 }), NF2), iO = imesh(K, sc.add(hi, FB), core, vcm(K, 0x4a2466, { r: 0.42 }), NF2), LK = tubes([{ n: (NF2 + 1) * (LOW ? 6 : 10), m: LOW ? 5 : 8 }], { box: [1, 1.7, 0.6] }); K.add(sc.add(fi, FB), LK.geo, vcm(K, 0x2b328c, { r: 0.36 })).frustumCulled = false;
    const FC = []; const fibPose = (e, t) => {
      const RB = 0.165; FC.length = 0;
      for (let i = 0; i < NF2; i++) {
        const u = i / (NF2 - 1), q = seg(e, 0.4 + (1 - u) * 2.6, 1.5 + (1 - u) * 2.6) * sst(NF2 - 7.5, NF2 - 10.5, i), a = i / 6.2 * 2 * PI + 0.12 * sin(t * 0.5), so = [cos(a) * 0.33, -1.45 + i * 0.068, sin(a) * 0.33];
        const w = i - NF2 + 1, sx = 0.62 * sin(i * 0.82 + 0.6), st = [sx + 0.03 * sin(t + i), mix(-1.55, 1.6, u) + 0.02 * sin(t * 0.8 + i * 2), 0.2 * cos(i * 1.6)]; void w;
        const p = l3(st, so, q), out = V(cos(a), 0, sin(a)), ax = V(0.5 * sin(i * 2.1), 0.75, 0.75).normalize(), tan = V(-sin(a), 0.12, cos(a)).normalize().lerp(ax, 1 - q).normalize(), qt = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), tan); void out;
        U.setInst(iN, i, p, qt, RB); U.setInst(iO, i, p, qt, RB); FC.push(p);
      }
      const T = LK.T[0], ext = [[FC[0][0] - 0.3, FC[0][1] - 0.3, 0], ...FC, [FC[NF2 - 1][0] - 0.35, FC[NF2 - 1][1] + 0.18, 0]], cu = curve(ext); for (let i = 0; i < T.n; i++) { const p = cu.getPoint(i / (T.n - 1)), w = 0.5 + 0.5 * sin(i * 1.6); T.P.set([p.x, p.y, p.z], i * 3); T.R[i] = 0.036 + 0.005 * w; duo(0x4a62f0, 0x0d1550)(tc, 0.7 + 0.3 * w); T.C.set([tc.r, tc.g, tc.b], i * 3); } LK.set(0); LK.done();
    };

    /* ---- الكروموسوم في الطور الاستوائي: ليف شديد الالتواء، وطرف منه مفكوك تظهر فيه النيوكليوسومات ---- */
    const CR = ['chr'], ARM = (s, y) => { const a = y < 0 ? y / 1.35 : y / 1.05; return [s * (0.215 + 0.3 * pow(abs(a), 1.5)), y, 0.03 * s * sin(y * 3)]; }, TAIL = [[0.62, -1.42, 0.05], [0.82, -1.5, 0.08], [0.98, -1.34, 0.1], [0.9, -1.05, 0.12], [1.02, -0.78, 0.1], [1.2, -0.6, 0.06], [1.12, -0.3, 0.05], [1.0, -0.05, 0.08], [1.14, 0.2, 0.05], [1.3, 0.42, 0.02]];
    K.add(sc.add(kr, CR), defer(() => {
      const G = []; [-1, 1].forEach(s => {
        const tl = s > 0 ? 0.13 : 0, NT = LOW ? 24 : 27, n = LOW ? NT * 10 : NT * 22, c1 = duo(s > 0 ? 0xb052cc : 0x7f55dc, s > 0 ? 0x32083f : 0x1c0a4c, 1.1);
        const co = still(n, LOW ? 6 : 9, (t, C) => { const u = t, y = mix(1.05, -1.35, u), a = u * NT * 2 * PI * s, p = ARM(s, y), en = sqrt(cl(min((1.05 - y) / 0.22, (y + 1.35) / 0.22), 0.0, 1)), w = (1 - 0.42 * exp(-pow(y / 0.13, 2))) * en, wob = 1 + 0.09 * sin(a * 0.37 + 2) + 0.05 * sin(a * 2.3), r = 0.165 * w * wob, bu = 0.5 + 0.5 * sin(a * 3.55 + sin(a * 0.7)); c1(C, cl(0.5 + 0.38 * bu + 0.12 * sin(a * 0.31), 0, 1)); return [p[0] + cos(a) * r, y + 0.028 * sin(a * 1.27 + 1), p[2] + sin(a) * r, 0.062 * (0.9 + 0.22 * bu) * mix(0.75, 1, w)]; });
        const inn = still(24, 8, (t, C) => { const y = mix(0.93, -1.23, t), p = ARM(s, y), e = sqrt(cl(min((1.03 - y) / 0.22, (y + 1.33) / 0.22), 0, 1)); c1(C, 0.3); return [p[0], y, p[2], 0.165 * e * (1 - 0.42 * exp(-pow(y / 0.13, 2)))]; }); G.push(co, inn); void tl;
      });
      const tc2 = curve(TAIL), c = duo(0xb052cc, 0x32083f, 1.1); G.push(still(LOW ? 70 : 150, LOW ? 6 : 9, (t, C) => { const p = tc2.getPoint(t * 0.55), a = t * 60, r = 0.03 * (1 - 0.5 * t); c(C, 0.55 + 0.4 * (0.5 + 0.5 * sin(a * 2.1))); return [p.x + cos(a) * r, p.y + sin(a) * r * 0.6, p.z + sin(a) * r, mix(0.055, 0.032, t) * (0.9 + 0.2 * sin(a * 2.1))]; }));
      return U.merge(G);
    }), vcm(K, 0x43206a, { r: 0.42 }));
    const TB2 = [0.52, 0.59, 0.66, 0.73, 0.8, 0.87, 0.94], gt = sc.add(nu, CR); K.add(gt, defer(() => { const c2 = curve(TAIL), g = grey(nouv(new THREE.SphereGeometry(1, LOW ? 10 : 16, LOW ? 7 : 12))), L = TB2.map((t, i) => { const p = c2.getPoint(t); return { m: M4([p.x, p.y, p.z], new THREE.Quaternion().setFromEuler(new THREE.Euler(0.8 + i, i * 0.7, 0)), [0.062, 0.044, 0.062]), c: [0xd77ad0, 0x48104a] }; }), dn = still(LOW ? 40 : 90, LOW ? 5 : 7, (t, C) => { const p = c2.getPoint(0.5 + 0.5 * t); duo(COL.s1[0], COL.s1[1])(C, 0.75 + 0.25 * sin(t * 90)); return [p.x, p.y, p.z, 0.013]; }); return U.merge([stamp(g, L), dn]); }), vcm(K, 0x4a2466, { r: 0.4 }));
    K.add(sc.add(cn, CR), defer(() => { const g = net(uni(0.1, ell(-0.215, 0, 0, 0.135, 0.105, 0.135), ell(0.215, 0, 0, 0.135, 0.105, 0.135), rc([-0.2, 0, 0], [0.2, 0, 0], 0.07, 0.07)), [-0.42, -0.2, -0.22], [0.42, 0.2, 0.22], 0.03, duo(0xf0a52a, 0x5e3204), 0.06, 1.5); return g; }), vcm(K, 0x6a4a14, { r: 0.42 }));

    /* ================= التسميات ================= */
    let step = -1; const L = labels(K, B), now = s => () => sc.now === s, IN = (...s) => () => s.indexOf(step) >= 0;
    const hero = () => step < 0 && sc.now === 'helix', LB = [];
    const track = (part, text, on, f) => { const e = L.add(part, text, on); LB.push([e, f]); return e; };
    const best = (k, ys) => { let b = 0, bz = -9, sd = 0; for (let i = 1; i < NP - 1; i++) [0, 1].forEach(s => { const q = s ? PAIR[SEQ1[i]] : SEQ1[i], c = i - 8; if (q !== k || c < ys[0] || c > ys[1]) return; const p = place(c, 0, 0.35)((s ? 1 : -1) * 0.26, 0.1); if (p[2] > bz) { bz = p[2]; b = c; sd = s; } }); return [b, sd]; };
    [['T', [2, 8]], ['C', [4, 8]], ['A', [-3, 1]], ['G', [-8, -3]]].forEach(q => { const b = best(q[0], q[1]); track(BP[q[0]], { A: 'الأدينين A', T: 'الثايمين T', G: 'الجوانين G', C: 'السايتوسين C' }[q[0]], hero, () => place(b[0], HH, SP0)((b[1] ? 1 : -1) * 0.26, 0.17)); });
    const front = (s, y0, y1, off) => { let b = 0, bz = -9; for (let c = y0; c <= y1; c += 1) { const p = place(c + off, 0, 0.35)((s ? 1 : -1) * 0.56, 0.18); if (p[2] > bz) { bz = p[2]; b = c + off; } } return b; };
    const cS1 = front(0, -8, 8, 0.2), cS2 = front(1, -8, 8, 0.2), cP = front(1, -8, 8, 0.5) - 1, cSu = front(0, -8, 8, 0) + 1;
    track(s1, 'السلسلة الأولى', hero, () => place(cS1, HH, SP0)(-0.58, 0.2)); track(s2, 'السلسلة الثانية', hero, () => place(cS2, HH, SP0)(0.58, 0.2)); track(ph, 'الفوسفات', hero, () => place(cP, HH, SP0)(0.62, 0.22)); track(su, 'السكر', hero, () => place(cSu, HH, SP0)(-0.45, 0.2));
    /* النيوكليوتيد والقواعد */
    track(ph, 'مجموعة الفوسفات', IN(0), () => NW.A(-9.2 * AQ, -6.4 * AQ, 0.08)); track(su, 'سكر خماسي الكربون', IN(0), () => NW.A(-6.95 * AQ, -2.62 * AQ, 0.05)); track(pA, 'قاعدة نيتروجينية', IN(0), () => NW.A(-3.0 * AQ, 0.03, 0.05));
    [['A', 'أدينين A'], ['G', 'جوانين G'], ['T', 'ثايمين T'], ['C', 'سايتوسين C']].forEach(q => track(BP[q[0]], q[1], IN(1), () => NW[q[0]](-BC[q[0]][1] * AQ, 0.1, 0.04)));
    /* السلم */
    const lad = (c, s, x, z) => () => { const p = place(c, HH, SP0)((s ? 1 : -1) * x, z); p[2] += 0.08; return p; };
    track(su, 'السكر', IN(2), lad(2, 1, 0.43, 0.16)); track(ph, 'الفوسفات', IN(2), lad(0.5, 1, 0.57, 0.18)); track(hb, 'أزواج القواعد: درجات السلم', IN(2), lad(-1, 0, 0.0, 0.0));
    track(hb, 'رابطتان هيدروجينيتان', IN(3), lad(0, 0, 0, -0.06)); track(hb, 'ثلاث روابط هيدروجينية', IN(3), lad(1, 0, 0, -0.06));
    track(s1, 'الطرف 3′', IN(4), () => place(3.5, HH, SP0)(-0.55, 0.17)); track(s1, 'الطرف 5′', IN(4), () => place(-3.5, HH, SP0)(-0.57, 0.18)); track(s2, 'الطرف 5′', IN(4), () => place(3.5, HH, SP0)(0.57, 0.18)); track(s2, 'الطرف 3′', IN(4), () => place(-3.5, HH, SP0)(0.55, 0.17));
    track(s1, 'السلسلة الأولى', IN(5), () => place(cS1, HH, SP0)(-0.58, 0.2)); track(s2, 'السلسلة الثانية', IN(5), () => place(cS2, HH, SP0)(0.58, 0.2));
    const nq = (x, y, z) => { const v = V(x, y, z).applyQuaternion(NQ); return [v.x, v.y, v.z]; }; track(nu, 'DNA ملتف', now('nuc8'), () => nq(-0.8, 0.26, 0.52)); track(hi, 'الهستونات', now('nuc8'), () => nq(0.1, 0.45, 0.2));
    track(nu, 'جسيمات نووية (نيوكليوسومات)', now('fib'), () => { const p = FC[NF2 - 3] || [0, 0, 0]; return [p[0], p[1], p[2] + 0.24]; }); track(fi, 'ليف كروماتيني', now('fib'), () => [0.3, -0.85, 0.42]);
    track(kr, 'كروماتيدان', now('chr'), () => [-0.42, 0.75, 0.2]); track(cn, 'سنترومير', now('chr'), () => [0.2, 0, 0.16]); track(kr, 'ليف كروماتيني', now('chr'), () => [0.97, -1.3, 0.14]); track(nu, 'جسيمات نووية', now('chr'), () => { const p = curveAt(TAIL, 0.73); return [p[0], p[1], p[2] + 0.06]; });

    /* ================= الحركة والخطوات ================= */
    B.root.rotation.set(0.1, 0, 0);
    const fr = framer(B), MAP = ['nuc', 'nuc', 'helix', 'helix', 'helix', 'helix', 'nuc8', 'fib', 'chr'], RAD = { nuc: LOW ? 1.5 : 1.85, nuc8: LOW ? 1.5 : 1.85, fib: 1.8, chr: LOW ? 1.6 : 1.85, helix: LOW ? 1.42 : 1.85 }; let last = null, t0 = 0, hNow = 0, hFrom = 0;
    const run = (t, e, st) => {
      const s = sc.now;
      if (s === 'helix') { const to = step >= 2 && step <= 4 ? 1 : 0; hNow = st ? to : mix(hFrom, to, seg(e, 0.3, 2.9)); helixPose(hNow, t); arrows(step === 4 && hNow > 0.9, t); }
      else if (s === 'nuc') nucPose(step === 0 ? 0 : st ? 9 : e, t); else if (s === 'fib') fibPose(st ? 9 : e, t);
      LB.forEach(q => { if (q[0].on()) q[0].at(...q[1]()); }); L.tick();
    };
    const go = (i, k) => { hFrom = i === 2 ? 0 : i === 5 ? 1 : i > 2 && i < 5 ? 1 : 0; if (step < 0 && i < 0) hFrom = 0; step = i; t0 = last === null ? 0 : last; sc.set(MAP[i] || (k && k !== 'all' && sc.of(k)) || 'helix'); const s = sc.now; if (i === 3) fr.go([0, 0.2, 0], LOW ? 0.95 : 1.05); else if (i < 0 && s === 'helix') { if (LOW) fr.go([0, 0, 0], 1.42); else fr.go(null); } else fr.go(s === 'chr' ? [0.3, -0.12, 0] : s === 'nuc8' ? [0, -0.15, 0] : [0, 0, 0], RAD[s]); run(last || 0, 0, true); };
    K.idle(B, t => { last = t; run(t, t - t0, step < 0); fr.tick(t); });
    B.root.userData.onActive10 = k => { if (step < 0) go(-1, k); };
    const ALL = ['strand1', 'strand2', 'sugar', 'phos', 'A', 'T', 'G', 'C', 'hbond'];
    K.views(B, {
      xray: ['strand1', 'strand2', 'sugar', 'phos', 'histone'],
      steps: [
        { caption: 'النيوكليوتيد هو الوحدة البنائية للأحماض النووية، ويتكون من سكر خماسي الكربون ومجموعة فوسفات وقاعدة نيتروجينية.', sourcePage: 269, parts: ALL },
        { caption: 'الجوانين والأدينين قواعد ثنائية الحلقات تسمى البيورينات، والسايتوسين والثايمين قواعد ذات حلقة واحدة تسمى البيريميدينات.', sourcePage: 270, parts: ALL },
        { caption: 'يحاكي DNA السلم الملتوي: السكر والفوسفات بشكل متبادل هما حاجزا الحماية، وأزواج القواعد هي الدرجات. بسط السلم هنا للتوضيح.', sourcePage: 271, parts: ALL },
        { caption: 'يرتبط السايتوسين والجوانين معا بثلاث روابط هيدروجينية، ويرتبط الثايمين والأدينين معا برابطتين هيدروجينيتين.', sourcePage: 270, parts: ['A', 'T', 'G', 'C', 'hbond'] },
        { caption: 'التوازي المتعاكس: تترتب إحدى السلسلتين من 5′ إلى 3′، وتترتب السلسلة الموازية لها في الاتجاه المعاكس من 3′ إلى 5′.', sourcePage: 272, parts: ALL },
        { caption: 'تلتف سلسلتا النيوكليوتيدات إحداهما حول الأخرى، فيتكون الجزيء الحلزوني المزدوج.', sourcePage: 270, parts: ALL },
        { caption: 'الفوسفات في DNA سالب الشحنة فينجذب إلى الهستونات الموجبة الشحنة ويلتف حولها، فيتكون جسيم نووي (نيوكليوسوم).', sourcePage: 273, parts: ['histone', 'nucleosome'] },
        { caption: 'تتجمع النيوكليوسومات معا لتكون أليافا كروماتينية.', sourcePage: 273, parts: ['histone', 'nucleosome', 'fibre'] },
        { caption: 'تلتف ألياف الكروماتين بشدة لتكوين الكروموسومات التي تكون واضحة في الطور الاستوائي للانقسام المتساوي.', sourcePage: 273, parts: ['nucleosome', 'chromosome', 'centromere'] }
      ],
      onStep: i => go(i)
    });
    go(-1);
  });

  /* قضيب قاعدة بين نقطتين في InstancedMesh: محوره x وسمكه على اتجاه السلسلة */
  const _d = V(), _t = V(), _z = V(), _y = V(), _m4 = new THREE.Matrix4(), _q4 = new THREE.Quaternion();
  function rodInst(im, i, a, b, T, th, w) { _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = _d.length() || 1e-4; _d.multiplyScalar(1 / l); _z.crossVectors(_d, _t.set(T[0], T[1], T[2])); if (_z.lengthSq() < 1e-4) _z.set(0, 0, 1); _z.normalize(); _y.crossVectors(_z, _d); _q4.setFromRotationMatrix(_m4.makeBasis(_d, _y, _z)); U.setInst(im, i, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], _q4, [l * 0.54, th, w]); }
  const rodGeo = k => { const c = COL[k].map(lin); return tint(nouv(new THREE.SphereGeometry(1, LOW ? 7 : 10, LOW ? 5 : 7)), (C, ao, x, y) => C.copy(c[1]).lerp(c[0], 0.7 + 0.3 * y)); };
  /* مسار مستو بجدول أطوال: at(u) → [x, y, z, Tx, Ty] */
  function track2(pts, n) { const cu = curve(pts), L = cu.getLength(), P = []; cu.arcLengthDivisions = 300; cu.updateArcLengths(); for (let i = 0; i <= n; i++) { const p = cu.getPointAt(i / n), t = cu.getTangentAt(i / n), h = hypot(t.x, t.y) || 1; P.push([p.x, p.y, p.z, t.x / h, t.y / h]); } return { L, at(u) { const f = cl(u / L, 0, 1) * n, i = min(n - 1, floor(f)), k = f - i, a = P[i], b = P[i + 1]; return [0, 1, 2, 3, 4].map(j => a[j] + (b[j] - a[j]) * k); } }; }

  /* =================================================================
   * 10-2 تضاعف DNA (ص 274–276)
   * الإطار المرجعي هو شوكة التضاعف: الجزيء الأصلي ينزل نحوها، وتخرج منها ذراعا السلسلتين.
   * S: عدد النيوكليوتيدات التي فكت؛ كل نيوكليوتيد m يبعد عن الشوكة (S - m) على ذراعه.
   * ================================================================= */
  const EX2 = { order: [], axis: [0, 1, 0], gap: 0.03, fixed: ['parent', 'bases', 'leading', 'lagging', 'primer'], out: { helicase: [0, 1, 0], pol: [-1, 0, 0], ssb: [1, 0.3, 0], primase: [1, 0.6, 0], ligase: [1, -0.5, 0] } };
  const FK = { R: 0.185, rise: 0.0605, HB: 1.25, L: 12, p: 4, y0: 0.66 }, NEWC = [0xf0a010, 0x6a3602], HEL = [0xd6406f, 0x4a0a22], POL = [[0x2fa06a, 0x07351f], [0x57b84a, 0x103f12], [0x1c8f86, 0x04332f]], PRM = [0x9c50d8, 0x2c0c52], SSB = [[0x8cb8d8, 0x1f3c58], [0x6f9fce, 0x162f4e]], LIG = [[0xe8643a, 0x561604], [0xd9803a, 0x552606]];
  D('b22_10_2', {
    name: 'شوكة تضاعف DNA', chapter: 10, lesson: '10-2', sourcePage: 275, explode: EX2,
    alt: 'مجسم متحرك لشوكة تضاعف DNA: يفك إنزيم الهيليكيز الحلزون المزدوج، وتبقي بروتينات السلاسل المنفردة السلسلتين منفصلتين، ويضيف إنزيم RNA البادئ قطعة RNA أولية، ثم يبني إنزيم بلمرة DNA السلسلة الرئيسة بشكل متواصل والسلسلة الثانوية قطعا هي قطع أوكازاكي يصل بينها إنزيم ربط DNA.'
  }, (K, B) => {
    const sc = scenes(B), F = ['fork'], SE = ['semi'], { R, rise, HB, L: LF, p: PR, y0 } = FK;
    const pa = K.part(B, 'parent', 'السلسلتان الأصليتان', 274, 'تنفصل سلاسل DNA الأصلية لتعمل بوصفها قوالب لبناء سلاسل جديدة.', [0, 1, 0], 0.4), ba = K.part(B, 'bases', 'أزواج القواعد', 275, 'ترتبط كل قاعدة بالقاعدة المتممة لها فقط: A مع T، وC مع G.', [0, 0, 1], 0.4);
    const he = K.part(B, 'helicase', 'إنزيم فك الالتواء (هيليكيز)', 274, 'مسؤول عن فك التواء جزيء DNA الحلزوني المزدوج وفصل سلسلتيه.', [0, 1, 0], 0.4), sb = K.part(B, 'ssb', 'البروتينات المرتبطة مع السلاسل المنفردة', 275, 'ترتبط بجزيء DNA لضمان بقاء السلاسل منفصلة بعضها عن بعض خلال التضاعف.', [1, 0, 0], 0.4);
    const pm = K.part(B, 'primase', 'إنزيم RNA البادئ', 275, 'يضيف قطعة صغيرة من RNA إلى كل سلسلة من سلاسل DNA.', [1, 0, 0], 0.4), pr = K.part(B, 'primer', 'قطعة RNA الأولية', 275, 'قطعة صغيرة يبدأ عندها البناء، ثم يزيلها إنزيم بلمرة DNA ويضع مكانها نيوكليوتيدات DNA.', [1, 0, 0], 0.4);
    const po = K.part(B, 'pol', 'إنزيم بلمرة DNA', 275, 'يحفز إضافة النيوكليوتيدات المناسبة إلى الطرف 3′ في السلسلة الجديدة.', [-1, 0, 0], 0.4), le = K.part(B, 'leading', 'السلسلة الرئيسة', 275, 'يزداد طولها في اتجاه شوكة التضاعف بإضافة النيوكليوتيدات بشكل متواصل.', [-1, 0, 0], 0.4), la = K.part(B, 'lagging', 'السلسلة الثانوية (قطع أوكازاكي)', 276, 'يزداد طولها في عكس اتجاه شوكة التضاعف، وتصنع بشكل غير متواصل في صورة قطع.', [1, 0, 0], 0.4), li = K.part(B, 'ligase', 'إنزيم ربط DNA', 276, 'يربط قطع أوكازاكي معا بعد أن يستبدل إنزيم البلمرة البادئ.', [1, 0, 0], 0.4);

    /* ---- المسارات ---- */
    const AL = track2([[-0.15, y0, -0.1], [-0.36, y0 - 0.24, -0.04], [-0.64, 0.16, 0], [-0.83, -0.28, 0], [-0.88, -0.85, 0], [-0.84, -1.56, 0]], 90), AR = track2([[0.17, y0, 0], [0.36, y0 - 0.26, 0.02], [0.66, 0.16, 0], [0.86, -0.28, 0], [0.9, -0.85, 0], [0.84, -1.62, 0]], 90);
    const VT = 1.12, NV = floor(VT / rise), NA = floor(AL.L / rise), NR = floor(AR.L / rise);
    const arm = (P, u, ph, rho) => { const a = P.at(u), c = cos(ph) * rho, s = sin(ph) * rho; return [a[0] - a[4] * c, a[1] + a[3] * c, a[2] + s]; };
    const parentAt = (v, sg) => { const ph = 4.4 + v / rise * TW + sg * HB, c = cos(ph) * R, s = sin(ph) * R; return [-c, y0 + v, s]; };
    let S = 0; const phi = u => TW * (u / rise - S) + 1.1;
    /* تدرج السلسلة المنفردة إلى مزدوجة: ازدواج الذراع اليمنى يتبع القطع */
    const ssR = 0.4;
    const rpm = LOW ? 3 : 4, tube = (part, n, m, glow, scn) => { const T = tubes(Array.from({ length: m }, () => ({ n, m: LOW ? 7 : 10 })), { box: [1.12, 1.78, 0.4] }); K.add(sc.add(part, scn || F), T.geo, vcm(K, glow, { r: 0.35 })).frustumCulled = false; return T; };
    const T0 = tube(pa, (NV + max(NA, NR)) * rpm, 2, 0x2b328c), T1 = tube(le, NA * rpm, 1, 0x6a4204), T2 = tube(la, 22 * rpm, 5, 0x6a4204), T3 = tube(pr, PR * rpm + 2, 5, 0x7a1238);
    const c0 = [duo(COL.s1[0], COL.s1[1]), duo(0x2b78e4, 0x08234e)], cN = duo(NEWC[0], NEWC[1]), cP = duo(COL.R[0], COL.R[1]), tc = new THREE.Color(), RB = 0.047;
    const put = (T, k, n, f, col, m0, bump) => { const t = T.T[k]; for (let i = 0; i < n; i++) { const [p, x] = f(i / (n - 1)), w = 0.5 + 0.5 * cos(2 * PI * (x - 0.5)); t.P.set(p, i * 3); t.R[i] = RB * (0.86 + 0.3 * w); col(tc, 0.7 + 0.3 * w); t.C.set([tc.r, tc.g, tc.b], i * 3); } T.set(k); void m0; void bump; };
    const NB = 90, iB = {}; 'ATGCU'.split('').forEach(k => { iB[k] = imesh(K, sc.add(ba, F), rodGeo(k), vcm(K, 0x3a3a3a, { r: 0.4 }), k === 'U' ? 14 : NB); });
    const SQ = 'GATTCAGCATCGGATACCTGACTTGCAGTC', sq = m => SQ[((round(m) % SQ.length) + SQ.length) % SQ.length];

    /* ---- الإنزيمات ---- */
    const slot = (x, y, z, r) => z > 0 ? abs(x) - r : hypot(x, z) - r;
    const polG = protein([{ c: [0, 0, -0.27], r: [0.33, 0.32, 0.17], col: POL[0], n: 60 }, { c: [0.31, -0.06, -0.04], r: [0.15, 0.27, 0.22], col: POL[1], n: 40 }, { c: [-0.31, 0.1, -0.02], r: [0.15, 0.27, 0.23], col: POL[2], n: 40 }, { c: [-0.2, -0.27, -0.2], r: [0.19, 0.16, 0.17], col: POL[1], n: 30 }, { c: [0.12, 0.29, -0.23], r: [0.21, 0.15, 0.16], col: POL[2], n: 30 }], { cell: 0.036, lowK: 1.5, cut: (d, x, y, z) => smax(d, -slot(x, y, z, R + 0.045), 0.05) });
    const iPo = imesh(K, sc.add(po, F), polG, vcm(K, 0x14523a, { r: 0.42 }), 2);
    const hel = protein(Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 2 * PI; return { c: [cos(a) * 0.215, 0.02 * (i % 2 ? 1 : -1), sin(a) * 0.215], r: [0.125, 0.16, 0.125], sr: 0.05, n: 26, col: i % 2 ? HEL : [0xe8708f, 0x571024] }; }), { cell: 0.03, lowK: 1.5, k: 0.035, cut: (d, x, y, z) => smax(d, 0.085 - hypot(x, z), 0.03) });
    const gH = new THREE.Group(), gH2 = new THREE.Group(); sc.add(he, F).add(gH); gH.add(gH2); K.add(gH2, hel, vcm(K, 0x6a1a34, { r: 0.42 })); gH.position.set(0.24, y0 - 0.11, 0.01); gH.quaternion.setFromUnitVectors(V(0, 1, 0), V(-0.42, 0.78, 0.5).normalize());
    const ssbG = protein([{ c: [-0.09, 0, -0.03], r: [0.085, 0.115, 0.1], sr: 0.04, n: 20, col: SSB[0] }, { c: [0.09, 0, -0.03], r: [0.085, 0.115, 0.1], sr: 0.04, n: 20, col: SSB[1] }, { c: [0, 0.03, -0.12], r: [0.12, 0.09, 0.06], sr: 0.04, n: 18, col: SSB[1] }], { cell: 0.028, lowK: 1.5, k: 0.04, cut: (d, x, y, z) => smax(d, -slot(x, y, z, 0.055), 0.03) }), iSb = imesh(K, sc.add(sb, F), ssbG, vcm(K, 0x2c4a64, { r: 0.42 }), 9);
    const gPm = new THREE.Group(); sc.add(pm, F).add(gPm); K.add(gPm, protein([{ c: [0.02, 0, -0.17], r: [0.19, 0.21, 0.12], col: PRM, n: 34, sr: 0.055 }, { c: [0.21, 0.05, -0.02], r: [0.1, 0.17, 0.15], col: [0xb872e6, 0x3a1466], n: 26, sr: 0.05 }], { cell: 0.032, lowK: 1.5, cut: (d, x, y, z) => smax(d, -slot(x, y, z, 0.12), 0.04) }), vcm(K, 0x42206a, { r: 0.42 }));
    const gLg = new THREE.Group(); sc.add(li, F).add(gLg); K.add(gLg, protein([{ c: [0, 0, -0.26], r: [0.25, 0.22, 0.13], col: LIG[0], n: 38, sr: 0.06 }, { c: [0.27, 0.03, -0.03], r: [0.11, 0.2, 0.19], col: LIG[1], n: 30, sr: 0.055 }, { c: [-0.27, -0.03, -0.04], r: [0.11, 0.2, 0.18], col: LIG[0], n: 30, sr: 0.055 }], { cell: 0.035, lowK: 1.5, cut: (d, x, y, z) => smax(d, -slot(x, y, z, R + 0.035), 0.04) }), vcm(K, 0x6a2a14, { r: 0.42 }));
    /* إطار الذراع عند u: y المحلي على امتداد الذراع إلى أعلى، وz نحو الناظر */
    const fq = (P, u) => { const a = P.at(u); return new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.atan2(a[3], -a[4])); }, ce = (P, u) => P.at(u).slice(0, 3);

    /* ---- حالة الذراع الثانوية عند S ---- */
    const A0 = 2.6, A1 = 3.8, E0 = 4.6, E1 = 13.6, UPOL = 7.4;
    /* لكل قطعة k: طرفها 5′ عند m = kL، والبادئ [kL-p, kL]، ومقدمة البناء front(k) */
    const frag = k => { const s = S - k * LF, top = k * LF, pg = PR * sst(A0, A1, s), el = cl((s - E0) / (E1 - E0), 0, 1) * LF, fr0 = top - PR - el, s2 = S - (k + 1) * LF, el2 = cl((s2 - E0) / (E1 - E0), 0, 1) * LF, eat = max(0, el2 - (LF - PR)); return { k, s, top, prLo: top - pg, prHi: top - eat, dLo: fr0, dHi: top - PR, el, sealed: sst(E1 + 1.6, E1 + 3.2, s), eat }; };
    const LS = {}; let vis = {};
    const forkPose = (c, t) => {
      S = c * LF; const cnt = { A: 0, T: 0, G: 0, C: 0, U: 0 }, kN = floor(S / LF), FR = []; for (let k = kN; k > kN - 5; k--) FR.push(frag(k));
      const rod = (k, a, b, T) => { const i = cnt[k]; if (i >= iB[k].instanceMatrix.count) return; cnt[k]++; rodInst(iB[k], i, a, b, T, 0.026, 0.036); };
      const paired = m => FR.some(f => (m <= f.prHi && m >= f.prLo && f.s > A0) || (f.s > E0 && m < f.dHi && m > f.dLo)), dR = u => { const m = S - u / rise; let d = 0; FR.forEach(f => { const lo = f.s > E0 ? f.dLo : f.prLo, hi = f.top; if (f.s > A0) d = max(d, sst(lo - 1.6, lo + 0.4, m) * sst(hi + 1.6, hi - 0.4, m)); }); return d; };
      const dL = u => sst(UPOL - 2.2, UPOL, u / rise);
      /* السلسلتان الأصليتان: من أعلى الجزيء إلى نهاية الذراع */
      const NP0 = T0.T[0].n, tmpl = (s, u) => { const d = s ? dR(u) : dL(u); return arm(s ? AR : AL, u, phi(u) + (s ? HB : -HB), R * mix(ssR * sst(0, 0.18, u), 1, d)); };
      [0, 1].forEach(s => { const P = s ? AR : AL, LT0 = VT + P.L; put(T0, s, NP0, q => { const x = q * LT0; if (x < VT) return [parentAt(VT - x, s ? -1 : 1), S + (VT - x) / rise]; const u = x - VT; return [tmpl(s, u), S - u / rise]; }, c0[s]); });
      /* قواعد الجزيء الأصلي */
      const f0 = S - floor(S); for (let i = 0; i <= NV; i++) { const v = (i + 1 - f0 - 0.5) * rise; if (v < 0.02 || v > VT) continue; const m = floor(S) + i + 0.5, b = sq(m - 0.5), a = parentAt(v, 1), d = parentAt(v, -1), c = l3(a, d, 'AG'.indexOf(b) >= 0 ? 0.56 : 0.44); rod(b, a, c, [0, 1, 0]); rod(PAIR[b], d, c, [0, 1, 0]); }
      /* الذراعان */
      [0, 1].forEach(s => { const P = s ? AR : AL, N = s ? NR : NA; for (let i = 0; i < N; i++) {
        const u = (i + 0.5 + f0) * rise; if (u > P.L - 0.02 || u < 0.03) continue; const m = floor(S) - i - 0.5, mr = m - 0.5, bT = s ? PAIR[sq(mr)] : sq(mr), a = tmpl(s, u), pt = P.at(u), T = [pt[3], pt[4], 0];
        const on = s ? paired(m) : u / rise > UPOL;
        if (on) { const d = arm(P, u, phi(u) + (s ? -HB : HB), R), c2 = l3(a, d, 'AG'.indexOf(bT) >= 0 ? 0.56 : 0.44), rna = s && FR.some(f => m <= f.prHi && m >= f.prLo); rod(bT, a, c2, T); let bn = PAIR[bT]; if (rna && bn === 'T') bn = 'U'; rod(bn, d, c2, T); }
        else { const ph0 = phi(u) + (s ? HB : -HB), e = arm(P, u, ph0, -R * 0.55); rod(bT, a, l3(a, e, 0.85), T); }
      } });
      'ATGCU'.split('').forEach(k => { for (let i = cnt[k]; i < iB[k].instanceMatrix.count; i++) U.setInst(iB[k], i, [0, 0, 0], null, 1e-4); trim(iB[k]); });
      /* السلسلة الرئيسة */
      put(T1, 0, T1.T[0].n, q => { const u = mix(UPOL * rise, AL.L, q); return [arm(AL, u, phi(u) + HB, R), S - u / rise]; }, cN);
      /* القطع والبوادئ */
      FR.forEach((f, i) => {
        const Lx = AR.L / rise, gap = 0.42 * (1 - f.sealed), lo = max(f.dLo + (f.el >= LF ? gap : 0), S - Lx), hi = min(f.dHi, S - 0.2), nT = T2.T[i].n;
        if (f.s > E0 && hi - lo > 0.15) put(T2, i, nT, q => { const m = mix(hi, lo, q), u = (S - m) * rise; return [arm(AR, u, phi(u) - HB, R), m]; }, cN); else T2.off(i);
        const pl = max(f.prLo, S - Lx), ph = f.prHi; if (f.s > A0 && ph - pl > 0.2) put(T3, i, T3.T[i].n, q => { const m = mix(ph, pl, q), u = (S - m) * rise; return [arm(AR, u, phi(u) - HB, R), m]; }, cP); else T3.off(i);
      });
      [T0, T1, T2, T3].forEach(T => T.done());
      /* إنزيما البلمرة */
      const uL = UPOL * rise - 0.02, wob = 0.035 * sin(t * 5); U.setInst(iPo, 0, ce(AL, uL), fq(AL, uL).multiply(QY(wob)), 1);
      const act = FR.find(f => f.s > E0 - 1.2 && f.s <= E1 + 0.2), nx = FR.find(f => f.s > E1 + 0.2 - LF && f.s <= E0 - 1.2); let uP;
      if (act) uP = (S - (act.s < E0 ? act.top - PR : act.dLo)) * rise; else { const s = nx.s + LF, q = seg(s, E1 + 0.2, LF + E0 - 1.2); uP = mix((E1 + LF + PR) , E0 - 1.2 + PR, q) * rise; }
      const jump = act ? 0 : 0.3 * sin(PI * cl((nx.s + LF - E1 - 0.2) / (LF - 1.4 + E0 - E1), 0, 1)), pp = ce(AR, uP); U.setInst(iPo, 1, [pp[0] + jump, pp[1], pp[2] + jump * 0.6], fq(AR, uP).multiply(QY(PI * 0 + wob)), 1);
      LS.polL = ce(AL, uL); LS.polR = pp;
      /* البادئ */
      const kP = FR[0], uq = (A0 + 2) * rise, pq = ce(AR, uq), work = sst(A0 - 1.4, A0 - 0.4, kP.s) * sst(A1 + 1.2, A1 + 0.2, kP.s), of = 0.16 * (1 - work); gPm.position.set(pq[0] + of * 0.9, pq[1] + of * 0.75, pq[2] - of * 0.3); gPm.quaternion.copy(fq(AR, uq)); LS.pm = [gPm.position.x, gPm.position.y, gPm.position.z];
      /* بروتينات السلاسل المنفردة: ترتبط بما انكشف ولم يزدوج */
      let ns = 0; LS.sb = null; const sPut = (P, m, s, on) => { const u = (S - m) * rise; if (u < 0.1 || on < 0.02 || ns >= 9) return; const a = tmpl(s, u); const q = fq(P, u), sz = on * sst(0.1, 0.26, u); U.setInst(iSb, ns++, a, q, max(sz, 1e-4)); if (s && sz > 0.8 && (!LS.sb || a[1] < LS.sb[1])) LS.sb = a; };
      FR.forEach(f => { const nxTop = f.top - LF; [6.1, 9.6].forEach(o => { const m = f.top - o, keep = f.s > E0 ? sst(m + 1.7, m + 2.6, f.dLo) : 1; if (m > nxTop) sPut(AR, m, 1, keep); }); }); { const k1 = kN + 1; [6.1, 9.6].forEach(o => sPut(AR, k1 * LF - o, 1, 1)); }
      for (let i = ns; i < 9; i++) U.setInst(iSb, i, [0, 0, 0], null, 1e-4); trim(iSb);
      /* إنزيم الربط عند الفجوة بين قطعتين */
      const j = FR.find(f => f.s > E1 && f.s <= E1 + LF), s = j.s - E1, uN = min((S - j.dLo) * rise, AR.L - 0.12), nxt = (E1 + LF + PR) * rise, w = 1 - sst(3.6, 4.8, s) + sst(LF - 1.6, LF - 0.4, s), uu = s < 4.8 ? uN : mix((E1 + LF + PR + 4.8) * rise, nxt, sst(5, LF, s)), gp = ce(AR, min(uu, AR.L - 0.1)), o2 = 0.34 * (1 - cl(w, 0, 1)); gLg.position.set(gp[0] + o2, gp[1], gp[2] + o2 * 0.4); gLg.quaternion.copy(fq(AR, min(uu, AR.L - 0.1))); LS.lg = [gLg.position.x, gLg.position.y, gLg.position.z]; LS.nick = ce(AR, uN);
      /* مواضع التسميات */
      const y = FR.find(f => f.s > A1 && f.prHi - f.prLo > 2.5); LS.pr = y ? arm(AR, (S - (y.prLo + y.prHi) / 2) * rise, phi((S - (y.prLo + y.prHi) / 2) * rise) - HB, R) : null; const ok = FR.find(f => f.el >= LF); LS.ok = ok ? ce(AR, min(AR.L - 0.1, (S - (ok.dHi + ok.dLo) / 2) * rise)) : null;
      gH2.rotation.y = -S * 0.35;
    };

    /* ---- النتيجة: جزيئان كل منهما سلسلة أصلية وأخرى جديدة ---- */
    const dup = (y1, y2, seq, a, b) => duplex([[0, y1, 0], [0, (y1 + y2) / 2, 0], [0, y2, 0]], { R: 0.27, rise: 0.09, tw: TW, seq, rb: 0.064, c1: a, c2: b, ph: 0.6, spn: LOW ? 3 : 5, m: LOW ? 7 : 12 }), OA = COL.s1, OB = [0x2b78e4, 0x08234e];
    let D3 = null; const d3 = () => D3 || (D3 = [dup(0.32, 1.7, SQ, OA, OB), dup(-1.72, -0.12, SQ, OA, NEWC), dup(-1.72, -0.12, SQ, NEWC, OB)]);
    const mv = (g, x) => { g.translate(x, 0, 0); return g; }, XS = 0.56;
    K.add(sc.add(pa, SE), defer(() => { const d = d3(); return U.merge([d[0].a, d[0].b, mv(d[1].a, -XS), mv(d[2].b, XS)]); }), vcm(K, 0x2b328c, { r: 0.35 })); K.add(sc.add(le, SE), defer(() => mv(d3()[1].b, -XS)), vcm(K, 0x6a4204, { r: 0.35 })); K.add(sc.add(la, SE), defer(() => mv(d3()[2].a, XS)), vcm(K, 0x6a4204, { r: 0.35 }));
    K.add(sc.add(ba, SE), defer(() => { const d = d3(); return U.merge([d[0].bases, mv(d[1].bases, -XS), mv(d[2].bases, XS)]); }), vcm(K, 0x3a3a3a, { r: 0.4 }));

    /* ---- التسميات ---- */
    let step = -1; const L = labels(K, B), Q = [], IN = (...a) => () => sc.now === 'fork' && (a.indexOf(step) >= 0), H = (...a) => () => sc.now === 'fork' && (step < 0 || a.indexOf(step) >= 0), tk = (p, x, on, f) => { Q.push([L.add(p, x, on), f]); }, up = (p, z) => p ? [p[0], p[1], p[2] + (z || 0.2)] : [0, 0, 0];
    tk(pa, 'DNA الأصلي', H(0), () => [0.1, 1.45, 0.2]); tk(he, 'إنزيم فك الالتواء (هيليكيز)', H(0), () => [0.3, y0 + 0.02, 0.32]); tk(pm, 'إنزيم RNA البادئ', H(2), () => up([LS.pm[0] + 0.2, LS.pm[1], LS.pm[2]], 0.12)); tk(po, 'إنزيم بلمرة DNA', H(3, 4), () => [LS.polL[0] - 0.3, LS.polL[1] + 0.06, 0.2]); tk(le, 'السلسلة الرئيسة', H(4), () => [-0.86, -0.95, 0.2]); tk(li, 'إنزيم ربط DNA', H(7), () => [LS.lg[0] + 0.25, LS.lg[1], LS.lg[2] + 0.14]);
    tk(la, 'قطع أوكازاكي', H(5), () => up(LS.ok, 0.2)); tk(pr, 'البادئ RNA', () => IN(2, 6)() && !!LS.pr, () => up(LS.pr, 0.06)); tk(sb, 'بروتينات السلاسل المنفردة', () => (IN(1)() || (step < 0 && !LOW && sc.now === 'fork')) && !!LS.sb, () => up([LS.sb ? LS.sb[0] + 0.08 : 0, LS.sb ? LS.sb[1] : 0, 0], 0.1)); tk(ba, 'روابط بين القواعد تتكسر', IN(0), () => [0, y0 + 0.12, 0.12]);
    tk(po, 'إنزيم بلمرة DNA', IN(5, 6), () => up([LS.polR[0] + 0.3, LS.polR[1], 0], 0.18)); tk(le, 'الطرف 3′', IN(3), () => arm(AL, UPOL * rise, phi(UPOL * rise) + HB, R)); tk(ba, 'قواعد متممة', IN(3), () => { const p = AL.at(UPOL * rise + 0.62); return [p[0], p[1], 0.12]; });
    const se = () => sc.now === 'semi'; tk(pa, 'السلسلتان الأصليتان', se, () => [0.1, 1.2, 0.28]); tk(le, 'سلسلة جديدة', se, () => [-XS - 0.1, -0.7, 0.28]); tk(la, 'سلسلة جديدة', se, () => [XS + 0.1, -0.9, 0.28]); tk(pa, 'سلسلة أصلية', se, () => [XS + 0.12, -1.3, 0.28]);

    /* ================= الحركة والخطوات ================= */
    B.root.rotation.set(0.06, 0.0, 0);
    const TC = 7.5, RT = [0.7, 0.3, 0.35, 0.5, 1, 0.8, 0.3, 0.3, 1], C0 = [10.15, 10.24, 10.06, 10.2, 10.2, 10.35, 10.82, 11.1, 0], FC = [[[0.05, 0.75, 0], 0.95], [[0.55, 0.2, 0], 0.95], [[0.5, 0.35, 0], 0.8], [[-0.62, 0.05, 0], 0.95], [[-0.45, -0.2, 0], 1.55], [[0.6, -0.35, 0], 1.45], [[0.75, -0.6, 0], 0.95], [[0.8, -0.8, 0], 0.95], [[0, 0, 0], LOW ? 1.62 : 1.98]], STILL = [10.3, 10.55, 10.32, 10.4, 10.4, 10.9, 11.08, 11.3];
    const fr = framer(B); let last = null, t0 = 0;
    const run = (t, e, st) => { if (sc.now === 'fork') forkPose(step < 0 ? 10.62 + t / TC : st && !B.upd ? STILL[step] : C0[step] + e * RT[step] / TC, t); Q.forEach(q => { if (q[0].on()) q[0].at(...q[1]()); }); L.tick(); };
    const go = i => { step = i; t0 = last === null ? 0 : last; sc.set(i === 8 ? 'semi' : 'fork'); if (i < 0) { fr.go([0, 0.03, 0], LOW ? 1.48 : 1.82); } else fr.go(FC[i][0], FC[i][1] * (LOW ? 0.92 : 1)); run(last || 0, 0, true); };
    K.idle(B, t => { last = t; run(t, t - t0, false); fr.tick(t); });
    void vis; const DN = ['parent', 'bases', 'leading', 'lagging', 'primer'];
    K.views(B, {
      xray: ['helicase', 'pol', 'ssb', 'primase', 'ligase'],
      steps: [
        { caption: 'فك الالتواء: يفك إنزيم الهيليكيز التواء الحلزون المزدوج ويفصله، فتتكسر الروابط الهيدروجينية بين القواعد وتتكون سلاسل منفردة.', sourcePage: 274, parts: [...DN, 'helicase'] },
        { caption: 'ترتبط البروتينات المرتبطة مع السلاسل المنفردة بجزيء DNA لضمان بقاء السلاسل منفصلة بعضها عن بعض خلال التضاعف.', sourcePage: 275, parts: [...DN, 'helicase', 'ssb'] },
        { caption: 'يضيف إنزيم RNA البادئ قطعة صغيرة من RNA تسمى قطعة RNA الأولية إلى كل سلسلة من سلاسل DNA.', sourcePage: 275, parts: [...DN, 'primase', 'ssb'] },
        { caption: 'ارتباط القواعد: يضيف إنزيم بلمرة DNA النيوكليوتيدات المناسبة إلى الطرف 3′ في السلسلة الجديدة، فترتبط A مع T وC مع G.', sourcePage: 275, parts: [...DN, 'pol'] },
        { caption: 'السلسلة الرئيسة: يزداد طولها في اتجاه شوكة التضاعف بإضافة النيوكليوتيدات بشكل متواصل.', sourcePage: 275, parts: [...DN, 'pol', 'helicase'] },
        { caption: 'السلسلة الثانوية: يزداد طولها في عكس اتجاه شوكة التضاعف، وتصنع بشكل غير متواصل قطعا تسمى قطع أوكازاكي، طول كل منها نحو 100-200 نيوكليوتيد في حقيقية النوى.', sourcePage: 276, parts: [...DN, 'pol', 'primase', 'ssb'] },
        { caption: 'عندما يصل إنزيم بلمرة DNA إلى البادئ يزيله ويستبدل به نيوكليوتيدات DNA.', sourcePage: 276, parts: [...DN, 'pol'] },
        { caption: 'إعادة الربط: يربط إنزيم ربط DNA الجزأين معا.', sourcePage: 276, parts: [...DN, 'ligase'] },
        { caption: 'التضاعف شبه المحافظ: ينتج جزيئا DNA، يتكون كل منهما من سلسلة أصلية وأخرى جديدة.', sourcePage: 274, parts: DN }
      ],
      onStep: i => go(i)
    });
    go(-1);
  });

  /* =================================================================
   * 10-3 DNA وRNA والبروتين (ص 277–282)
   * الرايبوسوم مفتوح من الأمام؛ mRNA يمتد أفقيا وطرفه 5′ إلى اليسار، فتترتب المواقع E ثم P ثم A.
   * q: رقم الكودون في الموقع P مضافا إليه طور الدورة (دخول tRNA، ثم الرابطة، ثم الانتقال).
   * ================================================================= */
  const EX3 = { order: [], axis: [0, 1, 0], gap: 0.03, fixed: ['mrna', 'codon', 'anti', 'trna', 'chain', 'dna', 'rnap', 'intron', 'exon', 'cap', 'tail', 'release', 'siteA', 'siteP', 'siteE'], out: { large: [0, 1, 0], small: [0, -1, 0] } };
  const AMC = [[0xf0a81c, 0x6a3c02], [0xd93a5c, 0x500a1c], [0x2f8fe0, 0x082f5c], [0x46b04a, 0x0f3d14], [0x9a55d6, 0x2f0f52], [0x18a8a0, 0x043c3a]], TRN = [0xf08a2e, 0x622803], MRN = [0xf0487e, 0x5c0a2a];
  /* لوحة قاعدة مستديرة الحواف (البيورينات أطول من البيريميدينات) وحرفها */
  const TW2 = 0.16, THT = k => 'AG'.indexOf(k) >= 0 ? 0.2 : 0.15, tileGeo = k => { const h = THT(k) / 2 - 0.028, b = [0.04, h, 0.012]; return net((x, y, z) => { const a = max(abs(x) - b[0], 0), c = max(abs(y) - b[1], 0), d = max(abs(z) - b[2], 0); return sqrt(a * a + c * c + d * d) + min(max(abs(x) - b[0], abs(y) - b[1], abs(z) - b[2]), 0) - 0.028; }, [-0.09, -0.14, -0.06], [0.09, 0.14, 0.06], 0.02, duo(COL[k][0], COL[k][1]), 0.05, 1.5); };
  /* tRNA مطوي على شكل حرف L: ذراع الكودون المضاد رأسية وذراع الحمض الأميني أفقية نحو x؛ خيط واحد متصل */
  const TIP = [0.44, 0.86], trnaGeo = () => {
    const P = [], RD = 0.082, st = 0.55, G = [], rods = [], col = duo(TRN[0], TRN[1]);
    const ver = (y, s) => { const a = y / 0.034 * st + s * 1.3; return [cos(a) * RD, y, sin(a) * RD]; }, hor = (x, s) => { const a = x / 0.034 * st + s * 1.3 + 1.2, y = 0.72 + 0.14 * (x + 0.06) / 0.5; return [x, y + cos(a) * RD, sin(a) * RD]; };
    for (let i = 0; i <= 14; i++) P.push(hor(mix(0.36, 0.04, i / 14), 1)); P.push([-0.02, 0.67, 0.1]); for (let i = 0; i <= 18; i++) P.push(ver(mix(0.56, 0.1, i / 18), 1)); P.push([-0.075, 0.045, 0.02], [-0.03, 0.0, 0], [0.03, 0.0, 0], [0.075, 0.045, -0.02]); for (let i = 0; i <= 18; i++) P.push(ver(mix(0.1, 0.56, i / 18), -1));
    P.push([-0.09, 0.64, -0.07], [-0.15, 0.73, -0.02], [-0.12, 0.8, 0.05]); for (let i = 0; i <= 14; i++) P.push(hor(mix(0.0, 0.36, i / 14), -1)); P.push([0.41, 0.84, 0], [TIP[0], TIP[1], 0]);
    const cu = curve(P), n = LOW ? 110 : 260; G.push(still(n, LOW ? 5 : 8, (t, C) => { const p = cu.getPoint(t), w = 0.5 + 0.5 * sin(t * 480); col(C, 0.62 + 0.36 * w * 0.6 + 0.12 * (p.z / RD)); return [p.x, p.y, p.z, 0.026 + 0.003 * w]; }));
    const rod = grey(nouv(new THREE.SphereGeometry(1, LOW ? 5 : 8, LOW ? 4 : 5))), qq = new THREE.Quaternion(), add = (a, b) => { const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); qq.setFromUnitVectors(V(1, 0, 0), d.normalize()); rods.push({ m: M4(l3(a, b, 0.5), qq, [l * 0.5, 0.013, 0.018]), c: [0xf7d3a0, 0x8a4a14] }); };
    for (let i = 0; i < 12; i++) add(ver(0.13 + i * 0.036, 1), ver(0.13 + i * 0.036, -1)); for (let i = 0; i < 9; i++) add(hor(0.05 + i * 0.036, 1), hor(0.05 + i * 0.036, -1)); G.push(stamp(rod, rods)); return U.merge(G);
  };
  D('b22_10_3', {
    name: 'الرايبوسوم وبناء البروتين', chapter: 10, lesson: '10-3', sourcePage: 280, explode: EX3,
    alt: 'مجسم متحرك لرايبوسوم مفتوح من الأمام: يمر RNA الرسول بين وحدتيه البنائيتين، وتستقر جزيئات RNA الناقل في المواقع A وP وE، ويتمم الكودون المضاد في كل منها كودونا على RNA الرسول، فتطول سلسلة عديد الببتيد حمضا أمينيا بعد آخر، ثم خطوات تبين النسخ ومعالجة RNA وبدء الترجمة وانتهاءها.'
  }, (K, B) => {
    const sc = scenes(B), RI = ['ribo'], TX = ['tx'], PC = ['proc'];
    const lg = K.part(B, 'large', 'وحدة بناء الرايبوسوم الكبيرة', 280, 'إحدى وحدتي بناء الرايبوسوم، تجتمع مع الأخرى عندما يترك mRNA النواة لإنتاج الرايبوسوم الفعال.', [0, 1, 0], 0.4), sm = K.part(B, 'small', 'وحدة بناء الرايبوسوم الصغيرة', 280, 'ترتبط مع mRNA والوحدة الأخرى. والوحدتان لا تكونان مرتبطتين معا خارج عملية الترجمة.', [0, -1, 0], 0.4);
    const sA = K.part(B, 'siteA', 'الموقع A', 281, 'أخدود في الرايبوسوم يدخل إليه tRNA الجديد متمما الكودون التالي على mRNA.', [1, 0, 0], 0.4), sP = K.part(B, 'siteP', 'الموقع P', 281, 'أخدود في الرايبوسوم يتحرك نحوه tRNA المتمم لـ mRNA.', [0, 0, 1], 0.4), sE = K.part(B, 'siteE', 'الموقع E', 281, 'الموقع الثالث، ومنه يغادر tRNA الرايبوسوم.', [-1, 0, 0], 0.4);
    const mr = K.part(B, 'mrna', 'RNA الرسول (mRNA)', 277, 'يحمل المعلومات الوراثية من DNA في النواة ليوجه بناء البروتينات في السيتوبلازم.', [0, -1, 0], 0.4), co = K.part(B, 'codon', 'الكودون', 279, 'شفرة من ثلاث قواعد نيتروجينية على mRNA.', [0, 0, 1], 0.4), tr = K.part(B, 'trna', 'RNA الناقل (tRNA)', 277, 'ينقل الأحماض الأمينية إلى الرايبوسومات.', [0, 0, 1], 0.4), an = K.part(B, 'anti', 'الكودون المضاد', 279, 'ثلاث قواعد نيتروجينية على tRNA متممة للكودون على mRNA.', [0, 0, 1], 0.4), ch = K.part(B, 'chain', 'عديد الببتيد', 280, 'سلسلة من الأحماض الأمينية تطول كلما تحرك mRNA عبر الرايبوسوم كودونا واحدا في كل مرة.', [0, 1, 0], 0.4);
    const rf = K.part(B, 'release', 'عوامل الإطلاق', 282, 'بروتينات تحرر mRNA من آخر tRNA تمت ترجمته، ثم تفكك وحدات بناء الرايبوسوم.', [1, 0, 0], 0.4), dn = K.part(B, 'dna', 'DNA', 278, 'ينفك التواؤه جزئيا في النواة، ويقرأ إنزيم بلمرة RNA السلسلة الأساسية (القالب).', [0, -1, 0], 0.4), rp = K.part(B, 'rnap', 'إنزيم بلمرة RNA', 278, 'يوجه بناء RNA بارتباطه في منطقة محددة من DNA.', [0, 0, -1], 0.4);
    const ex = K.part(B, 'exon', 'الإكسونات', 278, 'المناطق المشفرة: القطع الفعالة التي تبقى في RNA النهائي.', [0, -1, 0], 0.4), it = K.part(B, 'intron', 'الإنترونات', 278, 'المناطق غير المشفرة: قطع متسلسلة غير موجودة في RNA النهائي.', [0, 1, 0], 0.4), cp = K.part(B, 'cap', 'الغلاف الواقي', 278, 'يضاف على النهاية 5′، ويساعد على تعرف الرايبوسومات.', [-1, 0, 0], 0.4), tl = K.part(B, 'tail', 'ذيل عديد الأدينين', 278, 'مكون من نيوكليوتيدات الأدينين، يضاف على النهاية 3′.', [1, 0, 0], 0.4);
    const inst = (p, s, g, m, n) => imesh(K, sc.add(p, s), g, m, n);

    /* ---- وحدتا الرايبوسوم: كتل بروتينية و RNA، مفتوحتان من الأمام حول المواقع والنفق ---- */
    const ST = 3 * TW2, MY = -0.46, GAP = -0.3, HL = [[0x4a68c8, 0x101b4e], [0x6b86dc, 0x1a2a66], [0x3b8fc4, 0x0b2f4c], [0x7a6fd0, 0x231c5c]], HS = [[0x3f9e78, 0x0a3a28], [0x6fb688, 0x1a4a30], [0x4f8f5c, 0x12381c], [0x86b04c, 0x2c4210]];
    const lb = (x, y, z, a, b, c, col, n) => ({ c: [x, y, z], r: [a, b, c], col, n: n || 34, sr: 0.1 });
    const LBL = [lb(0, 0.62, -0.42, 0.72, 0.68, 0.36, HL[0], 60), lb(-0.72, 0.35, -0.2, 0.42, 0.46, 0.44, HL[1], 40), lb(0.76, 0.42, -0.18, 0.42, 0.5, 0.46, HL[1], 40), lb(-0.52, 0.95, -0.12, 0.42, 0.36, 0.42, HL[2]), lb(0.72, 0.95, -0.12, 0.34, 0.34, 0.4, HL[0]), lb(0.1, 1.18, -0.24, 0.4, 0.28, 0.36, HL[3]), lb(-1.1, 0.72, -0.1, 0.17, 0.26, 0.18, HL[3], 20), lb(1.2, 0.18, -0.02, 0.24, 0.16, 0.17, HL[2], 20), lb(1.38, 0.34, 0.02, 0.12, 0.15, 0.12, HL[3], 14), lb(-0.55, 0.0, -0.3, 0.34, 0.24, 0.32, HL[0], 26), lb(0.62, 0.0, -0.32, 0.34, 0.24, 0.32, HL[2], 26)];
    const LBS = [lb(0, -0.84, -0.06, 0.74, 0.3, 0.46, HS[0], 60), lb(-0.74, -0.68, -0.02, 0.4, 0.3, 0.42, HS[1], 38), lb(0.74, -0.72, -0.04, 0.42, 0.3, 0.42, HS[1], 38), lb(0.2, -1.06, 0.0, 0.5, 0.26, 0.4, HS[2], 36), lb(-0.42, -1.02, 0.02, 0.32, 0.22, 0.34, HS[3], 26), lb(1.08, -0.56, 0.02, 0.2, 0.2, 0.26, HS[3], 20), lb(-1.06, -0.5, 0.0, 0.18, 0.18, 0.24, HS[2], 20)];
    /* النفق الذي تخرج منه السلسلة، والتجويف الأمامي حول المواقع */
    const CH = curve([[0.24, 0.98, -0.08], [0.2, 1.14, 0.02], [0.12, 1.3, 0.08], [0.1, 1.46, 0.12], [0.2, 1.62, 0.14], [0.38, 1.7, 0.16], [0.56, 1.66, 0.18], [0.7, 1.54, 0.2], [0.88, 1.52, 0.2], [1.02, 1.62, 0.18]]), tun = uni(0.1, rc([0.24, 0.82, -0.12], [0.2, 1.14, 0.06], 0.16, 0.15), rc([0.2, 1.14, 0.06], [0.1, 1.5, 0.16], 0.15, 0.16)), chF = p => { const q = CH.getPoint(cl(p, 0, 1)); return [q.x, q.y, q.z]; };
    const rbox = (x, y, z, c, b, rr) => { const a = max(abs(x - c[0]) - b[0], 0), d = max(abs(y - c[1]) - b[1], 0), e = max(abs(z - c[2]) - b[2], 0); return sqrt(a * a + d * d + e * e) + min(max(abs(x - c[0]) - b[0], abs(y - c[1]) - b[1], abs(z - c[2]) - b[2]), 0) - rr; };
    const hole = (x, y, z) => { const w = 0.06 * sin(x * 5 + 1) * sin(y * 6); return smin(rbox(x, y, z, [0.02, 0.26, 0.55], [0.6, 0.44, 0.6], 0.2) + w * 0.5, tun(x, y, z), 0.12); }, slots = [-ST, 0, ST].map(q => ell(q, 0.24, -0.12, 0.245, 0.53, 0.262));
    const cutL = (d, x, y, z) => smax(smax(d, -min(hole(x, y, z), slots[0](x, y, z), slots[1](x, y, z), slots[2](x, y, z)), 0.05), GAP + 0.03 - y, 0.05), cutS = (d, x, y, z) => smax(smax(d, y - GAP + 0.02 , 0.05), -(hypot(y - MY - 0.06, max(0, -z + 0.08)) - 0.17), 0.06);
    const gl = sc.add(lg, RI), gs = sc.add(sm, RI), mL = vcm(K, 0x25356e, { r: 0.46 }), mS = vcm(K, 0x1c4a34, { r: 0.46 }), gL = protein(LBL, { cell: 0.062, lowK: 1.5, ao: 0.16, k: 0.09, cut: cutL }), gS = protein(LBS, { cell: 0.06, lowK: 1.5, ao: 0.15, k: 0.09, cut: cutS });
    K.add(gl, gL, mL); K.add(gs, gS, mS);
    /* وجها المقطع: داخل مصمت، والنفق يشقه */
    const face = (g, lo, hi, z0, a, b) => { const f = g.userData.f, A = lin(a), Bc = lin(b); return tint(section((x, y, z) => f(x, y, z) + 0.008, lo, hi, z0, 0.045, 0.05, 0xffffff, 0xffffff, 0xffffff), (C, ao, x, y) => { const d = -f(x, y, z0), n = 0.5 + 0.5 * sin(x * 23 + 2.4 * sin(y * 17)) * sin(y * 25 + 2.2 * sin(x * 19)); C.copy(Bc).lerp(A, 0.12 + 0.3 * n).lerp(new THREE.Color(1, 1, 1), 0.35 * sst(0.05, 0.015, d)); }); };
    const ZC = -0.16; K.add(gl, face(gL, [-1.6, -0.4], [1.7, 1.7], ZC, 0x6f8ae0, 0x1c2a62), vcm(K, 0x25356e, { double: true, r: 0.6 })); K.add(gs, face(gS, [-1.4, -1.5], [1.4, -0.2], ZC, 0x78c090, 0x16402a), vcm(K, 0x1c4a34, { double: true, r: 0.6 }));
    /* المواقع الثلاثة: أخاديد نصفية ملونة */
    const cup = c => { const g = nouv(U.moved(new THREE.SphereGeometry(1, LOW ? 16 : 30, LOW ? 14 : 26, PI, PI), [0, 0.14, 0], null, [0.238, 0.52, 0.255])); g.scale(1, 1, g.attributes.position.getZ(floor(g.attributes.position.count / 2)) > 0 ? -1 : 1); const f = duo(c[0], c[1]); return tint(g, (C, ao, x, y, z) => f(C, 0.12 + 0.88 * pow(1 - abs(z) / 0.26, 0.75) + 0.05 * sin(x * 30) * sin(y * 24))); };
    const sites = [[sE, [0xb795e6, 0x36205e], -ST], [sP, [0xe8c22e, 0x5e4404], 0], [sA, [0x25b6c6, 0x04404a], ST]].map(q => { const g = sc.add(q[0], RI); const m = K.add(g, cup(q[1]), vcm(K, new THREE.Color(q[1][1]).getHex(), { r: 0.5, double: true })); m.position.set(q[2], 0.1, -0.12); return g; });

    /* ---- mRNA والكودونات وtRNA والكودونات المضادة ---- */
    const NT = LOW ? 60 : 130, MT = tubes([{ n: NT, m: LOW ? 7 : 11 }], { box: [1.6, 1.4, 0.6] }), mM = vcm(K, 0x7a1c42, { r: 0.34 }); K.add(sc.add(mr, RI), MT.geo, mM).frustumCulled = false;
    const mPath = x => { const o = sst(0.75, 1.9, abs(x)); return [x, MY - 0.34 * o * (x > 0 ? 0.6 : 1), 0.1 + 0.3 * o]; }, LTR = LT(0.105, 0.0125), KB = ['A', 'U', 'G', 'C'], iT = {}, iL = {}, jT = {}, jL = {}, GLW = { A: 0x1c5a28, U: 0x43206a, G: 0x6a500c, C: 0x164a78 };
    KB.forEach(k => { const g = tileGeo(k), m = vcm(K, GLW[k], { r: 0.38 }), m2 = vcm(K, GLW[k], { r: 0.38 }), w = LTR(k); iT[k] = inst(co, RI, g, m, 24); iL[k] = inst(co, RI, w, m, 24); jT[k] = inst(an, RI, g, m2, 12); jL[k] = inst(an, RI, w, m2, 12); iL[k].userData.noOcclude = jL[k].userData.noOcclude = true; });
    const mTr = vcm(K, 0x6a3a0c, { r: 0.36 }), iTR = inst(tr, RI, trnaGeo(), mTr, 4), bar = still(LOW ? 14 : 26, LOW ? 6 : 9, (t, C) => { duo(TRN[0], TRN[1])(C, 0.85); const x = mix(-0.205, 0.205, t); return [x, 0.02 * cos(x / 0.2 * PI / 2) - 0.012, 0, 0.032]; }), iBR = inst(tr, RI, bar, mTr, 4);
    /* الأحماض الأمينية: كتل مستديرة بلون لكل نوع */
    const amG = c => net(uni(0.05, ell(0, 0, 0, 0.074, 0.074, 0.074), ell(0.05, 0.03, 0.02, 0.045, 0.045, 0.045), ell(-0.04, 0.04, 0.03, 0.042, 0.042, 0.042), ell(0.0, -0.055, 0.02, 0.04, 0.04, 0.04)), [-0.12, -0.12, -0.12], [0.12, 0.12, 0.12], 0.027, duo(c[0], c[1]), 0.06, 1.5), mAm = vcm(K, 0x5a4020, { r: 0.32 }), iAm = AMC.map(c => inst(ch, RI, amG(c), mAm, 8)), CT = tubes([{ n: LOW ? 40 : 80, m: LOW ? 5 : 8 }], { box: [1, 1.7, 0.4] }); K.add(sc.add(ch, RI), CT.geo, mAm).frustumCulled = false;
    const gRF = sc.add(rf, RI), relG = protein([{ c: [0, 0.2, 0], r: [0.17, 0.3, 0.16], col: [0xc83a3a, 0x480a0a], n: 36, sr: 0.06 }, { c: [-0.05, 0.6, -0.08], r: [0.18, 0.16, 0.15], col: [0xe0693a, 0x561c06], n: 26, sr: 0.055 }, { c: [0.02, -0.12, 0.0], r: [0.13, 0.12, 0.1], col: [0xe0693a, 0x561c06], n: 18, sr: 0.05 }], { cell: 0.036, lowK: 1.5 }), mRF = K.add(gRF, relG, vcm(K, 0x5a1a12, { r: 0.42 }));

    /* كودون رقم j: البدء AUG ثم تتابع يتكرر؛ وكودون الانتهاء في خطوته */
    const PER = ['UUU', 'ACG', 'GGU', 'CAC'], CMP = { A: 'U', U: 'A', G: 'C', C: 'G' }; let stopJ = 1e9; const cod = j => j < 0 || j > stopJ ? null : j === 0 ? 'AUG' : j === stopJ ? 'UAA' : PER[(j - 1) % 4], amK = j => j === 0 ? 0 : 1 + (j - 1) % 4;
    const YP = 70 * PI / 180, YA = 110 * PI / 180, ORG = [0, -0.05, 0.1], tipOf = (x, y, z, yaw, k) => [x + TIP[0] * cos(yaw) * k, y + TIP[1] * k, z - TIP[0] * sin(yaw) * k];
    const LS = {};
    /* p: كودون الموقع P، f: طور الدورة، o: { open: تباعد الوحدتين، ini: دخول tRNA الأول، end: مراحل الانتهاء } */
    const ribo = (p, f, t, o) => {
      o = o || {}; const open = o.open || 0, sh = ease(cl((f - 0.64) / 0.24, 0, 1)), bd = ease(cl((f - 0.44) / 0.14, 0, 1)), cnt = { A: 0, U: 0, G: 0, C: 0 }, cn2 = { A: 0, U: 0, G: 0, C: 0 }, sway = 0.012 * sin(t * 1.3);
      const X = j => (j - p - sh) * ST, x5 = X(0) - 0.75, drop = LS.dr = o.drop || 0;
      [gl, sites[0], sites[1], sites[2]].forEach(g => g.position.set(0, open * 0.75, 0)); gs.position.set(0, -open * 0.35, 0);
      /* mRNA */
      const xa = max(-1.75, x5), xb = min(1.75, stopJ < 1e8 ? X(stopJ) + 1.1 : 9), T = MT.T[0]; for (let i = 0; i < NT; i++) { const x = mix(xa, xb, i / (NT - 1)), q = mPath(x), w = 0.5 + 0.5 * cos((x - X(0)) / TW2 * 2 * PI); T.P.set([q[0], q[1] - drop, q[2]], i * 3); T.R[i] = 0.038 + 0.006 * w; duo(MRN[0], MRN[1])(tcc, 0.75 + 0.25 * w); T.C.set([tcc.r, tcc.g, tcc.b], i * 3); } MT.set(0); MT.done(); LS.m5 = mPath(xa); LS.m3 = mPath(xb);
      for (let j = p - 4; j <= p + 5; j++) { const c = cod(j); if (!c) continue; for (let i = 0; i < 3; i++) { const x = X(j) + (i - 1) * TW2, k = c[i]; if (abs(x) > 1.72) continue; const q = mPath(x), q2 = mPath(x + 0.01), a = Math.atan2(q2[1] - q[1], 0.01), h = THT(k) / 2 + 0.02, s = sst(1.72, 1.55, abs(x)); if (s < 0.25) continue; const n = cnt[k]++; if (n >= 24) continue; U.setInst(iT[k], n, [q[0] - sin(a) * h, q[1] + cos(a) * h - drop, q[2]], [0, 0, a], max(s, 1e-4)); U.setInst(iL[k], n, [q[0] - sin(a) * h, q[1] + cos(a) * h - drop, q[2] + 0.044], [0, 0, a], max(s, 1e-4)); } }
      KB.forEach(k => { for (let i = cnt[k]; i < 24; i++) { U.setInst(iT[k], i, [0, 0, 0], null, 1e-4); U.setInst(iL[k], i, [0, 0, 0], null, 1e-4); } trim(iT[k]); trim(iL[k]); });
      /* tRNA: المغادر من E، والذي في P، والداخل إلى A */
      const R3 = []; const add = (j, x, y, z, yaw, s, sw) => { if (s < 0.02 || !cod(j)) return; R3.push([j, x, y, z, yaw, s]); void sw; };
      if (p > 0 && !o.noE) { const g = ease(cl((f - 0.02) / 0.3, 0, 1)); add(p - 1, -ST - 0.75 * g, ORG[1] + 0.35 * g, ORG[2] + 0.75 * g, YP - 0.9 * g, 1 - sst(0.75, 1, g)); }
      const i0 = o.ini === undefined ? 1 : o.ini, dr = o.ini === undefined ? 0 : 1 - i0; add(p, -ST * sh + 0.5 * dr, ORG[1] + 0.9 * dr + sway + drop * 0.9, ORG[2] + 0.9 * dr + drop * 1.2, YP - dr * 0.9, sst(0, 0.25, i0) * (1 - sst(0.12, 0.27, drop)));
      if (p + 1 !== stopJ && !o.noA) { const g = ease(cl((f - 0.04) / 0.34, 0, 1)), e = 1 - g; add(p + 1, ST * (1 - sh) + 0.85 * e, ORG[1] + 0.5 * e + sway, ORG[2] + 1.0 * e, mix(mix(0.2, YA, g), YP, sh), sst(0.03, 0.2, f)); }
      R3.forEach((q, i) => { U.setInst(iTR, i, [q[1], q[2] , q[3]], [0, q[4], 0], q[5]); U.setInst(iBR, i, [q[1], q[2], q[3]], null, q[5]); const c = cod(q[0]); for (let e = 0; e < 3; e++) { const k = CMP[c[e]], n = cn2[k]++, y = q[2] - (0.02 + THT(k) / 2) * q[5], x = q[1] + (e - 1) * TW2 * q[5]; U.setInst(jT[k], n, [x, y, q[3]], null, q[5]); U.setInst(jL[k], n, [x, y, q[3] + 0.044 * q[5]], null, q[5]); } });
      for (let i = R3.length; i < 4; i++) { U.setInst(iTR, i, [0, 0, 0], null, 1e-4); U.setInst(iBR, i, [0, 0, 0], null, 1e-4); } trim(iTR); trim(iBR); KB.forEach(k => { for (let i = cn2[k]; i < 12; i++) { U.setInst(jT[k], i, [0, 0, 0], null, 1e-4); U.setInst(jL[k], i, [0, 0, 0], null, 1e-4); } trim(jT[k]); trim(jL[k]); });
      /* سلسلة عديد الببتيد */
      const qP = R3.find(q => q[0] === p), qA = R3.find(q => q[0] === p + 1), tP = qP && !o.fly ? tipOf(qP[1], qP[2], qP[3], qP[4], qP[5]) : tipOf(0, ORG[1], ORG[2], YP, 1), tA = qA ? tipOf(qA[1], qA[2], qA[3], qA[4], qA[5]) : null, n = AMC.map(() => 0), PT = [], off = o.off || 0;
      const path = d => { const b0 = l3(tP, chF(0), cl(d, 0, 1)); return d < 1 ? [b0[0], b0[1], b0[2]] : chF((d - 1) * 0.112); };
      if (tA) { const a = amK(p + 1); U.setInst(iAm[a], n[a]++, tA, [0.3, 0, 0.4], qA[5]); LS.a1 = tA; } LS.a0 = null;
      const base = mix(path(0)[0], tA ? tA[0] : 0, 0); void base;
      for (let j = p; j >= max(0, p - 8); j--) { const d = p - j + bd * (1 - 0) + off, sP2 = (qP ? (j === p && bd < 0.5 ? qP[5] : 1) : 1); let q = path(d); if (o.fly) q = [q[0] + 0.25 * o.fly, q[1] + 0.35 * o.fly, q[2] + 0.35 * o.fly]; const s = (d > 8.2 ? 1 - sst(8.2, 9, d) : 1) * sP2, a = amK(j); if (n[a] >= 8) continue; U.setInst(iAm[a], n[a]++, q, [j * 1.7, j * 2.1, 0], max(s, 1e-4)); PT.push([q, s]); if (j === p) LS.a0 = q; if (j === max(0, p - 3)) LS.ch = q; }
      iAm.forEach((im, a) => { for (let i = n[a]; i < 8; i++) U.setInst(im, i, [0, 0, 0], null, 1e-4); trim(im); });
      if (tA && bd > 0.6) PT.unshift([tA, 1]); const CN = CT.T[0].n; if (PT.length > 1) { const cu = curve(PT.map(q => q[0])); for (let i = 0; i < CN; i++) { const u = i / (CN - 1), c = cu.getPoint(u); CT.T[0].P.set([c.x, c.y, c.z], i * 3); CT.T[0].R[i] = 0.026 * PT[round(u * (PT.length - 1))][1] + 1e-4; tcc.copy(lin(0xe9dcc0)); CT.T[0].C.set([tcc.r, tcc.g, tcc.b], i * 3); } CT.set(0); } else CT.off(0); CT.done();
      const e = o.end || 0; mRF.visible = e > 0.01 && sc.now === 'ribo'; { const g = ease(cl(e, 0, 1)), k = 1 - g; mRF.position.set(ST + 0.85 * k + 0.5 * open, ORG[1] - 0.02 + 0.45 * k + open * 0.3, ORG[2] + 0.95 * k + open * 0.7); mRF.scale.setScalar(max(1e-3, sst(0, 0.2, e))); }
    };
    const tcc = new THREE.Color();

    /* ---- النسخ: DNA ينفتح داخل الإنزيم، وRNA يطول عند طرفه 3′ ---- */
    const TR = 0.19, TRI = 0.062, W2 = 1.42, TD = tubes([{ n: LOW ? 120 : 230, m: LOW ? 7 : 10 }, { n: LOW ? 120 : 230, m: LOW ? 7 : 10 }], { box: [1.45, 0.4, 0.3] }), TRT = tubes([{ n: LOW ? 70 : 130, m: LOW ? 7 : 10 }], { box: [1.2, 1.4, 0.4] }); K.add(sc.add(dn, TX), TD.geo, vcm(K, 0x2b328c, { r: 0.35 })).frustumCulled = false; K.add(sc.add(mr, TX), TRT.geo, vcm(K, 0x7a1c42, { r: 0.34 })).frustumCulled = false;
    const tB = {}; 'ATGCU'.split('').forEach(k => { tB[k] = inst(k === 'U' ? mr : dn, TX, defer(() => rodGeo(k)), vcm(K, 0x3a3a3a, { r: 0.4 }), 60); });
    const RNAP = [[0xd8973a, 0x4e2a04], [0xe0b45a, 0x5c3a0a], [0xc27a4a, 0x46200c]]; K.add(sc.add(rp, TX), defer(() => protein([{ c: [0, -0.02, -0.42], r: [0.62, 0.52, 0.22], col: RNAP[0], n: 70, sr: 0.08 }, { c: [-0.08, 0.52, -0.1], r: [0.46, 0.2, 0.36], col: RNAP[1], n: 44, sr: 0.08 }, { c: [0.05, -0.56, -0.1], r: [0.52, 0.2, 0.36], col: RNAP[2], n: 44, sr: 0.08 }, { c: [0.5, 0.36, -0.12], r: [0.2, 0.24, 0.3], col: RNAP[0], n: 26, sr: 0.075 }, { c: [-0.52, -0.38, -0.14], r: [0.22, 0.22, 0.28], col: RNAP[1], n: 26, sr: 0.075 }], { cell: 0.05, lowK: 1.5, ao: 0.13, k: 0.08, cut: (d, x, y, z) => smax(smax(d, -rbox(x, y, z, [0, -0.02, 0.3], [2, 0.2, 0.36], 0.12), 0.06), -(hypot(x + 0.4, max(0, 0.1 - z)) - 0.13 + (y > 0 ? 0 : 9)), 0.05) })), vcm(K, 0x5a3a10, { r: 0.44 }));
    const RP = track2([[0.27, -0.02, 0.06], [0.0, -0.02, 0.08], [-0.25, 0.06, 0.14], [-0.42, 0.32, 0.3], [-0.5, 0.7, 0.34], [-0.36, 1.05, 0.28], [-0.05, 1.18, 0.22], [0.2, 1.36, 0.18], [0.1, 1.6, 0.14]], 80), SQT = 'GCATTGACCTAGGTCATACGGCTTAACGTA', sqt = m => SQT[((m % SQT.length) + SQT.length) % SQT.length];
    const txPose = (e, t) => {
      const S = 40 + e * 2.6, bub = x => sst(-0.52, -0.3, x) * sst(0.52, 0.32, x), ph = x => TW * (x / TRI + S) + 0.4, pos = (x, s) => { const a = ph(x) + (s ? 1.25 : -1.25), b = bub(x), h = [cos(a) * TR, -sin(a) * TR]; return [x, mix(h[0], s ? -0.2 : 0.21, b) - 0.02, mix(h[1], 0.04, b)]; }, cn = { A: 0, T: 0, G: 0, C: 0, U: 0 };
      [0, 1].forEach(s => { const T = TD.T[s]; for (let i = 0; i < T.n; i++) { const x = mix(-W2, W2, i / (T.n - 1)), w = 0.5 + 0.5 * cos(2 * PI * (x / TRI + S)); T.P.set(pos(x, s), i * 3); T.R[i] = 0.047 * (0.86 + 0.3 * w); duo(...(s ? COL.s1 : [0x2b78e4, 0x08234e]))(tcc, 0.7 + 0.3 * w); T.C.set([tcc.r, tcc.g, tcc.b], i * 3); } TD.set(s); }); TD.done();
      const rod = (k, a, b, T) => { if (cn[k] < 60) rodInst(tB[k], cn[k]++, a, b, T, 0.026, 0.036); }, f0 = S - floor(S), N = floor(W2 / TRI);
      const len = min(RP.L, 0.34 + e * 2.6 * TRI);
      for (let i = -N; i <= N; i++) { const x = (i + 0.5 - f0) * TRI, m = i + floor(S), k = sqt(m), a = pos(x, 1), b = pos(x, 0), u = bub(x); if (abs(x) > W2 - 0.03) continue; const c = l3(a, b, 'AG'.indexOf(k) >= 0 ? 0.56 : 0.44); if (u < 0.45) { rod(k, a, c, [1, 0, 0]); rod(PAIR[k], b, c, [1, 0, 0]); } else { rod(k, a, [a[0], a[1] + 0.1, a[2]], [1, 0, 0]); rod(PAIR[k], b, [b[0], b[1] - 0.13, b[2]], [1, 0, 0]); } }
      const T = TRT.T[0]; for (let i = 0; i < T.n; i++) { const u = i / (T.n - 1) * len, q = RP.at(u), w = 0.5 + 0.5 * cos(2 * PI * (u / TRI - S)); T.P.set([q[0], q[1] + 0.0, q[2]], i * 3); T.R[i] = 0.042 * (0.86 + 0.28 * w); duo(MRN[0], MRN[1])(tcc, 0.7 + 0.3 * w); T.C.set([tcc.r, tcc.g, tcc.b], i * 3); } TRT.set(0); TRT.done();
      for (let i = 0; i * TRI < len - 0.02; i++) { const u = (i + f0) * TRI; if (u > len - 0.02) continue; const q = RP.at(u), k = PAIR[sqt(floor(S) - i + 4)], kk = k === 'T' ? 'U' : k, near = u < 0.45, n = near ? [0, -1, 0] : [q[4], -q[3], 0]; rod(kk, [q[0], q[1], q[2]], [q[0] + n[0] * 0.1, q[1] + n[1] * 0.1, q[2]], [q[3], q[4], 0]); }
      'ATGCU'.split('').forEach(k => { for (let i = cn[k]; i < 60; i++) U.setInst(tB[k], i, [0, 0, 0], null, 1e-4); trim(tB[k]); }); const z = RP.at(len); LS.r5 = [z[0], z[1], z[2]];
    };

    /* ---- معالجة RNA: إزالة الإنترونات وإضافة الغلاف والذيل ---- */
    const EXL = [0.52, 0.66, 0.52], INL = 1.25, G0 = 0.42, XT = tubes(EXL.map(() => ({ n: LOW ? 26 : 50, m: LOW ? 8 : 13 })), { box: [1.4, 0.3, 0.2] }), IT = tubes([0, 1].map(() => ({ n: LOW ? 40 : 80, m: LOW ? 8 : 13 })), { box: [1.2, 0.8, 0.2] }), RK = 0.072;
    K.add(sc.add(ex, PC), XT.geo, vcm(K, 0x7a1c42, { r: 0.34 })).frustumCulled = false; K.add(sc.add(it, PC), IT.geo, vcm(K, 0x3f4a5c, { r: 0.4 })).frustumCulled = false;
    const capG = defer(() => protein([{ c: [0, 0, 0], r: [0.13, 0.13, 0.13], col: [0x2aa8c4, 0x063c4a], n: 30, sr: 0.05 }, { c: [-0.1, 0.05, 0.02], r: [0.09, 0.1, 0.1], col: [0x4fc4d4, 0x0c4a56], n: 20, sr: 0.045 }], { cell: 0.024, lowK: 1.4 })), mC = K.add(sc.add(cp, PC), capG, vcm(K, 0x0f4a58, { r: 0.4 })); const TLN = 9, iTl = inst(tl, PC, defer(() => tileGeo('A')), vcm(K, 0x1c5a28, { r: 0.38 }), TLN), iTw = inst(tl, PC, defer(() => LTR('A')), iTl.material, TLN), TTb = tubes([{ n: 30, m: LOW ? 7 : 11 }], { box: [0.6, 0.2, 0.2] }); K.add(sc.add(tl, PC), TTb.geo, iTl.material).frustumCulled = false; iTw.userData.noOcclude = true;
    const pcPose = (e, t) => {
      const cut = seg(e, 1.2, 2.2), join = seg(e, 2.0, 3.6), add = seg(e, 3.4, 4.4), tail = seg(e, 4.0, 6), gp = G0 * (1 - join), tot = EXL[0] + EXL[1] + EXL[2] + 2 * gp, x0 = -tot / 2 - 0.36 * tail + 0.04, wv = x => 0.05 * sin(x * 3.2 + t * 0.7), Y = -0.22, ends = []; let x = x0;
      EXL.forEach((l, k) => { const T = XT.T[k], c = duo(...[MRN, [0xf0752a, 0x5a2204], [0xc43ab8, 0x420a3e]][k]); for (let i = 0; i < T.n; i++) { const u = x + l * i / (T.n - 1), w = 0.5 + 0.5 * sin(u * 60); T.P.set([u, Y + wv(u), 0], i * 3); T.R[i] = RK * (0.95 + 0.07 * w); c(tcc, 0.72 + 0.28 * w); T.C.set([tcc.r, tcc.g, tcc.b], i * 3); } XT.set(k); ends.push([x, x + l]); x += l + gp; }); XT.done();
      [0, 1].forEach(k => { const T = IT.T[k], a = ends[k][1] + 0.01, b = ends[k + 1][0] - 0.01, mx = (a + b) / 2, away = seg(e, 1.9, 3.6), pinch = 0.09 * cut, w = mix((b - a) / 2, pinch, cut), c = duo(0x8d9bb4, 0x1e2838); for (let i = 0; i < T.n; i++) { const u = i / (T.n - 1), an = PI * (1 - u), hx = cos(an) * (w * (1 - sin(an)) + 0.27 * sin(an)), hy = 0.72 * pow(sin(an), 0.8), q = 0.5 + 0.5 * sin(u * 70); T.P.set([mx + hx + (k ? 0.2 : -0.2) * away, Y + wv(mx) + hy + 0.55 * away, 0.12 * away + 0.05 * sin(u * 9)], i * 3); T.R[i] = RK * 0.82 * (0.95 + 0.07 * q) * (1 - 0.999 * sst(0.75, 1, away)); c(tcc, 0.72 + 0.28 * q); T.C.set([tcc.r, tcc.g, tcc.b], i * 3); } IT.set(k); LS['in' + k] = [mx + (k ? 0.2 : -0.2) * away, Y + 0.72 + 0.55 * away, 0.12]; LS.inOn = away < 0.7; }); IT.done();
      mC.position.set(x0 - 0.06 - 0.7 * (1 - add), Y + wv(x0) + 0.5 * (1 - add), 0.3 * (1 - add)); mC.scale.setScalar(max(add, 1e-3)); LS.cap = [mC.position.x, mC.position.y, 0.14]; LS.capOn = add > 0.5;
      const xe = ends[2][1], len = 0.95 * tail, T = TTb.T[0]; if (len > 0.03) { for (let i = 0; i < T.n; i++) { const u = xe + len * i / (T.n - 1); T.P.set([u, Y + wv(u), 0], i * 3); T.R[i] = RK * 0.6; duo(COL.A[0], COL.A[1])(tcc, 0.9); T.C.set([tcc.r, tcc.g, tcc.b], i * 3); } TTb.set(0); } else TTb.off(0); TTb.done();
      for (let i = 0; i < TLN; i++) { const u = xe + 0.1 + i * 0.103, s = 0.72 * sst(u - 0.02, u + 0.05, xe + len); U.setInst(iTl, i, [u, Y + wv(u) - 0.1, 0], null, max(s, 1e-4)); U.setInst(iTw, i, [u, Y + wv(u) - 0.1, 0.034], null, max(s, 1e-4)); } LS.tl = [xe + 0.5, Y + wv(xe + 0.5) - 0.1, 0.05]; LS.tlOn = tail > 0.6; LS.e2 = [(ends[1][0] + ends[1][1]) / 2, Y, 0.09]; LS.e1 = [(ends[0][0] + ends[0][1]) / 2, Y, 0.09];
    };

    /* ---- التسميات ---- */
    let step = -1; const L = labels(K, B), Q = [], now = s => sc.now === s, tk = (p, x, on, f) => Q.push([L.add(p, x, on), f]), R0 = (...a) => () => now('ribo') && a.indexOf(step) >= 0, HE = () => now('ribo') && step < 0;
    tk(lg, 'وحدة بناء كبيرة', () => HE() || R0(2)(), () => [-0.85, 0.75 + gl.position.y, 0.32]); tk(sm, 'وحدة بناء صغيرة', () => HE() || R0(2)(), () => [0.62, -0.95 + gs.position.y, 0.42]);
    tk(sE, 'الموقع E', () => HE() || R0(5, 6)(), () => [-ST - 0.12, 0.42, 0.0]); tk(sP, 'الموقع P', () => HE() || R0(2, 5, 6)(), () => [-0.12, 0.28 + gl.position.y, 0.02]); tk(sA, 'الموقع A', () => HE() || R0(3, 5, 6)(), () => [ST + 0.13, 0.42, 0.0]);
    tk(ch, 'عديد الببتيد', () => HE() || R0(6, 7)(), () => { const q = LS.ch || [0, 1.3, 0]; return [q[0], q[1], q[2] + 0.08]; }); tk(mr, 'mRNA', () => HE() || R0(2)(), () => [LS.m3[0] - 0.12, LS.m3[1], LS.m3[2] + 0.05]);
    tk(co, 'كودون البدء AUG', R0(2), () => [-TW2, MY + 0.1, 0.16]); tk(an, 'الكودون المضاد UAC', R0(2), () => [-TW2, -0.18, 0.16]); tk(co, 'الكودون UUU', R0(3), () => [ST + TW2, MY + 0.1, 0.16]); tk(an, 'الكودون المضاد AAA', R0(3), () => [ST + TW2, -0.18, 0.17]); tk(tr, 'tRNA', () => R0(3)() || HE(), () => [step < 0 ? 0.06 : ST + 0.06, 0.45, 0.2]);
    tk(ch, 'ميثيونين', R0(2, 3, 4), () => { const q = LS.a0 || [0, 0, 0]; return [q[0] - 0.03, q[1], q[2] + 0.08]; }); tk(ch, 'فينيل ألانين', R0(3, 4), () => { const q = LS.a1 || [0, 0, 0]; return [q[0] + 0.03, q[1], q[2] + 0.08]; });
    tk(co, 'كودون انتهاء UAA', R0(7), () => [ST + TW2, MY + 0.1 - (LS.dr || 0), 0.16]); tk(rf, 'عامل إطلاق', () => R0(7)() && mRF.visible, () => [mRF.position.x + 0.1, mRF.position.y + 0.25, mRF.position.z + 0.17]);
    const tx = () => now('tx'), pc = () => now('proc'); tk(rp, 'إنزيم بلمرة RNA', tx, () => [0.45, 0.48, 0.2]); tk(dn, 'شريط DNA القالب', tx, () => [0.1, -0.22, 0.1]); tk(mr, 'mRNA', () => tx() && LS.r5 && LS.r5[1] > 0.5, () => [-0.5, 0.66, 0.38]); tk(mr, 'الطرف 5′', tx, () => LS.r5); tk(mr, 'الطرف 3′', tx, () => [0.27, -0.02, 0.1]);
    tk(ex, 'إكسون', pc, () => LS.e1); tk(ex, 'إكسون', pc, () => LS.e2); tk(it, 'إنترون', () => pc() && LS.inOn, () => LS.in0); tk(cp, 'غلاف واق على 5′', () => pc() && LS.capOn, () => LS.cap); tk(tl, 'ذيل عديد الأدينين على 3′', () => pc() && LS.tlOn, () => LS.tl);

    /* ================= الحركة والخطوات ================= */
    B.root.rotation.set(0.05, 0, 0);
    const fr = framer(B), CY = 7, MAP = ['tx', 'proc'], FC = [[[0, 0.42, 0], 1.55], [[0, 0.12, 0], 1.42], [[0, 0.2, 0], 1.95], [[0.2, 0.15, 0], 1.15], [[0.22, 0.45, 0], 0.98], [[0, 0.2, 0], 1.3], [[0, 0.25, 0], 1.8], [[0.05, 0.25, 0], 1.95]]; let last = null, t0 = 0;
    const run = (t, e) => {
      const s = sc.now; if (s === 'tx') txPose(e, t); else if (s === 'proc') pcPose(e, t); else if (step < 0) { const q = 9.4 + t / CY; stopJ = 1e9; ribo(floor(q), q - floor(q), t); }
      else { stopJ = step === 7 ? 6 : 1e9; const o = { noE: step < 5 }; if (step === 2) ribo(0, 0, t, { open: 1 - seg(e, 0.4, 2.2) * 1.0, ini: seg(e, 2.2, 4.4), noA: true }); else if (step === 3) ribo(0, mix(0, 0.42, cl(e / 3.4, 0, 1)), t, o); else if (step === 4) ribo(0, mix(0.4, 0.6, cl((e - 0.8) / 2, 0, 1)), t, o); else if (step === 5) { const q = 0.6 + min(e, 8) / 6; ribo(q < 1 ? 0 : 1, q < 1 ? q : min(0.42, q - 1), t, {}); } else if (step === 6) { const q = 1 + e / 5; ribo(floor(q), q - floor(q), t); } else { const u = seg(e, 4.6, 7); ribo(5, 0, t, { noE: true, end: cl(e / 2.4, 0, 1), fly: seg(e, 2.6, 6), open: u * 0.8, drop: u * 0.28 }); } }
      Q.forEach(q => { if (q[0].on()) { const v = q[1](); if (v) q[0].at(...v); } }); L.tick();
    }, STILL = [12, 9, 6, 6, 6, 9, 14, 3.6];
    const go = (i, k) => { step = i; t0 = last === null ? 0 : last; sc.set(MAP[i] || (i < 0 && k && k !== 'all' && sc.of(k)) || 'ribo'); const s = sc.now; if (i < 0) fr.go(s === 'ribo' ? [0, 0.18, 0] : FC[s === 'tx' ? 0 : 1][0], LOW ? 1.55 : s === 'ribo' ? 1.9 : 1.6); else fr.go(FC[i][0], FC[i][1] * (LOW ? 0.92 : 1)); run(last || 0, i < 0 || !B.upd ? STILL[max(0, i)] : 0); };
    K.idle(B, t => { last = t; run(t, step < 0 ? 12 : t - t0); fr.tick(t); });
    B.root.userData.onActive10 = k => { if (step < 0) go(-1, k); };
    const RB = ['large', 'small', 'siteA', 'siteP', 'siteE', 'mrna', 'codon', 'trna', 'anti', 'chain'];
    K.views(B, {
      xray: ['large', 'small', 'rnap'],
      cutaway: { parts: ['large', 'small'], normal: [0, 0, -1], point: [0, 0, ZC + 0.012] },
      steps: [
        { caption: 'النسخ: ينفك التواء DNA جزئيا في النواة، ويتحرك إنزيم بلمرة RNA على السلسلة القالب في الاتجاه من 3′ إلى 5′، فيصنع mRNA في الاتجاه من 5′ إلى 3′، ويحل اليوراسيل محل الثايمين.', sourcePage: 278, parts: ['dna', 'rnap', 'mrna'] },
        { caption: 'معالجة mRNA الأولي قبل أن يغادر النواة: تزال الإنترونات وتبقى الإكسونات، ويضاف غلاف واق على النهاية 5′ وذيل عديد الأدينين على النهاية 3′.', sourcePage: 278, parts: ['exon', 'intron', 'cap', 'tail'] },
        { caption: 'بدء الترجمة: تجتمع وحدتا الرايبوسوم وترتبطان بـ mRNA، ثم يرتبط tRNA الذي يحمل الميثيونين بكودون البدء AUG في الموقع P.', sourcePage: 281, parts: RB },
        { caption: 'يتحرك tRNA ثان نحو الموقع A الذي يحوي الكودون UUU، وكودونه المضاد AAA، وهو يحمل الحمض الأميني فينيل ألانين.', sourcePage: 281, parts: RB },
        { caption: 'يعمل جزء من rRNA في الرايبوسوم عمل إنزيم محفز لتكوين رابطة بين الحمض الأميني الجديد في الموقع A والحمض الأميني في الموقع P.', sourcePage: 281, parts: RB },
        { caption: 'يتحرك الرايبوسوم فينتقل tRNA من الموقع A إلى الموقع P، وينتقل الذي كان في P إلى الموقع E حيث يغادر الرايبوسوم، ثم يدخل tRNA جديد الموقع A.', sourcePage: 281, parts: RB },
        { caption: 'تستمر إضافة الأحماض الأمينية وربطها بالتتابع الذي يحدده mRNA، فتطول سلسلة عديد الببتيد.', sourcePage: 282, parts: RB },
        { caption: 'الانتهاء: يدخل الموقع A كودون انتهاء ليس له كودون مضاد، فتحرر عوامل الإطلاق mRNA من آخر tRNA ثم تتفكك وحدات بناء الرايبوسوم.', sourcePage: 282, parts: [...RB, 'release'] }
      ],
      onStep: i => go(i)
    });
    go(-1);
  });

  /* =================================================================
   * 10-4 التنظيم الجيني والطفرة (ص 283–292)
   * ================================================================= */
  const SQ1X = 'GATTCAGCATCGGATACCTGACTTGCAGTC';
  /* جزء من هندسة بمدى من الفهرس، برؤوسه وحدها */
  function sliceGeo(g, i0, i1) { const ix = g.index.array, A = ['position', 'normal', 'color'].map(n => g.attributes[n].array), O = [[], [], []], I = [], M = new Map(); for (let i = i0; i < i1; i++) { let q = M.get(ix[i]); if (q === undefined) { q = O[0].length / 3; M.set(ix[i], q); O.forEach((o, k) => o.push(A[k][ix[i] * 3], A[k][ix[i] * 3 + 1], A[k][ix[i] * 3 + 2])); } I.push(q); } return geom(O[0], O[1], O[2], I); }
  /* قطعة من حلزون ثابت بين الكسرين a وb من طوله */
  function piece(d, a, b, cols) { const cp = LOW ? 2 : 3, one = g => { const nr = g.userData.nr, per = g.index.count / (nr - 1), n = nr - 2 * cp; return sliceGeo(g, (a <= 0 ? 0 : cp + round(a * (n - 1))) * per, (b >= 1 ? nr - 1 : cp + round(b * (n - 1))) * per); }, G = [one(d.a), one(d.b)]; G.forEach(g => cols && tint(g, (C, ao) => C.copy(lin(cols[1])).lerp(lin(cols[0]), ao), (x, y, z, i) => 0.92)); const per = d.bases.index.count / d.N; G.push(sliceGeo(d.bases, round(a * d.N) * per, round(b * d.N) * per)); return U.merge(G); }
  const EX4 = { order: [], axis: [0, 1, 0], gap: 0.03, fixed: ['regulator', 'promoter', 'operator', 'genes', 'dna', 'mrna', 'activator', 'factors', 'repressor', 'sirna', 'complex', 'normal', 'mutated', 'amino', 'changed', 'uv', 'thymine'], out: { rnap: [-1, 0, 0] } };
  D('b22_10_4', {
    name: 'التنظيم الجيني والطفرات', chapter: 10, lesson: '10-4', sourcePage: 283, explode: EX4,
    alt: 'مجسم لقطعة من DNA تمثل المنطقة الفعالة في البكتيريا بأجزائها الملونة: الجين المنظم والمحفز والمشغل والجينات، وعليها إنزيم بلمرة RNA ينسخ mRNA، ثم خطوات تبين عمل المشغل مفتاحا للنسخ، والبروتينات النشطة والمثبطة وتداخل RNA في الخلايا حقيقية النوى، وأنواع الطفرات من استبدال وإضافة وحذف.'
  }, (K, B) => {
    const sc = scenes(B), OP = ['op'], EU = ['euk'], RI = ['rnai'], MU = ['mut'], UV = ['uv'], tc = new THREE.Color(), nv = V(0, 0, 0);
    const rg = K.part(B, 'regulator', 'الجين المنظم', 283, 'من أجزاء المنطقة الفعالة، إلى جانب المشغل والمحفز والجينات التي تشفر البروتينات.', [0, 1, 0], 0.4), pt = K.part(B, 'promoter', 'المحفز', 283, 'قطعة من DNA تقع حيث يرتبط إنزيم بلمرة RNA مع بداية جزيء DNA.', [0, 1, 0], 0.4), op = K.part(B, 'operator', 'المشغل', 283, 'قطعة من DNA تعمل عمل مفتاح لبدء النسخ وإيقافه.', [0, 0, 1], 0.4), ge = K.part(B, 'genes', 'الجينات التي تشفر البروتينات', 283, 'تشفر بروتينات ضرورية لعملية أيض محددة.', [0, -1, 0], 0.4);
    const po = K.part(B, 'rnap', 'إنزيم بلمرة RNA', 283, 'يرتبط مع DNA عند المحفز وينسخ الجينات.', [0, 0, 1], 0.4), mr = K.part(B, 'mrna', 'mRNA', 284, 'ناتج النسخ، ويؤدي تقطيعه في السيتوبلازم إلى منع ترجمته.', [0, 0, 1], 0.4), dn = K.part(B, 'dna', 'DNA', 284, 'تطوى سلسلته بفعل البروتينات النشطة، وترتبط بمواقع محددة عليه البروتينات المنظمة.', [0, 0, -1], 0.4);
    const tf = K.part(B, 'factors', 'عوامل النسخ', 284, 'بروتينات تكون مركبات معقدة تنظم إنزيم بلمرة RNA وتوجه ارتباطه.', [1, 0, 0], 0.4), ac = K.part(B, 'activator', 'البروتينات النشطة', 284, 'تطوي جزيء DNA فتجعل مواقع المحفزات قريبة من المركب المعقد، فتزيد سرعة نسخ الجين.', [0, 1, 0], 0.4), re = K.part(B, 'repressor', 'البروتينات المثبطة', 284, 'ترتبط مع مواقع محددة على DNA فتمنع ارتباط المحفزات.', [0, 1, 0], 0.4);
    const si = K.part(B, 'sirna', 'RNA المتداخل الصغير', 284, 'سلسلة مفردة صغيرة ترتبط مع مقاطع محددة على mRNA.', [0, 1, 0], 0.4), cx = K.part(B, 'complex', 'معقد بروتين', 284, 'يرتبط به RNA المتداخل الصغير، ويؤديان إلى تقطيع mRNA.', [0, 0, -1], 0.4);
    const nm = K.part(B, 'normal', 'التسلسل الطبيعي', 285, 'تسلسل القواعد النيتروجينية قبل الطفرة.', [0, 1, 0], 0.4), mu = K.part(B, 'mutated', 'التسلسل بعد الطفرة', 285, 'الطفرة تغير دائم في DNA الخلية.', [0, -1, 0], 0.4), am = K.part(B, 'amino', 'الأحماض الأمينية', 285, 'يتغير نوعها أو ترتيبها حين تتغير الشفرة الوراثية.', [0, 0, 1], 0.4), hg = K.part(B, 'changed', 'زوج القواعد المتغير', 285, 'تتضمن الطفرات النقطية تغيرا في زوج واحد من القواعد.', [0, 0, 1], 0.4);
    const uv = K.part(B, 'uv', 'الأشعة فوق البنفسجية', 288, 'طاقتها أقل من أشعة X، ويمكن أن تربط قواعد الثايمين المتجاورة معا.', [1, 1, 0], 0.4), th = K.part(B, 'thymine', 'ثايمين', 288, 'قاعدتان متجاورتان ارتبطتا معا بدلا من ارتباطهما بالقواعد المتممة، فانحنى جزيء DNA.', [0, 0, 1], 0.4);
    const inst = (p, s, g, m, n) => imesh(K, sc.add(p, s), g, m, n), dyn = (p, s, n, m, glow, box) => { const T = tubes(Array.from({ length: m }, () => ({ n, m: LOW ? 7 : 11 })), { box: box || [1.2, 1.4, 0.4] }); K.add(sc.add(p, s), T.geo, vcm(K, glow, { r: 0.35 })).frustumCulled = false; return T; };
    const fillT = (T, k, f) => { const t = T.T[k]; for (let i = 0; i < t.n; i++) { const q = f(i / (t.n - 1), tc); t.P.set([q[0], q[1], q[2]], i * 3); t.R[i] = q[3]; t.C.set([tc.r, tc.g, tc.b], i * 3); } T.set(k); };

    /* ---- المنطقة الفعالة: حلزون واحد متصل مقسم إلى قطع ملونة ---- */
    const WAY = [[-1.12, 1.2, 0], [-0.4, 1.32, 0.04], [0.5, 1.22, 0], [1.02, 0.95, 0], [1.05, 0.5, 0], [0.62, 0.2, 0.02], [-0.1, 0.16, 0.04], [-0.75, 0.02, 0.02], [-1.08, -0.36, 0], [-0.82, -0.82, 0], [-0.15, -0.96, 0.03], [0.5, -0.92, 0.02], [1.12, -1.08, 0]], ZN = { reg: [0.05, 0.235], pro: [0.36, 0.45], ope: [0.465, 0.545] , g1: [0.56, 0.69], g2: [0.705, 0.83], g3: [0.845, 0.965] };
    const OR = 0.185, OD = duplex(WAY, { R: OR, rise: 0.0605, tw: TW, seq: SQ1X, rb: 0.05, spn: LOW ? 2 : 3 }); [OD.a, OD.b].forEach(g => { g.userData.nr = floor(OD.N) * (LOW ? 2 : 3) + 1 + 2 * (LOW ? 2 : 3); });
    const PL = [0x8f9db3, 0x232c3c], ZC = { reg: [0x9a55d6, 0x2f0f52], pro: [0xf08a1e, 0x642a02], ope: [0x2fb84a, 0x0a4016], g1: [0x3a62ea, 0x0e1c5a], g2: [0x1c9fd0, 0x063a52], g3: [0x14a890, 0x043c34] }, goD = sc.add(dn, OP), mPl = vcm(K, 0x3a4352, { r: 0.38 });
    [[0, 0.05], [0.235, 0.36], [0.45, 0.465], [0.545, 0.56], [0.69, 0.705], [0.83, 0.845], [0.965, 1]].forEach((q, i, A) => { if (i === 0) K.add(goD, U.merge(A.map(z => piece(OD, z[0], z[1], PL))), mPl); });
    const zone = (p, k, gl) => { const m = vcm(K, gl, { r: 0.34 }); K.add(sc.add(p, OP), piece(OD, ZN[k][0], ZN[k][1], ZC[k]), m); return m; }; zone(rg, 'reg', 0x4a2070); zone(pt, 'pro', 0x7a4006);
    K.add(sc.add(ge, OP), U.merge(['g1', 'g2', 'g3'].map(k => piece(OD, ZN[k][0], ZN[k][1], ZC[k]))), vcm(K, 0x143a78, { r: 0.34 })); const opG = sc.add(op, OP), gOn = K.add(opG, piece(OD, ZN.ope[0], ZN.ope[1], ZC.ope), vcm(K, 0x0f5a20, { r: 0.34 })), gOff = K.add(opG, piece(OD, ZN.ope[0], ZN.ope[1], [0xe0202c, 0x52060c]), vcm(K, 0x7a0c14, { r: 0.34 })); [OD.a, OD.b, OD.bases].forEach(g => g.dispose());
    const wayC = track2(WAY, 160), slot = (x, y, z, r) => z > 0 ? abs(x) - r : hypot(x, z) - r;
    const PC = [[0xe0a03c, 0x552e06], [0xeab95e, 0x60400e], [0xc87c48, 0x48200c]], polG = protein([{ c: [0, 0, -0.27], r: [0.34, 0.38, 0.18], col: PC[0], n: 60, sr: 0.07 }, { c: [0.33, 0.04, -0.05], r: [0.15, 0.33, 0.24], col: PC[1], n: 40, sr: 0.07 }, { c: [-0.33, -0.02, -0.03], r: [0.15, 0.32, 0.25], col: PC[2], n: 40, sr: 0.07 }, { c: [0.1, 0.34, -0.22], r: [0.24, 0.14, 0.17], col: PC[2], n: 26, sr: 0.065 }, { c: [-0.12, -0.33, -0.22], r: [0.22, 0.14, 0.17], col: PC[1], n: 26, sr: 0.065 }], { cell: 0.038, lowK: 1.5, cut: (d, x, y, z) => smax(d, -slot(x, y, z, OR + 0.04), 0.05) }), mPo = vcm(K, 0x5a3a10, { r: 0.42 }), gPo = new THREE.Group(); sc.add(po, OP).add(gPo); K.add(gPo, polG, mPo);
    const frame = (P, u) => { const a = P.at(u); return new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.atan2(-a[3], a[4])); };
    const RT = dyn(mr, OP, LOW ? 70 : 150, 1, 0x7a1c42), LS = {};
    const opPose = (e, t, mode) => {
      const u0 = wayC.L * 0.4, u1 = wayC.L * 0.95, on = mode === 'on', c = on ? e % 13 : 0, gone = on ? sst(12, 12.8, c) : 0, u = on ? mix(u0, u1, ease(cl((c - 1) / 10, 0, 1))) : u0 + (mode === 'off' ? 0.02 * sin(t * 4) : 0), p = wayC.at(u);
      gPo.position.set(p[0], p[1], p[2]); gPo.quaternion.copy(frame(wayC, u)); gPo.scale.setScalar(on ? max(1e-3, sst(0, 0.7, c) * (1 - gone)) : 1); LS.po = [p[0], p[1], p[2]];
      gOn.visible = sc.now === 'op' && mode !== 'off'; gOff.visible = sc.now === 'op' && mode === 'off';
      const len = min((u - u0) * 0.55, 1.75); LS.rn = null;
      if (on && len > 0.1) { const lift = q => 0.3 * sst(0, 0.25, q) , pts = q => { const a = LS.po, f = sst(0.1, 0.6, q), g = sst(0, 0.35, q); return [a[0] - 0.12 - q * 0.62 + 0.07 * sin(q * 5.2 + t * 0.7) * f, a[1] + 0.02 + 0.52 * g + 0.055 * sin(q * 5.6 + 0.4 + t * 0.5) * f, a[2] + 0.05 + lift(q) + 0.05 * sin(q * 6)]; }; fillT(RT, 0, (k, C) => { const q = k * len, a = pts(q), w = 0.5 + 0.5 * sin(q * 95); duo(MRN[0], MRN[1])(C, 0.7 + 0.3 * w); return [a[0], a[1], a[2], (0.045 + 0.008 * w) * (1 - gone) + 1e-4]; }); LS.rn = pts(len * 0.7); } else RT.off(0); RT.done();
    };

    /* ---- حقيقية النوى: DNA ينطوي فيقترب البروتين النشط من المركب المعقد ---- */
    const WO = [[-1.15, 1.25, 0], [-0.95, 0.85, 0], [-0.98, 0.35, 0], [-0.92, -0.2, 0], [-0.6, -0.7, 0], [0.0, -0.86, 0], [0.6, -0.8, 0], [1.2, -0.78, 0]], WF = [[1.05, 1.0, 0], [0.55, 0.62, 0], [-0.05, 0.42, 0], [-0.72, 0.3, 0], [-1.0, -0.22, 0], [-0.62, -0.72, 0], [0.18, -0.84, 0], [1.05, -0.8, 0]];
    const EN = LOW ? 130 : 260, ET = dyn(dn, EU, EN, 2, 0x2b328c), eB = {}; 'ATGC'.split('').forEach(k => { eB[k] = inst(dn, EU, defer(() => rodGeo(k)), vcm(K, 0x3a3a3a, { r: 0.4 }), 60); });
    const PR2 = (cols, o) => defer(() => protein(cols, Object.assign({ cell: 0.036, lowK: 1.5, cut: (d, x, y, z) => smax(d, -slot(x, y, z, OR + 0.035), 0.05) }, o || {})));
    const gP2 = new THREE.Group(), gTf = new THREE.Group(), gAc = new THREE.Group(), gRe = new THREE.Group(); sc.add(po, EU).add(gP2); K.add(gP2, polG, mPo); sc.add(tf, EU).add(gTf); sc.add(ac, EU).add(gAc); sc.add(re, EU).add(gRe);
    K.add(gTf, PR2([{ c: [-0.28, 0.05, -0.02], r: [0.13, 0.22, 0.2], col: [0x3fa8d8, 0x0a3a56], n: 28, sr: 0.055 }, { c: [0.02, 0.02, -0.28], r: [0.24, 0.24, 0.13], col: [0x5a7fe0, 0x142660], n: 34, sr: 0.055 }, { c: [0.3, 0.32, -0.1], r: [0.16, 0.15, 0.16], col: [0x7a62dc, 0x20145c], n: 22, sr: 0.05 }, { c: [0.26, -0.3, -0.1], r: [0.15, 0.14, 0.15], col: [0x3fa8d8, 0x0a3a56], n: 22, sr: 0.05 }]), vcm(K, 0x1c4a6a, { r: 0.42 }));
    K.add(gAc, PR2([{ c: [0, 0, -0.26], r: [0.24, 0.24, 0.13], col: [0x35b552, 0x0a3f18], n: 36, sr: 0.058 }, { c: [-0.28, 0.02, -0.02], r: [0.12, 0.23, 0.2], col: [0x7cc83e, 0x234a0c], n: 28, sr: 0.055 }, { c: [0.28, -0.02, -0.02], r: [0.12, 0.23, 0.2], col: [0x35b552, 0x0a3f18], n: 28, sr: 0.055 }]), vcm(K, 0x1a5a24, { r: 0.42 }));
    K.add(gRe, PR2([{ c: [0, 0, -0.26], r: [0.26, 0.27, 0.13], col: [0xd02c3c, 0x4a0810], n: 38, sr: 0.06 }, { c: [-0.3, 0.02, 0.0], r: [0.13, 0.26, 0.23], col: [0xe2543a, 0x581808], n: 30, sr: 0.058 }, { c: [0.3, -0.02, 0.0], r: [0.13, 0.26, 0.23], col: [0xd02c3c, 0x4a0810], n: 30, sr: 0.058 }]), vcm(K, 0x6a141c, { r: 0.42 }));
    const euPose = (e, t, inh) => {
      const fo = inh ? 0 : seg(e, 1.4, 4.2), pts = WO.map((p, i) => l3(p, WF[i], fo)), P = track2(pts, 60), rise = 0.0605, N = floor(P.L / rise), at = (u, s) => { const a = P.at(u), ph = u / rise * TW + 0.5 + s * 1.25, c = cos(ph) * OR, z = sin(ph) * OR; return [a[0] - a[4] * c, a[1] + a[3] * c, a[2] + z]; }, cn = { A: 0, T: 0, G: 0, C: 0 };
      [0, 1].forEach(s => fillT(ET, s, (q, C) => { const u = q * P.L, w = 0.5 + 0.5 * cos(2 * PI * u / rise), p = at(u, s ? 1 : -1); duo(...(s ? COL.s2 : COL.s1))(C, 0.7 + 0.3 * w); return [p[0], p[1], p[2], 0.047 * (0.86 + 0.3 * w)]; })); ET.done();
      for (let i = 0; i < N; i++) { const u = (i + 0.5) * rise, k = SQ1X[i % SQ1X.length], a = at(u, -1), b = at(u, 1), p = P.at(u), T = [p[3], p[4], 0], c = l3(a, b, 'AG'.indexOf(k) >= 0 ? 0.56 : 0.44); [[k, a], [PAIR[k], b]].forEach(q => { if (cn[q[0]] < 60) rodInst(eB[q[0]], cn[q[0]]++, q[1], c, T, 0.026, 0.036); }); }
      'ATGC'.split('').forEach(k => { for (let i = cn[k]; i < 60; i++) U.setInst(eB[k], i, [0, 0, 0], null, 1e-4); trim(eB[k]); });
      const put = (g, u, dx, dy, dz, s) => { const p = P.at(u); g.position.set(p[0] + dx, p[1] + dy, p[2] + dz); g.quaternion.copy(frame(P, u)); g.scale.setScalar(max(s, 1e-3)); return [g.position.x, g.position.y, g.position.z]; };
      const uA = P.L * 0.24, uP = P.L * (inh ? 0.82 : 0.82 + 0.1 * sst(5, 11, e)), wob = 0.03 * sin(t * 1.4);
      LS.p2 = put(gP2, uP, 0, 0, 0, 1); LS.tf = put(gTf, P.L * 0.635, 0, 0, 0, 1);
      const off = inh ? seg(e, 1.2, 3) : 1 - seg(e, 0, 1.2); LS.ac = put(gAc, uA, inh ? 1.0 * off + 0.3 * off * wob : 0.8 * off, inh ? 0.12 * off + wob * off : 0.4 * off, 0.3 * off, 1); LS.re = put(gRe, uA, -0.9 * (1 - seg(e, 0.4, 2.4)) * 0.9, 0.5 * (1 - seg(e, 0.4, 2.4)), 0.8 * (1 - seg(e, 0.4, 2.4)), inh ? sst(0.2, 0.8, e) : 0);
    };

    /* ---- تداخل RNA: السلسلة الصغيرة والمعقد يقطعان mRNA ---- */
    const NTL = 24, RT2 = dyn(mr, RI, LOW ? 50 : 100, 2, 0x7a1c42, [1.5, 0.5, 0.3]), ST2 = dyn(si, RI, LOW ? 26 : 50, 1, 0x0d5a52, [0.5, 0.3, 0.2]), KB = ['A', 'U', 'G', 'C', 'T'], tG = {}, letr = LT(0.105, 0.0125), GLW = { A: 0x1c5a28, U: 0x43206a, G: 0x6a500c, C: 0x164a78, T: 0x6a1c26 }; KB.forEach(k => { tG[k] = defer(() => tileGeo(k)); });
    const lets = {}; KB.forEach(k => { lets[k] = defer(() => letr(k)); }); const bank = (p, s, n) => { const o = { t: {}, l: {}, n: {} }; KB.forEach(k => { const m = vcm(K, GLW[k], { r: 0.38 }); o.t[k] = inst(p, s, tG[k], m, n); o.l[k] = inst(p, s, lets[k], m, n); o.l[k].userData.noOcclude = true; }); o.begin = () => KB.forEach(k => { o.n[k] = 0; }); o.put = (k, x, y, z, sc2, a) => { if (sc2 < 0.02 || o.n[k] >= n) return; const i = o.n[k]++; U.setInst(o.t[k], i, [x, y, z], [0, 0, a || 0], sc2); U.setInst(o.l[k], i, [x, y, z + 0.044 * sc2], [0, 0, a || 0], sc2); }; o.end = () => KB.forEach(k => { for (let i = o.n[k]; i < n; i++) { U.setInst(o.t[k], i, [0, 0, 0], null, 1e-4); U.setInst(o.l[k], i, [0, 0, 0], null, 1e-4); } trim(o.t[k]); trim(o.l[k]); }); return o; };
    const bM = bank(mr, RI, 8), bS = bank(si, RI, 6), MS = 'GCAUGGCUACGUUA', CM = { A: 'U', U: 'A', G: 'C', C: 'G' }, gCx = new THREE.Group(); sc.add(cx, RI).add(gCx);
    K.add(gCx, defer(() => protein([{ c: [0, 0.05, -0.44], r: [0.82, 0.62, 0.26], col: [0x6a7fd8, 0x18225a], n: 90, sr: 0.09 }, { c: [-0.52, 0.55, -0.16], r: [0.4, 0.26, 0.36], col: [0x8a68d6, 0x25145a], n: 44, sr: 0.085 }, { c: [0.45, 0.58, -0.18], r: [0.42, 0.28, 0.36], col: [0x5a9ad8, 0x123a5c], n: 44, sr: 0.085 }, { c: [-0.42, -0.56, -0.2], r: [0.4, 0.22, 0.34], col: [0x5a9ad8, 0x123a5c], n: 40, sr: 0.085 }, { c: [0.48, -0.55, -0.2], r: [0.38, 0.22, 0.34], col: [0x8a68d6, 0x25145a], n: 40, sr: 0.085 }], { cell: 0.055, lowK: 1.45, ao: 0.14, k: 0.09, cut: (d, x, y, z) => smax(d, -(sqrt(pow(max(abs(y - 0.0) - 0.2, 0), 2) + pow(max(-0.1 - z, 0), 2)) - 0.12), 0.06) })), vcm(K, 0x2a3470, { r: 0.44 }));
    const riPose = (e, t) => {
      const bind = seg(e, 0.6, 2.6), ct = seg(e, 3.6, 4.2), away = seg(e, 4.2, 7.5), y0 = -0.17, wv = x => 0.04 * sin(x * 3 + t * 0.8) * sst(0.6, 1.4, abs(x)), sgn = [-1, 1], S1 = 0.185;
      bM.begin(); bS.begin(); gCx.position.set(0, 0.85 * (1 - bind), 0.0); const cy = 0.85 * (1 - bind);
      sgn.forEach((g, k) => fillT(RT2, k, (q, C) => { const x = g * mix(0.0 + 0.03 * ct, 1.42, q), w = 0.5 + 0.5 * sin(x * 34); duo(MRN[0], MRN[1])(C, 0.72 + 0.28 * w); return [x + g * 0.26 * away, y0 + wv(x) - 0.55 * away * sst(0, 1, q) * 0.6 - 0.2 * away, 0.06 + 0.25 * away, (0.045 + 0.005 * w) * (1 - 0.6 * sst(5.5, 7.5, e))]; })); RT2.done();
      for (let i = 0; i < 14; i++) { const x = (i - 6.5) * S1, g = x < 0 ? -1 : 1, q = abs(x) / 1.42, k = MS[i], s = 1.1 * (1 - 0.6 * sst(5.5, 7.5, e)); bM.put(k, x + g * 0.26 * away, y0 + 0.02 + THT(k) / 2 * 1.1 + wv(x) - 0.55 * away * sst(0, 1, q) * 0.6 - 0.2 * away, 0.06 + 0.25 * away, s); }
      const yS = y0 + 0.44 + cy + 0.02; fillT(ST2, 0, (q, C) => { const x = mix(-0.68, 0.68, q), w = 0.5 + 0.5 * sin(x * 34); duo(COL.s2[0], COL.s2[1])(C, 0.72 + 0.28 * w); return [x, yS + 0.012 * sin(x * 5), 0.06, 0.042 + 0.005 * w]; }); ST2.done(); for (let i = 3; i < 11; i++) { const k = CM[MS[i]]; bS.put(k, (i - 6.5) * S1, yS - 0.02 - THT(k) / 2 * 1.1, 0.06, 1.1); } bM.end(); bS.end(); LS.si = [0.6, yS, 0.12]; LS.m2 = [-1.0 - 0.26 * away, y0 + wv(1) - 0.45 * away, 0.12 + 0.25 * away]; void NTL;
    };

    /* ---- الطفرات: صف طبيعي في الأعلى وصف يتغير في الأسفل، وفوق كل كودون حمضه الأميني ---- */
    const SP = 0.196, KS2 = 1.18, bN = bank(nm, MU, 9), bX = bank(mu, MU, 9), NRM = 'TTTGAATACGGT', AAC = { Phe: AMC[1], Glu: AMC[2], Tyr: AMC[3], Gly: AMC[4], Val: AMC[0], Arg: AMC[5], Ile: [0xf2772a, 0x5e2404], Asn: [0x8fae2a, 0x343f06], Thr: [0xc04a9a, 0x440f34] }, AN = Object.keys(AAC), amG = c => defer(() => net(uni(0.025, ell(0, 0, 0, 0.105, 0.105, 0.105), ell(0.085, 0.06, 0.04, 0.066, 0.066, 0.066), ell(-0.085, 0.055, 0.045, 0.066, 0.066, 0.066), ell(0.01, -0.09, 0.045, 0.066, 0.066, 0.066), ell(0, 0.03, -0.09, 0.07, 0.07, 0.07)), [-0.18, -0.18, -0.18], [0.18, 0.18, 0.18], LOW ? 0.036 : 0.021, duo(c[0], c[1]), 0.08, 1.4)), mAm = vcm(K, 0x5a4020, { r: 0.32 }), iAm = {}; AN.forEach(k => { iAm[k] = inst(am, MU, amG(AAC[k]), mAm, 4); });
    const bar4 = (p, gl, col) => dyn(p, MU, LOW ? 30 : 60, 2, gl, [1.25, 1.2, 0.2]), BN = bar4(nm, 0x2b328c), BX = bar4(mu, 0x2b328c), LK = dyn(am, MU, 20, 2, 0x5a4020, [1.2, 1.2, 0.2]); void bar4;
    const ring = defer(() => { const c = curve([[-0.13, 0.3, 0], [0, 0.33, 0], [0.13, 0.3, 0], [0.145, 0, 0], [0.13, -0.3, 0], [0, -0.33, 0], [-0.13, -0.3, 0], [-0.145, 0, 0]], true); return tint(nouv(new THREE.TubeGeometry(c, LOW ? 36 : 72, 0.02, LOW ? 6 : 9, true)), C => C.copy(lin(0xff9d12))); }), mRing = K.add(sc.add(hg, MU), ring, vcm(K, 0xffc21a, { r: 0.4 })); mRing.userData.noOcclude = true;
    const stopG = defer(() => { const g = new THREE.TorusGeometry(0.12, 0.034, LOW ? 7 : 12, LOW ? 22 : 40), b = new THREE.CylinderGeometry(0.03, 0.03, 0.2, LOW ? 7 : 12); return tint(nouv(U.merge([g, U.moved(b, null, [0, 0, PI / 4])])), C => C.copy(lin(0xe0202c))); }), mStop = K.add(sc.add(hg, MU), stopG, vcm(K, 0x7a0c14, { r: 0.4 }));
    /* نوع كل طفرة: خانات الصف الجديد [القاعدة، موضعها السابق أو null] والأحماض الناتجة */
    const slotsOf = (str, map) => str.split('').map((c, i) => [c, map(i)]), MT = {
      mis: { s: slotsOf('TTTGTATACGGT', i => i === 4 ? null : i), out: 4, a: ['Phe', 'Val', 'Tyr', 'Gly'], h: 4, ch: [1] }, non: { s: slotsOf('TTTGAATAAGGT', i => i === 8 ? null : i), out: 8, a: ['Phe', 'Glu', null, null], h: 8, ch: [2, 3] },
      ins: { s: slotsOf('TTTCGAATACGG', i => i === 3 ? null : i > 3 ? i - 1 : i), out: 11, a: ['Phe', 'Arg', 'Ile', 'Arg'], h: 3, ch: [1, 2, 3] }, del: { s: slotsOf('TTTAATACGGT', i => i > 2 ? i + 1 : i), out: 3, a: ['Phe', 'Asn', 'Thr', null], h: 3, ch: [1, 2, 3] }
    };
    const muPose = (e, t, kind) => {
      const M = MT[kind], x = i => (i - 5.5) * SP + (floor(i / 3) - 1.5) * 0.05, xf = v => { const a = floor(v), b = a + 1, f = v - a; return mix(x(a), x(b), f); }, YA = 0.62, YB = -0.72, hS = 0.175 * KS2 + 0.02, u = seg(e, 1.2, 2.2), v = seg(e, 1.8, 3.2), w = seg(e, 3.0, 4.2), nA = {}; AN.forEach(k => { nA[k] = 0; });
      const pair = (b, k, px, y, s, dz) => { const c = PAIR[k], h1 = THT(k) * KS2, h2 = THT(c) * KS2; b.put(k, px, y + hS - h1 / 2 - 0.015, dz || 0, KS2 * s); b.put(c, px, y - hS + h2 / 2 + 0.015, dz || 0, KS2 * s); };
      const amino = (k, px, y, s) => { if (!k || s < 0.02) return; U.setInst(iAm[k], nA[k]++, [px, y + 0.02 * sin(t * 1.2 + px * 3), 0.02], [0.2, 0.3 * sin(t * 0.6 + px), 0], s); };
      const rail = (T, y, n) => { [0, 1].forEach(s => fillT(T, s, (q, C) => { const a = mix(x(0) - 0.12, x(n) + 0.12, q), z = 0.5 + 0.5 * cos(a * 32); duo(...(s ? COL.s2 : COL.s1))(C, 0.72 + 0.28 * z); return [a, y + (s ? -1 : 1) * (hS + 0.03), 0, 0.045 + 0.005 * z]; })); T.done(); };
      bN.begin(); bX.begin(); NRM.split('').forEach((k, i) => pair(bN, k, x(i), YA, 1)); rail(BN, YA, 11); rail(BX, YB, kind === 'del' ? mix(11, 10, v) : 11);
      M.s.forEach((q, i) => { if (q[1] === null) { pair(bX, q[0], x(i), YB, seg(e, 2.2, 3.2), 0.5 * (1 - seg(e, 2.2, 3.2))); } else pair(bX, q[0], q[1] === i ? x(i) : mix(x(q[1]), x(i), v), YB, 1); });
      if (u < 0.99) pair(bX, NRM[M.out], x(M.out), YB, 1 - u, 0.6 * u); bN.end(); bX.end();
      const AAN = ['Phe', 'Glu', 'Tyr', 'Gly'], ax = i => x(i * 3 + 1), yT = YA + 0.5, yM = YB + 0.5; AAN.forEach((k, i) => { amino(k, ax(i), yT, 1); const nw = M.a[i]; if (nw === k) amino(k, ax(i), yM, 1); else { amino(k, ax(i), yM + 0.25 * w, 1 - sst(0, 0.5, w)); if (nw) amino(nw, ax(i), yM, sst(0.5, 1, w)); } });
      AN.forEach(k => { for (let i = nA[k]; i < 4; i++) U.setInst(iAm[k], i, [0, 0, 0], null, 1e-4); trim(iAm[k]); }); const last = M.a.reduce((q, k, i) => k ? i : q, 0); [[yT, 3], [yM, mix(3, last, w)]].forEach((q, k) => fillT(LK, k, (f, C) => { C.copy(lin(0xe9dcc0)); return [mix(ax(0), mix(ax(floor(q[1])), ax(min(3, floor(q[1]) + 1)), q[1] % 1), f), q[0], 0, 0.028]; })); LK.done();
      mRing.position.set(x(M.h) - (kind === 'del' ? SP * 0.5 + 0.025 : 0), YB, 0.075); mRing.scale.setScalar(max(1e-3, sst(0.6, 1.1, e) * (1 + 0.03 * sin(t * 3)))); if (kind === 'del') mRing.scale.x *= 0.5; mStop.visible = sc.now === 'mut' && kind === 'non'; mStop.position.set(ax(2), yM, 0.05); mStop.scale.setScalar(max(1e-3, sst(0.6, 1, w)));
      LS.mu = { n: [x(0) - 0.05, YA + 0.02, 0.1], m: [x(0) - 0.05, YB + 0.02, 0.1], h: [mRing.position.x, YB - 0.36, 0.04], a: [ax(3), yT, 0.14], c: [ax(M.ch[0]) + (kind === 'non' ? 0.1 : 0), yM, 0.14] };
    };

    /* ---- الأشعة فوق البنفسجية: قاعدتا ثايمين متجاورتان ترتبطان فينحني الجزيء ---- */
    const BEN = [[-0.62, -1.4, 0], [-0.32, -0.92, 0], [0.02, -0.4, 0], [0.2, 0.0, 0], [0.02, 0.4, 0], [-0.32, 0.92, 0], [-0.62, 1.4, 0]], UB = track2(BEN, 100), UR = 0.33, URI = 0.112, UN = floor(UB.L / URI), KT2 = floor(UN / 2), PH0 = -(KT2 + 1) * TW - PI / 2 + 0.35, uAt = (u, s) => { const a = UB.at(u), ph = u / URI * TW + PH0 + s * 1.25, c = cos(ph) * UR, z = sin(ph) * UR; return [a[0] - a[4] * c, a[1] + a[3] * c, a[2] + z]; };
    const UT = dyn(dn, UV, LOW ? 90 : 190, 2, 0x2b328c, [0.6, 1.7, 0.4]), uB = {}; 'ATGC'.split('').forEach(k => { uB[k] = inst(dn, UV, defer(() => rodGeo(k)), vcm(K, 0x3a3a3a, { r: 0.4 }), 30); }); const iTh = inst(th, UV, defer(() => rodGeo('T')), vcm(K, 0x7a1c28, { r: 0.35 }), 2), TB = dyn(th, UV, 14, 2, 0x8a6a10, [0.3, 0.3, 0.3]), WV = dyn(uv, UV, LOW ? 60 : 120, 3, 0x7a3ae0, [1.2, 1, 0.3]);
    const uvPose = (e, t) => {
      const cn = { A: 0, T: 0, G: 0, C: 0 }, bd = seg(e, 1.8, 3); [0, 1].forEach(s => fillT(UT, s, (q, C) => { const u = q * UB.L, w = 0.5 + 0.5 * cos(2 * PI * u / URI), p = uAt(u, s ? 1 : -1); duo(...(s ? COL.s2 : COL.s1))(C, 0.7 + 0.3 * w); return [p[0], p[1], p[2], 0.078 * (0.86 + 0.28 * w)]; })); UT.done(); let nt = 0; const TT = [];
      for (let i = 0; i < UN; i++) { const u = (i + 0.5) * URI, tt = i === KT2 || i === KT2 + 1, k = tt ? 'T' : SQ1X[(i + 5) % SQ1X.length], a = uAt(u, -1), b = uAt(u, 1), p = UB.at(u), T = [p[3], p[4], 0], c = l3(a, b, 'AG'.indexOf(k) >= 0 ? 0.56 : 0.44); if (tt) { const end = l3(c, l3(a, b, 0.4), 1), d = i === KT2 ? 1 : -1, e2 = [end[0] + p[3] * d * 0.025 * bd + 0.0, end[1] + p[4] * d * 0.03 * bd, end[2] + 0.06 * bd]; rodInst(iTh, nt++, a, e2, T, 0.046, 0.075); TT.push([a, e2]); } else rodInst(uB[k], cn[k]++, a, c, T, 0.044, 0.066); const c2 = tt ? l3(c, b, 0.22 * bd) : c; rodInst(uB[PAIR[k]], cn[PAIR[k]]++, b, c2, T, 0.044, 0.066); }
      'ATGC'.split('').forEach(k => { for (let i = cn[k]; i < 30; i++) U.setInst(uB[k], i, [0, 0, 0], null, 1e-4); trim(uB[k]); });
      [0.62, 0.9].forEach((f, k) => { const a = l3(TT[0][0], TT[0][1], f), b = l3(TT[1][0], TT[1][1], f); if (bd > 0.05) fillT(TB, k, (q, C) => { C.copy(lin(0xffe04a)); const p = l3(a, l3(a, b, bd), q); return [p[0], p[1], p[2] + 0.03, 0.026]; }); else TB.off(k); }); TB.done(); LS.tt = l3(TT[1][0], TT[1][1], 0.55);
      const tg = l3(TT[0][1], TT[1][1], 0.5); [0, 1, 2].forEach(k => fillT(WV, k, (q, C) => { const s0 = [1.45, 0.72 - k * 0.24, 0.55], p = l3(s0, [tg[0] + 0.1, tg[1] + 0.1 - k * 0.1, tg[2] + 0.12], q), am2 = 0.045 * sst(0, 0.12, q) * sst(1, 0.9, q); C.copy(lin(0xb06cff)); return [p[0] + 0.2 * am2 * sin(q * 46 - t * 6), p[1] + am2 * sin(q * 46 - t * 6 + k), p[2], 0.014 * (1 - 0.5 * q)]; })); WV.done();
    };

    /* ---- التسميات ---- */
    let step = -1, kind = 'mis'; const L = labels(K, B), Q = [], now = (n, ...a) => () => sc.now === n && (!a.length || a.indexOf(step) >= 0), tk = (p, x, on, f) => Q.push([L.add(p, x, on), f]), zp = (f, z) => () => { const a = wayC.at(wayC.L * f); return [a[0], a[1], a[2] + (z || 0.2)]; };
    tk(rg, 'الجين المنظم', now('op'), zp(0.14)); tk(pt, 'المحفز', now('op'), zp(0.372)); tk(op, 'المشغل', now('op', -1, 0), zp(0.505)); tk(op, 'المشغل: بدء النسخ', now('op', 1), zp(0.505)); tk(op, 'المشغل: إيقاف النسخ', now('op', 2), zp(0.505)); tk(ge, 'الجينات', now('op'), zp(0.8)); tk(po, 'إنزيم بلمرة RNA', now('op', -1, 1, 2), () => [LS.po[0] + 0.05, LS.po[1] + 0.36, 0.0]); tk(mr, 'mRNA', () => sc.now === 'op' && !!LS.rn, () => [LS.rn[0], LS.rn[1], LS.rn[2] + 0.05]);
    tk(ac, 'بروتين نشط', now('euk'), () => [LS.ac[0] + 0.05, LS.ac[1] + 0.22, LS.ac[2] + 0.05]); tk(tf, 'عوامل النسخ', now('euk'), () => { const q = nv.set(-0.29, 0.08, 0.17).applyQuaternion(gTf.quaternion); return [LS.tf[0] + q.x, LS.tf[1] + q.y, LS.tf[2] + q.z]; }); tk(po, 'إنزيم بلمرة RNA', now('euk'), () => [LS.p2[0] + 0.1, LS.p2[1] - 0.32, 0.12]); tk(re, 'بروتين مثبط', now('euk', 4), () => [LS.re[0] - 0.25, LS.re[1], LS.re[2] + 0.2]); tk(dn, 'DNA', now('euk'), () => { return [-0.97, -0.2, 0.2]; });
    tk(mr, 'mRNA', now('rnai'), () => LS.m2); tk(si, 'RNA المتداخل الصغير أحادي السلسلة', now('rnai'), () => LS.si); tk(cx, 'معقد بروتين', now('rnai'), () => [0.5, gCx.position.y + 0.72, 0.16]);
    tk(nm, 'طبيعي', now('mut'), () => LS.mu.n); tk(mu, 'طفرة', now('mut'), () => LS.mu.m); tk(hg, 'استبدال زوج قواعد', now('mut', 6, 7), () => LS.mu.h); tk(hg, 'إضافة نيوكليوتيد', now('mut', 8), () => LS.mu.h); tk(hg, 'حذف نيوكليوتيد', now('mut', 9), () => LS.mu.h); tk(am, 'حمض أميني آخر', now('mut', 6), () => LS.mu.c); tk(hg, 'كودون توقف', now('mut', 7), () => LS.mu.c); tk(am, 'تغير ترتيب الأحماض الأمينية', now('mut', 8, 9), () => LS.mu.c); tk(am, 'أحماض أمينية', now('mut'), () => LS.mu.a);
    tk(th, 'ثايمين', now('uv'), () => [LS.tt[0], LS.tt[1] + 0.03, LS.tt[2] + 0.08]); tk(uv, 'أشعة فوق بنفسجية', now('uv'), () => [1.1, 0.42, 0.5]); tk(dn, 'انحناء', now('uv'), () => { const a = UB.at(UB.L * 0.66); return [a[0] - 0.05, a[1] , 0.3]; });

    /* ================= الحركة والخطوات ================= */
    B.root.rotation.set(0.06, 0, 0);
    const fr = framer(B), MAP = ['op', 'op', 'op', 'euk', 'euk', 'rnai', 'mut', 'mut', 'mut', 'mut', 'uv'], KD = { 6: 'mis', 7: 'non', 8: 'ins', 9: 'del' }, RAD = { op: 1.78, euk: 1.6, rnai: 1.6, mut: 1.55, uv: 1.75 }, RL = { op: 1.42, euk: 1.35, rnai: 1.35, mut: 1.34, uv: 1.45 }, CE = { euk: [0, 0.1, 0], mut: [0, 0.05, 0], uv: [0.2, 0, 0] }; let last = null, t0 = 0;
    const run = (t, e) => { const s = sc.now; if (s === 'op') opPose(step < 0 ? 9.6 + (B.upd ? t : 0) : B.upd ? e : 9.6, t, step === 0 ? 'idle' : step === 2 ? 'off' : 'on'); else if (s === 'euk') euPose(step === 4 ? e : e, t, step === 4); else if (s === 'rnai') riPose(e, t); else if (s === 'mut') muPose(e, t, KD[step] || kind); else uvPose(e, t); Q.forEach(q => { if (q[0].on()) { const v = q[1](); if (v) q[0].at(...v); } }); L.tick(); };
    const go = (i, k) => { step = i; t0 = last === null ? 0 : last; sc.set(MAP[i] || (k && k !== 'all' && sc.of(k)) || 'op'); const s = sc.now; fr.go(CE[s] || [0, 0.1, 0], (LOW ? RL : RAD)[s]); run(last || 0, i < 0 || !B.upd ? 7 : 0); };
    K.idle(B, t => { last = t; run(t, step < 0 ? 9 : t - t0); fr.tick(t); });
    B.root.userData.onActive10 = k => { if (step < 0) go(-1, k); };
    const OPP = ['regulator', 'promoter', 'operator', 'genes', 'dna'], MP = ['normal', 'mutated', 'amino', 'changed'];
    K.views(B, {
      xray: ['rnap', 'factors', 'activator', 'repressor', 'complex'],
      steps: [
        { caption: 'التنظيم الجيني في بدائية النوى: المنطقة الفعالة قطعة من DNA تضم المشغل والمحفز وجينا منظما والجينات التي تشفر البروتينات.', sourcePage: 283, parts: OPP },
        { caption: 'يرتبط إنزيم بلمرة RNA عند المحفز، ويعمل المشغل عمل مفتاح: عند بدء النسخ تنسخ الجينات استجابة للتغيرات البيئية.', sourcePage: 283, parts: [...OPP, 'rnap', 'mrna'] },
        { caption: 'المشغل يوقف النسخ أيضا: عندئذ لا تنسخ جينات المنطقة الفعالة. وهكذا تتحكم البكتيريا في اختيار الجينات التي تنسخ.', sourcePage: 283, parts: [...OPP, 'rnap'] },
        { caption: 'في حقيقية النوى تطوي البروتينات النشطة جزيء DNA، فتقرب مواقع المحفزات من المركب المعقد وتزيد سرعة نسخ الجين.', sourcePage: 284, parts: ['dna', 'rnap', 'factors', 'activator'] },
        { caption: 'ترتبط البروتينات المثبطة مع مواقع محددة على DNA فتمنع ارتباط المحفزات.', sourcePage: 284, parts: ['dna', 'rnap', 'factors', 'activator', 'repressor'] },
        { caption: 'تداخل RNA: يرتبط RNA المتداخل الصغير أحادي السلسلة ومعقد البروتين بمقطع محدد على mRNA، فيؤديان إلى تقطيعه ويمنعان ترجمته.', sourcePage: 284, parts: ['mrna', 'sirna', 'complex'] },
        { caption: 'طفرة حساسة (استبدال): يستبدل زوج قواعد بآخر، فتصبح الشفرة الوراثية لحمض أميني آخر.', sourcePage: 285, parts: MP },
        { caption: 'طفرة غير حساسة (استبدال): يتغير كودون الحمض الأميني إلى كودون توقف، فتتوقف الترجمة مبكرا.', sourcePage: 285, parts: MP },
        { caption: 'طفرة الإضافة: إضافة نيوكليوتيد إلى تسلسل القواعد تسبب إزاحة تغير ترتيب الأحماض الأمينية من نقطة الإضافة.', sourcePage: 285, parts: MP },
        { caption: 'طفرة الحذف: فقدان نيوكليوتيد يسبب إزاحة كذلك، فيتغير ترتيب الأحماض الأمينية من نقطة الحذف.', sourcePage: 285, parts: MP },
        { caption: 'الأشعة فوق البنفسجية تربط قاعدتي ثايمين متجاورتين معا بدلا من ارتباطهما مع القواعد المتممة، فينحني جزيء DNA ويتعذر تضاعفه بصورة صحيحة ما لم يصلح.', sourcePage: 288, parts: ['uv', 'thymine', 'dna'] }
      ],
      onStep: i => go(i)
    });
    go(-1);
  });
})();
