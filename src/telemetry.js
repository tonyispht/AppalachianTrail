import { PREVIEW } from './util.js';
// Anonymous play stats for the owner dashboard (same worker as the visitor counter, site "appalachian").
// A ping every 60 s while the game is open (that is "players online") plus a few named events.
// Nothing personal is sent: a random browser ID (hashed by the worker), device type, graphics level, mile, character looks,
// and (with events) the hiker's trail name, day, miles and the referring site's name.
// The owner's own browser (adminKey saved), bots, ?test and ?trailer are never counted.
const API = 'https://ai-showcase-api.tonyispht.workers.dev', SITE = 'appalachian';
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const rid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36) + Math.random().toString(36).slice(2));

let on = false, sid = '', snap = null, who = null, timer = 0;

function visitorId() {
  let id = get('at-visitor');
  if (!/^[A-Za-z0-9-]{16,64}$/.test(id || '')) { id = rid(); put('at-visitor', id); }
  return id;
}
export function deviceKind() {
  const small = Math.min(screen.width || 0, screen.height || 0);
  const coarse = matchMedia('(pointer: coarse)').matches;
  return coarse && small < 600 ? 'phone' : coarse ? 'tablet' : 'desktop';
}
const send = (path, body) => { if (PREVIEW) return; try { fetch(`${API}/api/${path}`, { method: 'POST', body: JSON.stringify({ site: SITE, sid, ...body }), keepalive: true }).catch(() => {}); } catch {} };

// The page often loads again in the middle of a game (a phone clears a background tab, or a refresh for a new version): that is still the same play session.
const TAB = SITE + '-stat', KEEP = 10 * 60000; let tab = {};
const stay = () => { tab.at = Date.now(); try { sessionStorage.setItem(TAB, JSON.stringify(tab)); } catch {} };
function session() { try { tab = JSON.parse(sessionStorage.getItem(TAB) || '{}') || {}; } catch { tab = {}; } if (!/^[A-Za-z0-9-]{16,64}$/.test(tab.sid || '') || !(Date.now() - tab.at < KEEP)) tab = { sid: rid() }; stay(); return tab.sid; }
const VER = document.querySelector('meta[name="game-version"]')?.content || '';

function ping() {
  if (!on || document.hidden) return;
  const s = (snap && snap()) || {}; stay();
  send('ping', { visitor: visitorId(), device: deviceKind(), q: s.q || '', mode: s.mode || '', mile: s.mile || 0 });
}

// snapshot() returns { mile, mode, q } for the current moment
export function startStats(snapshot, hiker) {
  if (on || get('adminKey') || navigator.webdriver) return;
  on = true; snap = snapshot; who = hiker; sid = session();
  ping();
  timer = setInterval(ping, 60000);                    // the server counts a player as online for 2 minutes and only stored every second 30 s ping anyway
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ping(); });
}

// kinds the worker accepts: start, resume, char, preset, finish, hospital, fall, lowfps, milestone ({ what, to })
export function track(kind, data = {}) {
  if (!on) return;
  if (kind === 'resume') { if (tab.back) return; tab.back = 1; stay(); } else if (kind === 'start') { tab.back = 1; stay(); }          // one "came back" a session, however often the page reloads
  let from = '';
  try { const host = new URL(document.referrer).hostname; if (host !== location.hostname) from = host; } catch {}
  send('event', { kind, data: { ...data, v: VER.replace(/^v/, '') }, who: { ...((who && who()) || {}), from } });            // the first ping went out at start-up, so the session already exists
}

// a short, anonymous summary of a hiker's look (no names, no photos)
export function lookSummary(look = {}) {
  const age = look.age || 0, size = look.size ?? 0.4;
  return {
    sex: look.sex === 'f' ? 'f' : look.sex === 'm' ? 'm' : 'other',
    age: age < 26 ? 'young' : age < 45 ? 'adult' : age < 62 ? 'middle' : 'senior',
    size: size < 0.3 ? 'slim' : size < 0.6 ? 'average' : 'big',
    hair: look.hair?.style || '', beard: look.beard?.style || 'none', top: look.top?.kind || '', hat: look.hat?.kind || 'none',
  };
}
