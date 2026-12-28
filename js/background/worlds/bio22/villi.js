/* ==========================================================================
 * العالم 24 (الأحياء 2-2، الفصل 4): الخملات المعوية وجسيمات الهرمونات
 * جداران من الأمعاء الدقيقة يلتفان حول الكتاب، تنبت منهما خملات إصبعية تتمايل ببطء،
 * في كل خملة شعيرتان دمويتان ووعاء ليمفي يسري فيها ضوء خافت، والمواد المغذية
 * تنجرف نحوها فتمتص، وبينها جسيمات هرمونات ذهبية قليلة.
 * 3 استدعاءات رسم: بطانة الجدار (شريط)، الخملات (InstancedMesh)، الجسيمات (Points).
 * ========================================================================== */
import { ChapterEnvironment } from '../../ChapterEnvironment.js';
const THREE = window.THREE;

/* محور كل جدار منحنى Bezier تكعيبي، والعمودي عليه N يتجه نحو وسط المشهد */
const WALL_GLSL = /* glsl */`
uniform vec3 uP0[2]; uniform vec3 uP1[2]; uniform vec3 uP2[2]; uniform vec3 uP3[2];
void wall(float b, float s, out vec3 C, out vec3 T, out vec3 N){
  vec3 a = uP0[0], m = uP1[0], n = uP2[0], c = uP3[0];
  if (b > 0.5) { a = uP0[1]; m = uP1[1]; n = uP2[1]; c = uP3[1]; }
  float u = 1.0 - s;
  C = u * u * u * a + 3.0 * u * u * s * m + 3.0 * u * s * s * n + s * s * s * c;
  T = normalize(3.0 * u * u * (m - a) + 6.0 * u * s * (n - m) + 3.0 * s * s * (c - n));
  N = normalize(cross(vec3(0.0, 0.0, 1.0), T));
  /* الحركة الدودية: موجة بطيئة جدا تمر على الجدار */
  C += N * 0.45 * sin(6.28318 * (s * 1.3 - uTime / 38.0) + b * 2.0);
}
float ends(float s){ return smoothstep(0.0, 0.10, s) * (1.0 - smoothstep(0.90, 1.0, s)); }
`;

