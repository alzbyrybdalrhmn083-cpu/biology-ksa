/* ==========================================================================
 * palettes.js — ألوان الخلفية (Backdrop + Ground) لكل فصل × {داكن، فاتح}
 * base0 = الأطراف/الأعلى، base1 = الوسط/الأسفل، haze = ضباب ملوّن خفيف،
 * ground = لون الأرضية العضوية، glow = توهّج التلامس تحت الكتاب (الداكن فقط)،
 * caustic = لون انعكاسات الماء (الفصل 9 وبدرجة أقل الفصل 4).
 * الفاتح: L* 94–97 بصبغة باردة (أزرق/أخضر/لافندر) — ليس رمادياً ولا كريمياً.
 * ========================================================================== */
import { PALETTES_BIO22, GROUND_BIO22 } from './palettes-bio22.js';
export const PALETTES = {
  1: {
    dark:  { base0: '#03121A', base1: '#072630', haze: '#2EE6C5', ground: '#06222B', glow: '#28FFBE', caustic: '#9FF3FF' },
    light: { base0: '#EEF8F7', base1: '#E3F2F6', haze: '#0F8C7E', ground: '#E6F3F3', glow: '#0F8C7E', caustic: '#FFFFFF' }
  },
  2: {
    dark:  { base0: '#050B1C', base1: '#0B1733', haze: '#6FB8FF', ground: '#0A1530', glow: '#F5C46B', caustic: '#9FF3FF' },
    light: { base0: '#F2F6FC', base1: '#E8EFFA', haze: '#2F6FB5', ground: '#E9EFF9', glow: '#2F6FB5', caustic: '#FFFFFF' }
  },
  3: {
    dark:  { base0: '#04140F', base1: '#0A2419', haze: '#A6F05A', ground: '#0A2217', glow: '#A6F05A', caustic: '#CFFFE0' },
    light: { base0: '#EEF8F1', base1: '#E4F3E9', haze: '#3F8F1F', ground: '#E6F3EA', glow: '#3F8F1F', caustic: '#FFFFFF' }
  },
  4: {
    dark:  { base0: '#031A24', base1: '#0A3B4A', haze: '#7CFFD8', ground: '#082F3B', glow: '#7CFFD8', caustic: '#BFF6FF' },
    light: { base0: '#EAF8FB', base1: '#F6FCFD', haze: '#1C8C7A', ground: '#E2F3F7', glow: '#1C8C7A', caustic: '#FFF6D8' }
  },
  5: {
    dark:  { base0: '#0E0A07', base1: '#1A120A', haze: '#FFB45C', ground: '#17100A', glow: '#9CFF6B', caustic: '#FFF1C2' },
    light: { base0: '#EEF3EA', base1: '#E6EEE2', haze: '#4E7F2A', ground: '#E5EDE0', glow: '#4E7F2A', caustic: '#FFFFFF' }
  },
  6: {
    dark:  { base0: '#0A1030', base1: '#141E4A', haze: '#66E0FF', ground: '#111A42', glow: '#9FE8FF', caustic: '#9FE8FF' },
    light: { base0: '#F1F5FF', base1: '#E7EDFC', haze: '#2A6FB0', ground: '#E9EEFB', glow: '#2A6FB0', caustic: '#FFFFFF' }
  },
  7: {
    dark:  { base0: '#02060F', base1: '#081633', haze: '#B07CFF', ground: '#07122A', glow: '#4FF0E0', caustic: '#F4ECFF' },
    light: { base0: '#EEF1F8', base1: '#E6EAF5', haze: '#6B3FC4', ground: '#E8EBF5', glow: '#6B3FC4', caustic: '#FFFFFF' }
  },
  8: {
    dark:  { base0: '#0B0904', base1: '#16120A', haze: '#C98B2B', ground: '#141008', glow: '#FFD36E', caustic: '#FFD36E' },
    light: { base0: '#EEF2F0', base1: '#E5ECE9', haze: '#8C6418', ground: '#E6ECE9', glow: '#8C6418', caustic: '#FFFFFF' }
  },
  9: {
    dark:  { base0: '#021018', base1: '#06303A', haze: '#9FF3FF', ground: '#0A3038', glow: '#9FF3FF', caustic: '#9FF3FF' },
    light: { base0: '#EAF7F7', base1: '#E2F2F3', haze: '#2C8C8C', ground: '#DDEFF0', glow: '#2C8C8C', caustic: '#FFFFFF' }
  }
};

/* معاملات الأرضية لكل فصل (تتشكّل تدريجياً بين الفصول بدلاً من القفز) */
export const GROUND_PARAMS = {
  1: { relief: 0.55, caustic: 0.0 },
  2: { relief: 0.45, caustic: 0.0 },
  3: { relief: 0.7,  caustic: 0.0 },
  4: { relief: 0.4,  caustic: 0.35 },
  5: { relief: 0.9,  caustic: 0.0 },
  6: { relief: 0.35, caustic: 0.1 },
  7: { relief: 0.6,  caustic: 0.15 },
  8: { relief: 0.5,  caustic: 0.0 },
  9: { relief: 0.65, caustic: 1.0 }
};

/* عوالم «الأحياء 2-2» (21–30): ألوانها ومعاملات أرضيتها في ملفها */
Object.assign(PALETTES, PALETTES_BIO22);
Object.assign(GROUND_PARAMS, GROUND_BIO22);

/* تحويلات اللون: sRGB ↔ خطي (للمزج الخطي أثناء الانتقالات) */
function toLin(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
function toSrgb(c) { return c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; }
export function hexToLinear(hex, out) {
  const n = parseInt(hex.slice(1), 16);
  out[0] = toLin(((n >> 16) & 255) / 255); out[1] = toLin(((n >> 8) & 255) / 255); out[2] = toLin((n & 255) / 255);
  return out;
}
/* مزج خطي ثم كتابة القيمة بفضاء sRGB في THREE.Color (خامات الخلفية تكتب sRGB مباشرة) */
export function mixLinearToColor(a, b, t, color) {
  color.r = toSrgb(a[0] + (b[0] - a[0]) * t);
  color.g = toSrgb(a[1] + (b[1] - a[1]) * t);
  color.b = toSrgb(a[2] + (b[2] - a[2]) * t);
  return color;
}
export const PALETTE_KEYS = ['base0', 'base1', 'haze', 'ground', 'glow', 'caustic'];
