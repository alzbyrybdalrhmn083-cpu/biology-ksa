/* ==========================================================================
 * العالم 25 (الأحياء 2-2، الفصل 5): خلايا الجنين المبكرة
 * كرات خلوية شفافة لينة حول الكتاب: لاقحة، ثم خليتان وأربع وثمان، ثم توتة، ثم كبسولة
 * بلاستولية بكتلتها الداخلية. تدور ببطء شديد وتتنفس، وحولها جسيمات خافتة.
 * 3 استدعاءات رسم: الأغلفة، الخلايا (InstancedMesh)، الجسيمات (Points).
 * ========================================================================== */
import { ChapterEnvironment } from '../../ChapterEnvironment.js';
const THREE = window.THREE;

const DRIFT_GLSL = /* glsl */`
vec3 drift(vec3 c, float s){ return c + vec3(sin(uTime * 0.041 + s), cos(uTime * 0.035 + s * 1.7), 0.0) * 0.34; }
/* دوران الكتلة حول محور مائل */
vec3 turn(vec3 p, float s){
  float a = uTime * 0.045 * (fract(s * 3.7) > 0.5 ? 1.0 : -1.0) + s, c = cos(a), q = sin(a);
  vec3 k = normalize(vec3(sin(s * 2.1), 1.4, cos(s * 1.3) * 0.7));
  return p * c + cross(k, p) * q + k * dot(k, p) * (1.0 - c);
}
`;

/* مواضع الخلايا داخل كرة نصف قطرها 1: [x, y, z, r, نوع] (1 كتلة داخلية) */
function fib(n, R, r, k) { const o = []; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996, q = Math.sqrt(1 - y * y); o.push([Math.cos(a) * q * R, y * R, Math.sin(a) * q * R, r, k || 0]); } return o; }
function stage(n) {
  if (n === 1) return [[0, 0, 0, 0.84, 0]];
  if (n === 2) return [[-0.40, 0, 0, 0.55, 0], [0.40, 0.04, 0, 0.55, 0]];
  if (n === 4) { const a = 0.43 / Math.sqrt(3) * 1.08; return [[a, a, a, 0.48, 0], [a, -a, -a, 0.48, 0], [-a, a, -a, 0.48, 0], [-a, -a, a, 0.48, 0]].map(q => [q[0] * 1.35, q[1] * 1.35, q[2] * 1.35, q[3], 0]); }
  if (n === 8) return fib(8, 0.52, 0.375);
  if (n === 16) return fib(15, 0.62, 0.30).concat([[0, 0, 0, 0.34, 0]]);
  /* كبسولة بلاستولية: غلاف من خلايا صغيرة وتجويف وكتلة في أحد القطبين */
  return fib(46, 0.84, 0.165).concat(fib(9, 0.27, 0.19, 1).map(q => [q[0], q[1] - 0.44, q[2], q[3], 1]));
}

