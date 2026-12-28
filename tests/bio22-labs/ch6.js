/* منطق تجارب الفصل 6: ترتيب الاستجابة المتخصصة (ص 157–159)، تعطيل خلية (ص 157–162)، الأولية والثانوية (ص 159–161) */
'use strict';
module.exports = (L, check) => {
  const ids = L.CELLS.map(c => c.id);
  /* ---------- الترتيب ---------- */
  check('order follows figure 6-4: macrophage, helper T, B, cytotoxic T, memory', L.STAGES.map(s => s.need).join('>') === 'macro>helper>b>killer>memory');
  let right = 0, hints = [], bad = []; L.STAGES.forEach((s, i) => ids.forEach(id => { const r = L.pick(i, id); if (r.ok) { right++; if (id !== s.need || r.end !== (i === 4) || !/\(ص 15[789]/.test(r.text)) bad.push(i + id); } else { if (!r.text || r.text.length < 25 || /^خطأ/.test(r.text)) bad.push(i + id); hints.push(i + r.text); } }));
  check('one right cell per stage, each with a page; 20 wrong picks, each with a biology hint', right === 5 && hints.length === 20 && !bad.length, bad.join());
  check('hints never name the right cell', L.STAGES.every(s => { const n = L.CELLS.find(c => c.id === s.need).label; return Object.values(s.hint).every(h => !h.includes(n)); }));
  check('no hint is offered for the right cell', L.STAGES.every(s => !(s.need in s.hint) && Object.keys(s.hint).length === 4));

  /* ---------- تعطيل خلية ---------- */
  const on = r => Object.keys(r).filter(k => r[k]).sort().join();
  check('all cells present: everything works', on(L.respond('none')) === 'anti,helper,kill,memB,memT,memory,shown');
  check('no macrophage: nothing is presented, nothing follows', on(L.respond('macro')) === '');
  check('no helper: antigen is shown but both arms and memory stop', on(L.respond('helper')) === 'shown');
  check('no B cell: killing goes on, no antibodies, only T memory', on(L.respond('b')) === 'helper,kill,memT,memory,shown');
  check('no cytotoxic T: antibodies go on, only B memory', on(L.respond('killer')) === 'anti,helper,memB,memory,shown');
  check('each case has exactly one solution', L.CASES.every((c, i) => ['none', 'macro', 'helper', 'b', 'killer'].filter(o => L.solves(i, o)).join() === c.off));
  check('each case explains itself with a page, and HIV belongs to the helper', L.CASES.every(c => /\(ص 1(5[789]|6[12])/.test(c.why)) && L.CASES.filter(c => /HIV/.test(c.why)).map(c => c.off).join() === 'helper');

  /* ---------- الأولية والثانوية ---------- */
  const W = Array.from({ length: 601 }, (_, i) => i / 50), lv = (a, b) => W.map(w => L.level(a, b, w));
  const peak = f => { let m = 0, at = 0; W.forEach(d => { const v = f(d); if (v > m) { m = v; at = d; } }); return { m, at }; }, p = peak(L.primary), s = peak(L.secondary), start = f => W.find(d => f(d) > 0.02), longer = f => W.filter(d => d <= 6 && f(d) > 0.15).length;
  check('secondary starts sooner and peaks sooner', start(L.secondary) < start(L.primary) && s.at < p.at, JSON.stringify([p, s]));
  check('secondary is larger', s.m > 2 * p.m);
  check('secondary lasts longer', longer(L.secondary) > 1.5 * longer(L.primary));
  check('memory after infection and vaccine, none after ready antibodies', L.hasMemory('inf') && L.hasMemory('vac') && !L.hasMemory('ready'));
  const kinds = {}; L.FIRST.forEach(a => L.NEXT.forEach(b => { kinds[a.value + '>' + b.value] = L.kindOf(a.value, b.value); }));
  check('only the same antigen after infection or vaccine is secondary', JSON.stringify(kinds) === JSON.stringify({ 'inf>x': 'secondary', 'inf>y': 'primary', 'vac>x': 'secondary', 'vac>y': 'primary', 'ready>x': 'primary', 'ready>y': 'primary' }));
  let off = []; L.FIRST.forEach(a => L.NEXT.forEach(b => {
    const v = lv(a.value, b.value), k = a.value + '>' + b.value; if (!v.every(q => q.x >= 0 && q.x <= 1 && q.y >= 0 && q.y <= 1)) off.push(k + ' range');
    if (v.some((q, i) => i && a.value !== 'ready' && Math.abs(q.x - v[i - 1].x) > 0.08)) off.push(k + ' jump');
    if (b.value === 'x' ? v.some(q => q.y) : v.some((q, i) => W[i] <= 6 && q.y) || !v.some(q => q.y > 0.2)) off.push(k + ' y');
    const top = Math.max(...v.filter((_, i) => W[i] > 6).map(q => q.x + q.y)), first = Math.max(...v.filter((_, i) => W[i] <= 6).map(q => q.x)); if ((top > 1.5 * first) !== (L.kindOf(a.value, b.value) === 'secondary')) off.push(k + ' height ' + top + '/' + first);
  }));
  check('all six runs: bounded, continuous, the second peak towers only in a secondary response', !off.length, off.join());
  check('transferred antibodies protect at once and only fade until the second exposure', L.level('ready', 'x', 0).x > 0.3 && L.level('ready', 'x', 6).x < 0.01 && W.filter(w => w < 6).every((w, i, A) => !i || L.level('ready', 'x', w).x <= L.level('ready', 'x', A[i - 1]).x));
  check('infection and vaccine give the same antibody curve', W.every(w => L.level('inf', 'x', w).x === L.level('vac', 'x', w).x));
  check('memory builds up and stays', L.memoryAt('inf', 0) === 0 && L.memoryAt('inf', 6) === 1 && L.memoryAt('vac', 12) === 1 && L.memoryAt('ready', 12) === 0);
  check('four runs to complete, each labelled and reachable', L.RUNS.every(r => L.RUN_LABEL[r] && L.FIRST.some(a => L.NEXT.some(b => L.runKey(a.value, b.value) === r))) && L.runKey('vac', 'y') === 'vac>y');
  check('each explanation has its page and names the right kind', L.FIRST.every(a => L.NEXT.every(b => { const e = L.explain(a.value, b.value); return /\(ص 1(59|60|61)\)/.test(e) && (L.kindOf(a.value, b.value) === 'secondary') === /ثانوية/.test(e); })));
};
