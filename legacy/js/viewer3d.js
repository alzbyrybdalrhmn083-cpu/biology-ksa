const bio3dState = {
  animId: null,
  renderer: null,
  resizeHandler: null,
  autoRotate: true,
  exploded: false,
  xray: false
};

const MODEL_CATALOG = {
  cell: {
    name: "الخلية الحيوانية",
    title: "الخلية الحيوانية — وحدة التركيب والوظيفة",
    cameraZ: 5.4,
    builder: buildProCellModel
  },
  plant_cell: {
    name: "الخلية النباتية",
    title: "الخلية النباتية — جدار السيليلوز والبلاستيدات الخضراء",
    cameraZ: 5.7,
    builder: buildPlantCellModel
  },
  microscope: {
    name: "المجهر المركب",
    title: "المجهر الضوئي المركب — أداة الملاحظة والبحث العلمي",
    cameraZ: 6.2,
    builder: buildMicroscopeModel
  },
  dna: {
    name: "جزيء DNA",
    title: "جزيء الحمض النووي (DNA) — الشفرة الوراثية والطب الشرعي",
    cameraZ: 5.5,
    builder: buildProDnaModel
  },
  taxonomy_pyramid: {
    name: "هرم التصنيف الثماني",
    title: "هرم مستويات التصنيف الثمانية — من فوق المملكة إلى النوع",
    cameraZ: 6.4,
    builder: buildTaxonomyPyramidModel
  },
  bacteria: {
    name: "الخلية البكتيرية",
    title: "الخلية البكتيرية بدائية النوى — جدار الببتيدوجلايكان",
    cameraZ: 5.8,
    builder: buildBacteriaModel
  },
  virus: {
    name: "الفيروس (آكل البكتيريا)",
    title: "تركيب الفيروس — حالة استثنائية خارج الممالك الست",
    cameraZ: 6.0,
    builder: buildVirusModel
  },
  cladogram: {
    name: "مخطط العلاقات التركيبية",
    title: "مخطط العلاقات التركيبية 3D — الصفات المشتركة والمشتقة",
    cameraZ: 6.0,
    builder: buildCladogramModel
  }
};

function injectBio3DStyles() {
  if (document.getElementById("bio3d-pro-styles")) return;
  const style = document.createElement("style");
  style.id = "bio3d-pro-styles";
  style.textContent = `
    #viewer3dMount {
      display: block !important;
      height: auto !important;
      min-height: 0 !important;
      padding: 0 !important;
      background: transparent !important;
      border: none !important;
      overflow: visible !important;
      box-shadow: none !important;
    }
    .viewer3d-card {
      direction: rtl;
      text-align: right;
      background: linear-gradient(165deg, #071e18 0%, #04130f 100%);
      border: 1px solid rgba(52, 211, 153, 0.24);
      border-radius: 18px;
      overflow: hidden;
      color: #ecfdf5;
      font-family: inherit;
      box-shadow: 0 16px 40px rgba(3, 18, 14, 0.22);
    }
    .viewer3d-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 12px 16px;
      background: rgba(255, 255, 255, 0.03);
      border-bottom: 1px solid rgba(52, 211, 153, 0.14);
    }
    .viewer3d-badge {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-size: 12.5px;
      font-weight: 800;
      color: #6ee7b7;
      background: rgba(16, 185, 129, 0.14);
      border: 1px solid rgba(52, 211, 153, 0.28);
      padding: 4px 12px;
      border-radius: 999px;
    }
    .viewer3d-badge::before {
      content: "";
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #10b981;
      box-shadow: 0 0 8px #10b981;
    }
    .viewer3d-controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }
    .v3d-btn {
      appearance: none;
      background: rgba(255, 255, 255, 0.06);
      color: #e6fffa;
      border: 1px solid rgba(52, 211, 153, 0.22);
      border-radius: 10px;
      padding: 6px 12px;
      font-family: inherit;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.2s ease;
      line-height: 1.4;
    }
    .v3d-btn:hover {
      background: rgba(16, 185, 129, 0.2);
      border-color: #34d399;
      color: #ffffff;
    }
    .v3d-btn.active {
      background: #10b981;
      border-color: #34d399;
      color: #031510;
      box-shadow: 0 4px 14px rgba(16, 185, 129, 0.35);
    }
    .v3d-switcher {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      padding: 10px 16px;
      background: rgba(16, 185, 129, 0.06);
      border-bottom: 1px solid rgba(52, 211, 153, 0.14);
    }
    .v3d-switcher-label {
      font-size: 12.5px;
      font-weight: 700;
      color: #a7f3d0;
      margin-left: 4px;
    }
    .v3d-model-tab {
      appearance: none;
      background: rgba(255, 255, 255, 0.05);
      color: #d1fae5;
      border: 1px solid rgba(52, 211, 153, 0.24);
      border-radius: 10px;
      padding: 6px 13px;
      font-family: inherit;
      font-size: 13px;
      font-weight: 800;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .v3d-model-tab:hover {
      border-color: #34d399;
      background: rgba(16, 185, 129, 0.18);
    }
    .v3d-model-tab.active {
      background: linear-gradient(135deg, #10b981, #059669);
      color: #ffffff;
      border-color: #34d399;
      box-shadow: 0 4px 12px rgba(16, 185, 129, 0.35);
    }
    .viewer3d-stage {
      position: relative;
      width: 100%;
      height: 410px;
      background: radial-gradient(circle at 50% 45%, #0f3f33 0%, #061b15 65%, #030e0b 100%);
      touch-action: none;
      cursor: grab;
      overflow: hidden;
    }
    .viewer3d-stage:active { cursor: grabbing; }
    .viewer3d-stage canvas {
      display: block;
      width: 100% !important;
      height: 100% !important;
    }
    .viewer3d-hint {
      position: absolute;
      bottom: 12px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(3, 14, 11, 0.74);
      backdrop-filter: blur(8px);
      border: 1px solid rgba(52, 211, 153, 0.24);
      color: #a7f3d0;
      padding: 5px 14px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      pointer-events: none;
      white-space: nowrap;
    }
    .viewer3d-footer {
      padding: 14px 16px 16px;
      background: rgba(3, 14, 11, 0.88);
      border-top: 1px solid rgba(52, 211, 153, 0.14);
    }
    .viewer3d-parts {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 12px;
    }
    .part-chip {
      appearance: none;
      background: rgba(16, 185, 129, 0.08);
      color: #d1fae5;
      border: 1px solid rgba(52, 211, 153, 0.24);
      border-radius: 999px;
      padding: 7px 14px;
      font-family: inherit;
      font-size: 13.5px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .part-chip:hover {
      background: rgba(16, 185, 129, 0.2);
      border-color: #34d399;
    }
    .part-chip.active {
      background: linear-gradient(135deg, #10b981, #059669);
      color: #ffffff;
      border-color: #34d399;
      box-shadow: 0 4px 14px rgba(16, 185, 129, 0.32);
    }
    .viewer3d-info {
      padding: 12px 15px;
      border-radius: 12px;
      background: rgba(16, 185, 129, 0.08);
      border: 1px solid rgba(52, 211, 153, 0.16);
      border-right: 4px solid #10b981;
      font-size: 14.5px;
      line-height: 1.75;
      color: #e6fffa;
    }
    .viewer3d-info strong { color: #6ee7b7; }
    @media (max-width: 640px) {
      .viewer3d-stage { height: 315px; }
      .viewer3d-hint { font-size: 11px; padding: 4px 10px; }
      .v3d-btn { padding: 5px 9px; font-size: 12px; }
      .part-chip { padding: 6px 11px; font-size: 12.5px; }
    }
  `;
  document.head.appendChild(style);
}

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

