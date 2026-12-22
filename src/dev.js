// Developer mode: unlocked on a device by opening the game once with #dev=<key>. Only the key's fingerprint is in the code.
import { KEYX } from './util.js';
import { ZONES } from './places.js';
import { SITES } from './landmarks.js';

const HASH = 'a9b5835dd1a8165b828deb20487a840e336051b4a170f139160c3aadf98568c1';
const ON = 'at-dev', PIN = 'at-dev-pin', HOME = 'at-dev-home' + KEYX;
const ZONE_NAMES = { kuwohi: 'Kuwohi summit woods', maxpatch: 'Max Patch', beauty: 'Beauty Spot', mcafee: 'McAfee Knob', pinnacle: 'The Pinnacle', killington: 'Killington Peak', moosilauke: 'Mount Moosilauke', baldpate: 'Baldpate Mountain', hunt: 'Katahdin Hunt Trail ridge', baxter: 'Baxter Peak summit' };
const $ = (id) => document.getElementById(id);
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };
const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('');

export const forgetHome = () => put(HOME, null);

// G: { total, mile(), go(mile), places(), restore(json), snapshot(), close(), open(), toast }
export function initDev(G) {
  let on = false; const pin = () => { const p = get(PIN) !== '0'; $('devPin').checked = p; $('devBar').classList.toggle('hidden', !(on && p)); };      // the mile buttons stay on screen unless switched off in the panel
  const show = (v) => { $('devBtn').classList.toggle('hidden', !v); on = v; pin(); if (!v) $('dev').classList.add('hidden'); };
  async function check() {
    const m = /[#&]dev=([^&]*)/.exec(location.hash);
    if (m) {
      history.replaceState(null, '', location.pathname + location.search);   // keep the key out of the address bar
      if (m[1] === 'off') { put(ON, null); G.toast('Developer mode off'); }
      else if (await sha(decodeURIComponent(m[1])) === HASH) { put(ON, HASH); G.toast('🛠 Developer mode on', 'this device will remember it', 5); }
    }
    show(get(ON) === HASH);
  }
  let list = null;
  function places() {
    const all = [...G.places(),
      ...SITES.map((s) => [s.m, s.name, '📍']),
      ...ZONES.map((z) => [(z.m0 + z.m1) / 2, ZONE_NAMES[z.id] || z.id, '📸'])];
    return all.sort((a, b) => a[0] - b[0]);
  }
  function filter() {
    const q = $('devFind').value.trim().toLowerCase(), here = G.mile();
    const rows = list.map((p, i) => [p, i]).filter(([p]) => !q || p[1].toLowerCase().includes(q));
    $('devList').innerHTML = rows.map(([p, i]) => `<button data-i="${i}"><span>${p[2]} ${p[1]}</span><b>mi ${p[0].toFixed(1)}</b></button>`).join('') || '<p>No place by that name.</p>';
    if (!q) [...$('devList').children].find((b) => list[+b.dataset.i]?.[0] >= here)?.scrollIntoView({ block: 'center' });
  }
  function refresh() {
    $('devMile').value = G.mile().toFixed(2); $('devSlide').value = G.mile();
    const home = !!get(HOME);
    $('devBack').disabled = !home; $('devKeep').disabled = !home;
  }
  function go(mi) {
    if (!Number.isFinite(mi)) return false;
    const before = get(HOME) ? null : G.snapshot();
    if (!G.go(Math.max(0, Math.min(G.total, mi)))) return false;
    if (before) put(HOME, before);
    refresh(); return true;
  }
  $('devBtn').onclick = () => { G.close(); list = places(); $('devSlide').max = G.total; $('devFind').value = ''; $('dev').classList.remove('hidden'); $('dev').scrollTop = 0; refresh(); filter(); $('dev').scrollTop = 0; };
  const typed = () => { if ($('devMile').value !== '' && go(+$('devMile').value)) G.close(); };
  $('devGo').onclick = typed;
  $('devMile').onkeydown = (e) => { if (e.key === 'Enter') typed(); };
  $('devSlide').oninput = (e) => { $('devMile').value = (+e.target.value).toFixed(2); };
  $('devSlide').onchange = (e) => go(+e.target.value);
  $('devNudge').onclick = (e) => { const d = e.target.dataset.d; if (d) go(G.mile() + +d); };
  $('devPin').onchange = (e) => { put(PIN, e.target.checked ? '1' : '0'); pin(); };
  $('devBar').onclick = (e) => { const d = e.target.dataset.d; if (d && go(G.mile() + +d)) G.toast(`Mile ${G.mile().toFixed(1)}`, `${+d > 0 ? '+' : '−'}${Math.abs(+d)} mi`, 1.6); };
  $('devFind').oninput = filter;
  $('devList').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const p = list[+b.dataset.i]; if (go(p[2] === '⛺' ? p[0] - 0.03 * G.dir() : p[0])) { G.close(); G.toast(p[1], `mile ${p[0].toFixed(1)}`, 4); } };
  $('devBack').onclick = () => { const h = get(HOME); if (h && G.restore(h)) { forgetHome(); G.close(); G.toast('Back to your real hike', `mile ${G.mile().toFixed(1)}`, 4); } };
  $('devKeep').onclick = () => { forgetHome(); refresh(); G.toast('Keeping this spot', 'your hike now continues from here', 4); };
  addEventListener('hashchange', check);
  check();
}
