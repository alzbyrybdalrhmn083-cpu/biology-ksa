const appState = {
  course: null,
  flatLessons: [],
  activeIndex: 0,
  activeTab: "study",
  fontSize: 17.5,
  quizIndex: 0,
  quizScore: 0,
  quizAnswered: false,
  completed: JSON.parse(localStorage.getItem("bioksa_completed") || "[]")
};

document.addEventListener("DOMContentLoaded", () => {
  if (typeof initBioParticles === "function") initBioParticles();
  updateHomeProgress();

  // تقليب الدروس بالأسهم في الكيبورد
  document.addEventListener("keydown", (e) => {
    if (document.getElementById("lessonView").classList.contains("hidden")) return;
    if (document.activeElement && document.activeElement.tagName === "INPUT") return;
    if (e.key === "ArrowLeft") navigateLesson(1);
    if (e.key === "ArrowRight") navigateLesson(-1);
  });
});

function saveCompleted(lessonId) {
  if (!appState.completed.includes(lessonId)) {
    appState.completed.push(lessonId);
    localStorage.setItem("bioksa_completed", JSON.stringify(appState.completed));
  }
  updateProgressUI();
}

function updateHomeProgress() {
  const total = 2;
  const done = appState.completed.filter(id => id.startsWith("1-")).length;
  const pct = Math.min(100, Math.round((done / total) * 100));
  const bar = document.getElementById("bio1Bar");
  const text = document.getElementById("bio1Text");
  const badge = document.getElementById("homeProgressBadge");
  if (bar) bar.style.width = `${pct}%`;
  if (text) text.textContent = `${done} من ${total} دروس مكتملة`;
  if (badge) badge.textContent = `إنجازك في أحياء ١: ${pct}%`;
}

function updateProgressUI() {
  updateHomeProgress();
  if (!appState.flatLessons.length) return;
  const done = appState.flatLessons.filter(l => appState.completed.includes(l.id)).length;
  const pct = Math.round((done / appState.flatLessons.length) * 100);
  const sBar = document.getElementById("sidebarBar");
  const sPct = document.getElementById("sidebarPct");
  if (sBar) sBar.style.width = `${pct}%`;
  if (sPct) sPct.textContent = `${pct}%`;
  renderSidebar(appState.course.chapters);
}

