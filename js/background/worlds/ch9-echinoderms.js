/* ==========================================================================
 * الفصل 9 — شوكيات الجلد والحبليات اللافقارية: قاع بحر مضاء بالشمس.
 * الأرضية تصبح رملاً بانعكاسات ماء متحركة (OrganicGround: uCaustic = 1)،
 * أنماط تناظر خماسي مضيئة (نجم البحر، دولار الرمل، وردة قنفذ البحر) حول
 * الكتاب لا تحته، أشواك قنافذ تتمايل، ثلج بحري يتساقط، وسهيمات (Amphioxus)
 * شفافة نحيلة تنزلق في الطبقة الوسطى. 4 استدعاءات رسم.
 * ========================================================================== */
import { ChapterEnvironment, ASPECT_NOMINAL } from '../ChapterEnvironment.js';
const THREE = window.THREE;

export default class EchinodermWorld extends ChapterEnvironment {
  constructor() { super(9); }
  build() {
    const r = this.rand, A = ASPECT_NOMINAL;
    this.color('ros0', '#FF9B6A', '#C4552A'); this.color('ros1', '#FFD1A1', '#C4552A'); this.alpha('ros', 0.75, 0.30);
    this.color('spine', '#E8A0FF', '#7A3F8A'); this.alpha('spine', 0.5, 0.28);
    this.color('snow', '#DFF8FF', '#3F7F8A'); this.alpha('snow', 0.55, 0.22);
    this.color('lance', '#BFF6FF', '#2C7F8C'); this.alpha('lance', 0.4, 0.22);

    /* 1) أنماط التناظر الخماسي: ملصقات على القاع حول الكتاب */
    const NR = this.n(7, 4);
    const spots = [[-6.1, -0.8, 1.5, 0], [6.3, 0.4, 1.3, 1], [-5.0, -4.6, 1.1, 2], [5.3, -4.7, 1.2, 0], [0.4, -5.7, 1.0, 1], [-6.6, 2.3, 1.0, 2], [6.7, 2.5, 1.1, 0]];
    const qg = new THREE.PlaneGeometry(2, 2);
    this.instAttrs(qg, NR, { aR: [4, (i, o) => { const s = spots[i]; o[0] = s[0]; o[1] = s[1]; o[2] = s[2]; o[3] = s[3] + r() * 0.5; }] });
    const rMat = this.mat({
      vertex: /* glsl */`
        attribute vec4 aR; varying vec2 vUv; varying float vType; varying float vSeed;
        void main(){
          float rot = fract(aR.w) * 6.28 + uTime * 0.01;
          vec2 q = vec2(position.x * cos(rot) - position.y * sin(rot), position.x * sin(rot) + position.y * cos(rot)) * aR.z;
          vUv = position.xy; vType = floor(aR.w); vSeed = fract(aR.w);
          gl_Position = bgProject(vec3(aR.x + q.x, -0.585, aR.y + q.y));
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_ros0; uniform vec3 uC_ros1; uniform float uA_ros; varying vec2 vUv; varying float vType; varying float vSeed;
        void main(){
          float rr = length(vUv); if (rr > 1.0) discard;
          float th = atan(vUv.y, vUv.x);
          float arm = floor(mod((th + 3.14159) / 6.28318 * 5.0 + 0.5, 5.0));
          float chase = exp(-pow(mod(arm - uTime / 6.0 * 5.0 + vSeed * 5.0, 5.0) - 0.5, 2.0) * 1.2);
          float c5 = abs(cos(th * 2.5));
          float shape, rim;
          if (vType < 0.5) { // نجم البحر
            float R = 0.28 + 0.68 * pow(c5, 2.5);
            shape = 1.0 - smoothstep(R - 0.08, R, rr);
            rim = shape * smoothstep(R - 0.22, R - 0.04, rr);
          } else if (vType < 1.5) { // دولار الرمل
            shape = 1.0 - smoothstep(0.82, 0.9, rr);
            float petal = smoothstep(0.75, 0.95, c5) * smoothstep(0.15, 0.3, rr) * (1.0 - smoothstep(0.55, 0.65, rr));
            rim = petal + smoothstep(0.74, 0.86, rr) * shape;
          } else { // وردة القنفذ
            float spikes = 0.5 + 0.5 * cos(th * 30.0);
            shape = 1.0 - smoothstep(0.45 + 0.4 * spikes * smoothstep(0.3, 1.0, c5 + 0.3), 0.95, rr);
            rim = shape * (0.4 + 0.6 * c5);
          }
          float radial = 0.6 + 0.4 * fbm(vec3(rr * 3.0, th * 0.8, vSeed * 9.0));
          vec3 col = mix(uC_ros0, uC_ros1, rim);
          float k = (shape * 0.25 * radial + rim * 0.6) * (0.45 + 0.75 * chase);
          gl_FragColor = bgOut(col, uA_ros * k);
        }`
    });
    this.add(this.counted(this.instanced(qg, rMat, NR), NR), 'ground', -620);

    /* 2) أشواك القنافذ (3 قنافذ على القاع) */
    const NSp = this.n(600, 240), per = Math.ceil(NSp / 3);
    const urchins = [[-5.7, 1.3], [5.9, -2.3], [-3.4, -5.3]];
    const cone = new THREE.ConeGeometry(0.018, 1, 4, 1, true); cone.translate(0, 0.5, 0);
    const ga = Math.PI * (3 - Math.sqrt(5));
    this.instAttrs(cone, NSp, {
      aU: [4, (i, o) => { const u = urchins[Math.floor(i / per) % 3]; o[0] = u[0]; o[1] = u[1]; o[2] = 0.32 + r() * 0.12; o[3] = r(); }],
      aD: [3, (i, o) => { const k = i % per, y = 1 - (k + 0.5) / per, rr = Math.sqrt(1 - y * y), th = k * ga; o[0] = Math.cos(th) * rr; o[1] = y; o[2] = Math.sin(th) * rr; }]
    });
    const spMat = this.mat({
      vertex: /* glsl */`
        attribute vec4 aU; attribute vec3 aD; varying float vY;
        void main(){
          vec3 a = normalize(aD + vec3(sin(uTime * 0.5 + aU.w * 20.0), 0.0, cos(uTime * 0.43 + aU.w * 17.0)) * 0.06);
          vec3 t = normalize(cross(abs(a.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), a));
          vec3 b = cross(a, t);
          float len = 0.55 + 0.35 * aU.w;
          vec3 base = vec3(aU.x, -0.6 + aU.z * 0.55, aU.y) + a * aU.z;
          vec3 p = base + t * position.x + a * position.y * len + b * position.z;
          vY = position.y;
          gl_Position = bgProject(p);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_spine; uniform float uA_spine; varying float vY;
        void main(){ gl_FragColor = bgOut(uC_spine, uA_spine * (0.35 + 0.65 * vY) * (1.0 - smoothstep(0.85, 1.0, vY) * 0.5)); }`
    });
    this.add(this.counted(this.instanced(cone, spMat, NSp), NSp), 'ground', -610);

    /* 3) الثلج البحري: يهبط 0.02–0.05 وحدة/ث بانجراف براوني */
    const NS = this.n(2200, 800);
    const sg = this.points(NS, {
      aB: [4, (i, o) => { o[0] = (r() - 0.5) * 2.3; o[1] = r(); o[2] = -4.5 - Math.pow(r(), 0.8) * 22; o[3] = r(); }]
    });
    const snowMat = this.mat({
      uniforms: { uAsp: { value: A } },
      vertex: /* glsl */`
        uniform float uAsp; attribute vec4 aB; varying float vA;
        void main(){
          float H = (11.8 - aB.z) * 0.2679;
          float v = 0.02 + 0.03 * aB.w;
          float y01 = fract(aB.y - uTime * v / (2.4 * H));
          vec3 q = vec3(aB.w * 40.0, y01 * 2.0, uTime * 0.03);
          vec3 p = vec3(aB.x * H * uAsp, (y01 * 2.4 - 1.2) * H, aB.z) + vec3(snoise(q), 0.0, 0.0) * 0.4;
          vA = smoothstep(0.0, 0.1, y01) * (1.0 - smoothstep(0.9, 1.0, y01));
          gl_Position = bgProject(p);
          gl_PointSize = bgPointSize(0.05 + 0.05 * aB.w);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_snow; uniform float uA_snow; varying float vA;
        void main(){ gl_FragColor = bgSprite(uC_snow, uA_snow * vA); }`
    });
    this.add(this.counted(new THREE.Points(sg, snowMat), NS), 'frame', -780);

    /* 4) السهيمات: شرائط رفيعة شفافة بموجة جسمية جيبية */
    const NL = this.n(10, 5);
    const lg = this.strip(40, 1);
    this.instAttrs(lg, NL, { aL: [4, (i, o) => { o[0] = r(); o[1] = (r() < 0.5 ? -1 : 1) * (0.45 + r() * 0.45); o[2] = -5 - r() * 10; o[3] = r() < 0.5 ? -1 : 1; }] });
    const lMat = this.mat({
      uniforms: { uAsp: { value: A } }, side: THREE.DoubleSide,
      vertex: /* glsl */`
        uniform float uAsp; attribute float aS; attribute float aSide; attribute vec4 aL; varying float vS; varying float vSide;
        void main(){
          float H = (11.8 - aL.z) * 0.2679;
          float X = (fract(aL.x + uTime * 0.006 * aL.w) * 2.8 - 1.4) * aL.w;
          float len = 0.07, s = aS;
          float bx = X - aL.w * s * len;
          float wave = sin(s * 9.0 - uTime * 3.0 + aL.x * 20.0) * 0.012 * s;
          float by = aL.y + 0.05 * sin(uTime * 0.1 + aL.x * 9.0) + wave;
          float w = 0.006 * sin(3.14159 * pow(s, 0.7));
          vec3 p = vec3(bx * H * uAsp, (by + aSide * w) * H, aL.z);
          vec4 mv = bgRepel(modelViewMatrix * vec4(p, 1.0), 1.0);
          vS = s; vSide = aSide;
          gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_lance; uniform float uA_lance; varying float vS; varying float vSide;
        void main(){
          float myo = 0.6 + 0.4 * smoothstep(0.2, 0.8, abs(fract(vS * 24.0) - 0.5) * 2.0);
          gl_FragColor = bgOut(uC_lance, uA_lance * myo * (1.0 - abs(vSide) * 0.6));
        }`
    });
    const lm = this.instanced(lg, lMat, NL);
    this.add(this.counted(lm, NL), 'frame', -770);
  }
}
