// Sandy swap styles, ported from skwd-wall's shaders/sandy.wgsl (https://github.com/liixini/skwd-wall).
// Copyright (c) 2025-2026 liixini. MIT License; see THIRD_PARTY_NOTICES.md.
//
// Carousel swaps between two still images, so skwd's layered fast-swap chains, video
// previews and looping ring swirl are fixed at their idle values and their branches removed.

import { ShuffleBag } from '../lib/styleLayouts';

/** skwd-wall's swap style names and their shader style numbers. */
export const SANDY_SWAP_STYLES: Record<string, number> = {
  vortex: 1,
  hourglass: 2,
  castle: 3,
  saltation: 6,
  pour: 7,
  orbit: 8,
  burst: 10,
  weave: 11,
  bloom: 13,
  flock: 16,
  ring: 17,
};

/** skwd-wall's default motion settings (config/picker/accessors/sandy.rs). */
const DEFAULTS = {
  durationMs: 1250,
  strands: 22,
  twist: 1,
  orbit: 1,
  turbulence: 1,
  waist: 1,
  front: 0.65,
  fan: 0.6,
  ringSpin: 1,
  ringSize: 1,
  ringWave: 1,
  /** Grain edge in CSS pixels */
  grain: 3,
};

const VERT = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 u_center;
uniform vec2 u_resolution;
uniform vec2 u_hero;
uniform vec2 u_grid;
uniform float u_dir;
uniform float u_progress;
uniform float u_time;
uniform float u_seed;
uniform float u_strands;
uniform float u_twist;
uniform float u_orbit;
uniform float u_turbulence;
uniform float u_waist;
uniform float u_front;
uniform float u_fan;
uniform float u_ring_spin;
uniform float u_ring_size;
uniform float u_ring_wave;
uniform int u_style;
uniform sampler2D u_old;
uniform sampler2D u_new;

out vec4 v_col;
out vec2 v_uv;
flat out float v_tex_mix;
flat out float v_role;
flat out float v_bmix;

float hash11(float n) {
    return fract(sin(n * 12.9898) * 43758.5453);
}

vec2 quad_off(int corner) {
    vec2 off = vec2(-0.5, -0.5);
    if (corner == 1 || corner == 3) off = vec2(0.5, -0.5);
    if (corner == 2 || corner == 5) off = vec2(-0.5, 0.5);
    if (corner == 4) off = vec2(0.5, 0.5);
    return off;
}

float luma(vec3 c) {
    return dot(c, vec3(0.299, 0.587, 0.114));
}

