// No freezes when something new turns up (the same file in all four trail games). The first time the graphics chip sees a new kind of thing (a bird, a snake, a shelter) it has to
// build its drawing programs and take in its pictures, and the game used to stand still for that. Now a newcomer stays unseen for a few frames while this is done, a bit in every frame.
// What is already known to the graphics chip shows at once. What was there from the start but has not been drawn yet (a plant that grows further on), or came with a jump, is
// got ready quietly in the background, without hiding it (`quiet`). Pictures are unpacked beside the game first (createImageBitmap), so that only handing them over is left.
const SPEND = 3, LONGEST = 2500;                                  // ms of work in one frame; ms after which it is shown whatever happens
export function makeEase(renderer, scene, camera, { mine, target }) {
  const add = scene.add, props = renderer.properties, queue = [], quiet = []; let on = false, off = 0;
  const each = (m, f) => (Array.isArray(m) ? m.forEach(f) : m && f(m)), known = (m) => !!props.get(m).currentProgram, sent = (t) => !t.image || t.isRenderTargetTexture || t.version === 0 || props.get(t).__version === t.version;
  const pictures = (m) => { const L = []; for (const k in m) { const t = m[k]; if (t && t.isTexture && !sent(t)) L.push(t); } return L; };
  const show = (e) => { for (const [o, mask] of e.meshes) if (o.layers.mask === 0) o.layers.mask = mask; };
  function meet(x, hide = true) {
    const e = { x, meshes: [], mats: new Map(), tex: new Set(), t: performance.now(), wait: [] };
    x.traverse((o) => { if (!(o.isMesh || o.isPoints || o.isSprite)) return; e.meshes.push([o, o.layers.mask]); each(o.material, (m) => { if (!known(m)) e.mats.set(m, o); for (const t of pictures(m)) e.tex.add(t); }); });
    if (!e.mats.size && !e.tex.size) return; if (!hide) { e.meshes = []; quiet.push(e); return; } for (const [o] of e.meshes) o.layers.mask = 0; queue.push(e);
  }
  scene.add = function (...list) { add.apply(this, list); if (on) for (const x of list) if (x && !x.isLight && !x.isCamera) meet(x, off <= 0 && !mine(x)); return this; };
  const unpacked = new Map();                                      // picture > its unpacked copy
  // one small job of this newcomer; true when there is nothing left to do
  function job(e) {
    for (const [m, o] of e.mats) { e.mats.delete(m); if (!known(m)) { const was = renderer.getRenderTarget(); renderer.setRenderTarget(target()); const L = o.layers.mask, kids = o.children; o.layers.mask = 1; o.children = []; try { renderer.compile(o, camera, scene); } finally { o.layers.mask = L; o.children = kids; renderer.setRenderTarget(was); } e.wait.push(m); return false; } else e.wait.push(m); }
    for (const t of e.tex) {
      if (sent(t)) { e.tex.delete(t); continue; } const im = t.image;
      if (typeof HTMLImageElement !== 'undefined' && im instanceof HTMLImageElement && typeof createImageBitmap !== 'undefined' && !t.premultiplyAlpha && !t.noBitmap) {
        let u = unpacked.get(t); if (!u) { u = { b: null }; unpacked.set(t, u); createImageBitmap(im, { imageOrientation: t.flipY ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).then((b) => { u.b = b; }, () => { t.noBitmap = true; }); }
        if (!u.b) return null; const flip = t.flipY; t.image = u.b; t.flipY = false; try { renderer.initTexture(t); } finally { t.image = im; t.flipY = flip; u.b.close(); unpacked.delete(t); }
      } else renderer.initTexture(t);
      e.tex.delete(t); return false;
    }
    while (e.wait.length) { const p = props.get(e.wait[0]).currentProgram; if (p && !p.isReady()) return null; e.wait.shift(); if (p) { p.getUniforms(); return false; } }      // null = the chip is still busy with it
    return true;
  }
  return {
    start() { on = true; meet(scene, false); }, skip(sec) { off = Math.max(off, sec); while (queue.length) { const e = queue.pop(); show(e); e.meshes = []; quiet.push(e); } }, get busy() { return queue.length; },
    tick(dt) {
      off -= dt; const t0 = performance.now();
      for (const e of queue) if (e.meshes.length && mine(e.x)) { show(e); e.meshes = []; }      // you never wait in line behind others
      while (queue.length) {
        const e = queue[0]; if (e.x.parent !== scene || mine(e.x) || t0 - e.t > LONGEST) { show(e); queue.shift(); continue; }
        const r = job(e); if (r) { show(e); queue.shift(); } if (r === null || performance.now() - t0 > SPEND) return;
      }
      while (quiet.length) { const e = quiet[0]; let gone = e.x !== scene; for (let p = e.x; gone && p; p = p.parent) if (p === scene) gone = false; const r = gone || job(e); if (r) quiet.shift(); if (r === null || performance.now() - t0 > SPEND - 1) return; }      // when nobody waits
    }
  };
}
