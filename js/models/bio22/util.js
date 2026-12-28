/* =====================================================================
 * biology-ksa — js/models/bio22/util.js
 * أدوات هندسية مشتركة لمجسمات «الأحياء 2-2» فوق عدة js/models/bio21/kit.js (تُحمَّل بعدها كسولاً).
 * الاستعمال داخل ملف الفصل: const U = window.BioModels22; ثم U.tubeGeo(K, …) إلخ.
 *   PAL       ألوان إضافية (تُضاف مفاتيحها إلى K.PAL دون تغيير مفتاح موجود)
 *   MM        خامة بتوهج ذاتي ضئيل حتى تبقى ألوان اللوحة مشبعة
 *   tubeGeo   أنبوب على منحنى ناعم بنصف قطر متغير f(t)
 *   merge     دمج هندسات مفهرسة في هندسة واحدة (استدعاء رسم واحد)، وmoved لنقل هندسة ودورانها وتحجيمها قبل الدمج
 *   paint     لون لكل رأس من دالة (x,y,z,i) → رقم لون، مع خامة vc
 *   cutWindow نافذة ناعمة الحافة في الجهة الأمامية من غلاف
 *   vc(K, o)  خامة بألوان الرؤوس؛ o.glow لون التوهج الذاتي (داكن افتراضيا كي لا يبيض الجزء عند إبرازه)
 *   organic   الأسطح العضوية: حقول مسافة (ell كبسولة rc صفيحة tri، دمج uni، حفر cut، تناظر sym، ساق shaft)
 *             ثم net(f, lo, hi, cell, tone, aoR, lowK) لتوليد سطح ناعم مظلل، وsection لوجه المقطع، وsweep لشريط على منحنى
 *   framer / quiet  تقريب خطوة إلى تفصيل في وضع الفحص، وإسكات تسميات الأجزاء خارجها
 *   setInst   تحديث مواضع InstancedMesh (للحركات)، وease للتسارع الناعم
 * ===================================================================== */
