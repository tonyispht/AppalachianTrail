// Skin and eyes from photographs. The pictures hold skin as a ratio to its own average tone, so any tone can be laid under them:
// a light and a dark set, three ages each, blended between. Stubble, lips, freckles, tattoos and make-up go on top.
import * as THREE from 'three';
import { atmo } from '../sky.js';
import { picture, texture, skinFiles } from './wardrobe.js';
import { detail, paint, canvasTex } from './paint.js';
import { hairColor, overlayPainter } from './wear.js';

const lin = (rgb) => new THREE.Color().setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, THREE.SRGBColorSpace);
// everything photo skin needs, or null while a picture is still on its way (the painted skin is used instead)
export function skinPictures(look, div = 1) {
  const f = skinFiles(look), t = { a: texture(f.a, div), b: texture(f.b, div), mask: texture('skin-mask.webp', Math.max(1, div >> 1)), lips: texture('skin-lips.webp', Math.max(1, div >> 1)), relief: texture('skin-n.webp', Math.max(1, div >> 1)) };
  if (Object.values(t).some((x) => !x)) { for (const k of [f.a, f.b, 'skin-mask.webp', 'skin-lips.webp', 'skin-n.webp']) picture(k); return null; }
  return { ...t, mix: f.mix, k: f.k };
}
// even the palest skin gives back little more than half the light
function skinTone(hex) { const c = new THREE.Color(hex), l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; return c.multiplyScalar(l > 0.36 ? (0.36 + (l - 0.36) * 0.55) / l : 1); }
const CLEAR = new THREE.DataTexture(new Uint8Array(4), 1, 1); CLEAR.userData.shared = true; CLEAR.needsUpdate = true;      // nothing drawn on
let grain = null;
function grainMap() { if (!grain) { grain = detail('skin'); grain.repeat.set(70, 70); } return grain; }

