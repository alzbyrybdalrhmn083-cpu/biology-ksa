/* اختبار خفيف بلا تبعيات: node tests/course-registry.test.js
 * يتحقق أن سجلّ المقررات يحفظ روابط «أحياء ١» ومفاتيح تخزينه كما هي، ويعزل مفاتيح المقررات الجديدة،
 * ويعيد رسالة عربية واضحة للمقرر غير الموجود أو غير المتاح بدل التعطّل،
 * وأن بيانات «أحياء ١» التي يستهلكها المحرك تطابق خط الأساس الملتقط قبل التعميم (tests/fixtures/bio1-baseline.json) */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
let fails = 0;
function check(name, cond, extra) { if (!cond) { fails++; console.error('✗', name, extra || ''); } else console.log('✓', name); }

/* بيئة متصفح دنيا: الرابط قابل للتغيير بين الحالات */
function loadRegistry(href) {
  ['js/courses/registry.js', 'js/courses/bio1.js', 'js/courses/bio2-1.js', 'js/courses/bio2-2.js', 'js/courses/upcoming.js', 'js/core/data-loader.js']
    .forEach(f => { delete require.cache[path.join(ROOT, f)]; });
  const u = new URL(href);
  const emitted = [];
  global.window = global.globalThis;
  global.location = { href: u.href, search: u.search, hash: u.hash };
  global.history = { replaceState: (_, __, url) => { const n = new URL(url, global.location.href); global.location = { href: n.href, search: n.search, hash: n.hash }; } };
  global.BioKSA = { state: {}, setState(p) { Object.assign(this.state, p); }, emit(n, p) { emitted.push([n, p]); } };
  const C = require(path.join(ROOT, 'js/courses/registry.js'));
  require(path.join(ROOT, 'js/courses/bio1.js'));
  require(path.join(ROOT, 'js/courses/bio2-1.js'));
  require(path.join(ROOT, 'js/courses/bio2-2.js'));
  require(path.join(ROOT, 'js/courses/upcoming.js'));
  return { C, emitted };
}

const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fixtures/bio1-baseline.json'), 'utf8'));

/* 1) المقرر الافتراضي وروابطه القديمة */
let { C } = loadRegistry('https://example.org/#2-1');
check('default course is bio1', C.defaultId() === 'bio1' && C.activeId() === 'bio1');
check('bus courseId synced to active course', global.BioKSA.state.courseId === 'bio1');
check('bio1 has no ?course in its URLs (legacy /#<lessonId>)', C.urlFor('bio1', '2-1') === '/#2-1');
check('other courses get ?course=<id>', C.urlFor('bio2-1', '1-1') === '/?course=bio2-1#1-1');
check('no request issue for a plain legacy URL', C.requestIssue() === null);

/* 2) مفاتيح التخزين */
check('bio1 keeps legacy last-lesson key', C.storageKey('last') === base.storageKeys.lastLesson);
check('new courses are namespaced by id', C.storageKey('last', 'bio2-1') === 'bioksa:bio2-1:last');

/* 3) إعداد «أحياء ١» يطابق خط الأساس */
const bio1 = C.get('bio1');
check('bio1 manifest URL unchanged', bio1.data.manifestUrl === base.manifestUrl);
check('bio1 cover image unchanged', bio1.cover.imageUrl === base.coverUrl);
check('bio1 document title suffix unchanged', ' | ' + bio1.book.docTitle === base.docTitleSuffix);
check('bio1 chapter images unchanged', base.chapterImages.every((src, i) => src === bio1.assets.chapterImages + (base.chapters[i].id === 'ref' ? 'ref' : 'ch' + (i + 1)) + '.png'));
check('chapter → divider plate (as before: chN→N, ref→9)', ['ch1', 'ch5', 'ch8'].every((id, i) => C.chapterMeta(id).motif === [1, 5, 8][i]) && C.chapterMeta('ref').motif === 9);
check('chapter → live world (as before: chN→N, ref→1)', C.chapterMeta('ch3').world === 3 && C.chapterMeta('ref').world === 1);
check('config is frozen (engine cannot mutate a course)', Object.isFrozen(bio1) && Object.isFrozen(bio1.cover));

