let currentCourse = null;
let currentLessonTerms = {};
let activeLessonId = null;
let currentFontSize = 18;

// فتح مقرر وتحميل بياناته من مجلد data/
async function openCourse(courseId) {
  try {
    const res = await fetch(`data/${courseId}.json`);
    if (!res.ok) throw new Error("لم يتم العثور على ملف المقرر");
    currentCourse = await res.json();

    document.getElementById("homeView").classList.add("hidden");
    document.getElementById("lessonView").classList.remove("hidden");
    document.getElementById("searchInput").value = "";

    renderSidebar(currentCourse.chapters);

    if (currentCourse.chapters.length && currentCourse.chapters[0].lessons.length) {
      loadLesson(currentCourse.chapters[0].lessons[0].id);
    }
    window.scrollTo(0, 0);
  } catch (err) {
    showToast("تأكد من فتح الموقع من رابط Cloudflare (أو Live Server) لقراءة ملفات البيانات");
    console.error(err);
  }
}

function goHome() {
  destroyBio3DViewer();
  document.getElementById("lessonView").classList.add("hidden");
  document.getElementById("homeView").classList.remove("hidden");
  document.body.classList.remove("reading-mode");
  window.scrollTo(0, 0);
}

// بناء قائمة الفصول والدروس في الشريط الجانبي
function renderSidebar(chapters) {
  const nav = document.getElementById("chaptersNav");
  if (!chapters.length) {
    nav.innerHTML = `<p class="empty-search">لا توجد نتائج مطابقة للبحث</p>`;
    return;
  }

  nav.innerHTML = chapters.map(ch => `
    <div class="chapter-group">
      <h3>${ch.title}</h3>
      <ul>
        ${ch.lessons.map(lesson => `
          <li id="nav-${lesson.id}" class="${lesson.id === activeLessonId ? "active" : ""}" onclick="loadLesson('${lesson.id}')">
            ${lesson.title}
          </li>
        `).join("")}
      </ul>
    </div>
  `).join("");
}

// البحث الفوري في الدروس والمصطلحات
function filterLessons(query) {
  if (!currentCourse) return;
  const q = query.trim().toLowerCase();
  if (!q) {
    renderSidebar(currentCourse.chapters);
    return;
  }

  const filtered = currentCourse.chapters
    .map(ch => ({
      ...ch,
      lessons: ch.lessons.filter(l => {
        const textPool = [
          l.title,
          l.goal,
          ...(l.body || []),
          ...Object.keys(l.terms || {})
        ].join(" ").toLowerCase();
        return textPool.includes(q);
      })
    }))
    .filter(ch => ch.lessons.length > 0);

  renderSidebar(filtered);
}

// البحث عن الدرس بالمعرف وعرضه
function findLessonById(lessonId) {
  if (!currentCourse) return null;
  for (const ch of currentCourse.chapters) {
    const found = ch.lessons.find(l => l.id === lessonId);
    if (found) return found;
  }
  return null;
}

function formatParagraphs(paragraphs) {
  return (paragraphs || []).map(p => {
    const parsed = p.replace(/\[\[(.*?)\]\]/g, (_, termName) => {
      const safeAttr = termName.replace(/"/g, """);
      return `<span class="term-chip" data-term="${safeAttr}">${termName}</span>`;
    });
    return `<p>${parsed}</p>`;
  }).join("");
}

