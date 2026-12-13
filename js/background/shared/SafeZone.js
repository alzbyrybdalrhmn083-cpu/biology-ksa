/* ==========================================================================
 * SafeZone.js — يحسب مستطيل الكتاب على الشاشة (NDC) وعمق حافته البعيدة
 * قراءة فقط: Box3.setFromObject على مجموعة الكتاب، لا يغيّر أي شيء فيها.
 * التحديث مخنوق إلى ≤ 10Hz (يشمل تغيّر الحجم/الكاميرا/الدوران/فتح وإغلاق الكتاب).
 * ========================================================================== */
const THREE = window.THREE;

export class SafeZone {
  constructor(camera, bookObj, uniforms) {
    this.camera = camera; this.book = bookObj; this.u = uniforms;
    this.box = new THREE.Box3();
    this.v = new THREE.Vector3();
    this.acc = 1; // يحدّث فوراً في أول إطار
    this.pad = 0.06;
  }
  update(dt, force) {
    this.acc += dt;
    if (!force && this.acc < 0.1) return;
    this.acc = 0;
    const cam = this.camera, box = this.box, v = this.v;
    if (!this.book) return;
    box.setFromObject(this.book);
    if (box.isEmpty()) return;
    cam.updateMatrixWorld();
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, zFar = 0;
    for (let i = 0; i < 8; i++) {
      v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
      v.applyMatrix4(cam.matrixWorldInverse);
      if (v.z < zFar) zFar = v.z; // الأبعد (الأكثر سالبية)
      v.applyMatrix4(cam.projectionMatrix);
      if (v.x < x0) x0 = v.x; if (v.x > x1) x1 = v.x; if (v.y < y0) y0 = v.y; if (v.y > y1) y1 = v.y;
    }
    const p = this.pad * 2; // 6٪ من عرض/ارتفاع منفذ العرض (NDC يمتد على 2)
    this.u.uSafeRect.value.set(Math.max(-1.2, x0 - p), Math.max(-1.2, y0 - p), Math.min(1.2, x1 + p), Math.min(1.2, y1 + p));
    this.u.uBookViewZ.value = zFar;
  }
}
