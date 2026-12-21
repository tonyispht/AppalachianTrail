// The owner dashboard as its own web page (dashboard.html), so the game does not have to be running.
// It draws the same screen as the in-game dashboard (dashboard.js) and uses the same adminKey in localStorage.
// The worker checks the key on every request. This page never counts as a visit or a player.
import { openDashboard } from './dashboard.js';
const API = 'https://ai-showcase-api.tonyispht.workers.dev', SITE = 'appalachian';
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const drop = (k) => { try { localStorage.removeItem(k); } catch {} };
const $ = (s) => document.querySelector(s);

let chime = get('at-owner-chime') !== '0', audio = null;
function ding(fresh) {
  if (!chime) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    (fresh ? [659, 880, 1319] : [659, 880]).forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.14;
      o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + 0.55);
    });
  } catch {}
}
// browsers only allow sound after a first tap or key press
const unlock = () => { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {} };
addEventListener('pointerdown', unlock, { once: true });
addEventListener('keydown', unlock, { once: true });

// null = the key works, otherwise a message to show
async function check(key) {
  try {
    const r = await fetch(`${API}/api/admin/pulse?after=0&site=${SITE}`, { headers: { Authorization: `Bearer ${key}` } });
    if (r.ok) return null;
    return r.status === 401 || r.status === 403 ? 'That admin key was not accepted.' : `The server answered with an error (${r.status}). Try again in a moment.`;
  } catch { return 'Could not reach the server. Check your connection and try again.'; }
}

function show(key) {
  $('#gate').hidden = true;
  openDashboard({
    API, SITE, key,
    chime: { on: () => chime, toggle: () => { chime = !chime; put('at-owner-chime', chime ? '1' : '0'); if (chime) ding(false); } },
    chip: { hidden: () => false, setHidden: () => {} },
  });
  // no game behind this page: no corner counter to hide, and "Close" becomes "Sign out"
  $('#ownerDash [data-a=chip]').remove();
  const out = $('#ownerDash [data-a=close]');
  out.removeAttribute('data-a'); out.textContent = 'Sign out';
  out.onclick = () => { if (confirm('Sign out on this browser? The game and AI Showcase will also count it as a regular visitor again.')) { drop('adminKey'); location.reload(); } };

  // chime on new visitors, and show how many are online in the tab title
  let seen = null;
  const poll = async () => {
    try {
      const r = await fetch(`${API}/api/admin/pulse?after=${seen ?? 0}&site=${SITE}`, { headers: { Authorization: `Bearer ${key}` } });
      if (!r.ok) return;
      const p = await r.json();
      if (seen !== null && p.visits) ding(p.fresh > 0);
      seen = p.latest;
      document.title = `${p.online ? `(${p.online}) ` : ''}AT dashboard`;
    } catch {}
  };
  poll(); setInterval(poll, 10000);
}
// Escape closes the overlay in the game; here there is nothing behind it
addEventListener('keydown', (e) => { if (e.key === 'Escape') e.stopImmediatePropagation(); }, true);

async function start() {
  const saved = get('adminKey');
  if (saved) {
    const problem = await check(saved);
    if (!problem) return show(saved);
    $('#gateErr').textContent = problem;
  }
  $('#gate').hidden = false;
}
$('#gate').addEventListener('submit', async (e) => {
  e.preventDefault();
  const key = $('#gateKey').value.trim();
  if (!key) return;
  $('#gateErr').textContent = 'Checking…';
  const problem = await check(key);
  if (problem) { $('#gateErr').textContent = problem; return; }
  put('adminKey', key); $('#gateKey').value = ''; show(key);
});
start();
