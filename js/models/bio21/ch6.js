/* =====================================================================
 * biology-ksa — js/models/bio21/ch6.js
 * مجسمات الفصل ٦ من «أحياء ٢-١» (تركيب النبات ووظائف أجزائه)
 *   b21_6_1  الأنسجة النباتية: البشرة والثغور (الشكل 6-4، ص ١٥٥)، والخشب (الشكل 6-6، ص ١٥٦)، واللحاء (الشكل 6-7، ص ١٥٧)
 *   b21_6_2  الأكسين واستطالة الخلايا (الشكل 6-8، ص ١٥٨) والانتحاء الضوئي (ص ١٦١)
 * كل تسمية منقولة حرفيا من الكتاب مع صفحتها. يحمل كسولا عبر registry.js.
 * ===================================================================== */
(function () {
  'use strict';
  const D = window.BioModels21.define;
  /* مخطط التفكيك (meta.explode): الكيوتكل يقشر إلى الأمام، والأنسجة تبقى في أماكنها، وبعض التراكيب تسحب للخارج */
  const EX1 = { order: ['cuticle'], axis: [0.3, 0, 1], gap: 0.06,
      fixed: ['epiderm', 'vessel', 'tracheid', 'sieve'],
      out: { guard: [-0.5, 0.2, 1], stoma: [-0.7, -0.4, 0.8], plate: [0.4, 0.2, 1], companion: [1, 0, 0.2], nucleus: [1, -0.3, 0.8] } };
  const EX2 = { order: ['wall', 'membrane'], axis: [0, 0, 1], gap: 0.06,
      fixed: ['cyto', 'receptor', 'pump', 'hplus', 'auxin', 'stem', 'tip'],
      out: { water: [0.6, -1, 0.4], light: [1, 0.5, 0] } };

  /* ---------- أدوات هندسية مشتركة لهذا الفصل ---------- */
  /* أنبوب على منحنى ناعم بنصف قطر متغير f(t)؛ raw = عدد مقاطع ثابت للتراكيب الدقيقة المكررة */
  function tubeGeo(K, pts, r, f, segs, rad, raw) {
    const THREE = K.THREE, n = raw ? segs : K.seg(segs || 64), m = raw ? rad : K.seg(rad || 12);
    const cu = new THREE.CatmullRomCurve3(pts.map(p => K.V3(p[0], p[1], p[2])), false, 'centripetal');
    const geo = new THREE.TubeGeometry(cu, n, r, m, false);
    if (f) {
      const a = geo.attributes.position;
      for (let i = 0; i <= n; i++) {
        const t = i / n, k = f(t), P = cu.getPointAt(t);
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
  /* دمج هندسات (الموضع والعمودي فقط) في هندسة واحدة لتكرارها باستدعاء رسم واحد */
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
  /* أنسجة نباتية مطفأة: طلاء لامع خفيف حتى لا تبهت الأسطح المتجهة إلى الناظر */
  const MP = (K, c, o) => { const m = MM(K, c, o); m.clearcoat = 0.08; return m; };
  /* درجة أغمق من لون اللوحة نفسه (للنقر والثقوب) */
  const dark = (K, c, k) => new K.THREE.Color(c).multiplyScalar(k).getHex();
  /* قيمة مستكملة من مقطع [r, y] مرتب تصاعديا حسب y */
  function rAt(prof, y) {
    if (y <= prof[0][1]) return prof[0][0];
    for (let i = 1; i < prof.length; i++) if (prof[i][1] >= y) {
      const a = prof[i - 1], b = prof[i], u = (y - a[1]) / Math.max(1e-6, b[1] - a[1]);
      return a[0] + (b[0] - a[0]) * u;
    }
    return prof[prof.length - 1][0];
  }
  /* جدار أنبوبي (حلقة لها سمك) من y=0 إلى h مع حافة بارزة قليلا عند الطرفين */
  function ringWall(K, Ro, Ri, h, segs) {
    const prof = [[Ri, 0], [Ro * 0.98, 0], [Ro * 1.05, 0.025], [Ro, 0.07], [Ro * 0.985, h * 0.5], [Ro, h - 0.07], [Ro * 1.05, h - 0.025], [Ro * 0.98, h], [Ri, h], [Ri * 0.99, h * 0.5], [Ri, 0]];
    const geo = new K.THREE.LatheGeometry(prof.map(p => new K.THREE.Vector2(p[0], p[1])), K.seg(segs || 32));
    geo.computeVertexNormals();
    return geo;
  }
  /* قرص بثقوب (صفيحة) في المستوى xz */
  function discGeo(K, r, th, holes) {
    const THREE = K.THREE, sh = new THREE.Shape(); sh.absarc(0, 0, r, 0, Math.PI * 2, false);
    holes.forEach(h => { const ph = new THREE.Path(); ph.absarc(h[0], h[1], h[2], 0, Math.PI * 2, true); sh.holes.push(ph); });
    const geo = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: true, bevelThickness: th * 0.5, bevelSize: th * 0.4, bevelSegments: 2, curveSegments: K.seg(20) });
    geo.translate(0, 0, -th / 2); geo.rotateX(-Math.PI / 2); geo.computeVertexNormals();
    return geo;
  }
  /* جسم شبه صندوقي مستدير (سوبر إهليلجي) أنصاف أقطاره a, b, c والأس p */
  function sboxR(d, a, b, c, p) {
    return 1 / Math.pow(Math.pow(Math.abs(d.x / a), p) + Math.pow(Math.abs(d.y / b), p) + Math.pow(Math.abs(d.z / c), p), 1 / p);
  }
  function sboxGeo(K, a, b, c, p, flip) {
    const g = new K.THREE.SphereGeometry(1, K.seg(48), K.seg(32)), A = g.attributes.position, v = K.V3(0, 0, 0);
    for (let i = 0; i < A.count; i++) { v.set(A.getX(i), A.getY(i), A.getZ(i)).normalize(); const t = sboxR(v, a, b, c, p); A.setXYZ(i, v.x * t, v.y * t, v.z * t); }
    g.computeVertexNormals();
    if (flip) { const N = g.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); }
    return g;
  }
  /* نقطة على سطح السوبر إهليلجي في الاتجاه d، وعموديه */
  function sboxPt(K, d, a, b, c, p) {
    const u = K.V3(d[0], d[1], d[2]).normalize(), t = sboxR(u, a, b, c, p), P = u.multiplyScalar(t);
    const g = (x, s) => Math.sign(x) * Math.pow(Math.abs(x / s), p - 1) / s;
    return { p: P, n: K.V3(g(P.x, a), g(P.y, b), g(P.z, c)).normalize() };
  }
  /* اتجاهات موزعة بانتظام على كرة (فيبوناتشي) */
  function fib(n, off) {
    const out = [], ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), th = i * ga + (off || 0); out.push([Math.cos(th) * r, y, Math.sin(th) * r]); }
    return out;
  }

  /* =================================================================
   * 6-1 الأنسجة النباتية — الشكل 6-4 (ص ١٥٥) والشكل 6-6 (ص ١٥٦) والشكل 6-7 (ص ١٥٧)
   * ثلاث عينات مكبرة: سطح بشرة ورقة بخلاياها المتراصة وثغورها (أعلى)، وتحتها الخشب: وعاء خشبي وقصيبات (يسارا)،
   * واللحاء: أنبوب غربالي بصفائحه الغربالية وخلايا مرافقة لكل منها نواة (يمينا). ترتيب عمودي ضيق حتى تتسع الصفحة للتسميات
   * ================================================================= */
  D('b21_6_1', {
    name: 'الأنسجة النباتية', chapter: 6, lesson: '6-1', sourcePage: 155, explode: EX1,
    alt: 'مجسم لثلاثة أنسجة نباتية مكبرة: البشرة وهي طبقة من الخلايا المتراصة يغطيها الكيوتكل وفيها ثغور تشكل كل منها خليتان حارستان، والخشب ويتألف من الأوعية الخشبية والقصيبات، واللحاء ويتكون من الأنابيب الغربالية التي في طرفها صفائح غربالية مثقبة والخلايا المرافقة التي لكل منها نواة.'
  }, (K, B) => {
    const THREE = K.THREE, PAL = K.PAL, PI = Math.PI, R = K.rng(61);

    /* ---- عينة البشرة: لوحة في المستوى xy محليا، ثم تدار قليلا نحو الوسط ---- */
    const PM = new THREE.Matrix4().compose(K.V3(0.02, 1.07, 0.04), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0.12, 0)), K.V3(1, 1, 1));
    const PT = (x, y, z) => { const v = K.V3(x, y, z).applyMatrix4(PM); return [v.x, v.y, v.z]; };
    const PQ = new THREE.Quaternion().setFromRotationMatrix(PM);
    const W = 1.05, H = 0.7, NX = 4, NY = 3, ZT = 0.05;   /* ZT: سطح الخلايا الأمامي تقريبا */
    /* شبكة رؤوس مهتزة؛ الحواف الداخلية متموجة (مثل خلايا البشرة المتشابكة في الشكل 6-4) */
    const V = [];
    for (let i = 0; i <= NX; i++) { V.push([]); for (let j = 0; j <= NY; j++) {
      const bx = i === 0 || i === NX, by = j === 0 || j === NY;
      V[i].push([-W / 2 + i * W / NX + (bx ? 0 : (R() - 0.5) * 0.08), -H / 2 + j * H / NY + (by ? 0 : (R() - 0.5) * 0.07)]);
    } }
    const ES = K.seg(10), eCache = {};
    function edge(a, b, key, border) {
      if (!eCache[key]) {
        const s = R() < 0.5 ? -1 : 1, s2 = (R() - 0.5) * 1.4, pts = [];
        for (let k = 0; k <= ES; k++) {
          const t = k / ES, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
          const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
          const d = border ? 0 : L * (0.13 * s * Math.sin(2 * PI * t) + 0.06 * s2 * Math.sin(PI * t) + 0.03 * Math.sin(3 * PI * t));
          pts.push([x + nx * d, y + ny * d]);
        }
        eCache[key] = pts;
      }
      return eCache[key];
    }
    function cellOutline(i, j) {
      const e1 = edge(V[i][j], V[i + 1][j], 'h' + i + '_' + j, j === 0);
      const e2 = edge(V[i + 1][j], V[i + 1][j + 1], 'v' + (i + 1) + '_' + j, i + 1 === NX);
      const e3 = edge(V[i][j + 1], V[i + 1][j + 1], 'h' + i + '_' + (j + 1), j + 1 === NY).slice().reverse();
      const e4 = edge(V[i][j], V[i][j + 1], 'v' + i + '_' + j, i === 0).slice().reverse();
      const pts = [].concat(e1.slice(0, -1), e2.slice(0, -1), e3.slice(0, -1), e4.slice(0, -1));
      const c = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]);
      return { c: c, pts: pts.map(p => { const dx = p[0] - c[0], dy = p[1] - c[1], L = Math.hypot(dx, dy) || 1, k = Math.max(0.6, 1 - 0.017 / L); return [c[0] + dx * k, c[1] + dy * k]; }) };
    }
    const STOMA = [[1, 1], [3, 2], [2, 0]];   /* خلايا تحل محلها الثغور */
    const isSt = (i, j) => STOMA.some(s => s[0] === i && s[1] === j);
    const cellGeos = [], stC = [];
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
      const o = cellOutline(i, j);
      if (isSt(i, j)) { stC.push(o.c); continue; }
      const sh = new THREE.Shape(o.pts.map(p => new THREE.Vector2(p[0], p[1])));
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.011, bevelSegments: 2, curveSegments: 4 });
      g.translate(0, 0, -0.0175 + ZT - 0.04); cellGeos.push(g);
    }

    /* ١ الكيوتكل: طبقة شفافة فوق البشرة، مفتوحة عند الثغور */
    const cut = K.part(B, 'cuticle', 'الكيوتكل', 155, 'يمكن أن تفرز معظم خلايا البشرة مادة دهنية تكون الكيوتكل؛ والكيوتكل يساعد على تقليل فقد الماء من النباتات بإبطائه عملية التبخر.', [0, 0, 1], 0.4);
    const rr = 0.06, cw = W / 2 + 0.01, ch = H / 2 + 0.01;
    const cOut = K.smoothOutline([[-cw + rr, -ch], [cw - rr, -ch], [cw, -ch + rr], [cw, ch - rr], [cw - rr, ch], [-cw + rr, ch], [-cw, ch - rr], [-cw, -ch + rr], [-cw + rr, -ch]], 64);
    const cHoles = stC.map(c => { const h = []; for (let k = 0; k < 16; k++) { const a = k / 16 * 2 * PI; h.push([c[0] + 0.1 * Math.cos(a), c[1] + 0.06 * Math.sin(a)]); } return h; });
    K.sheet(cut, cOut, 0.012, PAL.cuticle, { material: MM(K, PAL.cuticle, { op: 0.32, r: 0.25, ei: 0.05, double: true }), bevel: 0.004, holes: cHoles }, PT(0, 0, ZT + 0.045), [new THREE.Euler().setFromQuaternion(PQ).x, new THREE.Euler().setFromQuaternion(PQ).y, 0]);
    K.lab(cut, 'الكيوتكل', PT(-0.45, 0.25, ZT + 0.05), [-1.3, 1.3, 0.4]);

    /* ٢ خلية بشرة: خلايا متراصة متشابكة الحواف */
    const epi = K.part(B, 'epiderm', 'خلية بشرة', 155, 'البشرة طبقة من الخلايا التي تكون الغطاء الخارجي للنبات؛ ويتكون سطح الورقة من خلايا بشرة متراصة تساعد على حماية النبات وتمنع تبخر الماء.', [-1, 0, 0.3], 0.3);
    const back = [[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]].map(p => [p[0] * 0.985, p[1] * 0.98]);
    const bShape = new THREE.Shape(back.map(p => new THREE.Vector2(p[0], p[1])));
    const bGeo = new THREE.ExtrudeGeometry(bShape, { depth: 0.03, bevelEnabled: false, curveSegments: 2 }); bGeo.translate(0, 0, ZT - 0.085);
    const eGeo = merge(K, cellGeos); eGeo.applyMatrix4(PM); bGeo.applyMatrix4(PM);
    K.add(epi, eGeo, MP(K, dark(K, PAL.epidermis, 0.8), { r: 0.55 }));
    K.add(epi, bGeo, MP(K, dark(K, PAL.epidermis, 0.36), { r: 0.6 }));   /* الحدود الداكنة بين الخلايا كما في الشكل 6-4 */
    K.lab(epi, 'خلية بشرة', PT(-0.36, 0.08, ZT), [-1.3, 0.9, 0.4]);

    /* ٣ خلايا حارسة: زوجان كلويان حول كل ثغر */
    const guard = K.part(B, 'guard', 'خلايا حارسة', 155, 'تسمى الخليتان اللتان تشكلان الثغر الخليتين الحارستين، وينتج عن التغيرات في شكل الخليتين الحارستين فتح الثغور أو إغلاقها.', [-0.5, 0.2, 1], 0.3);
    const GL = 0.23, GH = 0.05, gArc = s => [[-GL / 2, 0, 0], [-GL / 4, s * GH * 0.9, 0.01], [0, s * GH, 0.014], [GL / 4, s * GH * 0.9, 0.01], [GL / 2, 0, 0]];
    const gShape = t => 0.38 + 0.62 * Math.pow(Math.sin(PI * t), 0.55);
    const gGeo = merge(K, [tubeGeo(K, gArc(1), 0.04, gShape, 24, 10), tubeGeo(K, gArc(-1), 0.04, gShape, 24, 10)]);
    const stList = stC.map((c, i) => { const q = PQ.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, [0.15, -0.3, 0.45][i]))); return { p: PT(c[0], c[1], ZT - 0.005), q: q, s: [1, 1, 0.8] }; });
    const gPin = instPin(K, guard, gGeo, MP(K, PAL.chloroplast, { r: 0.45 }), stList, PT(stC[0][0], stC[0][1], 0));
    K.lab(guard, 'خلايا حارسة', PT(stC[0][0], stC[0][1] + 0.045, ZT + 0.04), [1.3, 1.2, 0.4]);

    /* ٤ ثغور: فتحة صغيرة بين الخليتين الحارستين */
    const stoma = K.part(B, 'stoma', 'ثغور', 155, 'الثغور فتحات صغيرة في البشرة يدخل خلالها ثاني أكسيد الكربون والماء والأكسجين وغازات أخرى؛ وتفتح الثغور وتغلق للسماح للغازات بالدخول والخروج.', [-0.7, -0.4, 0.8], 0.3);
    const pGeo = new THREE.SphereGeometry(1, 16, 8); pGeo.scale(GL * 0.42, GH * 0.55, 0.035);
    const poreAt = PT(stC[2][0], stC[2][1], ZT - 0.01);
    const sPin = instPin(K, stoma, pGeo, MM(K, PAL.eye, { r: 0.6, ei: 0.02 }), stList.map(s => ({ p: s.p, q: s.q, s: 1 })), poreAt);
    K.lab(stoma, 'ثغور', sPin.p, [1.3, 0.8, 0.4]);

    /* ---- الخشب ---- */
    /* ٥ الوعاء الخشبي: خلايا أنبوبية تتراص طرفا لطرف، مفتوحة الطرفين عدا شريط يشبه الحاجز عند كل فتحة */
    const VX = -0.38, VZ = 0.02, VH = 0.6, VY = [-1.35, -0.75, -0.15];
    const vessel = K.part(B, 'vessel', 'الوعاء الخشبي', 156, 'الأوعية الخشبية خلايا أنبوبية تتراص طرفا لطرف فتشكل أشرطة من الخشب تسمى الأوعية؛ ويكون الوعاء الخشبي مفتوحا عند طرفيه ما عدا شريطا يشبه الحاجز عند كل فتحة.', [-0.6, -0.3, 1], 0.3);
    const vMat = MP(K, PAL.xylem, { r: 0.5 });
    const vPin = instPin(K, vessel, ringWall(K, 0.155, 0.128, VH, 36), vMat, VY.map((y, i) => ({ p: [VX, y, VZ], r: [0, i * 1.3, 0] })), [VX, -0.75, VZ]);
    const pitL = [];
    VY.forEach(y => { for (let k = 0; k < 11; k++) { const a = k * 2.4 + y * 3, yy = y + 0.1 + (k / 11) * (VH - 0.2); pitL.push({ p: [VX + 0.157 * Math.sin(a), yy, VZ + 0.157 * Math.cos(a)], r: [0, a, 0], s: [1, 1, 1] }); } });
    const pitGeo = new THREE.SphereGeometry(1, 8, 5); pitGeo.scale(0.022, 0.011, 0.006);
    K.inst(vessel, pitGeo, MM(K, dark(K, PAL.xylem, 0.45), { r: 0.6 }), pitL);
    /* شريط يشبه الحاجز عند كل فتحة */
    const barG = merge(K, VY.slice(1).map(y => { const g = new THREE.CylinderGeometry(0.009, 0.009, 0.25, 6); g.rotateZ(PI / 2); g.translate(VX, y, VZ); return g; }));
    K.add(vessel, barG, vMat);
    K.lab(vessel, 'الوعاء الخشبي', [VX - 0.14, -0.5, VZ + 0.06], [-1.3, -0.6, 0.4]);

    /* ٦ القصيبة: خلية مغزلية طويلة ذات أطراف مستدقة مثقبة، تتراص طرفا لطرف بتداخل */
    const tracheid = K.part(B, 'tracheid', 'القصيبة', 156, 'القصيبات خلايا أسطوانية الشكل طويلة ذات أطراف مثقبة، وتتكون عند نضجها من جدر خلوية فقط؛ وللقصيبات جدران طرفية بخلاف الأوعية الخشبية الناضجة.', [0.3, -0.6, 1], 0.3);
    const tProf = K.smoothProfile([[0.001, 0], [0.03, 0.1], [0.068, 0.32], [0.078, 0.7], [0.068, 1.08], [0.03, 1.3], [0.001, 1.4]], 40);
    const tGeo = new THREE.LatheGeometry(tProf.map(p => new THREE.Vector2(p[0], p[1])), K.seg(20)); K.organic(tGeo, 0.003, 12, 4);
    const TR = [[-0.13, -1.42, 0.02, 0.95], [-0.06, -0.62, 0.0, 0.8], [0.04, -1.1, -0.12, 0.92]];
    const tPin = instPin(K, tracheid, tGeo, MP(K, PAL.watervasc, { r: 0.5 }), TR.map(t => ({ p: [t[0], t[1], t[2]], r: [0, 0, 0], s: [1, t[3], 1] })), [-0.13, -0.8, 0.1]);
    const tPits = [];
    TR.forEach(t => { for (let k = 0; k < 12; k++) { const u = 0.12 + 0.76 * k / 11, a = k * 2.2 + t[0] * 9, r = rAt(tProf, u * 1.4) + 0.001, y = t[1] + u * 1.4 * t[3]; if (Math.cos(a) < -0.3) continue; tPits.push({ p: [t[0] + r * Math.sin(a), y, t[2] + r * Math.cos(a)], r: [0, a, 0], s: [0.8, 1, 1] }); } });
    K.inst(tracheid, pitGeo, MM(K, dark(K, PAL.watervasc, 0.45), { r: 0.6 }), tPits);
    K.lab(tracheid, 'القصيبة', [-0.13 + 0.07, -0.85, 0.06], [-1.3, -1.25, 0.4]);

    /* ---- اللحاء ---- */
    /* ٧ أنبوب غربالي: عناصر أنبوبية متراصة طرفا لطرف */
    const SX = 0.3, SZ = 0.0, SY = [-1.35, -0.73, -0.11], SH = 0.62;
    const sieve = K.part(B, 'sieve', 'أنبوب غربالي', 157, 'يتكون اللحاء من نوعين من الخلايا: الأنابيب الغربالية والخلايا المرافقة؛ وتحتوي عناصر الأنابيب الغربالية على السيتوبلازم ولكنها تفتقر إلى النوى والرايبوسومات عندما تكون ناضجة.', [0.2, 0, -1], 0.3);
    const sPin2 = instPin(K, sieve, ringWall(K, 0.16, 0.135, SH, 36), MP(K, PAL.phloem, { op: 0.72, r: 0.5, double: true }), SY.map(y => ({ p: [SX, y, SZ] })), [SX, -0.11, SZ]);
    K.lab(sieve, 'أنبوب غربالي', [SX + 0.1, 0.25, SZ + 0.12], [1.3, 0.3, 0.4]);

    /* ٨ صفيحة غربالية: قرص مثقب عند طرف كل أنبوب غربالي */
    const plate = K.part(B, 'plate', 'صفيحة غربالية', 157, 'توجد في النباتات الزهرية تراكيب تسمى الصفائح الغربالية عند طرف كل أنبوب غربالي؛ هذه الصفائح لها ثقوب واسعة تسمح بمرور المواد المذابة من خلالها.', [0.4, 0.2, 1], 0.4);
    const holes = [[0, 0, 0.026]]; for (let k = 0; k < 7; k++) { const a = k / 7 * 2 * PI; holes.push([0.083 * Math.cos(a), 0.083 * Math.sin(a), 0.024]); }
    const plPin = instPin(K, plate, discGeo(K, 0.134, 0.016, holes), MM(K, PAL.cambium, { r: 0.45, ei: 0.05 }), [SY[1], SY[2], SY[2] + SH].map(y => ({ p: [SX, y, SZ] })), [SX, SY[2], SZ]);
    K.lab(plate, 'صفيحة غربالية', [plPin.p[0] + 0.05, plPin.p[1], plPin.p[2] + 0.08], [1.3, -0.2, 0.4]);

    /* ٩ خلية مرافقة: خلية مغزلية مسطحة بجانب كل عنصر غربالي */
    const comp = K.part(B, 'companion', 'خلية مرافقة', 157, 'يحيط بالأنابيب الغربالية خلايا مرافقة، كل منها لها نواة؛ ويعتقد العلماء أن هذه النواة تساعد الخلية المرافقة الأنبوب الغربالي المجاور لها.', [1, 0, 0.2], 0.3);
    const cProf = K.smoothProfile([[0.001, 0], [0.03, 0.06], [0.056, 0.2], [0.062, 0.3], [0.056, 0.4], [0.03, 0.54], [0.001, 0.6]], 30);
    const cGeo = new THREE.LatheGeometry(cProf.map(p => new THREE.Vector2(p[0], p[1])), K.seg(24)); cGeo.scale(0.7, 1, 1.1); cGeo.computeVertexNormals();
    const CX = SX + 0.19, cList = SY.map(y => ({ p: [CX, y + 0.01, SZ + 0.08] }));
    const cPin = instPin(K, comp, cGeo, MM(K, PAL.adp, { op: 0.82, r: 0.4, ei: 0.04, double: true }), cList, [CX, -0.73, SZ]);
    K.lab(comp, 'خلية مرافقة', [CX + 0.04, cPin.p[1] + 0.12, SZ + 0.12], [1.3, -0.7, 0.4]);

    /* ١٠ نواة الخلية المرافقة */
    const nuc = K.part(B, 'nucleus', 'نواة', 157, 'لكل خلية مرافقة نواة؛ ويعتقد العلماء أنها تساعد الأنبوب الغربالي المكتمل النمو المجاور لها بالطاقة اللازمة لعمله، وتتحكم في عملية النقل داخله.', [1, -0.3, 0.8], 0.35);
    const nGeo = K.organic(new THREE.SphereGeometry(1, K.seg(20), K.seg(14)), 0, 1, 1); nGeo.scale(0.026, 0.06, 0.036);
    const nPin = instPin(K, nuc, nGeo, MM(K, PAL.nucleus, { r: 0.4, ei: 0.06 }), cList.map(c => ({ p: [c.p[0] + 0.004, c.p[1] + 0.3, c.p[2] + 0.02] })), [CX, -0.73 + 0.3, SZ]);
    K.lab(nuc, 'نواة', nPin.p, [1.3, -1.2, 0.4]);

    void vPin; void tPin; void sPin2;
    B.root.rotation.set(0.1, -0.14, 0);
    K.views(B, {
      xray: ['cuticle', 'sieve', 'companion'],
      cutaway: { parts: ['vessel', 'tracheid', 'sieve', 'companion'], normal: [0, 0, -1], point: [0, 0, 0.0] },
      steps: [
        { caption: 'تتكون الأنسجة الخارجية من البشرة، وهي طبقة من الخلايا التي تكون الغطاء الخارجي للنبات.', sourcePage: 155, parts: ['epiderm'] },
        { caption: 'تفرز معظم خلايا البشرة مادة دهنية تكون الكيوتكل، وهو يساعد على تقليل فقد الماء بإبطائه عملية التبخر.', sourcePage: 155, parts: ['cuticle', 'epiderm'] },
        { caption: 'البشرة في معظم الأوراق تحوي الثغور، والخليتان اللتان تشكلان الثغر هما الخليتان الحارستان.', sourcePage: 155, parts: ['stoma', 'guard'] },
        { caption: 'الخشب هو النسيج الوعائي الناقل للماء، ويتألف من الأوعية الخشبية والقصيبات.', sourcePage: 156, parts: ['vessel', 'tracheid'] },
        { caption: 'الأوعية الخشبية خلايا أنبوبية تتراص طرفا لطرف، ويكون الوعاء الخشبي مفتوحا عند طرفيه.', sourcePage: 156, parts: ['vessel'] },
        { caption: 'القصيبات خلايا طويلة ذات أطراف مثقبة، وهي أقل كفاءة من الأوعية الخشبية في نقل المواد.', sourcePage: 156, parts: ['tracheid'] },
        { caption: 'يتكون اللحاء من نوعين من الخلايا: الأنابيب الغربالية والخلايا المرافقة.', sourcePage: 156, parts: ['sieve', 'companion'] },
        { caption: 'عند طرف كل أنبوب غربالي صفائح غربالية لها ثقوب واسعة تسمح بمرور المواد المذابة.', sourcePage: 157, parts: ['plate', 'sieve'] },
        { caption: 'يحيط بالأنابيب الغربالية خلايا مرافقة، كل منها لها نواة.', sourcePage: 157, parts: ['companion', 'nucleus'] }
      ]
    });
  });

  /* =================================================================
   * 6-2 الأكسين — الشكل 6-8 (ص ١٥٨): خليتان متجاورتان؛ يرتبط الأكسين بمستقبله على الغشاء البلازمي،
   * فتضخ مضخة البروتونات أيونات الهيدروجين إلى الجدار الخلوي، ويدخل الماء فتستطيل الخلية؛
   * والانتحاء الضوئي (ص ١٦١): ساق تنحني نحو مصدر الضوء، والأكسين أكثر في الجانب البعيد عنه
   * ================================================================= */
  D('b21_6_2', {
    name: 'الأكسين والانتحاء الضوئي', chapter: 6, lesson: '6-2', sourcePage: 158, explode: EX2,
    alt: 'مجسم لخليتين نباتيتين لكل منهما جدار خلوي وغشاء بلازمي عليه مستقبلات الأكسين ومضخات البروتونات التي تضخ أيونات الهيدروجين من السيتوبلازم إلى جدار الخلية فيضعف ويدخل الماء وتستطيل الخلية، وبجانبهما ساق ينتج الأكسين في قمته النامية وينحني في اتجاه مصدر الضوء.'
  }, (K, B) => {
    const THREE = K.THREE, PAL = K.PAL, PI = Math.PI, R = K.rng(62);
    const CX = -0.42, CY = [0.4, -0.4], A = 0.46, Bh = 0.34, C = 0.3, P4 = 4;
    const WT = 0.07, MA = A - WT - 0.012, MB = Bh - WT - 0.012, MC = C - WT - 0.012;   /* الغشاء داخل الجدار */

    /* ١ الجدار الخلوي: سطح خارجي وداخلي حتى يظهر سمكه في المقطع */
    const wall = K.part(B, 'wall', 'الجدار الخلوي', 158, 'يشجع الأكسين تدفق أيونات الهيدروجين إلى جدار الخلية، فيتكون وسط أكثر حموضة يضعف الوصلات بين ألياف السيليلوز في الجدار.', [0, 0.3, 1], 0.5);
    const wGeos = [];
    CY.forEach(y => { const o = sboxGeo(K, A, Bh, C, P4), i = sboxGeo(K, A - WT, Bh - WT, C - WT, P4, true); o.translate(CX, y, 0); i.translate(CX, y, 0); wGeos.push(o, i); });
    K.add(wall, merge(K, wGeos), MP(K, PAL.cellwall, { op: 0.42, r: 0.5, double: true }));
    K.lab(wall, 'الجدار الخلوي', [CX - 0.35, CY[0] + Bh - 0.01, 0.12], [-2.05, 1.3, 0.4]);

    /* ٢ الغشاء البلازمي */
    const mem = K.part(B, 'membrane', 'الغشاء البلازمي', 158, 'تؤدي هرمونات النبات عملها بالارتباط كيميائيا مع مواقع محددة على الغشاء البلازمي تسمى المستقبلات البروتينية.', [0, -0.3, 1], 0.4);
    K.add(mem, merge(K, CY.map(y => { const g = sboxGeo(K, MA, MB, MC, P4); g.translate(CX, y, 0); return g; })), MM(K, PAL.plasma, { op: 0.4, r: 0.35, ei: 0.05, double: true }));
    K.lab(mem, 'الغشاء البلازمي', [CX - MA + 0.01, CY[0] + 0.05, 0.08], [-2.1, 0.65, 0.4]);

    /* ٣ السيتوبلازم */
    const cyto = K.part(B, 'cyto', 'السيتوبلازم', 158, 'تضخ أيونات الهيدروجين من السيتوبلازم إلى جدار الخلية؛ ونتيجة لفقدانها في السيتوبلازم فإن الماء يدخل إلى الخلايا.', [0, 0, 1], 0.3);
    K.add(cyto, merge(K, CY.map(y => { const g = sboxGeo(K, MA - 0.05, MB - 0.05, MC - 0.05, P4); g.translate(CX, y, 0); return g; })), MM(K, PAL.fluid, { op: 0.2, r: 0.3, ei: 0.06 }));
    K.lab(cyto, 'السيتوبلازم', [CX - 0.2, CY[1] + 0.05, 0.05], [-2.1, 0.0, 0.4]);

    /* مواضع المستقبلات والمضخات على الغشاء */
    const recL = [], pumpL = [];
    CY.forEach((y, ci) => fib(30, ci * 0.7).forEach((d, k) => {
      const s = sboxPt(K, d, MA, MB, MC, P4), q = new THREE.Quaternion().setFromUnitVectors(K.V3(0, 1, 0), s.n);
      const it = { p: [CX + s.p.x, y + s.p.y, s.p.z], n: [s.n.x, s.n.y, s.n.z], q: q };
      (k % 3 === 1 ? pumpL : recL).push(it);
    }));

    /* ٤ مستقبل الأكسين: بروتين على الغشاء البلازمي */
    const rec = K.part(B, 'receptor', 'مستقبل الأكسين', 158, 'تؤدي هرمونات النبات عملها بالارتباط كيميائيا مع مواقع محددة على الغشاء البلازمي تسمى المستقبلات البروتينية.', [-1, 0, 0.4], 0.3);
    const rGeo = new THREE.LatheGeometry(K.smoothProfile([[0.001, -0.04], [0.016, -0.034], [0.021, 0], [0.016, 0.034], [0.001, 0.04]], 12).map(p => new THREE.Vector2(p[0], p[1])), 10); rGeo.computeVertexNormals();
    const rPin = instPin(K, rec, rGeo, MM(K, PAL.reproductive, { r: 0.4, ei: 0.05 }), recL.map(r => ({ p: r.p, q: r.q })), [CX - MA, CY[1] - 0.05, 0.25]);
    K.lab(rec, 'مستقبل الأكسين', rPin.p, [-2.1, -0.65, 0.4]);

    /* ٥ مضخة البروتونات */
    const pump = K.part(B, 'pump', 'مضخة البروتونات', 158, 'يشجع الأكسين تدفق أيونات الهيدروجين بوساطة مضخة الهيدروجين من السيتوبلازم إلى جدار الخلية.', [-0.6, -0.6, 0.6], 0.3);
    const puGeo = K.organic(new THREE.SphereGeometry(0.03, 12, 9), 0.002, 60, 3); puGeo.scale(1, 0.8, 1);
    const puPin = instPin(K, pump, puGeo, MM(K, PAL.mito, { r: 0.4, ei: 0.05 }), pumpL.map(r => ({ p: r.p, q: r.q })), [CX - 0.3, CY[1] - MB, 0.2]);
    K.lab(pump, 'مضخة البروتونات', puPin.p, [-2.0, -1.3, 0.4]);

    /* ٦ الأكسين: جزيئات خارج الخليتين، ومرتبطة بالمستقبلات، وفي الساق (الأكثر في الجانب البعيد عن الضوء) */
    const aux = K.part(B, 'auxin', 'الأكسين', 158, 'الأكسين أول هرمون نباتي تم اكتشافه؛ ينتج في القمة النامية والبراعم والأوراق الصغيرة، وينتقل في اتجاه واحد فقط بعيدا عن مكان إنتاجه، وينبه استطالة الخلايا.', [0, 1, 0.3], 0.3);
    const auxL = [];
    recL.forEach((r, k) => { if (k % 2 === 0) auxL.push({ p: [r.p[0] + r.n[0] * 0.05, r.p[1] + r.n[1] * 0.05, r.p[2] + r.n[2] * 0.05] }); });
    CY.forEach(y => { for (let k = 0; k < 10; k++) auxL.push({ p: [CX + (R() - 0.5) * 0.8, y + Bh + 0.06 + R() * 0.1, (R() - 0.5) * 0.55] }); });
    /* الساق: منحنى ينحني نحو مصدر الضوء (يمينا) */
    const stemPts = [[0.26, -1.45, 0], [0.27, -0.8, 0], [0.31, -0.15, 0], [0.42, 0.4, 0], [0.6, 0.8, 0]];
    const sCu = new THREE.CatmullRomCurve3(stemPts.map(p => K.V3(p[0], p[1], p[2])), false, 'centripetal');
    for (let k = 0; k < 26; k++) {
      const far = k < 20, t = 0.06 + 0.88 * ((far ? k : k - 20) + 0.5) / (far ? 20 : 6), P = sCu.getPointAt(t), T = sCu.getTangentAt(t);
      const side = K.V3(-T.y, T.x, 0).normalize().multiplyScalar(far ? 1 : -1), z = (R() - 0.5) * 0.08;   /* (-Ty, Tx) يشير إلى اليسار: بعيدا عن الضوء */
      auxL.push({ p: [P.x + side.x * 0.085, P.y + side.y * 0.085, 0.05 + z], s: 0.85 });
    }
    const auxAt = [CX + 0.1, CY[0] + Bh + 0.12, 0.2];
    const aPin = instPin(K, aux, new THREE.SphereGeometry(0.019, 10, 7), MM(K, PAL.lysosome, { r: 0.35, ei: 0.08 }), auxL, auxAt);
    K.lab(aux, 'الأكسين', aPin.p, [-0.5, 1.2, 0.4]);

    /* ٧ أيونات الهيدروجين: داخل السيتوبلازم ثم تضخ إلى الجدار الخلوي */
    const hp = K.part(B, 'hplus', 'أيونات الهيدروجين', 158, 'يشجع الأكسين تدفق أيونات الهيدروجين من السيتوبلازم إلى جدار الخلية، وهذا يكون وسطا أكثر حموضة يضعف الوصلات بين ألياف السيليلوز في الجدار.', [0.3, -0.5, 1], 0.3);
    const hIn = pumpL.map(r => [r.p[0] - r.n[0] * 0.075, r.p[1] - r.n[1] * 0.075, r.p[2] - r.n[2] * 0.075]);
    const hOut = pumpL.map(r => [r.p[0] + r.n[0] * 0.05, r.p[1] + r.n[1] * 0.05, r.p[2] + r.n[2] * 0.05]);
    const hAt = [CX + 0.25, CY[1] - MB, 0.2];
    const hPin = instPin(K, hp, new THREE.SphereGeometry(0.016, 10, 7), MM(K, PAL.proton, { r: 0.35, ei: 0.1 }), hOut.map(p => ({ p: p })), hAt);
    K.lab(hp, 'أيونات الهيدروجين', [hPin.p[0], hPin.p[1], hPin.p[2]], [-1.0, -1.62, 0.4]);
    const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), qI = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1);
    function pumped(out) {
      let j = 0; const L = out ? hOut : hIn;
      L.forEach((p, i) => {
        v.set(p[0], p[1], p[2]);
        if (i === hPin.idx) { hPin.mesh.position.copy(v); return; }
        m4.compose(v, qI, s1); hPin.im.setMatrixAt(j++, m4);
      });
      hPin.im.instanceMatrix.needsUpdate = true;
    }

    /* ٨ الماء: يدخل إلى الخلية فتستطيل */
    const water = K.part(B, 'water', 'الماء', 158, 'نتيجة لفقدان أيونات الهيدروجين في السيتوبلازم فإن الماء يدخل إلى الخلايا، وينجم عن ضعف جدران الخلايا وزيادة ضغطها الداخلي استطالة الخلية.', [0.6, -1, 0.4], 0.3);
    const wPts = [[CX + 0.42, CY[1] - 0.6, 0.34], [CX + 0.44, CY[1] - 0.24, 0.36], [CX + 0.28, CY[1] - 0.02, 0.3], [CX + 0.06, CY[1] + 0.02, 0.22]];
    const wMat = MM(K, PAL.h2o, { r: 0.3, ei: 0.08 });
    K.add(water, tubeGeo(K, wPts, 0.024, t => 0.7 + 0.3 * t, 40, 10), wMat);
    const wc = new THREE.CatmullRomCurve3(wPts.map(p => K.V3(p[0], p[1], p[2])), false, 'centripetal'), wE = wc.getPointAt(1), wT = wc.getTangentAt(1);
    const head = new THREE.ConeGeometry(0.055, 0.12, K.seg(16)); head.translate(0, 0.06, 0);
    const hm = K.add(water, head, wMat, [wE.x, wE.y, wE.z]); hm.quaternion.setFromUnitVectors(K.V3(0, 1, 0), wT);
    K.lab(water, 'الماء', wPts[0], [0.15, -1.6, 0.4]);

    /* ٩ الساق: ينحني في اتجاه مصدر الضوء */
    const stem = K.part(B, 'stem', 'الساق', 161, 'لأن الأكسين يسبب استطالة الخلايا فإن الخلايا على الجانب البعيد من مصدر الضوء تستطيل، مما يجعل ذلك الجانب من الساق أطول، فينحني الساق في اتجاه مصدر الضوء.', [0, -1, 0.3], 0.3);
    K.add(stem, tubeGeo(K, stemPts, 0.075, t => (t < 0.03 ? 0.85 + 5 * t : 1 - 0.3 * t), 60, 16), MP(K, PAL.stem, { op: 0.88, r: 0.5 }));
    K.lab(stem, 'الساق', [0.33, -0.55, 0.05], [1.3, -0.75, 0.4]);

    /* ١٠ القمة النامية: برعم في طرف الساق ينتج الأكسين */
    const tip = K.part(B, 'tip', 'القمة النامية', 158, 'ينتج الأكسين في القمة النامية والبراعم والأوراق الصغيرة والأنسجة الأخرى السريعة النمو.', [0.6, 1, 0], 0.3);
    const sE = sCu.getPointAt(1), sT = sCu.getTangentAt(1);
    const bud = K.lathe(tip, K.smoothProfile([[0.001, -0.02], [0.045, 0.0], [0.06, 0.06], [0.048, 0.13], [0.02, 0.19], [0.001, 0.21]], 24), PAL.leaf, { seg: 24, amp: 0.003, freq: 40, material: MP(K, PAL.leaf, { r: 0.5 }) }, [sE.x, sE.y, sE.z]);
    bud.quaternion.setFromUnitVectors(K.V3(0, 1, 0), sT);
    const tAt = sE.clone().add(sT.clone().multiplyScalar(0.1));
    K.lab(tip, 'القمة النامية', [tAt.x, tAt.y, tAt.z], [2.05, 0.3, 0.4]);

    /* ١١ مصدر الضوء */
    const light = K.part(B, 'light', 'مصدر الضوء', 161, 'الانتحاء الضوئي هو استجابة نمو النبات للضوء، وسببه التوزيع غير المتساوي للأكسين: القليل منه في الجانب المعرض للضوء، والكثير في الجانب البعيد عن مصدر الضوء.', [1, 0.5, 0], 0.4);
    const LC = [0.8, 1.32, 0.05], lMat = MM(K, PAL.light, { r: 0.3, ei: 0.55, m: 0.05 });
    K.blob(light, 0.1, PAL.light, { material: lMat, amp: 0 }, LC);
    const rays = [];
    for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * PI + 0.2, g = new THREE.ConeGeometry(0.018, 0.08, 8); g.translate(0, 0.17, 0); g.rotateZ(a); g.translate(LC[0], LC[1], LC[2]); rays.push(g); }
    K.add(light, merge(K, rays), lMat);
    K.lab(light, 'مصدر الضوء', [LC[0] - 0.06, LC[1] + 0.1, LC[2] + 0.1], [1.0, 1.62, 0.4]);

    B.root.rotation.set(0.12, -0.18, 0);
    K.views(B, {
      xray: ['wall', 'membrane', 'cyto'],
      cutaway: { parts: ['wall', 'membrane', 'cyto'], normal: [0, 0, -1], point: [0, 0, 0.0] },
      steps: [
        { caption: 'ينتج الأكسين في القمة النامية والبراعم والأوراق الصغيرة، وينتقل في اتجاه واحد فقط بعيدا عن مكان إنتاجه.', sourcePage: 158, parts: ['tip', 'auxin', 'stem'] },
        { caption: 'تؤدي هرمونات النبات عملها بالارتباط كيميائيا مع مواقع محددة على الغشاء البلازمي تسمى المستقبلات البروتينية.', sourcePage: 158, parts: ['receptor', 'auxin', 'membrane'] },
        { caption: 'يشجع الأكسين تدفق أيونات الهيدروجين بوساطة مضخة الهيدروجين من السيتوبلازم إلى جدار الخلية.', sourcePage: 158, parts: ['pump', 'hplus'] },
        { caption: 'يتكون وسط أكثر حموضة يضعف الوصلات بين ألياف السيليلوز في الجدار.', sourcePage: 158, parts: ['wall', 'hplus'] },
        { caption: 'نتيجة لفقدان أيونات الهيدروجين في السيتوبلازم يدخل الماء إلى الخلايا، فتستطيل الخلية.', sourcePage: 158, parts: ['water', 'cyto'] },
        { caption: 'يوجد القليل من الأكسين في جانب النبات المعرض للضوء، والكثير منه في الجانب البعيد عن مصدر الضوء.', sourcePage: 161, parts: ['light', 'auxin', 'stem'] },
        { caption: 'تستطيل الخلايا على الجانب البعيد من مصدر الضوء، فينحني الساق في اتجاه مصدر الضوء.', sourcePage: 161, parts: ['stem', 'light'] }
      ],
      onStep: i => pumped(i < 0 || i >= 2)
    });
    pumped(true);
  });
})();
