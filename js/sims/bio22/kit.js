/* =====================================================================
 * biology-ksa — js/sims/bio22/kit.js
 * العدة المشتركة لتجارب «الأحياء 2-2»: ألوان السمتين، تبويبات، منزلقات، أزرار اختيار، لوحة رسم، وخاتمة من الكتاب.
 * القواعد: RTL، أهداف لمس ≥ 40px، لوحة مفاتيح، ثبات مع prefers-reduced-motion، ولا عمل والتجربة مخفية.
 *
 *   K.h(tag, attrs, ...children)       عنصر DOM (النص عبر textContent دائماً)
 *   K.lab(el, {title, goal})           رأس التجربة (العنوان والهدف)؛ يعيد جسم التجربة
 *   K.tabs(parent, [{label, mount}])   تبويبات داخل التجربة؛ كل mount(box) يعيد دالة تنظيف اختيارية
 *   K.choice(parent, {label, options:[{value,label}], value, onChange})   أزرار اختيار (radiogroup)، يعيد {set}
 *   K.slider(parent, {label, min, max, step, value, format, onInput})     منزلق، يعيد {set, input}
 *   K.button(parent, label, onClick, {primary})
 *   K.row(parent) صف مرن، K.stats(parent, [label…]) بطاقات قيم يعيد [set…]
 *   K.canvas(parent, {height, alt, draw(ctx, w, h, t, dt, C), animate})   لوحة رسم؛ يعيد {redraw, setAlt, play, el}
 *       draw بوحدات CSS، وt زمن الحركة بالثواني (يتوقف مع الإخفاء). مع تقليل الحركة t ثابت ويُرسم عند redraw فقط.
 *   K.text(ctx, str, x, y, {size, weight, color, align, max})             نص عربي على اللوحة
 *   K.feedback(parent)                 سطر نتيجة حي (aria-live)؛ يعيد set(نص, 'ok'|'bad'|'')
 *   K.conclusion(parent, نص, صفحة)     خاتمة من الكتاب بصفحتها
 *   K.sketch(parent)                   وسم «رسم توضيحي»
 *   K.colors()                         ألوان السمة الحالية، K.reduced() تقليل الحركة، K.onCleanup(fn)
 * ===================================================================== */
