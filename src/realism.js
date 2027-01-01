// The small true things of a long hike (owner's picks, 2026-12-31): shoes that let go, boxes from home, a sore body, layers, where you pitch, a thumb at the road, and eyes in the dark.
// The same file in all four trail games. X is the context made in main.js.
import * as THREE from 'three';
import * as Ache from './ache.js';
import { sendOne, openIt } from './letters.js';
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), pick = (L) => L[Math.floor(Math.random() * L.length)], h01 = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
export const WORN = 400, BOX = 52, BOX_LATE = 64;

/* ---------- where you put the tent ---------- */
/** what a hiker who looks up, and around, would see. { limb, hollow, ridge, water, dew 0..1, cold °F } */
export function senseSite({ x, z, groundH, standing, waterAt }) {
  const g = groundH(x, z); let sum = 0, up = 0; for (let i = 0; i < 12; i++) { const a = i * 0.5236, q = groundH(x + Math.sin(a) * 34, z + Math.cos(a) * 34); sum += q; if (q > g + 1) up++; }
  const lie = g - sum / 12, hollow = lie < -2.2 && up >= 8, ridge = lie > 2.6 && up <= 3; let water = false; for (const r of [6, 14, 24]) for (let i = 0; i < 8; i++) if (waterAt(x + Math.sin(i * 0.785) * r, z + Math.cos(i * 0.785) * r).depth > 0.04) water = true;
  const near = standing(x, z, 4.2).filter((w) => w.r > 0.11), limb = near.length > 0 && h01(Math.round(x), Math.round(z)) < 0.28;
  return { limb, hollow, ridge, water, dew: ridge ? 0.15 : water ? 0.92 : hollow ? 0.85 : 0.5, cold: (hollow ? -6 : 0) + (water ? -1 : 0) };
}
export const siteTags = (q) => `${q.limb ? ' ⚠️' : ''}${q.hollow ? ' 🥶' : ''}${q.ridge ? ' 💨' : ''}${q.water ? ' 💧' : ''}`;
export function siteLines(q) {
  if (!q) return ''; const L = [q.limb && '⚠️ A dead limb hangs right over your bed.', q.hollow && '🥶 Low ground: the cold air settles here tonight.', q.ridge && '💨 Open to the wind, but you will wake up dry.', q.water && '💧 Close to the water: everything will be damp by morning.'].filter(Boolean);
  return L.length ? `<p class="note">${L.join('<br>')}</p>` : '<p class="note">✅ A good spot: nothing overhead, out of the wind, dry ground.</p>';
}
/** the morning after. wind and storm 0..1. Returns the line to add and what it did */
export function siteNight(q, { wind, rain }, R = Math.random) {
  if (!q) return { text: '', energy: 0, torn: false }; const blow = Math.max(wind, rain * 0.8);
  if (q.limb && blow > 0.42 && R() < 0.4) return { text: ' A dead limb came down at three in the morning and went through the corner of your tent. You were on the other side. You will look up from now on.', energy: -24, torn: true };
  if (q.ridge && blow > 0.45) return { text: ' The wind shook you awake every hour.', energy: -11, torn: false };
  return { text: q.limb ? ' The dead limb stayed where it was. This time.' : '', energy: 0, torn: false };
}

