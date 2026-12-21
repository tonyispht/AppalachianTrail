import { zoneAt, zoneFade } from './places.js';
// Terrain (three levels of detail), streamed vegetation and distant tree impostors.
import * as THREE from 'three';
import * as D from './data.js';
import { atmo, ATM } from './sky.js';
import { biomeAt, isBald, rockiness } from './biome.js';
import { sectionAt } from './sections.js';
import { makeSpecies } from './plants.js';
import { PHOTO2 } from './textures.js';
import { rng, hash2, noise2, clamp, lerp, smooth } from './util.js';

const CH = 24, VN0 = 17, HALF_B = 1200, CELL_B = 12;
export const QUALITY = {
  low: { r: 62, ground: 26, density: 0.6, imp: 0.45, shadow: 1024, pr: 0.85, msaa: 0 },
  med: { r: 84, ground: 40, density: 0.85, imp: 0.8, shadow: 2048, pr: 1.15, msaa: 4 },
  high: { r: 108, ground: 56, density: 1, imp: 1, shadow: 2048, pr: 1.7, msaa: 4 },
  // Ultra: for flagship phones and gaming PCs. Wider and denser woods (pack < 1 packs the scatter grids tighter), finer terrain mesh (vn),
  // 4K sun shadows over a wider box, volumetric fog and light shafts, sharper AO and soft focus (see post.js), sun flare, richer leaf light.
  ultra: { r: 132, ground: 84, density: 1.3, imp: 1.3, shadow: 4096, pr: 2.2, msaa: 4, ultra: true, vn: 25, pack: 0.86, shadowExt: 42 }
};

/* ---------- where is the trail? ---------- */
const HS = 24;
let hash = new Map(), pts = [], win = { a: 0, b: 0, frame: -1 };
const key = (i, j) => i * 100003 + j;
export function buildPathIndex(s) {
  const a = Math.max(0, s - 3200), b = Math.min(D.TOTAL_M, s + 3200);
  hash = new Map(); pts = []; win = { a, b, frame: D.frame.id, s };
  const p = {};
  for (let u = a; u <= b + 3; u += 4) {
    D.pathPos(Math.min(u, D.TOTAL_M), p);
    const k = pts.length;
    pts.push({ x: p.x, y: p.y, z: p.z, s: u });
    const h = key(Math.floor(p.x / HS), Math.floor(p.z / HS));
    let l = hash.get(h); if (!l) hash.set(h, l = []); l.push(k);
  }
}
export function needsPathIndex(s) { return win.frame !== D.frame.id || Math.abs(s - win.s) > 900; }
const near = { d: 0, side: 0, y: 0, s: 0, x: 0, z: 0 };
export function nearest(x, z, R) {
  const i = Math.floor(x / HS), j = Math.floor(z / HS), n = Math.ceil(R / HS);
  let best = R * R, bk = -1;
  for (let ring = 0; ring <= n; ring++) {
    if (bk >= 0 && (ring - 1) * HS * (ring - 1) * HS > best) break;
    for (let a = -ring; a <= ring; a++) for (let b = -ring; b <= ring; b++) {
      if (Math.max(Math.abs(a), Math.abs(b)) !== ring) continue;
      const l = hash.get(key(i + a, j + b)); if (!l) continue;
      for (const k of l) { const p = pts[k], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; bk = k; } }
    }
  }
  if (bk < 0) return null;
  let found = false;
  for (const k of [bk - 1, bk]) {
    const p = pts[k], q = pts[k + 1]; if (!p || !q) continue;
    const dx = q.x - p.x, dz = q.z - p.z, L = dx * dx + dz * dz || 1;
    const t = clamp(((x - p.x) * dx + (z - p.z) * dz) / L, 0, 1);
    const cx = p.x + dx * t, cz = p.z + dz * t, d = Math.hypot(x - cx, z - cz);
    if (!found || d < near.d) {
      found = true; near.d = d; near.side = (dx * (z - cz) - dz * (x - cx)) > 0 ? 1 : -1;   // +1 = right of travel
      near.y = lerp(p.y, q.y, t); near.s = lerp(p.s, q.s, t); near.x = cx; near.z = cz;
    }
  }
  return found ? near : null;
}

/* ---------- ground height ---------- */
let meshing = false;                                 // true while terrain meshes are built: solid structures (Fontana Dam) keep the drawn ground well under their deck
export const farBed = { fn: null };                  // lowers the distant terrain under big lakes (src/fontana.js)
export const pads = [];                              // flattened shelter sites {x,z,y,r}
const demXZ = (x, z) => D.demNear(D.latOf(z), D.lonOf(x));
export function groundH(x, z, info) {
  let h = demXZ(x, z);
  const n = nearest(x, z, 160);
  let d = 999, side = 0;
  if (n) {
    d = n.d; side = n.side;
    const corr = n.y - demXZ(n.x, n.z);
    h += corr * (1 - smooth(10, 150, d));
    const rough = (noise2(x * 0.16, z * 0.16) - 0.5) * 1.5 + (noise2(x * 0.55, z * 0.55) - 0.5) * 0.35;
    h += rough * smooth(1.3, 8, d);
    h += Math.min(Math.max(d - 0.9, 0), 2.5) * 0.16 * noise2(x * 0.07, z * 0.07);      // sunken tread
    h = lerp(n.y + (noise2(x * 1.3, z * 1.3) - 0.5) * 0.07, h, smooth(0.6, 3.2, d));
    h -= 0.09 * (1 - smooth(0.35, 0.95, d));
  } else {
    h += (noise2(x * 0.02, z * 0.02) - 0.5) * 6;
  }
  for (const p of pads) {
    if (p.shape) { h = (meshing && p.under ? p.under : p.shape)(x, z, h); continue; }   // creek beds sink the ground to the water
    if (p.carve) { h -= p.carve(x, z); continue; }   // cliffs cut below a viewpoint
    if (p.clear) continue;                      // cleared of plants only
    const q = Math.hypot(x - p.x, z - p.z);
    if (q < p.r + 7) h = lerp(p.y, h, smooth(p.r, p.r + 7, q));
  }
  if (info) { info.d = d; info.side = side; info.s = n ? n.s : -1; info.y = n ? n.y : h; }
  return h;
}

