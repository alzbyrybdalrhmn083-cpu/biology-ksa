/* ==========================================================================
 * العالم 23 (الأحياء 2-2، الفصل 3): جريان خلايا الدم
 * وعاءان شفافان ينحنيان حول الكتاب، تجري فيهما خلايا دم حمراء (قرص مقعر الوجهين)
 * ببطء، أسرع في المحور وأبطأ عند الجدار، ومعها خلايا بيضاء قليلة وصفائح دقيقة.
 * 4 استدعاءات رسم: الجدار (شريط)، الخلايا الحمراء، الخلايا البيضاء (InstancedMesh)، الصفائح (Points).
 * ========================================================================== */
import { ChapterEnvironment } from '../../ChapterEnvironment.js';
const THREE = window.THREE;

/* محور كل وعاء منحنى Bezier تكعيبي. st: الموضع على المحور، off: الإزاحة داخل المقطع */
const FLOW_GLSL = /* glsl */`
uniform vec3 uP0[2]; uniform vec3 uP1[2]; uniform vec3 uP2[2]; uniform vec3 uP3[2]; uniform vec2 uRad;
void axis(float b, float s, out vec3 C, out vec3 T, out vec3 N, out vec3 B, out float R){
  vec3 a = uP0[0], m = uP1[0], n = uP2[0], c = uP3[0]; R = uRad.x;
  if (b > 0.5) { a = uP0[1]; m = uP1[1]; n = uP2[1]; c = uP3[1]; R = uRad.y; }
  float u = 1.0 - s;
  C = u * u * u * a + 3.0 * u * u * s * m + 3.0 * u * s * s * n + s * s * s * c;
  T = normalize(3.0 * u * u * (m - a) + 6.0 * u * s * (n - m) + 3.0 * s * s * (c - n));
  N = normalize(cross(T, vec3(0.0, 0.0, 1.0))); B = cross(T, N);
  /* نبض لطيف يمر على طول الوعاء */
  R *= 1.0 + 0.05 * sin(6.28318 * (s * 1.4 - uTime / 9.0));
}
/* مسار حلقي: x الطور، y بعد الجسيم عن المحور، z زاويته، w سرعته */
vec3 ride(float b, vec4 k, float per, out float s, out vec3 T, out vec3 N, out vec3 B){
  float v = 1.0 - 0.45 * k.y * k.y;
  s = fract(k.x + uTime * v * k.w / per);
  vec3 C; float R; axis(b, s, C, T, N, B, R);
  float th = k.z + 0.25 * sin(uTime * 0.07 + k.x * 9.0);
  return C + (N * cos(th) + B * sin(th)) * k.y * R * 0.84;
}
float ends(float s){ return smoothstep(0.0, 0.07, s) * (1.0 - smoothstep(0.93, 1.0, s)); }
`;
/* تدوير حول محور */
const SPIN_GLSL = /* glsl */`
vec3 spin(vec3 p, vec3 ax, float a){ float c = cos(a), s = sin(a); return p * c + cross(ax, p) * s + ax * dot(ax, p) * (1.0 - c); }
`;

