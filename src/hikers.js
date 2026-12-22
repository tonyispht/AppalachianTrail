// The 👥 Hikers panel: real hikers you follow and players on the trail, plus visiting them, waving, map markers and real weather while you visit.
import * as D from './data.js';
import * as F from './follow.js';
import { KINDS, POSES, ACTS } from './menagerie.js';
import * as N from './net.js';
import { makeOthers, lookFor } from './others.js';
import { makeChat } from './chat.js';
import { importBuild } from './people/looks.js';
import { HIKER_PRESETS } from './presets.js';

const MI = D.MI, esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ago = (t) => { const m = Math.round((Date.now() - t) / 6e4); return m < 2 ? 'just now' : m < 60 ? `${m} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
const $ = (id) => document.getElementById(id);
// weather where your friend really is, from Open-Meteo (free, no key); falls back to the game's own weather
async function realWeather(lat, lon) { try { const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&current=temperature_2m,weather_code,wind_speed_10m&temperature_unit=fahrenheit`), c = (await r.json()).current, k = c.weather_code; return { wx: k >= 95 || (k >= 51 && k <= 67) || (k >= 80 && k <= 82) ? 'rain' : k === 75 || k === 86 ? 'blizzard' : (k >= 71 && k <= 77) || k === 85 ? 'snow' : k === 45 || k === 48 ? 'fog' : k <= 1 ? 'clear' : 'auto', temp: Math.round(c.temperature_2m), word: k >= 95 ? 'thunderstorms' : k >= 80 && k <= 82 ? 'showers' : k >= 71 && k <= 86 ? 'snow' : k >= 51 ? 'rain' : k >= 45 ? 'fog' : k <= 1 ? 'clear skies' : 'clouds' }; } catch { return null; } }

