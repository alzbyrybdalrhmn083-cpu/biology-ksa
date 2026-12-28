/* ==========================================================================
 * palettes-bio22.js — ألوان عوالم «الأحياء 2-2»: المعرف = 20 + رقم الفصل (21–30)
 * المفاتيح ومعانيها كما في palettes.js. يُضاف سطر الفصل مع عالمه في worlds/bio22/index.js.
 * ========================================================================== */
export const PALETTES_BIO22 = {
  21: {
    dark:  { base0: '#140A0C', base1: '#2B1518', haze: '#FF9E7A', ground: '#23110F', glow: '#FFC9A0', caustic: '#FFE3CC' },
    light: { base0: '#FBF5F2', base1: '#F6EAE6', haze: '#B5533A', ground: '#F4E9E4', glow: '#B5533A', caustic: '#FFFFFF' }
  },
  22: {
    dark:  { base0: '#060A22', base1: '#0F1846', haze: '#7FA8FF', ground: '#0C1338', glow: '#B69CFF', caustic: '#CFE0FF' },
    light: { base0: '#F2F4FD', base1: '#E8ECFA', haze: '#4657B8', ground: '#E9EDF9', glow: '#4657B8', caustic: '#FFFFFF' }
  },
  23: {
    dark:  { base0: '#17050A', base1: '#350D18', haze: '#FF6F7D', ground: '#290A13', glow: '#FF9A8F', caustic: '#FFD0C8' },
    light: { base0: '#FCF3F4', base1: '#F8E7E9', haze: '#B23249', ground: '#F6E6E8', glow: '#B23249', caustic: '#FFFFFF' }
  }
};
export const GROUND_BIO22 = {
  21: { relief: 0.55, caustic: 0.0 },
  22: { relief: 0.45, caustic: 0.0 },
  23: { relief: 0.5, caustic: 0.05 }
};