export default class BloodFlowWorld extends ChapterEnvironment {
  constructor() { super(23); }
  build(ctx) {
    const r = this.rand, tall = ctx.camera.aspect < 1;
    this.color('red', '#E0384A', '#D2475A'); this.color('rim', '#FF9A86', '#8E1B33'); this.alpha('red', tall ? 0.62 : 0.84, tall ? 0.6 : 0.8);
    this.color('wall', '#FF7F86', '#C75B6C'); this.alpha('wall', 0.34, 0.46);
    this.color('white', '#FFE9DC', '#8F6FA8'); this.alpha('white', 0.42, 0.42);
    this.color('plate', '#FFD9A0', '#B0683C'); this.alpha('plate', 0.75, 0.42);

    /* المحوران: على الحاسوب واحد يلتف أعلى اليسار وآخر أسفل اليمين، وعلى الهاتف فوق الكتاب وتحته */
    const L = tall ? [
      [[-0.75, 0.52], [-0.2, 1.0], [0.25, 0.55], [0.75, 0.95], -19],
      [[0.75, -0.62], [0.2, -1.0], [-0.2, -0.55], [-0.75, -0.92], -22]
    ] : [
      [[-1.05, -1.35], [-0.95, 0.1], [-0.72, 0.98], [0.35, 1.28], -16],
      [[1.05, 1.35], [0.92, 0.05], [0.95, -0.85], [-0.45, -1.22], -18]
    ];
    const pt = i => ({ value: L.map(l => this.screen(l[i][0], l[i][1], l[4])) });
    const flow = { uP0: pt(0), uP1: pt(1), uP2: pt(2), uP3: pt(3), uRad: { value: new THREE.Vector2(tall ? 1.35 : 2.0, tall ? 1.5 : 2.15) } };

    /* 1) الجدار: شريط عريض يضيء عند حافتيه */
    const wallMat = this.mat({
      uniforms: flow, vertexHead: FLOW_GLSL, side: THREE.DoubleSide,
      vertex: /* glsl */`
        attribute float aS; attribute float aSide; attribute float aId; varying float vS; varying float vSide; varying float vB;
        void main(){
          vec3 C, T, N, B; float R; axis(aId, aS, C, T, N, B, R);
          vS = aS; vSide = aSide; vB = aId;
          gl_Position = bgProject(C + N * aSide * R * 1.16);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_wall; uniform float uA_wall; varying float vS; varying float vSide; varying float vB;
        void main(){
          float e = abs(vSide), edge = smoothstep(0.72, 0.93, e) * (1.0 - smoothstep(0.93, 1.0, e));
          /* خلايا الجدار الطلائية: ظلال متتابعة خفيفة */
          float cell = 0.72 + 0.28 * sin(vS * 150.0 + sign(vSide) * 1.6);
          float in_ = 0.10 + 0.13 * e * e;
          float a = (edge * cell + in_ * (1.0 - smoothstep(0.93, 1.0, e))) * smoothstep(0.0, 0.12, vS) * (1.0 - smoothstep(0.88, 1.0, vS));
          gl_FragColor = bgOut(uC_wall, uA_wall * a * mix(1.0, 0.75, vB));
        }`
    });
    this.add(new THREE.Mesh(this.strip(this.n(120, 70), 2), wallMat), 'frame', -802);

    /* 2) الخلايا الحمراء: قرص مقعر الوجهين من مقطع دوراني */
    const prof = [], NP = this.n(16, 10);
    for (let i = 0; i <= NP; i++) { const a = Math.PI * i / NP - Math.PI / 2, x = Math.cos(a), h = Math.sin(a); prof.push(new THREE.Vector2(Math.max(1e-3, Math.pow(x, 0.62)), h * (0.13 + 0.62 * Math.pow(x, 1.3)) * 0.62)); }
    const NR = this.n(210, 90), disc = new THREE.LatheGeometry(prof, this.n(28, 18)), wbc = new THREE.SphereGeometry(1, this.n(28, 18), this.n(20, 12)), NW = this.n(7, 4);
    const ride = (i, o) => { o[0] = r(); o[1] = Math.sqrt(r()); o[2] = r() * 6.283; o[3] = 0.85 + r() * 0.3; };
    const ax = (i, o) => { const u = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - u * u); o[0] = q * Math.cos(a); o[1] = q * Math.sin(a); o[2] = u; o[3] = r() * 6.283; };
    this.instAttrs(disc, NR, { aK: [4, ride], aAx: [4, ax], aB: [2, (i, o) => { o[0] = i % 2; o[1] = 0.85 + r() * 0.3; }] });
    const size = tall ? 0.36 : 0.48;
    const redMat = this.mat({
      uniforms: flow, vertexHead: FLOW_GLSL + SPIN_GLSL,
      vertex: /* glsl */`
        attribute vec4 aK; attribute vec4 aAx; attribute vec2 aB; varying float vFr; varying float vLit; varying float vA; varying float vDip;
        void main(){
          vec3 T, N, B; float s; vec3 c = ride(aB.x, aK, 95.0, s, T, N, B);
          float a = aAx.w + uTime * 0.16 * (aK.w - 0.6);
          vec3 p = spin(position, aAx.xyz, a), n = spin(normal, aAx.xyz, a);
          vec4 mv = modelViewMatrix * vec4(c + p * ${size.toFixed(2)} * aB.y, 1.0);
          vec3 vn = normalize(normalMatrix * n);
          float f = dot(vn, normalize(-mv.xyz));
          vFr = 1.0 - abs(f); vLit = 0.5 + 0.5 * dot(vn, normalize(vec3(-0.4, 0.8, 0.5)));
          vDip = smoothstep(0.15, 0.75, length(position.xz));
          vA = ends(s) * mix(1.0, 0.7, aB.x) * smoothstep(-0.05, 0.12, f);
          gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_red; uniform vec3 uC_rim; uniform float uA_red; varying float vFr; varying float vLit; varying float vA; varying float vDip;
        void main(){
          float rim = pow(clamp(vFr, 0.0, 1.0), 2.2);
          vec3 c = mix(uC_red * mix(0.55, 1.12, vLit), uC_rim, 0.55 * rim + 0.22 * vLit * vLit);
          gl_FragColor = bgOut(c, uA_red * vA * (0.34 + 0.42 * vDip * (0.4 + 0.6 * vLit) + 0.45 * rim));
        }`
    });
    this.add(this.counted(this.instanced(disc, redMat, NR), NR), 'frame', -800);