/* ---------- materials ---------- */
const uHole = { value: new THREE.Vector4() };
export const uHoleB = { value: new THREE.Vector4() };
export function makeMaterials(T) {
  const wind = (sh, amt) => {
    // a prevailing wind with gust fronts that sweep across the forest: whole bands of trees lean together, then ease back
    sh.vertexShader = 'uniform float uTime, uWind; uniform vec2 uWindDir; varying vec3 vRest;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      // the leaf's position before the wind moves it: the seasonal leaf-fall and snow patterns hash this, so they stay put while the foliage sways
      vRest = (modelMatrix*vec4(position,1.0)).xyz;
      #ifdef USE_INSTANCING
        vRest = (modelMatrix*(instanceMatrix*vec4(position,1.0))).xyz;
      #endif
      vec3 ip = vec3(0.0);
      #ifdef USE_INSTANCING
        ip = instanceMatrix[3].xyz;
      #endif
      vec3 ipw = (modelMatrix*vec4(ip,1.0)).xyz;
      float sway = clamp(length(position.xz)*0.3+position.y*0.07, 0.0, 1.3);
      float ph = uTime*1.25 + ipw.x*0.31 + ipw.z*0.23 + position.x*0.8 + position.z*0.7;
      float gp = dot(ipw.xz, uWindDir)*0.035 - uTime*(0.8 + uWind*1.3);
      float gust = pow(max(0.5 + 0.5*sin(gp) * (0.65 + 0.35*sin(gp*0.41 + ipw.x*0.004)), 0.0), 1.6);
      float W = (0.55 + 1.0*uWind) * (0.5 + 1.1*gust);
      vec2 wd = uWindDir, wn = vec2(-wd.y, wd.x);
      float lean = (gust*0.6 + uWind*0.4) * sway;
      transformed.xz += wd * (sin(ph)*0.55 + 0.45 + lean*1.4) * ${amt.toFixed(3)} * sway * W;
      transformed.xz += wn * cos(ph*1.3) * ${(amt * 0.5).toFixed(3)} * sway * W;
      transformed.y += sin(ph*1.7) * ${(amt * 0.45).toFixed(3)} * sway * W;`);
  };
  const leaf = (map, amt, glow = 1, season = '', fade = season === 'ground') => atmo(new THREE.MeshStandardMaterial({
    map, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.42, roughness: 0.78, metalness: 0, alphaToCoverage: true
  }), 'leaf' + amt + glow + season + (fade ? 'f' : ''), (sh) => {
    wind(sh, amt);
    if (fade) {             // ground cover thins out smoothly with distance, rather than a whole block of it blinking off
      sh.uniforms.uGndR = uGndR;
      sh.vertexShader = 'uniform float uGndR;\n' + sh.vertexShader.replace('#include <project_vertex>', 'transformed *= 1.0 - smoothstep(uGndR - 12.0, uGndR, distance(vRest.xz, cameraPosition.xz));\n#include <project_vertex>');
    }
    sh.fragmentShader = 'varying vec3 vRest;\n' + sh.fragmentShader
      .replace('#include <alphatest_fragment>', `
        { vec2 tc = vMapUv*vec2(textureSize(map,0)); vec2 dx=dFdx(tc), dy=dFdy(tc);
          diffuseColor.a *= 1.0 + max(0.0, 0.5*log2(max(dot(dx,dx),dot(dy,dy))))*0.3; }
        #include <alphatest_fragment>`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal *= faceDirection;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float l = dot(diffuseColor.rgb, vec3(0.3,0.59,0.11));
          float v = sin(vRest.x*0.37)*sin(vRest.z*0.41+vRest.y*0.23);
          diffuseColor.rgb = mix(vec3(l), diffuseColor.rgb, 0.84) * vec3(1.03+0.13*v, 1.0, 0.86-0.07*v);
          ${season === 'laurel' ? `if (uBloom < 0.5 && diffuseColor.r > diffuseColor.g*0.93) diffuseColor.rgb = l*vec3(0.32,0.55,0.2);` : ''}
          ${season === 'broad' || season === 'keep' ? `float h = fract(sin(dot(floor(vRest.xz*0.34), vec2(41.3,289.1)))*43758.5);
          vec3 fallC = h < 0.3 ? vec3(2.9,0.55,0.25) : h < 0.55 ? vec3(2.7,1.35,0.2) : h < 0.8 ? vec3(2.3,1.9,0.3) : vec3(1.3,0.8,0.45);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l)*fallC, uFall*(h < 0.92 ? 0.95 : 0.2));
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.25,1.35,0.8), uFresh);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l)*vec3(1.35,0.85,0.45), uBare);
          vec3 bn = floor(vRest*1.6);
          if (uBare > 0.01 && fract(sin(dot(bn, vec3(12.99,78.23,37.71)))*43758.5) < uBare*${season === 'keep' ? '0.75' : '1.001'}) discard;` : ''}
          ${season === 'ground' ? `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l)*vec3(0.95,0.85,0.42), max(uBare*0.85, uFall*0.55));
          if (uBare > 0.01 && fract(sin(dot(floor(vRest.xz*1.4), vec2(39.34,11.13)))*43758.5) < uBare*0.6) discard;
          if (uSnow > 0.01 && fract(sin(dot(floor(vRest.xz*3.0), vec2(12.99,78.23)))*43758.5) < uSnow*0.85) discard;` : ''}
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6,0.66,0.74), uSnow*0.45*smoothstep(0.1,0.6,sin(vRest.x*3.1+vRest.y*5.0)*sin(vRest.z*2.7)+0.4)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 sv = normalize((viewMatrix*vec4(uSunDir,0.0)).xyz);
          float back = pow(max(dot(-normalize(vViewPosition), sv),0.0),3.0);
          totalEmissiveRadiance += diffuseColor.rgb*uSunCol*(1.0-uNight)*(0.04+back*0.6*(1.0+0.4*uUltra))*${glow.toFixed(2)};
          // Ultra: sun through a leaf comes out warmer and greener (subsurface glow), with a soft fill from the bright sky
          totalEmissiveRadiance += uUltra*diffuseColor.rgb*vec3(0.5,0.85,0.12)*uSunCol*(1.0-uNight)*back*0.34*${glow.toFixed(2)};
          totalEmissiveRadiance += uUltra*diffuseColor.rgb*uHorizon*0.035*(1.0-uNight); }`);
  });
  const solid = (t, rough, ns, extra) => atmo(new THREE.MeshStandardMaterial({
    map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(ns, ns), roughness: rough, vertexColors: true
  }), 'solid' + (extra || ''), extra === 'moss' ? (sh) => {
    sh.uniforms.tMoss = { value: T.moss.map };
    sh.fragmentShader = 'uniform sampler2D tMoss;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { float up = smoothstep(0.05,0.6, normalize((vec4(vNormal,0.0)*viewMatrix).xyz).y + (texture2D(map, vW.xz*0.9).g-0.3));
        diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(tMoss, vW.xz*0.8+vW.y).rgb*1.25, up); }`);
  } : undefined);
  const M = {
    oak: leaf(T.oak, 0.05, 1, 'broad'), beech: leaf(T.beech, 0.06, 1.4, 'broad'), beechKeep: leaf(T.beech, 0.06, 1.4, 'keep'), evfern: leaf(T.fern, 0.04, 0.35, '', true), rhodo: leaf(T.rhodo, 0.035, 0.7), laurel: leaf(T.laurel, 0.035, 0.7, 'laurel'),
    azalea: leaf(T.azalea, 0.035, 0.9, 'broad'), needle: leaf(T.needle, 0.03, 0.5), fern: leaf(T.fern, 0.05, 0.45, 'ground'), grass: leaf(T.grass, 0.07, 1, 'ground'),
    herb: leaf(T.herb, 0.05, 1, 'ground'), drygrass: leaf(T.drygrass, 0.09, 1.2, '', true), meadow: leaf(T.meadow, 0.09, 1.2, '', true), pinklaurel: leaf(T.pinklaurel, 0.03, 0.9), twig: leaf(T.twig, 0.012, 0.1),
    bark: solid(T.bark, 0.92, 1.2), barkPale: solid(T.barkPale, 0.85, 1.0), barkFir: solid(T.amb ? T.barkFir : T.bark, 0.95, 1.5, ''),
    rock: solid(T.rock, 0.82, 1.1), mossrock: solid(T.rock2, 0.88, 1.1, 'moss'), mosslog: solid(T.bark, 0.9, 1.2, 'moss'),
    plank: solid(T.plank, 0.8, 1.0, ''), stonewall: solid(T.stonewall, 0.9, 1), metal: solid(T.metal, 0.5, 1),
    shingle: solid(T.shingle, 0.85, 1), barkBirch: solid(T.barkBirch, 0.8, 1),
    blaze: atmo(new THREE.MeshStandardMaterial({ color: 0xf4f2ea, roughness: 0.6, emissive: 0x34332f }), 'blaze')
  };
  // terrain: blends litter, moss, dirt and rock in the shader
  M.ground = atmo(new THREE.MeshStandardMaterial({ roughness: 0.93, vertexColors: true, map: T.litter.map }), 'ground', (sh) => {
    Object.assign(sh.uniforms, { tMoss: { value: T.moss.map }, tSoil: { value: T.soil.map }, tDirt: { value: T.dirt.map }, tRock: { value: T.rock.map }, tLit2: { value: T.lit2.map }, tSnow: { value: T.snow.map }, uPhoto: PHOTO2.on,
      nLit: { value: T.litter.normal }, nDirt: { value: T.dirt.normal }, nRock: { value: T.rock.normal } });
    sh.vertexShader = 'attribute float aTrail; attribute vec3 aMix; attribute vec4 aFx; varying float vTrail; varying vec3 vMix; varying vec4 vFx;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vTrail=aTrail; vMix=aMix; vFx=aFx;');
    sh.uniforms.uOpen = uOpen;
    sh.fragmentShader = `uniform float uOpen; vec3 pudN = vec3(0.0,1.0,0.0); uniform sampler2D tSoil,tMoss,tDirt,tRock,nLit,nDirt,nRock,tLit2,tSnow; uniform float uPhoto; varying float vTrail; varying vec3 vMix; varying vec4 vFx;
      float gh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.55); }
      float gn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y); }
      float joint(vec2 p){ vec2 i=floor(p),f=fract(p); float a=8.,b=8.;      // distance to the nearest cell edge: rock joints
        for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 c=vec2(x,y); float d=length(c+vec2(gh(i+c),gh(i+c+17.3))-f); if(d<a){b=a;a=d;} else if(d<b) b=d; }
        return b-a; }
    ` + sh.fragmentShader
      .replace('#include <map_fragment>', `
        vec2 w = vW.xz;
        float nz = gn(w*0.35)*0.65 + gn(w*1.9)*0.35;
        vec3 lit = texture2D(map, w*0.5).rgb, moss = texture2D(tMoss, w*0.55).rgb;
        lit = mix(lit, texture2D(map, vec2(w.y, -w.x)*0.37 + 0.31).rgb, smoothstep(0.35,0.65, gn(w*0.55+21.0)));   // hides the repeat
        lit *= 0.82 + 0.36*gn(w*0.19+2.0);
        // a second kind of fallen leaf in broad drifts, so the floor changes character as you walk
        lit = mix(lit, texture2D(tLit2, w*0.43 + 7.0).rgb*0.95, uPhoto*smoothstep(0.56,0.76, gn(w*0.09+31.0))*0.55);
        vec3 wn = abs(normalize((vec4(vNormal,0.0)*viewMatrix).xyz));
        float steep = smoothstep(0.86, 0.66, wn.y);
        if (steep > 0.0) lit = mix(lit, texture2D(map, (wn.x > wn.z ? vec2(w.y, vW.y) : vec2(w.x, vW.y))*0.5).rgb*(0.82+0.36*gn(w*0.19+2.0)), steep);
        vec3 soil = texture2D(tSoil, w*0.3).rgb;
        lit = mix(lit, soil*0.7, smoothstep(0.62,0.85, gn(w*0.23+4.0))*0.7);
        float wm = smoothstep(0.42,0.68, vMix.x + (nz-0.5)*1.1) * (1.0 - 0.55*smoothstep(0.3,0.7, gn(w*3.7+8.0)));
        float wr = smoothstep(0.4,0.6, vMix.y + (gn(w*0.8)-0.5)*0.8);
        float wg = vMix.z;
        vec3 g = mix(lit, mix(moss*0.85, soil, 0.45*gn(w*0.9)), wm);
        g = mix(g, mix(soil*1.25, moss*vec3(1.15,1.0,0.8), 0.4)*(0.75+0.5*gn(w*3.0)), wg);
        g = mix(g, texture2D(tRock, w*0.3).rgb*0.95, wr);
        float tw = 0.56 + (gn(w*1.3)-0.5)*0.6 + (gn(w*5.0)-0.5)*0.42 + (gn(w*13.0)-0.5)*0.22;
        float trail = 1.0 - smoothstep(tw-0.13, tw+0.13, abs(vTrail));
        vec3 dirt = texture2D(tDirt, w*0.5).rgb*(0.8+0.4*gn(w*0.23));
        // leaves drifted over the edges of the tread and lying here and there down the middle
        float strew = smoothstep(0.56,0.7, gn(w*2.3+3.0)*0.62 + gn(w*7.0)*0.38 + smoothstep(0.15, tw, abs(vTrail))*0.2 - 0.06);
        dirt = mix(dirt, lit*1.05, strew*0.9);
        dirt = mix(dirt, soil*vec3(0.75,0.6,0.5), smoothstep(0.4,0.75,gn(w*0.7+11.0))*0.8);
        dirt = mix(dirt, texture2D(tRock, w*0.45).rgb*0.9, wr*0.8);
        // golden meadow with a mown grass path
        float sz = abs(vFx.z), gr = step(vFx.z, -0.0001);                       // negative = lush green meadow (Beauty Spot)
        vec3 gold = mix(vec3(0.23,0.17,0.075), vec3(0.12,0.24,0.04), gr)*(0.55+0.9*gn(w*2.7))*(0.8+0.4*gn(w*0.4));
        g = mix(g, gold, sz);
        dirt = mix(dirt, mix(vec3(0.2,0.17,0.045), vec3(0.1,0.2,0.04), gr)*(0.75+0.5*gn(w*4.0)), sz);
        vec3 surf = mix(g, dirt, trail);
        if (vFx.y > 0.001) {                                   // cracked bedrock, lichen and quartz veins
          float lum = texture2D(tRock, w*0.19).g*0.7 + texture2D(tRock, w*0.71).g*0.3;
          vec3 bed = vec3(0.27,0.265,0.245)*(0.25+2.6*lum)*(0.7+0.5*gn(w*0.4)+0.2*gn(w*7.0));
          bed = mix(bed, moss*0.8, smoothstep(0.62,0.78,gn(w*1.1+7.0))*(0.3+0.4*gn(w*9.0)));
          bed *= 0.5 + 0.5*smoothstep(0.0,0.08, joint(vec2(w.x*0.42, w.y*0.7) + vec2(gn(w*1.3), gn(w*1.1+9.0))*0.22) + (gn(w*0.7)-0.4)*0.07);
          bed = mix(bed, vec3(0.7,0.69,0.66), (1.0-smoothstep(0.006,0.02,abs(fract(w.x*0.23+w.y*0.11+gn(w*0.45)*0.35+gn(w*2.1)*0.06)-0.5)))*smoothstep(0.62,0.8,gn(w*0.21+5.0))*vFx.w*0.4);
          float cover = smoothstep(0.34,0.46, gn(w*0.13+3.0)*0.55 + vFx.y*0.45);
          surf = mix(surf, bed, cover*vFx.y);
        }
        if (vFx.w < -0.001) {                                  // Katahdin: granite rubble, crowberry mats, gravel tread
          vec3 stone = texture2D(tRock, w*0.34).rgb*vec3(0.8,0.82,0.85)*(0.55+0.7*smoothstep(0.3,0.7,gn(w*2.1)));
          vec3 mat = vec3(0.022,0.045,0.016)*(0.45+1.1*gn(w*5.5))*(0.7+0.6*gn(w*1.4));
          vec3 ground = mix(stone, mat, smoothstep(0.40,0.52, gn(w*0.23+5.0)*0.62 + gn(w*1.1)*0.38));
          float wide = 1.0 - smoothstep(tw-0.02, tw+0.3, abs(vTrail) + (gn(w*3.1)-0.5)*0.35);
          vec3 gravel = vec3(0.29,0.23,0.155)*(0.75+0.45*gn(w*0.9))*(0.65+0.7*gn(w*13.0));
          gravel = mix(gravel, stone*1.1, smoothstep(0.62,0.7,gn(w*2.6+7.0)));   // granite breaking through the tread
          surf = mix(surf, mix(ground, gravel, wide), -vFx.w);
        }
        if (vFx.x > 0.001) {                                   // wind-packed snow and ice
          surf = mix(surf, surf*vec3(0.75,0.6,0.5), vFx.x);
          float sn = smoothstep(0.4,0.56, gn(w*0.33)*0.55 + gn(w*1.7)*0.3 + gn(w*6.0)*0.15 + 0.04);
          surf = mix(surf, mix(vec3(0.72,0.76,0.84)*(0.88+0.2*gn(w*3.0)), texture2D(tSnow, w*0.3).rgb*0.86, uPhoto*0.8), sn*vFx.x);
          surf = mix(surf, vec3(0.55,0.63,0.75)*(0.85+0.25*gn(w*2.2)), trail*vFx.x);
        }
        if (uSnow > 0.001) {                                   // season's snow, packed to ice on the tread
          float sc = smoothstep(0.62-0.62*uSnow, 0.8-0.55*uSnow, gn(w*0.21)*0.55 + gn(w*1.3)*0.3 + gn(w*5.0)*0.15);
          surf = mix(surf, mix(vec3(0.74,0.77,0.83)*(0.9+0.18*gn(w*3.0)), texture2D(tSnow, w*0.35).rgb*0.86, uPhoto*0.8), sc*(1.0-0.45*trail));
        }
        diffuseColor.rgb *= surf*(0.86+0.28*gn(w*0.06));
        if (uDapple > 0.001) {                               // small sun patches through the leaves, shimmering in the wind
          vec2 dq = w + uWindDir*uTime*0.28;
          float dap = gn(dq*2.1)*0.55 + gn(dq*5.3 - uTime*0.15)*0.3 + gn(dq*11.0 + uTime*0.4)*0.15;
          diffuseColor.rgb *= 1.0 - uDapple*0.22 + uDapple*0.7*smoothstep(0.52,0.7,dap);
        }
        // standing water: collects in the low, flat parts of the tread
        float pud = 0.0, damp = 0.0;
        if (uPool > 0.01) {
          float flatness = smoothstep(0.975, 0.996, normalize((vec4(vNormal,0.0)*viewMatrix).xyz).y);
          float depth = gn(w*0.62+13.0)*0.62 + gn(w*1.7)*0.26 + gn(w*4.1)*0.12 + trail*0.2 - 0.1;
          float th = 0.90 - 0.13*uPool;                 // only the deepest dips on the tread hold water
          pud = smoothstep(th-0.01, th+0.05, depth)*flatness*(1.0-vFx.x)*smoothstep(0.35,0.8,trail);
          damp = smoothstep(th-0.16, th+0.02, depth)*uPool;
          diffuseColor.rgb *= 1.0 - 0.3*damp - 0.3*pud;
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor*(1.0-0.35*damp), 0.07, pud);`)
      .replace('#include <normal_fragment_maps>', `
        { vec3 tn = mix(texture2D(nLit, w*0.5).xyz, texture2D(nDirt, w*0.5).xyz, trail);
          tn = mix(tn, texture2D(nRock, w*0.3).xyz, wr*(1.0-trail*0.6))*2.0-1.0;
          if (vFx.y > 0.001) tn.xy += (texture2D(nRock, w*0.71).xy*2.0-1.0)*vFx.y;
          vec2 lump = vec2(gn(w*1.6+vec2(0.12,0.0))-gn(w*1.6-vec2(0.12,0.0)), gn(w*1.6+vec2(0.0,0.12))-gn(w*1.6-vec2(0.0,0.12))) * (1.0-trail);
          normal = normalize(normal + (viewMatrix*vec4(tn.x*1.3 - lump.x*1.4, 0.0, tn.y*1.3 - lump.y*1.4, 0.0)).xyz*(1.0-pud));
          if (pud > 0.001) {                                 // still water, ringed by raindrops while it rains
            vec2 rip = vec2(0.0);
            if (uRain > 0.01) for (int k=0;k<2;k++) {
              vec2 q = w*3.2 + float(k)*17.7, id = floor(q), f = fract(q)-0.5-(vec2(gh(id),gh(id+5.1))-0.5)*0.5;
              float a = fract(uTime*1.3 + gh(id+2.7)), d = length(f);
              rip += f/max(d,1e-3) * sin((d-a*0.45)*55.0) * smoothstep(0.07,0.0,abs(d-a*0.45)) * (1.0-a) * uRain;
            }
            pudN = normalize(vec3(rip.x*0.35, 1.0, rip.y*0.35));
            normal = normalize(mix(normal, (viewMatrix*vec4(pudN,0.0)).xyz, pud));
          } }`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        if (pud > 0.001) {                                   // sky in the water; the screen pass adds the trees
          vec3 V = normalize(cameraPosition - vW);
          float F = clamp(0.1 + 1.4*pow(1.0-max(dot(pudN,V),0.0), 4.0), 0.0, 0.85)*pud;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, skyBase(reflect(-V,pudN))*uOpen, F);
          gl_FragColor.a = 2.0 + F;
        }`);
  });
  // far terrain: forest canopy painted with noise
  const distant = (key, hole, inner, drop) => atmo(new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true }), key, (sh) => {
    sh.uniforms.uHole = hole;
    sh.vertexShader = 'uniform vec4 uHole; attribute float aForest; varying float vForest; varying vec3 vP;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vForest=aForest; vP=(modelMatrix*vec4(position,1.0)).xyz;
      if(vP.x>uHole.x-${inner}. && vP.x<uHole.z+${inner}. && vP.z>uHole.y-${inner}. && vP.z<uHole.w+${inner}.) transformed.y -= ${drop}.0;`);
    sh.fragmentShader = `uniform vec4 uHole; varying float vForest; varying vec3 vP;
      float gh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.55); }
      float gn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y); }
    ` + sh.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if(vP.x>uHole.x+${inner}. && vP.x<uHole.z-${inner}. && vP.z>uHole.y+${inner}. && vP.z<uHole.w-${inner}.) discard;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float fo = max(vForest, 0.0), stony = max(-vForest, 0.0); float c1 = gn(vP.xz*0.11), c2 = gn(vP.xz*0.027+9.0), c3=gn(vP.xz*0.004);
          diffuseColor.rgb *= mix(0.92+0.16*c2, (0.45+0.9*c1)*(0.75+0.5*c2), fo)*(0.82+0.36*c3);
          float lum = dot(diffuseColor.rgb, vec3(0.3,0.59,0.11));
          vec3 fc = c2 < 0.45 ? vec3(2.3,0.8,0.35) : c2 < 0.62 ? vec3(2.2,1.4,0.35) : vec3(1.4,1.5,0.6);
          diffuseColor.rgb = mix(diffuseColor.rgb, lum*fc, uFall*fo*0.85);
          diffuseColor.rgb = mix(diffuseColor.rgb, lum*vec3(1.35,1.1,0.95)*(0.8+0.5*c1), uBare*fo*0.8*(1.0-0.8*smoothstep(0.5,0.68,gn(vP.xz*0.012+31.0))));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62,0.66,0.74)*(0.75+0.35*c1), uSnow*(0.75-0.4*fo));
          diffuseColor.rgb *= mix(1.0, (0.62+0.76*smoothstep(0.4,0.6,gn(vP.xz*0.3)))*(0.8+0.4*gn(vP.xz*0.07+4.0)), stony); }`);
  });
  M.mid = distant('mid', uHole, 14, 4);
  M.far = distant('far', uHoleB, 90, 30);
  M.impostor = atmo(new THREE.MeshStandardMaterial({ map: T.impostor, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 1, alphaToCoverage: true }), 'impostor', (sh) => {
    sh.uniforms.uImp = uImp;
    sh.vertexShader = 'uniform float uImp; varying float vHard; varying float vEver;\n' + sh.vertexShader
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv.x = vMapUv.x*0.5 + step(0.5, instanceColor.b)*0.5;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vEver = step(0.68, fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898,78.233)))*43758.5453));
        if(distance(instanceMatrix[3].xz, cameraPosition.xz) < uImp) transformed *= 0.0;`)
      // instanceColor.b carries the species, so keep it out of the tint
      .replace('#include <color_vertex>', '#include <color_vertex>\n vColor.b = vColor.g*0.7; vHard = 1.0 - step(0.5, instanceColor.b);');
    sh.fragmentShader = 'varying float vHard; varying float vEver;\n' + sh.fragmentShader;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal *= faceDirection;')
      .replace('#include <alphatest_fragment>', 'diffuseColor.a *= 1.25;\n #include <alphatest_fragment>')
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3,0.59,0.11))), diffuseColor.rgb, 0.88)*vec3(1.0,1.06,0.86);\n if (vHard > 0.5) { float l = dot(diffuseColor.rgb, vec3(0.3,0.59,0.11)); diffuseColor.rgb = mix(diffuseColor.rgb, l*vec3(2.1,1.0,0.3), uFall*0.85); diffuseColor.rgb = mix(diffuseColor.rgb, l*vec3(1.4,1.1,0.9), uBare*0.8*(1.0-vEver)); } diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6,0.65,0.73), uSnow*0.3);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb*uSunCol*(1.0-uNight)*0.07;');
  });
  return M;
}
const uImp = { value: 70 }, uGndR = { value: 40 };
export const uOpen = { value: 0.5 };          // how much sky a puddle can see

