# دليل المجسمات ثلاثية الأبعاد (3D Models)

- مجسم واحد لكل درس. المفتاح `b21_<فصل>_<درس>` في خانة `modelSlot.model3d` (`data/bio2-1/content/chN.json`)، والجرد في **[docs/bio21-models-inventory.md](bio21-models-inventory.md)**.
- التحميل كسول: `js/models/bio21/registry.js` (في `index.html`) يسجّل `BioStage3D.lazy[key] = [kit.js, chN.js]`؛ المحرك يحمّلها عند أول درس يطلبها فقط، ثم يبني المجسم بـ Builder «أحياء ١» نفسه على المُصيّر المشترك. مجسم واحد حي في كل وقت، ويُتلف كاملاً عند تغيير الدرس (`disposeModel`).
- العقد (`js/models/bio21/kit.js`): `BioModels21.define(key, {name, chapter, lesson, sourcePage, alt}, (K, B) => …)`.
  - `K.part(B, key, 'الاسم حرفياً من الكتاب', صفحة, 'شرح من الكتاب', dir, dist)` جزء مرقّم (١، ٢، …) يظهر في البطاقات وقائمة الأجزاء. لا تشارك خامة بين جزأين.
  - `K.lab(part, نص, نقطة, موضع)` تسمية بخط إرشادي. `K.views(B, {xray:[keys], cutaway:{parts, normal, point}, steps:[{caption, sourcePage, parts, show?, hide?}], onStep?})`.
  - هندسة: `lathe/smoothProfile`، `vessel` (أنبوب CatmullRom مع استدقاق)، `sheet/smoothOutline` (بثق مشطوف مع انحناء)، `blob/organic` (إزاحة رؤوس)، `inst` (InstancedMesh). لا ملفات مجسمات ولا صور ولا تحميل خارجي.
- الإضاءة: بيئة الاستوديو PMREM وأضواء المحرك (key/fill/rim/hemi) فقط؛ **لا يضيف أي مجسم أضواء**. الخامات عبر `K.M(PAL.x)` (فيزيائية، ألوان اللوحة sRGB تُحوّل إلى الخطي).
- ترميز الألوان `K.PAL`: هضمي برتقالي `digestive`، شرايين أحمر `artery`، أوردة أزرق `vein`، عصبي أصفر `nerve`، تنفسي وردي `respiratory`، تكاثري بنفسجي `reproductive`، هيكل عاجي `bone`؛ النبات: خشب أزرق `xylem`، لحاء برتقالي `phloem`، بشرة أخضر فاتح `epidermis`؛ العضيات: نواة بنفسجي، ميتوكوندريا برتقالي، شبكة إندوبلازمية فيروزي، جولجي أصفر، بلاستيدات خضراء أخضر؛ الطاقة: ATP كهرماني، إلكترونات سماوي.
- أوضاع العرض في `js/book3d/model-views.js` (أشعة، مقطع بـ clippingPlanes، خطوة بخطوة، إبراز الجزء وتأطيره داخل الفحص). الدوران والتكبير ولوحة المفاتيح وعزل الإيماءات من `inspection-mode.js`. لا يظهر شيء منها لمجسمات «أحياء ١».
- الميزانية لكل مجسم: low ≤ 60k مثلث و70 استدعاء رسم، high ≤ 140k و110. `?debug=mem` يطبع `[m3d] key {tris, calls, mem}`.
- البوابة: `node tests/bio21-models.test.js`، و`?debug=layout` (عدد الصفحات لا يتغير)، و١٠ دورات تقليب تعود فيها `renderer.info.memory` إلى خط الأساس.