// Generated from skwd-paper (https://github.com/liixini/skwd-paper) by a conversion
// script; do not edit by hand. Shaders are ported from desktop GLSL 3.30 to GLSL ES 3.00.
//
// Copyright (c) 2025-2026 liixini. MIT License; see THIRD_PARTY_NOTICES.md.
// The Studio transitions include code derived from three.js (MIT, three.js authors).

/** Transition fragment shaders keyed by skwd-paper effect id. */
export const EFFECT_SHADERS: Record<string, string> = {
  "pixelate": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
void main() {
    float bump = 1.0 - abs(u_progress - 0.5) * 2.0;
    float blocks = mix(800.0, 12.0, bump);
    vec2 q = floor(v_uv * blocks) / blocks + 0.5 / blocks;
    vec4 a = texture(u_tex_old, q);
    vec4 b = texture(u_tex_new, q);
    frag = mix(a, b, smoothstep(0.0, 1.0, u_progress));
}
`,
  "iris": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
void main() {
    vec2 c = v_uv - vec2(0.5);
    c.x *= 1.7777;
    float d = length(c);
    float r = u_progress * 1.2;
    float feather = 0.05;
    float t = smoothstep(r + feather, r - feather, d);
    float edge = exp(-abs(d - r) * 100.0);
    vec3 chrom = vec3(
        texture(u_tex_new, v_uv + vec2(0.012, 0.0) * edge).r,
        texture(u_tex_new, v_uv).g,
        texture(u_tex_new, v_uv - vec2(0.012, 0.0) * edge).b
    );
    vec4 a = texture(u_tex_old, v_uv);
    frag = mix(a, vec4(chrom, 1.0), t);
}
`,
  "glitch": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
void main() {
    vec2 p = v_uv;
    vec2 block = floor(p.xy / vec2(16.0));
    vec2 uv_noise = block / vec2(64.0);
    uv_noise += floor(vec2(u_progress) * vec2(1200.0, 3500.0)) / vec2(64.0);
    vec2 dist = u_progress > 0.0 ? (fract(uv_noise) - 0.5) * 0.3 * (1.0 - u_progress) : vec2(0.0);
    vec2 red = p + dist * 0.2;
    vec2 green = p + dist * 0.3;
    vec2 blue = p + dist * 0.5;
    frag = vec4(
        mix(texture(u_tex_old, red), texture(u_tex_new, red), u_progress).r,
        mix(texture(u_tex_old, green), texture(u_tex_new, green), u_progress).g,
        mix(texture(u_tex_old, blue), texture(u_tex_new, blue), u_progress).b,
        1.0
    );
}
`,
  "voronoi-shatter": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
vec2 hash2(vec2 p) {
    return fract(sin(vec2(dot(p, vec2(127.1, 311.7)),
                          dot(p, vec2(269.5, 183.3)))) * 43758.5453);
}
void main() {
    float scale = 14.0;
    vec2 p = v_uv * scale;
    vec2 g = floor(p);
    vec2 f = fract(p);
    float min_d = 100.0;
    vec2 cell = g;
    for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
            vec2 nb = vec2(float(x), float(y));
            vec2 q = nb + hash2(g + nb) - f;
            float d = dot(q, q);
            if (d < min_d) { min_d = d; cell = g + nb; }
        }
    }
    vec2 dir = normalize(hash2(cell) - 0.5 + vec2(0.0001));
    float seed = hash2(cell).x;
    float shard_p = smoothstep(seed * 0.5, seed * 0.5 + 0.5, u_progress);
    vec2 displaced = v_uv - dir * shard_p * 1.5;
    vec4 a = texture(u_tex_old, displaced);
    vec4 b = texture(u_tex_new, v_uv);
    frag = mix(a, b, smoothstep(0.0, 0.5, shard_p));
}
`,
  "heat-melt": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
const bool direction_v = true;
const float l_threshold = 0.65;
const bool above_v = false;
float rand(vec2 co) { return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 mod289v3(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289v2(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289v3(((x * 34.0) + 1.0) * x); }
float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289v2(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
}
float luminance(vec4 color) { return color.r * 0.299 + color.g * 0.587 + color.b * 0.114; }
void main() {
    vec2 center = vec2(1.0, direction_v ? 1.0 : 0.0);
    vec2 p = v_uv;
    if (u_progress == 0.0) { frag = texture(u_tex_old, p); return; }
    if (u_progress == 1.0) { frag = texture(u_tex_new, p); return; }
    float x = u_progress;
    float dist = distance(center, p) - u_progress * exp(snoise(vec2(p.x, 0.0)));
    float r = x - rand(vec2(p.x, 0.1));
    float m;
    if (above_v) {
        m = (dist <= r && luminance(texture(u_tex_old, p)) > l_threshold) ? 1.0 : (u_progress * u_progress * u_progress);
    } else {
        m = (dist <= r && luminance(texture(u_tex_old, p)) < l_threshold) ? 1.0 : (u_progress * u_progress * u_progress);
    }
    frag = mix(texture(u_tex_old, p), texture(u_tex_new, p), m);
}
`,
  "plasma-flow": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
    float p = u_progress;
    vec2 flow = vec2(
        noise(v_uv * 5.0 + vec2(p * 2.0, 0.0)),
        noise(v_uv * 5.0 + vec2(0.0, p * 2.0))
    ) - 0.5;
    float intensity = sin(p * 3.14159) * 0.18;
    vec2 distorted = v_uv + flow * intensity;
    vec4 a = texture(u_tex_old, distorted);
    vec4 b = texture(u_tex_new, distorted);
    frag = mix(a, b, smoothstep(0.2, 0.8, p));
}
`,
  "ink-splash": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 5; i++) {
        v += amp * noise(p);
        p *= 2.1;
        amp *= 0.5;
    }
    return v;
}
void main() {
    float p = u_progress;
    float blob = fbm(v_uv * 3.5);
    float fingers = fbm(v_uv * 14.0);
    float distortion = (blob - 0.5) * 0.5 + (fingers - 0.5) * 0.18;
    vec2 c = v_uv - vec2(0.5);
    c.x *= 1.7777;
    float d = length(c);
    float splash_d = d + distortion;
    float boundary = p * 1.7 - 0.15;
    float diff = splash_d - boundary;
    float reveal = smoothstep(0.04, -0.04, diff);
    float edge_outer = smoothstep(0.16, 0.02, diff);
    float edge_inner = smoothstep(0.02, -0.04, diff);
    float edge = edge_outer * (1.0 - edge_inner);
    vec4 a = texture(u_tex_old, v_uv);
    vec4 b = texture(u_tex_new, v_uv);
    vec4 mixed = mix(a, b, reveal);
    vec3 ink = vec3(0.03, 0.01, 0.06);
    mixed.rgb = mix(mixed.rgb, ink, edge * 0.95);
    float fingers_pre = smoothstep(0.25, 0.05, diff) * (1.0 - reveal);
    mixed.rgb = mix(mixed.rgb, ink, fingers_pre * fingers * 0.4);
    frag = mixed;
}
`,
  "smoke": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 6; i++) {
        v += amp * noise(p);
        p *= 2.0;
        amp *= 0.5;
    }
    return v;
}
vec2 warp_r;
float warpedFbm(vec2 p, float t) {
    vec2 q = vec2(fbm(p), fbm(p + vec2(5.2, 1.3)));
    warp_r = vec2(fbm(p + 6.0 * q + vec2(1.7, 9.2) + 0.25 * t),
                  fbm(p + 6.0 * q + vec2(8.3, 2.8) + 0.22 * t));
    return fbm(p + 5.0 * warp_r);
}
void main() {
    float p = u_progress;
    vec2 uv = v_uv;
    float t = p * 12.0;
    float fluid = warpedFbm(uv * 2.0, t);
    vec2 center = uv - 0.5;
    float dist = length(center * vec2(1.0, 0.7));
    float visibility = (1.0 - dist) * 1.2 + fluid * 0.7;
    float reveal_progress = p * 2.5 - 0.4;
    float reveal_mask = smoothstep(visibility - 0.4, visibility + 0.4, reveal_progress);
    float distort_strength = sin(p * 3.14159) * 0.35;
    vec2 warped_uv = uv + (warp_r - 0.5) * distort_strength;
    vec4 a = texture(u_tex_old, warped_uv);
    vec4 b = texture(u_tex_new, warped_uv);
    frag = mix(a, b, reveal_mask);
}
`,
  "chromatic-bloom": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
void main() {
    float p = u_progress;
    float intensity = sin(p * 3.14159);
    vec2 c = v_uv - vec2(0.5);
    vec2 dir = c * intensity * 0.15;
    vec3 oldc = vec3(
        texture(u_tex_old, v_uv + dir).r,
        texture(u_tex_old, v_uv).g,
        texture(u_tex_old, v_uv - dir).b
    );
    vec3 newc = vec3(
        texture(u_tex_new, v_uv + dir).r,
        texture(u_tex_new, v_uv).g,
        texture(u_tex_new, v_uv - dir).b
    );
    vec3 mixed = mix(oldc, newc, smoothstep(0.4, 0.6, p));
    vec3 bloom = vec3(0.0);
    for (int i = 1; i <= 4; i++) {
        float r = float(i) * 0.01 * intensity;
        bloom += texture(u_tex_new, v_uv + vec2(r, 0.0)).rgb;
        bloom += texture(u_tex_new, v_uv - vec2(r, 0.0)).rgb;
        bloom += texture(u_tex_new, v_uv + vec2(0.0, r)).rgb;
        bloom += texture(u_tex_new, v_uv - vec2(0.0, r)).rgb;
    }
    bloom /= 16.0;
    mixed = mix(mixed, mixed + bloom * 0.5, intensity);
    frag = vec4(mixed, 1.0);
}
`,
  "inkwell-drop": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
void main() {
    float p = u_progress;
    vec2 impact = vec2(0.35, 0.4);
    vec2 c = v_uv - impact;
    c.x *= 1.7777;
    float d = length(c);
    float front = p * 1.5;
    float ring1 = sin((d - front) * 80.0) * exp(-abs(d - front) * 6.0);
    float ring2 = sin((d - front + 0.08) * 80.0) * exp(-abs(d - front + 0.08) * 8.0) * 0.6;
    float ring3 = sin((d - front + 0.16) * 80.0) * exp(-abs(d - front + 0.16) * 10.0) * 0.4;
    float ripple = (ring1 + ring2 + ring3) * 0.05 * (1.0 - p);
    vec2 dir = (d > 0.001) ? normalize(c) : vec2(0.0);
    vec2 distorted = v_uv + dir * ripple;
    vec4 a = texture(u_tex_old, distorted);
    vec4 b = texture(u_tex_new, distorted);
    float reveal = smoothstep(0.05, -0.02, d - front);
    vec4 mixed = mix(a, b, reveal);
    float crest = exp(-abs(d - front) * 25.0) * (1.0 - p);
    mixed.rgb += vec3(0.6, 0.75, 0.95) * crest * 0.5;
    frag = mixed;
}
`,
  "pixelfade-wave": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
void main() {
    float p = u_progress;
    float wave_x = (v_uv.x + v_uv.y) * 0.5;
    float wave_p = smoothstep(0.0, 1.0, p * 1.6 - wave_x * 0.6);
    float bump = sin(wave_p * 3.14159);
    float blocks = mix(800.0, 8.0, bump);
    vec2 q = floor(v_uv * blocks) / blocks + 0.5 / blocks;
    vec4 a = texture(u_tex_old, q);
    vec4 b = texture(u_tex_new, q);
    frag = mix(a, b, smoothstep(0.0, 1.0, wave_p));
}
`,
  "soft-warp-fade": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
    float p = u_progress;
    float strength = sin(p * 3.14159) * 0.025;
    vec2 warp = vec2(
        noise(v_uv * 3.0 + vec2(0.0, p * 0.5)),
        noise(v_uv * 3.0 + vec2(p * 0.5, 0.0))
    ) - 0.5;
    vec2 uv_warped = v_uv + warp * strength;
    vec4 a = texture(u_tex_old, uv_warped);
    vec4 b = texture(u_tex_new, uv_warped);
    float t = smoothstep(0.05, 0.95, p);
    t = t * t * (3.0 - 2.0 * t);
    frag = mix(a, b, t);
}
`,
  "zoom-blur-pull": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
const float PI = 3.14159265358979;
const float strength_v = 0.4;
float Linear_ease(float begin, float change, float duration, float time) {
    return change * time / duration + begin;
}
float Exponential_easeInOut(float begin, float change, float duration, float time) {
    if (time == 0.0) return begin;
    if (time == duration) return begin + change;
    time = time / (duration / 2.0);
    if (time < 1.0) return change / 2.0 * pow(2.0, 10.0 * (time - 1.0)) + begin;
    return change / 2.0 * (-pow(2.0, -10.0 * (time - 1.0)) + 2.0) + begin;
}
float Sinusoidal_easeInOut(float begin, float change, float duration, float time) {
    return -change / 2.0 * (cos(PI * time / duration) - 1.0) + begin;
}
float rand(vec2 co) {
    return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
}
vec4 crossFade(vec2 uv, float dissolve) {
    return mix(texture(u_tex_old, uv), texture(u_tex_new, uv), dissolve);
}
void main() {
    vec2 texCoord = v_uv;
    vec2 center = vec2(Linear_ease(0.25, 0.5, 1.0, u_progress), 0.5);
    float dissolve = Exponential_easeInOut(0.0, 1.0, 1.0, u_progress);
    float strength = Sinusoidal_easeInOut(0.0, strength_v, 0.5, u_progress);
    if (strength < 0.005) {
        frag = crossFade(texCoord, dissolve);
        return;
    }
    vec4 color = vec4(0.0);
    float total = 0.0;
    vec2 toCenter = center - texCoord;
    float offset = rand(v_uv);
    for (float t = 0.0; t <= 12.0; t++) {
        float percent = (t + offset) / 12.0;
        float weight = 4.0 * (percent - percent * percent);
        color += crossFade(texCoord + toCenter * percent * strength, dissolve) * weight;
        total += weight;
    }
    frag = color / total;
}
`,
  "mosaic-tumble": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform sampler2D u_tex_thumb_0;
uniform sampler2D u_tex_thumb_1;
uniform sampler2D u_tex_thumb_2;
uniform sampler2D u_tex_thumb_3;
uniform sampler2D u_tex_thumb_4;
uniform sampler2D u_tex_thumb_5;
uniform sampler2D u_tex_thumb_6;
uniform sampler2D u_tex_thumb_7;
uniform sampler2D u_tex_thumb_8;
uniform sampler2D u_tex_thumb_9;
uniform sampler2D u_tex_thumb_10;
uniform sampler2D u_tex_thumb_11;
uniform sampler2D u_tex_thumb_12;
uniform sampler2D u_tex_thumb_13;
uniform int u_thumb_count;
uniform float u_progress;
const float PI = 3.14159265358979323;
const int endx = 2;
const int endy = -1;
float Rand(vec2 v) { return fract(sin(dot(v.xy, vec2(12.9898, 78.233))) * 43758.5453); }
vec2 Rotate(vec2 v, float a) {
    mat2 rm = mat2(cos(a), -sin(a), sin(a), cos(a));
    return rm * v;
}
float CosInterpolation(float x) { return -cos(x * PI) / 2.0 + 0.5; }
vec4 sample_thumb(int idx, vec2 uv) {
    if (idx ==  0) return texture(u_tex_thumb_0,  uv);
    if (idx ==  1) return texture(u_tex_thumb_1,  uv);
    if (idx ==  2) return texture(u_tex_thumb_2,  uv);
    if (idx ==  3) return texture(u_tex_thumb_3,  uv);
    if (idx ==  4) return texture(u_tex_thumb_4,  uv);
    if (idx ==  5) return texture(u_tex_thumb_5,  uv);
    if (idx ==  6) return texture(u_tex_thumb_6,  uv);
    if (idx ==  7) return texture(u_tex_thumb_7,  uv);
    if (idx ==  8) return texture(u_tex_thumb_8,  uv);
    if (idx ==  9) return texture(u_tex_thumb_9,  uv);
    if (idx == 10) return texture(u_tex_thumb_10, uv);
    if (idx == 11) return texture(u_tex_thumb_11, uv);
    if (idx == 12) return texture(u_tex_thumb_12, uv);
    if (idx == 13) return texture(u_tex_thumb_13, uv);
}
void main() {
    vec2 p = v_uv - 0.5;
    vec2 rp = p;
    float rpr = (u_progress * 2.0 - 1.0);
    float z = -(rpr * rpr * 2.0) + 3.0;
    float az = abs(z);
    rp *= az;
    rp += mix(vec2(0.5, 0.5), vec2(float(endx) + 0.5, float(endy) + 0.5),
              CosInterpolation(u_progress) * CosInterpolation(u_progress));
    vec2 mrp = mod(rp, 1.0);
    vec2 crp = rp;
    int cx = int(floor(crp.x));
    int cy = int(floor(crp.y));
    bool onEnd = cx == endx && cy == endy;
    bool onStart = cx == 0 && cy == 0;
    if (onEnd) {
        frag = texture(u_tex_new, mrp);
    } else if (onStart) {
        frag = texture(u_tex_old, mrp);
    } else if (u_thumb_count > 0) {
        int idx = int(Rand(floor(crp) + vec2(7.3, 1.1)) * float(u_thumb_count));
        if (idx >= u_thumb_count) idx = u_thumb_count - 1;
        frag = sample_thumb(idx, mrp);
    } else {
        float ang = float(int(Rand(floor(crp)) * 4.0)) * 0.5 * PI;
        vec2 rotated = vec2(0.5) + Rotate(mrp - vec2(0.5), ang);
        if (Rand(floor(crp)) > 0.5) {
            frag = texture(u_tex_new, rotated);
        } else {
            frag = texture(u_tex_old, rotated);
        }
    }
}
`,
  "crosswarp": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
void main() {
    float x = u_progress;
    x = smoothstep(0.0, 1.0, (x * 2.0 + v_uv.x - 1.0));
    frag = mix(
        texture(u_tex_old, (v_uv - 0.5) * (1.0 - x) + 0.5),
        texture(u_tex_new, (v_uv - 0.5) * x + 0.5),
        x
    );
}
`,
  "morph": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
const float strength_v = 0.15;
void main() {
    vec4 ca = texture(u_tex_old, v_uv);
    vec4 cb = texture(u_tex_new, v_uv);
    vec2 oa = (((ca.rg + ca.b) * 0.5) * 2.0 - 1.0);
    vec2 ob = (((cb.rg + cb.b) * 0.5) * 2.0 - 1.0);
    vec2 oc = mix(oa, ob, 0.5) * strength_v;
    float w0 = u_progress;
    float w1 = 1.0 - w0;
    frag = mix(texture(u_tex_old, v_uv + oc * w0), texture(u_tex_new, v_uv - oc * w1), u_progress);
}
`,
  "circle-crop": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
const float ratio = 1.7777;
const vec4 bgcolor = vec4(0.0, 0.0, 0.0, 1.0);

const vec2 ratio2 = vec2(1.0, 1.0 / ratio);
#define s (pow(2.0 * abs(u_progress - 0.5), 3.0))

vec4 transition(vec2 p) {
  float dist = length((vec2(p) - 0.5) * ratio2);
  return mix(
    u_progress < 0.5 ? texture(u_tex_old, p) : texture(u_tex_new, p), // branching is ok here as we statically depend on u_progress uniform (branching won't change over pixels)
    bgcolor,
    step(s, dist)
  );
}
void main() {
    frag = transition(v_uv);
}
`,
  "colour-distance": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
const float power = 5.0;

vec4 transition(vec2 p) {
  vec4 fTex = texture(u_tex_old, p);
  vec4 tTex = texture(u_tex_new, p);
  float m = step(distance(fTex, tTex), u_progress);
  return mix(
    mix(fTex, tTex, m),
    tTex,
    pow(u_progress, power)
  );
}
void main() {
    frag = transition(v_uv);
}
`,
  "crossfade": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
void main() {
    vec4 a = texture(u_tex_old, v_uv);
    vec4 b = texture(u_tex_new, v_uv);
    frag = mix(a, b, smoothstep(0.0, 1.0, u_progress));
}
`,
  "directional": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
const vec2 direction = vec2(0.0, 1.0);

vec4 transition (vec2 uv) {
  vec2 p = uv + u_progress * sign(direction);
  vec2 f = fract(p);
  return mix(
    texture(u_tex_new, f),
    texture(u_tex_old, f),
    step(0.0, p.y) * step(p.y, 1.0) * step(0.0, p.x) * step(p.x, 1.0)
  );
}
void main() {
    frag = transition(v_uv);
}
`,
  "directional-scaled": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
#define PI acos(-1.0)

const vec2 direction = vec2(0.0, 1.0);
const float scale = .7;

float parabola(float x) {
  float y = pow(sin(x * PI), 1.);
  return y;
}

vec4 transition (vec2 uv) {
  float easedProgress = pow(sin(u_progress  * PI / 2.), 3.);
  vec2 p = uv + easedProgress * sign(direction);
  vec2 f = fract(p);
  
  float s = 1. - (1. - (1. / scale)) * parabola(u_progress);
  f = (f - 0.5) * s  + 0.5;
  
  float mixer = step(0.0, p.y) * step(p.y, 1.0) * step(0.0, p.x) * step(p.x, 1.0);
  vec4 col = mix(texture(u_tex_new, f), texture(u_tex_old, f), mixer);
  
  float border = step(0., f.x) * step(0., (1. - f.x)) * step(0., f.y) * step(0., 1. - f.y);
  col *= border;
  
  return col;
}
void main() {
    frag = transition(v_uv);
}
`,
  "glitch-displace": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
float random(vec2 co)
{
    float a = 12.9898;
    float b = 78.233;
    float c = 43758.5453;
    float dt= dot(co.xy ,vec2(a,b));
    float sn= mod(dt,3.14);
    return fract(sin(sn) * c);
}
float voronoi( in vec2 x ) {
    vec2 p = floor( x );
    vec2 f = fract( x );
    float res = 8.0;
    for( float j=-1.; j<=1.; j++ )
    for( float i=-1.; i<=1.; i++ ) {
        vec2  b = vec2( i, j );
        vec2  r = b - f + random( p + b );
        float d = dot( r, r );
        res = min( res, d );
    }
    return sqrt( res );
}

vec2 displace(vec4 tex, vec2 texCoord, float dotDepth, float textureDepth, float strength) {
    float b = voronoi(.003 * texCoord + 2.0);
    float g = voronoi(0.2 * texCoord);
    float r = voronoi(texCoord - 1.0);
    vec4 dt = tex * 1.0;
    vec4 dis = dt * dotDepth + 1.0 - tex * textureDepth;

    dis.x = dis.x - 1.0 + textureDepth*dotDepth;
    dis.y = dis.y - 1.0 + textureDepth*dotDepth;
    dis.x *= strength;
    dis.y *= strength;
    vec2 res_uv = texCoord ;
    res_uv.x = res_uv.x + dis.x - 0.0;
    res_uv.y = res_uv.y + dis.y;
    return res_uv;
}

float ease1(float t) {
  return t == 0.0 || t == 1.0
    ? t
    : t < 0.5
      ? +0.5 * pow(2.0, (20.0 * t) - 10.0)
      : -0.5 * pow(2.0, 10.0 - (t * 20.0)) + 1.0;
}
float ease2(float t) {
  return t == 1.0 ? t : 1.0 - pow(2.0, -10.0 * t);
}


vec4 transition(vec2 uv) {
  vec2 p = uv.xy / vec2(1.0).xy;
  vec4 color1 = texture(u_tex_old, p);
  vec4 color2 = texture(u_tex_new, p);
  vec2 disp = displace(color1, p, 0.33, 0.7, 1.0-ease1(u_progress));
  vec2 disp2 = displace(color2, p, 0.33, 0.5, ease2(u_progress));
  vec4 dColor1 = texture(u_tex_new, disp);
  vec4 dColor2 = texture(u_tex_old, disp2);
  float val = ease1(u_progress);
  vec3 gray = vec3(dot(min(dColor2, dColor1).rgb, vec3(0.299, 0.587, 0.114)));
  dColor2 = vec4(gray, 1.0);
  dColor2 *= 2.0;
  color1 = mix(color1, dColor2, smoothstep(0.0, 0.5, u_progress));
  color2 = mix(color2, dColor1, smoothstep(1.0, 0.5, u_progress));
  return mix(color1, color2, val);
  //gl_FragColor = mix(gl_FragColor, dColor, smoothstep(0.0, 0.5, u_progress));

   //gl_FragColor = mix(texture(u_tex_old, p), texture(u_tex_new, p), u_progress);
}
void main() {
    frag = transition(v_uv);
}
`,
  "polka-dots-curtain": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
const float SQRT_2 = 1.414213562373;
const float dots = 20.0;
const vec2 center = vec2(0, 0);

vec4 transition(vec2 uv) {
  if (u_progress >= 1.0) return texture(u_tex_new, uv);
  bool nextImage = distance(fract(uv * dots), vec2(0.5, 0.5)) < ( u_progress / distance(uv, center));
  return nextImage ? texture(u_tex_new, uv) : texture(u_tex_old, uv);
}
void main() {
    frag = transition(v_uv);
}
`,
  "puzzle-right": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
const ivec2 size = ivec2(4, 4);
const float pause = 0.1;
const float dividerWidth = 0.005;

float rand(vec2 co) {
  return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
}

float getDelta(vec2 p) {
  vec2 rectangleSize = 1.0 / vec2(size);
  vec2 rectanglePos = floor(vec2(size) * p);
  float top = rectangleSize.y * (rectanglePos.y + 1.0);
  float bottom = rectangleSize.y * rectanglePos.y;
  float left = rectangleSize.x * rectanglePos.x;
  float right = rectangleSize.x * (rectanglePos.x + 1.0);
  float minX = min(abs(p.x - left), abs(p.x - right));
  float minY = min(abs(p.y - top), abs(p.y - bottom));
  return min(minX, minY);
}

vec4 transition(vec2 uv) {
  if (u_progress < pause) {
    float currentProg = u_progress / pause;
    float a = 1.0;
    if (getDelta(uv) < dividerWidth) { a = 1.0 - currentProg; }
    return mix(vec4(0.0, 0.0, 0.0, 1.0), texture(u_tex_old, uv), a);
  } else if (u_progress < 1.0 - pause) {
    if (getDelta(uv) < dividerWidth) {
      return vec4(0.0, 0.0, 0.0, 1.0);
    }
    float currentProg = (u_progress - pause) / (1.0 - pause * 2.0);
    vec2 rectanglePos = floor(vec2(size) * uv);
    float r = rand(rectanglePos) - 0.1;
    float cp = smoothstep(0.0, 1.0 - r, currentProg);
    float rectangleSize = 1.0 / float(size.x);
    float delta = rectanglePos.x * rectangleSize;
    float offset = rectangleSize / 2.0 + delta;
    vec2 p = uv;
    p.x = (p.x - offset) / abs(cp - 0.5) * 0.5 + offset;
    vec4 a = texture(u_tex_old, p);
    vec4 b = texture(u_tex_new, p);
    float s = step(abs(float(size.x) * (uv.x - delta) - 0.5), abs(cp - 0.5));
    return vec4(mix(b, a, step(cp, 0.5)).rgb * s, 1.0);
  } else {
    float currentProg = (u_progress - 1.0 + pause) / pause;
    float a = 1.0;
    if (getDelta(uv) < dividerWidth) { a = currentProg; }
    return mix(vec4(0.0, 0.0, 0.0, 1.0), texture(u_tex_new, uv), a);
  }
}
void main() {
    frag = transition(v_uv);
}
`,
  "crosshatch": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
const vec2 center = vec2(0.5);
const float threshold = 3.0;
const float fadeEdge = 0.1;

float rand(vec2 co) {
  return fract(sin(dot(co.xy ,vec2(12.9898,78.233))) * 43758.5453);
}
vec4 transition(vec2 p) {
  float dist = distance(center, p) / threshold;
  float r = u_progress - min(rand(vec2(p.y, 0.0)), rand(vec2(0.0, p.x)));
  return mix(texture(u_tex_old, p), texture(u_tex_new, p), mix(0.0, mix(step(dist, r), 1.0, smoothstep(1.0-fadeEdge, 1.0, u_progress)), smoothstep(0.0, fadeEdge, u_progress)));    
}
void main() {
    frag = transition(v_uv);
}
`,
  "directional-wipe": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
const vec2 direction = vec2(1.0, -1.0);
const float smoothness = 0.5;
 
const vec2 center = vec2(0.5, 0.5);
 
vec4 transition (vec2 uv) {
  vec2 v = normalize(direction);
  v /= abs(v.x)+abs(v.y);
  float d = v.x * center.x + v.y * center.y;
  float m =
    (1.0-step(u_progress, 0.0)) * // there is something wrong with our formula that makes m not equals 0.0 with u_progress is 0.0
    (1.0 - smoothstep(-smoothness, 0.0, v.x * uv.x + v.y * uv.y - (d-0.5+u_progress*(1.+smoothness))));
  return mix(texture(u_tex_old, uv), texture(u_tex_new, uv), m);
}
void main() {
    frag = transition(v_uv);
}
`,
  "fadecolor": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
const vec3 color = vec3(0.0);
const float colorPhase = 0.4; // if 0.0, there is no black phase, if 0.9, the black phase is very important
vec4 transition (vec2 uv) {
  return mix(
    mix(vec4(color, 1.0), texture(u_tex_old, uv), smoothstep(1.0-colorPhase, 0.0, u_progress)),
    mix(vec4(color, 1.0), texture(u_tex_new, uv), smoothstep(    colorPhase, 1.0, u_progress)),
    u_progress);
}
void main() {
    frag = transition(v_uv);
}
`,
  "parametric-glitch": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
const float ampx = 1.0;
const float ampy = 1.0;

vec4 transition (vec2 uv) {
  vec4 from = texture(u_tex_old, uv);
  vec4 to = texture(u_tex_new, uv);
  float r = from.r;
  float g = from.g;
  float b = from.b;
  float sphere = r*r + g*g + b*b - 1.0; //3 to 1
  float spiralX = cos(sphere - uv.x/(u_progress + .01));
  float spiralY = sin(sphere - uv.y/(u_progress+.01));
  vec2 st = uv;
  st.x = fract(ampx*st.x*spiralX); //1 to 2
  st.y = fract(ampy*st.y*spiralY);
  vec2 diff = uv - st;
  from = texture(u_tex_old, uv + u_progress*diff);
  return mix(from, to, u_progress);
}
void main() {
    frag = transition(v_uv);
}
`,
  "perlin": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
const float scale = 4.0;
const float smoothness = 0.01;

const float seed = 12.9898;

// http://byteblacksmith.com/improvements-to-the-canonical-one-liner-glsl-rand-for-opengl-es-2-0/
float random(vec2 co)
{
    float a = seed;
    float b = 78.233;
    float c = 43758.5453;
    float dt= dot(co.xy ,vec2(a,b));
    float sn= mod(dt,3.14);
    return fract(sin(sn) * c);
}

// 2D Noise based on Morgan McGuire @morgan3d
// https://www.shadertoy.com/view/4dS3Wd
float noise (in vec2 st) {
    vec2 i = floor(st);
    vec2 f = fract(st);

    // Four corners in 2D of a tile
    float a = random(i);
    float b = random(i + vec2(1.0, 0.0));
    float c = random(i + vec2(0.0, 1.0));
    float d = random(i + vec2(1.0, 1.0));

    // Smooth Interpolation

    // Cubic Hermine Curve.  Same as SmoothStep()
    vec2 u = f*f*(3.0-2.0*f);
    // u = smoothstep(0.,1.,f);

    // Mix 4 coorners porcentages
    return mix(a, b, u.x) +
            (c - a)* u.y * (1.0 - u.x) +
            (d - b) * u.x * u.y;
}

vec4 transition (vec2 uv) {
  vec4 from = texture(u_tex_old, uv);
  vec4 to = texture(u_tex_new, uv);
  float n = noise(uv * scale);

  float p = mix(-smoothness, 1.0 + smoothness, u_progress);
  float lower = p - smoothness;
  float higher = p + smoothness;

  float q = smoothstep(lower, higher, n);

  return mix(
    from,
    to,
    1.0 - q
  );
}
void main() {
    frag = transition(v_uv);
}
`,
  "randomsquares": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
const ivec2 size = ivec2(10, 10);
const float smoothness = 0.5;
 
float rand (vec2 co) {
  return fract(sin(dot(co.xy ,vec2(12.9898,78.233))) * 43758.5453);
}

vec4 transition(vec2 p) {
  float r = rand(floor(vec2(size) * p));
  float m = smoothstep(0.0, -smoothness, r - (u_progress * (1.0 + smoothness)));
  return mix(texture(u_tex_old, p), texture(u_tex_new, p), m);
}
void main() {
    frag = transition(v_uv);
}
`,
  "photo-cutout": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
uniform vec2 u_res;

const float STUDIO_PI = 3.141592653589793;
const float STUDIO_FIRST = 0.015;
const float STUDIO_LAST = 0.985;
const float STUDIO_SETTLE_SPLIT = 0.72;
const float STUDIO_SETTLE_PEAK = 1.025;
const vec3 STUDIO_IVORY = vec3(0.94509804, 0.92156863, 0.86274510);
const vec3 STUDIO_INK = vec3(0.12549020, 0.12549020, 0.11764706);
const vec3 STUDIO_GRAY_WEIGHTS = vec3(0.2126, 0.7152, 0.0722);

float studio_span(float t, vec2 interval) {
    return clamp((t - interval.x) / (interval.y - interval.x), 0.0, 1.0);
}

float studio_ease(float t) {
    float p = clamp(t, 0.0, 1.0);
    return p < 0.5 ? 4.0 * p * p * p : 1.0 - pow(-2.0 * p + 2.0, 3.0) * 0.5;
}

float studio_out(float t) {
    return 1.0 - pow(1.0 - clamp(t, 0.0, 1.0), 3.0);
}

float studio_settle(float t) {
    float p = clamp(t, 0.0, 1.0);
    return p < STUDIO_SETTLE_SPLIT
        ? studio_out(p / STUDIO_SETTLE_SPLIT) * STUDIO_SETTLE_PEAK
        : mix(STUDIO_SETTLE_PEAK, 1.0, studio_ease((p - STUDIO_SETTLE_SPLIT) / (1.0 - STUDIO_SETTLE_SPLIT)));
}

float studio_pulse(float t, vec3 interval) {
    return t < interval.y ? studio_out(studio_span(t, interval.xy)) : 1.0 - studio_ease(studio_span(t, interval.yz));
}

vec2 studio_turn(vec2 p, float angle) {
    float co = cos(angle);
    float si = sin(angle);
    return vec2(co * p.x - si * p.y, si * p.x + co * p.y);
}

vec2 studio_camera(vec2 uv, float scale, vec2 offset) {
    return (uv - vec2(0.5) - offset) / scale + vec2(0.5);
}

vec4 studio_old(vec2 uv, float scale, vec2 offset) {
    return texture(u_tex_old, studio_camera(uv, scale, offset));
}

vec4 studio_new(vec2 uv, float scale, vec2 offset) {
    return texture(u_tex_new, studio_camera(uv, scale, offset));
}

vec3 studio_mono(vec3 color, float contrast) {
    float gray = dot(color, STUDIO_GRAY_WEIGHTS);
    return clamp(vec3((gray - 0.5) * contrast + 0.5), 0.0, 1.0);
}

vec4 studio_over(vec4 base, vec4 top, float alpha) {
    return mix(base, top, clamp(alpha, 0.0, 1.0));
}

const vec3 CUTOUT_BLUE = vec3(0.72549020, 0.78431373, 1.0);
const vec3 CUTOUT_ORANGE = vec3(1.0, 0.32941176, 0.18039216);
const vec2 CUTOUT_ENTER = vec2(0.025, 0.17);
const vec2 CUTOUT_SHIFT = vec2(0.32, 0.44);
const vec2 CUTOUT_RELEASE = vec2(0.68, 0.965);
const vec2 CUTOUT_MEDIA = vec2(0.31, 0.37);
const vec2 CUTOUT_COLOUR = vec2(0.51, 0.57);
const vec2 CUTOUT_END = vec2(0.91, 0.985);
const float CUTOUT_LOBES = 12.0;
const float CUTOUT_SCALLOP = 0.075;
const float CUTOUT_RADIUS = 0.455;
const float CUTOUT_CROP = 0.11;
const vec2 CUTOUT_CENTER = vec2(0.44, 0.52);
const vec2 CUTOUT_CENTER_SHIFT = vec2(0.12, -0.04);
const vec2 CUTOUT_ROTATION = vec2(-0.095, 0.155);
const vec2 CUTOUT_SHAPE_SCALE = vec2(0.79, 0.97);
const float CUTOUT_SHIFT_SCALE = 0.035;
const vec2 CUTOUT_CROP_X = vec2(-0.025, 0.045);
const float CUTOUT_CROP_Y = 0.015;
const float CUTOUT_MONO_OLD = 1.3;
const float CUTOUT_MONO_NEW = 1.25;
const float CUTOUT_NEW_SCALE = 1.11;

void main() {
    float t = u_progress;
    if (t <= STUDIO_FIRST) {
        frag = texture(u_tex_old, v_uv);
        return;
    }
    if (t >= STUDIO_LAST) {
        frag = texture(u_tex_new, v_uv);
        return;
    }

    float enter = studio_ease(studio_span(t, CUTOUT_ENTER));
    float shift = studio_settle(studio_span(t, CUTOUT_SHIFT));
    float release = studio_ease(studio_span(t, CUTOUT_RELEASE));
    float media = studio_ease(studio_span(t, CUTOUT_MEDIA));
    float colour = studio_ease(studio_span(t, CUTOUT_COLOUR));
    float unit = min(u_res.x, u_res.y);
    vec2 p = v_uv * u_res;

    vec4 result = texture(u_tex_old, v_uv);
    result = studio_over(result, vec4(STUDIO_IVORY, 1.0), enter);
    if (p.x >= u_res.x * (1.0 - media)) {
        result = studio_over(result, vec4(CUTOUT_BLUE, 1.0), enter);
    }
    if (p.y >= u_res.y * (1.0 - colour)) {
        result = studio_over(result, vec4(CUTOUT_ORANGE, 1.0), enter);
    }

    float radius = mix(unit * CUTOUT_RADIUS, length(u_res), release);
    vec2 center = vec2(
        u_res.x * (CUTOUT_CENTER.x + CUTOUT_CENTER_SHIFT.x * shift) * (1.0 - release) + u_res.x * 0.5 * release,
        u_res.y * (CUTOUT_CENTER.y + CUTOUT_CENTER_SHIFT.y * shift) * (1.0 - release) + u_res.y * 0.5 * release
    );
    float rotation = (CUTOUT_ROTATION.x + CUTOUT_ROTATION.y * shift) * (1.0 - release) * enter;
    vec2 mask_scale = vec2(
        (mix(1.0, u_res.x / unit * CUTOUT_SHAPE_SCALE.x, enter) * (1.0 - CUTOUT_SHIFT_SCALE * shift) * (1.0 - release) + release),
        mix(1.0, CUTOUT_SHAPE_SCALE.y, enter)
    );
    vec2 shape = studio_turn(p - center, -rotation) / mask_scale;
    float angle = atan(shape.y, shape.x);
    float edge = radius * (1.0 + CUTOUT_SCALLOP * cos(angle * CUTOUT_LOBES));
    float signed_edge = length(shape) - edge;
    float coverage = 1.0 - smoothstep(-fwidth(signed_edge), fwidth(signed_edge), signed_edge);
    if (coverage > 0.0) {
        vec2 crop = vec2(
            (CUTOUT_CROP_X.x + CUTOUT_CROP_X.y * shift) * enter * (1.0 - release),
            CUTOUT_CROP_Y * enter * (1.0 - release)
        );
        vec4 outside = result;
        vec4 old_image = studio_old(v_uv, 1.0 + CUTOUT_CROP * enter, crop);
        result = old_image;
        result = studio_over(result, vec4(studio_mono(old_image.rgb, CUTOUT_MONO_OLD), old_image.a), enter);
        if (p.x >= u_res.x * (1.0 - media)) {
            vec4 new_image = studio_new(v_uv, mix(CUTOUT_NEW_SCALE, 1.0, release), crop);
            result = vec4(studio_mono(new_image.rgb, CUTOUT_MONO_NEW), new_image.a);
        }
        if (p.y >= u_res.y * (1.0 - colour)) {
            result = studio_new(v_uv, mix(CUTOUT_NEW_SCALE, 1.0, release), crop);
        }
        result = studio_over(outside, result, coverage);
    }
    frag = studio_over(result, texture(u_tex_new, v_uv), studio_ease(studio_span(t, CUTOUT_END)));
}
`,
  "slat-turn": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
uniform vec2 u_res;

const float STUDIO_PI = 3.141592653589793;
const float STUDIO_FIRST = 0.015;
const float STUDIO_LAST = 0.985;
const float STUDIO_SETTLE_SPLIT = 0.72;
const float STUDIO_SETTLE_PEAK = 1.025;
const vec3 STUDIO_IVORY = vec3(0.94509804, 0.92156863, 0.86274510);
const vec3 STUDIO_INK = vec3(0.12549020, 0.12549020, 0.11764706);
const vec3 STUDIO_GRAY_WEIGHTS = vec3(0.2126, 0.7152, 0.0722);

float studio_span(float t, vec2 interval) {
    return clamp((t - interval.x) / (interval.y - interval.x), 0.0, 1.0);
}

float studio_ease(float t) {
    float p = clamp(t, 0.0, 1.0);
    return p < 0.5 ? 4.0 * p * p * p : 1.0 - pow(-2.0 * p + 2.0, 3.0) * 0.5;
}

float studio_out(float t) {
    return 1.0 - pow(1.0 - clamp(t, 0.0, 1.0), 3.0);
}

float studio_settle(float t) {
    float p = clamp(t, 0.0, 1.0);
    return p < STUDIO_SETTLE_SPLIT
        ? studio_out(p / STUDIO_SETTLE_SPLIT) * STUDIO_SETTLE_PEAK
        : mix(STUDIO_SETTLE_PEAK, 1.0, studio_ease((p - STUDIO_SETTLE_SPLIT) / (1.0 - STUDIO_SETTLE_SPLIT)));
}

float studio_pulse(float t, vec3 interval) {
    return t < interval.y ? studio_out(studio_span(t, interval.xy)) : 1.0 - studio_ease(studio_span(t, interval.yz));
}

vec2 studio_turn(vec2 p, float angle) {
    float co = cos(angle);
    float si = sin(angle);
    return vec2(co * p.x - si * p.y, si * p.x + co * p.y);
}

vec2 studio_camera(vec2 uv, float scale, vec2 offset) {
    return (uv - vec2(0.5) - offset) / scale + vec2(0.5);
}

vec4 studio_old(vec2 uv, float scale, vec2 offset) {
    return texture(u_tex_old, studio_camera(uv, scale, offset));
}

vec4 studio_new(vec2 uv, float scale, vec2 offset) {
    return texture(u_tex_new, studio_camera(uv, scale, offset));
}

vec3 studio_mono(vec3 color, float contrast) {
    float gray = dot(color, STUDIO_GRAY_WEIGHTS);
    return clamp(vec3((gray - 0.5) * contrast + 0.5), 0.0, 1.0);
}

vec4 studio_over(vec4 base, vec4 top, float alpha) {
    return mix(base, top, clamp(alpha, 0.0, 1.0));
}

uniform sampler2D u_studio_environment;

const vec2 STUDIO_SIZE = vec2(768.0, 1024.0);
const float STUDIO_BYTE_MAX = 255.0;
const float STUDIO_BYTE_RADIX = 256.0;
const float STUDIO_HALF_MANTISSA = 1024.0;
const float STUDIO_HALF_BIAS = 15.0;
const float STUDIO_HALF_SUBNORMAL = -24.0;
const float STUDIO_MIN_MIP = 4.0;
const float STUDIO_MAX_MIP = 8.0;
const float STUDIO_MIN_TILE = 16.0;
const float STUDIO_FACE_ROW = 3.0;
const float STUDIO_TILE_STRIDE = 4.0;
const int STUDIO_ROUGHNESS_STOPS = 5;
const vec2 STUDIO_ROUGHNESS[STUDIO_ROUGHNESS_STOPS] = vec2[STUDIO_ROUGHNESS_STOPS](vec2(1.0, -2.0), vec2(0.8, -1.0), vec2(0.4, 2.0), vec2(0.305, 3.0), vec2(0.21, 4.0));
const float STUDIO_ROUGHNESS_SCALE = 1.16;
const vec4 STUDIO_DFG_LOW = vec4(-1.0, -0.0275, -0.572, 0.022);
const vec4 STUDIO_DFG_HIGH = vec4(1.0, 0.0425, 1.04, -0.04);
const float STUDIO_DFG_EXP = -9.28;
const vec2 STUDIO_DFG_SCALE = vec2(-1.04, 1.04);
const float STUDIO_FRESNEL_AVERAGE = 0.047619;

float studio_half(vec2 bytes) {
    float bits = bytes.x + bytes.y * STUDIO_BYTE_RADIX;
    float exponent = floor(bits / STUDIO_HALF_MANTISSA);
    float mantissa = bits - exponent * STUDIO_HALF_MANTISSA;
    return exponent == 0.0 ? mantissa * exp2(STUDIO_HALF_SUBNORMAL)
        : (1.0 + mantissa / STUDIO_HALF_MANTISSA) * exp2(exponent - STUDIO_HALF_BIAS);
}

vec3 studio_texel(ivec2 position) {
    ivec2 cell = clamp(position, ivec2(0), ivec2(STUDIO_SIZE) - 1);
    vec4 first = floor(texelFetch(u_studio_environment, ivec2(cell.x * 2, cell.y), 0) * STUDIO_BYTE_MAX + 0.5);
    vec4 second = floor(texelFetch(u_studio_environment, ivec2(cell.x * 2 + 1, cell.y), 0) * STUDIO_BYTE_MAX + 0.5);
    return vec3(studio_half(first.xy), studio_half(first.zw), studio_half(second.xy));
}

vec3 studio_bilinear(vec2 position) {
    vec2 point = position - 0.5;
    ivec2 cell = ivec2(floor(point));
    vec2 amount = fract(point);
    return mix(mix(studio_texel(cell), studio_texel(cell + ivec2(1, 0)), amount.x),
        mix(studio_texel(cell + ivec2(0, 1)), studio_texel(cell + ivec2(1, 1)), amount.x), amount.y);
}

vec3 studio_cube(vec3 direction, float mip) {
    vec3 size = abs(direction);
    float face;
    vec2 uv;
    if (size.x > size.z && size.x > size.y) {
        face = direction.x > 0.0 ? 0.0 : STUDIO_FACE_ROW;
        uv = vec2(direction.x > 0.0 ? direction.z : -direction.z, direction.y) / size.x;
    } else if (size.y >= size.x && size.y >= size.z) {
        face = direction.y > 0.0 ? 1.0 : STUDIO_FACE_ROW + 1.0;
        uv = vec2(-direction.x, direction.y > 0.0 ? -direction.z : direction.z) / size.y;
    } else {
        face = direction.z > 0.0 ? 2.0 : STUDIO_FACE_ROW + 2.0;
        uv = vec2(direction.z > 0.0 ? -direction.x : direction.x, direction.y) / size.z;
    }
    float filter_level = max(STUDIO_MIN_MIP - mip, 0.0);
    float face_size = exp2(max(mip, STUDIO_MIN_MIP));
    uv = (uv + 1.0) * 0.5 * (face_size - 2.0) + 1.0;
    if (face > 2.0) {
        uv.y += face_size;
        face -= STUDIO_FACE_ROW;
    }
    uv.x += face * face_size + filter_level * STUDIO_FACE_ROW * STUDIO_MIN_TILE;
    uv.y += STUDIO_TILE_STRIDE * (exp2(STUDIO_MAX_MIP) - face_size);
    return studio_bilinear(uv);
}

float studio_mip(float roughness) {
    for (int idx = 1; idx < STUDIO_ROUGHNESS_STOPS; ++idx) {
        vec2 upper = STUDIO_ROUGHNESS[idx - 1];
        vec2 lower = STUDIO_ROUGHNESS[idx];
        if (roughness >= lower.x) return mix(upper.y, lower.y, (upper.x - roughness) / (upper.x - lower.x));
    }
    return -2.0 * log2(STUDIO_ROUGHNESS_SCALE * roughness);
}

vec3 studio_radiance(vec3 direction, float roughness) {
    float mip = clamp(studio_mip(roughness), STUDIO_ROUGHNESS[0].y, STUDIO_MAX_MIP);
    float base = floor(mip);
    vec3 color = studio_cube(direction, base);
    return fract(mip) == 0.0 ? color : mix(color, studio_cube(direction, base + 1.0), fract(mip));
}

vec2 studio_dfg(float dot_view, float roughness) {
    vec4 response = roughness * STUDIO_DFG_LOW + STUDIO_DFG_HIGH;
    float grazing = min(response.x * response.x, exp2(STUDIO_DFG_EXP * dot_view)) * response.x + response.y;
    return STUDIO_DFG_SCALE * grazing + response.zw;
}

vec3 studio_reflection(vec3 normal, vec3 view, float roughness) {
    return studio_radiance(normalize(mix(reflect(-view, normal), normal, roughness * roughness)), roughness);
}

vec3 studio_indirect(vec3 normal, vec3 view, vec3 diffuse, vec3 specular, float roughness) {
    vec2 response = studio_dfg(clamp(dot(normal, view), 0.0, 1.0), roughness);
    vec3 single_scatter = specular * response.x + response.y;
    float missing = 1.0 - response.x - response.y;
    vec3 average = specular + (1.0 - specular) * STUDIO_FRESNEL_AVERAGE;
    vec3 multiple_scatter = single_scatter * average / (1.0 - missing * average) * missing;
    vec3 total = single_scatter + multiple_scatter;
    vec3 residual = diffuse * (1.0 - max(max(total.r, total.g), total.b));
    return studio_reflection(normal, view, roughness) * single_scatter + (multiple_scatter + residual) * studio_radiance(normal, 1.0);
}

const float WORLD_HEIGHT = 6.0;
const float WORLD_HALF_FOV = STUDIO_PI / 9.0;
const float WORLD_NEAR = 0.05;
const float WORLD_FAR = 100.0;
const float WORLD_EPSILON = 0.000001;
const float WORLD_EASE_POWER = 4.0;
const float WORLD_EASE_SCALE = 8.0;
const vec3 WORLD_LIGHT_POS[3] = vec3[3](vec3(-3.0, 5.0, 6.0), vec3(5.0, 0.0, 3.0), vec3(0.0, -4.0, 2.0));
const vec3 WORLD_LIGHT_COLOR[3] = vec3[3](vec3(1.0), vec3(0.462077, 0.597202, 1.0), vec3(1.0, 0.871367, 0.610496));
const float WORLD_LIGHT_POWER[3] = float[3](4.0, 3.0, 2.0);
const vec3 WORLD_SKY = vec3(0.863157, 0.887923, 1.0);
const vec3 WORLD_GROUND = vec3(0.015996, 0.014444, 0.023153);
const float WORLD_HEMISPHERE_POWER = 2.0;
const float WORLD_DIELECTRIC = 0.04;
const float WORLD_MIN_ROUGHNESS = 0.0525;
const float WORLD_EXPOSURE = 1.12 / 0.6;
const float WORLD_SRGB_CUTOFF = 0.04045;
const float WORLD_LINEAR_CUTOFF = 0.0031308;
const float WORLD_SRGB_SLOPE = 12.92;
const float WORLD_SRGB_SCALE = 1.055;
const float WORLD_SRGB_OFFSET = 0.055;
const float WORLD_SRGB_POWER = 2.4;
const vec2 WORLD_FRESNEL_EXP = vec2(-5.55473, -6.98316);
const mat3 WORLD_ACES_INPUT = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
const mat3 WORLD_ACES_OUTPUT = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
const vec2 WORLD_ACES_NUMERATOR = vec2(0.0245786, 0.000090537);
const vec3 WORLD_ACES_DENOMINATOR = vec3(0.983729, 0.4329510, 0.238081);

float world_ease(float t) {
    float p = clamp(t, 0.0, 1.0);
    return p < 0.5 ? WORLD_EASE_SCALE * pow(p, WORLD_EASE_POWER)
        : 1.0 - pow(-2.0 * p + 2.0, WORLD_EASE_POWER) * 0.5;
}

float world_bell(float t, vec3 interval) {
    return t < interval.y
        ? 1.0 - pow(1.0 - studio_span(t, interval.xy), WORLD_EASE_POWER)
        : 1.0 - world_ease(studio_span(t, interval.yz));
}

mat3 world_rotation(vec3 angle) {
    vec3 co = cos(angle);
    vec3 si = sin(angle);
    mat3 around_x = mat3(1.0, 0.0, 0.0, 0.0, co.x, si.x, 0.0, -si.x, co.x);
    mat3 around_y = mat3(co.y, 0.0, -si.y, 0.0, 1.0, 0.0, si.y, 0.0, co.y);
    mat3 around_z = mat3(co.z, si.z, 0.0, -si.z, co.z, 0.0, 0.0, 0.0, 1.0);
    return around_x * around_y * around_z;
}

vec3 world_ray(vec2 uv) {
    float distance = WORLD_HEIGHT * 0.5 / tan(WORLD_HALF_FOV);
    return normalize(vec3((uv.x - 0.5) * WORLD_HEIGHT * u_res.x / u_res.y, (0.5 - uv.y) * WORLD_HEIGHT, -distance));
}

vec4 world_box(vec3 origin, vec3 ray, vec3 half_size) {
    vec3 direction = mix(vec3(-1.0), vec3(1.0), greaterThanEqual(ray, vec3(0.0)));
    vec3 inverse = direction / max(abs(ray), vec3(WORLD_EPSILON));
    vec3 first = (-half_size - origin) * inverse;
    vec3 last = (half_size - origin) * inverse;
    vec3 near_face = min(first, last);
    vec3 far_face = max(first, last);
    float enter = max(max(near_face.x, near_face.y), near_face.z);
    float leave = min(min(far_face.x, far_face.y), far_face.z);
    if (leave < max(enter, WORLD_NEAR)) return vec4(0.0, 0.0, 0.0, WORLD_FAR);
    bool inside = enter < WORLD_NEAR;
    float distance = inside ? leave : enter;
    vec3 face = inside ? far_face : near_face;
    vec3 normal = vec3(0.0);
    if (face.x == distance) normal.x = direction.x;
    else if (face.y == distance) normal.y = direction.y;
    else normal.z = direction.z;
    return vec4(inside ? normal : -normal, distance);
}

float world_plane(vec3 origin, vec3 ray, vec2 size) {
    if (abs(ray.z) < WORLD_EPSILON) return WORLD_FAR;
    float distance = -origin.z / ray.z;
    vec2 p = origin.xy + ray.xy * distance;
    return distance >= WORLD_NEAR && all(lessThanEqual(abs(p), size * 0.5)) ? distance : WORLD_FAR;
}

vec3 world_linear(vec3 color) {
    return mix(pow((color + WORLD_SRGB_OFFSET) / WORLD_SRGB_SCALE, vec3(WORLD_SRGB_POWER)), color / WORLD_SRGB_SLOPE, lessThanEqual(color, vec3(WORLD_SRGB_CUTOFF)));
}

vec3 world_output(vec3 color) {
    vec3 mapped = WORLD_ACES_INPUT * (color * WORLD_EXPOSURE);
    vec3 numerator = mapped * (mapped + WORLD_ACES_NUMERATOR.x) - WORLD_ACES_NUMERATOR.y;
    vec3 denominator = mapped * (WORLD_ACES_DENOMINATOR.x * mapped + WORLD_ACES_DENOMINATOR.y) + WORLD_ACES_DENOMINATOR.z;
    mapped = clamp(WORLD_ACES_OUTPUT * (numerator / denominator), 0.0, 1.0);
    return mix(WORLD_SRGB_SCALE * pow(mapped, vec3(1.0 / WORLD_SRGB_POWER)) - WORLD_SRGB_OFFSET, mapped * WORLD_SRGB_SLOPE, lessThanEqual(mapped, vec3(WORLD_LINEAR_CUTOFF)));
}

vec3 world_light(vec3 normal, vec3 view, vec3 light, vec3 specular, float roughness) {
    vec3 half_direction = normalize(light + view);
    float dot_light = max(dot(normal, light), 0.0);
    float dot_view = max(dot(normal, view), 0.0);
    float dot_half = max(dot(normal, half_direction), 0.0);
    float dot_view_half = max(dot(view, half_direction), 0.0);
    float alpha = roughness * roughness;
    float alpha_squared = alpha * alpha;
    float fresnel = exp2((WORLD_FRESNEL_EXP.x * dot_view_half + WORLD_FRESNEL_EXP.y) * dot_view_half);
    float geometry_light = dot_view * sqrt(alpha_squared + (1.0 - alpha_squared) * dot_light * dot_light);
    float geometry_view = dot_light * sqrt(alpha_squared + (1.0 - alpha_squared) * dot_view * dot_view);
    float visibility = 0.5 / max(geometry_light + geometry_view, WORLD_EPSILON);
    float denominator = dot_half * dot_half * (alpha_squared - 1.0) + 1.0;
    float distribution = alpha_squared / (STUDIO_PI * denominator * denominator);
    return mix(specular, vec3(1.0), fresnel) * visibility * distribution;
}

vec3 world_material(vec3 normal, vec3 view, vec3 color, vec3 finish) {
    vec3 linear = world_linear(color);
    vec3 diffuse = linear * (1.0 - finish.y);
    vec3 specular = mix(vec3(WORLD_DIELECTRIC), linear, finish.y);
    float roughness = max(finish.x, WORLD_MIN_ROUGHNESS);
    vec3 irradiance = mix(WORLD_GROUND, WORLD_SKY, dot(normal, vec3(0.0, 1.0, 0.0)) * 0.5 + 0.5) * WORLD_HEMISPHERE_POWER;
    vec3 shaded = irradiance * diffuse / STUDIO_PI;
    vec3 coat = vec3(0.0);
    for (int idx = 0; idx < 3; ++idx) {
        vec3 light = normalize(WORLD_LIGHT_POS[idx]);
        float dot_light = max(dot(normal, light), 0.0);
        vec3 incident = WORLD_LIGHT_COLOR[idx] * WORLD_LIGHT_POWER[idx] * dot_light;
        shaded += incident * (diffuse / STUDIO_PI + world_light(normal, view, light, specular, roughness));
        coat += incident * world_light(normal, view, light, vec3(WORLD_DIELECTRIC), WORLD_MIN_ROUGHNESS);
    }
    shaded += studio_indirect(normal, view, diffuse, specular, roughness);
    float dot_view = max(dot(normal, view), 0.0);
    vec2 coat_response = studio_dfg(dot_view, WORLD_MIN_ROUGHNESS);
    coat += studio_reflection(normal, view, WORLD_MIN_ROUGHNESS) * (WORLD_DIELECTRIC * coat_response.x + coat_response.y);
    float coat_fresnel = mix(WORLD_DIELECTRIC, 1.0, exp2((WORLD_FRESNEL_EXP.x * dot_view + WORLD_FRESNEL_EXP.y) * dot_view));
    return world_output(shaded * (1.0 - finish.z * coat_fresnel) + coat * finish.z);
}

const int SLAT_COUNT = 12;
const float SLAT_DEPTH = 0.045;
const float SLAT_FACE_GAP = 0.001;
const float SLAT_FACE_OFFSET = SLAT_DEPTH * 0.5 + SLAT_FACE_GAP;
const vec3 SLAT_SPLIT = vec3(0.075, 0.31, 0.87);
const vec2 SLAT_ASSEMBLY_TURN = vec2(0.18, 0.84);
const vec2 SLAT_DRIFT = vec2(0.15, 0.86);
const vec2 SLAT_SWAY = vec2(0.12, 0.84);
const vec2 SLAT_SPIN = vec2(0.12, 0.76);
const float SLAT_STAGGER = 0.008;
const float SLAT_SPREAD = 0.24;
const vec2 SLAT_SCATTER_PHASE = vec2(2.35, 1.89);
const vec2 SLAT_SCATTER = vec2(0.11, 0.2);
const vec2 SLAT_TILT = vec2(0.14, 0.085);
const vec2 SLAT_ASSEMBLY_TILT = vec2(-0.17, 0.12);
const vec3 SLAT_ASSEMBLY_LIFT = vec3(0.075, 0.13, 0.18);
const float SLAT_CAMERA_PULL = 0.37;
const vec3 SLAT_BACKGROUND = vec3(233.0, 229.0, 221.0) / 255.0;
const vec3 SLAT_EDGE = vec3(233.0, 228.0, 216.0) / 255.0;
const vec3 SLAT_FINISH = vec3(0.28, 0.05, 0.32);

void main() {
    float t = u_progress;
    if (t <= SLAT_SPLIT.x) {
        frag = texture(u_tex_old, v_uv);
        return;
    }
    if (t >= SLAT_SPLIT.z) {
        frag = texture(u_tex_new, v_uv);
        return;
    }
    float width = WORLD_HEIGHT * u_res.x / u_res.y;
    float slat_width = width / float(SLAT_COUNT);
    float split = world_bell(t, SLAT_SPLIT);
    float turn = world_ease(studio_span(t, SLAT_ASSEMBLY_TURN));
    float lift = sin(STUDIO_PI * studio_span(t, SLAT_SPLIT.xz));
    float drift = sin(STUDIO_PI * studio_span(t, SLAT_DRIFT));
    mat3 assembly = world_rotation(vec3(SLAT_ASSEMBLY_TILT.x * lift, STUDIO_PI * turn, SLAT_ASSEMBLY_TILT.y * drift));
    vec3 position = vec3(width * SLAT_ASSEMBLY_LIFT.x * sin(2.0 * STUDIO_PI * studio_span(t, SLAT_SWAY)) * split, SLAT_ASSEMBLY_LIFT.y * lift, SLAT_ASSEMBLY_LIFT.z * lift);
    vec3 camera = vec3(0.0, 0.0, WORLD_HEIGHT * 0.5 / tan(WORLD_HALF_FOV) + SLAT_FACE_OFFSET + SLAT_CAMERA_PULL * split);
    vec3 ray = world_ray(v_uv);
    vec3 origin = transpose(assembly) * (camera - position);
    vec3 direction = transpose(assembly) * ray;
    float nearest = WORLD_FAR;
    vec3 normal = vec3(0.0);
    vec3 color = SLAT_BACKGROUND;
    bool edge = false;
    for (int idx = 0; idx < SLAT_COUNT; ++idx) {
        float slat = float(idx);
        float home = (slat + 0.5) * slat_width - width * 0.5;
        float phase = (slat - float(SLAT_COUNT - 1) * 0.5) / float(SLAT_COUNT - 1);
        float spin = world_ease(studio_span(t, SLAT_SPIN + slat * SLAT_STAGGER));
        vec3 center = vec3(home * (1.0 + SLAT_SPREAD * split), sin(slat * SLAT_SCATTER_PHASE.x) * SLAT_SCATTER.x * split, sin(slat * SLAT_SCATTER_PHASE.y) * SLAT_SCATTER.y * split);
        mat3 rotation = world_rotation(vec3(phase * SLAT_TILT.x * split, 2.0 * STUDIO_PI * spin, phase * SLAT_TILT.y * split));
        vec3 local_origin = transpose(rotation) * (origin - center);
        vec3 local_ray = transpose(rotation) * direction;
        vec4 body = world_box(local_origin, local_ray, vec3(slat_width, WORLD_HEIGHT, SLAT_DEPTH) * 0.5);
        if (body.w < nearest) {
            nearest = body.w;
            normal = assembly * rotation * body.xyz;
            edge = true;
        }
        float side = local_ray.z < 0.0 ? 1.0 : -1.0;
        float face = world_plane(local_origin - vec3(0.0, 0.0, side * SLAT_FACE_OFFSET), local_ray, vec2(slat_width, WORLD_HEIGHT));
        if (face < nearest) {
            nearest = face;
            vec2 hit = local_origin.xy + local_ray.xy * face;
            vec2 uv = vec2((slat + hit.x / slat_width + 0.5) / float(SLAT_COUNT), 0.5 - hit.y / WORLD_HEIGHT);
            color = side > 0.0 ? texture(u_tex_old, uv).rgb : texture(u_tex_new, vec2(1.0 - uv.x, uv.y)).rgb;
            edge = false;
        }
    }
    if (edge) color = world_material(normal, -ray, SLAT_EDGE, SLAT_FINISH);
    frag = vec4(color, 1.0);
}
`,
  "crop-relay": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
uniform vec2 u_res;

const float STUDIO_PI = 3.141592653589793;
const float STUDIO_FIRST = 0.015;
const float STUDIO_LAST = 0.985;
const float STUDIO_SETTLE_SPLIT = 0.72;
const float STUDIO_SETTLE_PEAK = 1.025;
const vec3 STUDIO_IVORY = vec3(0.94509804, 0.92156863, 0.86274510);
const vec3 STUDIO_INK = vec3(0.12549020, 0.12549020, 0.11764706);
const vec3 STUDIO_GRAY_WEIGHTS = vec3(0.2126, 0.7152, 0.0722);

float studio_span(float t, vec2 interval) {
    return clamp((t - interval.x) / (interval.y - interval.x), 0.0, 1.0);
}

float studio_ease(float t) {
    float p = clamp(t, 0.0, 1.0);
    return p < 0.5 ? 4.0 * p * p * p : 1.0 - pow(-2.0 * p + 2.0, 3.0) * 0.5;
}

float studio_out(float t) {
    return 1.0 - pow(1.0 - clamp(t, 0.0, 1.0), 3.0);
}

float studio_settle(float t) {
    float p = clamp(t, 0.0, 1.0);
    return p < STUDIO_SETTLE_SPLIT
        ? studio_out(p / STUDIO_SETTLE_SPLIT) * STUDIO_SETTLE_PEAK
        : mix(STUDIO_SETTLE_PEAK, 1.0, studio_ease((p - STUDIO_SETTLE_SPLIT) / (1.0 - STUDIO_SETTLE_SPLIT)));
}

float studio_pulse(float t, vec3 interval) {
    return t < interval.y ? studio_out(studio_span(t, interval.xy)) : 1.0 - studio_ease(studio_span(t, interval.yz));
}

vec2 studio_turn(vec2 p, float angle) {
    float co = cos(angle);
    float si = sin(angle);
    return vec2(co * p.x - si * p.y, si * p.x + co * p.y);
}

vec2 studio_camera(vec2 uv, float scale, vec2 offset) {
    return (uv - vec2(0.5) - offset) / scale + vec2(0.5);
}

vec4 studio_old(vec2 uv, float scale, vec2 offset) {
    return texture(u_tex_old, studio_camera(uv, scale, offset));
}

vec4 studio_new(vec2 uv, float scale, vec2 offset) {
    return texture(u_tex_new, studio_camera(uv, scale, offset));
}

vec3 studio_mono(vec3 color, float contrast) {
    float gray = dot(color, STUDIO_GRAY_WEIGHTS);
    return clamp(vec3((gray - 0.5) * contrast + 0.5), 0.0, 1.0);
}

vec4 studio_over(vec4 base, vec4 top, float alpha) {
    return mix(base, top, clamp(alpha, 0.0, 1.0));
}

const vec2 RELAY_ENTER = vec2(0.04, 0.27);
const vec2 RELAY_REFRAME = vec2(0.36, 0.5);
const vec2 RELAY_BREATH = vec2(0.55, 0.68);
const vec2 RELAY_RELEASE = vec2(0.73, 0.97);
const vec2 RELAY_PRESENCE = vec2(0.04, 0.23);
const vec2 RELAY_ALIGN = vec2(0.19, 0.29);
const vec2 RELAY_CARRY = vec2(0.29, 0.49);
const vec2 RELAY_HANDOFF = vec2(0.49, 0.57);
const vec2 RELAY_EXIT = vec2(0.59, 0.73);
const vec2 RELAY_BAND = vec2(0.64, 0.48);
const float RELAY_BAND_TOP = 0.26;
const float RELAY_CAMERA_SCALE = 1.22;
const vec3 RELAY_SCALE = vec3(0.075, 0.09, -0.025);
const vec3 RELAY_OFFSET = vec3(0.045, -0.025, 0.008);
const float RELAY_VERTICAL = -0.018;
const float RELAY_SEAM_ALPHA = 0.55;
const float RELAY_LANDING = 0.18;
const float RELAY_EXIT_DISTANCE = 1.15;
const float RELAY_CAMERA_Y = 0.035;

void main() {
    float t = u_progress;
    if (t <= STUDIO_FIRST) {
        frag = texture(u_tex_old, v_uv);
        return;
    }
    if (t >= STUDIO_LAST) {
        frag = texture(u_tex_new, v_uv);
        return;
    }

    float enter = studio_settle(studio_span(t, RELAY_ENTER));
    float reframe = studio_settle(studio_span(t, RELAY_REFRAME));
    float breath = studio_ease(studio_span(t, RELAY_BREATH));
    float release = studio_ease(studio_span(t, RELAY_RELEASE));
    float presence = studio_ease(studio_span(t, RELAY_PRESENCE)) * (1.0 - release);
    float seam = u_res.x * mix(1.0, 0.5, enter) * (1.0 - release);
    float scale = 1.0 + presence * (RELAY_SCALE.x + RELAY_SCALE.y * reframe + RELAY_SCALE.z * breath);
    float align = 1.0 - studio_ease(studio_span(t, RELAY_ALIGN));
    float offset = presence * (RELAY_OFFSET.x * align + RELAY_OFFSET.y * reframe + RELAY_OFFSET.z * breath);
    vec2 camera = vec2(offset, RELAY_VERTICAL * presence * reframe);
    vec2 p = v_uv * u_res;

    vec4 result = studio_old(v_uv, scale, camera);
    if (p.x >= seam) {
        result = studio_new(v_uv, scale, vec2(-camera.x, camera.y));
    }
    if (abs(p.x - seam) <= 0.5) {
        result = studio_over(result, vec4(STUDIO_IVORY, 1.0), presence * RELAY_SEAM_ALPHA);
    }

    if (t > RELAY_CARRY.x && t < RELAY_EXIT.y) {
        float carry = studio_settle(studio_span(t, RELAY_CARRY));
        float handoff = studio_ease(studio_span(t, RELAY_HANDOFF));
        float depart = studio_ease(studio_span(t, RELAY_EXIT));
        vec2 size = u_res * RELAY_BAND;
        vec2 origin = vec2(mix(-size.x, u_res.x * RELAY_LANDING, carry) + depart * u_res.x * RELAY_EXIT_DISTANCE,
                           u_res.y * RELAY_BAND_TOP);
        if (all(greaterThanEqual(p, origin)) && all(lessThan(p, origin + size))) {
            vec2 crop = vec2((origin.x + size.x * 0.5 - u_res.x * 0.5) / u_res.x, RELAY_CAMERA_Y);
            result = studio_old(v_uv, RELAY_CAMERA_SCALE, crop);
            if (p.x < origin.x + size.x * handoff) {
                result = studio_new(v_uv, RELAY_CAMERA_SCALE, crop);
            }
        }
    }
    frag = result;
}
`,
  "sunlit-arcade": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
uniform vec2 u_res;

const float STUDIO_PI = 3.141592653589793;
const float STUDIO_FIRST = 0.015;
const float STUDIO_LAST = 0.985;
const float STUDIO_SETTLE_SPLIT = 0.72;
const float STUDIO_SETTLE_PEAK = 1.025;
const vec3 STUDIO_IVORY = vec3(0.94509804, 0.92156863, 0.86274510);
const vec3 STUDIO_INK = vec3(0.12549020, 0.12549020, 0.11764706);
const vec3 STUDIO_GRAY_WEIGHTS = vec3(0.2126, 0.7152, 0.0722);

float studio_span(float t, vec2 interval) {
    return clamp((t - interval.x) / (interval.y - interval.x), 0.0, 1.0);
}

float studio_ease(float t) {
    float p = clamp(t, 0.0, 1.0);
    return p < 0.5 ? 4.0 * p * p * p : 1.0 - pow(-2.0 * p + 2.0, 3.0) * 0.5;
}

float studio_out(float t) {
    return 1.0 - pow(1.0 - clamp(t, 0.0, 1.0), 3.0);
}

float studio_settle(float t) {
    float p = clamp(t, 0.0, 1.0);
    return p < STUDIO_SETTLE_SPLIT
        ? studio_out(p / STUDIO_SETTLE_SPLIT) * STUDIO_SETTLE_PEAK
        : mix(STUDIO_SETTLE_PEAK, 1.0, studio_ease((p - STUDIO_SETTLE_SPLIT) / (1.0 - STUDIO_SETTLE_SPLIT)));
}

float studio_pulse(float t, vec3 interval) {
    return t < interval.y ? studio_out(studio_span(t, interval.xy)) : 1.0 - studio_ease(studio_span(t, interval.yz));
}

vec2 studio_turn(vec2 p, float angle) {
    float co = cos(angle);
    float si = sin(angle);
    return vec2(co * p.x - si * p.y, si * p.x + co * p.y);
}

vec2 studio_camera(vec2 uv, float scale, vec2 offset) {
    return (uv - vec2(0.5) - offset) / scale + vec2(0.5);
}

vec4 studio_old(vec2 uv, float scale, vec2 offset) {
    return texture(u_tex_old, studio_camera(uv, scale, offset));
}

vec4 studio_new(vec2 uv, float scale, vec2 offset) {
    return texture(u_tex_new, studio_camera(uv, scale, offset));
}

vec3 studio_mono(vec3 color, float contrast) {
    float gray = dot(color, STUDIO_GRAY_WEIGHTS);
    return clamp(vec3((gray - 0.5) * contrast + 0.5), 0.0, 1.0);
}

vec4 studio_over(vec4 base, vec4 top, float alpha) {
    return mix(base, top, clamp(alpha, 0.0, 1.0));
}

uniform sampler2D u_studio_environment;

const vec2 STUDIO_SIZE = vec2(768.0, 1024.0);
const float STUDIO_BYTE_MAX = 255.0;
const float STUDIO_BYTE_RADIX = 256.0;
const float STUDIO_HALF_MANTISSA = 1024.0;
const float STUDIO_HALF_BIAS = 15.0;
const float STUDIO_HALF_SUBNORMAL = -24.0;
const float STUDIO_MIN_MIP = 4.0;
const float STUDIO_MAX_MIP = 8.0;
const float STUDIO_MIN_TILE = 16.0;
const float STUDIO_FACE_ROW = 3.0;
const float STUDIO_TILE_STRIDE = 4.0;
const int STUDIO_ROUGHNESS_STOPS = 5;
const vec2 STUDIO_ROUGHNESS[STUDIO_ROUGHNESS_STOPS] = vec2[STUDIO_ROUGHNESS_STOPS](vec2(1.0, -2.0), vec2(0.8, -1.0), vec2(0.4, 2.0), vec2(0.305, 3.0), vec2(0.21, 4.0));
const float STUDIO_ROUGHNESS_SCALE = 1.16;
const vec4 STUDIO_DFG_LOW = vec4(-1.0, -0.0275, -0.572, 0.022);
const vec4 STUDIO_DFG_HIGH = vec4(1.0, 0.0425, 1.04, -0.04);
const float STUDIO_DFG_EXP = -9.28;
const vec2 STUDIO_DFG_SCALE = vec2(-1.04, 1.04);
const float STUDIO_FRESNEL_AVERAGE = 0.047619;

float studio_half(vec2 bytes) {
    float bits = bytes.x + bytes.y * STUDIO_BYTE_RADIX;
    float exponent = floor(bits / STUDIO_HALF_MANTISSA);
    float mantissa = bits - exponent * STUDIO_HALF_MANTISSA;
    return exponent == 0.0 ? mantissa * exp2(STUDIO_HALF_SUBNORMAL)
        : (1.0 + mantissa / STUDIO_HALF_MANTISSA) * exp2(exponent - STUDIO_HALF_BIAS);
}

vec3 studio_texel(ivec2 position) {
    ivec2 cell = clamp(position, ivec2(0), ivec2(STUDIO_SIZE) - 1);
    vec4 first = floor(texelFetch(u_studio_environment, ivec2(cell.x * 2, cell.y), 0) * STUDIO_BYTE_MAX + 0.5);
    vec4 second = floor(texelFetch(u_studio_environment, ivec2(cell.x * 2 + 1, cell.y), 0) * STUDIO_BYTE_MAX + 0.5);
    return vec3(studio_half(first.xy), studio_half(first.zw), studio_half(second.xy));
}

vec3 studio_bilinear(vec2 position) {
    vec2 point = position - 0.5;
    ivec2 cell = ivec2(floor(point));
    vec2 amount = fract(point);
    return mix(mix(studio_texel(cell), studio_texel(cell + ivec2(1, 0)), amount.x),
        mix(studio_texel(cell + ivec2(0, 1)), studio_texel(cell + ivec2(1, 1)), amount.x), amount.y);
}

vec3 studio_cube(vec3 direction, float mip) {
    vec3 size = abs(direction);
    float face;
    vec2 uv;
    if (size.x > size.z && size.x > size.y) {
        face = direction.x > 0.0 ? 0.0 : STUDIO_FACE_ROW;
        uv = vec2(direction.x > 0.0 ? direction.z : -direction.z, direction.y) / size.x;
    } else if (size.y >= size.x && size.y >= size.z) {
        face = direction.y > 0.0 ? 1.0 : STUDIO_FACE_ROW + 1.0;
        uv = vec2(-direction.x, direction.y > 0.0 ? -direction.z : direction.z) / size.y;
    } else {
        face = direction.z > 0.0 ? 2.0 : STUDIO_FACE_ROW + 2.0;
        uv = vec2(direction.z > 0.0 ? -direction.x : direction.x, direction.y) / size.z;
    }
    float filter_level = max(STUDIO_MIN_MIP - mip, 0.0);
    float face_size = exp2(max(mip, STUDIO_MIN_MIP));
    uv = (uv + 1.0) * 0.5 * (face_size - 2.0) + 1.0;
    if (face > 2.0) {
        uv.y += face_size;
        face -= STUDIO_FACE_ROW;
    }
    uv.x += face * face_size + filter_level * STUDIO_FACE_ROW * STUDIO_MIN_TILE;
    uv.y += STUDIO_TILE_STRIDE * (exp2(STUDIO_MAX_MIP) - face_size);
    return studio_bilinear(uv);
}

float studio_mip(float roughness) {
    for (int idx = 1; idx < STUDIO_ROUGHNESS_STOPS; ++idx) {
        vec2 upper = STUDIO_ROUGHNESS[idx - 1];
        vec2 lower = STUDIO_ROUGHNESS[idx];
        if (roughness >= lower.x) return mix(upper.y, lower.y, (upper.x - roughness) / (upper.x - lower.x));
    }
    return -2.0 * log2(STUDIO_ROUGHNESS_SCALE * roughness);
}

vec3 studio_radiance(vec3 direction, float roughness) {
    float mip = clamp(studio_mip(roughness), STUDIO_ROUGHNESS[0].y, STUDIO_MAX_MIP);
    float base = floor(mip);
    vec3 color = studio_cube(direction, base);
    return fract(mip) == 0.0 ? color : mix(color, studio_cube(direction, base + 1.0), fract(mip));
}

vec2 studio_dfg(float dot_view, float roughness) {
    vec4 response = roughness * STUDIO_DFG_LOW + STUDIO_DFG_HIGH;
    float grazing = min(response.x * response.x, exp2(STUDIO_DFG_EXP * dot_view)) * response.x + response.y;
    return STUDIO_DFG_SCALE * grazing + response.zw;
}

vec3 studio_reflection(vec3 normal, vec3 view, float roughness) {
    return studio_radiance(normalize(mix(reflect(-view, normal), normal, roughness * roughness)), roughness);
}

vec3 studio_indirect(vec3 normal, vec3 view, vec3 diffuse, vec3 specular, float roughness) {
    vec2 response = studio_dfg(clamp(dot(normal, view), 0.0, 1.0), roughness);
    vec3 single_scatter = specular * response.x + response.y;
    float missing = 1.0 - response.x - response.y;
    vec3 average = specular + (1.0 - specular) * STUDIO_FRESNEL_AVERAGE;
    vec3 multiple_scatter = single_scatter * average / (1.0 - missing * average) * missing;
    vec3 total = single_scatter + multiple_scatter;
    vec3 residual = diffuse * (1.0 - max(max(total.r, total.g), total.b));
    return studio_reflection(normal, view, roughness) * single_scatter + (multiple_scatter + residual) * studio_radiance(normal, 1.0);
}

const float WORLD_HEIGHT = 6.0;
const float WORLD_HALF_FOV = STUDIO_PI / 9.0;
const float WORLD_NEAR = 0.05;
const float WORLD_FAR = 100.0;
const float WORLD_EPSILON = 0.000001;
const float WORLD_EASE_POWER = 4.0;
const float WORLD_EASE_SCALE = 8.0;
const vec3 WORLD_LIGHT_POS[3] = vec3[3](vec3(-3.0, 5.0, 6.0), vec3(5.0, 0.0, 3.0), vec3(0.0, -4.0, 2.0));
const vec3 WORLD_LIGHT_COLOR[3] = vec3[3](vec3(1.0), vec3(0.462077, 0.597202, 1.0), vec3(1.0, 0.871367, 0.610496));
const float WORLD_LIGHT_POWER[3] = float[3](4.0, 3.0, 2.0);
const vec3 WORLD_SKY = vec3(0.863157, 0.887923, 1.0);
const vec3 WORLD_GROUND = vec3(0.015996, 0.014444, 0.023153);
const float WORLD_HEMISPHERE_POWER = 2.0;
const float WORLD_DIELECTRIC = 0.04;
const float WORLD_MIN_ROUGHNESS = 0.0525;
const float WORLD_EXPOSURE = 1.12 / 0.6;
const float WORLD_SRGB_CUTOFF = 0.04045;
const float WORLD_LINEAR_CUTOFF = 0.0031308;
const float WORLD_SRGB_SLOPE = 12.92;
const float WORLD_SRGB_SCALE = 1.055;
const float WORLD_SRGB_OFFSET = 0.055;
const float WORLD_SRGB_POWER = 2.4;
const vec2 WORLD_FRESNEL_EXP = vec2(-5.55473, -6.98316);
const mat3 WORLD_ACES_INPUT = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
const mat3 WORLD_ACES_OUTPUT = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
const vec2 WORLD_ACES_NUMERATOR = vec2(0.0245786, 0.000090537);
const vec3 WORLD_ACES_DENOMINATOR = vec3(0.983729, 0.4329510, 0.238081);

float world_ease(float t) {
    float p = clamp(t, 0.0, 1.0);
    return p < 0.5 ? WORLD_EASE_SCALE * pow(p, WORLD_EASE_POWER)
        : 1.0 - pow(-2.0 * p + 2.0, WORLD_EASE_POWER) * 0.5;
}

float world_bell(float t, vec3 interval) {
    return t < interval.y
        ? 1.0 - pow(1.0 - studio_span(t, interval.xy), WORLD_EASE_POWER)
        : 1.0 - world_ease(studio_span(t, interval.yz));
}

mat3 world_rotation(vec3 angle) {
    vec3 co = cos(angle);
    vec3 si = sin(angle);
    mat3 around_x = mat3(1.0, 0.0, 0.0, 0.0, co.x, si.x, 0.0, -si.x, co.x);
    mat3 around_y = mat3(co.y, 0.0, -si.y, 0.0, 1.0, 0.0, si.y, 0.0, co.y);
    mat3 around_z = mat3(co.z, si.z, 0.0, -si.z, co.z, 0.0, 0.0, 0.0, 1.0);
    return around_x * around_y * around_z;
}

vec3 world_ray(vec2 uv) {
    float distance = WORLD_HEIGHT * 0.5 / tan(WORLD_HALF_FOV);
    return normalize(vec3((uv.x - 0.5) * WORLD_HEIGHT * u_res.x / u_res.y, (0.5 - uv.y) * WORLD_HEIGHT, -distance));
}

vec4 world_box(vec3 origin, vec3 ray, vec3 half_size) {
    vec3 direction = mix(vec3(-1.0), vec3(1.0), greaterThanEqual(ray, vec3(0.0)));
    vec3 inverse = direction / max(abs(ray), vec3(WORLD_EPSILON));
    vec3 first = (-half_size - origin) * inverse;
    vec3 last = (half_size - origin) * inverse;
    vec3 near_face = min(first, last);
    vec3 far_face = max(first, last);
    float enter = max(max(near_face.x, near_face.y), near_face.z);
    float leave = min(min(far_face.x, far_face.y), far_face.z);
    if (leave < max(enter, WORLD_NEAR)) return vec4(0.0, 0.0, 0.0, WORLD_FAR);
    bool inside = enter < WORLD_NEAR;
    float distance = inside ? leave : enter;
    vec3 face = inside ? far_face : near_face;
    vec3 normal = vec3(0.0);
    if (face.x == distance) normal.x = direction.x;
    else if (face.y == distance) normal.y = direction.y;
    else normal.z = direction.z;
    return vec4(inside ? normal : -normal, distance);
}

float world_plane(vec3 origin, vec3 ray, vec2 size) {
    if (abs(ray.z) < WORLD_EPSILON) return WORLD_FAR;
    float distance = -origin.z / ray.z;
    vec2 p = origin.xy + ray.xy * distance;
    return distance >= WORLD_NEAR && all(lessThanEqual(abs(p), size * 0.5)) ? distance : WORLD_FAR;
}

vec3 world_linear(vec3 color) {
    return mix(pow((color + WORLD_SRGB_OFFSET) / WORLD_SRGB_SCALE, vec3(WORLD_SRGB_POWER)), color / WORLD_SRGB_SLOPE, lessThanEqual(color, vec3(WORLD_SRGB_CUTOFF)));
}

vec3 world_output(vec3 color) {
    vec3 mapped = WORLD_ACES_INPUT * (color * WORLD_EXPOSURE);
    vec3 numerator = mapped * (mapped + WORLD_ACES_NUMERATOR.x) - WORLD_ACES_NUMERATOR.y;
    vec3 denominator = mapped * (WORLD_ACES_DENOMINATOR.x * mapped + WORLD_ACES_DENOMINATOR.y) + WORLD_ACES_DENOMINATOR.z;
    mapped = clamp(WORLD_ACES_OUTPUT * (numerator / denominator), 0.0, 1.0);
    return mix(WORLD_SRGB_SCALE * pow(mapped, vec3(1.0 / WORLD_SRGB_POWER)) - WORLD_SRGB_OFFSET, mapped * WORLD_SRGB_SLOPE, lessThanEqual(mapped, vec3(WORLD_LINEAR_CUTOFF)));
}

vec3 world_light(vec3 normal, vec3 view, vec3 light, vec3 specular, float roughness) {
    vec3 half_direction = normalize(light + view);
    float dot_light = max(dot(normal, light), 0.0);
    float dot_view = max(dot(normal, view), 0.0);
    float dot_half = max(dot(normal, half_direction), 0.0);
    float dot_view_half = max(dot(view, half_direction), 0.0);
    float alpha = roughness * roughness;
    float alpha_squared = alpha * alpha;
    float fresnel = exp2((WORLD_FRESNEL_EXP.x * dot_view_half + WORLD_FRESNEL_EXP.y) * dot_view_half);
    float geometry_light = dot_view * sqrt(alpha_squared + (1.0 - alpha_squared) * dot_light * dot_light);
    float geometry_view = dot_light * sqrt(alpha_squared + (1.0 - alpha_squared) * dot_view * dot_view);
    float visibility = 0.5 / max(geometry_light + geometry_view, WORLD_EPSILON);
    float denominator = dot_half * dot_half * (alpha_squared - 1.0) + 1.0;
    float distribution = alpha_squared / (STUDIO_PI * denominator * denominator);
    return mix(specular, vec3(1.0), fresnel) * visibility * distribution;
}

vec3 world_material(vec3 normal, vec3 view, vec3 color, vec3 finish) {
    vec3 linear = world_linear(color);
    vec3 diffuse = linear * (1.0 - finish.y);
    vec3 specular = mix(vec3(WORLD_DIELECTRIC), linear, finish.y);
    float roughness = max(finish.x, WORLD_MIN_ROUGHNESS);
    vec3 irradiance = mix(WORLD_GROUND, WORLD_SKY, dot(normal, vec3(0.0, 1.0, 0.0)) * 0.5 + 0.5) * WORLD_HEMISPHERE_POWER;
    vec3 shaded = irradiance * diffuse / STUDIO_PI;
    vec3 coat = vec3(0.0);
    for (int idx = 0; idx < 3; ++idx) {
        vec3 light = normalize(WORLD_LIGHT_POS[idx]);
        float dot_light = max(dot(normal, light), 0.0);
        vec3 incident = WORLD_LIGHT_COLOR[idx] * WORLD_LIGHT_POWER[idx] * dot_light;
        shaded += incident * (diffuse / STUDIO_PI + world_light(normal, view, light, specular, roughness));
        coat += incident * world_light(normal, view, light, vec3(WORLD_DIELECTRIC), WORLD_MIN_ROUGHNESS);
    }
    shaded += studio_indirect(normal, view, diffuse, specular, roughness);
    float dot_view = max(dot(normal, view), 0.0);
    vec2 coat_response = studio_dfg(dot_view, WORLD_MIN_ROUGHNESS);
    coat += studio_reflection(normal, view, WORLD_MIN_ROUGHNESS) * (WORLD_DIELECTRIC * coat_response.x + coat_response.y);
    float coat_fresnel = mix(WORLD_DIELECTRIC, 1.0, exp2((WORLD_FRESNEL_EXP.x * dot_view + WORLD_FRESNEL_EXP.y) * dot_view));
    return world_output(shaded * (1.0 - finish.z * coat_fresnel) + coat * finish.z);
}

uniform vec3 u_studio_surface;
uniform vec3 u_studio_surface_variant;
uniform vec3 u_studio_primary_container;
uniform vec3 u_studio_secondary_container;

const float ARCADE_GAP = 5.0;
const vec3 ARCADE_CAMERA_SWAY = vec3(0.25, 1.7, -0.035);
const vec3 ARCADE_FLOOR_CENTER = vec3(0.0, -3.3, -10.0);
const vec3 ARCADE_FLOOR_SIZE = vec3(50.0, 0.25, 60.0);
const vec3 ARCADE_FLOOR_FINISH = vec3(0.23, 0.35, 0.0);
const vec3 ARCADE_COLUMN_FINISH = vec3(0.9, 0.0, 0.0);
const vec3 ARCADE_STONE_FINISH = vec3(0.8, 0.0, 0.0);
const int ARCADE_COLUMN_COUNT = 3;
const float ARCADE_COLUMN_START = 1.0;
const float ARCADE_COLUMN_SPACING = 1.5;
const float ARCADE_FRONT = 3.0;
const float ARCADE_CAPITAL_HEIGHT = 2.65;
const vec3 ARCADE_COLUMN_SIZE = vec3(0.7, 12.0, 1.8);
const vec3 ARCADE_BASE_SIZE = vec3(1.1, 0.5, 2.1);
const vec3 ARCADE_CAPITAL_SIZE = vec3(1.1, 0.4, 2.1);
const vec3 ARCADE_CORNICE_CENTER = vec3(2.5, 5.0, 3.0);
const vec3 ARCADE_CORNICE_SIZE = vec3(5.0, 4.0, 2.2);
const int ARCADE_DENTIL_COUNT = 12;
const float ARCADE_DENTIL_SPACING = 0.3;
const vec2 ARCADE_DENTIL_CENTER = vec2(3.3, 4.2);
const vec3 ARCADE_DENTIL_SIZE = vec3(0.12, 0.6, 0.2);
const int ARCADE_SURFACE_FLOOR = 0;
const int ARCADE_SURFACE_COLUMN = 1;
const int ARCADE_SURFACE_STONE = 2;

struct ArcadeHit {
    float distance;
    vec3 normal;
    int surface;
};

void arcade_box(vec3 origin, vec3 ray, vec3 size, int surface, inout ArcadeHit nearest) {
    vec4 hit = world_box(origin, ray, size * 0.5);
    if (hit.w >= nearest.distance) return;
    nearest = ArcadeHit(hit.w, hit.xyz, surface);
}

void main() {
    float t = u_progress;
    if (t <= 0.0) {
        frag = texture(u_tex_old, v_uv);
        return;
    }
    if (t >= 1.0) {
        frag = texture(u_tex_new, v_uv);
        return;
    }
    float width = WORLD_HEIGHT * u_res.x / u_res.y;
    float distance = width + ARCADE_GAP;
    float progress = world_ease(t);
    float swoop = sin(progress * STUDIO_PI);
    vec3 origin = vec3(distance * progress, swoop * ARCADE_CAMERA_SWAY.x, WORLD_HEIGHT * 0.5 / tan(WORLD_HALF_FOV) - swoop * ARCADE_CAMERA_SWAY.y);
    vec3 ray = world_rotation(vec3(0.0, 0.0, sin(progress * STUDIO_PI * 2.0) * ARCADE_CAMERA_SWAY.z)) * world_ray(v_uv);
    vec2 photo_size = vec2(width, WORLD_HEIGHT);
    float photo_a = world_plane(origin, ray, photo_size);
    float photo_b = world_plane(origin - vec3(distance, 0.0, 0.0), ray, photo_size);
    float photo = min(photo_a, photo_b);
    ArcadeHit nearest = ArcadeHit(photo, vec3(0.0), -1);
    arcade_box(origin - ARCADE_FLOOR_CENTER, ray, ARCADE_FLOOR_SIZE, ARCADE_SURFACE_FLOOR, nearest);
    for (int idx = 0; idx < ARCADE_COLUMN_COUNT; ++idx) {
        float x = width * 0.5 + ARCADE_COLUMN_START + float(idx) * ARCADE_COLUMN_SPACING;
        arcade_box(origin - vec3(x, 0.0, ARCADE_FRONT), ray, ARCADE_COLUMN_SIZE, ARCADE_SURFACE_COLUMN, nearest);
        arcade_box(origin - vec3(x, -ARCADE_CAPITAL_HEIGHT, ARCADE_FRONT), ray, ARCADE_BASE_SIZE, ARCADE_SURFACE_STONE, nearest);
        arcade_box(origin - vec3(x, ARCADE_CAPITAL_HEIGHT, ARCADE_FRONT), ray, ARCADE_CAPITAL_SIZE, ARCADE_SURFACE_STONE, nearest);
    }
    vec3 cornice = ARCADE_CORNICE_CENTER + vec3(width * 0.5, 0.0, 0.0);
    arcade_box(origin - cornice, ray, ARCADE_CORNICE_SIZE, ARCADE_SURFACE_COLUMN, nearest);
    for (int idx = 0; idx < ARCADE_DENTIL_COUNT; ++idx) {
        float x = cornice.x + (float(idx) - float(ARCADE_DENTIL_COUNT - 1) * 0.5) * ARCADE_DENTIL_SPACING;
        arcade_box(origin - vec3(x, ARCADE_DENTIL_CENTER), ray, ARCADE_DENTIL_SIZE, ARCADE_SURFACE_STONE, nearest);
    }
    vec3 color = u_studio_surface;
    if (nearest.surface >= 0) {
        vec3 pigment = nearest.surface == ARCADE_SURFACE_FLOOR ? u_studio_surface_variant
            : nearest.surface == ARCADE_SURFACE_COLUMN ? u_studio_primary_container : u_studio_secondary_container;
        vec3 finish = nearest.surface == ARCADE_SURFACE_FLOOR ? ARCADE_FLOOR_FINISH
            : nearest.surface == ARCADE_SURFACE_COLUMN ? ARCADE_COLUMN_FINISH : ARCADE_STONE_FINISH;
        color = world_material(nearest.normal, -ray, pigment, finish);
    } else if (photo < WORLD_FAR) {
        vec2 hit = origin.xy + ray.xy * photo;
        bool incoming = photo_b < photo_a;
        if (incoming) hit.x -= distance;
        vec2 uv = vec2(hit.x / width + 0.5, 0.5 - hit.y / WORLD_HEIGHT);
        color = incoming ? texture(u_tex_new, uv).rgb : texture(u_tex_old, uv).rgb;
    }
    frag = vec4(color, 1.0);
}
`,
  "paper-heart": `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
out vec4 frag;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
uniform float u_progress;
uniform vec2 u_res;

const float STUDIO_PI = 3.141592653589793;
const float STUDIO_FIRST = 0.015;
const float STUDIO_LAST = 0.985;
const float STUDIO_SETTLE_SPLIT = 0.72;
const float STUDIO_SETTLE_PEAK = 1.025;
const vec3 STUDIO_IVORY = vec3(0.94509804, 0.92156863, 0.86274510);
const vec3 STUDIO_INK = vec3(0.12549020, 0.12549020, 0.11764706);
const vec3 STUDIO_GRAY_WEIGHTS = vec3(0.2126, 0.7152, 0.0722);

float studio_span(float t, vec2 interval) {
    return clamp((t - interval.x) / (interval.y - interval.x), 0.0, 1.0);
}

float studio_ease(float t) {
    float p = clamp(t, 0.0, 1.0);
    return p < 0.5 ? 4.0 * p * p * p : 1.0 - pow(-2.0 * p + 2.0, 3.0) * 0.5;
}

float studio_out(float t) {
    return 1.0 - pow(1.0 - clamp(t, 0.0, 1.0), 3.0);
}

float studio_settle(float t) {
    float p = clamp(t, 0.0, 1.0);
    return p < STUDIO_SETTLE_SPLIT
        ? studio_out(p / STUDIO_SETTLE_SPLIT) * STUDIO_SETTLE_PEAK
        : mix(STUDIO_SETTLE_PEAK, 1.0, studio_ease((p - STUDIO_SETTLE_SPLIT) / (1.0 - STUDIO_SETTLE_SPLIT)));
}

float studio_pulse(float t, vec3 interval) {
    return t < interval.y ? studio_out(studio_span(t, interval.xy)) : 1.0 - studio_ease(studio_span(t, interval.yz));
}

vec2 studio_turn(vec2 p, float angle) {
    float co = cos(angle);
    float si = sin(angle);
    return vec2(co * p.x - si * p.y, si * p.x + co * p.y);
}

vec2 studio_camera(vec2 uv, float scale, vec2 offset) {
    return (uv - vec2(0.5) - offset) / scale + vec2(0.5);
}

vec4 studio_old(vec2 uv, float scale, vec2 offset) {
    return texture(u_tex_old, studio_camera(uv, scale, offset));
}

vec4 studio_new(vec2 uv, float scale, vec2 offset) {
    return texture(u_tex_new, studio_camera(uv, scale, offset));
}

vec3 studio_mono(vec3 color, float contrast) {
    float gray = dot(color, STUDIO_GRAY_WEIGHTS);
    return clamp(vec3((gray - 0.5) * contrast + 0.5), 0.0, 1.0);
}

vec4 studio_over(vec4 base, vec4 top, float alpha) {
    return mix(base, top, clamp(alpha, 0.0, 1.0));
}

const vec2 HEART_RISE = vec2(0.02, 0.22);
const vec2 HEART_EXPAND = vec2(0.47, 0.94);
const vec2 HEART_GROW = vec2(0.1, 0.48);
const vec2 HEART_DRIFT = vec2(0.12, 0.48);
const vec2 HEART_PRINT = vec2(0.265, 0.345);
const vec2 HEART_COLOUR = vec2(0.435, 0.515);
const vec2 HEART_VISIBLE = vec2(0.03, 0.16);
const vec2 HEART_DRAW = vec2(0.28, 0.43);
const vec2 HEART_END = vec2(0.94, 0.985);
const vec3 HEART_WASH = vec3(0.10588235, 0.09411765, 0.14117647);
const vec3 HEART_RED = vec3(0.91372549, 0.29411765, 0.25882353);
const vec3 HEART_PINK = vec3(1.0, 0.74509804, 0.70196078);
const int HEART_SEGMENTS = 48;
const vec2 HEART_TIP = vec2(0.0, 0.83);
const vec2 HEART_CLEFT = vec2(0.0, -0.48);
const vec2 HEART_LEFT_A = vec2(-1.55, -0.05);
const vec2 HEART_LEFT_B = vec2(-0.87, -1.22);
const vec2 HEART_RIGHT_A = vec2(0.87, -1.22);
const vec2 HEART_RIGHT_B = vec2(1.55, -0.05);
const vec2 HEART_STAGE = vec2(0.08, 0.78);
const vec2 HEART_CENTER = vec2(0.4, 0.54);
const vec2 HEART_CENTER_MOVE = vec2(0.1, -0.045);
const vec2 HEART_ENTRY = vec2(0.35, 0.9);
const vec2 HEART_RADIUS = vec2(0.25, 0.43);
const float HEART_FINAL_RADIUS = 1.5;
const vec2 HEART_ROTATION = vec2(-0.14, 0.11);
const float HEART_ROTATION_WAVE = 7.0;
const float HEART_CAMERA_ZOOM = 0.09;
const float HEART_WASH_ALPHA = 0.44;
const vec3 HEART_WASH_PHASE = vec3(0.15, 0.43, 0.94);
const vec2 HEART_SHADOW_OFFSET = vec2(0.015, 0.025);
const float HEART_SHADOW_ALPHA = 0.33333333;
const float HEART_PRINT_CONTRAST = 1.15;
const float HEART_PAPER_LINE = 0.006;
const float HEART_INK_LINE = 0.012;
const float HEART_INNER_OFFSET = 0.04;
const float HEART_INNER_SCALE = 0.87;
const float HEART_INNER_ALPHA = 0.22;
const float HEART_OUTER_SCALE = 1.045;
const float HEART_PATH_LENGTH = 6.2;

vec2 heart_curve(float t, vec2 p0, vec2 p1, vec2 p2, vec2 p3) {
    float q = 1.0 - t;
    return q * q * q * p0 + 3.0 * q * q * t * p1 + 3.0 * q * t * t * p2 + t * t * t * p3;
}

vec2 heart_point(float t) {
    if (t < 0.5) {
        float p = t * 2.0;
        return heart_curve(p, HEART_TIP, HEART_LEFT_A, HEART_LEFT_B, HEART_CLEFT);
    }
    float p = (t - 0.5) * 2.0;
    return heart_curve(p, HEART_CLEFT, HEART_RIGHT_A, HEART_RIGHT_B, HEART_TIP);
}

vec2 heart_edge(vec2 p, float radius) {
    vec2 q = p / radius;
    float closest = 100.0;
    float phase = 0.0;
    float travelled = 0.0;
    bool inside = false;
    vec2 previous = heart_point(0.0);
    for (int i = 1; i <= HEART_SEGMENTS; i++) {
        float t = float(i) / float(HEART_SEGMENTS);
        vec2 next = heart_point(t);
        vec2 edge = next - previous;
        float side = clamp(dot(q - previous, edge) / dot(edge, edge), 0.0, 1.0);
        float distance = length(q - previous - edge * side);
        if (distance < closest) {
            closest = distance;
            phase = (travelled + length(edge) * side) / HEART_PATH_LENGTH;
        }
        if ((previous.y > q.y) != (next.y > q.y)) {
            float cross_x = previous.x + (q.y - previous.y) * edge.x / edge.y;
            if (q.x < cross_x) inside = !inside;
        }
        travelled += length(edge);
        previous = next;
    }
    return vec2((inside ? -closest : closest) * radius, phase);
}

void main() {
    float t = u_progress;
    if (t <= STUDIO_FIRST) {
        frag = texture(u_tex_old, v_uv);
        return;
    }
    if (t >= STUDIO_LAST) {
        frag = texture(u_tex_new, v_uv);
        return;
    }

    float unit = min(u_res.x, u_res.y);
    float p = studio_span(t, HEART_STAGE);
    float rise = studio_out(studio_span(t, HEART_RISE));
    float expand = studio_ease(studio_span(t, HEART_EXPAND));
    float radius = mix(unit * mix(HEART_RADIUS.x, HEART_RADIUS.y, studio_out(studio_span(t, HEART_GROW))),
                       length(u_res) * HEART_FINAL_RADIUS, expand);
    vec2 center = vec2(
        u_res.x * (HEART_CENTER.x + HEART_CENTER_MOVE.x * studio_out(studio_span(t, HEART_DRIFT))) + (1.0 - rise) * u_res.x * HEART_ENTRY.x,
        u_res.y * (HEART_CENTER.y + HEART_CENTER_MOVE.y * sin(p * STUDIO_PI)) + (1.0 - rise) * u_res.y * HEART_ENTRY.y
    );
    float rotation = (HEART_ROTATION.x + sin(p * HEART_ROTATION_WAVE) * HEART_ROTATION.y) * (1.0 - expand);
    float print = studio_ease(studio_span(t, HEART_PRINT));
    float colour = studio_ease(studio_span(t, HEART_COLOUR));
    float visibility = studio_ease(studio_span(t, HEART_VISIBLE));
    vec2 local = studio_turn(v_uv * u_res - center, -rotation);

    vec4 result = studio_old(v_uv, 1.0 + HEART_CAMERA_ZOOM * p * (1.0 - expand), vec2(0.0));
    float wash = studio_pulse(t, HEART_WASH_PHASE) * HEART_WASH_ALPHA;
    result = studio_over(result, vec4(HEART_WASH, 1.0), wash);

    float paper = 1.0 - print;
    if (visibility == 0.0) {
        frag = studio_over(result, texture(u_tex_new, v_uv), studio_ease(studio_span(t, HEART_END)));
        return;
    }
    if (paper > 0.0) {
        vec2 shadow = heart_edge(local - unit * HEART_SHADOW_OFFSET, radius);
        float shadow_aa = fwidth(shadow.x);
        float shadow_fill = 1.0 - smoothstep(-shadow_aa, shadow_aa, shadow.x);
        result = studio_over(result, vec4(0.0, 0.0, 0.0, 1.0), visibility * paper * HEART_SHADOW_ALPHA * shadow_fill);
    }
    vec2 boundary = heart_edge(local, radius);
    float edge_aa = fwidth(boundary.x);
    float fill = 1.0 - smoothstep(-edge_aa, edge_aa, boundary.x);
    if (fill > 0.0) {
        vec4 body = vec4(HEART_RED, 1.0);
        vec4 next_image = texture(u_tex_new, v_uv);
        body = studio_over(body, vec4(studio_mono(next_image.rgb, HEART_PRINT_CONTRAST), next_image.a), print);
        body = studio_over(body, next_image, colour);
        result = studio_over(result, body, visibility * fill);
    }

    float paper_line = unit * HEART_PAPER_LINE;
    float paper_stroke = 1.0 - smoothstep(paper_line * 0.5 - edge_aa, paper_line * 0.5 + edge_aa, abs(boundary.x));
    result = studio_over(result, vec4(HEART_PINK, 1.0), visibility * paper * paper_stroke);
    if (paper > 0.0) {
        vec2 inner = heart_edge(local + radius * vec2(HEART_INNER_OFFSET), radius * HEART_INNER_SCALE);
        float inner_aa = fwidth(inner.x);
        float inner_stroke = 1.0 - smoothstep(paper_line * 0.5 - inner_aa, paper_line * 0.5 + inner_aa, abs(inner.x));
        result = studio_over(result, vec4(1.0), visibility * paper * HEART_INNER_ALPHA * inner_stroke);
    }
    float ink_line = unit * HEART_INK_LINE;
    float ink_stroke = 1.0 - smoothstep(ink_line * 0.5 - edge_aa, ink_line * 0.5 + edge_aa, abs(boundary.x));
    result = studio_over(result, vec4(STUDIO_IVORY, 1.0), visibility * print * ink_stroke);
    if (print > 0.0) {
        vec2 outer = heart_edge(local, radius * HEART_OUTER_SCALE);
        if (outer.y <= studio_out(studio_span(t, HEART_DRAW))) {
            float outer_aa = fwidth(outer.x);
            float outer_stroke = 1.0 - smoothstep(1.0 - outer_aa, 1.0 + outer_aa, abs(outer.x));
            result = studio_over(result, vec4(STUDIO_INK, 1.0), visibility * print * outer_stroke);
        }
    }
    frag = studio_over(result, texture(u_tex_new, v_uv), studio_ease(studio_span(t, HEART_END)));
}
`,
};