function clearGroup(group) {
  while (group.children.length > 0) {
    const obj = group.children[0];
    group.remove(obj);
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
      else obj.material.dispose();
    }
  }
}

function initBio3DViewer(containerId, modelType, title) {
  destroyBio3DViewer();
  injectBio3DStyles();

  const host = document.getElementById(containerId);
  if (!host) return;

  if (typeof THREE === "undefined") {
    host.innerHTML = `<div class="viewer3d-card" style="padding:20px;"><p>تعذّر تحميل محرك الـ 3D. تحقق من الاتصال بالإنترنت.</p></div>`;
    return;
  }

  const rawList = Array.isArray(modelType)
    ? modelType
    : String(modelType || "cell").split(",");
  const modelKeys = rawList.map(k => k.trim()).filter(k => MODEL_CATALOG[k]);
  if (!modelKeys.length) modelKeys.push("cell");

  let activeModelKey = modelKeys[0];
  bio3dState.autoRotate = true;
  bio3dState.exploded = false;
  bio3dState.xray = false;

  const switcherHtml = modelKeys.length > 1 ? `
    <div class="v3d-switcher" id="v3dSwitcher">
      <span class="v3d-switcher-label">مجسمات هذا الدرس:</span>
      ${modelKeys.map((k, i) => `
        <button type="button" class="v3d-model-tab ${i === 0 ? "active" : ""}" data-model="${k}">
          ${MODEL_CATALOG[k].name}
        </button>
      `).join("")}
    </div>
  ` : "";

  host.innerHTML = `
    <div class="viewer3d-card">
      <div class="viewer3d-head">
        <span class="viewer3d-badge" id="v3dActiveBadge">${MODEL_CATALOG[activeModelKey].name}</span>
        <div class="viewer3d-controls">
          <button class="v3d-btn" id="v3dExplode" type="button">🧩 تفكيك</button>
          <button class="v3d-btn" id="v3dXray" type="button">🩻 أشعة</button>
          <button class="v3d-btn" id="v3dToggleRot" type="button">⏸ إيقاف</button>
          <button class="v3d-btn" id="v3dZoomIn" type="button" title="تكبير">+</button>
          <button class="v3d-btn" id="v3dZoomOut" type="button" title="تصغير">-</button>
          <button class="v3d-btn" id="v3dSnap" type="button" title="حفظ صورة">📸</button>
          <button class="v3d-btn" id="v3dReset" type="button" title="إعادة ضبط">↺</button>
        </div>
      </div>

      ${switcherHtml}

      <div class="viewer3d-stage" id="v3dStage">
        <span class="viewer3d-hint">اسحب لتدوير المجسم 360° · جرّب «تفكيك» لفحص التراكيب</span>
      </div>

      <div class="viewer3d-footer">
        <div class="viewer3d-parts" id="v3dParts"></div>
        <div class="viewer3d-info" id="v3dInfo"></div>
      </div>
    </div>
  `;

  const stage = document.getElementById("v3dStage");
  const partsBar = document.getElementById("v3dParts");
  const infoBox = document.getElementById("v3dInfo");
  const badgeEl = document.getElementById("v3dActiveBadge");

  const scene = new THREE.Scene();
  const initW = stage.clientWidth || host.clientWidth || 640;
  const initH = stage.clientHeight || 410;

  const camera = new THREE.PerspectiveCamera(42, initW / initH, 0.1, 100);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(initW, initH);
  stage.appendChild(renderer.domElement);
  bio3dState.renderer = renderer;

  // إضاءة ثلاثية النقاط
  scene.add(new THREE.AmbientLight(0xd1fae5, 0.78));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.08);
  keyLight.position.set(6, 8, 9);
  scene.add(keyLight);
  const fillLight = new THREE.PointLight(0x10b981, 1.15, 26);
  fillLight.position.set(-6, -3, 5);
  scene.add(fillLight);
  const accentLight = new THREE.PointLight(0x22d3ee, 0.85, 24);
  accentLight.position.set(5, -5, -5);
  scene.add(accentLight);

  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  let parts = [];
  let allParts = [];
  let selectedKey = "all";
  let explodeFactor = 0;
  let targetRotY = 0;
  let targetRotX = 0.16;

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
          mesh.material.emissiveIntensity = (selectedKey !== "all" && isSelected)
            ? 0.68
            : (mesh.userData.baseEmissive ?? 0.18);
        }
      });
    });
  }

  function selectPart(key) {
    selectedKey = key;
    partsBar.querySelectorAll(".part-chip").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.key === key);
    });
    const chosen = allParts.find(p => p.key === key);
    if (chosen) infoBox.innerHTML = `<strong>${chosen.label}:</strong> ${chosen.desc}`;
    applyVisualState();
  }

  function mountModel(key) {
    activeModelKey = MODEL_CATALOG[key] ? key : "cell";
    const entry = MODEL_CATALOG[activeModelKey];

    clearGroup(rootGroup);
    parts = entry.builder(rootGroup);

    parts.forEach(part => {
      part.meshes.forEach(mesh => {
        mesh.userData.origPos = mesh.position.clone();
        if (!mesh.userData.explodeVec) {
          const dir = mesh.position.clone();
          mesh.userData.explodeVec = dir.length() > 0.05
            ? dir.normalize().multiplyScalar(0.85)
            : new THREE.Vector3(0, 0, 0);
        }
      });
    });

    badgeEl.textContent = entry.name;
    camera.position.set(0, 0.25, entry.cameraZ || 5.6);
    targetRotY = 0;
    targetRotX = 0.16;
    explodeFactor = 0;
    bio3dState.exploded = false;
    bio3dState.xray = false;
    document.getElementById("v3dExplode").classList.remove("active");
    document.getElementById("v3dXray").classList.remove("active");

    allParts = [
      {
        key: "all",
        label: "عرض المجسم كاملاً",
        desc: `${entry.title}. اسحب للتدوير 360° أو اضغط «تفكيك» لفحص الأجزاء الداخلية.`
      },
      ...parts
    ];

    partsBar.innerHTML = allParts
      .map((p, idx) => `<button type="button" class="part-chip ${idx === 0 ? "active" : ""}" data-key="${p.key}">${p.label}</button>`)
      .join("");

    selectPart("all");
  }

  mountModel(activeModelKey);

  // تبديل المجسمات داخل الدرس
  const switcherEl = document.getElementById("v3dSwitcher");
  if (switcherEl) {
    switcherEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".v3d-model-tab");
      if (!btn) return;
      switcherEl.querySelectorAll(".v3d-model-tab").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      mountModel(btn.dataset.model);
    });
  }

  partsBar.addEventListener("click", (e) => {
    const btn = e.target.closest(".part-chip");
    if (btn) selectPart(btn.dataset.key);
  });

  // التدوير السلس
  let isDragging = false;
  let prevX = 0, prevY = 0;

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

  document.getElementById("v3dExplode").onclick = (e) => {
    bio3dState.exploded = !bio3dState.exploded;
    e.currentTarget.classList.toggle("active", bio3dState.exploded);
  };
  document.getElementById("v3dXray").onclick = (e) => {
    bio3dState.xray = !bio3dState.xray;
    e.currentTarget.classList.toggle("active", bio3dState.xray);
    applyVisualState();
  };
  document.getElementById("v3dToggleRot").onclick = (e) => {
    bio3dState.autoRotate = !bio3dState.autoRotate;
    e.currentTarget.textContent = bio3dState.autoRotate ? "⏸ إيقاف" : "▶ دوران";
  };
  document.getElementById("v3dZoomIn").onclick = () => {
    camera.position.z = Math.max(3.2, camera.position.z - 0.65);
  };
  document.getElementById("v3dZoomOut").onclick = () => {
    camera.position.z = Math.min(9.2, camera.position.z + 0.65);
  };
  document.getElementById("v3dSnap").onclick = () => {
    renderer.render(scene, camera);
    const link = document.createElement("a");
    link.download = `biology-ksa-${activeModelKey}.png`;
    link.href = renderer.domElement.toDataURL("image/png");
    link.click();
  };
  document.getElementById("v3dReset").onclick = () => {
    targetRotX = 0.16;
    targetRotY = 0;
    camera.position.set(0, 0.25, MODEL_CATALOG[activeModelKey].cameraZ || 5.6);
    bio3dState.exploded = false;
    bio3dState.xray = false;
    document.getElementById("v3dExplode").classList.remove("active");
    document.getElementById("v3dXray").classList.remove("active");
    selectPart("all");
  };

  bio3dState.resizeHandler = () => {
    if (!stage || !stage.clientWidth || !stage.clientHeight) return;
    camera.aspect = stage.clientWidth / stage.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(stage.clientWidth, stage.clientHeight);
  };
  window.addEventListener("resize", bio3dState.resizeHandler);
  setTimeout(bio3dState.resizeHandler, 60);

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

