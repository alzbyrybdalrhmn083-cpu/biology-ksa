/* اختبار خفيف بلا تبعيات: node tests/bio22-bank.test.js
 * بنك أسئلة «الأحياء 2-2» (data/bio2-2/bank/chN.json، المخطط bio-bank/1 في js/ui/question-bank.js):
 * - كل ملف مسجل في إعداد المقرر وكل ملف موجود مسجل، ومعرفات الأسئلة فريدة
 * - كل سؤال له درس ومصدر وصفحة وإجابة وسطر تفسير وصفحة إثبات داخل درسه
 * - لا تشكيل ولا أرقام هندية، ولا يتسرب أي سؤال إلى كتل الدروس
 * - حساب النتيجة، وبقية المقررات بلا بنك (تبقى على مسارها) */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
let fails = 0;
function check(name, cond, extra) { if (!cond) { fails++; console.error('✗', name, extra || ''); } else console.log('✓', name); }
const text = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), read = f => JSON.parse(text(f));

global.window = global.globalThis;
global.location = { href: 'https://example.org/', search: '', hash: '' };
const C = require(path.join(ROOT, 'js/courses/registry.js'));
['bio1', 'bio2-1', 'bio2-2'].forEach(id => require(path.join(ROOT, 'js/courses/' + id + '.js')));
require(path.join(ROOT, 'js/ui/question-bank.js'));
const bank = C.get('bio2-2').book.bank || {};
check('only bio2-2 has a question bank; the other courses keep their quiz path', !C.get('bio1').book.bank && !C.get('bio2-1').book.bank &&
  window.BioBank.render({}, { chapterId: 'ch1', lesson: { id: '1-1' } }, C.get('bio1')) === false);
const dir = path.join(ROOT, 'data/bio2-2/bank'), files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /\.json$/.test(f)) : [];
check('bank files and course config match', files.map(f => 'data/bio2-2/bank/' + f).sort().join() === Object.values(bank).slice().sort().join(), files.join());

const ids = new Set();
Object.entries(bank).forEach(([ch, file]) => {
  const d = read(file), meta = read('data/bio2-2/' + ch + '.json'), L = {};
  meta.lessons.forEach(l => { L[l.id] = l.pages; });
  check(ch + ': bank header', file === 'data/bio2-2/bank/' + ch + '.json' && d.schema === 'bio-bank/1' && d.course === 'bio2-2' && d.chapter === ch && d.items.length > 0);
  const bad = (name, f) => { const b = d.items.filter(q => !f(q)); check(ch + ': ' + name, !b.length, b.slice(0, 6).map(q => q.id).join()); };
  bad('ids are unique and carry the chapter', q => new RegExp('^' + ch + '-q\\d{2,3}$').test(q.id) && !ids.has(q.id) && ids.add(q.id));
  bad('lesson belongs to the chapter', q => !!L[q.lesson]);
  bad('origin is «تقويم الفصل» or «اختبار مقنن»', q => q.origin === 'تقويم الفصل' || q.origin === 'اختبار مقنن');
  bad('question page lies inside the chapter', q => Number.isInteger(q.page) && q.page >= meta.pages.from && q.page <= meta.pages.to);
  bad('type and answer fit', q => q.type === 'mcq' ? Array.isArray(q.options) && q.options.length >= 2 && q.options.length <= 6 && new Set(q.options).size === q.options.length && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length
    : q.type === 'short' && !q.options && typeof q.answer === 'string' && q.answer.length > 1);
  bad('question and one-line explanation present', q => typeof q.q === 'string' && q.q.length > 5 && typeof q.explain === 'string' && q.explain.length > 5 && q.explain.length <= 220 && !/\n/.test(q.explain));
  bad('proving page lies inside its lesson', q => Number.isInteger(q.proofPage) && L[q.lesson] && q.proofPage >= L[q.lesson].from && q.proofPage <= L[q.lesson].to);
  bad('no tashkeel, Arabic-Indic digits or stray PDF glyphs', q => !/[\u064B-\u0652\u0660-\u0669\uE000-\uF8FF\uFFFD]/.test(JSON.stringify(q)));
  bad('no dependence on a missing figure', q => !/(الشكل|الصورة|الرسم البياني) (أدناه|أعلاه|المجاور|الآتي|التالي|السابق)/.test(q.q));
  const lessons = text('data/bio2-2/content/' + ch + '.json');
  bad('questions never appear in lesson blocks', q => lessons.indexOf(JSON.stringify(q.q).slice(1, -1)) < 0);
  console.log('  ' + ch + ': ' + d.items.length + ' questions (' + meta.lessons.map(l => l.id + ':' + d.items.filter(q => q.lesson === l.id).length).join('، ') + ')');
});
const S = window.BioBank.score, it = [{ id: 'a', type: 'mcq', answer: 1 }, { id: 'b', type: 'mcq', answer: 0 }, { id: 'c', type: 'short', answer: 'x' }];
check('score counts instant marks and self-marked short answers', JSON.stringify([S(it, { ans: {}, self: {} }), S(it, { ans: { a: 1, b: 2 }, self: { c: true } })]) === '[{"done":0,"right":0,"total":3},{"done":3,"right":2,"total":3}]');
if (fails) { console.error('\n' + fails + ' check(s) failed'); process.exit(1); }
console.log('\nall bio2-2 bank checks passed');
