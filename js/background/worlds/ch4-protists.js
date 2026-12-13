/* ==========================================================================
 * الفصل 4 — الطلائعيات: بيئة مائية مجهرية مضاءة بالشمس.
 * أشعة إلهية من سطح خارج الشاشة، عوالق ودياتومات معلّقة، أميبات تمدّ أقداماً
 * كاذبة في الطبقة البعيدة، وهدبيات (شبيهة البراميسيوم) تنزلق بأهداب متلألئة.
 * 5 استدعاءات رسم.
 * ========================================================================== */
import { ChapterEnvironment, ASPECT_NOMINAL } from '../ChapterEnvironment.js';
const THREE = window.THREE;

export default class ProtistWorld extends ChapterEnvironment {
  constructor() { super(4); }
  build() {
    const r = this.rand, A = ASPECT_NOMINAL;
    this.color('ray', '#BFF6FF', '#FFF6D8'); this.alpha('ray', 0.12, 0.35);
    this.color('pl1', '#7CFFD8', '#1C8C7A'); this.color('pl2', '#FFE27A', '#8C7A1C'); this.alpha('pl', 0.7, 0.30);
    this.color('amoeba', '#8FD3FF', '#2C6F95'); this.alpha('amoeba', 0.25 * 2.2, 0.22);
    this.color('cil', '#9FF0D0', '#1C7A6A'); this.alpha('cil', 0.5, 0.26);
    this.color('diatom', '#E8F7A0', '#5F7A1C'); this.alpha('diatom', 0.55, 0.26);

    /* 1) أشعة إلهية: مستويات متدرجة مُنسخة، تتمايل ±3° خلال 14 ث (بلا تتبّع أشعة) */
    const NR = this.n(5, 3);
    const rayG = new THREE.PlaneGeometry(1, 1, 1, 8);
    this.instAttrs(rayG, NR, {
      aRay: [4, (i, o) => { o[0] = -0.95 + (i + 0.5) / NR * 1.9 + (r() - 0.5) * 0.2; o[1] = -12 - r() * 14; o[2] = 0.08 + r() * 0.08; o[3] = r() * 6.28; }]
    });
    const rayMat = this.mat({
      uniforms: { uAsp: { value: A } },
      vertex: /* glsl */`
        uniform float uAsp; attribute vec4 aRay; varying vec2 vUv; varying float vSeed;
        void main(){
          float z = aRay.y, H = (11.8 - z) * 0.2679;
          float ang = (aRay.x * -0.35) + sin(uTime * 6.28318 / 14.0 + aRay.w) * 0.052;
          vec2 top = vec2(aRay.x * H * uAsp, H * 1.35);
          float len = H * 2.7, w = aRay.z * H * uAsp * (0.6 + 1.4 * (0.5 - position.y));
          vec2 dir = vec2(sin(ang), -cos(ang)), nrm = vec2(-dir.y, dir.x);
          vec2 p = top + dir * (0.5 - position.y) * len + nrm * position.x * w;
          vUv = vec2(position.x + 0.5, 0.5 - position.y); vSeed = aRay.w;
          gl_Position = bgProject(vec3(p, z));
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_ray; uniform float uA_ray; varying vec2 vUv; varying float vSeed;
        void main(){
          float across = sin(3.14159 * vUv.x); across *= across;
          float along = (1.0 - vUv.y) * smoothstep(0.0, 0.08, vUv.y);
          float streak = 1.0;
          if (uSimple < 0.5) streak = 0.65 + 0.35 * snoise(vec3(vUv.x * 4.0 + vSeed, vUv.y * 0.8 - uTime * 0.05, vSeed));
          float flick = 0.8 + 0.2 * snoise(vec3(vSeed, uTime * 0.08, 0.0));
          gl_FragColor = bgOut(uC_ray, uA_ray * across * along * streak * flick * 2.2);
        }`
    });
    this.add(this.counted(this.instanced(rayG, rayMat, NR), NR), 'frame', -820);

    /* 2) العوالق: حركة براونية + تيار عمودي بطيء مع التفاف ناعم */
    const NP = this.n(2500, 900);
    const pg = this.points(NP, {
      aBase: [3, (i, o) => { o[0] = (r() - 0.5) * 2.3; o[1] = r(); o[2] = -4.5 - Math.pow(r(), 0.8) * 24; }],
      aSeed: [1, (i, o) => { o[0] = r(); }]
    });
    const plMat = this.mat({
      uniforms: { uAsp: { value: A } },
      vertex: /* glsl */`
        uniform float uAsp; attribute vec3 aBase; attribute float aSeed; varying float vA; varying float vK;
        void main(){
          float H = (11.8 - aBase.z) * 0.2679;
          float y01 = fract(aBase.y + uTime * (0.004 + 0.004 * aSeed));
          vec3 q = vec3(aSeed * 31.0, aBase.x * 3.0, uTime * 0.05);
          vec3 p = vec3(aBase.x * H * uAsp, (y01 * 2.3 - 1.15) * H, aBase.z) + vec3(snoise(q), snoise(q + 7.0), 0.0) * 0.35;
          vec4 mv = bgRepel(modelViewMatrix * vec4(p, 1.0), 0.6);
          vA = smoothstep(0.0, 0.12, y01) * (1.0 - smoothstep(0.88, 1.0, y01)) * (0.6 + 0.4 * sin(uTime * 0.7 + aSeed * 60.0));
          vK = step(0.78, aSeed);
          gl_Position = bgProjectMV(mv);
          gl_PointSize = bgPointSize(0.09 + 0.08 * aSeed);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_pl1; uniform vec3 uC_pl2; uniform float uA_pl; varying float vA; varying float vK;
        void main(){ gl_FragColor = bgSprite(mix(uC_pl1, uC_pl2, vK), uA_pl * vA); }`
    });
    this.add(this.counted(new THREE.Points(pg, plMat), NP), 'frame', -780);

    /* 3) الدياتومات: أقراص بتناظر شعاعي (مُظلّل قطبي) */
    const ND = this.n(40, 16);
    const dg = new THREE.PlaneGeometry(1, 1);
    this.instAttrs(dg, ND, {
      aD: [4, (i, o) => { const side = i % 2 ? 1 : -1; o[0] = side * (0.55 + r() * 0.45); o[1] = (r() - 0.5) * 1.9; o[2] = -6 - r() * 16; o[3] = r(); }]
    });
    const dMat = this.mat({
      uniforms: { uAsp: { value: A } }, side: THREE.DoubleSide,
      vertex: /* glsl */`
        uniform float uAsp; attribute vec4 aD; varying vec2 vUv; varying float vSeed;
        void main(){
          float H = (11.8 - aD.z) * 0.2679;
          float a = uTime * (0.03 + 0.04 * aD.w) + aD.w * 6.28;
          vec2 lp = position.xy * (0.35 + 0.35 * aD.w) * vec2(1.0, aD.w > 0.6 ? 0.45 : 1.0);
          lp = vec2(lp.x * cos(a) - lp.y * sin(a), lp.x * sin(a) + lp.y * cos(a));
          vec3 c = vec3(aD.x * H * uAsp, aD.y * H, aD.z) + vec3(sin(uTime * 0.05 + aD.w * 9.0), cos(uTime * 0.04 + aD.w * 5.0), 0.0) * 0.4;
          vUv = position.xy * 2.0; vSeed = aD.w;
          gl_Position = bgProject(c + vec3(lp, 0.0));
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_diatom; uniform float uA_diatom; varying vec2 vUv; varying float vSeed;
        void main(){
          float rr = length(vUv); if (rr > 1.0) discard;
          float th = atan(vUv.y, vUv.x);
          float n = floor(6.0 + vSeed * 10.0);
          float ribs = 0.5 + 0.5 * cos(th * n);
          float rings = 0.5 + 0.5 * cos(rr * 22.0);
          float rim = smoothstep(0.78, 0.95, rr) * (1.0 - smoothstep(0.95, 1.0, rr));
          float k = rim * 1.2 + ribs * rings * 0.35 * (1.0 - rr) + 0.08;
          gl_FragColor = bgOut(uC_diatom, uA_diatom * k);
        }`
    });
    this.add(this.counted(this.instanced(dg, dMat, ND), ND), 'frame', -785);

    /* 4) الأميبات: كرات مشوّهة بـ fbm تكوّن فصوصاً بطيئة (أقدام كاذبة) */
    const NA = this.n(5, 3);
    const ag = new THREE.IcosahedronGeometry(1, this.n(4, 3));
    const spots = [[-0.82, 0.55], [0.84, 0.62], [-0.78, -0.62], [0.8, -0.55], [0.0, 0.92]];
    this.instAttrs(ag, NA, {
      aA: [4, (i, o) => { o[0] = spots[i][0]; o[1] = spots[i][1]; o[2] = -20 - r() * 10; o[3] = r() * 10; }]
    });
    const aMat = this.mat({
      uniforms: { uAsp: { value: A } },
      vertex: /* glsl */`
        uniform float uAsp; attribute vec4 aA; varying float vFr; varying float vIn;
        void main(){
          float H = (11.8 - aA.z) * 0.2679;
          vec3 c = vec3(aA.x * H * uAsp, aA.y * H, aA.z) + vec3(sin(uTime * 0.02 + aA.w), cos(uTime * 0.017 + aA.w * 2.0), 0.0) * 1.2;
          vec3 n = normalize(position);
          float t = uTime * 0.06 + aA.w;
          float lobes = snoise(n * 1.3 + vec3(t, aA.w, -t)) * 0.45 + snoise(n * 2.6 + vec3(-t, t, aA.w)) * 0.15;
          float rad = H * 0.11 * (1.0 + max(lobes, -0.25));
          vec4 mv = modelViewMatrix * vec4(c + n * rad, 1.0);
          vFr = 1.0 - abs(dot(normalize(normalMatrix * n), normalize(-mv.xyz)));
          vIn = lobes;
          gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_amoeba; uniform float uA_amoeba; varying float vFr; varying float vIn;
        void main(){
          float k = pow(vFr, 1.8) * 0.9 + 0.12 + 0.1 * vIn;
          gl_FragColor = bgOut(uC_amoeba, uA_amoeba * k);
        }`
    });
    this.add(this.counted(this.instanced(ag, aMat, NA), NA), 'frame', -800);

    /* 5) الهدبيات: إهليلجات على مسارات ناعمة مغلقة مع دوران حلزوني وأهداب متلألئة */
    const NCi = this.n(12, 6);
    const cg = new THREE.SphereGeometry(1, 20, 14);
    this.instAttrs(cg, NCi, {
      aL: [4, (i, o) => { const side = i % 2 ? 1 : -1; o[0] = side * (0.62 + r() * 0.3); o[1] = (r() - 0.5) * 1.5; o[2] = -6 - r() * 10; o[3] = r() * 6.28; }]
    });
    const cMat = this.mat({
      uniforms: { uAsp: { value: A } },
      vertex: /* glsl */`
        uniform float uAsp; attribute vec4 aL; varying float vFr; varying float vStripe;
        vec2 lane(float t){ return vec2(0.22 * sin(t) , 0.35 * sin(2.0 * t + aL.w)); }
        void main(){
          float H = (11.8 - aL.z) * 0.2679;
          float t = uTime * 0.05 + aL.w;
          vec2 p0 = lane(t), p1 = lane(t + 0.01);
          vec2 dir = normalize((p1 - p0) * vec2(uAsp, 1.0) + 1e-5);
          vec3 c = vec3((aL.x + p0.x) * H * uAsp, (aL.y + p0.y) * H, aL.z);
          float roll = uTime * 0.8 + aL.w;
          vec3 lp = position;
          vec3 ln = normal;
          float cr = cos(roll), sr = sin(roll);
          lp.xz = vec2(lp.x * cr - lp.z * sr, lp.x * sr + lp.z * cr);
          ln.xz = vec2(ln.x * cr - ln.z * sr, ln.x * sr + ln.z * cr);
          vStripe = sin(atan(position.z, position.x) * 14.0 + position.y * 6.0 - uTime * 5.0);
          lp *= vec3(0.16, 0.42, 0.16) * H * 0.35;
          vec2 xy = vec2(lp.x * dir.y + lp.y * dir.x, -lp.x * dir.x + lp.y * dir.y);
          vec3 nr = vec3(ln.x * dir.y + ln.y * dir.x, -ln.x * dir.x + ln.y * dir.y, ln.z);
          vec4 mv = modelViewMatrix * vec4(c + vec3(xy, lp.z), 1.0);
          mv = bgRepel(mv, 1.0);
          vFr = 1.0 - abs(dot(normalize(normalMatrix * nr), normalize(-mv.xyz)));
          gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_cil; uniform float uA_cil; varying float vFr; varying float vStripe;
        void main(){
          float rim = smoothstep(0.55, 0.95, vFr);
          float cilia = rim * (0.6 + 0.4 * vStripe);
          gl_FragColor = bgOut(uC_cil, uA_cil * (0.18 + 0.5 * pow(vFr, 2.0) + cilia * 0.5));
        }`
    });
    this.add(this.counted(this.instanced(cg, cMat, NCi), NCi), 'frame', -770);
  }
}
