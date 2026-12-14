/* =====================================================================
 * biology-ksa (محرك مشترك لكل المقررات) — js/book3d/label-layout.js
 * تخطيط التسميات الخارجية (Boundary Labeling) بلا تقاطعات بالبناء:
 *  - عمودان على جانبي المجسم؛ يُقسَّم الجزء حسب ترتيب نقاط التثبيت أفقياً (أصغر x يساراً)
 *    فلا يمكن لخط من العمود الأيسر أن يقطع خطاً من العمود الأيمن.
 *  - داخل كل عمود: تُرتَّب البطاقات حسب y ثم تُزال أي تقاطعات متبقية بتبديل الخانات (2-opt)؛
 *    كل تبديل يُقصّر مجموع الأطوال فيتوقف حتماً، والنتيجة خالية من التقاطع (مطابقة أقصر طول).
 *  - خطوط بانحناءة واحدة: قطعة مائلة من نقطة التثبيت إلى نقطة الانحناء ثم قطعة أفقية قصيرة إلى البطاقة.
 * دالة نقية بلا DOM ولا Three.js (قابلة للاختبار في Node).
 * ===================================================================== */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BioLabelLayout = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function orient(ax, ay, bx, by, cx, cy) { const v = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); return v > 1e-9 ? 1 : v < -1e-9 ? -1 : 0; }
  /* تقاطع حقيقي بين قطعتين (التلامس عند طرف مشترك لا يُعد تقاطعاً) */
  function segmentsCross(a, b) {
    const o1 = orient(a[0], a[1], a[2], a[3], b[0], b[1]), o2 = orient(a[0], a[1], a[2], a[3], b[2], b[3]);
    const o3 = orient(b[0], b[1], b[2], b[3], a[0], a[1]), o4 = orient(b[0], b[1], b[2], b[3], a[2], a[3]);
    return o1 * o2 < 0 && o3 * o4 < 0;
  }
  /* عدد التقاطعات بين مجموعة خطوط إرشادية (كل خط = قائمة نقاط) */
  function countCrossings(polys) {
    let n = 0;
    for (let i = 0; i < polys.length; i++) for (let j = i + 1; j < polys.length; j++) {
      const A = polys[i], B = polys[j];
      for (let p = 0; p < A.length - 1; p++) for (let q = 0; q < B.length - 1; q++) {
        if (segmentsCross([A[p][0], A[p][1], A[p + 1][0], A[p + 1][1]], [B[q][0], B[q][1], B[q + 1][0], B[q + 1][1]])) n++;
      }
    }
    return n;
  }

  /* توزيع خانات عمود واحد حول المواضع المرغوبة دون تداخل، مع الحفاظ على الترتيب */
  function packSlots(want, h, gap, top, bottom) {
    const n = want.length, ys = new Array(n), step = h + gap;
    for (let i = 0; i < n; i++) ys[i] = Math.max(want[i] - h / 2, i ? ys[i - 1] + step : top);
    if (n && ys[n - 1] + h > bottom) {
      ys[n - 1] = bottom - h;
      for (let i = n - 2; i >= 0; i--) ys[i] = Math.min(ys[i], ys[i + 1] - step);
      /* إن لم يتسع العمود: نوزّعه بالتساوي داخل الحدود (كثيف) */
      if (ys[0] < top) { const s = n > 1 ? Math.max((bottom - top - h) / (n - 1), 0) : 0; for (let i = 0; i < n; i++) ys[i] = top + i * s; }
    }
    return ys;
  }

  /* عمود واحد: items مرتبة حسب y؛ bx = خط الانحناء؛ النتيجة: لكل بند خانة (y أعلى البطاقة) */
  function layoutColumn(items, o) {
    const n = items.length; if (!n) return;
    const h = items.reduce((m, it) => Math.max(m, it.h), 0);
    items.sort((a, b) => (a.y - b.y) || (a.x - b.x));
    const ys = packSlots(items.map(it => it.y), h, o.gap, o.top, o.bottom);
    /* إسناد أولي حسب الترتيب ثم إزالة التقاطعات بالتبديل */
    const slot = items.map((_, i) => i);
    const seg = i => [items[i].x, items[i].y, o.bx, ys[slot[i]] + h / 2];
    let guard = n * n * 4 + 8, changed = true;
    while (changed && guard-- > 0) {
      changed = false;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        if (segmentsCross(seg(i), seg(j))) { const t = slot[i]; slot[i] = slot[j]; slot[j] = t; changed = true; }
      }
    }
    items.forEach((it, i) => { it.slotY = ys[slot[i]] + (h - it.h) / 2; it.cy = ys[slot[i]] + h / 2; });
  }

  /**
   * layout(anchors, opt)
   * anchors: [{ id, x, y, w, h }]  (نقطة التثبيت على الشاشة + مقاس البطاقة)
   * opt: { box:{x0,y0,x1,y1} صندوق المجسم، area:{x0,y0,x1,y1} المنطقة المسموحة، pad، gap، elbow، prevSplit }
   * النتيجة: { items:[{ id, side, lx, ly, bx, by, px, py }], split, dense }
   *   lx,ly: الزاوية العليا للبطاقة؛ (bx,by) نقطة الانحناء؛ (px,py) منفذ البطاقة
   */
  function layout(anchors, opt) {
    const box = opt.box, area = opt.area, pad = opt.pad != null ? opt.pad : 18, gap = opt.gap != null ? opt.gap : 6;
    const elbow = Math.min(opt.elbow != null ? opt.elbow : 12, Math.max(pad - 4, 0));
    const list = anchors.map(a => ({ id: a.id, x: a.x, y: a.y, w: a.w, h: a.h }));
    const byX = list.slice().sort((a, b) => (a.x - b.x) || (a.y - b.y));
    const n = byX.length;
    const roomL = box.x0 - pad - area.x0, roomR = area.x1 - (box.x1 + pad);
    const capH = Math.max(area.y1 - area.y0, 1);
    const hMax = list.reduce((m, a) => Math.max(m, a.h), 0);
    const cap = Math.max(1, Math.floor((capH + gap) / (hMax + gap)));
    /* التقسيم الطبيعي حول مركز نقاط التثبيت (لا مركز الصندوق) كي لا يميل كل شيء لجهة واحدة
       حين يمتد جزء طويل (كالسوط) بعيداً إلى أحد الجانبين */
    const cx = n ? list.reduce((s, a) => s + a.x, 0) / n : (box.x0 + box.x1) / 2;
    let natural = 0; byX.forEach(a => { if (a.x < cx) natural++; });
    /* تكلفة كل تقسيم: عدم الاتساع (عرضاً/ارتفاعاً) ثم البعد عن التقسيم الطبيعي */
    const cost = k => {
      let c = 0;
      for (let i = 0; i < n; i++) { const r = i < k ? roomL : roomR; if (byX[i].w > r) c += 1000 + (byX[i].w - r); }
      if (k > cap) c += 400 * (k - cap); if (n - k > cap) c += 400 * (n - k - cap);
      return c + Math.abs(k - natural) * 3;
    };
    let best = natural, bc = cost(natural);
    for (let k = 0; k <= n; k++) { const c = cost(k); if (c < bc - 1e-9) { bc = c; best = k; } }
    /* ثبات الإطار: نُبقي التقسيم السابق ما دام مقبولاً بقدر قريب من الأفضل */
    if (opt.prevSplit != null && opt.prevSplit >= 0 && opt.prevSplit <= n && cost(opt.prevSplit) <= bc + 4) best = opt.prevSplit;
    const L = byX.slice(0, best), R = byX.slice(best);
    const top = area.y0, bottom = area.y1;
    const bxL = box.x0 - pad + elbow, bxR = box.x1 + pad - elbow;
    layoutColumn(L, { bx: bxL, gap: gap, top: top, bottom: bottom });
    layoutColumn(R, { bx: bxR, gap: gap, top: top, bottom: bottom });
    const out = [];
    L.forEach(it => out.push({ id: it.id, side: -1, lx: box.x0 - pad - it.w, ly: it.slotY, bx: bxL, by: it.cy, px: box.x0 - pad, py: it.cy, ax: it.x, ay: it.y }));
    R.forEach(it => out.push({ id: it.id, side: 1, lx: box.x1 + pad, ly: it.slotY, bx: bxR, by: it.cy, px: box.x1 + pad, py: it.cy, ax: it.x, ay: it.y }));
    return { items: out, split: best, dense: L.length > cap || R.length > cap };
  }

  /* خطوط النتيجة كقوائم نقاط (للاختبار والرسم) */
  function leaders(res) { return res.items.map(it => [[it.ax, it.ay], [it.bx, it.by], [it.px, it.py]]); }

  return { layout: layout, leaders: leaders, countCrossings: countCrossings, segmentsCross: segmentsCross, packSlots: packSlots };
});
