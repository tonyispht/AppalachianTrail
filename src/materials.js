// Every surface in the woods: leaves that let the sun through, bark, rock, the blended forest floor and the far hills.
import * as THREE from 'three';
import { atmo } from './sky.js';
import { PHOTO2 } from './textures.js';

export const uHole = { value: new THREE.Vector4() }, uHoleB = { value: new THREE.Vector4() };
export const uGndR = { value: 40 }, uEdgeR = { value: 80 }, uImp = { value: 70 }, uOpen = { value: 0.5 }, uNorth = { value: 0 };   // uOpen: how much sky a puddle can see; uNorth: maple and needle floor instead of oak
export const VISTA = { tFar: { value: null }, nFar: { value: null }, uFar: { value: new THREE.Vector4() }, tHz: { value: null }, nHz: { value: null }, uHz: { value: new THREE.Vector4() }, uRing: { value: new THREE.Vector4() } };      // the land beyond, from src/vista.js

const IGN = 'fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056,0.00583715))))';
// Levels of detail. aLod = where this one starts and ends. The end is negative when a picture takes over there (a long, soft hand-over); 1000 and more
// means nothing follows: such a plant shrinks into the ground, each one at its own distance, so there is never a line where they all appear.
const LOD_V = `attribute vec2 aLod; varying vec2 vLod; uniform float uGndR, uEdgeR; float vSize, lodD;
  float plantH(){
    #ifdef USE_INSTANCING
      return fract(abs(instanceMatrix[0][0])*7.13 + abs(instanceMatrix[0][2])*11.71);
    #else
      return 0.9;
    #endif
  }
  vec2 lodFade(vec2 xz){ float d = distance(xz, cameraPosition.xz), E = aLod.y, q = 0.0; lodD = d; vSize = 1.0;
    if (E > 999.0) { bool low = E > 1999.0; float e = min((E - (low ? 2000.0 : 1000.0))*uLodK, low ? uGndR : uEdgeR)*(low ? 0.40 + 0.60*plantH() : 0.60 + 0.40*plantH()); vSize = 1.0 - smoothstep(e*0.68, e, d); }
    else if (E < 0.0) { float e = -E*uLodK; q = clamp((d - e*0.84)/(e*0.16), 0.0, 1.0); }
    else if (E > 0.0) q = clamp((d - E*uLodK + 0.7)/1.4, 0.0, 1.0);
    return vec2(aLod.x > 0.0 ? clamp((d - aLod.x*uLodK + 0.7)/1.4, 0.0, 1.0) : 1.0, q); }`;
const LOD_F = `{ float ig = ${IGN}; if (ig >= vLod.x + 0.001 || ig < vLod.y - 0.001) discard; }`;
const INST = `vec3 ip = vec3(0.0);
  #ifdef USE_INSTANCING
    ip = instanceMatrix[3].xyz;
  #endif
  vec3 ipw = (modelMatrix*vec4(ip,1.0)).xyz; vLod = lodFade(ipw.xz); if (vSize <= 0.0) vLod.x = 0.0;`;
// past the edge of the sun's shadow map the woods keep a painted-in shade, so the forest never turns flat and bright at 30 metres
const FARSHADE = (occ) => `{ float fz = uForest*smoothstep(uShR-9.0, uShR-1.0, distance(vW, cameraPosition)); float fs = mix(1.0, ${occ}, fz); reflectedLight.directDiffuse *= fs; reflectedLight.directSpecular *= fs; }`;
const BUMP = `vec3 bumpN(vec3 N0, vec2 tn, vec2 uv){ vec3 q0=dFdx(-vViewPosition), q1=dFdy(-vViewPosition); vec2 s0=dFdx(uv), s1=dFdy(uv); vec3 a=cross(q1,N0), b=cross(N0,q0);
    vec3 T=a*s0.x+b*s1.x, B=a*s0.y+b*s1.y; float det=max(dot(T,T),dot(B,B)); float k = det==0.0 ? 0.0 : inversesqrt(det); return normalize((T*tn.x + B*tn.y)*k + N0); }`;

