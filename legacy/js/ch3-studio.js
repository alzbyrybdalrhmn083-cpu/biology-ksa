/**
 * حزمة استوديو الفصل الثالث (الفيروسات والبكتيريا)
 * - تضيف 4 مجسمات 3D جديدة إلى MODEL_CATALOG
 * - تضيف الأشكال العلمية المهمة من الكتاب + 3 مختبرات تفاعلية مخصصة لدروس 3-1 و 3-2 و 3-rev
 */
(() => {
  /* ==================== أولاً: 4 مجسمات 3D جديدة للفصل الثالث ==================== */
  function buildAdenovirusModel(group) {
    const capsid = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.38, 0),
      new THREE.MeshPhongMaterial({
        color: 0x10b981, transparent: true, opacity: 0.45, shininess: 95,
        depthWrite: false, side: THREE.DoubleSide, emissive: 0x059669, emissiveIntensity: 0.25
      })
    );
    capsid.userData = { baseOpacity: 0.45, baseEmissive: 0.25, explodeVec: new THREE.Vector3(0, 0, 0) };
    group.add(capsid);

    const capsidWire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.41, 0),
      new THREE.MeshBasicMaterial({ color: 0x6ee7b7, wireframe: true, transparent: true, opacity: 0.65 })
    );
    capsidWire.userData = { baseOpacity: 0.65, isWireframe: true, explodeVec: new THREE.Vector3(0, 0, 0) };
    group.add(capsidWire);

    // الحمض النووي DNA داخل المحفظة
    const pts = [];
    for (let i = 0; i <= 42; i++) {
      const t = (i / 42) * Math.PI * 6;
      pts.push(new THREE.Vector3(Math.cos(t) * 0.52, (i / 42 - 0.5) * 1.45, Math.sin(t) * 0.52));
    }
    const dnaCore = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.075, 10, false),
      new THREE.MeshPhongMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.96, emissive: 0x0284c7, emissiveIntensity: 0.42 })
    );
    dnaCore.userData = { baseOpacity: 0.96, baseEmissive: 0.42, explodeVec: new THREE.Vector3(0, 1.35, 0) };
    group.add(dnaCore);

    // الألياف البروتينية الـ 12 والرؤوس الحمراء (الشكل 3-1 ص 63)
    const fiberMeshes = [];
    const knobMeshes = [];
    const posAttr = new THREE.IcosahedronGeometry(1.38, 0).attributes.position;
    const seen = new Set();
    for (let i = 0; i < posAttr.count; i++) {
      const v = new THREE.Vector3(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i));
      const key = `${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const dir = v.clone().normalize();
      const stick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, 0.95, 8),
        new THREE.MeshPhongMaterial({ color: 0xfacc15, transparent: true, opacity: 0.95, emissive: 0xca8a04, emissiveIntensity: 0.28 })
      );
      stick.position.copy(dir.clone().multiplyScalar(1.85));
      stick.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      stick.userData = { baseOpacity: 0.95, baseEmissive: 0.28, explodeVec: dir.clone().multiplyScalar(0.85) };
      group.add(stick);
      fiberMeshes.push(stick);

      const knob = new THREE.Mesh(
        new THREE.SphereGeometry(0.145, 14, 12),
        new THREE.MeshPhongMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.96, emissive: 0xe11d48, emissiveIntensity: 0.35 })
      );
      knob.position.copy(dir.clone().multiplyScalar(2.35));
      knob.userData = { baseOpacity: 0.96, baseEmissive: 0.35, explodeVec: dir.clone().multiplyScalar(1.2) };
      group.add(knob);
      knobMeshes.push(knob);
    }

    return [
      { key: "capsid", label: "محفظة الفيروس (Capsid)", desc: "طبقة خارجية بروتينية هندسية متعددة الأوجه تحمي المادة الوراثية للفيروس الغدي (المسبب للزكام).", meshes: [capsid, capsidWire] },
      { key: "dna", label: "المادة الوراثية (DNA)", desc: "شريط DNA داخل المحفظة؛ ويصنف الفيروس الغدي ضمن الفيروسات ذات الحمض النووي DNA التي تصيب الإنسان.", meshes: [dnaCore] },
      { key: "fibers", label: "الألياف البروتينية والأشواك", desc: "تتعرّف على مستقبلات الغشاء البلازمي لخلايا الجهاز التنفسي للإنسان لتلتصق بها وتبدأ العدوى.", meshes: [...fiberMeshes, ...knobMeshes] }
    ];
  }

  function buildHivVirusModel(group) {
    const envelope = new THREE.Mesh(
      new THREE.SphereGeometry(1.92, 36, 28),
      new THREE.MeshPhongMaterial({
        color: 0xea580c, transparent: true, opacity: 0.24, shininess: 95,
        depthWrite: false, side: THREE.DoubleSide, emissive: 0xc2410c, emissiveIntensity: 0.22
      })
    );
    envelope.userData = { baseOpacity: 0.24, baseEmissive: 0.22, explodeVec: new THREE.Vector3(0, 0, 0) };
    group.add(envelope);

    // بروتينات سطحية (أشواك gp120)
    const spikeMeshes = [];
    const dirs = [
      [1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],
      [0.7,0.7,0],[-0.7,0.7,0],[0.7,-0.7,0],[-0.7,-0.7,0],
      [0,0.7,0.7],[0,-0.7,0.7],[0,0.7,-0.7],[0,-0.7,-0.7],
      [0.7,0,0.7],[-0.7,0,0.7],[0.7,0,-0.7],[-0.7,0,-0.7]
    ];
    dirs.forEach(([x, y, z]) => {
      const dir = new THREE.Vector3(x, y, z).normalize();
      const head = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.24, 10),
        new THREE.MeshPhongMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.96, emissive: 0xd97706, emissiveIntensity: 0.3 })
      );
      head.position.copy(dir.clone().multiplyScalar(2.12));
      head.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
      head.userData = { baseOpacity: 0.96, baseEmissive: 0.3, explodeVec: dir.clone().multiplyScalar(0.85) };
      group.add(head);
      spikeMeshes.push(head);
    });

    // المحفظة البروتينية المخروطية (الشكل 3-3 ص 67)
    const capsid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.76, 1.82, 8),
      new THREE.MeshPhongMaterial({
        color: 0x10b981, transparent: true, opacity: 0.42, depthWrite: false,
        side: THREE.DoubleSide, emissive: 0x059669, emissiveIntensity: 0.26
      })
    );
    capsid.userData = { baseOpacity: 0.42, baseEmissive: 0.26, explodeVec: new THREE.Vector3(0, 0.45, 0) };
    group.add(capsid);

    // شريطا RNA الفيروسي
    const rnaMeshes = [];
    [-0.22, 0.22].forEach((ox) => {
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const t = (i / 24) * Math.PI * 3.5;
        pts.push(new THREE.Vector3(ox + Math.sin(t) * 0.14, (i / 24 - 0.5) * 1.25, Math.cos(t) * 0.14));
      }
      const strand = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 36, 0.055, 8, false),
        new THREE.MeshPhongMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.98, emissive: 0x0284c7, emissiveIntensity: 0.42 })
      );
      strand.userData = { baseOpacity: 0.98, baseEmissive: 0.42, explodeVec: new THREE.Vector3(ox * 3.8, 0.9, 0.4) };
      group.add(strand);
      rnaMeshes.push(strand);
    });

    // إنزيم النسخ العكسي
    const enzMeshes = [];
    [[0.2, 0.28, 0.2], [-0.2, -0.28, -0.18]].forEach(([x, y, z]) => {
      const e = new THREE.Mesh(
        new THREE.SphereGeometry(0.155, 16, 14),
        new THREE.MeshPhongMaterial({ color: 0xec4899, transparent: true, opacity: 0.98, emissive: 0xdb2777, emissiveIntensity: 0.45 })
      );
      e.position.set(x, y, z);
      e.userData = { baseOpacity: 0.98, baseEmissive: 0.45, explodeVec: new THREE.Vector3(x * 4, y * 2.5, 0.9) };
      group.add(e);
      enzMeshes.push(e);
    });

    return [
      { key: "envelope", label: "الغلاف الدهني والبروتينات السطحية", desc: "غلاف دهني مستمد من غشاء الخلية العائل مزود ببروتينات سطحية ترتبط بمستقبل CD4 على خلية T4 الليمفية.", meshes: [envelope, ...spikeMeshes] },
      { key: "capsid", label: "محفظة الفيروس", desc: "غلاف بروتيني مخروطي يحيط بشريطي RNA وإنزيم النسخ العكسي ويحميهما.", meshes: [capsid] },
      { key: "rna", label: "المادة الوراثية (RNA)", desc: "يمتلك HIV شريطي RNA بدلاً من DNA؛ لذا يُصنّف ضمن الفيروسات الارتجاعية.", meshes: rnaMeshes },
      { key: "rt", label: "إنزيم النسخ العكسي", desc: "ينسخ جزيء DNA فيروسي من قالب RNA ليدخل نواة خلية الإنسان ويندمج مع كروموسومها.", meshes: enzMeshes }
    ];
  }

  function buildPrionModel(group) {
    // بروتين طبيعي لولبي (يسار)
    const normalPts = [];
    for (let i = 0; i <= 54; i++) {
      const t = (i / 54) * Math.PI * 8;
      normalPts.push(new THREE.Vector3(-1.35 + Math.cos(t) * 0.55, (i / 54 - 0.5) * 2.6, Math.sin(t) * 0.55));
    }
    const normalPrion = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(normalPts), 90, 0.11, 12, false),
      new THREE.MeshPhongMaterial({ color: 0x10b981, transparent: true, opacity: 0.96, emissive: 0x059669, emissiveIntensity: 0.28 })
    );
    normalPrion.userData = { baseOpacity: 0.96, baseEmissive: 0.28, explodeVec: new THREE.Vector3(-0.85, 0, 0) };
    group.add(normalPrion);

    // بريون طافر مطوي كصفحة كتاب (يمين)
    const mutantMeshes = [];
    for (let i = 0; i < 4; i++) {
      const sheet = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.26, 0.42),
        new THREE.MeshPhongMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.95, emissive: 0xe11d48, emissiveIntensity: 0.34 })
      );
      sheet.position.set(1.25, -0.9 + i * 0.6, (i % 2 === 0 ? 0.14 : -0.14));
      sheet.rotation.z = i % 2 === 0 ? 0.16 : -0.16;
      sheet.userData = { baseOpacity: 0.95, baseEmissive: 0.34, explodeVec: new THREE.Vector3(0.85, (i - 1.5) * 0.35, 0) };
      group.add(sheet);
      mutantMeshes.push(sheet);
    }

    // سهم التحول في المنتصف
    const arrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.65, 14),
      new THREE.MeshPhongMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.95, emissive: 0xd97706, emissiveIntensity: 0.4 })
    );
    arrow.rotation.z = -Math.PI / 2;
    arrow.position.set(0, 0, 0);
    arrow.userData = { baseOpacity: 0.95, baseEmissive: 0.4, explodeVec: new THREE.Vector3(0, 0.7, 0) };
    group.add(arrow);

    return [
      { key: "normal", label: "البروتين الطبيعي (اللولبي الأخضر)", desc: "يوجد البريون طبيعياً داخل خلايا الجسم بشكل لولبي منتظم غير ضار.", meshes: [normalPrion] },
      { key: "mutant", label: "البريون الطافر (المطوي الأحمر)", desc: "بعد الطفرة يُطوى البروتين مثل «صفحة كتاب طُويت عدة مرات»، ويحوّل البروتينات السليمة في الدماغ مسبباً اعتلال الدماغ الإسفنجي.", meshes: mutantMeshes },
      { key: "shift", label: "عدوى اضطراب الطيّ", desc: "لا يحتوي البريون على DNA أو RNA؛ بل ينقل العدوى بتحفيز البروتينات الطبيعية المجاورة على الانطواء الخاطئ مما يفجّر الخلايا العصبية.", meshes: [arrow] }
    ];
  }

  function buildBacteriaShapesModel(group) {
    // 1) بكتيريا كروية (سلسلة كرات)
    const cocciMeshes = [];
    for (let i = 0; i < 5; i++) {
      const c = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 22, 18),
        new THREE.MeshPhongMaterial({ color: 0xf97316, transparent: true, opacity: 0.96, emissive: 0xea580c, emissiveIntensity: 0.25 })
      );
      c.position.set(-1.95 + Math.sin(i * 0.9) * 0.22, -1.0 + i * 0.52, Math.cos(i * 0.8) * 0.18);
      c.userData = { baseOpacity: 0.96, baseEmissive: 0.25, explodeVec: new THREE.Vector3(-0.85, (i - 2) * 0.2, 0) };
      group.add(c);
      cocciMeshes.push(c);
    }

    // 2) بكتيريا عصوية تحتوي على بوغ داخلي (في المنتصف)
    const bacMat = new THREE.MeshPhongMaterial({
      color: 0xa855f7, transparent: true, opacity: 0.34, depthWrite: false,
      side: THREE.DoubleSide, emissive: 0x7e22ce, emissiveIntensity: 0.22
    });
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 1.75, 24), bacMat);
    const capTop = new THREE.Mesh(new THREE.SphereGeometry(0.52, 22, 16), bacMat);
    capTop.position.set(0, 0.875, 0);
    const capBot = new THREE.Mesh(new THREE.SphereGeometry(0.52, 22, 16), bacMat);
    capBot.position.set(0, -0.875, 0);
    const bacMeshes = [rod, capTop, capBot];
    bacMeshes.forEach(m => {
      m.userData = { baseOpacity: 0.34, baseEmissive: 0.22, explodeVec: new THREE.Vector3(0, 0, -0.4) };
      group.add(m);
    });

    const sporeShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 22, 18),
      new THREE.MeshPhongMaterial({ color: 0xfacc15, transparent: true, opacity: 0.96, emissive: 0xca8a04, emissiveIntensity: 0.38 })
    );
    sporeShell.scale.set(0.95, 1.25, 0.95);
    sporeShell.position.set(0, -0.32, 0);
    sporeShell.userData = { baseOpacity: 0.96, baseEmissive: 0.38, explodeVec: new THREE.Vector3(0, 0, 1.1) };
    group.add(sporeShell);

    // 3) بكتيريا حلزونية / لولبية (يمين)
    const spiPts = [];
    for (let i = 0; i <= 50; i++) {
      const t = (i / 50) * Math.PI * 6;
      spiPts.push(new THREE.Vector3(1.85 + Math.cos(t) * 0.36, (i / 50 - 0.5) * 2.5, Math.sin(t) * 0.36));
    }
    const spirillum = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiPts), 80, 0.13, 12, false),
      new THREE.MeshPhongMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.96, emissive: 0x0891b2, emissiveIntensity: 0.28 })
    );
    spirillum.userData = { baseOpacity: 0.96, baseEmissive: 0.28, explodeVec: new THREE.Vector3(0.9, 0, 0) };
    group.add(spirillum);

    return [
      { key: "cocci", label: "1. بكتيريا كروية (البرتقالية)", desc: "خلايا مستديرة تتجمع أحياناً في سلاسل أو عناقيد، مثل البكتيريا العقدية المسببة لالتهاب الحلق.", meshes: cocciMeshes },
      { key: "bacilli", label: "2. بكتيريا عصوية (البنفسجية)", desc: "خلايا تشبه العصا (مثل عصية كوخ و Bacillus cereus)، ويكوّن بعضها أبواغاً داخلية في الظروف القاسية.", meshes: bacMeshes },
      { key: "endospore", label: "البوغ الداخلي (الذهبي)", desc: "خلية كامنة محاطة بغلاف سميك تحفظ نسخة الكروموسوم لمقاومة الحرارة والجفاف والأشعة (آلية بقاء لا تكاثر).", meshes: [sporeShell] },
      { key: "spirilla", label: "3. بكتيريا حلزونية / لولبية (السماوية)", desc: "خلايا لولبية الشكل تتحرك بانسيابية عالية في الأوساط السائلة.", meshes: [spirillum] }
    ];
  }

  if (typeof MODEL_CATALOG !== "undefined") {
    MODEL_CATALOG.adenovirus = {
      name: "الفيروس الغدي (الزكام)",
      title: "الفيروس الغدي — محفظة هندسية وألياف بروتينية و DNA",
      cameraZ: 6.4,
      builder: buildAdenovirusModel
    };
    MODEL_CATALOG.hiv_virus = {
      name: "فيروس HIV الارتجاعي",
      title: "فيروس نقص المناعة (HIV) — RNA وإنزيم النسخ العكسي",
      cameraZ: 6.0,
      builder: buildHivVirusModel
    };
    MODEL_CATALOG.prion = {
      name: "البريون (طيّ البروتين)",
      title: "مقارنة البروتين الطبيعي اللولبي بالبريون الطافر المطوي",
      cameraZ: 6.2,
      builder: buildPrionModel
    };
    MODEL_CATALOG.bacteria_shapes = {
      name: "أشكال البكتيريا والبوغ",
      title: "الأشكال الأساسية الثلاثة للبكتيريا وتكوّن البوغ الداخلي",
      cameraZ: 6.4,
      builder: buildBacteriaShapesModel
    };
  }

  /* ==================== ثانياً: الأشكال العلمية المهمة (SVG دقيقة للكتاب) ==================== */
  const CH3_FIGURES = {
    viralCycles: {
      ref: "الشكل ٣-٢ · ص 65",
      title: "دورة التحلل مقابل الدورة الاندماجية",
      desc: "في دورة التحلل يتضاعف الفيروس سريعاً وتنفجر الخلية (1–4 أيام)؛ وفي الاندماجية يندمج DNA الفيروس كطليعة فيروس كامنة لسنوات.",
      svg: `<svg viewBox="0 0 420 210" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="8" y="10" width="196" height="190" rx="14" fill="#2b1218" stroke="#f43f5e" stroke-opacity="0.5"/>
        <text x="106" y="30" fill="#fda4af" font-size="13">دورة التحلل (سريعة: 1–4 أيام)</text>
        <rect x="34" y="42" width="144" height="24" rx="7" fill="#4c1d24"/><text x="106" y="58" fill="#ffe4e6" font-size="11">1. التصاق ودخول المادة الوراثية</text>
        <text x="106" y="76" fill="#fb7185" font-size="12">↓</text>
        <rect x="34" y="80" width="144" height="24" rx="7" fill="#4c1d24"/><text x="106" y="96" fill="#ffe4e6" font-size="11">2. تضاعف وتجميع في السيتوبلازم</text>
        <text x="106" y="114" fill="#fb7185" font-size="12">↓</text>
        <rect x="34" y="118" width="144" height="30" rx="7" fill="#881337"/><text x="106" y="137" fill="#fff" font-size="11">3. انفجار الخلية وتحرر الفيروسات</text>
        <text x="106" y="178" fill="#fecdd3" font-size="11">أمثلة: الرشح والأنفلونزا (عدوى نشطة)</text>

        <rect x="216" y="10" width="196" height="190" rx="14" fill="#171633" stroke="#a855f7" stroke-opacity="0.55"/>
        <text x="314" y="30" fill="#d8b4fe" font-size="13">الدورة الاندماجية (كامنة)</text>
        <rect x="242" y="42" width="144" height="24" rx="7" fill="#2e1a4a"/><text x="314" y="58" fill="#f3e8ff" font-size="11">1. اندماج DNA كـ «طليعة فيروس»</text>
        <text x="314" y="76" fill="#c084fc" font-size="12">↓</text>
        <rect x="242" y="80" width="144" height="24" rx="7" fill="#2e1a4a"/><text x="314" y="96" fill="#f3e8ff" font-size="11">2. يتضاعف مع انقسام الخلية كامناً</text>
        <text x="314" y="114" fill="#c084fc" font-size="12">↓</text>
        <rect x="242" y="118" width="144" height="30" rx="7" fill="#581c87"/><text x="314" y="137" fill="#fff" font-size="11">3. ينشط بالضغوط ← يدخل التحلل</text>
        <text x="314" y="178" fill="#e9d5ff" font-size="11">مثال: فيروس القوباء (بثور الشفتين)</text>
      </svg>`
    },
    hivReplication: {
      ref: "الشكل ٣-٣ · ص 67",
      title: "تضاعف الفيروس الارتجاعي HIV في خلية T4",
      desc: "يلتصق بمستقبل CD4، ويحول إنزيم النسخ العكسي RNA الفيروسي إلى DNA يندمج مع DNA الإنسان ثم تتبرعم فيروسات جديدة.",
      svg: `<svg viewBox="0 0 420 205" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <circle cx="210" cy="108" r="88" fill="#0d2a3d" stroke="#38bdf8" stroke-width="2.5"/>
        <circle cx="210" cy="112" r="36" fill="#2e1a4a" stroke="#a855f7" stroke-width="2"/>
        <text x="210" y="109" fill="#e9d5ff" font-size="10.5">نواة خلية T4</text>
        <text x="210" y="124" fill="#c4b5fd" font-size="9.5">اندماج DNA الفيروس</text>

        <circle cx="348" cy="68" r="22" fill="#9a3412" stroke="#fbbf24" stroke-width="2"/>
        <text x="348" y="72" fill="#fff" font-size="10">HIV</text>
        <text x="348" y="106" fill="#fde68a" font-size="10.5">1. التصاق بمستقبل CD4</text>
        <path d="M324 76 L278 86" stroke="#fbbf24" stroke-width="2.2"/>

        <rect x="234" y="42" width="90" height="24" rx="6" fill="#831843"/>
        <text x="279" y="58" fill="#fbcfe8" font-size="9.8">2. نسخ عكسي RNA←DNA</text>

        <rect x="92" y="42" width="92" height="24" rx="6" fill="#065f46"/>
        <text x="138" y="58" fill="#d1fae5" font-size="9.8">3. نسخ RNA وبروتين</text>

        <circle cx="72" cy="142" r="22" fill="#9a3412" stroke="#34d399" stroke-width="2"/>
        <text x="72" y="146" fill="#fff" font-size="9.5">تبرعم</text>
        <text x="72" y="178" fill="#6ee7b7" font-size="10.5">4. تحرر HIV جديدة</text>
        <path d="M135 128 L96 138" stroke="#34d399" stroke-width="2.2"/>
        <text x="210" y="17" fill="#6ee7b7" font-size="12.5">مسار تضاعف الفيروس الارتجاعي داخل الخلية الليمفية</text>
      </svg>`
    },
    gramStain: {
      ref: "الشكل ٣-٨ و صبغة جرام · ص 72",
      title: "مقارنة صبغة جرام (موجبة مقابل سالبة جرام)",
      desc: "تميّز صبغة جرام تركيب الجدار الخلوي للبكتيريا ليساعد ذلك الأطباء في اختيار المضاد الحيوي المناسب.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="10" y="12" width="194" height="176" rx="14" fill="#221238" stroke="#a855f7"/>
        <text x="107" y="34" fill="#d8b4fe" font-size="13">بكتيريا موجبة جرام</text>
        <rect x="34" y="48" width="146" height="36" rx="6" fill="#7e22ce" stroke="#c084fc"/>
        <text x="107" y="70" fill="#fff" font-size="11">ببتيدوجلايكان سميك جداً</text>
        <rect x="34" y="88" width="146" height="16" rx="4" fill="#0f766e"/>
        <text x="107" y="100" fill="#ccfbf1" font-size="9.5">غشاء بلازمي</text>
        <circle cx="107" cy="134" r="18" fill="#6d28d9" stroke="#e9d5ff" stroke-width="2"/>
        <text x="107" y="172" fill="#e9d5ff" font-size="11.5">اللون بعد الصبغ: بنفسجي داكن</text>

        <rect x="216" y="12" width="194" height="176" rx="14" fill="#351324" stroke="#f472b6"/>
        <text x="313" y="34" fill="#fbcfe8" font-size="13">بكتيريا سالبة جرام</text>
        <rect x="240" y="48" width="146" height="18" rx="4" fill="#db2777"/>
        <text x="313" y="61" fill="#fff" font-size="10">طبقة دهون خارجية</text>
        <rect x="240" y="69" width="146" height="15" rx="4" fill="#9333ea"/>
        <text x="313" y="80" fill="#f3e8ff" font-size="9.5">ببتيدوجلايكان رقيق</text>
        <rect x="240" y="88" width="146" height="16" rx="4" fill="#0f766e"/>
        <text x="313" y="100" fill="#ccfbf1" font-size="9.5">غشاء بلازمي</text>
        <circle cx="313" cy="134" r="18" fill="#f472b6" stroke="#fce7f3" stroke-width="2"/>
        <text x="313" y="172" fill="#fbcfe8" font-size="11.5">اللون بعد الصبغ: وردي فاتح</text>
      </svg>`
    },
    endosporeCycle: {
      ref: "الشكل ٣-١٣ والشكل ٣-١٢ · ص 74 – 76",
      title: "تكوين البوغ الداخلي (آلية البقاء لا التكاثر)",
      desc: "في الظروف القاسية يحيط غلاف سميك بنسخة الكروموسوم؛ فتموت الخلية الأم ويبقى البوغ كامناً ثم ينمو لخلية خضرية عند تحسن الظروف.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <text x="210" y="22" fill="#6ee7b7" font-size="13">مراحل بقاء البكتيريا عبر البوغ الداخلي (الجمرة الخبيثة · التيتانوس)</text>
        <rect x="304" y="48" width="96" height="44" rx="22" fill="#0d3b32" stroke="#34d399" stroke-width="2"/>
        <text x="352" y="74" fill="#ecfdf5" font-size="11">1. خلية خضرية</text>

        <text x="290" y="74" fill="#fbbf24" font-size="16">←</text>
        <rect x="178" y="48" width="98" height="44" rx="22" fill="#0d3b32" stroke="#34d399" stroke-width="2"/>
        <circle cx="204" cy="70" r="13" fill="#ca8a04" stroke="#fde047" stroke-width="2"/>
        <text x="242" y="74" fill="#ecfdf5" font-size="10">2. تكوّن البوغ</text>

        <text x="164" y="74" fill="#fbbf24" font-size="16">←</text>
        <rect x="20" y="48" width="130" height="44" rx="14" fill="#3a2507" stroke="#f59e0b"/>
        <circle cx="52" cy="70" r="14" fill="#b45309" stroke="#fde047" stroke-width="2.5"/>
        <text x="106" y="74" fill="#fef3c7" font-size="10.5">3. بوغ حر مقاوم</text>

        <path d="M85 96 L85 126 L295 126" fill="none" stroke="#34d399" stroke-width="2.2" stroke-dasharray="5 4"/>
        <rect x="105" y="138" width="210" height="42" rx="12" fill="#064e3b" stroke="#10b981"/>
        <text x="210" y="156" fill="#6ee7b7" font-size="11.5">4. عند تحسن الظروف ينمو البوغ لخلية واحدة</text>
        <text x="210" y="172" fill="#d1fae5" font-size="10">(لذلك يُعد آلية للبقاء وليس تكاثراً)</text>
      </svg>`
    },
    growthCurves: {
      ref: "تقويم الفصل ٣ (س21 – س22) · ص 85",
      title: "منحنيات نمو البكتيريا في الظروف المثلى ومع المضاد الحيوي",
      desc: "المنحنى (1) يمثل النمو الأسي السريع في الظروف المثلى؛ والمنحنى (4) يمثل تعرض البكتيريا لمضاد حيوي فعال.",
      svg: `<svg viewBox="0 0 420 205" xmlns="http://www.w3.org/2000/svg" font-weight="700">
        <line x1="48" y1="172" x2="390" y2="172" stroke="#94a3b8" stroke-width="2"/>
        <line x1="48" y1="22" x2="48" y2="172" stroke="#94a3b8" stroke-width="2"/>
        <text x="220" y="194" fill="#cbd5e1" font-size="11.5" text-anchor="middle">الزمن</text>
        <text x="20" y="100" fill="#cbd5e1" font-size="11" transform="rotate(-90 20 100)" text-anchor="middle">أعداد البكتيريا</text>

        <!-- المنحنى 1: أسي -->
        <path d="M48 172 Q220 164 265 28" fill="none" stroke="#10b981" stroke-width="3.5"/>
        <text x="276" y="34" fill="#34d399" font-size="12">1 (ظروف مثلى ✓)</text>
        <!-- المنحنى 2: خطي -->
        <line x1="48" y1="172" x2="345" y2="48" stroke="#64748b" stroke-width="2.2" stroke-dasharray="5 4"/>
        <text x="352" y="54" fill="#94a3b8" font-size="12">2</text>
        <!-- المنحنى 3: ثابت -->
        <line x1="48" y1="128" x2="375" y2="128" stroke="#64748b" stroke-width="2.2" stroke-dasharray="4 4"/>
        <text x="380" y="132" fill="#94a3b8" font-size="12">3</text>
        <!-- المنحنى 4: مضاد حيوي -->
        <path d="M48 172 Q155 18 325 172" fill="none" stroke="#f43f5e" stroke-width="3.5"/>
        <text x="336" y="164" fill="#fda4af" font-size="12">4 (مضاد حيوي ✓)</text>
      </svg>`
    },
    prionAndBP5: {
      ref: "الشكل ٣-٤ (ص 68) والإثراء العلمي (ص 80)",
      title: "تأثير البريونات في الدماغ + آلية عقار BP5 ضد القوباء",
      desc: "البريونات تفجر الخلايا العصبية وتسبب انكماش الدماغ؛ بينما يمنع جزيء BP5 ارتباط بروتيني تضاعف فيروس القوباء.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="10" y="12" width="194" height="176" rx="14" fill="#2b1218" stroke="#f43f5e" stroke-opacity="0.5"/>
        <text x="107" y="34" fill="#fda4af" font-size="12.5">اعتلال الدماغ الإسفنجي</text>
        <ellipse cx="107" cy="96" rx="64" ry="44" fill="#22d3ee" fill-opacity="0.22" stroke="#67e8f9" stroke-dasharray="4 3"/>
        <ellipse cx="107" cy="100" rx="48" ry="32" fill="#be123c" fill-opacity="0.72" stroke="#fda4af"/>
        <circle cx="92" cy="96" r="5" fill="#1e0a10"/><circle cx="118" cy="105" r="6" fill="#1e0a10"/><circle cx="108" cy="88" r="4" fill="#1e0a10"/>
        <text x="107" y="158" fill="#a5f3fc" font-size="10.5">الإطار الأزرق: الحجم الطبيعي للدماغ</text>
        <text x="107" y="174" fill="#fecdd3" font-size="10.5">انكماش وفراغات بسبب البريونات</text>

        <rect x="216" y="12" width="194" height="176" rx="14" fill="#082e24" stroke="#10b981" stroke-opacity="0.6"/>
        <text x="313" y="34" fill="#6ee7b7" font-size="12.5">آلية جزيء الدواء BP5 (ص 80)</text>
        <rect x="234" y="68" width="56" height="50" rx="12" fill="#2563eb"/><text x="262" y="97" fill="#fff" font-size="11">بروتين 1</text>
        <rect x="336" y="68" width="56" height="50" rx="12" fill="#7c3aed"/><text x="364" y="97" fill="#fff" font-size="11">بروتين 2</text>
        <circle cx="313" cy="93" r="17" fill="#10b981" stroke="#a7f3d0" stroke-width="2.5"/><text x="313" y="97" fill="#fff" font-size="10.5">BP5</text>
        <text x="313" y="148" fill="#a7f3d0" font-size="10.5">ينزلق BP5 ويمنع ارتباط البروتينين</text>
        <text x="313" y="166" fill="#6ee7b7" font-size="10.5">← يتوقف تضاعف DNA القوباء ✓</text>
      </svg>`
    }
  };

  /* ==================== ثالثاً: 3 مختبرات تفاعلية جديدة للفصل الثالث ==================== */
  function mountCh3Lesson1Lab(el) {
    el.innerHTML = `
      <div class="blab-controls">
        <button type="button" class="blab-btn active" data-t="cycles">محاكي دورات التضاعف الـ 3</button>
        <button type="button" class="blab-btn" data-t="hc">تجربة هيرشي وتشيس (1952م ص 66)</button>
      </div>
      <div id="ch3l1Body"></div>
    `;
    const body = el.querySelector("#ch3l1Body");

    function renderCycles() {
      const modes = {
        lytic: {
          name: "دورة التحلل (الأنفلونزا / الرشح)",
          speed: "سريعة (1 – 4 أيام)",
          place: "السيتوبلازم فقط",
          fate: "انفجار/تحلل الخلية العائل أو الإخراج الخلوي",
          steps: ["1. الالتصاق بمستقبلات الغشاء", "2. دخول المادة الوراثية", "3. تضاعف وتصنيع المحافظ", "4. تجميع الفيروسات الجديدة", "5. تحرر الفيروسات وانفجار الخلية"],
          note: "تسبب عدوى نشطة سريعة، لذا تظهر أعراض الزكام والأنفلونزا خلال يوم إلى أربعة أيام من الإصابة."
        },
        lyso: {
          name: "الدورة الاندماجية (القوباء Herpes)",
          speed: "كامنة (أشهر أو سنوات)",
          place: "نواة العائل (اندماج مع الكروموسوم)",
          fate: "تبقى الخلية حية وتنقسم ومعها «طليعة الفيروس» حتى ينشط",
          steps: ["1. الالتصاق ودخول DNA الفيروس", "2. اندماج DNA كـ «طليعة فيروس»", "3. تضاعف طليعة الفيروس مع انقسام الخلية", "4. تنشيط بسبب ضغط جسمي/عاطفي", "5. مغادرة الكروموسوم ودخول دورة التحلل"],
          note: "يبقى الفيروس مختبئاً في كروموسوم الخلية، وعند الإجهاد أو الضغط النفسي ينشط وتظهر بثور الشفتين."
        },
        retro: {
          name: "الفيروس الارتجاعي (الإيدز HIV)",
          speed: "معقدة (قد تكمن سنوات)",
          place: "السيتوبلازم (نسخ عكسي) ← نواة خلية T4",
          fate: "تبرعم فيروسات جديدة بغلاف دهني وتدمير المناعة تدريجياً",
          steps: ["1. الالتصاق بمستقبل CD4 على خلية T4", "2. تحرر RNA الفيروسي بالسيتوبلازم", "3. إنزيم النسخ العكسي يصنع DNA من RNA", "4. اندماج DNA الفيروسي بكروموسوم الإنسان", "5. نسخ RNA وبروتينات وتبرعم فيروسات HIV"],
          note: "السمة الفارقة: استخدام «إنزيم النسخ العكسي» لتحويل RNA إلى DNA، وأخطاء هذا الإنزيم تصعّب صنع لقاح ثابت."
        }
      };
      let m = "lytic";
      function draw() {
        const cur = modes[m];
        body.innerHTML = `
          <div class="blab-controls">
            <button type="button" class="blab-btn ${m === "lytic" ? "active" : ""}" data-m="lytic">💥 دورة التحلل</button>
            <button type="button" class="blab-btn ${m === "lyso" ? "active" : ""}" data-m="lyso">⏳ الدورة الاندماجية</button>
            <button type="button" class="blab-btn ${m === "retro" ? "active" : ""}" data-m="retro">🧬 الفيروس الارتجاعي (HIV)</button>
          </div>
          <div class="blab-metrics">
            <div class="blab-metric"><span>ظهور الأعراض</span><strong style="font-size:14.5px;">${cur.speed}</strong></div>
            <div class="blab-metric"><span>موقع الحدوث</span><strong style="font-size:14px;">${cur.place}</strong></div>
            <div class="blab-metric"><span>مصير الخلية</span><strong style="font-size:13.5px;">${cur.fate}</strong></div>
          </div>
          <div class="blab-box" style="margin-bottom:10px;">
            <strong style="color:#10b981;font-size:14.5px;">تسلسل المراحل في ${cur.name}:</strong>
            <ol style="margin:8px 0 0;padding-right:20px;font-size:14px;line-height:1.85;">
              ${cur.steps.map(s => `<li>${s}</li>`).join("")}
            </ol>
          </div>
          <div class="blab-note">${cur.note}</div>
        `;
        body.querySelectorAll("[data-m]").forEach(b => { b.onclick = () => { m = b.dataset.m; draw(); }; });
      }
      draw();
    }

    function renderHC() {
      let pick = "p32";
      function draw() {
        const isP = pick === "p32";
        body.innerHTML = `
          <div class="blab-controls">
            <button type="button" class="blab-btn ${isP ? "active" : ""}" data-iso="p32">☢️ وسم DNA بنظير الفوسفور المشع</button>
            <button type="button" class="blab-btn ${!isP ? "active" : ""}" data-iso="s35">☢️ وسم البروتين بنظير الكبريت المشع</button>
          </div>
          <div class="blab-metrics">
            <div class="blab-metric"><span>المكون الموسوم</span><strong>${isP ? "DNA الفيروس" : "محفظة البروتين"}</strong></div>
            <div class="blab-metric"><span>مصيره عند العدوى</span><strong style="font-size:14.5px;">${isP ? "دخل معظم DNA للخلية ✓" : "بقي 80% على السطح الخارجي"}</strong></div>
            <div class="blab-metric"><span>في الفيروسات الجديدة</span><strong>${isP ? "30% أو أكثر مشعّة" : "لا يظهر تقريباً"}</strong></div>
          </div>
          <div class="blab-note">${isP
            ? "<strong>استنتاج هيرشي وتشيس (1952م):</strong> دخول الفوسفور المشع وظهوره في أكثر من 30% من النسخ الجديدة يثبت بشكل قاطع أن <strong>DNA هو المادة الوراثية</strong> وليس البروتين."
            : "<strong>ملاحظة حاسمة:</strong> بقاء 80% من البروتين الموسوم بالكبريت على سطح بكتيريا E. coli أثبت أن المحفظة البروتينية لا تدخل الخلية ولا تحمل الشفرة الوراثية."}</div>
        `;
        body.querySelectorAll("[data-iso]").forEach(b => { b.onclick = () => { pick = b.dataset.iso; draw(); }; });
      }
      draw();
    }

    el.querySelectorAll("[data-t]").forEach(btn => {
      btn.onclick = () => {
        el.querySelectorAll("[data-t]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        if (btn.dataset.t === "cycles") renderCycles();
        else renderHC();
      };
    });
    renderCycles();
  }

  function mountCh3Lesson2Lab(el) {
    el.innerHTML = `
      <div class="blab-controls">
        <button type="button" class="blab-btn active" data-t="fission">حاسبة الانقسام الثنائي (س6 ص 79)</button>
        <button type="button" class="blab-btn" data-t="gram">مختبر صبغة جرام (جدول ص 87)</button>
      </div>
      <div id="ch3l2Body"></div>
    `;
    const body = el.querySelector("#ch3l2Body");

    function renderFission() {
      body.innerHTML = `
        <div class="blab-slider-row">
          <label><span>الزمن المنقضي في الظروف المثالية (تضاعف كل 20 دقيقة)</span><strong id="bfTime">120 دقيقة (ساعتان)</strong></label>
          <input type="range" class="blab-slider" id="bfSlider" min="0" max="200" step="20" value="120">
        </div>
        <div class="blab-metrics">
          <div class="blab-metric"><span>عدد الانقسامات (n)</span><strong id="bfGen">6</strong></div>
          <div class="blab-metric"><span>عدد خلايا السالمونيلا (2ⁿ)</span><strong id="bfCount">64 خلية</strong></div>
          <div class="blab-metric"><span>الساعة (بدءاً من 1:00م)</span><strong id="bfClock">3:00 م</strong></div>
        </div>
        <div class="blab-note" id="bfNote"></div>
      `;
      const update = (mins) => {
        const m = Number(mins);
        const n = m / 20;
        const count = Math.pow(2, n);
        const hrs = Math.floor(m / 60);
        const rem = m % 60;
        const clockH = 1 + hrs;
        body.querySelector("#bfTime").textContent = `${m} دقيقة (${hrs > 0 ? hrs + " ساعة" + (rem ? " و" + rem + " د" : "") : rem + " دقيقة"})`;
        body.querySelector("#bfGen").textContent = n;
        body.querySelector("#bfCount").textContent = `${count.toLocaleString("en-US")} خلية`;
        body.querySelector("#bfClock").textContent = `${clockH}:${rem < 10 ? "0" + rem : rem} م`;
        body.querySelector("#bfNote").innerHTML = m === 120
          ? "<strong>حل سؤال الرياضيات في الأحياء (س6 ص 79):</strong> من الساعة 1:00 إلى 3:00 تمر 120 دقيقة = 6 انقسامات، فتعطي الخلية الواحدة <strong>2⁶ = 64 خلية بكتيرية</strong>!"
          : `بعد ${m} دقيقة يحدث ${n} انقساماً ثنائياً متتالياً (1 ← ${count.toLocaleString("en-US")})؛ وبنفس المعدل تصل خلية واحدة إلى بليون خلية خلال 10 ساعات فقط!`;
      };
      body.querySelector("#bfSlider").addEventListener("input", (e) => update(e.target.value));
      update(120);
    }

    function renderGram() {
      const strains = [
        { name: "Bacillus cereus", gram: "موجبة جرام", color: "#7e22ce", colorName: "بنفسجي داكن", shape: "عصوية ومرتبة في سلاسل", disease: "التهاب السحايا", wall: "طبقة سميكة من الببتيدوجلايكان بلا طبقة دهون خارجية." },
        { name: "Pseudomonas aeruginosa", gram: "سالبة جرام", color: "#f472b6", colorName: "وردي فاتح", shape: "عصوية في أزواج أو سلاسل قصيرة", disease: "ذات الرئة", wall: "طبقة خارجية من الدهون وكمية أقل من الببتيدوجلايكان (إجابة س2 و س3 بالمقنن ص 87)." },
        { name: "Escherichia coli (سلالة ممرضة)", gram: "سالبة جرام", color: "#f472b6", colorName: "وردي فاتح", shape: "مستديرة/عصوية قصيرة", disease: "إسهال المسافرين (بينما السلالة المعوية النافعة تنتج فيتامين K)", wall: "طبقة دهون خارجية وكمية أقل من الببتيدوجلايكان." }
      ];
      let i = 0;
      function draw() {
        const s = strains[i];
        body.innerHTML = `
          <div class="blab-controls">
            ${strains.map((st, idx) => `<button type="button" class="blab-btn ${idx === i ? "active" : ""}" data-st="${idx}" dir="ltr" style="font-style:italic;">${st.name}</button>`).join("")}
          </div>
          <div class="blab-metrics">
            <div class="blab-metric"><span>نتيجة صبغة جرام</span><strong style="color:${s.color};">${s.gram} (${s.colorName})</strong></div>
            <div class="blab-metric"><span>الشكل تحت المجهر</span><strong style="font-size:14px;">${s.shape}</strong></div>
            <div class="blab-metric"><span>المرض المرتبط</span><strong style="font-size:14px;">${s.disease}</strong></div>
          </div>
          <div class="blab-note"><strong>تفسير الجدار الخلوي:</strong> ${s.wall}</div>
        `;
        body.querySelectorAll("[data-st]").forEach(b => { b.onclick = () => { i = Number(b.dataset.st); draw(); }; });
      }
      draw();
    }

    el.querySelectorAll("[data-t]").forEach(btn => {
      btn.onclick = () => {
        el.querySelectorAll("[data-t]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        if (btn.dataset.t === "fission") renderFission();
        else renderGram();
      };
    });
    renderFission();
  }

  function mountCh3RevLab(el) {
    const microbes = {
      gramPos: {
        label: "بكتيريا موجبة جرام (التهاب حاد)",
        zones: { ctrl: 0, pen: 36, tet: 28, str: 20 },
        summary: "أقوى مضاد هنا هو «البنسلين» (أوسع هالة خالية من النمو حول القرص: 36 مم) لأنه يهاجم طبقة الببتيدوجلايكان السميكة بكفاءة عالية، بينما القرص الضابط لم يثبط النمو."
      },
      gramNeg: {
        label: "بكتيريا سالبة جرام (ذات طبقة دهنية)",
        zones: { ctrl: 0, pen: 8, tet: 32, str: 34 },
        summary: "الطبقة الدهنية الخارجية أضعفت البنسلين (8 مم)، بينما تفوّق الستربتومايسين (34 مم) والتتراسايكلين (32 مم)؛ لذا يحتاج الطبيب لمعرفة صبغة جرام قبل وصف الدواء."
      },
      flu: {
        label: "فيروس الأنفلونزا (عدوى فيروسية)",
        zones: { ctrl: 0, pen: 0, tet: 0, str: 0 },
        summary: "<strong>نتيجة حاسمة (س7 ص 87):</strong> هالة التثبيط = 0 مم لجميع المضادات الحيوية! لأن الأنفلونزا «فيروس» لا يمتلك جداراً خلوياً بكتيرياً، ووصف مضاد حيوي له لا يعالجه بل يصنع بكتيريا مقاومة للمضادات."
      }
    };

    let active = "gramPos";
    function draw() {
      const m = microbes[active];
      const disk = (cx, cy, r, lbl) => `
        <circle cx="${cx}" cy="${cy}" r="${12 + r * 0.65}" fill="#041510" fill-opacity="${r > 0 ? 0.88 : 0}" stroke="#34d399" stroke-opacity="${r > 0 ? 0.55 : 0}" stroke-dasharray="3 2"/>
        <circle cx="${cx}" cy="${cy}" r="12" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.5"/>
        <text x="${cx}" y="${cy + 4}" fill="#0f172a" font-size="8.5" font-weight="800" text-anchor="middle">${lbl}</text>
      `;

      el.innerHTML = `
        <div class="blab-controls">
          ${Object.entries(microbes).map(([k, v]) => `<button type="button" class="blab-btn ${k === active ? "active" : ""}" data-mc="${k}">${v.label}</button>`).join("")}
        </div>
        <div class="blab-grid-2">
          <div class="blab-box" style="display:flex;justify-content:center;align-items:center;">
            <svg viewBox="0 0 240 220" xmlns="http://www.w3.org/2000/svg" style="width:215px;height:215px;">
              <circle cx="120" cy="110" r="98" fill="${active === "flu" ? "#3b1728" : "#9f1239"}" fill-opacity="0.58" stroke="#fda4af" stroke-width="3"/>
              <text x="120" y="26" fill="#ffe4e6" font-size="9.5" font-weight="700" text-anchor="middle">طبق بتري (آجار مغذٍ)</text>
              ${disk(75, 76, m.zones.ctrl, "ضابط")}
              ${disk(165, 76, m.zones.pen, "بنسلين")}
              ${disk(75, 148, m.zones.tet, "تترا")}
              ${disk(165, 148, m.zones.str, "ستربتو")}
            </svg>
          </div>
          <div style="display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
            <div class="blab-metrics" style="margin:0;">
              <div class="blab-metric"><span>قرص ضابط</span><strong>${m.zones.ctrl} مم</strong></div>
              <div class="blab-metric"><span>بنسلين</span><strong>${m.zones.pen} مم</strong></div>
              <div class="blab-metric"><span>تتراسايكلين</span><strong>${m.zones.tet} مم</strong></div>
              <div class="blab-metric"><span>ستربتومايسين</span><strong>${m.zones.str} مم</strong></div>
            </div>
            <div class="blab-note">${m.summary}</div>
          </div>
        </div>
      `;
      el.querySelectorAll("[data-mc]").forEach(b => { b.onclick = () => { active = b.dataset.mc; draw(); }; });
    }
    draw();
  }

  /* ==================== رابعاً: الربط التلقائي مع دروس الفصل الثالث ==================== */
  const CH3_CONFIG = {
    "3-1": {
      figures: ["viralCycles", "hivReplication"],
      simTitle: "محاكي دورات تضاعف الفيروس + تجربة هيرشي وتشيس",
      simDesc: "قارن تفاعلياً بين أنماط التضاعف الثلاثة (التحلل، الاندماجية، الارتجاعي) ثم اختبر نظير الفوسفور والكبريت المشع.",
      mountSim: mountCh3Lesson1Lab
    },
    "3-2": {
      figures: ["gramStain", "endosporeCycle"],
      simTitle: "حاسبة الانقسام الثنائي السريع + مختبر صبغة جرام",
      simDesc: "احسب عدد الخلايا البكتيرية المتضاعفة كل 20 دقيقة (س6 ص 79)، وافحص استجابة السلالات البكتيرية لصبغة جرام.",
      mountSim: mountCh3Lesson2Lab
    },
    "3-rev": {
      figures: ["growthCurves", "prionAndBP5"],
      simTitle: "مختبر الأحياء الافتراضي: تحديد المضاد الحيوي الأقوى (ص 81)",
      simDesc: "جرّب أطباق بتري بأربعة أقراص على بكتيريا موجبة وسالبة جرام وعلى فيروس الأنفلونزا وقس قطر هالة التثبيط.",
      mountSim: mountCh3RevLab
    }
  };

  function ensureBaseStyles() {
    if (document.getElementById("bio-pro-labs-css")) return;
    const style = document.createElement("style");
    style.id = "bio-pro-labs-css";
    style.textContent = `
      #bioProLabStudio{direction:rtl;text-align:right;margin-top:20px;display:flex;flex-direction:column;gap:20px;font-family:inherit}
      .blab-card{background:var(--surface,rgba(10,32,27,.88));border:1px solid var(--border,rgba(52,211,153,.24));border-radius:20px;padding:20px}
      [data-theme="light"] .blab-card{background:#fff;border-color:rgba(5,150,105,.2)}
      .blab-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px}
      .blab-badge{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:800;padding:4px 12px;border-radius:999px;background:rgba(16,185,129,.14);color:#10b981}
      .blab-head h3{font-size:18px;margin:4px 0 0;color:var(--text,#ecfdf5)}
      [data-theme="light"] .blab-head h3{color:#09221b}
      .blab-sub{font-size:14px;color:var(--muted,#8fb4a7);margin:0 0 16px;line-height:1.7}
      [data-theme="light"] .blab-sub{color:#4b6d62}
      .blab-fig-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}
      .blab-fig{background:rgba(16,185,129,.05);border:1px solid rgba(52,211,153,.22);border-radius:16px;overflow:hidden;cursor:zoom-in;display:flex;flex-direction:column;transition:.2s}
      .blab-fig:hover{transform:translateY(-3px);border-color:#10b981}
      .blab-fig-art{background:radial-gradient(circle at center,#0d2f27 0%,#051612 100%);padding:12px;display:flex;align-items:center;justify-content:center;min-height:185px}
      .blab-fig-art svg{width:100%;height:auto;max-height:205px;display:block}
      .blab-fig-cap{padding:12px 14px;flex:1}
      .blab-fig-ref{font-size:11.5px;font-weight:800;color:#10b981;display:block;margin-bottom:3px}
      .blab-fig-cap strong{display:block;font-size:14.5px;margin-bottom:4px;color:var(--text,#ecfdf5)}
      [data-theme="light"] .blab-fig-cap strong{color:#09221b}
      .blab-fig-cap p{font-size:13px;margin:0;color:var(--muted,#8fb4a7);line-height:1.6}
      [data-theme="light"] .blab-fig-cap p{color:#4b6d62}
      .blab-controls{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}
      .blab-btn{appearance:none;background:rgba(16,185,129,.1);color:var(--text,#ecfdf5);border:1px solid rgba(52,211,153,.28);border-radius:11px;padding:8px 14px;font-family:inherit;font-size:13.5px;font-weight:700;cursor:pointer;transition:.2s}
      [data-theme="light"] .blab-btn{color:#09221b}
      .blab-btn.active{background:linear-gradient(135deg,#10b981,#059669);color:#fff!important;border-color:#34d399}
      .blab-slider-row{margin-bottom:14px}
      .blab-slider-row label{display:flex;justify-content:space-between;font-size:14.5px;font-weight:700;margin-bottom:6px;color:var(--text,#ecfdf5)}
      [data-theme="light"] .blab-slider-row label{color:#09221b}
      .blab-slider{width:100%;accent-color:#10b981;cursor:pointer;height:8px}
      .blab-grid-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;margin:14px 0}
      .blab-box{background:rgba(16,185,129,.06);border:1px solid rgba(52,211,153,.2);border-radius:14px;padding:14px}
      .blab-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px;margin:12px 0}
      .blab-metric{background:rgba(16,185,129,.07);border:1px solid rgba(52,211,153,.18);border-radius:12px;padding:11px;text-align:center}
      .blab-metric span{display:block;font-size:12px;color:var(--muted,#8fb4a7)}
      [data-theme="light"] .blab-metric span{color:#4b6d62}
      .blab-metric strong{font-size:16.5px;color:#10b981}
      .blab-note{padding:12px 15px;border-radius:12px;background:rgba(16,185,129,.09);border-right:4px solid #10b981;font-size:14.5px;line-height:1.75;color:var(--text,#ecfdf5)}
      [data-theme="light"] .blab-note{color:#09221b}
      #bioFigureLightbox{position:fixed;inset:0;z-index:150;background:rgba(2,12,9,.82);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:18px;direction:rtl}
      #bioFigureLightbox.hidden{display:none!important}
      .blab-lb-box{width:100%;max-width:720px;background:#081c17;color:#ecfdf5;border:1px solid rgba(52,211,153,.35);border-radius:22px;padding:20px}
      .blab-lb-art{background:radial-gradient(circle at center,#0e382e 0%,#04130f 100%);border-radius:16px;padding:16px;margin:12px 0}
      .blab-lb-art svg{width:100%;height:auto;max-height:360px;display:block}
    `;
    document.head.appendChild(style);
  }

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

  function syncCh3Studio() {
    const mount3d = document.getElementById("viewer3dMount");
    if (!mount3d) return;
    const m = (window.location.hash || "").match(/lesson\/[^/]+\/([^/?#]+)/i);
    const lessonId = m ? decodeURIComponent(m[1]) : null;
    const cfg = CH3_CONFIG[lessonId];
    if (!cfg) return;

    ensureBaseStyles();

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

    const figs = cfg.figures.map(k => CH3_FIGURES[k]).filter(Boolean);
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
    requestAnimationFrame(() => { pending = false; syncCh3Studio(); });
  };
  const start = () => {
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    window.addEventListener("hashchange", schedule);
    schedule();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();