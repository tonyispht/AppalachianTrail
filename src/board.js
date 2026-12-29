import { PREVIEW } from './util.js';
// Public leaderboard: every hiker who has walked a little is listed automatically by trail name, with their best mile.
// The same worker as the visitor counter. A player can hide themselves with one switch; the owner can remove any row.
// The owner's own browser (adminKey saved), bots, ?test and ?trailer never post.
const API = 'https://ai-showcase-api.tonyispht.workers.dev', SITE = 'appalachian';
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const rid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36) + Math.random().toString(36).slice(2));
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let cfg = null, last = 0, timer = 0, dirty = false;

function visitorId() {
  let id = get('at-visitor');
  if (!/^[A-Za-z0-9-]{16,64}$/.test(id || '')) { id = rid(); put('at-visitor', id); }
  return id;
}
export const hidden = () => get('at-board-hide') === '1';
export const posting = () => !!cfg && !get('adminKey') && !navigator.webdriver;

// cfg: { snapshot() -> { cid, name, mile, days, hrs, mode, route, type, finished, stats } | null, ensureCid() -> id }
export function startBoard(c) {
  if (cfg) return;
  cfg = c;
  if (!posting()) return;
  timer = setInterval(() => post(), 120000);              // falls, finishes and leaving the page still post at once
  document.addEventListener('visibilitychange', () => { if (document.hidden) post(true); });
}

// call when something worth a refresh happened (a fall, a hospital trip, a finish)
export function nudge() { dirty = true; setTimeout(() => post(), 4000); }

export function post(force = false) {
  if (!posting() || hidden()) return;
  const now = Date.now();
  if (!force && now - last < 20000) return;
  const s = cfg.snapshot();
  if (!s || !s.name || s.mile < 0.5) return;
  last = now; dirty = false;
  if (PREVIEW) return;
  try { fetch(`${API}/api/board`, { method: 'POST', keepalive: true, body: JSON.stringify({ site: SITE, visitor: visitorId(), ...s }) }).catch(() => {}); } catch {}
}

export function setHidden(on) {
  if (PREVIEW) return;
  put('at-board-hide', on ? '1' : '0');
  try { fetch(`${API}/api/board`, { method: 'POST', body: JSON.stringify({ site: SITE, visitor: visitorId(), cid: cfg?.ensureCid?.() || 'none-none-none', hide: !!on }) }).catch(() => {}); } catch {}
  if (!on) setTimeout(() => post(true), 300);
}

export async function fetchBoard({ tab = 'furthest', mode = '', me = '', limit = 50 } = {}) {
  const q = new URLSearchParams({ site: SITE, tab, limit: String(limit) });
  if (mode) q.set('mode', mode);
  if (me) q.set('me', me);
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(`${API}/api/board?${q}`, { signal: ctl.signal });
    if (!r.ok) throw new Error(String(r.status));
    return await r.json();
  } finally { clearTimeout(t); }
}

