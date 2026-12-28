/* ==========================================================================
 * ChapterEnvironmentManager.js — سجلّ (فصل → عالم)، دورة الحياة، التلاشي المتقاطع،
 * إلغاء التبديل السريع ("آخر هدف يفوز")، والتحضير المسبق للفصل التالي.
 * لا يبقى أكثر من عالمين حيّين في أي لحظة.
 * ========================================================================== */
import { WORLDS_BIO22 } from './worlds/bio22/index.js';
const THREE = window.THREE;

const WORLD_MODULES = {
  1: () => import('./worlds/ch1-dna.js'),
  2: () => import('./worlds/ch2-tree-of-life.js'),
  3: () => import('./worlds/ch3-microbes.js'),
  4: () => import('./worlds/ch4-protists.js'),
  5: () => import('./worlds/ch5-fungi.js'),
  6: () => import('./worlds/ch6-animals.js'),
  7: () => import('./worlds/ch7-worms-mollusks.js'),
  8: () => import('./worlds/ch8-arthropods.js'),
  9: () => import('./worlds/ch9-echinoderms.js')
};
Object.assign(WORLD_MODULES, WORLDS_BIO22);
const ease = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const idle = fn => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 600 }) : setTimeout(fn, 60));

export class ChapterEnvironmentManager {
  constructor(sys) {
    this.sys = sys;
    this.current = null;       // { id, world, u, state: 'in'|'steady', delay, inDur }
    this.fading = [];          // [{ id, world, u, outDur, dolly }]
    this.prewarmed = null;     // { id, world } عالم جاهز غير معروض
    this.targetId = 0;
    this.token = 0;
    this.trash = [];           // يُتلف في الإطار التالي
    this.seed = 1;
  }

  alive() { return (this.current ? 1 : 0) + this.fading.length + (this.prewarmed ? 1 : 0); }

  async _load(id) {
    const mod = await WORLD_MODULES[id]();
    const World = mod.default;
    const w = new World();
    const s = this.sys;
    try { await w.mount({ bgScene: s.bgScene, camera: s.camera, renderer: s.renderer, uniforms: s.uniforms, tier: s.tier, theme: s.theme, seed: this.seed++ }); }
    catch (e) { try { w.dispose(); } catch (_) { } throw e; }
    w.setQuality(s.quality.params);
    /* تسخين المظلّلات قبل الظهور (r128: renderer.compile متزامن) */
    try {
      const tmp = new THREE.Scene(); tmp.add(w.frame); tmp.add(w.groundLayer);
      w.frame.traverse(o => { o.visible = true; }); w.groundLayer.traverse(o => { o.visible = true; });
      s.renderer.compile(tmp, s.camera);
      tmp.remove(w.frame); tmp.remove(w.groundLayer);
    } catch (e) { /* التسخين اختياري */ }
    w.setFade(0);
    return w;
  }

  _attach(w) { this.sys.frameRoot.add(w.frame); this.sys.bgScene.add(w.groundLayer); }
  _kill(entry) { if (entry && entry.world) { this.trash.push(entry.world); entry.world = null; } }

