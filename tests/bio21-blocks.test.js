/* اختبار خفيف بلا تبعيات: node tests/bio21-blocks.test.js
 * يتحقق من محتوى الدروس متعددة الصفحات في «أحياء ٢-١» (data/bio2-1/content) و«الأحياء 2-2» (data/bio2-2/content، القواعد نفسها) ومن محرك التقسيم (js/book3d/lesson-pager.js):
 * - مخطط الكتل: أنواع معروفة، ورقم صفحة (sourcePage) على كل كتلة وكل نقطة وكل مفردة، وضمن صفحات الدرس أو المسرد
 * - الافتتاحية أولاً و«نقاط مهمة» أخيراً، وترتيب الكتل يتبع ترتيب صفحات الكتاب
 * - سقف الصفحات 3 لكل درس («الأحياء 2-2»)؛ دروس «أحياء ٢-١» سابقة للتوحيد وحدها من ٢ إلى ٤، بحجمي الهاتف والحاسوب (تخطيط مشترك)، بلا خروج عن منطقة المتن ولا تقاطع ولا سطر أعرض من حاويته
 * - مجموع الفصلين ١ و٢ بين ١٢ و١٨ صفحة (تحذير فقط)
 * - المقاسات تحقق حدود القراءة: متن ≥ 12px على هاتف 360px و≥ 14px على حاسوب 1366px، وتسميات ≥ 10.5px
 * - ألوان القالب تحقق WCAG AA
 * - «أحياء ١»: تعدد الصفحات مفعّل لملفات محتواه فقط (data/bio1/content)، ومفاتيح المجسمات في خاناتها مطابقة لبيانات الدرس */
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
require(path.join(ROOT, 'js/courses/bio2-2.js'));
const bio1 = C.get('bio1'), bio21 = C.get('bio2-1'), bio22 = C.get('bio2-2');
check('bio1 enables the pager with its own per-chapter content files', bio1.book.pager === true && /^ch1(,ch\d)*(,ref)?$/.test(Object.keys(bio1.book.content).join()) && Object.values(bio1.book.content).every(f => f.indexOf('data/bio1/content/') === 0));
check('bio2-1 enables the pager with per-chapter content files (ch1, ch2, then later chapters in order)', bio21.book.pager === true && /^ch1,ch2(,ch\d)*$/.test(Object.keys(bio21.book.content).join()));

