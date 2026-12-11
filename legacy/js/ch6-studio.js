/**
 * حزمة استوديو الفصل السادس (مدخل إلى الحيوانات)
 * - تضيف 4 مجسمات 3D جديدة (الجاسترولا والطبقات الجنينية، تجاويف الجسم الثلاثة، حيوان الإسفنج، قنديل البحر والكيس اللاسع)
 * - تضيف 8 أشكال علمية معتمدة من الكتاب + 4 مختبرات تفاعلية مخصصة لدروس 6-1 و 6-2 و 6-3 و 6-rev
 */
(() => {
  /* ==================== أولاً: 4 مجسمات 3D جديدة للفصل السادس ==================== */
  function buildGastrulaModel(group) {
    // الطبقة الخارجية (Ectoderm - أزرق، مقطوعة من الأمام لإظهار الداخل)
    const ecto = new THREE.Mesh(
      new THREE.SphereGeometry(1.85, 36, 26, Math.PI * 0.2, Math.PI * 1.6, 0, Math.PI * 0.88),
      new THREE.MeshPhongMaterial({
        color: 0x38bdf8, transparent: true, opacity: 0.56, shininess: 90,
        side: THREE.DoubleSide, emissive: 0x0284c7, emissiveIntensity: 0.24
      })
    );
    ecto.rotation.y = Math.PI * 0.5;
    ecto.userData = { baseOpacity: 0.56, baseEmissive: 0.24, explodeVec: new THREE.Vector3(0, 0.45, -0.5) };
    group.add(ecto);

    // الطبقة الداخلية (Endoderm - ذهبي، تنغمس من فتحة الجاسترولا للداخل)
    const endoTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.72, 2.05, 28, 1, true, Math.PI * 0.2, Math.PI * 1.6),
      new THREE.MeshPhongMaterial({
        color: 0xf59e0b, transparent: true, opacity: 0.92, shininess: 75,
        side: THREE.DoubleSide, emissive: 0xd97706, emissiveIntensity: 0.26
      })
    );
    endoTube.position.set(0, -0.42, 0);
    endoTube.rotation.y = Math.PI * 0.5;
    endoTube.userData = { baseOpacity: 0.92, baseEmissive: 0.26, explodeVec: new THREE.Vector3(0, -0.55, 0.4) };
    group.add(endoTube);

    const endoDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new THREE.MeshPhongMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.94, side: THREE.DoubleSide, emissive: 0xd97706, emissiveIntensity: 0.25 })
    );
    endoDome.position.set(0, 0.6, 0);
    endoDome.userData = { baseOpacity: 0.94, baseEmissive: 0.25, explodeVec: new THREE.Vector3(0, -0.55, 0.4) };
    group.add(endoDome);

    // الطبقة الوسطى (Mesoderm - أحمر، تتكوّن بين الخارجية والداخلية)
    const mesoMeshes = [];
    [[-0.98, 0.2, 0.2], [0.98, 0.2, 0.2], [-0.95, -0.55, -0.2], [0.95, -0.55, -0.2], [0, 0.95, -0.4], [-0.75, 0.78, -0.35], [0.75, 0.78, -0.35]].forEach(([x, y, z]) => {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 20, 16),
        new THREE.MeshPhongMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.96, emissive: 0xe11d48, emissiveIntensity: 0.34 })
      );
      m.position.set(x, y, z);
      m.userData = { baseOpacity: 0.96, baseEmissive: 0.34, explodeVec: new THREE.Vector3(x * 0.8, y * 0.5, z * 0.8 + 0.35) };
      group.add(m);
      mesoMeshes.push(m);
    });

    // حلقة فتحة الجاسترولا (Blastopore) في الأسفل
    const pore = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.11, 14, 32),
      new THREE.MeshPhongMaterial({ color: 0x34d399, transparent: true, opacity: 0.96, emissive: 0x059669, emissiveIntensity: 0.38 })
    );
    pore.rotation.x = Math.PI / 2;
    pore.position.set(0, -1.48, 0);
    pore.userData = { baseOpacity: 0.96, baseEmissive: 0.38, explodeVec: new THREE.Vector3(0, -1.25, 0) };
    group.add(pore);

    return [
      { key: "ecto", label: "الطبقة الخارجية (Ectoderm - الزرقاء)", desc: "الطبقة الخارجية للجاسترولا؛ تنمو وتتخصص لتكوّن الجلد والأنسجة العصبية.", meshes: [ecto] },
      { key: "meso", label: "الطبقة الوسطى (Mesoderm - الحمراء)", desc: "تتكوّن بين الخارجية والداخلية؛ وتنمو لتكوّن الأنسجة العضلية وجهاز الدوران والإخراج وأحياناً الجهاز التنفسي.", meshes: mesoMeshes },
      { key: "endo", label: "الطبقة الداخلية (Endoderm - الذهبية)", desc: "تنغمس للداخل لتكوّن أعضاء الهضم وبطانة القناة الهضمية.", meshes: [endoTube, endoDome] },
      { key: "pore", label: "فتحة الجاسترولا (الحلقة الخضراء)", desc: "تصبح هذه الفتحة «الفم» في الحيوانات بدائية الفم، وتصبح «الشرج» في الحيوانات ثانوية الفم.", meshes: [pore] }
    ];
  }

  function buildBodyCavitiesModel(group) {
    // 3 مقاطع أسطوانية ثلاثية الأبعاد لمستويات تجاويف الجسم (الشكل 6-10 ص 158)
    const matEcto = () => new THREE.MeshPhongMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, side: THREE.DoubleSide, emissive: 0x0284c7, emissiveIntensity: 0.22 });
    const matMeso = () => new THREE.MeshPhongMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.85, side: THREE.DoubleSide, emissive: 0xe11d48, emissiveIntensity: 0.25 });
    const matEndo = () => new THREE.MeshPhongMaterial({ color: 0xfacc15, transparent: true, opacity: 0.96, side: THREE.DoubleSide, emissive: 0xca8a04, emissiveIntensity: 0.28 });
    const matFluid = () => new THREE.MeshPhongMaterial({ color: 0x10b981, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide, emissive: 0x059669, emissiveIntensity: 0.25 });

    function makeSlice(cx, kind) {
      const list = [];
      const h = 1.45;
      const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, h, 30, 1, true), matEcto());
      outer.rotation.x = Math.PI / 2; outer.position.set(cx, 0, 0);
      outer.userData = { baseOpacity: 0.55, baseEmissive: 0.22, explodeVec: new THREE.Vector3(cx * 0.45, 0.5, 0) };
      group.add(outer); list.push(outer);

      const gut = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, h + 0.08, 22), matEndo());
      gut.rotation.x = Math.PI / 2; gut.position.set(cx, 0, 0);
      gut.userData = { baseOpacity: 0.96, baseEmissive: 0.28, explodeVec: new THREE.Vector3(cx * 0.45, 0, 0.7) };
      group.add(gut); list.push(gut);

      if (kind === "coelom") {
        // حقيقي: وسطى خارجية + وسطى داخلية حول القناة الهضمية وبينهما سائل أخضر
        const mOut = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, h - 0.04, 28, 1, true), matMeso());
        mOut.rotation.x = Math.PI / 2; mOut.position.set(cx, 0, 0);
        const mIn = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, h - 0.02, 24, 1, true), matMeso());
        mIn.rotation.x = Math.PI / 2; mIn.position.set(cx, 0, 0);
        const fluid = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, h - 0.14, 24, 1, true), matFluid());
        fluid.rotation.x = Math.PI / 2; fluid.position.set(cx, 0, 0);
        [mOut, mIn, fluid].forEach((m, idx) => {
          m.userData = { baseOpacity: idx === 2 ? 0.35 : 0.85, baseEmissive: 0.25, explodeVec: new THREE.Vector3(cx * 0.45, -0.35, idx * 0.22) };
          group.add(m); list.push(m);
        });
      } else if (kind === "pseudo") {
        // كاذب: وسطى تبطن الخارج فقط + سائل بين الوسطى والداخلية مباشرة
        const mOut = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, h - 0.04, 28, 1, true), matMeso());
        mOut.rotation.x = Math.PI / 2; mOut.position.set(cx, 0, 0);
        const fluid = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, h - 0.14, 24, 1, true), matFluid());
        fluid.rotation.x = Math.PI / 2; fluid.position.set(cx, 0, 0);
        [mOut, fluid].forEach((m, idx) => {
          m.userData = { baseOpacity: idx === 1 ? 0.35 : 0.85, baseEmissive: 0.25, explodeVec: new THREE.Vector3(cx * 0.45, -0.35, idx * 0.3) };
          group.add(m); list.push(m);
        });
      } else {
        // عديم التجويف: جسم مصمت بالكامل من الطبقة الوسطى بلا سائل
        const solid = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, h - 0.06, 28), matMeso());
        solid.rotation.x = Math.PI / 2; solid.position.set(cx, 0, 0);
        solid.userData = { baseOpacity: 0.85, baseEmissive: 0.25, explodeVec: new THREE.Vector3(cx * 0.45, -0.35, 0) };
        group.add(solid); list.push(solid);
      }
      return list;
    }

    const coelomMeshes = makeSlice(-1.95, "coelom");
    const pseudoMeshes = makeSlice(0, "pseudo");
    const acoelomMeshes = makeSlice(1.95, "acoelom");

    return [
      { key: "coelom", label: "1. حقيقي التجويف (اليسار — دودة الأرض)", desc: "تجويف مملوء بسائل (أخضر) محاط بالكامل بالطبقة الوسطى (أحمر) من الداخل والخارج، فيسمح بتعقّد الأجهزة والحجم الكبير.", meshes: coelomMeshes },
      { key: "pseudo", label: "2. كاذب التجويف (المنتصف — الأسطوانية)", desc: "تجويف مملوء بسائل يقع بين الطبقة الوسطى (أحمر) والداخلية (أصفر) مباشرة ومبطن جزئياً بالوسطى فقط.", meshes: pseudoMeshes },
      { key: "acoelom", label: "3. عديم التجويف (اليمين — المفلطحة)", desc: "جسم مصمت بالكامل بالطبقة الوسطى دون أي تجويف سائل؛ فتنتشر المواد والفضلات من خلية لأخرى لعدم وجود جهاز دوران.", meshes: acoelomMeshes }
    ];
  }

  function buildSpongeModel(group) {
    // جسم الإسفنج الأنبوبي المفتوح من الأمام لإظهار التغذي الترشيحي (الشكل 6-15 ص 163)
    const outerWall = new THREE.Mesh(
      new THREE.CylinderGeometry(1.12, 1.38, 2.75, 32, 1, true, Math.PI * 0.18, Math.PI * 1.64),
      new THREE.MeshPhongMaterial({
        color: 0xea580c, transparent: true, opacity: 0.88, shininess: 65,
        side: THREE.DoubleSide, emissive: 0xc2410c, emissiveIntensity: 0.24
      })
    );
    outerWall.rotation.y = Math.PI * 0.5;
    outerWall.userData = { baseOpacity: 0.88, baseEmissive: 0.24, explodeVec: new THREE.Vector3(0, 0, -0.45) };
    group.add(outerWall);

    // الفتحة الزفيرية العليا (Osculum) وسهم خروج الماء
    const osculum = new THREE.Mesh(
      new THREE.TorusGeometry(1.1, 0.14, 14, 32),
      new THREE.MeshPhongMaterial({ color: 0xf97316, transparent: true, opacity: 0.95, emissive: 0xea580c, emissiveIntensity: 0.28 })
    );
    osculum.rotation.x = Math.PI / 2;
    osculum.position.set(0, 1.38, 0);
    osculum.userData = { baseOpacity: 0.95, baseEmissive: 0.28, explodeVec: new THREE.Vector3(0, 0.95, 0) };
    group.add(osculum);

    const outArrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.62, 14),
      new THREE.MeshPhongMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.94, emissive: 0x0284c7, emissiveIntensity: 0.42 })
    );
    outArrow.position.set(0, 1.98, 0);
    outArrow.userData = { baseOpacity: 0.94, baseEmissive: 0.42, explodeVec: new THREE.Vector3(0, 1.45, 0) };
    group.add(outArrow);

    // الثقوب الجانبية (Pores) لدخول الماء
    const poreMeshes = [];
    for (let i = 0; i < 14; i++) {
      const a = Math.PI * 0.35 + (i % 7) * 0.48;
      const y = i < 7 ? 0.55 : -0.55;
      const r = i < 7 ? 1.2 : 1.32;
      const p = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.045, 10, 16),
        new THREE.MeshPhongMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95, emissive: 0xeab308, emissiveIntensity: 0.32 })
      );
      p.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
      p.lookAt(0, y, 0);
      p.userData = { baseOpacity: 0.95, baseEmissive: 0.32, explodeVec: new THREE.Vector3(Math.sin(a) * 0.65, y * 0.2, Math.cos(a) * 0.65) };
      group.add(p);
      poreMeshes.push(p);
    }

    // الخلايا المطوقة السوطية بالداخل (Choanocytes)
    const choanoMeshes = [];
    for (let i = 0; i < 12; i++) {
      const a = Math.PI * 0.45 + (i % 6) * 0.42;
      const y = i < 6 ? 0.42 : -0.48;
      const c = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 14, 12),
        new THREE.MeshPhongMaterial({ color: 0xfacc15, transparent: true, opacity: 0.96, emissive: 0xca8a04, emissiveIntensity: 0.36 })
      );
      c.position.set(Math.sin(a) * 0.92, y, Math.cos(a) * 0.92);
      c.userData = { baseOpacity: 0.96, baseEmissive: 0.36, explodeVec: new THREE.Vector3(Math.sin(a) * 0.2, y * 0.3, Math.cos(a) * 0.2 + 0.5) };
      group.add(c);
      choanoMeshes.push(c);
    }

    // الشويكات الداعمة الإبرية (Spicules)
    const spiculeMeshes = [];
    [[-1.02, 0.85, 0.4], [1.05, -0.1, 0.42], [-1.15, -0.78, 0.35], [1.0, 0.72, 0.38]].forEach(([x, y, z]) => {
      const sp = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 0),
        new THREE.MeshPhongMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.96, shininess: 140, emissive: 0x94a3b8, emissiveIntensity: 0.38 })
      );
      sp.scale.set(0.32, 1.85, 0.32);
      sp.position.set(x, y, z);
      sp.rotation.z = x * 0.5;
      sp.userData = { baseOpacity: 0.96, baseEmissive: 0.38, explodeVec: new THREE.Vector3(x * 0.8, y * 0.4, 0.7) };
      group.add(sp);
      spiculeMeshes.push(sp);
    });

    return [
      { key: "pores", label: "الخلايا شبه الطلائية والثقوب", desc: "تغطي الإسفنج وتحميه وتغلق الثقوب عند اللمس أو المنبهات الكيميائية (لا يوجد جهاز عصبي)، ويدخل عبرها الماء والمغذيات.", meshes: [outerWall, ...poreMeshes] },
      { key: "choano", label: "الخلايا المطوقة السوطية (الصفراء)", desc: "تبطّن الإسفنج من الداخل وتحرّك أسواطها لسحب تيار الماء (يرشح إسفنج 10سم نحو 100 لتر يومياً) وتمسك الحيوانات المنوية للإخصاب الداخلي.", meshes: choanoMeshes },
      { key: "osculum", label: "الفتحة الزفيرية العليا", desc: "تخرج منها المياه والفضلات للأعلى في عملية التغذي الترشيحي.", meshes: [osculum, outArrow] },
      { key: "spicules", label: "الشويكات الداعمة (الفضية)", desc: "تراكيب إبرية تنتجها الخلايا شبه الأميبية من كربونات الكالسيوم أو السيليكا (زجاجية للألياف البصرية) أو ألياف الإسفنجين.", meshes: spiculeMeshes }
    ];
  }

  function buildCnidarianMedusaModel(group) {
    // 1) الطور الميدوزي: قنديل البحر المظلي الشفاف (الشكل 6-19 و 6-22)
    const bell = new THREE.Mesh(
      new THREE.SphereGeometry(1.48, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.54),
      new THREE.MeshPhongMaterial({
        color: 0x22d3ee, transparent: true, opacity: 0.36, shininess: 120,
        depthWrite: false, side: THREE.DoubleSide, emissive: 0x0891b2, emissiveIntensity: 0.28
      })
    );
    bell.position.set(-0.35, 0.72, 0);
    bell.scale.set(1, 0.78, 1);
    bell.userData = { baseOpacity: 0.36, baseEmissive: 0.28, explodeVec: new THREE.Vector3(-0.4, 0.95, 0) };
    group.add(bell);

    // التجويف المعوي الوعائي داخل المظلة
    const gastro = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 24, 18),
      new THREE.MeshPhongMaterial({ color: 0xa855f7, transparent: true, opacity: 0.78, emissive: 0x7e22ce, emissiveIntensity: 0.32 })
    );
    gastro.scale.set(1.1, 0.75, 1.1);
    gastro.position.set(-0.35, 0.92, 0);
    gastro.userData = { baseOpacity: 0.78, baseEmissive: 0.32, explodeVec: new THREE.Vector3(-0.4, 0.45, 0.6) };
    group.add(gastro);

    // اللوامس والأكياس الخيطية اللاسعة (Tentacles & Nematocysts)
    const tentacleMeshes = [];
    const nematoMeshes = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rx = -0.35 + Math.cos(a) * 1.15;
      const rz = Math.sin(a) * 1.15;
      const pts = [
        new THREE.Vector3(rx, 0.65, rz),
        new THREE.Vector3(rx + Math.cos(a) * 0.22, -0.15, rz + Math.sin(a) * 0.22),
        new THREE.Vector3(rx - Math.cos(a) * 0.14, -1.05, rz - Math.sin(a) * 0.14),
        new THREE.Vector3(rx + Math.cos(a) * 0.15, -1.78, rz + Math.sin(a) * 0.15)
      ];
      const t = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.048, 8, false),
        new THREE.MeshPhongMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.88, emissive: 0x06b6d4, emissiveIntensity: 0.26 })
      );
      t.userData = { baseOpacity: 0.88, baseEmissive: 0.26, explodeVec: new THREE.Vector3(Math.cos(a) * 0.5, -0.6, Math.sin(a) * 0.5) };
      group.add(t);
      tentacleMeshes.push(t);

      // عقد خلايا لاسعة برتقالية على اللوامس
      const n = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 12, 10),
        new THREE.MeshPhongMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.96, emissive: 0xe11d48, emissiveIntensity: 0.45 })
      );
      n.position.set(rx + Math.cos(a) * 0.12, -0.55 - (i % 3) * 0.35, rz + Math.sin(a) * 0.12);
      n.userData = { baseOpacity: 0.96, baseEmissive: 0.45, explodeVec: new THREE.Vector3(Math.cos(a) * 0.9, -0.6, Math.sin(a) * 0.9) };
      group.add(n);
      nematoMeshes.push(n);
    }

    // 2) الطور البوليبي الجالس الأنبوبي للمقارنة (على اليمين)
    const polypMeshes = [];
    const pBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.38, 1.25, 20),
      new THREE.MeshPhongMaterial({ color: 0x10b981, transparent: true, opacity: 0.92, emissive: 0x059669, emissiveIntensity: 0.26 })
    );
    pBody.position.set(1.72, -0.88, 0);
    pBody.userData = { baseOpacity: 0.92, baseEmissive: 0.26, explodeVec: new THREE.Vector3(0.85, -0.3, 0) };
    group.add(pBody);
    polypMeshes.push(pBody);

    for (let j = 0; j < 6; j++) {
      const a = (j / 6) * Math.PI * 2;
      const pt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.05, 0.72, 8),
        new THREE.MeshPhongMaterial({ color: 0x34d399, transparent: true, opacity: 0.94, emissive: 0x059669, emissiveIntensity: 0.3 })
      );
      pt.position.set(1.72 + Math.cos(a) * 0.34, -0.05, Math.sin(a) * 0.34);
      pt.rotation.z = -Math.cos(a) * 0.55;
      pt.rotation.x = Math.sin(a) * 0.55;
      pt.userData = { baseOpacity: 0.94, baseEmissive: 0.3, explodeVec: new THREE.Vector3(0.85 + Math.cos(a) * 0.3, 0.35, Math.sin(a) * 0.3) };
      group.add(pt);
      polypMeshes.push(pt);
    }

    return [
      { key: "bell", label: "الطور الميدوزي (المظلة والشبكة العصبية)", desc: "طور طافٍ حر يشبه المظلة (سائد في قناديل البحر) له تناظر شعاعي وشبكة عصبية ويتكاثر جنسياً بالإخصاب الخارجي.", meshes: [bell, ...tentacleMeshes] },
      { key: "gastro", label: "التجويف المعوي الوعائي (البنفسجي)", desc: "فراغ هضمي تفرز فيه الطبقة الداخلية إنزيمات هاضمة وتُطرح الفضلات من فتحة الفم نفسها.", meshes: [gastro] },
      { key: "nemato", label: "الخلايا والأكياس الخيطية اللاسعة (الحمراء)", desc: "تراكيب سامة تنطلق كالرمح بضغط 150 ضغطاً جوياً وبسرعة 1/1000 ثانية لشل الفريسة.", meshes: nematoMeshes },
      { key: "polyp", label: "الطور البوليبي (الأنبوبي الأخضر)", desc: "طور أنبوبي جالس (سائد في شقائق النعمان والمرجان) يتكاثر لاجنسياً بالتبرعم.", meshes: polypMeshes }
    ];
  }

  if (typeof MODEL_CATALOG !== "undefined") {
    MODEL_CATALOG.gastrula_embryo = {
      name: "الجاسترولا والطبقات الـ 3",
      title: "التكوين الجنيني: الجاسترولا ومصير الطبقات الخارجية والوسطى والداخلية",
      cameraZ: 5.9,
      builder: buildGastrulaModel
    };
    MODEL_CATALOG.body_cavities = {
      name: "تجاويف الجسم الثلاثة 3D",
      title: "مقارنة المقاطع العرضية: حقيقي التجويف · كاذب التجويف · عديم التجويف",
      cameraZ: 6.4,
      builder: buildBodyCavitiesModel
    };
    MODEL_CATALOG.sponge_3d = {
      name: "حيوان الإسفنج 3D",
      title: "الإسفنج — التغذي الترشيحي عبر الثقوب والخلايا المطوقة والفتحة الزفيرية",
      cameraZ: 6.2,
      builder: buildSpongeModel
    };
    MODEL_CATALOG.cnidarian_medusa = {
      name: "قنديل البحر والبوليبي 3D",
      title: "اللاسعات — مقارنة الطور الميدوزي الطافي بالطور البوليبي الجالس والخلايا اللاسعة",
      cameraZ: 6.3,
      builder: buildCnidarianMedusaModel
    };
  }

  /* ==================== ثانياً: 8 أشكال علمية معتمدة من الكتاب ==================== */
  const CH6_FIGURES = {
    embryoStages: {
      ref: "الشكل ٦-٥ و ٦-٦ · ص 152 – 153",
      title: "مراحل التكوين الجنيني المبكر ونمو الطبقات الثلاث",
      desc: "من الزيجوت ← خليتين ← 16 خلية ← البلاستيولا (كرة مملوءة بسائل) ← الجاسترولا (خارجية + وسطى + داخلية).",
      svg: `<svg viewBox="0 0 420 205" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <text x="210" y="20" fill="#6ee7b7" font-size="12.5">تسلسل التكوين الجنيني (الحجم الكلي لا يكبر في المراحل المبكرة)</text>
        <circle cx="372" cy="68" r="22" fill="#0e3a4a" stroke="#38bdf8" stroke-width="2"/><circle cx="372" cy="68" r="7" fill="#ec4899"/>
        <text x="372" y="106" fill="#e0f2fe" font-size="10.5">1. زيجوت</text>
        <text x="336" y="72" fill="#34d399" font-size="14">←</text>

        <circle cx="294" cy="68" r="22" fill="#0e3a4a" stroke="#38bdf8" stroke-width="2"/><line x1="294" y1="46" x2="294" y2="90" stroke="#38bdf8" stroke-width="2"/>
        <text x="294" y="106" fill="#e0f2fe" font-size="10.5">2. خليتان ← 16</text>
        <text x="254" y="72" fill="#34d399" font-size="14">←</text>

        <circle cx="206" cy="68" r="24" fill="#062820" stroke="#38bdf8" stroke-width="5" stroke-dasharray="6 2"/>
        <text x="206" y="106" fill="#7dd3fc" font-size="10.5">3. البلاستيولا (سائل)</text>
        <text x="160" y="72" fill="#34d399" font-size="14">←</text>

        <path d="M72 90 A32 32 0 1 1 118 90 Q105 56 95 56 Q85 56 72 90 Z" fill="#0e3a4a" stroke="#38bdf8" stroke-width="4"/>
        <path d="M80 90 Q95 52 110 90" fill="none" stroke="#f59e0b" stroke-width="5"/>
        <circle cx="78" cy="72" r="4.5" fill="#f43f5e"/><circle cx="112" cy="72" r="4.5" fill="#f43f5e"/>
        <text x="95" y="108" fill="#fcd34d" font-size="10.5">4. الجاسترولا (كيس)</text>

        <rect x="14" y="124" width="124" height="66" rx="10" fill="#0d2a3d" stroke="#38bdf8"/>
        <text x="76" y="145" fill="#7dd3fc" font-size="11.5">الطبقة الخارجية</text>
        <text x="76" y="166" fill="#e0f2fe" font-size="10.5">الجلد + النسيج العصبي</text>

        <rect x="148" y="124" width="124" height="66" rx="10" fill="#38121d" stroke="#f43f5e"/>
        <text x="210" y="145" fill="#fda4af" font-size="11.5">الطبقة الوسطى</text>
        <text x="210" y="164" fill="#ffe4e6" font-size="10">العضلات + الدوران</text>
        <text x="210" y="179" fill="#fecdd3" font-size="10">والإخراج والتنفس</text>

        <rect x="282" y="124" width="124" height="66" rx="10" fill="#2c1d0d" stroke="#f59e0b"/>
        <text x="344" y="145" fill="#fcd34d" font-size="11.5">الطبقة الداخلية</text>
        <text x="344" y="164" fill="#fef3c7" font-size="10">أعضاء الهضم وبطانة</text>
        <text x="344" y="179" fill="#fde68a" font-size="10">القناة الهضمية</text>
      </svg>`
    },
    skeletonAndRepro: {
      ref: "الشكل ٦-٢ (ص 149) والتكاثر (ص 151)",
      title: "الدعامة في المملكة الحيوانية + طرائق التكاثر اللاجنسي",
      desc: "اللافقاريات (95–99%) بهيكل خارجي يُطرح للنمو، والفقاريات بهيكل داخلي ينمو مع الحيوان (عظم/غضروف/كربونات كالسيوم).",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="10" y="10" width="194" height="104" rx="12" fill="#2c1d0d" stroke="#f59e0b"/>
        <text x="107" y="30" fill="#fcd34d" font-size="12">اللافقاريات (95% – 99%)</text>
        <text x="107" y="52" fill="#fef3c7" font-size="10.5">بلا عمود فقري · هيكل خارجي</text>
        <text x="107" y="72" fill="#fde68a" font-size="10">يمنع فقدان الماء ويحمي الأنسجة</text>
        <text x="107" y="92" fill="#fbbf24" font-size="10">يجب طرحه للنمو (كاليعسوب)</text>

        <rect x="216" y="10" width="194" height="104" rx="12" fill="#082e24" stroke="#10b981"/>
        <text x="313" y="30" fill="#6ee7b7" font-size="12">الفقاريات (عمود فقري)</text>
        <text x="313" y="52" fill="#d1fae5" font-size="10.5">هيكل داخلي ينمو مع الحيوان</text>
        <text x="313" y="72" fill="#a7f3d0" font-size="10">كربونات كالسيوم (نجم البحر) · غضاريف</text>
        <text x="313" y="92" fill="#6ee7b7" font-size="10">(القرش) · عظم (السنجاب) — لا سيليكا!</text>

        <rect x="10" y="126" width="400" height="64" rx="12" fill="#171636" stroke="#8b5cf6"/>
        <text x="210" y="146" fill="#d8b4fe" font-size="11.5">طرائق التكاثر اللاجنسي في الحيوانات (ص 151)</text>
        <text x="355" y="172" fill="#f3e8ff" font-size="10.5">تبرعم (الهيدرا)</text>
        <text x="255" y="172" fill="#f3e8ff" font-size="10.5">تجزؤ (الإسفنج)</text>
        <text x="155" y="172" fill="#f3e8ff" font-size="10.5">تجديد (البلاناريا)</text>
        <text x="58" y="172" fill="#f3e8ff" font-size="10.5">عذري (النحل)</text>
      </svg>`
    },
    animalCladogram: {
      ref: "الشكل ٦-٨ · ص 155",
      title: "مخطط العلاقات التركيبية لمستويات بناء جسم الحيوان",
      desc: "التسلسل الكامل من متعددة الخلايا ← أنسجة ← تناظر ← تجويف جسمي ← بدائية/ثانوية الفم ← التقسيم.",
      svg: `<svg viewBox="0 0 420 210" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <line x1="28" y1="186" x2="386" y2="186" stroke="#34d399" stroke-width="3"/>
        <text x="210" y="203" fill="#6ee7b7" font-size="10.5">الصفات المميزة من اليمين إلى اليسار: متعددة الخلايا ← أنسجة ← تناظر جانبي ← تجويف حقيقي ← التقسيم</text>

        <rect x="352" y="18" width="60" height="44" rx="8" fill="#7c2d12"/><text x="382" y="38" fill="#fff" font-size="10">الإسفنجيات</text><text x="382" y="53" fill="#fdba74" font-size="8.5">بلا أنسجة</text>
        <rect x="294" y="18" width="52" height="44" rx="8" fill="#0e7490"/><text x="320" y="38" fill="#fff" font-size="10">اللاسعات</text><text x="320" y="53" fill="#a5f3fc" font-size="8.5">شعاعي</text>
        <rect x="234" y="18" width="54" height="44" rx="8" fill="#6d28d9"/><text x="261" y="38" fill="#fff" font-size="9.5">المفلطحة</text><text x="261" y="53" fill="#e9d5ff" font-size="8.5">عديم تجويف</text>
        <rect x="164" y="18" width="64" height="44" rx="8" fill="#be185d"/><text x="196" y="37" fill="#fff" font-size="9">الأسطوانية</text><text x="196" y="52" fill="#fbcfe8" font-size="8.5">والدوارات (كاذب)</text>

        <rect x="82" y="18" width="76" height="62" rx="8" fill="#047857" stroke="#34d399"/>
        <text x="120" y="34" fill="#fff" font-size="9.5">بدائية الفم</text>
        <text x="120" y="49" fill="#d1fae5" font-size="8.5">رخويات · حلقية</text>
        <text x="120" y="64" fill="#6ee7b7" font-size="8.5">مفصليات (تقسيم)</text>

        <rect x="8" y="18" width="68" height="62" rx="8" fill="#1d4ed8" stroke="#60a5fa"/>
        <text x="42" y="34" fill="#fff" font-size="9.5">ثانوية الفم</text>
        <text x="42" y="49" fill="#dbeafe" font-size="8.5">شوكيات الجلد</text>
        <text x="42" y="64" fill="#93c5fd" font-size="8.5">حبليات (تقسيم)</text>

        <path d="M382 62 V186 M320 62 V186 M261 62 V186 M196 62 V186 M120 80 V186 M42 80 V186" stroke="#34d399" stroke-width="2"/>
        <rect x="24" y="114" width="120" height="24" rx="6" fill="#064e3b" stroke="#10b981"/><text x="84" y="130" fill="#6ee7b7" font-size="10">تجويف جسمي حقيقي</text>
        <rect x="166" y="148" width="114" height="24" rx="6" fill="#312e81" stroke="#818cf8"/><text x="223" y="164" fill="#c7d2fe" font-size="10">تناظر جانبي</text>
      </svg>`
    },
    protoVsDeutero: {
      ref: "الشكل ٦-١٢ · ص 160",
      title: "الاختلافات الجنينية الأربعة بين بدائية الفم وثانوية الفم",
      desc: "مصير الخلية المنفصلة، ترتيب طور 8 خلايا، آلية تكوّن التجويف من الطبقة الوسطى، ومصير فتحة الجاسترولا.",
      svg: `<svg viewBox="0 0 420 205" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="8" y="10" width="196" height="186" rx="14" fill="#2b1420" stroke="#f43f5e"/>
        <text x="106" y="30" fill="#fda4af" font-size="12.5">بدائية الفم (Protostomes)</text>
        <text x="106" y="54" fill="#ffe4e6" font-size="10.5">1. فتحة البلاستيولا ← الفم أولاً</text>
        <text x="106" y="80" fill="#fecdd3" font-size="10.5">2. نزع خلية ← يتوقف النمو الطبيعي</text>
        <text x="106" y="106" fill="#ffe4e6" font-size="10.5">3. طور 8 خلايا: لولبي (غير منتظم)</text>
        <text x="106" y="132" fill="#fecdd3" font-size="10.5">4. التجويف: انشطار الطبقة الوسطى</text>
        <rect x="24" y="152" width="164" height="28" rx="8" fill="#881337"/><text x="106" y="170" fill="#fff" font-size="10">رخويات · ديدان حلقية · مفصليات</text>

        <rect x="216" y="10" width="196" height="186" rx="14" fill="#0d2538" stroke="#38bdf8"/>
        <text x="314" y="30" fill="#7dd3fc" font-size="12.5">ثانوية الفم (Deuterostomes)</text>
        <text x="314" y="54" fill="#e0f2fe" font-size="10.5">1. فتحة البلاستيولا ← الشرج أولاً</text>
        <text x="314" y="80" fill="#bae6fd" font-size="10.5">2. نزع خلية ← تنمو لجنين كامل ✓</text>
        <text x="314" y="106" fill="#e0f2fe" font-size="10.5">3. طور 8 خلايا: منتظم فوق بعض</text>
        <text x="314" y="132" fill="#bae6fd" font-size="10.5">4. التجويف: جيوب الطبقة الوسطى</text>
        <rect x="232" y="152" width="164" height="28" rx="8" fill="#0369a1"/><text x="314" y="170" fill="#fff" font-size="10">شوكيات الجلد · الحبليات (الحصان)</text>
      </svg>`
    },
    nematocystFig: {
      ref: "الشكل ٦-٢٠ و ٦-٢١ · ص 167 – 168",
      title: "آلية انطلاق الكيس الخيطي اللاسع والتجويف المعوي الوعائي",
      desc: "ينطلق الكيس الخيطي كالرمح بضغط أسموزي 150 ضغطاً جوياً في 1/1000 من الثانية عند ملامسة مجس التنبيه.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="8" y="10" width="234" height="180" rx="14" fill="#2c1220" stroke="#f43f5e"/>
        <text x="125" y="30" fill="#fda4af" font-size="12">الخلية اللاسعة قبل وبعد التنبيه</text>
        <!-- قبل -->
        <ellipse cx="66" cy="112" rx="28" ry="42" fill="#881337" stroke="#fb7185" stroke-width="2"/>
        <path d="M56 126 Q66 118 76 126 Q66 106 56 114 Q66 96 76 104" fill="none" stroke="#fde047" stroke-width="2.5"/>
        <polygon points="88,70 96,56 96,74" fill="#fbbf24"/>
        <text x="66" y="172" fill="#fecdd3" font-size="10">كيس ملتف + مجس تنبيه</text>
        <!-- بعد -->
        <ellipse cx="174" cy="118" rx="26" ry="36" fill="#9f1239" stroke="#fb7185" stroke-width="2"/>
        <path d="M174 82 L174 52 Q188 42 222 50" fill="none" stroke="#fde047" stroke-width="3.2"/>
        <path d="M166 72 L158 66 M182 72 L190 66" stroke="#fde047" stroke-width="2.5"/>
        <text x="174" y="172" fill="#fde047" font-size="10">انطلاق (150 atm · 1/1000 ث)</text>

        <rect x="252" y="10" width="160" height="180" rx="14" fill="#082e24" stroke="#10b981"/>
        <text x="332" y="30" fill="#6ee7b7" font-size="11.5">التجويف المعوي الوعائي</text>
        <path d="M302 68 L302 152 Q332 168 362 152 L362 68" fill="#064e3b" stroke="#34d399" stroke-width="6"/>
        <path d="M302 68 L280 46 M318 68 L314 42 M346 68 L350 42 M362 68 L384 46" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/>
        <text x="332" y="84" fill="#fef3c7" font-size="10">فم / شرج (فتحة واحدة)</text>
        <text x="332" y="124" fill="#a7f3d0" font-size="10">هضم بالإنزيمات</text>
        <text x="332" y="178" fill="#6ee7b7" font-size="9.5">طبقتا خلايا + شبكة عصبية</text>
      </svg>`
    },
    jellyCycle: {
      ref: "الشكل ٦-٢٢ · ص 169",
      title: "دورة حياة قنديل البحر (تبادل الطور الميدوزي والبوليبي)",
      desc: "الميدوزي (ذكر وأنثى) يتكاثر جنسياً بتكوين زيجوت ويرقة حرة السباحة تلتصق لتصبح بوليبي يتكاثر لاجنسياً بالتبرعم.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <ellipse cx="210" cy="102" rx="148" ry="68" fill="none" stroke="#22d3ee" stroke-width="2.5" stroke-dasharray="6 4"/>
        <rect x="115" y="12" width="190" height="36" rx="10" fill="#0e7490" stroke="#67e8f9"/>
        <text x="210" y="29" fill="#fff" font-size="11">1. الطور الميدوزي (ذكر وأنثى)</text>
        <text x="210" y="42" fill="#cffafe" font-size="9.5">إخصاب خارجي في الماء ← زيجوت</text>

        <rect x="282" y="82" width="128" height="42" rx="10" fill="#065f46" stroke="#34d399"/>
        <text x="346" y="100" fill="#fff" font-size="11">2. يرقة حرة السباحة</text>
        <text x="346" y="115" fill="#a7f3d0" font-size="9.5">تسبح ثم تلتصق بسطح</text>

        <rect x="122" y="150" width="176" height="38" rx="10" fill="#047857" stroke="#6ee7b7"/>
        <text x="210" y="167" fill="#fff" font-size="11">3. الطور البوليبي الجالس</text>
        <text x="210" y="181" fill="#d1fae5" font-size="9.5">يتكاثر لاجنسياً بالتبرعم</text>

        <rect x="10" y="82" width="128" height="42" rx="10" fill="#1d4ed8" stroke="#93c5fd"/>
        <text x="74" y="100" fill="#fff" font-size="11">4. انفصال ميدوزات</text>
        <text x="74" y="115" fill="#dbeafe" font-size="9.5">تنمو لقناديل بالغة</text>
      </svg>`
    },
    graftExpFig: {
      ref: "أسئلة المستندات · ص 178",
      title: "تجارب زراعة أنسجة الجاسترولا المبكرة",
      desc: "نقل قطاع من المنطقة العليا يسبب تضاعف الرأس، ومن الوسطى تضاعف البطن، ومن السفلية تضاعف الذيل.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <text x="210" y="20" fill="#6ee7b7" font-size="12.5">نتائج زراعة أنسجة الجنين المبكر في جاسترولا مملوءة بسائل</text>
        <rect x="14" y="34" width="392" height="44" rx="10" fill="#0d2a3d" stroke="#38bdf8"/>
        <text x="320" y="60" fill="#7dd3fc" font-size="11.5">قطاع من المنطقة العليا</text>
        <text x="210" y="60" fill="#34d399" font-size="15">← زراعة ←</text>
        <text x="95" y="60" fill="#fff" font-size="12">تضاعف الرأس</text>

        <rect x="14" y="88" width="392" height="44" rx="10" fill="#2c1d0d" stroke="#f59e0b"/>
        <text x="320" y="114" fill="#fcd34d" font-size="11.5">قطاع من المنطقة الوسطى</text>
        <text x="210" y="114" fill="#34d399" font-size="15">← زراعة ←</text>
        <text x="95" y="114" fill="#fff" font-size="12">تضاعف البطن</text>

        <rect x="14" y="142" width="392" height="44" rx="10" fill="#2e1638" stroke="#a855f7"/>
        <text x="320" y="168" fill="#d8b4fe" font-size="11.5">قطاع من المنطقة السفلية</text>
        <text x="210" y="168" fill="#34d399" font-size="15">← زراعة ←</text>
        <text x="95" y="168" fill="#fff" font-size="12">تضاعف الذيل ✓</text>
      </svg>`
    },
    spongeBiotech: {
      ref: "الشكل ٦-١٨ (ص 166) والمقالي (ص 179)",
      title: "الكنوز الطبية والتقنية للإسفنجيات والمرجان",
      desc: "ديسكوديرمولايد يوقف انقسام الخلايا السرطانية، وهيدروكسي أباتيت يبني عظام الفك، والشويكات الزجاجية تلهم ألياف الاتصالات.",
      svg: `<svg viewBox="0 0 420 198" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="10" y="14" width="126" height="170" rx="13" fill="#2e1222" stroke="#f43f5e"/>
        <text x="73" y="42" fill="#fda4af" font-size="12">ديسكوديرمولايد</text>
        <text x="73" y="64" fill="#ffe4e6" font-size="10">(إسفنج المياه العميقة)</text>
        <text x="73" y="96" fill="#fff" font-size="10.5">يحطم نواة الخلية</text>
        <text x="73" y="116" fill="#fecdd3" font-size="10.5">السرطانية ويعيد تنظيم</text>
        <text x="73" y="136" fill="#fda4af" font-size="10.5">الأنيبيبات الدقيقة</text>
        <text x="73" y="166" fill="#fbbf24" font-size="10">يوقف الانقسام ✓</text>

        <rect x="147" y="14" width="126" height="170" rx="13" fill="#0d2a3d" stroke="#38bdf8"/>
        <text x="210" y="42" fill="#7dd3fc" font-size="12">الشويكات الزجاجية</text>
        <text x="210" y="64" fill="#e0f2fe" font-size="10">(سؤال مقالي ص 179)</text>
        <text x="210" y="96" fill="#fff" font-size="10.5">موصلة للضوء</text>
        <text x="210" y="116" fill="#bae6fd" font-size="10.5">وخفيفة الوزن</text>
        <text x="210" y="136" fill="#7dd3fc" font-size="10.5">ولا تتحلل تحت الماء</text>
        <text x="210" y="166" fill="#6ee7b7" font-size="10">ألياف بصرية بحرية ✓</text>

        <rect x="284" y="14" width="126" height="170" rx="13" fill="#083024" stroke="#10b981"/>
        <text x="347" y="42" fill="#6ee7b7" font-size="12">هيدروكسي أباتيت</text>
        <text x="347" y="64" fill="#d1fae5" font-size="10">(المرجان المتكلس)</text>
        <text x="347" y="96" fill="#fff" font-size="10.5">فوسفات الكالسيوم</text>
        <text x="347" y="116" fill="#a7f3d0" font-size="10.5">يطابق عظم الإنسان</text>
        <text x="347" y="136" fill="#6ee7b7" font-size="10.5">لزراعة عظام الفك</text>
        <text x="347" y="166" fill="#fde68a" font-size="10">والوجه والأطراف ✓</text>
      </svg>`
    }
  };

  /* ==================== ثالثاً: 4 مختبرات تفاعلية مخصصة للفصل السادس ==================== */
  function mountCh6Lesson1Lab(el) {
    el.innerHTML = `
      <div class="blab-controls">
        <button type="button" class="blab-btn active" data-t="layers">مختبر مصير الطبقات الجنينية الـ 3</button>
        <button type="button" class="blab-btn" data-t="math">حاسبة الكتلة والطول (س6 ص 153)</button>
      </div>
      <div id="c6l1Body"></div>
    `;
    const body = el.querySelector("#c6l1Body");

    function renderLayers() {
      const organs = [
        { name: "الدماغ والأعصاب والجلد", ans: "الطبقة الخارجية", why: "صحيح! الطبقة الخارجية (Ectoderm) تتخصص لتكوين الجلد والأنسجة العصبية." },
        { name: "عضلات الساق وجهاز الدوران والإخراج", ans: "الطبقة الوسطى", why: "أحسنت! الطبقة الوسطى (Mesoderm) تكوّن العضلات والدوران والإخراج وأحياناً التنفس." },
        { name: "المعدة وبطانة الأمعاء وأعضاء الهضم", ans: "الطبقة الداخلية", why: "ممتاز! الطبقة الداخلية (Endoderm) تكوّن أعضاء الهضم وبطانة القناة الهضمية." }
      ];
      const opts = ["الطبقة الخارجية", "الطبقة الوسطى", "الطبقة الداخلية"];
      let i = 0, score = 0, locked = false;

      function draw() {
        const cur = organs[i];
        body.innerHTML = `
          <div class="blab-box">
            <div style="font-size:15px;font-weight:800;color:#10b981;margin-bottom:8px;">🧬 ما الطبقة الجنينية التي تنمو لتكوّن: «${cur.name}»؟ (${i + 1}/${organs.length})</div>
            <div class="blab-controls">${opts.map(o => `<button type="button" class="blab-btn" data-o="${o}">${o}</button>`).join("")}</div>
            <div class="blab-note" id="c6l1Note">اختر الطبقة الصحيحة بناءً على الشكل ٦-٦ (ص 153).</div>
          </div>
        `;
        body.querySelectorAll("[data-o]").forEach(b => {
          b.onclick = () => {
            if (locked) return;
            locked = true;
            const ok = b.dataset.o === cur.ans;
            if (ok) score++;
            b.classList.add("active");
            body.querySelector("#c6l1Note").innerHTML = `
              <strong>${ok ? "✅ إجابة صحيحة!" : `❌ الصحيح هو «${cur.ans}»:`}</strong> ${cur.why}
              <div style="margin-top:10px;"><button type="button" class="blab-btn active" id="c6l1Nxt">${i + 1 < organs.length ? "التالي ←" : `إعادة (نتيجتك ${score}/${organs.length}) ↺`}</button></div>
            `;
            body.querySelector("#c6l1Nxt").onclick = () => {
              locked = false;
              if (i + 1 < organs.length) i++; else { i = 0; score = 0; }
              draw();
            };
          };
        });
      }
      draw();
    }

    function renderMath() {
      body.innerHTML = `
        <div class="blab-slider-row">
          <label><span>عدد مرات تضاعف كتلة الحيوان (الكتلة الأصلية 2.5 kg، الطول 30 cm)</span><strong id="m6Dbl">1 تضاعف (5 kg)</strong></label>
          <input type="range" class="blab-slider" id="m6Sl" min="0" max="4" value="1">
        </div>
        <div class="blab-metrics">
          <div class="blab-metric"><span>الكتلة الجديدة</span><strong id="m6Mass">5.0 kg</strong></div>
          <div class="blab-metric"><span>معامل الطول (1.26ⁿ)</span><strong id="m6Fac">1.26×</strong></div>
          <div class="blab-metric"><span>الطول الجديد</span><strong id="m6Len">37.8 cm</strong></div>
        </div>
        <div class="blab-note" id="m6Note"></div>
      `;
      const update = (n) => {
        const k = Number(n);
        const mass = 2.5 * Math.pow(2, k);
        const fac = Math.pow(1.26, k);
        const len = 30 * fac;
        body.querySelector("#m6Dbl").textContent = `${k} تضاعف (${mass} kg)`;
        body.querySelector("#m6Mass").textContent = `${mass.toFixed(1)} kg`;
        body.querySelector("#m6Fac").textContent = `${fac.toFixed(2)}×`;
        body.querySelector("#m6Len").textContent = `${len.toFixed(1)} cm`;
        body.querySelector("#m6Note").innerHTML = k === 1
          ? "<strong>حل سؤال الرياضيات في الأحياء (س6 ص 153):</strong> عند تضاعف الكتلة من 2.5 kg إلى 5 kg نضرب الطول في 1.26 ← <strong>30 × 1.26 = 37.8 cm</strong>."
          : `بعد ${k} تضاعف للكتلة تصبح الكتلة ${mass} kg ويصبح الطول ${len.toFixed(1)} cm لأن الكتلة ترتبط بالحجم (المكعب) بينما الطول بُعد واحد (الجذر التكعيبي لـ 2 ≈ 1.26).`;
      };
      body.querySelector("#m6Sl").addEventListener("input", (e) => update(e.target.value));
      update(1);
    }

    el.querySelectorAll("[data-t]").forEach(btn => {
      btn.onclick = () => {
        el.querySelectorAll("[data-t]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        if (btn.dataset.t === "layers") renderLayers();
        else renderMath();
      };
    });
    renderLayers();
  }

  function mountCh6Lesson2Lab(el) {
    const animals = [
      { name: "الإسفنج", sym: "عديم التناظر", cav: "لا توجد أنسجة ولا تجويف", mouth: "لا ينطبق", seg: "غير مقسم", fact: "أبسط شعب المملكة الحيوانية ولا تكوّن أجنته الطبقتين الوسطى والداخلية." },
      { name: "قنديل البحر (اللاسعات)", sym: "تناظر شعاعي", cav: "تجويف معوي وعائي (طبقتان)", mouth: "فتحة واحدة (فم/شرج)", seg: "غير مقسم", fact: "يرصد الفرائس القادمة من جميع الاتجاهات بفضل التناظر الشعاعي." },
      { name: "دودة البلاناريا (المفلطحة)", sym: "تناظر جانبي", cav: "عديمة التجويف الجسمي (جسم مصمت)", mouth: "فتحة واحدة", seg: "غير مقسم", fact: "لعدم وجود سائل أو جهاز دوران تنتشر المواد والفضلات من خلية لأخرى." },
      { name: "الديدان الأسطوانية والدوارات", sym: "تناظر جانبي", cav: "كاذبة التجويف الجسمي", mouth: "قناة أنبوبية", seg: "غير مقسم", fact: "يتكون التجويف السائل بين الطبقة الوسطى والداخلية ومبطن جزئياً بالوسطى." },
      { name: "دودة الأرض والعقرب (حلقية ومفصليات)", sym: "تناظر جانبي", cav: "حقيقية التجويف الجسمي", mouth: "بدائية الفم (الفم أولاً)", seg: "مقسم الجسم ✓", fact: "تشترك الديدان الحلقية والمفصليات في التجويف الحقيقي وبدائية الفم والتقسيم." },
      { name: "نجم البحر (شوكيات الجلد)", sym: "شعاعي عند البلوغ (جانبي باليرقة)", cav: "حقيقية التجويف الجسمي", mouth: "ثانوية الفم (الشرج أولاً)", seg: "غير مقسم", fact: "رغم مظهره الشعاعي إلا أن نموه الجنيني «ثانوي الفم» كالحبليات!" },
      { name: "الطائر الطنان والحصان (الحبليات)", sym: "تناظر جانبي + تميز الرأس", cav: "حقيقية التجويف الجسمي", mouth: "ثانوية الفم (الشرج أولاً)", seg: "مقسم الجسم ✓", fact: "في ثانوية الفم تنمو الخلية المفصولة مبكراً لجنين كامل وتنتظم الخلايا الثماني فوق بعضها." }
    ];
    let idx = 4;
    function draw() {
      const a = animals[idx];
      el.innerHTML = `
        <div class="blab-controls">
          ${animals.map((an, i) => `<button type="button" class="blab-btn ${i === idx ? "active" : ""}" data-a="${i}">${an.name}</button>`).join("")}
        </div>
        <div class="blab-metrics">
          <div class="blab-metric"><span>نوع التناظر</span><strong style="font-size:14px;">${a.sym}</strong></div>
          <div class="blab-metric"><span>التجويف الجسمي</span><strong style="font-size:13.5px;">${a.cav}</strong></div>
          <div class="blab-metric"><span>التكوين الجنيني</span><strong style="font-size:14px;">${a.mouth}</strong></div>
          <div class="blab-metric"><span>التقسيم</span><strong style="font-size:14px;">${a.seg}</strong></div>
        </div>
        <div class="blab-note"><strong>تحليل مخطط العلاقات التركيبية (ص 155):</strong> ${a.fact}</div>
      `;
      el.querySelectorAll("[data-a]").forEach(b => { b.onclick = () => { idx = Number(b.dataset.a); draw(); }; });
    }
    draw();
  }

  function mountCh6Lesson3Lab(el) {
    el.innerHTML = `
      <div class="blab-controls">
        <button type="button" class="blab-btn active" data-t="filter">حاسبة ترشيح الإسفنج (ص 163 و 178)</button>
        <button type="button" class="blab-btn" data-t="cnid">نسب طوائف اللاسعات (س6 ص 171)</button>
        <button type="button" class="blab-btn" data-t="reef">بيانات استنزاف الشعاب (ص 170)</button>
      </div>
      <div id="c6l3Body"></div>
    `;
    const body = el.querySelector("#c6l3Body");

    function renderFilter() {
      body.innerHTML = `
        <div class="blab-slider-row">
          <label><span>معدل ترشيح الإسفنج (لتر في الدقيقة)</span><strong id="sfRate">0.5 لتر/دقيقة</strong></label>
          <input type="range" class="blab-slider" id="sfSl" min="0.1" max="2" step="0.1" value="0.5">
        </div>
        <div class="blab-metrics">
          <div class="blab-metric"><span>في ساعة واحدة (60 د)</span><strong id="sfHr">30 لتراً</strong></div>
          <div class="blab-metric"><span>في 12 ساعة</span><strong id="sf12">360 لتراً</strong></div>
          <div class="blab-metric"><span>في يوم كامل (24 ساعة)</span><strong id="sf24">720 لتراً</strong></div>
        </div>
        <div class="blab-note"><strong>معلومة الكتاب (ص 163 و س31 ص 178):</strong> إسفنج صغير طوله 10 سم وحده يرشح نحو <strong>100 لتر يومياً</strong> بفضل حركة أسواط الخلايا المطوقة! حرّك المؤشر لتطبيق أي معدل على س31 (في ساعة = المعدل × 60، وفي 12 ساعة = المعدل × 720).</div>
      `;
      const update = (r) => {
        const rate = Number(r);
        body.querySelector("#sfRate").textContent = `${rate.toFixed(1)} لتر/دقيقة`;
        body.querySelector("#sfHr").textContent = `${(rate * 60).toFixed(0)} لتراً`;
        body.querySelector("#sf12").textContent = `${(rate * 720).toFixed(0)} لتراً`;
        body.querySelector("#sf24").textContent = `${(rate * 1440).toFixed(0)} لتراً`;
      };
      body.querySelector("#sfSl").addEventListener("input", (e) => update(e.target.value));
      update(0.5);
    }

    function renderCnidMath() {
      body.innerHTML = `
        <div class="blab-metrics" style="margin-top:0;">
          <div class="blab-metric"><span>شقائق النعمان والمرجان</span><strong>62% (6,200)</strong></div>
          <div class="blab-metric"><span>الهيدرات (الهيدروزوا)</span><strong>27% (2,700)</strong></div>
          <div class="blab-metric"><span>أنواع أخرى</span><strong>9% (900)</strong></div>
          <div class="blab-metric"><span>قناديل البحر</span><strong>2% (200)</strong></div>
        </div>
        <div class="blab-note"><strong>حل سؤال الرياضيات في الأحياء (س6 ص 171):</strong> مجموع أنواع اللاسعات = 6200 + 2700 + 900 + 200 = <strong>10,000 نوع</strong>؛ وتمثل طائفة الزهريات (شقائق النعمان والمرجان) النسبة الأكبر (62%).</div>
      `;
    }

    function renderReef() {
      const reefs = [
        { name: "جامايكا (الأعلى استنزافاً)", pct: 79, col: "#ef4444" },
        { name: "بنما الغربية", pct: 75, col: "#f97316" },
        { name: "جزر العذراء الأمريكية", pct: 65, col: "#f59e0b" },
        { name: "شمال وجنوب البحر الأحمر", pct: 51, col: "#eab308" },
        { name: "الحيد المرجاني الكبير الداخلي (أستراليا)", pct: 38, col: "#22c55e" },
        { name: "الحيد المرجاني الكبير الخارجي (الأقل)", pct: 30, col: "#10b981" }
      ];
      body.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">
          ${reefs.map(r => `
            <div style="display:flex;align-items:center;gap:10px;font-size:13.5px;">
              <span style="min-width:195px;font-weight:700;">${r.name}</span>
              <div style="flex:1;height:12px;background:rgba(255,255,255,0.08);border-radius:99px;overflow:hidden;">
                <div style="width:${r.pct}%;height:100%;background:${r.col};border-radius:99px;"></div>
              </div>
              <strong style="min-width:38px;color:${r.col};">${r.pct}%</strong>
            </div>
          `).join("")}
        </div>
        <div class="blab-note"><strong>تحليل بيانات مختبر ٦-١ (ص 170):</strong> أعلى استنزاف وتبييض في <strong>جامايكا (~80%)</strong> وأقل استنزاف في <strong>الحيد المرجاني الكبير الخارجي بأستراليا (~30%)</strong>؛ وتتعافى الشعاب عندما تعود علاقة التقايض مع طلائعيات الزوكزانثللي.</div>
      `;
    }

    el.querySelectorAll("[data-t]").forEach(btn => {
      btn.onclick = () => {
        el.querySelectorAll("[data-t]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        if (btn.dataset.t === "filter") renderFilter();
        else if (btn.dataset.t === "cnid") renderCnidMath();
        else renderReef();
      };
    });
    renderFilter();
  }

  function mountCh6RevLab(el) {
    const zones = {
      top: { label: "قطاع من المنطقة العليا للجنين", result: "تضاعف الرأس", explain: "نقل النسيج الجنيني من المنطقة العليا إلى سائل الجاسترولا أدى إلى نمو رأس إضافي في مقدمة الحيوان (إجابة س34 ص 178)." },
      mid: { label: "قطاع من المنطقة الوسطى للجنين", result: "تضاعف البطن", explain: "نقل نسيج المنطقة الوسطى أدى إلى نمو وتضاعف تراكيب منطقة البطن في الحيوان النامي." },
      bot: { label: "قطاع من المنطقة السفلية (نمو الذيل)", result: "تضاعف الذيل", explain: "نقل القطاع المسؤول عن الذيل إلى سائل الجاسترولا أدى إلى نمو ذيل ثانٍ إضافي (إجابة س35 و س36 ص 178)." }
    };
    let z = "top";
    function draw() {
      const cur = zones[z];
      el.innerHTML = `
        <div class="blab-controls">
          ${Object.entries(zones).map(([k, v]) => `<button type="button" class="blab-btn ${k === z ? "active" : ""}" data-z="${k}">🔬 ${v.label}</button>`).join("")}
        </div>
        <div class="blab-metrics">
          <div class="blab-metric"><span>المصدر الجنيني</span><strong style="font-size:14px;">${cur.label}</strong></div>
          <div class="blab-metric"><span>النتيجة في الحيوان النامي</span><strong style="color:#f59e0b;">${cur.result}</strong></div>
        </div>
        <div class="blab-note"><strong>تحليل أسئلة المستندات (ص 178):</strong> ${cur.explain}</div>
      `;
      el.querySelectorAll("[data-z]").forEach(b => { b.onclick = () => { z = b.dataset.z; draw(); }; });
    }
    draw();
  }

  /* ==================== رابعاً: الربط التلقائي مع دروس الفصل السادس ==================== */
  const CH6_CONFIG = {
    "6-1": {
      figures: ["embryoStages", "skeletonAndRepro"],
      simTitle: "مختبر مصير الطبقات الجنينية الثلاث + حاسبة الكتلة والطول (ص 153)",
      simDesc: "اختبر معرفتك بمصير الطبقات الجنينية (الخارجية والوسطى والداخلية)، ثم احسب طول الحيوان عند تضاعف كتلته.",
      mountSim: mountCh6Lesson1Lab
    },
    "6-2": {
      figures: ["animalCladogram", "protoVsDeutero"],
      simTitle: "مستكشف مستويات بناء جسم الحيوان التفاعلي (الشكل ٦-٨)",
      simDesc: "اختر أي حيوان من الشعب الرئيسية لتفحص تناظره وتجويفه الجسمي ونمط تكوينه الجنيني وتقسيمه.",
      mountSim: mountCh6Lesson2Lab
    },
    "6-3": {
      figures: ["nematocystFig", "jellyCycle"],
      simTitle: "حاسبة ترشيح الإسفنج + نسب اللاسعات (ص 171) + استنزاف الشعاب (ص 170)",
      simDesc: "احسب كمية الماء المرشّح في الإسفنج، واستعرض نسب طوائف اللاسعات وبيانات تبييض الشعاب المرجانية عالمياً.",
      mountSim: mountCh6Lesson3Lab
    },
    "6-rev": {
      figures: ["graftExpFig", "spongeBiotech"],
      simTitle: "مختبر زراعة أنسجة الجاسترولا التفاعلي (أسئلة المستندات ص 178)",
      simDesc: "اختر المنطقة الجنينية المزروعة داخل سائل الجاسترولا وشاهد العضو المتضاعف الناتج في البرمائي.",
      mountSim: mountCh6RevLab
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

  function syncCh6Studio() {
    const mount3d = document.getElementById("viewer3dMount");
    if (!mount3d) return;
    const m = (window.location.hash || "").match(/lesson\/[^/]+\/([^/?#]+)/i);
    const lessonId = m ? decodeURIComponent(m[1]) : null;
    const cfg = CH6_CONFIG[lessonId];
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

    const figs = cfg.figures.map(k => CH6_FIGURES[k]).filter(Boolean);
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
    requestAnimationFrame(() => { pending = false; syncCh6Studio(); });
  };
  const start = () => {
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    window.addEventListener("hashchange", schedule);
    schedule();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();