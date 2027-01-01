// Appalachian Trail game server (Cloudflare Worker "appalachian-trail", separate from the AI Showcase worker).
//  POST /track   reads a public Garmin MapShare feed (or finds the feed ID on a SPOT share page) for the player's own browser. Only those two sites can be
//                asked for, nothing is stored, and a MapShare password is passed on and forgotten.
//  GET  /room    WebSocket: players on the trail see each other, wave, and say short things to whoever is close. Names and words are filtered, talk is
//                slowed down, and anyone can report a line. Talk is deleted after half an hour unless it was reported.
//                The owner alone can be an animal, watch a player unseen (z) and put animals in the woods (zoo).
//  /chat         the owner reads reported lines, and dismisses them or silences the speaker.
//  /parcel       a hiker on the way from one device to another (src/backup.js, all four games). It arrives locked with a code this server never sees, and is
//                deleted after two days.
//  /link         linked devices (src/link.js): the newest hikes of a player who asked for it, locked the same way, with a version number. A save is taken only
//                when it builds on the newest version. Deleted by the player, or after a year without a visit.
//  /log          the registers at the shelters, signed by players. Filtered, rate limited, reportable; the owner can delete.
import { DurableObject } from 'cloudflare:workers';

const ORIGINS = /^https:\/\/tonyispht\.github\.io$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const cors = (o) => ({ 'Access-Control-Allow-Origin': ORIGINS.test(o || '') ? o : 'https://tonyispht.github.io', 'Access-Control-Allow-Headers': 'content-type, authorization', 'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS', 'Access-Control-Expose-Headers': 'x-rev', Vary: 'Origin' });
const json = (v, o, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...cors(o) } });

/* ---------- names and entries ---------- */
const BAD = ['fuck', 'shit', 'cunt', 'nigg', 'faggot', 'fag', 'bitch', 'whore', 'slut', 'rape', 'rapist', 'nazi', 'hitler', 'penis', 'vagina', 'dick', 'cock', 'pussy', 'porn', 'asshole', 'bastard', 'retard', 'kike', 'spic', 'chink', 'tranny', 'molest', 'pedo', 'cum', 'jizz', 'dildo', 'kkk', 'killyourself', 'kys', 'suicide'];
const FINE = /cockatoo|peacock|hancock|dickens|dickey|grape|drape|scrape|cucumber|document|circumference|scunthorpe|spice|spicy|cocktail|shitake|therapist|raccoon|moby/g;
const plain = (t) => String(t).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
export function rude(t) {
  const a = plain(t).replace(FINE, ' '), leet = a.replace(/[@4]/g, 'a').replace(/3/g, 'e').replace(/[1!|]/g, 'i').replace(/0/g, 'o').replace(/[$5]/g, 's').replace(/7/g, 't');
  const words = leet.split(/[^a-z]+/), run = leet.replace(/[^a-z]/g, ''), short = new Set(['cum', 'kys', 'kkk', 'fag', 'spic', 'rape', 'dick', 'cock', 'pedo', 'kike']);
  return BAD.some((b) => (short.has(b) ? words.some((w) => w === b || w === b + 's' || w === b + 'e' + 'd') : run.includes(b)));
}
const cleanName = (n) => { const t = String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 24); return !t || rude(t) || /https?:|www\.|\.com|@/i.test(t) ? 'Hiker' : t; };
export function badEntry(t) { return rude(t) ? 'Keep it friendly: that entry has a word the register will not take.' : /https?:|www\.|\.(com|net|org|io|gg|tv)\b|@\w/i.test(t) ? 'No links or handles in the register, please.' : t.replace(/\D/g, '').length >= 7 ? 'No phone numbers in the register, please.' : null; }

// Talk is read word by word ("push it" is fine), unlike names and registers. Returns why not, or null.
const mix = (w) => [w, w.replace(/(.)\1{2,}/g, '$1'), w.replace(/(.)\1+/g, '$1')], WHOLE = new Set(['cum', 'kys', 'kkk', 'fag', 'spic', 'rape', 'dick', 'cock', 'pedo', 'kike']);
export function badTalk(t) {
  const a = plain(t).replace(FINE, ' ').replace(/retardant|shii?take/g, ' ');
  if (/suicid|kill(ing)? ?my ?self|\b(want|going) to die\b/.test(a)) return 'If things feel heavy right now, please talk to someone you trust. In the US you can call or text 988 at any hour.';
  const l = a.replace(/[@4]/g, 'a').replace(/3/g, 'e').replace(/(?<=[a-z0-9])[1!|](?=[a-z0-9])/g, 'i').replace(/0/g, 'o').replace(/[$5]/g, 's').replace(/7/g, 't');
  const words = [...l.split(/[^a-z]+/), ...(l.match(/(?<![a-z])[a-z](?:[^a-z]+[a-z](?![a-z])){2,}/g) || []).map((w) => w.replace(/[^a-z]/g, ''))].flatMap(mix);
  if (BAD.some((b) => words.some((w) => (WHOLE.has(b) ? w === b || w === b + 's' || w === b + 'ed' : w.includes(b)))) || /kill ?(your|ur) ?self/.test(l) || /[a-z][\u0370-\u04ff]|[\u0370-\u04ff][a-z]/.test(a)) return 'Keep it friendly: that has a word other hikers should not have to read.';
  if (/https?:|www\.|\w\.(com|net|org|io|gg|tv|me)\b|@\w|\b(snapchat|my snap|discord|insta|instagram|whatsapp|telegram|kik|onlyfans)\b/.test(a)) return 'No links or accounts, please. Trail names only out here.';
  if (/\d(\D{0,3}\d){6,}/.test(a)) return 'No phone numbers, please.';
  if (/how old (are|r) (you|u)|\basl\b|send (me )?(a |your |some )?(pic|photo|nude)|where do (you|u) live/.test(a)) return 'No personal questions, please. Ask about the trail instead.';
  return null;
}