void main() {
    int pid = gl_VertexID / 6;
    int corner = gl_VertexID % 6;
    int gwu = int(u_grid.x + 0.5);
    int ng = gwu * int(u_grid.y + 0.5);
    bool role_b = pid >= ng;
    int g = pid % max(ng, 1);
    int gx = g % max(gwu, 1);
    int gy = g / max(gwu, 1);
    vec2 uvp = (vec2(float(gx), float(gy)) + vec2(0.5)) / u_grid;
    vec2 dc = uvp - vec2(0.5);
    float seed = float(g) * 0.618034 + (role_b ? 31.7 : 0.0);
    float h = hash11(seed);
    float h2 = hash11(seed + 47.0);
    float h3 = hash11(seed + 91.0);
    vec2 home = u_center + dc * 2.0 * u_hero;
    vec2 cell = 2.0 * u_hero / u_grid;

    int style = u_style;
    float ang01 = fract(atan(dc.y, dc.x) * 0.15915494 + 1.0 + (h - 0.5) * 0.02);
    float strand_lin = clamp(uvp.y + (h - 0.5) * 0.07, 0.0, 0.999);
    float strand_base = strand_lin;
    if (style == 1 || style == 13 || style == 17) strand_base = ang01;
    float strand = floor(strand_base * max(u_strands, 2.0));
    bool odd = (int(strand) % 2) == 1;
    float pos_front = u_dir > 0.0 ? uvp.x : 1.0 - uvp.x;
    float sh = hash11(strand * 7.31 + u_seed * 53.0);
    float sh2 = hash11(strand * 3.77 + u_seed * 29.0);
    float nd = mix(
        clamp(max(abs(dc.x), abs(dc.y)) * 2.0, 0.0, 1.0),
        clamp(length(dc) * 1.4142136, 0.0, 1.0),
        0.25
    );
    float rim = pow(nd, 1.5);
    vec2 sink = u_center + (vec2(h2, h3) - 0.5) * u_hero * 0.12;
    vec2 ring_axes = vec2(u_hero.x * 0.72, u_hero.y * 0.82) * clamp(u_ring_size, 0.25, 3.0);
    float hc = hash11(float(g) * 0.618034 + 12.9);
    float ra17 = atan(dc.y, dc.x);
    float ang17 = ra17 + u_time * 1.8 * u_ring_spin * u_dir;
    float wob17 = (sin(ra17 * 3.0 + u_time * 1.7) * 0.07
        + sin(ra17 * 5.0 - u_time * 2.3 + hc * 6.2831853) * 0.05) * u_ring_wave;
    float rr17 = 1.0 + wob17 + (hc - 0.5) * 0.12;
    vec2 ring_a = u_center + vec2(cos(ang17), sin(ang17)) * ring_axes * rr17;
    vec2 ring_b = u_center + vec2(cos(ang17 - 0.9 * u_dir), sin(ang17 - 0.9 * u_dir)) * ring_axes * rr17;
    float start17 = (rim * 0.80 + h * 0.20) * 0.60;
    float raw17 = (u_progress - start17) / 0.40;
    float local17 = clamp(raw17, 0.0, 1.0);
    float gather17 = 0.30;
    float scatter17 = 0.62;
    float entry17 = ra17 + (h - 0.5) * 0.04;
    float spin17 = 6.2831853 * (0.55 + sh2 * 0.35) * u_dir;
    vec2 axes17 = ring_axes * rr17;
    vec2 ring_curve17 = home;
    float ramt17 = 0.0;
    float cell17 = 1.0;
    if (raw17 > 0.0 && raw17 < 1.0) {
        if (local17 < gather17) {
            float t17 = local17 / gather17;
            float e17 = t17 * t17 * (3.0 - 2.0 * t17);
            vec2 ringp17 = u_center + vec2(cos(entry17), sin(entry17)) * axes17;
            vec2 tangent17 = normalize(vec2(-sin(entry17) * axes17.x, cos(entry17) * axes17.y));
            vec2 waypoint17 = mix(home, ringp17, 0.55) + tangent17 * u_hero.y * 0.14 * u_dir;
            ring_curve17 = mix(mix(home, waypoint17, e17), mix(waypoint17, ringp17, e17), e17);
            ramt17 = sin(1.5707963 * e17);
            cell17 = 1.0 - smoothstep(0.03, 0.68, e17);
        } else if (local17 < scatter17) {
            float t17 = (local17 - gather17) / (scatter17 - gather17);
            float a17 = entry17 + spin17 * t17;
            float orbit_wobble17 = 1.0 + sin(t17 * 6.2831853 * (1.0 + sh * 2.0) + h * 6.2831853) * 0.05;
            ring_curve17 = u_center + vec2(cos(a17), sin(a17)) * axes17 * orbit_wobble17;
            ramt17 = 1.0;
            cell17 = 0.0;
        } else {
            float t17 = (local17 - scatter17) / (1.0 - scatter17);
            float e17 = t17 * t17 * (3.0 - 2.0 * t17);
            float exit_ang17 = entry17 + spin17;
            vec2 ringp17 = u_center + vec2(cos(exit_ang17), sin(exit_ang17)) * axes17;
            vec2 tangent17 = normalize(vec2(-sin(exit_ang17) * axes17.x, cos(exit_ang17) * axes17.y));
            vec2 waypoint17 = mix(ringp17, home, 0.45) + tangent17 * u_hero.y * 0.11 * u_dir;
            ring_curve17 = mix(mix(ringp17, waypoint17, e17), mix(waypoint17, home, e17), e17);
            ramt17 = sin(1.5707963 * (1.0 - e17));
            cell17 = smoothstep(0.70, 0.98, e17);
        }
        float activity17 = sin(3.14159265 * local17);
        ring_curve17 += vec2(
            sin(local17 * 9.0 + h * 6.2831853),
            cos(local17 * 7.0 + h2 * 6.2831853)
        ) * u_hero.y * 0.025 * activity17;
    }
    float dust17 = 1.0 - cell17;
    float grain17 = 1.15 + ramt17 * 1.25;
    float exit_x = u_dir > 0.0 ? -u_hero.x * 0.4 : u_resolution.x + u_hero.x * 0.4;
    float entry_x = u_dir > 0.0 ? u_resolution.x + u_hero.x * 0.4 : -u_hero.x * 0.4;
    vec2 neck = vec2(u_center.x + (h2 - 0.5) * u_hero.x * 0.06, u_center.y + u_hero.y);
    float hx = home.x + (h2 - 0.5) * u_hero.x * 0.25;
    float xn = (hx - u_center.x) / max(u_hero.x, 1.0);
    vec2 heap = vec2(hx, u_center.y + u_hero.y * (1.0 - exp(-xn * xn * 2.8) * (0.15 + h3 * 0.55)));
    float ground = u_center.y + u_hero.y * 0.92;
    float oa0 = h * 6.2831853;
    float osw = (2.0 + sh2 * 1.6) * u_dir;
    vec2 ring_ax = vec2(u_hero.x, u_hero.y * 0.88) * (1.15 + h3 * 0.40);
    vec2 orb_a1 = u_center + vec2(cos(oa0 + osw * 0.5), sin(oa0 + osw * 0.5)) * ring_ax;
    vec2 orb_a2 = u_center + vec2(cos(oa0 + osw), sin(oa0 + osw)) * ring_ax;
    float ob0 = h2 * 6.2831853;
    float obw = ob0 + (1.6 + sh * 1.4) * u_dir;
    vec2 ring_bx = vec2(u_hero.x, u_hero.y * 0.88) * (1.15 + h * 0.40);
    vec2 orb_b0 = u_center + vec2(cos(ob0), sin(ob0)) * ring_bx;
    vec2 orb_b1 = u_center + vec2(cos(obw), sin(obw)) * ring_bx;
    vec2 rv = dc + (vec2(h, h2) - 0.5) * 0.02;
    vec2 dcn = rv / max(length(rv), 1e-4);
    vec2 far_pt = u_center + dcn * length(u_resolution) * 0.62;
    float pa = (strand + 0.5) / max(u_strands, 2.0) * 6.2831853;
    vec2 bloom_w = u_center + vec2(cos(pa + 1.1 * u_dir), sin(pa + 1.1 * u_dir) * 0.85) * u_hero.y * 1.3;
    vec2 bloom_out = u_center + vec2(cos(pa + 2.2 * u_dir), sin(pa + 2.2 * u_dir) * 0.85) * length(u_resolution) * 0.55;
    vec2 bloom_bw = u_center + vec2(cos(pa - 1.1 * u_dir), sin(pa - 1.1 * u_dir) * 0.85) * u_hero.y * 1.3;
    vec2 bloom_b0 = u_center + vec2(cos(pa - 2.2 * u_dir), sin(pa - 2.2 * u_dir) * 0.85) * length(u_resolution) * 0.55;

    vec3 col;
    float tt;
    vec2 p0;
    vec2 p2;
    float fade;
    vec2 szf;
    float bm = 1.0;
    float extra_mid = 0.0;

    float sh3 = hash11(strand * 9.13 + u_seed * 71.0);
    float cmix = 1.0;
    if (style == 17) {
        float w17 = clamp((u_progress - 0.30) / 0.50, 0.0, 1.0);
        cmix = smoothstep(hc * 0.55, hc * 0.55 + 0.45, w17);
    }
    float solid_kill = u_progress >= 0.999 ? 0.0 : 1.0;

    if (!role_b) {
        col = textureLod(u_old, uvp, 0.0).rgb;
        float lum = luma(col);
        float ma = (1.35 + u_front) / 0.90;
        float dep = pos_front;
        vec2 fa = vec2(0.55, 0.95);
        p0 = home;
        p2 = vec2(exit_x, u_center.y + (sh - 0.5) * u_resolution.y * u_fan);
        if (style == 1) {
            dep = rim; p2 = sink; fa = vec2(0.70, 0.98);
        } else if (style == 2) {
            dep = uvp.y; p2 = neck; fa = vec2(0.72, 0.985);
        } else if (style == 3) {
            dep = uvp.y; p2 = heap; fa = vec2(0.82, 0.98);
        } else if (style == 6) {
            p2 = vec2(exit_x, ground + (sh - 0.5) * u_hero.y * 0.12);
        } else if (style == 7) {
            dep = clamp(length((uvp - vec2(0.5, 1.0)) * vec2(1.0, 0.8)) * 0.95, 0.0, 1.0);
            p2 = vec2(u_center.x + (h2 - 0.5) * u_hero.x * 0.12, u_resolution.y + u_hero.y * 0.6);
            fa = vec2(0.75, 0.98);
        } else if (style == 8) {
            dep = rim; p2 = orb_a2; fa = vec2(0.70, 0.97);
        } else if (style == 10) {
            dep = rim; p2 = far_pt; fa = vec2(0.55, 0.92);
        } else if (style == 11) {
            dep = odd ? 1.0 - pos_front : pos_front;
            p2 = vec2(odd ? entry_x : exit_x, home.y + (sh - 0.5) * u_hero.y * 0.3);
        } else if (style == 13) {
            dep = 1.0 - rim; p2 = bloom_out; fa = vec2(0.60, 0.95);
        } else if (style == 16) {
            p2 = vec2(exit_x, u_center.y + (sh - 0.5) * u_resolution.y * 0.9);
        } else if (style == 17) {
            dep = h3; p2 = ring_a; fa = vec2(0.75, 0.98);
        }
        float pw = 1.0;
        if (style == 2 || style == 3 || style == 7 || style == 10 || style == 13 || style == 17) pw = 0.55;
        tt = clamp(u_progress / pw * ma - dep * u_front - h * 0.2 - lum * 0.15, 0.0, 1.0);
        float ease0 = tt * tt * (3.0 - 2.0 * tt);
        fade = (1.0 - smoothstep(fa.x, fa.y, tt)) * solid_kill;
        szf = mix(cell * 1.15, vec2(2.0), vec2(ease0));
        col = col * (1.0 + ease0 * 0.4);
        if (style == 17) {
            fade = 0.0;
            szf = vec2(0.0);
        }
    } else {
        vec3 cb_new = textureLod(u_new, uvp, 0.0).rgb;
        vec3 cb_old = textureLod(u_old, uvp, 0.0).rgb;
        col = mix(cb_old, cb_new, cmix);
        float lum = luma(cb_old);
        float mb = (1.32 + u_front) / 0.86;
        float dep = pos_front;
        vec2 ab = vec2(0.02, 0.18);
        p0 = vec2(entry_x, u_center.y + (sh - 0.5) * u_resolution.y * u_fan);
        p2 = home;
        if (style == 1) {
            dep = rim; p0 = sink;
        } else if (style == 2) {
            dep = 1.0 - uvp.y; p0 = neck + vec2(0.0, 4.0);
        } else if (style == 3) {
            dep = 1.0 - uvp.y; p0 = heap; ab = vec2(0.03, 0.15);
        } else if (style == 6) {
            p0 = vec2(entry_x, ground + (sh2 - 0.5) * u_hero.y * 0.12);
        } else if (style == 7) {
            dep = 1.0 - uvp.y;
            p0 = vec2(u_center.x + (h3 - 0.5) * u_hero.x * 0.12, -u_hero.y * 0.6);
            ab = vec2(0.03, 0.16);
        } else if (style == 8) {
            dep = rim; p0 = orb_b0; ab = vec2(0.05, 0.25);
        } else if (style == 10) {
            dep = rim; p0 = far_pt; ab = vec2(0.03, 0.18);
        } else if (style == 11) {
            dep = odd ? 1.0 - pos_front : pos_front;
            p0 = vec2(odd ? exit_x : entry_x, home.y + (sh2 - 0.5) * u_hero.y * 0.3);
        } else if (style == 13) {
            dep = rim; p0 = bloom_b0; ab = vec2(0.03, 0.20);
        } else if (style == 16) {
            p0 = vec2(entry_x, u_center.y + (sh2 - 0.5) * u_resolution.y * 0.9);
        } else if (style == 17) {
            dep = h2; p0 = ring_b;
        }
        float pb = u_progress;
        if (style == 2 || style == 3 || style == 7 || style == 10 || style == 13 || style == 17) {
            pb = (u_progress - 0.35) / 0.55;
        }
        tt = clamp((pb - 0.04) * mb - dep * u_front - h * 0.2 - (1.0 - lum) * 0.12, 0.0, 1.0);
        if (style == 17) tt = 1.0 - ramt17;
        float ease0 = tt * tt * (3.0 - 2.0 * tt);
        fade = smoothstep(ab.x, ab.y, tt) * solid_kill;
        szf = mix(vec2(2.0), cell * 1.15, vec2(ease0));
        col = col * (1.0 + (1.0 - ease0) * 0.4);
        if (style == 17) {
            fade = solid_kill;
            szf = mix(vec2(grain17), cell * 1.15, vec2(cell17));
            extra_mid = max(extra_mid, dust17);
        }
        bm = cmix;
    }

    float ease = tt * tt * (3.0 - 2.0 * tt);
    float mid = sin(3.14159265 * ease);

    vec2 waist;
    if (style == 1) {
        vec2 rel = home - u_center;
        float rl = length(rel);
        float ra = atan(rel.y, rel.x);
        float spin = (0.5 + sh2 * 0.9) * u_dir * (0.4 + u_fan);
        waist = u_center + vec2(cos(ra + spin), sin(ra + spin)) * rl * (0.22 + sh * 0.22) * (0.45 + u_waist * 0.4)
            + (vec2(h2, h3) - 0.5) * u_hero.y * 0.05;
    } else if (style == 2) {
        float side = sign(dc.x + (h - 0.5) * 0.2);
        if (role_b) {
            waist = u_center + vec2(side * u_hero.x * (0.7 + sh * 0.5), u_hero.y * (0.45 + sh2 * 0.35));
        } else {
            waist = u_center + vec2(side * u_hero.x * (0.9 + sh * 0.5), (sh2 - 0.6) * u_hero.y * 0.5);
        }
        waist += (vec2(h2, h3) - 0.5) * u_hero.y * 0.12 * u_waist;
    } else if (style == 3) {
        float side = sign(dc.x + (h - 0.5) * 0.2);
        if (role_b) {
            waist = vec2(mix(heap.x, home.x, 0.3) + side * u_hero.x * (0.15 + sh * 0.25),
                u_center.y - u_hero.y * (0.75 + sh2 * 0.5));
        } else {
            waist = vec2(home.x + side * u_hero.x * (0.5 + sh * 0.7), home.y - u_hero.y * (0.45 + sh2 * 0.55));
        }
    } else if (style == 6) {
        waist = vec2(mix(p0.x, p2.x, 0.35 + sh2 * 0.3), ground - u_hero.y * (0.05 + sh * 0.08) * u_waist);
    } else if (style == 7) {
        if (role_b) {
            waist = vec2(u_center.x + (sh2 - 0.5) * u_hero.x * 0.15, u_resolution.y * 0.08);
        } else {
            waist = vec2(u_center.x + (sh - 0.5) * u_hero.x * 0.15, u_resolution.y * 0.94);
        }
    } else if (style == 8) {
        waist = role_b ? orb_b1 : orb_a1;
        waist += (vec2(h2, h3) - 0.5) * u_hero.y * 0.18 * u_waist;
    } else if (style == 10) {
        vec2 tang = vec2(-dcn.y, dcn.x) * (sh - 0.5) * u_hero.y * 0.9 * u_dir;
        waist = mix(p0, p2, 0.5) + tang;
    } else if (style == 11) {
        waist = vec2(mix(p0.x, p2.x, 0.3 + sh2 * 0.4), home.y + (h2 - 0.5) * u_hero.y * 0.3 * u_waist);
    } else if (style == 13) {
        waist = role_b ? bloom_bw : bloom_w;
        waist += (vec2(h2, h3) - 0.5) * u_hero.y * 0.10 * u_waist;
    } else if (style == 16) {
        waist = vec2(mix(p0.x, p2.x, 0.25 + sh2 * 0.5), u_center.y + (sh - 0.5) * u_resolution.y * 0.45);
    } else if (style == 17) {
        waist = mix(p0, p2, role_b ? 0.45 : 0.55) + (vec2(h2, h3) - 0.5) * u_hero.y * 0.25 * u_waist;
    } else {
        waist = vec2(mix(p0.x, p2.x, 0.3 + sh2 * 0.4),
            u_center.y + ((sh - 0.5) * u_hero.y * 0.3 + (h2 - 0.5) * u_hero.y * 0.05) * u_waist);
    }

    vec2 q0 = mix(p0, waist, ease);
    vec2 q1 = mix(waist, p2, ease);
    vec2 guide = mix(q0, q1, ease);
    if (style == 17 && role_b) guide = ring_curve17;

    float turb_mul = 1.0;
    float orb_mul = 1.0;
    if (style == 2) { turb_mul = 1.4; orb_mul = 1.6; }
    if (style == 3) { turb_mul = 1.3; orb_mul = 1.5; }
    if (style == 6) { turb_mul = 0.4; orb_mul = 0.3; }
    if (style == 7) { turb_mul = 1.2; orb_mul = 1.2; }
    if (style == 8) { turb_mul = 1.2; orb_mul = 1.4; }
    if (style == 10) { turb_mul = 1.2; orb_mul = 1.3; }
    if (style == 11) { turb_mul = 1.25; orb_mul = 1.25; }
    if (style == 13) { turb_mul = 1.2; orb_mul = 1.4; }
    if (style == 16) { turb_mul = 1.6; orb_mul = 0.5; }
    if (style == 17) { turb_mul = 0.7; orb_mul = 0.6; }
    guide += vec2(
        sin(ease * (4.0 + sh3 * 5.0) * 3.14159265 + h * 6.2831853 + u_time * 0.5),
        cos(ease * (3.0 + sh2 * 4.0) * 3.14159265 + h2 * 6.2831853 + u_time * 0.42)
    ) * u_hero.y * (0.05 + h3 * 0.07) * mid * u_turbulence * turb_mul;

    float orb_r = (6.0 + h2 * 22.0) * u_orbit * orb_mul * mid;
    float orb_ang = ease * 6.2831853 * (1.5 + sh3 * 1.8) * u_twist
        + uvp.x * (7.0 + sh3 * 7.0) * u_twist
        + h2 * 1.3
        + u_time * 0.6;

    vec2 style_off = vec2(0.0);
    if (style == 6) {
        style_off.y = -abs(sin(ease * 3.14159265 * (3.0 + sh3 * 3.0) + h * 3.0)) * u_hero.y * (0.10 + h3 * 0.08) * mid;
    }
    if (style == 16) {
        float lr = u_hero.y * (0.25 + sh2 * 0.25) * mid;
        float la = ease * 6.2831853 * (1.0 + sh3 * 1.2) * u_dir + h * 6.2831853;
        style_off = vec2(cos(la), sin(la)) * lr;
    }
    vec2 p = guide + vec2(cos(orb_ang), sin(orb_ang)) * orb_r + style_off;

    float tex_mix = 1.0 - smoothstep(0.03, 0.3, max(mid, extra_mid));

    vec2 off = quad_off(corner);
    vec2 q = p + off * szf;
    gl_Position = vec4(q.x / u_resolution.x * 2.0 - 1.0, 1.0 - q.y / u_resolution.y * 2.0, 0.0, 1.0);
    v_col = vec4(col, clamp(fade, 0.0, 1.0));
    v_uv = uvp + off * (vec2(1.15) / u_grid);
    v_tex_mix = tex_mix;
    v_role = role_b ? 1.0 : 0.0;
    v_bmix = bm;
}
`;

const FRAG = `#version 300 es
precision highp float;
in vec4 v_col;
in vec2 v_uv;
flat in float v_tex_mix;
flat in float v_role;
flat in float v_bmix;
uniform sampler2D u_old;
uniform sampler2D u_new;
out vec4 frag;
void main() {
    vec3 rgb = v_col.rgb;
    if (v_tex_mix > 0.003) {
        vec3 t = texture(u_old, v_uv).rgb;
        if (v_role > 0.5) {
            t = mix(t, texture(u_new, v_uv).rgb, v_bmix);
        }
        rgb = mix(rgb, t, v_tex_mix);
    }
    frag = vec4(rgb * v_col.a, v_col.a);
}
`;

const randomStyles = new ShuffleBag(Object.keys(SANDY_SWAP_STYLES));

/** Resolves the setting to a skwd style name, or null for Carousel's classic blow-away. */
export function resolveSandySwapStyle(setting: string): string | null {
  if (setting === 'random') return randomStyles.draw();
  return setting in SANDY_SWAP_STYLES ? setting : null;
}

export interface HeroRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Crops `image` like object-fit: cover into a canvas the hero's shape. */
function coverCanvas(image: HTMLImageElement, w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  const ctx = canvas.getContext('2d')!;
  const scale = Math.max(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
  const sw = canvas.width / scale;
  const sh = canvas.height / scale;
  ctx.drawImage(image, (image.naturalWidth - sw) / 2, (image.naturalHeight - sh) / 2, sw, sh, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/**
 * Sets up a swap from `oldImage` to `newImage` across the hero; the result draws one progress value.
 * `dir` is +1 when moving to the next wallpaper and -1 when moving back.
 */
export function createSandySwap(
  canvas: HTMLCanvasElement,
  oldImage: HTMLImageElement,
  newImage: HTMLImageElement,
  hero: HeroRect,
  style: string,
  dir: number
): ((progress: number, timeSeconds: number) => void) | null {
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: true, preserveDrawingBuffer: true });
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
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'link failed');
  gl.useProgram(program);

  const dpr = window.devicePixelRatio || 1;
  const texture = (unit: number, image: HTMLCanvasElement, name: string) => {
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(program, name), unit);
  };
  texture(0, coverCanvas(oldImage, hero.w * dpr, hero.h * dpr), 'u_old');
  texture(1, coverCanvas(newImage, hero.w * dpr, hero.h * dpr), 'u_new');

  const grid = [Math.max(2, Math.round(hero.w / DEFAULTS.grain)), Math.max(2, Math.round(hero.h / DEFAULTS.grain))];
  const set2 = (name: string, x: number, y: number) => gl.uniform2f(gl.getUniformLocation(program, name), x, y);
  const set1 = (name: string, v: number) => gl.uniform1f(gl.getUniformLocation(program, name), v);
  // Everything is in device pixels, the canvas's own coordinate space
  set2('u_resolution', canvas.width, canvas.height);
  set2('u_center', (hero.x + hero.w / 2) * dpr, (hero.y + hero.h / 2) * dpr);
  set2('u_hero', (hero.w / 2) * dpr, (hero.h / 2) * dpr);
  set2('u_grid', grid[0], grid[1]);
  set1('u_dir', dir >= 0 ? 1 : -1);
  set1('u_seed', Math.random());
  set1('u_strands', DEFAULTS.strands);
  set1('u_twist', DEFAULTS.twist);
  set1('u_orbit', DEFAULTS.orbit);
  set1('u_turbulence', DEFAULTS.turbulence);
  set1('u_waist', DEFAULTS.waist);
  set1('u_front', DEFAULTS.front);
  set1('u_fan', DEFAULTS.fan);
  set1('u_ring_spin', DEFAULTS.ringSpin);
  set1('u_ring_size', DEFAULTS.ringSize);
  set1('u_ring_wave', DEFAULTS.ringWave);
  gl.uniform1i(gl.getUniformLocation(program, 'u_style'), SANDY_SWAP_STYLES[style] ?? 1);
  const progress = gl.getUniformLocation(program, 'u_progress');
  const time = gl.getUniformLocation(program, 'u_time');
  const vertices = grid[0] * grid[1] * 2 * 6;
  const vao = gl.createVertexArray();

  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.enable(gl.BLEND);
  // The fragment shader outputs premultiplied colour
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  return (p: number, t: number) => {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(progress, p);
    gl.uniform1f(time, t);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, vertices);
  };
}

export const SANDY_SWAP_DURATION_MS = DEFAULTS.durationMs;
