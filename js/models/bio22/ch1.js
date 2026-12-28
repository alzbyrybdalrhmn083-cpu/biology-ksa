/* =====================================================================
 * biology-ksa — js/models/bio22/ch1.js
 * مجسمات الفصل 1 من «الأحياء 2-2» (الجهازان الهيكلي والعضلي)
 *   b22_1_1  الهيكل العظمي (الشكل 1-1، ص 12) ومعه عظم طويل مقطوع ونظام هافرس (الشكل 1-2، ص 13) وأنواع المفاصل (الجدول 1-1، ص 16)
 *   b22_1_2  القطعة العضلية وانزلاق خيوط الأكتين (الشكل 1-7، ص 21)
 * كل اسم وتعليق من نص الكتاب مع صفحته. يحمل كسولا عبر registry.js.
 * الأسطح العضوية تولد عند البناء من حقول مسافة بأدوات util.js، بلا ملفات ولا صور.
 * ===================================================================== */
(function () {
  'use strict';
  const D = window.BioModels21.define, U = window.BioModels22, THREE = window.THREE;
  const LOW = U.LOW, { abs, min, max, sqrt, hypot, sin, cos, PI } = Math;
  const { cl, sst, ell, rc, tri, smin, smax, uni, cut, shaft, sym, net, geom, lin, boneTone, flat, both, tint, sweep, digit, section, quiet, framer, mix } = U;

  /* ================= تشريح الهيكل (بالسنتيمتر: x جانبي، y من الأرض، z إلى الأمام) ================= */
  /* الجمجمة بلا الفك السفلي: قبو، وجبهة، وحجاجان، وقوسان وجنيان، وفتحة الأنف، والفك العلوي */
  const cranium = (() => {
    const vault = uni(3, ell(0, 168.4, -1.4, 7.4, 7.6, 9), ell(0, 166.2, -5, 6.4, 5.8, 5.6), ell(0, 168.6, 3.2, 6, 5.8, 4.9), ell(0, 163.4, -2, 6, 3.4, 6.4));
    const face = uni(1.3,
      sym(uni(0.9, rc([0.8, 166.3, 7.8], [3.4, 167, 7.3], 0.75, 0.75), rc([3.4, 167, 7.3], [5.7, 165.4, 5.2], 0.75, 0.6))),
      sym(uni(0.8, rc([5.6, 165.2, 5.3], [5.4, 162.2, 5.7], 0.6, 0.95), rc([2.6, 161.2, 6.8], [5.4, 162.1, 5.6], 1, 1.05), rc([5.4, 162.1, 5.6], [6.9, 162.5, 2.4], 0.95, 0.55, [0.7, 1, 1]), rc([6.9, 162.5, 2.4], [6.9, 162.9, -1], 0.6, 0.7, [0.6, 1, 1]))),
      sym(rc([0.35, 166.2, 7.2], [0.45, 163.4, 8.7], 0.95, 0.72)), sym(rc([1.5, 163.6, 7.7], [1.9, 160.3, 7.4], 0.55, 0.8)),
      ell(0, 160.6, 4.4, 3.6, 3, 3.6), rc([-1.5, 159, 6.4], [1.5, 159, 6.4], 1.3, 1.3), sym(rc([1.5, 159, 6.4], [2.9, 159, 2.6], 1.2, 1)), sym(rc([6.1, 162, -2.6], [5.6, 159.4, -2.9], 1.3, 0.8)));
    const body = (x, y, z) => smin(smax(vault(x, y, z), -sym(ell(8.9, 164.8, 3.4, 2.7, 3.6, 3.2))(x, y, z), 1.6), face(x, y, z), 1.1);
    return cut(0.45, body,
      sym(uni(0.8, ell(3.35, 164.2, 7.8, 1.9, 1.7, 2.5), ell(2.7, 164.1, 5.6, 1.2, 1.1, 1.8))),
      uni(0.5, sym(ell(0.55, 160.9, 8.2, 0.62, 0.95, 2.6)), ell(0, 161.7, 8.4, 0.62, 1.2, 2.4)), sym(ell(4.6, 160.6, 3, 0.9, 1.6, 2)));
  })();
  const jaw = uni(0.8, rc([-1.2, 154.4, 7.3], [1.2, 154.4, 7.3], 1.05, 1.05), rc([-1.5, 156, 6.6], [1.5, 156, 6.6], 0.75, 0.75),
    sym(uni(0.7, rc([1.2, 154.5, 7.2], [4.6, 155.2, 1.6], 1.05, 1, [0.72, 1.25, 1]), rc([1.6, 156, 6.4], [4.4, 156.6, 1.8], 0.7, 0.75, [0.8, 1, 1]), rc([4.7, 155.6, 1], [5.4, 161.4, -1], 1.15, 1, [0.5, 1, 1.35]), rc([5.3, 160.6, -1], [5.6, 162.3, -1.5], 0.6, 0.72), rc([5.1, 159.6, 0.6], [5.5, 162.2, 1.3], 0.8, 0.4, [0.5, 1, 1]))));
  /* منحنيات العمود الفقري الأربعة: عنقي، صدري، قطني، عجزي */
  const SP = new THREE.CatmullRomCurve3([[161, -1.4], [154.5, 0], [148, -1.8], [140, -5], [131, -6.6], [122, -5.2], [114, -1.6], [107.5, 0.5], [100.9, -1.2]].map(p => new THREE.Vector3(0, p[0], p[1])), false, 'centripetal');
  const spAt = y => { let a = 0, b = 1; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (SP.getPoint(m).y > y) a = m; else b = m; } return SP.getPoint(a).z; };
  /* فقرة: جسم مخصر، وقوس حول القناة، وناتئ شوكي وناتئان مستعرضان */
  function vertebra(o) {
    const bd = (x, y, z) => { const q = hypot(x, z * o.dz) - o.R * (0.86 + 0.14 * (y / o.H) * (y / o.H)), w = abs(y) - o.H + 0.22; return min(max(q, w), 0) + hypot(max(q, 0), max(w, 0)) - 0.22; }, zb = -o.R / o.dz;
    return cut(0.3, uni(0.55, bd, sym(rc([o.R * 0.7, 0.2, zb * 0.7], [o.R * 0.8, 0.1, zb - 1], 0.5, 0.55)), sym(rc([o.R * 0.8, 0, zb - 1.1], [0, -0.2, zb - 2.2], 0.6, 0.55, [1, 1.3, 1])),
      rc([0, -0.2, zb - 2.1], [0, o.sy, zb - o.sl], 0.52, 0.46, [0.6, o.sh, 1]), sym(rc([o.R * 0.8, 0.1, zb - 1.1], [o.tw, o.ty, zb - o.tz], 0.55, 0.48, [1, 1, 0.8])), sym(rc([o.R * 0.78, -o.H * 1.1, zb - 1.3], [o.R * 0.78, o.H * 1.1, zb - 1.1], 0.42, 0.42))),
      rc([0, -4, zb - 0.95], [0, 4, zb - 0.95], 0.72, 0.72));
  }
  const V_C = vertebra({ R: 1.25, dz: 1.25, H: 0.66, sl: 3.6, sy: -0.7, sh: 1, tw: 2.6, ty: -0.1, tz: 0.4 }), V_T = vertebra({ R: 1.5, dz: 1, H: 0.92, sl: 4.9, sy: -2.4, sh: 1.2, tw: 3, ty: 0.3, tz: 2 }), V_L = vertebra({ R: 2.3, dz: 1.25, H: 1.16, sl: 5, sy: -0.4, sh: 2.1, tw: 4.1, ty: 0.2, tz: 1.3 });
  const sacrum = cut(0.5, uni(1.2, rc([-1.6, 99.6, -2.2], [1.6, 99.6, -2.2], 1.5, 1.5), sym(tri([0, 99.4, -2.6], [4.6, 98.8, -4.2], [0, 92, -7.4], 0.95)), rc([0, 93.6, -7], [0, 90.2, -6.6], 1, 0.6), rc([0, 89.8, -6.5], [0, 87.4, -5], 0.55, 0.3)),
    ...[0, 1, 2, 3].map(i => sym(rc([1.9 - i * 0.22, 97.6 - i * 1.7, -1 - i * 1.1], [1.9 - i * 0.22, 97.2 - i * 1.7, -7 - i], 0.42 - i * 0.04, 0.3))));
  /* عظم الحوض: جناح مقعر، وحق عميق، وعانة وورك تحصران ثقبا */
  const hip = (() => {
    const A = [8.4, 94.6, -0.4], C = [[12.4, 99.4, 5.6], [14, 103.4, 2.8], [13.6, 105.8, -1.2], [10.6, 105.6, -4.6], [6.6, 102.4, -6.8], [5.4, 98.4, -6.6]];
    const T = [0, 1, 2, 3, 4].map(i => tri(A, C[i], C[i + 1], LOW ? 0.76 : 0.68)), blade = (x, y, z) => min(T[0](x, y, z), T[1](x, y, z), T[2](x, y, z), T[3](x, y, z), T[4](x, y, z)) + 0.12 * sin(x * 0.8) * sin(y * 0.7), crest = T.map((t, i) => rc(C[i], C[i + 1], 0.78, 0.78)), rim = (x, y, z) => min(crest[0](x, y, z), crest[1](x, y, z), crest[2](x, y, z), crest[3](x, y, z), crest[4](x, y, z));
    return cut(0.5, uni(1.4, blade, rim, rc([11.9, 97.6, 4.6], [10.4, 95, 2.6], 0.8, 1.2), rc([5.6, 98, -5.8], [8.8, 93, -2], 1.2, 1.7), ell(9.6, 92.2, 0.6, 3.3, 3.6, 3.4), rc([8.2, 92.6, 3], [1.8, 89.4, 6.4], 1.3, 0.9), rc([1.45, 89.6, 6.3], [1.5, 86.6, 5.8], 0.95, 0.8), rc([1.6, 86.4, 5.6], [5.8, 82.4, 0.6], 0.75, 0.9, [0.8, 1, 1]), rc([9, 90.6, -1.8], [6.6, 83.4, -2], 1.8, 1.7), rc([6.6, 83, -2], [5.8, 82, 0.4], 1.6, 1)),
      ell(11.9, 91.7, 1.5, 3.1, 2.9, 2.9));
  })();
  const scap = cut(0.4, uni(1, tri([7.6, 144.6, -8.6], [8.8, 127.6, -10.6], [15, 141.2, -4.6], LOW ? 0.62 : 0.52), rc([7.5, 144.4, -8.7], [8.8, 127.8, -10.7], 0.5, 0.75), rc([8.8, 127.8, -10.7], [14.6, 139.4, -5], 0.7, 0.85), rc([7.6, 144.6, -8.6], [13.6, 143.4, -5], 0.42, 0.6), rc([7.9, 140.6, -10], [14, 144.2, -8], 0.5, 0.75, [1, 1.3, 1]), rc([14, 144.2, -8], [17.6, 146.3, -3.4], 0.95, 0.85, [1, 0.7, 1]), rc([13.6, 142.6, -3.8], [13.4, 144.2, -0.6], 0.85, 0.75), rc([13.4, 144.2, -0.6], [14.8, 142.9, 1.2], 0.75, 0.62), ell(15.2, 141.3, -4, 1, 2.2, 1.6)), ell(17.6, 142.2, -3, 2.3, 2.6, 2.4));
  /* عظام الطرفين بإحداثيات محلية تبدأ من المفصل */
  const humerus = cut(0.5, uni(1.3, ell(-0.7, -0.2, 0, 2.15, 2.2, 2.15), ell(1.5, -0.9, 0.4, 1.4, 1.9, 1.5), shaft([[0.6, -1.6, 0, 1.65], [0.95, -7, 0, 1.2], [0.7, -15, 0.05, 1.08], [0.4, -24, 0.1, 1.02]]), rc([0.4, -24, 0.1], [0, -29.2, 0.2], 1.05, 1.1, [1.5, 1, 0.8]), rc([-2.9, -29.4, -0.2], [2.4, -29.4, 0], 0.85, 0.8), rc([-1.9, -30.5, 0.4], [1.9, -30.5, 0.4], 1.2, 1.05)), ell(-0.5, -29, -1.7, 1.2, 1.4, 0.9), rc([-0.6, -30.6, 1.9], [-0.6, -30.6, 2.2], 0.45, 0.45), rc([0.35, -32, -1], [0.35, -32, 2], 0.35, 0.35));
  const ulna = cut(0.35, uni(0.8, rc([-0.7, 1, -1.9], [-0.7, -1.4, -1.6], 1.05, 1.1), rc([-0.7, -2, -1], [-0.6, -2.6, 0.9], 1, 0.6), shaft([[-0.6, -2, -0.9, 1.15], [-0.9, -7, -0.85, 0.82], [-1.2, -14, -0.5, 0.68], [-1.7, -23.2, 0, 0.55]]), ell(-1.7, -23.8, 0, 0.8, 0.8, 0.8), rc([-2.2, -24, -0.2], [-2.3, -25, -0.3], 0.35, 0.25)), rc([-3, 0.2, 0.2], [2, 0.2, 0.2], 1.35, 1.35));
  const radius = cut(0.4, uni(0.7, (x, y, z) => { const q = hypot(x - 1.75, z - 0.2) - 0.95, w = abs(y + 2.2) - 0.35; return min(max(q, w), 0) + hypot(max(q, 0), max(w, 0)) - 0.2; }, rc([1.75, -2.4, 0.2], [1.5, -4.4, 0.1], 0.72, 0.7), ell(1.15, -5, 0.3, 0.75, 1.1, 0.8), shaft([[1.5, -4.4, 0.1, 0.7], [1.95, -9, 0.2, 0.76], [1.95, -14, 0.2, 0.8], [1.4, -19, 0.1, 0.88], [0.9, -22.2, 0, 1.05]]), rc([-0.1, -24, 0], [1.6, -23.8, 0], 1.05, 1.15, [1, 1, 0.75]), rc([1.9, -24, 0], [2, -25.2, 0], 0.55, 0.35)), ell(0.5, -26.2, 0, 1.7, 1.2, 1.1));
  /* الساق: فخذ وقصبة وشظية ورضفة وقدم (إحداثيات الجسم) */
  const femur = cut(0.5, uni(1.6, ell(9.9, 92.1, 1.2, 2.4, 2.4, 2.4), rc([10.6, 91.4, 1], [14.2, 87.6, -0.2], 1.35, 1.7), ell(15.5, 89.6, -1, 1.7, 2.6, 1.9), shaft([[14.5, 87, -0.4, 1.9], [14, 81, 0.7, 1.55], [13, 72, 1.5, 1.42], [11.6, 63, 1.4, 1.45], [10.2, 55, 0.6, 1.65]]), rc([10.2, 56, 0.6], [9.3, 51.4, 0.2], 1.6, 2.4, [1.25, 1, 0.9]), ell(6.6, 49.6, -0.6, 2, 2.5, 3.1), ell(11.4, 49.7, -0.6, 2, 2.4, 3)), rc([9, 46.6, -5], [9, 48.4, 1.6], 0.8, 0.7), ell(12.6, 85.6, -3, 0.5, 0.8, 0.8));
  const shin = (() => {
    const t = uni(1.4, ell(6.8, 45.2, -0.6, 2.6, 1.5, 2.5), ell(11.2, 45.2, -0.6, 2.5, 1.5, 2.5), shaft([[9, 44, -0.2, 2.6], [9, 39, 0.2, 1.75], [9, 31, 0.4, 1.45], [9, 21, 0.2, 1.18], [9.05, 14, -0.1, 1.3], [9.1, 10.4, -0.4, 1.75]]), ell(9, 41.2, 1.8, 0.9, 1.6, 0.9), rc([7.6, 10, -0.4], [7.3, 7, -0.3], 1, 0.75));
    const f = uni(0.8, ell(13.2, 41.8, -2, 1.1, 1.4, 1.1), shaft([[13.1, 40.6, -2, 0.62], [12.7, 26, -1.7, 0.6], [11.7, 9, -0.9, 0.7]]), ell(11.6, 7, -0.8, 0.8, 1.8, 1)); return (x, y, z) => min(t(x, y, z), f(x, y, z));
  })();
  const patella = ell(9.1, 50.4, 3.7, 2, 2.2, 0.95);
  const foot = cut(0.3, uni(0.5, uni(1, ell(9.3, 6.4, -0.6, 1.8, 1.6, 2.6), ell(8.8, 5.6, 2, 1.3, 1.2, 1)), uni(1, ell(9.9, 3.3, -4.8, 1.6, 2, 2.7), rc([10, 2.6, -6], [10.2, 3.6, 0.6], 1.6, 1.3)), ell(8.5, 5, 3.7, 1.8, 1.4, 0.75), ell(11.6, 3.4, 3, 1.35, 1.2, 1.6), ell(7.4, 4.2, 5.4, 0.95, 1.35, 1), ell(9, 4.4, 5.3, 0.75, 1.2, 0.95), ell(10.3, 4.1, 5.3, 0.72, 1.1, 1)), rc([13, 3.8, 1], [10.6, 5.2, 1.4], 0.3, 0.25));
  /* مسارات الأضلاع: [ارتفاع المنشأ، نصف العرض، نهاية العظم (x, y, z)] */
  const RIBS = [[146.6, 5.4, 4.4, 141.6, 4.4], [144.2, 8, 6.2, 137.4, 6.8], [141.8, 10, 7.2, 133.4, 8.4], [139.4, 11.4, 8, 129.4, 9.2], [137, 12.4, 8.8, 125.4, 9.5], [134.6, 13.1, 9.8, 121.4, 9.2], [132.2, 13.4, 10.8, 117.8, 8.3], [129.8, 13.3, 11.4, 114.8, 6.9], [127.4, 12.9, 11.8, 112.2, 5], [125, 12.2, 11.6, 110.4, 2.6], [122.6, 10.8, 10.7, 110.6, -2.4], [120.2, 8.2, 8, 111.8, -6.2]];
  const ribPts = (R, i) => { const y = R[0], z = spAt(y), w = R[1], dy = y - R[3]; return i > 9 ? [[2, y, z - 1.4], [4, y - 0.2, z - 3.2], [w * 0.8, y - dy * 0.45, z - 3.4], [R[2], R[3], R[4]]] : [[1.9, y + 0.2, z - 1.2], [3.9, y + 0.3, z - 3.1], [w * 0.68, y - dy * 0.16, z - 3.5], [w * 0.96, y - dy * 0.42, mix(z - 2, R[4], 0.28)], [w, y - dy * 0.68, mix(z, R[4], 0.55)], [mix(w, R[2], 0.45), y - dy * 0.9, mix(z, R[4], 0.88)], [R[2], R[3], R[4]]]; };
  const sternum = uni(0.8, rc([-1.7, 142.6, 5.1], [1.7, 142.6, 5.1], 1.5, 1.5, [1, 1, 0.5]), rc([0, 142, 5.4], [0, 138.6, 6.6], 2.2, 1.5, [1, 1, 0.42]), rc([0, 138, 6.8], [0, 128.4, 9.4], 1.5, 1.95, [1, 1, 0.42]), rc([0, 127, 9.5], [0, 123.6, 9.2], 0.9, 0.35, [1, 1, 0.6]));

  /* التفكيك: الهيكل المحوري ثابت، والطرفي يبتعد عنه، والعظم المقطوع ونظام هافرس ينفصلان إلى اليمين */
  const EX1 = { order: ['ribs'], axis: [0, 0, 1], gap: 0.04, fixed: ['spine', 'skull', 'compact', 'osteon'],
    out: { girdle: [0, 0.35, -1], arms: [0, -0.2, 1], pelvis: [0, -0.15, 1], legs: [0, -1, 0], cartilage: [0, 0.2, 1], ligament: [0, 0, 1], periosteum: [1, 0, 0], spongy: [0, 0, 1], redMarrow: [0, 1, 0.4], yellowMarrow: [0, 0, 1], canal: [0, 1, 0], osteocyte: [0.4, 0, 1] } };

  D('b22_1_1', {
    name: 'الهيكل العظمي وتركيب العظم', chapter: 1, lesson: '1-1', sourcePage: 12, explode: EX1,
    alt: 'مجسم للهيكل العظمي الكامل: الهيكل المحوري بلون عاجي (الجمجمة والعمود الفقري والأضلاع والقص) والهيكل الطرفي بلون أزرق (الطرفان وعظام الكتف والحوض)، ومعه عظم طويل مقطوع يظهر العظم الكثيف والإسفنجي والنخاع، وقطعة مكبرة من نظام هافرس.'
  }, (K, B) => {
    const PAL = K.PAL, S = 0.02, SK = [-0.86, -1.76, 0];
    const AX = boneTone(0xf0d9a4, 0x6e3c18), AP = boneTone(0x92b9cf, 0x173d58);
    /* توهج الإبراز بلون دافئ خافت حتى لا تبيض ألوان الرؤوس عند اختيار الجزء */
    const bone = o => { const m = U.vc(K, Object.assign({ r: 0.55, m: 0.04 }, o || {})); m.emissive.copy(lin((o && o.glow) || 0x7a5a30)); m.userData.baseEmis = m.emissive.clone(); return m; };
    const sk = p => { const g = new THREE.Group(); g.scale.setScalar(S); g.position.set(SK[0], SK[1], SK[2]); p.add(g); return g; };
    const X = (x, y, z) => [SK[0] + x * S, SK[1] + y * S, SK[2] + z * S];
    const ZC = -1.5;   /* مستوى المقطع التاجي (سم) */

    /* ١ الجمجمة */
    const skull = K.part(B, 'skull', 'الجمجمة', 12, 'من عظام الهيكل المحوري. عظامها من النوع المسطح، وتحمي الدماغ، وترتبط معظمها بمفاصل درزية لا تتحرك.', [0, 1, 0], 0.4), gS = sk(skull);
    const cav = (x, y, z) => max(cranium(x, y, z), -ell(0, 169.5, -2, 6.4, 5.6, 7.4)(x, y, z));
    const inner = new THREE.SphereGeometry(1, K.seg(30), K.seg(20)); inner.index.array.reverse(); inner.attributes.normal.array.forEach((v, i, a) => { a[i] = -v; }); U.moved(inner, [0, 169.5, -2], null, [6.4, 5.6, 7.4]); tint(inner, AX, () => 0.45);
    const teeth = []; const tooth = new THREE.SphereGeometry(1, 7, 5);
    for (let i = 0; i < 14; i++) { const u = (i - 6.5) / 6.5, a = u * 1.28, x = 3.05 * sin(a), z = 3.4 + 4.35 * cos(a), w = abs(u) > 0.55 ? 0.42 : 0.3; [[157.75, 0.62], [156.75, 0.55]].forEach((q, j) => teeth.push(U.moved(tooth.clone(), [x * (j ? 0.95 : 1), q[0], z - j * 0.2], [0, a, 0], [w, q[1], abs(u) > 0.55 ? 0.45 : 0.25]))); }
    tooth.dispose();
    const skG = [net(cranium, [-8.6, 156, -11.6], [8.6, 177, 10.4], 0.7, AX, 2.4), net(jaw, [-7.4, 152, -4], [7.4, 163.8, 9.4], 0.62, AX, 1.1), inner, section(cav, [-8.6, 156, 0], [8.6, 177, 0], ZC - 0.02, 0.4, 0.26, 0xfbeecb, 0xc98a52, 0x7d3a26)];
    skG.push(tint(U.merge(teeth), flat(0xfffaf0)));
    K.add(gS, U.merge(skG), bone());
    /* الدرزات: خطوط متعرجة على سطح القبو */
    const onVault = (x, y, z) => { const c = [0, 167, -1]; let a = 4, b = 16, l = hypot(x - c[0], y - c[1], z - c[2]); const u = [(x - c[0]) / l, (y - c[1]) / l, (z - c[2]) / l]; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (cranium(c[0] + u[0] * m, c[1] + u[1] * m, c[2] + u[2] * m) < 0) a = m; else b = m; } return [c[0] + u[0] * a, c[1] + u[1] * a, c[2] + u[2] * a]; };
    const seam = (f, n) => { const p = []; for (let i = 0; i <= n; i++) p.push(onVault(...f(i / n, (i % 2 ? 1 : -1) * 0.34))); return U.tubeGeo(K, p, 0.13, null, n * 1.7, 5); };
    const sutM = U.MM(K, 0x7a3d1d, { flatBump: true, r: 0.5 });
    K.add(gS, U.merge([
      seam((t, j) => { const a = (t - 0.5) * 3.3; return [7 * sin(a), 167 + 7.5 * cos(a), 2.4 + 1.2 * cos(a) + j]; }, 44),
      seam((t, j) => [j, 175 - 7 * t * t, 3 - 11.5 * t], 30),
      seam((t, j) => { const u = (t - 0.5) * 2; return [6.4 * u, 168.4 - 4.4 * abs(u) + j, -10 + 2.2 * u * u]; }, 32),
      ...[1, -1].map(s => seam((t, j) => [s * 7, 164.6 + 3.6 * sin(PI * t) + j * 0.6, 2.4 - 8 * t], 22))]), sutM);
    K.lab(skull, 'الجمجمة', X(5, 171, 4), [SK[0] + 0.9, 1.75, 0.5]);

    /* ٢ العمود الفقري: 24 فقرة فوق العجز والعصعص، بمنحنياته */
    const spine = K.part(B, 'spine', 'العمود الفقري', 12, 'من عظام الهيكل المحوري. عظامه غير منتظمة، ويحمي النخاع الشوكي ويدعم الجسم.', [0, 0, -1], 0.4), gV = sk(spine);
    const vT = [net(V_C, [-3.4, -1.7, -5.6], [3.4, 1.3, 1.5], 0.54, AX, 0.8), net(V_T, [-3.8, -3.8, -7.2], [3.8, 1.7, 1.9], 0.68, AX, 0.9), net(V_L, [-5, -2, -8], [5, 2, 2.3], 0.8, AX, 1)];
    const L = SP.getLength(), vs = [], discs = [], vK = i => i < 7 ? 0.86 + i * 0.03 : i < 19 ? 0.88 + (i - 7) * 0.024 : 0.98 + (i - 19) * 0.03, vH = i => (i < 7 ? 1.62 : i < 19 ? 2.3 : 2.86) * vK(i); let s = 0.5, sum = 0; for (let i = 0; i < 24; i++) sum += vH(i); const fit = (L - 0.6) / sum;
    for (let i = 0; i < 24; i++) {
      const ty = i < 7 ? 0 : i < 19 ? 1 : 2, k = vK(i) * mix(1, fit, 0.6), h = vH(i) * fit, p = SP.getPointAt(min(1, (s + h / 2) / L)), t = SP.getTangentAt(min(1, (s + h / 2) / L)), pitch = Math.atan2(-t.z, -t.y);
      vs.push(U.moved(vT[ty].clone(), [0, p.y, p.z], [pitch, 0, 0], [k * (i < 1 ? 1.25 : 1), vK(i) * fit, k])); s += h;
      const q = SP.getPointAt(min(1, s / L)), R = (ty === 0 ? 1.12 : ty === 1 ? 1.42 : 2.2) * k * 1.02;
      discs.push(U.moved(new THREE.CylinderGeometry(R, R, 0.6 * fit, LOW ? 10 : 16, 1), [0, q.y, q.z], [pitch, 0, 0], [1, 1, ty === 1 ? 1 : 0.8]));
    }
    vT.forEach(g => g.dispose());
    K.add(gV, U.merge([...vs, net(sacrum, [-6.4, 86.6, -9.6], [6.4, 101.8, 0.2], 0.55, AX, 1.2)]), bone());
    K.lab(spine, 'العمود الفقري', X(0, 112, 0), [SK[0] - 1.1, 0.4, 0.5]);

    /* ٣ القص والأضلاع: 12 زوجا */
    const ribs = K.part(B, 'ribs', 'الأضلاع والقص', 12, 'من عظام الهيكل المحوري: 24 ضلعا وعظم القص. يحمي القفص الصدري القلب والرئتين وأعضاء أخرى.', [0, 0, 1], 0.4), gR = sk(ribs);
    const rg = RIBS.map((R, i) => sweep(K, ribPts(R, i), i > 9 ? 16 : 29, 7, u => { const e = 0.82 + 0.25 * sst(0.6, 1, u); return [0.68 * e, 0.36 * (1.1 - 0.1 * u)]; }, AX));
    K.add(gR, U.merge([...rg.map(both), net(sternum, [-4, 122.6, 3.4], [4, 145, 11.4], 0.46, AX, 1)]), bone({ double: true }));
    K.lab(ribs, 'الأضلاع والقص', X(10, 127, 9), [SK[0] + 0.95, 0.75, 0.6]);

    /* ٤ عظام الكتف: الترقوة ولوح الكتف */
    const girdle = K.part(B, 'girdle', 'عظام الكتف', 12, 'من الهيكل الطرفي: الترقوة (2) والكتف (2).', [0, 0.4, -1], 0.4), gG = sk(girdle);
    K.add(gG, both(U.merge([net(scap, [5.6, 125.6, -12.6], [19.8, 148, 3], 0.62, AP, 1.1, 1.3), sweep(K, [[2.2, 143.6, 5.4], [5.5, 144.4, 6.2], [10, 145.6, 3.4], [14, 146.8, -0.6], [17, 146.8, -2.6]], 26, 10, u => [0.62 + 0.35 * sst(0.25, 0, u), 0.62 + 0.5 * sst(0.7, 1, u)], AP)])), bone({ double: true, glow: 0x2f5f80 }));

    /* ٥ الطرف العلوي: مجموعات مفصلية (الكتف ← المرفق ← دوران الكعبرة ← الرسغ) */
    const arms = K.part(B, 'arms', 'الطرف العلوي', 12, 'من الهيكل الطرفي: العضد والكعبرة والزند ورسغ اليد والمشط والسلاميات.', [0, 0, 1], 0.4), gA = sk(arms), armM = bone({ glow: 0x2f5f80 });
    const hum = net(humerus, [-4.6, -32.2, -2.8], [4, 2.6, 2.8], 0.78, AP, 1.1), uln = net(ulna, [-3.4, -25.8, -3.4], [1.4, 2.4, 2.2], 0.6, AP, 0.8), rad = net(radius, [-1.8, -26, -1.8], [3.4, -1.2, 2], 0.6, AP, 0.8), hand = handGeo(K, AP);
    const J = [1, -1].map(sd => {
      const flip = new THREE.Group(), sh = new THREE.Group(), el = new THREE.Group(), pr = new THREE.Group(), wr = new THREE.Group(); flip.scale.x = sd; gA.add(flip); flip.add(sh); sh.add(el); el.add(pr); pr.add(wr);
      sh.position.set(17.9, 142.2, -2.8); el.position.set(0, -30.3, 0.2); pr.position.set(1.75, -2.2, 0.2); wr.position.set(-1.2, -23.2, -0.2);
      K.add(sh, hum, armM); K.add(el, uln, armM); K.add(pr, rad, armM, [-1.75, 2.2, -0.2]); K.add(wr, hand, armM); return { sh, el, pr, wr };
    });
    const axP = new THREE.Vector3(-3.45, -21.6, -0.2).normalize();
    const arm = (swing, abd, flex, twist, glide) => J.forEach(j => { j.sh.rotation.set(-swing, 0, 0.1 + abd); j.el.rotation.set(-flex, 0, 0.07); j.pr.quaternion.setFromAxisAngle(axP, -twist); j.wr.position.z = -0.2 + glide; j.wr.rotation.x = -glide * 0.35; });
    arm(0, 0, 0.08, 0, 0);
    K.lab(arms, 'الطرف العلوي', X(-21, 118, 0), [SK[0] - 1.25, 0.1, 0.4]);

    /* ٦ عظام الحوض */
    const pelvis = K.part(B, 'pelvis', 'عظام الحوض', 12, 'من عظام الهيكل الطرفي، ويدعم الحوض الجسم مع الساقين والعمود الفقري، ويوجد في عظامه نخاع أحمر.', [0, 0, 1], 0.4), gP = sk(pelvis);
    K.add(gP, both(net(hip, [0.4, 80.2, -8.8], [15.6, 107.4, 8.2], 0.72, AP, 1.3, 1.42)), bone({ glow: 0x2f5f80 }));

    /* ٧ الطرف السفلي */
    const legs = K.part(B, 'legs', 'الطرف السفلي', 12, 'من الهيكل الطرفي: الفخذ والرضفة والقصبة والشظية والكاحل والمشط والسلاميات.', [0, -1, 0], 0.4), gL = sk(legs);
    const toes = []; for (let i = 0; i < 5; i++) { const a = [7.2 + i * 1.2, 3.8 - i * 0.35, 6.4 - i * 0.55], b = [6.6 + i * 1.95, 1.5, 12.6 - i * 0.75], r = i ? 0.62 : 0.98; toes.push(digit(K, a, b, r, AP)); let p = b, n = i ? 3 : 2; for (let q = 0; q < n; q++) { const l = (i ? 1.75 - q * 0.42 : 2.5 - q * 0.5) * (1 - i * 0.05), e = [p[0] + 0.08 * i, max(0.6, p[1] - 0.3), p[2] + l]; toes.push(digit(K, [p[0], p[1], p[2] + 0.12], e, r * (0.92 - q * 0.12), AP)); p = e; } }
    K.add(gL, both(U.merge([net(femur, [3.8, 46, -4.8], [18, 95.2, 4], 0.98, AP, 1.5), net(shin, [3.6, 4.4, -4], [15, 47.4, 3.4], 0.92, AP, 1.3), net(patella, [6.6, 47.6, 2.2], [11.6, 53, 5.2], 0.6, AP, 1), net(foot, [5.8, 0.8, -8.2], [13.6, 8.6, 7], 0.68, AP, 0.9), ...toes])), bone({ glow: 0x2f5f80 }));
    K.lab(legs, 'الطرف السفلي', X(-12, 70, 2), [SK[0] - 0.95, -0.7, 0.4]);

    /* ٨ غضروف: أقراص بين الفقرات، وغضاريف الأضلاع، ومقدمة الأنف، وغطاء رأس العظم المقطوع */
    const cart = K.part(B, 'cartilage', 'غضروف', 17, 'يغطي نهايات العظام في المفاصل المتحركة ويعمل عمل وسادة تسمح بحركة المفصل بسهولة، ومنه الأقراص بين الفقرات.', [0, 0.3, 1], 0.4), gC = sk(cart);
    const CT = boneTone(0x9ff0d8, 0x2f8f86), stY = [142.2, 138.6, 135.8, 133, 130.6, 128.8, 127.6], stZ = y => 5.3 + (142.6 - y) * 0.27, cc = [];
    RIBS.slice(0, 10).forEach((R, i) => { const e = [R[2] - 0.1, R[3], R[4]]; if (i < 7) { const y = stY[i], dn = i > 3 ? (i - 3) * 0.9 : 0; cc.push(sweep(K, [e, [mix(R[2], 1.8, 0.4), min(R[3], y) - dn * 0.6 + (i < 4 ? mix(0, y - R[3], 0.4) : 0), mix(R[4], stZ(y), 0.5) + 0.5], [mix(R[2], 1.8, 0.75), mix(R[3], y, i < 4 ? 0.8 : 0.6), stZ(y) + 0.3], [1.6, y, stZ(y)]], 13, 7, () => [0.58, 0.4], CT)); } else { const N = RIBS[i - 1]; cc.push(sweep(K, [e, [N[2] - 1, R[3] + 0.1, R[4] + 1.4], [N[2] - 2.4 - (9 - i) * 0.3, N[3] - 0.9, N[4] + 0.5]], 9, 7, () => [0.52, 0.38], CT)); } });
    K.add(gC, U.merge([both(U.merge(cc)), ...discs.map(g => (tint(g, CT, () => 0.8))), tint(U.moved(new THREE.SphereGeometry(1, 12, 8), [0, 88.2, 6.4], null, [0.7, 1.7, 0.9]), CT), ...[1, -1].map(sd => [6.7, 11.3].map(x => tint(U.moved(new THREE.SphereGeometry(1, 14, 8), [sd * x, 47, -0.5], null, [2.45, 0.62, 2.6]), CT))).flat()]), bone({ r: 0.4, double: true }));

    /* ٩ الأربطة: حول الركبة والمرفق والكاحل */
    const lig = K.part(B, 'ligament', 'الأربطة', 15, 'أشرطة صلبة من نسيج ضام يربط بين عظم وآخر في المفصل.', [0, 0, 1], 0.4), gLg = sk(lig), LT = boneTone(0xffd9a0, 0xa8662c);
    K.add(gLg, both(U.merge([
      sweep(K, [[5.3, 51.2, -0.4], [4.2, 48.6, -0.3], [4.4, 45, 0], [6.4, 41.4, 0.3]], 14, 7, u => [0.3, 0.6 + 0.35 * abs(2 * u - 1)], LT, [1, 0, 0]), sweep(K, [[12.6, 51.4, -0.7], [13.7, 49, -1], [13.9, 45, -1.6], [13.3, 42, -2]], 14, 7, u => [0.28, 0.45 + 0.25 * abs(2 * u - 1)], LT, [1, 0, 0]),
      sweep(K, [[9.1, 49.6, 3.8], [9.05, 47.2, 4], [9, 44, 3.3], [9, 40.8, 1.9]], 14, 7, u => [0.32, 1.05 - 0.3 * u], LT, [0, 0, 1]),
      sweep(K, [[7, 7.4, 0.2], [7.2, 5.8, 1], [7.7, 4.8, 2.6]], 8, 6, () => [0.25, 0.6], LT, [1, 0, 0]), sweep(K, [[11.9, 5.8, -0.4], [12, 4.4, 0.2], [11.3, 3.6, 0.9]], 8, 6, () => [0.25, 0.5], LT, [1, 0, 0])])), bone({ double: true, r: 0.4 }));

    /* ================= العظم الطويل المقطوع (الشكل 1-2، ص 13): أعلى الفخذ، نصفه الأمامي مرفوع ================= */
    const BS = 0.102, BO = [1.05, 0.86, 0], bn = p => { const g = new THREE.Group(); g.scale.setScalar(BS); g.position.set(BO[0], BO[1], BO[2]); p.add(g); return g; }, Y = (x, y, z) => [BO[0] + x * BS, BO[1] + y * BS, BO[2] + z * BS];
    const HD = [-4.5, 5.7, 0], Y0 = -4.4, YB = -9.4, F0 = uni(1.5, ell(HD[0], HD[1], 0, 2.6, 2.6, 2.6), rc([-3.6, 4.9, 0], [0, 1.6, 0], 1.6, 2), ell(1.7, 4, -0.2, 1.7, 2.5, 1.9), rc([0.3, 1.8, 0], [0, -3, 0], 2.1, 1.8), rc([0, -3, 0], [0, -14, 0], 1.8, 1.8));
    const F = (x, y, z) => F0(x, y, z) + 0.07 * sin(x * 0.9 + y * 0.7) * sin(z * 1.1 + y * 0.45);
    const TH = (x, y) => mix(0.44, 0.74, sst(2.6, -2.2, y + 0.15 * x)), IN = (x, y, z) => F(x, y, z) + TH(x, y);
    const open = (d, y, z, zz) => smax(d, min(z - zz, y - Y0), 0.16);

    /* ١٠ السمحاق: غشاء رقيق على سطح العظم، ينثني طرفه */
    const peri = K.part(B, 'periosteum', 'السمحاق (غشاء العظم)', 13, 'غشاء العظم الظاهر على سطحه في الشكل 1-2.', [1, 0, 0], 0.4), gPe = bn(peri);
    (() => {
      const nu = K.seg(56), nv = K.seg(20), P = [], C = [], I = [], a = lin(0xf0a3a0), b = lin(0x9c4448), c = new THREE.Color(), H = 3.9;
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
        const th = i / nu * 2 * PI, l = j / nv * H, front = Math.pow(max(0, cos(th - 0.55)), 1.4), cr = 0.1 + 2.1 * front + 0.12 * sin(5 * th), rho = 0.62, yb = YB + 0.25, bent = max(0, l - (H - cr)), ph = min(bent / rho, 4.2), r = 1.8 + 0.13 + 0.04 * sin(3 * th + l) + rho * (1 - cos(ph)), y = yb + min(l, H - cr) + rho * sin(ph);
        P.push(r * sin(th), y, r * cos(th)); c.copy(a).lerp(b, 0.5 * sst(0.2, 1.6, ph) + 0.2 * (0.5 + 0.5 * sin(th * 26 + l * 1.2))); C.push(c.r, c.g, c.b);
      }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = i * (nv + 1) + j, r = q + nv + 1; I.push(q, r, q + 1, q + 1, r, r + 1); }
      K.add(gPe, geom(P, null, C, I), bone({ double: true, r: 0.42 }));
    })();

    /* ١١ عظم كثيف: جدار خارجي سميك في الساق ورقيق عند الطرف */
    const comp = K.part(B, 'compact', 'العظم الكثيف', 13, 'الطبقات الخارجية لجميع العظام؛ عظم مضغوط وقوي يعطي الجسم القوة والحماية.', [1, 0, 0], 0.4), gCo = bn(comp);
    const wall = (x, y, z) => max(open(smax(F(x, y, z), -IN(x, y, z), 0.12), y, z, 0), YB - y);
    const cT = boneTone(0xf8e6b8, 0x8f5a2a), cIn = lin(0xf9ecc6);
    K.add(gCo, net(wall, [-7.6, YB - 0.5, -2.9], [3.9, 8.8, 2.4], 0.345, (C, ao, x, y, z) => { cT(C, max(ao, 0.35), x, y, z); if (abs(z) < 0.05 && y > Y0) C.lerp(cIn, 0.75); }, 0.7), bone());
    K.lab(comp, 'العظم الكثيف', Y(1.6, -2.4, 0), [2.3, 0.75, 0.5]);

    /* ١٢ عظم إسفنجي: شبكة حواجز عظمية بينها تجاويف */
    const spg = K.part(B, 'spongy', 'العظم الإسفنجي', 13, 'أقل كثافة من العظم الكثيف، وفيه عدة تجاويف تحوي نخاعا عظميا. يوجد في نهاية العظام الطويلة ووسط العظام القصيرة والمسطحة.', [0, 0, 1], 0.4), gSp = bn(spg);
    const w0 = 4.4, lat = (x, y, z) => { x += 0.22 * sin(y * 1.9 + z); y += 0.22 * sin(x * 2.3 + 1); const a = x * 0.8 + y * 0.6, b = y * 0.8 - x * 0.6; return (sin(a * w0) * cos(b * w0) + sin(b * w0) * cos(z * w0) + sin(z * w0) * cos(a * w0) + 0.42 + 0.75 * sst(1.6, -0.6, y)) / (w0 * 1.35); };
    K.add(gSp, net((x, y, z) => max(IN(x, y, z) - 0.02, smax(lat(x, y, z), z + 0.03, 0.12), -0.62 - z, -0.9 - y), [-7.2, -1.2, -1], [3.6, 8.3, 0.4], 0.18, boneTone(0xf3cf94, 0x9a4a2c), 0.4), bone());
    K.lab(spg, 'العظم الإسفنجي', Y(-3.2, 5, 0), [0.3, 2.0, 0.6]);

    /* ١٣، ١٤ النخاعان: الأحمر في تجاويف العظم الإسفنجي، والأصفر في تجويف النخاع */
    const rm = K.part(B, 'redMarrow', 'نخاع العظم الأحمر', 13, 'يتم فيه إنتاج خلايا الدم الحمراء والبيضاء والصفائح الدموية، ويوجد في عظام منها العضد والفخذ والقص والأضلاع.', [0, 1, 0.4], 0.4), gRm = bn(rm);
    K.add(gRm, net((x, y, z) => max(IN(x, y, z) - 0.05, z + 0.34 + 0.06 * sin(x * 4) * sin(y * 4.4), -0.3 - y), [-7.2, -0.6, -2.7], [3.6, 8.3, 0], 0.42, boneTone(0xd8383a, 0x7a1420), 0.7), bone({ r: 0.3 }));
    const ym = K.part(B, 'yellowMarrow', 'نخاع العظم الأصفر', 14, 'يتكون من دهون مخزنة فقط، ويستطيع الجسم تحويله إلى نخاع أحمر عند فقدان كميات كبيرة من الدم.', [0, 0, 1], 0.4), gYm = bn(ym);
    K.add(gYm, net((x, y, z) => { const lump = 0.09 * sin(x * 2.6 + 1.9 * sin(y * 1.7)) * sin(y * 2.9 + 1.4 * sin(x * 3.1)) * cos(z * 2.4); return max(open(IN(x, y, z) - 0.04 + lump, y, z, -0.12 + lump), YB + 0.12 - y, y + 0.45 - 0.35 * sin(x * 2.3)); }, [-2, YB - 0.4, -2], [2, 0.8, 2], 0.27, boneTone(0xffd95a, 0xc98412), 0.5), bone({ r: 0.32 }));
    /* غطاء الغضروف على الرأس */
    const gCap = bn(cart);
    const capMesh = K.add(gCap, net((x, y, z) => { const dx = x - HD[0], dy = y - HD[1], r = hypot(dx, dy, z) || 1; return max(smax(abs(r - 2.8) - 0.2, 0.3 - (-0.72 * dx + 0.7 * dy) / r, 0.2), z); }, [-8, 2, -3.4], [-1.2, 9.2, 0.6], 0.27, CT, 0.5), bone({ r: 0.35 }));

    /* ================= نظام هافرس مكبرا (الشكل 1-2، ص 13) ================= */
    const OS = 0.82, OO = [1.04, -1.74, 0.1], oz = p => { const g = new THREE.Group(); g.position.set(OO[0], OO[1], OO[2]); g.scale.setScalar(OS); p.add(g); return g; }, RH = 0.44, RC = 0.115, HZ = 0.3, HH = 1.24;
    const ost = K.part(B, 'osteon', 'نظام هافرس', 13, 'تركيب أنبوبي في العظم الكثيف: قناة هافرس تحيط بها صفائح عظمية تنتظم بينها خلايا عظمية تتصل بالأعصاب والأوعية الدموية.', [0, -1, 0], 0.4), gO = oz(ost);
    const lamA = lin(0xf4ddab), lamB = lin(0xd9a866), lamD = lin(0x8a5630), NL = 5, lamR = i => RC + (RH - RC) * i / NL, mixL = (C, r, y) => { const u = (r - RC) / (RH - RC) * NL, f = u - Math.floor(u); C.copy(Math.floor(u) % 2 ? lamB : lamA).lerp(lamD, 0.75 * (1 - sst(0, 0.13, min(f, 1 - f)))); return C; };
    /* أسطوانة صفائح متدرجة السطح: ارتفاع كل صفيحة يزيد نحو القناة */
    const column = (R0, k, h, step, a0, a1, seg) => {
      const pr = [], RR = r => R0 * r / RH; pr.push([RR(RC) * 1, 0], [RR(RC), h + step * NL - 0.012], [RR(RC) + 0.008, h + step * NL]);
      for (let i = 1; i <= NL; i++) { const r = RR(lamR(i)), y = h + step * (NL - i + 1), y2 = h + step * (NL - i); pr.push([r - 0.014, y], [r - 0.003, y - 0.012]); if (i < NL) pr.push([r, y2 - 0.006], [r + 0.012, y2]); }
      pr.push([R0, 0]);
      const g = new THREE.LatheGeometry(pr.map(p => new THREE.Vector2(p[0], p[1])), K.seg(seg), a0, a1 - a0).toNonIndexed(); g.computeVertexNormals();
      const p = g.attributes.position, C = new THREE.Color(), col = new Float32Array(p.count * 3), nn = g.attributes.normal;
      /* تنعيم العموديات الجانبية وتلوين الصفائح */
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = hypot(x, z); if (abs(nn.getY(i)) < 0.35) { const s = r < RR(RC) * 1.01 ? -1 : 1; nn.setXYZ(i, s * x / r, 0, s * z / r); } const rr = r * RH / R0; mixL(C, cl(rr - 0.004, RC + 0.001, RH - 0.001), y); if (abs(nn.getY(i)) < 0.35 && r > R0 * 0.98) C.copy(lamA).lerp(lamB, 0.35 + 0.35 * sin(y * 9 + x * 5)); if (y < 0.02) C.lerp(lamD, 0.5); C.toArray(col, i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); return g;
    };
    const Q0 = -0.82, Q1 = 0.72, STEP = 0.055, oGeo = [], ZB = -0.14;
    /* أسطوانة مفتوحة من الأمام: جدارها المتبقي ووجها المقطع الطولي بصفائحهما */
    const opened = (cx, cz, R0, h, step, q0, q1, seg) => {
      oGeo.push(U.moved(column(R0, 1, h, step, q1, q0 + 2 * PI, seg), [cx, 0, cz]));
      [q0, q1].forEach((a, w) => { const P = [], C = [], I = [], c = new THREE.Color(), nr = NL * 6, d = [sin(a), cos(a)]; for (let i = 0; i <= nr; i++) { const r = RC + (RH - RC) * i / nr, li = cl(Math.floor(i / nr * NL - 1e-6), 0, NL - 1), top = h + step * (NL - li) - 0.004; mixL(c, cl(r, RC + 0.001, RH - 0.001)); [0, top].forEach(y => { P.push(cx + d[0] * r * R0 / RH, y, d[1] * r * R0 / RH + cz); C.push(c.r, c.g, c.b); }); if (i) { const q = i * 2; if (w) I.push(q - 2, q - 1, q, q, q - 1, q + 1); else I.push(q - 2, q, q - 1, q, q + 1, q - 1); } } oGeo.push(geom(P, null, C, I)); });
    };
    opened(0, HZ, RH, HH * 0.8, STEP, Q0, Q1, 56);
    const NB = [[-0.8, ZB, 0.37, 0.92], [0.8, ZB, 0.37, 0.88], [-0.4, -0.66, 0.36, 1], [0.41, -0.68, 0.37, 0.95]];
    NB.forEach((q, i) => { if (i < 2) opened(q[0], q[1], q[2], q[3], 0.018, -PI / 2, PI / 2, 40); else oGeo.push(U.moved(column(q[2], 1, q[3], 0.018, 0, 2 * PI, 30), [q[0], 0, q[1]])); });
    K.add(gO, U.merge(oGeo), bone({ double: true, r: 0.5 }));
    /* العظم بين الأسطوانات */
    const fill = (x, y, z) => { const qx = abs(x) - 1.12, qz = abs(z + 0.66) - 0.44, qy = abs(y - 0.41) - 0.36, d = min(max(qx, qy, qz), 0) + hypot(max(qx, 0), max(qy, 0), max(qz, 0)) - 0.06; return max(d, -(hypot(x, z - HZ) - RH * 0.97), -(hypot(abs(x) - 0.8, z - ZB) - 0.34)); };
    K.add(gO, net(fill, [-1.25, -0.05, -1.2], [1.25, 0.9, -0.05], 0.078, (C, ao, x, y, z) => { const u = 0.5 + 0.5 * sin(26 * hypot(abs(x) - 0.4, z + 0.67) + 0.6 * sin(y * 4)); C.copy(lamA).lerp(lamB, 0.35 + 0.65 * u).lerp(lamD, 0.12 + 0.3 * u * u); }, 0.1), bone());
    K.lab(ost, 'نظام هافرس', [OO[0] - 0.4, OO[1] + 0.5, 0.6], [OO[0] - 1.1, OO[1] + 0.35, 1]);

    const can = K.part(B, 'canal', 'قناة هافرس', 13, 'قناة تمتد على طول العظم الكثيف، وتزود أوعيتها الدموية الخلايا العظمية الحية بالأكسجين والغذاء.', [0, 1, 0], 0.4), gCn = oz(can);
    const vesT = (c, a) => flat(c), top = HH * 1.24, line = (dx, dz, w, bx, bz, r) => { const p = []; for (let i = 0; i <= 8; i++) { const t = i / 8, k = sst(0.82, 1, t); p.push([dx + w * sin(t * 7 + dx * 40) + bx * k, -0.03 + t * top, HZ + dz + w * cos(t * 6) + bz * k]); } return U.tubeGeo(K, p, r, null, 30, 8); };
    const vess = [tint(line(-0.035, 0.03, 0.006, -0.12, 0.04, 0.036), flat(PAL.artery)), tint(line(0.045, 0.012, 0.006, 0.12, 0.03, 0.04), flat(PAL.vein)), tint(line(-0.002, -0.05, 0.005, 0.0, -0.08, 0.026), flat(PAL.nerve))];
    NB.forEach((q, i) => { const h = q[3] + 0.09, r = 0.028; [[-0.026, PAL.artery], [0.03, PAL.vein]].forEach(v => vess.push(tint(U.tubeGeo(K, [[q[0] + v[0], i < 2 ? 0 : h - 0.35, q[1]], [q[0] + v[0], h, q[1]], [q[0] + v[0] * 1.6, h + 0.13, q[1] + 0.03]], r, null, 12, 7), flat(v[1])))); });
    /* شعيرات تخترق الصفائح نحو الخلايا العظمية على وجهي النافذة */
    [[Q0 + 0.05, 0.28, PAL.artery], [Q0 + 0.05, 0.76, PAL.artery], [Q1 - 0.05, 0.52, PAL.vein]].forEach(v => { const p = []; for (let i = 0; i <= 6; i++) { const r = 0.05 + 0.36 * i / 6; p.push([sin(v[0]) * r, v[1] + 0.02 * sin(i * 1.7), HZ + cos(v[0]) * r]); } vess.push(tint(U.tubeGeo(K, p, 0.012, t => 1 - 0.55 * t, 14, 6), flat(v[2]))); });
    K.add(gCn, U.merge(vess), bone({ r: 0.3 }));
    K.lab(can, 'قناة هافرس', [OO[0], OO[1] + 1.4, 0.35], [OO[0] + 0.2, OO[1] + 2.1, 0.7]);

    /* ١٧ الخلايا العظمية: أجسام صغيرة بامتدادات سيتوبلازمية بين الصفائح */
    const osc = K.part(B, 'osteocyte', 'الخلية العظمية', 13, 'خلية عظمية حية تنتظم بين الصفائح العظمية، وتزودها الأوعية الدموية بالأكسجين والغذاء.', [0.4, 0, 1], 0.4), gOs = oz(osc);
    const cell = (() => { const g = [new THREE.SphereGeometry(1, 7, 5)]; U.moved(g[0], null, null, [0.034, 0.013, 0.013]); const R = K.rng(5); for (let i = 0; i < (LOW ? 5 : 7); i++) { const a = i / (LOW ? 5 : 7) * 2 * PI, l = 0.05 + 0.022 * R(), c = new THREE.ConeGeometry(0.005, l, 3, 1, true); c.translate(0, l / 2, 0); g.push(U.moved(c, [cos(a) * 0.026, sin(a) * 0.009, 0], K.alignY([cos(a), sin(a) * 0.9, 0.35 * (R() - 0.3)]))); } return U.merge(g); })();
    const ol = [], basis = (t, o, n) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(t, o, n)), V = K.V3;
    [[Q0, -1], [Q1, 1]].forEach(w => { const d = V(sin(w[0]), 0, cos(w[0])), n = V(cos(w[0]) * w[1], 0, -sin(w[0]) * w[1]).multiplyScalar(-1); if (n.dot(V(sin((Q0 + Q1) / 2), 0, cos((Q0 + Q1) / 2))) < 0) n.negate(); const up = V(0, 1, 0), q = basis(up, new THREE.Vector3().crossVectors(n, up), n); for (let i = 1; i < NL; i++) for (let j = 0; j < (LOW ? 3 : 4); j++) { const r = lamR(i), y = 0.14 + j * (LOW ? 0.32 : 0.24) + (i % 2) * 0.1; ol.push({ p: [d.x * r + n.x * 0.006, y, HZ + d.z * r + n.z * 0.006], q }); } });
    const ringT = (cx, cz, R0, h, step, cnt, s) => { const fr = cz === ZB; for (let i = 1; i < NL; i++) { const r = R0 * lamR(i) / RH, m = Math.round(cnt * i / 2 + 2); for (let j = 0; j < m; j++) { const a = j / m * 2 * PI + i * 0.7; if (s === 1 && (sin(a) > sin(Q0) - 0.2 && sin(a) < sin(Q1) + 0.2 && cos(a) > 0) || fr && cos(a) > -0.15) continue; const n = V(0, 1, 0), t = V(cos(a), 0, -sin(a)); ol.push({ p: [cx + sin(a) * (r + 0.02), h + step * (NL - i) + 0.004, cz + cos(a) * (r + 0.02)], q: basis(t, new THREE.Vector3().crossVectors(n, t), n), s }); } } };
    ringT(0, HZ, RH, HH * 0.8, STEP, LOW ? 2 : 5, 1); NB.forEach(q => ringT(q[0], q[1], q[2], q[3], 0.018, LOW ? 0 : 2, 0.9));
    K.inst(gOs, cell, U.MM(K, 0x5b2a86, { flatBump: true, r: 0.35, ei: 0.08 }), ol);

    /* ================= الأوضاع والخطوات ================= */
    B.root.rotation.set(0.04, -0.12, 0);
    const AXIAL = ['skull', 'spine', 'ribs', 'cartilage'], SKEL = [...AXIAL, 'girdle', 'arms', 'pelvis', 'legs', 'ligament'], STN = ['periosteum', 'compact', 'spongy', 'redMarrow', 'yellowMarrow', 'osteon', 'canal', 'osteocyte'];
    const fr = framer(B); let step = -1;
    /* مواضع التأطير بترتيب الخطوات */
    const SHD = X(19, 140, 0), ELB = X(23, 108, 4), WRI = X(26, 90, 4), HEAD = X(0, 166, 0), MIDS = X(0, 88, 0), VIEW = [null, [MIDS, 1.85], [MIDS, 1.85], [SHD, 0.62], [ELB, 0.58], [ELB, 0.55], [WRI, 0.42], [HEAD, 0.4], [Y(-1.6, -0.6, 0), 1.0], [[OO[0], OO[1] + 0.52, 0.1], 1.12], [Y(-1.6, 2.4, 0), 0.8]];
    const pose = t => {
      const w = 0.5 - 0.5 * cos(t * 1.6), q = 0.5 - 0.5 * cos(t * 1.6 + 1.57);
      if (step === 3) arm(1.1 * (w - 0.25), 0.75 * q, 0.35, 0, 0); else if (step === 4) arm(0.25, 0.05, 1.15, 2.4 * w, 0); else if (step === 5) arm(0.1, 0.05, 0.1 + 2 * w, 0, 0); else if (step === 6) arm(0.1, 0.05, 0.5, 0, 0.55 * (w * 2 - 1)); else arm(0, 0, 0.08, 0, 0);
      const g = step === 7 ? 0.5 + 0.5 * sin(t * 3) : 0; sutM.color.copy(sutC).lerp(sutH, step === 7 ? 0.55 + 0.45 * g : 0);
    };
    const sutC = sutM.color.clone(), sutH = lin(0xff5a1f);
    K.idle(B, t => { pose(t); fr.tick(t); });
    K.views(B, {
      xray: ['skull', 'ribs', 'girdle', 'compact', 'osteon'],
      cutaway: { parts: ['skull', 'ribs', 'cartilage'], normal: [0, 0, -1], point: [0, 0, ZC * S] },
      steps: [
        { caption: 'عدد عظام الهيكل العظمي في الإنسان البالغ 206 عظام، ويتكون من جزأين رئيسين: الهيكل المحوري والهيكل الطرفي.', sourcePage: 12, parts: SKEL },
        { caption: 'يتكون الهيكل المحوري من الجمجمة، والعمود الفقري، والأضلاع، والقص، وعدد عظامه 80.', sourcePage: 12, parts: AXIAL, hide: STN },
        { caption: 'يتكون الهيكل الطرفي من عظام الطرف العلوي، والطرف السفلي، وعظام الكتف، وعظام الحوض، وعدد عظامه 126.', sourcePage: 12, parts: ['girdle', 'arms', 'pelvis', 'legs'], hide: STN },
        { caption: 'المفصل الكروي (الحقي): عظم ذو سطح يشبه الكرة يقابل تجويف عظم آخر، فيسمح بمجال واسع من الحركة في جميع الاتجاهات، كما في الورك والكتفين.', sourcePage: 16, parts: ['girdle', 'arms'], hide: STN },
        { caption: 'المفصل المداري (المحوري): حركته الأساسية الدوران حول محور واحد، كما في أسفل الذراع حيث يلتقي عظما الكعبرة والزند، ويسمح بالتواء الذراع.', sourcePage: 16, parts: ['arms'], hide: STN },
        { caption: 'المفصل الرزي: يطابق السطح المحدب لأحد العظام السطح المقعر لعظم آخر، ويسمح بالحركة في مستوى واحد فقط، كما في المرفق والركبة.', sourcePage: 16, parts: ['arms'], hide: STN },
        { caption: 'المفصل المنزلق: تنزلق سطوح المفصل بعضها فوق بعض إلى الأمام وإلى الخلف حركة محدودة، كما في الرسغ والكاحل والفقرات.', sourcePage: 16, parts: ['arms'], hide: STN },
        { caption: 'المفصل الدرزي (العديم الحركة): الدرزات مفاصل في الجمجمة لا تتحرك مطلقا، تربط عظام الرأس بعضها مع بعض ما عدا عظام الفك.', sourcePage: 16, parts: ['skull'], hide: STN },
        { caption: 'تتكون الطبقات الخارجية لجميع العظام من عظم كثيف، ويوجد العظم الإسفنجي وسط العظام القصيرة والمسطحة وفي نهاية العظام الطويلة.', sourcePage: 13, parts: ['compact', 'spongy', 'periosteum', 'cartilage', 'redMarrow', 'yellowMarrow'] },
        { caption: 'تمتد على طول العظام الكثيفة قناة هافرس، وتحيط بها صفائح عظمية تنتظم بينها خلايا عظمية، ليشكل هذا التركيب نظام هافرس.', sourcePage: 13, parts: ['osteon', 'canal', 'osteocyte'] },
        { caption: 'يتم إنتاج خلايا الدم الحمراء والبيضاء والصفائح الدموية في النخاع الأحمر، أما النخاع الأصفر فيتكون من دهون مخزنة فقط.', sourcePage: 14, parts: ['redMarrow', 'yellowMarrow', 'spongy'] }
      ],
      onStep: i => { step = i; capMesh.visible = i < 1 || i > 7; quiet(B, i > 0 ? B.root.userData.views.steps[i] : null); const v = VIEW[i]; fr.go(v ? v[0] : null, v ? v[1] : 0); if (!B.upd) pose(i === 6 ? 1 : 1.3); }
    });
  });

  /* اليد بإحداثيات الرسغ: الأصابع إلى الأسفل، والإبهام إلى الجانب، والراحة إلى الأمام */
  function handGeo(K, tone) {
    const g = [], carp = [[1.35, -0.75, 0.1, 0.95, 0.75, 0.7], [0.1, -0.7, 0, 0.8, 0.72, 0.7], [-1.05, -0.85, 0, 0.7, 0.66, 0.62], [-1.35, -0.75, 0.6, 0.45, 0.45, 0.45], [2.05, -2.1, 0.35, 0.72, 0.62, 0.66], [1.15, -2.15, 0.1, 0.6, 0.66, 0.66], [0.1, -2.05, 0, 0.75, 0.95, 0.72], [-1.15, -2.2, 0, 0.82, 0.8, 0.7]];
    carp.forEach((c, i) => g.push(tint(K.organic(U.moved(new THREE.SphereGeometry(1, LOW ? 8 : 12, LOW ? 5 : 7), [c[0], c[1], c[2]], [0, 0, i * 0.7], [c[3], c[4], c[5]]), 0.12, 1.9, i), tone, () => 0.72)));
    const fin = [[1.4, 2.35, -8.7, 0.72, [4.3, 2.6, 1.9]], [0.35, 0.5, -9, 0.74, [4.8, 3, 2]], [-0.65, -1.25, -8.5, 0.68, [4.4, 2.8, 1.9]], [-1.5, -2.8, -7.8, 0.6, [3.4, 2, 1.6]]];
    fin.forEach(f => { let p = [f[1], f[2], -0.1]; g.push(digit(K, [f[0], -2.95, 0], p, f[3], tone)); const dx = (f[1] - f[0]) / 5.8; let c = 0.1; f[4].forEach((l, i) => { const d = [dx * l, -l * cos(c), l * sin(c)], e = [p[0] + d[0], p[1] + d[1], p[2] + d[2]]; g.push(digit(K, [p[0], p[1] - 0.1, p[2]], e, f[3] * (0.88 - i * 0.14), tone)); p = e; c += 0.16; }); });
    [[[2.3, -2.5, 0.7], [4.2, -6, 1.6], 0.72], [[4.25, -6.1, 1.6], [5.2, -8.8, 2.1], 0.62], [[5.2, -8.9, 2.1], [5.7, -10.9, 2.3], 0.52]].forEach(t => g.push(digit(K, t[0], t[1], t[2], tone)));
    return U.merge(g);
  }

  /* =================================================================
   * 1-2 القطعة العضلية — الشكل 1-7 (ص 21) ونص نظرية الخيوط المنزلقة (ص 20) ودور الكالسيوم وATP (ص 22)
   *   أعلى: ليف عضلي تبرز منه لييفات عضلية؛ أسفل: قطعة عضلية مكبرة بين خطي Z تنقبض بانزلاق الأكتين
   * ================================================================= */
  const EX2 = { order: ['fiber', 'myofibril'], axis: [0, 1, 0], gap: 0.05, fixed: ['myosin', 'mline'], out: { actin: [0, 0, 1], zline: [0, -1, 0], heads: [0, 1, 0.4], aband: [0, 0, -1], measure: [0, -1, 0], calcium: [0, 0.4, 1], atp: [0, -0.4, 1], mito: [1, 1, 0], nucleus: [-1, 1, 0] } };
  D('b22_1_2', {
    name: 'القطعة العضلية وانقباض العضلة', chapter: 1, lesson: '1-2', sourcePage: 21, explode: EX2,
    alt: 'مجسم متحرك لانقباض العضلة: ليف عضلي تبرز منه لييفات عضلية، وتحته قطعة عضلية مكبرة بين خطي Z فيها خيوط الميوسين السميكة الثابتة وخيوط الأكتين الرفيعة التي تنزلق بعضها في اتجاه بعض عند ارتباط الجسور العرضية بها.'
  }, (K, B) => {
    const PAL = K.PAL, Y0 = -0.62, D0 = 0.36, MH = 0.86, AL = 1.16, Z0 = 1.5, Z1 = 1.17, R3 = sqrt(3);
    const vcm = (g, o) => { const m = U.vc(K, Object.assign({ r: 0.42, m: 0.06 }, o || {})); m.emissive.copy(lin(g)); m.userData.baseEmis = m.emissive.clone(); return m; };
    /* مواقع الشبكة السداسية: 7 خيوط ميوسين، وحول كل منها خيوط أكتين */
    const MY = [[0, 0]]; for (let i = 0; i < 6; i++) MY.push([D0 * cos(i * PI / 3 + PI / 6), D0 * sin(i * PI / 3 + PI / 6)]);
    const AC = [], ALL = [], seen = {}; MY.forEach(m => { for (let i = 0; i < 6; i++) { const y = m[0] + D0 / R3 * cos(i * PI / 3), z = m[1] + D0 / R3 * sin(i * PI / 3), k = y.toFixed(2) + '|' + z.toFixed(2); if (!seen[k]) { seen[k] = 1; ALL.push([y, z]); if (z < 0.37) AC.push([y, z]); } } });   /* صف الأكتين الأمامي مرفوع ليظهر الميوسين والجسور */
    const wire = (pts, r, n) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => K.V3(p[0], p[1], p[2]))), n || 3, r, LOW ? 4 : 5, false); return g; };

    /* ١ ليف عضلي: غلاف مخطط مفتوح الطرف تبرز منه اللييفات */
    const YF = 1.12, FX = [-1.62, 0.55], RF = 0.4;
    const fiber = K.part(B, 'fiber', 'ليف عضلي', 21, 'خلية عضلية مخططة. تتكون العضلة من مجموعة ألياف أو خلايا عضلية متماسكة، ويتكون الليف العضلي من لييفات عضلية.', [0, 1, 0], 0.4);
    const shell = (() => {
      const n = K.seg(LOW ? 125 : 100), m = K.seg(LOW ? 30 : 36), P = [], C = [], I = [], a = lin(0xd9696c), b = lin(0x8f2f38), c = new THREE.Color();
      for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
        const u = i / n, a0 = j / m * 2 * PI, back = 0.5 - 0.5 * cos(a0 - 0.5), x = mix(FX[0], FX[1] - 0.32 * (1 - back) + 0.03 * sin(5 * a0), u), r = RF * (1 + 0.012 * sin(x * 9 + 2 * a0)) * (1 - 0.1 * Math.pow(1 - u, 6)) + 0.05 * Math.pow(u, 14);
        P.push(x, r * cos(a0), r * sin(a0)); const s = 0.5 + 0.5 * sin(x * 42); c.copy(a).lerp(b, 0.62 * sst(0.35, 0.7, s)); C.push(c.r, c.g, c.b);
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = i * (m + 1) + j, r = q + m + 1; I.push(q, q + 1, r, r, q + 1, r + 1); }
      return geom(P, null, C, I);
    })();
    const fG = new THREE.Group(); fG.position.set(0, YF, 0); fiber.add(fG); K.add(fG, shell, vcm(0x7a2a2e, { double: true, r: 0.45 }));
    K.lab(fiber, 'ليف عضلي', [-0.9, YF, 0.4], [-1.3, YF + 0.9, 0.7]);

    /* ٢ لييف عضلي: حزمة أسطوانات مخططة، إحداها تمتد نحو القطعة المكبرة */
    const fib = K.part(B, 'myofibril', 'لييف عضلي', 21, 'ألياف عضلية صغيرة جدا تساعد على الانقباض، يتكون كل منها من قطع عضلية فيها خيوط الأكتين والميوسين.', [0, 1, 0.3], 0.4);
    const bG = new THREE.Group(); bG.position.set(0, YF, 0); fib.add(bG);
    const strip = (x) => { const u = ((x / 0.3) % 1 + 1) % 1, d = abs(u - 0.5); return d > 0.475 ? 0x5a3fd0 : d < 0.025 ? 0x9b4660 : d < 0.26 ? 0xb8465a : 0xf2b6a8; };
    const rods = [], RB = 0.118; [[0, 0]].concat([0, 1, 2, 3, 4, 5].map(i => [0.245 * cos(i * PI / 3), 0.245 * sin(i * PI / 3)])).forEach((q, i) => {
      const hero = i === 0, x0 = 0.02, x1 = hero ? 1.62 : 0.86 + 0.16 * ((i * 7) % 5) / 4, pr = [[0.001, 0]], at = u => RB * (1 - 0.1 * Math.pow(abs(cos(PI * u)), 12));
      /* نقاط مزدوجة عند حدود الحزم حتى تبقى حواف التخطيط حادة */
      const xs = [x0, x1]; for (let k = 0; k <= 6; k++) [0.025, 0.24, 0.475, 0.525, 0.76, 0.975].forEach(u => { const x = (k + u) * 0.3; if (x > x0 + 0.004 && x < x1 - 0.004) xs.push(x - 0.0015, x + 0.0015); });
      xs.sort((a, b) => a - b).forEach(x => pr.push([at(((x / 0.3) % 1 + 1) % 1), x - x0])); pr.push([0.001, x1 - x0]);
      const g = new THREE.LatheGeometry(pr.map(p => new THREE.Vector2(p[0], p[1])), LOW ? (hero ? 12 : 9) : (hero ? 24 : 16)); g.computeVertexNormals();
      { const a = g.attributes.position, nn = g.attributes.normal; for (let v = 0; v < a.count; v++) { const l = hypot(a.getX(v), a.getZ(v)); if (l > RB * 0.5 && abs(nn.getY(v)) < 0.5) nn.setXYZ(v, a.getX(v) / l, 0, a.getZ(v) / l); } } U.paint(g, (x, y) => strip(y + x0)); rods.push(U.moved(g, [x0, q[0], q[1]], [0, 0, -PI / 2]));
    });
    K.add(bG, U.merge(rods), vcm(0x7a3a3a, { r: 0.5 }));
    K.lab(fib, 'لييف عضلي', [1.3, YF, 0.1], [1.5, YF + 0.75, 0.6]);

    /* ٣ نواة خلية عضلية و٤ ميتوكندريا */
    const nuc = K.part(B, 'nucleus', 'نواة خلية عضلية', 21, 'من مكونات الليف العضلي كما يظهر في الشكل 1-7.', [-1, 1, 0], 0.4);
    const nM = U.MM(K, PAL.nucleus, { r: 0.35, flatBump: true }), nl = [[-1.25, 0.75], [-0.62, 2.1], [-0.2, 0.35], [-1.0, -0.5]].map(q => ({ p: [q[0], YF + RF * 0.985 * sin(q[1]), RF * 0.985 * cos(q[1])], r: [-q[1], 0, 0], s: [1, 0.55, 0.28] }));
    K.inst(nuc, new THREE.SphereGeometry(0.13, K.seg(16), K.seg(11)), nM, nl);
    const mit = K.part(B, 'mito', 'ميتوكندريا', 21, 'تنتج الطاقة ATP التي تحتاج إليها عملية انقباض العضلة.', [1, 1, 0], 0.4);
    const mBuf = U.moved(K.organic(new THREE.SphereGeometry(1, K.seg(16), K.seg(11)), 0.03, 2, 2), null, null, [0.13, 0.05, 0.05]);
    const MP = []; for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6; MP.push({ p: [0.56 + 0.1 * (i % 3), YF + 0.35 * sin(a), 0.35 * cos(a)], r: [0, 0, 0.12 * (i % 2 ? 1 : -1)], s: 0.9 }); }
    U.paint(mBuf, x => (sin(x * 110) > 0.25 ? 0xffb27d : 0xe0602a)); K.inst(mit, mBuf, vcm(0x7a3510, { r: 0.35 }), MP);

    /* ================= القطعة العضلية المكبرة ================= */
    const grp = p => { const g = new THREE.Group(); g.position.set(0, Y0, 0); p.add(g); return g; };
    /* ٥ الميوسين: خيوط سميكة مركزها خط M، ثابتة لا تتحرك */
    const myo = K.part(B, 'myosin', 'خيوط ميوسين (سميكة)', 21, 'خيوط بروتينية سميكة. خيوط الميوسين ثابتة لا تتحرك في أثناء الانقباض.', [0, 0, 1], 0.4), gM = grp(myo);
    const thick = (() => {
      const n = K.seg(52), m = K.seg(12), P = [], C = [], I = [], a = lin(0xe0465a), b = lin(0x7a1226), c = new THREE.Color();
      for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const x = -MH + 2 * MH * i / n, w = j / m * 2 * PI, tw = cos(3 * (w - x * 5)), e = Math.pow(max(0, 1 - Math.pow(abs(x) / MH, 10)), 0.5), r = 0.064 * (1 + 0.13 * tw) * max(e, 0.02); P.push(x, r * cos(w), r * sin(w)); c.copy(b).lerp(a, 0.55 + 0.45 * tw); C.push(c.r, c.g, c.b); }
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = i * (m + 1) + j, r = q + m + 1; I.push(q, q + 1, r, r, q + 1, r + 1); }
      return geom(P, null, C, I);
    })();
    K.inst(gM, thick, vcm(0x6a1420), MY.map(q => ({ p: [0, q[0], q[1]] })));
    K.lab(myo, 'ميوسين', [0.3, Y0 + 0.4, 0.2], [0.75, Y0 + 1.1, 0.8]);

    /* ٦ الجسور العرضية: رؤوس الميوسين */
    const hd = K.part(B, 'heads', 'جسر عرضي', 21, 'تتكون الجسور العرضية بين الميوسين والأكتين استجابة لإشارة عصبية، ويستخدم ATP لتغيير مواقعها مما يسبب حركة خيوط الأكتين.', [0, 1, 0.4], 0.4), gH = grp(hd);
    const head = new THREE.LatheGeometry([[0.0125, 0], [0.011, 0.04], [0.017, 0.062], [0.029, 0.085], [0.027, 0.108], [0.015, 0.125], [0.0005, 0.13]].map(p => new THREE.Vector2(p[0], p[1])), LOW ? 5 : 7);
    (() => { const a = head.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i); a.setX(i, a.getX(i) * 0.85 + 0.014 * sin(y * 42)); } head.computeVertexNormals(); })();
    const HL = [], rows = LOW ? 6 : 8;
    MY.forEach((q, mi) => { for (let sd = -1; sd <= 1; sd += 2) for (let r = 0; r < rows; r++) for (let k = 0; k < (LOW ? 2 : 3); k++) { const a = ((r * (LOW ? 1 : 1) + k * (LOW ? 3 : 2)) % 6) * PI / 3; HL.push({ x: sd * (0.17 + (MH - 0.25) * r / (rows - 1)), y: q[0], z: q[1], a, sd, ph: (r * 0.37 + mi * 0.21 + k * 0.33) % 1 }); } });
    const hM = U.MM(K, 0xffa23f, { flatBump: true, r: 0.38, ei: 0.05 }), hI = K.inst(gH, head, hM, HL.map(h => ({ p: [h.x, h.y, h.z] })));
    const HB = HL.map(h => { const o = [0, cos(h.a), sin(h.a)], t = [0, -sin(h.a), cos(h.a)], qB = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(K.V3(-h.sd, 0, 0), K.V3(o[0], o[1], o[2]), K.V3(t[0] * -h.sd, t[1] * -h.sd, t[2] * -h.sd))); return { o, qB }; });
    K.lab(hd, 'جسر عرضي', [-0.5, Y0 + 0.5, 0.2], [-0.7, Y0 + 1.1, 0.8]);

    /* ٧ الأكتين: خيطان ملتفان من وحدات كروية؛ مواقع الارتباط أفتح لونا */
    const act = K.part(B, 'actin', 'خيوط أكتين (رفيعة)', 21, 'خيوط بروتينية رفيعة ترتبط بخط Z، وعليها مواقع الارتباط بالجسور العرضية. تنزلق بعضها في اتجاه بعض فتنقبض العضلة.', [0, 0, 1], 0.4), gA = grp(act);
    const thinGeo = len => {
      const nb = Math.round(len / (LOW ? 0.076 : 0.064)), sp = LOW ? 2 : 3, m = LOW ? 4 : 5, gs = [], a = lin(0x3f97e6), b = lin(0x174f8f), h = lin(0xd6f36a), c = new THREE.Color();
      [0, PI].forEach(ph => { const P = [], N = [], C = [], I = [], n = nb * sp; for (let i = 0; i <= n; i++) { const x = len * i / n, w = x * 9 + ph, r = 0.0235 * (LOW ? (i % 2 ? 1.12 : 0.72) : [0.68, 1.08, 1.08][i % 3]) * (i === 0 || i === n ? 0.05 : 1), site = Math.floor(i / sp) % 4 === 1; for (let j = 0; j <= m; j++) { const t = j / m * 2 * PI; P.push(x, 0.0175 * cos(w) + r * cos(t), 0.0175 * sin(w) + r * sin(t)); N.push(0, cos(t), sin(t)); const q = i % sp ? 1 : 0.25; c.copy(b).lerp(a, q); if (site) c.lerp(h, 0.85 * q); C.push(c.r, c.g, c.b); } }
        for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = i * (m + 1) + j, r = q + m + 1; I.push(q, q + 1, r, r, q + 1, r + 1); } gs.push(geom(P, N, C, I)); }); return U.merge(gs);
    };
    const thin = thinGeo(AL), stub = thinGeo(0.2), aM = vcm(0x123f6a), aL = new THREE.Group(), aR = new THREE.Group(); gA.add(aL, aR);
    /* كل مجموعة مبدؤها خط Z: الخيوط نحو المركز، وبدايات خيوط القطعة المجاورة خلف الخط */
    [[aR, -1], [aL, 1]].forEach(q => { const s = q[1], l = AC.map((c, i) => ({ p: [0, c[0], c[1]], r: [i * 1.1, s > 0 ? 0 : PI, 0] })), b = AC.map((c, i) => ({ p: [0, c[0], c[1]], r: [i * 1.7, s > 0 ? PI : 0, 0] })); K.inst(q[0], thin, aM, l); K.inst(q[0], stub, aM, b); });
    K.lab(act, 'أكتين', [-1.1, Y0 + 0.45, 0.3], [-1.6, Y0 + 0.85, 0.7]);

    /* ٨ خط Z: قرص شبكي ترتبط فيه خيوط الأكتين */
    const zl = K.part(B, 'zline', 'خط Z', 21, 'يبدأ خط Z من المكان الذي ترتبط فيه خيوط الأكتين الرفيعة، وتمتد القطعة العضلية من خط Z إلى خط Z آخر.', [0, -1, 0], 0.4), gZ = grp(zl);
    const web = (() => {
      const g = [], ns = LOW ? 6 : 9;
      ALL.forEach((p, i) => { ALL.forEach((q, j) => { if (j > i && hypot(p[0] - q[0], p[1] - q[1]) < D0 / R3 * 1.1) g.push(wire([[0, p[0], p[1]], [0.028 * (g.length % 2 ? 1 : -1), (p[0] + q[0]) / 2, (p[1] + q[1]) / 2], [0, q[0], q[1]]], 0.02)); }); g.push(U.moved(new THREE.SphereGeometry(0.043, ns, ns - 2), [0, p[0], p[1]])); });
      for (let i = 0; i < 12; i++) { const a = i * PI / 6, e = [0.66 * cos(a), 0.66 * sin(a)], q = ALL.reduce((b, c) => hypot(c[0] - e[0], c[1] - e[1]) < hypot(b[0] - e[0], b[1] - e[1]) ? c : b); g.push(wire([[0, q[0], q[1]], [0, e[0], e[1]]], 0.018, 1)); }
      return U.merge(g.concat(new THREE.TorusGeometry(0.665, 0.03, LOW ? 5 : 8, K.seg(48)).rotateY(PI / 2)));
    })();
    const zM = U.MM(K, 0x8b6cff, { flatBump: true, r: 0.36, ei: 0.05 }), zR = K.add(gZ, web, zM), zL = K.add(gZ, web, zM);
    K.lab(zl, 'خط Z', [Z0, Y0 + 0.5, 0.3], [1.9, Y0 + 0.75, 0.7]);

    /* ٩ خط M: وصلات تثبت مراكز خيوط الميوسين */
    const ml = K.part(B, 'mline', 'خط M', 21, 'يقع في مركز القطعة العضلية، ويتكون من ألياف الميوسين فقط.', [0, -1, 0.4], 0.4), gMl = grp(ml), mg = [];
    MY.forEach((p, i) => { MY.forEach((q, j) => { if (j > i && hypot(p[0] - q[0], p[1] - q[1]) < D0 * 1.1) [-0.03, 0.03].forEach(x => mg.push(wire([[x, p[0], p[1]], [x * 1.5, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2], [x, q[0], q[1]]], 0.012))); }); mg.push(U.moved(new THREE.TorusGeometry(0.075, 0.017, LOW ? 5 : 6, K.seg(16)), [0, p[0], p[1]], [0, PI / 2, 0])); });
    K.add(gMl, U.merge(mg), U.MM(K, 0x3fd0a4, { flatBump: true, r: 0.36, ei: 0.05 }));
    K.lab(ml, 'خط M', [0, Y0 + 0.36, 0.3], [0, Y0 + 1.05, 0.8]);

    /* ١٠ الحزمة A: غلاف شفاف داكن بطول الميوسين، طوله ثابت */
    const ab = K.part(B, 'aband', 'الحزمة A', 20, 'حزمة (شريط) داكنة اللون تنتج عن تداخل ألياف الأكتين والميوسين.', [0, 0, -1], 0.4), gAb = grp(ab);
    const env = new THREE.CylinderGeometry(0.6, 0.6, 2 * MH, K.seg(48), 1, true); env.rotateZ(PI / 2); K.add(gAb, env, U.MM(K, 0x7a2a50, { op: 0.16, flatBump: true, double: true, ei: 0.05 })).userData.noOcclude = true;
    const ringA = U.merge([-1, 1].map(s => U.moved(new THREE.TorusGeometry(0.6, 0.009, 6, K.seg(60)), [s * MH, 0, 0], [0, PI / 2, 0]))); K.add(gAb, ringA, U.MM(K, 0xd06a96, { flatBump: true }));

    /* ١١ قطعة عضلية: مقياس بين خطي Z يقصر مع الانقباض */
    const ms = K.part(B, 'measure', 'قطعة عضلية', 21, 'الوحدة الوظيفية في اللييف العضلي والجزء الذي ينقبض من العضلة، وتمتد من خط Z إلى خط Z آخر.', [0, -1, 0], 0.4), gMs = grp(ms); gMs.position.y = Y0 - 0.84;
    const msM = U.MM(K, 0xf2c14e, { flatBump: true, r: 0.35, ei: 0.08 }), bar = K.add(gMs, U.moved(new THREE.CylinderGeometry(0.014, 0.014, 1, 10, 1), null, [0, 0, PI / 2]), msM);
    const tipG = U.merge([U.moved(new THREE.ConeGeometry(0.048, 0.13, K.seg(18), 1), [-0.065, 0, 0], [0, 0, -PI / 2]), U.moved(new THREE.CylinderGeometry(0.011, 0.011, 0.22, 8), [0, 0.03, 0])]), tR = K.add(gMs, tipG, msM), tL = K.add(gMs, tipG, msM); tL.rotation.y = PI;
    K.lab(ms, 'قطعة عضلية', [0, Y0 - 0.84, 0], [0.2, Y0 - 1.25, 0.6]);

    /* ١٢ أيونات الكالسيوم و١٣ ATP */
    const ca = K.part(B, 'calcium', 'أيونات الكالسيوم', 22, 'تتحرر إلى اللييف العضلي عندما يصل السيال العصبي إلى العضلة، فتسبب ارتباط الأكتين والميوسين معا.', [0, 0.4, 1], 0.4), gCa = grp(ca), R = K.rng(11), NC = LOW ? 26 : 40;
    const CL = []; for (let i = 0; i < NC; i++) { const c = AC[i % AC.length], s = i % 2 ? 1 : -1, a = 0.35 + 2.4 * R(), x = s * (0.12 + 0.95 * R()); CL.push({ to: [x, c[0] + 0.05 * cos(a), c[1] + 0.05 * sin(a)], from: [x + s * 0.25 * R(), 0.72 * cos(a * 0.8 + 0.3) + 0.06, 0.55 + 0.3 * R()], d: 0.35 * R() }); }
    const cI = K.inst(gCa, new THREE.SphereGeometry(0.027, LOW ? 7 : 9, LOW ? 5 : 7), U.MM(K, 0xffe14d, { flatBump: true, r: 0.25, ei: 0.3 }), CL.map(c => ({ p: c.from })));
    const at = K.part(B, 'atp', 'ATP', 22, 'الطاقة التي تنتجها الميتوكندريا، تحتاج إليها عملية الانقباض، ويحتاج الجسم إليها لضخ الكالسيوم بعيدا عن اللييف العضلي لكي تنبسط العضلة.', [0, -0.4, 1], 0.4), gAt = grp(at);
    const sp = (x, y, r) => new THREE.SphereGeometry(r, LOW ? 7 : 10, LOW ? 5 : 7).translate(x, y, 0);
    const atpG = U.merge([U.paint(U.moved(new THREE.CylinderGeometry(0.036, 0.036, 0.024, 6), [-0.095, 0.03, 0], [PI / 2, 0, 0]), 0x46b06a), U.paint(U.moved(new THREE.CylinderGeometry(0.03, 0.03, 0.022, 5), [-0.035, 0, 0], [PI / 2, 0, 0]), 0xf4d9a0), ...[0.02, 0.066, 0.112].map((x, i) => U.paint(sp(x, i % 2 ? 0.012 : 0, 0.026), i === 2 ? 0xff6a2a : 0xf29f05))]);
    const TL = []; for (let i = 0; i < (LOW ? 7 : 10); i++) { const s = i % 2 ? 1 : -1, a = 0.1 + 1.25 * R(); TL.push({ x: s * (0.2 + 0.62 * R()), a, d: R() }); }
    const tI = K.inst(gAt, atpG, vcm(0x7a4a10, { r: 0.3 }), TL.map(q => ({ p: [q.x, 0.62 * cos(q.a), 0.62 * sin(q.a)] })));

    /* خطا تكبير رفيعان من اللييف إلى القطعة المكبرة */
    K.add(ms, U.merge([[1.2, -Z0], [1.5, Z0]].map(q => U.tubeGeo(K, [[q[0], YF - RB, 0.02], [mix(q[0], q[1], 0.5), mix(YF, Y0 + 0.68, 0.6), 0], [q[1], Y0 + 0.7, 0]], 0.0065, null, 24, 5))), U.MM(K, 0xf2c14e, { op: 0.55, flatBump: true }));

    /* ================= الحركة: c = الانقباض، k = ارتباط الجسور، g = وجود الكالسيوم ================= */
    const qh = new THREE.Quaternion(), ax = K.V3(0, 0, 1), qf = new THREE.Quaternion();
    function pose(c, k, g, t, atpOn) {
      const Z = mix(Z0, Z1, c); aR.position.x = zR.position.x = Z; aL.position.x = zL.position.x = -Z;
      bar.scale.x = 2 * Z - 0.24; tR.position.x = Z; tL.position.x = -Z;
      const f = mix(1, 0.86, c), w = mix(1, 1.07, c); fG.scale.set(f, w, w); bG.scale.set(f, w, w); fG.position.x = bG.position.x = 0;
      for (let i = 0; i < HL.length; i++) {
        /* دورة الجسر: ارتباط مائل نحو Z، ثم شد نحو M، ثم انفصال وعودة */
        const h = HL[i], b = HB[i], p = ((c * 3.2 + h.ph) % 1 + 1) % 1, on = p < 0.62, u = on ? p / 0.62 : 1 - (p - 0.62) / 0.38, lift = on ? 1 : 1 - 0.32 * sin(PI * (p - 0.62) / 0.38), an = mix(-1.02, mix(-0.62, 0.5, on ? sst(0.12, 0.95, u) : sst(0, 1, u)), k), s = mix(0.86, lift, k);
        qf.setFromAxisAngle(ax, -an); qh.copy(b.qB).multiply(qf); U.setInst(hI, i, [h.x, h.y + b.o[1] * 0.052, h.z + b.o[2] * 0.052], qh, s * 1.12);
      }
      for (let i = 0; i < CL.length; i++) { const q = CL[i], e = U.ease((g * 1.35 - q.d)), j = 0.018 * (1 - e); const sh = (q.to[0] > 0 ? 1 : -1) * (Z - Z0) * e; U.setInst(cI, i, [mix(q.from[0], q.to[0], e) + sh + j * sin(t * 2 + i), mix(q.from[1], q.to[1], e) + 0.1 * sin(PI * e) + j * cos(t * 1.7 + i * 2), mix(q.from[2], q.to[2], e)], null, 0.55 + 0.45 * sst(0.02, 0.2, g)); }
      for (let i = 0; i < TL.length; i++) { const q = TL[i], cy = (t * 0.32 + q.d) % 1, r = atpOn ? mix(0.86, 0.5, U.ease(cy * 1.4)) : 0.8 + 0.02 * sin(t + i), s = atpOn ? sst(0, 0.12, cy) * (1 - sst(0.75, 1, cy)) : 1; U.setInst(tI, i, [q.x + 0.04 * sin(t * 0.8 + i), r * cos(q.a), r * sin(q.a)], [0.2 * sin(t + i), 0.3 * sin(t * 0.7 + i), 0.5 * sin(t * 0.5 + i * 2)], max(s, 0.001)); }
    }
    /* المؤقت: دورة كاملة 9 ثوان: وصول الكالسيوم، ارتباط، انقباض، ثبات، انبساط */
    const cyc = (t, T) => { const u = (t / T) % 1; return { g: sst(0.04, 0.2, u) * (1 - sst(0.66, 0.84, u)), k: sst(0.16, 0.26, u) * (1 - sst(0.64, 0.7, u)), c: sst(0.24, 0.56, u) * (1 - sst(0.68, 0.94, u)), a: u > 0.2 && u < 0.92 }; };
    [hM, zM, nM].forEach(m => { m.emissive.multiplyScalar(0.4); m.userData.baseEmis = m.emissive.clone(); });
    const fr = framer(B); let step = -1, tt = 0, t00 = null; const S1 = { c: 0, k: 0, g: 0 };
    const GOAL = { '0': 'cyc', '1': [0, 0, 0], '2': [0, 0, 0], '3': [0, 1, 1], '4': 'pull', '5': 'cyc', '6': 'full', '7': 'relax' };
    const target = (i, s) => { const g = GOAL[i]; if (i < 0 || g === 'cyc') { const q = cyc(s, 9); return [q.c, q.k, q.g, q.a]; } if (g === 'pull') return [0.15 + 0.62 * (0.5 - 0.5 * cos(s * 0.75)), 1, 1, true]; if (g === 'full') return [sst(0.2, 2.6, s), 1, 1, true]; if (g === 'relax') return [1 - sst(1, 3.6, s), 1 - sst(0.6, 1.2, s), 1 - sst(0.3, 2.4, s), true]; return [g[0], g[1], g[2], false]; };
    pose(0.28, 1, 1, 0, false);
    B.root.rotation.set(0.1, -0.3, 0);
    K.idle(B, t => {
      const dt = t00 === null ? 0 : cl(t - t00, 0, 0.1); t00 = t; tt += dt; const g = target(step, tt), e = step < 0 ? 1 - Math.exp(-dt * 7) : 1 - Math.exp(-dt * 6);
      S1.c += (g[0] - S1.c) * e; S1.k += (g[1] - S1.k) * e; S1.g += (g[2] - S1.g) * e; pose(S1.c, S1.k, S1.g, t, g[3]); fr.tick(t);
    });
    const MID = [0, Y0, 0], VIEW = [null, [MID, 1.55], [MID, 1.55], [[0.35, Y0 + 0.1, 0.2], 0.95], [[0.5, Y0 + 0.2, 0.35], 0.6], [MID, 1.6], [MID, 1.6], [MID, 1.6]], STILL = [[0.28, 1, 1], [0, 0, 0], [0, 0, 0], [0, 1, 1], [0.4, 1, 1], [0.55, 1, 1], [1, 1, 1], [0, 0, 0]], ZM = ['fiber', 'myofibril', 'nucleus', 'mito'], IONS = ['calcium', 'atp'];
    K.views(B, {
      xray: ['fiber', 'actin', 'zline'],
      cutaway: { parts: ['fiber', 'myofibril', 'actin', 'zline', 'aband', 'myosin', 'heads', 'mline'], normal: [0, 0, -1], point: [0, 0, 0.1] },
      steps: [
        { caption: 'تتكون الليفة العضلية من وحدات صغيرة تسمى اللييفات العضلية، وتحتوي بدورها على الميوسين والأكتين، وهما وحدات صغيرة من الخيوط البروتينية.', sourcePage: 20, parts: ['fiber', 'myofibril', 'nucleus', 'mito'] },
        { caption: 'القطعة العضلية وحدة الوظيفة والجزء الذي ينقبض من العضلة، وتمتد من خط Z إلى خط Z آخر. ويبدأ خط Z من المكان الذي ترتبط فيه خيوط الأكتين الرفيعة.', sourcePage: 20, parts: ['measure', 'zline', 'actin', 'myosin'], hide: [...ZM, ...IONS] },
        { caption: 'ينتج عن تداخل ألياف الأكتين والميوسين حزمة (شريط) داكنة اللون تسمى الحزمة A، أما خط M فيتكون من ألياف الميوسين فقط.', sourcePage: 20, parts: ['aband', 'mline', 'myosin'], hide: [...ZM, ...IONS] },
        { caption: 'عندما يصل السيال العصبي إلى العضلة تتحرر أيونات الكالسيوم إلى اللييف العضلي، فيسبب ارتباط الأكتين والميوسين معا.', sourcePage: 22, parts: ['calcium', 'actin', 'myosin', 'heads'], hide: [...ZM, 'atp'] },
        { caption: 'تتكون جسور عرضية بين الميوسين والأكتين، ويستخدم ATP لتغيير مواقع الجسور العرضية، مما يسبب حركة خيوط الأكتين.', sourcePage: 21, parts: ['heads', 'atp', 'actin', 'myosin'], hide: ZM },
        { caption: 'نظرية الخيوط المنزلقة: تنزلق خيوط الأكتين بعضها في اتجاه بعض مسببة انقباض العضلة، أما خيوط الميوسين فثابتة لا تتحرك.', sourcePage: 20, parts: ['actin', 'myosin', 'heads', 'zline', 'measure'], hide: [...ZM, ...IONS] },
        { caption: 'تسحب خيوط الأكتين نحو مركز القطعة العضلية فيحدث الانقباض، وتحتاج هذه العملية إلى الطاقة ATP التي تنتجها الميتوكندريا.', sourcePage: 22, parts: ['actin', 'myosin', 'heads', 'zline', 'mline', 'measure', 'atp'], hide: [...ZM, 'calcium'] },
        { caption: 'عند انبساط العضلة تنزلق الخيوط مرة أخرى لتعود إلى وضعها الطبيعي، ويحتاج الجسم إلى ATP لضخ الكالسيوم بعيدا عن اللييف العضلي.', sourcePage: 22, parts: ['actin', 'myosin', 'heads', 'zline', 'measure', 'calcium', 'atp'], hide: ZM }
      ],
      onStep: i => { step = i; tt = 0; quiet(B, i > 0 ? B.root.userData.views.steps[i] : null); const v = VIEW[i]; fr.go(v ? v[0] : null, v ? v[1] : 0); if (!B.upd) { const q = i < 0 ? [0.28, 1, 1] : STILL[i]; pose(q[0], q[1], q[2], 0, false); } }
    });
  });
})();
