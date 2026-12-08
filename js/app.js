(() => {
  'use strict';

  /* ========== أدوات مساعدة ========== */
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const body = document.body;
  const rootEl = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desktop = window.matchMedia('(min-width: 1100px)');

  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
  const plain = (v) => String(v ?? '').replace(/\[\[(.+?)\]\]/g, '$1');
  const num = (n) => Number(n).toLocaleString('ar-SA');
  const icon = (name) => `<svg><use href="#i-${name}"/></svg>`;

  const store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem('bio.' + key);
        return v === null ? fallback : JSON.parse(v);
      } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem('bio.' + key, JSON.stringify(value)); } catch (e) { /* التخزين غير متاح */ }
    }
  };

  const state = {
    course: null,
    lessons: [],
    index: -1,
    tab: 'learn',
    viewerOn: false,
    token: 0,
    progress: store.get('progress', {})
  };

  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  /* ========== البيانات ========== */
  const cache = {};
  function sourceOf(courseId) {
    const card = $$('[data-course]').find((c) => c.dataset.course === courseId);
    return card ? card.dataset.src : null;
  }
  function loadCourse(courseId) {
    const src = sourceOf(courseId);
    if (!src) return Promise.reject(new Error('المقرر غير متاح'));
    if (!cache[courseId]) {
      cache[courseId] = fetch(src, { cache: 'no-cache' })
        .then((r) => {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        })
        .catch((err) => {
          delete cache[courseId];
          throw err;
        });
    }
    return cache[courseId];
  }
  function flatten(course) {
    const list = [];
    (course.chapters || []).forEach((chapter, ci) => {
      (chapter.lessons || []).forEach((lesson) => list.push({ chapter, ci, lesson }));
    });
    return list;
  }

  /* ========== التقدم ========== */
  const keyOf = (courseId, lessonId) => `${courseId}/${lessonId}`;
  const recordOf = (courseId, lessonId) => state.progress[keyOf(courseId, lessonId)] || {};
  function saveRecord(courseId, lessonId, patch) {
    state.progress[keyOf(courseId, lessonId)] = { ...recordOf(courseId, lessonId), ...patch };
    store.set('progress', state.progress);
  }
  function courseProgress(courseId, list) {
    const done = list.filter((x) => recordOf(courseId, x.lesson.id).done).length;
    return { done, total: list.length, pct: list.length ? Math.round((done / list.length) * 100) : 0 };
  }
  const lessonUrl = (courseId, lessonId) => `#/lesson/${encodeURIComponent(courseId)}/${encodeURIComponent(lessonId)}`;

  /* ========== المصطلحات ========== */
  const norm = (s) => String(s ?? '')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي');
  const bare = (s) => norm(s).trim().replace(/^ال/, '');

  function findDefinition(name) {
    const current = state.lessons[state.index];
    const pools = [current && current.lesson.terms, ...state.lessons.map((x) => x.lesson.terms)];
    for (const terms of pools) {
      if (!terms) continue;
      const key = Object.keys(terms).find((k) => k === name || bare(k) === bare(name));
      if (key) return terms[key];
    }
    return null;
  }

  // يحوّل [[المصطلح]] إلى زر تفاعلي مع تأمين بقية النص
  function rich(text) {
    return String(text ?? '').split(/\[\[(.+?)\]\]/g).map((part, i) => {
      if (i % 2 === 0) return esc(part);
      return findDefinition(part)
        ? `<button type="button" class="term" data-term="${esc(part)}">${esc(part)}</button>`
        : esc(part);
    }).join('');
  }

  let popTrigger = null;
  function openPopover(btn) {
    if (popTrigger === btn) return closePopover();
    closePopover();
    const pop = $('#popover');
    $('#popTitle').textContent = btn.dataset.term;
    $('#popBody').textContent = plain(findDefinition(btn.dataset.term));
    pop.hidden = false;
    popTrigger = btn;
    btn.classList.add('open');

    const r = btn.getBoundingClientRect();
    const w = pop.offsetWidth;
    const h = pop.offsetHeight;
    let top = r.bottom + 10;
    if (top + h > window.innerHeight - 12) top = Math.max(12, r.top - h - 10);
    pop.style.top = top + 'px';
    pop.style.left = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), window.innerWidth - w - 12) + 'px';
  }
  function closePopover() {
    $('#popover').hidden = true;
    if (popTrigger) popTrigger.classList.remove('open');
    popTrigger = null;
  }

  /* ========== التوجيه ========== */
  function showView(name) {
    body.dataset.view = name;
    ['home', 'course', 'lesson'].forEach((v) => { $('#view-' + v).hidden = v !== name; });
    helix.toggle(name === 'home');
  }

  function stateBox(el, message, retry) {
    el.innerHTML = retry
      ? `<div class="state"><h2>تعذّر تحميل المحتوى</h2><p>${esc(message)}</p><button class="btn primary" data-act="retry">إعادة المحاولة</button></div>`
      : `<div class="state"><div class="spinner"></div><p>${esc(message)}</p></div>`;
  }

  async function route() {
    const token = ++state.token;
    const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map((p) => {
      try { return decodeURIComponent(p); } catch (e) { return p; }
    });
    const [page, courseId, lessonId] = parts;

    destroyViewer();
    closePopover();
    closeSearch();
    body.classList.remove('drawer-open');

    if (page !== 'course' && page !== 'lesson') {
      state.index = -1;
      body.classList.remove('focus');
      $('[data-act="focus"]').setAttribute('aria-pressed', 'false');
      $('#crumb').textContent = 'المملكة العربية السعودية';
      document.title = 'مناهج الأحياء السعودية | أ. وليد أمير العبدلي';
      showView('home');
      window.scrollTo(0, 0);
      refreshHome();
      return;
    }

    const view = $('#view-' + page);
    showView(page);
    stateBox(view, 'جارٍ تحميل المحتوى…');

    try {
      const course = await loadCourse(courseId);
      if (token !== state.token) return;
      state.course = course;
      state.courseId = courseId;
      state.lessons = flatten(course);

      if (page === 'course') {
        state.index = -1;
        renderCourse();
      } else {
        const i = state.lessons.findIndex((x) => String(x.lesson.id) === lessonId);
        if (i < 0) {
          location.replace('#/course/' + encodeURIComponent(courseId));
          return;
        }
        state.index = i;
        renderLesson();
      }
      window.scrollTo(0, 0);
      updateReadBar();
    } catch (err) {
      if (token !== state.token) return;
      console.error(err);
      stateBox(view, 'تحقق من الاتصال ومن وجود ملف البيانات ثم أعد المحاولة.', true);
    }
  }

  /* ========== الرئيسية ========== */
  async function refreshHome() {
    const last = store.get('last', null);
    const resume = $('#resumeBtn');
    if (last) {
      resume.href = lessonUrl(last.course, last.lesson);
      resume.hidden = false;
    }
    for (const card of $$('a[data-course]')) {
      try {
        const course = await loadCourse(card.dataset.course);
        const list = flatten(course);
        const p = courseProgress(card.dataset.course, list);
        $('.course-meta', card).textContent =
          `الفصول: ${num((course.chapters || []).length)} · الدروس: ${num(list.length)} · الإنجاز ${num(p.pct)}٪`;
        $('.bar i', card).style.width = p.pct + '%';
      } catch (e) { /* تبقى البطاقة بنصها الأصلي */ }
    }
  }

  /* ========== صفحة المقرر ========== */
  function renderCourse() {
    const { course, courseId, lessons } = state;
    const p = courseProgress(courseId, lessons);
    $('#crumb').textContent = course.title;
    document.title = `${course.title} | مناهج الأحياء`;
    $('#view-course').innerHTML = `
      <div class="course-hero">
        <h1>${esc(course.title)}</h1>
        <p>أنجزت ${num(p.done)} من ${num(p.total)} (${num(p.pct)}٪)</p>
        <div class="bar"><i style="width:${p.pct}%"></i></div>
      </div>
      ${(course.chapters || []).map((ch, ci) => `
        <div class="chapter">
          <h2><span class="chapter-num">${num(ci + 1)}</span>${esc(plain(ch.title))}</h2>
          <div class="lesson-grid">
            ${(ch.lessons || []).map((l) => `
              <a class="lesson-card reveal" href="${lessonUrl(courseId, l.id)}">
                <small>الدرس ${esc(l.id)}</small>
                <h3>${esc(plain(l.title))}</h3>
                <p>${esc(plain(l.mainIdea))}</p>
                ${recordOf(courseId, l.id).done ? '<span class="done-mark">✓ مكتمل</span>' : ''}
              </a>`).join('')}
          </div>
        </div>`).join('')}`;
    observe($('#view-course'));
  }

  /* ========== القائمة الجانبية ========== */
  function renderSidebar() {
    const { course, courseId, lessons, index } = state;
    const current = lessons[index];
    const p = courseProgress(courseId, lessons);
    $('#sideTitle').textContent = course.title;
    $('#sideProgressText').textContent = `الإنجاز ${num(p.pct)}٪`;
    $('#sideBar').style.width = p.pct + '%';
    $('#sideNav').innerHTML = (course.chapters || []).map((ch) => `
      <details ${ch === current.chapter ? 'open' : ''}>
        <summary>${esc(plain(ch.title))}</summary>
        ${(ch.lessons || []).map((l) => `
          <a href="${lessonUrl(courseId, l.id)}"
             class="${l === current.lesson ? 'active' : ''} ${recordOf(courseId, l.id).done ? 'done' : ''}">
            <span class="dot">${recordOf(courseId, l.id).done ? icon('check') : ''}</span>
            <span>${esc(plain(l.title))}</span>
          </a>`).join('')}
      </details>`).join('');
  }

  /* ========== الدرس ========== */
  const TABS = [
    { id: 'learn', icon: '📖', label: 'الشرح' },
    { id: 'lab', icon: '🔬', label: 'المختبر' },
    { id: 'review', icon: '🃏', label: 'المراجعة' },
    { id: 'quiz', icon: '🎯', label: 'الاختبار' }
  ];

  function renderLesson() {
    const { courseId, lessons, index } = state;
    const { chapter, lesson } = lessons[index];
    const prev = lessons[index - 1];
    const next = lessons[index + 1];
    state.tab = 'learn';

    $('#crumb').textContent = plain(lesson.title);
    document.title = `${plain(lesson.title)} | ${state.course.title}`;
    store.set('last', { course: courseId, lesson: lesson.id });

    $('#view-lesson').innerHTML = `
      <article class="studio">
        <header class="lesson-hero">
          <span class="kicker">${esc(plain(chapter.title))} · الدرس ${esc(lesson.id)}</span>
          <h1>${esc(plain(lesson.title))}</h1>
          ${lesson.mainIdea ? `<div class="main-idea"><b>الفكرة الرئيسية</b>${rich(lesson.mainIdea)}</div>` : ''}
          <ul class="goals">${(lesson.goals || []).map((g) => `<li>${icon('check')}<span>${rich(g)}</span></li>`).join('')}</ul>
        </header>

        <div class="tabs" role="tablist">
          ${TABS.map((t) => `
            <button type="button" class="tab" role="tab" id="tab-${t.id}" data-tab="${t.id}"
              aria-controls="panel-${t.id}" aria-selected="${t.id === 'learn'}">
              <span>${t.icon}</span>${t.label}
            </button>`).join('')}
        </div>

        ${TABS.map((t) => `<div class="tab-panel" role="tabpanel" id="panel-${t.id}" aria-labelledby="tab-${t.id}" ${t.id === 'learn' ? '' : 'hidden'}></div>`).join('')}

        <footer class="lesson-foot">
          <button type="button" class="btn primary complete-btn" data-act="complete"></button>
          <nav class="pager" aria-label="التنقل بين الدروس">
            ${next ? `<a class="next" href="${lessonUrl(courseId, next.lesson.id)}"><span><small>الدرس التالي</small><b>${esc(plain(next.lesson.title))}</b></span>${icon('next')}</a>` : ''}
            ${prev ? `<a class="prev" href="${lessonUrl(courseId, prev.lesson.id)}">${icon('prev')}<span><small>الدرس السابق</small><b>${esc(plain(prev.lesson.title))}</b></span></a>` : ''}
          </nav>
          <p class="hint">اختصارات: ← التالي · → السابق · / بحث · F تركيز · B القائمة</p>
        </footer>
      </article>`;

    renderLearn(lesson);
    renderLab(lesson);
    renderReview(lesson);
    renderQuiz(lesson);
    renderSidebar();
    paintComplete();
    observe($('#view-lesson'));
  }

  function renderLearn(lesson) {
    const sections = (lesson.sections || []).map((s) => `
      <section class="block">
        ${s.heading ? `<h2>${rich(s.heading)}</h2>` : ''}
        ${(s.paragraphs || []).map((p) => `<p>${rich(p)}</p>`).join('')}
        ${s.cards && s.cards.length ? `<div class="info-cards">${s.cards.map((c) => `
          <div class="info-card reveal">
            <span class="info-icon">${esc(c.icon)}</span>
            <h3>${rich(c.title)}</h3>
            <p>${rich(c.desc)}</p>
          </div>`).join('')}</div>` : ''}
      </section>`).join('');

    const cmp = lesson.comparison;
    const table = cmp && cmp.rows && cmp.rows.length ? `
      <div class="panel-card reveal">
        <header class="card-head"><span class="head-icon">⚖️</span><h3>${rich(cmp.title)}</h3></header>
        <div class="table-wrap"><table>
          <thead><tr>${(cmp.headers || []).map((h) => `<th>${rich(h)}</th>`).join('')}</tr></thead>
          <tbody>${cmp.rows.map((row) => `<tr>${row.map((cell, i) =>
            `<td data-label="${esc(plain((cmp.headers || [])[i]))}">${rich(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
        </table></div>
      </div>` : '';

    const tip = lesson.examTip
      ? `<aside class="exam-tip reveal"><span>💡</span><div><b>تنبيه للاختبار</b>${rich(lesson.examTip)}</div></aside>`
      : '';

    $('#panel-learn').innerHTML = sections + table + tip;
  }

  /* ========== المختبر ========== */
  function renderLab(lesson) {
    const panel = $('#panel-lab');
    panel.innerHTML = lesson.model3d ? `
      <div class="panel-card">
        <header class="card-head">
          <span class="head-icon">${lesson.model3d === 'dna' ? '🧬' : '🦠'}</span>
          <div><h3>${esc(plain(lesson.modelTitle))}</h3><p>اسحب للتدوير وقرّب للاستكشاف</p></div>
        </header>
        <div id="viewer3dMount"></div>
      </div>` : '';

    const tpl = lesson.lab && document.getElementById('tpl-' + lesson.lab);
    if (tpl) {
      panel.appendChild(tpl.content.cloneNode(true));
      if (lesson.lab === 'homeostasis') initHomeostasis(panel);
      if (lesson.lab === 'experiment') initExperiment(panel, lesson);
    }
    if (!panel.children.length) panel.innerHTML = '<p class="empty">لا يوجد مختبر لهذا الدرس.</p>';
  }

  function startViewer() {
    const entry = state.lessons[state.index];
    const mount = $('#viewer3dMount');
    if (!entry || !mount || state.viewerOn) return;
    const lesson = entry.lesson;
    const fail = () => { mount.innerHTML = '<div class="mount-msg">تعذّر تشغيل المجسم ثلاثي الأبعاد على هذا الجهاز.</div>'; };
    if (typeof window.initBio3DViewer !== 'function' && typeof initBio3DViewer !== 'function') return fail();
    state.viewerOn = true;
    // ننتظر إطاراً حتى تأخذ الحاوية أبعادها الفعلية
    requestAnimationFrame(() => {
      if (!state.viewerOn || !mount.isConnected) return;
      try {
        initBio3DViewer("viewer3dMount", lesson.model3d, lesson.modelTitle);
      } catch (err) {
        console.error(err);
        fail();
      }
    });
  }

  function destroyViewer() {
    if (!state.viewerOn) return;
    state.viewerOn = false;
    try {
      if (typeof destroyBio3DViewer === 'function') destroyBio3DViewer();
    } catch (err) { console.error(err); }
    const mount = $('#viewer3dMount');
    if (mount) mount.innerHTML = '';
  }

  function initHomeostasis(panel) {
    const sim = $('.sim', panel);
    const env = $('[data-in="env"]', sim);
    const dial = $('.dial', sim);
    const status = $('[data-out="status"]', sim);
    let activity = 0;
    const clamp = (v) => Math.max(0, Math.min(1, v));

    function update() {
      const t = Number(env.value);
      const load = (t - 24) / 18 + activity * 0.45;
      const meters = {
        sweat: clamp(load),
        shiver: clamp(-load),
        vessel: clamp(0.5 + load / 2),
        breath: clamp(0.2 + activity * 0.35 + Math.max(0, load) * 0.1)
      };
      Object.entries(meters).forEach(([k, v]) => { $(`[data-m="${k}"]`, sim).style.width = Math.round(v * 100) + '%'; });
      const bodyTemp = 37 + Math.max(-0.4, Math.min(0.6, load * 0.25));
      $('[data-out="env"]', sim).textContent = t + '°';
      $('[data-out="body"]', sim).textContent = bodyTemp.toFixed(1) + '°';
      const mode = load > 0.25 ? 'hot' : load < -0.25 ? 'cold' : 'ok';
      status.textContent = status.dataset[mode];
      dial.style.setProperty('--c', mode === 'hot' ? 'var(--gold)' : mode === 'cold' ? 'var(--cyan)' : 'var(--em)');
      dial.style.setProperty('--p', Math.round(clamp(0.5 + load / 3) * 100));
    }

    env.addEventListener('input', update);
    $('[data-in="activity"]', sim).addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      activity = Number(btn.dataset.v);
      $$('button', btn.parentElement).forEach((b) => b.classList.toggle('active', b === btn));
      update();
    });
    update();
  }

  function initExperiment(panel, lesson) {
    const book = $('.notebook', panel);
    const key = 'exp.' + keyOf(state.courseId, lesson.id);
    const saved = store.get(key, {});
    const areas = $$('textarea', book);

    function paint() {
      let filled = 0;
      areas.forEach((a) => {
        const has = a.value.trim().length > 0;
        a.closest('li').classList.toggle('filled', has);
        if (has) filled++;
      });
      $('[data-exp-bar]', book).style.width = (filled / areas.length) * 100 + '%';
    }
    areas.forEach((a) => {
      a.value = saved[a.dataset.k] || '';
      a.addEventListener('input', () => {
        saved[a.dataset.k] = a.value;
        store.set(key, saved);
        paint();
      });
    });
    $('[data-exp="copy"]', book).addEventListener('click', () => {
      const report = [plain(lesson.title), ...areas.map((a) => `${a.parentElement.firstChild.textContent.trim()}:\n${a.value.trim() || '—'}`)].join('\n\n');
      if (!navigator.clipboard) return toast('النسخ غير متاح في هذا المتصفح');
      navigator.clipboard.writeText(report).then(() => toast('تم نسخ التقرير'), () => toast('تعذّر النسخ'));
    });
    $('[data-exp="reset"]', book).addEventListener('click', () => {
      if (!window.confirm('هل تريد مسح كل ما كتبته؟')) return;
      areas.forEach((a) => { a.value = ''; delete saved[a.dataset.k]; });
      store.set(key, saved);
      paint();
    });
    paint();
  }

  /* ========== البطاقات والتقويم ========== */
  function renderReview(lesson) {
    const terms = Object.entries(lesson.terms || {});
    const qa = lesson.qa || [];
    const deck = terms.length ? `
      <div class="deck-head">
        <h2>بطاقات الاستذكار</h2>
        <div class="row-actions">
          <button type="button" class="btn ghost sm" data-act="shuffle">خلط</button>
          <button type="button" class="btn ghost sm" data-act="flip-all">قلب الكل</button>
        </div>
      </div>
      <div class="deck">${terms.map(([term, def]) => `
        <div class="flip" role="button" tabindex="0" aria-pressed="false">
          <div class="flip-inner">
            <div class="face front"><small>المصطلح</small><strong>${esc(term)}</strong><small>اضغط للقلب</small></div>
            <div class="face back" aria-hidden="true"><small>التعريف</small><p>${rich(def)}</p></div>
          </div>
        </div>`).join('')}
      </div>` : '';

    const answers = qa.length ? `
      <div class="deck-head"><h2>حلول التقويم</h2></div>
      ${qa.map((item, i) => `
        <details class="qa">
          <summary><span class="chapter-num">${num(i + 1)}</span><span>${rich(item.q)}</span></summary>
          <div class="answer">${rich(item.a)}</div>
        </details>`).join('')}` : '';

    $('#panel-review').innerHTML = deck + answers || '<p class="empty">لا توجد مراجعة لهذا الدرس بعد.</p>';
  }

  function setFlipped(card, flipped) {
    card.classList.toggle('flipped', flipped);
    card.setAttribute('aria-pressed', String(flipped));
    $('.front', card).setAttribute('aria-hidden', String(flipped));
    $('.back', card).setAttribute('aria-hidden', String(!flipped));
  }

  /* ========== الاختبار ========== */
  function renderQuiz(lesson) {
    const panel = $('#panel-quiz');
    const questions = lesson.quiz || [];
    if (!questions.length) {
      panel.innerHTML = '<p class="empty">لا يوجد اختبار لهذا الدرس بعد.</p>';
      return;
    }
    const letters = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];
    const courseId = state.courseId;
    let i = 0;
    let score = 0;

    function question() {
      const q = questions[i];
      panel.innerHTML = `
        <div class="panel-card">
          <div class="quiz-top"><span>السؤال ${num(i + 1)} من ${num(questions.length)}</span><span>النقاط: ${num(score)}</span></div>
          <div class="bar"><i style="width:${(i / questions.length) * 100}%"></i></div>
          <h3 class="quiz-q">${rich(q.question)}</h3>
          <div class="options">
            ${(q.options || []).map((o, k) => `
              <button type="button" class="option" data-k="${k}"><kbd>${letters[k] || k + 1}</kbd><span>${esc(plain(o.text))}</span></button>`).join('')}
          </div>
          <div class="feedback" aria-live="polite"></div>
        </div>`;

      const buttons = $$('.option', panel);
      buttons.forEach((btn) => btn.addEventListener('click', () => {
        const chosen = q.options[Number(btn.dataset.k)];
        buttons.forEach((b) => {
          b.disabled = true;
          if (q.options[Number(b.dataset.k)].correct) b.classList.add('right');
        });
        if (chosen.correct) score++;
        else btn.classList.add('wrong');
        const last = i === questions.length - 1;
        $('.feedback', panel).innerHTML = `
          <div class="explain"><b>${chosen.correct ? '✅ إجابة صحيحة' : '❌ إجابة غير صحيحة'}</b>${q.explain ? `<p>${rich(q.explain)}</p>` : ''}</div>
          <button type="button" class="btn primary">${last ? 'عرض النتيجة' : 'السؤال التالي'}</button>`;
        $('.feedback .btn', panel).addEventListener('click', () => {
          i++;
          if (i < questions.length) question();
          else result();
        });
      }));
    }

    function result() {
      const pct = Math.round((score / questions.length) * 100);
      const record = recordOf(courseId, lesson.id);
      const best = Math.max(pct, record.best || 0);
      saveRecord(courseId, lesson.id, { best, done: record.done || pct >= 60 });
      renderSidebar();
      paintComplete();
      panel.innerHTML = `
        <div class="panel-card result">
          <div class="dial" style="--p:${pct}"><div><b>${num(pct)}٪</b><small>${num(score)} من ${num(questions.length)}</small></div></div>
          <h3>${pct >= 90 ? 'أداء متميز 🏆' : pct >= 60 ? 'أحسنت، اجتزت الدرس 👏' : 'راجع الدرس وحاول مرة أخرى 💪'}</h3>
          <p class="hint">أفضل نتيجة لك: ${num(best)}٪</p>
          <button type="button" class="btn primary">إعادة الاختبار</button>
        </div>`;
      $('.btn', panel).addEventListener('click', () => { i = 0; score = 0; question(); });
    }

    question();
  }

  function paintComplete() {
    const btn = $('.complete-btn');
    const entry = state.lessons[state.index];
    if (!btn || !entry) return;
    const done = !!recordOf(state.courseId, entry.lesson.id).done;
    btn.classList.toggle('is-done', done);
    btn.textContent = done ? '✓ أتممت هذا الدرس' : 'تعليم الدرس كمكتمل';
  }

  function switchTab(id) {
    if (state.tab === id) return;
    if (state.tab === 'lab') destroyViewer();
    state.tab = id;
    closePopover();
    $$('.tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === id)));
    $$('.tab-panel').forEach((p) => { p.hidden = p.id !== 'panel-' + id; });
    if (id === 'lab') startViewer();
    const panel = $('#panel-' + id);
    if (panel.getBoundingClientRect().top < 0) panel.scrollIntoView();
    updateReadBar();
  }

  /* ========== البحث الفوري ========== */
  let searchIndex = null;
  let searchSel = 0;

  async function buildSearchIndex() {
    const items = [];
    for (const card of $$('a[data-course]')) {
      const courseId = card.dataset.course;
      const course = await loadCourse(courseId);
      flatten(course).forEach(({ chapter, lesson }) => {
        const url = lessonUrl(courseId, lesson.id);
        const where = `${course.title} · ${plain(chapter.title)}`;
        const add = (kind, title, text) => items.push({
          url, where: `${kind} · ${where}`, title: plain(title), text: plain(text),
          nt: norm(plain(title)), nx: norm(plain(text))
        });
        const content = (lesson.sections || []).flatMap((s) => [
          s.heading, ...(s.paragraphs || []), ...(s.cards || []).flatMap((c) => [c.title, c.desc])
        ]).filter(Boolean).join(' ');
        add('درس', lesson.title, `${lesson.mainIdea || ''} ${content}`);
        Object.entries(lesson.terms || {}).forEach(([t, d]) => add('مصطلح', t, d));
        (lesson.qa || []).forEach((x) => add('سؤال', x.q, x.a));
      });
    }
    return items;
  }

  // يظلل الكلمة المطابقة حتى مع اختلاف الهمزات والتشكيل
  function highlight(text, query, around) {
    const map = [];
    let flat = '';
    for (let i = 0; i < text.length; i++) {
      const n = norm(text[i]);
      for (let j = 0; j < n.length; j++) map.push(i);
      flat += n;
    }
    const at = flat.indexOf(query);
    if (at < 0) return esc(around ? text.slice(0, around * 2) : text);
    const a = map[at];
    const b = map[at + query.length - 1] + 1;
    const from = around ? Math.max(0, a - around) : 0;
    const to = around ? b + around : text.length;
    return `${from ? '…' : ''}${esc(text.slice(from, a))}<mark>${esc(text.slice(a, b))}</mark>${esc(text.slice(b, to))}${to < text.length ? '…' : ''}`;
  }

  function runSearch() {
    const box = $('#searchResults');
    const q = norm($('#searchInput').value.trim());
    searchSel = 0;
    if (!searchIndex) return;
    if (q.length < 2) {
      box.innerHTML = '<p class="empty">اكتب حرفين على الأقل للبحث</p>';
      return;
    }
    const hits = searchIndex
      .map((item) => ({ item, rank: item.nt.includes(q) ? 0 : item.nx.includes(q) ? 1 : 2 }))
      .filter((h) => h.rank < 2)
      .sort((a, b) => a.rank - b.rank)
      .slice(0, 25);
    box.innerHTML = hits.length ? hits.map(({ item }, i) => `
      <a class="result-item ${i === 0 ? 'sel' : ''}" href="${item.url}">
        <small>${esc(item.where)}</small>
        <b>${highlight(item.title, q)}</b>
        <p>${highlight(item.text, q, 50)}</p>
      </a>`).join('') : '<p class="empty">لا توجد نتائج مطابقة</p>';
  }

  async function openSearch() {
    closePopover();
    body.classList.remove('drawer-open');
    $('#searchOverlay').hidden = false;
    const input = $('#searchInput');
    input.value = '';
    input.focus();
    if (!searchIndex) {
      $('#searchResults').innerHTML = '<p class="empty">جارٍ تجهيز البحث…</p>';
      try {
        searchIndex = await buildSearchIndex();
      } catch (e) {
        $('#searchResults').innerHTML = '<p class="empty">تعذّر تحميل بيانات البحث</p>';
        return;
      }
    }
    runSearch();
  }
  function closeSearch() { $('#searchOverlay').hidden = true; }

  $('#searchInput').addEventListener('input', runSearch);
  $('#searchInput').addEventListener('keydown', (e) => {
    const items = $$('.result-item');
    if (!items.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      searchSel = (searchSel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items.forEach((el, i) => el.classList.toggle('sel', i === searchSel));
      items[searchSel].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      items[searchSel].click();
    }
  });

  /* ========== أدوات الواجهة ========== */
  function applyTheme(theme) {
    rootEl.dataset.theme = theme;
    $('#themeIcon').setAttribute('href', theme === 'dark' ? '#i-sun' : '#i-moon');
    $('meta[name="theme-color"]').content = theme === 'dark' ? '#04130f' : '#f5f9f7';
    helix.recolor();
  }
  function toggleTheme() {
    const next = rootEl.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('bio.theme', next); } catch (e) { /* التخزين غير متاح */ }
    applyTheme(next);
  }

  let fontScale = store.get('font', 1);
  function setFont(value) {
    fontScale = Math.min(1.5, Math.max(0.85, Math.round(value * 100) / 100));
    rootEl.style.setProperty('--fs', fontScale);
    store.set('font', fontScale);
  }

  function toggleFocus() {
    if (body.dataset.view !== 'lesson') return;
    const on = body.classList.toggle('focus');
    body.classList.remove('drawer-open');
    $('[data-act="focus"]').setAttribute('aria-pressed', String(on));
    toast(on ? 'وضع التركيز مفعّل · Esc للخروج' : 'تم إيقاف وضع التركيز');
    window.dispatchEvent(new Event('resize'));
  }

  function toggleSidebar() {
    if (body.dataset.view !== 'lesson') return;
    if (desktop.matches && !body.classList.contains('focus')) body.classList.toggle('side-closed');
    else body.classList.toggle('drawer-open');
    setTimeout(() => window.dispatchEvent(new Event('resize')), 420);
  }

  function toggleFullscreen() {
    const active = document.fullscreenElement || document.webkitFullscreenElement;
    const request = rootEl.requestFullscreen || rootEl.webkitRequestFullscreen;
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (active) return exit.call(document);
    if (!request) return toast('ملء الشاشة غير مدعوم على هذا الجهاز');
    const result = request.call(rootEl);
    if (result && result.catch) result.catch(() => toast('تعذّر تفعيل ملء الشاشة'));
  }

  const actions = {
    sidebar: toggleSidebar,
    search: openSearch,
    'close-search': closeSearch,
    'close-pop': closePopover,
    focus: toggleFocus,
    theme: toggleTheme,
    fullscreen: toggleFullscreen,
    'font-up': () => setFont(fontScale + 0.1),
    'font-down': () => setFont(fontScale - 0.1),
    retry: () => route(),
    'to-courses': () => $('#courses').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' }),
    shuffle: () => {
      const deck = $('.deck');
      const cards = $$('.flip', deck);
      for (let i = cards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [cards[i], cards[j]] = [cards[j], cards[i]];
      }
      cards.forEach((c) => { setFlipped(c, false); deck.appendChild(c); });
    },
    'flip-all': () => {
      const cards = $$('.deck .flip');
      const flip = cards.some((c) => !c.classList.contains('flipped'));
      cards.forEach((c) => setFlipped(c, flip));
    },
    complete: () => {
      const { lesson } = state.lessons[state.index];
      const done = !recordOf(state.courseId, lesson.id).done;
      saveRecord(state.courseId, lesson.id, { done });
      renderSidebar();
      paintComplete();
      if (done) toast('أحسنت! تم حفظ إنجازك 🎉');
    }
  };

  document.addEventListener('click', (e) => {
    const term = e.target.closest('.term');
    if (term) {
      e.preventDefault();
      e.stopPropagation();
      openPopover(term);
      return;
    }
    if (popTrigger && !e.target.closest('#popover')) closePopover();

    const act = e.target.closest('[data-act]');
    if (act && actions[act.dataset.act]) return actions[act.dataset.act]();

    if (e.target.id === 'searchOverlay') return closeSearch();

    const tab = e.target.closest('[data-tab]');
    if (tab) return switchTab(tab.dataset.tab);

    const flip = e.target.closest('.flip');
    if (flip) return setFlipped(flip, !flip.classList.contains('flipped'));

    // الضغط على رابط الصفحة الحالية يغلق القوائم فقط
    const link = e.target.closest('a[href^="#/"]');
    if (link && link.getAttribute('href') === location.hash) {
      closeSearch();
      body.classList.remove('drawer-open');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (popTrigger) return closePopover();
      if (!$('#searchOverlay').hidden) return closeSearch();
      if (body.classList.contains('drawer-open')) return body.classList.remove('drawer-open');
      if (body.classList.contains('focus')) return toggleFocus();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') {
      e.preventDefault();
      return openSearch();
    }
    const t = e.target;
    if (e.ctrlKey || e.metaKey || e.altKey || !$('#searchOverlay').hidden) return;
    if (t.matches('input, textarea, select') || t.isContentEditable || t.closest('#viewer3dMount')) return;

    if ((e.key === 'Enter' || e.key === ' ') && t.classList.contains('flip')) {
      e.preventDefault();
      return setFlipped(t, !t.classList.contains('flipped'));
    }
    if (e.code === 'Slash') {
      e.preventDefault();
      return openSearch();
    }
    if (body.dataset.view !== 'lesson') return;
    if (e.code === 'KeyF') return toggleFocus();
    if (e.code === 'KeyB') return toggleSidebar();
    // في الاتجاه العربي: السهم الأيسر للتالي والأيمن للسابق
    const step = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0;
    const target = step && state.lessons[state.index + step];
    if (target) {
      e.preventDefault();
      location.hash = lessonUrl(state.courseId, target.lesson.id);
    }
  });

  function updateReadBar() {
    const max = rootEl.scrollHeight - window.innerHeight;
    $('#readBar').style.width = (max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0) + '%';
  }
  window.addEventListener('scroll', () => {
    updateReadBar();
    if (popTrigger) closePopover();
  }, { passive: true });

  /* ========== الحركات ========== */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      io.unobserve(en.target);
    });
  }, { threshold: 0.08 }) : null;

  function observe(root) {
    $$('.reveal', root).forEach((el) => (io ? io.observe(el) : el.classList.add('in')));
  }

  if (!reducedMotion && window.matchMedia('(pointer: fine)').matches) {
    const stage = $('#stage');
    window.addEventListener('pointermove', (e) => {
      if (body.dataset.view !== 'home') return;
      stage.style.setProperty('--px', (e.clientX / window.innerWidth - 0.5).toFixed(3));
      stage.style.setProperty('--py', (e.clientY / window.innerHeight - 0.5).toFixed(3));
    }, { passive: true });
    $$('.course.tilt').forEach((card) => card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', e.clientX - r.left + 'px');
      card.style.setProperty('--my', e.clientY - r.top + 'px');
    }));
  }

  // حلزون DNA المضيء في الواجهة الافتتاحية
  const helix = (() => {
    const canvas = $('#helix');
    const ctx = canvas.getContext('2d');
    let frame = 0;
    let active = false;
    let phase = 0;
    let colors = [];

    function recolor() {
      const css = getComputedStyle(rootEl);
      colors = ['--em', '--cyan', '--gold'].map((v) => css.getPropertyValue(v).trim());
      draw();
    }

    function draw() {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const count = 24;
      const radius = Math.min(w * 0.22, 100);
      const dots = [];
      for (let i = 0; i < count; i++) {
        const angle = phase + i * 0.43;
        const y = h * 0.06 + (h * 0.88 * i) / (count - 1);
        const a = { x: w / 2 + Math.cos(angle) * radius, y, z: Math.sin(angle), c: colors[0] };
        const b = { x: w / 2 - Math.cos(angle) * radius, y, z: -Math.sin(angle), c: colors[1] };
        ctx.globalAlpha = 0.28;
        ctx.strokeStyle = colors[2];
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(a.x, y);
        ctx.lineTo(b.x, y);
        ctx.stroke();
        dots.push(a, b);
      }
      dots.sort((p, q) => p.z - q.z).forEach((d) => {
        const size = 5.5 + d.z * 3;
        ctx.fillStyle = d.c;
        ctx.globalAlpha = 0.12;
        ctx.beginPath();
        ctx.arc(d.x, d.y, size * 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.6 + d.z * 0.4;
        ctx.beginPath();
        ctx.arc(d.x, d.y, size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }

    function tick() {
      phase += 0.012;
      draw();
      frame = requestAnimationFrame(tick);
    }

    function toggle(on) {
      active = on;
      cancelAnimationFrame(frame);
      if (!on) return;
      if (reducedMotion) draw();
      else frame = requestAnimationFrame(tick);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancelAnimationFrame(frame);
      else toggle(active);
    });
    window.addEventListener('resize', () => { if (active) draw(); });

    return { toggle, recolor };
  })();

  /* ========== الإقلاع ========== */
  applyTheme(rootEl.dataset.theme || 'dark');
  setFont(fontScale);
  observe($('#view-home'));
  window.addEventListener('hashchange', route);
  route();
})();
