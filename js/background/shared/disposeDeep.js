/* ==========================================================================
 * disposeDeep.js — إتلاف كل ما أنشأه العالم: هندسات، خامات، خرائط، أهداف رسم
 * ========================================================================== */
const TEX_KEYS = ['map', 'alphaMap', 'emissiveMap', 'normalMap', 'bumpMap', 'envMap'];
export function disposeDeep(root) {
  if (!root) return;
  const seen = new Set();
  root.traverse(o => {
    if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    mats.forEach(m => {
      if (seen.has(m)) return; seen.add(m);
      TEX_KEYS.forEach(k => { if (m[k] && m[k].isTexture && !seen.has(m[k])) { seen.add(m[k]); m[k].dispose(); } });
      if (m.uniforms) Object.keys(m.uniforms).forEach(k => {
        const v = m.uniforms[k] && m.uniforms[k].value;
        if (v && v.isTexture && !v.userData.bgShared && !seen.has(v)) { seen.add(v); v.dispose(); }
        if (v && v.isWebGLRenderTarget && !seen.has(v)) { seen.add(v); v.dispose(); }
      });
      m.dispose();
    });
  });
  if (root.parent) root.parent.remove(root);
}
