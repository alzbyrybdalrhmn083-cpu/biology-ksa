/* ==========================================================================
 * BackgroundSystem.js — خلفيات حية إجرائية لكل فصل (biology-ksa)
 *
 * يملك: bgScene (بلا أضواء ولا ضباب مشهد)، ترتيب الرسم، المنطقة الآمنة، السمة،
 * الجودة، زر «خلفية الفصل الحية»، الإيقاف عند إخفاء التبويب، وفقدان سياق WebGL.
 *
 * ترتيب الرسم (الضمان الأساسي ألا يغطي شيءٌ الكتاب):
 *   renderer.clear() → render(bgScene) → renderer.clearDepth() → render(mainScene)
 * يُربط من book-stage.js بسطر واحد: window.BioBackground.attach({...}).render()
 * ========================================================================== */
import { createBackdrop } from './shared/Backdrop.js';
import { createGround } from './shared/OrganicGround.js';
import { SafeZone } from './shared/SafeZone.js';
import { QualityManager, detectTier } from './shared/QualityManager.js';
import { PALETTES, GROUND_PARAMS, PALETTE_KEYS, hexToLinear, mixLinearToColor } from './shared/palettes.js';
import { ChapterEnvironmentManager } from './ChapterEnvironmentManager.js';
import { FRAME_D } from './ChapterEnvironment.js';

const THREE = window.THREE;
const LS_KEY = 'ahyaa1.liveChapterBg';
const ease = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const params = new URLSearchParams(location.search);
const DEBUG = params.get('bgdebug') === '1';
/* العوالم المعرّفة: 1–9 («أحياء ١» و«٢-١») و21–30 (فصول «الأحياء 2-2») */
const isWorld = n => Object.prototype.hasOwnProperty.call(PALETTES, n);
const clampWorld = n => isWorld(n) ? n : Math.max(1, Math.min(9, n));
const BGW = parseInt(params.get('bgworld') || '0', 10) || 0;
const FORCE_WORLD = BGW > 0 ? clampWorld(BGW) : 0;

/* الفصل ← العالم الحي: من إعداد المقرر النشط (js/courses/<id>.js → chapters[id].world) */
function chapterToWorld(chapterId) {
  const C = window.BioCourses;
  const n = C ? C.chapterMeta(chapterId).world : 1;
  return isWorld(n) ? n : 1;
}
function lsGet() { try { return localStorage.getItem(LS_KEY); } catch (e) { return null; } }
function lsSet(v) { try { localStorage.setItem(LS_KEY, v); } catch (e) { } }

