// Creeks across the trail: a bed sunk into the ground, flowing water with foam and glints, stepping stones and boulders.
// Streams near a named waterfall run as white cascades with spray. Built when you are about 230 m away, removed after you pass.
import * as THREE from 'three';
import { ATM, SKY_GLSL, atmo } from './sky.js';
import { pads, nearest } from './world.js';
import { rng, clamp, smooth } from './util.js';
import { photo } from './build.js';

// Water you can see through: clear and pale over the shallows, tea-brown where it is deep, sky and trees on top, white where it falls or parts round a rock.
const WATER_VERT = `attribute vec2 aW; varying vec2 vUv; varying vec3 vW; varying vec2 vF; uniform float uTime, uFlow; void main(){ vUv = uv; vF = aW; vec3 p = position; p.y += aW.x*0.025*sin(uv.y*9.0 - uTime*uFlow*5.0 + uv.x*4.0); vec4 w = modelMatrix*vec4(p,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;
const WATER_FRAG = `${SKY_GLSL}
varying vec2 vUv; varying vec3 vW; varying vec2 vF; uniform float uFlow, uFoam;
void main(){
  float across = vUv.x*2.0 - 1.0, edge = 1.0 - abs(across), depth = smoothstep(0.02, 0.85, edge), steep = vF.y;
  float t = uTime*uFlow*(1.0 + steep*1.4), v = vUv.y, x = across*1.6;
  float a1 = cs_n(vec2(x*3.0, v*2.6 - t*1.5)), a2 = cs_n(vec2(x*3.0 + 0.16, v*2.6 - t*1.5)), a3 = cs_n(vec2(x*3.0, v*2.6 + 0.16 - t*1.5));
  float b1 = cs_n(vec2(x*8.0 + 5.0, v*6.0 - t*2.6)), b2 = cs_n(vec2(x*8.0 + 5.3, v*6.0 - t*2.6)), b3 = cs_n(vec2(x*8.0 + 5.0, v*6.0 + 0.3 - t*2.6));
  float amp = 0.55 + 0.9*uFoam + steep;
  vec3 N = normalize(vec3((a1-a2)*2.0 + (b1-b2)*0.7, 1.0/amp, (a1-a3)*2.0 + (b1-b3)*0.7));
  vec3 V = normalize(cameraPosition - vW); float F = 0.025 + 0.975*pow(1.0 - max(dot(N,V), 0.0), 5.0); vec3 R = reflect(-V, N); R.y = abs(R.y);
  float day = (0.05 + 0.95*(1.0-uNight))*(1.0 - 0.45*uRain), tree = cs_n(R.xz/(R.y + 0.25)*3.0);
  vec3 refl = mix(vec3(0.05,0.075,0.035)*day, skyBase(vec3(R.x, R.y + 0.05, R.z))*0.8, smoothstep(0.35, 0.75, R.y*0.7 + tree*0.35));       // sky between the trees
  float absorb = depth*(0.3 + 0.22*(1.0 - V.y)); vec3 tint = vec3(0.075,0.085,0.045)*day;
  float px = fwidth(x), s1 = mix(cs_n(vec2(x*13.0, v*1.3 - t*3.2)), 0.5, smoothstep(0.02, 0.06, px)), s2 = mix(cs_n(vec2(x*27.0 + 3.0, v*3.0 - t*5.0)), 0.5, smoothstep(0.01, 0.03, px));      // fine streaks fade out before they get thinner than a pixel
  float streak = s1*0.6 + s2*0.4;
  float foam = smoothstep(0.62, 0.9, a1*0.55 + b1*0.5)*(0.05 + uFoam*0.75) + vF.x*smoothstep(0.35, 0.75, b1*0.6 + a1*0.5)*1.1 + steep*(smoothstep(0.38, 0.72, streak + 0.16*b1)*0.95 + 0.12) + (1.0 - smoothstep(0.0, 0.1, edge + (b1-0.5)*0.12))*0.22*(0.4 + uFoam);
  foam = clamp(foam, 0.0, 1.0);
  float a = 1.0 - (1.0 - F*0.9)*(1.0 - absorb); vec3 col = (refl*F*0.9 + tint*absorb*(1.0 - F*0.9))/max(a, 0.02);
  float sg = max(dot(R, uSunDir), 0.0), glint = (pow(sg, 300.0)*9.0 + pow(sg, 50.0)*0.25)*(1.0-uNight)*(1.0-uRain); col += uSunCol*glint/max(a, 0.12); a = max(a, min(1.0, glint));
  vec3 white = vec3(0.74,0.79,0.8)*(0.02 + 0.645*day)*(0.62 + 0.3*b1 + 0.3*streak*steep); col = mix(col, white, foam); a = mix(a, 0.94, foam);
  gl_FragColor = vec4(atmosphere(col, vW, cameraPosition), a*smoothstep(0.0, 0.05 + steep*0.1, edge - steep*0.22*cs_n(vec2(v*4.0 - t*0.6, across*3.0))));
}`;
// the bed: river pebbles seen through moving water, lines of light where the sun gets in, and a wet dark margin up the banks
let bedMat = null;
function bedMaterial() {
  if (bedMat) return bedMat; const T = photo('tpebble');
  bedMat = atmo(new THREE.MeshStandardMaterial({ roughness: 0.55, map: T?.[0] || null, normalMap: T?.[1] || null, color: T ? 0xffffff : 0x5c5648, transparent: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -30, vertexColors: true }), 'creekbed', (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
      float wd = vColor.r;                                   // depth of water above, 0 at the edge
      #ifdef USE_MAP
        vec2 bu = vMapUv + wd*0.035*(vec2(cs_n(vW.xz*3.0 + uTime*0.9), cs_n(vW.zx*3.0 - uTime*0.8)) - 0.5); diffuseColor.rgb *= texture2D(map, bu).rgb;
      #endif
      `).replace('#include <color_fragment>', `diffuseColor.a = vColor.g; diffuseColor.rgb *= mix(vec3(0.62,0.6,0.55), vec3(0.72,0.78,0.62), smoothstep(0.0, 0.5, wd));`)
      .replace('#include <emissivemap_fragment>', `{ vec2 q = vW.xz*2.2; float c1 = abs(cs_n(q + uTime*0.35) - 0.5), c2 = abs(cs_n(q*1.7 - uTime*0.42 + 9.0) - 0.5); float ca = pow(1.0 - clamp((c1 + c2)*2.6, 0.0, 1.0), 4.0)*smoothstep(0.05, 0.4, wd); totalEmissiveRadiance += diffuseColor.rgb*uSunCol*ca*0.85*(1.0-uNight)*(1.0-uRain); }`);
  }); return bedMat;
}
const never = new Map();                                    // the forest's scanned rocks, set to never fade out
function rockParts(world, name, vi, lod) { const v = world.species?.[name]?.v; if (!v) return []; const k = name + vi + lod; if (!never.has(k)) { const L = v[vi % v.length].lods, l = L[Math.min(lod, L.length - 1)]; never.set(k, l.map(({ geo, mat }) => { const g = geo.clone(), a = g.attributes.aLod; if (a) for (let i = 0; i < a.count; i++) a.setXY(i, 0, 0); return { geo: g, mat }; })); } return never.get(k); }

