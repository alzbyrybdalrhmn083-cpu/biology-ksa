/* ==========================================================================
   biology-ksa — js/courses/bio2-2.js
   إعداد مقرر «الأحياء 2-2» (السنة الثانية · التعليم الثانوي · نظام المسارات).
   البيانات: data/bio2-2/ (10 فصول، 27 درساً، ومرجعيات الطالب) مع بنك أسئلة لكل فصل (bank/).
   المجسمات: js/models/bio22/، والتجارب: js/sims/bio22/، والخلفيات: js/background/worlds/bio22/.
   ========================================================================== */
(function (global) {
  "use strict";

  global.BioCourses.register({
    id: "bio2-2",
    slug: "bio2-2",
    available: true,
    order: 3,

    code: "BIO 202",
    title: "الأحياء 2-2",
    shortTitle: "أ2-2",
    subtitle: "السنة الثانية · التعليم الثانوي · نظام المسارات",
    desc: "أجهزة جسم الإنسان، والتكاثر الخلوي، والوراثة. بمجسمات ثلاثية الأبعاد وتجارب تفاعلية وبنك أسئلة.",
    icon: "🫀",

    /* فيروزي المقرر من شريط الغلاف الرسمي، والذهبي مشترك مع بقية الكتب */
    theme: { spineColor: "#135E66", accentColor: "#B87425", backColor: "#eef4f3" },

    /* الغلاف: صورة الغلاف الرسمي (طبعة 1448 - 2026) مقصوصة على خط القص بنسبة أغلفة بقية الكتب */
    cover: {
      imageUrl: "assets/covers/bio2-2.png",
      title: "الأحياء 2-2",
      spineTitle: "الأحياء 2-2",
      emblem: "cell-dna",
      leather: "#17484e",
      leatherTint: { dark: 0x0e3a40, light: 0x135E66 },
      headband: ["#b8954a", "#0e3a40"],
      headbandSheen: 0xa9dcd8,
      spineLining: 0x08201f
    },

    book: {
      brand: "الأحياء 2-2 • المنصة التفاعلية",
      welcomeChapter: "الأحياء 2-2",
      docTitle: "الأحياء 2-2",
      /* دروس متعددة الصفحات كما في bio2-1.js. المخطط وقواعد المحتوى: docs/bio21-content-schema.md */
      pager: true,
      /* سقف صفحات الدرس في تدقيق ?debug=layout */
      maxPages: 3,
      /* أول صفحة من المسرد (ص 303–312) */
      glossaryFrom: 303,
      content: {
        ch1: "data/bio2-2/content/ch1.json",
        ch2: "data/bio2-2/content/ch2.json",
        ch3: "data/bio2-2/content/ch3.json",
        ch4: "data/bio2-2/content/ch4.json",
        ch5: "data/bio2-2/content/ch5.json",
        ch6: "data/bio2-2/content/ch6.json",
        ch7: "data/bio2-2/content/ch7.json",
        ch8: "data/bio2-2/content/ch8.json",
        ch9: "data/bio2-2/content/ch9.json",
        ch10: "data/bio2-2/content/ch10.json",
        ref: "data/bio2-2/content/ref.json"
      },
      /* بنك الأسئلة في تبويب «اختبر فهمك» (js/ui/question-bank.js): ملف لكل فصل مكتمل، يُحمَّل عند الحاجة */
      bank: {
        ch1: "data/bio2-2/bank/ch1.json",
        ch2: "data/bio2-2/bank/ch2.json",
        ch3: "data/bio2-2/bank/ch3.json",
        ch4: "data/bio2-2/bank/ch4.json",
        ch5: "data/bio2-2/bank/ch5.json",
        ch6: "data/bio2-2/bank/ch6.json",
        ch7: "data/bio2-2/bank/ch7.json",
        ch8: "data/bio2-2/bank/ch8.json",
        ch9: "data/bio2-2/bank/ch9.json",
        ch10: "data/bio2-2/bank/ch10.json"
      }
    },

    /* لوحات الفواصل والخلفيات: إعادة استخدام الموجود في المحرك فقط */
    chapters: {
      ch1: { motif: 6, world: 21, caption: "Skeletal and Muscular Systems" },
      ch2: { motif: 2, world: 22, caption: "Nervous System" },
      ch3: { motif: 4, world: 23, caption: "Circulatory, Respiratory, and Excretory Systems" },
      ch4: { motif: 7, world: 24, caption: "Digestive and Endocrine Systems" },
      ch5: { motif: 6, world: 25, caption: "Human Reproduction and Development" },
      ch6: { motif: 3, world: 26, caption: "Immune System" },
      ch7: { motif: 4, world: 27, caption: "Cellular Reproduction" },
      ch8: { motif: 1, world: 28, caption: "Sexual Reproduction and Genetics" },
      ch9: { motif: 2, world: 29, caption: "Complex Inheritance and Human Heredity" },
      ch10: { motif: 1, world: 30, caption: "Molecular Genetics" },
      ref: { motif: 6, world: 1, caption: "Student Reference" }
    },
    chapterDefaults: { motif: 1, world: 1, caption: "" },

    /* صور بطاقات الفصول لم تتوفر بعد: assets.chapterImages غير محدد فتظهر البطاقات برقم الفصل */
    data: { manifestUrl: "data/bio2-2/manifest.json" }
  });
})(window);
