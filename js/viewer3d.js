const bio3dState = {
  animId: null,
  renderer: null,
  resizeHandler: null,
  autoRotate: true,
  exploded: false,
  xray: false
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
    host.innerHTML = `<div class="viewer3d-card"><p>تعذّر تحميل محرك الـ 3D. تحقق من الاتصال بالإنترنت.</p></div>`;
    return;
  }

  bio3dState.autoRotate = true;
  bio3dState.exploded = false;
  bio3dState.xray = false;

  host.innerHTML = `
    <div class="viewer3d-card">
      <div class="viewer3d-head">
        <div>
          <span class="viewer3d-badge">استوديو المجسمات ثلاثية الأبعاد (WebGL 3D)</span>
          <h4>${title || "مجسم أحياء ثلاثي الأبعاد"}</h4>
        </div>
        <div class="viewer3d-controls">
          <button class="v3d-btn" id="v3dExplode" title="تفكيك الأجزاء للفحص">🧩 تفكيك</button>
          <button class="v3d-btn" id="v3dXray" title="وضع الأشعة السينية">🩻 أشعة</button>
          <button class="v3d-btn" id="v3dToggleRot">⏸ إيقاف</button>
          <button class="v3d-btn" id="v3dSnap" title="حفظ صورة للمجسم">📸 صورة</button>
          <button class="v3d-btn" id="v3dReset" title="إعادة ضبط">↺</button>
        </div>
      </div>

      <div class="viewer3d-stage" id="v3dStage">
        <span class="viewer3d-hint">اسحب لتدوير المجسم 360° · اضغط «تفكيك» لفحص التراكيب الداخلية</span>
      </div>

      <div class="viewer3d-parts" id="v3dParts"></div>
      <div class="viewer3d-info" id="v3dInfo">اختر أي تركيب من الأزرار بالأعلى لتمييزه داخل المجسم وعرض وظيفته العلمية.</div>
    </div>
  `;

  const stage = document.getElementById("v3dStage");
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(44, stage.clientWidth / stage.clientHeight, 0.1, 100);
  camera.position.set(0, 0.35, 6.4);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(stage.clientWidth, stage.clientHeight);
  stage.appendChild(renderer.domElement);
  bio3dState.renderer = renderer;

  // إضاءة سينمائية ثلاثية النقاط
  scene.add(new THREE.AmbientLight(0xd1fae5, 0.65));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.0);
  keyLight.position.set(6, 7, 8);
  scene.add(keyLight);
  const fillLight = new THREE.PointLight(0x10b981, 1.1, 24);
  fillLight.position.set(-6, -3, 5);
  scene.add(fillLight);
  const accentLight = new THREE.PointLight(0x22d3ee, 0.8, 22);
  accentLight.position.set(4, -5, -4);
  scene.add(accentLight);

  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  const parts = modelType === "dna" ? buildProDnaModel(rootGroup) : buildProCellModel(rootGroup);

  // حفظ المواقع الأصلية لدعم ميزة التفكيك السلس
  parts.forEach(part => {
    part.meshes.forEach(mesh => {
      mesh.userData.origPos = mesh.position.clone();
      if (!mesh.userData.explodeVec) {
        const dir = mesh.position.clone();
        mesh.userData.explodeVec = dir.length() > 0.05 ? dir.normalize().multiplyScalar(0.85) : new THREE.Vector3(0, 0, 0);
      }
    });
  });

  const partsBar = document.getElementById("v3dParts");
  const infoBox = document.getElementById("v3dInfo");
  const allParts = [
    { key: "all", label: "عرض المجسم كاملاً", desc: "يمكنك تدوير المجسم بحرية، أو تفعيل «تفكيك» لمباعدة العضيات وفحصها بوضوح." },
    ...parts
  ];

  partsBar.innerHTML = allParts
    .map((p, idx) => `<button class="part-chip ${idx === 0 ? "active" : ""}" data-key="${p.key}">${p.label}</button>`)
    .join("");

  let selectedKey = "all";

  function applyVisualState() {
    parts.forEach(part => {
      const isSelected = selectedKey === "all" || part.key === selectedKey;
      part.meshes.forEach(mesh => {
        const baseOp = mesh.userData.baseOpacity ?? 1;
        if (bio3dState.xray) {
          mesh.material.wireframe = true;
          mesh.material.opacity = isSelected ? Math.max(0.45, baseOp) : 0.1;
        } else {
          mesh.material.wireframe = Boolean(mesh.userData.isWireframe);
          mesh.material.opacity = isSelected ? baseOp : Math.max(0.06, baseOp * 0.18);
        }
        if (mesh.material.emissive) {
          mesh.material.emissiveIntensity = (selectedKey !== "all" && isSelected) ? 0.65 : (mesh.userData.baseEmissive ?? 0.18);
        }
      });
    });
  }

  function selectPart(key) {
    selectedKey = key;
    partsBar.querySelectorAll(".part-chip").forEach(btn => btn.classList.toggle("active", btn.dataset.key === key));
    const chosen = allParts.find(p => p.key === key);
    if (chosen) infoBox.innerHTML = `<strong>${chosen.label}:</strong> ${chosen.desc}`;
    applyVisualState();
  }

  partsBar.addEventListener("click", (e) => {
    const btn = e.target.closest(".part-chip");
    if (btn) selectPart(btn.dataset.key);
  });

  // دوران سلس مع قصور ذاتي (Smooth Inertia)
  let isDragging = false;
  let prevX = 0, prevY = 0;
  let targetRotY = 0, targetRotX = 0.15;

  renderer.domElement.addEventListener("pointerdown", (e) => {
    isDragging = true;
    prevX = e.clientX;
    prevY = e.clientY;
    renderer.domElement.setPointerCapture(e.pointerId);
  });

  renderer.domElement.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    targetRotY += (e.clientX - prevX) * 0.012;
    targetRotX = Math.max(-1.35, Math.min(1.35, targetRotX + (e.clientY - prevY) * 0.012));
    prevX = e.clientX;
    prevY = e.clientY;
  });

  const endDrag = () => { isDragging = false; };
  renderer.domElement.addEventListener("pointerup", endDrag);
  renderer.domElement.addEventListener("pointercancel", endDrag);

  // أزرار الاستوديو
  document.getElementById("v3dExplode").onclick = (e) => {
    bio3dState.exploded = !bio3dState.exploded;
    e.target.classList.toggle("active", bio3dState.exploded);
  };
  document.getElementById("v3dXray").onclick = (e) => {
    bio3dState.xray = !bio3dState.xray;
    e.target.classList.toggle("active", bio3dState.xray);
    applyVisualState();
  };
  document.getElementById("v3dToggleRot").onclick = (e) => {
    bio3dState.autoRotate = !bio3dState.autoRotate;
    e.target.textContent = bio3dState.autoRotate ? "⏸ إيقاف" : "▶ دوران";
  };
  document.getElementById("v3dSnap").onclick = () => {
    renderer.render(scene, camera);
    const link = document.createElement("a");
    link.download = `biology-ksa-${modelType}.png`;
    link.href = renderer.domElement.toDataURL("image/png");
    link.click();
    if (typeof showToast === "function") showToast("تم حفظ صورة المجسم بنجاح");
  };
  document.getElementById("v3dReset").onclick = () => {
    targetRotX = 0.15;
    targetRotY = 0;
    bio3dState.exploded = false;
    bio3dState.xray = false;
    document.getElementById("v3dExplode").classList.remove("active");
    document.getElementById("v3dXray").classList.remove("active");
    selectPart("all");
  };

  bio3dState.resizeHandler = () => {
    if (!stage.clientWidth) return;
    camera.aspect = stage.clientWidth / stage.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(stage.clientWidth, stage.clientHeight);
  };
  window.addEventListener("resize", bio3dState.resizeHandler);

  let explodeFactor = 0;

  function animate() {
    bio3dState.animId = requestAnimationFrame(animate);
    if (bio3dState.autoRotate && !isDragging) targetRotY += 0.005;

    rootGroup.rotation.y += (targetRotY - rootGroup.rotation.y) * 0.1;
    rootGroup.rotation.x += (targetRotX - rootGroup.rotation.x) * 0.1;

    const targetExplode = bio3dState.exploded ? 1 : 0;
    explodeFactor += (targetExplode - explodeFactor) * 0.09;

    parts.forEach(part => {
      part.meshes.forEach(mesh => {
        if (mesh.userData.origPos && mesh.userData.explodeVec) {
          mesh.position.copy(mesh.userData.origPos).addScaledVector(mesh.userData.explodeVec, explodeFactor);
        }
      });
    });

    renderer.render(scene, camera);
  }
  animate();
}