    /* 3) خلايا بيضاء: كرات بسطح متموج ونواة ألين */
    this.instAttrs(wbc, NW, { aK: [4, (i, o) => { o[0] = (i + r() * 0.5) / NW; o[1] = 0.55 + r() * 0.35; o[2] = r() * 6.283; o[3] = 0.6 + r() * 0.15; }], aB: [2, (i, o) => { o[0] = i % 2; o[1] = r() * 20; }] });
    const whiteMat = this.mat({
      uniforms: flow, vertexHead: FLOW_GLSL,
      vertex: /* glsl */`
        attribute vec4 aK; attribute vec2 aB; varying float vFr; varying float vLit; varying float vA; varying vec3 vP;
        void main(){
          vec3 T, N, B; float s; vec3 c = ride(aB.x, aK, 95.0, s, T, N, B);
          vec3 d = normalize(position); float k = snoise(d * 2.6 + vec3(aB.y, uTime * 0.03, 0.0));
          vec3 p = d * (1.0 + 0.09 * k);
          vec4 mv = modelViewMatrix * vec4(c + p * ${(size * 1.45).toFixed(2)}, 1.0); vec3 vn = normalize(normalMatrix * d);
          vFr = 1.0 - max(0.0, dot(vn, normalize(-mv.xyz))); vLit = 0.5 + 0.5 * dot(vn, normalize(vec3(-0.4, 0.8, 0.5))); vP = d + aB.y;
          vA = ends(s); gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_white; uniform float uA_white; varying float vFr; varying float vLit; varying float vA; varying vec3 vP;
        void main(){
          float nuc = smoothstep(0.1, 0.5, snoise(vP * 1.5)) * (1.0 - vFr);
          gl_FragColor = bgOut(uC_white, uA_white * vA * (0.22 + 0.3 * vLit + 0.5 * pow(vFr, 2.0) + 0.3 * nuc));
        }`
    });
    this.add(this.counted(this.instanced(wbc, whiteMat, NW), NW), 'frame', -799);

    /* 4) الصفائح الدموية: نقاط دقيقة تجري مع الدم */
    const NT = this.n(420, 160), pg = this.points(NT, { aK: [4, ride], aB: [2, (i, o) => { o[0] = i % 2; o[1] = r(); }] });
    const plateMat = this.mat({
      uniforms: flow, vertexHead: FLOW_GLSL,
      vertex: /* glsl */`
        attribute vec4 aK; attribute vec2 aB; varying float vA;
        void main(){
          vec3 T, N, B; float s; vec3 p = ride(aB.x, aK, 80.0, s, T, N, B);
          vA = ends(s) * (0.35 + 0.65 * aB.y); gl_Position = bgProject(p); gl_PointSize = bgPointSize(0.10 + 0.10 * aB.y * aB.y);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_plate; uniform float uA_plate; varying float vA;
        void main(){ gl_FragColor = bgSprite(uC_plate, uA_plate * vA); }`
    });
    this.add(this.counted(new THREE.Points(pg, plateMat), NT), 'frame', -790);
  }
}
