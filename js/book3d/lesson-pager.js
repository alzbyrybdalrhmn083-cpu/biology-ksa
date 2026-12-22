/* ==========================================================================
   biology-ksa — js/book3d/lesson-pager.js
   تقسيم كتل الدرس (blocks) إلى صفحات كتاب بالقياس الفعلي على Canvas بمقاس الصفحة والخط الحقيقيين.

   تخطيط واحد مشترك لكل الأجهزة: المقاسات كلها نسب من ارتفاع الصفحة (design)، فالصفحة تُقسم مرة واحدة
   بوحدات الصفحة (1024×1320) وتُرسم بأي دقة خامة، فيبقى عدد الصفحات وأرقامها متطابقاً في الهاتف والحاسوب.
   حجم المتن مشتق من حد القراءة الأدنى على هاتف بعرض 360px (انظر docs/bio21-content-schema.md).

   القواعد:
   - القطع بين الوحدات فقط (سطر/نقطة/بطاقة/صف جدول)، ولا يُقطع سطر أو نقطة أو بطاقة تعريف أبداً.
   - العنوان يبقى مع أول ما يليه. الجدول الطويل يُقسم بين الصفوف ويتكرر صف الترويسة.
   - بلا تباعد أحرف ولا كشيدة: محاذاة إلى بداية السطر (اليمين).
   - الكلمات الإنجليزية والأسماء العلمية والأرقام ذات الوحدات تُرسم مقاطع معزولة (FSI…PDI).
   الواجهة: window.BioLessonPager (وتُصدَّر لـ Node في الاختبارات)
   ========================================================================== */