/* 4) الترتيب وبطاقات «قريباً» */
const list = C.list().map(c => c.id + ':' + c.available);
check('registry order and availability', list.join(',') === 'bio1:true,bio2-1:true,bio2-2:true,eco:false', list.join(','));
check('upcoming courses carry no data and no cover yet', ['eco'].every(id => !C.get(id).data && !C.get(id).cover));
check('cannot activate an unavailable course', C.setActive('eco') === false && C.activeId() === 'bio1');

/* 4ب) «الأحياء ٢-١»: نصوص الكتاب الرسمي، غلاف محلي، حالة «قيد الإعداد» حتى تصل البيانات */
const b21 = C.get('bio2-1');
check('bio2-1 title and subtitle as on the official book', b21.title === 'الأحياء ٢-١' && b21.subtitle === 'السنة الثانية · التعليم الثانوي · نظام المسارات');
check('bio2-1 uses Arabic-Indic digits like «أحياء ١»', /[٠-٩]/.test(b21.title) && !/[0-9]/.test(b21.title));
check('bio2-1 cover is a local file', /^assets\/covers\//.test(b21.cover.imageUrl) && fs.existsSync(path.join(ROOT, b21.cover.imageUrl)));
check('bio2-1 is live with its own manifest', !b21.preparing && b21.data.manifestUrl === 'data/bio2-1/manifest.json' && fs.existsSync(path.join(ROOT, b21.data.manifestUrl)));
check('bio2-1 cover is the official PNG, like «أحياء ١»', b21.cover.imageUrl === 'assets/covers/bio2-1.png');
check('bio2-1 chapter images exist for every card (ch1–ch9 + ref, no 404 requests)', b21.assets.chapterImages === 'assets/chapters/bio2-1/' &&
  ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7', 'ch8', 'ch9', 'ref'].every(k => fs.existsSync(path.join(ROOT, b21.assets.chapterImages + k + '.png'))));
check('bio2-1 glossary chapter has a motif/world', C.chapterMeta('ref').motif === 9);
check('bio2-1 maps all 9 chapters to existing motifs/worlds', [1,2,3,4,5,6,7,8,9].every(n => { const m = C.chapterMeta('ch' + n); return m.motif >= 1 && m.motif <= 9 && m.world >= 1 && m.world <= 9; }));
check('bio2-1 storage is namespaced', C.storageKey('last', 'bio2-1') === 'bioksa:bio2-1:last');
check('cannot activate an unknown course', C.setActive('nope') === false && C.activeId() === 'bio1');
let threw = false; try { C.register({ id: 'x-1', available: true }); } catch (e) { threw = true; }
check('an available course without data is rejected', threw);

/* 5) معرّف مقرر غير موجود في الرابط: رسالة عربية والمقرر الافتراضي يعمل */
({ C } = loadRegistry('https://example.org/?course=nope#1-1'));
let issue = C.requestIssue();
check('unknown ?course falls back to the default course', C.activeId() === 'bio1');
check('unknown ?course yields an Arabic not-found message', issue && issue.status === 'not-found' && /لم نعثر/.test(issue.title) && issue.message.includes('nope'));
C.clearRequestIssue();
check('clearing the issue removes ?course but keeps the lesson hash', global.location.search === '' && global.location.hash === '#1-1' && C.requestIssue() === null);

({ C } = loadRegistry('https://example.org/?course=eco'));
issue = C.requestIssue();
check('unavailable ?course yields an Arabic "in preparation" message', issue && issue.status === 'unavailable' && issue.title.includes('علم البيئة') && C.activeId() === 'bio1');

({ C } = loadRegistry('https://example.org/?course=bio2-2'));
check('?course=bio2-2 opens the new course without an issue', C.activeId() === 'bio2-2' && C.requestIssue() === null);

({ C } = loadRegistry('https://example.org/?course=bio2-1'));
check('?course=bio2-1 opens the new course without an issue', C.activeId() === 'bio2-1' && C.requestIssue() === null);

/* 6) تبديل المقرر يحدّث الرابط والناقل ويطلق course:change */
let emitted;
({ C, emitted } = loadRegistry('https://example.org/#2-1'));
C.register({ id: 'test-course', available: true, title: 'مقرر تجريبي', data: { manifestUrl: 'data/test/manifest.json' } });
check('switching course', C.setActive('test-course') === true && C.activeId() === 'test-course');
check('URL gets ?course and drops the old lesson hash', global.location.search === '?course=test-course' && global.location.hash === '');
check('course:change emitted with previous id', emitted.length === 1 && emitted[0][0] === 'course:change' && emitted[0][1].prevId === 'bio1');
check('active storage key follows the course', C.storageKey('last') === 'bioksa:test-course:last');
C.setActive('bio1');
check('switching back restores the legacy URL', global.location.search === '' && C.storageKey('last') === 'bioksa:last');

/* 7) البيانات التي يستهلكها المحرك لـ«أحياء ١» تطابق خط الأساس (data-loader الحقيقي على ملفات المستودع) */
({ C } = loadRegistry('https://example.org/'));
global.fetch = url => Promise.resolve({
  ok: true, status: 200,
  json: () => Promise.resolve(JSON.parse(fs.readFileSync(path.join(ROOT, url), 'utf8')))
});
require(path.join(ROOT, 'js/core/data-loader.js'));
global.BioDataLoader.load(true).then(D => {
  const pages = D.getPages().map(p => ({ id: String(p.lesson.id), chapterId: p.chapterId, title: p.view.title, modelKey: p.view.modelKey, quiz: p.view.quiz.length, terms: p.view.terms.length, sections: p.view.sections.length }));
  check('loader read the active course', D.getCourseId() === 'bio1');
  check('23 lessons as in the baseline (1-rev to 8-rev removed on request)', pages.length === base.pages.length, pages.length);
  const mism = pages.filter((p, i) => JSON.stringify(p) !== JSON.stringify(base.pages[i]));
  check('every lesson (id, chapter, title, models, quiz, terms, sections) matches the baseline', mism.length === 0, JSON.stringify(mism[0] || ''));
  const ch = D.getChapters().map(c => c.id + ':' + c.title);
  check('chapters match the baseline', ch.join('|') === base.chapters.map(c => c.id + ':' + c.title).join('|'));
  check('lesson hash routes resolve (findPageIndex)', base.pages.every((p, i) => D.findPageIndex(p.id) === i));
  /* 8) «الأحياء ٢-١»: الفصول والدروس تطابق فهرس الكتاب، بالحقول التي يقرؤها المحرك نفسها */
  C.setActive('bio2-1');
  return D.load(true).then(() => {
    const toc = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/bio2-1-toc.json'), 'utf8'));
    const AR = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع'];
    const ind = s => s.replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
    check('bio2-1 loader read the active course', D.getCourseId() === 'bio2-1');
    const allChs = D.getChapters(), chs = allChs.slice(0, 9);
    check('bio2-1 has 9 chapters titled as in the TOC, then the glossary', allChs.length === 10 && allChs[9].id === 'ref' && allChs[9].title === 'مسرد المصطلحات' && chs.every((c, i) => c.id === toc.chapters[i].id && c.title === 'الفصل ' + AR[i] + ': ' + toc.chapters[i].title), chs.map(c => c.title).join('|'));
    const want = [].concat(...toc.chapters.map(c => c.lessons));
    const allPages = D.getPages(), pages = allPages.slice(0, 20), gloss = allPages.slice(20);
    check('bio2-1 has the 20 lessons of the TOC, then the glossary lessons', pages.length === 20 && want.length === 20 && gloss.length >= 1 && gloss.every(p => p.chapterId === 'ref'), allPages.length);
    /* المسرد: ١٠ مصطلحات كحد أقصى، كل تعريف حرفي من صندوق المفردات (مصدره المسرد) ومعه صفحته ٢٦٧–٢٧٥ */
    const vocab = {};
    for (let n = 1; n <= 9; n++) Object.values(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/bio2-1/content/ch' + n + '.json'), 'utf8')).lessons)
      .forEach(l => l.blocks[0].vocabulary.forEach(v => { vocab[v.term] = v; }));
    const gTerms = [].concat(...gloss.map(p => p.lesson.sources.terms.map(t => Object.assign({ def: p.lesson.terms[t.term] }, t))));
    check('glossary: at most 10 terms, each verbatim from the book glossary with its page', gTerms.length >= 1 && gTerms.length <= 10 && gTerms.every(t => {
      const v = vocab[t.term]; return v && v.source === 'glossary' && t.sourcePage === v.sourcePage && t.sourcePage >= 267 && t.sourcePage <= 275 && t.def === v.definition + ' (المسرد: ص ' + v.sourcePage + ')';
    }), gTerms.map(t => t.term).join('|'));
    check('glossary lessons show their terms on the page, in the reader and as review cards (term → definition map, like «أحياء ١»)', gloss.every(p =>
      p.view.terms.length === Object.keys(p.lesson.terms).length && p.lesson.keyPoints.join() === Object.keys(p.lesson.terms).join() &&
      p.lesson.sources.terms.map(t => t.term).join() === Object.keys(p.lesson.terms).join() && p.view.modelKey === ''));
    check('lesson ids and titles match the TOC', pages.every((p, i) => p.lesson.id === want[i][0] && p.view.title === ind(want[i][0]) + ' ' + want[i][1]));
    check('lesson start pages match the TOC', pages.every((p, i) => p.lesson.pages.from === want[i][2] && p.lesson.sources.mainIdea === want[i][2]));
    check('key concepts come from each chapter review page', pages.every(p => p.lesson.sources.keyConcepts === toc.chapters[p.chapterIndex].review));
    check('every lesson shows main idea, goals, key concepts and vocabulary', pages.every(p => p.view.mainIdea && p.view.goals.length >= 2 &&
      p.view.sections.length === 2 && p.view.sections[0].title === 'المفاهيم الرئيسة' && p.view.sections[0].bullets.length >= 3 &&
      p.view.sections[1].title === 'المفردات الجديدة' && p.view.sections[1].bullets.length >= 1));
    check('model slots are empty, as for a lesson without models', pages.every(p => p.view.modelKey === '' && p.view.modelTitle === '' && p.view.quiz.length === 0 && p.view.terms.length === 0));
    const raw = JSON.stringify(pages.map(p => p.lesson));
    check('no unresolved review placeholders and no stray PDF glyphs', !/⟦|⟨|\uFFFD|[\uE000-\uF8FF]/.test(raw));
    check('lesson hash routes resolve in bio2-1', want.every((w, i) => D.findPageIndex(w[0]) === i));

    /* 9) مقرر «قيد الإعداد» ما زال يرفض التحميل بحالة عربية لا بخطأ */
    C.register({ id: 'prep-course', available: true, preparing: true, title: 'مقرر قيد الإعداد' });
    C.setActive('prep-course');
    return D.load(true).then(() => { fails++; console.error('✗ preparing course should not load'); }, e => {
      check('preparing course rejects with an Arabic "قيد الإعداد" state, not a load error', e.preparing === true && /قيد الإعداد/.test(e.message) && D.getPages().length === 0);
    });
  }).then(finish);
}).catch(e => { fails++; console.error('✗ loader failed', e); finish(); });

function finish() {
  if (fails) { console.error(`\n${fails} فشل`); process.exit(1); }
  console.log('\nكل الاختبارات نجحت');
}