const TYPES = new Set(['opener', 'heading', 'bullets', 'definition', 'paragraph', 'table', 'example', 'keyPoints', 'modelSlot']);
const LESSONS = [];   /* كل دروس الفصول التي لها ملف محتوى، بالترتيب */
/* صفحة دليل مراجعة الفصل: «نقاط مهمة» قد تؤخذ منها، فهي مسموحة لكل دروس الفصل */
const REVIEW = { ch1: 59, ch2: 59, ch3: 88, ch4: 117, ch5: 142, ch6: 165, ch7: 190, ch8: 225, ch9: 258 };
const isPage = n => Number.isInteger(n) && n > 0;
const lessonsById = {}, maxPages = {}, glossaryFrom = {};
/* المقررات التي تطبق عليها القواعد نفسها؛ الاختلاف في معرف المجسم وصفحات المسرد وسقف الصفحات فقط */
const SPECS = [
  { course: bio21, tag: '', slot: /^b21_\d_\d$/, last: (ch, meta, L) => REVIEW[ch] || L.pages.to, glossary: [267, 275], max: 4 },
  { course: bio22, tag: 'bio2-2 ', slot: /^b22_\d+_\d$/, last: (ch, meta, L) => L.pages.to || meta.pages.to || L.pages.from, glossary: [303, 312], max: 3 }
];
SPECS.forEach(SP => Object.entries(SP.course.book.content).forEach(([chId, file]) => {
  const cid = SP.course.id;
  check(SP.tag + chId + ': content file exists', fs.existsSync(path.join(ROOT, file)), file);
  const doc = read(file), meta = read('data/' + cid + '/' + chId + '.json');
  check(SP.tag + chId + ': schema id and course', doc.schema === 'bio-blocks/2' && doc.course === cid && doc.chapter === chId);
  meta.lessons.forEach(L => {
    const e = doc.lessons[L.id], lid = SP.tag + L.id;
    check(lid + ': has blocks', e && Array.isArray(e.blocks) && e.blocks.length > 5);
    if (!e) return;
    const bl = e.blocks, from = L.pages.from, to = SP.last(chId, meta, L);
    lessonsById[lid] = bl; LESSONS.push(lid); maxPages[lid] = SP.max; glossaryFrom[lid] = SP.course.book.glossaryFrom;
    const inLesson = n => isPage(n) && n >= from && n <= Math.max(L.pages.to, to);
    const bad = bl.filter(b => !TYPES.has(b.type) || !isPage(b.sourcePage));
    check(lid + ': every block has a known type and an integer sourcePage', !bad.length, JSON.stringify(bad[0]));
    check(lid + ': block pages lie inside the lesson', bl.every(b => inLesson(b.sourcePage)), bl.filter(b => !inLesson(b.sourcePage)).map(b => b.type + '@' + b.sourcePage).join(','));
    check(lid + ': opener first, modelSlot reserved, keyPoints last', bl[0].type === 'opener' && bl.some(b => b.type === 'modelSlot' && (b.model3d === '' || SP.slot.test(b.model3d))) && bl[bl.length - 1].type === 'keyPoints');
    let mono = true; for (let i = 3; i < bl.length - 1; i++) if (bl[i].sourcePage < bl[i - 1].sourcePage && bl[i - 1].type !== 'modelSlot') mono = false;
    check(lid + ': blocks follow the book page order', mono);
    const op = bl[0];
    check(lid + ': opener has AR/EN titles, main idea, objectives', op.title && op.titleEn && op.mainIdea && op.mainIdea.text && isPage(op.mainIdea.sourcePage) && op.objectives.length && op.objectives.every(o => o.text && isPage(o.sourcePage)));
    const vocabNames = (L.sections.find(s => s.heading === 'المفردات الجديدة') || { points: [] }).points;
    check(lid + ': opener vocabulary matches the lesson vocabulary list, each with a definition and its page', op.vocabulary.length === vocabNames.length && op.vocabulary.every((v, i) => v.term === vocabNames[i] && v.definition && isPage(v.sourcePage) && (v.source === 'glossary' ? !!SP.glossary && v.sourcePage >= SP.glossary[0] && v.sourcePage <= SP.glossary[1] : v.source === 'margin' && inLesson(v.sourcePage))));
    const kp = bl[bl.length - 1];
    check(lid + ': 3–6 key points, each with a page', kp.points.length >= 3 && kp.points.length <= 6 && kp.points.every(p => p.text && inLesson(p.sourcePage)));
    check(lid + ': section headings present', bl.filter(b => b.type === 'heading' && b.level === 1).length >= 2);
    const bul = bl.filter(b => b.type === 'bullets');
    check(lid + ': every bullet carries its book page inside the lesson', bul.length && bul.every(b => b.items.length && b.items.every(it => it.text && inLesson(it.sourcePage))));
    check(lid + ': no long verbatim paragraphs', !bl.some(b => b.type === 'paragraph') && bul.every(b => b.items.every(it => ((it.lead || '') + it.text).length <= 140)));
    check(lid + ': definition blocks name a vocabulary term', bl.filter(b => b.type === 'definition').every(b => op.vocabulary.some(v => v.term === b.term)));
    bl.filter(b => b.type === 'table').forEach(t => check(lid + ': table «' + t.title + '» rows match headers', t.rows.length && t.rows.every(r => r.length === t.headers.length)));
    const txt = JSON.stringify(bl);
    // علامات «⟦للمراجعة: ص N⟧» مسموحة عمدا: قيم مطبوعة في الكتاب يبدو أنها خطأ، تُصحح لاحقا
    const MARK = /⟦للمراجعة:[ \u00a0]ص[ \u00a0](?:[٠-٩]+|[0-9]+)⟧/g;
    const marks = txt.match(MARK) || [];
    if (marks.length) console.log('  review markers in ' + lid + ': ' + marks.join(' '));
    check(lid + ': no tashkeel, PUA or malformed review markers', !/[ً-ْ-]/.test(txt.replace(MARK, '')) && txt.replace(MARK, '').indexOf('⟦') < 0);
  });
}));
check('chapters 1–2 lessons have content', ['1-1', '1-2', '2-1', '2-2'].every(id => lessonsById[id]));