// o: { scalp, stubble (0..1 of the hair showing on the skin), res (overlay picture size) }
export function photoSkin(look, M, pics, o) {
  const age = look.age ?? 30, fem = look.sex === 'f', hairC = lin(hairColor(look)), painter = overlayPainter(look, M);
  const over = painter ? canvasTex(paint(o.res, painter, { alpha: true })) : null; if (over) { over.premultiplyAlpha = true; over.needsUpdate = true; }
  const U = {
    tSkA: { value: pics.a }, tSkB: { value: pics.b }, tSkM: { value: pics.mask }, tSkL: { value: pics.lips }, tSkR: { value: pics.relief },
    uSkMix: { value: pics.mix }, uSkK: { value: 1 / pics.k }, uTone: { value: skinTone(look.skin || '#c69072') }, uHairC: { value: hairC.clone().multiplyScalar(0.7) },
    uScalp: { value: o.scalp || 0 }, uStub: { value: o.stubble || 0 }, uFreck: { value: look.freckles || 0 }, uRelief: { value: Math.max(0, (look.muscle ?? 0.5) * 1.15 - 0.1) * (age < 16 ? 0.15 : 1) * (1 - Math.max(0, (look.size ?? 0.5) - 0.5)) },
    uLipC: { value: new THREE.Color(look.lips || '#000000') }, uLipK: { value: look.lips ? 0.8 : 0 }, uLipD: { value: fem ? 1 : 0.62 }, uThin: { value: 0 }, uLines: { value: look.lines || 0 }, uFine: { value: o.fine ? 1 : 0 }, uBlink: o.blink || { value: 0 }
  };
  { const t = U.uTone.value; U.uThin.value = Math.min(1, 0.25 + (t.r * 0.3 + t.g * 0.59 + t.b * 0.11) * 2); }      // light shines less through dark skin
  U.tSkO = { value: over || CLEAR };
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.55, normalMap: grainMap(), normalScale: new THREE.Vector2(0.3, 0.3), sheen: 0.2, sheenRoughness: 0.6, sheenColor: new THREE.Color(0.5, 0.22, 0.16), specularIntensity: 0.3 });
  m.userData.own = over ? [over] : [];
  return atmo(m, 'person-photoskin', (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute float aHide; attribute vec3 aLid; uniform float uBlink;\nvarying float vHide; varying vec3 vBP; varying vec2 vUB;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHide = aHide; vBP = position; vUB = uv; transformed += aLid*uBlink;');
    sh.fragmentShader = `varying float vHide; varying vec3 vBP; varying vec2 vUB;
      uniform sampler2D tSkA, tSkB, tSkM, tSkL, tSkR, tSkO; uniform float uSkMix, uSkK, uScalp, uStub, uFreck, uRelief, uLipK, uLipD, uThin, uLines, uFine; uniform vec3 uTone, uHairC, uLipC; float skWet;
      float sk3(vec3 p){ float z = floor(p.z), f = p.z - z; return mix(cs_n(p.xy + z*vec2(37.0,17.0)), cs_n(p.xy + (z+1.0)*vec2(37.0,17.0)), f); }
      // pores and fine skin lines, seen only from close by
      float pores(vec2 u){ vec2 p = u*610.0; return cs_n(p)*0.6 + cs_n(p*2.3+7.0)*0.4 + cs_n(u*vec2(210.0,330.0)+3.0)*0.5; }
      // forehead furrows and crow's feet, laid out on the face part of the skin picture
      float crease(vec2 uv){ vec2 p = vec2((0.483-uv.y)/0.075, (uv.x-0.859)/0.075); float s = 0.0, x = abs(p.x); if (x > 1.7 || p.y > 0.6 || p.y < -1.7) return 0.0;
        for (int i=0;i<3;i++){ float k = float(i), y = -0.8-0.155*k+0.055*cos(p.x*2.1+k*1.7)+0.07*(cs_n(vec2(p.x*2.3+k*9.0,k))-0.5)-0.05*x; float a = smoothstep(1.02-0.1*k, 0.55-0.08*k, x)*mix(0.35, 1.0, smoothstep(0.25, 0.6, cs_n(vec2(p.x*2.6+k*5.0, 3.0+k)))); s += 1.35*a*exp(-(p.y-y)*(p.y-y)/(0.02*0.02)); }
        vec2 q = vec2(x-1.0, p.y+0.42); for (int i=0;i<3;i++){ float k = float(i)-1.0, y = k*(0.07+q.x*0.42)+0.02*sin(q.x*9.0+k); s += 0.75*exp(-(q.y-y)*(q.y-y)/(0.018*0.018))*smoothstep(0.0, 0.08, q.x)*smoothstep(0.42, 0.12, q.x); } return s; }
      ` + sh.fragmentShader
      .replace('void main() {', 'void main() {\n if (vHide > 0.995) discard;')
      .replace('#include <map_fragment>', `{
        vec3 r = mix(texture2D(tSkA, vUB).rgb, texture2D(tSkB, vUB).rgb, uSkMix)*uSkK, mk = texture2D(tSkM, vUB).rgb; float lp = texture2D(tSkL, vUB).r;
        float rl = dot(r, vec3(0.3,0.59,0.11)); r = mix(r, vec3(rl), 0.28 + lp*0.25*(1.0-uLipD));
        vec3 c = uTone*r; { float hl = dot(c, vec3(0.3,0.59,0.11)); c *= 1.0/(1.0 + max(0.0, hl-0.5)*0.9); }
        { float edge = clamp(texture2D(tSkM, vUB, 5.0).r*uScalp*1.5, 0.0, 0.55); c = mix(c, c*mix(vec3(0.45), uHairC*1.5, 0.35), edge); }      // the shade of the hair along the hairline
        float b1 = sk3(vBP*38.0), b2 = sk3(vBP*95.0+5.0); c *= vec3(1.0+0.05*(b1-0.5), 1.0-0.08*(b1-0.5), 1.0-0.10*(b1-0.5))*(0.97+0.06*b2);
        if (uLines > 0.0) c *= 1.0 - min(0.5, crease(vUB)*0.42*uLines);
        if (uFreck > 0.0) { vec3 q = vBP*210.0, qi = floor(q), qf = fract(q)-0.5; float h = fract(sin(dot(qi, vec3(127.1,311.7,74.7)))*43758.5453), h2 = fract(h*57.31); float on = step(1.0-uFreck*0.32, h)*smoothstep(0.42, 0.12, length(qf - (h2-0.5)*0.4)*(0.8+h2)); on *= 0.35+0.65*sk3(vBP*16.0); c = mix(c, c*vec3(0.66,0.46,0.34), on*0.75); }
        c = mix(c, uHairC*(0.6+0.8*b2), clamp(mk.r*uScalp, 0.0, 0.94)); c = mix(c, uHairC*(0.5+0.7*b2), clamp(mk.g*uStub, 0.0, 0.85));
        c = mix(c, uLipC*(0.35+0.65*rl), clamp(lp*uLipK, 0.0, 1.0)); skWet = lp;
        vec4 ov = texture2D(tSkO, vUB); c = c*(1.0-ov.a) + ov.rgb;
        diffuseColor.rgb *= c; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.4, skWet*0.7);')
      .replace('#include <normal_fragment_maps>', `{ vec3 mn = texture2D(normalMap, vNormalMapUv).xyz*2.0-1.0; mn.xy *= normalScale; vec3 rn = texture2D(tSkR, vUB).xyz*2.0-1.0; mn.xy += rn.xy*uRelief; if (uFine > 0.5) { float nr = 1.0 - smoothstep(0.9, 2.6, distance(vW, cameraPosition)); if (nr > 0.01) { vec2 e = vec2(1.0/2600.0, 0.0); float p0 = pores(vUB); mn.xy += vec2(p0-pores(vUB+e.xy), p0-pores(vUB+e.yx))*0.55*nr; } } if (uLines > 0.0) { vec2 e = vec2(1.0/1500.0, 0.0); mn.xy -= vec2(crease(vUB+e.xy)-crease(vUB-e.xy), crease(vUB+e.yx)-crease(vUB-e.yx))*0.75*uLines; } normal = normalize(tbn*mn); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        { float nl = dot(normal, directLight.direction); reflectedLight.directDiffuse += directLight.color*diffuseColor.rgb*vec3(0.34,0.09,0.045)*uThin*smoothstep(-0.38,0.08,nl)*(1.0-smoothstep(0.1,0.6,nl))*0.55; }     // light bleeding round into the shadow side
        #endif
        { float wrapL = clamp(dot(normal, normalize(vec3(0.3,0.8,0.4))) * 0.5 + 0.5, 0.0, 1.0); reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.10, 0.035, 0.02) * uThin * wrapL; }`);
  });
}

/* ---------- eyes: one grey photo iris, coloured ---------- */
const eyeCache = new Map();
export function eyePicture(hex) {
  if (eyeCache.has(hex)) return eyeCache.get(hex);
  const src = texture('eye.webp'); if (!src) { picture('eye.webp'); return null; }
  const R = 256, c = document.createElement('canvas'); c.width = c.height = R; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src.image, 0, 0, R, R);
  const im = g.getImageData(0, 0, R, R), d = im.data, col = new THREE.Color(hex), t = [col.r, col.g, col.b].map((v) => Math.pow(v, 1 / 2.2) * 255), lum = (t[0] * 0.3 + t[1] * 0.59 + t[2] * 0.11) / 255;
  for (const [cx, cy] of [[0.7065, 0.297], [0.2935, 0.7015]]) for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) {
    const r = Math.hypot((x + 0.5) / R - cx, (y + 0.5) / R - cy) / 0.1145; if (r > 1.12) continue;
    const k = (y * R + x) * 4, v = (d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11) / 150, w = Math.min(1, Math.max(0, (1.12 - r) / 0.16)), e = 1 - 0.35 * Math.max(0, (r - 0.72) / 0.28), warm = Math.max(0, 1 - Math.abs(r - 0.42) / 0.2) * 0.25;
    const f = v * e * (0.62 + 0.55 * (1 - lum)); for (let i = 0; i < 3; i++) d[k + i] += (Math.min(255, t[i] * f * (1 + warm * [0.9, 0.45, 0][i])) - d[k + i]) * w;
  }
  g.putImageData(im, 0, 0); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.userData.shared = true; eyeCache.set(hex, tex); return tex;
}
