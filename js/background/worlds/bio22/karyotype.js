/* ==========================================================================
 * العالم 29 (الأحياء 2-2، الفصل 9): المخطط الكروموسومي
 * 23 زوجا من الكروموسومات المصبوغة مرتبة في صفوف من الأطول إلى الأقصر، وآخرها زوج X وY المختلفان،
 * معلقة خلف الكتاب كشريحة مجهر كهرمانية، يمر عليها ضوء بطيء فتظهر أشرطتها، وغبار خفيف يسبح أمامها.
 * 3 استدعاءات رسم: الكروموسومات (InstancedMesh)، خطوط الصفوف (شريط واحد)، الحبيبات (Points).
 * ========================================================================== */
import { ChapterEnvironment } from '../../ChapterEnvironment.js';
const THREE = window.THREE;

/* كروماتيدان في هندسة واحدة: aT = (موضع على الطول -1..1، زاوية، الجانب ±1) */
function chromatids(rows, cols) {
  const n = 2 * (rows + 1) * (cols + 1), a = new Float32Array(n * 3), idx = []; let k = 0;
  [-1, 1].forEach((side, c) => {
    const base = c * (rows + 1) * (cols + 1);
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { a[k++] = -Math.cos(i / rows * Math.PI); a[k++] = j / cols * Math.PI * 2; a[k++] = side; }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const p = base + i * (cols + 1) + j, q = p + cols + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aT', new THREE.BufferAttribute(a, 3)); g.setIndex(idx);
  return g;
}
/* الطول النسبي وموضع السنترومير (0 = الوسط، موجب = قرب القمة) لكل زوج، بترتيب المخطط */
const LEN = [1, 0.97, 0.82, 0.78, 0.75, 0.71, 0.67, 0.62, 0.59, 0.58, 0.58, 0.57, 0.5, 0.47, 0.45, 0.42, 0.4, 0.38, 0.32, 0.33, 0.25, 0.26];
const CEN = [0.0, 0.2, 0.0, 0.46, 0.45, 0.25, 0.25, 0.35, 0.3, 0.4, 0.2, 0.44, 0.7, 0.68, 0.66, 0.15, 0.4, 0.5, 0.05, 0.08, 0.55, 0.5];

export default class KaryotypeWorld extends ChapterEnvironment {
  constructor() { super(29); }
  build(ctx) {
    const r = this.rand, tall = ctx.camera.aspect < 1, rnd = k => (r() - 0.5) * 2 * k;
    this.color('a', '#D9974A', '#A9762E'); this.color('b', '#7D86D8', '#5C639F'); this.color('rim', '#FFE6BC', '#4A2F08'); this.alpha('chr', 1.0, 0.84);
    this.color('line', '#FFCE86', '#9A7434'); this.alpha('line', 0.32, 0.30);
    this.color('mote', '#FFE1AE', '#A47C3A'); this.color('mote2', '#A9B2FF', '#6A70AE'); this.alpha('mote', 0.6, 0.26);

    /* صفوف المخطط: 5 ثم 7 ثم 6 ثم 5 أزواج، وعلى الهاتف 6 صفوف من 4 */
    const Z = tall ? -21 : -23, rows = tall ? [4, 4, 4, 4, 4, 3] : [5, 7, 6, 5], S = tall ? 1.5 : 2.0, span = tall ? 0.2 : 0.98, top = tall ? 0.80 : 0.63, step = tall ? 0.325 : 0.445;
    const spots = []; let pair = 0;
    rows.forEach((n, ri) => { for (let c = 0; c < n; c++, pair++) {
      const x = (c / (n - 1) - 0.5) * 2 * span + (tall ? 0.05 : 0), y = top - step * ri;
      for (let k = 0; k < 2; k++) {
        const sex = pair === 22, L = sex ? (k ? 0.27 : 0.61) : LEN[pair], cen = sex ? (k ? 0.45 : 0.2) : CEN[pair];
        spots.push({ x: x, y: y, side: k ? 1 : -1, len: L * S, cen: cen, seed: sex ? 60 + k * 9 : pair * 2.7, hue: sex ? (k ? 1 : 0.75) : 0.5 * ((pair * 0.618) % 1) });
      }
    } });
    const NC = spots.length, geo = chromatids(this.n(44, 28), this.n(16, 10)), gap = tall ? 0.36 : 0.52;
    this.instAttrs(geo, NC, {
      aC: [4, (i, o) => { const s = spots[i], p = this.screen(s.x, s.y, Z); o[0] = p.x + s.side * gap; o[1] = p.y; o[2] = p.z; o[3] = s.len; }],
      aQ: [4, (i, o) => { const s = spots[i]; o[0] = rnd(0.07); o[1] = s.hue; o[2] = s.cen; o[3] = s.seed; }]
    });
    const wd = tall ? 0.15 : 0.215;   /* نصف قطر الكروماتيد ثابت مهما كان الطول */
    const chrMat = this.mat({
      uniforms: { uWd: { value: wd } },
      vertexHead: /* glsl */`
        uniform float uWd;
        vec2 prof(float s, vec4 q){ float d = s - q.z, w = exp(-d * d * 60.0); return vec2(0.98 - 0.42 * w, 1.0 - 0.30 * w); }`,
      vertex: /* glsl */`
        attribute vec3 aT; attribute vec4 aC; attribute vec4 aQ; varying float vN; varying float vLit; varying float vS; varying vec4 vQ; varying float vScan; varying float vL;
        void main(){
          float s = aT.x, L = aC.w, cap = clamp(uWd / L, 0.05, 0.6), over = max(0.0, abs(s) - (1.0 - cap)) / cap, cr = sqrt(max(0.0, 1.0 - over * over));
          vec2 pr = prof(s, aQ); float R = uWd * pr.y * cr, ang = aT.y;
          vec3 rd = vec3(cos(ang), 0.0, sin(ang)), n = normalize(rd * max(cr, 0.02) + vec3(0.0, sign(s) * over, 0.0));
          float bend = 0.05 * L * sin(s * 2.2 + aQ.w + 0.25 * sin(uTime * 0.11 + aQ.w));
          vec3 p = vec3(aT.z * uWd * pr.x + bend, s * L, 0.0) + rd * R;
          float a = aQ.x + 0.035 * sin(uTime * 0.09 + aQ.w * 1.3), y = 0.5 * sin(uTime * 0.05 + aC.x * 0.16 + aC.y * 0.1), ca = cos(a), sa = sin(a), cy = cos(y), sy = sin(y);
          p = vec3(cy * p.x + sy * p.z, p.y, cy * p.z - sy * p.x); n = vec3(cy * n.x + sy * n.z, n.y, cy * n.z - sy * n.x);
          p = vec3(ca * p.x - sa * p.y, sa * p.x + ca * p.y, p.z); n = vec3(ca * n.x - sa * n.y, sa * n.x + ca * n.y, n.z);
          vec3 c = aC.xyz; c.y += 0.12 * sin(uTime * 0.10 + aC.x * 0.22); c.z += 0.5 * sin(uTime * 0.06 + aC.x * 0.13 + aC.y * 0.2);
          vec4 mv = modelViewMatrix * vec4(c + p, 1.0); vec3 vn = normalize(normalMatrix * n);
          vN = clamp(dot(vn, normalize(-mv.xyz)), 0.0, 1.0); vLit = 0.5 + 0.5 * dot(vn, normalize(vec3(-0.45, 0.7, 0.55))); vS = s; vQ = aQ; vL = L;
          float w = fract(uTime / 46.0) * 2.8 - 1.4, d = (c.x + c.y * 0.35) / 13.0 - w; vScan = exp(-d * d * 14.0);
          gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_a; uniform vec3 uC_b; uniform vec3 uC_rim; uniform float uA_chr; varying float vN; varying float vLit; varying float vS; varying vec4 vQ; varying float vScan; varying float vL;
        void main(){
          float rim = pow(1.0 - vN, 2.0), edge = smoothstep(0.0, 0.18, vN), y = vS * vL;
          float band = smoothstep(-0.12, 0.28, snoise(vec3(y * 2.3, vQ.w * 3.1, 0.5)) + 0.35 * snoise(vec3(y * 6.0, vQ.w, 4.0)));
          float d = (vS - vQ.z) * vL, cen = exp(-d * d * 60.0);
          vec3 c = mix(uC_a, uC_b, clamp(vQ.y + 0.35 * (1.0 - band) * vQ.y, 0.0, 1.0)); c = mix(c, uC_rim, clamp(0.55 * rim + 0.4 * cen + 0.25 * vScan, 0.0, 1.0));
          float a = (0.16 + 0.34 * vLit * vLit + 0.36 * band + 0.30 * rim + 0.2 * cen) * (0.85 + 0.35 * vScan);
          gl_FragColor = bgOut(c, uA_chr * a * edge);
        }`
    });
    this.add(this.instanced(geo, chrMat, NC), 'frame', -800);

    /* خط رفيع تحت كل صف، تتخلله علامة تحت كل زوج */
    const NR = rows.length, lg = this.strip(this.n(120, 60), NR), P = [];
    for (let i = 0; i < 6; i++) { const y = this.screen(0, top - step * i - step * 0.47, Z); P.push(new THREE.Vector4(this.screen(span * 1.12, 0, Z).x, y.y, y.z, rows[i] || 1)); }
    const lineMat = this.mat({
      uniforms: { uP: { value: P } }, side: THREE.DoubleSide,
      vertexHead: 'uniform vec4 uP[6];',
      vertex: /* glsl */`
        attribute float aS; attribute float aSide; attribute float aId; varying float vS; varying float vSide; varying float vN; varying float vScan;
        void main(){
          int id = int(aId + 0.1); vec4 q = uP[0]; for (int k = 0; k < 6; k++) if (k == id) q = uP[k];
          float x = (aS - 0.5) * 2.0 * q.x; vS = aS; vSide = aSide; vN = q.w; float w = fract(uTime / 46.0) * 2.8 - 1.4, d = (x + q.y * 0.35) / 13.0 - w; vScan = exp(-d * d * 14.0);
          gl_Position = bgProject(vec3(x, q.y + 0.12 * sin(uTime * 0.10 + x * 0.22) + aSide * 0.11, q.z));
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_line; uniform float uA_line; varying float vS; varying float vSide; varying float vN; varying float vScan;
        void main(){
          float x = (vS - 0.5) * 2.24, f = (x / 2.0 + 0.5) * (vN - 1.0), k = abs(f - floor(f + 0.5)), tick = 1.0 - smoothstep(0.05, 0.09, k);
          float core = 1.0 - smoothstep(0.08, 0.28, abs(vSide)), wide = 1.0 - smoothstep(0.4, 1.0, abs(vSide));
          gl_FragColor = bgOut(uC_line, uA_line * (0.45 * core + 0.75 * wide * tick) * (0.6 + 0.9 * vScan) * smoothstep(0.0, 0.08, vS) * smoothstep(0.0, 0.08, 1.0 - vS));
        }`
    });
    this.add(new THREE.Mesh(lg, lineMat), 'frame', -805);

    const NM = this.n(340, 140), pg = this.points(NM, {
      aP: [3, (i, o) => { const v = this.screen(tall ? rnd(0.5) : rnd(1.15), rnd(1.15), -13 - r() * 16); o[0] = v.x; o[1] = v.y; o[2] = v.z; }],
      aR: [3, (i, o) => { o[0] = r(); o[1] = r(); o[2] = r() < 0.3 ? 1 : 0; }]
    });
    const moteMat = this.mat({
      vertex: /* glsl */`
        attribute vec3 aP; attribute vec3 aR; varying float vA; varying float vK;
        void main(){
          float f = fract(uTime / (30.0 + 20.0 * aR.x) + aR.y);
          vec3 q = vec3(aP.xy * 0.10, uTime * 0.014 + aR.x * 5.0), p = aP + vec3(snoise(q), snoise(q.yzx), 0.0) * 1.6;
          vA = sin(3.14159 * f) * (0.3 + 0.7 * aR.x); vK = aR.z;
          gl_Position = bgProject(p); gl_PointSize = bgPointSize(0.06 + 0.10 * aR.x * aR.x);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_mote; uniform vec3 uC_mote2; uniform float uA_mote; varying float vA; varying float vK;
        void main(){ gl_FragColor = bgSprite(mix(uC_mote, uC_mote2, vK), uA_mote * vA); }`
    });
    this.add(this.counted(new THREE.Points(pg, moteMat), NM), 'frame', -790);
  }
}
