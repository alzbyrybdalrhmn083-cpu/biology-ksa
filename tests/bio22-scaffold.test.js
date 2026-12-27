/* اختبار خفيف بلا تبعيات: node tests/bio22-scaffold.test.js
 * هيكل «الأحياء 2-2»: 10 فصول و27 درساً وref-1 بترتيب فهرس الكتاب وصفحاته، ومعرفات المجسمات: محجوزة بلا هندسة أو مسجلة كسولاً بملف فصلها.
 * قواعد المخطط bio-blocks/2 نفسها في tests/bio21-blocks.test.js */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
let fails = 0;
function check(name, cond, extra) { if (!cond) { fails++; console.error('✗', name, extra || ''); } else console.log('✓', name); }
const text = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), read = f => JSON.parse(text(f));

/* [صفحة الفصل، صفحات بداية الدروس] من فهرس الكتاب */
const TOC = [[10, [12, 19]], [34, [36, 42, 48]], [60, [62, 72, 77]], [92, [94, 101, 108]], [128, [130, 136]], [152, [154]],
  [170, [172, 177, 183]], [198, [200, 208, 216]], [230, [232, 239, 249]], [264, [266, 274, 277, 283]]];

const man = read('data/bio2-2/manifest.json');
check('manifest lists ch1–ch10 then ref', man.id === 'bio2-2' && man.chapterFiles.join() === TOC.map((_, i) => 'data/bio2-2/ch' + (i + 1) + '.json').concat('data/bio2-2/ref.json').join());
const chs = man.chapterFiles.map(read), ref = chs.pop();
check('chapter start pages match the TOC', chs.every((c, i) => c.id === 'ch' + (i + 1) && c.pages.from === TOC[i][0]));
check('27 lessons with TOC ids and start pages', chs.reduce((n, c) => n + c.lessons.length, 0) === 27 &&
  chs.every((c, i) => c.lessons.map(L => L.id + '@' + L.pages.from).join() === TOC[i][1].map((p, k) => (i + 1) + '-' + (k + 1) + '@' + p).join()));
check('ref holds ref-1 only (p. 302)', ref.title === 'مرجعيات الطالب' && ref.lessons.length === 1 && ref.lessons[0].id === 'ref-1' && ref.lessons[0].pages.from === 302);
check('Latin digits only and no tashkeel', !/[٠-٩\u064B-\u0652]/.test(JSON.stringify([man, chs, ref])));

/* المعرفات: المحجوزة (stubs) والمكتملة (lazy) */
global.window = global.globalThis; window.BioStage3D = { lazy: {} };
require(path.join(ROOT, 'js/models/bio22/registry.js'));
const stubs = Object.keys(window.BioStage3D.stubs), live = Object.keys(window.BioStage3D.lazy), slots = [];
chs.forEach(c => c.lessons.forEach(L => {
  const s = read('data/bio2-2/content/' + c.id + '.json').lessons[L.id].blocks.filter(b => b.type === 'modelSlot');
  check(L.id + ': one modelSlot with its reserved id', s.length === 1 && s[0].model3d === 'b22_' + L.id.replace('-', '_'), JSON.stringify(s));
  slots.push(s[0].model3d);
}));
check('stubs plus lazy keys are exactly the 27 lesson slots, with no overlap', stubs.concat(live).sort().join() === slots.sort().join() && slots.length === 27 && !live.some(k => stubs.includes(k)));
check('the registry adds no 3D code', !/THREE\./.test(text('js/models/bio22/registry.js')));
const html = text('index.html');
check('index.html loads the course before upcoming.js and the stubs after book-stage', /courses\/bio2-2\.js[\s\S]*courses\/upcoming\.js[\s\S]*book-stage\.js[\s\S]*models\/bio22\/registry\.js/.test(html));

if (fails) { console.error('\n' + fails + ' check(s) failed'); process.exit(1); }
console.log('\nall bio2-2 scaffold checks passed');
