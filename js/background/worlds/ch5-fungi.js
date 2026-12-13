/* ==========================================================================
 * الفصل 5 — الفطريات: شبكة خيوط فطرية (ميسيليوم) مضيئة تنمو عند التركيب
 * (مشي عشوائي بذري مع تفرّع: استمرارية 0.85، احتمال تفرّع 0.04) ثم تسري فيها
 * نبضات غذائية كل 5 ث، وأبواغ تصعد على تيارات هوائية، وعناقيد فطر مضيء
 * على حافتي الأفق (خارج منطقة الكتاب). 3 استدعاءات رسم.
 * ========================================================================== */
import { ChapterEnvironment, ASPECT_NOMINAL } from '../ChapterEnvironment.js';
const THREE = window.THREE;

export default class FungiWorld extends ChapterEnvironment {
  constructor() { super(5); }
  build() {
    const r = this.rand, A = ASPECT_NOMINAL;
    this.color('hy0', '#FFB45C', '#8A5A14'); this.color('hy1', '#9CFF6B', '#4E7F2A'); this.alpha('hy', 0.85, 0.30);
    this.color('spore', '#FFF1C2', '#4E7F2A'); this.alpha('spore', 0.7, 0.25);
    this.color('cap', '#7CFFB2', '#2E7F55'); this.color('stem', '#FFE3B0', '#7A6A4A'); this.alpha('cap', 0.6, 0.3);

    /* 1) الميسيليوم: مشي عشوائي متفرّع في إحداثيات شاشة معيارية */
    const maxLines = this.n(600, 250), stepsMax = this.n(16, 12);
    const pos = [], tt = [];
    const stack = [];
    for (let i = 0; i < 26; i++) {
      const side = r() < 0.5 ? -1 : 1, edge = r();
      const X = edge < 0.6 ? (r() - 0.5) * 2.2 : side * (0.95 + r() * 0.15);
      const Y = edge < 0.6 ? -1.1 : (r() - 0.5) * 1.6;
      const ang = edge < 0.6 ? Math.PI / 2 + (r() - 0.5) * 0.8 : (side > 0 ? Math.PI : 0) + (r() - 0.5) * 0.9;
      stack.push([X, Y, ang, -12 - r() * 18, 0]);
    }
    let lines = 0;
    while (stack.length && lines < maxLines) {
      const s = stack.shift(); lines++;
      let [X, Y, ang, z, t0] = s, turn = 0;
      const H = this.hh(z), stepL = 0.045 + r() * 0.03;
      for (let k = 0; k < stepsMax; k++) {
        turn = turn * 0.85 + (r() - 0.5) * 0.6 * 0.15; // استمرارية 0.85
        ang += turn;
        const nX = X + Math.cos(ang) * stepL / A, nY = Y + Math.sin(ang) * stepL;
        pos.push(X * H * A, Y * H, z, nX * H * A, nY * H, z);
        const ta = t0 + k / stepsMax * 0.12, tb = t0 + (k + 1) / stepsMax * 0.12;
        tt.push(ta, tb);
        X = nX; Y = nY;
        if (Math.abs(X) > 1.25 || Math.abs(Y) > 1.2) break;
        if (r() < 0.04 * 2.2 && stack.length < 400) stack.push([X, Y, ang + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6), z + (r() - 0.5), Math.min(0.95, tb)]);
      }
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    lg.setAttribute('aT', new THREE.Float32BufferAttribute(tt, 1));
    this.uRev = { value: 0 };
    const hyMat = this.mat({
      uniforms: { uRev: this.uRev },
      vertex: /* glsl */`
        attribute float aT; varying float vT;
        void main(){ vT = aT; gl_Position = bgProject(position); }`,
      fragment: /* glsl */`
        uniform vec3 uC_hy0; uniform vec3 uC_hy1; uniform float uA_hy; uniform float uRev; varying float vT;
        void main(){
          float shown = 1.0 - smoothstep(uRev * 1.05 - 0.04, uRev * 1.05, vT);
          float p = fract(uTime / 5.0) * 1.3 - 0.15;
          float pulse = exp(-pow((vT - p) * 10.0, 2.0));
          vec3 c = mix(uC_hy0, uC_hy1, pulse);
          gl_FragColor = bgOut(c, uA_hy * shown * (0.32 + 0.9 * pulse));
        }`
    });
    this.add(new THREE.LineSegments(lg, hyMat), 'frame', -800);

    /* 2) الأبواغ: تصعد 0.05–0.12 وحدة/ث على ضجيج مع تمايل جانبي وتختفي عند ارتفاع الضباب */
    const NS = this.n(3000, 1100);
    const sg = this.points(NS, {
      aBase: [3, (i, o) => { o[0] = (r() - 0.5) * 2.3; o[1] = r(); o[2] = -5 - Math.pow(r(), 0.8) * 22; }],
      aSeed: [1, (i, o) => { o[0] = r(); }]
    });
    const spMat = this.mat({
      uniforms: { uAsp: { value: A } },
      vertex: /* glsl */`
        uniform float uAsp; attribute vec3 aBase; attribute float aSeed; varying float vA;
        void main(){
          float H = (11.8 - aBase.z) * 0.2679;
          float span = 2.4 * H;
          float v = 0.05 + 0.07 * aSeed;
          float y01 = fract(aBase.y + uTime * v / span);
          vec3 q = vec3(aBase.x * 2.0, y01 * 3.0, uTime * 0.04 + aSeed * 7.0);
          vec3 p = vec3(aBase.x * H * uAsp + snoise(q) * 0.6 + sin(uTime * 0.3 + aSeed * 20.0) * 0.15, (y01 * 2.4 - 1.2) * H, aBase.z);
          vec4 mv = bgRepel(modelViewMatrix * vec4(p, 1.0), 0.5);
          vA = smoothstep(0.0, 0.1, y01) * (1.0 - smoothstep(0.7, 1.0, y01)) * (0.6 + 0.4 * sin(uTime * 0.9 + aSeed * 40.0));
          gl_Position = bgProjectMV(mv);
          gl_PointSize = bgPointSize(0.05 + 0.05 * aSeed);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_spore; uniform float uA_spore; varying float vA;
        void main(){ gl_FragColor = bgSprite(uC_spore, uA_spore * vA); }`
    });
    this.add(this.counted(new THREE.Points(sg, spMat), NS), 'frame', -780);

    /* 3) عناقيد فطر Mycena مضيئة على حافتي الأفق (طبقة أرضية بإحداثيات العالم) */
    const NM = this.n(9, 5);
    const prof = [];
    prof.push(new THREE.Vector2(0.001, 0)); prof.push(new THREE.Vector2(0.035, 0)); prof.push(new THREE.Vector2(0.03, 0.5)); prof.push(new THREE.Vector2(0.028, 0.78));
    for (let k = 0; k <= 10; k++) { const a = k / 10; prof.push(new THREE.Vector2(0.03 + Math.sin(a * Math.PI * 0.5) * 0.22, 0.78 + Math.cos(a * Math.PI * 0.5) * 0.0 + a * 0.02)); }
    for (let k = 10; k >= 0; k--) { const a = k / 10; prof.push(new THREE.Vector2(Math.sin(a * Math.PI * 0.5) * 0.25, 0.8 + Math.cos(a * Math.PI * 0.5) * 0.24)); }
    const lathe = new THREE.LatheGeometry(prof, 18);
    const spots = [];
    for (let i = 0; i < NM; i++) { const side = i % 2 ? 1 : -1, cl = Math.floor(i / 2); spots.push([side * (6.2 + r() * 1.4 + (cl % 2) * 0.4), -2.6 + cl * 0.9 + r() * 0.5, 0.7 + r() * 0.7, r()]); }
    this.instAttrs(lathe, NM, { aM: [4, (i, o) => { o[0] = spots[i][0]; o[1] = spots[i][1]; o[2] = spots[i][2]; o[3] = spots[i][3]; }] });
    const mMat = this.mat({
      vertex: /* glsl */`
        attribute vec4 aM; varying float vFr; varying float vCap; varying float vUnder;
        void main(){
          float sway = sin(uTime * 0.4 + aM.w * 9.0) * 0.03 * position.y;
          vec3 p = vec3(aM.x + sway, -0.6, aM.y) + position * aM.z;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vFr = 1.0 - abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
          vCap = smoothstep(0.7, 0.8, position.y);
          vUnder = vCap * smoothstep(0.1, -0.6, normal.y);
          gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_cap; uniform vec3 uC_stem; uniform float uA_cap; varying float vFr; varying float vCap; varying float vUnder;
        void main(){
          float breathe = 0.7 + 0.3 * sin(uTime * 6.28318 / 7.0);
          vec3 c = mix(uC_stem, uC_cap, vCap);
          float k = (0.25 + 0.6 * pow(vFr, 1.5)) * mix(0.6, 1.0, vCap) + vUnder * breathe * 0.8;
          gl_FragColor = bgOut(c, uA_cap * k);
        }`
    });
    this.add(this.counted(this.instanced(lathe, mMat, NM), NM), 'ground');
  }
  tick(dt) {
    if (dt === 0) { this.uRev.value = 1; return; }
    if (this.uRev.value < 1) this.uRev.value = Math.min(1, this.uRev.value + dt / 6);
  }
}