const ROUTE = { nobo: 'Northbound', sobo: 'Southbound', flip: 'Flip-flop' };
const when = (ms) => { const m = Math.max(0, (Date.now() - ms) / 60000); return m < 3 ? 'hiking now' : m < 90 ? `${Math.round(m)} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };

const WHAT = {
  furthest: 'Every hiker who sets out is listed by trail name, so you can show off how far you got. Only miles you walked count, not rides.',
  thru: 'Hikers who walked the whole trail, by days on the trail. Record attempts have a list of their own.',
  fkt: 'Fastest known time: record attempts that ran the whole trail. Their clock counts running, stops and naps.',
  falls: 'Who called the rescue helicopter most often.'
};
const clock = (h) => { const n = Math.round(h); return `${Math.floor(n / 24)}d ${n % 24}h`; };      // 47.6 hours is 2d 0h, not 1d 24h

// the panel. ctx: { box, show(id), close(), me(), total, onCard() }
export function openBoard(ctx, state = {}) {
  const st = { tab: state.tab || 'furthest', mode: state.mode || '' };
  const box = ctx.box;
  const draw = (data, err) => {
    const me = ctx.me();
    const tabs = [['furthest', '📍 Furthest'], ['thru', '⏱ Fastest'], ['fkt', '🏃 FKT'], ['falls', '🚁 Falls']], race = st.tab === 'thru' || st.tab === 'fkt';
    let h = `<h2>🏆 Leaderboard</h2><p>${WHAT[st.tab]}</p>` +
      `<div class="bdTabs">${tabs.map(([k, l]) => `<button data-tab="${k}" class="${st.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>` +
      `<div class="opt bdMode"><span>Show</span><select id="bdMode"><option value="">Everyone</option><option value="challenge"${st.mode === 'challenge' ? ' selected' : ''}>Real Hike</option><option value="peaceful"${st.mode === 'peaceful' ? ' selected' : ''}>Peaceful Walk</option></select></div>`;
    if (err) h += '<p>The leaderboard could not be reached. Check your connection and try again.</p>';
    else if (!data) h += '<p>Loading…</p>';
    else if (!data.list.length) h += `<p>${st.tab === 'fkt' ? 'No record attempt has finished yet. Will yours be the first?' : st.tab === 'thru' ? 'Nobody has finished a thru-hike yet. Be the first!' : 'No hikers listed yet.'}</p>`;
    else {
      const rowHTML = (r, extra = '') => {
        const you = r.id && r.id === me, medal = r.rank === 1 ? '🥇' : r.rank === 2 ? '🥈' : r.rank === 3 ? '🥉' : `#${r.rank}`;
        const big = st.tab === 'fkt' ? clock(r.hrs) : st.tab === 'thru' ? `${r.days} day${r.days === 1 ? '' : 's'}` : st.tab === 'falls' ? `${r.falls} fall${r.falls === 1 ? '' : 's'}` : r.finished ? '🏔️ Finished' : `mile ${r.mile.toFixed(r.mile < 100 ? 1 : 0)}`;
        const sub = [r.finished && !race ? 'finished' : '', race || r.type === 'fkt' ? '' : `day ${r.days}`, r.mode === 'peaceful' ? 'Peaceful' : 'Real Hike', ROUTE[r.route] || '', r.type === 'fkt' && st.tab !== 'fkt' ? 'FKT' : '', r.falls ? `${r.falls} fall${r.falls === 1 ? '' : 's'}` : '', r.hospital ? `${r.hospital} hospital` : ''].filter(Boolean).join(' · ');
        return `<div class="bdRow${you ? ' you' : ''}${extra}"><span class="bdRank">${medal}</span><span class="bdName"><b>${esc(r.name)}${you ? ' (you)' : ''}</b><small>${esc(sub)} · ${when(r.updated)}</small><i style="width:${Math.min(100, r.mile / ctx.total * 100).toFixed(1)}%"></i></span><b class="bdMile">${big}</b></div>`;
      };
      h += `<div class="bdList">${data.list.map((r) => rowHTML(r)).join('')}</div>`;
      if (data.mine && !data.list.some((r) => r.id)) h += `<div class="bdList"><div class="bdGap">…</div>${rowHTML(data.mine, ' pinned')}</div>`;
      h += `<p class="bdCount">${data.total.toLocaleString()} hiker${data.total === 1 ? '' : 's'} listed</p>`;
    }
    h += `<div class="choices"><button id="bdCard">📸 My hiker card</button><button id="bdHide">${hidden() ? '👁 Show me on the leaderboard again' : '🙈 Hide me from the leaderboard'}</button><button data-close>Close</button></div>`;
    h += '<p style="opacity:.6;font-size:11.5px">Your trail name and trail stats are public here. Rude names are replaced automatically. Hiding removes all of your hikers from the list.</p>';
    box.innerHTML = h; ctx.show('boardBox');
    box.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { st.tab = b.dataset.tab; load(); }; });
    const sel = box.querySelector('#bdMode'); if (sel) sel.onchange = () => { st.mode = sel.value; load(); };
    box.querySelector('#bdCard').onclick = () => ctx.onCard();
    box.querySelector('#bdHide').onclick = () => { setHidden(!hidden()); draw(data, err); };
  };
  const load = () => { draw(null, false); fetchBoard({ tab: st.tab, mode: st.mode, me: ctx.me() }).then((d) => draw(d, false)).catch(() => draw(null, true)); };
  load();
}
