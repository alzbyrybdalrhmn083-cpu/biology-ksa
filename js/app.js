// بيانات تجريبية أولية للفصل الأول (سنستبدلها بملف الكتاب الرسمي الكامل في المرحلة القادمة)
const bio1Lessons = [
  {
    id: 1,
    title: "١-١ مدخل إلى علم الأحياء",
    goal: "يوضح الطالب خصائص المخلوقات الحية ودور علماء الأحياء.",
    body: `
      <p>يهتم <span class="term-chip" onclick="showTerm('علم الأحياء', 'العلم الذي يعنى بدراسة أصل الحياة وتاريخها وكل ما كان حياً يوماً ما، وتراكيب المخلوقات الحية وكيف تقوم بوظائفها.')">علم الأحياء</span> بدراسة تنوع الحياة وفهم كيف تتفاعل المخلوقات الحية مع بيئاتها.</p>
      <p>تشترك جميع المخلوقات الحية في ثماني خصائص أساسية، منها <span class="term-chip" onclick="showTerm('الاتزان الداخلي', 'تنظيم الظروف الداخلية للمخلوق الحي من أجل الحفاظ على حياته، مثل تنظيم درجة حرارة الجسم.')">الاتزان الداخلي</span>، والاستجابة للمثيرات، والقدرة على <span class="term-chip" onclick="showTerm('التكيف', 'أي صفة موروثة تنتج عن تغير في تركيب جسم المخلوق الحي لملاءمة الوظيفة التي يؤديها ومساعدته على البقاء.')">التكيف</span> مع البيئة.</p>
    `,
    qa: [
      {
        q: "س: اضغط على أي مصطلح متقطع بالأخضر في الدرس — ما الفائدة من الاتزان الداخلي للمخلوق الحي؟",
        a: "ج: يحافظ على استقرار الظروف الداخلية للجسم (مثل درجة الحرارة والماء) لضمان استمرار الحياة."
      },
      {
        q: "س: لماذا لا تُعد السيارة مخلوقاً حياً رغم أنها تتحرك وتستهلك الوقود؟",
        a: "ج: لأنها لا تتكون من خلايا، ولا تنمو، ولا تتكاثر، ولا تحقق جميع خصائص المخلوقات الحية الثماني."
      }
    ],
    quiz: {
      question: "تنظيم الظروف الداخلية للفرد من أجل الحفاظ على حياته يُسمى:",
      options: [
        { text: "التكيف", correct: false },
        { text: "الاتزان الداخلي", correct: true },
        { text: "التعضي الخلوي", correct: false }
      ]
    }
  },
  {
    id: 2,
    title: "١-٢ طبيعة العلم وطرائقه",
    goal: "يستخدم الطالب الطرائق العلمية في حل المشكلات وبناء الفرضيات.",
    body: `
      <p>يبدأ البحث العلمي دائماً بجمع الملاحظات وطرح الأسئلة، ثم صياغة <span class="term-chip" onclick="showTerm('الفرضية', 'تفسير قابل للاختبار يضعه العالم بناءً على ملاحظات ومعرفة سابقة.')">الفرضية</span> لاختبارها عبر تجربة مضبوطة.</p>
      <p>عند تصميم تجربة علمية، نقارن بين المجموعة الضابطة والمجموعة التجريبية مع تحديد <span class="term-chip" onclick="showTerm('المتغير المستقل', 'العامل الذي نريد اختباره ونقوم بتغييره عمداً أثناء التجربة.')">المتغير المستقل</span> والمتغير التابع.</p>
    `,
    qa: [
      {
        q: "س: ما الفرق بين المتغير المستقل والمتغير التابع في التجربة؟",
        a: "ج: المتغير المستقل هو العامل الذي نغيره ونختبره، أما المتغير التابع فهو النتيجة التي نقيسها وتعتمد عليه."
      }
    ],
    quiz: {
      question: "التفسير القابل للاختبار في الطريقة العلمية هو:",
      options: [
        { text: "الاستنتاج", correct: false },
        { text: "المجموعة الضابطة", correct: false },
        { text: "الفرضية", correct: true }
      ]
    }
  }
];

let currentFontSize = 18;

// التنقل بين الرئيسية والمقرر
function openCourse(courseId) {
  if (courseId === "bio1") {
    document.getElementById("homeView").classList.add("hidden");
    document.getElementById("lessonView").classList.remove("hidden");
    renderSidebar();
    loadLesson(0);
    window.scrollTo(0, 0);
  }
}

function goHome() {
  document.getElementById("lessonView").classList.add("hidden");
  document.getElementById("homeView").classList.remove("hidden");
  document.body.classList.remove("reading-mode");
  window.scrollTo(0, 0);
}

// بناء قائمة الدروس
function renderSidebar() {
  const list = document.getElementById("lessonsList");
  list.innerHTML = bio1Lessons
    .map((lesson, i) => `<li id="nav-${i}" onclick="loadLesson(${i})">${lesson.title}</li>`)
    .join("");
}

// عرض الدرس
function loadLesson(index) {
  const lesson = bio1Lessons[index];
  document.querySelectorAll("#lessonsList li").forEach(li => li.classList.remove("active"));
  const activeLi = document.getElementById(`nav-${index}`);
  if (activeLi) activeLi.classList.add("active");

  const qaHtml = lesson.qa.map((item, idx) => `
    <div class="qa-item">
      <div class="qa-q">${item.q}</div>
      <button class="qa-btn" onclick="toggleAnswer(this)">إظهار الإجابة</button>
      <div class="qa-ans hidden">${item.a}</div>
    </div>
  `).join("");

  const quizHtml = `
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
  `;

  document.getElementById("lessonContent").innerHTML = `
    <h2>${lesson.title}</h2>
    <div class="lesson-meta">الهدف: ${lesson.goal} · <small>(اضغط على المصطلحات المحددة بالأخضر لعرض بطاقتها)</small></div>
    <div class="lesson-block">${lesson.body}</div>
    <div class="lesson-block">
      <h4>أسئلة التقويم وحلولها</h4>
      ${qaHtml}
    </div>
    ${quizHtml}
  `;
}

// أدوات التفاعل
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
  setTimeout(() => t.classList.add("hidden"), 2500);
}