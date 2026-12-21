// Visitor counting through the AI Showcase owner counter (same worker, site "appalachian").
// Everyone's visit is counted; only the owner, signed in on tonyispht.github.io, ever sees the numbers.
import { openDashboard } from './dashboard.js';
const API = 'https://ai-showcase-api.tonyispht.workers.dev', SITE = 'appalachian';
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const adminKey = () => get('adminKey') || '';

function visitorId() {
  let id = get('at-visitor');
  if (!/^[A-Za-z0-9-]{16,64}$/.test(id || '')) { id = (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36) + Math.random().toString(36).slice(2)); put('at-visitor', id); }
  return id;
}

export function countVisit() {
  if (adminKey() || navigator.webdriver) return;                 // the owner's own browser is left out
  let source = '';
  try { const host = new URL(document.referrer).hostname; if (host !== location.hostname) source = host; } catch {}
  fetch(`${API}/api/visit`, { method: 'POST', body: JSON.stringify({ visitor: visitorId(), source, site: SITE }), keepalive: true }).catch(() => {});
}

// Owner-only chip in the top-left corner: visitors today and players online. Tap it to open the full dashboard.
// The dashboard can hide the chip for screenshots; a tap on the (invisible) top-left corner, or Shift+D, still opens the dashboard.
export function ownerChip() {
  const key = adminKey();
  if (!key) return;
  const auth = { Authorization: `Bearer ${key}` }, chip = document.createElement('button');
  chip.id = 'ownerChip'; chip.type = 'button'; chip.title = 'Visitors today and players online (only you can see this). Tap for the dashboard.';
  chip.style.cssText = 'position:fixed;left:max(10px,env(safe-area-inset-left));top:calc(max(8px,env(safe-area-inset-top)) - 8px);z-index:8;font:600 10px/14px system-ui,sans-serif;color:#e8e2cf;background:rgba(20,24,20,.55);border:1px solid rgba(255,255,255,.14);border-radius:0 0 8px 8px;border-top:0;padding:0 7px;opacity:.8;backdrop-filter:blur(3px);-webkit-tap-highlight-color:transparent';
  const spot = document.createElement('button');                 // invisible hotspot that opens the dashboard while the chip is hidden
  spot.id = 'ownerSpot'; spot.type = 'button'; spot.setAttribute('aria-label', 'Owner dashboard');
  spot.style.cssText = 'position:fixed;left:0;top:0;width:34px;height:26px;z-index:8;opacity:0;border:0;background:none;padding:0';
  document.body.append(chip, spot);
  let chime = get('at-owner-chime') !== '0', hidden = get('at-owner-chip-hide') === '1', seen = null, ctx = null, today = 0, online = 0;
  const paint = () => {
    chip.textContent = `👁 ${today} today · 🟢 ${online}${chime ? '' : ' · 🔕'}`;
    chip.style.display = hidden ? 'none' : ''; spot.style.display = hidden ? '' : 'none';
    document.body.classList.toggle('ownerChip', !hidden);          // lets the HUD make room under the chip
  };
  const ding = (fresh) => {
    if (!chime) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      (fresh ? [659, 880, 1319] : [659, 880]).forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.14;
        o.frequency.value = f; o.type = 'sine'; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
        o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.55);
      });
    } catch {}
  };
  const open = () => openDashboard({
    API, SITE, key,
    chime: { on: () => chime, toggle: () => { chime = !chime; put('at-owner-chime', chime ? '1' : '0'); paint(); if (chime) ding(false); } },
    chip: { hidden: () => hidden, setHidden: (v) => { hidden = !!v; put('at-owner-chip-hide', hidden ? '1' : '0'); paint(); } },
  });
  chip.onclick = open; spot.onclick = open;
  addEventListener('keydown', (e) => { if (e.shiftKey && (e.key === 'D' || e.key === 'd') && !/input|textarea|select/i.test(e.target.tagName)) open(); });
  const poll = async () => {
    try {
      if (seen === null) {
        const s = await (await fetch(`${API}/api/admin/stats?tz=${new Date().getTimezoneOffset()}&site=${SITE}`, { headers: auth })).json();
        if (s.today) { today = s.today.visits; const p = await (await fetch(`${API}/api/admin/pulse?after=0&site=${SITE}`, { headers: auth })).json(); seen = p.latest; online = p.online || 0; paint(); }
        return;
      }
      const p = await (await fetch(`${API}/api/admin/pulse?after=${seen}&site=${SITE}`, { headers: auth })).json();
      online = p.online ?? online;
      if (p.visits) { today += p.visits; seen = p.latest; ding(p.fresh > 0); }
      paint();
    } catch {}
  };
  paint(); poll(); setInterval(poll, 10000);
}
