/* اختبار خفيف بلا تبعيات: node tests/label-layout.test.js
 * يتحقق أن تخطيط التسميات الخارجية لا ينتج أي تقاطع بين الخطوط الإرشادية */
'use strict';
const L = require('../js/book3d/label-layout.js');
let fails = 0;
function check(name, cond, extra) { if (!cond) { fails++; console.error('✗', name, extra || ''); } else console.log('✓', name); }

/* 1) عينة البكتيريا كما في لقطة الإنتاج: ستة أجزاء متقاربة */
const box = { x0: 300, y0: 220, x1: 520, y1: 360 }, area = { x0: 20, y0: 80, x1: 760, y1: 640 };
const bact = [
  { id: 'pili', x: 470, y: 250 }, { id: 'capsule', x: 430, y: 235 }, { id: 'nucleoid', x: 395, y: 290 },
  { id: 'flagellum', x: 312, y: 300 }, { id: 'plasmid', x: 480, y: 300 }, { id: 'cyto', x: 420, y: 330 },
  { id: 'wall', x: 360, y: 240 }, { id: 'membrane', x: 455, y: 275 }
].map(a => Object.assign({ w: 120, h: 24 }, a));
const r1 = L.layout(bact, { box, area, pad: 22, gap: 6, elbow: 12 });
check('bacterium: zero crossings', L.countCrossings(L.leaders(r1)) === 0);
check('bacterium: both columns used', r1.items.some(i => i.side < 0) && r1.items.some(i => i.side > 0));

/* 2) كل البطاقات في عمود واحد (لا مكان يميناً: الكعب قريب) */
const r2 = L.layout(bact, { box, area: { x0: 20, y0: 80, x1: 560, y1: 640 }, pad: 22, gap: 6 });
check('single column (gutter-limited): zero crossings', L.countCrossings(L.leaders(r2)) === 0);
check('single column: all on the left', r2.items.every(i => i.side < 0));

/* 3) دوران المجسم: مسار مستمر لنقاط التثبيت حول محور، 720 إطاراً */
let worst = 0, prev = null;
for (let f = 0; f < 720; f++) {
  const a = f / 720 * Math.PI * 2;
  const pts = bact.map((p, i) => { const dx = p.x - 410, dz = (i - 3.5) * 14; return { id: p.id, w: 90 + i * 7, h: 24, x: 410 + dx * Math.cos(a) - dz * Math.sin(a), y: p.y + 8 * Math.sin(a + i) }; });
  const r = L.layout(pts, { box, area, pad: 22, gap: 6, prevSplit: prev });
  prev = r.split; worst = Math.max(worst, L.countCrossings(L.leaders(r)));
}
check('rotation sweep (720 frames): zero crossings', worst === 0, 'worst=' + worst);

/* 4) عشوائي: 5000 حالة من 2 إلى 16 تسمية */
let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
let bad = 0;
for (let t = 0; t < 5000; t++) {
  const n = 2 + Math.floor(rnd() * 15), pts = [];
  for (let i = 0; i < n; i++) pts.push({ id: i, x: box.x0 + rnd() * (box.x1 - box.x0), y: box.y0 + rnd() * (box.y1 - box.y0), w: 60 + rnd() * 120, h: 20 + Math.floor(rnd() * 6) });
  const r = L.layout(pts, { box, area: { x0: 0, y0: 60 + rnd() * 80, x1: 520 + rnd() * 400, y1: 560 + rnd() * 100 }, pad: 16 + rnd() * 10, gap: 4 + rnd() * 4 });
  if (L.countCrossings(L.leaders(r))) bad++;
}
check('random 5000 cases: zero crossings', bad === 0, 'bad=' + bad);

/* 5) عدم تداخل البطاقات داخل العمود (حين يتسع) */
const overlap = r1.items.some((a, i) => r1.items.some((b, j) => j > i && a.side === b.side && Math.abs(a.ly - b.ly) < 24 - 0.01));
check('no label overlap within a column', !overlap);

if (fails) { console.error(fails + ' failed'); process.exit(1); } else console.log('all label-layout checks passed');
