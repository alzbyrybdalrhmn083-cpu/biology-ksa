/* اختبار خفيف بلا تبعيات: node tests/bio22-labs.test.js
 * تجارب «الأحياء 2-2» (js/sims/bio22/) وخلفياتها:
 * - التسجيل بمعرف المقرر فلا تُستبدل تجربة من «أحياء ١»، والتحميل كسول، وملف يصل بعد المغادرة لا يُركَّب
 * - كل ملف فصل يعرّف دروسه المسجلة، ويصدّر منطقه لاختباره في tests/bio22-labs/chN.js
 * - لكل عالم خلفية (21–30) وحدة وألوان للسمتين وأرضية، والعوالم 1–9 كما هي */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'js/sims/bio22');
let fails = 0;
function check(name, cond, extra) { if (!cond) { fails++; console.error('✗', name, extra || ''); } else console.log('✓', name); }
const text = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

global.window = global.globalThis;
const scripts = [];
global.document = { createElement: () => ({ remove() { } }), head: { appendChild: s => scripts.push(s) } };
window.BioCourses = { defaultId: () => 'bio1' };
require(path.join(ROOT, 'js/core/bridge.js'));
const BK = window.BioKSA, own = [];
const reg = BK.registerSim.bind(BK);
BK.registerSim = (id, fn, course) => { own.push([id, course]); return reg(id, fn, course); };
let bio1 = 0; reg('1-1', () => { bio1++; }); reg('1-2', () => { bio1++; });
require(path.join(DIR, 'registry.js'));
const LABS = window.BioLabs22.labs, ids = [].concat(...Object.values(LABS));
check('every lab registers with the course id bio2-2', own.length === ids.length && own.every(o => o[1] === 'bio2-2'));
BK.setState({ courseId: 'bio1' }); BK.mountSim('1-1', {}); BK.mountSim('1-2', {});
check('«أحياء ١» labs with the same lesson ids are untouched', bio1 === 2);
check('index.html loads the lab registry after the bio1 labs, and no lab file', /sim-manager\.js[\s\S]*sim-legacy\.js[\s\S]*sims\/bio22\/registry\.js/.test(text('index.html')) && !/sims\/bio22\/(kit|ch\d+)\.js/.test(text('index.html')));
check('registering loads no files', scripts.length === 0);

const run = async () => {
  /* مصنع وهمي على السجل نفسه: الملف يصل بعد مغادرة الدرس */
  if (ids.length) {
    BK.setState({ courseId: 'bio2-2' });
    let mounts = 0, cleans = 0;
    const el = () => ({ innerHTML: '' });
    window.BioLabs22.kit = { mount: () => { mounts++; return () => { cleans++; }; } };
    ids.forEach(id => window.BioLabs22.define(id, () => { }));
    const flush = async () => { for (let i = 0; i < 6; i++) { scripts.forEach(s => s.onload && s.onload()); await new Promise(r => setImmediate(r)); } };
    BK.mountSim(ids[0], el()); BK.mountSim('', null);
    await flush();
    check('a lab whose file arrives after leaving does not mount', mounts === 0, mounts);
    BK.mountSim(ids[0], el()); await flush();
    check('a lab mounts once its files are ready', mounts === 1, mounts);
    BK.mountSim('', null);
    check('leaving the lesson runs the lab cleanup', cleans === 1, cleans);
  }
  delete window.BioLabs22;   /* ملفات الفصول تصدّر منطقها وحده في Node */
  Object.keys(LABS).forEach(ch => {
    const f = path.join(DIR, 'ch' + ch + '.js');
    check('ch' + ch + '.js exists', fs.existsSync(f)); if (!fs.existsSync(f)) return;
    const src = fs.readFileSync(f, 'utf8'), defs = [...src.matchAll(/\bdefine\(\s*'(\d+-\d)'/g)].map(m => m[1]);
    check('ch' + ch + '.js defines exactly its registered lessons', defs.sort().join() === LABS[ch].slice().sort().join(), defs.join());
    check('ch' + ch + '.js: no tashkeel, no Arabic-Indic digits, no network, no HTML injection', !/[\u064B-\u0652\u0660-\u0669]/.test(src) && !/fetch\(|XMLHttpRequest|innerHTML|insertAdjacentHTML/.test(src));
    check('ch' + ch + '.js: every lab states a goal and closes with a book page', (src.match(/goal\s*:/g) || []).length >= defs.length && (src.match(/K\.conclusion\(/g) || []).length >= defs.length);
    const logic = require(f);
    check('ch' + ch + '.js exports its logic without a DOM', logic && Object.keys(logic).length > 0);
    const spec = path.join(__dirname, 'bio22-labs/ch' + ch + '.js');
    check('ch' + ch + ': logic tests exist', fs.existsSync(spec));
    if (fs.existsSync(spec)) require(spec)(logic, (n, c, x) => check('ch' + ch + ' logic: ' + n, c, x));
  });

  /* الخلفيات */
  const load = f => import('data:text/javascript;base64,' + Buffer.from(text(f)).toString('base64'));
  const P = await load('js/background/shared/palettes-bio22.js'), W = (await load('js/background/worlds/bio22/index.js')).WORLDS_BIO22;
  const wids = Object.keys(W).map(Number), KEYS = ['base0', 'base1', 'haze', 'ground', 'glow', 'caustic'];
  check('bio2-2 worlds use ids 21–30 only', wids.every(n => n >= 21 && n <= 30));
  check('each world has both palettes and ground values', wids.join() === Object.keys(P.PALETTES_BIO22).map(Number).join() && wids.join() === Object.keys(P.GROUND_BIO22).map(Number).join() &&
    wids.every(n => ['dark', 'light'].every(t => KEYS.every(k => /^#[0-9a-f]{6}$/i.test(P.PALETTES_BIO22[n][t][k]))) && ['relief', 'caustic'].every(k => P.GROUND_BIO22[n][k] >= 0 && P.GROUND_BIO22[n][k] <= 1)));
  wids.forEach(n => {
    const m = /import\('\.\/([^']+)'\)/.exec(String(W[n])), f = m && 'js/background/worlds/bio22/' + m[1];
    check('world ' + n + ': module exists, sets its id and adds no lights or textures', f && fs.existsSync(path.join(ROOT, f)) && new RegExp('super\\(' + n + '\\)').test(text(f)) && !/new THREE\.\w*(Light|Texture)\b/.test(text(f)), f);
  });
  global.location = { href: 'https://example.org/', search: '', hash: '' }; delete window.BioCourses;
  const C = require(path.join(ROOT, 'js/courses/registry.js')); ['bio1', 'bio2-1', 'bio2-2'].forEach(id => require(path.join(ROOT, 'js/courses/' + id + '.js')));
  const worlds = id => Object.entries(C.get(id).chapters).map(([k, v]) => [k, v.world]);
  check('course worlds resolve: 1–9 for the first two books, 1–9 or a built world for bio2-2', ['bio1', 'bio2-1'].every(id => worlds(id).every(w => w[1] >= 1 && w[1] <= 9)) && worlds('bio2-2').every(w => (w[1] >= 1 && w[1] <= 9) || wids.includes(w[1])));
  check('each built world is used by its own chapter', wids.every(n => C.get('bio2-2').chapters['ch' + (n - 20)].world === n));
  if (fails) { console.error('\n' + fails + ' check(s) failed'); process.exit(1); }
  console.log('\nall bio2-2 lab and background checks passed');
};
run().catch(e => { console.error('✗ crashed', e); process.exit(1); });
