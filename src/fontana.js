// Fontana Dam (miles 166.7-167.8) and the two lakes it separates.
// Northbound: the lake is on the right, the 146 m downstream face and Cheoah Lake far below on the left. The trail is the lakeside
// sidewalk; a two-lane road runs down the middle of the crest and carries on beside the trail to the trailhead at 167.8.
import { drive } from './traffic.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as D from './data.js';
import { ATM, SKY_GLSL, atmo } from './sky.js';
import { RIP, RIP_GLSL } from './waves.js';
import { pads, uHoleB, farBed, nearest as nearTrail } from './world.js';
import { roadTexture, car } from './roads.js';
import { clamp, smooth, rng, noise2 } from './util.js';

const LAKE = 508.2, LOW = 391.5, CREST = 513;          // metres above sea level: full pool, tailwater, top of the dam (map elevations)
const DAM_M = 166.98 * D.MI, S0 = 166.64 * D.MI, S1 = 167.86 * D.MI, STEP = 8;
const lerp = (a, b, t) => a + (b - a) * t;
const raw = (x, z) => D.demNear(D.latOf(z), D.lonOf(x));

// nearest segment of a polyline, fast: each 16 m cell remembers the few segments that can be nearest to any point in it
export function finder(q) {
  const cells = new Map(), S = 16, n = q.length - 1;
  const dist2 = (i, x, z) => { const A = q[i], B = q[i + 1], ux = B.x - A.x, uz = B.z - A.z, t = clamp(((x - A.x) * ux + (z - A.z) * uz) / (ux * ux + uz * uz || 1), 0, 1); hit.t = t; return (A.x + ux * t - x) ** 2 + (A.z + uz * t - z) ** 2; };
  const hit = { i: 0, t: 0, d: 0 };
  return (x, z) => {
    const cx = Math.floor(x / S), cz = Math.floor(z / S), key = cx * 65536 + cz; let l = cells.get(key);
    if (!l) { const mx = (cx + 0.5) * S, mz = (cz + 0.5) * S, ds = []; let m = 1e9; for (let i = 0; i < n; i++) { const d = Math.sqrt(dist2(i, mx, mz)); ds.push(d); if (d < m) m = d; } l = []; ds.forEach((d, i) => { if (d <= m + S * 1.4143) l.push(i); }); cells.set(key, l); }
    let bd = 1e18, bi = 0, bt = 0; for (const i of l) { const d = dist2(i, x, z); if (d < bd) { bd = d; bi = i; bt = hit.t; } }
    hit.i = bi; hit.t = bt; hit.d = Math.sqrt(bd); return hit;
  };
}

