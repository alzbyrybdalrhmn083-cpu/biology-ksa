/* ==========================================================================
 * OrganicGround.js — بديل الأرضية الشبكية: قرص أفقي عضوي بتضاريس fbm،
 * توهّج تلامس تحت الكتاب (مطابق لموضع وشدة الهالة القديمة: نصف قطر 7، ألفا 0.48)،
 * انكسارات ماء اختيارية (الفصل 9)، ويذوب في الضباب نحو الأفق.
 * يقع تحت مستوى الكتاب (y = -0.6) ويُرسم في bgScene فقط.
 * ========================================================================== */
import { SHARED_UNIFORMS_GLSL, NOISE_GLSL } from './noise.glsl.js';
const THREE = window.THREE;

export function createGround(shared) {
  const geo = new THREE.CircleGeometry(26, 72);
  const uniforms = Object.assign({}, shared, {
    uGround: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uCausticCol: { value: new THREE.Color() },
    uRelief: { value: 0.5 }, uCaustic: { value: 0 }, uGlowK: { value: 1 },
    uBgTime: { value: 0 }, uLive: { value: 1 }
  });
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: /* glsl */`
      varying vec3 vW;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: SHARED_UNIFORMS_GLSL + NOISE_GLSL + /* glsl */`
      uniform vec3 uGround; uniform vec3 uGlow; uniform vec3 uCausticCol;
      uniform float uRelief; uniform float uCaustic; uniform float uGlowK; uniform float uBgTime; uniform float uLive;
      varying vec3 vW;
      float caustics(vec2 p, float t){
        /* طبقتا simplex بزمنين متعاكسين، ثم شحذ بـ smoothstep (≤ 3 تقييمات) */
        float a = snoise(vec3(p * 0.55, t * 0.35));
        float b = snoise(vec3(p * 0.55 + 3.7, -t * 0.35));
        float c = 1.0 - abs(a + b) * 0.9;
        if (uSimple < 0.5) c *= 0.75 + 0.25 * (snoise(vec3(p * 1.3, t * 0.5)) * 0.5 + 0.5);
        return smoothstep(0.62, 0.98, c);
      }
      void main(){
        vec2 p = vW.xz;
        float r = length(p * vec2(0.85, 1.0));
        float t = uBgTime;
        /* تضاريس عضوية: fbm بتشويه مجال خفيف */
        float n = fbm(vec3(p * 0.28 + 0.6 * vec2(snoise(vec3(p * 0.12, 1.0)), snoise(vec3(p * 0.12, 7.0))), t * 0.01));
        float shade = 1.0 + n * 0.22 * uRelief;
        vec3 col = uGround * shade;
        /* انكسارات الماء: إضافة مضيئة (داكن) أو رفع أبيض (فاتح) */
        if (uCaustic > 0.001) {
          float c = caustics(p + vec2(t * 0.05, t * 0.03), t) * uCaustic * uLive;
          col = mix(col + uCausticCol * c * 0.2, mix(col, uCausticCol, c * 0.45), uTheme);
        }
        /* توهّج التلامس (الداكن فقط، كما كانت الهالة القديمة مخفية في الفاتح) */
        float gl = clamp(1.0 - r / 7.0, 0.0, 1.0);
        col += uGlow * gl * 0.48 * 0.55 * uGlowK * (1.0 - uTheme);
        /* يذوب في الضباب/الخلفية نحو الأطراف */
        float a = (1.0 - smoothstep(4.2, 10.5, r)) * 0.92;
        gl_FragColor = vec4(col, a);
      }`
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2; mesh.position.y = -0.6;
  mesh.frustumCulled = false; mesh.renderOrder = -900; mesh.name = 'bg-ground';
  return { mesh, uniforms };
}
