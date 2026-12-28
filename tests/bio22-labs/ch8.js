/* منطق تجارب الفصل 8: مربع بانيت لصفة ولصفتين (ص 211–215)، والعبور ووحدة الخريطة وترتيب الجينات (ص 217–218) */
'use strict';
module.exports = (L, check) => {
  const s = (o) => JSON.stringify(o), rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  /* ---------- الأمشاج ---------- */
  check('gametes carry one allele of each pair', L.gametes('Yy').join() === 'Y,y' && L.kinds('YY').join() === 'Y' && L.kinds('yy').join() === 'y');
  check('YyRr gives the four gametes of figure 8-10, equally likely', L.gametes('YyRr').join() === 'YR,Yr,yR,yr' && L.kinds('YyRr').length === 4);
  check('homozygous pairs reduce the gamete kinds', L.kinds('YYRr').join() === 'YR,Yr' && L.kinds('YYRR').join() === 'YR' && L.kinds('yyrr').join() === 'yr');
  check('a child writes the dominant allele first, whichever parent gave it', L.child('y', 'Y') === 'Yy' && L.child('Y', 'y') === 'Yy' && L.child('yR', 'Yr') === 'YyRr' && L.child('yr', 'yr') === 'yyrr');
  check('dominant shows with one copy, recessive only with two', L.pheno('Yy') === L.pheno('YY') && L.pheno('Yy') === 'أصفر' && L.pheno('yy') === 'أخضر' && L.pheno('yyRr') === 'أخضر مستدير' && L.pheno('Yyrr') === 'أصفر مجعد');

  /* ---------- النسب ---------- */
  const one = L.flat(L.square('Yy', 'Yy')), two = L.flat(L.square('YyRr', 'YyRr')), t1 = L.tally(one), t2 = L.tally(two), p2 = L.tally(two, L.pheno);
  check('Yy × Yy: genotypes 1:2:1 and phenotypes 3:1', t1.YY === 1 && t1.Yy === 2 && t1.yy === 1 && s(L.expected('Yy', 'Yy')) === '[0.75,0.25]');
  check('YYRR × yyrr: every F1 seed is YyRr', L.flat(L.square('YYRR', 'yyrr')).every(x => x === 'YyRr'));
  check('YyRr selfed: nine genotypes, those listed on page 213', Object.keys(t2).sort().join() === 'YYRR,YYRr,YYrr,YyRR,YyRr,Yyrr,yyRR,yyRr,yyrr' && t2.YyRr === 4 && t2.YYRR === 1 && t2.yyrr === 1 && t2.YYRr === 2);
  check('YyRr selfed: phenotypes 9:3:3:1 in the listed order', two.length === 16 && L.phenoKinds(2).map(k => p2[k]).join() === '9,3,3,1' && L.COUNTS.join() === '9,3,3,1');
  check('expected shares always add up to 1', ['YY', 'Yy', 'yy'].every(a => ['YY', 'Yy', 'yy'].every(b => Math.abs(L.expected(a, b).reduce((x, y) => x + y) - 1) < 1e-9)));
  check('swapping the parents never changes the expected shares', ['YYRr', 'YyRr', 'yyRr', 'Yyrr'].every(a => ['YYRr', 'YyRr', 'yyRr', 'Yyrr'].every(b => s(L.expected(a, b)) === s(L.expected(b, a)))));
  check('each guided cross states its true ratio', L.CROSSES.every(c => c.ratio === L.ratioOf(c.f, c.m)) && L.CROSSES.map(c => c.ratio).join() === 'all,3,1' && L.CROSSES.every(c => c.label === c.f + ' × ' + c.m));
  check('one right ratio per cross; the others get a counting hint', L.CROSSES.every(c => L.RATIOS.filter(r => L.ratioPick(c, r.value).ok).length === 1 && L.RATIOS.every(r => L.ratioPick(c, r.value).ok || /مربع/.test(L.ratioPick(c, r.value).text))));

  /* ---------- خطوات البناء ---------- */
  check('a gamete with a full pair is refused with the segregation law', !L.gametePick('Yy', [], 'Yy').ok && /211/.test(L.gametePick('Yy', [], 'Yy').text));
  check('a parent cannot give an allele it lacks', !L.gametePick('YY', [], 'y').ok && !L.gametePick('yy', ['y'], 'Y').ok);
  check('the second gamete gets the allele that is left', L.gametePick('Yy', ['Y'], 'y').ok && !L.gametePick('Yy', ['Y'], 'Y').ok && L.gametePick('Yy', ['y'], 'Y').ok && L.gametePick('YY', ['Y'], 'Y').ok);
  check('no cross can get stuck while building gametes', L.CROSSES.every(c => [c.f, c.m].every(p => ['Y', 'y'].some(a => L.gametePick(p, [], a).ok) && ['Y', 'y'].filter(a => L.gametePick(p, [], a).ok).every(a => ['Y', 'y'].some(b => L.gametePick(p, [a], b).ok)))));
  check('a square accepts only the union of its two gametes', ['Y', 'y'].every(c => ['Y', 'y'].every(r => ['YY', 'Yy', 'yy'].filter(v => L.cellPick(c, r, v).ok).join() === L.child(c, r))));
  const G = L.gametes('YyRr'); let bad = [];
  G.forEach(c => G.forEach(r => { const o = L.options(c, r); if (o.length !== 4 || new Set(o).size !== 4 || o.filter(v => L.cellPick(c, r, v).ok).length !== 1) bad.push(c + r); o.forEach(v => { const a = L.cellPick(c, r, v); if (!a.ok) { if (a.text.includes(L.child(c, r))) bad.push('leak ' + c + r); const i = [0, 1].find(k => v.slice(2 * k, 2 * k + 2) !== L.child(c, r).slice(2 * k, 2 * k + 2)); if (!a.text.includes(i ? 'شكل البذرة' : 'لون البذرة')) bad.push('trait ' + c + r + v); } }); }));
  check('16 dihybrid squares: four distinct options, one right, hints name the wrong trait and not the answer', !bad.length, bad.join());
  check('the four squares to fill cover all four phenotypes or gametes', new Set(L.PROBES.map(p => p.c)).size === 4 && L.PROBES.every(p => p.c < 4 && p.r < 4) && new Set(L.PROBES.map(p => p.c + '-' + p.r)).size === 4);
  check('building a gamete: one colour allele and one shape allele, any order', L.buildPick([], ['Y']).wait && L.buildPick([], ['r', 'Y']).gamete === 'Yr' && L.buildPick([], ['y', 'R']).gamete === 'yR');
  check('two alleles of one trait and repeated gametes are refused with a reason', !L.buildPick([], ['Y', 'y']).ok && !L.buildPick([], ['R', 'r']).ok && !L.buildPick(['Yr'], ['Y', 'r']).ok && /Yr/.test(L.buildPick(['Yr'], ['Y', 'r']).text));
  check('counting: only 9, 3, 3, 1 pass', L.COUNTS.every((n, i) => [1, 3, 9, 12].filter(v => L.countPick(i, v).ok).join() === String(n)));

  /* ---------- الأبناء العشوائيون ---------- */
  const count = (f, m, n, seed) => { const e = L.expected(f, m), c = e.map(() => 0); L.breed(f, m, n, rng(seed)).forEach(i => c[i]++); return c; };
  check('breeding returns one valid phenotype per offspring', L.breed('YyRr', 'YyRr', 500, rng(3)).length === 500 && L.breed('YyRr', 'YyRr', 500, rng(3)).every(i => i >= 0 && i < 4));
  check('YY × yy never gives a green seed', count('YY', 'yy', 2000, 5)[1] === 0);
  check('20000 offspring come within 1.5 points of the square', [['Yy', 'Yy'], ['Yy', 'yy'], ['YyRr', 'YyRr']].every((x, i) => L.gap(count(x[0], x[1], 20000, 11 + i), L.expected(x[0], x[1])) < 1.5));
  const avg = n => { let a = 0; for (let k = 0; k < 200; k++) a += L.gap(count('Yy', 'Yy', n, 100 + k), [0.75, 0.25]); return a / 200; };
  check('the gap shrinks as the number of offspring grows', avg(10) > 2 * avg(100) && avg(100) > 2 * avg(1000), [avg(10), avg(100), avg(1000)].join());
  let near = 0; for (let k = 0; k < 300; k++) if (L.gap(count('YyRr', 'YyRr', L.ENOUGH, 900 + k), L.expected('YyRr', 'YyRr')) < 5) near++;
  check('at the target number of offspring almost every run looks close', near > 270, near);
  check('the reading matches the sample size', L.readOut([0, 0], [0.75, 0.25]) === '' && /صغير/.test(L.readOut([6, 4], [0.75, 0.25])) && /215/.test(L.readOut([300, 100], [0.75, 0.25])) && /Yy/.test(L.readOut([5, 0], [1, 0])));
  check('Mendel\'s own counts (p. 209) read as close to 3:1', L.gap([6022, 2001], [0.75, 0.25]) < 0.2);

  /* ---------- العبور ووحدة الخريطة ---------- */
  check('a crossover between the genes makes two new gametes out of four', L.meiosis(10, L.GA + 5).filter(L.isNew).sort().join() === 'Ab,aB' && L.meiosis(10, L.GA + 5).length === 4);
  check('a crossover outside the genes changes neither allele pair', L.meiosis(10, L.GA + 11).every(g => !L.isNew(g)) && L.meiosis(10, L.GA - 1).every(g => !L.isNew(g)));
  check('every gamete set holds two copies of each allele', [2, 12, 25, 45].every(x => { const j = L.meiosis(20, x).join(''); return ['A', 'a', 'B', 'b'].every(c => j.split(c).length === 3); }));
  check('one map unit = 1% new gametes, for every slider distance', [2, 5, 12, 18, 25, 34, 40].every((d, i) => Math.abs(L.percent(L.runMeioses(d, 60000, rng(40 + i))) - d) < 0.7));
  check('the longest slider distance still fits on the chromosome', L.GA + 40 < L.LEN);
  check('the count of gametes and the percent agree', (r => r.gametes === 400 && r.fresh % 2 === 0 && L.percent(r) === r.fresh / 4)(L.runMeioses(20, 100, rng(8))) && L.percent({ gametes: 0, fresh: 0 }) === 0);
  const R = (c, f) => ({ cells: c, gametes: 4 * c, fresh: f });
  check('goals need enough data and the right side of the scale, in any order', L.achieved([0, 0, 0], 3, R(100, 12)) === 0 && L.achieved([0, 0, 0], 3, R(99, 0)) === undefined && L.achieved([0, 0, 0], 30, R(100, 120)) === 1 && L.achieved([0, 1, 0], 30, R(100, 120)) === undefined && L.achieved([0, 0, 0], 15, R(100, 60)) === undefined);
  check('the nudge says which way to move B', /قرب/.test(L.nudge(0, 12, R(100, 48))) && /أبعد/.test(L.nudge(1, 12, R(100, 48))) && L.nudge(2, 12, R(100, 48)) === '');
  check('the hidden distance needs data, then accepts the measured percent', !L.estimate(L.HIDDEN, R(100, 72)).ok && L.estimate(L.HIDDEN, R(200, 144)).ok && L.estimate(16, R(200, 128)).ok && !L.estimate(30, R(200, 144)).ok && /أقل/.test(L.estimate(30, R(200, 144)).text) && /أكثر/.test(L.estimate(5, R(200, 144)).text));

  /* ---------- رسم الخريطة ---------- */
  const span = []; for (let v = -L.SPAN; v <= L.SPAN; v++) span.push(v);
  check('levels: 3, 4 and 4 genes, all inside the ruler', L.LEVELS.map(l => Object.keys(l.pos).length).join() === '3,4,4' && L.LEVELS.every(l => Object.values(l.pos).every(v => Math.abs(v) <= L.SPAN) && l.pos.A === 0));
  check('every pair is listed once with its whole-number percent', L.LEVELS.every(l => { const n = Object.keys(l.pos).length, p = L.pairsOf(l); return p.length === n * (n - 1) / 2 && p.every(q => q.rate === null ? q.key === l.ask : Number.isInteger(q.rate) && q.rate > 0); }));
  check('orders to find: A C B, then C A B D, then B A D C', L.LEVELS.map(l => L.order(l.pos).replace(/\u00a0/g, ' ')).join('|') === 'A C B|C A B D|B A D C');
  /* كل الحلول الممكنة بالقوة الغاشمة: الخريطة وصورتها المعكوسة فقط */
  const solve = l => { const g = Object.keys(l.pos).slice(1), out = [], go = (i, put) => { if (i === g.length) { if (L.checkMap(l, put).ok) out.push(Object.assign({}, put)); return; } const d = L.pairsOf(l).find(q => q.key === 'A-' + g[i]).rate; [d, -d].forEach(v => { put[g[i]] = v; go(i + 1, put); }); }; go(0, { A: 0 }); return out; };
  check('each data set has one map (and its mirror image)', L.LEVELS.every(l => { const o = solve(l); return o.length === 2 && L.order(o[0]) === L.order(o[1]) && L.order(o[0]) === L.order(l.pos); }));
  check('three genes, whole ruler searched: no other solution', (() => { let n = 0; span.forEach(b => span.forEach(c => { if (L.checkMap(L.LEVELS[0], { A: 0, B: b, C: c }).ok) n++; })); return n === 2; })());
  check('an unplaced gene is asked for first', /ضع الجين C/.test(L.checkMap(L.LEVELS[0], { A: 0, B: 9, C: null }).text));
  check('a wrong distance names the pair and the direction', (a => !a.ok && a.pair === 'A-B' && /باعد/.test(a.text))(L.checkMap(L.LEVELS[0], { A: 0, B: 3, C: 4 })) && /قرب/.test(L.checkMap(L.LEVELS[0], { A: 0, B: 12, C: 4 }).text));
  check('right distances from A on the wrong side point to the second position', (a => !a.ok && a.side && a.pair === 'B-C' && /يمين A أو عن يساره/.test(a.text))(L.checkMap(L.LEVELS[0], { A: 0, B: 9, C: -4 })));
  check('the unmeasured pair is read from the map, not given', L.pairsOf(L.LEVELS[2]).filter(q => q.rate === null).map(q => q.key).join() === 'B-D' && L.LEVELS[2].opts.filter(v => L.askPick(L.LEVELS[2], v).ok).join() === '7');
  check('without the pair C-D the third map would stay ambiguous', (() => { const l = L.LEVELS[2], put = { A: 0, B: -3, C: 10, D: -4 }; return !L.checkMap(l, put).ok && L.checkMap(l, put).pair === 'C-D' && L.dist(put, 'B-D') === 1; })());
};
