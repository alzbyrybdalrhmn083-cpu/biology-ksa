/* ==========================================================================
 * العالم 21 (الأحياء 2-2، الفصل 1): العظم الإسفنجي والألياف العضلية
 * يساراً شبكة حواجز عظمية (trabeculae) زجاجية بعقد متسعة، ويميناً حزمتا ألياف
 * عضلية مخططة تعبرهما موجة انقباض بطيئة: ينتفخ الليف وتتقارب خطوطه، ثم ينبسط.
 * 3 استدعاءات رسم: الحواجز (InstancedMesh)، الألياف (شريط واحد)، الجسيمات (Points).
 * ========================================================================== */
import { ChapterEnvironment } from '../../ChapterEnvironment.js';
const THREE = window.THREE;

/* محور كل حزمة منحنى Bezier، والليف يلتف حول المحور التفافاً خفيفاً */
const FIBRE_GLSL = /* glsl */`
uniform vec3 uP0[2]; uniform vec3 uP1[2]; uniform vec3 uP2[2]; uniform float uPer;
float wave(float s, float b){
  float w = sin(6.28318 * (s * 0.9 - uTime / 26.0) + b * 2.4);
  return smoothstep(0.1, 1.0, w);
}
vec3 fibre(float s, float id, out vec3 N, out vec3 T){
  float b = floor(id / uPer + 0.001), k = id - b * uPer;
  vec3 a = uP0[0], m = uP1[0], c = uP2[0];
  if (b > 0.5) { a = uP0[1]; m = uP1[1]; c = uP2[1]; }
  T = normalize(2.0 * (1.0 - s) * (m - a) + 2.0 * s * (c - m));
  N = normalize(cross(T, vec3(0.0, 0.0, 1.0)));
  vec3 C = (1.0 - s) * (1.0 - s) * a + 2.0 * (1.0 - s) * s * m + s * s * c;
  float th = k * 2.39996 + s * 0.9 + b, rr = sqrt((k + 0.5) / uPer);
  float belly = 1.55 + 0.75 * sin(3.14159 * s) + 0.35 * wave(s, b);
  return C + (N * cos(th) + vec3(0.0, 0.0, 1.0) * sin(th)) * rr * belly;
}
`;

