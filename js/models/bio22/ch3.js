/* =====================================================================
 * biology-ksa — js/models/bio22/ch3.js
 * مجسمات الفصل 3 من «الأحياء 2-2» (أجهزة الدوران والتنفس والإخراج)
 *   b22_3_1  القلب النابض (الشكل 3-4، ص 65) ونظام التهيج (الشكل 3-5، ص 66) والدورتان (الشكل 3-6، ص 67)
 *   b22_3_2  الحويصلات الهوائية وتبادل الغازات ومسار الهواء (الشكلان 3-11 ص 73 و3-14 ص 75)
 *   b22_3_3  الكلية والوحدة الكلوية (الشكل 3-16، ص 78)
 * كل اسم وتعليق من نص الكتاب مع صفحته. يحمل كسولا عبر registry.js.
 * في كل مجسم موضوع رئيس يملأ الصفحة، ومشاهد أخرى تحل محله في خطواتها (scenes) أو عند اختيار جزء منها من القائمة.
 * الحركات تحسبها البطاقة الرسومية: دوال إزاحة وتوهج تضاف إلى خامات العدة (hook) بمتغيرات مشتركة.
 * ===================================================================== */
(function () {
  'use strict';
  const D = window.BioModels21.define, U = window.BioModels22, THREE = window.THREE, S3 = window.BioStage3D;
  const LOW = U.LOW, { abs, min, max, sqrt, hypot, sin, cos, exp, PI } = Math;
  const { cl, sst, ell, rc, smin, smax, uni, cut, net, geom, lin, tint, section, quiet, framer, mix, ease } = U;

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
    m.customProgramCacheKey = () => 'ch3' + (o.decl + o.vert + o.normal + o.frag + o.vdecl);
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
      set, home: () => set(first), get now() { return now; }, of: key => { const q = list.find(r => r.g.parent.userData.key === key); return q ? (q.s.indexOf(first) >= 0 ? first : q.s[0]) : first; },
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

  /* =================================================================
   * 3-1 القلب: مقطع جبهي حقيقي بجدران متدرجة السمك (ص 65). الأيمن في يسار الصورة
   * ================================================================= */
  const HEART = (() => {
    /* تجاويف الحجرات */
    const RA0 = uni(0.12, ell(-0.66, 0.34, -0.14, 0.4, 0.44, 0.37), rc([-0.72, 0.6, -0.14], [-0.72, 0.8, -0.15], 0.16, 0.14));
    const RV0 = uni(0.16, rc([-0.36, -0.28, -0.06], [0.3, -1.0, -0.02], 0.3, 0.09), rc([-0.24, -0.2, -0.02], [-0.11, 0.4, 0.02], 0.25, 0.155), rc([-0.62, 0.02, -0.1], [-0.44, -0.24, -0.08], 0.2, 0.2));
    const LA0 = ell(0.56, 0.44, -0.3, 0.42, 0.27, 0.33);
    const LV0 = uni(0.12, rc([0.54, -0.2, -0.13], [0.66, -1.04, -0.08], 0.27, 0.08), rc([0.5, -0.12, -0.14], [0.28, 0.24, -0.13], 0.2, 0.15), rc([0.64, 0.26, -0.24], [0.6, -0.1, -0.17], 0.18, 0.19));
    /* محاور الأوعية: نقاط، نصف قطر التجويف، سمك الجدار */
    const AO = [[0.28, 0.22, -0.13], [0.13, 0.56, -0.16], [-0.06, 0.92, -0.18], [-0.02, 1.24, -0.22], [0.24, 1.4, -0.3], [0.5, 1.24, -0.45], [0.52, 0.8, -0.68], [0.42, 0.2, -0.86], [0.3, -0.7, -0.8], [0.26, -1.42, -0.62]];
    const PT = [[-0.11, 0.4, 0.02], [-0.06, 0.6, 0.11], [0.1, 0.82, 0.13], [0.34, 0.98, 0.02], [0.72, 1.02, -0.14], [1.24, 0.92, -0.24]], PR = [[0.22, 0.92, 0.02], [0.14, 0.97, -0.3], [-0.14, 0.99, -0.52], [-0.66, 0.96, -0.5], [-1.28, 0.9, -0.38]];
    const SV = [[-0.72, 0.72, -0.15], [-0.73, 1.05, -0.17], [-0.7, 1.46, -0.18]], IV = [[-0.7, 0.05, -0.24], [-0.73, -0.45, -0.32], [-0.7, -1.28, -0.34]];
    const PV = [[[0.78, 0.52, -0.38], [1.02, 0.58, -0.44], [1.34, 0.64, -0.44]], [[0.78, 0.34, -0.42], [1.04, 0.3, -0.5], [1.36, 0.24, -0.5]], [[0.36, 0.5, -0.5], [-0.2, 0.58, -0.74], [-0.8, 0.56, -0.72], [-1.32, 0.52, -0.52]], [[0.36, 0.34, -0.5], [-0.24, 0.24, -0.76], [-0.84, 0.18, -0.72], [-1.32, 0.16, -0.52]]];
    const ao = pipe(AO, t => 0.155 - 0.03 * t, 26), pt = pipe(PT, t => 0.158 - 0.045 * t, 14), pr = pipe(PR, 0.108, 12), sv = pipe(SV, 0.14, 5), iv = pipe(IV, 0.15, 6), pv = PV.map(p => pipe(p, 0.072, p.length > 3 ? 9 : 4));
    const br = [[[0.06, 1.36, -0.25], [0.02, 1.62, -0.22]], [[0.24, 1.42, -0.3], [0.27, 1.66, -0.28]]].map(p => rc(p[0], p[1], 0.05, 0.045));
    /* كل الحقول الأولية تحسب مرة واحدة لكل نقطة وتحفظ في Q: التجاويف ثم الأوعية */
    const Q = { x: NaN, y: 0, z: 0 };
    const at = (x, y, z) => {
      if (Q.x === x && Q.y === y && Q.z === z) return Q; Q.x = x; Q.y = y; Q.z = z;
      Q.ra = RA0(x, y, z); Q.rv = RV0(x, y, z); Q.la = LA0(x, y, z); Q.lv = LV0(x, y, z);
      Q.ao = min(ao(x, y, z), y > 1.2 ? min(br[0](x, y, z), br[1](x, y, z)) : 9); Q.pa = min(pt(x, y, z), pr(x, y, z)); Q.sv = sv(x, y, z); Q.iv = iv(x, y, z); Q.pv = min(pv[0](x, y, z), pv[1](x, y, z), pv[2](x, y, z), pv[3](x, y, z)); return Q;
    };
    const RA = (x, y, z) => at(x, y, z).ra, RV = (x, y, z) => at(x, y, z).rv, LA = (x, y, z) => at(x, y, z).la, LV = (x, y, z) => at(x, y, z).lv, AOb = (x, y, z) => at(x, y, z).ao, PA = (x, y, z) => at(x, y, z).pa, svF = (x, y, z) => at(x, y, z).sv, ivF = (x, y, z) => at(x, y, z).iv, PVs = (x, y, z) => at(x, y, z).pv;
    /* الأوعية مجوفة عند جذورها وأطرافها المقطوعة، ومملوءة بالدم بينهما (فلا تظهر ثقوب في الجدار الرقيق) */
    const ends = (x, y, z) => max(x - 1.24, -1.22 - x, y - 1.4 - 0.18 * sst(-0.3, -0.1, x), -1.32 - y);
    const lum = (x, y, z) => { const q = at(x, y, z);
      const m = min(q.ra, q.rv, q.la, q.lv), e = ends(x, y, z), tip = -e - 0.14, a = min(q.ao, q.pa);
      const ap = min(max(a, y - 0.6, -z - 0.36), max(a + 0.034, tip)), vn = min(max(q.pv, abs(x - 0.72) - 0.3), max(min(q.sv, q.iv), -0.12 - y, y - 0.75), max(min(q.sv, q.iv) + 0.034, tip));
      return min(m, ap, vn);
    };
    /* حواجز عضلية دقيقة على جدران البطينين من الداخل */
    const trab = (x, y, z) => LOW ? 0 : 0.016 * sin(x * 19 + 5 * sin(y * 5)) * sin(z * 21 + y * 8) * sst(0, -0.35, y);
    const muscle = (x, y, z) => { const q = at(x, y, z); const a = smin(q.ra - 0.075, q.la - 0.085, 0.14), b = smin(q.rv - 0.105, q.lv - 0.195, 0.2); return smin(a, b, 0.13); };
    const tubes = (x, y, z) => { const q = at(x, y, z); return min(q.ao - 0.05, q.pa - 0.045, q.sv - 0.04, q.iv - 0.04, q.pv - 0.036); };
    const outer = (x, y, z) => smin(muscle(x, y, z), tubes(x, y, z), 0.07);
    /* سطح القطع الأمامي: ينخفض عند الأذين الأيسر وجذر الأبهر ليكشفهما */
    const Z0 = (x, y) => 0.05 - 0.07 * sst(0.3, 0.6, x) - 0.17 * sst(0.1, 0.3, x) * sst(-0.16, 0.1, y);
    const top = x => 0.6 + 0.1 * sst(-0.2, -0.6, x) + 0.02 * sin(x * 4) - 0.06 * sst(0.15, 0.4, x);
    const win = (x, y, z) => smax(Z0(x, y) - z, y - top(x), 0.05);
    const solid = (x, y, z) => { const o = outer(x, y, z); if (o > 0.3) return o; return max(smax(o, -lum(x, y, z) - trab(x, y, z), 0.02), ends(x, y, z)); };
    const f = (x, y, z) => { const s = solid(x, y, z); return s > 0.3 ? s : smax(s, -win(x, y, z), 0.014); };
    /* الجدار الأمامي الكامل (يظهر في الخطوة الأولى قبل فتح القلب) */
    const coverF = (x, y, z) => { const o = outer(x, y, z); return o > 0.3 ? o : max(o - 0.007, win(x, y, z) - 0.035); };
    return { win, coverF, at, RA, RV, LA, LV, AOb, PA, sv: svF, iv: ivF, PVs, lum, muscle, outer, solid, f, Z0, top, AO, PT, PR, SV, IV, PV };
  })();

  const EX3 = { order: ['lv'], axis: [0, 0, 1], gap: 0.03, fixed: ['septum', 'lungBed', 'bodyBed', 'oxy', 'deoxy', 'fibers', 'av'],
    out: { ra: [-1, 0.1, 0], rv: [-0.6, -1, 0.3], la: [1, 0.35, 0], lv: [1, -0.6, 0], tricuspid: [-0.4, -0.2, 1], bicuspid: [0.4, -0.2, 1], pulmValve: [-0.2, 0.3, 1], aorticValve: [0.2, 0.3, 1], aorta: [0.15, 1, 0], pulmArt: [0, 0.6, 1], svc: [-1, 1, 0], ivc: [-1, -1, 0], pulmVein: [0, 0.2, -1], sa: [-0.6, 0.6, 1] } };

  D('b22_3_1', {
    name: 'القلب النابض ودورتا الدم', chapter: 3, lesson: '3-1', sourcePage: 65, explode: EX3,
    alt: 'مجسم لقلب الإنسان مفتوح من الأمام تظهر فيه الحجرات الأربع بجدران متدرجة السمك والصمامات الأربعة وهي تفتح وتغلق مع النبض، ومنظم النبض والعقدة الأذينية البطينية، والأوعية الكبيرة، ثم الدورتان: من القلب إلى الرئتين، ومن القلب إلى الجسم.'
  }, (K, B) => {
    const H = HEART, V = K.V3, sc = scenes(B, 'heart'), CK = { circuits: [0.6, 0, 0.02, 0] }, HS = ['heart', 'whole', 'circuits'];
    const inG = p => sc.add(p, HS, CK);
    /* متغيرات النبض: انقباض الأذينين والبطينين، وانفتاح الصمامات، وموجة التهيج */
    const u = { uA: { value: 0 }, uV: { value: 0 }, uAV: { value: 1 }, uSL: { value: 0 }, uW: { value: -1 }, uWA: { value: 0 }, uS: { value: V(0, 0, 0) } };
    const DECL = 'uniform float uA, uV, uAV, uSL, uW, uWA; uniform vec3 uS;';
    const FIELD = `{ vec3 q = transformed; vec3 a = q - vec3(-0.64,0.36,-0.14), b = q - vec3(0.56,0.44,-0.3);
      transformed -= a * uA * 0.15 * exp(-dot(a,a)*3.2) + b * uA * 0.15 * exp(-dot(b,b)*4.2);
      float t = clamp((0.12 - q.y) / 1.2, 0.0, 1.0), w = smoothstep(0.16, -0.3, q.y); vec3 c = mix(vec3(0.16,0.1,-0.1), vec3(0.62,-0.98,-0.08), t);
      transformed += (c - q) * uV * 0.13 * w; transformed.y += uV * 0.05 * w * t; }`;
    const WAVE = 'totalEmissiveRadiance += vec3(1.0, 0.5, 0.08) * uWA * exp(-pow((distance(vQ, uS) - uW) / 0.13, 2.0));';
    const beat = (o, x) => hook(U.vc(K, Object.assign({ r: 0.46, m: 0.02 }, o || {})), u, Object.assign({ decl: DECL, vert: FIELD, frag: WAVE }, x || {}));

    /* ---- الجدران: سطح واحد متصل يقسم إلى حجرات وأوعية ---- */
    const kR = lin(0x4a62b6), kRd = lin(0x27346e), kL = lin(0xc23434), kLd = lin(0x6e1518), kO = lin(0xa53a38), kOd = lin(0x4a1012), kF = lin(0xe8b878), kC = lin(0xd97f72), kC2 = lin(0xb54d48), kA = lin(0xc9282f), kP = lin(0x2f5cc4), kV = lin(0x3c50a4), kW = lin(0xcf4546), kT = lin(0xe3a093);
    const reg = (x, y, z) => {
      const ra = H.RA(x, y, z) - 0.02, rv = H.RV(x, y, z), la = H.LA(x, y, z) - 0.03, lv = H.LV(x, y, z) - 0.1, m = min(ra, rv, la, lv), ves = min(H.AOb(x, y, z), H.PA(x, y, z), H.sv(x, y, z), H.iv(x, y, z), H.PVs(x, y, z));
      if (H.muscle(x, y, z) > -0.012 && ves < 0.075 || ves < 0.03 && y > 0.3 && m > 0.02) { if (ves === H.AOb(x, y, z)) return 5; if (ves === H.PA(x, y, z)) return 6; if (ves === H.sv(x, y, z)) return 7; if (ves === H.iv(x, y, z)) return 8; return 9; }
      if (y < 0.14 && x > -0.36 + 0.92 * cl((-0.28 - y) / 0.72, 0, 1) * 0.72 + 0.04 && rv < 0.34 && lv < 0.24 && H.RV(x, y, z) + H.LV(x, y, z) < 0.42 + 0.1 * sst(-0.2, 0.1, y) && z > -0.5) return 4;
      return m === ra ? 0 : m === rv ? 1 : m === la ? 2 : 3;
    };
    let shut = false;
    const tone = (C, ao, x, y, z) => {
      const l = H.lum(x, y, z), s = Math.pow(cl(ao * 1.1, 0, 1), 1.2), body = H.muscle(x, y, z), r = min(H.RA(x, y, z), H.RV(x, y, z), H.PA(x, y, z), H.sv(x, y, z), H.iv(x, y, z)), left = r > l + 0.004;
      if (l < 0.022 && !shut) { const rough = 0.12 * sin(x * 31 + 4 * sin(y * 13)) * sin(z * 27 + y * 9); C.copy(left ? kLd : kRd).lerp(left ? kL : kR, cl(0.12 + 0.95 * s + rough, 0, 1)); return; }
      const w = H.win(x, y, z);
      if (abs(w) < 0.02 && body < 0.01 && !shut) { const fb = 0.5 + 0.5 * sin((x * 0.9 + y * 0.5) * 62 + 7 * sin(y * 7 + x * 5)); C.copy(kC).lerp(kC2, 0.75 * fb * fb).lerp(kO, 0.15); return; }
      const k = H.AOb(x, y, z) - 0.055 < 0.01 ? kA : H.PA(x, y, z) - 0.05 < 0.01 ? kP : min(H.sv(x, y, z), H.iv(x, y, z)) - 0.045 < 0.01 ? kV : H.PVs(x, y, z) - 0.04 < 0.01 ? kW : null;
      if (k && body > -0.02) { C.copy(k).multiplyScalar(0.42 + 0.58 * s); if (abs(w) < 0.02 && !shut || max(x - 1.225, -1.205 - x, -1.305 - y) > -0.004) C.lerp(kT, 0.45); if (k === kW && max(x - 1.225, -1.205 - x) > -0.004 && H.PVs(x, y, z) < 0) C.copy(kLd); return; }
      const fb = 0.5 + 0.5 * sin((x * 0.75 - y) * 24 + 3 * sin(x * 6 + z * 5)); C.copy(kOd).lerp(kO, cl(0.1 + 0.95 * s - 0.14 * fb, 0, 1)); const g = sst(0.72, 0.3, ao) * sst(0.4, 0.1, abs(y - 0.08 + 0.25 * x)); C.lerp(kF, 0.7 * g);
    };
    const LO = [-1.3, -1.4, -1.08], HI = [1.32, 1.66, 0.36];
    const W = split(net(H.f, LO, HI, 0.039, tone, 0.13, 1.42), reg, 10);

    const ra = inG(K.part(B, 'ra', 'الأذين الأيمن', 65, 'إحدى حجرتي الجزء العلوي من القلب، تستقبل الدم غير المؤكسج العائد من الجسم.', [-1, 0.2, 0], 0.4));
    const rv = inG(K.part(B, 'rv', 'البطين الأيمن', 65, 'إحدى حجرتي الجزء السفلي من القلب، تضخ الدم غير المؤكسج إلى الرئتين.', [-0.6, -1, 0], 0.4));
    const la = inG(K.part(B, 'la', 'الأذين الأيسر', 65, 'إحدى حجرتي الجزء العلوي من القلب، تستقبل الدم المؤكسج القادم من الرئتين.', [1, 0.4, 0], 0.4));
    const lv = inG(K.part(B, 'lv', 'البطين الأيسر', 65, 'إحدى حجرتي الجزء السفلي من القلب، تضخ الدم المؤكسج إلى سائر الجسم.', [1, -0.6, 0], 0.4));
    const sep = inG(K.part(B, 'septum', 'الجدار العضلي', 65, 'جدار عضلي قوي يفصل الجانب الأيمن من القلب عن الجانب الأيسر، وهو بين الأذينين أقل سمكا منه بين البطينين.', [0, 0, 1], 0.4));
    [ra, rv, la, lv, sep].forEach((g, i) => K.add(g, W[i], beat()));

    /* ---- الصمامات: وريقات بوضعين (مغلق ومفتوح) تمزج بينهما البطاقة الرسومية ---- */
    const frame = (n, up) => { const a = V(n[0], n[1], n[2]).normalize(), b = V().crossVectors(up || V(0, 0, 1), a).normalize(); return [a, b, V().crossVectors(a, b).normalize()]; };
    function leaflets(c, n, fn, cnt, turn) {
      const F = frame(n), nu = K.seg(18), nv = K.seg(10), P = [[], []], I = [], C = [], hi = lin(0xfff1dc), lo = lin(0xd9a07c), k = new THREE.Color();
      for (let q = 0; q < cnt; q++) { const base = P[0].length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const uu = i / nu, v = j / nv; [0, 1].forEach(o => { const r = fn(uu, v, o, q), an = turn + (q + r[1]) * 2 * PI / cnt; const x = cos(an) * r[0], y = sin(an) * r[0]; P[o].push(c[0] + F[1].x * x + F[2].x * y + F[0].x * r[2], c[1] + F[1].y * x + F[2].y * y + F[0].y * r[2], c[2] + F[1].z * x + F[2].z * y + F[0].z * r[2]); }); k.copy(lo).lerp(hi, cl(0.3 + 0.9 * v - 0.25 * abs(2 * uu - 1), 0, 1)); C.push(k.r, k.g, k.b); if (i < nu && j < nv) { const a = base + i * (nv + 1) + j; I.push(a, a + nv + 1, a + 1, a + 1, a + nv + 1, a + nv + 2); } } }
      const op = geom(P[1], null, C, I), g = geom(P[0], null, C, I); g.setAttribute('pB', op.attributes.position); g.setAttribute('nB', op.attributes.normal); return g;
    }
    const valveMat = which => beat({ r: 0.34, double: true, glow: 0x4a2c18 }, { vdecl: 'attribute vec3 pB, nB;', normal: 'objectNormal = mix(objectNormal, nB, ' + which + ');', vert: 'transformed = mix(transformed, pB, ' + which + ');\n' + FIELD, frag: '' });
    const AVf = (R, L) => (a, v, open) => { const e = abs(2 * a - 1), len = L * (1 - 0.68 * Math.pow(e, 3)); return open ? [R * (1 - 0.3 * v * (1 - 0.4 * e)), a, len * v] : [R * (1 - 0.985 * v), a, R * (0.52 * sin(v * PI * 0.62) + 0.1 * sin(PI * v) * (1 - e))]; };
    const SLf = R => (a, v, open) => { const e = abs(2 * a - 1), h0 = R * (0.75 * e * e - 0.25), hT = R * mix(0.55, 0.85, e); if (open) return [R * (1 - 0.14 * sin(v * PI * 0.5)), a, mix(h0, R * 0.95, v)]; const s = 1 - e, f = 0.5 * Math.pow(s, 4), an = a < 0.5 ? f : 1 - f, q = sst(0, 1, v); return [mix(R, R * e, q), mix(a, an, q), mix(h0, hT, v) - 0.42 * R * sin(PI * v) * s]; };
    const ring = (c, n, R, r) => { const g = new THREE.TorusGeometry(R, r, 6, K.seg(34)), F = frame(n); g.applyMatrix4(new THREE.Matrix4().makeBasis(F[1], F[2], F[0]).setPosition(c[0], c[1], c[2])); return tint(g, C => C.setRGB(0.62, 0.42, 0.3)); };
    const valve = (p, c, n, R, fn, cnt, turn, which) => { const g = leaflets(c, n, fn, cnt, turn); K.add(p, g, valveMat(which)); if (cnt < 3 || which === 'uAV') K.add(p, ring(c, n, R, 0.016), beat({ r: 0.4 })); };
    const tr = inG(K.part(B, 'tricuspid', 'الصمام الثلاثي الشرفات', 65, 'يفصل الأذين الأيمن عن البطين الأيمن، ويحافظ على جريان الدم في اتجاه واحد.', [-0.4, 0, 1], 0.4));
    valve(tr, [-0.55, -0.1, -0.09], [0.55, -0.83, 0.05], 0.205, AVf(0.205, 0.27), 3, 0.5, 'uAV');
    const bi = inG(K.part(B, 'bicuspid', 'الصمام الثنائي الشرفات', 65, 'يفصل الأذين الأيسر عن البطين الأيسر، ويحافظ على جريان الدم في اتجاه واحد.', [0.4, 0, 1], 0.4));
    valve(bi, [0.63, 0.1, -0.2], [-0.05, -1, 0.12], 0.19, AVf(0.19, 0.28), 2, 0.15, 'uAV');
    const pvv = inG(K.part(B, 'pulmValve', 'الصمام الرئوي', 65, 'يوجد بين البطين الأيمن والشريان الرئوي الذي ينقل الدم بعيدا عن القلب.', [0, 0.3, 1], 0.4));
    valve(pvv, [-0.11, 0.38, 0.02], [0.14, 0.98, 0.14], 0.155, SLf(0.155), 3, 0.52, 'uSL');
    const avv = inG(K.part(B, 'aorticValve', 'الصمام الأبهري', 65, 'يوجد بين البطين الأيسر والشريان الأبهر، ويظهر في الشكل 3-4 وهو مغلق.', [0.2, 0.3, 1], 0.4));
    valve(avv, [0.27, 0.23, -0.13], [-0.38, 0.92, 0], 0.15, SLf(0.15), 3, 0.52, 'uSL');

    /* ---- الأوعية الكبيرة ---- */
    const ao = inG(K.part(B, 'aorta', 'الشريان الأبهر (الأورطي)', 67, 'الشريان الأكبر في الجسم، يضخ البطين الأيسر الدم المؤكسج إليه فيندفع إلى الشعيرات الدموية في أنحاء الجسم كافة.', [0, 1, 0], 0.4));
    const pa = inG(K.part(B, 'pulmArt', 'الشريان الرئوي', 67, 'يحمل الدم غير المؤكسج من البطين الأيمن إلى الرئتين، وله فرعان أيمن وأيسر.', [0, 0.6, 1], 0.4));
    const svc = inG(K.part(B, 'svc', 'الوريد الأجوف العلوي', 65, 'يعود عبره الدم غير المؤكسج من الجسم إلى الأذين الأيمن.', [-1, 1, 0], 0.4));
    const ivc = inG(K.part(B, 'ivc', 'الوريد الأجوف السفلي', 65, 'يعود عبره الدم غير المؤكسج من الجسم إلى الأذين الأيمن.', [-1, -1, 0], 0.4));
    const pvn = inG(K.part(B, 'pulmVein', 'الوريد الرئوي', 65, 'ينقل الدم المؤكسج من الرئتين إلى القلب، وهي الحالة الوحيدة التي ينقل فيها الوريد دما مؤكسجا.', [0, 0.2, -1], 0.4));
    [ao, pa, svc, ivc, pvn].forEach((g, i) => K.add(g, W[5 + i], beat({ r: 0.4 })));

    /* ---- نظام التهيج: العقدتان والألياف ---- */
    const Z = (x, y) => [x, y, H.Z0(x, y) + 0.012], back = (x, y) => { let z = -0.12; while (z > -0.6 && H.RA(x, y, z) < -0.004) z -= 0.01; return [x, y, z + 0.012]; };
    /* نقطة في منتصف سمك الجدار: تنزاح حتى تبعد مقدارا معلوما عن تجويف البطين */
    const inWall = (x, y, F, want) => { for (let i = 0; i < 9; i++) { const z = H.Z0(x, y), d = F(x, y, z) - want, gx = F(x + 0.01, y, z) - F(x - 0.01, y, z), gy = F(x, y + 0.01, z) - F(x, y - 0.01, z), l = hypot(gx, gy) || 1; x -= gx / l * d * 0.8; y -= gy / l * d * 0.8; } return Z(x, y); };
    const wR = (x, y) => inWall(x, y, H.RV, 0.05), wL = (x, y) => inWall(x, y, H.LV, 0.1);
    const SA = [-1.005, 0.56, 0.05], AVN = Z(0.13, 0.06);
    const nerve = o => beat(Object.assign({ r: 0.3, glow: 0xffb020 }, o || {}), { frag: 'totalEmissiveRadiance += vec3(1.0, 0.62, 0.1) * (0.12 + 1.6 * uWA * exp(-pow((distance(vQ, uS) - uW) / 0.16, 2.0)));' });
    /* عقدة مكتلة ملساء (مجسم كروي مزاح الرؤوس، بلا درزات) */
    const node = (p, r) => { const g = new THREE.SphereGeometry(1, LOW ? 16 : 26, LOW ? 10 : 18), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = 1 + 0.09 * sin(x * 6 + y * 4) * sin(y * 7 - z * 5); a.setXYZ(i, p[0] + x * r[0] * k, p[1] + y * r[1] * k, p[2] + z * r[2] * k); } g.computeVertexNormals(); return tint(g, (C, o, x, y, z) => C.copy(lin(0xf7c948)).lerp(lin(0xc98a14), 0.25 + 0.25 * sin(x * 90) * sin(y * 80 + z * 60))); };
    const wire = (pts, r, f) => tint(U.tubeGeo(K, pts, r, f, pts.length * 7, 7), C => C.copy(lin(0xf7c948)));
    const sa = inG(K.part(B, 'sa', 'منظم النبض (العقدة الجيبية الأذينية)', 66, 'مجموعة من الخلايا تقع عند الأذين الأيمن وترسل إشارات تجبر عضلات القلب على الانقباض، وتضبط سرعة القلب بحسب حاجة الجسم إلى الأكسجين.', [-0.6, 0.6, 1], 0.4));
    K.add(sa, node(SA, [0.055, 0.1, 0.055]), nerve());
    const av = inG(K.part(B, 'av', 'العقدة الأذينية البطينية', 66, 'منطقة من القلب تنتقل إليها الإشارة من العقدة الجيبية الأذينية، ثم تنقلها عبر الألياف إلى البطينين.', [0, 0.4, 1], 0.4));
    K.add(av, node(AVN, [0.055, 0.07, 0.045]), nerve());
    const fib = inG(K.part(B, 'fibers', 'الألياف القابلة للتهيج', 66, 'تنتقل الإشارة عبرها مسببة انقباض البطينين.', [0, 0, 1], 0.4));
    K.add(fib, U.merge([
      wire([SA, [-0.99, 0.42, -0.02], back(-0.86, 0.3), back(-0.66, 0.26), back(-0.46, 0.2), [-0.24, 0.12, -0.3], [0, 0.06, -0.14], AVN], 0.013),
      wire([[-0.98, 0.64, 0], back(-0.8, 0.52), back(-0.6, 0.5), back(-0.42, 0.42)], 0.011, t => 1 - 0.5 * t),
      wire([AVN, Z(0.15, -0.08), Z(0.18, -0.2)], 0.019),
      wire([Z(0.18, -0.2), Z(0.2, -0.45), Z(0.32, -0.8), wR(0.4, -1.09), wR(0.24, -1.13), wR(0.02, -0.97), wR(-0.2, -0.78), wR(-0.44, -0.56), wR(-0.6, -0.4)], 0.015, t => 1 - 0.45 * t),
      wire([Z(0.18, -0.2), Z(0.27, -0.42), Z(0.42, -0.78), wL(0.52, -1.08), wL(0.66, -1.2), wL(0.8, -1.08), wL(0.9, -0.72), wL(0.92, -0.42), wL(0.9, -0.16)], 0.016, t => 1 - 0.45 * t),
      ...[[0.88, -0.8], [0.92, -0.5]].map(q => { const a = wL(q[0], q[1]), b = inWall(q[0], q[1] + 0.13, H.LV, 0.045); return wire([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.01, max(a[2], b[2])], b], 0.009, t => 1 - 0.4 * t); })]), nerve());

    /* ---- القلب كاملا قبل فتحه، والشريان التاجي على سطحه ---- */
    shut = true; const cov = split(net(H.coverF, [-1.2, -1.35, -0.2], [1.2, 0.82, 0.55], 0.042, tone, 0.13, 1.5), reg, 10); shut = false;
    [ra, rv, la, lv, sep, ao, pa].forEach((g, i) => { if (cov[i].index.count) K.add(sc.add(g.parent, ['whole']), cov[i], beat()); }); cov.slice(7).forEach(g => g.dispose());
    const front = (x, y) => { let z = 0.6; while (z > -0.3 && H.outer(x, y, z) > 0) z -= 0.012; return [x, y, z + 0.004]; };
    const cor = sc.add(K.part(B, 'coronary', 'الشريان التاجي', 62, 'أحد مكتشفات ابن النفيس الذي وصف الشريان التاجي والدورة الدموية الصغرى.', [0, 0, 1], 0.4), ['whole']);
    const redW = (p, r, f) => tint(U.tubeGeo(K, p.map(q => front(q[0], q[1])), r, f, p.length * 8, 7), C => C.copy(lin(0xe0303a)));
    K.add(cor, U.merge([redW([[0.02, 0.34], [-0.14, 0.24], [-0.34, 0.16], [-0.5, 0.0], [-0.6, -0.2], [-0.56, -0.42]], 0.026, t => 1 - 0.4 * t), redW([[-0.45, 0.06], [-0.3, -0.16], [-0.2, -0.4], [-0.12, -0.62]], 0.017, t => 1 - 0.5 * t), redW([[0.2, 0.34], [0.2, 0.12], [0.24, -0.2], [0.34, -0.55], [0.48, -0.88], [0.62, -1.16]], 0.027, t => 1 - 0.45 * t), redW([[0.22, 0.02], [0.44, -0.18], [0.62, -0.46], [0.74, -0.74]], 0.018, t => 1 - 0.5 * t), redW([[0.26, -0.28], [0.1, -0.46], [0.06, -0.72]], 0.014, t => 1 - 0.5 * t), redW([[0.2, 0.22], [0.42, 0.2], [0.68, 0.14], [0.88, 0.04]], 0.022, t => 1 - 0.4 * t), redW([[0.62, 0.15], [0.76, -0.12], [0.88, -0.42]], 0.015, t => 1 - 0.5 * t)]), beat({ r: 0.35 }));

    /* ---- وجه القطع الداخلي في وضع المقطع: يكشف الأبهر من جذره إلى قوسه ---- */
    const ZC = -0.17, capT = (C, ao, x, y) => { const z = ZC, m = H.muscle(x, y, z), a = H.AOb(x, y, z), p = H.PA(x, y, z), v = min(H.sv(x, y, z), H.iv(x, y, z)), q = H.PVs(x, y, z), n = min(a, p, v, q); const fb = 0.5 + 0.5 * sin((x * 0.9 + y * 0.5) * 62 + 7 * sin(y * 7 + x * 5)); C.copy(kC).lerp(kC2, 0.75 * fb * fb); if (m > -0.05 || n < 0) C.lerp(kT, sst(0.07, 0.05, n)).lerp(n === a || n === q ? kL : kR, sst(0.022, -0.004, n)); };
    const cap = split(tint(section((x, y, z) => H.f(x, y, z) + 0.008, LO, HI, ZC - 0.004, 0.034, 0.05, 0xffffff, 0xffffff, 0xffffff), capT), reg, 10);
    [ra, rv, la, lv, sep, ao, pa, svc, ivc, pvn].forEach((g, i) => { if (cap[i].index.count) K.add(g, cap[i], beat({ double: true })); else cap[i].dispose(); });

    /* ---- الدورتان: سرير شعيرات في كل رئة وفي الجسم يتدرج لونه بين المؤكسج وغير المؤكسج ---- */
    const X = p => [p[0] * 0.6, p[1] * 0.6 + 0.02, p[2] * 0.6], cO = lin(0xe03038), cD = lin(0x3a63d0), cM = lin(0x9a4a90);
    const tubeC = (pts, r, f, n, m, a, b) => { const g = U.tubeGeo(K, pts, r, f, n, m), ring = K.seg(m) + 1; return tint(g, (C, t) => { const q = sst(0.32, 0.68, t); C.copy(a).lerp(cM, min(1, q * 2)).lerp(b, max(0, q * 2 - 1)); }, (x, y, z, i) => floorT(i, ring, g)); };
    const floorT = (i, ring, g) => Math.floor(i / ring) / (g.attributes.position.count / ring - 1);
    const R = K.rng(7);
    /* شبكة شعيرات: صفوف متموجة بين شجرة شريانية وشجرة وريدية، تصل بينها وصلات عرضية */
    const web = (A, h1, h2, E, at, rows, cols, a, b, r) => {
      const N = [], g = []; for (let i = 0; i < rows; i++) { N.push([]); for (let c = 0; c < cols; c++) N[i].push(at((c + 0.5 * (R() - 0.5)) / (cols - 1), (i + 0.42 * (R() - 0.5)) / (rows - 1), R)); }
      const wd = t => 0.4 + 0.75 * Math.pow(abs(2 * t - 1), 3);
      N.forEach(n => g.push(tubeC([A, h1, ...n, h2, E], r, wd, 30, 6, a, b)));
      const cc = c => { const q = sst(0.32, 0.68, (c + 2) / (cols + 3)), C = new THREE.Color(); C.copy(a).lerp(cM, min(1, q * 2)).lerp(b, max(0, q * 2 - 1)); return C; };
      for (let i = 0; i + 1 < rows; i++) for (let c = (i % 2); c < cols; c += 1) { if (R() < 0.25) continue; const p = N[i][c], q = N[i + 1][min(cols - 1, c + (R() < 0.5 ? 0 : 1))], k = cc(c + 0.5); g.push(tint(U.tubeGeo(K, [p, [(p[0] + q[0]) / 2 + 0.03 * (R() - 0.5), (p[1] + q[1]) / 2 + 0.03 * (R() - 0.5), (p[2] + q[2]) / 2 + 0.03], q], r * 0.36, null, 7, 6), C => C.copy(k))); }
      return g;
    };
    const lungF = s => { const f = cut(0.12, uni(0.2, ell(1.34, 0.12, -0.12, 0.42, 0.62, 0.34), ell(1.24, 0.7, -0.12, 0.3, 0.5, 0.28)), ell(0.76, -0.12, 0.1, 0.28, 0.42, 0.34)); return (x, y, z) => f(s * x, y, z); };
    const lb = sc.add(K.part(B, 'lungBed', 'أوعية دموية في الرئتين', 67, 'يتدفق الدم عبر الشعيرات الدموية القريبة الملامسة للهواء الداخل إلى الرئتين، فينتقل الأكسجين بالانتشار البسيط إلى الدم، وينتشر ثاني أكسيد الكربون في الاتجاه المعاكس.', [0, 1, 0], 0.4), ['circuits']);
    const lg = []; [1, -1].forEach(s => {
      const A = X(s > 0 ? [1.2, 0.93, -0.24] : [-1.2, 0.91, -0.39]);
      /* الشريان يدخل من الأعلى والأوردة تخرج من الأسفل */
      lg.push(...web(A, [s * 1.0, 0.72, -0.1], [s * 1.02, -0.02, -0.1], X(PVend(s, 1)), (c, i, q) => { const y = 1.0 - 1.34 * c, w = 0.14 + 0.2 * sin(PI * cl(0.12 + 0.7 * c, 0, 1)); return [s * (1.27 + 0.06 * c + (i * 2 - 1) * w) + 0.05 * (q() - 0.5), y + 0.12 * (q() - 0.5), -0.12 + 0.17 * sin(i * 17 + c * 4) + 0.05 * (q() - 0.5)]; }, 9, 7, cD, cO, 0.04));
      lg.push(tubeC([[s * 1.06, 0.1, -0.1], [s * 0.92, 0.26, -0.22], X(PVend(s, 0))], 0.036, null, 12, 7, cO, cO));
    });
    function PVend(s, k) { return s > 0 ? (k ? [1.22, 0.27, -0.5] : [1.22, 0.62, -0.44]) : (k ? [-1.2, 0.165, -0.57] : [-1.2, 0.53, -0.57]); }
    K.add(lb, U.merge(lg), U.vc(K, { r: 0.38 }));
    const lgE = [1, -1].map(s => net(lungF(s), [s > 0 ? 0.8 : -1.86, -0.6, -0.55], [s > 0 ? 1.86 : -0.8, 1.32, 0.32], 0.07, C => C.copy(lin(0xf4a6b4)), 0.1, 1.5));
    K.add(lb, U.merge(lgE), U.vc(K, { op: 0.3, r: 0.5, glow: 0x8a3a4a })).userData.noOcclude = true;
    const bb = sc.add(K.part(B, 'bodyBed', 'أوعية دموية في الجسم', 67, 'تتصل الشعيرات الدموية مباشرة بخلايا الجسم، فينطلق الأكسجين من الدم إلى الخلايا وينتقل ثاني أكسيد الكربون من الخلايا إلى الدم بالانتشار البسيط.', [0, -1, 0], 0.4), ['circuits']);
    const bg = [], Ad = X([0.26, -1.3, -0.65]), Ei = X([-0.7, -1.24, -0.34]);
    bg.push(...web(Ad, [0.5, -1.0, -0.2], [-0.66, -1.0, -0.14], Ei, (c, i, q) => [0.86 - 1.72 * c + 0.06 * (q() - 0.5), -1.08 - 0.5 * i * sin(PI * (0.16 + 0.68 * c)) - 0.1 * sin(PI * c) + 0.07 * (q() - 0.5), -0.1 + 0.2 * sin(i * 9 + c * 6)], 8, 8, cO, cD, 0.038));
    const Au = X([0.27, 1.62, -0.28]), Eu = X([-0.7, 1.42, -0.18]);
    bg.push(...web(Au, [0.4, 1.22, -0.12], [-0.56, 1.22, -0.1], Eu, (c, i) => [0.5 - 1.1 * c, 1.24 + 0.34 * i * sin(PI * (0.2 + 0.62 * c)) + 0.08 * sin(PI * c), -0.1 + 0.16 * sin(i * 8 + c * 6)], 6, 6, cO, cD, 0.034));
    K.add(bb, U.merge(bg), U.vc(K, { r: 0.38 }));

    /* ---- خلايا الدم: دفعتان تتناوبان، تتحرك كل دفعة مرحلة في كل طور من النبضة ---- */
    const oxyP = K.part(B, 'oxy', 'الدم المؤكسج', 65, 'يضخه القلب إلى سائر الجسم، ولونه أحمر فاتح.', [0, 0, 1], 0.4), deoP = K.part(B, 'deoxy', 'الدم غير المؤكسج', 65, 'يضخه القلب إلى الرئتين، وتركيز الأكسجين فيه منخفض ولونه أحمر داكن.', [0, 0, 1], 0.4);
    /* نقاط المسار ومراحلها: وريد ← أذين ← بطين ← شريان */
    const A0 = [-0.64, 0.34, -0.06], V0 = [-0.12, -0.55, 0.0], L0 = [0.6, 0.42, -0.2], M0 = [0.64, -0.55, -0.08];
    const pth = (p, m) => ({ c: curve(p), m: m.map(i => i / (p.length - 1)) });
    const DP = [pth([[-0.7, 1.5, -0.18], [-0.72, 0.85, -0.15], A0, [-0.55, -0.08, -0.07], V0, [-0.16, 0.0, 0.0], [-0.1, 0.42, 0.04], [0.02, 0.72, 0.12], [0.4, 0.98, 0], [1.3, 0.92, -0.24]], [0, 2, 4, 9]), pth([[-0.7, -1.3, -0.34], [-0.72, -0.3, -0.3], [-0.68, 0.2, -0.14], [-0.55, -0.08, -0.07], V0, [-0.16, 0.0, 0.0], [-0.1, 0.42, 0.04], [0.1, 0.84, 0.1], [-0.1, 0.98, -0.5], [-1.3, 0.9, -0.38]], [0, 2, 4, 9])];
    const OP = [pth([[1.36, 0.62, -0.44], [0.95, 0.56, -0.4], L0, [0.63, 0.1, -0.17], M0, [0.46, -0.1, -0.1], [0.28, 0.24, -0.12], [0.1, 0.6, -0.12], [-0.06, 0.95, -0.14], [0.22, 1.42, -0.28], [0.26, 1.72, -0.28]], [0, 2, 4, 10]), pth([[1.38, 0.26, -0.5], [0.95, 0.36, -0.42], L0, [0.63, 0.1, -0.17], M0, [0.46, -0.1, -0.1], [0.28, 0.24, -0.12], [0.1, 0.6, -0.12], [-0.06, 0.95, -0.14], [0.22, 1.4, -0.28], [0.52, 1.1, -0.5]], [0, 2, 4, 10])];
    const nC = LOW ? 16 : 28, geo = rbc(K), mk = (p, list, col) => { const m = U.MM(K, col, { flatBump: true, r: 0.32, ei: 0.12 }), im = K.inst(p, geo, m, list); im.userData.noOcclude = true; im.frustumCulled = false; return im; };
    const zero = Array.from({ length: nC }, () => ({ p: [0, 0, 0], s: 0.04 }));
    const gO = sc.add(oxyP, ['heart']), gD = sc.add(deoP, ['heart']), gO2 = sc.add(oxyP, ['circuits']), gD2 = sc.add(deoP, ['circuits']);
    const iO = mk(gO, zero, 0xff3b3b), iD = mk(gD, zero, 0x8a1f3c), seed = Array.from({ length: nC }, () => [R() - 0.5, R() * 6.28, R(), R() * 6.28]), pt = V(0, 0, 0);
    const swim = (im, P, tau, t) => { for (let i = 0; i < nC; i++) {
      const q = seed[i], w = P[i % 2], a = (((tau + (i >> 1) % 2 + 0.1 * (q[2] - 0.5)) % 2) + 2) % 2, m = w.m; let s;
      if (a < 0.72) s = mix(m[0], m[1], sst(0.12, 0.7, a)); else if (a < 1.28) s = mix(m[1], m[2], sst(0.72, 1.2, a)); else s = mix(m[2], m[3], a < 1.62 ? 0.5 * sst(1.28, 1.62, a) : 0.5 + 0.5 * (a - 1.62) / 0.38);
      s = cl(s + q[0] * 0.075, 0, 1); w.c.getPoint(s, pt); const big = 0.3 + 0.7 * sst(0.12, 0.05, min(abs(s - m[1]), abs(s - m[2]))), rr = 0.06 + 0.1 * q[2] * big, f = sst(0, 0.06, s) * sst(1, 0.94, s);
      U.setInst(im, i, [pt.x + rr * cos(q[1]), pt.y + rr * sin(q[1]), pt.z + 0.05 * sin(q[3])], [q[1] + t * 0.8, q[3] + t * 0.6, q[1]], 0.045 * f); } };
    /* مساراهما في الدورتين */
    const CD = [[Ei, X([-0.7, -0.45, -0.3])], [Eu, X([-0.72, 0.85, -0.15])]].map((q, i) => curve([i ? [0, 1.4, 0.03] : [-0.1, -1.34, 0.04], i ? [-0.5, 1.24, -0.02] : [-0.66, -1.08, 0.03], q[0], q[1], X(A0), X([-0.55, -0.08, 0]), X(V0), X([-0.11, 0.4, 0.1]), X([0.1, 0.84, 0.3]), ...(i ? [X([0.6, 1.02, 0.1]), X([1.2, 0.93, -0.1]), [1.05, 0.72, 0.05], [1.34, 0.5, 0.1]] : [X([-0.3, 1, -0.2]), X([-1.2, 0.91, -0.25]), [-1.05, 0.72, 0.05], [-1.34, 0.5, 0.1]])]));
    const CO = [1, -1].map(s => curve([[s * 1.36, 0.4, 0.1], [s * 1.1, 0.14, 0.02], X(PVend(s, 0)), ...(s > 0 ? [] : [X([-0.4, 0.55, -0.6])]), X(L0), X([0.63, 0.1, 0]), X(M0), X([0.28, 0.24, 0.02]), X([-0.06, 0.95, 0.05]), X([0.2, 1.42, -0.05]), ...(s > 0 ? [X([0.27, 1.65, -0.1]), [0.4, 1.24, 0], [0.05, 1.4, 0.03]] : [X([0.52, 1.1, -0.4]), X([0.42, 0.2, -0.8]), X([0.27, -1.3, -0.5]), [0.5, -1.1, 0.03], [0, -1.34, 0.04]])]));
    const nK = LOW ? 14 : 24, z2 = Array.from({ length: nK }, () => ({ p: [0, 0, 0], s: 0.03 })), jO = mk(gO2, z2, 0xff3b3b), jD = mk(gD2, z2, 0x8a1f3c);
    const tour = (im, P, tau, t) => { for (let i = 0; i < nK; i++) { const w = P[i % 2], n = Math.ceil(nK / 2), s = (((i >> 1) + tau * 0.42 + 0.12 * sin(2 * PI * tau)) / n) % 1; w.getPoint(s, pt); U.setInst(im, i, [pt.x, pt.y, pt.z + 0.03], [i + t * 0.8, i * 2 + t * 0.5, i], 0.042 * sst(0, 0.05, s) * sst(1, 0.95, s)); } };

    /* ---- التسميات ---- */
    const T = (g, t, a, p) => tag(K, g, t, a, p);
    T(ra, 'الأذين الأيمن', [-0.55, 0.42, -0.42], [-1.9, 0.5, 0.5]); T(rv, 'البطين الأيمن', [-0.2, -0.62, -0.28], [-1.8, -0.7, 0.5]);
    T(la, 'الأذين الأيسر', [0.72, 0.4, -0.5], [1.9, 0.4, 0.5]); T(lv, 'البطين الأيسر', [0.6, -0.6, -0.3], [1.9, -0.7, 0.5]);
    T(sep, 'الجدار العضلي', Z(0.22, -0.42), [0.2, -1.8, 1]);
    T(tr, 'الصمام الثلاثي الشرفات', [-0.5, -0.2, 0.08], [-1.9, 0, 0.6]); T(bi, 'الصمام الثنائي الشرفات', [0.66, 0.02, -0.03], [1.9, 0, 0.6]);
    T(ao, 'الشريان الأبهر', [0.1, 1.46, -0.1], [0.6, 2.2, 0.5]); T(pa, 'الشريان الرئوي', [0.8, 1.05, 0], [1.9, 1.3, 0.5]);
    T(sa, 'منظم النبض', [SA[0], SA[1], 0.1], [-2, 1, 0.5]);
    T(av, 'العقدة الأذينية البطينية', [AVN[0], AVN[1], AVN[2] + 0.04], [1.6, 0.4, 1]); T(fib, 'الألياف القابلة للتهيج', wR(0.24, -1.13), [0.6, -1.9, 1]);
    T(pvv, 'الصمام الرئوي', [-0.13, 0.42, 0.1], [-1.8, 1.1, 0.8]); T(avv, 'الصمام الأبهري', [0.27, 0.23, 0], [1.8, 1, 0.8]);
    T(svc, 'الوريد الأجوف العلوي', [-0.72, 1.2, 0.02], [-1.8, 1.4, 0.4]); T(ivc, 'الوريد الأجوف السفلي', [-0.72, -1.05, -0.15], [-1.8, -1.2, 0.4]); T(pvn, 'الوريد الرئوي', [1.16, 0.3, -0.42], [2, 0.7, 0.2]);
    T(lb, 'أوعية دموية في الرئتين', [1.55, 0.35, 0.1], [2.2, 0.9, 0.4]); T(bb, 'أوعية دموية في الجسم', [0.3, -1.35, 0.1], [1.8, -1.3, 0.4]); T(cor, 'الشريان التاجي', front(0.3, -0.42), [1.9, -0.2, 0.6]);

    /* ================= النبضة والخطوات ================= */
    B.root.rotation.set(0.06, 0.12, 0);
    const fr = framer(B); let step = -1, tau = 0, last = null, S1 = V(SA[0], SA[1], SA[2]), S2 = V(AVN[0], AVN[1], AVN[2]);
    const VIEW = { 3: [[0.02, 0.08, 0], 1.45], 6: [[-0.25, 0.1, 0], 1.55], 7: [[0.15, -0.35, 0], 1.45] };
    const pose = (tt, t) => {
      const f = ((tt % 1) + 1) % 1, bump = (a, b, c, d) => sst(a, b, f) * sst(d, c, f);
      u.uA.value = bump(-0.02, 0.09, 0.14, 0.25); u.uV.value = bump(0.29, 0.39, 0.52, 0.68);
      u.uAV.value = 1 - bump(0.25, 0.3, 0.66, 0.74); u.uSL.value = bump(0.32, 0.38, 0.56, 0.62);
      const el = step === 6 || step === 7, g = f > 0.85 ? f - 1 : f; if (step === 7 || g > 0.17 && step !== 6) { u.uS.value.copy(S2); u.uW.value = (g - 0.17) * 6.2; } else { u.uS.value.copy(S1); u.uW.value = (g + 0.12) * 5.4; } u.uWA.value = el ? 0.75 : 0.16;
      if (sc.now === 'heart' || sc.now === 'whole') { swim(iD, DP, tt, t); swim(iO, OP, tt, t); } else { tour(jD, CD, tt, t); tour(jO, CO, tt, t); }
    };
    /* في خطوتي المرحلتين يطول الطور المشروح ويقصر الآخر */
    const warp = q => { const n = Math.floor(q), x = q - n; return step === 4 ? n + (x < 0.72 ? -0.34 + 0.62 * x / 0.72 : 0.28 + 0.38 * (x - 0.72) / 0.28) : step === 5 ? n + (x < 0.7 ? 0.26 + 0.42 * x / 0.7 : 0.68 + 0.58 * (x - 0.7) / 0.3) : q; };
    const RATE = { 3: 0.5, 4: 0.33, 5: 0.33, 6: 0.36, 7: 0.36 };
    const still = { 4: 0.1, 5: 0.45, 6: 0.02, 7: 0.34 };
    const go = (i, act) => {
      const m = MAP[i], a = !m && act && act !== 'all' ? sc.of(act) : 'heart'; sc.set(m ? m : a); step = i;
      /* تسميات العرض العام ثماني فقط، ولكل خطوة تسمياتها */
      const names = i < 0 ? ['ra', 'rv', 'la', 'lv', 'tricuspid', 'bicuspid', 'aorta', 'sa'] : i === 0 ? ['aorta', 'pulmArt', 'svc', 'ivc', 'coronary', 'pulmVein'] : i === 1 ? ['ra', 'rv', 'la', 'lv'] : i === 2 ? ['septum', 'rv', 'lv'] : i === 3 ? ['tricuspid', 'bicuspid', 'pulmValve', 'aorticValve'] : i === 4 ? ['ra', 'la', 'rv', 'lv', 'tricuspid', 'bicuspid'] : i === 5 ? ['rv', 'lv', 'pulmValve', 'aorticValve', 'aorta', 'pulmArt'] : i === 6 ? ['sa', 'ra', 'la'] : i === 7 ? ['av', 'fibers', 'rv', 'lv'] : i === 8 ? ['lungBed', 'pulmArt', 'pulmVein'] : i === 9 ? ['bodyBed', 'aorta', 'svc', 'ivc'] : null;
      B.parts.forEach(p => { const k = p.userData.key; p.userData.mute = !!names && names.indexOf(k) < 0 && !(i < 0 && k === act); });
      sc.mute(i > 0 ? B.root.userData.views.steps[i] : null); const v = VIEW[i] || (LOW && i < 8 ? [[0, 0.1, -0.1], 1.62] : null); fr.go(v ? v[0] : null, v ? v[1] : 0); if (!B.upd || last === null) pose(still[i] === undefined ? 0.1 : still[i], 1);
    };
    const MAP = { 0: 'whole', 8: 'circuits', 9: 'circuits' };
    K.idle(B, t => { const dt = last === null ? 0 : cl(t - last, 0, 0.1); last = t; tau += dt * (RATE[step] || 0.72); pose(warp(tau), t); fr.tick(t); });
    B.root.userData.onActive = k => { if (step < 0) go(-1, k); };
    const WALL = ['ra', 'rv', 'la', 'lv', 'septum', 'svc', 'ivc', 'aorta', 'pulmArt', 'pulmVein'];
    K.views(B, {
      xray: ['ra', 'rv', 'la', 'lv', 'septum', 'aorta', 'pulmArt'],
      cutaway: { parts: ['ra', 'rv', 'la', 'lv', 'septum', 'aorta', 'pulmArt', 'svc', 'ivc', 'pulmVein'], normal: [0, 0, -1], point: [0, 0, ZC] },
      steps: [
        { caption: 'القلب عضو عضلي بحجم قبضة اليد، يوجد في منتصف الصدر، ويضخ الدم المؤكسج إلى سائر الجسم، ويضخ الدم غير المؤكسج إلى الرئتين في الوقت نفسه.', sourcePage: 65, parts: ['ra', 'rv', 'la', 'lv', 'septum', 'aorta', 'pulmArt', 'svc', 'ivc', 'pulmVein', 'coronary'], show: ['coronary'] },
        { caption: 'يقسم القلب إلى أربع حجرات: الأذينان الأيمن والأيسر في الجزء العلوي يستقبلان الدم العائد إلى القلب، والبطينان الأيمن والأيسر في الجزء السفلي يضخان الدم بعيدا عنه.', sourcePage: 65, parts: ['ra', 'la', 'rv', 'lv', 'oxy', 'deoxy'] },
        { caption: 'يفصل الجانب الأيمن من القلب عن الجانب الأيسر جدار عضلي قوي، وهو بين الأذينين أقل سمكا منه بين البطينين لصغر حجم العمل الذي يؤديه الأذينان.', sourcePage: 65, parts: ['septum', 'rv', 'lv'] },
        { caption: 'تفصل الصمامات الأذينين عن البطينين، وتوجد أيضا بين كل بطين والأوعية الدموية الكبيرة، وتحافظ على جريان الدم في اتجاه واحد.', sourcePage: 65, parts: ['tricuspid', 'bicuspid', 'pulmValve', 'aorticValve', ...WALL] },
        { caption: 'المرحلة الأولى من عمل القلب: يمتلئ الأذينان بالدم، وينقبضان بعد ذلك ليمتلئ البطينان بالدم.', sourcePage: 66, parts: ['ra', 'la', 'tricuspid', 'bicuspid', 'oxy', 'deoxy', 'rv', 'lv', 'septum'] },
        { caption: 'المرحلة الثانية: ينقبض البطينان، ويضخ الدم خارج القلب إلى الرئتين وإلى سائر الجسم.', sourcePage: 66, parts: ['rv', 'lv', 'septum', 'pulmValve', 'aorticValve', 'aorta', 'pulmArt', 'oxy', 'deoxy'] },
        { caption: 'منظم النبض مجموعة من الخلايا تقع عند الأذين الأيمن، ترسل إشارات تجبر عضلات القلب على الانقباض، فتسبب انقباض الأذينين.', sourcePage: 66, parts: ['sa', 'fibers', 'av', ...WALL] },
        { caption: 'تنتقل الإشارة بعد ذلك إلى العقدة الأذينية البطينية، ثم عبر الألياف مسببة انقباض البطينين، وينبض القلب 70 مرة تقريبا في الدقيقة.', sourcePage: 66, parts: ['av', 'fibers', 'sa', ...WALL] },
        { caption: 'الدورة الأولى: يضخ الجانب الأيمن من القلب الدم غير المؤكسج عبر الشريان الرئوي إلى الرئتين، ثم يعود الدم المؤكسج إلى الأذين الأيسر.', sourcePage: 67, parts: ['lungBed', 'pulmArt', 'pulmVein', 'ra', 'rv', 'deoxy', 'oxy', 'la'], show: ['lungBed', 'bodyBed'] },
        { caption: 'الدورة الثانية: يضخ البطين الأيسر الدم إلى الشريان الأبهر فيندفع إلى الشعيرات الدموية في أنحاء الجسم، ويعود الدم غير المؤكسج إلى الأذين الأيمن عبر الأوردة.', sourcePage: 67, parts: ['bodyBed', 'aorta', 'svc', 'ivc', 'la', 'lv', 'oxy', 'deoxy', 'ra'], show: ['bodyBed', 'lungBed'] }
      ],
      onStep: i => go(i)
    });
    go(-1);
  });

  /* =================================================================
   * 3-2 الحويصلات الهوائية (المشهد الرئيس)، ثم جدار التبادل مكبرا، ثم مسار الهواء من الأنف إلى الرئتين
   * ================================================================= */
  const EX4 = { order: [], axis: [0, 1, 0], gap: 0.03, fixed: ['alveolus', 'rbc', 'o2', 'co2', 'muscle', 'nasal', 'pharynx', 'epiglottis', 'larynx', 'trachea', 'bronchi', 'lungs', 'diaphragm'],
    out: { capillary: [0, -1, 0], bronchiole: [0, 1, 0], artery: [-1, 0, 0], vein: [1, 0, 0] } };

  D('b22_3_2', {
    name: 'الحويصلات الهوائية وتبادل الغازات', chapter: 3, lesson: '3-2', sourcePage: 73, explode: EX4,
    alt: 'مجسم لعنقود من الحويصلات الهوائية في نهاية شعيبة هوائية، نصفه مفتوح تظهر فيه الجدر الرقيقة ونصفه مغطى بشبكة الشعيرات الدموية، ثم جدار التبادل مكبرا يعبره الأكسجين وثاني أكسيد الكربون، ثم مسار الهواء من التجويف الأنفي إلى الرئتين وحركة الحجاب الحاجز.'
  }, (K, B) => {
    const V = K.V3, sc = scenes(B, 'sac'), R = K.rng(11), T = (g, t, a, p, own) => tag(K, g, t, a, p, own);
    const u = { uB: { value: 0 }, uC: { value: 0 } };
    const DECL = 'uniform float uB, uC;';
    /* تنفس العنقود: تمدد من مركزه */
    const SACF = '{ vec3 c = vec3(0.0,-0.3,-0.1); transformed += (transformed - c) * uB * 0.055 * smoothstep(0.75, 0.2, transformed.y); }';
    /* تنفس الرئتين: يتسعان جانبيا وينزل أسفلهما مع الحجاب الحاجز */
    const LUNGF = '{ float w = smoothstep(-0.1, -1.4, transformed.y); transformed.y -= uB * 0.17 * w; transformed.x *= 1.0 + uB * 0.07 * smoothstep(0.1, -0.7, transformed.y); transformed.z *= 1.0 + uB * 0.08 * w; }';
    const sacM = o => hook(U.vc(K, Object.assign({ r: 0.42, m: 0.02 }, o || {})), u, { decl: DECL, vert: SACF });
    const lungM = o => hook(U.vc(K, Object.assign({ r: 0.46, m: 0.02 }, o || {})), u, { decl: DECL, vert: LUNGF });
    const alv = K.part(B, 'alveolus', 'الحويصلة الهوائية', 73, 'أكياس هوائية تنتهي بها الشعيبات الهوائية، ويتكون جدارها من طبقة واحدة رقيقة من الخلايا محاطة بشعيرات دموية رفيعة.', [0, 0, 1], 0.4);
    const brl = K.part(B, 'bronchiole', 'الشعيبات الهوائية', 73, 'أنابيب أصغر تتفرع إليها كل قصيبة هوائية، وتستمر في التفرع إلى حجرات أصغر تنتهي بالحويصلات الهوائية.', [0, 1, 0], 0.4);
    const cap = K.part(B, 'capillary', 'الشعيرات الدموية', 73, 'شعيرات رفيعة تحيط بالحويصلات، ينتشر الأكسجين عبر جدرانها إلى خلايا الدم الحمراء، وينتشر ثاني أكسيد الكربون في الاتجاه المعاكس.', [0, 0, 1], 0.5);
    const art = K.part(B, 'artery', 'الشريان الرئوي', 73, 'يصل إلى الحويصلات حاملا الدم غير المؤكسج كما في الشكل 3-11.', [-1, 0, 0], 0.4);
    const ven = K.part(B, 'vein', 'الوريد الرئوي', 73, 'يعود من الحويصلات حاملا الدم المؤكسج كما في الشكل 3-11.', [1, 0, 0], 0.4);
    const rb = K.part(B, 'rbc', 'خلايا الدم الحمراء', 73, 'يصل إليها الأكسجين بعد عبوره جدار الحويصلة والشعيرة الدموية.', [0, 0, 1], 0.4);
    const o2 = K.part(B, 'o2', 'الأكسجين O2', 73, 'ينتشر من الحويصلة عبر جدران رطبة رقيقة إلى الشعيرات الدموية، ثم إلى خلايا الدم الحمراء.', [0, 1, 0], 0.4);
    const co = K.part(B, 'co2', 'ثاني أكسيد الكربون CO2', 73, 'ينتقل من الدم إلى الحويصلات لكي يعود إلى الجو خلال التنفس الخارجي.', [0, 1, 0], 0.4);

    /* ---- العنقود: فقاعات تفتح على حيز مشترك، ونافذة أمامية تكشف الداخل ---- */
    const BB = [[0, -0.12, 0.02, 0.4], [-0.64, 0.2, 0.02, 0.41], [0.64, 0.24, 0, 0.41], [-0.74, -0.5, 0.0, 0.43], [0.74, -0.5, 0.02, 0.43], [-0.36, -1.02, 0.04, 0.42], [0.42, -1.06, 0, 0.42], [-0.34, -0.12, -0.56, 0.4], [0.36, -0.12, -0.54, 0.4], [0, 0.34, -0.46, 0.37], [-0.36, -0.74, -0.5, 0.4], [0.38, -0.76, -0.46, 0.4], [0.36, 0.02, 0.5, 0.38], [0.5, -0.66, 0.5, 0.39], [-0.42, -0.02, 0.5, 0.37], [-0.4, -0.7, 0.46, 0.38], [0.02, -0.52, -0.05, 0.36]];
    const DU = [[0.0, 1.6, -0.12], [-0.03, 1.2, -0.1], [0.02, 0.75, -0.04], [0, 0.2, 0]];
    const WL = LOW ? 0.1 : 0.078, duct = pipe(DU, t => 0.15 - 0.02 * t, 8), SB = new Float64Array(BB.flat()), NB = SB.length, sm = BB.map(b => (x, y, z) => hypot(x - b[0], y - b[1], z - b[2]) - b[3]);
    const sac = (x, y, z) => { let d = 9; for (let i = 0; i < NB; i += 4) { const a = x - SB[i], b = y - SB[i + 1], c = z - SB[i + 2], q = a * a + b * b + c * c, m = d + 0.05 + SB[i + 3]; if (m <= 0 || q >= m * m) continue; d = smin(d, sqrt(q) - SB[i + 3], 0.05); } return d; };
    const gates = BB.slice(1, 16).map(b => rc([b[0] * 0.25, -0.12 + (b[1] + 0.12) * 0.35, b[2] * 0.25], [b[0] * 0.75, -0.12 + (b[1] + 0.12) * 0.75, b[2] * 0.72], 0.15, 0.21));
    const room = (x, y, z) => { let d = 9; for (let i = 0; i < NB; i += 4) { const a = x - SB[i], b = y - SB[i + 1], c = z - SB[i + 2], q = a * a + b * b + c * c, m = d + SB[i + 3] - WL; if (m > 0 && q < m * m) d = sqrt(q) - SB[i + 3] + WL; } if (x * x + (y + 0.12) * (y + 0.12) + z * z > 1.44) return d; for (let i = 0; i < gates.length; i++) d = smin(d, gates[i](x, y, z), 0.04); return d; };
    const wx = y => 0.02 + 0.03 * sin(y * 5), winS = (x, y, z) => smax(max(0.07 + 0.03 * sin(x * 6 + y * 4) - z, x - wx(y)), y - 0.64, 0.06);
    const shell = (x, y, z) => { const o = smin(sac(x, y, z), duct(x, y, z) - WL, 0.06); if (o > 0.3) return o; return smax(smax(smax(o, -min(room(x, y, z), duct(x, y, z)), 0.02), -winS(x, y, z), 0.012), y - 1.52, 0.01); };
    const pO = lin(0xc65a6a), pOd = lin(0x5c1526), pI = lin(0xe58a8c), pId = lin(0x7c2a3a), pC = lin(0xf3b8a4), bO = lin(0xc98a5c), bOd = lin(0x6a3518);
    const sacT = (C, ao, x, y, z) => {
      const s = Math.pow(cl(ao * 1.15, 0, 1), 1.3), ins = min(room(x, y, z), duct(x, y, z)) < 0.018, w = abs(winS(x, y, z)) < 0.018 && !ins;
      if (w) { C.copy(pC); return; }
      if (ins) { C.copy(pId).lerp(pI, s); return; }
      const d = sst(0.55, 0.8, y); C.copy(pOd).lerp(pO, s); if (d > 0) { const q = 0.5 + 0.5 * sin(y * 46); C.lerp(tmp.copy(bOd).lerp(bO, s * (0.65 + 0.35 * q)), d); }
    };
    const tmp = new THREE.Color();
    const gS = split(net(shell, [-1.22, -1.52, -1.02], [1.22, 1.6, 0.95], 0.046, sacT, 0.16, 1.42), (x, y) => y > 0.62 ? 1 : 0, 2);
    const aS = sc.add(alv, ['sac']), bS = sc.add(brl, ['sac']), cS = sc.add(cap, ['sac']);
    K.add(aS, gS[0], sacM()); K.add(bS, gS[1], sacM());
    /* شبكة الشعيرات على سطح الفقاعات: حواف خلايا سداسية غير منتظمة، يتدرج لونها من الأزرق إلى الأحمر */
    const cD = lin(0x3566cf), cO = lin(0xdb2f38), cM = lin(0x8a3f94), flow = (C, y) => { const q = sst(0.45, -0.95, y); C.copy(cD).lerp(cM, min(1, q * 2)).lerp(cO, max(0, q * 2 - 1)); };
    const dual = (() => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, F = [], E = {}; const key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 1000)).join(); for (let i = 0; i < p.count; i += 3) { const c = [0, 1, 2].map(a => (p.array[i * 3 + a] + p.array[i * 3 + 3 + a] + p.array[i * 3 + 6 + a]) / 3), k = F.push(c) - 1; [[0, 1], [1, 2], [2, 0]].forEach(e => { const q = [key(i + e[0]), key(i + e[1])].sort().join('|'); (E[q] = E[q] || []).push(k); }); } g.dispose(); return { F, E: Object.values(E).filter(e => e.length === 2) }; })();
    const cg = []; BB.forEach((b, bi) => {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 3, R() * 3, R() * 3)), P = dual.F.map(f => { const v = V(f[0] + 0.22 * (R() - 0.5), f[1] + 0.22 * (R() - 0.5), f[2] + 0.22 * (R() - 0.5)).normalize().applyQuaternion(q); return v; });
      dual.E.forEach(e => {
        const A = P[e[0]], E2 = P[e[1]], mid = V().addVectors(A, E2).multiplyScalar(0.5).normalize(), r = b[3] + 0.018, w = v => [b[0] + v.x * r, b[1] + v.y * r, b[2] + v.z * r], m = w(mid);
        if ([w(A), m, w(E2)].some(p => { for (let i = 0; i < sm.length; i++) if (i !== bi && sm[i](p[0], p[1], p[2]) < 0.012) return true; return duct(p[0], p[1], p[2]) < 0.07 || winS(p[0], p[1], p[2]) < 0.03; })) return;
        const ex = (a, c) => w(V().copy(a).addScaledVector(V().subVectors(a, c), 0.07).normalize());
        const g = new THREE.TubeGeometry(curve([ex(A, E2), m, ex(E2, A)]), LOW ? 3 : 4, 0.024 + 0.01 * R(), LOW ? 4 : 6, false); cg.push(tint(g, (C, s, x, y) => flow(C, y)));
      });
    });
    K.add(cS, U.merge(cg), sacM({ r: 0.34 }));
    /* الشريان والوريد يرافقان الشعيبة ثم يتفرعان على العنقود */
    const vs = (p, r, f, c, c2) => tint(U.tubeGeo(K, p, r, f, p.length * 8, 10), (C, t) => C.copy(c).lerp(c2 || c, t), (x, y) => sst(0.3, -0.9, y));
    const aG = sc.add(art, ['sac']), vG = sc.add(ven, ['sac']);
    K.add(aG, U.merge([vs([[-0.42, 1.52, 0.0], [-0.38, 1.1, 0.04], [-0.34, 0.8, 0.06], [-0.5, 0.64, 0.1], [-0.82, 0.55, 0.16], [-1.08, 0.3, 0.12]], 0.1, t => 1 - 0.62 * t, cD), vs([[-0.35, 0.86, 0.05], [-0.2, 0.7, 0.2], [0.1, 0.62, 0.26], [0.36, 0.52, 0.42], [0.62, 0.5, 0.36]], 0.06, t => 1 - 0.5 * t, cD), vs([[-1.02, 0.4, 0.13], [-1.12, 0.1, 0.05], [-1.16, -0.2, 0.0]], 0.045, t => 1 - 0.4 * t, cD, cM)]), sacM({ r: 0.34 }));
    K.add(vG, U.merge([vs([[0.42, 1.52, -0.04], [0.42, 1.12, 0.0], [0.62, 0.8, 0.08], [1.0, 0.52, 0.12], [1.14, 0.1, 0.12], [1.2, -0.4, 0.14], [1.06, -0.86, 0.18], [0.76, -1.24, 0.26]], 0.1, t => 1 - 0.6 * t, cO), vs([[1.19, -0.3, 0.13], [1.02, -0.32, 0.4], [0.86, -0.36, 0.52]], 0.05, t => 1 - 0.4 * t, cO), vs([[0.86, -1.12, 0.24], [0.4, -1.42, 0.3], [-0.05, -1.4, 0.24], [-0.4, -1.42, 0.2]], 0.055, t => 1 - 0.5 * t, cO)]), sacM({ r: 0.34 }));

    /* ---- جدار التبادل مكبرا: قوس من جدار الحويصلة (طبقة خلايا واحدة) وشعيرة مفتوحة تمر فيها خلايا الدم ---- */
    const YC = 2.75, R1 = 2.62, R2 = 3.14, EXS = ['exchange', 'tissue'];
    const pol = (s, q, z) => { const a = s / R2; return [q * sin(a), YC - q * cos(a), z || 0]; };
    const cellD = (s, z) => { const a = s * 1.55 + 0.3 * sin(z * 2.4), b = z * 1.5 + 0.35 * sin(s * 1.9); const i = abs(a - Math.round(a)), j = abs(b - Math.round(b)); return [min(0.5 - i, 0.5 - j), hypot(i / 1.55, j / 1.5)]; };
    const wallF = (x, y, z) => { const q = hypot(x, y - YC), s = Math.atan2(x, YC - y) * R2, c = cellD(s, z); return max(abs(q - R1) - 0.055 - 0.05 * exp(-c[1] * c[1] * 26) + 0.02 * exp(-c[0] * c[0] * 500), abs(s) - 1.55 - 0.05 * sin(z * 7), abs(z + 0.12) - 0.62) * 0.8; };
    const capF = (x, y, z) => { const q = hypot(x, y - YC), s = Math.atan2(x, YC - y) * R2, a = Math.atan2(z + 0.1, q - R2), t = abs(hypot(q - R2, z + 0.1) - 0.36), nb = s * 1.2 + a * 0.7, b = nb - Math.round(nb); return smax(max(t - (LOW ? 0.055 : 0.045) - 0.045 * exp(-b * b * 40) * sst(0.6, 1, sin(a * 2 + Math.round(nb) * 2.4) * 0.5 + 0.8), abs(s) - 1.7), -max(0.0 + 0.03 * sin(s * 4) - z, q - R2 - 0.27), 0.015) * 0.85; };
    const wT = (C, ao, x, y, z) => { const s = Math.atan2(x, YC - y) * R2, c = cellD(s, z); C.copy(pId).lerp(pI, cl(0.1 + 0.9 * ao, 0, 1)).lerp(pId, 0.75 * exp(-c[0] * c[0] * 420)).lerp(tmp.setRGB(0.3, 0.13, 0.36), 0.75 * sst(0.17, 0.11, c[1])); };
    const kT = lin(0xe0707a), kTd = lin(0x7a1c30); const xT = (C, ao, x, y, z) => { const s = Math.atan2(x, YC - y) * R2; C.copy(kTd).lerp(kT, cl(0.15 + 0.9 * ao, 0, 1)); C.lerp(tmp.copy(cD).lerp(cO, sst(-0.9, 0.9, s)), 0.42); };
    const aX = sc.add(alv, ['exchange']), cX = sc.add(cap, EXS), rX = sc.add(rb, EXS), oX = sc.add(o2, EXS), dX = sc.add(co, EXS);
    K.add(aX, net(wallF, [-1.7, -0.05, -0.85], [1.7, 0.75, 0.6], 0.045, wT, 0.12, 1.5), U.vc(K, { r: 0.4 }));
    K.add(cX, net(capF, [-1.9, -0.95, -0.6], [1.9, 0.55, 0.36], 0.05, xT, 0.14, 1.5), U.vc(K, { r: 0.4 }));
    /* نسيج عضلي مكان الحويصلة في التنفس الداخلي */
    const mus = sc.add(K.part(B, 'muscle', 'خلايا عضلية', 75, 'ينتقل الأكسجين من الشعيرات الدموية إلى خلايا النسيج العضلي، وينتقل ثاني أكسيد الكربون الناتج عن التنفس الخلوي منها إلى الشعيرات الدموية.', [0, 1, 0], 0.4), ['tissue']);
    const fibs = [[2.44, -0.42, 0.17], [2.42, 0.0, 0.2], [2.46, 0.38, 0.16], [2.06, -0.26, 0.2], [2.04, 0.18, 0.19], [1.7, -0.06, 0.18]], fibD = (f, q, s, z) => max(sqrt((q - f[0]) * (q - f[0]) + (z - f[1]) * (z - f[1])) - f[2], abs(s) - 1.62 + 0.25 * (2.5 - f[0])) * 0.9;
    const mA = lin(0xd0525a), mB = lin(0x7e1f2b), mC = lin(0xf0a08e);
    K.add(mus, net((x, y, z) => { const q = hypot(x, y - YC), s = Math.atan2(x, YC - y) * R2; let d = 9; for (let i = 0; i < 6; i++) d = min(d, fibD(fibs[i], q, s, z)); return d; }, [-1.8, 0.0, -0.75], [1.8, 1.45, 0.68], 0.055, (C, ao, x, y, z) => { const s = Math.atan2(x, YC - y) * R2, q = 0.5 + 0.5 * sin(s * 52); C.copy(mB).lerp(mA, cl(0.1 + ao, 0, 1)).lerp(mC, 0.4 * q * q * ao); }, 0.14, 1.35), U.vc(K, { r: 0.4 }));
    const nR = LOW ? 7 : 9, gR = rbc(K), mR = U.MM(K, 0xffffff, { flatBump: true, r: 0.32, ei: 0 }); mR.emissive.copy(lin(0x5a1015)); mR.userData.baseEmis = mR.emissive.clone(); mR.emissiveIntensity = mR.userData.baseEI = 0.25;
    const iR = K.inst(rX, gR, mR, Array.from({ length: nR }, () => ({ p: [0, 0, 0], s: 0.2 }))); iR.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(nR * 3).fill(1), 3); iR.frustumCulled = false;
    const mol = (n, r, d, c, c0) => { const g = []; for (let i = 0; i < n; i++) g.push(tint(U.moved(new THREE.SphereGeometry(r * (n === 3 && i === 1 ? 1.12 : 1), LOW ? 8 : 12, LOW ? 6 : 9), [(i - (n - 1) / 2) * d, 0, 0]), C => C.copy(n === 3 && i === 1 ? c0 : c))); return U.merge(g); };
    const gO2 = mol(2, 0.05, 0.075, lin(0x35c8ff)), gC2 = mol(3, 0.045, 0.075, lin(0xffb14a), lin(0x4a4a55));
    const nM = LOW ? 14 : 22, mm = (p, g) => { const im = K.inst(p, g, U.vc(K, { r: 0.28 }), Array.from({ length: nM }, () => ({ p: [0, 0, 0], s: 1 }))); im.frustumCulled = false; im.userData.noOcclude = true; return im; };
    const iO = mm(oX, gO2), iC = mm(dX, gC2), oS = sc.add(o2, ['sac']), dS = sc.add(co, ['sac']), jO = mm(oS, gO2), jC = mm(dS, gC2), oA = sc.add(o2, ['airway']), dA = sc.add(co, ['airway']), kO = mm(oA, gO2), kC = mm(dA, gC2);
    const seed = Array.from({ length: nM }, () => [R(), R() * 6.28, R() - 0.5, R() - 0.5]);

    /* ---- مسار الهواء: وجه جانبي وصدر أمامي مقطوع ---- */
    const AW = ['airway'], nas = sc.add(K.part(B, 'nasal', 'التجويف الأنفي', 73, 'يدخل منه الهواء فتصفي الشعيرات التي في الأنف الهواء من الغبار، وتلتقط الأهداب المواد العالقة، وتدفئه الأغشية المخاطية وترطبه.', [0, 1, 0], 0.4), AW);
    const phr = sc.add(K.part(B, 'pharynx', 'البلعوم', 73, 'الجزء العلوي للحلق، يمر عبره الهواء المرشح.', [0, 1, 0], 0.4), AW);
    const epi = sc.add(K.part(B, 'epiglottis', 'لسان المزمار', 73, 'قطعة نسيج تغطي فتحة الحنجرة، تمنع جزيئات الطعام من دخول مجرى التنفس وتسمح بمرور الهواء.', [0, 1, 0], 0.4), AW);
    const lar = sc.add(K.part(B, 'larynx', 'الحنجرة', 73, 'يمر منها الهواء إلى القصبة الهوائية.', [0, 1, 0], 0.4), AW);
    const tra = sc.add(K.part(B, 'trachea', 'القصبة الهوائية', 73, 'أنبوب طويل في الصدر يتفرع إلى أنبوبين كبيرين.', [0, 1, 0], 0.4), AW);
    const bro = sc.add(K.part(B, 'bronchi', 'القصيبات الهوائية', 73, 'أنبوبان كبيران تتفرع إليهما القصبة الهوائية، ويؤديان إلى الرئتين.', [0, 0, 1], 0.4), AW);
    const lun = sc.add(K.part(B, 'lungs', 'الرئتان', 73, 'أكبر عضو في الجهاز التنفسي، ويتم فيهما تبادل الغازات.', [0, 0, -1], 0.4), AW);
    const dia = sc.add(K.part(B, 'diaphragm', 'الحجاب الحاجز', 74, 'عضلة تنقبض في أثناء الشهيق فيتسع تجويف الصدر، وتنبسط في أثناء الزفير فترتفع ويقل حجمه.', [0, -1, 0], 0.4), AW);
    const headF = uni(0.12, ell(0.12, 1.28, 0, 0.44, 0.4, 0.33), ell(-0.12, 1.06, 0, 0.32, 0.36, 0.26), rc([-0.42, 1.14, 0], [-0.55, 0.98, 0], 0.045, 0.065), rc([-0.36, 0.86, 0], [-0.44, 0.84, 0], 0.09, 0.055), ell(-0.3, 0.72, 0, 0.16, 0.12, 0.18), rc([-0.2, 0.74, 0], [0.18, 0.86, 0], 0.14, 0.2), rc([0.12, 0.8, 0], [0.08, 0.3, 0], 0.23, 0.25, [1, 1, 0.9]));
    K.add(nas, net((x, y, z) => max(headF(x, y, z), 0.2 - y - 0.06 * sin(x * 9)), [-0.68, 0.1, -0.4], [0.62, 1.74, 0.4], 0.07, C => C.copy(lin(0xe8b89a)), 0.2, 1.4), U.vc(K, { op: 0.34, r: 0.5, glow: 0x6a4a3a })).userData.noOcclude = true;
    const muc = lin(0xc94a5a), mucD = lin(0x57101f);
    /* التجويف الأنفي والبلعوم مجرى واحد مفتوح الجانب، على جداره طيات تبطنها الأغشية المخاطية */
    const pp = [[-0.08, 1.07, 0], [0.06, 1.03, 0], [0.14, 0.88, 0], [0.13, 0.72, 0], [0.09, 0.56, 0]];
    const wayO = uni(0.04, ell(-0.25, 1.09, 0, 0.29, 0.19, 0.15), rc([-0.5, 0.95, 0], [-0.4, 1.04, 0], 0.07, 0.1), pipe(pp, 0.115, 9)), wayI = uni(0.03, ell(-0.25, 1.09, 0, 0.245, 0.145, 0.11), rc([-0.53, 0.92, 0], [-0.4, 1.04, 0], 0.035, 0.06), pipe(pp, 0.072, 9));
    const fold = [1.03, 1.1, 1.17].map((y, k) => rc([-0.4 + 0.03 * k, y - 0.01, -0.07], [-0.1 - 0.04 * k, y - 0.015, -0.07], 0.024, 0.03, [1, 0.8, 1.6]));
    const nSkin = lin(0xd98a86), way = split(net((x, y, z) => { const o = wayO(x, y, z); return o > 0.2 ? o : smax(min(smax(o, -wayI(x, y, z), 0.01), max(min(fold[0](x, y, z), fold[1](x, y, z), fold[2](x, y, z)), o)), z - 0.015, 0.008); }, [-0.64, 0.42, -0.17], [0.28, 1.31, 0.05], 0.024, (C, ao, x, y, z) => { if (z > 0.004) C.copy(nSkin); else C.copy(mucD).lerp(muc, cl(0.1 + ao, 0, 1)); }, 0.05, 1.45), x => x > -0.03 ? 1 : 0, 2);
    K.add(nas, way[0], U.vc(K, { r: 0.35 })); K.add(phr, way[1], U.vc(K, { r: 0.35 }));
    const cart = lin(0x86bdbb), cartD = lin(0x24505a), carT = (C, ao) => C.copy(cartD).lerp(cart, cl(0.1 + ao, 0, 1));
    K.add(epi, net(rc([0.03, 0.55, 0], [-0.05, 0.71, 0], 0.03, 0.05, [0.62, 1, 1.25]), [-0.1, 0.5, -0.1], [0.1, 0.82, 0.1], 0.022, (C, ao) => C.copy(lin(0x9a6a1c)).lerp(lin(0xffd98a), cl(0.2 + ao, 0, 1)), 0.05, 1.5), U.vc(K, { r: 0.35 }));
    K.add(lar, net(cut(0.02, uni(0.04, ell(0.05, 0.46, 0, 0.13, 0.12, 0.13), rc([-0.06, 0.52, 0], [-0.03, 0.4, 0.02], 0.05, 0.04), rc([0.06, 0.34, 0], [0.06, 0.3, 0], 0.105, 0.1)), (x, y, z) => abs(y - 0.355) - 0.012 - max(0, z < 0 ? 1 : 0)), [-0.16, 0.18, -0.18], [0.24, 0.62, 0.18], 0.032, carT, 0.07, 1.5), U.vc(K, { r: 0.35 }));
    /* القصبة بحلقات متتابعة، ثم القصيبتان، ثم شجرة الشعيبات داخل الرئتين */
    const ringed = (pts, r0, r1, n, seg, col, colD) => { const g = U.tubeGeo(K, pts, 1, t => (r0 + (r1 - r0) * t) * (1 + 0.09 * sin(t * n * 2 * PI)), seg, 12), ring = K.seg(12) + 1, N = g.attributes.position.count / ring - 1; return tint(g, (C, t) => C.copy(colD).lerp(col, 0.35 + 0.65 * (0.5 + 0.5 * sin(t * n * 2 * PI))), (x, y, z, i) => Math.floor(i / ring) / N); };
    K.add(tra, ringed([[0.06, 0.3, 0], [0.05, 0.1, 0], [0.01, -0.12, 0.01], [0, -0.24, 0.02]], 0.085, 0.08, LOW ? 7 : 10, LOW ? 100 : 90, cart, muc), U.vc(K, { r: 0.36 }));
    K.add(bro, U.merge([[[0, -0.18, 0.02], [-0.12, -0.32, 0.02], [-0.36, -0.52, 0.02]], [[0, -0.18, 0.02], [0.14, -0.33, 0.02], [0.38, -0.5, 0.02]]].map(p => ringed(p, 0.066, 0.05, 6, LOW ? 60 : 50, cart, muc))), lungM({ r: 0.36 }));
    const lungF = s => { const f = cut(0.06, uni(0.22, ell(0.68, -0.86, -0.08, 0.48, 0.6, 0.38), ell(0.54, -0.34, -0.08, 0.33, 0.47, 0.29)), ell(s > 0 ? 0.12 : 0.02, -0.98, 0.1, s > 0 ? 0.32 : 0.24, 0.42, 0.42), ell(0.66, -1.72, -0.05, 0.5, 0.4, 0.5)); return (x, y, z) => f(x * s, y, z); };
    const fiss = s => (x, y) => { const X = x * s; const a = abs(y + 0.62 + (X - 0.6) * (s > 0 ? 1.1 : 0.9) * -1 + 0.05 * sin(X * 6)), b = s < 0 ? abs(y + 0.62 - 0.12 * (X - 0.6) + 0.02 * sin(X * 9)) + (X > 0.58 ? 0 : 1) : 9; return min(a * 0.72, b); };
    const TR = [], tips = []; const lf = { '1': lungF(1), '-1': lungF(-1) };
    const grow = (p, a, l, r, d, s) => { const e = [p[0] + cos(a) * l, p[1] + sin(a) * l, 0.02 + 0.03 * (R() - 0.5)]; if (lf[s](e[0], e[1], -0.02) > -0.045) { if (l > 0.09) grow(p, a, l * 0.62, r, d, s); return; } const m = [(p[0] + e[0]) / 2 + 0.03 * (R() - 0.5), (p[1] + e[1]) / 2 + 0.03 * (R() - 0.5), 0.03]; TR.push([[p, m, e], r]); if (d === 0) { tips.push(e); return; } const sp = 0.42 + 0.24 * R(); grow(e, a + sp, l * (0.74 + 0.1 * R()), r * 0.72, d - 1, s); grow(e, a - sp * (0.8 + 0.3 * R()), l * (0.74 + 0.1 * R()), r * 0.72, d - 1, s); if (d > 2) grow(e, a + 0.08, l * 0.8, r * 0.7, d - 2, s); };
    [[-0.36, -0.52, -1], [0.38, -0.5, 1]].forEach(q => { const c = q[2] > 0 ? 0 : PI; [[c + q[2] * 1.05, 0.2], [c + q[2] * 0.15, 0.2], [c - q[2] * 0.75, 0.24], [c - q[2] * 1.35, 0.2]].forEach(k => grow([q[0], q[1], 0.02], k[0], k[1], 0.034, LOW ? 3 : 4, q[2])); });
    const bA = sc.add(brl, AW), brc = lin(0xf2c39a), brd = lin(0xb06a48);
    K.add(bA, U.merge(TR.map(q => tint(new THREE.TubeGeometry(curve(q[0]), LOW ? 3 : 5, q[1], LOW ? 5 : 7, false), C => C.copy(brd).lerp(brc, cl(q[1] / 0.03, 0.2, 1))))), lungM({ r: 0.36 }));
    const lO = lin(0xc9606e), lOd = lin(0x5c1a28), lC = lin(0xd87f86), lC2 = lin(0xa63e4e), lF = lin(0x5c1526);
    K.add(lun, U.merge([1, -1].map(s => { const F = fiss(s), f = lf[s]; return net((x, y, z) => { const d = f(x, y, z); return d > 0.3 ? d : smax(smax(d, z + 0.0, 0.02), 0.022 - F(x, y) - (z > -0.03 ? 0.02 : 0), 0.02); }, [s > 0 ? 0.1 : -1.26, -1.5, -0.52], [s > 0 ? 1.26 : -0.1, 0.18, 0.06], 0.042, (C, ao, x, y, z) => { if (z > -0.012) { const n = sin(x * 31 + 3 * sin(y * 17)) * sin(y * 29 + 3 * sin(x * 19)); C.copy(lC).lerp(lC2, 0.45 + 0.45 * n); const e = -f(x, y, -0.03); C.lerp(lO, sst(0.05, 0.015, e)); const w = F(x, y); C.lerp(lF, sst(0.045, 0.022, w)); } else C.copy(lOd).lerp(lO, cl(ao * 1.1, 0, 1)); }, 0.14, 1.5); })), lungM());
    /* الحجاب الحاجز: قبتان عضليتان لهما وسط فاتح، يتسطح بالانقباض */
    const DIF = '{ transformed.y -= uB * (0.2 * smoothstep(1.28, 0.2, abs(transformed.x)) ); }';
    const dg = (() => { const nx = K.seg(56), nz = K.seg(22), P = [], C = [], I = [], a = lin(0xa52f3a), b = lin(0x5c101a), c = lin(0xd9a088), k = new THREE.Color();
      for (let s = 0; s < 2; s++) for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = (i / nx * 2 - 1), t = j / nz, z = 0.34 - 0.86 * t, r = sqrt(max(0, 1 - Math.pow(abs(t * 2 - 1), 3))), X = x * 1.26 * (0.82 + 0.18 * r), dome = 0.27 * exp(-Math.pow((abs(x) - 0.52) / 0.36, 2)) + 0.12 * (1 - x * x), y = -1.68 + dome * (0.55 + 0.45 * r) - 0.12 * Math.pow(abs(x), 6) - s * 0.05; P.push(X, y, z); const f = 0.5 + 0.5 * sin(i * 2.1 + 0.6 * sin(j)); k.copy(a).lerp(b, 0.55 * f + 0.2 * s).lerp(c, 0.75 * sst(0.42, 0.18, hypot(x * 0.75, (t - 0.45) * 0.9)) * (1 - s)); C.push(k.r, k.g, k.b); }
      const W = nz + 1, off = (nx + 1) * W; for (let s = 0; s < 2; s++) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const q = s * off + i * W + j; if (s) I.push(q, q + W, q + 1, q + 1, q + W, q + W + 1); else I.push(q, q + 1, q + W, q + 1, q + W + 1, q + W); }
      const rim = (q, r) => I.push(q, r, q + off, r, r + off, q + off); for (let i = 0; i < nx; i++) { rim(i * W, (i + 1) * W); rim((i + 1) * W + nz, i * W + nz); } for (let j = 0; j < nz; j++) { rim(j + 1, j); rim(nx * W + j, nx * W + j + 1); }
      return geom(P, null, C, I); })();
    K.add(dia, dg, hook(U.vc(K, { double: true, r: 0.45 }), u, { decl: DECL, vert: DIF }));

    /* ---- التسميات ---- */
    T(aS, 'الحويصلة الهوائية', [-0.7, -0.52, -0.2], [-1.9, -0.5, 0.5], true); T(bS, 'الشعيبات الهوائية', [0.0, 1.32, 0.14], [0.4, 2.2, 0.5], true); T(cS, 'الشعيرات الدموية', [0.62, -0.62, 0.92], [1.9, -0.7, 0.8], true);
    T(aG, 'الشريان الرئوي', [-0.42, 1.3, 0.1], [-1.8, 1.4, 0.5]); T(vG, 'الوريد الرئوي', [1.16, 0.1, 0.2], [1.9, 0.6, 0.5]);
    T(aX, 'جدار الحويصلة الهوائية', pol(-1.2, R1 - 0.02, 0.56), [-1.9, 0.9, 0.6], true); T(cX, 'جدار الشعيرة الدموية', pol(1.05, R2 + 0.33, 0.24), [1.9, -0.8, 0.5], true); T(rX, 'خلايا الدم الحمراء', pol(-0.2, R2 + 0.1, 0.1), [-1.8, -0.9, 0.6]);
    T(oX, 'الأكسجين O2', [0.55, 0.5, 0.3], [1.6, 1.2, 0.6]); T(dX, 'ثاني أكسيد الكربون CO2', [-0.55, 0.6, 0.3], [-1.6, 1.4, 0.6]); T(mus, 'خلايا عضلية', [0.9, 0.9, 0.2], [1.8, 1.4, 0.4]);
    T(nas, 'التجويف الأنفي', [-0.3, 1.06, 0.0], [-1.6, 1.4, 0.5]); T(phr, 'البلعوم', [0.14, 0.84, 0.0], [1.4, 1.1, 0.5]); T(epi, 'لسان المزمار', [-0.02, 0.68, 0.07], [-1.5, 0.7, 0.5]); T(lar, 'الحنجرة', [0.05, 0.46, 0.13], [1.4, 0.6, 0.5]);
    T(tra, 'القصبة الهوائية', [0.03, 0.05, 0.09], [-1.5, 0.1, 0.5]); T(bro, 'القصيبات الهوائية', [0.22, -0.4, 0.07], [1.6, 0, 0.5]); T(lun, 'الرئتان', [-0.92, -0.95, 0.06], [-1.7, -0.8, 0.5]); T(bA, 'الشعيبات الهوائية', [0.7, -0.75, 0.05], [1.7, -0.7, 0.5], true); T(dia, 'الحجاب الحاجز', [0.5, -1.45, 0.3], [1.7, -1.6, 0.5]);

    /* ================= الحركة والخطوات ================= */
    B.root.rotation.set(0.05, 0.1, 0);
    const fr = framer(B), pt = V(0, 0, 0), qC = new THREE.Color(), dark = lin(0x7a1a34), light = lin(0xff3a36); let step = -1, last = null, act = '';
    const inP = [-1, 1].map(s => curve([[-0.66, 0.86, 0.02], [-0.44, 1.02, 0.02], [-0.18, 1.07, 0.03], [0.07, 1.02, 0.02], [0.14, 0.86, 0.02], [0.12, 0.66, 0.04], [0.06, 0.4, 0.17], [0.05, 0.1, 0.12], [0.0, -0.18, 0.12], [s * 0.36, -0.51, 0.1], [s * 0.62, -0.66, 0.08], [s * 0.78, -0.86, 0.08]]));
    const pose = t => {
      const airway = sc.now === 'airway', tissue = sc.now === 'tissue', ph = airway ? (step === 3 ? 0.25 + 0.25 * sin(t * 1.5) : step === 4 ? 0.75 + 0.25 * sin(t * 1.5) : t * 0.2) % 1 : (t * 0.2) % 1;
      /* دورة تنفس: شهيق في النصف الأول وزفير في الثاني */
      const br = 0.5 - 0.5 * cos(2 * PI * (step === 3 ? (t * 0.3 % 1) * 0.5 : step === 4 ? 0.5 + (t * 0.3 % 1) * 0.5 : t * 0.2));
      const lp = (step === 3 || step === 4) ? t * 0.3 % 1 : -1; u.uB.value = br;
      if (airway) {
        const inn = step === 4 ? 0 : step === 3 ? 1 : (t * 0.2 % 1) < 0.5 ? 1 : 0, sp = t * 0.16;
        for (let i = 0; i < nM; i++) { const s = seed[i], w = inP[i % 2], f1 = (i / nM + sp) % 1, f2 = 1 - (i / nM + sp + 0.03) % 1, j = 0.03; w.getPoint(f1, pt); U.setInst(kO, i, [pt.x + s[2] * j, pt.y + s[3] * j, pt.z], [0, s[1] + t, s[1]], 0.62 * sst(0, 0.05, f1) * sst(1, 0.93, f1) * (inn || step < 3 ? 1 : 0)); w.getPoint(f2, pt); U.setInst(kC, i, [pt.x - s[2] * j, pt.y - s[3] * j, pt.z], [0, s[1] - t, s[1]], 0.62 * sst(0, 0.05, f2) * sst(1, 0.93, f2) * (step === 4 || step === -1 ? 1 : 0)); }
        return;
      }
      if (sc.now === 'sac') {
        for (let i = 0; i < nM; i++) { const s = seed[i], b = BB[[1, 3, 5, 0, 15, 14, 7, 10][i % 8]], f = (t * 0.13 + s[0]) % 1, g = (t * 0.13 + s[0] * 1.7 + 0.4) % 1, wx1 = q => { const e = min(1, q * 2.2), h = max(0, (q - 0.45) / 0.55), x0 = mix(0, b[0] * 0.3, e), y0 = mix(1.45, -0.05, e), z0 = mix(0, 0.02, e); return [mix(x0, b[0] + s[2] * 0.4, sst(0, 1, h)), mix(y0, b[1] + s[3] * 0.4, sst(0, 1, h)), mix(z0, max(-0.25, b[2] * 0.4 - 0.1), h)]; };
          U.setInst(jO, i, wx1(f), [0, s[1] + t, s[1]], 0.78 * sst(0, 0.05, f) * sst(1, 0.92, f)); U.setInst(jC, i, wx1(1 - g), [0, s[1] - t, s[1]], 0.7 * sst(0, 0.08, g) * sst(1, 0.95, g)); }
        return;
      }
      /* خلايا الدم صف واحد في الشعيرة، يتغير لونها مع تبادل الغازات */
      for (let i = 0; i < nR; i++) { const f = (i / nR + t * 0.05) % 1, s = (f * 2 - 1) * 1.72, p = pol(s, R2 + 0.03 * sin(i * 2.4 + t), -0.1 + 0.03 * sin(i * 4)); U.setInst(iR, i, p, [0.6 + 0.4 * sin(i * 3 + t * 0.5), 0.3 * sin(i + t * 0.4), s / R2 + 1.2 + 0.4 * sin(i * 5)], 0.215 * sst(0, 0.04, f) * sst(1, 0.96, f)); const q = sst(0.3, 0.72, f); qC.copy(tissue ? light : dark).lerp(tissue ? dark : light, q).toArray(iR.instanceColor.array, i * 3); } iR.instanceColor.needsUpdate = true;
      for (let i = 0; i < nM; i++) { const s = seed[i], f = (t * 0.16 + i / nM * 1.0 + s[0] * 0.2) % 1, sx = (i / nM * 2 - 1) * 1.3 + s[2] * 0.2, z = 0.12 + 0.18 * s[3], a = t * 0.8 + s[1];
        /* من الهواء إلى الدم أو بالعكس */
        const top = R1 - (tissue ? 0.3 : 0.95 - 0.25 * s[0]), low = R2 - 0.02, down = q => { const w = pol(sx + 0.3 * q, mix(top, low, q), z + 0.04 * sin(a * 2)); return w; };
        U.setInst(iO, i, down(tissue ? 1 - f : f), [a, a, s[1]], 1.12 * sst(0, 0.07, f) * sst(1, 0.93, f) * (step === 7 ? 0 : 1)); const g = (f + 0.5) % 1; U.setInst(iC, i, (q => pol(-sx - 0.3 * q, mix(low, top, q), z + 0.05))(tissue ? 1 - g : g), [a, -a, s[1]], 1.12 * sst(0, 0.07, g) * sst(1, 0.93, g) * (step === 6 ? 0 : 1)); }
    };
    const MAP = ['airway', 'airway', 'airway', 'airway', 'airway', 'sac', 'exchange', 'exchange', 'tissue'];
    const NAMES = [['nasal', 'pharynx', 'larynx', 'trachea', 'bronchi', 'bronchiole', 'lungs', 'diaphragm'], ['nasal', 'pharynx', 'epiglottis', 'larynx'], ['trachea', 'bronchi', 'bronchiole', 'lungs'], ['lungs', 'diaphragm'], ['lungs', 'diaphragm'], ['alveolus', 'bronchiole', 'capillary', 'artery', 'vein'], ['alveolus', 'capillary', 'rbc', 'o2'], ['alveolus', 'capillary', 'rbc', 'co2'], ['muscle', 'capillary', 'rbc', 'o2', 'co2']];
    const VIEW = { 1: [[-0.05, 0.78, 0], 0.95], 2: [[0, -0.55, 0], 1.3] }, FIT = { sac: [[0, 0.02, -0.05], 1.75], airway: [[0, 0, 0], 1.95], exchange: [[0, 0.12, 0], 1.6], tissue: [[0, 0.35, 0], 1.7] };
    const go = (i, a) => {
      step = i; act = a || 'all'; sc.set(MAP[i] || (act !== 'all' ? sc.of(act) : 'sac'));
      const n = i < 0 ? (sc.now === 'airway' ? NAMES[0] : sc.now === 'tissue' ? NAMES[8] : NAMES[5]) : NAMES[i]; B.parts.forEach(p => { p.userData.mute = n.indexOf(p.userData.key) < 0 && p.userData.key !== act; });
      sc.mute(null); const v = VIEW[i] || FIT[sc.now]; fr.go(v[0], v[1] * (LOW ? 0.88 : 1)); if (!B.upd || last === null) pose(i === 3 ? 1.6 : i === 4 ? 0.2 : 1.7);
    };
    K.idle(B, t => { last = t; pose(t); fr.tick(t); });
    B.root.userData.onActive = k => { if (step < 0) go(-1, k); };
    const ALLW = ['nasal', 'pharynx', 'epiglottis', 'larynx', 'trachea', 'bronchi', 'bronchiole', 'lungs', 'diaphragm', 'o2', 'co2'];
    K.views(B, {
      xray: ['alveolus', 'lungs'],
      cutaway: { parts: ['alveolus', 'bronchiole', 'capillary', 'artery', 'vein'], normal: [0, 0, -1], point: [0, 0, 0.04] },
      steps: [
        { caption: 'مسار الهواء: ينتقل من خارج الجسم عبر الأنف أو الفم إلى البلعوم فالحنجرة فالقصبة الهوائية، ثم القصيبات والشعيبات الهوائية حتى يصل إلى الحويصلات.', sourcePage: 73, parts: ALLW },
        { caption: 'تصفي الشعيرات التي في الأنف الهواء من الغبار، وتوجه الأهداب المواد العالقة نحو الحلق، ويمنع لسان المزمار جزيئات الطعام من دخول مجرى التنفس.', sourcePage: 73, parts: ['nasal', 'pharynx', 'epiglottis', 'larynx', 'o2', 'trachea'] },
        { caption: 'تتفرع القصبة الهوائية إلى قصيبتين تؤديان إلى الرئتين، وتتفرع كل قصيبة إلى أنابيب أصغر تسمى الشعيبات الهوائية.', sourcePage: 73, parts: ['trachea', 'bronchi', 'bronchiole', 'lungs', 'o2'] },
        { caption: 'الشهيق: تنقبض عضلة الحجاب الحاجز فيتسع تجويف الصدر، ويدخل الهواء إلى الرئتين.', sourcePage: 74, parts: ALLW },
        { caption: 'الزفير: تنبسط عضلة الحجاب الحاجز فترتفع إلى أعلى ويقل حجم تجويف الصدر، فيندفع الهواء إلى الخارج بسبب الضغط العالي في الرئتين.', sourcePage: 74, parts: ALLW },
        { caption: 'تنتهي الشعيبات الهوائية بأكياس تسمى الحويصلات الهوائية، جدارها طبقة واحدة رقيقة من الخلايا محاطة بشعيرات دموية رفيعة.', sourcePage: 73, parts: ['alveolus', 'bronchiole', 'capillary', 'artery', 'vein', 'o2', 'co2'] },
        { caption: 'ينتشر الأكسجين عبر الجدران الرطبة الرقيقة للحويصلة إلى الشعيرات الدموية، ثم إلى خلايا الدم الحمراء.', sourcePage: 73, parts: ['alveolus', 'capillary', 'rbc', 'o2'] },
        { caption: 'ينتقل ثاني أكسيد الكربون في الاتجاه المعاكس: من الدم إلى جدران الشعيرات ثم إلى الحويصلات، ليعود إلى الجو خلال التنفس الخارجي.', sourcePage: 73, parts: ['alveolus', 'capillary', 'rbc', 'co2'] },
        { caption: 'التنفس الداخلي: ينتقل الأكسجين من الشعيرات الدموية إلى خلايا النسيج العضلي، وينتقل ثاني أكسيد الكربون الناتج عن التنفس الخلوي من الخلايا إلى الشعيرات الدموية.', sourcePage: 75, parts: ['muscle', 'capillary', 'rbc', 'o2', 'co2'] }
      ],
      onStep: i => go(i)
    });
    go(-1);
  });

  /* =================================================================
   * 3-3 الكلية في مقطع جبهي (قشرة ونخاع وحوض)، ثم وحدة كلوية واحدة مكبرة (الشكل 3-16، ص 78)
   * ================================================================= */
  const EX5 = { order: [], axis: [0, 1, 0], gap: 0.03, fixed: ['cortex', 'capsule', 'glomerulus', 'convoluted', 'henle', 'duct', 'peri', 'water', 'urea', 'rbc'],
    out: { medulla: [-1, 0, 0], pelvis: [1, 0, 0], vein: [0, 1, 0], artery: [1, 1, 0], ureter: [0, -1, 0], nephron: [-0.5, -1, 0] } };

  D('b22_3_3', {
    name: 'الكلية والوحدة الكلوية', chapter: 3, lesson: '3-3', sourcePage: 78, explode: EX5,
    alt: 'مجسم لكلية مقطوعة طوليا تظهر فيها قشرة الكلية في الخارج ونخاعها في الداخل وحوض الكلية الذي يصب في الحالب والشريان والوريد الكلويان، ثم وحدة كلوية مكبرة: الكبة داخل محفظة بومان والأنبوب الملتوي والتواء هنلي والأنبوب الجامع والشعيرات الدموية، وتتبع لحركة الراشح وإعادة الامتصاص.'
  }, (K, B) => {
    const V = K.V3, sc = scenes(B, 'kidney'), R = K.rng(23), T = (g, t, a, p, own) => tag(K, g, t, a, p, own), M = o => U.vc(K, Object.assign({ r: 0.4, m: 0.02 }, o || {})), KD = ['kidney', 'whole'], NP = ['nephron'];
    const cor = K.part(B, 'cortex', 'قشرة الكلية', 78, 'الطبقة الخارجية من الكلية، وتحوي أنابيب مجهرية وأوعية دموية.', [0, 0, -1], 0.4), med = K.part(B, 'medulla', 'نخاع الكلية', 78, 'الطبقة الداخلية من الكلية، وتحوي أنابيب مجهرية وأوعية دموية.', [0, 0, 1], 0.4);
    const pel = K.part(B, 'pelvis', 'حوض الكلية', 78, 'منطقة وسط الكلية تصب فيها الأنابيب الجامعة للبول.', [0, 0, 1], 0.5), ure = K.part(B, 'ureter', 'الحالب', 79, 'قناة يخرج عبرها البول من الكلية، ثم يخزن في المثانة ليخرج بعد ذلك من الجسم.', [0, -1, 0], 0.4);
    const art = K.part(B, 'artery', 'الشريان الكلوي', 78, 'ينقل الغذاء والفضلات إلى الكلية، ثم يتفرع إلى أوعية أصغر فأصغر حتى يصل إلى الكبة.', [1, 0.4, 0], 0.4), ven = K.part(B, 'vein', 'الوريد الكلوي', 78, 'يخرج عبره الدم من الكلية كما في الشكل 3-16.', [1, 0, 0.4], 0.4);
    const nep = K.part(B, 'nephron', 'الوحدة الكلوية (النفرون)', 78, 'وحدة الترشيح في الكلية، وتحتوي كل كلية على حوالي مليون وحدة كلوية.', [-1, 0, 0.4], 0.4);

    /* ---- الكلية ---- */
    const bean = cut(0.26, uni(0.5, ell(-0.12, 0.78, 0, 0.72, 0.7, 0.5), ell(-0.32, 0, 0, 0.66, 1.0, 0.54), ell(-0.12, -0.78, 0, 0.7, 0.7, 0.5)), ell(0.78, 0, 0, 0.44, 0.5, 0.8));
    const C0 = [0.14, 0], DEG = [57, 91, 125, 160, 196, 232, 268, 303], PY = DEG.map((d, i) => { const a = d * PI / 180, c = cos(a), s = sin(a); let r = 0.55 + 0.4 * abs(s); while (bean(C0[0] + c * r, C0[1] + s * r, 0) < -0.27 && r < 2) r += 0.01; const q = r * (0.5 + 0.03 * sin(i * 3)); return { a, c, s, r, q, ap: [C0[0] + c * q, C0[1] + s * q], bs: [C0[0] + c * r, C0[1] + s * r] }; });
    const pyrs = PY.map(p => rc([p.ap[0], p.ap[1], -0.1], [p.bs[0] - p.c * 0.12, p.bs[1] - p.s * 0.12, -0.1], 0.07, 0.2 + 0.05 * abs(p.s), [1, 1, 1.15]));
    const pyr = (x, y, z) => { let d = 9; for (let i = 0; i < pyrs.length; i++) { const v = pyrs[i](x, y, z); if (v < d) d = v; } return d; };
    const sinus = uni(0.22, ell(0.12, 0, 0, 0.33, 0.62, 0.36), ell(0.55, 0, 0, 0.45, 0.3, 0.36), ...PY.map(p => rc([C0[0] + p.c * 0.15, p.s * 0.3, 0], [p.ap[0], p.ap[1], 0], 0.12, 0.07)));
    const kc = lin(0x9c4a34), kcD = lin(0x541c12), kcL = lin(0xbd7050), mdA = lin(0x86202c), mdB = lin(0x3f0a16), mdC = lin(0xb84a4a), ext = lin(0x7c2a26), extD = lin(0x360b0c);
    let shut = false; const corT = (C, ao, x, y, z) => {
      const d = -bean(x, y, z);
      if (z > -0.012 && d > 0.03 && !shut) { const g = sin(x * 47 + 4 * sin(y * 23)) * sin(y * 43 + 4 * sin(x * 21)), a = Math.atan2(y - C0[1], x - C0[0]), st = sin(a * 90 + 2 * sin(d * 30)); C.copy(kc).lerp(kcL, 0.3 + 0.32 * g + 0.12 * st).lerp(kcD, 0.55 * sst(0.045, 0.0, abs(d - 0.27)) * (pyr(x, y, z) < 0.12 ? 1 : 0.2)); }
      else if (d < 0.05) { const n = sin(x * 7 + 2 * sin(y * 5)) * sin(y * 6 + z * 9); C.copy(extD).lerp(ext, cl(0.15 + 0.95 * ao + 0.1 * n, 0, 1)); if (abs(z) < 0.02 && !shut) C.lerp(kcL, 0.4); }
      else C.copy(lin(0x5c2618)).lerp(lin(0xb87a4c), cl(ao, 0, 1) * 0.8);
    };
    const corF = (x, y, z) => { const b = bean(x, y, z); if (b > 0.3) return b; return smax(smax(smax(b, z, 0.02), -max(sinus(x, y, z), b + (LOW ? 0.15 : 0.1) - 2 * max(0, x - 0.02)), 0.03), -max(pyr(x, y, z) - 0.006, b + (LOW ? 0.15 : 0.1)), 0.012); };
    const kG = sc.add(cor, KD), mG = sc.add(med, KD); const LO = [-1.12, -1.6, -0.64], HI = [0.85, 1.6, 0.08];
    K.add(kG, net(corF, LO, HI, 0.042, corT, 0.14, 1.5), M());
    const medF = (x, y, z) => { const p = pyr(x, y, z); return p > 0.3 ? p : smax(smax(p, z - 0.028, 0.03), bean(x, y, z) + (LOW ? 0.158 : 0.108), 0.02); };
    const medT = (C, ao, x, y, z) => { let k = PY[0], m = 9; pyrs.forEach((f, i) => { const v = f(x, y, z); if (v < m) { m = v; k = PY[i]; } }); const u = (x - k.ap[0]) * k.c + (y - k.ap[1]) * k.s, v = -(x - k.ap[0]) * k.s + (y - k.ap[1]) * k.c, a = v / (0.16 + 0.55 * max(u, 0)), st = 0.5 + 0.5 * sin(a * 30); C.copy(mdB).lerp(mdA, cl(0.2 + 0.85 * ao, 0, 1)).lerp(mdC, 0.55 * st * sst(-0.05, 0.1, u + 0.05)); C.lerp(mdC, 0.45 * sst(0.1, -0.05, u)); };
    K.add(mG, net(medF, LO, HI, 0.034, medT, 0.1, 1.55), M({ r: 0.36 }));
    /* وجها المقطع الأعمق (وضع المقطع) */
    const ZK = -0.12; K.add(kG, tint(section((x, y, z) => corF(x, y, z) + 0.012, LO, HI, ZK - 0.004, 0.045, 0.05, 0xffffff, 0xffffff, 0xffffff), (C, ao, x, y) => corT(C, 0.9, x, y, 0)), M({ double: true })); K.add(mG, tint(section((x, y, z) => medF(x, y, z) + 0.008, LO, HI, ZK - 0.004, 0.036, 0.05, 0xffffff, 0xffffff, 0xffffff), (C, ao, x, y) => medT(C, 0.9, x, y, 0)), M({ double: true }));
    /* النصف الأمامي: الكلية كاملة على هيئة حبة الفاصولياء */
    const wh = sc.add(cor, ['whole']);
    shut = true; K.add(wh, net((x, y, z) => { const b = bean(x, y, z); return b > 0.3 ? b : smax(max(b - 0.006, -0.01 - z), -sinus(x, y, z * 0.75), 0.05); }, [-1.12, -1.6, -0.1], [0.85, 1.6, 0.66], 0.055, corT, 0.14, 1.45), M()); shut = false;

    /* الحوض وكؤوسه مفتوحة من الأمام، ثم الحالب */
    const URP = [[0.42, -0.06, 0], [0.68, -0.22, 0.03], [0.78, -0.55, 0.04], [0.77, -1.05, 0.02], [0.83, -1.62, 0]], urO = pipe(URP, t => 0.14 - 0.045 * sst(0, 0.4, t), 10), urI = pipe(URP, t => 0.056 - 0.022 * sst(0, 0.4, t), 10);
    const pelB = uni(0.07, ell(0.36, 0, 0, 0.26, 0.24, 0.17), ...PY.map(p => rc([0.3 + 0.1 * p.c, p.s * 0.2, 0], [C0[0] + p.c * (p.q - 0.17), p.s * (p.q - 0.17), 0], 0.068, 0.05)), ...PY.map(p => rc([C0[0] + p.c * (p.q - 0.15), p.s * (p.q - 0.15), 0], [C0[0] + p.c * (p.q - 0.02), p.s * (p.q - 0.02), 0], 0.05, 0.115)));
    const pelT = (C, ao, x, y, z) => { C.copy(lin(0x6e4410)).lerp(lin(0xdba63c), cl(0.12 + 0.95 * ao, 0, 1)); if (abs(z - 0.045) < 0.014) C.lerp(lin(0xf2d48a), 0.6); };
    const pw = split(net((x, y, z) => { const o = smin(pelB(x, y, z) - 0.012, urO(x, y, z), 0.06); if (o > 0.25) return o; const i = max(smin(pelB(x, y, z) + 0.082, max(urI(x, y, z), -0.4 - y), 0.04), 0.085 - pyr(x, y, z)); return smax(max(smax(smax(o, -i, 0.012), -max(0.045 - z, -0.34 - y), 0.012), -1.56 - y), 0.012 - pyr(x, y, z), 0.01); }, [-0.62, -1.66, -0.24], [1.02, 1.0, 0.24], 0.036, pelT, 0.09, 1.55), (x, y) => y < -0.34 && x > 0.55 ? 1 : 0, 2);
    K.add(sc.add(pel, KD), pw[0], M({ r: 0.32 })); K.add(sc.add(ure, KD), pw[1], M({ r: 0.32 }));

    /* الشريان والوريد الكلويان وفروعهما بين الأهرام */
    const red = lin(0xd22f38), blu = lin(0x3560c8), vt = (p, r, f, c, n) => tint(U.tubeGeo(K, p, r, f, (n || 7) * (p.length - 1), 9), C => C.copy(c));
    const gaps = PY.slice(1).map((p, i) => { const q = PY[i], a = (p.a + q.a) / 2, r = (p.r + q.r) / 2; return { a, c: cos(a), s: sin(a), r }; });
    const branch = (c, hub, z0, off, col, r) => { const g = []; gaps.forEach((q, i) => { const w = off * 0.028, X = t => [C0[0] + q.c * t - q.s * w, C0[1] + q.s * t + q.c * w]; g.push(vt([hub, [mix(hub[0], X(q.r * 0.52)[0], 0.55), mix(hub[1], X(q.r * 0.52)[1], 0.55), z0], [...X(q.r * 0.6), 0.03], [...X(q.r * 0.8), 0.012], [...X(q.r * 0.98), 0.006]], r, t => 1 - 0.55 * t, col));
      [1, -1].forEach(d => { const e = q.a + d * 0.2, rr = q.r + 0.04; if (bean(C0[0] + cos(e) * rr, sin(e) * rr, 0) > -0.1) return; g.push(vt([[...X(q.r * 0.95), 0.006], [C0[0] + cos(q.a + d * 0.07) * rr, sin(q.a + d * 0.07) * rr, 0.006], [C0[0] + cos(e) * (rr + 0.01 * off), sin(e) * (rr + 0.01 * off), 0.004]], r * 0.45, t => 1 - 0.5 * t, col, 5)); }); }); return g; };
    const aK = sc.add(art, KD), vK = sc.add(ven, KD);
    K.add(aK, U.merge([vt([[1.42, 0.36, 0.1], [1.05, 0.32, 0.06], [0.74, 0.24, -0.1], [0.46, 0.14, -0.27]], 0.08, t => 1 - 0.35 * t, red, 9), ...branch(0, [0.5, 0.15, -0.26], -0.1, 1, red, 0.036)]), M({ r: 0.32 }));
    K.add(vK, U.merge([vt([[1.42, 0.1, 0.12], [1.05, 0.08, 0.06], [0.76, 0.02, -0.12], [0.48, -0.03, -0.28]], 0.095, t => 1 - 0.35 * t, blu, 9), ...branch(0, [0.52, -0.02, -0.27], -0.12, -1, blu, 0.04)]), M({ r: 0.32 }));

    /* ================= الوحدة الكلوية ================= */
    const CC = [-0.78, 1.0, 0], CR = 0.45;
    const PT = [[-0.4, 1.0, 0], [-0.26, 1.16, 0.08], [-0.08, 1.38, 0.06], [0.12, 1.3, -0.08], [0.08, 1.08, -0.12], [-0.1, 0.96, 0.02], [-0.16, 0.76, 0.14], [0.02, 0.62, 0.12], [0.16, 0.78, 0], [0.14, 0.62, -0.1], [-0.08, 0.46, -0.04], [-0.17, 0.2, 0]];
    const HL = [[-0.17, 0.2, 0], [-0.19, -0.35, 0], [-0.17, -1.0, 0], [0.0, -1.32, 0.02], [0.17, -1.0, 0.02], [0.2, -0.35, 0], [0.22, 0.22, 0]];
    const DT = [[0.22, 0.22, 0], [0.26, 0.5, 0.04], [0.42, 0.66, 0.14], [0.6, 0.74, 0.08], [0.56, 0.94, -0.06], [0.38, 1.04, 0.02], [0.4, 1.26, 0.1], [0.62, 1.36, 0.06], [0.8, 1.2, -0.02], [0.78, 0.98, 0.04], [0.92, 0.84, 0.04], [1.12, 0.74, 0]];
    const DC = [[1.16, 1.55, 0], [1.14, 0.8, 0], [1.16, -0.1, 0], [1.13, -0.9, 0], [1.16, -1.62, 0]];
    const tubeT = (c, d, o) => (C, ao, x, y, z) => { const n = 0.5 + 0.5 * sin(x * 26 + 3 * sin(y * 19)) * sin(y * 24 + z * 20); C.copy(d).lerp(c, cl(0.25 + 0.6 * ao + 0.25 * n * (o || 1), 0, 1)); };
    const tb = (pts, r, f, n, m, c, d) => tint(U.tubeGeo(K, pts, r, f, n, m), tubeT(lin(c), lin(d)), () => 0.8);
    /* محفظة بومان: كأس مزدوج الحافة يفتح من الأمام ليكشف الكبة، ويتصل بالأنبوب الملتوي */
    const capF = (() => { const o = uni(0.06, ell(CC[0], CC[1], CC[2], CR, CR * 1.02, CR), rc([-0.42, 1.0, 0], [-0.3, 1.1, 0.05], 0.15, 0.115)), i = uni(0.05, ell(CC[0], CC[1], CC[2], CR - 0.075, CR * 1.02 - 0.075, CR - 0.075), rc([-0.42, 1.0, 0], [-0.24, 1.17, 0.08], 0.085, 0.07)); return (x, y, z) => { const a = o(x, y, z); if (a > 0.25) return a; return smax(smax(smax(a, -i(x, y, z), 0.02), -max(0.1 + 0.05 * sin(x * 7) - z, hypot(x - CC[0], y - CC[1]) - 0.6), 0.02), 0.13 - hypot(x + 1.2, y - 1.04, z), 0.02); }; })();
    const cpl = K.part(B, 'capsule', 'محفظة بومان', 78, 'يندفع إليها الماء والمواد الذائبة فيه، ومنها اليوريا، خلال جدار الشعيرات الدموية في الكبة.', [0, 0, 1], 0.4), cpG = sc.add(cpl, NP);
    const oc = lin(0xb85a24), ocD = lin(0x521f08), ocI = lin(0xc98350); K.add(cpG, net(capF, [-1.28, 0.5, -0.5], [-0.14, 1.5, 0.5], 0.036, (C, ao, x, y, z) => { const r = hypot(x - CC[0], (y - CC[1]) / 1.02, z); C.copy(ocD).lerp(r < CR - 0.035 ? ocI : oc, cl(0.1 + ao, 0, 1)); }, 0.12, 1.45), M());
    const glm = K.part(B, 'glomerulus', 'الكبة', 78, 'شبكة من الشعيرات الدموية الصغيرة في محفظة بومان، جدارها رقيق جدا والدم فيها تحت تأثير ضغط كبير.', [0, 0, 1], 0.4), glG = sc.add(glm, NP);
    const gl = []; const pole = [-1.08, 1.04, 0], nL = LOW ? 8 : 11; for (let i = 0; i < nL; i++) { const a = i * 2.4, w = 0.5 + 0.5 * ((i * 0.618) % 1), pts = [pole]; for (let j = 1; j < 7; j++) { const t = j / 7, l = 0.62 * sin(PI * t) * w + 0.05, an = a + 1.5 * sin(PI * t * 1.5 + i), rr = 0.27 * sin(PI * cl(0.12 + 0.76 * t, 0, 1)) * (0.6 + 0.4 * sin(i * 1.7 + j * 1.3)); const p = [pole[0] + 0.04 + l, pole[1] - 0.03 + rr * cos(an), rr * sin(an)]; const dx = p[0] - CC[0], dy = p[1] - CC[1], q = hypot(dx, dy, p[2]), k = q > 0.29 ? 0.29 / q : 1; pts.push([CC[0] + dx * k, CC[1] + dy * k, p[2] * k]); } pts.push([pole[0], pole[1] - 0.06, 0.02]); gl.push(tint(U.tubeGeo(K, pts, 0.043, null, 44, 7), (C, t) => C.copy(red).lerp(lin(0x9a2f58), t), (x, y, z, v) => (v / 8 / 44) * (i % 2) * 0.8)); }
    K.add(glG, U.merge(gl), M({ r: 0.3 }));
    const cvl = K.part(B, 'convoluted', 'الأنبوب الملتوي', 78, 'يندفع السائل الراشح المتجمع في محفظة بومان خلال الأنابيب الملتوية إلى التواء هنلي.', [0, 0, 1], 0.4), hen = K.part(B, 'henle', 'التواء هنلي', 78, 'جزء من الأنابيب الكلوية يمر به السائل الراشح قبل وصوله إلى الأنبوب الجامع.', [0, -1, 0], 0.4), duc = K.part(B, 'duct', 'الأنبوب الجامع', 78, 'تمر إليه السوائل الزائدة والسموم والفضلات فتتكون منها مادة البول، ويصب في حوض الكلية.', [1, 0, 0], 0.4);
    const cvG = sc.add(cvl, NP), heG = sc.add(hen, NP), duG = sc.add(duc, NP), GL = o => M(Object.assign({ op: 0.8, r: 0.3, glow: 0x3a1c04 }, o || {}));
    const cC = curve(PT), cH = curve(HL), cT = curve(DT), cD = curve(DC), rP = 0.1;
    K.add(cvG, U.merge([tb(PT, rP, t => 1 - 0.42 * sst(0.85, 1, t), 110, 12, 0xc4551a, 0x64260a), tb(DT, 0.085, t => 0.85 + 0.15 * sst(0, 0.15, t), 100, 11, 0xb8701c, 0x62360a)]), GL());
    K.add(heG, tb(HL, 0.072, t => 0.8 + 0.2 * sst(0.55, 0.75, t), 70, 11, 0xc48418, 0x644408), GL());
    K.add(duG, U.merge([tb(DC, 0.15, t => 0.85 + 0.25 * t, 50, 16, 0xb98a10, 0x5c4206), tb([[1.72, 1.25, -0.05], [1.5, 1.12, -0.03], [1.2, 0.98, 0]], 0.075, null, 14, 10, 0xb8701c, 0x62360a), tb([[1.68, 0.12, 0.05], [1.45, 0.02, 0.04], [1.2, -0.14, 0]], 0.07, null, 14, 10, 0xb8701c, 0x62360a)]), GL());
    /* وريد وشريان الوحدة، والشعيرات الملتفة حول الأنابيب */
    const aN = sc.add(art, NP), vN = sc.add(ven, NP), AF = [[-1.72, 1.5, 0], [-1.45, 1.36, 0], [-1.22, 1.16, 0], [-1.06, 1.05, 0]], EF = [[-1.07, 1.0, 0.02], [-1.28, 0.86, 0.05], [-1.22, 0.58, 0.1], [-0.86, 0.4, 0.12], [-0.5, 0.42, 0.12], [-0.34, 0.5, 0.1]];
    K.add(aN, tint(U.tubeGeo(K, AF, 0.085, t => 1 - 0.2 * t, 30, 12), C => C.copy(red)), M({ op: 0.7, r: 0.3 }));
    const helix = (c, t0, t1, rad, turns, ph, n) => { const F = [], up = V(0, 0, 1), a = V(), b = V(); for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n, p = c.getPointAt(t), g = c.getTangentAt(t), an = ph + turns * 2 * PI * i / n + 1.1 * sin(i * 0.33 + ph * 2) + 0.7 * sin(i * 0.19 + ph), rd = rad * (1.06 + 0.2 * sin(i * 0.47 + ph)); a.crossVectors(g, up).normalize(); b.crossVectors(g, a).normalize(); F.push([p.x + (a.x * cos(an) + b.x * sin(an)) * rd, p.y + (a.y * cos(an) + b.y * sin(an)) * rd, p.z + (a.z * cos(an) + b.z * sin(an)) * rd]); } return F; };
    const per = K.part(B, 'peri', 'الشعيرات الدموية', 78, 'تحيط بالأنابيب الكلوية، ويعاد إليها امتصاص الماء والمواد المفيدة كالجلوكوز والأملاح المعدنية.', [0, 0, 1], 0.4), peG = sc.add(per, NP), mid = lin(0x8a3a90), pv = (p, r, a, b, n) => { const g = U.tubeGeo(K, p, r, null, n, 6), rg = K.seg(6) + 1, N = g.attributes.position.count / rg - 1; return tint(g, (C, t) => C.copy(a).lerp(mid, min(1, t * 2)).lerp(b, max(0, t * 2 - 1)), (x, y, z, i) => Math.floor(i / rg) / N); };
    const e0 = EF[5], VX = [-0.5, 0.18, -0.2], h1 = helix(cC, 0.1, 0.97, 0.145, 4.5, 0, 42), h2 = helix(cH, 0.03, 0.97, 0.115, 7, 1, 60), h3 = helix(cH, 0.97, 0.05, 0.115, 4.5, 3, 46), h4 = helix(cT, 0.06, 0.9, 0.13, 4.5, 2, 42), h5 = helix(cC, 0.95, 0.15, 0.155, 4, 2.4, 32);
    K.add(peG, U.merge([pv(EF, 0.055, red, red, 40), pv([e0, ...h1.slice().reverse()], 0.026, red, mid, LOW ? 150 : 130), pv([e0, [-0.36, 0.3, 0.1], ...h2, ...h4], 0.027, red, mid, LOW ? 330 : 270), pv([h4[h4.length - 1], [0.6, 0.6, -0.18], ...h3, [-0.36, 0.2, -0.16], VX], 0.03, mid, blu, LOW ? 150 : 140), pv([h1[0], ...h5.slice().reverse(), [-0.36, 0.34, -0.16], VX], 0.028, mid, blu, LOW ? 110 : 100)]), M({ r: 0.32 }));
    K.add(vN, tint(U.tubeGeo(K, [VX, [-0.9, 0.08, -0.2], [-1.3, 0.1, -0.14], [-1.72, 0.22, -0.1]], 0.08, t => 0.7 + 0.4 * t, 30, 12), C => C.copy(blu)), M({ r: 0.32 }));
    /* موضع الوحدة الكلوية داخل الكلية: نسخة صغيرة تمتد بين القشرة والنخاع */
    const nK = sc.add(nep, KD), mini = p => { const a = PY[4], s = 0.18, o = [C0[0] + a.c * (a.r - 0.02), C0[1] + a.s * (a.r - 0.02)]; return p.map(q => { const u = -(q[1] - 0.45) * s * 1.25, v = (q[0] - 0.2) * s * 0.9; return [o[0] - a.c * u - a.s * v, o[1] - a.s * u + a.c * v, 0.05 + (q[2] || 0) * s * 0.6]; }); };
    const gold = lin(0xffd84a), c0 = mini([CC])[0], NM = M({ r: 0.3, glow: 0xc07a10 });
    K.add(nK, U.merge([vt(mini([...PT, ...HL.slice(1), ...DT.slice(1)]), 0.0135, null, gold, 5), vt(mini(DC), 0.022, null, lin(0xffb02e), 5), tint(U.moved(new THREE.SphereGeometry(0.062, 16, 12), c0), C => C.copy(gold))]), NM);

    /* ---- المواد المتحركة ---- */
    const wat = K.part(B, 'water', 'الماء والمواد المفيدة', 79, 'يعاد امتصاص الكثير من الماء المفقود والمواد المفيدة، ومنها الجلوكوز والأملاح المعدنية، إلى الشعيرات الدموية المحيطة بالأنابيب الكلوية.', [0, 0, 1], 0.4), ur = K.part(B, 'urea', 'اليوريا (البولينا)', 78, 'فضلات نيتروجينية تندفع مع الماء إلى محفظة بومان، وتخرج مع البول.', [0, 0, 1], 0.4), rb = K.part(B, 'rbc', 'خلايا الدم الحمراء', 78, 'تبقى في الدم مع البروتينات لأنها أكبر حجما.', [0, 0, 1], 0.4);
    const nW = LOW ? 26 : 44, nU = LOW ? 14 : 22, nR = LOW ? 8 : 12, drop = new THREE.SphereGeometry(1, LOW ? 7 : 10, LOW ? 5 : 8), ms = (p, n, g, m) => { const im = K.inst(p, g, m, Array.from({ length: n }, () => ({ p: [0, 0, 0], s: 0.01 }))); im.frustumCulled = false; im.userData.noOcclude = true; return im; };
    const iW = ms(sc.add(wat, NP), nW, drop, U.MM(K, 0x2fa8ff, { flatBump: true, r: 0.2, ei: 0.25 })), iU = ms(sc.add(ur, NP), nU, drop.clone(), U.MM(K, 0xffe11a, { flatBump: true, r: 0.25, ei: 0.3 })), iR = ms(sc.add(rb, NP), nR, rbc(K), U.MM(K, 0xb3121f, { flatBump: true, r: 0.32, ei: 0.12 })), iK = ms(sc.add(ur, KD), nU, drop.clone(), U.MM(K, 0xffd21a, { flatBump: true, r: 0.2, ei: 0.3 }));
    const seed = Array.from({ length: nW }, () => [R(), R() * 6.28, R() - 0.5, R() - 0.5]), pt = V(0, 0, 0), p2 = V(0, 0, 0), LT = [cC.getLength(), cH.getLength(), cT.getLength()], LS = LT[0] + LT[1] + LT[2], DL = 2.4, bl = curve([...AF, [-0.86, 1.06, 0.31], [-0.6, 0.98, 0.31], [-0.72, 0.82, 0.31], ...EF.slice(0, 5)]);
    /* نقطة على مسار الراشح: 0 إلى 1 داخل الأنابيب، وما بعد 1 في الأنبوب الجامع */
    const along = (s, out) => { if (s >= 1) { const q = min(1, 0.33 + (s - 1) * LS / DL * 0.66); return cD.getPointAt(q, out); } let d = s * LS; if (d < LT[0]) return cC.getPointAt(d / LT[0], out); d -= LT[0]; if (d < LT[1]) return cH.getPointAt(d / LT[1], out); return cT.getPointAt(min(1, (d - LT[1]) / LT[2]), out); };
    const kP = PY.map(p => curve([[p.ap[0], p.ap[1], 0.07], [C0[0] + p.c * (p.q - 0.17), p.s * (p.q - 0.17), 0.03], [0.32, p.s * 0.1, 0.03], [0.46, -0.08, 0.05], [0.68, -0.24, 0.06], [0.76, -0.38, 0.04], [0.78, -0.5, 0.02]]));
    let step = -1, last = null, act = '';
    const pose = t => {
      if (sc.now !== 'nephron') { for (let i = 0; i < nU; i++) { const f = (i / nU + t * 0.11 + seed[i][0] * 0.2) % 1; kP[(i * 3) % 8].getPointAt(f, pt); U.setInst(iK, i, [pt.x + seed[i][2] * 0.03, pt.y + seed[i][3] * 0.03, pt.z], null, [0.026, 0.026 * 1.2, 0.026].map(v => v * sst(0, 0.08, f) * sst(1, 0.94, f))); } return; }
      const END = 1.32, V0 = step === 3 ? 0.03 : 0.05;
      const mv = (im, n, sp, r, reab) => { for (let i = 0; i < n; i++) {
        const s = seed[i], f = (i / n + t * V0 + s[0] * 0.05) % 1, wd = 0.045; let k = r;
        /* البداية: من جدار الكبة إلى حيز المحفظة ثم إلى الأنبوب */
        if (f < 0.12) { const q = f / 0.12, a = s[1], b = 0.25 + 0.12 * ease(min(1, q * 1.8)), e = ease(max(0, (q - 0.4) / 0.6)), ph = s[2] * 2.2; pt.set(CC[0] + cos(a) * cos(ph) * b, CC[1] + sin(a) * cos(ph) * b, 0.12 + 0.2 * abs(sin(ph))); along(0, p2); pt.lerp(p2, e); k *= sst(0, 0.12, q); }
        else { const m = (f - 0.12) / 0.88 * END, ex = reab ? 0.1 + 0.86 * s[0] : 9; along(min(m, reab ? ex : 9), pt); pt.x += s[2] * wd; pt.y += s[3] * wd; pt.z += 0.02 * sin(s[1]);
          /* إعادة الامتصاص: تعبر الجدار إلى الشعيرة المجاورة ثم تختفي في الدم */
          if (m > ex) { const q = min(1, (m - ex) / 0.12), a = s[1]; pt.x += cos(a) * 0.15 * ease(q); pt.y += sin(a) * 0.15 * ease(q); pt.z += 0.08 * ease(q); k *= sst(1, 0.75, q) * (1 + 0.35 * sin(PI * q)); } else if (m > END - 0.04) k *= sst(END, END - 0.04, m); }
        U.setInst(im, i, [pt.x, pt.y, pt.z], null, max(k, 1e-4)); } };
      mv(iW, nW, 0, 0.03, true); mv(iU, nU, 0, 0.032, false);
      for (let i = 0; i < nR; i++) { const f = (i / nR + t * 0.07) % 1; bl.getPointAt(f, pt); U.setInst(iR, i, [pt.x, pt.y, pt.z], [i * 2 + t, i + t * 0.7, i], 0.055 * sst(0, 0.05, f) * sst(1, 0.93, f)); }
    };

    /* ---- التسميات ---- */
    T(kG, 'قشرة الكلية', [-0.86, 0.35, 0.03], [-1.9, 0.6, 0.5]); T(mG, 'نخاع الكلية', [PY[2].bs[0] + 0.12, PY[2].bs[1] - 0.14, 0.05], [-1.8, 1.2, 0.5]); T(pel.children[0], 'حوض الكلية', [0.34, -0.12, 0.08], [1.8, -0.5, 0.6]); T(ure.children[0], 'الحالب', [0.78, -1.1, 0.12], [1.8, -1.2, 0.5]);
    T(aK, 'الشريان الكلوي', [1.25, 0.34, 0.17], [1.9, 0.8, 0.5], true); T(vK, 'الوريد الكلوي', [1.25, 0.1, 0.19], [2, 0.1, 0.5], true); T(nK, 'الوحدة الكلوية', [c0[0], c0[1], 0.12], [-1.9, -0.5, 0.6]);
    T(cpG, 'محفظة بومان', [-0.98, 1.4, 0.1], [-1.2, 2, 0.5]); T(glG, 'الكبة', [-0.76, 0.96, 0.34], [-1.9, 0.9, 0.6]); T(cvG, 'الأنبوب الملتوي', [-0.08, 1.48, 0.08], [0.2, 2.1, 0.5]); T(heG, 'التواء هنلي', [0.0, -1.41, 0.05], [-1, -1.6, 0.5]); T(duG, 'الأنبوب الجامع', [1.16, -0.6, 0.18], [2, -0.6, 0.5]);
    T(aN, 'من الشريان الكلوي', [-1.5, 1.4, 0.1], [-2, 1.6, 0.5], true); T(vN, 'إلى الوريد الكلوي', [-1.4, 0.13, 0], [-2, 0, 0.5], true); T(peG, 'الشعيرات الدموية', h2[Math.round(h2.length * 0.3)], [-1.7, -0.6, 0.5]);

    /* ================= الخطوات ================= */
    B.root.rotation.set(0.05, 0.14, 0);
    const fr = framer(B), KS = ['cortex', 'medulla', 'pelvis', 'ureter', 'artery', 'vein', 'nephron'];
    const MAP = ['whole', 'kidney', 'kidney', 'kidney', 'nephron', 'nephron', 'nephron', 'nephron', 'nephron', 'kidney'];
    const NAMES = [['ureter', 'artery', 'vein'], ['cortex', 'medulla'], ['pelvis', 'ureter', 'medulla'], ['artery', 'vein', 'nephron'], ['capsule', 'glomerulus', 'artery'], ['glomerulus', 'capsule', 'artery'], ['capsule', 'convoluted', 'henle', 'duct'], ['peri', 'convoluted', 'henle', 'vein'], ['duct', 'henle'], ['pelvis', 'ureter']], ALLN = ['capsule', 'glomerulus', 'convoluted', 'henle', 'duct', 'peri', 'artery', 'vein'], NS = [...ALLN, 'water', 'urea', 'rbc'];
    const VIEW = { 4: [[-0.75, 0.95, 0], 0.95], 5: [[-0.8, 0.95, 0], 1.0], 9: [[0.35, -0.45, 0], 1.35] }, FIT = { kidney: [[0.12, 0, 0], 1.72], whole: [[0.12, 0, 0], 1.72], nephron: [[0, 0.02, 0], 1.85] };
    const go = (i, a) => {
      step = i; act = a || 'all'; sc.set(MAP[i] || (act !== 'all' ? sc.of(act) : 'kidney')); const n = i < 0 ? (sc.now === 'nephron' ? ALLN : KS) : NAMES[i];
      B.parts.forEach(p => { p.userData.mute = n.indexOf(p.userData.key) < 0 && p.userData.key !== act; }); sc.mute(null); const v = VIEW[i] || FIT[sc.now]; fr.go(v[0], v[1] * (LOW ? 0.9 : 1)); if (!B.upd || last === null) pose(3.4);
    };
    K.idle(B, t => { last = t; pose(t); fr.tick(t); });
    B.root.userData.onActive = k => { if (step < 0) go(-1, k); };
    K.views(B, {
      xray: ['cortex', 'medulla', 'capsule', 'convoluted'],
      cutaway: { parts: ['cortex', 'medulla', 'nephron', 'capsule', 'glomerulus'], normal: [0, 0, -1], point: [0, 0, ZK] },
      steps: [
        { caption: 'الكلية تشبه حبة الفاصولياء في شكلها، وتقوم بترشيح الفضلات والماء والأملاح من الدم.', sourcePage: 78, parts: KS },
        { caption: 'تنقسم الكلية إلى منطقتين مختلفتين: طبقة خارجية تعرف بالقشرة، وأخرى داخلية تعرف بالنخاع، وتحوي كلتاهما أنابيب مجهرية وأوعية دموية.', sourcePage: 78, parts: ['cortex', 'medulla'] },
        { caption: 'في وسط الكلية منطقة تسمى حوض الكلية، تصب فيها الأنابيب الجامعة للبول.', sourcePage: 78, parts: ['pelvis', 'ureter', 'medulla', 'urea'] },
        { caption: 'تحتوي كل كلية على حوالي مليون وحدة ترشيح تسمى وحدات كلوية (نفرونات)، ينقل إليها الشريان الكلوي الغذاء والفضلات ثم يتفرع إلى أوعية أصغر فأصغر.', sourcePage: 78, parts: ['artery', 'vein', 'nephron', 'cortex', 'medulla'] },
        { caption: 'الترشيح: الدم في الكبة تحت تأثير ضغط كبير، فيندفع الماء والمواد الذائبة فيه، ومنها اليوريا، خلال جدار الشعيرات الدموية إلى محفظة بومان.', sourcePage: 78, parts: NS },
        { caption: 'تبقى الجسيمات الأكبر حجما في الدم، ومنها البروتينات وخلايا الدم الحمراء.', sourcePage: 78, parts: ['glomerulus', 'rbc', 'artery', 'capsule', 'peri', 'vein'] },
        { caption: 'يندفع السائل الراشح من محفظة بومان خلال الأنابيب الملتوية إلى التواء هنلي، ثم إلى الأنبوب الجامع.', sourcePage: 79, parts: NS },
        { caption: 'إعادة الامتصاص: يعود الكثير من الماء المفقود والمواد المفيدة، ومنها الجلوكوز والأملاح المعدنية، إلى الشعيرات الدموية المحيطة بالأنابيب الكلوية.', sourcePage: 79, parts: NS },
        { caption: 'تمر السوائل الزائدة والسموم إلى الأنبوب الجامع، وتسمى هذه المواد والفضلات البول. وترشح كل كلية نحو 180 L من الدم يوميا، لكنها تنتج 1.5 L فقط من البول.', sourcePage: 79, parts: ['duct', 'urea', 'henle', 'convoluted'] },
        { caption: 'يخرج البول من الكلية عبر قناة الحالب، ويخزن بعد ذلك في المثانة، ليخرج من الجسم عبر قناة مجرى البول.', sourcePage: 79, parts: ['pelvis', 'ureter', 'urea', 'cortex', 'medulla'] }
      ],
      onStep: i => go(i)
    });
    go(-1);
  });
})();
