// Hike together: two players keep pace with each other (2026-12-28, a player's question, owner's wish). The same file in all four trail games.
// Whoever is ahead slows down for the other, so a pair walks at the slower hiker's pace. Nobody ever goes faster than their own hiker can, except to catch up on a Peaceful Walk.
// No server part: what a player wants travels with the look (net.js `pal`), as [code, for whom]. Two players with the same code hike together; '-code' = no thanks.
// The code, not the player id, ties them: ids change whenever a phone sleeps or the line drops.
const REACH = 120, LOST = 90, ASK = 60, FAR = 600, BESIDE = 1.5;      // metres to ask over; seconds to come back; seconds to answer; metres before the pair ends; metres one may be ahead
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
// X: { S(), dir(), mode(), toast, esc, stretchAt(s), muted(p), can() }, N = net.js
export function makePair(X, N) {
  let me = null, inv = null, refuse = null, sure = 0, held = 0, told = false, lim = null; const quiet = new Map();      // me: { code, to, name, on, t, lost }
  const say = (a, b, n = 6) => X.toast(a, b, n), nm = (n) => X.esc(n), people = () => [...N.players.values()].filter((p) => !p.b && p.id !== N.me());
  const gapTo = (p) => (p.s + (p.v > 0.05 ? p.d * p.v * Math.min(4, (Date.now() - p.at) / 1000) : 0) - X.S().s) * X.dir() * X.stretchAt(X.S().s);      // real metres they are ahead of me
  const partner = () => (me?.on ? people().find((p) => p.pal && p.pal[0] === me.code) || null : null);
  const end = (a, b) => { me = null; held = 0; told = false; lim = null; sure = 0; if (a) say(a, b); };
  const join = (code, p) => { me = { code, to: p.id, name: p.name, on: true, t: 0, lost: 0 }; inv = null; told = false; lim = null; say(`🤝 Hiking with ${nm(p.name)}`, 'you keep each other’s pace. Whoever is ahead slows down', 7); };
  function tick(dt) {
    if (sure > 0) sure -= dt; if (refuse && (refuse.t -= dt) <= 0) refuse = null; const mine = N.me();
    if (!X.can()) { if (me) end('Hiking on your own again', ''); inv = null; return; }
    if (me && !me.on) {
      me.t += dt; const yes = people().find((p) => p.pal && p.pal[0] === me.code), no = people().find((p) => p.pal && p.pal[0] === '-' + me.code), both = people().find((p) => p.id === me.to && p.pal && p.pal[1] === mine && p.pal[0][0] !== '-');
      if (yes) join(me.code, yes); else if (no) end(`${nm(me.name)} walks alone for now`, 'maybe later'); else if (both) join(me.code < both.pal[0] ? me.code : both.pal[0], both);      // both asked at the same moment
      else if (me.t > ASK) end(`No answer from ${nm(me.name)}`, 'they may be busy, or need to refresh their game first');
    } else if (me) {
      me.t += dt; const p = partner();
      if (p) { me.to = p.id; me.name = p.name; me.lost = 0; if (p.d !== X.dir()) { if (!me.away) { me.away = true; say(`${nm(p.name)} is facing the other way`, 'you keep pace again once you both walk the same way', 6); } } else me.away = false; if (Math.abs(gapTo(p)) > FAR) end(`You and ${nm(p.name)} are far apart now`, 'each of you walks at your own pace again'); }
      else { const q = people().find((x) => x.id === me.to); if (q && q.pal !== undefined && me.t > 6) end(`${nm(me.name)} walks on alone`, 'you are back at your own pace'); else if ((me.lost += dt) > LOST) end(`${nm(me.name)} is no longer on the trail`, 'you are back at your own pace'); }
    }
    const a = me ? null : people().find((p) => p.pal && p.pal[1] === mine && p.pal[0][0] !== '-' && !X.muted(p) && Math.abs(gapTo(p)) < REACH * 2 && !((quiet.get(p.name) || 0) > Date.now()));
    if (a && inv?.code !== a.pal[0]) { inv = { code: a.pal[0], id: a.id, name: a.name }; say(`🤝 ${nm(a.name)} asks to hike together`, 'you would keep each other’s pace. Answer with the buttons below', 9); } else if (!a) inv = null;
  }
  // my own speed in, the speed to walk at out. 0 = wait here
  function pace(v0, peace, dt) {
    const p = partner(); if (!p || p.d !== X.dir()) { lim = null; held = 0; return v0; }
    const gap = gapTo(p), want = gap > 3 ? v0 * (peace ? 1 + Math.min(0.6, (gap - 3) * 0.06) : 1) : Math.min(v0, Math.max(0, (p.v > 0.05 ? p.v : 0) + 0.6 * (BESIDE + gap)));      // only the one ahead holds back, so two can never slow each other down to a stop
    lim = lim === null ? want : lim + (want - lim) * Math.min(1, dt * 2.5); const v = lim < 0.12 && want < 0.12 ? 0 : lim;
    if (v) { if ((held -= dt) < -4) told = false; held = Math.max(-5, held); } else { held = Math.max(0, held) + dt; if (held > 1.5 && !told) { told = true; say(p.v > 0.05 ? `${nm(p.name)} is catching up` : `${nm(p.name)} has stopped`, 'you wait for them. To go on alone, tap 🤝 below', 7); } }
    return v;
  }
  return {
    tick, pace, partner, share: () => (me ? [me.code, me.to] : refuse ? ['-' + refuse.code, ''] : null),
    near: (p) => Math.abs(gapTo(p)) < REACH, get with() { return me?.on ? me.name : ''; }, get asking() { return me && !me.on ? me.name : ''; }, get asked() { return inv?.name || ''; }, get sure() { return sure > 0; },
    is: (p) => !!me && me.to === p.id,
    key: () => (me ? `${me.on ? 'on' : 'ask'}:${me.name}:${sure > 0 ? 1 : 0}` : inv ? 'inv:' + inv.code : ''),
    ask(p) {
      if (me || !p || p.b || !X.can()) return; if (Math.abs(gapTo(p)) > REACH) return say(`${nm(p.name)} is too far away`, 'walk up to each other first', 4); if (inv && inv.id === p.id) return this.yes();
      if (p.pal && p.pal[0][0] !== '-') return say(`${nm(p.name)} is already hiking with somebody`, '', 4); if (p.d !== X.dir()) return say(`${nm(p.name)} is going the other way`, 'one of you has to turn round first', 5);
      me = { code: newCode(), to: p.id, name: p.name, on: false, t: 0, lost: 0 }; say(`Asking ${nm(p.name)}…`, 'you hike together as soon as they say yes', 5);
    },
    yes() { const p = inv && people().find((q) => q.id === inv.id); if (!p) { inv = null; return; } join(inv.code, p); },
    no() { if (!inv) return; refuse = { code: inv.code, t: 12 }; quiet.set(inv.name, Date.now() + 3e5); inv = null; },
    stop(now) { if (!me) return; if (me.on && !now && sure <= 0) { sure = 4; return; } const n = me.name, was = me.on; end(was ? 'Hiking on your own again' : 'Never mind', was ? `${nm(n)} keeps walking at their own pace` : ''); }
  };
}
