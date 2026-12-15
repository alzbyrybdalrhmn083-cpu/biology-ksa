/* ==========================================================================
   biology-ksa — js/book3d/lesson-pager.js
   تقسيم كتل الدرس (blocks) إلى صفحات كتاب بالقياس الفعلي على Canvas بمقاس الصفحة والخط الحقيقيين.

   القواعد (موثقة في docs/bio21-content-schema.md):
   - القطع بين الأسطر فقط، ولا يُقطع سطر أبداً. فقرة من ٤ أسطر فأكثر لا تترك سطراً وحيداً في أسفل الصفحة أو أعلاها.
   - العنوان يبقى مع أول سطرين مما يليه.
   - بطاقة التعريف وصف الجدول لا يُقسمان أبداً. الجدول الطويل يُقسم بين الصفوف ويتكرر صف الترويسة.
   - المثال وتعليق الشكل يُعاملان كبطاقة؛ ولا يُقسمان إلا إن تجاوز أحدهما صفحة كاملة (بين الأسطر، مع «تابع»).
   - بلا تباعد أحرف ولا كشيدة: محاذاة إلى بداية السطر (اليمين) وسطر مريح.
   - الكلمات الإنجليزية والأسماء العلمية والأرقام ذات الوحدات تُرسم مقاطع معزولة (FSI…PDI) حتى لا ينقلب ترتيبها.
   الواجهة: window.BioLessonPager (وتُصدَّر لـ Node في الاختبارات)
   ========================================================================== */