// مجسم 1: الخلية الحيوانية المتقدمة
function buildProCellModel(group) {
  const membrane = new THREE.Mesh(
    new THREE.SphereGeometry(2.15, 40, 32),
    new THREE.MeshPhongMaterial({
      color: 0x10b981, transparent: true, opacity: 0.2, shininess: 100,
      depthWrite: false, side: THREE.DoubleSide, emissive: 0x059669, emissiveIntensity: 0.16
    })
  );
  membrane.userData = { baseOpacity: 0.2, baseEmissive: 0.16, explodeVec: new THREE.Vector3(0, 0, 0) };
  group.add(membrane);

  const wire = new THREE.Mesh(
    new THREE.SphereGeometry(2.18, 22, 16),
    new THREE.MeshBasicMaterial({ color: 0x34d399, wireframe: true, transparent: true, opacity: 0.08 })
  );
  wire.userData = { baseOpacity: 0.08, isWireframe: true, explodeVec: new THREE.Vector3(0, 0, 0) };
  group.add(wire);

  // النواة والنوية
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 32, 24),
    new THREE.MeshPhongMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.88, emissive: 0x6d28d9, emissiveIntensity: 0.24, shininess: 80 })
  );
  nucleus.position.set(0, 0.1, 0);
  nucleus.userData = { baseOpacity: 0.88, baseEmissive: 0.24, explodeVec: new THREE.Vector3(0, 0.35, 0) };
  group.add(nucleus);

  const nucleolus = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 20, 16),
    new THREE.MeshPhongMaterial({ color: 0xe879f9, transparent: true, opacity: 0.96, emissive: 0xc026d3, emissiveIntensity: 0.3 })
  );
  nucleolus.position.set(0.12, 0.16, 0.12);
  nucleolus.userData = { baseOpacity: 0.96, baseEmissive: 0.3, explodeVec: new THREE.Vector3(0.15, 0.45, 0.15) };
  group.add(nucleolus);

  // الشبكة الإندوبلازمية (حلقات محيطة بالنواة)
  const erMeshes = [];
  [0.98, 1.15].forEach((rad, i) => {
    const er = new THREE.Mesh(
      new THREE.TorusGeometry(rad, 0.065, 14, 48, Math.PI * 1.45),
      new THREE.MeshPhongMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.86, emissive: 0x0891b2, emissiveIntensity: 0.2 })
    );
    er.position.set(0, 0.1, 0);
    er.rotation.set(0.7 + i * 0.5, 0.4 * i, 0.3);
    er.userData = { baseOpacity: 0.86, baseEmissive: 0.2, explodeVec: new THREE.Vector3(0, -0.55 - i * 0.25, 0.4) };
    group.add(er);
    erMeshes.push(er);
  });

  // الميتوكوندريا
  const mitoMeshes = [];
  [[1.15, 0.55, 0.48, 0.5, 0.8], [-1.18, -0.42, 0.55, -0.4, 0.3], [0.58, -1.08, -0.62, 0.7, -0.5], [-0.72, 0.88, -0.72, 0.2, 1.1]].forEach(([x, y, z, rx, rz]) => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 22, 16),
      new THREE.MeshPhongMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.94, emissive: 0xd97706, emissiveIntensity: 0.22, shininess: 70 })
    );
    m.scale.set(1.78, 0.82, 0.82);
    m.position.set(x, y, z);
    m.rotation.set(rx, 0, rz);
    m.userData = { baseOpacity: 0.94, baseEmissive: 0.22 };
    group.add(m);
    mitoMeshes.push(m);
  });

  // الرايبوسومات
  const riboMeshes = [];
  [[0.92,-0.2,1.12],[-0.82,0.3,1.22],[0.2,1.38,0.6],[-0.4,-1.28,0.72],[1.32,0.1,-0.52],[-1.32,-0.1,-0.42],[0.42,0.92,-1.12],[-0.92,-0.82,-0.92],[0.12,-0.62,1.42],[-0.32,1.12,-0.82]].forEach(([x, y, z]) => {
    const r = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 12, 12),
      new THREE.MeshPhongMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92, emissive: 0x0284c7, emissiveIntensity: 0.25 })
    );
    r.position.set(x, y, z);
    r.userData = { baseOpacity: 0.92, baseEmissive: 0.25 };
    group.add(r);
    riboMeshes.push(r);
  });

  return [
    { key: "membrane", label: "الغشاء البلازمي", desc: "حاجز مرن ذو نفاذية اختيارية ينظم مرور المواد من وإلى الخلية للحفاظ على الاتزان الداخلي.", meshes: [membrane, wire] },
    { key: "nucleus", label: "النواة والنوية", desc: "مركز التحكم الوراثي في الخلية؛ تحتوي على الحمض النووي (DNA) وتوجه تصنيع البروتينات والانقسام.", meshes: [nucleus, nucleolus] },
    { key: "er", label: "الشبكة الإندوبلازمية", desc: "نظام من الأغشية والأنابيب المتصلة يعمل كممر لنقل وبناء البروتينات والدهون داخل الخلية.", meshes: erMeshes },
    { key: "mito", label: "الميتوكوندريا", desc: "محطة توليد الطاقة؛ تحول المركبات العضوية في الغذاء إلى جزيئات طاقة (ATP) خلال التنفس الخلوي.", meshes: mitoMeshes },
    { key: "ribo", label: "الرايبوسومات", desc: "عضيات غير محاطة بغشاء تعمل كمصانع دقيقة لترجمة الشفرة الوراثية وإنتاج البروتينات.", meshes: riboMeshes }
  ];
}

