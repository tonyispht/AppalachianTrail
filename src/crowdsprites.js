// Big crowds on a phone: each festival-goer is a real Person photographed once from five sides in nine poses into one texture,
// then drawn as a two-triangle card. The few people nearest the camera are swapped for the full 3D model.
import * as THREE from 'three';
import { atmo, SKY_GLSL, ATM } from './sky.js';
import { Person } from './people/person.js';
import { randomHiker, modernise, NAMED, NAMED_PACKS } from './people/looks.js';
import { ready, prepare } from './people/wardrobe.js';

const CW = 64, CH = 128, COLS = 32, ROWS = 16, POSES = 9, YAWS = 5, CELLS = POSES * YAWS;   // 45 cells a person, 2048 x 2048
export const MAXP = Math.floor(COLS * ROWS / CELLS);                                          // 11 different people
const WM = 1.3, HM = 2.6;                                                                    // metres covered by one cell
export const WALK = 0, IDLE = 6, CHEER = 7, SIT = 8;

function specOf(i) {
  if (i < 4) { const k = ['moss', 'juniper', 'tinman', 'biscuit'][i]; return { look: NAMED[k], pack: NAMED_PACKS[k] }; }
  const s = randomHiker([101, 118, 124, 137, 143, 152, 166, 171][i - 4]);
  s.look.top.kind = ['tee', 'tank', 'hoodie', 'work', 'polo', 'crop', 'tee', 'camp'][i - 4]; if (s.look.top.kind === 'crop' && s.look.sex !== 'f') s.look.top.kind = 'tee'; s.look.top.two = 'none';
  s.look.gloves = false; s.look.gaiters = false;
  return i % 3 === 1 ? { look: s.look, pack: null } : s;
}

