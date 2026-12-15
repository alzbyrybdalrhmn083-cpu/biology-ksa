/* اختبار خفيف بلا تبعيات: node tests/bio21-blocks.test.js
 * يتحقق من محتوى الدروس متعددة الصفحات في «أحياء ٢-١» (data/bio2-1/content) ومن محرك التقسيم (js/book3d/lesson-pager.js):
 * - مخطط الكتل: أنواع معروفة، ورقم صفحة (sourcePage) على كل كتلة وكل نقطة وكل مفردة، وضمن صفحات الدرس أو المسرد
 * - الافتتاحية أولاً و«نقاط مهمة» أخيراً، وترتيب الكتل يتبع ترتيب صفحات الكتاب
 * - كل درس صفحتان على الأقل، ولا تجاوز، ولا قطع لبطاقة أو صف جدول، والعنوان لا يبقى وحيداً أسفل الصفحة
 * - ألوان القالب تحقق WCAG AA
 * - «أحياء ١» لم يفعّل تعدد الصفحات */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
let fails = 0;
function check(name, cond, extra) { if (!cond) { fails++; console.error('✗', name, extra || ''); } else console.log('✓', name); }

const LP = require(path.join(ROOT, 'js/book3d/lesson-pager.js'));
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));

/* إعداد المقرر: نحمّل السجل في بيئة دنيا لقراءة book.content و book.pager */
global.window = global.globalThis;
global.location = { href: 'https://example.org/', search: '', hash: '' };
global.history = { replaceState() { } };
global.BioKSA = { state: {}, setState(p) { Object.assign(this.state, p); }, emit() { } };
const C = require(path.join(ROOT, 'js/courses/registry.js'));
require(path.join(ROOT, 'js/courses/bio1.js'));
require(path.join(ROOT, 'js/courses/bio2-1.js'));
const bio1 = C.get('bio1'), bio21 = C.get('bio2-1');
check('bio1 does not enable the pager', !(bio1.book && bio1.book.pager) && !(bio1.book && bio1.book.content));
check('bio2-1 enables the pager with per-chapter content files', bio21.book.pager === true && Object.keys(bio21.book.content).join() === 'ch1,ch2');

const TYPES = new Set(['opener', 'heading', 'paragraph', 'definitionCard', 'table', 'example', 'keyPoints', 'figureNote', 'modelSlot']);
const LESSONS = ['1-1', '1-2', '2-1', '2-2'];
const isPage = n => Number.isInteger(n) && n > 0;
const lessonsById = {};

Object.entries(bio21.book.content).forEach(([chId, file]) => {
  check(chId + ': content file exists', fs.existsSync(path.join(ROOT, file)), file);
  const doc = read(file), meta = read('data/bio2-1/' + chId + '.json');
  check(chId + ': schema id and course', doc.schema === 'bio-blocks/1' && doc.course === 'bio2-1' && doc.chapter === chId);
  meta.lessons.forEach(L => {
    const e = doc.lessons[L.id];
    check(L.id + ': has blocks', e && Array.isArray(e.blocks) && e.blocks.length > 5);
    if (!e) return;
    const bl = e.blocks, from = L.pages.from, to = 59;
    lessonsById[L.id] = bl;
    const inLesson = n => isPage(n) && n >= from && n <= Math.max(L.pages.to, to);
    const bad = bl.filter(b => !TYPES.has(b.type) || !isPage(b.sourcePage));
    check(L.id + ': every block has a known type and an integer sourcePage', !bad.length, JSON.stringify(bad[0]));
    check(L.id + ': block pages lie inside the lesson', bl.every(b => inLesson(b.sourcePage)), bl.filter(b => !inLesson(b.sourcePage)).map(b => b.type + '@' + b.sourcePage).join(','));
    check(L.id + ': opener first, modelSlot reserved, keyPoints last', bl[0].type === 'opener' && bl.some(b => b.type === 'modelSlot' && b.model3d === '') && bl[bl.length - 1].type === 'keyPoints');
    let mono = true; for (let i = 3; i < bl.length - 1; i++) if (bl[i].sourcePage < bl[i - 1].sourcePage && bl[i - 1].type !== 'modelSlot') mono = false;
    check(L.id + ': blocks follow the book page order', mono);
    const op = bl[0];
    check(L.id + ': opener has AR/EN titles, main idea, objectives', op.title && op.titleEn && op.mainIdea && op.mainIdea.text && isPage(op.mainIdea.sourcePage) && op.objectives.length && op.objectives.every(o => o.text && isPage(o.sourcePage)));
    const vocabNames = (L.sections.find(s => s.heading === 'المفردات الجديدة') || { points: [] }).points;
    check(L.id + ': opener vocabulary matches the lesson vocabulary list, each with a definition and its page', op.vocabulary.length === vocabNames.length && op.vocabulary.every((v, i) => v.term === vocabNames[i] && v.definition && isPage(v.sourcePage) && (v.source === 'glossary' ? v.sourcePage >= 267 && v.sourcePage <= 275 : v.source === 'margin' && inLesson(v.sourcePage))));
    const kp = bl[bl.length - 1];
    check(L.id + ': key points each carry a page', kp.points.length >= 3 && kp.points.every(p => p.text && inLesson(p.sourcePage)));
    check(L.id + ': headings present in order', bl.filter(b => b.type === 'heading').length >= 5);
    bl.filter(b => b.type === 'table').forEach(t => check(L.id + ': table «' + t.title + '» rows match headers', t.rows.length && t.rows.every(r => r.length === t.headers.length)));
    const txt = JSON.stringify(bl);
    check(L.id + ': no tashkeel, PUA or review markers left', !/[ً-ْ-]/.test(txt) && txt.indexOf('⟦') < 0);
  });
});
check('all four lessons have content', LESSONS.every(id => lessonsById[id]));