/* -------- التقسيم: سقف الصفحات لكل درس بحجمي الهاتف والحاسوب --------
   المقياس هنا تقريبي (عرض حرف Cairo المتوسط لكل وزن، مقاس من المتصفح)؛ القياس بالخط الحقيقي في ?debug=layout.
   التخطيط مشترك بوحدات الصفحة، والحجمان يختلفان في دقة الخامة فقط (1 للهاتف و1.5 للحاسوب). */
const CAIRO = { 500: [0.46, 0.449], 600: [0.466, 0.451], 700: [0.5, 0.462], 800: [0.516, 0.466] };
function fakeCtx() {
  let font = '500 31px x';
  return {
    set font(f) { font = f; }, get font() { return font; },
    direction: 'rtl', textBaseline: 'middle',
    measureText(s) {
      const m = /(\d+) (\d+(?:\.\d+)?)px/.exec(font) || [0, 500, 30], k = CAIRO[m[1]] || CAIRO[500], px = +m[2];
      const ar = (s.match(/[؀-ۿ]/g) || []).length, other = s.replace(/[⁨⁩]/g, '').length - ar;
      return { width: (ar * k[0] + other * k[1]) * px };
    }
  };
}
const FONT = 'Cairo', PW = 1024, PH = 1320;
const PROFILES = [{ name: 'phone', scale: 1 }, { name: 'laptop', scale: 1.5 }];
const totals = {};
PROFILES.forEach(pf => {
  totals[pf.name] = 0;
  const counts = [];
  LESSONS.forEach(id => {
    const bl = lessonsById[id]; if (!bl) return;
    const res = LP.paginate(bl, fakeCtx(), { PW, PH, FONT, glossaryFrom: glossaryFrom[id] });
    const a = LP.audit(bl, fakeCtx(), { PW, PH, FONT, scale: pf.scale });
    const n = res.leaves.length; totals[pf.name] += n; counts.push(id + ':' + n);
    check(pf.name + ' ' + id + ': 2–' + maxPages[id] + ' pages (' + n + ')', n >= 2 && n <= maxPages[id]);
    check(pf.name + ' ' + id + ': nothing outside the text area, no overlap, no line wider than its box', a.issues.length === 0, JSON.stringify(a.issues[0]));
    check(pf.name + ' ' + id + ': opener starts the first page', res.leaves[0].items[0].u.kind === 'onum');
    const orphanHeading = res.leaves.some(l => { const last = l.items[l.items.length - 1]; return last && last.u.kind === 'heading'; });
    check(pf.name + ' ' + id + ': no heading left alone at the bottom of a page', !orphanHeading);
    let rowNoHead = false;
    res.leaves.forEach((l, li) => { if (li && l.items[0].u.kind === 'trow' && !l.items[0].u.header) rowNoHead = true; });
    check(pf.name + ' ' + id + ': a table continued on a new page repeats its header row', !rowNoHead);
    const tags = res.leaves.flatMap(l => l.items).filter(it => it.u.kind === 'heading' && it.u.level === 1);
    check(pf.name + ' ' + id + ': every section heading shows its page tag', tags.length && tags.every(it => /^ص \d+(–\d+)?$/.test(it.u.tag)));
  });
  const ch12 = counts.filter(c => /^[12]-/.test(c)).reduce((t, c) => t + +c.split(':')[1], 0);
  console.log('  ' + pf.name + ' pages: ' + counts.join(' ') + ' total ' + totals[pf.name] + ' (chapters 1–2: ' + ch12 + ')');
  if (ch12 < 12 || ch12 > 18) console.warn('⚠ ' + pf.name + ': chapters 1–2 total ' + ch12 + ' is outside 12–18');
});
check('page counts are identical on phone and laptop (shared layout)', totals.phone === totals.laptop);

/* -------- «أحياء ١»: ملفات المحتوى (data/bio1/content) --------
   بيانات الدرس في «أحياء ١» بلا حقل pages ولا قائمة مفردات، فنتحقق من المخطط نفسه ومن التقسيم،
   ومن أن خانة المجسم تحمل مفاتيح المجسمات نفسها في بيانات الدرس (المجسمات لا تتغير) */