export default class BoneMuscleWorld extends ChapterEnvironment {
  constructor() { super(21); }
  build(ctx) {
    const r = this.rand, V = THREE.Vector3;
    /* شاشة طولية: العظم أعلى الكتاب والعضلات أسفله بدل الجانبين */
    const tall = ctx.camera.aspect < 1;
    this.color('bone', '#F3D3AE', '#B07C3E'); this.color('boneRim', '#FFF1DA', '#7A4A1E'); this.alpha('bone', 0.42, 0.50);
    this.color('fib', '#E4574F', '#C4574B'); this.color('band', '#FFB49A', '#8E2F2B'); this.alpha('fib', 0.46, 0.50);
    this.color('mote', '#FFD9A8', '#B5533A'); this.color('mote2', '#FF7D6B', '#8E2F2B'); this.alpha('mote', 0.8, 0.32);

    /* 1) الحواجز العظمية: عقد شبكة مشوشة تصل بينها أعمدة تتسع عند طرفيها فتلتحم */
    const S = tall ? 2.1 : 2.5, NX = tall ? 5 : this.n(8, 6), NY = tall ? 5 : 9, NZ = this.n(3, 2), node = {}, edges = [];
    const x0 = tall ? -S * 2.3 : -this.hh(-24) * 1.86, y0 = tall ? this.hh(-24) * 0.62 : 0, key = (i, j, k) => i + '_' + j + '_' + k;
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++)
      node[key(i, j, k)] = new V(x0 + (i + (j % 2) * 0.35 + (r() - 0.5) * 0.75) * S, y0 + (j - (NY - 1) / 2 + (r() - 0.5) * 0.7) * S, -19 - (k + (r() - 0.5) * 0.6) * 3.4);
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) {
      const a = node[key(i, j, k)];
      [[1, 0, 0, 0.8], [0, 1, 0, 0.85], [1, 0, 1, 0.4], [0, 1, 1, 0.4], [1, 1, 0, 0.15]].forEach(d => {
        const b = node[key(i + d[0], j + d[1], k + d[2])];
        /* تتلاشى الشبكة نحو وسط المشهد حيث الكتاب */
        if (b && r() < d[3]) edges.push({ a: a, b: b, w: 0.75 + r() * 0.6, f: tall ? Math.pow((j + d[1] * 0.5 + 0.6) / NY, 0.7) : Math.pow(1 - (i + d[0] * 0.5) / NX, 0.8) });
      });
    }
    for (let i = edges.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = edges[i]; edges[i] = edges[j]; edges[j] = t; }
    const NE = edges.length, cyl = new THREE.CylinderGeometry(1, 1, 1, this.n(12, 8), this.n(12, 8), true);
    this.instAttrs(cyl, NE, {
      aA: [3, (i, o) => { o[0] = edges[i].a.x; o[1] = edges[i].a.y; o[2] = edges[i].a.z; }],
      aB: [3, (i, o) => { o[0] = edges[i].b.x; o[1] = edges[i].b.y; o[2] = edges[i].b.z; }],
      aW: [2, (i, o) => { o[0] = edges[i].w; o[1] = edges[i].f; }]
    });
    const boneMat = this.mat({
      vertex: /* glsl */`
        attribute vec3 aA; attribute vec3 aB; attribute vec2 aW;
        varying float vFr; varying float vLit; varying float vF; varying float vEnd;
        vec3 sway(vec3 p){ return p + vec3(sin(uTime * 0.05 + p.y * 0.21), cos(uTime * 0.043 + p.x * 0.24), 0.0) * 0.16; }
        void main(){
          vec3 a = sway(aA), b = sway(aB), T = normalize(b - a);
          vec3 N = normalize(cross(T, abs(T.z) > 0.8 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0))), B = cross(T, N);
          float e = abs(position.y) * 2.0, e2 = e * e;
          float rad = 0.20 * aW.x * (1.0 + 1.9 * e2 * e2);
          vec3 n = N * position.x + B * position.z;
          vec3 p = mix(a, b, position.y + 0.5) + n * rad;
          p += n * 0.05 * snoise(p * 1.1);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vec3 vn = normalize(normalMatrix * n);
          vFr = 1.0 - abs(dot(vn, normalize(-mv.xyz)));
          vLit = 0.5 + 0.5 * dot(vn, normalize(vec3(0.5, 0.75, 0.4)));
          vF = aW.y; vEnd = e2;
          gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_bone; uniform vec3 uC_boneRim; uniform float uA_bone;
        varying float vFr; varying float vLit; varying float vF; varying float vEnd;
        void main(){
          float rim = pow(clamp(vFr, 0.0, 1.0), 1.8);
          float a = (0.16 + 0.34 * vLit * vLit + 0.62 * rim) * (1.0 - 0.45 * vEnd * vEnd);
          gl_FragColor = bgOut(mix(uC_bone, uC_boneRim, rim), uA_bone * a * vF);
        }`
    });
    this.add(this.counted(this.instanced(cyl, boneMat, NE), NE), 'frame', -800);

    /* 2) الألياف العضلية المخططة: حزمتان على قوس حول يمين الكتاب */
    const PER = this.n(9, 6), L = tall ? [
      [[0.42, 0.1], [0.24, -0.72], [-0.42, -0.80], -20],
      [[0.42, -0.98], [0.0, -0.72], [-0.42, -1.05], -24]
    ] : [
      [[0.05, 1.22], [0.86, 0.98], [1.04, -0.75], -20],
      [[1.22, -0.25], [0.86, -1.02], [-0.05, -0.98], -24]
    ];
    const pt = i => ({ value: L.map(l => this.screen(l[i][0], l[i][1], l[3])) });
    const fibMat = this.mat({
      uniforms: { uP0: pt(0), uP1: pt(1), uP2: pt(2), uPer: { value: PER } }, vertexHead: FIBRE_GLSL, side: THREE.DoubleSide,
      vertex: /* glsl */`
        attribute float aS; attribute float aSide; attribute float aId;
        varying float vS; varying float vSide; varying float vW; varying float vT; varying float vB;
        void main(){
          vec3 N, T; float b = floor(aId / uPer + 0.001);
          vec3 p = fibre(aS, aId, N, T);
          float w = wave(aS, b);
          p += N * aSide * (0.50 + 0.18 * w);
          vS = aS; vSide = aSide; vW = w; vB = b; vT = fract(aId * 0.618);
          gl_Position = bgProject(p);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_fib; uniform vec3 uC_band; uniform float uA_fib;
        varying float vS; varying float vSide; varying float vW; varying float vT; varying float vB;
        void main(){
          float n = sqrt(max(0.0, 1.0 - vSide * vSide));
          /* الخطوط منحنية قليلاً حول الليف، وتتقارب حيث الانقباض */
          float ph = vS * 74.0 + vT * 6.0 + (1.0 - n) * 0.35 + 0.8 * sin(6.28318 * (vS * 0.9 - uTime / 26.0) + vB * 2.4);
          float st = smoothstep(-0.25, 0.55, sin(6.28318 * ph));
          float z = smoothstep(0.93, 1.0, sin(6.28318 * ph + 3.14159));
          float ends = smoothstep(0.0, 0.12, vS) * (1.0 - smoothstep(0.88, 1.0, vS));
          vec3 c = mix(uC_fib, uC_band, 0.55 * st + 0.35 * z);
          float a = (0.25 + 0.75 * n) * (0.45 + 0.45 * st + 0.3 * z) * (0.75 + 0.45 * vW) * smoothstep(0.0, 0.35, n);
          gl_FragColor = bgOut(c, uA_fib * a * ends * (0.7 + 0.3 * vT) * mix(1.0, 0.7, vB));
        }`
    });
    this.add(new THREE.Mesh(this.strip(this.n(180, 90), PER * 2), fibMat), 'frame', -799);

    /* 3) جسيمات دافئة تنجرف بين الحواجز ثم حول الألياف كأيونات تنطلق ببطء */
    const NM = this.n(700, 260);
    const pg = this.points(NM, {
      aP: [3, (i, o) => { const v = this.screen(tall ? (r() - 0.5) * 0.7 : i % 2 ? 0.55 + r() * 0.6 : -1.1 + r() * 0.75, tall ? (i % 2 ? -1 : 1) * (0.35 + r() * 0.7) : (r() - 0.5) * 2.3, -15 - r() * 12); o[0] = v.x; o[1] = v.y; o[2] = v.z; }],
      aR: [3, (i, o) => { o[0] = r(); o[1] = r(); o[2] = i % 2; }]
    });
    const moteMat = this.mat({
      vertex: /* glsl */`
        attribute vec3 aP; attribute vec3 aR; varying float vA; varying float vK;
        void main(){
          float f = fract(uTime / (22.0 + 16.0 * aR.x) + aR.y);
          vec3 q = vec3(aP.xy * 0.13, uTime * 0.02 + aR.x * 4.0);
          vec3 p = aP + vec3(snoise(q), 0.0, snoise(q.yzx)) * 1.3 + vec3(0.0, (f - 0.5) * 3.4, 0.0);
          vA = sin(3.14159 * f) * (0.35 + 0.65 * aR.x); vK = aR.z;
          gl_Position = bgProject(p);
          gl_PointSize = bgPointSize(0.09 + 0.09 * aR.x * aR.x);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_mote; uniform vec3 uC_mote2; uniform float uA_mote; varying float vA; varying float vK;
        void main(){ gl_FragColor = bgSprite(mix(uC_mote, uC_mote2, vK), uA_mote * vA); }`
    });
    this.add(this.counted(new THREE.Points(pg, moteMat), NM), 'frame', -790);
  }
}
