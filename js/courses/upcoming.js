/* ==========================================================================
   biology-ksa — js/courses/upcoming.js
   مقررات قيد الإعداد: تظهر بطاقات «قريباً» فقط (available: false) بلا بيانات ولا غلاف.
   عند تجهيز أحدها: انقله إلى ملف مستقل js/courses/<id>.js مع data وcover وchapters
   (انظر «إضافة مقرر جديد» في رأس js/courses/registry.js).
   ========================================================================== */
(function (global) {
  "use strict";
  var C = global.BioCourses;

  C.register({
    id: "bio2-1",
    available: false,
    order: 2,
    code: "BIO 201",
    title: "أحياء ٢-١",
    subtitle: "السنة الثانية الثانوية · المسار العام",
    desc: "دراسة الفقاريات، الأسماك والبرمائيات، الزواحف والطيور، والثدييات بأساليب عرض ثلاثية الأبعاد ومختبرات افتراضية.",
    icon: "🧬",
    theme: { spineColor: "#1E4E79", accentColor: "#B87425", backColor: "#eef2f5" }
  });

  C.register({
    id: "bio2-2",
    available: false,
    order: 3,
    code: "BIO 202",
    title: "أحياء ٢-٢",
    subtitle: "السنة الثانية الثانوية · المسار العام",
    desc: "أجهزة جسم الإنسان، التنظيم والتكاثر، والوراثة الجزيئية مع محاكيات تفاعلية دقيقة لكل جهاز حيوي.",
    icon: "🫀",
    theme: { spineColor: "#135E66", accentColor: "#B87425", backColor: "#eef4f3" }
  });

  C.register({
    id: "eco",
    available: false,
    order: 4,
    code: "ECO 101",
    title: "علم البيئة",
    subtitle: "نظام المسارات · الأنظمة البيئية والتنوع",
    desc: "المجتمعات الحيوية، المناطق البيئية، التنوع الحيوي، وسلوك المخلوقات الحية في البيئة السعودية والعالمية.",
    icon: "🌿",
    theme: { spineColor: "#4D6B3C", accentColor: "#B87425", backColor: "#f1f3ec" }
  });
})(window);
