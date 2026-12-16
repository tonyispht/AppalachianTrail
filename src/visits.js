// Visitor counting through the AI Showcase owner counter (same worker, site "appalachian").
// Everyone's visit is counted; only the owner, signed in on tonyispht.github.io, ever sees the numbers.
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

// Owner-only chip: today's visitors, with a chime when someone new arrives while you play.
export function ownerChip() {
  const key = adminKey();
  if (!key) return;
  const auth = { Authorization: `Bearer ${key}` }, chip = document.createElement('button');
  chip.id = 'ownerChip'; chip.type = 'button'; chip.title = 'Visitors to this game today (only you can see this). Tap to turn the chime on or off.';
  chip.style.cssText = 'position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 150px);z-index:20;font:600 12px system-ui,sans-serif;color:#e8e2cf;background:rgba(20,24,20,.78);border:1px solid rgba(255,255,255,.18);border-radius:14px;padding:4px 9px;backdrop-filter:blur(4px)';
  document.body.appendChild(chip);
  let chime = get('at-owner-chime') !== '0', seen = null, ctx = null, today = 0;
  const paint = () => { chip.textContent = `👁 ${today} today ${chime ? '🔔' : '🔕'}`; };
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
  chip.onclick = () => { chime = !chime; put('at-owner-chime', chime ? '1' : '0'); paint(); if (chime) ding(false); };
  const poll = async () => {
    try {
      if (seen === null) {
        const s = await (await fetch(`${API}/api/admin/stats?tz=${new Date().getTimezoneOffset()}&site=${SITE}`, { headers: auth })).json();
        if (s.today) { today = s.today.visits; const p = await (await fetch(`${API}/api/admin/pulse?after=0&site=${SITE}`, { headers: auth })).json(); seen = p.latest; paint(); }
        return;
      }
      const p = await (await fetch(`${API}/api/admin/pulse?after=${seen}&site=${SITE}`, { headers: auth })).json();
      if (p.visits) { today += p.visits; seen = p.latest; ding(p.fresh > 0); paint(); }
    } catch {}
  };
  paint(); poll(); setInterval(poll, 10000);
}
