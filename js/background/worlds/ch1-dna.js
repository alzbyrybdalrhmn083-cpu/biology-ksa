/* ==========================================================================
 * الفصل 1 — دراسة الحياة: ثلاث أشرطة DNA مزدوجة شفافة في الطبقة البعيدة
 * على قوس هادئ يحيط بالكتاب (لا يعبر مستطيله)، وجسيمات طاقة (ATP) تلتف
 * حول الأشرطة ثم تنفصل وتصعد ببطء كالأنفاس.
 * 3 استدعاءات رسم: الأشرطة، الدرجات (InstancedMesh)، الجسيمات (Points).
 * ========================================================================== */
import { ChapterEnvironment } from '../ChapterEnvironment.js';
const THREE = window.THREE;

const HELIX_GLSL = /* glsl */`
uniform vec3 uP0[3]; uniform vec3 uP1[3]; uniform vec3 uP2[3];
uniform float uR; uniform float uTurns;
vec3 bez(int h, float s, out vec3 T){
  vec3 a = uP0[0], b = uP1[0], c = uP2[0];
  if (h == 1) { a = uP0[1]; b = uP1[1]; c = uP2[1]; }
  else if (h == 2) { a = uP0[2]; b = uP1[2]; c = uP2[2]; }
  T = normalize(2.0 * (1.0 - s) * (b - a) + 2.0 * s * (c - b));
  return (1.0 - s) * (1.0 - s) * a + 2.0 * (1.0 - s) * s * b + s * s * c;
}
vec3 strandPos(int h, float s, float strand, float rad, out vec3 radial, out vec3 T){
  vec3 C = bez(h, s, T);
  vec3 N = normalize(cross(T, vec3(0.0, 0.0, 1.0)));
  vec3 B = cross(T, N);
  float th = s * uTurns * 6.28318 + uTime * 0.04 + strand * 3.14159 + float(h) * 1.7;
  radial = N * cos(th) + B * sin(th);
  return C + radial * rad;
}
`;