/* ---------- vertex colouring shared by distant terrain ---------- */
const COL = new THREE.Color();
const calm = (c) => { const l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11; return c.setRGB(lerp(l, c.r, 0.75), lerp(l, c.g, 0.75), lerp(l, c.b, 0.8)); };
let farmland = false;                // set while the hiker is near the Pinnacle
function farColor(out, x, z, h, mi, lat, dPath) {
  if (h < 1) return { c: out.setRGB(0.05, 0.11, 0.17), f: 0 };
  let b = biomeAt(mi, h, lat);
  const v = noise2(x * 0.0021, z * 0.0021), v2 = noise2(x * 0.009, z * 0.009);
  if (b === 'snow') {
    if (dPath < 260 + v2 * 200) return { c: out.setRGB(0.55 + v * 0.2, 0.58 + v * 0.2, 0.64 + v * 0.2), f: 0.12 };
    b = 'sprucefir';
  }
  if (b === 'ledge') {
    if (dPath < 60 + v2 * 80) return { c: out.setRGB(0.24 + v2 * 0.1, 0.23 + v2 * 0.1, 0.19 + v2 * 0.08), f: 0.1 };
    b = 'sprucefir';
  }
  if (farmland && h < 235 && dPath > 250) {                                  // the patchwork below the Pennsylvania ridge
    const k = hash2(Math.floor((x + z * 0.35) / 190), Math.floor((z - x * 0.35) / 150));
    if (noise2(x * 0.0016 + 31, z * 0.0016) < 0.66) {
      const F = [[0.1, 0.2, 0.04], [0.25, 0.2, 0.08], [0.15, 0.09, 0.05], [0.17, 0.23, 0.06], [0.06, 0.12, 0.03]][Math.floor(k * 5) % 5];
      return { c: out.setRGB(F[0], F[1], F[2]), f: 0.08 };
    }
  }
  if (b === 'alpine' && h < 1080 && zoneAt(mi)?.hunt) b = 'sprucefir';          // the forest far below the summit
  if (b === 'alpine') {
    if (noise2(x * 0.011 + 9, z * 0.011) + (1150 - h) * 0.0006 > 0.5) return { c: out.setRGB(0.022 + v2 * 0.014, 0.042 + v * 0.022, 0.018), f: -0.7 };
    return { c: out.setRGB(0.06 + v2 * 0.04, 0.063 + v2 * 0.04, 0.064 + v2 * 0.038), f: -1 };
  }
  if (b === 'bald' && dPath < 420) return { c: out.setRGB(0.16 + v * 0.08, 0.21 + v2 * 0.07, 0.05), f: 0.1 };
  const conifer = b === 'sprucefir' || b === 'pine' || (lat > 43.4 && h > 700);
  if (conifer && v > 0.3) out.setRGB(0.022 + v2 * 0.015, 0.058 + v2 * 0.025, 0.035);
  else out.setRGB(0.045 + v * 0.05, 0.105 + v2 * 0.055, 0.022 + v * 0.012);
  if (v2 > 0.83 && h < 700) out.setRGB(0.13, 0.16, 0.05);                                   // valley fields
  return { c: calm(out), f: 1 };
}

