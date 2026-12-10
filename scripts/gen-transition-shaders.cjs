// Generates src/transitions/shaders.generated.ts from a skwd-paper checkout.
// Usage: node gen-shaders.cjs <skwd-paper dir> <output file>
const fs = require('fs');
const path = require('path');

const [, , paperDir, outFile] = process.argv;
const shaderDir = path.join(paperDir, 'crates', 'paper-shaders');
const read = (...p) => fs.readFileSync(path.join(shaderDir, ...p), 'utf8').replace(/\r\n/g, '\n');

// Rust `pub(in crate::effects) const NAME: &str = "...";` string constants
function rustStrings(file) {
  const src = read('src', 'effects', 'resources', file);
  const out = {};
  const re = /const (\w+): &str = "([\s\S]*?)";\n/g;
  let m;
  while ((m = re.exec(src))) out[m[1]] = m[2].replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  return out;
}

const consts = {
  ...rustStrings('classic.rs'),
  ...rustStrings('organic.rs'),
  ...rustStrings('cinematic.rs'),
};
const studio = (...files) => files.map((f) => read('src', 'effects', 'resources', 'studio', f)).join('\n');
consts.PHOTO_CUTOUT_FRAG = studio('common.glsl', 'photo_cutout.glsl');
consts.CROP_RELAY_FRAG = studio('common.glsl', 'crop_relay.glsl');
consts.PAPER_HEART_FRAG = studio('common.glsl', 'paper_heart.glsl');
consts.SLAT_TURN_FRAG = studio('common.glsl', 'environment.glsl', 'world.glsl', 'slat_turn.glsl');
consts.SUNLIT_ARCADE_FRAG = studio('common.glsl', 'environment.glsl', 'world.glsl', 'sunlit_arcade.glsl');

// Effect order and ids exactly as the catalog lists them, minus the drawing pass
const catalog = read('src', 'effects', 'catalog.rs');
const studioIds = {
  PHOTO_CUTOUT: 'photo-cutout',
  SLAT_TURN: 'slat-turn',
  CROP_RELAY: 'crop-relay',
  SUNLIT_ARCADE: 'sunlit-arcade',
  PAPER_HEART: 'paper-heart',
};
const effects = [];
const entry = /\(\s*("([\w-]+)"|(PHOTO_CUTOUT|SLAT_TURN|CROP_RELAY|SUNLIT_ARCADE|PAPER_HEART)),\s*(\w+)\s*\)/g;
let e;
while ((e = entry.exec(catalog))) {
  const id = e[2] || studioIds[e[3]];
  const source = consts[e[4]];
  if (!source) throw new Error(`missing shader constant ${e[4]} for ${id}`);
  effects.push([id, source]);
}

// WebGL limits that desktop GL 3.30 does not have
const MAX_THUMBS = 14; // 16 texture units minus the old and new frames
const patches = {
  // GLSL ES only allows constant expressions in global initializers
  'circle-crop': (src) =>
    src
      .replace('vec2 ratio2 = vec2(1.0, 1.0 / ratio);', 'const vec2 ratio2 = vec2(1.0, 1.0 / ratio);')
      .replace('float s = pow(2.0 * abs(u_progress - 0.5), 3.0);', '#define s (pow(2.0 * abs(u_progress - 0.5), 3.0))'),
  // The library mosaic samples up to 20 thumbnails; keep what fits in 16 units
  'mosaic-tumble': (src) =>
    src
      .split('\n')
      .filter((line) => {
        const m = line.match(/u_tex_thumb_(\d+)/);
        return !m || Number(m[1]) < MAX_THUMBS;
      })
      .join('\n'),
};
const patched = (id, src) => {
  const out = patches[id] ? patches[id](src) : src;
  if (patches[id] && out === src) throw new Error(`patch for ${id} no longer applies`);
  return out;
};

const ES_HEADER = '#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;';
const toEs = (src) => {
  if (!src.includes('#version 330 core')) throw new Error('unexpected GLSL version');
  return src.replace('#version 330 core', ES_HEADER).trim() + '\n';
};
// Sand resolution becomes a compile-time define so the renderer can pick a grain count
const sandEs = (src) =>
  toEs(src)
    .replace('const int GW = 1920;', 'const int GW = SAND_GW;')
    .replace('const int GH = 1080;', 'const int GH = SAND_GH;');

const sandRs = read('src', 'sand.rs');
const sandStyles = [...sandRs.match(/SAND_STYLES: \[&str; 9\] = \[([\s\S]*?)\];/)[1].matchAll(/"([\w-]+)"/g)].map((m) => m[1]);
const sandIds = sandRs.match(/SAND_STYLE_IDS: \[i32; 9\] = \[([^\]]*)\]/)[1].split(',').map((n) => Number(n.trim()));

const literal = (s) => '`' + s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${') + '`';

const out = `// Generated from skwd-paper (https://github.com/liixini/skwd-paper) by a conversion
// script; do not edit by hand. Shaders are ported from desktop GLSL 3.30 to GLSL ES 3.00.
//
// Copyright (c) 2025-2026 liixini. MIT License; see THIRD_PARTY_NOTICES.md.
// The Studio transitions include code derived from three.js (MIT, three.js authors).

/** Transition fragment shaders keyed by skwd-paper effect id. */
export const EFFECT_SHADERS: Record<string, string> = {
${effects.map(([id, src]) => `  ${JSON.stringify(id)}: ${literal(patched(id, toEs(src)))},`).join('\n')}
};

/** Library thumbnails the mosaic-tumble transition can sample (u_tex_thumb_0..N-1). */
export const MAX_THUMBS = ${MAX_THUMBS};

/** Sand transitions and the style id each one passes to the grain shaders. */
export const SAND_STYLES: Record<string, number> = {
${sandStyles.map((id, i) => `  ${JSON.stringify(id)}: ${sandIds[i]},`).join('\n')}
};

export const SAND_GRAIN_VERT = ${literal(sandEs(read('glsl', 'sand_grain.vert')))};

export const SAND_BASE_FRAG = ${literal(sandEs(read('glsl', 'sand_base_gl.frag')))};

export const SAND_GRAIN_FRAG = ${literal(toEs(read('glsl', 'sand_grain_gl.frag')))};
`;

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, out);
console.log(`effects: ${effects.length} (${effects.map(([id]) => id).join(', ')})`);
console.log(`sand: ${sandStyles.length} (${sandStyles.map((s, i) => `${s}=${sandIds[i]}`).join(', ')})`);
console.log(`bytes: ${out.length}`);
