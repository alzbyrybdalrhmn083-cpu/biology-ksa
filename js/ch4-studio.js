/**
 * حزمة استوديو الفصل الرابع (الطلائعيات)
 * - تضيف 4 مجسمات 3D جديدة (البراميسيوم، الأميبا، اليوجلينا، الدياتوم)
 * - تضيف 6 أشكال علمية مهمة من الكتاب + 3 مختبرات تفاعلية مخصصة لدروس 4-1 و 4-2 و 4-rev
 */
(() => {
  /* ==================== أولاً: 4 مجسمات 3D جديدة للفصل الرابع ==================== */
  function buildParameciumModel(group) {
    // القشيرة الخارجية الشفافة على شكل خف (الشكل 4-5 ص 96)
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 36, 26),
      new THREE.MeshPhongMaterial({
        color: 0xd97706, transparent: true, opacity: 0.24, shininess: 90,
        depthWrite: false, side: THREE.DoubleSide, emissive: 0xb45309, emissiveIntensity: 0.18
      })
    );
    body.scale.set(2.05, 0.88, 0.72);
    body.userData = { baseOpacity: 0.24, baseEmissive: 0.18, explodeVec: new THREE.Vector3(0, 0, 0) };
    group.add(body);

    // الهديبات المحيطية (Cilia)
    const ciliaMeshes = [];
    for (let i = 0; i < 36; i++) {
      const theta = (i / 36) * Math.PI * 2;
      const layer = (i % 3) - 1;
      const rx = Math.cos(theta) * 2.38;
      const ry = Math.sin(theta) * 1.02;
      const rz = layer * 0.34;
      const dir = new THREE.Vector3(rx / 2.38, ry / 1.02, rz * 0.6).normalize();
      const c = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.36, 6),
        new THREE.MeshPhongMaterial({ color: 0xfde68a, transparent: true, opacity: 0.88, emissive: 0xf59e0b, emissiveIntensity: 0.24 })
      );
      c.position.set(rx * 0.98, ry * 0.98, rz);
      c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      c.userData = { baseOpacity: 0.88, baseEmissive: 0.24, explodeVec: dir.clone().multiplyScalar(0.55) };
      group.add(c);
      ciliaMeshes.push(c);
    }

    // الميزاب الفمي والبلعوم
    const groove = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.12, 1.05, 16),
      new THREE.MeshPhongMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.85, emissive: 0xd97706, emissiveIntensity: 0.25 })
    );
    groove.position.set(0.25, 0.56, 0.18);
    groove.rotation.z = 1.05;
    groove.userData = { baseOpacity: 0.85, baseEmissive: 0.25, explodeVec: new THREE.Vector3(0.2, 0.9, 0.35) };
    group.add(groove);

    // النواة الكبيرة والنواة الصغيرة
    const macro = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 26, 20),
      new THREE.MeshPhongMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.94, emissive: 0x6d28d9, emissiveIntensity: 0.3 })
    );
    macro.scale.set(1.22, 0.85, 0.85);
    macro.position.set(-0.78, -0.05, 0.04);
    macro.userData = { baseOpacity: 0.94, baseEmissive: 0.3, explodeVec: new THREE.Vector3(-0.6, 0.65, 0.5) };
    group.add(macro);

    const micro = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 18, 14),
      new THREE.MeshPhongMaterial({ color: 0xe879f9, transparent: true, opacity: 0.96, emissive: 0xc026d3, emissiveIntensity: 0.36 })
    );
    micro.position.set(-0.32, -0.26, 0.16);
    micro.userData = { baseOpacity: 0.96, baseEmissive: 0.36, explodeVec: new THREE.Vector3(-0.2, -0.75, 0.65) };
    group.add(micro);

    // الفجوة المنقبضة النجمية (تنظيم الماء)
    const vacMeshes = [];
    const vacCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 22, 16),
      new THREE.MeshPhongMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.94, emissive: 0xe11d48, emissiveIntensity: 0.34 })
    );
    vacCore.position.set(1.12, -0.14, 0.05);
    vacCore.userData = { baseOpacity: 0.94, baseEmissive: 0.34, explodeVec: new THREE.Vector3(0.95, -0.35, 0.55) };
    group.add(vacCore);
    vacMeshes.push(vacCore);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const ray = new THREE.Mesh(
        new THREE.ConeGeometry(0.06, 0.38, 8),
        new THREE.MeshPhongMaterial({ color: 0xfb7185, transparent: true, opacity: 0.9, emissive: 0xe11d48, emissiveIntensity: 0.25 })
      );
      ray.position.set(1.12 + Math.cos(a) * 0.38, -0.14 + Math.sin(a) * 0.38, 0.05);
      ray.rotation.z = a - Math.PI / 2;
      ray.userData = { baseOpacity: 0.9, baseEmissive: 0.25, explodeVec: new THREE.Vector3(0.95 + Math.cos(a) * 0.2, -0.35 + Math.sin(a) * 0.2, 0.55) };
      group.add(ray);
      vacMeshes.push(ray);
    }

    // الفجوات الغذائية
    const foodMeshes = [];
    [[0.15, -0.25, -0.15], [0.48, 0.06, -0.22], [-0.08, 0.14, 0.24], [0.35, -0.45, 0.18]].forEach(([x, y, z]) => {
      const fv = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 16, 12),
        new THREE.MeshPhongMaterial({ color: 0x10b981, transparent: true, opacity: 0.92, emissive: 0x059669, emissiveIntensity: 0.26 })
      );
      fv.position.set(x, y, z);
      fv.userData = { baseOpacity: 0.92, baseEmissive: 0.26 };
      group.add(fv);
      foodMeshes.push(fv);
    });

    return [
      { key: "pellicle", label: "القشيرة والهديبات", desc: "تغطي القشيرة الجسم بالكامل وتنغرس تحتها الأكياس الخيطية، وتدفع الهديبات البراميسيوم في الماء وتوجه الطعام للميزاب الفمي.", meshes: [body, ...ciliaMeshes] },
      { key: "nuclei", label: "النواة الكبيرة والصغيرة", desc: "النواة الكبيرة تسيطر على الوظائف الحيوية (التغذي والاتزان المائي)، بينما تلعب النواة الصغيرة دوراً رئيساً في التكاثر والاقتران.", meshes: [macro, micro] },
      { key: "vacuole", label: "الفجوة المنقبضة النجمية", desc: "تجمع الماء الزائد الداخل بالخاصية الأسموزية في البيئات منخفضة التركيز وتطرده للخارج لحفظ الاتزان الداخلي.", meshes: vacMeshes },
      { key: "food", label: "الميزاب الفمي والفجوات الغذائية", desc: "يدخل الطعام عبر الميزاب الفمي والمريء ليتجمع في فجوات غذائية تُهضم وتُطرح فضلاتها عبر فتحة الإخراج.", meshes: [groove, ...foodMeshes] }
    ];
  }

  function buildAmoebaModel(group) {
    const bodyMat = new THREE.MeshPhongMaterial({
      color: 0x38bdf8, transparent: true, opacity: 0.34, shininess: 105,
      depthWrite: false, side: THREE.DoubleSide, emissive: 0x0284c7, emissiveIntensity: 0.22
    });
    const center = new THREE.Mesh(new THREE.SphereGeometry(1.18, 30, 24), bodyMat);
    center.scale.set(1.15, 0.85, 0.65);
    center.userData = { baseOpacity: 0.34, baseEmissive: 0.22, explodeVec: new THREE.Vector3(0, 0, 0) };
    group.add(center);

    // الأقدام الكاذبة (Pseudopods)
    const pseudoMeshes = [center];
    const arms = [
      [1.25, 0.85, 0.12, 0.32, 1.35, -0.75],
      [1.35, -0.22, 0.15, 0.3, 1.25, -1.45],
      [-1.32, 0.55, -0.1, 0.36, 1.3, 0.95],
      [-1.08, -0.92, 0.15, 0.34, 1.25, 2.25],
      [0.15, -1.25, -0.18, 0.32, 1.1, 3.05]
    ];
    arms.forEach(([x, y, z, r, len, rotZ]) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r, len, 18), bodyMat);
      arm.position.set(x * 0.68, y * 0.68, z);
      arm.rotation.z = rotZ;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(r * 0.76, 16, 14), bodyMat);
      tip.position.set(x * 1.05, y * 1.05, z);
      [arm, tip].forEach(m => {
        m.userData = { baseOpacity: 0.34, baseEmissive: 0.22, explodeVec: new THREE.Vector3(x * 0.35, y * 0.35, z) };
        group.add(m);
        pseudoMeshes.push(m);
      });
    });

    // النواة
    const nucleus = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 26, 20),
      new THREE.MeshPhongMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.94, emissive: 0x6d28d9, emissiveIntensity: 0.3 })
    );
    nucleus.position.set(-0.22, 0.12, 0.06);
    nucleus.userData = { baseOpacity: 0.94, baseEmissive: 0.3, explodeVec: new THREE.Vector3(-0.5, 0.55, 0.65) };
    group.add(nucleus);

    // الفجوة المنقبضة
    const cv = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 22, 16),
      new THREE.MeshPhongMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.94, emissive: 0xe11d48, emissiveIntensity: 0.32 })
    );
    cv.position.set(0.46, -0.35, 0.16);
    cv.userData = { baseOpacity: 0.94, baseEmissive: 0.32, explodeVec: new THREE.Vector3(0.65, -0.55, 0.65) };
    group.add(cv);

    // الفريسة داخل فجوة غذائية تتشكل بين القدمين الكاذبتين
    const prey = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 18, 14),
      new THREE.MeshPhongMaterial({ color: 0x22c55e, transparent: true, opacity: 0.96, emissive: 0x15803d, emissiveIntensity: 0.35 })
    );
    prey.scale.set(1.45, 0.72, 0.72);
    prey.position.set(1.48, 0.34, 0.14);
    prey.userData = { baseOpacity: 0.96, baseEmissive: 0.35, explodeVec: new THREE.Vector3(1.25, 0.4, 0.5) };
    group.add(prey);

    const foodVac = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 20, 16),
      new THREE.MeshPhongMaterial({ color: 0x10b981, transparent: true, opacity: 0.55, emissive: 0x059669, emissiveIntensity: 0.22 })
    );
    foodVac.position.set(-0.48, -0.45, -0.08);
    foodVac.userData = { baseOpacity: 0.55, baseEmissive: 0.22, explodeVec: new THREE.Vector3(-0.7, -0.6, -0.45) };
    group.add(foodVac);

    return [
      { key: "pseudopods", label: "الأقدام الكاذبة والغشاء الخلوي", desc: "اندفاعات مرنة للغشاء الخلوي بفعل السيتوبلازم تُستخدم للحركة والتفافها حول الفريسة للتغذي (كما يخرج الأكسجين والفضلات عبر الغشاء بالانتشار).", meshes: pseudoMeshes },
      { key: "prey", label: "التهام الفريسة والفجوة الغذائية", desc: "تُحفز مثيرات كيميائية الأميبا لتمد أقداماً كاذبة تحيط بالفريسة وتكوّن فجوة غذائية تفرز إنزيمات هاضمة.", meshes: [prey, foodVac] },
      { key: "nucleus", label: "النواة", desc: "تتحكم بالعمليات الحيوية وتنقسم عند التكاثر اللاجنسي لإنتاج خليتين متطابقتين.", meshes: [nucleus] },
      { key: "cv", label: "الفجوة المنقبضة", desc: "تطرد الماء الزائد للحفاظ على الاتزان الداخلي في المياه العذبة.", meshes: [cv] }
    ];
  }

  function buildEuglenaModel(group) {
    // جسم اليوجلينا المغزلي (القشيرة) — مطابق للشكل 4-16 ص 104 والاختبار المقنن ص 119
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.86, 36, 26),
      new THREE.MeshPhongMaterial({
        color: 0x16a34a, transparent: true, opacity: 0.26, shininess: 100,
        depthWrite: false, side: THREE.DoubleSide, emissive: 0x15803d, emissiveIntensity: 0.2
      })
    );
    body.scale.set(0.95, 2.32, 0.82);
    body.userData = { baseOpacity: 0.26, baseEmissive: 0.2, explodeVec: new THREE.Vector3(0, 0, 0) };
    group.add(body);

    // 1. البلاستيدات الخضراء (رقم 1 في المقنن)
    const chloroMeshes = [];
    [[0.28, 0.65, 0.22], [-0.32, 0.35, -0.18], [0.25, -0.58, -0.22], [-0.26, -0.88, 0.2], [0.05, -1.25, 0.05], [-0.22, 0.92, 0.16]].forEach(([x, y, z], i) => {
      const ch = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 18, 14),
        new THREE.MeshPhongMaterial({ color: 0x22c55e, transparent: true, opacity: 0.96, emissive: 0x15803d, emissiveIntensity: 0.34 })
      );
      ch.scale.set(0.85, 1.55, 0.65);
      ch.position.set(x, y, z);
      ch.rotation.z = 0.25 * (i % 2 === 0 ? 1 : -1);
      ch.userData = { baseOpacity: 0.96, baseEmissive: 0.34 };
      group.add(ch);
      chloroMeshes.push(ch);
    });

    // 2. النواة (رقم 2 في المقنن)
    const nucleus = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 26, 20),
      new THREE.MeshPhongMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.95, emissive: 0x6d28d9, emissiveIntensity: 0.3 })
    );
    nucleus.position.set(0, -0.1, 0);
    nucleus.userData = { baseOpacity: 0.95, baseEmissive: 0.3, explodeVec: new THREE.Vector3(0, 0, 0.9) };
    group.add(nucleus);

    // 3. الفجوة المنقبضة (رقم 3 في المقنن)
    const cv = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 20, 16),
      new THREE.MeshPhongMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.95, emissive: 0xd97706, emissiveIntensity: 0.32 })
    );
    cv.position.set(0.28, 1.18, 0.18);
    cv.userData = { baseOpacity: 0.95, baseEmissive: 0.32, explodeVec: new THREE.Vector3(0.85, 0.45, 0.55) };
    group.add(cv);

    // 4. البقعة العينية (رقم 4 في المقنن)
    const eyespot = new THREE.Mesh(
      new THREE.SphereGeometry(0.165, 18, 14),
      new THREE.MeshPhongMaterial({ color: 0xef4444, transparent: true, opacity: 0.98, emissive: 0xdc2626, emissiveIntensity: 0.5 })
    );
    eyespot.position.set(-0.28, 1.32, 0.25);
    eyespot.userData = { baseOpacity: 0.98, baseEmissive: 0.5, explodeVec: new THREE.Vector3(-0.85, 0.55, 0.65) };
    group.add(eyespot);

    // السوط الأمامي الطويل (للحركة نحو الضوء)
    const flagPts = [
      new THREE.Vector3(0, 1.85, 0),
      new THREE.Vector3(0.28, 2.32, 0.16),
      new THREE.Vector3(-0.26, 2.75, -0.14),
      new THREE.Vector3(0.22, 3.15, 0.1)
    ];
    const flagellum = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(flagPts), 36, 0.045, 8, false),
      new THREE.MeshPhongMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.96, emissive: 0x0284c7, emissiveIntensity: 0.34 })
    );
    flagellum.position.set(0, -0.35, 0);
    flagellum.userData = { baseOpacity: 0.96, baseEmissive: 0.34, explodeVec: new THREE.Vector3(0, 0.9, 0) };
    group.add(flagellum);

    return [
      { key: "chloro", label: "1. البلاستيدات الخضراء", desc: "تلتقط طاقة ضوء الشمس للقيام بالبناء الضوئي (رقم 1 في سؤال الاختبار المقنن ص 119)، وتجعل اليوجلينا ذاتية التغذي بالضوء.", meshes: chloroMeshes },
      { key: "nucleus", label: "2. النواة", desc: "مركز التحكم الوراثي في الخلية الحقيقية النوى (رقم 2 في رسم الاختبار المقنن).", meshes: [nucleus] },
      { key: "cv", label: "3. الفجوة المنقبضة", desc: "تطرد الماء الزائد خارج الخلية للحفاظ على الاتزان الداخلي في المياه العذبة (رقم 3).", meshes: [cv] },
      { key: "eyespot", label: "4. البقعة العينية", desc: "تُحس بالضوء وتوجّه اليوجلينا نحوه للقيام بالبناء الضوئي (رقم 4 في رسم الاختبار المقنن ص 119).", meshes: [eyespot] },
      { key: "flagellum", label: "القشيرة والسوط", desc: "لليوجلينا «قشيرة» مرنة بدلاً من الجدار الخلوي، وتتحرك بالسوط نحو الضوء أو الطعام.", meshes: [body, flagellum] }
    ];
  }

  function buildDiatomModel(group) {
    // نصفان غير متساويين من السيليكا كصندوق وغطاء (الشكل 4-13 ص 102)
    const lidMat = new THREE.MeshPhongMaterial({
      color: 0x67e8f9, transparent: true, opacity: 0.38, shininess: 130,
      depthWrite: false, side: THREE.DoubleSide, emissive: 0x0891b2, emissiveIntensity: 0.24
    });
    const upperValve = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.56, 36), lidMat);
    upperValve.position.set(0, 0.28, 0);
    upperValve.userData = { baseOpacity: 0.38, baseEmissive: 0.24, explodeVec: new THREE.Vector3(0, 1.05, 0) };
    group.add(upperValve);

    const upperWire = new THREE.Mesh(
      new THREE.CylinderGeometry(1.77, 1.77, 0.58, 24),
      new THREE.MeshBasicMaterial({ color: 0xa5f3fc, wireframe: true, transparent: true, opacity: 0.35 })
    );
    upperWire.position.set(0, 0.28, 0);
    upperWire.userData = { baseOpacity: 0.35, isWireframe: true, explodeVec: new THREE.Vector3(0, 1.05, 0) };
    group.add(upperWire);

    const baseMat = new THREE.MeshPhongMaterial({
      color: 0x34d399, transparent: true, opacity: 0.38, shininess: 130,
      depthWrite: false, side: THREE.DoubleSide, emissive: 0x059669, emissiveIntensity: 0.24
    });
    const lowerValve = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.56, 0.54, 36), baseMat);
    lowerValve.position.set(0, -0.24, 0);
    lowerValve.userData = { baseOpacity: 0.38, baseEmissive: 0.24, explodeVec: new THREE.Vector3(0, -1.05, 0) };
    group.add(lowerValve);

    const lowerWire = new THREE.Mesh(
      new THREE.CylinderGeometry(1.58, 1.58, 0.56, 24),
      new THREE.MeshBasicMaterial({ color: 0x6ee7b7, wireframe: true, transparent: true, opacity: 0.35 })
    );
    lowerWire.position.set(0, -0.24, 0);
    lowerWire.userData = { baseOpacity: 0.35, isWireframe: true, explodeVec: new THREE.Vector3(0, -1.05, 0) };
    group.add(lowerWire);

    // قطرات الزيت الذهبية (تخزين الغذاء للطفو)
    const oilMeshes = [];
    [[0.65, 0.02, 0.45], [-0.72, -0.02, 0.32], [0.15, 0.04, -0.78], [-0.35, -0.02, -0.58]].forEach(([x, y, z]) => {
      const oil = new THREE.Mesh(
        new THREE.SphereGeometry(0.27, 20, 16),
        new THREE.MeshPhongMaterial({ color: 0xfacc15, transparent: true, opacity: 0.96, shininess: 110, emissive: 0xca8a04, emissiveIntensity: 0.36 })
      );
      oil.position.set(x, y, z);
      oil.userData = { baseOpacity: 0.96, baseEmissive: 0.36 };
      group.add(oil);
      oilMeshes.push(oil);
    });

    // البلاستيدات ذات صبغة الكاروتين الذهبية
    const plastidMeshes = [];
    [[0, 0.02, 0.05], [0.95, 0, -0.35], [-0.92, 0, -0.22]].forEach(([x, y, z]) => {
      const p = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.18, 0.38),
        new THREE.MeshPhongMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.94, emissive: 0xd97706, emissiveIntensity: 0.28 })
      );
      p.position.set(x, y, z);
      p.rotation.y = x;
      p.userData = { baseOpacity: 0.94, baseEmissive: 0.28 };
      group.add(p);
      plastidMeshes.push(p);
    });

    return [
      { key: "upper", label: "النصف العلوي (الغطاء السيليكي)", desc: "نصف أكبر ينطبق على النصف السفلي كصندوق بغطاء؛ يتكون من «السيليكا» الصلبة التي تبنيها الدياتومات ذرة بذرة (رقائق السليكون الحية).", meshes: [upperValve, upperWire] },
      { key: "lower", label: "النصف السفلي (القاعدة السيليكية)", desc: "نصف أصغر قليلاً، ومع تكرار الانقسام اللاجنسي يصغر حجم الخلية الصغرى حتى تنقسم منصفاً للتكاثر الجنسي واستعادة الحجم الأصلي.", meshes: [lowerValve, lowerWire] },
      { key: "oil", label: "قطرات الزيت الذهبية (الطفو)", desc: "تخزن الدياتومات غذاءها على شكل «زيوت» بدلاً من الكربوهيدرات لتمكينها من الطفو قرب سطح الماء وامتصاص ضوء الشمس.", meshes: oilMeshes },
      { key: "carotene", label: "صبغة الكاروتين الثانوية", desc: "تكسب الدياتومات اللون الأصفر الذهبي وتساعدها على امتصاص الضوء الأخضر تحت سطح الماء.", meshes: plastidMeshes }
    ];
  }

  if (typeof MODEL_CATALOG !== "undefined") {
    MODEL_CATALOG.paramecium = {
      name: "البراميسيوم (الهدبيات)",
      title: "تركيب البراميسيوم — القشيرة والهديبات والفجوة المنقبضة والنواتان",
      cameraZ: 6.2,
      builder: buildParameciumModel
    };
    MODEL_CATALOG.amoeba = {
      name: "الأميبا (اللحميات)",
      title: "الأميبا — الأقدام الكاذبة للحركة والتهام الفريسة",
      cameraZ: 5.8,
      builder: buildAmoebaModel
    };
    MODEL_CATALOG.euglena = {
      name: "اليوجلينا (ص 104 و 119)",
      title: "اليوجلينا — تجمع صفات النبات (البلاستيدات) والحيوان (القشيرة والبقعة العينية)",
      cameraZ: 6.4,
      builder: buildEuglenaModel
    };
    MODEL_CATALOG.diatom = {
      name: "الدياتوم (جدار السيليكا)",
      title: "الدياتوم — صندوق سيليكا من نصفين وزيوت للطفو (رقائق السليكون الحية)",
      cameraZ: 5.6,
      builder: buildDiatomModel
    };
  }

  /* ==================== ثانياً: 6 أشكال علمية مهمة من الكتاب ==================== */
  const CH4_FIGURES = {
    protistGroups: {
      ref: "الجدول ٤-١ · ص 91",
      title: "تصنيف الطلائعيات إلى 3 مجموعات بحسب التغذي",
      desc: "تصنّف مملكة الطلائعيات (أكثر من 200,000 نوع حقيقي النوى) حسب طريقة الحصول على الغذاء إلى أوليات وطحالب وشبيهة بالفطريات.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="115" y="10" width="190" height="28" rx="9" fill="#0f3f33" stroke="#34d399"/><text x="210" y="28" fill="#ecfdf5" font-size="12">مملكة الطلائعيات (حقيقية النوى)</text>
        <path d="M210 38 L210 54 M72 54 L348 54 M72 54 L72 68 M210 54 L210 68 M348 54 L348 68" stroke="#34d399" stroke-width="2"/>

        <rect x="10" y="68" width="124" height="118" rx="12" fill="#2d1522" stroke="#f43f5e"/>
        <text x="72" y="89" fill="#fda4af" font-size="12">شبيهة بالحيوانات</text>
        <text x="72" y="106" fill="#fecdd3" font-size="11">(الأوليات)</text>
        <text x="72" y="128" fill="#fff" font-size="10.5">تلتهم مخلوقات أخرى</text>
        <text x="72" y="145" fill="#ffe4e6" font-size="10">الأميبا · البراميسيوم</text>
        <text x="72" y="162" fill="#fda4af" font-size="10">البلازموديوم · التريبانوسوما</text>

        <rect x="148" y="68" width="124" height="118" rx="12" fill="#083024" stroke="#10b981"/>
        <text x="210" y="89" fill="#6ee7b7" font-size="12">شبيهة بالنباتات</text>
        <text x="210" y="106" fill="#a7f3d0" font-size="11">(الطحالب)</text>
        <text x="210" y="128" fill="#fff" font-size="10.5">ذاتية بالبناء الضوئي</text>
        <text x="210" y="145" fill="#d1fae5" font-size="10">عشب البحر · الدياتومات</text>
        <text x="210" y="162" fill="#6ee7b7" font-size="10">اليوجلينا · الخضراء والحمراء</text>

        <rect x="286" y="68" width="124" height="118" rx="12" fill="#2b1e0a" stroke="#f59e0b"/>
        <text x="348" y="89" fill="#fcd34d" font-size="12">شبيهة بالفطريات</text>
        <text x="348" y="106" fill="#fde68a" font-size="11">(جدار سيليلوز)</text>
        <text x="348" y="128" fill="#fff" font-size="10.5">تمتص الغذاء المتحلل</text>
        <text x="348" y="145" fill="#fef3c7" font-size="10">الفطريات الغروية</text>
        <text x="348" y="162" fill="#fcd34d" font-size="10">المائية · البياض الزغبي</text>
      </svg>`
    },
    symbiosisCh4: {
      ref: "ص 88 و 92 و 93",
      title: "ثلاث علاقات تكافلية مشهورة للطلائعيات في الكتاب",
      desc: "تقيم الطلائعيات علاقات تبادل منفعة مهمة: هضم الخشب للنمل الأبيض، تمويه كسلان الشجرة، والعيش داخل خلايا شجرة الجنكة (Endophytic).",
      svg: `<svg viewBox="0 0 420 198" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="10" y="14" width="126" height="170" rx="14" fill="#2c1d0d" stroke="#f59e0b"/>
        <text x="73" y="42" fill="#fcd34d" font-size="12.5">1. النمل الأبيض</text>
        <circle cx="73" cy="84" r="24" fill="#92400e" stroke="#fbbf24"/>
        <text x="73" y="89" fill="#fff" font-size="11">سوطيات</text>
        <text x="73" y="130" fill="#fef3c7" font-size="10.5">تعيش في أمعائه</text>
        <text x="73" y="148" fill="#fde68a" font-size="10.5">وتهضم له سيليلوز</text>
        <text x="73" y="166" fill="#fbbf24" font-size="10.5">الخشب للبقاء حياً</text>

        <rect x="147" y="14" width="126" height="170" rx="14" fill="#083024" stroke="#10b981"/>
        <text x="210" y="42" fill="#6ee7b7" font-size="12.5">2. كسلان الشجرة</text>
        <circle cx="210" cy="84" r="24" fill="#065f46" stroke="#34d399"/>
        <text x="210" y="89" fill="#fff" font-size="11">طحالب خضراء</text>
        <text x="210" y="130" fill="#d1fae5" font-size="10.5">تنمو على شعره</text>
        <text x="210" y="148" fill="#a7f3d0" font-size="10.5">فتمنحه تمويهاً أخضر</text>
        <text x="210" y="166" fill="#6ee7b7" font-size="10.5">بين أوراق الغابة</text>

        <rect x="284" y="14" width="126" height="170" rx="14" fill="#0d2a3d" stroke="#38bdf8"/>
        <text x="347" y="42" fill="#7dd3fc" font-size="12.5">3. شجرة الجنكة</text>
        <circle cx="347" cy="84" r="24" fill="#0369a1" stroke="#38bdf8"/>
        <text x="347" y="89" fill="#fff" font-size="10">Endophytic</text>
        <text x="347" y="130" fill="#e0f2fe" font-size="10.5">طحلب أخضر يعيش</text>
        <text x="347" y="148" fill="#bae6fd" font-size="10.5">داخل سيتوبلازم خلية</text>
        <text x="347" y="166" fill="#7dd3fc" font-size="10.5">النبات (2002م)</text>
      </svg>`
    },
    malariaCycle: {
      ref: "الشكل ٤-٨ · ص 99",
      title: "دورة حياة طفيل البلازموديوم (مرض الملاريا)",
      desc: "يحتاج البلازموديوم لعائلين: أنثى بعوضة الأنوفيلس (العائل الأول؛ التكاثر الجنسي والسبوروزويت) والإنسان (العائل الثاني؛ الكبد وخلايا الدم الحمراء).",
      svg: `<svg viewBox="0 0 420 205" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <ellipse cx="210" cy="108" rx="146" ry="70" fill="none" stroke="#f43f5e" stroke-width="2.5" stroke-dasharray="6 4"/>
        <rect x="128" y="14" width="164" height="36" rx="10" fill="#4c1d24" stroke="#fb7185"/>
        <text x="210" y="30" fill="#ffe4e6" font-size="11">1. لسعة أنثى الأنوفيلس المصابة</text>
        <text x="210" y="44" fill="#fda4af" font-size="9.5">تحقن السبوروزويت بدم الإنسان</text>

        <rect x="278" y="82" width="132" height="46" rx="10" fill="#5c2116" stroke="#f97316"/>
        <text x="344" y="101" fill="#ffedd5" font-size="11">2. خلايا الكبد</text>
        <text x="344" y="117" fill="#fdba74" font-size="9.5">تكاثر لاجنسي ← ميروزويتات</text>

        <rect x="126" y="154" width="168" height="40" rx="10" fill="#881337" stroke="#f43f5e"/>
        <text x="210" y="172" fill="#fff" font-size="11">3. انفجار خلايا الدم الحمراء</text>
        <text x="210" y="187" fill="#fecdd3" font-size="9.5">إطلاق ميروزويتات وأمشاج بالدم</text>

        <rect x="10" y="82" width="132" height="46" rx="10" fill="#1e293b" stroke="#38bdf8"/>
        <text x="76" y="101" fill="#e0f2fe" font-size="11">4. معدة البعوضة</text>
        <text x="76" y="117" fill="#7dd3fc" font-size="9.5">زيجوت + انقسام منصف ← سبوروزويت</text>
      </svg>`
    },
    alternationGen: {
      ref: "الشكل ٤-٢١ والشكل ٤-١٨ · ص 105 و 108",
      title: "تعاقب الأجيال في الطحالب (2n ↔ 1n) + تركيب عشب البحر",
      desc: "يتعاقب الجيل البوغي (2n) مع الجيل المشيجي (1n) في خس البحر، بينما تبقي المثانة الهوائية شفرات عشب البحر طافية قرب الضوء.",
      svg: `<svg viewBox="0 0 420 205" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="8" y="10" width="246" height="186" rx="14" fill="#082d23" stroke="#10b981"/>
        <text x="131" y="30" fill="#6ee7b7" font-size="12.5">دورة تعاقب الأجيال (خس البحر)</text>
        <rect x="66" y="42" width="130" height="28" rx="8" fill="#065f46" stroke="#34d399"/><text x="131" y="60" fill="#fff" font-size="11">جيل بوغي (2n)</text>
        <text x="208" y="82" fill="#a7f3d0" font-size="9.5">انقسام منصف ↓</text>
        <rect x="148" y="92" width="94" height="26" rx="7" fill="#0c4a6e"/><text x="195" y="109" fill="#e0f2fe" font-size="10.5">أبواغ (1n)</text>
        <rect x="66" y="144" width="130" height="32" rx="8" fill="#1d4ed8"/><text x="131" y="159" fill="#fff" font-size="10.5">جيل مشيجي (1n)</text><text x="131" y="171" fill="#bfdbfe" font-size="9">ينتج أمشاجاً ذكرية وأنثوية</text>
        <rect x="20" y="92" width="96" height="26" rx="7" fill="#7c2d12"/><text x="68" y="109" fill="#ffedd5" font-size="10.5">تلقيح ← زيجوت (2n)</text>

        <rect x="264" y="10" width="148" height="186" rx="14" fill="#231c0d" stroke="#f59e0b"/>
        <text x="338" y="30" fill="#fcd34d" font-size="12">تركيب عشب البحر</text>
        <path d="M338 164 L338 66" stroke="#d97706" stroke-width="5" stroke-linecap="round"/>
        <ellipse cx="318" cy="78" rx="18" ry="30" fill="#854d0e" stroke="#fbbf24"/>
        <ellipse cx="358" cy="84" rx="16" ry="26" fill="#854d0e" stroke="#fbbf24"/>
        <circle cx="338" cy="112" r="9" fill="#38bdf8" stroke="#bae6fd"/>
        <path d="M338 164 L318 178 M338 164 L338 182 M338 164 L358 178" stroke="#f59e0b" stroke-width="3"/>
        <text x="338" y="54" fill="#fef3c7" font-size="9.5">شفرات (للبناء الضوئي)</text>
        <text x="380" y="116" fill="#7dd3fc" font-size="9.5">مثانة</text>
        <text x="304" y="142" fill="#fde68a" font-size="9.5">سويقة</text>
        <text x="382" y="176" fill="#fdba74" font-size="9.5">مثبت</text>
      </svg>`
    },
    euglenaExamFig: {
      ref: "الاختبار المقنن (ص 119) + تحليل البيانات (ص 97)",
      title: "مفتاح رسم اليوجلينا (1–4) + منحنى الفجوة المنقبضة",
      desc: "في رسم المقنن: (1) البلاستيدات الخضراء، (2) النواة، (3) الفجوة المنقبضة، (4) البقعة العينية. وفي المحلول الأعلى تركيزاً يقل تدفق الفجوة.",
      svg: `<svg viewBox="0 0 420 205" xmlns="http://www.w3.org/2000/svg" font-weight="700">
        <rect x="8" y="10" width="218" height="186" rx="14" fill="#082e24" stroke="#10b981"/>
        <text x="117" y="28" fill="#6ee7b7" font-size="11.5" text-anchor="middle">رسم الاختبار المقنن (اليوجلينا ص 119)</text>
        <ellipse cx="110" cy="112" rx="34" ry="62" fill="#15803d" fill-opacity="0.45" stroke="#4ade80" stroke-width="2"/>
        <path d="M110 50 Q92 34 72 44" fill="none" stroke="#38bdf8" stroke-width="2.5"/>
        <ellipse cx="122" cy="84" rx="11" ry="16" fill="#22c55e" stroke="#bbf7d0"/>
        <circle cx="106" cy="116" r="14" fill="#8b5cf6" stroke="#e9d5ff"/>
        <circle cx="96" cy="78" r="8" fill="#f59e0b" stroke="#fef08a"/>
        <circle cx="104" cy="60" r="5" fill="#ef4444" stroke="#fecaca"/>

        <text x="176" y="84" fill="#86efac" font-size="10.5">1: بلاستيدة ✓</text>
        <text x="176" y="118" fill="#d8b4fe" font-size="10.5">2: النواة</text>
        <text x="26" y="84" fill="#fcd34d" font-size="10">3: فجوة</text>
        <text x="26" y="62" fill="#fca5a5" font-size="10">4: بقعة عينية ✓</text>

        <rect x="234" y="10" width="178" height="186" rx="14" fill="#0d2538" stroke="#38bdf8"/>
        <text x="323" y="30" fill="#7dd3fc" font-size="11.5" text-anchor="middle">الفجوة المنقبضة (ص 97)</text>
        <line x1="254" y1="158" x2="394" y2="158" stroke="#94a3b8" stroke-width="1.8"/>
        <line x1="254" y1="54" x2="254" y2="158" stroke="#94a3b8" stroke-width="1.8"/>
        <path d="M254 128 Q315 110 386 64" fill="none" stroke="#10b981" stroke-width="3"/>
        <text x="348" y="60" fill="#6ee7b7" font-size="10">A (أقل تركيزاً)</text>
        <path d="M254 88 Q315 115 386 146" fill="none" stroke="#f43f5e" stroke-width="3"/>
        <text x="344" y="138" fill="#fda4af" font-size="10">B (أكثر تركيزاً)</text>
        <text x="324" y="182" fill="#bae6fd" font-size="9.5" text-anchor="middle">بالمحلول المالح يقل دخول الماء وتبطؤ الفجوة</text>
      </svg>`
    },
    algaeDepthLight: {
      ref: "السؤال المقالي (ص 119) والشكل ٤-٢٠ (ص 107)",
      title: "اختراق ألوان الضوء في الماء وأهمية الصبغات الثانوية",
      desc: "يختفي الضوء الأحمر قرب السطح، بينما يخترق الأخضر والأزرق للأعماق؛ لذا تمكّن صبغتا الكاروتين والفيكوبلن الطحالب من البناء الضوئي تحت الماء.",
      svg: `<svg viewBox="0 0 420 205" xmlns="http://www.w3.org/2000/svg" font-weight="700">
        <defs><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0ea5e9" stop-opacity="0.35"/><stop offset="100%" stop-color="#020617" stop-opacity="0.95"/></linearGradient></defs>
        <rect x="12" y="26" width="396" height="168" rx="12" fill="url(#sea)" stroke="#38bdf8" stroke-opacity="0.4"/>
        <text x="210" y="18" fill="#6ee7b7" font-size="12.5" text-anchor="middle">عمق اختراق ألوان الضوء وتوزّع الطحالب في المحيط</text>

        <!-- خطوط ألوان الضوء -->
        <line x1="65" y1="30" x2="65" y2="68" stroke="#ef4444" stroke-width="7" stroke-linecap="round"/>
        <text x="65" y="84" fill="#fca5a5" font-size="10" text-anchor="middle">أحمر (~10م)</text>

        <line x1="155" y1="30" x2="155" y2="122" stroke="#22c55e" stroke-width="7" stroke-linecap="round"/>
        <text x="155" y="138" fill="#86efac" font-size="10" text-anchor="middle">أخضر (يمتصه الكاروتين)</text>

        <line x1="255" y1="30" x2="255" y2="176" stroke="#3b82f6" stroke-width="7" stroke-linecap="round"/>
        <text x="255" y="189" fill="#93c5fd" font-size="10" text-anchor="middle">أزرق وبنفسجي (+100م)</text>

        <text x="348" y="64" fill="#86efac" font-size="10.5" text-anchor="middle">طحالب خضراء (قرب السطح)</text>
        <text x="348" y="114" fill="#fcd34d" font-size="10.5" text-anchor="middle">طحالب بنية وذهبية (كاروتين)</text>
        <text x="348" y="166" fill="#fda4af" font-size="10.5" text-anchor="middle">طحالب حمراء (فيكوبلن 100م+)</text>
      </svg>`
    }
  };

  /* ==================== ثالثاً: 3 مختبرات تفاعلية مخصصة للفصل الرابع ==================== */
  function mountCh4Lesson1Lab(el) {
    const items = [
      {
        name: "جيارديا لامبليا (الشكل ٤-١)",
        clue: "كائن وحيد الخلية يتطفل في أمعاء الإنسان بعد شرب ماء ملوث ويحصل على غذائه من العائل.",
        ans: "شبيهة بالحيوانات (الأوليات)",
        why: "صحيح! لأنها غير ذاتية التغذي وتعيش متطفلة فتُصنف ضمن الأوليات (الشبيهة بالحيوانات)."
      },
      {
        name: "عشب البحر العملاق (Kelp)",
        clue: "كائن مائي متعدد الخلايا قد يصل طوله إلى 65 متراً ويصنع غذاءه بنفسه بالبناء الضوئي بلا جذور أو أوراق حقيقية.",
        ans: "شبيهة بالنباتات (الطحالب)",
        why: "ممتاز! الطحالب طلائعيات ذاتية التغذي تقوم بالبناء الضوئي ولا تمتلك أعضاء نباتية حقيقية."
      },
      {
        name: "الفطر المائي (الجدول ٤-١)",
        clue: "ينمو على حشرة ميتة في الماء، جداره الخلوي من السيليلوز ويمتص المواد العضوية المتحللة عبر جداره.",
        ans: "شبيهة بالفطريات",
        why: "أحسنت! يمتص الغذاء من المواد المتحللة كالفطريات لكن جداره من «السيليلوز» وليس الكايتين."
      },
      {
        name: "الميكروسبوريديا (ص 92)",
        clue: "أوليات مجهرية دقيقة تتطفل داخل أمعاء الحشرات وتسبب لها أمراضاً وتُستعمل كمبيد حشري.",
        ans: "شبيهة بالحيوانات (الأوليات)",
        why: "صحيح! الميكروسبوريديا أوليات طفيلية مجهرية تسهم في مكافحة آفات المحاصيل الزراعية."
      },
      {
        name: "طحلب شجرة الجنكة (Endophytic)",
        clue: "خلية خضراء حجمها نحو 6–10 ميكرون تعيش تكافلياً داخل خلايا شجرة الجنكة الصينية وتقوم بالبناء الضوئي.",
        ans: "شبيهة بالنباتات (الطحالب)",
        why: "صحيح! إنها طحالب خضراء رصدها العلماء عام 2002م في أول علاقة تكافلية داخل خلية نبات بري."
      }
    ];
    const opts = ["شبيهة بالحيوانات (الأوليات)", "شبيهة بالنباتات (الطحالب)", "شبيهة بالفطريات"];
    let cur = 0, score = 0, locked = false;

    function draw() {
      const it = items[cur];
      el.innerHTML = `
        <div class="blab-metrics" style="margin-top:0;">
          <div class="blab-metric"><span>العينة</span><strong>${cur + 1} / ${items.length}</strong></div>
          <div class="blab-metric"><span>النتيجة</span><strong>${score} / ${items.length}</strong></div>
        </div>
        <div class="blab-box">
          <div style="font-size:15.5px;font-weight:800;color:#10b981;margin-bottom:6px;">🔬 ${it.name}</div>
          <p style="margin:0 0 12px;font-size:14px;line-height:1.7;">${it.clue}</p>
          <div class="blab-controls">
            ${opts.map(o => `<button type="button" class="blab-btn" data-o="${o}">${o}</button>`).join("")}
          </div>
          <div class="blab-note" id="c4l1Note">صنّف هذا الطلائعي في مجموعته الصحيحة اعتماداً على طريقة تغذيه.</div>
        </div>
      `;
      el.querySelectorAll("[data-o]").forEach(b => {
        b.onclick = () => {
          if (locked) return;
          locked = true;
          const ok = b.dataset.o === it.ans;
          if (ok) score++;
          el.querySelectorAll("[data-o]").forEach(x => {
            if (x.dataset.o === it.ans) x.style.borderColor = "#10b981";
            if (x === b && !ok) x.style.borderColor = "#ef4444";
          });
          b.classList.add("active");
          el.querySelector("#c4l1Note").innerHTML = `
            <strong>${ok ? "✅ تصنيف صحيح!" : `❌ الصحيح هو «${it.ans}»:`}</strong> ${it.why}
            <div style="margin-top:10px;"><button type="button" class="blab-btn active" id="c4l1Next">${cur + 1 < items.length ? "العينة التالية ←" : "إعادة الفحص ↺"}</button></div>
          `;
          el.querySelector("#c4l1Next").onclick = () => {
            locked = false;
            if (cur + 1 < items.length) cur++;
            else { cur = 0; score = 0; }
            draw();
          };
        };
      });
    }
    draw();
  }

  function mountCh4Lesson2Lab(el) {
    el.innerHTML = `
      <div class="blab-controls">
        <button type="button" class="blab-btn active" data-tab="vac">محاكي الفجوة المنقبضة (ص 97)</button>
        <button type="button" class="blab-btn" data-tab="dis">دليل الأمراض الطلائعية والنواقل</button>
      </div>
      <div id="c4l2Body"></div>
    `;
    const body = el.querySelector("#c4l2Body");

    function renderVacuole() {
      body.innerHTML = `
        <div class="blab-slider-row">
          <label><span>تركيز الأملاح في المحلول الخارجي (حول البراميسيوم)</span><strong id="cvSaltLbl">ماء عذب (منخفض التركيز)</strong></label>
          <input type="range" class="blab-slider" id="cvSlider" min="0" max="100" value="15">
        </div>
        <div class="blab-metrics">
          <div class="blab-metric"><span>دخول الماء بالأسموزية</span><strong id="cvIn">مرتفع جداً</strong></div>
          <div class="blab-metric"><span>نبض الفجوة المنقبضة</span><strong id="cvRate">14 نبضة/دقيقة</strong></div>
          <div class="blab-metric"><span>المنحنى المطابق (ص 97)</span><strong id="cvCurve">المنحنى A (صاعد)</strong></div>
        </div>
        <div class="blab-note" id="cvExplain"></div>
      `;
      const update = (v) => {
        const s = Number(v);
        const rate = Math.max(1, Math.round(16 - s * 0.14));
        const lbl = s < 30 ? "ماء عذب (منخفض التركيز)" : s < 70 ? "محلول متوسط التركيز" : "محلول مالح (مرتفع التركيز)";
        body.querySelector("#cvSaltLbl").textContent = `${lbl} (${(s * 0.05).toFixed(1)}%)`;
        body.querySelector("#cvIn").textContent = s < 30 ? "سريع ومرتفع" : s < 70 ? "متوسط" : "بطيء جداً";
        body.querySelector("#cvRate").textContent = `${rate} نبضة/دقيقة`;
        body.querySelector("#cvCurve").textContent = s >= 60 ? "المنحنى B (هابط)" : "المنحنى A (صاعد)";
        body.querySelector("#cvExplain").innerHTML = s >= 60
          ? "<strong>محلول أكثر تركيزاً (المنحنى B):</strong> يقل فرق التركيز فينخفض دخول الماء بالخاصية الأسموزية، وبالتالي تبطؤ الفجوة المنقبضة ويقل تدفق الماء منها."
          : "<strong>محلول منخفض التركيز (المنحنى A):</strong> يندفع الماء باستمرار داخل البراميسيوم بالخاصية الأسموزية، فتنشط الفجوة المنقبضة سريعاً لطرده ومنع انفجار الخلية (اتزان داخلي).";
      };
      body.querySelector("#cvSlider").addEventListener("input", (e) => update(e.target.value));
      update(15);
    }

    function renderDiseases() {
      const list = [
        { name: "الملاريا", cause: "البلازموديوم (بوغيات قمية)", vector: "أنثى بعوضة الأنوفيلس", effect: "يتكاثر بالكبد ثم يفجر خلايا الدم الحمراء مسبباً حمى وقشعريرة وصداعاً." },
        { name: "النوم الإفريقي", cause: "التريبانوسوما (سوطيات)", vector: "ذبابة تسي تسي (عبر اللسعة)", effect: "حرارة مرتفعة، التهاب العقد الليمفاوية، وأضرار خطيرة في الجهاز العصبي." },
        { name: "النوم الأمريكي (شاجاز)", cause: "التريبانوسوما (سوطيات)", vector: "حشرة البق رديوفيد (عبر البراز)", effect: "يدخل عبر الجروح والأغشية المخاطية ويضر بالقلب والكبد والطحال." },
        { name: "الدوسنتاريا (الزحار)", cause: "إنتاميبا هستوليتيكا (لحميات)", vector: "الماء والطعام الملوث", effect: "تتطفل الأميبا في الأمعاء وتسبب التهابات معوية حادة." },
        { name: "تسمم المد الأحمر", cause: "السوطيات الدوارة (طحالب نارية)", vector: "أكل الصدفيات (المحار والقشريات)", effect: "تتراكم سموم السوطيات العصبية في الصدفيات وتسبب المرض أو الوفاة." },
        { name: "آفة البطاطس (أيرلندا)", cause: "البياض الزغبي (شبيهة بالفطريات)", vector: "الأبواغ في الرطوبة العالية", effect: "دمّر محصول البطاطس بالقرن 19 وأدى لموت مليون شخص جوعاً." }
      ];
      let i = 0;
      function draw() {
        const d = list[i];
        body.innerHTML = `
          <div class="blab-controls">
            ${list.map((it, idx) => `<button type="button" class="blab-btn ${idx === i ? "active" : ""}" data-d="${idx}">${it.name}</button>`).join("")}
          </div>
          <div class="blab-metrics">
            <div class="blab-metric"><span>المسبب (الشعبة)</span><strong style="font-size:14px;">${d.cause}</strong></div>
            <div class="blab-metric"><span>الناقل / طريقة العدوى</span><strong style="font-size:14px;">${d.vector}</strong></div>
          </div>
          <div class="blab-note"><strong>الأثر الصحي أو البيئي:</strong> ${d.effect}</div>
        `;
        body.querySelectorAll("[data-d]").forEach(b => { b.onclick = () => { i = Number(b.dataset.d); draw(); }; });
      }
      draw();
    }

    el.querySelectorAll("[data-tab]").forEach(btn => {
      btn.onclick = () => {
        el.querySelectorAll("[data-tab]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        if (btn.dataset.tab === "vac") renderVacuole();
        else renderDiseases();
      };
    });
    renderVacuole();
  }

  function mountCh4RevLab(el) {
    el.innerHTML = `
      <div class="blab-controls">
        <button type="button" class="blab-btn active" data-m="stim">مختبر استجابة الأوليات (ص 113)</button>
        <button type="button" class="blab-btn" data-m="depth">غوّاص أعماق الطحالب والضوء (ص 119)</button>
      </div>
      <div id="c4rBody"></div>
    `;
    const body = el.querySelector("#c4rBody");

    function renderStimuli() {
      const tests = [
        { label: "☀️ تسليط ضوء على اليوجلينا", kind: "استجابة ضوئية موجبة (+)", dir: "تتحرك اليوجلينا بالسوط «نحو» مصدر الضوء", why: "تستشعر البقعة العينية الضوء فتتجه نحوه للقيام بالبناء الضوئي." },
        { label: "🧂 قطرة ملح مركّز قرب البراميسيوم", kind: "استجابة كيميائية سالبة (-)", dir: "يبتعد البراميسيوم بالهديبات «بعيداً عن» الملح", why: "المادة الكيميائية المركزة تضر بالخلية، فتهرب الأوليات نحو منطقة آمنة." },
        { label: "🍎 جزيئات غذاء قرب الأميبا", kind: "استجابة كيميائية موجبة (+)", dir: "تمد الأميبا أقدامها الكاذبة «نحو» الفريسة", why: "يحفّز المثير الكيميائي الصادر من المخلوقات الصغيرة الأميبا لمد الأقدام الكاذبة والتهامها (ص 98)." },
        { label: "🔥 حرارة مرتفعة بطرف الشريحة", kind: "استجابة حرارية سالبة (-)", dir: "تتحرك الأوليات «بعيداً عن» الحرارة المرتفعة", why: "تُظهر الأوليات استجابة حرارية فطرية سالبة للحفاظ على اتزانها الداخلي وبقائها." }
      ];
      let i = 0;
      function draw() {
        const t = tests[i];
        body.innerHTML = `
          <div class="blab-controls">
            ${tests.map((x, idx) => `<button type="button" class="blab-btn ${idx === i ? "active" : ""}" data-s="${idx}">${x.label}</button>`).join("")}
          </div>
          <div class="blab-metrics">
            <div class="blab-metric"><span>نوع الاستجابة الفطرية</span><strong style="font-size:14.5px;">${t.kind}</strong></div>
            <div class="blab-metric"><span>اتجاه الحركة تحت المجهر</span><strong style="font-size:14px;">${t.dir}</strong></div>
          </div>
          <div class="blab-note"><strong>التفسير العلمي (مختبر الأحياء ص 113):</strong> ${t.why}</div>
        `;
        body.querySelectorAll("[data-s]").forEach(b => { b.onclick = () => { i = Number(b.dataset.s); draw(); }; });
      }
      draw();
    }

    function renderDepth() {
      body.innerHTML = `
        <div class="blab-slider-row">
          <label><span>عمق الغوص في المحيط</span><strong id="dpVal">15 متراً</strong></label>
          <input type="range" class="blab-slider" id="dpSlider" min="5" max="115" step="5" value="15">
        </div>
        <div class="blab-metrics">
          <div class="blab-metric"><span>الألوان المخترقة لهذا العمق</span><strong id="dpLight" style="font-size:14px;">أزرق + أخضر</strong></div>
          <div class="blab-metric"><span>الطحالب المزدهرة هنا</span><strong id="dpAlgae" style="font-size:14px;">البنية والذهبية والخضراء</strong></div>
          <div class="blab-metric"><span>الصبغة الفعّالة</span><strong id="dpPig" style="font-size:14px;">الكلوروفيل + الكاروتين</strong></div>
        </div>
        <div class="blab-note" id="dpNote"></div>
      `;
      const update = (d) => {
        const depth = Number(d);
        body.querySelector("#dpVal").textContent = `${depth} متراً`;
        if (depth <= 10) {
          body.querySelector("#dpLight").textContent = "أحمر + أخضر + أزرق";
          body.querySelector("#dpAlgae").textContent = "الطحالب الخضراء والدياتومات";
          body.querySelector("#dpPig").textContent = "الكلوروفيل (أساسي)";
          body.querySelector("#dpNote").textContent = "قرب السطح تصل جميع ألوان الطيف بما فيها الضوء الأحمر، فتزدهر الطحالب الخضراء المعتمدة على الكلوروفيل.";
        } else if (depth <= 60) {
          body.querySelector("#dpLight").textContent = "الأخضر والأزرق (اختفى الأحمر)";
          body.querySelector("#dpAlgae").textContent = "الطحالب البنية والذهبية والدياتومات";
          body.querySelector("#dpPig").textContent = "الكاروتين وفيوكوزانثين";
          body.querySelector("#dpNote").innerHTML = "<strong>إجابة السؤال المقالي (ص 119):</strong> اختفى الضوء الأحمر تماماً؛ لكن صبغة «الكاروتين» الثانوية تمتص الضوء الأخضر المخترق للماء، فتمكّن الطحالب من البناء الضوئي تحت السطح.";
        } else {
          body.querySelector("#dpLight").textContent = "الأزرق والبنفسجي فقط";
          body.querySelector("#dpAlgae").textContent = "الطحالب الحمراء (مثل الكورالين)";
          body.querySelector("#dpPig").textContent = "صبغة فيكوبلن (Phycobilin)";
          body.querySelector("#dpNote").textContent = "في الأعماق السحيقة (حتى 100م وأكثر) تستطيع الطحالب الحمراء وحدها البناء الضوئي بفضل صبغة «فيكوبلن» التي تمتص الضوء الأزرق والأخضر والبنفسجي، كما تسهم في بناء الشعاب المرجانية.";
        }
      };
      body.querySelector("#dpSlider").addEventListener("input", (e) => update(e.target.value));
      update(45);
    }

    el.querySelectorAll("[data-m]").forEach(btn => {
      btn.onclick = () => {
        el.querySelectorAll("[data-m]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        if (btn.dataset.m === "stim") renderStimuli();
        else renderDepth();
      };
    });
    renderStimuli();
  }

  /* ==================== رابعاً: الربط التلقائي مع دروس الفصل الرابع ==================== */
  const CH4_CONFIG = {
    "4-1": {
      figures: ["protistGroups", "symbiosisCh4"],
      simTitle: "مختبر تصنيف الطلائعيات حسب طريقة التغذي",
      simDesc: "افحص 5 عينات من الدرس ٤-١ وصنّف كل منها إلى مجموعتها الصحيحة (الأوليات، الطحالب، أو الشبيهة بالفطريات).",
      mountSim: mountCh4Lesson1Lab
    },
    "4-2": {
      figures: ["malariaCycle", "alternationGen"],
      simTitle: "محاكي الفجوة المنقبضة (ص 97) + دليل الأمراض الطلائعية والنواقل",
      simDesc: "غيّر ملوحة المحلول الخارجي وشاهد أثرها في سرعة الفجوة المنقبضة بالبراميسيوم، ثم قارن نواقل الملاريا وأمراض النوم والمد الأحمر.",
      mountSim: mountCh4Lesson2Lab
    },
    "4-rev": {
      figures: ["euglenaExamFig", "algaeDepthLight"],
      simTitle: "مختبر استجابة الأوليات للمثيرات (ص 113) + غوّاص أعماق الطحالب (ص 119)",
      simDesc: "اختبر الاستجابات الفطرية الموجبة والسالبة للأوليات، ثم غُص من 5م إلى 115م لاكتشاف دور صبغتي الكاروتين والفيكوبلن.",
      mountSim: mountCh4RevLab
    }
  };

  function openLightbox(fig) {
    let lb = document.getElementById("bioFigureLightbox");
    if (!lb) {
      lb = document.createElement("div");
      lb.id = "bioFigureLightbox";
      lb.className = "hidden";
      lb.innerHTML = `
        <div class="blab-lb-box" role="dialog" aria-modal="true">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
            <div>
              <span class="blab-badge" id="blabLbRef"></span>
              <h3 id="blabLbTitle" style="margin:6px 0 0;font-size:18px;color:#ecfdf5;"></h3>
            </div>
            <button type="button" id="blabLbClose" style="background:none;border:none;color:#ecfdf5;font-size:22px;cursor:pointer;">✕</button>
          </div>
          <div class="blab-lb-art" id="blabLbArt"></div>
          <p id="blabLbDesc" style="margin:0;font-size:14.5px;color:#a7f3d0;line-height:1.75;"></p>
        </div>
      `;
      document.body.appendChild(lb);
      lb.querySelector("#blabLbClose").onclick = () => lb.classList.add("hidden");
      lb.onclick = (e) => { if (e.target === lb) lb.classList.add("hidden"); };
    }
    lb.querySelector("#blabLbRef").textContent = fig.ref;
    lb.querySelector("#blabLbTitle").textContent = fig.title;
    lb.querySelector("#blabLbArt").innerHTML = fig.svg;
    lb.querySelector("#blabLbDesc").textContent = fig.desc;
    lb.classList.remove("hidden");
  }

  function syncCh4Studio() {
    const mount3d = document.getElementById("viewer3dMount");
    if (!mount3d) return;
    const m = (window.location.hash || "").match(/lesson\/[^/]+\/([^/?#]+)/i);
    const lessonId = m ? decodeURIComponent(m[1]) : null;
    const cfg = CH4_CONFIG[lessonId];
    if (!cfg) return;

    let anchor = mount3d;
    if (anchor.parentElement && anchor.parentElement.parentElement && anchor.parentElement.tagName !== "MAIN" && anchor.parentElement.id !== "stageBody") {
      anchor = anchor.parentElement;
    }

    if (anchor.parentElement) {
      Array.from(anchor.parentElement.children).forEach(child => {
        if (child === anchor || child.id === "bioProLabStudio") return;
        const txt = child.textContent || "";
        if ((txt.includes("محاكي الاتزان") || txt.includes("محاكي التجربة")) && !txt.includes("الدرس التالي")) {
          child.style.display = "none";
        }
      });
    }

    let studio = document.getElementById("bioProLabStudio");
    if (studio && studio.dataset.lessonId === lessonId) return;
    if (studio) studio.remove();

    studio = document.createElement("div");
    studio.id = "bioProLabStudio";
    studio.dataset.lessonId = lessonId;

    const figs = cfg.figures.map(k => CH4_FIGURES[k]).filter(Boolean);
    studio.innerHTML = `
      <section class="blab-card">
        <div class="blab-head">
          <div>
            <span class="blab-badge">الأشكال والصور العلمية المهمة في الدرس</span>
            <h3>رسوم توضيحية معتمدة من الكتاب (اضغط للتكبير)</h3>
          </div>
        </div>
        <div class="blab-fig-grid">
          ${figs.map((f, i) => `
            <article class="blab-fig" data-fig-idx="${i}">
              <div class="blab-fig-art">${f.svg}</div>
              <div class="blab-fig-cap">
                <span class="blab-fig-ref">${f.ref} · 🔍 اضغط للتكبير</span>
                <strong>${f.title}</strong>
                <p>${f.desc}</p>
              </div>
            </article>
          `).join("")}
        </div>
      </section>
      <section class="blab-card">
        <div class="blab-head">
          <div>
            <span class="blab-badge">تجربة تفاعلية مخصصة لهذا الدرس</span>
            <h3>${cfg.simTitle}</h3>
          </div>
        </div>
        <p class="blab-sub">${cfg.simDesc}</p>
        <div id="blabSimMount"></div>
      </section>
    `;

    anchor.insertAdjacentElement("afterend", studio);
    studio.querySelectorAll("[data-fig-idx]").forEach(card => {
      card.onclick = () => openLightbox(figs[Number(card.dataset.figIdx)]);
    });
    cfg.mountSim(studio.querySelector("#blabSimMount"));
  }

  let pending = false;
  const schedule = () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; syncCh4Studio(); });
  };
  const start = () => {
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    window.addEventListener("hashchange", schedule);
    schedule();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();