class BackgroundSystem {
  constructor(opts) {
    this.renderer = opts.renderer; this.mainScene = opts.scene; this.camera = opts.camera;
    this.book = opts.book; this.BK = opts.BK || window.BioKSA;
    this.target = opts.target ? opts.target.clone() : new THREE.Vector3(0, 0.65, 0.15);
    this.defaultEl = opts.defaultEl != null ? opts.defaultEl : 0.9;
    this.tier = detectTier();
    this.theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
    this.last = performance.now(); this.hidden = document.hidden; this.lost = false;
    this.chapter = FORCE_WORLD || 1;
    this.tmpV = new THREE.Vector2(); this.tmpV3 = new THREE.Vector3();

    /* ---- المشهد الخلفي: بلا أضواء، بلا fog، بلا environment ---- */
    this.bgScene = new THREE.Scene(); this.bgScene.name = 'bgScene';
    this.bgScene.autoUpdate = true;
    this.frameRoot = new THREE.Group(); this.frameRoot.name = 'bg-frame';
    this.frameRoot.position.copy(this.target); this.frameRoot.rotation.x = -this.defaultEl;
    this.bgScene.add(this.frameRoot);

    const dpr = this.renderer.getPixelRatio();
    this.uniforms = {
      uTheme: { value: this.theme === 'light' ? 1 : 0 },
      uSafeRect: { value: new THREE.Vector4(-0.55, -0.5, 0.55, 0.6) }, uSafeFeather: { value: 0.16 },
      uBookViewZ: { value: -14 }, uFogNear: { value: FRAME_D * 2.0 }, uFogFar: { value: FRAME_D * 5.5 },
      uDensity: { value: 1 }, uPixelRatio: { value: dpr }, uMaxPx: { value: (this.tier === 'mobile' ? 4 : 6) * dpr },
      uReducedMotion: { value: 0 }, uOct: { value: this.tier === 'mobile' ? 2 : 4 }, uSimple: { value: 0 }, uNoFlash: { value: 0 },
      uRes: { value: new THREE.Vector2(1, 1) }
    };
    this.backdrop = createBackdrop(this.uniforms); this.bgScene.add(this.backdrop.mesh);
    this.ground = createGround(this.uniforms); this.bgScene.add(this.ground.mesh);
    this.safe = new SafeZone(this.camera, this.book, this.uniforms);
    this.quality = new QualityManager(this.tier, p => this._applyQuality(p));
    this._applyQuality(this.quality.params);
    this.manager = new ChapterEnvironmentManager(this);

    /* ---- لوحة الألوان المعروضة (تُمزج خطياً أثناء الانتقالات) ---- */
    this.pal = {}; PALETTE_KEYS.forEach(k => { this.pal[k] = { cur: [0, 0, 0], from: [0, 0, 0], to: [0, 0, 0] }; });
    this.gp = { relief: { cur: 0.5, from: 0.5, to: 0.5 }, caustic: { cur: 0, from: 0, to: 0 } };
    this.palT = 1; this.palDur = 1.2; this.themeT = 1; this.themeFrom = this.uniforms.uTheme.value;
    this._setPaletteTarget(true);
    this.bgTime = 20;

    /* ---- الحالة: مفعّل؟ تقليل الحركة؟ ---- */
    this.mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    this.reduced = !!(this.mq && this.mq.matches);
    const saved = lsGet();
    this.enabled = saved !== '0';
    this.explicitOn = saved === '1';
    this._bind();
    this._applyMotionMode();
    if (this.enabled) this.manager.setTarget(this.chapter, this._dur(true));
    if (DEBUG) this._debugInit();
  }

  liveWanted() { return this.enabled && !this.lost; }
  /* مضاعف الحركة: 1 عادي، 0.25 عند تقليل الحركة مع تفعيل صريح، 0 = إطار ثابت */
  _motion() { if (!this.reduced) return 1; return this.explicitOn ? 0.25 : 0; }
  _dur(first) {
    if (this.reduced) return { out: 0.3, inDelay: 0, in: 0.3, dolly: 0 };
    if (first) return { out: 0.4, inDelay: 0, in: 0.6, dolly: 0 };
    return { out: 0.8, inDelay: 0.4, in: 0.8, dolly: FRAME_D * 0.03 };
  }
  _applyMotionMode() {
    const m = this._motion();
    this.uniforms.uReducedMotion.value = this.reduced ? 1 : 0;
    this.uniforms.uNoFlash.value = this.reduced ? 1 : 0;
    this.motion = m;
  }
  _applyQuality(p) {
    this.uniforms.uOct.value = p.octaves; this.uniforms.uSimple.value = p.simple; this.uniforms.uDensity.value = p.density;
    if (this.manager) this.manager.setQuality(p);
  }

