const bio3dState = {
  animId: null,
  renderer: null,
  resizeHandler: null,
  autoRotate: true
};

function destroyBio3DViewer() {
  if (bio3dState.animId) {
    cancelAnimationFrame(bio3dState.animId);
    bio3dState.animId = null;
  }
  if (bio3dState.resizeHandler) {
    window.removeEventListener("resize", bio3dState.resizeHandler);
    bio3dState.resizeHandler = null;
  }
  if (bio3dState.renderer) {
    bio3dState.renderer.dispose();
    bio3dState.renderer = null;
  }
}

function initBio3DViewer(containerId, modelType, title) {
  destroyBio3DViewer();
  const host = document.getElementById(containerId);
  if (!host) return;

  if (typeof THREE === "undefined") {
    host.innerHTML = `<div class="viewer3d-card"><p>تعذّر تحميل محرك الـ 3D. تأكد من اتصالك بالإنترنت.</p></div>`;
    return;
  }

  bio3dState.autoRotate = true;

  host.innerHTML = `
    <div class="viewer3d-card">
      <div class="viewer3d-head">
        <div>
          <span class="viewer3d-badge">مختبر 3D تفاعلي</span>
          <h4>${title || "مجسم ثلاثي الأبعاد"}</h4>
        </div>
        <div class="viewer3d-controls">
          <button class="v3d-btn" id="v3dToggleRot" title="إيقاف/تشغيل الدوران">⏸ إيقاف</button>
          <button class="v3d-btn" id="v3dZoomIn" title="تكبير">+</button>
          <button class="v3d-btn" id="v3dZoomOut" title="تصغير">-</button>
          <button class="v3d-btn" id="v3dReset" title="إعادة ضبط">↺</button>
        </div>
      </div>

      <div class="viewer3d-stage" id="v3dStage">
        <span class="viewer3d-hint">اسحب بإصبعك أو الماوس لتدوير المجسم 360°</span>
      </div>

      <div class="viewer3d-parts" id="v3dParts"></div>
      <div class="viewer3d-info" id="v3dInfo">اضغط على أي جزء بالأعلى لتمييزه داخل المجسم وقراءة وظيفته.</div>
    </div>
  `;

  const stage = document.getElementById("v3dStage");
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(45, stage.clientWidth / stage.clientHeight, 0.1, 100);
  camera.position.set(0, 0.3, 6.2);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(stage.clientWidth, stage.clientHeight);
  stage.appendChild(renderer.domElement);
  bio3dState.renderer = renderer;

  // إضاءة علمية متوازنة
  scene.add(new THREE.AmbientLight(0xffffff, 0.65));
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.95);
  dirLight.position.set(5, 6, 7);
  scene.add(dirLight);
  const rimLight = new THREE.PointLight(0x34d399, 0.9, 20);
  rimLight.position.set(-5, -3, 4);
  scene.add(rimLight);

  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  const parts = modelType === "dna" ? buildDnaModel(rootGroup) : buildCellModel(rootGroup);

  // بناء أزرار الأجزاء التفاعلية
  const partsBar = document.getElementById("v3dParts");
  const infoBox = document.getElementById("v3dInfo");

  const allParts = [
    { key: "all", label: "عرض الكل", desc: "اسحب المجسم لتدويره من جميع الزوايا، أو اختر جزءاً محدداً للتركيز عليه." },
    ...parts
  ];

  partsBar.innerHTML = allParts
    .map((p, idx) => `<button class="part-chip ${idx === 0 ? "active" : ""}" data-key="${p.key}">${p.label}</button>`)
    .join("");

  function selectPart(key) {
    partsBar.querySelectorAll(".part-chip").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.key === key);
    });

    const chosen = allParts.find(p => p.key === key);
    if (chosen) infoBox.innerHTML = `<strong>${chosen.label}:</strong> ${chosen.desc}`;

    parts.forEach(part => {
      const isSelected = key === "all" || part.key === key;
      part.meshes.forEach(mesh => {
        const baseOp = mesh.userData.baseOpacity ?? 1;
        mesh.material.opacity = isSelected ? baseOp : Math.max(0.08, baseOp * 0.22);
        if (mesh.material.emissive) {
          mesh.material.emissiveIntensity = (key !== "all" && isSelected) ? 0.55 : (mesh.userData.baseEmissive ?? 0.15);
        }
      });
    });
  }

  partsBar.addEventListener("click", (e) => {
    const btn = e.target.closest(".part-chip");
    if (btn) selectPart(btn.dataset.key);
  });

  // السحب بالماوس أو اللمس على الجوال
  let isDragging = false;
  let prevX = 0;
  let prevY = 0;

  renderer.domElement.addEventListener("pointerdown", (e) => {
    isDragging = true;
    prevX = e.clientX;
    prevY = e.clientY;
    renderer.domElement.setPointerCapture(e.pointerId);
  });

  renderer.domElement.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dx = e.clientX - prevX;
    const dy = e.clientY - prevY;
    rootGroup.rotation.y += dx * 0.01;
    rootGroup.rotation.x = Math.max(-1.4, Math.min(1.4, rootGroup.rotation.x + dy * 0.01));
    prevX = e.clientX;
    prevY = e.clientY;
  });

  const endDrag = () => { isDragging = false; };
  renderer.domElement.addEventListener("pointerup", endDrag);
  renderer.domElement.addEventListener("pointercancel", endDrag);

  // أزرار التحكم
  document.getElementById("v3dToggleRot").onclick = (e) => {
    bio3dState.autoRotate = !bio3dState.autoRotate;
    e.target.textContent = bio3dState.autoRotate ? "⏸ إيقاف" : "▶ دوران";
  };
  document.getElementById("v3dZoomIn").onclick = () => {
    camera.position.z = Math.max(4.0, camera.position.z - 0.7);
  };
  document.getElementById("v3dZoomOut").onclick = () => {
    camera.position.z = Math.min(9.5, camera.position.z + 0.7);
  };
  document.getElementById("v3dReset").onclick = () => {
    rootGroup.rotation.set(0, 0, 0);
    camera.position.set(0, 0.3, 6.2);
    selectPart("all");
  };

  // التجاوب مع تغير حجم الشاشة
  bio3dState.resizeHandler = () => {
    if (!stage.clientWidth) return;
    camera.aspect = stage.clientWidth / stage.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(stage.clientWidth, stage.clientHeight);
  };
  window.addEventListener("resize", bio3dState.resizeHandler);

  // حلقة الحركة
  function animate() {
    bio3dState.animId = requestAnimationFrame(animate);
    if (bio3dState.autoRotate && !isDragging) {
      rootGroup.rotation.y += 0.0045;
    }
    renderer.render(scene, camera);
  }
  animate();
}

