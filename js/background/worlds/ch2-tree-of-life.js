/* ==========================================================================
 * الفصل 2 — تنظيم تنوع الحياة: شجرة حياة إجرائية متوهجة (بذرية، تفرّع تكراري)
 * تنبثق من أسفل خلف الكتاب بثلاثة جذوع (البكتيريا، العتائق، حقيقيات النوى)،
 * تحيط بتاجها 6 "كواكب" ممالك تدور على حلقات مائلة.
 * 4 استدعاءات رسم: الفروع (LineSegments)، عُقد الأصناف، الكواكب، أغلفتها الجوية.
 * ========================================================================== */
import { ChapterEnvironment } from '../ChapterEnvironment.js';
const THREE = window.THREE;

export default class TreeWorld extends ChapterEnvironment {
  constructor() { super(2); }
  build() {
    const r = this.rand, Z = -24, H = this.hh(Z);
    this.color('br0', '#F5C46B', '#B07A12'); this.color('br1', '#3EE08F', '#1E9E5A'); this.alpha('br', 1.0, 0.38);
    this.color('node', '#6FB8FF', '#2F6FB5'); this.alpha('node', 0.75, 0.30);
    this.alpha('planet', 0.55, 0.28);

    /* ---- توليد الشجرة: تفرّع تكراري بذري بإحداثيات الإطار ---- */
    const depthMax = this.n(6, 5), sub = this.n(4, 3);
    const pos = [], dep = [], tips = [];
    const root = new THREE.Vector3(0, -1.08 * H, Z);
    const trunks = [[-0.9, 'B'], [0.02, 'A'], [0.88, 'E']];
    const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), ctrl = new THREE.Vector3();
    const grow = (p0, ang, len, d, pathD) => {
      const p1 = new THREE.Vector3(p0.x + Math.sin(ang) * len, p0.y + Math.cos(ang) * len, p0.z + (r() - 0.5) * len * 0.5);
      ctrl.copy(p0).lerp(p1, 0.5); ctrl.x += (r() - 0.5) * len * 0.35;
      for (let k = 0; k < sub; k++) {
        const t0 = k / sub, t1 = (k + 1) / sub;
        bez(p0, ctrl, p1, t0, tmpA); bez(p0, ctrl, p1, t1, tmpB);
        pos.push(tmpA.x, tmpA.y, tmpA.z, tmpB.x, tmpB.y, tmpB.z);
        dep.push(pathD + t0 / (depthMax + 1), pathD + t1 / (depthMax + 1));
      }
      const nd = pathD + 1 / (depthMax + 1);
      if (d >= depthMax) { tips.push(p1); return; }
      if (d >= 2) tips.push(p1);
      const spread = 0.36 + r() * 0.24;
      grow(p1, ang - spread * (0.7 + r() * 0.6), len * (0.72 + r() * 0.1), d + 1, nd);
      grow(p1, ang + spread * (0.7 + r() * 0.6), len * (0.72 + r() * 0.1), d + 1, nd);
    };
    function bez(a, c, b, t, o) { const u = 1 - t; return o.set(u * u * a.x + 2 * u * t * c.x + t * t * b.x, u * u * a.y + 2 * u * t * c.y + t * t * b.y, u * u * a.z + 2 * u * t * c.z + t * t * b.z); }
    trunks.forEach(tr => grow(root, tr[0], H * 0.7, 0, 0));
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    lg.setAttribute('aDepth', new THREE.Float32BufferAttribute(dep, 1));
    const breathe = /* glsl */`
      uniform vec3 uRoot;
      vec3 breatheP(vec3 p){ return uRoot + (p - uRoot) * (1.0 + 0.015 * sin(6.28318 * uTime / 12.0)); }`;
    const shared = { uRoot: { value: root } };
    const lineMat = this.mat({
      uniforms: shared, vertexHead: breathe,
      vertex: /* glsl */`
        attribute float aDepth; varying float vD;
        void main(){ vD = aDepth; gl_Position = bgProject(breatheP(position)); }`,
      fragment: /* glsl */`
        uniform vec3 uC_br0; uniform vec3 uC_br1; uniform float uA_br; varying float vD;
        void main(){
          float p = fract(uTime / 4.0) * 1.3 - 0.1;
          float pulse = exp(-pow((vD - p) * 9.0, 2.0));
          vec3 c = mix(uC_br0, uC_br1, smoothstep(0.0, 0.9, vD));
          gl_FragColor = bgOut(c * (1.0 + pulse * 0.8), uA_br * (0.35 + 0.65 * pulse) * (1.0 - 0.3 * vD));
        }`
    });
    this.add(new THREE.LineSegments(lg, lineMat), 'frame', -800);