  /* ---------- لوحة الألوان ---------- */
  _setPaletteTarget(instant, dur) {
    const P = PALETTES[this.chapter][this.theme], G = GROUND_PARAMS[this.chapter];
    PALETTE_KEYS.forEach(k => { const e = this.pal[k]; e.from[0] = e.cur[0]; e.from[1] = e.cur[1]; e.from[2] = e.cur[2]; hexToLinear(P[k], e.to); if (instant) { e.cur[0] = e.to[0]; e.cur[1] = e.to[1]; e.cur[2] = e.to[2]; } });
    this.gp.relief.from = this.gp.relief.cur; this.gp.relief.to = G.relief;
    this.gp.caustic.from = this.gp.caustic.cur; this.gp.caustic.to = G.caustic;
    if (instant) { this.gp.relief.cur = G.relief; this.gp.caustic.cur = G.caustic; this.palT = 1; this._writePalette(1); }
    else { this.palT = 0; this.palDur = dur || 1.2; }
  }
  _writePalette(e) {
    const b = this.backdrop.uniforms, g = this.ground.uniforms, P = this.pal;
    PALETTE_KEYS.forEach(k => { const x = P[k]; if (e < 1) { x.cur[0] = x.from[0] + (x.to[0] - x.from[0]) * e; x.cur[1] = x.from[1] + (x.to[1] - x.from[1]) * e; x.cur[2] = x.from[2] + (x.to[2] - x.from[2]) * e; } else { x.cur[0] = x.to[0]; x.cur[1] = x.to[1]; x.cur[2] = x.to[2]; } });
    mixLinearToColor(P.base0.cur, P.base0.cur, 0, b.uBase0.value);
    mixLinearToColor(P.base1.cur, P.base1.cur, 0, b.uBase1.value);
    mixLinearToColor(P.haze.cur, P.haze.cur, 0, b.uHaze.value);
    mixLinearToColor(P.ground.cur, P.ground.cur, 0, g.uGround.value);
    mixLinearToColor(P.glow.cur, P.glow.cur, 0, g.uGlow.value);
    mixLinearToColor(P.caustic.cur, P.caustic.cur, 0, g.uCausticCol.value);
    const R = this.gp.relief, C = this.gp.caustic;
    R.cur = R.from + (R.to - R.from) * e; C.cur = C.from + (C.to - C.from) * e;
    g.uRelief.value = R.cur; g.uCaustic.value = C.cur;
  }

  /* ---------- الأحداث (اشتراك قراءة فقط) ---------- */
  _bind() {
    const BK = this.BK, offs = this.offs = [];
    const on = (n, f) => { if (BK && BK.on) { const r = BK.on(n, f); if (typeof r === 'function') offs.push(r); } };
    on('lesson:change', p => this._onLesson(p || {}));
    on('theme:change', p => this._onTheme((p && p.theme) || document.documentElement.dataset.theme));
    this.themeObs = new MutationObserver(() => this._onTheme(document.documentElement.dataset.theme));
    this.themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    /* الحالة الحالية إن كان الدرس قد حُمّل قبل الربط */
    try { const st = BK.getState && BK.getState(); if (st && st.pages && st.pages.length) this._onLesson({ pageIndex: st.pageIndex || 0 }, true); } catch (e) { }

    this.onVis = () => { this.hidden = document.hidden; if (!this.hidden) this.last = performance.now(); };
    document.addEventListener('visibilitychange', this.onVis);
    if (this.mq) {
      this.onMq = () => { this.reduced = this.mq.matches; this._applyMotionMode(); };
      if (this.mq.addEventListener) this.mq.addEventListener('change', this.onMq); else if (this.mq.addListener) this.mq.addListener(this.onMq);
    }
    const cv = this.renderer.domElement;
    this.onLost = e => { this.lost = true; this.manager.disposeAll(); };
    this.onRestored = () => { this.lost = false; if (this.enabled) this.manager.setTarget(this.chapter, this._dur(true)); };
    cv.addEventListener('webglcontextlost', this.onLost); cv.addEventListener('webglcontextrestored', this.onRestored);
    this._bindToggle();
    this.onResize = () => this._measureBars(); window.addEventListener('resize', this.onResize);
    this._measureBars();
  }
  _onLesson(p, silent) {
    let st = null; try { st = this.BK.getState(); } catch (e) { }
    const pages = st && st.pages, idx = p.pageIndex != null ? p.pageIndex : (st && st.pageIndex) || 0;
    const page = pages && pages[idx];
    const ch = FORCE_WORLD || chapterToWorld(page && page.chapterId);
    /* التحضير المسبق: عند آخر درس في الفصل نجهّز عالم الفصل التالي في وقت الخمول */
    if (pages && page && this.enabled) {
      const nextP = pages[idx + 1], prevP = pages[idx - 1];
      if (nextP && nextP.chapterId !== page.chapterId) this.manager.prewarm(FORCE_WORLD || chapterToWorld(nextP.chapterId));
      else if (prevP && prevP.chapterId !== page.chapterId) this.manager.prewarm(FORCE_WORLD || chapterToWorld(prevP.chapterId));
    }
    this._goChapter(ch, silent);
  }
  _onTheme(t) {
    t = t === 'light' ? 'light' : 'dark';
    if (t === this.theme) return;
    this.theme = t;
    this.themeFrom = this.uniforms.uTheme.value; this.themeT = 0;
    this._setPaletteTarget(false, 0.4);
    this.manager.setTheme(t);
  }