export default class VilliWorld extends ChapterEnvironment {
  constructor() { super(24); }
  build(ctx) {
    const r = this.rand, tall = ctx.camera.aspect < 1;
    this.color('vil', '#EE6F84', '#CF7486'); this.color('rim', '#FFC9B8', '#8E2F4A'); this.alpha('vil', tall ? 0.66 : 0.98, tall ? 0.58 : 0.82);
    this.color('ves', '#FF5468', '#B3243F'); this.color('lac', '#FFD98A', '#C08A2E');
    this.color('wall', '#C85A74', '#C9788A'); this.alpha('wall', 0.34, 0.34);
    this.color('food', '#8FF0C4', '#2F8F6B'); this.color('horm', '#FFC860', '#B8791A'); this.alpha('mote', 0.75, 0.4);

    const L = tall ? [
      [[0.62, 1.02], [0.2, 1.16], [-0.2, 0.94], [-0.62, 1.10], -20],
      [[-0.62, -1.06], [-0.2, -0.94], [0.2, -1.12], [0.62, -0.98], -21]
    ] : [
      [[-0.62, 1.36], [-1.24, 0.70], [-1.08, -0.98], [0.02, -1.20], -19],
      [[-0.10, -1.24], [1.02, -1.10], [1.26, 0.34], [0.52, 1.36], -20]
    ];
    const pt = i => ({ value: L.map(l => this.screen(l[i][0], l[i][1], l[4])) });
    const W = { uP0: pt(0), uP1: pt(1), uP2: pt(2), uP3: pt(3) };

    /* 1) بطانة الجدار: نسيج طلائي ناعم خلف قواعد الخملات */
    const wallMat = this.mat({
      uniforms: W, vertexHead: WALL_GLSL, side: THREE.DoubleSide,
      vertex: /* glsl */`
        attribute float aS; attribute float aSide; attribute float aId; varying float vS; varying float vSide;
        void main(){
          vec3 C, T, N; wall(aId, aS, C, T, N); vS = aS; vSide = aSide;
          gl_Position = bgProject(C + N * (aSide * 1.9 - 1.5) - vec3(0.0, 0.0, 1.6));
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_wall; uniform float uA_wall; varying float vS; varying float vSide;
        void main(){
          float e = 0.5 + 0.5 * vSide, fold = 0.75 + 0.25 * sin(vS * 60.0 + e * 5.0 + 2.0 * snoise(vec3(vS * 9.0, e * 2.0, 0.0)));
          gl_FragColor = bgOut(uC_wall, uA_wall * fold * ends0(vS) * smoothstep(1.0, 0.45, e) * smoothstep(0.0, 0.25, e));
        }`,
      fragmentHead: 'float ends0(float s){ return smoothstep(0.0, 0.12, s) * (1.0 - smoothstep(0.88, 1.0, s)); }\n'
    });
    this.add(new THREE.Mesh(this.strip(this.n(110, 60), 2), wallMat), 'frame', -802);

    /* 2) الخملات: مقطع دوراني لإصبع بطرف مستدير، ارتفاعه 1 ونصف قطره 1 */
    const prof = [], NP = this.n(26, 16);
    /* نصف النقاط للطرف كي يبقى مستديرا أملس */
    for (let i = 0; i <= NP; i++) { const q = i / NP, e = Math.max(0, q * 2 - 1) * Math.PI / 2, y = q < 0.5 ? q * 1.72 : 0.86 + 0.14 * Math.sin(e); prof.push(new THREE.Vector2(Math.max(1e-3, Math.cos(e) * (1.12 - 0.34 * y + 0.20 * Math.sin(y * 3.0))), y)); }
    const NV = tall ? 64 : this.n(150, 72), fin = new THREE.LatheGeometry(prof, this.n(24, 20)), order = [];
    for (let i = 0; i < NV; i++) order.push(i);
    for (let i = NV - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
    this.instAttrs(fin, NV, {
      /* aV: الموضع على الجدار، الجدار، الصف (0 أمامي .. 1 خلفي)، بذرة */
      aV: [4, (i, o) => { const k = order[i], half = NV / 2, b = k % 2, n = Math.floor(k / 2), row = n % 3; o[0] = 0.03 + 0.94 * (n + 0.5 + (r() - 0.5) * 0.7) / half; o[1] = b; o[2] = row / 2; o[3] = r(); }],
      aH: [2, (i, o) => { o[0] = (tall ? 2.5 : 3.7) * (0.72 + r() * 0.5); o[1] = (tall ? 0.40 : 0.54) * (0.85 + r() * 0.3); }]
    });
    const vilMat = this.mat({
      uniforms: W, vertexHead: WALL_GLSL,
      vertex: /* glsl */`
        attribute vec4 aV; attribute vec2 aH; varying float vFr; varying float vLit; varying float vY; varying float vX; varying float vA; varying float vPh; varying float vFront;
        void main(){
          vec3 C, T, N; wall(aV.y, aV.x, C, T, N); vec3 Z = vec3(0.0, 0.0, 1.0);
          float y = position.y, lean = (aV.w - 0.5) * 0.7 + 0.16 * sin(uTime * 0.21 + aV.x * 14.0 + aV.w * 3.0), fw = 0.25 * sin(aV.w * 40.0) + 0.08 * sin(uTime * 0.17 + aV.w * 9.0);
          /* انحناء يزداد نحو الطرف */
          vec3 axis = C + N * (y * aH.x - 0.3) + T * lean * y * y * aH.x * 0.55 + Z * (fw * y * y * aH.x * 0.5 - aV.z * 3.4);
          vec3 D = normalize(N + T * lean * y * 1.1 + Z * fw * y), S = normalize(cross(D, Z)), F = cross(S, D);
          vec3 rd = S * position.x + F * position.z;
          float puff = 1.0 + 0.07 * sin(y * 16.0 - uTime * 0.35 + aV.w * 20.0);
          vec4 mv = modelViewMatrix * vec4(axis + rd * aH.y * puff, 1.0);
          vec3 n = normalize(S * normal.x + F * normal.z + D * normal.y), vn = normalize(normalMatrix * n);
          float f = dot(vn, normalize(-mv.xyz));
          vFr = 1.0 - abs(f); vLit = 0.5 + 0.5 * dot(vn, normalize(vec3(-0.45, 0.75, 0.45)));
          vX = dot(vn, normalize(normalMatrix * S)); vY = y; vPh = aV.w; vFront = smoothstep(-0.08, 0.10, f);
          vA = ends(aV.x) * mix(1.0, 0.42, aV.z) * vFront;
          gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_vil; uniform vec3 uC_rim; uniform vec3 uC_ves; uniform vec3 uC_lac; uniform float uA_vil;
        varying float vFr; varying float vLit; varying float vY; varying float vX; varying float vA; varying float vPh; varying float vFront;
        void main(){
          float rim = pow(clamp(vFr, 0.0, 1.0), 2.0), base = smoothstep(0.0, 0.22, vY), tip = smoothstep(0.62, 1.0, vY);
          /* شعيرتان دمويتان تلتقيان قرب الطرف، وبينهما الوعاء الليمفي */
          float w = 0.44 * sqrt(max(0.0, 1.0 - smoothstep(0.55, 0.90, vY))), cap = exp(-pow((abs(vX) - w) * 8.5, 2.0)) * (1.0 - smoothstep(0.86, 0.93, vY));
          float lac = exp(-pow(vX * 8.0, 2.0)) * (1.0 - smoothstep(0.55, 0.72, vY));
          float dir = vX > 0.0 ? 1.0 : -1.0, run = pow(0.5 + 0.5 * sin(6.28318 * (vY * 1.2 - dir * uTime / 13.0) + vPh * 30.0), 3.0);
          /* خلايا الطلائية: حبيبات دقيقة على السطح */
          float cell = 0.94 + 0.06 * sin(vY * 70.0 + 2.0 * sin(vX * 7.0 + vPh * 9.0));
          vec3 c = mix(uC_vil * mix(0.72, 1.12, vLit), uC_rim, clamp(0.62 * rim + 0.25 * tip * vLit, 0.0, 1.0));
          c = mix(c, uC_ves, 0.85 * cap); c = mix(c, uC_lac, 0.75 * lac);
          float a = (0.20 + 0.26 * vLit * vLit + 0.52 * rim + 0.12 * tip) * cell + 0.42 * cap * (0.40 + 0.80 * run) + 0.26 * lac * (0.6 + 0.4 * run);
          gl_FragColor = bgOut(c, uA_vil * vA * a * base);
        }`
    });
    this.add(this.counted(this.instanced(fin, vilMat, NV), NV), 'frame', -800);

    /* 3) جسيمات: مواد مغذية تنجرف نحو الخملات، وهرمونات ذهبية أكبر وأبطأ */
    const NM = this.n(620, 220);
    const pg = this.points(NM, {
      aV: [4, (i, o) => { o[0] = 0.04 + 0.92 * r(); o[1] = i % 2; o[2] = r(); o[3] = r(); }],
      aR: [2, (i, o) => { o[0] = r(); o[1] = r() < 0.2 ? 1 : 0; }]
    });
    const moteMat = this.mat({
      uniforms: W, vertexHead: WALL_GLSL,
      vertex: /* glsl */`
        attribute vec4 aV; attribute vec2 aR; varying float vA; varying float vK;
        void main(){
          vec3 C, T, N; wall(aV.y, aV.x, C, T, N);
          float f = fract(uTime / (30.0 + 24.0 * aV.z) + aV.w), far = ${tall ? '4.6' : '7.2'};
          vec3 q = vec3(aV.x * 6.0, uTime * 0.02, aR.x * 7.0);
          vec3 p = C + N * mix(far * (0.65 + 0.5 * aV.z), 1.5 + 1.6 * aR.x, f) + T * (1.5 * snoise(q) + aR.y * f * 2.0) + vec3(0.0, 0.0, (aR.x - 0.5) * 5.0);
          vA = ends(aV.x) * smoothstep(0.0, 0.2, f) * (1.0 - smoothstep(0.82, 1.0, f)) * (0.35 + 0.65 * aR.x); vK = aR.y;
          gl_Position = bgProject(p); gl_PointSize = bgPointSize(mix(0.09 + 0.11 * aR.x * aR.x, 0.26, aR.y));
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_food; uniform vec3 uC_horm; uniform float uA_mote; varying float vA; varying float vK;
        void main(){ gl_FragColor = bgSprite(mix(uC_food, uC_horm, vK), uA_mote * vA); }`
    });
    this.add(this.counted(new THREE.Points(pg, moteMat), NM), 'frame', -790);
  }
}
