/* =====================================================================
 * biology-ksa (محرك مشترك لكل المقررات) — js/book3d/model-registry.js
 * سجلّ المجسمات (طبقة مواءمة منفصلة عن ملفات بيانات الفصول JSON):
 *  - labelMode: 'leader'  ← مجسم تشريحي/تركيبي: بطاقات خارجية بخطوط إرشادية بلا تقاطع
 *               'embedded' ← مخطط مفاهيمي/مراحل/مقارنة: النص على القطع نفسها بلا خطوط خارجية
 *  - explode: رسم بياني بسيط للتفكيك (Explosion graph)
 *      order : ترتيب الطبقات من الخارج إلى الداخل (المفتاح الأول يتحرك أولاً)
 *      axis  : محور التقشير للطبقات المتداخلة (اتجاه في فضاء المجسم)
 *      out   : أجزاء زائدة (سوط، أهداب…) تُسحب للخارج على امتداد اتصالها، مع اتجاه اختياري
 *      fixed : أجزاء تبقى في مكانها (القلب)
 *      gap   : الفراغ بين القطع عند التفكيك الكامل (بوحدات المجسم)
 * أي مجسم غير مذكور هنا يأخذ قيماً تلقائية معقولة (انظر resolve).
 * ===================================================================== */
(function () {
  'use strict';

  /* مخططات مفاهيمية: مراحل، دورات حياة، مقارنات، جداول، أشجار تصنيف */
  const EMBEDDED = [
    'taxonomy_pyramid', 'cladogram', 'six_kingdoms', 'bacteria_shapes', 'virus_cycles', 'bacteria_reproduction', 'gram_wall',
    'protist_groups', 'malaria_cycle', 'algae_generations', 'hyphae_types', 'fungi_phyla', 'fairy_ring', 'basidio_cycle',
    'cleavage_stages', 'symmetry_types', 'body_cavities', 'proto_deutero', 'cnidarian_cycle', 'animal_phylogeny',
    'schisto_cycle', 'worm_compare', 'exo_molt', 'arthropod_resp', 'arthropod_classes', 'insect_mouthparts', 'metamorphosis',
    'centi_milli', 'life_levels', 'scientific_method', 'wing_homology', 'yeast_budding', 'prion'
  ];

  const SPEC = {
    bacteria: {
      explode: {
        order: ['capsule', 'wall', 'membrane', 'cytoplasm', 'nucleoid', 'plasmid'],
        axis: [0, 1, 0.35], fixed: ['nucleoid'],
        out: { flagellum: [-1, 0, 0], pili: [0.35, 0.25, 1] }, gap: 0.12
      }
    },
    cell: {
      explode: { order: ['membrane', 'er', 'golgi', 'mitochondria', 'lysosomes', 'ribosomes', 'centrioles', 'nucleus'], axis: [0, 1, 0.3], fixed: ['nucleus'], gap: 0.1 }
    },
    plant_cell: { explode: { axis: [0, 1, 0.3], gap: 0.1 } },
    virus: { explode: { axis: [0, 1, 0], gap: 0.12 } },
    adenovirus: { explode: { axis: [0, 1, 0.2], gap: 0.12 } },
    hiv_virus: { explode: { axis: [0, 1, 0.2], gap: 0.1 } },
    dna: { explode: { axis: [1, 0, 0], gap: 0.08 } },
    microscope: { explode: { axis: [1, 0, 0.4], gap: 0.1 } }
  };

  function resolve(key) {
    const s = SPEC[key] || {};
    return {
      labelMode: s.labelMode || (EMBEDDED.indexOf(key) >= 0 ? 'embedded' : 'leader'),
      explode: s.explode || null
    };
  }

  window.BioModelRegistry = { resolve: resolve, EMBEDDED: EMBEDDED, SPEC: SPEC };
})();
