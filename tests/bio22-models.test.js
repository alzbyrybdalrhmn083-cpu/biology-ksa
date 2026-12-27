/* اختبار خفيف بلا تبعيات: node tests/bio22-models.test.js
 * قواعد tests/bio21-models.test.js نفسها على مجسمات «الأحياء 2-2» (js/models/bio22/):
 * - كل مفتاح مسجل يحمّل العدة المشتركة ثم أدوات bio22 ثم ملف فصله، ويعرّفه ملف فصله، ولا يعرّف الملف غيره
 * - كل جزء مرقّم (K.part) وكل خطوة وكل مجسم يحمل صفحة من الكتاب ضمن درسه
 * - لا أضواء ولا تحميل خارجي ولا تشكيل، والملفات خارج index.html (كسولة)
 * - لكل مجسم صف في docs/bio22-models-inventory.md */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'js/models/bio22');
let fails = 0;
function check(name, cond, extra) { if (!cond) { fails++; console.error('✗', name, extra || ''); } else console.log('✓', name); }
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

global.window = global.globalThis; window.BioStage3D = { lazy: {} };
require(path.join(DIR, 'registry.js'));
const LZ = window.BioStage3D.lazy, html = read('index.html');
check('index.html loads the registry after book-stage and model-views, and no model file', /book-stage\.js[\s\S]*model-views\.js[\s\S]*models\/bio22\/registry\.js/.test(html) && !/models\/bio22\/(util|ch\d+)\.js/.test(html));
const inventory = fs.existsSync(path.join(ROOT, 'docs/bio22-models-inventory.md')) ? read('docs/bio22-models-inventory.md') : '';

/* صفحات كل درس: من بدايته إلى نهايته أو إلى ما قبل الدرس التالي */
const range = {}, byCh = {};
for (let c = 1; c <= 10; c++) {
  const d = JSON.parse(read('data/bio2-2/ch' + c + '.json'));
  d.lessons.forEach((L, i) => { range['b22_' + L.id.replace('-', '_')] = [L.pages.from, L.pages.to || (d.lessons[i + 1] ? d.lessons[i + 1].pages.from - 1 : d.pages.to || L.pages.from)]; });
}
Object.keys(LZ).forEach(k => {
  const m = /^b22_(\d+)_\d$/.exec(k);
  check(k + ': id is a lesson slot', !!m && !!range[k]); if (!m) return;
  (byCh[m[1]] = byCh[m[1]] || []).push(k);
  check(k + ': loads the shared kit, the bio22 helpers, then its chapter file', LZ[k].join() === 'js/models/bio21/kit.js,js/models/bio22/util.js,js/models/bio22/ch' + m[1] + '.js', LZ[k].join());
  check(k + ': listed in docs/bio22-models-inventory.md', inventory.includes('`' + k + '`'));
});

Object.keys(byCh).forEach(c => {
  const f = path.join(DIR, 'ch' + c + '.js');
  check('ch' + c + '.js exists', fs.existsSync(f)); if (!fs.existsSync(f)) return;
  const src = fs.readFileSync(f, 'utf8');
  const defs = [...src.matchAll(/\b(?:define|D)\(\s*'(b22_[^']+)'/g)], keys = defs.map(m => m[1]);
  check('ch' + c + '.js defines exactly its registered keys', keys.slice().sort().join() === byCh[c].slice().sort().join(), keys.join());
  /* مقطع كل مجسم من تعريفه إلى التعريف التالي */
  defs.forEach((m, i) => {
    const s = src.slice(m.index, i + 1 < defs.length ? defs[i + 1].index : src.length), r = range[m[1]], inside = n => /^\d+$/.test(n) && +n >= r[0] && +n <= r[1];
    const parts = [...s.matchAll(/K\.part\(\s*B\s*,\s*'[^']+'\s*,\s*'([^']+)'\s*,\s*([^,]+),/g)], all = (s.match(/K\.part\(/g) || []).length;
    check(m[1] + ': every numbered part has a book page inside its lesson', parts.length >= 3 && parts.length === all && parts.every(p => inside(p[2].trim())), parts.filter(p => !inside(p[2].trim())).map(p => p[1] + '@' + p[2]).join(' | ') || parts.length + '/' + all);
    const steps = [...s.matchAll(/caption\s*:\s*'([^']*)'\s*,\s*sourcePage\s*:\s*(\d+)/g)], n = (s.match(/caption\s*:/g) || []).length;
    check(m[1] + ': has step views, each with a caption and a page inside its lesson', n >= 3 && steps.length === n && steps.every(p => p[1] && inside(p[2])), steps.filter(p => !inside(p[2])).map(p => p[2]).join() || steps.length + '/' + n);
    check(m[1] + ': has a name, an alt text and a sourcePage', /name\s*:\s*'[^']+'/.test(s) && /alt\s*:\s*'[^']{40,}'/.test(s) && inside((/sourcePage\s*:\s*(\d+)/.exec(s) || [])[1] || ''));
  });
  check('ch' + c + '.js: no own lights, textures or downloads', !/new THREE\.\w*Light\b|TextureLoader|GLTFLoader|OBJLoader|fetch\(|XMLHttpRequest|\.(png|jpe?g|glb|gltf|obj)['"]/.test(src));
  check('ch' + c + '.js: no tashkeel and Latin digits in texts', !/[\u064B-\u0652]/.test(src) && !/'[^'\n]*[٠-٩][^'\n]*'/.test(src));
});
const util = fs.readFileSync(path.join(DIR, 'util.js'), 'utf8');
check('helpers add no lights and only add palette keys', !/new THREE\.\w*Light\b/.test(util) && /if \(PAL\[k\] === undefined\) PAL\[k\]/.test(util));
console.log(fails ? '\n' + fails + ' failed' : '\nall passed'); process.exit(fails ? 1 : 0);