function gridGeo(n) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3));
  const idx = new Uint32Array((n - 1) * (n - 1) * 6);
  let k = 0;
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d;
  }
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
function gridNormals(g, n) {
  const P = g.attributes.position.array, N = g.attributes.normal.array;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const l = (j * n + Math.max(i - 1, 0)) * 3, r = (j * n + Math.min(i + 1, n - 1)) * 3, u = (Math.max(j - 1, 0) * n + i) * 3, d = (Math.min(j + 1, n - 1) * n + i) * 3;
    const sx = (P[r + 1] - P[l + 1]) / (P[r] - P[l]), sz = (P[d + 1] - P[u + 1]) / (P[d + 2] - P[u + 2]);
    const len = Math.hypot(sx, 1, sz), o = (j * n + i) * 3;
    N[o] = -sx / len; N[o + 1] = 1 / len; N[o + 2] = -sz / len;
  }
}

/* ---------- the rock underfoot, region by region ---------- */
export function regionRock(mi) {
  const zone = zoneAt(mi);
  if (zone?.rock) return { tint: zone.rock, sharp: !!zone.sharp };
  if (mi > 2185) return { tint: [1.14, 0.99, 0.91], sharp: true };    // Katahdin: pinkish-grey granite blocks
  if (mi > 1755) return { tint: [0.98, 1.04, 0.92], sharp: mi < 1935 };   // Whites and Mahoosucs: lichened schist
  if (mi > 1190 && mi < 1297) return { tint: [1.16, 1.13, 1.06], sharp: true };  // Pennsylvania: pale angular sandstone
  if (mi > 560 && mi < 800) return { tint: [1.04, 0.93, 0.8], sharp: mi > 690 && mi < 725 };  // Virginia sandstone
  if (mi > 495 && mi < 506) return { tint: [0.9, 0.76, 0.82], sharp: false };   // Grayson Highlands rhyolite
  return { tint: [0.94, 0.92, 0.89], sharp: false };                // southern gneiss and granite
}

/* ---------- the world ---------- */
const CAP = { oak: 640, beech: 540, maple: 390, sapling: 1500, spruce: 620, fir: 620, tallspruce: 360, krumm: 260, pole: 520, rhodo: 420,
  laurel: 3000, azalea: 260, bush: 1600, greenrhodo: 2600, galax: 2600, evfern: 1800, fern: 4600, grass: 7600, herb: 4200, rock: 1600, mossrock: 420, stone: 1500,
  log: 90, hemlock: 520, whitepine: 300, pitchpine: 360, step: 260, root: 200, stick: 1400, blaze: 40, post: 30, trunk: 30, snag: 200, drygrass: 13000, meadow: 13000, birch: 420, slab: 900, bogboard: 500 };