// مجسم 1: الخلية الحيوانية ثلاثية الأبعاد
function buildCellModel(group) {
  const membraneMat = new THREE.MeshPhongMaterial({
    color: 0x10b981, transparent: true, opacity: 0.22,
    shininess: 90, depthWrite: false, side: THREE.DoubleSide,
    emissive: 0x059669, emissiveIntensity: 0.15
  });
  const membrane = new THREE.Mesh(new THREE.SphereGeometry(2.1, 36, 28), membraneMat);
  membrane.userData = { baseOpacity: 0.22, baseEmissive: 0.15 };
  group.add(membrane);

  const wireMat = new THREE.MeshBasicMaterial({ color: 0x34d399, wireframe: true, transparent: true, opacity: 0.07 });
  const wire = new THREE.Mesh(new THREE.SphereGeometry(2.12, 18, 14), wireMat);
  wire.userData = { baseOpacity: 0.07 };
  group.add(wire);

  // النواة والنوية
  const nucleusMat = new THREE.MeshPhongMaterial({
    color: 0x8b5cf6, transparent: true, opacity: 0.88,
    emissive: 0x6d28d9, emissiveIntensity: 0.22, shininess: 70
  });
  const nucleus = new THREE.Mesh(new THREE.SphereGeometry(0.72, 32, 24), nucleusMat);
  nucleus.position.set(0, 0.12, 0);
  nucleus.userData = { baseOpacity: 0.88, baseEmissive: 0.22 };
  group.add(nucleus);

  const nucleolusMat = new THREE.MeshPhongMaterial({
    color: 0xe879f9, transparent: true, opacity: 0.95, emissive: 0xc026d3, emissiveIntensity: 0.25
  });
  const nucleolus = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), nucleolusMat);
  nucleolus.position.set(0.12, 0.16, 0.1);
  nucleolus.userData = { baseOpacity: 0.95, baseEmissive: 0.25 };
  group.add(nucleolus);

  // الميتوكوندريا
  const mitoMeshes = [];
  const mitoCoords = [
    [1.1, 0.55, 0.45, 0.5, 0.8],
    [-1.15, -0.45, 0.55, -0.4, 0.3],
    [0.55, -1.05, -0.65, 0.7, -0.5],
    [-0.75, 0.85, -0.75, 0.2, 1.1]
  ];
  mitoCoords.forEach(([x, y, z, rx, rz]) => {
    const mat = new THREE.MeshPhongMaterial({
      color: 0xf59e0b, transparent: true, opacity: 0.92,
      emissive: 0xd97706, emissiveIntensity: 0.2, shininess: 60
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), mat);
    m.scale.set(1.75, 0.82, 0.82);
    m.position.set(x, y, z);
    m.rotation.set(rx, 0, rz);
    m.userData = { baseOpacity: 0.92, baseEmissive: 0.2 };
    group.add(m);
    mitoMeshes.push(m);
  });

  // الرايبوسومات والفجوات
  const riboMeshes = [];
  const riboCoords = [
    [0.9, -0.2, 1.1], [-0.8, 0.3, 1.2], [0.2, 1.35, 0.6], [-0.4, -1.25, 0.7],
    [1.3, 0.1, -0.5], [-1.3, -0.1, -0.4], [0.4, 0.9, -1.1], [-0.9, -0.8, -0.9],
    [0.1, -0.6, 1.4], [-0.3, 1.1, -0.8], [0.8, -0.9, 0.4], [-1.0, 0.9, 0.3]
  ];
  riboCoords.forEach(([x, y, z]) => {
    const mat = new THREE.MeshPhongMaterial({
      color: 0x38bdf8, transparent: true, opacity: 0.9,
      emissive: 0x0284c7, emissiveIntensity: 0.2
    });
    const r = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), mat);
    r.position.set(x, y, z);
    r.userData = { baseOpacity: 0.9, baseEmissive: 0.2 };
    group.add(r);
    riboMeshes.push(r);
  });

  return [
    {
      key: "membrane",
      label: "الغشاء البلازمي",
      desc: "حاجز رقيق مرن يحيط بالخلية ويتحكم في دخول وخروج المواد للحفاظ على الاتزان الداخلي.",
      meshes: [membrane, wire]
    },
    {
      key: "nucleus",
      label: "النواة",
      desc: "مركز التحكم في الخلية، وتحتوي على المادة الوراثية (DNA) التي توجه جميع العمليات الحيوية.",
      meshes: [nucleus, nucleolus]
    },
    {
      key: "mito",
      label: "الميتوكوندريا",
      desc: "مصنع الطاقة في الخلية؛ تحوّل جزيئات الغذاء إلى طاقة قابلة للاستخدام (ATP).",
      meshes: mitoMeshes
    },
    {
      key: "ribo",
      label: "الرايبوسومات",
      desc: "عضيات دقيقة مسؤولة عن تصنيع البروتينات اللازمة لنمو الخلية وبنائها.",
      meshes: riboMeshes
    }
  ];
}