const lastHit = new Map();                                // a light per-address brake; good enough inside one isolate
function tooFast(key, n, ms) { const now = Date.now(), a = (lastHit.get(key) || []).filter((t) => now - t < ms); a.push(now); lastHit.set(key, a); if (lastHit.size > 4000) lastHit.clear(); return a.length > n; }

async function track(req, origin) {
  let q; try { q = JSON.parse((await req.text()).slice(0, 2000)); } catch { return json({ error: 'bad request' }, origin, 400); }
  const ask = (url, headers = {}) => fetch(url, { headers: { 'User-Agent': 'AppalachianTrailGame/1.0 (+https://github.com/tonyispht/AppalachianTrail)', ...headers }, redirect: 'manual', signal: AbortSignal.timeout(15000) });
  try {
    if (q.kind === 'garmin' && /^[A-Za-z0-9_.-]{1,60}$/.test(q.id || '')) {
      const host = { eur: 'eur-share.inreach.garmin.com', aus: 'aus-share.inreach.garmin.com' }[q.region] || 'share.garmin.com', days = Math.min(30, Math.max(0, +q.days || 0));
      const url = `https://${host}/Feed/Share/${encodeURIComponent(q.id)}${days ? `?d1=${new Date(Date.now() - days * 864e5).toISOString().slice(0, 16)}z` : ''}`;
      const pass = typeof q.pass === 'string' && q.pass ? { Authorization: 'Basic ' + btoa(unescape(encodeURIComponent(':' + q.pass.slice(0, 80)))) } : {};
      const r = await ask(url, pass); if (r.status === 401 || r.status === 403) return json({ error: 'password' }, origin); if (!r.ok) return json({ error: 'garmin', status: r.status }, origin);
      const t = await r.text(); if (!t.includes('<kml')) return json({ error: 'notfound' }, origin); return json({ kml: t.slice(0, 4e6) }, origin);
    }
    if (q.kind === 'spotpage' && /^[A-Za-z0-9_-]{2,40}$/.test(q.id || '')) {
      const r = await ask(`https://maps.findmespot.com/s/${q.id}`), t = r.ok ? (await r.text()).slice(0, 2e6) : '', m = t.match(/\b0[A-Za-z0-9]{32}\b/); return json(m ? { feed: m[0] } : { error: 'nofeed' }, origin);
    }
  } catch { return json({ error: 'unreachable' }, origin); }
  return json({ error: 'bad request' }, origin, 400);
}

// The owner key is the one the AI Showcase worker already checks (service binding SHOWCASE); this worker passes it on and remembers only a hash of a right answer for 10 minutes.
const good = new Map();
async function ownerKey(key, env) {
  if (!/^.{6,200}$/.test(key)) return false; const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ft-owner|' + key)))].join(); if (good.get(h) > Date.now()) return true;
  try { const q = new Request((env.OWNER_URL || 'https://ai-showcase-api.tonyispht.workers.dev') + '/api/admin/pulse?site=showcase', { headers: { Authorization: 'Bearer ' + key } }), ok = (await (env.OWNER_URL ? fetch(q) : env.SHOWCASE.fetch(q))).status === 200; if (ok) { if (good.size > 20) good.clear(); good.set(h, Date.now() + 6e5); } return ok; } catch { return false; }
}
// Donors get a key from the AI Showcase worker (POST /api/donor). It opens two things here: the patch beside their name, and being a bird.
const BIRDS = /^(eagle|golden|redtail|peregrine|vulture|barred|greathorn|barnowl|raven|bluejay|cardinal)$/, gave = new Map();
async function donorKey(key, env) {
  if (!/^[0-9a-f]{48}$/.test(key)) return false; if (gave.get(key) > Date.now()) return true;
  try { const b = { method: 'POST', body: JSON.stringify({ key }) }, r = env.OWNER_URL ? await fetch(env.OWNER_URL + '/api/donor/check', b) : await env.SHOWCASE.fetch(new Request('https://donor.internal/', b)), ok = r.ok && (await r.json()).ok === true; if (ok) { if (gave.size > 300) gave.clear(); gave.set(key, Date.now() + 6e5); } return ok; } catch { return false; }
}
const isOwner = (req, env) => ownerKey((req.headers.get('Authorization') || '').replace(/^Bearer /, ''), env);

