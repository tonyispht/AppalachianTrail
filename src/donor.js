// Donor rewards: a patch and the birds, for anyone who donates any amount. Same file in all four trail games (2026-12-25).
// The AI Showcase worker knows who donated (Buy Me a Coffee tells it). A player types the email they used, or a code from the owner, and this browser
// gets a key: localStorage 'trails-donor' = { k, b: patch on 1/0, t: last checked }, shared by all four games. The key goes only to our own servers, which
// check it themselves, so changing that storage by hand gives nobody a patch or a bird that other players can see. Never put the key in a backup or a report.
import * as THREE from 'three';
const KEY = 'trails-donor', COFFEE = 'https://buymeacoffee.com/Tonyispht';
const read = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); return /^[0-9a-f]{48}$/.test(d?.k) ? d : null; } catch { return null; } };
let me = read();
const write = () => { try { me ? localStorage.setItem(KEY, JSON.stringify(me)) : localStorage.removeItem(KEY); } catch { /* private window: it lasts until the page closes */ } };
export const isDonor = () => !!me, donorKey = () => me?.k || '', patchOn = () => !!me && me.b !== 0;

/* ---------- the patch ---------- */
let art = null;
export function patchArt() {
  if (art) return art; const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), T = Math.PI * 2, C = 256;
  const disc = (r, f) => { g.fillStyle = f; g.beginPath(); g.arc(C, C, r, 0, T); g.fill(); };
  disc(250, '#c8922c'); disc(222, '#1f4a35');
  g.save(); g.beginPath(); g.arc(C, C, 168, 0, T); g.clip(); const sky = g.createLinearGradient(0, 90, 0, 400); sky.addColorStop(0, '#f3a44e'); sky.addColorStop(0.55, '#f8d98a'); sky.addColorStop(1, '#f8e7b8'); g.fillStyle = sky; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(300, 196, 34, 0, T); g.fill();
  const hill = (f, p) => { g.fillStyle = f; g.beginPath(); g.moveTo(0, 512); for (const [x, y] of p) g.lineTo(x, y); g.lineTo(512, 512); g.fill(); };
  hill('#6d8f86', [[60, 300], [150, 222], [205, 262], [262, 200], [340, 276], [395, 238], [470, 310]]); hill('#3c6b55', [[60, 340], [140, 290], [230, 326], [320, 282], [400, 322], [470, 300]]); hill('#1f4a35', [[60, 392], [180, 344], [300, 372], [470, 340]]);
  g.strokeStyle = '#f8e7b8'; g.lineWidth = 9; g.lineCap = 'round'; g.setLineDash([15, 15]); g.beginPath(); g.moveTo(236, 440); g.bezierCurveTo(300, 390, 170, 372, 250, 334); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#d8433f'; g.beginPath(); g.moveTo(176, 214); g.bezierCurveTo(128, 176, 142, 130, 176, 152); g.bezierCurveTo(210, 130, 224, 176, 176, 214); g.fill(); g.restore();
  g.fillStyle = '#ffe9b0'; g.font = '700 42px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const arc = (t, r, mid, dir) => { const w = [...t].map((q) => g.measureText(q).width + 5), all = w.reduce((a, b) => a + b, 0); let a = mid - dir * all / r / 2; [...t].forEach((q, i) => { a += dir * w[i] / r / 2; g.save(); g.translate(C + Math.cos(a) * r, C + Math.sin(a) * r); g.rotate(a + dir * Math.PI / 2); g.fillText(q, 0, 0); g.restore(); a += dir * w[i] / r / 2; }); };
  arc('TRAIL', 195, -Math.PI / 2, 1); arc('SUPPORTER', 195, Math.PI / 2, -1);
  g.lineWidth = 2; for (let i = 0; i < 210; i++) { const a = i / 210 * T; g.strokeStyle = i % 2 ? 'rgba(255,226,150,.5)' : 'rgba(80,50,8,.38)'; g.beginPath(); g.moveTo(C + Math.cos(a) * 224, C + Math.sin(a) * 224); g.lineTo(C + Math.cos(a + 0.025) * 249, C + Math.sin(a + 0.025) * 249); g.stroke(); }      // the stitched rim
  return (art = c);
}
const mats = {}; const V = new THREE.Vector3(), O = new THREE.Vector3(), Q = new THREE.Vector3(), inv = new THREE.Matrix4();
// sews the patch on the back of a hiker's pack, following its surface (or takes it off)
export function sewPatch(person, on, { name = 'donor-patch', art: paint = patchArt, at: [FY, FX] = [[0.66, 0.56, 0.74, 0.46, 0.36], [0, -0.16, 0.16]], size = 0.058 } = {}) {
  const pack = person?.pack; if (!pack) return; const was = pack.getObjectByName(name); if (was) { was.removeFromParent(); was.geometry.dispose(); } if (!on) return;
  pack.updateWorldMatrix(true, true); inv.copy(pack.matrixWorld).invert(); const box = new THREE.Box3(), b = new THREE.Box3(), M = new THREE.Matrix4(), ms = [], taken = [];
  pack.traverse((o) => { if (!o.isMesh || !o.geometry?.attributes.position || o.isSkinnedMesh || /-patch$/.test(o.name)) { if (/-patch$/.test(o.name) && o.userData.at) taken.push(o.userData.at); return; } ms.push(o); if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.union(b.copy(o.geometry.boundingBox).applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld))); }); if (box.isEmpty()) return;
  const w = box.max.x - box.min.x, h = box.max.y - box.min.y, cx = (box.min.x + box.max.x) / 2, R = Math.min(size, w * 0.2), ray = new THREE.Raycaster(), scale = pack.getWorldScale(new THREE.Vector3()).z || 1;
  const back = (x, y) => { O.set(x, y, box.min.z - 0.3).applyMatrix4(pack.matrixWorld); V.set(x, y, box.min.z).applyMatrix4(pack.matrixWorld).sub(O).normalize(); ray.set(O, V); ray.far = (box.max.z - box.min.z + 0.4) * scale; const q = ray.intersectObjects(ms, false)[0]; return q ? Q.copy(q.point).applyMatrix4(inv).z : null; };
  let best = null; for (const fy of FY) for (const fx of FX) { const x = cx + fx * w, y = box.min.y + fy * h; if (taken.some(([a, c, r]) => Math.hypot(a - x, c - y) < (r + R) * 1.05)) continue; const z = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, c]) => back(x + a * R, y + c * R)); if (z.some((v) => v === null)) continue; const s = Math.max(...z) - Math.min(...z) + Math.abs(fx) * 0.02 + Math.abs(fy - FY[0]) * 0.02; if (!best || s < best.s) best = { s, x, y, z: z[0], lo: Math.min(...z) }; } if (!best) return;
  const N = 8, geo = new THREE.PlaneGeometry(R * 2, R * 2, N, N), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = best.x + p.getX(i), y = best.y + p.getY(i), d = Math.hypot(p.getX(i), p.getY(i)) > R * 1.12 ? null : back(x, y), z = d === null ? best.z : Math.max(best.lo - 0.012, Math.min(best.z + 0.02, d)); p.setXYZ(i, x, y, z - 0.004); }
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); geo.index.array.reverse(); geo.computeVertexNormals();      // seen from behind
  if (!mats[name]) { const t = new THREE.CanvasTexture(paint()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.shared = true; mats[name] = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); }
  const m = new THREE.Mesh(geo, mats[name]); m.name = name; m.userData.at = [best.x, best.y, R]; pack.add(m);
}

