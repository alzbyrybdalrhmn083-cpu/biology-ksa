/* ==========================================================================
 * العالم 28 (الأحياء 2-2، الفصل 8): كروموسومات
 * كروموسومات متضاعفة (كروماتيدان شقيقان يلتقيان عند السنترومير) شبه شفافة بأشرطة ناعمة،
 * تدور ببطء شديد حول الكتاب، وخيوط كروماتين رفيعة تتمايل خلفها، وحبيبات تسبح في السائل النووي.
 * 3 استدعاءات رسم: الكروموسومات (InstancedMesh)، الخيوط (شريط واحد)، الحبيبات (Points).
 * ========================================================================== */
import { ChapterEnvironment } from '../../ChapterEnvironment.js';
const THREE = window.THREE;

/* أنبوبان (كروماتيدان) في هندسة واحدة: aT = (موضع على الطول -1..1، زاوية، الجانب ±1) */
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

export default class ChromosomesWorld extends ChapterEnvironment {
  constructor() { super(28); }
  build(ctx) {
    const r = this.rand, tall = ctx.camera.aspect < 1, rnd = k => (r() - 0.5) * 2 * k;
    this.color('a', '#7F6BFF', '#6248E0'); this.color('b', '#FF7DBE', '#CF4796'); this.color('rim', '#E2DAFF', '#3E2F94'); this.alpha('chr', 0.62, 0.66);
    this.color('thread', '#8FA2FF', '#7B6CC4'); this.alpha('thread', 0.34, 0.26);
    this.color('mote', '#CFC4FF', '#6A58BE'); this.color('mote2', '#FFB3DA', '#B95A94'); this.alpha('mote', 0.7, 0.3);

    /* [x, y, z, نصف الطول, ميل, اللون 0..1, موضع السنترومير] حول الكتاب لا فوقه */
    const spots = tall ? [
      [-0.30, 0.78, -19, 1.75, 0.5, 0, 0.1], [0.24, 0.72, -23, 2.1, -0.4, 1, -0.25], [-0.02, 1.0, -29, 1.7, 1.2, 0.3, 0.2], [0.26, -0.72, -20, 1.7, 0.35, 0.8, 0.0], [-0.24, -0.74, -23, 2.1, -0.6, 0.1, 0.3], [0.02, -1.0, -29, 1.7, 1.1, 1, -0.1]
    ] : [
      [-0.90, 0.50, -19, 2.3, 0.45, 0, 0.12], [-0.86, -0.56, -20, 2.1, -0.55, 1, -0.28], [-0.55, 0.99, -28, 1.8, 1.25, 0.4, 0.1], [-0.52, -1.02, -27, 1.7, 1.0, 0.1, 0.3], [-1.20, -0.04, -30, 2.2, 0.15, 0.7, 0.0],
      [0.90, 0.54, -20, 2.25, -0.42, 1, 0.2], [0.86, -0.54, -19, 2.2, 0.6, 0.05, -0.15], [0.52, 1.02, -29, 1.7, -1.1, 0, 0.25], [0.55, -1.02, -28, 1.8, -1.2, 0.8, 0.0], [1.20, 0.0, -31, 2.2, -0.2, 0.3, 0.3], [0.02, 1.08, -33, 1.7, 1.5, 0.9, -0.2]
    ];
    const NC = spots.length, geo = chromatids(this.n(56, 34), this.n(24, 14));
    this.instAttrs(geo, NC, {
      aC: [4, (i, o) => { const s = spots[i], p = this.screen(s[0] + rnd(0.02), s[1] + rnd(0.03), s[2]); o[0] = p.x; o[1] = p.y; o[2] = p.z; o[3] = s[3]; }],
      aQ: [4, (i, o) => { o[0] = spots[i][4]; o[1] = spots[i][5]; o[2] = spots[i][6]; o[3] = r() * 40; }]
    });
    const chrMat = this.mat({
      vertexHead: /* glsl */`
        vec3 mid(float s, float side, vec4 q){
          float d = s - q.z, sp = sqrt(d * d + 0.012) - 0.11;
          return vec3(side * (0.115 + 0.30 * sp) + 0.05 * sin(s * 2.6 + q.w) + 0.02 * sin(uTime * 0.22 + s * 3.0 + q.w), s, side * 0.05 * sin(s * 3.0 + q.w * 1.3));
        }
        float rad(float s, vec4 q){ float d = s - q.z; return 0.155 * sqrt(max(0.0, 1.0 - pow(abs(s), 9.0))) * (1.0 - 0.36 * exp(-d * d * 55.0)) * (1.0 + 0.045 * sin(s * 34.0 + q.w)); }`,
      vertex: /* glsl */`
        attribute vec3 aT; attribute vec4 aC; attribute vec4 aQ; varying float vN; varying float vLit; varying float vS; varying vec4 vQ; varying float vZ;
        void main(){
          float s = aT.x, e = 0.02; vec3 m = mid(s, aT.z, aQ), T = normalize(mid(s + e, aT.z, aQ) - mid(s - e, aT.z, aQ));
          vec3 X = normalize(cross(T, vec3(0.0, 0.0, 1.0))), Z = cross(X, T), rd = X * cos(aT.y) + Z * sin(aT.y);
          float R = rad(s, aQ), dR = (rad(min(s + e, 1.0), aQ) - rad(max(s - e, -1.0), aQ)) / (2.0 * e);
          vec3 n = normalize(rd - T * clamp(dR, -6.0, 6.0)), p = m + rd * R;
          float a = aQ.x + 0.10 * sin(uTime * 0.05 + aQ.w), y = 0.55 * sin(uTime * 0.036 + aQ.w * 1.7), ca = cos(a), sa = sin(a), cy = cos(y), sy = sin(y);
          p = vec3(cy * p.x + sy * p.z, p.y, cy * p.z - sy * p.x); n = vec3(cy * n.x + sy * n.z, n.y, cy * n.z - sy * n.x);
          p = vec3(ca * p.x - sa * p.y, sa * p.x + ca * p.y, p.z); n = vec3(ca * n.x - sa * n.y, sa * n.x + ca * n.y, n.z);
          vec3 c = aC.xyz + vec3(sin(uTime * 0.046 + aQ.w), cos(uTime * 0.039 + aQ.w * 1.6), 0.0) * 0.4;
          vec4 mv = modelViewMatrix * vec4(c + p * aC.w, 1.0); vec3 vn = normalize(normalMatrix * n);
          vN = clamp(dot(vn, normalize(-mv.xyz)), 0.0, 1.0); vLit = 0.5 + 0.5 * dot(vn, normalize(vec3(-0.45, 0.75, 0.45))); vS = s; vQ = aQ; vZ = aC.z < -27.0 ? 0.55 : 1.0;
          gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_a; uniform vec3 uC_b; uniform vec3 uC_rim; uniform float uA_chr; varying float vN; varying float vLit; varying float vS; varying vec4 vQ; varying float vZ;
        void main(){
          float rim = pow(1.0 - vN, 1.8), edge = smoothstep(0.0, 0.16, vN), band = smoothstep(-0.15, 0.45, snoise(vec3(vS * 4.6, vQ.w, 0.5)));
          float d = vS - vQ.z, cen = exp(-d * d * 90.0);
          vec3 c = mix(uC_a, uC_b, clamp(vQ.y + 0.18 * (band - 0.5), 0.0, 1.0)); c = mix(c, uC_rim, clamp(0.7 * rim + 0.45 * cen, 0.0, 1.0));
          float a = 0.20 + 0.36 * vLit * vLit + 0.24 * band + 0.42 * rim + 0.25 * cen;
          gl_FragColor = bgOut(c, uA_chr * a * edge * vZ);
        }`
    });
    this.add(this.instanced(geo, chrMat, NC), 'frame', -800);

    /* خيوط الكروماتين: منحنيات طويلة رفيعة تتمايل في العمق */
    const NT = this.n(14, 7), sg = this.strip(this.n(150, 80), NT), P = [], Q = [];
    for (let i = 0; i < 14; i++) { const sd = i % 2 ? 1 : -1, v = this.screen(tall ? rnd(0.5) : sd * (0.62 + r() * 0.5), tall ? sd * (0.55 + r() * 0.45) : rnd(0.9), -24 - r() * 9); P.push(new THREE.Vector4(v.x, v.y, v.z, r() * 6.283)); Q.push(new THREE.Vector2(r() * 30, 4.5 + r() * 4)); }
    const threadMat = this.mat({
      uniforms: { uP: { value: P }, uQ: { value: Q } }, side: THREE.DoubleSide,
      vertexHead: /* glsl */`
        uniform vec4 uP[14]; uniform vec2 uQ[14];
        vec3 thr(int i, float s){
          vec4 p = uP[0]; vec2 q = uQ[0]; for (int k = 0; k < 14; k++) if (k == i) { p = uP[k]; q = uQ[k]; }
          float u = (s - 0.5) * 2.0, t = uTime * 0.05 + q.x; vec2 d = vec2(cos(p.w), sin(p.w)), n = vec2(-d.y, d.x);
          float w = 1.1 * sin(u * 4.2 + t) + 0.6 * sin(u * 9.0 - t * 1.4 + q.x) + 0.22 * sin(u * 21.0 + q.x);
          return p.xyz + vec3(d * u * q.y + n * w, 0.5 * sin(u * 5.0 + q.x));
        }`,
      vertex: /* glsl */`
        attribute float aS; attribute float aSide; attribute float aId; varying float vS; varying float vSide;
        void main(){
          int i = int(aId + 0.1); vec3 p = thr(i, aS), t = normalize(thr(i, aS + 0.004) - p), n = normalize(cross(t, vec3(0.0, 0.0, 1.0)));
          vS = aS; vSide = aSide; gl_Position = bgProject(p + n * aSide * 0.075);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_thread; uniform float uA_thread; varying float vS; varying float vSide;
        void main(){ float e = 1.0 - vSide * vSide, bead = 0.65 + 0.35 * sin(vS * 230.0); gl_FragColor = bgOut(uC_thread, uA_thread * e * bead * sin(3.14159 * vS)); }`
    });
    this.add(new THREE.Mesh(sg, threadMat), 'frame', -805);

    const NM = this.n(420, 170), pg = this.points(NM, {
      aP: [3, (i, o) => { const sd = i % 2 ? 1 : -1, v = this.screen(tall ? rnd(0.5) : sd * (0.5 + r() * 0.7), tall ? sd * (0.48 + r() * 0.6) : rnd(1.15), -14 - r() * 16); o[0] = v.x; o[1] = v.y; o[2] = v.z; }],
      aR: [3, (i, o) => { o[0] = r(); o[1] = r(); o[2] = r() < 0.3 ? 1 : 0; }]
    });
    const moteMat = this.mat({
      vertex: /* glsl */`
        attribute vec3 aP; attribute vec3 aR; varying float vA; varying float vK;
        void main(){
          float f = fract(uTime / (28.0 + 18.0 * aR.x) + aR.y);
          vec3 q = vec3(aP.xy * 0.11, uTime * 0.015 + aR.x * 5.0), p = aP + vec3(snoise(q), snoise(q.yzx), 0.0) * 1.8;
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