    /* ---- عُقد الأصناف: كرات صغيرة على أطراف الفروع ---- */
    const nNodes = Math.min(this.n(240, 110), tips.length);
    for (let i = tips.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = tips[i]; tips[i] = tips[j]; tips[j] = t; }
    const ico = new THREE.IcosahedronGeometry(1, 1);
    this.instAttrs(ico, nNodes, {
      aPos: [3, (i, o) => { const t = tips[i]; o[0] = t.x; o[1] = t.y; o[2] = t.z; }],
      aSeed: [1, (i, o) => { o[0] = r(); }]
    });
    const nodeMat = this.mat({
      uniforms: shared, vertexHead: breathe,
      vertex: /* glsl */`
        attribute vec3 aPos; attribute float aSeed; varying float vFr; varying float vSeed;
        void main(){
          vec3 c = breatheP(aPos);
          vec4 mv = modelViewMatrix * vec4(c + position * (0.11 + 0.12 * aSeed) * ${(H / 9).toFixed(3)}, 1.0);
          vFr = 1.0 - abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
          vSeed = aSeed;
          gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform vec3 uC_node; uniform float uA_node; varying float vFr; varying float vSeed;
        void main(){
          float tw = 0.75 + 0.25 * sin(uTime * 0.6 + vSeed * 40.0);
          gl_FragColor = bgOut(uC_node, uA_node * (0.4 + 0.6 * vFr) * tw);
        }`
    });
    this.add(this.counted(this.instanced(ico, nodeMat, nNodes), nNodes), 'frame', -795);

    /* ---- 6 كواكب ممالك على حلقات مائلة حول التاج (0.02 rad/s) ---- */
    const hues = ['#E86A6A', '#E8B04A', '#7BD36A', '#4AC6E8', '#7A7BEA', '#D46AD8'];
    const hueL = ['#A23B3B', '#9A6B12', '#3B8A2E', '#1F7B98', '#4547A8', '#8E3592'];
    const canopy = new THREE.Vector3(0, 0.62 * H, Z);
    const sph = new THREE.IcosahedronGeometry(1, 3);
    const planetAttrs = {
      aCol: [3, (i, o) => { const c = new THREE.Color(hues[i]); o[0] = c.r; o[1] = c.g; o[2] = c.b; }],
      aColL: [3, (i, o) => { const c = new THREE.Color(hueL[i]); o[0] = c.r; o[1] = c.g; o[2] = c.b; }],
      aOrb: [4, (i, o) => { o[0] = H * (0.95 + 0.12 * (i % 3)) ; o[1] = (i / 6) * 6.28318 + r() * 0.4; o[2] = (r() - 0.5) * 0.9; o[3] = 0.42 + r() * 0.22; }]
    };
    const orbit = /* glsl */`
      uniform vec3 uCanopy; uniform float uAspect;
      attribute vec3 aCol; attribute vec3 aColL; attribute vec4 aOrb;
      vec3 planetCenter(){
        float a = aOrb.y + uTime * 0.02;
        vec3 p = vec3(cos(a) * aOrb.x * uAspect, sin(a) * aOrb.x * 0.42, sin(a) * aOrb.x * 0.6);
        float ct = cos(aOrb.z), st = sin(aOrb.z);
        p.xy = vec2(p.x * ct - p.y * st, p.x * st + p.y * ct);
        return uCanopy + p;
      }`;
    const pu = { uCanopy: { value: canopy }, uAspect: { value: 1.62 } };
    const mkPlanet = (shell) => this.mat({
      uniforms: pu, vertexHead: orbit, side: shell ? THREE.BackSide : THREE.FrontSide,
      vertex: /* glsl */`
        varying float vFr; varying vec3 vCol;
        void main(){
          vec4 mv = modelViewMatrix * vec4(planetCenter() + position * aOrb.w * ${(H / 9).toFixed(3)} * ${shell ? '1.45' : '1.0'}, 1.0);
          vFr = 1.0 - abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
          vCol = mix(aCol, aColL, uTheme);
          gl_Position = bgProjectMV(mv);
        }`,
      fragment: /* glsl */`
        uniform float uA_planet; varying float vFr; varying vec3 vCol;
        void main(){
          ${shell ? 'float k = pow(1.0 - vFr, 2.0) * 0.5;' : 'float k = 0.35 + 0.65 * pow(vFr, 1.5);'}
          gl_FragColor = bgOut(vCol, uA_planet * k);
        }`
    });
    const planets = this.instanced(sph, mkPlanet(false), 6);
    this.instAttrs(sph, 6, planetAttrs);
    this.add(this.counted(planets, 6), 'frame', -790);
    const shellGeo = sph.clone();
    this.add(this.counted(this.instanced(shellGeo, mkPlanet(true), 6), 6), 'frame', -791);
  }
}