export function makeCreeks({ dry, scene, D, groundH, world, getS, getDir, points, falls, dotTex }) {
  const live = new Map(), L = 44, N = 84;
  const cascade = (e) => /falls|cascade/i.test(e.name || '') || falls.some(([m]) => Math.abs(m - e.m) < 0.7);

  function build(e) {
    const R = rng(Math.floor(e.m * 100) + 5), P0 = D.pathPos(e.s, {}), a = D.pathPos(Math.max(0, e.s - 3), {}), b = D.pathPos(Math.min(D.TOTAL_M, e.s + 3), {});
    const tl = Math.hypot(b.x - a.x, b.z - a.z) || 1, tx = (b.x - a.x) / tl, tz = (b.z - a.z) / tl;
    for (const q of pads) if (!q.shape && !q.carve && !q.clear && Math.hypot(q.x - P0.x, q.z - P0.z) < q.r + 26) return null;   // shelters and roads keep their ground
    // the stream runs down the fall line where there is one, otherwise straight across the trail
    const gx = groundH(P0.x + 6, P0.z) - groundH(P0.x - 6, P0.z), gz = groundH(P0.x, P0.z + 6) - groundH(P0.x, P0.z - 6), gl = Math.hypot(gx, gz);
    let fx = tz, fz = -tx;
    if (R() < 0.5) { fx = -fx; fz = -fz; }
    const known = e.head !== undefined;                       // the mapped stream: which way it flows, and how big it is
    if (known) { const h = e.head * Math.PI / 180; fx = Math.sin(h); fz = -Math.cos(h); if (Math.abs(fx * tx + fz * tz) > 0.86) { const s = fx * -tz + fz * tx >= 0 ? 1 : -1; fx = fx * 0.4 - tz * s; fz = fz * 0.4 + tx * s; const l = Math.hypot(fx, fz); fx /= l; fz /= l; } }
    else if (gl > 0.5) {
      const dx = -gx / gl, dz = -gz / gl;
      if (Math.abs(dx * tx + dz * tz) < 0.7) { fx = dx; fz = dz; } else { const s = (-tz * -gx + tx * -gz) >= 0 ? 1 : -1; fx = -tz * s; fz = tx * s; }
    }
    const cas = cascade(e), A = 1.8 + R() * 2, ph = R() * 6.28, baseW = known ? [0.55, 0.62, 1.25, 2.3, 3.6][Math.min(4, e.order)] * (cas ? 1.4 : 1) * (0.85 + R() * 0.35) : (cas ? 1.5 : 0.95) + R() * 0.9;
    const cx = [], cz = [], g = [], hw = [], wy = [];
    let nx = -fz, nz = fx; const mid = N >> 1, sink = () => { let lo = 1e9; for (let i = 0; i < mid; i++) lo = Math.min(lo, g[i]); return g[mid] - lo; };      // how deep the crossing would be dug to let the water run down to it
    // a mapped stream keeps to the floor of its real ravine: from the crossing, step both ways to the lowest ground ahead
    let line = null; const follow = () => { const arm = (sx, sz) => { const o = []; let x = P0.x, z = P0.z, a = Math.atan2(sx, sz); for (let i = 0; i < 12; i++) { let bc = 1e9, bx = 0, bz = 0, ba = a; for (const da of [0, -0.16, 0.16, -0.34, 0.34, -0.55, 0.55]) { const q = a + da, X = x + Math.sin(q) * 2, Z = z + Math.cos(q) * 2, n = nearest(X, Z, 12), c = groundH(X, Z) + Math.abs(da) * 0.16 + (i > 1 && n && n.d < 3 ? (3 - n.d) * 0.5 : 0); if (c < bc) { bc = c; bx = X; bz = Z; ba = q; } } x = bx; z = bz; a = ba; o.push([x, z]); } return o; };
      const C = new THREE.CatmullRomCurve3([...arm(-fx, -fz).reverse(), [P0.x, P0.z], ...arm(fx, fz)].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'); line = C.getSpacedPoints(N); };
    const lay = () => { cx.length = cz.length = g.length = hw.length = 0; if (known) follow(); for (let i = 0; i <= N; i++) {
      if (line) { const u = L * i / N; cx.push(line[i].x); cz.push(line[i].z); g.push(groundH(cx[i], cz[i])); hw.push(baseW * (1 + 0.24 * Math.sin(u * 0.57 + ph) + 0.12 * Math.sin(u * 1.9 + ph * 2))); continue; }
      const u = -L / 2 + (L * i) / N, m = A * (Math.sin(0.17 * u + ph) - Math.sin(ph));
      cx.push(P0.x + fx * u + nx * m); cz.push(P0.z + fz * u + nz * m);
      g.push(groundH(cx[i], cz[i])); hw.push(baseW * (1 + 0.26 * Math.sin(u * 0.57 + ph) + 0.12 * Math.sin(u * 1.9 + ph * 2)));
    } };
    const flip = () => { fx = -fx; fz = -fz; nx = -nx; nz = -nz; lay(); };
    lay(); { const a0 = sink(); if (a0 > 0.4) { flip(); if (sink() > a0) flip(); } } const least = g[mid] - 0.22 - 0.7;                    // let it run the other way if that suits the ground better, and never cut a pit across the trail
    let drop = 0;
    for (let i = 0; i <= N; i++) {
      const target = g[i] - 0.22;
      wy.push(i === 0 ? target : Math.min(target, wy[i - 1] - 0.006)); if (i <= mid && wy[i] < least) wy[i] = least + (mid - i) * 0.006;
      if (i) drop += Math.max(0, g[i - 1] - g[i]);
    }
    // where it falls, it falls in steps: pools held behind ledges
    const steep0 = drop / L, ledge = new Float32Array(N + 1); if (steep0 > 0.055 || cas) { const n = clamp(Math.round((wy[0] - wy[N]) / (cas ? 0.6 : 0.24)), 2, 17), tops = []; for (let k = 1; k < n; k++) { let q = Math.round(N * (k + (R() - 0.5) * 0.45) / n); if (Math.abs(q - N / 2) < 7) q = q < N / 2 ? Math.round(N / 2) - 7 : Math.round(N / 2) + 7; if (!tops.length || q > tops[tops.length - 1] + 2) tops.push(q); } const y0 = wy.slice(); let k = 0, a0 = 0; for (let i = 0; i <= N; i++) { while (k < tops.length && i > tops[k]) { a0 = tops[k]; k++; } const e = k < tops.length ? tops[k] : N, lip = y0[Math.min(N, a0)], next = y0[e], hold = i - a0; wy[i] = a0 === 0 && k === 0 ? y0[0] - (y0[0] - Math.max(next, y0[0] - 0.04)) * (i / Math.max(1, e)) : next + (hold <= 2 ? (lip - next) * (1 - hold / 2) : 0) - 0.002 * i; if (i) { wy[i] = Math.min(wy[i], wy[i - 1] - 0.002); ledge[i] = clamp((wy[i - 1] - wy[i]) * 3.2, 0, 1); } } }
    const slope = clamp(drop / L, 0, 0.5), flow = clamp(0.9 + slope * 5, 0.9, 3.6) * (cas ? 1.5 : 1), foamK = clamp(slope * 3.5 + (cas ? 0.55 : 0.05), 0.05, 1);
    const minX = Math.min(...cx) - 6, maxX = Math.max(...cx) + 6, minZ = Math.min(...cz) - 6, maxZ = Math.max(...cz) + 6;
    const pad = {
      x: P0.x, z: P0.z, r: 0, d: 9,
      avoid(x, z, m) { pad.d = 9; pad.shape(x, z, 0, true); return pad.d < 1.25 + m / baseW; },                                       // nothing grows in the water
      under(x, z, h) { pad.d = 9; const q = pad.shape(x, z, h, true); return q - 0.75 * (1 - smooth(0.95, 1.3, pad.d)); },         // the terrain mesh stays well below the bed that is drawn over it
      shape(x, z, h, raw) {
        if (x < minX || x > maxX || z < minZ || z > maxZ) return h;
        let best = 1e9, bw = 0, bh = 1;
        const iu = Math.round(((x - P0.x) * fx + (z - P0.z) * fz + L / 2) / L * N), wd = line ? N : 11; for (let i = Math.max(0, iu - wd), e = Math.min(N, iu + wd); i < e; i++) {
          const ax = cx[i], az = cz[i], bx = cx[i + 1] - ax, bz = cz[i + 1] - az, t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz), 0, 1);
          const d2 = (x - ax - bx * t) ** 2 + (z - az - bz * t) ** 2;
          if (d2 < best) { best = d2; bw = wy[i] + (wy[i + 1] - wy[i]) * t; bh = hw[i] + (hw[i + 1] - hw[i]) * t; }
        }
        const d = Math.sqrt(best); pad.d = d / bh;
        if (d > bh + 1.9) return h;
        pad.w = bw; const bed = d < bh ? bw - 0.36 * (1 - smooth(bh * 0.15, bh, d)) : bw + 0.1 * smooth(bh, bh + 1.9, d);
        const g = h + (bed - h) * (1 - smooth(bh * 0.85, bh + 1.9, d)); if (raw || pad.raw || d > bh * 1.15) return g;
        const off = Math.abs(-(x - P0.x) * tz + (z - P0.z) * tx); return off < 1.1 && !e.bridge ? Math.max(g, bw + 0.045 - 0.4 * smooth(0.55, 1.1, off)) : g;      // stepping stones carry the trail over
      }
    };
    pad.wetAt = (x, z) => { if (x < minX || x > maxX || z < minZ || z > maxZ) return null; pad.d = 9; const raw = pad.raw; pad.raw = true; pad.shape(x, z, 0, true); pad.raw = raw; return pad.d < 1 ? pad.w : null; };
    pads.push(pad);
    const added = [pad];
    for (let i = 0; i <= N; i += 4) { const q = { x: cx[i], z: cz[i], y: wy[i], r: hw[i] + 1.5, clear: true }; pads.push(q); added.push(q); }
    world.refresh(added);
    const PP = D.pathPos(getS(), {}); world.update(PP.x, PP.z, getS(), 1); world.update(PP.x, PP.z, getS(), 25); world.compose(PP.x, PP.z);

    // rocks first, because the water foams round them: scanned boulders in and beside the stream, flat slabs where the trail crosses
    const stones = [], dirAt = (i) => { const j0 = Math.max(0, i - 1), j1 = Math.min(N, i + 1), a = cx[j1] - cx[j0], c = cz[j1] - cz[j0], l = Math.hypot(a, c) || 1; return [a / l, c / l]; };
    for (let i = 0; i < 46; i++) { const k = Math.floor(R() * (N + 1)), [ux, uz] = dirAt(k), side = (R() - 0.5) * 2.9 * hw[k], rx = cx[k] - uz * side, rz = cz[k] + ux * side, s = 0.09 + R() * R() * 0.46, along = (rx - P0.x) * tx + (rz - P0.z) * tz, off = Math.abs(-(rx - P0.x) * tz + (rz - P0.z) * tx); if (off < 1.1 + s && Math.abs(along) < hw[k] + 3) continue; stones.push({ x: rx, y: Math.max(groundH(rx, rz), wy[k] - 0.3) + s * 0.12, z: rz, s, ry: R() * 6.28, kind: R() < 0.6 ? 'mossrock' : 'rock', v: Math.floor(R() * 4), tilt: (R() - 0.5) * 0.5, wet: Math.abs(side) < hw[k] * 0.95 }); }
    for (let i = 1; i <= N; i++) if (ledge[i] > 0.35 && ledge[i] > ledge[i - 1]) for (let k = 0; k < 4; k++) { const [ux, uz] = dirAt(i), side = (k / 3 - 0.5) * 2 * hw[i] * 1.05 + (R() - 0.5) * 0.25, x = cx[i] - uz * side - ux * 0.25, z = cz[i] + ux * side - uz * 0.25; if (Math.abs(-(x - P0.x) * tz + (z - P0.z) * tx) < 1.3) continue; stones.push({ x, y: wy[Math.max(0, i - 1)] - 0.16 + R() * 0.1, z, s: 0.24 + R() * 0.2, ry: R() * 6.28, kind: 'mossrock', v: Math.floor(R() * 4), tilt: 0.1, wet: true }); }       // the rocks that make each ledge
    let bestI = 0, bd = 1e9; for (let i = 0; i <= N; i++) { const d = Math.hypot(cx[i] - P0.x, cz[i] - P0.z); if (d < bd) { bd = d; bestI = i; } }
    if (!e.bridge) for (let k = -4; k <= 4; k++) { const x = P0.x + tx * k * 0.72 + (R() - 0.5) * 0.16, z = P0.z + tz * k * 0.72 + (R() - 0.5) * 0.16, dd = Math.hypot(x - cx[bestI], z - cz[bestI]); if (dd < hw[bestI] * 1.2) stones.push({ x, y: wy[bestI] - 0.05, z, s: 0.33 + R() * 0.07, ry: R() * 6.28, flat: true, kind: 'slab', v: Math.floor(R() * 2), tilt: 0, wet: true }); }
    // the water and its bed: two ribbons, uv = across (0..1) and metres along
    const NV = 12, pos = [], uv = [], aW = [], idx = [], bp = [], bu = [], bc = [], bi = [], BV = 12; let run = 0; pad.raw = true;
    for (let i = 0; i <= N; i++) {
      const [ux, uz] = dirAt(i); if (i) run += Math.hypot(cx[i] - cx[i - 1], cz[i] - cz[i - 1]);
      for (let j = 0; j <= NV; j++) { const q = (j / NV * 2 - 1) * hw[i] * 1.12, x = cx[i] - uz * q, z = cz[i] + ux * q; let f = Math.max(ledge[i], (ledge[Math.max(0, i - 1)] || 0) * 0.8, (ledge[Math.max(0, i - 2)] || 0) * 0.55) * 0.9; for (const o of stones) if (o.wet) { const dx = x - o.x, dz = z - o.z, al = dx * ux + dz * uz, ac = Math.abs(-dx * uz + dz * ux), d = Math.hypot(dx, dz) - o.s * 0.75; f = Math.max(f, 1 - smooth(0, 0.2, d), al > 0 ? (1 - smooth(0, o.s * 4, al)) * (1 - smooth(o.s * 0.3, o.s, ac)) * 0.75 : 0); } pos.push(x, wy[i], z); uv.push(j / NV, run * 0.55); aW.push(clamp(f, 0, 1), ledge[i]); if (i && j) { const w = NV + 1, k = i * w + j; idx.push(k - w - 1, k - 1, k - w, k - w, k - 1, k); } }
      for (let j = 0; j <= BV; j++) { const u = (j / BV * 2 - 1) * 1.55, q = u * hw[i], au = Math.abs(u), x = cx[i] - uz * q, z = cz[i] + ux * q, dep = au < 1 ? 0.36 * (1 - smooth(0.15, 1, au)) : 0; bp.push(x, Math.max(groundH(x, z), wy[i] - 0.36) + 0.015, z); bu.push(q / 1.3, run / 1.3); bc.push(clamp(dep / 0.36, 0, 1), 1 - smooth(1.08, 1.5, au), 0); if (i && j) { const w = BV + 1, k = i * w + j; bi.push(k - w - 1, k - 1, k - w, k - w, k - 1, k); } }
    }
    pad.raw = false;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('aW', new THREE.Float32BufferAttribute(aW, 2)); geo.setIndex(idx);
    const mat = new THREE.ShaderMaterial({ uniforms: { ...ATM, uFlow: { value: flow * 0.6 }, uFoam: { value: foamK } }, vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat); mesh.renderOrder = 4; mesh.frustumCulled = false; scene.add(mesh);
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bg.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3)); bg.setIndex(bi); bg.computeVertexNormals(); { const n = bg.attributes.normal; if (n.getY(n.count >> 1) < 0) { for (let i = 0; i < n.array.length; i++) n.array[i] *= -1; for (let i = 0; i < bi.length; i += 3) { const q = bi[i]; bi[i] = bi[i + 1]; bi[i + 1] = q; } bg.setIndex(bi); } }
    const bed = new THREE.Mesh(bg, bedMaterial()); bed.receiveShadow = true; bed.renderOrder = 2; bed.frustumCulled = false; scene.add(bed);
    const rocks = new THREE.Group(), o = new THREE.Object3D(), sets = new Map(); for (const s of stones) { const k = s.kind + s.v; if (!sets.has(k)) sets.set(k, []); sets.get(k).push(s); }
    for (const l of sets.values()) for (const { geo: g, mat: m } of rockParts(world, l[0].kind, l[0].v, 1)) { const im = new THREE.InstancedMesh(g, world.M[m], l.length); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(l.length * 3).fill(1), 3); l.forEach((s, i) => { o.position.set(s.x, s.y, s.z); o.rotation.set(s.tilt, s.ry, s.tilt * 0.6); o.scale.set(s.s * 1.15, s.s * (s.flat ? 0.42 : 0.95), s.s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.userData.keep = true; rocks.add(im); }
    scene.add(rocks);

    // spray over a cascade
    const mist = [];
    if (cas) for (let i = 0; i < 9; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex || null, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); sp.userData = { i: Math.floor(R() * N), a: R(), s: 1.8 + R() * 1.6 }; scene.add(sp); mist.push(sp);
    }
    return { mesh, bed, rocks, added, mist, cx, cz, wy, hw, cas, P0, mat };
  }
  function drop(o) {
    scene.remove(o.mesh, o.rocks, o.bed); o.mesh.geometry.dispose(); o.bed.geometry.dispose(); o.mat.dispose(); for (const r of o.rocks.children) r.dispose();
    for (const s of o.mist) { scene.remove(s); s.material.dispose(); }
    for (const q of o.added) { const i = pads.indexOf(q); if (i >= 0) pads.splice(i, 1); }
  }
  function reset() { for (const o of live.values()) if (o) drop(o); live.clear(); }

  return {
    reset,
    // how close the nearest live creek is (0 far .. 1 at the water) and whether it is a cascade
    nearest(x, z) {
      let best = 1e9, cas = false;
      for (const o of live.values()) if (o) for (let i = 0; i <= N; i += 5) { const d = Math.hypot(o.cx[i] - x, o.cz[i] - z); if (d < best) { best = d; cas = o.cas; } }
      return { level: clamp(1 - (best - 1.5) / 32, 0, 1) ** 1.5 * (cas ? 1.6 : 1), dist: best, cas };
    },
    tick(dt, t, frozen) {
      const s = getS(), d = getDir();
      for (const e of points) {
        const ahead = (e.s - s) * d, o = live.get(e);
        if (o === undefined && ahead < 230 && ahead > -40 && !frozen && !dry?.(e)) live.set(e, build(e));
        else if (o !== undefined && (ahead > 330 || ahead < -90)) { if (o) drop(o); live.delete(e); }
      }
      for (const o of live.values()) {
        if (!o) continue;
        for (const m of o.mist) {
          const u = m.userData; u.a += dt * 0.22; if (u.a > 1) { u.a = 0; u.i = Math.floor(Math.random() * N); }
          m.position.set(o.cx[u.i] + Math.sin(t + u.i) * 0.5, o.wy[u.i] + 0.3 + u.a * 2.2, o.cz[u.i]);
          m.scale.setScalar(u.s * (0.6 + u.a)); m.material.opacity = Math.sin(u.a * Math.PI) * 0.1 * (1 - ATM.uNight.value * 0.7);
        }
      }
    }
  };
}
