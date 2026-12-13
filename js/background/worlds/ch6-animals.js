/* ==========================================================================
 * الفصل 6 — مدخل إلى الحيوانات: كرة أريمية (بلاستولا) شفافة ضخمة في الطبقة
 * البعيدة أعلى الكتاب وخلفه، تمرّ ببطء بدورة: توتية ← بلاستولا ← بداية
 * انغماد المعيدة (40 ث)، وتيارات محيطية حيوية تعبر الطبقة الوسطى كخطوط انسياب.
 * 2 استدعاء رسم.
 * ========================================================================== */
import { ChapterEnvironment, ASPECT_NOMINAL } from '../ChapterEnvironment.js';
const THREE = window.THREE;

export default class AnimalWorld extends ChapterEnvironment {
  constructor() { super(6); }
  build() {
    const r = this.rand, A = ASPECT_NOMINAL;
    this.color('rim', '#FFC4D6', '#C2577A'); this.color('core', '#66E0FF', '#7A9CC2'); this.alpha('cell', 0.62, 0.25);
    this.color('cur', '#9FE8FF', '#2A6FB0'); this.alpha('cur', 0.55, 0.25);

    /* 1) الخلايا على كرة فيبوناتشي */
    const NC = this.n(320, 160);
    const Z = -22, H = this.hh(Z);
    const center = this.screen(0.74, 0.5, Z);
    const R = H * 0.3;
    const cg = new THREE.IcosahedronGeometry(1, 1);
    const ga = Math.PI * (3 - Math.sqrt(5));
    this.instAttrs(cg, NC, {
      aDir: [3, (i, o) => { const y = 1 - (i + 0.5) / NC * 2, rr = Math.sqrt(1 - y * y), th = i * ga; o[0] = Math.cos(th) * rr; o[1] = y; o[2] = Math.sin(th) * rr; }],
      aSeed: [1, (i, o) => { o[0] = r(); }]
    });
    const cellMat = this.mat({
      uniforms: { uCenter: { value: center }, uR: { value: R }, uAxis: { value: new THREE.Vector3(0.35, -0.6, 0.72).normalize() } },
      vertex: /* glsl */`
        uniform vec3 uCenter; uniform float uR; uniform vec3 uAxis;
        attribute vec3 aDir; attribute float aSeed; varying float vFr; varying float vCore;
        void main(){
          /* الطور: 0 توتية (كتلة مدمجة) → 0.5 بلاستولا (كرة مجوفة) → 1 انغماد */
          float ph = 0.5 - 0.5 * cos(6.28318 * uTime / 40.0);
          float morula = 1.0 - smoothstep(0.0, 0.45, ph);
          float gast = smoothstep(0.55, 1.0, ph);
          vec3 d = aDir;
          float jitter = snoise(aDir * 2.0 + aSeed * 3.0) * 0.5 + 0.5;
          float radial = mix(1.0, 0.45 + 0.35 * jitter, morula);
          float cap = smoothstep(0.35, 0.95, dot(d, uAxis));
          radial -= gast * cap * 1.25 * (dot(d, uAxis));
          vec3 c = uCenter + d * uR * radial + vec3(sin(uTime * 0.05), cos(uTime * 0.04), 0.0) * 0.3;
          float cellR = uR * mix(0.11, 0.2, morula) * (1.0 + 0.06 * sin(uTime * 0.9 + aSeed * 40.0));
          /* الكرة تدور ببطء */
          vec4 mv = modelViewMatrix * vec4(c + position * cellR, 1.0);
          vFr = 1.0 - abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
          vCore = jitter;
          gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_rim; uniform vec3 uC_core; uniform float uA_cell; varying float vFr; varying float vCore;
        void main(){
          float rim = pow(vFr, 1.6);
          vec3 c = mix(uC_core, uC_rim, rim);
          gl_FragColor = bgOut(c, uA_cell * (0.3 * (1.0 - rim) * (0.7 + 0.3 * vCore) + rim * 0.9));
        }`
    });
    this.add(this.counted(this.instanced(cg, cellMat, NC), NC), 'frame', -800);

    /* 2) التيارات: خطوط محاذية للسرعة؛ حقل تدفّق تحليلي (3 دوّامات دوّارة + ضجيج) */
    const NS = this.n(2000, 800);
    const sg = new THREE.PlaneGeometry(1, 1);
    this.instAttrs(sg, NS, {
      aS: [4, (i, o) => { o[0] = (r() - 0.5) * 2.4; o[1] = (r() - 0.5) * 2.2; o[2] = -4.5 - r() * 10; o[3] = r(); }]
    });
    const curMat = this.mat({
      uniforms: { uAsp: { value: A } }, side: THREE.DoubleSide,
      vertex: /* glsl */`
        uniform float uAsp; attribute vec4 aS; varying float vA; varying vec2 vUv;
        vec2 vortex(vec2 p, vec2 c, float s){ vec2 d = p - c; float r2 = dot(d, d) + 0.08; return vec2(-d.y, d.x) * s / r2 * exp(-r2 * 0.9); }
        vec2 flow(vec2 p, float t){
          vec2 v = vec2(0.12, 0.02);
          v += vortex(p, vec2(-0.75 + 0.1 * sin(t * 0.03), 0.45), 0.10);
          v += vortex(p, vec2(0.8, -0.35 + 0.1 * cos(t * 0.025)), -0.11);
          v += vortex(p, vec2(0.15 * sin(t * 0.02), -0.95), 0.07);
          v += vec2(snoise(vec3(p * 1.3, t * 0.03)), snoise(vec3(p * 1.3 + 5.0, t * 0.03))) * 0.05;
          return v;
        }
        void main(){
          float life = 5.0;
          float f = fract(uTime / life + aS.w);
          float cyc = floor(uTime / life + aS.w);
          vec2 p0 = aS.xy + vec2(fract(sin(cyc * 12.9 + aS.w * 78.2) * 437.5) - 0.5, 0.0) * 0.3;
          vec2 v = flow(p0, uTime);
          vec2 p = p0 + v * f * life * 0.45;
          p.x = mod(p.x + 1.3, 2.6) - 1.3;
          float sp = length(v);
          vec2 dir = v / max(sp, 1e-4);
          float H = (11.8 - aS.z) * 0.2679;
          float len = clamp(sp * 2.2, 0.03, 0.4) * H, wid = 0.012 * H;
          vec2 lp = dir * position.x * len + vec2(-dir.y, dir.x) * position.y * wid;
          vec3 c = vec3(p.x * H * uAsp, p.y * H, aS.z);
          vec4 mv = modelViewMatrix * vec4(c + vec3(lp, 0.0), 1.0);
          mv = bgRepel(mv, 1.0);
          vA = sin(3.14159 * f) * smoothstep(0.02, 0.15, sp);
          vUv = position.xy + 0.5;
          gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_cur; uniform float uA_cur; varying float vA; varying vec2 vUv;
        void main(){
          float k = vUv.x * vUv.x * (1.0 - abs(vUv.y * 2.0 - 1.0));
          gl_FragColor = bgOut(uC_cur, uA_cur * vA * k * 1.6);
        }`
    });
    this.add(this.counted(this.instanced(sg, curMat, NS), NS), 'frame', -770);
  }
}