// مجسم 2: جزيء DNA المتقدم
function buildProDnaModel(group) {
  const backboneMeshes = [], baseMeshes = [], bondMeshes = [];
  const steps = 18, radius = 1.08, heightStep = 0.25;

  for (let i = 0; i < steps; i++) {
    const y = (i - (steps - 1) / 2) * heightStep;
    const angle = i * 0.46;
    const x1 = Math.cos(angle) * radius, z1 = Math.sin(angle) * radius;
    const x2 = -x1, z2 = -z1;

    [[x1, z1, 0x10b981, 1], [x2, z2, 0x06b6d4, -1]].forEach(([x, z, col, side]) => {
      const s = new THREE.Mesh(
        new THREE.SphereGeometry(0.145, 16, 14),
        new THREE.MeshPhongMaterial({ color: col, transparent: true, opacity: 0.96, emissive: col, emissiveIntensity: 0.24 })
      );
      s.position.set(x, y, z);
      s.userData = { baseOpacity: 0.96, baseEmissive: 0.24, explodeVec: new THREE.Vector3(Math.cos(angle) * side * 0.75, 0, Math.sin(angle) * side * 0.75) };
      group.add(s);
      backboneMeshes.push(s);
    });

    const isAT = i % 2 === 0;
    const halfGeo = new THREE.CylinderGeometry(0.052, 0.052, radius * 0.88, 10);
    [[x1 * 0.5, z1 * 0.5, isAT ? 0xf59e0b : 0xec4899, 1], [x2 * 0.5, z2 * 0.5, isAT ? 0x3b82f6 : 0xa855f7, -1]].forEach(([bx, bz, col, side]) => {
      const bar = new THREE.Mesh(halfGeo, new THREE.MeshPhongMaterial({ color: col, transparent: true, opacity: 0.94, emissive: col, emissiveIntensity: 0.2 }));
      bar.position.set(bx, y, bz);
      bar.rotation.z = Math.PI / 2;
      bar.rotation.y = -angle;
      bar.userData = { baseOpacity: 0.94, baseEmissive: 0.2, explodeVec: new THREE.Vector3(Math.cos(angle) * side * 0.45, 0, Math.sin(angle) * side * 0.45) };
      group.add(bar);
      baseMeshes.push(bar);
    });

    const bond = new THREE.Mesh(
      new THREE.SphereGeometry(0.072, 10, 10),
      new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, emissive: 0xffffff, emissiveIntensity: 0.38 })
    );
    bond.position.set(0, y, 0);
    bond.userData = { baseOpacity: 0.92, baseEmissive: 0.38, explodeVec: new THREE.Vector3(0, 0, 0) };
    group.add(bond);
    bondMeshes.push(bond);
  }

  return [
    { key: "backbone", label: "شريطا السكر والفوسفات", desc: "الهيكل الخارجي المزدوج الذي يحمي القواعد النيتروجينية ويمنح جزيء DNA شكله اللولبي المستقر.", meshes: backboneMeshes },
    { key: "bases", label: "القواعد النيتروجينية (A-T / C-G)", desc: "حروف الشفرة الوراثية؛ يرتبط الأدينين (A) بالثايمين (T) والسايتوسين (C) بالجوانين (G).", meshes: baseMeshes },
    { key: "bonds", label: "الروابط الهيدروجينية", desc: "روابط كيميائية وسطية تجمع شريطي الـ DNA معاً وتسمح بانفصالهما بسهولة أثناء التضاعف.", meshes: bondMeshes }
  ];
}

