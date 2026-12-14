/**
 * بيانات صفحة «عن المعلم» — المصدر الوحيد لكل معلومة تظهر في الصفحة.
 * Single source of truth for the «عن المعلم» page: every visible fact must come from here.
 *
 * - الأرقام تُخزَّن خامًا (1434، 2026) ويُنسَّق عرضها بالأرقام العربية المشرقية عند الرسم.
 * - كل عرض (الواجهة، العدّادات، JSON-LD) يرشّح العناصر بـ published === true فقط.
 * - يعمل في المتصفح (window.BioTeacherData) وفي Node للاختبارات (module.exports).
 */
(function (root, factory) {
  const data = factory();
  if (typeof module === 'object' && module.exports) module.exports = data;
  else root.BioTeacherData = data;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* قيمة الاسم المؤقتة: ما دام الاسم مساويًا لها تعرض الصفحة عنوانًا عامًا ولا تُنشر JSON-LD */
  const NAME_PLACEHOLDER = '[اكتب اسم الأستاذ هنا]';

  const teacher = {
    // اسم الأستاذ الكامل كما يظهر في الصفحة (بإملاء الصفحة الرئيسية للمنصة).
    // لإخفائه مؤقتًا: ضع NAME_PLACEHOLDER فتعرض الصفحة عنوانًا عامًا وتُحذف JSON-LD تلقائيًا.
    name: 'وليد أمير العبدلي',

    primaryTitle: 'معلم أحياء ورئيس قسم الأحياء — ثانوية عمر بن الخطاب (تعليم جدة)',

    portrait: {
      // الصورة الرسمية المفرّغة (WebP بخلفية شفافة، 960×1200، نسبة 4:5).
      // لاستبدالها: ضع ملفًا بالاسم نفسه في assets/images/ (يُفضّل 4:5 بخلفية شفافة). إن غاب الملف يظهر بديل «أ» تلقائيًا.
      src: 'assets/images/teacher-portrait.webp',
      width: 960,
      height: 1200
    },

    teachingSince: { hijriYear: 1434 },

    credentials: [
      { id: 'bsc-biology-uqu', kind: 'education', label: 'بكالوريوس أحياء مع إعداد تربوي — جامعة أم القرى', published: true },
      { id: 'teacher-since-1434', kind: 'experience', label: 'معلم أحياء منذ عام 1434هـ', published: true },
      { id: 'head-of-biology', kind: 'leadership', label: 'رئيس قسم الأحياء بثانوية عمر بن الخطاب', published: true },
      { id: 'community-lead-2026', kind: 'leadership', label: 'قائد مجتمع الأحياء لبرنامج «مجتمعات تبادل المعرفة للمعلم الجديد بالاتجاه التخصصي» بإدارة تعليم جدة لعام 2026م', year: { gregorian: 2026 }, published: true },

      // ⚑ معلّق حتى الاعتماد الرسمي. للتفعيل: غيّر published إلى true وسيظهر العنصر فورًا بتصميمه الجاهز.
      // Pending official approval. To publish: set published: true. No other change needed.
      { id: 'license-expert-teacher', kind: 'license', label: 'الرخصة المهنية للمعلمين بمستوى (معلم خبير)', published: false },
      // ⚑ معلّق حتى الاعتماد الرسمي. للتفعيل: غيّر published إلى true وسيظهر العنصر فورًا بتصميمه الجاهز.
      // Pending official approval. To publish: set published: true. No other change needed.
      { id: 'license-trainer', kind: 'license', label: 'الرخصة المهنية للمدربين', published: false }
    ]
  };

  /** هل ما زال الاسم مؤقتًا (فارغًا أو القيمة الافتراضية أو بين أقواس مربعة)؟ */
  function isPlaceholderName(name) {
    const n = String(name || '').trim();
    return !n || n === NAME_PLACEHOLDER || /^\[.*\]$/.test(n) || /^اكتب\s/.test(n);
  }

  /** العناصر المنشورة فقط، بالترتيب نفسه. لا يُعرض أي عنصر غير منشور في أي مكان. */
  function publishedCredentials(t) {
    return ((t || teacher).credentials || []).filter(c => c && c.published === true);
  }

  return { teacher, NAME_PLACEHOLDER, isPlaceholderName, publishedCredentials };
});