  /* ---------- زر «خلفية الفصل الحية» ---------- */
  _bindToggle() {
    const sw = document.getElementById('ui-livebg-switch');
    this.sw = sw;
    if (!sw) return;
    const sync = () => { sw.setAttribute('aria-checked', this.enabled ? 'true' : 'false'); sw.classList.toggle('is-on', this.enabled); };
    sync();
    this.onSwitch = () => {
      this.enabled = !this.enabled;
      this.explicitOn = this.enabled; // تفعيل صريح من المستخدم (يسمح بحركة 25٪ مع تقليل الحركة)
      lsSet(this.enabled ? '1' : '0');
      this._applyMotionMode(); sync();
      if (this.enabled) this.manager.setTarget(this.chapter, { out: 0.4, inDelay: 0, in: 0.6, dolly: 0 });
      else this.manager.fadeOutAll(0.4);
    };
    sw.addEventListener('click', this.onSwitch);
  }
  _measureBars() {
    const cv = this.renderer.domElement, r = cv.getBoundingClientRect(), h = Math.max(r.height, 1);
    const top = document.getElementById('ui-topbar'), pager = document.getElementById('ui-pager');
    const vis = el => el && el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden';
    const tb = vis(top) ? top.getBoundingClientRect().bottom : -100;
    const pt = vis(pager) ? pager.getBoundingClientRect().top : h + 100;
    this.backdrop.uniforms.uBands.value.set(1 - (tb - r.top) / h, 1 - (pt - r.top) / h);
  }

  /* ---------- الإطار ---------- */
  update(dt) {
    const u = this.uniforms;
    this.renderer.getDrawingBufferSize(this.tmpV);
    u.uRes.value.copy(this.tmpV);
    const dpr = this.renderer.getPixelRatio();
    if (dpr !== u.uPixelRatio.value) { u.uPixelRatio.value = dpr; u.uMaxPx.value = (this.tier === 'mobile' ? 4 : 6) * dpr; }
    /* الإطار المحلي يتبع مسافة الكاميرا (التكبير) ويبقى ثابت الاتجاه (اختلاف منظر طبيعي عند الدوران) */
    const dist = this.camera.position.distanceTo(this.target);
    const s = Math.max(0.5, dist / FRAME_D);
    this.frameRoot.scale.setScalar(s);
    u.uFogNear.value = dist * 2.0; u.uFogFar.value = dist * 5.5;
    this.safe.update(dt);
    this._barAcc = (this._barAcc || 0) + dt; if (this._barAcc > 1) { this._barAcc = 0; this._measureBars(); }

    if (this.themeT < 1) { this.themeT = Math.min(1, this.themeT + dt / 0.4); const to = this.theme === 'light' ? 1 : 0; u.uTheme.value = this.themeFrom + (to - this.themeFrom) * ease(this.themeT); }
    if (this.palT < 1) { this.palT = Math.min(1, this.palT + dt / this.palDur); this._writePalette(ease(this.palT)); }

    const live = this.enabled && !this.lost;
    const md = live ? this.motion : 0;
    this.bgTime += dt * md;
    this.backdrop.uniforms.uBgTime.value = this.bgTime; this.ground.uniforms.uBgTime.value = this.bgTime;
    this.manager.update(dt, md);
    if (live) this.quality.sample(dt);
  }