async function openCourse(courseId) {
  try {
    const res = await fetch(`data/${courseId}.json`);
    if (!res.ok) throw new Error("لم يتم العثور على ملف المقرر");
    appState.course = await res.json();
    appState.flatLessons = [];
    appState.course.chapters.forEach(ch => {
      ch.lessons.forEach(l => appState.flatLessons.push({ ...l, chapterTitle: ch.title }));
    });

    document.getElementById("homeView").classList.add("hidden");
    document.getElementById("lessonView").classList.remove("hidden");
    document.getElementById("sidebarCourseTitle").textContent = appState.course.title;
    document.getElementById("searchInput").value = "";

    updateProgressUI();
    loadLessonByIndex(0);
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (err) {
    showToast("تعذّر تحميل ملف البيانات data/bio1.json");
    console.error(err);
  }
}

function goHome() {
  if (typeof destroyBio3DViewer === "function") destroyBio3DViewer();
  document.getElementById("lessonView").classList.add("hidden");
  document.getElementById("homeView").classList.remove("hidden");
  document.body.classList.remove("reading-mode");
  closeMobileSidebar();
  updateHomeProgress();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function scrollToCourses() {
  goHome();
  setTimeout(() => {
    const el = document.getElementById("coursesSection");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  }, 60);
}

function renderSidebar(chapters) {
  const nav = document.getElementById("chaptersNav");
  if (!chapters.length) {
    nav.innerHTML = `<p class="empty-search">لا توجد دروس مطابقة للبحث</p>`;
    return;
  }
  const activeLesson = appState.flatLessons[appState.activeIndex];
  nav.innerHTML = chapters.map(ch => `
    <div class="chapter-group">
      <h3>${ch.title}</h3>
      <ul>
        ${ch.lessons.map(l => {
          const idx = appState.flatLessons.findIndex(item => item.id === l.id);
          const isActive = activeLesson && activeLesson.id === l.id;
          const isDone = appState.completed.includes(l.id);
          return `
            <li class="${isActive ? "active" : ""}" onclick="loadLessonByIndex(${idx})">
              <span>${l.title}</span>
              ${isDone ? `<span class="done-check">✓</span>` : ""}
            </li>`;
        }).join("")}
      </ul>
    </div>
  `).join("");
}

function filterLessons(query) {
  if (!appState.course) return;
  const q = query.trim().toLowerCase();
  if (!q) { renderSidebar(appState.course.chapters); return; }

  const filtered = appState.course.chapters
    .map(ch => ({
      ...ch,
      lessons: ch.lessons.filter(l => {
        const pool = [l.title, l.mainIdea, ...(l.goals || []), ...Object.keys(l.terms || {})].join(" ").toLowerCase();
        return pool.includes(q);
      })
    }))
    .filter(ch => ch.lessons.length > 0);
  renderSidebar(filtered);
}

function loadLessonByIndex(index) {
  if (index < 0 || index >= appState.flatLessons.length) return;
  appState.activeIndex = index;
  appState.activeTab = "study";
  appState.quizIndex = 0;
  appState.quizScore = 0;
  appState.quizAnswered = false;
  closeMobileSidebar();

  const lesson = appState.flatLessons[index];
  document.getElementById("hudBreadcrumb").textContent = `${appState.course.title} · ${lesson.title}`;
  document.getElementById("prevLessonBtn").disabled = index === 0;
  document.getElementById("nextLessonBtn").disabled = index === appState.flatLessons.length - 1;

  document.getElementById("lessonHeader").innerHTML = `
    <div class="lesson-banner">
      <div class="lesson-tags">
        <span class="lesson-tag">${lesson.chapterTitle}</span>
        <span class="lesson-tag">${appState.completed.includes(lesson.id) ? "✓ مكتمل" : "درس تفاعلي"}</span>
      </div>
      <h2>${lesson.title}</h2>
      <div class="main-idea"><strong>الفكرة الرئيسية:</strong> ${lesson.mainIdea}</div>
      <div class="goals-list">
        ${(lesson.goals || []).map(g => `<span class="goal-pill">🎯 ${g}</span>`).join("")}
      </div>
    </div>
  `;

  renderSidebar(appState.course.chapters);
  switchTab("study");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function navigateLesson(step) {
  const next = appState.activeIndex + step;
  if (next >= 0 && next < appState.flatLessons.length) loadLessonByIndex(next);
}

function switchTab(tabName) {
  appState.activeTab = tabName;
  document.querySelectorAll(".stage-tab").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tab === tabName);
  });

  if (tabName !== "lab" && typeof destroyBio3DViewer === "function") destroyBio3DViewer();

  const lesson = appState.flatLessons[appState.activeIndex];
  const body = document.getElementById("stageBody");

  if (tabName === "study") renderStudyTab(lesson, body);
  else if (tabName === "lab") renderLabTab(lesson, body);
  else if (tabName === "cards") renderCardsTab(lesson, body);
  else if (tabName === "quiz") renderQuizTab(lesson, body);
}

function formatRichText(text) {
  return (text || "").replace(/\[\[(.*?)\]\]/g, (_, term) => {
    return `<span class="term-chip" data-term="${encodeURIComponent(term)}">${term}</span>`;
  });
}