// X: { S(), setS(obj), scene, groundH, camera, toast, jump(s), save, closeAll, show, mode(), pos(), dir(), speed(), night(), canGo(), nearShelter(s), audioWave() }
export function makeHikers(X) {
  const others = makeOthers({ scene: X.scene, D, groundH: X.groundH, camera: X.camera }), S = X.S; let open = '', msg = '', draftLook = '', asked = new Map(), list = [], lt = 0, told = new Map(), barFor = '', ls = null, spd = 0;
  const box = $('hikersBox'), wave = $('waveBar'), back = $('visitBar');
  const sub = (f) => { const n = F.now(f), q = f.fix; return !q ? '' : n.going ? `hiking now · ping ${ago(q.t)}` : `last ping ${ago(q.t)}`; };
  // everyone who could be drawn, in one shape
  function gather() {
    const r = []; for (const f of F.friends) { const n = F.now(f), q = f.fix; if (!n || q.where !== 'trail' || n.age > 14 * 864e2) continue; f.lk ||= f.look ? safe(f.look) : lookFor(f.name); r.push({ id: 'f:' + f.key, kind: 'real', name: f.name, sub: sub(f), s: n.s, d: q.dir, v: n.v, look: f.lk, camp: !n.going && n.age > 3 * 3600, f }); }
    for (const p of N.players.values()) { if (p.b) { r.push({ id: 'p:' + p.id, kind: 'beast', beast: p.b, name: '', sub: '', s: p.s, d: 1, o: p.o, y: p.y, v: p.v, pose: p.st, p }); continue; } if (Math.abs(p.s - S().s) < 1500 && !p.look && (asked.get(p.id) || 0) < Date.now() - 8000) { asked.set(p.id, Date.now()); N.askLook(p.id); } r.push({ id: 'p:' + p.id, kind: 'player', name: p.name, sub: p.mate ? 'your group' : p.st === 2 ? 'at the shelter' : '', s: p.s + (p.v ? p.d * p.v * Math.min(12, (Date.now() - p.at) / 1000) : 0), d: p.d, v: p.v, look: p.look, camp: false, mate: p.mate, p }); }
    return r;
  }
  const safe = (l) => { try { return importBuild(JSON.stringify(l)).look; } catch { return lookFor('hiker'); } };
  const dist = (s) => { const d = (s - S().s) / MI, a = Math.abs(d); return a < 0.02 ? 'right beside you' : `${a < 10 ? a.toFixed(1) : Math.round(a)} mi ${d * X.dir() > 0 ? 'ahead' : 'behind'}`; };
  const place = (s) => { const m = s / MI, sh = X.nearShelter(m); return `mile ${m.toFixed(1)}, ${D.stateAt(m)}${sh ? ` · near ${esc(sh)}` : ''}`; };

  /* ---------- going to see somebody: your own hike waits exactly where it is ---------- */
  // scout: looking around from the shelter guide. The hike itself waits in S.visit.back, so nothing done here can move it along
  // jumping along the trail is for Peaceful Walk; on a Real Hike you meet people by walking there
  const free = () => { try { const v = S().visit; return (v ? JSON.parse(v.back).mode : S().mode) === 'peaceful'; } catch { return false; } };
  function visit(s, name, f, scout) {
    if (!free()) return X.toast('This is a Real Hike', 'you meet people by walking to them; visiting is for Peaceful Walk', 6);
    if (!X.canGo()) return X.toast('Finish up here first', 'then go and see them', 4); const st = S(); if (!st.visit) { const { journal, logs, ...rest } = st; st.visit = { back: JSON.stringify(rest), notes: journal.length }; } st.visit.who = name; st.visit.key = f?.key || ''; st.visit.scout = scout ? 1 : 0; if (scout) { st.done = {}; delete st.vwx; } st.mode = 'peaceful'; st.energy = 100; st.past = {}; X.closeAll();
    const d = f?.fix?.dir || (f ? 1 : X.dir()); st.back = false; st.route = d > 0 ? 'nobo' : 'sobo'; st.leg = 1; X.jump(Math.max(30, Math.min(D.TOTAL_M - 30, s - d * 14))); delete st.vwx;
    if (f) { const now = new Date(), est = new Date(now.toLocaleString('en-US', { timeZone: 'America/New_York' })); st.hour = est.getHours() + est.getMinutes() / 60; realWeather(f.fix.lat, f.fix.lon).then((w) => { if (!w || S().visit?.key !== f.key) return; S().vwx = w.wx; S().visit.sky = `${w.word}, ${w.temp}°F`; X.toast(`${name} has ${w.word}`, `${w.temp}°F where they are right now`, 6); paintBack(); }); }
    if (scout) X.toast(`Scouting ${name}`, 'your own hike waits right where you left it', 6); else X.toast(`You find ${name}`, f ? `${sub(f)} · it is ${X.clock()} on the trail` : 'walk together for a while', 6); X.save(); paintBack(); lt = 0;
  }
  function home() { const st = S(), v = st.visit; if (!v) return; if (!X.canGo()) return X.toast('Finish up here first', '', 3); const b = JSON.parse(v.back), keep = { journal: v.scout ? st.journal.filter((n, i) => i < (v.notes ?? 0) || n.photo) : st.journal, logs: st.logs };      // a scouting trip leaves photos in the journal, but no “Reached…” notes
    const wasBeast = !!v.beast; for (const k of Object.keys(st)) delete st[k]; Object.assign(st, b, keep); delete st.visit; delete st.vwx; X.closeAll(); if (wasBeast) { N.rejoin(); pose = 0; } X.jump(st.s); X.save(); paintBack(); X.toast('Back on your own hike', `mile ${(st.s / MI).toFixed(1)}`, 4); }
  function paintBack() { const v = S().visit; back.classList.toggle('hidden', !v); paintBeast(); if (v?.beast) back.innerHTML = `<span>${KINDS[v.beast].e} ${KINDS[v.beast].pet ? 'You are <b>' + esc(KINDS[v.beast].n.replace(/ \(.*/, '')) : 'You are a <b>' + esc(KINDS[v.beast].n.toLowerCase())}</b></span><button data-h="zoo">Change</button><button data-h="home">↩ Be yourself</button>`; else if (v) back.innerHTML = `<span>${v.scout ? 'Scouting' : 'Visiting'} <b>${esc(v.who)}</b>${v.sky ? ` · ${esc(v.sky)}` : ''}</span>${v.key && free() ? '<button data-h="catch">⏩ Catch up</button>' : ''}<button data-h="home">↩ My hike</button>`; }
  back.onclick = (e) => { const a = e.target.dataset?.h; if (a === 'zoo') zoo(); if (a === 'home') home(); if (a === 'catch') { const f = F.friends.find((q) => q.key === S().visit?.key), n = f && F.now(f); if (n && f.fix.where === 'trail') visit(n.s, f.name, f); } };

  /* ---------- the panel ---------- */
  function draw() {
    const real = F.friends.map((f) => { const q = f.fix, n = F.now(f); let where = ''; if (!q) where = `<span class="note">${esc(F.WHY[f.err] || 'Waiting for the first position…')}</span>`; else if (q.where === 'trail') where = `<b>${place(n.s)}</b><br>${dist(n.s)} · ${sub(f)}${q.day > 800 ? ` · ${(q.day / MI).toFixed(1)} mi that day` : ''}`; else if (q.where === 'near') where = `<b>Off the trail</b>, ${(q.off / MI).toFixed(1)} mi from ${place(q.s)}<br>probably in town or on a side trail · last ping ${ago(q.t)}`; else where = `<b>Not at the A.T. right now</b> (${Math.round(q.off / MI).toLocaleString()} mi away) · last ping ${ago(q.t)}`;
      return `<div class="hk"><div class="hkn">📡 ${esc(f.name)} <small>${{ garmin: 'Garmin', spot: 'SPOT', spotpage: 'SPOT', fix: 'position you typed' }[f.kind]}</small></div><div>${where}</div>${q?.sos ? '<div class="bad">Their tracker is reporting an emergency. This may be old or a mistake; contact them or their family directly.</div>' : ''}${q?.msg ? `<div class="note">“${esc(q.msg.text)}” · ${ago(q.msg.t)}</div>` : ''}${q && f.err ? `<div class="note">${esc(F.WHY[f.err] || '')}</div>` : ''}<div class="row">${q?.where === 'trail' && free() ? `<button data-h="go" data-k="${f.key}">🥾 Go hike with them</button>` : ''}${f.kind === 'fix' ? `<button data-h="upd" data-k="${f.key}">📍 New position</button>` : `<button data-h="ref" data-k="${f.key}">🔄 Check now</button>`}<button data-h="look" data-k="${f.key}">👕 Looks</button><button data-h="del" data-k="${f.key}">✕ Remove</button></div>
      ${open === 'upd' + f.key ? `<div class="row"><input id="hkFix" placeholder="35.6123, -83.4950 or a trail mile"><button data-h="updgo" data-k="${f.key}">Save</button></div>` : ''}${open === 'look' + f.key ? `<div class="row"><select id="hkLook"><option value="">Pick a look…</option>${HIKER_PRESETS.map((p, i) => `<option value="${i}">${esc(p.name)}</option>`).join('')}<option value="r">🎲 Surprise me</option></select></div><div class="note">Or paste a hiker build exported from the character creator:</div><div class="row"><input id="hkBuild" placeholder="Paste a hiker build"><button data-h="build" data-k="${f.key}">Use it</button></div>` : ''}</div>`; }).join('');
    const ps = [...N.players.values()].filter((p) => !p.b).sort((a, b) => b.mate - a.mate || Math.abs(a.s - S().s) - Math.abs(b.s - S().s)), mates = ps.filter((p) => p.mate).length;
    const pl = ps.slice(0, 40).map((p) => `<div class="hkp">${p.mate ? '⭐ ' : ''}<b>${esc(p.name)}</b> <span>mile ${(p.s / MI).toFixed(1)} · ${dist(p.s)}</span>${free() && (p.mate || Math.abs(p.s - S().s) > 400) ? `<button data-h="meet" data-k="${esc(p.id)}">Go meet</button>` : ''}</div>`).join('');
    const g = N.group();
    box.innerHTML = `<h2>👥 Hikers</h2>${msg ? `<p class="good">${msg}</p>` : ''}
      <h3>📡 Real hikers you follow</h3>${real || '<p>Know someone who is really out there? Add the location page they share and they appear in the game at the same spot on the trail, moving as their tracker does.</p>'}
      ${open === 'add' ? `<div class="hk"><label>Their shared link, coordinates or trail mile<input id="hkLink" placeholder="share.garmin.com/TheirName" autocapitalize="off" autocorrect="off" spellcheck="false"></label><label>Name to show<input id="hkName" maxlength="24" placeholder="Trail name"></label><label>Page password, only if it has one<input id="hkPass" maxlength="80" autocomplete="off" placeholder="Leave empty for most pages"></label><div class="row"><button data-h="addgo">Add them</button><button data-h="addno">Cancel</button></div>
        <div class="note"><b>Garmin inReach:</b> their MapShare link, share.garmin.com/…<br><b>SPOT:</b> their shared page link or the feed ID.<br><b>ZOLEO, Bivy, phone, anything else:</b> paste the coordinates or map link they texted you, and update it when they send a new one.<br>Please only follow people who gave you their link. It stays in this browser and other players never see it.</div></div>` : F.friends.length < 8 ? '<div class="choices"><button data-h="add">➕ Follow a real hiker</button></div>' : ''}
      ${free() ? '' : '<p class="note">You are on a Real Hike, so you meet people by walking to them. Jumping to someone is for Peaceful Walk.</p>'}<h3>🥾 Players on the trail</h3>${N.wanted() ? (N.online ? `<p>${ps.length ? `${ps.length} other player${ps.length > 1 ? 's' : ''} out there right now.` : 'Nobody else is on right now. Everyone who plays shows up here, no code needed.'}</p>${pl}` : `<p class="note">${S().visit || S().fest ? 'You go back online when you return to your own hike.' : !S().name ? 'Your hiker needs a trail name to join in. You choose it on the plan sheet when you start a hike.' : N.down ? 'The shared trail can’t be reached right now. The game keeps trying, and everything else works.' : 'Connecting…'}</p>`) : '<p class="note">You are hiking offline. Turn this on to see other players and be seen.</p>'}
      <div class="row"><button data-h="net">${N.wanted() ? '🟢 Shared trail: on' : '⚪ Shared trail: off'}</button></div>
      ${N.wanted() ? `<div class="hk"><div class="hkn">⭐ Hike with friends</div>${g ? `<div>Your group code is <b class="code">${esc(g)}</b>. Friends who type it in get a ⭐ in this list and their name on your map, and you get the same on theirs${mates ? ` (${mates} here now)` : ''}.</div><div class="row"><button data-h="copy">📋 Copy code</button><button data-h="leave">Leave the group</button></div>` : '<div>Everyone on the trail can already see each other. A code just marks your friends: a ⭐, the top of this list and their name on the map.</div><div class="row"><button data-h="new">Make a code</button><input id="hkCode" maxlength="8" placeholder="Friend’s code" autocapitalize="characters"><button data-h="join">Join</button></div>'}</div><p class="note">Every player can see your trail name, your hiker and your place on the game trail, but nothing about where you really are. When someone is close, 👋 and 💬 appear so you can wave or talk; what you say is read by every player nearby and by your group.</p>${chat.settings()}` : ''}
      <div class="choices"><button data-close>Close</button></div>`;
  }
  const redraw = () => { if (!open && !box.classList.contains('hidden') && !/^(INPUT|SELECT)$/.test(document.activeElement?.tagName || '')) { const y = box.scrollTop; draw(); box.scrollTop = y; } };
  function show() { X.closeAll(); open = ''; msg = ''; draw(); chat.load(); X.show('hikersBox'); F.friends.forEach((f, i) => setTimeout(() => F.refresh(f), i * 2500)); }
  box.addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-h]'); if (!b) return; const a = b.dataset.h, f = F.friends.find((q) => q.key === b.dataset.k); msg = '';
    if (a === 'add') open = 'add'; else if (a === 'addno') open = '';
    else if (a === 'addgo') { b.disabled = true; b.textContent = 'Looking…'; box.querySelector('.hkerr')?.remove(); const r = await F.add({ link: $('hkLink').value, name: $('hkName').value, pass: $('hkPass').value }); if (r.error) { b.disabled = false; b.textContent = 'Add them'; let n = box.querySelector('.hkerr'); if (!n) { n = document.createElement('div'); n.className = 'bad hkerr'; b.parentElement.before(n); } n.textContent = r.error; return; } open = ''; msg = r.note || `Following ${esc(r.f.name)}.`; }
    else if (a === 'go') { const n = F.now(f); return visit(n.s, f.name, f); } else if (a === 'ref') { b.textContent = '…'; const er = await F.refresh(f, Date.now() - (f.asked || 0) > 60e3); msg = er ? esc(F.WHY[er] || '') : `${esc(f.name)}: ${f.fix ? 'last ping ' + ago(f.fix.t) : 'no position yet'}`; }
    else if (a === 'upd') open = open === 'upd' + f.key ? '' : 'upd' + f.key; else if (a === 'updgo') { const er = F.update(f, $('hkFix').value); if (er) { msg = er; } else open = ''; } else if (a === 'look') open = open === 'look' + f.key ? '' : 'look' + f.key; else if (a === 'build') { try { f.look = importBuild($('hkBuild').value).look; delete f.lk; F.saveFriends(); others.clear(); open = ''; msg = 'New look saved.'; } catch (er) { msg = esc(er.message); } }
    else if (a === 'del') { if (b.dataset.sure) { F.drop(f); } else { b.dataset.sure = 1; b.textContent = 'Tap again to remove'; return; } }
    else if (a === 'net') N.setWanted(!N.wanted()); else if (a === 'new') N.newGroup(); else if (a === 'join') { if (!N.setGroup($('hkCode').value)) msg = 'A code has 4 to 8 letters and numbers.'; } else if (a === 'leave') N.setGroup(''); else if (a === 'copy') { try { await navigator.clipboard.writeText(N.group()); msg = 'Code copied.'; } catch { msg = 'Your code is ' + N.group(); } }
    else if (a === 'meet') { const p = N.players.get(b.dataset.k); if (p) { const s = p.s, n = p.name; return visit(s, n, null); } }
    if (chat.press(b)) return;
    draw();
  });
  box.addEventListener('change', (e) => { if (e.target.id !== 'hkLook') return; const f = F.friends.find((q) => open === 'look' + q.key), v = e.target.value; if (!f || !v) return; f.look = v === 'r' ? lookFor(f.name + Math.random()) : JSON.parse(JSON.stringify(HIKER_PRESETS[+v].look)); delete f.lk; F.saveFriends(); others.clear(); open = ''; msg = 'New look saved.'; e.target.blur(); draw(); });
  F.onChange(redraw);

  /* ---------- the owner's animal mode ---------- */
  const zooBox = $('beastBox'), bar = $('beastBar'); let pose = 0;
  function zoo() {
    if (!N.isOwner()) return; const now = S().visit?.beast, ps = [...N.players.values()].filter((p) => !p.b).sort((a, b) => Math.abs(a.s - S().s) - Math.abs(b.s - S().s)), btn = ([k, q]) => `<button data-z="${k}" class="${k === now ? 'on' : ''}">${q.e} ${esc(q.n)}</button>`;
    const kinds = `<h3>Wild</h3><div class="zoo">${Object.entries(KINDS).filter(([, q]) => !q.pet).map(btn).join('')}</div><h3>Dogs and cats</h3><div class="zoo">${Object.entries(KINDS).filter(([, q]) => q.pet).map(btn).join('')}</div>`, go = `<h3>🥾 Go to a player</h3>${now ? (ps.length ? ps.slice(0, 40).map((p) => `<div class="hkp"><b>${esc(p.name)}</b> <span>mile ${(p.s / MI).toFixed(1)} · ${dist(p.s)}</span><button data-zgo="${esc(p.id)}">Sneak up</button></div>`).join('') : `<p class="note">${N.online ? 'Nobody else is on right now.' : 'Connecting…'}</p>`) : '<p class="note">Pick an animal first.</p>'}`;
    zooBox.innerHTML = `<h2>🐾 Become an animal</h2><p>Only you can do this. Players near you see and hear the animal, with no name on it, and you are not in their player list or on their map. Your own hike waits until you change back.</p>${now ? go + kinds : kinds + go}<div class="choices">${now ? '<button data-zout>↩ Be yourself again</button>' : ''}<button data-close>Close</button></div>`;
    X.closeAll(); X.show('beastBox');
  }
  // s: where to appear (metres), or null to change on the spot
  function become(kind, s = null) {
    if (!N.isOwner() || !KINDS[kind]) return; const st = S(), v = st.visit; if (!v && !X.canGo()) return X.toast('Finish up here first', 'then change', 4);
    if (!v) { const { journal, logs, ...rest } = st; st.visit = { back: JSON.stringify(rest), notes: journal.length }; } Object.assign(st.visit, { who: KINDS[kind].n, key: '', scout: 1, beast: kind }); st.mode = 'peaceful'; st.energy = 100; st.past = {}; delete st.vwx; pose = 0; X.closeAll(); if (s !== null) X.jump(Math.max(30, Math.min(D.TOTAL_M - 30, s)));
    X.audio.ready(KINDS[kind].snd[0]); N.rejoin(); X.save(); paintBack(); lt = 0;
  }
  zooBox.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.z) { become(b.dataset.z); if (S().visit?.beast) setTimeout(zoo, 1500); } else if (b.dataset.zgo) { const p = N.players.get(b.dataset.zgo); if (p) { X.closeAll(); X.jump(Math.max(30, Math.min(D.TOTAL_M - 30, p.s - p.d * 34))); X.save(); X.toast(`${p.name} is just ahead`, 'hold ◀ ▶ to come through the woods', 6); } } else if (b.dataset.zout !== undefined) home(); });
  function paintBeast() { const k = S().visit?.beast, q = KINDS[k]; bar.classList.toggle('hidden', !q); if (!q) return; const P = { sit: ['🪑', 'Sit'], lie: ['💤', 'Lie down'], eat: ['🌿', q.pet || /coyote|fox|bobcat/.test(k) ? 'Sniff around' : 'Eat'], rear: ['🧍', 'Stand up tall'] };
    bar.innerHTML = `<button data-act="0" class="big" title="Make a noise">🔊</button>${q.poses.map((n) => `<button data-pose="${POSES.indexOf(n)}" class="${pose === POSES.indexOf(n) ? 'on' : ''}" title="${P[n][1]}" aria-label="${P[n][1]}">${P[n][0]}</button>`).join('')}<button data-act="1" title="Shake" aria-label="Shake">💦</button><button data-act="2" title="Jump" aria-label="Jump">⤴️</button>${q.pet ? '<button data-act="3" title="Wag" aria-label="Wag">😊</button>' : ''}`; }
  function noise(kind, d, pan) { const [n, r, v] = KINDS[kind].snd; X.audio.animal(n, r, v * Math.min(1, 9 / (6 + d)), pan, Math.min(1, d / 120)); }
  let lastAct = 0; bar.onclick = (e) => { const b = e.target.closest('button'), k = S().visit?.beast; if (!b || !k) return; if (b.dataset.pose) { const n = +b.dataset.pose; pose = pose === n ? 0 : n; if (pose) X.stop(); paintBeast(); return; } if (performance.now() - lastAct < 500) return; lastAct = performance.now(); const a = +b.dataset.act; N.act(a); X.act(ACTS[a]); if (!a) noise(k, 2, 0); };

  /* ---------- waving ---------- */
  wave.onclick = (e) => { const k = e.target.dataset?.e, h = e.target.dataset?.h; if (h === 'talk') { wave.classList.remove('all'); return chat.open(); } if (h === 'more') { wave.classList.toggle('all'); return; } if (k === undefined) return; X.wave(); wave.classList.remove('all'); const o = others.nearest(30); if (o?.src.kind === 'player') N.emote(+k); else if (o) setTimeout(() => others.pop(o.id, '👋'), 700); };
  function paintWave() { const on = X.mode() === 'hike' && !S().visit?.beast, o = on ? others.nearest(24) : null, k = on ? others.talker(120) : null, t = (o?.id || '') + '|' + (k?.id || ''); if (t === barFor) return; barFor = t; wave.classList.toggle('hidden', !o && !k); wave.classList.remove('all'); chat.near(!!k);
    wave.innerHTML = `${o ? `<button data-e="0">👋 Wave to ${esc(o.src.name)}</button>` : ''}${k ? `<button data-h="talk">💬 ${o ? 'Talk' : 'Talk to ' + esc(k.src.name)}</button>` : ''}${o?.src.kind === 'player' ? '<button data-h="more" aria-label="More">😊</button><span>' + N.EMOTES.slice(1).map((m, i) => `<button data-e="${i + 1}" title="${m[1]}">${m[0]}</button>`).join('') + '</span>' : ''}`; }
  const chat = makeChat({ ...X, others, esc, redraw: () => draw() });

  F.start();
  N.startNet({ ok: () => X.ready() && !S().fest && !(S().visit && S().visit.key), look: safe, onChange: redraw, me: () => S().visit?.beast ? { b: S().visit.beast, look: null, s: S().s, d: 1, v: spd, st: spd > 0.1 ? 0 : pose, ...X.place() } : ({ name: S().name || 'Hiker', look: S().look, s: S().s, d: X.dir(), v: spd, st: X.mode() === 'arrive' || X.mode() === 'camp' ? 2 : 0 }),
    onNo: () => { X.toast('The server did not let you change', 'it checks your owner key; open the owner page once in this browser, then try again', 8); if (S().visit?.beast) home(); },
    onAct: (p, k) => { const o = others.at('p:' + p.id); if (!o?.c) return; o.c.act(ACTS[k] || 'call'); if (k === 0) { const c = X.camera, r = c.rotation.y, dx = o.x - c.position.x, dz = o.z - c.position.z, d = Math.hypot(dx, dz) || 1; noise(o.c.kind, d, Math.max(-0.9, Math.min(0.9, (dx * Math.cos(r) - dz * Math.sin(r)) / d))); } },
    onSay: chat.heard,
    onEmote: (p, k) => { if (chat.muted(p)) return; const [e, w] = N.EMOTES[k], shown = others.pop('p:' + p.id, e); if (shown || p.mate) X.toast(`${e} ${p.name}`, w, 3.5); } });
  paintBack();
  return {
    net: N, chat, show, visit, home, others, tap: (ray) => { const q = others.tap(ray); if (!q) return false; if (q.kind === 'beast') { const w = KINDS[q.beast]; X.toast(`${w.e} ${w.pet ? 'A ' + w.n.replace(/.*\((.*)\)/, '$1').toLowerCase() : 'A ' + w.n.toLowerCase()}`, /bear|cub|moose/.test(q.beast) ? 'give it plenty of room' : 'it is looking right at you', 5); return true; } X.toast(q.name, q.kind === 'real' ? `a real hiker, right here on the real trail · ${q.sub}` : `another player${q.sub ? ' · ' + q.sub : ''}`, 5); return true; },
    beast: () => S().visit?.beast || '', pose: () => POSES[pose], stand: () => { if (pose) { pose = 0; paintBeast(); } }, zoo,
    marks: () => gather().filter((q) => q.kind !== 'beast').map((q) => ({ s: q.s, name: q.name, kind: q.kind, mate: q.mate })),
    tick(dt, night, hidden) { if (dt > 0) { const v = ls === null ? 0 : Math.abs(S().s - ls) / dt; ls = S().s; spd += ((v < 60 ? v : 0) - spd) * Math.min(1, dt * 2); if (spd < 0.05) spd = 0; } lt -= dt; if (lt <= 0) { lt = 0.5; list = gather(); paintWave();
      for (const q of list) if (q.kind === 'real' || q.mate) { const near = Math.abs(q.s - S().s) < 500, was = told.get(q.id); if (near && !was && !S().visit && X.mode() === 'hike') X.toast(q.kind === 'real' ? `📡 ${q.name} is just ${dist(q.s).replace(/^right /, '')}` : `⭐ ${q.name} is close by`, q.kind === 'real' ? 'the real one, at this spot on the real trail' : 'from your group', 7); told.set(q.id, near); } }
      const P = X.pos(); others.tick(dt, list, { s: S().s, x: P.x, z: P.z, hidden }, night); chat.tick(dt); }
  };
}
