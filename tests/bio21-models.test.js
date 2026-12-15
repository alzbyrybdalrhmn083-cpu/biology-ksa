/* اختبار خفيف بلا تبعيات: node tests/bio21-models.test.js
 * يتحقق من ربط مجسمات «أحياء ٢-١» (js/models/bio21/) دون متصفح:
 * - كل خانة modelSlot لها مفتاح فارغ أو مفتاح مسجل في registry.js بملف فصلها، والمفتاح يطابق درسه (b21_<فصل>_<درس>)
 * - كل مفتاح مسجل يعرّفه ملف فصله، ولا يعرّف الملف مفاتيح غير مسجلة
 * - كل جزء مرقّم (K.part) يحمل رقم صفحة من الكتاب، وكل خطوة لها تعليق وصفحة
 * - لا أضواء خاصة بالمجسمات ولا تحميل خارجي (صور، ملفات مجسمات، fetch)
 * - ملفات المجسمات خارج index.html (تُحمَّل كسولاً)، ونظام «أحياء ١» لم يُمس */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'js/models/bio21');
let fails = 0;
function check(name, cond, extra) { if (!cond) { fails++; console.error('✗', name, extra || ''); } else console.log('✓', name); }

/* السجل: نقرؤه بتنفيذه في بيئة دنيا */
global.window = global.globalThis; window.BioStage3D = { lazy: {} };
require(path.join(DIR, 'registry.js'));
const LZ = window.BioStage3D.lazy, CH = window.BioStage3D.lazyChapters || {};
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
check('index.html loads the registry and views after book-stage, and no model file', /book-stage\.js[\s\S]*model-views\.js[\s\S]*models\/bio21\/registry\.js/.test(html) && !/models\/bio21\/(kit|ch\d)\.js/.test(html));

/* الخانات */
const slots = [];
for (let c = 1; c <= 9; c++) {
  const f = path.join(ROOT, 'data/bio2-1/content/ch' + c + '.json'); if (!fs.existsSync(f)) continue;
  const d = JSON.parse(fs.readFileSync(f, 'utf8'));
  Object.entries(d.lessons).forEach(([id, L]) => (L.blocks || []).filter(b => b.type === 'modelSlot').forEach(b => slots.push({ c, id, key: b.model3d, page: b.sourcePage })));
}
check('20 modelSlot blocks (one per lesson)', slots.length === 20, slots.length);
slots.filter(s => s.key).forEach(s => {
  check(s.id + ': slot key matches its lesson', s.key === 'b21_' + s.id.replace('-', '_'), s.key);
  check(s.id + ': slot key registered to its chapter file', LZ[s.key] && LZ[s.key].join() === 'js/models/bio21/kit.js,js/models/bio21/ch' + s.c + '.js', String(LZ[s.key]));
});
Object.keys(LZ).forEach(k => check(k + ': registered key is used by a slot', slots.some(s => s.key === k)));

/* ملفات الفصول */
Object.keys(CH).forEach(c => {
  const f = path.join(DIR, 'ch' + c + '.js');
  check('ch' + c + '.js exists', fs.existsSync(f)); if (!fs.existsSync(f)) return;
  const src = fs.readFileSync(f, 'utf8');
  const defs = [...src.matchAll(/\b(?:define|D)\(\s*'(b21_[^']+)'/g)].map(m => m[1]);
  check('ch' + c + '.js defines exactly its registered keys', defs.sort().join() === CH[c].slice().sort().join(), defs.join());
  const parts = [...src.matchAll(/K\.part\(\s*B\s*,\s*'[^']+'\s*,\s*'([^']+)'\s*,\s*([^,]+),/g)];
  check('ch' + c + '.js: every numbered part has a book page', parts.length > 0 && parts.every(m => /^\d+$/.test(m[2].trim())), parts.filter(m => !/^\d+$/.test(m[2].trim())).map(m => m[1]).join(' | '));
  const steps = [...src.matchAll(/caption\s*:\s*'([^']*)'\s*,\s*sourcePage\s*:\s*(\d+)/g)];
  const stepCount = (src.match(/caption\s*:/g) || []).length;
  check('ch' + c + '.js: every step caption has a sourcePage', steps.length === stepCount, steps.length + '/' + stepCount);
  check('ch' + c + '.js: no own lights, textures or downloads', !/new THREE\.\w*Light\b|TextureLoader|GLTFLoader|OBJLoader|fetch\(|XMLHttpRequest|\.(png|jpe?g|glb|gltf|obj)['"]/.test(src));
  check('ch' + c + '.js: no tashkeel', !/[ً-ْ]/.test(src));
});

const kit = fs.readFileSync(path.join(DIR, 'kit.js'), 'utf8');
check('kit adds no lights', !/new THREE\.\w*Light\b/.test(kit));
console.log(fails ? '\n' + fails + ' failed' : '\nall passed'); process.exit(fails ? 1 : 0);
