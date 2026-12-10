// Card effects played on the wallpaper being applied, ported from the card flip shader
// (flip_color) in skwd-wall's shaders/item.wgsl (https://github.com/liixini/skwd-wall).
// Copyright (c) 2025-2026 liixini. MIT License; see THIRD_PARTY_NOTICES.md.

import { ShuffleBag } from '../lib/styleLayouts';

/** Effect ids in skwd-wall's catalog order; the index is the shader's effect number. */
export const CARD_EFFECTS = [
  'ignite',
  'edge-fracture',
  'tonal-wipe',
  'ash',
  'depth-parallax',
  'bokeh-bloom',
  'light-streaks',
  'voxel-extrude',
  'pixel-sort',
  'rack-focus',
  'topographic',
  'tonal-layers',
];

const VERT = `#version 300 es
in vec2 a_pos;
out vec2 v_norm;
void main() {
    // Top-left origin, matching the card's own layout
    v_norm = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
    gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG = `#version 300 es
precision highp float;
in vec2 v_norm;
out vec4 frag;
uniform sampler2D u_image;
uniform vec4 u_crop;      // object-fit: cover as offset.xy and scale.zw in texture space
uniform vec2 u_seed;
uniform float u_progress;
uniform int u_effect;

float hash21(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float vnoise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
        mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
        mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
        u.y
    );
}

float cnoise(vec2 p) {
    return vnoise2(p) * 0.65 + vnoise2(p * 2.13 + vec2(11.5, 3.7)) * 0.35;
}

float luma(vec3 c) {
    return dot(c, vec3(0.299, 0.587, 0.114));
}

vec3 sample_card(vec2 norm) {
    vec2 n = clamp(norm, vec2(0.0), vec2(1.0));
    return texture(u_image, u_crop.xy + n * u_crop.zw).rgb;
}