/* ---------- the lakes: water on both sides of the dam, seen from the crest, the shelter and the climb to Shuckstack ---------- */
const WATER_VERT = 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }';
export const lakeMaterial = (deep = 1, tint = [1, 1, 1]) => new THREE.ShaderMaterial({ uniforms: { ...ATM, ...RIP, uBox: { value: new THREE.Vector4() }, uClip: { value: 0 }, uDeep: { value: deep }, uTint: { value: new THREE.Vector3(...tint) } }, vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
const WATER_FRAG = `${SKY_GLSL}
${RIP_GLSL}
varying vec3 vW; uniform vec3 uLitDir; uniform vec4 uBox; uniform float uClip, uDeep; uniform vec3 uTint;
float wv(vec2 p){ return cs_n(p*0.9 + vec2(uTime*0.55,uTime*0.2))*0.5 + cs_n(p*2.3 - vec2(uTime*0.5,-uTime*0.7))*0.3 + cs_n(p*5.1 + vec2(-uTime*0.9,uTime*0.8))*0.2; }
void main(){
  if (uClip > 0.5 && uClip < 1.5 && (vW.x < uBox.x || vW.x > uBox.z || vW.z < uBox.y || vW.z > uBox.w)) discard;
  if (uClip > 1.5 && vW.x > uBox.x && vW.x < uBox.z && vW.z > uBox.y && vW.z < uBox.w) discard;       // 2: the measured water of water.js lies there
  vec3 V = cameraPosition - vW; float dist = length(V); V /= dist;
  vec2 p = vW.xz; float k = 1.0/(1.0 + dist*0.012);                       // ripples smooth out with distance
  float a = wv(p), b = wv(p + vec2(0.18,0.0)), c = wv(p + vec2(0.0,0.18));
  float swell = cs_n(p*0.05 + uWindDir*uTime*0.1) - 0.5, patch_ = cs_n(p*0.009 + uWindDir*uTime*0.02);
  float amp = (0.5 + uWind*0.7) * mix(0.45, 1.2, patch_);
  vec2 rip = vec2(0.0); float froth = 0.0; { vec2 u; float w = ripIn(p, u); if (w > 0.001) { vec4 r = ripAt(u); rip = r.xy*w; froth = smoothstep(0.35,1.0,r.z)*w; } }      // living ripples close to you
  vec3 N = normalize(vec3((a-b)*1.5*amp*k + swell*0.03 + rip.x, 1.0, (a-c)*1.5*amp*k + swell*0.03 + rip.y));
  float F = 0.03 + 0.97*pow(1.0 - max(dot(N,V),0.0), 5.0);
  vec3 R = reflect(-V, N); R.y = abs(R.y);
  float day = (0.12 + 0.88*(1.0-uNight))*(1.0 - 0.4*uRain);
  vec3 body = mix(vec3(0.018,0.115,0.135), vec3(0.03,0.17,0.165), patch_)*uTint*uDeep*day;
  vec3 hills = mix(vec3(0.05,0.085,0.055)*day, uAir*0.6*day, 0.35);        // the wooded shores mirrored near the horizon
  vec3 refl = mix(hills, skyBase(normalize(vec3(R.x, R.y+0.03, R.z))), smoothstep(0.03, 0.2, R.y + swell*0.05));
  vec3 col = mix(body, refl, clamp(F*0.92, 0.0, 0.85));
  float s = max(dot(R, uSunDir), 0.0);
  col += uSunCol*(pow(s, 420.0)*7.0 + pow(s, 40.0)*0.22)*(1.0-uNight)*(1.0-uRain);
  float mo = max(dot(R, normalize(uLitDir)), 0.0); col += vec3(0.75,0.82,1.0)*(pow(mo, 260.0)*1.6 + pow(mo, 30.0)*0.05)*uNight;      // moon on the water
  col += vec3(0.5,0.56,0.6)*smoothstep(0.74,0.82,a)*uWind*0.18*k*day;     // the odd cat's-paw
  col = mix(col, vec3(0.8)*day, froth*0.7);
  gl_FragColor = vec4(atmosphere(col, vW, cameraPosition), 1.0);
}`;

export function makeFontanaLake({ scene, world }) {
  let live = null;
  function build() {
    // the trail is the divide: everything low to the right of it (northbound) is Fontana Lake, everything low to the left is the tailwater
    const line = [], P = {};
    for (let m = 158; m <= 176; m += 0.05) { D.pathPos(m * D.MI, P); line.push([P.x, P.z]); }
    const [dx, dz] = (() => { const q = D.pathPos(DAM_M, {}); return [q.x, q.z]; })();
    const X1 = dx + 15000, X0 = dx - 7000, zA = line[0][1], zB = line[line.length - 1][1];
    // which side: count crossings of a ray going east (z grows southward, so the line runs from south to north)
    const east0 = (x, z) => {
      if (z > zA || z < zB || x > X1) return false;
      let n = 0; for (let i = 0; i < line.length - 1; i++) { const a = line[i], b = line[i + 1]; if ((a[1] > z) !== (b[1] > z) && x < a[0] + (z - a[1]) / (b[1] - a[1]) * (b[0] - a[0])) n++; }
      return n % 2 === 0;
    };
    // away from the line a whole 40 m cell lies on one side, so its answer is remembered
    const cut = new Set(), side = new Map(), ck = (x, z) => Math.floor(x / 40) * 65536 + Math.floor(z / 40);
    for (let i = 0; i < line.length - 1; i++) for (let k = 0; k <= 20; k++) cut.add(ck(lerp(line[i][0], line[i + 1][0], k / 20), lerp(line[i][1], line[i + 1][1], k / 20)));
    const east = (x, z) => { const k = ck(x, z); if (cut.has(k) || z > zA - 41 || z < zB + 41 || x > X1 - 41) return east0(x, z); let v = side.get(k); if (v === undefined) side.set(k, v = east0(x, z)); return v; };
    const yL = D.rY(LAKE), yT = D.rY(LOW);
    const wet = (x, z) => { const t = D.trueY(raw(x, z)); return t < 509.4 && t > 480 ? east(x, z) : t < 394 && x > X0 && x < dx + 600 && !east(x, z); };
    const pad = {
      x: dx, z: dz, r: -999, lake: true, avoid: wet,
      wetAt(x, z) { const t = D.trueY(raw(x, z)); return t < 511.5 && t > 440 ? (east(x, z) ? yL : null) : t < 397 && x > X0 && x < dx + 600 && !east(x, z) ? yT : null; },
      shape(x, z, h) {
        const t = D.trueY(raw(x, z));
        if (t > 511.5 || (t > 397 && t < 440)) return h;
        if (t > 440) return east(x, z) ? lerp(yL - 6, h, smooth(508.3, 511.2, t)) : h;
        return x > X0 && !east(x, z) ? lerp(yT - 5, h, smooth(391, 396, t)) : h;
      }
    };
    pads.unshift(pad);
    farBed.fn = (x, z, t) => t < 512.5 && t > 440 ? (east(x, z) ? 494 : t) : t < 397 && x > X0 && x < dx + 600 && !east(x, z) ? 380 : t;
    // near water: exact along the trail side so it meets the dam; far water: a grid that follows the curve of the earth
    const mat = (clip, deep) => new THREE.ShaderMaterial({ uniforms: { ...ATM, ...RIP, uBox: uHoleB, uClip: { value: clip }, uDeep: { value: deep }, uTint: { value: new THREE.Vector3(1, 1, 1) } }, vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, side: THREE.DoubleSide });
    const mesh = (pos, idx, m, to) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const o = new THREE.Mesh(g, m); o.frustumCulled = false; to.add(o); return o; };
    const grid = (x0, x1, z0, z1, st, y, keep, curve) => {
      const pos = [], idx = [], nx = Math.ceil((x1 - x0) / st), nz = Math.ceil((z1 - z0) / st), id = new Map();
      const v = (i, j) => { const k = j * 5000 + i; if (!id.has(k)) { const x = x0 + i * st, z = z0 + j * st, d = Math.hypot(x - dx, z - dz); id.set(k, pos.length / 3); pos.push(x, y - (curve ? d * d / 14.8e6 + 1 : 0), z); } return id.get(k); };
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (keep(x0 + (i + 0.5) * st, z0 + (j + 0.5) * st)) { const a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1); idx.push(a, c, b, b, c, d); }
      return [pos, idx];
    };
    const near = mat(1, 1), far = mat(0, 1), low = mat(1, 0.75), lowFar = mat(0, 0.75), all = [];
    const loop = [...line, [X1, zB], [X1, zA]].map(([x, z]) => new THREE.Vector2(x, z)), tri = THREE.ShapeUtils.triangulateShape(loop, []);
    all.push(mesh(loop.flatMap((q) => [q.x, yL, q.y]), tri.flat(), near, scene));
    const lows = (x, z) => D.trueY(raw(x, z)) < 400 && !east(x, z);
    all.push(mesh(...grid(dx - 1800, dx + 500, dz - 200, dz + 1800, 40, yT, lows), low, scene));
    all.push(mesh(...grid(dx - 1500, X1, dz - 6500, dz + 6000, 110, yL, east, true), far, world.farScene));
    all.push(mesh(...grid(X0, dx + 500, dz - 3000, dz + 3500, 110, yT, lows, true), lowFar, world.farScene));
    world.reset();
    return { all, pad };
  }
  function drop() {
    if (!live) return;
    for (const o of live.all) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); }
    const i = pads.indexOf(live.pad); if (i >= 0) pads.splice(i, 1);
    farBed.fn = null; live = null; world.reset();
  }
  return {
    reset() { drop(); },
    // returns true when the ground changed and the terrain has to be rebuilt
    tick(s) { const want = Math.abs(s - DAM_M) < 11500; if (want === !!live) return false; if (want) live = build(); else drop(); return true; },
    get on() { return !!live; }
  };
}