  /* durations: { out, inDelay, in, dolly } */
  setTarget(id, dur) {
    this.targetId = id;
    const tok = ++this.token;
    if (this.current && this.current.id === id) return;
    /* التبديل السريع: أتلف فوراً كل عالم ليس الحالي ولا الهدف */
    for (let i = this.fading.length - 1; i >= 0; i--) {
      const f = this.fading[i];
      if (f.id === id) { // الهدف ما زال يتلاشى خارجاً: نعيده من قيمته الحالية
        this.fading.splice(i, 1);
        if (this.current) { const c = this.current; this.fading.push({ id: c.id, world: c.world, u: c.u, outDur: dur.out, dolly: dur.dolly }); }
        this.current = { id, world: f.world, u: f.u, state: 'in', delay: 0, inDur: dur.in };
        f.world.dolly = 0; return;
      }
      this._kill(f); this.fading.splice(i, 1);
    }
    if (this.current) {
      const c = this.current; this.current = null;
      this.fading.push({ id: c.id, world: c.world, u: c.u, outDur: dur.out, dolly: dur.dolly });
    }
    if (this.prewarmed && this.prewarmed.id === id) {
      const w = this.prewarmed.world; this.prewarmed = null; this._attach(w);
      this.current = { id, world: w, u: 0, state: 'in', delay: dur.inDelay, inDur: dur.in };
      return;
    }
    if (this.prewarmed) { this._kill(this.prewarmed); this.prewarmed = null; }
    const t0 = performance.now();
    this._load(id).then(w => {
      if (tok !== this.token || this.targetId !== id || !this.sys.liveWanted() || this.current) { w.dispose(); return; }
      this._attach(w);
      const waited = (performance.now() - t0) / 1000;
      this.current = { id, world: w, u: 0, state: 'in', delay: Math.max(0, dur.inDelay - waited), inDur: dur.in };
    }).catch(e => console.warn('[bg] تعذّر تحميل عالم الفصل', id, e));
  }

  /* إطفاء كل العوالم بتلاشٍ (زر الإيقاف) */
  fadeOutAll(outDur) {
    this.token++; this.targetId = 0;
    if (this.prewarmed) { this._kill(this.prewarmed); this.prewarmed = null; }
    if (this.current) { const c = this.current; this.current = null; this.fading.push({ id: c.id, world: c.world, u: c.u, outDur, dolly: 0 }); }
  }
  disposeAll() {
    this.token++;
    if (this.current) this._kill(this.current); this.current = null;
    this.fading.forEach(f => this._kill(f)); this.fading.length = 0;
    if (this.prewarmed) this._kill(this.prewarmed); this.prewarmed = null;
    this.flushTrash();
  }

  prewarm(id) {
    if (!id || (this.current && this.current.id === id) || (this.prewarmed && this.prewarmed.id === id) || this.fading.length || this.alive() >= 2 || this._prewarming) return;
    this._prewarming = true;
    idle(() => {
      this._load(id).then(w => {
        this._prewarming = false;
        if (this.fading.length || this.alive() >= 2 || !this.sys.liveWanted() || (this.current && this.current.id === id)) { w.dispose(); return; }
        if (this.prewarmed) this._kill(this.prewarmed);
        this.prewarmed = { id, world: w };
      }).catch(() => { this._prewarming = false; });
    });
  }

  flushTrash() { while (this.trash.length) { const w = this.trash.pop(); try { w.dispose(); } catch (e) { console.warn('[bg] dispose', e); } } }

  update(dt, motion) {
    this.flushTrash();
    const md = dt * motion;
    const c = this.current;
    if (c) {
      if (c.state === 'in') {
        if (c.delay > 0) c.delay -= dt;
        else { c.u = Math.min(1, c.u + dt / c.inDur); if (c.u >= 1) c.state = 'steady'; }
        c.world.setFade(ease(c.u));
      }
      c.world.update(md, c.world.elapsed + md);
    }
    for (let i = this.fading.length - 1; i >= 0; i--) {
      const f = this.fading[i];
      f.u = Math.max(0, f.u - dt / f.outDur);
      const e = ease(f.u);
      f.world.setFade(e);
      f.world.dolly = f.dolly * (1 - e);
      f.world.update(md, f.world.elapsed + md);
      if (f.u <= 0) { this._kill(f); this.fading.splice(i, 1); } // يُتلف في الإطار التالي
    }
  }

  setTheme(theme) {
    const all = [this.current, this.prewarmed].concat(this.fading);
    all.forEach(e => { if (e && e.world) e.world.setTheme(theme, e === this.prewarmed); });
  }
  setQuality(params) {
    const all = [this.current, this.prewarmed].concat(this.fading);
    all.forEach(e => { if (e && e.world) e.world.setQuality(params); });
  }
  activeId() { return this.current ? this.current.id : 0; }
}
