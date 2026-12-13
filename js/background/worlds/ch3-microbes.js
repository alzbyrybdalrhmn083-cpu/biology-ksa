/* ==========================================================================
 * الفصل 3 — الفيروسات والبكتيريا: حقل مجهري حي في الطبقتين الوسطى والبعيدة.
 * عصيات (CPU: جري وتقلّب مع انجذاب كيميائي لتدرّج المغذيات) + مكوّرات (حركة
 * تحليلية) + عاثيات (CPU: بحث عن أقرب بكتيريا + تباعد، "ترسو" 2 ث ثم تبتعد بهدوء)
 * + جسيمات مغذيات.
 * الوكلاء على المعالج ≤ 200 (160 عصية + 24 عاثية)، خطوة ثابتة 30Hz، شبكة مكانية
 * بلا تخصيص ذاكرة، ويُرفع المخزن فقط عند الحركة. 4 استدعاءات رسم.
 * ========================================================================== */
import { ChapterEnvironment, ASPECT_NOMINAL } from '../ChapterEnvironment.js';
const THREE = window.THREE;

/* دمج هندسات بسيط (موضع + عمودي + سمات إضافية ثابتة) */
function merge(parts) {
  parts.forEach(p => { if (p.g.index) { const ni = p.g.toNonIndexed(); p.g.dispose(); p.g = ni; } });
  let n = 0; parts.forEach(p => { n += p.g.attributes.position.count; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), tail = new Float32Array(n), side = new Float32Array(n);
  let o = 0;
  parts.forEach(p => {
    const g = p.g;
    if (p.m) g.applyMatrix4(p.m);
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
    if (p.tail) { tail.set(p.tail, o); side.set(p.side, o); }
    o += c;
    g.dispose();
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('aTail', new THREE.BufferAttribute(tail, 1)); g.setAttribute('aSideT', new THREE.BufferAttribute(side, 1));
  return g;
}
function capsule(radius, half, ws, hs) {
  const g = new THREE.SphereGeometry(radius, ws, hs);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + (p.getY(i) >= 0 ? half : -half));
  return g;
}
/* شريط ذيل رفيع (سوط) يمتد من نهاية الجسم */
function tailStrip(y0, len, w, seg) {
  const pos = [], nor = [], t = [], s = [];
  for (let i = 0; i < seg; i++) {
    const a = i / seg, b = (i + 1) / seg;
    const q = [[a, -1], [a, 1], [b, -1], [a, 1], [b, 1], [b, -1]];
    q.forEach(([u, sd]) => { pos.push(sd * w * (1 - u * 0.7), y0 - u * len, 0); nor.push(0, 0, 1); t.push(u); s.push(sd); });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return { g, tail: t, side: s };
}

const AGENT_VERT = /* glsl */`
  attribute vec3 aPos; attribute vec2 aDir; attribute float aSeed;
  attribute float aTail; attribute float aSideT;
  uniform float uScale;
  varying float vFr; varying float vTail; varying float vSeed;
  void main(){
    vec3 lp = position * uScale;
    if (aTail > 0.0) lp.x += sin(aTail * 11.0 - uTime * 7.0 + aSeed * 30.0) * 0.06 * uScale * aTail;
    vec2 d = normalize(aDir + vec2(1e-5));
    /* المحور المحلي +y يتجه مع الحركة (العاثية تقلبه ليتقدّم ذيلها) */
    vec2 xy = vec2(lp.x * d.y + lp.y * d.x, -lp.x * d.x + lp.y * d.y);
    vec3 nr = vec3(normal.x * d.y + normal.y * d.x, -normal.x * d.x + normal.y * d.y, normal.z);
    vec4 mv = modelViewMatrix * vec4(aPos + vec3(xy, lp.z), 1.0);
    vFr = 1.0 - abs(dot(normalize(normalMatrix * nr), normalize(-mv.xyz)));
    vTail = aTail; vSeed = aSeed;
    gl_Position = bgProjectMV(mv);
  }`;

export default class MicrobeWorld extends ChapterEnvironment {
  constructor() { super(3); }
  build() {
    const r = this.rand;
    this.color('bac', '#A6F05A', '#3F8F1F'); this.alpha('bac', 0.6, 0.35);
    this.color('coc', '#E9F27A', '#6C8F1F'); this.alpha('coc', 0.5, 0.28);
    this.color('phage', '#FF8A7A', '#C2453A'); this.alpha('phage', 0.7, 0.30);
    this.color('nut', '#CFFFE0', '#3F8F1F'); this.alpha('nut', 0.55, 0.2);

    /* مصادر المغذيات (تدرّج كيميائي) بإحداثيات شاشة معيارية */
    this.src = new Float32Array([-0.82, 0.62, 0.84, -0.55, 0.78, 0.78]);

    /* ---------- العصيات (وكلاء CPU) ---------- */
    const NB = this.NB = this.n(160, 70);
    this.bx = new Float32Array(NB); this.by = new Float32Array(NB); this.bz = new Float32Array(NB);
    this.bth = new Float32Array(NB); this.brun = new Float32Array(NB); this.bc = new Float32Array(NB);
    for (let i = 0; i < NB; i++) { this._spawn(i, true); }
    const bodyG = capsule(0.09, 0.16, 10, 8);
    const ts = tailStrip(-0.25, 0.42, 0.012, 10);
    const bacG = merge([{ g: bodyG, tail: new Float32Array(bodyG.index ? bodyG.index.count : bodyG.attributes.position.count), side: new Float32Array(0) }, { g: ts.g, tail: ts.tail, side: ts.side }]);
    this.bPos = new THREE.InstancedBufferAttribute(new Float32Array(NB * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.bDir = new THREE.InstancedBufferAttribute(new Float32Array(NB * 2), 2).setUsage(THREE.DynamicDrawUsage);
    bacG.setAttribute('aPos', this.bPos); bacG.setAttribute('aDir', this.bDir);
    this.instAttrs(bacG, NB, { aSeed: [1, (i, o) => { o[0] = r(); }] });
    const bacMat = this.mat({
      uniforms: { uScale: { value: 1.0 } }, vertex: AGENT_VERT,
      fragment: /* glsl */`
        uniform vec3 uC_bac; uniform float uA_bac; varying float vFr; varying float vTail; varying float vSeed;
        void main(){
          float body = vTail > 0.0 ? 0.45 * (1.0 - vTail) : 0.3 + 0.7 * pow(vFr, 1.4);
          gl_FragColor = bgOut(uC_bac * (0.85 + 0.3 * vSeed), uA_bac * body);
        }`
    });
    this.add(this.counted(this.instanced(bacG, bacMat, NB), NB), 'frame', -760);

    /* ---------- المكوّرات (حركة تحليلية) ---------- */
    const NC = this.n(80, 30);
    const cocG = new THREE.IcosahedronGeometry(0.1, 2);
    this.instAttrs(cocG, NC, {
      aBase: [3, (i, o) => { const z = -6 - r() * 16, X = (r() < 0.5 ? -1 : 1) * (0.55 + r() * 0.45), Y = (r() - 0.5) * 1.9; const v = this.screen(X, Y, z); o[0] = v.x; o[1] = v.y; o[2] = v.z; }],
      aSeed: [1, (i, o) => { o[0] = r(); }]
    });
    const cocMat = this.mat({
      vertex: /* glsl */`
        attribute vec3 aBase; attribute float aSeed; varying float vFr;
        void main(){
          vec3 q = vec3(aSeed * 17.0, aSeed * 5.0, uTime * 0.03);
          vec3 c = aBase + vec3(snoise(q), snoise(q + 4.1), 0.0) * 1.2;
          /* ثنائيات المكوّرات: نسخة مزاحة قليلاً لبعضها */
          vec3 off = step(0.6, aSeed) * vec3(0.17, 0.0, 0.0);
          vec4 mv = modelViewMatrix * vec4(c + position * (0.8 + 0.5 * aSeed) + off * 0.0, 1.0);
          mv = bgRepel(mv, 1.0);
          vFr = 1.0 - abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
          gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_coc; uniform float uA_coc; varying float vFr;
        void main(){ gl_FragColor = bgOut(uC_coc, uA_coc * (0.3 + 0.7 * pow(vFr, 1.3))); }`
    });
    this.add(this.counted(this.instanced(cocG, cocMat, NC), NC), 'frame', -765);

    /* ---------- العاثيات (وكلاء CPU) ---------- */
    const NP = this.NP = this.n(24, 10);
    this.px = new Float32Array(NP); this.py = new Float32Array(NP); this.pz = new Float32Array(NP);
    this.pvx = new Float32Array(NP); this.pvy = new Float32Array(NP);
    this.pdock = new Float32Array(NP); this.pcool = new Float32Array(NP); this.ptgt = new Int16Array(NP);
    for (let i = 0; i < NP; i++) {
      this.px[i] = (r() < 0.5 ? -1 : 1) * (0.6 + r() * 0.4); this.py[i] = (r() - 0.5) * 1.8; this.pz[i] = -8 - r() * 12;
      this.pcool[i] = r() * 4; this.ptgt[i] = -1;
    }
    const parts = [];
    parts.push({ g: new THREE.IcosahedronGeometry(0.17, 0), m: new THREE.Matrix4().makeTranslation(0, 0.34, 0) });
    parts.push({ g: new THREE.CylinderGeometry(0.035, 0.035, 0.3, 6, 1, true), m: new THREE.Matrix4().makeTranslation(0, 0.05, 0) });
    parts.push({ g: new THREE.CylinderGeometry(0.07, 0.07, 0.03, 6), m: new THREE.Matrix4().makeTranslation(0, -0.1, 0) });
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * Math.PI * 2, m = new THREE.Matrix4();
      m.makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(0.09, -0.19, 0)).multiply(new THREE.Matrix4().makeRotationZ(0.75));
      parts.push({ g: new THREE.CylinderGeometry(0.008, 0.008, 0.22, 3, 1, true), m });
    }
    const phG = merge(parts);
    this.pPos = new THREE.InstancedBufferAttribute(new Float32Array(NP * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.pDir = new THREE.InstancedBufferAttribute(new Float32Array(NP * 2), 2).setUsage(THREE.DynamicDrawUsage);
    phG.setAttribute('aPos', this.pPos); phG.setAttribute('aDir', this.pDir);
    this.instAttrs(phG, NP, { aSeed: [1, (i, o) => { o[0] = r(); }] });
    const phMat = this.mat({
      uniforms: { uScale: { value: 1.25 } }, vertex: AGENT_VERT,
      fragment: /* glsl */`
        uniform vec3 uC_phage; uniform float uA_phage; varying float vFr;
        void main(){ gl_FragColor = bgOut(uC_phage, uA_phage * (0.35 + 0.65 * pow(vFr, 1.2))); }`
    });
    this.add(this.counted(this.instanced(phG, phMat, NP), NP), 'frame', -755);

    /* ---------- المغذيات ---------- */
    const NN = this.n(1200, 500), src = this.src;
    const ng = this.points(NN, {
      aBase: [3, (i, o) => {
        const s = (i % 3) * 2, near = r() < 0.65, z = -5 - r() * 20;
        const X = near ? src[s] + (r() + r() + r() - 1.5) * 0.4 : (r() - 0.5) * 2.2, Y = near ? src[s + 1] + (r() + r() + r() - 1.5) * 0.35 : (r() - 0.5) * 2.1;
        const v = this.screen(X, Y, z); o[0] = v.x; o[1] = v.y; o[2] = v.z;
      }],
      aSeed: [1, (i, o) => { o[0] = r(); }]
    });
    const nutMat = this.mat({
      vertex: /* glsl */`
        attribute vec3 aBase; attribute float aSeed; varying float vA;
        void main(){
          vec3 q = vec3(aBase.xy * 0.2, uTime * 0.02 + aSeed * 9.0);
          vec3 p = aBase + vec3(snoise(q), snoise(q + 3.3), 0.0) * 0.5;
          vA = 0.55 + 0.45 * sin(uTime * 0.5 + aSeed * 50.0);
          gl_Position = bgProject(p);
          gl_PointSize = bgPointSize(0.07 + 0.05 * aSeed);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_nut; uniform float uA_nut; varying float vA;
        void main(){ gl_FragColor = bgSprite(uC_nut, uA_nut * vA); }`
    });
    this.add(this.counted(new THREE.Points(ng, nutMat), NN), 'frame', -790);

    /* شبكة مكانية (مسبقة الحجز) لأقرب بكتيريا */
    this.GW = 8; this.GH = 6;
    this.cellStart = new Int16Array(this.GW * this.GH + 1); this.cellItems = new Int16Array(NB); this.cellOf = new Int16Array(NB);
    this.acc = 0;
    this._writeAll();
  }

  _spawn(i, init) {
    const r = this.rand;
    this.bx[i] = (r() < 0.5 ? -1 : 1) * (0.58 + r() * 0.45); this.by[i] = (r() - 0.5) * 1.9;
    this.bz[i] = -5 - r() * 16; this.bth[i] = r() * Math.PI * 2; this.brun[i] = r() * 3; this.bc[i] = 0;
  }
  _conc(x, y) {
    const s = this.src; let c = 0;
    for (let k = 0; k < 6; k += 2) { const dx = x - s[k], dy = y - s[k + 1]; c += Math.exp(-(dx * dx + dy * dy) / 0.25); }
    return c;
  }
  /* تنافر من أسطوانة الكتاب (مستطيل الكتاب على الشاشة) — يعيد قوة جانبية */
  _repel(x, y, out) {
    const sr = this.shared.uSafeRect.value;
    const cx = (sr.x + sr.z) * 0.5, cy = (sr.y + sr.w) * 0.5, hx = Math.max(0.05, (sr.z - sr.x) * 0.5) * 1.15, hy = Math.max(0.05, (sr.w - sr.y) * 0.5) * 1.15;
    const qx = (x - cx) / hx, qy = (y - cy) / hy, d = Math.sqrt(qx * qx + qy * qy);
    if (d >= 1.1) { out[0] = 0; out[1] = 0; return; }
    const k = (1.1 - d) * 1.6 / Math.max(d, 0.05);
    out[0] = qx * k; out[1] = qy * k;
  }

  tick(dt) {
    if (dt <= 0) return;
    this.acc += dt;
    const step = 1 / 30;
    let n = 0;
    while (this.acc >= step && n < 3) { this._step(step); this.acc -= step; n++; }
    if (this.acc > step) this.acc = 0;
    if (n) this._writeAll();
  }
  _step(h) {
    const r = this.rand, NB = this.NB, f = this._f || (this._f = new Float32Array(2));
    const A = ASPECT_NOMINAL;
    for (let i = 0; i < NB; i++) {
      const hz = this.hh(this.bz[i]) * A, v = 0.08 / hz;
      const c = this._conc(this.bx[i], this.by[i]);
      this.brun[i] -= h * (c >= this.bc[i] ? 0.45 : 1.6); // جري أطول عند صعود التدرّج
      this.bc[i] = c;
      if (this.brun[i] <= 0) { this.bth[i] += (r() - 0.5) * 2.4; this.brun[i] = 0.8 + r() * 2.6; }
      this._repel(this.bx[i], this.by[i], f);
      let vx = Math.cos(this.bth[i]) * v + f[0] * v, vy = Math.sin(this.bth[i]) * v + f[1] * v;
      if (f[0] || f[1]) this.bth[i] = Math.atan2(vy, vx);
      /* حدود ناعمة */
      if (this.bx[i] > 1.15) this.bth[i] = Math.PI - 0.3; else if (this.bx[i] < -1.15) this.bth[i] = 0.3;
      if (this.by[i] > 1.1) this.bth[i] = -Math.PI / 2; else if (this.by[i] < -1.1) this.bth[i] = Math.PI / 2;
      this.bx[i] += vx * h; this.by[i] += vy * h * A;
    }
    /* شبكة مكانية: عدّ ثم ترتيب (بلا تخصيص) */
    const GW = this.GW, GH = this.GH, cs = this.cellStart; cs.fill(0);
    for (let i = 0; i < NB; i++) {
      const gx = Math.min(GW - 1, Math.max(0, ((this.bx[i] + 1.2) / 2.4 * GW) | 0)), gy = Math.min(GH - 1, Math.max(0, ((this.by[i] + 1.2) / 2.4 * GH) | 0));
      const c = gy * GW + gx; this.cellOf[i] = c; cs[c + 1]++;
    }
    for (let c = 0; c < GW * GH; c++) cs[c + 1] += cs[c];
    const fill = this._fill || (this._fill = new Int16Array(GW * GH));
    fill.fill(0);
    for (let i = 0; i < NB; i++) { const c = this.cellOf[i]; this.cellItems[cs[c] + fill[c]++] = i; }

    /* العاثيات: بحث + تباعد + حد للدوران، سرعة قصوى 0.15 وحدة/ث */
    for (let j = 0; j < this.NP; j++) {
      const hz = this.hh(this.pz[j]) * A, vmax = 0.15 / hz;
      if (this.pdock[j] > 0) { // راسية: تنجرف مع الهدف
        this.pdock[j] -= h; const t = this.ptgt[j];
        if (t >= 0) { this.px[j] += (this.bx[t] - this.px[j]) * 0.08; this.py[j] += (this.by[t] + 0.02 - this.py[j]) * 0.08; }
        if (this.pdock[j] <= 0) { this.pcool[j] = 6; this.ptgt[j] = -1; this.pvx[j] = (r() - 0.5) * vmax; this.pvy[j] = vmax * 0.6; }
        continue;
      }
      let ax = 0, ay = 0;
      if (this.pcool[j] > 0) this.pcool[j] -= h;
      else {
        let best = -1, bd = 1e9;
        const gx = Math.min(GW - 1, Math.max(0, ((this.px[j] + 1.2) / 2.4 * GW) | 0)), gy = Math.min(GH - 1, Math.max(0, ((this.py[j] + 1.2) / 2.4 * GH) | 0));
        for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
          const cx = gx + ox, cy = gy + oy; if (cx < 0 || cy < 0 || cx >= GW || cy >= GH) continue;
          const c = cy * GW + cx;
          for (let k = cs[c]; k < cs[c + 1]; k++) { const i = this.cellItems[k], dx = this.bx[i] - this.px[j], dy = this.by[i] - this.py[j], d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } }
        }
        if (best >= 0) {
          const dx = this.bx[best] - this.px[j], dy = this.by[best] - this.py[j], d = Math.sqrt(bd) + 1e-4;
          ax += dx / d * vmax * 0.8; ay += dy / d * vmax * 0.8;
          this.pz[j] += (this.bz[best] - this.pz[j]) * 0.01;
          if (d < 0.035) { this.pdock[j] = 2; this.ptgt[j] = best; }
        }
      }
      for (let k = 0; k < this.NP; k++) { if (k === j) continue; const dx = this.px[j] - this.px[k], dy = this.py[j] - this.py[k], d2 = dx * dx + dy * dy; if (d2 < 0.01) { ax += dx / (d2 + 1e-3) * vmax * 0.004; ay += dy / (d2 + 1e-3) * vmax * 0.004; } }
      this._repel(this.px[j], this.py[j], f); ax += f[0] * vmax; ay += f[1] * vmax;
      if (this.px[j] > 1.1) ax -= vmax; else if (this.px[j] < -1.1) ax += vmax;
      if (this.py[j] > 1.05) ay -= vmax; else if (this.py[j] < -1.05) ay += vmax;
      /* حد معدل الدوران: مزج ناعم للسرعة */
      this.pvx[j] += (ax - this.pvx[j]) * 0.06; this.pvy[j] += (ay - this.pvy[j]) * 0.06;
      const sp = Math.hypot(this.pvx[j], this.pvy[j]); if (sp > vmax) { this.pvx[j] *= vmax / sp; this.pvy[j] *= vmax / sp; }
      this.px[j] += this.pvx[j] * h; this.py[j] += this.pvy[j] * h * A;
    }
  }
  _writeAll() {
    const A = ASPECT_NOMINAL, bp = this.bPos.array, bd = this.bDir.array;
    for (let i = 0; i < this.NB; i++) {
      const hz = this.hh(this.bz[i]);
      bp[i * 3] = this.bx[i] * hz * A; bp[i * 3 + 1] = this.by[i] * hz; bp[i * 3 + 2] = this.bz[i];
      bd[i * 2] = Math.cos(this.bth[i]); bd[i * 2 + 1] = Math.sin(this.bth[i]);
    }
    this.bPos.needsUpdate = true; this.bDir.needsUpdate = true;
    const pp = this.pPos.array, pd = this.pDir.array;
    for (let j = 0; j < this.NP; j++) {
      const hz = this.hh(this.pz[j]);
      pp[j * 3] = this.px[j] * hz * A; pp[j * 3 + 1] = this.py[j] * hz; pp[j * 3 + 2] = this.pz[j];
      const sp = Math.hypot(this.pvx[j], this.pvy[j]);
      /* الذيل يتقدّم نحو الحركة: الاتجاه المعكوس للمحور +y */
      if (sp > 1e-5) { pd[j * 2] = -this.pvx[j] / sp; pd[j * 2 + 1] = -this.pvy[j] / sp; } else if (!pd[j * 2] && !pd[j * 2 + 1]) pd[j * 2 + 1] = 1;
    }
    this.pPos.needsUpdate = true; this.pDir.needsUpdate = true;
  }
}