function loadLesson(lessonId) {
  const lesson = findLessonById(lessonId);
  if (!lesson) return;

  activeLessonId = lessonId;
  currentLessonTerms = lesson.terms || {};

  document.querySelectorAll("#chaptersNav li").forEach(li => li.classList.remove("active"));
  const activeLi = document.getElementById(`nav-${lessonId}`);
  if (activeLi) activeLi.classList.add("active");

  const qaHtml = (lesson.qa || []).map(item => `
    <div class="qa-item">
      <div class="qa-q">${item.q}</div>
      <button class="qa-btn" onclick="toggleAnswer(this)">إظهار الإجابة</button>
      <div class="qa-ans hidden">${item.a}</div>
    </div>
  `).join("");

  const quizHtml = lesson.quiz ? `
    <div class="quiz-box">
      <h4>اختبر فهمك السريع</h4>
      <p style="margin-top:6px;">${lesson.quiz.question}</p>
      <div class="quiz-options">
        ${lesson.quiz.options.map(opt => `
          <button class="quiz-opt" onclick="checkAnswer(this, ${opt.correct})">${opt.text}</button>
        `).join("")}
      </div>
      <div class="quiz-feedback" id="quizFeedback"></div>
    </div>
  ` : "";

  document.getElementById("lessonContent").innerHTML = `
    <h2>${lesson.title}</h2>
    <div class="lesson-meta">الهدف: ${lesson.goal} · <small>(اضغط على المصطلحات المحددة بالأخضر لعرض بطاقتها)</small></div>
    ${lesson.model3d ? `<div id="viewer3dMount"></div>` : ""}
    <div class="lesson-block">${formatParagraphs(lesson.body)}</div>
    <div class="lesson-block">
      <h4>أسئلة التقويم وحلولها</h4>
      ${qaHtml}
    </div>
    ${quizHtml}
  `;

  if (lesson.model3d) {
    initBio3DViewer("viewer3dMount", lesson.model3d, lesson.modelTitle);
  } else {
    destroyBio3DViewer();
  }
}

// فتح بطاقة المصطلح عند الضغط على أي مصطلح أخضر
document.getElementById("lessonContent").addEventListener("click", (e) => {
  const chip = e.target.closest(".term-chip");
  if (!chip) return;
  const termName = chip.dataset.term;
  const desc = currentLessonTerms[termName];
  if (desc) showTerm(termName, desc);
});

function toggleAnswer(btn) {
  const ans = btn.nextElementSibling;
  const isHidden = ans.classList.toggle("hidden");
  btn.textContent = isHidden ? "إظهار الإجابة" : "إخفاء الإجابة";
}

function checkAnswer(btn, isCorrect) {
  const allBtns = btn.parentElement.querySelectorAll(".quiz-opt");
  allBtns.forEach(b => b.classList.remove("correct", "wrong"));
  const feedback = document.getElementById("quizFeedback");

  if (isCorrect) {
    btn.classList.add("correct");
    feedback.textContent = "إجابة صحيحة! أحسنت.";
    feedback.style.color = "#10b981";
  } else {
    btn.classList.add("wrong");
    feedback.textContent = "حاول مرة أخرى، راجع بطاقة المصطلح في الأعلى.";
    feedback.style.color = "#ef4444";
  }
}

function showTerm(title, desc) {
  document.getElementById("modalTitle").textContent = title;
  document.getElementById("modalDesc").textContent = desc;
  document.getElementById("termModal").classList.remove("hidden");
}

function closeTermModal(e) {
  if (!e || e.target.id === "termModal") {
    document.getElementById("termModal").classList.add("hidden");
  }
}

function toggleTheme() {
  const html = document.documentElement;
  const isDark = html.getAttribute("data-theme") === "dark";
  html.setAttribute("data-theme", isDark ? "light" : "dark");
  document.getElementById("themeBtn").textContent = isDark ? "🌙 ليلي" : "☀️ نهاري";
}

function toggleReadingMode() {
  document.body.classList.toggle("reading-mode");
  if (bio3dState.resizeHandler) {
    setTimeout(bio3dState.resizeHandler, 50);
  }
}

function changeFontSize(delta) {
  currentFontSize = Math.min(26, Math.max(14, currentFontSize + delta));
  document.documentElement.style.setProperty("--lesson-size", currentFontSize + "px");
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen();
  } else {
    document.exitFullscreen();
  }
}

function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  setTimeout(() => t.classList.add("hidden"), 2800);
}