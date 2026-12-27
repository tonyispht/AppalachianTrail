// The speed test of the preview: three places, drawn the old way and then the new way on this very device, and the two pictures to compare.
// It opens the page twice as ?test (nothing is saved there, your hike stays as it is), so both ways start from nothing. Old goes first: a phone that gets warm helps the old way, never the new one.
import { FAST } from './fast.js';
import { findSlow, findUrl } from './findslow.js';
const q = new URLSearchParams(location.search), KEY = 'at-speed';
export const SPEED = q.get('speed');      // 'old' or 'new' while a test runs
const PLACES = [[60, 10, 'Georgia woods, morning'], [200, 15, 'Smokies, afternoon'], [1850, 18, 'White Mountains, evening']];
const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; } }, write = (v) => { try { sessionStorage.setItem(KEY, JSON.stringify(v)); return true; } catch { return false; } };
export const startSpeed = (level) => { write({ level }); location.href = `./index.html?test&speed=old&old&q=${level}`; };
const nap = (ms) => new Promise((r) => setTimeout(r, ms)), fps = (ms) => Math.round(1000 / ms), CSS = `position:fixed;inset:0;z-index:99;background:rgba(12,18,12,.93);color:#f2efdf;font:15px/1.45 system-ui,sans-serif;overflow:auto;padding:18px 16px 30px;box-sizing:border-box`;

export async function runSpeed(G) {
  if (SPEED === 'find') return findSlow(G);
  const kind = SPEED === 'new' ? 'new' : 'old', all = { level: q.get('q') || 'high', ...read() }, R = G.renderer, gl = R.getContext(), px = new Uint8Array(4), done = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);       // reading a pixel waits until the graphics chip has really finished
  document.getElementById('title')?.classList.add('hidden'); document.getElementById('hud')?.classList.add('hidden');
  const bar = document.createElement('div'); bar.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:99;background:rgba(12,18,12,.86);color:#f2efdf;font:600 15px system-ui,sans-serif;padding:10px 16px;border-radius:12px;text-align:center;width:min(330px,80vw)'; document.body.append(bar);
  const say = (i) => { bar.textContent = `Speed test: ${kind === 'old' ? 'old way (1 of 2)' : 'new way (2 of 2)'}, place ${i + 1} of ${PLACES.length}. Keep this page open.`; }, out = [], pics = [];
  for (let i = 0; i < PLACES.length; i++) {
    const [mi, hour] = PLACES[i], go = () => G.at(mi, { hour, weather: 'clear' }); say(i); await nap(30); go(); await Promise.race([G.landIn(), nap(12000)]); go();
    for (let k = 0; k < 20; k++) G.stepOnly(0.05); for (let k = 0; k < 6; k++) G.frame1(0.001); done();
    { const c = document.createElement('canvas'), s = R.domElement, f = Math.min(1, 900 / Math.max(s.width, s.height)); c.width = Math.round(s.width * f); c.height = Math.round(s.height * f); c.getContext('2d').drawImage(s, 0, 0, c.width, c.height); pics.push(c.toDataURL('image/jpeg', 0.86)); }
    G.walk(true); const T = []; let t0 = performance.now(); for (let k = 0; k < 15 && performance.now() - t0 < 4000; k++) { G.frame1(1 / 60); done(); if (k % 5 === 4) await nap(0); }
    t0 = performance.now(); while (T.length < 150 && performance.now() - t0 < 7000 || T.length < 8) { const a = performance.now(); G.frame1(1 / 60); done(); T.push(performance.now() - a); if (T.length % 12 === 0) await nap(0); }
    G.walk(false); const S = [...T].sort((a, b) => a - b); out.push({ mean: T.reduce((a, b) => a + b, 0) / T.length, slow: S[Math.min(S.length - 1, Math.floor(S.length * 0.95))], n: T.length });
  }
  all[kind] = out; all.size = `${R.domElement.width}×${R.domElement.height}`; if (!write({ ...all, [kind + 'Pics']: pics })) write(all);
  if (kind === 'old') { location.replace(`./index.html?test&speed=new&new&fast&q=${all.level || 'high'}`); return; }
  bar.remove(); show(all, pics);
}

