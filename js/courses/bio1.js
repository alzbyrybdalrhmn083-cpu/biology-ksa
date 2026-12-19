/* ==========================================================================
   biology-ksa — js/courses/bio1.js
   إعداد مقرر «أحياء ١». كل ما يخص هذا المقرر يعيش هنا وفي data/bio1/ فقط.
   تحذير: المعرّف والروابط ومفاتيح التخزين هنا مستخدمة لدى الطلاب منذ الإطلاق؛
   تغييرها يُضيّع تقدّمهم المحفوظ (آخر درس) وروابطهم المحفوظة.
   ========================================================================== */
(function (global) {
  "use strict";

  global.BioCourses.register({
    id: "bio1",
    isDefault: true,          // روابطه بلا ?course (كما كانت منذ الإطلاق)
    available: true,
    order: 1,

    /* الهوية والنصوص */
    code: "BIO 101",
    title: "أحياء ١",
    shortTitle: "أ١",
    subtitle: "السنة الأولى المشتركة · نظام المسارات",
    desc: "رحلة علمية تفاعلية في طبيعة الحياة، التصنيف، البكتيريا والفيروسات، الطلائعيات، الفطريات، واللافقاريات مع مجسمات تشريحية وتجارب حية.",
    icon: "🧫",

    /* ألوان الغلاف في البوابة ومقرراتي (الكتاب العائم) */
    theme: { spineColor: "#0F6E65", accentColor: "#B87425", backColor: "#f3f1ea" },

    /* غلاف المقرر: الصورة في البوابة، والنقش الذهبي وألوان الجلد في الكتاب ثلاثي الأبعاد */
    cover: {
      imageUrl: "assets/covers/bio1.png",
      title: "أحياء ١",
      spineTitle: "أحياء ١",
      leather: "#24533f",                                   // لون الجلد في خامة الغلاف والكعب المنقوشة
      leatherTint: { dark: 0x173a2c, light: 0x1F4D3A },     // صبغة الجلد السادة حسب السمة
      headband: ["#b8954a", "#173d2d"],                     // شريط رأس الكعب (خيطان متعاقبان)
      headbandSheen: 0x9fd8b5,
      spineLining: 0x0f2119
    },

    /* نصوص صفحات الكتاب ثلاثي الأبعاد وعنوان المتصفح */
    book: {
      brand: "أحياء ١ • المنصة التفاعلية",
      welcomeChapter: "أحياء ١",
      docTitle: "أحياء ١",
      /* دروس متعددة الصفحات (js/book3d/lesson-pager.js) بالطريقة نفسها في bio2-1.js: الدرس الذي له blocks
         يُقسم إلى صفحات، وبقية الدروس تبقى صفحة واحدة كما هي. المخطط: docs/bio21-content-schema.md */
      pager: true,
      content: {
        ch1: "data/bio1/content/ch1.json",
        ch2: "data/bio1/content/ch2.json",
        ch3: "data/bio1/content/ch3.json",
        ch4: "data/bio1/content/ch4.json",
        ch5: "data/bio1/content/ch5.json",
        ch6: "data/bio1/content/ch6.json",
        ch7: "data/bio1/content/ch7.json",
        ch8: "data/bio1/content/ch8.json",
        ref: "data/bio1/content/ref.json"
      }
    },

    /* الفصول: motif = لوحة فاصل الفصل (js/book3d/divider-ornaments.js)،
       world = خلفية الفصل الحية (js/background/worlds)، caption = تعليق لوحة الفاصل */
    chapters: {
      ch1: { motif: 1, world: 1, caption: "اللولب المزدوج وأزواج القواعد — لغة الحياة المشتركة" },
      ch2: { motif: 2, world: 2, caption: "شجرة القرابة: من فوق المملكة إلى النوع" },
      ch3: { motif: 3, world: 3, caption: "المحفظة العشرينية والفاجات وسلاسل العصيات" },
      ch4: { motif: 4, world: 4, caption: "شبكة الراديولاريا وحلقة الدياتوم" },
      ch5: { motif: 5, world: 5, caption: "خياشيم القلنسوة وشبكة الغزل الفطري" },
      ch6: { motif: 6, world: 6, caption: "التناظر الجانبي والطبقات الجنينية الثلاث" },
      ch7: { motif: 7, world: 7, caption: "حلزون النوتي اللوغاريتمي والحلقات المقسّمة" },
      ch8: { motif: 8, world: 8, caption: "العين المركبة وصفائح الهيكل الخارجي" },
      ref: { motif: 9, world: 1, caption: "التناظر الخماسي — مرجعيات الطالب ومهاراته" }
    },
    chapterDefaults: { motif: 9, world: 1, caption: "التناظر الخماسي — مرجعيات الطالب ومهاراته" },

    assets: { chapterImages: "assets/chapters/bio1/" },

    /* البيانات: تُجلب عند تفعيل المقرر فقط */
    data: { manifestUrl: "data/bio1/manifest.json" },

    /* مفاتيح التخزين القديمة (لا تُغيَّر) */
    storage: { last: "bioksa:last" }
  });
})(window);