/* 1) محطة الشرح والمقارنات */
function renderStudyTab(lesson, container) {
  const sectionsHtml = (lesson.sections || []).map(sec => `
    <div class="study-section">
      <h3>${sec.heading}</h3>
      ${(sec.paragraphs || []).map(p => `<p>${formatRichText(p)}</p>`).join("")}
      ${sec.cards ? `
        <div class="concept-grid">
          ${sec.cards.map(c => `
            <div class="concept-card">
              <span class="c-icon">${c.icon || "🔹"}</span>
              <h4>${c.title}</h4>
              <p>${formatRichText(c.desc)}</p>
            </div>`).join("")}
        </div>` : ""}
    </div>
  `).join("");

  const compHtml = lesson.comparison ? `
    <div class="study-section">
      <h3>📊 ${lesson.comparison.title}</h3>
      <div class="table-wrap">
        <table class="bio-table">
          <thead><tr>${lesson.comparison.headers.map(h => `<th>${h}</th>`).join("")}</tr></thead>
          <tbody>
            ${lesson.comparison.rows.map(r => `<tr>${r.map(cell => `<td>${cell}</td>`).join("")}</tr>`).join("")}
          </tbody>
        </table>
      </div>
    </div>` : "";

  const tipHtml = lesson.examTip ? `
    <div class="exam-tip">
      <strong>💡 نقطة مهمة للاختبار:</strong>
      ${lesson.examTip}
    </div>` : "";

  container.innerHTML = `
    <p style="font-size:14px;color:var(--muted);margin-bottom:18px;">تلميح: اضغط على أي مصطلح مميز بالأخضر لعرض بطاقته العلمية فوراً.</p>
    ${sectionsHtml}
    ${compHtml}
    ${tipHtml}
  `;
}

/* 2) محطة مختبر الـ 3D والتجربة التفاعلية */
function renderLabTab(lesson, container) {
  container.innerHTML = `
    ${lesson.model3d ? `<div id="viewer3dMount"></div>` : ""}
    <div id="interactiveLabMount"></div>
  `;

  if (lesson.model3d && typeof initBio3DViewer === "function") {
    initBio3DViewer("viewer3dMount", lesson.model3d, lesson.modelTitle);
  }
  mountVirtualLab(lesson.lab, document.getElementById("interactiveLabMount"));
}

function mountVirtualLab(labType, mount) {
  if (!mount) return;
  if (labType === "homeostasis") {
    mount.innerHTML = `
      <div class="sim-card">
        <span class="viewer3d-badge">تجربة تفاعلية تنفذها بنفسك</span>
        <h4>محاكي الاتزان الداخلي لدرجة حرارة الإنسان</h4>
        <p class="sim-desc">غيّر درجة حرارة البيئة الخارجية وراقب كيف يحافظ جسم الإنسان تلقائياً على ثبات حرارته الداخلية عند 37°C.</p>
        <div class="sim-control-row">
          <label><span>درجة حرارة الجو الخارجي</span><strong id="envTempVal">25°C</strong></label>
          <input type="range" class="sim-slider" id="envTempSlider" min="0" max="50" value="25" oninput="updateHomeostasisSim(this.value)">
        </div>
        <div class="sim-metrics">
          <div class="sim-metric"><span>حرارة الجسم الداخلية</span><strong id="bodyTempOut">37.0°C</strong></div>
          <div class="sim-metric"><span>استجابة الأوعية الدموية</span><strong id="vesselOut">طبيعية</strong></div>
          <div class="sim-metric"><span>الآلية الحيوية</span><strong id="mechOut">اتزان مستقر</strong></div>
        </div>
        <div class="sim-status" id="homeoExplain">البيئة معتدلة؛ الجسم في حالة راحة ولا يحتاج لبذل طاقة إضافية للتبريد أو التدفئة.</div>
      </div>`;
  } else if (labType === "experiment") {
    mount.innerHTML = `
      <div class="sim-card">
        <span class="viewer3d-badge">تجربة تفاعلية تنفذها بنفسك</span>
        <h4>محاكي التجربة العلمية المضبوطة (نمو النبات)</h4>
        <p class="sim-desc">تحكّم في <strong>المتغير المستقل</strong> (جرعة السماد العضوي للمجموعة التجريبية) وقارن نموها مع <strong>المجموعة الضابطة</strong> بعد 14 يوماً مع تثبيت الماء والضوء.</p>
        <div class="sim-control-row">
          <label><span>المتغير المستقل (جرعة السماد للمجموعة التجريبية)</span><strong id="fertVal">20 جرام</strong></label>
          <input type="range" class="sim-slider" id="fertSlider" min="0" max="50" step="5" value="20" oninput="updateExpSim(this.value)">
        </div>
        <div class="sim-bars">
          <div class="sim-bar-box">
            <strong>المجموعة الضابطة (بدون سماد)</strong>
            <div class="bar-stage"><div class="bar-col control" id="barControl" style="height:52px"></div></div>
            <span id="valControl">الطول: 14 سم</span>
          </div>
          <div class="sim-bar-box">
            <strong>المجموعة التجريبية (تحت الاختبار)</strong>
            <div class="bar-stage"><div class="bar-col" id="barExp" style="height:92px"></div></div>
            <span id="valExp">الطول: 24 سم</span>
          </div>
        </div>
        <div class="sim-status" id="expExplain"><strong>المتغير التابع (طول النبات):</strong> أدت الجرعة المعتدلة (20 جم) إلى زيادة ملحوظة في النمو مقارنة بالمجموعة الضابطة، مما يدعم الفرضية.</div>
      </div>`;
  }
}

