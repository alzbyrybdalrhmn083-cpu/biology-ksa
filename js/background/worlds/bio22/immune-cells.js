/* ==========================================================================
 * العالم 26 (الأحياء 2-2، الفصل 6): خلايا المناعة
 * خلايا ليمفية مستديرة بنواة كبيرة، وخلايا أكولة تمد أقدامها ببطء، وأجسام مضادة
 * على شكل Y تنجرف بينها، ومولدات ضد دقيقة تتوهج في السائل.
 * 3 استدعاءات رسم: الخلايا والأجسام المضادة (InstancedMesh)، الجسيمات (Points).
 * ========================================================================== */
import { ChapterEnvironment } from '../../ChapterEnvironment.js';
const THREE = window.THREE;

export default class ImmuneCellsWorld extends ChapterEnvironment {
  constructor() { super(26); }
  build(ctx) {
    const r = this.rand, tall = ctx.camera.aspect < 1, rnd = k => (r() - 0.5) * 2 * k;
    this.color('lym', '#3FA9D8', '#3C8FA6'); this.color('mac', '#8E7BE8', '#8375BE'); this.color('rim', '#BFF4FF', '#175E70'); this.alpha('cell', 0.56, 0.54);
    this.color('ab', '#8FE9E0', '#1F8E98'); this.color('ab2', '#FFD98A', '#B0782A'); this.alpha('ab', 0.62, 0.5);
    this.color('mote', '#A6F0F4', '#2A8796'); this.color('mote2', '#FFB27A', '#C2703A'); this.alpha('mote', 0.7, 0.32);

    /* الخلايا حول الكتاب: [x, y, z, نصف القطر, النوع] والنوع 1 خلية أكولة */
    const spots = tall ? [
      [-0.30, 0.78, -19, 1.35, 0], [0.20, 0.72, -23, 1.8, 1], [-0.04, 1.0, -29, 1.4, 0], [0.24, -0.70, -20, 1.3, 0], [-0.22, -0.72, -23, 1.85, 1], [0.04, -0.98, -29, 1.4, 0]
    ] : [
      [-0.92, 0.58, -19, 1.65, 0], [-0.95, -0.50, -21, 2.5, 1], [-0.62, 0.98, -28, 1.7, 0], [-0.60, -0.98, -26, 1.45, 0], [-1.18, 0.06, -30, 1.8, 0],
      [0.86, 0.56, -21, 2.45, 1], [0.80, -0.66, -18, 1.55, 0], [0.56, 1.0, -28, 1.6, 0], [0.60, -1.02, -29, 1.8, 0], [1.18, -0.05, -31, 1.7, 0], [0.05, 1.05, -33, 1.5, 0]
    ];
    const NC = spots.length, geo = new THREE.SphereGeometry(1, this.n(64, 36), this.n(44, 26));
    this.instAttrs(geo, NC, {
      aC: [4, (i, o) => { const p = this.screen(spots[i][0] + rnd(0.03), spots[i][1] + rnd(0.04), spots[i][2]); o[0] = p.x; o[1] = p.y; o[2] = p.z; o[3] = spots[i][3]; }],
      aQ: [3, (i, o) => { o[0] = r() * 40; o[1] = spots[i][4]; o[2] = spots[i][2] < -27 ? 0.6 : 1; }]
    });
    /* سطح متموج: الليمفية بزغابات قصيرة، والأكولة بأقدام طويلة تتحرك ببطء */
    const HEAD = /* glsl */`
      float skin(vec3 d, vec3 q){
        float s = q.x, fine = 0.035 * snoise(d * 5.5 + s) + 0.03 * snoise(d * 2.0 + vec3(s, uTime * 0.05, 0.0));
        float f = snoise(d * 1.35 + vec3(s, uTime * 0.035, 1.7)), g = snoise(d * 3.0 + vec3(0.0, s, uTime * 0.045));
        return 1.0 + fine + q.y * (0.34 * smoothstep(0.05, 0.75, f) - 0.10 + 0.10 * g);
      }`;
    const cellMat = this.mat({
      vertexHead: HEAD,
      vertex: /* glsl */`
        attribute vec4 aC; attribute vec3 aQ; varying float vN; varying float vLit; varying vec3 vP; varying vec3 vQ;
        void main(){
          vec3 d = normalize(position), up = abs(d.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), a = normalize(cross(up, d)), b = cross(d, a);
          float h = skin(d, aQ), e = 0.07; vec3 da = normalize(d + a * e), db = normalize(d + b * e);
          vec3 p = d * h, n = normalize(cross(da * skin(da, aQ) - p, db * skin(db, aQ) - p));
          vec3 c = aC.xyz + vec3(sin(uTime * 0.05 + aQ.x), cos(uTime * 0.043 + aQ.x * 1.7), 0.0) * 0.35;
          vec4 mv = modelViewMatrix * vec4(c + p * aC.w, 1.0); vec3 vn = normalize(normalMatrix * n);
          vN = clamp(dot(vn, normalize(-mv.xyz)), 0.0, 1.0); vLit = 0.5 + 0.5 * dot(vn, normalize(vec3(-0.45, 0.75, 0.45))); vP = d; vQ = aQ;
          gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_lym; uniform vec3 uC_mac; uniform vec3 uC_rim; uniform float uA_cell; varying float vN; varying float vLit; varying vec3 vP; varying vec3 vQ;
        void main(){
          float rim = pow(1.0 - vN, 2.0), edge = smoothstep(0.0, 0.14, vN);
          /* النواة: كبيرة مستديرة في الليمفية، وأصغر منحنية في الأكولة، بحبيبات داكنة وفاتحة */
          float bend = vQ.y * 0.16 * sin(vP.x * 3.0 + vQ.x), nuc = smoothstep(mix(0.60, 0.78, vQ.y), mix(0.70, 0.87, vQ.y), vN + bend), gr = snoise(vP * 5.0 + vQ.x);
          float a = 0.20 + 0.26 * vLit * vLit + 0.62 * rim + nuc * (0.24 + 0.14 * gr);
          vec3 c = mix(uC_lym, uC_mac, vQ.y); c = mix(c, uC_rim, clamp(0.75 * rim + 0.25 * nuc * (0.5 + 0.5 * gr), 0.0, 1.0));
          gl_FragColor = bgOut(c, uA_cell * a * edge * vQ.z);
        }`
    });
    this.add(this.instanced(geo, cellMat, NC), 'frame', -800);

    /* الأجسام المضادة: حرف Y من كبسولات مسطحة ناعمة (رباعي واحد لكل جسم، والشكل في المظلل) */
    const NA = this.n(46, 22), quad = new THREE.PlaneGeometry(2, 2);
    this.instAttrs(quad, NA, {
      aP: [4, (i, o) => { const sd = i % 2 ? 1 : -1, v = this.screen(tall ? rnd(0.5) : sd * (0.56 + r() * 0.6), tall ? sd * (0.5 + r() * 0.55) : rnd(1.1), -14 - r() * 15); o[0] = v.x; o[1] = v.y; o[2] = v.z; o[3] = r() * 6.283; }],
      aR: [3, (i, o) => { o[0] = r(); o[1] = r(); o[2] = r() < 0.28 ? 1 : 0; }]
    });
    const abMat = this.mat({
      side: THREE.DoubleSide,
      vertex: /* glsl */`
        attribute vec4 aP; attribute vec3 aR; varying vec2 vU; varying float vA; varying float vK;
        void main(){
          vec3 q = vec3(aP.xy * 0.1, uTime * 0.014 + aR.x * 5.0), c = aP.xyz + vec3(snoise(q), snoise(q.yzx), 0.0) * 1.5;
          float a = aP.w + uTime * 0.045 * (aR.x - 0.5) + 0.3 * sin(uTime * 0.11 + aP.w), tilt = 0.78 + 0.22 * sin(uTime * 0.09 + aR.y * 6.0), s = 0.52 + 0.30 * aR.y;
          vec2 p = vec2(position.x * tilt, position.y); p = vec2(cos(a) * p.x - sin(a) * p.y, sin(a) * p.x + cos(a) * p.y) * s;
          vU = position.xy; vK = aR.z; vA = 0.5 + 0.5 * aR.x; gl_Position = bgProject(c + vec3(p, 0.0));
        }`,
      fragmentHead: /* glsl */`
        float cap(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)); }`,
      fragment: /* glsl */`
        uniform vec3 uC_ab; uniform vec3 uC_ab2; uniform float uA_ab; varying vec2 vU; varying float vA; varying float vK;
        void main(){
          vec2 p = vec2(abs(vU.x), vU.y);
          float h = min(cap(p, vec2(0.13, -0.78), vec2(0.13, -0.08)), cap(p, vec2(0.16, 0.02), vec2(0.60, 0.62))), l = cap(p, vec2(0.50, 0.10), vec2(0.82, 0.52));
          float d = min(h, l), body = smoothstep(0.125, 0.085, d), core = smoothstep(0.10, 0.0, d), halo = exp(-d * 8.0) * 0.22 * (1.0 - smoothstep(0.75, 1.0, length(vU)));
          gl_FragColor = bgOut(mix(uC_ab, uC_ab2, vK), uA_ab * vA * (body * (0.45 + 0.55 * core) * (l < h ? 0.72 : 1.0) + halo));
        }`
    });
    this.add(this.counted(this.instanced(quad, abMat, NA), NA), 'frame', -795);

    /* مولدات ضد وجزيئات في السائل */
    const NM = this.n(460, 180), pg = this.points(NM, {
      aP: [3, (i, o) => { const sd = i % 2 ? 1 : -1, v = this.screen(tall ? rnd(0.5) : sd * (0.5 + r() * 0.7), tall ? sd * (0.48 + r() * 0.6) : rnd(1.15), -14 - r() * 16); o[0] = v.x; o[1] = v.y; o[2] = v.z; }],
      aR: [3, (i, o) => { o[0] = r(); o[1] = r(); o[2] = r() < 0.3 ? 1 : 0; }]
    });
    const moteMat = this.mat({
      vertex: /* glsl */`
        attribute vec3 aP; attribute vec3 aR; varying float vA; varying float vK;
        void main(){
          float f = fract(uTime / (26.0 + 18.0 * aR.x) + aR.y);
          vec3 q = vec3(aP.xy * 0.11, uTime * 0.016 + aR.x * 5.0), p = aP + vec3(snoise(q), snoise(q.yzx), 0.0) * 1.8;
          vA = sin(3.14159 * f) * (0.3 + 0.7 * aR.x); vK = aR.z;
          gl_Position = bgProject(p); gl_PointSize = bgPointSize(0.07 + 0.10 * aR.x * aR.x + 0.05 * aR.z);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_mote; uniform vec3 uC_mote2; uniform float uA_mote; varying float vA; varying float vK;
        void main(){ gl_FragColor = bgSprite(mix(uC_mote, uC_mote2, vK), uA_mote * vA); }`
    });
    this.add(this.counted(new THREE.Points(pg, moteMat), NM), 'frame', -790);
  }
}
