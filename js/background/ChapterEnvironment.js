/* ==========================================================================
 * ChapterEnvironment.js — الفئة الأساسية لكل عالم فصل + مصنع الخامات
 *
 * الواجهة:
 *   id, mount(ctx) → Promise, update(dt, elapsed), setFade(f), setTheme(theme),
 *   setQuality(params), dispose()
 *
 * الإطار المحلي (frame): محاذٍ لاتجاه الكاميرا الافتراضي ومركزه هدف الكاميرا.
 *   x = يمين الشاشة، y = أعلى الشاشة، z = نحو الكاميرا (العمق سالب).
 *   المسافة من الكاميرا ≈ D - z حيث D = 11.8 (مسافة الكتاب).
 *   الطبقة البعيدة: z ∈ [-1.2D, -3D] — الطبقة الوسطى: z ∈ [-0.35D, -1.2D].
 * الطبقة الأرضية (groundLayer): إحداثيات العالم، على مستوى y = -0.6 حول الكتاب (لا تحته).
 * ========================================================================== */
import { SHARED_UNIFORMS_GLSL, NOISE_GLSL, VERTEX_HELPERS_GLSL, FRAGMENT_HELPERS_GLSL } from './shared/noise.glsl.js';
import { disposeDeep } from './shared/disposeDeep.js';
const THREE = window.THREE;

export const FRAME_D = 11.8;
export const TAN_HALF_FOV = Math.tan(15 * Math.PI / 180);
export const ASPECT_NOMINAL = 1.78;