(function () {
  'use strict';
  if (window.BioModels22) return;
  const THREE = window.THREE, KIT = window.BioModels21, PAL = KIT.PAL;
  const EXTRA = {
    /* العظم والعضل */
    compactBone: 0xefe3c8, spongyBone: 0xd9b98a, marrow: 0xb8453a, ligament: 0xdfe8ea, tendon: 0xeef0e6, actin: 0x4fa3e0, myosin: 0xd9485a, calcium: 0xffd166, zline: 0x8b6cff,
    /* العصبي والمتشابك */
    myelin: 0xf6e7b8, axon: 0xf2b84b, sodium: 0xff9f43, potassium: 0x9b6bff, dopamine: 0x35d0a5, receptor: 0x3d7de0, cerebrum: 0xf0b3bd, cerebellum: 0xd58fb0, brainstem: 0xe9c08a, hypothalamus: 0x7fc9b0,
    /* الدم والمناعة والهرمونات */
    plasmaFluid: 0xf3d98b, platelet: 0xe9b7e6, wbc: 0xdfe6ff, nephron: 0xe59a6b, urine: 0xf0cf4e, lymph: 0x74c69d, thymus: 0xf4a6b7, heavyChain: 0x4a7fe0, lightChain: 0x4fd1c5, antigen: 0xff7a45,
    hormone: 0xb48ce0, insulin: 0x4fc3f7, glucagon: 0xffa94d, thyroid: 0xe07a8b, adrenal: 0xf0b429, pituitary: 0x9b8cff,
    /* الكروموسومات والحمض النووي */
    chromA: 0x3f7fe8, chromB: 0xe8537a, chromC: 0x35b58a, chromD: 0xf2a33c, spindle: 0xbcd7ff, baseA: 0x4caf50, baseT: 0xe5533d, baseG: 0xf2b134, baseC: 0x3d7de0, baseU: 0xb05ad6, backbone: 0x9aa9c7, histone: 0xc9a0dc, enzyme: 0x5ac8b0, mrna: 0xff8fab, trna: 0x7bc96f
  };
  Object.keys(EXTRA).forEach(k => { if (PAL[k] === undefined) PAL[k] = EXTRA[k]; });

  const MM = (K, c, o) => K.M(c, Object.assign({ ei: 0.03, r: 0.5, m: 0.18 }, o || {}));
  const ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  const bothEnds = (lo, p) => t => lo + (1 - lo) * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), p || 0.5);

  function tubeGeo(K, pts, r, f, segs, rad, closed) {
    const n = K.seg(segs || 64), m = K.seg(rad || 12);
    const cu = new THREE.CatmullRomCurve3(pts.map(p => Array.isArray(p) ? K.V3(p[0], p[1], p[2] || 0) : p), !!closed, 'centripetal');
    const geo = new THREE.TubeGeometry(cu, n, r, m, !!closed);
    if (f) {
      const a = geo.attributes.position;
      for (let i = 0; i <= n; i++) {
        const t = i / n, k = f(t), P = cu.getPointAt(t);
        for (let j = 0; j <= m; j++) {
          const x = i * (m + 1) + j;
          a.setXYZ(x, P.x + (a.getX(x) - P.x) * k, P.y + (a.getY(x) - P.y) * k, P.z + (a.getZ(x) - P.z) * k);
        }
      }
      a.needsUpdate = true; geo.computeVertexNormals();
    }
    return geo;
  }
  function moved(geo, pos, rot, sc) {
    const s = sc === undefined ? [1, 1, 1] : Array.isArray(sc) ? sc : [sc, sc, sc], r = rot || [0, 0, 0], p = pos || [0, 0, 0];
    const q = rot && rot.isQuaternion ? rot : new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2]));
    return geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(p[0], p[1], p[2]), q, new THREE.Vector3(s[0], s[1], s[2])));
  }
  function indexOf(g) {
    if (g.index) return g.index.array;
    const n = g.attributes.position.count, a = new Uint32Array(n); for (let i = 0; i < n; i++) a[i] = i; return a;
  }
  function merge(list) {
    const names = ['position', 'normal', 'uv', 'color'].filter(n => list.every(g => g.attributes[n]));
    let nv = 0, ni = 0; const ix = list.map(indexOf);
    list.forEach((g, i) => { nv += g.attributes.position.count; ni += ix[i].length; });
    const out = new THREE.BufferGeometry(), idx = new Uint32Array(ni);
    names.forEach(n => {
      const sz = n === 'uv' ? 2 : 3, buf = new Float32Array(nv * sz); let o = 0;
      list.forEach(g => { buf.set(g.attributes[n].array, o); o += g.attributes[n].array.length; });
      out.setAttribute(n, new THREE.BufferAttribute(buf, sz));
    });
    let vo = 0, io = 0;
    list.forEach((g, i) => { for (let k = 0; k < ix[i].length; k++) idx[io++] = ix[i][k] + vo; vo += g.attributes.position.count; g.dispose(); });
    out.setIndex(new THREE.BufferAttribute(idx, 1)); return out;
  }
  function paint(geo, fn) {
    const a = geo.attributes.position, col = new Float32Array(a.count * 3), c = new THREE.Color();
    for (let i = 0; i < a.count; i++) { c.set(typeof fn === 'function' ? fn(a.getX(i), a.getY(i), a.getZ(i), i) : fn).convertSRGBToLinear(); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); return geo;
  }
  function vc(K, o) { const m = MM(K, 0xffffff, Object.assign({ ei: 0, flatBump: true }, o || {})); m.vertexColors = true; m.emissive.copy(new THREE.Color(o && o.glow !== undefined ? o.glow : 0x4a3f3a).convertSRGBToLinear()); m.userData.baseEmis = m.emissive.clone(); return m; }
  function cutWindow(geo, c, w, seed, rough) {
    const a = geo.attributes.position, idx = indexOf(geo), keep = [], k = rough === undefined ? 0.05 : rough;
    for (let i = 0; i < idx.length; i += 3) {
      let x = 0, y = 0, z = 0;
      for (let j = 0; j < 3; j++) { x += a.getX(idx[i + j]) / 3; y += a.getY(idx[i + j]) / 3; z += a.getZ(idx[i + j]) / 3; }
      if (z > 0) {
        const dx = (x - c[0]) / w[0], dy = (y - c[1]) / w[1], an = Math.atan2(dy, dx);
        if (Math.hypot(dx, dy) < 1 + k * Math.sin(an * 7 + (seed || 0))) continue;
      }
      keep.push(idx[i], idx[i + 1], idx[i + 2]);
    }
    geo.setIndex(keep); return geo;
  }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  function setInst(im, i, p, r, s) {
    _p.set(p[0], p[1], p[2] || 0);
    if (r && r.isQuaternion) _q.copy(r); else { _e.set(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0); _q.setFromEuler(_e); }
    if (Array.isArray(s)) _s.set(s[0], s[1], s[2]); else _s.setScalar(s === undefined ? 1 : Math.max(s, 1e-4));
    im.setMatrixAt(i, _m.compose(_p, _q, _s)); im.instanceMatrix.needsUpdate = true;
  }
  window.BioModels22 = { MM: MM, ease: ease, bothEnds: bothEnds, tubeGeo: tubeGeo, moved: moved, merge: merge, paint: paint, vc: vc, cutWindow: cutWindow, setInst: setInst };
})();

