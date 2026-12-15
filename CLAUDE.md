# biology-ksa — ملاحظات للمطور

منصة عربية (RTL) تفاعلية لمناهج الأحياء السعودية. HTML/CSS/JS بلا خطوة بناء، Three.js r128 من CDN، منشورة على Cloudflare Workers (`wrangler.jsonc`).

## الأساسيات
- لا package.json ولا build. الاختبارات: `node tests/<name>.test.js` (كلها بلا تبعيات).
- المقررات في `js/courses/` (`bio1` الافتراضي، `bio2-1`). البيانات في `data/<course>/` (manifest + فصل لكل ملف).
- الكتاب ثلاثي الأبعاد: `js/book3d/book-stage.js`. الواجهة: `js/ui/shell.js`. البوابة: `js/ui/portal.js`. الناقل: `js/core/bridge.js` (`window.BioKSA`).
- الخط: Cairo من Google Fonts (400–800).

## ممنوع كسره
- «أحياء ١»: بياناته، تصميمه، مفاتيح التخزين (`bioksa:last` …)، وسلوكه. يتحقق منه `tests/course-registry.test.js` مقابل `tests/fixtures/bio1-baseline.json`.
- الكتاب ثلاثي الأبعاد، المجسمات (32)، السمات الفاتحة والداكنة.

## «أحياء ٢-١» متعدد الصفحات
- الدروس ١-١، ١-٢، ٢-١، ٢-٢ ملخصات دراسية من ٤ صفحات لكل منها (`data/bio2-1/content/`). بقية الفصول (٣–٩) صفحة واحدة لكل درس حالياً.
- **قواعد دائمة للفصول ٣–٩:** ٢–٤ صفحات لكل درس؛ الأولوية عند التعارض: سقف الصفحات ← حدود القراءة (متن ≥12px هاتف 360px، ≥14px حاسوب، تسميات ≥10.5px) ← كمية المحتوى. نقاط قصيرة من جمل الكتاب، مفردات حرفية، جدول لكل مقارنة حقيقية، ٣–٦ «نقاط مهمة»، ووسم «ص ١٢–١٤» بجانب كل عنوان قسم. التفاصيل والرموز في الملف أدناه.
- المخطط وقواعد المحتوى والتقسيم والذاكرة: **[docs/bio21-content-schema.md](docs/bio21-content-schema.md)**.
- المحتوى من الكتاب فقط (اختصار لا إضافة)، ولكل كتلة ونقطة `sourcePage`. لا محتوى علمي من خارج الكتاب.
- التدقيق: `node tests/bio21-blocks.test.js` و`?debug=layout` (يطبع `[layout] PASS/FAIL {JSON}` بحجمي الهاتف والحاسوب)، و`?debug=mem` (عدّاد الذاكرة).

## سير العمل
- المستخدم على Windows + VS Code + Live Server + GitHub Desktop؛ لا تطلب منه أوامر git.
- لا تُرفع ملفات PDF الكتاب أو صور صفحاته أو سكربتات الاستخراج إلى المستودع.

## 3D models (أحياء ٢-١)
- مجسم واحد لكل درس. المفتاح `b21_<فصل>_<درس>` في خانة `modelSlot.model3d` (`data/bio2-1/content/chN.json`)، والجرد في **[docs/bio21-models-inventory.md](docs/bio21-models-inventory.md)**.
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
