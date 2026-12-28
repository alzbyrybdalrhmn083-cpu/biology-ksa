/* =====================================================================
 * biology-ksa — js/models/bio22/ch8.js
 * مجسمات الفصل 8 من «الأحياء 2-2» (التكاثر الجنسي والوراثة)
 *   b22_8_1  الانقسام المنصف: التصالب والعبور ثم المرحلتان الأولى والثانية حتى أربع خلايا 1n مختلفة وراثيا (الأشكال 8-3 إلى 8-5، ص 202–204)
 *   b22_8_2  الجينات المتقابلة على زوج الكروموسومات المتماثلة عبر تجربة مندل P ثم F1 ثم F2 (الأشكال 8-7 إلى 8-12، ص 209–214)
 *   b22_8_3  ارتباط الجينات والعبور وخريطة الكروموسومات ثم تعدد المجموعة الكروموسومية (الأشكال 8-13 إلى 8-15، ص 217–219)
 * كل اسم وتعليق من نص الكتاب مع صفحته. يحمل كسولا عبر registry.js.
 * الكروموسومات سطح واحد متصل (كروماتين ملتف) يعاد حساب محوره في كل إطار، فتنثني الأذرع وتتبادل الأجزاء دون استبدال مجسمات.
 * ===================================================================== */