(function (root) {
  'use strict';

  const FSI = '⁨', PDI = '⁩', NBSP = ' ';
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

  /* التفاف بالرموز (لا قطع داخل كلمة). كلمة أطول من السطر وحدها تُترك في سطرها ويكشفها التدقيق */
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

  /* ------------------------------ المقاييس ------------------------------ */

  function geometry(PW, PH, s) {
    const hs = r(22 * Math.min(s, 1.45));
    const LEFT = 118, RIGHT = PW - 74;               /* هامش الكعب (الداخلي) أوسع قليلاً من الخارجي */
    const hdrY = 40, hdrLine = hdrY + r(hs * 1.7);
    return {
      PW: PW, PH: PH, s: s, LEFT: LEFT, RIGHT: RIGHT, CW: RIGHT - LEFT,
      hs: hs, hdrY: hdrY, hdrLine: hdrLine,
      TOP: hdrLine + r(24 * s),
      BOTTOM: PH - 82 - r(16 * Math.min(s, 1.4)),
      footY: PH - 82
    };
  }

  function styles(s, FONT) {
    const f = (w, px) => w + ' ' + px + 'px ' + FONT;
    const body = r(31 * s), small = r(27 * s), tbl = r(26.5 * Math.min(s, 1.6));   /* الجداول أصغر قليلاً من المتن وتثبت عند خط الهاتف الكبير حتى لا يتجاوز صفّ صفحةً كاملة */
    return {
      body: { font: f(500, body), size: body, lh: r(body * 1.8) },
      bodyB: { font: f(700, body), size: body, lh: r(body * 1.8) },
      box: { font: f(500, small), size: small, lh: r(small * 1.75) },
      boxB: { font: f(800, small), size: small, lh: r(small * 1.75) },
      label: { font: f(800, r(24 * s)), size: r(24 * s), lh: r(24 * s * 1.6) },
      tbl: { font: f(500, tbl), size: tbl, lh: r(tbl * 1.66) },
      tblB: { font: f(800, tbl), size: tbl, lh: r(tbl * 1.66) },
      h1: { font: f(800, r(Math.min(41 * s, 66))), size: r(Math.min(41 * s, 66)), lh: r(Math.min(41 * s, 66) * 1.7) },
      h2: { font: f(800, r(Math.min(34 * s, 56))), size: r(Math.min(34 * s, 56)), lh: r(Math.min(34 * s, 56) * 1.75) },
      en: { font: f(600, r(Math.min(25 * s, 40))), size: r(Math.min(25 * s, 40)), lh: r(Math.min(25 * s, 40) * 1.5) },
      title: { font: f(800, r(Math.min(58 * s, 84))), size: r(Math.min(58 * s, 84)), lh: r(Math.min(58 * s, 84) * 1.4) },
      num: { font: f(800, r(Math.min(26 * s, 42))), size: r(Math.min(26 * s, 42)), lh: r(Math.min(26 * s, 42) * 1.6) },
      src: { font: f(600, r(Math.min(20 * s, 32))), size: r(Math.min(20 * s, 32)), lh: r(Math.min(20 * s, 32) * 1.5) }
    };
  }

  /* ------------------------------ الوحدات ------------------------------ */
  /* كل كتلة تتحول إلى «وحدات» متتابعة: { h, gap, glue, draw(x, y, ctx, env), b (رقم الكتلة), src (الصفحة) }
     glue = عدد الوحدات التالية التي يجب أن تبقى معها في الصفحة نفسها */

  function lineUnits(lines, st, opts, b, src) {
    /* أسطر نص عادية: وحدة لكل سطر مع منع السطر الوحيد (orphan/widow) في الفقرات الطويلة */
    const n = lines.length, units = [];
    lines.forEach((ln, i) => {
      units.push({
        kind: 'line', h: st.lh, gap: i === 0 ? (opts.gap || 0) : 0, b: b, src: src,
        glue: (n >= 4 && (i === 0 || i === n - 2)) ? 1 : 0,
        text: ln, st: st, indent: opts.indent || 0, color: opts.color || 'ink'
      });
    });
    return units;
  }

  function blockUnits(block, b, M, S, G, opts) {
    const s = G.s, CW = G.CW, pad = r(22 * s), bar = r(8 * Math.min(s, 1.4));
    const t = block.type, src = block.sourcePage, gapP = r(16 * s), gapBox = r(26 * s);
    const U = [];
    if (t === 'paragraph') return lineUnits(wrap(M, S.body.font, block.text, CW), S.body, { gap: gapP }, b, src);

    if (t === 'heading') {
      const st = block.level === 1 ? S.h1 : S.h2, ar = wrap(M, st.font, block.text, CW);
      let en = [], enInline = false;
      if (block.textEn) {
        M.setFont(S.en.font); const ew = M.width(isolate(block.textEn));
        M.setFont(st.font); const aw = M.width(ar[ar.length - 1]);
        enInline = ar.length === 1 && aw + r(28 * s) + ew <= CW;
        if (!enInline) en = wrap(M, S.en.font, block.textEn, CW);
      }
      const h = ar.length * st.lh + en.length * S.en.lh + (block.level === 1 ? r(14 * s) : r(4 * s));
      U.push({ kind: 'heading', level: block.level, h: h, gap: block.level === 1 ? r(40 * s) : r(28 * s), glue: 2, b: b, src: src, ar: ar, en: en, enInline: enInline, textEn: block.textEn || '', st: st });
      return U;
    }

    if (t === 'definitionCard' || t === 'example' || t === 'figureNote') {
      const inner = CW - pad * 2 - bar;
      const head = t === 'definitionCard' ? block.term : (t === 'example' ? 'مثال' : (block.figure || 'الشكل'));
      const headSt = t === 'definitionCard' ? S.boxB : S.label;
      const headEn = t === 'definitionCard' ? (block.termEn || '') : '';
      let enInline = true, enLines = [];
      if (headEn) {
        M.setFont(S.en.font); const ew = M.width(isolate(headEn)); M.setFont(headSt.font); const hw = M.width(isolate(head));
        enInline = hw + r(22 * s) + ew <= inner; if (!enInline) enLines = wrap(M, S.en.font, headEn, inner);
      }
      const headH = headSt.lh + enLines.length * S.en.lh + r(6 * s);
      let lines = wrap(M, S.box.font, block.text, inner), lineSt = S.box;
      let full = pad + headH + lines.length * lineSt.lh + pad;
      const avail = G.BOTTOM - G.TOP;
      /* البطاقة لا تُقسم: إن تجاوزت صفحة كاملة يُصغَّر خط متنها بخطوات صغيرة (حتى ٧٥٪) حتى تتسع */
      const cardMax = avail - S.h1.lh * 2 - r(40 * s);   /* تتسع مع عنوان فوقها فلا يبقى العنوان وحيداً */
      for (let k = 0.95; full > (t === 'definitionCard' ? cardMax : avail) && k > 0.7; k -= 0.05) {
        const px = r(27 * s * k), font = '500 ' + px + 'px ' + opts.FONT;
        lineSt = { font: font, size: px, lh: r(px * 1.72) };
        lines = wrap(M, font, block.text, inner);
        full = pad + headH + lines.length * lineSt.lh + pad;
      }
      if (full <= avail || t === 'definitionCard') {
        U.push({ kind: 'card', variant: t, h: full, gap: gapBox, glue: 0, b: b, src: src, head: head, headSt: headSt, headEn: headEn, enInline: enInline, enLines: enLines, headH: headH, lines: lines, lineSt: lineSt === S.box ? null : lineSt, pad: pad, bar: bar, cont: false, first: true, last: true });
        return U;
      }
      /* مثال/تعليق أطول من صفحة كاملة: يُقسم بين الأسطر فقط ويُكتب «تابع» في رأس الجزء التالي */
      const per = Math.max(2, Math.floor((avail - pad * 2 - headH) / lineSt.lh));
      for (let i = 0, k = 0; i < lines.length; i += per, k++) {
        const part = lines.slice(i, i + per);
        U.push({ kind: 'card', variant: t, h: pad + headH + part.length * lineSt.lh + pad, gap: k ? 0 : gapBox, glue: 0, b: b, src: src, head: k ? head + ' (تابع)' : head, headSt: headSt, headEn: headEn, enInline: enInline, enLines: enLines, headH: headH, lines: part, lineSt: lineSt === S.box ? null : lineSt, pad: pad, bar: bar, cont: k > 0, split: true });
      }
      return U;
    }

    if (t === 'table') {
      const cols = block.headers.length, gapC = r(14 * s), cellPad = r(12 * s);
      /* عرض الأعمدة بالقياس: لكل عمود حد أدنى = أعرض كلمة فيه (فلا تُقطع كلمة أبداً)، ويوزَّع الباقي بحسب طول محتواه */
      const bulletIn = r(22 * s), minW = new Array(cols).fill(0), want = new Array(cols).fill(0);
      const scan = (row, st) => row.forEach((c, i) => {
        const items = Array.isArray(c) ? c : [c], extra = Array.isArray(c) ? bulletIn : 0;
        M.setFont(st.font);
        items.forEach(it => {
          let total = 0;
          tokens(it).forEach(tk => { const w = M.width(tk); minW[i] = Math.max(minW[i], w + extra + cellPad * 2 + 2); total += w + M.width(' '); });
          want[i] = Math.max(want[i], Math.min(total, CW) + extra + cellPad * 2);
        });
      });
      scan(block.headers, S.tblB); block.rows.forEach(row => scan(row, S.tbl));
      const base = minW.reduce((a, v) => a + v, 0), free = Math.max(0, CW - base);
      const desire = want.map((v, i) => Math.max(0, v - minW[i])), dsum = desire.reduce((a, v) => a + v, 0) || 1;
      const widths = minW.map((v, i) => Math.floor(v + free * desire[i] / dsum));
      widths[cols - 1] = CW - widths.slice(0, cols - 1).reduce((a, v) => a + v, 0);
      const cellLines = (row, st) => row.map((c, i) => {
        const w = widths[i] - cellPad * 2;
        if (Array.isArray(c)) return c.map(it => wrap(M, st.font, it, w - r(22 * s))).map(ls => ({ bullet: true, lines: ls }));
        return [{ bullet: false, lines: wrap(M, st.font, c, w) }];
      });
      const rowH = (cl, st) => cellPad * 2 + Math.max.apply(null, cl.map(items => items.reduce((a, it) => a + it.lines.length * st.lh, 0) + Math.max(0, items.length - 1) * r(6 * s)));
      const titleLines = wrap(M, S.boxB.font, block.title, CW);
      const hdr = cellLines(block.headers, S.tblB);
      const header = { kind: 'trow', header: true, h: rowH(hdr, S.tblB), gap: 0, glue: 1, b: b, src: src, cells: hdr, widths: widths, cellPad: cellPad, st: S.tblB };
      U.push({ kind: 'ttitle', h: titleLines.length * S.boxB.lh + r(8 * s), gap: gapBox, glue: 2, b: b, src: src, lines: titleLines, derived: !!block.derived });
      const rowsCl = block.rows.map(row => cellLines(row, S.tbl));
      const avail = G.BOTTOM - G.TOP - U[0].h - header.h;
      /* الصفحة الضيقة (خط الهاتف الكبير): إن كان أي صف أطول من ٦٠٪ من الصفحة يتحول الجدول إلى «بطاقات صفوف»:
         كل صف بطاقة واحدة لا تُقسم، وكل خلية سطر عنوانها (اسم العمود) ثم نصها بعرض الصفحة كاملاً */
      if (rowsCl.some(cl => rowH(cl, S.tbl) > avail * 0.6)) {
        const inner = CW - cellPad * 2;
        block.rows.forEach((row, ri) => {
          const parts = row.map((c, ci) => {
            const label = wrap(M, S.tblB.font, block.headers[ci] || '', inner);
            const items = Array.isArray(c) ? c.map(it => ({ bullet: true, lines: wrap(M, S.tbl.font, it, inner - bulletIn) })) : [{ bullet: false, lines: wrap(M, S.tbl.font, c, inner) }];
            return { label: label, items: items };
          });
          const h = cellPad * 2 + parts.reduce((a, pt) => a + pt.label.length * S.tblB.lh + pt.items.reduce((q, it) => q + it.lines.length * S.tbl.lh, 0) + r(8 * s), 0);
          U.push({ kind: 'tcard', h: h, gap: ri ? r(10 * s) : r(4 * s), glue: 0, b: b, src: src, parts: parts, cellPad: cellPad, zebra: ri % 2 === 1 });
        });
        return U;
      }
      U.push(header);
      rowsCl.forEach((cl, ri) => {
        U.push({ kind: 'trow', header: false, zebra: ri % 2 === 1, h: rowH(cl, S.tbl), gap: 0, glue: 0, b: b, src: src, cells: cl, widths: widths, cellPad: cellPad, st: S.tbl, repeatHeader: header, last: ri === block.rows.length - 1 });
      });
      void gapC;
      return U;
    }

    if (t === 'keyPoints') {
      const inner = CW - pad * 2 - r(30 * s);
      U.push({ kind: 'kphead', h: pad + S.h2.lh, gap: r(36 * s), glue: 1, b: b, src: src, title: block.title || 'نقاط مهمة', pad: pad });
      block.points.forEach((p, i) => {
        const lines = wrap(M, S.box.font, p.text, inner);
        U.push({ kind: 'kpitem', h: lines.length * S.box.lh + r(10 * s) + (i === block.points.length - 1 ? pad : 0), gap: 0, glue: 0, b: b, src: p.sourcePage || src, lines: lines, pad: pad, last: i === block.points.length - 1 });
      });
      return U;
    }

    if (t === 'opener') {
      const num = block.number ? 'الدرس ' + block.number : '';
      if (num) U.push({ kind: 'onum', h: S.num.lh, gap: 0, glue: 2, b: b, src: src, text: num });
      const tl = wrap(M, S.title.font, block.title, CW);
      U.push({ kind: 'otitle', h: tl.length * S.title.lh, gap: r(4 * s), glue: 1, b: b, src: src, lines: tl });
      if (block.titleEn) { const el = wrap(M, S.en.font, block.titleEn, CW); U.push({ kind: 'oen', h: el.length * S.en.lh + r(10 * s), gap: 0, glue: 1, b: b, src: src, lines: el }); }
      if (block.mainIdea && block.mainIdea.text) {
        const ml = wrap(M, S.bodyB.font, block.mainIdea.text, CW - pad * 2 - bar);
        U.push({ kind: 'card', variant: 'main', h: pad + S.label.lh + r(6 * s) + ml.length * S.body.lh + pad, gap: r(24 * s), glue: 0, b: b, src: block.mainIdea.sourcePage || src, head: 'الفكرة الرئيسة', headSt: S.label, headEn: '', enInline: true, enLines: [], headH: S.label.lh + r(6 * s), lines: ml, lineSt: S.bodyB, pad: pad, bar: bar });
      }
      if (block.objectives && block.objectives.length) {
        U.push({ kind: 'olabel', h: S.h2.lh, gap: r(30 * s), glue: 1, b: b, src: src, text: 'الأهداف' });
        block.objectives.forEach(o => {
          const ol = wrap(M, S.body.font, o.text, CW - r(40 * s));
          U.push({ kind: 'obullet', h: ol.length * S.body.lh + r(6 * s), gap: 0, glue: 0, b: b, src: o.sourcePage || src, lines: ol });
        });
      }
      if (block.vocabulary && block.vocabulary.length) {
        U.push({ kind: 'olabel', h: S.h2.lh, gap: r(30 * s), glue: 1, b: b, src: src, text: 'المفردات الجديدة' });
        block.vocabulary.forEach(v => {
          const inner = CW - pad * 2;
          M.setFont(S.boxB.font); const tw = M.width(isolate(v.term));
          M.setFont(S.en.font); const ew = v.termEn ? M.width(isolate(v.termEn)) : 0;
          const inl = !v.termEn || tw + r(22 * s) + ew <= inner;
          const enLines = inl ? [] : wrap(M, S.en.font, v.termEn, inner);
          const dl = wrap(M, S.box.font, v.definition, inner);
          const srcTxt = (v.source === 'margin' ? 'الهامش' : 'المسرد') + ': ص ';
          U.push({ kind: 'vocab', h: r(14 * s) + S.boxB.lh + enLines.length * S.en.lh + dl.length * S.box.lh + S.src.lh + r(14 * s), gap: r(10 * s), glue: 0, b: b, src: v.sourcePage, v: v, inl: inl, enLines: enLines, lines: dl, srcTxt: srcTxt, pad: pad });
        });
      }
      return U;
    }
    return U;   /* modelSlot وغيرها: لا شيء على صفحة القراءة (الخانة محجوزة في الصفحة اليسرى) */
  }

  /* ------------------------------ التقسيم ------------------------------ */

  function paginate(blocks, ctx, opts) {
    const G = geometry(opts.PW, opts.PH, opts.s), S = styles(opts.s, opts.FONT);
    const M = opts.measure || makeMeasure(ctx);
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
      const units = blockUnits(blk, bi, M, S, G, opts);
      if (blk.type === 'opener') { afterOpener = true; for (let i = 0; i < units.length; i++) all.push(units[i]); return; }
      if (!units.length) return;
      /* بعد الافتتاحية تبدأ صفحات الشرح بصفحة جديدة */
      if (afterOpener) { units[0].breakBefore = true; afterOpener = false; }
      for (let i = 0; i < units.length; i++) all.push(units[i]);
    });
    for (let i = 0; i < all.length; i++) {
      const u = all[i];
      if (u.breakBefore && cur.items.length) newLeaf();
      const top = !cur.items.length;
      const gap = top ? 0 : u.gap;
      /* ارتفاع السلسلة الملتصقة (العنوان مع أول سطرين، بداية/نهاية الفقرة، عنوان الجدول مع ترويسته وأول صف) */
      let need = gap + u.h, j = i, chain = u.glue;
      while (chain > 0 && j + 1 < all.length) { j++; const v = all[j]; if (v.breakBefore) break; need += v.gap + v.h; chain = Math.max(chain - 1, v.glue); }
      if (!top && y + need > G.BOTTOM) {
        newLeaf();
      }
      let yy = y + (cur.items.length ? gap : 0);
      /* صف جدول في أعلى صفحة جديدة: تتكرر ترويسة الجدول */
      if (u.kind === 'trow' && !u.header && u.repeatHeader && !cur.items.length) {
        const hd = Object.assign({}, u.repeatHeader, { repeated: true });
        place(hd, yy); yy += hd.h;
        if (yy + u.h > G.BOTTOM) overflow.push({ b: u.b, kind: u.kind, h: u.h });
      }
      if (yy + u.h > G.BOTTOM + 0.5) overflow.push({ b: u.b, kind: u.kind, h: u.h, avail: G.BOTTOM - yy });
      place(u, yy);
      y = yy + u.h;
    }
    return { leaves: leaves, overflow: overflow, geom: G, splits: all.filter(u => u.split && u.cont).length };
  }

  /* ------------------------------ الرسم ------------------------------ */

  function rr(x, px, py, w, h, rad) { x.beginPath(); if (x.roundRect) x.roundRect(px, py, w, h, rad); else x.rect(px, py, w, h); }

  function textLine(x, txt, xr, y, lh, font, color) {
    x.font = font; x.fillStyle = color; x.textAlign = 'right'; x.textBaseline = 'middle';
    x.fillText(txt, xr, y + lh / 2);
  }

  function drawItem(x, it, env) {
    const u = it.u, y = it.y, G = env.G, S = env.S, P = env.P, s = G.s, RIGHT = G.RIGHT, LEFT = G.LEFT, CW = G.CW;
    switch (u.kind) {
      case 'line': textLine(x, u.text, RIGHT - u.indent, y, u.st.lh, u.st.font, P.ink); break;
      case 'heading': {
        const st = u.st, col = u.level === 1 ? P.h1 : P.h2;
        u.ar.forEach((l, i) => textLine(x, l, RIGHT, y + i * st.lh, st.lh, st.font, col));
        if (u.textEn && u.enInline) {
          x.font = st.font; const aw = x.measureText(u.ar[0]).width;
          textLine(x, isolate(u.textEn), RIGHT - aw - r(28 * s), y + (st.lh - S.en.lh) / 2 + r(2 * s), S.en.lh, S.en.font, P.en);
        } else u.en.forEach((l, i) => textLine(x, l, RIGHT, y + u.ar.length * st.lh + i * S.en.lh, S.en.lh, S.en.font, P.en));
        if (u.level === 1) { const ly = y + u.h - r(6 * s); const g = x.createLinearGradient(RIGHT - 300, 0, RIGHT, 0); g.addColorStop(0, P.ruleFade); g.addColorStop(1, P.h1); x.fillStyle = g; x.fillRect(RIGHT - 300, ly, 300, Math.max(3, r(3 * s))); }
        break;
      }
      case 'card': {
        const v = u.variant, pad = u.pad, bar = u.bar;
        const bg = v === 'example' ? P.exBg : v === 'figureNote' ? P.figBg : P.cardBg, ac = v === 'example' ? P.exBar : v === 'figureNote' ? P.figBar : P.cardBar;
        x.fillStyle = bg; rr(x, LEFT, y, CW, u.h, r(18 * Math.min(s, 1.4))); x.fill();
        if (v === 'figureNote') { x.strokeStyle = P.figStroke; x.lineWidth = 2; x.setLineDash([8, 7]); rr(x, LEFT, y, CW, u.h, r(18 * Math.min(s, 1.4))); x.stroke(); x.setLineDash([]); }
        else { x.fillStyle = ac; rr(x, RIGHT - bar, y + 10, bar, u.h - 20, bar / 2); x.fill(); }
        const xr = RIGHT - bar - pad;
        const headCol = v === 'example' ? P.exHead : v === 'figureNote' ? P.figHead : P.cardHead;
        textLine(x, isolate(u.head), xr, y + pad, u.headSt.lh, u.headSt.font, headCol);
        if (u.headEn && u.enInline) {
          x.font = u.headSt.font; const hw = x.measureText(isolate(u.head)).width;
          textLine(x, isolate(u.headEn), xr - hw - r(22 * s), y + pad + (u.headSt.lh - S.en.lh) / 2, S.en.lh, S.en.font, P.en);
        }
        u.enLines.forEach((l, i) => textLine(x, l, xr, y + pad + u.headSt.lh + i * S.en.lh, S.en.lh, S.en.font, P.en));
        const st = u.lineSt || S.box, ty = y + pad + u.headH;
        u.lines.forEach((l, i) => textLine(x, l, xr, ty + i * st.lh, st.lh, st.font, P.ink));
        break;
      }
      case 'ttitle': {
        u.lines.forEach((l, i) => textLine(x, l, RIGHT, y + i * S.boxB.lh, S.boxB.lh, S.boxB.font, P.h1));
        break;
      }
      case 'trow': {
        const st = u.st, cp = u.cellPad;
        x.fillStyle = u.header ? P.thBg : (u.zebra ? P.tdZebra : P.tdBg); x.fillRect(LEFT, y, CW, u.h);
        let xr = RIGHT;
        u.cells.forEach((items, ci) => {
          const w = u.widths[ci];
          let yy = y + cp;
          items.forEach(itm => {
            if (itm.bullet) { x.fillStyle = u.header ? P.thTxt : P.bullet; x.beginPath(); x.arc(xr - cp - r(6 * s), yy + st.lh / 2, Math.max(3, r(4 * s)), 0, Math.PI * 2); x.fill(); }
            itm.lines.forEach((l, li) => textLine(x, l, xr - cp - (itm.bullet ? r(22 * s) : 0), yy + li * st.lh, st.lh, st.font, u.header ? P.thTxt : P.ink));
            yy += itm.lines.length * st.lh + r(6 * s);
          });
          if (ci < u.cells.length - 1) { x.fillStyle = u.header ? P.thRule : P.tdRule; x.fillRect(xr - w, y, 2, u.h); }
          xr -= w;
        });
        x.fillStyle = P.tdRule; x.fillRect(LEFT, y + u.h - 2, CW, 2);
        break;
      }
      case 'tcard': {
        const cp = u.cellPad;
        x.fillStyle = u.zebra ? P.tdZebra : P.tdBg; rr(x, LEFT, y, CW, u.h, r(12 * Math.min(s, 1.4))); x.fill();
        x.fillStyle = P.thBg; rr(x, RIGHT - r(6 * Math.min(s, 1.4)), y + 8, r(6 * Math.min(s, 1.4)), u.h - 16, 3); x.fill();
        let yy = y + cp;
        u.parts.forEach(pt => {
          pt.label.forEach(l => { textLine(x, l, RIGHT - cp, yy, S.tblB.lh, S.tblB.font, P.h1); yy += S.tblB.lh; });
          pt.items.forEach(itm => {
            if (itm.bullet) { x.fillStyle = P.bullet; x.beginPath(); x.arc(RIGHT - cp - r(6 * s), yy + S.tbl.lh / 2, Math.max(3, r(4 * s)), 0, Math.PI * 2); x.fill(); }
            itm.lines.forEach(l => { textLine(x, l, RIGHT - cp - (itm.bullet ? r(22 * s) : 0), yy, S.tbl.lh, S.tbl.font, P.ink); yy += S.tbl.lh; });
          });
          yy += r(8 * s);
        });
        break;
      }
      case 'kphead': {
        x.fillStyle = P.kpBg; rr(x, LEFT, y, CW, u.h + 1, [r(20 * Math.min(s, 1.4)), r(20 * Math.min(s, 1.4)), 0, 0]); x.fill();
        textLine(x, u.title, RIGHT - u.pad, y + u.pad * 0.6, S.h2.lh, S.h2.font, P.kpHead);
        break;
      }
      case 'kpitem': {
        x.fillStyle = P.kpBg; if (u.last) { rr(x, LEFT, y, CW, u.h, [0, 0, r(20 * Math.min(s, 1.4)), r(20 * Math.min(s, 1.4))]); x.fill(); } else x.fillRect(LEFT, y, CW, u.h + 1);
        x.fillStyle = P.kpDot; x.beginPath(); x.arc(RIGHT - u.pad - r(8 * s), y + S.box.lh / 2, Math.max(5, r(7 * s)), 0, Math.PI * 2); x.fill();
        u.lines.forEach((l, i) => textLine(x, l, RIGHT - u.pad - r(30 * s), y + i * S.box.lh, S.box.lh, S.box.font, P.ink));
        break;
      }
      case 'onum': textLine(x, u.text, RIGHT, y, S.num.lh, S.num.font, P.h2); break;
      case 'otitle': u.lines.forEach((l, i) => textLine(x, l, RIGHT, y + i * S.title.lh, S.title.lh, S.title.font, P.title)); break;
      case 'oen': {
        u.lines.forEach((l, i) => textLine(x, l, RIGHT, y + i * S.en.lh, S.en.lh, S.en.font, P.en));
        const ly = y + u.h - 4; const g = x.createLinearGradient(RIGHT - 300, 0, RIGHT, 0); g.addColorStop(0, P.ruleFade); g.addColorStop(1, P.h1); x.fillStyle = g; x.fillRect(RIGHT - 300, ly, 300, 5);
        break;
      }
      case 'olabel': textLine(x, u.text, RIGHT, y, S.h2.lh, S.h2.font, P.h1); break;
      case 'obullet': {
        x.fillStyle = P.bullet; x.beginPath(); x.arc(RIGHT - r(10 * s), y + S.body.lh / 2, Math.max(5, r(7 * s)), 0, Math.PI * 2); x.fill();
        u.lines.forEach((l, i) => textLine(x, l, RIGHT - r(40 * s), y + i * S.body.lh, S.body.lh, S.body.font, P.ink));
        break;
      }
      case 'vocab': {
        x.fillStyle = P.vocBg; rr(x, LEFT, y, CW, u.h, r(14 * Math.min(s, 1.4))); x.fill();
        const xr = RIGHT - u.pad; let yy = y + r(14 * s);
        textLine(x, isolate(u.v.term), xr, yy, S.boxB.lh, S.boxB.font, P.cardHead);
        if (u.v.termEn && u.inl) { x.font = S.boxB.font; const tw = x.measureText(isolate(u.v.term)).width; textLine(x, isolate(u.v.termEn), xr - tw - r(22 * s), yy + (S.boxB.lh - S.en.lh) / 2, S.en.lh, S.en.font, P.en); }
        yy += S.boxB.lh;
        u.enLines.forEach(l => { textLine(x, l, xr, yy, S.en.lh, S.en.font, P.en); yy += S.en.lh; });
        u.lines.forEach(l => { textLine(x, l, xr, yy, S.box.lh, S.box.font, P.ink); yy += S.box.lh; });
        textLine(x, u.srcTxt + env.digits(u.v.sourcePage), xr, yy, S.src.lh, S.src.font, P.muted);
        break;
      }
      default: break;
    }
  }

  /* الصفحة كاملة: الرأس الجاري (الدرس يميناً والفصل يساراً) + المتن + التذييل (رقم الصفحة ومصدرها) */
  function drawLeaf(x, leaf, env) {
    const G = env.G, P = env.P, s = G.s;
    x.direction = 'rtl';
    const hs = G.hs;
    x.font = '700 ' + hs + 'px ' + env.FONT; x.fillStyle = P.running; x.textBaseline = 'middle';
    const midY = G.hdrY + (G.hdrLine - G.hdrY) / 2;
    const leftTxt = env.header.chapter || '';
    x.textAlign = 'left'; const lw = leftTxt ? x.measureText(leftTxt).width : 0;
    if (leftTxt) x.fillText(leftTxt, G.LEFT, midY);
    x.textAlign = 'right';
    let rt = env.header.lesson || '';
    while (rt.length > 2 && x.measureText(rt).width > G.CW - lw - 40) rt = rt.slice(0, -2).replace(/\s+$/, '') + '…';
    x.fillText(rt, G.RIGHT, midY);
    x.fillStyle = P.rule; x.fillRect(G.LEFT, G.hdrLine, G.CW, 2);
    leaf.items.forEach(it => drawItem(x, it, env));
    /* التذييل */
    const fk = Math.min(s, 1.35);
    x.fillStyle = P.rule; x.fillRect(G.LEFT, G.footY, G.CW, 2);
    x.textBaseline = 'alphabetic'; x.textAlign = 'right'; x.fillStyle = P.footNum; x.font = '700 ' + r(28 * fk) + 'px ' + env.FONT;
    x.fillText(env.footer.total ? 'صفحة ' + env.digits(env.footer.pageNo) + ' من ' + env.digits(env.footer.total) : 'صفحة ' + env.digits(env.footer.pageNo), G.RIGHT, G.PH - 30);
    const src = sourceLabel(leaf.sources, env.digits);
    if (src) { x.textAlign = 'left'; x.fillStyle = P.muted; x.font = '600 ' + r(23 * fk) + 'px ' + env.FONT; x.fillText(src, G.LEFT, G.PH - 32); }
  }

  /* «المصدر: ص ٢٣» أو «المصدر: ص ٢٣–٢٤»، وصفحات المسرد (المفردات) تُذكر منفصلة: «المصدر: المسرد ص ٢٦٨–٢٧٤» */
  function sourceLabel(sources, digits) {
    const all = (sources || []).filter(Boolean).sort((a, b) => a - b);
    const span = ps => ps.length ? (ps[0] === ps[ps.length - 1] ? digits(ps[0]) : digits(ps[0]) + '–' + digits(ps[ps.length - 1])) : '';
    const book = all.filter(p => p < 260), gl = all.filter(p => p >= 260);
    const parts = [];
    if (book.length) parts.push('ص ' + span(book));
    if (gl.length) parts.push('المسرد ص ' + span(gl));
    return parts.length ? 'المصدر: ' + parts.join(' · ') : '';
  }

  /* ------------------------------ التدقيق ------------------------------ */
  /* يعيد قائمة بكل تجاوز: سطر أعرض من مساحته، أو وحدة تتجاوز أسفل المتن، أو حروف تتجاوز ارتفاع سطرها */
  function audit(blocks, ctx, opts) {
    const res = paginate(blocks, ctx, opts), G = res.geom, S = styles(opts.s, opts.FONT), issues = res.overflow.map(o => Object.assign({ type: 'bottom' }, o));
    const M = makeMeasure(ctx);
    const check = (txt, font, maxW, lh, where) => {
      M.setFont(font); ctx.font = font; ctx.direction = 'rtl'; ctx.textBaseline = 'middle';
      const w = ctx.measureText(txt).width;
      if (w > maxW + 0.5) issues.push({ type: 'width', where: where, w: Math.round(w), maxW: Math.round(maxW), text: txt.slice(0, 40) });
      const m = ctx.measureText(txt);
      if (m.actualBoundingBoxAscent != null && (m.actualBoundingBoxAscent > lh / 2 + 1 || m.actualBoundingBoxDescent > lh / 2 + 1)) issues.push({ type: 'lineHeight', where: where, asc: Math.round(m.actualBoundingBoxAscent), desc: Math.round(m.actualBoundingBoxDescent), lh: lh, text: txt.slice(0, 30) });
    };
    const pad = r(22 * G.s), bar = r(8 * Math.min(G.s, 1.4));
    res.leaves.forEach((leaf, li) => leaf.items.forEach(it => {
      const u = it.u, wh = 'leaf ' + (li + 1) + ' ' + u.kind;
      if (it.y + u.h > G.BOTTOM + 0.5) issues.push({ type: 'bottom', where: wh });
      if (u.kind === 'line') check(u.text, u.st.font, G.CW - u.indent, u.st.lh, wh);
      if (u.kind === 'card') u.lines.forEach(l => check(l, (u.lineSt || S.box).font, G.CW - pad * 2 - bar, (u.lineSt || S.box).lh, wh));
      if (u.kind === 'trow') u.cells.forEach((items, ci) => items.forEach(itm => itm.lines.forEach(l => check(l, u.st.font, u.widths[ci] - u.cellPad * 2 - (itm.bullet ? r(22 * G.s) : 0), u.st.lh, wh))));
      if (u.kind === 'heading') u.ar.forEach(l => check(l, u.st.font, G.CW, u.st.lh, wh));
      if (u.kind === 'tcard') u.parts.forEach(pt => { pt.label.forEach(l => check(l, S.tblB.font, G.CW - u.cellPad * 2, S.tblB.lh, wh)); pt.items.forEach(itm => itm.lines.forEach(l => check(l, S.tbl.font, G.CW - u.cellPad * 2 - (itm.bullet ? r(22 * G.s) : 0), S.tbl.lh, wh))); });
      if (u.kind === 'kpitem') u.lines.forEach(l => check(l, S.box.font, G.CW - pad * 2 - r(30 * G.s), S.box.lh, wh));
      if (u.kind === 'obullet') u.lines.forEach(l => check(l, S.body.font, G.CW - r(40 * G.s), S.body.lh, wh));
      if (u.kind === 'otitle') u.lines.forEach(l => check(l, S.title.font, G.CW, S.title.lh, wh));
      if (u.kind === 'vocab') u.lines.forEach(l => check(l, S.box.font, G.CW - pad * 2, S.box.lh, wh));
    }));
    return { leaves: res.leaves.length, issues: issues, splits: res.splits };
  }

  /* ألوان قالب الكتاب الداكن (ورق كريمي دافئ بحبر داكن). كل لون نص يحقق WCAG AA على الورق وعلى خلفيات البطاقات
     (يتحقق منها tests/bio21-pager.test.js) */
  function palette() {
    return {
      paper0: '#EFE6D0', paper1: '#E6DBC2',
      ink: '#2A2418', title: '#2A2418', h1: '#1F4D3A', h2: '#7A2E12', en: '#3F4F46', muted: '#5B5243', running: '#4A4234',
      rule: 'rgba(31,77,58,0.28)', ruleFade: 'rgba(31,77,58,0)',
      cardBg: 'rgba(31,77,58,0.09)', cardBar: '#1F4D3A', cardHead: '#1F4D3A',
      exBg: 'rgba(201,162,75,0.20)', exBar: '#A87A22', exHead: '#6E4A0C',
      figBg: 'rgba(42,36,24,0.035)', figBar: '#7A6A4A', figStroke: 'rgba(42,36,24,0.30)', figHead: '#5A4A2A',
      thBg: '#1F4D3A', thTxt: '#FFF8E8', thRule: 'rgba(255,248,232,0.35)', tdBg: 'rgba(255,252,244,0.45)', tdZebra: 'rgba(31,77,58,0.07)', tdRule: 'rgba(31,77,58,0.22)',
      kpBg: '#D3CFB9', kpHead: '#1F4D3A', kpDot: '#2f7a5b',
      vocBg: 'rgba(31,77,58,0.06)', bullet: '#2f7a5b', footNum: '#1F4D3A'
    };
  }

  const api = { palette: palette, tokens: tokens, isolate: isolate, wrap: wrap, makeMeasure: makeMeasure, geometry: geometry, styles: styles, paginate: paginate, drawLeaf: drawLeaf, audit: audit, sourceLabel: sourceLabel };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BioLessonPager = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null));
