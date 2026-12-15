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
- الدروس ١-١، ١-٢، ٢-١، ٢-٢ مقسمة إلى صفحات من كتل الكتاب (`data/bio2-1/content/`). بقية الفصول (٣–٩) صفحة واحدة لكل درس.
- المخطط وقواعد المحتوى والتقسيم والذاكرة: **[docs/bio21-content-schema.md](docs/bio21-content-schema.md)**.
- المحتوى من الكتاب حرفياً فقط، ولكل كتلة `sourcePage`. لا محتوى علمي من خارج الكتاب.
- أدوات: `?debug=layout` (تدقيق التجاوز، يجب أن يكون صفراً)، `?debug=mem` (عدّاد الذاكرة).

## سير العمل
- المستخدم على Windows + VS Code + Live Server + GitHub Desktop؛ لا تطلب منه أوامر git.
- لا تُرفع ملفات PDF الكتاب أو صور صفحاته أو سكربتات الاستخراج إلى المستودع.
