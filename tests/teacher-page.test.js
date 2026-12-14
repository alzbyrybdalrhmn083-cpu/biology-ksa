/* اختبار خفيف بلا تبعيات: node tests/teacher-page.test.js
 * يتحقق أن العناصر غير المنشورة لا تظهر أبدًا (الواجهة، العدّ، JSON-LD)،
 * وأن حساب السنوات الهجرية صحيح، وأن شبكة المؤهلات متوازنة في الحالتين */
'use strict';
const D = require('../js/teacher/teacher-data.js');
const P = require('../js/teacher/teacher-page.js');
let fails = 0;
function check(name, cond, extra) { if (!cond) { fails++; console.error('✗', name, extra || ''); } else console.log('✓', name); }

const DATE = new Date('2026-12-14T12:00:00Z');
const unpublished = D.teacher.credentials.filter(c => c.published !== true);

/* 1) العناصر غير المنشورة لا تظهر في أي مكان */
const m = P.buildModel(D, DATE);
const html = P.renderHTML(m);
const ld = JSON.stringify(P.buildJsonLd(m, D, 'https://example.org/') || {});
check('there are unpublished items to guard', unpublished.length === 2);
unpublished.forEach(c => {
  check(`unpublished "${c.id}" not in HTML`, !html.includes(c.id) && !html.includes(P.toAr(c.label)));
  check(`unpublished "${c.id}" not in JSON-LD`, !ld.includes(c.label));
  check(`unpublished "${c.id}" not in model`, !m.publishedIds.includes(c.id));
});
check('credential count = published count (4)', m.credentials.length === 4 && (html.match(/class="tch-tile /g) || []).length === 4);

/* 2) السنوات الهجرية: 1 محرم 1448 = 16 يونيو 2026 → في 2026-12-14 النتيجة 14 */
check('Umm al-Qura year on 2026-12-14 = 1448', P.currentHijriYear(DATE) === 1448);
check('Umm al-Qura year on 2026-06-15 = 1447', P.currentHijriYear(new Date('2026-06-15T09:00:00Z')) === 1447);
check('years since 1434 = 14', P.hijriYearsSince(1434, DATE) === 14);
check('fact uses Arabic-Indic digits', m.facts[0].value === 'منذ ١٤٣٤هـ' && m.facts[0].label === '١٤ عامًا هجريًا في تدريس الأحياء');
check('plural forms', P.hijriYearsPhrase(2) === 'عامان هجريان' && P.hijriYearsPhrase(5) === '٥ أعوام هجرية');

/* 3) الاسم الحقيقي يظهر، و JSON-LD تُحذف ما دام الاسم مؤقتًا */
check('real name is the h1', /<h1[^>]*>وليد أمير العبدلي<\/h1>/.test(html));
const ph = Object.assign({}, D, { teacher: Object.assign({}, D.teacher, { name: D.NAME_PLACEHOLDER }) });
const mph = P.buildModel(ph, DATE);
check('placeholder name → no JSON-LD', P.buildJsonLd(mph, ph, 'https://example.org/') === null);
check('placeholder name never rendered', !P.renderHTML(mph).includes(D.NAME_PLACEHOLDER));

/* 4) عند نشر كل العناصر: تظهر الرخص بتصميمها الجاهز والشبكة متوازنة */
const all = Object.assign({}, D, { teacher: Object.assign({}, D.teacher, { credentials: D.teacher.credentials.map(c => Object.assign({}, c, { published: true })) }) });
const mall = P.buildModel(all, DATE);
check('all published → 6 tiles, 2 license tiles', mall.credentials.length === 6 && (P.renderHTML(mall).match(/tch-tile--license/g) || []).length === 2);
[1, 2, 3, 4, 5, 6, 7].forEach(n => {
  const s = P.bentoSpans(n); let row = 0, ok = true;
  s.forEach(x => { row += x; if (row > 12) ok = false; if (row === 12) row = 0; });
  check(`bento ${n} items fills rows exactly`, ok && row === 0 && s.length === n, JSON.stringify(s));
});

if (fails) { console.error(fails + ' failed'); process.exit(1); } else console.log('all teacher-page checks passed');