vec3 flip_color(vec2 norm, float p) {
    int eff = u_effect;
    vec2 seed = u_seed;
    vec3 sharp = sample_card(norm);
    vec3 bacc = vec3(0.0);
    bacc += sample_card(norm + vec2(0.012, 0.0));
    bacc += sample_card(norm + vec2(-0.012, 0.0));
    bacc += sample_card(norm + vec2(0.0, 0.012));
    bacc += sample_card(norm + vec2(0.0, -0.012));
    vec3 back = (bacc / 4.0) * 0.2;
    vec3 col = sharp;

    if (eff == 0) {
        float lum = luma(sharp);
        float n = cnoise(norm * 7.0 + seed) * 0.12;
        float field = (1.0 - lum) * 0.8 + n;
        float burn = p * 1.25 - 0.12;
        float e = field - burn;
        float intact = smoothstep(0.0, 0.05, e);
        float g1 = e / 0.045;
        float glow = exp(-g1 * g1);
        float g2 = e / 0.015;
        float core = exp(-g2 * g2);
        vec3 c = mix(back, sharp, intact);
        c = mix(c, c * vec3(0.25, 0.18, 0.15), smoothstep(0.05, -0.02, e) * intact);
        c = c + vec3(1.0, 0.5, 0.12) * glow * 1.3 + vec3(1.0, 0.9, 0.5) * core * 0.8;
        float spk = hash21(floor((norm - vec2(0.0, p * 0.1)) * 200.0) + seed);
        c = c + vec3(1.0, 0.7, 0.3) * step(0.992, spk) * glow * 1.5;
        col = c;
    } else if (eff == 1) {
        float o = 0.004;
        float lx1 = luma(sample_card(norm + vec2(o, 0.0)));
        float lx0 = luma(sample_card(norm - vec2(o, 0.0)));
        float ly1 = luma(sample_card(norm + vec2(0.0, o)));
        float ly0 = luma(sample_card(norm - vec2(0.0, o)));
        vec2 grad = vec2(lx1 - lx0, ly1 - ly0);
        float edge = clamp(length(grad) * 7.0, 0.0, 1.0);
        float field = (1.0 - edge) * 0.7 + cnoise(norm * 9.0 + seed) * 0.3;
        float front = p * 1.2 - 0.1;
        float m = smoothstep(front, front + 0.08, field);
        vec3 src = sample_card(norm + normalize(grad + vec2(1e-4, 0.0)) * (1.0 - m) * 0.06);
        col = mix(back, src, m) + vec3(0.5, 0.75, 1.0) * edge * (1.0 - m) * m * 3.5;
    } else if (eff == 2) {
        float lum = luma(sharp);
        float field = mix((norm.x + norm.y) * 0.5, 1.0 - lum, 0.75);
        float front = p * 1.2 - 0.1;
        float m = smoothstep(front - 0.04, front + 0.04, field);
        float g = (field - front) / 0.04;
        float glow = exp(-g * g);
        col = mix(back, sharp, m) + vec3(0.7, 0.85, 1.0) * glow * 0.5;
    } else if (eff == 4) {
        float depth = luma(sharp);
        float push = p * 0.18;
        vec2 disp = (norm - vec2(0.5)) * (depth * push * 1.5 + push * 0.2);
        vec3 s = sample_card(norm + disp);
        float shade = mix(0.6, 1.1, depth);
        float dim = mix(1.0, 0.42, smoothstep(0.3, 1.0, p));
        col = s * shade * dim;
    } else if (eff == 5) {
        float r = 0.012 + p * 0.07;
        vec3 acc = vec3(0.0);
        float wsum = 0.0;
        for (int i = 0; i < 40; i++) {
            float fi = float(i) + 0.5;
            float ang = fi * 2.39996323;
            float rad = sqrt(fi / 40.0) * r;
            vec3 s = sample_card(norm + vec2(cos(ang), sin(ang)) * rad);
            float l = luma(s);
            float w = pow(l + 0.02, 4.0);
            acc += s * w;
            wsum += w;
        }
        vec3 bok = acc / max(wsum, 0.0001);
        vec3 mixed = mix(sharp, bok, smoothstep(0.0, 0.45, p));
        vec3 glow = mixed * (1.0 + smoothstep(0.55, 1.0, luma(bok)) * 0.9);
        col = glow * mix(1.0, 0.55, smoothstep(0.3, 1.0, p));
    } else if (eff == 6) {
        vec2 dir = normalize(vec2(0.55, -0.83));
        float len = p * 0.55;
        vec3 acc = vec3(0.0);
        float w = 0.0;
        for (int i = 0; i < 16; i++) {
            float f = float(i) / 16.0;
            vec3 s = sample_card(norm - dir * len * f);
            float l = luma(s);
            float wt = l * l * (1.0 - f) + 0.001;
            acc += s * wt;
            w += wt;
        }
        vec3 streak = acc / w;
        vec3 base = sharp + streak * smoothstep(0.0, 0.55, p) * 1.3;
        col = base * mix(1.0, 0.5, smoothstep(0.3, 1.0, p));
    } else if (eff == 7) {
        float n = mix(70.0, 22.0, p);
        vec2 cell = floor(norm * n);
        vec2 tile = (cell + vec2(0.5)) / n;
        float tl = luma(sample_card(tile));
        vec2 local = fract(norm * n) - vec2(0.5);
        float bevel = clamp(1.0 - (abs(local.x) + abs(local.y)) * 0.8, 0.45, 1.25);
        vec3 s = sample_card(tile) * bevel * (0.7 + tl * 0.7);
        col = s * mix(1.0, 0.5, smoothstep(0.3, 1.0, p));
    } else if (eff == 8) {
        float amt = p * 0.6;
        vec3 acc = vec3(0.0);
        float w = 0.0;
        for (int i = 0; i < 16; i++) {
            float f = float(i) / 16.0;
            vec3 s = sample_card(vec2(norm.x, clamp(norm.y - amt * f, 0.0, 1.0)));
            float l = luma(s);
            float wt = smoothstep(0.45, 1.0, l) + 0.03;
            acc += s * wt;
            w += wt;
        }
        vec3 sorted = acc / w;
        vec3 base = mix(sharp, sorted, smoothstep(0.0, 0.45, p));
        col = base * mix(1.0, 0.5, smoothstep(0.3, 1.0, p));
    } else if (eff == 9) {
        float r = p * 0.05;
        vec3 acc = vec3(0.0);
        for (int i = 0; i < 24; i++) {
            float fi = float(i) + 0.5;
            float ang = fi * 2.39996323;
            float rad = sqrt(fi / 24.0) * r;
            acc += sample_card(norm + vec2(cos(ang), sin(ang)) * rad);
        }
        col = (acc / 24.0) * mix(1.0, 0.5, smoothstep(0.3, 1.0, p));
    } else if (eff == 10) {
        float l = luma(sharp);
        float d = abs(fract(l * 15.0) - 0.5) * 2.0;
        float contour = 1.0 - smoothstep(0.0, 0.14, d);
        vec3 glowcol = mix(sharp * 0.22, vec3(0.45, 0.85, 1.0), contour);
        vec3 topo = mix(sharp, glowcol, smoothstep(0.1, 0.55, p));
        col = topo * mix(1.0, 0.5, smoothstep(0.3, 1.0, p));
    } else if (eff == 11) {
        float lum = luma(sharp);
        float field = 1.0 - lum;
        float front = p * 1.2 - 0.1;
        float m = smoothstep(front - 0.04, front + 0.04, field);
        float g = (field - front) / 0.04;
        float glow = exp(-g * g);
        col = mix(back, sharp, m) + vec3(0.7, 0.85, 1.0) * glow * 0.5;
    } else {
        float lum = luma(sharp);
        float order = (1.0 - lum) * 0.85 + cnoise(norm * 8.0 + seed) * 0.15;
        float burn = p * 1.2 - 0.1;
        float age = clamp((burn - order) * 2.2, 0.0, 1.0);
        if (age <= 0.0) {
            col = sharp;
        } else {
            vec2 drift = vec2((cnoise(norm * 5.0 + seed) - 0.5) * 0.6, -0.5) * age * 0.13;
            vec3 src = sample_card(norm - drift);
            float grain = hash21(floor((norm - drift) * 150.0) + seed);
            float a = step(age, grain) * (1.0 - age);
            float e = (age - 0.1) / 0.12;
            float glow = exp(-e * e);
            col = mix(back, src + vec3(0.8, 0.4, 0.15) * glow, a);
            col = col + vec3(1.0, 0.85, 0.6) * step(0.99, grain) * glow * 0.7;
        }
    }
    return col;
}