export default {
  async fetch(req, env) {
    const u = new URL(req.url), o = req.headers.get('Origin') || '', ip = req.headers.get('CF-Connecting-IP') || '';
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(o) });
    if (u.pathname === '/health') return json({ ok: true }, o);
    if (!ORIGINS.test(o)) return json({ error: 'origin' }, o, 403);
    if (u.pathname === '/track' && req.method === 'POST') return tooFast('t' + ip, 20, 60000) ? json({ error: 'slow' }, o, 429) : track(req, o);
    if (u.pathname === '/parcel') {
      const id = u.searchParams.get('id') || '', box = env.TRAIL.getByName('parcels'); if (!/^[0-9a-f]{32}$/.test(id)) return json({ error: 'bad request' }, o, 400);
      if (req.method === 'GET') { if (tooFast('g' + ip, 20, 60000)) return json({ error: 'slow' }, o, 429); const b = await box.fetchParcel(id); return b ? new Response(b, { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'no-store', ...cors(o) } }) : json({ error: 'none' }, o, 404); }
      if (req.method === 'DELETE') { if (tooFast('g' + ip, 20, 60000)) return json({ error: 'slow' }, o, 429); return json(await box.dropParcel(id), o); }
      if (req.method !== 'POST') return json({ error: 'bad request' }, o, 400); if (tooFast('q' + ip, 12, 36e5)) return json({ error: 'slow' }, o, 429);
      if (+req.headers.get('content-length') > PARCEL) return json({ error: 'big' }, o, 413); const b = await req.arrayBuffer(); if (b.byteLength > PARCEL) return json({ error: 'big' }, o, 413); if (b.byteLength < 40) return json({ error: 'bad request' }, o, 400);
      const r = await box.keepParcel(id, b); return json(r, o, r.ok ? 200 : r.error === 'taken' ? 409 : 503);
    }
    if (u.pathname === '/link') {
      const id = u.searchParams.get('id') || '', rev = Math.floor(+u.searchParams.get('rev')) || 0, box = env.TRAIL.getByName('links'); if (!/^[0-9a-f]{32}$/.test(id) || rev < 0) return json({ error: 'bad request' }, o, 400);
      if (req.method === 'GET') { if (tooFast('k' + ip, 30, 60000)) return json({ error: 'slow' }, o, 429); const r = await box.linkGet(id, rev); return !r ? json({ error: 'none' }, o, 404) : !r.body ? new Response(null, { status: 204, headers: cors(o) }) : new Response(r.body, { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'no-store', 'x-rev': String(r.rev), ...cors(o) } }); }
      if (tooFast('h' + ip, 120, 36e5)) return json({ error: 'slow' }, o, 429); if (req.method === 'DELETE') return json(await box.linkDrop(id), o); if (req.method !== 'POST') return json({ error: 'bad request' }, o, 400);
      if (+req.headers.get('content-length') > LINK) return json({ error: 'big' }, o, 413); const b = await req.arrayBuffer(); if (b.byteLength > LINK) return json({ error: 'big' }, o, 413); if (b.byteLength < 40) return json({ error: 'bad request' }, o, 400);
      const r = await box.linkPut(id, rev, b); return json(r, o, r.ok ? 200 : r.error === 'old' ? 409 : r.error === 'none' ? 404 : 503);
    }
    if (u.pathname === '/room') { if (req.headers.get('Upgrade') !== 'websocket') return json({ error: 'websocket' }, o, 426); if (tooFast('r' + ip, 20, 60000)) return json({ error: 'slow' }, o, 429); return env.TRAIL.getByName('trail').fetch(req); }
    if (u.pathname === '/chat') {
      if (tooFast('c' + ip, 30, 60000)) return json({ error: 'slow' }, o, 429); if (!(await isOwner(req, env))) return json({ error: 'owner only' }, o, 403); const room = env.TRAIL.getByName('trail');
      if (req.method === 'GET') return json({ entries: await room.reports() }, o);
      let b; try { b = JSON.parse((await req.text()).slice(0, 200)); } catch { return json({ error: 'bad request' }, o, 400); } return json(await room.judge(+b.id, !!b.hush), o);
    }
    if (u.pathname === '/log') {
      const log = env.TRAIL.getByName('log');
      if (req.method === 'GET') { const m = parseFloat(u.searchParams.get('m')); return Number.isFinite(m) ? json({ entries: await log.entries(m) }, o) : u.searchParams.get('all') && (await isOwner(req, env)) ? json({ entries: await log.recent() }, o) : json({ error: 'bad request' }, o, 400); }
      if (tooFast('l' + ip, 12, 60000)) return json({ error: 'slow' }, o, 429);
      let b; try { b = JSON.parse((await req.text()).slice(0, 1500)); } catch { return json({ error: 'bad request' }, o, 400); }
      if (req.method === 'DELETE') return (await isOwner(req, env)) ? json(await log.wipe(+b.id), o) : json({ error: 'owner only' }, o, 403);
      if (b.report) return json(await log.report(+b.report, String(b.who || '').slice(0, 64)), o);
      const text = String(b.text || '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, 140), m = +b.m; if (!text || !Number.isFinite(m) || m < 0 || m > 2300) return json({ error: 'bad request' }, o, 400);
      const no = badEntry(text); return no ? json({ error: no }, o) : json(await log.sign(Math.round(m * 10) / 10, cleanName(b.name), text, String(b.who || '').slice(0, 64), ip), o);
    }
    return json({ error: 'not found' }, o, 404);
  }
};