for (const k of Object.keys(CAP)) CAP[k] = Math.round(CAP[k] * 1.5);   // room for Ultra's denser planting; draw cost follows `count`, not CAP
const SPTINT = { hemlock: [0.6, 0.78, 0.62], whitepine: [0.8, 0.95, 0.92], pitchpine: [1.05, 1.0, 0.68] };
const FOREST = new Set(['hardwood', 'laurel', 'rhodo', 'pine']);
const SHADOWLESS = new Set(['grass', 'herb', 'drygrass', 'meadow', 'blaze', 'stick', 'galax']);
export const CLEAR = { half: 1.1, low: 0.85, high: 2.9 };   // metres the walker needs free of branches
const TALL = ['oak', 'beech', 'maple', 'birch', 'sapling', 'spruce', 'fir', 'tallspruce', 'krumm', 'rhodo', 'laurel', 'azalea', 'bush', 'greenrhodo', 'pole', 'snag', 'hemlock', 'whitepine', 'pitchpine'];
const V3 = new THREE.Vector3(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();

export class World {
  constructor(scene, farScene, T) {
    this.scene = scene; this.farScene = farScene;
    this.M = makeMaterials(T);
    this.species = makeSpecies();
    this.samples = {};
    for (const name of TALL) {
      const pts = []; let reach = 0;
      for (const { geo } of this.species[name]) {
        const P = geo.attributes.position, step = Math.max(1, Math.floor(P.count / 260));
        for (let i = 0; i < P.count; i++) {
          reach = Math.max(reach, Math.hypot(P.getX(i), P.getZ(i)));
          if (i % step === 0) pts.push(P.getX(i), P.getY(i), P.getZ(i));
        }
      }
      // visit them in a scattered order so an intrusion is found early
      const n = pts.length / 3, mixed = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const j = (i * 97) % n; mixed.set(pts.slice(j * 3, j * 3 + 3), i * 3); }
      this.samples[name] = { pts: mixed, reach };
    }
    this.inst = {};
    for (const [name, parts] of Object.entries(this.species)) {
      this.inst[name] = parts.map((p) => {
        const m = new THREE.InstancedMesh(p.geo, this.M[p.mat], CAP[name]);
        m.castShadow = !SHADOWLESS.has(name); m.receiveShadow = true; m.frustumCulled = false; m.count = 0;
        m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CAP[name] * 3).fill(1), 3);
        scene.add(m);
        return m;
      });
    }
    this.broad = new Set(['oak', 'beech', 'azalea'].map((n) => this.M[n]));
    this.chunks = new Map(); this.queue = []; this.q = QUALITY.med; this.dirty = true; this.vistas = [];
    // mid terrain
    const nb = HALF_B * 2 / CELL_B + 1;
    this.nb = nb;
    const gb = gridGeo(nb);
    gb.setAttribute('aForest', new THREE.BufferAttribute(new Float32Array(nb * nb), 1));
    this.mid = new THREE.Mesh(gb, this.M.mid); this.mid.receiveShadow = false; this.mid.frustumCulled = false; scene.add(this.mid);
    // far terrain: spacing grows with distance
    this.nf = 221;
    const gf = gridGeo(this.nf);
    gf.setAttribute('aForest', new THREE.BufferAttribute(new Float32Array(this.nf * this.nf), 1));
    this.far = new THREE.Mesh(gf, this.M.far); this.far.frustumCulled = false; farScene.add(this.far);
    // impostor forest
    const ig = new THREE.BufferGeometry();
    ig.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0, 0, 0, -0.5, 0, 0, 0.5, 0, 1, 0.5, 0, 1, -0.5], 3));
    ig.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1], 2));
    ig.setAttribute('normal', new THREE.Float32BufferAttribute(Array(8).fill([0, 1, 0]).flat(), 3));
    ig.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    this.imp = new THREE.InstancedMesh(ig, this.M.impostor, 12000);
    this.imp.frustumCulled = false; this.imp.count = 0;
    this.imp.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(36000), 3);
    scene.add(this.imp);
    this.midC = null; this.farC = null;
  }

  reset() {
    for (const c of this.chunks.values()) this.drop(c);
    this.chunks.clear(); this.queue = []; this.midC = this.farC = null; this.dirty = true;
  }
  // keep shrubs out of the spots where someone or something stands beside the trail
  keepClear(metres) {
    this.clear = new Set();
    for (const s of metres) for (let u = -18; u <= 6; u += 3) this.clear.add(Math.floor((s + u) / 6));
  }
  hidden(ps, d) { return d < 5 && !!this.clear?.has(Math.floor(ps / 6)); }
  setBare(bare) {
    const shade = bare < 0.6;
    if (shade === this.leafShade) return;
    this.leafShade = shade;
    for (const parts of Object.values(this.inst)) for (const m of parts) if (this.broad.has(m.material)) m.castShadow = shade;
  }
  setQuality(q) { this.q = QUALITY[q]; this.reset(); }
  drop(c) { if (c.mesh) { this.scene.remove(c.mesh); c.mesh.geometry.dispose(); } }

  // cleared viewpoints at the Park Service's official vistas
  setVistas(s) {
    this.vistas = [];
    const p = {};
    for (const [mi, name, L, R] of D.META.vistas) {
      const vs = mi * D.MI;
      if (Math.abs(vs - s) > 2500) continue;
      D.pathPos(vs, p);
      this.vistas.push({ x: p.x, z: p.z, L, R, name });
    }
  }
  openedByVista(x, z, d) {
    if (d < 2.2) return false;
    for (const v of this.vistas) {
      const dx = x - v.x, dz = z - v.z, r2 = dx * dx + dz * dz;
      if (r2 > 110 * 110 || r2 < 4) continue;
      if (!v.L && !v.R) { if (r2 < 14 * 14) return true; continue; }
      const b = (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360, span = (v.R - v.L + 360) % 360 || 360;
      if ((b - v.L + 360) % 360 <= span) return true;
    }
    return false;
  }

  buildChunk(cx, cz) { meshing = true; try { return this.buildChunk0(cx, cz); } finally { meshing = false; } }
  buildChunk0(cx, cz) {
    const VN = this.q.vn || VN0, x0 = cx * CH, z0 = cz * CH, step = CH / (VN - 1);
    const g = gridGeo(VN), P = g.attributes.position.array, col = g.attributes.color.array;
    const trail = new Float32Array(VN * VN), mix = new Float32Array(VN * VN * 3), fx = new Float32Array(VN * VN * 4), info = {};
    const gi = nearest(x0 + CH / 2, z0 + CH / 2, 170);
    const mid = gi ? gi.s / D.MI : this.playerMile;
    const lat = D.latOf(z0), y0 = groundH(x0 + CH / 2, z0 + CH / 2);
    const bio = biomeAt(mid, D.trueY(gi ? gi.y : y0), lat), sec0 = sectionAt(mid), rk = Math.min(1.5, rockiness(mid, bio) + (sec0.rock || 0));
    for (let j = 0; j < VN; j++) for (let i = 0; i < VN; i++) {
      const k = j * VN + i, x = x0 + i * step, z = z0 + j * step, h = groundH(x, z, info);
      P[k * 3] = x; P[k * 3 + 1] = h; P[k * 3 + 2] = z;
      trail[k] = info.d > 50 ? 50 : info.d * info.side;
      const hx = groundH(x + 1.5, z) - h, hz = groundH(x, z + 1.5) - h;
      const slope = Math.hypot(hx, hz) / 1.5, n = noise2(x * 0.05, z * 0.05);
      let moss = bio === 'sprucefir' ? 0.74 : bio === 'rhodo' ? 0.34 : bio === 'pine' ? 0.5 : 0.08 + n * 0.4;
      let rock = smooth(0.75, 1.3, slope) * 0.8 + rk * 0.18, grass = 0;
      moss = Math.max(0, Math.min(0.95, moss + (sec0.moss || 0)));
      if (bio === 'bald') { grass = 0.95; moss = 0.6; }
      if (bio === 'alpine') { rock = 0.55 + noise2(x * 0.11, z * 0.11) * 0.45; grass = 0.45; moss = 0.3; }
      if (info.d < 1.2) rock = rk * 0.6;
      const mi = info.s >= 0 ? info.s / D.MI : mid, zone = zoneAt(mi);
      if (zone) {
        const f = zoneFade(zone, mi) * (1 - smooth(110, 165, info.d));
        if (zone.slab) mix[k * 3 + 1] = Math.max(rock, 0.9 * f);
        fx[k * 4] = (zone.snow || 0) * f; fx[k * 4 + 1] = (zone.slab || 0) * f; fx[k * 4 + 2] = (zone.straw || 0) * f * (zone.green ? -1 : 1); fx[k * 4 + 3] = zone.hunt ? -f : zone.vein || 0;
      }
      mix[k * 3] = moss; mix[k * 3 + 1] = rock; mix[k * 3 + 2] = grass;
      const t = 0.92 + noise2(x * 0.4, z * 0.4) * 0.16;
      col[k * 3] = t; col[k * 3 + 1] = t; col[k * 3 + 2] = t;
    }
    g.setAttribute('aTrail', new THREE.BufferAttribute(trail, 1));
    g.setAttribute('aMix', new THREE.BufferAttribute(mix, 3));
    g.setAttribute('aFx', new THREE.BufferAttribute(fx, 4));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(VN * VN * 2), 2));
    // smooth normals from the height field, matching neighbours
    const N = g.attributes.normal.array, H = (i, j) => (i >= 0 && i < VN && j >= 0 && j < VN) ? P[(j * VN + i) * 3 + 1] : groundH(x0 + i * step, z0 + j * step);
    for (let j = 0; j < VN; j++) for (let i = 0; i < VN; i++) {
      const sx = (H(i + 1, j) - H(i - 1, j)) / (2 * step), sz = (H(i, j + 1) - H(i, j - 1)) / (2 * step), l = Math.hypot(sx, 1, sz), o = (j * VN + i) * 3;
      N[o] = -sx / l; N[o + 1] = 1 / l; N[o + 2] = -sz / l;
    }
    const mesh = new THREE.Mesh(g, this.M.ground);
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    g.computeBoundingSphere();
    this.scene.add(mesh);
    const c = { cx, cz, mesh, items: {} };
    this.plant(c, bio, rk, mid);
    return c;
  }

  plant(c, bio, rk, mid) {
    const x0 = c.cx * CH, z0 = c.cz * CH, dens = this.q.density, pk = this.q.pack || 1, lush = pk < 1;
    const R = rng((Math.imul(Math.round(D.latOf(z0) * 4000), 73856093) ^ Math.imul(Math.round(D.lonOf(x0) * 4000), 19349663)) >>> 0);
    const info = {}, items = c.items;
    const add = (name, x, y, z, yaw, s, sy = s, rx = 0, rz = 0, tint) => {
      let a = items[name]; if (!a) a = items[name] = { m: [], c: [] };
      M4.compose(P3.set(x, y, z), Q.setFromEuler(E.set(rx, yaw, rz, 'YXZ')), S3.set(s, sy, s));
      for (let i = 0; i < 16; i++) a.m.push(M4.elements[i]);
      if (!tint && SPTINT[name]) { const t = SPTINT[name], j = 0.9 + R() * 0.2; tint = [t[0] * j, t[1] * j, t[2] * j]; }
      if (tint) a.c.push(tint[0], tint[1], tint[2]);
      else { const h = R(); a.c.push(0.82 + h * 0.34, 0.86 + R() * 0.26, 0.8 + R() * 0.24); }
    };
    // anything whose branches would reach into the walking space is stood further back, or left out
    const stand = (name, x, h, z, d, yaw, s, sy, rx, rz) => {
      const sm = this.samples[name];
      if (!sm) return add(name, x, h, z, yaw, s, sy, rx, rz);
      if (d > sm.reach * s + 1.4) return add(name, x, h, z, yaw, s, sy, rx, rz);
      const t = nearest(x, z, sm.reach * s + 3);
      if (!t) return add(name, x, h, z, yaw, s, sy, rx, rz);
      const cx = t.x, cz = t.z, cs = t.s, len = Math.hypot(x - cx, z - cz) || 1, ox = (x - cx) / len, oz = (z - cz) / len;
      const a = D.pathPos(Math.max(0, cs - 2), {}), b = D.pathPos(cs + 2, {}), L = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const fx = (b.x - a.x) / L, fz = (b.z - a.z) / L, grade = (b.y - a.y) / L, y0 = groundH(cx, cz);
      for (const push of [0, 0.9, 1.9, 3.2]) {
        const px = x + ox * push, pz = z + oz * push, py = push ? groundH(px, pz) + (h - groundH(x, z)) : h;
        M4.compose(P3.set(px, py, pz), Q.setFromEuler(E.set(rx, yaw, rz, 'YXZ')), S3.set(s, sy, s));
        let hits = 0;
        for (let i = 0; i < sm.pts.length && hits < 2; i += 3) {
          V3.set(sm.pts[i], sm.pts[i + 1], sm.pts[i + 2]).applyMatrix4(M4);
          const along = (V3.x - cx) * fx + (V3.z - cz) * fz, across = Math.abs((V3.x - cx) * fz - (V3.z - cz) * fx), up = V3.y - y0 - grade * along;
          if (across < CLEAR.half && up > CLEAR.low && up < CLEAR.high && Math.abs(along) < 6) hits++;
        }
        if (hits < 2) return add(name, px, py, pz, yaw, s, sy, rx, rz);
      }
    };
    const pick = (list) => { let t = R(); for (const [n, w] of list) { if ((t -= w) <= 0) return n; } return null; };
    const scatter = (spacing, fn) => {
      const n = Math.max(1, Math.round(CH / spacing));
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const x = x0 + (i + R()) * CH / n, z = z0 + (j + R()) * CH / n;
        const h = groundH(x, z, info);
        fn(x, h, z, info.d, info.side, info.s);
      }
    };
    // ridge "windows": thin the trees on the side where the mountain falls away
    const openCache = new Map();
    const windowed = (ps, side) => {
      if (ps < 0) return 0;
      const k = Math.round(ps / 60) * 2 + (side > 0 ? 1 : 0);
      let v = openCache.get(k);
      if (v === undefined) {
        const s = Math.round(ps / 60) * 60, a = D.pathPos(s - 12, {}), b = D.pathPos(s + 12, {}), l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
        const rx = -(b.z - a.z) / l * side, rz = (b.x - a.x) / l * side;
        const drop = D.eleAt(s) - D.trueY(demXZ((a.x + b.x) / 2 + rx * 260, (a.z + b.z) / 2 + rz * 260));
        v = drop > 40 && noise2(s / 320, side * 7.3) > 0.42 ? smooth(40, 90, drop) * 0.92 : 0;
        openCache.set(k, v);
      }
      return v;
    };

    const TREES = {
      hardwood: [['oak', 0.3], ['beech', 0.26], ['maple', 0.18], ['sapling', 0.2], ['pole', 0.03]],
      laurel: [['oak', 0.28], ['beech', 0.2], ['pole', 0.2], ['sapling', 0.22]],
      rhodo: [['oak', 0.2], ['beech', 0.14], ['maple', 0.16], ['sapling', 0.2], ['spruce', 0.1]],
      sprucefir: [['spruce', 0.32], ['fir', 0.36], ['tallspruce', 0.12], ['pole', 0.14]],
      pine: [['pole', 0.3], ['tallspruce', 0.28], ['spruce', 0.2], ['fir', 0.14], ['sapling', 0.06]],
      bald: [['sapling', 0.004], ['fir', 0.004]],
      alpine: [['krumm', 0.07]], ledge: [['krumm', 0.42]], snow: [['krumm', 0.12]]
    };
    const zone = zoneAt(mid), straw = zone?.straw, open = bio === 'bald' || bio === 'alpine' || bio === 'ledge' || bio === 'snow';
    const mile = this.playerMile, rock = regionRock(mile), north = mile > 1513;
    if (north) {                                    // paper birch joins the woods from Massachusetts up
      TREES.hardwood = [['birch', 0.34], ['maple', 0.24], ['beech', 0.2], ['sapling', 0.18]];
      TREES.sprucefir = [['spruce', 0.3], ['fir', 0.34], ['tallspruce', 0.1], ['pole', 0.1], ['birch', 0.1]];
    }
    const sec = sectionAt(mid);
    if (sec.trees && FOREST.has(bio)) TREES[bio] = sec.trees;
    if (zone?.id === 'kuwohi') TREES.sprucefir = [['spruce', 0.3], ['fir', 0.36], ['snag', 0.24]];
    scatter((bio === 'pine' || bio === 'sprucefir' ? 3.4 : bio === 'ledge' ? 2.8 : open ? 6 : 4.2) * (open ? 1 : 0.92 + 0.08 * pk), (x, h, z, d, side, ps) => {
      if (d < 1.9 || R() > dens + 0.1) return;
      if ((zone?.id !== 'kuwohi' && this.openedByVista(x, z, d)) || onPad(x, z, 6)) return;
      const w = open ? 0 : windowed(ps, side);
      if (straw) return;
      if (this.hidden(ps, d) && d < 3) return;
      if (bio === 'ledge' && (d < 4.5 || noise2(x * 0.07, z * 0.07) < 0.52)) return;
      if (bio === 'snow' && d < 9) return;
      if (d < 70 && R() < w) return;
      const n = pick(TREES[bio]); if (!n) return;
      if (n === 'krumm' && d < 3.5) return;
      if (zone?.hunt && R() < 0.7) return;
      const s = (0.72 + R() * 0.6) * (n !== 'krumm' ? 1 : bio === 'ledge' ? (zone?.vein ? 0.55 : 1.05) : 0.65);
      const lean = d < 5 ? -side * 0.05 : (R() - 0.5) * 0.08;
      stand(n, x, h - 0.05, z, d, R() * 7, s * (d < 3 ? 0.75 : 1), s, (R() - 0.5) * 0.08, lean);
    });

    // evergreens carry the winter woods: thickest in the south
    const lat = D.latOf(z0), south = lat < 38.5, middle = lat < 42;
    if (bio === 'hardwood' && south && !sec.trees) TREES.hardwood = [['spruce', 0.12], ...TREES.hardwood];
    const SHRUBS = {
      hardwood: south ? [['laurel', 0.34], ['greenrhodo', 0.3], ['bush', 0.12], ['sapling', 0.18]] : middle ? [['laurel', 0.26], ['bush', 0.28], ['sapling', 0.2]] : [['fir', 0.1], ['bush', 0.3], ['sapling', 0.2]], laurel: [['laurel', 0.58], ['bush', 0.2], ['sapling', 0.08]], rhodo: [['greenrhodo', 0.46], ['bush', 0.16], ['sapling', 0.1]],
      sprucefir: [['fir', 0.18], ['bush', 0.12]], pine: [['fir', 0.1], ['bush', 0.14]], bald: [['azalea', 0.26], ['bush', 0.12]], alpine: [['krumm', 0.07], ['bush', 0.04]],
      ledge: [['krumm', 0.16], ['bush', 0.03]], snow: []
    };
    if (sec.shrubs && FOREST.has(bio)) SHRUBS[bio] = sec.shrubs;
    scatter(2.55 * pk, (x, h, z, d, side, ps) => {
      if (d < 1.5 || onPad(x, z, 1) || R() > dens || this.hidden(ps, d)) return;
      if (bio === 'bald' && noise2(x * 0.06, z * 0.06) < (d < 9 ? 0.4 : 0.6)) return;
      const w = windowed(ps, side);
      if ((straw && (d < 35 || R() > 0.12)) || (bio === 'ledge' && d < 3.5)) return;
      if (zone?.hunt) return;
      const n = pick(SHRUBS[bio]); if (!n) return;
      if (d < 30 && R() < w * 0.75) return;
      let s = 0.6 + R() * 0.7;
      if (this.openedByVista(x, z, d) || w > 0.3) s *= 0.55;
      if (d < 2.4) s *= 0.7;
      const evergreen = n === 'laurel' || n === 'greenrhodo';
      if (evergreen) s *= 1.45;
      { const k = n === 'fir' ? s * 0.3 : s; stand(n, x, h - (n === 'fir' ? 0.1 : 0.02), z, d, R() * 7, k, k, 0, 0); }
    });

    if (south && (bio === 'hardwood' || bio === 'laurel' || bio === 'rhodo' || mid < 0.2)) scatter(2.5, (x, h, z, d, side, ps) => {
      if (d < 2.1 || d > 24 || onPad(x, z, 2) || R() > dens || this.hidden(ps, d) || straw) return;
      if (noise2(x * 0.045 + 7, z * 0.045) < (mid < 0.2 ? 0.28 : 0.36) || this.openedByVista(x, z, d) || R() < windowed(ps, side)) return;
      const n = bio === 'rhodo' || R() < 0.45 ? 'greenrhodo' : 'laurel', s = (0.95 + R() * 0.65) * (d < 3.5 ? 0.72 : 1.15);
      stand(n, x, h - 0.05, z, d, R() * 7, s, s, 0, 0);
    });

    if (mid < 0.2) SHRUBS.bald = [['laurel', 0.34], ['greenrhodo', 0.22], ['bush', 0.08]];       // Springer's summit is ringed with laurel
    const COVER = {
      hardwood: [['galax', south ? 0.22 : 0.08], ['evfern', 0.12], ['herb', south ? 0.26 : 0.32], ['fern', 0.2], ['grass', 0.22]], laurel: [['herb', 0.28], ['fern', 0.2], ['grass', 0.3]],
      rhodo: [['fern', 0.45], ['herb', 0.26], ['grass', 0.1]], sprucefir: [['fern', 0.42], ['herb', 0.18], ['grass', 0.1]], pine: [['herb', 0.24], ['fern', 0.28], ['grass', 0.18]],
      bald: [['grass', 0.72], ['herb', 0.2]], alpine: [['grass', 0.16]],
      ledge: [['drygrass', 0.1]], snow: [['drygrass', 0.14]]
    };
    if (sec.cover && FOREST.has(bio)) COVER[bio] = sec.cover;
    scatter(0.98 * (lush ? 0.88 : 1), (x, h, z, d, side) => {
      if (d < 0.75 || onPad(x, z, 0)) return;
      const patch = noise2(x * 0.11 + 40, z * 0.11), r = R();
      if (straw) {                                              // waist-high dry grass, thick to the path edge
        if (d < 1.0 || R() > dens + 0.2) return;
        for (let i = 0; i < 3; i++) { const s = 0.55 + R() * 0.6, t = R(); add(zone.green ? 'meadow' : 'drygrass', x + (R() - 0.5) * 1.1, h - 0.03, z + (R() - 0.5) * 1.1, R() * 7, s, s * (d < 2 ? 0.8 : 1.1 + R() * 0.5), (R() - 0.5) * 0.25, (R() - 0.5) * 0.25, zone.green ? [0.9 + t * 0.2, 0.95 + t * 0.2, 0.85 + R() * 0.2] : [0.8 + t * 0.35, 0.8 + t * 0.32, 0.78 + R() * 0.3]); }
        return;
      }
      if (r > dens * (0.45 + patch * 1.1)) return;
      let n = pick(COVER[bio]); if (!n) return;
      if (d < 2.6 && (bio === 'hardwood' || bio === 'laurel') && R() < 0.5) n = 'grass';
      const s = (0.5 + R() * 0.75) * (d < 1.4 ? 0.55 : 1) * (open ? 0.62 : 1);
      add(n, x, h - 0.02, z, R() * 7, n === 'drygrass' ? s * 1.3 : n === 'galax' || n === 'evfern' ? s * 1.5 : s, n === 'drygrass' ? s * 0.45 : n === 'galax' || n === 'evfern' ? s * 1.3 : s, 0, 0, n === 'drygrass' ? (bio === 'snow' ? [0.62, 0.55, 0.46] : [0.55, 0.52, 0.45]) : n === 'herb' && sec.bloom && R() < 0.45 ? sec.bloom : undefined);
      if (n === 'fern' && d > 1.8 && d < 16) for (let i = 0; i < (lush ? 2 : 1); i++) {
        const fx = x + (R() - 0.5) * 1.1, fz = z + (R() - 0.5) * 1.1, k = s * (0.45 + R() * 0.45);
        add('fern', fx, groundH(fx, fz) - 0.03, fz, R() * 7, k, k * (0.8 + R() * 0.4), (R() - 0.5) * 0.3, (R() - 0.5) * 0.3, [0.62 + R() * 0.3, 0.72 + R() * 0.2, 0.6]);
      }
    });
    // rocks, logs, mossy boulders
    scatter(5, (x, h, z, d, side) => {
      if (d < 1.6 || onPad(x, z, 1) || straw) return;
      const r = R();
      if (r < 0.05 + rk * 0.14) {
        const s = 0.25 + R() * R() * (d > 4 ? 1.9 : 0.6);
        add(rock.sharp ? 'slab' : open ? 'rock' : 'mossrock', x, h + s * 0.12, z, R() * 7, s, s * (0.6 + R() * 0.7), 0, (R() - 0.5) * 0.3, rock.tint);
      } else if (r < 0.085 + rk * 0.14 && d > 3.6 && !open) {
        add('log', x, h + 0.16, z, R() * 7, 0.6 + R() * 0.7, undefined, 0, (R() - 0.5) * 0.15);
      }
    });
    if (zone?.hunt) {
      scatter(1.75, (x, h, z, d) => {                               // granite heaped along the ridge
        if (d < 1.5 || onPad(x, z, 1) || noise2(x * 0.09 + 3, z * 0.09) < (d < 12 ? 0.36 : 0.45)) return;
        const s = (0.2 + R() * R() * R() * 1.5) * (d < 3 ? 0.55 : 1);
        add(R() < 0.6 ? 'rock' : 'slab', x, h + s * 0.14, z, R() * 7, s, s * (0.45 + R() * 0.4), (R() - 0.5) * 0.4, (R() - 0.5) * 0.4, rock.tint);
      });
      scatter(1.6, (x, h, z, d) => {                                // ground-hugging fir and crowberry, grey dead brush
        if (d < 1.7 || onPad(x, z, 1) || noise2(x * 0.075 + 21, z * 0.075) < 0.45) return;
        const s = 0.45 + R() * 0.6;
        if (R() < 0.1) { for (let i = 0; i < 5; i++) add('stick', x + R() - 0.5, h + 0.12 + R() * 0.15, z + R() - 0.5, R() * 7, 0.5 + R() * 0.5, undefined, (R() - 0.5) * 0.8, (R() - 0.5) * 0.8, [1.9, 1.85, 1.8]); return; }
        add('greenrhodo', x, h - 0.06, z, R() * 7, s, s * (0.2 + R() * 0.16), 0, 0, [0.55, 0.68, 0.45]);
      });
    }
    // fallen branches and small stones, so no bank is ever smooth
    if (!open && !straw) scatter(2.1, (x, h, z, d) => {
      if (d < 1.0 || d > 16 || onPad(x, z, 1)) return;
      const r = R();
      if (r < 0.2) { if (rk < 0.35) add('stick', x, h + 0.02, z, R() * 7, 0.35 + R() * 0.65, undefined, (R() - 0.5) * 0.2, (R() - 0.5) * 0.35, [1.5, 1.35, 1.15]); }
      else if (r < 0.36) { const s = 0.06 + R() * R() * 0.22; add('stone', x, h + s * 0.1, z, R() * 7, s, s * (0.6 + R()), 0, 0, rock.tint); }
    });
    // things that belong to the path itself
    for (let k = 0; k < pts.length - 1; k++) {
      const p = pts[k];
      if (p.x < x0 || p.x >= x0 + CH || p.z < z0 || p.z >= z0 + CH) continue;
      if (onRoad(p.x, p.z)) continue;                              // no log steps, stones or blazes lying on a road
      const q = pts[k + 1], dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l, rx = -fz, rz = fx;
      const heading = Math.atan2(-fx, -fz), grade = (q.y - p.y) / 4, u = Math.round(p.s / 4);
      const at = (along, lat) => { const x = p.x + fx * along + rx * lat, z = p.z + fz * along + rz * lat; return [x, groundH(x, z), z]; };
      // log steps on the steep pitches
      if (!open && Math.abs(grade) > 0.2 && hash2(u >> 5, 3) > 0.35) for (const t of [0.4, 2.4]) {
        const [x, h, z] = at(t, (R() - 0.5) * 0.2);
        add('step', x, h + 0.04, z, heading + (R() - 0.5) * 0.25, 0.75 + R() * 0.2, 0.9);
      }
      const stones = 1 + rk * 7;
      for (let i = 0; i < stones; i++) {
        if (straw || R() > 0.7) continue;
        const [x, h, z] = at(R() * 4, (R() - 0.5) * (R() < 0.6 ? 1.3 : 2.6));
        const s = 0.04 + R() * R() * (0.14 + rk * 0.2);
        add(rock.sharp ? 'slab' : 'stone', x, h + s * 0.08, z, R() * 7, s, s * (rock.sharp ? 0.6 + R() * 0.6 : 0.7 + R()), rock.sharp ? (R() - 0.5) * 0.7 : 0, rock.sharp ? (R() - 0.5) * 0.7 : 0, rock.tint);
      }
      if ((bio === 'sprucefir' || bio === 'rhodo' || bio === 'hardwood') && R() < 0.14) {
        const [x, h, z] = at(R() * 4, (R() - 0.5) * 0.8);
        add('root', x, h - 0.015, z, heading + (R() - 0.5) * 1.2, 0.5 + R() * 0.5, 0.5);
      }
      // New Jersey boardwalk and Maine bog bridges over the wet flats
      const bm = p.s / D.MI;
      if (((bm > 1933.75 && bm < 1933.98) || (bm > 1934.33 && bm < 1934.55) || (mile > 1353 && mile < 1356) || (mile > 1990 && noise2(p.s / 260, 9) > 0.62)) && Math.abs(grade) < 0.05) for (let t = 0; t < 4; t += 0.36) {
        const [x, h, z] = at(t, 0);
        add('bogboard', x, h + 0.07, z, heading + (R() - 0.5) * 0.06, 0.8, 1, 0, 0, [0.95, 0.9, 0.82]);
      }
      // rhododendron tunnel: arching stems on both sides
      if (bio === 'rhodo' && !this.hidden(p.s, 0)) for (const side of [-1, 1]) {
        if (R() > 0.88) continue;
        const [x, h, z] = at(R() * 4, side * (2.1 + R() * 1.2));
        { const k = 0.85 + R() * 0.35; stand('rhodo', x, h - 0.1, z, Math.hypot(x - p.x, z - p.z), heading + (side > 0 ? Math.PI : 0) + (R() - 0.5) * 0.5, k, k, 0, 0); }
      }
      // white blazes: on a trunk in the woods, on a post or rock in the open
      if (u % 16 === 0 && zone?.hunt) {                            // paint on a boulder; no posts up here
        const side = hash2(u, 9) < 0.5 ? -1 : 1, [x, h, z] = at(2, side * 1.7);
        add('rock', x, h + 0.2, z, 0, 0.55, 0.6, 0, 0, rock.tint);
        add('blaze', x + Math.sin(heading) * 0.56, h + 0.45, z + Math.cos(heading) * 0.56, heading, 1, 1, 0, 0, [1, 1, 1]);
      } else if (u % 16 === 0) {
        const side = hash2(u, 9) < 0.5 ? -1 : 1, [x, h, z] = at(2, side * 1.55);
        add(open ? 'post' : 'trunk', x, h - 0.05, z, 0, 1);
        add('blaze', x + Math.sin(heading) * (open ? 0.085 : 0.17), h + 1.4, z + Math.cos(heading) * (open ? 0.085 : 0.17), heading, 1, 1, 0, 0, [1, 1, 1]);
      }
      if (zone?.hunt) for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
        if (R() > 0.7) continue;
        const s = 0.22 + R() * R() * 0.75, [x, h, z] = at(R() * 4, side * (1.15 + s + R() * R() * 2.6));
        add(R() < 0.65 ? 'rock' : 'slab', x, h + s * 0.16, z, R() * 7, s, s * (0.5 + R() * 0.45), (R() - 0.5) * 0.35, (R() - 0.5) * 0.35, rock.tint);
      }
      // cairns above treeline
      if ((bio === 'alpine' && !zone?.hunt && u % 7 === 0) || ((bio === 'ledge' || bio === 'snow') && u % 15 === 0)) {
        const [x, h, z] = at(1, (hash2(u, 4) < 0.5 ? -1 : 1) * 1.5);
        for (let i = 0; i < 4; i++) add('stone', x, h + 0.1 + i * 0.17, z, R() * 7, 0.3 - i * 0.05, 0.3, 0, 0, [1.05, 1.03, 0.98]);
      }
    }
  }

  // copy chunk instances into the shared instanced meshes, nearest first
  compose(px, pz) {
    const list = [...this.chunks.values()].map((c) => [Math.hypot((c.cx + 0.5) * CH - px, (c.cz + 0.5) * CH - pz), c]).sort((a, b) => a[0] - b[0]);
    const count = {};
    for (const [dist, c] of list) {
      for (const [name, a] of Object.entries(c.items)) {
        if ((name === 'grass' || name === 'herb' || name === 'fern' || name === 'evfern' || name === 'galax' || name === 'stone' || name === 'drygrass' || name === 'meadow') && dist > this.q.ground + CH * 1.25) continue;
        const have = count[name] || 0, n = Math.min(a.c.length / 3, CAP[name] - have);
        if (n <= 0) continue;
        if (!a.fm) { a.fm = new Float32Array(a.m); a.fc = new Float32Array(a.c); }
        for (const mesh of this.inst[name]) {
          mesh.instanceMatrix.array.set(a.fm.subarray(0, n * 16), have * 16);
          mesh.instanceColor.array.set(a.fc.subarray(0, n * 3), have * 3);
        }
        count[name] = have + n;
      }
    }
    for (const [name, meshes] of Object.entries(this.inst)) for (const m of meshes) {
      m.count = count[name] || 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
    }
  }

  buildMid(px, pz) { meshing = true; try { this.buildMid0(px, pz); } finally { meshing = false; } }
  buildMid0(px, pz) {
    const cx = Math.round(px / 120) * 120, cz = Math.round(pz / 120) * 120, n = this.nb, g = this.mid.geometry;
    const P = g.attributes.position.array, C = g.attributes.color.array, F = g.attributes.aForest.array, info = {};
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, x = cx - HALF_B + i * CELL_B, z = cz - HALF_B + j * CELL_B, h = groundH(x, z, info);
      P[k * 3] = x; P[k * 3 + 1] = h; P[k * 3 + 2] = z;
      const { c, f } = farColor(COL, x, z, h, info.s >= 0 ? info.s / D.MI : this.playerMile, D.latOf(z), info.d);
      C[k * 3] = c.r; C[k * 3 + 1] = c.g; C[k * 3 + 2] = c.b; F[k] = f * 0.8;
    }
    gridNormals(g, n);
    for (const a of Object.values(g.attributes)) a.needsUpdate = true;
    this.midC = [cx, cz];
    uHoleB.value.set(cx - HALF_B, cz - HALF_B, cx + HALF_B, cz + HALF_B);
    this.buildImpostors(cx, cz);
  }

  buildImpostors(cx, cz) {
    const S = 13 / Math.sqrt(this.q.imp), half = 760, m = this.imp.instanceMatrix.array, col = this.imp.instanceColor.array, info = {};
    let n = 0;
    const i0 = Math.floor((cx - half) / S), i1 = Math.floor((cx + half) / S), j0 = Math.floor((cz - half) / S), j1 = Math.floor((cz + half) / S);
    for (let j = j0; j <= j1 && n < 12000; j++) for (let i = i0; i <= i1 && n < 12000; i++) {
      const x = (i + hash2(i, j)) * S, z = (j + hash2(j, i + 7)) * S;
      if ((x - cx) ** 2 + (z - cz) ** 2 > half * half) continue;
      const h = groundH(x, z, info);
      const e = D.trueY(h);
      if (info.d < 6 || e < 2 || onPad(x, z, 4)) continue;
      const mi = info.s >= 0 ? info.s / D.MI : this.playerMile;
      let b = biomeAt(mi, e, D.latOf(z));
      if (b === 'alpine' && e < 1080 && zoneAt(mi)?.hunt) b = 'sprucefir';
      if (b === 'alpine' || (b === 'bald' && info.d < 420) || ((b === 'snow' || b === 'ledge') && info.d < 110) || (farmland && e < 235 && noise2(x * 0.0016 + 31, z * 0.0016) < 0.66) || this.openedByVista(x, z, info.d)) continue;
      const con = b === 'sprucefir' || b === 'pine' ? hash2(i, j + 3) < 0.85 : hash2(i, j + 3) < 0.12;
      const s = (0.7 + hash2(i + 5, j) * 0.7) * (this.playerMile > 469.7 && this.playerMile < 471.4 ? 1.5 : 1), w = (con ? 6 : 10) * s, ht = (con ? 13 : 10.5) * s;
      M4.compose(P3.set(x, h - 1.2, z), Q.setFromEuler(E.set(0, hash2(i, j + 11) * 7, 0)), S3.set(w, ht, w));
      M4.toArray(m, n * 16);
      const t = 0.48 + hash2(i + 2, j + 2) * 0.3;
      col[n * 3] = t; col[n * 3 + 1] = t * 1.05; col[n * 3 + 2] = con ? 0.9 : 0.1;
      n++;
    }
    this.imp.count = n; this.imp.instanceMatrix.needsUpdate = true; this.imp.instanceColor.needsUpdate = true;
  }

  buildFar(px, pz) {
    const cx = Math.round(px / 700) * 700, cz = Math.round(pz / 700) * 700, n = this.nf, g = this.far.geometry;
    const P = g.attributes.position.array, C = g.attributes.color.array, F = g.attributes.aForest.array;
    const map = (u) => Math.sign(u) * (3200 * Math.abs(u) + 27000 * Math.pow(Math.abs(u), 2.4));
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, ox = map(i / (n - 1) * 2 - 1), oz = map(j / (n - 1) * 2 - 1), x = cx + ox, z = cz + oz;
      const lat = D.latOf(z), lon = D.lonOf(x), d = Math.hypot(ox, oz);
      let h = D.trueY(d < 2000 ? D.demNear(lat, lon) : D.demFar(lat, lon)); if (farBed.fn) h = farBed.fn(x, z, h);
      P[k * 3] = x; P[k * 3 + 1] = D.rY(Math.max(h, 0)) - d * d / 12.8e6 - 2; P[k * 3 + 2] = z;     // earth curvature
      const { c, f } = farColor(COL, x, z, h, this.playerMile, lat, d);
      C[k * 3] = c.r; C[k * 3 + 1] = c.g; C[k * 3 + 2] = c.b; F[k] = f;
    }
    gridNormals(g, n);
    for (const a of Object.values(g.attributes)) a.needsUpdate = true;
    this.farC = [cx, cz];
  }

  // stream around the player; budget = how many chunks to build this frame
  update(px, pz, s, budget = 1) {
    this.playerMile = s / D.MI;
    farmland = this.playerMile > 1224 && this.playerMile < 1236;
    if (needsPathIndex(s)) { buildPathIndex(s); this.setVistas(s); }
    const R = this.q.r, k = Math.ceil(R / CH), pcx = Math.floor(px / CH), pcz = Math.floor(pz / CH);
    const want = [];
    for (let j = -k; j <= k; j++) for (let i = -k; i <= k; i++) {
      const cx = pcx + i, cz = pcz + j, id = cx + ',' + cz;
      if (!this.chunks.has(id)) want.push([i * i + j * j, id, cx, cz]);
    }
    want.sort((a, b) => a[0] - b[0]);
    for (const [, id, cx, cz] of want.slice(0, budget)) { this.chunks.set(id, this.buildChunk(cx, cz)); this.dirty = true; }
    for (const [id, c] of this.chunks) if (Math.abs(c.cx - pcx) > k + 1 || Math.abs(c.cz - pcz) > k + 1) { this.drop(c); this.chunks.delete(id); this.dirty = true; }
    // the hole in the mid terrain = the block of detail chunks that is complete
    let r = 0;
    ring: for (; r <= k; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (!this.chunks.has((pcx + i) + ',' + (pcz + j))) { break ring; }
    r--;
    if (r >= 1) uHole.value.set((pcx - r) * CH, (pcz - r) * CH, (pcx + r + 1) * CH, (pcz + r + 1) * CH); else uHole.value.set(0, 0, 0, 0);
    uImp.value = Math.max(20, r * CH);
    let did = want.length > 0;
    if (!this.midC || Math.hypot(px - this.midC[0], pz - this.midC[1]) > 170) { this.buildMid(px, pz); did = true; }
    else if (!this.farC || Math.hypot(px - this.farC[0], pz - this.farC[1]) > 800) { this.buildFar(px, pz); did = true; }
    if (!this.farC) this.buildFar(px, pz);
    uGndR.value = this.q.ground;
    if (!this.dirty && (!this.cmpAt || Math.hypot(px - this.cmpAt[0], pz - this.cmpAt[1]) > 9)) this.dirty = true;     // keep the near ground cover current as you walk
    if (this.dirty && (want.length <= budget || (this.tick = (this.tick || 0) + 1) % 6 === 0)) { this.compose(px, pz); this.cmpAt = [px, pz]; this.dirty = false; }
    return Math.max(0, want.length - budget) + (did ? 0 : 0);
  }
}
function onRoad(x, z) { for (const p of pads) if (p.road && Math.hypot(x - p.x, z - p.z) < p.r + 0.5) return true; return false; }
function onPad(x, z, m) { for (const p of pads) if (p.avoid ? p.avoid(x, z, m) : Math.hypot(x - p.x, z - p.z) < p.r + m) return true; return false; }