void main() {
    frag = vec4(flip_color(v_norm, u_progress), 1.0);
}
`;

const randomEffects = new ShuffleBag(CARD_EFFECTS);

export function resolveCardEffect(setting: string): string | null {
  if (setting === 'none') return null;
  if (setting === 'random') return randomEffects.draw();
  return CARD_EFFECTS.includes(setting) ? setting : null;
}

/** Texture-space crop that reproduces `object-fit: cover; object-position: center`. */
function coverCrop(imageW: number, imageH: number, boxW: number, boxH: number): [number, number, number, number] {
  const scale = Math.max(boxW / imageW, boxH / imageH);
  const w = boxW / scale / imageW;
  const h = boxH / scale / imageH;
  return [(1 - w) / 2, (1 - h) / 2, w, h];
}

function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  // The asset protocol answers with CORS headers, which WebGL needs to read the pixels
  img.crossOrigin = 'anonymous';
  img.src = src;
  return img.decode().then(() => img);
}

/** The card the active slide is drawn in, across all gallery styles. */
const ACTIVE_CARD = '.sand-hero, .style-card.active, .shard-slot.active, .gallery-slot.active, .card-slot.active';

/**
 * Plays `effect` over the active card's image, then leaves the last frame in place.
 * Returns a cleanup that removes the overlay canvas.
 */
export async function playCardEffect(effect: string, durationMs: number): Promise<() => void> {
  const card = document.querySelector<HTMLElement>(ACTIVE_CARD);
  // The top image layer is the one on screen; reuse its classes so transforms match exactly
  const images = card ? Array.from(card.querySelectorAll('img')) : [];
  const shown = images.reverse().find((img) => img.complete && img.naturalWidth > 0);
  if (!card || !shown) return () => {};

  const source = await loadImage(shown.currentSrc || shown.src);
  const canvas = document.createElement('canvas');
  canvas.className = shown.className;
  canvas.style.cssText = shown.style.cssText;
  canvas.style.opacity = '1';
  canvas.style.zIndex = '20';
  canvas.style.pointerEvents = 'none';
  shown.after(canvas);

  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.round(shown.clientWidth * dpr));
  canvas.height = Math.max(1, Math.round(shown.clientHeight * dpr));
  const cleanup = () => canvas.remove();

  const draw = createCardEffect(canvas, source, shown.clientWidth, shown.clientHeight, effect);
  if (!draw) return cleanup;

  await new Promise<void>((resolve) => {
    const started = performance.now();
    const frame = (now: number) => {
      const p = Math.min(Math.max(now - started, 0) / durationMs, 1);
      draw(p);
      if (p < 1) requestAnimationFrame(frame);
      else resolve();
    };
    requestAnimationFrame(frame);
  });
  return cleanup;
}

/** Sets up `effect` on `canvas` for a `boxW` x `boxH` card; the result draws one progress value. */
export function createCardEffect(
  canvas: HTMLCanvasElement,
  source: HTMLImageElement,
  boxW: number,
  boxH: number,
  effect: string
): ((progress: number) => void) | null {
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true });
  if (!gl) return null;

  const compile = (type: number, src: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'compile failed');
    return shader;
  };
  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.bindAttribLocation(program, 0, 'a_pos');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'link failed');
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  gl.uniform1i(gl.getUniformLocation(program, 'u_image'), 0);
  gl.uniform4fv(gl.getUniformLocation(program, 'u_crop'), coverCrop(source.naturalWidth, source.naturalHeight, boxW, boxH));
  const seed = Math.random() * 100;
  gl.uniform2f(gl.getUniformLocation(program, 'u_seed'), seed * 1.7, seed * 0.9 + 4.0);
  gl.uniform1i(gl.getUniformLocation(program, 'u_effect'), CARD_EFFECTS.indexOf(effect));
  const progress = gl.getUniformLocation(program, 'u_progress');
  gl.viewport(0, 0, canvas.width, canvas.height);

  return (p: number) => {
    gl.uniform1f(progress, p);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  };
}