const PARCEL = 18e5, PARCEL_DAYS = 2 * 864e5, PARCELS = 4e8;      // bytes in one parcel (a row holds 2 MB), how long it waits, bytes in all of them
const LINK = 12e5, LINKS = 1e9, LINK_DAY = 20000, LINK_YEAR = 365 * 864e5;      // bytes of one player's hikes, of all of them; saves a day for everybody together (the free plan allows 100,000 rows written)
const EAR = 200, KEEP = 18e5;                              // metres a voice carries; how long talk is kept so it can be reported
const NEAR = 1600, MAX = 250;                             // metres of trail within which players see each other; players at once
export class TrailRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => { ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS looks (id TEXT PRIMARY KEY, look TEXT NOT NULL); CREATE TABLE IF NOT EXISTS log (id INTEGER PRIMARY KEY AUTOINCREMENT, m REAL NOT NULL, name TEXT NOT NULL, text TEXT NOT NULL, who TEXT NOT NULL, at INTEGER NOT NULL, reports INTEGER NOT NULL DEFAULT 0); CREATE INDEX IF NOT EXISTS log_m ON log (m, id); CREATE TABLE IF NOT EXISTS reported (id INTEGER, who TEXT, PRIMARY KEY (id, who)); CREATE TABLE IF NOT EXISTS said (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, text TEXT NOT NULL, who TEXT NOT NULL, at INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0); CREATE TABLE IF NOT EXISTS tells (who TEXT, teller TEXT, at INTEGER NOT NULL, PRIMARY KEY (who, teller)); CREATE TABLE IF NOT EXISTS hush (who TEXT PRIMARY KEY, until INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS parcels (id TEXT PRIMARY KEY, body BLOB NOT NULL, size INTEGER NOT NULL, at INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS links (id TEXT PRIMARY KEY, rev INTEGER NOT NULL, body BLOB NOT NULL, size INTEGER NOT NULL, at INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS linkdays (day INTEGER PRIMARY KEY, n INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS mates (g TEXT NOT NULL, k TEXT NOT NULL, name TEXT NOT NULL, s INTEGER NOT NULL, d INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (g, k)) WITHOUT ROWID; CREATE INDEX IF NOT EXISTS mates_at ON mates (at);`); });
  }

  /* ---- parcels: only in the room called 'parcels' ---- */
  async keepParcel(id, body) {
    const q = this.ctx.storage.sql, now = Date.now(); q.exec('DELETE FROM parcels WHERE at < ?', now - PARCEL_DAYS); if (q.exec('SELECT 1 FROM parcels WHERE id = ?', id).toArray().length) return { error: 'taken' };
    if (q.exec('SELECT COALESCE(SUM(size), 0) n FROM parcels').one().n + body.byteLength > PARCELS) return { error: 'full' };
    q.exec('INSERT INTO parcels VALUES (?, ?, ?, ?)', id, body, body.byteLength, now); if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(now + PARCEL_DAYS + 5000); return { ok: true };
  }
  fetchParcel(id) { return this.ctx.storage.sql.exec('SELECT body FROM parcels WHERE id = ? AND at > ?', id, Date.now() - PARCEL_DAYS).toArray()[0]?.body || null; }

  dropParcel(id) { this.ctx.storage.sql.exec('DELETE FROM parcels WHERE id = ?', id); return { ok: true }; }

  /* ---- linked devices: only in the room called 'links' ---- */
  linkGet(id, rev) { const q = this.ctx.storage.sql, r = q.exec('SELECT rev FROM links WHERE id = ?', id).toArray()[0]; if (!r) return null; return r.rev === rev ? { rev } : { rev: r.rev, body: q.exec('SELECT body FROM links WHERE id = ?', id).one().body }; }
  linkPut(id, rev, body) {                               // no awaits in here: two devices can never both build on the same version
    const q = this.ctx.storage.sql, now = Date.now(), day = Math.floor(now / 864e5), have = q.exec('SELECT rev FROM links WHERE id = ?', id).toArray()[0]; if (have ? have.rev !== rev : rev) return { error: have ? 'old' : 'none' };
    if ((q.exec('SELECT n FROM linkdays WHERE day = ?', day).toArray()[0]?.n || 0) >= LINK_DAY) return { error: 'full' };
    if (!have) { q.exec('DELETE FROM links WHERE at < ?', now - LINK_YEAR); q.exec('DELETE FROM linkdays WHERE day < ?', day - 7); if (q.exec('SELECT COALESCE(SUM(size), 0) n FROM links').one().n + body.byteLength > LINKS) return { error: 'full' }; }
    q.exec('INSERT INTO linkdays VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET n = n + 1', day); q.exec('INSERT OR REPLACE INTO links VALUES (?, ?, ?, ?, ?)', id, rev + 1, body, body.byteLength, now); return { ok: true, rev: rev + 1 };
  }
  linkDrop(id) { this.ctx.storage.sql.exec('DELETE FROM links WHERE id = ?', id); return { ok: true }; }

  /* ---- registers ---- */
  entries(m) { return this.ctx.storage.sql.exec('SELECT id, name, text, at FROM log WHERE m = ? AND reports < 2 ORDER BY id DESC LIMIT 30', Math.round(m * 10) / 10).toArray(); }
  recent() { return this.ctx.storage.sql.exec('SELECT id, m, name, text, at, reports FROM log ORDER BY id DESC LIMIT 200').toArray(); }
  async sign(m, name, text, who, ip) {
    if (who.length < 16) return { error: 'bad request' }; const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('at-log|' + who)))].slice(0, 10).map((x) => x.toString(16).padStart(2, '0')).join(''), day = Date.now() - 864e5, q = this.ctx.storage.sql;
    if (q.exec('SELECT COUNT(*) n FROM log WHERE who = ? AND at > ?', h, day).one().n >= 60) return { error: 'That is a lot of ink for one day. Try again tomorrow.', own: 1 };
    if (q.exec('SELECT COUNT(*) n FROM log WHERE who = ? AND m = ? AND at > ?', h, m, day).one().n >= 2) return { error: 'You already signed this one today.', own: 1 };
    q.exec('INSERT INTO log (m, name, text, who, at) VALUES (?, ?, ?, ?, ?)', m, name, text, h, Date.now()); q.exec('DELETE FROM log WHERE m = ? AND id NOT IN (SELECT id FROM log WHERE m = ? ORDER BY id DESC LIMIT 200)', m, m); return { ok: true };
  }
  report(id, who) { if (!Number.isInteger(id) || who.length < 16) return { error: 'bad request' }; const q = this.ctx.storage.sql; if (q.exec('SELECT 1 FROM reported WHERE id = ? AND who = ?', id, who).toArray().length) return { ok: true }; q.exec('INSERT INTO reported VALUES (?, ?)', id, who); q.exec('UPDATE log SET reports = reports + 1 WHERE id = ?', id); return { ok: true }; }
  wipe(id) { if (Number.isInteger(id)) this.ctx.storage.sql.exec('DELETE FROM log WHERE id = ?', id); return { ok: true }; }

  /* ---- talk ---- */
  say(ws, me, raw, now) {
    const no = (x) => this.send(ws, { t: 'sx', x }), text = Array.from(String(raw || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069<>]/g, ' ').replace(/[\u0300-\u036f]{2,}/g, '').replace(/\s+/g, ' ').trim()).slice(0, 80).join(''), sql = this.ctx.storage.sql; if (!text || !me.h) return;
    const q = (me.q || []).filter((t) => now - t < 60000), h = sql.exec('SELECT until FROM hush WHERE who = ?', me.h).toArray()[0];
    if (h && h.until > now) return no('Other hikers reported what you said, so you can only wave for a while.');
    if (q.length >= 8 || now - (q.at(-1) || 0) < 1500) return no('Catch your breath: wait a moment before the next one.'); if (text === me.lx && now - (q.at(-1) || 0) < 30000) return no('You just said that.');
    const why = badTalk(text); if (why) return no(why);
    q.push(now); me.q = q; me.lx = text; this.keep(ws, me); const id = sql.exec('INSERT INTO said (name, text, who, at) VALUES (?, ?, ?, ?) RETURNING id', me.n, text, me.h, now).one().id, m = { t: 's', id: me.id, m: id, x: text };
    this.send(ws, m); for (const [w, a] of this.others(ws, me)) if (Math.abs(a.s - me.s) < EAR || (me.g && a.g === me.g) || (a.z && a.f === me.id)) this.send(w, m); this.tidy(now);
  }
  tell(ws, me, id, now) {                                 // three different people within a day: the speaker can only wave for an hour
    const sql = this.ctx.storage.sql, r = sql.exec('SELECT who FROM said WHERE id = ?', id).toArray()[0]; if (!r || !me.h || r.who === me.h) return; sql.exec('UPDATE said SET flag = flag + 1 WHERE id = ?', id); sql.exec('INSERT OR REPLACE INTO tells VALUES (?, ?, ?)', r.who, me.h, now);
    if (sql.exec('SELECT COUNT(*) n FROM tells WHERE who = ? AND at > ?', r.who, now - 864e5).one().n >= 3) sql.exec('INSERT INTO hush VALUES (?, ?) ON CONFLICT(who) DO UPDATE SET until = MAX(until, excluded.until)', r.who, now + 36e5);
  }
  tidy(now) { const sql = this.ctx.storage.sql; sql.exec('DELETE FROM said WHERE (flag = 0 AND at < ?) OR at < ?', now - KEEP, now - 2592e6); sql.exec('DELETE FROM tells WHERE at < ?', now - 864e5); sql.exec('DELETE FROM hush WHERE until < ?', now); this.ctx.waitUntil(this.ctx.storage.getAlarm().then((a) => a || this.ctx.storage.setAlarm(now + KEEP + 5000))); }
  async alarm() {
    const now = Date.now(); this.ctx.storage.sql.exec('DELETE FROM parcels WHERE at <= ?', now - PARCEL_DAYS); const next = this.ctx.storage.sql.exec('SELECT MIN(at) t FROM parcels').one().t; if (next) return this.ctx.storage.setAlarm(next + PARCEL_DAYS + 5000);
    this.ctx.storage.sql.exec('DELETE FROM said WHERE flag = 0 AND at < ?', now - KEEP); if (this.ctx.storage.sql.exec('SELECT COUNT(*) n FROM said WHERE flag = 0').one().n) await this.ctx.storage.setAlarm(now + KEEP);
  }
  reports() { return this.ctx.storage.sql.exec('SELECT id, name, text, at, flag FROM said WHERE flag > 0 ORDER BY id DESC LIMIT 100').toArray(); }
  judge(id, hush) { const sql = this.ctx.storage.sql, r = Number.isInteger(id) && sql.exec('SELECT who FROM said WHERE id = ?', id).toArray()[0]; if (!r) return { ok: true }; if (hush) sql.exec('INSERT OR REPLACE INTO hush VALUES (?, ?)', r.who, Date.now() + 6048e5); else sql.exec('DELETE FROM tells WHERE who = ?', r.who); sql.exec('DELETE FROM said WHERE id = ?', id); return { ok: true }; }

  /* ---- a group's last places: friends are rarely on at the same moment, so each sees where the others stopped ---- */
  // only people with the same code are ever sent these; a place is forgotten after 30 days, or at once when somebody leaves the group
  stay(me, now) { if (!me.g || !me.n || me.z || me.b) return; const q = this.ctx.storage.sql; me.gw = now; q.exec('INSERT OR REPLACE INTO mates VALUES (?, ?, ?, ?, ?, ?)', me.g, me.n.toLowerCase(), me.n, Math.round(me.s), me.d, now); q.exec('DELETE FROM mates WHERE at < ?', now - 2592e6); }
  unstay(g, n) { if (g && n) this.ctx.storage.sql.exec('DELETE FROM mates WHERE g = ? AND k = ?', g, n.toLowerCase()); }
  crew(ws, me) { return me.g ? this.ctx.getWebSockets().filter((w) => w !== ws).map((w) => [w, this.at(w)]).filter(([, a]) => a?.n && a.g === me.g) : []; }
  away(ws, me, now, gone) { if (!me.g || me.z || me.b) return; const on = new Set([me, ...this.crew(ws, me).filter((q) => q[0] !== gone).map((q) => q[1])].map((a) => a.n.toLowerCase())); this.send(ws, { t: 'm', p: this.ctx.storage.sql.exec('SELECT k, name, s, d, at FROM mates WHERE g = ? ORDER BY at DESC LIMIT 40', me.g).toArray().filter((r) => !on.has(r.k)).map((r) => [r.name, r.s, r.d, Math.max(0, Math.round((now - r.at) / 1000))]) }); }

  /* ---- players ---- */
  async fetch(req) {
    this.sweep(Date.now()); const all = this.ctx.getWebSockets(), ip = req.headers.get('CF-Connecting-IP') || ''; if (all.length >= MAX) return new Response('full', { status: 503 });
    if (all.filter((w) => this.at(w)?.ip === ip).length >= 6) return new Response('too many', { status: 429 });
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('at-talk|' + ip)))].slice(0, 10).map((x) => x.toString(16).padStart(2, '0')).join('');      // talk is tied to this, never to the address itself
    const [client, server] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(server); this.keep(server, { id: crypto.randomUUID().slice(0, 8), ip, h, n: '', s: 0, d: 1, v: 0, st: 0, g: '', r: 0, c: 0, w: 0 }); return new Response(null, { status: 101, webSocket: client });
  }
  // animals (the owner's animal mode) carry no name, are only ever sent to players close by, and only to games new enough to draw them
  // the owner watching somebody (z) is sent to nobody; they get everything the hiker they follow (f) does
  // a phone that went to sleep with the game open never says goodbye. A game on the screen reports at least every 25 s, so after 90 s of silence nobody is there (2027-01-01)
  sweep(now) { for (const w of this.ctx.getWebSockets()) { const a = this.at(w); if (!a?.n || !a.w || now - a.w < 90000) continue; this.bye(w); this.keep(w, { ...a, n: '', g: '', l: [] }); try { w.close(4000, 'silent'); } catch { /* already gone */ } } }
  sees(from, to, near) { return !from.z && (!from.b || (near && to.vv >= 2)); }
  at(ws) { try { return ws.deserializeAttachment(); } catch { return null; } }
  keep(ws, a) { ws.serializeAttachment(a); }
  send(ws, m) { try { ws.send(JSON.stringify(m)); } catch { /* gone */ } }
  others(ws, me, all) { const r = []; for (const w of this.ctx.getWebSockets()) { if (w === ws) continue; const a = this.at(w); if (!a?.n) continue; const near = Math.abs(a.s - me.s) < NEAR; if ((all || near || (me.g && a.g === me.g) || (a.z && a.f === me.id)) && (all ? this.sees(a, me, near) : this.sees(me, a, near))) r.push([w, a]); } return r; }
  pub(a, me) { return a.b ? [a.id, a.own && !a.fl ? '' : a.n, Math.round(a.s * 10) / 10, a.d, a.v, a.st, 0, a.b, a.o || 0, a.y || 0, ...(a.fl ? [0, 0, 1] : a.dn ? [0, 1] : [])] : [a.id, a.n, Math.round(a.s), a.d, a.v, a.st, me.g && a.g === me.g ? 1 : 0, ...(me.z || a.dn ? ['', 0, 0, me.z ? a.hm || 0 : 0, a.dn ? 1 : 0] : [])]; }
  // animals the owner put in the woods: kept on the owner's connection, sent like any other animal
  pets(a) { return (a.l || []).map((q) => [a.pz + q[0], '', q[2], 1, q[5], q[6], 0, q[1], q[3], q[4]]); }
  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 9000) return; const me = this.at(ws); if (!me) return; const now = Date.now();
    if (now - me.w > 10000) { me.w = now; me.c = 0; } if (++me.c > (me.own || me.b ? 70 : 30)) { if (me.c > 90) ws.close(1008, 'too fast'); else this.keep(ws, me); return; }        // at most 30 messages in 10 s
    let m; try { m = JSON.parse(raw); } catch { return; } const num = (v, a, b) => (Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : a);
    const code = (g) => (/^[A-Z0-9]{4,8}$/.test(String(g || '')) ? String(g) : '');
    if (m.t === 'hi') {
      me.vv = Math.round(num(m.v, 1, 9)); me.hm = Math.round(num(m.q, 0, 3));
      if (m.z) {                                          // only the owner may watch
        if (me.n || !(await ownerKey(String(m.k || ''), this.env))) { this.send(ws, { t: 'no' }); return; }
        me.n = '~'; me.z = 1; me.own = 1; me.f = String(m.z).slice(0, 8); me.s = num(m.s, 0, 4e6); me.g = ''; me.r = Date.now(); this.keep(ws, me); this.send(ws, { t: 'w', id: me.id, name: '' }); this.roster(ws, me); return;
      }
      if (m.b) {                                          // the owner may be any animal, unseen in the lists; a donor any bird, with their name. Keys are checked with the showcase worker, never stored
        const kind = /^[a-z]{2,12}$/.test(String(m.b)) ? String(m.b) : '', own = kind && !me.n && (await ownerKey(String(m.k || ''), this.env)), ok = own || (BIRDS.test(kind) && !me.n && (await donorKey(String(m.dk || ''), this.env))); if (!ok) { this.send(ws, { t: 'no' }); return; }
        if (own) { me.n = '~'; me.own = 1; if (m.fl) { const look = JSON.stringify(m.look || {}); me.n = cleanName(m.name); me.fl = 1; if (look.length < 8000) this.ctx.storage.sql.exec('INSERT OR REPLACE INTO looks VALUES (?, ?)', me.id, look); } } else { me.n = cleanName(m.name); me.dn = 1; } me.b = kind; me.s = num(m.s, 0, 4e6); me.d = 1; me.g = ''; me.o = num(m.o, -300, 300); me.y = num(m.y, -7, 7); me.r = Date.now(); this.keep(ws, me); this.send(ws, { t: 'w', id: me.id, name: '' }); this.roster(ws, me); for (const [w, a] of this.others(ws, me)) this.send(w, { t: 'p', p: [this.pub(me, a)] }); return;
      }
      if (me.b) return; me.n = cleanName(m.name); me.s = num(m.s, 0, 4e6); me.d = +m.d < 0 ? -1 : 1; me.g = code(m.g); me.r = now; const look = JSON.stringify(m.look || {}); me.dn = m.dk && (await donorKey(String(m.dk), this.env)) ? 1 : 0; if (look.length < 8000) this.ctx.storage.sql.exec('INSERT OR REPLACE INTO looks VALUES (?, ?)', me.id, look);
      this.stay(me, now); this.keep(ws, me); this.send(ws, { t: 'w', id: me.id, name: me.n }); this.roster(ws, me); this.away(ws, me, now); for (const [w, a] of this.others(ws, me)) this.send(w, { t: 'p', p: [this.pub(me, a)] }); return;
    }
    if (!me.n) return;
    if (m.t === 'zoo' && Array.isArray(m.l)) {            // the owner's animals: at most 6, checked once per connection
      if (!me.own) { if (!(await ownerKey(String(m.k || ''), this.env))) { this.send(ws, { t: 'nozoo' }); return; } me.own = 1; }
      me.pz ||= crypto.randomUUID().slice(0, 6) + '-'; const was = (me.l || []).map((q) => q[0]); me.l = m.l.slice(0, 6).filter((q) => Array.isArray(q) && /^[a-z]{2,12}$/.test(String(q[1]))).map((q) => [Math.round(num(q[0], 0, 9999)), String(q[1]), Math.round(num(q[2], 0, 4e6) * 10) / 10, Math.round(num(q[3], -300, 300) * 10) / 10, Math.round(num(q[4], -7, 7) * 100) / 100, Math.round(num(q[5], 0, 40) * 100) / 100, Math.round(num(q[6], 0, 9))]); this.keep(ws, me);
      const ps = this.pets(me), gone = was.filter((n) => !me.l.some((q) => q[0] === n)); for (const w of this.ctx.getWebSockets()) { if (w === ws) continue; const a = this.at(w); if (!a?.n || !(a.vv >= 2)) continue; const p = ps.filter((q) => Math.abs(q[2] - a.s) < NEAR); if (p.length) this.send(w, { t: 'p', p }); for (const n of gone) this.send(w, { t: 'x', id: me.pz + n }); } return;
    }
    if (m.t === 'za') { const q = (me.l || []).find((x) => x[0] === +m.n); this.keep(ws, me); if (q) for (const w of this.ctx.getWebSockets()) { const a = w !== ws && this.at(w); if (a?.n && a.vv >= 2 && Math.abs(a.s - q[2]) < NEAR) this.send(w, { t: 'a', id: me.pz + q[0], k: Math.round(num(m.k, 0, 9)) }); } return; }
    if (me.z && m.t !== 'p' && m.t !== 'need') return;      // watching is silent: no talk, waves or groups
    if (m.t === 'p') {
      me.s = num(m.s, 0, 4e6); me.d = +m.d < 0 ? -1 : 1; me.v = Math.round(num(m.v, 0, 40) * 100) / 100; me.st = Math.round(num(m.st, 0, 9)); if (m.q) me.hm = Math.round(num(m.q, 0, 3)); if (me.z && m.f && String(m.f) !== me.f) { me.f = String(m.f).slice(0, 8); me.r = 0; } if (me.b) { me.o = Math.round(num(m.o, -300, 300) * 10) / 10; me.y = Math.round(num(m.y, -7, 7) * 100) / 100; } const due = now - me.r > 20000; if (due) me.r = now; if (due && now - (me.gw || 0) > 3e5) this.stay(me, now); this.keep(ws, me);
      for (const [w, a] of this.others(ws, me)) this.send(w, { t: 'p', p: [this.pub(me, a)] }); if (due) this.roster(ws, me); return;
    }
    if (me.b) { if (m.t === 'a') { const k = Math.round(num(m.k, 0, 9)); for (const [w] of this.others(ws, me)) this.send(w, { t: 'a', id: me.id, k }); this.keep(ws, me); } else if (m.t !== 'need') return; }      // an animal has no looks, groups or waves
    if (m.t === 's') { this.keep(ws, me); return this.say(ws, me, m.x, now); } if (m.t === 'rep') { this.keep(ws, me); if (Number.isInteger(m.m)) this.tell(ws, me, m.m, now); return; }
    if (m.t === 'g') {
      const g = code(m.g); if (g !== me.g) this.unstay(me.g, me.n); me.g = g; this.stay(me, now); this.keep(ws, me); this.roster(ws, me); this.away(ws, me, now);
      for (const [w, a] of this.crew(ws, me)) this.send(w, { t: 'p', p: [this.pub(me, a)] }); return;      // friends see you at once, not at your next step
    }
    if (m.t === 'look') { const look = JSON.stringify(m.look || {}); if (look.length < 8000) this.ctx.storage.sql.exec('INSERT OR REPLACE INTO looks VALUES (?, ?)', me.id, look); const n = cleanName(m.name || me.n); if (n !== me.n) { this.unstay(me.g, me.n); me.n = n; this.stay(me, now); } this.keep(ws, me); for (const [w] of this.others(ws, me)) this.send(w, { t: 'l', id: me.id, look: JSON.parse(look) }); return; }
    if (m.t === 'need' && typeof m.id === 'string') { const r = this.ctx.storage.sql.exec('SELECT look FROM looks WHERE id = ?', m.id.slice(0, 8)).toArray()[0]; if (r) this.send(ws, { t: 'l', id: m.id.slice(0, 8), look: JSON.parse(r.look) }); return; }
    if (m.t === 'e') { const k = Math.round(num(m.k, 0, 11)); for (const [w] of this.others(ws, me)) this.send(w, { t: 'e', id: me.id, k }); this.keep(ws, me); }
  }
  roster(ws, me) { this.sweep(Date.now()); const r = this.others(ws, me, true); this.send(ws, { t: 'r', p: [...r.map(([, a]) => this.pub(a, me)), ...(me.vv >= 2 ? this.ctx.getWebSockets().filter((w) => w !== ws).flatMap((w) => { const a = this.at(w); return a?.l?.length ? this.pets(a).filter((q) => Math.abs(q[2] - me.s) < NEAR) : []; }) : [])] }); }
  bye(ws) { const me = this.at(ws); if (!me) return; this.ctx.storage.sql.exec('DELETE FROM looks WHERE id = ?', me.id); const now = Date.now(), crew = this.crew(ws, me); if (!crew.some(([, a]) => a.n === me.n)) this.stay(me, now); for (const [w, a] of crew) this.away(w, a, now, ws); if (me.n) for (const w of this.ctx.getWebSockets()) if (w !== ws) { if (!me.z) this.send(w, { t: 'x', id: me.id }); for (const q of me.l || []) this.send(w, { t: 'x', id: me.pz + q[0] }); } }
  webSocketClose(ws, code) { this.bye(ws); try { ws.close(code === 1005 || code === 1006 ? 1000 : code, 'bye'); } catch { /* already closed */ } }
  webSocketError(ws) { this.bye(ws); }
}
