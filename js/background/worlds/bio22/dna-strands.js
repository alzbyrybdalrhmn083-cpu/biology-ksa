/* ==========================================================================
 * العالم 30 (الأحياء 2-2، الفصل 10): سلاسل DNA تنفتح وتنغلق
 * سحّابات طويلة هادئة حول الكتاب: سلسلتان متقابلتان بأسنان من القواعد الملونة،
 * تنفرج بينهما فقاعة تضاعف تعبر الشريط ببطء ثم تلتئم، ونيوكليوتيدات حرة تسبح قربها.
 * (العالم 1 حلزونات كاملة ملتفة بدرجات؛ هنا شرائط مفتوحة بأسنان متشابكة لا تلتف.)
 * 3 استدعاءات رسم: السلاسل (شريط واحد)، القواعد (InstancedMesh)، النيوكليوتيدات الحرة (Points).
 * ========================================================================== */
import { ChapterEnvironment } from '../../ChapterEnvironment.js';
const THREE = window.THREE;
const MAX = 6;

/* محور الشريط منحنى Bezier يتموج، والفتحة موجتان تنتقلان على طوله */
const ZIP_GLSL = /* glsl */`
uniform vec3 uA[6]; uniform vec3 uM[6]; uniform vec3 uB[6]; uniform vec4 uK[6];
vec3 axis(int h, float s, out vec4 k){
  vec3 a = uA[0], m = uM[0], b = uB[0]; k = uK[0];
  for (int i = 0; i < 6; i++) if (i == h) { a = uA[i]; m = uM[i]; b = uB[i]; k = uK[i]; }
  vec3 p = (1.0 - s) * (1.0 - s) * a + 2.0 * (1.0 - s) * s * m + s * s * b;
  vec2 d = normalize((b - a).xy); vec2 n = vec2(-d.y, d.x);
  p.xy += n * (0.55 * sin(s * 7.0 + uTime * 0.05 + k.x) + 0.22 * sin(s * 15.0 - uTime * 0.037 + k.x * 2.0));
  p.z += 0.7 * sin(s * 5.0 + k.x + uTime * 0.03);
  return p;
}
float bubble(float s, float c, float w){ float d = (s - c) / w; return exp(-d * d * d * d); }
float openAt(float s, vec4 k){
  float c = fract(uTime / 95.0 + k.y) * 1.7 - 0.35, e = fract(uTime / 140.0 + k.y + 0.47) * 1.7 - 0.35;
  return clamp(bubble(s, c, 0.17) + 0.75 * bubble(s, e, 0.10), 0.0, 1.0);
}
/* الإطار المحلي: ميل خفيف يتأرجح فيظهر عمق الشريط من غير أن يلتف */
void frameAt(int h, float s, out vec3 c, out vec3 T, out vec3 N, out vec4 k){
  vec4 q; c = axis(h, s, k); T = normalize(axis(h, s + 0.004, q) - axis(h, s - 0.004, q));
  vec3 n = normalize(cross(vec3(0.0, 0.0, 1.0), T)); float a = 0.75 * sin(s * 6.0 + k.x * 1.7 + uTime * 0.04);
  N = n * cos(a) + cross(T, n) * sin(a);
}
`;

