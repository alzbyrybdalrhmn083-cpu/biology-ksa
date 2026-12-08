/**
 * Pacchettu di studiu per u Capitulu 8 (I Artropodi)
 * - Aghjunghje 4 mudelli 3D novi (Insettu, Aragosta, Ragnu, Farfalla) à MODEL_CATALOG
 * - Aghjunghje 8 figure scientifiche pigliate da u libru + 4 laboratorii interattivi per e lezziò 8-1 à 8-rev
 */
(() => {
  /* ==================== 1. Quattru mudelli 3D novi per u Capitulu 8 ==================== */
  function buildInsectModel(group) {
    // Capu, torace è addome di l'insettu (Figura 8-2 è 8-7)
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 22, 18),
      new THREE.MeshPhongMaterial({ color: 0x16a34a, transparent: true, opacity: 0.94, emissive: 0x15803d, emissiveIntensity: 0.24 })
    );
    head.position.set(1.58, 0.24, 0);
    head.userData = { baseOpacity: 0.94, baseEmissive: 0.24, explodeVec: new THREE.Vector3(0.9, 0.3, 0) };
    group.add(head);

    const headMeshes = [head];
    [-0.36, 0.36].forEach(z => {
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 18, 14),
        new THREE.MeshPhongMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.96, emissive: 0xe11d48, emissiveIntensity: 0.36 })
      );
      eye.position.set(1.74, 0.36, z);
      eye.userData = { baseOpacity: 0.96, baseEmissive: 0.36, explodeVec: new THREE.Vector3(1.1, 0.45, z * 0.8) };
      group.add(eye);
      headMeshes.push(eye);

      const antPts = [
        new THREE.Vector3(1.85, 0.45, z * 0.5),
        new THREE.Vector3(2.35, 0.92, z * 1.15),
        new THREE.Vector3(2.85, 0.72, z * 1.45)
      ];
      const ant = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(antPts), 16, 0.032, 8, false),
        new THREE.MeshPhongMaterial({ color: 0xfde047, transparent: true, opacity: 0.96, emissive: 0xeab308, emissiveIntensity: 0.3 })
      );
      ant.userData = { baseOpacity: 0.96, baseEmissive: 0.3, explodeVec: new THREE.Vector3(1.2, 0.65, z * 0.9) };
      group.add(ant);
      headMeshes.push(ant);
    });

    // Torace (3 segmenti fusi + 6 zampe + 2 paia d'ale)
    const thorax = new THREE.Mesh(
      new THREE.CylinderGeometry(0.52, 0.56, 1.18, 22),
      new THREE.MeshPhongMaterial({ color: 0x10b981, transparent: true, opacity: 0.92, emissive: 0x059669, emissiveIntensity: 0.24 })
    );
    thorax.rotation.z = Math.PI / 2;
    thorax.position.set(0.58, 0.14, 0);
    thorax.userData = { baseOpacity: 0.92, baseEmissive: 0.24, explodeVec: new THREE.Vector3(0.2, 0.2, 0) };
    group.add(thorax);

    const legMeshes = [thorax];
    [0.95, 0.58, 0.18].forEach((lx, idx) => {
      [-1, 1].forEach(side => {
        const pts = [
          new THREE.Vector3(lx, -0.1, side * 0.45),
          new THREE.Vector3(lx - (idx === 2 ? 0.35 : 0.05), idx === 2 ? 0.45 : -0.45, side * 1.05),
          new THREE.Vector3(lx - (idx === 2 ? 0.65 : 0.1), -1.18, side * 1.25)
        ];
        const leg = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.065, 8, false),
          new THREE.MeshPhongMaterial({ color: 0x34d399, transparent: true, opacity: 0.94, emissive: 0x059669, emissiveIntensity: 0.24 })
        );
        leg.userData = { baseOpacity: 0.94, baseEmissive: 0.24, explodeVec: new THREE.Vector3(0.1, -0.75, side * 0.75) };
        group.add(leg);
        legMeshes.push(leg);
      });
    });

    const wingMeshes = [];
    [-1, 1].forEach(side => {
      const wing = new THREE.Mesh(
        new THREE.BoxGeometry(2.15, 0.03, 0.72),
        new THREE.MeshPhongMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.44, side: THREE.DoubleSide, emissive: 0x0891b2, emissiveIntensity: 0.28 })
      );
      wing.position.set(-0.25, 0.78, side * 0.58);
      wing.rotation.x = side * 0.38;
      wing.rotation.z = 0.12;
      wing.userData = { baseOpacity: 0.44, baseEmissive: 0.28, explodeVec: new THREE.Vector3(-0.2, 1.15, side * 0.85) };
      group.add(wing);
      wingMeshes.push(wing);
    });

    // Addome trasparente cù spiraculi è tubi di Malpighi
    const abdomen = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 28, 20),
      new THREE.MeshPhongMaterial({
        color: 0xf59e0b, transparent: true, opacity: 0.34, depthWrite: false,
        side: THREE.DoubleSide, emissive: 0xd97706, emissiveIntensity: 0.22
      })
    );
    abdomen.scale.set(2.1, 0.92, 0.92);
    abdomen.position.set(-1.18, 0.04, 0);
    abdomen.userData = { baseOpacity: 0.34, baseEmissive: 0.22, explodeVec: new THREE.Vector3(-0.85, 0, 0) };
    group.add(abdomen);

    const malpighiMeshes = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tPts = [
        new THREE.Vector3(-1.1, 0.04, 0),
        new THREE.Vector3(-1.25 + Math.cos(a) * 0.35, 0.04 + Math.sin(a) * 0.32, Math.cos(a + 1) * 0.28),
        new THREE.Vector3(-1.45 + Math.cos(a) * 0.52, 0.04 + Math.sin(a) * 0.42, Math.sin(a) * 0.35)
      ];
      const tub = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tPts), 14, 0.036, 8, false),
        new THREE.MeshPhongMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.96, emissive: 0x06b6d4, emissiveIntensity: 0.42 })
      );
      tub.userData = { baseOpacity: 0.96, baseEmissive: 0.42, explodeVec: new THREE.Vector3(-1.05, 0.6, 0.4) };
      group.add(tub);
      malpighiMeshes.push(tub);
    }

    const spiracleMeshes = [abdomen];
    [-0.55, -0.95, -1.35, -1.75].forEach(sx => {
      [-0.56, 0.56].forEach(sz => {
        const sp = new THREE.Mesh(
          new THREE.TorusGeometry(0.075, 0.024, 8, 14),
          new THREE.MeshPhongMaterial({ color: 0xfef08a, transparent: true, opacity: 0.96, emissive: 0xeab308, emissiveIntensity: 0.38 })
        );
        sp.position.set(sx, -0.08, sz);
        sp.userData = { baseOpacity: 0.96, baseEmissive: 0.38, explodeVec: new THREE.Vector3(-0.85, -0.35, sz * 0.85) };
        group.add(sp);
        spiracleMeshes.push(sp);
      });
    });

    return [
      { key: "head", label: "الرأس والعيون المركبة وقرون الاستشعار", desc: "يحوي زوجاً من قرون الاستشعار (للشم والفرمونات)، وعيوناً مركبة سداسية السطوح وبسيطة، وأجزاء الفم.", meshes: headMeshes },
      { key: "thorax", label: "الصدر والأرجل الستة والأجنحة", desc: "يتكون الصدر من 3 قطع ملتحمة تتصل بها 3 أزواج من الأرجل المفصلية وأجنحة كايتينية (اللافقاريات الوحيدة الطائرة).", meshes: [...legMeshes, ...wingMeshes] },
      { key: "malpighi", label: "أنابيب ملبيجي (في البطن)", desc: "تتصل بالأمعاء لتنقية الدم من الفضلات الخلوية والمحافظة على اتزان الماء في مفصليات اليابسة.", meshes: malpighiMeshes },
      { key: "spiracles", label: "البطن والثغور التنفسية", desc: "فتحات جانبية توصل الهواء إلى شبكة القصبات الهوائية مباشرة إلى العضلات (دون الاعتماد على الدم).", meshes: spiracleMeshes }
    ];
  }

  function buildLobsterModel(group) {
    // Capu-torace (Cephalothorax) di l'aragosta (Figura 8-10 p. 225)
    const cephalo = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.68, 1.75, 22),
      new THREE.MeshPhongMaterial({ color: 0x0f766e, transparent: true, opacity: 0.92, shininess: 90, emissive: 0x115e59, emissiveIntensity: 0.24 })
    );
    cephalo.rotation.z = Math.PI / 2;
    cephalo.position.set(0.45, 0.12, 0);
    cephalo.userData = { baseOpacity: 0.92, baseEmissive: 0.24, explodeVec: new THREE.Vector3(0.35, 0.35, 0) };
    group.add(cephalo);

    // Dui paia d'antenne
    const antMeshes = [cephalo];
    [0.24, -0.24].forEach(z => {
      const longAnt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.036, 2.35, 8),
        new THREE.MeshPhongMaterial({ color: 0xf97316, transparent: true, opacity: 0.96, emissive: 0xea580c, emissiveIntensity: 0.3 })
      );
      longAnt.rotation.z = Math.PI / 2 - 0.18;
      longAnt.rotation.y = z * 0.9;
      longAnt.position.set(2.25, 0.35, z * 2.1);
      longAnt.userData = { baseOpacity: 0.96, baseEmissive: 0.3, explodeVec: new THREE.Vector3(0.95, 0.55, z * 1.4) };
      group.add(longAnt);
      antMeshes.push(longAnt);
    });

    // Chele (القدمان الكلابيتان)
    const cheliMeshes = [];
    [-0.78, 0.78].forEach(z => {
      const claw = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 18, 14),
        new THREE.MeshPhongMaterial({ color: 0xdc2626, transparent: true, opacity: 0.96, shininess: 95, emissive: 0x991b1b, emissiveIntensity: 0.3 })
      );
      claw.scale.set(2.1, 0.65, 0.85);
      claw.position.set(1.98, -0.02, z);
      claw.userData = { baseOpacity: 0.96, baseEmissive: 0.3, explodeVec: new THREE.Vector3(1.15, 0.25, z * 0.95) };
      group.add(claw);
      cheliMeshes.push(claw);
    });

    // Quattru paia di zampe per marchjà
    const walkMeshes = [];
    [0.85, 0.52, 0.18, -0.15].forEach(x => {
      [-1, 1].forEach(side => {
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.04, 1.15, 10),
          new THREE.MeshPhongMaterial({ color: 0x10b981, transparent: true, opacity: 0.94, emissive: 0x059669, emissiveIntensity: 0.24 })
        );
        leg.position.set(x, -0.58, side * 0.72);
        leg.rotation.x = side * 0.42;
        leg.userData = { baseOpacity: 0.94, baseEmissive: 0.24, explodeVec: new THREE.Vector3(x * 0.2, -0.85, side * 0.75) };
        group.add(leg);
        walkMeshes.push(leg);
      });
    });

    // Addome segmentatu, coda è pleopodi (العوامات القدمية)
    const abdMeshes = [];
    const swimMeshes = [];
    for (let i = 0; i < 5; i++) {
      const ax = -0.62 - i * 0.34;
      const r = 0.58 - i * 0.06;
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r * 0.92, 0.31, 18),
        new THREE.MeshPhongMaterial({ color: 0x0d9488, transparent: true, opacity: 0.92, emissive: 0x0f766e, emissiveIntensity: 0.22 })
      );
      seg.rotation.z = Math.PI / 2;
      seg.position.set(ax, 0.08 - i * 0.05, 0);
      seg.userData = { baseOpacity: 0.92, baseEmissive: 0.22, explodeVec: new THREE.Vector3(-0.6 - i * 0.16, 0, 0) };
      group.add(seg);
      abdMeshes.push(seg);

      [-0.25, 0.25].forEach(sz => {
        const sw = new THREE.Mesh(
          new THREE.ConeGeometry(0.075, 0.42, 8),
          new THREE.MeshPhongMaterial({ color: 0xfacc15, transparent: true, opacity: 0.96, emissive: 0xca8a04, emissiveIntensity: 0.36 })
        );
        sw.rotation.z = Math.PI;
        sw.position.set(ax, -r - 0.1, sz);
        sw.userData = { baseOpacity: 0.96, baseEmissive: 0.36, explodeVec: new THREE.Vector3(-0.6 - i * 0.15, -0.85, sz) };
        group.add(sw);
        swimMeshes.push(sw);
      });
    }
    const tail = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.08, 1.05),
      new THREE.MeshPhongMaterial({ color: 0xea580c, transparent: true, opacity: 0.94, emissive: 0xc2410c, emissiveIntensity: 0.26 })
    );
    tail.position.set(-2.32, -0.18, 0);
    tail.userData = { baseOpacity: 0.94, baseEmissive: 0.26, explodeVec: new THREE.Vector3(-1.35, -0.2, 0) };
    group.add(tail);
    abdMeshes.push(tail);

    return [
      { key: "chelipeds", label: "القدمان الكلابيتان (الحمراء)", desc: "الزوج الأول من أقدام القشريات؛ مخالب قوية تكيفت للإمساك بالغذاء وتحطيمه (س15 ص 239).", meshes: cheliMeshes },
      { key: "cephalo", label: "الرأس-صدر وزوجا قرون الاستشعار", desc: "هيكل خارجي صلب مدعّم بأملاح الكالسيوم، وزوجان من قرون الاستشعار، وخياشيم للتنفس بالماء.", meshes: antMeshes },
      { key: "walk", label: "أرجل المشي الأربعة أزواج", desc: "أربعة أزواج من الأقدام المفصلية تلي القدمين الكلابيتين وتستعمل للحركة على قاع البحر.", meshes: walkMeshes },
      { key: "swim", label: "البطن والعوامات القدمية (الصفراء)", desc: "زوائد أسفل البطن تُستعمل في التكاثر والسباحة (س3 في الاختبار المقنن ص 242).", meshes: [...abdMeshes, ...swimMeshes] }
    ];
  }

  function buildSpiderModel(group) {
    // Capu-torace è addome di u ragnu (senza antenne!)
    const cephalo = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 24, 18),
      new THREE.MeshPhongMaterial({ color: 0x78350f, transparent: true, opacity: 0.94, emissive: 0x451a03, emissiveIntensity: 0.22 })
    );
    cephalo.scale.set(1.12, 0.78, 0.95);
    cephalo.position.set(0.85, 0.05, 0);
    cephalo.userData = { baseOpacity: 0.94, baseEmissive: 0.22, explodeVec: new THREE.Vector3(0.55, 0.2, 0) };
    group.add(cephalo);

    const abdomen = new THREE.Mesh(
      new THREE.SphereGeometry(1.06, 28, 22),
      new THREE.MeshPhongMaterial({
        color: 0x92400e, transparent: true, opacity: 0.42, depthWrite: false,
        side: THREE.DoubleSide, emissive: 0x78350f, emissiveIntensity: 0.22
      })
    );
    abdomen.scale.set(1.22, 0.95, 0.98);
    abdomen.position.set(-0.88, 0.16, 0);
    abdomen.userData = { baseOpacity: 0.42, baseEmissive: 0.22, explodeVec: new THREE.Vector3(-0.75, 0.2, 0) };
    group.add(abdomen);

    // Cheliceri (اللواقط الفمية) è pedipalpi (اللوامس القدمية)
    const mouthMeshes = [];
    [-0.22, 0.22].forEach(z => {
      const chel = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.48, 10),
        new THREE.MeshPhongMaterial({ color: 0xef4444, transparent: true, opacity: 0.98, emissive: 0xdc2626, emissiveIntensity: 0.4 })
      );
      chel.rotation.z = -Math.PI * 0.78;
      chel.position.set(1.62, -0.15, z);
      chel.userData = { baseOpacity: 0.98, baseEmissive: 0.4, explodeVec: new THREE.Vector3(1.15, -0.25, z * 1.1) };
      group.add(chel);
      mouthMeshes.push(chel);

      const pedi = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.065, 0.82, 10),
        new THREE.MeshPhongMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.96, emissive: 0xd97706, emissiveIntensity: 0.34 })
      );
      pedi.rotation.z = Math.PI / 2 - 0.35;
      pedi.position.set(1.75, 0.02, z * 2.1);
      pedi.userData = { baseOpacity: 0.96, baseEmissive: 0.34, explodeVec: new THREE.Vector3(1.25, 0.3, z * 1.5) };
      group.add(pedi);
      mouthMeshes.push(pedi);
    });

    // Quattru paia di zampe (8 zampe in tutale)
    const legMeshes = [cephalo];
    [1.15, 0.92, 0.68, 0.44].forEach((lx, idx) => {
      [-1, 1].forEach(side => {
        const spread = (idx - 1.5) * 0.48;
        const pts = [
          new THREE.Vector3(lx, 0, side * 0.55),
          new THREE.Vector3(lx - spread * 0.85, 0.65, side * 1.38),
          new THREE.Vector3(lx - spread * 1.55, -0.95, side * 1.92)
        ];
        const leg = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.062, 8, false),
          new THREE.MeshPhongMaterial({ color: 0xb45309, transparent: true, opacity: 0.95, emissive: 0x78350f, emissiveIntensity: 0.22 })
        );
        leg.userData = { baseOpacity: 0.95, baseEmissive: 0.22, explodeVec: new THREE.Vector3(0.2 - spread * 0.4, -0.45, side * 0.85) };
        group.add(leg);
        legMeshes.push(leg);
      });
    });

    // Pulmoni à libru (الرئات الكتبية) dentru l'addome + filiere (المغازل) in fondu
    const bookMeshes = [];
    for (let p = 0; p < 5; p++) {
      const page = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.34, 0.045),
        new THREE.MeshPhongMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95, emissive: 0x0284c7, emissiveIntensity: 0.36 })
      );
      page.position.set(-0.35, -0.18, -0.22 + p * 0.11);
      page.userData = { baseOpacity: 0.95, baseEmissive: 0.36, explodeVec: new THREE.Vector3(-0.3, -0.9, (-0.22 + p * 0.11) * 2) };
      group.add(page);
      bookMeshes.push(page);
    }

    const spinMeshes = [abdomen];
    [-0.22, 0.22].forEach(z => {
      const sp = new THREE.Mesh(
        new THREE.ConeGeometry(0.15, 0.46, 10),
        new THREE.MeshPhongMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.96, emissive: 0x94a3b8, emissiveIntensity: 0.36 })
      );
      sp.rotation.z = Math.PI / 2;
      sp.position.set(-2.22, 0.05, z);
      sp.userData = { baseOpacity: 0.96, baseEmissive: 0.36, explodeVec: new THREE.Vector3(-1.35, 0.1, z * 1.1) };
      group.add(sp);
      spinMeshes.push(sp);
    });

    return [
      { key: "mouth", label: "اللواقط الفمية واللوامس القدمية", desc: "أول زوجين من الزوائد: لواقط فمية سامة (حمراء)، ولوامس قدمية للإحساس والتكاثر (صفراء)، ولا توجد قرون استشعار.", meshes: mouthMeshes },
      { key: "legs", label: "الرأس-صدر وأربعة أزواج من الأرجل (8 أرجل)", desc: "للعنكبيات 6 أزواج من الزوائد إجمالاً (لواقط + لوامس + 4 أزواج أرجل مشي).", meshes: legMeshes },
      { key: "booklungs", label: "الرئات الكتبية (الزرقاء داخل البطن)", desc: "جيوب تنفسية بثنيات تشبه صفحات الكتاب تزيد مساحة تبادل الغازات عبر الثغور التنفسية.", meshes: bookMeshes },
      { key: "spinnerets", label: "البطن والمغازل (الفضية)", desc: "تقع المغازل في نهاية البطن وتغزل البروتين السائل إلى حرير لصنع الشباك والشرنقة (س18 ص 240).", meshes: spinMeshes }
    ];
  }

  function buildButterflyModel(group) {
    // Corpu di a farfalla + tromba tubulare + 4 ale + crisalide di fiancu
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.14, 2.25, 16),
      new THREE.MeshPhongMaterial({ color: 0x1e293b, transparent: true, opacity: 0.96, emissive: 0x0f172a, emissiveIntensity: 0.25 })
    );
    body.rotation.x = Math.PI / 2;
    body.position.set(-0.35, 0.15, 0);
    body.userData = { baseOpacity: 0.96, baseEmissive: 0.25, explodeVec: new THREE.Vector3(-0.2, 0.2, 0) };
    group.add(body);

    // Tromba tubulare arrotulata (س4 ص 242)
    const probPts = [];
    for (let i = 0; i <= 32; i++) {
      const t = (i / 32) * Math.PI * 3.5;
      const r = 0.32 * (1 - i / 45);
      probPts.push(new THREE.Vector3(-0.35, 0.05 - Math.sin(t) * r, 1.35 + Math.cos(t) * r));
    }
    const proboscis = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(probPts), 42, 0.042, 8, false),
      new THREE.MeshPhongMaterial({ color: 0xfacc15, transparent: true, opacity: 0.98, emissive: 0xca8a04, emissiveIntensity: 0.42 })
    );
    proboscis.userData = { baseOpacity: 0.98, baseEmissive: 0.42, explodeVec: new THREE.Vector3(0, -0.35, 1.15) };
    group.add(proboscis);

    // Quattru ale cù scaglie (ضوء مستقطب وحركة رقم 8)
    const wingMeshes = [];
    const wMatTop = new THREE.MeshPhongMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.88, side: THREE.DoubleSide, shininess: 110, emissive: 0x1d4ed8, emissiveIntensity: 0.34 });
    const wMatBot = new THREE.MeshPhongMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.88, side: THREE.DoubleSide, shininess: 95, emissive: 0xd97706, emissiveIntensity: 0.3 });
    [-1, 1].forEach(side => {
      const fw = new THREE.Mesh(new THREE.CircleGeometry(1.18, 22), wMatTop);
      fw.scale.set(1.25, 0.78, 1);
      fw.rotation.x = -Math.PI / 2;
      fw.rotation.y = side * 0.25;
      fw.position.set(-0.35 + side * 1.15, 0.38, 0.35);
      fw.userData = { baseOpacity: 0.88, baseEmissive: 0.34, explodeVec: new THREE.Vector3(side * 0.95, 0.85, 0.4) };
      group.add(fw);
      wingMeshes.push(fw);

      const hw = new THREE.Mesh(new THREE.CircleGeometry(0.88, 20), wMatBot);
      hw.scale.set(1.05, 0.85, 1);
      hw.rotation.x = -Math.PI / 2;
      hw.rotation.y = side * 0.22;
      hw.position.set(-0.35 + side * 0.88, 0.32, -0.68);
      hw.userData = { baseOpacity: 0.88, baseEmissive: 0.3, explodeVec: new THREE.Vector3(side * 0.85, 0.55, -0.65) };
      group.add(hw);
      wingMeshes.push(hw);
    });

    // Crisalide verde (العذراء داخل شرنقة) di fiancu per illustrà a metamorfosi cumpleta
    const pupa = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 22, 18),
      new THREE.MeshPhongMaterial({ color: 0x22c55e, transparent: true, opacity: 0.94, emissive: 0x15803d, emissiveIntensity: 0.32 })
    );
    pupa.scale.set(0.75, 1.55, 0.75);
    pupa.position.set(1.95, -0.35, -0.25);
    pupa.userData = { baseOpacity: 0.94, baseEmissive: 0.32, explodeVec: new THREE.Vector3(0.95, -0.65, -0.4) };
    group.add(pupa);

    return [
      { key: "wings", label: "الأجنحة الكايتينية والحراشف", desc: "تغطي أجنحة الفراش حراشف دقيقة تعكس ضوءاً مستقطباً لجذب التزاوج، وتضرب الأجنحة على شكل الرقم (8).", meshes: wingMeshes },
      { key: "proboscis", label: "الفم الأنبوبي الملتف (الأصفر)", desc: "تنفرد لفات أنبوب التغذي وتمتد للحصول على الرحيق من الأزهار (س4 في الاختبار المقنن ص 242).", meshes: [proboscis] },
      { key: "body", label: "الجسم المقسم (رأس وصدر وبطن)", desc: "تحوي الفراشة البالغة ثلاث مناطق واضحة بينما كانت يرقتها (اليسروع) بقطع كثيرة.", meshes: [body] },
      { key: "pupa", label: "العذراء داخل الشرنقة (الخضراء)", desc: "المرحلة الثالثة في التحول الكامل (بيضة ← يسروع ← عذراء لا تتغذى ← فراشة بالغة).", meshes: [pupa] }
    ];
  }

  if (typeof MODEL_CATALOG !== "undefined") {
    MODEL_CATALOG.insect_3d = {
      name: "الحشرة 3D (التقسيم وملبيجي)",
      title: "تشريح الحشرة — رأس وصدر وبطن، أجنحة، ثغور تنفسية، وأنابيب ملبيجي",
      cameraZ: 6.2,
      builder: buildInsectModel
    };
    MODEL_CATALOG.lobster_3d = {
      name: "جراد البحر (القشريات 3D)",
      title: "القشريات — الرأس-صدر، القدمان الكلابيتان، أرجل المشي، والعوامات القدمية",
      cameraZ: 6.3,
      builder: buildLobsterModel
    };
    MODEL_CATALOG.spider_3d = {
      name: "العنكبوت (العنكبيات 3D)",
      title: "العنكبيات — اللواقط الفمية، اللوامس القدمية، 8 أرجل، الرئات الكتبية، والمغازل",
      cameraZ: 6.2,
      builder: buildSpiderModel
    };
    MODEL_CATALOG.butterfly_3d = {
      name: "الفراشة والتحول الكامل 3D",
      title: "الفراشة — الأجنحة بالحراشف، الفم الأنبوبي الملتف، والعذراء داخل الشرنقة",
      cameraZ: 6.2,
      builder: buildButterflyModel
    };
  }

  /* ==================== 2. Ottu figure scientifiche di u libru (SVG) ==================== */
  const CH8_FIGURES = {
    respArthropods: {
      ref: "الشكل ٨-٦ · ص 220",
      title: "التراكيب التنفسية الثلاثة في المفصليات",
      desc: "خياشيم في المفصليات المائية (جراد البحر)، قصبات هوائية في الخنافس والحشرات، ورئات كتبية في العناكب عبر الثغور التنفسية.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="10" y="14" width="126" height="172" rx="13" fill="#0d2a3d" stroke="#38bdf8"/>
        <text x="73" y="38" fill="#7dd3fc" font-size="12">1. الخياشيم (مائية)</text>
        <path d="M46 66 Q73 56 100 66 M46 82 Q73 72 100 82 M46 98 Q73 88 100 98" fill="none" stroke="#60a5fa" stroke-width="4"/>
        <text x="73" y="130" fill="#fff" font-size="10.5">جراد البحر والقشريات</text>
        <text x="73" y="150" fill="#bae6fd" font-size="10">مساحة سطح كبيرة</text>
        <text x="73" y="168" fill="#7dd3fc" font-size="10">لتبادل الغازات بالماء</text>

        <rect x="147" y="14" width="126" height="172" rx="13" fill="#083024" stroke="#10b981"/>
        <text x="210" y="38" fill="#6ee7b7" font-size="12">2. القصبات الهوائية</text>
        <path d="M210 105 L210 74 M210 74 L182 58 M210 74 L238 58 M196 66 L186 78 M224 66 L234 78" stroke="#34d399" stroke-width="3.5" stroke-linecap="round"/>
        <text x="210" y="130" fill="#fff" font-size="10.5">الخنافس والحشرات</text>
        <text x="210" y="150" fill="#d1fae5" font-size="10">عبر الثغور التنفسية</text>
        <text x="210" y="168" fill="#6ee7b7" font-size="10">مباشرة إلى العضلات</text>

        <rect x="284" y="14" width="126" height="172" rx="13" fill="#2e1638" stroke="#a855f7"/>
        <text x="347" y="38" fill="#d8b4fe" font-size="12">3. الرئات الكتبية</text>
        <rect x="316" y="60" width="62" height="8" rx="2" fill="#c084fc"/>
        <rect x="316" y="73" width="62" height="8" rx="2" fill="#a855f7"/>
        <rect x="316" y="86" width="62" height="8" rx="2" fill="#c084fc"/>
        <rect x="316" y="99" width="62" height="8" rx="2" fill="#a855f7"/>
        <text x="347" y="130" fill="#fff" font-size="10.5">العناكب</text>
        <text x="347" y="150" fill="#f3e8ff" font-size="10">ثنيات كصفحات الكتاب</text>
        <text x="347" y="168" fill="#d8b4fe" font-size="10">عبر الثغور التنفسية</text>
      </svg>`
    },
    muscleAttachFig: {
      ref: "الشكل ٨-٩ (ص 223) والشكل ٨-١ (ص 216)",
      title: "ارتباط العضلات بالهيكل (المفصليات مقابل الإنسان) ونسب المفصليات",
      desc: "في المفصليات ترتبط العضلات بالسطح الداخلي للهيكل الخارجي وتعتمد قوتها على معدل السيالات العصبية.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="8" y="12" width="196" height="176" rx="14" fill="#2c1d0d" stroke="#f59e0b"/>
        <text x="106" y="34" fill="#fcd34d" font-size="12">في المفصليات (هيكل خارجي)</text>
        <path d="M62 56 L62 108 L82 152 M150 56 L150 108 L130 152" fill="none" stroke="#92400e" stroke-width="8" stroke-linecap="round"/>
        <ellipse cx="92" cy="94" rx="10" ry="30" fill="#ef4444"/><ellipse cx="120" cy="94" rx="10" ry="30" fill="#ef4444"/>
        <text x="106" y="168" fill="#fef3c7" font-size="10">العضلات بالداخل + قوة حسب معدل السيالات</text>

        <rect x="216" y="12" width="196" height="176" rx="14" fill="#0d2a3d" stroke="#38bdf8"/>
        <text x="314" y="34" fill="#7dd3fc" font-size="12">في الإنسان (هيكل عظمي داخلي)</text>
        <line x1="314" y1="56" x2="314" y2="148" stroke="#e2e8f0" stroke-width="14" stroke-linecap="round"/>
        <ellipse cx="292" cy="94" rx="10" ry="32" fill="#ef4444"/><ellipse cx="336" cy="94" rx="10" ry="32" fill="#ef4444"/>
        <text x="314" y="168" fill="#e0f2fe" font-size="10">العضلات بالخارج + قوة حسب عدد الألياف</text>
      </svg>`
    },
    arthropodGroupsFig: {
      ref: "الجدول ٨-١ · ص 224",
      title: "المقارنة البصرية السريعة لمجموعات المفصليات الأربع",
      desc: "احفظ عدد قرون الاستشعار ومناطق الجسم والأرجل للتمييز الفوري بين القشريات والعنكبيات والحشرات وعديدات الأرجل.",
      svg: `<svg viewBox="0 0 420 205" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="10" y="12" width="194" height="86" rx="12" fill="#0d2a3d" stroke="#38bdf8"/>
        <text x="107" y="34" fill="#7dd3fc" font-size="12">1. القشريات (سرطان وجراد البحر)</text>
        <text x="107" y="55" fill="#fff" font-size="10.5">زوجان من قرون الاستشعار</text>
        <text x="107" y="74" fill="#bae6fd" font-size="10">رأس-صدر + بطن · 5 أزواج أقدام + عوامات</text>

        <rect x="216" y="12" width="194" height="86" rx="12" fill="#351320" stroke="#f43f5e"/>
        <text x="313" y="34" fill="#fda4af" font-size="12">2. العنكبيات (العنكبوت والعقرب)</text>
        <text x="313" y="55" fill="#fff" font-size="10.5">لا توجد قرون استشعار (صفر)</text>
        <text x="313" y="74" fill="#fecdd3" font-size="10">رأس-صدر + بطن · لواقط + لوامس + 4 مشي</text>

        <rect x="10" y="108" width="194" height="86" rx="12" fill="#083024" stroke="#10b981"/>
        <text x="107" y="130" fill="#6ee7b7" font-size="12">3. الحشرات (اليعسوب والجراد)</text>
        <text x="107" y="151" fill="#fff" font-size="10.5">زوج واحد من قرون الاستشعار</text>
        <text x="107" y="170" fill="#d1fae5" font-size="10">رأس + صدر + بطن · 3 أزواج أرجل + أجنحة</text>

        <rect x="216" y="108" width="194" height="86" rx="12" fill="#2c1d0d" stroke="#f59e0b"/>
        <text x="313" y="130" fill="#fcd34d" font-size="12">4. ذوات الأرجل المئة والألف</text>
        <text x="313" y="151" fill="#fff" font-size="10.5">المئة: زوج/قطعة + مخالب سامة</text>
        <text x="313" y="170" fill="#fef3c7" font-size="10">الألف: زوجان/بطن + زوج/صدر (أعشاب)</text>
      </svg>`
    },
    ksaScorpionsFig: {
      ref: "ص 227 – 228",
      title: "العقارب في المملكة العربية السعودية (24 نوعاً) وسرطان حذاء الفرس",
      desc: "تنتشر في المملكة 24 نوعاً من العقارب تتبع فصيلتين (Scorpionidae و Buthidae)، ويتبع سرطان حذاء الفرس البحري العنكبيات.",
      svg: `<svg viewBox="0 0 420 198" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="8" y="12" width="246" height="174" rx="14" fill="#2c1810" stroke="#f97316"/>
        <text x="131" y="34" fill="#fdba74" font-size="12">عقارب المملكة العربية السعودية (~24 نوعاً)</text>
        <rect x="24" y="48" width="102" height="44" rx="8" fill="#451a03"/><text x="75" y="67" fill="#fef3c7" font-size="10.5">فصيلة Buthidae</text><text x="75" y="83" fill="#fde047" font-size="11">17 نوعاً</text>
        <rect x="136" y="48" width="102" height="44" rx="8" fill="#451a03"/><text x="187" y="67" fill="#fef3c7" font-size="10.5">Scorpionidae</text><text x="187" y="83" fill="#fde047" font-size="11">7 أنواع</text>
        <text x="131" y="118" fill="#fca5a5" font-size="10.5">شديدة السمية: العقرب الأسود (Androctonus)</text>
        <text x="131" y="139" fill="#fde68a" font-size="10.5">أشهرها: عقرب فاشون الأصفر والعقرب العربي</text>
        <text x="131" y="160" fill="#a7f3d0" font-size="10.5">ضعيفة السمية: العقرب الجزار (Hemiscorpio)</text>

        <rect x="264" y="12" width="148" height="174" rx="14" fill="#0d2a3d" stroke="#38bdf8"/>
        <text x="338" y="34" fill="#7dd3fc" font-size="11.5">سرطان حذاء الفرس</text>
        <path d="M294 98 A44 42 0 1 1 382 98 Z" fill="#1e3a5f" stroke="#60a5fa" stroke-width="2.5"/>
        <line x1="338" y1="98" x2="338" y2="146" stroke="#93c5fd" stroke-width="4" stroke-linecap="round"/>
        <text x="338" y="164" fill="#e0f2fe" font-size="9.5">هيكل ثقيل غير مقسم</text>
        <text x="338" y="179" fill="#bae6fd" font-size="9.5">زوائد خلفية للحفر والسباحة</text>
      </svg>`
    },
    mouthpartsFig: {
      ref: "الجدول ٨-٢ · ص 230",
      title: "تكيفات أجزاء فم الحشرات الأربع حسب نوع الغذاء",
      desc: "أنبوبي للرحيق (الفراش)، إسفنجي للعق السوائل (الذباب)، ثاقب-ماص للدم والعصارة (البعوض)، وقارض للتمزيق (الجراد والنمل).",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="10" y="12" width="194" height="82" rx="12" fill="#171636" stroke="#8b5cf6"/>
        <text x="107" y="34" fill="#d8b4fe" font-size="12">1. أنبوبي (الفراش والعث)</text>
        <text x="107" y="56" fill="#fff" font-size="10.5">لفات أنبوبية تنفرد للرحيق</text>
        <text x="107" y="76" fill="#c4b5fd" font-size="10">سؤال المقنن س4 ص 242 ✓</text>

        <rect x="216" y="12" width="194" height="82" rx="12" fill="#0d2a3d" stroke="#38bdf8"/>
        <text x="313" y="34" fill="#7dd3fc" font-size="12">2. إسفنجي (الذباب المنزلي)</text>
        <text x="313" y="56" fill="#fff" font-size="10.5">جزء طري يلعق ويلحس السوائل</text>
        <text x="313" y="76" fill="#bae6fd" font-size="10">وذبابة الفاكهة</text>

        <rect x="10" y="106" width="194" height="82" rx="12" fill="#351320" stroke="#f43f5e"/>
        <text x="107" y="128" fill="#fda4af" font-size="12">3. ثاقب / ماص (البعوض)</text>
        <text x="107" y="150" fill="#fff" font-size="10.5">إبرة تخترق الجلد أو الجذر</text>
        <text x="107" y="170" fill="#fecdd3" font-size="10">النطاطة · البقة المنتنة · البراغيث</text>

        <rect x="216" y="106" width="194" height="82" rx="12" fill="#083024" stroke="#10b981"/>
        <text x="313" y="128" fill="#6ee7b7" font-size="12">4. قارض (الجراد والخنافس)</text>
        <text x="313" y="150" fill="#fff" font-size="10.5">فك علوي يقطع ويمزق الأنسجة</text>
        <text x="313" y="170" fill="#a7f3d0" font-size="10">النمل · النحل (قارض لاعق)</text>
      </svg>`
    },
    metamorphosisFig: {
      ref: "الشكل ٨-١٧ · ص 232",
      title: "المقارنة بين التحول الكامل والتحول غير الكامل (الناقص)",
      desc: "التحول الكامل (4 مراحل بوجود العذراء داخل شرنقة) يمنع تنافس البالغة ويرقتها؛ وغير الكامل (3 مراحل: بيضة ← حورية ← بالغة).",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="8" y="12" width="196" height="176" rx="14" fill="#082e24" stroke="#10b981"/>
        <text x="106" y="34" fill="#6ee7b7" font-size="12.5">التحول الكامل (4 مراحل)</text>
        <rect x="34" y="46" width="144" height="24" rx="7" fill="#065f46"/><text x="106" y="62" fill="#fff" font-size="10.5">1. بيضة ← 2. يسروع (يرقة)</text>
        <text x="106" y="83" fill="#34d399" font-size="13">↓</text>
        <rect x="34" y="88" width="144" height="28" rx="7" fill="#047857" stroke="#fde047"/><text x="106" y="106" fill="#fef08a" font-size="10.5">3. عذراء داخل شرنقة (راحة)</text>
        <text x="106" y="129" fill="#34d399" font-size="13">↓</text>
        <rect x="34" y="134" width="144" height="24" rx="7" fill="#065f46"/><text x="106" y="150" fill="#fff" font-size="10.5">4. حشرة بالغة (فراش · نحل · خنفساء)</text>

        <rect x="216" y="12" width="196" height="176" rx="14" fill="#2c1d0d" stroke="#f59e0b"/>
        <text x="314" y="34" fill="#fcd34d" font-size="12.5">التحول غير الكامل (3 مراحل)</text>
        <rect x="242" y="46" width="144" height="24" rx="7" fill="#78350f"/><text x="314" y="62" fill="#fff" font-size="10.5">1. بيضة</text>
        <text x="314" y="83" fill="#fbbf24" font-size="13">↓</text>
        <rect x="242" y="88" width="144" height="28" rx="7" fill="#92400e" stroke="#fde68a"/><text x="314" y="106" fill="#fef3c7" font-size="10.5">2. حورية + عدة انسلاخات</text>
        <text x="314" y="129" fill="#fbbf24" font-size="13">↓</text>
        <rect x="242" y="134" width="144" height="24" rx="7" fill="#78350f"/><text x="314" y="150" fill="#fff" font-size="10.5">3. بالغة مجنحة (جراد · يعسوب)</text>
      </svg>`
    },
    forensicFlyFig: {
      ref: "إثراء علمي · ص 235",
      title: "منحنى نمو يرقة الذبابة السرؤ (Lucilia sericata) في علم الحشرات الجنائي",
      desc: "ترتفع سرعة نمو اليرقة بارتفاع درجة الحرارة؛ وعند 22°C يبلغ طول اليرقة 6 ملم بعد نحو 2.5 إلى 3 أيام من الوفاة.",
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-weight="700">
        <line x1="48" y1="168" x2="392" y2="168" stroke="#94a3b8" stroke-width="2"/>
        <line x1="48" y1="26" x2="48" y2="168" stroke="#94a3b8" stroke-width="2"/>
        <text x="220" y="191" fill="#cbd5e1" font-size="11" text-anchor="middle">الوقت بعد الفقس (الأيام)</text>
        <text x="18" y="98" fill="#cbd5e1" font-size="10.5" transform="rotate(-90 18 98)" text-anchor="middle">طول اليرقة (mm)</text>

        <path d="M48 160 L96 42 L152 96" fill="none" stroke="#ef4444" stroke-width="3"/><text x="98" y="36" fill="#fca5a5" font-size="10.5">34°C</text>
        <path d="M48 160 L158 40 L234 94" fill="none" stroke="#fbbf24" stroke-width="3.2"/><text x="160" y="34" fill="#fde047" font-size="10.5">22°C</text>
        <path d="M48 160 L254 44 L344 102" fill="none" stroke="#38bdf8" stroke-width="3"/><text x="256" y="38" fill="#7dd3fc" font-size="10.5">17°C</text>

        <circle cx="102" cy="118" r="6" fill="#10b981" stroke="#fff" stroke-width="2"/>
        <line x1="48" y1="118" x2="102" y2="118" stroke="#10b981" stroke-dasharray="4 3"/>
        <line x1="102" y1="118" x2="102" y2="168" stroke="#10b981" stroke-dasharray="4 3"/>
        <text x="114" y="122" fill="#6ee7b7" font-size="10.5">6mm عند 22°C ≈ 2.5–3 أيام ✓</text>
      </svg>`
    },
    locustSwarmFig: {
      ref: "أسئلة المستندات (ص 241) والمقالي (ص 243)",
      title: "خريطة حساسية الجراد لتكوين الأسراب + حدود حجم المفصليات",
      desc: "ملامسة الأرجل الخلفية تحفز السلوك الاجتماعي بنسبة 76–100%؛ ولا تصبح المفصليات عملاقة لثقل الهيكل الخارجي وحدود القصبات.",
      svg: `<svg viewBox="0 0 420 198" xmlns="http://www.w3.org/2000/svg" font-weight="700" text-anchor="middle">
        <rect x="8" y="12" width="200" height="174" rx="14" fill="#2b1420" stroke="#f43f5e"/>
        <text x="108" y="34" fill="#fda4af" font-size="11.5">حساسية اللمس بالجراد (ص 241)</text>
        <rect x="24" y="50" width="168" height="32" rx="8" fill="#be123c"/><text x="108" y="70" fill="#fff" font-size="11">الأرجل الخلفية: 76%–100% ✓</text>
        <rect x="24" y="92" width="168" height="30" rx="8" fill="#92400e"/><text x="108" y="111" fill="#fef3c7" font-size="10.5">الصدر: 26%–50%</text>
        <rect x="24" y="132" width="168" height="30" rx="8" fill="#1e293b"/><text x="108" y="151" fill="#cbd5e1" font-size="10">البطن وأجزاء أخرى: 0%–25%</text>

        <rect x="218" y="12" width="194" height="174" rx="14" fill="#082e24" stroke="#10b981"/>
        <text x="315" y="34" fill="#6ee7b7" font-size="11.5">لماذا لا توجد مفصليات عملاقة؟</text>
        <text x="315" y="68" fill="#fff" font-size="10.5">1. ثقل الهيكل الخارجي الكايتيني</text>
        <text x="315" y="98" fill="#d1fae5" font-size="10.5">2. محدودية القصبات الهوائية</text>
        <text x="315" y="114" fill="#a7f3d0" font-size="9.5">في إيصال الأكسجين للعمق</text>
        <text x="315" y="144" fill="#fef08a" font-size="10.5">3. السحق بالجاذبية أثناء الانسلاخ</text>
        <text x="315" y="172" fill="#6ee7b7" font-size="9.5">(إجابة السؤال المقالي س12 ص 243)</text>
      </svg>`
    }
  };

  /* ==================== 3. Quattru laboratorii interattivi per u Capitulu 8 ==================== */
  function mountCh8Lesson1Lab(el) {
    const animals = [
      { name: "جراد البحر (مائي)", resp: "خياشيم", exc: "نفريديا متحورة", body: "رأس-صدر + بطن", extra: "هيكله الخارجي مدعّم بأملاح الكالسيوم ويحتاج مطرقة لتحطيمه." },
      { name: "الخنفساء والمن (حشرة)", resp: "قصبات هوائية + ثغور تنفسية", exc: "أنابيب ملبيجي (بالبطن)", body: "رأس + صدر + بطن", extra: "رش الزيت على حشرة المن يسد ثغورها التنفسية فتختنق وتموت (س10 ص 239)." },
      { name: "العنكبوت (عنكبي)", resp: "رئات كتبية + ثغور تنفسية", exc: "أنابيب ملبيجي", body: "رأس-صدر + بطن", extra: "الرئات الكتبية تحوي ثنيات تشبه صفحات الكتاب لزيادة مساحة تبادل الغازات." },
      { name: "صرصور الليل والجندب", resp: "قصبات هوائية + ثغور تنفسية", exc: "أنابيب ملبيجي", body: "رأس + صدر + بطن", extra: "الطبلة (السمع) على الأرجل الأمامية في صرصور الليل، وعلى البطن في الجندب، وعلى الصدر في العث!" }
    ];
    let i = 0;
    function draw() {
      const a = animals[i];
      el.innerHTML = `
        <div class="blab-controls">
          ${animals.map((x, idx) => `<button type="button" class="blab-btn ${idx === i ? "active" : ""}" data-a="${idx}">${x.name}</button>`).join("")}
        </div>
        <div class="blab-metrics">
          <div class="blab-metric"><span>جهاز التنفس</span><strong style="font-size:13.5px;">${a.resp}</strong></div>
          <div class="blab-metric"><span>جهاز الإخراج</span><strong style="font-size:13.5px;">${a.exc}</strong></div>
          <div class="blab-metric"><span>مناطق الجسم</span><strong style="font-size:13.5px;">${a.body}</strong></div>
        </div>
        <div class="blab-note"><strong>ملاحظة اختبارية:</strong> ${a.extra}</div>
      `;
      el.querySelectorAll("[data-a]").forEach(b => { b.onclick = () => { i = Number(b.dataset.a); draw(); }; });
    }
    draw();
  }

  function mountCh8Lesson2Lab(el) {
    const tests = [
      { clue: "مفصلي له زوجان من قرون الاستشعار، وفكوك تتحرك جانبياً، وخمسة أزواج من الأقدام (أولها كلابيتان) وعوامات قدمية:", ans: "القشريات", why: "صحيح! زوجا قرون الاستشعار والعوامات القدمية والقدم الكلابية تميّز القشريات (جراد وسرطان البحر)." },
      { clue: "مفصلي بتربة الغابة جسمه من جزأين، بلا قرون استشعار، والزوج الثاني من زوائده كبير كالكماشات:", ans: "العنكبيات (العقرب)", why: "أحسنت! اللوامس القدمية في العقارب تتحور إلى كماشات كبيرة، ولا توجد قرون استشعار (س17 ص 240)." },
      { clue: "طفيلي يمتص الدم وينقل بكتيريا مرض اللايم وحمّى جبال روكي المنقطة للإنسان:", ans: "العنكبيات (القراد)", why: "ممتاز! القراد طفيلي يتبع العنكبيات وينقل مرض اللايم وحمى جبال روكي المنقطة." },
      { clue: "حيوان بحري هيكله الخارجي ثقيل غير مقسم يشبه حذاء الحصان وزوائده الخلفية صفائح للحفر والسباحة:", ans: "العنكبيات (حذاء الفرس)", why: "صحيح! سرطان حذاء الفرس يتبع مجموعة العنكبيات وأشباهها ويضع بيضه في رمل الشاطئ." },
      { clue: "مفصلي طويل الجسم بطيء الحركة آكل أعشاب له زوجان من الأرجل بكل قطعة بطنية وزوج بكل قطعة صدرية:", ans: "ذوات الأرجل الألف", why: "صحيح! ذوات الأرجل الألف (مزدوجة الأرجل) لها زوجان بكل قطعة بالبطن بخلاف ذوات الأرجل المئة." }
    ];
    const opts = ["القشريات", "العنكبيات (العقرب)", "العنكبيات (القراد)", "العنكبيات (حذاء الفرس)", "ذوات الأرجل الألف"];
    let i = 0, score = 0, locked = false;

    function draw() {
      const t = tests[i];
      el.innerHTML = `
        <div class="blab-box">
          <div style="font-size:14.5px;font-weight:800;color:#10b981;margin-bottom:8px;">🔬 عينة الفحص (${i + 1}/${tests.length}) — نتيجتك: ${score}</div>
          <p style="margin:0 0 12px;font-size:14px;line-height:1.7;">${t.clue}</p>
          <div class="blab-controls">${opts.map(o => `<button type="button" class="blab-btn" data-o="${o}">${o}</button>`).join("")}</div>
          <div class="blab-note" id="c8l2Note">حدّد المجموعة التصنيفية الصحيحة اعتماداً على الزوائد ومناطق الجسم.</div>
        </div>
      `;
      el.querySelectorAll("[data-o]").forEach(b => {
        b.onclick = () => {
          if (locked) return;
          locked = true;
          const ok = b.dataset.o === t.ans;
          if (ok) score++;
          b.classList.add("active");
          el.querySelector("#c8l2Note").innerHTML = `
            <strong>${ok ? "✅ تصنيف صحيح!" : `❌ الصحيح هو «${t.ans}»:`}</strong> ${t.why}
            <div style="margin-top:10px;"><button type="button" class="blab-btn active" id="c8l2Nxt">${i + 1 < tests.length ? "العينة التالية ←" : "إعادة الفحص ↺"}</button></div>
          `;
          el.querySelector("#c8l2Nxt").onclick = () => {
            locked = false;
            if (i + 1 < tests.length) i++; else { i = 0; score = 0; }
            draw();
          };
        };
      });
    }
    draw();
  }

  function mountCh8Lesson3Lab(el) {
    el.innerHTML = `
      <div class="blab-controls">
        <button type="button" class="blab-btn active" data-t="meta">مقارن التحول الكامل والناقص</button>
        <button type="button" class="blab-btn" data-t="math">حاسبة عدد أنواع الحشرات (س6 ص 234)</button>
      </div>
      <div id="c8l3Body"></div>
    `;
    const body = el.querySelector("#c8l3Body");

    function renderMeta() {
      let type = "complete";
      function draw() {
        const isComp = type === "complete";
        body.innerHTML = `
          <div class="blab-controls">
            <button type="button" class="blab-btn ${isComp ? "active" : ""}" data-m="complete">🦋 التحول الكامل (الفراش · النحل · الخنفساء)</button>
            <button type="button" class="blab-btn ${!isComp ? "active" : ""}" data-m="incomplete">🦗 التحول غير الكامل (الجراد · اليعسوب · النمل الأبيض)</button>
          </div>
          <div class="blab-metrics">
            <div class="blab-metric"><span>عدد المراحل</span><strong>${isComp ? "4 مراحل" : "3 مراحل"}</strong></div>
            <div class="blab-metric"><span>الطور غير البالغ</span><strong>${isComp ? "يسروع (يرقة) + عذراء" : "حورية (بلا أجنحة كاملة)"}</strong></div>
            <div class="blab-metric"><span>التنافس على الغذاء</span><strong>${isComp ? "معدوم (غذاء مختلف) ✓" : "موجود جزئياً"}</strong></div>
          </div>
          <div class="blab-note">${isComp
            ? "<strong>مراحل التحول الكامل:</strong> بيضة ← يسروع (قارض يتغذى بشراهة) ← عذراء داخل شرنقة (مرحلة راحة لا تتغذى) ← حشرة بالغة. فائدته الكبرى منع التنافس بين اليرقات والبالغات على الغذاء."
            : "<strong>مراحل التحول غير الكامل (الناقص):</strong> بيضة ← حورية (تشبه البالغة لكنها غير ناضجة جنسياً وتفتقر للأجنحة الكاملة) ← عدة انسلاخات ← حشرة بالغة مجنحة (لا توجد مرحلة عذراء!)."}</div>
        `;
        body.querySelectorAll("[data-m]").forEach(b => { b.onclick = () => { type = b.dataset.m; draw(); }; });
      }
      draw();
    }

    function renderMath() {
      body.innerHTML = `
        <div class="blab-metrics" style="margin-top:0;">
          <div class="blab-metric"><span>الحيوانات المعروفة</span><strong>1.75 مليون</strong></div>
          <div class="blab-metric"><span>المفصليات (¾ = 75%)</span><strong>1.3125 مليون</strong></div>
          <div class="blab-metric"><span>الحشرات (80% من المفصليات)</span><strong style="color:#fbbf24;">1.05 مليون نوع</strong></div>
        </div>
        <div class="blab-note"><strong>حل سؤال الرياضيات في الأحياء (س6 ص 234):</strong> نضرب 1.75 مليون × 0.75 = 1.3125 مليون مفصلي، ثم نضرب 1.3125 × 0.80 = <strong>1.05 مليون نوع من الحشرات</strong> (أي 60% من جميع أنواع الحيوانات المعروفة!).</div>
      `;
    }

    el.querySelectorAll("[data-t]").forEach(btn => {
      btn.onclick = () => {
        el.querySelectorAll("[data-t]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        if (btn.dataset.t === "meta") renderMeta();
        else renderMath();
      };
    });
    renderMeta();
  }

  function mountCh8RevLab(el) {
    let temp = 22;
    let len = 6;
    const speeds = { 17: 1.55, 20: 2.05, 22: 2.3, 28: 3.6, 34: 5.1 };
    function draw() {
      const days = Math.max(0.5, (len / speeds[temp])).toFixed(1);
      el.innerHTML = `
        <div class="blab-controls">
          ${[17, 20, 22, 28, 34].map(t => `<button type="button" class="blab-btn ${temp === t ? "active" : ""}" data-tp="${t}">🌡️ ${t}°C</button>`).join("")}
        </div>
        <div class="blab-slider-row">
          <label><span>طول يرقة الذبابة السرؤ (Lucilia sericata) المقاس في مسرح الجريمة</span><strong>${len} mm</strong></label>
          <input type="range" class="blab-slider" id="frLen" min="2" max="15" step="1" value="${len}">
        </div>
        <div class="blab-metrics">
          <div class="blab-metric"><span>درجة الحرارة</span><strong>${temp}°C</strong></div>
          <div class="blab-metric"><span>طول اليرقة</span><strong>${len} mm</strong></div>
          <div class="blab-metric"><span>الزمن التقديري منذ الوفاة</span><strong style="color:#fbbf24;">~${days} يوم</strong></div>
        </div>
        <div class="blab-note">
          ${temp === 22 && len === 6
            ? "<strong>حل مسألة الإثراء العلمي (ص 235):</strong> عند حرارة <strong>22°C</strong> وطول يرقة <strong>6 mm</strong> يكون قد مرّ على الوفاة قرابة <strong>2.5 إلى 3 أيام</strong>!"
            : "كلما ارتفعت درجة الحرارة أسرعت يرقات الذبابة السرؤ في النمو والانسلاخ؛ ويقف هذا العلم عاجزاً في الشتاء شديد البرودة أو عند دفن الجثة عميقاً أو تجميدها."}
        </div>
      `;
      el.querySelectorAll("[data-tp]").forEach(b => { b.onclick = () => { temp = Number(b.dataset.tp); draw(); }; });
      el.querySelector("#frLen").addEventListener("input", (e) => { len = Number(e.target.value); draw(); });
    }
    draw();
  }

  /* ==================== 4. Cunnissione autumatica cù e lezziò di u Capitulu 8 ==================== */
  const CH8_CONFIG = {
    "8-1": {
      figures: ["respArthropods", "muscleAttachFig"],
      simTitle: "مستكشف أجهزة التنفس والإخراج في المفصليات (الشكل ٨-٦ و ٨-٧)",
      simDesc: "قارن بين التراكيب التنفسية والإخراجية ومناطق الجسم في المفصليات المائية واليابسة.",
      mountSim: mountCh8Lesson1Lab
    },
    "8-2": {
      figures: ["arthropodGroupsFig", "ksaScorpionsFig"],
      simTitle: "مختبر تصنيف مجموعات المفصليات الأربع (الجدول ٨-١)",
      simDesc: "افحص 5 عينات من القشريات والعنكبيات وعديدات الأرجل وصنّفها اعتماداً على قرون الاستشعار والزوائد.",
      mountSim: mountCh8Lesson2Lab
    },
    "8-3": {
      figures: ["mouthpartsFig", "metamorphosisFig"],
      simTitle: "مقارن التحول الكامل والناقص + حاسبة أنواع الحشرات (ص 234)",
      simDesc: "قارن تفاعلياً بين مراحل التحول الكامل وغير الكامل، ثم راجع حساب 1.05 مليون نوع من الحشرات.",
      mountSim: mountCh8Lesson3Lab
    },
    "8-rev": {
      figures: ["forensicFlyFig", "locustSwarmFig"],
      simTitle: "مختبر عالم الحشرات الجنائي التفاعلي (الذبابة السرؤ — ص 235)",
      simDesc: "اختر درجة حرارة مسرح الجريمة وطول اليرقة لتقدير الزمن المنقضي على الوفاة وفق منحنى الكتاب.",
      mountSim: mountCh8RevLab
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

  function syncCh8Studio() {
    const mount3d = document.getElementById("viewer3dMount");
    if (!mount3d) return;
    const m = (window.location.hash || "").match(/lesson\/[^/]+\/([^/?#]+)/i);
    const lessonId = m ? decodeURIComponent(m[1]) : null;
    const cfg = CH8_CONFIG[lessonId];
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

    const figs = cfg.figures.map(k => CH8_FIGURES[k]).filter(Boolean);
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
    requestAnimationFrame(() => { pending = false; syncCh8Studio(); });
  };
  const start = () => {
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    window.addEventListener("hashchange", schedule);
    schedule();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();