/* ================= 1. الخلية الحيوانية ================= */
function buildProCellModel(group) {
  const membrane = new THREE.Mesh(
    new THREE.SphereGeometry(2.05, 42, 32),
    new THREE.MeshPhongMaterial({
      color: 0x10b981, transparent: true, opacity: 0.22, shininess: 110,
      depthWrite: false, side: THREE.DoubleSide, emissive: 0x059669, emissiveIntensity: 0.18
    })
  );
  membrane.userData = { baseOpacity: 0.22, baseEmissive: 0.18, explodeVec: new THREE.Vector3(0, 0, 0) };
  group.add(membrane);

  const wire = new THREE.Mesh(
    new THREE.SphereGeometry(2.08, 22, 16),
    new THREE.MeshBasicMaterial({ color: 0x34d399, wireframe: true, transparent: true, opacity: 0.08 })
  );
  wire.userData = { baseOpacity: 0.08, isWireframe: true, explodeVec: new THREE.Vector3(0, 0, 0) };
  group.add(wire);

  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 32, 24),
    new THREE.MeshPhongMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.9, emissive: 0x6d28d9, emissiveIntensity: 0.25, shininess: 85 })
  );
  nucleus.position.set(0, 0.1, 0);
  nucleus.userData = { baseOpacity: 0.9, baseEmissive: 0.25, explodeVec: new THREE.Vector3(0, 0.4, 0) };
  group.add(nucleus);

  const nucleolus = new THREE.Mesh(
    new THREE.SphereGeometry(0.27, 20, 16),
    new THREE.MeshPhongMaterial({ color: 0xe879f9, transparent: true, opacity: 0.96, emissive: 0xc026d3, emissiveIntensity: 0.32 })
  );
  nucleolus.position.set(0.12, 0.16, 0.12);
  nucleolus.userData = { baseOpacity: 0.96, baseEmissive: 0.32, explodeVec: new THREE.Vector3(0.15, 0.5, 0.15) };
  group.add(nucleolus);

  const erMeshes = [];
  [0.95, 1.12].forEach((rad, i) => {
    const er = new THREE.Mesh(
      new THREE.TorusGeometry(rad, 0.065, 14, 48, Math.PI * 1.45),
      new THREE.MeshPhongMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.88, emissive: 0x0891b2, emissiveIntensity: 0.22 })
    );
    er.position.set(0, 0.1, 0);
    er.rotation.set(0.7 + i * 0.5, 0.4 * i, 0.3);
    er.userData = { baseOpacity: 0.88, baseEmissive: 0.22, explodeVec: new THREE.Vector3(0, -0.55 - i * 0.25, 0.4) };
    group.add(er);
    erMeshes.push(er);
  });

  const mitoMeshes = [];
  [[1.12, 0.52, 0.46, 0.5, 0.8], [-1.15, -0.4, 0.52, -0.4, 0.3], [0.56, -1.05, -0.6, 0.7, -0.5], [-0.7, 0.86, -0.7, 0.2, 1.1]].forEach(([x, y, z, rx, rz]) => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.23, 22, 16),
      new THREE.MeshPhongMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.95, emissive: 0xd97706, emissiveIntensity: 0.24 })
    );
    m.scale.set(1.75, 0.8, 0.8);
    m.position.set(x, y, z);
    m.rotation.set(rx, 0, rz);
    m.userData = { baseOpacity: 0.95, baseEmissive: 0.24 };
    group.add(m);
    mitoMeshes.push(m);
  });

  const riboMeshes = [];
  [[0.9,-0.2,1.1],[-0.8,0.3,1.2],[0.2,1.35,0.58],[-0.4,-1.25,0.7],[1.3,0.1,-0.5],[-1.3,-0.1,-0.4],[0.4,0.9,-1.1],[-0.9,-0.8,-0.9]].forEach(([x, y, z]) => {
    const r = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 12, 12),
      new THREE.MeshPhongMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.94, emissive: 0x0284c7, emissiveIntensity: 0.28 })
    );
    r.position.set(x, y, z);
    r.userData = { baseOpacity: 0.94, baseEmissive: 0.28 };
    group.add(r);
    riboMeshes.push(r);
  });

  return [
    { key: "membrane", label: "الغشاء البلازمي", desc: "حاجز مرن ذو نفاذية اختيارية ينظم مرور المواد من وإلى الخلية الحيوانية (لا يوجد لها جدار خلوي).", meshes: [membrane, wire] },
    { key: "nucleus", label: "النواة والنوية", desc: "مركز التحكم الوراثي في الخلية؛ تحتوي على الحمض النووي (DNA) وتوجه تصنيع البروتينات والانقسام.", meshes: [nucleus, nucleolus] },
    { key: "er", label: "الشبكة الإندوبلازمية", desc: "أغشية وقنوات متصلة لنقل وبناء البروتينات والدهون داخل الخلية.", meshes: erMeshes },
    { key: "mito", label: "الميتوكوندريا", desc: "محطة إنتاج الطاقة الخلوية (ATP) عبر التنفس الخلوي.", meshes: mitoMeshes },
    { key: "ribo", label: "الرايبوسومات", desc: "عضيات دقيقة مسؤولة عن بناء البروتينات اللازمة للنمو والتجدد.", meshes: riboMeshes }
  ];
}

