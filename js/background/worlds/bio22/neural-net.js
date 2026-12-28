/* ==========================================================================
 * العالم 22 (الأحياء 2-2، الفصل 2): شبكة عصبية هادئة
 * خلايا عصبية زجاجية حول الكتاب بزوائد شجيرية متفرعة، ومحاور طويلة منحنية تصل
 * بينها، وسيالات مضيئة تنتقل ببطء على المحاور فتتوهج الخلية التي تصل إليها.
 * 3 استدعاءات رسم: الألياف (شرائط)، أجسام الخلايا (InstancedMesh)، الجسيمات (Points).
 * ========================================================================== */
import { ChapterEnvironment } from '../../ChapterEnvironment.js';
const THREE = window.THREE;

const SWAY_GLSL = /* glsl */`
vec3 sway(vec3 p){ return p + vec3(sin(uTime * 0.055 + p.y * 0.17), cos(uTime * 0.047 + p.x * 0.15), 0.0) * 0.22; }
`;

export default class NeuralNetWorld extends ChapterEnvironment {
  constructor() { super(22); }
  build(ctx) {
    const r = this.rand, V = THREE.Vector3, tall = ctx.camera.aspect < 1;
    this.color('fib', '#5E86F2', '#5B6CC4'); this.color('pulse', '#C9B4FF', '#7A3FC9'); this.alpha('fib', 0.34, 0.36); this.alpha('pulse', 0.75, 0.55);
    this.color('soma', '#6F8CFF', '#6A78CC'); this.color('rim', '#D6C8FF', '#3C3F9C'); this.alpha('soma', 0.50, 0.42);
    this.color('mote', '#A9C4FF', '#5563C0'); this.color('mote2', '#D2B0FF', '#8A4CC8'); this.alpha('mote', 0.7, 0.30);

    /* مواضع أجسام الخلايا بإحداثيات الشاشة: حول الكتاب لا خلفه */
    const spots = tall ? [
      [-0.40, 0.86, -19, 1.0], [0.36, 0.72, -23, 0.95], [-0.05, 1.02, -29, 0.8], [0.42, -0.80, -20, 1.0], [-0.34, -0.72, -24, 0.95], [0.05, -1.0, -29, 0.8]
    ] : [
      [-0.90, 0.60, -18, 1.05], [-0.98, -0.42, -21, 1.0], [-0.60, 0.98, -27, 0.85], [-0.60, -0.90, -25, 0.9], [-1.16, 0.12, -30, 0.8],
      [0.92, 0.50, -19, 1.05], [0.88, -0.56, -18, 1.0], [0.58, 0.96, -26, 0.85], [0.62, -0.98, -28, 0.85], [1.18, 0.02, -29, 0.8],
      [0.04, 1.02, -31, 0.7]
    ];
    const cells = spots.map(p => ({ c: this.screen(p[0] + (r() - 0.5) * 0.06, p[1] + (r() - 0.5) * 0.08, p[2]), s: p[3], seed: r() * 40, f: p[2] < -26 ? 0.62 : 1 }));
    const fibres = [], rnd = k => (r() - 0.5) * 2 * k;
    const add = (a, m, b, w0, w1, pulse, f, taper) => fibres.push({ a: a, m: m, b: b, w0: w0, w1: w1, pulse: pulse, f: f, taper: taper, ph: r() });

    /* الزوائد الشجيرية: جذع يتفرع إلى غصنين ثم أغصان أدق */
    const ND = this.n(7, 6), deep = this.n(3, 2);
    const grow = (from, ang, len, w, lvl, f) => {
      const a2 = ang + rnd(0.45), z = rnd(0.9), mid = new V(from.x + Math.cos(ang) * len * 0.5, from.y + Math.sin(ang) * len * 0.5, from.z + z * 0.4), end = new V(mid.x + Math.cos(a2) * len * 0.55, mid.y + Math.sin(a2) * len * 0.55, from.z + z);
      add(from, mid, end, w, lvl === deep ? 0.02 : w * 0.48, 0, f, lvl === 1 ? 1 : 0);
      if (lvl < deep) { const sp = 0.38 + r() * 0.3; grow(end, a2 + sp, len * (0.62 + r() * 0.2), w * 0.5, lvl + 1, f); grow(end, a2 - sp * (0.8 + r() * 0.5), len * (0.55 + r() * 0.25), w * 0.46, lvl + 1, f); }
    };
    cells.forEach(k => { const o = r() * 6.283; for (let i = 0; i < ND; i++) grow(k.c, o + (i + rnd(0.22)) / ND * 6.283, (1.55 + r() * 0.75) * k.s, 0.30 * k.s, 1, k.f); });

    /* المحاور: من خلية إلى جارتها على قوس يبتعد عن الوسط */
    const links = tall ? [[0, 1], [2, 0], [1, 2], [3, 4], [5, 3], [4, 5], [0, 4], [1, 3]] : [[0, 1], [2, 0], [1, 3], [4, 0], [4, 1], [5, 6], [7, 5], [6, 8], [9, 5], [9, 6], [10, 2], [7, 10]];
    links.forEach(l => {
      const A = cells[l[0]].c, B = cells[l[1]].c, m = A.clone().add(B).multiplyScalar(0.5), out = new V(m.x, m.y, 0), L = out.length() || 1;
      const push = tall && l[0] < 2 && l[1] > 2 ? (m.x < 0 ? -1 : 1) * this.hh(-22) * 0.18 : 0;
      m.addScaledVector(out, 1.1 / L * (0.6 + r())); m.x += push; m.y += rnd(0.9); m.z += rnd(1.5);
      add(A, m, B, 0.17, 0.10, 1, (cells[l[0]].f + cells[l[1]].f) / 2, 1);
      if (!this.mobile) { const m2 = m.clone(); m2.x += rnd(1.6); m2.y += rnd(1.6); add(B, m2, A, 0.09, 0.05, 1, 0.75 * (cells[l[0]].f + cells[l[1]].f) / 2, 1); }
    });

    const NF = fibres.length, SEG = this.n(26, 16), g = this.strip(SEG, NF), ids = g.attributes.aId.array;
    const put = (name, size, fn) => { const arr = new Float32Array(ids.length * size), o = [0, 0, 0, 0]; for (let i = 0; i < ids.length; i++) { fn(fibres[ids[i]], o); for (let k = 0; k < size; k++) arr[i * size + k] = o[k]; } g.setAttribute(name, new THREE.BufferAttribute(arr, size)); };
    const v3 = key => (q, o) => { o[0] = q[key].x; o[1] = q[key].y; o[2] = q[key].z; };
    put('aA', 3, v3('a')); put('aM', 3, v3('m')); put('aB', 3, v3('b'));
    put('aW', 4, (q, o) => { o[0] = q.w0; o[1] = q.w1; o[2] = q.pulse; o[3] = q.f; });
    put('aK', 2, (q, o) => { o[0] = q.ph; o[1] = q.taper; });
    const fibMat = this.mat({
      vertexHead: SWAY_GLSL, side: THREE.DoubleSide,
      vertex: /* glsl */`
        attribute float aS; attribute float aSide; attribute vec3 aA; attribute vec3 aM; attribute vec3 aB; attribute vec4 aW; attribute vec2 aK;
        varying float vS; varying float vSide; varying vec4 vW; varying float vPh;
        void main(){
          float s = aS;
          vec3 a = sway(aA), b = sway(aB), m = sway(aM);
          vec3 T = normalize(2.0 * (1.0 - s) * (m - a) + 2.0 * s * (b - m) + vec3(1e-4));
          vec3 N = normalize(cross(T, vec3(0.0, 0.0, 1.0)));
          vec3 p = (1.0 - s) * (1.0 - s) * a + 2.0 * (1.0 - s) * s * m + s * s * b;
          p += N * 0.12 * snoise(vec3(p.xy * 0.55, aK.x * 9.0)) * sin(3.14159 * s);
          float w = mix(aW.x, aW.y, 1.0 - (1.0 - s) * (1.0 - s)) + aK.y * 0.20 * exp(-s * 13.0);
          p += N * aSide * w;
          vS = s; vSide = aSide; vW = aW; vPh = aK.x;
          gl_Position = bgProject(p);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_fib; uniform vec3 uC_pulse; uniform float uA_fib; uniform float uA_pulse;
        varying float vS; varying float vSide; varying vec4 vW; varying float vPh;
        void main(){
          float n = sqrt(max(0.0, 1.0 - vSide * vSide));
          float body = (0.35 + 0.65 * abs(vSide)) * smoothstep(0.0, 0.5, n);
          /* السيال: نبضة طويلة الذيل تعبر المحور ثم صمت */
          float f = fract(uTime / 17.0 + vPh) * 1.9 - 0.2, d = f - vS;
          float pu = vW.z * (d > 0.0 ? exp(-d * 9.0) : exp(d * 60.0));
          float a = uA_fib * body * mix(1.0, 0.75, vS) + uA_pulse * pu * n;
          gl_FragColor = bgOut(mix(uC_fib, uC_pulse, clamp(pu * 1.4, 0.0, 1.0)), a * vW.w);
        }`
    });
    this.add(new THREE.Mesh(g, fibMat), 'frame', -800);

    /* أجسام الخلايا: كرة لينة بحافة مضيئة ونواة */
    const NC = cells.length, sph = new THREE.SphereGeometry(1, this.n(32, 20), this.n(24, 14));
    this.instAttrs(sph, NC, { aC: [4, (i, o) => { const k = cells[i]; o[0] = k.c.x; o[1] = k.c.y; o[2] = k.c.z; o[3] = k.s; }], aQ: [2, (i, o) => { o[0] = cells[i].seed; o[1] = cells[i].f; }] });
    const somaMat = this.mat({
      vertexHead: SWAY_GLSL,
      vertex: /* glsl */`
        attribute vec4 aC; attribute vec2 aQ; varying float vN; varying float vLit; varying float vF; varying float vBeat;
        void main(){
          float d = snoise(position * 1.25 + aQ.x);
          vec3 p = sway(aC.xyz) + position * aC.w * (0.72 + 0.13 * d);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); vec3 n = normalize(normalMatrix * normal);
          vN = abs(dot(n, normalize(-mv.xyz))); vLit = 0.5 + 0.5 * dot(n, normalize(vec3(-0.45, 0.75, 0.45)));
          vF = aQ.y; vBeat = pow(0.5 + 0.5 * sin(uTime * 0.37 + aQ.x), 6.0);
          gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_soma; uniform vec3 uC_rim; uniform float uA_soma; varying float vN; varying float vLit; varying float vF; varying float vBeat;
        void main(){
          float rim = pow(1.0 - vN, 1.7), nuc = smoothstep(0.86, 0.93, vN);
          float a = 0.34 + 0.30 * vLit * vLit + 0.55 * rim + 0.42 * nuc + 0.35 * vBeat * vN;
          a *= smoothstep(0.0, 0.16, vN);
          gl_FragColor = bgOut(mix(uC_soma, uC_rim, clamp(rim + 0.7 * nuc + 0.5 * vBeat, 0.0, 1.0)), uA_soma * a * vF);
        }`
    });
    this.add(this.instanced(sph, somaMat, NC), 'frame', -799);

    /* نواقل تنجرف في السائل بين الخلايا */
    const NM = this.n(520, 200);
    const pg = this.points(NM, {
      aP: [3, (i, o) => { const sd = i % 2 ? 1 : -1, v = this.screen(tall ? rnd(0.5) : sd * (0.55 + r() * 0.65), tall ? sd * (0.5 + r() * 0.6) : rnd(1.15), -14 - r() * 16); o[0] = v.x; o[1] = v.y; o[2] = v.z; }],
      aR: [3, (i, o) => { o[0] = r(); o[1] = r(); o[2] = r() < 0.35 ? 1 : 0; }]
    });
    const moteMat = this.mat({
      vertex: /* glsl */`
        attribute vec3 aP; attribute vec3 aR; varying float vA; varying float vK;
        void main(){
          float f = fract(uTime / (24.0 + 18.0 * aR.x) + aR.y);
          vec3 q = vec3(aP.xy * 0.11, uTime * 0.018 + aR.x * 5.0);
          vec3 p = aP + vec3(snoise(q), snoise(q.yzx), 0.0) * 1.8;
          vA = sin(3.14159 * f) * (0.3 + 0.7 * aR.x); vK = aR.z;
          gl_Position = bgProject(p); gl_PointSize = bgPointSize(0.07 + 0.10 * aR.x * aR.x);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_mote; uniform vec3 uC_mote2; uniform float uA_mote; varying float vA; varying float vK;
        void main(){ gl_FragColor = bgSprite(mix(uC_mote, uC_mote2, vK), uA_mote * vA); }`
    });
    this.add(this.counted(new THREE.Points(pg, moteMat), NM), 'frame', -790);
  }
}