  render() {
    const now = performance.now();
    const dt = Math.min(Math.max((now - this.last) / 1000, 0), 0.05); this.last = now;
    const r = this.renderer, main = this.mainScene;
    /* الخلفية القديمة (تدرّج المشهد الرئيسي) تُعطَّل حتى لا تطلي فوق bgScene */
    if (main.background) main.background = null;
    if (!this.hidden) this.update(dt);
    const ac = r.autoClear;
    r.autoClear = false;
    r.clear();
    r.render(this.bgScene, this.camera);
    if (DEBUG) this.dbgBgCalls = r.info.render.calls;
    r.clearDepth();
    r.render(main, this.camera);
    r.autoClear = ac;
    if (DEBUG) this._debugTick(dt);
  }

  /* ---------- لوحة التشخيص (?bgdebug=1) ---------- */
  _debugInit() {
    const d = document.createElement('pre');
    d.style.cssText = 'position:fixed;z-index:9999;left:8px;bottom:84px;margin:0;padding:8px 10px;font:11px/1.45 ui-monospace,monospace;color:#cfe;background:rgba(0,0,0,.7);border-radius:8px;pointer-events:none;direction:ltr;text-align:left';
    document.body.appendChild(d); this.dbg = d; this.dbgAcc = 0;
  }
  _debugTick(dt) {
    this.dbgAcc += dt; if (this.dbgAcc < 0.25) return; this.dbgAcc = 0;
    const i = this.renderer.info, q = this.quality;
    this.dbg.textContent = 'fps ' + q.fps.toFixed(1) + '  tier ' + this.tier + '  level ' + q.level +
      '\nworld ' + this.manager.activeId() + '  alive ' + this.manager.alive() + '  enabled ' + this.enabled + '  motion ' + this.motion +
      '\nbg calls ' + (this.dbgBgCalls || 0) + '  main calls ' + i.render.calls +
      '\ngeometries ' + i.memory.geometries + '  textures ' + i.memory.textures;
  }
  debugInfo() {
    const i = this.renderer.info;
    return { world: this.manager.activeId(), alive: this.manager.alive(), fading: this.manager.fading.length, enabled: this.enabled, tier: this.tier, level: this.quality.level, fps: this.quality.fps, geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs ? i.programs.length : 0, bgCalls: this.dbgBgCalls };
  }
  /* للاختبار/التشخيص: فرض فصل معيّن */
  setChapter(n) { this._goChapter(clampWorld(n | 0), false); }
  _goChapter(ch, silent) {
    if (ch === this.chapter && (this.manager.targetId === ch || !this.enabled || silent)) return; // نفس الفصل: لا إعادة تركيب ولا إعادة ضبط
    this.chapter = ch;
    if (silent) { this._setPaletteTarget(true); return; } // الإقلاع: يُستهدف العالم مرة واحدة في المُنشئ
    this._setPaletteTarget(false, this.reduced ? 0.3 : 1.2);
    if (this.enabled && !this.lost) this.manager.setTarget(ch, this._dur(false));
  }

  destroy() {
    this.offs.forEach(f => { try { f(); } catch (e) { } });
    this.themeObs.disconnect();
    document.removeEventListener('visibilitychange', this.onVis);
    window.removeEventListener('resize', this.onResize);
    if (this.mq && this.onMq) { if (this.mq.removeEventListener) this.mq.removeEventListener('change', this.onMq); else this.mq.removeListener(this.onMq); }
    const cv = this.renderer.domElement; cv.removeEventListener('webglcontextlost', this.onLost); cv.removeEventListener('webglcontextrestored', this.onRestored);
    if (this.sw) this.sw.removeEventListener('click', this.onSwitch);
    this.manager.disposeAll();
    [this.backdrop.mesh, this.ground.mesh].forEach(m => { m.geometry.dispose(); m.material.dispose(); });
    if (this.dbg) this.dbg.remove();
  }
}

let instance = null;
window.BioBackground = {
  version: '1.0.0',
  attach(opts) {
    if (instance) return instance;
    try { instance = new BackgroundSystem(opts); }
    catch (e) { console.warn('[bg] تعذّر تشغيل الخلفية الحية، سيُستعمل التدرّج الأصلي', e); instance = null; }
    return instance;
  },
  get instance() { return instance; }
};
