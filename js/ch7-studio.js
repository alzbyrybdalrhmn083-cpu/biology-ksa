/**
 * حزمة استوديو الفصل السابع (الديدان والرخويات)
 * - تضيف 4 مجسمات 3D جديدة (البلاناريا المفلطحة، الدودة الأسطوانية، الحبار/الرخويات، دودة الأرض الحلقية)
 * - تضيف 10 أشكال علمية معتمدة من الكتاب + 5 مختبرات تفاعلية مخصصة لدروس 7-1 إلى 7-rev
 */
(() => {
  /* ==================== أولاً: 4 مجسمات 3D جديدة للفصل السابع ==================== */
  function buildPlanariaModel(group) {
    // جسم البلاناريا المسطح الرقيق (الشكل 7-2 ص 183)
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 36, 22),
      new THREE.MeshPhongMaterial({
        color: 0xa16207, transparent: true, opacity: 0.34, shininess: 70,
        depthWrite: false, side: THREE.DoubleSide, emissive: 0x713f12, emissiveIntensity: 0.2
      })
    );
    body.scale.set(2.25, 0.22, 0.85);
    body.userData = { baseOpacity: 0.34, baseEmissive: 0.2, explodeVec: new THREE.Vector3(0, 0, 0) };
    group.add(body);

    // الأذينات الجانبية والبقع العينية في الرأس
    const headMeshes = [];
    [-0.65, 0.65].forEach(z => {
      const aur = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 0.55, 12),
        new THREE.MeshPhongMaterial({ color: 0xd97706, transparent: true, opacity: 0.82, emissive: 0x92400e, emissiveIntensity: 0.22 })
      );
      aur.position.set(1.65, 0, z);
      aur.rotation.x = z > 0 ? Math.PI / 2 : -Math.PI / 2;
      aur.userData = { baseOpacity: 0.82, baseEmissive: 0.22, explodeVec: new THREE.Vector3(0.65, 0, z * 0.6) };
      group.add(aur);
      headMeshes.push(aur);
    });
    [-0.24, 0.24].forEach(z => {
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 14, 12),
        new THREE.MeshPhongMaterial({ color: 0x0f172a, transparent: true, opacity: 0.98, emissive: 0x38bdf8, emissiveIntensity: 0.3 })
      );
      eye.position.set(1.92, 0.14, z);
      eye.userData = { baseOpacity: 0.98, baseEmissive: 0.3, explodeVec: new THREE.Vector3(0.75, 0.45, z * 0.4) };
      group.add(eye);
      headMeshes.push(eye);
    });

    // البلعوم العضلي الممتد والتجويف الهضمي المتفرع
    const pharynx = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.16, 1.05, 16),
      new THREE.MeshPhongMaterial({ color: 0xfacc15, transparent: true, opacity: 0.96, emissive: 0xca8a04, emissiveIntensity: 0.32 })
    );
    pharynx.position.set(0.05, -0.52, 0);
    pharynx.rotation.z = 0.25;
    pharynx.userData = { baseOpacity: 0.96, baseEmissive: 0.32, explodeVec: new THREE.Vector3(0, -0.95, 0) };
    group.add(pharynx);

    const gutMeshes = [pharynx];
    const mainGut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 3.2, 12),
      new THREE.MeshPhongMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.88, emissive: 0xb45309, emissiveIntensity: 0.25 })
    );
    mainGut.rotation.z = Math.PI / 2;
    mainGut.userData = { baseOpacity: 0.88, baseEmissive: 0.25, explodeVec: new THREE.Vector3(0, 0.35, 0) };
    group.add(mainGut);
    gutMeshes.push(mainGut);

    // الجهاز العصبي السلمي (حبلان + عقد عصبية + درجات سلم)
    const nerveMeshes = [];
    const ganglia = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 16, 14),
      new THREE.MeshPhongMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.96, emissive: 0x0284c7, emissiveIntensity: 0.38 })
    );
    ganglia.scale.set(0.9, 0.65, 1.8);
    ganglia.position.set(1.55, 0.05, 0);
    ganglia.userData = { baseOpacity: 0.96, baseEmissive: 0.38, explodeVec: new THREE.Vector3(0.55, 0.75, 0) };
    group.add(ganglia);
    nerveMeshes.push(ganglia);

    [-0.36, 0.36].forEach(z => {
      const cord = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.042, 3.4, 10),
        new THREE.MeshPhongMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.94, emissive: 0x0284c7, emissiveIntensity: 0.32 })
      );
      cord.rotation.z = Math.PI / 2;
      cord.position.set(-0.15, 0.04, z);
      cord.userData = { baseOpacity: 0.94, baseEmissive: 0.32, explodeVec: new THREE.Vector3(0, 0.75, z * 0.45) };
      group.add(cord);
      nerveMeshes.push(cord);
    });
    for (let x = -1.4; x <= 1.2; x += 0.52) {
      const rung = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8),
        new THREE.MeshPhongMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.9, emissive: 0x0284c7, emissiveIntensity: 0.25 })
      );
      rung.rotation.x = Math.PI / 2;
      rung.position.set(x, 0.04, 0);
      rung.userData = { baseOpacity: 0.9, baseEmissive: 0.25, explodeVec: new THREE.Vector3(0, 0.75, 0) };
      group.add(rung);
      nerveMeshes.push(rung);
    }

    // الخلايا اللهبية الإخراجية على الجانبين
    const flameMeshes = [];
    for (let i = 0; i < 8; i++) {
      const x = -1.25 + (i % 4) * 0.85;
      const z = i < 4 ? 0.62 : -0.62;
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 12, 10),
        new THREE.MeshPhongMaterial({ color: 0x10b981, transparent: true, opacity: 0.96, emissive: 0x059669, emissiveIntensity: 0.42 })
      );
      fl.position.set(x, 0.02, z);
      fl.userData = { baseOpacity: 0.96, baseEmissive: 0.42, explodeVec: new THREE.Vector3(0, -0.35, z * 1.15) };
      group.add(fl);
      flameMeshes.push(fl);
    }

    return [
      { key: "head", label: "الرأس والأذينات والبقع العينية", desc: "تجمع الخلايا الحساسة للضوء يكوّن البقع العينية، والأذينات الجانبية تعمل مستقبلات كيميائية لتحديد الغذاء.", meshes: [body, ...headMeshes] },
      { key: "pharynx", label: "البلعوم العضلي والتجويف الهضمي", desc: "يمتد البلعوم خارج الفم لإفراز إنزيمات هاضمة؛ وليس للديدان المفلطحة شرج فتطرح الفضلات عبر الفم.", meshes: gutMeshes },
      { key: "nerves", label: "العقد والحبال العصبية السلمية", desc: "حبلان عصبيان طوليان متصلان بدرجات مستعرضة ينتهيان بعقد عصبية أمامية لتنظيم الاستجابة للمثيرات.", meshes: nerveMeshes },
      { key: "flame", label: "الخلايا اللهبية (الإخراج والاتزان)", desc: "وحدات إخراجية ذات أهداب تتحرك كاللهب لتوجيه الماء والفضلات للثقوب الجانبية وحفظ الاتزان الداخلي.", meshes: flameMeshes }
    ];
  }

  function buildRoundwormModel(group) {
    // جسم أسطواني مدبب الطرفين غير مقسم مع مقطع مفتوح (الشكل 7-7 و 7-14)
    const pts = [];
    for (let i = 0; i <= 36; i++) {
      const t = i / 36;
      const x = (t - 0.5) * 4.4;
      const y = Math.sin(t * Math.PI * 2.2) * 0.42;
      pts.push(new THREE.Vector3(x, y, 0));
    }
    const curve = new THREE.CatmullRomCurve3(pts);

    const cuticle = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 64, 0.46, 20, false),
      new THREE.MeshPhongMaterial({
        color: 0x38bdf8, transparent: true, opacity: 0.28, depthWrite: false,
        side: THREE.DoubleSide, emissive: 0x0284c7, emissiveIntensity: 0.2
      })
    );
    cuticle.userData = { baseOpacity: 0.28, baseEmissive: 0.2, explodeVec: new THREE.Vector3(0, 0.75, 0) };
    group.add(cuticle);

    // العضلات الطولية (التي تسبب الحركة المنجلية)
    const muscleMeshes = [];
    [0.34, -0.34].forEach((oz, idx) => {
      const mPts = pts.map(p => new THREE.Vector3(p.x, p.y + (idx === 0 ? 0.22 : -0.22), oz * 0.55));
      const mTube = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mPts), 54, 0.085, 10, false),
        new THREE.MeshPhongMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.94, emissive: 0xe11d48, emissiveIntensity: 0.3 })
      );
      mTube.userData = { baseOpacity: 0.94, baseEmissive: 0.3, explodeVec: new THREE.Vector3(0, idx === 0 ? 0.65 : -0.65, oz) };
      group.add(mTube);
      muscleMeshes.push(mTube);
    });

    // سائل التجويف الجسمي الكاذب (الهيكل الدعامي المائي)
    const hydro = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 56, 0.34, 16, false),
      new THREE.MeshPhongMaterial({
        color: 0x10b981, transparent: true, opacity: 0.26, depthWrite: false,
        emissive: 0x059669, emissiveIntensity: 0.25
      })
    );
    hydro.userData = { baseOpacity: 0.26, baseEmissive: 0.25, explodeVec: new THREE.Vector3(0, 0, 0.6) };
    group.add(hydro);

    // القناة الهضمية الأنبوبية ذات الاتجاه الواحد (فم ← شرج)
    const gut = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 60, 0.14, 14, false),
      new THREE.MeshPhongMaterial({ color: 0xfacc15, transparent: true, opacity: 0.96, emissive: 0xca8a04, emissiveIntensity: 0.34 })
    );
    gut.userData = { baseOpacity: 0.96, baseEmissive: 0.34, explodeVec: new THREE.Vector3(0, -0.65, 0) };
    group.add(gut);

    const mouth = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.42, 16),
      new THREE.MeshPhongMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.95, emissive: 0xd97706, emissiveIntensity: 0.3 })
    );
    mouth.rotation.z = -Math.PI / 2;
    mouth.position.set(2.38, pts[pts.length - 1].y, 0);
    mouth.userData = { baseOpacity: 0.95, baseEmissive: 0.3, explodeVec: new THREE.Vector3(0.7, 0, 0) };
    group.add(mouth);

    const anus = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.42, 16),
      new THREE.MeshPhongMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.95, emissive: 0xd97706, emissiveIntensity: 0.3 })
    );
    anus.rotation.z = Math.PI / 2;
    anus.position.set(-2.38, pts[0].y, 0);
    anus.userData = { baseOpacity: 0.95, baseEmissive: 0.3, explodeVec: new THREE.Vector3(-0.7, 0, 0) };
    group.add(anus);

    return [
      { key: "hydro", label: "التجويف الكاذب (الهيكل المائي)", desc: "سائل محصور داخل التجويف الجسمي الكاذب يمنح صلابة لتعمل العضلات الطولية في الاتجاه المعاكس.", meshes: [hydro, cuticle] },
      { key: "muscles", label: "العضلات الطولية (الحركة المنجلية)", desc: "تمتد على طول الجسم فقط؛ وتناوب انقباضها على الجانبين يُحدث الحركة المنجلية المتلوية المميزة للنيماتود.", meshes: muscleMeshes },
      { key: "gut", label: "القناة الهضمية (فم ← شرج)", desc: "أنبوب هضمي مكتمل يسير فيه الطعام باتجاه واحد من الفم وينتهي بفتحة الشرج (أعقد من الديدان المفلطحة).", meshes: [gut, mouth, anus] }
    ];
  }

  function buildSquidModel(group) {
    // العباءة المخروطية الشفافة للحبار (الشكل 7-13 ص 193)
    const mantle = new THREE.Mesh(
      new THREE.ConeGeometry(0.95, 2.55, 28, 1, true),
      new THREE.MeshPhongMaterial({
        color: 0xec4899, transparent: true, opacity: 0.32, shininess: 95,
        depthWrite: false, side: THREE.DoubleSide, emissive: 0xbe185d, emissiveIntensity: 0.24
      })
    );
    mantle.rotation.z = Math.PI / 2;
    mantle.position.set(-0.65, 0, 0);
    mantle.userData = { baseOpacity: 0.32, baseEmissive: 0.24, explodeVec: new THREE.Vector3(-0.65, 0.5, 0) };
    group.add(mantle);

    // الصدفة الداخلية المختزلة (Pen)
    const pen = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 0.06, 0.22),
      new THREE.MeshPhongMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.92, shininess: 120, emissive: 0x94a3b8, emissiveIntensity: 0.28 })
    );
    pen.position.set(-0.62, 0.56, 0);
    pen.userData = { baseOpacity: 0.92, baseEmissive: 0.28, explodeVec: new THREE.Vector3(-0.4, 1.15, 0) };
    group.add(pen);

    // السيفون (للدفع النفاث)
    const siphon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.24, 0.78, 16),
      new THREE.MeshPhongMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.96, emissive: 0x0284c7, emissiveIntensity: 0.36 })
    );
    siphon.rotation.z = Math.PI / 2 - 0.35;
    siphon.position.set(0.65, -0.56, 0);
    siphon.userData = { baseOpacity: 0.96, baseEmissive: 0.36, explodeVec: new THREE.Vector3(0.45, -1.05, 0) };
    group.add(siphon);

    // الخياشيم والقلب المغلق والجهاز الهضمي داخل العباءة
    const gillMeshes = [];
    [-0.36, 0.36].forEach(z => {
      const g = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.16, 1.25, 12),
        new THREE.MeshPhongMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.92, emissive: 0x0891b2, emissiveIntensity: 0.32 })
      );
      g.rotation.z = Math.PI / 2;
      g.position.set(-0.45, -0.15, z);
      g.userData = { baseOpacity: 0.92, baseEmissive: 0.32, explodeVec: new THREE.Vector3(-0.3, -0.25, z * 1.4) };
      group.add(g);
      gillMeshes.push(g);
    });

    const heart = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 18, 14),
      new THREE.MeshPhongMaterial({ color: 0xef4444, transparent: true, opacity: 0.96, emissive: 0xdc2626, emissiveIntensity: 0.38 })
    );
    heart.position.set(-0.45, 0.14, 0);
    heart.userData = { baseOpacity: 0.96, baseEmissive: 0.38, explodeVec: new THREE.Vector3(-0.2, 0.55, 0.5) };
    group.add(heart);

    const stomach = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 18, 14),
      new THREE.MeshPhongMaterial({ color: 0x10b981, transparent: true, opacity: 0.94, emissive: 0x059669, emissiveIntensity: 0.28 })
    );
    stomach.scale.set(1.45, 0.78, 0.78);
    stomach.position.set(-1.12, 0.05, 0);
    stomach.userData = { baseOpacity: 0.94, baseEmissive: 0.28, explodeVec: new THREE.Vector3(-0.95, 0.2, -0.4) };
    group.add(stomach);

    // الرأس والعينان المتطورتان والأذرع واللوامس (القدم المتحورة)
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 22, 18),
      new THREE.MeshPhongMaterial({ color: 0xf472b6, transparent: true, opacity: 0.92, emissive: 0xdb2777, emissiveIntensity: 0.22 })
    );
    head.position.set(0.86, 0.04, 0);
    head.userData = { baseOpacity: 0.92, baseEmissive: 0.22, explodeVec: new THREE.Vector3(0.55, 0, 0) };
    group.add(head);

    const armMeshes = [head];
    [-0.44, 0.44].forEach(z => {
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 16, 14),
        new THREE.MeshPhongMaterial({ color: 0xfef08a, transparent: true, opacity: 0.98, emissive: 0xeab308, emissiveIntensity: 0.36 })
      );
      eye.position.set(0.92, 0.14, z);
      eye.userData = { baseOpacity: 0.98, baseEmissive: 0.36, explodeVec: new THREE.Vector3(0.65, 0.35, z * 0.9) };
      group.add(eye);
      armMeshes.push(eye);
    });

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const len = i % 4 === 0 ? 2.15 : 1.55;
      const pts = [
        new THREE.Vector3(1.22, Math.cos(a) * 0.25, Math.sin(a) * 0.25),
        new THREE.Vector3(1.22 + len * 0.55, Math.cos(a) * 0.48, Math.sin(a) * 0.48),
        new THREE.Vector3(1.22 + len, Math.cos(a) * 0.35, Math.sin(a) * 0.35)
      ];
      const arm = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.062, 8, false),
        new THREE.MeshPhongMaterial({ color: 0xf9a8d4, transparent: true, opacity: 0.94, emissive: 0xbe185d, emissiveIntensity: 0.24 })
      );
      arm.userData = { baseOpacity: 0.94, baseEmissive: 0.24, explodeVec: new THREE.Vector3(0.95, Math.cos(a) * 0.5, Math.sin(a) * 0.5) };
      group.add(arm);
      armMeshes.push(arm);
    }

    return [
      { key: "mantle", label: "العباءة والصدفة الداخلية المختزلة", desc: "تحيط العباءة بالأعضاء الداخلية وتفرز كربونات الكالسيوم لتكوين الصدفة (داخلية مختزلة بالحبار، وخارجية بالحلزون والمحار).", meshes: [mantle, pen] },
      { key: "siphon", label: "السيفون (الدفع النفاث)", desc: "يضخ الحبار والأخطبوط الماء عبر السيفون للاندفاع سريعاً بعيداً عن المفترسات وتغيير اتجاه الحركة.", meshes: [siphon] },
      { key: "organs", label: "الخياشيم والدوران المغلق والهضم", desc: "خياشيم غنية بالدم لتبادل الغازات، وجهاز دوران «مغلق» يزود رأسيات القدم السريعة بالأكسجين والطاقة بكفاءة عالية.", meshes: [...gillMeshes, heart, stomach] },
      { key: "arms", label: "الرأس والعيون والأذرع (القدم المتحورة)", desc: "تحورت القدم العضلية لأذرع ولوامس بممصات للإمساك بالفريسة وتقطيعها بالطاحنة، وتملك عيوناً بقزحية وشبكية تشبه عين الإنسان.", meshes: armMeshes }
    ];
  }

  function buildEarthwormModel(group) {
    // حلقات جسم دودة الأرض الشفافة (الشكل 7-22 و 7-23 ص 201)
    const segMeshes = [];
    const setaeMeshes = [];
    const segCount = 15;
    for (let i = 0; i < segCount; i++) {
      const x = -2.2 + i * 0.31;
      const isClit = i >= 5 && i <= 7;
      const rad = isClit ? 0.54 : 0.44 - Math.abs(i - 7) * 0.012;
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(rad, rad, 0.27, 22),
        new THREE.MeshPhongMaterial({
          color: isClit ? 0xf59e0b : 0xf472b6,
          transparent: true,
          opacity: isClit ? 0.58 : 0.28,
          depthWrite: false,
          side: THREE.DoubleSide,
          emissive: isClit ? 0xd97706 : 0xbe185d,
          emissiveIntensity: 0.22
        })
      );
      seg.rotation.z = Math.PI / 2;
      seg.position.set(x, 0, 0);
      seg.userData = { baseOpacity: isClit ? 0.58 : 0.28, baseEmissive: 0.22, explodeVec: new THREE.Vector3((i - 7) * 0.16, 0, 0) };
      group.add(seg);
      if (!isClit) segMeshes.push(seg);

      // أشواك الهلب (Setae) أسفل كل حلقة
      if (i > 1 && i < segCount - 1) {
        [-0.22, 0.22].forEach(z => {
          const s = new THREE.Mesh(
            new THREE.ConeGeometry(0.032, 0.28, 6),
            new THREE.MeshPhongMaterial({ color: 0xfde047, transparent: true, opacity: 0.96, emissive: 0xeab308, emissiveIntensity: 0.35 })
          );
          s.rotation.z = Math.PI;
          s.position.set(x, -rad - 0.08, z);
          s.userData = { baseOpacity: 0.96, baseEmissive: 0.35, explodeVec: new THREE.Vector3((i - 7) * 0.16, -0.75, z * 0.8) };
          group.add(s);
          setaeMeshes.push(s);
        });
      }
    }

    // السرج (Clitellum)
    const clitellum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, 0.88, 24),
      new THREE.MeshPhongMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.52, depthWrite: false, emissive: 0xd97706, emissiveIntensity: 0.3 })
    );
    clitellum.rotation.z = Math.PI / 2;
    clitellum.position.set(-2.2 + 6 * 0.31, 0, 0);
    clitellum.userData = { baseOpacity: 0.52, baseEmissive: 0.3, explodeVec: new THREE.Vector3(0, 0.85, 0) };
    group.add(clitellum);

    // 5 قلوب (أقواس أبهرية) + الوعاءان الدمويان الظهري والبطني
    const heartMeshes = [];
    for (let h = 0; h < 5; h++) {
      const hx = -1.65 + h * 0.17;
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(0.28, 0.042, 10, 22),
        new THREE.MeshPhongMaterial({ color: 0xef4444, transparent: true, opacity: 0.98, emissive: 0xdc2626, emissiveIntensity: 0.45 })
      );
      arch.rotation.y = Math.PI / 2;
      arch.position.set(hx, 0.04, 0);
      arch.userData = { baseOpacity: 0.98, baseEmissive: 0.45, explodeVec: new THREE.Vector3(-0.35, 0.85, 0) };
      group.add(arch);
      heartMeshes.push(arch);
    }
    const dorsalVessel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 4.3, 12),
      new THREE.MeshPhongMaterial({ color: 0xef4444, transparent: true, opacity: 0.96, emissive: 0xdc2626, emissiveIntensity: 0.35 })
    );
    dorsalVessel.rotation.z = Math.PI / 2;
    dorsalVessel.position.set(0, 0.28, 0);
    dorsalVessel.userData = { baseOpacity: 0.96, baseEmissive: 0.35, explodeVec: new THREE.Vector3(0, 0.95, 0) };
    group.add(dorsalVessel);
    heartMeshes.push(dorsalVessel);

    // الحوصلة (تخزين) + القانصة (طحن) + الأمعاء
    const crop = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 18, 14),
      new THREE.MeshPhongMaterial({ color: 0x22c55e, transparent: true, opacity: 0.96, emissive: 0x15803d, emissiveIntensity: 0.32 })
    );
    crop.position.set(-0.55, -0.02, 0);
    crop.userData = { baseOpacity: 0.96, baseEmissive: 0.32, explodeVec: new THREE.Vector3(0, -0.45, 0.65) };
    group.add(crop);

    const gizzard = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 18, 14),
      new THREE.MeshPhongMaterial({ color: 0x10b981, transparent: true, opacity: 0.96, emissive: 0x047857, emissiveIntensity: 0.36 })
    );
    gizzard.scale.set(1.2, 0.95, 0.95);
    gizzard.position.set(0.05, -0.02, 0);
    gizzard.userData = { baseOpacity: 0.96, baseEmissive: 0.36, explodeVec: new THREE.Vector3(0.25, -0.45, 0.65) };
    group.add(gizzard);

    const gut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 2.25, 14),
      new THREE.MeshPhongMaterial({ color: 0x84cc16, transparent: true, opacity: 0.92, emissive: 0x4d7c0f, emissiveIntensity: 0.25 })
    );
    gut.rotation.z = Math.PI / 2;
    gut.position.set(1.22, -0.02, 0);
    gut.userData = { baseOpacity: 0.92, baseEmissive: 0.25, explodeVec: new THREE.Vector3(0.55, -0.45, 0.4) };
    group.add(gut);

    return [
      { key: "hearts", label: "القلوب الخمسة والوعاء الظهري (الحمراء)", desc: "جهاز دوران مغلق؛ تضخ 5 قلوب الدم للأمام عبر الوعاء الظهري وللخلف عبر الوعاء البطني.", meshes: heartMeshes },
      { key: "digest", label: "الحوصلة والقانصة والأمعاء (الخضراء)", desc: "تخزن «الحوصلة» التربة والغذاء، وتطحنه «القانصة» العضلية قبل امتصاصه في الأمعاء.", meshes: [crop, gizzard, gut] },
      { key: "clitellum", label: "السرج (الذهبي المنتفخ)", desc: "حلقات منتفخة تتبادل عندها الدودتان الحيوانات المنوية والبيوض وتُنتج الشرنقة لحماية الصغار.", meshes: [clitellum] },
      { key: "setae", label: "الحلقات وأشواك الهلب (الصفراء)", desc: "أشواك صغيرة تنغرس في التربة فتثبّت دودة الأرض للحركة وتمنع الطيور من سحبها.", meshes: [...segMeshes, ...setaeMeshes] }
    ];
  }

  if (typeof MODEL_CATALOG !== "undefined") {
    MODEL_CATALOG.planaria_3d = {
      name: "دودة البلاناريا المفلطحة",
      title: "الديدان المفلطحة — البلعوم العضلي والخلايا اللهبية والجهاز العصبي السلمي",
      cameraZ: 5.8,
      builder: buildPlanariaModel
    };
    MODEL_CATALOG.roundworm_3d = {
      name: "الدودة الأسطوانية 3D",
      title: "النيماتود — التجويف الكاذب والهيكل الدعامي المائي والعضلات الطولية",
      cameraZ: 5.9,
      builder: buildRoundwormModel
    };
    MODEL_CATALOG.squid_3d = {
      name: "الحبار والرخويات 3D",
      title: "الرخويات — العباءة والصدفة المختزلة والسيفون والخياشيم والدوران المغلق",
      cameraZ: 6.2,
      builder: buildSquidModel
    };
    MODEL_CATALOG.earthworm_3d = {
      name: "دودة الأرض الحلقية 3D",
      title: "الديدان الحلقية — القلوب الـ 5 والحوصلة والقانصة والسرج وأشواك الهلب",
      cameraZ: 6.1,
      builder: buildEarthwormModel
    };
  }

  /* ==================== ثانياً: 10 أشكال علمية معتمدة من الكتاب ==================== */
  const CH7_FIGURES = {
    schistoCycle: {
      ref: "الشكل ٧-٥ · ص 185",
      title: "دورة حياة دودة البلهارسيا (شستوسوما) وعائلاها",
      desc: "تحتاج عائلين: القوقعة (اليرقة المهدبة ← السيركاريا) والإنسان (تخترق الجلد الحافي وتستقر بأوردة الجهاز الهضمي).",
      svg: `<svg viewBox="0 0 420 205" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <ellipse cx="210" cy="105" rx="148" ry="70" fill="none" stroke="#f59e0b" stroke-width="2.5" stroke-dasharray="6 4"/>
        <rect x="120" y="12" width="180" height="36" rx="10" fill="#4c1d24" stroke="#f43f5e"/>
        <text x="210" y="28" fill="#ffe4e6" font-size="11">1. الدودة البالغة بأوردة هضم الإنسان</text>
        <text x="210" y="42" fill="#fda4af" font-size="9.5">تخرج الأجنة بالفضلات للماء العذب</text>

        <rect x="276" y="82" width="134" height="44" rx="10" fill="#0d2a3d" stroke="#38bdf8"/>
        <text x="343" y="100" fill="#e0f2fe" font-size="11">2. اليرقة المهدبة</text>
        <text x="343" y="116" fill="#7dd3fc" font-size="9.5">تسبح لتجد القوقعة العائل</text>

        <rect x="122" y="152" width="176" height="40" rx="10" fill="#065f46" stroke="#34d399"/>
        <text x="210" y="170" fill="#fff" font-size="11">3. القوقعة العائل (ماء عذب)</text>
        <text x="210" y="185" fill="#a7f3d0" font-size="9.5">تتكاثر بداخلها وتطلق «السيركاريا»</text>

        <rect x="10" y="82" width="134" height="44" rx="10" fill="#5c2116" stroke="#fb923c"/>
        <text x="77" y="100" fill="#ffedd5" font-size="11">4. اليرقة المذنبة (السيركاريا)</text>
        <text x="77" y="116" fill="#fdba74" font-size="9.5">تخترق جلد القدم العاري للدم</text>
      </svg>`
    },
    flatwormClasses: {
      ref: "الشكل ٧-٢ و ٧-٦ · ص 183 و 186",
      title: "الطوائف الثلاث للديدان المفلطحة + تركيب الخلية اللهبية",
      desc: "التربلاريا (حرة ببقع عينية وبلعوم)، المثقبة (طفيلية بعائلين)، والشريطية (رأس بممصات وخطاطيف + قطع ناضجة).",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="10" y="12" width="126" height="114" rx="12" fill="#083024" stroke="#10b981"/>
        <text x="73" y="34" fill="#6ee7b7" font-size="12">1. التربلاريا (حرة)</text>
        <text x="73" y="56" fill="#fff" font-size="10.5">البلاناريا (بقع عينية)</text>
        <text x="73" y="76" fill="#d1fae5" font-size="10">بلعوم عضلي + تجديد</text>
        <text x="73" y="96" fill="#a7f3d0" font-size="10">أهداب بطنية + مخاط</text>

        <rect x="147" y="12" width="126" height="114" rx="12" fill="#351320" stroke="#f43f5e"/>
        <text x="210" y="34" fill="#fda4af" font-size="12">2. المثقبة (طفيلية)</text>
        <text x="210" y="56" fill="#fff" font-size="10.5">البلهارسيا والكبدية</text>
        <text x="210" y="76" fill="#ffe4e6" font-size="10">تحتاج لعائلين</text>
        <text x="210" y="96" fill="#fecdd3" font-size="10">النسبة الأكبر (~65–70%)</text>

        <rect x="284" y="12" width="126" height="114" rx="12" fill="#2c1d0d" stroke="#f59e0b"/>
        <text x="347" y="34" fill="#fcd34d" font-size="12">3. الشريطية (طفيلية)</text>
        <text x="347" y="56" fill="#fff" font-size="10.5">رأس بممصات وخطاطيف</text>
        <text x="347" y="76" fill="#fef3c7" font-size="10">قطع ناضجة (Proglottids)</text>
        <text x="347" y="96" fill="#fde68a" font-size="10">لحم بقر غير مطبوخ</text>

        <rect x="10" y="136" width="400" height="52" rx="11" fill="#0d2a3d" stroke="#38bdf8"/>
        <text x="210" y="158" fill="#7dd3fc" font-size="12">الخلية اللهبية (س4 ص 209): أهداب تتحرك كاللهب لطرد الماء والفضلات</text>
        <text x="210" y="177" fill="#e0f2fe" font-size="10.5">تحافظ على «الاتزان الداخلي» — ولا دور لها في حركة البلاناريا ✓</text>
      </svg>`
    },
    nematodeMoveFig: {
      ref: "مختبر ٧-١ (ص 188) وتقويم الفصل (ص 210)",
      title: "المقطع العرضي للتجويف الكاذب + الحركة المنجلية للنيماتود",
      desc: "عضلات طولية تنقبض بالتناوب ضد السائل المحصور بالتجويف الكاذب (هيكل دعامي مائي) خلال فترات 0.33 ثانية.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="8" y="12" width="184" height="176" rx="14" fill="#2b1420" stroke="#f43f5e"/>
        <text x="100" y="32" fill="#fda4af" font-size="11.5">المقطع العرضي (س14 ص 210)</text>
        <circle cx="100" cy="102" r="54" fill="#9f1239" stroke="#38bdf8" stroke-width="8"/>
        <circle cx="100" cy="102" r="40" fill="#4c1d24"/>
        <circle cx="100" cy="102" r="18" fill="#b45309" stroke="#fde047" stroke-width="5"/>
        <text x="100" y="106" fill="#fff" font-size="9">قناة هضمية</text>
        <text x="100" y="176" fill="#fecdd3" font-size="10.5">تجويف كاذب (سائل هيكل مائي)</text>

        <rect x="202" y="12" width="210" height="176" rx="14" fill="#0d2a3d" stroke="#38bdf8"/>
        <text x="307" y="32" fill="#7dd3fc" font-size="11.5">الحركة المنجلية (0.33 ث/فترة)</text>
        <path d="M220 62 Q245 48 270 62 T320 62 T370 62" fill="none" stroke="#34d399" stroke-width="3.5"/><text x="394" y="66" fill="#a7f3d0" font-size="10">1</text>
        <path d="M228 92 Q253 106 278 92 T328 92 T378 92" fill="none" stroke="#34d399" stroke-width="3.5"/><text x="396" y="96" fill="#a7f3d0" font-size="10">3</text>
        <path d="M238 122 Q263 108 288 122 T338 122 T388 122" fill="none" stroke="#fbbf24" stroke-width="3.5"/><text x="400" y="126" fill="#fde047" font-size="10">5</text>
        <text x="307" y="158" fill="#e0f2fe" font-size="10.5">الزمن من 1 إلى 5 = 4 × 0.33 = 1.32 ث</text>
        <text x="307" y="176" fill="#bae6fd" font-size="10">تلف عضلات جانب ← حركة دائرية عاجزة</text>
      </svg>`
    },
    parasiticWormsMap: {
      ref: "الشكل ٧-١٠ و ٧-١١ · ص 189 – 191",
      title: "الديدان الأسطوانية الطفيلية الخمس + الدوارات (العجليات)",
      desc: "قارن بين طرق العدوى الخمس للديدان الأسطوانية وبين «الدوارات» التي تتحرك بحلقتين من الأهداب في الماء العذب.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="10" y="10" width="126" height="82" rx="10" fill="#351320" stroke="#f43f5e"/><text x="73" y="34" fill="#fda4af" font-size="11.5">التريخينيا</text><text x="73" y="54" fill="#fff" font-size="10">لحم خنزير/بري</text><text x="73" y="74" fill="#fecdd3" font-size="9.5">يرقات بالعضلات</text>
        <rect x="147" y="10" width="126" height="82" rx="10" fill="#2c1d0d" stroke="#f59e0b"/><text x="210" y="34" fill="#fcd34d" font-size="11.5">الخطافية</text><text x="210" y="54" fill="#fff" font-size="10">المشي حافياً بالتراب</text><text x="210" y="74" fill="#fde68a" font-size="9.5">قدم ← رئة ← أمعاء</text>
        <rect x="284" y="10" width="126" height="82" rx="10" fill="#083024" stroke="#10b981"/><text x="347" y="34" fill="#6ee7b7" font-size="11.5">الإسكارس (الأكثر)</text><text x="347" y="54" fill="#fff" font-size="10">خضراوات غير مغسولة</text><text x="347" y="74" fill="#a7f3d0" font-size="9.5">تستقر بالأمعاء</text>

        <rect x="10" y="104" width="126" height="84" rx="10" fill="#171636" stroke="#8b5cf6"/><text x="73" y="128" fill="#d8b4fe" font-size="11.5">الدبوسية (أطفال)</text><text x="73" y="148" fill="#fff" font-size="10">ألعاب وسطوح (أسبوعان)</text><text x="73" y="168" fill="#e9d5ff" font-size="9.5">تضع بيوضها ليلاً</text>
        <rect x="147" y="104" width="126" height="84" rx="10" fill="#3b121c" stroke="#ec4899"/><text x="210" y="128" fill="#fbcfe8" font-size="11.5">الفيلاريا (مرض الفيل)</text><text x="210" y="148" fill="#fff" font-size="10">البعوض (العائل)</text><text x="210" y="168" fill="#f9a8d4" font-size="9.5">تسد الأوعية الليمفية</text>
        <rect x="284" y="104" width="126" height="84" rx="10" fill="#0d2a3d" stroke="#38bdf8"/><text x="347" y="128" fill="#7dd3fc" font-size="11.5">الدوارات (شعبة مستقلة)</text><text x="347" y="148" fill="#fff" font-size="10">حلقتان من الأهداب</text><text x="347" y="168" fill="#bae6fd" font-size="9.5">0.1–0.5 مم · ماء عذب</text>
      </svg>`
    },
    molluskAnatomyFig: {
      ref: "الشكل ٧-١٣ و ٧-١٤ و ٧-١٥ · ص 193 – 194",
      title: "الأعضاء المميزة للرخويات (العباءة، الطاحنة، الخياشيم، النفريديا)",
      desc: "تشترك الرخويات في التجويف الحقيقي والعباءة والقدم العضلية والنفريديا، بينما تغيب الطاحنة في المحار الترشيحي.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="10" y="12" width="194" height="82" rx="12" fill="#082e24" stroke="#10b981"/>
        <text x="107" y="34" fill="#6ee7b7" font-size="12">1. العباءة (Mantle)</text>
        <text x="107" y="56" fill="#fff" font-size="10.5">تفرز كربونات الكالسيوم للصدفة</text>
        <text x="107" y="76" fill="#a7f3d0" font-size="10">تلفها يعطل الحفاظ على الصدفة ✓</text>

        <rect x="216" y="12" width="194" height="82" rx="12" fill="#2c1d0d" stroke="#f59e0b"/>
        <text x="313" y="34" fill="#fcd34d" font-size="12">2. الطاحنة (Radula)</text>
        <text x="313" y="56" fill="#fff" font-size="10.5">تشبه اللسان بصفوف أسنان للتغذي</text>
        <text x="313" y="76" fill="#fde68a" font-size="10">تغيب في المحار (ترشيحي) ✓</text>

        <rect x="10" y="106" width="194" height="82" rx="12" fill="#0d2a3d" stroke="#38bdf8"/>
        <text x="107" y="128" fill="#7dd3fc" font-size="12">3. الخياشيم والنفريديا</text>
        <text x="107" y="150" fill="#fff" font-size="10.5">خياشيم خيطية للتنفس والترشيح</text>
        <text x="107" y="170" fill="#bae6fd" font-size="10">النفريديا تشبه الكلية لتنقية الدم</text>

        <rect x="216" y="106" width="194" height="82" rx="12" fill="#351320" stroke="#f43f5e"/>
        <text x="313" y="128" fill="#fda4af" font-size="12">4. الدوران المفتوح والمغلق</text>
        <text x="313" y="150" fill="#fff" font-size="10.5">مفتوح: الحلزون والمحار (بطيئة)</text>
        <text x="313" y="170" fill="#fecdd3" font-size="10">مغلق: الحبار والأخطبوط (سريعة)</text>
      </svg>`
    },
    molluskClassesFig: {
      ref: "الشكل ٧-١٦ و ٧-١٧ · ص 195 – 197",
      title: "طوائف الرخويات الثلاث + مراحل نمو اليرقة حاملة العجل",
      desc: "تشابه اليرقة «حاملة العجل» في الرخويات والديدان الحلقية يثبت القرابة التصنيفية بين الشعبتين.",
      svg: `<svg viewBox="0 0 420 205" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="10" y="10" width="126" height="96" rx="11" fill="#231c0d" stroke="#f59e0b"/>
        <text x="73" y="30" fill="#fcd34d" font-size="11.5">بطنية القدم (الأكبر)</text>
        <text x="73" y="50" fill="#fff" font-size="10">صدفة واحدة غالباً</text>
        <text x="73" y="68" fill="#fde68a" font-size="10">مخاط + موجات قدم</text>
        <text x="73" y="88" fill="#fbbf24" font-size="9.5">الحلزون · أذن البحر</text>

        <rect x="147" y="10" width="126" height="96" rx="11" fill="#0d2a3d" stroke="#38bdf8"/>
        <text x="210" y="30" fill="#7dd3fc" font-size="11.5">ذات المصراعين</text>
        <text x="210" y="50" fill="#fff" font-size="10">صدفتان (بطيئة)</text>
        <text x="210" y="68" fill="#bae6fd" font-size="10">دفن / خيوط بيسوس</text>
        <text x="210" y="88" fill="#38bdf8" font-size="9.5">محار · بلح البحر · أسقلوب</text>

        <rect x="284" y="10" width="126" height="96" rx="11" fill="#2c1226" stroke="#ec4899"/>
        <text x="347" y="30" fill="#fbcfe8" font-size="11.5">رأسية القدم (سريعة)</text>
        <text x="347" y="50" fill="#fff" font-size="10">أذرع + لوامس + سيفون</text>
        <text x="347" y="68" fill="#f9a8d4" font-size="10">حبر + تمويه + ذكاء</text>
        <text x="347" y="88" fill="#f472b6" font-size="9.5">أخطبوط · حبار · سبيدج</text>

        <rect x="10" y="118" width="400" height="76" rx="12" fill="#082e24" stroke="#10b981"/>
        <text x="210" y="138" fill="#6ee7b7" font-size="11.5">دورة حياة المحار (الشكل ٧-١٧ ص 196):</text>
        <text x="210" y="160" fill="#fff" font-size="10.5">إخصاب خارجي ← يرقة حاملة العجل (Trochophore) ← حاملة الغشاء (Veliger)</text>
        <text x="210" y="180" fill="#a7f3d0" font-size="10">← حاملة الغشاء ذات القدم (استقرار) ← محار بالغ</text>
      </svg>`
    },
    earthwormAnatomyFig: {
      ref: "الشكل ٧-٢٢ و ٧-٢٣ و ٧-٢٤ · ص 201 – 202",
      title: "التشريح الداخلي لدودة الأرض (الهضم، الدوران، الهلب، السرج)",
      desc: "مسار الغذاء (فم ← بلعوم ← حوصلة ← قانصة ← أمعاء ← شرج)، و5 قلوب في جهاز دوران مغلق.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <text x="210" y="22" fill="#6ee7b7" font-size="12.5">مسار الجهاز الهضمي والدوراني في دودة الأرض</text>
        <rect x="336" y="42" width="72" height="36" rx="8" fill="#0e7490"/><text x="372" y="64" fill="#fff" font-size="11">فم وبلعوم</text>
        <text x="322" y="64" fill="#34d399" font-size="14">←</text>
        <rect x="234" y="42" width="76" height="36" rx="8" fill="#065f46"/><text x="272" y="58" fill="#fff" font-size="11">الحوصلة</text><text x="272" y="72" fill="#a7f3d0" font-size="9">(تخزين)</text>
        <text x="220" y="64" fill="#34d399" font-size="14">←</text>
        <rect x="128" y="42" width="80" height="36" rx="8" fill="#047857" stroke="#34d399"/><text x="168" y="58" fill="#fff" font-size="11">القانصة</text><text x="168" y="72" fill="#fef08a" font-size="9">(طحن كالأسنان)</text>
        <text x="114" y="64" fill="#34d399" font-size="14">←</text>
        <rect x="14" y="42" width="88" height="36" rx="8" fill="#0f3f33"/><text x="58" y="58" fill="#fff" font-size="10.5">أمعاء ← شرج</text><text x="58" y="72" fill="#a7f3d0" font-size="9">(امتصاص)</text>

        <rect x="14" y="96" width="190" height="90" rx="12" fill="#351320" stroke="#ef4444"/>
        <text x="109" y="118" fill="#fca5a5" font-size="12">جهاز دوران مغلق (5 قلوب)</text>
        <text x="109" y="140" fill="#fff" font-size="10.5">وعاء ظهري: ينقل الدم للأمام</text>
        <text x="109" y="160" fill="#fecdd3" font-size="10.5">وعاء بطني: ينقل الدم للخلف</text>
        <text x="109" y="177" fill="#fde047" font-size="9.5">التنفس عبر الجلد الرطب</text>

        <rect x="216" y="96" width="190" height="90" rx="12" fill="#2c1d0d" stroke="#f59e0b"/>
        <text x="311" y="118" fill="#fcd34d" font-size="12">السرج والهلب والنفريديا</text>
        <text x="311" y="140" fill="#fff" font-size="10.5">السرج: يُنتج شرنقة التكاثر</text>
        <text x="311" y="160" fill="#fef3c7" font-size="10.5">الهلب: تثبيت بالتربة وحركة</text>
        <text x="311" y="177" fill="#6ee7b7" font-size="9.5">النفريديا: إخراج واتزان السوائل</text>
      </svg>`
    },
    annelidClassesFig: {
      ref: "الجدول ٧-١ · ص 205",
      title: "الأهمية البيئية والطبية لطوائف الديدان الحلقية الثلاث",
      desc: "قليلة الأشواك لتهوية التربة، وعديدة الأشواك لدعم العوالق البحرية بـ CO2، والهيرودينا للجراحات الدقيقة.",
      svg: `<svg viewBox="0 0 420 198" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="10" y="14" width="126" height="170" rx="13" fill="#2c1d0d" stroke="#f59e0b"/>
        <text x="73" y="38" fill="#fcd34d" font-size="12">قليلة الأشواك</text>
        <text x="73" y="58" fill="#fff" font-size="10.5">(دودة الأرض · يابسة)</text>
        <text x="73" y="90" fill="#fef3c7" font-size="10">أشواك قليلة بكل حلقة</text>
        <text x="73" y="112" fill="#fde68a" font-size="10">تلتهم وزنها تربة يومياً</text>
        <text x="73" y="142" fill="#6ee7b7" font-size="10.5">تهوية التربة ونمو</text>
        <text x="73" y="160" fill="#6ee7b7" font-size="10.5">الجذور وتمرير الماء</text>

        <rect x="147" y="14" width="126" height="170" rx="13" fill="#0d2a3d" stroke="#38bdf8"/>
        <text x="210" y="38" fill="#7dd3fc" font-size="12">عديدة الأشواك</text>
        <text x="210" y="58" fill="#fff" font-size="10.5">(الشوكية والمروحية · بحر)</text>
        <text x="210" y="90" fill="#e0f2fe" font-size="10">عيون وحس معقد</text>
        <text x="210" y="112" fill="#bae6fd" font-size="10">أشواك كثيرة وأقدام جانبية</text>
        <text x="210" y="142" fill="#6ee7b7" font-size="10.5">تحول العضويات لـ CO₂</text>
        <text x="210" y="160" fill="#6ee7b7" font-size="10.5">للعوالق البحرية</text>

        <rect x="284" y="14" width="126" height="170" rx="13" fill="#351320" stroke="#f43f5e"/>
        <text x="347" y="38" fill="#fda4af" font-size="12">الهيرودينا</text>
        <text x="347" y="58" fill="#fff" font-size="10.5">(العلق الطبي · عذب)</text>
        <text x="347" y="90" fill="#ffe4e6" font-size="10">بلا أشواك غالباً</text>
        <text x="347" y="112" fill="#fecdd3" font-size="10">ممصات أمامية وخلفية</text>
        <text x="347" y="142" fill="#fde047" font-size="10.5">لعاب مخدر ومضاد تجلط</text>
        <text x="347" y="160" fill="#fde047" font-size="10.5">للجراحات الدقيقة ✓</text>
      </svg>`
    },
    celegansEnrichFig: {
      ref: "إثراء علمي · ص 206",
      title: "إنجازات أبحاث دودة C. elegans (ينبوع الشباب)",
      desc: "أول كائن عديد الخلايا فُكت شفرته الوراثية عام 1998م، وتساعد طفرة جين واحد فيها على مضاعفة عمرها لدراسة الشيخوخة.",
      svg: `<svg viewBox="0 0 420 198" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <text x="210" y="24" fill="#6ee7b7" font-size="13">دودة الخوذة الجلدية الأسطوانية (C. elegans)</text>
        <rect x="14" y="42" width="124" height="136" rx="13" fill="#0d2a3d" stroke="#38bdf8"/>
        <text x="76" y="76" fill="#7dd3fc" font-size="22">1998م</text>
        <text x="76" y="108" fill="#fff" font-size="11">أول مخلوق عديد خلايا</text>
        <text x="76" y="128" fill="#bae6fd" font-size="10.5">تُفك شفرة جيناته</text>
        <text x="76" y="148" fill="#7dd3fc" font-size="10">(97 مليون قاعدة)</text>

        <rect x="148" y="42" width="124" height="136" rx="13" fill="#083024" stroke="#10b981"/>
        <text x="210" y="76" fill="#6ee7b7" font-size="22">40%</text>
        <text x="210" y="108" fill="#fff" font-size="11">نسبة التشابه مع الإنسان</text>
        <text x="210" y="128" fill="#a7f3d0" font-size="10.5">لدراسة الأمراض الوراثية</text>
        <text x="210" y="148" fill="#6ee7b7" font-size="10">والسرطان والأنسولين</text>

        <rect x="282" y="42" width="124" height="136" rx="13" fill="#2e1638" stroke="#a855f7"/>
        <text x="344" y="76" fill="#d8b4fe" font-size="22">2×</text>
        <text x="344" y="108" fill="#fff" font-size="11">مضاعفة العمر الطبيعي</text>
        <text x="344" y="128" fill="#e9d5ff" font-size="10.5">بطفرة في جين واحد</text>
        <text x="344" y="148" fill="#d8b4fe" font-size="10">(أبحاث سنثيا كينون)</text>
      </svg>`
    },
    wormsCompareChart: {
      ref: "أسئلة المستندات (ص 212) والمقنن (ص 213)",
      title: "توزيع طوائف الديدان المفلطحة + تفرّع النقطة (أ) بالمخطط",
      desc: "تمثل الديدان المثقبة ~65–70% والتربلاريا ~10%؛ والنقطة (أ) في السؤال 2 بالمقنن تمثل صفة «الأنسجة».",
      svg: `<svg viewBox="0 0 420 198" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="8" y="12" width="204" height="174" rx="14" fill="#0d2538" stroke="#38bdf8"/>
        <text x="110" y="32" fill="#7dd3fc" font-size="11.5">نسب طوائف المفلطحة (ص 212)</text>
        <circle cx="110" cy="102" r="48" fill="#60a5fa"/>
        <path d="M110 102 L110 54 A48 48 0 0 1 138 63 Z" fill="#1e3a8a"/>
        <path d="M110 102 L110 54 A48 48 0 0 0 65 118 Z" fill="#2563eb"/>
        <text x="110" y="170" fill="#e0f2fe" font-size="10">المثقبة (~68%) · الشريطية (~22%) · التربلاريا (~10%)</text>

        <rect x="220" y="12" width="192" height="174" rx="14" fill="#082e24" stroke="#10b981"/>
        <text x="316" y="32" fill="#6ee7b7" font-size="11.5">سؤال المقنن س2 (ص 213)</text>
        <rect x="244" y="132" width="144" height="28" rx="7" fill="#064e3b" stroke="#34d399"/><text x="316" y="150" fill="#fff" font-size="11">متعدد الخلايا</text>
        <line x1="316" y1="132" x2="316" y2="104" stroke="#34d399" stroke-width="2.5"/>
        <rect x="244" y="76" width="144" height="28" rx="7" fill="#f59e0b"/><text x="316" y="94" fill="#0f172a" font-size="11.5">النقطة (أ) = الأنسجة ✓</text>
        <text x="316" y="58" fill="#a7f3d0" font-size="10">تفصل الإسفنجيات عن كل الشعب</text>
      </svg>`
    }
  };

  /* ==================== ثالثاً: 5 مختبرات تفاعلية مخصصة للفصل السابع ==================== */
  function mountCh7Lesson1Lab(el) {
    let cutMode = "whole";
    function draw() {
      const info = {
        whole: { count: "دودة واحدة", note: "البلاناريا كاملة قبل القطع؛ تمتلك بقعتين عينيتين، وبلعوماً في المنتصف، وخلايا لهبية على الجانبين." },
        horz: { count: "دودتان كاملتان (2)", note: "<strong>التجديد الأفقي (الشكل ٧-٣ ص 184):</strong> الجزء الذي يحوي الرأس يُنمّي ذيلاً جديداً، والجزء الذي يحوي الذيل يُنمّي رأساً جديداً فتنتج دودتان متطابقتان!" },
        vert: { count: "دودتان كاملتان (2)", note: "<strong>القطع الرأسي/الطولي:</strong> بفضل قدرة التكاثر اللاجنسي بالتجديد، يعوض كل نصف جانبي النصف المفقود ليكوّن دودتين كاملتين." },
        three: { count: "3 ديدان كاملة (3)", note: "<strong>ثلاث قطع:</strong> القطعة الوسطى نفسها قادرة على تجديد رأس في الأمام وذيل في الخلف لاحتوائها على خلايا ومعلومات وراثية كافية!" }
      }[cutMode];

      el.innerHTML = `
        <div class="blab-controls">
          <button type="button" class="blab-btn ${cutMode === "whole" ? "active" : ""}" data-c="whole">🪱 البلاناريا سليمة</button>
          <button type="button" class="blab-btn ${cutMode === "horz" ? "active" : ""}" data-c="horz">✂️ قطع إلى نصفين (رأس / ذيل)</button>
          <button type="button" class="blab-btn ${cutMode === "vert" ? "active" : ""}" data-c="vert">✂️ قطع طولي (يمين / يسار)</button>
          <button type="button" class="blab-btn ${cutMode === "three" ? "active" : ""}" data-c="three">✂️ قطع إلى 3 أجزاء</button>
        </div>
        <div class="blab-metrics">
          <div class="blab-metric"><span>نوع التكاثر</span><strong>لاجنسي (بالتجديد)</strong></div>
          <div class="blab-metric"><span>النتيجة بعد أسابيع</span><strong style="color:#fbbf24;">${info.count}</strong></div>
        </div>
        <div class="blab-note">${info.note}</div>
      `;
      el.querySelectorAll("[data-c]").forEach(b => { b.onclick = () => { cutMode = b.dataset.c; draw(); }; });
    }
    draw();
  }

  function mountCh7Lesson2Lab(el) {
    el.innerHTML = `
      <div class="blab-controls">
        <button type="button" class="blab-btn active" data-t="clinic">عيادة تشخيص الديدان الطفيلية الخمس</button>
        <button type="button" class="blab-btn" data-t="calc">حاسبة حركة النيماتود (مختبر ٧-١ ص 188)</button>
      </div>
      <div id="c7l2Body"></div>
    `;
    const body = el.querySelector("#c7l2Body");

    function renderClinic() {
      const cases = [
        { q: "مريض يعاني من انتفاخ شديد في القدمين وانسداد في الأوعية الليمفية بعد تعرضه للسعات بعوض بمناطق استوائية:", ans: "ديدان الفيلاريا", why: "صحيح! الفيلاريا ينقلها البعوض وتستقر بالجهاز الليمفي مسببة مرض الفيل." },
        { q: "طفل يشتكي من حكة ليلية حول فتحة الشرج ويميل لوضع ألعابه الملوثة في فمه:", ans: "الديدان الدبوسية", why: "أحسنت! الدبوسية تصيب الأطفال وتضع بيوضها ليلاً حول الشرج وتبقى حية على السطوح أسبوعين." },
        { q: "شخص سار حافياً على تراب رطب ملوث فأصيب بفقر دم بعد وصول الطفيل لأمعائه الدقيقة عبر الرئتين:", ans: "الديدان الخطافية", why: "ممتاز! تخترق الخطافية جلد القدم الحافي وتنتقل بالدم للرئتين ثم تُبتلع للأمعاء." },
        { q: "شخص أكل خضراوات طازجة دون غسلها جيداً من تربة ملوثة فأصيب بأكثر الديدان الأسطوانية انتشاراً:", ans: "ديدان الإسكارس", why: "صحيح! الإسكارس هي الأكثر إصابة للإنسان وتنتقل بالخضراوات والأيدي غير المغسولة." },
        { q: "شخص تناول لحماً برياً غير مطبوخ جيداً فظهرت يرقات متحوصلة في عضلاته (داء الشعرية):", ans: "الديدان الشعرية (التريخينيا)", why: "صحيح! تسبب التريخينيا داء الشعرية عند أكل لحم الخنزير أو الحيوانات البرية غير المطبوخة جيداً." }
      ];
      const opts = ["الديدان الشعرية (التريخينيا)", "الديدان الخطافية", "ديدان الإسكارس", "الديدان الدبوسية", "ديدان الفيلاريا"];
      let i = 0, score = 0, locked = false;

      function draw() {
        const c = cases[i];
        body.innerHTML = `
          <div class="blab-box">
            <div style="font-size:14.5px;font-weight:800;color:#10b981;margin-bottom:8px;">🩺 الحالة السريرية (${i + 1}/${cases.length}) — نتيجتك: ${score}</div>
            <p style="margin:0 0 12px;font-size:14px;line-height:1.7;">${c.q}</p>
            <div class="blab-controls">${opts.map(o => `<button type="button" class="blab-btn" data-o="${o}">${o}</button>`).join("")}</div>
            <div class="blab-note" id="c7clNote">شخّص الدودة الأسطوانية المسببة لهذه الحالة.</div>
          </div>
        `;
        body.querySelectorAll("[data-o]").forEach(b => {
          b.onclick = () => {
            if (locked) return;
            locked = true;
            const ok = b.dataset.o === c.ans;
            if (ok) score++;
            b.classList.add("active");
            body.querySelector("#c7clNote").innerHTML = `
              <strong>${ok ? "✅ تشخيص دقيق!" : `❌ المسبب هو «${c.ans}»:`}</strong> ${c.why}
              <div style="margin-top:10px;"><button type="button" class="blab-btn active" id="c7clNxt">${i + 1 < cases.length ? "الحالة التالية ←" : "إعادة الفحص ↺"}</button></div>
            `;
            body.querySelector("#c7clNxt").onclick = () => {
              locked = false;
              if (i + 1 < cases.length) i++; else { i = 0; score = 0; }
              draw();
            };
          };
        });
      }
      draw();
    }

    function renderCalc() {
      body.innerHTML = `
        <div class="blab-slider-row">
          <label><span>اختر الموقع على مخطط حركة الدودة (0.33 ثانية لكل فترة)</span><strong id="n7Pos">الموقع 5</strong></label>
          <input type="range" class="blab-slider" id="n7Sl" min="1" max="5" value="5">
        </div>
        <div class="blab-metrics">
          <div class="blab-metric"><span>عدد الفترات من الموقع 1</span><strong id="n7Int">4 فترات</strong></div>
          <div class="blab-metric"><span>الزمن المستغرق</span><strong id="n7Time">1.32 ثانية</strong></div>
          <div class="blab-metric"><span>المسافة في 10 دقائق (~0.15 مم/فترة)</span><strong>~27 سم تقريباً</strong></div>
        </div>
        <div class="blab-note"><strong>تحليل مختبر ٧-١ (ص 188):</strong> للوصول للموقع 5 تستغرق الدودة <strong>4 × 0.33 = 1.32 ثانية</strong>. ولو تلفت عضلات جانب واحد من جسمها لعجزت عن الحركة للأمام ودارت في مكانها.</div>
      `;
      body.querySelector("#n7Sl").addEventListener("input", (e) => {
        const p = Number(e.target.value);
        const intervals = p - 1;
        body.querySelector("#n7Pos").textContent = `الموقع ${p}`;
        body.querySelector("#n7Int").textContent = `${intervals} فترات`;
        body.querySelector("#n7Time").textContent = `${(intervals * 0.33).toFixed(2)} ثانية`;
      });
    }

    el.querySelectorAll("[data-t]").forEach(btn => {
      btn.onclick = () => {
        el.querySelectorAll("[data-t]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        if (btn.dataset.t === "clinic") renderClinic();
        else renderCalc();
      };
    });
    renderClinic();
  }

  function mountCh7Lesson3Lab(el) {
    let trial = "red";
    function draw() {
      const isRed = trial === "red";
      const redPct = isRed ? 86 : 11;
      const whitePct = isRed ? 19 : 76;
      const nonePct = isRed ? 10 : 28;
      el.innerHTML = `
        <div class="blab-controls">
          <button type="button" class="blab-btn ${isRed ? "active" : ""}" data-tr="red">🔴 بعد مشاهدة اختيار الكرة الحمراء</button>
          <button type="button" class="blab-btn ${!isRed ? "active" : ""}" data-tr="white">⚪ بعد مشاهدة اختيار الكرة البيضاء</button>
        </div>
        <div class="blab-metrics">
          <div class="blab-metric"><span>اختيار الكرة الحمراء</span><strong style="color:#ef4444;">~${redPct}%</strong></div>
          <div class="blab-metric"><span>اختيار الكرة البيضاء</span><strong style="color:#e2e8f0;">~${whitePct}%</strong></div>
          <div class="blab-metric"><span>لم يختر شيئاً</span><strong style="color:#94a3b8;">~${nonePct}%</strong></div>
        </div>
        <div class="blab-note">
          <strong>استنتاج مختبر تحليل البيانات ٧-٢ (ص 198):</strong> ${isRed
            ? "الأخطبوطات غير المدربة التي راقبت أخطبوطاً يختار الكرة الحمراء اندفعت لاختيار <strong>الكرة الحمراء بنسبة ~86%</strong>؛ مما يثبت ذكاء الأخطبوط وتعلّمه بالمشاهدة فقط!"
            : "الأخطبوطات غير المدربة التي راقبت أخطبوطاً يختار الكرة البيضاء انتقت <strong>الكرة البيضاء بنسبة ~76%</strong> (مقابل ~11% فقط للحمراء)، مؤكدةً التعلم بالملاحظة."}
        </div>
      `;
      el.querySelectorAll("[data-tr]").forEach(b => { b.onclick = () => { trial = b.dataset.tr; draw(); }; });
    }
    draw();
  }

  function mountCh7Lesson4Lab(el) {
    let phase = 0;
    let surface = "rough";
    const phases = [
      { title: "1. تثبيت الحلقات الخلفية بالهلب وانقباض العضلات الدائرية", shape: "تطول الحلقات الأمامية وتصبح أرق فتمتد للأمام", note: "يدفع انقباض العضلات الدائرية سائل الهيكل المائي فتستطيل مقدمة الدودة نحو الأمام." },
      { title: "2. غرس هلب الحلقات الأمامية في التربة وسحب الخلفية", shape: "تنقبض العضلات الطولية فتقصر الحلقات وتُسحب المؤخرة للأمام", note: "بفضل تثبيت الهلب الأمامي في التربة الخشنة تسحب العضلات الطولية بقية جسم الدودة للأمام بنجاح." }
    ];
    function draw() {
      const cur = phases[phase];
      el.innerHTML = `
        <div class="blab-controls">
          <button type="button" class="blab-btn ${phase === 0 ? "active" : ""}" data-p="0">المرحلة 1: العضلات الدائرية</button>
          <button type="button" class="blab-btn ${phase === 1 ? "active" : ""}" data-p="1">المرحلة 2: العضلات الطولية</button>
          <button type="button" class="blab-btn ${surface === "rough" ? "active" : ""}" id="ewSurf">${surface === "rough" ? "🪨 سطح خشن (تربة)" : "🧊 سطح أملس (زجاج)"}</button>
        </div>
        <div class="blab-metrics">
          <div class="blab-metric"><span>حالة الحلقات</span><strong style="font-size:13.5px;">${cur.shape}</strong></div>
          <div class="blab-metric"><span>سرعة التقدم على السطح</span><strong style="color:${surface === "rough" ? "#10b981" : "#f59e0b"};">${surface === "rough" ? "سريعة وثابتة ✓" : "بطيئة وتنزلق"}</strong></div>
        </div>
        <div class="blab-note"><strong>تفسير حركة دودة الأرض (ص 202):</strong> ${cur.note} ${surface === "smooth" ? "<br><strong>ملاحظة:</strong> على السطح الأملس لا تجد أشواك «الهلب» خشونة لتنغرس فيها فتكون الحركة أبطأ بكثير!" : ""}</div>
      `;
      el.querySelectorAll("[data-p]").forEach(b => { b.onclick = () => { phase = Number(b.dataset.p); draw(); }; });
      el.querySelector("#ewSurf").onclick = () => { surface = surface === "rough" ? "smooth" : "rough"; draw(); };
    }
    draw();
  }

  function mountCh7RevLab(el) {
    const creatures = [
      { name: "البلاناريا (مفلطحة)", move: "انزلاق سلس بالأهداب البطنية + مخاط", adapt: "جسم مسطح رقيق يلائم الانزلاق في الماء والالتصاق بالسطوح." },
      { name: "دودة الخل (أسطوانية)", move: "تلوٍ وحركة منجلية سريعة", adapt: "انقباض متبادل للعضلات الطولية ضد سائل التجويف الكاذب." },
      { name: "حلزون اليابسة (رخويات)", move: "زحف بطيء بموجات انقباض القدم العضلية + مخاط", adapt: "المخاط يقلل الاحتكاك ويسمح بالزحف على السطوح الخشنة." },
      { name: "دودة الأرض (حلقية)", move: "انقباض متعاقب للعضلات الدائرية والطولية + هلب", adapt: "التقسيم والهلب يمنحانها حفر التربة والحركة للأمام والخلف والهروب بالسباحة عند الخطر." }
    ];
    let i = 0;
    function draw() {
      const c = creatures[i];
      el.innerHTML = `
        <div class="blab-controls">
          ${creatures.map((x, idx) => `<button type="button" class="blab-btn ${idx === i ? "active" : ""}" data-cr="${idx}">${x.name}</button>`).join("")}
        </div>
        <div class="blab-metrics">
          <div class="blab-metric"><span>آلية الحركة تحت المجهر</span><strong style="font-size:14px;">${c.move}</strong></div>
        </div>
        <div class="blab-note"><strong>تحليل مختبر الأحياء (ص 207):</strong> ${c.adapt}</div>
      `;
      el.querySelectorAll("[data-cr]").forEach(b => { b.onclick = () => { i = Number(b.dataset.cr); draw(); }; });
    }
    draw();
  }

  /* ==================== رابعاً: الربط التلقائي مع دروس الفصل السابع ==================== */
  const CH7_CONFIG = {
    "7-1": {
      figures: ["schistoCycle", "flatwormClasses"],
      simTitle: "مختبر تجديد البلاناريا التفاعلي (الشكل ٧-٣ ص 184)",
      simDesc: "جرّب قطع دودة البلاناريا بطرق مختلفة وشاهد كيف تتكاثر لاجنسياً بالتجديد لتكوين ديدان جديدة كاملة.",
      mountSim: mountCh7Lesson1Lab
    },
    "7-2": {
      figures: ["nematodeMoveFig", "parasiticWormsMap"],
      simTitle: "عيادة تشخيص الديدان الأسطوانية الطفيلية + حاسبة حركة النيماتود",
      simDesc: "شخّص 5 حالات سريرية من الدرس ٧-٢، ثم احسب زمن حركة الدودة الأسطوانية من مختبر تحليل البيانات ٧-١.",
      mountSim: mountCh7Lesson2Lab
    },
    "7-3": {
      figures: ["molluskAnatomyFig", "molluskClassesFig"],
      simTitle: "مختبر ذكاء الأخطبوط والتعلم بالمشاهدة (تحليل البيانات ٧-٢ ص 198)",
      simDesc: "استعرض نتائج تجربة اختيار الكرة الحمراء والبيضاء للأخطبوطات غير المدربة وقارن النسب المئوية.",
      mountSim: mountCh7Lesson3Lab
    },
    "7-4": {
      figures: ["earthwormAnatomyFig", "annelidClassesFig"],
      simTitle: "محاكي حركة دودة الأرض بالعضلات الدائرية والطولية والهلب (ص 202)",
      simDesc: "تتبع مرحلتي انقباض العضلات وقارن سرعة الدودة على سطح خشن مقابل سطح أملس.",
      mountSim: mountCh7Lesson4Lab
    },
    "7-rev": {
      figures: ["celegansEnrichFig", "wormsCompareChart"],
      simTitle: "مختبر الأحياء الافتراضي: مقارنة حركة الديدان والرخويات (ص 207)",
      simDesc: "قارن بين حركة البلاناريا ودودة الخل وحلزون اليابسة ودودة الأرض وتكيّف شكل كل منها.",
      mountSim: mountCh7RevLab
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

  function syncCh7Studio() {
    const mount3d = document.getElementById("viewer3dMount");
    if (!mount3d) return;
    const m = (window.location.hash || "").match(/lesson\/[^/]+\/([^/?#]+)/i);
    const lessonId = m ? decodeURIComponent(m[1]) : null;
    const cfg = CH7_CONFIG[lessonId];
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

    const figs = cfg.figures.map(k => CH7_FIGURES[k]).filter(Boolean);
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
    requestAnimationFrame(() => { pending = false; syncCh7Studio(); });
  };
  const start = () => {
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    window.addEventListener("hashchange", schedule);
    schedule();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();