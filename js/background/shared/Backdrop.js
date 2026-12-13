/* ==========================================================================
 * Backdrop.js — رباعي شاشة كاملة: تدرّج + ضباب ملوّن بتشويه المجال + تظليل
 * أطراف + حُبيبات فيلم + شريطان أخف تحت الشريطين العلوي والسفلي.
 * لا عمق (depthTest/depthWrite = false) و renderOrder = -1000.
 * ========================================================================== */
import { SHARED_UNIFORMS_GLSL, NOISE_GLSL } from './noise.glsl.js';
const THREE = window.THREE;

export function createBackdrop(shared) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const uniforms = Object.assign({}, shared, {
    uBase0: { value: new THREE.Color() }, uBase1: { value: new THREE.Color() }, uHaze: { value: new THREE.Color() },
    uBgTime: { value: 0 }, uLive: { value: 1 },
    uBands: { value: new THREE.Vector2(0.9, 0.1) } // حدود الشريط العلوي/السفلي (0..1 من الأسفل)
  });
  const mat = new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false, transparent: false,
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: SHARED_UNIFORMS_GLSL + NOISE_GLSL + /* glsl */`
      uniform vec3 uBase0; uniform vec3 uBase1; uniform vec3 uHaze;
      uniform float uBgTime; uniform float uLive; uniform vec2 uBands;
      varying vec2 vUv;
      void main(){
        vec2 uv = gl_FragCoord.xy / uRes;
        float asp = uRes.x / max(uRes.y, 1.0);
        vec2 p = (uv - vec2(0.5, 0.46)) * vec2(asp, 1.0);
        float r = length(p * vec2(0.82, 1.0));
        /* تدرّج: الوسط أفتح قليلاً (base1) والأطراف/الأعلى أعمق (base0) */
        float g = smoothstep(0.05, 0.95, r) * 0.75 + (uv.y) * 0.25;
        vec3 col = mix(uBase1, uBase0, clamp(g, 0.0, 1.0));
        /* ضباب ملوّن بتشويه المجال (طبقتان كحدّ أقصى على الجوال) */
        float t = uBgTime * 0.018;
        vec3 q = vec3(p * 1.6, t);
        vec2 w = vec2(fbm(q + vec3(0.0, 0.0, 1.3)), fbm(q + vec3(5.2, 1.3, 2.1)));
        float hz = fbm(vec3(p * 1.6 + w * 0.9, t * 1.4 + 3.0)) * 0.5 + 0.5;
        hz = smoothstep(0.35, 0.95, hz) * uLive;
        float hk = mix(0.085, 0.05, uTheme);
        col = mix(col, uHaze, hz * hk * mix(1.0, 0.55, 1.0 - smoothstep(0.15, 0.6, r)));
        /* الأطراف: تعتيم ناعم ≤ 35٪ (داكن) أو رفع إضاءة أبيض (فاتح) */
        float vig = smoothstep(0.38, 1.15, r);
        vec3 dark = col * (1.0 - 0.35 * vig);
        vec3 light = mix(col, vec3(1.0), 0.45 * vig);
        col = mix(dark, light, uTheme);
        /* تخفيف 15٪ تحت الشريطين الزجاجيين لثبات قراءتهما */
        float band = smoothstep(uBands.x - 0.03, uBands.x + 0.01, uv.y) + (1.0 - smoothstep(uBands.y - 0.01, uBands.y + 0.03, uv.y));
        col *= 1.0 - band * mix(0.15, 0.05, uTheme);
        /* حبيبات فيلم 2.5٪ داكن / 1.2٪ فاتح */
        float gr = hash12(gl_FragCoord.xy + fract(uBgTime * 7.31) * 113.0) - 0.5;
        col += gr * mix(0.025, 0.012, uTheme);
        gl_FragColor = vec4(col, 1.0);
      }`
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false; mesh.renderOrder = -1000; mesh.name = 'bg-backdrop';
  return { mesh, uniforms };
}