/* ================= 2. الخلية النباتية ================= */
function buildPlantCellModel(group) {
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 2.55, 2.35),
    new THREE.MeshPhongMaterial({
      color: 0x16a34a, transparent: true, opacity: 0.24, depthWrite: false,
      side: THREE.DoubleSide, emissive: 0x15803d, emissiveIntensity: 0.22
    })
  );
  wall.userData = { baseOpacity: 0.24, baseEmissive: 0.22, explodeVec: new THREE.Vector3(0, 0, 0) };
  group.add(wall);

  const wallFrame = new THREE.Mesh(
    new THREE.BoxGeometry(3.24, 2.59, 2.39),
    new THREE.MeshBasicMaterial({ color: 0x4ade80, wireframe: true, transparent: true, opacity: 0.22 })
  );
  wallFrame.userData = { baseOpacity: 0.22, isWireframe: true, explodeVec: new THREE.Vector3(0, 0, 0) };
  group.add(wallFrame);

  const vacuole = new THREE.Mesh(
    new THREE.SphereGeometry(0.92, 32, 24),
    new THREE.MeshPhongMaterial({
      color: 0x38bdf8, transparent: true, opacity: 0.65, shininess: 120,
      emissive: 0x0284c7, emissiveIntensity: 0.22
    })
  );
  vacuole.scale.set(1.25, 0.85, 0.78);
  vacuole.position.set(-0.35, -0.08, 0);
  vacuole.userData = { baseOpacity: 0.65, baseEmissive: 0.22, explodeVec: new THREE.Vector3(-0.75, 0, 0.25) };
  group.add(vacuole);

  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.52, 28, 22),
    new THREE.MeshPhongMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.92, emissive: 0x6d28d9, emissiveIntensity: 0.26 })
  );
  nucleus.position.set(0.92, 0.36, 0.15);
  nucleus.userData = { baseOpacity: 0.92, baseEmissive: 0.26, explodeVec: new THREE.Vector3(0.85, 0.55, 0.35) };
  group.add(nucleus);

  const chloroMeshes = [];
  [[0.85, -0.68, 0.52], [-0.98, 0.75, 0.48], [0.22, 0.85, -0.58], [-1.05, -0.65, -0.45], [0.95, 0.1, -0.68], [-0.15, -0.82, 0.66]].forEach(([x, y, z], i) => {
    const ch = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 20, 16),
      new THREE.MeshPhongMaterial({ color: 0x22c55e, transparent: true, opacity: 0.96, emissive: 0x15803d, emissiveIntensity: 0.32 })
    );
    ch.scale.set(1.55, 0.68, 0.95);
    ch.position.set(x, y, z);
    ch.rotation.set(0.3 * i, 0.5 * i, 0.2);
    ch.userData = { baseOpacity: 0.96, baseEmissive: 0.32 };
    group.add(ch);
    chloroMeshes.push(ch);
  });

  const mitoMeshes = [];
  [[0.55, -0.45, -0.55], [-0.6, 0.65, -0.55]].forEach(([x, y, z]) => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 18, 14),
      new THREE.MeshPhongMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.94, emissive: 0xd97706, emissiveIntensity: 0.25 })
    );
    m.scale.set(1.65, 0.75, 0.75);
    m.position.set(x, y, z);
    m.userData = { baseOpacity: 0.94, baseEmissive: 0.25 };
    group.add(m);
    mitoMeshes.push(m);
  });

  return [
    { key: "wall", label: "الجدار الخلوي (السيليلوز)", desc: "جدار صلب من السيليلوز يحيط بالخلية النباتية ليمنحها الشكل الثابت والدعامة والحماية.", meshes: [wall, wallFrame] },
    { key: "chloro", label: "البلاستيدات الخضراء", desc: "عضيات تحتوي على الكلوروفيل وتقوم بعملية البناء الضوئي لصنع الغذاء ذاتياً باستخدام طاقة الضوء.", meshes: chloroMeshes },
    { key: "vacuole", label: "الفجوة العصارية المركزية", desc: "حويصلة كبيرة تخزن الماء والأملاح والغذاء وتحافظ على ضغط الامتلاء وتماسك النبات.", meshes: [vacuole] },
    { key: "nucleus", label: "النواة", desc: "تدير العمليات الحيوية وتدفعها الفجوة الكبيرة نحو أحد جوانب الخلية النباتية.", meshes: [nucleus] },
    { key: "mito", label: "الميتوكوندريا", desc: "تحول السكر الناتج عن البناء الضوئي إلى طاقة كيميائية (ATP) تستخدمها الخلية.", meshes: mitoMeshes }
  ];
}