/* ---------- the panel ---------- */
const CSS = `#donorBox{position:fixed;inset:0;z-index:22;overflow:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;background:linear-gradient(#1c2a1f,#0d1610);padding:max(14px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(24px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));box-sizing:border-box;color:#f4efdc;text-align:left;font:16px/1.45 system-ui,sans-serif}
#donorBox .in{max-width:520px;margin:0 auto}#donorBox header{display:flex;align-items:center;gap:12px}#donorBox h2{font:700 clamp(23px,6.4vw,30px)/1.1 Georgia,serif;margin:0;flex:1}#donorBox h3{font:700 17px/1.25 system-ui,sans-serif;margin:0 0 3px}#donorBox p{margin:0;font-size:15px}#donorBox button,#donorBox .coffee{min-height:50px;min-width:50px;font-size:16px;box-sizing:border-box}#donorBox .coffee{padding:13px 16px;margin:16px 0 22px}
#donorBox .gift{display:flex;gap:14px;align-items:center;margin:16px 0}#donorBox .gift>canvas,#donorBox .gift>i{flex:none;width:84px;height:84px;font:normal 56px/84px system-ui;text-align:center}#donorBox label{display:block;font-weight:600;margin-bottom:6px}#donorBox .row{display:flex;gap:8px}#donorBox input[type=text]{flex:1;min-width:0;border-radius:12px;border:1px solid rgba(240,232,200,.45);background:#0c140f;color:#f4efdc;font:16px system-ui,sans-serif;padding:12px;user-select:text;-webkit-user-select:text}
#donorBox .main{background:#f1d98c;color:#1d2417;font-weight:700}#donorBox .wide{width:100%;margin-top:14px}#donorBox .say{min-height:22px;margin:8px 0;font-weight:600;color:#ffb39c}#donorBox .dim{opacity:.78;font-size:14px;margin-top:10px}#donorBox .sw{display:flex;align-items:center;gap:12px;min-height:56px;margin:0;cursor:pointer}#donorBox .sw span{flex:1}#donorBox .sw input{width:28px;height:28px;accent-color:#f1d98c}`;
const asks = async (api, path, body) => { const r = await fetch(api + path, { method: 'POST', body: JSON.stringify(body), signal: AbortSignal.timeout?.(20000) }); let a = {}; try { a = await r.json(); } catch { /* not ours */ } return { s: r.status, a }; };
// X: { api, started(), fly(), changed(), lost(), close() }
export function startDonor(X) {
  const shut = () => { document.getElementById('donorBox')?.remove(); X.close?.(); };
  // now and then: is the key still good (a donation can be paid back)? Only a clear no from the server counts
  // It also says which hiker is theirs, when that changed (me.w), so the owner can see on the dashboard who donated. The panel says so.
  async function check(now) { if (!me) return; const w = X.who?.() || null, mark = w && `${w.cid} ${w.name}`, news = !!w && me.w?.[w.site] !== mark; if (!now && !news && Date.now() - (me.t || 0) < 864e5) return; const k = me.k; try { const { s, a } = await asks(X.api, '/api/donor/check', w ? { key: k, who: w } : { key: k }); if (s !== 200 || me?.k !== k) return; if (a.ok && w) me.w = { ...me.w, [w.site]: mark }; if (a.ok === false) { me = null; write(); X.changed(); X.lost(); } else if (a.ok) { me.t = Date.now(); write(); } } catch { /* offline: keep it */ } }
  function open() {
    document.getElementById('donorBox')?.remove(); if (!document.getElementById('donorCss')) { const s = document.createElement('style'); s.id = 'donorCss'; s.textContent = CSS; document.head.append(s); }
    const el = document.createElement('div'); el.id = 'donorBox'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Donor rewards');
    const gift = (h, t) => `<div><h3>${h}</h3><p>${t}</p></div>`;
    el.innerHTML = `<div class="in"><header><h2>${me ? '💛 Thank you!' : '💛 Donor rewards'}</h2><button data-d="x" aria-label="Close">✕</button></header>
      <p style="margin-top:8px">${me ? 'You helped keep these trails open. This is yours on all four trails.' : 'These games are free. Donate any amount and you get this on all four trails:'}</p>
      <div class="gift" id="dGift">${gift('A supporter patch', 'It goes on your pack, with a 💛 by your name. Other players see it too, and you can turn it off.')}</div>
      ${me ? `<label class="sw"><span>Show my patch</span><input type="checkbox" id="dOn" ${patchOn() ? 'checked' : ''}></label>` : ''}
      <div class="gift"><i aria-hidden="true">🦅</i>${gift('Be any of 11 birds', 'Fly anywhere and land in the trees. Other players nearby see you as the bird, with your trail name. Your own hike waits where you left it.')}</div>
      ${me ? `<button class="main wide" data-d="fly" ${X.started() ? '' : 'disabled'}>${X.started() ? '🦅 Pick a bird' : 'Start or continue a hike to fly'}</button><p class="dim">On another phone or computer, unlock it there with the same email. The maker of these games can see which hiker is yours.</p>`
      : `<a class="coffee" href="${COFFEE}" target="_blank" rel="noopener">☕ Donate on Buy Me a Coffee</a><form><label for="dIn">Already donated? Type the email you used, or a donor code</label><div class="row"><input id="dIn" type="text" inputmode="email" autocomplete="email" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="200"><button class="main">Unlock</button></div><p class="say" role="status"></p></form><p class="dim">Your email is only used to look up your donation. The maker of these games can then see which hiker is yours.</p>`}</div>`;
    document.body.append(el); el.querySelector('#dGift').prepend(Object.assign(document.createElement('canvas'), { width: 168, height: 168 })); el.querySelector('canvas').getContext('2d').drawImage(patchArt(), 0, 0, 168, 168);
    el.onclick = (e) => { const d = e.target.closest('[data-d]')?.dataset.d; if (d === 'x') shut(); else if (d === 'fly') { shut(); X.fly(); } };
    const on = el.querySelector('#dOn'); if (on) on.onchange = () => { me.b = on.checked ? 1 : 0; write(); X.changed(); };
    const f = el.querySelector('form'); if (f) f.onsubmit = async (e) => {
      e.preventDefault(); const v = f.querySelector('input').value.trim(), b = f.querySelector('button'), say = f.querySelector('.say'); if (!v) { say.textContent = 'Type the email you donated with, or a donor code.'; return; }
      b.disabled = true; b.textContent = 'Looking…'; say.textContent = ''; let no = '';
      try { const { a } = await asks(X.api, '/api/donor', v.includes('@') ? { email: v } : { code: v }); if (/^[0-9a-f]{48}$/.test(a.key || '')) { me = { k: a.key, b: 1, t: Date.now() }; write(); X.changed(); check(true); if (el.isConnected) open(); return; } no = a.error || 'That did not work. Please try again in a minute.'; } catch { no = 'Could not reach the server. Check your signal and try again.'; }
      b.disabled = false; b.textContent = 'Unlock'; say.textContent = no;
    };
  }
  addEventListener('storage', (e) => { if (e.key === KEY) { me = read(); X.changed(); if (!me) X.lost(); } });      // unlocked or changed in another tab
  setTimeout(check, 15000); setInterval(check, 60000);      // asks the server only when there is something to say
  return { open, check };
}
