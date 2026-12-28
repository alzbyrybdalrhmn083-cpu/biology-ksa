/* منطق تجارب الفصل 4: رحلة اللقمة (ص 94–100)، الإنزيمات وpH (ص 96–97)، طاقة العينة (ص 101)، الهرم (ص 104)، التغذية الراجعة (ص 111–116) */
'use strict';
module.exports = (L, check) => {
  /* ---------- رحلة اللقمة ---------- */
  const NEED = { mouth: 'amylase', esophagus: 'peristalsis', stomach: 'pepsin', small: 'pancreas', large: 'water' };
  check('stations follow the book order and table 4-1 times', L.STATIONS.map(s => s.id).join() === Object.keys(NEED).join() && L.STATIONS.map(s => s.stay).join('|') === '5-30 ثانية|10 ثوان|2-24 ساعة|3-4 ساعات|18-48 ساعة');
  let n = 0; L.STATIONS.forEach((s, i) => L.TOOLS.forEach(t => { n++; const r = L.useTool(i, t.id); check(s.id + ' + ' + t.id, r.ok === (NEED[s.id] === t.id) && r.text.length > 25 && r.ok === /\(ص\s\d/.test(r.text)); }));
  check('25 station and tool pairs tested, each station has exactly one tool', n === 25 && new Set(L.STATIONS.map(s => s.need)).size === 5);
  check('a tool of an earlier station names that station', /الفم/.test(L.useTool(2, 'amylase').text) && !/الفم/.test(L.useTool(0, 'pepsin').text));
  const D = []; for (let st = 0; st < 5; st++) for (let k = 0; k <= 20; k++) D.push(Object.assign({ st: st, k: k / 20 }, L.digestion(st, k / 20)));
  check('digestion never runs backwards and stays in 0..1', ['starch', 'protein', 'fat', 'absorbed', 'water'].every(q => D.every((d, i) => d[q] >= 0 && d[q] <= 1 + 1e-9 && (!i || d[q] >= D[i - 1][q] - 1e-9))));
  check('starch starts in the mouth, protein only in the stomach, fat only in the small intestine', L.digestion(0, 1).starch > 0 && L.digestion(1, 1).protein === 0 && L.digestion(2, 1).protein > 0 && L.digestion(2, 1).fat === 0 && L.digestion(3, 0.3).fat > 0);
  check('the esophagus digests nothing chemically', JSON.stringify(L.digestion(1, 0)) === JSON.stringify(L.digestion(1, 1)));
  check('digestion is complete before absorption starts', D.every(d => !(d.absorbed > 0) || Math.min(d.starch, d.protein, d.fat) > 0.99));
  check('all is digested and absorbed after the small intestine, then water leaves', (d => ['starch', 'protein', 'fat', 'absorbed'].every(q => Math.abs(d[q] - 1) < 1e-9) && d.water === 0)(L.digestion(4, 0)) && L.digestion(4, 1).water === 1);
  check('end products as in the book', L.foodState('starch', 1) === 'سكريات بسيطة' && L.foodState('protein', 1) === 'أحماض أمينية' && L.foodState('fat', 1) === 'حموض دهنية وجليسرول' && L.foodState('fat', 0) === 'لم يبدأ هضمه');
  let ok = true; for (let m = 3; m < 12; m++) for (let s = 1; s < 9; s++) { const r = L.bondRank(m, s); if (r.slice().sort((a, b) => a - b).join() !== Array.from({ length: m - 1 }, (_, i) => i).join()) ok = false; for (let p = 0; p <= 1.0001; p += 0.1) if (r.filter((_, b) => L.bondCut(r, b, p)).length !== L.cuts(m, p)) ok = false; }
  check('a chain loses its bonds one by one, none at 0 and all at 1', ok && L.cuts(8, 0) === 0 && L.cuts(8, 1) === 7 && L.cuts(8, 0.5) === 3);

  /* ---------- الرقم الهيدروجيني ---------- */
  const PH = Array.from({ length: 17 }, (_, i) => 1 + i / 2);
  check('book values: stomach 2, intestine above 7', L.PH.stomach === 2 && L.PH.gut === 7);
  check('pepsin works at 2, stops when the acid is gone', L.actZone(L.activity('pepsin', 2)) === 'on' && PH.filter(p => p >= 5.5).every(p => L.actZone(L.activity('pepsin', p)) === 'off'));
  check('intestinal enzymes work above 7 and stop in the acid of the stomach', PH.filter(p => p > 7).every(p => L.actZone(L.activity('gut', p)) === 'on') && PH.filter(p => p <= 5).every(p => L.actZone(L.activity('gut', p)) === 'off'));
  check('activity: pepsin only falls with pH, intestinal enzymes only rise', PH.every((p, i) => !i || (L.activity('pepsin', p) <= L.activity('pepsin', PH[i - 1]) && L.activity('gut', p) >= L.activity('gut', PH[i - 1]))));
  check('no pH suits both enzymes', PH.every(p => !(L.actZone(L.activity('pepsin', p)) === 'on' && L.actZone(L.activity('gut', p)) === 'on')));
  const run = (e, ph) => { let p = 0; for (let i = 0; i < 400; i++) p = L.cutStep(p, e, ph, 0.05); return p; };
  check('protein is digested only in the right medium', run('pepsin', 2) === 1 && run('pepsin', 7) === 0 && run('gut', 8) === 1 && run('gut', 2) === 0);
  check('medium names', L.phZone(2) === 'شديد الحموضة' && L.phZone(5) === 'حمضي' && L.phZone(7) === 'متعادل' && /قلوي/.test(L.phZone(8)));
  check('drug question: one right answer, about pepsin, each wrong one with a hint', L.DRUG.filter(o => o.ok).length === 1 && L.DRUG.find(o => o.ok).id === 'pepsin' && L.DRUG.every(o => o.text.length > 25));

  /* ---------- الطاقة ---------- */
  check('4, 4 and 9 per gram', JSON.stringify(L.KCAL) === '{"carb":4,"protein":4,"fat":9}');
  ok = true; for (let c = 0; c <= 20; c += 4) for (let p = 0; p <= 20; p += 5) for (let f = 0; f <= 20; f += 3) { const e = L.energy({ carb: c, protein: p, fat: f }); if (e.sum !== 4 * c + 4 * p + 9 * f || e.mass !== c + p + f || e.by.carb + e.by.protein + e.by.fat !== e.sum) ok = false; }
  check('energy of any sample is the sum of its parts', ok);
  check('equal masses: true only for three equal, nonzero masses', L.equalMass({ carb: 5, protein: 5, fat: 5 }) && !L.equalMass({ carb: 0, protein: 0, fat: 0 }) && !L.equalMass({ carb: 5, protein: 5, fat: 4 }));
  const pairs = []; for (let c = 0; c <= 20; c++) for (let f = 0; f <= 20; f++) if (L.equalEnergy({ carb: c, protein: 0, fat: f })) pairs.push(c + '/' + f);
  check('equal energy inside the sliders: 9 g with 4 g, and 18 g with 8 g', pairs.join() === '9/4,18/8', pairs.join());
  check('fat gives the larger energy at equal mass', [1, 7, 20].every(m => (e => e.by.fat > e.by.carb && e.by.carb === e.by.protein)(L.energy({ carb: m, protein: m, fat: m }))));
  L.SAMPLES.forEach((s, i) => { const q = L.sampleQuiz(s), good = q.filter(o => o.ok); check('meal question ' + (i + 1) + ': one right value, three different options', good.length === 1 && good[0].v === s.carb * 4 + s.protein * 4 + s.fat * 9 && new Set(q.map(o => o.v)).size === 3 && q.every(o => o.text.length > 20)); });

  /* ---------- الهرم الغذائي ---------- */
  const G = Object.fromEntries(L.GROUPS.map(g => [g.id, g])), WANT = { rice: 'grain', pasta: 'grain', peach: 'fruit', chicken: 'meat', greens: 'veg', oil: 'oil', milk: 'milk', yogurt: 'milk' };
  check('six groups, and grains and vegetables wider than meat and oils', L.GROUPS.length === 6 && Math.min(G.grain.wide, G.veg.wide) > Math.max(G.meat.wide, G.oil.wide) && L.GROUPS.filter(g => g.big).map(g => g.id).join() === 'grain,veg');
  check('eight foods in their groups, no group empty', L.FOODS.length === 8 && L.FOODS.every(f => f.group === WANT[f.id]) && L.GROUPS.every(g => L.FOODS.some(f => f.group === g.id)));
  check('48 food and group pairs: right gives a page, wrong gives a hint', L.FOODS.every(f => L.GROUPS.every(g => { const r = L.sortFood(f.id, g.id); return r.ok === (f.group === g.id) && r.ok === /\(ص\s10[2-4]/.test(r.text) && r.text.length > 25; })));

  /* ---------- التغذية الراجعة ---------- */
  check('hormones: which raises and which lowers', JSON.stringify(L.LOOPS) === JSON.stringify({ sugar: { up: 'glucagon', down: 'insulin' }, calcium: { up: 'pth', down: 'ct' }, water: { up: 'moreAdh', down: 'lessAdh' } }));
  const kinds = Object.keys(L.LOOPS);
  check('the needed hormone always opposes the change', kinds.every(k => Array.from({ length: 101 }, (_, i) => i / 100).every(x => { const h = L.needed(k, x), z = L.zone(x); return z === 'ok' ? h === null : L.effect(k, h) === (z === 'high' ? -1 : 1); })));
  check('a hormone of another loop has no effect', L.effect('sugar', 'pth') === 0 && L.effect('water', 'insulin') === 0);
  kinds.forEach(k => [1, -1].forEach(d => {
    const a = L.runBody(L.disturb(L.body(), d), k, 'healthy'), name = k + (d > 0 ? ' high' : ' low');
    check(name + ': the disturbance leaves the range', a.s.ev === 'moved' && L.zone(a.s.x) === (d > 0 ? 'high' : 'low') && a.s.act === null);
    const h = L.needed(k, a.s.x), fix = L.runBody(L.release(a.s, h), k, 'healthy');
    check(name + ': the right hormone returns it to the set point, then stops', fix.s.ev === 'set' && fix.s.x === L.SET && fix.s.act === null && fix.path.every((x, i, p) => !i || (d > 0 ? x <= p[i - 1] : x >= p[i - 1])));
    const wrong = L.runBody(L.release(a.s, L.LOOPS[k][d > 0 ? 'up' : 'down']), k, 'healthy');
    check(name + ': the opposite hormone moves it further away', wrong.s.ev === 'worse' && (d > 0 ? wrong.s.x > a.s.x : wrong.s.x < a.s.x) && wrong.s.x >= 0 && wrong.s.x <= 1);
    check(name + ': it can still be repaired after a mistake', L.runBody(L.release(wrong.s, h), k, 'healthy').s.ev === 'set');
  }));
  check('hormone secretion fades after the set point', (s => { for (let i = 0; i < 60; i++) s = L.bodyStep(s, 'sugar', 'healthy', 1 / 30); return s.h === 0 && s.x === L.SET; })(L.runBody(L.release(L.runBody(L.disturb(L.body(), 1), 'sugar', 'healthy').s, 'insulin'), 'sugar', 'healthy').s));
  /* السكري */
  const high = L.runBody(L.disturb(L.body(), 1), 'sugar', 'healthy').s, low = L.runBody(L.disturb(L.body(), -1), 'sugar', 'healthy').s;
  check('type 1 secretes no insulin, type 2 secretes it without a response', !L.secreted('insulin', 'type1') && L.secreted('insulin', 'type2') && !L.responds('insulin', 'type1') && !L.responds('insulin', 'type2') && L.responds('insulin', 'healthy'));
  ['type1', 'type2'].forEach(w => { const r = L.runBody(L.release(high, 'insulin'), 'sugar', w), g = L.runBody(L.release(low, 'glucagon'), 'sugar', w); check(w + ': glucose stays high, glucagon still works', r.s.ev === 'blocked' && r.s.x === high.x && g.s.ev === 'set'); });
  let hs = L.release(high, 'insulin'), peak = 0; for (let i = 0; i < 60; i++) { hs = L.bodyStep(hs, 'sugar', 'type1', 1 / 30); peak = Math.max(peak, hs.h); } check('type 1: no insulin ever appears in the blood', peak === 0);
  /* تشغيل عشوائي طويل */
  ok = true; kinds.forEach(k => { let s = L.body(); for (let i = 0; i < 4000; i++) { if (i % 97 === 0) s = L.disturb(s, i % 2 ? 1 : -1); if (i % 61 === 0 && s.goal === null) s = L.release(s, L.LOOPS[k][i % 3 ? 'up' : 'down']); s = L.bodyStep(s, k, 'healthy', 0.04); if (!(s.x >= 0 && s.x <= 1 && s.h >= 0 && s.h <= 1)) ok = false; } });
  check('state stays inside 0..1 under any sequence', ok);
};