export default class EarlyEmbryoWorld extends ChapterEnvironment {
  constructor() { super(25); }
  build(ctx) {
    const r = this.rand, tall = ctx.camera.aspect < 1, rnd = k => (r() - 0.5) * 2 * k;
    this.color('cell', '#B77BE6', '#A06BC4'); this.color('rim', '#FFD0EA', '#6E3A94'); this.alpha('cell', 0.44, 0.54);
    this.color('icm', '#FF9DBF', '#C4568A'); this.color('nuc', '#FFE3C4', '#7A3E8E');
    this.color('shell', '#D9B8FF', '#8D5FB0'); this.alpha('shell', 0.42, 0.52);
    this.color('mote', '#EBC6FF', '#9560B4'); this.color('mote2', '#FFC3D8', '#C0608C'); this.alpha('mote', 0.62, 0.30);

    /* [X, Y, z, نصف القطر, المرحلة]: تتدرج المراحل حول الكتاب */
    const spots = tall ? [
      [-0.15, 0.63, -22, 1.35, 16], [0.17, 0.66, -25, 1.3, 4], [0.02, 0.88, -29, 1.4, 2],
      [0.18, -0.62, -21, 1.6, 0], [-0.17, -0.60, -24, 1.35, 8], [0.0, -0.88, -29, 1.3, 1]
    ] : [
      [0.88, 0.60, -21, 1.6, 1], [0.98, -0.06, -23, 1.9, 2], [0.68, -0.74, -21, 2.0, 4],
      [-0.86, 0.68, -20, 2.15, 16], [-0.92, -0.52, -18, 2.5, 0], [-0.46, 1.0, -29, 1.8, 8],
      [0.30, 1.02, -31, 1.6, 4], [-1.08, 0.10, -31, 1.7, 2], [1.12, -0.52, -28, 2.3, 16], [-0.30, -1.02, -31, 1.7, 8]
    ];
    const groups = spots.map(p => ({ c: this.screen(p[0] + rnd(0.02), p[1] + rnd(0.03), p[2]), R: p[3], n: p[4], s: r() * 6.283, f: p[2] < -27 ? 0.62 : 1 }));

    /* 1) الغلاف الشفاف: حافة مضيئة رقيقة */
    const NG = groups.length, sh = new THREE.SphereGeometry(1, this.n(48, 28), this.n(32, 18));
    this.instAttrs(sh, NG, { aC: [4, (i, o) => { const g = groups[i]; o[0] = g.c.x; o[1] = g.c.y; o[2] = g.c.z; o[3] = g.R; }], aQ: [2, (i, o) => { o[0] = groups[i].s; o[1] = groups[i].f; }] });
    const shellMat = this.mat({
      vertexHead: DRIFT_GLSL,
      vertex: /* glsl */`
        attribute vec4 aC; attribute vec2 aQ; varying float vN; varying float vF; varying float vLit;
        void main(){
          vec3 p = position * (1.0 + 0.018 * snoise(position * 1.3 + vec3(aQ.x, uTime * 0.05, 0.0)));
          vec4 mv = modelViewMatrix * vec4(drift(aC.xyz, aQ.x) + p * aC.w * 1.13, 1.0); vec3 n = normalize(normalMatrix * normal);
          vN = abs(dot(n, normalize(-mv.xyz))); vLit = 0.5 + 0.5 * dot(n, normalize(vec3(-0.45, 0.75, 0.3))); vF = aQ.y;
          gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_shell; uniform vec3 uC_rim; uniform float uA_shell; varying float vN; varying float vF; varying float vLit;
        void main(){
          float e = 1.0 - vN, a = 0.07 + 0.95 * pow(e, 3.2) * (0.5 + 0.7 * vLit);
          a *= smoothstep(0.0, 0.14, vN);
          gl_FragColor = bgOut(mix(uC_shell, uC_rim, 0.35 * vLit), uA_shell * a * vF);
        }`
    });
    this.add(this.instanced(sh, shellMat, NG), 'frame', -801);

    /* 2) الخلايا: أجسام لينة بحافة ناعمة ونواة */
    const cells = []; groups.forEach(g => stage(g.n).forEach(q => cells.push({ g: g, q: q, s: r() * 40 })));
    const NC = cells.length, sp = new THREE.SphereGeometry(1, this.n(26, 16), this.n(18, 12));
    this.instAttrs(sp, NC, {
      aC: [4, (i, o) => { const g = cells[i].g; o[0] = g.c.x; o[1] = g.c.y; o[2] = g.c.z; o[3] = g.R; }],
      aL: [4, (i, o) => { const q = cells[i].q; o[0] = q[0]; o[1] = q[1]; o[2] = q[2]; o[3] = q[3]; }],
      aQ: [4, (i, o) => { const c = cells[i]; o[0] = c.g.s; o[1] = c.s; o[2] = c.g.f; o[3] = c.q[4]; }]
    });
    const cellMat = this.mat({
      vertexHead: DRIFT_GLSL,
      vertex: /* glsl */`
        attribute vec4 aC; attribute vec4 aL; attribute vec4 aQ; varying float vN; varying float vLit; varying float vF; varying float vK; varying float vBack; varying float vS;
        void main(){
          float br = 1.0 + 0.035 * sin(uTime * 0.21 + aQ.x);
          vec3 l = turn(aL.xyz, aQ.x) * br, d = position;
          float k = snoise(d * 1.1 + vec3(aQ.y, uTime * 0.04, 0.0));
          vec3 p = drift(aC.xyz, aQ.x) + (l + d * aL.w * (1.0 + 0.055 * k)) * aC.w;
          vec4 mv = modelViewMatrix * vec4(p, 1.0); vec3 n = normalize(normalMatrix * normal);
          vN = abs(dot(n, normalize(-mv.xyz))); vLit = 0.5 + 0.5 * dot(n, normalize(vec3(-0.45, 0.75, 0.45)));
          vF = aQ.z; vK = aQ.w; vBack = 0.72 + 0.28 * clamp(l.z + 0.5, 0.0, 1.0); vS = aL.w;
          gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_cell; uniform vec3 uC_rim; uniform vec3 uC_icm; uniform vec3 uC_nuc; uniform float uA_cell;
        varying float vN; varying float vLit; varying float vF; varying float vK; varying float vBack; varying float vS;
        void main(){
          float rim = pow(1.0 - vN, 2.0), nuc = smoothstep(0.90, 0.965, vN) * smoothstep(0.1, 0.3, vS);
          float a = 0.26 + 0.34 * vLit * vLit + 0.62 * rim + 0.34 * nuc;
          a *= smoothstep(0.0, 0.22, vN) * vBack;
          vec3 c = mix(mix(uC_cell, uC_icm, vK), uC_rim, clamp(0.85 * rim + 0.18 * vLit, 0.0, 1.0));
          gl_FragColor = bgOut(mix(c, uC_nuc, 0.75 * nuc), uA_cell * a * vF);
        }`
    });
    this.add(this.instanced(sp, cellMat, NC), 'frame', -800);

    /* 3) جسيمات خافتة تنجرف في السائل */
    const NM = this.n(460, 180);
    const pg = this.points(NM, {
      aP: [3, (i, o) => { const sd = i % 2 ? 1 : -1, v = this.screen(tall ? rnd(0.5) : sd * (0.5 + r() * 0.7), tall ? sd * (0.5 + r() * 0.6) : rnd(1.15), -14 - r() * 16); o[0] = v.x; o[1] = v.y; o[2] = v.z; }],
      aR: [3, (i, o) => { o[0] = r(); o[1] = r(); o[2] = r() < 0.4 ? 1 : 0; }]
    });
    const moteMat = this.mat({
      vertex: /* glsl */`
        attribute vec3 aP; attribute vec3 aR; varying float vA; varying float vK;
        void main(){
          float f = fract(uTime / (28.0 + 20.0 * aR.x) + aR.y);
          vec3 q = vec3(aP.xy * 0.10, uTime * 0.016 + aR.x * 5.0);
          vec3 p = aP + vec3(snoise(q), snoise(q.yzx) + 1.4 * (f - 0.5), 0.0) * 1.7;
          vA = sin(3.14159 * f) * (0.3 + 0.7 * aR.x); vK = aR.z;
          gl_Position = bgProject(p); gl_PointSize = bgPointSize(0.07 + 0.11 * aR.x * aR.x);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_mote; uniform vec3 uC_mote2; uniform float uA_mote; varying float vA; varying float vK;
        void main(){ gl_FragColor = bgSprite(mix(uC_mote, uC_mote2, vK), uA_mote * vA); }`
    });
    this.add(this.counted(new THREE.Points(pg, moteMat), NM), 'frame', -790);
  }
}