/* ---------- textures ---------- */
let conTex, walkTex;
function concrete() {
  if (conTex) return conTex;
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), R = rng(480);
  g.fillStyle = '#b9b4a8'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i++) { const v = R() < 0.5; g.fillStyle = v ? `rgba(90,84,74,${R() * 0.09})` : `rgba(232,228,216,${R() * 0.1})`; const s = 1 + R() * 9; g.fillRect(R() * 512, R() * 512, s, s); }
  for (let i = 0; i < 80; i++) { const x = R() * 512, y = R() * 512, l = 60 + R() * 300, gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, `rgba(62,58,50,${0.1 + R() * 0.16})`); gr.addColorStop(1, 'rgba(62,58,50,0)'); g.fillStyle = gr; g.fillRect(x, y, 2 + R() * 9, l); }   // weather streaks
  for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(70,65,56,.34)'; g.fillRect(0, i * 51.2, 512, 1.6); g.fillStyle = 'rgba(235,231,220,.2)'; g.fillRect(0, i * 51.2 + 2, 512, 1.4); }                                                          // the five-foot pours
  g.fillStyle = 'rgba(52,48,42,.6)'; g.fillRect(0, 0, 3, 512);                                                                                                                                                                       // block joint
  conTex = new THREE.CanvasTexture(c); conTex.colorSpace = THREE.SRGBColorSpace; conTex.wrapS = conTex.wrapT = THREE.RepeatWrapping; conTex.anisotropy = 8; return conTex;
}
let glowTex;
function glow() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 2, 64, 64, 62);
  q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(0.35, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  return (glowTex = new THREE.CanvasTexture(c));
}
function paving() {
  if (walkTex) return walkTex;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), R = rng(33);
  g.fillStyle = '#c3beb2'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { g.fillStyle = R() < 0.5 ? `rgba(96,90,80,${R() * 0.14})` : `rgba(238,234,224,${R() * 0.16})`; const s = 1 + R() * 3; g.fillRect(R() * 256, R() * 256, s, s); }
  g.fillStyle = 'rgba(70,65,58,.6)'; g.fillRect(0, 0, 256, 3);
  walkTex = new THREE.CanvasTexture(c); walkTex.colorSpace = THREE.SRGBColorSpace; walkTex.wrapS = walkTex.wrapT = THREE.RepeatWrapping; walkTex.anisotropy = 8; return walkTex;
}
function sign(lines, w, h, bg, fg) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(9, 9, c.width - 18, c.height - 18);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((t, i) => { let s = Math.min(62, c.height / lines.length * 0.72); do g.font = `bold ${s--}px Georgia, serif`; while (g.measureText(t).width > 450 && s > 14); g.fillText(t, 256, c.height * (i + 1) / (lines.length + 1)); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), atmo(new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), 'fsign'));
}