const MARK1 = /⟦للمراجعة:[ \u00a0]ص[ \u00a0][0-9٠-٩]+⟧/g;   /* أحياء ١: أرقام لاتينية أو عربية */
Object.entries(bio1.book.content).forEach(([chId, file]) => {
  check('bio1 ' + chId + ': content file exists', fs.existsSync(path.join(ROOT, file)), file);
  const doc = read(file), meta = read('data/bio1/' + chId + '.json');
  check('bio1 ' + chId + ': schema id and course', doc.schema === 'bio-blocks/2' && doc.course === 'bio1' && doc.chapter === chId);
  check('bio1 ' + chId + ': every content lesson exists in the chapter data', Object.keys(doc.lessons).every(id => meta.lessons.some(L => L.id === id)));
  Object.entries(doc.lessons).forEach(([id, e]) => {
    const bl = e.blocks, L = meta.lessons.find(x => x.id === id) || {};
    check('bio1 ' + id + ': has blocks', Array.isArray(bl) && bl.length > 5);
    const bad = bl.filter(b => !TYPES.has(b.type) || !isPage(b.sourcePage));
    check('bio1 ' + id + ': every block has a known type and an integer sourcePage', !bad.length, JSON.stringify(bad[0]));
    const ms = bl.find(b => b.type === 'modelSlot');
    check('bio1 ' + id + ': opener first, keyPoints last, modelSlot keys equal the lesson model3d', bl[0].type === 'opener' && bl[bl.length - 1].type === 'keyPoints' && ms && ms.model3d === (L.model3d || ''), ms && ms.model3d + ' vs ' + L.model3d);
    let mono = true; for (let i = 3; i < bl.length - 1; i++) if (bl[i].sourcePage < bl[i - 1].sourcePage && bl[i - 1].type !== 'modelSlot') mono = false;
    check('bio1 ' + id + ': blocks follow the book page order', mono);
    const op = bl[0];
    check('bio1 ' + id + ': opener has AR/EN titles, main idea, objectives', op.title && op.titleEn && op.mainIdea && op.mainIdea.text && isPage(op.mainIdea.sourcePage) && op.objectives.length && op.objectives.every(o => o.text && isPage(o.sourcePage)));
    check('bio1 ' + id + ': vocabulary entries have a term, definition, page and source', op.vocabulary.length && op.vocabulary.every(v => v.term && v.definition && isPage(v.sourcePage) && (v.source === 'glossary' || v.source === 'margin')));
    const kp = bl[bl.length - 1];
    check('bio1 ' + id + ': 3–6 key points, each with a page', kp.points.length >= 3 && kp.points.length <= 6 && kp.points.every(p => p.text && isPage(p.sourcePage)));
    check('bio1 ' + id + ': section headings present', bl.filter(b => b.type === 'heading' && b.level === 1).length >= 2);
    const bul = bl.filter(b => b.type === 'bullets');
    check('bio1 ' + id + ': every bullet carries its book page', bul.length && bul.every(b => b.items.length && b.items.every(it => it.text && isPage(it.sourcePage))));
    check('bio1 ' + id + ': no long verbatim paragraphs', !bl.some(b => b.type === 'paragraph'));
    bul.forEach(b => b.items.forEach(it => { const n = ((it.lead || '') + it.text).length; if (n > 140) console.warn('⚠ bio1 ' + id + ': bullet «' + (it.lead || '') + '» is ' + n + ' chars (> 140)'); }));
    bl.filter(b => b.type === 'table').forEach(t => check('bio1 ' + id + ': table «' + t.title + '» rows match headers', t.rows.length && t.rows.every(r => r.length === t.headers.length)));
    const txt = JSON.stringify(bl), marks = txt.match(MARK1) || [];
    if (marks.length) console.log('  review markers in bio1 ' + id + ': ' + marks.join(' '));
    check('bio1 ' + id + ': no tashkeel, PUA or malformed review markers', !/[\u064B-\u0652\uE000-\uF8FF]/.test(txt.replace(MARK1, '')) && txt.replace(MARK1, '').indexOf('⟦') < 0);
    PROFILES.forEach(pf => {
      const res = LP.paginate(bl, fakeCtx(), { PW, PH, FONT });
      const a = LP.audit(bl, fakeCtx(), { PW, PH, FONT, scale: pf.scale });
      const n = res.leaves.length;
      /* سقف المخطط ٤ صفحات؛ هدف «أحياء ١» ٣ صفحات (تحذير فوقه) */
      check('bio1 ' + pf.name + ' ' + id + ': 2–4 pages (' + n + ')', n >= 2 && n <= 4);
      if (n > 3) console.warn('⚠ bio1 ' + pf.name + ' ' + id + ': ' + n + ' pages (target ≤ 3)');
      check('bio1 ' + pf.name + ' ' + id + ': nothing outside the text area, no overlap, no line wider than its box', a.issues.length === 0, JSON.stringify(a.issues[0]));
      check('bio1 ' + pf.name + ' ' + id + ': no heading left alone at the bottom of a page', !res.leaves.some(l => { const last = l.items[l.items.length - 1]; return last && last.u.kind === 'heading'; }));
    });
  });
});