function updateHomeostasisSim(temp) {
  const t = Number(temp);
  document.getElementById("envTempVal").textContent = `${t}°C`;
  const bodyEl = document.getElementById("bodyTempOut");
  const vesselEl = document.getElementById("vesselOut");
  const mechEl = document.getElementById("mechOut");
  const expEl = document.getElementById("homeoExplain");

  if (t >= 34) {
    bodyEl.textContent = t > 45 ? "37.4°C" : "37.1°C";
    vesselEl.textContent = "توسّع الأوعية";
    mechEl.textContent = "إفراز العرق للتبريد";
    expEl.innerHTML = "<strong>استجابة الحر (تغذية راجعة سلبية):</strong> يرسل الدماغ إشارات لتوسيع الأوعية الدموية القريبة من الجلد وتنشيط الغدد العرقية، فيتبخر العرق ويبرد الجسم.";
  } else if (t <= 14) {
    bodyEl.textContent = t < 5 ? "36.7°C" : "36.9°C";
    vesselEl.textContent = "انقباض الأوعية";
    mechEl.textContent = "ارتعاش العضلات";
    expEl.innerHTML = "<strong>استجابة البرد:</strong> تنقبض الأوعية السطحية لتقليل فقد الحرارة، وتبدأ العضلات بالارتعاش اللاإرادي لإنتاج طاقة حرارية تحفظ درجة الجسم.";
  } else {
    bodyEl.textContent = "37.0°C";
    vesselEl.textContent = "طبيعية";
    mechEl.textContent = "اتزان مستقر";
    expEl.innerHTML = "البيئة معتدلة؛ يحافظ الجسم على توازنه الداخلي عند 37°C بسهولة ودون إجهاد.";
  }
}

function updateExpSim(dose) {
  const d = Number(dose);
  document.getElementById("fertVal").textContent = `${d} جرام`;
  const controlHeight = 14;
  // النمو يزيد حتى 25 جم ثم يضر التربة بزيادة الملوحة
  let expHeight = 14;
  let note = "";
  if (d === 0) {
    expHeight = 14;
    note = "لم يُضف متغير مستقل؛ تساوت المجموعة التجريبية مع الضابطة تماماً (14 سم).";
  } else if (d <= 30) {
    expHeight = Math.round(14 + d * 0.52);
    note = `<strong>بيانات كمية داعمة للفرضية:</strong> أدت إضافة ${d} جم إلى نمو النبات بمقدار +${expHeight - controlHeight} سم عن المجموعة الضابطة.`;
  } else {
    expHeight = Math.max(8, Math.round(30 - (d - 30) * 0.85));
    note = `<strong>ملاحظة علمية دقيقة:</strong> الإفراط في السماد (${d} جم) رفع ملوحة التربة وأضعف النمو (${expHeight} سم)، مما يوضح أهمية تكرار التجربة وتحديد الجرعة المثلى.`;
  }

  document.getElementById("barControl").style.height = `${controlHeight * 3.6}px`;
  document.getElementById("barExp").style.height = `${Math.min(115, expHeight * 3.6)}px`;
  document.getElementById("valControl").textContent = `الطول: ${controlHeight} سم`;
  document.getElementById("valExp").textContent = `الطول: ${expHeight} سم`;
  document.getElementById("expExplain").innerHTML = note;
}