/* ---------- the dam itself ---------- */
// across the crest, metres from the trail (+ = lake side): lake parapet | trail sidewalk | road | far sidewalk | downstream parapet
const PL = 1.75, CURB = -1.35, CURB2 = -8.55, PD = -10.25, MIDR = -4.95, TH = 0.38;
export function buildFontana(c) {
  const root = new THREE.Group(); c.G.updateMatrix(); root.matrixAutoUpdate = false; root.matrix.copy(c.G.matrix).invert(); c.G.add(root);     // work in plain scene coordinates
  const Y = D.rY(CREST), yL = D.rY(LAKE), P = {}, pts = [];
  for (let s = S0; s <= S1; s += STEP) {
    const a = D.pathPos(s - 9, {}), b = D.pathPos(s + 9, {}), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; D.pathPos(s, P);
    pts.push({ s, x: P.x, z: P.z, tx: (b.x - a.x) / l, tz: (b.z - a.z) / l, y0: P.y, y: P.y });
  }
  const N = pts.length, idxOf = (m) => clamp(Math.round((m * D.MI - S0) / STEP), 0, N - 1), iA = idxOf(166.805), iB = idxOf(167.105), iN = idxOf(167.79);
  // heights: level across the crest, a smooth road grade beyond it
  for (let i = 0; i < N; i++) if (i <= iB + 2) pts[i].y = i >= iA - 6 ? Y : Math.max(pts[i].y0, Y);
  for (let k = 0; k < 6; k++) for (let i = 1; i < iA - 6; i++) pts[i].y = (pts[i - 1].y + 2 * pts[i].y + pts[i + 1].y) / 4;
  for (let k = 0; k < 40; k++) for (let i = iB + 2; i < N - 1; i++) pts[i].y = (pts[i - 1].y + 2 * pts[i].y + pts[i + 1].y) / 4;
  const at = (i, r, dy = 0) => { const q = pts[i]; return [q.x - q.tz * r, q.y + dy, q.z + q.tx * r]; };
  // the road south of the dam leaves along the shore, past the visitor centre
  const south = [[640, 235], [625, 200], [602, 155], [570, 105], [520, 58], [460, 30], [400, 14], [345, 6], [312, 2]], base = D.pathPos(DAM_M, {}), off = [base.x + 0.4, base.z - 0.5];
  const ctrl = south.map(([x, z]) => { const X = x + off[0], Z = z + off[1]; return new THREE.Vector3(X, Math.max(raw(X, Z), Y - 1), Z); });
  for (let k = 1; k <= 4; k++) ctrl[ctrl.length - k].y = Y;
  for (let i = iA - 1; i <= iN; i += 3) ctrl.push(new THREE.Vector3(...at(i, MIDR)));
  const curve = new THREE.CatmullRomCurve3(ctrl, false, 'centripetal'), len = curve.getLength(), road = curve.getSpacedPoints(Math.round(len / 4));
  for (let k = 0; k < 14; k++) for (let i = 1; i < road.length - 1; i++) road[i].y = (road[i - 1].y + 2 * road[i].y + road[i + 1].y) / 4;
  const dA = at(iA, MIDR), dB = at(iB, MIDR), nearest = (p) => { let b = 0, bd = 1e9; road.forEach((q, i) => { const d = (q.x - p[0]) ** 2 + (q.z - p[2]) ** 2; if (d < bd) { bd = d; b = i; } }); return b; };
  const rA = nearest(dA), rB = nearest(dB);
  for (let i = rA; i <= rB; i++) road[i].y = Y;
  const end = at(iN, MIDR - 8), plaza = [base.x + 352, base.z + 30, 25], vc = [base.x + 340, base.z + 68, 19];

  /* ground */
  const bx = [1e9, -1e9, 1e9, -1e9]; for (const q of [...pts, ...road]) { bx[0] = Math.min(bx[0], q.x); bx[1] = Math.max(bx[1], q.x); bx[2] = Math.min(bx[2], q.z); bx[3] = Math.max(bx[3], q.z); }
  const trailF = finder(pts), roadF = finder(road);
  const L = {}, locate = (x, z) => {                // nearest point of the trail: index, distance to the right, distance
    const f = trailF(x, z), bi = f.i, bt = f.t;
    const A = pts[bi], B = pts[bi + 1]; L.i = bi + bt; L.d = f.d; L.y = lerp(A.y, B.y, bt); L.y0 = lerp(A.y0, B.y0, bt);
    L.r = (x - A.x) * -A.tz + (z - A.z) * A.tx >= 0 ? L.d : -L.d; return L;
  };
  const roadAt = (x, z) => { const f = roadF(x, z); return [f.d, lerp(road[f.i].y, road[f.i + 1].y, f.t)]; };
  const onDam = (q) => q.i > iA && q.i < iB && q.r > PD - TH && q.r < PL + TH;
  const ground = (x, z, h, under) => {
    if (x < bx[0] - 170 || x > bx[1] + 60 || z < bx[2] - 60 || z > bx[3] + 170) return h;
    const q = locate(x, z), { i, r, d } = q, ty = q.y, y0 = q.y0;
    if (d > 190) { const [rd, ry] = roadAt(x, z); if (rd > 34) return h; const w = clamp(Math.abs(h - ry) * 1.4, 3.5, 22); return lerp(ry, h, smooth(5, 5 + w, rd)); }
    const inside = smooth(iA - 0.5, iA + 2.5, i) * (1 - smooth(iB - 2.5, iB + 0.5, i));
    if (i > iA && i < iB && r > PD - TH && r < PL + TH) return under ? Y - 6 * inside - 0.25 : r > CURB || r < CURB2 ? Y : Y - 0.15;
    if (inside > 0) {
      const side = r > 0 ? Math.min(h, r < 150 ? Math.max(Math.min(raw(x, z), Y - 1.2), yL - 6) : h) : Math.min(raw(x, z), Y - 1.5);      // the valley sides bury the ends and the toe of the dam
      const v = r > 0 && raw(x, z) < D.rY(511.6) ? yL - 6 : side;
      h = lerp(h, r > 0 ? lerp(v, h, smooth(150, 180, r)) : lerp(v, h, smooth(150, 188, -r)), inside);
      if (inside >= 1) return h;
    }
    h += (ty - y0) * (1 - smooth(3, 45, d)) * (1 - inside);                                                         // the tread follows the graded road
    for (const [cx, cz, cr] of [plaza, vc]) { const k = Math.hypot(x - cx, z - cz); if (k < cr + 16) h = lerp(Y, h, smooth(cr, cr + 16, k)); }
    const [rd, ry] = roadAt(x, z);
    if (rd < 34) { const w = clamp(Math.abs(h - ry) * 1.4, 3.5, 22); h = lerp(ry, h, smooth(5, 5 + w, rd)); }
    const ek = Math.hypot(x - end[0], z - end[2]); if (ek < 28) h = lerp(end[1], h, smooth(11, 28, ek));
    if (i < iA + 1 && h < ty) h = lerp(ty, h, smooth(1.5, 11, d));                                                 // low shore ground never dips under the tread
    if (d < 1.2 && i > iB && rd > 8) h = lerp(ty, h, smooth(0.7, 1.2, d));
    { const k = Math.hypot(x - plaza[0], z - plaza[1]); if (k < plaza[2]) h = under ? Math.min(h, Y - 0.5 * (1 - smooth(plaza[2] - 4, plaza[2] - 1, k))) : Y; }   // the car park is dead level
    if (under && rd < 6.5 && roadF(x, z).i > rA - 9 && roadF(x, z).i < rB + 9) h = Math.min(h, ry - 0.6 * (1 - smooth(4.6, 6.4, rd)));   // the drawn ground stays under the road where it steps down between the curbs
    return h;
  };
  let said = 0;
  // before and after this site the trail keeps its own ground, even where the shore road runs close below it
  const own = (x, z, h, g) => { if (Math.abs(g - h) < 0.05) return g; const n = nearTrail(x, z, 16); if (!n) return g; const out = Math.max(smooth(0, 14, S0 - n.s), smooth(0, 14, n.s - S0 - (N - 1) * STEP)); return out > 0 ? lerp(g, h, out * (1 - smooth(2.5, 15, n.d))) : g; };
  c.pad({
    x: base.x, z: base.z, r: -999, shape: (x, z, h) => own(x, z, h, ground(x, z, h, false)), under: (x, z, h) => own(x, z, h, ground(x, z, h, true)),
    avoid(x, z, m) {
      if (x < bx[0] - 60 || x > bx[1] + 40 || z < bx[2] - 40 || z > bx[3] + 140) return false;
      const q = locate(x, z); if (q.i > iA - 1 && q.i < iB + 1 && q.r > -128 && (q.r < 9 || (q.r < 170 && raw(x, z) < D.rY(511.6)))) return true;
      if (Math.hypot(x - plaza[0], z - plaza[1]) < plaza[2] + m || Math.hypot(x - vc[0], z - vc[1]) < vc[2] + m + 2 || Math.hypot(x - end[0], z - end[2]) < 13 + m) return true;
      return roadAt(x, z)[0] < 5.2 + m;
    },
    // nobody climbs over the parapet by accident
    block(x, z, nx, nz) { if (!onDam(locate(x, z))) return null; const q = locate(nx, nz); return q.i > iA && q.i < iB && (q.r > PL - 0.35 || q.r < PD + 0.35) ? 'The parapet stops you' : null; }
  });
  for (let i = iA; i <= iB; i++) c.pad({ x: pts[i].x, z: pts[i].z, y: Y, r: 5, clear: true, road: true });
  for (let i = 0; i <= iN; i++) if ((i < iA && Math.hypot(pts[i].x - plaza[0], pts[i].z - plaza[1]) < plaza[2] + 6) || (i < iA && i > iA - 7) || i > iB) c.pad({ x: pts[i].x, z: pts[i].z, y: Y, r: 5, clear: true, road: true });

  /* meshes */
  const std = (o, key = 'fdam') => atmo(new THREE.MeshStandardMaterial({ roughness: 0.92, side: THREE.DoubleSide, ...o }), key);
  const conc = std({ map: concrete(), color: 0xe2ddd2 }), face = std({ map: concrete(), color: 0xb7b1a5, vertexColors: true }, 'fface'), curb = std({ map: paving(), color: 0x918c82 }), pave = std({ map: paving() }), rail = std({ color: 0xd9dbd8, roughness: 0.45, metalness: 0.35 }), dark = std({ color: 0x4c4f50, roughness: 0.6 }), white = std({ color: 0xeeeeea }), glass = std({ color: 0x20303a, roughness: 0.12, metalness: 0.5 });
  const lamp = std({ color: 0xfff3d8, emissive: 0xffd9a0, emissiveIntensity: 0 }); c.glows.push(lamp);
  const add = (g, m, sh = true) => { const o = new THREE.Mesh(g, m); o.castShadow = sh; o.receiveShadow = true; o.frustumCulled = false; root.add(o); return o; };
  // a ribbon down the crest: rows of points across, with texture metres (u along, v across)
  const strip = (from, to, prof, mat, tile, sh = true, flip = false, stain = 0) => {
    const pos = [], uv = [], col = [], idx = [], W = prof.length; let run = 0;
    for (let i = from; i <= to; i++) {
      if (i > from) run += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
      let v = 0; prof.forEach(([r, dy], k) => { if (k) v += Math.hypot(r - prof[k - 1][0], dy - prof[k - 1][1]); pos.push(...at(i, r, dy)); const n = 1 - stain * (0.55 * noise2(i * 0.83, 3) + 0.45 * noise2(i * 0.31 + 9, k * 0.45)); col.push(n, n * 0.985, n * 0.95); if (flip) uv.push(v / tile, run / tile); else uv.push(run / tile, -v / tile); });
      if (i > from) for (let k = 0; k < W - 1; k++) { const a = (i - from - 1) * W + k, b = a + W; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals(); return add(g, mat, sh);
  };
  const H = 0.86, a0 = iA - 1, b0 = iB + 1, drop = Y - D.rY(392);
  strip(a0, b0, [[CURB, -0.18], [CURB, 0.01], [CURB + 0.16, 0.012]], curb, 1.6, false, true); strip(a0, b0, [[CURB2 - 0.16, 0.012], [CURB2, 0.01], [CURB2, -0.18]], curb, 1.6, false, true);
  strip(a0, b0, [[CURB + 0.16, 0.01], [PL, 0.01]], pave, 1.6, false, true);                                    // the sidewalk that is the A.T., with its curb
  strip(a0, b0, [[PD, 0.01], [CURB2 - 0.16, 0.01]], pave, 1.6, false, true);
  strip(a0, b0, [[PL, 0], [PL, H], [PL + TH, H], [PL + TH, -1.2], [PL + TH + 0.5, -2.2], [PL + TH + 0.5, yL - Y - 5]], conc, 15, false);      // lakeside parapet, then down into the water
  strip(a0, b0, [[PD, 0], [PD, H], [PD - TH, H], [PD - TH, -3.4], [PD - TH - 1.4, -5]], conc, 15, false);
  strip(a0, b0, Array.from({ length: 19 }, (_, k) => [PD - TH - 1.4 - k / 18 * ((drop + 25) * 0.62 - 1.4), -5 - k / 18 * (drop + 20)]), face, 22, false, false, 0.55);   // downstream parapet and the long face
  // road surface: opaque between the curbs, the usual fading verge beyond them
  const ribbon = (from, to, w, u0, u1, lift, mat, fade) => {
    const pos = [], uv = [], nor = [], col = [], idx = []; let run = 0;
    for (let i = from; i <= to; i++) {
      const A = road[Math.max(0, i - 1)], B = road[Math.min(road.length - 1, i + 1)], l = Math.hypot(B.x - A.x, B.z - A.z) || 1, nx = -(B.z - A.z) / l, nz = (B.x - A.x) / l;
      if (i > from) run += Math.hypot(road[i].x - road[i - 1].x, road[i].z - road[i - 1].z);
      const al = fade ? smooth(1, 9, i) : 1;
      for (const s of [-1, 1]) { pos.push(road[i].x + nx * s * w / 2, road[i].y + (typeof lift === 'function' ? lift(i) : lift), road[i].z + nz * s * w / 2); uv.push(s < 0 ? u0 : u1, run / 9); nor.push(0, 1, 0); col.push(1, 1, 1, al); }
      if (i > from) { const q = (i - from) * 2; idx.push(q - 2, q - 1, q, q - 1, q + 1, q); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx);
    const o = add(g, mat, false); o.renderOrder = fade || w > 8 ? 1 : 0; return o;
  };
  const asphalt = std({ map: roadTexture() }), verge = atmo(new THREE.MeshStandardMaterial({ map: roadTexture(), roughness: 0.95, side: THREE.DoubleSide, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 'fverge');
  ribbon(rA - 7, rB + 7, 7.22, 0.15, 0.85, (i) => lerp(-0.13, 0.05, smooth(0, 5, Math.max(rA - i, i - rB))), asphalt, false);
  ribbon(0, rA - 5, 9, 0, 1, 0.07, verge, true); ribbon(rB + 5, road.length - 1, 9, 0, 1, 0.07, verge, false);
  // paved plaza by the visitor centre, turnaround at the trailhead, crosswalk
  const flat = (r, x, y, z, mat, seg = 40) => { const g = new THREE.CircleGeometry(r, seg); g.rotateX(-Math.PI / 2); g.translate(x, y, z); return add(g, mat, false); };
  const lot = std({ color: 0x4a4b4d, roughness: 0.96 }), gravel = std({ color: 0x8a8375, roughness: 1 });
  flat(plaza[2] - 1.5, plaza[0], Y + 0.045, plaza[1], lot); flat(11, end[0], end[1] + 0.05, end[2], gravel, 28);
  const parts = { conc: [], rail: [], dark: [], white: [], glass: [], lamp: [], pave: [] }, M = new THREE.Matrix4(), Qt = new THREE.Quaternion(), Eu = new THREE.Euler(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(1, 1, 1);
  const put = (k, g, x, y, z, ry = 0, rx = 0, rz = 0) => { g.applyMatrix4(M.compose(V1.set(x, y, z), Qt.setFromEuler(Eu.set(rx, ry, rz, 'YXZ')), V2)); parts[k].push(g.index ? g.toNonIndexed() : g); };
  const B = (k, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) => put(k, new THREE.BoxGeometry(w, h, d), x, y, z, ry, rx, rz);
  // pipe railing on both parapets
  for (let i = a0; i < b0; i++) for (const r of [PL + TH / 2, PD - TH / 2]) {
    const A = at(i, r), C = at(i + 1, r), dx = C[0] - A[0], dz = C[2] - A[2], l = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz), mx = (A[0] + C[0]) / 2, mz = (A[2] + C[2]) / 2;
    for (const dy of [H + 0.17, H + 0.36]) { const g = new THREE.CylinderGeometry(0.028, 0.028, l + 0.04, 6); g.rotateX(Math.PI / 2); put('rail', g, mx, Y + dy, mz, yaw); }
    for (let k = 0; k < 3; k++) put('rail', new THREE.CylinderGeometry(0.026, 0.026, 0.38, 6), A[0] + dx * k / 3, Y + H + 0.18, A[2] + dz * k / 3);
  }
  // lamp standards along the road, lit after dark
  for (let i = iA + 3; i < iB; i += 6) {
    const p = at(i, CURB2 - 0.35), q = pts[i], hx = -q.tz, hz = q.tx, yaw = Math.atan2(hx, hz);
    put('dark', new THREE.CylinderGeometry(0.055, 0.09, 6, 8), p[0], Y + 3, p[2]); B('dark', 0.07, 0.07, 1.7, p[0] + hx * 0.8, Y + 5.95, p[2] + hz * 0.8, yaw);
    B('dark', 0.26, 0.1, 0.62, p[0] + hx * 1.6, Y + 5.95, p[2] + hz * 1.6, yaw); B('lamp', 0.2, 0.04, 0.5, p[0] + hx * 1.6, Y + 5.88, p[2] + hz * 1.6, yaw);
  }
  const pool = new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, map: glow(), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), pg = [];
  for (let i = iA + 3; i < iB; i += 6) { const p = at(i, CURB2 + 1.9), g = new THREE.PlaneGeometry(17, 17); g.rotateX(-Math.PI / 2); g.translate(p[0], Y + 0.03, p[2]); pg.push(g); }
  const pools = add(mergeGeometries(pg), pool, false); pools.receiveShadow = false; pools.renderOrder = 3; c.ticks.push(() => { const n = ATM.uNight.value; pool.opacity = n * 0.5; pools.visible = n > 0.02; });
  // crosswalk where the trail comes down to the lakeside walk
  { const q = pts[iA - 2], w = road[nearest(at(iA - 2, 0))], A = road[Math.max(0, nearest(at(iA - 2, 0)) - 1)], l = Math.hypot(w.x - A.x, w.z - A.z) || 1, ux = (w.x - A.x) / l, uz = (w.z - A.z) / l, yaw = Math.atan2(ux, uz); for (let k = -3; k <= 3; k++) B('white', 0.5, 0.02, 2.8, w.x - uz * k * 0.95, Y + 0.09, w.z + ux * k * 0.95, yaw); }
  // visitor centre: a low modernist block of concrete and glass that looks out over the gorge
  { const [x, , z] = [vc[0], 0, vc[1]]; B('pave', 27, 0.3, 19, x, Y + 0.02, z); B('conc', 20, 3.4, 9, x, Y + 1.7, z - 1); B('white', 25, 0.4, 14, x, Y + 3.65, z); B('glass', 20.3, 2.3, 0.2, x, Y + 1.7, z - 5.55); B('glass', 20.3, 2.3, 0.2, x, Y + 1.7, z + 3.55);
    for (let k = -4; k <= 4; k++) { B('white', 0.18, 2.4, 0.3, x + k * 2.4, Y + 1.7, z - 5.6); B('white', 0.18, 2.4, 0.3, x + k * 2.4, Y + 1.7, z + 3.6); }
    for (const k of [-1, 1]) for (const j of [-1, 1]) put('white', new THREE.CylinderGeometry(0.16, 0.16, 3.6, 10), x + k * 11.6, Y + 1.8, z + j * 6.2);
    for (let k = -6; k <= 6; k++) put('rail', new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), x + k * 2.2, Y + 0.7, z + 9.3); B('rail', 27, 0.06, 0.06, x, Y + 1.25, z + 9.3); B('rail', 27, 0.05, 0.05, x, Y + 0.8, z + 9.3); }
  // powerhouse at the foot of the dam, with its tailrace deck
  { const i = idxOf(166.905), p = at(i, -132), q = pts[i], yaw = Math.atan2(q.tx, q.tz), g0 = D.rY(LOW) + 1, w = [q.tz, -q.tx];       // w = straight downstream
    B('conc', 34, 14, 84, p[0], g0 + 3, p[2], yaw); B('conc', 20, 24, 74, p[0] - w[0] * 3, g0 + 14, p[2] - w[1] * 3, yaw); B('white', 21.5, 1, 76, p[0] - w[0] * 3, g0 + 26.4, p[2] - w[1] * 3, yaw);
    for (let k = -4; k <= 4; k++) B('glass', 20.4, 11, 4.6, p[0] - w[0] * 3 + q.tx * k * 8, g0 + 17, p[2] - w[1] * 3 + q.tz * k * 8, yaw); }
  const mats = { conc, rail, dark, white, glass, lamp, pave };
  for (const [k, l] of Object.entries(parts)) if (l.length) add(mergeGeometries(l), mats[k], k !== 'lamp');
  // signs as hikers meet them
  const post = (m, p, yaw, top) => { m.position.set(p[0], p[1] + top, p[2]); m.rotation.y = yaw; root.add(m); const g = new THREE.CylinderGeometry(0.045, 0.045, top + 0.3, 6); g.translate(p[0] - Math.sin(yaw) * 0.06, p[1] + (top + 0.3) / 2 - 0.1, p[2] - Math.cos(yaw) * 0.06); add(g, dark); };
  const facing = (i, d = 1) => Math.atan2(-pts[i].tx * d, -pts[i].tz * d);
  post(sign(['← Visitors', 'Center'], 1.7, 0.85, '#1b4a9a', '#ffffff'), at(iA - 5, 3.2), facing(iA - 5), 2.75);
  { const m = sign(['National Park', 'Backcountry Permits', '↑ Appalachian Trail'], 1.7, 1.05, '#5a3418', '#ffffff'), p = at(iA - 5, 3.2); m.position.set(p[0], p[1] + 1.72, p[2]); m.rotation.y = facing(iA - 5); root.add(m); }
  post(sign(['APPALACHIAN', 'TRAIL'], 0.62, 0.62, '#16776f', '#ffffff'), at(iA + 1, PL - 0.2), facing(iA + 1), 1.75);
  { const i = idxOf(166.95), m = sign(['FONTANA DAM', 'Tennessee Valley Authority · 1944', '480 feet high · 2,365 feet long', 'Highest dam east of the Rockies'], 1.5, 0.6, '#5b4a2c', '#f0dfb0'), p = at(i, PL - 0.03); m.position.set(p[0], Y + 0.47, p[2]); m.rotation.y = Math.atan2(pts[i].tz, -pts[i].tx); root.add(m); }
  post(sign(['GREAT SMOKY MOUNTAINS', 'NATIONAL PARK', 'Appalachian Trail ↑'], 2.2, 1.2, '#4a3320', '#f3e6c4'), at(iN, 2.4), facing(iN), 1.7);
  // the log boom: a string of orange floats that keeps boats off the dam, and a few boats beyond it
  const nb = 60, bu = new THREE.InstancedMesh(new THREE.SphereGeometry(0.75, 10, 8), std({ color: 0xe8651c, roughness: 0.5 }), nb), o3 = new THREE.Object3D(); bu.frustumCulled = false; root.add(bu);
  const pa = at(iA + 2, 0), pb = at(iB - 3, 0), nr = [-pts[(iA + iB) >> 1].tz, pts[(iA + iB) >> 1].tx];
  const boats = []; for (const [f, r, col, w] of [[0.25, 250, 0xf4f4f0, 1], [0.7, 330, 0xd9e2ea, 1.25], [0.05, 420, 0xf0ead8, 1.6], [0.5, 560, 0xffffff, 1]]) {
    const g = new THREE.Group(), hull = std({ color: col, roughness: 0.5 }), top = std({ color: 0x2c5a78, roughness: 0.7 }), bx3 = (w1, h, d, y, m, z = 0) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w1, h, d), m); q.position.set(0, y, z); q.castShadow = true; g.add(q); };
    bx3(2.5, 0.75, 7.5, 0.3, hull); bx3(2.3, 0.9, 3.4, 1.0, glass, -0.4); bx3(2.6, 0.12, 5, 2.4, top, -0.3); for (const a of [-1.15, 1.15]) for (const z of [-2.5, 1.9]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.7, 6), rail); q.position.set(a, 1.6, z); g.add(q); }
    g.scale.setScalar(w); g.userData = { x: lerp(pa[0], pb[0], f) + nr[0] * r, z: lerp(pa[2], pb[2], f) + nr[1] * r, r: 14 + r * 0.06, sp: (f > 0.4 ? 1 : -1) * 0.035, ph: f * 9 }; root.add(g); boats.push(g);
  }
  // cars: up one lane, round the turnaround, back down the other
  const lane = (i, k) => { const A = road[Math.max(0, i - 1)], C = road[Math.min(road.length - 1, i + 1)], l = Math.hypot(C.x - A.x, C.z - A.z) || 1; return new THREE.Vector3(road[i].x - (C.z - A.z) / l * k, road[i].y + (i > rA - 2 && i < rB + 2 ? -0.13 : 0.08), road[i].z + (C.x - A.x) / l * k); };
  const way = []; for (let i = 2; i < road.length - 2; i += 2) way.push(lane(i, 1.75));
  { const l = way[way.length - 1], ang = Math.atan2(l.z - end[2], l.x - end[0]); for (let k = 1; k < 8; k++) { const a = ang - k * 0.68; way.push(new THREE.Vector3(end[0] + Math.cos(a) * 6.5, end[1] + 0.08, end[2] + Math.sin(a) * 6.5)); } }
  for (let i = road.length - 3; i > 1; i -= 2) way.push(lane(i, -1.75));
  const route = new THREE.CatmullRomCurve3(way, false, 'centripetal'); route.arcLengthDivisions = 900; const rl = route.getLength(), cars = [0.06, 0.42, 0.8].map((u, k) => { const g = car([0x2d4f8a, 0xd8d8d2, 0x9a2b2b][k]); root.add(g); return { g, u, v: 10.5 + k }; });
  for (const [x, z, y, col] of [[12, -10, 0.3, 0x6d7b6a], [15.5, -9, 0.3, 0x222428], [-8, 12, 2.0, 0xb59a3c]]) { const g = car(col); g.position.set(plaza[0] + x, Y + 0.05, plaza[1] + z); g.rotation.y = y; root.add(g); }
  let last = 0;
  c.ticks.push((t) => {
    const dt = clamp(t - last, 0, 0.1); last = t;
    for (let k = 0; k < nb; k++) { const u = k / (nb - 1), bow = 62 + Math.sin(u * Math.PI) * 48; o3.position.set(lerp(pa[0], pb[0], u) + nr[0] * bow, yL + 0.12 + Math.sin(t * 1.1 + k * 0.6) * 0.09, lerp(pa[2], pb[2], u) + nr[1] * bow); o3.updateMatrix(); bu.setMatrixAt(k, o3.matrix); }
    bu.instanceMatrix.needsUpdate = true;
    for (const g of boats) { const q = g.userData, a = t * q.sp + q.ph; g.position.set(q.x + Math.cos(a) * q.r, yL + 0.05 + Math.sin(t * 0.9 + q.ph) * 0.06, q.z + Math.sin(a) * q.r); g.rotation.set(Math.sin(t * 0.8 + q.ph) * 0.02, -a + (q.sp < 0 ? Math.PI : 0), Math.sin(t * 1.1 + q.ph) * 0.03); }
    for (const q of cars) { const free = Math.min(...cars.filter((o) => o !== q).map((o) => ((o.u - q.u + 1) % 1) * rl)); q.u = (q.u + drive(q, dt, (d) => { const p = route.getPointAt(Math.max(0, Math.min(1, q.u + d / rl))); return [p.x, p.z]; }, free) * dt / rl) % 1; const p = route.getPointAt(q.u), v = route.getTangentAt(q.u); q.g.position.copy(p); q.g.rotation.y = Math.atan2(v.x, v.z); q.g.visible = q.u > 0.012 && q.u < 0.988; }
  });
}
