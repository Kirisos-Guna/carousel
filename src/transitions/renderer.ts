import {
  EFFECT_SHADERS,
  MAX_THUMBS,
  SAND_BASE_FRAG,
  SAND_GRAIN_FRAG,
  SAND_GRAIN_VERT,
  SAND_STYLES,
} from './shaders.generated';

/** skwd-paper's preset lengths; the Studio scenes are choreographed and need their full time. */
export const STUDIO_DURATIONS_MS: Record<string, number> = {
  'photo-cutout': 3400,
  'slat-turn': 3400,
  'crop-relay': 3000,
  'sunlit-arcade': 3100,
  'paper-heart': 3900,
};

export const SHADER_EFFECTS = Object.keys(EFFECT_SHADERS);
export const SAND_EFFECTS = Object.keys(SAND_STYLES);
export const ALL_EFFECTS = [...SHADER_EFFECTS, ...SAND_EFFECTS];
/** Effects "random" picks from: everything except the long Studio presets. */
export const RANDOM_EFFECTS = ALL_EFFECTS.filter((id) => !(id in STUDIO_DURATIONS_MS));

// skwd-wall's saved default theme for surface, surfaceVariant, primaryContainer, secondaryContainer
const STUDIO_THEME = ['#0c1015', '#1f252c', '#b5bfcb', '#46494e'];
const STUDIO_ENVIRONMENT_SIZE = [1536, 1024];

const QUAD_VERT = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
    // skwd-paper renders with a top-left origin, as Vulkan does
    v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
    gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// skwd-paper's sand.rs splits the two grain populations by progress
const SAND_A_ONLY_BELOW = 0.37;
const SAND_B_ONLY_FROM = 0.54;

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function sandWindow(style: number, progress: number, total: number): [number, number] {
  const half = total / 2;
  if (style >= 8 || progress < SAND_A_ONLY_BELOW) return [0, half];
  if (progress >= SAND_B_ONLY_FROM) return [half, half];
  return [0, total];
}

export interface SandQuality {
  width: number;
  height: number;
}

/** Grain grid per frame; skwd-paper uses 1920x1080, which is heavy for integrated GPUs. */
export const SAND_QUALITY: SandQuality = { width: 960, height: 540 };