export function makeMaterials(T) {
  const G = T.g;
  const wind = (sh, amt) => {
    sh.uniforms.uGndR = uGndR; sh.uniforms.uEdgeR = uEdgeR;
    // a prevailing wind with gust fronts that sweep across the forest: whole bands of trees lean together, then ease back
    sh.vertexShader = LOD_V.replace('attribute', 'uniform float uTime, uWind, uLodK; uniform vec2 uWindDir; varying vec3 vRest;\nattribute vec4 aGrow; attribute') + '\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      // the leaf's position before the wind moves it: the seasonal leaf-fall and snow patterns hash this, so they stay put while the foliage sways
      vRest = (modelMatrix*vec4(position,1.0)).xyz;
      #ifdef USE_INSTANCING
        vRest = (modelMatrix*(instanceMatrix*vec4(position,1.0))).xyz;
      #endif
      ${INST}
      if (vLod.x <= 0.0 || vLod.y >= 1.0) { transformed *= 0.0; } else {
      if (aGrow.w != 1.0 && aLod.y > 0.0) { float F = aLod.y*uLodK, g = clamp((lodD - F*0.25)/(F*0.75 - 1.0), 0.0, 1.0); transformed = aGrow.xyz + (transformed - aGrow.xyz)*(aGrow.w > 0.0 ? mix(1.0, aGrow.w, g) : 1.0 - smoothstep(-aGrow.w*0.7, -aGrow.w*0.7 + 0.3, g)); }
      transformed *= vSize;
      float sway = clamp(length(position.xz)*0.3+position.y*0.07, 0.0, 1.3);
      float ph = uTime*1.25 + ipw.x*0.31 + ipw.z*0.23 + position.x*0.8 + position.z*0.7;
      float gp = dot(ipw.xz, uWindDir)*0.035 - uTime*(0.8 + uWind*1.3);
      float gust = pow(max(0.5 + 0.5*sin(gp) * (0.65 + 0.35*sin(gp*0.41 + ipw.x*0.004)), 0.0), 1.6);
      float W = (0.55 + 1.0*uWind) * (0.5 + 1.1*gust);
      vec2 wd = uWindDir, wn = vec2(-wd.y, wd.x);
      float lean = (gust*0.6 + uWind*0.4) * sway;
      transformed.xz += wd * (sin(ph)*0.55 + 0.45 + lean*1.4) * ${amt.toFixed(3)} * sway * W;
      transformed.xz += wn * cos(ph*1.3) * ${(amt * 0.5).toFixed(3)} * sway * W;
      transformed.y += (sin(ph*1.7) + 0.5*sin(uTime*5.3 + position.x*7.0 + position.z*9.0)*uWind) * ${(amt * 0.45).toFixed(3)} * sway * W; }`);
  };
  const SEASON = (season) => `
    { float l = dot(diffuseColor.rgb, vec3(0.3,0.59,0.11));
      float v = sin(vRest.x*0.37)*sin(vRest.z*0.41+vRest.y*0.23);
      diffuseColor.rgb *= vec3(1.0+0.12*v, 1.0+0.03*v, 1.0-0.08*v);
      ${season === 'laurel' ? 'if (uBloom < 0.5 && diffuseColor.r > diffuseColor.g*1.02) diffuseColor.rgb = l*vec3(0.22,0.42,0.12);' : ''}
      ${season === 'broad' || season === 'keep' ? `float h = fract(sin(dot(floor(vRest.xz*0.34), vec2(41.3,289.1)))*43758.5);
      vec3 fallC = h < 0.3 ? vec3(3.0,0.62,0.22) : h < 0.55 ? vec3(3.0,1.4,0.2) : h < 0.8 ? vec3(2.7,2.0,0.3) : vec3(1.7,0.95,0.45);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l)*fallC, uFall*(h < 0.92 ? 0.95 : 0.2));
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.35,1.4,0.85), uFresh);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l)*vec3(1.6,0.95,0.5), uBare);
      vec3 bn = floor(vRest*1.6);
      if (uBare > 0.01 && fract(sin(dot(bn, vec3(12.99,78.23,37.71)))*43758.5) < uBare*${season === 'keep' ? '0.75' : '1.001'}) discard;` : ''}
      ${season === 'ground' ? `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l)*vec3(1.35,1.0,0.45), max(uBare*0.85, uFall*0.55));
      if (uBare > 0.01 && fract(sin(dot(floor(vRest.xz*1.4), vec2(39.34,11.13)))*43758.5) < uBare*0.6) discard;
      if (uSnow > 0.01 && fract(sin(dot(floor(vRest.xz*3.0), vec2(12.99,78.23)))*43758.5) < uSnow*0.85) discard;` : ''}
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6,0.66,0.74), uSnow*0.75*smoothstep(0.5,0.66, cs_n(vRest.xz*7.0+vRest.y*3.0)*0.55 + cs_n(vRest.xz*23.0)*0.25 + cs_n(vRest.xz*1.7)*0.3)); }`;
  // glow: how much light passes through; gloss: 0 matt .. 1 waxy; flat: scans are lit by their own shape, sprays by the shape of the crown
  const leaf = (key, amt, glow, season = '', { gloss = 0.3, fade = season === 'ground', scan = false, tex = G[key], bump = 1 } = {}) => {
    const m = atmo(new THREE.MeshStandardMaterial({ map: tex.map, alphaMap: tex.nrm || null, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.4, roughness: 0.92 - gloss * 0.26, metalness: 0, alphaToCoverage: true }), 'leaf' + amt + glow + season + gloss + (fade ? 'f' : '') + (scan ? 's' : '') + (tex.nrm ? 'n' : '') + bump, (sh) => {
      wind(sh, amt);
      sh.fragmentShader = 'varying vec3 vRest; varying vec2 vLod;\n' + sh.fragmentShader
        .replace('void main() {', `${BUMP}\nvoid main() {\n ${LOD_F}`)
        .replace('#include <alphatest_fragment>', `
          { vec2 tc = vMapUv*vec2(textureSize(map,0)); vec2 dx=dFdx(tc), dy=dFdy(tc);
            diffuseColor.a *= 1.0 + max(0.0, 0.5*log2(max(dot(dx,dx),dot(dy,dy))))*0.32; }
          #include <alphatest_fragment>`)
        // both faces of a leaf are lit by the crown's shape, not by the card's own back side
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>\n normal *= faceDirection; ${scan ? 'normal = normalize(mix(normal*(dot(normal, normalize(vViewPosition)) < 0.0 ? -1.0 : 1.0), normalize((viewMatrix*vec4(0.0,1.0,0.0,0.0)).xyz), 0.45));' : ''}
          ${tex.nrm ? `if (uDet > 0.5) { vec2 tn = texture2D(alphaMap, vMapUv).rb*2.0-1.0; normal = bumpN(normal, vec2(tn.x, ${scan ? '-' : ''}tn.y)*${bump.toFixed(2)}, vMapUv); }` : ''}`)
        .replace('#include <color_fragment>', '#include <color_fragment>' + SEASON(season))
        .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
          #if NUM_DIR_LIGHTS > 0
          { // sunlight through the leaf: strongest looking towards the sun, warmer and more yellow-green than the light it reflects
            float back = max(dot(-geometryViewDir, directLight.direction), 0.0), wrap = 0.5 + 0.5*dot(-normal, directLight.direction);
            vec3 thru = diffuseColor.rgb*vec3(1.55,1.35,0.35) + diffuseColor.rgb*diffuseColor.rgb*vec3(2.0,2.4,0.2);
            reflectedLight.directDiffuse += directLight.color * thru * (0.055 + 0.10*wrap + (0.34 + 0.12*uUltra)*back*back*back) * ${glow.toFixed(2)}; }
          #endif
          // under a sunlit canopy every leaf glows a little with the light coming down through the ones above it
          reflectedLight.indirectDiffuse += diffuseColor.rgb*vec3(1.5,1.3,0.32)*uSunCol*uGlow*(0.35+0.65*vColor.g)*${(0.35 + 0.65 * 1).toFixed(2)}*${glow.toFixed(2)};
          ${FARSHADE('0.24 + 0.76*smoothstep(0.55, 0.98, vColor.g)')}`);
    });
    m.userData = { bake: 'leaf', map: tex.map, nrm: tex.nrm };
    return m;
  };
  const solid = (t, rough, ns, extra = '', o = {}) => {
    const m = atmo(new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(ns, o.scan ? -ns : ns), roughness: rough, vertexColors: true }), 'solid' + extra + (o.scan ? 's' : '') + (o.detail ? 'd' : ''), (sh) => {
      sh.uniforms.uGndR = uGndR; sh.uniforms.uEdgeR = uEdgeR; sh.vertexShader = LOD_V.replace('attribute', 'uniform float uLodK;\nattribute') + '\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n { ${INST} if (vLod.x <= 0.0 || vLod.y >= 1.0) transformed *= 0.0; else transformed *= vSize; }`);
      sh.fragmentShader = 'varying vec2 vLod;\n' + sh.fragmentShader.replace('void main() {', `void main() {\n ${LOD_F}`).replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n' + FARSHADE('0.35'));
      if (o.detail) {        // close up, a scan gets the grain of a second rock texture
        sh.uniforms.tDetail = { value: T.rock.map };
        sh.fragmentShader = 'uniform sampler2D tDetail;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
          { vec3 an = abs(normalize((vec4(vNormal,0.0)*viewMatrix).xyz)); vec2 du = an.y > max(an.x,an.z) ? vW.xz : an.x > an.z ? vW.zy : vW.xy; diffuseColor.rgb *= mix(1.0, 0.35 + 3.4*texture2D(tDetail, du*1.3).g, 0.7*(1.0-smoothstep(4.0,14.0,distance(vW,cameraPosition)))); }`);
      }
      if (extra === 'fern') {        // feather moss over everything but the overhangs, where the wet dark rock looks out
        sh.uniforms.tFern = { value: G.fernmoss.map };
        sh.fragmentShader = 'uniform sampler2D tFern;\n' + sh.fragmentShader.replace('#include <color_fragment>', `
          { vec3 an = abs(normalize((vec4(vNormal,0.0)*viewMatrix).xyz)); float up = normalize((vec4(vNormal,0.0)*viewMatrix).xyz).y; vec2 fu = an.y > 0.55 ? vW.xz : an.x > an.z ? vW.zy : vW.xy; vec3 mo = texture2D(tFern, fu*1.05).rgb; float ml = dot(mo, vec3(0.3,0.6,0.1));
            float cover = smoothstep(-0.28, 0.12, up + (cs_n(fu*2.3)-0.5)*0.55 + (ml-0.1)*0.6);
            diffuseColor.rgb = mix(diffuseColor.rgb*0.55, mo*mix(vec3(0.65,0.78,0.65), vec3(1.9,1.5,0.75), cs_n(vW.xz*0.45+3.0))*(0.62+0.5*smoothstep(0.0,0.9,up)), cover); }
          #include <color_fragment>`);
      }
      if (extra === 'moss') {
        sh.uniforms.tMoss = { value: G.mosst.map };
        sh.fragmentShader = 'uniform sampler2D tMoss; uniform float uMossK;\n' + sh.fragmentShader.replace('#include <color_fragment>', `
          { float up = normalize((vec4(vNormal,0.0)*viewMatrix).xyz).y; vec3 mo = texture2D(tMoss, vW.xz*0.55+vW.y*0.4).rgb; float cover = smoothstep(0.1,0.75, up + (diffuseColor.g-0.12)*1.6 + (nz2(vW.xz*1.7+vW.y)-0.5)*0.9);
            diffuseColor.rgb = mix(diffuseColor.rgb, mo*vec3(0.85,1.15,0.7), cover*0.85); }
          #include <color_fragment>`).replace('void main() {', 'float nz2(vec2 p){ return cs_n(p)*0.65 + cs_n(p*3.1)*0.35; }\nvoid main() {').replace(' uniform float uMossK;', '');
      }
    });
    m.userData = { bake: 'solid', map: t.map };
    return m;
  };
  const S = (k) => ({ map: G[k].map, normal: G[k].nrm });
  const M = {
    oak: leaf('oak', 0.05, 1, 'broad'), maple: leaf('maple', 0.055, 1.15, 'broad'), beech: leaf('beech', 0.06, 1.3, 'broad'), birch: leaf('birch', 0.07, 1.25, 'broad'), beechKeep: leaf('beech', 0.06, 1.3, 'keep'),
    evfern: leaf('sevfern', 0.03, 0.35, '', { fade: true, scan: true, gloss: 0.4 }), fern: leaf('sfern', 0.045, 0.9, 'ground', { scan: true }), weed: leaf('sweed', 0.03, 0.8, 'ground', { scan: true }), nettle: leaf('snettle', 0.05, 0.9, 'ground', { scan: true }),
    herb: leaf('sweed', 0.03, 0.8, 'ground', { scan: true }), galax: leaf('rhodo', 0.01, 0.4, '', { fade: true, gloss: 0.6 }),
    rhodo: leaf('rhodo', 0.03, 0.35, '', { gloss: 0.75, bump: 1.2 }), laurel: leaf('laurel', 0.03, 0.4, 'laurel', { gloss: 0.6 }), azalea: leaf('azalea', 0.035, 0.9, 'broad'), bush: leaf('bush', 0.04, 1, 'broad'), pinklaurel: leaf('pinklaurel', 0.03, 0.5, '', { gloss: 0.6 }),
    needle: leaf('needle', 0.03, 0.3, '', { gloss: 0.25 }), pine: leaf('pine', 0.035, 0.45, '', { gloss: 0.35 }),
    grass: leaf('grass', 0.08, 0.9, 'ground', { bump: 0.7 }), drygrass: leaf('drygrass', 0.1, 1.0, '', { fade: true, bump: 0.7 }), meadow: leaf('meadow', 0.1, 1.0, '', { fade: true, bump: 0.7 }), twig: leaf('twig', 0.012, 0.1, '', { tex: { map: T.twig, nrm: null } }),
    bark: solid(T.bark, 0.92, 1.4), barkPale: solid(T.barkPale, 0.85, 1.1), barkFir: solid(T.amb ? T.barkFir : T.bark, 0.95, 1.5), barkBirch: solid(T.barkBirch, 0.8, 1),
    rock: solid(T.rock, 0.82, 1.1), mossrock: solid(T.rock2, 0.88, 1.1, 'moss'), mosslog: solid(T.bark, 0.9, 1.2, 'moss'),
    srock: solid(S('srock'), 0.86, 1.2, '', { scan: true, detail: true }), smoss: solid(S('smoss'), 0.92, 1.2, 'moss', { scan: true, detail: true }), swood: solid(S('swood'), 0.93, 1.2, '', { scan: true }), fernrock: solid(S('smoss'), 0.95, 0.8, 'fern', { scan: true }), smosslog: solid(S('swood'), 0.93, 1.2, 'moss', { scan: true }),
    plank: solid(T.plank, 0.8, 1.0), stonewall: solid(T.stonewall, 0.9, 1), metal: solid(T.metal, 0.5, 1), shingle: solid(T.shingle, 0.85, 1),
    blaze: atmo(new THREE.MeshStandardMaterial({ color: 0xe9e6dc, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 'blaze', (sh) => {       // hand-brushed paint, worn at the edges, bark showing through
      sh.vertexShader = 'varying vec2 vB;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vB = uv;');
      sh.fragmentShader = 'varying vec2 vB;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { vec2 e = abs(vec2((vB.x-0.5)/9.0/0.027, (vB.y-0.5)/6.0/0.077)); float w = cs_n(vB*vec2(60.0,26.0)+vW.y*9.0); if (max(e.x,e.y) + w*0.16 > 1.06) discard; diffuseColor.rgb *= 0.72 + 0.36*w; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.12,0.1,0.08), smoothstep(0.8,0.95,cs_n(vB*vec2(110.0,20.0)))*0.7); }');
    })
  };

  if (T.amb) M.barkFir.color.setRGB(0.62, 0.78, 0.95);        // the scan is very red: cooler, greyer spruce and pine bark

  /* ---------- the ground underfoot ---------- */
  M.ground = atmo(new THREE.MeshStandardMaterial({ roughness: 0.95, vertexColors: true, map: G.floor.map }), 'ground', (sh) => {
    Object.assign(sh.uniforms, { nFloor: { value: G.floor.nrm }, tFloor2: { value: G.floor2.map }, nFloor2: { value: G.floor2.nrm }, tTread: { value: G.tread.map }, nTread: { value: G.tread.nrm }, tMoss: { value: G.mosst.map }, nMoss: { value: G.mosst.nrm }, tBed: { value: G.bed.map }, nBed: { value: G.bed.nrm }, tSnow: { value: T.snow.map }, tFern: { value: G.fernmoss.map }, uPhoto: PHOTO2.on, uOpen, uNorth });
    sh.vertexShader = 'attribute float aTrail; attribute vec3 aMix; attribute vec4 aFx; varying float vTrail; varying vec3 vMix; varying vec4 vFx;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vTrail=aTrail; vMix=aMix; vFx=aFx;');
    sh.fragmentShader = `uniform float uOpen, uPhoto, uNorth; vec3 pudN = vec3(0.0,1.0,0.0), gN = vec3(0.0); float gRough = 0.95; uniform sampler2D nFloor,tFloor2,nFloor2,tTread,nTread,tMoss,nMoss,tBed,nBed,tSnow,tFern; varying float vTrail; varying vec3 vMix; varying vec4 vFx;
      #define gn cs_n
      float gh(vec2 p){ return cs_h(p); }
      float joint(vec2 p){ vec2 i=floor(p),f=fract(p); float a=8.,b=8.;      // distance to the nearest cell edge: rock joints
        for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 c=vec2(x,y); float d=length(c+vec2(gh(i+c),gh(i+c+17.3))-f); if(d<a){b=a;a=d;} else if(d<b) b=d; }
        return b-a; }
      // the higher material wins: leaves lie on the moss, stones stand out of the dirt
      void lay(inout vec3 c, inout vec3 n, vec3 c2, vec3 n2, float w){ float k = clamp((w*1.9 - 0.45 + (n2.z - n.z)*0.75 - 0.2)*2.6, 0.0, 1.0)*step(0.001,w); k = mix(k, 1.0, smoothstep(0.93,1.0,w)); c = mix(c, c2, k); n = mix(n, n2, k); }
    ` + sh.fragmentShader
      .replace('#include <map_fragment>', `
        vec2 w = vW.xz; float gd = distance(vW, cameraPosition), nearK = 1.0 - smoothstep(18.0, 46.0, gd);
        vec3 WN = normalize((vec4(vNormal,0.0)*viewMatrix).xyz), wn = abs(WN);
        float steep = smoothstep(0.86, 0.62, wn.y);
        // steep banks are painted from the side instead of from above, so nothing smears down the hill
        vec2 wv = wn.x > wn.z ? vec2(w.y, vW.y) : vec2(w.x, vW.y); float sb = smoothstep(0.88, 0.74, wn.y + (gn(w*1.9+3.0)-0.5)*0.1); vec2 ws = sb > 0.5 ? wv : w;
        #define TX(tex, k, o) (sb <= 0.0 ? texture2D(tex, w*(k)+(o)) : sb >= 1.0 ? texture2D(tex, wv*(k)+(o)) : mix(texture2D(tex, w*(k)+(o)), texture2D(tex, wv*(k)+(o)), sb)).rgb
        float n1 = gn(w*0.35), n2 = gn(w*1.9), n3 = gn(w*0.09+31.0), n5 = gn(w*0.55+21.0), nz = n1*0.65 + n2*0.35;
        vec3 lit = TX(map, 0.72, 0.0), litN = TX(nFloor, 0.72, 0.0);
        float swap = smoothstep(0.42,0.58, n5);
        if (swap > 0.0) { vec2 f2 = vec2(ws.y,-ws.x)*0.47 + 0.31; vec3 b = texture2D(map, f2).rgb, bn = texture2D(nFloor, f2).rgb; bn.xy = vec2(1.0-bn.y, bn.x); lit = mix(lit, b, swap); litN = mix(litN, bn, swap); }   // hides the repeat
        float nor = clamp(uNorth + smoothstep(0.6,0.8,n3)*0.7, 0.0, 1.0);
        if (nor > 0.01) { vec3 b = TX(tFloor2, 0.62, 7.0), bn = TX(nFloor2, 0.62, 7.0); lay(lit, litN, b, bn, nor); }
        lit *= 0.74 + 0.5*gn(w*0.19+2.0);
        vec3 g = lit, gNr = litN;
        vec3 moss = TX(tMoss, 0.5, 0.0), mossN = TX(nMoss, 0.5, 0.0);
        float em = clamp(vMix.x - 1.0, 0.0, 1.0);                                 // the moss forest of the high Smokies
        float wm = (1.0-em)*clamp(smoothstep(0.36,0.74, vMix.x + (nz-0.5)*1.1), 0.0, 1.0);
        lay(g, gNr, moss*(0.7+0.5*n2), mossN, wm*0.85);
        g = mix(g, moss*vec3(0.95,1.05,0.7)*(0.65+0.7*gn(w*3.0)), vMix.z);
        float fernH = 0.5;
        if (em > 0.001) {
          vec3 fm = TX(tFern, 0.95, 0.0), fb = TX(tFern, 0.37, 0.4); fernH = dot(fm, vec3(0.3,0.6,0.1)); float sun_ = gn(w*0.42+3.0)*0.6 + gn(w*1.6)*0.4;
          vec3 mc = mix(fm, fb, 0.3)*mix(vec3(0.62,0.74,0.62), vec3(2.05,1.55,0.72), smoothstep(0.28,0.74,sun_))*mix(0.42, 1.0, smoothstep(0.72,0.97,wn.y));
          vec3 duff = lit*vec3(0.4,0.27,0.2); float bald_ = smoothstep(0.72,0.86, gn(w*0.7+11.0)*0.62 + gn(w*3.1)*0.38)*0.85;      // here and there the needles show
          float cv = em*(1.0-bald_); cv = smoothstep(0.25,0.75, cv + (fernH-0.12)*0.8*step(0.02,cv));
          g = mix(mix(g, duff, em), mc, cv); gNr = mix(gNr, vec3(0.5, 0.5, clamp(0.45 + fernH*2.2, 0.0, 1.0)), cv);
          if (nearK > 0.0) { float e1 = dot(TX(tFern, 0.95, vec2(0.006,0.0)), vec3(0.3,0.6,0.1)) - fernH, e2 = dot(TX(tFern, 0.95, vec2(0.0,0.006)), vec3(0.3,0.6,0.1)) - fernH; gNr.xy = mix(gNr.xy, vec2(0.5) - clamp(vec2(e1,-e2)*1.6, -0.35, 0.35), cv); }
        }
        float wr = (1.0-em*0.8)*smoothstep(0.42,0.62, vMix.y + (gn(w*0.8)-0.5)*0.8);
        vec3 bedC = TX(tBed, 0.36, 0.0), bedN = TX(nBed, 0.36, 0.0);
        if (wr > 0.0) lay(g, gNr, bedC*(0.75+0.5*n1), bedN, wr);
        // the tread: packed dirt and small stones, leaves drifted over its edges and lying here and there down the middle
        float at = abs(vTrail), tw = 0.52 + (gn(w*1.3)-0.5)*0.6 + (gn(w*5.0)-0.5)*0.42 + (gn(w*13.0)-0.5)*0.22;
        tw += em*0.03; float trail = 1.0 - smoothstep(tw-mix(0.16,0.07,em), tw+mix(0.16,0.07,em), at + em*(fernH-0.14)*0.5);
        if (trail > 0.0) {
          vec3 dirt = texture2D(tTread, w*0.55).rgb*(0.72+0.5*gn(w*0.23)), dirtN = texture2D(nTread, w*0.55).rgb;
          float strew = smoothstep(0.52,0.72, gn(w*2.3+3.0)*0.62 + gn(w*7.0)*0.38 + smoothstep(0.1, tw, at)*0.22 - 0.05);
          lay(dirt, dirtN, lit, litN, strew*0.75); lay(dirt, dirtN, bedC*0.95, bedN, wr*0.8);
          if (em > 0.001) { vec3 nd = lit*vec3(0.5,0.31,0.24)*(0.7+0.5*gn(w*vec2(9.0,23.0))); dirt = mix(dirt, mix(nd, dirt*vec3(0.6,0.44,0.39), 0.5), em*0.95); }      // red-brown spruce needles, trodden dark
          lay(g, gNr, dirt, dirtN, trail);
        }
        float occ = mix(1.0, 0.42 + 0.72*gNr.z, nearK);                                  // the gaps between leaves and stones are dark
        g *= occ;
        // golden meadow with a mown grass path
        float sz = abs(vFx.z), gr = step(vFx.z, -0.0001);                       // negative = lush green meadow (Beauty Spot)
        if (sz > 0.001) { vec3 gold = mix(vec3(0.23,0.17,0.075), vec3(0.09,0.19,0.035), gr)*(0.55+0.9*gn(w*2.7))*(0.8+0.4*gn(w*0.4)); vec3 path = mix(vec3(0.2,0.17,0.045), vec3(0.09,0.17,0.04), gr)*(0.75+0.5*gn(w*4.0)); g = mix(g, mix(gold, path, trail), sz); }
        vec3 surf = g;
        if (vFx.y > 0.001) {                                   // cracked bedrock, lichen and quartz veins
          float lum = texture2D(tBed, w*0.19).g*0.6 + texture2D(tBed, w*0.71).g*0.4;
          vec3 bed = vec3(0.27,0.265,0.245)*(0.25+3.4*lum)*(0.7+0.5*gn(w*0.4)+0.2*gn(w*7.0));
          bed = mix(bed, moss*0.9, smoothstep(0.62,0.78,gn(w*1.1+7.0))*(0.3+0.4*gn(w*9.0)));
          bed *= 0.5 + 0.5*smoothstep(0.0,0.08, joint(vec2(w.x*0.42, w.y*0.7) + vec2(gn(w*1.3), gn(w*1.1+9.0))*0.22) + (gn(w*0.7)-0.4)*0.07);
          bed = mix(bed, vec3(0.7,0.69,0.66), (1.0-smoothstep(0.006,0.02,abs(fract(w.x*0.23+w.y*0.11+gn(w*0.45)*0.35+gn(w*2.1)*0.06)-0.5)))*smoothstep(0.62,0.8,gn(w*0.21+5.0))*vFx.w*0.4);
          float cover = smoothstep(0.34,0.46, gn(w*0.13+3.0)*0.55 + vFx.y*0.45);
          surf = mix(surf, bed, cover*vFx.y); gNr = mix(gNr, texture2D(nBed, w*0.71).rgb, cover*vFx.y);
        }
        if (vFx.w < -0.001) {                                  // Katahdin: granite rubble, crowberry mats, gravel tread
          vec3 stone = bedC*vec3(0.95,0.97,1.0)*(0.55+0.7*smoothstep(0.3,0.7,gn(w*2.1)));
          vec3 mat = vec3(0.022,0.045,0.016)*(0.45+1.1*gn(w*5.5))*(0.7+0.6*gn(w*1.4));
          vec3 ground = mix(stone, mat, smoothstep(0.40,0.52, gn(w*0.23+5.0)*0.62 + gn(w*1.1)*0.38));
          float wide = 1.0 - smoothstep(tw-0.02, tw+0.3, at + (gn(w*3.1)-0.5)*0.35);
          vec3 gravel = vec3(0.29,0.23,0.155)*(0.75+0.45*gn(w*0.9))*(0.65+0.7*gn(w*13.0));
          gravel = mix(gravel, stone*1.1, smoothstep(0.62,0.7,gn(w*2.6+7.0)));   // granite breaking through the tread
          surf = mix(surf, mix(ground, gravel, wide), -vFx.w); gNr = mix(gNr, bedN, -vFx.w*0.8);
        }
        if (vFx.x > 0.001) {                                   // wind-packed snow and ice
          surf = mix(surf, surf*vec3(0.75,0.6,0.5), vFx.x);
          float sn = smoothstep(0.4,0.56, gn(w*0.33)*0.55 + gn(w*1.7)*0.3 + gn(w*6.0)*0.15 + 0.04);
          surf = mix(surf, mix(vec3(0.72,0.76,0.84)*(0.88+0.2*gn(w*3.0)), texture2D(tSnow, w*0.3).rgb*0.86, uPhoto*0.8), sn*vFx.x);
          surf = mix(surf, vec3(0.55,0.63,0.75)*(0.85+0.25*gn(w*2.2)), trail*vFx.x); gNr = mix(gNr, vec3(0.5,0.5,0.5), sn*vFx.x*0.8);
        }
        if (uSnow > 0.001) {                                   // season's snow, packed to ice on the tread
          float sc = smoothstep(0.62-0.62*uSnow, 0.8-0.55*uSnow, gn(w*0.21)*0.55 + gn(w*1.3)*0.3 + gn(w*5.0)*0.15 - gNr.z*0.1 + 0.05);
          surf = mix(surf, mix(vec3(0.74,0.77,0.83)*(0.9+0.18*gn(w*3.0)), texture2D(tSnow, w*0.35).rgb*0.86, uPhoto*0.8), sc*(1.0-0.45*trail)); gNr = mix(gNr, vec3(0.5), sc*0.8);
        }
        diffuseColor.rgb *= surf*(0.86+0.28*gn(w*0.06));
        gN = gNr; gRough = 0.98 - 0.2*wr;
        if (uDapple > 0.001) {                               // small sun patches through the leaves, shimmering in the wind
          vec2 dq = w + uWindDir*uTime*0.28;
          float dap = gn(dq*2.1)*0.55 + gn(dq*5.3 - uTime*0.15)*0.3 + gn(dq*11.0 + uTime*0.4)*0.15;
          diffuseColor.rgb *= 1.0 - uDapple*0.12 + uDapple*0.36*smoothstep(0.52,0.7,dap);
        }
        // standing water: collects in the low, flat parts of the tread
        float pud = 0.0, damp = 0.0;
        if (uPool > 0.01) {
          float flatness = smoothstep(0.975, 0.996, WN.y);
          float depth = gn(w*0.62+13.0)*0.62 + gn(w*1.7)*0.26 + gn(w*4.1)*0.12 + trail*0.2 - 0.1;
          float th = 0.90 - 0.13*uPool;                 // only the deepest dips on the tread hold water
          pud = smoothstep(th-0.01, th+0.05, depth)*flatness*(1.0-vFx.x)*smoothstep(0.35,0.8,trail);
          damp = smoothstep(th-0.16, th+0.02, depth)*uPool;
          diffuseColor.rgb *= 1.0 - 0.3*damp - 0.3*pud;
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(gRough*(1.0-0.42*uWet)*(1.0-0.35*damp), 0.07, pud);`)
      .replace('#include <normal_fragment_maps>', `
        { vec2 tn = (gN.xy*2.0-1.0)*vec2(1.0,-1.0)*1.5*(0.25+0.75*nearK);
          vec2 lump = uDet > 0.5 ? vec2(gn(w*1.6+vec2(0.12,0.0))-gn(w*1.6-vec2(0.12,0.0)), gn(w*1.6+vec2(0.0,0.12))-gn(w*1.6-vec2(0.0,0.12))) * (1.0-trail) : vec2(0.0);
          normal = normalize(normal + (viewMatrix*vec4(tn.x - lump.x*1.4, 0.0, tn.y - lump.y*1.4, 0.0)).xyz*(1.0-pud));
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
      .replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n' + FARSHADE('0.2 + 0.8*smoothstep(0.5,0.72, gn(w*0.16+5.0)*0.6 + gn(w*0.7)*0.4)'))
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        if (pud > 0.001) {                                   // sky in the water; the screen pass adds the trees
          vec3 V = normalize(cameraPosition - vW);
          float F = clamp(0.1 + 1.4*pow(1.0-max(dot(pudN,V),0.0), 4.0), 0.0, 0.85)*pud;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, skyBase(reflect(-V,pudN))*uOpen, F);
          gl_FragColor.a = 2.0 + F;
        }`);
  });

  /* ---------- far terrain: a canopy of rounded crowns, each lit from its sunny side ---------- */
  const distant = (key, hole, inner, drop) => atmo(new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true }), key, (sh) => {
    sh.uniforms.uHole = hole;
    sh.vertexShader = 'uniform vec4 uHole; attribute float aForest; varying float vForest; varying vec3 vP;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vForest=aForest; vP=(modelMatrix*vec4(position,1.0)).xyz;
      if(vP.x>uHole.x-${inner}. && vP.x<uHole.z+${inner}. && vP.z>uHole.y-${inner}. && vP.z<uHole.w+${inner}.) transformed.y -= ${drop}.0;`);
    sh.fragmentShader = `uniform vec4 uHole; varying float vForest; varying vec3 vP;
      #define gn cs_n
      float crowns(vec2 p){ return pow(gn(p*0.17),0.8)*0.6 + gn(p*0.41+3.0)*0.4; }
    ` + sh.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if(vP.x>uHole.x+${inner}. && vP.x<uHole.z-${inner}. && vP.z>uHole.y+${inner}. && vP.z<uHole.w-${inner}.) discard;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float cd = distance(vP, cameraPosition); diffuseColor.rgb *= mix(1.0, mix(0.42, 1.0, smoothstep(420.0,1000.0,cd)), clamp(vForest,0.0,1.0)); float cw = max(vForest,0.0)*(1.0-smoothstep(900.0,5200.0,cd)), cr = crowns(vP.xz);
        { float fo = max(vForest, 0.0), stony = max(-vForest, 0.0); float c2 = gn(vP.xz*0.027+9.0), c3=gn(vP.xz*0.004), c4 = gn(vP.xz*0.0011+4.0);
          float c1 = mix(0.5, cr, 1.0-smoothstep(2500.0,9000.0,cd));
          diffuseColor.rgb *= mix(0.92+0.16*c2, (0.24+0.72*smoothstep(0.2,0.75,c1))*(0.78+0.44*c2), fo)*(0.8+0.4*c3);
          diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.82,0.95,1.05), vec3(1.16,1.05,0.8), c4), fo*0.8);
          float lum = dot(diffuseColor.rgb, vec3(0.3,0.59,0.11));
          vec3 fc = c2 < 0.45 ? vec3(2.3,0.8,0.35) : c2 < 0.62 ? vec3(2.2,1.4,0.35) : vec3(1.4,1.5,0.6);
          diffuseColor.rgb = mix(diffuseColor.rgb, lum*fc, uFall*fo*0.85);
          diffuseColor.rgb = mix(diffuseColor.rgb, lum*vec3(1.35,1.1,0.95)*(0.8+0.5*c1), uBare*fo*0.8*(1.0-0.8*smoothstep(0.5,0.68,gn(vP.xz*0.012+31.0))));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62,0.66,0.74)*(0.75+0.35*c1), uSnow*(0.75-0.4*fo));
          diffuseColor.rgb *= mix(1.0, (0.62+0.76*smoothstep(0.4,0.6,gn(vP.xz*0.3)))*(0.8+0.4*gn(vP.xz*0.07+4.0)), stony); }`)
      .replace('#include <normal_fragment_maps>', `if (cw > 0.01) { vec2 e = vec2(1.4,0.0); vec2 gd2 = vec2(crowns(vP.xz+e.xy)-cr, crowns(vP.xz+e.yx)-cr)*cw*3.4; normal = normalize(normal - (viewMatrix*vec4(gd2.x,0.0,gd2.y,0.0)).xyz); }`);
  });
  // the land beyond that: a picture and a relief map laid over it (src/vista.js). 'far' = to 19 km, 'hz' = the horizon, to 180 km
  const beyond = (key, pic, rel, map) => atmo(new THREE.MeshStandardMaterial({ roughness: 1 }), key, (sh) => {
    Object.assign(sh.uniforms, { tPic: VISTA[pic], tRel: VISTA[rel], uMap: VISTA[map], uHole: uHoleB, uRing: VISTA.uRing });
    sh.vertexShader = 'uniform vec4 uHole; attribute float aElev; varying float vElev; varying vec3 vP;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vElev=aElev; vP=(modelMatrix*vec4(position,1.0)).xyz; ${key === 'far' ? 'if(vP.x>uHole.x-90. && vP.x<uHole.z+90. && vP.z>uHole.y-90. && vP.z<uHole.w+90.) transformed.y -= 30.0;' : ''}`);
    sh.fragmentShader = 'uniform vec4 uHole, uMap, uRing; uniform sampler2D tPic, tRel; varying float vElev; varying vec3 vP;\n' + `
      #define gn cs_n
      float crowns(vec2 p){ return pow(gn(p*0.17),0.8)*0.6 + gn(p*0.41+3.0)*0.4; }
    ` + sh.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        ${key === 'far' ? 'if(vP.x>uHole.x+90. && vP.x<uHole.z-90. && vP.z>uHole.y+90. && vP.z<uHole.w-90.) discard;' : 'if (max(abs(vP.x-uRing.x), abs(vP.z-uRing.y)) < uRing.z) discard;'}`)
      .replace('#include <color_fragment>', `vec2 pu = vP.xz*uMap.xz + uMap.yw; vec4 rel = texture2D(tRel, pu); vec3 wN = vec3(rel.xy*2.0-1.0, 0.0).xzy; wN.y = sqrt(max(0.02, 1.0-dot(wN.xz,wN.xz)));
        diffuseColor.rgb = texture2D(tPic, pu).rgb; float cd = distance(vP, cameraPosition);
        { float fo = rel.z, leafy = fo*(1.0-rel.w); float c2 = gn(vP.xz*0.027+9.0), c3=gn(vP.xz*0.004), c4 = gn(vP.xz*0.0011+4.0);
          float c1 = mix(0.5, crowns(vP.xz), 1.0-smoothstep(2500.0,9000.0,cd));
          diffuseColor.rgb *= mix(0.92+0.16*c2, (0.24+0.72*smoothstep(0.2,0.75,c1))*(0.78+0.44*c2), fo)*(0.8+0.4*c3);
          diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.82,0.95,1.05), vec3(1.16,1.05,0.8), c4), fo*0.8);
          float lum = dot(diffuseColor.rgb, vec3(0.3,0.59,0.11));
          vec3 fc = c2 < 0.45 ? vec3(2.3,0.8,0.35) : c2 < 0.62 ? vec3(2.2,1.4,0.35) : vec3(1.4,1.5,0.6);
          diffuseColor.rgb = mix(diffuseColor.rgb, lum*fc, uFall*leafy*0.85);
          diffuseColor.rgb = mix(diffuseColor.rgb, lum*vec3(1.35,1.1,0.95)*(0.8+0.5*c1), uBare*leafy*0.8*(1.0-0.8*smoothstep(0.5,0.68,gn(vP.xz*0.012+31.0))));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62,0.66,0.74)*(0.75+0.35*c1), uSnow*(0.75-0.4*fo));
          diffuseColor.rgb = mix(diffuseColor.rgb, lum*vec3(1.3,1.08,0.68), uBare*(1.0-fo)*0.55*step(0.0, 0.03 + diffuseColor.g - diffuseColor.b)); }`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix*vec4(wN,0.0)).xyz);');
  });
  M.mid = distant('mid', uHole, 14, 4);
  M.far = beyond('far', 'tFar', 'nFar', 'uFar'); M.hz = beyond('hz', 'tHz', 'nHz', 'uHz');
  return M;
}

/* ---------- distant trees: pictures of the real 3D trees, taken from eight sides at start-up ---------- */
export const VIEWS = 8, COLS = 16; export let ROWS = 16;
export function bakeTrees(renderer, S, M, size) {
  ROWS = Math.ceil(Object.values(S).reduce((q, s) => Math.max(q, ...(s?.v || []).map((v) => v.cell + 1)), 0) * VIEWS / COLS); const H = size / COLS * 2 * ROWS;
  const opt = { type: THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, anisotropy: 4 }, col = new THREE.WebGLRenderTarget(size, H, opt), nor = new THREE.WebGLRenderTarget(size, H, opt);
  const cw = size / COLS, ch = H / ROWS, cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100), sc = new THREE.Scene(), mats = new Map();
  const bake = (name, mode) => {
    const k = name + mode; if (mats.has(k)) return mats.get(k); const u = M[name].userData, leaf = u.bake === 'leaf';
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: u.map }, al: { value: u.nrm || u.map } }, vertexShader: 'attribute vec3 color; varying vec2 vU; varying vec3 vN, vC; void main(){ vU=uv; vN=normal; vC=color; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `uniform sampler2D map, al; varying vec2 vU; varying vec3 vN, vC; void main(){ ${leaf ? 'if (texture2D(al,vU).g < 0.36) discard;' : ''} ${mode ? `vec3 q = normalize(vN); q.y = max(q.y, 0.0); q /= abs(q.x) + q.y + abs(q.z) + 0.0001; gl_FragColor = vec4(q.x*0.5+0.5, q.z*0.5+0.5, vC.g, ${leaf ? '0.0' : '1.0'});` : 'gl_FragColor = vec4(sqrt(texture2D(map,vU).rgb*vC), 1.0);'} }` });
    mats.set(k, m); return m;
  };
  const old = renderer.getRenderTarget(), oc = new THREE.Color(), oa = renderer.getClearAlpha(); renderer.getClearColor(oc); const ac = renderer.autoClear; renderer.autoClear = false;
  const dims = [];
  for (const mode of [0, 1]) {
    const rt = mode ? nor : col; renderer.setClearColor(mode ? new THREE.Color().setRGB(0.5, 0.5, 0.8) : 0x000000, 0); rt.scissorTest = false; rt.viewport.set(0, 0, size, H); renderer.setRenderTarget(rt); renderer.clear();
    for (const s of Object.values(S)) if (s.imp) for (const v of s.v) { if (v.same) continue;
      const wd = v.reach * 1.02, ht = v.h + 0.1; dims[v.cell] = [wd * 2, ht]; cam.left = -wd; cam.right = wd; cam.bottom = 0; cam.top = ht; cam.updateProjectionMatrix();
      const ms = v.lods[v.lods.length - 1].map((p) => new THREE.Mesh(p.geo, bake(p.mat, mode))); ms.forEach((m) => { m.frustumCulled = false; sc.add(m); });
      for (let k = 0; k < VIEWS; k++) {
        const a = k / VIEWS * Math.PI * 2, id = v.cell * VIEWS + k, x = (id % COLS) * cw, y = Math.floor(id / COLS) * ch; cam.position.set(Math.sin(a) * 50, 0, Math.cos(a) * 50); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
        // nothing behind the leaves: colour comes out multiplied by coverage and is divided again when drawn, so no edge ever turns dark
        rt.viewport.set(x + 1, y + 1, cw - 2, ch - 2); rt.scissor.set(x + 1, y + 1, cw - 2, ch - 2); rt.scissorTest = true; renderer.setRenderTarget(rt);
        renderer.render(sc, cam);
      }
      ms.forEach((m) => sc.remove(m));
    }
  }
  for (const m of mats.values()) m.dispose();
  renderer.setRenderTarget(old); renderer.setClearColor(oc, oa); renderer.autoClear = ac;
  return { col, nor, dims };
}
export function impostorMaterial(B) {
  return atmo(new THREE.MeshStandardMaterial({ roughness: 0.95, alphaTest: 0.4, alphaToCoverage: true, side: THREE.DoubleSide, map: B.col.texture }), 'impostor', (sh) => {
    Object.assign(sh.uniforms, { uImp, tNor: { value: B.nor.texture }, });
    sh.vertexShader = `float cs_h(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(0.0671106,0.0058371)))); } uniform float uImp, uLodK; attribute vec4 iA, iB; attribute vec3 iC; varying vec4 vCell; varying vec3 vTint, vRest; varying float vF, vW2; varying vec2 vRot;
    ` + sh.vertexShader.replace('#include <uv_vertex>', '').replace('#include <begin_vertex>', `
      vec2 tc = cameraPosition.xz - iA.xz; float dc = length(tc), th = atan(tc.x, tc.y), k = (th - iA.w)/6.2831853*${VIEWS}.0; k = mod(k + ${VIEWS * 4}.0, ${VIEWS}.0);
      float k0 = floor(k), k1 = mod(k0+1.0, ${VIEWS}.0); vF = smoothstep(0.35,0.65,fract(k)); bool farT = iB.w < 0.0;      // iB.w: where the grown plant hands over to its picture; negative for the woods beyond the mapped plants
      float e0 = uImp - 46.0*cs_h(floor(iA.xz*3.0)), edge = smoothstep(e0 - 9.0, e0, dc); float w0 = -iB.w; bool strip = w0 > 9999.0; if (strip) w0 -= 10000.0;
      // the ring of real patches ends at uImp, along the trail at 400 m; from there the woods beyond show the same trees. Further out they thin, one by one
      if (strip) { e0 = 400.0 - 40.0*cs_h(floor(iA.xz*3.0)); edge = smoothstep(e0 - 14.0, e0, max(abs(cameraPosition.x - iA.x), abs(cameraPosition.z - iA.z))); }
      vW2 = farT ? edge*(1.0 - smoothstep(w0*0.86, w0, dc)) : clamp((dc - iB.w*uLodK*0.84)/(iB.w*uLodK*0.16), 0.0, 1.0)*(iB.y < 3.2 ? 1.0 - edge : 1.0);
      if (!farT) { float b0 = 400.0 - 40.0*cs_h(floor(iA.xz*3.0)); vW2 *= 1.0 - smoothstep(b0 - 14.0, b0, max(abs(cameraPosition.x - iA.x), abs(cameraPosition.z - iA.z))); }
      vec2 q = position.xy; vec2 c = vec2(q.x+0.5, q.y); vec2 A = vec2(mod(iB.z*${VIEWS}.0+k0, ${COLS}.0), floor((iB.z*${VIEWS}.0+k0)/${COLS}.0)), B2 = vec2(mod(iB.z*${VIEWS}.0+k1, ${COLS}.0), floor((iB.z*${VIEWS}.0+k1)/${COLS}.0));
      vec2 sz = vec2(${COLS}.0, ${ROWS}.0); c = mix(vec2(0.012,0.006), vec2(0.988,0.994), c); vCell = vec4((A+c)/sz, (B2+c)/sz);
      vec3 rt = vec3(cos(th),0.0,-sin(th)); vec3 transformed = iA.xyz + rt*(q.x*iB.x*(1.0 + 0.35*smoothstep(170.0, 520.0, dc))) + vec3(0.0, q.y*iB.y, 0.0); vRest = iA.xyz + vec3(q.x*2.0, q.y*iB.y, 0.0); if (vW2 <= 0.0) transformed = iA.xyz;
      vTint = iC; vRot = vec2(cos(iA.w), sin(iA.w));`);
    sh.fragmentShader = `uniform sampler2D tNor; vec4 unp(vec4 t){ return vec4(min(t.rgb/max(t.a, 0.06), 1.0), t.a); } varying vec4 vCell; varying vec3 vTint, vRest; varying float vF, vW2; varying vec2 vRot;
    ` + sh.fragmentShader.replace('#include <map_fragment>', `
        float ig = ${IGN}; if (ig >= vW2 + 0.001) discard; vec2 cu = vF > 0.5 ? vCell.zw : vCell.xy; vec4 tx = unp(texture2D(map, vCell.xy)), nx = texture2D(tNor, vCell.xy);
        if (vF > 0.01) { vec4 ty = unp(texture2D(map, vCell.zw)), ny = texture2D(tNor, vCell.zw); float wa = tx.a*(1.0-vF), wb = ty.a*vF, ww = max(wa+wb, 0.001); tx = vec4((tx.rgb*wa + ty.rgb*wb)/ww, mix(tx.a, ty.a, vF)); nx = mix(nx, ny, wb/ww); }      // walking round a tree, one picture melts into the next
        diffuseColor.rgb = tx.rgb*tx.rgb*vTint*(1.0 + 0.55*smoothstep(80.0,420.0,distance(vW,cameraPosition))); { vec2 t2 = vCell.xy*vec2(textureSize(map,0)); vec2 dx=dFdx(t2), dy=dFdy(t2); diffuseColor.a = tx.a*(1.0 + max(0.0, 0.5*log2(max(dot(dx,dx),dot(dy,dy))))*0.3); }
        float leafy = 1.0 - smoothstep(0.4,0.6,nx.a/max(tx.a,0.05)), broad = step(0.5, vHard), snw = 0.0;`)
      .replace('#include <color_fragment>', `
        { float l = dot(diffuseColor.rgb, vec3(0.3,0.59,0.11)); float h = cs_h(floor(vRest.xz*0.34));
          vec3 fallC = h < 0.3 ? vec3(3.0,0.62,0.22) : h < 0.55 ? vec3(3.0,1.4,0.2) : h < 0.8 ? vec3(2.7,2.0,0.3) : vec3(1.7,0.95,0.45);
          float bl = leafy*broad; diffuseColor.rgb = mix(diffuseColor.rgb, l*fallC, uFall*bl*0.92); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.35,1.4,0.85), uFresh*bl);
          if (uBare > 0.01 && bl > 0.5) { if (cs_h(floor(cu*vec2(textureSize(map,0))*0.5)) < uBare*0.72) discard; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085,0.07,0.058), uBare); }
          snw = uSnow*0.4*leafy*(1.0-uBare*broad); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6,0.65,0.73), snw); }`)
      .replace('#include <normal_fragment_begin>', `vec2 oq = nx.rg*2.0-1.0; vec3 on = normalize(vec3(oq.x, max(0.02, 1.0-abs(oq.x)-abs(oq.y)), oq.y)); vec3 normal = normalize((viewMatrix*vec4(on.x*vRot.x + on.z*vRot.y, on.y, on.z*vRot.x - on.x*vRot.y, 0.0)).xyz); vec3 nonPerturbedNormal = normal;`)
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
          #if NUM_DIR_LIGHTS > 0
          { leafy *= 1.0 - min(1.0, snw*2.4);      // snow on a branch does not glow like a leaf
            float back = max(dot(-geometryViewDir, directLight.direction), 0.0); reflectedLight.directDiffuse += directLight.color*diffuseColor.rgb*vec3(1.55,1.35,0.35)*(0.07 + 0.3*back*back*back)*leafy; reflectedLight.indirectDiffuse += diffuseColor.rgb*vec3(1.4,1.25,0.35)*uSunCol*uGlow*0.8*leafy; }
          #endif
          { float fz = uForest*smoothstep(uShR-9.0, uShR-1.0, distance(vW, cameraPosition)); float occ = mix(0.35, 0.24 + 0.76*smoothstep(0.55, 0.98, nx.b), leafy); float fs = mix(1.0, occ, fz); reflectedLight.directDiffuse *= fs; reflectedLight.directSpecular *= fs; }`);
    // conifers and bare snags keep their colour all year: the tree's own number says which it is
    sh.vertexShader = 'varying float vHard;\n' + sh.vertexShader.replace('vTint = iC;', 'vTint = iC; vHard = iB.z < BROAD_CELLS ? 1.0 : 0.0;').replace('BROAD_CELLS', B.broad.toFixed(1)); sh.fragmentShader = 'varying float vHard;\n' + sh.fragmentShader;
  });
}