/* -------- حدود القراءة (بكسل CSS) --------
   الصفحة (1024 وحدة) تظهر بعرض 284px على هاتف 360px و394px على حاسوب 1366px في العرض الافتراضي (مقاس من المتصفح) */
const T = LP.design(PW, PH), CSS = { phone: 284.4 / PW, laptop: 393.5 / PW };
check('body ≥ 12px on a 360px phone (' + (T.body * CSS.phone).toFixed(1) + 'px)', T.body * CSS.phone >= 12);
check('body ≥ 14px on a 1366px laptop (' + (T.body * CSS.laptop).toFixed(1) + 'px)', T.body * CSS.laptop >= 14);
check('captions and page tags ≥ 10.5px on the phone (' + (T.caption * CSS.phone).toFixed(1) + 'px)', T.caption * CSS.phone >= 10.5);
check('type scale: title ≤ 1.6×, section 1.25×, subheading 1.1×, card 0.92× of body', T.title <= T.body * 1.6 && T.h1 === Math.round(T.body * 1.25) && T.h2 === Math.round(T.body * 1.1) && T.card === Math.round(T.body * 0.92));
check('spacing: block gap ≤ 0.6 line, above heading ≤ 0.9, below ≤ 0.3, padding ≤ 0.5', T.gapBlock <= T.lh * 0.6 && T.gapAboveH1 <= T.lh * 0.9 && T.gapBelowH1 <= T.lh * 0.3 && T.padV <= T.lh * 0.5 && T.padH <= T.lh * 0.5);
const G = LP.geometry(PW, PH);
check('margins: outer 5–7% of width, gutter larger; top/bottom bands 4–6% of height', (PW - G.RIGHT) / PW >= 0.05 && (PW - G.RIGHT) / PW <= 0.07 && G.LEFT > PW - G.RIGHT && G.hdrLine / PH >= 0.04 && G.hdrLine / PH <= 0.06 && (PH - G.footY) / PH >= 0.04 && (PH - G.footY) / PH <= 0.06);

/* -------- الرموز اللاتينية معزولة اتجاهياً -------- */
const tk = LP.tokens('الأطراف Tetrapod، كما nictitating membrane جفن 0.25–0.3 N، الشكل 2-15');
check('Latin runs are isolated (FSI…PDI) and never split', tk.includes('⁨Tetrapod⁩،') && tk.includes('⁨nictitating membrane⁩') && tk.includes('⁨0.25–0.3 N⁩،') && tk.includes('2-15'));
check('page tag keeps book pages only and spans them', LP.pageTag([274, 12, 268], String) === 'ص 12' && LP.pageTag([15, 16, 14], String) === 'ص 14–16');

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
  [['cardBg', ['ink', 'cardHead', 'en', 'h1']], ['exBg', ['ink', 'exHead']], ['kpBg', ['ink', 'kpHead']], ['tdZebra', ['ink', 'h1']], ['tdBg', ['ink', 'h1']]]
    .forEach(([bg, fgs]) => { const b = hex(over(P[bg], pp)); fgs.forEach(k => pairs.push([k + ' on ' + bg, P[k], b])); });
});
pairs.push(['table header text', P.thTxt, P.thBg]);
const low = pairs.map(([n, f, b]) => [n, ratio(over(f, b), rgb(b)).toFixed(2)]).filter(x => +x[1] < 4.5);
check('template text colours pass WCAG AA (≥4.5:1) on paper and every box', !low.length, JSON.stringify(low));

if (fails) { console.error('\n' + fails + ' check(s) failed'); process.exit(1); }
console.log('\nall bio2-1 and bio2-2 block checks passed');
