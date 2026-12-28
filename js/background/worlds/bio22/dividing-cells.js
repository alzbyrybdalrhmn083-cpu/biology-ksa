/* ==========================================================================
 * العالم 27 (الأحياء 2-2، الفصل 7): خلايا تنقسم
 * خلايا شفافة حول الكتاب تمر ببطء شديد بالدورة: نواة، ثم كروموسومات تصطف على خط الاستواء،
 * ثم تنفصل نحو القطبين، ثم تتخصر الخلية إلى خليتين. لكل خلية توقيتها، وحولها جسيمات خافتة.
 * استدعاءا رسم: الخلايا (رباعي لكل خلية، والشكل في المظلل)، والجسيمات (Points).
 * ========================================================================== */
import { ChapterEnvironment } from '../../ChapterEnvironment.js';
const THREE = window.THREE;

/* f: موضع الخلية من الدورة. half: نصف المسافة بين المركزين، rad: نصف قطر كل خلية */
const CYCLE_GLSL = /* glsl */`
float ramp(float a, float b, float f){ return smoothstep(a, b, f); }
float halfGap(float f){ return 0.62 * ramp(0.54, 0.74, f) + 0.44 * ramp(0.72, 0.96, f); }
float radius(float f){ return mix(0.88, 1.0, ramp(0.0, 0.26, f)) - 0.21 * ramp(0.52, 0.74, f); }
`;