(function (root) {
  'use strict';

  const FSI = '\u2068', PDI = '\u2069', NBSP = '\u00a0';
  const AR = /[؀-ۿ]/;
  const r = Math.round;

  /* ------------------------------ النص ------------------------------ */

  const core = w => w.replace(/^[(«"]+|[،؛:.,)»"]+$/g, '');
  function isLatinWord(w) { const c = core(w); return /[A-Za-z]/.test(c) && !AR.test(c); }
  function isNumWord(w) { return /^[(]?[\d.,]+(?:[–-][\d.,]+)?[)]?$/.test(w); }

  /* يحوّل النص إلى «رموز» لا يُقطع السطر داخلها: كل كلمة عربية رمز، وكل مقطع لاتيني متصل
     (مع الأرقام والوحدات الملاصقة له) رمز واحد معزول اتجاهياً، والمسافات داخله غير قابلة للقطع */
  function tokens(text) {
    const words = String(text == null ? '' : text).replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    const out = [];
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const latin = isLatinWord(w), dashNum = /^[\d.,]+[–][\d.,]+$/.test(w);
      const numThenLatin = isNumWord(w) && i + 1 < words.length && isLatinWord(words[i + 1]);
      if (!latin && !dashNum && !numThenLatin) { out.push(w); continue; }
      const run = [w];
      while (i + 1 < words.length && (isLatinWord(words[i + 1]) || (isNumWord(words[i + 1]) && i + 2 < words.length && isLatinWord(words[i + 2])))) run.push(words[++i]);
      let s = run.join(NBSP);
      const lead = (s.match(/^[^A-Za-z0-9]+/) || [''])[0];
      s = s.slice(lead.length);
      const trail = (s.match(/[^A-Za-z0-9°%]+$/) || [''])[0];
      if (trail) s = s.slice(0, s.length - trail.length);
      out.push(lead + FSI + s + PDI + trail);
    }
    return out;
  }
  /* نص سطر واحد جاهز للرسم (للعناوين القصيرة) */
  function isolate(text) { return tokens(text).join(' '); }

  function makeMeasure(ctx) {
    const cache = new Map();
    let font = '';
    return {
      ctx: ctx,
      setFont: function (f) { if (f !== font) { font = f; ctx.font = f; } },
      width: function (s) {
        const k = font + '\u0000' + s;
        let v = cache.get(k);
        if (v === undefined) { v = ctx.measureText(s).width; cache.set(k, v); }
        return v;
      }
    };
  }

  /* التفاف بالرموز (لا قطع داخل كلمة) لنص بخط واحد */
  function wrap(M, font, text, maxW) {
    M.setFont(font);
    const toks = tokens(text), lines = [], sp = M.width(' ');
    let cur = '', cw = 0;
    for (const t of toks) {
      const w = M.width(t);
      if (!cur) { cur = t; cw = w; continue; }
      if (cw + sp + w <= maxW) { cur += ' ' + t; cw += sp + w; }
      else { lines.push(cur); cur = t; cw = w; }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  /* نص «غني»: مقاطع بخطوط وألوان مختلفة في السطر نفسه (مثل: مصطلح عريض ثم تعريفه).
     runs = [{ text, st, col, iso }] → أسطر، كل سطر مقاطع متتالية { s, font, col, w } تُرسم من اليمين */
  function wrapRich(M, runs, maxW) {
    const toks = [];
    runs.forEach(rn => {
      if (rn.text == null || rn.text === '') return;
      const parts = rn.iso ? [isolate(rn.text)] : tokens(rn.text);
      if (rn.suffix) parts[parts.length - 1] += rn.suffix;
      parts.forEach(p => toks.push({ s: p, font: rn.st.font, col: rn.col || 'ink' }));
    });
    const lines = [], lim = maxW - 1;
    let cur = null;
    toks.forEach(t => {
      M.setFont(t.font); const w = M.width(t.s), sp = M.width(' ');
      if (!cur) { cur = { segs: [], w: 0 }; lines.push(cur); }
      if (cur.segs.length && cur.w + sp + w > lim) { cur = { segs: [], w: 0 }; lines.push(cur); }
      const prev = cur.segs[cur.segs.length - 1];
      if (prev && prev.font === t.font && prev.col === t.col) { prev.s += ' ' + t.s; prev.w = M.width(prev.s); }
      else cur.segs.push({ s: t.s, font: t.font, col: t.col, w: w });
      cur.w = lineWidth(M, cur);
    });
    return lines;
  }
  function lineWidth(M, line) {
    let w = 0;
    line.segs.forEach((g, i) => { M.setFont(g.font); w += M.width(g.s) + (i ? M.width(' ') : 0); });
    return w;
  }
  const plain = (text, st, col) => [{ text: text, st: st, col: col || 'ink' }];

  /* ------------------------------ رموز التصميم ------------------------------ */
  /* كل المقاسات نسب من ارتفاع الصفحة (PH). على صفحة 1024×1320: المتن 44 وحدة.
     الصفحة تظهر على هاتف بعرض 360px بعرض ≈ 284px (0.2778px لكل وحدة) وعلى حاسوب 1366px بعرض ≈ 394px (0.384px):
     المتن 44 ← 12.2px هاتف / 16.9px حاسوب، والتسميات 38 ← 10.6px / 14.6px (الحد الأدنى 12 و14 و10.5). */
  const DESIGN = {
    body: 1 / 30,            /* المتن */
    lineHeight: 1.55,        /* ارتفاع سطر المتن (العربية تحتاج مساحة للتشكيل) */
    title: 1.5,              /* عنوان الدرس ≤ 1.6× */
    h1: 1.25,                /* عنوان القسم */
    h2: 1.1,                 /* العنوان الفرعي */
    card: 0.92,              /* نص البطاقات والجداول */
    caption: 0.864,          /* التسميات ووسوم المصدر: 0.8× تنزل عن 10.5px على هاتف 360px، فرُفعت إلى الحد الأدنى */
    cardLineHeight: 1.5,
    marginOuter: 0.052,      /* من عرض الصفحة */
    marginGutter: 0.06,      /* هامش الكعب أوسع قليلاً */
    bandTop: 0.045,          /* شريط الرأس الجاري من ارتفاع الصفحة */
    bandBottom: 0.045,       /* شريط رقم الصفحة */
    gapBlock: 0.3,           /* بالأسطر: بين الكتل ≤ 0.6 */
    gapItem: 0.12,           /* بين النقاط */
    gapAboveH1: 0.5, gapBelowH1: 0.15,
    gapAboveH2: 0.4, gapBelowH2: 0.1,
    padV: 0.22, padH: 0.3,   /* حشو البطاقات والخلايا ≤ 0.5 سطر */
    border: 0.0022,          /* ≈ 1px على الشاشة */
    radius: 0.2              /* بالأسطر */
  };

  function design(PW, PH) {
    const body = r(PH * DESIGN.body), lh = r(body * DESIGN.lineHeight);
    return {
      body: body, lh: lh,
      title: r(body * DESIGN.title), h1: r(body * DESIGN.h1), h2: r(body * DESIGN.h2),
      card: r(body * DESIGN.card), caption: r(body * DESIGN.caption),
      gapBlock: r(lh * DESIGN.gapBlock), gapItem: r(lh * DESIGN.gapItem),
      gapAboveH1: r(lh * DESIGN.gapAboveH1), gapBelowH1: r(lh * DESIGN.gapBelowH1),
      gapAboveH2: r(lh * DESIGN.gapAboveH2), gapBelowH2: r(lh * DESIGN.gapBelowH2),
      padV: r(lh * DESIGN.padV), padH: r(lh * DESIGN.padH),
      border: Math.max(2, r(PH * DESIGN.border)), radius: r(lh * DESIGN.radius),
      bullet: r(body * 0.55), dot: Math.max(4, r(body * 0.12))
    };
  }

  function geometry(PW, PH) {
    const T = design(PW, PH);
    const LEFT = r(PW * DESIGN.marginGutter), RIGHT = PW - r(PW * DESIGN.marginOuter);   /* الصفحة اليمنى: الكعب يساراً */
    const hdrLine = r(PH * DESIGN.bandTop), footY = PH - r(PH * DESIGN.bandBottom);
    return {
      PW: PW, PH: PH, T: T, LEFT: LEFT, RIGHT: RIGHT, CW: RIGHT - LEFT,
      hdrY: r(PH * 0.018), hdrLine: hdrLine,
      TOP: hdrLine + r(T.lh * 0.4),
      BOTTOM: footY - r(T.lh * 0.25),
      footY: footY, footBase: PH - r(PH * 0.022)
    };
  }

  function styles(PW, PH, FONT) {
    const T = design(PW, PH);
    const f = (w, px) => w + ' ' + px + 'px ' + FONT;
    const st = (w, px, lhf) => ({ font: f(w, px), size: px, lh: r(px * lhf) });
    return {
      body: st(500, T.body, DESIGN.lineHeight),
      bodyB: st(700, T.body, DESIGN.lineHeight),
      card: st(500, T.card, DESIGN.cardLineHeight),
      cardB: st(800, T.card, DESIGN.cardLineHeight),
      cap: st(600, T.caption, 1.45),
      capB: st(800, T.caption, 1.45),
      title: st(800, T.title, 1.35),
      h1: st(800, T.h1, 1.35),
      h2: st(800, T.h2, 1.4)
    };
  }

  /* وسم المصدر المختصر: «ص ١٢–١٤» (صفحات الكتاب فقط؛ صفحات المسرد لا تدخل في الوسم).
     glossaryFrom: أول صفحة مسرد في كتاب المقرر (book.glossaryFrom)، والافتراضي 260 */
  function pageTag(pages, digits, glossaryFrom) {
    const end = glossaryFrom || 260;
    const d = digits || (x => String(x));
    const ps = (pages || []).filter(p => p && p < end).sort((a, b) => a - b);
    if (!ps.length) return '';
    return 'ص ' + (ps[0] === ps[ps.length - 1] ? d(ps[0]) : d(ps[0]) + '–' + d(ps[ps.length - 1]));
  }
  function blockPages(b) {
    const out = [];
    const add = p => { if (p) out.push(p); };
    add(b.sourcePage);
    (b.items || []).forEach(i => add(i.sourcePage));
    (b.points || []).forEach(i => add(i.sourcePage));
    return out;
  }

  /* ------------------------------ الوحدات ------------------------------ */
  /* كل كتلة تتحول إلى «وحدات» متتابعة: { kind, h, gap, glue, b (رقم الكتلة), src }
     glue = عدد الوحدات التالية التي يجب أن تبقى معها في الصفحة نفسها */

  function blockUnits(block, b, ctx) {
    const { M, S, G, T, vocab, tags } = ctx;
    const CW = G.CW, t = block.type, src = block.sourcePage;
    const U = [];

    if (t === 'heading') {
      const level = block.level === 1 ? 1 : 2, st = level === 1 ? S.h1 : S.h2;
      const tag = level === 1 ? (tags[b] || '') : '';
      M.setFont(S.cap.font); const tagW = tag ? M.width(tag) + r(T.body * 0.6) : 0;
      const ar = wrap(M, st.font, block.text, CW - tagW);
      let en = [], enInline = false;
      if (block.textEn) {
        M.setFont(S.cap.font); const ew = M.width(isolate(block.textEn));
        M.setFont(st.font); const aw = M.width(ar[ar.length - 1]);
        enInline = ar.length === 1 && aw + r(T.body * 0.5) + ew <= CW - tagW;   /* الإنجليزية في سطر العنوان إن اتسعت، وإلا تبقى في وضع القراءة فقط */
      }
      const rule = level === 1 ? r(T.lh * 0.08) : 0;
      const h = ar.length * st.lh + en.length * S.cap.lh + rule + (level === 1 ? T.gapBelowH1 : T.gapBelowH2);
      U.push({ kind: 'heading', level: level, h: h, gap: level === 1 ? T.gapAboveH1 : T.gapAboveH2, glue: 1, b: b, src: src, ar: ar, en: en, enInline: enInline, textEn: block.textEn || '', st: st, tag: tag, tagW: tagW, rule: rule });
      return U;
    }

    if (t === 'paragraph') {
      const lines = wrapRich(M, plain(block.text, S.body), CW);
      U.push({ kind: 'text', h: lines.length * S.body.lh, gap: T.gapBlock, glue: 0, b: b, src: src, lines: lines, st: S.body, indent: 0 });
      return U;
    }

    if (t === 'bullets') {
      const indent = T.bullet;
      (block.items || []).forEach((it, i) => {
        const runs = [];
        if (it.lead) runs.push({ text: it.lead, st: S.bodyB, col: 'h1' });
        runs.push({ text: it.text, st: S.body, col: 'ink' });
        const lines = wrapRich(M, runs, CW - indent);
        U.push({ kind: 'bullet', h: lines.length * S.body.lh, gap: i ? T.gapItem : T.gapBlock * 0.6, glue: 0, b: b, src: it.sourcePage || src, lines: lines, st: S.body, indent: indent });
      });
      return U;
    }

    if (t === 'definition') {
      const v = vocab[block.term];
      if (!v) return U;
      const bar = r(T.body * 0.1), inner = CW - T.padH * 2 - bar;
      const runs = [{ text: v.term, st: S.cardB, col: 'cardHead', iso: true, suffix: v.termEn ? '' : ':' }];
      if (v.termEn) runs.push({ text: v.termEn, st: S.cap, col: 'en', iso: true, suffix: ':' });
      const lines = wrapRich(M, runs.concat([{ text: v.definition, st: S.card, col: 'ink' }]), inner);
      U.push({ kind: 'def', h: T.padV * 2 + lines.length * S.card.lh, gap: T.gapBlock, glue: 0, b: b, src: src, lines: lines, st: S.card, bar: bar });
      return U;
    }

    if (t === 'example') {
      const bar = r(T.body * 0.1), inner = CW - T.padH * 2 - bar;
      const lines = wrapRich(M, [{ text: 'مثال:', st: S.cardB, col: 'exHead' }, { text: block.text, st: S.card, col: 'ink' }], inner);
      U.push({ kind: 'example', h: T.padV * 2 + lines.length * S.card.lh, gap: T.gapBlock, glue: 0, b: b, src: src, lines: lines, st: S.card, bar: bar });
      return U;
    }

    if (t === 'table') {
      const cols = block.headers.length, cp = T.padH * 0.7, vp = r(T.padV * 0.7), bulletIn = T.bullet * 0.8;
      const minW = new Array(cols).fill(0), want = new Array(cols).fill(0);
      const scan = (row, st) => row.forEach((c, i) => {
        const items = Array.isArray(c) ? c : [c], extra = Array.isArray(c) && c.length > 1 ? bulletIn : 0;
        M.setFont(st.font);
        items.forEach(it => {
          let total = 0;
          tokens(it).forEach(tk => { const w = M.width(tk); minW[i] = Math.max(minW[i], w + extra + cp * 2 + 2); total += w + M.width(' '); });
          want[i] = Math.max(want[i], Math.min(total, CW) + extra + cp * 2);
        });
      });
      scan(block.headers, S.cardB); block.rows.forEach(row => { scan(row.slice(0, 1), S.cardB); scan(row, S.card); });
      /* عرض كل عمود بنسبة طول محتواه، ولا يقل عن أعرض كلمة فيه */
      const wsum = want.reduce((a, v) => a + v, 0) || 1;
      let widths = want.map((v, i) => Math.max(minW[i], v * CW / wsum));
      const over = widths.reduce((a, v) => a + v, 0) - CW;
      if (over > 0) { const slack = widths.map((v, i) => v - minW[i]), ss = slack.reduce((a, v) => a + v, 0) || 1; widths = widths.map((v, i) => v - over * slack[i] / ss); }
      widths = widths.map(Math.floor);
      widths[cols - 1] = CW - widths.slice(0, cols - 1).reduce((a, v) => a + v, 0);
      const cellLines = (row, st, header) => row.map((c, i) => {
        const w = widths[i] - cp * 2;
        const bold = !header && i === 0 ? S.cardB : st;
        if (Array.isArray(c) && c.length > 1) return c.map(it => ({ bullet: true, lines: wrap(M, st.font, it, w - bulletIn) }));
        const txt = Array.isArray(c) ? c[0] : c;
        return [{ bullet: false, lines: wrap(M, bold.font, txt, w), font: bold.font }];
      });
      const rowH = (cl, st) => vp * 2 + Math.max.apply(null, cl.map(items => items.reduce((a, it) => a + it.lines.length * st.lh, 0)));
      const titleLines = wrapRich(M, [{ text: block.title, st: S.cardB, col: 'h1' }], CW);
      const hdr = cellLines(block.headers, S.cardB, true);
      const header = { kind: 'trow', header: true, h: rowH(hdr, S.cardB), gap: 0, glue: 1, b: b, src: src, cells: hdr, widths: widths, cp: cp, vp: vp, st: S.cardB };
      U.push({ kind: 'ttitle', h: titleLines.length * S.cardB.lh + r(T.lh * 0.08), gap: T.gapBlock, glue: 2, b: b, src: src, lines: titleLines, st: S.cardB });
      U.push(header);
      block.rows.forEach((row, ri) => {
        const cl = cellLines(row, S.card, false);
        U.push({ kind: 'trow', header: false, zebra: ri % 2 === 1, h: rowH(cl, S.card), gap: 0, glue: 0, b: b, src: src, cells: cl, widths: widths, cp: cp, vp: vp, st: S.card, repeatHeader: header, last: ri === block.rows.length - 1 });
      });
      return U;
    }

    if (t === 'keyPoints') {
      const pad = T.padH, inner = CW - pad * 2 - T.bullet;
      U.push({ kind: 'kphead', h: T.padV + S.h2.lh, gap: T.gapAboveH2, glue: 1, b: b, src: src, title: block.title || 'نقاط مهمة', pad: pad });
      block.points.forEach((p, i) => {
        const lines = wrapRich(M, plain(p.text, S.card), inner);
        const last = i === block.points.length - 1;
        U.push({ kind: 'kpitem', h: lines.length * S.card.lh + (last ? T.padV : T.gapItem), gap: 0, glue: 0, b: b, src: p.sourcePage || src, lines: lines, pad: pad, last: last, st: S.card });
      });
      return U;
    }

    if (t === 'opener') {
      const tag = tags.opener || '';
      /* سطر علوي: «الدرس ١-١» والعنوان الإنجليزي يميناً، ووسم صفحات الدرس يساراً؛ ثم العنوان العربي وتحته خط */
      const num = block.number ? 'الدرس ' + FSI + block.number + PDI : '';   /* «١-٢» لا ينقلب إلى «٢-١» */
      M.setFont(S.capB.font); const nw = num ? M.width(num) : 0;
      M.setFont(S.cap.font); const tw = tag ? M.width(tag) : 0, ew = block.titleEn ? M.width(isolate(block.titleEn)) : 0;
      const enRow = !!block.titleEn && nw + ew + tw + T.body * 1.2 <= CW;
      U.push({ kind: 'onum', h: S.capB.lh, gap: 0, glue: 2, b: b, src: src, text: num, tag: tag, en: enRow ? block.titleEn : '', nw: nw });
      if (block.titleEn && !enRow) { const el = wrap(M, S.cap.font, block.titleEn, CW); U.push({ kind: 'oen', h: el.length * S.cap.lh, gap: 0, glue: 1, b: b, src: src, lines: el }); }
      const tl = wrap(M, S.title.font, block.title, CW);
      U.push({ kind: 'otitle', h: tl.length * S.title.lh + r(T.lh * 0.15), gap: 0, glue: 1, b: b, src: src, lines: tl });
      if (block.mainIdea && block.mainIdea.text) {
        const bar = r(T.body * 0.1);
        const ml = wrapRich(M, [{ text: 'الفكرة الرئيسة:', st: S.bodyB, col: 'h1' }, { text: block.mainIdea.text, st: S.body, col: 'ink' }], CW - T.padH * 2 - bar);
        U.push({ kind: 'omain', h: T.padV * 2 + ml.length * S.body.lh, gap: T.gapBlock, glue: 0, b: b, src: block.mainIdea.sourcePage || src, lines: ml, st: S.body, bar: bar });
      }
      /* الأهداف تبقى في البيانات ووضع القراءة؛ لا تُرسم على صفحة الكتاب إلا إذا طُلبت (opts.objectives) لأن حد الصفحات يقدَّم عليها */
      if (ctx.objectives && block.objectives && block.objectives.length) {
        U.push({ kind: 'olabel', h: S.h2.lh, gap: T.gapAboveH2, glue: 1, b: b, src: src, text: 'الأهداف' });
        block.objectives.forEach((o, i) => {
          const ol = wrapRich(M, plain(o.text, S.card), CW - T.bullet);   /* الأهداف بمقاس نص البطاقات: قائمة مرجعية لا متن */
          U.push({ kind: 'bullet', h: ol.length * S.card.lh, gap: i ? r(T.gapItem / 2) : 0, glue: 0, b: b, src: o.sourcePage || src, lines: ol, st: S.card, indent: T.bullet });
        });
      }
      if (block.vocabulary && block.vocabulary.length) {
        /* المفردات: صندوق واحد، لكل مصطلح تعريفه بنص الكتاب (المسرد أو الهامش) في سطر غني متصل */
        U.push({ kind: 'olabel', h: S.h2.lh, gap: T.gapAboveH2, glue: 1, b: b, src: src, text: 'المفردات' });
        const bar = r(T.body * 0.1), inner = CW - T.padH * 2 - bar, n = block.vocabulary.length;
        block.vocabulary.forEach((v, i) => {
          const runs = [{ text: v.term, st: S.cardB, col: 'cardHead', iso: true, suffix: v.termEn ? '' : ':' }];
          if (v.termEn) runs.push({ text: v.termEn, st: S.cap, col: 'en', iso: true, suffix: ':' });
          const lines = wrapRich(M, runs.concat([{ text: v.definition, st: S.card, col: 'ink' }]), inner);
          const first = i === 0, last = i === n - 1, sep = r(T.lh * 0.1);
          U.push({ kind: 'vdef', h: (first ? T.padV : sep) + lines.length * S.card.lh + (last ? T.padV : 0), gap: 0, glue: 0, b: b, src: v.sourcePage, lines: lines, st: S.card, bar: bar, first: first, last: last, top: first ? T.padV : sep });
        });
      }
      return U;
    }
    return U;   /* modelSlot وغيرها: لا شيء على صفحة القراءة (خانة المجسم في الصفحة اليسرى) */
  }
  /* وسوم المصدر: لكل عنوان قسم (المستوى ١) مدى صفحات الكتاب حتى العنوان التالي، وللافتتاحية مدى الدرس */
  function sectionTags(blocks, digits, glossaryFrom) {
    const tags = {}, all = [];
    let cur = -1, acc = [];
    const flush = () => { if (cur >= 0) tags[cur] = pageTag(acc, digits, glossaryFrom); };
    blocks.forEach((b, i) => {
      blockPages(b).forEach(p => all.push(p));
      if (b.type === 'heading' && b.level === 1) { flush(); cur = i; acc = []; }
      if (cur >= 0) blockPages(b).forEach(p => acc.push(p));
    });
    flush();
    tags.opener = pageTag(all, digits, glossaryFrom);
    return tags;
  }

  /* ------------------------------ التقسيم ------------------------------ */

  function paginate(blocks, ctx, opts) {
    const G = geometry(opts.PW, opts.PH), S = styles(opts.PW, opts.PH, opts.FONT), T = G.T;
    const M = opts.measure || makeMeasure(ctx);
    const digits = opts.digits || (x => String(x));
    const op = blocks.find(b => b.type === 'opener');
    const vocab = {};
    ((op && op.vocabulary) || []).forEach(v => { vocab[v.term] = v; });
    const uctx = { M: M, S: S, G: G, T: T, vocab: vocab, tags: sectionTags(blocks, digits, opts.glossaryFrom), objectives: !!opts.objectives };
    const leaves = [];
    let cur = null, y = 0;
    const newLeaf = () => { cur = { items: [], blocks: [], sources: [] }; leaves.push(cur); y = G.TOP; };
    const overflow = [];
    const place = (u, at) => {
      cur.items.push({ u: u, y: at });
      if (cur.blocks.indexOf(u.b) < 0) cur.blocks.push(u.b);
      if (u.src && cur.sources.indexOf(u.src) < 0) cur.sources.push(u.src);
    };
    newLeaf();
    const all = [];
    let afterOpener = false;
    blocks.forEach((blk, bi) => {
      const units = blockUnits(blk, bi, uctx);
      if (blk.type === 'opener') { afterOpener = true; units.forEach(u => all.push(u)); return; }
      if (!units.length) return;
      /* صفحة الافتتاحية مستقلة: الشرح يبدأ بصفحة جديدة (إلا إذا امتدت الافتتاحية نفسها إلى صفحة ثانية) */
      if (afterOpener) { units[0].breakAfterOpener = true; afterOpener = false; }
      units.forEach(u => all.push(u));
    });
    for (let i = 0; i < all.length; i++) {
      const u = all[i];
      if (u.breakAfterOpener && cur.items.length && leaves.length === 1) newLeaf();
      const top = !cur.items.length;
      const gap = top ? 0 : u.gap;
      let need = gap + u.h, j = i, chain = u.glue;
      while (chain > 0 && j + 1 < all.length) { j++; const v = all[j]; if (v.breakAfterOpener) break; need += v.gap + v.h; chain = Math.max(chain - 1, v.glue); }
      if (!top && y + need > G.BOTTOM) newLeaf();
      let yy = y + (cur.items.length ? gap : 0);
      /* صف جدول في أعلى صفحة جديدة: تتكرر ترويسة الجدول */
      if (u.kind === 'trow' && !u.header && u.repeatHeader && !cur.items.length) {
        const hd = Object.assign({}, u.repeatHeader, { repeated: true });
        place(hd, yy); yy += hd.h;
      }
      if (yy + u.h > G.BOTTOM + 0.5) overflow.push({ b: u.b, kind: u.kind, h: u.h, avail: G.BOTTOM - yy });
      place(u, yy);
      y = yy + u.h;
    }
    return { leaves: leaves, overflow: overflow, geom: G };
  }

  /* ------------------------------ الرسم ------------------------------ */

  function rr(x, px, py, w, h, rad) { x.beginPath(); if (x.roundRect) x.roundRect(px, py, w, h, rad); else x.rect(px, py, w, h); }

  function textLine(x, txt, xr, y, lh, font, color) {
    x.font = font; x.fillStyle = color; x.textAlign = 'right'; x.textBaseline = 'middle';
    x.fillText(txt, xr, y + lh / 2);
  }
  /* سطر غني: المقاطع من اليمين إلى اليسار، كل مقطع بخطه ولونه */
  function richLine(x, line, xr, y, lh, P) {
    let xx = xr;
    x.textAlign = 'right'; x.textBaseline = 'middle';
    line.segs.forEach((g, i) => {
      x.font = g.font;
      if (i) xx -= x.measureText(' ').width;
      x.fillStyle = P[g.col] || P.ink;
      x.fillText(g.s, xx, y + lh / 2);
      xx -= x.measureText(g.s).width;
    });
  }
  function dot(x, cx, cy, rad, col) { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, rad, 0, Math.PI * 2); x.fill(); }

  function drawItem(x, it, env) {
    const u = it.u, y = it.y, G = env.G, S = env.S, P = env.P, T = G.T, RIGHT = G.RIGHT, LEFT = G.LEFT, CW = G.CW;
    switch (u.kind) {
      case 'text': u.lines.forEach((l, i) => richLine(x, l, RIGHT - u.indent, y + i * u.st.lh, u.st.lh, P)); break;
      case 'bullet': {
        dot(x, RIGHT - T.dot - 2, y + u.st.lh / 2, T.dot, P.bullet);
        u.lines.forEach((l, i) => richLine(x, l, RIGHT - u.indent, y + i * u.st.lh, u.st.lh, P));
        break;
      }
      case 'heading': {
        const st = u.st, col = u.level === 1 ? P.h1 : P.h2;
        u.ar.forEach((l, i) => textLine(x, l, RIGHT, y + i * st.lh, st.lh, st.font, col));
        if (u.textEn && u.enInline) {
          x.font = st.font; const aw = x.measureText(u.ar[0]).width;
          textLine(x, isolate(u.textEn), RIGHT - aw - r(T.body * 0.5), y + (st.lh - S.cap.lh) / 2 + 2, S.cap.lh, S.cap.font, P.en);
        } else u.en.forEach((l, i) => textLine(x, l, RIGHT, y + u.ar.length * st.lh + i * S.cap.lh, S.cap.lh, S.cap.font, P.en));
        if (u.tag) { x.font = S.cap.font; x.fillStyle = P.muted; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(u.tag, LEFT, y + st.lh / 2 + 2); }
        if (u.level === 1) { const ly = y + u.ar.length * st.lh + u.en.length * S.cap.lh; const g = x.createLinearGradient(LEFT, 0, RIGHT, 0); g.addColorStop(0, P.ruleFade); g.addColorStop(1, P.h1); x.fillStyle = g; x.fillRect(LEFT, ly, CW, T.border); }
        break;
      }
      case 'def': case 'example': case 'omain': {
        const ex = u.kind === 'example';
        x.fillStyle = ex ? P.exBg : P.cardBg; rr(x, LEFT, y, CW, u.h, T.radius); x.fill();
        x.fillStyle = ex ? P.exBar : P.cardBar; x.fillRect(RIGHT - u.bar, y, u.bar, u.h);
        u.lines.forEach((l, i) => richLine(x, l, RIGHT - u.bar - T.padH, y + T.padV + i * u.st.lh, u.st.lh, P));
        break;
      }
      case 'vdef': {
        x.fillStyle = P.cardBg;
        const rad = [u.first ? T.radius : 0, u.first ? T.radius : 0, u.last ? T.radius : 0, u.last ? T.radius : 0];
        rr(x, LEFT, y, CW, u.h + (u.last ? 0 : 1), rad); x.fill();
        x.fillStyle = P.cardBar; x.fillRect(RIGHT - u.bar, y, u.bar, u.h + (u.last ? 0 : 1));
        if (!u.first) { x.fillStyle = P.tdRule; x.fillRect(LEFT + T.padH, y + u.top / 2, CW - T.padH * 2 - u.bar, Math.max(1, T.border - 1)); }
        u.lines.forEach((l, i) => richLine(x, l, RIGHT - u.bar - T.padH, y + u.top + i * u.st.lh, u.st.lh, P));
        break;
      }
      case 'ttitle': u.lines.forEach((l, i) => richLine(x, l, RIGHT, y + i * u.st.lh, u.st.lh, P)); break;
      case 'trow': {
        const st = u.st, cp = u.cp, vp = u.vp;
        x.fillStyle = u.header ? P.thBg : (u.zebra ? P.tdZebra : P.tdBg); x.fillRect(LEFT, y, CW, u.h);
        let xr = RIGHT;
        u.cells.forEach((items, ci) => {
          const w = u.widths[ci];
          let yy = y + vp;
          items.forEach(itm => {
            const bi = itm.bullet ? T.bullet * 0.8 : 0;
            if (itm.bullet) dot(x, xr - cp - T.dot, yy + st.lh / 2, Math.max(3, T.dot - 1), u.header ? P.thTxt : P.bullet);
            itm.lines.forEach((l, li) => textLine(x, l, xr - cp - bi, yy + li * st.lh, st.lh, itm.font || st.font, u.header ? P.thTxt : P.ink));
            yy += itm.lines.length * st.lh;
          });
          if (ci < u.cells.length - 1) { x.fillStyle = u.header ? P.thRule : P.tdRule; x.fillRect(xr - w, y, T.border, u.h); }
          xr -= w;
        });
        x.fillStyle = P.tdRule; x.fillRect(LEFT, y + u.h - T.border, CW, T.border);
        break;
      }
      case 'kphead': {
        x.fillStyle = P.kpBg; rr(x, LEFT, y, CW, u.h + 1, [T.radius, T.radius, 0, 0]); x.fill();
        textLine(x, u.title, RIGHT - u.pad, y + T.padV, S.h2.lh, S.h2.font, P.kpHead);
        break;
      }
      case 'kpitem': {
        x.fillStyle = P.kpBg; if (u.last) { rr(x, LEFT, y, CW, u.h, [0, 0, T.radius, T.radius]); x.fill(); } else x.fillRect(LEFT, y, CW, u.h + 1);
        dot(x, RIGHT - u.pad - T.dot, y + u.st.lh / 2, T.dot, P.kpDot);
        u.lines.forEach((l, i) => richLine(x, l, RIGHT - u.pad - T.bullet, y + i * u.st.lh, u.st.lh, P));
        break;
      }
      case 'onum': {
        if (u.text) textLine(x, u.text, RIGHT, y, S.capB.lh, S.capB.font, P.h2);
        if (u.en) textLine(x, isolate(u.en), RIGHT - u.nw - r(T.body * 0.5), y, S.capB.lh, S.cap.font, P.en);
        if (u.tag) { x.font = S.cap.font; x.fillStyle = P.muted; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(u.tag, LEFT, y + S.capB.lh / 2); }
        break;
      }
      case 'otitle': {
        u.lines.forEach((l, i) => textLine(x, l, RIGHT, y + i * S.title.lh, S.title.lh, S.title.font, P.title));
        const ly = y + u.h - T.border - 2; const g = x.createLinearGradient(LEFT, 0, RIGHT, 0); g.addColorStop(0, P.ruleFade); g.addColorStop(1, P.h1); x.fillStyle = g; x.fillRect(LEFT, ly, CW, T.border);
        break;
      }
      case 'oen': u.lines.forEach((l, i) => textLine(x, l, RIGHT, y + i * S.cap.lh, S.cap.lh, S.cap.font, P.en)); break;
      case 'olabel': {
        textLine(x, u.text, RIGHT, y, S.h2.lh, S.h2.font, P.h1);
        if (u.note) { x.font = S.h2.font; const w = x.measureText(u.text).width; textLine(x, u.note, RIGHT - w - r(T.body * 0.5), y + (S.h2.lh - S.cap.lh) / 2 + 2, S.cap.lh, S.cap.font, P.muted); }
        break;
      }
      default: break;
    }
  }

  /* الصفحة كاملة: الرأس الجاري (الدرس يميناً والفصل يساراً) + المتن + رقم الصفحة */
  function headerFit(x, env) {
    const G = env.G, S = env.S;
    x.font = S.cap.font;
    const lt = env.header.chapter || '', rt = env.header.lesson || '';
    const lw = lt ? x.measureText(lt).width : 0, rw = rt ? x.measureText(rt).width : 0;
    return { lt: lt, rt: rt, lw: lw, rw: rw, fits: lw + rw + G.T.body <= G.CW };
  }
  function drawLeaf(x, leaf, env) {
    const G = env.G, P = env.P, S = env.S, T = G.T;
    x.direction = 'rtl';
    const hf = headerFit(x, env);
    const midY = (G.hdrY + G.hdrLine) / 2;
    x.font = S.cap.font; x.fillStyle = P.running; x.textBaseline = 'middle';
    if (hf.lt) { x.textAlign = 'left'; x.fillText(hf.lt, G.LEFT, midY); }
    x.textAlign = 'right';
    let rt = hf.rt;
    while (!hf.fits && rt.length > 2 && x.measureText(rt).width > G.CW - hf.lw - T.body) rt = rt.slice(0, -2).replace(/\s+$/, '') + '…';
    x.fillText(rt, G.RIGHT, midY);
    x.fillStyle = P.rule; x.fillRect(G.LEFT, G.hdrLine - T.border, G.CW, T.border);
    leaf.items.forEach(it => drawItem(x, it, env));
    x.fillStyle = P.rule; x.fillRect(G.LEFT, G.footY, G.CW, T.border);
    x.textBaseline = 'alphabetic'; x.textAlign = 'right'; x.fillStyle = P.footNum; x.font = S.capB.font;
    x.fillText(env.footer.total ? 'صفحة ' + env.digits(env.footer.pageNo) + ' من ' + env.digits(env.footer.total) : 'صفحة ' + env.digits(env.footer.pageNo), G.RIGHT, G.footBase);
  }

  /* «المصدر: ص ٢٣» (للقارئ النصي ورسائل التدقيق) */
  function sourceLabel(sources, digits) {
    const t = pageTag(sources, digits);
    return t ? 'المصدر: ' + t : '';
  }

  /* ------------------------------ التدقيق ------------------------------ */
  /* يقسم الدرس ثم يفحص كل صفحة: صندوق كل وحدة داخل منطقة المتن، لا تقاطع بين صندوقين، وكل سطر أضيق من حاويته
     (يُعاد قياس كل سطر بخط مضروب في opts.scale لمحاكاة دقة الخامة: 1 للهاتف و1.5 للحاسوب) */
  function audit(blocks, ctx, opts) {
    const res = paginate(blocks, ctx, opts), G = res.geom, T = G.T, S = styles(opts.PW, opts.PH, opts.FONT), issues = res.overflow.map(o => Object.assign({ type: 'bottom' }, o));
    const k = opts.scale || 1;
    const sf = f => f.replace(/(\d+(?:\.\d+)?)px/, (m, n) => (n * k) + 'px');
    const wOf = (s, font) => { ctx.font = sf(font); ctx.direction = 'rtl'; return ctx.measureText(s).width / k; };
    const lineW = l => l.segs.reduce((a, g, i) => a + wOf(g.s, g.font) + (i ? wOf(' ', g.font) : 0), 0);
    const check = (w, maxW, where, txt) => { if (w > maxW + 0.75) issues.push({ type: 'width', where: where, w: Math.round(w), maxW: Math.round(maxW), text: String(txt).slice(0, 40) }); };
    const segTxt = l => l.segs.map(g => g.s).join(' ');
    res.leaves.forEach((leaf, li) => {
      const boxes = [];
      leaf.items.forEach(it => {
        const u = it.u, wh = 'page ' + (li + 1) + ' ' + u.kind;
        if (it.y < G.TOP - 0.5 || it.y + u.h > G.BOTTOM + 0.5) issues.push({ type: 'outside', where: wh, y: Math.round(it.y), h: Math.round(u.h) });
        boxes.push({ y0: it.y, y1: it.y + u.h, where: wh });
        const inner = { bullet: G.CW - (u.indent || 0), text: G.CW - (u.indent || 0), def: G.CW - T.padH * 2 - (u.bar || 0), vdef: G.CW - T.padH * 2 - (u.bar || 0), example: G.CW - T.padH * 2 - (u.bar || 0), omain: G.CW - T.padH * 2 - (u.bar || 0), kpitem: G.CW - T.padH * 2 - T.bullet, ttitle: G.CW }[u.kind];
        if (inner != null) u.lines.forEach(l => check(lineW(l), inner, wh, segTxt(l)));
        if (u.kind === 'heading') u.ar.forEach(l => check(wOf(l, u.st.font) + (u.tag ? u.tagW : 0), G.CW, wh, l));
        if (u.kind === 'otitle') u.lines.forEach(l => check(wOf(l, S.title.font), G.CW, wh, l));
        if (u.kind === 'trow') u.cells.forEach((items, ci) => items.forEach(itm => itm.lines.forEach(l => check(wOf(l, itm.font || u.st.font), u.widths[ci] - u.cp * 2 - (itm.bullet ? T.bullet * 0.8 : 0), wh, l))));
      });
      boxes.sort((a, b) => a.y0 - b.y0);
      for (let i = 1; i < boxes.length; i++) if (boxes[i].y0 < boxes[i - 1].y1 - 0.5) issues.push({ type: 'overlap', where: boxes[i].where + ' × ' + boxes[i - 1].where });
    });
    return { leaves: res.leaves.length, issues: issues };
  }

  /* ألوان قالب الكتاب الداكن (ورق كريمي دافئ بحبر داكن). كل لون نص يحقق WCAG AA على الورق وعلى خلفيات البطاقات
     (يتحقق منها tests/bio21-blocks.test.js) */
  function palette() {
    return {
      paper0: '#EFE6D0', paper1: '#E6DBC2',
      ink: '#2A2418', title: '#2A2418', h1: '#1F4D3A', h2: '#7A2E12', en: '#3F4F46', muted: '#5B5243', running: '#4A4234',
      rule: 'rgba(31,77,58,0.28)', ruleFade: 'rgba(31,77,58,0)',
      cardBg: 'rgba(31,77,58,0.09)', cardBar: '#1F4D3A', cardHead: '#1F4D3A',
      exBg: 'rgba(201,162,75,0.20)', exBar: '#A87A22', exHead: '#6E4A0C',
      thBg: '#1F4D3A', thTxt: '#FFF8E8', thRule: 'rgba(255,248,232,0.35)', tdBg: 'rgba(255,252,244,0.45)', tdZebra: 'rgba(31,77,58,0.07)', tdRule: 'rgba(31,77,58,0.22)',
      kpBg: '#D3CFB9', kpHead: '#1F4D3A', kpDot: '#2f7a5b',
      bullet: '#2f7a5b', footNum: '#1F4D3A'
    };
  }

  const api = { DESIGN: DESIGN, design: design, palette: palette, tokens: tokens, isolate: isolate, wrap: wrap, wrapRich: wrapRich, makeMeasure: makeMeasure, geometry: geometry, styles: styles, paginate: paginate, drawLeaf: drawLeaf, audit: audit, sourceLabel: sourceLabel, pageTag: pageTag, sectionTags: sectionTags, headerFit: headerFit };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BioLessonPager = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null));
