/**
 * The carbon twill, shared by the page surface (carbon-surface.tsx) and the hero reveal
 * (carbon-reveal-gl.ts) so both show the same carbon. Maths unchanged from the reference mock
 * (~/Projects/manly-prompts/mock.html); `lit` is scaled by `shade` before the soft shoulder.
 *
 * fc: gl_FragCoord.xy. uv: fc / resolution.y. lp: light position in uv units.
 */
export const CARBON_WEAVE_GLSL = `
  const float PI = 3.14159265;
  vec3 carbonWeave(vec2 fc, vec2 uv, vec2 lp, float cell, float boost, float gain, float shade) {
    vec2 q = fc / cell;
    vec2 r = vec2(q.x + q.y, q.y - q.x) * 0.70710678;
    vec2 c = floor(r);
    vec2 f = fract(r);
    float wt = step(mod(c.x - c.y, 4.0), 1.5);
    float sx = PI * cos(PI * f.x);
    float sy = PI * cos(PI * f.y);
    vec2 g = mix(vec2(0.0, sy), vec2(sx, 0.0), wt);
    float prof = mix(sin(PI * f.y), sin(PI * f.x), wt);
    vec3 n = normalize(vec3(-g * 0.5, 1.0));
    vec3 T = mix(vec3(1.0, 0.0, 0.0), vec3(0.0, 1.0, 0.0), wt);
    vec3 Lv = normalize(vec3(lp - uv, 0.42));
    vec3 L = vec3((Lv.x + Lv.y) * 0.70710678, (Lv.y - Lv.x) * 0.70710678, Lv.z);
    vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
    float tH = dot(T, H);
    float aniso = pow(sqrt(max(1.0 - tH * tH, 0.0)), 22.0);
    float nh = max(dot(n, H), 0.0);
    float spec = aniso * pow(nh, 8.0);
    float coat = pow(max(H.z, 0.0), 160.0);
    float d = length(lp - uv);
    float att = 1.0 / (1.0 + d * d * 6.0);
    float lit = (spec * 1.5 + coat * 0.9 + max(dot(n, L), 0.0) * 0.05) * att * (1.0 + boost * 1.2) * gain * shade;
    lit = lit / (1.0 + lit * 0.6);
    vec3 col = vec3(0.004) + vec3(0.010) * prof;
    col *= smoothstep(0.02, 0.28, prof) * 0.8 + 0.2;
    col += vec3(1.0, 0.90, 0.75) * lit * (0.35 + 0.65 * prof);
    return col;
  }
`;
