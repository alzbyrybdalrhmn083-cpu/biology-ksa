/* ==========================================================================
 * noise.glsl.js — مكتبة GLSL مشتركة لخلفيات الفصول (إجرائية 100٪)
 * simplex3D + fbm (عدد طبقات متغيّر) + curl + hex SDF + أدوات المنطقة الآمنة والضباب
 * متوافقة مع WebGL1/GLSL ES 1.0 (Three.js r128 ShaderMaterial).
 * ========================================================================== */

/* الموحّدات المشتركة بين كل خامات الخلفية (تُعرَّف مرة واحدة لكل برنامج) */
export const SHARED_UNIFORMS_GLSL = /* glsl */`
uniform float uTime;        // زمن العالم الخاص (لا يُعاد ضبطه بين الدروس)
uniform float uFade;        // 0..1 أثناء الانتقال
uniform float uTheme;       // 0 داكن ← 1 فاتح (يتدرّج خلال 400ms)
uniform vec4  uSafeRect;    // مستطيل الكتاب في NDC (minX, minY, maxX, maxY)
uniform float uSafeFeather;
uniform float uBookViewZ;   // عمق الحافة البعيدة للكتاب في فضاء الكاميرا (سالب)
uniform float uFogNear;
uniform float uFogFar;
uniform float uDensity;
uniform float uPixelRatio;
uniform float uMaxPx;       // أقصى حجم نقطة (6px سطح المكتب / 4px جوال) × DPR
uniform float uReducedMotion;
uniform float uOct;         // عدد طبقات fbm (1..4)
uniform float uSimple;      // 1 = تبسيط الأشعة/الانكسارات (سلّم الأداء)
uniform float uNoFlash;     // 1 = بلا وميض (تقليل الحركة)
uniform vec2  uRes;         // دقة مخزن الرسم بالبكسل
`;

export const NOISE_GLSL = /* glsl */`
vec3 bgMod289(vec3 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 bgMod289(vec4 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 bgPermute(vec4 x){ return bgMod289(((x * 34.0) + 1.0) * x); }
vec4 bgTaylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = bgMod289(i);
  vec4 p = bgPermute(bgPermute(bgPermute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = bgTaylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}
/* fbm بعدد طبقات يتحكم فيه uOct (≤ 4 سطح مكتب / 2 جوال) */
float fbm(vec3 p){
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uOct) break;
    s += a * snoise(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5;
  }
  return s;
}
/* حقل curl تقريبي (6 تقييمات simplex) — يُستعمل في الرؤوس فقط */
vec3 curlNoise(vec3 p){
  const float e = 0.12;
  float n1 = snoise(p + vec3(0.0, e, 0.0)), n2 = snoise(p - vec3(0.0, e, 0.0));
  float n3 = snoise(p + vec3(0.0, 0.0, e)), n4 = snoise(p - vec3(0.0, 0.0, e));
  float n5 = snoise(p + vec3(e, 0.0, 0.0)), n6 = snoise(p - vec3(e, 0.0, 0.0));
  return vec3(n1 - n2 - (n3 - n4), n3 - n4 - (n5 - n6), n5 - n6 - (n1 - n2)) / (2.0 * e);
}
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
/* مسافة سداسية: تعيد (مسافة الحافة، معرّف الخلية) */
vec4 hexCell(vec2 p){
  const vec2 s = vec2(1.0, 1.7320508);
  vec4 hc = floor(vec4(p, p - vec2(0.5, 1.0)) / s.xyxy) + 0.5;
  vec4 h = vec4(p - hc.xy * s, p - (hc.zw + 0.5) * s);
  vec4 r = dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec4(h.xy, hc.xy) : vec4(h.zw, hc.zw + 9.73);
  vec2 q = abs(r.xy);
  float edge = 0.5 - max(dot(q, s * 0.5), q.x);
  return vec4(edge, r.xy, hash12(r.zw));
}
/* لوحة ألوان جيبية للتقزّح (thin-film) */
vec3 iridescence(float t){ return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67))); }
`;