/* مولّد أرقام عشوائية بذري (mulberry32) */
export function rng(seed) {
  let a = (seed >>> 0) || 1;
  return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const easeInOutCubic = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

/* مصنع الخامات: يغلّف الفرق بين المصيّرات. هذا المشروع يستعمل WebGLRenderer (r128)
 * لذا الخامات ShaderMaterial بلغة GLSL. نقطة تبديل واحدة لو انتقل المشروع إلى WebGPU لاحقاً. */
export const materialFactory = {
  kind: 'webgl-glsl',
  create(opts) {
    return new THREE.ShaderMaterial({
      uniforms: opts.uniforms,
      vertexShader: SHARED_UNIFORMS_GLSL + NOISE_GLSL + VERTEX_HELPERS_GLSL + (opts.vertexHead || '') + opts.vertex,
      fragmentShader: SHARED_UNIFORMS_GLSL + NOISE_GLSL + FRAGMENT_HELPERS_GLSL + (opts.fragmentHead || '') + opts.fragment,
      transparent: true, depthWrite: false, depthTest: false,
      side: opts.side || THREE.FrontSide,
      blending: THREE.AdditiveBlending
    });
  }
};

export class ChapterEnvironment {
  constructor(id) {
    this.id = id;
    this.frame = new THREE.Group(); this.frame.name = 'bg-world-' + id;
    this.groundLayer = new THREE.Group(); this.groundLayer.name = 'bg-world-ground-' + id;
    this.uniforms = { uTime: { value: 0 }, uFade: { value: 0 } };
    this.materials = []; this.countedList = []; this.palette = {};
    this.fade = 0; this.q = 1; this.elapsed = 0; this.age = 0;
    this.theme = 'dark'; this.themeK = 0; this.themeFrom = 0; this.themeT = 1;
    this.dolly = 0;
  }

  /* ---------- أدوات للعوالم ---------- */
  n(desktop, mobile) { return this.mobile ? mobile : desktop; }
  /* نصف ارتفاع منفذ العرض عند عمق z في الإطار */
  hh(z) { return (FRAME_D - z) * TAN_HALF_FOV; }
  /* تحويل إحداثيات شاشة معيارية (X,Y ∈ [-1,1]) عند العمق z إلى إحداثيات الإطار */
  screen(X, Y, z, out) { const h = this.hh(z); out = out || new THREE.Vector3(); return out.set(X * h * ASPECT_NOMINAL, Y * h, z); }
  /* لون يتغيّر مع السمة: يُنشئ موحّداً uC_name */
  color(name, dark, light) {
    const u = { value: new THREE.Color(dark) };
    this.palette[name] = { dark: new THREE.Color(dark), light: new THREE.Color(light), u };
    this.uniforms['uC_' + name] = u; return u;
  }
  /* ألفا/شدّة تتغيّر مع السمة: موحّد uA_name */
  alpha(name, dark, light) {
    const u = { value: dark };
    this.palette[name] = { dark, light, u, scalar: true };
    this.uniforms['uA_' + name] = u; return u;
  }
  mat(opts) {
    const uniforms = Object.assign({}, this.shared, this.uniforms, opts.uniforms || {});
    const m = materialFactory.create(Object.assign({}, opts, { uniforms }));
    m.userData.blendMode = opts.blend || 'auto'; // auto: مضاف في الداكن، عادي في الفاتح
    this.materials.push(m);
    return m;
  }
  /* يسجّل كائناً كثافته تتبع الجودة والتلاشي (mesh.count أو drawRange) */
  counted(obj, max) {
    this.countedList.push({ obj, max });
    return obj;
  }
  add(obj, layer, order) {
    obj.frustumCulled = false;
    obj.renderOrder = order != null ? order : (layer === 'ground' ? -600 : -800);
    (layer === 'ground' ? this.groundLayer : this.frame).add(obj);
    return obj;
  }
  /* هندسة شريط بارامتري: segments × 2 رؤوس لكل نسخة، سمات aS (0..1) و aSide (±1) و aId */
  strip(segments, copies) {
    copies = copies || 1;
    const vpc = (segments + 1) * 2, nv = vpc * copies;
    const s = new Float32Array(nv), side = new Float32Array(nv), id = new Float32Array(nv), pos = new Float32Array(nv * 3);
    const idx = [];
    for (let c = 0; c < copies; c++) {
      for (let i = 0; i <= segments; i++) {
        const k = c * vpc + i * 2;
        s[k] = s[k + 1] = i / segments; side[k] = -1; side[k + 1] = 1; id[k] = id[k + 1] = c;
        if (i < segments) { idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
    g.setAttribute('aSide', new THREE.BufferAttribute(side, 1));
    g.setAttribute('aId', new THREE.BufferAttribute(id, 1));
    g.setIndex(idx);
    return g;
  }
  /* سحابة نقاط بسمات مولّدة: attrs = { name: [itemSize, fn(i, out[])] } */
  points(count, attrs) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    this._fillAttrs(g, count, attrs, THREE.BufferAttribute);
    return g;
  }
  /* سمات لكل نسخة على هندسة أساس (للاستعمال مع InstancedMesh) */
  instAttrs(geo, count, attrs) { this._fillAttrs(geo, count, attrs, THREE.InstancedBufferAttribute); return geo; }
  _fillAttrs(g, count, attrs, Ctor) {
    const tmp = [0, 0, 0, 0];
    Object.keys(attrs).forEach(name => {
      const [size, fn] = attrs[name], arr = new Float32Array(count * size);
      for (let i = 0; i < count; i++) { fn(i, tmp); for (let k = 0; k < size; k++) arr[i * size + k] = tmp[k]; }
      g.setAttribute(name, new Ctor(arr, size));
    });
  }
  instanced(geo, mat, count) {
    const m = new THREE.InstancedMesh(geo, mat, count);
    m.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    return m;
  }

  /* ---------- دورة الحياة ---------- */
  async mount(ctx) {
    this.ctx = ctx; this.shared = ctx.uniforms; this.tier = ctx.tier; this.mobile = ctx.tier === 'mobile';
    this.countedList = [];
    this.rand = rng(ctx.seed * 7919 + this.id * 104729);
    /* يبدأ العالم من طور بذري غير صفري حتى لا يبدو أنه "يبدأ" */
    this.elapsed = 30 + this.rand() * 90;
    this.build(ctx);
    this.setTheme(ctx.theme, true);
    this.applyCounts();
  }
  build() { }
  tick() { }
  update(dt, elapsed) {
    this.elapsed = elapsed; this.uniforms.uTime.value = elapsed;
    this.age += dt;
    if (this.themeT < 1) {
      this.themeT = Math.min(1, this.themeT + dt / 0.4);
      this._applyTheme(easeInOutCubic(this.themeT));
    }
    this.frame.position.z = -this.dolly;
    this.tick(dt, elapsed);
  }
  setFade(f) {
    if (Math.abs(f - this.fade) < 1e-4 && f !== 0 && f !== 1) return;
    this.fade = f; this.uniforms.uFade.value = f; this.applyCounts();
  }
  setQuality(params) { this.q = params.density; this.applyCounts(); }
  applyCounts() {
    if (!this.countedList) return;
    const k = this.q * Math.min(1, this.fade * 1.25);
    for (let i = 0; i < this.countedList.length; i++) {
      const c = this.countedList[i], n = Math.max(0, Math.min(c.max, Math.ceil(c.max * k)));
      if (c.obj.isInstancedMesh) c.obj.count = n; else c.obj.geometry.setDrawRange(0, n);
      c.obj.visible = n > 0;
    }
  }
  setTheme(theme, instant) {
    this.theme = theme === 'light' ? 'light' : 'dark';
    const to = this.theme === 'light' ? 1 : 0;
    /* المزج: مضاف في الداكن (توهّج)، عادي في الفاتح (حبر) — الحالة تُقرأ كل رسم بلا إعادة ترجمة */
    this.materials.forEach(m => { m.blending = (m.userData.blendMode === 'normal' || to === 1) ? THREE.NormalBlending : THREE.AdditiveBlending; });
    if (instant) { this.themeFrom = to; this.themeK = to; this.themeT = 1; this._applyTheme(1); return; }
    this.themeFrom = this.themeK; this.themeT = 0;
  }
  _applyTheme(e) {
    const to = this.theme === 'light' ? 1 : 0;
    this.themeK = this.themeFrom + (to - this.themeFrom) * e;
    const k = this.themeK;
    Object.keys(this.palette).forEach(name => {
      const p = this.palette[name];
      if (p.scalar) p.u.value = p.dark + (p.light - p.dark) * k;
      else p.u.value.copy(p.dark).lerp(p.light, k);
    });
  }
  dispose() {
    disposeDeep(this.frame); disposeDeep(this.groundLayer);
    this.materials.length = 0; this.countedList = [];
    if (this.onDispose) this.onDispose();
  }
}