export default class DividingCellsWorld extends ChapterEnvironment {
  constructor() { super(27); }
  build(ctx) {
    const r = this.rand, tall = ctx.camera.aspect < 1, rnd = k => (r() - 0.5) * 2 * k;
    this.color('cell', '#35B98C', '#4FA98A'); this.color('rim', '#C8FFDF', '#1B6B4C'); this.alpha('cell', 0.92, 0.80);
    this.color('nuc', '#B79BFF', '#6A54B0'); this.color('chrA', '#FFC46B', '#B4641E'); this.color('chrB', '#8FE3FF', '#1C7396'); this.color('fibre', '#E9FFC4', '#4E8A4A');
    this.color('mote', '#A6F5CB', '#2C8A66'); this.color('mote2', '#E2FF9E', '#7A8F2A'); this.alpha('mote', 0.62, 0.30);

    /* [x, y, z, نصف القطر، موضع البداية في الدورة]: الأبعد أولا */
    const spots = (tall ? [
      [0.02, 0.96, -29, 1.35, 0.10], [-0.02, -0.96, -29, 1.4, 0.44], [0.18, 0.66, -24, 1.5, 0.60],
      [-0.17, -0.62, -23, 1.6, 0.38], [-0.17, 0.62, -21, 1.35, 0.30], [0.17, -0.66, -21, 1.35, 0.74]
    ] : [
      [0.10, 0.88, -33, 1.8, 0.14], [-1.08, 0.12, -31, 1.9, 0.72], [1.10, -0.40, -30, 2.0, 0.20], [0.50, 0.86, -30, 1.8, 0.56], [-0.32, -0.94, -30, 1.9, 0.40],
      [-0.46, 0.84, -27, 1.8, 0.28], [0.98, 0.10, -24, 2.0, 0.64], [0.62, -0.86, -21, 2.0, 0.44],
      [-0.90, -0.52, -20, 2.35, 0.50], [0.90, 0.70, -20, 2.1, 0.34], [-0.84, 0.56, -19, 2.1, 0.60]
    ]);
    const NC = spots.length, quad = new THREE.PlaneGeometry(2, 2);
    this.instAttrs(quad, NC, {
      aC: [4, (i, o) => { const p = this.screen(spots[i][0] + rnd(0.02), spots[i][1] + rnd(0.03), spots[i][2]); o[0] = p.x; o[1] = p.y; o[2] = p.z; o[3] = spots[i][3]; }],
      aQ: [4, (i, o) => { o[0] = spots[i][4]; o[1] = r() * 6.283; o[2] = spots[i][2] < -26 ? 0.62 : 1; o[3] = 0.8 + 0.4 * r(); }]
    });
    const cellMat = this.mat({
      side: THREE.DoubleSide,
      vertexHead: CYCLE_GLSL,
      vertex: /* glsl */`
        attribute vec4 aC; attribute vec4 aQ; varying vec2 vP; varying float vF; varying float vA; varying vec2 vS; varying vec2 vL;
        void main(){
          float f = fract(aQ.x + uTime / (150.0 * aQ.w)), s = aQ.y;
          vec2 p = position.xy * vec2(2.25, 1.35);
          float a = s + 0.22 * sin(uTime * 0.031 + s), c = cos(a), q = sin(a);
          vec3 o = aC.xyz + vec3(sin(uTime * 0.045 + s), cos(uTime * 0.038 + s * 1.7), 0.0) * 0.35;
          vP = p; vF = f; vS = vec2(s, aQ.x); vL = vec2(c * -0.5 + q * 0.75, q * 0.5 + c * 0.75);
          /* تخفت الخليتان الناتجتان قبل أن تبدأ خلية جديدة */
          vA = aQ.z * smoothstep(0.0, 0.07, f) * (1.0 - smoothstep(0.93, 1.0, f));
          gl_Position = bgProject(o + vec3(c * p.x - q * p.y, q * p.x + c * p.y, 0.0) * aC.w);
        }`,
      fragmentHead: CYCLE_GLSL + /* glsl */`
        float smin2(float a, float b, float k){ float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
        float cap(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)); }
        float body(vec2 p, float g, float R, float w){ float n = 0.028 * sin(3.0 * atan(p.y, p.x) + w) ; return smin2(length(p - vec2(g, 0.0)), length(p + vec2(g, 0.0)), 0.001 + 0.42 * smoothstep(0.0, 0.3, g) * (1.0 - smoothstep(0.72, 0.95, g))) - R + n; }`,
      fragment: /* glsl */`
        uniform vec3 uC_cell; uniform vec3 uC_rim; uniform vec3 uC_nuc; uniform vec3 uC_chrA; uniform vec3 uC_chrB; uniform vec3 uC_fibre; uniform float uA_cell;
        varying vec2 vP; varying float vF; varying float vA; varying vec2 vS; varying vec2 vL;
        void main(){
          float f = vF, g = halfGap(f), R = radius(f), w = vS.x + uTime * 0.07; vec2 p = vP;
          float d = body(p, g, R, w); if (d > 0.0) discard;
          /* سمك الخلية من بعدها عن الحافة، ومنه العمودي على السطح */
          vec2 e = vec2(0.02, 0.0), gr = normalize(vec2(body(p + e.xy, g, R, w) - d, body(p + e.yx, g, R, w) - d) + 1e-5);
          float k = clamp(1.0 + d / R, 0.0, 1.0), nz = sqrt(max(0.0, 1.0 - k * k)); vec3 n = vec3(gr * k, nz);
          float lit = 0.5 + 0.5 * dot(n, normalize(vec3(vL, 0.45))), rim = pow(1.0 - nz, 2.0), gran = snoise(vec3(p * 4.5 + vS.x * 7.0, w * 0.4));
          float a = (0.17 + 0.24 * lit * lit + 0.03 * gran + 0.66 * rim) * smoothstep(0.0, -0.045, d);
          vec3 c = mix(uC_cell, uC_rim, clamp(0.8 * rim + 0.22 * lit, 0.0, 1.0));
          /* الجهتان متماثلتان حول خط الاستواء */
          vec2 q = vec2(abs(p.x), p.y);
          float early = 1.0 - ramp(0.24, 0.32, f), late = ramp(0.70, 0.82, f);
          float n1 = length(p) - 0.46, n2 = length(q - vec2(g, 0.0)) - 0.36 * late, nu = max(early * smoothstep(0.02, -0.05, n1), late * smoothstep(0.02, -0.05, n2));
          float shell = early * smoothstep(0.05, 0.0, abs(n1)) + late * smoothstep(0.04, 0.0, abs(n2)), thread = smoothstep(0.32, 0.02, abs(snoise(vec3(p * 5.2 + vS.x, w * 0.3))));
          c = mix(c, uC_nuc, 0.75 * clamp(nu, 0.0, 1.0)); a += nu * (0.12 + 0.24 * thread) + 0.22 * shell;
          /* الكروموسومات: خمسة في كل جهة، تصطف ثم تتباعد وذراعاها إلى الخلف */
          float on = ramp(0.27, 0.35, f) * (1.0 - ramp(0.72, 0.82, f)), sep = ramp(0.46, 0.66, f), row = 0.21 * mix(1.0, 0.62, sep), id = clamp(floor(q.y / row + 0.5), -2.0, 2.0);
          float sx = mix(0.055, 0.60 + 0.35 * g, sep) + 0.16 * (1.0 - ramp(0.29, 0.40, f)) * sin(id * 2.6 + vS.x), y = id * row; vec2 h = vec2(sx, y);
          float ch = min(cap(q, h, h + vec2(-0.15 * sep, 0.085)), cap(q, h, h + vec2(-0.15 * sep, -0.085))), arm = on * smoothstep(0.058, 0.032, ch), core = on * smoothstep(0.035, 0.0, ch);
          /* الخيوط المغزلية من القطبين */
          float pole = 0.82 + 0.45 * g, tt = clamp(q.x / pole, 0.0, 1.0), env = 0.21 * (1.0 - tt * tt) + 0.004, fi = clamp(floor(p.y / env + 0.5), -3.0, 3.0), sp = ramp(0.29, 0.38, f) * (1.0 - ramp(0.62, 0.72, f)) * step(q.x, pole);
          float line = sp * smoothstep(0.018, 0.004, abs(p.y - fi * env)), star = sp * exp(-18.0 * length(q - vec2(pole, 0.0)));
          c = mix(c, uC_fibre, clamp(0.6 * line + star, 0.0, 1.0)); a += 0.20 * line + 0.5 * star;
          vec3 cc = mix(uC_chrA, uC_chrB, mod(id + 2.0, 2.0)); c = mix(c, mix(cc, uC_rim, 0.25 * core), arm); a = mix(a, 0.80 + 0.2 * core, arm);
          gl_FragColor = bgOut(c, uA_cell * vA * clamp(a, 0.0, 1.0));
        }`
    });
    this.add(this.instanced(quad, cellMat, NC), 'frame', -800);

    /* جسيمات خافتة في السائل */
    const NM = this.n(440, 170), pg = this.points(NM, {
      aP: [3, (i, o) => { const sd = i % 2 ? 1 : -1, v = this.screen(tall ? rnd(0.5) : sd * (0.5 + r() * 0.7), tall ? sd * (0.48 + r() * 0.6) : rnd(1.15), -14 - r() * 16); o[0] = v.x; o[1] = v.y; o[2] = v.z; }],
      aR: [3, (i, o) => { o[0] = r(); o[1] = r(); o[2] = r() < 0.3 ? 1 : 0; }]
    });
    const moteMat = this.mat({
      vertex: /* glsl */`
        attribute vec3 aP; attribute vec3 aR; varying float vA; varying float vK;
        void main(){
          float f = fract(uTime / (28.0 + 18.0 * aR.x) + aR.y);
          vec3 q = vec3(aP.xy * 0.10, uTime * 0.016 + aR.x * 5.0), p = aP + vec3(snoise(q), snoise(q.yzx) + 0.9 * (f - 0.5), 0.0) * 1.8;
          vA = sin(3.14159 * f) * (0.3 + 0.7 * aR.x); vK = aR.z;
          gl_Position = bgProject(p); gl_PointSize = bgPointSize(0.07 + 0.11 * aR.x * aR.x);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_mote; uniform vec3 uC_mote2; uniform float uA_mote; varying float vA; varying float vK;
        void main(){ gl_FragColor = bgSprite(mix(uC_mote, uC_mote2, vK), uA_mote * vA); }`
    });
    this.add(this.counted(new THREE.Points(pg, moteMat), NM), 'frame', -790);
  }
}
