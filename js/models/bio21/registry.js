/* =====================================================================
 * biology-ksa — js/models/bio21/registry.js
 * سجل مجسمات «أحياء ٢-١»: مفتاح المجسم ← ملفاته (تُحمَّل عند أول طلب فقط، لا في الحزمة الأولى).
 * المفتاح يوضع في خانة modelSlot للدرس: data/bio2-1/content/chN.json ← { "type": "modelSlot", "model3d": "b21_1_1" }
 * يُضاف سطر الفصل هنا حين يكتمل مجسمه (انظر docs/bio21-models-inventory.md).
 * ===================================================================== */
(function () {
  'use strict';
  const S = window.BioStage3D; if (!S) return;
  const BASE = 'js/models/bio21/';
  /* الفصل ← مفاتيح دروسه (درس واحد = مجسم واحد) */
  const CHAPTERS = {
    1: ['b21_1_1', 'b21_1_2'],
    2: ['b21_2_1', 'b21_2_2'],
    3: ['b21_3_1', 'b21_3_2'],
    4: ['b21_4_1', 'b21_4_2'],
    5: ['b21_5_1', 'b21_5_2', 'b21_5_3'],
    6: ['b21_6_1', 'b21_6_2'],
    7: ['b21_7_1', 'b21_7_2'],
    8: ['b21_8_1', 'b21_8_2'],
    9: ['b21_9_1', 'b21_9_2', 'b21_9_3']
  };
  S.lazy = S.lazy || {};
  Object.keys(CHAPTERS).forEach(ch => CHAPTERS[ch].forEach(k => { S.lazy[k] = [BASE + 'kit.js', BASE + 'ch' + ch + '.js']; }));
  S.lazyChapters = CHAPTERS;
})();