/* ================= 3. المجهر الضوئي المركب ================= */
function buildMicroscopeModel(group) {
  const matMetal = (col, em) => new THREE.MeshPhongMaterial({
    color: col, transparent: true, opacity: 0.96, shininess: 95, emissive: em || 0x000000, emissiveIntensity: 0.16
  });

  // القاعدة والذراع
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 1.5), matMetal(0x334155, 0x1e293b));
  base.position.set(0, -1.75, 0);
  base.userData = { baseOpacity: 0.96, baseEmissive: 0.16, explodeVec: new THREE.Vector3(0, -0.65, 0) };
  group.add(base);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.45, 0.36), matMetal(0x475569, 0x1e293b));
  arm.position.set(-0.72, -0.42, 0);
  arm.rotation.z = -0.14;
  arm.userData = { baseOpacity: 0.96, baseEmissive: 0.16, explodeVec: new THREE.Vector3(-0.75, 0, 0) };
  group.add(arm);

  const topArm = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.28, 0.34), matMetal(0x475569, 0x1e293b));
  topArm.position.set(-0.18, 0.78, 0);
  topArm.userData = { baseOpacity: 0.96, baseEmissive: 0.16, explodeVec: new THREE.Vector3(-0.35, 0.4, 0) };
  group.add(topArm);

  // العدسة العينية والأنبوب
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 1.05, 22), matMetal(0x94a3b8, 0x334155));
  tube.position.set(0.35, 1.28, 0);
  tube.rotation.z = -0.22;
  tube.userData = { baseOpacity: 0.96, baseEmissive: 0.16, explodeVec: new THREE.Vector3(0.45, 0.95, 0) };
  group.add(tube);

  const eyepiece = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.21, 0.38, 22), matMetal(0x10b981, 0x059669));
  eyepiece.position.set(0.48, 1.86, 0);
  eyepiece.rotation.z = -0.22;
  eyepiece.userData = { baseOpacity: 0.96, baseEmissive: 0.25, explodeVec: new THREE.Vector3(0.65, 1.25, 0) };
  group.add(eyepiece);

  // القرص الدوار والعدسات الشيئية
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.14, 24), matMetal(0x64748b, 0x1e293b));
  nose.position.set(0.22, 0.56, 0);
  nose.userData = { baseOpacity: 0.96, baseEmissive: 0.16, explodeVec: new THREE.Vector3(0.4, 0.45, 0) };
  group.add(nose);

  const objMeshes = [nose];
  [[0.22, 0.24, 0, 0.55, 0x22d3ee, 0], [0.46, 0.32, 0.18, 0.42, 0xf59e0b, 0.35], [0.02, 0.34, -0.18, 0.36, 0xa855f7, -0.35]].forEach(([x, y, z, h, col, rot]) => {
    const obj = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, h, 16), matMetal(col, col));
    obj.position.set(x, y, z);
    obj.rotation.z = rot;
    obj.userData = { baseOpacity: 0.96, baseEmissive: 0.24, explodeVec: new THREE.Vector3(0.55, 0.35, z * 2.5) };
    group.add(obj);
    objMeshes.push(obj);
  });

  // المنصة والشريحة الزجاجية
  const stagePlate = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.11, 1.15), matMetal(0x0f172a, 0x020617));
  stagePlate.position.set(0.18, -0.45, 0);
  stagePlate.userData = { baseOpacity: 0.96, baseEmissive: 0.16, explodeVec: new THREE.Vector3(0.85, -0.1, 0) };
  group.add(stagePlate);

  const slide = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.04, 0.32),
    new THREE.MeshPhongMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.72, emissive: 0x06b6d4, emissiveIntensity: 0.3 })
  );
  slide.position.set(0.18, -0.36, 0);
  slide.userData = { baseOpacity: 0.72, baseEmissive: 0.3, explodeVec: new THREE.Vector3(1.15, 0.18, 0.35) };
  group.add(slide);

  // مصدر الضوء والضابطان
  const lightLamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.34, 0.28, 22),
    new THREE.MeshPhongMaterial({ color: 0xfde047, transparent: true, opacity: 0.95, emissive: 0xeab308, emissiveIntensity: 0.5 })
  );
  lightLamp.position.set(0.18, -1.45, 0);
  lightLamp.userData = { baseOpacity: 0.95, baseEmissive: 0.5, explodeVec: new THREE.Vector3(0.55, -0.65, 0) };
  group.add(lightLamp);

  const knobMeshes = [];
  [0.24, -0.24].forEach(z => {
    const k = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 20), matMetal(0x34d399, 0x059669));
    k.rotation.x = Math.PI / 2;
    k.position.set(-0.68, -0.82, z);
    k.userData = { baseOpacity: 0.96, baseEmissive: 0.24, explodeVec: new THREE.Vector3(-0.85, -0.2, z * 2.5) };
    group.add(k);
    knobMeshes.push(k);
  });

  return [
    { key: "eyepiece", label: "العدسة العينية والأنبوب", desc: "العدسة التي ينظر منها الباحث وتكبر الصورة غالباً بمقدار 10×، ويتصل بها الأنبوب البصري.", meshes: [eyepiece, tube] },
    { key: "objectives", label: "العدسات الشيئية والقرص الدوار", desc: "عدسات بدرجات تكبير متعددة (صغرى، وسطى، كبرى) تُدار لتكبير العينة بدقة عالية.", meshes: objMeshes },
    { key: "stage", label: "المنصة والشريحة الزجاجية", desc: "السطح الذي تُثبّت عليه الشريحة الزجاجية المحتوية على العينة المراد فحصها.", meshes: [stagePlate, slide] },
    { key: "light", label: "مصدر الضوء", desc: "يرسل حزمة ضوئية عبر الشريحة والعدسات لتوضيح تراكيب الخلايا الدقيقة.", meshes: [lightLamp] },
    { key: "knobs", label: "الضابطان والهيكل", desc: "الضابط الكبير والدقيق لضبط البعد البؤري ووضوح الصورة، والذراع والقاعدة لتثبيت المجهر.", meshes: [...knobMeshes, base, arm, topArm] }
  ];
}