// مجسم 2: جزيء DNA ثلاثي الأبعاد
function buildDnaModel(group) {
  const backboneMeshes = [];
  const baseMeshes = [];
  const bondMeshes = [];

  const steps = 16;
  const radius = 1.05;
  const heightStep = 0.28;

  for (let i = 0; i < steps; i++) {
    const y = (i - (steps - 1) / 2) * heightStep;
    const angle = i * 0.48;
    const x1 = Math.cos(angle) * radius;
    const z1 = Math.sin(angle) * radius;
    const x2 = -x1;
    const z2 = -z1;

    // شريط السكر والفوسفات
    [ [x1, z1, 0x10b981], [x2, z2, 0x06b6d4] ].forEach(([x, z, col]) => {
      const mat = new THREE.MeshPhongMaterial({
        color: col, transparent: true, opacity: 0.95, emissive: col, emissiveIntensity: 0.2
      });
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 14), mat);
      sphere.position.set(x, y, z);
      sphere.userData = { baseOpacity: 0.95, baseEmissive: 0.2 };
      group.add(sphere);
      backboneMeshes.push(sphere);
    });

    // القواعد النيتروجينية (نصفين متقابلين)
    const isAT = i % 2 === 0;
    const colA = isAT ? 0xf59e0b : 0xec4899;
    const colB = isAT ? 0x3b82f6 : 0xa855f7;

    const halfGeo = new THREE.CylinderGeometry(0.055, 0.055, radius * 0.88, 10);
    const matA = new THREE.MeshPhongMaterial({ color: colA, transparent: true, opacity: 0.92, emissive: colA, emissiveIntensity: 0.18 });
    const barA = new THREE.Mesh(halfGeo, matA);
    barA.position.set(x1 * 0.5, y, z1 * 0.5);
    barA.rotation.z = Math.PI / 2;
    barA.rotation.y = -angle;
    barA.userData = { baseOpacity: 0.92, baseEmissive: 0.18 };
    group.add(barA);
    baseMeshes.push(barA);

    const matB = new THREE.MeshPhongMaterial({ color: colB, transparent: true, opacity: 0.92, emissive: colB, emissiveIntensity: 0.18 });
    const barB = new THREE.Mesh(halfGeo, matB);
    barB.position.set(x2 * 0.5, y, z2 * 0.5);
    barB.rotation.z = Math.PI / 2;
    barB.rotation.y = -angle;
    barB.userData = { baseOpacity: 0.92, baseEmissive: 0.18 };
    group.add(barB);
    baseMeshes.push(barB);

    // الرابطة الهيدروجينية الوسطى
    const bondMat = new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, emissive: 0xffffff, emissiveIntensity: 0.35 });
    const bond = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), bondMat);
    bond.position.set(0, y, 0);
    bond.userData = { baseOpacity: 0.9, baseEmissive: 0.35 };
    group.add(bond);
    bondMeshes.push(bond);
  }

  return [
    {
      key: "backbone",
      label: "الهيكل الخارجي (سكر وفوسفات)",
      desc: "شريطان متعاكسان من السكر خماسي الكربون ومجموعات الفوسفات يحميان الشفرة الوراثية.",
      meshes: backboneMeshes
    },
    {
      key: "bases",
      label: "القواعد النيتروجينية (A-T / C-G)",
      desc: "تحمل التعليمات الوراثية للكائن الحي؛ يرتبط الأدينين (A) بالثايمين (T)، والسايتوسين (C) بالجوانين (G).",
      meshes: baseMeshes
    },
    {
      key: "bonds",
      label: "الروابط الهيدروجينية",
      desc: "روابط كيميائية دقيقة تربط القواعد النيتروجينية المتقابلة في منتصف اللولب المزدوج.",
      meshes: bondMeshes
    }
  ];
}