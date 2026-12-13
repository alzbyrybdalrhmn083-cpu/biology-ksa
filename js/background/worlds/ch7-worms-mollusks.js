/* ==========================================================================
 * الفصل 7 — الديدان والرخويات: هاوية محيطية عميقة. أشرطة حيوية متموّجة
 * (شبيهة الحلقيات والديدان المفلطحة) بتقطيع حلقي، فقاعات صدفية لؤلؤية تصعد
 * من القاع بتقزّح غشاء رقيق، ولولب نوتيلي لوغاريتمي خافت في الضباب البعيد.
 * 3 استدعاءات رسم.
 * ========================================================================== */
import { ChapterEnvironment, ASPECT_NOMINAL } from '../ChapterEnvironment.js';
const THREE = window.THREE;

export default class WormWorld extends ChapterEnvironment {
  constructor() { super(7); }
  build() {
    const r = this.rand, A = ASPECT_NOMINAL;
    this.color('rib0', '#B07CFF', '#6B3FC4'); this.color('rib1', '#4FF0E0', '#2A7F8A'); this.alpha('rib', 0.6, 0.30);
    this.color('nacre', '#F4ECFF', '#8A8FB0'); this.alpha('bub', 0.55, 0.25);
    this.color('shell', '#C9B8FF', '#6B5FA8'); this.alpha('shell', 0.45, 0.22);

    /* 1) الأشرطة: شرائط طويلة بموجة تمعّجية وتقطيع حلقي */
    const NR = this.n(6, 3), seg = 160;
    const ribs = [];
    for (let i = 0; i < 6; i++) ribs.push(new THREE.Vector4((i % 2 ? 1 : -1) * (0.45 + 0.4 * r()) * (i < 2 ? 1.6 : 1), -6 - r() * 18, r() * 6.28, i % 2 ? 1 : -1));
    const ribG = this.strip(seg, NR);
    const ribMat = this.mat({
      uniforms: { uRib: { value: ribs }, uAsp: { value: A } }, side: THREE.DoubleSide,
      vertex: /* glsl */`
        uniform vec4 uRib[6]; uniform float uAsp;
        attribute float aS; attribute float aSide; attribute float aId;
        varying float vS; varying float vSide; varying float vId;
        vec2 path(vec4 R, float s){
          float t = uTime;
          float X = mix(-1.35, 1.35, s) * R.w;
          float Y = R.x * 0.55 + 0.22 * sin(s * 6.28318 * 1.1 + R.z + t * 0.05) + 0.06 * sin(s * 40.0 - t * 0.3 + R.z);
          return vec2(X + 0.05 * sin(t * 0.02 + R.z), Y);
        }
        void main(){
          vec4 R = uRib[int(aId + 0.01)];
          float H = (11.8 - R.y) * 0.2679;
          vec2 p = path(R, aS), p2 = path(R, aS + 0.004);
          vec2 tg = normalize((p2 - p) * vec2(uAsp, 1.0));
          float w = 0.035 * H * (0.75 + 0.25 * sin(aS * 60.0 - uTime * 1.2 + R.z)) * smoothstep(0.0, 0.06, aS) * smoothstep(1.0, 0.9, aS);
          vec3 c = vec3(p.x * H * uAsp, p.y * H, R.y) + vec3(-tg.y, tg.x, 0.0) * aSide * w;
          vec4 mv = bgRepel(modelViewMatrix * vec4(c, 1.0), 1.0);
          vS = aS; vSide = aSide; vId = aId;
          gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_rib0; uniform vec3 uC_rib1; uniform float uA_rib; varying float vS; varying float vSide; varying float vId;
        void main(){
          float band = smoothstep(0.15, 0.5, abs(fract(vS * 70.0) - 0.5) * 2.0);
          float edge = 1.0 - pow(abs(vSide), 3.0);
          float glow = 0.5 + 0.5 * sin(vS * 12.0 - uTime * 0.3 + vId);
          vec3 c = mix(uC_rib0, uC_rib1, mod(vId, 2.0) * 0.7 + 0.3 * glow);
          gl_FragColor = bgOut(c, uA_rib * edge * (0.45 + 0.55 * band) * (0.6 + 0.4 * glow));
        }`
    });
    this.add(new THREE.Mesh(ribG, ribMat), 'frame', -780);
    ribG.setDrawRange(0, ribG.index.count);

    /* 2) الفقاعات الصدفية: تصعد 0.04–0.1 وحدة/ث مع تمايل، وتتلاشى عند ارتفاع الضباب */
    const NB = this.n(400, 150);
    const bg = new THREE.IcosahedronGeometry(1, 2);
    this.instAttrs(bg, NB, {
      aB: [4, (i, o) => { o[0] = (r() < 0.5 ? -1 : 1) * (0.35 + r() * 0.75); o[1] = r(); o[2] = -5 - r() * 18; o[3] = r(); }]
    });
    const bMat = this.mat({
      uniforms: { uAsp: { value: A } },
      vertex: /* glsl */`
        uniform float uAsp; attribute vec4 aB; varying float vFr; varying float vA; varying float vSeed;
        void main(){
          float H = (11.8 - aB.z) * 0.2679;
          float v = 0.04 + 0.06 * aB.w;
          float y01 = fract(aB.y + uTime * v / (2.4 * H));
          vec3 c = vec3(aB.x * H * uAsp + sin(uTime * 0.8 + aB.w * 30.0) * 0.08, (y01 * 2.4 - 1.25) * H, aB.z);
          vec4 mv = modelViewMatrix * vec4(c + position * (0.05 + 0.1 * aB.w) * H * 0.18, 1.0);
          mv = bgRepel(mv, 1.0);
          vFr = 1.0 - abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
          vA = smoothstep(0.0, 0.08, y01) * (1.0 - smoothstep(0.72, 0.9, y01));
          vSeed = aB.w;
          gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_nacre; uniform float uA_bub; varying float vFr; varying float vA; varying float vSeed;
        void main(){
          vec3 film = iridescence(vFr * 1.3 + vSeed + uTime * 0.02);
          vec3 c = mix(uC_nacre, film, mix(0.45, 0.15, uTheme) * vFr);
          float k = pow(vFr, 2.2) * 0.95 + 0.05;
          gl_FragColor = bgOut(c, uA_bub * vA * k);
        }`
    });
    this.add(this.counted(this.instanced(bg, bMat, NB), NB), 'frame', -770);

    /* 3) لولب نوتيلي لوغاريتمي r = a·e^(bθ) في الضباب البعيد، يدور 0.01 rad/s */
    const sp = this.strip(this.n(420, 240), 1);
    const Z = -34, Hs = this.hh(Z);
    const spMat = this.mat({
      uniforms: { uC: { value: this.screen(0.74, 0.58, Z) }, uSc: { value: Hs * 0.035 } }, side: THREE.DoubleSide,
      vertex: /* glsl */`
        uniform vec3 uC; uniform float uSc; attribute float aS; attribute float aSide; varying float vS; varying float vSide;
        void main(){
          float th = aS * 6.28318 * 2.6;
          float b = 0.1763;
          float rr = exp(b * th) * uSc;
          float a = th + uTime * 0.01;
          vec2 p = vec2(cos(a), sin(a)) * rr;
          vec2 n = normalize(p);
          float w = rr * 0.16;
          vS = aS; vSide = aSide;
          gl_Position = bgProject(uC + vec3(p + n * aSide * w, 0.0));
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_shell; uniform float uA_shell; varying float vS; varying float vSide;
        void main(){
          float septa = smoothstep(0.85, 1.0, abs(fract(vS * 26.0) - 0.5) * 2.0);
          float rim = smoothstep(0.55, 1.0, abs(vSide));
          gl_FragColor = bgOut(uC_shell, uA_shell * (0.18 + rim * 0.6 + septa * 0.35) * smoothstep(0.0, 0.15, vS));
        }`
    });
    this.add(new THREE.Mesh(sp, spMat), 'frame', -820);
  }
}