/* ---------- a thumb at the road ---------- */
/** the chance that somebody stops in the next quarter of an hour */
export function rideOdds({ to, hour, rain = 0, snow = 0, temp = 60, smell = 0, calm = false, sign = 0, smile = 0, uke = 0, pet = 0, tries = 0 }) {
  const busy = hour < 6 || hour > 21 ? 0.25 : hour < 7.5 ? 0.7 : hour < 9.5 ? 1.15 : hour > 20 ? 0.45 : hour > 15.5 && hour < 18.5 ? 1.25 : 1;
  return cl((0.34 - to * 0.006 + sign * 0.1 + smile * 0.08 + uke * 0.1 + pet * 0.04 + Math.min(0.12, tries * 0.02)) * busy * (rain > 0.3 ? 0.8 : 1) * (snow > 0.3 || temp < 25 ? 1.15 : 1) * (calm ? 1.4 : 1 - smell * 0.004), 0.05, 0.85);
}
const PASS = ['A truck full of hay goes by. So does some of the hay.', 'A family waves. They keep waving. They keep driving.', 'A car slows down, looks at you, and speeds up.', 'An RV the size of a house goes by with one person in it.', 'Somebody honks. It was not a yes.', 'A man on a tractor gives you a long, sorry nod.', 'Eleven cars, zero brake lights.', 'A dog hangs out of a window and looks at you like an old friend.', 'A sports car. Two seats, no shame.'];
const DARK = ['Headlights. Then tail lights.', 'In the dark you are a shape with a backpack.', 'Nobody stops for a headlamp at this hour.'], WET = ['A car goes through the puddle. You were beside the puddle.', 'You look wet. They look at their seats.'];
const DRIVER = [
  ['“Hop in! Don’t mind the chickens.”', 'There are really chickens.'], ['“Did it in ’94. Sit in the front.”', 'An old thru-hiker. He asks about every shelter by name.'], ['“My wife said never pick up strangers. So what’s your name?”', 'A retired mailman with a full thermos.'],
  ['“You smell like my son’s hockey bag. Get in.”', 'A nurse on her way home.'], ['“I’m only going as far as town.”', 'So are you. It works out.'], ['“Mind the tuba.”', 'You do not ask. He does not say.'], ['“Is it true you people eat a whole pizza?”', 'You ask where the pizza is.'], ['“Put your pack in the back with the goat.”', 'The goat eats one of your straps.']
];
const SMELLY = [['“Get in. Wait. Get in the back. Of the truck.”', 'The view is better out here anyway.'], ['All four windows go down before you have closed the door.', '“No, no,” she says, eyes watering. “It’s just a nice day.”']];
/** o: { to, town, calm, ask(title, html, rows), cash, got(minutes, line), quit(msg) } */
function thumbOut(X, o) {
  const st = X.S(); let waited = 0, tries = 0, sign = 0, smile = 0, uke = 0; X.thumb(true, o.s, o.road);
  const leave = (f) => { X.thumb(false); f(); }, now = () => { const c = X.sky(); return { to: o.to, hour: st.hour, rain: c.rain, snow: c.snow, temp: c.temp, smell: o.calm ? 0 : st.smell || 0, calm: o.calm, sign, smile, uke, pet: X.pet() ? 1 : 0, tries }; };
  const mood = (p) => (p > 0.42 ? 'Plenty of cars. It should not take long.' : p > 0.26 ? 'A car every few minutes.' : p > 0.14 ? 'Not much traffic.' : 'Hardly a soul on the road.');
  function show(msg) {
    const q = now(), smelly = q.smell > 60; o.ask('👍 Thumb out', `<p>${o.to} miles to <b>${o.town}</b>. ${mood(rideOdds(q))}${q.hour > 20.5 || q.hour < 6 ? ' It is dark.' : ''}${smelly ? ' You are downwind of yourself.' : ''}</p>${msg ? `<p class="good">${msg}</p>` : ''}${waited ? `<p><small>${waited} minutes so far.</small></p>` : ''}`, [
      ['👍 Wait for a ride (15 min)', () => wait()],
      ...(sign ? [] : [['🪧 Make a sign: “HIKER TO TOWN”', () => { sign = 1; X.pass(0.08); waited += 5; show('The back of a cracker box and a borrowed pen. The R is backwards. It helps.'); }]]),
      ...(smile ? [] : [[smelly ? '😊 Stand upwind and smile' : '😊 Sunglasses off, big smile', () => { smile = 1; show('You look like somebody’s nice nephew.'); }]]),
      ...(!uke && st.gear?.uke?.on ? [['🎵 Play the ukulele at them', () => { uke = 1; show('You play the one song you know. Cars slow down to hear if it gets better.'); }]] : []),
      ['⬅️ Give up', () => leave(() => o.quit(waited ? `${waited} minutes by the road, and nobody stopped.` : ''))]
    ]);
  }
  function wait() {
    const q = now(), m = 5 + Math.floor(Math.random() * 11), yes = Math.random() < rideOdds(q); tries++; X.pass((yes ? m : 15) / 60); waited += yes ? m : 15;
    if (!yes) return show(pick(q.hour > 20.5 || q.hour < 6 ? DARK : q.rain > 0.4 ? [...WET, ...PASS] : PASS)); const d = pick(q.smell > 70 && Math.random() < 0.6 ? SMELLY : DRIVER); leave(() => o.got(waited, `${d[0]} ${d[1]}`));
  }
  show();
}

