/* منطق تجارب الفصل 5: دورة الحيض (ص 134–135) */
'use strict';
module.exports = (L, check) => {
  const days = Array.from({ length: 28 }, (_, i) => i + 1), fine = Array.from({ length: 561 }, (_, i) => 1 + i / 20);
  const lv = (k, d, f) => L.level(k, d, f), peak = k => fine.reduce((b, d) => lv(k, d) > lv(k, b) ? d : b, 1);
  /* الأطوار */
  check('phases: 1–5, 6–14, 15–28 cover every day once', days.every(d => L.phaseOf(d).id === (d <= 5 ? 'flow' : d <= 14 ? 'follicle' : 'luteal')) && L.PHASES.map(p => p.from + '-' + p.to).join() === '1-5,6-14,15-28');
  check('the cycle wraps: day 29 is day 1', L.wrap(29) === 1 && L.wrap(28) === 28 && L.wrap(33) === 5 && L.phaseOf(29).id === 'flow' && L.phaseOf(28.9).id === 'luteal');
  /* المنحنيات */
  const all = L.KEYS.concat('lining');
  check('every level stays inside 0..1', all.every(k => fine.every(d => lv(k, d) >= 0 && lv(k, d) <= 1)));
  check('no jump inside a cycle or between two cycles', all.every(k => Array.from({ length: 1200 }, (_, i) => 1 + i / 20).every(d => Math.abs(lv(k, d + .05) - lv(k, d)) < .07)));
  check('no overshoot between anchor points', all.every(k => L.CURVE[k].slice(1).every((b, i) => { const a = L.CURVE[k][i], lo = Math.min(a[1], b[1]) - 1e-9, hi = Math.max(a[1], b[1]) + 1e-9; for (let t = 0; t < 1; t += .1) { const v = lv(k, a[0] + (b[0] - a[0]) * t); if (v < lo || v > hi) return false; } return true; })));
  check('estrogen is low at the start, then FSH and LH rise', lv('est', 1) < .15 && L.trend('fsh', 2) === 'up' && L.trend('lh', 2.5) === 'up');
  check('estrogen rises through days 6–12 while FSH and LH stay low', [6, 7, 8, 9, 10, 11].every(d => lv('est', d + 1) > lv('est', d)) && [9, 10, 11].every(d => L.word(lv('fsh', d)) === 'منخفض' && L.word(lv('lh', d)) === 'منخفض'));
  check('estrogen peaks near day 12, then LH, then ovulation on day 14', Math.abs(peak('est') - 12) < .3 && peak('lh') > peak('est') && peak('lh') < 14 && L.ovaryState(14) === 'ovulation' && days.filter(d => L.ovaryState(d) === 'ovulation').length === 1);
  check('the LH surge is the only high LH', fine.filter(d => lv('lh', d) > .5).every(d => d > 12 && d < 15) && lv('lh', 13) > 3 * lv('lh', 10));
  check('progesterone is low before ovulation and peaks in the luteal phase', days.slice(0, 13).every(d => lv('prog', d) < .2) && peak('prog') > 18 && peak('prog') < 24);
  check('corpus luteum: much progesterone, little estrogen, FSH and LH low', [17, 18, 19, 20, 21, 22, 23, 24].every(d => lv('prog', d) > 1.5 * lv('est', d) && lv('fsh', d) < .2 && lv('lh', d) < .2));
  check('both ovary hormones fall sharply before the next flow', lv('prog', 28) < .12 && lv('est', 28) < .12 && L.trend('prog', 25) === 'down' && lv('prog', 24) - lv('prog', 27) > .5);
  check('lining: shed on 1–5, rebuilt to day 22, thick until the end', [1, 2, 3, 4].every(d => lv('lining', d + 1) < lv('lining', d)) && days.slice(5, 21).every(d => lv('lining', d + 1) > lv('lining', d)) && lv('lining', 28) > .9 && days.every(d => lv('lining', d) >= lv('lining', 5)));
  check('ovary and lining states follow the phases', days.every(d => (L.liningState(d) === 'shed') === (d <= 5) && (L.liningState(d) === 'build') === (d >= 6 && d <= 14) && (['corpus', 'fade'].includes(L.ovaryState(d))) === (d >= 15) && L.OVARY[L.ovaryState(d)] && L.LINING[L.liningState(d)]));
  /* اتجاه التغذية الراجعة */
  check('feedback: stimulation only on days 12–13', days.filter(d => L.feedbackSign(d) === '+').join() === '12,13');
  check('negative feedback acts only while ovary hormones are present and LH, FSH are not rising', days.filter(d => L.feedbackSign(d) === '-').every(d => Math.max(lv('est', d), lv('prog', d)) > .3 && L.trend('fsh', d) !== 'up' && (d === 11 || L.trend('lh', d) !== 'up')) && L.feedbackSign(10) === '-' && L.feedbackSign(20) === '-');
  check('no feedback mark while the ovary hormones are low', [1, 2, 3, 4, 27, 28].every(d => L.feedbackSign(d) === ''));
  /* النصوص */
  check('each day has a cause sentence, and the turning points name their cause', days.every(d => L.story(d).length > 30) && /LH/.test(L.story(13)) && /الإباضة/.test(L.story(14)) && /سلبية/.test(L.story(10)) && /الجسم الأصفر/.test(L.story(20)));
  check('each stop is reachable and matches the curve', L.STOPS.every(s => days.some(s.at)) && L.STOPS[1].at(13) && days.every(d => lv('lh', d) <= lv('lh', 13)) && days.filter(L.STOPS[3].at).includes(days.reduce((b, d) => lv('prog', d) > lv('prog', b) ? d : b, 1)));
  /* التوقع */
  L.ROUNDS.forEach((r, i) => {
    const o = r.opts[r.ok], n = i + 1, err = x => Math.abs(x.end - Math.max(...[r.hit || r.to].map(d => lv(x.key, d))));
    check('round ' + n + ': the right answer is the one that matches the curve', o.key === r.key && err(o) < .12 && r.opts.every((x, k) => k === r.ok || err(x) > .15), r.opts.map(err).join());
    check('round ' + n + ': wrong answers carry a hint, the right one a page', !o.hint && r.opts.every((x, k) => k === r.ok || x.hint.length > 25) && /\(ص 134\)/.test(r.why));
    check('round ' + n + ': the right guess stays close to the true curve', fine.filter(d => d >= r.from && d <= r.to).every(d => Math.abs(L.guess(r, o, d) - lv(o.key, d)) < .2));
    check('round ' + n + ': the drawn guess starts on the curve and ends at the choice', r.opts.every(x => Math.abs(L.guess(r, x, r.from) - lv(x.key, r.from)) < 1e-9 && Math.abs(L.guess(r, x, r.hit || r.to) - x.end) < 1e-9));
  });
  check('rounds run forward through the cycle', L.ROUNDS.every((r, i, A) => r.from < r.to && (!i || r.from > A[i - 1].to)) && L.ROUNDS[0].from === 1 && L.ROUNDS[4].to === 28);
  let s = L.game(); L.ROUNDS.forEach(r => { s = L.next(L.answer(s, r.ok)); });
  check('all right the first time scores 5', s.i === 5 && s.first === 5);
  s = L.game(); check('no skipping before the right answer', L.next(s) === s && L.next(L.answer(s, 1)).i === 0);
  L.ROUNDS.forEach((r, i) => { if (i % 2) s = L.answer(s, (r.ok + 1) % 3); s = L.next(L.answer(s, r.ok)); });
  check('a round solved after a miss does not count as first try', s.i === 5 && s.first === 3);
  const won = L.answer(L.game(), L.ROUNDS[0].ok); check('a solved round ignores further presses', L.answer(won, 1) === won && L.answer(s, 0) === s);
  /* الإخصاب */
  const late = Array.from({ length: 33 - L.SPLIT }, (_, i) => L.SPLIT + 1 + i);
  check('with and without fertilization are the same until the split', fine.filter(d => d <= L.SPLIT).every(d => all.every(k => lv(k, d, true) === lv(k, d, false))));
  check('fertilization: progesterone stays high, corpus luteum stays, lining is kept', late.every(d => lv('prog', d, true) > .85 && L.ovaryState(d, true) === 'corpus' && L.liningState(d, true) === 'kept' && lv('lining', d, true) > .95 && lv('est', d, true) >= .3));
  check('fertilization: FSH and LH stay low, so no new follicle', late.every(d => lv('fsh', d, true) < .2 && lv('lh', d, true) < .2 && L.feedbackSign(d, true) === '-'));
  check('no fertilization: day 29 starts a new flow', [29, 30, 31, 32, 33].every(d => L.liningState(d, false) === 'shed' && L.phaseOf(d).id === 'flow') && L.dayName(30, false) === 'اليوم 2 من دورة جديدة' && L.dayName(28, false) === 'اليوم 28' && !/دورة/.test(L.dayName(30, true)));
  check('the two stories differ only after the split', [15, 20].every(d => L.fertStory(d, true) === L.fertStory(d, false)) && [23, 27, 30].every(d => L.fertStory(d, true) !== L.fertStory(d, false)));
};