export default class DNAWorld extends ChapterEnvironment {
  constructor() { super(1); }
  build() {
    const r = this.rand;
    this.color('strand', '#2EE6C5', '#0F8C7E'); this.alpha('strand', 0.85, 0.40);
    this.color('rung', '#5AD1FF', '#2C7FB8'); this.alpha('rung', 0.55, 0.30);
    this.color('mote', '#B8FFF1', '#6A5ACD'); this.color('mote2', '#9B7BFF', '#6A5ACD'); this.alpha('mote', 0.9, 0.25);

    /* محاور الأشرطة: منحنيات Bezier في إحداثيات شاشة معيارية عند أعماق مختلفة */
    const L = [
      [[-0.90, -1.00], [-0.80, 0.05], [-0.62, 1.12], -28],
      [[-0.62, 0.84], [0.0, 1.02], [0.64, 0.86], -22],
      [[0.66, -1.08], [0.88, -0.05], [0.92, 1.08], -17]
    ];
    const P0 = [], P1 = [], P2 = [];
    L.forEach(l => { P0.push(this.screen(l[0][0], l[0][1], l[3])); P1.push(this.screen(l[1][0], l[1][1], l[3])); P2.push(this.screen(l[2][0], l[2][1], l[3])); });
    const helixU = { uP0: { value: P0 }, uP1: { value: P1 }, uP2: { value: P2 }, uR: { value: 1.0 }, uTurns: { value: 6.5 } };

    /* 1) الأشرطة: 6 أشرطة (3 حلزونات × خيطان) في هندسة واحدة */
    const seg = this.n(400, 200);
    const sg = this.strip(seg, 6);
    const strandMat = this.mat({
      uniforms: helixU, vertexHead: HELIX_GLSL, side: THREE.DoubleSide,
      vertex: /* glsl */`
        attribute float aS; attribute float aSide; attribute float aId;
        varying float vS; varying float vSide; varying float vFres;
        void main(){
          int h = int(floor(aId * 0.5 + 0.01));
          float strand = mod(aId, 2.0);
          vec3 radial, T;
          vec3 p = strandPos(h, aS, strand, uR, radial, T);
          p += T * aSide * 0.13;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vec3 n = normalize(normalMatrix * radial);
          vFres = 1.0 - abs(dot(n, normalize(-mv.xyz)));
          vS = aS + float(h) * 0.31; vSide = aSide;
          gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_strand; uniform float uA_strand;
        varying float vS; varying float vSide; varying float vFres;
        void main(){
          float wave = 0.5 + 0.5 * sin(6.28318 * (vS * 3.0 - uTime / 9.0));
          float edge = 1.0 - vSide * vSide;
          float body = 0.35 + 0.65 * pow(vFres, 1.6);
          gl_FragColor = bgOut(uC_strand * (0.75 + 0.5 * wave), uA_strand * body * edge * (0.55 + 0.45 * wave));
        }`
    });
    this.add(new THREE.Mesh(sg, strandMat), 'frame', -800);

    /* 2) الدرجات (أزواج القواعد): كبسولات مُنسخة بين الخيطين */
    const per = this.n(120, 60), rungs = per * 3;
    const cyl = new THREE.CylinderGeometry(0.04, 0.04, 1, 6, 1, true);
    this.instAttrs(cyl, rungs, {
      aId: [1, (i, o) => { o[0] = Math.floor(i / per); }],
      aS: [1, (i, o) => { o[0] = ((i % per) + 0.5) / per; }]
    });
    const rungMat = this.mat({
      uniforms: helixU, vertexHead: HELIX_GLSL,
      vertex: /* glsl */`
        attribute float aId; attribute float aS;
        varying float vS; varying float vY;
        void main(){
          int h = int(aId + 0.01);
          vec3 radial, T;
          vec3 p0 = strandPos(h, aS, 0.0, uR, radial, T);
          vec3 C = p0 - radial * uR;
          vec3 w = normalize(cross(T, radial));
          vec3 p = C + radial * (position.y * 2.0 * uR * 0.94) + T * position.x + w * position.z;
          vS = aS + float(h) * 0.31; vY = position.y;
          gl_Position = bgProject(p);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_rung; uniform float uA_rung;
        varying float vS; varying float vY;
        void main(){
          float wave = 0.5 + 0.5 * sin(6.28318 * (vS * 3.0 - uTime / 9.0));
          float mid = 1.0 - smoothstep(0.38, 0.5, abs(vY));
          gl_FragColor = bgOut(uC_rung, uA_rung * (0.45 + 0.55 * wave) * mid);
        }`
    });
    this.add(this.counted(this.instanced(cyl, rungMat, rungs), rungs), 'frame', -799);

    /* 3) جسيمات الطاقة: تتبع الحلزون ثم تنفصل وتصعد على ضجيج دوّامي */
    const motes = this.n(1800, 700);
    const pg = this.points(motes, {
      aId: [1, (i, o) => { o[0] = i % 3; }],
      aS0: [1, (i, o) => { o[0] = r() * 0.92; }],
      aPhase: [1, (i, o) => { o[0] = r(); }],
      aRnd: [3, (i, o) => { o[0] = r(); o[1] = r(); o[2] = r(); }]
    });
    const moteMat = this.mat({
      uniforms: helixU, vertexHead: HELIX_GLSL,
      vertex: /* glsl */`
        attribute float aId; attribute float aS0; attribute float aPhase; attribute vec3 aRnd;
        varying float vA; varying float vViolet;
        void main(){
          int h = int(aId + 0.01);
          float f = fract(uTime / (14.0 * (0.8 + 0.4 * aRnd.x)) + aPhase);
          float s = clamp(aS0 + f * 0.1, 0.0, 1.0);
          vec3 radial, T;
          vec3 hp = strandPos(h, s, step(0.5, aRnd.y), uR * 1.3, radial, T);
          float rel = smoothstep(0.5, 1.0, f);
          vec3 q = aRnd * 9.0 + vec3(0.0, 0.0, uTime * 0.04);
          vec3 drift = vec3(snoise(q), 0.0, snoise(q.zxy)) * 1.6 * rel + vec3(0.0, rel * rel * 3.4, 0.0);
          vA = sin(3.14159 * f);
          vViolet = step(0.88, aRnd.z);
          gl_Position = bgProject(hp + drift);
          gl_PointSize = bgPointSize(0.11 + 0.06 * aRnd.x);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_mote; uniform vec3 uC_mote2; uniform float uA_mote;
        varying float vA; varying float vViolet;
        void main(){ gl_FragColor = bgSprite(mix(uC_mote, uC_mote2, vViolet), uA_mote * vA); }`
    });
    this.add(this.counted(new THREE.Points(pg, moteMat), motes), 'frame', -790);
  }
}