export default class DnaStrandsWorld extends ChapterEnvironment {
  constructor() { super(30); }
  build(ctx) {
    const r = this.rand, tall = ctx.camera.aspect < 1, rnd = k => (r() - 0.5) * 2 * k, V4 = THREE.Vector4;
    this.color('old', '#57B7FF', '#2F7FC0'); this.color('neu', '#6BF0CF', '#1E937D'); this.color('rim', '#E4F6FF', '#0F4468'); this.alpha('strand', 0.72, 0.70);
    this.color('ba', '#7BE3A0', '#3E9A62'); this.color('bt', '#FF9C8A', '#C65C48'); this.color('bg', '#FFD482', '#B07F1C'); this.color('bc', '#8FB2FF', '#4368C4'); this.alpha('base', 0.72, 0.58);
    this.color('mote', '#A9E4FF', '#2E7CB0'); this.color('mote2', '#FFDFA0', '#A8791E'); this.alpha('mote', 0.7, 0.32);

    /* [بداية، وسط، نهاية (إحداثيات شاشة)، العمق، الشدة]: فوق الكتاب وتحته وعلى جانبيه */
    const L = (tall ? [
      [[-0.75, 0.62], [-0.05, 0.92], [0.75, 0.70], -20, 1], [[-0.75, -0.72], [0.05, -0.94], [0.75, -0.60], -20, 1],
      [[-0.70, 1.04], [0.10, 0.98], [0.70, 1.10], -29, 0.6], [[-0.70, -1.02], [-0.10, -1.12], [0.70, -0.98], -29, 0.6]
    ] : [
      [[-1.30, 0.42], [-0.72, 1.12], [0.12, 1.02], -21, 1], [[1.32, -0.34], [0.86, -1.10], [-0.02, -1.04], -20, 1],
      [[-1.00, -1.25], [-0.78, -0.30], [-1.20, 0.55], -18, 0.95], [[1.02, 1.28], [0.80, 0.38], [1.24, -0.45], -19, 0.95],
      [[-1.30, -0.70], [-0.55, -1.16], [0.30, -1.12], -30, 0.55], [[1.30, 0.72], [0.50, 1.18], [-0.30, 1.14], -31, 0.55]
    ]).slice(0, MAX), NZ = L.length;
    const A = [], M = [], B = [], K = [];
    for (let i = 0; i < MAX; i++) { const l = L[i % NZ]; A.push(this.screen(l[0][0], l[0][1], l[3])); M.push(this.screen(l[1][0], l[1][1], l[3] - 2)); B.push(this.screen(l[2][0], l[2][1], l[3])); K.push(new V4(r() * 6.283, (i * 0.37 + r() * 0.1) % 1, l[4], 0)); }
    const zipU = { uA: { value: A }, uM: { value: M }, uB: { value: B }, uK: { value: K } };

    /* 1) الهياكل: شريطان لكل سحّاب، مظللان كأنبوبين */
    const sg = this.strip(this.n(220, 120), NZ * 2);
    const strandMat = this.mat({
      uniforms: zipU, vertexHead: ZIP_GLSL, side: THREE.DoubleSide,
      vertex: /* glsl */`
        attribute float aS; attribute float aSide; attribute float aId; varying float vS; varying float vSide; varying float vNew; varying float vF; varying float vOpen;
        void main(){
          int h = int(floor(aId * 0.5 + 0.01)); float sd = mod(aId, 2.0) * 2.0 - 1.0; vec3 c, T, N; vec4 k; frameAt(h, aS, c, T, N, k);
          float o = openAt(aS, k); vec3 p = c + N * sd * (0.50 + 0.72 * o);
          vec3 side = normalize(cross(T, vec3(0.0, 0.0, 1.0)));
          p += side * aSide * 0.115; vS = aS; vSide = aSide; vNew = step(0.0, sd); vF = k.z; vOpen = o;
          gl_Position = bgProject(p);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_old; uniform vec3 uC_neu; uniform vec3 uC_rim; uniform float uA_strand; varying float vS; varying float vSide; varying float vNew; varying float vF; varying float vOpen;
        void main(){
          float n = sqrt(max(0.0, 1.0 - vSide * vSide)), lit = 0.5 + 0.5 * dot(normalize(vec2(vSide, n)), normalize(vec2(-0.45, 0.75)));
          float bead = 0.5 + 0.5 * cos(vS * 6.28318 * 74.0), spec = pow(clamp(lit, 0.0, 1.0), 7.0), ends = smoothstep(0.0, 0.10, vS) * (1.0 - smoothstep(0.90, 1.0, vS));
          vec3 c = mix(uC_old, uC_neu, vNew); c = mix(c, uC_rim, 0.55 * spec + 0.18 * bead * n);
          gl_FragColor = bgOut(c, uA_strand * vF * ends * smoothstep(0.0, 0.35, n) * (0.34 + 0.42 * lit + 0.22 * bead + 0.18 * vOpen));
        }`
    });
    this.add(new THREE.Mesh(sg, strandMat), 'frame', -799);

    /* 2) القواعد: سن من كل هيكل نحو الوسط، تتلامس حين ينغلق السحّاب */
    const per = this.n(74, 46), NB = per * 2 * NZ, cyl = new THREE.CylinderGeometry(1, 1, 1, this.n(8, 6), 1, true), kinds = [];
    for (let i = 0; i < per * NZ; i++) kinds.push(Math.floor(r() * 4));
    this.instAttrs(cyl, NB, { aB: [4, (i, o) => { const u = Math.floor(i / 2), q = kinds[u], sd = i % 2; o[0] = Math.floor(u / per); o[1] = ((u % per) + 0.5) / per; o[2] = sd ? 1 : -1; o[3] = sd ? q ^ 1 : q; }] });   /* 0-1: A مع T، 2-3: G مع C */
    const baseMat = this.mat({
      uniforms: zipU, vertexHead: ZIP_GLSL,
      vertex: /* glsl */`
        attribute vec4 aB; varying float vY; varying float vLit; varying float vN; varying float vKind; varying float vF; varying float vS;
        void main(){
          vec3 c, T, N; vec4 k; frameAt(int(aB.x + 0.1), aB.y, c, T, N, k); float o = openAt(aB.y, k), pur = 1.0 - mod(aB.w, 2.0);
          float gap = 0.50 + 0.72 * o, len = mix(0.40, 0.54, pur), y = position.y + 0.5;
          vec3 dir = -N * aB.z, W = normalize(cross(T, dir));
          dir = normalize(dir + T * 0.16 * o * sin(uTime * 0.2 + aB.y * 60.0));
          vec3 rd = T * position.x + W * position.z, p = c + N * aB.z * gap + dir * (0.06 + y * len) + rd * mix(0.075, 0.062, y);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); vec3 n = normalize(normalMatrix * rd);
          vY = y; vN = abs(dot(n, normalize(-mv.xyz))); vLit = 0.5 + 0.5 * dot(n, normalize(vec3(-0.45, 0.75, 0.45))); vKind = aB.w; vF = k.z; vS = aB.y; gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_ba; uniform vec3 uC_bt; uniform vec3 uC_bg; uniform vec3 uC_bc; uniform vec3 uC_rim; uniform float uA_base; varying float vY; varying float vLit; varying float vN; varying float vKind; varying float vF; varying float vS;
        void main(){
          vec3 c = vKind < 0.5 ? uC_ba : vKind < 1.5 ? uC_bt : vKind < 2.5 ? uC_bg : uC_bc;
          float ends = smoothstep(0.0, 0.10, vS) * (1.0 - smoothstep(0.90, 1.0, vS));
          gl_FragColor = bgOut(mix(c, uC_rim, 0.35 * pow(vLit, 5.0)), uA_base * vF * ends * smoothstep(0.0, 0.3, vN) * (0.35 + 0.65 * vLit) * (1.0 - 0.35 * vY));
        }`
    });
    this.add(this.instanced(cyl, baseMat, NB), 'frame', -800);

    /* 3) نيوكليوتيدات حرة */
    const NM = this.n(420, 170), pg = this.points(NM, {
      aP: [3, (i, o) => { const sd = i % 2 ? 1 : -1, v = this.screen(tall ? rnd(0.5) : sd * (0.5 + r() * 0.7), tall ? sd * (0.48 + r() * 0.6) : rnd(1.15), -14 - r() * 16); o[0] = v.x; o[1] = v.y; o[2] = v.z; }],
      aR: [3, (i, o) => { o[0] = r(); o[1] = r(); o[2] = r() < 0.25 ? 1 : 0; }]
    });
    const moteMat = this.mat({
      vertex: /* glsl */`
        attribute vec3 aP; attribute vec3 aR; varying float vA; varying float vK;
        void main(){
          float f = fract(uTime / (30.0 + 18.0 * aR.x) + aR.y);
          vec3 q = vec3(aP.xy * 0.11, uTime * 0.014 + aR.x * 5.0), p = aP + vec3(snoise(q), snoise(q.yzx), 0.0) * 1.8;
          vA = sin(3.14159 * f) * (0.3 + 0.7 * aR.x); vK = aR.z; gl_Position = bgProject(p); gl_PointSize = bgPointSize(0.07 + 0.11 * aR.x * aR.x);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_mote; uniform vec3 uC_mote2; uniform float uA_mote; varying float vA; varying float vK;
        void main(){ gl_FragColor = bgSprite(mix(uC_mote, uC_mote2, vK), uA_mote * vA); }`
    });
    this.add(this.counted(new THREE.Points(pg, moteMat), NM), 'frame', -790);
  }
}