/* أدوات الرؤوس: حدّ العمق (لا شيء أقرب من الحافة البعيدة للكتاب) + الضباب + تنافر المنطقة الآمنة */
export const VERTEX_HELPERS_GLSL = /* glsl */`
varying float vFog;
varying float vDepth;
/* يدفع الموضع للخلف على امتداد شعاع الرؤية إن اقترب أكثر من الكتاب */
vec4 bgClampView(vec4 mv){
  float lim = uBookViewZ - 0.6;
  if (mv.z > lim) {
    if (mv.z < -0.05) mv.xyz *= lim / mv.z;
    else mv = vec4(0.0, 0.0, 10.0, 1.0); // خلف الكاميرا: يُقصّ
  }
  return mv;
}
/* تنافر جانبي ناعم خارج أسطوانة الكتاب (مستطيل الكتاب ممتدّاً على اتجاه النظر) */
vec4 bgRepel(vec4 mv, float strength){
  vec4 clip = projectionMatrix * mv;
  if (clip.w <= 0.0) return mv;
  vec2 ndc = clip.xy / clip.w;
  vec2 c = 0.5 * (uSafeRect.xy + uSafeRect.zw);
  vec2 h = max(0.5 * (uSafeRect.zw - uSafeRect.xy), vec2(0.05)) * 1.12;
  vec2 q = (ndc - c) / h;
  float d = length(q);
  if (d < 1.0) {
    vec2 dir = d > 1e-4 ? q / d : vec2(1.0, 0.0);
    /* يُضغط الداخل في حلقة قرب الحافة (متصل عند d = 1) */
    float nd = max(mix(d, 0.9 + 0.1 * d, strength), d);
    vec2 dn = dir * (nd - d) * h;
    mv.xy += dn * (-mv.z) / vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
  }
  return mv;
}
vec4 bgProjectMV(vec4 mv){
  mv = bgClampView(mv);
  vDepth = -mv.z;
  vFog = smoothstep(uFogNear, uFogFar, vDepth);
  return projectionMatrix * mv;
}
vec4 bgProject(vec3 localPos){ return bgProjectMV(modelViewMatrix * vec4(localPos, 1.0)); }
float bgPointSize(float worldSize){
  float px = worldSize * projectionMatrix[1][1] * 0.5 * uRes.y / max(vDepth, 0.1);
  return clamp(px, 1.0, uMaxPx);
}
`;

export const FRAGMENT_HELPERS_GLSL = /* glsl */`
varying float vFog;
varying float vDepth;
/* قناع المنطقة الآمنة: 0 داخل منطقة الكتاب ← 1 خارجها (قطع ناقص فائق يغطي زوايا المستطيل) */
float bgSafeMask(){
  vec2 ndc = gl_FragCoord.xy / uRes * 2.0 - 1.0;
  vec2 c = 0.5 * (uSafeRect.xy + uSafeRect.zw);
  vec2 h = max(0.5 * (uSafeRect.zw - uSafeRect.xy), vec2(0.02));
  vec2 q = abs((ndc - c) / h);
  q = q * q; q = q * q;
  float d = pow(q.x + q.y, 0.25) - 1.0;
  return smoothstep(0.0, uSafeFeather, d);
}
/* الإخراج النهائي: تخفيف التباين/الألفا داخل منطقة الكتاب + إزالة 40٪ من التشبّع + ضباب العمق + التلاشي */
vec4 bgOut(vec3 col, float a){
  float m = bgSafeMask();
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(l), col, mix(0.6, 1.0, m));
  a *= mix(0.22, 1.0, m);
  a *= (1.0 - vFog) * uFade * mix(1.4, 1.2, uTheme);
  return vec4(col, clamp(a, 0.0, 1.0));
}
/* جسيم نقطي: توهّج غاوسي في الداكن، ونواة "حبر" بحافة فاتحة في الفاتح */
vec4 bgSprite(vec3 col, float a){
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(p, p);
  if (r2 > 1.0) discard;
  float glow = exp(-r2 * 4.5) * 0.9 + exp(-r2 * 20.0) * 0.6;
  float r = sqrt(r2);
  float core = smoothstep(0.95, 0.45, r);
  float k = mix(glow, core, uTheme);
  vec3 c = mix(col, mix(col, vec3(1.0), 0.55), uTheme * smoothstep(0.55, 0.95, r));
  return bgOut(c, a * k);
}
`;