/* 3) محطة بطاقات الاستذكار وحلول الكتاب */
function renderCardsTab(lesson, container) {
  const termsEntries = Object.entries(lesson.terms || {});
  const cardsHtml = termsEntries.map(([term, def]) => `
    <div class="flashcard" onclick="this.classList.toggle('flipped')">
      <div class="flash-inner">
        <div class="flash-front">
          <strong>${term}</strong>
          <small>اضغط لقلب البطاقة ↻</small>
        </div>
        <div class="flash-back">${def}</div>
      </div>
    </div>
  `).join("");

  const qaHtml = (lesson.qa || []).map(item => `
    <div class="qa-item">
      <div class="qa-q">${item.q}</div>
      <button class="qa-btn" onclick="toggleAnswer(this)">إظهار الإجابة النموذجية</button>
      <div class="qa-ans hidden">${item.a}</div>
    </div>
  `).join("");

  container.innerHTML = `
    <div class="study-section">
      <h3>🃏 بطاقات الاستذكار السريعة (اضغط للقلب)</h3>
      <div class="flash-grid">${cardsHtml}</div>
    </div>
    <div class="study-section">
      <h3>📝 حلول أسئلة التقويم والمراجعة</h3>
      ${qaHtml}
    </div>
  `;
}

/* 4) محطة الاختبار الذكي متعدد الأسئلة */
function renderQuizTab(lesson, container) {
  const questions = lesson.quiz || [];
  if (!questions.length) {
    container.innerHTML = `<p>لا توجد أسئلة اختبار لهذا الدرس حالياً.</p>`;
    return;
  }

  if (appState.quizIndex >= questions.length) {
    const pct = Math.round((appState.quizScore / questions.length) * 100);
    if (pct >= 50) saveCompleted(lesson.id);
    container.innerHTML = `
      <div class="quiz-result">
        <div class="score-ring">${pct}%</div>
        <h3>${pct >= 75 ? "أداء رائع ومتميز!" : "محاولة جيدة، يمكنك التحسن!"}</h3>
        <p style="color:var(--muted);margin:8px 0 20px;">أجبت على ${appState.quizScore} من ${questions.length} أسئلة بشكل صحيح.</p>
        <button class="btn-primary" onclick="restartQuiz()">إعادة الاختبار ↺</button>
      </div>`;
    return;
  }

  const q = questions[appState.quizIndex];
  const progress = Math.round(((appState.quizIndex + 1) / questions.length) * 100);

  container.innerHTML = `
    <div class="quiz-head">
      <span>السؤال ${appState.quizIndex + 1} من ${questions.length}</span>
      <strong>النتيجة الحالية: ${appState.quizScore}</strong>
    </div>
    <div class="progress-track"><div class="progress-fill" style="width:${progress}%"></div></div>
    <div class="quiz-question">${q.question}</div>
    <div class="quiz-options">
      ${q.options.map((opt, idx) => `
        <button class="quiz-opt" onclick="answerQuiz(${idx})">${opt.text}</button>
      `).join("")}
    </div>
    <div id="quizExplainMount"></div>
  `;
}

function answerQuiz(optIdx) {
  if (appState.quizAnswered) return;
  appState.quizAnswered = true;

  const lesson = appState.flatLessons[appState.activeIndex];
  const q = lesson.quiz[appState.quizIndex];
  const btns = document.querySelectorAll(".quiz-opt");

  btns.forEach((btn, i) => {
    btn.disabled = true;
    if (q.options[i].correct) btn.classList.add("correct");
    else if (i === optIdx) btn.classList.add("wrong");
  });

  const isRight = q.options[optIdx].correct;
  if (isRight) appState.quizScore++;

  document.getElementById("quizExplainMount").innerHTML = `
    <div class="quiz-explain">
      <strong>${isRight ? "✅ إجابة صحيحة!" : "❌ إجابة غير دقيقة:"}</strong> ${q.explain}
      <div style="margin-top:12px;">
        <button class="btn-primary" style="padding:9px 20px;font-size:14px;" onclick="nextQuizQuestion()">
          ${appState.quizIndex + 1 < lesson.quiz.length ? "السؤال التالي ←" : "عرض النتيجة النهائية 🏆"}
        </button>
      </div>
    </div>`;
}

function nextQuizQuestion() {
  appState.quizIndex++;
  appState.quizAnswered = false;
  renderQuizTab(appState.flatLessons[appState.activeIndex], document.getElementById("stageBody"));
}