/* ================= 4. جزيء DNA ================= */
function buildProDnaModel(group) {
  const backboneMeshes = [], baseMeshes = [], bondMeshes = [];
  const steps = 18, radius = 1.04, heightStep = 0.23;

  for (let i = 0; i < steps; i++) {
    const y = (i - (steps - 1) / 2) * heightStep;
    const angle = i * 0.46;
    const x1 = Math.cos(angle) * radius, z1 = Math.sin(angle) * radius;
    const x2 = -x1, z2 = -z1;

    [[x1, z1, 0x10b981, 1], [x2, z2, 0x06b6d4, -1]].forEach(([x, z, col, side]) => {
      const s = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 16, 14),
        new THREE.MeshPhongMaterial({ color: col, transparent: true, opacity: 0.96, emissive: col, emissiveIntensity: 0.24 })
      );
      s.position.set(x, y, z);
      s.userData = { baseOpacity: 0.96, baseEmissive: 0.24, explodeVec: new THREE.Vector3(Math.cos(angle) * side * 0.75, 0, Math.sin(angle) * side * 0.75) };
      group.add(s);
      backboneMeshes.push(s);
    });

    const isAT = i % 2 === 0;
    const halfGeo = new THREE.CylinderGeometry(0.05, 0.05, radius * 0.88, 10);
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
      new THREE.SphereGeometry(0.07, 10, 10),
      new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, emissive: 0xffffff, emissiveIntensity: 0.38 })
    );
    bond.position.set(0, y, 0);
    bond.userData = { baseOpacity: 0.92, baseEmissive: 0.38, explodeVec: new THREE.Vector3(0, 0, 0) };
    group.add(bond);
    bondMeshes.push(bond);
  }

  return [
    { key: "backbone", label: "شريطا السكر والفوسفات", desc: "الهيكل الخارجي المزدوج الذي يحمي الشفرة الوراثية ويمنح جزيء DNA شكله اللولبي المستقر.", meshes: backboneMeshes },
    { key: "bases", label: "القواعد النيتروجينية (A-T / C-G)", desc: "تتابع الحروف الوراثية المستخدم في بصمة DNA بالطب الشرعي وفي تقنية شريط شفرات DNA (جين COI) لتمييز الأنواع.", meshes: baseMeshes },
    { key: "bonds", label: "الروابط الهيدروجينية", desc: "روابط وسطية تجمع شريطي الـ DNA معاً وتسمح بانفصالهما أثناء التضاعف.", meshes: bondMeshes }
  ];
}

/* ================= 5. هرم مستويات التصنيف الثمانية ================= */
function buildTaxonomyPyramidModel(group) {
  const tiers = [
    { key: "domain", label: "1. فوق المملكة (Domain)", color: 0xfacc15, size: 3.15, desc: "أوسع المصنفات وتضم مملكة أو أكثر — مثال الدببة: فوق مملكة حقيقية النوى (Eukarya)." },
    { key: "kingdom", label: "2. المملكة (Kingdom)", color: 0xf59e0b, size: 2.8, desc: "تتكون من شعب أو أقسام مترابطة — مثال: المملكة الحيوانية (Animalia)." },
    { key: "phylum", label: "3. الشعبة / القسم (Phylum)", color: 0xf97316, size: 2.45, desc: "تضم طوائف متقاربة (الحبليات Chordata)، ويُستعمل مصطلح «القسم» بدلاً منها في البكتيريا والنباتات." },
    { key: "class", label: "4. الطائفة (Class)", color: 0xef4444, size: 2.1, desc: "تضم رتباً ذات علاقة ببعضها — مثال: طائفة الثدييات (Mammalia)." },
    { key: "order", label: "5. الرتبة (Order)", color: 0xec4899, size: 1.75, desc: "تضم فصائل متقاربة — مثال: رتبة آكلات اللحوم (Carnivora)." },
    { key: "family", label: "6. الفصيلة (Family)", color: 0xa855f7, size: 1.4, desc: "تتكون من أجناس متشابهة متقاربة — مثال: الفصيلة الدبية (Ursidae) التي تضم الدب البني والقطبي والباندا." },
    { key: "genus", label: "7. الجنس (Genus)", color: 0x3b82f6, size: 1.05, desc: "مجموعة من الأنواع الأكثر ترابطاً وتشابهاً — مثال: جنس الدب (Ursus) ذو الجمجمة الضخمة." },
    { key: "species", label: "8. النوع (Species)", color: 0x10b981, size: 0.72, desc: "أضيق المصنفات؛ أفراد تتزاوج وتنتج نسلاً خصباً في الطبيعة — مثال: الدب الأمريكي (americanus) والآسيوي (thibetanus)." }
  ];

  const h = 0.36;
  const startY = -1.42;

  return tiers.map((t, idx) => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(t.size, h, t.size * 0.78),
      new THREE.MeshPhongMaterial({
        color: t.color, transparent: true, opacity: 0.92, shininess: 85,
        emissive: t.color, emissiveIntensity: 0.22
      })
    );
    mesh.position.set(0, startY + idx * (h + 0.04), 0);
    // عند التفكيك تتباعد الطبقات عمودياً بوضوح
    mesh.userData = {
      baseOpacity: 0.92,
      baseEmissive: 0.22,
      explodeVec: new THREE.Vector3(0, (idx - 3.5) * 0.34, 0)
    };
    group.add(mesh);

    return { key: t.key, label: t.label, desc: t.desc, meshes: [mesh] };
  });
}

