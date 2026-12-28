/* منطق تجربة الدرس 1-2: الخيوط المنزلقة (ص 20–22) ومختبر البيانات 1-1 (ص 24) */
'use strict';
module.exports = (L, check) => {
  const on = { signal: true, atp: true }, off = { signal: false, atp: true }, dead = { signal: false, atp: false }, starved = { signal: true, atp: false };
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  const rest = L.start(), full = L.settle(rest, on);
  check('rest stays at rest without a signal', L.phase(L.settle(rest, off), off) === 'rest' && L.settle(rest, off).c === 0);
  check('signal + ATP gives a full contraction', full.c === 1 && full.ca === 1 && L.phase(full, on) === 'contracted');
  check('signal without ATP binds the filaments but nothing slides', (s => s.c === 0 && L.bound(s) && L.phase(s, starved) === 'blocked')(L.settle(rest, starved)));
  check('no signal and no ATP from rest: nothing happens', (s => s.c === 0 && s.ca === 0 && L.phase(s, dead) === 'noAtp')(L.settle(rest, dead)));
  check('signal off + ATP pumps calcium away and relaxes', (s => s.c === 0 && s.ca === 0 && L.phase(s, off) === 'rest')(L.settle(full, off)));
  check('contracted without ATP stays contracted with calcium inside (rigor)', [dead, starved].every(i => { const s = L.settle(full, i); return s.c === 1 && s.ca === 1 && L.phase(s, i) === 'rigor'; }));
  check('ATP coming back ends rigor', L.settle(L.settle(full, dead), off).c === 0);
  /* تسلسل السبب والنتيجة */
  const seq = (s, i) => { const out = []; for (let n = 0; n < 400; n++) { s = L.step(s, i, 0.02); const p = L.phase(s, i); if (out[out.length - 1] !== p) out.push(p); } return out.join('>'); };
  check('order: calcium, then sliding, then full contraction', seq(rest, on) === 'releasing>contracting>contracted', seq(rest, on));
  check('order: pump, then relaxing, then rest', /^pumping>relaxing>(pumping>)?rest$/.test(seq(full, off)), seq(full, off));
  let s = rest, ok = true; for (let n = 0; n < 200; n++) { const a = L.step(s, on, 0.02); if (a.c > s.c && !L.bound(a)) ok = false; s = a; }
  check('filaments never slide inward before calcium binds them', ok);
  let q = rest; const seed = [on, starved, off, dead, on, off, starved, on, dead]; ok = true;
  for (let n = 0; n < 2000; n++) { q = L.step(q, seed[Math.floor(n / 37) % seed.length], 0.05); if (!(q.c >= 0 && q.c <= 1 && q.ca >= 0 && q.ca <= 1)) ok = false; }
  check('state stays inside 0..1 under any switching', ok);
  check('every reachable phase is reported for every input', [on, off, dead, starved].every(i => [0, 0.3, 0.6, 1].every(ca => [0, 0.5, 1].every(c => typeof L.phase({ ca, c }, i) === 'string'))));
  /* الخيوط */
  const G = Array.from({ length: 21 }, (_, i) => L.geometry(i / 20));
  check('actin and myosin keep their length', G.every(g => near(g.actin, L.LEN.actin) && g.myosin === L.LEN.myosin));
  check('the sarcomere shortens and the overlap grows', G.every((g, i) => !i || (g.z < G[i - 1].z && g.overlap > G[i - 1].overlap)));
  check('actin never crosses the M line and Z never reaches myosin', G.every(g => g.tip >= 0 && g.z > g.myosin));
  /* المهمات */
  let d = L.missions({}, rest, off); check('nothing is achieved at the start, relaxed muscle included', !d.contract && !d.relax && !d.rigor);
  d = L.missions(d, full, on); check('mission 1: full contraction', d.contract && !d.relax);
  d = L.missions(d, L.settle(full, off), off); check('mission 2: relaxing counts after a contraction', d.relax && !d.rigor);
  check('rigor needs the signal gone', !L.missions(d, full, starved).rigor && L.missions(d, full, dead).rigor);
  check('missions stay achieved', (e => e.contract && e.relax && e.rigor)(L.missions({ contract: true, relax: true, rigor: true }, rest, off)));
  /* بيانات الكتاب */
  check('table 1-1 matches the book', L.MUSCLES.map(m => m.slow).join() === '87,67,52,35,15');
  check('majority: three slow, two fast', L.MUSCLES.map(m => L.dominant(m.slow)).join() === 'slow,slow,slow,fast,fast' && L.dominant(50) === 'even');
  check('each drawn sample holds exactly the book ratio in 100 fibres', L.MUSCLES.every((m, i) => (t => t.length === 100 && t.filter(x => x === 'slow').length === m.slow)(L.fibreTypes(m.slow, i + 1))) && [0, 100].every(v => L.fibreTypes(v, 3).filter(x => x === 'slow').length === v));
  check('samples are repeatable', L.fibreTypes(52, 9).join() === L.fibreTypes(52, 9).join() && L.fibreTypes(52, 9).join() !== L.fibreTypes(52, 10).join());
  [[320, 190], [400, 190], [900, 190]].forEach(z => {
    const c = L.fibreCells(z[0], z[1], 5), A = c.reduce((a, x) => a + x.area, 0);
    check('100 fibres tile ' + z.join('×') + ' without gaps', c.length === 100 && Math.abs(A / (z[0] * z[1]) - 1) < 1e-6 && c.every(x => x.poly.length >= 3 && x.area > A / 400 && x.x > 0 && x.x < z[0] && x.y > 0 && x.y < z[1]), A);
  });
  check('estimates are judged with direction', L.judge(87, 87).kind === 'hit' && L.judge(92, 87).kind === 'hit' && L.judge(93, 87).kind === 'near' && L.judge(40, 87).kind === 'far' && L.judge(40, 87).dir === 'low' && L.judge(60, 15).dir === 'high' && L.judge(15, 15).dir === 'same');
  check('one supported hypothesis, each choice explained with its page', L.HYPOTHESES.filter(h => h.ok).length === 1 && L.HYPOTHESES.every(h => /\(ص \d+/.test(h.why)));
};