function show(all, pics) {
  const box = document.createElement('div'), gain = (a, b) => Math.round((a / b - 1) * 100), tot = (k, f) => all[k].reduce((s, x) => s + x[f], 0), pct = (n) => (n >= 0 ? `${n}% faster` : `${-n}% slower`); box.style.cssText = CSS; document.querySelectorAll('.speedBox').forEach((e) => e.remove()); box.className = 'speedBox';
  if (!all.old) { box.innerHTML = '<p>The first half of the test is missing. Please start it again from the menu.</p><button id="spBack" style="font:inherit;padding:12px 18px">Back to the game</button>'; document.body.append(box); box.querySelector('#spBack').onclick = () => { location.href = './index.html'; }; return; }
  const m = gain(tot('old', 'mean'), tot('new', 'mean')), s = gain(tot('old', 'slow'), tot('new', 'slow')), cell = 'padding:7px 6px;border-top:1px solid #3c4a38;text-align:right', text = `A.T. speed test, ${all.level}, ${all.size}\n` + PLACES.map((p, i) => `${p[2]}: average ${all.old[i].mean.toFixed(1)} > ${all.new[i].mean.toFixed(1)} ms, slow frames ${all.old[i].slow.toFixed(1)} > ${all.new[i].slow.toFixed(1)} ms`).join('\n') + `\naverage ${pct(m)}, slow frames ${pct(s)}\n${navigator.userAgent}`;
  box.innerHTML = `<div style="max-width:560px;margin:auto"><h2 style="margin:0 0 4px">Speed test</h2><p style="margin:0 0 10px">On average the new way is <b>${pct(m)}</b>. The slowest frames, the ones you feel as a stutter, are <b>${pct(s)}</b>.</p>
    <table style="width:100%;border-collapse:collapse;font-size:14px"><tr><th style="text-align:left">Place</th><th style="text-align:right">Old</th><th style="text-align:right">New</th></tr>${PLACES.map((p, i) => `<tr><td style="${cell};text-align:left">${p[2]}</td><td style="${cell}">${fps(all.old[i].mean)} fps<br><small>slow: ${fps(all.old[i].slow)}</small></td><td style="${cell}">${fps(all.new[i].mean)} fps<br><small>slow: ${fps(all.new[i].slow)}</small></td></tr>`).join('')}</table>
    <p style="font-size:13px;opacity:.8">How many pictures a second this device could draw without waiting for the screen. ${all.level[0].toUpperCase() + all.level.slice(1)} graphics, ${all.size} pixels.</p>
    ${all.oldPics ? `<h3 style="margin:14px 0 4px">Can you see a difference?</h3><p style="margin:0 0 8px">Hold the picture to see the old way, let go for the new one. Hikers and butterflies may have moved a little.</p><div id="spPic" style="position:relative;touch-action:pan-y;user-select:none;-webkit-user-select:none"><img draggable="false" style="width:100%;display:block;border-radius:10px;pointer-events:none"><b style="position:absolute;left:10px;top:10px;background:#000a;padding:4px 10px;border-radius:8px"></b></div><div style="display:flex;gap:8px;margin-top:8px">${PLACES.map((p, i) => `<button data-p="${i}" style="flex:1;font:inherit;padding:12px 4px">Place ${i + 1}</button>`).join('')}</div>` : ''}
    <div style="display:flex;gap:8px;margin-top:16px"><button id="spCopy" style="flex:1;font:inherit;padding:13px 6px">Copy the numbers</button><button id="spBack" style="flex:1;font:inherit;font-weight:700;padding:13px 6px">Back to the game</button></div></div>`;
  document.body.append(box); let at = 0, old = false; const P = box.querySelector('#spPic'), draw = () => { if (!P) return; P.firstElementChild.src = (old ? all.oldPics : pics)[at]; P.lastElementChild.textContent = old ? 'Old' : 'New'; }; draw();
  if (P) { P.onpointerdown = () => { old = true; draw(); }; for (const k of ['pointerup', 'pointercancel', 'pointerleave']) P.addEventListener(k, () => { old = false; draw(); }); P.oncontextmenu = (e) => e.preventDefault(); }
  box.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.p) { at = +b.dataset.p; draw(); } if (b.id === 'spBack') location.href = './index.html'; if (b.id === 'spCopy') { try { navigator.clipboard.writeText(text).then(() => { b.textContent = 'Copied'; }, () => prompt('Copy this:', text)); } catch { prompt('Copy this:', text); } } };
}

// the rows in the ☰ menu (preview only)
export function speedRows(menu, { now, use, level, fps, setFps }) {
  const row = menu.querySelector('#quality').closest('.opt'), add = document.createElement('div'); add.innerHTML = `<div class="opt"><span>Drawing (preview)</span><select id="drawSel"><option value="old">As in the live game</option><option value="new">Experiment</option></select></div>
    <div class="opt"><span>Frame rate</span><select id="fpsSel"><option value="0">As smooth as it goes</option><option value="60">Up to 60, cooler phone</option><option value="30">30, longest battery</option></select></div>
    <div class="choices"><button id="findBtn">🔎 Find the slow part</button><button id="speedBtn">⚡ Speed test: old against new</button></div>`; row.after(add);
  const d = add.querySelector('#drawSel'), f = add.querySelector('#fpsSel'); d.value = now; d.onchange = () => use(d.value); f.value = String(fps); f.onchange = () => setFps(+f.value); add.querySelector('#findBtn').onclick = () => { location.href = findUrl(0, level()); }; add.querySelector('#speedBtn').onclick = () => startSpeed(level());
}
export const fastNow = () => FAST.any;
