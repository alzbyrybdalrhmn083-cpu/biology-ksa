# biology-ksa — ملاحظات للمطور

منصة عربية (RTL) تفاعلية لمناهج الأحياء السعودية. HTML/CSS/JS بلا خطوة بناء، Three.js r128 من CDN، منشورة على Cloudflare Workers (`wrangler.jsonc`).

## الأساسيات
- لا `package.json` ولا build. الاختبارات: `node tests/<name>.test.js` (بلا تبعيات).
- المقررات: `js/courses/` (`bio1` الافتراضي، `bio2-1`، `bio2-2` مكتمل، ومواصفته `docs/bio22-build-spec.md` وسجله `BIO2_2_STATE.json`). البيانات: `data/<course>/` (manifest + فصل لكل ملف).
- الملفات المحورية: الكتاب ثلاثي الأبعاد `js/book3d/book-stage.js`، الواجهة `js/ui/shell.js`، البوابة `js/ui/portal.js`، الناقل `js/core/bridge.js` (`window.BioKSA`). الخط: Cairo من Google Fonts (400–800).

## ممنوع كسره
- «أحياء ١»: بياناته، تصميمه، مفاتيح التخزين (`bioksa:last` …)، وسلوكه (`tests/course-registry.test.js` مقابل `tests/fixtures/bio1-baseline.json`).
- الكتاب ثلاثي الأبعاد، المجسمات المنتهية (32 لأحياء ١ + 20 لأحياء ٢-١ + 27 لأحياء 2-2)، السمات الفاتحة والداكنة، وتبويب الكتب الإلكترونية.

## المحتوى متعدد الصفحات («أحياء ٢-١» وما بعده)
- سقف الصفحات: **3 صفحات كحد أقصى لكل درس** (الافتتاحية ضمنها) لكل محتوى جديد أو معدّل. دروس «أحياء ٢-١» الحالية (`data/bio2-1/content/`) أُنجزت قبل توحيد السقف وتبقى كما هي حتى يُطلب اختصارها.
- قواعد المحتوى: الأولوية عند التعارض: سقف الصفحات ← حدود القراءة (متن ≥12px هاتف 360px، ≥14px حاسوب، تسميات ≥10.5px) ← كمية المحتوى. نقاط قصيرة من الكتاب فقط مع `sourcePage` (اختصار لا إضافة)، مفردات حرفية، جدول لكل مقارنة حقيقية، ٣–٦ «نقاط مهمة»، ووسم «ص ١٢–١٤» بجانب كل عنوان قسم.
- المرجع الكامل للمخطط والتقسيم والذاكرة: **[docs/bio21-content-schema.md](docs/bio21-content-schema.md)** (اقرأه عند العمل على الدروس فقط).
- التدقيق: `node tests/bio21-blocks.test.js`، `?debug=layout`، و`?debug=mem`.

## المجسمات ثلاثية الأبعاد (3D Models)
- عند بناء أو تعديل أي مجسم ثلاثي الأبعاد، اقرأ **[docs/models-3d-guide.md](docs/models-3d-guide.md)** و**[docs/bio21-models-inventory.md](docs/bio21-models-inventory.md)** أولاً.
- الحد الأقصى: ٣–٤ مجسمات لكل Thread. التدقيق: `node tests/bio21-models.test.js` و`?debug=mem`.

## سير العمل وتوفير التوكنز
- المستخدم على Windows + VS Code + Live Server + GitHub Desktop؛ لا تطلب منه أوامر `git`.
- فوّض الاستكشاف والبحث والتعديلات البسيطة للوكيل **`helper`** (Haiku)، واقرأ عيّنة صغيرة (60–80 سطراً) من ملفات البيانات الكبيرة بدل قراءتها كاملة.
- ممنوع قراءة ملفات PDF الخام أو رفعها أو رفع صور صفحات الكتاب أو سكربتات الاستخراج إلى المستودع.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, use the graph before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. For a precise structural lookup, run a terse `file:line` command — `graphify def NAME`, `graphify callers NAME` / `graphify callees NAME` (add `--depth 3` for callers of callers), `graphify chain FROM TO`, `graphify importers FILE`, `graphify tests NAME`, or `graphify outline FILE`; `callers` already cross-checks with rg, so do not grep again to confirm. Use `graphify query "<question>"` for a broad question about how a feature spans files. Read raw files only for the lines these commands point to. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
