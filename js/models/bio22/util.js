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
  function vc(K, o) { const m = MM(K, 0xffffff, Object.assign({ ei: 0, flatBump: true }, o || {})); m.vertexColors = true; return m; }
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