/* ---------- eyes in the dark ---------- */
const EYES = [['a deer', 0xd8ffe6, 0.95, 0.075, '👀 Eyes in the dark', 'green-white and chest high. A deer, probably. Probably'], ['a raccoon', 0xfff0b0, 0.28, 0.05, '👀 Two more eyes', 'yellow and low. A raccoon, and it has plans'], ['a bobcat', 0xffe08a, 0.5, 0.055, '👀 Yellow eyes', 'they do not blink. Then they are gone'], ['a fox', 0xe8fff0, 0.42, 0.045, '👀 A fox', 'it looks at you, then at its watch']];
let dot = null; const dotTex = () => { if (!dot) { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), q = g.createRadialGradient(16, 16, 1, 16, 16, 16); q.addColorStop(0, '#fff'); q.addColorStop(0.35, 'rgba(255,255,255,.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); dot = new THREE.CanvasTexture(c); } return dot; };
function makeEyes(X) {
  let E = null, next = 25, spider = null, sT = 12, said = 0; const mat = (color) => new THREE.SpriteMaterial({ map: dotTex(), color, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, toneMapped: false }), kill = (o) => { o.g.removeFromParent(); o.m.dispose(); };
  const pathAt = (ahead, side) => { const D = X.D, d = X.dir(), s = X.S().s + d * ahead; if (s < 5 || s > D.TOTAL_M - 5) return null; const a = D.pathPos(s, {}), b = D.pathPos(s + 3, {}), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: a.x - (b.z - a.z) / l * side, z: a.z + (b.x - a.x) / l * side }; };
  return {
    get state() { return { eyes: !!E, spider: !!spider }; }, soon() { next = 0; sT = 0; },
    reset() { if (E) kill(E); if (spider) kill(spider); E = spider = null; },
    tick(dt, ok) {
      const night = X.night(), lamp = X.lamp(), P = X.P(); if (!ok || night < 0.6) { if (E || spider) this.reset(); return; }
      if (!E && (next -= dt) <= 0 && lamp) { next = 50 + Math.random() * 120; const k = pick(EYES), side = (Math.random() < 0.5 ? 1 : -1) * (3.5 + Math.random() * 6), p = pathAt(15 + Math.random() * 12, side); if (p) { const g = new THREE.Group(), m = mat(k[1]); m.opacity = 0; for (const s of [-1, 1]) { const q = new THREE.Sprite(m); q.scale.setScalar(k[3] * 2.6); q.position.x = s * k[3] * 0.85; g.add(q); } g.position.set(p.x, X.drawnH(p.x, p.z) + k[2], p.z); X.scene.add(g); E = { g, m, t: 0, k, blink: 1.5, go: 0, life: 9 + Math.random() * 9 }; } }
      if (E) { E.t += dt; const d = Math.hypot(E.g.position.x - P.x, E.g.position.z - P.z); E.g.rotation.y = Math.atan2(X.camera.position.x - E.g.position.x, X.camera.position.z - E.g.position.z); E.blink -= dt; if (E.blink < -0.13) E.blink = 1.2 + Math.random() * 3.5; if (!E.go && (d < 7.5 || E.t > E.life || !lamp)) E.go = 0.001; if (E.go) E.go += dt; if (!E.said && d < 17 && E.t > 1) { E.said = 1; if (said < 3 && X.quiet()) { said++; X.toast(E.k[4], E.k[5], 5); } } E.m.opacity = E.blink < 0 ? 0 : cl(E.t * 2, 0, 1) * (E.go ? Math.max(0, 1 - E.go * 5) : 1) * cl((40 - d) / 15, 0, 1); if (E.go > 0.3) { kill(E); E = null; } }
      // the small ones on the ground: every green spark is a spider
      if (!spider && (sT -= dt) <= 0 && lamp) { sT = 30 + Math.random() * 60; const g = new THREE.Group(), m = mat(0x9dffd0); for (let i = 0; i < 9; i++) { const p = pathAt(6 + Math.random() * 11, (Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random() * 3)); if (!p) continue; const q = new THREE.Sprite(m); q.scale.setScalar(0.05 + Math.random() * 0.03); q.position.set(p.x, X.drawnH(p.x, p.z) + 0.03, p.z); g.add(q); } X.scene.add(g); spider = { g, m, t: 0 }; if (X.S().spiders !== 1 && X.quiet()) { X.S().spiders = 1; X.toast('✨ The ground glitters', 'dew? No. Spiders. Hundreds of tiny green spider eyes', 6); } }
      if (spider) { spider.t += dt; spider.m.opacity = 0.9 * cl(spider.t, 0, 1) * cl((14 - spider.t) / 2, 0, 1) * (lamp ? 1 : 0); if (spider.t > 14) { kill(spider); spider = null; } }
    }
  };
}

/* ---------- all of it together ---------- */
const SLIP = ['Your feet go one way and you go the other.', 'You sit down, fast, without deciding to.', 'You save it with a small dance. Nobody claps.', 'The pack lands first. Then you. Then your pride.'];
export function makeRealism(X) {
  const eyes = makeEyes(X), real = () => X.S().mode !== 'peaceful' && X.S().type !== 'fkt', abs = () => (X.S().day - 1) * 24 + X.S().hour; let slipT = 0, mailT = 0, dark = 0;
  const say = (k, v, L) => { const m = (X.S().acheSaid ||= {}); for (let i = L.length - 1; i >= 0; i--) if (v >= L[i][0]) { if ((m[k] || 0) < i + 1) { m[k] = i + 1; X.toast(L[i][1], L[i][2], 7); } return; } if (v < L[0][0] - 15) m[k] = 0; };
  function walk(miles, grade, run) {
    const s = X.S(); if (!real() || !(miles > 0) || miles > 1) return; const c = X.sky(), worn = (s.shoeMi || 0) > WORN;
    Ache.strain(s, miles, { grade, lb: X.lb(), share: X.share(), poles: X.has('poles'), legs: X.legs(), worn, run }); const a = s.ache;
    say('k', a.k, [[42, '🦵 Your knees are sore', `steep downhill${X.has('poles') ? '' : ' without poles'}. Slow down, lighten up, or stop for ibuprofen in 🎒`], [75, '🦵 Your knees are on fire', 'every step down hurts. Rest them']]);
    say('s', a.s, [[42, '🎒 Your shoulders are sore', `${Math.round(X.lb())} lb is a lot to ask of two straps`], [75, '🎒 Your shoulders are numb', 'something in that pack has to go home']]); say('h', a.h, [[42, '🦶 Shin splints', 'too fast, too soon. Walk, do not run'], [75, '🦶 Your shins are burning', 'a zero day would fix this. Running will not']]);
    if (worn && !X.roam() && (slipT -= miles) <= 0) { slipT = 0.25; const wet = Math.max(c.rain, s.wet || 0), p = (wet > 0.35 ? 0.085 : 0.016) * cl(((s.shoeMi || 0) - WORN) / 150, 0.3, 1.6) * (Math.abs(grade) > 0.1 ? 1.7 : 1); if (Math.random() < p) { slipT = 2.5; s.energy = Math.max(0, s.energy - 4); s.ache.k = Math.min(100, s.ache.k + 7); s.slips = (s.slips || 0) + 1; X.slip?.(); X.toast('👟 No tread left: you slip', pick(SLIP), 5); if (s.slips === 1) X.note('Slipped on worn-out shoes. Time for new ones.'); } }
    if (X.night() > 0.7 && !X.roam()) { dark += miles; if (dark > 1.2 && X.quiet()) { dark = -1.5; if (Math.random() < (X.beam() >= 2 ? 0.22 : 0.45)) noBlaze(); } } else dark = Math.max(0, dark - miles);
    climb(grade);
  }
  async function noBlaze() {
    const k = await X.choose('🔦 No trail marker for a while', '<p>In the dark they are easy to miss. The path looks right. Paths always look right.</p>', ['↩️ Walk back to the last one (15 min)', '🚶 Keep going']); if (k === null) return; const s = X.S();
    if (k === 0) { X.pass(0.25); X.toast('✅ There it is', 'you had walked right past it', 5); } else if (Math.random() < 0.55) X.toast('✅ A marker', 'right where it should be. You knew it all along', 5); else { X.pass(0.75); s.energy = Math.max(0, s.energy - 8); X.note('Followed a deer path in the dark for twenty minutes. The deer was not surprised.'); X.toast('🦌 That was a deer path', '45 minutes lost. The deer had been wondering about you', 7); }
  }
  // layers: one choice at the foot of a cold climb, and the top tells you if it was right
  let top = null; async function climb(grade) {
    const s = X.S(), c = X.sky(); if (top) { top.sweat += Math.max(0, grade) * 0.02; if (X.gainAhead(350) < 12 && (s.s - top.s) * X.dir() > 250) { const q = top; top = null; atTop(q); } return; }
    if (!X.has('warm') || c.temp > 56 || c.temp < 5 || c.rain > 0.5 || abs() - (s.layerT || -99) < 6 || X.roam() || !X.quiet() || X.gainAhead(2400) < 150 || X.gainAhead(500) < 18) return; s.layerT = abs(); top = { s: s.s, how: 1, sweat: 0, temp: c.temp };
    const k = await X.choose('🧥 A long climb ahead', `<p>${Math.round(X.gainAhead(2400) * 3.281).toLocaleString()} ft up, and it is ${Math.round(c.temp)}°F. You have your warm layer on.</p>`, ['🧥 Take it off and start cold', '🥵 Keep it on', '🐢 Keep it on, but go slowly (+15 min)']); if (k === null) { top = null; return; } top.how = k; if (k === 2) X.pass(0.25); if (k === 0) X.toast('🥶 Cold for ten minutes', 'then just right', 4);
  }
  function atTop(q) {
    const s = X.S(), c = X.sky(), windy = c.wind > 0.35 || c.temp < 40; if (q.how === 1) { s.energy = Math.max(0, s.energy - (windy ? 13 : 7)); X.toast('🥶 Soaked in sweat at the top', windy ? 'and here comes the wind. You shiver for a mile' : 'the sun will dry you. Slowly', 7); } else if (q.how === 0 && q.temp > 14) { s.energy = Math.min(100, s.energy + 4); X.toast('🧥 Dry at the top', 'on goes the jacket. This is how the old hikers do it', 5); } else if (q.how === 0) { s.energy = Math.max(0, s.energy - 5); X.toast('🥶 Too cold for that', 'at this temperature, keep something on', 5); } else X.toast('🐢 Up, and hardly a drop of sweat', 'slow is warm and dry', 5);
  }
  /* boxes from home: packed at the kitchen table before you leave, or by a friend with your spare key */
  const late = () => X.S().hiked > 8 * 1609.344, towns = () => X.towns().filter((p) => p.mi > (late() ? 60 : 12)).filter((p, i, L) => !i || p.mi - L[0].mi >= 0).slice(0, 40);
  function choices() { const L = towns(), out = []; let last = -99; for (const p of L) if (p.mi - last > 70) { out.push(p); last = p.mi; if (out.length === 6) break; } return out; }
  async function boxes(msg) {
    const s = X.S(), L = choices(), cost = late() ? BOX_LATE : BOX; s.mail ||= []; if (!L.length) { X.toast('📦 No town far enough ahead', 'a box takes about five days to get there', 5); return; }
    const k = await X.choose('📦 Boxes from home', `<p>${msg || (late() ? 'Your friend with the spare key will pack and post them.' : 'The kitchen table, a roll of tape, and a pile of noodles. Four days of food in each.')} You have $${Math.round(s.cash || 0)}.</p>`, [...L.map((p) => `${s.mail.some((x) => x.to === p.to && x.food) ? '✅' : '📦'} ${p.name}, in ${Math.round(p.mi)} mi · $${cost}`), ...((s.mail.some((x) => x.shoes)) ? [] : [`👟 New shoes to ${(L[1] || L[0]).name} · $140`]), '⬅️ Done']);
    if (k === null || k > L.length || (k === L.length && s.mail.some((x) => x.shoes))) return X.save(); if (k === L.length) { if ((s.cash || 0) < 140) return boxes('Not enough cash for shoes.'); s.cash -= 140; s.mail.push({ to: (L[1] || L[0]).to, shoes: 1 }); return boxes('Same model, same size. Future You says thanks.'); }
    const p = L[k], i = s.mail.findIndex((x) => x.to === p.to && x.food); if (i >= 0) { s.mail.splice(i, 1); s.cash += cost; return boxes('Unpacked again. You eat one cookie.'); } if ((s.cash || 0) < cost) return boxes('Not enough cash for that one.'); s.cash -= cost; s.mail.push({ to: p.to, food: 8, home: 1 }); return boxes(pick(['Noodles, nut butter, and one sock with a note in it.', 'Four days of food, and a cookie that will not survive.', 'You write “HOLD FOR HIKER” on every side, twice.']));
  }
  function mail(dt) { if ((mailT -= dt) > 0) return; mailT = 6; const s = X.S(), T = X.towns(), ml = s.hiked / 1609.344; sendOne(s, ml, T, X.friends()); { const p = s.post, q = p?.at != null && T.find((z) => z.to === p.at); if (q && q.mi < 9 && !p.told && X.quiet()) { p.told = 1; X.toast(`✉️ A letter waits in ${q.name}`, `from ${p.from}. Ask for it when you get to town`, 7); return; } if (p?.at != null && !q) { p.at = null; p.told = 0; p.next = ml + 20; } }          // walked past it: it goes back
    if (!s.mail?.length || !X.quiet()) return; for (const x of s.mail) if (!x.told) { const p = X.towns().find((q) => q.to === x.to); if (p && p.mi < 14 && p.mi > 1) { x.told = 1; const wd = X.date().getUTCDay(); X.toast(`📮 ${x.shoes ? 'New shoes wait' : 'A box waits'} in ${p.name}`, wd === 6 ? 'the post office is closed tomorrow: it is Sunday' : 'the post office is open 9 to 4:30, and never on Sunday', 8); return; } } }
  let stretchT = -99; function stretch() { const s = X.S(); stretchT = abs(); X.pass(0.17); Ache.heal(s, 9); return 'You hug a tree with one leg behind you. A day hiker takes a photo.'; }
  return {
    pick: X.choose, eyes, walk, boxes, tick(dt, ok) { eyes.tick(dt, ok); if (ok) mail(dt); }, reset() { eyes.reset(); top = null; }, hitch: (o) => thumbOut(X, o), again() { const s = X.S(); s.ibuN = Ache.TABS; },
    /** a letter from home, if one waits in this town */
    townRows(m, hub) { const s = X.S(), p = s.post; if (p?.at == null || p.at !== m) return []; return [[`✉️ Open the letter from ${p.from}`, () => { const from = p.from, l = openIt(s, s.hiked / 1609.344, s.name || 'you'); p.told = 0; if (s.mode !== 'peaceful') s.energy = Math.min(100, s.energy + 8); X.note(`A letter from ${from}: “${l.body}”`); X.save(); hub(`✉️ ${l.text}<br><br>${l.body}<br><br><i>${l.sign}</i>`); }]]; },
    rows(row) { const s = X.S(); if (!real() || !s.ache) return ''; const L = Object.entries(Ache.PARTS).filter(([k]) => s.ache[k] >= 20).map(([k, [, n]]) => `${n.toLowerCase()} ${Ache.word(s.ache[k])}`); return `${L.length ? row('Body', L.join(', ') + (Ache.numb(s) ? ' (ibuprofen working)' : '')) : ''}${s.mail?.length ? row('In the mail', `${s.mail.length} ${s.mail.length > 1 ? 'boxes' : 'box'}`) : ''}`; },
    acts() {
      const s = X.S(), L = []; if (!real()) return L; if (X.has('aid') && Ache.canTake(s)) L.push({ label: `💊 Take ibuprofen (${s.ibuN ?? Ache.TABS} left)`, go: () => { Ache.take(s); return 'With food and water, as the packet says. It takes the edge off for about six hours. It does not fix anything.'; } });
      if (Ache.worst(s)[1] >= 25 && abs() - stretchT > 3) L.push({ label: '🧘 Stretch (10 min)', go: stretch }); if (X.quiet() && (!late() || X.phone())) L.push({ label: late() ? '📦 Have a box sent from home' : '📦 Pack boxes at home first', open: true, go: () => boxes() }); return L;
    }
  };
}
