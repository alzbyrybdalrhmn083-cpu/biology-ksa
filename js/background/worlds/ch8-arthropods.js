/* ==========================================================================
 * الفصل 8 — المفصليات: شبكات كيتين سداسية هندسية. سطح هيكل خارجي منحنٍ ضخم
 * (كغمد خنفساء) في الطبقة البعيدة بمسافة سداسية ولون بنيوي متقزّح، عناقيد
 * عيون مركّبة سداسية (أوماتيديا) طافية، ويراعات بومضات دافئة في الطبقة الوسطى
 * (نمط Photinus بتردد ≤ 1.5Hz وتدرّج ≥ 300ms، وموجة تزامن ناعمة كل 20 ث).
 * 3 استدعاءات رسم.
 * ========================================================================== */
import { ChapterEnvironment, ASPECT_NOMINAL } from '../ChapterEnvironment.js';
const THREE = window.THREE;

export default class ArthropodWorld extends ChapterEnvironment {
  constructor() { super(8); }
  build() {
    const r = this.rand, A = ASPECT_NOMINAL;
    this.color('edge', '#C98B2B', '#8C6418'); this.color('ir0', '#3FD0A0', '#5F7A4A'); this.color('ir1', '#7A5CFF', '#6A5A8A'); this.alpha('lat', 0.55, 0.25);
    this.color('omm', '#E0B060', '#8C6418'); this.alpha('omm', 0.5, 0.25);
    this.color('fly', '#FFD36E', '#D08A00'); this.alpha('fly', 1.0, 0.35);

    /* 1) سطح الهيكل الخارجي المنحني (64×64) بمسافة سداسية في المظلّل */
    const Z = -27, H = this.hh(Z);
    const pg = new THREE.PlaneGeometry(2.6 * H * A, 2.5 * H, 64, 64);
    const latMat = this.mat({
      uniforms: { uZ: { value: Z }, uW: { value: 1.3 * H * A }, uHh: { value: 1.25 * H } }, side: THREE.DoubleSide,
      vertex: /* glsl */`
        uniform float uZ; uniform float uW; uniform float uHh;
        varying vec2 vUv; varying float vFr; varying float vX;
        void main(){
          vec2 q = position.xy / vec2(uW, uHh);
          float bulge = 6.0;
          float dz = bulge * (1.0 - 0.55 * q.x * q.x - 0.35 * q.y * q.y);
          vec3 p = vec3(position.xy, uZ + dz - bulge);
          vec3 n = normalize(vec3(2.0 * 0.55 * bulge * q.x / uW, 2.0 * 0.35 * bulge * q.y / uHh, 1.0));
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vFr = 1.0 - abs(dot(normalize(normalMatrix * n), normalize(-mv.xyz)));
          vUv = position.xy; vX = q.x;
          gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_edge; uniform vec3 uC_ir0; uniform vec3 uC_ir1; uniform float uA_lat;
        varying vec2 vUv; varying float vFr; varying float vX;
        void main(){
          vec4 h = hexCell(vUv * 0.9);
          float breathe = 0.06 + 0.025 * sin(uTime * 0.5 + h.w * 6.28);
          float edge = 1.0 - smoothstep(0.0, breathe, h.x);
          float sheen = (1.0 - smoothstep(0.0, 0.45, length(h.yz))) * 0.25;
          float sweep = exp(-pow((vX - (fract(uTime / 10.0) * 2.6 - 1.3)) * 3.0, 2.0));
          vec3 film = mix(uC_ir0, uC_ir1, 0.5 + 0.5 * sin(vFr * 7.0 + h.w * 3.0));
          vec3 c = mix(film, uC_edge, edge);
          float k = edge * (0.45 + 0.8 * sweep) + sheen * (0.4 + vFr) + sweep * 0.08;
          gl_FragColor = bgOut(c, uA_lat * k);
        }`
    });
    this.add(new THREE.Mesh(pg, latMat), 'frame', -830);

    /* 2) عناقيد العيون المركّبة: موشورات سداسية على أغطية كروية */
    const NO = this.n(220, 90);
    const hex = new THREE.CylinderGeometry(1, 1, 1, 6, 1, false);
    const clusters = [[-0.82, 0.5, -10], [0.86, 0.42, -12], [0.8, -0.62, -9]];
    const ga = Math.PI * (3 - Math.sqrt(5));
    this.instAttrs(hex, NO, {
      aC: [4, (i, o) => { const c = clusters[i % 3], v = this.screen(c[0], c[1], c[2]); o[0] = v.x; o[1] = v.y; o[2] = v.z; o[3] = this.hh(c[2]) * 0.16; }],
      aN: [4, (i, o) => { const k = Math.floor(i / 3), m = Math.ceil(NO / 3); const y = 1 - (k + 0.5) / m * 0.55, rr = Math.sqrt(1 - y * y), th = k * ga; o[0] = Math.cos(th) * rr; o[1] = Math.sin(th) * rr; o[2] = y; o[3] = r(); }]
    });
    const oMat = this.mat({
      vertex: /* glsl */`
        attribute vec4 aC; attribute vec4 aN; varying float vFr; varying float vTop; varying float vSeed;
        void main(){
          vec3 a = normalize(aN.xyz);
          vec3 t = normalize(cross(abs(a.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), a));
          vec3 b = cross(a, t);
          float cell = aC.w * 0.085;
          vec3 lp = position * vec3(cell, cell * 1.6, cell);
          vec3 p = aC.xyz + a * aC.w + t * lp.x + a * lp.y + b * lp.z;
          vec3 nr = t * normal.x + a * normal.y + b * normal.z;
          vec4 mv = modelViewMatrix * vec4(p + vec3(0.0, sin(uTime * 0.2 + aC.x) * 0.2, 0.0), 1.0);
          vFr = 1.0 - abs(dot(normalize(normalMatrix * nr), normalize(-mv.xyz)));
          vTop = step(0.45, position.y); vSeed = aN.w;
          gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_omm; uniform vec3 uC_ir1; uniform float uA_omm; varying float vFr; varying float vTop; varying float vSeed;
        void main(){
          float glint = 0.6 + 0.4 * sin(uTime * 0.4 + vSeed * 30.0);
          vec3 c = mix(uC_omm, uC_ir1, vTop * 0.5 * vFr);
          gl_FragColor = bgOut(c, uA_omm * (0.2 + 0.7 * pow(vFr, 1.5) + vTop * 0.25 * glint));
        }`
    });
    this.add(this.counted(this.instanced(hex, oMat, NO), NO), 'frame', -790);

    /* 3) اليراعات: مسارات J ومضات Photinus */
    const NF = this.n(140, 60);
    const fg = this.points(NF, {
      aF: [4, (i, o) => { o[0] = (r() < 0.5 ? -1 : 1) * (0.4 + r() * 0.7); o[1] = (r() - 0.5) * 1.9; o[2] = -4.5 - r() * 9; o[3] = r(); }]
    });
    const fMat = this.mat({
      uniforms: { uAsp: { value: A } },
      vertex: /* glsl */`
        uniform float uAsp; attribute vec4 aF; varying float vA;
        void main(){
          float H = (11.8 - aF.z) * 0.2679;
          float f = 0.5 + 0.7 * aF.w;                // 0.5–1.2Hz داخل الدفعة
          float T = 1.0 / f;
          float lt = mod(uTime + aF.w * 13.0, T);
          float burst = smoothstep(0.0, 0.4, mod(uTime + aF.w * 31.0, 7.0 + aF.w * 5.0)) * step(mod(uTime + aF.w * 31.0, 7.0 + aF.w * 5.0), 2.6);
          float flash = smoothstep(0.0, 0.3, lt) * (1.0 - smoothstep(0.3, 0.62, lt)) * burst;
          /* موجة تزامن ناعمة كل 20 ث تعبر السرب أفقياً */
          float w = mod(uTime, 20.0);
          float front = -1.3 + w * 0.55;
          float sync = exp(-pow((aF.x - front) / 0.16, 2.0)) * step(w, 5.0);
          flash = max(flash, sync);
          flash = mix(flash, 0.35, uNoFlash);
          /* مسار J أثناء الومضة: هبوط قصير ثم صعود */
          float j = lt / 0.62;
          float jy = (lt < 0.62 ? (-0.4 * sin(j * 3.14159) + j * 0.6) : 0.6) * 0.04 * H * (1.0 - uNoFlash);
          vec3 q = vec3(aF.w * 20.0, 0.0, uTime * 0.03);
          vec3 p = vec3(aF.x * H * uAsp, aF.y * H, aF.z) + vec3(snoise(q), snoise(q + 4.0), 0.0) * 0.9 + vec3(0.0, jy, 0.0);
          vec4 mv = bgRepel(modelViewMatrix * vec4(p, 1.0), 1.0);
          vA = 0.08 + flash;
          gl_Position = bgProjectMV(mv);
          gl_PointSize = bgPointSize(0.16 + 0.1 * flash);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_fly; uniform float uA_fly; varying float vA;
        void main(){ gl_FragColor = bgSprite(uC_fly, uA_fly * vA); }`
    });
    this.add(this.counted(new THREE.Points(fg, fMat), NF), 'frame', -760);
  }
}