export class TransitionRenderer {
  private gl: WebGL2RenderingContext;
  private programs = new Map<string, WebGLProgram>();
  private quad: WebGLVertexArrayObject;
  private emptyVao: WebGLVertexArrayObject;
  private oldTex: WebGLTexture;
  private newTex: WebGLTexture;
  private envTex: WebGLTexture | null = null;
  private envLoading: Promise<void> | null = null;
  private thumbTextures: WebGLTexture[] = [];

  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: false,
      antialias: false,
      preserveDrawingBuffer: true,
    });
    if (!gl) throw new Error('WebGL2 is not available');
    this.gl = gl;

    this.quad = gl.createVertexArray()!;
    gl.bindVertexArray(this.quad);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    // Grain quads come from gl_VertexID alone
    this.emptyVao = gl.createVertexArray()!;

    this.oldTex = this.createFrameTexture();
    this.newTex = this.createFrameTexture();
  }

  private createFrameTexture(): WebGLTexture {
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    return tex;
  }

  /** The environment map packs half floats into bytes, so it ships gzipped under a .bin name
   * that no server re-encodes, and reaches the GPU untouched. */
  loadStudioEnvironment(url: string): Promise<void> {
    if (this.envLoading) return this.envLoading;
    this.envLoading = (async () => {
      const response = await fetch(url);
      const stream = response.body!.pipeThrough(new DecompressionStream('gzip'));
      const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
      const gl = this.gl;
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, STUDIO_ENVIRONMENT_SIZE[0], STUDIO_ENVIRONMENT_SIZE[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.envTex = tex;
    })();
    return this.envLoading;
  }

  private upload(tex: WebGLTexture, image: TexImageSource) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    // Row 0 is the top of the image, matching the top-left v_uv origin
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  }

  setOld(image: TexImageSource) {
    this.upload(this.oldTex, image);
  }

  /** Library thumbnails for mosaic-tumble; extra images beyond the shader's limit are ignored. */
  setThumbs(images: TexImageSource[]) {
    images.slice(0, MAX_THUMBS).forEach((image, i) => {
      this.thumbTextures[i] ??= this.createFrameTexture();
      this.upload(this.thumbTextures[i], image);
    });
    this.thumbTextures.length = Math.min(images.length, MAX_THUMBS);
  }

  setNew(image: TexImageSource) {
    this.upload(this.newTex, image);
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * dpr);
    const height = Math.round(window.innerHeight * dpr);
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
  }

  private compile(type: number, source: string, label: string): WebGLShader {
    const gl = this.gl;
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(`${label}: ${log}`);
    }
    return shader;
  }

  private program(key: string, vert: string, frag: string): WebGLProgram {
    const cached = this.programs.get(key);
    if (cached) return cached;
    const gl = this.gl;
    const program = gl.createProgram()!;
    gl.attachShader(program, this.compile(gl.VERTEX_SHADER, vert, `${key} vertex`));
    gl.attachShader(program, this.compile(gl.FRAGMENT_SHADER, frag, `${key} fragment`));
    gl.bindAttribLocation(program, 0, 'a_pos');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`${key} link: ${gl.getProgramInfoLog(program)}`);
    }
    this.programs.set(key, program);
    return program;
  }

  private sandSource(source: string): string {
    return source.replace(
      '#version 300 es',
      `#version 300 es\n#define SAND_GW ${SAND_QUALITY.width}\n#define SAND_GH ${SAND_QUALITY.height}`
    );
  }

  /** Compiles an effect ahead of time so the first frame does not stall; throws on errors. */
  prepare(effect: string) {
    if (effect in SAND_STYLES) {
      this.program('sand-base', QUAD_VERT, this.sandSource(SAND_BASE_FRAG));
      this.program('sand-grain', this.sandSource(SAND_GRAIN_VERT), this.sandSource(SAND_GRAIN_FRAG));
    } else {
      const frag = EFFECT_SHADERS[effect];
      if (!frag) throw new Error(`Unknown transition '${effect}'`);
      this.program(effect, QUAD_VERT, frag);
    }
  }

  private bindCommon(program: WebGLProgram, progress: number) {
    const gl = this.gl;
    gl.useProgram(program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.oldTex);
    gl.uniform1i(gl.getUniformLocation(program, 'u_tex_old'), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.newTex);
    gl.uniform1i(gl.getUniformLocation(program, 'u_tex_new'), 1);
    gl.uniform1f(gl.getUniformLocation(program, 'u_progress'), progress);
    gl.uniform2f(gl.getUniformLocation(program, 'u_res'), this.canvas.width, this.canvas.height);
  }

  /** Draws `effect` at `progress` (0 shows the old frame, 1 the new one). */
  draw(effect: string, progress: number) {
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.BLEND);

    const style = SAND_STYLES[effect];
    if (style !== undefined) {
      this.drawSand(style, progress);
      return;
    }

    this.prepare(effect);
    const program = this.programs.get(effect)!;
    this.bindCommon(program, progress);
    const thumbCount = gl.getUniformLocation(program, 'u_thumb_count');
    if (thumbCount) {
      // Units 0 and 1 hold the frames; thumbnails fill the rest
      this.thumbTextures.forEach((tex, i) => {
        gl.activeTexture(gl.TEXTURE2 + i);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1i(gl.getUniformLocation(program, `u_tex_thumb_${i}`), 2 + i);
      });
      gl.uniform1i(thumbCount, this.thumbTextures.length);
    }
    if (this.envTex) {
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.envTex);
      gl.uniform1i(gl.getUniformLocation(program, 'u_studio_environment'), 2);
    }
    const roles = ['u_studio_surface', 'u_studio_surface_variant', 'u_studio_primary_container', 'u_studio_secondary_container'];
    roles.forEach((role, i) => gl.uniform3fv(gl.getUniformLocation(program, role), hexToRgb(STUDIO_THEME[i])));
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.bindVertexArray(null);
  }

  private drawSand(style: number, progress: number) {
    const gl = this.gl;
    this.prepare(SAND_EFFECTS[0]);

    const base = this.programs.get('sand-base')!;
    this.bindCommon(base, progress);
    gl.uniform1i(gl.getUniformLocation(base, 'u_style'), style);
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    const grain = this.programs.get('sand-grain')!;
    this.bindCommon(grain, progress);
    gl.uniform1i(gl.getUniformLocation(grain, 'u_style'), style);
    const total = SAND_QUALITY.width * SAND_QUALITY.height * 2;
    const [first, count] = sandWindow(style, progress, total);
    gl.uniform1i(gl.getUniformLocation(grain, 'u_pid_base'), first);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, count * 6);
    gl.bindVertexArray(null);
    gl.disable(gl.BLEND);
  }

  /** Makes the whole window see-through, so it can appear and vanish invisibly. */
  clear() {
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }
}