(function () {
  'use strict';
  const L = window.BioLabs22; if (!L || L.kit) return;
  const CSS = `
.lab22-wait{padding:26px 12px;text-align:center;color:var(--ui-muted);font-size:.9rem}
.lab22{display:flex;flex-direction:column;gap:12px;color:var(--ui-text);direction:rtl;font-size:.92rem;line-height:1.7}
.lab22 h4{margin:0;font-size:1.02rem;font-weight:800;line-height:1.5}
.lab22-goal{margin:0;color:var(--ui-muted);font-size:.86rem}
.lab22-body,.lab22-box{display:flex;flex-direction:column;gap:12px;min-width:0}
.lab22-tabs{display:flex;gap:4px;padding:4px;border-radius:14px;background:var(--ui-field);border:1px solid var(--ui-border);overflow-x:auto;scrollbar-width:none}
.lab22-tabs button{flex:1 0 auto;min-height:40px;padding:4px 12px;border:0;border-radius:11px;background:transparent;font-weight:700;font-size:.84rem;color:var(--ui-muted)}
.lab22-tabs button[aria-selected="true"]{background:var(--ui-accent);color:#031018}
.lab22-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.lab22-label{font-weight:700;font-size:.84rem;margin-bottom:4px;display:block}
.lab22 .lab22-btn{min-height:40px;min-width:40px;padding:4px 13px;border-radius:12px;border:1px solid var(--ui-border);background:var(--ui-field);font-weight:700;font-size:.86rem;transition:background .2s,border-color .2s}
.lab22 .lab22-btn:hover:not(:disabled){background:var(--ui-hover);border-color:rgba(16,185,129,.55)}
.lab22 .lab22-btn[aria-checked="true"],.lab22 .lab22-btn[aria-pressed="true"]{background:var(--ui-accent-soft);border-color:#10b981;box-shadow:inset 0 0 0 1px #10b981}
.lab22 .lab22-btn.is-primary{background:var(--ui-accent);color:#031018;border-color:transparent}
.lab22 .lab22-btn:disabled{opacity:.45;cursor:not-allowed}
.lab22-slider{display:block}
.lab22-slider span{display:flex;justify-content:space-between;gap:8px;font-weight:700;font-size:.84rem}
.lab22-slider output{color:var(--ui-ok);font-weight:800}
.lab22-slider input{width:100%;height:32px;margin:0;accent-color:#10b981;cursor:pointer}
.lab22-canvas{position:relative;border-radius:16px;overflow:hidden;border:1px solid var(--ui-border);background:var(--ui-field)}
.lab22-canvas canvas{display:block;width:100%}
.lab22-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:6px}
.lab22-stats div{padding:7px 9px;border-radius:12px;background:var(--ui-field);border:1px solid var(--ui-border)}
.lab22-stats span{display:block;font-size:.76rem;color:var(--ui-muted)}
.lab22-stats strong{font-size:.94rem}
.lab22-fb{margin:0;padding:9px 12px;border-radius:12px;background:var(--ui-hover);border-inline-start:4px solid var(--ui-sky);min-height:44px}
.lab22-fb.is-ok{border-color:var(--ui-ok)}.lab22-fb.is-bad{border-color:var(--ui-bad)}
.lab22-end{margin:0;padding:10px 12px;border-radius:12px;background:var(--ui-accent-soft);border:1px solid var(--ui-border)}
.lab22-end b{display:block;font-size:.8rem}
.lab22-src{color:var(--ui-muted);font-size:.78rem;white-space:nowrap}
.lab22-sketch{align-self:flex-start;font-size:.74rem;font-weight:700;color:var(--ui-muted);border:1px dashed var(--ui-border);border-radius:8px;padding:1px 8px}
.lab22 table{width:100%;border-collapse:collapse;font-size:.84rem}
.lab22 th,.lab22 td{border:1px solid var(--ui-border);padding:6px 7px;text-align:center}
.lab22 th{background:var(--ui-field);font-weight:800}
@media (prefers-reduced-motion:reduce){.lab22 *{transition:none!important}}`;
  if (!document.getElementById('lab22-css')) { const s = document.createElement('style'); s.id = 'lab22-css'; s.textContent = CSS; document.head.appendChild(s); }

  const FONT = '"Cairo","Tajawal",system-ui,"Segoe UI",sans-serif';
  const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const reduced = () => !!mq.matches;
  let uid = 0, bag = null;   /* bag: دوال تنظيف النطاق الجاري تركيبه */

  const THEMES = {
    dark: { theme: 'dark', bg0: '#0a2230', bg1: '#061620', ink: '#e8f4f1', muted: '#94b3ae', line: 'rgba(255,255,255,.22)', faint: 'rgba(255,255,255,.08)', panel: 'rgba(255,255,255,.07)',
      green: '#34d399', sky: '#38bdf8', amber: '#fbbf24', red: '#fb7185', violet: '#b69cff', orange: '#fb923c', teal: '#2dd4bf', pink: '#f9a8d4' },
    light: { theme: 'light', bg0: '#f4fbfa', bg1: '#e4f1f1', ink: '#08262f', muted: '#46686e', line: 'rgba(7,48,58,.3)', faint: 'rgba(7,48,58,.09)', panel: 'rgba(7,48,58,.06)',
      green: '#047857', sky: '#0369a1', amber: '#a16207', red: '#be123c', violet: '#6d3fd1', orange: '#c2410c', teal: '#0f766e', pink: '#be185d' }
  };
  const colors = () => THEMES[document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'];

  function h(tag, attrs) {
    const e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(k => {
      const v = attrs[k]; if (v === undefined || v === null || v === false) return;
      if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (k === 'text') e.textContent = v; else if (k === 'class') e.className = v;
      else e.setAttribute(k, v === true ? '' : v);
    });
    for (let i = 2; i < arguments.length; i++) { const c = arguments[i]; if (c !== null && c !== undefined) e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); }
    return e;
  }
  const onCleanup = fn => { if (bag) bag.push(fn); };
  /* تركيب ضمن نطاق تنظيف مستقل */
  function scope(fn) {
    const prev = bag, mine = []; bag = mine; let r;
    try { r = fn(); } finally { bag = prev; }
    if (typeof r === 'function') mine.push(r);
    let done = false;
    return () => { if (done) return; done = true; mine.splice(0).reverse().forEach(f => { try { f(); } catch (e) { console.error('[bio22-labs]', e); } }); };
  }
  function on(target, ev, fn, opt) { target.addEventListener(ev, fn, opt); onCleanup(() => target.removeEventListener(ev, fn, opt)); }

  function lab(el, o) {
    const body = h('div', { class: 'lab22-body' });
    el.appendChild(h('div', { class: 'lab22' }, h('h4', { text: o.title }), o.goal ? h('p', { class: 'lab22-goal' }, h('b', { text: 'هدفك: ' }), o.goal) : null, body));
    return body;
  }
  /* حركة الأسهم داخل مجموعة أزرار (RTL: اليسار = التالي) */
  function roving(list, pick) {
    return e => {
      const i = list.indexOf(e.currentTarget), d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key];
      let n = d ? (i + d + list.length) % list.length : e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : -1;
      if (n < 0) return; e.preventDefault(); e.stopPropagation(); pick(n); list[n].focus();
    };
  }
  function tabs(parent, items) {
    const id = 'lab22-t' + (++uid), bar = h('div', { class: 'lab22-tabs', role: 'tablist' }), box = h('div', { class: 'lab22-box', role: 'tabpanel', id: id + '-p' }), btns = [];
    let off = null, cur = -1;
    const pick = i => {
      if (i === cur) return; cur = i; if (off) off(); box.textContent = '';
      btns.forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
      box.setAttribute('aria-labelledby', id + '-' + i); off = scope(() => items[i].mount(box));
    };
    items.forEach((it, i) => btns.push(bar.appendChild(h('button', { type: 'button', role: 'tab', id: id + '-' + i, 'aria-controls': id + '-p', text: it.label, onclick: () => pick(i) }))));
    btns.forEach(b => b.addEventListener('keydown', roving(btns, pick)));
    parent.appendChild(bar); parent.appendChild(box); onCleanup(() => off && off()); pick(0);
    return { pick: pick };
  }
  const row = parent => parent.appendChild(h('div', { class: 'lab22-row' }));
  function button(parent, label, fn, o) { return parent.appendChild(h('button', { type: 'button', class: 'lab22-btn' + (o && o.primary ? ' is-primary' : ''), text: label, onclick: fn })); }
  function choice(parent, o) {
    const id = 'lab22-c' + (++uid), g = h('div', { class: 'lab22-row', role: 'radiogroup', 'aria-labelledby': id }), btns = [];
    const mark = v => btns.forEach((b, i) => { const s = o.options[i].value === v; b.setAttribute('aria-checked', String(s)); b.tabIndex = s ? 0 : -1; });
    const pick = i => { mark(o.options[i].value); if (o.onChange) o.onChange(o.options[i].value); };
    o.options.forEach((op, i) => btns.push(g.appendChild(h('button', { type: 'button', role: 'radio', class: 'lab22-btn', text: op.label, onclick: () => pick(i) }))));
    btns.forEach(b => b.addEventListener('keydown', roving(btns, pick)));
    parent.appendChild(h('div', {}, h('span', { class: 'lab22-label', id: id, text: o.label }), g));
    mark(o.value); if (o.value === undefined && btns[0]) btns[0].tabIndex = 0;
    return { set: mark, buttons: btns };
  }
  function slider(parent, o) {
    const fmt = o.format || String, out = h('output', { text: fmt(o.value) });
    const inp = h('input', { type: 'range', min: o.min, max: o.max, step: o.step || 1, value: o.value, 'aria-label': o.label });
    const sync = () => { out.textContent = fmt(+inp.value); inp.setAttribute('aria-valuetext', fmt(+inp.value)); };
    inp.addEventListener('input', () => { sync(); if (o.onInput) o.onInput(+inp.value); }); sync();
    /* أسهم المنزلق لا تصل إلى تقليب صفحات الكتاب */
    inp.addEventListener('keydown', e => e.stopPropagation());
    parent.appendChild(h('label', { class: 'lab22-slider' }, h('span', {}, o.label, out), inp));
    return { input: inp, set: v => { inp.value = v; sync(); } };
  }
  function stats(parent, labels) {
    const g = parent.appendChild(h('div', { class: 'lab22-stats' }));
    return labels.map(l => { const s = h('strong', { text: '—' }); g.appendChild(h('div', {}, h('span', { text: l }), s)); return v => { s.textContent = v; }; });
  }
  function feedback(parent) {
    const p = parent.appendChild(h('p', { class: 'lab22-fb', role: 'status', 'aria-live': 'polite' }));
    return (t, kind) => { if (p.textContent !== t) p.textContent = t; p.className = 'lab22-fb' + (kind ? ' is-' + kind : ''); };
  }
  function conclusion(parent, text, page) {
    return parent.appendChild(h('p', { class: 'lab22-end' }, h('b', { text: 'الخلاصة من الكتاب' }), text + ' ', h('span', { class: 'lab22-src', text: '(ص ' + page + ')' })));
  }
  const sketch = parent => parent.appendChild(h('span', { class: 'lab22-sketch', text: 'رسم توضيحي' }));

  function canvas(parent, o) {
    const cv = h('canvas', { role: 'img', 'aria-label': o.alt || '' }), box = parent.appendChild(h('div', { class: 'lab22-canvas' }, cv));
    const ctx = cv.getContext('2d'), H = o.height || 200; cv.style.height = H + 'px';
    let w = 0, raf = 0, t = 0, last = 0, seen = true, playing = o.animate !== false, dead = false;
    function paint(dt) {
      if (dead || !w) return;
      const d = Math.min(window.devicePixelRatio || 1, 2), W = Math.round(w * d), HH = Math.round(H * d);
      if (cv.width !== W || cv.height !== HH) { cv.width = W; cv.height = HH; }
      ctx.setTransform(d, 0, 0, d, 0, 0); ctx.globalAlpha = 1; ctx.setLineDash([]);
      const C = colors(), g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, C.bg0); g.addColorStop(1, C.bg1); ctx.fillStyle = g; ctx.fillRect(0, 0, w, H);
      ctx.save(); o.draw(ctx, w, H, t, dt || 0, C); ctx.restore();
    }
    const live = () => !dead && playing && seen && !document.hidden && !reduced() && cv.offsetParent !== null;
    function frame(now) {
      raf = 0; if (!live()) return;
      const dt = Math.min((now - last) / 1000, 0.05); last = now; t += dt; paint(dt); raf = requestAnimationFrame(frame);
    }
    function wake() { if (!raf && live()) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    const redraw = () => { if (!raf) paint(0); wake(); };
    const size = () => { const n = box.clientWidth; if (n && n !== w) { w = n; paint(0); } wake(); };
    const ro = window.ResizeObserver ? new ResizeObserver(size) : null; if (ro) ro.observe(box); else on(window, 'resize', size);
    const io = window.IntersectionObserver ? new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; if (seen) redraw(); }) : null; if (io) io.observe(box);
    const mo = new MutationObserver(redraw); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    on(document, 'visibilitychange', wake);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!dead) redraw(); });
    if (mq.addEventListener) on(mq, 'change', redraw);
    onCleanup(() => { dead = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); if (io) io.disconnect(); mo.disconnect(); cv.width = cv.height = 0; });
    size();
    return { el: cv, redraw: redraw, setAlt: a => cv.setAttribute('aria-label', a), play: v => { playing = !!v; wake(); }, time: v => { if (v !== undefined) t = v; return t; } };
  }
  function text(ctx, s, x, y, o) {
    o = o || {}; let sz = o.size || 12; ctx.direction = 'rtl'; ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.base || 'middle'; ctx.fillStyle = o.color || colors().ink;
    ctx.font = (o.weight || 700) + ' ' + sz + 'px ' + FONT;
    if (o.max) while (sz > 10 && ctx.measureText(s).width > o.max) { sz -= 0.5; ctx.font = (o.weight || 700) + ' ' + sz + 'px ' + FONT; }
    ctx.fillText(s, x, y);
  }
  const K = { h: h, lab: lab, tabs: tabs, choice: choice, slider: slider, button: button, row: row, stats: stats, canvas: canvas, text: text, feedback: feedback, conclusion: conclusion, sketch: sketch, colors: colors, reduced: reduced, onCleanup: onCleanup, on: on, FONT: FONT };
  K.mount = (el, def) => scope(() => def(el, K));
  L.kit = K;
})();
