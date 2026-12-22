// Installing the game and keeping all of it on the phone, for hiking (or flying) without a signal.
import { PREVIEW, file } from './util.js';
let ask = null, off = false; const has = () => 'serviceWorker' in navigator && 'caches' in window && window.isSecureContext, installed = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
export function startOffline(skip) { off = skip; if (skip || !has()) return; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; document.dispatchEvent(new Event('at-install')); }); addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {})); }
const PRE = PREVIEW ? 'p-' : 'm-', mb = (n) => (n / 1e6).toFixed(0) + ' MB';
// what this graphics setting needs: one texture size, all shapes and all sounds
function wanted(list, q) { const hi = q === 'high' || q === 'ultra'; return Object.entries(list).filter(([f]) => { const m = f.match(/^assets\/(gen|tex)\/(.+?)-(256|512|1024|2048)-[cn]\./); if (!m) return true; if (m[1] === 'tex') return q !== 'low' && (hi || +m[3] <= 512); return m[2] === 'props' ? +m[3] === (hi ? 2048 : 1024) : +m[3] === (hi ? 1024 : 512); }); }
export async function showOffline(box, quality) {
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), close = '<div class="choices"><button data-close>Close</button></div>';
  if (off || !has()) { box.innerHTML = `<h2>📲 Offline</h2><p>This browser cannot keep the game for offline play. Try Chrome, Edge, Firefox or Safari, in a normal (not private) window.</p>${close}`; return; }
  box.innerHTML = '<h2>📲 Offline</h2><p>Checking what is already on this device…</p>';
  let info; try { info = await (await fetch('offline.json')).json(); } catch { box.innerHTML = `<h2>📲 Offline</h2><p>No connection right now. ${installed() ? 'The parts already on this device still work.' : 'Try again when you have a signal.'}</p>${close}`; return; }
  const name = `${PRE}at-files-${info.v}`, all = wanted(info.files, quality), key = (f) => new URL(file(f), location.href).href;
  const left = async () => { const c = await caches.open(name), have = new Set((await c.keys()).map((r) => r.url)); return all.filter(([f]) => !have.has(key(f))); };
  const draw = async (note = '') => {
    const l = await left(), need = l.reduce((s, x) => s + x[1], 0), total = all.reduce((s, x) => s + x[1], 0);
    box.innerHTML = `<h2>📲 Install and play offline</h2>${note ? `<p class="good">${note}</p>` : ''}<p>${l.length ? `Save the whole trail on this device: ${mb(need)} to download${need < total ? ` (${mb(total - need)} is already here)` : ''}. After that the game opens anywhere, with no signal.` : '✅ Everything is on this device. The game opens with no signal, all 2,197.9 miles of it.'}</p><p class="note">Saved for your current graphics setting. Following real hikers, other players, the leaderboard and real town maps need a connection.</p>
      <div class="bar" style="height:8px;border-radius:4px;background:rgba(255,255,255,.12);overflow:hidden;display:none"><i style="display:block;height:100%;width:0;background:#8fe08a"></i></div><div class="choices">${l.length ? '<button data-o="get">⬇️ Download for offline</button>' : ''}${ask ? '<button data-o="inst">📲 Install the app</button>' : ''}<button data-close>Close</button></div>${ask || installed() ? '' : `<p class="note">${ios ? 'To add it to your home screen on iPhone or iPad: tap Share in Safari, then “Add to Home Screen”.' : 'To add it to your home screen: open the browser menu and choose “Install app” or “Add to Home screen”.'}</p>`}`;
  };
  box.onclick = async (e) => {
    const a = e.target.dataset?.o; if (a === 'inst' && ask) { ask.prompt(); const r = await ask.userChoice; if (r.outcome === 'accepted') ask = null; draw(r.outcome === 'accepted' ? 'Installed. Look for the white blaze on your home screen.' : ''); }
    if (a !== 'get') return; e.target.disabled = true; e.target.textContent = 'Downloading…'; try { await navigator.storage?.persist?.(); } catch { /* optional */ }
    const c = await caches.open(name), l = await left(), total = l.reduce((s, x) => s + x[1], 0) || 1, bar = box.querySelector('.bar'); bar.style.display = ''; let done = 0, bad = 0; const q = [...l];
    await Promise.all(Array.from({ length: 5 }, async () => { for (let f; (f = q.shift());) { try { const r = await fetch(key(f[0])); if (!r.ok) throw 0; await c.put(key(f[0]), r); } catch { bad++; } done += f[1]; if (bar.isConnected) bar.firstElementChild.style.width = (done / total * 100).toFixed(1) + '%'; } }));
    draw(bad ? `${bad} file${bad > 1 ? 's' : ''} did not arrive. Tap download again to finish.` : 'All done. Try it in airplane mode.');
  };
  document.addEventListener('at-install', () => draw(), { once: true }); draw();
}