/* ================= 6. الخلية البكتيرية بدائية النوى ================= */
function buildBacteriaModel(group) {
  function makeCapsuleMeshes(radius, len, material, explodeVec, baseOpacity, baseEmissive) {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 28), material);
    body.rotation.z = Math.PI / 2;
    const leftCap = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 18), material);
    leftCap.position.set(-len / 2, 0, 0);
    const rightCap = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 18), material);
    rightCap.position.set(len / 2, 0, 0);
    [body, leftCap, rightCap].forEach(m => {
      m.userData = { baseOpacity, baseEmissive, explodeVec: explodeVec.clone() };
      group.add(m);
    });
    return [body, leftCap, rightCap];
  }

  const capsuleMat = new THREE.MeshPhongMaterial({
    color: 0x10b981, transparent: true, opacity: 0.18, depthWrite: false,
    side: THREE.DoubleSide, emissive: 0x059669, emissiveIntensity: 0.16
  });
  const capsuleMeshes = makeCapsuleMeshes(1.06, 2.2, capsuleMat, new THREE.Vector3(0, 0.55, 0), 0.18, 0.16);

  const wallMat = new THREE.MeshPhongMaterial({
    color: 0xf59e0b, transparent: true, opacity: 0.32, depthWrite: false,
    side: THREE.DoubleSide, emissive: 0xd97706, emissiveIntensity: 0.24
  });
  const wallMeshes = makeCapsuleMeshes(0.92, 2.08, wallMat, new THREE.Vector3(0, -0.45, 0), 0.32, 0.24);

  // DNA حلقي في منطقة النووي (بلا غشاء نووي)
  const dnaPts = [];
  for (let i = 0; i <= 40; i++) {
    const t = (i / 40) * Math.PI * 2;
    dnaPts.push(new THREE.Vector3(
      Math.cos(t) * 0.85 + Math.sin(t * 3) * 0.18,
      Math.sin(t * 2) * 0.35,
      Math.cos(t * 3) * 0.32
    ));
  }
  const nucleoid = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(dnaPts, true), 64, 0.055, 10, true),
    new THREE.MeshPhongMaterial({ color: 0xa855f7, transparent: true, opacity: 0.96, emissive: 0x7e22ce, emissiveIntensity: 0.35 })
  );
  nucleoid.userData = { baseOpacity: 0.96, baseEmissive: 0.35, explodeVec: new THREE.Vector3(0, 0, 0.75) };
  group.add(nucleoid);

  // بلازميدات ورايبوسومات
  const plasmidMeshes = [];
  [[1.15, 0.28, 0.22], [-1.18, -0.25, -0.24]].forEach(([x, y, z]) => {
    const pl = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.038, 10, 24),
      new THREE.MeshPhongMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95, emissive: 0x0284c7, emissiveIntensity: 0.32 })
    );
    pl.position.set(x, y, z);
    pl.rotation.set(0.6, 0.5, 0.2);
    pl.userData = { baseOpacity: 0.95, baseEmissive: 0.32 };
    group.add(pl);
    plasmidMeshes.push(pl);
  });

  // السوط المتحرك (Flagellum)
  const flagPts = [
    new THREE.Vector3(2.05, 0, 0),
    new THREE.Vector3(2.55, 0.28, 0.15),
    new THREE.Vector3(3.05, -0.26, -0.15),
    new THREE.Vector3(3.55, 0.24, 0.12),
    new THREE.Vector3(3.95, -0.1, 0)
  ];
  const flagellum = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(flagPts), 40, 0.048, 8, false),
    new THREE.MeshPhongMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.95, emissive: 0x0891b2, emissiveIntensity: 0.3 })
  );
  flagellum.position.set(-0.6, 0, 0);
  flagellum.userData = { baseOpacity: 0.95, baseEmissive: 0.3, explodeVec: new THREE.Vector3(0.9, 0, 0) };
  group.add(flagellum);

  // أهداب / شعيرات (Pili)
  const piliMeshes = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const xPos = ((i % 4) - 1.5) * 0.62;
    const p = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.42, 6),
      new THREE.MeshPhongMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.88, emissive: 0x10b981, emissiveIntensity: 0.24 })
    );
    p.position.set(xPos, Math.cos(a) * 1.18, Math.sin(a) * 1.18);
    p.rotation.x = a;
    p.userData = { baseOpacity: 0.88, baseEmissive: 0.24 };
    group.add(p);
    piliMeshes.push(p);
  }

  return [
    { key: "wall", label: "جدار الببتيدوجلايكان", desc: "السمة الفارقة لمملكة البكتيريا؛ شبكة مسامية قوية من سكريات وأحماض أمينية (تغيب هذه المادة في البدائيات).", meshes: wallMeshes },
    { key: "capsule", label: "المحفظة والأهداب", desc: "طبقة خارجية تحمي البكتيريا من الجفاف والمناعة، وشعيرات (أهداب) تساعدها على الالتصاق بالسطوح.", meshes: [...capsuleMeshes, ...piliMeshes] },
    { key: "nucleoid", label: "DNA الحلقي (بلا نواة)", desc: "تقع المادة الوراثية حرة في السيتوبلازم دون غشاء نووي لأن البكتيريا بدائية النوى.", meshes: [nucleoid] },
    { key: "plasmids", label: "البلازميدات", desc: "حلقات صغيرة إضافية من DNA تمنح البكتيريا صفات إضافية مثل مقاومة المضادات الحيوية.", meshes: plasmidMeshes },
    { key: "flagellum", label: "السوط", desc: "تركيب خيطي طويل يساعد البكتيريا على الحركة نحو الضوء أو الغذاء في بيئتها.", meshes: [flagellum] }
  ];
}