export function makeCrowd({ renderer, scene, lights, max, near }) {
  const N = near <= 4 ? 8 : MAXP, people = [], rt = new THREE.WebGLRenderTarget(COLS * CW, ROWS * CH, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  rt.texture.anisotropy = 4;
  const studio = new THREE.Scene(), cam = new THREE.OrthographicCamera(-WM / 2, WM / 2, HM - 0.06, -0.06, 0.1, 20); cam.position.set(0, 0, 6);
  const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(1.5, 6, 4); studio.add(key, key.target, new THREE.HemisphereLight(0xffffff, 0x8a8074, 1.35));
  const inst = new Float32Array(max * 4), inst2 = new Float32Array(max * 4), g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = new THREE.InstancedBufferAttribute(inst, 4), B = new THREE.InstancedBufferAttribute(inst2, 4); A.setUsage(THREE.DynamicDrawUsage); B.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iPos', A); g.setAttribute('iA', B); g.instanceCount = 0;
  const U = { ...ATM, tMap: { value: rt.texture }, uLit: { value: new THREE.Vector3(1, 1, 1) }, uFire: { value: new THREE.Vector4(0, 0, 0, 0) } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: `attribute vec4 iPos; attribute vec4 iA; varying vec2 vUv; varying vec3 vW; varying float vNear;
    void main(){ vec2 to = cameraPosition.xz - iPos.xyz.xz; float D = length(to); float ca = atan(to.x, to.y);
      float f = iA.x - ca; f = mod(f + 3.14159265, 6.2831853) - 3.14159265;
      float k = floor(abs(f)/0.785398 + 0.5), flip = f < 0.0 ? -1.0 : 1.0; if (k > 3.5) flip = 1.0;
      vec3 right = vec3(to.y, 0.0, -to.x)/max(D, 0.001);
      vec3 w = iPos.xyz + right*position.x*${WM.toFixed(2)}*iPos.w + vec3(0.0, position.y*${HM.toFixed(2)} - 0.06, 0.0)*iPos.w;
      float cell = iA.y*${CELLS}.0 + iA.z*${YAWS}.0 + k, col = mod(cell, ${COLS}.0), row = floor(cell/${COLS}.0 + 0.0001);
      vec2 q = vec2(clamp(position.x*flip + 0.5, 0.012, 0.988), clamp(position.y, 0.006, 0.994));
      vUv = (vec2(col, row) + q)/vec2(${COLS}.0, ${ROWS}.0); vW = w; vNear = D; gl_Position = projectionMatrix*viewMatrix*vec4(w, 1.0); }`,
  fragmentShader: `${SKY_GLSL} varying vec2 vUv; varying vec3 vW; varying float vNear; uniform sampler2D tMap; uniform vec3 uLit; uniform vec4 uFire;
    void main(){ if (vNear < 1.1) discard; vec4 c = texture2D(tMap, vUv); if (c.a < 0.45) discard; vec3 lit = uLit; if (uFire.w > 0.0) lit += vec3(1.0, 0.5, 0.2)*uFire.w/(1.0 + pow(distance(vW.xz, uFire.xy)/5.0, 2.0)); vec3 col = c.rgb/c.a*lit*(1.0 - 0.2*uWet); gl_FragColor = vec4(atmosphere(col, vW, cameraPosition), 1.0); }` });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; scene.add(mesh);
  // a soft shadow under each card
  const sg = new THREE.InstancedBufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, -0.5, 0, 0.5], 3)); sg.setIndex([0, 2, 1, 0, 3, 2]); sg.setAttribute('iPos', A); sg.instanceCount = 0;
  const smat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uK: { value: 0.4 } }, vertexShader: 'attribute vec4 iPos; varying vec2 p; void main(){ p = position.xz*2.0; gl_Position = projectionMatrix*viewMatrix*vec4(iPos.xyz + vec3(position.x*0.95, 0.035, position.z*0.95), 1.0); }', fragmentShader: 'varying vec2 p; uniform float uK; void main(){ gl_FragColor = vec4(0.02, 0.02, 0.03, uK*smoothstep(1.0, 0.15, length(p))); }' });
  const shade = new THREE.Mesh(sg, smat); shade.frustumCulled = false; shade.renderOrder = 2; scene.add(shade);

  let queue = [], made = 0, cleared = false;
  const cc = new THREE.Color();
  // photograph a few cells; called a little every frame until everyone is in the texture
  function shoot(n) {
    if (!queue.length) return;
    const old = renderer.getRenderTarget(), auto = renderer.autoClear, su = renderer.shadowMap.needsUpdate; renderer.getClearColor(cc); const ca = renderer.getClearAlpha(), wet = ATM.uWet.value;
    renderer.autoClear = false; renderer.shadowMap.needsUpdate = false; ATM.uWet.value = 0; renderer.setRenderTarget(rt);
    if (!cleared) { cleared = true; renderer.setClearColor(0, 0); rt.scissorTest = false; rt.viewport.set(0, 0, COLS * CW, ROWS * CH); renderer.setRenderTarget(rt); renderer.clear(); }
    let last = null;
    while (n-- > 0 && queue.length) {
      const { i, pose, k } = queue.shift(), o = people[i], p = o.p;
      if (last !== p) { if (last) studio.remove(last.group); studio.add(p.group); last = p; }
      p.group.position.set(0, 0, 0); p.group.rotation.set(0, k * Math.PI / 4, 0); p.group.visible = true;
      if (o.pose !== pose) { o.pose = pose; settle(p, pose); }
      const cell = i * CELLS + pose * YAWS + k, x = (cell % COLS) * CW, y = Math.floor(cell / COLS) * CH;
      rt.viewport.set(x, y, CW, CH); rt.scissor.set(x, y, CW, CH); rt.scissorTest = true; renderer.setRenderTarget(rt); renderer.render(studio, cam);
      if (pose === POSES - 1 && k === YAWS - 1) { o.ready = true; studio.remove(p.group); last = null; }
    }
    if (last) studio.remove(last.group);
    rt.viewport.set(0, 0, COLS * CW, ROWS * CH); rt.scissorTest = false;
    renderer.setRenderTarget(old); renderer.setClearColor(cc, ca); renderer.autoClear = auto; renderer.shadowMap.needsUpdate = su; ATM.uWet.value = wet;
  }
  function settle(p, pose) {
    const st = pose < 6 ? { speed: 1.3 } : pose === CHEER ? { speed: 0, cheer: 1 } : pose === SIT ? { speed: 0, sit: 1 } : { speed: 0 };
    for (let i = 0; i < 24; i++) p.gait.update(0.1, st);
    if (pose < 6) { p.gait.phase = pose / 6; p.gait.update(0, st); }
    for (const pole of p.poles?.meshes || []) pole.visible = pose < 6;
  }
  const specs = [...Array(N)].map((_, i) => specOf(i)); for (const s of specs) prepare(modernise(s.look));
  const add = (now) => {
    if (made >= N) return false; const i = made, s = specs[i]; if (!now && !ready(s.look)) return true; made++;      // their clothes are still on the way: try again in a moment
    try { const p = new Person(s.look, { res: 256, skinRes: 512, pack: s.pack, once: true }); people[i] = { p, ready: false, pose: -1, user: null }; for (let pose = 0; pose < POSES; pose++) for (let k = 0; k < YAWS; k++) queue.push({ i, pose, k }); }
    catch (e) { console.warn('crowd person', e); people[i] = { p: null, ready: false }; }
    return true;
  };
  const cand = [];
  return {
    mesh, shade, rt, people, N,
    get ready() { return made >= N && !queue.length; },
    // wait (not for long) for everyone's clothes to download
    clothes: () => Promise.race([Promise.all(specs.map((s) => prepare(s.look))), new Promise((r) => setTimeout(r, 9000))]),
    // build everyone at once (behind a menu), or a little at a time
    finish() { while (add(true)); shoot(9999); },
    work(cells = 5) { if (queue.length) shoot(cells); else add(); },
    // agents: { x, y, z, yaw, id, pose, h (size), run?, show }
    draw(dt, agents, eye, t, night = 0, fire = null) {
      let n = 0; cand.length = 0;
      for (const o of people) if (o) o.next = null;
      for (const a of agents) { if (!a.show || !people[a.id % N]?.ready) continue; const d = (a.x - eye.x) ** 2 + (a.z - eye.z) ** 2; a.d2 = d; if (d < 260) cand.push(a); }
      cand.sort((a, b) => a.d2 - b.d2);
      let k = 0; for (const a of cand) { if (k >= near) break; const o = people[a.id % N]; if (o.next) continue; o.next = a; k++; }
      for (const o of people) if (o?.ready) {
        const a = o.next; if (!a) { if (o.user) { o.p.group.removeFromParent(); o.user = null; } continue; }
        if (!o.user) scene.add(o.p.group);
        const G = o.p.group, walk = a.pose < 6; G.position.set(a.x, a.y, a.z); G.rotation.set(0, a.yaw, 0); G.visible = a.d2 > 0.8; G.scale.setScalar(a.h || 1);
        for (const pole of o.p.poles?.meshes || []) pole.visible = walk && !a.nopoles;
        const st = { speed: walk ? a.v || 1.3 : 0, cheer: a.pose === CHEER ? 1 : 0, sit: a.pose === SIT ? 1 : 0, talk: a.pose === IDLE, load: walk ? 0.2 : 0 };
        if (o.user !== a) { o.user = a; for (let i = 0; i < 8; i++) o.p.gait.update(0.12, st); }
        o.p.update(dt, st);
      }
      for (const a of agents) {
        if (!a.show || n >= max) continue; const o = people[a.id % N]; if (!o?.ready || o.next === a) continue;
        const q = n * 4; inst[q] = a.x; inst[q + 1] = a.y; inst[q + 2] = a.z; inst[q + 3] = a.h || 1;
        inst2[q] = a.yaw; inst2[q + 1] = a.id % N; inst2[q + 2] = a.pose < 6 ? Math.floor(((t * (a.v || 1.3) / 1.45 + (a.ph || 0)) % 1) * 6) : a.pose; n++;
      }
      g.instanceCount = sg.instanceCount = n; A.needsUpdate = B.needsUpdate = true;
      const h = lights.hemi, s = lights.sun, e = Math.max(0, lights.dir ? lights.dir.y : 0.6);
      U.uLit.value.set(h.color.r, h.color.g, h.color.b).multiplyScalar(h.intensity * 0.42);
      U.uLit.value.x += s.color.r * s.intensity * 0.2 * (0.5 + e); U.uLit.value.y += s.color.g * s.intensity * 0.2 * (0.5 + e); U.uLit.value.z += s.color.b * s.intensity * 0.2 * (0.5 + e);
      U.uLit.value.x += night * 0.15; U.uLit.value.y += night * 0.115; U.uLit.value.z += night * 0.075; if (fire) U.uFire.value.set(fire.x, fire.z, 0, 0.75 + Math.sin(t * 11) * 0.1); else U.uFire.value.w = 0;
      smat.uniforms.uK.value = 0.25 + Math.min(0.3, s.intensity * 0.1);
      return n;
    },
    dispose() { mesh.removeFromParent(); shade.removeFromParent(); g.dispose(); sg.dispose(); mat.dispose(); smat.dispose(); rt.dispose(); for (const o of people) o?.p?.dispose(); }
  };
}