/* الأسطح العضوية وأدوات تقريب الخطوات (تشترك فيها ملفات الفصول) */
(function () {
  'use strict';
  const THREE = window.THREE;
  if (window.BioModels22.net) return;
  const LOW = window.BioModels21.TIER === 'low';
  const { abs, min, max, sqrt, hypot, sin, cos, PI } = Math;
  const cl = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t;
  const sst = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* ================= حقول المسافة: أوليات عضوية ودمج ناعم ================= */
  const ell = (cx, cy, cz, rx, ry, rz) => {
    const m = -min(rx, ry, rz), a = 1 / rx, b = 1 / ry, c = 1 / rz, a2 = a * a, b2 = b * b, c2 = c * c;
    return (x, y, z) => { x -= cx; y -= cy; z -= cz; const k1 = sqrt(x * x * a2 * a2 + y * y * b2 * b2 + z * z * c2 * c2); if (k1 < 1e-6) return m; const k0 = sqrt(x * x * a2 + y * y * b2 + z * z * c2); return k0 * (k0 - 1) / k1; };
  };
  /* كبسولة يتدرج نصف قطرها من r1 إلى r2؛ sq = تسطيح على المحاور */
  const rc = (a, b, r1, r2, sq) => {
    const s = sq || [1, 1, 1], ms = min(s[0], s[1], s[2]), ax = a[0] / s[0], ay = a[1] / s[1], az = a[2] / s[2], bx = b[0] / s[0] - ax, by = b[1] / s[1] - ay, bz = b[2] / s[2] - az, l = bx * bx + by * by + bz * bz || 1e-9;
    if (r2 === undefined) r2 = r1;
    return (x, y, z) => { x = x / s[0] - ax; y = y / s[1] - ay; z = z / s[2] - az; const h = cl((x * bx + y * by + z * bz) / l, 0, 1); x -= bx * h; y -= by * h; z -= bz * h; return (sqrt(x * x + y * y + z * z) - r1 - (r2 - r1) * h) * ms; };
  };
  /* صفيحة مثلثة مدورة (للوح الكتف وجناح الحوض) */
  const tri = (a, b, c, r) => {
    const s = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], x3 = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], dt = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    const ba = s(b, a), cb = s(c, b), ac = s(a, c), n = x3(ba, ac), nn = dt(n, n), e1 = x3(ba, n), e2 = x3(cb, n), e3 = x3(ac, n), l1 = dt(ba, ba), l2 = dt(cb, cb), l3 = dt(ac, ac);
    const ed = (px, py, pz, e, l) => { const h = cl((px * e[0] + py * e[1] + pz * e[2]) / l, 0, 1), x = e[0] * h - px, y = e[1] * h - py, z = e[2] * h - pz; return x * x + y * y + z * z; };
    return (x, y, z) => {
      const ax = x - a[0], ay = y - a[1], az = z - a[2], bx = x - b[0], by = y - b[1], bz = z - b[2], cx = x - c[0], cy = y - c[1], cz = z - c[2];
      if (e1[0] * ax + e1[1] * ay + e1[2] * az > 0 && e2[0] * bx + e2[1] * by + e2[2] * bz > 0 && e3[0] * cx + e3[1] * cy + e3[2] * cz > 0) return abs(n[0] * ax + n[1] * ay + n[2] * az) / sqrt(nn) - r;
      return sqrt(min(ed(ax, ay, az, ba, l1), ed(bx, by, bz, cb, l2), ed(cx, cy, cz, ac, l3))) - r;
    };
  };
  const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
  const smax = (a, b, k) => -smin(-a, -b, k);
  const uni = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = smin(d, f[i](x, y, z), k); return d; };
  const cut = (k, f, ...g) => (x, y, z) => { let d = f(x, y, z); for (let i = 0; i < g.length; i++) d = smax(d, -g[i](x, y, z), k); return d; };
  /* محور عظم طويل من قطع متصلة بلا انتفاخ عند الوصلات */
  const shaft = (pts, sq) => { const f = pts.slice(1).map((q, i) => rc(pts[i], q, pts[i][3], q[3], sq)); return (x, y, z) => { let d = 1e9; for (let i = 0; i < f.length; i++) d = min(d, f[i](x, y, z)); return d; }; };
  const sym = f => (x, y, z) => f(abs(x), y, z);

  /* Surface Nets: من حقل مسافة إلى هندسة ناعمة مفهرسة مع عموديات ولون يعتم في التجاويف (إضاءة محيطية مخبوزة) */
  function net(f, lo, hi, cell, tone, aoR, lowK) {
    cell *= LOW ? lowK || 1.8 : 1;
    const BL = 5, n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / cell / BL) * BL + 1), nx = n[0], ny = n[1], nz = n[2], nxy = nx * ny;
    const v = new Float32Array(nxy * nz).fill(NaN), at = (i, j, k) => i + j * nx + k * nxy, hd = BL * cell * 0.87 * 1.7, blocks = [];
    for (let k = 0; k < nz - 1; k += BL) for (let j = 0; j < ny - 1; j += BL) for (let i = 0; i < nx - 1; i += BL) {
      if (abs(f(lo[0] + (i + BL / 2) * cell, lo[1] + (j + BL / 2) * cell, lo[2] + (k + BL / 2) * cell)) > hd) continue;
      blocks.push([i, j, k]);
      for (let c = k; c <= k + BL; c++) for (let b = j; b <= j + BL; b++) for (let a = i; a <= i + BL; a++) { const q = at(a, b, c); if (v[q] !== v[q]) v[q] = f(lo[0] + a * cell, lo[1] + b * cell, lo[2] + c * cell); }
    }
    const id = new Int32Array(nxy * nz).fill(-1), P = [], I = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], g = new Float32Array(8);
    blocks.forEach(B => { for (let c = B[2]; c < B[2] + BL; c++) for (let b = B[1]; b < B[1] + BL; b++) for (let a = B[0]; a < B[0] + BL; a++) {
      const q = at(a, b, c); let m = 0;
      for (let e = 0; e < 8; e++) { g[e] = v[q + (e & 1) + ((e >> 1) & 1) * nx + (e >> 2) * nxy]; if (g[e] < 0) m |= 1 << e; }
      if (m === 0 || m === 255) continue;
      let x = 0, y = 0, z = 0, w = 0;
      for (let e = 0; e < 12; e++) { const p = E[e][0], r = E[e][1]; if ((g[p] < 0) === (g[r] < 0)) continue; const t = g[p] / (g[p] - g[r]); x += (p & 1) + ((r & 1) - (p & 1)) * t; y += ((p >> 1) & 1) + (((r >> 1) & 1) - ((p >> 1) & 1)) * t; z += (p >> 2) + ((r >> 2) - (p >> 2)) * t; w++; }
      id[q] = P.length / 3; P.push(lo[0] + (a + x / w) * cell, lo[1] + (b + y / w) * cell, lo[2] + (c + z / w) * cell);
    } });
    const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (fl) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
    blocks.forEach(B => { for (let c = B[2]; c < B[2] + BL; c++) for (let b = B[1]; b < B[1] + BL; b++) for (let a = B[0]; a < B[0] + BL; a++) {
      const q = at(a, b, c), s = v[q] < 0;
      if (b && c && s !== (v[q + 1] < 0)) quad(id[q], id[q - nx], id[q - nx - nxy], id[q - nxy], s);
      if (a && c && s !== (v[q + nx] < 0)) quad(id[q], id[q - nxy], id[q - nxy - 1], id[q - 1], s);
      if (a && b && s !== (v[q + nxy] < 0)) quad(id[q], id[q - 1], id[q - 1 - nx], id[q - nx], s);
    } });
    const m = P.length / 3, pos = new Float32Array(P), nor = new Float32Array(m * 3), col = new Float32Array(m * 3), e = cell * 0.35, r = aoR || cell * 4, C = new THREE.Color();
    for (let i = 0; i < m; i++) {
      let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], gx, gy, gz;
      for (let it = 0; it < 2; it++) {
        const a = f(x + e, y - e, z - e), b = f(x - e, y - e, z + e), c = f(x - e, y + e, z - e), d = f(x + e, y + e, z + e);
        gx = a - b - c + d; gy = -a - b + c + d; gz = -a + b - c + d; const l = hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
        if (!it) { const h = cl(f(x, y, z), -cell * 0.6, cell * 0.6) * 0.9; x -= gx * h; y -= gy * h; z -= gz * h; }
      }
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; nor[i * 3] = gx; nor[i * 3 + 1] = gy; nor[i * 3 + 2] = gz;
      const ao = cl(0.5 * f(x + gx * r, y + gy * r, z + gz * r) / r + 0.5 * f(x + gx * r * 0.35, y + gy * r * 0.35, z + gz * r * 0.35) / (r * 0.35), 0, 1);
      tone(C, ao, x, y, z); col[i * 3] = C.r; col[i * 3 + 1] = C.g; col[i * 3 + 2] = C.b;
    }
    return geom(pos, nor, col, I);
  }
  function geom(pos, nor, col, I) {
    const G = new THREE.BufferGeometry(), A = (n, a) => { if (a) G.setAttribute(n, new THREE.BufferAttribute(a instanceof Float32Array ? a : new Float32Array(a), 3)); };
    A('position', pos); A('normal', nor); A('color', col); G.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1)); if (!nor) G.computeVertexNormals(); return G;
  }
  const lin = c => new THREE.Color(c).convertSRGBToLinear();
  /* تلوين عظمي: لون فاتح على البروزات وداكن في التجاويف مع تبقع خفيف */
  const boneTone = (hi, lo, amt) => { const a = lin(hi), b = lin(lo); return (C, ao, x, y, z) => { const s = 0.5 + 0.5 * sin(x * 1.3 + 2 * sin(y * 0.7)) * sin(z * 1.1 + y * 0.9); C.copy(b).lerp(a, cl(0.05 + 0.98 * Math.pow(ao, 1.7) - (amt || 0.1) * s, 0, 1)); }; };
  const flat = c => { const k = lin(c); return C => C.copy(k); };
  function mirror(g) {
    const o = g.clone(), p = o.attributes.position.array, n = o.attributes.normal.array, ix = o.index.array;
    for (let i = 0; i < p.length; i += 3) { p[i] = -p[i]; n[i] = -n[i]; } for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } return o;
  }
  const both = g => window.BioModels22.merge([g, mirror(g)]);
  /* تلوين هندسة جاهزة بلون يعتم عند الأطراف */
  const tint = (g, tone, f) => { const a = g.attributes.position, c = new Float32Array(a.count * 3), C = new THREE.Color(); for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i); tone(C, f ? f(x, y, z, i) : 0.85, x, y, z); C.toArray(c, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };

  /* شريط بيضاوي المقطع على منحنى باتجاه مرجعي (أضلاع، غضاريف، أربطة): ab(t) = [نصف الارتفاع، نصف السمك] */
  function sweep(K, pts, n, m, ab, tone, refUp) {
    n = K.seg(n); m = K.seg(m);
    const cu = new THREE.CatmullRomCurve3(pts.map(p => K.V3(p[0], p[1], p[2])), false, 'centripetal'), up = K.V3(...(refUp || [0, 1, 0])), P = [], N = [], Cc = [], I = [], T = K.V3(0, 0, 0), W = K.V3(0, 0, 0), V = K.V3(0, 0, 0), q = K.V3(0, 0, 0), C = new THREE.Color();
    for (let i = 0; i <= n; i++) {
      const t = 0.5 - 0.5 * cos(PI * i / n), u = mix(i / n, t, 0.5), p = cu.getPointAt(u); cu.getTangentAt(u, T); W.crossVectors(T, up).normalize(); V.crossVectors(W, T).normalize();
      const s = ab(u), e = sqrt(max(0, 1 - Math.pow(abs(2 * i / n - 1), 14)));
      for (let j = 0; j <= m; j++) { const a = j / m * 2 * PI, c = cos(a), d = sin(a); P.push(p.x + V.x * c * s[0] * e + W.x * d * s[1] * e, p.y + V.y * c * s[0] * e + W.y * d * s[1] * e, p.z + V.z * c * s[0] * e + W.z * d * s[1] * e); q.set(0, 0, 0).addScaledVector(V, c / s[0]).addScaledVector(W, d / s[1]).normalize(); N.push(q.x, q.y, q.z); tone(C, 0.86 + 0.1 * c, p.x, p.y, p.z, u); Cc.push(C.r, C.g, C.b); }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
    return geom(P, N, Cc, I);
  }
  /* عظم قصير (مشط أو سلامية): جسم دوراني نحيل الوسط عريض الطرفين بين نقطتين */
  function digit(K, a, b, r, tone) {
    const prof = [[0, 0], [0.8, 0.03], [0.98, 0.12], [0.62, 0.34], [0.56, 0.62], [0.9, 0.88], [0.62, 0.98], [0, 1]];
    const L = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(max(p[0] * r, 1e-3), p[1] * L)), LOW ? 5 : 7); g.computeVertexNormals();
    tint(g, tone, (x, y) => 0.62 + 0.3 * sin(PI * cl(y / L, 0, 1)));
    return window.BioModels22.moved(g, a, K.alignY([b[0] - a[0], b[1] - a[1], b[2] - a[2]]));
  }
  /* وجه المقطع عند المستوى z=z0: مثلثات داخل الحقل، حافته عظم كثيف ووسطه عظم إسفنجي */
  function section(f, lo, hi, z0, cell, rim, dense, spongeA, spongeB) {
    cell *= LOW ? 1.5 : 1;
    const nx = Math.ceil((hi[0] - lo[0]) / cell), ny = Math.ceil((hi[1] - lo[1]) / cell), P = [], Cc = [], I = [], id = {}, a = lin(dense), b = lin(spongeA), c = lin(spongeB), C = new THREE.Color();
    const v = (i, j) => f(lo[0] + i * cell, lo[1] + j * cell, z0), vv = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) vv.push(v(i, j));
    const pt = (x, y, k) => { if (id[k] !== undefined) return id[k]; const X = lo[0] + x * cell, Y = lo[1] + y * cell, d = -f(X, Y, z0), n = sin(X * 5.1 + 1.7 * sin(Y * 3.7)) * cos(Y * 4.6 + 1.3 * sin(X * 4.1)); C.copy(n > 0 ? b : c).lerp(a, 1 - sst(rim * 0.8, rim * 1.25, d)); P.push(X, Y, z0); Cc.push(C.r, C.g, C.b); return id[k] = P.length / 3 - 1; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const cr = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], poly = [];
      for (let e = 0; e < 4; e++) { const p = cr[e], q = cr[(e + 1) % 4], dp = vv[p[0] + p[1] * (nx + 1)], dq = vv[q[0] + q[1] * (nx + 1)]; if (dp < 0) poly.push(pt(p[0], p[1], p.join())); if ((dp < 0) !== (dq < 0)) { const t = dp / (dp - dq), k = p[0] + p[1] < q[0] + q[1] ? p.join() + '|' + q.join() : q.join() + '|' + p.join(); poly.push(pt(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, k)); } }
      for (let e = 1; e + 1 < poly.length; e++) I.push(poly[0], poly[e], poly[e + 1]);
    }
    const N = new Float32Array(P.length); for (let i = 2; i < N.length; i += 3) N[i] = 1;
    return geom(P, N, Cc, I);
  }
  /* في الخطوات المقربة: تسميات الأجزاء خارج الخطوة تسكت (labelOff يقرؤه محرك التسميات) */
  const quiet = (B, st) => B.parts.forEach(p => { p.userData.labelOff = !!st && st.parts.indexOf(p.userData.key) < 0; });
  /* تأطير خطوة: ينقل مركز الفحص بنعومة إلى نقطة في فضاء المجسم (يتجاهله المحرك خارج وضع الفحص) */
  function framer(B) {
    const R = B.root, cur = new THREE.Vector3(), to = new THREE.Vector3(), full = new THREE.Vector3(), exC = new THREE.Vector3(); let r = 0, r1 = 0, on = false, rFull = 0, t0 = null, own = false;
    const push = () => { R.userData.focusCenter = cur; R.userData.focusRadius = r; };
    return {
      go(p, rad) {
        R.updateMatrix(); full.set(0, 0, 0);
        if (!rFull) { const b = new THREE.Box3(), tb = new THREE.Box3(); R.updateMatrixWorld(true); const inv = R.parent ? new THREE.Matrix4().copy(R.parent.matrixWorld).invert() : new THREE.Matrix4(); R.traverse(o => { if (o.isMesh && !o.userData.calloutLine) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.union(tb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).applyMatrix4(inv)); } }); rFull = b.getSize(to).length() / 2; }
        if (p) { to.set(p[0], p[1], p[2]).applyMatrix4(R.matrix); r1 = rad; } else { to.copy(full); r1 = rFull; }
        if (!own) { cur.copy(full); r = rFull; }
        if (!p && !own) return;
        own = true; on = !!p; if (!B.upd) { cur.copy(to); r = r1; if (on) push(); else { own = false; delete R.userData.focusCenter; delete R.userData.focusRadius; } } else if (on) push();
      },
      tick(t) {
        const dt = t0 === null ? 0 : cl(t - t0, 0, 0.1); t0 = t; if (!own) return;
        if (R.userData.focusCenter && R.userData.focusCenter !== cur) { own = false; return; }   /* اختار الطالب جزءا من القائمة */
        /* أثناء التفكيك يتسع الإطار ليشمل كل الأجزاء المتباعدة ثم يعود إلى تأطير الخطوة */
        const m = window.BioStage3D && window.BioStage3D.state.model, ex = m && m.root === R && m.ex && m.ex.target > 0.5 ? m.ex : null;
        const k = 1 - Math.exp(-dt * 4.5); cur.lerp(ex ? ex.center(exC).add(R.position) : to, k); r += ((ex ? ex.radius() : r1) - r) * k; push();
        if (!on && abs(r - r1) < 0.01) { own = false; delete R.userData.focusCenter; delete R.userData.focusRadius; }
      }
    };
  }
  Object.assign(window.BioModels22, { LOW, cl, sst, ell, rc, tri, smin, smax, uni, cut, shaft, sym, net, geom, lin, boneTone, flat, mirror, both, tint, sweep, digit, section, quiet, framer, mix });
})();