/* ================= 7. الفيروس (آكل البكتيريا) ================= */
function buildVirusModel(group) {
  const capsid = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.92, 0),
    new THREE.MeshPhongMaterial({
      color: 0x8b5cf6, transparent: true, opacity: 0.48, shininess: 100,
      depthWrite: false, side: THREE.DoubleSide, emissive: 0x6d28d9, emissiveIntensity: 0.28
    })
  );
  capsid.position.set(0, 1.18, 0);
  capsid.userData = { baseOpacity: 0.48, baseEmissive: 0.28, explodeVec: new THREE.Vector3(0, 0.9, 0) };
  group.add(capsid);

  const capsidWire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.94, 0),
    new THREE.MeshBasicMaterial({ color: 0xc4b5fd, wireframe: true, transparent: true, opacity: 0.65 })
  );
  capsidWire.position.set(0, 1.18, 0);
  capsidWire.userData = { baseOpacity: 0.65, isWireframe: true, explodeVec: new THREE.Vector3(0, 0.9, 0) };
  group.add(capsidWire);

  // الحمض النووي داخل الرأس
  const corePts = [];
  for (let i = 0; i <= 32; i++) {
    const t = (i / 32) * Math.PI * 4;
    corePts.push(new THREE.Vector3(Math.cos(t) * 0.4, 1.18 + Math.sin(t * 0.5) * 0.42, Math.sin(t) * 0.4));
  }
  const genome = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(corePts), 48, 0.055, 8, false),
    new THREE.MeshPhongMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.98, emissive: 0x06b6d4, emissiveIntensity: 0.45 })
  );
  genome.userData = { baseOpacity: 0.98, baseEmissive: 0.45, explodeVec: new THREE.Vector3(0, 1.55, 0) };
  group.add(genome);

  // العنق والغمد الحلزوني
  const sheathMeshes = [];
  const coreTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 1.42, 16),
    new THREE.MeshPhongMaterial({ color: 0x10b981, transparent: true, opacity: 0.92, emissive: 0x059669, emissiveIntensity: 0.22 })
  );
  coreTube.position.set(0, -0.35, 0);
  coreTube.userData = { baseOpacity: 0.92, baseEmissive: 0.22, explodeVec: new THREE.Vector3(0, 0, 0) };
  group.add(coreTube);
  sheathMeshes.push(coreTube);

  for (let i = 0; i < 6; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.048, 10, 22),
      new THREE.MeshPhongMaterial({ color: 0x34d399, transparent: true, opacity: 0.94, emissive: 0x059669, emissiveIntensity: 0.25 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.2 - i * 0.22, 0);
    ring.userData = { baseOpacity: 0.94, baseEmissive: 0.25, explodeVec: new THREE.Vector3(0, (2.5 - i) * 0.08, 0) };
    group.add(ring);
    sheathMeshes.push(ring);
  }

  // الصفيحة القاعدية والألياف الذيلية الستة
  const baseplate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.46, 0.16, 6),
    new THREE.MeshPhongMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.96, emissive: 0xd97706, emissiveIntensity: 0.26 })
  );
  baseplate.position.set(0, -1.12, 0);
  baseplate.userData = { baseOpacity: 0.96, baseEmissive: 0.26, explodeVec: new THREE.Vector3(0, -0.65, 0) };
  group.add(baseplate);

  const fiberMeshes = [baseplate];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const dx = Math.cos(a), dz = Math.sin(a);
    const legPts = [
      new THREE.Vector3(dx * 0.36, -1.12, dz * 0.36),
      new THREE.Vector3(dx * 1.05, -0.78, dz * 1.05),
      new THREE.Vector3(dx * 1.52, -1.85, dz * 1.52)
    ];
    const leg = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(legPts), 16, 0.036, 8, false),
      new THREE.MeshPhongMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.95, emissive: 0xd97706, emissiveIntensity: 0.24 })
    );
    leg.userData = { baseOpacity: 0.95, baseEmissive: 0.24, explodeVec: new THREE.Vector3(dx * 0.7, -0.65, dz * 0.7) };
    group.add(leg);
    fiberMeshes.push(leg);
  }

  return [
    { key: "capsid", label: "المحفظة البروتينية (Capsid)", desc: "غلاف بروتيني هندسي يحيط بالحمض النووي ويحميه؛ والفيروس ليس خلية ولا يمتلك عضيات.", meshes: [capsid, capsidWire] },
    { key: "genome", label: "الحمض النووي (DNA / RNA)", desc: "المادة الوراثية التي يحقنها الفيروس داخل الخلية المضيفة ليتضاعف (لا يُعد حياً خارج الخلية المضيفة).", meshes: [genome] },
    { key: "sheath", label: "العنق والغمد الحلزوني", desc: "ينقبض الغمد كالمحقنة لدفع الحمض النووي الفيروسي عبر جدار الخلية المضيفة.", meshes: sheathMeshes },
    { key: "fibers", label: "الصفيحة القاعدية والألياف الذيلية", desc: "تتعرف على مستقبلات سطح الخلية المضيفة وتثبّت الفيروس بإحكام قبل الحقن.", meshes: fiberMeshes }
  ];
}

/* ================= 8. مخطط العلاقات التركيبية 3D ================= */
function buildCladogramModel(group) {
  function makeBar(p1, p2, col, r) {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, len, 14),
      new THREE.MeshPhongMaterial({ color: col, transparent: true, opacity: 0.94, emissive: col, emissiveIntensity: 0.24 })
    );
    mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    mesh.userData = { baseOpacity: 0.94, baseEmissive: 0.24 };
    group.add(mesh);
    return mesh;
  }

  const rootPt = new THREE.Vector3(-1.85, -1.45, 0);
  const split1 = new THREE.Vector3(-0.75, -0.5, 0);
  const split2 = new THREE.Vector3(0.45, 0.45, 0);
  const endA = new THREE.Vector3(-1.15, 1.42, 0.35);
  const endC = new THREE.Vector3(0.25, 1.48, -0.35);
  const endB = new THREE.Vector3(1.65, 1.42, 0.25);

  const trunk1 = makeBar(rootPt, split1, 0x10b981, 0.085);
  const trunk2 = makeBar(split1, split2, 0x10b981, 0.075);
  const branchA = makeBar(split1, endA, 0x38bdf8, 0.065);
  const branchC = makeBar(split2, endC, 0xa855f7, 0.065);
  const branchB = makeBar(split2, endB, 0xf59e0b, 0.065);

  const nodeMat = new THREE.MeshPhongMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.98, emissive: 0xe11d48, emissiveIntensity: 0.45 });
  const trait1 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 14), nodeMat);
  trait1.position.set(-1.32, -1.0, 0);
  trait1.userData = { baseOpacity: 0.98, baseEmissive: 0.45, explodeVec: new THREE.Vector3(-0.4, -0.5, 0.4) };
  group.add(trait1);

  const trait3 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 14), nodeMat.clone());
  trait3.position.set(-0.15, 0.0, 0);
  trait3.userData = { baseOpacity: 0.98, baseEmissive: 0.45, explodeVec: new THREE.Vector3(0, 0, 0.65) };
  group.add(trait3);

  const makeTip = (pos, col, exp) => {
    const s = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 24, 18),
      new THREE.MeshPhongMaterial({ color: col, transparent: true, opacity: 0.96, emissive: col, emissiveIntensity: 0.32 })
    );
    s.position.copy(pos);
    s.userData = { baseOpacity: 0.96, baseEmissive: 0.32, explodeVec: exp };
    group.add(s);
    return s;
  };

  const tipA = makeTip(endA, 0x38bdf8, new THREE.Vector3(-0.6, 0.6, 0.4));
  const tipC = makeTip(endC, 0xa855f7, new THREE.Vector3(0, 0.75, -0.5));
  const tipB = makeTip(endB, 0xf59e0b, new THREE.Vector3(0.6, 0.6, 0.4));

  return [
    { key: "traits", label: "عقد الصفات المشتركة والمشتقة", desc: "العقد الحمراء تمثل الصفات: الخاصية 1 مشتركة بين A و B و C، والخاصية 3 المشتقة (رمز 1) تجمع B و C معاً.", meshes: [trait1, trait3, trunk1, trunk2] },
    { key: "orgA", label: "المخلوق A (الأزرق)", desc: "ينفرد بالخاصية المشتقة 4 ويفتقر للخاصيتين 2 و 3 (حسب جدول مختبر الأحياء ص 55)، لذا يتفرع أولاً.", meshes: [tipA, branchA] },
    { key: "orgC", label: "المخلوق C (البنفسجي)", desc: "يشترك مع المخلوق B في الخاصية المشتقة 3، ويقع وسط المخطط بين A و B.", meshes: [tipC, branchC] },
    { key: "orgB", label: "المخلوق B (الذهبي)", desc: "الأكثر اشتراكاً في الصفات المشتقة (يمتلك الخصائص 1 و 2 و 3)، وهو الأقرب تصنيفياً إلى C.", meshes: [tipB, branchB] }
  ];
}