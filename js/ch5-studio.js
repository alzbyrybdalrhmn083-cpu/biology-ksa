/**
 * حزمة استوديو الفصل الخامس (الفطريات)
 * - تضيف 4 مجسمات 3D جديدة (المشروم الدعامي، الخيوط المجزأة وغير المجزأة، عفن الخبز الاقتراني، الأشنات)
 * - تضيف 6 أشكال علمية معتمدة من الكتاب + 3 مختبرات تفاعلية مخصصة لدروس 5-1 و 5-2 و 5-rev
 */
(() => {
  /* ==================== أولاً: 4 مجسمات 3D جديدة للفصل الخامس ==================== */
  function buildMushroomModel(group) {
    // القلنسوة (Cap)
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(1.52, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.56),
      new THREE.MeshPhongMaterial({
        color: 0xd97706, transparent: true, opacity: 0.94, shininess: 75,
        side: THREE.DoubleSide, emissive: 0x92400e, emissiveIntensity: 0.22
      })
    );
    cap.position.set(0, 0.78, 0);
    cap.scale.set(1, 0.78, 1);
    cap.userData = { baseOpacity: 0.94, baseEmissive: 0.22, explodeVec: new THREE.Vector3(0, 1.05, 0) };
    group.add(cap);

    // بقع بيضاء على القلنسوة
    const spotMeshes = [cap];
    [[0.65, 1.56, 0.55], [-0.72, 1.5, 0.48], [0.22, 1.72, -0.78], [-0.45, 1.62, -0.68], [0.95, 1.28, -0.25]].forEach(([x, y, z]) => {
      const sp = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 12, 10),
        new THREE.MeshPhongMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.95, emissive: 0xfde68a, emissiveIntensity: 0.2 })
      );
      sp.scale.set(1.2, 0.45, 1.2);
      sp.position.set(x, y, z);
      sp.userData = { baseOpacity: 0.95, baseEmissive: 0.2, explodeVec: new THREE.Vector3(0, 1.05, 0) };
      group.add(sp);
      spotMeshes.push(sp);
    });

    // الخياشيم السفلية وحوامل الأبواغ الدعامية (Gills & Basidia)
    const gillMeshes = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const g = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 0.18, 0.03),
        new THREE.MeshPhongMaterial({ color: 0xfde68a, transparent: true, opacity: 0.92, emissive: 0xd97706, emissiveIntensity: 0.18 })
      );
      g.position.set(Math.cos(a) * 0.68, 0.74, Math.sin(a) * 0.68);
      g.rotation.y = -a;
      g.userData = { baseOpacity: 0.92, baseEmissive: 0.18, explodeVec: new THREE.Vector3(Math.cos(a) * 0.35, 0.55, Math.sin(a) * 0.35) };
      group.add(g);
      gillMeshes.push(g);
    }

    // الساق (Stalk)
    const stalk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.38, 1.55, 22),
      new THREE.MeshPhongMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.94, emissive: 0xb45309, emissiveIntensity: 0.14 })
    );
    stalk.position.set(0, -0.02, 0);
    stalk.userData = { baseOpacity: 0.94, baseEmissive: 0.14, explodeVec: new THREE.Vector3(0, 0.1, 0) };
    group.add(stalk);

    // طبقة التربة الشفافة
    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(2.15, 2.15, 0.16, 36),
      new THREE.MeshPhongMaterial({ color: 0x573b26, transparent: true, opacity: 0.38, depthWrite: false, emissive: 0x3b2414, emissiveIntensity: 0.15 })
    );
    soil.position.set(0, -0.82, 0);
    soil.userData = { baseOpacity: 0.38, baseEmissive: 0.15, explodeVec: new THREE.Vector3(0, -0.35, 0) };
    group.add(soil);

    // شبكة الغزل الفطري (Mycelium) تحت الأرض
    const mycMeshes = [soil];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const pts = [
        new THREE.Vector3(0, -0.82, 0),
        new THREE.Vector3(Math.cos(a) * 0.75, -1.12 - (i % 2) * 0.18, Math.sin(a) * 0.75),
        new THREE.Vector3(Math.cos(a + 0.28) * 1.45, -1.38, Math.sin(a + 0.28) * 1.45),
        new THREE.Vector3(Math.cos(a + 0.12) * 1.95, -1.55, Math.sin(a + 0.12) * 1.95)
      ];
      const strand = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.042, 8, false),
        new THREE.MeshPhongMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.92, emissive: 0x10b981, emissiveIntensity: 0.28 })
      );
      strand.userData = { baseOpacity: 0.92, baseEmissive: 0.28, explodeVec: new THREE.Vector3(Math.cos(a) * 0.45, -0.7, Math.sin(a) * 0.45) };
      group.add(strand);
      mycMeshes.push(strand);
    }

    // أبواغ دعامية متناثرة
    const sporeMeshes = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const sp = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 10, 10),
        new THREE.MeshPhongMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.96, emissive: 0xe11d48, emissiveIntensity: 0.4 })
      );
      sp.position.set(Math.cos(a) * (0.95 + (i % 3) * 0.25), 0.35 - (i % 3) * 0.26, Math.sin(a) * (0.95 + (i % 3) * 0.25));
      sp.userData = { baseOpacity: 0.96, baseEmissive: 0.4, explodeVec: new THREE.Vector3(Math.cos(a) * 0.85, -0.2, Math.sin(a) * 0.85) };
      group.add(sp);
      sporeMeshes.push(sp);
    }

    return [
      { key: "cap", label: "الجسم الثمري (القلنسوة والساق)", desc: "الجزء الظاهر فوق الأرض (الثمرة الدعامية)؛ ينمو سريعاً خلال ساعات بكبر حجم الخلايا لإنتاج الأبواغ.", meshes: [...spotMeshes, stalk] },
      { key: "gills", label: "الخياشيم وحوامل الأبواغ الدعامية", desc: "صفائح أسفل القلنسوة تحمل حوامل دعامية تُنتج كل واحدة منها 4 أبواغ دعامية (1n) بالانقسام المنصف.", meshes: gillMeshes },
      { key: "spores", label: "الأبواغ الدعامية (1n)", desc: "أبواغ خفيفة ذات جدار صلب تنتقل بالرياح والماء لتنمو وتكوّن غزلاً فطرياً جديداً.", meshes: sporeMeshes },
      { key: "mycelium", label: "الغزل الفطري (تحت التربة)", desc: "شبكة كثيفة من الخيوط الفطرية الكايتينية تمتص الغذاء وتمتد للخارج مكونة «الحلقات المخفية».", meshes: mycMeshes }
    ];
  }

  function buildHyphaeTypesModel(group) {
    // 1) خيط فطري مجزأ بحواجز مثقوبة (أعلى)
    const sepTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 3.8, 24),
      new THREE.MeshPhongMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, emissive: 0xd97706, emissiveIntensity: 0.2 })
    );
    sepTube.rotation.z = Math.PI / 2;
    sepTube.position.set(0, 0.85, 0);
    sepTube.userData = { baseOpacity: 0.28, baseEmissive: 0.2, explodeVec: new THREE.Vector3(0, 0.75, 0) };
    group.add(sepTube);

    const septaMeshes = [];
    [-1.15, -0.38, 0.38, 1.15].forEach(x => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.085, 12, 24),
        new THREE.MeshPhongMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.96, emissive: 0xd97706, emissiveIntensity: 0.34 })
      );
      ring.rotation.y = Math.PI / 2;
      ring.position.set(x, 0.85, 0);
      ring.userData = { baseOpacity: 0.96, baseEmissive: 0.34, explodeVec: new THREE.Vector3(x * 0.25, 0.95, 0.3) };
      group.add(ring);
      septaMeshes.push(ring);
    });

    const sepNuclei = [];
    [-1.52, -0.76, 0, 0.76, 1.52].forEach(x => {
      const n = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 16, 14),
        new THREE.MeshPhongMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.96, emissive: 0x6d28d9, emissiveIntensity: 0.34 })
      );
      n.position.set(x, 0.85, 0);
      n.userData = { baseOpacity: 0.96, baseEmissive: 0.34, explodeVec: new THREE.Vector3(x * 0.2, 0.75, 0.5) };
      group.add(n);
      sepNuclei.push(n);
    });

    // 2) خيط فطري غير مجزأ / مدمج خلوي (أسفل)
    const asepTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 3.8, 24),
      new THREE.MeshPhongMaterial({ color: 0x10b981, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, emissive: 0x059669, emissiveIntensity: 0.2 })
    );
    asepTube.rotation.z = Math.PI / 2;
    asepTube.position.set(0, -0.82, 0);
    asepTube.userData = { baseOpacity: 0.28, baseEmissive: 0.2, explodeVec: new THREE.Vector3(0, -0.75, 0) };
    group.add(asepTube);

    const asepNuclei = [];
    for (let i = 0; i < 12; i++) {
      const x = -1.6 + i * 0.29;
      const n = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 14, 12),
        new THREE.MeshPhongMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.96, emissive: 0x0284c7, emissiveIntensity: 0.36 })
      );
      n.position.set(x, -0.82 + Math.sin(i * 1.4) * 0.16, Math.cos(i * 1.3) * 0.15);
      n.userData = { baseOpacity: 0.96, baseEmissive: 0.36, explodeVec: new THREE.Vector3(0, -0.75, 0.55) };
      group.add(n);
      asepNuclei.push(n);
    }

    return [
      { key: "septate", label: "خيط فطري مجزأ (الأعلى الذهبي)", desc: "ينقسم إلى خلايا عبر حواجز مثقوبة تسمح بمرور السيتوبلازم والغذاء والعضيات والنوى أحياناً.", meshes: [sepTube, ...sepNuclei] },
      { key: "septa", label: "الحواجز المثقوبة (Cross-walls)", desc: "فواصل جدارية من الكايتين ذات ثقوب واسعة في منتصفها لتنظيم الاتصال بين خلايا الخيط الفطري.", meshes: septaMeshes },
      { key: "aseptate", label: "خيط غير مجزأ (الأسفل الأخضر)", desc: "مدمج خلوي بلا حواجز يحوي مئات النوى الحرة؛ تتحرك فيه المواد الغذائية بسرعة أكبر فينمو الفطر أسرع.", meshes: [asepTube, ...asepNuclei] }
    ];
  }

  function buildBreadMoldModel(group) {
    // شريحة الخبز
    const bread = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.42, 2.2),
      new THREE.MeshPhongMaterial({ color: 0xb45309, transparent: true, opacity: 0.52, emissive: 0x78350f, emissiveIntensity: 0.18 })
    );
    bread.position.set(0, -0.95, 0);
    bread.userData = { baseOpacity: 0.52, baseEmissive: 0.18, explodeVec: new THREE.Vector3(0, -0.45, 0) };
    group.add(bread);

    // الساق الهوائية الأفقية (Stolon)
    const stolonPts = [
      new THREE.Vector3(-1.3, -0.68, 0),
      new THREE.Vector3(-0.45, -0.35, 0.18),
      new THREE.Vector3(0.45, -0.38, -0.14),
      new THREE.Vector3(1.3, -0.68, 0)
    ];
    const stolon = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stolonPts), 36, 0.085, 10, false),
      new THREE.MeshPhongMaterial({ color: 0x34d399, transparent: true, opacity: 0.96, emissive: 0x059669, emissiveIntensity: 0.28 })
    );
    stolon.userData = { baseOpacity: 0.96, baseEmissive: 0.28, explodeVec: new THREE.Vector3(0, 0.15, 0.5) };
    group.add(stolon);

    // أشباه الجذور المخترقة للخبز (Rhizoids)
    const rhizoidMeshes = [bread];
    [-1.2, 0, 1.2].forEach(bx => {
      for (let j = 0; j < 4; j++) {
        const ang = (j / 4) * Math.PI * 2;
        const rPts = [
          new THREE.Vector3(bx, -0.74, 0),
          new THREE.Vector3(bx + Math.cos(ang) * 0.28, -1.18, Math.sin(ang) * 0.28),
          new THREE.Vector3(bx + Math.cos(ang) * 0.52, -1.52, Math.sin(ang) * 0.52)
        ];
        const rh = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rPts), 16, 0.04, 8, false),
          new THREE.MeshPhongMaterial({ color: 0xa3e635, transparent: true, opacity: 0.95, emissive: 0x65a30d, emissiveIntensity: 0.26 })
        );
        rh.userData = { baseOpacity: 0.95, baseEmissive: 0.26, explodeVec: new THREE.Vector3(bx * 0.25, -0.85, 0) };
        group.add(rh);
        rhizoidMeshes.push(rh);
      }
    });

    // حاملات الأبواغ وحوافظ الأبواغ الكروية (Sporangia)
    const stalkMeshes = [];
    const sporangiaMeshes = [];
    const sporeMeshes = [];
    [[-1.15, 1.65, 0.12], [0, 2.05, -0.08], [1.1, 1.5, 0.14]].forEach(([x, h, z], idx) => {
      const st = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.08, h, 14),
        new THREE.MeshPhongMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.94, emissive: 0x10b981, emissiveIntensity: 0.24 })
      );
      st.position.set(x, -0.7 + h / 2, z);
      st.userData = { baseOpacity: 0.94, baseEmissive: 0.24, explodeVec: new THREE.Vector3(x * 0.35, 0.35, z) };
      group.add(st);
      stalkMeshes.push(st);

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 24, 18),
        new THREE.MeshPhongMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.55, depthWrite: false, emissive: 0xe11d48, emissiveIntensity: 0.32 })
      );
      head.position.set(x, -0.7 + h + 0.28, z);
      head.userData = { baseOpacity: 0.55, baseEmissive: 0.32, explodeVec: new THREE.Vector3(x * 0.45, 0.95, z) };
      group.add(head);
      sporangiaMeshes.push(head);

      // أبواغ أحادية (1n) داخل وخارج الحافظة
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        const sp = new THREE.Mesh(
          new THREE.SphereGeometry(0.075, 10, 10),
          new THREE.MeshPhongMaterial({ color: 0xfde047, transparent: true, opacity: 0.96, emissive: 0xeab308, emissiveIntensity: 0.4 })
        );
        const rad = idx === 0 && k > 3 ? 0.68 : 0.2;
        sp.position.set(x + Math.cos(a) * rad, -0.7 + h + 0.28 + Math.sin(a) * rad, z + (k % 2 ? 0.14 : -0.14));
        sp.userData = { baseOpacity: 0.96, baseEmissive: 0.4, explodeVec: new THREE.Vector3(x * 0.55 + Math.cos(a) * 0.7, 1.35 + Math.sin(a) * 0.4, z) };
        group.add(sp);
        sporeMeshes.push(sp);
      }
    });

    return [
      { key: "sporangia", label: "حافظة الأبواغ وحاملها", desc: "تركيب كيسي كروي في قمة حامل الأبواغ يحمي آلاف الأبواغ الأحادية (1n) ويمنع جفافها قبل النضج.", meshes: [...sporangiaMeshes, ...stalkMeshes] },
      { key: "spores", label: "الأبواغ الأحادية (n)", desc: "تنطلق من حافظة الأبواغ وتنتقل بالرياح لتنبت على الخبز والطعام مكونة غزلاً فطرياً جديداً.", meshes: sporeMeshes },
      { key: "stolon", label: "الساق الهوائية (Stolon)", desc: "خيوط فطرية تمتد أفقياً لتنتشر سريعاً فوق سطح الطعام (سؤال تقويم الفصل س21 ص 143).", meshes: [stolon] },
      { key: "rhizoid", label: "أشباه الجذور (Rhizoids)", desc: "خيوط تخترق سطح الخبز والطعام وتفرز إنزيمات هاضمة وتمتص الغذاء وتكوّن الغزل الفطري.", meshes: rhizoidMeshes }
    ];
  }

  function buildLichenModel(group) {
    // مقطع ثلاثي الأبعاد للأشنات (الشكل 5-11 ص 134)
    const upperFungi = [];
    const lowerFungi = [];
    const algaeMeshes = [];

    // شبكة خيوط فطرية عليا وسفلى تحمي الطحالب
    for (let i = 0; i < 9; i++) {
      const z = -1.1 + i * 0.28;
      const topBar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, 3.1, 10),
        new THREE.MeshPhongMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.88, emissive: 0xb45309, emissiveIntensity: 0.22 })
      );
      topBar.rotation.z = Math.PI / 2;
      topBar.position.set(0, 0.92 + (i % 2) * 0.12, z);
      topBar.userData = { baseOpacity: 0.88, baseEmissive: 0.22, explodeVec: new THREE.Vector3(0, 0.95, 0) };
      group.add(topBar);
      upperFungi.push(topBar);

      const botBar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.095, 3.1, 10),
        new THREE.MeshPhongMaterial({ color: 0xd97706, transparent: true, opacity: 0.9, emissive: 0x92400e, emissiveIntensity: 0.2 })
      );
      botBar.rotation.z = Math.PI / 2;
      botBar.position.set(0, -0.88 - (i % 2) * 0.14, z);
      botBar.userData = { baseOpacity: 0.9, baseEmissive: 0.2, explodeVec: new THREE.Vector3(0, -0.95, 0) };
      group.add(botBar);
      lowerFungi.push(botBar);
    }

    // خيوط فطرية عمودية تربط الطبقتين وتحضن خلايا الطحلب
    const pillarMeshes = [];
    [[-1.1, -0.5], [-0.4, 0.6], [0.35, -0.6], [1.05, 0.45], [0, 0]].forEach(([x, z]) => {
      const pil = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, 1.78, 10),
        new THREE.MeshPhongMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.82, emissive: 0xd97706, emissiveIntensity: 0.2 })
      );
      pil.position.set(x, 0, z);
      pil.userData = { baseOpacity: 0.82, baseEmissive: 0.2, explodeVec: new THREE.Vector3(x * 0.35, 0, z * 0.35) };
      group.add(pil);
      pillarMeshes.push(pil);
    });

    // طبقة خلايا الطحالب الخضراء / البكتيريا الخضراء المزرقة في المنتصف
    for (let x = -1.1; x <= 1.15; x += 0.56) {
      for (let z = -0.8; z <= 0.85; z += 0.55) {
        const alg = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 20, 16),
          new THREE.MeshPhongMaterial({ color: 0x22c55e, transparent: true, opacity: 0.96, shininess: 90, emissive: 0x15803d, emissiveIntensity: 0.36 })
        );
        alg.position.set(x + (z * 0.12), 0.12 + Math.sin(x * 2 + z) * 0.14, z);
        alg.userData = { baseOpacity: 0.96, baseEmissive: 0.36, explodeVec: new THREE.Vector3(x * 0.2, 0.2, z * 0.2) };
        group.add(alg);
        algaeMeshes.push(alg);
      }
    }

    return [
      { key: "upper", label: "الخيوط الفطرية الواقية (العليا)", desc: "تحمي الطحالب من الجفاف والأشعة المباشرة وتمتص الماء والأملاح من الهواء؛ ولذا تتأثر سريعاً بالتلوث (مؤشر حيوي).", meshes: [...upperFungi, ...pillarMeshes] },
      { key: "algae", label: "طبقة الطحالب الخضراء (المنتج)", desc: "طحالب خضراء أو بكتيريا خضراء مزرقة تقوم بالبناء الضوئي وتنتج الغذاء والأكسجين للشريك الفطري.", meshes: algaeMeshes },
      { key: "lower", label: "الخيوط الفطرية المثبّتة (السفلى)", desc: "تثبت الأشنات على الصخور ولحاء الأشجار وتمتص المعادن، وتنمو الأشنات بمعدل بطيء يقارب 1 سم سنوياً.", meshes: lowerFungi }
    ];
  }

  if (typeof MODEL_CATALOG !== "undefined") {
    MODEL_CATALOG.mushroom = {
      name: "المشروم والغزل الفطري",
      title: "تركيب الفطر الدعامي — القلنسوة والخياشيم والغزل الفطري تحت الأرض",
      cameraZ: 6.2,
      builder: buildMushroomModel
    };
    MODEL_CATALOG.hyphae_types = {
      name: "الخيوط المجزأة وغير المجزأة",
      title: "مقارنة الخيوط الفطرية المجزأة بحواجز مثقوبة مقابل المدمج الخلوي",
      cameraZ: 5.9,
      builder: buildHyphaeTypesModel
    };
    MODEL_CATALOG.bread_mold = {
      name: "عفن الخبز (الاقترانية)",
      title: "عفن الخبز (Rhizopus) — حافظة الأبواغ والساق الهوائية وأشباه الجذور",
      cameraZ: 6.3,
      builder: buildBreadMoldModel
    };
    MODEL_CATALOG.lichen = {
      name: "الأشنات (التكافل 3D)",
      title: "تركيب الأشنات — خيوط فطرية تحضن طحالب خضراء (مؤشر حيوي)",
      cameraZ: 5.8,
      builder: buildLichenModel
    };
  }

  /* ==================== ثانياً: 6 أشكال علمية معتمدة من الكتاب ==================== */
  const CH5_FIGURES = {
    fungiAnatomy: {
      ref: "الشكل ٥-٢ و ٥-٣ · ص 123 – 124",
      title: "تشريح الفطر (جسم ثمري + غزل فطري) وأنواع الخيوط الفطرية",
      desc: "الجسم الثمري فوق التربة للتكاثر والغزل الفطري تحتها للامتصاص؛ والخيوط غير المجزأة تنقل الغذاء أسرع لغياب الحواجز.",
      svg: `<svg viewBox="0 0 420 205" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="8" y="10" width="188" height="186" rx="14" fill="#1d180e" stroke="#f59e0b" stroke-opacity="0.5"/>
        <text x="102" y="28" fill="#fcd34d" font-size="12">تركيب المشروم (الشكل ٥-٢)</text>
        <path d="M52 84 Q102 36 152 84 Z" fill="#d97706" stroke="#fde68a" stroke-width="2"/>
        <rect x="90" y="84" width="24" height="44" rx="5" fill="#fef3c7"/>
        <line x1="22" y1="128" x2="182" y2="128" stroke="#92400e" stroke-width="2.5"/>
        <path d="M102 128 Q75 150 42 162 M102 128 Q95 156 88 178 M102 128 Q130 152 164 166 M80 144 L60 172 M125 148 L142 178" fill="none" stroke="#6ee7b7" stroke-width="2.2"/>
        <text x="155" y="106" fill="#fef3c7" font-size="10">جسم ثمري</text>
        <text x="102" y="191" fill="#6ee7b7" font-size="10.5">غزل فطري (امتصاص الغذاء)</text>

        <rect x="206" y="10" width="206" height="186" rx="14" fill="#082d23" stroke="#10b981"/>
        <text x="309" y="28" fill="#6ee7b7" font-size="12">أنواع الخيوط الفطرية (الشكل ٥-٣)</text>
        <text x="309" y="50" fill="#fde68a" font-size="10.5">1. خيوط مجزأة (بها حواجز مثقوبة)</text>
        <rect x="224" y="58" width="170" height="32" rx="16" fill="#451a03" stroke="#f59e0b" stroke-width="2"/>
        <line x1="266" y1="58" x2="266" y2="90" stroke="#fbbf24" stroke-width="2.5" stroke-dasharray="9 6"/>
        <line x1="309" y1="58" x2="309" y2="90" stroke="#fbbf24" stroke-width="2.5" stroke-dasharray="9 6"/>
        <line x1="352" y1="58" x2="352" y2="90" stroke="#fbbf24" stroke-width="2.5" stroke-dasharray="9 6"/>
        <circle cx="245" cy="74" r="5" fill="#c084fc"/><circle cx="288" cy="74" r="5" fill="#c084fc"/><circle cx="330" cy="74" r="5" fill="#c084fc"/><circle cx="372" cy="74" r="5" fill="#c084fc"/>

        <text x="309" y="116" fill="#a7f3d0" font-size="10.5">2. خيوط غير مجزأة (مدمج خلوي أسرع نمواً)</text>
        <rect x="224" y="124" width="170" height="32" rx="16" fill="#064e3b" stroke="#34d399" stroke-width="2"/>
        <circle cx="244" cy="136" r="4.5" fill="#38bdf8"/><circle cx="268" cy="145" r="4.5" fill="#38bdf8"/><circle cx="292" cy="134" r="4.5" fill="#38bdf8"/><circle cx="316" cy="144" r="4.5" fill="#38bdf8"/><circle cx="342" cy="136" r="4.5" fill="#38bdf8"/><circle cx="368" cy="144" r="4.5" fill="#38bdf8"/>
        <text x="309" y="182" fill="#d1fae5" font-size="10">الجدار الخلوي للجميع مكوّن من «الكايتين»</text>
      </svg>`
    },
    fungiNutritionRepro: {
      ref: "الشكل ٥-٤ و ٥-٥ · ص 124 – 125",
      title: "طرائق التغذي الثلاث + التكاثر اللاجنسي في الفطريات",
      desc: "تهضم الفطريات غذاءها خارجياً ثم تمتصه (رمية، تطفلية بالممصات، تكافلية)، وتتكاثر لاجنسياً بالتبرعم والتجزؤ وإنتاج الأبواغ.",
      svg: `<svg viewBox="0 0 420 205" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <text x="210" y="20" fill="#6ee7b7" font-size="12.5">طرائق التغذي الثلاث (أعلى) وأنماط التكاثر اللاجنسي (أسفل)</text>
        <rect x="10" y="30" width="126" height="72" rx="11" fill="#2c1d0d" stroke="#f59e0b"/>
        <text x="73" y="52" fill="#fcd34d" font-size="12">1. رمية (محللات)</text>
        <text x="73" y="72" fill="#fef3c7" font-size="10.5">مخلوقات ميتة وفضلات</text>
        <text x="73" y="89" fill="#fde68a" font-size="10">الفطر الكتيفي والمشروم</text>

        <rect x="147" y="30" width="126" height="72" rx="11" fill="#351320" stroke="#f43f5e"/>
        <text x="210" y="52" fill="#fda4af" font-size="12">2. تطفلية (ممصات)</text>
        <text x="210" y="72" fill="#ffe4e6" font-size="10.5">تمتص من خلايا عائل حي</text>
        <text x="210" y="89" fill="#fecdd3" font-size="10">صدأ القمح · Arthrobotrys</text>

        <rect x="284" y="30" width="126" height="72" rx="11" fill="#083024" stroke="#10b981"/>
        <text x="347" y="52" fill="#6ee7b7" font-size="12">3. تبادل منفعة</text>
        <text x="347" y="72" fill="#d1fae5" font-size="10.5">تكافل مع نبات أو طحلب</text>
        <text x="347" y="89" fill="#a7f3d0" font-size="10">جذور الصويا · الأشنات</text>

        <rect x="10" y="116" width="126" height="78" rx="11" fill="#0d2a3d" stroke="#38bdf8"/>
        <circle cx="62" cy="146" r="14" fill="#38bdf8" fill-opacity="0.35" stroke="#7dd3fc"/>
        <circle cx="82" cy="138" r="7" fill="#38bdf8" stroke="#e0f2fe"/>
        <text x="73" y="177" fill="#bae6fd" font-size="11">التبرعم (الخميرة)</text>

        <rect x="147" y="116" width="126" height="78" rx="11" fill="#1e1638" stroke="#a855f7"/>
        <path d="M168 145 L196 145 M218 145 L248 145" stroke="#c084fc" stroke-width="4" stroke-linecap="round"/>
        <text x="208" y="149" fill="#f43f5e" font-size="14">✂</text>
        <text x="210" y="177" fill="#e9d5ff" font-size="11">التجزؤ (قطع الغزل)</text>

        <rect x="284" y="116" width="126" height="78" rx="11" fill="#231c0d" stroke="#fbbf24"/>
        <circle cx="347" cy="144" r="13" fill="#ca8a04" stroke="#fef08a"/>
        <circle cx="322" cy="132" r="3.5" fill="#fde047"/><circle cx="372" cy="132" r="3.5" fill="#fde047"/><circle cx="368" cy="152" r="3.5" fill="#fde047"/>
        <text x="347" y="177" fill="#fef3c7" font-size="11">إنتاج الأبواغ (النفاث)</text>
      </svg>`
    },
    breadMoldCycle: {
      ref: "الشكل ٥-٧ · ص 129",
      title: "دورة حياة عفن الخبز الاقتراني (Rhizopus stolonifer)",
      desc: "يتكاثر لاجنسياً بحافظة الأبواغ في الظروف الملائمة، ويلجأ للتكاثر الجنسي (خيط + و - وبوغ جنسي 2n) عند قسوة الظروف لتحقيق التنوع الوراثي.",
      svg: `<svg viewBox="0 0 420 205" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="8" y="10" width="194" height="186" rx="14" fill="#082e24" stroke="#10b981"/>
        <text x="105" y="30" fill="#6ee7b7" font-size="12.5">التكاثر اللاجنسي (ظروف ملائمة)</text>
        <rect x="28" y="46" width="154" height="28" rx="8" fill="#065f46"/><text x="105" y="64" fill="#fff" font-size="11">حافظة الأبواغ على الحامل البوغي</text>
        <text x="105" y="88" fill="#34d399" font-size="13">↓</text>
        <rect x="28" y="94" width="154" height="28" rx="8" fill="#065f46"/><text x="105" y="112" fill="#fff" font-size="11">إطلاق آلاف الأبواغ (n) بالرياح</text>
        <text x="105" y="136" fill="#34d399" font-size="13">↓</text>
        <rect x="28" y="142" width="154" height="36" rx="8" fill="#047857"/><text x="105" y="159" fill="#ecfdf5" font-size="10.5">نمو ساق هوائية (سطح الطعام)</text><text x="105" y="173" fill="#a7f3d0" font-size="10">+ أشباه جذور (اختراق وامتصاص)</text>

        <rect x="218" y="10" width="194" height="186" rx="14" fill="#2c1424" stroke="#ec4899"/>
        <text x="315" y="30" fill="#fbcfe8" font-size="12.5">التكاثر الجنسي (ظروف قاسية)</text>
        <rect x="236" y="46" width="158" height="28" rx="8" fill="#831843"/><text x="315" y="64" fill="#fff" font-size="10.5">التحام خيط تزاوجي (+) و (-)</text>
        <text x="315" y="88" fill="#f472b6" font-size="13">↓</text>
        <rect x="236" y="94" width="158" height="28" rx="8" fill="#831843"/><text x="315" y="112" fill="#fff" font-size="10.5">خلية مشيجية ← بوغ جنسي (2n)</text>
        <text x="315" y="136" fill="#f472b6" font-size="13">↓</text>
        <rect x="236" y="142" width="158" height="36" rx="8" fill="#9d174d"/><text x="315" y="159" fill="#fdf2f8" font-size="10.5">سبات حتى تتحسن الظروف ثم</text><text x="315" y="173" fill="#fbcfe8" font-size="10">انقسام منصف ← حافظة أبواغ (n)</text>
      </svg>`
    },
    sacAndClubCycles: {
      ref: "الشكل ٥-٨ (ص 130) ومخطط المقنن (ص 145)",
      title: "مقارنة التكاثر: الفطريات الكيسية مقابل الفطريات الدعامية",
      desc: "الكيسية تنتج 8 أبواغ كيسية داخل الكيس (وأبواغاً كونيدية لاجنسية خارج حامل الكونيديا)، والدعامية تنتج 4 أبواغ دعامية على الحامل الدعامي.",
      svg: `<svg viewBox="0 0 420 205" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="8" y="10" width="196" height="186" rx="14" fill="#171636" stroke="#8b5cf6"/>
        <text x="106" y="30" fill="#d8b4fe" font-size="12.5">الفطريات الكيسية (+60,000 نوع)</text>
        <rect x="76" y="42" width="60" height="74" rx="22" fill="#4c1d95" stroke="#c4b5fd" stroke-width="2"/>
        <circle cx="96" cy="56" r="5" fill="#fbbf24"/><circle cx="116" cy="56" r="5" fill="#fbbf24"/>
        <circle cx="96" cy="72" r="5" fill="#fbbf24"/><circle cx="116" cy="72" r="5" fill="#fbbf24"/>
        <circle cx="96" cy="88" r="5" fill="#38bdf8"/><circle cx="116" cy="88" r="5" fill="#38bdf8"/>
        <circle cx="96" cy="104" r="5" fill="#38bdf8"/><circle cx="116" cy="104" r="5" fill="#38bdf8"/>
        <text x="106" y="135" fill="#f3e8ff" font-size="11">«8» أبواغ كيسية داخل الكيس</text>
        <text x="106" y="154" fill="#c4b5fd" font-size="10">(منصف ← 4 نوى ← متساوٍ ← 8)</text>
        <text x="106" y="176" fill="#a7f3d0" font-size="10.5">لاجنسي: أبواغ خارج حامل الكونيديا</text>

        <rect x="216" y="10" width="196" height="186" rx="14" fill="#2c1810" stroke="#f97316"/>
        <text x="314" y="30" fill="#fdba74" font-size="12.5">الفطريات الدعامية (25,000 نوع)</text>
        <path d="M294 114 L294 74 Q294 56 314 56 Q334 56 334 74 L334 114 Z" fill="#9a3412" stroke="#fb923c" stroke-width="2"/>
        <circle cx="294" cy="46" r="6" fill="#fde047"/><circle cx="307" cy="41" r="6" fill="#fde047"/>
        <circle cx="321" cy="41" r="6" fill="#fde047"/><circle cx="334" cy="46" r="6" fill="#fde047"/>
        <text x="314" y="135" fill="#ffedd5" font-size="11">«4» أبواغ دعامية فوق الدعامة</text>
        <text x="314" y="154" fill="#fdba74" font-size="10">يبدأ التزاوج باتحاد خيطين (+ و -) ✓</text>
        <text x="314" y="176" fill="#fecdd3" font-size="10.5">نادراً ما تتكاثر لاجنسياً (تحلل اللجنين)</text>
      </svg>`
    },
    lichenAndMyco: {
      ref: "الشكل ٥-١١ و ٥-١٢ · ص 134 – 135",
      title: "التكافل الفطري: الأشنات والفطريات الجذرية (Mycorrhizae)",
      desc: "الأشنات مؤشر حيوي لنقاء الهواء، والفطريات الجذرية ترتبط بـ 80–90% من النباتات لتوسيع سطح الجذر وزيادة امتصاص الماء والمعادن.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="8" y="12" width="196" height="176" rx="14" fill="#0b2d24" stroke="#10b981"/>
        <text x="106" y="34" fill="#6ee7b7" font-size="12.5">الأشنات (مؤشر حيوي)</text>
        <rect x="26" y="48" width="160" height="20" rx="6" fill="#92400e"/><text x="106" y="62" fill="#fef3c7" font-size="10">خيوط فطرية (حماية وماء)</text>
        <rect x="26" y="72" width="160" height="28" rx="6" fill="#15803d"/><text x="106" y="90" fill="#fff" font-size="10.5">طحالب خضراء (غذاء بالبناء الضوئي)</text>
        <rect x="26" y="104" width="160" height="20" rx="6" fill="#92400e"/><text x="106" y="118" fill="#fef3c7" font-size="10">خيوط فطرية مثبّتة</text>
        <text x="106" y="150" fill="#a7f3d0" font-size="10.5">تموت عند تلوث الهواء وتزدهر بالريف</text>
        <text x="106" y="170" fill="#fde68a" font-size="10">معدل نموها: 1 سم سنوياً</text>

        <rect x="216" y="12" width="196" height="176" rx="14" fill="#231c0d" stroke="#f59e0b"/>
        <text x="314" y="34" fill="#fcd34d" font-size="12.5">الفطريات الجذرية (80–90% نباتات)</text>
        <rect x="298" y="48" width="32" height="58" rx="8" fill="#854d0e" stroke="#fde047"/>
        <path d="M298 66 Q266 74 240 62 M298 82 Q264 94 236 96 M298 96 Q272 118 248 122 M330 66 Q362 74 388 62 M330 84 Q366 96 392 98 M330 98 Q356 118 380 124" fill="none" stroke="#34d399" stroke-width="2.2"/>
        <text x="314" y="80" fill="#fff" font-size="10">الجذر</text>
        <text x="314" y="144" fill="#6ee7b7" font-size="10.5">الفطر: يزيد سطح الامتصاص للمعادن</text>
        <text x="314" y="162" fill="#fef3c7" font-size="10.5">النبات: يعطي كربوهيدرات وأحماضاً أمينية</text>
        <text x="314" y="178" fill="#fdba74" font-size="9.5">مثل سكليروديرما مع يوكاليبتوس + الأوركيدا</text>
      </svg>`
    },
    fairyRingAndMed: {
      ref: "الشكل ٥-١٠ (ص 133) + الإثراء (ص 139)",
      title: "تكوّن الحلقات المخفية (س10 ص 145) + صيدلية الفطريات",
      desc: "يمتد الغزل الفطري شعاعياً تحت الأرض بحثاً عن تربة خصبة فينتج حلقة من المشروم، وتمنحنا الفطريات أدوية منقذة للحياة.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="8" y="12" width="194" height="176" rx="14" fill="#082d23" stroke="#10b981"/>
        <text x="105" y="32" fill="#6ee7b7" font-size="12">الحلقة المخفية (Fairy Ring)</text>
        <ellipse cx="105" cy="100" rx="68" ry="42" fill="#064e3b" fill-opacity="0.45" stroke="#34d399" stroke-dasharray="5 3"/>
        <circle cx="105" cy="58" r="9" fill="#f59e0b"/><circle cx="164" cy="82" r="9" fill="#f59e0b"/>
        <circle cx="164" cy="118" r="9" fill="#f59e0b"/><circle cx="105" cy="142" r="9" fill="#f59e0b"/>
        <circle cx="46" cy="118" r="9" fill="#f59e0b"/><circle cx="46" cy="82" r="9" fill="#f59e0b"/>
        <text x="105" y="103" fill="#a7f3d0" font-size="10">غزل فطري ممتد للخارج</text>
        <text x="105" y="173" fill="#d1fae5" font-size="10">أجسام ثمرية على الحافة الخصبة</text>

        <rect x="214" y="12" width="198" height="176" rx="14" fill="#171636" stroke="#8b5cf6"/>
        <text x="313" y="32" fill="#d8b4fe" font-size="12">صيدلية الفطريات الطبية</text>
        <rect x="226" y="44" width="174" height="28" rx="7" fill="#1e3a5f"/><text x="313" y="62" fill="#e0f2fe" font-size="10.5">البنسلين (Penicillium): مضاد حيوي</text>
        <rect x="226" y="78" width="174" height="28" rx="7" fill="#3b1d52"/><text x="313" y="96" fill="#f3e8ff" font-size="10.5">السيكلوسبورين: خفض مناعة زراعة الأعضاء</text>
        <rect x="226" y="112" width="174" height="28" rx="7" fill="#4c1d24"/><text x="313" y="130" fill="#ffe4e6" font-size="10.5">Paclitaxel (شجرة الطقسوس): للسرطان</text>
        <rect x="226" y="146" width="174" height="28" rx="7" fill="#065f46"/><text x="313" y="164" fill="#d1fae5" font-size="10.5">العفن الأبيض: معالجة حيوية للملوثات</text>
      </svg>`
    }
  };

  /* ==================== ثالثاً: 3 مختبرات تفاعلية مخصصة للفصل الخامس ==================== */
  function mountCh5Lesson1Lab(el) {
    let sugar = 5;
    let covered = false;
    function draw() {
      const foam = sugar === 0 ? 4 : sugar === 0.5 ? 24 : sugar === 2 ? 56 : 92;
      const co2 = sugar === 0 ? "0 مل" : sugar === 0.5 ? "14 مل" : sugar === 2 ? "38 مل" : "68 مل";
      const growth = sugar === 0 ? "لا يوجد تكاثر (دورق ضابط)" : sugar === 0.5 ? "نمو بطيء ومحدود" : sugar === 2 ? "تكاثر نشط بالتبرعم" : "تكاثر سريع جداً ورغوة كثيفة";
      el.innerHTML = `
        <div class="blab-controls">
          ${[0, 0.5, 2, 5].map(g => `<button type="button" class="blab-btn ${sugar === g ? "active" : ""}" data-sg="${g}">${g === 0 ? "0 جم (ضابط)" : g + " جم سكر"}</button>`).join("")}
          <button type="button" class="blab-btn ${covered ? "active" : ""}" id="ymCov">${covered ? "🔒 الدورق مغطى (تخمر)" : "🔓 الدورق مفتوح (هوائي)"}</button>
        </div>
        <div class="blab-grid-2">
          <div class="blab-box" style="display:flex;justify-content:center;align-items:center;">
            <svg viewBox="0 0 180 160" xmlns="http://www.w3.org/2000/svg" style="width:165px;height:150px;">
              ${covered ? `<rect x="64" y="10" width="52" height="12" rx="4" fill="#f59e0b"/>` : ""}
              <path d="M72 22 L72 56 L36 138 Q34 148 46 148 L134 148 Q146 148 144 138 L108 56 L108 22" fill="#08241d" stroke="#6ee7b7" stroke-width="3"/>
              <path d="M52 108 L128 108 L142 140 Q143 146 134 146 L46 146 Q37 146 38 140 Z" fill="#d97706" fill-opacity="0.55"/>
              <rect x="52" y="${108 - Math.round(foam * 0.58)}" width="76" height="${Math.round(foam * 0.58)}" rx="10" fill="#fef3c7" fill-opacity="0.88"/>
              <text x="90" y="132" fill="#fff" font-size="10.5" font-weight="800" text-anchor="middle">100mL ماء دافئ + خميرة</text>
            </svg>
          </div>
          <div style="display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
            <div class="blab-metrics" style="margin:0;">
              <div class="blab-metric"><span>كمية غاز CO₂ (20 دقيقة)</span><strong>${co2}</strong></div>
              <div class="blab-metric"><span>حالة التبرعم</span><strong style="font-size:13.5px;">${growth}</strong></div>
            </div>
            <div class="blab-note">
              ${covered
                ? "<strong>عند تغطية الدورق (تحليل س2 ص 126):</strong> ينفد الأكسجين فتعتمد الخميرة على التخمر اللاهوائي وتنتج كحولاً إيثيلياً ويزداد ضغط غاز CO₂ داخل الدورق."
                : "<strong>استنتاج تجربة ٥-١ (ص 126):</strong> العلاقة طردية بين توافر السكر وتكاثر الخميرة؛ فزيادة السكر تضاعف التبرعم وإنتاج ثاني أكسيد الكربون."}
            </div>
          </div>
        </div>
      `;
      el.querySelectorAll("[data-sg]").forEach(b => { b.onclick = () => { sugar = Number(b.dataset.sg); draw(); }; });
      el.querySelector("#ymCov").onclick = () => { covered = !covered; draw(); };
    }
    draw();
  }

  function mountCh5Lesson2Lab(el) {
    el.innerHTML = `
      <div class="blab-controls">
        <button type="button" class="blab-btn active" data-t="phyla">مختبر تصنيف شعب الفطريات الـ 5</button>
        <button type="button" class="blab-btn" data-t="lichen">مؤشر تلوث الأشنات وحاسبة النمو (ص 138)</button>
      </div>
      <div id="c5l2Body"></div>
    `;
    const body = el.querySelector("#c5l2Body");

    function renderPhyla() {
      const samples = [
        { name: "عفن الماء (Allomyces)", clue: "فطر وحيد الخلية يعيش في الماء وينتج «أبواغاً سوطية» متحركة.", ans: "اللزجة المختلطة", why: "صحيح! اللزجة المختلطة (Chytrids) هي الشعبة الفطرية الوحيدة التي تنتج أبواغاً سوطية." },
        { name: "عفن الخبز (Rhizopus)", clue: "ينتشر على سطح الخبز بسيقان هوائية ويخترقه بأشباه الجذور، ويكوّن بوغاً جنسياً (2n) بالظروف القاسية.", ans: "الاقترانية", why: "أحسنت! الساق الهوائية وشبه الجذر والحافظة البوغية صفات الفطريات الاقترانية." },
        { name: "الأسبرجلس والخميرة", clue: "تتبع أكبر شعبة (+60,000 نوع)، تنتج أبواغاً كونيدية لاجنسية و«8» أبواغ كيسية داخل الكيس.", ans: "الكيسية", why: "ممتاز! الفطريات الكيسية (الزقية) هي الأكبر عدداً وتنتج 8 أبواغ كيسية داخل كل كيس." },
        { name: "المشروم وعش العصفور", clue: "محللات الخشب الرئيسة (تحطم اللجنين)، نادراً ما تتكاثر لاجنسياً وتنتج «4» أبواغ على حامل دعامي.", ans: "الدعامية", why: "صحيح! الفطريات الدعامية (الصولجانية) تنتج الثمرة الدعامية و4 أبواغ دعامية." },
        { name: "فطر لم يُلاحظ له تكاثر جنسي", clue: "فطريات متنوعة (~25,000 نوع) لم تُرصد مراحل تكاثر جنسي في دورة حياتها ولها استخدامات طبية.", ans: "الناقصة", why: "صحيح! سُميت الفطريات الناقصة لعدم ملاحظة تكاثر جنسي فيها حتى الآن." }
      ];
      const opts = ["اللزجة المختلطة", "الاقترانية", "الكيسية", "الدعامية", "الناقصة"];
      let idx = 0, score = 0, locked = false;

      function draw() {
        const s = samples[idx];
        body.innerHTML = `
          <div class="blab-metrics" style="margin-top:0;">
            <div class="blab-metric"><span>العينة</span><strong>${idx + 1} / ${samples.length}</strong></div>
            <div class="blab-metric"><span>دقتك</span><strong>${score} / ${samples.length}</strong></div>
          </div>
          <div class="blab-box">
            <div style="font-size:15.5px;font-weight:800;color:#10b981;margin-bottom:6px;">🔬 ${s.name}</div>
            <p style="margin:0 0 12px;font-size:14px;">${s.clue}</p>
            <div class="blab-controls">
              ${opts.map(o => `<button type="button" class="blab-btn" data-o="${o}">${o}</button>`).join("")}
            </div>
            <div class="blab-note" id="c5pNote">اختر الشعبة الفطرية الصحيحة بناءً على الخصائص المذكورة.</div>
          </div>
        `;
        body.querySelectorAll("[data-o]").forEach(b => {
          b.onclick = () => {
            if (locked) return;
            locked = true;
            const ok = b.dataset.o === s.ans;
            if (ok) score++;
            b.classList.add("active");
            body.querySelector("#c5pNote").innerHTML = `
              <strong>${ok ? "✅ إجابة صحيحة!" : `❌ الشعبة الصحيحة هي «${s.ans}»:`}</strong> ${s.why}
              <div style="margin-top:10px;"><button type="button" class="blab-btn active" id="c5pNext">${idx + 1 < samples.length ? "العينة التالية ←" : "إعادة ↺"}</button></div>
            `;
            body.querySelector("#c5pNext").onclick = () => {
              locked = false;
              if (idx + 1 < samples.length) idx++;
              else { idx = 0; score = 0; }
              draw();
            };
          };
        });
      }
      draw();
    }

    function renderLichen() {
      body.innerHTML = `
        <div class="blab-slider-row">
          <label><span>مستوى تلوث الهواء في المنطقة (المؤشر الحيوي)</span><strong id="lcPollLbl">منخفض (منطقة ريفية نقية)</strong></label>
          <input type="range" class="blab-slider" id="lcPoll" min="0" max="100" value="15">
        </div>
        <div class="blab-slider-row">
          <label><span>حجم الأشنات المطلوب نموها (معدل النمو 1 سم/سنة — س12 ص 138)</span><strong id="lcSizeLbl">10 سم (حجم كف اليد)</strong></label>
          <input type="range" class="blab-slider" id="lcSize" min="2" max="25" value="10">
        </div>
        <div class="blab-metrics">
          <div class="blab-metric"><span>حالة نمو الأشنات</span><strong id="lcState" style="font-size:14.5px;">نمو كثيف ومزدهر</strong></div>
          <div class="blab-metric"><span>الزمن اللازم للنمو</span><strong id="lcYears">10 سنوات</strong></div>
        </div>
        <div class="blab-note" id="lcNote"></div>
      `;
      const update = () => {
        const p = Number(body.querySelector("#lcPoll").value);
        const sz = Number(body.querySelector("#lcSize").value);
        body.querySelector("#lcPollLbl").textContent = p < 30 ? `نقي جداً (${p}%) — منطقة ريفية` : p < 65 ? `تلوث متوسط (${p}%)` : `تلوث مرتفع (${p}%) — مدينة مزدحمة`;
        body.querySelector("#lcSizeLbl").textContent = `${sz} سم ${sz === 10 ? "(حجم كف اليد)" : ""}`;
        body.querySelector("#lcYears").textContent = p >= 70 ? "تموت ولا تنمو" : `${sz} سنوات`;
        body.querySelector("#lcState").textContent = p < 30 ? "نمو مزدهر وكثيف ✓" : p < 70 ? "نمو ضعيف ومحدود" : "تختفي وتموت ✕";
        body.querySelector("#lcNote").innerHTML = p >= 70
          ? "<strong>إنذار المؤشر الحيوي:</strong> الأشنات تمتص الماء والمعادن مباشرة من الهواء؛ ففي الأجواء الملوثة تموت سريعاً وتغيب عن المنطقة."
          : `<strong>حساب النمو (س12 ص 138):</strong> بمعدل 1 سم سنوياً تحتاج الأشنات إلى <strong>${sz} سنوات</strong> لتصل إلى ${sz} سم في بيئة نقية.`;
      };
      body.querySelector("#lcPoll").addEventListener("input", update);
      body.querySelector("#lcSize").addEventListener("input", update);
      update();
    }

    el.querySelectorAll("[data-t]").forEach(btn => {
      btn.onclick = () => {
        el.querySelectorAll("[data-t]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        if (btn.dataset.t === "phyla") renderPhyla();
        else renderLichen();
      };
    });
    renderPhyla();
  }

  function mountCh5RevLab(el) {
    el.innerHTML = `
      <div class="blab-controls">
        <button type="button" class="blab-btn active" data-m="mold">مختبر نمو العفن والملح (ص 129 و 140)</button>
        <button type="button" class="blab-btn" data-m="asp">تحليل بيانات نبات الهليون (ص 136)</button>
      </div>
      <div id="c5rBody"></div>
    `;
    const body = el.querySelector("#c5rBody");

    function renderMoldLab() {
      let moist = true, salt = false, temp = 28;
      function draw() {
        let growth = 0;
        if (moist) {
          growth = temp < 8 ? 18 : temp <= 35 ? 92 : 35;
          if (salt) growth = Math.max(8, Math.round(growth * 0.22));
        } else {
          growth = 5;
        }
        body.innerHTML = `
          <div class="blab-controls">
            <button type="button" class="blab-btn ${moist ? "active" : ""}" id="mlMoist">${moist ? "💧 خبز رطب" : "🌵 خبز جاف"}</button>
            <button type="button" class="blab-btn ${salt ? "active" : ""}" id="mlSalt">${salt ? "🧂 مضاف إليه ملح (مادة حافظة)" : "🍞 بدون ملح (ضابط)"}</button>
          </div>
          <div class="blab-slider-row">
            <label><span>درجة حرارة التخزين</span><strong>${temp}°C ${temp <= 6 ? "(ثلاجة)" : temp >= 24 && temp <= 32 ? "(دافئة مثالية)" : ""}</strong></label>
            <input type="range" class="blab-slider" id="mlTemp" min="2" max="45" value="${temp}">
          </div>
          <div class="blab-metrics">
            <div class="blab-metric"><span>تغطية العفن بعد 7 أيام</span><strong style="color:${growth > 60 ? "#f43f5e" : "#10b981"};">${growth}%</strong></div>
            <div class="blab-metric"><span>سرعة انتشار السيقان الهوائية</span><strong style="font-size:14px;">${growth > 60 ? "سريعة جداً" : growth > 20 ? "بطيئة" : "متوقفة تقريباً"}</strong></div>
          </div>
          <div class="blab-note">
            ${!moist ? "<strong>الجفاف يوقف العفن:</strong> تحتاج أبواغ الفطريات إلى الرطوبة لتنبت وتكوّن خيوطاً فطرية." :
              salt ? "<strong>تأثير ملح الطعام (تجربة ٥-٢ ص 129):</strong> سحب كلوريد الصوديوم الماء من خلايا العفن بالخاصية الأسموزية فثبّط نموه بشكل كبير، ولذلك يُستخدم مادة حافظة للأطعمة." :
              temp <= 8 ? "<strong>التبريد في الثلاجة (ص 140):</strong> يبطئ البرودة نشاط إنزيمات العفن ويقلل سرعة نموه مقارنة بحرارة الغرفة." :
              "<strong>ظروف مثالية لنمو العفن (رطوبة + دفء + بلا ملح):</strong> تنبت الأبواغ وتنتشر السيقان الهوائية وتغطي الخبز خلال 5–7 أيام."}
          </div>
        `;
        body.querySelector("#mlMoist").onclick = () => { moist = !moist; draw(); };
        body.querySelector("#mlSalt").onclick = () => { salt = !salt; draw(); };
        body.querySelector("#mlTemp").addEventListener("input", (e) => { temp = Number(e.target.value); draw(); });
      }
      draw();
    }

    function renderAsparagus() {
      body.innerHTML = `
        <div class="blab-metrics" style="margin-top:0;">
          <div class="blab-metric"><span>عدد الأوراق (قبل ← بعد)</span><strong>78.2 ← 89.1</strong></div>
          <div class="blab-metric"><span>نسبة زيادة العدد</span><strong>+13.9%</strong></div>
          <div class="blab-metric"><span>كتلة الأوراق (قبل ← بعد)</span><strong>1843.2 ← 2266.1</strong></div>
          <div class="blab-metric"><span>نسبة زيادة الكتلة</span><strong>+22.9%</strong></div>
        </div>
        <div class="blab-note">
          <strong>تحليل بيانات مختبر ٥-١ (ص 136):</strong> إضافة بلورات ملح الطعام للتربة قلّلت ضرر فطر الذبول الوعائي الكيسي (<em>Fusarium oxysporum</em>) الذي يسد أوعية الماء في نبات الهليون، فارتفع عدد الأوراق الجديدة بنسبة <strong>13.9%</strong> وكتلتها بنسبة <strong>22.9%</strong>.
        </div>
      `;
    }

    el.querySelectorAll("[data-m]").forEach(btn => {
      btn.onclick = () => {
        el.querySelectorAll("[data-m]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        if (btn.dataset.m === "mold") renderMoldLab();
        else renderAsparagus();
      };
    });
    renderMoldLab();
  }

  /* ==================== رابعاً: الربط التلقائي مع دروس الفصل الخامس ==================== */
  const CH5_CONFIG = {
    "5-1": {
      figures: ["fungiAnatomy", "fungiNutritionRepro"],
      simTitle: "تجربة ٥-١ التفاعلية: فحص نمو الخميرة وتأثير السكر (ص 126)",
      simDesc: "غيّر كمية السكر المضاف إلى دوارق الخميرة واختبر تغطية الدورق لملاحظة تكاثر التبرعم وإنتاج ثاني أكسيد الكربون.",
      mountSim: mountCh5Lesson1Lab
    },
    "5-2": {
      figures: ["breadMoldCycle", "sacAndClubCycles"],
      simTitle: "مختبر تصنيف شعب الفطريات الخمس + مؤشر تلوث الأشنات (ص 138)",
      simDesc: "صنّف 5 عينات فطرية لشعبها الصحيحة، ثم اختبر حساسية الأشنات للتلوث واحسب سنوات نموها.",
      mountSim: mountCh5Lesson2Lab
    },
    "5-rev": {
      figures: ["lichenAndMyco", "fairyRingAndMed"],
      simTitle: "مختبر العوامل المؤثرة في نمو العفن (ص 129 و 140) + بيانات الهليون",
      simDesc: "تحكّم في الرطوبة ودرجة الحرارة وإضافة الملح لتجربة نمو عفن الخبز، ثم راجع نسب بيانات مختبر نبات الهليون.",
      mountSim: mountCh5RevLab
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

  function syncCh5Studio() {
    const mount3d = document.getElementById("viewer3dMount");
    if (!mount3d) return;
    const m = (window.location.hash || "").match(/lesson\/[^/]+\/([^/?#]+)/i);
    const lessonId = m ? decodeURIComponent(m[1]) : null;
    const cfg = CH5_CONFIG[lessonId];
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

    const figs = cfg.figures.map(k => CH5_FIGURES[k]).filter(Boolean);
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
    requestAnimationFrame(() => { pending = false; syncCh5Studio(); });
  };
  const start = () => {
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    window.addEventListener("hashchange", schedule);
    schedule();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();