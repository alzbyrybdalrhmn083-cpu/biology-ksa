/* =====================================================================
 * biology-ksa — js/book3d/book-stage.js (محرك الكتاب المشترك لكل المقررات)
 * مشهد Three.js (r128): كتاب ثلاثي الأبعاد + منصة هولوجرام + مكتبة مجسمات علمية
 * الربط: window.BioKSA  (lesson:change / model:command / stage:snapshot / theme:change / course:change)
 * كل ما يخص مقرراً بعينه (عنوان الغلاف، ألوان الجلد، علامة الصفحات، فواصل الفصول) يأتي من
 * المقرر النشط في window.BioCourses (js/courses) — لا قيم خاصة بمقرر داخل هذا الملف.
 * ===================================================================== */
(function () {
'use strict';

const THREE = window.THREE;
if (!THREE) { console.error('[book-stage] Three.js غير محمّلة'); return; }

/* ---------------------------------------------------------------------
 * 0) ثوابت وأدوات عامة
 * ------------------------------------------------------------------- */
const PI = Math.PI;
const FONT = '"Cairo","Tajawal","Noto Naskh Arabic","Segoe UI",Tahoma,Arial,sans-serif';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const toV = p => (p && p.isVector3) ? p : V3(p[0], p[1], p[2]);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function fib(n, r) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) * 2 / n, rad = Math.sqrt(1 - y * y), ph = i * 2.399963;
    out.push(V3(Math.cos(ph) * rad * r, y * r, Math.sin(ph) * rad * r));
  }
  return out;
}
function toArabicDigits(n) { return String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]); }
function icoVerts(detail, r) {
  const g = new THREE.IcosahedronGeometry(r, detail), a = g.attributes.position, seen = {}, out = [];
  for (let i = 0; i < a.count; i++) {
    const v = V3(a.getX(i), a.getY(i), a.getZ(i)), k = v.toArray().map(x => x.toFixed(3)).join(',');
    if (!seen[k]) { seen[k] = 1; out.push(v); }
  }
  g.dispose();
  return out;
}

/* ---------------------------------------------------------------------
 * 1) مساعدات بناء المجسمات
 * ------------------------------------------------------------------- */
const _bumpTex = (function () {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const x = cv.getContext('2d'), R = rng(42);
  x.fillStyle = '#808080'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 650; i++) {
    const v = Math.floor(105 + R() * 55);
    x.fillStyle = `rgb(${v},${v},${v})`;
    x.beginPath(); x.arc(R() * 128, R() * 128, 1.5 + R() * 4.5, 0, PI * 2); x.fill();
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2);
  return t;
})();

function mat(color, o) {
  o = o || {};
  const op = o.op !== undefined ? o.op : 1;
  const ei = o.ei !== undefined ? o.ei : 0.16;
  const m = new THREE.MeshPhysicalMaterial({
    color: color,
    roughness: o.r !== undefined ? Math.min(o.r, 0.55) : 0.3,
    metalness: o.m !== undefined ? o.m : 0.08,
    clearcoat: op < 0.7 ? 0.55 : 0.35,
    clearcoatRoughness: 0.22,
    bumpMap: o.flat ? null : _bumpTex,
    bumpScale: o.flat ? 0 : 0.018,
    emissive: o.e !== undefined ? o.e : color,
    emissiveIntensity: ei,
    transparent: op < 1, opacity: op, side: o.side || THREE.FrontSide,
    flatShading: !!o.flat, wireframe: !!o.wire
  });
  m.userData.baseOp = op; m.userData.baseEI = ei; m.userData.baseEmis = new THREE.Color(o.e !== undefined ? o.e : color);
  return m;
}
function add(g, geo, m, pos, rot, sc) {
  const me = new THREE.Mesh(geo, m);
  if (pos) me.position.set(pos[0], pos[1], pos[2]);
  if (rot) me.rotation.set(rot[0], rot[1], rot[2]);
  if (sc) me.scale.set(sc[0], sc[1], sc[2]);
  g.add(me); return me;
}
const sph = (g, r, c, pos, sc, o) => add(g, new THREE.SphereGeometry(r, 24, 18), mat(c, o), pos, null, sc);
const cyl = (g, rt, rb, h, c, pos, rot, o) => add(g, new THREE.CylinderGeometry(rt, rb, h, 20), mat(c, o), pos, rot);
const tor = (g, R, r, c, pos, rot, o, sc) => add(g, new THREE.TorusGeometry(R, r, 12, 40), mat(c, o), pos, rot, sc);
const box = (g, w, h, d, c, pos, rot, o) => add(g, new THREE.BoxGeometry(w, h, d), mat(c, o), pos, rot);
const cone = (g, r, h, c, pos, rot, o) => add(g, new THREE.ConeGeometry(r, h, 16), mat(c, o), pos, rot);
function tube(g, pts, r, c, o, seg) {
  const cu = new THREE.CatmullRomCurve3(pts.map(toV));
  return add(g, new THREE.TubeGeometry(cu, seg || 48, r, 8, false), mat(c, o));
}
function link(g, a, b, r, c, o) {
  a = toV(a); b = toV(b);
  const d = b.clone().sub(a), L = Math.max(d.length(), 1e-4);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 8), (c && c.isMaterial) ? c : mat(c, o));
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize());
  g.add(m); return m;
}
function limb(g, pts, r, c, o) {
  const m = mat(c, o), sg = new THREE.SphereGeometry(r * 1.25, 10, 8);
  for (let i = 0; i < pts.length - 1; i++) link(g, pts[i], pts[i + 1], r, m);
  for (let i = 0; i < pts.length; i++) { const s = new THREE.Mesh(sg, m); s.position.copy(toV(pts[i])); g.add(s); }
}
function caps(g, r, len, c, pos, rot, o) {
  const grp = new THREE.Group(), m = mat(c, o);
  grp.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 16, 1), m));
  const a = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m); a.position.y = len / 2; grp.add(a);
  const b = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m); b.position.y = -len / 2; grp.add(b);
  if (pos) grp.position.set(pos[0], pos[1], pos[2]);
  if (rot) grp.rotation.set(rot[0], rot[1], rot[2]);
  g.add(grp); return grp;
}
function ringMesh(g, rOut, rIn, depth, c, pos, o) {
  const s = new THREE.Shape(); s.absarc(0, 0, rOut, 0, PI * 2, false);
  if (rIn > 0) { const h = new THREE.Path(); h.absarc(0, 0, rIn, 0, PI * 2, true); s.holes.push(h); }
  const geo = new THREE.ExtrudeGeometry(s, { depth: depth, bevelEnabled: false, curveSegments: 40 });
  geo.translate(0, 0, -depth / 2);
  return add(g, geo, mat(c, Object.assign({ side: THREE.DoubleSide }, o || {})), pos);
}
/* بطاقة تسمية داخل المشهد (Sprite تواجه القارئ دائماً): تُرسم بدقة ١٫٥× مع خرائط تصغير (Mipmaps)
   وتباين عالٍ حتى تبقى حروفها العربية حادة عند التكبير في وضع الفحص */
const LABEL_RES = 1.5;
function label(text, o) {
  o = o || {};
  const cv = document.createElement('canvas'); cv.width = 512 * LABEL_RES; cv.height = 128 * LABEL_RES;
  const x = cv.getContext('2d'); x.scale(LABEL_RES, LABEL_RES);
  x.fillStyle = o.bg || 'rgba(6,22,40,0.72)';
  x.beginPath();
  if (x.roundRect) x.roundRect(6, 14, 500, 100, 40); else x.rect(6, 14, 500, 100);
  x.fill();
  x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = o.color || '#ffffff'; x.font = '700 ' + (o.font || 50) + 'px ' + FONT;
  x.fillText(text, 256, 66);
  /* r128: encoding هو واجهة فضاء الألوان الصحيحة لهذا الإصدار (colorSpace ظهرت في r152) */
  const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
  const sm = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  sm.userData.baseOp = 1;
  const sp = new THREE.Sprite(sm); sp.scale.set(o.w || 0.9, (o.w || 0.9) / 4, 1);
  sp.userData.callout = { text: text, bg: o.bg || '', color: o.color || '' };
  if (o.pos) sp.position.set(o.pos[0], o.pos[1], o.pos[2]);
  return sp;
}
function helixPts(R, len, turns, n, ph) {
  const out = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = t * turns * PI * 2 + (ph || 0); out.push([R * Math.cos(a), (t - 0.5) * len, R * Math.sin(a)]); }
  return out;
}

function Builder() { this.root = new THREE.Group(); this.parts = []; this.upd = null; }
Builder.prototype.part = function (key, lab, desc, dir, dist) {
  const g = new THREE.Group();
  g.userData = { key: key, label: lab, desc: desc, dir: dir ? V3(dir[0], dir[1], dir[2]).normalize() : null, dist: dist !== undefined ? dist : 1.1 };
  this.root.add(g); this.parts.push(g); return g;
};

const MODELS = {};
const def = (key, name, build) => { MODELS[key] = { name: name, build: build }; };

/* ---------------------------------------------------------------------
 * 2) مكتبة المجسمات العلمية (32 مجسماً)
 * ------------------------------------------------------------------- */

/* 2-1 خلية حيوانية */
def('cell', 'خلية حيوانية', B => {
  const m = B.part('membrane', 'غشاء الخلية', 'غشاء بلازمي مرن من طبقتين فوسفوليبيديتين تتخللهما بروتينات؛ يحيط بالسيتوبلازم وينظّم دخول المواد وخروجها بنفاذية اختيارية.', [0, 1, 0]);
  sph(m, 1.7, 0x58c4dd, [0, 0, 0], [1.12, 0.95, 1], { op: 0.2, r: 0.15, ei: 0.25 });
  const R = rng(7);
  for (let i = 0; i < 26; i++) sph(m, 0.035, 0xbfeeff, [(R() - 0.5) * 3, (R() - 0.5) * 2.2, (R() - 0.5) * 2.4], null, { op: 0.6 });
  const n = B.part('nucleus', 'النواة', 'مركز التحكم في الخلية؛ يحوي DNA على هيئة كروماتين داخل غلاف نووي مزدوج ذي مسام، وفيه النُّويّة التي تُصنَّع فيها وحدات الرايبوسوم.', [-1, 0.6, 0.4]);
  sph(n, 0.62, 0x8b6cff, [-0.35, 0.15, 0], null, { op: 0.35, ei: 0.3 });
  sph(n, 0.22, 0x3b1f9e, [-0.4, 0.12, 0.05]);
  for (let i = 0; i < 12; i++) sph(n, 0.06, 0xc7b8ff, [-0.35 + (R() - 0.5) * 0.7, 0.15 + (R() - 0.5) * 0.7, (R() - 0.5) * 0.7]);
  const mi = B.part('mitochondria', 'الميتوكندريا', 'محطة الطاقة؛ غشاء خارجي أملس وغشاء داخلي مطوي على شكل أعراف (cristae) تجري عليها مراحل التنفس الخلوي الهوائي لإنتاج ATP.', [1, -0.3, 0.5]);
  [[0.9, -0.5, 0.5, 0.4], [0.8, 0.7, -0.5, -0.6], [-0.3, -0.75, -0.6, 0.9]].forEach(a => {
    const g = new THREE.Group(); g.position.set(a[0], a[1], a[2]); g.rotation.set(0, a[3], a[3] * 0.7);
    sph(g, 0.3, 0xff7a45, [0, 0, 0], [1.7, 0.8, 0.8], { op: 0.6 });
    for (let i = -2; i <= 2; i++) box(g, 0.04, 0.3, 0.3, 0xffb08a, [i * 0.12, 0, 0]);
    mi.add(g);
  });
  const er = B.part('er', 'الشبكة الإندوبلازمية', 'شبكة من الأغشية والأنابيب متصلة بالغلاف النووي؛ الخشنة عليها رايبوسومات لتصنيع البروتين، والملساء تصنّع الدهون وتُحيّد السموم.', [-0.4, -1, 0.4]);
  for (let k = 0; k < 3; k++) {
    const pts = [];
    for (let j = 0; j < 16; j++) pts.push([-1.2 + j * 0.16, -0.55 - k * 0.17 + 0.14 * Math.sin(j * 1.1 + k), -0.55 + 0.35 * Math.cos(j * 0.8 + k * 2)]);
    tube(er, pts, 0.055, 0x2ec4b6, { op: 0.9 }, 40);
    if (k < 2) pts.forEach((p, j) => { if (j % 2 === 0) sph(er, 0.04, 0x0b5d57, [p[0], p[1] + 0.07, p[2]]); });
  }
  const go = B.part('golgi', 'جهاز جولجي', 'أكياس مفلطحة مكدّسة تعدّل البروتينات والدهون القادمة من الشبكة الإندوبلازمية وتفرزها وتغلّفها في حويصلات تنقلها داخل الخلية أو خارجها.', [0.6, 1, -0.3]);
  for (let i = 0; i < 5; i++) sph(go, 0.5 - i * 0.02, 0xffc233, [0.75, 0.15 + i * 0.13, -0.5], [1, 0.16, 0.7], { ei: 0.2 });
  [[1.35, 0.5, -0.5], [1.4, 0.15, -0.3], [0.2, 0.6, -0.7]].forEach(p => sph(go, 0.07, 0xffe08a, p));
  const ri = B.part('ribosomes', 'الرايبوسومات', 'تراكيب دقيقة جداً غير محاطة بغشاء، توجد حرة في السيتوبلازم أو ملتصقة بالشبكة الإندوبلازمية الخشنة، وفيها يُصنَّع البروتين.', [-0.4, 1, 0.8], 0.9);
  for (let i = 0; i < 46; i++) { const a = R() * PI * 2, b = (R() - 0.5) * PI * 0.9, r = 0.8 + R() * 0.75; sph(ri, 0.032, 0x0e8f7a, [Math.cos(a) * Math.cos(b) * r * 1.05, Math.sin(b) * r * 0.85, Math.sin(a) * Math.cos(b) * r], null, { ei: 0.45 }); }
  const ly = B.part('lysosomes', 'الأجسام المحللة (الليسوسومات)', 'حويصلات غشائية تحوي إنزيمات هاضمة تحلل الجزيئات الكبيرة والعضيات التالفة وما تبتلعه الخلية من مواد غريبة.', [0.3, -1, 0.9], 1.0);
  [[0.25, -0.95, 0.75], [-1.1, 0.55, 0.55], [1.25, -0.2, 0.55]].forEach(p => { sph(ly, 0.16, 0xd04dff, p, null, { op: 0.75, ei: 0.35 }); sph(ly, 0.07, 0x7a1fa3, [p[0] + 0.03, p[1] + 0.02, p[2] + 0.06]); });
  const ce = B.part('centrioles', 'المريكزان (Centrioles)', 'زوج من الأسطوانات المتعامدة المكوّنة من أنيببات دقيقة قرب النواة في الخلية الحيوانية، يشاركان في تنظيم انقسام الخلية.', [-1, -0.6, -0.6], 1.0);
  const cg = new THREE.Group(); cg.position.set(-0.95, -0.45, -0.55); ce.add(cg);
  [[0, 0, 0], [PI / 2, 0, 0]].forEach((r, j) => { const g = new THREE.Group(); g.rotation.set(r[0], r[1], r[2]); g.position.x = j * 0.16; cg.add(g); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; cyl(g, 0.018, 0.018, 0.3, 0x9fe870, [Math.cos(a) * 0.07, 0, Math.sin(a) * 0.07], null, { ei: 0.4 }); } });
  /* تسميات تفاعلية داخل المشهد */
  [[m, 'غشاء الخلية', [0, 1.95, 0]], [n, 'النواة', [-0.4, 0.95, 0.35]], [mi, 'الميتوكندريا', [1.25, -0.95, 0.9]],
   [er, 'الشبكة الإندوبلازمية', [-1.05, -1.15, 0.2]], [go, 'جهاز جولجي', [1.15, 0.95, -0.4]], [ri, 'الرايبوسومات', [0.4, 0.55, 1.15]],
   [ly, 'الأجسام المحللة', [0.35, -1.45, 0.9]], [ce, 'المريكزان', [-1.45, -0.1, -0.7]]]
    .forEach(a => a[0].add(tagLabel(a[1], { pos: a[2], w: a[1].length > 12 ? 1.15 : 0.9 })));
});

/* 2-2 خلية نباتية */
def('plant_cell', 'خلية نباتية', B => {
  const w = B.part('wall', 'جدار الخلية والغشاء', 'جدار سليلوزي صلب يحيط بالغشاء البلازمي؛ يمنح الخلية النباتية شكلها ودعمها ويمنع انفجارها عند امتلاء الفجوة بالماء.', [0, 1, 0]);
  box(w, 3.6, 2.5, 2.3, 0x7bd36b, [0, 0, 0], null, { op: 0.16, r: 0.3, ei: 0.2 });
  box(w, 3.38, 2.28, 2.08, 0x4fa96a, [0, 0, 0], null, { op: 0.12, r: 0.3 });
  const v = B.part('vacuole', 'الفجوة العصارية', 'فجوة مركزية كبيرة يحيط بها غشاء فجوي (التونوبلاست) تخزّن الماء والأملاح والسكريات والأصباغ، وتولّد ضغط الامتلاء الذي يدعم الخلية.', [0, -0.5, 0.3]);
  sph(v, 1.0, 0x4aa3ff, [0.35, -0.05, 0], [1.25, 0.95, 0.8], { op: 0.5, ei: 0.25 });
  const c = B.part('chloroplasts', 'البلاستيدات الخضراء', 'عضيات التمثيل الضوئي؛ بداخلها أقراص ثايلاكويد مكدّسة (جرانا) تحمل الكلوروفيل، وتحيط بها مادة أساسية (ستروما) تجري فيها تفاعلات التثبيت الكربوني.', [0, 0.6, 1]);
  [[-1.3, 0.85, 0.6], [-1.3, -0.85, -0.5], [1.3, 0.85, -0.45], [1.35, -0.8, 0.5], [0.2, 0.98, 0.5]].forEach((a, i) => {
    const g = new THREE.Group(); g.position.set(a[0], a[1], a[2]); g.rotation.z = i;
    sph(g, 0.3, 0x2fb344, [0, 0, 0], [1.5, 0.8, 0.8], { op: 0.55 });
    for (let k = -1; k <= 1; k++) for (let j = 0; j < 3; j++) cyl(g, 0.09, 0.09, 0.03, 0x146b2c, [k * 0.22, (j - 1) * 0.06, 0]);
    c.add(g);
  });
  const n = B.part('nucleus', 'النواة', 'تحوي المادة الوراثية وتتحكم في أنشطة الخلية، وتُدفع في الخلايا الناضجة إلى جانب الخلية بسبب الفجوة الكبيرة.', [-1, 0.2, 0.2]);
  sph(n, 0.38, 0x8b6cff, [-1.25, -0.05, 0.1], null, { op: 0.6, ei: 0.3 });
  sph(n, 0.14, 0x3b1f9e, [-1.28, -0.05, 0.2]);
  const mi = B.part('mitochondria', 'الميتوكندريا', 'تحرّر الطاقة من الغذاء عبر التنفس الخلوي وتُنتج ATP؛ توجد في الخلية النباتية مع البلاستيدات لأن النبات يتنفس أيضاً.', [0.8, -0.6, 0.8]);
  [[1.3, 0.1, 0.8], [-0.6, -0.9, 0.7], [0.6, 0.2, -0.95]].forEach((p, i) => sph(mi, 0.2, 0xff7a45, p, [1.6, 0.7, 0.7], { op: 0.8 }).rotation.z = i);
});

/* 2-3 جزيء DNA */
def('dna', 'جزيء DNA', B => {
  const N = 26, R = 0.55, step = 0.17;
  const P = (i, s) => { const a = i * 0.55 + (s ? PI : 0); return [R * Math.cos(a), (i - N / 2) * step, R * Math.sin(a)]; };
  const mk = (s, key, lab, desc, dir, col) => {
    const g = B.part(key, lab, desc, dir, 1.0), pts = [];
    for (let i = -1; i <= N + 1; i++) pts.push(P(i, s));
    tube(g, pts, 0.07, col, { ei: 0.25 }, 160);
    for (let i = 0; i <= N; i++) sph(g, 0.1, 0xf5f5ff, P(i, s), null, { ei: 0.15 });
    return g;
  };
  mk(0, 'strand1', 'السلسلة الأولى (الهيكل السكري–الفوسفاتي)', 'سلسلة من وحدات سكر الريبوز منقوص الأكسجين والفوسفات المتناوبة بروابط تساهمية فوسفاتية ثنائية الإستر، وتُشكّل الهيكل الخارجي للجزيء.', [1, 0, 0], 0xff7a45);
  mk(1, 'strand2', 'السلسلة الثانية (متضادة التوازي)', 'السلسلة المكمّلة تسير في اتجاه معاكس (5′→3′ مقابل 3′→5′)، وتلتف مع الأولى لتكوين اللولب المزدوج.', [-1, 0, 0], 0x4aa3ff);
  const at = B.part('at', 'الزوجان A–T (الأدينين والثايمين)', 'يرتبط الأدينين بالثايمين برابطتين هيدروجينيتين فقط؛ الأدينين قاعدة بيورين (حلقتان) والثايمين قاعدة بيريميدين (حلقة واحدة).', [0, 0, 1], 1.2);
  const gc = B.part('gc', 'الزوجان G–C (الجوانين والسيتوسين)', 'يرتبط الجوانين بالسيتوسين بثلاث روابط هيدروجينية، لذا تكون المناطق الغنية بـ G–C أكثر ثباتاً وأعلى في درجة انصهار DNA.', [0, 0, -1], 1.2);
  for (let i = 0; i <= N; i++) {
    const a = toV(P(i, 0)), b = toV(P(i, 1)), mid = a.clone().lerp(b, 0.5), isAT = i % 2 === 0, g = isAT ? at : gc;
    const c1 = isAT ? 0x39d98a : 0xffc233, c2 = isAT ? 0xff5d73 : 0x9a7bff;
    link(g, a, mid, 0.05, i % 4 < 2 ? c1 : c2, { ei: 0.3 }); link(g, mid, b, 0.05, i % 4 < 2 ? c2 : c1, { ei: 0.3 });
  }
  /* تسميات تفاعلية داخل المشهد (تتبع أجزاءها عند التفكيك والتظليل) */
  B.parts[0].add(tagLabel('السلسلة الأولى', { pos: [1.05, 2.0, 0.3], w: 1.1 }));
  B.parts[1].add(tagLabel('السلسلة الثانية', { pos: [-1.05, -2.0, 0.3], w: 1.1 }));
  at.add(tagLabel('A–T  رابطتان', { pos: [1.2, 0.45, 0.4], w: 1.05 }));
  gc.add(tagLabel('G–C  ثلاث روابط', { pos: [-1.2, -0.45, 0.4], w: 1.1 }));
  B.root.rotation.z = 0.25;
});

/* 2-4 مجهر مركب */
def('microscope', 'المجهر المركب', B => {
  const body = B.part('body', 'القاعدة والذراع ومصدر الضوء', 'القاعدة الثقيلة تثبّت الجهاز، والذراع المنحني يحمل الأنبوب البصري والمنصة، ويضيء المصباح أو المرآة العينة من الأسفل.', [0, -1, -0.3]);
  box(body, 2.0, 0.22, 1.5, 0x2b3a4a, [0, -1.35, 0.1], null, { m: 0.5, r: 0.35 });
  tube(body, [[0, -1.25, -0.55], [0, -0.3, -0.95], [0, 0.7, -0.85], [0, 1.25, -0.3], [0, 1.4, 0.1]], 0.17, 0xe8edf2, { m: 0.3, r: 0.35 }, 60);
  sph(body, 0.17, 0xfff1a8, [0, -1.0, 0.15], null, { e: 0xffd84d, ei: 0.9 });
  const stage = B.part('stage', 'المنصة والمكثف', 'المنصة تحمل الشريحة وتثبّتها بمشبكين، والمكثف والحاجب القزحي يجمعان الضوء ويضبطان شدته ووضوح الصورة.', [0, -1, 0.6]);
  box(stage, 1.4, 0.07, 1.0, 0x1e2a36, [0, -0.35, 0.15], null, { m: 0.5 });
  box(stage, 0.5, 0.025, 0.2, 0xaee7ff, [0, -0.3, 0.15], null, { op: 0.6 });
  box(stage, 0.06, 0.05, 0.3, 0xcfd6dd, [0.35, -0.28, 0.0]); box(stage, 0.06, 0.05, 0.3, 0xcfd6dd, [-0.35, -0.28, 0.0]);
  cyl(stage, 0.22, 0.28, 0.3, 0x55606c, [0, -0.62, 0.15], null, { m: 0.5 });
  tor(stage, 0.24, 0.025, 0xffc233, [0, -0.5, 0.15], [PI / 2, 0, 0]);
  const obj = B.part('objectives', 'العدسات الشيئية', 'عدسات بقوى تكبير مختلفة (×4 و×10 و×40) على قرص دوّار؛ تكوّن صورة مكبّرة للعينة، وتزداد قوة التكبير بزيادة طول العدسة.', [0, -0.6, 1]);
  cyl(obj, 0.33, 0.33, 0.14, 0x39424d, [0, 0.58, 0.15], null, { m: 0.6 });
  [[-0.2, 0.35, 0xff5d5d], [0.2, 0.5, 0xffd84d], [0, 0.65, 0x4aa3ff]].forEach((a, i) => {
    const ang = (i - 1) * 0.6, x = Math.sin(ang) * 0.22, z = 0.15 + Math.cos(ang) * 0.1, len = a[1];
    cyl(obj, 0.07 + i * 0.015, 0.1 + i * 0.015, len, 0xbfc7d1, [x, 0.5 - len / 2, z], null, { m: 0.7, r: 0.25 });
    tor(obj, 0.1 + i * 0.015, 0.02, a[2], [x, 0.5 - len * 0.2, z], [PI / 2, 0, 0], { ei: 0.4 });
  });
  const eye = B.part('eyepiece', 'العدسة العينية والأنبوب', 'العدسة العينية (غالباً ×10) تكبّر الصورة الوسيطة مرة أخرى؛ والتكبير الكلي = قوة العينية × قوة الشيئية.', [0, 1, 0]);
  cyl(eye, 0.17, 0.17, 1.0, 0xd5dbe2, [0, 1.15, 0.15], null, { m: 0.4 });
  cyl(eye, 0.12, 0.14, 0.5, 0x1a1f26, [0, 1.85, 0.15], null, { m: 0.6 });
  cyl(eye, 0.1, 0.1, 0.02, 0x9fe8ff, [0, 2.11, 0.15], null, { e: 0x4ae0ff, ei: 0.6 });
  const kn = B.part('knobs', 'مقبضا الضبط الخشن والدقيق', 'المقبض الخشن يرفع المنصة أو يخفضها بسرعة لإيجاد الصورة، والدقيق يضبط وضوحها بحركات صغيرة (يُستعمل مع التكبير العالي).', [1, 0, 0]);
  [1, -1].forEach(s => {
    cyl(kn, 0.3, 0.3, 0.18, 0x3a4552, [s * 0.35, -0.3, -0.8], [0, 0, PI / 2], { m: 0.5 });
    cyl(kn, 0.17, 0.17, 0.2, 0x7b8896, [s * 0.5, -0.3, -0.8], [0, 0, PI / 2], { m: 0.5 });
  });
});

/* 2-5 هرم التصنيف الثماني */
def('taxonomy_pyramid', 'هرم التصنيف الثماني', B => {
  const names = ['فوق المملكة', 'المملكة', 'الشعبة / القسم', 'الطائفة', 'الرتبة', 'الفصيلة', 'الجنس', 'النوع'];
  /* مثال الكتاب (الشكل ٢-٤): التصنيف الكامل للدب الأمريكي الأسود */
  const bear = ['حقيقية النوى Eukarya', 'الحيوانية Animalia', 'الحبليات Chordata', 'الثدييات Mammalia', 'آكلات اللحوم Carnivora', 'الدبية Ursidae', 'دب Ursus', 'americanus'];
  const info = [
    ['فوق المملكة والمملكة', 'أوسع مستويين في التصنيف: فوق المملكة (البدائيات، البكتيريا، الحقيقية النوى) وتضم مملكة أو أكثر، ثم المملكة التي تتكون من شعب أو أقسام مترابطة كالمملكة الحيوانية والنباتية والفطريات.'],
    ['الشعبة (القسم) والطائفة', 'الشعبة تضم طوائف متقاربة (كالحبليات)، ويُستعمل مصطلح «القسم» بدلاً منها في تصنيف البكتيريا والنباتات؛ والطائفة تضم رتباً متقاربة (كالثدييات).'],
    ['الرتبة والفصيلة', 'الرتبة تضم فصائل متقاربة (كآكلات اللحوم)، والفصيلة تتكون من أجناس متشابهة متقاربة (كالفصيلة الدبية Ursidae).'],
    ['الجنس والنوع', 'الجنس مجموعة من الأنواع الأكثر ترابطاً وتشابهاً (كالجنس Ursus)، والنوع مخلوقات متشابهة تتزاوج وتنتج نسلاً خصباً في الظروف الطبيعية؛ ويُكتب الاسم العلمي بالتسمية الثنائية: Ursus americanus.']
  ];
  const keys = ['top', 'phylum', 'order', 'species'], dists = [0, 0.7, 1.4, 2.1];
  const parts = info.map((a, i) => B.part(keys[i], a[0], a[1], [0, 1, 0], dists[i]));
  for (let i = 0; i < 8; i++) {
    const g = parts[i >> 1], rb = 1.7 * (1 - i / 8) + 0.08, rt = 1.7 * (1 - (i + 1) / 8) + 0.03, y = i * 0.37;
    const col = new THREE.Color().setHSL(0.45 - i * 0.045, 0.62, 0.5);
    add(g, new THREE.CylinderGeometry(rt, rb, 0.34, 4, 1), mat(col, { ei: 0.25, r: 0.35 }), [0, y, 0], [0, PI / 4, 0]);
    const nl = tagLabel(names[i], { pos: [0, y, (rb + rt) / 2 * 0.7071 + 0.08], w: 1.0, max: 60 }); nl.renderOrder = 5; nl.material.depthTest = false; g.add(nl);
    /* بطاقة المثال على يمين المستوى مع خط يصلها به */
    const ex = 1.95 + (rb + rt) * 0.18;
    link(g, [(rb + rt) / 2 * 0.62, y, 0.05], [ex - 0.62, y, 0.05], 0.012, 0xbfeee0, { ei: 0.4 });
    g.add(tagLabel(bear[i], { pos: [ex, y, 0.05], w: 1.25, max: 56, bg: 'rgba(20,45,70,0.82)' }));
  }
  B.root.add(tagLabel('مثال: الدب الأمريكي الأسود', { pos: [2.3, 8 * 0.37 + 0.05, 0.05], w: 1.45, color: '#ffe08a' }));
});

/* 2-6 بكتيريا (عصوية) */
def('bacteria', 'بكتيريا', B => {
  const R = rng(11), rotZ = [0, 0, PI / 2];
  /* الطبقات من الخارج إلى الداخل: المحفظة ← الجدار الخلوي ← الغشاء البلازمي (أجزاء مستقلة ليُقشَّر كلٌّ منها في العرض المفكك) */
  const cp = B.part('capsule', 'المحفظة', 'طبقة هلامية خارجية من السكريات المتعددة تحمي البكتيريا من الجفاف ومن البلعمة، وتساعدها على الالتصاق بالأسطح.', [0, 1, 0]);
  caps(cp, 0.8, 2.0, 0x9be7ff, [0, 0, 0], rotZ, { op: 0.16 });
  const wl = B.part('wall', 'الجدار الخلوي', 'جدار صلب من الببتيدوجليكان يحدد شكل الخلية ويحميها من الانفجار؛ يختلف سمكه بين موجبة جرام وسالبة جرام.', [0, 1, 0]);
  caps(wl, 0.7, 2.0, 0x4aa3ff, [0, 0, 0], rotZ, { op: 0.34 });
  const mb = B.part('membrane', 'الغشاء البلازمي', 'غشاء رقيق من طبقتين فوسفوليبيديتين يلي الجدار مباشرة، ينظّم دخول المواد وخروجها وتجري عليه تفاعلات إنتاج الطاقة.', [0, 1, 0]);
  caps(mb, 0.62, 2.0, 0xa58cff, [0, 0, 0], rotZ, { op: 0.26 });
  const cy = B.part('cytoplasm', 'السيتوبلازم والرايبوسومات', 'مادة شبه سائلة تحوي رايبوسومات صغيرة (70S) تصنّع البروتين؛ ولا تحتوي البكتيريا عضيات محاطة بأغشية.', [0, -1, 0.3]);
  caps(cy, 0.55, 2.0, 0xffd29a, [0, 0, 0], rotZ, { op: 0.25 });
  for (let i = 0; i < 45; i++) { const x = (R() - 0.5) * 2.5; if (Math.abs(x) > 1.4) continue; sph(cy, 0.045, 0xff7a45, [x, (R() - 0.5) * 0.8, (R() - 0.5) * 0.8]); }
  const nu = B.part('nucleoid', 'نظير النواة (الكروموسوم الحلقي)', 'كروموسوم حلقي واحد ملتف يتركز في منطقة غير محاطة بغشاء نووي تسمى نظير النواة، وتقع عليه جينات الخلية البكتيرية.', [0.3, 1, 0.6]);
  add(nu, new THREE.TorusKnotGeometry(0.28, 0.035, 120, 8, 2, 3), mat(0x3b1f9e, { ei: 0.4 }), [-0.1, 0, 0], [0, 0, 0], [1.6, 1, 1]);
  const pm = B.part('plasmid', 'البلازميد', 'حلقات صغيرة من DNA منفصلة عن الكروموسوم، قد تحمل جينات مثل مقاومة المضادات الحيوية، وتنتقل بين البكتيريا عبر الهُديبات في الاقتران.', [1, -0.4, 0.8], 1.0);
  tor(pm, 0.1, 0.022, 0xff5d73, [0.85, 0.2, 0.15], null, { ei: 0.5 }); tor(pm, 0.08, 0.022, 0xff5d73, [0.75, -0.2, -0.2], [1, 1, 0], { ei: 0.5 });
  const fl = B.part('flagellum', 'السوط', 'خيط بروتيني لولبي (فلاجيلين) يدور بمحرك قاعدي فيدفع البكتيريا في الوسط السائل نحو الغذاء أو بعيداً عن المواد الضارة.', [-1, 0, 0]);
  const fp = []; for (let i = 0; i <= 40; i++) fp.push([-1.85 - i * 0.07, 0.18 * Math.sin(i * 0.7), 0.18 * Math.cos(i * 0.7)]);
  tube(fl, fp, 0.035, 0x39d98a, { ei: 0.3 }, 100); cyl(fl, 0.09, 0.09, 0.12, 0x2b6f56, [-1.82, 0, 0], rotZ);
  const pi = B.part('pili', 'الهُديبات (Pili)', 'زوائد بروتينية قصيرة رفيعة تساعد البكتيريا على الالتصاق بالأسطح والخلايا، وتُستخدم في الاقتران لتبادل البلازميدات بين البكتيريا.', [0, 0.4, 1]);
  fib(30, 0.8).forEach(v => { if (Math.abs(v.x) < 0.9) link(pi, V3(v.x * 1.2, v.y, v.z), V3(v.x * 1.2 + v.x * 0.5, v.y * 1.4, v.z * 1.4), 0.015, 0xd9e2ff); });
  /* تسميات تفاعلية داخل المشهد */
  cp.add(tagLabel('المحفظة', { pos: [0.95, 1.3, 0.2], w: 0.95 }));
  wl.add(tagLabel('الجدار الخلوي', { pos: [-0.6, 1.15, 0.3], w: 1.15 }));
  mb.add(tagLabel('الغشاء البلازمي', { pos: [0.2, 0.95, 0.5], w: 1.2 }));
  cy.add(tagLabel('السيتوبلازم والرايبوسومات', { pos: [0.55, -1.35, 0.3], w: 1.45 }));
  nu.add(tagLabel('نظير النواة', { pos: [-0.75, 0.62, 0.9], w: 1.0 }));
  pm.add(tagLabel('البلازميد', { pos: [1.6, -0.75, 0.6], w: 0.95, bg: 'rgba(170,40,70,0.88)' }));
  fl.add(tagLabel('السوط', { pos: [-3.3, 0.55, 0.1], w: 0.8 }));
  pi.add(tagLabel('الهُديبات', { pos: [2.05, 0.75, 0.4], w: 0.95 }));
});

/* 2-7 آكل البكتيريا (الفاج) */
def('virus', 'آكل البكتيريا (الفاج)', B => {
  const ca = B.part('capsid', 'محفظة الفيروس (الرأس)', 'غلاف بروتيني عشريني الوجوه يحمي المادة الوراثية داخله، وهو أول ما يتعرف على مستقبلات سطح البكتيريا.', [0, 1, 0], 1.4);
  add(ca, new THREE.IcosahedronGeometry(0.7, 0), mat(0x7a5cff, { op: 0.5, flat: true, ei: 0.3 }), [0, 1.65, 0], null, [1, 1.25, 1]);
  const dn = B.part('dna', 'المادة الوراثية DNA', 'جزيء DNA مزدوج الخيط مكتنز داخل الرأس؛ يُحقن في خلية البكتيريا فيوجّه إنتاج فيروسات جديدة.', [0, 1, 0], 0.55);
  add(dn, new THREE.TorusKnotGeometry(0.28, 0.05, 140, 8, 3, 4), mat(0x39d98a, { ei: 0.5 }), [0, 1.65, 0], null, [1, 1.3, 1]);
  const sh = B.part('sheath', 'الياقة والغمد الذيلي', 'غمد أسطواني انقباضي يحيط بأنبوب مركزي؛ ينكمش عند الإصابة فيدفع الأنبوب عبر جدار البكتيريا.', [1, 0, 0], 0.9);
  tor(sh, 0.22, 0.05, 0xffc233, [0, 0.82, 0], [PI / 2, 0, 0]);
  cyl(sh, 0.15, 0.15, 1.1, 0xe8ecff, [0, 0.2, 0], null, { r: 0.3 });
  for (let i = 0; i < 9; i++) tor(sh, 0.16, 0.018, 0xa9b4ff, [0, 0.67 - i * 0.12, 0], [PI / 2, 0, 0]);
  cyl(sh, 0.05, 0.05, 1.2, 0x4aa3ff, [0, 0.2, 0]);
  const bp = B.part('baseplate', 'الصفيحة القاعدية', 'صفيحة سداسية في نهاية الذيل تحمل الدبابيس والألياف، وتثبّت الفيروس على سطح الخلية العائلة.', [0, -1, 0], 0.7);
  add(bp, new THREE.CylinderGeometry(0.42, 0.42, 0.1, 6), mat(0xff7a45, { ei: 0.3 }), [0, -0.42, 0]);
  for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6; cone(bp, 0.03, 0.2, 0xffd29a, [Math.cos(a) * 0.25, -0.58, Math.sin(a) * 0.25], [PI, 0, 0]); }
  const fb = B.part('fibers', 'الألياف الذيلية', 'ستّ ألياف طويلة متمفصلة ترتبط بمستقبلات محددة على سطح البكتيريا؛ ولذلك يصيب كل فاج سلالات معينة فقط.', [0, -0.3, 1], 1.0);
  for (let i = 0; i < 6; i++) { const a = i * PI / 3, ca1 = Math.cos(a), sa = Math.sin(a); limb(fb, [[ca1 * 0.4, -0.42, sa * 0.4], [ca1 * 1.1, -0.35, sa * 1.1], [ca1 * 1.5, -1.1, sa * 1.5]], 0.025, 0x39d98a, { ei: 0.3 }); }
  /* تسميات تفاعلية داخل المشهد */
  ca.add(tagLabel('محفظة الفيروس', { pos: [-1.2, 2.3, 0.4], w: 1.1 }));
  dn.add(tagLabel('المادة الوراثية DNA', { pos: [1.5, 1.7, 0.4], w: 1.25 }));
  sh.add(tagLabel('الذيل', { pos: [-0.75, 0.35, 0.4], w: 0.7 }));
  bp.add(tagLabel('الصفيحة القاعدية', { pos: [1.35, -0.2, 0.5], w: 1.15 }));
  fb.add(tagLabel('الألياف الذيلية', { pos: [-1.1, -1.5, 0.5], w: 1.1 }));
  labelsOnTop(B);
});

/* 2-8 مخطط العلاقات (كلادوجرام) */
def('cladogram', 'مخطط العلاقات التركيبية', B => {
  const N = { n0: [0, -1.5, 0], n1: [-0.2, -0.6, 0.1], n2: [-0.6, 0.1, 0.15], n3: [-1.1, 0.8, 0.1], A: [-1.7, 1.5, 0.1], B: [-0.8, 1.6, 0.2], C: [-0.2, 1.5, 0.1], D: [0.5, 1.5, 0], E: [1.4, 1.4, 0.1] };
  const edges = [['n0', 'n1'], ['n0', 'E'], ['n1', 'n2'], ['n1', 'D'], ['n2', 'n3'], ['n2', 'C'], ['n3', 'A'], ['n3', 'B']];
  const an = B.part('ancestor', 'الجد المشترك', 'أصل افتراضي تتفرع منه كل المجموعات في المخطط؛ تشترك الفروع الناشئة منه في صفاته القديمة.', [0, -1, 0.2], 0.8);
  sph(an, 0.2, 0xffc233, N.n0, null, { ei: 0.6 }); link(an, [0, -2.1, 0], N.n0, 0.07, 0xffc233);
  const nd = B.part('nodes', 'عقد التفرع', 'كل عقدة تمثل جداً مشتركاً حديثاً لمجموعتين أو أكثر، وتُعبّر عن حدث تفرع تطوري (نشوء نوعين من أصل واحد).', [-1, 0.2, 0.6], 1.0);
  ['n1', 'n2', 'n3'].forEach(k => sph(nd, 0.15, 0x8b6cff, N[k], null, { ei: 0.5 }));
  const br = B.part('branches', 'الفروع', 'خطوط تمثل سلالات تطورية؛ والأقرب بالتفرع الأحدث هي الأقرب قرابةً، فالقرب يُقاس بالجد المشترك الأحدث لا بموقع الطرف على الورقة.', [0, 0, 1], 0.9);
  edges.forEach(e => link(br, N[e[0]], N[e[1]], 0.05, 0x7fe3c4, { ei: 0.35 }));
  const tx = B.part('taxa', 'الأنواع الطرفية', 'الأطراف تمثل الأنواع أو المجموعات المدروسة اليوم؛ ترتيبها أفقياً لا يعني تفوّق أحدها على غيره.', [0, 1, 0], 0.8);
  [['A', 0xff7a45], ['B', 0x4aa3ff], ['C', 0x39d98a], ['D', 0xff5d73], ['E', 0xffc233]].forEach(a => {
    sph(tx, 0.17, a[1], N[a[0]], null, { ei: 0.4 }); tx.add(tagLabel(a[0], { pos: [N[a[0]][0], N[a[0]][1] + 0.4, N[a[0]][2]], w: 0.5, max: 90 }));
  });
  const tr = B.part('traits', 'الصفات المشتقة المشتركة', 'العلامات على الفروع تمثل صفات جديدة ظهرت عند نقطة تفرع وتشترك فيها كل الفروع التالية لها؛ ويُرمز في المختبر للصفة الخاصة المشتقة بالرقم (1) وللصفة العامة المشتركة بالرقم (0)، وعليها يُبنى مخطط العلاقات التركيبية.', [1, -0.2, 0.6], 1.2);
  [[-0.1, -1.05, 0.1], [-0.4, -0.25, 0.12], [-0.85, 0.45, 0.12]].forEach((p, i) => { const b = box(tr, 0.2, 0.2, 0.07, [0xff5d73, 0x39d98a, 0x4aa3ff][i], p, [0, 0, PI / 4], { ei: 0.5 }); b.position.x += 0.15; });
  /* تسميات تفاعلية بمصطلحات مختبر الأحياء (ص 55) */
  an.add(tagLabel('الجد المشترك', { pos: [0.95, -1.75, 0.2], w: 1.0 }));
  an.add(tagLabel('صفات عامة مشتركة (0)', { pos: [0.95, -2.15, 0.2], w: 1.25, color: '#bfeee0' }));
  nd.add(tagLabel('عقدة تفرّع', { pos: [-1.55, -0.6, 0.25], w: 0.85 }));
  br.add(tagLabel('فرع (سلالة)', { pos: [1.35, 0.35, 0.2], w: 0.9 }));
  tx.add(tagLabel('المخلوقات الحية المدروسة', { pos: [-0.1, 2.35, 0.15], w: 1.45 }));
  tr.add(tagLabel('صفة مشتقة (1)', { pos: [-1.65, 0.05, 0.25], w: 1.0, color: '#ffd0d6' }));
  [[-0.1, -1.05, 0.1], [-0.4, -0.25, 0.12], [-0.85, 0.45, 0.12]].forEach(p => tr.add(tagLabel('1', { pos: [p[0] + 0.15, p[1] + 0.22, p[2] + 0.12], w: 0.5, bg: 'rgba(190,40,70,0.9)', max: 90 })));
});

/* 2-2 الممالك الست وفوق الممالك الثلاث (المخطط ص 50–51 والجدول ٢-٢) */
def('six_kingdoms', 'الممالك الست وفوق الممالك الثلاث', B => {
  const KX = [-3.0, -1.7, -0.4, 0.9, 2.2, 3.5], KY = 1.0, DY = -0.55, EUX = (KX[2] + KX[5]) / 2;
  const dom = B.part('domains', 'فوق الممالك الثلاث', 'أوسع المصنفات: فوق مملكة البدائيات، وفوق مملكة البكتيريا، وفوق مملكة الحقيقية النوى. تُصنَّف المخلوقات إلى فوق المملكة طبقاً لنوع الخلية والتركيب، وظهر هذا النظام بعد اكتشاف البدائيات وإعادة تسميتها عام 1990م.', [0, -1, 0.5], 0.8);
  const root = [0.3, -1.85, 0];
  sph(dom, 0.17, 0xffc233, root, null, { ei: 0.6 });
  const DN = [[KX[0], DY, 0, 0xff7a45, 'فوق مملكة البدائيات'], [KX[1], DY, 0, 0x4aa3ff, 'فوق مملكة البكتيريا'], [EUX, DY, 0, 0x39d98a, 'فوق مملكة الحقيقية النوى']];
  DN.forEach(d => { link(dom, root, [d[0], d[1], 0], 0.05, d[3], { ei: 0.4 }); sph(dom, 0.14, d[3], [d[0], d[1], 0], null, { ei: 0.6 }); });
  dom.add(tagLabel(DN[0][4], { pos: [KX[0] - 0.05, DY - 0.42, 0.25], w: 1.25 }));
  dom.add(tagLabel(DN[1][4], { pos: [KX[1] + 0.05, DY - 0.42, 0.25], w: 1.25 }));
  dom.add(tagLabel(DN[2][4], { pos: [EUX, DY - 0.42, 0.25], w: 1.45 }));

  const K = [
    ['archaea', 'مملكة البدائيات', 'بدائية النوى وحيدة الخلية، جدارها الخلوي بدون ببتيدوجاليكان، ذاتية أو غير ذاتية التغذي؛ كثير منها محب للظروف القاسية كالينابيع الحارة والفوهات الحرارية في قعر المحيط. مثال: البدائيات المنتجة للميثان Methanopyrus.', 'البدائيات', 'بلا ببتيدوجاليكان', 0xff7a45, 0],
    ['bacteria', 'مملكة البكتيريا', 'بدائية النوى وحيدة الخلية، جدارها الخلوي يحتوي على ببتيدوجاليكان، ذاتية أو غير ذاتية التغذي، هوائية أو لاهوائية. مثال: البكتيريا الكاذبة Pseudomonas، والبكتيريا الخضراء المزرقة أنابينا.', 'البكتيريا', 'ببتيدوجاليكان', 0x4aa3ff, 1],
    ['protista', 'مملكة الطلائعيات', 'حقيقية النوى وحيدة الخلية أو مستعمرات أو عديدة الخلايا، ليس لها أعضاء، ويحتوي جدار بعضها على سيليلوز؛ ذاتية أو غير ذاتية التغذي. مثال: البراميسيوم والأميبا وعشب البحر.', 'الطلائعيات', 'بعضها سيليلوز', 0x2ec4b6, 2],
    ['fungi', 'مملكة الفطريات', 'حقيقية النوى، غالباً عديدة الخلايا (والخميرة وحيدة الخلية)، جدارها الخلوي يحتوي على كايتين، غير ذاتية التغذي تفرز إنزيمات هاضمة وتمتص الغذاء. مثال: فطر المشروم والكمأة (الفقع).', 'الفطريات', 'كايتين', 0xffc233, 3],
    ['plantae', 'المملكة النباتية', 'حقيقية النوى عديدة الخلايا، جدارها الخلوي يحتوي على سيليلوز، لها أنسجة وأعضاء، ومعظمها ذاتي التغذي بالبناء الضوئي. مثال: الحزازيات والنباتات الزهرية.', 'النباتات', 'سيليلوز', 0x7bd36b, 4],
    ['animalia', 'المملكة الحيوانية', 'حقيقية النوى عديدة الخلايا، ليس لخلاياها جدار خلوي، غير ذاتية التغذي، منظمة في أنسجة وأعضاء وأجهزة، ومعظمها متحرك. مثال: دودة الأرض.', 'الحيوانات', 'بلا جدار خلوي', 0xff5d73, 5]
  ];
  const icon = (g, i, c, x, y) => {
    if (i === 0) { caps(g, 0.11, 0.3, c, [x, y, 0], [0, 0, PI / 2], { ei: 0.4 }); for (let k = 0; k < 6; k++) cone(g, 0.03, 0.09, 0xffd0a8, [x - 0.2 + k * 0.08, y + 0.14, 0], null); }
    else if (i === 1) { caps(g, 0.11, 0.3, c, [x, y, 0], [0, 0, PI / 2], { ei: 0.4 }); tube(g, [[x - 0.26, y, 0], [x - 0.36, y + 0.06, 0], [x - 0.46, y - 0.05, 0], [x - 0.56, y + 0.04, 0]], 0.015, 0x9be7ff, null, 20); }
    else if (i === 2) { sph(g, 0.18, c, [x, y, 0], [1.5, 0.75, 0.75], { op: 0.85, ei: 0.4 }); sph(g, 0.06, 0x3b1f9e, [x + 0.05, y, 0.08]); }
    else if (i === 3) { add(g, new THREE.SphereGeometry(0.22, 24, 12, 0, PI * 2, 0, PI / 2), mat(c, { ei: 0.4 }), [x, y + 0.02, 0]); cyl(g, 0.06, 0.08, 0.28, 0xfff0d0, [x, y - 0.12, 0]); }
    else if (i === 4) { cyl(g, 0.025, 0.03, 0.42, 0x2f8a3a, [x, y - 0.03, 0]); [[-1, 0.02], [1, -0.06], [-1, -0.12]].forEach(q => sph(g, 0.1, c, [x + q[0] * 0.11, y + q[1], 0], [1.4, 0.45, 0.8], { ei: 0.4 }).rotation.z = -q[0] * 0.5); }
    else { sph(g, 0.15, c, [x, y, 0], [1.6, 0.8, 0.7], { ei: 0.4 }); cone(g, 0.12, 0.18, c, [x - 0.3, y, 0], [0, 0, PI / 2], { ei: 0.4 }); sph(g, 0.025, 0x111111, [x + 0.15, y + 0.04, 0.1]); }
  };
  K.forEach(k => {
    const i = k[6], x = KX[i], c = k[5];
    const g = B.part(k[0], k[1], k[2], [(i - 2.5) * 0.25, 1, 0.4], 0.75);
    const from = i === 0 ? DN[0] : i === 1 ? DN[1] : DN[2];
    link(g, [from[0], DY, 0], [x, KY - 0.3, 0], 0.04, c, { ei: 0.4 });
    cyl(g, 0.34, 0.36, 0.06, c, [x, KY - 0.28, 0], null, { op: 0.6, ei: 0.4 });
    icon(g, i, c, x, KY);
    g.add(tagLabel(k[3], { pos: [x, KY + 0.55, 0.1], w: 1.15, max: 64 }));
    g.add(tagLabel('الجدار: ' + k[4], { pos: [x, KY - 0.64, 0.25], w: 1.28, bg: 'rgba(20,45,70,0.82)', color: '#d8f7ee' }));
  });
  /* التسميات تُرسم فوق الفروع دائماً لتبقى مقروءة دون تداخل */
  B.root.traverse(o => { if (o.isSprite) { o.renderOrder = 5; o.material.depthTest = false; } });
});

/* 2-9 فيروس غدي */
def('adenovirus', 'الفيروس الغدي', B => {
  const R = 1.1, pent = icoVerts(0, R), hv = icoVerts(1, R).filter(v => !pent.some(p => p.distanceTo(v) < 0.05));
  const ca = B.part('capsid', 'محفظة الفيروس (الكابسيد)', 'طبقة بروتينية خارجية متعددة الأوجه (عشرينية الوجوه) مكوّنة من 240 وحدة هيكسون تحمي المادة الوراثية، وليس للفيروس الغدي غلاف دهني.', [0, 1, 0], 1.0);
  add(ca, new THREE.IcosahedronGeometry(R, 0), mat(0x7a5cff, { op: 0.55, flat: true, ei: 0.3 }));
  hv.forEach(v => sph(ca, 0.13, 0x9d8cff, v.toArray(), null, { ei: 0.3 }));
  const pn = B.part('penton', 'قواعد البنتون', 'اثنتا عشرة قاعدة بنتونية عند رؤوس العشريني تثبّت الألياف وتساعد على دخول الفيروس إلى الخلية.', [1, 0, 1], 1.0);
  pent.forEach(v => sph(pn, 0.18, 0xff7a45, v.toArray(), null, { ei: 0.4 }));
  const fi = B.part('fibers', 'الألياف', 'ألياف بروتينية تنتهي بعقدة تلتصق بمستقبلات الخلية العائلة؛ لذلك يصيب الفيروس الغدي الجهاز التنفسي والعين والأمعاء.', [0, 0, 1], 1.4);
  pent.forEach(v => { const e = v.clone().multiplyScalar(1.85); link(fi, v.clone().multiplyScalar(1.05), e, 0.025, 0x39d98a); sph(fi, 0.075, 0x39d98a, e.toArray(), null, { ei: 0.5 }); });
  const ge = B.part('genome', 'الجينوم DNA', 'جزيء DNA مزدوج الخيط خطي مرتبط ببروتينات النواة؛ يدخل نواة الخلية العائلة ويستعمل أنزيماتها للتضاعف.', [0, -1, 0], 0.5);
  add(ge, new THREE.TorusKnotGeometry(0.35, 0.06, 140, 8, 2, 5), mat(0xffc233, { ei: 0.55 }));
  /* تسميات تفاعلية داخل المشهد */
  ca.add(tagLabel('محفظة الفيروس', { pos: [-1.95, 1.45, 0.5], w: 1.15 }));
  pn.add(tagLabel('قواعد البنتون', { pos: [2.0, 1.2, 0.5], w: 1.05 }));
  fi.add(tagLabel('الألياف البروتينية', { pos: [2.0, -1.3, 0.5], w: 1.2 }));
  ge.add(tagLabel('المادة الوراثية DNA', { pos: [-1.95, -1.3, 0.5], w: 1.25 }));
  labelsOnTop(B);
});

/* 2-10 فيروس HIV */
def('hiv_virus', 'فيروس HIV', B => {
  const en = B.part('envelope', 'الغلاف الدهني', 'غلاف من طبقتين دهنيتين مأخوذ من غشاء الخلية العائلة عند خروج الفيروس منها، ويحمل بروتينات الفيروس.', [0, 1, 0], 1.0);
  sph(en, 1.4, 0xff8fa3, [0, 0, 0], null, { op: 0.25, ei: 0.3 }); sph(en, 1.32, 0xffc2cd, [0, 0, 0], null, { op: 0.18 });
  const sp = B.part('spikes', 'بروتينات الغلاف (gp120/gp41)', 'بروتينان سكريان يشكّلان نتوءات سطحية؛ يرتبط gp120 بمستقبل CD4 على الخلايا التائية المساعدة ويسهّل gp41 اندماج الغلاف بغشاء الخلية.', [1, 0.3, 1], 1.2);
  fib(16, 1.38).forEach(v => {
    const n = v.clone().normalize(), e = n.clone().multiplyScalar(1.85);
    link(sp, v, e, 0.04, 0xffc233); [0, 1, 2].forEach(i => { const a = i * PI * 2 / 3; const off = V3(Math.cos(a), Math.sin(a), 0).multiplyScalar(0.07).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), n)); sph(sp, 0.08, 0x39d98a, e.clone().add(off).toArray(), null, { ei: 0.5 }); });
  });
  const ma = B.part('matrix', 'طبقة المصفوفة (p17)', 'طبقة بروتينية تبطّن الغلاف من الداخل وتعطي الفيروس شكله وتساعد على تجميعه وتثبيت بروتينات الغلاف.', [-1, 0.3, 0.5], 0.9);
  sph(ma, 1.18, 0x4aa3ff, [0, 0, 0], null, { op: 0.28, ei: 0.4 });
  const cp = B.part('capsid', 'محفظة الفيروس المخروطية (p24)', 'محفظة بروتينية على شكل مخروط تحمي RNA والإنزيمات، وهي من أهم صفات HIV المميزة.', [0, -1, 0.3], 0.9);
  add(cp, new THREE.CylinderGeometry(0.14, 0.52, 1.5, 12, 1), mat(0xffc233, { op: 0.55, flat: true, ei: 0.35 }), [0, 0, 0], [0, 0, PI / 6]);
  const rn = B.part('rna', 'RNA وإنزيم النسخ العكسي', 'جزيئان من RNA أحادي الخيط مصحوبان بإنزيم النسخ العكسي الذي يحوّل RNA إلى DNA ليندمج مع DNA الخلية العائلة، إضافة إلى إنزيمي التكامل والبروتيز.', [0, 0.2, -1], 0.9);
  [0, 1].forEach(i => tube(rn, helixPts(0.12, 1.1, 3, 40, i * PI).map(p => [p[0] - 0.05 + 0.18 * (i ? 1 : -1) * 0.3, p[1] * 0.9, p[2]]), 0.035, 0xff7a45, { ei: 0.5 }, 60));
  sph(rn, 0.1, 0x9a7bff, [0.2, 0.1, 0.1], null, { ei: 0.6 }); sph(rn, 0.1, 0x9a7bff, [-0.2, -0.2, -0.05], null, { ei: 0.6 });
  /* تسميات تفاعلية داخل المشهد */
  en.add(tagLabel('الغلاف الدهني', { pos: [1.95, 1.3, 0.5], w: 1.1 }));
  sp.add(tagLabel('بروتينات الغلاف', { pos: [-2.0, 1.3, 0.5], w: 1.15 }));
  ma.add(tagLabel('طبقة المصفوفة', { pos: [-2.05, -0.75, 0.5], w: 1.1 }));
  cp.add(tagLabel('المحفظة المخروطية', { pos: [2.05, -0.75, 0.5], w: 1.2 }));
  rn.add(tagLabel('RNA وإنزيم النسخ العكسي', { pos: [0, -2.2, 0.5], w: 1.5 }));
  labelsOnTop(B);
  B.root.rotation.z = 0.2;
});

/* 2-11 البريون */
def('prion', 'البريون', B => {
  const no = B.part('normal', 'البروتين الطبيعي PrPc', 'بروتين سليم على سطح الخلايا العصبية يغلب عليه الشكل الحلزوني (ألفا)، وتبقى وظيفته الدقيقة قيد البحث وهو غير مُمرِض.', [-1, 0.2, 0], 1.0);
  [0, 1, 2].forEach(i => tube(no, helixPts(0.2, 1.3, 4, 60, 0).map(p => [p[0] - 2.0 + i * 0.5, p[1], p[2] + (i % 2) * 0.2]), 0.05, 0xff7a8a, { ei: 0.35 }, 120));
  tube(no, [[-2, 0.65, 0], [-1.75, 0.8, 0.3], [-1.5, 0.65, 0], [-1.25, 0.8, 0.3], [-1, 0.65, 0.2]], 0.04, 0xffc2c9, null, 40);
  const mf = B.part('misfolded', 'البروتين المتحوّل PrPSc', 'له التسلسل نفسه من الأحماض الأمينية لكنه يلتف على هيئة صفائح بيتا، فيصبح مقاوماً للتحلل بالإنزيمات والحرارة ويحوّل الطبيعي إلى مثله.', [0, 1, 0.4], 1.0);
  for (let i = 0; i < 5; i++) { box(mf, 0.16, 0.05, 1.0, 0x7a5cff, [-0.3 + i * 0.22, 0, -0.1], null, { ei: 0.45 }); cone(mf, 0.14, 0.26, 0x9d8cff, [-0.3 + i * 0.22, 0, 0.55], [PI / 2, 0, 0], { ei: 0.45 }); }
  const fb = B.part('fibril', 'الألياف النشوانية المتجمعة', 'تتراكم جزيئات PrPSc في ألياف وصفائح غير قابلة للذوبان تترسب في الدماغ وتسبّب موت العصبونات وتكوّن فراغات إسفنجية.', [1, 0, 0], 1.0);
  for (let i = 0; i < 9; i++) box(fb, 1.0, 0.09, 0.45, i % 2 ? 0x6a4be0 : 0x8b6cff, [2.0, -0.8 + i * 0.2, 0], [0, i * 0.08, 0], { ei: 0.4 });
  const cv = B.part('conversion', 'التحويل المعدي', 'يعمل PrPSc كقالب فيحفّز بروتينات PrPc المجاورة على تغيير شكلها، فيتضاعف المرض تسلسلياً دون جينات أو أحماض نووية.', [0, -1, 0.3], 1.0);
  cone(cv, 0.18, 0.5, 0xffc233, [-1.0, -0.2, 0], [0, 0, -PI / 2], { ei: 0.5 }); cone(cv, 0.18, 0.5, 0xffc233, [1.1, -0.2, 0], [0, 0, -PI / 2], { ei: 0.5 });
  tor(cv, 0.35, 0.04, 0xffc233, [0.05, -0.2, 0], [0, 0, 0]);
  /* تسميات تفاعلية داخل المشهد */
  no.add(tagLabel('بروتين طبيعي (لولبي)', { pos: [-1.5, 1.25, 0.4], w: 1.3 }));
  mf.add(tagLabel('بريون متحوّل (مطوي)', { pos: [0.15, 1.05, 0.6], w: 1.3, bg: 'rgba(80,40,150,0.88)' }));
  fb.add(tagLabel('تراكم في الدماغ', { pos: [2.0, 1.2, 0.4], w: 1.15 }));
  cv.add(tagLabel('يحوّل الطبيعي إلى مثله', { pos: [0.05, -0.85, 0.5], w: 1.4, bg: 'rgba(120,80,0,0.88)' }));
  labelsOnTop(B);
});

/* 2-12 أشكال البكتيريا */
def('bacteria_shapes', 'أشكال البكتيريا', B => {
  const R = rng(5);
  const co = B.part('coccus', 'الكروية (Coccus)', 'بكتيريا كروية الشكل؛ قد توجد منفردة أو في أزواج أو سلاسل (سبحية) أو عناقيد (عنقودية) حسب اتجاه الانقسام.', [-1, 0.6, 0], 1.0);
  for (let i = 0; i < 6; i++) sph(co, 0.25, 0xff7a45, [-1.9 + i * 0.01 + (i % 3) * 0.3, 0.8 - Math.floor(i / 3) * 0.3 + (i % 3) * 0.1, 0.1 * i], null, { ei: 0.25 });
  co.add(tagLabel('الكروية', { pos: [-1.7, 1.45, 0.3], w: 0.9 }));
  const ba = B.part('bacillus', 'العصوية (Bacillus)', 'بكتيريا على هيئة عصيّات أسطوانية، قد تكون منفردة أو في أزواج أو سلاسل، ومنها بكتيريا الإشريكية القولونية.', [1, 0.6, 0], 1.0);
  [[0.9, 1.0, 0.3], [1.5, 0.7, -0.2], [2.1, 0.95, 0.2]].forEach((p, i) => caps(ba, 0.2, 0.7, 0x4aa3ff, p, [0, 0, PI / 2 + i * 0.5], { ei: 0.25 }));
  ba.add(tagLabel('العصوية', { pos: [1.5, 1.6, 0.3], w: 0.9 }));
  const sp = B.part('spirillum', 'الحلزونية (اللولبية) Spirillum', 'بكتيريا لولبية صلبة الجسم تشبه اللولب، ولها أسواط في أحد الطرفين أو كليهما.', [-1, -0.6, 0], 1.0);
  tube(sp, helixPts(0.28, 1.8, 3, 90, 0).map(p => [p[1] - 1.9, p[0] - 0.9, p[2]]), 0.09, 0x39d98a, { ei: 0.3 }, 140);
  sp.add(tagLabel('الحلزونية (اللولبية)', { pos: [-1.9, -0.2, 0.3], w: 1.3 }));
  const vi = B.part('vibrio', 'الضمّة (Vibrio) — إثراء', 'إثراء من خارج الأشكال الثلاثة في الكتاب: بكتيريا منحنية على شكل فاصلة (،) تُعد صورة من الأشكال اللولبية، ومنها ضمة الكوليرا Vibrio cholerae.', [1, -0.6, 0], 1.0);
  [[1.0, 0], [1.9, 0.3]].forEach((a, k) => { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([a[0] + Math.sin(t * 2.2) * 0.5, -0.9 + (t - 0.5) * 0.9 * (k ? -1 : 1) + a[1] * 0 - 0.1 * k, 0]); } tube(vi, pts, 0.13, 0xffc233, { ei: 0.3 }, 40); });
  vi.add(tagLabel('الضمّة — إثراء', { pos: [1.5, -0.02, 0.3], w: 1.1, bg: 'rgba(110,80,10,0.85)' }));
  labelsOnTop(B);
});

/* ---------------------------------------------------------------------
 * مجسمات الفصل الثالث: الفيروسات والبكتيريا
 * ------------------------------------------------------------------- */
/* سهم ثلاثي الأبعاد بين نقطتين */
function arrow3(g, a, b, col, r) {
  const A = toV(a), Bv = toV(b), d = Bv.clone().sub(A).normalize();
  link(g, A, Bv.clone().addScaledVector(d, -0.14), r || 0.028, col, { ei: 0.5 });
  const c = cone(g, 0.075, 0.17, col, Bv.clone().addScaledVector(d, -0.07).toArray(), null, { ei: 0.5 });
  c.quaternion.setFromUnitVectors(V3(0, 1, 0), d); return c;
}
/* التسميات تُرسم فوق المجسم دائماً لتبقى مقروءة عند التدوير */
function labelsOnTop(B) { B.root.traverse(o => { if (o.isSprite) { o.renderOrder = 5; o.material.depthTest = false; } }); }

/* 3-1 دورتا التحلل والاندماجية (الشكل ٣-٤) */
def('virus_cycles', 'دورتا التحلل والاندماجية', B => {
  const RED = 0xff5d73, CHR = 0x4aa3ff, TOP = 1.35, BOT = -1.3, X = [-1.1, 0.9, 2.9], AC = 0x7fe3c4;
  const host = (g, x, y, o) => {
    o = o || {}; const s = o.s || 1;
    sph(g, 0.5 * s, 0x58c4dd, [x, y, 0], [1.3, 0.85, 0.55], { op: o.op || 0.32, ei: 0.3 });
    if (!o.noChr) tor(g, 0.2 * s, 0.035 * s, CHR, [x - 0.1 * s, y - 0.02, 0.12], null, { ei: 0.4 }, [1.3, 0.8, 1]);
    if (o.pro) add(g, new THREE.TorusGeometry(0.2 * s, 0.06 * s, 10, 16, PI * 0.6), mat(RED, { ei: 0.6 }), [x - 0.1 * s, y - 0.02, 0.13], [0, 0, 0.3], [1.3, 0.8, 1]);
  };
  const phage = (g, x, y, s, rz) => {
    const p = new THREE.Group(); p.position.set(x, y, 0.15); p.rotation.z = rz || 0; p.scale.setScalar(s || 1); g.add(p);
    add(p, new THREE.IcosahedronGeometry(0.11, 0), mat(0x7a5cff, { flat: true, ei: 0.4 }), [0, 0.16, 0]);
    cyl(p, 0.025, 0.025, 0.2, 0xe8ecff, [0, -0.02, 0]);
    [-1, 1].forEach(k => link(p, [0, -0.11, 0], [k * 0.1, -0.21, 0], 0.012, 0x39d98a));
    return p;
  };
  const vdna = (g, x, y, w) => { const pts = []; for (let i = 0; i <= 8; i++) pts.push([x + (i / 8 - 0.5) * (w || 0.28), y + 0.04 * Math.sin(i * 1.7), 0.16]); tube(g, pts, 0.022, RED, { ei: 0.55 }, 24); };
  const tag = (g, t, x, y, bg) => g.add(tagLabel(t, { pos: [x, y, 0.3], w: 1.3, bg: bg || 'rgba(6,22,40,0.82)' }));

  /* البداية المشتركة: الالتصاق والدخول */
  const at = B.part('attach', '١. الالتصاق ودخول المادة الوراثية', 'يلتصق الفيروس بمستقبلات محددة على الغشاء البلازمي لخلية العائل، ثم تدخل مادته الوراثية إلى الخلية؛ واختلاف المستقبلات يفسّر عدم قدرة كثير من الفيروسات على الانتقال بين الأنواع المختلفة.', [-1, 0, 0.3], 0.5);
  const SX = -3.1, SY = 0.05;
  host(at, SX, SY); phage(at, SX + 0.05, SY + 0.66);
  link(at, [SX + 0.05, SY + 0.44, 0.16], [SX + 0.05, SY + 0.2, 0.16], 0.022, RED, { ei: 0.55 }); vdna(at, SX + 0.12, SY + 0.12, 0.2);
  tag(at, 'الالتصاق والدخول', SX, SY - 0.62);
  arrow3(at, [SX + 0.5, SY + 0.38, 0], [X[0] - 0.62, TOP - 0.15, 0], AC);
  arrow3(at, [SX + 0.5, SY - 0.3, 0], [X[0] - 0.62, BOT + 0.15, 0], AC);

  /* دورة التحلل */
  const rp = B.part('replicate', '٢أ. تضاعف المادة الوراثية وتصنيع المحافظ', 'في دورة التحلل تستعمل المادة الوراثية للفيروس إنزيمات العائل وموادّه لتتضاعف ولتصنيع بروتين محافظ الفيروس، وتتم الدورة كاملة في السيتوبلازم وتسبب عدوى نشطة سريعة.', [0, 1, 0.3], 0.5);
  host(rp, X[0], TOP);
  [[-0.25, 0.12], [0.15, 0.18], [0.25, -0.12], [-0.15, -0.16]].forEach(q => vdna(rp, X[0] + q[0], TOP + q[1], 0.2));
  [[0.05, 0.02], [-0.35, -0.02], [0.4, 0.05]].forEach(q => add(rp, new THREE.IcosahedronGeometry(0.06, 0), mat(0x7a5cff, { flat: true, ei: 0.4 }), [X[0] + q[0], TOP + q[1], 0.2]));
  tag(rp, 'تضاعف وتصنيع المحافظ', X[0], TOP + 0.78);
  const as = B.part('assemble', '٣أ. تجميع فيروسات جديدة', 'تتجمع المحافظ البروتينية حول نسخ المادة الوراثية لتكوين فيروسات جديدة كاملة داخل خلية العائل.', [0, 1, 0.3], 0.5);
  host(as, X[1], TOP, { noChr: true });
  [[-0.3, 0.02, 0.3], [0.02, 0.05, -0.2], [0.32, -0.02, 0.4]].forEach(q => phage(as, X[1] + q[0], TOP + q[1] - 0.04, 0.6, q[2]));
  tag(as, 'تجميع فيروسات جديدة', X[1], TOP + 0.78);
  const rl = B.part('release', '٤أ. التحرّر بانفجار الخلية', 'تنفجر خلية العائل (أو تخرج الفيروسات بالإخراج الخلوي) فتتحرر الفيروسات الجديدة لتصيب خلايا أخرى؛ وتظهر الأعراض خلال 1–4 أيام كما في الرشح والأنفلونزا.', [1, 1, 0.3], 0.5);
  const R = rng(9);
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; box(rl, 0.18, 0.05, 0.14, 0x58c4dd, [X[2] + Math.cos(a) * 0.55, TOP + Math.sin(a) * 0.36, 0], [R(), R(), a], { op: 0.5, ei: 0.3 }); }
  [[-0.62, 0.3, 0.8], [0.62, 0.28, -0.8], [-0.25, -0.38, 2.6], [0.3, -0.35, -2.5], [0, 0.05, 0]].forEach(q => phage(rl, X[2] + q[0], TOP + q[1], 0.65, q[2]));
  tag(rl, 'انفجار الخلية وتحرّرها', X[2], TOP + 0.78);
  arrow3(rp, [X[0] + 0.72, TOP, 0], [X[1] - 0.72, TOP, 0], 0xff7a45);
  arrow3(as, [X[1] + 0.72, TOP, 0], [X[2] - 0.72, TOP, 0], 0xff7a45);

  /* الدورة الاندماجية */
  const ig = B.part('integrate', '٢ب. الاندماج (طليعة الفيروس)', 'في الدورة الاندماجية يدخل DNA الفيروس إلى النواة ويندمج مع كروموسوم العائل مكوّناً طليعة الفيروس، دون أن يصنع فيروسات جديدة.', [0, -1, 0.3], 0.5);
  host(ig, X[0], BOT, { pro: true });
  tag(ig, 'الاندماج: طليعة الفيروس', X[0], BOT - 0.62, 'rgba(70,30,120,0.85)');
  const dm = B.part('dormant', '٣ب. انقسام الخلية والكمون', 'تنقسم خلية العائل وتنسخ طليعة الفيروس مع كروموسومها، فتحمل كل خلية جديدة نسخة منها، ويبقى الفيروس كامناً أشهراً أو سنوات.', [0, -1, 0.3], 0.5);
  host(dm, X[1] - 0.36, BOT, { s: 0.62, pro: true }); host(dm, X[1] + 0.36, BOT, { s: 0.62, pro: true });
  tag(dm, 'انقسام الخلية والكمون', X[1], BOT - 0.62, 'rgba(70,30,120,0.85)');
  const ac = B.part('activate', '٤ب. التنشيط والدخول في دورة التحلل', 'تنشط طليعة الفيروس بفعل ضغوط جسمية أو عاطفية أو بيئية فتنفصل عن كروموسوم العائل وتدخل دورة التحلل؛ مثاله فيروس القوباء المسبب لبثور الشفتين.', [1, -1, 0.3], 0.5);
  host(ac, X[2], BOT); vdna(ac, X[2] + 0.3, BOT + 0.15, 0.22);
  sph(ac, 0.07, 0xffc233, [X[2] + 0.48, BOT + 0.3, 0.2], null, { ei: 0.9 });
  tag(ac, 'التنشيط بفعل الضغوط', X[2], BOT - 0.62, 'rgba(70,30,120,0.85)');
  arrow3(ig, [X[0] + 0.72, BOT, 0], [X[1] - 0.78, BOT, 0], 0x9a7bff);
  arrow3(dm, [X[1] + 0.78, BOT, 0], [X[2] - 0.72, BOT, 0], 0x9a7bff);
  tube(ac, [[X[2], BOT + 0.5, 0], [X[2] - 0.2, -0.05, 0], [1.4, 0.18, 0], [-0.3, 0.25, 0], [X[0] + 0.05, TOP - 0.55, 0]], 0.028, 0xffc233, { ei: 0.5 }, 60);
  cone(ac, 0.075, 0.17, 0xffc233, [X[0], TOP - 0.47, 0], [0, 0, 0.5], { ei: 0.5 });
  ac.add(tagLabel('يعود إلى دورة التحلل', { pos: [0.95, 0.38, 0.3], w: 1.2, bg: 'rgba(120,80,0,0.85)' }));

  B.root.add(tagLabel('دورة التحلل', { pos: [SX, TOP + 0.15, 0.3], w: 1.15, bg: 'rgba(170,60,30,0.9)', max: 80 }));
  B.root.add(tagLabel('الدورة الاندماجية', { pos: [SX, BOT - 0.15, 0.3], w: 1.25, bg: 'rgba(80,40,150,0.9)' }));
  labelsOnTop(B);
});

/* 3-2 الانقسام الثنائي والاقتران (الشكلان ٣-١٠ و٣-١١) */
def('bacteria_reproduction', 'الانقسام الثنائي والاقتران', B => {
  const FY = 1.05, CY = -1.25, CELL = 0x4aa3ff, CHR = 0x3b1f9e, PL = 0xff5d73, rotZ = [0, 0, PI / 2];
  const cell = (g, x, y, len, o) => caps(g, 0.3, len, CELL, [x, y, 0], rotZ, Object.assign({ op: 0.35, ei: 0.3 }, o || {}));
  const chr = (g, x, y) => tor(g, 0.13, 0.03, CHR, [x, y, 0.05], null, { ei: 0.5 }, [1.3, 0.85, 1]);
  const tag = (g, t, x, y, bg) => g.add(tagLabel(t, { pos: [x, y, 0.3], w: 1.3, bg: bg || 'rgba(6,22,40,0.82)' }));
  const XS = [-3.0, -1.0, 1.0, 3.0];

  const f1 = B.part('replicate', '١. تضاعف الكروموسوم', 'يبدأ الانقسام الثنائي بتضاعف الكروموسوم الحلقي في نظير النواة، ثم ينفصل الكروموسوم الأصلي عن نسخته الجديدة.', [0, 1, 0.3], 0.5);
  cell(f1, XS[0], FY, 0.6); chr(f1, XS[0], FY);
  cell(f1, XS[1], FY, 0.75); chr(f1, XS[1] - 0.12, FY + 0.03); chr(f1, XS[1] + 0.12, FY - 0.03);
  tag(f1, 'خلية بكتيرية', XS[0], FY - 0.55); tag(f1, 'تضاعف الكروموسوم', XS[1], FY - 0.55);
  const f2 = B.part('elongate', '٢. الاستطالة وتكوّن الحاجز', 'تستطيل الخلية وتصبح أكبر حجماً، ثم تتكوّن قطعة جديدة من غشاء الخلية ومن جدارها الخلوي في الوسط.', [0, 1, 0.3], 0.5);
  cell(f2, XS[2], FY, 1.05); chr(f2, XS[2] - 0.38, FY); chr(f2, XS[2] + 0.38, FY);
  box(f2, 0.05, 0.6, 0.45, 0xffc233, [XS[2], FY, 0], null, { ei: 0.5 });
  tag(f2, 'استطالة وتكوّن الحاجز', XS[2], FY - 0.55);
  const f3 = B.part('daughters', '٣. خليتان متماثلتان وراثياً', 'يفصل الغشاء والجدار الجديدان الخلية إلى خليتين متماثلتين وراثياً؛ وقد يتكرر ذلك كل 20 دقيقة في الظروف المثالية لتصل خلية واحدة إلى بليون خلية في 10 ساعات تقريباً.', [1, 1, 0.3], 0.5);
  cell(f3, XS[3] - 0.42, FY, 0.3); chr(f3, XS[3] - 0.42, FY); cell(f3, XS[3] + 0.42, FY, 0.3); chr(f3, XS[3] + 0.42, FY);
  tag(f3, 'خليتان متماثلتان', XS[3], FY - 0.55);
  arrow3(f1, [XS[0] + 0.68, FY, 0], [XS[1] - 0.72, FY, 0], 0x7fe3c4);
  arrow3(f1, [XS[1] + 0.72, FY, 0], [XS[2] - 0.86, FY, 0], 0x7fe3c4);
  arrow3(f2, [XS[2] + 0.86, FY, 0], [XS[3] - 0.9, FY, 0], 0x7fe3c4);

  const DX = -1.35, RX = 1.35;
  const dn = B.part('donor', 'الخلية المانحة', 'في الاقتران ترتبط بكتيريا بأخرى بواسطة الهُديبات، وتنقل إليها المادة الوراثية (غالباً نسخة من البلازميد)، فتزيد التنوع الوراثي وقد تنتقل صفات مثل مقاومة المضادات الحيوية.', [-1, -1, 0.3], 0.5);
  cell(dn, DX, CY, 0.85); chr(dn, DX - 0.25, CY); tor(dn, 0.08, 0.022, PL, [DX + 0.25, CY + 0.08, 0.08], null, { ei: 0.6 });
  tag(dn, 'الخلية المانحة', DX, CY - 0.55);
  const pl = B.part('pilus', 'الهُديبة (جسر الاقتران)', 'زائدة بروتينية تمتد بين الخليتين فتكوّن جسراً تعبر خلاله نسخة من المادة الوراثية من الخلية المانحة إلى المستقبلة.', [0, 1, 0.5], 0.4);
  link(pl, [DX + 0.62, CY, 0], [RX - 0.62, CY, 0], 0.035, 0xd9e2ff, { ei: 0.4 });
  const mv = new THREE.Group(); pl.add(mv); tor(mv, 0.08, 0.022, PL, [0, 0, 0.06], null, { ei: 0.7 });
  tag(pl, 'الهُديبة (جسر)', 0, CY + 0.42);
  const rc = B.part('recipient', 'الخلية المستقبلة', 'تستقبل نسخة المادة الوراثية فتحمل صفات جديدة دون أن يزيد عدد الخلايا؛ فالاقتران تبادل للمادة الوراثية وليس تكاثراً.', [1, -1, 0.3], 0.5);
  cell(rc, RX, CY, 0.85); chr(rc, RX + 0.25, CY); tor(rc, 0.08, 0.022, PL, [RX - 0.25, CY + 0.08, 0.08], null, { op: 0.55, ei: 0.6 });
  tag(rc, 'الخلية المستقبلة', RX, CY - 0.55);
  dn.add(tagLabel('بلازميد', { pos: [DX - 0.3, CY + 0.62, 0.3], w: 1.0, bg: 'rgba(170,40,70,0.9)', max: 90 }));

  B.root.add(tagLabel('الانقسام الثنائي (تكاثر لاجنسي)', { pos: [0, FY + 0.78, 0.3], w: 1.9, bg: 'rgba(20,90,80,0.9)' }));
  B.root.add(tagLabel('الاقتران (تبادل المادة الوراثية)', { pos: [0, CY + 0.95, 0.3], w: 1.9, bg: 'rgba(130,40,70,0.9)' }));
  labelsOnTop(B);
  const x0 = DX + 0.62, x1 = RX - 0.62;
  B.upd = function (t) { const f = (t * 0.35) % 1; mv.position.set(x0 + (x1 - x0) * f, CY, 0); };
});

/* 3-2 جدار البكتيريا: موجبة جرام وسالبة جرام (تجربة ٣-١ ص 73) */
def('gram_wall', 'جدار البكتيريا: موجبة جرام وسالبة جرام', B => {
  const PX = -1.5, NX = 1.6, W = 1.8, D = 1.0, MY = -0.95, LIP = 0xffe08a, HEAD = 0xffc233;
  const bilayer = (g, x, y, tail, head) => {
    box(g, W, 0.06, D, tail, [x, y - 0.045, 0], null, { ei: 0.3 }); box(g, W, 0.06, D, tail, [x, y + 0.045, 0], null, { ei: 0.3 });
    for (let i = 0; i < 12; i++) [-0.3, 0.3].forEach(z => { const xx = x - W / 2 + 0.075 + i * 0.15; sph(g, 0.045, head, [xx, y + 0.1, z], null, { ei: 0.35 }); sph(g, 0.045, head, [xx, y - 0.1, z], null, { ei: 0.35 }); });
  };
  const pg = (g, x, y0, h, col) => {
    box(g, W, h, D, col, [x, y0 + h / 2, 0], null, { ei: 0.3 });
    const n = Math.max(1, Math.round(h / 0.15));
    for (let i = 0; i < n; i++) cyl(g, 0.014, 0.014, W * 0.98, 0xb99cff, [x, y0 + (i + 0.5) * h / n, D / 2 + 0.01], [0, 0, PI / 2], { ei: 0.4 });
  };
  const side = (g, t, x, y, tx, bg) => { g.add(tagLabel(t, { pos: [x, y, 0.35], w: 1.35, bg: bg || 'rgba(6,22,40,0.85)' })); link(g, [x + (x < tx ? 0.68 : -0.68), y, 0.35], [tx, y, 0.35], 0.012, 0xdddddd); };

  const mb = B.part('membrane', 'الغشاء البلازمي', 'طبقة دهنية مزدوجة تحيط بالسيتوبلازم في النوعين، ويليها من الخارج الجدار الخلوي.', [0, -1, 0], 0.4);
  bilayer(mb, PX, MY, LIP, HEAD); bilayer(mb, NX, MY, LIP, HEAD);
  side(mb, 'الغشاء البلازمي', -3.45, MY - 0.05, PX - W / 2); side(mb, 'الغشاء البلازمي', 3.55, MY - 0.05, NX + W / 2);

  const pp = B.part('pos_pg', 'ببتيدوجلايكان سميك — موجبة جرام', 'البكتيريا التي لديها طبقة خارجية سميكة من الببتيدوجلايكان تحتفظ بالصبغة فتبدو بلون بنفسجي داكن، وتسمى موجبة جرام.', [0, 1, 0], 0.35);
  pg(pp, PX, MY + 0.16, 1.05, 0x3d0f99);
  side(pp, 'ببتيدوجلايكان سميك', -3.45, MY + 0.7, PX - W / 2, 'rgba(90,40,170,0.9)');

  const np = B.part('neg_pg', 'ببتيدوجلايكان رقيق — سالبة جرام', 'في سالبة جرام تكون كمية الببتيدوجلايكان أقل (طبقة رقيقة) تقع بين الغشاء البلازمي والغشاء الدهني الخارجي.', [0, 0.5, 0.3], 0.3);
  pg(np, NX, MY + 0.3, 0.14, 0x3d0f99);
  side(np, 'ببتيدوجلايكان رقيق', 3.55, MY + 0.4, NX + W / 2, 'rgba(90,40,170,0.9)');

  const ou = B.part('outer', 'الغشاء الدهني الخارجي — سالبة جرام', 'طبقة خارجية من الدهون تميّز البكتيريا سالبة جرام؛ ومعها كمية أقل من الببتيدوجلايكان يكون لونها وردياً فاتحاً عند الصبغ.', [0, 1, 0], 0.5);
  bilayer(ou, NX, MY + 0.75, 0xc8400a, 0xb83208);
  for (let i = 0; i < 9; i++) [-0.25, 0.25].forEach(z => { const xx = NX - W / 2 + 0.15 + i * 0.19; link(ou, [xx, MY + 0.85, z], [xx + 0.04, MY + 1.08, z], 0.014, 0xffb070); });
  side(ou, 'الغشاء الدهني الخارجي', 3.55, MY + 0.95, NX + W / 2, 'rgba(170,70,30,0.9)');

  const st = B.part('stain', 'نتيجة صبغة جرام', 'تبدو موجبة جرام بلون بنفسجي داكن، وسالبة جرام بلون وردي (زهري) فاتح؛ ويحتاج الأطباء إلى معرفة نوع الجدار لاختيار المضاد الحيوي المناسب لأن بعض المضادات تهاجم الجدار الخلوي.', [0, 1, 0.3], 0.5);
  [[-0.35, 0.05], [0.05, -0.08], [0.42, 0.06]].forEach(q => caps(st, 0.11, 0.3, 0x3a0a9e, [PX + q[0], 1.75 + q[1], 0], [0, 0, PI / 2 + q[0]], { ei: 0.2 }));
  [[-0.35, 0.05], [0.05, -0.08], [0.42, 0.06]].forEach(q => caps(st, 0.11, 0.3, 0xf0388f, [NX + q[0], 1.75 + q[1], 0], [0, 0, PI / 2 - q[0]], { ei: 0.2 }));
  st.add(tagLabel('بنفسجي داكن', { pos: [PX, 1.3, 0.35], w: 1.1, bg: 'rgba(90,30,180,0.92)' }));
  st.add(tagLabel('وردي فاتح', { pos: [NX, 1.3, 0.35], w: 1.0, bg: 'rgba(210,70,140,0.92)' }));

  B.root.add(tagLabel('موجبة جرام', { pos: [PX, 2.62, 0.35], w: 1.2, bg: 'rgba(60,20,130,0.92)', max: 80 }));
  B.root.add(tagLabel('سالبة جرام', { pos: [NX, 2.62, 0.35], w: 1.2, bg: 'rgba(170,40,100,0.92)', max: 80 }));
  labelsOnTop(B);
  B.root.rotation.x = 0.22;
});

/* تسمية بخط إرشادي يصل بين الجزء وبطاقته */
function callout(g, text, at, pos, o) {
  o = o || {};
  const w = o.w || 1.15, dx = at[0] - pos[0], dy = at[1] - pos[1];
  /* ينتهي الخط عند حافة البطاقة لا عند منتصفها حتى لا يقطع النص */
  const end = Math.abs(dx) > w * 0.45 ? [pos[0] + Math.sign(dx) * w * 0.48, pos[1], pos[2]] : [pos[0], pos[1] + Math.sign(dy) * w * 0.12, pos[2]];
  /* وسم خط الإرشاد ثلاثي الأبعاد: يُخفى حين يتولى تخطيط التسميات الخارجية رسم الخطوط (labelMode = leader) */
  link(g, at, end, 0.009, o.line || 0xe6edf5, { ei: 0.6, op: 0.85 }).userData.calloutLine = true;
  sph(g, 0.03, o.line || 0xe6edf5, at, null, { ei: 0.8 }).userData.calloutLine = true;
  g.add(tagLabel(text, { pos: pos, w: w, bg: o.bg, color: o.color, max: o.max }));
}

/* 2-13 براميسيوم (الشكل ٤-٥) */
def('paramecium', 'البراميسيوم', B => {
  const ell = [1.9, 0.75, 0.75];
  const pe = B.part('pellicle', 'القشيرة والهُديبات', 'القشيرة طبقة تغطي جسم البراميسيوم كلياً، وتغطيها هُديبات قصيرة تشبه الشعيرات يستخدمها في دفع جسمه في الماء وتوجيه الطعام نحو الميزاب الفمي.', [0, 1, 0], 1.0);
  sph(pe, 1, 0xb8f0e0, [0, 0, 0], ell, { op: 0.26, ei: 0.2 });
  const cg = new THREE.CylinderGeometry(0.012, 0.012, 0.22, 5), cm = mat(0xe8fff8, { ei: 0.2 });
  fib(110, 1).forEach(v => {
    const p = V3(v.x * ell[0], v.y * ell[1], v.z * ell[2]), n = V3(v.x / ell[0], v.y / ell[1], v.z / ell[2]).normalize();
    const m = new THREE.Mesh(cg, cm); m.position.copy(p).addScaledVector(n, 0.08); m.quaternion.setFromUnitVectors(V3(0, 1, 0), n); pe.add(m);
  });
  const cy = B.part('cytoplasm', 'السيتوبلازم الخارجي والداخلي', 'تحت القشيرة السيتوبلازم الخارجي اللزج (طبقة الإكتوبلازم)، وفي الداخل السيتوبلازم الداخلي السائل الذي تدور فيه الفجوات الغذائية.', [0, -1, -0.5], 0.6);
  sph(cy, 0.86, 0x9fd8ff, [0, 0, 0], ell, { op: 0.16, ei: 0.25 });
  const tr = B.part('trichocysts', 'الأكياس الخيطية', 'أجسام أسطوانية منغرسة في طبقة الإكتوبلازم ينطلق منها أشواك؛ لا يُعرف دورها تماماً، إلا أن لها دوراً في دفاع البراميسيوم عن نفسه أو صيد فريسته.', [0, 1, 0.6], 0.8);
  fib(38, 1).forEach(v => {
    const p = V3(v.x * ell[0] * 0.9, v.y * ell[1] * 0.9, v.z * ell[2] * 0.9), n = V3(v.x / ell[0], v.y / ell[1], v.z / ell[2]).normalize();
    const m = cyl(tr, 0.022, 0.022, 0.13, 0xffe08a, p.toArray(), null, { ei: 0.5 }); m.quaternion.setFromUnitVectors(V3(0, 1, 0), n);
  });
  const nu = B.part('nuclei', 'النواة الكبيرة والنواة الصغيرة', 'تحوي النواة الكبيرة نسخاً كثيرة من المادة الوراثية تسيطر بها على الوظائف الحيوية كالتغذي والتخلص من الفضلات والاتزان المائي، وتؤدي النواة الصغيرة دوراً مهماً في التكاثر والاقتران.', [0, 1, 0.5], 0.9);
  sph(nu, 0.36, 0x8b6cff, [0.1, 0, 0], [1.25, 0.85, 0.85], { ei: 0.4 }); sph(nu, 0.1, 0x3b1f9e, [0.15, 0.36, 0.12], null, { ei: 0.5 });
  const cv = B.part('cvac', 'الفجوتان المنقبضتان', 'لأن البراميسيوم يعيش في ماء منخفض التركيز يدخل الماء إلى خليته باستمرار بالخاصية الأسموزية، فتجمع الفجوات المنقبضة الماء الزائد وتطرده خارج الخلية حفاظاً على الاتزان الداخلي.', [0, -1, 0.5], 1.0);
  [-1.2, 1.2].forEach(x => { sph(cv, 0.16, 0x3ad1ff, [x, 0.05, 0.1], null, { op: 0.85, ei: 0.5 }); for (let i = 0; i < 7; i++) { const a = i * PI * 2 / 7; link(cv, [x, 0.05, 0.1], [x + Math.cos(a) * 0.3, 0.05 + Math.sin(a) * 0.3, 0.1 + Math.cos(a * 2) * 0.05], 0.02, 0x3ad1ff, { op: 0.8 }); } });
  const or = B.part('oral', 'التجويف (الميزاب) الفمي والمريء', 'ميزاب مائل تجرف الهُديبات الغذاء عبره إلى المريء، فتتكوّن في نهايته فجوات غذائية.', [0.3, -0.5, 1], 1.0);
  tube(or, [[1.3, -0.45, 0.25], [0.7, -0.62, 0.4], [0.15, -0.38, 0.32]], 0.1, 0xff5d8a, { ei: 0.4 }, 20); cone(or, 0.09, 0.3, 0xb02a54, [0.05, -0.25, 0.28], [0, 0, -0.9], { ei: 0.4 });
  const fv = B.part('foodvac', 'الفجوات الغذائية', 'تتكوّن عند نهاية المريء وتدور في السيتوبلازم الداخلي فيُهضم محتواها، وتخرج الفضلات من فتحة الإخراج.', [-0.4, 0.3, 1], 0.9);
  [[-0.25, 0.08, 0.3], [-0.7, -0.15, 0.2], [0.65, 0.22, 0.3], [-0.5, 0.25, -0.3]].forEach(p => { sph(fv, 0.15, 0xffd84d, p, null, { op: 0.75, ei: 0.4 }); sph(fv, 0.055, 0x2fb344, p); });
  const an = B.part('anal', 'فتحة الإخراج', 'فتحة تخرج عن طريقها الفضلات المتبقية من هضم الغذاء في الفجوات الغذائية.', [-1, -1, 0.4], 0.8);
  tor(an, 0.07, 0.025, 0xff7a45, [-0.85, -0.66, 0.15], [PI / 2 + 0.4, 0, 0], { ei: 0.6 });
  /* تسميات تفاعلية بمصطلحات الشكل ٤-٥ */
  callout(pe, 'القشيرة والهُديبات', [-1.15, 0.58, 0.2], [-1.85, 1.35, 0.6]);
  callout(tr, 'الأكياس الخيطية', [-0.35, 0.66, 0.15], [-0.3, 1.45, 0.6]);
  callout(nu, 'النواة الكبيرة', [0.25, 0.1, 0.3], [1.05, 1.45, 0.6]);
  callout(nu, 'النواة الصغيرة', [0.15, 0.4, 0.2], [2.0, 1.2, 0.6]);
  callout(cv, 'الفجوة المنقبضة', [1.2, 0.05, 0.25], [2.45, 0.25, 0.6]);
  callout(cy, 'السيتوبلازم الخارجي والداخلي', [-1.4, -0.25, 0.3], [-2.05, -1.25, 0.6], { w: 1.5 });
  callout(an, 'فتحة الإخراج', [-0.85, -0.66, 0.15], [-2.5, 0.25, 0.6], { w: 1.0 });
  callout(fv, 'فجوة غذائية', [-0.7, -0.15, 0.3], [-0.55, -1.5, 0.6], { w: 1.0 });
  callout(or, 'المريء', [0.1, -0.3, 0.32], [0.45, -1.5, 0.6], { w: 0.8 });
  callout(or, 'الميزاب الفمي', [0.75, -0.6, 0.45], [1.75, -1.3, 0.6]);
  labelsOnTop(B);
  B.root.rotation.z = 0.12;
});

/* 2-14 أميبا (الشكل ٤-٦) */
def('amoeba', 'الأميبا', B => {
  const R = rng(9);
  const me = B.part('membrane', 'الغشاء الخلوي والأقدام الكاذبة', 'القدم الكاذبة اندفاع للغشاء الخلوي بفعل السيتوبلازم تستخدمه الأميبا في الحركة وفي الإحاطة بالفريسة؛ وتتخلص من الفضلات وتحصل على الأكسجين بالانتشار عبر الغشاء.', [0, 1, 0], 1.0);
  const body = k => { const g = new THREE.SphereGeometry(1.4 * k, 56, 36), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const v = V3(a.getX(i), a.getY(i), a.getZ(i)), n = v.clone().normalize(); const s = 1 + 0.14 * Math.sin(n.x * 3 + 1) * Math.cos(n.z * 2.5) + 0.2 * Math.max(0, n.x * 0.9 + n.z * 0.4) ** 3; v.multiplyScalar(s); a.setXYZ(i, v.x, v.y * 0.8, v.z); } g.computeVertexNormals(); return g; };
  add(me, body(1), mat(0x7ad7c5, { op: 0.4, ei: 0.25, r: 0.2 }));
  [[1.7, 0.1, 0.3, 0.5], [-1.2, 0.05, 1.1, -2.2], [-1.0, 0, -1.2, 2.4], [0.4, 0, -1.6, 1.4]].forEach(p => { const m = sph(me, 0.5, 0x7ad7c5, [p[0], p[1], p[2]], [1.4, 0.6, 0.7], { op: 0.4, ei: 0.25 }); m.rotation.y = p[3]; });
  const cy = B.part('cytoplasm', 'السيتوبلازم الخارجي والداخلي', 'السيتوبلازم الخارجي طبقة شفافة تحت الغشاء، والسيتوبلازم الداخلي أكثر سيولة ويحوي الحبيبات والعضيات، ويتدفق نحو القدم الكاذبة عند الحركة.', [0, -1, 0], 0.5);
  add(cy, body(0.78), mat(0xbfe9d9, { op: 0.22, ei: 0.3 }));
  for (let i = 0; i < 40; i++) sph(cy, 0.03, 0xcaf7ee, [(R() - 0.5) * 2.0, (R() - 0.5) * 0.6, (R() - 0.5) * 1.8]);
  const nu = B.part('nucleus', 'النواة', 'نواة واحدة تتحكم في أنشطة الخلية؛ وتتكاثر الأميبا لاجنسياً بانقسام الخلية إلى خليتين متطابقتين تماماً، وتتحوصل بعض أنواعها في الظروف الصعبة حتى تتحسن.', [0, 1, 0.3], 0.9);
  sph(nu, 0.4, 0x8b6cff, [-0.2, 0.1, 0], null, { op: 0.65, ei: 0.4 }); sph(nu, 0.15, 0x3b1f9e, [-0.2, 0.1, 0.05]);
  const fv = B.part('foodvac', 'الفجوة الغذائية', 'تحيط القدم الكاذبة بالفريسة مكوّنة فجوة غذائية تفرز إنزيمات لتحليلها، كما في الشكل ٤-٦.', [1, -0.5, 0.6], 1.0);
  sph(fv, 0.38, 0xffd84d, [0.65, -0.1, 0.5], null, { op: 0.45, ei: 0.4 }); sph(fv, 0.16, 0x2fb344, [0.65, -0.1, 0.5], null, { ei: 0.4 });
  const cv = B.part('cvac', 'الفجوة المنقبضة', 'تجمع الماء الزائد الداخل بالأسموزية في الأميبا التي تعيش في الماء العذب وتطرده بانقباض دوري.', [-1, -0.5, 0.5], 1.0);
  sph(cv, 0.24, 0x3ad1ff, [-0.8, -0.1, 0.6], null, { op: 0.7, ei: 0.5 });
  callout(me, 'قدم كاذبة', [2.1, 0.1, 0.45], [2.6, 0.95, 0.6], { w: 0.95 });
  callout(me, 'الغشاء الخلوي', [-1.35, 0.45, -0.6], [-2.3, 1.05, 0.2]);
  callout(cy, 'السيتوبلازم الخارجي', [0.2, 0.62, -0.85], [0.85, 1.45, 0.2], { w: 1.25 });
  callout(cy, 'السيتوبلازم الداخلي', [0.15, -0.05, 0.75], [-0.35, -1.5, 0.9], { w: 1.25 });
  callout(nu, 'النواة', [-0.2, 0.45, 0.1], [-0.75, 1.45, 0.4], { w: 0.75 });
  callout(fv, 'الفجوة الغذائية', [0.75, 0.0, 0.85], [1.55, -1.1, 0.9]);
  callout(cv, 'الفجوة المنقبضة', [-0.85, -0.05, 0.85], [-2.05, -0.85, 0.9]);
  labelsOnTop(B);
});

/* 2-15 يوجلينا (الشكل ٤-١٦) */
def('euglena', 'اليوجلينا', B => {
  const R = rng(13), pr = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24; pr.push(new THREE.Vector2(0.55 * Math.pow(Math.sin(PI * Math.min(1, t * 0.98 + 0.01)), 0.6) * (0.55 + 0.45 * t), (t - 0.5) * 3.4)); }
  const pl = B.part('pellicle', 'القشيرة', 'لليوجلينا قشيرة بدلاً من الجدار الخلوي، وهي في ذلك تشبه البراميسيوم؛ ولذلك يصعب تصنيفها لأن لها صفات النباتات والحيوانات معاً.', [0, 1, 0], 1.0);
  add(pl, new THREE.LatheGeometry(pr, 32), mat(0x7bd36b, { op: 0.3, ei: 0.25 }), null, [0, 0, -PI / 2]);
  const fl = B.part('flagellum', 'الأسواط', 'توجّه الأسواط اليوجلينا نحو الطعام وتساعدها على الحركة في الماء.', [1, 0.2, 0], 1.2);
  const fp = []; for (let i = 0; i <= 40; i++) fp.push([1.62 + i * 0.045, 0.14 * Math.sin(i * 0.5), 0.14 * Math.cos(i * 0.5)]);
  tube(fl, fp, 0.03, 0xffc233, { ei: 0.4 }, 100);
  const ph = B.part('pharynx', 'البلعوم', 'تجويف في مقدمة الخلية يخرج منه السوط، وتلتهم عبره بعض اليوجلينات مخلوقات صغيرة عندما لا يتوافر الضوء.', [1, -0.4, 0.4], 0.9);
  add(ph, new THREE.CylinderGeometry(0.06, 0.14, 0.45, 16, 1, true), mat(0x2e8a58, { side: THREE.DoubleSide, ei: 0.35 }), [1.45, 0, 0], [0, 0, PI / 2]);
  const ey = B.part('eyespot', 'البقعة العينية', 'تحس بالضوء فتتجه اليوجلينا نحوه للقيام بعملية البناء الضوئي.', [0.7, 1, 0.5], 1.0);
  sph(ey, 0.1, 0xff6a1f, [1.3, 0.2, 0.2], [1.3, 1, 1], { ei: 0.7 });
  const cv = B.part('cvac', 'الفجوة المنقبضة', 'تطرد الماء الزائد خارج الخلية للحفاظ على الاتزان الداخلي.', [0.5, -1, 0.3], 1.0);
  sph(cv, 0.15, 0x3ad1ff, [1.05, -0.15, -0.05], null, { op: 0.8, ei: 0.5 }); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; link(cv, [1.05, -0.15, -0.05], [1.05 + Math.cos(a) * 0.24, -0.15 + Math.sin(a) * 0.24, -0.05], 0.014, 0x9be7ff); }
  const ch = B.part('chloroplasts', 'البلاستيدات الخضراء', 'تحوي معظم اليوجلينات بلاستيدات خضراء كالنباتات لتقوم بالبناء الضوئي؛ وعندما لا يتوافر الضوء تصبح غير ذاتية التغذي فتمتص الغذاء من البيئة أو تلتهم مخلوقات أخرى.', [0, 1, -0.6], 1.0);
  for (let i = 0; i < 9; i++) sph(ch, 0.14, 0x2fb344, [-1.05 + i * 0.2, (R() - 0.5) * 0.45, (R() - 0.5) * 0.45], [1.3, 0.5, 1], { ei: 0.3 });
  const mi = B.part('mitochondria', 'الميتوكندريا', 'عضيات تحرّر الطاقة من الغذاء لأنشطة الخلية.', [-0.4, -1, 0.5], 0.9);
  [[-0.55, -0.22, 0.22], [0.45, 0.25, -0.2], [-1.15, 0.1, -0.12]].forEach((p, i) => caps(mi, 0.045, 0.12, 0xff7a45, p, [0, 0, i], { ei: 0.4 }));
  const nu = B.part('nucleus', 'النواة', 'نواة كبيرة ذات نُوَيّة بارزة تقع قرب وسط الخلية وتحمل المادة الوراثية.', [-1, 0, 0.6], 1.0);
  sph(nu, 0.3, 0x8b6cff, [0.0, -0.05, 0], null, { op: 0.6, ei: 0.4 }); sph(nu, 0.12, 0x3b1f9e, [0.0, -0.05, 0.03]);
  callout(fl, 'الأسواط', [2.6, 0.1, 0.1], [2.95, 0.8, 0.5], { w: 0.85 });
  callout(ey, 'البقعة العينية', [1.3, 0.25, 0.25], [1.55, 1.1, 0.5]);
  callout(ph, 'البلعوم', [1.55, -0.05, 0.1], [2.3, -0.75, 0.5], { w: 0.85 });
  callout(cv, 'الفجوة المنقبضة', [1.05, -0.2, 0.1], [0.95, -1.15, 0.5]);
  callout(nu, 'النواة', [0.0, 0.2, 0.1], [0.15, 1.15, 0.5], { w: 0.75 });
  callout(ch, 'البلاستيدات الخضراء', [-0.65, 0.12, 0.2], [-1.3, 1.1, 0.5], { w: 1.3 });
  callout(mi, 'ميتوكندريا', [-0.55, -0.22, 0.26], [-0.6, -1.15, 0.5], { w: 0.95 });
  callout(pl, 'القشيرة', [-1.5, -0.15, 0.15], [-2.3, -0.55, 0.5], { w: 0.85 });
  labelsOnTop(B);
});

/* 2-16 دياتوم (الشكلان ٤-١٢ و٤-١٣) */
def('diatom', 'الدياتوم', B => {
  const glass = { op: 0.55, ei: 0.35, m: 0.3, r: 0.15 };
  const ep = B.part('epitheca', 'النصف العلوي الأكبر (الغطاء)', 'تتكون الدياتومات من نصفين غير متساويين ينطبق أحدهما على الآخر ليكوّنا ما يشبه صندوقاً صغيراً له غطاء؛ والجدار من السليكا وعليه نقوش وثقوب دقيقة.', [0, 1, 0], 1.3);
  cyl(ep, 1.45, 1.45, 0.12, 0xbfe9ff, [0, 0.55, 0], null, glass);
  add(ep, new THREE.CylinderGeometry(1.45, 1.45, 0.5, 48, 1, true), mat(0xbfe9ff, Object.assign({ side: THREE.DoubleSide }, glass)), [0, 0.3, 0]);
  for (let r = 1; r <= 4; r++) { const n = r * 8; for (let i = 0; i < n; i++) { const a = i / n * PI * 2; cyl(ep, 0.04, 0.04, 0.02, 0x16324a, [Math.cos(a) * r * 0.32, 0.62, Math.sin(a) * r * 0.32]); } }
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; box(ep, 1.3, 0.015, 0.02, 0xeaf8ff, [Math.cos(a) * 0.65, 0.62, Math.sin(a) * 0.65], [0, -a, 0]); }
  const gi = B.part('girdle', 'منطقة انطباق النصفين', 'المنطقة التي ينطبق فيها النصف الأكبر على النصف الأصغر؛ وعند التكاثر اللاجنسي يكوّن كل نصف نصفاً جديداً أصغر منه، فيتناقص حجم بعض الخلايا جيلاً بعد جيل حتى تتكاثر جنسياً.', [1, 0, 1], 1.2);
  add(gi, new THREE.CylinderGeometry(1.41, 1.41, 0.3, 48, 1, true), mat(0xa0d6ff, { side: THREE.DoubleSide, op: 0.6, ei: 0.4, m: 0.3 }), [0, 0.0, 0]);
  tor(gi, 1.41, 0.025, 0xffffff, [0, 0.15, 0], [PI / 2, 0, 0]);
  const pr = B.part('protoplast', 'البلاستيدات والنواة', 'الدياتومات ذاتية التغذي تصنع غذاءها بالبناء الضوئي مستخدمة الكلوروفيل والصبغات الثانوية كالكاروتين التي تعطيها اللون الأصفر الذهبي.', [0, 0, 0], 0.0);
  cyl(pr, 1.2, 1.2, 0.5, 0xd9a441, [0, 0, 0], null, { op: 0.25, ei: 0.4 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; sph(pr, 0.28, 0xc08a1d, [Math.cos(a) * 0.8, 0.0, Math.sin(a) * 0.8], [1.3, 0.5, 0.8], { op: 0.85 }).rotation.y = -a; }
  sph(pr, 0.26, 0x8b6cff, [0, 0, 0], null, { op: 0.75, ei: 0.4 });
  const oi = B.part('oil', 'قطرات الزيت', 'تخزن الدياتومات طعامها على شكل زيوت وليس كربوهيدرات، وهذا يمكّنها من الطفو قرب سطح الماء لتمتص ضوء الشمس اللازم للبناء الضوئي.', [0, 0.5, 1], 0.6);
  [[0.35, 0.05, 0.4], [-0.4, 0.05, 0.35], [0.1, 0.05, -0.45], [-0.15, 0.05, 0.6]].forEach(p => sph(oi, 0.1, 0xfff27a, p, null, { op: 0.9, ei: 0.6 }));
  const hy = B.part('hypotheca', 'النصف السفلي الأصغر (الصندوق)', 'النصف الأصغر من الجدار السيليكوني الذي ينطبق عليه النصف الأكبر؛ ويمكّن جدار السليكا الدياتومات من البقاء طويلاً بعد موتها فتتراكم رسوبيات دياتومية في قاع المحيط.', [0, -1, 0], 1.3);
  cyl(hy, 1.38, 1.38, 0.12, 0xbfe9ff, [0, -0.55, 0], null, glass);
  add(hy, new THREE.CylinderGeometry(1.38, 1.38, 0.5, 48, 1, true), mat(0xbfe9ff, Object.assign({ side: THREE.DoubleSide }, glass)), [0, -0.3, 0]);
  callout(ep, 'نصف علوي أكبر (غطاء)', [1.05, 0.62, 0.7], [2.35, 1.35, 0.6], { w: 1.4 });
  callout(ep, 'جدار من السليكا', [-0.6, 0.62, 0.4], [-1.7, 1.45, 0.4], { w: 1.15 });
  callout(gi, 'انطباق النصفين', [-1.41, 0.05, 0.3], [-2.65, 0.25, 0.5], { w: 1.1 });
  callout(pr, 'بلاستيدات (كاروتين)', [0.8, 0.05, 0.1], [2.65, 0.3, 0.6], { w: 1.3 });
  callout(oi, 'قطرات زيت', [-0.15, 0.1, 0.6], [-2.4, -0.8, 0.6], { w: 0.95 });
  callout(hy, 'نصف سفلي أصغر', [1.0, -0.6, 0.85], [2.25, -1.15, 0.6], { w: 1.15 });
  labelsOnTop(B);
  B.root.rotation.x = 0.35;
});

/* 4-1 المجموعات الثلاث لمملكة الطلائعيات (الجدول ٤-١) */
def('protist_groups', 'المجموعات الثلاث لمملكة الطلائعيات', B => {
  const X = [-2.5, 0, 2.5], Y = 0, R = rng(4);
  const base = (g, x, c) => { cyl(g, 0.85, 0.9, 0.08, c, [x, Y - 0.85, 0], null, { op: 0.9, ei: 0.15 }); };
  const top = [0, 2.0, 0];
  const an = B.part('animal', 'الطلائعيات الشبيهة بالحيوانات (الأوليات)', 'غير ذاتية التغذي؛ تلتهم مخلوقات أخرى أو تتطفل عليها. مثال الجدول ٤-١: الأميبا تلتهم براميسيوماً، وتصنّف الأوليات إلى شعب حسب طريقة الحركة.', [-1, 0.3, 0.3], 0.6);
  base(an, X[0], 0x8a3414);
  const g = new THREE.SphereGeometry(0.62, 40, 24), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const v = V3(a.getX(i), a.getY(i), a.getZ(i)), n = v.clone().normalize(); v.multiplyScalar(1 + 0.25 * Math.max(0, n.x) ** 3 + 0.12 * Math.sin(n.z * 4) * Math.cos(n.y * 3)); a.setXYZ(i, v.x, v.y * 0.75, v.z); }
  g.computeVertexNormals(); add(an, g, mat(0x7ad7c5, { op: 0.5, ei: 0.3 }), [X[0] - 0.15, Y - 0.2, 0]);
  sph(an, 0.18, 0x8b6cff, [X[0] - 0.3, Y - 0.15, 0.1], null, { ei: 0.4 });
  sph(an, 0.2, 0xb8f0e0, [X[0] + 0.62, Y - 0.2, 0.1], [1.7, 0.6, 0.6], { op: 0.85, ei: 0.3 });
  const pl = B.part('plant', 'الطلائعيات الشبيهة بالنباتات (الطحالب)', 'ذاتية التغذي تصنع غذاءها بالبناء الضوئي، وهي إما مجهرية وحيدة الخلية أو متعددة الخلايا كبيرة الحجم كعشب البحر العملاق (Kelp) الذي يصل طول بعض أنواعه إلى 65م.', [0, 1, 0.3], 0.6);
  base(pl, X[1], 0x1a6a3a);
  tube(pl, [[X[1], Y - 0.82, 0], [X[1] + 0.06, Y - 0.3, 0], [X[1] - 0.05, Y + 0.2, 0], [X[1] + 0.03, Y + 0.7, 0]], 0.035, 0x4a3208, { ei: 0.15 }, 30);
  [[-1, -0.55], [1, -0.3], [-1, -0.05], [1, 0.2], [-1, 0.45], [1, 0.68]].forEach(q => { const m = sph(pl, 0.13, 0x6e5a12, [X[1] + q[0] * 0.2, Y + q[1], 0], [0.6, 2.2, 0.25], { ei: 0.15 }); m.rotation.z = -q[0] * 0.8; });
  [[-1, -0.55], [1, -0.3], [-1, -0.05]].forEach(q => sph(pl, 0.045, 0xd9c060, [X[1] + q[0] * 0.07, Y + q[1] - 0.12, 0.03], null, { ei: 0.4 }));
  const fu = B.part('fungus', 'الطلائعيات الشبيهة بالفطريات', 'تمتص غذاءها من المخلوقات الميتة أو المواد العضوية المتحللة، كالفطر المائي الذي يمتص الغذاء من حشرة ميتة؛ وتختلف عن الفطريات في تركيب الجدار الخلوي (سيليلوز لا كايتين).', [1, 0.3, 0.3], 0.6);
  base(fu, X[2], 0x8a6a0a);
  caps(fu, 0.13, 0.5, 0x5a3a1a, [X[2], Y - 0.6, 0], [0, 0, PI / 2], { ei: 0.2 }); sph(fu, 0.11, 0x4a2c12, [X[2] + 0.42, Y - 0.6, 0]);
  [-0.15, 0, 0.15].forEach(dx => [-1, 1].forEach(s => limb(fu, [[X[2] + dx, Y - 0.62, s * 0.08], [X[2] + dx + 0.05, Y - 0.72, s * 0.25], [X[2] + dx + 0.1, Y - 0.8, s * 0.32]], 0.012, 0x3a2410)));
  for (let i = 0; i < 46; i++) { const th = R() * PI * 2, ph = R() * PI * 0.5, L = 0.35 + R() * 0.45; const s = [X[2] + (R() - 0.5) * 0.5, Y - 0.55, (R() - 0.5) * 0.2]; link(fu, s, [s[0] + Math.cos(th) * Math.sin(ph) * L, s[1] + Math.cos(ph) * L, s[2] + Math.sin(th) * Math.sin(ph) * L], 0.008, 0xf2f6ff, { op: 0.85, ei: 0.4 }); }
  const kg = B.part('kingdom', 'مملكة الطلائعيات', 'مملكة قائمة بذاتها تضم أكثر من 200,000 نوع، تشترك في أنها حقيقية النوى، وحيدة الخلية أو عديدة الخلايا، وتُصنّف بحسب طريقة حصولها على الغذاء.', [0, 1, -0.3], 0.4);
  sph(kg, 0.14, 0xffffff, top, null, { ei: 0.6 });
  X.forEach((x, i) => link(kg, top, [x, 1.35, 0], 0.03, [0xff7a45, 0x39d98a, 0xffc233][i], { ei: 0.5 }));
  kg.add(tagLabel('مملكة الطلائعيات — حقيقية النوى', { pos: [0, 2.45, 0.3], w: 2.0, bg: 'rgba(20,60,90,0.92)' }));
  an.add(tagLabel('شبيهة بالحيوانات (الأوليات)', { pos: [X[0], 1.15, 0.3], w: 1.55, bg: 'rgba(170,70,30,0.9)' }));
  pl.add(tagLabel('شبيهة بالنباتات (الطحالب)', { pos: [X[1], 1.15, 0.3], w: 1.55, bg: 'rgba(30,120,70,0.9)' }));
  fu.add(tagLabel('شبيهة بالفطريات', { pos: [X[2], 1.15, 0.3], w: 1.4, bg: 'rgba(150,110,10,0.9)' }));
  an.add(tagLabel('تلتهم غيرها: الأميبا', { pos: [X[0], -1.25, 0.5], w: 1.35 }));
  pl.add(tagLabel('بناء ضوئي: عشب البحر', { pos: [X[1], -1.25, 0.5], w: 1.35 }));
  fu.add(tagLabel('تمتص الغذاء: فطر مائي', { pos: [X[2], -1.25, 0.5], w: 1.35 }));
  labelsOnTop(B);
});

/* 4-2 دورة حياة البلازموديوم المسبب للملاريا (الشكل ٤-٨) */
def('malaria_cycle', 'دورة حياة البلازموديوم (الملاريا)', B => {
  const P = { spo: [-2.4, 1.0], liv: [0.1, 1.45], mer: [2.5, 0.95], rbc: [2.5, -0.85], gam: [0.1, -1.35], zyg: [-2.4, -0.95] };
  const sporo = (g, x, y, n, c) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2; caps(g, 0.035, 0.22, c || 0x9a7bff, [x + Math.cos(a) * 0.18, y + Math.sin(a) * 0.12, 0.25], [0, 0, a + 0.6], { ei: 0.5 }); } };
  const tag = (g, t, x, y, bg) => g.add(tagLabel(t, { pos: [x, y, 0.4], w: 1.45, bg: bg || 'rgba(6,22,40,0.85)' }));
  /* البعوضة */
  const mq = B.part('mosquito', 'أنثى بعوضة الأنوفيلس — العائل الأول', 'تنقل أنثى بعوضة الأنوفيلس طفيل البلازموديوم؛ ففي جسمها يتكوّن الزيجوت من الأمشاج ويحدث الانقسام المنصف لإنتاج السبوروزويتات. وينتشر المرض في المناطق الاستوائية الحارة الرطبة حيث يكثر البعوض.', [-1, 0, 0.3], 0.5);
  const MX = -3.35;
  caps(mq, 0.07, 0.75, 0x4a4a55, [MX, 0.0, 0], [0, 0, 0.15], { ei: 0.2 }); sph(mq, 0.11, 0x3a3a44, [MX - 0.08, 0.5, 0]);
  link(mq, [MX - 0.1, 0.58, 0], [MX - 0.12, 1.0, 0.05], 0.01, 0x222228);
  [-1, 1].forEach(s => { sph(mq, 0.12, 0xdde8ff, [MX + s * 0.28, 0.22, 0.05], [2.4, 0.5, 0.1], { op: 0.45, ei: 0.3 }).rotation.z = s * 0.35; for (let k = 0; k < 3; k++) limb(mq, [[MX, 0.25 - k * 0.12, 0], [MX + s * 0.35, 0.2 - k * 0.15, 0.05], [MX + s * 0.55, -0.25 - k * 0.12, 0.05]], 0.008, 0x222228); });
  /* المراحل */
  const zy = B.part('zygote', 'الزيجوت في معدة البعوضة', 'تدخل أمشاج البلازموديوم جسم البعوضة عندما تلسع إنساناً مصاباً، فيتكوّن الزيجوت في معدتها، ويحدث الانقسام المنصف لينتج السبوروزويتات.', [-1, -1, 0.3], 0.5);
  sph(zy, 0.42, 0xd9b3ff, [P.zyg[0], P.zyg[1], 0], [1.2, 0.85, 0.5], { op: 0.35, ei: 0.3 }); sph(zy, 0.15, 0xb06aff, [P.zyg[0], P.zyg[1], 0.15], null, { ei: 0.5 });
  tag(zy, 'زيجوت ← انقسام منصف', P.zyg[0], P.zyg[1] - 0.68, 'rgba(80,40,150,0.9)');
  const sp = B.part('sporozoite', 'السبوروزويتات في الغدد اللعابية', 'تصل السبوروزويتات إلى الغدد اللعابية في البعوضة، ثم تدخل مجرى الدم في جسم الإنسان (العائل الثاني) عندما تلسعه بعوضة مصابة.', [-1, 1, 0.3], 0.5);
  sph(sp, 0.4, 0xffe0f0, [P.spo[0], P.spo[1], 0], [1.2, 0.85, 0.5], { op: 0.3, ei: 0.3 }); sporo(sp, P.spo[0], P.spo[1], 7);
  tag(sp, 'سبوروزويتات (الغدد اللعابية)', P.spo[0], P.spo[1] + 0.72, 'rgba(80,40,150,0.9)');
  const lv = B.part('liver', 'التكاثر اللاجنسي في خلايا الكبد', 'يدخل السبوروزويت خلايا الكبد ويتكاثر لاجنسياً مكوّناً ميروزويتات.', [0, 1, 0.3], 0.5);
  sph(lv, 0.48, 0x8a3a1a, [P.liv[0], P.liv[1], 0], [1.3, 0.9, 0.5], { op: 0.55, ei: 0.25 });
  for (let i = 0; i < 9; i++) sph(lv, 0.06, 0x9a7bff, [P.liv[0] + (i % 3 - 1) * 0.2, P.liv[1] + (Math.floor(i / 3) - 1) * 0.15, 0.25], null, { ei: 0.5 });
  tag(lv, 'تكاثر لاجنسي في الكبد', P.liv[0], P.liv[1] + 0.75, 'rgba(150,40,40,0.9)');
  const me = B.part('merozoite', 'انفجار خلايا الكبد وتحرّر الميروزويتات', 'تنفجر خلايا كبد الإنسان المصاب وتطلق الميروزويتات إلى الدم.', [1, 1, 0.3], 0.5);
  for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; box(me, 0.16, 0.06, 0.1, 0xb5653a, [P.mer[0] + Math.cos(a) * 0.45, P.mer[1] + Math.sin(a) * 0.3, 0], [0, 0, a], { op: 0.6 }); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + 0.3; sph(me, 0.06, 0x9a7bff, [P.mer[0] + Math.cos(a) * 0.22, P.mer[1] + Math.sin(a) * 0.16, 0.2], null, { ei: 0.5 }); }
  tag(me, 'تحرّر الميروزويتات', P.mer[0] + 0.15, P.mer[1] + 0.72, 'rgba(150,40,40,0.9)');
  const rb = B.part('rbc', 'التكاثر في خلايا الدم الحمراء', 'يدخل الميروزويت خلايا الدم الحمراء ويتكاثر لاجنسياً بشكل سريع، ثم تنفجر وتطلق ميروزويتات أكثر تهاجم خلايا أخرى، فتظهر أعراض الملاريا: ارتفاع الحرارة والبرد والصداع والقشعريرة.', [1, -1, 0.3], 0.5);
  [[-0.25, 0.08], [0.25, -0.1], [0.0, 0.3]].forEach((q, i) => { const x = P.rbc[0] + q[0], y = P.rbc[1] + q[1]; tor(rb, 0.15, 0.08, 0xe0303a, [x, y, 0], null, { ei: 0.3 }); cyl(rb, 0.12, 0.12, 0.05, 0xc0202a, [x, y, 0], [PI / 2, 0, 0], { ei: 0.3 }); sph(rb, 0.05, 0x9a7bff, [x + 0.04, y, 0.12], null, { ei: 0.5 }); });
  tag(rb, 'تكاثر في خلايا الدم الحمراء', P.rbc[0], P.rbc[1] - 0.62, 'rgba(150,40,40,0.9)');
  const gm = B.part('gametes', 'الأمشاج تنتقل إلى البعوضة', 'تنتقل الأمشاج إلى الدم، ثم تدخل جسم البعوضة (العائل الأول) عندما تلسع إنساناً مصاباً فتكتمل الدورة.', [0, -1, 0.3], 0.5);
  [[-0.2, 0.05, 0x1f6fd0], [0.2, -0.05, 0xd04a90]].forEach(q => { const m = add(gm, new THREE.TorusGeometry(0.14, 0.05, 10, 24, PI * 1.3), mat(q[2], { ei: 0.5 }), [P.gam[0] + q[0], P.gam[1] + q[1], 0.15], [0, 0, 0.4]); void m; });
  tag(gm, 'الأمشاج تنتقل إلى البعوضة', P.gam[0], P.gam[1] - 0.6, 'rgba(150,40,40,0.9)');
  /* الأسهم */
  const BITE = 0xffc233;
  arrow3(sp, [P.spo[0] + 0.55, P.spo[1] + 0.1, 0], [P.liv[0] - 0.7, P.liv[1], 0], BITE);
  arrow3(lv, [P.liv[0] + 0.7, P.liv[1] - 0.05, 0], [P.mer[0] - 0.6, P.mer[1] + 0.1, 0], 0xff7a7a);
  arrow3(me, [P.mer[0], P.mer[1] - 0.45, 0], [P.rbc[0], P.rbc[1] + 0.55, 0], 0xff7a7a);
  arrow3(rb, [P.rbc[0] - 0.55, P.rbc[1] - 0.15, 0], [P.gam[0] + 0.6, P.gam[1] + 0.05, 0], 0xff7a7a);
  arrow3(gm, [P.gam[0] - 0.55, P.gam[1], 0], [P.zyg[0] + 0.62, P.zyg[1] - 0.05, 0], BITE);
  arrow3(zy, [P.zyg[0], P.zyg[1] + 0.42, 0], [P.spo[0], P.spo[1] - 0.45, 0], 0xb48aff);
  B.root.add(tagLabel('لسعة', { pos: [-1.2, 1.5, 0.4], w: 0.65, bg: 'rgba(130,90,0,0.9)', max: 80 }));
  B.root.add(tagLabel('لسعة', { pos: [-1.2, -1.45, 0.4], w: 0.65, bg: 'rgba(130,90,0,0.9)', max: 80 }));
  B.root.add(tagLabel('البعوضة: العائل الأول', { pos: [-2.75, 2.55, 0.4], w: 1.4, bg: 'rgba(60,30,120,0.92)' }));
  B.root.add(tagLabel('الإنسان: العائل الثاني', { pos: [1.4, 2.55, 0.4], w: 1.4, bg: 'rgba(130,25,35,0.92)' }));
  labelsOnTop(B);
});

/* 4-2 عشب البحر من الطحالب البنية (الشكل ٤-١٨) */
def('kelp', 'عشب البحر (الطحالب البنية)', B => {
  const STEM = 0x4a3208, BLADE = 0x6e5a12;
  const hf = B.part('holdfast', 'المثبت', 'الجزء الذي يثبّت عشب البحر في القاع الصخري ويشبه تركيب الجذر، لكنه ليس جذراً حقيقياً؛ فلا جذور للطحالب ولا أوراق.', [0, -1, 0], 0.6);
  const R = rng(6);
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; tube(hf, [[0, -1.85, 0], [Math.cos(a) * 0.2, -2.0, Math.sin(a) * 0.2], [Math.cos(a) * 0.45, -2.15 - R() * 0.05, Math.sin(a) * 0.45]], 0.04, 0x3a2406, { ei: 0.15 }, 12); }
  box(hf, 1.6, 0.12, 1.2, 0x6b7280, [0, -2.25, 0], null, { op: 0.7 });
  const st = B.part('stipe', 'السويقة', 'الجزء الذي يشبه الساق ويحمل الشفرات من المثبت حتى قرب سطح الماء.', [-1, 0, 0.3], 0.5);
  const spts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; spts.push([0.12 * Math.sin(t * 5), -1.85 + t * 3.6, 0.05 * Math.cos(t * 4)]); }
  tube(st, spts, 0.06, STEM, { ei: 0.15 }, 60);
  const bl = B.part('blades', 'الشفرات', 'الأجزاء المسطحة من عشب البحر، وفيها تجري معظم عملية البناء الضوئي؛ وتكتسب الطحالب البنية لونها من صبغة الكاروتين الثانوية «فيوكوزانثين».', [1, 0.3, 0.3], 0.6);
  const bd = B.part('bladder', 'المثانة', 'عندما تمتلئ المثانة بالهواء تساعد عشب البحر على البقاء طافياً بالقرب من سطح الماء للحصول على الضوء اللازم للبناء الضوئي.', [1, 0, 0.8], 0.5);
  const at = [];
  for (let i = 0; i < 7; i++) {
    const t = 0.18 + i * 0.12, s = i % 2 ? 1 : -1, y = -1.85 + t * 3.6, x = 0.12 * Math.sin(t * 5);
    sph(bd, 0.09, 0x9a7a1a, [x + s * 0.14, y, 0.02], [1, 1.2, 1], { ei: 0.4 });
    const m = sph(bl, 0.18, BLADE, [x + s * 0.62, y + 0.32, 0], [0.55, 2.4, 0.12], { ei: 0.15 }); m.rotation.z = -s * 0.95; m.rotation.y = s * 0.3;
    at.push([x + s * 0.14, y, 0.05]);
  }
  sph(bl, 0.16, BLADE, [0.05, 1.95, 0], [0.5, 2.0, 0.12], { ei: 0.15 });
  const wa = B.part('water', 'سطح الماء والضوء', 'تعيش أكثر من 1500 نوع من الطحالب البنية على الشواطئ الصخرية الباردة، وتوفر غابات عشب البحر موطناً لكثير من المخلوقات البحرية، وتزودنا بالألجين الذي يضاف إلى كثير من المنتجات.', [0, 1, 0], 0.4);
  add(wa, new THREE.CylinderGeometry(1.4, 1.4, 0.03, 40), mat(0x1f6fb0, { op: 0.3, ei: 0.3 }), [0, 2.35, 0]);
  callout(hf, 'المثبت', [0.35, -2.1, 0.3], [1.35, -1.9, 0.5], { w: 0.8 });
  callout(st, 'السويقة', [0.1, -0.9, 0.05], [-1.3, -1.0, 0.5], { w: 0.85 });
  callout(bl, 'الشفرات', [0.85, 0.05, 0.1], [1.95, 0.75, 0.5], { w: 0.85 });
  callout(bd, 'المثانة (هوائية)', at[2], [-1.45, 0.05, 0.5], { w: 1.1 });
  wa.add(tagLabel('سطح الماء — الضوء', { pos: [0, 2.7, 0.3], w: 1.25, bg: 'rgba(20,80,140,0.9)' }));
  B.root.add(tagLabel('الثالوس: جسم عشب البحر', { pos: [-1.6, 1.7, 0.5], w: 1.45, bg: 'rgba(110,80,20,0.92)' }));
  labelsOnTop(B);
});

/* 4-2 تعاقب الأجيال في خس البحر (الشكل ٤-٢١) */
def('algae_generations', 'تعاقب الأجيال في الطحالب (خس البحر)', B => {
  const C2 = 'rgba(90,40,160,0.9)', C1 = 'rgba(20,110,70,0.9)';
  const sheet = (g, x, y, s, c) => { const geo = new THREE.SphereGeometry(0.5, 32, 16), a = geo.attributes.position; for (let i = 0; i < a.count; i++) { const v = V3(a.getX(i), a.getY(i), a.getZ(i)); a.setXYZ(i, v.x * 1.6, v.y * 1.1, v.z * 0.12 + 0.06 * Math.sin(v.x * 9) * Math.cos(v.y * 7)); } geo.computeVertexNormals(); return add(g, geo, mat(c, { op: 0.85, ei: 0.3, side: THREE.DoubleSide }), [x, y, 0], null, [s, s, s]); };
  const flag = (g, x, y, c, nf) => { sph(g, 0.07, c, [x, y, 0.15], [1, 1.3, 1], { ei: 0.5 }); for (let k = 0; k < nf; k++) { const a = PI / 2 + (k - (nf - 1) / 2) * 0.5; tube(g, [[x, y + 0.07, 0.15], [x + Math.cos(a) * 0.1, y + 0.07 + Math.sin(a) * 0.12, 0.15], [x + Math.cos(a) * 0.05, y + 0.07 + Math.sin(a) * 0.24, 0.15]], 0.008, 0xe6f7ff, null, 8); } };
  const tag = (g, t, x, y, bg) => g.add(tagLabel(t, { pos: [x, y, 0.4], w: 1.4, bg: bg }));
  const sp = B.part('sporophyte', 'الجيل البوغي (2n)', 'الطور البوغي الثنائي العدد الكروموسومي (2n) ينمو من الزيجوت، ثم ينقسم انقساماً منصفاً لينتج أبواغاً أحادية العدد الكروموسومي.', [0, 1, 0.3], 0.5);
  sheet(sp, 0, 1.45, 1.0, 0x1f7a35);
  tag(sp, 'الجيل البوغي (2n)', 0, 2.5, C2);
  const so = B.part('spores', 'الأبواغ (1n)', 'الأبواغ خلايا تكاثر أحادية العدد الكروموسومي (1n) تنتج بالانقسام المنصف، وتنمو إلى طور مشيجي.', [1, 0.5, 0.3], 0.5);
  [[2.25, 0.7], [2.55, 0.45], [2.05, 0.35], [2.4, 0.95]].forEach(q => flag(so, q[0], q[1], 0x5aa83a, 4));
  tag(so, 'أبواغ (1n)', 2.75, 1.4, C1);
  const gp = B.part('gametophytes', 'الجيل المشيجي الذكري والأنثوي (1n)', 'الطور المشيجي الأحادي العدد الكروموسومي (1n) هو الذي ينتج الأمشاج؛ وفي خس البحر نبات مشيجي ذكري وآخر أنثوي.', [1, -0.5, 0.3], 0.5);
  sheet(gp, 1.85, -1.0, 0.55, 0x2f8a4a); sheet(gp, 2.85, -0.75, 0.55, 0x4a9a2a);
  gp.add(tagLabel('مشيجي ذكري وأنثوي (1n)', { pos: [2.35, -1.6, 0.4], w: 1.6, bg: C1 }));
  const gm = B.part('gametes', 'الأمشاج والتلقيح', 'يتحد مشيج ذكري (1n) ومشيج أنثوي (1n) بالتلقيح ليكوّنا الزيجوت (اللاقحة) الثنائي العدد الكروموسومي.', [0, -1, 0.3], 0.5);
  flag(gm, 0.25, -1.45, 0x1f6fd0, 2); flag(gm, -0.25, -1.4, 0xd04a90, 2);
  tag(gm, 'أمشاج (1n) ← تلقيح', 0, -2.0, C1);
  const zy = B.part('zygote', 'الزيجوت ونموه (2n)', 'الزيجوت (اللاقحة) ثنائي العدد الكروموسومي (2n)، وينمو إلى طور بوغي جديد فتتكرر الدورة.', [-1, 0, 0.3], 0.5);
  sph(zy, 0.16, 0x8b6cff, [-2.3, -0.9, 0.1], null, { ei: 0.5 });
  sheet(zy, -2.35, 0.65, 0.42, 0x2a8a40);
  tag(zy, 'زيجوت (2n)', -2.3, -1.45, C2); tag(zy, 'نمو الزيجوت (2n)', -2.35, 1.3, C2);
  arrow3(sp, [0.85, 1.25, 0], [1.95, 0.85, 0], 0xffc233); B.root.add(tagLabel('انقسام منصف', { pos: [1.25, 1.62, 0.4], w: 0.95, bg: 'rgba(130,90,0,0.9)' }));
  arrow3(so, [2.35, 0.15, 0], [2.35, -0.45, 0], 0x7fe3c4);
  arrow3(gp, [1.4, -1.15, 0], [0.5, -1.4, 0], 0x7fe3c4);
  arrow3(gm, [-0.5, -1.35, 0], [-2.05, -0.95, 0], 0xb48aff);
  arrow3(zy, [-2.3, -0.7, 0], [-2.35, 0.25, 0], 0xb48aff);
  arrow3(zy, [-1.6, 0.85, 0], [-0.85, 1.3, 0], 0xb48aff);
  labelsOnTop(B);
});

/* ---------------------------------------------------------------------
 * مجسمات الفصل الخامس: الفطريات
 * ------------------------------------------------------------------- */
/* خيط فطري مكبّر: مجزّأ بحواجز أو غير مجزّأ (مدمج خلوي) */
function calloutS(g, t, at, pos, o) { callout(g, t, at, pos, Object.assign({ bg: 'rgba(10,25,45,0.92)' }, o || {})); }
function hyphaSeg(g, cx, cy, L, r, sept, R, nucCol) {
  const HY = 0xe9dcc0, NC = nucCol || 0x3a1a90;
  cyl(g, r, r, L, HY, [cx, cy, 0], [0, 0, PI / 2], { op: 0.38, ei: 0.2 });
  sph(g, r, HY, [cx + L / 2, cy, 0], null, { op: 0.38, ei: 0.2 });
  cyl(g, r * 0.8, r * 0.8, L, 0xf2c45a, [cx, cy, 0], [0, 0, PI / 2], { op: 0.22, ei: 0.3 });
  const xs = [];
  if (sept) {
    const n = sept, w = L / (n + 1);
    for (let i = 1; i <= n; i++) { const x = cx - L / 2 + i * w; xs.push(x); const m = ringMesh(g, r * 0.98, r * 0.3, 0.035, 0x8a5a24, [x, cy, 0], { ei: 0.3 }); m.rotation.y = PI / 2; }
    for (let i = 0; i <= n; i++) { const x = cx - L / 2 + (i + 0.5) * w; sph(g, r * 0.26, NC, [x - r * 0.2, cy + r * 0.15, 0], null, { ei: 0.45 }); sph(g, r * 0.26, NC, [x + r * 0.25, cy - r * 0.18, 0], null, { ei: 0.45 }); }
  } else {
    const k = Math.round(L / r * 2.4);
    for (let i = 0; i < k; i++) sph(g, r * 0.22, NC, [cx - L / 2 + r * 0.4 + (i + R() * 0.5) * (L - r * 0.8) / k, cy + (R() - 0.5) * r * 0.9, (R() - 0.5) * r * 0.9], null, { ei: 0.45 });
  }
  return xs;
}

/* 5-1 فطر المشروم: الجسم الثمري والغزل الفطري (الشكلان ٥-٢ و٥-١٠) */
def('mushroom', 'فطر المشروم (عيش الغراب)', B => {
  const R = rng(21), GY = -0.55, CAPY = 0.78;
  const CAP = 0x3a1a08, GILL = 0x6a3a26, STALK = 0x9a7a4a, HY = 0xf2ecdc;
  const so = B.part('soil', 'سطح التربة', 'يظهر الجسم الثمري فوق سطح الأرض، بينما يمتد الغزل الفطري تحت سطحها؛ فيفرز إنزيمات تحلل المواد العضوية ثم يمتص الغذاء عبر جدران خيوطه الرقيقة.', [0, -1, -0.4], 0.35);
  box(so, 4.4, 1.35, 1.7, 0x2a1608, [0, GY - 0.69, 0], null, { op: 0.16, ei: 0.05 });
  box(so, 4.44, 0.05, 1.74, 0x3d6b2a, [0, GY, 0], null, { op: 0.85, ei: 0.15 });
  const cap = B.part('cap', 'القلنسوة', 'الجزء العلوي المظلّي من الجسم الثمري؛ تتكون — كبقية أجزاء المشروم — من خيوط فطرية شديدة التراص، وتحمل على سطحها السفلي الخياشيم.', [0, 1, 0], 0.7);
  add(cap, new THREE.SphereGeometry(1.1, 40, 20, 0, PI * 2, 0, PI / 2), mat(CAP, { side: THREE.DoubleSide, ei: 0.18 }), [0, CAPY, 0], null, [1, 0.58, 1]);
  tor(cap, 1.08, 0.05, CAP, [0, CAPY, 0], [PI / 2, 0, 0], { ei: 0.18 });
  const gi = B.part('gills', 'الخياشيم', 'صفائح رقيقة شعاعية على السطح السفلي للقلنسوة، يغطيها عدد هائل من حوامل الأبواغ الدعامية التي تنتج ملايين الأبواغ الدعامية فتسقط وتحملها الرياح.', [0, -0.3, 1], 0.6);
  add(gi, new THREE.CircleGeometry(1.06, 48), mat(GILL, { side: THREE.DoubleSide, ei: 0.15 }), [0, CAPY - 0.004, 0], [PI / 2, 0, 0]);
  for (let i = 0; i < 56; i++) { const a = i / 56 * PI * 2; box(gi, 0.78, 0.09, 0.012, 0x7a4632, [Math.cos(a) * 0.64, CAPY - 0.05, Math.sin(a) * 0.64], [0, -a, 0]); }
  const spores = [];
  for (let i = 0; i < 16; i++) { const s = sph(gi, 0.026, 0x3a2016, [0, CAPY, 0], null, { ei: 0.35 }); s.userData.sp = [R() * PI * 2, 0.35 + R() * 0.6, R()]; spores.push(s); }
  const st = B.part('stalk', 'الساق (الحامل)', 'تركيب أسطواني من خيوط فطرية متراصة يرفع القلنسوة فوق سطح الأرض لتنتشر الأبواغ في الهواء.', [-1, 0, 0.3], 0.5);
  cyl(st, 0.2, 0.27, CAPY - GY, STALK, [0, (CAPY + GY) / 2, 0], null, { ei: 0.15 });
  sph(st, 0.33, STALK, [0, GY + 0.02, 0], [1, 0.55, 1], { ei: 0.15 });
  const my = B.part('mycelium', 'الغزل الفطري (تحت سطح الأرض)', 'كتلة شبكية من الخيوط الفطرية (الهيفات) المتفرعة تحت سطح الأرض، تتعذّر رؤيتها لشدة تراصها؛ توفر مساحة سطح كبيرة لامتصاص الغذاء، وهي الجسم الدائم للفطر، أما المشروم فهو الجسم الثمري التكاثري فقط.', [0, -1, 0.4], 0.6);
  let tR = [0, 0, 0], tL = [0, 0, 0];
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * PI * 2 + R() * 0.3, L = 1.2 + R() * 0.75;
    const p1 = [Math.cos(a) * 0.35, GY - 0.22 - R() * 0.12, Math.sin(a) * 0.25], p2 = [Math.cos(a) * L * 0.55, GY - 0.5 - R() * 0.3, Math.sin(a) * L * 0.3], p3 = [Math.cos(a + 0.25) * L, GY - 0.7 - R() * 0.45, Math.sin(a + 0.25) * L * 0.35];
    tube(my, [[0, GY - 0.05, 0], p1, p2, p3], 0.026, HY, { ei: 0.3 }, 24);
    const p4 = [p2[0] + (R() - 0.5) * 0.6, p2[1] - 0.28 - R() * 0.2, p2[2] + (R() - 0.5) * 0.3];
    tube(my, [p2, [(p2[0] + p4[0]) / 2, (p2[1] + p4[1]) / 2 + 0.05, (p2[2] + p4[2]) / 2], p4], 0.018, HY, { ei: 0.3 }, 12);
    if (p2[0] > tR[0]) tR = p2; if (p2[0] < tL[0]) tL = p2;
  }
  /* عدسة مكبّرة: الدعامات والأبواغ الدعامية على حافة خيشوم */
  const ba = B.part('basidia', 'حوامل الأبواغ الدعامية والأبواغ الدعامية (مكبّرة)', 'يتكون السطح السفلي للقلنسوة من حوامل أبواغ دعامية؛ تندمج داخل كل دعامة نواتان لتكوّنا نواة ثنائية الكروموسومات (2n) تنقسم انقساماً منصفاً فتنتج أربع نوى أحادية (n) تنمو لتصبح أربعة أبواغ دعامية تنبثق عن الدعامة.', [1, 1, 0.3], 0.5);
  const IX = 1.95, IY = 1.6;
  add(ba, new THREE.CircleGeometry(0.6, 40), mat(0x16283c, { op: 0.6, side: THREE.DoubleSide, ei: 0.2, flat: true }), [IX, IY, -0.05]);
  tor(ba, 0.6, 0.022, 0xe6edf5, [IX, IY, 0], null, { ei: 0.6 });
  box(ba, 0.92, 0.2, 0.08, GILL, [IX, IY + 0.3, 0], null, { ei: 0.25 });
  for (let k = 0; k < 4; k++) {
    const x = IX - 0.33 + k * 0.22;
    caps(ba, 0.045, 0.15, 0xe8c9a8, [x, IY + 0.1, 0.02], null, { ei: 0.3 });
    for (let j = 0; j < 4; j++) { const dx = (j - 1.5) * 0.045; link(ba, [x + dx * 0.4, IY - 0.0, 0.02], [x + dx, IY - 0.1, 0.02], 0.007, 0xe8c9a8); sph(ba, 0.024, 0x3a1f12, [x + dx, IY - 0.13, 0.02], [1, 1.3, 1], { ei: 0.3 }); }
  }
  link(ba, [0.74, CAPY - 0.08, 0.35], [IX - 0.42, IY - 0.43, 0], 0.008, 0xe6edf5, { ei: 0.6, op: 0.8 });
  ba.add(tagLabel('دعامة تحمل 4 أبواغ دعامية', { pos: [IX, IY + 0.78, 0.3], w: 1.3, bg: 'rgba(120,60,30,0.92)' }));
  /* مقارنة الخيوط: مجزّأة (كالمشروم) وغير مجزّأة */
  const se = B.part('septate', 'خيط فطري مجزّأ بحواجز (كما في المشروم)', 'تنقسم الخيوط الفطرية في المشروم وكثير من الفطريات إلى خلايا بفعل حواجز لها ثقوب واسعة تسمح بمرور الغذاء والسيتوبلازم والعضيات والنوى أحياناً، وفي خلايا المشروم نواتان (n+n).', [-1, 1, 0.2], 0.5);
  hyphaSeg(se, -2.05, 1.6, 1.25, 0.13, 3, R);
  se.add(tagLabel('مجزّأ بحواجز (كالمشروم)', { pos: [-2.05, 1.98, 0.3], w: 1.35, bg: 'rgba(110,70,20,0.92)' }));
  const co = B.part('coenocytic', 'خيط غير مجزّأ — مدمج خلوي (للمقارنة)', 'فطريات بلا حواجز (كعفن الخبز) تكون مدمجة خلوياً؛ يحوي السيتوبلازم مئات أو آلاف النوى الحرة الناتجة عن انقسام متكرر دون فصل السيتوبلازم، وتتحرك فيها المواد الغذائية أسرع.', [-1, 0.4, 0.2], 0.5);
  hyphaSeg(co, -2.05, 0.6, 1.25, 0.13, 0, R);
  co.add(tagLabel('غير مجزّأ (مدمج خلوي)', { pos: [-2.05, 0.98, 0.3], w: 1.35, bg: 'rgba(60,40,120,0.92)' }));
  calloutS(cap, 'القلنسوة', [0, CAPY + 0.62, 0.15], [0, 1.9, 0.5], { w: 0.8 });
  calloutS(gi, 'الخياشيم', [0.95, CAPY - 0.07, 0.3], [1.95, 0.62, 0.5], { w: 0.8 });
  calloutS(st, 'الساق (الحامل)', [0.24, 0.0, 0.15], [1.15, -0.18, 0.5], { w: 0.95 });
  calloutS(my, 'الغزل الفطري', tR, [1.65, -2.1, 0.6], { w: 1.0 });
  calloutS(my, 'خيوط فطرية (هيفات)', tL, [-1.6, -2.1, 0.6], { w: 1.2 });
  B.root.add(tagLabel('الجسم الثمري (فوق الأرض)', { pos: [-1.2, -0.22, 0.5], w: 1.35, bg: 'rgba(122,69,32,0.92)' }));
  labelsOnTop(B);
  B.upd = t => spores.forEach(s => { const q = s.userData.sp, f = (t * 0.22 + q[2]) % 1, r = q[1] + f * 0.45; s.position.set(Math.cos(q[0]) * r, CAPY - 0.1 - f * 1.15, Math.sin(q[0]) * r); });
});

/* 5-1 الخيوط الفطرية المجزأة وغير المجزأة والممصات (الشكل ٥-٣) */
def('hyphae_types', 'الخيوط الفطرية: المجزأة وغير المجزأة والممص', B => {
  const R = rng(4), L = 4.0, r = 0.3;
  const se = B.part('septate', 'خيوط فطرية (هيفات) مجزأة', 'تنقسم الخيوط الفطرية في العديد من الفطريات إلى خلايا بفعل حواجز، وللحاجز ثقوب واسعة تسمح للغذاء والسيتوبلازم والعضيات، والنوى أحياناً، بالمرور بين الخلايا.', [0, 1, 0], 0.6);
  const xs = hyphaSeg(se, 0, 1.25, L, r, 4, R);
  arrow3(se, [xs[2] - 0.32, 1.25, 0.02], [xs[2] + 0.32, 1.25, 0.02], 0xff9f43, 0.02);
  const co = B.part('coenocytic', 'خيوط فطرية (هيفات) غير مجزأة', 'الفطريات التي لا حواجز لها تكون مدمجة خلوياً، ويحوي السيتوبلازم فيها مئات أو آلافاً من النوى التي تسبح حرة داخل الخيوط؛ ويَنتج ذلك عن الانقسام غير المتساوي المتكرر دون فصل السيتوبلازم، فتتحرك المواد الغذائية فيها بسرعة أكبر.', [0, 0, 1], 0.6);
  hyphaSeg(co, 0, -0.05, L, r, 0, R);
  const ha = B.part('haustoria', 'الممص في الفطريات التطفلية', 'تنتج العديد من الفطريات التطفلية نوعاً خاصاً من الخيوط الفطرية يُسمى الممص، ينمو في أنسجة العائل ويمتص غذاءه، كفطر باكسينيا المسبب لصدأ القمح والبياض الزغبي على أوراق العنب.', [-1, -1, 0.3], 0.6);
  cyl(ha, 0.14, 0.14, 2.3, 0xe9dcc0, [-1.05, -1.25, 0], [0, 0, PI / 2], { op: 0.55, ei: 0.25 });
  tube(ha, [[0.05, -1.25, 0], [0.3, -1.3, 0], [0.42, -1.42, 0]], 0.06, 0xe9dcc0, { op: 0.8, ei: 0.3 }, 16);
  [[0.62, -1.48], [0.78, -1.38], [0.74, -1.6], [0.95, -1.5]].forEach(p => sph(ha, 0.11, 0xd9a441, [p[0], p[1], 0.02], null, { ei: 0.35 }));
  const ho = B.part('host', 'خلية العائل', 'خلية من نسيج المخلوق الحي (العائل) الذي يتطفل عليه الفطر؛ يخترق الممص جدارها ويمتص منها الغذاء.', [1, -1, 0.3], 0.6);
  box(ho, 2.0, 0.8, 0.7, 0x2f8a3e, [1.2, -1.5, 0], null, { op: 0.25, ei: 0.25 });
  box(ho, 2.04, 0.04, 0.74, 0x1f6a2a, [1.2, -1.1, 0], null, { ei: 0.3 });
  sph(ho, 0.17, 0x2f8a3e, [1.75, -1.55, 0.1], null, { op: 0.8, ei: 0.3 });
  for (let i = 0; i < 6; i++) sph(ho, 0.06, 0x3fbf55, [0.5 + R() * 1.5, -1.3 - R() * 0.4, 0.2], [1.4, 0.8, 1], { ei: 0.35 });
  se.add(tagLabel('خيط مجزّأ بحواجز', { pos: [-1.4, 1.92, 0.4], w: 1.4, bg: 'rgba(110,70,20,0.92)' }));
  calloutS(se, 'حاجز', [xs[1], 1.25 + r, 0.05], [0.05, 1.92, 0.4], { w: 0.75 });
  calloutS(se, 'ثقب الحاجز', [xs[2], 1.25, 0.12], [1.0, 1.92, 0.4], { w: 0.85 });
  calloutS(se, 'نوى', [xs[3] + 0.45, 1.25 + 0.05, 0.1], [1.95, 1.92, 0.4], { w: 0.75 });
  co.add(tagLabel('غير مجزّأ (مدمج خلوي)', { pos: [-1.3, 0.62, 0.4], w: 1.6, bg: 'rgba(60,40,120,0.92)' }));
  calloutS(co, 'نوى كثيرة حرة', [0.55, -0.05, 0.15], [0.6, 0.62, 0.4], { w: 1.0 });
  calloutS(co, 'سيتوبلازم متصل', [1.6, 0.12, 0.2], [1.75, 0.62, 0.4], { w: 1.0 });
  ha.add(tagLabel('خيط فطري متطفل', { pos: [-1.3, -0.72, 0.4], w: 1.25, bg: 'rgba(130,90,0,0.92)' }));
  calloutS(ha, 'الممص', [0.78, -1.38, 0.15], [0.3, -0.72, 0.4], { w: 0.8 });
  calloutS(ho, 'خلية العائل', [1.75, -1.15, 0.2], [1.6, -0.72, 0.4], { w: 0.9 });
  labelsOnTop(B);
});

/* 5-1 التبرعم في الخميرة (الشكل ٥-٥) وتجربة نمو الخميرة (ص 126) */
def('yeast_budding', 'التبرعم في الخميرة', B => {
  const R = rng(9), YC = 0xc89a3c;
  const mo = B.part('mother', 'الخلية الأم', 'الخميرة فطر وحيد الخلية يتكاثر لاجنسياً بالتبرعم؛ تنمو خلية جديدة ملتصقة بالخلية الأم.', [-1, 0, 0.3], 0.5);
  sph(mo, 0.95, YC, [-0.55, -0.1, 0], [1, 1.12, 0.9], { op: 0.45, ei: 0.22 });
  sph(mo, 0.3, 0x3a1a90, [-0.75, -0.25, 0.1], null, { ei: 0.4 });
  sph(mo, 0.35, 0x7fb8e0, [-0.3, -0.55, 0], null, { op: 0.35, ei: 0.3 });
  for (let i = 0; i < 10; i++) sph(mo, 0.05, 0xf3e1a8, [-0.55 + (R() - 0.5) * 1.1, -0.1 + (R() - 0.5) * 1.2, (R() - 0.5) * 0.6], null, { ei: 0.4 });
  const bu = B.part('bud', 'البرعم', 'خلية جديدة تنمو ملتصقة بالخلية الأم، وتنتقل إليها نواة ناتجة عن انقسام نواة الأم، ثم ينحسر الغشاء البلازمي فتنفصل الخلية الجديدة جزئياً.', [1, 1, 0.3], 0.5);
  sph(bu, 0.48, YC, [0.55, 0.95, 0], null, { op: 0.45, ei: 0.22 });
  sph(bu, 0.15, 0x3a1a90, [0.45, 0.88, 0.08], null, { ei: 0.4 });
  link(bu, [-0.65, -0.15, 0.1], [0.42, 0.85, 0.08], 0.03, 0x3a1a90, { ei: 0.4, op: 0.6 });
  const nk = B.part('neck', 'انحسار الغشاء البلازمي', 'يبدأ الغشاء البلازمي بالانحسار عند موضع اتصال البرعم بالخلية الأم لتنفصل الخلية الجديدة جزئياً عنها، وهو مثال على التكاثر اللاجنسي.', [1, 0, 0.6], 0.4);
  tor(nk, 0.2, 0.035, 0xffd27a, [0.13, 0.55, 0], [0, 0, -0.8], { ei: 0.5 });
  const cl = B.part('colony', 'سلسلة خلايا متبرعمة', 'تتضاعف الخميرة سريعاً عندما تتوافر ظروف النمو المناسبة كالسكر والدفء، فتبقى بعض البراعم ملتصقة مكوّنة سلاسل قصيرة.', [1, -1, 0.3], 0.5);
  sph(cl, 0.55, YC, [1.35, -0.85, 0], [1, 1.1, 0.9], { op: 0.45, ei: 0.22 }); sph(cl, 0.17, 0x3a1a90, [1.3, -0.9, 0.1], null, { ei: 0.4 });
  sph(cl, 0.27, YC, [2.0, -0.45, 0], null, { op: 0.45, ei: 0.22 });
  const fe = B.part('co2', 'غاز ثاني أكسيد الكربون', 'تتغذى الخميرة على السكريات وتنتج غاز ثاني أكسيد الكربون والكحول الإيثيلي؛ لذا تزداد الفقاعات كلما زاد السكر (تجربة فحص نمو الخميرة ص 126).', [0, 1, 0], 0.5);
  const bub = [];
  for (let i = 0; i < 12; i++) { const s = sph(fe, 0.045 + R() * 0.04, 0xbfe6ff, [0, 0, 0], null, { op: 0.6, ei: 0.4 }); s.userData.b = [-1.9 + R() * 4.1, R(), (R() - 0.5) * 0.8]; bub.push(s); }
  calloutS(mo, 'الخلية الأم', [-1.2, 0.6, 0.2], [-1.75, 1.35, 0.5], { w: 0.9 });
  calloutS(mo, 'نواة', [-0.85, -0.3, 0.3], [-2.05, -0.55, 0.5], { w: 0.75 });
  calloutS(bu, 'البرعم', [0.85, 1.25, 0.2], [1.6, 1.55, 0.5], { w: 0.65 });
  calloutS(nk, 'انحسار الغشاء البلازمي', [0.25, 0.48, 0.1], [1.55, 0.55, 0.5], { w: 1.4 });
  calloutS(cl, 'براعم متتالية', [1.35, -1.45, 0.1], [0.3, -1.85, 0.5], { w: 0.95 });
  fe.add(tagLabel('سكر ← CO₂ + كحول إيثيلي', { pos: [-0.4, 2.15, 0.4], w: 1.5, bg: 'rgba(20,90,140,0.92)' }));
  labelsOnTop(B);
  B.upd = t => bub.forEach(s => { const q = s.userData.b, f = (t * 0.18 + q[1]) % 1; s.position.set(q[0] + Math.sin(t * 2 + q[1] * 9) * 0.05, -1.7 + f * 3.6, q[2]); s.visible = f < 0.94; });
});

/* 5-2 عفن الخبز Rhizopus stolonifer (الشكل ٥-٧) */
def('bread_mold', 'عفن الخبز (الفطريات الاقترانية)', B => {
  const R = rng(17), TOP = -1.0, HY = 0xf4f4ee;
  const sb = B.part('substrate', 'الخبز (مصدر الغذاء)', 'يعيش عفن الخبز رمّياً على الخبز وبعض الأطعمة؛ يفرز إنزيمات هاضمة ثم يمتص الغذاء المهضوم.', [0, -1, 0], 0.4);
  box(sb, 4.8, 0.6, 1.6, 0x8a5a26, [0, TOP - 0.3, 0], null, { r: 0.9, ei: 0.08 }); box(sb, 4.84, 0.06, 1.64, 0x5a3410, [0, TOP - 0.02, 0], null, { r: 0.9, ei: 0.1 });
  const nodes = [-2.0, -1.1, -0.2, 0.6];
  const sl = B.part('stolons', 'الساق الهوائية (Stolon)', 'نوع من الهيفات ينتشر أفقياً على سطح الطعام ويصل بين العقد التي تنمو منها أشباه الجذور وحوامل الأبواغ.', [0, 0.3, 1], 0.5);
  for (let i = 0; i < nodes.length - 1; i++) { const a = nodes[i], b = nodes[i + 1]; tube(sl, [[a, TOP, 0], [a + (b - a) * 0.5, TOP + 0.42, 0.05], [b, TOP, 0]], 0.03, HY, { ei: 0.3 }, 24); }
  const rh = B.part('rhizoids', 'أشباه الجذور (Rhizoid)', 'خيوط تخترق الطعام وتمتص منه الغذاء، ومن وظائفها تكوين الغزل الفطري وإنتاج إنزيمات هاضمة.', [0, -1, 0.5], 0.6);
  nodes.forEach(x => { for (let k = 0; k < 4; k++) { const dx = (k - 1.5) * 0.12; tube(rh, [[x, TOP, 0], [x + dx, TOP - 0.2, (R() - 0.5) * 0.2], [x + dx * 2 + (R() - 0.5) * 0.1, TOP - 0.42 - R() * 0.08, (R() - 0.5) * 0.3]], 0.016, HY, { ei: 0.35 }, 12); } });
  const sp = B.part('sporangiophores', 'حوامل الأبواغ', 'هيفات خاصة منتصبة تنمو من العقد، يبدأ التكاثر اللاجنسي عندما تتكون حافظة الأبواغ عند نهايتها.', [0, 1, 0.3], 0.5);
  const ps = B.part('sporangia', 'حافظة الأبواغ والأبواغ (n)', 'تركيب كيسي في قمة حامل الأبواغ يحوي آلاف الأبواغ الأحادية العدد الكروموسومي (n)، ويحميها ويمنع جفافها قبل أن تنضج؛ ثم تنتقل الأبواغ بالرياح وتنتج خيوطاً فطرية جديدة عند توافر الظروف الملائمة.', [0, 1, 0], 0.7);
  let top = null, mid = null;
  [[-1.1, [-0.22, 0, 0.22], [1.25, 1.6, 1.35]], [-0.2, [-0.18, 0.18], [1.45, 1.2]], [0.6, [0], [1.1]]].forEach(n => n[1].forEach((dx, j) => {
    const h = n[2][j], x = n[0] + dx, y = TOP + h;
    tube(sp, [[n[0], TOP, 0], [n[0] + dx * 0.3, TOP + h * 0.3, 0], [x, y, (j - 1) * 0.08]], 0.022, HY, { ei: 0.3 }, 16);
    sph(ps, 0.16, 0x23232e, [x, y + 0.12, (j - 1) * 0.08], null, { r: 0.4, ei: 0.25 });
    if (!top || y > top[1]) top = [x, y + 0.12, 0]; if (n[0] === -0.2 && j === 0) mid = [x, y * 0.5 + TOP * 0.5, 0];
  }));
  const spores = [];
  for (let i = 0; i < 14; i++) { const s = sph(ps, 0.025, 0x55556a, [0, 0, 0], null, { ei: 0.4 }); s.userData.q = [R() * PI * 2, R(), 0.3 + R() * 0.5]; spores.push(s); }
  /* عدسة التكاثر الجنسي */
  const ma = B.part('mating', 'التكاثر الجنسي: خيطان تزاوجيان (+) و(−)', 'عندما تصبح الظروف قاسية يلتحم خيط تزاوجي موجب وآخر سالب (لا ذكر ولا أنثى)، وينتج كل منهما خلية مشيجية تحوي نواة أحادية (n) تندمجان لتكوّنا الزيجوت.', [1, 1, 0.2], 0.5);
  const CX = 1.7, CY = 0.85;
  add(ma, new THREE.CircleGeometry(0.75, 40), mat(0x16283c, { op: 0.6, side: THREE.DoubleSide, ei: 0.2, flat: true }), [CX, CY, -0.05]);
  tor(ma, 0.75, 0.022, 0xe6edf5, [CX, CY, 0], null, { ei: 0.6 });
  tube(ma, [[1.05, 1.05, 0], [1.3, 1.22, 0], [1.55, 1.2, 0]], 0.035, 0x5a9cff, { ei: 0.4 }, 16); sph(ma, 0.1, 0x3d7be0, [1.62, 1.2, 0], null, { ei: 0.4 });
  tube(ma, [[2.35, 1.05, 0], [2.1, 1.22, 0], [1.85, 1.2, 0]], 0.035, 0xff7aa8, { ei: 0.4 }, 16); sph(ma, 0.1, 0xd0457a, [1.78, 1.2, 0], null, { ei: 0.4 });
  arrow3(ma, [1.68, 1.05, 0], [1.5, 0.72, 0], 0xffc233, 0.018);
  const zy = B.part('zygospore', 'البوغ الجنسي (2n)', 'يكوّن الزيجوت (اللاقحة 2n) جداراً سميكاً ويصبح بوغاً جنسياً في حالة سبات لعدة أشهر حتى تتحسن الظروف، فينبت وينقسم انقساماً منصفاً منتجاً حامل أبواغ يحوي أبواغاً أحادية؛ وتعطي هذه العملية تنوعاً وراثياً.', [1, 0, 0.5], 0.5);
  sph(zy, 0.17, 0x2a1f1a, [1.45, 0.52, 0], null, { r: 0.5, ei: 0.2 });
  for (let i = 0; i < 18; i++) { const a = R() * PI * 2, b = Math.acos(2 * R() - 1); sph(zy, 0.035, 0x4a3a30, [1.45 + 0.17 * Math.sin(b) * Math.cos(a), 0.52 + 0.17 * Math.cos(b), 0.17 * Math.sin(b) * Math.sin(a)]); }
  ma.add(tagLabel('+', { pos: [1.15, 1.42, 0.3], w: 0.36, bg: 'rgba(40,90,190,0.95)' }));
  ma.add(tagLabel('−', { pos: [2.25, 1.42, 0.3], w: 0.36, bg: 'rgba(180,50,110,0.95)' }));
  ma.add(tagLabel('خلايا مشيجية (n)', { pos: [CX, 1.82, 0.3], w: 1.15, bg: 'rgba(20,40,70,0.92)' }));
  B.root.add(tagLabel('تكاثر جنسي (ظروف قاسية)', { pos: [CX, 2.14, 0.3], w: 1.5, bg: 'rgba(130,40,90,0.92)' }));
  zy.add(tagLabel('بوغ جنسي (2n)', { pos: [2.05, 0.5, 0.3], w: 0.9, bg: 'rgba(60,40,30,0.92)' }));
  B.root.add(tagLabel('تكاثر لاجنسي', { pos: [-1.1, 1.25, 0.4], w: 1.0, bg: 'rgba(30,90,60,0.92)' }));
  calloutS(ps, 'حافظة الأبواغ', top, [-2.05, 0.72, 0.5], { w: 1.0 });
  calloutS(ps, 'أبواغ (n)', [-0.38, 0.55, 0.1], [0.25, 1.25, 0.5], { w: 0.72 });
  calloutS(sp, 'حامل الأبواغ', mid, [0.8, -0.22, 0.5], { w: 0.95 });
  calloutS(sl, 'ساق هوائية', [-1.55, TOP + 0.21, 0.05], [-2.0, -0.18, 0.5], { w: 0.9 });
  calloutS(rh, 'أشباه الجذور', [-1.1, TOP - 0.38, 0.15], [-1.55, -1.95, 0.5], { w: 1.0 });
  labelsOnTop(B);
  B.upd = t => spores.forEach(s => { const q = s.userData.q, f = (t * 0.2 + q[1]) % 1; s.position.set(-0.38 + Math.cos(q[0]) * f * q[2], 0.55 + f * 0.5, Math.sin(q[0]) * f * q[2]); s.visible = f < 0.92; });
});

/* 5-2 الأشنات (الشكل ٥-١١) */
def('lichen', 'الأشنات (فطر + طحلب)', B => {
  const R = rng(31), W = 3.0, D = 1.5, X0 = -0.1, FH = 0x5a5030;
  const uc = B.part('upper', 'خيوط فطرية متراصة (الطبقة العليا)', 'توفر الفطريات شبكة كثيفة من الخيوط الفطرية تحمي الطحالب الخضراء الموجودة بين طبقاتها، وتمتص الماء والأملاح اللازمة للبناء الضوئي.', [0, 1, 0], 0.5);
  box(uc, W, 0.3, D, FH, [X0, 0.9, 0], null, { ei: 0.15 });
  for (let i = 0; i < 9; i++) sph(uc, 0.32, 0x4a4a26, [X0 - W / 2 + 0.25 + i * 0.32, 1.05, (R() - 0.5) * (D - 0.4)], [1, 0.32, 1.3], { ei: 0.18 });
  const al = B.part('algae', 'طبقات من طحالب خضراء وبكتيريا خضراء مزرقة', 'تقوم الطحالب الخضراء أو البكتيريا الخضراء المزرقة بالبناء الضوئي لتزود الفطر بالغذاء، وتحصل منه على الماء والأملاح.', [0, 0.3, 1], 0.6);
  box(al, W, 0.36, D, 0x1f5a1f, [X0, 0.57, 0], null, { op: 0.2, ei: 0.2 });
  for (let i = 0; i < 70; i++) sph(al, 0.075, i % 5 ? 0x1f9a3a : 0x1f8a9a, [X0 + (R() - 0.5) * (W - 0.15), 0.57 + (R() - 0.5) * 0.24, (R() - 0.5) * (D - 0.15)], null, { ei: 0.35 });
  const md = B.part('medulla', 'خيوط فطرية مفككة', 'شبكة فضفاضة من الخيوط الفطرية تحتفظ بالماء والهواء وتنقل المواد بين الطبقات.', [1, 0, 0.4], 0.6);
  box(md, W, 0.55, D, 0x6a6a50, [X0, 0.1, 0], null, { op: 0.1 });
  for (let i = 0; i < 34; i++) { const p = () => [X0 + (R() - 0.5) * W, 0.1 + (R() - 0.5) * 0.45, (R() - 0.5) * D]; tube(md, [p(), p(), p()], 0.02, 0xf2ecd8, { ei: 0.3 }, 16); }
  const lw = B.part('lower', 'خيوط فطرية سفلى تثبّت الأشنة', 'طبقة فطرية سفلى تثبّت الأشنة على الصخور أو لحاء الأشجار أو أرض الغابات بخيوط دقيقة.', [0, -1, 0], 0.5);
  box(lw, W, 0.16, D, 0x3a3426, [X0, -0.25, 0], null, { ei: 0.15 });
  for (let i = 0; i < 14; i++) { const x = X0 + (R() - 0.5) * (W - 0.2), z = (R() - 0.5) * (D - 0.2); tube(lw, [[x, -0.33, z], [x + 0.05, -0.5, z], [x + (R() - 0.5) * 0.2, -0.66, z]], 0.022, 0x4a3e2c, null, 12); }
  const rk = B.part('rock', 'الصخر أو لحاء الشجر', 'تنمو الأشنات على الصخور ولحاء الأشجار وأرض الغابات وفي البيئات القطبية، وتنمو ببطء بمعدل 1 cm سنوياً.', [0, -1, -0.3], 0.3);
  box(rk, W + 0.4, 0.28, D + 0.3, 0x30363e, [X0, -0.82, 0], null, { r: 0.85, ei: 0.1 });
  /* عدسة مكبّرة */
  const zm = B.part('zoom', 'خيط فطري يحيط بخلايا الطحلب (مكبّرة)', 'تلتف الخيوط الفطرية حول خلايا الطحلب؛ فالفطر يوفر الماء والأملاح والحماية، والطحلب يوفر الغذاء بالبناء الضوئي: علاقة تبادل منفعة (تقايض) يستفيد منها الطرفان.', [1, 0.3, 0.3], 0.5);
  const ZX = 2.1, ZY = 0.35;
  add(zm, new THREE.CircleGeometry(0.55, 40), mat(0x16283c, { op: 0.6, side: THREE.DoubleSide, ei: 0.2, flat: true }), [ZX, ZY, -0.05]);
  tor(zm, 0.55, 0.02, 0xe6edf5, [ZX, ZY, 0], null, { ei: 0.6 });
  [[-0.2, 0.12], [0.18, 0.18], [0.02, -0.16], [0.26, -0.14]].forEach(p => sph(zm, 0.12, 0x1f9a3a, [ZX + p[0], ZY + p[1], 0.02], null, { ei: 0.35 }));
  tube(zm, [[ZX - 0.45, ZY - 0.05, 0.05], [ZX - 0.2, ZY - 0.02, 0.12], [ZX, ZY + 0.02, 0.1], [ZX + 0.2, ZY + 0.02, 0.12], [ZX + 0.45, ZY + 0.06, 0.05]], 0.028, 0xf2ecd8, { ei: 0.35 }, 30);
  tube(zm, [[ZX - 0.35, ZY + 0.32, 0.05], [ZX - 0.1, ZY + 0.25, 0.12], [ZX + 0.05, ZY - 0.05, 0.14], [ZX + 0.12, ZY - 0.32, 0.06]], 0.024, 0xf2ecd8, { ei: 0.35 }, 30);
  link(zm, [X0 + W / 2 - 0.05, 0.57, D / 2], [ZX - 0.5, ZY + 0.15, 0], 0.008, 0xe6edf5, { ei: 0.6, op: 0.8 });
  zm.add(tagLabel('طحلب', { pos: [ZX - 0.27, ZY - 0.78, 0.3], w: 0.55, bg: 'rgba(20,110,50,0.92)' }));
  zm.add(tagLabel('خيط فطري', { pos: [ZX + 0.35, ZY - 0.78, 0.3], w: 0.7, bg: 'rgba(110,90,40,0.92)' }));
  zm.add(tagLabel('الطحلب: غذاء للفطر', { pos: [ZX, ZY + 1.08, 0.3], w: 1.2, bg: 'rgba(20,110,50,0.92)' }));
  zm.add(tagLabel('الفطر: ماء وأملاح', { pos: [ZX, ZY + 0.78, 0.3], w: 1.2, bg: 'rgba(110,90,40,0.92)' }));
  B.root.add(tagLabel('الأشنات: علاقة تبادل منفعة', { pos: [X0 - 0.3, 1.62, 0.4], w: 1.7, bg: 'rgba(40,70,40,0.92)' }));
  const LX = -2.45;
  calloutS(uc, 'خيوط فطرية', [X0 - W / 2 + 0.1, 0.92, D / 2], [LX, 1.05, 0.5], { w: 0.85 });
  calloutS(al, 'طحالب وبكتيريا خضراء مزرقة', [X0 - W / 2 + 0.1, 0.57, D / 2], [LX, 0.6, 0.5], { w: 1.6 });
  calloutS(md, 'خيوط فطرية مفككة', [X0 - W / 2 + 0.1, 0.1, D / 2], [LX, 0.15, 0.5], { w: 1.15 });
  calloutS(lw, 'تثبيت على الصخر', [X0 - W / 2 + 0.1, -0.3, D / 2], [LX, -0.35, 0.5], { w: 1.1 });
  labelsOnTop(B);
});

/* 5-2 مقارنة شعب الفطريات الأربع (الجدول ٥-١) */
def('fungi_phyla', 'شعب الفطريات الأربع الرئيسة', B => {
  const R = rng(12), X = [-2.1, -0.7, 0.7, 2.1], PY = -1.35;
  const plinth = (g, x, col) => cyl(g, 0.55, 0.6, 0.12, col, [x, PY, 0], null, { op: 0.9, ei: 0.3 });
  const tags = (g, x, name, cnt, feat, bg) => { g.add(tagLabel(cnt, { pos: [x, 1.15, 0.3], w: 0.95, bg: bg })); g.add(tagLabel(name, { pos: [x, -1.74, 0.4], w: 1.15, bg: bg })); g.add(tagLabel(feat, { pos: [x, -2.16, 0.4], w: 1.3, bg: 'rgba(15,30,50,0.88)' })); };
  const ch = B.part('chytrids', 'الفطريات اللزجة المختلطة (Chytridiomycota)', '+1300 نوع؛ وحيدة الخلية وأغلبها يعيش في الماء (مثل عفن الماء Allomyces)، بعضها رمّي وبعضها طفيلي، وتتميز بإنتاج أبواغ سوطية؛ لذا صُنّفت سابقاً ضمن الطلائعيات حتى أظهر تشابه DNA والبروتينات قربها من الفطريات.', [-1, 0, 0.3], 0.6);
  plinth(ch, X[0], 0x1f6fb0);
  sph(ch, 0.62, 0x4aa3ff, [X[0], -0.4, 0], null, { op: 0.15, ei: 0.3 });
  sph(ch, 0.3, 0xd9b36a, [X[0], -0.45, 0], null, { op: 0.75, ei: 0.25 });
  for (let k = 0; k < 4; k++) tube(ch, [[X[0] + (k - 1.5) * 0.08, -0.72, 0], [X[0] + (k - 1.5) * 0.18, -0.95, 0.05], [X[0] + (k - 1.5) * 0.25, -1.22, 0]], 0.012, 0xe9dcc0, null, 10);
  const zs = [];
  [[-0.38, 0.1], [0.35, 0.05], [0.05, 0.35]].forEach((p, i) => { const g = new THREE.Group(); ch.add(g); g.position.set(X[0] + p[0], -0.2 + p[1], 0.1); sph(g, 0.06, 0xffe08a, [0, 0, 0], null, { ei: 0.5 }); tube(g, [[0, -0.05, 0], [0.04, -0.15, 0], [-0.03, -0.25, 0]], 0.008, 0xffe08a, { ei: 0.5 }, 10); zs.push(g); });
  tags(ch, X[0], 'اللزجة المختلطة', '+1300 نوع', 'أبواغ سوطية', 'rgba(25,90,160,0.92)');
  const zy = B.part('zygomycota', 'الفطريات الاقترانية (Zygomycota)', '800 نوع؛ عديدة الخلايا، يعيش معظمها على اليابسة، ويكوّن العديد منها علاقات تكافلية مع النباتات، وتتكاثر جنسياً بتكوين أبواغ جنسية ولاجنسياً بأبواغ داخل حافظة الأبواغ، ومثالها عفن الخبز.', [-0.4, 0, 0.6], 0.6);
  plinth(zy, X[1], 0x6a6a7a);
  tube(zy, [[X[1] - 0.45, PY + 0.08, 0], [X[1] - 0.2, PY + 0.3, 0], [X[1] + 0.05, PY + 0.08, 0]], 0.022, 0xf4f4ee, null, 16);
  [[-0.15, 1.15], [0.05, 1.45], [0.25, 1.2]].forEach(q => { cyl(zy, 0.018, 0.018, q[1], 0xf4f4ee, [X[1] + q[0], PY + 0.06 + q[1] / 2, 0]); sph(zy, 0.13, 0x23232e, [X[1] + q[0], PY + 0.06 + q[1] + 0.1, 0], null, { ei: 0.25 }); });
  sph(zy, 0.12, 0x2a1f1a, [X[1] + 0.35, PY + 0.2, 0.15], null, { ei: 0.2 });
  tags(zy, X[1], 'الاقترانية', '800 نوع', 'حافظة أبواغ • بوغ جنسي', 'rgba(80,80,100,0.92)');
  const as = B.part('ascomycota', 'الفطريات الكيسية (Ascomycota)', 'أكبر الشعب (+60,000 نوع)؛ معظمها عديدة الخلايا وبعضها وحيد الخلية كالخميرة. تتكاثر لاجنسياً بأبواغ كونيدية خارج حامل الكونيديا (كالأسبرجلس)، وجنسياً بتكوين الكيس الثمري الذي ينتج 8 أبواغ كيسية داخل كل كيس.', [0.4, 0, 0.6], 0.6);
  plinth(as, X[2], 0xb07a1a);
  caps(as, 0.16, 0.9, 0xf0d58a, [X[2] - 0.18, -0.55, 0], null, { op: 0.45, ei: 0.25 });
  for (let k = 0; k < 8; k++) sph(as, 0.07, 0x7a3fb0, [X[2] - 0.18, -0.98 + k * 0.125, 0.02], [1, 0.8, 1], { ei: 0.4 });
  cyl(as, 0.02, 0.02, 1.1, 0xf4f4ee, [X[2] + 0.3, PY + 0.61, 0]); sph(as, 0.07, 0xf4f4ee, [X[2] + 0.3, PY + 1.18, 0]);
  for (let k = 0; k < 5; k++) { sph(as, 0.045, 0x3a7a3a, [X[2] + 0.3 - 0.08, PY + 1.26 + k * 0.08, 0], null, { ei: 0.35 }); sph(as, 0.045, 0x3a7a3a, [X[2] + 0.3 + 0.08, PY + 1.26 + k * 0.08, 0], null, { ei: 0.35 }); }
  tags(as, X[2], 'الكيسية', '+60,000 نوع', '8 أبواغ كيسية في الكيس', 'rgba(150,100,20,0.92)');
  const bs = B.part('basidiomycota', 'الفطريات الدعامية (Basidiomycota)', '25,000 نوع؛ معظمها عديدة الخلايا ويعيش أغلبها على اليابسة، رمّية أو تطفلية أو تكافلية، ونادراً ما تتكاثر لاجنسياً. تنتج الثمرة الدعامية (كالمشروم) وعلى خياشيمها دعامات تحمل كل منها 4 أبواغ دعامية، وهي محللات الخشب الرئيسة.', [1, 0, 0.3], 0.6);
  plinth(bs, X[3], 0x7a4520);
  cyl(bs, 0.08, 0.11, 0.75, 0xc2a77c, [X[3] - 0.15, PY + 0.43, 0], null, { ei: 0.15 });
  add(bs, new THREE.SphereGeometry(0.42, 28, 14, 0, PI * 2, 0, PI / 2), mat(0x4a2410, { side: THREE.DoubleSide, ei: 0.18 }), [X[3] - 0.15, PY + 0.8, 0], null, [1, 0.6, 1]);
  add(bs, new THREE.CircleGeometry(0.41, 28), mat(0x9a5f45, { side: THREE.DoubleSide }), [X[3] - 0.15, PY + 0.795, 0], [PI / 2, 0, 0]);
  caps(bs, 0.07, 0.25, 0xe8c9a8, [X[3] + 0.18, 0.05, 0.1], null, { ei: 0.3 });
  for (let j = 0; j < 4; j++) { const dx = (j - 1.5) * 0.07; link(bs, [X[3] + 0.18 + dx * 0.4, 0.23, 0.1], [X[3] + 0.18 + dx, 0.36, 0.1], 0.008, 0xe8c9a8); sph(bs, 0.04, 0x3a1f12, [X[3] + 0.18 + dx, 0.41, 0.1], [1, 1.3, 1], { ei: 0.3 }); }
  tags(bs, X[3], 'الدعامية', '25,000 نوع', '4 أبواغ دعامية', 'rgba(122,69,32,0.92)');
  labelsOnTop(B);
  B.upd = t => zs.forEach((g, i) => { g.position.x = X[0] + Math.sin(t * 1.3 + i * 2.1) * 0.38; g.position.y = -0.3 + Math.cos(t * 1.1 + i * 1.7) * 0.25; g.rotation.z = Math.sin(t * 2 + i) * 0.6; });
});

/* 5-2 الفطريات الجذرية (الشكل ٥-١٢) */
def('mycorrhizae', 'الفطريات الجذرية', B => {
  const R = rng(27), GY = 0.85, ROOT = 0x7a5232, HY = 0xf2ecdc;
  const so = B.part('soil', 'التربة', 'تعيش الفطريات الجذرية مع جذور أكثر من 80% وربما 90% من النباتات، وهي مهمة في البيئات الطبيعية وتزيد المحصول الزراعي للذرة والجزر والبطاطا والطماطم والفراولة.', [0, -1, -0.4], 0.3);
  box(so, 4.8, 2.7, 1.6, 0x2a1608, [0, GY - 1.35, 0], null, { op: 0.07, ei: 0.1 });
  box(so, 4.84, 0.05, 1.64, 0x3d6b2a, [0, GY, 0], null, { op: 0.35, ei: 0.15 });
  const pl = B.part('plant', 'جذور النبات', 'تحصل النباتات المرتبطة بالفطريات الجذرية على ماء ومعادن أكثر، فتكون صحية ونشطة أكثر من غيرها؛ وبعضها لا يعيش دون شريك، فبذور الأوركيدا لا تنبت ما لم يزودها فطر تكافلي بالكربوهيدرات.', [-1, 0, 0.3], 0.5);
  const PX = -0.7;
  cyl(pl, 0.07, 0.1, 1.15, 0x3f7a2a, [PX, GY + 0.58, 0], null, { ei: 0.2 });
  [[-0.35, 1.45, 0.6], [0.35, 1.65, -0.6], [-0.28, 1.95, 0.5], [0.22, 2.05, -0.5]].forEach(q => { const m = sph(pl, 0.2, 0x1f6a24, [PX + q[0], GY + q[1] - GY + 0.0, 0], [1.6, 0.45, 0.9], { ei: 0.2 }); m.rotation.z = q[2]; });
  const tips = [];
  const branch = (p, a, len, d) => { const q = [p[0] + Math.sin(a) * len, p[1] - Math.cos(a) * len, p[2] + (R() - 0.5) * 0.2]; tube(pl, [p, [(p[0] + q[0]) / 2 + (R() - 0.5) * 0.1, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], q], 0.07 - d * 0.018, ROOT, { ei: 0.15 }, 16); if (d < 3) { branch(q, a - 0.45 - R() * 0.2, len * 0.72, d + 1); branch(q, a + 0.45 + R() * 0.2, len * 0.72, d + 1); } else tips.push(q); };
  branch([PX, GY, 0], 0, 0.6, 0);
  const fu = B.part('fungus', 'غزل الفطر الجذري (سكليروديرما)', 'يغطي غزل فطر سكليروديرما جذور شجرة يوكاليبتوس ويزيد مساحة السطح الذي يمتص الماء والغذاء، ويمتص المعادن المختلفة ويزيد تركيزها من أجل النبات.', [1, -0.4, 0.5], 0.6);
  tips.forEach(q => { sph(fu, 0.075, HY, q, null, { op: 0.55, ei: 0.3 }); for (let k = 0; k < 4; k++) { const a = R() * PI * 2, l = 0.25 + R() * 0.3; tube(fu, [q, [q[0] + Math.cos(a) * l * 0.5, q[1] + Math.sin(a) * l * 0.4, q[2] + (R() - 0.5) * 0.2], [q[0] + Math.cos(a) * l, q[1] + Math.sin(a) * l * 0.6 - 0.05, q[2] + (R() - 0.5) * 0.3]], 0.012, HY, { ei: 0.35 }, 10); } });
  for (let i = 0; i < 6; i++) { const a = tips[(i * 3) % tips.length], b = tips[(i * 3 + 2) % tips.length]; tube(fu, [a, [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 0.15, 0.1], b], 0.012, HY, { ei: 0.35 }, 16); }
  const fb = B.part('fruit', 'الجسم الثمري للفطر', 'يظهر الجسم الثمري لفطر سكليروديرما فوق سطح التربة متصلاً بالغزل الفطري الممتد حول الجذور.', [1, 1, 0], 0.4);
  sph(fb, 0.28, 0xb59a5a, [1.6, GY + 0.2, 0], [1, 0.75, 1], { ei: 0.2 });
  const tt = tips.reduce((m, q) => q[0] > m[0] ? q : m, tips[0]);
  tube(fb, [[1.6, GY, 0], [1.5, GY - 0.6, 0.05], tt], 0.015, HY, { ei: 0.35 }, 16);
  const ex = B.part('exchange', 'تبادل المنفعة', 'تحصل الفطريات من النبات على الكربوهيدرات والأحماض الأمينية، ويحصل النبات من الفطريات على الماء والمعادن: علاقة تكافلية يستفيد منها الطرفان.', [1, 0, 0.6], 0.4);
  arrow3(ex, [tt[0] + 0.75, tt[1] - 0.25, 0.3], [tt[0] + 0.12, tt[1] - 0.05, 0.3], 0x4aa3ff, 0.022);
  arrow3(ex, [tt[0] + 0.12, tt[1] + 0.25, 0.3], [tt[0] + 0.75, tt[1] + 0.45, 0.3], 0xffa040, 0.022);
  ex.add(tagLabel('الفطر يعطي: ماء ومعادن', { pos: [1.75, tt[1] - 0.55, 0.5], w: 1.4, bg: 'rgba(25,90,160,0.92)' }));
  ex.add(tagLabel('النبات يعطي: كربوهيدرات', { pos: [1.75, tt[1] + 0.75, 0.5], w: 1.4, bg: 'rgba(170,90,10,0.92)' }));
  calloutS(pl, 'جذر النبات', [PX + 0.02, GY - 0.35, 0.1], [-1.95, GY - 0.35, 0.5], { w: 0.85 });
  const tl = tips.reduce((m, q) => q[0] < m[0] ? q : m, tips[0]);
  calloutS(fu, 'خيوط الفطر الجذري', tl, [-1.75, -1.75, 0.5], { w: 1.2 });
  calloutS(fb, 'الجسم الثمري', [1.6, GY + 0.42, 0.1], [1.6, GY + 0.95, 0.5], { w: 0.85 });
  B.root.add(tagLabel('الفطريات الجذرية: تبادل منفعة', { pos: [0.75, 2.45, 0.4], w: 1.75, bg: 'rgba(40,70,40,0.92)' }));
  labelsOnTop(B);
});

/* مراجعة الفصل ٥: الحلقات المخفية (الشكل ٥-١٠) */
def('fairy_ring', 'الحلقة المخفية (Fairy Ring)', B => {
  const R = rng(5), RR = 1.6, GY = 0, HY = 0xf2ecdc;
  const gr = B.part('grass', 'سطح العشب', 'تظهر الحلقة فوق سطح الأرض دائرةً من المشروم، وكثيراً ما يكون العشب داخلها أقل نمواً لأن الغذاء في المركز استُنفد.', [0, 1, -0.3], 0.3);
  cyl(gr, 2.2, 2.2, 0.06, 0x1f4a14, [0, GY, 0], null, { ei: 0.15 });
  cyl(gr, 1.25, 1.25, 0.065, 0x4a3a10, [0, GY + 0.002, 0], null, { op: 0.75, ei: 0.15 });
  add(gr, new THREE.RingGeometry(1.4, 1.85, 48), mat(0x157a15, { side: THREE.DoubleSide, ei: 0.25 }), [0, GY + 0.035, 0], [-PI / 2, 0, 0]);
  const so = B.part('soil', 'التربة', 'تحت سطح الأرض يمتد الغزل الفطري نحو مناطق جديدة تتوافر فيها تربة خصبة.', [0, -1, 0], 0.4);
  cyl(so, 2.2, 2.2, 0.85, 0x2a1608, [0, GY - 0.46, 0], null, { op: 0.3, ei: 0.1 });
  const my = B.part('mycelium', 'الغزل الفطري تحت الأرض', 'يبدأ الغزل الفطري من نقطة (بوغ) في المركز ويستهلك الغذاء حولها، ثم تنمو خيوطه الفطرية خارجياً في جميع الاتجاهات نحو تربة خصبة؛ فتشترك الأجسام الثمرية جميعاً في الخيوط نفسها تحت سطح الأرض.', [0, -1, 0.5], 0.5);
  for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2 + R() * 0.2, y = GY - 0.15 - R() * 0.5; tube(my, [[Math.cos(a) * 0.3, y, Math.sin(a) * 0.3], [Math.cos(a + 0.1) * 1.0, y - 0.05, Math.sin(a + 0.1) * 1.0], [Math.cos(a) * RR, y + 0.05, Math.sin(a) * RR], [Math.cos(a - 0.05) * (RR + 0.4), y, Math.sin(a - 0.05) * (RR + 0.4)]], i % 2 ? 0.02 : 0.03, HY, { ei: 0.3, op: i % 3 ? 1 : 0.6 }, 24); }
  sph(my, 0.12, 0xffd27a, [0, GY - 0.35, 0], null, { ei: 0.5 });
  const fr = B.part('fruit', 'الأجسام الثمرية (المشروم)', 'ما يظهر في الحلقة أنه مشروم هو الجسم الثمري لفطر Marasmius oreades؛ ينتجه الغزل الفطري عند حافته الخارجية حيث الغذاء وفير، فتظهر الأجسام الثمرية على شكل خاتم.', [0, 1, 0], 0.5);
  for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2 + R() * 0.15, r = RR + (R() - 0.5) * 0.15, h = 0.22 + R() * 0.1, x = Math.cos(a) * r, z = Math.sin(a) * r; cyl(fr, 0.035, 0.045, h, 0xe0c9a0, [x, GY + h / 2, z], null, { ei: 0.15 }); add(fr, new THREE.SphereGeometry(0.15, 16, 8, 0, PI * 2, 0, PI / 2), mat(0xc79a5a, { side: THREE.DoubleSide, ei: 0.2 }), [x, GY + h, z], null, [1, 0.6, 1]); }
  const ar = B.part('growth', 'اتجاه نمو الغزل الفطري', 'يمتد الغزل الفطري شعاعياً للخارج كل عام فيزداد قطر الحلقة تدريجياً.', [1, 0, 0.5], 0.3);
  [0.6, 2.2, 4.0].forEach(a => arrow3(ar, [Math.cos(a) * 1.75, GY - 0.25, Math.sin(a) * 1.75], [Math.cos(a) * 2.35, GY - 0.25, Math.sin(a) * 2.35], 0xffc233, 0.022));
  calloutS(fr, 'أجسام ثمرية على محيط الحلقة', [Math.cos(PI * 0.55) * RR, GY + 0.3, Math.sin(PI * 0.55) * RR], [-1.55, 0.95, 1.6], { w: 1.7 });
  calloutS(my, 'غزل فطري ممتد تحت الأرض', [Math.cos(PI * 0.3) * 1.2, GY - 0.3, Math.sin(PI * 0.3) * 1.2], [1.65, -1.25, 1.0], { w: 1.55 });
  calloutS(my, 'المركز: غذاء مستنفد', [0, GY - 0.35, 0], [-1.6, -1.25, 1.0], { w: 1.25 });
  ar.add(tagLabel('اتجاه النمو', { pos: [2.45, 0.3, 0.9], w: 0.8, bg: 'rgba(130,90,0,0.92)' }));
  B.root.add(tagLabel('الحلقة المخفية: غزل فطري واحد', { pos: [0, 1.75, 0.6], w: 1.9, bg: 'rgba(40,70,40,0.92)' }));
  labelsOnTop(B);
});

/* مراجعة الفصل ٥: دورة حياة الفطر الدعامي (الاختبار المقنن س2) */
def('basidio_cycle', 'دورة حياة الفطر الدعامي', B => {
  const P = { spo: [-2.3, 0.95], hyp: [-2.3, -0.95], fus: [0, -1.4], myc: [2.3, -0.9], bas: [2.3, 1.0], mei: [0, 1.45] };
  const N1 = 0x4aa3ff, NN = 0xb06aff, N2 = 0xff5d73, HY = 0xf2ecdc;
  const tag = (g, t, x, y, bg, w) => g.add(tagLabel(t, { pos: [x, y, 0.4], w: w || 1.5, bg: bg }));
  const BN1 = 'rgba(25,90,160,0.92)', BNN = 'rgba(100,45,160,0.92)', BN2 = 'rgba(160,35,50,0.92)';
  const sp = B.part('spores', 'الأبواغ الدعامية (n)', 'تنتقل الأبواغ الدعامية الأحادية (n) عن طريق الماء والهواء والحيوانات إلى أماكن أخرى، وتنبت عند توافر الظروف الملائمة لتكوّن خيوطاً فطرية.', [-1, 1, 0.3], 0.5);
  [[-0.25, 0.1], [0.05, 0.22], [0.28, 0.0], [-0.05, -0.15], [0.3, -0.25]].forEach(q => sph(sp, 0.08, 0x3a1f12, [P.spo[0] + q[0], P.spo[1] + q[1], 0.1], [1, 1.3, 1], { ei: 0.3 }));
  tag(sp, 'أبواغ دعامية (n)', P.spo[0], P.spo[1] + 0.62, BN1, 1.15);
  const hy = B.part('hyphae', 'خيوط فطرية (+) و(−)', 'ينبت كل بوغ ليكوّن خيطاً فطرياً أحادي النواة؛ ويوجد نوعان متوافقان من الخيوط: موجب (+) وسالب (−).', [-1, -1, 0.3], 0.5);
  tube(hy, [[P.hyp[0] - 0.5, P.hyp[1] + 0.25, 0], [P.hyp[0] - 0.15, P.hyp[1] + 0.05, 0], [P.hyp[0] + 0.3, P.hyp[1] + 0.12, 0]], 0.035, 0x5a9cff, { ei: 0.4 }, 16);
  tube(hy, [[P.hyp[0] - 0.5, P.hyp[1] - 0.25, 0], [P.hyp[0] - 0.15, P.hyp[1] - 0.12, 0], [P.hyp[0] + 0.3, P.hyp[1] - 0.15, 0]], 0.035, 0xff7aa8, { ei: 0.4 }, 16);
  tag(hy, 'خيوط فطرية (+) و(−)', P.hyp[0], P.hyp[1] - 0.6, BN1, 1.35);
  const fu = B.part('fusion', 'اتحاد الخيوط الفطرية (التزاوج)', 'يحدث التزاوج عند اتحاد خيطين فطريين متوافقين (+) و(−)، فتتكون خلايا تحمل نواتين (n+n)؛ وتظل الفطريات الدعامية تحمل نواتين في معظم مراحل دورة حياتها.', [0, -1, 0.3], 0.5);
  tube(fu, [[P.fus[0] - 0.55, P.fus[1] + 0.15, 0], [P.fus[0] - 0.2, P.fus[1] + 0.05, 0], [P.fus[0], P.fus[1], 0]], 0.035, 0x5a9cff, { ei: 0.4 }, 16);
  tube(fu, [[P.fus[0] + 0.55, P.fus[1] + 0.15, 0], [P.fus[0] + 0.2, P.fus[1] + 0.05, 0], [P.fus[0], P.fus[1], 0]], 0.035, 0xff7aa8, { ei: 0.4 }, 16);
  sph(fu, 0.1, NN, [P.fus[0], P.fus[1], 0.02], null, { ei: 0.45 });
  tag(fu, 'اتحاد الخيوط الفطرية (التزاوج)', P.fus[0], P.fus[1] - 0.45, BNN, 1.75);
  const my = B.part('mycelium', 'الغزل الفطري (n+n) والثمرة الدعامية', 'يتكاثر الغزل الفطري ثنائي النواة جنسياً بصورة دورية لينتج الثمرة الدعامية (المشروم) التي تنمو سريعاً — وربما خلال ساعات — نتيجة كبر حجم الخلايا لا انقسامها.', [1, -1, 0.3], 0.5);
  for (let k = 0; k < 6; k++) { const a = -PI * 0.1 - k * PI * 0.16; tube(my, [[P.myc[0], P.myc[1] - 0.25, 0], [P.myc[0] + Math.cos(a) * 0.3, P.myc[1] - 0.35, 0], [P.myc[0] + Math.cos(a) * 0.6, P.myc[1] - 0.45 + Math.sin(a) * 0.05, 0]], 0.015, HY, { ei: 0.35 }, 10); }
  cyl(my, 0.07, 0.1, 0.5, 0xc2a77c, [P.myc[0], P.myc[1], 0], null, { ei: 0.15 });
  add(my, new THREE.SphereGeometry(0.35, 28, 14, 0, PI * 2, 0, PI / 2), mat(0x4a2410, { side: THREE.DoubleSide, ei: 0.18 }), [P.myc[0], P.myc[1] + 0.25, 0], null, [1, 0.6, 1]);
  add(my, new THREE.CircleGeometry(0.34, 28), mat(0x9a5f45, { side: THREE.DoubleSide }), [P.myc[0], P.myc[1] + 0.245, 0], [PI / 2, 0, 0]);
  tag(my, 'غزل فطري (n+n) ← ثمرة دعامية', P.myc[0], P.myc[1] - 0.75, BNN, 1.75);
  const ba = B.part('basidium', 'الخياشيم والدعامة (2n)', 'يتكون السطح السفلي للقلنسوة من خياشيم تحمل حوامل أبواغ دعامية؛ تندمج داخل كل دعامة نواتان لتكوّنا نواة ثنائية الكروموسومات (2n).', [1, 1, 0.3], 0.5);
  box(ba, 0.85, 0.16, 0.08, 0x9a5f45, [P.bas[0], P.bas[1] + 0.3, 0], null, { ei: 0.25 });
  caps(ba, 0.1, 0.32, 0xe8c9a8, [P.bas[0], P.bas[1] + 0.0, 0.02], null, { op: 0.7, ei: 0.3 });
  sph(ba, 0.08, N2, [P.bas[0], P.bas[1] - 0.05, 0.08], null, { ei: 0.45 });
  tag(ba, 'دعامة: اندماج نواتين (2n)', P.bas[0], P.bas[1] + 0.65, BN2, 1.55);
  const me = B.part('meiosis', 'الانقسام المنصف وإنتاج 4 أبواغ دعامية', 'تنقسم النواة الثنائية (2n) انقساماً منصفاً لتُنتج أربع نوى مفردة العدد الكروموسومي (n)، تنمو لتصبح أبواغاً دعامية تنبثق عن الدعامة؛ وهكذا تُنتج أنواع المشروم ملايين الأبواغ الدعامية.', [0, 1, 0.3], 0.5);
  caps(me, 0.1, 0.32, 0xe8c9a8, [P.mei[0], P.mei[1] - 0.05, 0.02], null, { op: 0.7, ei: 0.3 });
  for (let j = 0; j < 4; j++) { const dx = (j - 1.5) * 0.1; link(me, [P.mei[0] + dx * 0.4, P.mei[1] + 0.15, 0.02], [P.mei[0] + dx, P.mei[1] + 0.32, 0.02], 0.01, 0xe8c9a8); sph(me, 0.055, 0x3a1f12, [P.mei[0] + dx, P.mei[1] + 0.38, 0.02], [1, 1.3, 1], { ei: 0.3 }); sph(me, 0.035, N1, [P.mei[0] + dx * 0.5, P.mei[1] - 0.05 + (j % 2 ? 0.08 : -0.08), 0.1], null, { ei: 0.5 }); }
  tag(me, 'انقسام منصف ← 4 أبواغ دعامية (n)', P.mei[0], P.mei[1] + 0.72, BN2, 1.9);
  const A = 0xffc233;
  arrow3(sp, [P.spo[0], P.spo[1] - 0.35, 0], [P.hyp[0], P.hyp[1] + 0.4, 0], A);
  arrow3(hy, [P.hyp[0] + 0.45, P.hyp[1] - 0.15, 0], [P.fus[0] - 0.65, P.fus[1] + 0.1, 0], A);
  arrow3(fu, [P.fus[0] + 0.65, P.fus[1] + 0.1, 0], [P.myc[0] - 0.6, P.myc[1] - 0.2, 0], A);
  arrow3(my, [P.myc[0], P.myc[1] + 0.5, 0], [P.bas[0], P.bas[1] - 0.3, 0], A);
  arrow3(ba, [P.bas[0] - 0.5, P.bas[1] + 0.15, 0], [P.mei[0] + 0.5, P.mei[1] + 0.0, 0], A);
  arrow3(me, [P.mei[0] - 0.5, P.mei[1] + 0.05, 0], [P.spo[0] + 0.5, P.spo[1] + 0.15, 0], A);
  B.root.add(tagLabel('دورة حياة الفطر الدعامي', { pos: [0, 0.15, 0.4], w: 1.7, bg: 'rgba(15,30,50,0.9)' }));
  labelsOnTop(B);
});

/* ---------------------------------------------------------------------
 * مجسمات الفصل السادس: مدخل إلى الحيوانات
 * ------------------------------------------------------------------- */
const C6 = { ecto: 0x1a4a90, meso: 0x902030, endo: 0x8a6010, fluid: 0x1a6a90 };
/* نصف كرة مقطوعة لإظهار الداخل */
function halfShell(g, r, col, pos, o) { return add(g, new THREE.SphereGeometry(r, 40, 24, PI * 0.75, PI * 1.5), mat(col, Object.assign({ side: THREE.DoubleSide, ei: 0.25 }, o || {})), pos); }

/* 6-1 التكوين الجنيني المبكر (الشكل ٦-٥) */
def('cleavage_stages', 'التكوين الجنيني المبكر', B => {
  const S = [[-2.1, 1.0], [0, 1.0], [2.1, 1.0], [2.1, -0.95], [0, -0.95], [-2.1, -0.95]], CELL = 0xa07030;
  const tag = (g, t, i, w) => g.add(tagLabel(t, { pos: [S[i][0], S[i][1] - 0.78, 0.4], w: w || 1.2, bg: 'rgba(15,35,60,0.92)' }));
  const z = B.part('zygote', 'اللاقحة (الزيجوت)', 'يتم الإخصاب عندما يخترق الحيوان المنوي البويضة ليكوّن بيضة مخصبة تسمى اللاقحة (الزيجوت)، تبدأ بعدها سلسلة من الانقسامات المتساوية.', [-1, 1, 0.3], 0.4);
  sph(z, 0.5, CELL, [S[0][0], S[0][1], 0], null, { op: 0.7, ei: 0.25 }); sph(z, 0.16, 0x5a2a90, [S[0][0], S[0][1], 0.3], null, { ei: 0.4 });
  tag(z, 'اللاقحة (الزيجوت)', 0);
  const c2 = B.part('cells', 'انقسامات متساوية: خليتان ثم أربع ثم ثماني', 'تنقسم اللاقحة انقسامات متساوية متتالية دون أن يكبر الحجم الكلي للجنين؛ لأن كمية السيتوبلازم تبقى ثابتة فتصغر الخلايا.', [0, 1, 0.3], 0.4);
  [[-0.24, 0.24], [0.24, 0.24], [-0.24, -0.24], [0.24, -0.24]].forEach(q => [-0.2, 0.2].forEach(dz => sph(c2, 0.24, CELL, [S[1][0] + q[0], S[1][1] + q[1], dz], null, { op: 0.85, ei: 0.25 })));
  tag(c2, 'انقسامات: 2 ← 4 ← 8 خلايا', 1, 1.5);
  const mo = B.part('morula', 'كرة مصمتة من الخلايا (16 خلية فأكثر)', 'تستمر الانقسامات فتتكون كرة مصمتة من خلايا صغيرة متراصة.', [1, 1, 0.3], 0.4);
  fib(26, 1).forEach(v => sph(mo, 0.17, CELL, [S[2][0] + v.x * 0.36, S[2][1] + v.y * 0.36, v.z * 0.36], null, { ei: 0.25 }));
  tag(mo, 'كرة مصمتة', 2, 1.0);
  const bl = B.part('blastula', 'البلاستيولا', 'كرة من الخلايا ممتلئة بسائل في مركزها؛ تتكون من طبقة واحدة من الخلايا في بعض الحيوانات كالسهيم، ومن عدة طبقات في الضفادع.', [1, -1, 0.3], 0.4);
  fib(60, 1).forEach(v => { if (v.z < 0.55) sph(bl, 0.1, CELL, [S[3][0] + v.x * 0.5, S[3][1] + v.y * 0.5, v.z * 0.5], null, { ei: 0.25 }); });
  sph(bl, 0.4, C6.fluid, [S[3][0], S[3][1], 0], null, { op: 0.3, ei: 0.35 });
  tag(bl, 'البلاستيولا (ممتلئة بسائل)', 3, 1.5);
  const ga = B.part('gastrula', 'الجاسترولا', 'تتحرك خلايا البلاستيولا نحو الداخل مكوّنة الجاسترولا: كيس من طبقتين له فتحة واحدة تسمى فتحة الجاسترولا (Gaster تعني المعدة).', [0, -1, 0.3], 0.4);
  halfShell(ga, 0.55, C6.ecto, [S[4][0], S[4][1], 0]); halfShell(ga, 0.32, C6.endo, [S[4][0], S[4][1] - 0.12, 0]);
  tor(ga, 0.2, 0.05, 0xffe08a, [S[4][0], S[4][1] - 0.55, 0], [PI / 2, 0, 0], { ei: 0.6 });
  tag(ga, 'الجاسترولا وفتحتها', 4, 1.3);
  const tl = B.part('layers', 'الطبقات الجنينية الثلاث', 'في بعض الحيوانات يستمر الانقسام فتتكون الطبقة الوسطى بين الطبقتين الخارجية والداخلية؛ فتنمو الخارجية إلى الجلد والأنسجة العصبية، والوسطى إلى العضلات وجهاز الدوران والإخراج، والداخلية إلى أعضاء الهضم وبطانة القناة الهضمية.', [-1, -1, 0.3], 0.4);
  halfShell(tl, 0.58, C6.ecto, [S[5][0], S[5][1], 0]); halfShell(tl, 0.46, C6.meso, [S[5][0], S[5][1], 0]); halfShell(tl, 0.3, C6.endo, [S[5][0], S[5][1] - 0.1, 0]);
  tag(tl, 'ثلاث طبقات جنينية', 5, 1.2);
  const A = 0xffc233;
  arrow3(z, [S[0][0] + 0.6, S[0][1], 0], [S[1][0] - 0.6, S[1][1], 0], A);
  arrow3(c2, [S[1][0] + 0.6, S[1][1], 0], [S[2][0] - 0.55, S[2][1], 0], A);
  arrow3(mo, [S[2][0], S[2][1] - 0.5, 0], [S[3][0], S[3][1] + 0.6, 0], A);
  arrow3(bl, [S[3][0] - 0.65, S[3][1], 0], [S[4][0] + 0.65, S[4][1], 0], A);
  arrow3(ga, [S[4][0] - 0.65, S[4][1], 0], [S[5][0] + 0.7, S[5][1], 0], A);
  labelsOnTop(B);
});

/* 6-1 الجاسترولا والطبقات الجنينية (الشكل ٦-٦) */
def('gastrula_embryo', 'الجاسترولا والطبقات الجنينية الثلاث', B => {
  const ec = B.part('ecto', 'الطبقة الخارجية (Ectoderm)', 'الطبقة الخارجية من خلايا الجاسترولا؛ تنمو لتكوّن الجلد والأنسجة العصبية.', [-1, 0.3, 0.3], 0.8);
  halfShell(ec, 1.5, C6.ecto, [0, 0, 0], { op: 0.95 });
  const me = B.part('meso', 'الطبقة الوسطى (Mesoderm)', 'تتكون بين الطبقتين الخارجية والداخلية في بعض الحيوانات، وتنمو مكونة الأنسجة العضلية وجهاز الدوران وجهاز الإخراج، وفي بعض الأحيان الجهاز التنفسي.', [0.3, 0.8, 0.3], 0.7);
  halfShell(me, 1.25, C6.meso, [0, 0, 0], { op: 0.95 });
  const en = B.part('endo', 'الطبقة الداخلية (Endoderm)', 'طبقة الخلايا داخل الجاسترولا؛ تنمو وتتخصص إلى أعضاء الهضم وبطانة القناة الهضمية.', [0.8, -0.3, 0.3], 0.6);
  add(en, new THREE.SphereGeometry(0.75, 36, 20, PI * 0.75, PI * 1.5, 0, PI * 0.8), mat(C6.endo, { side: THREE.DoubleSide, ei: 0.3 }), [0, -0.15, 0]);
  cyl(en, 0.32, 0.45, 0.75, C6.endo, [0, -0.95, 0], null, { op: 0.9, ei: 0.3 });
  const op = B.part('opening', 'فتحة الجاسترولا والتجويف الداخلي', 'كيس الجاسترولا له فتحة واحدة؛ ومصير هذه الفتحة يميز بدائية الفم (تصبح فماً) من ثانوية الفم (تصبح شرجاً).', [0, -1, 0.3], 0.6);
  tor(op, 0.4, 0.06, 0xffe08a, [0, -1.35, 0], [PI / 2, 0, 0], { ei: 0.7 });
  sph(op, 0.5, 0xffe08a, [0, -0.15, 0], null, { op: 0.18, ei: 0.5 });
  calloutS(ec, 'الخارجية: الجلد والأعصاب', [-0.9, 0.9, 0.6], [-1.1, 1.95, 0.6], { w: 1.5 });
  calloutS(me, 'الوسطى: العضلات والدوران', [0.75, 0.75, 0.6], [1.2, 1.6, 0.6], { w: 1.5 });
  calloutS(en, 'الداخلية: أعضاء الهضم', [0.4, -0.3, 0.5], [1.65, -0.55, 0.6], { w: 1.4 });
  calloutS(op, 'فتحة الجاسترولا', [0.4, -1.35, 0.1], [1.4, -1.8, 0.6], { w: 1.05 });
  B.root.rotation.y = 0.35;
  labelsOnTop(B);
});

/* 6-2 أنواع التناظر (الشكل ٦-٩) */
def('symmetry_types', 'التناظر في الحيوانات', B => {
  const X = [-2.05, 0, 2.05];
  const tag = (g, t, x, w, bg) => g.add(tagLabel(t, { pos: [x, -1.55, 0.4], w: w, bg: bg }));
  const PL = (g, w, h, x, y, rot) => add(g, new THREE.PlaneGeometry(w, h), mat(0xffe08a, { op: 0.25, side: THREE.DoubleSide, ei: 0.5, flat: true }), [x, y, 0], rot);
  const as = B.part('asym', 'عديم التناظر (الإسفنج)', 'شكل غير منتظم لا يمكن تقسيمه إلى نصفين متماثلين، كما في معظم الإسفنجيات التي تفتقر إلى الأنسجة.', [-1, 0, 0.3], 0.5);
  const R = rng(3);
  for (let i = 0; i < 6; i++) { const h = 0.6 + R() * 0.8, x = X[0] + (R() - 0.5) * 0.8, z = (R() - 0.5) * 0.5; cyl(as, 0.15 + R() * 0.08, 0.2 + R() * 0.1, h, 0x8a4a10, [x, -0.9 + h / 2, z], [(R() - 0.5) * 0.4, 0, (R() - 0.5) * 0.5], { ei: 0.2 }); }
  tag(as, 'عديم التناظر', X[0], 1.1, 'rgba(150,80,20,0.92)');
  const ra = B.part('radial', 'التناظر الشعاعي (قنديل البحر)', 'يمكن تقسيم الحيوان عبر أي مستوى يمر بمحوره المركزي إلى نصفين متساويين؛ فيرصد الحيوان البطيء أو الجالس الفرائس من جميع الاتجاهات ويمسك بها، كما في اللاسعات ونجم البحر.', [0, 1, 0.3], 0.5);
  add(ra, new THREE.SphereGeometry(0.7, 32, 16, 0, PI * 2, 0, PI * 0.5), mat(0x902070, { side: THREE.DoubleSide, op: 0.6, ei: 0.3 }), [X[1], -0.2, 0], null, [1, 0.7, 1]);
  for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2; tube(ra, [[X[1] + Math.cos(a) * 0.65, -0.22, Math.sin(a) * 0.65], [X[1] + Math.cos(a) * 0.7, -0.6, Math.sin(a) * 0.7], [X[1] + Math.cos(a) * 0.66, -1.0, Math.sin(a) * 0.66]], 0.015, 0xe07ac0, { ei: 0.35 }, 10); }
  [0, PI / 3, 2 * PI / 3].forEach(a => PL(ra, 1.7, 1.5, X[1], -0.3, [0, a, 0]));
  tag(ra, 'تناظر شعاعي', X[1], 1.0, 'rgba(150,40,120,0.92)');
  const bi = B.part('bilateral', 'التناظر الجانبي وتميز الرأس', 'يمكن تقسيم الحيوان بمستوى طولي واحد فقط إلى نصفين متماثلين (أيمن وأيسر)، وله سطح ظهري وآخر بطني، وطرف أمامي يتركز فيه النسيج العصبي والحسي (تميز الرأس).', [1, 0, 0.3], 0.5);
  const bd = sph(bi, 0.45, 0x1f7a4a, [X[2], -0.2, 0], [1.6, 0.45, 0.7], { ei: 0.25 });
  sph(bi, 0.24, 0x1f7a4a, [X[2] + 0.75, -0.12, 0], null, { ei: 0.25 });
  [-0.1, 0.1].forEach(dz => sph(bi, 0.05, 0x101010, [X[2] + 0.92, -0.03, dz]));
  sph(bi, 0.12, 0xffc233, [X[2] + 0.72, -0.08, 0], null, { ei: 0.6, op: 0.85 });
  PL(bi, 2.0, 1.0, X[2], -0.2, null);
  void bd;
  bi.add(tagLabel('أمامي (الرأس)', { pos: [X[2] + 0.55, 0.6, 0.3], w: 0.95, bg: 'rgba(20,100,70,0.92)' }));
  bi.add(tagLabel('خلفي', { pos: [X[2] - 0.75, 0.35, 0.3], w: 0.5, bg: 'rgba(20,100,70,0.92)' }));
  tag(bi, 'تناظر جانبي', X[2], 1.0, 'rgba(20,100,70,0.92)');
  B.root.add(tagLabel('المستويات الصفراء: مستويات التناظر', { pos: [0, 1.25, 0.4], w: 2.2, bg: 'rgba(120,90,0,0.9)' }));
  B.root.rotation.x = 0.35;
  labelsOnTop(B);
});

/* 6-2 تجاويف الجسم الثلاثة (الشكل ٦-١٠) */
def('body_cavities', 'مستويات بناء الجسم: التجاويف الثلاثة', B => {
  const D = 0.35, X = [-2.1, 0, 2.1], DIG = 0xf2e6c8;
  const leg = (g, x, ex) => { g.add(tagLabel(ex, { pos: [x, -1.62, 0.4], w: 1.35, bg: 'rgba(15,35,60,0.92)' })); };
  const ac = B.part('acoel', 'عديمة التجويف الجسمي', 'لها ثلاث طبقات جنينية لكن جسمها مصمت لا يحتوي تجويفاً ممتلئاً بسائل بين القناة الهضمية وجدار الجسم؛ فتنتشر المواد من خلية إلى أخرى، كما في الديدان المفلطحة.', [-1, 0.3, 0.4], 0.5);
  ringMesh(ac, 0.9, 0.78, D, C6.ecto, [X[0], 0, 0]); ringMesh(ac, 0.78, 0.32, D, C6.meso, [X[0], 0, 0]); ringMesh(ac, 0.32, 0.2, D, C6.endo, [X[0], 0, 0]); ringMesh(ac, 0.2, 0, D * 0.9, DIG, [X[0], 0, 0], { op: 0.6 });
  ac.add(tagLabel('عديمة التجويف', { pos: [X[0], 1.15, 0.4], w: 1.15, bg: 'rgba(30,90,170,0.92)' })); leg(ac, X[0], 'الديدان المفلطحة');
  const ps = B.part('pseudo', 'كاذبة التجويف الجسمي', 'يتكون التجويف بين الطبقة الوسطى والطبقة الداخلية، فيبطَّن جزئياً بالطبقة الوسطى فقط، كما في الديدان الأسطوانية والدوارات.', [0, 1, 0.4], 0.5);
  ringMesh(ps, 0.9, 0.78, D, C6.ecto, [X[1], 0, 0]); ringMesh(ps, 0.78, 0.62, D, C6.meso, [X[1], 0, 0]); ringMesh(ps, 0.62, 0.32, D * 0.9, C6.fluid, [X[1], 0, 0], { op: 0.35 }); ringMesh(ps, 0.32, 0.2, D, C6.endo, [X[1], 0, 0]); ringMesh(ps, 0.2, 0, D * 0.9, DIG, [X[1], 0, 0], { op: 0.6 });
  ps.add(tagLabel('كاذبة التجويف', { pos: [X[1], 1.15, 0.4], w: 1.15, bg: 'rgba(30,90,170,0.92)' })); leg(ps, X[1], 'الديدان الأسطوانية');
  const co = B.part('coelom', 'حقيقية التجويف الجسمي', 'تجويف ممتلئ بسائل محاط كلياً بالطبقة الوسطى، تعلّق فيه الأعضاء الداخلية وتنمو بحرية، كما في الرخويات والديدان الحلقية والمفصليات وشوكيات الجلد والحبليات.', [1, 0.3, 0.4], 0.5);
  ringMesh(co, 0.9, 0.78, D, C6.ecto, [X[2], 0, 0]); ringMesh(co, 0.78, 0.66, D, C6.meso, [X[2], 0, 0]); ringMesh(co, 0.66, 0.42, D * 0.9, C6.fluid, [X[2], 0, 0], { op: 0.35 }); ringMesh(co, 0.42, 0.32, D, C6.meso, [X[2], 0, 0]); ringMesh(co, 0.32, 0.2, D, C6.endo, [X[2], 0, 0]); ringMesh(co, 0.2, 0, D * 0.9, DIG, [X[2], 0, 0], { op: 0.6 });
  box(co, 0.05, 0.12, D * 0.8, C6.meso, [X[2], 0.54, 0]); box(co, 0.05, 0.12, D * 0.8, C6.meso, [X[2], -0.54, 0]);
  co.add(tagLabel('حقيقية التجويف', { pos: [X[2], 1.15, 0.4], w: 1.15, bg: 'rgba(30,90,170,0.92)' })); leg(co, X[2], 'الرخويات والحلقيات');
  B.root.add(tagLabel('طبقة خارجية', { pos: [-1.3, 1.65, 0.4], w: 0.85, bg: 'rgba(30,80,160,0.95)' }));
  B.root.add(tagLabel('طبقة وسطى', { pos: [0, 1.65, 0.4], w: 0.8, bg: 'rgba(150,35,55,0.95)' }));
  B.root.add(tagLabel('طبقة داخلية', { pos: [1.3, 1.65, 0.4], w: 0.85, bg: 'rgba(140,95,15,0.95)' }));
  calloutS(ps, 'تجويف كاذب', [X[1] + 0.47, 0.0, D / 2], [X[1], -1.1, 0.5], { w: 0.8 });
  calloutS(co, 'تجويف حقيقي', [X[2] + 0.54, 0.15, D / 2], [X[2] + 0.45, -1.1, 0.5], { w: 0.85 });
  calloutS(ac, 'القناة الهضمية', [X[0], 0.0, D / 2], [X[0], -1.1, 0.5], { w: 0.9 });
  labelsOnTop(B);
});

/* 6-2 بدائية الفم وثانوية الفم (الشكل ٦-١٢) */
def('proto_deutero', 'بدائية الفم وثانوية الفم', B => {
  const X = [-1.3, 1.3], CELL = 0xa07030;
  const pr = B.part('proto', 'بدائية الفم', 'تتحول أول فتحة في الجاسترولا (فتحة الجاسترولا) إلى الفم، وإذا نُزعت خلية من الجنين المبكر (4 خلايا) لا ينمو الجنين، ويتكون التجويف الجسمي من شق في الطبقة الوسطى؛ مثل الرخويات والديدان الحلقية والمفصليات.', [-1, 0, 0.3], 0.5);
  const de = B.part('deutero', 'ثانوية الفم', 'تتحول فتحة الجاسترولا إلى الشرج ويتكون الفم لاحقاً في الطرف الآخر، وإذا نُزعت خلية من الجنين المبكر تستمر الخلية والجنين في النمو، ويتكون التجويف الجسمي من جيوب في الطبقة الداخلية؛ مثل شوكيات الجلد والحبليات.', [1, 0, 0.3], 0.5);
  /* الخلايا الثماني: حلزونية وشعاعية */
  [[pr, X[0], 0.55], [de, X[1], 0]].forEach(q => { const g = q[0], x = q[1]; for (let l = 0; l < 2; l++) for (let k = 0; k < 4; k++) { const a = k / 4 * PI * 2 + PI / 4 + (l ? q[2] : 0); sph(g, 0.2, CELL, [x + Math.cos(a) * 0.27, 1.35 + (l ? 0.3 : -0.05), Math.sin(a) * 0.27], null, { ei: 0.25, op: 0.9 }); } });
  /* الجنين الأنبوبي */
  const emb = (g, x, low, high, lowCol, highCol) => {
    caps(g, 0.5, 1.4, C6.ecto, [x, -0.35, 0], null, { op: 0.3, ei: 0.25 });
    cyl(g, 0.15, 0.15, 1.6, C6.endo, [x, -0.35, 0], null, { op: 0.85, ei: 0.3 });
    tor(g, 0.17, 0.05, lowCol, [x, -1.17, 0], [PI / 2, 0, 0], { ei: 0.7 });
    tor(g, 0.17, 0.05, highCol, [x, 0.47, 0], [PI / 2, 0, 0], { ei: 0.7 });
    g.add(tagLabel(low, { pos: [x, -1.58, 0.4], w: 1.45, bg: 'rgba(130,90,0,0.92)' }));
    g.add(tagLabel(high, { pos: [x, 0.78, 0.4], w: 1.25, bg: 'rgba(15,35,60,0.92)' }));
  };
  emb(pr, X[0], 'فتحة الجاسترولا ← الفم', 'الشرج (لاحقاً)', 0xffc233, 0x9ad0ff);
  emb(de, X[1], 'فتحة الجاسترولا ← الشرج', 'الفم (لاحقاً)', 0xffc233, 0x9ad0ff);
  pr.add(tagLabel('بدائية الفم', { pos: [X[0], 2.3, 0.4], w: 1.1, bg: 'rgba(30,90,170,0.95)' }));
  de.add(tagLabel('ثانوية الفم', { pos: [X[1], 2.3, 0.4], w: 1.1, bg: 'rgba(150,40,120,0.95)' }));
  pr.add(tagLabel('انقسام حلزوني', { pos: [X[0] - 1.05, 1.45, 0.4], w: 0.9, bg: 'rgba(15,35,60,0.92)' }));
  de.add(tagLabel('انقسام شعاعي', { pos: [X[1] + 1.05, 1.45, 0.4], w: 0.9, bg: 'rgba(15,35,60,0.92)' }));
  pr.add(tagLabel('الرخويات · الحلقيات · المفصليات', { pos: [X[0], -2.12, 0.4], w: 1.9, bg: 'rgba(20,60,110,0.9)' }));
  de.add(tagLabel('شوكيات الجلد · الحبليات', { pos: [X[1], -2.12, 0.4], w: 1.6, bg: 'rgba(110,30,90,0.9)' }));
  labelsOnTop(B);
});

/* 6-3 الإسفنج (الشكل ٦-١٥) */
def('sponge_3d', 'الإسفنج: تركيبه وتغذيه الترشيحي', B => {
  const R = rng(19), H = 2.6, PH = PI * 1.5;
  const rad = y => 0.35 + 0.75 * Math.pow(Math.sin(PI * clamp(y / H, 0, 1) * 0.92 + 0.12), 0.9);
  const outer = [], inner = [];
  for (let i = 0; i <= 24; i++) { const y = i / 24 * H; outer.push(new THREE.Vector2(rad(y), y)); inner.push(new THREE.Vector2(rad(y) * 0.78, y)); }
  const wl = B.part('wall', 'الخلايا شبه الطلائية والثقوب', 'تغطي الإسفنج خلايا تشبه الخلايا الطلائية تحميه وتحس بالمؤثرات كاللمس فتغلق الثقوب؛ ويدخل الماء الجسم عن طريق الثقوب.', [-1, 0, 0.4], 0.5);
  add(wl, new THREE.LatheGeometry(outer, 48, PI * 0.25, PH), mat(0xb8661e, { side: THREE.DoubleSide, op: 0.9, ei: 0.2, r: 0.8 }), [0, -H / 2, 0]);
  let pore = null;
  for (let i = 0; i < 60; i++) { const y = 0.3 + R() * (H - 0.6), a = PI * 0.3 + R() * (PH - 0.1), r = rad(y), p = [Math.sin(a) * (r + 0.01), y - H / 2, Math.cos(a) * (r + 0.01)]; sph(wl, 0.05, 0x3a1a05, p, [1, 1, 1]); if (!pore && Math.abs(a - PI) < 0.4 && y > 1.0 && y < 1.6) pore = p; }
  pore = pore || [0, 0, -1];
  const sc = B.part('choano', 'الخلايا المطوقة', 'خلايا سوطية ذات طوق تبطّن الإسفنج من الداخل؛ تتحرك أسواطها فتسحب الماء عبر الثقوب، وتلتصق دقائق الغذاء بالخلايا فتهضم كل خلية الغذاء الملتصق بها (تغذٍّ ترشيحي).', [1, 0.2, 0.5], 0.5);
  add(sc, new THREE.LatheGeometry(inner, 48, PI * 0.25, PH), mat(0xd9a63a, { side: THREE.DoubleSide, op: 0.75, ei: 0.25 }), [0, -H / 2, 0]);
  let chP = null;
  for (let i = 0; i < 80; i++) { const y = 0.3 + R() * (H - 0.5), a = PI * 0.3 + R() * (PH - 0.1), r = rad(y) * 0.78 - 0.02; const p = [Math.sin(a) * r, y - H / 2, Math.cos(a) * r]; sph(sc, 0.045, 0x1f9a6a, p, null, { ei: 0.4 }); if (!chP && a > PI * 1.4 && y > 0.8 && y < 1.4) chP = p; }
  chP = chP || [0.5, 0, 0];
  const ex = B.part('osculum', 'الفتحة الزفيرية', 'فتحة تشبه فتحة الفم في أعلى الإسفنج تخرج منها المياه والفضلات.', [0, 1, 0], 0.5);
  tor(ex, rad(H) * 0.92, 0.06, 0x8a4a10, [0, H / 2, 0], [PI / 2, 0, 0], { ei: 0.25 });
  const am = B.part('archaeocyte', 'الخلايا شبه الأميبية (القديمة)', 'خلايا في الطبقة الهلامية بين طبقتي الخلايا تستطيع الحركة وتغيير شكلها، وتشارك في الهضم وإنتاج الأمشاج والإخراج، ويمكن أن تتخصص لتنتج الشويكات.', [-0.5, -1, 0.5], 0.5);
  let amP = null;
  for (let i = 0; i < 14; i++) { const y = 0.4 + R() * (H - 0.8), a = PI * 0.3 + R() * (PH - 0.2), r = rad(y) * 0.89, p = [Math.sin(a) * r, y - H / 2, Math.cos(a) * r]; sph(am, 0.07, 0x8a5ad0, p, [1.3, 0.8, 1], { ei: 0.4 }); if (!amP && a < PI * 0.9) amP = p; }
  amP = amP || [0.3, 0, 0.5];
  const sp = B.part('spicules', 'الشويكات', 'تراكيب صغيرة إبرية لدعامة الإسفنج، مصنوعة من كربونات الكالسيوم أو السليكا أو من ألياف بروتينية قوية تسمى الإسفنجين.', [1, -0.3, 0.4], 0.5);
  let spP = null;
  for (let i = 0; i < 30; i++) { const y = 0.2 + R() * (H - 0.4), a = PI * 0.3 + R() * (PH - 0.1), r = rad(y), n = V3(Math.sin(a), 0.25, Math.cos(a)).normalize(), b = V3(Math.sin(a) * r, y - H / 2, Math.cos(a) * r); link(sp, b, b.clone().addScaledVector(n, 0.3), 0.012, 0xf4f0e0, { ei: 0.4 }); if (!spP && a > PI * 1.2 && a < PI * 1.5) spP = b.clone().addScaledVector(n, 0.3).toArray(); }
  spP = spP || [1, 0, 0];
  /* تيار الماء */
  const fl = B.part('flow', 'اتجاه تدفق الماء', 'يدخل الماء والمغذيات والأكسجين الذائب عبر الثقوب إلى التجويف، ثم يخرج من الفتحة الزفيرية؛ فإسفنج طوله 10 cm يرشح نحو 100 L من الماء يومياً.', [0, 1, 0.6], 0.4);
  const dots = [];
  for (let i = 0; i < 14; i++) { const s = sph(fl, 0.04, 0x7fd0ff, [0, 0, 0], null, { ei: 0.6 }); s.userData.f = [R(), R() * PI * 2]; dots.push(s); }
  arrow3(fl, [0, H / 2 - 0.2, 0], [0, H / 2 + 0.55, 0], 0x7fd0ff);
  calloutS(wl, 'ثقب', pore, [-1.75, 0.55, 0.4], { w: 0.72 });
  calloutS(wl, 'خلية شبه طلائية', [-0.95, -0.3, 0.3], [-1.85, -0.35, 0.4], { w: 1.05 });
  calloutS(sc, 'خلية مطوقة', chP, [1.85, 0.35, 0.4], { w: 0.85 });
  calloutS(ex, 'فتحة زفيرية', [rad(H) * 0.6, H / 2, rad(H) * 0.6], [1.45, 1.75, 0.4], { w: 0.85 });
  calloutS(am, 'خلية شبه أميبية', amP, [-1.6, -1.35, 0.4], { w: 1.05 });
  calloutS(sp, 'شويكة', spP, [1.75, -0.75, 0.4], { w: 0.72 });
  labelsOnTop(B);
  B.upd = t => dots.forEach(s => { const q = s.userData.f, f = (t * 0.2 + q[0]) % 1; if (f < 0.4) { const k = f / 0.4, r = 1.25 - k * 0.6; s.position.set(Math.sin(q[1]) * r, -0.2 + q[0] * 0.6, Math.cos(q[1]) * r); } else { const k = (f - 0.4) / 0.6; s.position.set(Math.sin(q[1]) * 0.3 * (1 - k), -0.2 + k * 1.75, Math.cos(q[1]) * 0.3 * (1 - k)); } });
});

/* 6-3 الطور الميدوزي: قنديل البحر (الشكلان ٦-٢٠ و٦-٢١) */
def('cnidarian_medusa', 'قنديل البحر (الطور الميدوزي)', B => {
  const R = rng(23);
  const be = B.part('bell', 'الجسم المظلي (الطور الميدوزي)', 'في الطور الميدوزي يشبه الجسم المظلة وتتدلى منه لوامس؛ ويتكون من طبقتين من الخلايا منتظمتين في أنسجة بينهما مادة شبه هلامية، وله تناظر شعاعي.', [0, 1, 0], 0.6);
  add(be, new THREE.SphereGeometry(1.4, 40, 22, 0, PI * 2, 0, PI * 0.55), mat(0xc0408a, { side: THREE.DoubleSide, op: 0.45, ei: 0.3, r: 0.15 }), [0, 0.2, 0], null, [1, 0.75, 1]);
  const ca = B.part('cavity', 'التجويف المعوي الوعائي', 'تحيط الطبقة الداخلية بفراغ يسمى التجويف المعوي الوعائي، تفرز خلاياه إنزيمات هاضمة على الفريسة، ثم تُطرد المواد غير المهضومة عبر الفم لأن لقناة الهضم فتحة واحدة.', [0, 0.3, 1], 0.5);
  sph(ca, 0.5, 0xd99a20, [0, 0.45, 0], [1, 0.55, 1], { op: 0.55, ei: 0.35 });
  for (let k = 0; k < 4; k++) { const a = k * PI / 2, pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8, th = 0.35 + t * PI * 0.45; pts.push([Math.sin(th) * 1.3 * Math.cos(a), 0.2 + Math.cos(th) * 1.0, Math.sin(th) * 1.3 * Math.sin(a)]); } tube(ca, pts, 0.03, 0xd99a20, { ei: 0.4 }, 20); }
  const or = B.part('mouth', 'الفم والأذرع الفموية', 'يقع الفم في الطور الميدوزي على السطح البطني بين اللوامس، ويؤدي مباشرة إلى التجويف المعوي الوعائي، فهو فتحة الدخول والخروج معاً.', [0, -1, 0.5], 0.5);
  cyl(or, 0.12, 0.2, 0.6, 0xe0a0c8, [0, -0.05, 0], null, { op: 0.8, ei: 0.35 });
  for (let k = 0; k < 4; k++) { const a = k * PI / 2 + 0.3, pts = []; for (let i = 0; i <= 10; i++) pts.push([Math.cos(a) * (0.15 + i * 0.02) + Math.sin(i * 0.9) * 0.05, -0.35 - i * 0.11, Math.sin(a) * (0.15 + i * 0.02)]); tube(or, pts, 0.05, 0xe0a0c8, { op: 0.85, ei: 0.3 }, 30); }
  const te = B.part('tentacles', 'اللوامس', 'لوامس تتدلى من حافة المظلة مزودة بخلايا لاسعة، تُمسك بها الفريسة وتُجلب إلى الفم.', [1, -1, 0], 0.5);
  for (let k = 0; k < 24; k++) { const a = k / 24 * PI * 2, x = Math.cos(a) * 1.35, z = Math.sin(a) * 1.35, L = 1.2 + R() * 0.6, pts = []; for (let i = 0; i <= 10; i++) pts.push([x * (1 + i * 0.01) + Math.sin(i * 0.8 + k) * 0.06, 0.15 - i / 10 * L, z * (1 + i * 0.01)]); tube(te, pts, 0.016, 0xe07ac0, { ei: 0.3 }, 20); }
  const nc = B.part('cnidocyte', 'الخلية اللاسعة والكيس الخيطي اللاسع (مكبّرة)', 'تحتوي الخلايا اللاسعة على كيس خيطي لاسع: حوصلة فيها أنبوب ملتف شبيه بالخيط يحوي سُمّاً وخطاطيف؛ عند اللمس يندفع الماء إليها فينطلق الخيط بضغط قد يصل إلى 150 ضغطاً جوياً خلال 3/1000 من الثانية.', [1, 0, 0.4], 0.5);
  const NX = 2.05, NY = -0.55;
  add(nc, new THREE.CircleGeometry(0.62, 40), mat(0x16283c, { op: 0.6, side: THREE.DoubleSide, ei: 0.2, flat: true }), [NX, NY, -0.05]);
  tor(nc, 0.62, 0.02, 0xe6edf5, [NX, NY, 0], null, { ei: 0.6 });
  sph(nc, 0.3, 0xe8c070, [NX, NY - 0.05, 0], [1, 1.3, 1], { op: 0.6, ei: 0.4 });
  add(nc, new THREE.TorusKnotGeometry(0.1, 0.018, 60, 6, 2, 5), mat(0xd0204a, { ei: 0.5 }), [NX, NY - 0.1, 0.05]);
  cone(nc, 0.05, 0.12, 0x333333, [NX - 0.1, NY + 0.42, 0], null, { ei: 0.3 });
  link(nc, [1.35, -0.55, 0.3], [NX - 0.6, NY + 0.1, 0], 0.008, 0xe6edf5, { ei: 0.6, op: 0.8 });
  nc.add(tagLabel('خلية لاسعة وكيس خيطي لاسع', { pos: [NX, NY - 0.82, 0.3], w: 1.55, bg: 'rgba(150,30,60,0.92)' }));
  calloutS(be, 'الطور الميدوزي (مظلي)', [-0.8, 1.05, 0.4], [-1.55, 1.7, 0.5], { w: 1.35 });
  calloutS(ca, 'التجويف المعوي الوعائي', [0.4, 0.5, 0.3], [1.35, 1.5, 0.5], { w: 1.4 });
  calloutS(or, 'الفم', [0, -0.35, 0.2], [-1.2, -0.5, 0.5], { w: 0.72 });
  calloutS(te, 'اللوامس', [-1.36, -0.6, 0.3], [-2.0, -1.3, 0.5], { w: 0.7 });
  labelsOnTop(B);
});

/* 6-3 الهيدرا (الطور البوليبي) */
def('hydra', 'الهيدرا (الطور البوليبي)', B => {
  const BODY = 0x3f9a6a;
  const bo = B.part('body', 'الجسم الأنبوبي (الطور البوليبي)', 'في الطور البوليبي يشبه الجسم الأنبوب ويوجد فم محاط بلوامس، ويكون غالباً جالساً ملتصقاً بالسطح بقرص قاعدي؛ ومن أمثلته الهيدرا من طائفة الهيدرات.', [-1, 0, 0.3], 0.5);
  add(bo, new THREE.CylinderGeometry(0.33, 0.26, 2.2, 32, 1, true, PI * 0.25, PI * 1.5), mat(BODY, { side: THREE.DoubleSide, ei: 0.25 }), [0, -0.1, 0]);
  add(bo, new THREE.CylinderGeometry(0.25, 0.19, 2.2, 32, 1, true, PI * 0.25, PI * 1.5), mat(C6.endo, { side: THREE.DoubleSide, ei: 0.25 }), [0, -0.1, 0]);
  cyl(bo, 0.32, 0.38, 0.08, 0x2a6a4a, [0, -1.22, 0], null, { ei: 0.2 });
  const gv = B.part('cavity', 'التجويف المعوي الوعائي', 'الفراغ الداخلي الذي تحيط به الطبقة الداخلية؛ تفرز خلاياه إنزيمات هاضمة على الفريسة.', [1, 0, 0.5], 0.5);
  cyl(gv, 0.18, 0.15, 2.0, 0xffe08a, [0, -0.1, 0], null, { op: 0.25, ei: 0.5 });
  const te = B.part('tentacles', 'الفم واللوامس', 'يحيط بالفم في أعلى الجسم عدد من اللوامس المزودة بخلايا لاسعة تُمسك بالفريسة وتجلبها إلى الفم.', [0, 1, 0], 0.5);
  tor(te, 0.14, 0.04, 0x2a6a4a, [0, 1.0, 0], [PI / 2, 0, 0], { ei: 0.3 });
  for (let k = 0; k < 7; k++) { const a = k / 7 * PI * 2, pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([Math.cos(a) * (0.25 + t * 0.75), 1.0 + Math.sin(t * PI * 0.8) * 0.55 - t * 0.2, Math.sin(a) * (0.25 + t * 0.75)]); } tube(te, pts, 0.03, BODY, { ei: 0.25 }, 24); for (let j = 2; j < 10; j += 2) sph(te, 0.025, 0xf0e0b0, pts[j], null, { ei: 0.4 }); }
  const bu = B.part('bud', 'التبرعم (تكاثر لاجنسي)', 'يتكاثر الطور البوليبي لاجنسياً بالتبرعم؛ إذ ينمو فرد جديد على جسم الأم ثم ينفصل عنها.', [1, 0, 0.3], 0.5);
  cyl(bu, 0.13, 0.17, 0.75, BODY, [0.52, -0.35, 0], [0, 0, -0.95], { ei: 0.25 });
  for (let k = 0; k < 4; k++) { const a = k / 4 * PI * 2; tube(bu, [[0.82, -0.12, 0], [0.95 + Math.cos(a) * 0.15, 0.05, Math.sin(a) * 0.15], [1.05 + Math.cos(a) * 0.25, 0.1, Math.sin(a) * 0.25]], 0.018, BODY, { ei: 0.25 }, 10); }
  const nn = B.part('nerve', 'الشبكة العصبية', 'جهاز عصبي بسيط على شكل شبكة توصل السيالات من جميع أجزاء الجسم وإليه، فتنقبض الخلايا شبه العضلية وتتحرك اللوامس؛ ولا توجد أوعية دموية أو جهاز تنفسي أو أعضاء إخراج.', [-1, 0.5, 0.5], 0.4);
  for (let i = 0; i < 6; i++) { const y = -1.0 + i * 0.38; add(nn, new THREE.TorusGeometry(0.335, 0.008, 6, 30, PI * 1.5), mat(0xffd27a, { ei: 0.7 }), [0, y, 0], [PI / 2, 0, PI * 0.25]); }
  for (let k = 0; k < 6; k++) { const a = PI * 0.3 + k * PI * 0.27; link(nn, [Math.sin(a) * 0.335, -1.0, Math.cos(a) * 0.335], [Math.sin(a + 0.2) * 0.335, 0.9, Math.cos(a + 0.2) * 0.335], 0.008, 0xffd27a, { ei: 0.7 }); }
  calloutS(te, 'اللوامس', [-0.75, 1.3, 0], [-1.6, 1.75, 0.5], { w: 0.7 });
  calloutS(te, 'الفم', [0, 1.02, 0.15], [0.9, 1.9, 0.5], { w: 0.72 });
  calloutS(bo, 'الطبقة الخارجية', [-0.33, 0.2, 0.05], [-1.55, 0.45, 0.5], { w: 1.0, bg: 'rgba(30,110,80,0.95)' });
  calloutS(bo, 'الطبقة الداخلية', [-0.2, -0.4, 0.15], [-1.55, -0.3, 0.5], { w: 1.0, bg: 'rgba(160,110,20,0.95)' });
  calloutS(gv, 'التجويف المعوي الوعائي', [0.05, 0.4, 0.1], [1.45, 0.75, 0.5], { w: 1.4 });
  calloutS(bu, 'برعم', [0.85, -0.15, 0.1], [1.6, -0.55, 0.5], { w: 0.72 });
  calloutS(nn, 'شبكة عصبية', [-0.25, -0.75, 0.23], [-1.4, -1.15, 0.5], { w: 0.85 });
  labelsOnTop(B);
});

/* 6-3 دورة حياة قنديل البحر (الشكل ٦-٢٢) */
def('cnidarian_cycle', 'دورة حياة قنديل البحر', B => {
  const P = { med: [-2.2, 0.9], gam: [0, 1.5], zyg: [2.2, 0.9], lar: [2.2, -0.9], pol: [0, -1.4], bud: [-2.2, -0.9] };
  const SEX = 'rgba(160,35,80,0.92)', ASX = 'rgba(25,110,80,0.92)';
  const tag = (g, t, p, dy, bg, w) => g.add(tagLabel(t, { pos: [p[0], p[1] + dy, 0.4], w: w || 1.3, bg: bg }));
  const medusa = (g, x, y, s, col) => { add(g, new THREE.SphereGeometry(0.4 * s, 24, 12, 0, PI * 2, 0, PI * 0.55), mat(col, { side: THREE.DoubleSide, op: 0.6, ei: 0.3 }), [x, y, 0], null, [1, 0.75, 1]); for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2; tube(g, [[x + Math.cos(a) * 0.37 * s, y + 0.05, Math.sin(a) * 0.37 * s], [x + Math.cos(a) * 0.4 * s, y - 0.25 * s, Math.sin(a) * 0.4 * s], [x + Math.cos(a) * 0.36 * s, y - 0.5 * s, Math.sin(a) * 0.36 * s]], 0.01, col, { ei: 0.3 }, 8); } };
  const polyp = (g, x, y, s) => { cyl(g, 0.1 * s, 0.13 * s, 0.6 * s, 0x3f9a6a, [x, y, 0], null, { ei: 0.25 }); for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; tube(g, [[x, y + 0.3 * s, 0], [x + Math.cos(a) * 0.15 * s, y + 0.45 * s, Math.sin(a) * 0.15 * s], [x + Math.cos(a) * 0.28 * s, y + 0.4 * s, Math.sin(a) * 0.28 * s]], 0.012, 0x3f9a6a, { ei: 0.25 }, 8); } };
  const me = B.part('medusae', 'الطور الميدوزي البالغ (ذكر وأنثى)', 'الجنس في الطور الميدوزي منفصل، ويتكاثر جنسياً: تطلق الذكور الحيوانات المنوية والإناث البويضات في الماء.', [-1, 1, 0.3], 0.5);
  medusa(me, P.med[0] - 0.3, P.med[1] + 0.15, 1, 0x3a7ad0); medusa(me, P.med[0] + 0.35, P.med[1] + 0.15, 1, 0xd04a90);
  tag(me, 'ميدوزا ذكر وأنثى', P.med, 0.7, SEX, 1.2);
  const ga = B.part('gametes', 'الأمشاج والإخصاب الخارجي', 'تندمج الحيوانات المنوية مع البويضات خارج الجسم في الماء (إخصاب خارجي) لتكوين الزيجوت.', [0, 1, 0.3], 0.5);
  sph(ga, 0.16, 0xe8b060, [P.gam[0] + 0.25, P.gam[1], 0], null, { ei: 0.3 });
  for (let k = 0; k < 4; k++) { const x = P.gam[0] - 0.45 + k * 0.12, y = P.gam[1] + (k % 2 ? 0.08 : -0.08); sph(ga, 0.04, 0x3a7ad0, [x, y, 0], null, { ei: 0.4 }); link(ga, [x - 0.04, y, 0], [x - 0.16, y + 0.02, 0], 0.008, 0x3a7ad0); }
  tag(ga, 'إخصاب خارجي', P.gam, 0.42, SEX, 1.0);
  const zy = B.part('zygote', 'الزيجوت', 'البيضة المخصبة التي تنقسم لتنمو إلى يرقة.', [1, 1, 0.3], 0.5);
  sph(zy, 0.2, 0xe8b060, [P.zyg[0], P.zyg[1], 0], null, { ei: 0.3 }); sph(zy, 0.07, 0x5a2a90, [P.zyg[0], P.zyg[1], 0.18], null, { ei: 0.4 });
  tag(zy, 'الزيجوت', P.zyg, 0.45, SEX, 0.75);
  const la = B.part('larva', 'اليرقة الهدبية', 'ينمو الزيجوت إلى يرقة حرة السباحة مغطاة بأهداب، تلتصق بعد مدة بسطح ما وتنمو إلى بوليب.', [1, -1, 0.3], 0.5);
  sph(la, 0.18, 0xd0a060, [P.lar[0], P.lar[1], 0], [1.6, 1, 1], { ei: 0.3 });
  for (let k = 0; k < 14; k++) { const a = k / 14 * PI * 2; link(la, [P.lar[0] + Math.cos(a) * 0.28, P.lar[1] + Math.sin(a) * 0.18, 0], [P.lar[0] + Math.cos(a) * 0.36, P.lar[1] + Math.sin(a) * 0.24, 0], 0.006, 0xf0e0b0); }
  tag(la, 'يرقة هدبية حرة', P.lar, -0.5, SEX, 1.0);
  const po = B.part('polyp', 'الطور البوليبي', 'تلتصق اليرقة بالقاع وتنمو إلى طور بوليبي أنبوبي جالس.', [0, -1, 0.3], 0.5);
  polyp(po, P.pol[0], P.pol[1], 1.2); box(po, 0.9, 0.06, 0.4, 0x5a5048, [P.pol[0], P.pol[1] - 0.4, 0], null, { ei: 0.1 });
  tag(po, 'الطور البوليبي (جالس)', P.pol, -0.62, ASX, 1.3);
  const bu = B.part('budding', 'التبرعم وتحرر قناديل صغيرة', 'يتكاثر الطور البوليبي لاجنسياً بالتبرعم، فتنفصل منه قناديل صغيرة (ميدوزا) تنمو إلى أفراد بالغة؛ وبذلك تتبادل الدورة بين التكاثر الجنسي واللاجنسي.', [-1, -1, 0.3], 0.5);
  cyl(bu, 0.1, 0.13, 0.9, 0x3f9a6a, [P.bud[0], P.bud[1] - 0.1, 0], null, { ei: 0.25 });
  for (let k = 0; k < 4; k++) add(bu, new THREE.CylinderGeometry(0.2, 0.12, 0.08, 20, 1, true), mat(0xc0508a, { side: THREE.DoubleSide, ei: 0.3 }), [P.bud[0], P.bud[1] - 0.4 + k * 0.18, 0]);
  medusa(bu, P.bud[0] + 0.15, P.bud[1] + 0.6, 0.5, 0xc0508a);
  tag(bu, 'تبرعم ← قناديل صغيرة', P.bud, -0.85, ASX, 1.35);
  const A = 0xffc233;
  arrow3(me, [P.med[0] + 0.7, P.med[1] + 0.2, 0], [P.gam[0] - 0.65, P.gam[1], 0], A);
  arrow3(ga, [P.gam[0] + 0.5, P.gam[1] - 0.05, 0], [P.zyg[0] - 0.35, P.zyg[1] + 0.1, 0], A);
  arrow3(zy, [P.zyg[0], P.zyg[1] - 0.3, 0], [P.lar[0], P.lar[1] + 0.35, 0], A);
  arrow3(la, [P.lar[0] - 0.45, P.lar[1] - 0.1, 0], [P.pol[0] + 0.55, P.pol[1], 0], A);
  arrow3(po, [P.pol[0] - 0.5, P.pol[1], 0], [P.bud[0] + 0.4, P.bud[1] - 0.2, 0], A);
  arrow3(bu, [P.bud[0], P.bud[1] + 0.95, 0], [P.med[0], P.med[1] - 0.3, 0], A);
  B.root.add(tagLabel('جنسي', { pos: [0, 0.35, 0.4], w: 0.55, bg: SEX }));
  B.root.add(tagLabel('لاجنسي', { pos: [0, -0.05, 0.4], w: 0.62, bg: ASX }));
  labelsOnTop(B);
});

/* مراجعة الفصل ٦: مخطط العلاقات التركيبية التصنيفية (الشكل ٦-٧) */
def('animal_phylogeny', 'مخطط العلاقات التركيبية التصنيفية للحيوانات', B => {
  const T = ['الإسفنجيات', 'اللاسعات', 'الديدان المفلطحة', 'الديدان الأسطوانية', 'الدوارات', 'الرخويات', 'الديدان الحلقية', 'المفصليات', 'شوكيات الجلد', 'الحبليات'];
  const G = [0, 1, 2, 3, 3, 4, 4, 4, 5, 5], COL = [0xc87a1e, 0xc0408a, 0x3a9a6a, 0x3a7ad0, 0x8a5ad0, 0xd04a5a];
  const BG = ['rgba(150,90,20,0.92)', 'rgba(150,40,110,0.92)', 'rgba(30,110,80,0.92)', 'rgba(30,80,160,0.92)', 'rgba(110,60,170,0.92)', 'rgba(170,50,70,0.92)'];
  const N = T.length, Y = i => 1.95 - i * 0.43, TX = 0.95, TRX = -0.9;
  const tr = B.part('trunk', 'الجذع: سلف مشترك متعدد الخلايا', 'تبين أفرع المخطط العلاقات بين الحيوانات؛ فالحيوانات التي تتفرع بعد نقطة تفرع معينة تشترك جميعها في صفتها، والأقرب تفرعاً أكثر صلة ببعضها.', [-1, 0, 0], 0.4);
  link(tr, [TRX, Y(0) + 0.35, 0], [TRX, Y(N - 1), 0], 0.03, 0xe6edf5, { ei: 0.5 });
  const info = [['sponges', 'لا توجد أنسجة حقيقية', 'الإسفنجيات وحدها لا أنسجة حقيقية لها، وهي عديمة التناظر غالباً.'], ['cnidaria', 'أنسجة وتناظر شعاعي', 'اللاسعات لها أنسجة وتناظر شعاعي وطبقتان من الخلايا.'], ['acoel', 'تناظر جانبي — عديمة التجويف', 'الديدان المفلطحة جانبية التناظر لها ثلاث طبقات جنينية وجسم مصمت بلا تجويف.'], ['pseudo', 'كاذبة التجويف الجسمي', 'الديدان الأسطوانية والدوارات لها تجويف كاذب مبطّن جزئياً بالطبقة الوسطى.'], ['proto', 'حقيقية التجويف — بدائية الفم', 'الرخويات والديدان الحلقية والمفصليات: فتحة الجاسترولا تصبح فماً.'], ['deutero', 'حقيقية التجويف — ثانوية الفم', 'شوكيات الجلد والحبليات: فتحة الجاسترولا تصبح شرجاً.']];
  const parts = [];
  T.forEach((t, i) => {
    const k = G[i]; let g = parts[k];
    if (!g) g = parts[k] = B.part(info[k][0], info[k][1], info[k][2], [1, 0.4 - k * 0.15, 0.3], 0.35);
    const y = Y(i);
    link(g, [TRX, y, 0], [TX, y, 0], 0.022, COL[k], { ei: 0.45 });
    sph(g, 0.06, COL[k], [TX, y, 0], null, { ei: 0.5 });
    g.add(tagLabel(t, { pos: [TX + 0.75, y, 0.3], w: 1.25, bg: BG[k] }));
  });
  sph(tr, 0.07, 0xffc233, [TRX, Y(0) + 0.35, 0], null, { ei: 0.7 });
  tr.add(tagLabel('متعددة الخلايا', { pos: [TRX - 0.95, Y(0) + 0.35, 0.3], w: 1.05, bg: 'rgba(110,80,0,0.92)' }));
  [[1, 'أنسجة حقيقية'], [2, 'تناظر جانبي'], [3, 'تجويف كاذب'], [5, 'تجويف حقيقي: بدائية الفم'], [8, 'ثانوية الفم']].forEach(q => { const y = (Y(q[0] - 1) + Y(q[0])) / 2; box(tr, 0.16, 0.03, 0.03, 0xffc233, [TRX, y, 0], null, { ei: 0.7 }); tr.add(tagLabel(q[1], { pos: [TRX - 0.95, y, 0.3], w: q[1].length > 12 ? 1.45 : 1.0, bg: 'rgba(110,80,0,0.92)' })); });
  labelsOnTop(B);
});

/* ---------------------------------------------------------------------
 * مجسمات الفصل السابع: الديدان والرخويات
 * ------------------------------------------------------------------- */
/* 7-1 البلاناريا (الشكل ٧-٢) */
def('planaria_3d', 'البلاناريا (دودة مفلطحة حرة المعيشة)', B => {
  const BODY = 0x8a6a3a;
  const bo = B.part('body', 'الجسم المفلطح', 'جسم رقيق مسطح جانبي التناظر عديم التجويف الجسمي؛ يتم تبادل الأكسجين وثاني أكسيد الكربون بالانتشار عبر جسمه لعدم وجود جهازي تنفس ودوران.', [0, -1, 0], 0.4);
  sph(bo, 1, BODY, [0, 0, 0], [2.3, 0.18, 0.8], { op: 0.45, ei: 0.2 });
  const hd = B.part('head', 'البقع العينية والزوائد الجانبية', 'تحس البقع العينية بشدة الضوء، وتعمل الزوائد الجانبية على الرأس مستقبلات كيميائية تساعد على تحديد الغذاء.', [1, 0.3, 0], 0.5);
  [0.8, -0.8].forEach(z => cone(hd, 0.17, 0.45, BODY, [1.75, 0, z * 0.68], [z > 0 ? PI / 2 : -PI / 2, 0, -0.6], { ei: 0.2 }));
  [0.22, -0.22].forEach(z => { sph(hd, 0.11, 0xf2f2f2, [1.85, 0.12, z]); sph(hd, 0.065, 0x111111, [1.9, 0.17, z * 1.1]); });
  const ne = B.part('nervous', 'العقد العصبية والحبلان العصبيان', 'تجمعات من الخلايا العصبية (العقد العصبية) في الرأس تستقبل المعلومات وتوصلها إلى حبلين عصبيين على طول الجسم.', [0, 1, 0.5], 0.5);
  [0.15, -0.15].forEach(z => sph(ne, 0.14, 0xffc233, [1.55, 0.05, z], null, { ei: 0.6 }));
  [0.22, -0.22].forEach(z => link(ne, [1.5, 0.05, z], [-2.0, 0.05, z * 0.8], 0.025, 0xffc233, { ei: 0.5 }));
  for (let i = 0; i < 10; i++) { const x = 1.2 - i * 0.32; link(ne, [x, 0.05, 0.21], [x, 0.05, -0.21], 0.012, 0xffe08a, { ei: 0.5 }); }
  const gu = B.part('gut', 'البلعوم والقناة الهضمية المتفرعة', 'عضو عضلي يسمى البلعوم يمتد خارج الفم ويفرز إنزيمات تهضم الفريسة، ثم يمرر الطعام إلى القناة الهضمية المتفرعة؛ ولا توجد فتحة إخراج فتتخلص من الفضلات عن طريق الفم.', [0.2, -1, 0.6], 0.6);
  cyl(gu, 0.1, 0.13, 0.55, 0xc04040, [0.1, -0.3, 0], null, { ei: 0.35 });
  tube(gu, [[0.1, 0, 0], [0.8, 0, 0], [1.4, 0, 0]], 0.06, 0xc04040, { ei: 0.3 }, 16);
  [0.35, -0.35].forEach(z => tube(gu, [[0.1, 0, 0], [-0.7, 0, z * 0.7], [-1.8, 0, z * 0.55]], 0.06, 0xc04040, { ei: 0.3 }, 20));
  [[-0.2, 0.45], [-0.8, 0.4], [-1.3, 0.35], [0.6, 0.38], [-0.4, -0.45], [-1.1, -0.4], [0.9, -0.36]].forEach(p => link(gu, [p[0], 0, p[1] * 0.45], [p[0] + 0.12, 0, p[1]], 0.026, 0xc04040, { ei: 0.3 }));
  const fl = B.part('flame', 'الخلايا اللهبية والقنوات الإخراجية', 'شبكة قنوات على جانبي الجسم تنتشر عليها الخلايا اللهبية؛ تحيط بها أهداب تتحرك كلهب الشمعة فتنقل الماء الزائد إلى خارج الجسم، فتحافظ على الاتزان الداخلي.', [-0.3, 0.6, 1], 0.6);
  [0.6, -0.6].forEach(z => { tube(fl, [[1.4, 0.06, z * 0.75], [0, 0.06, z], [-1.8, 0.06, z * 0.8]], 0.015, 0x3fb8e0, { ei: 0.5 }, 20); for (let i = 0; i < 6; i++) { const x = 1.1 - i * 0.55; sph(fl, 0.05, 0x7fe0ff, [x, 0.07, z * (0.92 - Math.abs(x) * 0.05)], null, { ei: 0.7 }); } });
  calloutS(hd, 'البقع العينية', [1.9, 0.17, 0.25], [2.2, 0.9, 0.4], { w: 0.85 });
  calloutS(hd, 'زائدة جانبية (مستقبل كيميائي)', [1.85, 0, 0.62], [1.6, -0.8, 0.6], { w: 1.65 });
  calloutS(ne, 'العقد العصبية', [1.55, 0.1, -0.15], [0.9, 0.95, 0.4], { w: 0.9 });
  calloutS(gu, 'البلعوم', [0.1, -0.55, 0.1], [-0.25, -0.95, 0.5], { w: 0.72 });
  calloutS(gu, 'القناة الهضمية المتفرعة', [-1.2, 0, 0.25], [-1.7, -0.75, 0.6], { w: 1.4 });
  calloutS(fl, 'الخلايا اللهبية', [-0.55, 0.07, 0.6], [-1.0, 0.95, 0.5], { w: 0.95 });
  labelsOnTop(B);
});

/* 7-1 الدودة الشريطية (الشكل ٧-٦) */
def('tapeworm', 'الدودة الشريطية', B => {
  const C = 0xd8c8a0, N = 9;
  const P = i => { const t = i / N; return [-1.95 + t * 3.6, 0.95 - Math.sin(t * PI * 1.1) * 1.5 + t * 0.4, 0]; };
  const sc = B.part('scolex', 'الرأس', 'الرأس منتفخ مزود بممصات وخطاطيف تثبّت الدودة في جدار أمعاء العائل؛ ولا تحتاج الدودة إلى جهاز هضمي لأنها تمتص الغذاء المهضوم مباشرة من أمعاء العائل.', [-1, 1, 0], 0.5);
  sph(sc, 0.22, C, [-2.35, 1.55, 0], null, { ei: 0.25 });
  for (let k = 0; k < 4; k++) { const a = k / 4 * PI * 2 + PI / 4; sph(sc, 0.08, 0x9a6a3a, [-2.35 + Math.cos(a) * 0.16, 1.5, Math.sin(a) * 0.16], null, { ei: 0.3 }); }
  for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2; cone(sc, 0.02, 0.09, 0x5a3a20, [-2.35 + Math.cos(a) * 0.09, 1.78, Math.sin(a) * 0.09], [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6]); }
  const ne = B.part('neck', 'العنق', 'منطقة نمو خلف الرأس تتكون منها القطع الجديدة باستمرار.', [-1, 0.5, 0.3], 0.4);
  tube(ne, [[-2.33, 1.35, 0], [-2.2, 1.1, 0], [-1.95, 0.95, 0]], 0.06, C, { ei: 0.25 }, 12);
  const pr = B.part('segments', 'القطع', 'يتبع العنق سلسلة من القطع، تحوي كل قطعة أعضاء تكاثر ذكرية وأنثوية (خنثى)؛ وعندما تمتلئ القطعة الناضجة بالبيوض المخصبة تنفصل وتخرج مع براز العائل.', [0.5, -1, 0.3], 0.5);
  let last = null;
  for (let i = 0; i < N; i++) { const p = P(i), q = P(i + 1), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0], len = Math.hypot(q[0] - p[0], q[1] - p[1]), ang = Math.atan2(q[1] - p[1], q[0] - p[0]), s = 0.1 + i * 0.03; box(pr, len * 0.94, s * 2.0, 0.06, C, m, [0, 0, ang], { ei: 0.22 }); if (i > 3) { sph(pr, s * 0.32, 0xc05a7a, [m[0] - Math.cos(ang) * len * 0.2, m[1] - Math.sin(ang) * len * 0.2, 0.06], null, { ei: 0.35 }); sph(pr, s * 0.26, 0x5a7ac0, [m[0] + Math.cos(ang) * len * 0.2, m[1] + Math.sin(ang) * len * 0.2, 0.06], null, { ei: 0.35 }); } last = q; }
  const eg = B.part('eggs', 'قطعة ناضجة مليئة بالبيوض', 'تنفصل القطع الناضجة وتخرج مع البراز؛ فإذا أكلها حيوان كالخنزير أو البقر فقست البيوض وتكونت يرقات تستقر في عضلاته، وتصل إلى الإنسان عند أكل لحم غير مطبوخ جيداً.', [1, -1, 0.3], 0.5);
  const lp = [last[0] + 0.6, last[1] + 0.1, 0];
  box(eg, 0.85, 0.36, 0.06, C, lp, [0, 0, 0.3], { ei: 0.22, op: 0.85 });
  for (let k = 0; k < 14; k++) sph(eg, 0.04, 0x8a5a2a, [lp[0] + (k % 7 - 3) * 0.1, lp[1] + (k < 7 ? 0.07 : -0.07) + (k % 7 - 3) * 0.03, 0.06], null, { ei: 0.3 });
  calloutS(sc, 'الرأس: ممصات وخطاطيف', [-2.2, 1.6, 0.1], [-1.15, 2.05, 0.5], { w: 1.45 });
  calloutS(ne, 'العنق', [-2.2, 1.1, 0.05], [-2.4, 0.45, 0.5], { w: 0.72 });
  calloutS(pr, 'القطع', P(4), [-0.6, -1.05, 0.5], { w: 0.72 });
  calloutS(pr, 'أعضاء تكاثر ذكرية وأنثوية', P(6), [0.9, -1.45, 0.5], { w: 1.5 });
  calloutS(eg, 'قطعة ناضجة بالبيوض', lp, [1.9, 1.2, 0.5], { w: 1.25 });
  labelsOnTop(B);
});

/* 7-1 دورة حياة دودة البلهارسيا (الشكل ٧-٥) */
def('schisto_cycle', 'دورة حياة دودة البلهارسيا', B => {
  const P = { hum: [-2.3, 0.9], egg: [0, 1.5], mir: [2.3, 0.9], snl: [2.3, -0.9], cer: [0, -1.45], skin: [-2.3, -0.9] };
  const H = 'rgba(160,35,60,0.92)', W = 'rgba(25,90,160,0.92)';
  const tag = (g, t, p, dy, bg, w) => g.add(tagLabel(t, { pos: [p[0], p[1] + dy, 0.4], w: w || 1.35, bg: bg }));
  const hu = B.part('human', 'الديدان البالغة في الإنسان (العائل الأساسي)', 'تتزاوج الديدان البالغة في الأوعية الدموية لأمعاء الإنسان أو مثانته، وتضع الأنثى البيوض فتخرج مع البراز أو البول.', [-1, 1, 0.3], 0.5);
  tube(hu, [[P.hum[0] - 0.45, P.hum[1] - 0.1, 0], [P.hum[0], P.hum[1] + 0.12, 0], [P.hum[0] + 0.45, P.hum[1] - 0.05, 0]], 0.07, 0x8a3a5a, { ei: 0.3 }, 20);
  tube(hu, [[P.hum[0] - 0.3, P.hum[1] - 0.05, 0.05], [P.hum[0], P.hum[1] + 0.08, 0.05], [P.hum[0] + 0.3, P.hum[1] - 0.02, 0.05]], 0.03, 0xd06a8a, { ei: 0.3 }, 20);
  cyl(hu, 0.28, 0.28, 1.0, 0xc04040, [P.hum[0], P.hum[1], -0.2], [0, 0, PI / 2], { op: 0.25, ei: 0.3 });
  tag(hu, 'الديدان البالغة في دم الإنسان', P.hum, 0.55, H, 1.7);
  const eg = B.part('eggs', 'البيوض في الماء', 'تصل البيوض إلى الماء العذب مع الفضلات، فتفقس وتخرج منها يرقات.', [0, 1, 0.3], 0.5);
  [[-0.25, 0], [0, 0.08], [0.25, -0.02]].forEach(q => { sph(eg, 0.1, 0xd8c890, [P.egg[0] + q[0], P.egg[1] + q[1], 0], [1.4, 0.9, 0.9], { ei: 0.3 }); cone(eg, 0.025, 0.08, 0xd8c890, [P.egg[0] + q[0] + 0.14, P.egg[1] + q[1] + 0.03, 0], [0, 0, -1.2]); });
  tag(eg, 'بيوض تصل إلى الماء', P.egg, 0.42, W, 1.25);
  const mi = B.part('miracidium', 'يرقة هدبية تسبح', 'تفقس البيوض في الماء إلى يرقات هدبية تسبح بحثاً عن نوع معين من القواقع (العائل الوسيط).', [1, 1, 0.3], 0.5);
  sph(mi, 0.16, 0xd0a060, [P.mir[0], P.mir[1], 0], [1.6, 0.9, 0.9], { ei: 0.3 });
  for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2; link(mi, [P.mir[0] + Math.cos(a) * 0.25, P.mir[1] + Math.sin(a) * 0.14, 0], [P.mir[0] + Math.cos(a) * 0.33, P.mir[1] + Math.sin(a) * 0.19, 0], 0.006, 0xf0e0b0); }
  tag(mi, 'يرقة هدبية', P.mir, 0.42, W, 0.85);
  const sn = B.part('snail', 'القوقع: العائل الوسيط', 'تدخل اليرقة القوقع وتتكاثر لاجنسياً، فتنتج يرقات ذات ذيل تخرج إلى الماء.', [1, -1, 0.3], 0.5);
  sph(sn, 0.3, 0x8a5a2a, [P.snl[0] + 0.05, P.snl[1] + 0.1, 0], null, { ei: 0.25 });
  tor(sn, 0.17, 0.06, 0x6a3a1a, [P.snl[0] + 0.05, P.snl[1] + 0.1, 0.22], null, { ei: 0.25 });
  sph(sn, 0.18, 0xb0906a, [P.snl[0] - 0.15, P.snl[1] - 0.18, 0], [2.2, 0.6, 0.8], { ei: 0.25 });
  tag(sn, 'القوقع (عائل وسيط)', P.snl, -0.55, W, 1.15);
  const ce = B.part('cercaria', 'يرقات ذات ذيل مشقوق', 'تخرج من القوقع يرقات ذات ذيل تسبح في الماء العذب حتى تجد إنساناً.', [0, -1, 0.3], 0.5);
  [[-0.3, 0.05], [0.25, -0.05]].forEach(q => { sph(ce, 0.09, 0xd0a060, [P.cer[0] + q[0], P.cer[1] + q[1], 0], [1.5, 1, 1], { ei: 0.3 }); tube(ce, [[P.cer[0] + q[0] + 0.12, P.cer[1] + q[1], 0], [P.cer[0] + q[0] + 0.32, P.cer[1] + q[1] + 0.03, 0], [P.cer[0] + q[0] + 0.45, P.cer[1] + q[1] + 0.08, 0]], 0.02, 0xd0a060, { ei: 0.3 }, 10); });
  tag(ce, 'يرقات بذيل في الماء', P.cer, -0.45, W, 1.25);
  const sk = B.part('skin', 'اختراق جلد الإنسان', 'تخترق اليرقات جلد الإنسان عند ملامسة الماء الملوث، ثم تنتقل في الدم وتنمو إلى ديدان بالغة؛ والوقاية بعدم السباحة أو الخوض في المياه الملوثة.', [-1, -1, 0.3], 0.5);
  box(sk, 0.9, 0.12, 0.4, 0xe0b090, [P.skin[0], P.skin[1] + 0.1, 0], null, { ei: 0.25 });
  box(sk, 0.9, 0.25, 0.4, 0xc08070, [P.skin[0], P.skin[1] - 0.08, 0], null, { ei: 0.25 });
  sph(sk, 0.07, 0xd0a060, [P.skin[0] + 0.05, P.skin[1] + 0.12, 0.1], [1.5, 1, 1], { ei: 0.3 });
  tag(sk, 'تخترق جلد الإنسان', P.skin, -0.55, H, 1.2);
  const A = 0xffc233;
  arrow3(hu, [P.hum[0] + 0.6, P.hum[1] + 0.2, 0], [P.egg[0] - 0.55, P.egg[1], 0], A);
  arrow3(eg, [P.egg[0] + 0.5, P.egg[1] - 0.05, 0], [P.mir[0] - 0.4, P.mir[1] + 0.1, 0], A);
  arrow3(mi, [P.mir[0], P.mir[1] - 0.3, 0], [P.snl[0], P.snl[1] + 0.5, 0], A);
  arrow3(sn, [P.snl[0] - 0.55, P.snl[1] - 0.2, 0], [P.cer[0] + 0.85, P.cer[1], 0], A);
  arrow3(ce, [P.cer[0] - 0.55, P.cer[1], 0], [P.skin[0] + 0.55, P.skin[1] - 0.05, 0], A);
  arrow3(sk, [P.skin[0], P.skin[1] + 0.35, 0], [P.hum[0], P.hum[1] - 0.35, 0], A);
  B.root.add(tagLabel('الإنسان: العائل الأساسي', { pos: [-1.0, 0.15, 0.4], w: 1.45, bg: H }));
  B.root.add(tagLabel('القوقع: العائل الوسيط', { pos: [1.0, -0.2, 0.4], w: 1.4, bg: W }));
  labelsOnTop(B);
});

/* 7-2 الدودة الأسطوانية (الشكل ٧-٨) */
def('roundworm_3d', 'الدودة الأسطوانية (تجويف جسمي كاذب)', B => {
  const L = 4.2, Rd = 0.42, X0 = -L / 2;
  const wl = B.part('wall', 'جدار الجسم والعضلات الطولية', 'للديدان الأسطوانية عضلات تمتد على طول جسمها؛ يسبب انقباضها وانبساطها حركة منجلية تشبه تلوي الخيط، لأنها تدفع الجسم عكس اتجاه سائل التجويف.', [0, 1, 0], 0.4);
  add(wl, new THREE.CylinderGeometry(Rd, Rd, L, 36, 1, true, PI * 0.25, PI * 1.5), mat(0xc8a878, { side: THREE.DoubleSide, op: 0.85, ei: 0.2 }), [0, 0, 0], [0, 0, PI / 2]);
  cone(wl, Rd, 0.5, 0xc8a878, [X0 - 0.25, 0, 0], [0, 0, PI / 2], { ei: 0.2 }); cone(wl, Rd, 0.5, 0xc8a878, [-X0 + 0.25, 0, 0], [0, 0, -PI / 2], { ei: 0.2 });
  for (let k = 0; k < 4; k++) { const a = PI * 0.4 + k * PI * 0.35; cyl(wl, 0.06, 0.06, L * 0.95, 0x9a3a3a, [0, Math.cos(a) * (Rd - 0.07), Math.sin(a) * (Rd - 0.07)], [0, 0, PI / 2], { ei: 0.3 }); }
  const ps = B.part('pseudocoel', 'التجويف الجسمي الكاذب (هيكل دعامي مائي)', 'التجويف الجسمي الكاذب مملوء بسائل يعمل هيكلاً دعامياً مائياً: سائل داخل مكان مغلق يعطي صلابة وقوة للعضلات للعمل في الاتجاه المعاكس.', [0, 0.5, 1], 0.5);
  cyl(ps, Rd - 0.1, Rd - 0.1, L * 0.96, 0x3fa8d0, [0, 0, 0], [0, 0, PI / 2], { op: 0.22, ei: 0.35 });
  const gu = B.part('gut', 'القناة الهضمية: من الفم إلى الشرج', 'قناة هضمية باتجاه واحد تبدأ بالفم وتنتهي بفتحة الشرج؛ أي أنبوب داخل أنبوب.', [0, -1, 0.4], 0.5);
  cyl(gu, 0.1, 0.1, L * 0.95, 0xc09030, [0, -0.02, 0], [0, 0, PI / 2], { ei: 0.3 });
  cyl(gu, 0.14, 0.11, 0.5, 0xd07040, [X0 + 0.15, -0.02, 0], [0, 0, PI / 2], { ei: 0.3 });
  sph(gu, 0.07, 0x2a1a10, [X0 - 0.48, 0, 0]); sph(gu, 0.06, 0x2a1a10, [-X0 + 0.48, 0, 0]);
  const rp = B.part('repro', 'أعضاء التكاثر', 'الجنس منفصل في معظم الديدان الأسطوانية، والإخصاب داخلي، وتضع الأنثى آلاف البيوض.', [0.5, 1, 0.4], 0.5);
  tube(rp, [[-0.8, 0.18, 0.05], [-0.2, 0.25, 0.15], [0.4, 0.15, 0.1], [1.1, 0.22, -0.05]], 0.04, 0xd06aa0, { ei: 0.35 }, 30);
  calloutS(gu, 'الفم', [X0 - 0.48, 0, 0.05], [X0 - 0.4, 0.75, 0.5], { w: 0.72 });
  calloutS(gu, 'البلعوم', [X0 + 0.15, -0.02, 0.12], [X0 + 0.2, -0.85, 0.5], { w: 0.72 });
  calloutS(gu, 'الأمعاء', [0.4, -0.02, 0.1], [0.5, -0.85, 0.5], { w: 0.72 });
  calloutS(gu, 'الشرج', [-X0 + 0.48, 0, 0.05], [-X0 + 0.35, -0.75, 0.5], { w: 0.72 });
  calloutS(ps, 'تجويف جسمي كاذب', [-0.6, 0.2, 0.25], [-0.75, 0.95, 0.5], { w: 1.1 });
  calloutS(wl, 'عضلات طولية', [0.9, Math.cos(PI * 0.75) * (Rd - 0.07), Math.sin(PI * 0.75) * (Rd - 0.07)], [1.2, 0.95, 0.5], { w: 0.85 });
  labelsOnTop(B);
});

/* 7-2 الدوارات (العجليات) (الشكل ٧-١١) */
def('rotifer', 'الدوارات (العجليات)', B => {
  const C = 0xa8c8a0;
  const bo = B.part('body', 'الجسم وتجويفه الكاذب', 'الدوارات صغيرة جداً (0.1 – 0.5 mm)، تشبه الديدان الأسطوانية في التناظر الجانبي والتجويف الجسمي الكاذب وقناة هضمية لها فتحتان: الفم والشرج.', [0, -1, 0.3], 0.4);
  sph(bo, 0.7, C, [0, 0, 0], [0.85, 1.25, 0.7], { op: 0.4, ei: 0.25 });
  const ci = B.part('cilia', 'حلقتا الأهداب', 'تستعمل الدوارات حلقتين من الأهداب في مقدمة جسمها للحركة وللإمساك بالطلائعيات والمواد العضوية للتغذي؛ ومن حركتها جاء اسم «حاملة العجل».', [0, 1, 0], 0.5);
  [-0.32, 0.32].forEach(x => { tor(ci, 0.28, 0.05, C, [x, 1.0, 0], [PI / 2, 0, 0], { ei: 0.3 }); for (let k = 0; k < 18; k++) { const a = k / 18 * PI * 2; link(ci, [x + Math.cos(a) * 0.28, 1.03, Math.sin(a) * 0.28], [x + Math.cos(a) * 0.36, 1.18, Math.sin(a) * 0.36], 0.008, 0xf0f8e0, { ei: 0.4 }); } });
  const gu = B.part('gut', 'القناة الهضمية', 'تمتد القناة الهضمية من الفم بين حلقتي الأهداب إلى الشرج قرب القدم.', [1, 0, 0.4], 0.5);
  tube(gu, [[0, 0.9, 0], [0, 0.5, 0.05], [0.05, 0, 0.1], [0, -0.45, 0.05], [0, -0.75, 0]], 0.08, 0x2f8a3a, { ei: 0.35 }, 30);
  sph(gu, 0.2, 0x2f8a3a, [0.05, 0.05, 0.1], null, { ei: 0.35 });
  const ey = B.part('eye', 'البقعة العينية والمجسات الحسية', 'توجد في منطقة الرأس بقعة عينية ومجسات حسية.', [-1, 1, 0.3], 0.4);
  sph(ey, 0.07, 0xd02020, [-0.12, 0.8, 0.45], null, { ei: 0.5 });
  const ft = B.part('foot', 'القدم', 'قدم في مؤخرة الجسم تنتهي بزائدتين تساعد على الالتصاق.', [0, -1, 0], 0.4);
  cyl(ft, 0.13, 0.07, 0.6, C, [0, -1.1, 0], null, { op: 0.6, ei: 0.25 });
  [-0.07, 0.07].forEach(x => cone(ft, 0.05, 0.25, C, [x, -1.5, 0], [PI, 0, 0], { ei: 0.25 }));
  calloutS(ci, 'حلقتا الأهداب', [0.6, 1.1, 0], [1.4, 1.5, 0.5], { w: 0.95 });
  calloutS(ey, 'بقعة عينية', [-0.12, 0.8, 0.45], [-1.3, 1.2, 0.5], { w: 0.75 });
  calloutS(gu, 'القناة الهضمية', [0.08, 0.05, 0.3], [1.3, 0.25, 0.5], { w: 0.95 });
  calloutS(bo, 'تجويف جسمي كاذب', [-0.5, -0.3, 0.2], [-1.4, -0.5, 0.5], { w: 1.1 });
  calloutS(ft, 'القدم', [0.1, -1.2, 0.05], [0.95, -1.4, 0.5], { w: 0.72 });
  labelsOnTop(B);
});

/* 7-3 تركيب الرخويات (الشكل ٧-١٤) */
def('mollusk_plan', 'المستوى العام لبناء جسم الرخويات', B => {
  const sh = B.part('shell', 'الصدفة', 'تفرز العباءة كربونات الكالسيوم التي تكوّن الصدفة الواقية عند بعض الرخويات.', [0, 1, 0], 0.6);
  add(sh, new THREE.SphereGeometry(1.5, 40, 16, PI * 0.75, PI * 1.5, 0, PI * 0.45), mat(0x5a3a1a, { side: THREE.DoubleSide, ei: 0.2 }), [0, -0.3, 0], null, [1.25, 0.9, 0.75]);
  const ma = B.part('mantle', 'العباءة وتجويف العباءة', 'العباءة غشاء يحيط بالأعضاء الداخلية للرخويات ويفرز الصدفة، وبينها وبين الجسم تجويف العباءة الذي توجد فيه الخياشيم.', [-1, 0.5, 0.4], 0.5);
  add(ma, new THREE.SphereGeometry(1.38, 40, 16, PI * 0.75, PI * 1.5, 0, PI * 0.45), mat(0x904050, { side: THREE.DoubleSide, op: 0.75, ei: 0.25 }), [0, -0.3, 0], null, [1.25, 0.88, 0.73]);
  const gi = B.part('gills', 'الخياشيم', 'تراكيب ريشية رقيقة في تجويف العباءة لتبادل الغازات في الرخويات المائية.', [-1, 0, 0.6], 0.5);
  for (let k = 0; k < 7; k++) box(gi, 0.05, 0.4, 0.3, 0xc04060, [-1.25 + k * 0.08, 0.0, 0.2], [0, 0, 0.2], { ei: 0.35 });
  const ft = B.part('foot', 'القدم العضلية', 'قدم عضلية تستعمل في الحركة أو الحفر أو الإمساك بالفريسة، وتتنوع بين الطوائف.', [0, -1, 0.3], 0.5);
  sph(ft, 1, 0x9a6a40, [0, -0.6, 0], [1.75, 0.35, 0.65], { ei: 0.22 });
  const hd = B.part('radula', 'الفم والطاحنة', 'يوجد داخل فم معظم الرخويات تركيب يشبه اللسان يسمى الطاحنة، عليه صفوف من الأسنان لكشط الطعام.', [1, 0, 0.5], 0.5);
  sph(hd, 0.28, 0xd0a070, [1.65, -0.35, 0], null, { ei: 0.22 });
  box(hd, 0.32, 0.04, 0.16, 0x5a3a20, [1.8, -0.45, 0.12], [0, 0, -0.3], { ei: 0.3 });
  for (let k = 0; k < 6; k++) cone(hd, 0.015, 0.05, 0xf0f0e0, [1.68 + k * 0.05, -0.39 - k * 0.015, 0.2], null);
  const io = B.part('organs', 'القلب والنفريديا والقناة الهضمية', 'للرخويات قلب بحجرات ضمن جهاز دوران مفتوح في معظمها، ونفريديا تخلّص الجسم من الفضلات، وقناة هضمية لها فتحتان: فم وشرج.', [0, 1, 0.6], 0.4);
  sph(io, 0.16, 0xd02040, [0.2, 0.45, 0.15], null, { ei: 0.4 });
  sph(io, 0.13, 0x6a8a2a, [-0.35, 0.4, 0.15], null, { ei: 0.4 });
  tube(io, [[1.6, -0.3, 0], [1.0, 0.0, 0.1], [0.4, 0.15, 0.15], [-0.4, 0.05, 0.15], [-1.1, -0.15, 0.1]], 0.06, 0xd0a020, { ei: 0.35 }, 30);
  calloutS(sh, 'الصدفة', [0.5, 0.95, 0.4], [0.6, 1.65, 0.5], { w: 0.72 });
  calloutS(ma, 'العباءة', [-0.9, 0.65, 0.45], [-1.6, 1.4, 0.5], { w: 0.72 });
  calloutS(gi, 'الخياشيم (في تجويف العباءة)', [-1.2, 0.1, 0.35], [-2.0, 0.55, 0.5], { w: 1.6 });
  calloutS(ft, 'القدم العضلية', [-0.6, -0.8, 0.35], [-1.3, -1.35, 0.5], { w: 0.9 });
  calloutS(hd, 'الطاحنة', [1.8, -0.45, 0.2], [2.2, -1.0, 0.5], { w: 0.72 });
  calloutS(io, 'القلب', [0.2, 0.45, 0.3], [0.9, 1.25, 0.5], { w: 0.72 });
  calloutS(io, 'النفريديا', [-0.35, 0.4, 0.3], [-0.35, 1.35, 0.5], { w: 0.72 });
  calloutS(io, 'القناة الهضمية', [0.8, 0.05, 0.2], [1.6, 0.55, 0.5], { w: 0.9 });
  labelsOnTop(B);
});

/* 7-3 الحبار (رأسية القدم) */
def('squid_3d', 'الحبار (رأسية القدم)', B => {
  const C = 0xb0505a, R = rng(8);
  const ma = B.part('mantle', 'العباءة (الجسم)', 'في رأسيات القدم تحيط العباءة العضلية بالأعضاء الداخلية، ولها صدفة داخلية صغيرة في الحبار، وجهاز دوران مغلق يناسب حركتها السريعة.', [0, 1, 0], 0.5);
  sph(ma, 1, C, [0, 0.9, 0], [0.45, 1.25, 0.45], { ei: 0.22 });
  [-1, 1].forEach(s => { const f = sph(ma, 0.35, C, [s * 0.38, 1.85, 0], [0.9, 0.5, 0.12], { ei: 0.22 }); f.rotation.z = -s * 0.5; });
  const hd = B.part('head', 'الرأس والعينان', 'لرأسيات القدم عيون معقدة ودماغ كبير، فهي من أذكى اللافقاريات.', [1, 0, 0.4], 0.4);
  sph(hd, 0.35, C, [0, -0.45, 0], [1, 0.9, 1], { ei: 0.22 });
  [-1, 1].forEach(s => { sph(hd, 0.12, 0xf0f0f0, [s * 0.27, -0.4, 0.12]); sph(hd, 0.07, 0x101010, [s * 0.32, -0.4, 0.15]); });
  const ar = B.part('arms', 'الأذرع واللوامس بممصات', 'قدم رأسيات القدم مقسمة إلى أذرع ولوامس عليها ممصات؛ للحبار ثمانية أذرع ولامستان أطول.', [0, -1, 0], 0.5);
  for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2, pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([Math.cos(a) * (0.15 + t * 0.35), -0.7 - t * 1.1, Math.sin(a) * (0.15 + t * 0.35)]); } tube(ar, pts, 0.05 - 0.0, C, { ei: 0.22 }, 20); for (let i = 2; i < 8; i += 2) sph(ar, 0.025, 0xf0d0c0, [pts[i][0] * 1.08, pts[i][1], pts[i][2] * 1.08], null, { ei: 0.3 }); }
  [-1, 1].forEach(s => { const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([s * (0.1 + t * 0.6), -0.7 - t * 1.5, 0.15]); } tube(ar, pts, 0.03, C, { ei: 0.22 }, 20); sph(ar, 0.08, C, pts[10], [1, 1.6, 1], { ei: 0.22 }); });
  const si = B.part('siphon', 'السيفون (الدفع النفاث)', 'تدفع رأسيات القدم الماء بقوة من تجويف العباءة عبر أنبوب يسمى السيفون فتندفع في الاتجاه المعاكس، كما يندفع الصاروخ بخروج الغازات.', [1, -0.5, 0.6], 0.5);
  cyl(si, 0.06, 0.1, 0.4, 0x8a3a42, [0.15, -0.15, 0.35], [0.9, 0, -0.3], { ei: 0.3 });
  const jet = [];
  for (let i = 0; i < 8; i++) { const s = sph(si, 0.035, 0x7fd0ff, [0, 0, 0], null, { op: 0.7, ei: 0.5 }); s.userData.o = R(); jet.push(s); }
  const ink = B.part('ink', 'كيس الحبر', 'تطلق رأسيات القدم حبراً داكناً للتمويه والهرب من المفترسات.', [-1, 0, 0.5], 0.4);
  sph(ink, 0.14, 0x1a1a2a, [-0.12, 0.25, 0.3], [1, 1.4, 1], { ei: 0.2 });
  calloutS(ma, 'العباءة', [0.4, 1.0, 0.2], [1.2, 1.4, 0.5], { w: 0.72 });
  calloutS(hd, 'العين', [0.32, -0.4, 0.2], [1.2, -0.25, 0.5], { w: 0.72 });
  calloutS(ar, 'ذراع بممصات', [-0.4, -1.4, 0.3], [-1.4, -1.0, 0.5], { w: 0.85 });
  calloutS(ar, 'لامسة طويلة', [0.7, -2.2, 0.15], [1.45, -1.75, 0.5], { w: 0.8 });
  calloutS(si, 'السيفون', [0.22, -0.25, 0.5], [1.25, 0.55, 0.5], { w: 0.72 });
  calloutS(ink, 'كيس الحبر', [-0.12, 0.25, 0.4], [-1.2, 0.6, 0.5], { w: 0.7 });
  labelsOnTop(B);
  B.upd = t => jet.forEach(s => { const f = (t * 0.8 + s.userData.o) % 1; s.position.set(0.25 + f * 0.5, -0.2 - f * 0.3, 0.5 + f * 0.6); s.visible = f < 0.9; });
});

/* 7-4 دودة الأرض (الشكل ٧-٢٣) */
def('earthworm_3d', 'دودة الأرض (الديدان الحلقية)', B => {
  const N = 26, L = 4.6, C = 0xb06a5a, x = i => -L / 2 + (i + 0.5) * L / N;
  const se = B.part('segments', 'الحلقات والهلب', 'جسم الديدان الحلقية مقسم إلى حلقات متشابهة تمكّنها من مرونة الحركة؛ ولكل حلقة أشواك صغيرة تسمى الهلب تثبّت الدودة في التربة أثناء الحركة.', [0, 1, 0], 0.4);
  for (let i = 0; i < N; i++) { const r = 0.32 - Math.abs(i - 9) * 0.004; add(se, new THREE.CylinderGeometry(r, r, L / N * 0.92, 28, 1, true, PI * 0.25, PI * 1.5), mat(C, { side: THREE.DoubleSide, op: 0.6, ei: 0.2 }), [x(i), 0, 0], [0, 0, PI / 2]); if (i % 2 === 0) [-1, 1].forEach(s => cone(se, 0.012, 0.08, 0xe8d0b0, [x(i), -r - 0.02, s * 0.12], [PI, 0, 0])); }
  const cl = B.part('clitellum', 'السرج', 'انتفاخ يفرز مادة مخاطية تكوّن الشرنقة التي تحمي البيوض المخصبة؛ ودودة الأرض خنثى تتبادل الحيوانات المنوية مع دودة أخرى.', [0.3, 1, 0.4], 0.5);
  add(cl, new THREE.CylinderGeometry(0.37, 0.37, 0.75, 28, 1, true, PI * 0.25, PI * 1.5), mat(0xd08a6a, { side: THREE.DoubleSide, ei: 0.25 }), [x(12), 0, 0], [0, 0, PI / 2]);
  const dg = B.part('digestive', 'القناة الهضمية: الحوصلة والقانصة', 'يمر الغذاء من الفم إلى البلعوم ثم الحوصلة (لتخزين الغذاء والتربة) ثم القانصة (كيس عضلي يطحن الغذاء) ثم الأمعاء حيث يُمتص، وتخرج الفضلات من الشرج.', [0, -1, 0.4], 0.5);
  cyl(dg, 0.08, 0.08, L * 0.95, 0xa07a40, [0, -0.05, 0], [0, 0, PI / 2], { ei: 0.3 });
  sph(dg, 0.17, 0xd0a040, [x(4), -0.05, 0], [1.4, 1, 1], { ei: 0.35 });
  sph(dg, 0.17, 0x8a5a20, [x(6), -0.05, 0], [1.2, 1, 1], { ei: 0.35 });
  cyl(dg, 0.11, 0.09, 0.4, 0xc07050, [x(1.6), -0.05, 0], [0, 0, PI / 2], { ei: 0.3 });
  const ci = B.part('circulation', 'الأوعية الدموية والقلوب الخمسة', 'لدودة الأرض جهاز دوران مغلق؛ خمسة أوعية عضلية (قلوب) في منطقة الرأس، يتجه الدم إلى الأمام في الوعاء الظهري ويعود إلى الخلف في الوعاء البطني.', [0, 1, 0.6], 0.5);
  cyl(ci, 0.025, 0.025, L * 0.95, 0xd02030, [0, 0.16, 0], [0, 0, PI / 2], { ei: 0.5 });
  cyl(ci, 0.02, 0.02, L * 0.95, 0xd02030, [0, -0.2, 0], [0, 0, PI / 2], { ei: 0.5 });
  for (let k = 0; k < 5; k++) tor(ci, 0.17, 0.025, 0xd02030, [x(2 + k * 0.6), -0.02, 0], [0, PI / 2, 0], { ei: 0.5 });
  const ne = B.part('nephridia', 'النفريديا', 'زوج من النفريديا في معظم الحلقات يخلّص الجسم من الفضلات النيتروجينية.', [0.5, -0.5, 1], 0.5);
  for (let i = 8; i < N - 2; i += 3) tube(ne, [[x(i), -0.1, 0.05], [x(i) + 0.05, -0.18, 0.18], [x(i) - 0.03, -0.24, 0.22]], 0.018, 0x3a9a5a, { ei: 0.5 }, 10);
  const nv = B.part('nerve', 'الدماغ والحبل العصبي البطني', 'عقدتان عصبيتان كبيرتان (دماغ) في الرأس متصلتان بحبل عصبي بطني فيه عقد في كل حلقة.', [-0.5, -1, 0.5], 0.4);
  sph(nv, 0.07, 0xffc233, [x(1.2), 0.08, 0], null, { ei: 0.6 });
  cyl(nv, 0.015, 0.015, L * 0.92, 0xffc233, [0.05, -0.26, 0], [0, 0, PI / 2], { ei: 0.6 });
  calloutS(dg, 'الحوصلة', [x(4), 0.1, 0.1], [x(4) - 0.3, 0.85, 0.5], { w: 0.72 });
  calloutS(dg, 'القانصة', [x(6), 0.1, 0.1], [x(6) + 0.45, 0.85, 0.5], { w: 0.72 });
  calloutS(ci, 'خمسة قلوب', [x(2.6), -0.15, 0.17], [x(2.6) - 0.3, -0.85, 0.5], { w: 0.75 });
  calloutS(ci, 'الوعاء الظهري', [x(16), 0.16, 0.05], [x(16), 0.85, 0.5], { w: 0.85 });
  calloutS(cl, 'السرج', [x(12), 0.37, 0], [x(12) - 0.2, 0.85, 0.5], { w: 0.72 });
  calloutS(ne, 'نفريديا', [x(17), -0.24, 0.22], [x(17) + 0.2, -0.85, 0.5], { w: 0.72 });
  calloutS(se, 'الهلب', [x(22), -0.34, 0.12], [x(22) + 0.2, -0.85, 0.5], { w: 0.72 });
  calloutS(nv, 'حبل عصبي بطني', [x(10), -0.26, 0.05], [x(9), -0.85, 0.5], { w: 0.95 });
  labelsOnTop(B);
});

/* مراجعة الفصل ٧: مقارنة شعب الديدان الثلاث */
def('worm_compare', 'مقارنة الديدان المفلطحة والأسطوانية والحلقية', B => {
  const X = [-2.1, 0, 2.1], D = 0.5, EC = 0x1a4a90, ME = 0x902030, EN = 0x8a6010, FL = 0x1a6a90;
  const head = (g, x, t, bg) => g.add(tagLabel(t, { pos: [x, 1.25, 0.4], w: 1.3, bg: bg }));
  const foot = (g, x, t1, t2) => { g.add(tagLabel(t1, { pos: [x, -1.25, 0.4], w: 1.35, bg: 'rgba(15,35,60,0.92)' })); g.add(tagLabel(t2, { pos: [x, -1.62, 0.4], w: 1.35, bg: 'rgba(15,35,60,0.92)' })); };
  const fw = B.part('flat', 'الديدان المفلطحة', 'عديمة التجويف الجسمي، جسم رقيق مسطح، قناة هضمية بفتحة واحدة، وتنتشر المواد بالانتشار؛ مثل البلاناريا والبلهارسيا والشريطية.', [-1, 0, 0.3], 0.5);
  const fm = add(fw, new THREE.CylinderGeometry(0.9, 0.9, D, 36), mat(EC, { ei: 0.2 }), [X[0], 0, 0], [PI / 2, 0, 0]); fm.scale.set(1, 1, 0.38);
  const fi = add(fw, new THREE.CylinderGeometry(0.84, 0.84, D + 0.02, 36), mat(ME, { ei: 0.2 }), [X[0], 0, 0], [PI / 2, 0, 0]); fi.scale.set(1, 1, 0.32);
  const fe = add(fw, new THREE.CylinderGeometry(0.3, 0.3, D + 0.04, 24), mat(EN, { ei: 0.25 }), [X[0], 0, 0], [PI / 2, 0, 0]); fe.scale.set(1, 1, 0.45);
  head(fw, X[0], 'المفلطحة', 'rgba(30,110,80,0.92)'); foot(fw, X[0], 'عديمة التجويف', 'فتحة هضم واحدة');
  const rw = B.part('round', 'الديدان الأسطوانية', 'كاذبة التجويف الجسمي، أسطوانية غير مقسمة، قناة هضمية من الفم إلى الشرج، وتتحرك حركة منجلية بالعضلات الطولية والهيكل الدعامي المائي.', [0, 1, 0.3], 0.5);
  ringMesh(rw, 0.8, 0.7, D, EC, [X[1], 0, 0]); ringMesh(rw, 0.7, 0.6, D, ME, [X[1], 0, 0]); ringMesh(rw, 0.6, 0.28, D * 0.9, FL, [X[1], 0, 0], { op: 0.35 }); ringMesh(rw, 0.28, 0.12, D, EN, [X[1], 0, 0]);
  head(rw, X[1], 'الأسطوانية', 'rgba(30,80,160,0.92)'); foot(rw, X[1], 'تجويف كاذب', 'فم وشرج · غير مقسمة');
  const an = B.part('annelid', 'الديدان الحلقية', 'حقيقية التجويف الجسمي، جسم مقسم إلى حلقات، جهاز دوران مغلق، وتتحرك بالعضلات الدائرية والطولية والهلب؛ مثل دودة الأرض والعلق.', [1, 0, 0.3], 0.5);
  for (let k = -1; k <= 1; k++) { const z = k * (D + 0.06); ringMesh(an, 0.8, 0.7, D, EC, [X[2], 0, z]); ringMesh(an, 0.7, 0.6, D, ME, [X[2], 0, z]); ringMesh(an, 0.6, 0.32, D * 0.9, FL, [X[2], 0, z], { op: 0.35 }); ringMesh(an, 0.32, 0.24, D, ME, [X[2], 0, z]); ringMesh(an, 0.24, 0.12, D, EN, [X[2], 0, z]); }
  head(an, X[2], 'الحلقية', 'rgba(150,40,70,0.92)'); foot(an, X[2], 'تجويف حقيقي', 'مقسمة إلى حلقات');
  B.root.add(tagLabel('خارجية', { pos: [-0.9, 1.75, 0.4], w: 0.55, bg: 'rgba(30,80,160,0.95)' }));
  B.root.add(tagLabel('وسطى', { pos: [0, 1.75, 0.4], w: 0.5, bg: 'rgba(150,35,55,0.95)' }));
  B.root.add(tagLabel('داخلية', { pos: [0.9, 1.75, 0.4], w: 0.55, bg: 'rgba(140,95,15,0.95)' }));
  B.root.rotation.y = -0.35;
  labelsOnTop(B);
});

/* ---------------------------------------------------------------------
 * مجسمات الفصل الثامن: المفصليات
 * ------------------------------------------------------------------- */
const C8 = { exo: 0x3a6a24, exoD: 0x24481a, gut: 0x9a6a10, heart: 0xa01828, nerve: 0xb8a020, trach: 0x2a7ab8, malp: 0xc06010, crust: 0x6a1808, crustD: 0x4a1006, spider: 0x2a180c };
const BG8 = { a: 'rgba(30,90,40,0.92)', b: 'rgba(140,45,25,0.92)', c: 'rgba(90,50,130,0.92)', d: 'rgba(25,90,160,0.92)', e: 'rgba(150,100,10,0.92)' };

/* 8-1 الجرادة: مناطق الجسم والأجهزة الداخلية (الأشكال ٨-٦، ٨-٧، ٨-١٥) */
def('insect_3d', 'الجرادة: مناطق الجسم والأجهزة الداخلية', B => {
  const OP = { op: 0.4, ei: 0.22 };
  const hd = B.part('head', 'الرأس', 'يحمل زوجاً واحداً من قرون الاستشعار، وعينين مركبتين وعيوناً بسيطة، وأجزاء الفم؛ وفم الجرادة قارض فيه زوج من الفكوك القاضمة (الفقيم) يمزق أنسجة النبات ويقطعها.', [1, 0.3, 0], 0.6);
  sph(hd, 0.36, C8.exo, [1.75, 0.12, 0], [1, 1.15, 0.9], OP);
  [1, -1].forEach(s => {
    sph(hd, 0.15, 0x1a1a10, [1.83, 0.3, 0.26 * s], [1, 1.3, 0.6], { r: 0.2, ei: 0.13 });
    tube(hd, [[1.9, 0.42, 0.1 * s], [2.3, 0.95, 0.2 * s], [2.7, 1.25, 0.3 * s]], 0.02, C8.exoD, null, 20);
    cone(hd, 0.07, 0.22, 0x3a2a10, [1.92, -0.32, 0.09 * s], [0, 0, PI]);
  });
  sph(hd, 0.04, 0x111111, [2.07, 0.3, 0]);
  const th = B.part('thorax', 'الصدر', 'ثلاث قطع ملتحمة تتصل بها ثلاثة أزواج من الأرجل وزوجا الأجنحة، وفيها عضلات الحركة القوية.', [0, 1, 0.3], 0.5);
  [1.2, 0.85, 0.5].forEach(x => sph(th, 0.36, C8.exo, [x, 0.04, 0], [0.55, 1, 0.95], OP));
  const lg = B.part('legs', 'الأرجل الستة', 'ثلاثة أزواج من الأرجل المفصلية متصلة بالصدر؛ وقد تكيفت الأرجل الخلفية للجراد للقفز، فالفخذ فيها كبير عضلي.', [0, -1, 0.3], 0.6);
  [1.2, 0.85].forEach(x => [1, -1].forEach(s => limb(lg, [[x, -0.25, 0.2 * s], [x + 0.15, -0.45, 0.55 * s], [x + 0.05, -0.75, 0.75 * s], [x + 0.2, -0.85, 0.85 * s]], 0.035, C8.exoD)));
  [1, -1].forEach(s => { link(lg, [0.5, -0.2, 0.25 * s], [0.05, 0.38, 0.55 * s], 0.075, C8.exoD); limb(lg, [[0.05, 0.38, 0.55 * s], [-0.75, -0.6, 0.65 * s], [-0.95, -0.75, 0.65 * s]], 0.035, C8.exoD); });
  const wg = B.part('wings', 'الأجنحة', 'زوجان من الأجنحة متصلان بالصدر، يتكون الجناح من طبقتين غشائيتين رقيقتين من الكايتين تقويهما عروق ثابتة؛ والحشرات هي اللافقاريات الوحيدة القادرة على الطيران.', [0, 1, 0], 0.7);
  [1, -1].forEach(s => { const w = sph(wg, 1, 0x5a7a30, [-0.5, 0.38, 0.13 * s], [1.55, 0.04, 0.22], { op: 0.5, ei: 0.13 }); w.rotation.y = -0.05 * s; });
  const ab = B.part('abdomen', 'البطن والطبلة', 'قطع متتالية تحوي معظم الأعضاء الداخلية، وعلى جانبيها الثغور التنفسية؛ وللجندب طبلة على البطن تلتقط الأصوات المحمولة في الهواء.', [-1, 0, 0.3], 0.6);
  for (let i = 0; i < 10; i++) { const x = 0.12 - i * 0.27, r = 0.34 - i * 0.014; sph(ab, r, i % 2 ? C8.exoD : C8.exo, [x, 0.02 - i * 0.012, 0], [0.62, 1, 1], OP); }
  tor(ab, 0.09, 0.02, 0xe0d090, [0.08, 0.04, 0.33], null, { ei: 0.5 });
  sph(ab, 0.08, 0xc8b878, [0.08, 0.04, 0.32], [1, 1, 0.2], { op: 0.8, ei: 0.4 });
  /* الأجهزة الداخلية */
  const rs = B.part('resp', 'الثغور التنفسية والقصبات الهوائية', 'يدخل الهواء عبر الثغور التنفسية على جانبي الجسم إلى القصبات الهوائية التي تتفرع إلى أنابيب أصغر فأصغر حتى تصل الأكسجين إلى العضلات مباشرة؛ لذا تعتمد الحشرات على الجهاز التنفسي أكثر من الدوراني في نقل الأكسجين.', [0.3, 0.2, 1], 0.6);
  tube(rs, [[1.3, 0.06, 0.18], [0.4, 0.08, 0.2], [-0.6, 0.06, 0.2], [-1.6, 0.04, 0.18], [-2.3, 0.0, 0.14]], 0.022, C8.trach, { ei: 0.4 }, 40);
  for (let i = 0; i < 8; i++) { const x = -0.15 - i * 0.27, r = 0.33 - (i + 1) * 0.014; sph(rs, 0.035, 0x0a0a0a, [x, 0.0, r * 0.97]); link(rs, [x, 0.0, r * 0.95], [x, 0.04, 0.19], 0.014, C8.trach, { ei: 0.4 }); link(rs, [x, 0.04, 0.19], [x - 0.1, 0.18, 0.08], 0.008, C8.trach, { ei: 0.4 }); link(rs, [x, 0.04, 0.19], [x - 0.1, -0.12, 0.1], 0.008, C8.trach, { ei: 0.4 }); }
  [1.2, 0.85, 0.5].forEach(x => { link(rs, [x, 0.06, 0.19], [x + 0.08, 0.22, 0.05], 0.01, C8.trach, { ei: 0.4 }); link(rs, [x, 0.06, 0.19], [x + 0.05, -0.18, 0.12], 0.01, C8.trach, { ei: 0.4 }); });
  const ci = B.part('circ', 'القلب الأنبوبي (جهاز دوران مفتوح)', 'يضخ القلب الدم عبر الأوعية إلى أجزاء الجسم، ثم يعود إليه من خلال مناطق الجسم المفتوحة؛ ويعتمد عليه الجسم في نقل الغذاء والتخلص من الفضلات أكثر من نقل الأكسجين.', [0, 1, 0.2], 0.4);
  tube(ci, [[-2.35, 0.2, 0], [-1.2, 0.25, 0], [0.2, 0.26, 0], [1.3, 0.22, 0], [1.75, 0.2, 0]], 0.03, C8.heart, { ei: 0.4 }, 40);
  for (let i = 0; i < 6; i++) sph(ci, 0.055, C8.heart, [-0.45 - i * 0.3, 0.25, 0], [1.6, 1, 1], { ei: 0.4 });
  const dg = B.part('digest', 'القناة الهضمية وأنابيب ملبيجي', 'جهاز هضم ذو اتجاه واحد (فم، أمعاء، شرج)؛ وتتصل به أنابيب ملبيجي في البطن فتجمع الفضلات من الدم وتفرغها في الأمعاء، وتحافظ على ثبات الماء في الجسم.', [0, -0.3, 1], 0.5);
  tube(dg, [[1.92, -0.2, 0], [1.6, -0.02, 0], [1.1, 0.0, 0], [0.4, -0.02, 0], [-0.3, -0.04, 0], [-1.4, -0.06, 0], [-2.6, -0.08, 0]], 0.06, C8.gut, { ei: 0.35 }, 50);
  sph(dg, 0.17, C8.gut, [1.05, 0.0, 0], [1.4, 1, 1], { ei: 0.35 });
  for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; tube(dg, [[-0.3, -0.04, 0], [-0.5, -0.04 + Math.cos(a) * 0.15, Math.sin(a) * 0.15], [-0.85, -0.04 + Math.cos(a + 1) * 0.12, Math.sin(a + 1) * 0.12], [-1.15, -0.04 + Math.cos(a + 2) * 0.1, Math.sin(a + 2) * 0.1]], 0.012, C8.malp, { ei: 0.45 }, 20); }
  const nv = B.part('nerve', 'الدماغ والحبل العصبي البطني', 'سلسلة مزدوجة من العقد العصبية تمتد على طول السطح البطني، ويتكون الدماغ من اندماج عقدتين عصبيتين في الرأس؛ ولكل قطعة عقدة تنظم سلوكها والدماغ يستطيع تثبيط عملها جميعاً.', [0, -1, 0], 0.4);
  sph(nv, 0.1, C8.nerve, [1.75, 0.24, 0], [1.2, 0.8, 1.4], { ei: 0.45 });
  tube(nv, [[1.75, 0.2, 0], [1.6, -0.22, 0], [1.0, -0.27, 0], [-0.4, -0.26, 0], [-2.2, -0.2, 0]], 0.018, C8.nerve, { ei: 0.45 }, 40);
  for (let i = 0; i < 9; i++) sph(nv, 0.04, C8.nerve, [1.3 - i * 0.4, -0.27 + (i > 3 ? (i - 3) * 0.01 : 0), 0], [1.3, 1, 1.4], { ei: 0.5 });
  /* التسميات */
  calloutS(hd, 'العين المركبة', [1.85, 0.32, 0.36], [1.5, 1.25, 0.5], { w: 0.95 });
  calloutS(hd, 'قرن الاستشعار', [2.5, 1.1, 0.25], [3.15, 0.55, 0.5], { w: 0.95 });
  calloutS(hd, 'الفقيم (فم قارض)', [1.92, -0.38, 0.1], [2.05, -1.15, 0.5], { w: 1.1 });
  calloutS(ab, 'الطبلة', [0.08, 0.04, 0.34], [0.3, 1.25, 0.5], { w: 0.72 });
  calloutS(rs, 'ثغور تنفسية', [-0.69, 0.0, 0.31], [-0.85, 1.25, 0.5], { w: 0.9 });
  calloutS(ci, 'قلب أنبوبي', [-1.95, 0.25, 0.06], [-2.1, 1.25, 0.5], { w: 0.9 });
  calloutS(rs, 'قصبات هوائية', [0.4, 0.08, 0.22], [0.85, -1.15, 0.5], { w: 0.95 });
  calloutS(dg, 'أنابيب ملبيجي', [-0.85, -0.1, 0.12], [-0.5, -1.15, 0.5], { w: 0.95 });
  calloutS(nv, 'حبل عصبي بطني', [-1.7, -0.22, 0.05], [-1.95, -1.15, 0.5], { w: 1.0 });
  [['الرأس', 1.75, BG8.a], ['الصدر', 0.85, BG8.e], ['البطن', -1.15, BG8.c]].forEach(r => B.root.add(tagLabel(r[0], { pos: [r[1], -1.65, 0.5], w: 0.72, bg: r[2] })));
  labelsOnTop(B);
});

/* 8-1 الهيكل الخارجي والزوائد المفصلية والانسلاخ (الشكلان ٨-٣، ٨-٤) */
def('exo_molt', 'الهيكل الخارجي والمفصل والانسلاخ', B => {
  const EXO = 0x3a2208, MUS = 0xa02a30, X0 = -1.65;
  const seg = (g, x1, x2) => { const L = x2 - x1; add(g, new THREE.CylinderGeometry(0.32, 0.32, L, 32, 1, true, PI * 0.25, PI * 1.5), mat(EXO, { side: THREE.DoubleSide, ei: 0.13 }), [(x1 + x2) / 2, 0, 0], [0, 0, PI / 2]); };
  const ex = B.part('exo', 'الهيكل الخارجي', 'غطاء صلب من الكايتين (مادة غير حية) يحمي الجسم ويمنع جفافه ويدعمه، وترتبط به العضلات من الداخل؛ لكنه لا ينمو مع نمو الحيوان.', [0, 1, 0], 0.4);
  seg(ex, -3.05, X0 - 0.06);
  const pv = new THREE.Group(); pv.position.set(X0, 0, 0);
  const pg = new THREE.Group(); pg.position.set(-X0, 0, 0); pv.add(pg); ex.add(pv);
  seg(pg, X0 + 0.06, -0.3); cone(pg, 0.32, 0.4, EXO, [-0.1, 0, 0], [0, 0, -PI / 2], { ei: 0.13 });
  const jn = B.part('joint', 'المفصل (غشاء مرن)', 'تلتقي قطعتا الزائدة عند غشاء رقيق مرن يسمح بالانثناء؛ وينثني المفصل في اتجاه واحد فقط كمفصل الباب، وهذا يمكّن الحيوان ذا الهيكل الصلب من الحركة.', [0, -1, 0.3], 0.4);
  cyl(jn, 0.27, 0.27, 0.14, 0xd8b070, [X0, 0, 0], [0, 0, PI / 2], { op: 0.75, ei: 0.13 });
  const ms = B.part('muscles', 'العضلات القابضة والباسطة', 'ترتبط عضلات المفصليات بالسطح الداخلي للهيكل الخارجي؛ فإذا انقبضت العضلة القابضة انثنت الزائدة، وإذا انقبضت الباسطة استقامت.', [0, 0, 1], 0.4);
  sph(ms, 0.1, MUS, [-2.35, 0.12, 0], [5, 1, 1], { ei: 0.35 });
  sph(ms, 0.1, MUS, [-2.35, -0.14, 0], [5, 1.2, 1], { ei: 0.35 });
  sph(ms, 0.04, 0xe0d0b0, [-2.85, 0.27, 0]); sph(ms, 0.04, 0xe0d0b0, [-2.85, -0.27, 0]);
  link(ms, [-2.85, 0.27, 0], [-2.8, 0.14, 0], 0.015, 0xe0d0b0); link(ms, [-2.85, -0.27, 0], [-2.8, -0.15, 0], 0.015, 0xe0d0b0);
  link(pg, [-1.9, 0.12, 0], [X0 + 0.25, 0.27, 0], 0.015, 0xe0d0b0); link(pg, [-1.9, -0.14, 0], [X0 + 0.25, -0.27, 0], 0.015, 0xe0d0b0);
  sph(pg, 0.04, 0xe0d0b0, [X0 + 0.25, 0.27, 0]); sph(pg, 0.04, 0xe0d0b0, [X0 + 0.25, -0.27, 0]);
  /* الانسلاخ */
  const OLD = 0x8a6a30, NEW = 0x1a5a30, M0 = 1.75;
  const ol = B.part('old', 'الهيكل القديم يتشقق', 'تفرز غدد في الجلد سائلاً يطرّي الهيكل القديم في أثناء تكوّن الجديد تحته، ثم يزداد حجم السائل فيزداد الضغط على الهيكل القديم فيتشقق ويُطرح (كتجمد الماء في وعاء زجاجي مغلق).', [1, 1, 0], 0.4);
  sph(ol, 0.42, OLD, [M0 + 0.55, 0, 0], [1.3, 0.85, 0.85], { op: 0.32, ei: 0.13 });
  for (let i = 0; i < 4; i++) sph(ol, 0.36 - i * 0.04, OLD, [M0 - 0.1 - i * 0.32, -0.02 * i, 0], [0.7, 0.85, 0.85], { op: 0.32, ei: 0.13 });
  tube(ol, [[M0 + 1.0, 0.36, 0], [M0 + 0.7, 0.4, 0.04], [M0 + 0.35, 0.33, -0.03], [M0 + 0.05, 0.3, 0.03]], 0.02, 0x2a1a08, { ei: 0.2 }, 16);
  const nw = B.part('new', 'الحيوان بهيكله الجديد الطري', 'يخرج الحيوان بهيكل جديد طري لا يحميه جيداً، فيختبئ حتى يتصلب؛ ويتمدد الجسم قبل التصلب بزيادة تدفق الدم أو بسحب الهواء ليوفر حيزاً للنمو داخل الهيكل الجديد.', [0, -1, 0.4], 0.5);
  const body = new THREE.Group(); nw.add(body);
  sph(body, 0.33, NEW, [M0 + 0.55, 0, 0], [1.3, 0.85, 0.85], { ei: 0.13 });
  for (let i = 0; i < 4; i++) sph(body, 0.28 - i * 0.03, NEW, [M0 - 0.1 - i * 0.32, -0.02 * i, 0], [0.7, 0.85, 0.85], { ei: 0.13 });
  [1, -1].forEach(s => tube(body, [[M0 + 0.95, 0.1, 0.06 * s], [M0 + 1.3, 0.35, 0.15 * s], [M0 + 1.6, 0.45, 0.25 * s]], 0.015, NEW, { ei: 0.13 }, 12));
  calloutS(ex, 'هيكل خارجي (كايتين)', [-2.7, 0.3, 0.12], [-2.5, 1.0, 0.5], { w: 1.25 });
  calloutS(jn, 'المفصل', [X0, -0.27, 0.05], [X0, -1.0, 0.5], { w: 0.72 });
  calloutS(ms, 'عضلة باسطة', [-2.3, 0.14, 0.05], [-1.05, 1.0, 0.5], { w: 0.9 });
  calloutS(ms, 'عضلة قابضة', [-2.3, -0.16, 0.05], [-2.75, -1.0, 0.5], { w: 0.9 });
  calloutS(ol, 'الهيكل القديم يتشقق', [M0 + 0.5, 0.36, 0.05], [M0 + 0.2, 1.0, 0.5], { w: 1.2 });
  calloutS(nw, 'هيكل جديد طري', [M0 - 0.4, -0.2, 0.15], [M0 - 0.2, -1.0, 0.5], { w: 1.0 });
  B.root.add(tagLabel('الزائدة المفصلية', { pos: [-1.65, 1.6, 0.5], w: 1.1, bg: BG8.b }));
  B.root.add(tagLabel('الانسلاخ', { pos: [M0, 1.6, 0.5], w: 0.8, bg: BG8.a }));
  B.upd = function (t) { const k = 0.5 + 0.5 * Math.sin(t * 1.4); pv.rotation.z = -0.55 * k; const m = (t * 0.25) % 1; body.position.x = 0.55 * m; body.scale.setScalar(1 + 0.14 * m); };
  labelsOnTop(B);
});

/* 8-1 التراكيب التنفسية الثلاثة (الشكل ٨-٦) */
def('arthropod_resp', 'التراكيب التنفسية في المفصليات', B => {
  const XG = -2.4, XT = 0, XB = 2.4, TIS = 0xc89070;
  const gi = B.part('gills', 'الخياشيم (جراد البحر)', 'تستعمل المفصليات المائية كجراد البحر الخياشيم؛ وهي مقسمة إلى خيوط كثيرة تعطي مساحة سطحية كبيرة في حيز صغير لتبادل الغازات مع الماء.', [-1, 0, 0.3], 0.4);
  cyl(gi, 0.05, 0.05, 1.5, C8.crust, [XG, 0, 0], null, { ei: 0.35 });
  for (let i = 0; i < 9; i++) { const y = -0.6 + i * 0.15; [1, -1].forEach(s => { tube(gi, [[XG, y, 0], [XG + 0.3 * s, y + 0.05, 0.05], [XG + 0.62 * s, y + 0.12, 0]], 0.022, 0xd06050, { ei: 0.4 }, 10); }); }
  for (let k = 0; k < 14; k++) { const y = -0.8 + k * 0.12; sph(gi, 0.025, 0x6ab0e0, [XG + 0.85 * (k % 2 ? 1 : -1), y, 0.1], null, { ei: 0.6, op: 0.8 }); }
  const tr = B.part('trachea', 'القصبات الهوائية (الحشرات)', 'يدخل الهواء عبر الثغور التنفسية إلى قصبات هوائية تتفرع إلى أنيبيبات أصغر فأصغر حتى تصل الأكسجين إلى خلايا العضلات مباشرة.', [0, 1, 0.3], 0.4);
  box(tr, 1.5, 1.4, 0.3, TIS, [XT, -0.05, -0.1], null, { op: 0.35, ei: 0.13 });
  box(tr, 1.5, 0.12, 0.34, 0x4a7a2a, [XT, 0.7, -0.1], null, { ei: 0.13 });
  tor(tr, 0.1, 0.035, 0x111111, [XT, 0.77, 0.0], [PI / 2, 0, 0], { ei: 0.2 });
  const br = (a, d, len, dep) => { const b = [a[0] + Math.sin(d) * len, a[1] - Math.cos(d) * len, 0.08]; link(tr, a, b, 0.05 / (dep + 1), C8.trach, { ei: 0.45 }); if (dep < 3) { br(b, d - 0.5, len * 0.62, dep + 1); br(b, d + 0.5, len * 0.62, dep + 1); } };
  br([XT, 0.75, 0.08], 0, 0.45, 0);
  const bl = B.part('booklung', 'الرئات الكتبية (العناكب)', 'جيوب تشبه الكيس ذات ثنيات جدارية كثيرة تشبه صفحات الكتاب، يمر الهواء بينها ويجري الدم داخلها فتزداد كفاءة تبادل الغازات؛ وتتصل بالخارج عبر ثغر تنفسي.', [1, 0, 0.3], 0.4);
  box(bl, 1.5, 1.4, 0.5, TIS, [XB, -0.05, -0.2], null, { op: 0.3, ei: 0.13 });
  for (let i = 0; i < 8; i++) { const p = box(bl, 0.95, 0.025, 0.4, 0xb04050, [XB + 0.12, 0.5 - i * 0.13, 0], [0, 0, -0.12], { ei: 0.4 }); }
  box(bl, 0.06, 1.15, 0.42, 0x8a3040, [XB - 0.4, -0.05, 0], null, { ei: 0.35 });
  tor(bl, 0.09, 0.03, 0x111111, [XB - 0.55, -0.62, 0.05], [0, PI / 2, 0], { ei: 0.2 });
  arrow3(bl, [XB - 0.95, -0.62, 0.15], [XB - 0.6, -0.62, 0.15], 0x6ab0e0, 0.02);
  arrow3(tr, [XT, 1.15, 0.1], [XT, 0.85, 0.1], 0x6ab0e0, 0.02);
  [['الخياشيم', XG, BG8.b, 'جراد البحر (مائي)'], ['القصبات الهوائية', XT, BG8.a, 'الحشرات (يابسة)'], ['الرئات الكتبية', XB, BG8.c, 'العناكب (يابسة)']].forEach(r => { B.root.add(tagLabel(r[0], { pos: [r[1], 1.55, 0.5], w: 1.2, bg: r[2] })); B.root.add(tagLabel(r[3], { pos: [r[1], -1.2, 0.5], w: 1.2, bg: 'rgba(10,25,45,0.92)' })); });
  calloutS(tr, 'ثغر تنفسي', [XT + 0.08, 0.77, 0.06], [XT + 1.0, 1.35, 0.5], { w: 0.85 });
  calloutS(bl, 'صفائح كالكتاب', [XB + 0.5, 0.37, 0.2], [XB + 0.75, 0.95, 0.5], { w: 1.0 });
  labelsOnTop(B);
});

/* 8-2 مقارنة مجموعات المفصليات (الجدول ٨-١) — منظر علوي */
def('arthropod_classes', 'مقارنة القشريات والعنكبيات والحشرات', B => {
  const legs = (g, x, ys, len, col, r) => ys.forEach(y => [1, -1].forEach(s => limb(g, [[x + 0.2 * s, y, 0], [x + len * 0.6 * s, y + 0.15, 0.1], [x + len * s, y - 0.2, 0]], r || 0.03, col)));
  const XC = -2.5, XA = 0, XI = 2.5;
  const cr = B.part('crust', 'القشريات (جراد البحر)', 'زوجان من قرون الاستشعار، وعينان مركبتان، وفقيم، وخمسة أزواج من الأرجل (أقدام كلابية وأرجل للمشي)، وعوامات قدمية على البطن؛ والجسم رأس-صدر وبطن.', [-1, 0, 0.3], 0.4);
  sph(cr, 0.3, C8.crust, [XC, 0.45, 0], [0.8, 1.5, 0.5], { ei: 0.13 });
  for (let i = 0; i < 6; i++) sph(cr, 0.22 - i * 0.012, C8.crustD, [XC, -0.08 - i * 0.18, 0], [1, 0.55, 0.5], { ei: 0.13 });
  sph(cr, 0.2, C8.crust, [XC, -1.2, 0], [1.3, 0.5, 0.3], { ei: 0.13 });
  [1, -1].forEach(s => { limb(cr, [[XC + 0.15 * s, 0.75, 0], [XC + 0.45 * s, 1.0, 0], [XC + 0.5 * s, 1.3, 0]], 0.05, C8.crust); sph(cr, 0.12, C8.crust, [XC + 0.5 * s, 1.42, 0], [0.9, 1.4, 0.6], { ei: 0.13 }); tube(cr, [[XC + 0.06 * s, 0.85, 0], [XC + 0.3 * s, 1.4, 0], [XC + 0.75 * s, 1.75, 0]], 0.012, C8.crustD, null, 12); tube(cr, [[XC + 0.04 * s, 0.85, 0], [XC + 0.12 * s, 1.15, 0]], 0.015, C8.crustD, null, 6); sph(cr, 0.05, 0x111111, [XC + 0.1 * s, 0.85, 0.1]); });
  legs(cr, XC, [0.55, 0.4, 0.25, 0.1], 0.55, C8.crust);
  const ar = B.part('arach', 'العنكبيات (العنكبوت)', 'لا قرون استشعار، والجسم جزءان (رأس-صدر وبطن)، وستة أزواج من الزوائد: لواقط فمية، ولوامس قدمية، وأربعة أزواج من الأرجل.', [0, 1, 0.3], 0.4);
  sph(ar, 0.32, C8.spider, [XA, 0.45, 0], [1, 1.1, 0.5], { ei: 0.13 });
  sph(ar, 0.45, 0x3a2010, [XA, -0.4, 0], [1, 1.25, 0.55], { ei: 0.13 });
  [1, -1].forEach(s => { cone(ar, 0.05, 0.18, 0x1a0f08, [XA + 0.07 * s, 0.88, 0], [0, 0, 0]); limb(ar, [[XA + 0.12 * s, 0.75, 0], [XA + 0.3 * s, 0.95, 0], [XA + 0.32 * s, 1.1, 0]], 0.03, C8.spider); });
  [[0.65, 1.0, 0.5], [0.5, 0.85, 0.15], [0.35, 0.85, -0.2], [0.22, 0.95, -0.55]].forEach(q => [1, -1].forEach(s => limb(ar, [[XA + 0.2 * s, q[0], 0], [XA + q[1] * 0.6 * s, q[0] + 0.25 + q[2] * 0.3, 0.1], [XA + q[1] * s, q[0] + q[2], 0]], 0.03, C8.spider)));
  const ins = B.part('insect', 'الحشرات (اليعسوب)', 'زوج واحد من قرون الاستشعار، وعيون مركبة وبسيطة، والجسم ثلاثة أجزاء (رأس وصدر وبطن)، وثلاثة أزواج من الأرجل، وزوجان من الأجنحة متصلان بالصدر.', [1, 0, 0.3], 0.4);
  sph(ins, 0.16, C8.exo, [XI, 0.85, 0], null, { ei: 0.13 });
  [1, -1].forEach(s => { sph(ins, 0.08, 0x1a3a50, [XI + 0.11 * s, 0.9, 0.05], null, { ei: 0.13 }); tube(ins, [[XI + 0.05 * s, 0.98, 0], [XI + 0.2 * s, 1.3, 0], [XI + 0.4 * s, 1.5, 0]], 0.012, C8.exoD, null, 10); });
  sph(ins, 0.2, C8.exo, [XI, 0.45, 0], [1, 1.5, 0.6], { ei: 0.13 });
  for (let i = 0; i < 8; i++) sph(ins, 0.09, i % 2 ? C8.exoD : C8.exo, [XI, 0.05 - i * 0.16, 0], [1, 1.1, 0.8], { ei: 0.13 });
  legs(ins, XI, [0.55, 0.45, 0.35], 0.45, C8.exoD, 0.025);
  [1, -1].forEach(s => [0.58, 0.32].forEach(y => sph(ins, 1, 0x9ac8e0, [XI + 0.6 * s, y, 0.12], [0.55, 0.11, 0.02], { op: 0.45, ei: 0.35 })));
  [[XC, 'القشريات', BG8.b, 'رأس-صدر + بطن', '5 أزواج أرجل · قرنا استشعار ×2'], [XA, 'العنكبيات', BG8.c, 'رأس-صدر + بطن', '4 أزواج أرجل · بلا قرون'], [XI, 'الحشرات', BG8.a, 'رأس + صدر + بطن', '3 أزواج أرجل · قرنان · أجنحة']].forEach(r => { B.root.add(tagLabel(r[1], { pos: [r[0], 2.05, 0.5], w: 1.0, bg: r[2] })); B.root.add(tagLabel(r[3], { pos: [r[0], -1.6, 0.5], w: 1.3, bg: 'rgba(10,25,45,0.92)' })); B.root.add(tagLabel(r[4], { pos: [r[0], -1.95, 0.5], w: 2.0, bg: 'rgba(10,25,45,0.92)' })); });
  calloutS(cr, 'قدم كلابية', [XC + 0.5, 1.42, 0.08], [XC + 1.1, 1.1, 0.5], { w: 0.85 });
  calloutS(cr, 'عوامات قدمية', [XC + 0.2, -0.6, 0.05], [XC + 1.0, -0.85, 0.5], { w: 0.9 });
  calloutS(ar, 'لوامس قدمية', [XA - 0.32, 1.1, 0.05], [XA - 0.9, 1.55, 0.5], { w: 0.9 });
  calloutS(ar, 'لواقط فمية', [XA + 0.07, 0.95, 0.05], [XA + 0.85, 1.55, 0.5], { w: 0.85 });
  labelsOnTop(B);
});

/* 8-2 جراد البحر (الشكل ٨-١٠) */
def('lobster_3d', 'جراد البحر (الإستكوزا)', B => {
  const R = C8.crust, RD = C8.crustD, RL = 0x7a2010;
  const ca = B.part('carapace', 'الرأس-صدر', 'درع سميك من الكايتين يغطي الرأس والصدر معاً، وتتصل به أرجل المشي وقرون الاستشعار، ويحمي الخياشيم تحته.', [0, 1, 0], 0.6);
  sph(ca, 1, R, [0.5, 0.1, 0], [1.3, 0.6, 0.65], { r: 0.4, ei: 0.13 }); cone(ca, 0.12, 0.7, R, [1.95, 0.25, 0], [0, 0, -PI / 2 + 0.2], { ei: 0.13 });
  const ab = B.part('abdomen', 'البطن والذيل المروحي', 'ست قطع بطنية عضلية تنتهي بذيل مروحي؛ ينقبض البطن فجأة فيندفع الحيوان إلى الخلف هرباً من الخطر.', [-1, 0, 0.3], 0.6);
  for (let i = 0; i < 6; i++) sph(ab, 0.4, i % 2 ? RD : R, [-0.55 - i * 0.38, -0.04 * i, 0], [0.55, 0.8, 1.15], { r: 0.4, ei: 0.13 });
  sph(ab, 0.4, RL, [-2.95, -0.2, 0], [0.5, 0.1, 0.8], { ei: 0.13 });
  [1, -1].forEach(s => { const u = sph(ab, 0.4, RL, [-2.9, -0.2, 0.6 * s], [0.65, 0.08, 0.4], { ei: 0.13 }); u.rotation.y = 0.5 * s; });
  const sw = B.part('swimmerets', 'العوامات القدمية', 'زوائد صغيرة متفرعة تحت البطن خلف أرجل المشي، تستعمل للسباحة وللتكاثر (تحمل الأنثى عليها البيوض).', [0, -1, 0.3], 0.5);
  for (let i = 0; i < 5; i++) [1, -1].forEach(s => { const x = -0.55 - i * 0.38; link(sw, [x, -0.3, 0.2 * s], [x - 0.08, -0.55, 0.32 * s], 0.025, RL, { ei: 0.13 }); tube(sw, [[x - 0.08, -0.55, 0.32 * s], [x - 0.15, -0.68, 0.36 * s]], 0.02, RL, { ei: 0.13 }, 4); });
  const cl = B.part('claws', 'القدمان الكلابيتان', 'الزوج الأول من الأقدام الخمسة، لهما مخالب تكيفت للإمساك بالغذاء وتحطيمه والدفاع.', [1, 0, 0.8], 0.8);
  [1, -1].forEach(s => { limb(cl, [[1.2, -0.1, 0.4 * s], [1.9, -0.05, 0.75 * s], [2.5, -0.1, 0.95 * s]], 0.09, R, { ei: 0.13 }); sph(cl, 0.3, R, [2.85, -0.1, 1.0 * s], [1.4, 0.6, 0.8], { ei: 0.13 }); cone(cl, 0.13, 0.7, RL, [3.3, -0.1, 1.08 * s], [0, 0, -PI / 2], { ei: 0.13 }); cone(cl, 0.1, 0.6, RL, [3.25, -0.1, 0.84 * s], [0, 0, -PI / 2], { ei: 0.13 }); });
  const lg = B.part('legs', 'أرجل المشي الأربعة', 'خلف القدمين الكلابيتين أربعة أزواج من أرجل المشي؛ فمجموع الأقدام خمسة أزواج.', [0, -1, 0.4], 0.7);
  [0.9, 0.55, 0.2, -0.15].forEach(x => [1, -1].forEach(s => limb(lg, [[x, -0.25, 0.3 * s], [x + 0.1, -0.35, 0.85 * s], [x + 0.3, -0.8, 1.25 * s]], 0.04, RD, { ei: 0.13 })));
  const se = B.part('sensors', 'قرون الاستشعار والعينان المركبتان', 'للقشريات زوجان من قرون الاستشعار (طويل وقصير)، وعينان مركبتان متحركتان على ساقين، وفقيم يتحرك جانبياً لا من أعلى إلى أسفل.', [1, 1, 0], 0.8);
  [1, -1].forEach(s => { tube(se, [[1.8, 0.2, 0.15 * s], [2.8, 0.5, 0.5 * s], [3.8, 0.4, 0.8 * s]], 0.022, RD, null, 24); tube(se, [[1.8, 0.2, 0.08 * s], [2.2, 0.4, 0.15 * s]], 0.025, R, null, 8); link(se, [1.7, 0.45, 0.2 * s], [1.85, 0.65, 0.28 * s], 0.04, R); sph(se, 0.09, 0x111111, [1.87, 0.68, 0.29 * s], null, { r: 0.2 }); });
  calloutS(ca, 'الرأس-صدر', [0.4, 0.65, 0.2], [0.2, 1.45, 0.5], { w: 0.85 });
  calloutS(ab, 'البطن', [-1.5, 0.3, 0.2], [-1.6, 1.35, 0.5], { w: 0.72 });
  calloutS(cl, 'قدم كلابية', [2.85, -0.1, 1.25], [3.1, -1.25, 0.5], { w: 0.85 });
  calloutS(lg, 'أرجل المشي', [0.75, -0.8, 1.25], [1.3, -1.5, 0.5], { w: 0.85 });
  calloutS(sw, 'عوامات قدمية', [-1.4, -0.6, 0.36], [-1.2, -1.45, 0.5], { w: 0.9 });
  calloutS(se, 'عين مركبة', [1.87, 0.68, 0.38], [1.7, 1.45, 0.5], { w: 0.8 });
  calloutS(se, 'قرنا استشعار ×2', [3.2, 0.48, 0.65], [3.35, 1.2, 0.5], { w: 1.0 });
  labelsOnTop(B);
});

/* 8-2 العنكبوت (الشكلان ٨-٦، ٨-١١) */
def('spider_3d', 'العنكبوت', B => {
  const S = C8.spider;
  const ce = B.part('cephalothorax', 'الرأس-صدر والعيون', 'الجزء الأمامي من جسم العنكبوت، يحمل العيون البسيطة (غالباً ثمانٍ) والزوائد الست؛ ولا توجد للعنكبيات قرون استشعار.', [1, 0.6, 0], 0.6);
  sph(ce, 0.6, S, [0.5, 0.1, 0], [1.15, 0.65, 0.85], { r: 0.5, ei: 0.13 });
  [[0.5, 0.45, 0.12], [0.5, 0.45, -0.12], [0.62, 0.38, 0.25], [0.62, 0.38, -0.25], [0.95, 0.3, 0.2], [0.95, 0.3, -0.2], [0.85, 0.35, 0.12], [0.85, 0.35, -0.12]].forEach((p, i) => sph(ce, i < 2 ? 0.07 : 0.05, 0x050505, p, null, { r: 0.1, ei: 0.5 }));
  const ab = B.part('abdomen', 'البطن', 'جزء كبير غير مقسم يحوي القلب والرئات الكتبية وغدد الحرير التي تفرز بروتيناً سائلاً.', [-1, 0.3, 0], 0.6);
  sph(ab, 0.85, 0x3a2010, [-0.9, 0.25, 0], [1.2, 0.9, 0.95], { r: 0.45, ei: 0.13 });
  for (let i = 0; i < 5; i++) tor(ab, 0.52 - i * 0.04, 0.025, 0xc09050, [-0.55 - i * 0.28, 0.5 - i * 0.03, 0], [0, PI / 2, 0], { ei: 0.13 });
  const sp = B.part('spinnerets', 'المغازل', 'تراكيب في نهاية البطن يُغزل بها البروتين السائل المفرز من غدد الحرير فيصير خيوطاً تصنع منها العناكب شباكها.', [-1, -0.3, 0], 0.6);
  [0.14, 0, -0.14].forEach(z => cone(sp, 0.05, 0.25, 0xc09050, [-1.98, 0.1, z], [0, 0, PI / 2], { ei: 0.13 }));
  tube(sp, [[-2.1, 0.1, 0], [-2.5, -0.3, 0.05], [-2.7, -1.0, 0.1]], 0.006, 0xf0f0f0, { ei: 0.6 }, 16);
  const bl = B.part('booklung', 'الرئات الكتبية', 'جيوب على الجهة البطنية من البطن ذات ثنيات كصفحات الكتاب لتبادل الغازات، تتصل بالخارج عبر ثغور تنفسية.', [0, -1, 0.5], 0.6);
  [1, -1].forEach(s => { for (let k = 0; k < 5; k++) box(bl, 0.32, 0.02, 0.22, 0xb04050, [-0.55, -0.32 - k * 0.04, 0.35 * s], null, { ei: 0.4 }); });
  const lg = B.part('legs', 'الأرجل الثمانية', 'أربعة أزواج من الأرجل المفصلية متصلة بالرأس-صدر تستعمل في الحركة.', [0, -1, 0.3], 0.6);
  [0.9, 0.55, 0.25, -0.05].forEach((x0, i) => [1, -1].forEach(s => { const off = [1.0, 0.45, -0.4, -1.0][i]; limb(lg, [[x0, 0.0, 0.4 * s], [x0 + off * 0.5, 0.75, 1.0 * s], [x0 + off, 0.4, 1.9 * s], [x0 + off * 1.1, -0.55, 2.3 * s]], 0.045, 0x3a2315, { ei: 0.13 }); }));
  const mo = B.part('mouth', 'اللواقط الفمية واللوامس القدمية', 'الزوج الأمامي من الزوائد لواقط فمية تعمل عمل الأنياب وغالباً تتصل بغدة سامة، والزوج الثاني لوامس قدمية للإحساس والإمساك بالفريسة، ويستعملها الذكر في التكاثر.', [1, -0.4, 0.4], 0.6);
  [1, -1].forEach(s => { cone(mo, 0.08, 0.38, 0x1a0f08, [1.2, -0.12, 0.13 * s], [0, 0, PI / 2 + 0.3], { r: 0.2 }); limb(mo, [[1.0, 0.0, 0.3 * s], [1.4, 0.0, 0.45 * s], [1.7, -0.2, 0.4 * s]], 0.045, S); sph(mo, 0.07, S, [1.72, -0.2, 0.4 * s]); });
  calloutS(mo, 'لواقط فمية', [1.3, -0.2, 0.15], [1.9, -1.0, 0.5], { w: 0.85 });
  calloutS(mo, 'لوامس قدمية', [1.6, -0.12, 0.43], [2.45, 0.5, 0.5], { w: 0.9 });
  calloutS(ce, 'العيون البسيطة', [0.62, 0.4, 0.26], [0.75, 1.4, 0.5], { w: 1.0 });
  calloutS(ab, 'البطن', [-0.9, 0.95, 0.2], [-0.95, 1.55, 0.5], { w: 0.72 });
  calloutS(sp, 'المغازل', [-2.05, 0.1, 0.14], [-2.5, 0.75, 0.5], { w: 0.72 });
  calloutS(bl, 'رئات كتبية', [-0.55, -0.4, 0.42], [-0.9, -1.15, 0.5], { w: 0.85 });
  labelsOnTop(B);
});

/* 8-3 أجزاء فم الحشرات (الجدول ٨-٢) */
def('insect_mouthparts', 'أجزاء فم الحشرات الأربعة', B => {
  const X = [-3.0, -1.0, 1.0, 3.0], Y = 0.5, HC = 0x4a3a22;
  const head = (g, x, col) => { sph(g, 0.4, col || HC, [x, Y, 0], [1, 1.1, 0.9], { ei: 0.13 }); [1, -1].forEach(s => sph(g, 0.17, 0x101010, [x + 0.26 * s, Y + 0.12, 0.2], [0.7, 1.2, 0.7], { r: 0.2, ei: 0.13 })); };
  const ch = B.part('chew', 'قارض (الجراد والخنافس والنمل)', 'الفك العلوي (الفقيم) يمزق أنسجة الحيوان أو النبات ويقطعها، وتقوم أجزاء الفم الأخرى بتوصيل الغذاء؛ ومنه في الجراد والخنافس والنمل، وفي النحل قارض لاعق.', [-1, 0, 0.3], 0.4);
  head(ch, X[0], 0x3a6a24);
  [1, -1].forEach(s => { const m = box(ch, 0.16, 0.42, 0.14, 0x2a1a08, [X[0] + 0.13 * s, Y - 0.55, 0.15], [0, 0, 0.35 * s], { ei: 0.13 }); for (let k = 0; k < 3; k++) cone(ch, 0.025, 0.06, 0x2a1a08, [X[0] + 0.03 * s, Y - 0.42 - k * 0.08, 0.17], [0, 0, -PI / 2 * s]); });
  box(ch, 0.3, 0.1, 0.1, 0x8a5a2a, [X[0], Y - 0.32, 0.25], null, { ei: 0.13 });
  const su = B.part('siphon', 'أنبوبي (الفراش والعث)', 'تنفرد لفات أنبوب طويل وتمتد لامتصاص السوائل كرحيق الأزهار وتوصيلها إلى الفم؛ ومنه في الفراش والعث.', [-0.3, 1, 0.3], 0.4);
  head(su, X[1], 0x3a2a1a);
  const spiral = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * PI * 5, r = 0.05 + 0.2 * (1 - i / 60); spiral.push([X[1] + Math.sin(a) * r, Y - 0.55 - r * 0.2 - (1 - Math.cos(a)) * r * 0.5, 0.25]); }
  tube(su, [[X[1], Y - 0.35, 0.2]].concat(spiral.reverse()), 0.022, 0xa07040, { ei: 0.35 }, 120);
  const pi = B.part('pierce', 'ثاقب ماص (البعوض والبراغيث)', 'أنبوب دقيق يشبه الإبرة يخترق الجلد أو جذر النبات لامتصاص السوائل وتوصيلها إلى الفم؛ ومنه في أنثى بعوضة الأنوفيلس والحشرة النطاطة والبقة المنتنة والبراغيث.', [0.3, 1, 0.3], 0.4);
  head(pi, X[2], 0x3a3a3a);
  cyl(pi, 0.045, 0.01, 1.1, 0x1a1a1a, [X[2], Y - 0.85, 0.15], null, { ei: 0.13 });
  cyl(pi, 0.06, 0.04, 0.5, 0x5a5a5a, [X[2], Y - 0.55, 0.18], null, { op: 0.6, ei: 0.13 });
  const sg = B.part('sponge', 'إسفنجي (الذباب المنزلي)', 'الجزء الطري من أجزاء الفم يعمل مثل الإسفنج ليلعق ويلحس السوائل؛ ومنه في الذباب المنزلي وذبابة الفاكهة.', [1, 0, 0.3], 0.4);
  head(sg, X[3], 0x3a3a2a);
  cyl(sg, 0.08, 0.1, 0.45, 0x6a5a3a, [X[3], Y - 0.55, 0.15], null, { ei: 0.13 });
  sph(sg, 0.2, 0xb09060, [X[3], Y - 0.82, 0.15], [1.3, 0.5, 1], { ei: 0.35 });
  for (let k = 0; k < 7; k++) link(sg, [X[3] - 0.18 + k * 0.06, Y - 0.86, 0.33], [X[3] - 0.15 + k * 0.05, Y - 0.78, 0.33], 0.006, 0x5a4020);
  [['قارض', 'يمزق ويقطع', 'الجراد · الخنافس · النمل', BG8.a], ['أنبوبي', 'يمتص الرحيق', 'الفراش · العث', BG8.e], ['ثاقب ماص', 'يخترق ويمتص', 'البعوض · البراغيث', BG8.b], ['إسفنجي', 'يلعق ويلحس', 'الذباب المنزلي', BG8.c]].forEach((r, i) => { B.root.add(tagLabel(r[0], { pos: [X[i], 1.35, 0.5], w: 0.9, bg: r[3] })); B.root.add(tagLabel(r[1], { pos: [X[i], -0.85, 0.5], w: 1.05, bg: 'rgba(10,25,45,0.92)' })); B.root.add(tagLabel(r[2], { pos: [X[i], -1.2, 0.5], w: 1.6, bg: 'rgba(10,25,45,0.92)' })); });
  labelsOnTop(B);
});

/* 8-3 التحول الكامل والتحول غير الكامل (الشكل ٨-١٧) */
def('metamorphosis', 'التحول الكامل والتحول غير الكامل', B => {
  const CL = -1.9, CR = 2.0, R = 1.05, A = 0xffc233;
  const P4 = [0, 1, 2, 3].map(i => { const a = PI / 2 - i * PI / 2; return [CL + Math.cos(a) * R, Math.sin(a) * R * 0.95]; });
  const P3 = [0, 1, 2].map(i => { const a = PI / 2 - i * PI * 2 / 3; return [CR + Math.cos(a) * R * 0.85, Math.sin(a) * R * 0.85]; });
  const tag = (g, t, p, dy, bg, w, dx) => g.add(tagLabel(t, { pos: [p[0] + (dx || 0), p[1] + dy, 0.5], w: w || 0.8, bg: bg || 'rgba(10,25,45,0.92)' }));
  const eggs = (g, p, col) => [[-0.12, 0], [0.04, 0.06], [0.14, -0.04], [-0.02, -0.1]].forEach(q => sph(g, 0.07, col, [p[0] + q[0], p[1] + q[1], 0], [1, 1.25, 1], { ei: 0.35 }));
  const larva = (g, p, col, n, r) => { for (let i = 0; i < n; i++) sph(g, r, i % 2 ? col : col + 0x101000, [p[0] - 0.3 + i * (0.6 / (n - 1)), p[1] + Math.sin(i * 0.9) * 0.05, 0], null, { ei: 0.13 }); };
  const bfly = (g, p, sc) => { sc = sc || 1; caps(g, 0.04 * sc, 0.3 * sc, 0x2a1a0a, [p[0], p[1], 0], null, { ei: 0.13 }); [1, -1].forEach(s => { const w1 = sph(g, 0.2 * sc, 0xd06010, [p[0] + 0.2 * s * sc, p[1] + 0.08 * sc, 0], [1.1, 0.8, 0.12], { ei: 0.35 }); w1.rotation.z = 0.4 * s; sph(g, 0.14 * sc, 0xe08020, [p[0] + 0.15 * s * sc, p[1] - 0.14 * sc, 0], [1, 0.9, 0.12], { ei: 0.35 }); }); };
  const hopper = (g, p, sc, wings) => { sph(g, 0.08 * sc, C8.exo, [p[0] + 0.35 * sc, p[1] + 0.03, 0], null, { ei: 0.13 }); sph(g, 0.1 * sc, C8.exo, [p[0] + 0.15 * sc, p[1], 0], [1.3, 1, 1], { ei: 0.13 }); sph(g, 0.09 * sc, C8.exoD, [p[0] - 0.2 * sc, p[1] - 0.01, 0], [2.6, 0.9, 0.9], { ei: 0.13 }); [1, -1].forEach(s => { link(g, [p[0] + 0.05 * sc, p[1], 0.06 * s], [p[0] - 0.12 * sc, p[1] + 0.12 * sc, 0.1 * s], 0.025 * sc, C8.exoD); link(g, [p[0] - 0.12 * sc, p[1] + 0.12 * sc, 0.1 * s], [p[0] - 0.3 * sc, p[1] - 0.12 * sc, 0.1 * s], 0.012 * sc, C8.exoD); }); tube(g, [[p[0] + 0.4 * sc, p[1] + 0.08, 0], [p[0] + 0.55 * sc, p[1] + 0.25 * sc, 0], [p[0] + 0.6 * sc, p[1] + 0.35 * sc, 0]], 0.008, C8.exoD, null, 6); if (wings) sph(g, 1, 0x7a9a40, [p[0] - 0.12 * sc, p[1] + 0.07 * sc, 0.02], [0.35 * sc, 0.04, 0.1], { op: 0.8, ei: 0.13 }); };
  const cx = B.part('complete', 'التحول الكامل (4 مراحل)', 'بيضة ← يرقة (يسروع يشبه الدودة له أجزاء فم قارضة ويتغذى بشراهة) ← عذراء داخل شرنقة لا تتغذى ← حشرة كاملة تتغذى وتتكاثر؛ كما في الفراشة والنحل والخنفساء. ولا تنافس البالغات يرقاتها على الغذاء.', [-1, 0, 0.3], 0.5);
  eggs(cx, P4[0], 0xe8d8a0); larva(cx, P4[1], 0x3a8a2a, 7, 0.1);
  sph(cx, 0.17, 0x7a5a2a, [P4[2][0], P4[2][1], 0], [0.85, 1.7, 0.85], { ei: 0.13 }); link(cx, [P4[2][0], P4[2][1] + 0.28, 0], [P4[2][0], P4[2][1] + 0.42, 0], 0.012, 0x5a4020);
  bfly(cx, P4[3], 1.3);
  tag(cx, 'بيضة', P4[0], 0.05, null, 0.72, 0.62); tag(cx, 'يرقة (يسروع)', P4[1], 0, null, 1.0, 0.95); tag(cx, 'عذراء في شرنقة', P4[2], -0.1, null, 1.1, 0.85); tag(cx, 'حشرة كاملة', P4[3], -0.42, null, 0.9);
  for (let i = 0; i < 4; i++) { const a0 = PI / 2 - i * PI / 2 - 0.42, a1 = a0 - PI / 2 + 0.84; arrow3(cx, [CL + Math.cos(a0) * R, Math.sin(a0) * R * 0.95, 0], [CL + Math.cos(a1) * R, Math.sin(a1) * R * 0.95, 0], A); }
  const ix = B.part('incomplete', 'التحول غير الكامل (3 مراحل)', 'بيضة ← حورية (شكل غير ناضج جنسياً يشبه البالغ دون أجنحة كاملة) ← بعد عدة انسلاخات حشرة بالغة مجنحة؛ كما في الجراد والنمل الأبيض واليعسوب. ولا توجد فيه مرحلة العذراء.', [1, 0, 0.3], 0.5);
  eggs(ix, P3[0], 0xd8c890); hopper(ix, P3[1], 1.1, false); hopper(ix, P3[2], 1.6, true);
  tag(ix, 'بيضة', P3[0], 0.05, null, 0.72, 0.62); tag(ix, 'حورية (بلا أجنحة كاملة)', P3[1], -0.35, null, 1.45); tag(ix, 'حشرة بالغة مجنحة', P3[2], -0.38, null, 1.2);
  for (let i = 0; i < 3; i++) { const a0 = PI / 2 - i * PI * 2 / 3 - 0.5, a1 = a0 - PI * 2 / 3 + 1.0; arrow3(ix, [CR + Math.cos(a0) * R * 0.85, Math.sin(a0) * R * 0.85, 0], [CR + Math.cos(a1) * R * 0.85, Math.sin(a1) * R * 0.85, 0], A); }
  B.root.add(tagLabel('التحول الكامل', { pos: [CL, 1.65, 0.5], w: 1.1, bg: BG8.e })); B.root.add(tagLabel('الفراشة · النحل · الخنفساء', { pos: [CL, -1.75, 0.5], w: 1.7, bg: BG8.e }));
  B.root.add(tagLabel('التحول غير الكامل', { pos: [CR, 1.65, 0.5], w: 1.25, bg: BG8.a })); B.root.add(tagLabel('الجراد · النمل الأبيض · اليعسوب', { pos: [CR, -1.75, 0.5], w: 1.9, bg: BG8.a }));
  labelsOnTop(B);
});

/* 8-3 ذوات الأرجل المئة وذوات الأرجل الألف (الجدول ٨-١) */
def('centi_milli', 'ذوات الأرجل المئة وذوات الأرجل الألف', B => {
  const N = 14;
  const ce = B.part('centipede', 'ذوات الأرجل المئة', 'أجسامها طويلة مقسمة ومفلطحة، وزوج واحد من الأرجل متصل بكل قطعة؛ وهي سريعة آكلة للحوم، ولها زوج من المخالب السامة خلف الرأس تشل بها الفريسة.', [0, 1, 0.3], 0.4);
  const y1 = 0.75;
  for (let i = 0; i < N; i++) { const x = 2.2 - i * 0.32; sph(ce, 0.15, i % 2 ? 0x8a3a10 : 0xa04a18, [x, y1, 0], [1.1, 0.45, 1.4], { ei: 0.13 }); [1, -1].forEach(s => limb(ce, [[x, y1 - 0.02, 0.18 * s], [x - 0.05, y1 + 0.05, 0.4 * s], [x - 0.12, y1 - 0.18, 0.55 * s]], 0.018, 0xc06a20)); }
  sph(ce, 0.17, 0x6a2a08, [2.55, y1, 0], [1, 0.5, 1.2], { ei: 0.13 });
  [1, -1].forEach(s => { tube(ce, [[2.65, y1 + 0.02, 0.08 * s], [3.0, y1 + 0.1, 0.3 * s], [3.3, y1 + 0.08, 0.45 * s]], 0.012, 0x6a2a08, null, 10); cone(ce, 0.035, 0.18, 0x1a0a04, [2.65, y1 - 0.05, 0.14 * s], [PI / 2 * s, 0, 0], { ei: 0.4 }); });
  const mi = B.part('millipede', 'ذوات الأرجل الألف', 'أجسامها طويلة أسطوانية، وزوجان من الأرجل متصلان بكل قطعة من البطن وزوج واحد بكل قطعة من الصدر؛ بطيئة تتغذى على النباتات المتحللة، وتلتف حول نفسها عند الخطر.', [0, -1, 0.3], 0.4);
  const y2 = -0.75;
  for (let i = 0; i < N; i++) { const x = 2.2 - i * 0.32; sph(mi, 0.17, i % 2 ? 0x3a3a4a : 0x4a4a5a, [x, y2, 0], [0.95, 1, 1], { ei: 0.13 }); const pairs = i < 3 ? 1 : 2; for (let k = 0; k < pairs; k++) [1, -1].forEach(s => { const xx = x + (pairs === 2 ? (k ? -0.07 : 0.07) : 0); limb(mi, [[xx, y2 - 0.12, 0.08 * s], [xx, y2 - 0.25, 0.16 * s], [xx - 0.02, y2 - 0.36, 0.2 * s]], 0.012, 0x8a8a9a); }); }
  sph(mi, 0.16, 0x2a2a3a, [2.55, y2, 0], null, { ei: 0.13 });
  [1, -1].forEach(s => tube(mi, [[2.65, y2 + 0.06, 0.06 * s], [2.85, y2 + 0.2, 0.12 * s], [2.95, y2 + 0.3, 0.14 * s]], 0.014, 0x2a2a3a, null, 6));
  B.root.add(tagLabel('ذوات الأرجل المئة', { pos: [-2.75, y1 + 0.45, 0.5], w: 1.25, bg: BG8.b }));
  B.root.add(tagLabel('زوج واحد من الأرجل لكل قطعة', { pos: [0.1, y1 + 0.8, 0.5], w: 1.9, bg: 'rgba(10,25,45,0.92)' }));
  B.root.add(tagLabel('ذوات الأرجل الألف', { pos: [-2.75, y2 + 0.45, 0.5], w: 1.25, bg: BG8.c }));
  B.root.add(tagLabel('زوجان من الأرجل لكل قطعة بطنية', { pos: [0.1, y2 - 0.65, 0.5], w: 2.0, bg: 'rgba(10,25,45,0.92)' }));
  calloutS(ce, 'مخالب سامة', [2.65, y1 - 0.08, 0.2], [3.2, y1 - 0.55, 0.5], { w: 0.85 });
  labelsOnTop(B);
});

/* 8-3 الفراشة (الشكل ٨-١٦) */
def('butterfly_3d', 'الفراشة: الحراشف والخرطوم', B => {
  const wingTex = (hind) => {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512; const x = cv.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, hind ? '#ffb347' : '#ff7a2f'); gr.addColorStop(1, hind ? '#ff8a2a' : '#ffa24a');
    x.fillStyle = gr; x.fillRect(0, 0, 512, 512);
    x.strokeStyle = 'rgba(30,12,4,0.85)'; x.lineWidth = 7; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(0, 256 + (i - 3.5) * 14); x.quadraticCurveTo(250, 256 + (i - 3.5) * 70, 500, 256 + (i - 3.5) * 150); x.stroke(); }
    x.lineWidth = 36; x.strokeStyle = '#1a0d06'; x.strokeRect(-20, -20, 552, 552);
    x.fillStyle = '#fff6e0'; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(470 - (i % 2) * 8, 40 + i * 54, 12, 0, PI * 2); x.fill(); }
    x.beginPath(); x.arc(hind ? 330 : 280, 270, 40, 0, PI * 2); x.fillStyle = '#1a0d06'; x.fill(); x.beginPath(); x.arc(hind ? 330 : 280, 270, 20, 0, PI * 2); x.fillStyle = '#ffe28a'; x.fill();
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return t;
  };
  const wingGeo = (hind) => {
    const s = new THREE.Shape();
    if (!hind) { s.moveTo(0.12, 0.35); s.bezierCurveTo(0.6, 1.5, 1.4, 1.5, 2.0, 1.15); s.bezierCurveTo(2.15, 0.6, 1.9, 0.0, 1.35, -0.12); s.lineTo(0.12, 0.05); s.lineTo(0.12, 0.35); }
    else { s.moveTo(0.12, 0.05); s.bezierCurveTo(1.2, 0.3, 1.6, -0.2, 1.45, -0.7); s.bezierCurveTo(1.35, -1.2, 0.9, -1.35, 0.55, -1.5); s.bezierCurveTo(0.3, -1.2, 0.15, -0.8, 0.12, -0.35); s.lineTo(0.12, 0.05); }
    const g = new THREE.ShapeGeometry(s, 24); g.computeBoundingBox(); const bb = g.boundingBox, p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (p.getY(i) - bb.min.y) / (bb.max.y - bb.min.y));
    return g;
  };
  const wg = B.part('wings', 'الأجنحة الأربعة', 'زوجان من الأجنحة الغشائية مغطاة بحراشف دقيقة ملوّنة (من الكيتين) تعطي الألوان والنقوش، وتتحرك الأجنحة الأمامية والخلفية معاً في الطيران.', [0, 0, 1], 1.0);
  const pivots = [];
  [1, -1].forEach(s => { const pv = new THREE.Group(); pv.userData.s = s; [false, true].forEach(h => { const m = new THREE.MeshStandardMaterial({ map: wingTex(h), side: THREE.DoubleSide, roughness: 0.6, emissive: 0x331100, emissiveIntensity: 0.2 }); m.userData.baseOp = 1; m.userData.baseEI = 0.2; m.userData.baseEmis = new THREE.Color(0x331100); const me = new THREE.Mesh(wingGeo(h), m); me.scale.x = s; pv.add(me); }); wg.add(pv); pivots.push(pv); });
  const hd = B.part('head', 'الرأس والخرطوم الملتف', 'عينان مركبتان كبيرتان وخرطوم (Proboscis) طويل ملتف كالنابض ينبسط لامتصاص رحيق الأزهار.', [0, 1, 0.3], 1.0);
  sph(hd, 0.2, 0x3b2a1a, [0, 1.0, 0.05]); [1, -1].forEach(s => sph(hd, 0.11, 0x0a0a0a, [0.13 * s, 1.05, 0.12], null, { r: 0.15, ei: 0.4 }));
  tube(hd, helixPts(0.06, 0.25, 2.5, 30, 0).map(p => [p[0], 0.9 + p[1] * 0.0 - Math.abs(p[1]) * 0.5, 0.22 + p[2] * 0.8]), 0.012, 0x6a4a2a, null, 30);
  const an = B.part('antennae', 'قرنا الاستشعار', 'قرنان ينتهيان بنتوء مضرّس (مضرب) يحملان مستقبلات الشم واللمس والتوازن، وبه تعرف الفراشات النهارية الأزهار.', [0, 1, 0.2], 1.3);
  [1, -1].forEach(s => { tube(an, [[0.07 * s, 1.15, 0.05], [0.4 * s, 1.7, 0.1], [0.75 * s, 2.0, 0.1]], 0.015, 0x1a0d06, null, 20); sph(an, 0.06, 0x1a0d06, [0.77 * s, 2.02, 0.1], [1, 1.4, 1]); });
  const th = B.part('thorax', 'الصدر والأرجل الستة', 'صدر قوي مكسوّ بالشعيرات يحمل أربعة أجنحة وثلاثة أزواج من الأرجل؛ وللفراشة مستقبلات تذوق في أطراف الأرجل.', [0, 0, -1], 1.0);
  sph(th, 0.2, 0x3b2a1a, [0, 0.55, 0], [1, 1.5, 1]);
  [0.7, 0.5, 0.3].forEach((y, i) => [1, -1].forEach(s => limb(th, [[0.05 * s, y - 0.08, 0.1], [0.3 * s, y - 0.35, 0.18], [0.45 * s, y - 0.7, 0.25]], 0.014, 0x2a1a0a)));
  const ab = B.part('abdomen', 'البطن', 'بطن مستطيل مقسّم إلى قطع يضم الجهاز الهضمي والتناسلي، وتوجد فتحات تنفسية جانبية تدخل منها الهواء.', [0, -1, -0.2], 1.0);
  for (let i = 0; i < 9; i++) sph(ab, 0.15 - i * 0.008, i % 2 ? 0x2a1c10 : 0x3b2a1a, [0, 0.1 - i * 0.14, 0], [1, 0.8, 1]);
  B.upd = function (t) { pivots.forEach(p => { p.rotation.y = -p.userData.s * (0.15 + 0.35 * (0.5 + 0.5 * Math.sin(t * 3.2))); }); };
  calloutS(hd, 'خرطوم ملتف', [0.05, 0.75, 0.3], [-2.7, 1.3, 0.5], { w: 0.9 });
  calloutS(an, 'قرن الاستشعار', [0.6 , 1.9, 0.1], [1.45, 2.1, 0.5], { w: 0.95 });
  calloutS(wg, 'أجنحة بحراشف ملونة', [1.4, 0.7, 0.02], [2.6, 1.7, 0.5], { w: 1.2 });
  calloutS(th, 'الصدر', [0.12, 0.55, 0.15], [-2.6, 0.3, 0.5], { w: 0.72 });
  calloutS(ab, 'البطن', [0.1, -0.6, 0.1], [-2.4, -0.9, 0.5], { w: 0.72 });
  labelsOnTop(B);
});

/* ---------------------------------------------------------------------
 * مجسمات الفصل الأول: دراسة الحياة
 * ------------------------------------------------------------------- */
/* تسمية بخط مُكبَّر يتسع تلقائياً لعرض البطاقة (لا يغيّر الدالة label المشتركة) */
let _fitCtx = null;
function fitFont(text, max) {
  if (!_fitCtx) _fitCtx = document.createElement('canvas').getContext('2d');
  _fitCtx.font = '700 100px ' + FONT;
  const w = _fitCtx.measureText(text).width || 1;
  return Math.max(30, Math.min(max || 74, Math.floor(452 / w * 100)));
}
function tagLabel(text, o) { o = o || {}; return label(text, Object.assign({}, o, { font: fitFont(text, o.max) })); }


/* 1-1 مستويات التنظيم (الجدول ١-١: إظهار التنظيم) */
def('life_levels', 'مستويات التنظيم في المخلوق الحي', B => {
  /* درجات سلّم حلزوني تصعد من الذرات إلى المخلوق الحي */
  const N = 6, RAD = 1.45;
  const STEP = Array.from({ length: N }, (_, i) => { const a = PI * 0.95 - i * (PI * 1.9 / (N - 1)); return [Math.cos(a) * RAD, -1.35 + i * 0.55, Math.sin(a) * RAD * 0.55]; });
  const plinth = (g, i, col) => { const s = STEP[i]; cyl(g, 0.42, 0.46, 0.1, col, [s[0], s[1] - 0.42, s[2]], null, { op: 0.85, ei: 0.35 }); return s; };
  const tag = (g, t, s) => g.add(tagLabel(t, { pos: [s[0], s[1] - 0.66, s[2] + 0.4], w: 1.05 }));
  const P = (s, dx, dy, dz) => [s[0] + dx, s[1] + dy, s[2] + (dz || 0)];

  const at = B.part('atoms', 'الذرات والجزيئات', 'أبسط مستوى في التنظيم: ذرات ترتبط معاً لتكوّن جزيئات (كالماء والبروتينات وDNA)، ومنها تُبنى جميع تراكيب الخلية.', [-1, -0.4, 0.4], 0.8);
  let s = plinth(at, 0, 0x4aa3ff);
  [[0, 0, 0, 0.13, 0xff5d73], [0.2, 0.12, 0, 0.08, 0xf5f5ff], [-0.2, 0.12, 0, 0.08, 0xf5f5ff], [0.12, -0.22, 0.1, 0.1, 0x39d98a], [-0.14, -0.2, -0.1, 0.09, 0x4aa3ff]].forEach(q => sph(at, q[3], q[4], P(s, q[0], q[1], q[2]), null, { ei: 0.4 }));
  link(at, P(s, 0, 0), P(s, 0.12, -0.22, 0.1), 0.022, 0xdddddd); link(at, P(s, 0.12, -0.22, 0.1), P(s, -0.14, -0.2, -0.1), 0.022, 0xdddddd);
  tag(at, 'الذرات والجزيئات', s);

  const ce = B.part('cell', 'الخلية', 'وحدة التركيب والوظيفة في المخلوقات الحية؛ لكل خلية تركيب خاص يمكّنها من أداء وظيفتها، كخلية القلب وخلية جذر الشجرة.', [-1, 0, 0.6], 0.8);
  s = plinth(ce, 1, 0x39d98a);
  sph(ce, 0.3, 0x58c4dd, P(s, 0, 0), [1.15, 0.9, 1], { op: 0.35, ei: 0.3 });
  sph(ce, 0.11, 0x8b6cff, P(s, -0.05, 0.02), null, { ei: 0.4 });
  tag(ce, 'الخلية', s);

  const ti = B.part('tissue', 'النسيج', 'مجموعة من الخلايا المتخصصة المتشابهة تعمل معاً لأداء وظيفة محددة، كالنسيج العضلي في القلب.', [-0.2, 0.3, 1], 0.8);
  s = plinth(ti, 2, 0xffc233);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const q = P(s, -0.22 + c * 0.2 + (r % 2) * 0.1, -0.2 + r * 0.19); sph(ti, 0.095, 0xff7a8a, q, [1.1, 0.95, 0.8], { op: 0.85, ei: 0.3 }); sph(ti, 0.035, 0x7a1f33, [q[0], q[1], q[2] + 0.07]); }
  tag(ti, 'النسيج', s);

  const og = B.part('organ', 'العضو', 'أنسجة مختلفة تنتظم معاً في تركيب واحد يؤدي وظيفة متخصصة، كالقلب الذي يضخ الدم.', [0.4, 0.4, 1], 0.8);
  s = plinth(og, 3, 0xff7a45);
  sph(og, 0.18, 0xe2445c, P(s, -0.11, 0.1), null, { ei: 0.3 }); sph(og, 0.18, 0xe2445c, P(s, 0.11, 0.1), null, { ei: 0.3 });
  cone(og, 0.27, 0.38, 0xe2445c, P(s, 0, -0.17), [PI, 0, 0], { ei: 0.3 });
  cyl(og, 0.05, 0.05, 0.2, 0xff9aa8, P(s, 0.05, 0.33), [0, 0, -0.3]);
  tag(og, 'العضو', s);

  const sy = B.part('system', 'الجهاز', 'أعضاء متعددة تعمل معاً لأداء وظيفة حيوية كبرى، كالجهاز الدوري أو جهاز الهضم أو جهاز التكاثر.', [1, 0.3, 0.5], 0.8);
  s = plinth(sy, 4, 0x8b6cff);
  sph(sy, 0.11, 0xe2445c, P(s, 0, 0, 0.05), null, { ei: 0.4 });
  [[-1, 0xff5d73], [1, 0x4aa3ff]].forEach(k => tube(sy, [P(s, 0, 0.1), P(s, 0.28 * k[0], 0.33), P(s, 0.32 * k[0], -0.1), P(s, 0.22 * k[0], -0.35), P(s, 0, -0.1)], 0.026, k[1], { ei: 0.4 }, 40));
  tag(sy, 'الجهاز', s);

  const or = B.part('organism', 'المخلوق الحي', 'أعلى مستويات التنظيم: تعمل أجهزة الجسم جميعها معاً على بقاء المخلوق الحي، وهو يمتلك خصائص الحياة الثماني كلها.', [1, 0.6, -0.2], 0.8);
  s = plinth(or, 5, 0xff5d73);
  sph(or, 0.12, 0xffd7a8, P(s, 0, 0.36), null, { ei: 0.25 });
  caps(or, 0.12, 0.28, 0x2ec4b6, P(s, 0, 0.03));
  [1, -1].forEach(k => { limb(or, [P(s, 0.14 * k, 0.16), P(s, 0.25 * k, -0.08, 0.02)], 0.032, 0xffd7a8); limb(or, [P(s, 0.06 * k, -0.16), P(s, 0.09 * k, -0.38)], 0.042, 0x24577a); });
  tag(or, 'المخلوق الحي', s);

  /* محور الصعود: يزداد التعقيد */
  const arr = new THREE.Group(); B.root.add(arr);
  link(arr, [0, -1.85, 0], [0, 1.75, 0], 0.03, 0x7fe3c4, { ei: 0.5 });
  cone(arr, 0.09, 0.24, 0x7fe3c4, [0, 1.86, 0], null, { ei: 0.5 });
  arr.add(tagLabel('يزداد التعقيد', { pos: [0, 2.2, 0], w: 1.1 }));
});

/* 1-2 خطوات الطريقة العلمية (الشكل ١-١١) */
def('scientific_method', 'خطوات الطريقة العلمية', B => {
  const node = (key, lab, desc, dir, txt, pos, col, extra) => {
    const g = B.part(key, lab, desc, dir, 0.9);
    box(g, 1.75, 0.5, 0.22, col, pos, null, { ei: 0.35, r: 0.25 });
    box(g, 1.85, 0.6, 0.12, col, [pos[0], pos[1], pos[2] - 0.08], null, { op: 0.35, ei: 0.5 });
    const tl = tagLabel(txt, { pos: [pos[0] + 0.08, pos[1], pos[2] + 0.22], w: 1.5, bg: 'rgba(6,22,40,0.82)' }); tl.renderOrder = 5; tl.material.depthTest = false; g.add(tl);
    if (extra) extra(g, pos);
    return g;
  };
  const arrow = (g, a, b, col) => { const A = toV(a), Bv = toV(b), d = Bv.clone().sub(A).normalize(); link(g, A, Bv.clone().addScaledVector(d, -0.14), 0.03, col, { ei: 0.5 }); const c = cone(g, 0.08, 0.18, col, Bv.clone().addScaledVector(d, -0.07).toArray(), null, { ei: 0.5 }); c.quaternion.setFromUnitVectors(V3(0, 1, 0), d); };
  const P = { obs: [0, 2.4, 0], hyp: [0, 1.4, 0], exp: [0, 0.4, 0], ana: [0, -0.6, 0], yes: [1.25, -1.75, 0], no: [-1.25, -1.75, 0], rep: [1.25, -2.85, 0] };

  const o = node('observe', '١. الملاحظة وطرح السؤال', 'تبدأ الطريقة العلمية بملاحظة ظاهرة غير مفسّرة: جمع المعلومات، وأخذ الملاحظات، وطرح الأسئلة، واستخدام المعرفة السابقة، ومراجعة البحوث ذات العلاقة؛ ثم بناء الاستنتاجات المنطقية.', [0, 1, 0.3], 'الملاحظة وطرح السؤال', P.obs, 0x4aa3ff,
    (g, p) => { sph(g, 0.11, 0xffffff, [p[0] - 1.1, p[1], 0.05], null, { ei: 0.5 }); sph(g, 0.06, 0x0a2540, [p[0] - 1.1, p[1], 0.14]); });
  const h = node('hypothesis', '٢. صياغة الفرضية', 'الفرضية تفسير قابل للاختبار يُبنى على الملاحظات والخبرات السابقة والقراءات؛ مثل فرضية رون وايلي (1969م) عن تمارين تقوية العضلات وتحمّل الطيار للجاذبية.', [-1, 0.4, 0.3], 'صياغة الفرضية', P.hyp, 0x8b6cff,
    (g, p) => { sph(g, 0.1, 0xffe08a, [p[0] - 1.1, p[1] + 0.03, 0.05], null, { ei: 0.9 }); cyl(g, 0.04, 0.05, 0.08, 0xbbbbbb, [p[0] - 1.1, p[1] - 0.1, 0.05]); });
  const e = node('experiment', '٣. التجربة المنضبطة وجمع البيانات', 'تصميم تجربة يتغيّر فيها عامل واحد (المتغير المستقل) ويُقاس أثره (المتغير التابع)، مع مجموعة ضابطة للمقارنة ومجموعة تجريبية، وتثبيت بقية العوامل، ثم تدوين البيانات الكمية والوصفية.', [1, 0.2, 0.3], 'التجربة وجمع البيانات', P.exp, 0x39d98a,
    (g, p) => { cyl(g, 0.08, 0.08, 0.3, 0xbff3ff, [p[0] - 1.1, p[1], 0.05], null, { op: 0.6 }); cyl(g, 0.075, 0.075, 0.12, 0x39d98a, [p[0] - 1.1, p[1] - 0.08, 0.05], null, { ei: 0.6 }); });
  const a = node('analyze', '٤. تحليل البيانات ومقارنة النتائج', 'تُعرض البيانات في جداول ورسوم بيانية لاكتشاف الأنماط، وتُقارن النتائج الفعلية بالمتوقعة، وتُعاد التجربة عدة مرات حتى تتسق النتائج.', [-1, -0.2, 0.3], 'تحليل البيانات', P.ana, 0xffc233,
    (g, p) => { [0.12, 0.22, 0.17].forEach((hh, i) => box(g, 0.06, hh, 0.06, 0xff7a45, [p[0] - 1.18 + i * 0.09, p[1] - 0.12 + hh / 2, 0.05], null, { ei: 0.5 })); });
  const y = node('supported', '٥أ. النتائج تدعم الفرضية', 'إذا دعمت النتائج الفرضية تُقبل في الوسط العلمي، ويُعدّ تقرير بالنتائج، ويُقارن بتجارب مماثلة، ويستمر التجريب المعتمد عليها.', [1, -0.6, 0.3], 'تدعم الفرضية', P.yes, 0x2ec4b6);
  const n = node('rejected', '٥ب. النتائج لا تدعم الفرضية', 'إذا لم تدعم النتائج الفرضية تُعاد صياغتها أو تُختبر فرضية جديدة مغايرة؛ فالفرضية تبقى ذات قيمة وفائدة حتى لو لم تُدعم لأنها تقود إلى بحث أدق.', [-1, -0.6, 0.3], 'لا تدعم الفرضية', P.no, 0xff5d73);
  const r = node('report', '٦. تسجيل الاستنتاجات والنشر', 'يقدّم العلماء نتائجهم مقالاتٍ للمجلات العلمية، وتمر بمراجعة الأقران من محكّمين متخصصين يفحصون أصالتها ودقتها قبل النشر.', [1, -1, 0.3], 'النشر ومراجعة الأقران', P.rep, 0xff7a45,
    (g, p) => { box(g, 0.22, 0.28, 0.03, 0xffffff, [p[0] - 1.12, p[1], 0.06], null, { ei: 0.4 }); });

  const ac = 0x7fe3c4, d = 0.3;
  arrow(o, [0, P.obs[1] - d, 0], [0, P.hyp[1] + d, 0], ac);
  arrow(h, [0, P.hyp[1] - d, 0], [0, P.exp[1] + d, 0], ac);
  arrow(e, [0, P.exp[1] - d, 0], [0, P.ana[1] + d, 0], ac);
  arrow(a, [0.35, P.ana[1] - d, 0], [P.yes[0] - 0.2, P.yes[1] + d, 0], 0x2ec4b6);
  arrow(a, [-0.35, P.ana[1] - d, 0], [P.no[0] + 0.2, P.no[1] + d, 0], 0xff5d73);
  arrow(y, [P.yes[0], P.yes[1] - d, 0], [P.rep[0], P.rep[1] + d, 0], ac);
  /* حلقة العودة: اختبار فرضية جديدة مغايرة */
  tube(n, [[P.no[0] - 0.9, P.no[1], 0], [-2.1, P.no[1] + 0.4, 0], [-2.25, 0.2, 0], [-2.0, P.hyp[1] - 0.05, 0], [-1.05, P.hyp[1], 0]], 0.03, 0xff5d73, { ei: 0.5 }, 60);
  const c = cone(n, 0.08, 0.18, 0xff5d73, [-0.97, P.hyp[1], 0], [0, 0, -PI / 2], { ei: 0.5 }); void c;
  n.add(tagLabel('فرضية جديدة', { pos: [-2.25, 0.15, 0.25], w: 1.0 }));
  void r;
});

/* 1-2 مقارنة الأطراف: ذراع الإنسان وجناح الخفاش وجناح الطائر (الشكل ١-٩) */
def('wing_homology', 'ذراع الإنسان وجناح الخفاش وجناح الطائر', B => {
  const C = { hum: 0xff5d73, rad: 0xffc233, car: 0x39d98a, dig: 0x4aa3ff };
  const X = [-2.7, 0, 2.7];
  const hu = B.part('humerus', 'عظم العضد', 'عظم واحد في أعلى الطرف يتصل بالكتف؛ يوجد في الأطراف الثلاثة بالموقع نفسه، وهو دليل على التشابه التشريحي بينها.', [0, -1, 0.5], 0.8);
  const ra = B.part('radius', 'الكعبرة والزند', 'عظمان في الساعد بعد المرفق؛ طويلان جداً في الخفاش والطائر، ويحملان الطرف الأمامي في الأطراف الثلاثة.', [0, -0.2, 1], 0.8);
  const ca = B.part('carpals', 'عظام الرسغ والمشط', 'عظام صغيرة في الرسغ وراحة اليد؛ مستقلة في الإنسان والخفاش، بينما يلتحم بعضها في الطائر.', [0, 0.4, 1], 0.9);
  const di = B.part('digits', 'الأصابع (السلاميات)', 'للإنسان إبهام وأربع أصابع، وللخفاش إبهام وأربع أصابع طويلة جداً تشد الغشاء، أما الطائر فأصابعه قليلة ومختزلة؛ لذا فجناح الخفاش أكثر شبهاً بذراع الإنسان منه بجناح الطائر.', [0, 1, 0.5], 0.9);
  const sk = B.part('surface', 'الغشاء الجلدي والريش', 'سطح الطيران: غشاء جلدي مشدود بين أصابع الخفاش وجسمه، وريش يمتد على الساعد واليد في الطائر؛ وظيفة متشابهة بتركيب مختلف.', [0, 0, -1], 0.9);
  const r = 0.072;

  /* ذراع الإنسان */
  let x = X[0];
  limb(hu, [[x, -2.2, 0], [x, -1.0, 0]], r * 1.3, C.hum);
  limb(ra, [[x - 0.07, -0.95, 0], [x - 0.1, 0.05, 0]], r, C.rad); limb(ra, [[x + 0.07, -0.95, 0], [x + 0.1, 0.05, 0]], r * 0.9, C.rad);
  for (let i = 0; i < 6; i++) sph(ca, 0.05, C.car, [x - 0.15 + (i % 3) * 0.15, 0.12 + Math.floor(i / 3) * 0.1, 0]);
  [-0.24, -0.08, 0.06, 0.2].forEach((dx, i) => { limb(ca, [[x + dx * 0.6, 0.3, 0], [x + dx, 0.7, 0]], r * 0.6, C.car); limb(di, [[x + dx, 0.75, 0], [x + dx * 1.15, 1.05 + (i === 1 || i === 2 ? 0.08 : 0), 0], [x + dx * 1.25, 1.3 + (i === 1 || i === 2 ? 0.1 : 0), 0]], r * 0.5, C.dig); });
  limb(ca, [[x - 0.2, 0.22, 0], [x - 0.42, 0.45, 0]], r * 0.6, C.car); limb(di, [[x - 0.45, 0.5, 0], [x - 0.6, 0.7, 0], [x - 0.68, 0.85, 0]], r * 0.55, C.dig);

  /* جناح الخفاش */
  x = X[1];
  limb(hu, [[x, -2.2, 0], [x, -1.35, 0]], r * 1.3, C.hum);
  limb(ra, [[x, -1.3, 0], [x + 0.05, 0.2, 0]], r, C.rad); limb(ra, [[x + 0.08, -1.25, 0], [x + 0.1, -0.7, 0]], r * 0.5, C.rad);
  sph(ca, 0.07, C.car, [x + 0.05, 0.3, 0]); sph(ca, 0.05, C.car, [x + 0.14, 0.33, 0]);
  limb(di, [[x - 0.05, 0.35, 0], [x - 0.2, 0.55, 0]], r * 0.5, C.dig); cone(di, 0.03, 0.1, C.dig, [x - 0.24, 0.62, 0], [0, 0, 0.7]);
  const tips = [];
  [[-0.7, 2.1], [-0.15, 2.4], [0.5, 2.15], [1.1, 1.4]].forEach(t => {
    const mc = [x + 0.05 + t[0] * 0.45, 0.35 + (t[1] - 0.35) * 0.45, 0];
    limb(ca, [[x + 0.08, 0.35, 0], mc], r * 0.55, C.car);
    const tip = [x + 0.05 + t[0], t[1], 0];
    limb(di, [mc, [(mc[0] + tip[0]) / 2, (mc[1] + tip[1]) / 2, 0], tip], r * 0.45, C.dig); tips.push(tip);
  });
  const sh = new THREE.Shape(); sh.moveTo(x - 0.2, 0.6);
  tips.forEach(t => sh.lineTo(t[0], t[1])); sh.lineTo(x + 1.05, -0.4); sh.lineTo(x + 0.55, -1.9); sh.lineTo(x + 0.05, -1.3); sh.lineTo(x - 0.2, 0.6);
  add(sk, new THREE.ShapeGeometry(sh, 8), mat(0x8a6a8f, { side: THREE.DoubleSide, op: 0.45, ei: 0.25, flat: true }), [0, 0, -0.04]);

  /* جناح الطائر */
  x = X[2];
  limb(hu, [[x, -2.2, 0], [x, -1.2, 0]], r * 1.3, C.hum);
  limb(ra, [[x - 0.06, -1.15, 0], [x - 0.06, 0.15, 0]], r * 0.75, C.rad); limb(ra, [[x + 0.07, -1.15, 0], [x + 0.08, 0.15, 0]], r, C.rad);
  sph(ca, 0.07, C.car, [x, 0.25, 0]); limb(ca, [[x - 0.04, 0.3, 0], [x - 0.04, 0.85, 0]], r * 0.8, C.car); limb(ca, [[x + 0.07, 0.32, 0], [x + 0.07, 0.8, 0]], r * 0.45, C.car);
  limb(di, [[x - 0.04, 0.9, 0], [x - 0.04, 1.15, 0], [x - 0.04, 1.35, 0]], r * 0.55, C.dig); limb(di, [[x + 0.08, 0.85, 0], [x + 0.1, 0.98, 0]], r * 0.4, C.dig); limb(di, [[x - 0.1, 0.35, 0], [x - 0.22, 0.52, 0]], r * 0.4, C.dig);
  for (let i = 0; i < 14; i++) {
    const t = i / 13, by = lerp(-1.0, 1.3, t), len = 0.75 + 0.75 * Math.sin(t * PI * 0.8), th = lerp(-0.55, 0.75, t);
    const d = V3(Math.cos(th), Math.sin(th), 0);
    const f = box(sk, 0.15, len, 0.012, i % 2 ? 0xc9d6e6 : 0xa9bcd3, [x + 0.08 + d.x * len / 2, by + d.y * len / 2, -0.04 - i * 0.003], [0, 0, th - PI / 2], { op: 0.85, ei: 0.15 });
    void f;
  }

  /* عناوين الأطراف الثلاثة (ثابتة أسفل كل طرف) */
  [['ذراع إنسان', X[0]], ['جناح خفاش', X[1]], ['جناح طائر', X[2]]].forEach(a => B.root.add(tagLabel(a[0], { pos: [a[1], -2.75, 0.1], w: 1.94 })));
  hu.add(tagLabel('العضد', { pos: [X[0] - 0.8, -1.6, 0.2], w: 1.08 }));
  ra.add(tagLabel('الكعبرة والزند', { pos: [X[0] - 1.05, -0.45, 0.2], w: 1.55 }));
  ca.add(tagLabel('الرسغ والمشط', { pos: [X[0] + 1.0, 0.3, 0.2], w: 1.55 }));
  di.add(tagLabel('الأصابع', { pos: [X[0] - 0.1, 1.75, 0.2], w: 1.16 }));
  sk.add(tagLabel('غشاء جلدي', { pos: [X[1] + 0.75, -1.0, 0.15], w: 1.40 }));
  sk.add(tagLabel('الريش', { pos: [X[2] + 1.15, -0.3, 0.15], w: 1.08 }));
});

/* ---------------------------------------------------------------------
 * 3) واجهة تصدير للاختبار + تنفيذ التهيئة
 * ------------------------------------------------------------------- */
window.BioStage3D = { models: MODELS, Builder: Builder, version: '1.3.0' };
/* أدوات بناء المجسمات لملفات المجسمات الخارجية التي تُحمَّل عند الطلب (مثل js/models/bio21/) — نفس مساعدات مجسمات «أحياء ١» */
window.BioStage3D.kit = { V3: V3, toV: toV, PI: PI, FONT: FONT, rng: rng, fib: fib, toArabicDigits: toArabicDigits, mat: mat, add: add, sph: sph, cyl: cyl, tor: tor, box: box, cone: cone,
  tube: tube, link: link, limb: limb, caps: caps, ringMesh: ringMesh, label: label, tagLabel: tagLabel, callout: callout, labelsOnTop: labelsOnTop, helixPts: helixPts };
/* مفاتيح مجسمات تُحمَّل كسولاً: المفتاح ← قائمة ملفات سكربت (تُحمَّل بالترتيب مرة واحدة) */
window.BioStage3D.lazy = window.BioStage3D.lazy || {};
if (window.__BIO_STAGE_NO_RENDER__) return;

function waitFor(test, timeout, cb) {
  const t0 = Date.now();
  (function poll() {
    const r = test();
    if (r) return cb(r, true);
    if (Date.now() - t0 > timeout) return cb(null, false);
    setTimeout(poll, 120);
  })();
}
function miniBus() {
  const h = {};
  return { on: (n, f) => { (h[n] = h[n] || []).push(f); return () => { h[n] = (h[n] || []).filter(x => x !== f); }; }, emit: (n, p) => { (h[n] || []).slice().forEach(f => { try { f(p); } catch (e) { console.error(e); } }); } };
}
function boot() {
  waitFor(() => document.getElementById('bio-stage-root'), 20000, root => {
    if (!root) { console.error('[book-stage] العنصر #bio-stage-root غير موجود'); return; }
    waitFor(() => window.BioKSA, 6000, bk => {
      if (!bk) { console.warn('[book-stage] BioKSA غير موجود، سيتم استخدام ناقل أحداث بديل'); bk = window.BioKSA = miniBus(); }
      try { initStage(root, bk); } catch (err) { console.error('[book-stage] فشل التهيئة', err); }
    });
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

/* ---------------------------------------------------------------------
 * 4) المشهد الرئيسي
 * ------------------------------------------------------------------- */
function initStage(root, BK) {
  const emit = (n, p) => { try { BK.emit(n, p); } catch (e) { console.warn('[book-stage] emit', n, e); } };
  const themeOf = () => (document.documentElement.dataset.theme === 'light') ? 'light' : 'dark';
  let curTheme = themeOf(), lastPageData = null, lastModelName = '', modelSoon = false;
  /* ---- المقرر النشط (js/courses): عنوان الغلاف وألوانه وعلامة الصفحات وفواصل الفصول ---- */
  const Courses = window.BioCourses || null;
  let course = Courses ? Courses.active() : null;
  /* قيم محايدة إن لم يحدد المقرر شيئاً (لا تخص أي مقرر) */
  const COVER_DEFAULTS = { title: '', spineTitle: '', emblem: 'cell-dna', leather: '#2f3d46', leatherTint: { dark: 0x222d34, light: 0x34444f }, headband: ['#b8954a', '#222d34'], headbandSheen: 0xc8d6e0, spineLining: 0x111a1f };
  function coverSpec() {
    const c = (course && course.cover) || {}, title = c.title || (course && course.title) || '';
    return Object.assign({}, COVER_DEFAULTS, c, { title: title, spineTitle: c.spineTitle || title, leatherTint: Object.assign({}, COVER_DEFAULTS.leatherTint, c.leatherTint || {}) });
  }
  const bookText = k => (course && course.book && course.book[k]) || (course && course.title) || '';
  const chapterMeta = id => Courses ? Courses.chapterMeta(id) : { motif: 1, world: 1, caption: '' };
  let cov = coverSpec();
  /* الرسم عند الطلب: poke() يسجل نشاطاً؛ حين تكون «خلفية الفصل الحية» متوقفة والمشهد ساكناً لا نعيد الرسم */
  let lastPoke = performance.now(), insp = null, readFocus = 'spread', curPage = 0;
  function poke() { lastPoke = performance.now(); }
  const metrics = { ppu: 0, bodyCss: 0, mainCss: 0, titleCss: 0, footprintDev: 0, canvasW: 0, tiltDeg: 20, fovDeg: 30 };

  /* ---- الحاوية والمصيّر ---- */
  if (!root.clientHeight) root.style.height = '100vh';
  if (getComputedStyle(root).position === 'static') root.style.position = 'relative';
  root.style.overflow = 'hidden';
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  /* سقف دقة البكسل: ١٫٥ للجوال/الشاشات الصغيرة و٢ كحد أقصى لللابتوب */
  const coarsePtr = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const dprCap = w => Math.min(window.devicePixelRatio || 1, (coarsePtr || w < 900) ? 1.5 : 2);
  renderer.setPixelRatio(dprCap(root.clientWidth || window.innerWidth));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const dom = renderer.domElement;
  dom.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;outline:none;cursor:grab';
  root.appendChild(dom);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  /* عدسة أضيق (٣٠°) من مسافة أبعد: تشوّه منظوري أقل للنص على الصفحات مع إبراز عمق الكتاب والمجسم */
  const camera = new THREE.PerspectiveCamera(30, 1, 0.25, 400);
  scene.fog = new THREE.FogExp2(0x04130f, 0.005);

  /* ---- السمات والخلفية ---- */
  const THEMES = {
    dark: {
      top: '#020a07', mid: '#04130f', bot: '#073528', fog: 0x04130f, fogD: 0.005,
      hemiSky: 0x9be8cf, hemiGnd: 0x04130f, hemi: 0.55, key: 1.05, keyC: 0xfff1de, fill: 0.4, fillC: 0x34d399, rim: 0.7, rimC: 0xcfe3ff,
      grid: 0x34d399, gridAlpha: 0.9, additive: true, stars: 1, exposure: 1.04,
      dust: 0xe9c979, dustOp: 0.48, shadowOp: 0.95, vig: 1.0, paperEmissive: 0.64, paperLit: 0.17,
      cover: 0.8, env: 0.32, edge: 0xd9cfb8, flipShadow: 0.5, contactOp: 0.62, blobOp: 0.42
    },
    light: {
      top: '#FBF9F4', mid: '#F4F1E8', bot: '#E6E1D3', fog: 0xF2EFE6, fogD: 0.0015,
      hemiSky: 0xfffcf5, hemiGnd: 0xd5cebc, hemi: 0.68, key: 0.95, keyC: 0xfff1de, fill: 0.32, fillC: 0xd9eee7, rim: 0.4, rimC: 0xcfe3ff,
      grid: 0x0F6E65, gridAlpha: 0.14, additive: false, stars: 0, exposure: 0.94,
      dust: 0x0F6E65, dustOp: 0.22, shadowOp: 0.42, vig: 0.78, paperEmissive: 0.6, paperLit: 0.24,
      cover: 1.0, env: 0.55, edge: 0xfffaf0, flipShadow: 0.26, contactOp: 0.34, blobOp: 0.3
    }
  };
  let bgTex = null, contactBase = 0.5, flipShadowK = 0.4, blobBase = 0.5;
  function makeBg(t) {
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 512; const x = cv.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, t.top); g.addColorStop(0.55, t.mid); g.addColorStop(1, t.bot);
    x.fillStyle = g; x.fillRect(0, 0, 4, 512);
    const tx = new THREE.CanvasTexture(cv); tx.encoding = THREE.sRGBEncoding; return tx;
  }

  /* ---- الإضاءة ثلاثية النقاط ---- */
  const hemi = new THREE.HemisphereLight(0x9be8cf, 0x04130f, 0.55); scene.add(hemi);
  /* ضوء رئيسي دافئ من الأمام-اليسار-الأعلى يُسقط ظل المجسم للخلف على الصفحة اليسرى */
  const key = new THREE.DirectionalLight(0xfff1de, 1.0); key.position.set(-3.2, 11, 7.5); scene.add(key);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  key.castShadow = true; key.shadow.radius = 4; key.shadow.mapSize.set(coarsePtr ? 1024 : 2048, coarsePtr ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -4.6, right: 4.6, top: 3.6, bottom: -3.6, near: 2, far: 30 }); key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
  const fill = new THREE.DirectionalLight(0x34d399, 0.4); fill.position.set(-7, 4, 3); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xe9c979, 0.65); rim.position.set(0, 5, -8); scene.add(rim);

  /* الأرضية الشبكية والهالة والنجوم والغبار انتقلت إلى خلفيات الفصول الحية (js/background) */
  function radialTex(inner, outer) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d');
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(cv);
  }
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(5.6, 48), new THREE.MeshBasicMaterial({ map: radialTex('rgba(10,22,18,0.58)', 'rgba(10,22,18,0)'), transparent: true, depthWrite: false }));
  shadow.rotation.x = -PI / 2; shadow.position.y = -0.53; shadow.scale.set(1.06, 0.76, 1); scene.add(shadow);

  /* ---------------------------------------------------------------
   * الكتاب ثلاثي الأبعاد
   * ------------------------------------------------------------- */
  const W = 3.25, D = 4.15, PW = 1024, PH = 1320;
  /* أبعاد التجليد: سماكة اللوح، بروز الغلاف عن الورق (squares)، فجوة المفصل عند الكعب */
  const BT = 0.085, SQ = 0.09, HG = 0.07, BW = W + SQ - HG, BD = D + 2 * SQ;
  const T_TOTAL = 0.36;                     // سماكة كتلة الورق الكلية (يمين + يسار)
  let hL = 0.22, hR = 0.14;                 // ارتفاع كتلتي الورق يساراً ويميناً (تتبع موضع الدرس في الكتاب)
  let spread = 1;                           // مقدار انحناء الصفحات (٠ مغلق، ١ مفتوح)
  const book = new THREE.Group(); scene.add(book);
  /* النصف الأيمن (الغلاف الأمامي + كتلة الورق اليمنى + صفحة الدرس) يدور حول محور الكعب عند الفتح والإغلاق */
  const rightHalf = new THREE.Group(); book.add(rightHalf);
  const rh = new THREE.Group(); rightHalf.add(rh);

  function canvasTex(cv) { const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = maxAniso; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; return t; }
  function linTex(cv) { const t = new THREE.CanvasTexture(cv); t.anisotropy = maxAniso; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
  function repTex(cv, r, srgb) { const t = new THREE.CanvasTexture(cv); if (srgb) t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(r, r); t.anisotropy = maxAniso; return t; }
  /* دقة رسم الصفحات: ١٫٥× على الشاشات الكبيرة لنص أحدّ، و١× على الجوال لتوفير الذاكرة */
  const RES = (coarsePtr || Math.min(window.innerWidth, window.innerHeight) < 600 || renderer.capabilities.maxTextureSize < 4096) ? 1 : 1.5;
  /* الورق: خامة Lambert بلا انعكاس لامع (لا وهج) + إضاءة ذاتية مضبوطة لكل سمة، ولا يمر عبر Tone Mapping
     حتى تبقى ألوان النص وتباينه كما رُسمت تماماً، مع تظليل خفيف من الإضاءة يحفظ الإحساس بالعمق */
  function paperMat(map, side) {
    const m = new THREE.MeshLambertMaterial({ map: map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.6, side: side || THREE.FrontSide });
    m.toneMapped = false; m.onBeforeCompile = paperShade;
    m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -1; return m;
  }

  /* تظليل الورق لكل بكسل: حسب ميلان الورقة (المسطّحة = ١ تماماً) + ظل المجسم الحقيقي من خريطة الظلال */
  function paperShade(sh) {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPaperN;')
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\nvPaperN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPaperN;')
      .replace('#include <tonemapping_fragment>', [
        'vec3 pn = normalize(vPaperN) * (gl_FrontFacing ? 1.0 : -1.0);',
        'float pd = dot(pn, vec3(0.2425, 0.9093, 0.3384));',
        'gl_FragColor.rgb *= clamp((0.5 + 0.5 * max(pd, 0.0)) / 0.95465, 0.5, 1.03);',
        '#ifdef USE_SHADOWMAP',
        'gl_FragColor.rgb *= mix(0.74, 1.0, getShadowMask());',
        '#endif',
        '#include <tonemapping_fragment>'].join('\n'));
  }

  /* مقطع الصفحة المفتوحة (منحنى S): انخفاض في التجليد، صعود حاد، قمة عند ٣٠٪ من العرض، ثم نزول هادئ نحو الحافة */
  const PA = 0.03 * W, PG = 0.018 * W;
  function profN(dn) {
    dn = clamp(dn, 0, 1);
    if (dn <= 0.3) { const k = 1 - dn / 0.3; return -PG + (PA + PG) * (1 - Math.pow(k, 2.2)); }
    const t = (dn - 0.3) / 0.7; return PA - 0.4 * PA * t * t * (3 - 2 * t);
  }
  const prof = d => profN(Math.abs(d) / W) * spread;
  /* تلاقي الصفحتين عند التجليد: مهما اختلفت سماكة الرزمتين تنحدر كل صفحة نحو ارتفاع مشترك عند الكعب (بلا درجة أو انكسار) */
  const gutH = (d, h) => ((hL + hR) / 2 - h) * (1 - ssm0(Math.abs(d) / (0.3 * W))) * spread;
  function ssm0(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }

  /* خامات إجرائية بلا صور خارجية */
  function grainCanvas(size, seed, base, spreadV, count, rmin, rmax, alpha) {
    const cv = document.createElement('canvas'); cv.width = cv.height = size; const x = cv.getContext('2d'), R = rng(seed);
    x.fillStyle = 'rgb(' + base + ',' + base + ',' + base + ')'; x.fillRect(0, 0, size, size);
    for (let i = 0; i < count; i++) {
      const v = Math.round(clamp(base + (R() - 0.5) * spreadV, 0, 255)), px = R() * size, py = R() * size, r = rmin + R() * (rmax - rmin), q = 0.55 + R() * 0.45, rot = R() * PI;
      x.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + alpha + ')';
      for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
        const cx = px + ox * size, cy = py + oy * size;
        if (cx + r < 0 || cx - r > size || cy + r < 0 || cy - r > size) continue;
        x.beginPath(); x.ellipse(cx, cy, r, r * q, rot, 0, PI * 2); x.fill();
      }
    }
    return cv;
  }
  /* حبيبات الجلد (Pebble grain) */
  const grainTile = grainCanvas(256, 7, 128, 120, 3200, 0.9, 2.6, 0.6);
  const mottleTile = grainCanvas(256, 9, 236, 40, 1400, 4, 16, 0.22);
  const leatherBump = repTex(grainTile, 2.2, false), leatherCol = repTex(mottleTile, 1.2, true);

  /* خريطة بيئة انعكاس (استوديو بصناديق ضوء) لانعكاس الجلد ولمعان التذهيب عند الدوران */
  const envRT = (function () {
    const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(), junk = [];
    const mk = (geo, color, side) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: color, side: side || THREE.DoubleSide })); junk.push(m); es.add(m); return m; };
    mk(new THREE.BoxGeometry(14, 9, 14), 0x2b3133, THREE.BackSide);
    [[5.5, 2.4, -2.5, 4.4, 2.5, 0xffffff], [2.2, 4.5, 6.9, 1.2, 0.5, 0xfff1de], [4, 1.6, 0.5, 2.4, -6.9, 0xcfe3ff], [3, 3, -6.9, 1.5, -1, 0x9fb5a8]].forEach(p => {
      const m = mk(new THREE.PlaneGeometry(p[0], p[1]), p[5]); m.position.set(p[2], p[3], p[4]); m.lookAt(0, 0, 0);
    });
    const rt = pm.fromScene(es, 0.035);
    junk.forEach(m => { m.geometry.dispose(); m.material.dispose(); }); pm.dispose();
    return rt;
  })();
  const envTex = envRT.texture;

  /* ---- شعارات الأغلفة: رسم إجرائي بخط ذهبي، يختارها المقرر بالاسم (cover.emblem) ---- */
  const EMBLEMS = {
    /* خلية بنواة ولولب DNA يعبرها */
    'cell-dna'(x, cx, ey) {
      x.lineWidth = 4;
      x.beginPath(); x.ellipse(cx, ey, 200, 175, 0, 0, PI * 2); x.stroke();
      x.lineWidth = 2; x.beginPath(); x.ellipse(cx, ey, 186, 161, 0, 0, PI * 2); x.stroke();
      x.lineWidth = 3.5; x.beginPath(); x.arc(cx + 70, ey - 40, 52, 0, PI * 2); x.stroke(); x.beginPath(); x.arc(cx + 78, ey - 46, 13, 0, PI * 2); x.fill();
      x.lineWidth = 2.5; for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.4, r = 120 + (k % 2) * 25; x.beginPath(); x.ellipse(cx + Math.cos(a) * r * 0.75, ey + Math.sin(a) * r * 0.6, 16, 8, a, 0, PI * 2); x.stroke(); }
      x.lineWidth = 4; for (let s = 0; s < 2; s++) { x.beginPath(); for (let i = 0; i <= 60; i++) { const yy = ey - 250 + i * 500 / 60, xx = cx - 60 + Math.sin(i / 60 * PI * 4 + s * PI) * 46; if (i) x.lineTo(xx, yy); else x.moveTo(xx, yy); } x.stroke(); }
      x.lineWidth = 2.5; for (let i = 2; i < 60; i += 4) { const yy = ey - 250 + i * 500 / 60, a = Math.sin(i / 60 * PI * 4) * 46; x.beginPath(); x.moveTo(cx - 60 + a, yy); x.lineTo(cx - 60 - a, yy); x.stroke(); }
    },
    /* الخلية إطاراً، وداخلها: ورقة نبات (النباتات)، ميتوكوندريون (طاقة الخلية)، سمكة (تنوع الحيوانات) */
    'life-energy'(x, cx, ey) {
      x.lineCap = 'round'; x.lineJoin = 'round';
      x.lineWidth = 4; x.beginPath(); x.ellipse(cx, ey, 200, 175, 0, 0, PI * 2); x.stroke();
      x.lineWidth = 2; x.beginPath(); x.ellipse(cx, ey, 186, 161, 0, 0, PI * 2); x.stroke();
      /* ورقة نبات بعرق وسطي وعروق جانبية */
      x.save(); x.translate(cx - 62, ey - 38); x.rotate(0.55);
      x.lineWidth = 4; x.beginPath(); x.moveTo(0, -92); x.bezierCurveTo(52, -60, 58, 40, 0, 96); x.bezierCurveTo(-58, 40, -52, -60, 0, -92); x.stroke();
      x.lineWidth = 3; x.beginPath(); x.moveTo(0, -84); x.lineTo(0, 118); x.stroke();
      x.lineWidth = 2.2; [-44, -12, 20, 52].forEach(y => [-1, 1].forEach(s => { x.beginPath(); x.moveTo(0, y); x.quadraticCurveTo(s * 22, y - 14, s * 38, y - 34); x.stroke(); }));
      x.restore();
      /* ميتوكوندريون بأعراف داخلية */
      x.save(); x.translate(cx + 82, ey - 30); x.rotate(0.42);
      x.lineWidth = 4; x.beginPath(); x.ellipse(0, 0, 70, 38, 0, 0, PI * 2); x.stroke();
      x.lineWidth = 2; x.beginPath(); x.ellipse(0, 0, 57, 26, 0, 0, PI * 2); x.stroke();
      x.lineWidth = 3; x.beginPath(); x.moveTo(-50, 0); for (let i = 1; i < 9; i++) x.lineTo(-50 + i * 12.5, i % 2 ? -13 : 13); x.lineTo(56, 0); x.stroke();
      x.restore();
      /* سمكة */
      x.save(); x.translate(cx + 10, ey + 92);
      x.lineWidth = 4; x.beginPath(); x.moveTo(-78, 0); x.bezierCurveTo(-40, -40, 40, -40, 70, 0); x.bezierCurveTo(40, 40, -40, 40, -78, 0); x.stroke();
      x.beginPath(); x.moveTo(66, 0); x.lineTo(106, -28); x.lineTo(98, 0); x.lineTo(106, 28); x.closePath(); x.stroke();
      x.lineWidth = 3; x.beginPath(); x.moveTo(-46, -16); x.quadraticCurveTo(-36, 0, -46, 16); x.stroke();
      x.beginPath(); x.arc(-58, -6, 6, 0, PI * 2); x.fill();
      x.restore();
      /* شرارات الطاقة */
      [[cx + 10, ey - 110, 7], [cx + 30, ey - 130, 5], [cx - 8, ey - 132, 4]].forEach(d => { x.beginPath(); x.arc(d[0], d[1], d[2], 0, PI * 2); x.fill(); });
    }
  };

  /* ---- الغلاف الأمامي: جلد بلون المقرر مع تذهيب ونقش بارز/غائر مولّد ---- */
  function makeCoverMaps(spineMode, cv) {
    const CW = spineMode ? 256 : 1024, CH = spineMode ? 1024 : Math.round(1024 * BD / BW);
    const mk = () => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return c; };
    const hC = mk(), gC = mk(), h = hC.getContext('2d'), g = gC.getContext('2d');
    h.fillStyle = '#808080'; h.fillRect(0, 0, CW, CH);
    h.globalAlpha = 0.7; h.fillStyle = h.createPattern(grainTile, 'repeat'); h.fillRect(0, 0, CW, CH); h.globalAlpha = 1;
    g.clearRect(0, 0, CW, CH);   // قناع الذهب شفاف خارج الزخارف (يُستعمل كألفا عند التلوين)
    /* draw(fn, gilt): الأشكال الغائرة تُرسم في خريطة الارتفاع، والمذهّبة أيضاً في قناع الذهب */
    const LOW = 'rgb(58,58,58)', HIGH = 'rgb(205,205,205)';
    function draw(fn, gilt, col) { h.save(); fn(h, col || LOW); h.restore(); if (gilt) { g.save(); fn(g, '#ffffff'); g.restore(); } }
    const rect = (inset, lw) => (x, c) => { x.strokeStyle = c; x.lineWidth = lw; x.strokeRect(inset, inset, CW - 2 * inset, CH - 2 * inset); };
    if (!spineMode) {
      const cx = CW / 2;
      /* أخدود المفصل (French groove) قرب الكعب */
      draw((x) => { const gx = CW - Math.round(0.13 / BW * CW), gr = x.createLinearGradient(gx - 12, 0, gx + 12, 0); gr.addColorStop(0, 'rgba(128,128,128,0)'); gr.addColorStop(0.5, 'rgba(25,25,25,1)'); gr.addColorStop(1, 'rgba(128,128,128,0)'); x.fillStyle = gr; x.fillRect(gx - 12, 0, 24, CH); });
      draw(rect(34, 3)); draw(rect(46, 1.5));                         // إطار غائر مزدوج (Blind)
      draw(rect(80, 4), true); draw(rect(92, 1.6), true);             // إطار مذهّب مزدوج
      /* زخارف الزوايا */
      [[80, 80, 1, 1], [CW - 80, 80, -1, 1], [80, CH - 80, 1, -1], [CW - 80, CH - 80, -1, -1]].forEach(q => draw((x, c) => {
        x.translate(q[0], q[1]); x.scale(q[2], q[3]); x.strokeStyle = c; x.fillStyle = c; x.lineWidth = 3;
        x.beginPath(); x.arc(0, 0, 44, 0, PI / 2); x.stroke(); x.beginPath(); x.arc(0, 0, 28, 0, PI / 2); x.stroke();
        x.beginPath(); x.moveTo(20, 20); x.lineTo(30, 12); x.lineTo(40, 20); x.lineTo(30, 28); x.closePath(); x.fill();
      }, true));
      /* العنوان المذهّب */
      draw((x, c) => { x.fillStyle = c; x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 168px ' + FONT; const tw = x.measureText(cv.title).width; if (tw > CW - 220) x.font = '800 ' + Math.floor(168 * (CW - 220) / tw) + 'px ' + FONT; x.fillText(cv.title, cx, CH * 0.27); }, true);
      draw((x, c) => { x.strokeStyle = c; x.fillStyle = c; x.lineWidth = 3; x.beginPath(); x.moveTo(cx - 230, CH * 0.37); x.lineTo(cx - 20, CH * 0.37); x.moveTo(cx + 20, CH * 0.37); x.lineTo(cx + 230, CH * 0.37); x.stroke();
        x.beginPath(); x.moveTo(cx, CH * 0.37 - 12); x.lineTo(cx + 12, CH * 0.37); x.lineTo(cx, CH * 0.37 + 12); x.lineTo(cx - 12, CH * 0.37); x.closePath(); x.fill(); }, true);
      /* شعار المقرر بخط ذهبي رفيع (cover.emblem في إعداد المقرر) */
      draw((x, c) => { x.strokeStyle = c; x.fillStyle = c; (EMBLEMS[cv.emblem] || EMBLEMS['cell-dna'])(x, cx, CH * 0.62); }, true);
    } else {
      /* الكعب: أضلاع بارزة (Raised bands) + خطوط مذهّبة + العنوان على طول الكعب */
      [0.13, 0.25, 0.75, 0.87].forEach(v => { const y = v * CH;
        draw((x) => { const gr = x.createLinearGradient(0, y - 14, 0, y + 14); gr.addColorStop(0, 'rgba(128,128,128,0)'); gr.addColorStop(0.5, HIGH); gr.addColorStop(1, 'rgba(128,128,128,0)'); x.fillStyle = gr; x.fillRect(0, y - 14, CW, 28); });
        draw((x, c) => { x.fillStyle = c; x.fillRect(30, y - 22, CW - 60, 3); x.fillRect(30, y + 19, CW - 60, 3); }, true);
      });
      draw((x, c) => { x.translate(CW / 2, CH / 2); x.rotate(-PI / 2); x.fillStyle = c; x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 92px ' + FONT; x.fillText(cv.spineTitle, 0, 0); }, true);
    }
    /* الارتفاع ← خريطة نورمال (Sobel) */
    const hd = h.getImageData(0, 0, CW, CH).data, gd = g.getImageData(0, 0, CW, CH).data;
    const nC = mk(), oC = mk(), aC = mk(), nx = nC.getContext('2d'), ox = oC.getContext('2d');
    const nI = nx.createImageData(CW, CH), oI = ox.createImageData(CW, CH), nd = nI.data, od = oI.data, S = 2.4 / 255;
    const H = (x, y) => hd[((clamp(y, 0, CH - 1) * CW) + clamp(x, 0, CW - 1)) * 4];
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
      const dx = (H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x - 1, y) + H(x - 1, y + 1));
      const dy = (H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x, y - 1) + H(x + 1, y - 1));
      let vx = -dx * S, vy = dy * S, vz = 1; const l = 1 / Math.hypot(vx, vy, vz); vx *= l; vy *= l; vz *= l;
      const i = (y * CW + x) * 4, m = gd[i] / 255, gr = hd[i] / 255;
      nd[i] = (vx * 0.5 + 0.5) * 255; nd[i + 1] = (vy * 0.5 + 0.5) * 255; nd[i + 2] = (vz * 0.5 + 0.5) * 255; nd[i + 3] = 255;
      od[i] = 255; od[i + 1] = (0.62 - 0.08 * (gr - 0.5)) * (1 - m) * 255 + 0.27 * m * 255; od[i + 2] = m * 255; od[i + 3] = 255;
    }
    nx.putImageData(nI, 0, 0); ox.putImageData(oI, 0, 0);
    /* الألوان: جلد بلون المقرر بتموّج طبيعي + تعتيم في المواضع الغائرة + ذهب */
    const a = aC.getContext('2d');
    a.fillStyle = cv.leather; a.fillRect(0, 0, CW, CH);
    a.globalCompositeOperation = 'multiply'; a.fillStyle = a.createPattern(mottleTile, 'repeat'); a.fillRect(0, 0, CW, CH);
    a.globalAlpha = 0.45; a.drawImage(hC, 0, 0); a.globalAlpha = 1; a.globalCompositeOperation = 'source-over';
    const goldC = mk(), gx = goldC.getContext('2d'), gg = gx.createLinearGradient(0, 0, CW, CH);
    gg.addColorStop(0, '#b8913e'); gg.addColorStop(0.45, '#e2c47a'); gg.addColorStop(0.7, '#c9a24b'); gg.addColorStop(1, '#a8823a');
    gx.fillStyle = gg; gx.fillRect(0, 0, CW, CH); gx.globalCompositeOperation = 'destination-in'; gx.drawImage(gC, 0, 0);
    a.drawImage(goldC, 0, 0);
    return { map: canvasTex(aC), normalMap: linTex(nC), orm: linTex(oC) };
  }
  function coverMaterial(spineMode, t) {
    return new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(1, 1), roughnessMap: t.orm, metalnessMap: t.orm, roughness: 1, metalness: 1, envMap: envTex, envMapIntensity: 1, side: spineMode ? THREE.DoubleSide : THREE.FrontSide });
  }
  /* تبديل خرائط الغلاف/الكعب لمقرر آخر مع إتلاف الخرائط القديمة (لا تسرّب في ذاكرة GPU) */
  function swapCoverMaps(m, spineMode) {
    const old = new Set([m.map, m.normalMap, m.roughnessMap, m.metalnessMap].filter(Boolean)), t = makeCoverMaps(spineMode, cov);
    m.map = t.map; m.normalMap = t.normalMap; m.roughnessMap = t.orm; m.metalnessMap = t.orm; m.needsUpdate = true;
    old.forEach(x => x.dispose());
  }
  const coverMat = coverMaterial(false, makeCoverMaps(false, cov)), spineMat = coverMaterial(true, makeCoverMaps(true, cov));
  const leather = new THREE.MeshStandardMaterial({ color: new THREE.Color(cov.leather), map: leatherCol, bumpMap: leatherBump, bumpScale: 0.022, roughness: 0.68, metalness: 0.0, envMap: envTex, envMapIntensity: 0.55 });

  /* لوح الغلاف المقوّى: مستطيل بزوايا مستديرة مع حواف مشطوفة (Bevel) تلتقط الضوء */
  function boardGeo(w, d, t, r) {
    const bv = 0.012, bs = 0.011, hw = w / 2 - bs, hd = d / 2 - bs, s = new THREE.Shape();
    s.moveTo(-hw + r, -hd); s.lineTo(hw - r, -hd); s.quadraticCurveTo(hw, -hd, hw, -hd + r); s.lineTo(hw, hd - r); s.quadraticCurveTo(hw, hd, hw - r, hd);
    s.lineTo(-hw + r, hd); s.quadraticCurveTo(-hw, hd, -hw, hd - r); s.lineTo(-hw, -hd + r); s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
    const g = new THREE.ExtrudeGeometry(s, { depth: t - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bs, bevelSegments: 3, curveSegments: 6 });
    g.rotateX(PI / 2); g.translate(0, -bv, 0); g.computeVertexNormals(); return g;
  }
  const backBoard = new THREE.Mesh(boardGeo(BW, BD, BT, 0.04), leather); backBoard.position.set(-(HG + BW / 2), 0, 0); book.add(backBoard);
  const frontGeo = boardGeo(BW, BD, BT, 0.04);
  /* الوجه الخارجي (السفلي) يحمل التصميم؛ الوجه الداخلي يأخذ جلداً سادة من حافة الخامة */
  (function () { const p = frontGeo.attributes.position, uv = frontGeo.attributes.uv; for (let i = 0; i < p.count; i++) { if (p.getY(i) > -BT * 0.5) uv.setXY(i, 0.012 + (p.getX(i) + BW / 2) / BW * 0.006, 0.5 + p.getZ(i) / BD * 0.9); else uv.setXY(i, (BW / 2 - p.getX(i)) / BW, 1 - (p.getZ(i) + BD / 2) / BD); } uv.needsUpdate = true; })();
  const frontBoard = new THREE.Mesh(frontGeo, [coverMat, leather]); frontBoard.position.set(HG + BW / 2, 0, 0); rh.add(frontBoard);

  /* حواف الورق: أوراق متراصة دقيقة (٥١٢ ورقة لكل وحدة) مع تفاوت بسيط في السطوع وظل نحو الغلاف */
  function pageEdgeTex(vertical) {
    const L = 2048, S = 16, cv = document.createElement('canvas');
    cv.width = vertical ? S : L; cv.height = vertical ? L : S;
    const x = cv.getContext('2d'), R = rng(vertical ? 11 : 12);
    x.fillStyle = '#efe6d2'; x.fillRect(0, 0, cv.width, cv.height);
    for (let p = 0; p < L; p += 4) {
      const j = (R() - 0.5) * 0.06, c = Math.round(clamp(239 * (1 + j), 0, 255));
      x.fillStyle = 'rgb(' + c + ',' + Math.round(c * 0.963) + ',' + Math.round(c * 0.88) + ')';
      if (vertical) x.fillRect(0, L - p - 3, S, 3); else x.fillRect(p, 0, 3, S);
      x.fillStyle = 'rgba(84,64,38,' + (((p / 4) % 8 === 0 ? 0.5 : 0.3) + R() * 0.14).toFixed(3) + ')';
      if (vertical) x.fillRect(0, L - p - 4, S, 1); else x.fillRect(p + 3, 0, 1, S);
    }
    const hp = 0.07 * L, g = vertical ? x.createLinearGradient(0, L, 0, L - hp) : x.createLinearGradient(0, 0, hp, 0);
    g.addColorStop(0, 'rgba(58,44,24,0.38)'); g.addColorStop(1, 'rgba(58,44,24,0)');
    x.fillStyle = g; if (vertical) x.fillRect(0, L - hp, S, hp); else x.fillRect(0, 0, hp, S);
    const t = canvasTex(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  const edgeCapMat = new THREE.MeshStandardMaterial({ map: pageEdgeTex(true), roughness: 0.95, metalness: 0 });
  const edgeSideMat = new THREE.MeshStandardMaterial({ map: pageEdgeTex(false), roughness: 0.95, metalness: 0 });

  /* كتلة الورق: ٤ ملازم متدرجة بإزاحات دقيقة + حافة أمامية مقعّرة قليلاً (كعب مستدير) + سطح علوي يتبع منحنى S */
  function blockGeo(sg, h) {
    const top = h + prof(W), pts = [[0, 0]], offs = [0, 0.0045, -0.0015, 0.003], cav = 0.022;
    for (let s = 0; s < 4; s++) for (let k = 0; k <= 4; k++) { const y = top * (s + k / 4) / 4; pts.push([W - cav * Math.sin(PI * y / top) + offs[s], y]); }
    const N = 44; for (let i = 1; i <= N; i++) { const xx = W * Math.pow(1 - i / N, 1.8); pts.push([xx, h + prof(xx) + gutH(xx, h)]); }
    const shp = new THREE.Shape(); shp.moveTo(0, 0); for (let i = 1; i < pts.length; i++) shp.lineTo(pts[i][0] * sg, pts[i][1]);
    const g = new THREE.ExtrudeGeometry(shp, { depth: D, bevelEnabled: false, curveSegments: 1 });
    g.translate(0, 0, -D / 2); return g;
  }
  const blockL = new THREE.Mesh(blockGeo(-1, hL), [edgeCapMat, edgeSideMat]); book.add(blockL);
  const blockR = new THREE.Mesh(blockGeo(1, hR), [edgeCapMat, edgeSideMat]); rh.add(blockR);

  /* الكعب: قشرة جلدية منحنية تتشكل ديناميكياً بين اللوحين (مستديرة عند الإغلاق، ومقوّسة للأسفل عند الفتح) */
  const NSP = 28, spineGeo = new THREE.BufferGeometry();
  (function () {
    const pos = new Float32Array((NSP + 1) * 2 * 3), uv = new Float32Array((NSP + 1) * 2 * 2), idx = [];
    for (let i = 0; i <= NSP; i++) { uv.set([i / NSP, 0, i / NSP, 1], i * 4); if (i < NSP) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    spineGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); spineGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); spineGeo.setIndex(idx);
  })();
  const spine = new THREE.Mesh(spineGeo, spineMat); spine.frustumCulled = false; book.add(spine);
  const hbCv = document.createElement('canvas'); hbCv.width = 8; hbCv.height = 256;
  function drawHeadband() { const x = hbCv.getContext('2d'), hb = cov.headband; x.clearRect(0, 0, 8, 256); for (let i = 0; i < 64; i++) { x.fillStyle = i % 2 ? hb[0] : hb[1]; x.fillRect(0, i * 4, 8, 4); x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(0, i * 4 + 3, 8, 1); } }
  drawHeadband();
  const headTex = canvasTex(hbCv); headTex.wrapS = headTex.wrapT = THREE.RepeatWrapping; headTex.repeat.set(6, 1); headTex.rotation = PI / 2;
  const headMat = new THREE.MeshPhysicalMaterial({ map: headTex, roughness: 0.7, metalness: 0, sheen: new THREE.Color(cov.headbandSheen) });
  const headbands = [new THREE.Mesh(new THREE.BufferGeometry(), headMat), new THREE.Mesh(new THREE.BufferGeometry(), headMat)];
  /* سماكة قشرة الكعب عند طرفيه + بطانة داكنة تسدّ التجويف بين الكعب والملازم (لا فراغات ظاهرة) */
  const SPT = 0.024, capGeo = new THREE.BufferGeometry(), fillGeo = new THREE.BufferGeometry();
  (function () {
    const n = NSP + 1, cIdx = [], fIdx = [];
    for (let e = 0; e < 2; e++) { const o = e * 2 * n; for (let i = 0; i < NSP; i++) { const a = o + i, b = o + n + i; if (e) cIdx.push(a, b, a + 1, a + 1, b, b + 1); else cIdx.push(a, a + 1, b, a + 1, b + 1, b); } }
    for (let e = 0; e < 2; e++) { const o = e * (n + 1); for (let i = 0; i < NSP; i++) { if (e) fIdx.push(o, o + 1 + i, o + 2 + i); else fIdx.push(o, o + 2 + i, o + 1 + i); } }
    capGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(4 * n * 3), 3)); capGeo.setIndex(cIdx);
    fillGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(2 * (n + 1) * 3), 3)); fillGeo.setIndex(fIdx);
  })();
  const spineCap = new THREE.Mesh(capGeo, leather), spineFill = new THREE.Mesh(fillGeo, new THREE.MeshBasicMaterial({ color: cov.spineLining, side: THREE.DoubleSide }));
  [spineCap, spineFill].forEach(m => { m.frustumCulled = false; book.add(m); });
  const _in = []; for (let i = 0; i <= NSP; i++) _in.push(new THREE.Vector2());
  headbands.forEach(m => { m.frustumCulled = false; book.add(m); });
  const _sp = [], _v = new THREE.Vector2();
  for (let i = 0; i <= NSP; i++) _sp.push(new THREE.Vector2());
  let spineDirty = true;
  function updateSpine() {
    spineDirty = false;
    const a = rightHalf.rotation.z, o = 1 - a / PI, ca = Math.cos(a), sa = Math.sin(a), yh = rightHalf.position.y;
    const rot = (x, y) => _v.set(x * ca - y * sa, x * sa + y * ca);
    const L = new THREE.Vector2(-HG, -BT), Rl = rot(HG, -BT - yh).clone().add(new THREE.Vector2(0, yh));
    const R = Math.max(0.05, (yh + BT)), k1 = lerp(4 / 3 * R, 0.035, o), k2 = lerp(0, 0.11, o);
    const tR = rot(-1, 0).clone(), nR = rot(0, -1).clone();
    const P1 = new THREE.Vector2(L.x + k1, L.y - k2), P2 = new THREE.Vector2(Rl.x + k1 * tR.x + k2 * nR.x, Rl.y + k1 * tR.y + k2 * nR.y);
    const pos = spineGeo.attributes.position;
    for (let i = 0; i <= NSP; i++) {
      const t = i / NSP, u = 1 - t, b0 = u * u * u, b1 = 3 * u * u * t, b2 = 3 * u * t * t, b3 = t * t * t;
      const x = b0 * L.x + b1 * P1.x + b2 * P2.x + b3 * Rl.x, y = b0 * L.y + b1 * P1.y + b2 * P2.y + b3 * Rl.y;
      _sp[i].set(x, y); pos.setXYZ(i * 2, x, y, -BD / 2); pos.setXYZ(i * 2 + 1, x, y, BD / 2);
    }
    pos.needsUpdate = true; spineGeo.computeVertexNormals(); spineGeo.computeBoundingSphere();
    /* أشرطة الرأس والذيل: تتبع الكعب من الداخل */
    const cx = _sp.reduce((s, p) => s + p.x, 0) / _sp.length, cy = _sp.reduce((s, p) => s + p.y, 0) / _sp.length;
    /* الحافة الداخلية للقشرة: إزاحة عمودية على المماس نحو الداخل */
    for (let i = 0; i <= NSP; i++) {
      const a = _sp[Math.max(0, i - 1)], b = _sp[Math.min(NSP, i + 1)]; let nx = -(b.y - a.y), ny = b.x - a.x; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      if (nx * (cx - _sp[i].x) + ny * (cy - _sp[i].y) < 0) { nx = -nx; ny = -ny; }
      _in[i].set(_sp[i].x + nx * SPT, _sp[i].y + ny * SPT);
    }
    const cp = capGeo.attributes.position, fp = fillGeo.attributes.position, n1 = NSP + 1;
    const fcx = _in.reduce((s, p) => s + p.x, 0) / n1, fcy = _in.reduce((s, p) => s + p.y, 0) / n1;
    for (let e = 0; e < 2; e++) {
      const z = (e ? 1 : -1) * BD / 2, zf = (e ? 1 : -1) * (D / 2 + 0.03);
      for (let i = 0; i <= NSP; i++) { cp.setXYZ(e * 2 * n1 + i, _sp[i].x, _sp[i].y, z); cp.setXYZ(e * 2 * n1 + n1 + i, _in[i].x, _in[i].y, z); fp.setXYZ(e * (n1 + 1) + 1 + i, _in[i].x, _in[i].y, zf); }
      fp.setXYZ(e * (n1 + 1), fcx, fcy, zf);
    }
    cp.needsUpdate = true; fp.needsUpdate = true; capGeo.computeVertexNormals(); capGeo.computeBoundingSphere(); fillGeo.computeBoundingSphere();
    headbands.forEach((m, j) => {
      const z = (j ? 1 : -1) * (D / 2 + 0.006), pts = [];
      for (let i = 4; i <= NSP - 4; i += 2) { const p = _in[i], dx = fcx - p.x, dy = fcy - p.y, l = Math.hypot(dx, dy) || 1; pts.push(new THREE.Vector3(p.x + dx / l * 0.016, p.y + dy / l * 0.016, z)); }
      m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.014, 8, false);
    });
  }

  /* ظل تلامس ناعم بشكل الكتاب تحته مباشرة (يتنفّس مع طفو الكتاب) */
  const contactCv = document.createElement('canvas'); contactCv.width = 256; contactCv.height = 192;
  (function () { const x = contactCv.getContext('2d'); x.shadowColor = 'rgba(0,0,0,1)'; x.shadowBlur = 22; x.shadowOffsetX = 2000; x.fillStyle = '#000'; x.fillRect(-2000 + 46, 40, 164, 112); x.shadowBlur = 8; x.fillRect(-2000 + 56, 50, 144, 92); })();
  const contactTex = new THREE.CanvasTexture(contactCv);
  const contact = new THREE.Mesh(new THREE.PlaneGeometry((2 * (W + SQ)) * 256 / 164, BD * 192 / 112), new THREE.MeshBasicMaterial({ map: contactTex, color: 0x000000, transparent: true, depthWrite: false, opacity: 0.5 }));
  contact.rotation.x = -PI / 2; contact.position.y = -0.522; scene.add(contact);

  /* الأسطح المنحنية للصفحات (٦٦×٨ مقاطع) تُعاد تشكيلها عند تغيّر الانحناء */
  const shapes = [];
  function shapePage(r) { const a = r.g.attributes.position; for (let i = 0; i < a.count; i++) { const lx = a.getX(i), d = r.side > 0 ? lx + r.w / 2 : r.w / 2 - lx; a.setZ(i, prof(d) + gutH(d, r.hs === 'L' ? hL : hR)); } a.needsUpdate = true; r.g.computeVertexNormals(); }
  function pageGeo(w, side, hs) { const g = new THREE.PlaneGeometry(w, D, Math.max(10, Math.round(w * 20)), 8), r = { g: g, w: w, side: side, hs: hs || (side > 0 ? 'R' : 'L') }; shapes.push(r); shapePage(r); return g; }
  const rightCv = document.createElement('canvas'); rightCv.width = PW * RES; rightCv.height = PH * RES;
  const leftCv = document.createElement('canvas'); leftCv.width = PW * RES; leftCv.height = PH * RES;
  let rightTex = canvasTex(rightCv), rightKind = 'lesson';
  const leftTex = canvasTex(leftCv);
  const sheetBackCv = document.createElement('canvas'); sheetBackCv.width = 512; sheetBackCv.height = 660;
  const sheetBackTex = canvasTex(sheetBackCv);

  const rightMat = paperMat(rightTex), leftMat = paperMat(leftTex);
  const rightPage = new THREE.Mesh(pageGeo(W, 1), rightMat); rightPage.rotation.x = -PI / 2; rightPage.position.set(W / 2, 0, 0); rh.add(rightPage);
  const leftPage = new THREE.Mesh(pageGeo(W, -1), leftMat); leftPage.rotation.x = -PI / 2; leftPage.position.set(-W / 2, 0, 0); book.add(leftPage);
  rightPage.receiveShadow = leftPage.receiveShadow = true;

  /* ظل التجليد الأوسط (انسداد ضوئي ناعم) */
  const GUT = 0.82; let vigK = 1;
  function gutterTex(frac) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 4; const x = cv.getContext('2d');
    const g = x.createLinearGradient(0, 0, 512 * frac, 0);
    g.addColorStop(0, 'rgba(18,14,8,0.5)'); g.addColorStop(0.07, 'rgba(18,14,8,0.34)'); g.addColorStop(0.24, 'rgba(18,14,8,0.12)'); g.addColorStop(0.55, 'rgba(18,14,8,0.025)'); g.addColorStop(1, 'rgba(18,14,8,0)');
    x.clearRect(0, 0, 512, 4); x.fillStyle = g; x.fillRect(0, 0, 512 * frac, 4);
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t;
  }
  const pageVigMat = new THREE.MeshBasicMaterial({ map: gutterTex(1), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, fog: false });
  pageVigMat.toneMapped = false;
  const vigGeo = pageGeo(GUT, 1);
  const vigR = new THREE.Mesh(vigGeo, pageVigMat); vigR.rotation.x = -PI / 2; vigR.position.set(GUT / 2, 0, 0); rh.add(vigR);
  const vigL = new THREE.Mesh(pageGeo(GUT, 1, 'L'), pageVigMat); vigL.rotation.set(-PI / 2, 0, PI); vigL.position.set(-GUT / 2, 0, 0); book.add(vigL);

  /* ورقة التقليب المقوّسة 36×6 + أوراق المروحة عند فتح الكتاب */
  const SEG = 36, ZSEG = 6;
  function stripGeo() { const g = new THREE.PlaneGeometry(W, D, SEG, ZSEG); g.rotateX(-PI / 2); g.translate(W / 2, 0, 0); return g; }
  const sheetGeo = stripGeo();
  const sUVa = sheetGeo.attributes.uv, sN = sheetGeo.attributes.position.count;
  const sCol = new Uint16Array(sN), sRow = new Float32Array(sN);
  for (let i = 0; i < sN; i++) { sCol[i] = Math.round(sUVa.getX(i) * SEG); sRow[i] = 1 - sUVa.getY(i); }
  const frontMat = paperMat(rightTex, THREE.FrontSide), backMat = paperMat(sheetBackTex, THREE.BackSide);
  [frontMat, backMat].forEach(m => { m.transparent = true; m.polygonOffsetFactor = -2; });
  const sheetVigMat = new THREE.MeshBasicMaterial({ map: gutterTex(GUT / W), transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false });
  sheetVigMat.toneMapped = false;
  const sheet = new THREE.Group(); sheet.visible = false;
  sheet.add(new THREE.Mesh(sheetGeo, frontMat)); sheet.add(new THREE.Mesh(sheetGeo, backMat)); sheet.add(new THREE.Mesh(sheetGeo, sheetVigMat));
  sheet.children.forEach(c => { c.frustumCulled = false; });
  book.add(sheet);
  const NLEAF = 6, leaves = [], leafMats = [];
  for (let i = 0; i < NLEAF; i++) { const lm = paperMat(sheetBackTex, THREE.DoubleSide); lm.transparent = true; leafMats.push(lm); const m = new THREE.Mesh(stripGeo(), lm); m.visible = false; m.frustumCulled = false; book.add(m); leaves.push({ m: m, e: 0, amp: 0 }); }

  /* ظل الورقة المقلّبة على الصفحة التي تغطيها: يمتد حتى إسقاط طرفها ويشتد كلما اقتربت منها */
  const fsCv = document.createElement('canvas'); fsCv.width = 256; fsCv.height = 4;
  (function () { const x = fsCv.getContext('2d'), g = x.createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(0.55, 'rgba(0,0,0,0.8)'); g.addColorStop(0.86, 'rgba(0,0,0,0.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 4); })();
  const fsTex = new THREE.CanvasTexture(fsCv); fsTex.minFilter = THREE.LinearFilter; fsTex.generateMipmaps = false;
  const flipShadowMat = new THREE.MeshBasicMaterial({ map: fsTex, color: 0x000000, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, fog: false });
  flipShadowMat.toneMapped = false;
  const fsGeo = pageGeo(W, 1);
  const fsR = new THREE.Mesh(fsGeo, flipShadowMat); fsR.rotation.x = -PI / 2; fsR.position.set(W / 2, 0, 0); fsR.visible = false; book.add(fsR);
  const fsL = new THREE.Mesh(pageGeo(W, 1, 'L'), flipShadowMat); fsL.rotation.set(-PI / 2, 0, PI); fsL.position.set(-W / 2, 0, 0); fsL.visible = false; book.add(fsL);

  /* ظل تلامس ناعم تحت المجسم يلتصق بالورقة المنحنية (خريطة شعاعية على سطح الصفحة نفسها) */
  const blobCv = document.createElement('canvas'); blobCv.width = blobCv.height = 128;
  (function () { const x = blobCv.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 63); g.addColorStop(0, 'rgba(0,0,0,0.6)'); g.addColorStop(0.3, 'rgba(0,0,0,0.4)'); g.addColorStop(0.65, 'rgba(0,0,0,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); })();
  const blobTex = new THREE.CanvasTexture(blobCv);
  const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, color: 0x000000, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false });
  blobMat.toneMapped = false;
  const blob = new THREE.Mesh(pageGeo(W, 1, 'L'), blobMat); blob.rotation.set(-PI / 2, 0, PI); blob.position.set(-W / 2, 0, 0); book.add(blob);
  const MODEL_D = 0.52, MODEL_Z = 0.22;   // موضع المجسم على الصفحة اليسرى (نسبة من عرضها بدءاً من التجليد)
  function setBlob(r, k) {
    blobTex.repeat.set(W / (2 * r), D / (2 * r)); blobTex.offset.set(0.5 - MODEL_D * blobTex.repeat.x, 0.5 - (0.5 + MODEL_Z / D) * blobTex.repeat.y); blobK = k;
  }
  let blobK = 0;

  /* تطبيق ارتفاعات الكتلتين والانحناء على كل الأجزاء */
  function applyStack(rebuild) {
    if (rebuild) { blockL.geometry.dispose(); blockL.geometry = blockGeo(-1, hL); blockR.geometry.dispose(); blockR.geometry = blockGeo(1, hR); shapes.forEach(shapePage); }
    leftPage.position.y = hL + 0.004; rightPage.position.y = hR + 0.004; vigL.position.y = hL + 0.0075; vigR.position.y = hR + 0.0075;
    fsL.position.y = hL + 0.0085; fsR.position.y = hR + 0.0085; blob.position.y = hL + 0.007;
    const yh = (hL + hR) / 2 + 0.006; rightHalf.position.y = yh; rh.position.y = -yh; spineDirty = true;
  }
  function stackFor(idx, total) {
    const f = total > 1 ? clamp(idx / (total - 1), 0, 1) : 0, mn = 0.12, r = mn + (T_TOTAL - 2 * mn) * f;
    return [T_TOTAL - r, r];
  }
  applyStack(false);

  const NR = ZSEG + 1, chX = new Float32Array(NR * (SEG + 1)), chY = new Float32Array(NR * (SEG + 1));
  const sR = new Uint8Array(sN); for (let v = 0; v < sN; v++) sR[v] = Math.round(sRow[v] * ZSEG);
  const ssm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  /* lead.w: صف الإمساك (١ = الزاوية السفلية القريبة من القارئ). الزاوية الممسوكة تسبق بقية الورقة فتنثني قطرياً كالورق الحقيقي */
  const lead = { w: 1, k: 0.42 }, sheetInfo = { tipX: 0, lift: 0 };
  /* سلسلة مقاطع (مكافئة لسلسلة العظام) تُحل لكل صف: amp مقدار الانثناء ويُحسب من السرعة، وتنتقل القاعدة بين ارتفاعي الكتلتين */
  function poseStrip(geo, phi, sgn, prog, ampIn, info) {
    const attr = geo.attributes.position, ds = W / SEG, p = clamp(prog === undefined ? 0.5 : prog, 0, 1), sp = Math.sin(PI * p);
    const amp = ampIn !== undefined ? ampIn : sp * (1 - 0.45 * ssm(0.45, 1, p));
    const lift = ssm(0, 1, clamp(Math.min(p, 1 - p) * 7, 0, 1));
    const hS = sgn < 0 ? hR : hL, hE = sgn < 0 ? hL : hR, hMid = lerp(hS, hE, p), p0 = prof(0);
    for (let r = 0; r < NR; r++) {
      const w = r / ZSEG, kr = clamp(1 - Math.abs(w - lead.w), 0, 1) - 0.5;
      const ph = phi - sgn * lead.k * sp * kr, o = r * (SEG + 1);
      let x = 0, y = 0;
      for (let i = 0; i <= SEG; i++) {
        const u = i / SEG, q = 0.55 * u + 0.45 * (1 - Math.cos(u * PI * 0.5));
        const th = clamp(ph + sgn * 1.15 * amp * q, 0, PI);
        chX[o + i] = x; chY[o + i] = y;
        x += Math.cos(th) * ds; y += Math.sin(th) * ds;
      }
    }
    for (let v = 0; v < sN; v++) {
      const i = sCol[v], u = i / SEG, w = sRow[v], o = sR[v] * (SEG + 1) + i, cx = chX[o];
      const curl = 0.12 * amp * Math.pow(u, 1.5) * Math.sin(PI * w);
      const hs = cx >= 0 ? hR : hL, hM = (hL + hR) / 2, base = (1 - lift) * (hs + gutH(cx, hs)) + lift * (hMid + (hM - hMid) * (1 - ssm(0, 0.3 * W, Math.abs(cx)))) + 0.018;
      attr.setXYZ(v, cx, base + chY[o] + curl + prof(cx) * (1 - lift) + p0 * lift, -D / 2 + w * D);
    }
    if (info) { const mid = (ZSEG >> 1) * (SEG + 1) + SEG; info.tipX = chX[mid]; info.lift = chY[mid]; }
    attr.needsUpdate = true; geo.computeVertexNormals();
  }
  function poseSheet(phi, sgn, prog, ampIn) { poseStrip(sheetGeo, phi, sgn, prog, ampIn, sheetInfo); }
  function updateFlipShadow() {
    const on = sheet.visible, tx = sheetInfo.tipX, reach = Math.abs(tx);
    if (!on || reach < 0.05) { fsR.visible = fsL.visible = false; return; }
    /* كلما ارتفعت الورقة اتسع الظل وخفّ، وكلما اقتربت من الصفحة ضاق واشتد */
    const h = clamp(sheetInfo.lift / W, 0, 1), k = (1 - h * 0.55) * clamp(reach / 0.6, 0, 1) * Math.min(1, frontMat.opacity);
    fsTex.repeat.set(W / Math.max(reach * 1.08, 0.05), 1);
    flipShadowMat.opacity = k * flipShadowK;
    fsR.visible = tx > 0; fsL.visible = tx < 0;
  }

  /* ---------------------------------------------------------------
   * رسم الصفحات على Canvas (فاتح ورقي + داكن زمردي)
   * ------------------------------------------------------------- */
  function rr(x, px, py, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(px, py, w, h, r); else x.rect(px, py, w, h); }
  function wrapText(x, text, maxW, maxLines) {
    const words = String(text).split(/\s+/).filter(Boolean), lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width <= maxW || !cur) cur = t; else { lines.push(cur); cur = w; } }
    if (cur) lines.push(cur);
    if (maxLines && lines.length > maxLines) { lines.length = maxLines; let l = lines[maxLines - 1]; while (l.length > 1 && x.measureText(l + '…').width > maxW) l = l.slice(0, -1); lines[maxLines - 1] = l.replace(/\s+$/, '') + '…'; }
    return lines;
  }
  const cleanTxt = s => String(s || '').replace(/\[\[(.*?)\]\]/g, '$1').trim();

  /* ورق كريمي دافئ في الوضعين (أغمق قليلاً في الداكن، وليس أبيض ناصعاً أبداً) بحبر داكن عالي التباين */
  const fibreTile = grainCanvas(256, 31, 236, 60, 2600, 0.4, 1.6, 0.5);
  function pagePalette(forceDark) {
    const dark = forceDark || curTheme !== 'light';
    return {
      bg0: dark ? '#EFE6D0' : '#F7F0E1', bg1: dark ? '#E6DBC2' : '#EFE6D1', border: 'rgba(31,77,58,0.22)',
      spine0: 'rgba(60,44,22,0.22)', spine1: 'rgba(60,44,22,0)',
      bar0: '#1F4D3A', bar1: '#2f7a5b', bar2: '#C9A24B',
      pillBg: 'rgba(31,77,58,0.10)', pillStroke: 'rgba(31,77,58,0.34)', pillTxt: '#1F4D3A',
      title: '#2A2418', accentEnd: '#1F4D3A',
      mainBg: dark ? 'rgba(31,77,58,0.09)' : 'rgba(31,77,58,0.075)', mainBar: '#1F4D3A', mainHead: '#1F4D3A', mainTxt: '#2A2418',
      ptsHead: '#1F4D3A', bullet: '#2f7a5b', ptsTxt: '#2A2418',
      tipBg: 'rgba(201,162,75,0.16)', tipStroke: 'rgba(160,120,40,0.55)', tipHead: '#7A5410', tipTxt: '#3B2A0C',
      footLine: 'rgba(31,77,58,0.24)', footNum: '#1F4D3A', footBrand: 'rgba(42,36,24,0.66)',
      leftTitle: '#2A2418', leftSub: '#1F4D3A', leftRing: 'rgba(31,77,58,0.16)', leftHint: 'rgba(42,36,24,0.66)'
    };
  }
  function paperBase(x, side, forceDark) {
    const P = pagePalette(forceDark);
    const g = x.createLinearGradient(0, 0, PW, PH); g.addColorStop(0, P.bg0); g.addColorStop(1, P.bg1); x.fillStyle = g; x.fillRect(0, 0, PW, PH);
    /* ألياف الورق: تفاوت سطوع ±٢٪ */
    x.save(); x.globalAlpha = 0.07; x.globalCompositeOperation = 'multiply'; x.fillStyle = x.createPattern(fibreTile, 'repeat'); x.fillRect(0, 0, PW, PH); x.restore();
    x.strokeStyle = P.border; x.lineWidth = 4; x.strokeRect(22, 22, PW - 44, PH - 44);
    const sg = side === 'right' ? x.createLinearGradient(0, 0, 128, 0) : x.createLinearGradient(PW, 0, PW - 128, 0);
    sg.addColorStop(0, P.spine0); sg.addColorStop(1, P.spine1); x.fillStyle = sg; x.fillRect(side === 'right' ? 0 : PW - 128, 0, 128, PH);
    const bar = x.createLinearGradient(0, 0, PW, 0); bar.addColorStop(0, P.bar0); bar.addColorStop(0.55, P.bar1); bar.addColorStop(1, P.bar2); x.fillStyle = bar; x.fillRect(0, 0, PW, 12);
    return P;
  }
  function drawSheetBack() {
    const x = sheetBackCv.getContext('2d'), P = pagePalette();
    const g = x.createLinearGradient(0, 0, 512, 660);
    g.addColorStop(0, P.bg0); g.addColorStop(1, P.bg1);
    x.fillStyle = g; x.fillRect(0, 0, 512, 660);
    x.strokeStyle = P.border; x.lineWidth = 2; x.strokeRect(12, 12, 488, 636);
    const sg = x.createLinearGradient(512, 0, 440, 0);
    sg.addColorStop(0, P.spine0); sg.addColorStop(1, P.spine1);
    x.fillStyle = sg; x.fillRect(440, 0, 72, 660);
    const bar = x.createLinearGradient(0, 0, 512, 0);
    bar.addColorStop(0, P.bar0); bar.addColorStop(0.55, P.bar1); bar.addColorStop(1, P.bar2);
    x.fillStyle = bar; x.fillRect(0, 0, 512, 6);
    sheetBackTex.needsUpdate = true;
  }
  function lessonData(p) {
    const L = (p && p.lesson) || {};
    const pick = function () { for (let i = 0; i < arguments.length; i++) { const v = L[arguments[i]]; if (v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length)) return v; } return ''; };
    const flat = it => typeof it === 'string' ? cleanTxt(it) : (it && typeof it === 'object') ? cleanTxt((it.text || it.title || it.label || it.name || '') + (it.desc ? ': ' + it.desc : '')) : cleanTxt(it);
    let pts = pick('keyPoints', 'key_points', 'points', 'goals', 'highlights', 'bullets', 'summaryPoints', 'notes');
    if (typeof pts === 'string') pts = pts.split(/\n|•|●|\u2022/).map(cleanTxt).filter(Boolean);
    pts = Array.isArray(pts) ? pts.map(flat).filter(Boolean) : [];
    if (pts.length < 4 && Array.isArray(L.sections)) {
      L.sections.forEach(sec => {
        if (sec && sec.heading && pts.length < 5) { const h = cleanTxt(sec.heading).replace(/^[^\u0600-\u06FF0-9A-Za-z]+/, '').trim(); if (h && !pts.includes(h)) pts.push(h); }
        if (sec && Array.isArray(sec.cards)) { sec.cards.forEach(c => { if (c && c.title && pts.length < 5) { const t = cleanTxt(c.title); if (t && !pts.includes(t)) pts.push(t); } }); }
      });
    }
    let main = pick('mainIdea', 'main_idea', 'keyIdea', 'idea', 'summary', 'objective', 'description', 'intro');
    if (!main && Array.isArray(L.sections) && L.sections[0] && L.sections[0].paragraphs) main = L.sections[0].paragraphs[0];
    if (typeof main === 'object') main = flat(main);
    let tip = pick('examTip', 'exam_tip', 'examNote', 'tip', 'warning', 'quizTip', 'examAlert'); if (typeof tip === 'object') tip = flat(tip);
    return { chapter: cleanTxt((p && p.chapterTitle) || L.chapterTitle || L.chapter || ''), title: cleanTxt(pick('title', 'name', 'heading', 'lessonTitle') || 'درس جديد'), main: cleanTxt(main), points: pts.slice(0, 5), tip: cleanTxt(tip), page: p && p.pageIndex !== undefined ? p.pageIndex : 0, total: (p && p.totalPages) || 0 };
  }
  /* ---------------------------------------------------------------
   * مسار وضوح النص العربي (Text Pipeline)
   * يُقاس الحجم الظاهر لسطر المتن عند وضعية القراءة (بكسل CSS) ثم يُضبط مقياس الخط TS حتى يظهر المتن بـ ١٨px
   * على الأقل، ولا يُسمح بالتصغير التلقائي تحت ١٦px (kMin)؛ إن لم يتسع المحتوى تُختصر النقاط بدل تصغير الخط
   * (النص الكامل متاح دائماً في «وضع القراءة»). الخامة: Canvas بدقة تفوق مساحة الصفحة على الشاشة بالبكسل الفعلي،
   * مع Mipmaps + أقصى Anisotropy + sRGB + حبر داكن على ورق كريمي (تباين عالٍ = حدة أعلى).
   * ------------------------------------------------------------- */
  const BODY0 = 31;
  let TS = 1, kMin = 0.6, typeTimer = 0, typeDirty = false, lastK = 1;
  function updateTypeScale(ppu) {
    if (!(ppu > 0)) return;
    const f18 = 18 * PW / (W * ppu), f16 = 16 * PW / (W * ppu);
    const ts = clamp(f18 / BODY0, 1, 1.8), km = clamp(f16 / (BODY0 * ts), 0.55, 1);
    if (Math.abs(ts - TS) / TS > 0.04 || Math.abs(km - kMin) > 0.03) { TS = ts; kMin = km; scheduleRedraw(); }
    updateMetrics();
  }
  function updateMetrics() {
    const css = f => +(f * W / PW * metrics.ppu).toFixed(1);
    metrics.bodyCss = css(BODY0 * TS * lastK); metrics.mainCss = css(34 * TS * lastK); metrics.titleCss = css(Math.min(62 * TS, 88) * lastK);
    metrics.canvasW = PW * RES; metrics.typeScale = +TS.toFixed(3); metrics.k = +lastK.toFixed(3); metrics.focus = readFocus;
  }
  function scheduleRedraw() {
    if (typeTimer) clearTimeout(typeTimer);
    typeTimer = setTimeout(() => { typeTimer = 0; if (flip.active || dv.active) { typeDirty = true; return; } redrawPages(); }, 180);
  }
  function redrawPages() {
    typeDirty = false;
    if (rightKind !== 'divider') rebuildPageData();
    const old = rightTex; rightTex = (rightKind === 'divider' && dv.ch) ? makeDividerTexture(dv.ch) : pageTexFor(lastPageData); setRightMap(rightTex); if (old && old !== rightTex) release(old);
    if (dv.left && dv.ch) drawDividerLeft(dv.ch); else drawLeftPage(lastModelName);
    poke();
  }
  /* تخطيط صفحة الدرس: draw=false قياس فقط؛ يعيد true إن اتسع المحتوى */
  function pageLayout(x, data, k, b, draw) {
    const RIGHT = PW - 74, LEFT = 104, CW = RIGHT - LEFT, s = TS * k;
    const P = draw ? paperBase(x, 'right') : pagePalette();
    x.direction = 'rtl'; x.textAlign = 'right'; x.textBaseline = 'top';
    let y = 52;
    if (data.chapter) {
      const fs = Math.round(Math.min(28 * TS, 38) * k), ph = Math.round(fs * 1.95);
      x.font = '700 ' + fs + 'px ' + FONT; const txt = data.chapter, w = Math.min(CW, x.measureText(txt).width + 52);
      if (draw) { x.fillStyle = P.pillBg; rr(x, RIGHT - w, y, w, ph, ph / 2); x.fill(); x.strokeStyle = P.pillStroke; x.lineWidth = 2; x.stroke(); x.fillStyle = P.pillTxt; x.fillText(wrapText(x, txt, w - 40, 1)[0], RIGHT - 26, y + Math.round((ph - fs * 1.25) / 2)); }
      y += ph + Math.round(22 * s);
    }
    const tfs = Math.round(Math.min(62 * TS, 88) * k); x.font = '800 ' + tfs + 'px ' + FONT;
    const tl = wrapText(x, data.title, CW, 2), lh = Math.round(tfs * 1.32);
    if (draw) { x.fillStyle = P.title; tl.forEach((l, i) => x.fillText(l, RIGHT, y + i * lh)); }
    y += tl.length * lh + 8;
    if (draw) { const ac = x.createLinearGradient(RIGHT - 280, 0, RIGHT, 0); ac.addColorStop(0, 'rgba(16,185,129,0)'); ac.addColorStop(1, P.accentEnd); x.fillStyle = ac; x.fillRect(RIGHT - 280, y, 280, 6); }
    y += Math.round(24 * s);
    const bfs = Math.round(BODY0 * s), blh = Math.round(bfs * 1.62);
    let tipLines = [], tipH = 0;
    if (data.tip) { x.font = '600 ' + bfs + 'px ' + FONT; tipLines = wrapText(x, data.tip, CW - 56, b.tl); tipH = Math.round(30 * s * 1.9) + tipLines.length * Math.round(bfs * 1.55) + 22; }
    const limit = PH - 112 - tipH - (tipH ? 16 : 0);
    if (data.main) {
      const fs = Math.round(34 * s), lh2 = Math.round(fs * 1.62); x.font = '500 ' + fs + 'px ' + FONT;
      const ml = wrapText(x, data.main, CW - 54, b.ml), hh = Math.round(32 * s * 1.75), bh = hh + ml.length * lh2 + 20;
      if (draw) {
        x.fillStyle = P.mainBg; rr(x, LEFT, y, CW, bh, 20); x.fill(); x.fillStyle = P.mainBar; rr(x, RIGHT - 9, y + 8, 9, bh - 16, 5); x.fill();
        x.font = '800 ' + Math.round(32 * s) + 'px ' + FONT; x.fillStyle = P.mainHead; x.fillText('الفكرة الرئيسة', RIGHT - 30, y + 12);
        x.font = '500 ' + fs + 'px ' + FONT; x.fillStyle = P.mainTxt; ml.forEach((l, i) => x.fillText(l, RIGHT - 30, y + hh + i * lh2));
      }
      y += bh + Math.round(20 * s);
    }
    const pts = data.points.slice(0, b.np);
    if (pts.length) {
      const hfs = Math.round(Math.min(35 * TS, 50) * k); x.font = '800 ' + hfs + 'px ' + FONT;
      if (draw) { x.fillStyle = P.ptsHead; x.fillText('الأهداف وأبرز النقاط', RIGHT, y); }
      y += Math.round(hfs * 1.45);
      x.font = '500 ' + bfs + 'px ' + FONT;
      for (let i = 0; i < pts.length; i++) {
        const pl = wrapText(x, pts[i], CW - 48, 2);
        if (draw) { x.fillStyle = P.bullet; x.beginPath(); x.arc(RIGHT - 12, y + blh / 2 - 2, Math.max(7, 8 * s), 0, PI * 2); x.fill(); x.fillStyle = P.ptsTxt; pl.forEach((l, j) => x.fillText(l, RIGHT - 36, y + j * blh)); }
        y += pl.length * blh + Math.round(10 * s);
      }
    }
    if (draw && data.tip) {
      const ty = PH - 100 - tipH, hfs = Math.round(Math.min(31 * TS, 44) * k);
      x.fillStyle = P.tipBg; rr(x, LEFT, ty, CW, tipH, 20); x.fill(); x.strokeStyle = P.tipStroke; x.lineWidth = 2.5; rr(x, LEFT, ty, CW, tipH, 20); x.stroke();
      x.font = '800 ' + hfs + 'px ' + FONT; x.fillStyle = P.tipHead; x.fillText('خلاصة للاختبار', RIGHT - 26, ty + 14);
      x.font = '600 ' + bfs + 'px ' + FONT; x.fillStyle = P.tipTxt; tipLines.forEach((l, i) => x.fillText(l, RIGHT - 26, ty + Math.round(30 * s * 1.9) + i * Math.round(bfs * 1.55)));
    }
    return y <= limit;
  }
  function drawLessonPage(cv, data) {
    const x = cv.getContext('2d');
    x.setTransform(cv.width / PW, 0, 0, cv.height / PH, 0, 0); x.clearRect(0, 0, PW, PH);
    const ks = [1, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.55].filter(k => k >= kMin - 1e-6);
    if (!ks.length || ks[ks.length - 1] > kMin + 1e-6) ks.push(kMin);
    const n = data.points.length, budgets = [];
    for (let np = n; np >= Math.min(2, n); np--) budgets.push({ np: np, ml: 5, tl: 3 });
    budgets.push({ np: Math.min(2, n), ml: 4, tl: 2 }, { np: Math.min(1, n), ml: 3, tl: 2 }, { np: 0, ml: 3, tl: 2 });
    let pick = null;
    for (let bi = 0; bi < budgets.length && !pick; bi++) for (let ki = 0; ki < ks.length; ki++) { if (pageLayout(x, data, ks[ki], budgets[bi], false)) { pick = { k: ks[ki], b: budgets[bi] }; break; } }
    if (!pick) pick = { k: kMin, b: budgets[budgets.length - 1] };
    pageLayout(x, data, pick.k, pick.b, true);
    lastK = pick.k; updateMetrics();
    const P = pagePalette(), RIGHT = PW - 74, LEFT = 104, fk = Math.min(TS, 1.35);
    x.strokeStyle = P.footLine; x.lineWidth = 2; x.beginPath(); x.moveTo(LEFT, PH - 82); x.lineTo(RIGHT, PH - 82); x.stroke();
    x.textBaseline = 'alphabetic'; x.textAlign = 'right'; x.fillStyle = P.footNum; x.font = '700 ' + Math.round(28 * fk) + 'px ' + FONT;
    /* رقم الصفحة يميناً والعلامة يساراً: لا تداخل مهما كبر مقياس الخط */
    x.fillText(data.total ? 'صفحة ' + toArabicDigits(data.page + 1) + ' من ' + toArabicDigits(data.total) : 'صفحة ' + toArabicDigits(data.page + 1), RIGHT, PH - 30);
    x.textAlign = 'left'; x.fillStyle = P.footBrand; x.font = '600 ' + Math.round(23 * fk) + 'px ' + FONT; x.fillText(bookText('brand'), LEFT, PH - 32);
  }
  function drawWelcome(cv) {
    if (course && course.preparing) {
      drawLessonPage(cv, { chapter: bookText('welcomeChapter'), title: 'محتوى المقرر قيد الإعداد', main: 'نعمل على تجهيز دروس «' + course.title + '» ومجسماتها ثلاثية الأبعاد، وستظهر صفحاتها هنا فور اكتمالها.', points: [], tip: '', page: 0, total: 0 });
      return;
    }
    drawLessonPage(cv, { chapter: bookText('welcomeChapter'), title: 'مرحباً بك في الكتاب التفاعلي', main: 'اختر درساً من القائمة لتظهر هنا الفكرة الرئيسة وأبرز النقاط، ويظهر المجسم ثلاثي الأبعاد للدرس على منصة العرض.', points: ['اسحب طرف الصفحة للداخل لتقليب الصفحات', 'اسحب وسط المشهد لتدويره وتقريبه بالعجلة', 'انقر على أي جزء من المجسم لفحصه'], tip: '', page: 0, total: 0 });
  }
  function drawLeftPage(modelName, soon) {
    lastModelName = modelName || '';
    if (soon !== undefined) modelSoon = !!soon; else if (modelName) modelSoon = false;
    if (dv.left) return;   /* صفحة الفاصل معروضة: يُعاد رسم صفحة المجسم عند الهبوط على الدرس */
    const x = leftCv.getContext('2d'); x.setTransform(RES, 0, 0, RES, 0, 0); x.clearRect(0, 0, PW, PH); const P = paperBase(x, 'left');
    const k = Math.min(TS, 1.4), CW = PW - 200;
    x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'top';
    x.fillStyle = P.leftTitle; x.font = '800 ' + Math.round(44 * k) + 'px ' + FONT; x.fillText('المجسم ثلاثي الأبعاد', PW / 2, 64);
    x.fillStyle = P.leftSub; x.font = '700 ' + Math.round(34 * k) + 'px ' + FONT; x.fillText(wrapText(x, modelName || (modelSoon ? 'المجسم قيد الإعداد' : 'منصة العرض التفاعلية'), CW, 1)[0] || '', PW / 2, 64 + Math.round(44 * k * 1.35));
    if (!modelSoon) { x.fillStyle = P.leftHint; x.font = '600 ' + Math.round(26 * k) + 'px ' + FONT; x.fillText(wrapText(x, 'انقر مرتين على المجسم لفحصه وتفكيكه', CW, 1)[0], PW / 2, PH - 70 - Math.round(26 * k * 1.4)); }
    leftTex.needsUpdate = true;
    drawSheetBack();
  }
  /* ---------------------------------------------------------------
   * فواصل الفصول: لكل فصل هوية بصرية ولوحة زخرفية إجرائية من علمه (js/book3d/divider-ornaments.js)
   * رقم اللوحة وتعليقها لكل فصل يأتيان من إعداد المقرر (course.chapters[id].motif / caption)
   * تظهر عند الانتقال إلى فصل جديد والكتاب مفتوح: تقليب إلى الفاصل ← وقفة قصيرة (تُتخطى بنقرة/مفتاح) ← تقليب إلى الدرس
   * ------------------------------------------------------------- */
  const ORN = window.BioDividerOrnaments;
  const dv = { active: false, phase: '', t: 0, hold: 1.7, skip: false, data: null, dir: 1, ch: null, left: false, out: false };
  const AR_ORD = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'];
  function chapterInfo(payload) {
    let st = null; try { st = BK.getState && BK.getState(); } catch (_) { }
    const pages = (st && st.pages) || [], idx = payload.pageIndex || 0, pg = pages[idx] || {};
    const t = cleanTxt(payload.chapterTitle || ''), i = t.indexOf(':');
    const badge = i > 0 ? t.slice(0, i).trim() : 'مرجع الطالب', title = i > 0 ? t.slice(i + 1).trim() : t;
    const ordN = AR_ORD.findIndex(w => badge.indexOf(w) >= 0);
    const meta = chapterMeta(pg.chapterId), motif = meta.motif;
    const lessons = pages.filter(p => p.chapterId === pg.chapterId).map(p => cleanTxt((p.view && p.view.title) || (p.lesson && p.lesson.title) || '')).filter(Boolean);
    return { badge: badge, title: title || t, num: ordN >= 0 ? ordN + 1 : 0, motif: motif, caption: meta.caption || '', lessons: lessons, id: pg.chapterId || '' };
  }
  function giltRule(x, cx, y, half) {
    const g = x.createLinearGradient(cx - half, 0, cx + half, 0);
    g.addColorStop(0, 'rgba(176,138,58,0)'); g.addColorStop(0.25, '#B08A3A'); g.addColorStop(0.5, '#D9B866'); g.addColorStop(0.75, '#B08A3A'); g.addColorStop(1, 'rgba(176,138,58,0)');
    x.strokeStyle = g; x.lineWidth = 3; x.beginPath(); x.moveTo(cx - half, y); x.lineTo(cx - 22, y); x.moveTo(cx + 22, y); x.lineTo(cx + half, y); x.stroke();
    x.fillStyle = '#B08A3A'; x.beginPath(); x.moveTo(cx, y - 11); x.lineTo(cx + 11, y); x.lineTo(cx, y + 11); x.lineTo(cx - 11, y); x.closePath(); x.fill();
  }
  /* الصفحة اليمنى (صفحة القراءة): الشارة والعنوان وفهرس دروس الفصل */
  function drawDividerRight(cv, ch) {
    const x = cv.getContext('2d'); x.setTransform(cv.width / PW, 0, 0, cv.height / PH, 0, 0); x.clearRect(0, 0, PW, PH);
    const P = paperBase(x, 'right'), ink = ORN ? ORN.inkFor(ch.motif) : { ink: P.bar0, soft: P.bar1, tint: 'rgba(0,0,0,0.05)' };
    const cx = PW / 2 + 16, RIGHT = PW - 90, LEFT = 120, CW = RIGHT - LEFT, k = Math.min(TS, 1.45);
    x.direction = 'rtl'; x.textBaseline = 'middle';
    let y = 150;
    giltRule(x, cx, y, 230); y += 92;
    x.textAlign = 'center'; x.font = '800 ' + Math.round(40 * k) + 'px ' + FONT; const bw = x.measureText(ch.badge).width + 90, bh = Math.round(40 * k * 1.9);
    x.fillStyle = ink.tint; rr(x, cx - bw / 2, y - bh / 2, bw, bh, bh / 2); x.fill(); x.strokeStyle = ink.soft; x.lineWidth = 2.5; x.stroke();
    x.fillStyle = ink.ink; x.fillText(ch.badge, cx, y + 2); y += bh / 2 + 70;
    let fs = Math.round(Math.min(86 * k, 112)); x.font = '800 ' + fs + 'px ' + FONT; let lines = wrapText(x, ch.title, CW, 3);
    while (lines.length > 2 && fs > 58) { fs -= 6; x.font = '800 ' + fs + 'px ' + FONT; lines = wrapText(x, ch.title, CW, 3); }
    x.fillStyle = P.title; lines.forEach((l, i) => x.fillText(l, cx, y + i * fs * 1.3)); y += (lines.length - 1) * fs * 1.3 + fs * 0.9;
    giltRule(x, cx, y, 150); y += 70;
    x.font = '600 ' + Math.round(28 * k) + 'px ' + FONT; x.fillStyle = ink.soft; x.fillText(wrapText(x, ch.caption || '', CW, 1)[0] || '', cx, y); y += Math.round(28 * k) + 64;
    /* فهرس الدروس: أرقام عربية بدوائر ملونة بلون الفصل */
    if (ch.lessons.length) {
      x.textAlign = 'right'; x.font = '800 ' + Math.round(32 * k) + 'px ' + FONT; x.fillStyle = ink.ink; x.fillText('دروس الفصل', RIGHT, y); y += Math.round(32 * k) + 34;
      const fs2 = Math.round(BODY0 * Math.min(TS, 1.6)), lh = Math.round(fs2 * 1.7), maxN = Math.max(2, Math.min(ch.lessons.length, Math.floor((PH - 150 - y) / lh)));
      ch.lessons.slice(0, maxN).forEach((t, i) => {
        const r = fs2 * 0.62; x.fillStyle = ink.ink; x.beginPath(); x.arc(RIGHT - r, y, r, 0, PI * 2); x.fill();
        x.fillStyle = '#FFF8E8'; x.textAlign = 'center'; x.font = '800 ' + Math.round(fs2 * 0.8) + 'px ' + FONT; x.fillText(toArabicDigits(i + 1), RIGHT - r, y + 1);
        x.textAlign = 'right'; x.font = '600 ' + fs2 + 'px ' + FONT; x.fillStyle = P.ptsTxt; x.fillText(wrapText(x, t, CW - r * 2 - 30, 1)[0], RIGHT - r * 2 - 22, y + 1);
        y += lh;
      });
    }
    x.textBaseline = 'alphabetic'; x.textAlign = 'center'; x.fillStyle = P.footBrand; x.font = '600 23px ' + FONT; x.fillText(bookText('brand'), cx, PH - 40);
  }
  /* الصفحة اليسرى: اللوحة الزخرفية الكبيرة ورقم الفصل */
  function drawDividerLeft(ch) {
    const x = leftCv.getContext('2d'); x.setTransform(RES, 0, 0, RES, 0, 0); x.clearRect(0, 0, PW, PH);
    const P = paperBase(x, 'left'), ink = ORN ? ORN.inkFor(ch.motif) : { ink: P.bar0, soft: P.bar1 }, cx = PW / 2 - 16, size = 800;
    if (ORN) x.drawImage(ORN.plate(ch.motif, Math.round(size * RES)), cx - size / 2, 170, size, size);
    x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle';
    giltRule(x, cx, 1030, 200);
    x.fillStyle = ink.ink; x.font = '800 ' + (ch.num ? 120 : 64) + 'px ' + FONT; x.fillText(ch.num ? toArabicDigits(ch.num) : 'مرجع', cx, 1140);
    leftTex.needsUpdate = true; dv.left = true;
    drawSheetBack();
  }
  function makeDividerTexture(ch) { const cv = document.createElement('canvas'); cv.width = PW * RES; cv.height = PH * RES; drawDividerRight(cv, ch); return canvasTex(cv); }
  function startDivider(data, d, ch) {
    dv.active = true; dv.phase = 'in'; dv.t = 0; dv.skip = false; dv.data = data; dv.dir = d; dv.ch = ch; dv.out = false;
    turnTo(null, d, makeDividerTexture(ch), () => drawDividerLeft(ch));
    poke();
  }
  function updateDivider(dt) {
    if (dv.out && (!flip.active || flip.t > 0.55)) dv.out = false;
    if (!dv.active) return false;
    if (dv.phase === 'in') { if (!flip.active) { dv.phase = 'hold'; dv.t = 0; } return true; }
    dv.t += dt;
    if (dv.t >= (reduceMotion ? 1.2 : dv.hold) || dv.skip) {
      dv.active = false; dv.phase = ''; dv.out = true;
      turnTo(dv.data, dv.dir, null, () => { dv.left = false; drawLeftPage(lastModelName); });
    }
    return true;
  }
  /* إلغاء الفاصل فوراً (تنقّل جديد، إغلاق الكتاب، تغيير المقاس أثناءه) */
  function abortDivider() {
    const was = dv.active || dv.left;
    flip.onMid = null;
    dv.active = false; dv.phase = ''; dv.skip = false; dv.out = false;
    if (dv.left) { dv.left = false; drawLeftPage(lastModelName); }
    return was;
  }
  function makePageTexture(data) { const cv = document.createElement('canvas'); cv.width = PW * RES; cv.height = PH * RES; if (data && data.pager) drawPagerPage(cv, data); else if (data) drawLessonPage(cv, data); else drawWelcome(cv); return canvasTex(cv); }
  function setRightMap(tex) { rightMat.map = tex; rightMat.emissiveMap = tex; rightMat.needsUpdate = true; }
  function setSheetFront(tex) { frontMat.map = tex; frontMat.emissiveMap = tex; frontMat.needsUpdate = true; }

  /* ---------------------------------------------------------------
   * دروس متعددة الصفحات (اختياري لكل مقرر: course.book.pager) — js/book3d/lesson-pager.js
   * الدرس الذي له blocks يُقسم إلى «أوراق» تُعرض على صفحة القراءة اليمنى واحدة تلو الأخرى، والصفحة اليسرى
   * تبقى خانة المجسم المحجوزة. ترقيم الصفحات عام للمقرر (إزاحة كل درس = مجموع أوراق ما قبله).
   * «أحياء ١» لا يفعّل هذا الخيار: مساره (صفحة واحدة لكل درس، وإتلاف الخامة القديمة فوراً) كما هو تماماً.
   * ------------------------------------------------------------- */
  const LP = window.BioLessonPager || null;
  const DEBUG = String((location.search.match(/[?&]debug=([\w,]+)/) || [])[1] || '').split(',');
  const pagerOn = () => !!(LP && course && course.book && course.book.pager);
  const hasBlocks = L => !!(L && Array.isArray(L.blocks) && L.blocks.length);
  const LPS = { key: '', map: new Map(), offsets: [], counts: [], total: 0, fontsSeq: 0 };
  let lastPayload = null;
  const measureCv = document.createElement('canvas'); measureCv.width = measureCv.height = 4;
  function pagerPages() { let st = null; try { st = BK.getState && BK.getState(); } catch (_) { } return (st && st.pages) || []; }
  /* التخطيط مخزّن ومشترك لكل الأجهزة (مقاساته نسب من ارتفاع الصفحة، لا من مقياس الخط TS): يُعاد حسابه فقط عند تغيّر
     المقرر أو اكتمال الخطوط أو وصول محتوى جديد، فعدد الصفحات وأرقامها متطابقة في الهاتف والحاسوب */
  function pagerLayout() {
    if (!pagerOn()) return false;
    const pages = pagerPages();
    const key = (course && course.id) + '|' + LPS.fontsSeq + '|' + pages.length + '|' + pages.filter(p => hasBlocks(p.lesson)).length;
    if (key === LPS.key) return true;
    LPS.key = key; LPS.map.clear(); LPS.offsets = []; LPS.counts = []; LPS.total = 0;
    const x = measureCv.getContext('2d');
    pages.forEach((p, i) => {
      let n = 1;
      if (hasBlocks(p.lesson)) { const res = LP.paginate(p.lesson.blocks, x, { PW: PW, PH: PH, FONT: FONT, digits: toArabicDigits, glossaryFrom: course.book.glossaryFrom }); LPS.map.set(String(p.lesson.id), res); n = res.leaves.length; }
      LPS.offsets[i] = LPS.total; LPS.counts[i] = n; LPS.total += n;
    });
    texCache.purge();
    return true;
  }
  const chapterShort = t => { t = cleanTxt(t || ''); const i = t.indexOf(':'); return i > 0 ? t.slice(0, i).trim() : t; };
  function pagerData(payload, leafWanted) {
    if (!payload || !hasBlocks(payload.lesson) || !pagerLayout()) return null;
    const L = payload.lesson, res = LPS.map.get(String(L.id)); if (!res || !res.leaves.length) return null;
    const n = res.leaves.length, li = leafWanted === 'last' ? n - 1 : clamp(leafWanted | 0, 0, n - 1), idx = payload.pageIndex || 0;
    return {
      pager: true, lessonId: String(L.id), leaf: li, leaves: n, res: res, anchor: res.leaves[li].blocks[0], pageIndex: idx,
      pageNo: (LPS.offsets[idx] || 0) + li + 1, total: LPS.total, key: LPS.key + '|' + L.id + '|' + li,
      header: { lesson: cleanTxt(L.title || ''), chapter: chapterShort(payload.chapterTitle) }
    };
  }
  /* إعادة بناء بيانات الصفحة المعروضة بعد إعادة التخطيط: تبقى القارئة عند الكتلة نفسها (لا عند رقم الورقة) */
  function rebuildPageData() {
    if (!pagerOn() || !lastPayload || !lastPageData) return;
    pagerLayout();
    const d = lastPageData; let nd = null;
    if (d.pager) {
      const res = LPS.map.get(d.lessonId); let li = 0;
      if (res) { li = res.leaves.findIndex(l => l.blocks.indexOf(d.anchor) >= 0); if (li < 0) li = Math.min(d.leaf, res.leaves.length - 1); }
      nd = pagerData(lastPayload, li);
    } else if (hasBlocks(lastPayload.lesson)) nd = pagerData(lastPayload, 0);
    else { d.page = LPS.offsets[lastPayload.pageIndex || 0] || 0; d.total = LPS.total; nd = d; }
    if (nd) { lastPageData = nd; emitLeaf(nd); }
  }
  function emitLeaf(d) {
    if (!pagerOn() || !lastPayload) return;
    const idx = lastPayload.pageIndex || 0;
    emit('book:leaf', { pageIndex: idx, lessonId: lastPayload.lesson && String(lastPayload.lesson.id), leaf: d && d.pager ? d.leaf : 0, leaves: d && d.pager ? d.leaves : 1, pageNo: d && d.pager ? d.pageNo : (LPS.offsets[idx] || 0) + 1, total: LPS.total, anchor: d && d.pager ? d.anchor : 0 });
  }
  function drawPagerPage(cv, d) {
    const x = cv.getContext('2d');
    x.setTransform(cv.width / PW, 0, 0, cv.height / PH, 0, 0); x.clearRect(0, 0, PW, PH);
    paperBase(x, 'right', true);   /* قالب الكتاب الداكن مقفل: الورق الكريمي نفسه في السمتين */
    const G = LP.geometry(PW, PH), S = LP.styles(PW, PH, FONT);
    LP.drawLeaf(x, d.res.leaves[d.leaf], { G: G, S: S, P: LP.palette(), FONT: FONT, digits: toArabicDigits, header: d.header, footer: { pageNo: d.pageNo, total: d.total } });
  }
  /* نافذة خامات الصفحات (LRU): الصفحة الحالية وجاراتها فقط، بحد أدنى على الجوال. الخامة المطرودة تُتلف
     ويُصفَّر مقاس لوحتها (width/height = 0) لتحرير ذاكرتها فوراً. الخامات المعروضة أو المستعملة في تقليب جارٍ محمية. */
  const texCache = (function () {
    const cap = (coarsePtr || Math.min(window.innerWidth, window.innerHeight) < 600) ? 5 : 7;
    const byKey = new Map(), keyOf = new Map();
    const pinned = t => t === rightTex || t === flip.finalTex || t === flip.oldTex || frontMat.map === t;
    function kill(t) { const cv = t.image; t.dispose(); if (cv && cv.getContext) { cv.width = 0; cv.height = 0; } }
    function trim() { if (byKey.size <= cap) return; for (const [k, t] of byKey) { if (byKey.size <= cap) break; if (pinned(t)) continue; byKey.delete(k); keyOf.delete(t); kill(t); } }
    return {
      cap: cap, size: () => byKey.size, has: t => keyOf.has(t), peek: k => byKey.has(k),
      get(k, make) { let t = byKey.get(k); if (t) { byKey.delete(k); byKey.set(k, t); return t; } t = make(); byKey.set(k, t); keyOf.set(t, k); trim(); return t; },
      trim: trim,
      purge(all) { for (const [k, t] of Array.from(byKey)) { if (!all && pinned(t)) continue; byKey.delete(k); keyOf.delete(t); kill(t); } }
    };
  })();
  function pageTexFor(d) { return (d && d.pager) ? texCache.get(d.key, () => makePageTexture(d)) : makePageTexture(d); }
  /* بديل dispose المباشر: خامة من النافذة تبقى فيها (تُطرد لاحقاً بالترتيب)، وغيرها يُتلف فوراً كما كان */
  function release(t) { if (!t) return; if (texCache.has(t)) texCache.trim(); else t.dispose(); }
  /* توليد الصفحات المجاورة مسبقاً في أوقات الخمول (صفحة واحدة لكل دفعة) ورفعها للـ GPU قبل الحاجة إليها */
  const idle = fn => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 700 }) : setTimeout(fn, 80));
  let prefetchJobs = [], prefetchBusy = false;
  function schedulePrefetch() {
    if (!pagerOn() || !lastPageData || !lastPayload) return;
    const jobs = [], d = lastPageData, pages = pagerPages(), idx = lastPayload.pageIndex || 0;
    const add = (payload, leaf) => { const nd = pagerData(payload, leaf); if (nd && !texCache.peek(nd.key)) jobs.push(nd); };
    const pl = i => pages[i] ? { lesson: pages[i].lesson, chapterTitle: pages[i].chapterTitle, pageIndex: i } : null;
    if (d.pager && d.leaf + 1 < d.leaves) add(lastPayload, d.leaf + 1); else if (pl(idx + 1)) add(pl(idx + 1), 0);
    if (d.pager && d.leaf > 0) add(lastPayload, d.leaf - 1); else if (pl(idx - 1)) add(pl(idx - 1), 'last');
    prefetchJobs = jobs.slice(0, Math.max(0, texCache.cap - 3));
    if (!prefetchBusy && prefetchJobs.length) { prefetchBusy = true; idle(runPrefetch); }
  }
  function runPrefetch() {
    if (destroyed || !prefetchJobs.length) { prefetchBusy = false; return; }
    if (flip.active || dv.active || peek.active) { setTimeout(() => idle(runPrefetch), 240); return; }
    const d = prefetchJobs.shift();
    if (d.key.indexOf(LPS.key + '|') === 0 && !texCache.peek(d.key)) { const t = texCache.get(d.key, () => makePageTexture(d)); if (renderer.initTexture) renderer.initTexture(t); }
    if (prefetchJobs.length) idle(runPrefetch); else prefetchBusy = false;
  }
  /* فحص التطوير ?debug=layout: يقسم كل درس له كتل ويفحصه بدقة خامة الهاتف (1) والحاسوب (1.5):
     ٢–٤ صفحات لكل درس (أو سقف المقرر book.maxPages)، لا خروج عن منطقة المتن، لا تقاطع، ولا سطر أعرض من حاويته أو مقطوع */
  const LESSON_PAGES = [2, 4], CH12_TARGET = [12, 18];
  function layoutAudit() {
    const pages = pagerPages().filter(p => hasBlocks(p.lesson)), x = measureCv.getContext('2d');
    const maxPages = course.book.maxPages || LESSON_PAGES[1];
    const profiles = [{ name: 'phone', scale: 1 }, { name: 'laptop', scale: 1.5 }], out = { profiles: {}, fail: [], warn: [] };
    profiles.forEach(pf => {
      const rows = pages.map(p => {
        const a = LP.audit(p.lesson.blocks, x, { PW: PW, PH: PH, FONT: FONT, digits: toArabicDigits, glossaryFrom: course.book.glossaryFrom, scale: pf.scale });
        const row = { lesson: String(p.lesson.id), pages: a.leaves, issues: a.issues.length, first: a.issues[0] || null };
        if (a.leaves < LESSON_PAGES[0] || a.leaves > maxPages) out.fail.push(pf.name + ' ' + row.lesson + ': ' + a.leaves + ' pages');
        if (a.issues.length) out.fail.push(pf.name + ' ' + row.lesson + ': ' + a.issues.length + ' layout issues ' + JSON.stringify(a.issues[0]));
        return row;
      });
      const total = rows.reduce((t, r) => t + r.pages, 0);
      out.profiles[pf.name] = { lessons: rows, total: total };
      if (total < CH12_TARGET[0] || total > CH12_TARGET[1]) out.warn.push(pf.name + ' total ' + total + ' outside ' + CH12_TARGET.join('–'));
    });
    out.ok = !out.fail.length;
    return out;
  }

  rightTex.dispose(); rightTex = makePageTexture(null); setRightMap(rightTex); drawLeftPage('');

  /* مرساة المجسم: يقف مباشرة على الورقة اليسرى (بلا منصة) مع ظل تلامس وظل اتجاهي حقيقي */
  const holoBase = new THREE.Group(); holoBase.position.set(-W * MODEL_D, hL, MODEL_Z); book.add(holoBase);
  const holo = new THREE.Group(); holoBase.add(holo);
  /* ميل العرض: المجسم يميل للخلف ليواجه كاميرا القراءة العلوية (يُرى من زاوية ٢٤° للتشريحي و١٠° للمخططات)
     فيبقى ثلاثي الأبعاد بارتفاع ظاهر وظل تلامس، لا ملصقاً مسطحاً */
  const tiltG = new THREE.Group(); holo.add(tiltG);
  const pivot = new THREE.Group(); tiltG.add(pivot);
  const REG = window.BioModelRegistry || { resolve: () => ({ labelMode: 'leader', explode: null }) };
  const LL = window.BioLabelLayout, EXP = window.BioExplode;

  /* ---------------------------------------------------------------
   * حالة المجسم وإدارته
   * ------------------------------------------------------------- */
  let labelsOn = true;
  try { labelsOn = window.localStorage.getItem('bioksa:labels') !== '0'; } catch (_) { }
  const state = { explode: false, rotate: false, activePart: 'all', modelKey: '', modelList: [], model: null, age: 0, clock: 0, inspect: false };
  const known = k => !!MODELS[k];

  /* ---------------------------------------------------------------
   * التسميات الذكية: خيار واحد للمستخدم (إظهار/إخفاء) والسجل يقرر المعالجة:
   *  leader   ← بطاقات خارجية في عمودين بخطوط بانحناءة واحدة بلا تقاطع (js/book3d/label-layout.js)
   *  embedded ← النص على القطع نفسها (Sprites تواجه القارئ) بلا خطوط خارجية
   * ------------------------------------------------------------- */
  if (!document.getElementById('bk-callout-css')) {
    const st = document.createElement('style'); st.id = 'bk-callout-css';
    st.textContent = '.bk-co-layer{position:absolute;inset:0;pointer-events:none;z-index:5;opacity:0;transition:opacity .25s ease}' +
      '.bk-co-layer svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}' +
      '.bk-co{position:absolute;left:0;top:0;direction:rtl;max-width:var(--bk-co-max,150px);white-space:normal;text-align:right;font:700 13.5px/1.3 ' + FONT + ';padding:5px 10px;border-radius:8px;color:#f6efdd;background:rgba(10,27,21,0.9);border:1px solid rgba(201,162,75,0.5);box-shadow:0 3px 12px rgba(0,0,0,0.28);transition:opacity .2s ease,border-color .2s ease,background .2s ease;will-change:transform}' +
      '.bk-co[data-side="1"]{text-align:left}' +
      '.bk-co i{display:inline-block;width:7px;height:7px;border-radius:50%;margin-inline-end:6px;vertical-align:1px}' +
      '.bk-co.is-active{border-color:#f3d98b;background:rgba(46,36,10,0.94);color:#fff6da}' +
      '.bk-co.is-hidden{opacity:.38}' +
      '.bk-co-layer.dense .bk-co{font-size:12px;padding:3px 8px}' +
      '[data-theme="light"] .bk-co{color:#1d3328;background:rgba(255,251,241,0.95);border-color:rgba(160,124,46,0.6);box-shadow:0 3px 12px rgba(40,30,10,0.16)}' +
      '.bk-co-line{fill:none;stroke:#d4b062;stroke-width:1.25;stroke-linejoin:round;stroke-linecap:round;transition:opacity .2s ease}' +
      '.bk-co-line.is-hidden{stroke-dasharray:3 3;opacity:.45}' +
      '.bk-co-dot{fill:#d4b062;stroke:#0b1d16;stroke-width:1.2;transition:opacity .2s ease}' +
      '[data-theme="light"] .bk-co-line{stroke:#9c7a2e}[data-theme="light"] .bk-co-dot{fill:#9c7a2e;stroke:#fffaf0}' +
      '@media (max-width:700px){.bk-co{font-size:12.5px;padding:3px 8px;border-radius:7px}.bk-co i{width:5px;height:5px}.bk-co-layer.dense .bk-co{font-size:11.5px;padding:2px 6px}}' +
      '@media (prefers-reduced-motion:reduce){.bk-co-layer,.bk-co,.bk-co-line,.bk-co-dot{transition:none}}';
    document.head.appendChild(st);
  }
  const coLayer = document.createElement('div'); coLayer.className = 'bk-co-layer'; coLayer.setAttribute('aria-hidden', 'true');
  const SVGNS = 'http://www.w3.org/2000/svg', coSvg = document.createElementNS(SVGNS, 'svg'); coLayer.appendChild(coSvg); root.appendChild(coLayer);
  const callouts = [], _cv = V3(0, 0, 0), _cc = V3(0, 0, 0), _cbx = new THREE.Box3(), _ray2 = new THREE.Raycaster(); _ray2.camera = camera;
  let coShown = false, coSplit = null, coOccIdx = 0, coOccT = 0, coDense = false;
  function clearCallouts() {
    callouts.forEach(c => { c.el.remove(); c.line.remove(); c.dot.remove(); }); callouts.length = 0; coSplit = null;
  }
  function partOf(o) { while (o && !(o.userData && o.userData.key && o.userData.mats)) o = o.parent; return o; }
  function setEmbeddedVisible(m) {
    m.root.traverse(o => { if (o.isSprite && o.userData.callout && !o.userData.disposed) o.visible = labelsOn; });
  }
  function buildCallouts(m) {
    clearCallouts();
    const sprites = []; m.root.traverse(o => { if (o.isSprite && o.userData.callout) sprites.push(o); });
    m.fit.updateWorldMatrix(true, true);
    if (m.reg.labelMode === 'embedded') {
      /* النص على القطع: حادّ (Anisotropy) وفوق الهندسة دائماً حتى لا تحجبه الفروع */
      sprites.forEach(sp => { sp.material.map.anisotropy = maxAniso; sp.material.depthTest = false; sp.renderOrder = 5; });
      setEmbeddedVisible(m); return;
    }
    /* leader: نخفي خطوط الإرشاد ثلاثية الأبعاد ونحرر خامات البطاقات (تتولاها طبقة HTML الحادة) */
    m.root.traverse(o => { if (o.userData && o.userData.calloutLine) o.visible = false; });
    sprites.forEach(sp => {
      sp.visible = false;
      const par = sp.parent, cd = sp.userData.callout;
      /* نقطة التثبيت: أول نقطة على سطح الجزء نفسه في اتجاه موضع البطاقة الأصلي (تعمل مع القشور المتداخلة) */
      const sw = new THREE.Vector3().setFromMatrixPosition(sp.matrixWorld), meshes = [];
      let best = null, bd = Infinity;
      par.traverse(o => { if (!o.isMesh || !o.geometry || (o.userData && o.userData.calloutLine)) return; meshes.push(o);
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); o.geometry.boundingBox.getCenter(_cc); _cc.applyMatrix4(o.matrixWorld); const d = _cc.distanceToSquared(sw); if (d < bd) { bd = d; best = _cc.clone(); } });
      let anchorW = best || sw.clone();
      if (best) {
        _ray2.set(sw, best.clone().sub(sw).normalize()); _ray2.far = sw.distanceTo(best) + 0.01;
        const hit = _ray2.intersectObjects(meshes, false)[0]; if (hit) anchorW = hit.point.clone();
      }
      const anchor = par.worldToLocal(anchorW);
      const el = document.createElement('div'); el.className = 'bk-co';
      if (cd.bg) { const i = document.createElement('i'); i.style.background = cd.bg.replace(/,\s*[\d.]+\)$/, ',1)'); el.appendChild(i); }
      el.appendChild(document.createTextNode(cd.text)); coLayer.appendChild(el);
      const line = document.createElementNS(SVGNS, 'polyline'); line.setAttribute('class', 'bk-co-line'); coSvg.appendChild(line);
      const dot = document.createElementNS(SVGNS, 'circle'); dot.setAttribute('class', 'bk-co-dot'); dot.setAttribute('r', '3.2'); coSvg.appendChild(dot);
      const part = partOf(par);
      callouts.push({ el: el, line: line, dot: dot, par: par, anchor: anchor, key: part ? part.userData.key : '', part: part, w: 0, h: 0, x: 0, y: 0, dx: NaN, dy: NaN, side: 1, occ: false, act: null, sideSet: 0 });
      if (sp.material.map) { sp.material.map.dispose(); sp.userData.disposed = true; }
    });
  }
  /* صندوق المجسم على الشاشة (يتسع مع التفكيك) */
  function modelScreenBox(m, w, h, out) {
    const ex = m.ex, a = ex ? ex.plan.restBox : m.restBox, b = ex ? ex.plan.exBox : m.restBox, e = ex ? ex.value : 0, k = e * e * (3 - 2 * e);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < 8; i++) {
      _cv.set(lerp(i & 1 ? a.max.x : a.min.x, i & 1 ? b.max.x : b.min.x, k), lerp(i & 2 ? a.max.y : a.min.y, i & 2 ? b.max.y : b.min.y, k), lerp(i & 4 ? a.max.z : a.min.z, i & 4 ? b.max.z : b.min.z, k)).applyMatrix4(m.root.matrixWorld);
      _cv.project(camera); const px = (_cv.x * 0.5 + 0.5) * w, py = (-_cv.y * 0.5 + 0.5) * h;
      x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    }
    out.x0 = x0; out.y0 = y0; out.x1 = x1; out.y1 = y1; return out;
  }
  const _sb = { x0: 0, y0: 0, x1: 0, y1: 0 }, _area = { x0: 0, y0: 0, x1: 0, y1: 0 }, _anchors = [];
  function updateCallouts(visible, dt) {
    const m = state.model, w = root.clientWidth, h = root.clientHeight;
    let show = visible && labelsOn && callouts.length > 0 && !!m;
    if (show) {
      modelScreenBox(m, w, h, _sb);
      const r = freeRect || { x0: 8, y0: 8, x1: w - 8, y1: h - 8 };
      /* المجسم خارج المساحة الظاهرة (مثلاً صفحة النص في الجوال): لا تسميات */
      if (_sb.x1 < r.x0 || _sb.x0 > r.x1 || _sb.y1 < r.y0 || _sb.y0 > r.y1) show = false;
      else {
        _area.x0 = r.x0; _area.y0 = r.y0 + 4; _area.x1 = r.x1; _area.y1 = r.y1 - 4;
        /* في الكتاب: البطاقات لا تعبر الكعب إلى صفحة النص */
        if (!insp.on) {
          _cv.set(0, hL, 0).applyMatrix4(book.matrixWorld).project(camera); _area.x1 = Math.min(_area.x1, (_cv.x * 0.5 + 0.5) * w - 6);
          /* ولا تخرج عن حافة الصفحة اليسرى (فلا تغطي اللوحة الجانبية) */
          _cv.set(-W, hL, 0).applyMatrix4(book.matrixWorld).project(camera); _area.x0 = Math.max(_area.x0, (_cv.x * 0.5 + 0.5) * w + 4);
          /* وعمودياً بين حافتي الصفحة العليا والسفلى */
          _cv.set(-W / 2, hL, -D / 2).applyMatrix4(book.matrixWorld).project(camera); _area.y0 = Math.max(_area.y0, (-_cv.y * 0.5 + 0.5) * h + 6);
          _cv.set(-W / 2, hL, D / 2).applyMatrix4(book.matrixWorld).project(camera); _area.y1 = Math.min(_area.y1, (-_cv.y * 0.5 + 0.5) * h - 6);
        }
        else { _area.y1 = r.y1 - 66; }
      }
    }
    if (show !== coShown) { coShown = show; coLayer.style.opacity = show ? '1' : '0'; if (!show) callouts.forEach(c => { c.dx = NaN; }); }
    if (!show) return;
    let maxW = Math.round(clamp((insp.on ? 0.24 : 0.16) * w, 96, 190));
    /* في الكتاب: عرض البطاقة يتكيف مع الهامش المتاح على جانبي المجسم داخل الصفحة (تلتف لسطرين بدل أن تُقص أو تعبر المجسم) */
    if (!insp.on) { const room = Math.max(_sb.x0 - 16 - _area.x0, _area.x1 - _sb.x1 - 16); maxW = Math.round(clamp(room, 78, maxW) / 8) * 8; }
    if (coLayer._max !== maxW) { coLayer._max = maxW; coLayer.style.setProperty('--bk-co-max', maxW + 'px'); callouts.forEach(c => { c.w = 0; }); }
    _anchors.length = 0;
    callouts.forEach((c, i) => {
      /* خطوة مقربة تسكت تسميات أجزاء خارجها (userData.labelOff، مجسمات bio22 فقط) */
      const off = !!(c.part && c.part.userData.labelOff);
      if (!!c.off !== off) { c.off = off; c.el.style.display = c.line.style.display = c.dot.style.display = off ? 'none' : ''; c.w = 0; c.dx = NaN; }
      if (off) return;
      if (!c.w) { c.w = c.el.offsetWidth; c.h = c.el.offsetHeight; }
      _cv.copy(c.anchor).applyMatrix4(c.par.matrixWorld); c.wx = _cv.x; c.wy = _cv.y; c.wz = _cv.z;
      _cv.project(camera); c.sx = (_cv.x * 0.5 + 0.5) * w; c.sy = (-_cv.y * 0.5 + 0.5) * h;
      _anchors.push({ id: i, x: c.sx, y: c.sy, w: c.w, h: c.h });
    });
    const pad = insp.on ? 26 : 16;
    const res = LL.layout(_anchors, { box: _sb, area: _area, pad: pad, gap: 6, elbow: Math.min(12, pad - 4), prevSplit: coSplit });
    coSplit = res.split;
    if (res.dense !== coDense) { coDense = res.dense; coLayer.classList.toggle('dense', coDense); callouts.forEach(c => { c.w = 0; }); }
    /* ثبات الإطار: تتبع ناعم للمواضع (بلا اهتزاز أثناء التدوير) */
    const kk = reduceMotion ? 1 : 1 - Math.exp(-(dt || 0.016) * 16);
    res.items.forEach(it => {
      const c = callouts[it.id];
      /* ضمان البقاء داخل المساحة المسموحة حتى لو ضاقت الغرفة (البطاقة تنزاح نحو المجسم بدل أن تُقص) */
      it.lx = Math.max(_area.x0, Math.min(it.lx, _area.x1 - c.w));
      if (c.side !== it.side) { c.side = it.side; c.el.setAttribute('data-side', String(it.side)); }
      if (!(c.dx === c.dx)) { c.dx = it.lx; c.dy = it.ly; } else { c.dx += (it.lx - c.dx) * kk; c.dy += (it.ly - c.dy) * kk; }
      const ly = c.dy + c.h / 2, px = it.side < 0 ? c.dx + c.w : c.dx, bx = it.bx + (px - it.px);
      c.el.style.transform = 'translate(' + c.dx.toFixed(1) + 'px,' + c.dy.toFixed(1) + 'px)';
      c.line.setAttribute('points', c.sx.toFixed(1) + ',' + c.sy.toFixed(1) + ' ' + bx.toFixed(1) + ',' + ly.toFixed(1) + ' ' + px.toFixed(1) + ',' + ly.toFixed(1));
      c.dot.setAttribute('cx', c.sx.toFixed(1)); c.dot.setAttribute('cy', c.sy.toFixed(1));
      const act = state.activePart !== 'all' && c.key === state.activePart;
      if (c.act !== act) { c.act = act; c.el.classList.toggle('is-active', act); }
    });
    /* إخفاء/تلطيف البطاقة حين تُحجب نقطة تثبيتها بجزء آخر (اختبار شعاع بالتناوب كل ~٨٠ مللي ثانية) */
    coOccT += dt || 0.016;
    if (coOccT > 0.08 && callouts.length) {
      coOccT = 0;
      for (let n = 0; n < 2; n++) {
        const c = callouts[coOccIdx = (coOccIdx + 1) % callouts.length];
        _cv.set(c.wx, c.wy, c.wz); const dist = _cv.distanceTo(camera.position);
        _ray2.set(camera.position, _cv.sub(camera.position).normalize()); _ray2.far = dist - 0.02;
        const hit = _ray2.intersectObject(m.root, true).find(hh => hh.object.isMesh && hh.object.visible && !(hh.object.userData && (hh.object.userData.calloutLine || hh.object.userData.exGuide || hh.object.userData.noOcclude)) && hh.object.material && hh.object.material.opacity > 0.5);
        const occ = !!(hit && partOf(hit.object) !== c.part);
        if (occ !== c.occ) { c.occ = occ; c.el.classList.toggle('is-hidden', occ); c.line.classList.toggle('is-hidden', occ); c.dot.style.opacity = occ ? '0.4' : '1'; }
      }
    }
  }
  function setLabels(on) {
    labelsOn = typeof on === 'boolean' ? on : !labelsOn;
    try { window.localStorage.setItem('bioksa:labels', labelsOn ? '1' : '0'); } catch (_) { }
    if (state.model && state.model.reg.labelMode === 'embedded') setEmbeddedVisible(state.model);
    else if (state.model) applyModelPose(state.model);
    if (insp) insp.syncHud();
    emitState(); poke();
  }

  function disposeModel(m) {
    clearCallouts();
    if (!m) return;
    if (m.ex) m.ex.dispose();
    m.fit.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(mt => { if (mt.map && !(o.userData && o.userData.disposed)) mt.map.dispose(); mt.dispose(); }); });
    if (m.fit.parent) m.fit.parent.remove(m.fit);
  }
  function buildModel(key) {
    const B = new Builder(); MODELS[key].build(B);
    B.parts.forEach(p => {
      const mats = new Set();
      p.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(mt => { if (!mt.userData.lit) { mt.userData.lit = true; if (mt.emissiveIntensity !== undefined && mt.userData.baseEI === undefined) mt.emissiveIntensity *= 0.55; if (mt.isMeshStandardMaterial) { mt.envMap = envTex; mt.envMapIntensity = 0.75; mt.needsUpdate = true; } } if (mt.color && !mt.userData.baseCol) mt.userData.baseCol = mt.color.clone(); if (mt.userData.baseOp === undefined) mt.userData.baseOp = mt.opacity; if (mt.userData.baseEI === undefined) mt.userData.baseEI = mt.emissiveIntensity || 0; if (mt.userData.baseEmis === undefined && mt.emissive) mt.userData.baseEmis = mt.emissive.clone(); if (mt.clearcoat !== undefined && !mt.userData.ccTamed) { mt.clearcoat = Math.min(mt.clearcoat, 0.22); mt.clearcoatRoughness = Math.max(mt.clearcoatRoughness, 0.34); mt.userData.ccTamed = true; } mats.add(mt); }); });
      p.userData.mats = Array.from(mats);
    });
    const fit = new THREE.Group(); fit.add(B.root);
    /* صندوق الإحاطة من الأجسام فقط (بدون بطاقات التسميات وخطوطها) */
    const box3 = meshBox(B.root), size = box3.getSize(V3(0, 0, 0)), ctr = box3.getCenter(V3(0, 0, 0));
    B.root.position.sub(ctr);
    B.parts.forEach(p => { p.userData.home = p.position.clone(); });
    B.root.traverse(o => { if (o.isMesh && !(o.userData && o.userData.calloutLine)) o.castShadow = true; });
    const reg = REG.resolve(key);
    const m = { key: key, name: MODELS[key].name, fit: fit, root: B.root, parts: B.parts, upd: B.upd, reg: reg, scale: 1, size: size.clone(), restBox: null, ex: null };
    fit.updateMatrixWorld(true);
    m.restBox = meshBox(B.root).applyMatrix4(new THREE.Matrix4().copy(B.root.matrixWorld).invert());
    if (EXP && B.parts.length > 1) { try { m.ex = EXP.create(m, reg.explode, { guideColor: 0xd4b062 }); } catch (e) { console.warn('[book-stage] explode plan', key, e); m.ex = null; } }
    applyModelTheme(m);
    return m;
  }
  /* وضعية المجسم على الصفحة: الميل نحو الكاميرا، والتحجيم ليملأ الصفحة دون تغطية عنوانها، والرفع فوق الورق */
  function applyModelPose(m) {
    const viewEl = (m.reg.labelMode === 'embedded' ? 10 : 24) * PI / 180, beta = clamp(D0.el - viewEl, 0, PI / 2);
    tiltG.rotation.x = -beta;
    const sx = Math.max(m.size.x, 1e-3), sy = Math.max(m.size.y, 1e-3), sz = Math.max(m.size.z, 1e-3);
    const projH = sy * Math.cos(viewEl) + sz * Math.sin(viewEl), diag = Math.hypot(sx, sy, sz) / 2;
    /* التشريحي يترك هامشاً للبطاقات الخارجية على جانبيه؛ المخطط يملأ الصفحة لأن نصه على قطعه */
    /* مع التسميات الخارجية يصغر المجسم قليلاً ليفسح عموداً للبطاقات داخل الصفحة؛ بدونها يملأ الصفحة (انتقال ناعم في updateModel) */
    const maxW = m.reg.labelMode === 'embedded' ? 2.8 : (labelsOn && callouts.length ? 1.5 : 2.5);
    m.scale = Math.min(maxW / sx, 1.95 / projH, 2.2 / diag);
    m.hcU = sy / 2 * Math.cos(beta) + sz / 2 * Math.sin(beta);
    if (!(m.sc > 0)) m.sc = m.scale;
    tiltG.position.set(0, m.hcU * m.sc + 0.012, 0); if (!(insp && insp.on)) pivot.position.set(0, 0, 0);
    setBlob(Math.max(0.45, Math.min(1.5, Math.max(sx, sz) * m.scale * 0.55)), 1);
  }
  function applyModelTheme(m) {
    const isLight = curTheme === 'light';
    m.parts.forEach(p => p.userData.mats.forEach(mt => {
      const base = mt.userData.baseOp;
      const t = (isLight && base < 0.3) ? base * 0.78 : (isLight && base < 0.7 ? Math.min(0.88, base * 1.25) : base);
      mt.opacity = t; mt.transparent = t < 0.995; mt.depthWrite = t > 0.9;
      if (mt.color && mt.userData.baseCol) { mt.color.copy(mt.userData.baseCol); if (isLight) mt.color.multiplyScalar(base < 0.3 ? 0.55 : 0.78); }
      if (mt.emissive && mt.userData.baseEmis) { mt.emissive.copy(mt.userData.baseEmis); mt.emissiveIntensity = isLight ? 0.03 : mt.userData.baseEI; }
    }));
  }
  function meshBox(obj) {
    const b = new THREE.Box3(), tb = new THREE.Box3(); obj.updateMatrixWorld(true);
    obj.traverse(o => { if (o.isMesh && o.geometry && !(o.userData && o.userData.calloutLine)) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); tb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); b.union(tb); } });
    if (b.isEmpty()) b.setFromObject(obj); return b;
  }
  function partsPayload() {
    const m = state.model;
    return { modelKey: state.modelKey, modelKeys: state.modelList.map(o => ({ key: o.key, name: o.name })), parts: m ? m.parts.map(p => ({ key: p.userData.key, label: p.userData.label, desc: p.userData.desc })) : [], activePart: state.activePart, canExplode: !!(m && m.ex && m.ex.hasParts), labelMode: m ? m.reg.labelMode : '' };
  }
  function emitState() { emit('model:state', { explode: state.explode, rotate: state.rotate, activePart: state.activePart, modelKey: state.modelKey, labels: labelsOn, inspect: state.inspect, canExplode: !!(state.model && state.model.ex && state.model.ex.hasParts) }); }
  function showModel(key) {
    if (!known(key)) return;
    if (insp && insp.on) insp.exit(true);
    disposeModel(state.model); state.model = null; state.explode = false;
    let m; try { m = buildModel(key); } catch (e) { console.error('[book-stage] فشل بناء المجسم', key, e); state.modelKey = ''; emit('model:parts-ready', partsPayload()); return; }
    /* المجسم ثابت افتراضياً بزاوية مواجهة للقارئ عند كل درس؛ الدوران التلقائي يُفعَّل من لوحة الدرس */
    state.model = m; state.modelKey = key; state.activePart = 'all'; state.age = 0; if (!state.keepRotate) state.rotate = false; state.keepRotate = false;
    m.fit.scale.setScalar(0.001); pivot.add(m.fit); pivot.rotation.set(0, 0, 0);
    buildCallouts(m);
    applyModelPose(m);
    drawLeftPage(m.name); emit('model:parts-ready', partsPayload()); emitState(); poke();
  }
  function mountModels(spec) {
    const keys = (Array.isArray(spec) ? spec : String(spec || '').split(',')).map(s => String(s).trim()).filter(Boolean);
    const valid = keys.filter(known).filter((k, i, a) => a.indexOf(k) === i);
    state.modelList = valid.map(k => ({ key: k, name: MODELS[k].name }));
    /* معرف محجوز لمجسم لم يُبنَ بعد (BioStage3D.stubs): حالة «قيد الإعداد» بلا هندسة */
    const stubs = window.BioStage3D.stubs || {}, soon = !valid.length && keys.some(k => stubs[k]);
    if (!valid.length) { if (insp && insp.on) insp.exit(true); disposeModel(state.model); state.model = null; state.modelKey = ''; state.activePart = 'all'; drawLeftPage('', soon); emit('model:parts-ready', { modelKey: '', modelKeys: [], parts: [], activePart: 'all', soon: soon }); emitState(); return; }
    showModel(valid[0]);
  }
  /* اختيار جزء: يُبرز بطاقته ويعرض شرحه في اللوحة (بلا توهج ولا شفافية للباقي) */
  function setActivePart(k) { const m = state.model; if (!m) { state.activePart = 'all'; return; } state.activePart = (k && k !== 'all' && m.parts.some(p => p.userData.key === k)) ? k : 'all'; emitState(); poke(); }
  function setExplode(on) {
    const m = state.model; if (!m || !m.ex || !m.ex.hasParts) { state.explode = false; emitState(); return; }
    state.explode = typeof on === 'boolean' ? on : !state.explode;
    /* التفكيك يحدث داخل وضع الفحص (مساحة كافية وزاوية مريحة) */
    if (state.explode && !insp.on) insp.enter();
    m.ex.set(state.explode); insp.syncHud(); emitState(); poke();
  }

  function updateModel(dt) {
    const m = state.model; if (!m) return false;
    state.age += dt;
    const grow = state.age < 0.85;
    const ds = m.scale - m.sc, rs = Math.abs(ds) > 1e-4;
    m.sc = reduceMotion || !rs ? m.scale : m.sc + ds * (1 - Math.exp(-dt * 7));
    m.fit.scale.setScalar(m.sc * easeOutBack(clamp(state.age / 0.8, 0, 1)));
    if (rs || grow) tiltG.position.y = m.hcU * m.sc + 0.012;
    const exA = m.ex ? m.ex.update(dt, reduceMotion) : false;
    if (m.upd) m.upd(state.clock);
    return grow || exA || rs || !!m.upd;
  }

  /* ---------------------------------------------------------------
   * تقليب الصفحات والصوت
   * ------------------------------------------------------------- */
  const sfx = { ctx: null, noise: null, muted: false, ready: false };
  try { sfx.muted = window.localStorage.getItem('bioksa:book-sfx-muted') === '1'; } catch (_) { }
  const SFX_EVENTS = ['pointerdown', 'keydown', 'touchstart'];
  function sfxDetach() { SFX_EVENTS.forEach(n => window.removeEventListener(n, sfxUnlock, true)); }
  function sfxUnlock() {
    if (sfx.ready) { sfxDetach(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      try {
        sfx.ctx = new AC(); if (sfx.ctx.state === 'suspended' && sfx.ctx.resume) sfx.ctx.resume();
        const len = Math.floor(sfx.ctx.sampleRate * 0.6), buf = sfx.ctx.createBuffer(1, len, sfx.ctx.sampleRate), ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
        sfx.noise = buf;
      } catch (_) { sfx.ctx = null; }
    }
    sfx.ready = true; sfxDetach();
  }
  SFX_EVENTS.forEach(n => window.addEventListener(n, sfxUnlock, { capture: true, passive: true }));
  function sfxPaper(strength) {
    if (sfx.muted || !sfx.ctx || !sfx.noise) return;
    const c = sfx.ctx; try { if (c.state === 'suspended') c.resume(); } catch (_) { }
    const dur = 0.16, t0 = c.currentTime + 0.005, s = clamp(strength === undefined ? 1 : strength, 0.3, 1);
    const src = c.createBufferSource(); src.buffer = sfx.noise; src.playbackRate.value = 0.9 + Math.random() * 0.25;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1200;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.65; bp.frequency.setValueAtTime(2400 + Math.random() * 400, t0); bp.frequency.exponentialRampToValueAtTime(5200, t0 + dur);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 8500;
    const g = c.createGain(), n = 24, env = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i / (n - 1); env[i] = Math.pow(Math.max(0, Math.sin(PI * Math.pow(x, 0.7))), 1.4) * (0.6 + 0.4 * Math.random()) * 0.22 * s; }
    env[0] = 0; env[n - 1] = 0;
    g.gain.setValueCurveAtTime(env, t0, dur);
    src.connect(hp); hp.connect(bp); bp.connect(lp); lp.connect(g); g.connect(c.destination);
    src.start(t0, Math.random() * 0.3); src.stop(t0 + dur + 0.02);
    src.onended = () => { try { src.disconnect(); g.disconnect(); } catch (_) { } };
  }
  function setMuted(m) { sfx.muted = !!m; try { window.localStorage.setItem('bioksa:book-sfx-muted', sfx.muted ? '1' : '0'); } catch (_) { } emit('audio:state', { muted: sfx.muted }); return sfx.muted; }

  const flip = { active: false, t: 0, dur: 1.0, dir: 1, finalTex: null, oldTex: null, e: 0, amp: 0 };
  const peek = { active: false, dir: 0, p: 0, v: 0, amp: 0, target: 0, hold: false, timer: 0 };
  let pageSeq = 0, themeDirty = false, pendingStack = null;
  const invEase = e => e < 0.5 ? Math.cbrt(e / 4) : 1 - Math.cbrt(2 * (1 - e)) / 2;
  function poseFlip(e, d, amp) { poseSheet(d > 0 ? PI * e : PI * (1 - e), d > 0 ? -1 : 1, e, amp); }
  function landNext() { if (flip.dir < 0 && flip.finalTex && rightTex !== flip.finalTex) { const old = rightTex; rightTex = flip.finalTex; setRightMap(rightTex); if (old) release(old); } }
  function finishFlip() {
    if (!flip.active) return;
    if (flip.onMid) { const f = flip.onMid; flip.onMid = null; f(); }
    flip.active = false; sheet.visible = false;
    const oldT = flip.dir < 0 ? null : flip.oldTex;
    if (flip.dir < 0) landNext();
    frontMat.opacity = 1; backMat.opacity = 1; sheetVigMat.opacity = vigK; flip.finalTex = null; flip.oldTex = null;
    if (oldT && oldT !== rightTex) release(oldT);
    if (pendingStack) { hL = pendingStack[0]; hR = pendingStack[1]; pendingStack = null; applyStack(true); }
    if (themeDirty || typeDirty) { themeDirty = false; if (!dv.active) redrawPages(); else typeDirty = true; }
    poke();
  }
  function clearPeek() { peek.active = false; peek.hold = false; peek.target = 0; peek.p = 0; peek.v = 0; peek.amp = 0; if (peek.timer) { clearTimeout(peek.timer); peek.timer = 0; } if (!flip.active) sheet.visible = false; }
  function startPeek(dirv) {
    if (flip.active) return false;
    peek.active = true; peek.dir = dirv; peek.p = 0; peek.v = 0; peek.amp = 0; peek.target = 0; peek.hold = false;
    setSheetFront(rightTex); frontMat.opacity = 1; backMat.opacity = 1; sheetVigMat.opacity = vigK; sheet.visible = true;
    poseFlip(0, dirv > 0 ? -1 : 1, 0); return true;
  }
  function updatePeek(dt) {
    if (!peek.active) return;
    if (flip.active) { peek.active = false; return; }
    /* نابض حرج التخميد: الورقة تتبع الإصبع بنعومة وبلا اهتزاز */
    const w = peek.target > peek.p ? 17 : 12, h = dt / 2;
    for (let s = 0; s < 2; s++) { peek.v += (w * w * (peek.target - peek.p) - 2 * w * peek.v) * h; peek.p += peek.v * h; }
    if (peek.p < 0) { peek.p = 0; peek.v = 0; }
    if (Math.abs(peek.target - peek.p) < 0.0005 && Math.abs(peek.v) < 0.01) { peek.p = peek.target; peek.v = 0; }
    peek.amp += (clamp(0.85 * Math.sin(PI * peek.p) + 0.12 * Math.abs(peek.v), 0, 1) - peek.amp) * (1 - Math.exp(-dt * 16));
    poseFlip(peek.p, peek.dir > 0 ? -1 : 1, peek.amp);
    if (!peek.hold && peek.target === 0 && peek.p < 0.004) { peek.active = false; sheet.visible = false; }
  }
  function turnTo(data, dir, texOverride, onMid) {
    finishFlip();
    const tex = texOverride || pageTexFor(data);
    rightKind = texOverride ? 'divider' : 'lesson';
    const fromPeek = peek.active && !!dir && isFinite(dir) && ((dir > 0) === (peek.dir > 0));
    const e0 = fromPeek ? clamp(peek.p, 0, 0.95) : 0, a0 = fromPeek ? peek.amp : 0;
    clearPeek(); if (!fromPeek) lead.w = 1;
    if (!dir || !isFinite(dir) || dir === 0) { const old = rightTex; rightTex = tex; setRightMap(tex); if (old && old !== tex) release(old); if (onMid) onMid(); return; }
    flip.onMid = onMid || null;
    flip.dir = dir > 0 ? -1 : 1; flip.t = e0 > 0 ? invEase(e0) : 0; flip.active = true; sheet.visible = true; flip.finalTex = tex;
    if (flip.dir > 0) { flip.oldTex = rightTex; setSheetFront(flip.oldTex); rightTex = tex; setRightMap(tex); }
    else { flip.oldTex = null; setSheetFront(tex); }
    frontMat.opacity = 1; backMat.opacity = 1; sheetVigMat.opacity = vigK;
    flip.e = easeInOut(flip.t); flip.amp = a0;
    poseFlip(flip.e, flip.dir, flip.amp); sfxPaper(1);
  }
  function updateFlip(dt) {
    if (!flip.active) return;
    flip.t += dt / flip.dur; const t = clamp(flip.t, 0, 1), e = easeInOut(t);
    /* انثناء الورقة يتبع سرعتها: يتأخر الطرف الحر أثناء الاندفاع ثم تستوي الورقة بهدوء عند الهبوط */
    const vel = clamp(Math.abs(e - flip.e) / Math.max(dt, 1e-4) * flip.dur / 3, 0, 1); flip.e = e;
    flip.amp += (clamp(0.32 * Math.sin(PI * e) + 0.78 * vel, 0, 1) - flip.amp) * (1 - Math.exp(-dt * 12));
    poseFlip(e, flip.dir, flip.amp);
    if (t > 0.86) landNext();
    if (flip.onMid && t > 0.5) { const f = flip.onMid; flip.onMid = null; f(); }
    const fade = t > 0.88 ? 1 - (t - 0.88) / 0.12 : 1; frontMat.opacity = fade; backMat.opacity = fade; sheetVigMat.opacity = fade * vigK;
    if (t >= 1) finishFlip();
  }

  /* ---------------------------------------------------------------
   * آلة حالات الكتاب المقوّى: مغلق ← يفتح ← مفتوح ← يُغلق
   * (فتح الفصل: دخول مغلقاً ثم فتح الغلاف حول الكعب وتقليب مروحة أوراق؛ تبديل الفصل: إغلاق ثم فتح)
   * ------------------------------------------------------------- */
  const EZ = { expoOut: t => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t), p2io: t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, p3o: t => 1 - Math.pow(1 - t, 3), sineOut: t => Math.sin(t * PI / 2) };
  const segT = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const OPEN_T = 3.0, CLOSE_T = 1.75;
  const bk = { mode: 'closed', t: 0, speed: 1, cover: PI, spread: 0, shift: 1, enter: 0, bounce: 0, model: 0, from: null, pending: null, hover: 0, hoverT: 0, stay: false, cs: 0.35 };
  /* أول ظهور: يدخل الكتاب مغلقاً ويبقى بانتظار نقرة القارئ على الغلاف */
  const hint = document.createElement('div');
  hint.className = 'bk-open-hint'; hint.setAttribute('aria-hidden', 'true'); hint.textContent = 'انقر على الكتاب لفتحه';
  hint.style.cssText = 'position:absolute;left:50%;top:70%;transform:translate(-50%,8px);padding:9px 20px;border-radius:999px;font:600 14px ' + FONT + ';letter-spacing:0;color:#f3ebd8;background:rgba(10,30,22,0.62);border:1px solid rgba(201,162,75,0.45);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);box-shadow:0 6px 24px rgba(0,0,0,0.25);pointer-events:none;opacity:0;transition:opacity .45s ease,transform .45s ease;z-index:3;white-space:nowrap;direction:rtl';
  root.appendChild(hint);
  let hintOn = false;
  function setHint(on) { if (on === hintOn) return; hintOn = on; hint.style.opacity = on ? '1' : '0'; hint.style.transform = on ? 'translate(-50%,0)' : 'translate(-50%,8px)'; }
  function startWaiting() { bk.mode = 'waiting'; bk.t = 0; bk.speed = 1; }
  function startOpening() {
    const from = bk.mode === 'waiting' ? Math.min(bk.t, 0.9) : 0;
    const reopen = bk.closedOnce;
    bk.mode = 'opening'; bk.t = reduceMotion ? OPEN_T : from; bk.speed = 1; bk.hoverT = 0; setHint(false);
    leaves.forEach(l => { l.e = 0; l.amp = 0; l.m.visible = false; });
    /* إعادة الفتح بعد إغلاق: إعادة رسم الصفحتين بخامات جديدة (لا شيء يبقى باهتاً أو قديماً) */
    if (reopen) { bk.closedOnce = false; redrawPages(); }
    poke();
  }
  function startClosing(stay, fromDrag) {
    if (bk.mode === 'closed' || bk.mode === 'closing') return;
    finishFlip(); clearPeek(); if (!fromDrag) cancelEdge();
    bk.from = { cover: bk.cover, spread: bk.spread, shift: bk.shift, enter: bk.enter, model: bk.model };
    /* stay: يبقى الكتاب مغلقاً بغلافه المذهّب بانتظار نقرة القارئ (إغلاق من الصفحة الأولى) */
    bk.stay = !!stay; bk.cs = fromDrag ? 0 : 0.35;
    bk.mode = 'closing'; bk.t = reduceMotion && stay ? 9 : 0; bk.speed = 1; leaves.forEach(l => { l.m.visible = false; });
    poke();
  }
  /* إغلاق الكتاب من الصفحة الأولى (زر «إغلاق الكتاب» أو سحب طرف الصفحة اليمنى للخلف) */
  function closeBook() {
    if (bk.mode !== 'open' && bk.mode !== 'drag' && bk.mode !== 'settle') return false;
    if (insp && insp.on) insp.exit(true);
    abortDivider(); rif.t = -1;
    startClosing(true, bk.mode === 'drag');
    return true;
  }
  /* سحب الغلاف يدوياً: الغلاف يتبع الإصبع ثم يُغلق أو يعود بنابض ناعم عند الإفلات */
  function dragCover(amt) {
    if (bk.mode !== 'drag') return;
    const a = clamp(amt, 0, 0.98);
    bk.cover = PI * a; bk.spread = 1 - EZ.p2io(clamp(a * 2.2, 0, 1)); bk.model = 1 - clamp(a * 3, 0, 1); bk.shift = 0;
  }
  function settleCover() {
    if (bk.mode !== 'drag') return;
    bk.from = { cover: bk.cover, spread: bk.spread, shift: bk.shift, enter: bk.enter, model: bk.model };
    bk.mode = 'settle'; bk.t = 0;
  }
  const rif = { t: -1, dir: 1 }, RIF_STEP = 0.065, RIF_DUR = 0.62;
  function startRiffle(d) { rif.t = 0; rif.dir = d; leaves.forEach(l => { l.e = 0; l.amp = 0; }); sfxPaper(0.6); }
  function updateLeaves(dt) {
    const riff = bk.mode === 'open' && rif.t >= 0;
    if (riff) { rif.t += dt; if (rif.t > RIF_STEP * NLEAF + RIF_DUR) rif.t = -1; }
    leaves.forEach((l, i) => {
      let e = 0, dur = 1.05;
      if (bk.mode === 'opening') { const a = 1.1 + i * 0.06; e = easeInOut(segT(bk.t, a, a + 1.05)); }
      else if (riff) { const a = i * RIF_STEP; e = easeInOut(segT(rif.t, a, a + RIF_DUR)); dur = RIF_DUR; }
      const vel = clamp(Math.abs(e - l.e) / Math.max(dt, 1e-4) * dur / 3 / Math.max(bk.speed, 1), 0, 1); l.e = e;
      if (e < 0.002 || e > 0.999) { l.m.visible = false; return; }
      l.amp += (clamp(0.3 * Math.sin(PI * e) + 0.8 * vel, 0, 1) - l.amp) * (1 - Math.exp(-dt * 12));
      l.m.visible = true; l.m.material.opacity = e > 0.9 ? 1 - (e - 0.9) / 0.1 : 1;
      const back = riff && rif.dir < 0;
      if (!flip.active || flip.t <= 0) lead.w = 1;
      poseStrip(l.m.geometry, back ? PI * e : PI * (1 - e), back ? -1 : 1, e, l.amp, null);
    });
  }
  function updateBook(dt) {
    bk.hover += (bk.hoverT - bk.hover) * (1 - Math.exp(-dt * 10));
    if (bk.mode === 'waiting') {
      bk.t += dt; const t = bk.t;
      bk.enter = reduceMotion ? 1 : EZ.expoOut(segT(t, 0, 0.9)); bk.bounce = reduceMotion ? 0 : Math.sin(PI * segT(t, 0.7, 1.0)) * 0.025;
      bk.cover = PI; bk.shift = 1; bk.spread = 0; bk.model = 0;
      setHint(t > 1.1 && !stageCovered());
      /* التلميح يلتصق أسفل الكتاب المغلق مباشرة على كل الشاشات */
      if (hintOn) { const v = V3(-(HG + BW / 2), -BT, BD / 2 + 0.05).applyMatrix4(book.matrixWorld).project(camera); hint.style.top = Math.round((-v.y * 0.5 + 0.5) * root.clientHeight + 18) + 'px'; }
    } else if (bk.mode === 'opening') {
      bk.t += dt * bk.speed; const t = bk.t;
      bk.enter = EZ.expoOut(segT(t, 0, 0.9)); bk.bounce = Math.sin(PI * segT(t, 0.7, 1.0)) * 0.025;
      const c = easeInOut(segT(t, 0.9, 2.3)); bk.cover = PI * (1 - c);
      bk.shift = 1 - easeInOut(segT(t, 0.9, 2.5));
      bk.spread = EZ.sineOut(segT(t, 2.1, 2.7));
      bk.model = EZ.p3o(segT(t, 2.4, 3.0));
      if (t >= OPEN_T) { bk.mode = 'open'; bk.speed = 1; }
    } else if (bk.mode === 'closing') {
      bk.t += dt * bk.speed; const t = bk.t, f = bk.from, cs = bk.cs;
      bk.model = f.model * (1 - segT(t, 0, Math.max(cs, 0.2)));
      bk.spread = f.spread * (1 - EZ.p2io(cs ? segT(t, 0.15, 0.5) : segT(t, 0, 0.35)));
      /* المفصل: الغلاف يدور حول الكعب بتسارع ثم تباطؤ (p2io) ويهبط على رزمة الورق؛ عند السحب يكمل من موضعه (p3o) */
      const c = (cs ? EZ.p2io : EZ.p3o)(segT(t, cs, cs + 0.9)); bk.cover = f.cover + (PI - f.cover) * c; bk.shift = f.shift + (1 - f.shift) * c;
      bk.enter = bk.stay ? f.enter : f.enter * (1 - EZ.p2io(segT(t, 1.25, CLOSE_T))); bk.bounce = bk.stay ? Math.sin(PI * segT(t, cs + 0.82, cs + 1.1)) * 0.012 : 0;
      if (bk.stay && t >= cs + 1.1) { bk.stay = false; bk.closedOnce = true; bk.mode = 'waiting'; bk.t = 1.0; bk.speed = 1; bk.cover = PI; bk.spread = 0; bk.model = 0; bk.shift = 1; bk.bounce = 0; sfxPaper(0.5); }
      else if (!bk.stay && t >= CLOSE_T) { bk.mode = 'closed'; const pd = bk.pending; bk.pending = null; if (pd) pd(); startOpening(); }
    } else if (bk.mode === 'settle') {
      bk.t += dt; const k = EZ.p3o(segT(bk.t, 0, reduceMotion ? 0.01 : 0.35)), f = bk.from;
      bk.cover = f.cover * (1 - k); bk.spread = f.spread + (1 - f.spread) * k; bk.model = f.model + (1 - f.model) * k; bk.shift = f.shift * (1 - k);
      if (k >= 1) bk.mode = 'open';
    }
    if (bk.mode === 'open') { bk.cover = 0; bk.spread = 1; bk.shift = 0; bk.enter = 1; bk.model = 1; bk.bounce = 0; }
    if (Math.abs(rightHalf.rotation.z - bk.cover) > 1e-6) { rightHalf.rotation.z = bk.cover; spineDirty = true; }
    if (Math.abs(spread - bk.spread) > 1e-4 || (bk.spread === 1 && spread !== 1)) { spread = bk.spread; applyStack(true); }
    updateLeaves(dt);
  }

  /* ---------------------------------------------------------------
   * الكاميرا والتفاعل والسحب لتقليب الصفحات
   * ------------------------------------------------------------- */
  /* «وضعية القراءة»: الكاميرا تنظر إلى الصفحتين بميل ٢٠° فقط عن عمود الصفحة (ارتفاع ٧٠°) وعدسة ٣٠°.
     أبحاث قراءة النص المائل (Grossman وآخرون CHI 2007، Larson وآخرون CHI 2000) لا تجد أثراً يُذكر قبل ٥٥–٦٠°،
     فنبقى بعيدين جداً عن العتبة؛ والعدسة الضيقة تقلل تشوه الأطراف. المسافة تُحسب آلياً لملء المساحة الحرة. */
  const READ_TILT = 20 * PI / 180;
  const D0 = { az: 0, el: PI / 2 - READ_TILT, dist: 11.8 };
  /* حدود تدوير مريحة: تسمح بإمالة الكتاب لرؤية عمقه دون الوصول لزوايا يصعب فيها قراءة النص */
  const AZ_MAX = 0.7, EL_MIN = 0.78, EL_MAX = 1.5, DIST_MIN = 5.2, DIST_MAX = 22;
  const view = { az: D0.az, el: D0.el, dist: D0.dist, tAz: D0.az, tEl: D0.el, tDist: D0.dist, fit: 1, fitT: 1, vAz: 0, vEl: 0, lastMove: 0, offX: 0, offY: 0, tOffX: 0, tOffY: 0, setX: NaN, setY: NaN };
  /* نقطة النظر: مركز سطح الصفحتين (تُنسخ مرة واحدة لنظام الخلفية الحية عند ربطه) */
  const PAGE_Y = 0.32;
  const target = V3(0, PAGE_Y, 0), look = target.clone(), lookT = target.clone();
  const RC = window.BioReadingCamera;
  const par = { x: 0, y: 0, tx: 0, ty: 0 };
  const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let firstSize = true;

  /* ---- ملاءمة وضعية القراءة للمساحة الحرة (تُعاد عند تغيّر المقاس/الاتجاه/اللوحات) ---- */
  let freeRect = null, rectKey = '', focusPref = 'text', narrowView = false;
  const _dirCam = V3(0, 0, 0), _corners = [];
  for (let i = 0; i < 8; i++) _corners.push(V3(0, 0, 0));
  function dirFromAzEl(az, el, out) { return out.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); }
  function focusBounds(f) {
    const X = HG + BW + 0.03;
    return f === 'text' ? [-0.12, X] : f === 'model' ? [-X, 0.12] : [-X, X];
  }
  /* الجوال (مساحة طولية ضيقة): الصفحة النصية تملأ العرض، وزر عائم ينقل الكاميرا بنعومة إلى صفحة المجسم والعكس */
  const focusBtn = document.createElement('button');
  focusBtn.type = 'button'; focusBtn.className = 'bk-focus';
  focusBtn.style.cssText = 'position:absolute;left:50%;bottom:var(--bk-focus-b,96px);transform:translateX(-50%);z-index:6;display:none;min-height:44px;padding:0 18px;border-radius:999px;border:1px solid rgba(201,162,75,0.55);background:rgba(10,27,21,0.88);color:#f6efdd;font:700 14px ' + FONT + ';box-shadow:0 4px 16px rgba(0,0,0,0.3);cursor:pointer;-webkit-tap-highlight-color:transparent';
  root.appendChild(focusBtn);
  let focusShown = false;
  function syncFocusBtn() {
    const want = narrowView && bk.mode === 'open' && !(insp && insp.on) && !dv.active;
    if (want !== focusShown) { focusShown = want; focusBtn.style.display = want ? 'block' : 'none'; }
    if (want) {
      const t = focusPref === 'text' ? '◀ عرض المجسم' : 'عرض النص ▶';
      if (focusBtn.textContent !== t) focusBtn.textContent = t;
      const b = freeRect ? Math.max(16, Math.round(freeRect.H - freeRect.y1 + 8)) : 96;
      if (focusBtn._b !== b) { focusBtn._b = b; focusBtn.style.setProperty('--bk-focus-b', b + 'px'); }
    }
  }
  focusBtn.addEventListener('pointerdown', e => e.stopPropagation());
  focusBtn.addEventListener('click', e => { e.stopPropagation(); focusPref = focusPref === 'text' ? 'model' : 'text'; refit(true); syncFocusBtn(); });
  function refit(force) {
    if (!RC) return;
    const r = RC.measureFreeRect(root, 10), key = [r.x0, r.y0, r.x1, r.y1, r.W, r.H].map(Math.round).join(',');
    if (!force && key === rectKey) return;
    rectKey = key; freeRect = r;
    narrowView = (r.x1 - r.x0) / Math.max(r.y1 - r.y0, 1) < 0.95;
    readFocus = narrowView ? focusPref : 'spread';
    const fb = focusBounds(readFocus), z0 = -BD / 2, z1 = BD / 2;
    [[fb[0], 0.0, z0], [fb[1], 0.0, z0], [fb[0], 0.0, z1], [fb[1], 0.0, z1], [fb[0], PAGE_Y + 0.12, z0], [fb[1], PAGE_Y + 0.12, z0], [fb[0], PAGE_Y + 0.12, z1], [fb[1], PAGE_Y + 0.12, z1]].forEach((c, i) => _corners[i].set(c[0], c[1], c[2]));
    lookT.set((fb[0] + fb[1]) / 2, PAGE_Y, 0);
    dirFromAzEl(D0.az, D0.el, _dirCam);
    const o = { fov: camera.fov, W: r.W, H: r.H, rect: r, corners: _corners, look: lookT, dirToCam: _dirCam, start: view.dist * view.fit || 12 };
    const res = RC.fit(o);
    view.fitT = res.dist / D0.dist; view.tOffX = res.offX; view.tOffY = res.offY;
    if (firstSize) { view.fit = view.fitT; view.offX = view.tOffX; view.offY = view.tOffY; look.copy(lookT); firstSize = false; }
    /* قياس الحجم الظاهر لسطر النص على الصفحة اليمنى ← ضبط مقياس الخط */
    const ppu = RC.pxPerUnit(o, V3(W / 2, PAGE_Y, 0), res.dist);
    metrics.ppu = ppu.z;
    metrics.footprintDev = Math.round(W * ppu.x * renderer.getPixelRatio());
    updateTypeScale(ppu.z);
    if (state && state.model) applyModelPose(state.model);
    poke();
  }
  function resize() {
    const w = Math.max(root.clientWidth, 2), h = Math.max(root.clientHeight, 2), asp = w / h;
    renderer.setPixelRatio(dprCap(w));
    renderer.setSize(w, h, false); camera.aspect = asp;
    view.setX = NaN; camera.updateProjectionMatrix();
    refit(true);
  }
  const ro = window.ResizeObserver ? new ResizeObserver(resize) : null; if (ro) ro.observe(root); window.addEventListener('resize', resize);

  const onRootMove = e => {
    if (reduceMotion || (e.pointerType && e.pointerType !== 'mouse')) return;
    const r = root.getBoundingClientRect();
    par.tx = clamp(((e.clientX - r.left) / Math.max(r.width, 1)) * 2 - 1, -1, 1);
    par.ty = clamp(((e.clientY - r.top) / Math.max(r.height, 1)) * 2 - 1, -1, 1);
  };
  const onRootLeave = () => { par.tx = 0; par.ty = 0; };
  root.addEventListener('pointermove', onRootMove, { passive: true }); root.addEventListener('pointerleave', onRootLeave);

  const ptrs = new Map(); let moved = 0, pinch = 0;
  const pd = () => { const a = Array.from(ptrs.values()); return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();

  /* Drag-to-Flip بمنطقة سحب واسعة على أطراف الصفحات */
  const edge = { id: null, dir: 0, x0: 0, y0: 0, lx: 0, lt: 0, vx: 0, amt: 0, live: false, close: false };
  const _po = V3(0, 0, 0), _pdv = V3(0, 0, 0), _pinv = new THREE.Matrix4();
  function pagePoint(e) {
    const r = dom.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); book.updateMatrixWorld();
    _pinv.copy(book.matrixWorld).invert();
    _po.copy(ray.ray.origin).applyMatrix4(_pinv); _pdv.copy(ray.ray.direction).transformDirection(_pinv);
    if (Math.abs(_pdv.y) < 1e-5) return null;
    const tt = ((hL + hR) / 2 + 0.05 - _po.y) / _pdv.y; if (tt < 0) return null;
    return _po.addScaledVector(_pdv, tt);
  }
  function edgeZone(e) {
    const p = pagePoint(e); if (!p || Math.abs(p.z) > D / 2 + 0.3) return 0;
    let d = 0;
    if (p.x > W - 1.35 && p.x < W + 0.75) d = -1;
    else if (p.x < -W + 1.35 && p.x > -W - 0.75) d = 1;
    if (!d) return 0;
    const m = state.model;
    if (m && Math.abs(p.x) < W - 0.85 && ray.intersectObject(m.fit, true).some(h => h.object.isMesh)) return 0;
    return d;
  }
  function requestFlip(dirv) {
    emit('page:flip-request', { dir: dirv });
    try { window.dispatchEvent(new CustomEvent('bioksa:flip-request', { detail: { dir: dirv } })); } catch (_) { }
    const names = dirv > 0 ? ['nextPage', 'nextLesson', 'next', 'goNext'] : ['prevPage', 'prevLesson', 'prev', 'previous', 'goPrev'];
    for (let i = 0; i < names.length; i++) { if (typeof BK[names[i]] === 'function') { try { BK[names[i]](); } catch (err) { console.warn('[book-stage] flip-request', err); } return; } }
    /* لا توجد دالة تنقل في BioKSA: نستخدم أزرار التنقل نفسها حتى يكتمل التقليب بالسحب فعلاً */
    const btn = document.getElementById(dirv > 0 ? 'ui-next' : 'ui-prev');
    if (btn && !btn.disabled) btn.click();
  }
  function cancelEdge() { if (edge.live) { if (edge.close) settleCover(); else { peek.hold = false; peek.target = 0; } } edge.id = null; edge.live = false; edge.close = false; }
  function finishEdge(ok) {
    const was = edge.live, dirv = edge.dir, amt = edge.amt, vx = edge.vx, cl = edge.close;
    edge.id = null; edge.live = false; edge.close = false;
    if (!was) return;
    /* سحب الغلاف من الصفحة الأولى: إغلاق إن تجاوز الثلث أو كان سريعاً، وإلا يعود الغلاف */
    if (cl) { if (ok && (amt > 0.33 || (vx > 0.3 && amt > 0.06))) closeBook(); else settleCover(); return; }
    /* الإفلات: إكمال القلبة إن تجاوزت المنتصف أو كان السحب سريعاً، وإلا تعود الورقة بنابض ناعم */
    if (ok && (amt > 0.45 || (vx > 0.3 && amt > 0.06))) {
      peek.hold = true; peek.target = Math.min(0.97, Math.max(peek.target, amt + 0.08));
      requestFlip(dirv);
      if (peek.timer) clearTimeout(peek.timer);
      peek.timer = setTimeout(() => { peek.timer = 0; if (peek.active && !flip.active) { peek.hold = false; peek.target = 0; } }, 750);
    } else { peek.hold = false; peek.target = 0; }
  }
  dom.addEventListener('pointerdown', e => {
    try { dom.setPointerCapture(e.pointerId); } catch (_) { }
    poke();
    /* وضع الفحص يستهلك المؤشر بالكامل: لا تقليب صفحات ولا تدوير للكتاب */
    if (insp.down(e)) { dom.style.cursor = 'grabbing'; return; }
    if (dv.active && dv.phase === 'hold') dv.skip = true;
    if (bk.mode === 'opening' || bk.mode === 'closing') bk.speed = 3;
    if (bk.mode === 'waiting' && (e.pointerType !== 'mouse' || e.button === 0) && hitBook(e)) { bk.armed = e.pointerId; }
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; view.vAz = 0; view.vEl = 0; view.lastMove = performance.now(); introAge = 99;
    if (ptrs.size === 2) { pinch = pd(); cancelEdge(); }
    dom.style.cursor = 'grabbing';
    if (bk.mode === 'open' && !dv.active && ptrs.size === 1 && !flip.active && !peek.active && (e.pointerType !== 'mouse' || e.button === 0)) {
      const d = edgeZone(e);
      if (d) { const pp = pagePoint(e); lead.w = pp ? clamp((pp.z + D / 2) / D, 0, 1) : 1; edge.id = e.pointerId; edge.dir = d; edge.x0 = e.clientX; edge.y0 = e.clientY; edge.lx = e.clientX; edge.lt = performance.now(); edge.vx = 0; edge.amt = 0; edge.live = false; edge.close = d < 0 && curPage === 0; }
    }
  });
  dom.addEventListener('pointermove', e => {
    if (insp.move(e)) { poke(); return; }
    if (ptrs.size === 0) {
      if (e.pointerType !== 'mouse') return;
      if (bk.mode === 'waiting') { const h = hitBook(e); bk.hoverT = h ? 1 : 0; dom.style.cursor = h ? 'pointer' : 'grab'; return; }
      if (!flip.active) dom.style.cursor = (bk.mode === 'open' && edgeZone(e)) ? 'ew-resize' : (bk.mode === 'open' && state.model && overModel(e) ? 'zoom-in' : 'grab'); return;
    }
    poke();
    const p = ptrs.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (edge.id === e.pointerId && ptrs.size === 1) {
      const tx = e.clientX - edge.x0, ty = e.clientY - edge.y0;
      if (!edge.live) {
        if (Math.abs(tx) < 5 && Math.abs(ty) < 5) { moved += Math.abs(dx) + Math.abs(dy); return; }
        if (Math.abs(ty) > Math.abs(tx) * 1.25 || tx * edge.dir < 0) edge.id = null;
        else if (edge.close) { if (bk.mode === 'open') { bk.mode = 'drag'; edge.live = true; } else edge.id = null; }
        else if (!startPeek(edge.dir)) edge.id = null; else edge.live = true;
      }
      if (edge.live) {
        const now = performance.now(); edge.vx += ((e.clientX - edge.lx) * edge.dir / Math.max(now - edge.lt, 1) - edge.vx) * 0.45; edge.lx = e.clientX; edge.lt = now;
        /* الورقة تتبع المؤشر نفسه: نُسقط المؤشر على مستوى الصفحات ونحسب زاوية الورقة التي يقع طرفها الحر تحته، وصف الإمساك يتبع موضعه العمودي */
        const pp = pagePoint(e);
        if (pp) { edge.amt = clamp(Math.acos(clamp(-edge.dir * pp.x / W, -1, 1)) / PI, 0, 0.97); lead.w += (clamp((pp.z + D / 2) / D, 0, 1) - lead.w) * 0.5; }
        else edge.amt = clamp(tx * edge.dir / (dom.clientWidth * 0.45), 0, 0.97);
        if (edge.close) dragCover(edge.amt); else peek.target = edge.amt;
        moved += 8; return;
      }
    }
    if (ptrs.size === 1) {
      view.tAz = clamp(view.tAz - dx * 0.0055, -AZ_MAX, AZ_MAX); view.tEl = clamp(view.tEl + dy * 0.0045, EL_MIN, EL_MAX); moved += Math.abs(dx) + Math.abs(dy);
      /* تسجيل سرعة التدوير لإكمال الحركة بقصور ذاتي ناعم بعد الإفلات */
      const now = performance.now(), mdt = Math.max((now - (view.lastMove || now - 16)) / 1000, 0.008); view.lastMove = now;
      view.vAz = clamp(view.vAz + (-dx * 0.0055 / mdt - view.vAz) * 0.35, -3, 3); view.vEl = clamp(view.vEl + (dy * 0.0045 / mdt - view.vEl) * 0.35, -2, 2);
    }
    else if (ptrs.size === 2) { const d = pd(); if (pinch) view.tDist = clamp(view.tDist * pinch / d, DIST_MIN, DIST_MAX); pinch = d; moved += 10; }
  });
  function setNdc(e) { const r = dom.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); }
  function hitBook(e) { setNdc(e); return ray.intersectObject(book, true).some(h => h.object.isMesh && h.object.visible); }
  function modelHit(e) {
    const m = state.model; if (!m || !holo.visible) return null;
    setNdc(e);
    return ray.intersectObject(m.fit, true).find(h => h.object.isMesh && h.object.visible && !(h.object.userData && h.object.userData.calloutLine)) || null;
  }
  let hoverT = 0, hoverHit = false;
  function overModel(e) { const now = performance.now(); if (now - hoverT > 90) { hoverT = now; hoverHit = !!modelHit(e); } return hoverHit; }
  /* نقرة واحدة على جزء: تُبرز بطاقته وشرحه. نقرة مزدوجة (فأرة أو لمس) على المجسم: وضع الفحص؛ وعلى الفراغ: إعادة زاوية النظر */
  const dbl = { t: 0, x: 0, y: 0 };
  function tap(e) {
    if (bk.mode === 'waiting') { if (bk.armed === e.pointerId && hitBook(e)) startOpening(); bk.armed = null; return; }
    const now = performance.now(), isDbl = now - dbl.t < 320 && Math.hypot(e.clientX - dbl.x, e.clientY - dbl.y) < 30;
    dbl.t = isDbl ? 0 : now; dbl.x = e.clientX; dbl.y = e.clientY;
    const h = bk.mode === 'open' ? modelHit(e) : null;
    if (isDbl) { if (h) insp.enter(); else resetView(); return; }
    if (!h) return;
    const o = partOf(h.object);
    if (o) { const k = o.userData.key; setActivePart(state.activePart === k ? 'all' : k); emit('model:part-click', { key: k, activePart: state.activePart }); }
  }
  const endPtr = e => {
    if (insp.up(e)) { if (!insp.on || !insp.active) dom.style.cursor = 'grab'; return; }
    if (ptrs.size === 1 && (moved < 6 || edge.live || performance.now() - view.lastMove > 90)) { view.vAz = 0; view.vEl = 0; }
    if (edge.id === e.pointerId) finishEdge(e.type === 'pointerup');
    if (ptrs.size === 1 && moved < 6 && e.type === 'pointerup') tap(e);
    ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = 0; if (!ptrs.size) dom.style.cursor = 'grab';
  };
  dom.addEventListener('pointerup', endPtr); dom.addEventListener('pointercancel', endPtr); dom.addEventListener('pointerleave', e => { bk.hoverT = 0; if ((ptrs.has(e.pointerId) || insp.on) && e.buttons === 0) endPtr(e); });
  dom.addEventListener('wheel', e => { e.preventDefault(); poke(); if (insp.wheel(e)) return; view.tDist = clamp(view.tDist * Math.exp(e.deltaY * 0.0012), DIST_MIN, DIST_MAX); }, { passive: false });
  dom.addEventListener('contextmenu', e => e.preventDefault());
  function resetView() { view.tAz = D0.az; view.tEl = D0.el; view.tDist = D0.dist; view.vAz = 0; view.vEl = 0; poke(); }

  /* ---------------------------------------------------------------
   * السمة
   * ------------------------------------------------------------- */
  function applyTheme(name, skipRedraw) {
    const nextTheme = name === 'light' ? 'light' : 'dark';
    const changed = nextTheme !== curTheme;
    curTheme = nextTheme;
    const t = THEMES[curTheme], isLight = curTheme === 'light';
    if (bgTex) bgTex.dispose(); bgTex = makeBg(t); scene.background = bgTex; scene.fog.color.setHex(t.fog); scene.fog.density = t.fogD;
    hemi.color.setHex(t.hemiSky); hemi.groundColor.setHex(t.hemiGnd); key.color.setHex(t.keyC); fill.color.setHex(t.fillC); rim.color.setHex(t.rimC);
    hemi.intensity = t.hemi; key.intensity = t.key; fill.intensity = t.fill; rim.intensity = t.rim; renderer.toneMappingExposure = t.exposure;
    shadow.material.opacity = t.shadowOp;
    leather.color.setHex(cov.leatherTint[curTheme]); [coverMat, spineMat].forEach(m => m.color.setScalar(t.cover)); [coverMat, spineMat].forEach(m => { m.envMapIntensity = t.env; }); leather.envMapIntensity = t.env * 0.55;
    [rightMat, leftMat, frontMat, backMat].concat(leafMats).forEach(m => { m.emissiveIntensity = t.paperEmissive; m.color.setScalar(t.paperLit); });
    edgeCapMat.color.setHex(t.edge); edgeSideMat.color.setHex(t.edge); contact.material.opacity = t.contactOp; contactBase = t.contactOp; flipShadowK = t.flipShadow; blobBase = t.blobOp;
    vigK = t.vig; pageVigMat.opacity = vigK; if (!flip.active) sheetVigMat.opacity = vigK;
    if (!skipRedraw && changed) {
      if (!flip.active) redrawPages(); else themeDirty = true;
    }
  }
  applyTheme(curTheme, true);
  let themeObs = null;
  if (window.MutationObserver) { themeObs = new MutationObserver(() => applyTheme(themeOf(), false)); themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); }

  /* ---------------------------------------------------------------
   * الربط مع BioKSA
   * ------------------------------------------------------------- */
  const offs = [];
  const sub = (n, f) => { const r = BK.on(n, f); if (typeof r === 'function') offs.push(r); };
  let lastLessonKey = null, firstPage = true;
  let lastChapter = null;
  /* تحميل كسول لملفات المجسمات (سكربت لكل ملف، مرة واحدة) */
  const lazyLoads = {};
  function loadScriptOnce(url) {
    if (!lazyLoads[url]) lazyLoads[url] = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = url; sc.async = false; sc.onload = res; sc.onerror = () => { delete lazyLoads[url]; rej(new Error('load ' + url)); }; document.head.appendChild(sc); });
    return lazyLoads[url];
  }
  function lessonSpec(lesson) {
    if (!lesson) return '';
    let spec = lesson.model3d || lesson.model3D || lesson.model;
    /* مقرر متعدد الصفحات: مفتاح المجسم في خانة modelSlot داخل كتل الدرس */
    if (!spec && Array.isArray(lesson.blocks)) { const ms = lesson.blocks.find(b => b && b.type === 'modelSlot' && b.model3d); if (ms) spec = ms.model3d; }
    return Array.isArray(spec) ? spec.join(',') : String(spec || '');
  }
  function syncModels(payload) {
    const specStr = lessonSpec(payload.lesson);
    const LZ = window.BioStage3D.lazy || {};
    const pend = specStr.split(',').map(s => s.trim()).filter(k => k && !known(k) && LZ[k]);
    if (pend.length) {
      if (state.model) mountModels('');
      emit('model:loading', { keys: pend });
      Promise.all(pend.map(k => (Array.isArray(LZ[k]) ? LZ[k] : [LZ[k]]).reduce((pr, u) => pr.then(() => loadScriptOnce(u)), Promise.resolve())))
        .then(() => { if (!destroyed && lastPayload === payload) syncModels(payload); })
        .catch(e => console.error('[book-stage] تعذر تحميل المجسم', pend.join(','), e));
      return;
    }
    const cur = state.modelList.map(o => o.key).join(',');
    if (specStr.split(',').map(s => s.trim()).filter(known).join(',') === cur && state.model) { emit('model:parts-ready', partsPayload()); }
    else mountModels(specStr);
  }
  let fadeT = 0;
  function crossfade(fn) {
    const cv = renderer.domElement; clearTimeout(fadeT);
    cv.style.transition = 'opacity 0.15s linear'; cv.style.opacity = '0.15';
    fadeT = setTimeout(() => { fn(); cv.style.opacity = ''; fadeT = setTimeout(() => { cv.style.transition = ''; }, 160); }, 150);
  }
  sub('lesson:change', payload => {
    payload = payload || {};
    lastPayload = payload;
    let data = lessonData(payload); const seq = ++pageSeq;
    /* مقرر بصفحات متعددة: الدرس ذو الكتل يُعرض ورقةً ورقة (leaf: 0 = الافتتاحية، 'last' = آخر ورقة عند الرجوع) */
    const pd = pagerData(payload, payload.leaf);
    if (pd) data = pd; else if (pagerLayout()) { data.page = LPS.offsets[payload.pageIndex || 0] || 0; data.total = LPS.total; }
    lastPageData = data;
    const lessonId = (payload.lesson && (payload.lesson.id || payload.lesson.title)) + '|' + payload.pageIndex;
    const chapter = String(payload.chapterTitle || data.chapter || '');
    const stk = pd ? stackFor(pd.pageNo - 1, pd.total) : stackFor(payload.pageIndex || 0, payload.totalPages || 1);
    emitLeaf(data);
    const chapterChanged = lastChapter !== null && chapter !== lastChapter; lastChapter = chapter;
    const dir = firstPage ? 0 : (payload.dir || 0);
    const same = lastLessonKey === lessonId; lastLessonKey = lessonId;
    curPage = payload.pageIndex || 0; poke();
    /* تنقّل جديد أثناء الفحص: يعود المجسم فوراً إلى صفحته قبل التقليب */
    if (!same && insp && insp.on) insp.exit(true);
    const hadDivider = abortDivider();
    /* تبديل المحتوى فوراً (أثناء الإغلاق أو قبل أول فتح) */
    const apply = () => { turnTo(data, 0); hL = stk[0]; hR = stk[1]; pendingStack = null; applyStack(true); syncModels(payload); };
    if (firstPage) { firstPage = false; apply(); return; }
    /* تقليل الحركة: لا تقليب ولا إغلاق، بل تلاشٍ متقاطع قصير (0.3 ث) */
    /* تنقّل القارئ والكتاب مغلق ينتظر: نفتحه مباشرة بالمحتوى الجديد (دخول البوابة لا يفتحه) */
    const openIfWaiting = () => { if (bk.mode === 'waiting' && introDone && !stageCovered()) startOpening(); };
    if (reduceMotion && !chapterChanged) { crossfade(apply); openIfWaiting(); return; }
    if (bk.mode === 'closing') { bk.pending = apply; return; }
    if (bk.mode !== 'open') { apply(); openIfWaiting(); return; }
    /* فصل جديد والكتاب مفتوح: تقليب إلى فاصل الفصل (لوحته الزخرفية وفهرسه) ثم إلى الدرس */
    if (chapterChanged && !same && !hadDivider) { startDivider(data, dir || 1, chapterInfo(payload)); }
    /* درس داخل الفصل نفسه: تقليب صفحة منحنية واحدة دون إغلاق الكتاب */
    else turnTo(data, same ? 0 : dir);
    if (flip.active) pendingStack = stk; else { hL = stk[0]; hR = stk[1]; applyStack(true); }
    syncModels(payload);
    schedulePrefetch();
    void seq;
  });
  /* التنقل داخل الدرس: الورقة التالية/السابقة (book:leaf-step) أو ورقة محددة (book:leaf-goto، مثل العودة للافتتاحية) */
  function goLeaf(target) {
    const d0 = lastPageData; if (!d0 || !d0.pager || !lastPayload) return;
    const li = clamp(target, 0, d0.leaves - 1); if (li === d0.leaf) return;
    const data = pagerData(lastPayload, li); if (!data) return;
    const dirv = li > d0.leaf ? 1 : -1;
    lastPageData = data; poke();
    if (insp && insp.on) insp.exit(true);
    abortDivider();
    const stk = stackFor(data.pageNo - 1, data.total);
    if (bk.mode === 'closing') { bk.pending = () => turnTo(data, 0); }
    else if (bk.mode !== 'open') turnTo(data, 0);
    else if (reduceMotion) crossfade(() => turnTo(data, 0));
    else turnTo(data, dirv);
    if (flip.active) pendingStack = stk; else { hL = stk[0]; hR = stk[1]; applyStack(true); }
    emitLeaf(data);
    schedulePrefetch();
  }
  sub('book:leaf-step', p => { const d0 = lastPageData; if (d0 && d0.pager) goLeaf(d0.leaf + ((p && p.dir) > 0 ? 1 : -1)); });
  sub('book:leaf-goto', p => goLeaf(p && p.leaf === 'last' ? 1e9 : ((p && p.leaf) | 0)));
  /* وصل محتوى فصل جديد (كتل الدروس): يعاد التخطيط والترقيم، وتُحدَّث الصفحة المعروضة دون تقليب */
  sub('content:ready', () => {
    if (!pagerOn()) return;
    LPS.key = '';
    if (!lastPayload) return;
    if (lessonSpec(lastPayload.lesson) && !state.model) syncModels(lastPayload);
    if (DEBUG.indexOf('layout') >= 0) setTimeout(runLayoutDebug, 400);
    if (flip.active || dv.active) { typeDirty = true; return; }
    redrawPages(); schedulePrefetch();
  });
  /* تبديل المقرر: غلاف وكعب وألوان المقرر الجديد (مع إتلاف خرائط السابق)، وأول درس منه يُعرض دون تقليب أو فاصل */
  sub('course:change', p => {
    const next = p && p.course;
    if (!next || next === course) return;
    course = next; cov = coverSpec();
    if (insp && insp.on) insp.exit(true);
    abortDivider();
    swapCoverMaps(coverMat, false); swapCoverMaps(spineMat, true);
    drawHeadband(); headTex.needsUpdate = true; headMat.sheen.setHex(cov.headbandSheen);
    spineFill.material.color.setHex(cov.spineLining); leather.color.setHex(cov.leatherTint[curTheme]);
    firstPage = true; lastLessonKey = null; lastChapter = null; lastPageData = null; lastPayload = null; LPS.key = ''; prefetchJobs = [];
    texCache.purge();
    mountModels('');   /* لا يبقى مجسم المقرر السابق (يُتلف) */
    if (!flip.active) redrawPages(); else themeDirty = true;
    poke();
  });
  sub('model:command', payload => {
    payload = payload || {}; const a = payload.action, v = payload.value;
    poke();
    switch (a) {
      case 'explode': setExplode(typeof v === 'boolean' ? v : undefined); break;
      case 'inspect': if (v === false) insp.exit(); else if (bk.mode === 'open' && state.model) insp.enter(); break;
      case 'labels': setLabels(typeof v === 'boolean' ? v : undefined); break;
      case 'rotate': state.rotate = typeof v === 'boolean' ? v : !state.rotate; emitState(); break;
      case 'reset':
        state.rotate = false; state.activePart = 'all'; pivot.rotation.set(0, 0, 0); resetView();
        if (state.model && state.model.ex) { state.explode = false; state.model.ex.set(false); }
        if (insp.on) insp.exit();
        emitState(); break;
      case 'mute': setMuted(typeof v === 'boolean' ? v : !sfx.muted); break;
      case 'select-part': setActivePart(v); break;
      case 'switch-model': {
        const k = (v && v.key) ? v.key : v;
        if (known(k)) { if (!state.modelList.some(o => o.key === k)) state.modelList.push({ key: k, name: MODELS[k].name }); state.keepRotate = true; showModel(k); }
        break;
      }
      case 'focus': if (v === 'text' || v === 'model') { focusPref = v; refit(true); } break;
      default: break;
    }
  });
  /* إغلاق الكتاب وفتحه (زر «إغلاق الكتاب» يظهر مكان «السابق» في الصفحة الأولى فقط) */
  sub('book:command', payload => {
    const a = payload && payload.action; poke();
    if (a === 'close') { if (curPage === 0 && !(lastPageData && lastPageData.pager && lastPageData.leaf > 0)) closeBook(); }
    else if (a === 'open') { if (bk.mode === 'waiting') startOpening(); }
  });
  sub('stage:snapshot', payload => {
    if (bgSys) bgSys.render(); else renderer.render(scene, camera);
    let name = (payload && payload.filename) || 'bio-ksa-snapshot'; if (!/\.png$/i.test(name)) name += '.png';
    dom.toBlob(blob => {
      if (!blob) return;
      const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(() => URL.revokeObjectURL(url), 2000);
    }, 'image/png');
  });
  sub('theme:change', payload => applyTheme((payload && payload.theme) || themeOf(), false));
  sub('audio:mute', payload => setMuted(payload && typeof payload.muted === 'boolean' ? payload.muted : !sfx.muted));

  /* صفحات المقرر متعدد الصفحات تُقاس بالخط الحقيقي: نحمّل كل وزن مستعمل صراحةً ثم يعاد التخطيط مرة واحدة */
  if (LP && document.fonts && document.fonts.load) {
    Promise.all(['500', '600', '700', '800'].map(w => document.fonts.load(w + ' 32px Cairo', 'أبجد Abc 123').catch(() => null))).then(() => {
      if (destroyed) return;
      LPS.fontsSeq++;
      if (pagerOn() && lastPayload) { if (flip.active || dv.active) typeDirty = true; else redrawPages(); }
      if (DEBUG.indexOf('layout') >= 0 && pagerOn()) setTimeout(runLayoutDebug, 400);
    });
  }
  function runLayoutDebug() {
    const res = layoutAudit(); window.__bioLayoutAudit = res;
    if (!res.profiles.phone.lessons.length) return;   /* لم يصل محتوى بعد: يُعاد التدقيق عند content:ready */
    /* تقرير JSON واحد؛ وعند أي مخالفة يُطبع FAIL */
    console.info('[layout] ' + (res.ok ? 'PASS' : 'FAIL') + ' ' + JSON.stringify(res));
  }
  /* الخط العربي: لا نعتمد على رسم أولي بخط بديل — نعيد رسم كل خامات النص حين يكتمل تحميل الخط */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => {
    if (destroyed) return;
    if (flip.active) { themeDirty = true; return; }
    redrawPages();
    if (state.model) { const k = state.modelKey; state.modelList = state.modelList.slice(); showModel(k); }
  });

  /* ---------------------------------------------------------------
   * حلقة الرسم
   * ------------------------------------------------------------- */
  let bgSys = null;
  const clock = new THREE.Clock(); let rotV = 0, raf = 0, destroyed = false, coveredFor = 0, portalEl = null, introDone = false, introAge = 99, calmK = 1;
  let sceneBusy = true, refitAcc = 0, idleFrames = 0, lastBookMode = '', coverPurged = false;
  const drawMain = () => { if (bgSys) bgSys.render(); else renderer.render(scene, camera); };
  /* الأداء: لا رسم أثناء تغطية البوابة الرئيسية للمسرح بالكامل */
  function stageCovered() {
    if (!portalEl || !portalEl.isConnected) portalEl = document.getElementById('bio-portal-root');
    return !!(portalEl && !portalEl.classList.contains('is-hidden'));
  }
  /* الأداء: إيقاف حلقة الرسم كلياً عند إخفاء التبويب واستئنافها عند العودة */
  function onVisibility() {
    if (destroyed) return;
    if (document.hidden) { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    else if (!raf) { clock.getDelta(); raf = requestAnimationFrame(frame); }
  }
  document.addEventListener('visibilitychange', onVisibility);
  function frame() {
    if (destroyed) return;
    if (document.hidden) { raf = 0; return; }
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (stageCovered()) { coveredFor += dt; if (coveredFor > 0.6) { if (!coverPurged) { coverPurged = true; prefetchJobs = []; texCache.purge(); } return; } } else { coveredFor = 0; coverPurged = false; }
    /* المساحة الحرة قد تتغير دون تغيير المقاس (تصغير اللوحة/إخفاؤها/وضع العرض): فحص خفيف ~٣ مرات في الثانية */
    refitAcc += dt; if (refitAcc > 0.33) { refitAcc = 0; refit(false); }
    /* الرسم عند الطلب: فقط حين تكون «خلفية الفصل الحية» متوقفة (أو غير متاحة) والمشهد ساكن منذ ١٫٥ ث.
       مع الخلفية الحية مفعّلة والتبويب ظاهر تستمر الحلقة دائماً كي لا تتجمد الخلفية. */
    const liveBg = bgSys ? !!(bgSys.liveWanted && bgSys.liveWanted()) : bgSys === null;
    if (!liveBg && !sceneBusy && performance.now() - lastPoke > 1500 && introDone) { idleFrames++; return; }
    /* دخول سينمائي عند أول ظهور للكتاب: الكاميرا تهبط وتقترب بنعومة إلى زاوية القراءة */
    if (!introDone && !coveredFor) { introDone = true; startWaiting(); if (!reduceMotion) { view.dist = view.tDist * 1.1; view.el = Math.min(EL_MAX, view.tEl + 0.08); introAge = 0; } }
    if (introAge < 9) introAge += dt;
    state.clock += dt; const t = state.clock;
    if (!ptrs.size && (Math.abs(view.vAz) > 1e-3 || Math.abs(view.vEl) > 1e-3)) {
      const fr = Math.exp(-dt * 6.5);
      view.tAz = clamp(view.tAz + view.vAz * dt * 0.6, -AZ_MAX, AZ_MAX); view.tEl = clamp(view.tEl + view.vEl * dt * 0.6, EL_MIN, EL_MAX);
      view.vAz *= fr; view.vEl *= fr;
    }
    const k = 1 - Math.exp(-dt * (introAge < 2 ? 2.4 : 8.5));
    view.az += (view.tAz - view.az) * k; view.el += (view.tEl - view.el) * k; view.dist += (view.tDist - view.dist) * k;
    const kf = 1 - Math.exp(-dt * 5);
    view.fit += (view.fitT - view.fit) * kf; view.offX += (view.tOffX - view.offX) * kf; view.offY += (view.tOffY - view.offY) * kf;
    look.lerp(lookT, kf);
    /* إزاحة مركز الإسقاط لتوسيط الكتاب في المساحة الحرة (بين الأشرطة واللوحة) */
    if (Math.abs(view.offX - view.setX) > 0.05 || Math.abs(view.offY - view.setY) > 0.05 || !(view.setX === view.setX)) {
      view.setX = view.offX; view.setY = view.offY;
      const w = Math.max(root.clientWidth, 2), h = Math.max(root.clientHeight, 2);
      camera.setViewOffset(w, h, view.offX, view.offY, w, h); camera.updateProjectionMatrix();
    }
    const pk = 1 - Math.exp(-dt * 2.6), drag = ptrs.size > 0;
    par.x += ((drag ? 0 : par.tx) - par.x) * pk; par.y += ((drag ? 0 : par.ty) - par.y) * pk;
    /* في وضعية القراءة (كتاب مفتوح ساكن) يكاد التمايل يختفي حتى لا «تسبح» الحروف تحت العين */
    calmK += ((bk.mode === 'open' ? 0.18 : 1) - calmK) * (1 - Math.exp(-dt * 2)); const calm = calmK;
    const d = view.dist * view.fit, sway = reduceMotion ? 0 : Math.sin(t * 0.35) * 0.018 * calm;
    const caz = view.az + sway + par.x * 0.04 * calm, cel = clamp(view.el - par.y * 0.025 * calm, EL_MIN - 0.06, EL_MAX + 0.06);
    camera.position.set(look.x + d * Math.sin(caz) * Math.cos(cel), look.y + d * Math.sin(cel), look.z + d * Math.cos(caz) * Math.cos(cel));
    camera.lookAt(look);

    updateBook(dt);
    const bob = reduceMotion ? 0 : Math.sin(t * 0.9) * calm, en = 1 - bk.enter;
    book.position.set(bk.shift * W / 2, bob * 0.045 + 0.08 + en * 0.25 - bk.bounce + bk.hover * 0.07, en * -0.6);
    book.rotation.y = en * 0.314 - bk.hover * 0.035; book.scale.setScalar(0.94 + 0.06 * bk.enter);
    /* تمايل خفيف جداً + ميلان بسيط يتفاعل مع اندفاع الورقة أثناء التقليب */
    const flipPush = flip.active ? flip.dir * Math.sin(PI * clamp(flip.t, 0, 1)) * 0.006 : 0;
    book.rotation.z += ((reduceMotion ? 0 : Math.sin(t * 0.55) * 0.0035 * calm) + flipPush - book.rotation.z) * (1 - Math.exp(-dt * 6));
    book.rotation.x = reduceMotion ? 0 : Math.sin(t * 0.42 + 1.3) * 0.0025 * calm;
    shadow.scale.set(1.06 * (1 - bob * 0.015), 0.76 * (1 - bob * 0.015), 1);
    contact.scale.set((1 + bob * 0.03) * lerp(0.53, 1, 1 - bk.shift), 1 + bob * 0.03, 1); contact.position.z = book.position.z; contact.material.opacity = contactBase * (1 - bob * 0.18) * (0.35 + 0.65 * bk.enter);
    updateFlip(dt); updatePeek(dt); updateFlipShadow();
    const dvBusy = updateDivider(dt);
    syncFocusBtn();
    if (bk.mode !== lastBookMode) { lastBookMode = bk.mode; emit('book:state', { mode: bk.mode === 'drag' || bk.mode === 'settle' ? 'open' : bk.mode, page: curPage }); }

    if (spineDirty) updateSpine();
    holoBase.position.y = hL + prof(W * MODEL_D) + 0.004;
    const dvHide = dv.active || dv.out || dv.left;
    const flipMask = (rif.t >= 0 || dvHide) ? 1 : flip.active ? Math.sin(PI * clamp(flip.t, 0, 1)) : (peek.active ? clamp(peek.p * 2.2, 0, 1) : 0);
    const hs = lerp(holo.scale.x, dvHide ? 0 : (1 - flipMask * 0.92) * (0.9 + 0.1 * bk.model), 1 - Math.exp(-dt * 14)), mk = bk.model;
    holo.scale.setScalar(hs); holo.position.y = (1 - mk) * 0.04;
    holo.visible = mk > 0.02 && hs > 0.05;
    blobMat.opacity = state.model ? blobBase * blobK * mk * clamp((hs - 0.1) / 0.9, 0, 1) * (1 - insp.k) : 0;

    /* وضع الفحص: يخرج تلقائياً إن أُغلق الكتاب أو غُطّي المسرح */
    if (insp.on && (coveredFor || (bk.mode !== 'open' && bk.mode !== 'drag'))) insp.exit(true);
    const inspBusy = insp.update(dt);
    /* الدوران التلقائي يتوقف مؤقتاً أثناء السحب ثم يستأنف بتسارع ناعم، ويتوقف فوراً عند إطفائه (ومعطّل أثناء الفحص) */
    if (!state.rotate || insp.on) rotV = 0; else rotV += ((ptrs.size ? 0 : 0.52) - rotV) * (1 - Math.exp(-dt * (ptrs.size ? 14 : 2.2)));
    if (state.model && rotV > 1e-4) pivot.rotation.y += dt * rotV;
    const modelBusy = updateModel(dt);
    /* خلفية الفصل الحية: bgScene أولاً ثم clearDepth ثم المشهد الرئيسي (js/background/BackgroundSystem.js) */
    if (bgSys === null && window.BioBackground) bgSys = window.BioBackground.attach({ renderer, scene, camera, book, BK, target, defaultEl: D0.el }) || false;
    insp.render(drawMain);
    const labVis = insp.on ? (insp.active && insp.k > 0.9) : (holo.visible && bk.model > 0.9 && flipMask < 0.05 && hs > 0.9 && !coveredFor && bk.mode === 'open');
    updateCallouts(labVis, dt);
    /* هل ما زال شيء يتحرك؟ (لقرار الرسم عند الطلب في الإطار القادم) */
    sceneBusy = !!(dvBusy || inspBusy || modelBusy || rotV > 1e-4 || flip.active || peek.active || rif.t >= 0 || ptrs.size || introAge < 3 ||
      (bk.mode !== 'open' && bk.mode !== 'waiting') || Math.abs(view.az - view.tAz) + Math.abs(view.el - view.tEl) + Math.abs(view.dist - view.tDist) > 1e-4 ||
      Math.abs(view.fit - view.fitT) > 1e-4 || Math.abs(view.offX - view.tOffX) + Math.abs(view.offY - view.tOffY) > 0.05 || Math.abs(view.vAz) + Math.abs(view.vEl) > 1e-3 || Math.abs(bk.hover - bk.hoverT) > 1e-3);
  }

  /* ---------------------------------------------------------------
   * وضع الفحص (js/book3d/inspection-mode.js)
   * ------------------------------------------------------------- */
  insp = window.BioInspection ? window.BioInspection.create({
    camera: camera, renderer: renderer, scene: scene, root: root, pivot: pivot, look: look, font: FONT, reduceMotion: reduceMotion,
    lights: { hemi: hemi, key: key, fill: fill, rim: rim },
    getModel: () => state.model, getExplode: () => state.model && state.model.ex,
    modelRadius: () => { const m = state.model; if (!m) return 1; if (m.root.userData.focusRadius) return m.root.userData.focusRadius * m.fit.scale.x; return (m.ex ? m.ex.radius() : m.size.length() / 2) * m.fit.scale.x; },
    modelCenter: out => { const m = state.model; if (!m) return out.set(0, 0, 0); const fc = m.root.userData.focusCenter; if (fc) { out.copy(fc); return out.multiplyScalar(m.fit.scale.x); } if (m.ex) m.ex.center(out); else m.restBox.getCenter(out); return out.add(m.root.position).multiplyScalar(m.fit.scale.x); },
    freeRect: () => freeRect, labelsOn: () => labelsOn, poke: poke,
    /* مساحة تُحجز على كل جانب لعمود البطاقات الخارجية حتى لا يزاحمها المجسم في الشاشات الضيقة */
    labelReserve: () => { const m = state.model; if (!labelsOn || !m || m.reg.labelMode !== 'leader' || !callouts.length) return 0; let aw = 0; callouts.forEach(c => { aw += c.w || 96; }); return aw / callouts.length + 34; },
    actions: { explode: () => setExplode(), labels: () => setLabels() },
    onChange: on => {
      state.inspect = on;
      if (!on && state.explode) { state.explode = false; if (state.model && state.model.ex) state.model.ex.set(false); }
      callouts.forEach(c => { c.w = 0; c.dx = NaN; }); coSplit = null;
      emitState(); poke();
    },
    onExited: () => { poke(); },
    onPartTap: obj => { const o = partOf(obj); if (o) { const k = o.userData.key; setActivePart(state.activePart === k ? 'all' : k); emit('model:part-click', { key: k, activePart: state.activePart }); } }
  }) : { on: false, active: false, k: 0, animating: () => false, enter() { }, exit() { }, update: () => false, render: f => f(), syncHud() { }, down: () => false, move: () => false, up: () => false, wheel: () => false, dispose() { } };

  /* عدّاد الذاكرة للتطوير ?debug=mem: خامات/هندسات الـ GPU ونافذة الصفحات */
  let memEl = null, memTimer = 0;
  if (DEBUG.indexOf('mem') >= 0) {
    memEl = document.createElement('div');
    memEl.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:9999;padding:6px 10px;border-radius:8px;background:rgba(0,0,0,0.72);color:#9fe8c4;font:12px/1.5 ui-monospace,Menlo,Consolas,monospace;direction:ltr;pointer-events:none;white-space:pre';
    document.body.appendChild(memEl);
    memTimer = setInterval(() => { const m = renderer.info.memory, d = lastPageData; memEl.textContent = 'textures ' + m.textures + '  geometries ' + m.geometries + '\npage cache ' + texCache.size() + '/' + texCache.cap + '  TS ' + TS.toFixed(2) + '  RES ' + RES + (d && d.pager ? '\nleaf ' + (d.leaf + 1) + '/' + d.leaves + '  page ' + d.pageNo + '/' + d.total : ''); }, 500);
  }
  resize();
  frame();
  window.BioStage3D.destroy = function () {
    destroyed = true; cancelAnimationFrame(raf); clearTimeout(fadeT); if (typeTimer) clearTimeout(typeTimer); insp.dispose(); if (hint.parentNode) hint.parentNode.removeChild(hint); clearCallouts(); if (coLayer.parentNode) coLayer.parentNode.removeChild(coLayer); if (focusBtn.parentNode) focusBtn.parentNode.removeChild(focusBtn); document.removeEventListener('visibilitychange', onVisibility); offs.forEach(f => { try { f(); } catch (_) { } });
    if (ro) ro.disconnect(); window.removeEventListener('resize', resize);
    root.removeEventListener('pointermove', onRootMove); root.removeEventListener('pointerleave', onRootLeave);
    if (themeObs) themeObs.disconnect(); sfxDetach(); if (peek.timer) clearTimeout(peek.timer);
    if (sfx.ctx && sfx.ctx.close) { try { sfx.ctx.close(); } catch (_) { } }
    disposeModel(state.model);
    texCache.purge(true); if (memEl && memEl.parentNode) { clearInterval(memTimer); memEl.parentNode.removeChild(memEl); }
    /* منع تسرّب الذاكرة: إتلاف كل الهندسات والخامات والخرائط في المشهد */
    const seen = new Set();
    scene.traverse(o => { if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (seen.has(m)) return; seen.add(m);
        ['map', 'emissiveMap', 'bumpMap', 'roughnessMap', 'metalnessMap', 'normalMap', 'alphaMap'].forEach(k => { if (m[k] && !seen.has(m[k])) { seen.add(m[k]); m[k].dispose(); } }); m.dispose(); }); });
    [rightTex, leftTex, sheetBackTex, bgTex].forEach(t => { if (t && !seen.has(t)) t.dispose(); });
    envRT.dispose(); headbands.forEach(m => m.geometry.dispose());
    renderer.dispose(); if (dom.parentNode) dom.parentNode.removeChild(dom);
  };
  window.BioStage3D.state = state;
  /* لوحدات العرض الإضافية (js/book3d/model-views.js): الرسم عند الطلب والقص بمستويات */
  window.BioStage3D.renderer = renderer;
  window.BioStage3D.poke = poke;
  window.BioStage3D.isReducedMotion = () => reduceMotion;
  window.BioStage3D.inspect = { enter: () => insp.enter(), exit: () => insp.exit(), isOn: () => insp.on };
  window.BioStage3D.book = { close: closeBook, open: () => { if (bk.mode === 'waiting') startOpening(); }, mode: () => bk.mode };
  /* قياسات للتحقق (حجم المتن الظاهر بالبكسل، الميل، دقة الخامة، عدادات GPU) */
  window.BioStage3D.metrics = () => Object.assign({}, metrics, { geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, calls: renderer.info.render.calls, idleFrames: idleFrames, labels: callouts.length, labelMode: state.model ? state.model.reg.labelMode : '',
    pageCache: texCache.size(), pageCacheCap: texCache.cap, pager: lastPageData && lastPageData.pager ? { lesson: lastPageData.lessonId, leaf: lastPageData.leaf, leaves: lastPageData.leaves, pageNo: lastPageData.pageNo, total: lastPageData.total } : null });
  window.BioStage3D.layoutAudit = () => layoutAudit();
  window.BioStage3D.debug = { callouts: () => callouts.map(c => ({ key: c.key, sx: c.sx, sy: c.sy, x: c.dx, y: c.dy, w: c.w, h: c.h, side: c.side, occ: c.occ })), split: () => coSplit, freeRect: () => freeRect, dv: () => ({ active: dv.active, phase: dv.phase, left: dv.left }), flip: () => flip.active };
  window.BioStage3D.sound = { setMuted: setMuted, toggleMute: () => setMuted(!sfx.muted), isMuted: () => sfx.muted };
}

})();