(function () {
  'use strict';
  const D = window.BioModels21.define, U = window.BioModels22, THREE = window.THREE, S3 = window.BioStage3D;
  const LOW = U.LOW, { abs, min, max, sqrt, hypot, sin, cos, pow, exp, floor, PI } = Math;
  const { cl, sst, ell, rc, smin, smax, uni, net, geom, lin, tint, framer, mix, ease } = U;

  /* ================= أدوات الفصل ================= */
  const GRN = [0x1cb35c, 0x05331f], PUR = [0x8d3be6, 0x250a55], GOLD = 0xffd05a;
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
        paintC(c0, A, band); paintC(q.ux !== undefined && (q.up ? x > q.ux : x < q.ux) ? c1 : c0, B0, bandX);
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
    L.forEach(q => { q.pitch = o.pitch; }); const st = strands(L, { n: o.n, m: o.m, reach: o.a + o.b }), w = o.w === undefined ? 0.16 : o.w, bend = o.bend || 0;
    L.forEach((q, i) => { const s = o.one ? 0 : i ? 1 : -1; st.set(i, (x, p) => { const y = x / (x < 0 ? o.a : o.b); p[0] = s * (o.r * 0.86 + w * pow(abs(y), 1.5) * o.b) + bend * y * y + 0.05 * sin(x * 5 + (o.seed || 1)) * abs(y); p[1] = x; p[2] = s * 0.12 * o.r * sin(x * 7 + i); }, () => 1, o.x ? 1 : 0); });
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
        c.userData.key = part.userData.key; c.userData.mats = []; const e = { g, c, on, at(x, y, z) { if (abs(x) > 1.36 && on) { e.far = [x, y, (z || 0) + 0.1]; g.position.set(0, 0, 0); } else { e.far = null; g.position.set(x, y, (z || 0) + 0.1); } return e; } }; L.push(e); return e;
      },
      tick() { L.forEach(e => { const v = !e.on || e.on(); e.c.userData.labelOff = !v; if (e.far) { if (v) e.g.position.set(e.far[0], e.far[1], e.far[2]); else e.g.position.set(0, 0, 0); } }); }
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
  if (window.BioKSA && window.BioKSA.on) window.BioKSA.on('model:state', s => { const m = S3.state && S3.state.model, f = m && m.root.userData.onActive8; if (f) f(s.activePart || 'all'); });

  /* غشاء زجاجي: تظهر حوافه ويشف وسطه. uD: تحلل الغلاف النووي (0 سليم، 1 اختفى) */
  function glass(K, c, o) {
    const m = U.MM(K, c, Object.assign({ flatBump: true, op: 0.6, r: 0.3, ei: 0.06 }, o || {})), u = { value: 0 }; m.depthWrite = false; m.userData.uD = u; const k = (o && o.k) || [0.1, 1.5];
    m.onBeforeCompile = s => { s.uniforms.uD = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOb = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb; uniform float uD;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float fz = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))); diffuseColor.a *= ' + k[0].toFixed(3) + ' + ' + k[1].toFixed(3) + ' * fz * fz; if (uD > 0.001) { float dn = 0.5 + 0.25 * (sin(vOb.x * 9.0 + 2.0 * sin(vOb.y * 7.0)) * sin(vOb.y * 8.0 + 1.7 * sin(vOb.z * 6.0)) + sin(vOb.z * 10.0 + 2.0 * sin(vOb.x * 5.0))); if (dn < uD * 1.12 - 0.04) discard; }'); };
    m.customProgramCacheKey = () => 'ch8glass' + k.join(); return m;
  }
  /* ---- خلية تنقسم: نصفان على محور، كل نصف سطح دوراني لاتحاد ناعم بين كرتين ينغلق عند التخصر ---- */
  function lobe(seed) {
    const n = LOW ? 22 : 38, m = LOW ? 30 : 56, N = (n + 1) * (m + 1), pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), col = new Float32Array(N * 3), I = [], a = lin(0x3d7098), b = lin(0x0c2036), C = new THREE.Color();
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const t = i / n * PI, p = j / m * 2 * PI, x = sin(t) * cos(p), y = cos(t), z = sin(t) * sin(p), q = 0.5 + 0.5 * noise(x * 1.7 + seed, y * 1.7, z * 1.7); C.copy(b).lerp(a, 0.35 + 0.5 * q); C.toArray(col, (i * (m + 1) + j) * 3); }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const v = i * (m + 1) + j, w = v + m + 1; I.push(v, w, v + 1, w, w + 1, v + 1); }
    const g = geom(pos, nor, col, I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2.2); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1.2, -1.2, -1.2), new THREE.Vector3(1.2, 1.2, 1.2));
    const pr = new Float32Array(n + 1);
    /* c: مركز الزوج، ax: 0 أفقي و1 رأسي، sg: جهة النصف، d: بعد مركز الكرة عن المستوى الأوسط */
    return { geo: g, set(cx, cy, ax, sg, d, r) {
      const k = max(0.02, r * 0.55 * sst(1.02, 0.6, d / r)), F = (x, y) => smin(hypot(x - d, y) - r, hypot(x + d, y) - r, k);
      for (let i = 0; i <= n; i++) {
        const t = i / n * PI, c = cos(t), s = sin(t); let lo = r * 0.2, hi = r * 1.35; for (let q = 0; q < 13; q++) { const h = (lo + hi) / 2; if (F(d + c * h, s * h) < 0) lo = h; else hi = h; } pr[i] = lo;
        if (c < 0 && d + c * lo < 0) { let a2 = 0, b2 = r * 1.2; for (let q = 0; q < 13; q++) { const h = (a2 + b2) / 2; if (F(0, h) < 0) a2 = h; else b2 = h; } pr[i] = -1 - a2; }
      }
      for (let i = 0; i <= n; i++) {
        const t = i / n * PI, neck = pr[i] < 0, x = neck ? 0 : d + cos(t) * pr[i], y = neck ? -1 - pr[i] : sin(t) * pr[i], e = 0.004, gx = neck ? 0 : F(x + e, y) - F(x - e, y), gy = neck ? 1 : F(x, y + e) - F(x, y - e), l = hypot(gx, gy) || 1, f = sst(0.02, 0.4, x / r);
        for (let j = 0; j <= m; j++) {
          const v = (i * (m + 1) + j) * 3, p = j / m * 2 * PI, c = cos(p), s = sin(p), w = 1 + f * sin(t) * (0.022 * sin(p * 2 + t * 3 + seed) + 0.014 * sin(p * 3 - t * 5 + seed * 2)), X = sg * x, Y = y * c * w, Z = y * s * w, nx = sg * gx / l, ny = gy / l * c, nz = gy / l * s;
          /* sg = -1 يعكس اتجاه المثلثات، فيعكس معه اتجاه الدوران حول المحور */
          if (ax) { pos[v] = cx + (sg < 0 ? -Y : Y) * -1; pos[v + 1] = cy + X; nor[v] = (sg < 0 ? -ny : ny) * -1; nor[v + 1] = nx; } else { pos[v] = cx + X; pos[v + 1] = cy + (sg < 0 ? -Y : Y); nor[v] = nx; nor[v + 1] = sg < 0 ? -ny : ny; }
          pos[v + 2] = Z; nor[v + 2] = nz;
        }
      }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    } };
  }
  /* خيوط المغزل: أقواس رفيعة بين القطب والسنترومير تحسب في كل إطار؛ q = [بداية, انحناء, نهاية, نصف القطر] */
  function fibres(cnt) {
    const n = LOW ? 8 : 14, m = LOW ? 4 : 6, nv = (n + 1) * (m + 1), pos = new Float32Array(cnt * nv * 3), nor = new Float32Array(cnt * nv * 3), I = []; let used = 0;
    for (let k = 0; k < cnt; k++) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const v = k * nv + i * (m + 1) + j, w = v + m + 1; I.push(v, v + 1, w, w, v + 1, w + 1); }
    const g = geom(pos, nor, null, I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2.2); g.boundingBox = new THREE.Box3(new THREE.Vector3(-0.8, -1, -0.4), new THREE.Vector3(0.8, 1, 0.4));
    return { geo: g, begin() { used = 0; }, add(a, b, c, r) {
      if (used >= cnt || r < 0.0005) return; const o = used++ * nv;
      for (let i = 0; i <= n; i++) {
        const u = i / n, w = 1 - u, e = 1e-3, P = [0, 1, 2].map(q => w * w * a[q] + 2 * u * w * b[q] + u * u * c[q]), T = [0, 1, 2].map(q => 2 * w * (b[q] - a[q]) + 2 * u * (c[q] - b[q]) + e * e), l = hypot(T[0], T[1], T[2]) || 1; let bx = T[1] / l, by = -T[0] / l; const h = hypot(bx, by) || 1; bx /= h; by /= h;
        for (let j = 0; j <= m; j++) { const v = (o + i * (m + 1) + j) * 3, p = j / m * 2 * PI, c1 = cos(p), s1 = sin(p); nor[v] = bx * c1; nor[v + 1] = by * c1; nor[v + 2] = s1; pos[v] = P[0] + bx * c1 * r; pos[v + 1] = P[1] + by * c1 * r; pos[v + 2] = P[2] + s1 * r; }
      }
    }, done() { pos.fill(0, used * nv * 3); g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; } };
  }
  /* مريكزان متعامدان: تسع حزم من الأنيبيبات حول محور كل منهما */
  function centriole() {
    const G = [], bar = (p, r) => { for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI, q = new THREE.CylinderGeometry(0.014, 0.014, 0.13, LOW ? 5 : 7, 1); G.push(U.moved(U.moved(q, [cos(a) * 0.04, 0, sin(a) * 0.04], [0, -a + 0.5, 0], [1, 1, 1.7]), p, r)); } };
    bar([0, 0, 0], [0, 0, PI / 2 - 0.25]); bar([0.1, 0.075, 0.03], [0.45, 0, -0.1]); return tint(nouv(U.merge(G)), duo(0xf5b04a, 0x5e330a), (x, y, z) => 0.5 + 0.5 * sst(-0.05, 0.07, z));
  }


  /* قيمة التفكيك الحالية (0 إلى 1): تتبعها العناصر الملحقة بجزء متحرك، وتعمل كذلك عند إيقاف الحركة. tight: تضييق إطار التفكيك */
  function explodeSync(B, redraw) {
    const R = B.root, up = R.updateMatrixWorld; let e0 = 0; const ex = () => { const m = S3.state && S3.state.model; return m && m.root === R && m.ex ? m.ex : null; };
    R.updateMatrixWorld = function (f) { const x = ex(), e = x ? x.value : 0; if (abs(e - e0) > 1e-4) { e0 = e; if (!B.upd) redraw(); } up.call(this, f); };
    return { get e() { return ease(e0); }, tight(k) { if (e0 > 0.001 && R.userData.focusRadius) R.userData.focusRadius *= mix(1, k, ease(e0)); }, noGuides() { R.children.forEach(o => { if (o.userData.exGuide && o.geometry.drawRange.count) o.geometry.setDrawRange(0, 0); }); } };
  }
  /* =================================================================
   * 8-1 الانقسام المنصف (ص 200–207)
   * زمن واحد متصل T من 0 (الطور البيني) إلى 9 (النهائي الثاني)، وكل خطوة تشغل جزءا منه.
   * ================================================================= */
  const EX1 = { order: [], axis: [0, 1, 0], gap: 0.09, fixed: ['green', 'purple', 'plasm', 'fibre', 'equator', 'haploid', 'cross', 'centro', 'envelope', 'centriole'], out: { cell: window.innerWidth > window.innerHeight * 1.2 ? [-1, 0, 0] : [0, -1, 0] } };
  D('b22_8_1', {
    name: 'الانقسام المنصف والعبور', chapter: 8, lesson: '8-1', sourcePage: 202, explode: EX1,
    alt: 'مجسم متحرك لخلية ثنائية المجموعة الكروموسومية فيها زوجان من الكروموسومات المتماثلة، الخضراء من أحد الأبوين والأرجوانية من الآخر: يتصالب كل زوج ويتبادل أجزاء بالعبور، ثم ينفصل المتماثلان في المرحلة الأولى والكروماتيدات الشقيقة في المرحلة الثانية، فتنتج أربع خلايا أحادية المجموعة الكروموسومية يختلف بعضها عن بعض.'
  }, (K, B) => {
    const gr = K.part(B, 'green', 'الكروموسومات الخضراء', 202, 'كل كروموسوم أخضر مماثل لكروموسوم أرجواني: لهما الطول وموقع السنترومير نفسهما، وكل منهما من أب.', [-1, 0, 0], 0.4), pu = K.part(B, 'purple', 'الكروموسومات الأرجوانية', 202, 'تتكون بعد التضاعف من كروماتيدات شقيقة، وتتبادل أجزاء منها مع الكروموسومات الخضراء.', [1, 0, 0], 0.4);
    const ce = K.part(B, 'centro', 'السنترومير (القطعة المركزية)', 203, 'يربط الكروماتيدين الشقيقين معا، وترتبط به الخيوط المغزلية، وينقسم في الطور الانفصالي الثاني.', [0, 0, 1], 0.4), cr = K.part(B, 'cross', 'موضع العبور', 202, 'العبور: عملية تبادل الأجزاء بين زوج من الكروموسومات المتماثلة، وينتج عنها مجموعات جديدة من الجينات.', [0, 0, 1], 0.4);
    const en = K.part(B, 'envelope', 'الغلاف النووي', 204, 'يتحلل في الطور التمهيدي الأول، ويحيط بالكروموسومات مرة أخرى في الطور النهائي الثاني.', [0, -1, 0], 0.4), ct = K.part(B, 'centriole', 'المريكزات', 202, 'تنتقل في أثناء الطور التمهيدي الأول إلى الأقطاب المتقابلة من الخلية.', [0, 1, 0], 0.4);
    const fb = K.part(B, 'fibre', 'الخيوط المغزلية', 202, 'ترتبط مع الكروماتيدات الشقيقة عند السنترومير، وتسحب الكروموسومات في اتجاه أقطاب الخلية.', [0, 0, 1], 0.4), eq = K.part(B, 'equator', 'خط استواء الخلية', 203, 'شريط يقسم الخلية إلى جزأين متساويين، تصطف الكروموسومات عنده.', [1, 0, 0], 0.4);
    const cp = K.part(B, 'plasm', 'السيتوبلازم', 203, 'ينقسم بعد انفصال الكروموسومات، وتتخصر الخلايا الحيوانية عند انقسامه.', [0, 0, -1], 0.4), cm = K.part(B, 'cell', 'الخلية', 201, 'خلية ثنائية المجموعة الكروموسومية (2n) تختزل عدد الكروموسومات بالانقسام المنصف.', [0, 0, 1], 0.4), ha = K.part(B, 'haploid', 'خلايا أحادية المجموعة الكروموسومية', 203, 'أربع خلايا، تحمل كل خلية منها العدد n من الكروموسومات، ولا تتطابق وراثيا بسبب العبور.', [0, -1, 0], 0.4);

    /* ---- الكروماتيدات الثمانية: الزوج الطويل ثم القصير، لكل متماثل كروماتيدان ---- */
    const PR = [{ a: 0.5, b: 0.66, r: 0.09, ux: 0.3, up: true, sd: 1 }, { a: 0.4, b: 0.36, r: 0.09, ux: -0.17, up: false, sd: 6 }], CH = [];
    [0, 1].forEach(h => PR.forEach((p, i) => [0, 1].forEach(s => { const x = h ? s === 0 : s === 1; CH.push({ h, i, s, x, a: p.a, b: p.b, r: p.r, c: [h ? PUR : GRN, h ? GRN : PUR], ux: x ? p.ux : undefined, up: p.up, seed: p.sd + h * 2 + s * 4.4 }); })));
    const SG = strands(CH.slice(0, 4), { box: [1, 0.75, 0.25] }), SP = strands(CH.slice(4), { box: [1, 0.75, 0.25] });
    K.add(gr, SG.geo, vcm(K, 0x1c6a44, { r: 0.36 })).frustumCulled = false; K.add(pu, SP.geo, vcm(K, 0x4c2a8c, { r: 0.36 })).frustumCulled = false;
    /* طوق السنترومير، وحلقة موضع العبور */
    const V = K.V3, inst = (g, geo, m, n) => { const im = K.inst(g, geo, m, Array.from({ length: n }, () => ({ p: [0, 0, 0], s: 0.5 }))); im.frustumCulled = false; return im; };
    const collar = tint(nouv(U.moved(new THREE.TorusGeometry(0.05, 0.023, LOW ? 7 : 10, LOW ? 12 : 20), null, [PI / 2, 0, 0], [1, 1.5, 1])), duo(0xfff3cf, 0xb98a3a), () => 0.9);
    const iC = inst(ce, collar, vcm(K, 0x6a5524, { r: 0.35 }), 8), halo = tint(nouv(new THREE.TorusGeometry(0.2, 0.011, LOW ? 6 : 8, LOW ? 26 : 44)), C => C.copy(lin(GOLD))), iX = inst(cr, halo, vcm(K, 0xffb52e, { r: 0.4 }), 2); iX.userData.noOcclude = iC.userData.noOcclude = true;
    /* الخلية: الجدار الخلفي معتم من الداخل، والأمامي زجاجي لا يحجب */
    const back = () => { const m = vcm(K, 0x1c3248, { r: 0.62 }); m.side = THREE.BackSide; return m; }, mB = back(), mBh = back(), mG = glass(K, 0x8fcdf5, { k: [0.0, 1.15], ei: 0.02 }), mGh = glass(K, 0x8fcdf5, { k: [0.0, 1.15], ei: 0.02 });
    const two = (gb, gg, m1, m2, s) => { const L = lobe(s), a = K.add(gb, L.geo, m1), b = K.add(gg, L.geo, m2); a.frustumCulled = b.frustumCulled = false; b.userData.noOcclude = true; b.renderOrder = 6; return { L, a, b, on(v) { a.visible = b.visible = v; } }; };
    const c1 = [1, 2.3].map(s => two(cp, cm, mB, mG, s)), c2 = [3, 4.1, 5.2, 6.6].map(s => two(ha, ha, mBh, mGh, s));
    /* الغلاف النووي بمسامه */
    const pores = new THREE.SphereGeometry(1, LOW ? 30 : 52, LOW ? 20 : 36), mE = glass(K, 0xe58fc4, { k: [0.03, 1.2], op: 0.75, ei: 0.05 }), nE = inst(en, nouv(pores), mE, 4); nE.renderOrder = 4; nE.userData.noOcclude = true;
    const iT = inst(ct, centriole(), vcm(K, 0x6a5220, { r: 0.4 }), 4), FB = fibres(26), fM = U.MM(K, 0xbfe0ff, { flatBump: true, r: 0.4, ei: 0.3 }), fm = K.add(fb, FB.geo, fM); fm.frustumCulled = false; fm.userData.noOcclude = true;
    const nD = 34, dash = tint(nouv(U.moved(new THREE.SphereGeometry(1, 7, 5), null, null, [0.05, 0.011, 0.011])), C => C.copy(lin(0xffe28a))), iQ = inst(eq, dash, vcm(K, 0xffd060, { r: 0.5 }), nD * 2); iQ.userData.noOcclude = true;

    /* ---- حالات الكروموسومات عند كل طور ----
     * c: مركز السنترومير، e: اتجاه الذراع الطويلة، d: اتجاه يفصل الشقيقين، w: نصف البعد بين الشقيقين، f: تفلج الأذرع، tr/bd: اتجاه انثناء الأذرع خلف الحركة ومقداره، sc: الحجم، x: بقاء التصالب */
    const un = a => { const l = hypot(a[0], a[1], a[2] || 0) || 1; return [a[0] / l, a[1] / l, (a[2] || 0) / l]; }, rotv = a => [cos(a), sin(a), 0];
    const ST = (() => {
      const mk = f => CH.map((q, k) => Object.assign({ w: 0.088, f: 0.07, bd: 0, tr: [0, 0, 0], sc: 1, x: 0, sp: 0 }, f(q, k))), hs = q => q.h ? 1 : -1, ss = q => q.s ? 1 : -1, up = q => (q.h === 0) === (q.i === 0) ? 1 : -1, T0 = [[-0.52, 0.42, 1.2], [0.42, 0.5, 2.5], [-0.42, -0.45, 0.2], [0.5, -0.38, 1.9]];
      const loose = mk(q => { const t = T0[(q.h ? 2 : 0) + q.i], a = t[2]; return { c: [t[0], t[1], 0.1 * hs(q)], e: rotv(a), d: rotv(a - PI / 2) }; });
      const pair = (g, x, e1, e2) => mk(q => { const e = q.i ? e2 : e1, d = [e[1], -e[0], 0], c = q.i ? [0.5, -0.16] : [-0.38, -0.02]; return { c: [c[0] + d[0] * hs(q) * g, c[1] + d[1] * hs(q) * g, 0], e, d, x, f: 0.0 }; });
      const E1 = un([0.16, 1]), E2 = un([-0.2, 1]), pro = pair(0.21, 0, E1, E2), cro = pair(0.21, 1, E1, E2);
      /* الاستوائي الأول: المتماثلان على جانبي خط الاستواء، واصطفاف كل زوج مستقل عن الآخر */
      const m1 = mk(q => ({ c: [q.i ? 0.68 : -0.5, up(q) * 0.21, 0], e: [1, 0, 0], d: [0, -up(q) * (q.h ? -1 : 1), 0], x: 1, f: 0 }));
      const a1 = mk(q => ({ c: [q.i ? 0.48 : -0.36, up(q) * 0.78, 0], e: [1, 0, 0], d: [0, -up(q) * (q.h ? -1 : 1), 0], w: 0.086, f: 0.05, tr: [0, -up(q), 0], bd: 0.95, sc: 0.86 }));
      const t1 = mk(q => ({ c: [q.i ? 0.36 : -0.3, up(q) * 0.98, 0.05], e: [1, 0, 0], d: [0, -up(q) * (q.h ? -1 : 1), 0], w: 0.088, f: 0.05, tr: [0, -up(q), 0], bd: 0.6, sc: 0.62 }));
      const CY = 0.88, p2 = mk(q => { const a = q.i ? 1.95 : 1.15; return { c: [q.i ? 0.3 : -0.28, up(q) * CY + (q.i ? -0.12 : 0.06), 0], e: rotv(a), d: rotv(a - PI / 2), sc: 0.68, f: 0.1 }; });
      const m2 = mk(q => ({ c: [0, up(q) * CY + (q.i ? -0.36 : 0.27), 0], e: [0, 1, 0], d: [1, 0, 0], sc: 0.66, f: 0.05 }));
      const a2 = mk(q => ({ c: [ss(q) * 0.5, up(q) * CY + (q.i ? -0.27 : 0.2), 0], e: [0, 1, 0], d: [1, 0, 0], w: 0, sc: 0.66, f: 0, tr: [-ss(q), 0, 0], bd: 0.95, sp: 1 }));
      const t2 = mk(q => ({ c: [ss(q) * 0.76 + (q.i ? 0.17 : -0.17), up(q) * CY + (q.i ? 0 : -0.04), 0.06], e: un([q.i ? 0.22 : -0.16, 1]), d: [1, 0, 0], w: 0, sc: 0.68, f: 0, sp: 1 }));
      return { t: [0, 0.5, 1, 2, 3, 4, 5, 6, 7, 8, 9], s: [loose, loose, pro, cro, m1, a1, t1, p2, m2, a2, t2] };
    })();
    const KEYV = ['c', 'e', 'd', 'tr'], KEYN = ['w', 'f', 'bd', 'sc', 'x', 'sp'];
    const at = (T, k) => { let i = 0; while (i < ST.t.length - 2 && T > ST.t[i + 1]) i++; const u = ease(cl((T - ST.t[i]) / (ST.t[i + 1] - ST.t[i]), 0, 1)), a = ST.s[i][k], b = ST.s[i + 1][k], o = {}; KEYV.forEach(n => { o[n] = [0, 1, 2].map(q => mix(a[n][q] || 0, b[n][q] || 0, u)); }); KEYN.forEach(n => { o[n] = mix(a[n], b[n], u); }); o.e = un(o.e); o.d = un(o.d); return o; };
    /* خيط الكروماتين غير المتكاثف: مسار متعرج داخل النواة */
    const wander = (q, x, s, p) => { const u = x * 4.4 + q.i * 3.7 + q.h * 5.3, k = 0.84; p[0] = (0.56 * sin(u * 1.3 + q.h * 2 + 1) + 0.24 * sin(u * 3.1 + q.i)) * k; p[1] = (0.56 * sin(u * 1.7 + 2.2 + q.i * 2) + 0.22 * sin(u * 3.4 + q.h * 3)) * k; p[2] = 0.36 * sin(u * 2.3 + q.i * 1.5 + q.h) + 0.14 * sin(u * 5.1); };

    /* ---- التسميات ---- */
    const L = labels(K, B); let T = 2, step = -1, cut = 1; const W = (a, b) => () => T >= a && T <= b;
    const LB = {
      gr: L.add(gr, 'الكروموسوم الأخضر', () => step < 0 || step === 1), pu: L.add(pu, 'المماثل الأرجواني', () => step < 0 || step === 1), sis: L.add(gr, 'كروماتيدان شقيقان', () => step === 3 || step === 4 || step === 5 || step === 6 || step === 7), sp: L.add(pu, 'كروماتيد', () => step === 8), chr: L.add(gr, 'كروماتين يتكاثف', () => step === 0),
      ce: L.add(ce, 'السنترومير', () => step !== 0 && step !== 5 && step !== 9), cr: L.add(cr, 'العبور', () => cut > 0.3 && (step < 0 || step === 2)), rec: L.add(gr, 'جزء متبادل', () => step === 2 || step === 9 || (step < 0 && XE.e > 0.6)), en: L.add(en, 'الغلاف النووي', () => step < 2 || step === 9),
      ct: L.add(ct, 'المريكزات', () => (step >= 3 && step !== 9 && step !== 5) || step === 0), fb: L.add(fb, 'خيوط مغزلية', () => step === 3 || step === 4 || step === 6 || step === 7 || step === 8), eq: L.add(eq, 'خط استواء الخلية', () => step === 3 || step === 7),
      cm: L.add(cm, 'خلية 2n', () => step === 0 || step < 0), cp: L.add(cp, 'تخصر السيتوبلازم', () => step === 5), n1: L.add(ha, 'خلية 1n', () => step === 9), n2: L.add(ha, 'خلية 1n مختلفة وراثيا', () => step === 9)
    };

    /* ================= الوضعية عند الزمن T ================= */
    const q1 = new THREE.Quaternion(), Y = V(0, 1, 0), dv = V(0, 0, 0), HID = [0, 0, 0];
    const POL = [], XE = explodeSync(B, () => pose(T, 0));
    /* عند التفكيك تخرج الكروموسومات من الخلية ويتباعد المتماثلان وقد فك التصالب، فيظهر الجزء المتبادل على كل كروماتيد */
    const spread = (s, q, e) => { if (e > 0) { const h = q.h ? 1 : -1; s.c = [s.c[0] + e * (q.i ? 0.2 : -0.2) + e * h * 0.13, s.c[1], s.c[2]]; s.x *= 1 - e; } return s; };
    const pose = (Tn, t) => {
      T = Tn; const E9 = XE.e, SPR = step < 0 ? E9 : 0, OF = cm.position, cond = seg(T, 0.12, 0.62), rep = seg(T, 0, 0.3), sway = 0.02 * sin(t * 0.8), kin = [], mid = [];
      /* العبور: ينقطع الكروماتيدان عند الموضع نفسه (pinch) ثم يلتحم كل منهما بجزء الآخر */
      const pin = sst(1.35, 1.5, T) * sst(1.72, 1.56, T), swapped = T > 1.53 ? 1 : 0;
      CH.forEach((q, k) => {
        const s = spread(at(T, k), q, SPR), sgn = q.s ? 1 : -1, r = q.r, S = k < 4 ? SG : SP, base = [s.c[0] + s.d[0] * sgn * s.w * s.sc * (1 - s.sp), s.c[1] + s.d[1] * sgn * s.w * s.sc * (1 - s.sp), s.c[2] + sway * (q.i ? 1 : -1)];
        /* شريك التبادل: الكروماتيد المقابل من المتماثل الآخر */
        let off = null; if (q.x && swapped && s.x > 0.001) { const kp = CH.findIndex(z => z.i === q.i && z.h !== q.h && z.x), p = spread(at(T, kp), CH[kp], SPR), sp = CH[kp].s ? 1 : -1; off = [p.c[0] + p.d[0] * sp * p.w - base[0], p.c[1] + p.d[1] * sp * p.w - base[1], 0]; }
        const xs = sst(0.0, 1, s.x), z0 = q.h ? 1 : -1, W2 = [0, 0, 0], long = q.up ? q.b : q.a;
        S.set(k % 4, (x, p) => {
          const y = x * s.sc, ax = abs(x), b = s.bd * sst(0, 0.34, ax), cb = cos(b), sb = sin(b), fl = sgn * s.f * pow(ax / 0.6, 1.4) * s.sc * (1 - s.sp), wv = 0.022 * sin(x * 8 + q.seed) * sst(0.05, 0.3, ax);
          p[0] = base[0] + s.e[0] * y * cb + s.tr[0] * ax * s.sc * sb + s.d[0] * (fl + wv); p[1] = base[1] + s.e[1] * y * cb + s.tr[1] * ax * s.sc * sb + s.d[1] * (fl + wv); p[2] = base[2] + s.tr[2] * y + 0.02 * sin(x * 6 + q.seed * 2) + 0.05 * sb * sin(x * 3 + q.seed);
          if (off) { const u = sst(-0.11, 0.11, q.up ? x - q.ux : q.ux - x) * xs, m = 4 * u * (1 - u); p[0] += off[0] * u; p[1] += off[1] * u; p[2] += z0 * m * r * 1.05; }
          if (cond < 0.999) { wander(q, x, sgn, W2); const sb2 = 0.03 * rep * sgn; for (let i = 0; i < 3; i++) p[i] = mix(W2[i] + sb2 * (i === 1 ? 1 : 0.6), p[i], cond); }
        }, x => { const c = mix(0.17, 1, cond) * s.sc, d = q.x ? 1 - pin * exp(-pow((x - q.ux) / 0.045, 2)) * 0.97 : 1; return c * d * (cond < 0.5 && !q.s ? 1 : cond < 0.5 ? mix(rep, 1, cond * 2) : 1); }, q.x && swapped ? 1 : 0);
        const cS = cond > 0.4 ? sst(0.4, 0.9, cond) * s.sc : 0; dv.set(s.e[0], s.e[1], s.e[2]); q1.setFromUnitVectors(Y, dv); U.setInst(iC, k, base, q1, cS); kin.push({ p: base, q, s });
        if (q.x && q.h === 0) { const u = q.ux * s.sc; mid[q.i] = [s.c[0] + s.e[0] * u - 0 + (q.h === 0 ? 1 : -1) * 0, s.c[1] + s.e[1] * u, 0.16]; const p2 = at(T, CH.findIndex(z => z.i === q.i && z.h === 1)); mid[q.i][0] = (s.c[0] + p2.c[0]) / 2 + s.e[0] * u; mid[q.i][1] = (s.c[1] + p2.c[1]) / 2 + s.e[1] * u; }
      }); SG.done(); SP.done();
      cut = sst(1.15, 1.35, T) * sst(3.35, 3.1, T) * (1 - sst(0, 0.4, SPR)); c1.forEach(c => c.a.position.copy(OF)); nE.position.copy(OF); iT.position.copy(OF).multiplyScalar(T > 2.1 ? 0 : 1); [0, 1].forEach(i => U.setInst(iX, i, mid[i], null, cut * (1 + 0.05 * sin(t * 2.4)))); iX.visible = cut > 0.01;

      /* الخلية: تستطيل ثم تتخصر رأسيا في المرحلة الأولى وأفقيا في الثانية */
      const R1 = 1.32, d1 = T < 3 ? 0 : T < 4 ? mix(0, 0.34, seg(T, 3, 4)) : mix(0.34, 0.88, seg(T, 4, 5)), r1 = T < 3 ? R1 : T < 4 ? mix(R1, 1.17, seg(T, 3, 4)) : mix(1.17, 0.86, seg(T, 4, 4.85)), two2 = T > 7.02;
      c1.forEach((c, i) => { c.on(!two2); if (!two2) c.L.set(0, 0, 1, i ? -1 : 1, max(d1, 1e-4), r1); });
      const d2 = T < 8 ? mix(0, 0.24, seg(T, 7, 8)) : mix(0.24, 0.76, seg(T, 8, 9)), r2 = T < 8 ? mix(0.86, 0.8, seg(T, 7, 8)) : mix(0.8, 0.72, seg(T, 8, 8.85));
      c2.forEach((c, i) => { c.on(two2); if (two2) c.L.set(0, i < 2 ? 0.88 : -0.88, 0, i % 2 ? -1 : 1, max(d2, 1e-4), r2); });
      /* الغلاف النووي */
      const dis = T < 5 ? sst(1.95, 2.75, T) : 1 - sst(8.45, 8.95, T); mE.userData.uD.value = dis; nE.visible = dis < 0.995;
      for (let i = 0; i < 4; i++) { if (T < 5) U.setInst(nE, i, HID, null, i ? 1e-4 : 1.0); else U.setInst(nE, i, [(i % 2 ? -1 : 1) * 0.76, i < 2 ? 0.86 : -0.9, 0.02], null, 0.52); }
      /* الأقطاب: المريكزات والمغزل */
      POL.length = 0; const g1 = seg(T, 0.6, 2.0), an = mix(0.35, PI / 2, g1), rp = 1.1 + 0.02 * seg(T, 3, 4) + 0.33 * seg(T, 3.2, 5), s2 = T > 5.02;
      if (!s2) { POL.push([cos(an) * rp * (T < 1.9 ? 1 : 1), sin(an) * rp, 0.1], [cos(an - 0.32 - (PI - 0.32) * g1) * rp, sin(an - 0.32 - (PI - 0.32) * g1) * rp, 0.1]); }
      else [1, -1].forEach(y => { const g = seg(T, 5.05, 6), a = mix(PI / 2, 0, g), rr = 0.62 + 0.1 * g + 0.45 * seg(T, 7.1, 9); POL.push([sin(PI / 2 - a) * rr * 1 + 0, y * 0.88 + y * cos(PI / 2 - a + PI / 2) * 0 + y * sin(a) * 0.55, 0.1], [-sin(PI / 2 - a) * rr, y * 0.88 + y * sin(a) * 0.55, 0.1]); });
      for (let i = 0; i < 4; i++) { const p = POL[i]; U.setInst(iT, i, p || HID, [0, 0, i * 1.9], p ? (s2 ? 0.8 : 1.1) * (T > 8.4 ? 1 - 0.35 * sst(8.4, 9, T) : 1) : 1e-4); }
      FB.begin(); const f1 = seg(T, 2.15, 2.75) * sst(4.85, 4.3, T), f2 = seg(T, 5.6, 6.2) * sst(8.8, 8.35, T), F = s2 ? f2 : f1, rk = (s2 ? 0.0085 : 0.0105) * F;
      if (F > 0.01) {
        kin.forEach(o => { let p; if (!s2) { const hi = o.s.tr[1] || (o.s.c[1] > 0 ? -1 : 1); p = POL[o.s.c[1] >= 0 ? 0 : 1]; void hi; } else p = POL[(o.q.h === 0) === (o.q.i === 0) ? (o.q.s ? 0 : 1) : (o.q.s ? 2 : 3)]; const e = [mix(p[0], o.p[0], F), mix(p[1], o.p[1], F), mix(p[2], o.p[2], F)]; FB.add(p, [(p[0] + e[0]) / 2 + (s2 ? 0 : 0.12 * e[0]), (p[1] + e[1]) / 2 + (s2 ? 0.1 * (e[1] - p[1]) : 0), 0.08], e, rk * 1.35); });
        /* خيوط تمتد من قطب إلى قطب */
        (s2 ? [0, 2] : [0]).forEach(b => { const p = POL[b], q = POL[b + 1], n = s2 ? 6 : 10; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + 0.4, w = (s2 ? 0.95 : 1.75) * (i % 2 ? 1 : 0.7), c = s2 ? [0, p[1] + cos(a) * w, sin(a) * w * 0.7 - 0.05] : [cos(a) * w, 0, sin(a) * w * 0.7 - 0.05]; FB.add(p, c, q, rk * 0.75 * (F > 0.98 ? 1 : F)); } });
      } FB.done(); fm.visible = F > 0.01;
      /* خط الاستواء */
      const e1 = sst(2.6, 3, T) * sst(3.5, 3.15, T), e2 = sst(6.6, 7, T) * sst(7.5, 7.15, T), E = max(e1, e2); iQ.visible = E > 0.01;
      if (E > 0.01) for (let i = 0; i < nD * 2; i++) { const a = (i % nD) / nD * 2 * PI + t * 0.03, b = i >= nD; if (e1 > 0) U.setInst(iQ, i, [cos(a) * 1.36, 0, sin(a) * 1.36], [0, -a + PI / 2, 0], b ? 1e-4 : E); else { const c = (b ? -0.88 : 0.88); q1.setFromUnitVectors(dv.set(1, 0, 0), V(0, cos(a), sin(a)).normalize()); q1.setFromUnitVectors(dv.set(1, 0, 0), V(0, -sin(a), cos(a)).normalize()); U.setInst(iQ, i, [0, c + cos(a) * 0.9, sin(a) * 0.9], q1, E * 0.75); } }

      /* مواضع التسميات */
      const G = (k, x) => { const S = k < 4 ? SG : SP, s = S.S[k % 4], i = max(0, s.s.findIndex(v => v - s.q.a >= x)); return [s.P[i * 3], s.P[i * 3 + 1], s.P[i * 3 + 2] + 0.07]; }, put = (l, p) => l.at(p[0], p[1], p[2]);
      put(LB.gr, G(0, 0.5)); put(LB.pu, G(7, 0.25)); put(LB.chr, G(0, 0.1)); put(LB.sis, step >= 5 ? G(1, 0.45) : G(0, -0.4)); put(LB.sp, G(5, 0.3)); put(LB.rec, step === 9 ? G(1, 0.55) : G(1, 0.6)); put(LB.ce, [kin[step === 8 ? 0 : 4].p[0], kin[step === 8 ? 0 : 4].p[1], 0.1]); put(LB.cr, [mid[0][0] - 0.0, mid[0][1] + 0.2, 0.17]);
      put(LB.en, T < 5 ? [-0.66 + OF.x, -0.56 + OF.y, 0.45] : [0.76, 0.86 + 0.5, 0.1]); if (POL[0]) put(LB.ct, [POL[0][0] + iT.position.x, POL[0][1] + iT.position.y, POL[0][2]]); put(LB.fb, s2 ? [0.4, 0.88 + 0.17, 0.1] : [0.32, 0.62, 0.15]); put(LB.eq, s2 ? [0, -1.72, 0.2] : [-1.33, 0, 0.1]);
      put(LB.cm, [1.0, 0.82, 0.25]); put(LB.cp, [0.3, 0, 0.1]); put(LB.n1, [1.25, 1.25, 0.2]); put(LB.n2, [-1.2, -1.2, 0.2]); L.tick();
    };

    /* ================= الخطوات ================= */
    B.root.rotation.set(0.05, 0.1, 0);
    const WIDE1 = window.innerWidth > window.innerHeight * 1.2, fr = framer(B), FROM = [0, 0.3, 1.0, 2, 3, 4, 5, 6, 7, 8], DUR = [2.4, 3.6, 3.6, 3, 3, 3, 3, 2.6, 2.8, 3.2], END = [0.24, 1, 2, 3, 4, 5, 6, 7, 8, 9]; let last = null, t0 = 0;
    const go = i => {
      step = i; t0 = last === null ? 0 : last; fr.go([i === 2 ? (LOW ? 0.05 : -0.1) : 0, 0, 0], LOW ? [1.5, 1.4, 1.05, 1.4, 1.45, 1.25, 1.25, 1.25, 1.35, 1.45][max(0, i)] : i === 2 ? 1.44 : i > 3 ? 1.92 : 1.72);
      if (!B.upd || last === null) pose(i < 0 ? 2 : END[i], 0);
    };
    K.idle(B, t => { last = t; const e = t - t0; if (step < 0) pose(2, t); else { const k = cl((e - 0.35) / DUR[step], 0, 1); pose(mix(FROM[step], END[step], k), t); } fr.tick(t); XE.tight(WIDE1 ? 0.68 : 0.6); });
    const ALL = ['green', 'purple', 'centro', 'cell', 'plasm', 'centriole'];
    K.views(B, {
      xray: ['cell', 'plasm', 'envelope', 'haploid'],
      cutaway: { parts: ['cell', 'plasm', 'envelope', 'haploid'], normal: [0, 0, -1], point: [0, 0, 0.12] },
      steps: [
        { caption: 'الطور البيني: يتضاعف DNA، ويتكاثف الكروماتين داخل النواة.', sourcePage: 204, parts: [...ALL, 'envelope'] },
        { caption: 'الطور التمهيدي الأول: يرتبط كل كروموسومين متماثلين على امتداد طوليهما بعملية التصالب، وكل كروموسوم مكون من كروماتيدين شقيقين.', sourcePage: 202, parts: [...ALL, 'envelope'] },
        { caption: 'العبور: يتبادل الكروموسومان المتماثلان الأخضر والأرجواني أجزاء منهما، فتنتج مجموعات جديدة من الجينات.', sourcePage: 202, parts: [...ALL, 'envelope', 'cross'] },
        { caption: 'الطور الاستوائي الأول: تصطف أزواج الكروموسومات المتماثلة عند خط استواء الخلية، وترتبط بها الخيوط المغزلية.', sourcePage: 202, parts: [...ALL, 'fibre', 'equator', 'cross'] },
        { caption: 'الطور الانفصالي الأول: تنفصل الكروموسومات المتماثلة وتتحرك إلى الأقطاب المتقابلة، ويبقى كل منها مكونا من كروماتيدين شقيقين.', sourcePage: 203, parts: [...ALL, 'fibre'] },
        { caption: 'الطور النهائي الأول: ينقسم السيتوبلازم، وتحتوي كل خلية على نصف عدد الكروموسومات المتماثلة الأصلية.', sourcePage: 203, parts: [...ALL, 'fibre'] },
        { caption: 'الطور التمهيدي الثاني: تتكاثف الكروموسومات، ويتكون الجهاز المغزلي في كل خلية جديدة دون أن يتضاعف DNA مرة أخرى.', sourcePage: 203, parts: [...ALL, 'fibre'] },
        { caption: 'الطور الاستوائي الثاني: تترتب الكروموسومات الأحادية المجموعة عند خط استواء كل خلية بواسطة الخيوط المغزلية.', sourcePage: 203, parts: [...ALL, 'fibre', 'equator'] },
        { caption: 'الطور الانفصالي الثاني: تنقسم السنتروميرات، وتسحب الخيوط المغزلية الكروماتيدات الشقيقة إلى الأقطاب المتقابلة.', sourcePage: 204, parts: [...ALL, 'fibre', 'haploid'] },
        { caption: 'الطور النهائي الثاني: يحيط الغلاف النووي بالكروموسومات، وتنتج أربع خلايا أحادية المجموعة الكروموسومية (1n) غير متطابقة وراثيا.', sourcePage: 203, parts: [...ALL, 'envelope', 'haploid'] }
      ],
      onStep: i => go(i)
    });
    go(-1);
  });

  /* ---- أدوات مشتركة بين 8-2 و8-3 ---- */
  /* حروف الجينات: خطوط أنبوبية قصيرة */
  const GLY = { Y: [[[-0.5, 1], [0, 0.42]], [[0.5, 1], [0, 0.42], [0, -0.1]]], y: [[[-0.36, 0.55], [0, -0.05]], [[0.38, 0.55], [0, -0.05], [-0.2, -0.45], [-0.42, -0.5]]], A: [[[-0.5, -0.1], [0, 1.02], [0.5, -0.1]], [[-0.3, 0.3], [0.3, 0.3]]], a: [[[0.32, 0.55], [0.32, -0.1]], [[0.3, 0.42], [-0.02, 0.56], [-0.34, 0.24], [-0.04, -0.1], [0.3, 0.06]]], B: [[[-0.4, -0.1], [-0.4, 1]], [[-0.4, 1], [0.22, 0.94], [0.2, 0.52], [-0.38, 0.48]], [[-0.38, 0.48], [0.38, 0.42], [0.34, -0.08], [-0.4, -0.1]]], b: [[[-0.32, 1], [-0.32, -0.1]], [[-0.3, 0.4], [0.02, 0.56], [0.34, 0.22], [0.02, -0.1], [-0.3, 0.06]]],
    w: [[[-0.5, 0.55], [-0.24, -0.1], [0, 0.42], [0.24, -0.1], [0.5, 0.55]]], v: [[[-0.36, 0.55], [0, -0.1], [0.36, 0.55]]] };
  function glyph(K, ch, h, r) {
    const G = []; GLY[ch].forEach(l => { const sharp = 'YyAvw'.indexOf(ch) >= 0 && l.length > 2 && !(ch === 'y'); const p = []; l.forEach((q, i) => { p.push([q[0] * h, q[1] * h, 0]); if (sharp && i && i < l.length - 1) p.push([q[0] * h + 0.001, q[1] * h - 0.001, 0]); });
      const c = sharp ? new THREE.CatmullRomCurve3(p.map(q => K.V3(q[0], q[1], 0)), false, 'catmullrom', 0.02) : curve(p); G.push(nouv(new THREE.TubeGeometry(c, LOW ? 5 : 9, r, LOW ? 5 : 7))); [p[0], p[p.length - 1]].forEach(q => G.push(nouv(U.moved(new THREE.SphereGeometry(r, 6, 5), q)))); });
    return U.merge(G);
  }
  const imesh = (K, g, geo, m, n) => { const im = K.inst(g, geo, m, Array.from({ length: n }, () => ({ p: [0, 0, 0], s: 0.6 }))); im.frustumCulled = false; for (let i = 0; i < n; i++) U.setInst(im, i, [0, 0, 0], null, 1e-4); return im; };
  /* ترص النسخ الظاهرة في أول المصفوفة ولا ترسم المتلاشية */
  const trim = im => { const a = im.instanceMatrix.array; let n = 0; for (let i = 0; i < im.instanceMatrix.count; i++) if (hypot(a[i * 16], a[i * 16 + 1], a[i * 16 + 2]) > 2e-3) { if (n < i) a.copyWithin(n * 16, i * 16, i * 16 + 16); n++; } im.count = max(1, n); im.visible = n > 0; };
  /* كرة خلية: قاع داكن من الداخل يرى من الأمام فقط، وغشاء زجاجي */
  function ball() { const a = lin(0x3d7098), b = lin(0x0c2036); return tint(nouv(new THREE.SphereGeometry(1, LOW ? 24 : 44, LOW ? 16 : 30)), (C, ao, x, y, z) => C.copy(b).lerp(a, 0.35 + 0.5 * (0.5 + 0.5 * noise(x * 1.7, y * 1.7, z * 1.7)))); }
  const cellPair = (K, g, n) => { const m = vcm(K, 0x1c3248, { r: 0.62 }); m.side = THREE.BackSide; const a = imesh(K, g, ball(), m, n), b = imesh(K, g, nouv(new THREE.SphereGeometry(1, LOW ? 24 : 44, LOW ? 16 : 30)), glass(K, 0x8fcdf5, { k: [0, 1.15], ei: 0.02 }), n); b.renderOrder = 6; b.userData.noOcclude = true; return { set(i, p, s) { U.setInst(a, i, p, null, s); U.setInst(b, i, p, null, s); }, trim() { trim(a); trim(b); } }; };
  /* محور الكروموسوم المفرد عند البعد y (يطابق chromo بكروماتيد واحد) */
  const ROD = { a: 0.42, b: 0.6, r: 0.1, bend: 0.06, seed: 2 }, rodX = y => { const u = y / (y < 0 ? ROD.a : ROD.b); return ROD.bend * u * u + 0.05 * sin(y * 5 + ROD.seed) * abs(u); };
  /* بطاقة الجين: قرص مدور الحافة بلون الجين عليه حرفه بارزا بلون داكن؛ مركزه نقطة الأصل ونصف قطره r */
  const INK = 0x1c1530, coin = (K, ch, r, c) => {
    const m = LOW ? 18 : 28, P = [[0, -0.2], [0.72, -0.2], [0.93, -0.13], [1, 0], [0.95, 0.12], [0.86, 0.19], [0.79, 0.17], [0.4, 0.17], [0, 0.17]].reverse().map(q => new THREE.Vector2(max(q[0] * r, 1e-4), -q[1] * r)), g = new THREE.LatheGeometry(P, m); g.computeVertexNormals();
    const low = 'yavw'.indexOf(ch) >= 0, h = r * (ch === 'y' ? 1.16 : low ? 1.4 : 1.08), y0 = ch === 'y' ? 0.02 : low ? 0.225 : 0.45; return U.merge([tint(nouv(U.moved(g, null, [-PI / 2, 0, 0])), duo(c[0], c[1]), (x, y, z) => 0.72 + 0.28 * sst(-0.1 * r, 0.16 * r, z)), tint(U.moved(glyph(K, ch, h, r * 0.15), [0, -y0 * h, r * 0.17], null, [1, 1, 0.7]), C => C.copy(lin(INK)))]);
  };
  /* حلقة الجين: حزام مدور ملتصق بالكروموسوم */
  const band = (K, r, h, c) => { const P = []; for (let i = 0; i <= 10; i++) { const t = i / 10 * PI; P.push(new THREE.Vector2(r * (0.8 + 0.4 * pow(sin(t), 0.45)), -cos(t) * h)); } const g = new THREE.LatheGeometry(P, LOW ? 14 : 24); g.computeVertexNormals(); return tint(nouv(g), duo(c[0], c[1]), (x, y) => 0.62 + 0.38 * (1 - pow(abs(y / h), 3))); };

  /* =================================================================
   * 8-2 الوراثة المندلية (ص 208–215)
   * ================================================================= */
  const YEL = [0xf5ad10, 0x6e3a02], GRE = [0x3f9e1f, 0x0d3308];
  /* بذرة بازلاء مفتوحة من الأمام: غلاف وفلقتان وتجويف تظهر فيه خلية مكبرة */
  const peaF = (x, y, z) => hypot(x, y * 1.03, z * 1.04) - 1 + 0.018 * sin(x * 3 + 1) * sin(y * 4 + z * 2);
  function peaOpen(p) {
    const co = lin(p.c[0]), cd = lin(p.c[1]), fl = lin(p.f), fd = lin(p.fd), rim = lin(p.rim), hil = lin(0x7a5426), C = new THREE.Color(), Q = [], n1 = LOW ? 15 : 26, n2 = LOW ? 9 : 15, Z = 0.42, ro = sqrt(1 - Z * Z), T0 = Math.acos(-Z);
    /* المقطع [نصف القطر، z، المنطقة، الإضاءة]: غلاف خارجي ثم حافة مدورة لسمك الغلاف ثم وجه الفلقتين ثم جدار التجويف */
    for (let i = 0; i < n1; i++) { const t = T0 * i / n1; Q.push([sin(t), -cos(t), 0, 1]); }
    for (let i = 0; i <= 6; i++) { const f = i / 6 * PI, h = 0.027, k = 1 - h + h * cos(f); Q.push([ro * k - Z * h * sin(f), Z * k + ro * h * sin(f), i < 1 ? 0 : 1, 1]); }
    [[0.862, 0.372, 0.1], [0.852, 0.366, 0.25], [0.843, 0.384, 0.7], [0.826, 0.4, 0.95], [0.8, 0.407, 1], [0.77, 0.405, 1], [0.745, 0.392, 0.95], [0.729, 0.368, 0.85]].forEach(q => Q.push([q[0], q[1], 2, q[2]]));
    for (let i = 0; i <= n2; i++) { const t = mix(1.42, 0, i / n2); Q.push([0.722 * sin(t), 0.45 - 0.722 * cos(t), 3, 0.25 + 0.55 * pow(sin(t), 2)]); }
    const A = []; for (let i = 0, m = LOW ? 40 : 72; i <= m; i++) A.push(i / m * 2 * PI); [PI / 2, 1.5 * PI].forEach(c => { for (let i = -3; i <= 3; i++) if (i) A.push(c + i * 0.017); }); A.sort((x, y) => x - y);
    const P = [], N = [], K0 = [], I = [], m = A.length;
    Q.forEach((q, i) => {
      const u = Q[max(0, i - 1)], v = Q[min(Q.length - 1, i + 1)]; let nr = v[1] - u[1], nz = u[0] - v[0]; const l = hypot(nr, nz) || 1; nr /= l; nz /= l; if (i === 0) { nr = 0; nz = -1; } if (i === Q.length - 1) { nr = 0; nz = 1; }
      A.forEach(a => {
        const c = cos(a), s = sin(a), x = q[0] * c, y = q[0] * s, z = q[1], w = 1 + 0.016 * sin(x * 3 + 1) * sin(y * 4 + z * 2), g = q[2] >= 2 ? exp(-pow(x / 0.02, 2)) * sst(0.45, 0.66, abs(y)) : 0;
        P.push(x * w, y * w * 0.975, z * w - 0.03 * g * (q[2] === 2 ? 1 : 0)); N.push(nr * c, nr * s, nz);
        const n = 0.5 + 0.5 * noise(x * 1.3, y * 1.3, z * 1.3);
        if (q[2] === 0) { C.copy(cd).lerp(co, cl(0.86 + 0.12 * n - 0.16 * sst(0.2, -0.9, z), 0, 1)); C.lerp(hil, 0.6 * sst(1.2, 0.7, hypot((y + 0.1) / 0.24, (x + 0.78) / 0.12)) * (z < 0 ? 1 : 0)); }
        else if (q[2] === 1) C.copy(co).lerp(rim, 0.75);
        else C.copy(fd).lerp(fl, cl(q[3] - 0.08 * n, 0, 1)).lerp(fd, 0.75 * g);
        K0.push(C.r, C.g, C.b);
      });
    });
    for (let i = 0; i < Q.length - 1; i++) for (let j = 0; j < m - 1; j++) { const v = i * m + j, w = v + m; I.push(v, v + 1, w, w, v + 1, w + 1); }
    return geom(P, N, K0, I);
  }
  /* بذرة كاملة: مستديرة ملساء أو مجعدة بتجاعيد غير منتظمة */
  function peaWhole(p, wr) {
    const co = lin(p.c[0]), cd = lin(p.c[1]), dk = lin(0x3a2410);
    const W = (x, y, z) => { const u = x + 0.3 * sin(y * 2.3 + z * 1.7), v = y + 0.32 * sin(z * 2.1 + x * 1.3), w = z + 0.3 * sin(x * 2.6 + y * 1.1); return pow(abs(sin(u * 3.1 + 1.3 * sin(v * 2.4))), 0.55) * 0.55 + pow(abs(sin(v * 3.6 + 1.5 * sin(w * 2.7) + 1)), 0.6) * 0.45; };
    return net((x, y, z) => { const d = peaF(x, y, z); if (!wr || d > 0.3) return d; return d + 0.02 + 0.2 * (1 - W(x, y, z)); }, [-1.1, -1.1, -1.1], [1.1, 1.1, 1.1], wr ? 0.1 : 0.16, (C, ao, x, y, z) => { const n = 0.5 + 0.5 * noise(x * 1.6, y * 1.6, z * 1.6), k = wr ? pow(cl(ao, 0, 1), 1.3) * (0.35 + 0.65 * W(x, y, z)) : cl(ao, 0, 1); C.copy(cd).lerp(co, cl(0.14 + 0.86 * k - 0.1 * n, 0, 1)); C.lerp(dk, 0.45 * sst(1.2, 0.6, hypot((y - 0.8) / 0.1, (x - 0.1) / 0.22, (z - 0.55) / 0.3))); }, wr ? 0.16 : 0.2, wr ? 1.35 : 1.25);
  }
  /* قرن مفتوح: نصفه الخلفي قشرة سميكة، مع كأس وعنق وطرف منحن */
  const PODY = x => 0.12 * sin((x + 1.7) * 0.92) - 0.06, PODW = x => 0.4 * pow(max(0, 1 - pow(abs(x / 1.74), 4.2)), 0.62) + 0.012;
  function podOpen() {
    const f = (x, y, z) => { const w = PODW(cl(x, -1.72, 1.72)), dx = max(0, abs(x) - 1.7), cy = PODY(x); let d = (hypot((y - cy), z * 1.16) - w * (1 + 0.035 * sin(x * 7.4 + 1.2))) * 0.8; return hypot(max(d, 0), dx) + min(d, 0); }, a = lin(0x4f9f2c), b = lin(0x123c0c), c = lin(0xa9d271), e = lin(0x4f7f28), ed = lin(0xc9e596);
    return net((x, y, z) => { const d = f(x, y, z); if (d > 0.2) return d; return smax(smax(d, -d - 0.085, 0.02), z - 0.05 - 0.05 * sin(x * 2.2), 0.03); }, [-1.85, -0.75, -0.5], [1.85, 0.75, 0.2], 0.046, (C, ao, x, y, z) => { const d = f(x, y, z), n = 0.5 + 0.5 * noise(x * 2.2, y * 2.2, z * 2); if (z > 0.02 + 0.05 * sin(x * 2.2)) C.copy(ed); else if (d < -0.045) C.copy(e).lerp(c, cl(0.2 + 0.75 * ao + 0.12 * n, 0, 1)); else C.copy(b).lerp(a, cl(0.12 + 0.75 * ao + 0.2 * sin(x * 21 + y * 30 * (y > 0 ? 1 : -1)) * 0.3 - 0.1 * n, 0, 1)); }, 0.12, 1.5);
  }
  /* سطح ورقي: نصف عرض w(t) على طول L مع طي حول العرق الأوسط وانحناء وتموج */
  function leafGeo(o) {
    const n = LOW ? 11 : 20, m = LOW ? 6 : 10, P = [], C0 = [], I = [], hi = lin(o.c[0]), lo = lin(o.c[1]), vein = lin(o.v || o.c[0]), C = new THREE.Color();
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const t = i / n, s = j / m * 2 - 1, w = o.w(t), x = s * w, y = o.L * t + (o.notch || 0) * -pow(abs(s), 1.5) * sst(0.7, 1, t) + (o.lift || 0) * abs(s) * w * 0.3, z = (o.fold || 0) * abs(x) + (o.bend || 0) * t * t * o.L + 0.03 * (o.wave || 0) * sin(t * 13 + s * 2) * abs(s); P.push(x, y, z); const vn = exp(-pow(s / 0.09, 2)) + 0.45 * pow(max(0, cos((t * 9 - abs(s) * 2.2) * PI)), 8) * (1 - abs(s) * 0.5); C.copy(lo).lerp(hi, cl(0.55 + 0.4 * abs(s) - 0.15 * sin(t * 5), 0, 1)).lerp(vein, cl(vn * 0.6, 0, 0.7)); C0.push(C.r, C.g, C.b); }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const v = i * (m + 1) + j, w = v + m + 1; I.push(v, v + 1, w, w, v + 1, w + 1); }
    return geom(P, null, C0, I);
  }

  const WIDE = window.innerWidth > window.innerHeight * 1.2;
  const EX2 = { order: [], axis: [0, 1, 0], gap: 0.09, fixed: ['cells', 'gamete', 'zygote', 'chrom', 'square', 'green', 'wrinkled', 'pod', 'plant', 'flower', 'stem', 'domY', 'recy'], out: { yellow: WIDE ? [-1, 0, 0] : [0, -1, 0] } };
  D('b22_8_2', {
    name: 'الجينات المتقابلة وتجربة مندل', chapter: 8, lesson: '8-2', sourcePage: 211, explode: EX2,
    alt: 'بذرة بازلاء صفراء من الجيل الأول مفتوحة تظهر فيها خلية مكبرة وزوج من الكروموسومات يحمل أحدهما الجين Y والآخر الجين y، ثم خطوات تجربة مندل: نبات البازلاء، وبذور جيل الآباء، وانفصال الجينات المتقابلة في الأمشاج، والإخصاب، والجيل الأول، ثم الجيل الثاني في مربع بانيت وفي قرن مفتوح بنسبة 3 إلى 1، وبذور التلقيح الثنائي. الأحجام غير متناسبة.'
  }, (K, B) => {
    const sc = scenes(B), GE = ['gen'], PO = ['pod'], PL = ['plant'], DI = ['di'];
    const ye = K.part(B, 'yellow', 'بذور صفراء', 209, 'الصفة السائدة: ظهرت في جميع أفراد الجيل الأول، وتكون YY أو Yy.', [0, -1, 0], 0.4), gn = K.part(B, 'green', 'بذور خضراء', 209, 'الصفة المتنحية: لم يظهر تأثيرها في الجيل الأول، وطرازها الجيني yy دائما.', [0, -1, 0], 0.4);
    const dY = K.part(B, 'domY', 'جين اللون الأصفر Y', 211, 'جين سائد، يرمز إليه بحرف كبير، ويمنع ظهور صفة البذور الخضراء.', [-1, 0, 0], 0.4), ry = K.part(B, 'recy', 'جين اللون الأخضر y', 211, 'جين متنح، يرمز إليه بحرف صغير، لا يختفي بل يمنع من إظهار صفته.', [1, 0, 0], 0.4);
    const kr = K.part(B, 'chrom', 'الكروموسومات', 212, 'تتوزع عليها الجينات، وتنفصل في أثناء الانقسام المنصف.', [0, 0, 1], 0.4), cl0 = K.part(B, 'cells', 'الخلية الأبوية', 212, 'تحمل زوجا من الجينات المتقابلة. الخلية هنا مكبرة كثيرا داخل البذرة.', [0, 0, 1], 0.4), ga = K.part(B, 'gamete', 'الأمشاج', 211, 'حبوب لقاح أو بويضات، يحوي كل مشيج منها جينا واحدا من زوج الجينات المتقابلة.', [0, 0, 1], 0.4), zy = K.part(B, 'zygote', 'اللاقحة', 211, 'تنتج عن الإخصاب، وفيه تتحد الجينات المتقابلة للصفة مرة أخرى.', [0, 0, 1], 0.4);
    const sq = K.part(B, 'square', 'مربع بانيت', 213, 'يستعمل لتوقع الأبناء المحتملين والناتجين عن التلقيح بين طرازين جينيين معروفين للآباء.', [0, 0, -1], 0.4), wk = K.part(B, 'wrinkled', 'البذور المجعدة', 212, 'صفة متنحية يرمز إليها بالحرف r، والبذور المستديرة R سائدة عليها.', [0, -1, 0], 0.4), po = K.part(B, 'pod', 'القرن', 209, 'لون القرن وشكله من الصفات السبع التي درسها مندل.', [0, 0, -1], 0.4);
    const pl = K.part(B, 'plant', 'نبات البازلاء', 208, 'يمتاز بسهولة زراعته ونموه، ويتكاثر بالتلقيح الذاتي عادة.', [0, 0, -1], 0.4), fw = K.part(B, 'flower', 'الزهرة', 209, 'لون الزهرة وموقعها من الصفات السبع، ونقل مندل بينها الأمشاج الذكرية (حبوب اللقاح) يدويا.', [0, 0, 1], 0.4), st = K.part(B, 'stem', 'الساق', 209, 'طول الساق من الصفات السبع التي درسها مندل.', [0, 0, -1], 0.4);

    /* ---- مشهد الأجيال ---- */
    const PY = { c: YEL, f: 0xf9d27a, fd: 0xa8620c, rim: 0xffeab0 }, PG = { c: GRE, f: 0xb5da74, fd: 0x446f1c, rim: 0xdcf0b0 }, mY = () => vcm(K, 0x7a5410, { r: 0.34 }), mG = () => vcm(K, 0x2a5a1c, { r: 0.34 });
    const iY = imesh(K, sc.add(ye, GE), peaOpen(PY), mY(), 4), iG = imesh(K, sc.add(gn, GE), peaOpen(PG), mG(), 2);
    const nCl = cellPair(K, sc.add(cl0, GE), 7), nGa = cellPair(K, sc.add(ga, GE), 8), nZy = cellPair(K, sc.add(zy, GE), 1);
    const VIO = [0x7f6df2, 0x231a72], rod = chromo(Object.assign({ one: true, c: VIO, n: LOW ? 30 : 60, m: LOW ? 8 : 14 }, ROD)), iK = imesh(K, sc.add(kr, GE), rod, vcm(K, 0x3a2f8c, { r: 0.36 }), 16);
    const al = (g, ch, c) => { const y = 0.33, b = U.moved(band(K, ROD.r, 0.07, c), [rodX(y), y, 0]), t = U.moved(coin(K, ch, 0.155, c), [rodX(y) + 0.245, y, 0.02]); return imesh(K, g, U.merge([b, t]), vcm(K, c[1], { r: 0.3 }), 8); };
    const iA = [al(sc.add(dY, GE), 'Y', [0xffc51f, 0x9a5c00, 0xffd84a]), al(sc.add(ry, GE), 'y', [0x4fd044, 0x126018, 0x7dee6a])];
    const line = tint(nouv(U.moved(new THREE.CylinderGeometry(0.012, 0.012, 1, 6), null, null)), C => C.copy(lin(0xe9d9a0))), iL = imesh(K, sc.add(sq, GE), line, vcm(K, 0x8a7a40, { r: 0.5 }), 6);
    const COLX = [-0.12, 1.0], ROWY = [0.12, -1.02], HX = -1.12, HY = 1.16;
    [[COLX[0] - 0.56, -0.45], [COLX[1] - 0.56, -0.45], [COLX[1] + 0.56, -0.45]].forEach((p, i) => iL.userData['v' + i] = p);
    let T = 3; const LST = [];
    const put = (n, type, p, s, rz) => { U.setInst(iK, n, p, [0, 0, rz || 0], s); LST.push([type, p, s, rz || 0]); };
    /* زوج الكروموسومات داخل خلية عند p بحجم s: الأيسر 0 والأيمن 1 */
    const slot = (p, s, i) => [p[0] + (i ? 0.17 : -0.4) * s, p[1] - 0.07 * s, (p[2] || 0) + 0.45 * s], ONE = (p, s) => [p[0] - 0.12 * s, p[1] - 0.05 * s, (p[2] || 0) + 0.1 * s], l3 = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2] || 0, b[2] || 0, u)];
    const genPose = (Tn, t) => {
      T = Tn; const a = seg(T, 0, 1), b = seg(T, 1, 2), c = seg(T, 2, 3), d = seg(T, 3, 4), e = seg(T, 4, 5), bob = i => 0.015 * sin(t * 0.9 + i * 2.1); LST.length = 0;
      const PA = WIDE ? [mix(-1.12, -1.78, a), 0, 0] : [0, mix(0.8, 1.28, a), 0], PB = [-PA[0], -PA[1], 0], S0 = WIDE ? 1.06 : 0.76, sP = mix(S0, WIDE ? 0.5 : 0.3, a) * (1 - b), RK = 0.82;
      const FP = l3([0, 0, 0], [0.44, -0.45, 0], d), sF = (T > 2 ? mix(0.5, 1.28, c) : 0) * mix(1, 0.62, d) * (1 - e);
      const pea = (im, i, p, s) => U.setInst(im, i, p, [0, 0.04 * sin(t * 0.6 + i), 0.05 * sin(t * 0.5 + i)], max(s, 1e-4));
      pea(iY, 0, T > 2 ? FP : PA, T > 2 ? sF : sP); pea(iG, 0, PB, sP);
      const lens = (i, p, s) => nCl.set(i, [p[0], p[1], (p[2] || 0) + 0.45 * s], max(0.69 * s, 1e-4)); lens(0, PA, sP); lens(1, PB, sP); lens(2, FP, sF * sst(0.05, 0.4, c));
      /* أمشاج الآباء: لكل مشيج جين واحد */
      const GP = WIDE ? [[-0.6, 0.58, 0], [-0.6, -0.58, 0], [0.6, 0.58, 0], [0.6, -0.58, 0]] : [[-0.56, 0.5, 0], [0.56, 0.5, 0], [-0.56, -0.5, 0], [0.56, -0.5, 0]], rG = WIDE ? 0.55 : 0.47, Z = [0, 0, 0];
      GP.forEach((g, i) => {
        const src = i < 2 ? PA : PB, side = i % 2, used = side === 0, ty = i < 2 ? 0 : 1, g2 = used ? l3([g[0], g[1] + bob(i), 0], [WIDE ? (i < 2 ? -0.3 : 0.3) * (1 - b) : 0, WIDE ? 0 : (i < 2 ? 0.3 : -0.3) * (1 - b), 0], b) : [g[0], g[1] + bob(i), 0], show = sst(0.25, 0.9, a) * (used ? 1 - sst(0.55, 0.95, b) : 1 - sst(0, 0.5, b));
        nGa.set(i, g2, max(rG * show, 1e-4)); let p = l3(slot(src, sP || 0.01, side), ONE(g2, rG * 1.5), a), s = mix(RK * S0, WIDE ? 0.68 : 0.58, a);
        if (used) { p = l3(p, slot(Z, 0.72, ty), b); s = mix(s, 0.66, b); p = l3(p, slot(FP, T > 2 ? sF : 0.72, ty), c); s = mix(s, RK * (T > 3 ? sF : 1.28), c); s *= T > 4 ? 1 - e : 1; } else s *= 1 - sst(0, 0.5, b);
        put(i, ty, p, max(s, 1e-4));
      });
      nZy.set(0, [0, 0, 0.28 * c], max(sst(0.5, 1, b) * mix(0.66, 0.9, c) * (1 - sst(0.35, 0.7, c)), 1e-4));
      /* تلقيح الجيل الأول ذاتيا: مشيجان ذكريان في الأعلى وأنثويان في الجانب */
      const H = [[COLX[0], HY], [COLX[1], HY], [HX, ROWY[0]], [HX, ROWY[1]]], rH = 0.36;
      H.forEach((h, i) => { const ty = i % 2, p = l3([FP[0], FP[1], 0.3], [h[0], h[1] + bob(i) * 0.6, 0], d), s = sst(0.1, 0.8, d); nGa.set(4 + i, p, max(rH * s, 1e-4)); put(4 + i, ty, ONE(p, rH * 1.5), max(0.46 * s, 1e-4)); });
      /* الأبناء الأربعة: يأخذ كل منهم جينا من كل مشيج */
      let ny = 1; [0, 1].forEach(r => [0, 1].forEach(q => {
        const i = r * 2 + q, p = [COLX[q], ROWY[r], 0], s = 0.53 * sst(0.45, 1, e), dom = !(q && r); if (dom) pea(iY, ny++, p, s); else pea(iG, 1, p, s); lens(3 + i, p, s);
        const hm = H[q], hf = H[2 + r], swap = q > r ? 1 : 0, u = sst(0, 0.75, e), sR = 0.435 * sst(0, 0.12, e); put(8 + i * 2, q, l3(ONE(hm, rH * 1.5), slot(p, 0.53, swap ? 1 : 0), u), max(sR, 1e-4)); put(9 + i * 2, r, l3(ONE(hf, rH * 1.5), slot(p, 0.53, swap ? 0 : 1), u), max(sR, 1e-4));
      }));
      const cn = [0, 0]; LST.forEach(q => U.setInst(iA[q[0]], cn[q[0]]++, q[1], [0, 0, q[3]], q[2]));
      [iY, iG, iK, iA[0], iA[1]].forEach(trim); [nCl, nGa, nZy].forEach(q => q.trim());
      const g = sst(0.1, 0.5, e), x0 = COLX[0] - 0.56, x1 = COLX[1] + 0.56, xm = (COLX[0] + COLX[1]) / 2, y0 = ROWY[1] - 0.57, y1 = ROWY[0] + 0.57, ym = (ROWY[0] + ROWY[1]) / 2;
      [x0, xm, x1].forEach((x, i) => U.setInst(iL, i, [x, ym, -0.1], null, [g || 1e-4, (y1 - y0) * g + 1e-4, g || 1e-4])); [y0, ym, y1].forEach((y, i) => U.setInst(iL, 3 + i, [xm, y, -0.1], [0, 0, PI / 2], [g || 1e-4, (x1 - x0) * g + 1e-4, g || 1e-4])); trim(iL);
    };

    /* ---- القرن: ست بذور صفراء واثنتان خضراوان ---- */
    const PR = 0.92, pR = [cos(PR), sin(PR)], tp = (x, y, z) => [x * pR[0] - y * pR[1], x * pR[1] + y * pR[0], z || 0], gp = sc.add(po, PO); gp.rotation.z = PR;
    K.add(gp, defer(() => {
      const G = [podOpen()], sp = leafGeo({ L: 0.42, w: t => 0.13 * pow(sin(PI * min(1, 0.12 + t * 0.88)), 0.8) * (1 - 0.3 * t), c: [0x5aa83c, 0x1c5016], bend: 0.25, fold: 0.3 });
      for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI + 0.3; G.push(U.moved(sp.clone(), [-1.72, PODY(-1.7) + cos(a) * 0.05, sin(a) * 0.05], new THREE.Quaternion().setFromUnitVectors(K.V3(0, 1, 0), K.V3(0.8, cos(a) * 0.62, sin(a) * 0.62).normalize()))); } sp.dispose();
      G.push(tint(nouv(U.tubeGeo(K, [[-2.15, 0.12, -0.05], [-1.95, 0.02, -0.02], [-1.68, PODY(-1.68), 0]], 0.055, null, 14, 10)), duo(0x5aa83c, 0x1c5016), () => 0.8), tint(nouv(U.tubeGeo(K, [[1.66, PODY(1.66), 0], [1.85, PODY(1.7) + 0.05, 0], [1.95, PODY(1.7) + 0.2, 0.02]], 0.04, t => 1 - 0.75 * t, 12, 8)), duo(0x6fbf46, 0x1c5016), () => 0.8));
      for (let i = 0; i < 8; i++) { const x = -1.36 + i * 0.39; G.push(tint(nouv(U.tubeGeo(K, [[x - 0.03, PODY(x) + 0.36 * PODW(x) / 0.4, -0.06], [x, PODY(x) + 0.2, 0.0]], 0.02, null, 6, 6)), duo(0xc6e59a, 0x5f8f34), () => 0.8)); }
      return U.merge(G);
    }), (() => { const m = vcm(K, 0x24501a, { r: 0.45 }); m.side = THREE.DoubleSide; return m; })());
    const rY = defer(() => peaWhole(PY, false)), gG = defer(() => peaWhole(PG, false)), seeds = Array.from({ length: 8 }, (_, i) => { const x = -1.36 + i * 0.39; return { p: tp(x, PODY(x) - 0.015, 0.03), g: i === 2 || i === 6, s: i === 0 || i === 7 ? 0.17 : 0.2, r: [0.3 * sin(i * 3), 0.4 * cos(i * 2), PR] }; });
    const iPY = imesh(K, sc.add(ye, PO), rY, mY(), 6), iPG = imesh(K, sc.add(gn, PO), gG, mG(), 2);
    const podPose = (t, e) => { let a = 0, b = 0; seeds.forEach((q, i) => { const s = q.s * (0.2 + 0.8 * seg(e, 0.1 + i * 0.12, 0.8 + i * 0.12)); U.setInst(q.g ? iPG : iPY, q.g ? b++ : a++, q.p, [q.r[0] + 0.04 * sin(t + i), q.r[1], q.r[2]], s); }); };

    /* ---- التلقيح الثنائي: 16 بذرة، 9 : 3 : 3 : 1 ---- */
    const dg = [sc.add(ye, DI), sc.add(gn, DI), sc.add(wk, DI)], iR = imesh(K, dg[0], defer(() => peaWhole(PY, false)), mY(), 9), iR2 = imesh(K, dg[1], defer(() => peaWhole(PG, false)), mG(), 3), iW = imesh(K, dg[2], defer(() => peaWhole(PY, true)), mY(), 3), iW2 = imesh(K, dg[2], defer(() => peaWhole(PG, true)), mG(), 1);
    const diPose = (t, e) => { let n = [0, 0, 0, 0]; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const k = (c === 3 ? 1 : 0) + (r === 3 ? 2 : 0), im = [iR, iR2, iW, iW2][k], i = r * 4 + c; U.setInst(im, n[k]++, [(c - 1.5) * 0.76 + (c === 3 ? 0.1 : -0.02), (1.5 - r) * 0.76 - (r === 3 ? 0.1 : -0.02), 0], [0.35 * sin(i * 2.4) + 0.05 * sin(t * 0.7 + i), 0.7 * sin(i * 1.7) + 0.06 * sin(t * 0.5 + i), 0.5 * sin(i * 3.1)], 0.355 * seg(e, i * 0.07, i * 0.07 + 0.5)); } };

    /* ---- نبات البازلاء ---- */
    const VINE = curve([[-0.1, -1.75, 0], [0.06, -1.25, 0.05], [-0.1, -0.7, -0.03], [0.1, -0.15, 0.05], [-0.06, 0.4, 0], [0.1, 0.95, 0.04], [0.0, 1.4, 0], [0.08, 1.7, 0.05]]), NODE = [0.14, 0.29, 0.44, 0.58, 0.72, 0.85], up = K.V3(0, 1, 0);
    const vStem = sc.add(st, PL), dbl = (g, o) => { const m = vcm(K, g, o); m.side = THREE.DoubleSide; return m; };
    K.add(vStem, defer(() => tint(nouv(new THREE.TubeGeometry(VINE, LOW ? 40 : 80, 0.045, LOW ? 8 : 12)), (C, ao, x, y) => C.copy(lin(0x2c6a22)).lerp(lin(0x7fc050), 0.55 + 0.3 * sin(y * 9) + 0.15 * sin(x * 60)))), vcm(K, 0x24501a, { r: 0.5 }));
    const gpl = sc.add(pl, PL);
    K.add(gpl, defer(() => {
      const LF = leafGeo({ L: 0.46, w: t => 0.165 * pow(sin(PI * pow(t, 0.72)), 0.75) + 0.004, c: [0x3f9a34, 0x0f431a], v: 0x8fc866, fold: 0.28, bend: -0.22, wave: 0.5 }), SPL = leafGeo({ L: 0.34, w: t => 0.17 * pow(sin(PI * pow(min(1, t * 0.94 + 0.05), 0.55)), 0.7) + 0.004, c: [0x55aa3e, 0x17501c], v: 0xa0d275, fold: 0.35, bend: -0.1 }), G = [], q = new THREE.Quaternion(), qt = new THREE.Quaternion(), tub = (p, r, tp2, n) => G.push(tint(nouv(U.tubeGeo(K, p, r, t => 1 - tp2 * t, n, 6)), duo(0x7fc050, 0x2c6a22), () => 0.85));
      const leaf = (g, p, d, roll, s) => { q.setFromUnitVectors(up, K.V3(d[0], d[1], d[2]).normalize()); qt.setFromAxisAngle(up, roll); G.push(U.moved(g.clone(), p, q.clone().multiply(qt), s)); };
      NODE.forEach((u, i) => {
        const P = VINE.getPointAt(u), s = i % 2 ? 1 : -1, k = 1 - 0.06 * i, z = 0.12 * cos(i * 2), R = t => [P.x + s * (0.12 + 0.95 * t) * k, P.y + (0.05 + 0.5 * t - 0.18 * t * t) * k, P.z + z * t + 0.1 * sin(t * 3)];
        leaf(SPL, [P.x, P.y, P.z + 0.03], [s * 0.7, 0.7, 0.5], 0.3 * s, k); leaf(SPL, [P.x, P.y, P.z + 0.03], [-s * 0.75, 0.45, 0.45], -0.3 * s, k * 0.9);
        const N = []; for (let j = 0; j <= 6; j++) N.push(R(j / 6)); N[0] = [P.x, P.y, P.z]; tub(N, 0.02, 0.4, 16);
        [0.42, 0.78].forEach((t, j) => { const a = R(t); leaf(LF, a, [s * 0.45, 0.85, 0.32], 0.25, k * (1 - 0.12 * j)); leaf(LF, a, [s * 0.75, -0.62, 0.42], -0.25, k * (1 - 0.12 * j)); });
        /* محلاق ملتف عند طرف الورقة */
        const E = R(1), TD = []; for (let j = 0; j <= 16; j++) { const t = j / 16, r = 0.1 * (1 - 0.62 * t) * k, a = t * 11; TD.push([E[0] + s * (0.05 + 0.2 * sin(min(1, t * 2) * PI / 2)) * k + s * r * sin(a) * sst(0.1, 0.4, t), E[1] + 0.14 * t + r * cos(a) * sst(0.1, 0.4, t) - 0.02, E[2] + 0.12 * t]); } tub([R(0.94), ...TD], 0.011, 0.55, 34);
      });
      LF.dispose(); SPL.dispose(); return U.merge(G);
    }), dbl(0x1c4a1c, { r: 0.48 }));
    /* الأزهار: راية وجناحان وزورق وكأس */
    const FL = [[0.36, 1], [0.5, -1], [0.79, 1]].map(q => { const p = VINE.getPointAt(q[0]); return { p: [p.x + q[1] * 0.3, p.y + 0.22, p.z + 0.32], a: [p.x, p.y, p.z], s: q[1] }; });
    const gf = sc.add(fw, PL), flo = defer(() => {
      const G = [], pet = (o, p, r, s) => G.push(U.moved(leafGeo(o), p, r, s)), PUP = [0xc455dc, 0x661690], DP = [0x8f22bc, 0x360a58];
      pet({ L: 0.42, w: t => 0.3 * pow(sin(PI * pow(min(1, t * 0.93 + 0.03), 0.8)), 0.6) + 0.004, c: PUP, v: 0xf3c6f8, bend: -0.35, fold: -0.12, notch: 0.07, wave: 1 }, [0, -0.12, 0], [-0.1, 0, 0]);
      [1, -1].forEach(s => pet({ L: 0.32, w: t => 0.12 * pow(sin(PI * pow(min(1, t * 0.93 + 0.03), 1.2)), 0.7) + 0.004, c: DP, v: 0xd98af0, bend: 0.3, fold: 0.2 }, [s * 0.03, -0.12, 0.05], [0.75, s * 0.85, s * -0.3]));
      G.push(tint(nouv(U.moved(new THREE.SphereGeometry(1, LOW ? 10 : 16, LOW ? 8 : 12), [0, -0.05, 0.13], [0.7, 0, 0], [0.045, 0.12, 0.075])), duo(0xf6e3fa, 0xa65fc0), () => 0.85));
      for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI + 0.3; G.push(U.moved(leafGeo({ L: 0.15, w: t => 0.045 * (1 - 0.8 * t), c: [0x74c455, 0x2a6a28], bend: 0.3 }), [0, -0.16, 0], new THREE.Quaternion().setFromUnitVectors(up, K.V3(cos(a) * 0.6, 0.6, sin(a) * 0.6).normalize()))); }
      return U.merge(G);
    }), iF = imesh(K, gf, flo, dbl(0x5a1a78, { r: 0.42 }), 3);
    const stalk = K.add(vStem, defer(() => U.merge([...FL.map(f => [f.a, [mix(f.a[0], f.p[0], 0.55), f.a[1] + 0.16, f.a[2] + 0.2], [f.p[0], f.p[1] - 0.17, f.p[2]]]), ...[[0.17, -1], [0.62, 1]].map(q => { const p = VINE.getPointAt(q[0]); return [[p.x, p.y, p.z], [p.x + q[1] * 0.12, p.y + 0.1, p.z + 0.22], [p.x + q[1] * 0.2, p.y - 0.02, p.z + 0.34]]; })].map(p => tint(nouv(U.tubeGeo(K, p, 0.018, null, 12, 6)), duo(0x7fc050, 0x2c6a22), () => 0.85)))), vcm(K, 0x24501a)); void stalk;
    const podS = defer(() => net((x, y, z) => { const t = cl(-y / 0.72, 0, 1), w = 0.115 * pow(max(0.02, sin(PI * pow(cl(0.06 + 0.9 * t, 0, 1), 0.9))), 0.55); return (hypot(x - 0.1 * t * t, z * 1.5) - w * (1 + 0.04 * sin(y * 46)) * 1) * 0.7 + max(0, abs(y + 0.36) - 0.36) * 0.7; }, [-0.2, -0.8, -0.14], [0.28, 0.06, 0.14], 0.026, duo(0x6db83a, 0x1a4f10), 0.05, 1.3)), iPd = imesh(K, sc.add(po, PL), podS, vcm(K, 0x24501a, { r: 0.4 }), 2);
    const plantPose = t => { FL.forEach((f, i) => U.setInst(iF, i, f.p, [0.05 * sin(t * 0.8 + i), f.s * 0.55 + 0.06 * sin(t * 0.6 + i * 2), -f.s * 0.18], 1.0)); [[0.17, -1], [0.62, 1]].forEach((q, i) => { const p = VINE.getPointAt(q[0]); U.setInst(iPd, i, [p.x + q[1] * 0.2, p.y - 0.02, p.z + 0.34], [0.04 * sin(t * 0.9 + i), 0, -q[1] * 0.16 + 0.05 * sin(t * 0.7 + i)], 0.95); }); };

    /* ---- التسميات ---- */
    let step = -1; const L = labels(K, B), IN = (...s) => () => s.indexOf(step) >= 0, now = s => sc.now === s;
    const hd = () => step < 0 && now('gen');
    const add = (p, tx, on, x, y, z) => L.add(p, tx, on).at(x, y, z);
    add(ye, 'بذرة صفراء هجينة Yy', () => hd() || step === 3, -0.95, -0.72, 0.4); add(dY, 'جين سائد Y', () => hd() || step === 3, -0.42, 0.28, 0.72); add(ry, 'جين متنح y', () => hd() || step === 3, 0.2, 0.28, 0.72); add(kr, 'زوج كروموسومات', () => hd() || step === 3, 0.24, -0.35, 0.7); add(cl0, 'خلية مكبرة', hd, 0.55, 0.62, 0.8);
    if (WIDE) {
      add(ye, 'بذور صفراء YY', IN(1), -1.75, -0.72, 0.45); add(gn, 'بذور خضراء yy', IN(1), 1.75, -0.72, 0.45);
      add(ga, 'أمشاج تحمل Y', IN(2), -0.75, 1.02, 0.25); add(ga, 'أمشاج تحمل y', IN(2), 0.75, 1.02, 0.25); add(ye, 'النبات YY', IN(2), -1.88, -0.34, 0.2); add(gn, 'النبات yy', IN(2), 1.88, -0.34, 0.2);
    } else {
      add(ye, 'بذور صفراء YY', IN(1), -0.62, 0.95 + 0.3, 0.35); add(gn, 'بذور خضراء yy', IN(1), 0.5, -1.25, 0.35); add(dY, 'الجين Y', IN(1), 0.2, 0.97, 0.5); add(ry, 'الجين y', IN(1), 0.2, -0.55, 0.5);
      add(ga, 'أمشاج تحمل Y', IN(2), 0.9, 0.65, 0.2); add(ga, 'أمشاج تحمل y', IN(2), 0.9, -0.65, 0.2); add(ye, 'النبات YY', IN(2), 0.2, 1.42, 0.2); add(gn, 'النبات yy', IN(2), 0.2, -1.42, 0.2);
    }
    add(ga, 'أمشاج ذكرية', IN(4, 5), COLX[1] + 0.2, HY + 0.2, 0.2); add(ga, 'أمشاج أنثوية', IN(4, 5), HX - 0.1, ROWY[1] - 0.14, 0.2); add(ye, 'Yy من الجيل الأول', IN(4), 0.95, -0.75, 0.4);
    add(ye, 'YY', IN(5), COLX[0] - 0.36, ROWY[0] + 0.3, 0.3); add(ye, 'Yy', IN(5), COLX[1] + 0.42, ROWY[0], 0.3); add(ye, 'Yy', IN(5), COLX[0] - 0.36, ROWY[1] + 0.2, 0.3); add(gn, 'yy', IN(5), COLX[1] + 0.42, ROWY[1], 0.3);
    const PS = seeds; add(ye, 'بذور صفراء', () => now('pod'), PS[4].p[0], PS[4].p[1], 0.22); add(gn, 'بذور خضراء', () => now('pod'), PS[6].p[0], PS[6].p[1], 0.22); { const p = tp(-0.9, PODY(-0.9) - 0.36, 0.05); add(po, 'القرن', () => now('pod'), p[0], p[1], p[2]); }
    add(ye, 'صفراء مستديرة 9', () => now('di'), -1.2, 1.2, 0.3); add(gn, 'خضراء مستديرة 3', () => now('di'), 1.3, 1.1, 0.3); add(wk, 'صفراء مجعدة 3', () => now('di'), -1.2, -1.24, 0.3); add(wk, 'خضراء مجعدة 1', () => now('di'), 1.3, -1.24, 0.3);
    add(fw, 'الزهرة', () => now('plant'), FL[2].p[0], FL[2].p[1] + 0.12, FL[2].p[2] + 0.05); { const p = VINE.getPointAt(0.62), s = VINE.getPointAt(0.05); add(po, 'القرن', () => now('plant'), p.x + 0.24, p.y - 0.4, p.z + 0.4); add(st, 'الساق', () => now('plant'), s.x, s.y, s.z + 0.04); } { const p = VINE.getPointAt(NODE[1]); add(pl, 'نبات البازلاء', () => now('plant'), p.x + 0.72, p.y + 0.5, 0.12); }

    /* ================= الحركة والخطوات ================= */
    B.root.rotation.set(0.04, 0.12, 0);
    const fr = framer(B), MAP = ['plant', 'gen', 'gen', 'gen', 'gen', 'gen', 'pod', 'di'], FROM = [0, 0, 0, 1, 3, 4], END = [0, 0, 1, 3, 4, 5], DUR = [1, 1, 2.6, 4.6, 2.6, 3], RAD = LOW ? { gen: 1.38, plant: 1.35, pod: 1.35, di: 1.4 } : { gen: 1.8, plant: 1.98, pod: 1.9, di: 1.8 }; let last = null, t0 = 0;
    const run = (t, e, still) => { const s = sc.now; if (s === 'gen') genPose(step < 0 ? 3 : still ? END[step] : mix(FROM[step], END[step], cl((e - 0.35) / DUR[step], 0, 1)), t); else if (s === 'pod') podPose(t, still ? 9 : e); else if (s === 'di') diPose(t, still ? 9 : e); else plantPose(t); L.tick(); };
    const go = (i, k) => { step = i; t0 = last === null ? 0 : last; sc.set(MAP[i] || (k && k !== 'all' && sc.of(k)) || 'gen'); const s = sc.now; fr.go([LOW && s === 'gen' && i >= 4 ? 0.05 : 0, 0, 0], s === 'gen' ? (WIDE ? { 1: 1.5, 2: 1.42, 3: 1.5, 4: 1.74, 5: 1.76 }[i] || 1.5 : { 1: 1.32, 2: 1.32, 3: 1.18, 4: 1.36, 5: 1.38 }[i] || 1.2) : RAD[s]); run(0, 9, !B.upd || last === null || true); };
    K.idle(B, t => { last = t; run(t, t - t0, false); fr.tick(t); XE.tight(WIDE ? 0.62 : 0.64); }); const XE = explodeSync(B, () => 0);
    B.root.userData.onActive8 = k => { if (step < 0) go(-1, k); };
    const GEN = ['yellow', 'green', 'domY', 'recy', 'chrom', 'cells', 'gamete', 'zygote'];
    K.views(B, {
      xray: ['yellow', 'green', 'cells', 'pod'],
      cutaway: { parts: ['cells'], normal: [0, 0, -1], point: [0, 0, 0.72] },
      steps: [
        { caption: 'اختار مندل نبات البازلاء لسهولة زراعته ونموه، وتمكن من تلقيحه خلطيا بنقل المشيج الذكري (حبة لقاح) من زهرة نبات إلى زهرة نبات آخر.', sourcePage: 208, parts: ['plant', 'flower', 'stem', 'pod'] },
        { caption: 'جيل الآباء P: نباتات نقية، صفراء البذور طرازها الجيني YY، وخضراء البذور طرازها الجيني yy.', sourcePage: 210, parts: GEN },
        { caption: 'قانون انعزال الصفات: ينفصل زوج الجينات المتقابلة في أثناء الانقسام المنصف، فيحوي كل مشيج جينا واحدا Y أو y.', sourcePage: 211, parts: GEN },
        { caption: 'يتحد المشيجان في أثناء الإخصاب فتتكون لاقحة Yy. وجميع أفراد الجيل الأول F1 هجينة وبذورها صفراء لأن اللون الأصفر سائد.', sourcePage: 211, parts: GEN },
        { caption: 'التلقيح الذاتي لأفراد الجيل الأول Yy: ينتج كل نبات أمشاجا ذكرية وأمشاجا أنثوية، ويحمل كل مشيج الجين Y أو y.', sourcePage: 212, parts: [...GEN, 'square'] },
        { caption: 'الجيل الثاني F2: تتحد الأمشاج عشوائيا فتنتج الطرز الجينية YY وYy وyy بنسبة 1:2:1.', sourcePage: 212, parts: [...GEN, 'square'] },
        { caption: 'جمع مندل بذور الجيل الثاني فوجد 6022 بذرة صفراء و2001 بذرة خضراء، وهي نسبة 3:1 تقريبا.', sourcePage: 209, parts: ['yellow', 'green', 'pod'] },
        { caption: 'التلقيح الثنائي YyRr: نسبة الطرز الشكلية 9:3:3:1، صفراء مستديرة ثم خضراء مستديرة ثم صفراء مجعدة ثم خضراء مجعدة.', sourcePage: 215, parts: ['yellow', 'green', 'wrinkled'] }
      ],
      onStep: i => go(i)
    });
    go(-1);
  });

  /* =================================================================
   * 8-3 ارتباط الجينات وتعدد المجموعات الكروموسومية (ص 216–221)
   * ================================================================= */
  /* فراولة: سطح دوراني بنقر حول الثمار الصغيرة */
  function berryGeo() {
    const n = LOW ? 34 : 64, m = LOW ? 44 : 84, S = [], cnt = LOW ? 80 : 120, P = [], C0 = [], I = [], a = lin(0xe8262c), b = lin(0x6d0610), c = lin(0xff8a5a), C = new THREE.Color();
    const R = v => 0.52 * pow(sin(PI * pow(v, 0.62)), 0.62) * (1 - 0.12 * v), Y0 = v => 0.42 - 1.12 * v, pt = (v, u) => { const r = R(v) * (1 + 0.025 * sin(u * 2 + 1) + 0.02 * sin(u * 3)); return [cos(u) * r, Y0(v) - 0.05 * sst(0.12, 0, v), sin(u) * r]; };
    for (let i = 0; i < cnt; i++) { const v = 0.1 + 0.82 * pow((i + 0.5) / cnt, 0.85); S.push([v, i * 2.39996]); } const SP = S.map(s => pt(s[0], s[1]));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const v = i / n, u = j / m * 2 * PI, p = pt(max(0.0001, min(0.9999, v)), u); let d = 9; SP.forEach(s => { const e = (s[0] - p[0]) * (s[0] - p[0]) + (s[1] - p[1]) * (s[1] - p[1]) + (s[2] - p[2]) * (s[2] - p[2]); if (e < d) d = e; }); const k = exp(-d / 0.0016), r = 1 - 0.075 * k; P.push(p[0] * r, p[1], p[2] * r); C.copy(a).lerp(b, 0.75 * k).lerp(c, 0.55 * sst(0.16, 0.02, v)); C0.push(C.r, C.g, C.b); }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const v = i * (m + 1) + j, w = v + m + 1; I.push(v, v + 1, w, w, v + 1, w + 1); }
    const g = geom(P, null, C0, I), nn = g.attributes.normal; for (let i = 0; i <= n; i++) { const p = i * (m + 1), q = p + m, x = nn.getX(p) + nn.getX(q), y = nn.getY(p) + nn.getY(q), z = nn.getZ(p) + nn.getZ(q), l = hypot(x, y, z) || 1; nn.setXYZ(p, x / l, y / l, z / l); nn.setXYZ(q, x / l, y / l, z / l); }
    return { g, seeds: SP.map((p, i) => { const e = 0.01, q = pt(S[i][0] + e, S[i][1]), t = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], o = new THREE.Vector3(cos(S[i][1]), 0, sin(S[i][1])), T = new THREE.Vector3(t[0], t[1], t[2]).normalize(), N = o.addScaledVector(T, -o.dot(T)).normalize(), X = new THREE.Vector3().crossVectors(T, N); return { p: [p[0] * 0.955 + 0.0, p[1], p[2] * 0.955], q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, T, N)) }; }) };
  }

  const EX3 = { order: [], axis: [0, 1, 0], gap: 0.03, fixed: ['cross', 'gam', 'mapc', 'loci', 'unit', 'fly', 'sets', 'cell', 'coffee', 'wheat', 'berry', 'genes'], out: { homA: [-1, 0, 0], homB: [1, 0, 0] } };
  D('b22_8_3', {
    name: 'ارتباط الجينات وتعدد المجموعات الكروموسومية', chapter: 8, lesson: '8-3', sourcePage: 217, explode: EX3,
    alt: 'زوج من الكروموسومات المتماثلة المتضاعفة، يحمل أحدهما الجينين المرتبطين A وB متقاربين ويحمل الآخر a وb، ثم خطوات انتقالهما معا إلى الأمشاج وانفصالهما بالعبور، ومقارنة العبور بين جينات متقاربة ومتباعدة، وخريطة الكروموسوم X في ذبابة الفاكهة، ثم خلايا متعددة المجموعة الكروموسومية: 3n والقهوة 4n والقمح 6n والفراولة 8n.'
  }, (K, B) => {
    const sc = scenes(B), LK = ['link'], FQ = ['freq'], MP = ['map'], PY = ['poly'], up = K.V3(0, 1, 0);
    const hA = K.part(B, 'homA', 'كروموسوم يحمل الجينين A وB', 216, 'يقع أحد الجينين قرب الآخر على الكروموسوم نفسه، فينتقلان معا في أثناء الانقسام المنصف.', [-1, 0, 0], 0.4), hB = K.part(B, 'homB', 'الكروموسوم المماثل يحمل a وb', 217, 'كروموسومات متماثلة تضاعفت ثم تنفصل في المرحلة الأولى، وينفصل السنترومير في المرحلة الثانية.', [1, 0, 0], 0.4);
    const ge = K.part(B, 'genes', 'الجينات المرتبطة', 216, 'جينات يقع بعضها قرب بعض على الكروموسوم نفسه، وعادة ما تنتقل معا كقطعة واحدة في أثناء تكوين الأمشاج.', [0, 0, 1], 0.4), cr = K.part(B, 'cross', 'العبور الجيني', 217, 'يمكن أن تنفصل الجينات المرتبطة في أثنائه، ويحدث في الجينات البعيد بعضها عن بعض أكثر من القريبة.', [0, 0, 1], 0.4), ga = K.part(B, 'gam', 'الأمشاج', 217, 'تنتقل إليها الجينات المرتبطة على الكروموسوم نفسه بعضها مع بعض.', [0, 0, 1], 0.4);
    const mc = K.part(B, 'mapc', 'الكروموسوم X في ذبابة الفاكهة', 217, 'أول خريطة كروموسومية، نشرت عام 1913 باستخدام بيانات من آلاف عمليات التلقيح.', [0, 0, -1], 0.4), lo = K.part(B, 'loci', 'مواقع الجينات y وw وv', 217, 'تبين خريطة الكروموسومات ترتيب الجينات ومواقعها النسبية، لا المسافات الحقيقية.', [0, 0, 1], 0.4), un = K.part(B, 'unit', 'وحدة الخريطة', 218, 'وحدة تقدير المسافة بين جينين على الكروموسوم الواحد، وتقابل نسبة عبور مقدارها 1%.', [0, 0, -1], 0.4), fl = K.part(B, 'fly', 'ذبابة الفاكهة', 217, 'درس ارتباط الجينات أول مرة باستخدامها، ويظهر هنا النوع البري.', [0, 0, 1], 0.4);
    const se = K.part(B, 'sets', 'المجموعات الكروموسومية', 219, 'كل لون مجموعة كاملة من الكروموسومات. وعدد الكروموسومات في المجموعة هنا للتوضيح فقط.', [0, 0, 1], 0.4), ce = K.part(B, 'cell', 'خلية متعددة المجموعة الكروموسومية', 219, 'فيها مجموعة إضافية أو أكثر من الكروموسومات.', [0, 0, -1], 0.4), co = K.part(B, 'coffee', 'القهوة (4n)', 219, 'من النباتات المتعددة المجموعة الكروموسومية.', [0, -1, 0], 0.4), wh = K.part(B, 'wheat', 'القمح (6n)', 219, 'القمح والشوفان من النباتات السداسية المجموعة الكروموسومية.', [0, -1, 0], 0.4), be = K.part(B, 'berry', 'الفراولة (8n)', 219, 'الفراولة وقصب السكر ثمانيا المجموعة الكروموسومية، وتمتاز هذه النباتات غالبا بالصلابة والحيوية والحجم الكبير.', [0, -1, 0], 0.4);

    /* ---- الزوج المتماثل والجينات المرتبطة ---- */
    const RC = 0.138, AL = 0.55, BL = 0.95, XA = 0.74, XB = 0.32, UX = 0.53, cA = [0xffc21f, 0x8a5200], ca = [0xfff0c4, 0xa88a50], cB = [0x22c3f0, 0x08506e], cb = [0xd2f3ff, 0x5a90a8];
    const bd = (a, b) => [{ at: XA, w: 0.062, c: a }, { at: XB, w: 0.062, c: b }], CH = []; [0, 1].forEach(h => [0, 1].forEach(s => { const x = h ? s === 0 : s === 1; CH.push({ h, s, x, a: AL, b: BL, r: RC, c: [h ? PUR : GRN, h ? GRN : PUR], ux: x ? UX : undefined, up: true, pitch: 0.8, bands: h ? bd(ca, cb) : bd(cA, cB), bandsX: h ? bd(x ? cA : ca, cb) : bd(x ? ca : cA, cB), seed: 1.3 + h * 2.1 + s * 3.7 }); }));
    const SA = strands(CH.slice(0, 2), { box: [0.6, 1.0, 0.2], n: LOW ? 76 : 170, m: LOW ? 11 : 20 }), SB = strands(CH.slice(2), { box: [0.6, 1.0, 0.2], n: LOW ? 76 : 170, m: LOW ? 11 : 20 }), gl = sc.add(ge, LK);
    const gA = sc.add(hA, LK), gB = sc.add(hB, LK); K.add(gA, SA.geo, vcm(K, 0x1c6a44, { r: 0.36 })).frustumCulled = false; K.add(gB, SB.geo, vcm(K, 0x4c2a8c, { r: 0.36 })).frustumCulled = false;
    const GL = [['A', cA], ['B', cB], ['a', ca], ['b', cb]].map(q => imesh(K, gl, coin(K, q[0], 0.165, q[1]), vcm(K, 0x3a3428, { r: 0.35 }), 2));
    const beads = imesh(K, gl, tint(nouv(new THREE.SphereGeometry(1, LOW ? 9 : 16, LOW ? 7 : 12)), (C, ao, x, y) => C.setScalar(0.75 + 0.25 * y)), vcm(K, 0x3a3428, { r: 0.35 }), 8); { const a = new Float32Array(24); beads.instanceColor = new THREE.InstancedBufferAttribute(a, 3); }
    const halo = () => tint(nouv(new THREE.TorusGeometry(0.27, 0.014, LOW ? 6 : 8, LOW ? 28 : 48)), C => C.copy(lin(GOLD))), iX = imesh(K, sc.add(cr, LK), halo(), vcm(K, 0xffb52e, { r: 0.4 }), 1); iX.userData.noOcclude = true;
    const nG = cellPair(K, sc.add(ga, LK), 4); let TX = 0, TU = 0, TS = 0; const KX = 0.3;
    /* x: تقدم العبور، u: انفصال المتماثلين، v: انفصال الشقيقين إلى أربعة أمشاج */
    const linkPose = (x, u, v, t) => {
      TX = x; TU = v; TS = u; const pin = sst(0.25, 0.45, x) * sst(0.8, 0.55, x), swap = x > 0.5, sw = 0.012 * sin(t * 0.8), n = [0, 0, 0, 0];
      const base = q => { const sg = q.h ? 1 : -1, ss = q.s ? 1 : -1, P0 = [sg * 0.335 + ss * 0.142, -0.18, 0], P1 = [sg * 0.74 + ss * 0.142 * 0.82, -0.14, 0], P2 = [sg * 0.76 - 0.12, (q.s === (q.h ? 1 : 0) ? 0.78 : -0.78) - 0.1, 0.05]; return [0, 1, 2].map(i => mix(mix(P0[i], P1[i], u), P2[i], v)); }, s = mix(mix(1, 0.86, u), 0.5, v);
      CH.forEach((q, k) => {
        const p0 = base(q), ss = q.s ? 1 : -1; let off = null, z0 = q.h ? 1 : -1; if (q.x && swap && u < 0.999) { const p1 = base(CH[q.h ? 1 : 2]); off = [p1[0] - p0[0], p1[1] - p0[1]]; } const kx = 1 - sst(0, 1, u);
        const ax = (y, p) => { const a = abs(y); p[0] = p0[0] + ss * 0.07 * pow(a / 0.9, 1.5) * s * (1 - v) * (q.x && x > 0 ? 1 - 0.6 * sst(0, 0.3, x) : 1) * (u > 0 ? 1 : 0.6) + 0.02 * s * sin(y * 6 + q.seed); p[1] = p0[1] + y * s; p[2] = p0[2] + sw * (q.h ? 1 : -1) + 0.02 * s * sin(y * 5 + q.seed * 2); if (off) { const w = sst(-0.15, 0.15, y - UX) * kx, m = 4 * w * (1 - w); p[0] += off[0] * w; p[1] += off[1] * w; p[2] += z0 * m * RC * 1.05; } };
        (k < 2 ? SA : SB).set(k % 2, ax, y => s * (q.x ? 1 - 0.97 * pin * exp(-pow((y - UX) / 0.06, 2)) : 1), q.x && swap ? 1 : 0);
        /* الحروف: خارج الزوج في البداية، وعلى يمين كل كروماتيد في الأمشاج */
        const inner = q.x, sh = inner ? sst(0.5, 1, v) : 1, big = mix(mix(1, 0.92, u), 0.64, v), tA = q.x && swap ? 1 - q.h : q.h, P = [0, 0, 0]; [[XA, tA ? 2 : 0], [XB, q.h ? 3 : 1]].forEach(g => { ax(g[0], P); const sd = q.h ? 1 : -1, ox = mix(sd * 0.285 * mix(1, 0.92, u), 0.165, sst(0, 1, v)), X = hB.position.x * (q.h ? KX : -KX); P[0] += X; U.setInst(beads, k * 2 + (g[0] === XB ? 1 : 0), P, null, [RC * 0.62 * s, 0.062 * s, RC * 0.62 * s]); lin([cA, cB, ca, cb][g[1]][0]).toArray(beads.instanceColor.array, (k * 2 + (g[0] === XB ? 1 : 0)) * 3); U.setInst(GL[g[1]], n[g[1]]++, [P[0] + ox, P[1], P[2] + 0.02], null, max(1e-4, big * sh)); });
        nG.set(k, [p0[0] + 0.12 * v, p0[1] + 0.1 * v, 0], max(1e-4, 0.7 * sst(0.25, 1, v)));
      }); gA.position.x = hA.position.x * (KX - 1); gB.position.x = hB.position.x * (KX - 1); SA.done(); SB.done(); beads.instanceColor.needsUpdate = true; nG.trim(); GL.forEach(trim);
      U.setInst(iX, 0, [0, -0.18 + UX, 0.2], null, max(1e-4, sst(0.12, 0.3, x) * (1 - sst(0, 0.2, u)) * (1 + 0.05 * sin(t * 2.4)))); trim(iX);
    };

    /* ---- الجينات القريبة والبعيدة: كروموسومان متماثلان عليهما y وw وv ---- */
    const LY = 1.2, LW = 0.92, LV = -0.42, XR = 0.155, XC = -0.95, body = (c, sd) => chromo({ one: true, a: 0.42, b: 2.28, r: XR, c, seed: sd, pitch: 0.8, n: LOW ? 110 : 230, m: LOW ? 11 : 20 }), axX = (y, sd) => { const x = y - XC, w = x / (x < 0 ? 0.42 : 2.28); return 0.05 * sin(x * 5 + sd) * abs(w); };
    const LOC = [['y', LY, [0xffd21f, 0x8a5a00], 0xffe05a], ['w', LW, [0xf6f8ff, 0x7886a8], 0xffffff], ['v', LV, [0xff5a3c, 0x7a1206], 0xff9478]];
    const lociGeo = (sd, x0) => defer(() => U.merge(LOC.map(q => U.moved(band(K, XR, 0.075, q[2]), [x0 + axX(q[1], sd), q[1], 0])))), glyGeo = x => defer(() => U.merge(LOC.map(q => U.moved(coin(K, q[0], 0.138, q[2]), [x, q[1], 0.03])))), mL = () => vcm(K, 0x6a5a30, { r: 0.3 });
    const gfA = sc.add(hA, FQ), gfB = sc.add(hB, FQ), gfl = sc.add(lo, FQ), gfx = sc.add(cr, FQ), X1 = -0.62, X2 = -0.16;
    K.add(gfA, defer(() => U.moved(body(GRN, 1.4), [X1, XC, 0])), vcm(K, 0x1c6a44, { r: 0.36 })); K.add(gfB, defer(() => U.moved(body(PUR, 3.1), [X2, XC, 0])), vcm(K, 0x4c2a8c, { r: 0.36 }));
    K.add(gfl, lociGeo(1.4, X1), mL()); K.add(gfl, lociGeo(3.1, X2), mL()); K.add(gfl, glyGeo(X1 - 0.285), mL());
    /* قوسا المسافتين، وخرزة لكل عبور تتجمع بجانب مسافتها */
    const YN = (LY + LW) / 2, YF = (LW + LV) / 2, brk = (y0, y1) => tint(nouv(U.tubeGeo(K, [[0.12, y1, 0], [0.2, y1 - 0.02, 0], [0.22, (y0 + y1) / 2, 0], [0.2, y0 + 0.02, 0], [0.12, y0, 0]], 0.014, null, 24, 6)), C => C.copy(lin(0xffe28a)));
    K.add(gfx, defer(() => U.merge([brk(LW + 0.02, LY - 0.02), brk(LV + 0.02, LW - 0.06)])), vcm(K, 0x8a7030)); const bead = defer(() => tint(net((x, y, z) => min(hypot(hypot(x, y) - 0.6, z) - 0.24, 9), [-1, -1, -0.4], [1, 1, 0.4], 0.16, duo(0xffb52e, 0x8a4a00), 0.3, 1.3), duo(0xffc040, 0x8a4a00), (x, y, z) => 0.55 + 0.45 * sst(-0.2, 0.2, z)));
    const EV = [0.31, 0.72, 0.12, -1, 0.55, 0.9, 0.42, 0.2, 0.65, 0.82, 0.36, 0.5, 0.25], nE = EV.length, iB = imesh(K, gfx, bead, vcm(K, 0x8a5a10, { r: 0.3 }), nE), iH = imesh(K, gfx, halo(), vcm(K, 0xffb52e, { r: 0.4 }), 1); iH.userData.noOcclude = true;
    const freqPose = (t, e) => { let f = 0, m = 0; const GAP = 0.62; EV.forEach((q, i) => { const near = q < 0, y = near ? YN : mix(LV + 0.12, LW - 0.12, q), k = cl((e - 0.6 - i * GAP) / 0.75, 0, 1), j = near ? m++ : f++, to = near ? [0.48, YN, 0] : [0.5 + (j % 3) * 0.25, YF + (1.5 - floor(j / 3)) * 0.25, 0], u = seg(k, 0.35, 1), s = sst(0, 0.2, k); U.setInst(iB, i, [mix((X1 + X2) / 2, to[0], u), mix(y, to[1], u), 0.24 * (1 - u) + 0.25 * sin(u * PI)], [0.15 * sin(t + i), 0.2 * sin(t * 0.8 + i), 0], max(1e-4, 0.115 * s)); });
      const c = floor((e - 0.6) / GAP), i = cl(c, 0, nE - 1), w = (e - 0.6) / GAP - c, over = c >= nE, q = over ? 0.5 + 0.42 * sin(floor(e / 2.2) * 2.4) : EV[i], y = q < 0 ? YN : mix(LV + 0.12, LW - 0.12, q); U.setInst(iH, 0, [(X1 + X2) / 2, y, 0.2], null, e < 0.6 ? 1e-4 : max(1e-4, over ? sin(PI * ((e / 2.2) % 1)) : sin(PI * cl(w, 0, 1)))); };

    /* ---- خريطة الكروموسوم X وذبابة الفاكهة ---- */
    const X3 = -0.72, SLA = [0x4f86d8, 0x10254f]; K.add(sc.add(mc, MP), defer(() => U.moved(body(SLA, 2.2), [X3, XC, 0])), vcm(K, 0x24427c, { r: 0.36 }));
    const gml = sc.add(lo, MP); K.add(gml, lociGeo(2.2, X3), mL()); K.add(gml, glyGeo(X3 - 0.285), mL());
    K.add(sc.add(un, MP), defer(() => { const G = [], x = X3 + 0.34, bar = (p, q, r) => G.push(nouv(U.tubeGeo(K, [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0], q], r, null, 6, 6))); bar([x, LV - 0.1, 0], [x, LY + 0.1, 0], 0.013); const N = 32, h = (LY - LV) / N; for (let i = 0; i <= N; i++) bar([x, LY - i * h, 0], [x + (i % 5 ? 0.07 : 0.14), LY - i * h, 0], i % 5 ? 0.008 : 0.012); return tint(U.merge(G), C => C.copy(lin(0xf0e2b4))); }), vcm(K, 0x8a7c50));
    const gfly = sc.add(fl, MP), flyR = new THREE.Group(); gfly.add(flyR); flyR.position.set(0.8, 0.28, 0.1); flyR.scale.setScalar(1.08);
    K.add(flyR, defer(() => {
      const bodyF = uni(0.05, ell(0, 0.47, 0.0, 0.15, 0.11, 0.12), ell(0, 0.2, 0.03, 0.18, 0.21, 0.18), ell(0, -0.2, 0.0, 0.17, 0.3, 0.16), rc([0, 0.56, 0.02], [0, 0.62, 0.06], 0.03, 0.02)), eyes = U.both(net((x, y, z) => ell(0.125, 0.49, 0.03, 0.065, 0.09, 0.085)(x, y, z) + 0.002 * sin(x * 150) * sin(y * 150) * sin(z * 150), [0.03, 0.37, -0.09], [0.22, 0.61, 0.14], 0.024, duo(0xe02a1c, 0x5c0606), 0.05, 1.3));
      const tan = lin(0xb9772c), dk = lin(0x3e1d08), bk = lin(0x180a03), G = [net(bodyF, [-0.25, -0.55, -0.22], [0.25, 0.66, 0.26], 0.036, (C, ao, x, y, z) => { C.copy(dk).lerp(tan, cl(0.1 + ao, 0, 1)); if (y < 0.0) { const s = pow(0.5 + 0.5 * sin((y + 0.02) * 62), 3); C.lerp(bk, 0.85 * max(s * sst(-0.02, -0.06, y), sst(-0.36, -0.42, y))); } else if (y < 0.36 && z > 0.1) C.lerp(dk, 0.4 * pow(0.5 + 0.5 * cos(x * 70), 2)); }, 0.08, 1.35), eyes];
      const leg = p => { const c = nouv(U.tubeGeo(K, p, 0.02, t => 1 - 0.65 * t, 18, 6)); tint(c, C => C.copy(lin(0xa8702e))); G.push(c, U.mirror(c)); }; leg([[0.1, 0.3, -0.03], [0.26, 0.42, 0.0], [0.34, 0.58, -0.05], [0.42, 0.7, -0.12]]); leg([[0.13, 0.2, -0.05], [0.34, 0.24, 0.02], [0.48, 0.16, -0.06], [0.6, 0.12, -0.14]]); leg([[0.12, 0.1, -0.05], [0.34, 0.02, 0.0], [0.46, -0.18, -0.06], [0.56, -0.34, -0.14]]);
      const an = nouv(U.tubeGeo(K, [[0.03, 0.58, 0.05], [0.06, 0.65, 0.09], [0.1, 0.7, 0.1]], 0.012, t => 1 - 0.5 * t, 8, 5)); tint(an, C => C.copy(dk)); G.push(an, U.mirror(an)); return U.merge(G);
    }), vcm(K, 0x5a3410, { r: 0.4 }));
    const wm = vcm(K, 0x5a6a78, { r: 0.22, op: 0.55 }); wm.side = THREE.DoubleSide; wm.depthWrite = false; const wings = [1, -1].map(s => { const w = K.add(flyR, defer(() => leafGeo({ L: 0.82, w: t => 0.165 * pow(sin(PI * pow(min(1, t * 0.95 + 0.02), 1.25)), 0.6) * (0.35 + 0.65 * sst(0, 0.35, t)) + 0.004, c: [0xd8ecf6, 0x9ab8c8], v: 0x6a5a48, bend: 0.03, wave: 0.3 })), wm); w.position.set(s * 0.1, 0.26, 0.19); w.rotation.set(0.05, s * 0.12, PI - s * -0.42); w.userData.s = s; w.renderOrder = 3; return w; });

    /* ---- تعدد المجموعة الكروموسومية ---- */
    const HUE = [[0x2fbf6b, 0x083c22], [0x9a4cf0, 0x2a0c60], [0xff9a1f, 0x7a3600], [0x22aee8, 0x06405e], [0xf0508a, 0x5e0c30], [0xffd23a, 0x7a5400], [0x4f6cf0, 0x101f70], [0x20c9b4, 0x06483f]], TY = [[0.34, 0.5, 1], [0.27, 0.32, 5], [0.16, 0.26, 8]];
    const gs = sc.add(se, PY), white = [[0xffffff, 0x484848]][0], iS = TY.map(q => { const m = vcm(K, 0x4a4450, { r: 0.36 }), im = imesh(K, gs, defer(() => chromo({ one: true, a: q[0], b: q[1], r: 0.1, c: white, seed: q[2], pitch: 1.0, n: LOW ? 34 : 64, m: LOW ? 9 : 14 })), m, 8), a = new Float32Array(24); HUE.forEach((h, i) => lin(h[0]).toArray(a, i * 3)); im.instanceColor = new THREE.InstancedBufferAttribute(a, 3); return im; });
    const nP = cellPair(K, sc.add(ce, PY), 1);
    /* n: عدد المجموعات الظاهرة (كسري أثناء الإضافة)، fr: 0 خلية كبيرة وحدها، 1 خلية في الأعلى والثمرة تحتها */
    const polyPose = (n, f, t) => {
      const R = mix(1.32, 0.95, f), c = [0, mix(0, 0.68, f), 0]; nP.set(0, c, R); const N = Math.ceil(n - 1e-6), s0 = R * [0.78, 0.78, 0.78, 0.78, 0.78, 0.74, 0.72, 0.66, 0.62][N], gapX = R * min(0.42, 1.45 / N);
      iS.forEach((im, k) => { const y = [0.44, -0.2, -0.68][k] * R; for (let i = 0; i < 8; i++) { const g = seg(n - i, 0, 1); U.setInst(im, i, [c[0] + (i - (min(n, N) - 1) / 2) * gapX * [1, 1.0, 0.86][k], c[1] + y + 0.035 * R * sin(i * 2.7 + k * 1.9) + 0.008 * sin(t * 0.9 + i + k), 0.1 + 0.05 * sin(i * 1.9 + k)], [0, 0.1 * sin(t * 0.5 + i), 0.16 * sin(i * 3.3 + k * 2.1)], max(1e-4, s0 * g * (0.7 + 0.3 * g))); } trim(im); });
    };
    /* القهوة: عنقود ثمار وأوراق */
    const plantMat = g => { const m = vcm(K, g, { r: 0.34 }); m.side = THREE.DoubleSide; return m; }, CF = new THREE.Group(), WT = new THREE.Group(), BR = new THREE.Group(); sc.add(co, PY).add(CF); sc.add(wh, PY).add(WT); sc.add(be, PY).add(BR);
    K.add(CF, defer(() => {
      const G = [], lf = leafGeo({ L: 1.15, w: t => 0.27 * pow(sin(PI * pow(min(1, t * 0.97 + 0.01), 0.85)), 0.85) + 0.004, c: [0x2f8a3a, 0x0a3516], v: 0x8fc866, fold: 0.22, bend: -0.16, wave: 2.2 }), L1 = (p, d, r) => G.push(U.moved(lf.clone(), p, new THREE.Quaternion().setFromUnitVectors(up, K.V3(d[0], d[1], d[2]).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(up, r))));
      L1([0.05, 0.22, -0.12], [1, 0.16, 0.05], 0.5); L1([-0.05, 0.22, -0.12], [-1, 0.2, 0.05], -0.5); L1([0.05, 0.18, -0.16], [0.75, -0.62, 0.05], 0.3); L1([-0.05, 0.18, -0.16], [-0.72, -0.66, 0.05], -0.3); lf.dispose();
      G.push(tint(nouv(U.tubeGeo(K, [[-0.02, 0.62, -0.14], [0.02, 0.3, -0.1], [0, 0.05, -0.08], [0.04, -0.4, -0.08]], 0.05, t => 1 - 0.3 * t, 14, 8)), duo(0x8a6a3a, 0x3a2410), () => 0.8));
      const ch = net((x, y, z) => { const d = ell(0, 0, 0, 0.19, 0.215, 0.19)(x, y, z); return d > 0.1 ? d : smax(d, -(hypot(x, y + 0.235, z) - 0.055), 0.03); }, [-0.24, -0.26, -0.24], [0.24, 0.26, 0.24], 0.042, (C, ao, x, y, z) => C.copy(lin(0x5a0610)).lerp(lin(0xd81e28), cl(0.15 + 0.9 * ao, 0, 1)).lerp(lin(0x2a1408), sst(0.09, 0.05, hypot(x, y + 0.2, z))), 0.1, 1.3), hu = ch.clone(); { const c = hu.attributes.color.array, a = lin(0xffa51f), b = lin(0xd81e28); for (let i = 0; i < c.length; i += 3) { c[i] *= a.r / b.r * 0.9; c[i + 1] *= a.g / b.g * 0.6; c[i + 2] *= 0.6; } }
      [[0.0, 0.0, 0.18, 0], [-0.3, 0.06, 0.08, 0], [0.31, 0.04, 0.06, 1], [-0.17, -0.3, 0.12, 0], [0.18, -0.31, 0.1, 0], [-0.13, 0.33, 0.06, 1], [0.2, 0.33, 0.04, 0], [0.01, -0.56, 0.02, 0]].forEach((p, i) => G.push(U.moved((p[3] ? hu : ch).clone(), [p[0], p[1], p[2]], [0.5 - 0.35 * i % 0.6, 0, -p[0] * 1.4], 0.92 + 0.1 * sin(i * 2)))); ch.dispose(); hu.dispose(); return U.merge(G);
    }), plantMat(0x4a1c14));
    /* القمح: سنبلة سنيبلاتها متبادلة ولها سفا */
    K.add(WT, defer(() => {
      const G = [], P = []; for (let i = 0; i <= 12; i++) { const t = i / 12; P.push(new THREE.Vector2(0.075 * pow(sin(PI * pow(min(0.999, max(0.001, t)), 0.8)), 0.75) + 0.001, 0.3 * t)); } const gr = tint(nouv(new THREE.LatheGeometry(P, LOW ? 8 : 13)), (C, ao, x, y, z) => C.copy(lin(0x7a4a10)).lerp(lin(0xf0c050), cl(0.35 + 0.55 * y / 0.3 + 0.25 * sin(Math.atan2(z, x) * 5), 0, 1)));
      for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, y = -0.62 + i * 0.125, k = 1 - 0.035 * abs(i - 4); [[0.62, 0.0], [0.34, 0.75], [0.3, -0.7]].forEach(q => { const d = K.V3(s * q[0], 1, q[1] * 0.5).normalize(), p = [s * 0.05, y, q[1] * 0.07], e = [p[0] + d.x * 0.28 * k, p[1] + d.y * 0.28 * k, p[2] + d.z * 0.28 * k]; G.push(U.moved(gr.clone(), p, new THREE.Quaternion().setFromUnitVectors(up, d), k)); if (q[1] === 0 || i > 5) G.push(tint(nouv(U.tubeGeo(K, [e, [e[0] + s * 0.1, e[1] + 0.25, e[2] + d.z * 0.1], [e[0] + s * (0.14 + 0.02 * i % 0.05), e[1] + 0.55, e[2] + d.z * 0.2]], 0.0085, t => 1 - 0.75 * t, 6, 4)), C => C.copy(lin(0xe0b860)))); }); }
      gr.dispose(); G.push(tint(nouv(U.tubeGeo(K, [[0.05, -1.05, 0], [0.0, -0.75, 0], [0, 0.0, 0], [0, 0.5, 0]], 0.026, t => 1 - 0.4 * t, 14, 7)), duo(0xc9a040, 0x5a3c10), () => 0.8)); const lf = leafGeo({ L: 0.95, w: t => 0.05 * pow(1 - t, 0.6) * sst(0, 0.1, t + 0.05) + 0.002, c: [0xb8b040, 0x5a5a18], v: 0xe0d890, bend: -0.45, fold: 0.4 }); G.push(U.moved(lf, [0.03, -0.98, 0], [0.1, 0.4, -0.95])); return U.merge(G);
    }), plantMat(0x5a3c10));
    /* الفراولة */
    { let bg = null; const get = () => bg || (bg = berryGeo()); K.add(BR, defer(() => get().g), vcm(K, 0x5a0c10, { r: 0.26 }));
      const sd = tint(nouv(new THREE.SphereGeometry(1, 7, 5)), duo(0xffdf6a, 0x9a6410), (x, y, z) => 0.5 + 0.5 * z); K.add(BR, defer(() => U.merge(get().seeds.map(s => U.moved(sd.clone(), s.p, s.q, [0.016, 0.027, 0.014])))), vcm(K, 0x6a5010));
      K.add(BR, defer(() => { const G = [], lf = leafGeo({ L: 0.42, w: t => 0.1 * pow(sin(PI * pow(min(1, t * 0.94 + 0.05), 0.7)), 0.8) + 0.003, c: [0x5cb53c, 0x1c5a18], v: 0xb4e08a, fold: 0.3, bend: 0.3 }); for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI + 0.2 * sin(i * 3), q = new THREE.Quaternion().setFromAxisAngle(up, -a + PI / 2), e = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.5 + 0.16 * sin(i * 2.3), 0, 0)); G.push(U.moved(lf.clone(), [0, 0.42, 0], q.multiply(e), 1 + 0.12 * sin(i * 4))); } lf.dispose(); G.push(tint(nouv(U.tubeGeo(K, [[0, 0.38, 0], [0.02, 0.6, 0], [0.12, 0.82, -0.05]], 0.032, t => 1 + 0.5 * (1 - t) * (1 - t), 14, 8)), duo(0x74c04a, 0x1c5a18), () => 0.8)); return U.merge(G); }), plantMat(0x1c4a18)); }
    const FRU = { 6: CF, 7: WT, 8: BR };

    /* ---- التسميات ---- */
    let step = -1; const L = labels(K, B), at = (p, tx, on, x, y, z) => L.add(p, tx, on).at(x, y, z), IN = (...s) => () => s.indexOf(step) >= 0, sn = s => sc.now === s, h0 = () => sn('link') && step <= 0;
    const LX = [[hA, 'كروموسوم', -0.48, -0.55, 0.14], [hB, 'المماثل له', 0.48, -0.55, 0.14], [ge, 'جينان مرتبطان A وB', -0.8, 0.55, 0.0], [ge, 'الجينان a وb', 0.8, 0.55, 0.0]].map(q => [at(q[0], q[1], h0, q[2], q[3], q[4]), q]), shiftLab = () => LX.forEach(l => { const q = l[1], X = hB.position.x, s = q[2] < 0 ? -1 : 1; l[0].at(q[2] + s * X * (q[0] === ge ? KX : KX - 1), q[3], q[4]); });
    at(ga, 'مشيج أبوي AB', () => step === 1 && TU > 0.9, -1.35, 0.85, 0.1); at(ga, 'مشيج أبوي ab', () => step === 1 && TU > 0.9, 1.35, -0.85, 0.1);
    at(cr, 'العبور', () => step === 2 && TX > 0.15 && TS < 0.12, 0.0, 0.62, 0.2); at(ga, 'تركيب جيني جديد aB', () => step === 2 && TU > 0.9, -1.35, -0.85, 0.1); at(ga, 'تركيب جيني جديد Ab', () => step === 2 && TU > 0.9, 1.35, -0.85, 0.1); at(ga, 'مشيج أبوي', () => step === 2 && TU > 0.9, -1.35, 0.85, 0.1);
    at(cr, 'عبور نادر بين المتقاربة', () => sn('freq'), 0.48, YN + 0.08, 0.05); at(cr, 'عبور أكثر بين المتباعدة', () => sn('freq'), 1.05, YF, 0.05); at(lo, 'y وw متقاربان', () => sn('freq'), X1 - 0.36, LW, 0.08); at(lo, 'v بعيد عنهما', () => sn('freq'), X1 - 0.36, LV, 0.08);
    at(lo, 'لون الجسم الأصفر y', () => sn('map'), X3 - 0.12, LY, 0.17); at(lo, 'لون العين الأبيض w', () => sn('map'), X3 - 0.12, LW, 0.17); at(lo, 'لون العين القرمزي v', () => sn('map'), X3 - 0.12, LV, 0.17); at(mc, 'الكروموسوم X', () => sn('map'), X3, -0.8, 0.14); at(un, 'وحدة الخريطة: عبور 1%', () => sn('map'), X3 + 0.42, 0.05, 0.02); at(fl, 'ذبابة الفاكهة (النوع البري)', () => sn('map'), 0.75, 0.0, 0.3);
    let N5 = 2; at(se, 'مجموعتان (2n)', () => sn('poly') && N5 <= 2.05, -0.5, 0.75, 0.15); at(se, 'ثلاث مجموعات كاملة (3n)', () => step === 5 && N5 > 2.6, 0.55, 0.75, 0.15); at(ce, 'خلية', () => step === 5, 0.95, -0.9, 0.2);
    at(se, 'أربع مجموعات (4n)', IN(6), 0.5, 1.2, 0.15); at(se, 'ست مجموعات (6n)', IN(7), 0.5, 1.2, 0.15); at(se, 'ثماني مجموعات (8n)', IN(8), 0.5, 1.2, 0.15); at(co, 'القهوة', IN(6), 0.05, -1.05, 0.35); at(wh, 'القمح', IN(7), 0.1, -1.0, 0.12); at(be, 'الفراولة', IN(8), 0.3, -1.1, 0.4);

    /* ================= الحركة والخطوات ================= */
    B.root.rotation.set(0.04, 0.12, 0);
    const fr = framer(B), MAP = ['link', 'link', 'link', 'freq', 'map', 'poly', 'poly', 'poly', 'poly'], NN = { 5: 3, 6: 4, 7: 6, 8: 8 }, RAD = LOW ? { link: 1.32, freq: 1.25, map: 1.28, poly: 1.4 } : { link: 1.72, freq: 1.6, map: 1.62, poly: 2.0 }; let last = null, t0 = 0;
    const run = (t, e) => {
      const s = sc.now;
      if (s === 'link') { shiftLab(); if (step === 1) linkPose(0, seg(e, 0.5, 2.2), seg(e, 2.3, 4.2), t); else if (step === 2) linkPose(cl((e - 0.4) / 2.4, 0, 1), seg(e, 4.0, 5.6), seg(e, 5.7, 7.5), t); else linkPose(0, 0, 0, t); }
      else if (s === 'freq') freqPose(t, e); else if (s === 'map') { flyR.rotation.set(-0.12 + 0.03 * sin(t * 0.7), -0.25 + 0.08 * sin(t * 0.5), 0.05 * sin(t * 0.6)); const f = max(0, sin(t * 0.55)) * sin(t * 26) * 0.07; wings.forEach(w => { w.rotation.z = PI + w.userData.s * (0.42 + f); }); }
      else { const i = step >= 5 ? step : 5, n = i === 5 ? 2 + seg(e, 1.3, 2.7) : mix(i === 6 ? 2 : NN[i - 1], NN[i], seg(e, 0.4, 2.2)); N5 = n; polyPose(n, i === 5 ? 0 : i === 6 ? seg(e, 0, 1) : 1, t); [6, 7, 8].forEach(q => { const g = FRU[q], on = q === i; g.visible = on; const z = on ? 1 : 1e-3; if (on) { g.position.set(q === 7 ? 0 : 0, q === 6 ? -1.0 : q === 7 ? -1.0 : -0.92, 0.12); g.rotation.set(q === 8 ? 0.28 : 0.06, 0.18 * sin(t * 0.5), q === 7 ? -0.12 : 0.04 * sin(t * 0.7)); } g.scale.setScalar(z * seg(e, 0.2, 1.1) * (q === 6 ? 0.86 : q === 7 ? 0.98 : 1.0) + 1e-3); g.children.forEach(o => { if (o.isMesh) o.visible = on; }); }); }
      L.tick();
    };
    const go = (i, k) => { step = i; t0 = last === null ? 0 : last; sc.set(MAP[i] || (k && k !== 'all' && sc.of(k)) || 'link'); fr.go([0, i >= 6 ? -0.12 : 0, 0], i <= 0 && sc.now === 'link' ? (LOW ? 1.12 : 1.3) : RAD[sc.now]); run(0, 60); };
    K.idle(B, t => { last = t; run(t, step < 0 && sc.now !== 'link' ? 60 : t - t0); fr.tick(t); XE.noGuides(); XE.tight(WIDE ? 0.46 : 0.52); }); const XE = explodeSync(B, () => { XE.noGuides(); run(0, 60); });
    B.root.userData.onActive8 = k => { if (step < 0) { go(-1, k); const i = ['coffee', 'wheat', 'berry'].indexOf(k); if (i >= 0) { step = 6 + i; run(0, 60); step = -1; } } };
    const LS = ['homA', 'homB', 'genes'], PS = ['sets', 'cell'];
    K.views(B, {
      xray: ['homA', 'homB', 'cell', 'gam'],
      steps: [
        { caption: 'الجينات المرتبطة: يقع الجينان A وB أحدهما قرب الآخر على الكروموسوم نفسه، ويحمل الكروموسوم المماثل a وb.', sourcePage: 216, parts: LS },
        { caption: 'تنفصل الكروموسومات المتماثلة ثم الكروماتيدات، فينتقل الجينان المرتبطان معا إلى المشيج: AB أو ab.', sourcePage: 217, parts: [...LS, 'gam'] },
        { caption: 'يمكن أن تنفصل الجينات المرتبطة في أثناء العبور الجيني، فتنتج تراكيب جينية جديدة: Ab وaB.', sourcePage: 217, parts: [...LS, 'gam', 'cross'] },
        { caption: 'يحدث العبور في الجينات البعيد بعضها عن بعض أكثر من القريبة: كل حلقة تجمعت بجانب المسافة تمثل عملية عبور حدثت فيها.', sourcePage: 217, parts: ['homA', 'homB', 'loci', 'cross'] },
        { caption: 'خريطة الكروموسوم X في ذبابة الفاكهة عام 1913 تبين ترتيب الجينات ومواقعها النسبية، ووحدة الخريطة تقابل نسبة عبور 1%.', sourcePage: 218, parts: ['mapc', 'loci', 'unit', 'fly'] },
        { caption: 'تعدد المجموعة الكروموسومية: وجود مجموعة إضافية أو أكثر. فالخلية 3n فيها ثلاث مجموعات كاملة، وكل لون هنا مجموعة.', sourcePage: 219, parts: PS },
        { caption: 'القهوة رباعية المجموعة الكروموسومية (4n)، ونبات واحد من كل ثلاثة أنواع من النباتات الزهرية متعدد المجموعة تقريبا.', sourcePage: 219, parts: [...PS, 'coffee'] },
        { caption: 'القمح والشوفان سداسيا المجموعة الكروموسومية (6n).', sourcePage: 219, parts: [...PS, 'wheat'] },
        { caption: 'الفراولة وقصب السكر (8n). وتمتاز النباتات المتعددة المجموعة غالبا بالصلابة والحيوية والحجم الكبير.', sourcePage: 219, parts: [...PS, 'berry'] }
      ],
      onStep: i => go(i)
    });
    go(-1);
  });
})();
