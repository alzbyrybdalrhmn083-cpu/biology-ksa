/* ==========================================================================
 * worlds/bio22/index.js — عوالم خلفيات «الأحياء 2-2»: المعرف (20 + رقم الفصل) ← وحدة العالم
 * كل معرف هنا له ألوان وأرضية في shared/palettes-bio22.js، ويُستعمل في chapters[].world بإعداد المقرر.
 * ========================================================================== */
export const WORLDS_BIO22 = {
  21: () => import('./bone-muscle.js'),
  22: () => import('./neural-net.js'),
  23: () => import('./blood-flow.js'),
  24: () => import('./villi.js'),
  25: () => import('./early-embryo.js'),
  26: () => import('./immune-cells.js'),
  27: () => import('./dividing-cells.js'),
  28: () => import('./chromosomes.js'),
  29: () => import('./karyotype.js'),
  30: () => import('./dna-strands.js')
};
