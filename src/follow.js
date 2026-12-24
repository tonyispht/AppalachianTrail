// Follow a real hiker: reads the public location page they already share (Garmin inReach MapShare, SPOT) or a position pasted by hand (any other
// tracker, a text message, a map pin), and finds the matching spot on the trail. The links, the password and the positions stay in this browser:
// they are never sent to other players or stored on a server. The game's relay is only needed because Garmin does not let web pages read its feed.
import { metric } from './units.js';
import * as D from './data.js';
import { API } from './net.js';

const KEY = 'at-follow';
export let friends = []; try { friends = JSON.parse(localStorage.getItem(KEY)) || []; } catch { friends = []; }
export const saveFriends = () => { try { localStorage.setItem(KEY, JSON.stringify(friends)); } catch { /* full */ } };

/* ---------- what did they paste? ---------- */
export function parseShare(text) {
  const t = String(text || '').trim(); let m;
  if (/livetrack\.garmin\.com|live\.garmin\.com/i.test(t)) return { bad: 'That is a Garmin LiveTrack link. Those end after a day and Garmin does not let games read them. Ask your friend for their MapShare link (it starts with share.garmin.com), or paste their coordinates.' };
  if ((m = t.match(/(share|eur-share\.inreach|aus-share\.inreach|inreach)\.garmin\.com\/(?:feed\/share(?:loader)?\/|share\/)?([A-Za-z0-9_.-]{1,60})/i)) && !/^(textmessage|feed|share|account)$/i.test(m[2])) return { kind: 'garmin', id: m[2], region: /^eur/i.test(m[1]) ? 'eur' : /^aus/i.test(m[1]) ? 'aus' : '' };
  if ((m = t.match(/share\.delorme\.com\/([A-Za-z0-9_.-]{1,60})/i))) return { kind: 'garmin', id: m[1], region: '' };
  if ((m = t.match(/(?:glId=|public\/feed\/)([A-Za-z0-9]{20,40})/)) || (m = t.match(/^(0[A-Za-z0-9]{32})$/))) return { kind: 'spot', id: m[1] };
  if ((m = t.match(/maps\.findmespot\.com\/s\/([A-Za-z0-9_-]{2,40})/i))) return { kind: 'spotpage', id: m[1] };
  // a position in a message or a map link
  const dec = decodeURIComponent(t.replace(/%(?![0-9a-f]{2})/gi, '')).replace(/−/g, '-');
  if ((m = dec.match(/(?:mile|mi\.?|mm|km)\s*#?\s*(\d{1,4}(?:\.\d+)?)/i)) || (m = dec.match(/^(\d{1,4}(?:\.\d+)?)\s*(?:mi|miles?|km)?$/i))) { const mi = +m[1] / (/km/i.test(dec) || (metric() && !/mi|mm/i.test(dec)) ? 1.609344 : 1); if (mi >= 0 && mi <= D.META.total) return { kind: 'fix', mile: mi }; }
  if ((m = dec.match(/(\d{2}(?:\.\d+)?)\s*°?\s*N[\s,;]+(\d{2}(?:\.\d+)?)\s*°?\s*W/i))) return { kind: 'fix', lat: +m[1], lon: -m[2] };
  if ((m = dec.match(/(-?\d{2}\.\d{3,})\s*[,;\s/]\s*(-\d{2}\.\d{3,})/))) return { kind: 'fix', lat: +m[1], lon: +m[2] };
  return null;
}

/* ---------- reading the feeds: [{ t (ms), lat, lon, msg, event }] oldest first ---------- */
const tag = (n, k) => n.getElementsByTagName(k)[0]?.textContent?.trim() || '';
export function parseKml(text) {
  const x = new DOMParser().parseFromString(text.replace(/^\uFEFF/, ''), 'text/xml'), out = []; let name = '';
  for (const p of x.getElementsByTagName('Placemark')) {
    const d = {}; for (const q of p.getElementsByTagName('Data')) d[q.getAttribute('name')] = tag(q, 'value'); const lat = parseFloat(d.Latitude), lon = parseFloat(d.Longitude); if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const t = Date.parse(tag(p, 'when')) || Date.parse((d['Time UTC'] || '') + ' UTC'); if (!t) continue; name = d['Map Display Name'] || d.Name || name;
    out.push({ t, lat, lon, msg: (d.Text || '').slice(0, 200), event: d.Event || '', sos: /^true$/i.test(d['In Emergency'] || '') });
  }
  return { name, pts: out.sort((a, b) => a.t - b.t) };
}
export function parseSpot(j) {
  const r = j?.response; if (r?.errors) return { error: /password/i.test(JSON.stringify(r.errors)) ? 'password' : /No Mess|E-0195/i.test(JSON.stringify(r.errors)) ? 'empty' : 'notfound' };
  const f = r?.feedMessageResponse, l = [].concat(f?.messages?.message || []);
  return { name: f?.feed?.name || l[0]?.messengerName || '', pts: l.filter((m) => m && Math.abs(m.latitude) < 90 && m.latitude).map((m) => ({ t: m.unixTime * 1000, lat: +m.latitude, lon: +m.longitude, msg: String(m.messageContent || '').slice(0, 200), event: m.messageType || '', sos: /^HELP$/i.test(m.messageType) && /SOS/i.test(m.messageContent || '') })).sort((a, b) => a.t - b.t) };
}
async function relay(q) { const r = await fetch(API + '/track', { method: 'POST', body: JSON.stringify(q) }); if (!r.ok) return { error: r.status === 429 ? 'slow' : 'unreachable' }; return r.json(); }
async function read(f) {
  if (f.kind === 'garmin') { let r = await relay({ kind: 'garmin', id: f.id, region: f.region, pass: f.pass, days: 5 }); if (r.error) return r; let k = parseKml(r.kml); if (!k.pts.length) { r = await relay({ kind: 'garmin', id: f.id, region: f.region, pass: f.pass, days: 0 }); if (r.error) return r; k = parseKml(r.kml); } return k.pts.length ? k : { error: 'empty' }; }
  if (f.kind === 'spotpage') { const r = await relay({ kind: 'spotpage', id: f.id }); if (!r.feed) return { error: r.error || 'nofeed' }; f.kind = 'spot'; f.id = r.feed; }
  if (f.kind === 'spot') { const r = await fetch(`https://api.findmespot.com/spot-main-web/consumer/rest-api/2.0/public/feed/${f.id}/message.json${f.pass ? '?feedPassword=' + encodeURIComponent(f.pass) : ''}`); const s = parseSpot(await r.json()); return s.error ? s : s.pts.length ? s : { error: 'empty' }; }
  return null;                                           // a pasted position has no feed
}
export const WHY = { password: 'That page needs a password. Ask your friend for it and type it in the password box.', notfound: 'There is no shared page with that name. Check the link with your friend.', empty: 'The page works, but it has no recent positions yet. The game keeps checking.', nofeed: 'That SPOT page does not give out its feed. Ask your friend for the feed ID (SPOT account → XML Feed) and paste that.', slow: 'Too many checks at once. Try again in a minute.', unreachable: 'Could not reach the tracker just now. The game will keep trying.', garmin: 'Garmin did not answer just now. The game will keep trying.' };

/* ---------- from a position to the trail ---------- */
let G = null; const STEP = 160;
function grid() { if (G) return G; const n = Math.floor(D.TOTAL_M / STEP) + 1; G = { n, a: new Float64Array(n), o: new Float64Array(n) }; for (let i = 0; i < n; i++) { G.a[i] = D.latAt(i * STEP); G.o[i] = D.lonAt(i * STEP); } return G; }
export function snap(lat, lon, hint = null) {              // { s, off } metres along the trail and metres away from it
  const g = grid(), kx = Math.cos(lat * Math.PI / 180) * 111320, kz = 110950, d2 = (a, o) => ((a - lat) * kz) ** 2 + ((o - lon) * kx) ** 2; let b = 0, bd = 1e18;
  for (let i = 0; i < g.n; i++) { let d = d2(g.a[i], g.o[i]); if (hint !== null) d += (Math.abs(i * STEP - hint) * 0.004) ** 2; if (d < bd) { bd = d; b = i; } }
  let s = b * STEP, m = 1e18; for (let q = Math.max(0, s - STEP); q <= Math.min(D.TOTAL_M, s + STEP); q += 5) { const d = d2(D.latAt(q), D.lonAt(q)); if (d < m) { m = d; s = q; } } return { s, off: Math.sqrt(m) };
}
const ON = 900, AROUND = 25000;                           // on the trail; in a town or on a side trail
export function digest(f, r) {
  const pts = r.pts.slice(-400); let h = null; const on = []; for (const p of pts) { const q = snap(p.lat, p.lon, h); p.s = q.s; p.off = q.off; if (q.off < ON) { on.push(p); h = q.s; } }
  const last = pts[pts.length - 1], q = { t: last.t, lat: last.lat, lon: last.lon, s: last.s, off: last.off, sos: last.sos, where: last.off < ON ? 'trail' : last.off < AROUND ? 'near' : 'away', v: 0, dir: f.fix?.dir || 1, day: 0 };
  const prev = [...on].reverse().find((p) => last.t - p.t > 8 * 60e3 && last.t - p.t < 3 * 36e5); if (q.where === 'trail' && prev) q.v = Math.abs(last.s - prev.s) / ((last.t - prev.t) / 1000);
  const far = [...on].reverse().find((p) => Math.abs(p.s - last.s) > 1200); if (far) q.dir = last.s > far.s ? 1 : -1;
  const today = new Date(last.t).toDateString(); const td = on.filter((p) => new Date(p.t).toDateString() === today); for (let i = 1; i < td.length; i++) { const d = Math.abs(td[i].s - td[i - 1].s); if (d > 40 && d < 40000) q.day += d; }
  if (q.v > 2.6) q.v = 0;                                 // faster than a hiker: in a car
  const note = [...pts].reverse().find((p) => p.msg && Date.now() - p.t < 3 * 864e5); q.msg = note ? { text: note.msg, t: note.t } : null; q.path = on.slice(-60).map((p) => [p.t, Math.round(p.s)]); f.fix = q; if (r.name && !f.name) f.name = r.name.slice(0, 24);
}
// where they most likely are this minute: walk on from a fresh ping, never further than the next one would show
export function now(f) { const q = f.fix; if (!q) return null; const age = (Date.now() - q.t) / 1000, going = q.where === 'trail' && q.v > 0.35 && age < 1500; return { s: Math.max(0, Math.min(D.TOTAL_M, q.s + (going ? q.dir * q.v * Math.min(age, 1200) : 0))), going, age, v: going ? q.v : 0 }; }

let timer = null, listeners = []; const busy = new Set();
export const onChange = (fn) => listeners.push(fn); const tell = (f) => listeners.forEach((fn) => fn(f));
export async function refresh(f, force = false) {
  if (busy.has(f.id) || f.kind === 'fix') return f.err || null; if (!force && Date.now() - (f.asked || 0) < 170e3) return f.err || null; busy.add(f.id); f.asked = Date.now();     // SPOT asks for at least 2.5 minutes between reads
  try { const r = await read(f); if (r?.error) f.err = r.error; else if (r) { delete f.err; digest(f, r); } } catch { f.err = 'unreachable'; } finally { busy.delete(f.id); }
  saveFriends(); tell(f); return f.err || null;
}
export async function add({ link, name, pass, look }) {
  const p = parseShare(link); if (!p) return { error: 'That does not look like a tracker link or a position. Paste a share.garmin.com link, a SPOT share link or feed ID, coordinates like 35.6123, -83.4950, or a trail mile.' }; if (p.bad) return { error: p.bad };
  if (friends.length >= 8) return { error: 'You can follow up to 8 hikers at a time.' }; const f = { key: Math.random().toString(36).slice(2, 9), name: String(name || '').trim().slice(0, 24), look: look || null, pass: pass || '', id: p.id || Math.random().toString(36).slice(2), kind: p.kind, region: p.region };
  if (p.kind === 'fix') { move(f, p); friends.push(f); saveFriends(); tell(f); return { f }; }
  if (friends.some((q) => q.id === f.id)) return { error: 'You already follow that one.' }; const e = await refresh(f, true); if (e && !['empty', 'unreachable', 'slow', 'garmin'].includes(e)) return { error: WHY[e] || WHY.unreachable };
  if (!f.name) f.name = f.kind === 'garmin' ? f.id : 'My friend'; friends.push(f); saveFriends(); tell(f); return { f, note: e ? WHY[e] : '' };
}
function move(f, p) { const lat = p.lat ?? D.latAt(p.mile * D.MI), lon = p.lon ?? D.lonAt(p.mile * D.MI), old = f.fix; digest(f, { pts: [...(old ? [{ t: old.t, lat: old.lat, lon: old.lon }] : []), { t: Date.now(), lat, lon }] }); }
export function update(f, text) { const p = parseShare(text); if (p?.kind !== 'fix') return 'Paste coordinates or a trail mile.'; move(f, p); saveFriends(); tell(f); return null; }
export function drop(f) { friends = friends.filter((q) => q !== f); saveFriends(); tell(null); }
export function start() { if (timer) return; const all = () => { if (!document.hidden) friends.forEach((f, i) => setTimeout(() => refresh(f), i * 2500)); }; all(); timer = setInterval(all, 5 * 60e3); document.addEventListener('visibilitychange', () => { if (!document.hidden) all(); }); }