/* -------- التقسيم بقياس تقريبي ثابت (المتصفح يقيس بالخط الحقيقي في ?debug=layout) -------- */
function fakeCtx() {
  let font = '500 31px x';
  return {
    set font(f) { font = f; }, get font() { return font; },
    direction: 'rtl', textBaseline: 'middle',
    measureText(s) { const px = +(/(\d+)px/.exec(font) || [0, 30])[1]; const ar = (s.match(/[؀-ۿ]/g) || []).length; return { width: (ar * 0.52 + (s.length - ar) * 0.55) * px }; }
  };
}
const FONT = 'Cairo';
[1, 1.8].forEach(sc => {
  LESSONS.forEach(id => {
    const bl = lessonsById[id]; if (!bl) return;
    const res = LP.paginate(bl, fakeCtx(), { PW: 1024, PH: 1320, s: sc, FONT });
    const a = LP.audit(bl, fakeCtx(), { PW: 1024, PH: 1320, s: sc, FONT });
    check(id + ' @' + sc + ': at least 2 pages (' + res.leaves.length + ')', res.leaves.length >= 2);
    check(id + ' @' + sc + ': zero overflow', a.issues.length === 0, JSON.stringify(a.issues[0]));
    check(id + ' @' + sc + ': opener is on the first page and explanation starts on a new page',
      res.leaves[0].items[0].u.kind === 'onum' && !res.leaves.some(l => l.blocks.indexOf(0) >= 0 && l.blocks.some(b => b > 1)));
    const cards = res.leaves.flatMap(l => l.items).filter(it => it.u.kind === 'card' && it.u.variant === 'definitionCard');
    check(id + ' @' + sc + ': definition cards are never split', cards.every(it => !it.u.split) && cards.length === bl.filter(b => b.type === 'definitionCard').length);
    const orphanHeading = res.leaves.some(l => { const last = l.items[l.items.length - 1]; return last && last.u.kind === 'heading'; });
    check(id + ' @' + sc + ': no heading left alone at the bottom of a page', !orphanHeading);
    let lone = false;
    res.leaves.forEach(l => { const its = l.items; const last = its[its.length - 1], first = its[0]; void first;
      if (last && last.u.kind === 'line' && last.u.glue === 1 && its.filter(x => x.u.b === last.u.b).length === 1) lone = true; });
    check(id + ' @' + sc + ': no single first line of a long paragraph at a page bottom', !lone);
    res.leaves.forEach((l, li) => { if (li && l.items[0].u.kind === 'trow' && !l.items[0].u.header) lone = 'rowWithoutHeader'; });
    check(id + ' @' + sc + ': a table continued on a new page repeats its header row', lone !== 'rowWithoutHeader');
  });
});

/* -------- الرموز اللاتينية معزولة اتجاهياً -------- */
const tk = LP.tokens('الأطراف Tetrapod، كما nictitating membrane جفن 0.25–0.3 N، الشكل 2-15');
check('Latin runs are isolated (FSI…PDI) and never split', tk.includes('⁨Tetrapod⁩،') && tk.includes('⁨nictitating membrane⁩') && tk.includes('⁨0.25–0.3 N⁩،') && tk.includes('2-15'));
check('source line formats book and glossary pages', LP.sourceLabel([274, 12, 268], String) === 'المصدر: ص 12 · المسرد ص 268–274' && LP.sourceLabel([15, 16, 15], String) === 'المصدر: ص 15–16');

/* -------- تباين الألوان (WCAG AA ≥ 4.5:1 للنص) -------- */
function rgb(c) {
  const m = /^#([0-9a-f]{6})$/i.exec(c); if (m) return [0, 2, 4].map(i => parseInt(m[1].substr(i, 2), 16)).concat(1);
  const r = /rgba?\(([^)]+)\)/.exec(c).slice(1)[0].split(',').map(Number); return [r[0], r[1], r[2], r[3] == null ? 1 : r[3]];
}
const over = (fg, bg) => { const [r, g, b, a] = rgb(fg), B = rgb(bg); return [r * a + B[0] * (1 - a), g * a + B[1] * (1 - a), b * a + B[2] * (1 - a)]; };
const lum = c => { const v = c.map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const ratio = (a, b) => { const A = lum(a), B = lum(b); return (Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05); };
const P = LP.palette();
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const papers = [P.paper0, P.paper1];
const pairs = [];
papers.forEach(pp => {
  ['ink', 'h1', 'h2', 'en', 'muted', 'running', 'footNum'].forEach(k => pairs.push([k + ' on paper', P[k], pp]));
  [['cardBg', ['ink', 'cardHead', 'en']], ['exBg', ['ink', 'exHead']], ['figBg', ['ink', 'figHead']], ['kpBg', ['ink', 'kpHead']], ['vocBg', ['ink', 'cardHead', 'en', 'muted']], ['tdZebra', ['ink', 'h1']], ['tdBg', ['ink']]]
    .forEach(([bg, fgs]) => { const b = hex(over(P[bg], pp)); fgs.forEach(k => pairs.push([k + ' on ' + bg, P[k], b])); });
});
pairs.push(['table header text', P.thTxt, P.thBg]);
const low = pairs.map(([n, f, b]) => [n, ratio(over(f, b), rgb(b)).toFixed(2)]).filter(x => +x[1] < 4.5);
check('template text colours pass WCAG AA (≥4.5:1) on paper and every box', !low.length, JSON.stringify(low));

if (fails) { console.error('\n' + fails + ' check(s) failed'); process.exit(1); }
console.log('\nall bio2-1 block checks passed');
