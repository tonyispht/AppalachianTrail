// No freezes when something new turns up (the same file in all four trail games). The first time the graphics chip sees a new kind of thing (a bird, a snake, a shelter) it has to
// build its drawing programs and take in its pictures, and the game used to stand still for that. Now a newcomer stays unseen for a few frames while this is done, a bit in every frame.
// What is already known to the graphics chip shows at once.
const SPEND = 3, LONGEST = 2500;                                  // ms of work in one frame; ms after which it is shown whatever happens
export function makeEase(renderer, scene, camera, { mine, target }) {
  const add = scene.add, props = renderer.properties, queue = []; let on = false, off = 0;
  const each = (m, f) => (Array.isArray(m) ? m.forEach(f) : m && f(m)), known = (m) => !!props.get(m).currentProgram, sent = (t) => !t.image || t.isRenderTargetTexture || t.version === 0 || props.get(t).__version === t.version;
  const pictures = (m) => { const L = []; for (const k in m) { const t = m[k]; if (t && t.isTexture && !sent(t)) L.push(t); } return L; };
  const show = (e) => { for (const [o, mask] of e.meshes) if (o.layers.mask === 0) o.layers.mask = mask; };
  function meet(x) {
    const e = { x, meshes: [], mats: new Map(), tex: new Set(), t: performance.now(), wait: [] };
    x.traverse((o) => { if (!(o.isMesh || o.isPoints || o.isSprite)) return; e.meshes.push([o, o.layers.mask]); each(o.material, (m) => { if (!known(m)) e.mats.set(m, o); for (const t of pictures(m)) e.tex.add(t); }); });
    if (!e.mats.size && !e.tex.size) return; for (const [o] of e.meshes) o.layers.mask = 0; queue.push(e);
  }
  scene.add = function (...list) { add.apply(this, list); if (on && off <= 0) for (const x of list) if (x && !x.isLight && !x.isCamera) meet(x); return this; };
  // one small job of this newcomer; true when there is nothing left to do
  function job(e) {
    for (const [m, o] of e.mats) { e.mats.delete(m); if (!known(m)) { const was = renderer.getRenderTarget(); renderer.setRenderTarget(target()); const L = o.layers.mask, kids = o.children; o.layers.mask = 1; o.children = []; try { renderer.compile(o, camera, scene); } finally { o.layers.mask = L; o.children = kids; renderer.setRenderTarget(was); } } e.wait.push(m); return false; }
    for (const t of e.tex) { e.tex.delete(t); if (!sent(t)) { renderer.initTexture(t); return false; } }
    while (e.wait.length) { const p = props.get(e.wait[0]).currentProgram; if (p && !p.isReady()) return null; e.wait.shift(); if (p) { p.getUniforms(); return false; } }      // null = the chip is still busy with it
    return true;
  }
  return {
    start() { on = true; }, skip(sec) { off = Math.max(off, sec); while (queue.length) show(queue.pop()); }, get busy() { return queue.length; },
    tick(dt) {
      off -= dt; const t0 = performance.now();
      while (queue.length) {
        const e = queue[0]; if (e.x.parent !== scene || mine(e.x) || t0 - e.t > LONGEST) { show(e); queue.shift(); continue; }
        const r = job(e); if (r) { show(e); queue.shift(); } if (r === null || performance.now() - t0 > SPEND) return;
      }
    }
  };
}
