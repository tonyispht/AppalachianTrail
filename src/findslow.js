// Where does the time go on this phone? One place, the same few steps of trail. First load: the old drawing, with one thing at a time left out.
// Then one load for each part of the faster drawing, and the old one once more to see how much the phone has slowed down from the heat. Nothing is saved but the numbers, in this tab.
const q = new URLSearchParams(location.search), KEY = 'at-find', nap = (ms) => new Promise((r) => setTimeout(r, ms));
export const PARTS = ['old', 'order', 'shade', 'post', 'slice', 'old again'];
const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; } }, write = (v) => { try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch {} };
export const findUrl = (i, level) => `./index.html?test&speed=find&part=${i}&q=${level}&${/old/.test(PARTS[i]) ? 'old' : 'fast=' + PARTS[i]}`;
export async function findSlow(G) {
  const n = +q.get('part') || 0, level = q.get('q') || 'high', all = n ? read() : {}, R = G.renderer, gl = R.getContext(), px = new Uint8Array(4), done = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  document.getElementById('title')?.classList.add('hidden'); document.getElementById('hud')?.classList.add('hidden');
  const bar = document.createElement('div'); bar.id = 'findBar'; bar.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:99;background:rgba(12,18,12,.88);color:#f2efdf;font:600 15px system-ui,sans-serif;padding:10px 16px;border-radius:12px;text-align:center;width:min(330px,80vw)'; document.body.append(bar);
  const say = (t) => { bar.textContent = `Finding the slow part, step ${n + 1} of ${PARTS.length}: ${t}. Keep this page open.`; }; say('getting ready'); await nap(30);
  const go = () => G.at(60, { hour: 10, weather: 'clear' }); go(); await Promise.race([G.landIn(), nap(12000)]); go(); for (let k = 0; k < 20; k++) G.stepOnly(0.05); G.walk(true);
  const spend = async (ms) => {                                  // cpu = until our own code is done, all = until the graphics chip is done too
    for (let k = 0; k < 4; k++) { G.frame1(1 / 60); done(); } const T = [], C = [], t0 = performance.now();
    while ((performance.now() - t0 < ms && T.length < 200) || T.length < 8) { const a = performance.now(); G.frame1(1 / 60); const b = performance.now(); done(); C.push(b - a); T.push(performance.now() - a); if (T.length % 10 === 0) await nap(0); }
    const mid = (A) => +[...A].sort((x, y) => x - y)[A.length >> 1].toFixed(1), mean = (A) => +(A.reduce((x, y) => x + y, 0) / A.length).toFixed(1); return { mean: mean(T), mid: mid(T), cpu: mean(C), top: +Math.max(...T).toFixed(1), n: T.length };
  };
  all.size = `${R.domElement.width}×${R.domElement.height}`; say('warming up'); await nap(20); await spend(2500);
  if (n) { say(PARTS[n]); await nap(20); const a = await spend(4500); all[PARTS[n]] = { ...a, calls: R.info.render.calls }; }
  else {
    const w = R.domElement.width, h = R.domElement.height, render = R.render, shadow = R.shadowMap.render, set = (k, ms, ao) => G.post.setSize(Math.round(w * k), Math.round(h * k), ms, ao), usual = G.post.rt.samples, ao = !!G.post.mat.uniforms.tAO.value;
    const cover = new Set(G.world.kinds.filter((k) => k.cover).flatMap((k) => k.lods.flatMap((l) => l.meshes))), leaf = (x) => x.isInstancedMesh && x.material.userData?.bake === 'leaf';
    const without = (f) => { const L = []; return [() => G.scene.traverse((x) => { if (x.isMesh && f(x)) { L.push([x, x.layers.mask]); x.layers.set(5); } }), () => L.forEach(([x, m]) => { x.layers.mask = m; })]; };
    const only = (f) => [() => { R.render = function (s, c) { if (f(s)) render.call(R, s, c); }; }, () => { R.render = render; }];
    const his = new Set(); G.player?.group.traverse((o) => his.add(o));
    const TRY = [['a quarter of the pixels', () => set(0.5, usual, ao), () => set(1, usual, ao)], ['no edge smoothing', () => set(1, 0, ao), () => set(1, usual, ao)], ['edge smoothing 2x', () => set(1, 2, ao), () => set(1, usual, ao)], ['no contact shading', () => set(1, usual, false), () => set(1, usual, ao)],
      ['shadows never redrawn', () => { R.shadowMap.render = () => {}; }, () => { R.shadowMap.render = shadow; }], ['no finishing effects', ...only((s) => s.isScene)], ['no sky and far hills', ...only((s) => s !== G.world.farScene)], ['nothing drawn at all', ...only(() => false)],
      ['no tree leaves', ...without((x) => leaf(x) && !cover.has(x))], ['no ground plants', ...without((x) => cover.has(x))], ['no trunks and rocks', ...without((x) => x.isInstancedMesh && !leaf(x) && !cover.has(x))], ['no tree pictures', ...without((x) => x.material === G.world.M.impostor || x.material === G.world.M.impostorNear)], ['no ground', ...without((x) => x.material === G.world.M.ground)], ['no hiker', ...without((x) => his.has(x))]];
    all.old = { ...(await spend(4000)), calls: R.info.render.calls, tris: R.info.render.triangles }; all.tries = []; let base = all.old.mean;
    for (const [name, on, off] of TRY) { say(name); await nap(20); let a = null; on(); try { a = await spend(1800); } catch (e) { a = null; } off(); const b = (await spend(1100)).mean; if (a) all.tries.push([name, a.mean, a.cpu, +((base + b) / 2).toFixed(1)]); base = b; }      // compared with the usual picture just before and just after
    { const t0 = performance.now(); let k = 0; for (; k < 60; k++) G.frame1(1 / 60); done(); all.flow = +((performance.now() - t0) / k).toFixed(1); }      // without waiting after every picture, as in play
  }
  write(all); if (n < PARTS.length - 1) { location.replace(findUrl(n + 1, level)); return; }
  bar.remove(); const text = `A.T. slow part, ${level}, ${all.size}\n` + [`usual ${all.old?.mean} ms (own code ${all.old?.cpu}, worst ${all.old?.top}), in play ${all.flow}, ${all.old?.calls} calls, ${Math.round((all.old?.tris || 0) / 1000)}k triangles`, ...(all.tries || []).map(([k, a, c, b]) => `${k}: ${a} (own code ${c}) against ${b}`), ...PARTS.slice(1).map((k) => `${k}: ${all[k]?.mean} (own code ${all[k]?.cpu}, worst ${all[k]?.top}, ${all[k]?.calls} calls)`)].join('\n') + `\n${navigator.userAgent}`;
  const box = document.createElement('div'); box.className = 'speedBox'; box.style.cssText = 'position:fixed;inset:0;z-index:99;background:rgba(12,18,12,.95);color:#f2efdf;font:15px/1.5 system-ui,sans-serif;overflow:auto;padding:18px 16px 30px;box-sizing:border-box';
  box.innerHTML = '<div style="max-width:560px;margin:auto"><h2 style="margin:0 0 6px">All done</h2><p style="margin:0 0 12px">Tap Copy and paste the numbers to Claude.</p><div style="display:flex;gap:8px;margin-bottom:14px"><button id="fsCopy" style="flex:1;font:inherit;font-weight:700;padding:15px 6px">Copy the numbers</button><button id="fsBack" style="flex:1;font:inherit;padding:15px 6px">Back to the game</button></div><pre style="white-space:pre-wrap;font:12px/1.5 ui-monospace,monospace;opacity:.85"></pre></div>';
  box.querySelector('pre').textContent = text; document.body.append(box); box.querySelector('#fsBack').onclick = () => { location.href = './index.html'; }; box.querySelector('#fsCopy').onclick = (e) => { const ok = () => { e.target.textContent = 'Copied'; }; try { navigator.clipboard.writeText(text).then(ok, () => prompt('Copy this:', text)); } catch { prompt('Copy this:', text); } };
}