/** Library thumbnails the mosaic-tumble transition can sample (u_tex_thumb_0..N-1). */
export const MAX_THUMBS = 14;

/** Sand transitions and the style id each one passes to the grain shaders. */
export const SAND_STYLES: Record<string, number> = {
  "sand-bloom": 0,
  "sand-maelstrom": 4,
  "sand-murmuration": 7,
  "sand-donut": 8,
  "sand-globe": 10,
  "sand-helix": 11,
  "sand-galaxy": 12,
  "sand-mobius": 13,
  "sand-tornado": 14,
};

export const SAND_GRAIN_VERT = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform float u_progress;
uniform vec2 u_res;
uniform int u_style;
uniform int u_pid_base;
out vec2 v_uv;
out float v_alpha;
out float v_bright;
out float v_mix;
const float TAU = 6.2831853;
const int GW = SAND_GW;
const int GH = SAND_GH;
const float NSTR = 24.0;
const float HELIX_LIFT_SPREAD = 0.16;
const float HELIX_FLY = 0.18;
const float HELIX_HOLD_END = 0.62;
const float HELIX_LAND_SPREAD = 0.16;
const float HELIX_FADE_BAND = 0.045;
const float HELIX_COIL_SPAN = 0.90;
const float HELIX_STRAND_LAG = 0.38;
const float HELIX_HEAD_RATE = 1.30;
const float HELIX_HEAD_LAG = 0.14;
const float HELIX_TRAIL = 0.95;
const float HELIX_SMEAR = 0.06;
const float HELIX_SWIRL = 0.22;
const float HELIX_DISPERSE = 0.10;
const float HELIX_INTAKE = 1.15;
uint uh(uint x) {
    x ^= x >> 16u;
    x *= 0x7feb352du;
    x ^= x >> 15u;
    x *= 0x846ca68bu;
    x ^= x >> 16u;
    return x;
}
float hp(uint id, uint salt) {
    return float(uh(id * 0x9e3779b9u + salt * 0x85ebca6bu)) / 4294967296.0;
}
void main() {
    int pid = gl_VertexID / 6 + u_pid_base;
    int corner = gl_VertexID % 6;
    vec2 offs[6] = vec2[6](
        vec2(-0.5, -0.5), vec2(0.5, -0.5), vec2(-0.5, 0.5),
        vec2(-0.5, 0.5), vec2(0.5, -0.5), vec2(0.5, 0.5)
    );
    vec2 off = offs[corner];
    bool role_b = pid >= GW * GH;
    int gid = pid % (GW * GH);
    vec2 uvp = (vec2(float(gid % GW), float(gid / GW)) + 0.5) / vec2(float(GW), float(GH));
    vec2 dc = uvp - 0.5;
    uint id = uint(gid) + (role_b ? 7919u : 0u);
    float h = hp(id, 1u);
    vec2 center = u_res * 0.5;
    vec2 home = uvp * u_res;
    float nd = mix(
        clamp(max(abs(dc.x), abs(dc.y)) * 2.0, 0.0, 1.0),
        clamp(length(dc) * 1.4142136, 0.0, 1.0),
        0.25
    );
    float rim = pow(nd, 1.5);
    if (u_style == 8) {
        float start = (rim * 0.80 + h * 0.20) * 0.60;
        float raw8 = (u_progress - start) / 0.40;
        if (raw8 <= 0.0 || raw8 >= 1.0) {
            v_uv = uvp;
            v_mix = 0.0;
            v_alpha = 0.0;
            v_bright = 1.0;
            gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
            return;
        }
        float local = clamp(raw8, 0.0, 1.0);
        float h2 = hp(id, 2u);
        float h3 = hp(id, 3u);
        float ang01 = fract(atan(dc.y, dc.x) / TAU + 1.0 + (h - 0.5) * 0.02);
        float strand = floor(clamp(uvp.y + (h - 0.5) * 0.05, 0.0, 0.999) * NSTR);
        float sh = hp(uint(strand), 4u);
        float sh2 = hp(uint(strand), 5u);
        float sh3 = hp(uint(strand), 6u);
        float ga = 0.30;
        float so = 0.62;
        float rr = u_res.y * (0.26 + sh3 * 0.14 + h3 * 0.06);
        float entry = ang01 * TAU;
        float spin = TAU * (0.55 + sh2 * 0.35);
        float mid8;
        vec2 p8;
        if (local < ga) {
            float t8 = local / ga;
            float e8 = t8 * t8 * (3.0 - 2.0 * t8);
            vec2 ringp = center + vec2(cos(entry), sin(entry) * 0.82) * rr;
            vec2 w8 = mix(home, ringp, 0.55)
                + vec2(cos(entry + 1.5707963), sin(entry + 1.5707963) * 0.82) * u_res.y * 0.10;
            p8 = mix(mix(home, w8, e8), mix(w8, ringp, e8), e8);
            mid8 = sin(1.5707963 * e8);
        } else if (local < so) {
            float t8 = (local - ga) / (so - ga);
            float a8 = entry + spin * t8;
            float wob = 1.0 + sin(t8 * TAU * (1.0 + sh * 2.0) + h * TAU) * 0.05;
            p8 = center + vec2(cos(a8), sin(a8) * 0.82) * rr * wob;
            mid8 = 1.0;
        } else {
            float t8 = (local - so) / (1.0 - so);
            float e8 = t8 * t8 * (3.0 - 2.0 * t8);
            float exa = entry + spin;
            vec2 ringp = center + vec2(cos(exa), sin(exa) * 0.82) * rr;
            vec2 w8 = mix(ringp, home, 0.45)
                + vec2(cos(exa + 1.5707963), sin(exa + 1.5707963) * 0.82) * u_res.y * 0.08;
            p8 = mix(mix(ringp, w8, e8), mix(w8, home, e8), e8);
            mid8 = sin(1.5707963 * (1.0 - e8));
        }
        p8 += vec2(sin(local * 9.0 + h * TAU), cos(local * 7.0 + h2 * TAU))
            * u_res.y * 0.035 * mid8;
        float orb8 = local * TAU * (1.5 + sh * 1.5) + h2 * TAU;
        p8 += vec2(cos(orb8), sin(orb8)) * (2.0 + h2 * 6.0) * mid8;
        v_mix = smoothstep(0.34, 0.58, local + (h - 0.5) * 0.05);
        v_alpha = 1.0;
        v_bright = 1.0 + mid8 * 0.45;
        vec2 size8 = u_res / vec2(float(GW), float(GH)) * 1.15;
        vec2 world8 = p8 + off * size8;
        v_uv = uvp + off * (1.15 / vec2(float(GW), float(GH)));
        gl_Position = vec4(
            world8.x / u_res.x * 2.0 - 1.0,
            1.0 - world8.y / u_res.y * 2.0,
            0.0,
            1.0
        );
        return;
    }
    if (u_style >= 10 && u_style <= 14) {
        bool coil = u_style == 11;
        float lift = mix(rim, h, 0.35) * HELIX_LIFT_SPREAD;
        float land = HELIX_HOLD_END + hp(id, 2u) * HELIX_LAND_SPREAD;
        float start = (rim * 0.80 + h * 0.20) * 0.60;
        float rawN = coil
            ? (u_progress - lift) / max(land + HELIX_FLY - lift, 0.02)
            : (u_progress - start) / 0.40;
        if (rawN <= 0.0 || rawN >= 1.0) {
            v_uv = uvp;
            v_mix = 0.0;
            v_alpha = 0.0;
            v_bright = 1.0;
            gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
            return;
        }
        float local = clamp(rawN, 0.0, 1.0);
        float hb = hp(id, 2u);
        float hc = hp(id, 3u);
        float ga = 0.30;
        float so = 0.62;
        float mid = sin(3.14159265 * local);
        float shortest = min(u_res.x, u_res.y);
        float gatherP = smoothstep(lift, lift + HELIX_FLY, u_progress);
        float scatterP = smoothstep(land, land + HELIX_FLY, u_progress);
        float form;
        if (coil) {
            form = gatherP * (1.0 - scatterP);
        } else if (local < ga) {
            float t = local / ga;
            form = t * t * (3.0 - 2.0 * t);
        } else if (local < so) {
            form = 1.0;
        } else {
            float t = (local - so) / (1.0 - so);
            form = 1.0 - t * t * (3.0 - 2.0 * t);
        }
        float spin = u_progress * TAU * 1.3;
        vec2 sp;
        float depth01 = 1.0;
        float glow = 1.0;
        float psize = 1.0;
        float coilY = 0.0;
        if (u_style == 10) {
            float lon = uvp.x * TAU + spin;
            float lat = (uvp.y - 0.5) * 3.14159265;
            float clat = cos(lat);
            float shell = shortest * 0.47 * (1.0 + (hb - 0.5) * 0.18);
            sp = center + vec2(clat * sin(lon), -sin(lat)) * shell;
            depth01 = clat * cos(lon) * 0.5 + 0.5;
        } else if (u_style == 11) {
            float hd = hp(id, 4u);
            float he = hp(id, 5u);
            float hf = hp(id, 6u);
            float strand = step(0.5, hp(id, 7u));
            float smear = (hp(id, 8u) - 0.5) * HELIX_SMEAR;
            float tail = pow(0.45 * uvp.y + 0.55 * hd, 2.4);
            float flow = (gatherP - 1.0 + scatterP) * HELIX_INTAKE;
            float s = u_progress * HELIX_HEAD_RATE - HELIX_HEAD_LAG
                - tail * HELIX_TRAIL + smear + flow
                + strand * HELIX_STRAND_LAG;
            float axis = s * 2.6 * TAU + strand * 3.14159265 + spin * 0.35;
            float coilR = shortest * 0.19;
            vec3 core = vec3(
                cos(axis) * coilR,
                (s - 0.5) * u_res.y * HELIX_COIL_SPAN,
                sin(axis) * coilR
            );
            float rho = sqrt(he);
            float phi = hf * TAU;
            float tube = shortest * (0.014 + tail * 0.135);
            vec3 radial = vec3(cos(axis), 0.0, sin(axis));
            vec3 p3 = core
                + radial * (cos(phi) * rho * tube)
                + vec3(0.0, sin(phi) * rho * tube, 0.0);
            float focal = shortest * 1.25;
            float persp = focal / (focal + p3.z);
            sp = center + vec2(p3.x, p3.y) * persp;
            coilY = p3.y * persp / u_res.y;
            depth01 = clamp(0.5 - p3.z / coilR * 0.5, 0.0, 1.0);
            glow = (3.0 / (1.0 + tail * 7.0) + 0.15)
                * (0.72 + 0.42 * persp)
                * (1.0 - 0.45 * rho);
            psize = persp * (1.85 - tail);
        } else if (u_style == 12) {
            float rad0 = clamp(length(dc) * 2.0, 0.0, 1.0);
            float ang0 = atan(dc.y, dc.x);
            float omega = u_progress * TAU * (0.4 + 1.3 * (1.0 - rad0));
            float theta = ang0 + omega;
            float diskR = shortest * 0.52;
            float lift = (hb - 0.5) * u_res.y * 0.08;
            sp = center + vec2(cos(theta) * rad0 * diskR, sin(theta) * rad0 * diskR * 0.42 + lift);
            glow = 0.8 + 0.6 * (1.0 - rad0) + sin(local * 22.0 + h * TAU) * 0.25 * mid;
            depth01 = 0.65 + 0.35 * (sin(theta) * 0.5 + 0.5);
        } else if (u_style == 13) {
            float mu = uvp.x * TAU + spin * 0.5;
            float mv = (uvp.y - 0.5) * 2.0;
            float bw = 0.5 * (1.0 + (hb - 0.5) * 0.4);
            float rr = 1.0 + mv * bw * cos(mu * 0.5);
            float bx = rr * cos(mu);
            float by = rr * sin(mu);
            float bz = mv * bw * sin(mu * 0.5);
            float ct = cos(1.15);
            float stt = sin(1.15);
            sp = center + vec2(bx, -(by * ct - bz * stt)) * shortest * 0.34;
            depth01 = clamp((by * stt + bz * ct) * 0.5 + 0.5, 0.0, 1.0);
        } else {
            float hgt = uvp.y;
            float rr = shortest * 0.44 * mix(0.12, 1.0, hgt) * (1.0 + (hb - 0.5) * 0.2);
            float omega = u_progress * TAU * (1.4 + (1.0 - hgt) * 2.2);
            float theta = uvp.x * TAU + omega + h * 0.3;
            float sway = sin(hgt * 3.14159265 * 1.2 + local * TAU * 0.6) * u_res.x * 0.08;
            sp = vec2(center.x + rr * cos(theta) + sway, center.y - (hgt - 0.5) * u_res.y * 0.86);
            depth01 = sin(theta) * 0.5 + 0.5;
        }
        float transit = sin(3.14159265 * form);
        vec2 base_p = mix(home, sp, form);
        float swirl = coil
            ? transit * HELIX_SWIRL * (hb - 0.5)
            : transit * (0.5 + hb * 1.1);
        vec2 rel = base_p - center;
        float cs = cos(swirl);
        float sn = sin(swirl);
        vec2 p = center + vec2(rel.x * cs - rel.y * sn, rel.x * sn + rel.y * cs);
        p += vec2(sin(local * 7.0 + h * TAU), cos(local * 6.0 + hb * TAU))
            * u_res.y * (0.02 + hc * 0.025) * transit;
        float orb = local * TAU * (1.5 + hb * 1.5) + h * TAU;
        p += vec2(cos(orb), sin(orb)) * (2.0 + hc * 6.0) * transit;
        if (coil) {
            float away = hp(id, 9u) * TAU;
            p += vec2(cos(away), sin(away))
                * u_res.y * HELIX_DISPERSE * sqrt(hc) * transit;
        }
        v_mix = coil
            ? smoothstep(-HELIX_FADE_BAND, HELIX_FADE_BAND, coilY)
            : smoothstep(0.34, 0.58, local + (h - 0.5) * 0.05);
        v_bright = mix(1.0, mix(0.4, 1.25, depth01) * glow, form) + mid * 0.12;
        v_alpha = 1.0;
        vec2 sizeN = u_res / vec2(float(GW), float(GH)) * 1.15 * mix(1.0, psize, form);
        vec2 worldN = p + off * sizeN;
        v_uv = uvp + off * (1.15 / vec2(float(GW), float(GH)));
        gl_Position = vec4(
            worldN.x / u_res.x * 2.0 - 1.0,
            1.0 - worldN.y / u_res.y * 2.0,
            0.0,
            1.0
        );
        return;
    }
    float h2 = hp(id, 2u);
    float h3 = hp(id, 3u);
    float ang01 = fract(atan(dc.y, dc.x) / TAU + 1.0 + (h - 0.5) * 0.02);
    float strand_base = clamp(uvp.y + (h - 0.5) * 0.05, 0.0, 0.999);
    if (u_style == 0 || u_style == 4) {
        strand_base = ang01;
    }
    float strand = floor(strand_base * NSTR);
    float sh = hp(uint(strand), 4u);
    float sh2 = hp(uint(strand), 5u);
    float sh3 = hp(uint(strand), 6u);
    float pa = (strand + 0.5) / NSTR * TAU;
    float m = u_res.y * 0.4;
    float dep = role_b ? rim : 1.0 - rim;
    if (u_style == 7) {
        dep = uvp.x;
    }
    float tt;
    if (role_b) {
        float pb = (u_progress - 0.20) / 0.62;
        tt = clamp((pb - 0.04) * 2.3 - dep * 0.65 - h * 0.2, 0.0, 1.0);
        v_alpha = smoothstep(0.02, 0.15, tt);
    } else {
        tt = clamp(u_progress / 0.55 * 1.9 - dep * 0.65 - h * 0.2, 0.0, 1.0);
        v_alpha = 1.0 - smoothstep(0.80, 0.99, tt);
    }
    if (v_alpha < 0.004) {
        gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
        return;
    }
    float ease = tt * tt * (3.0 - 2.0 * tt);
    float mid = sin(3.14159265 * ease);
    vec2 p0;
    vec2 p2;
    vec2 waist;
    if (u_style == 4) {
        float oa = (role_b ? h2 : h) * TAU;
        float rr = u_res.y * (0.34 + h3 * 0.14);
        vec2 ringw = center + vec2(cos(oa + 0.9), sin(oa + 0.9) * 0.85) * rr;
        p0 = role_b ? center + vec2(cos(oa - 2.2), sin(oa - 2.2) * 0.85) * length(u_res) * 0.75
                    : home;
        p2 = role_b ? home
                    : center + vec2(cos(oa + 2.2), sin(oa + 2.2) * 0.85) * length(u_res) * 0.75;
        waist = ringw;
    } else if (u_style == 7) {
        p0 = role_b ? vec2(-m, center.y + (sh2 - 0.5) * u_res.y * 1.2) : home;
        p2 = role_b ? home : vec2(u_res.x + m, center.y + (sh - 0.5) * u_res.y * 1.2);
        waist = vec2(mix(p0.x, p2.x, 0.25 + sh2 * 0.5), center.y + (sh - 0.5) * u_res.y * 0.5);
    } else {
        p0 = role_b ? center + vec2(cos(pa - 2.2), sin(pa - 2.2) * 0.9) * length(u_res) * 0.8
                    : home;
        p2 = role_b ? home
                    : center + vec2(cos(pa + 2.2), sin(pa + 2.2) * 0.9) * length(u_res) * 0.8;
        waist = role_b ? center + vec2(cos(pa - 1.1), sin(pa - 1.1) * 0.9) * u_res.y * 0.5
                       : center + vec2(cos(pa + 1.1), sin(pa + 1.1) * 0.9) * u_res.y * 0.5;
    }
    vec2 guide = mix(mix(p0, waist, ease), mix(waist, p2, ease), ease);
    float turb_mul = 1.0;
    if (u_style == 7) {
        turb_mul = 1.5;
    }
    guide += vec2(
        sin(ease * (4.0 + sh2 * 5.0) * 3.14159265 + h * TAU),
        cos(ease * (3.0 + sh2 * 4.0) * 3.14159265 + h2 * TAU)
    ) * u_res.y * (0.05 + h3 * 0.07) * mid * turb_mul;
    float orb_ang = ease * TAU * (1.5 + sh * 1.8) + uvp.x * (7.0 + sh * 7.0) + h2 * 1.3;
    vec2 p = guide + vec2(cos(orb_ang), sin(orb_ang)) * (2.0 + h2 * 8.0) * mid;
    if (u_style == 7) {
        float lr = u_res.y * (0.18 + sh2 * 0.18) * mid;
        float la = ease * TAU * (1.0 + sh3 * 1.2) + h * TAU;
        p += vec2(cos(la), sin(la)) * lr;
    }
    vec2 size = u_res / vec2(float(GW), float(GH)) * 1.15;
    vec2 world = p + off * size;
    v_uv = uvp + off * (1.15 / vec2(float(GW), float(GH)));
    v_bright = 1.0 + mid * 0.35;
    v_mix = smoothstep(0.34, 0.58, ease + (h - 0.5) * 0.05);
    gl_Position = vec4(world.x / u_res.x * 2.0 - 1.0, 1.0 - world.y / u_res.y * 2.0, 0.0, 1.0);
}
`;

export const SAND_BASE_FRAG = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
uniform float u_progress;
uniform int u_style;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
out vec4 frag;
const int GW = SAND_GW;
const int GH = SAND_GH;
uint uh(uint x) {
    x ^= x >> 16u;
    x *= 0x7feb352du;
    x ^= x >> 15u;
    x *= 0x846ca68bu;
    x ^= x >> 16u;
    return x;
}
float hp(uint id, uint salt) {
    return float(uh(id * 0x9e3779b9u + salt * 0x85ebca6bu)) / 4294967296.0;
}
void main() {
    vec2 uvp = clamp(v_uv, vec2(0.0), vec2(1.0));
    vec2 dc = uvp - 0.5;
    int gx = int(min(uvp.x * float(GW), float(GW) - 1.0));
    int gy = int(min(uvp.y * float(GH), float(GH) - 1.0));
    uint id = uint(gy * GW + gx);
    float h = hp(id, 1u);
    float nd = mix(
        clamp(max(abs(dc.x), abs(dc.y)) * 2.0, 0.0, 1.0),
        clamp(length(dc) * 1.4142136, 0.0, 1.0),
        0.25
    );
    float rim = pow(nd, 1.5);
    float local;
    if (u_style == 7) {
        float lift = (uvp.x * 0.65 + h * 0.2) * 0.2895;
        float settle = 0.495 + 0.175 * uvp.x + 0.054 * h;
        local = (u_progress - lift) / max(settle - lift, 0.02);
    } else if (u_style == 11) {
        float lift = mix(rim, h, 0.35) * 0.16;
        float land = 0.62 + hp(id, 2u) * 0.16;
        local = (u_progress - lift) / max(land + 0.18 - lift, 0.02);
    } else {
        float start = (rim * 0.80 + h * 0.20) * 0.60;
        local = (u_progress - start) / 0.40;
    }
    if (local <= 0.0) {
        frag = vec4(texture(u_tex_old, uvp).rgb, 1.0);
    } else if (local >= 1.0) {
        frag = vec4(texture(u_tex_new, uvp).rgb, 1.0);
    } else {
        discard;
    }
}
`;

export const SAND_GRAIN_FRAG = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 v_uv;
in float v_alpha;
in float v_bright;
in float v_mix;
uniform sampler2D u_tex_old;
uniform sampler2D u_tex_new;
out vec4 frag;
void main() {
    if (v_alpha < 0.004) {
        discard;
    }
    vec2 uv = clamp(v_uv, vec2(0.0), vec2(1.0));
    float k = clamp(v_mix, 0.0, 1.0);
    vec3 rgb;
    if (k < 0.001) {
        rgb = texture(u_tex_old, uv).rgb;
    } else if (k > 0.999) {
        rgb = texture(u_tex_new, uv).rgb;
    } else {
        rgb = mix(texture(u_tex_old, uv).rgb, texture(u_tex_new, uv).rgb, k);
    }
    frag = vec4(rgb * v_bright, v_alpha);
}
`;