function restartQuiz() {
  appState.quizIndex = 0;
  appState.quizScore = 0;
  appState.quizAnswered = false;
  renderQuizTab(appState.flatLessons[appState.activeIndex], document.getElementById("stageBody"));
}

// فتح بطاقة المصطلح بالضغط
document.getElementById("stageBody").addEventListener("click", (e) => {
  const chip = e.target.closest(".term-chip");
  if (!chip) return;
  const termName = decodeURIComponent(chip.dataset.term);
  const lesson = appState.flatLessons[appState.activeIndex];
  const desc = lesson && lesson.terms ? lesson.terms[termName] : null;
  if (desc) {
    document.getElementById("modalTitle").textContent = termName;
    document.getElementById("modalDesc").textContent = desc;
    document.getElementById("termModal").classList.remove("hidden");
  }
});

function toggleAnswer(btn) {
  const ans = btn.nextElementSibling;
  const hidden = ans.classList.toggle("hidden");
  btn.textContent = hidden ? "إظهار الإجابة النموذجية" : "إخفاء الإجابة";
}

function openInfoModal(type) {
  const tag = document.getElementById("infoTag");
  const title = document.getElementById("infoTitle");
  const content = document.getElementById("infoContent");

  if (type === "project") {
    tag.textContent = "عن المنصة";
    title.textContent = "مناهج الأحياء السعودية التفاعلية";
    content.innerHTML = `
      <p>مبادرة تعليمية مجانية تهدف لتحويل مقررات الأحياء للمرحلة الثانوية إلى تجربة بصرية تفاعلية سريعة ومتاحة لكل طالب.</p>
      <ul>
        <li>تغطية شاملة لمقررات: أحياء ١، أحياء ٢-١، أحياء ٢-٢، وعلم البيئة.</li>
        <li>مجسمات 3D قابلة للتفكيك وتجارب محاكاة حية تنفذها بنفسك.</li>
        <li>بطاقات استذكار فورية، حلول التقويم، واختبارات ذكية تحفظ إنجازك.</li>
      </ul>`;
  } else {
    tag.textContent = "إشراف وإعداد";
    title.textContent = "الأستاذ / وليد أمير العبدلي";
    content.innerHTML = `
      <p>معلم الأحياء للمرحلة الثانوية، والمشرف العلمي على محتوى وتدقيق هذه المنصة التعليمية لخدمة طلاب وطالبات المملكة العربية السعودية.</p>
      <p>تم بناء المنصة وتطوير تقنياتها التفاعلية بعناية لتبسيط المفاهيم الحيوية ورفع مستوى الاستيعاب والتفوق الدراسي.</p>`;
  }
  document.getElementById("infoModal").classList.remove("hidden");
}

function closeModal(id, e) {
  if (!e || e.target.id === id) document.getElementById(id).classList.add("hidden");
}

function toggleTheme() {
  const html = document.documentElement;
  const isDark = html.getAttribute("data-theme") === "dark";
  html.setAttribute("data-theme", isDark ? "light" : "dark");
  document.getElementById("themeBtn").textContent = isDark ? "🌙 ليلي" : "☀️ نهاري";
}

function toggleReadingMode() {
  const active = document.body.classList.toggle("reading-mode");
  document.getElementById("readingBtn").classList.toggle("active", active);
  if (typeof bio3dState !== "undefined" && bio3dState.resizeHandler) {
    setTimeout(bio3dState.resizeHandler, 80);
  }
}

function toggleMobileSidebar() {
  document.getElementById("lessonSidebar").classList.toggle("open");
  document.getElementById("drawerBackdrop").classList.toggle("hidden");
}
function closeMobileSidebar() {
  document.getElementById("lessonSidebar").classList.remove("open");
  document.getElementById("drawerBackdrop").classList.add("hidden");
}

function changeFontSize(delta) {
  appState.fontSize = Math.min(24, Math.max(14, appState.fontSize + delta));
  document.documentElement.style.setProperty("--lesson-size", appState.fontSize + "px");
}

function toggleFullscreen() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen();
  else document.exitFullscreen();
}

function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  setTimeout(() => t.classList.add("hidden"), 2800);
}