// خلفية الجزيئات الحيوية الخفيفة (2D Canvas)
function initBioParticles() {
  const canvas = document.getElementById("bgCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  let w = 0, h = 0;

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize);

  const count = Math.min(36, Math.floor(window.innerWidth / 38));
  const dots = Array.from({ length: count }, () => ({
    x: Math.random() * w, y: Math.random() * h,
    r: 1.8 + Math.random() * 2.6,
    vx: (Math.random() - 0.5) * 0.35,
    vy: (Math.random() - 0.5) * 0.35
  }));

  function loop() {
    ctx.clearRect(0, 0, w, h);
    dots.forEach((d, i) => {
      d.x += d.vx; d.y += d.vy;
      if (d.x < 0 || d.x > w) d.vx *= -1;
      if (d.y < 0 || d.y > h) d.vy *= -1;

      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(52, 211, 153, 0.35)";
      ctx.fill();

      for (let j = i + 1; j < dots.length; j++) {
        const d2 = dots[j];
        const dist = Math.hypot(d.x - d2.x, d.y - d2.y);
        if (dist < 130) {
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d2.x, d2.y);
          ctx.strokeStyle = `rgba(16, 185, 129, ${(1 - dist / 130) * 0.14})`;
          ctx.stroke();
        }
      }
    });
    requestAnimationFrame(loop);
  }
  loop();
}