/* ==========================================================================
 * QualityManager.js — تحديد فئة الجهاز (بلا شبكة) + سلّم أداء حسب FPS
 * السلّم: 0 كامل → 1 كثافة ×0.75 → 2 طبقات أقل → 3 تبسيط الأشعة/الانكسارات → 4 كثافة ×0.5
 * التغييرات عبر mesh.count والموحّدات فقط (بلا إعادة تركيب).
 * ========================================================================== */
export function detectTier() {
  try {
    const coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const cores = navigator.hardwareConcurrency || 8;
    const mem = navigator.deviceMemory != null ? navigator.deviceMemory : 8;
    return (coarse || cores <= 4 || mem <= 4) ? 'mobile' : 'desktop';
  } catch (e) { return 'desktop'; }
}

const LEVELS = [
  { density: 1.0,  octDrop: 0, simple: 0 },
  { density: 0.75, octDrop: 0, simple: 0 },
  { density: 0.75, octDrop: 1, simple: 0 },
  { density: 0.75, octDrop: 1, simple: 1 },
  { density: 0.5,  octDrop: 2, simple: 1 }
];

export class QualityManager {
  constructor(tier, onChange) {
    this.tier = tier;
    this.level = 0;
    this.onChange = onChange;
    this.low = tier === 'mobile' ? 42 : 55;
    this.high = 58;
    /* متوسط متحرك لمدة ثانيتين (مصفوفة دائرية محجوزة مسبقاً — بلا تخصيص أثناء التشغيل) */
    this.buf = new Float32Array(240);
    this.n = 0; this.head = 0; this.sum = 0; this.span = 0;
    this.belowFor = 0; this.aboveFor = 0; this.fps = 60;
  }
  get baseOctaves() { return this.tier === 'mobile' ? 2 : 4; }
  get params() {
    const L = LEVELS[this.level];
    return { level: this.level, density: L.density, octaves: Math.max(1, this.baseOctaves - L.octDrop), simple: L.simple };
  }
  /* يُستدعى كل إطار بزمن الإطار الحقيقي (بالثواني) */
  sample(dt) {
    if (!(dt > 0) || dt > 0.5) return;
    const buf = this.buf;
    if (this.n === buf.length) { this.sum -= buf[this.head]; this.span -= buf[this.head]; this.n--; }
    buf[(this.head + this.n) % buf.length] = dt; this.n++; this.sum += dt; this.span += dt;
    while (this.span > 2 && this.n > 1) { this.span -= buf[this.head]; this.sum -= buf[this.head]; this.head = (this.head + 1) % buf.length; this.n--; }
    this.fps = this.n / Math.max(this.sum, 1e-3);
    if (this.span < 1.5) return;
    if (this.fps < this.low) { this.belowFor += dt; this.aboveFor = 0; }
    else if (this.fps > this.high) { this.aboveFor += dt; this.belowFor = 0; }
    else { this.belowFor = 0; this.aboveFor = 0; }
    if (this.belowFor > 3 && this.level < LEVELS.length - 1) { this.level++; this.belowFor = 0; this.onChange(this.params); }
    else if (this.aboveFor > 10 && this.level > 0) { this.level--; this.aboveFor = 0; this.onChange(this.params); }
  }
}
