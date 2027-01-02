// The small daily business of a long hike (2026-12-29, owner's wishes): the phone battery, a frozen water filter, a wet tent, food put away
// from bears, norovirus, hiker hunger, the ukulele and selfies. The rules and the buttons live here; main.js, trailui.js and breaks.js call in.
// All of the trouble is for a Real Hike. A Peaceful Walk keeps the ukulele, the selfies and the two bear games, and nothing runs out.
import * as U from './supplies.js';
import * as Gear from './gear.js';
import * as Food from './food.js';
import { bearCountry } from './culture.js';
import { bearStore, bearSafe } from './bearstore.js';
import { LOCAL } from './local.js';
import { hangGame } from './bearhang.js';
import { hangGame3D, canWalk } from './campgames.js';
import { SONGS, CHORDS, playSong, strum } from './ukulele.js';
import { seatLog } from './sitting.js';
import { BEAM } from './headlamp.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = (a) => a[Math.floor(Math.random() * a.length)];
const hash = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const FREEZES = new Set(['squeeze', 'pump']), STORE = { box: ['the bear box', 'Everything smelly goes in the steel box, and the latch snaps shut.'], cables: ['the bear cables', 'You clip your food bag to the cable and haul it up until it swings high over your head.'], pole: ['the bear pole', 'You lift your bag onto a hook at the top of the tall steel pole, wobbling all the way.'] };
const TUNED = ['A bird answers. Then thinks better of it.', 'Your fingers are cold and your timing is awful, and it is still the best part of the day.', 'The last note hangs in the trees for a while.', 'Somewhere up the trail, somebody claps. Once.'];
const CROWD = ['Three people know the words. Nobody knows the same ones.', 'Somebody drums along on a bear can.', 'The whole camp goes quiet, and then asks for another.', 'A man who has not spoken all evening turns out to sing beautifully.'];

export function makeField(X) {
  const hangBag = async (o) => { let ok = false; try { ok = X.stage && await hangGame3D(X.stage(), o); } catch (e) { console.warn('hang', e); ok = X.busy(); } if (ok === false) hangGame(o); };      // your own hiker at a real tree; the drawn game where no tree fits
  const S = () => X.S(), real = () => S().mode !== 'peaceful', phone = () => Gear.has(S(), 'phone'), now = () => X.abs();
  const energy = (n) => { const s = S(); s.energy = clamp(s.energy + n, 0, 100); };

  /* ---------- the phone ---------- */
  const chill = (t) => (t < 15 ? 2 : t < 32 ? 1.5 : 1);          // cold batteries give up early, but only when it really freezes
  function use(pct) {
    const s = S(); if (!real() || !phone() || !(s.batt > 0)) return; const was = s.batt; s.batt = Math.max(0, was - pct * chill(X.sky().temp));
    const bank = Gear.has(s, 'power') && s.bank > 0 ? 'charge it from the power bank: 🎒' : 'charge it in the next town';
    if (was > 20 && s.batt <= 20) X.toast('📱 20% battery', bank, 5); if (was > 0 && s.batt <= 0) X.toast('📱 Your phone is dead', `no photos and no phone map; ${bank}`, 7);
  }
  const bankLeft = () => { const s = S(); return Gear.has(s, 'power') ? Math.max(0, Math.min(s.bank || 0, Gear.bankSize(s))) : 0; }, bankPct = () => Math.round(bankLeft() / Gear.bankSize(S()) * 100);
  function charge() { const s = S(), n = Math.min(100 - s.batt, bankLeft()); if (n <= 0) return 'The power bank is empty too. Both need a wall socket.'; s.batt += n; s.bank = bankLeft() - n; return `Plugged in and tucked away. Phone ${Math.round(s.batt)}%, power bank ${bankPct()}%.`; }
  const plugIn = () => Gear.charged(S());

  /* ---------- the headlamp (2026-12-29, owner's wish): a battery of its own that burns while it is dark and you are out on the trail ---------- */
  const lamp = () => Gear.has(S(), 'lamp'), beam = () => clamp(S().lampM ?? 2, 0, 3), lampDead = () => real() && lamp() && !((S().lamp ?? 100) > 0);
  const lampHours = (m = beam() || 2) => (S().lamp ?? 100) / 100 * Gear.lampOf(S()).h[m - 1];
  function chargeLamp() { const s = S(), size = Gear.lampSize(s), n = Math.min((100 - s.lamp) / 100 * size, bankLeft()); if (n <= 0) return 'The power bank is empty. The headlamp has to wait for a wall socket.'; s.lamp = Math.min(100, s.lamp + n / size * 100); s.bank = bankLeft() - n; return `The headlamp is on the cable. Headlamp ${Math.round(s.lamp)}%, power bank ${bankPct()}%.`; }
  // how bright it shines now; a nearly empty one goes dim first
  const light = () => (Gear.lacks(S(), 'lamp') || lampDead() ? 0 : BEAM[beam()][1] * (real() && lamp() && S().lamp < 8 ? 0.5 : 1));
  // walking blind: no light on a dark trail
  const darkPace = () => (real() && X.sky().night > 0.6 && !light() ? 0.65 : 1);
  function lampTick(dh) {
    const s = S(), night = X.sky().night; if (!lamp() || night < 0.3 || X.resting() || X.inTown() || !beam() || !(s.lamp > 0)) return;
    if (!s.lampSaid) { s.lampSaid = 1; X.toast('🔦 Headlamp on', 'it burns its battery while it is dark. Tap 🔦 for low, medium, high or off', 7); }
    const t = X.sky().temp, was = s.lamp; s.lamp = Math.max(0, was - Math.min(dh, 1) / Gear.lampOf(s).h[beam() - 1] * 100 * (t < 15 ? 2 : t < 32 ? 1.4 : 1));
    const how = bankLeft() > 1 ? 'charge it from the power bank: 🎒' : 'your power bank is empty: charge up in town'; const tip = Gear.has(s, 'power') ? how : 'charge it in the next town, or make camp and wait for daylight';
    if (was > 20 && s.lamp <= 20) X.toast('🔦 Headlamp at 20%', `about ${lampHours().toFixed(1)} h left at this brightness; ${tip}`, 6); if (s.lamp <= 0) { X.toast('🔦 Your headlamp is empty', `you feel your way along, slowly; ${tip}`, 8); X.note('The headlamp died and the woods went black.'); }
  }
  const lampState = () => ({ show: lamp() && X.free() && X.sky().night > 0.3, level: beam(), pct: real() ? S().lamp ?? 100 : null, dead: lampDead() });
  function lampPress() {
    const s = S(); if (lampDead()) return bankLeft() > 0.5 ? X.toast('🔦 Charging', chargeLamp(), 5) : X.toast('🔦 Empty', 'it needs a power bank with some charge, or a wall socket in town', 5);
    s.lampM = (beam() + 1) % 4; X.toast(`🔦 ${BEAM[s.lampM][0]}`, !s.lampM ? 'only the moon and the stars now' : real() ? `about ${lampHours().toFixed(1)} h left` : ['', 'just enough for your feet', 'the trail ahead', 'deep into the woods'][s.lampM], 2.5); X.save();
  }

  /* ---------- norovirus ---------- */
  // some shelters have an outbreak for a week in the busy spring; a note on the post says so. Soap and water help, hand sanitizer does not, and a water filter does not stop a virus
  const outbreak = (m) => { const d = X.date(), mo = d.getUTCMonth(); return real() && mo >= LOCAL.noro[0] && mo <= LOCAL.noro[1] && hash(m, Math.floor(d / 6048e5)) < 0.05; };
  const washed = () => now() - (S().washAt ?? -99) < 3;
  function expose(p) { const s = S(), mo = X.date().getUTCMonth(); if (!real() || s.noro > 0 || s.noroIn > 0 || now() < (s.noroSafe || 0)) return; if (Math.random() < p * (washed() ? 0.25 : 1) * (mo >= LOCAL.noro[0] && mo <= LOCAL.noro[1] + 1 ? 1 : 0.35)) s.noroIn = 13 + Math.random() * 26; }
  function sickTick(dh) {
    const s = S(); if (!real()) { s.noro = s.noroIn = 0; return; }
    if (s.noroIn > 0) { s.noroIn -= dh; if (s.noroIn <= 0) { s.noroIn = 0; s.noro = 26 + Math.random() * 30; s.noroN = (s.noroN || 0) + 1; X.note('It hit all at once. Norovirus. I have never been so sick.'); X.toast('🤢 Norovirus', `it comes on fast: rest, sip water, keep away from the ${LOCAL.places}, and wash your hands with soap`, 10); energy(-20); s.water = Math.max(0, s.water - 0.3); } return; }
    if (!(s.noro > 0)) return; const rest = X.resting(), was = s.noro; s.noro = Math.max(0, was - dh * (rest ? 1.7 : 1)); energy(-dh * (rest ? 0.4 : 2)); s.water = Math.max(0, s.water - dh * 0.05); s.poo = Math.min(100, (s.poo || 0) + dh * (rest ? 3 : 8));
    if (!rest && Math.floor(was / 5) !== Math.floor(s.noro / 5) && s.noro > 6) { energy(-6); U.hungrier(s, 0.15); X.toast('🤮 You throw up', pick(['behind a tree. The tree has seen worse', 'twice. A squirrel leaves', 'and feel better for nearly four minutes']), 5); }
    if (!s.noro) { s.noroSafe = now() + 24 * 60; X.note('Kept down a whole dinner. The noro is over.'); X.toast('🙂 You are better', 'weak, empty and very hungry', 7); s.hunger = Math.max(s.hunger || 0, 1.4); }
  }
  function washHands() { const s = S(); s.washAt = now(); X.hours(0.03); X.toast('🧼 Hands washed', 'soap, water and twenty seconds, well away from the spring', 4); }

  /* ---------- the tent ---------- */
  // out in the open: a camp on the trail with no roof, where you sleep in your own tent
  const open = (a) => !!a && !a.wild && !LOCAL.roof(a.data), roofed = (a) => !!a?.wild && a.kind !== 'cowboy', drying = (c) => (c.rain > 0.2 || c.snow > 0.3 ? 0 : c.night > 0.5 ? 0.03 : c.hour > 17.5 || c.hour < 8 ? 0.12 : c.temp > 70 ? 0.9 : c.temp > 50 ? 0.55 : 0.25);
  function tentTick(dh) { const a = X.active(); if (!roofed(a) || !real()) return; const c = X.sky(), k = drying(c); a.damp = k ? Math.max(0, (a.damp || 0) - dh * k) : Math.min(1, (a.damp || 0) + dh * 1.5); a.wetIn = Math.max(0, (a.wetIn || 0) - dh * k); if (X.asleep()) a.bedWet ??= a.wetIn; }
  function pitched(a) { const s = S(); if (!roofed(a)) return; a.damp = a.wetIn = s.tentWet || 0; s.tentWet = 0; if (a.wetIn > 0.25) X.toast('💧 It goes up wet', 'you packed it wet and never dried it. Give it some sun, or sleep damp', 7); }
  function struck(a) { const s = S(); if (!roofed(a) || !real()) return; s.tentWet = (a.damp || 0) > 0.15 ? a.damp : 0; if (s.tentWet) X.toast('💧 You pack it up wet', `${(s.tentWet * 1.3).toFixed(1)} lb of water comes along. Dry it at a sunny lunch stop (🥪) or in town`, 7); }
  const canDry = () => (S().tentWet || 0) > 0.1 && real();
  const dryTime = () => { const k = drying(X.sky()), m = k < 0.2 ? 60 : Math.min(60, Math.max(10, Math.ceil(S().tentWet / k * 12) * 5)); return m > 55 ? '1 hour' : `${m} min`; };
  // spread out in the sun during a break, an hour at a time: { ok, hrs, say }
  function dryOut() { const s = S(), k = drying(X.sky()); if (k < 0.2) return { ok: false, hrs: 0, say: X.sky().rain > 0.2 ? 'It is raining. Nothing is going to dry out here.' : 'No sun, no wind. It would hang there all night and be just as wet.' }; const hrs = Math.min(1, s.tentWet / k); s.tentWet = Math.max(0, s.tentWet - hrs * k); if (s.tentWet < 0.1) s.tentWet = 0; return { ok: true, hrs, say: s.tentWet ? 'It hangs on the line and steams a little. Better, but it needs a while longer.' : 'The sun and the breeze did their work. Dry as toast, and lighter.' }; }

  /* ---------- the ticking clock ---------- */
  function tick(dh) {
    const s = S(), c = X.sky(); Food.tidy(s); tentTick(dh); sickTick(dh); if (!real()) return; lampTick(dh);
    const a = X.active(), asleep = X.asleep(); if (!X.inTown()) use(dh * (asleep ? (a?.tucked ? 0.1 : 0.2) : 0.4));          // in a pocket on airplane mode: about 8% a day (was four times that, a player's report, 2026-12-29). Photos and the map are what cost
    const h = U.appetite(s); if (h > 1.12 && !(s.hhSaid >= 1)) { s.hhSaid = 1; X.note('Hiker hunger is here. I dreamed about a sandwich.'); X.toast('🍽️ Hiker hunger', 'your body has worked out what you are doing to it. From now on you need more food every day', 9); } else if (h > 1.28 && !(s.hhSaid >= 2)) { s.hhSaid = 2; X.toast('🍽️ Bottomless pit', 'full hiker hunger: about a third more food again as when you started', 8); }
    const f = s.fuel ?? 100, w = s.fuelSaid ?? 9, k = f <= 0.5 ? 0 : f <= 20 ? 1 : 9; if (k < w && Gear.has(s, 'stove') && s.gear.stove.v !== 'wood') X.toast(k ? '🔥 Stove fuel is low' : '🔥 Out of stove fuel', k ? 'one or two more hot dinners. Buy more in town' : 'cold-soaked dinners until the next town', 6); s.fuelSaid = k;
  }

  /* ---------- buttons at a shelter or at your own camp ---------- */
  const where = () => { const a = X.active(); return a?.wild ? '' : bearStore(a?.data.m, a?.data); }, has = (id, v) => Gear.has(S(), id) && (!v || S().gear[id].v === v);
  const risky = () => real() && ((has('filter') && FREEZES.has(S().gear.filter.v) && !S().filterIce) || phone() || lamp());
  function storeBtn() {
    const a = X.active(), w = where(); if (!w && !a.wild && bearSafe(a.data)) return ''; const b = (t) => `<button data-act="f:store">${t}</button>`;
    if (w) return b(a.hung ? `✅ Food is ${w === 'box' ? 'in' : 'on'} ${STORE[w][0]}` : `🐻 Use ${STORE[w][0]}`); if (has('bear', 'can')) return b(a.canQ === undefined ? '🛢️ Hide the bear canister' : a.canQ > 0.6 ? '✅ Canister hidden' : '🛢️ Move the canister'); return b(a.hung ? (a.hung > 0.7 ? '✅ Food hung high' : '🐻 Food hung (so-so)') : '🐻 Hang your food');
  }
  const canPlug = () => real() && bankLeft() > 1 && ((phone() && S().batt < 95) || (lamp() && S().lamp < 95));
  function rows() {
    const s = S(), a = X.active(), low = X.low(), B = (k, t) => `<button data-act="f:${k}">${t}</button>`;
    return `${storeBtn()}${low <= 34 && risky() ? B('tuck', a.tucked ? '✅ Filter and batteries stay warm' : '🧊 Take filter and batteries to bed') : ''}${a.wild ? '' : real() ? B('wash', washed() ? '✅ Hands washed' : '🧼 Wash your hands') : ''}${a.wild ? ((a.damp || 0) > 0.2 && drying(X.sky()) > 0.2 ? B('dry', '☀️ Let the tent dry') : '') : canDry() ? open(a) ? (drying(X.sky()) > 0.2 ? B('sun', '☀️ Dry your tent in the sun') : '') : B('air', a.airing ? '✅ Wet tent hung up' : '⛺ Hang up your wet tent') : ''}${canPlug() ? B('plug', `🔌 Charge from the power bank (${bankPct()}%)`) : ''}${has('uke') ? B('uke', '🎵 Play your ukulele') : ''}${a.social?.uke?.() ? B('listen', '🎶 Listen to the ukulele') : ''}`;
  }
  // a line under the heading: a warning on the post, or how cold it will get
  const notice = () => { const a = X.active(), low = X.low(); return `${!a.wild && outbreak(a.data.m) ? '<p class="warn">📋 A note is taped to ${LOCAL.post}: <b>“NORO here this week. Three people sick. Wash your hands with soap, do not share food, and sleep in your own tent.”</b></p>' : ''}${S().noro > 0 && !a.wild ? '<p class="warn">🤢 You have norovirus. Out of kindness to the others, camp a little way off (⛺).</p>' : ''}${low <= 34 && risky() && !a.tucked ? `<p class="note">🧊 About ${Math.round(low)}°F tonight. A water filter that freezes is ruined.</p>` : ''}`; };
  function act(k) {
    if (!k.startsWith('f:')) return false; k = k.slice(2); const s = S(), a = X.active(), back = () => X.redraw(); if (!a) return true;
    if (k === 'store') { const w = where(); if (w) { a.hung = 1; X.hours(0.05); X.toast('🐻 Food put away', STORE[w][1], 5); back(); } else if (has('bear', 'can')) canWalk(X.stage(), { seed: Math.round(a.data.m * 10) + Math.floor(s.day), camp: a.site, keep: a.fire, onDone: ({ q, tries }) => { a.canQ = q; X.hours(Math.min(0.5, 0.05 * Math.max(1, tries))); back(); } }); else hangBag({ seed: Math.round(a.data.m * 10) + Math.floor(s.day), wind: X.sky().wind, night: X.sky().night, onDone: ({ q, throws }) => { a.hung = q * (has('bear', 'hang') ? 1 : 0.75) || false; if (q && !has('bear', 'hang')) X.toast('🐻 Food hung', 'in a stuff sack on a tent cord. A hang bag from the gear list holds better', 5); X.hours(Math.min(0.6, 0.05 + 0.04 * throws)); if (q === 1) { s.hangs = (s.hangs || 0) + 1; X.toast(throws === 1 ? '🐻 First throw!' : '🐻 A perfect hang', throws === 1 ? 'and of course nobody was watching' : `it took ${throws} throws, and nobody has to know`, 5); } back(); } }); }
    else if (k === 'tuck') { a.tucked = !a.tucked; back(); } else if (k === 'wash') { washHands(); back(); } else if (k === 'air') { a.airing = true; X.toast('⛺ Hung up to dry', 'over the rafters, dripping quietly on nobody in particular', 4); back(); }
    else if (k === 'sun') { const r = dryOut(); X.hours(r.hrs); X.toast(r.ok ? '☀️ Drying out' : '💧 Still wet', r.say, 5); back(); }
    else if (k === 'dry') { const c = drying(X.sky()), h = Math.min(2.5, a.damp / c); X.hours(h); a.damp = Math.max(0, a.damp - h * c); a.wetIn = Math.max(0, (a.wetIn || 0) - h * c); X.toast('☀️ Drying out', a.damp > 0.1 ? 'better, but not dry' : 'dry, inside and out', 4); back(); }
    else if (k === 'plug') { if (lamp() && s.lamp < 99.5) chargeLamp(); if (phone() && s.batt < 99.5 && bankLeft() > 0) charge(); X.toast('🔌 Plugged in', `${[lamp() ? `headlamp ${Math.round(s.lamp)}%` : '', phone() ? `phone ${Math.round(s.batt)}%` : '', `power bank ${bankPct()}%`].filter(Boolean).join(', ')}`, 5); back(); }
    else if (k === 'uke') uke(back); else if (k === 'listen') { const first = s.heard !== s.day; s.heard = s.day; X.hours(0.4); if (first) energy(5); a.social.encore?.(); X.toast('🎶 Fireside music', pick(CROWD), 6); back(); }
    X.save(); return true;
  }

  /* ---------- the night ---------- */
  // what a bear did about your food; '' when nothing happened
  function raid(a) {
    const s = S(), can = has('bear', 'can'), store = !!where() && a.hung; if (!real() || !bearCountry(a.data.m) || !(s.food > 0) || store || (!a.wild && bearSafe(a.data))) return '';
    if (can) { const q = a.canQ || 0; if (Math.random() > 0.24 * (1 - q)) return ''; X.hours(0.6); if (q < 0.45 && Math.random() < 0.25) { const lost = s.food; s.food = 0; s.gear.bear.on = false; X.note('A bear rolled my canister away in the night. I never found it.'); return `A bear could not open your canister, so it batted it down the hill, and you never found it. ${lost.toFixed(1)} lb of food and one canister, gone.`; } energy(-6); X.note('A bear played football with my canister.'); return `A bear could not open your canister, but it had a wonderful time trying. You find it ${Math.round(60 + Math.random() * 200)} yards downhill after forty minutes of looking. Your food is fine.`; }
    const q = +a.hung || 0; if (Math.random() > 0.35 * (1 - q)) return ''; const lost = s.food * 0.6; s.food -= lost; X.note('A bear raided my food bag in the night.'); return `A bear got your food in the night: ${lost.toFixed(1)} lb gone.${q ? ' The bag was hung too close to the trunk, or on a limb too thin to hold it.' : ''}`;
  }
  function morning() {
    const s = S(), a = X.active(), low = X.low(), c = X.sky(); let t = ''; if (!real()) return t;
    if (low <= 31) {
      if (has('filter') && FREEZES.has(s.gear.filter.v) && !a.tucked && !s.filterIce) { s.filterIce = 1; t += ' Your water filter froze solid overnight. The fibers inside crack when that happens, and you cannot see it: boil your water or buy a new filter.'; X.note('My water filter froze. It should have slept in the bag with me.'); }
      if (phone() && !a.tucked && s.batt > 0) { s.batt = Math.max(0, s.batt - 10); t += ` The cold took a bite out of your phone battery (${Math.round(s.batt)}% left).`; }
      if (lamp() && !a.tucked && s.lamp > 0) { s.lamp = Math.max(0, s.lamp - 15); t += ` The headlamp lost some charge in the cold too (${Math.round(s.lamp)}% left).`; }
    }
    if (roofed(a)) {
      const w = a.bedWet ?? a.wetIn ?? 0; delete a.bedWet; if (w > 0.25) { energy(-16 * w); s.wet = Math.max(s.wet || 0, 0.5 * w); t += ' The tent was still wet inside from the last camp. Your bag soaked it up, and you slept cold and clammy.'; }
      if (c.rain < 0.2 && low > 33 && Math.random() < (a.sense && c.wind < 0.5 ? a.sense.dew : a.sense ? 0.15 : 0.6)) { a.damp = Math.max(a.damp || 0, 0.4); t += ' ' + (a.sense?.water ? 'You camped by the water, and the air was full of it' : a.sense?.hollow ? 'Down in the hollow the dew came early' : 'Heavy dew') + ': the tent is soaked outside. Let it dry in the sun, or carry the water.'; }
    } else if (open(a)) {
      const w = s.tentWet || 0; if (w > 0.25) { energy(-16 * w); s.wet = Math.max(s.wet || 0, 0.5 * w); t += ' You pitched a wet tent, and slept cold and clammy in it.'; }
      if (c.rain > 0.2) { s.tentWet = Math.max(w, 0.8); t += ' The tent is dripping, and you pack it up wet.'; } else if (low > 33 && Math.random() < LOCAL.dew) { s.tentWet = Math.max(w, 0.4); t += ' Heavy dew: the tent goes back in the pack wet. Dry it at a sunny lunch stop.'; }
    } else if (a.airing) { s.tentWet = s.tentWet > 0.6 ? 0.15 : 0; if (s.tentWet < 0.1) t += ' Your tent dried out under the roof.'; }
    if (!a.wild) { expose(outbreak(a.data.m) ? 0.3 : (a.social?.count || 0) >= 3 ? 0.005 : 0.002); if (s.noro > 0 && !open(a) && a.social?.count) t += ' You were up all night, and so was everybody else. Two people moved out to their tents.'; }
    return t;
  }

  /* ---------- the ukulele ---------- */
  let K = null;
  function ukePanel(msg) {
    X.panel('🎵 The ukulele', `<p>${msg || K.line}</p><div class="pads">${Object.keys(CHORDS).map((c) => `<button data-bath="uk:c:${c}">${c}</button>`).join('')}</div><p><small>Tap the chords and strum your own, or play one you know:</small></p>`, [...Object.entries(SONGS).map(([k, q]) => ['uk:s:' + k, q.n]), ['uk:go', '⬅️ Put it away']]);
  }
  function uke(after) {
    const s = S(); if (!has('uke')) return X.toast('No ukulele in your pack', 'tick it in 🎒 under Extras', 4); if (after ? X.busy() : !X.free()) return X.toast('Not right now', 'find a dry spot and stand still first', 3); if (X.deep()) return X.toast('Not in the water', 'the ukulele does not swim', 3);
    if (!X.start(after)) return; const at = { ...X.here(), yaw: X.yaw() }; K = { log: seatLog(X.scene, at, X.tall(), 0.8), up: false, end: 0, line: X.sky().rain > 0.3 ? 'You wipe the rain off and tune it. It is already out of tune.' : 'You tune it by ear, more or less.' }; X.spot({ ...at, sit: true, hold: 'uke', off: true }); X.audio.start(); ukePanel();
  }
  function played() { const s = S(); s.tunes = (s.tunes || 0) + 1; if (s.tuneDay !== s.day) { s.tuneDay = s.day; energy(5); X.note(`Played the ukulele ${X.active() && X.busy() && !X.free() ? `at ${X.active().data.n}` : 'beside the trail'}.`); } }
  function click(k) {
    if (!k.startsWith('uk:')) return false; if (!K) return true; const [, a, b] = k.split(':'); X.audio.start();
    if (a === 'c') { K.up = !K.up; strum(X.audio, b, { vol: 0.45, up: K.up }); if (!K.free) { K.free = 1; played(); } return true; }
    if (a === 's') { X.audio.hushTune(); playSong(X.audio, b, { vol: 0.5 }); X.hours(0.05); played(); ukePanel(`<b>${SONGS[b].n}</b> ${X.people() > 1 ? pick(CROWD) : pick(TUNED)}`); return true; }
    X.audio.hushTune(); K.log.dispose(); K = null; X.spot(null); X.end(); X.save(); return true;
  }
  const frame = () => { if (K && !X.busy()) { X.audio.hushTune(); K.log.dispose(); K = null; } };

  /* ---------- everywhere else ---------- */
  const chip = () => { const s = S(); if (!real()) return ''; return `${s.noro > 0 ? '<span class="low">🤢 noro</span>' : ''}${(s.tentWet || 0) > 0.1 ? '<span>⛺ wet</span>' : ''}${s.filterIce && has('filter') ? '<span class="low">🧊 filter</span>' : ''}${lamp() && s.lamp <= 20 ? `<span class="low">🔦 ${Math.round(s.lamp)}%</span>` : ''}`; };
  const packRows = (row) => { const s = S(); if (!real()) return ''; const h = U.appetite(s); return `${phone() ? row('Phone', `${Math.round(s.batt)}%`) : ''}${lamp() ? row('Headlamp', s.lamp > 0 ? `${Math.round(s.lamp)}% · about ${lampHours().toFixed(1)} h on ${BEAM[beam() || 2][0].toLowerCase()}` : 'empty') : ''}${has('power') ? row('Power bank', `${bankPct()}% of ${Gear.variantName(s, 'power')}`) : ''}${row('Stove', Food.fuelWord(s))}${s.filterIce && has('filter') ? row('Water filter', 'froze: do not trust it') : ''}${(s.tentWet || 0) > 0.1 ? row('Tent', `packed wet (+${(s.tentWet * 1.3).toFixed(1)} lb)`) : ''}${s.noro > 0 ? row('Norovirus', `about ${Math.ceil(s.noro)} more hours, less if you rest`) : ''}${h > 1.05 ? row('Hiker hunger', `you need ${Math.round((h - 1) * 100)}% more food than on day one`) : ''}`; };
  const net = () => globalThis.__btl?.net;          // the head net on the hiker (born-net.js)
  const packActs = () => [...(canDry() && X.airTent ? [{ label: `⛺ Dry the wet tent (about ${dryTime()})`, open: true, go: X.airTent }] : []), ...(has('bugs', 'net') && net() ? [{ label: net().on ? '🪰 Take the bug net off' : '🪰 Put the bug net on', go: () => net().toggle() }] : []), ...(real() && has('power') ? [...(phone() && S().batt < 95 ? [{ label: `🔋 Charge the phone (${bankPct()}% in the power bank)`, go: charge }] : []), ...(lamp() && S().lamp < 95 ? [{ label: `🔦 Charge the headlamp (${bankPct()}% in the power bank)`, go: chargeLamp }] : [])] : [])];
  // rows for the menus in town. api = { hub, pay, usd, name }
  function town({ hub, pay, usd }) { const s = S(), R = []; if (!real()) return R; const size = Gear.bankSize(s), gap = size - bankLeft(), small = [phone() ? 'phone' : '', lamp() ? 'headlamp' : ''].filter(Boolean).join(' and '), full = () => { s.batt = 100; s.lamp = 100; };
    // an hour fills the small things; a power bank takes about three hours per 10,000 mAh, so a big one wants a long lunch or a night in town
    if ((phone() && s.batt < 90) || (lamp() && s.lamp < 90) || gap > size * 0.25) R.push([`🔌 Charge up for an hour (free)`, () => { X.hours(1); full(); if (size) s.bank = Math.min(size, bankLeft() + 70); hub(`You sit on the floor by the only free socket with four other hikers.${small ? ` Your ${small} ${small.includes(' and ') ? 'are' : 'is'} full.` : ''}${size ? ` Power bank ${bankPct()}%.` : ''}`); }]);
    if (gap > 90) { const h = Math.ceil(gap / 70); R.push([`🔋 Wait until the power bank is full (about ${h} h)`, () => { X.hours(h); plugIn(); hub('You read every notice on the wall, twice. Everything is full.'); }]); } if (U.appetite(s) > 1.15) R.push([`🍕 A whole large pizza, for one (${usd(18)})`, () => { if (!pay(18)) return hub('Not enough cash.'); X.hours(0.7); s.energy = 100; s.meals++; s.bonusKcal = (s.bonusKcal || 0) + 2300; X.gut('pizza'); hub('The waiter asks how many plates. You look at him until he understands.'); }]); return R; }
  const stayed = () => { const s = S(); plugIn(); s.tentWet = 0; expose(0.006); };
  function supplies({ again, pay, usd, shop }) {          // fuel and filters: any store with a decent shelf
    const s = S(), R = [], v = s.gear.filter?.v; if (!real()) return R;
    if (has('stove') && s.gear.stove.v !== 'wood') R.push([`🔥 ${s.gear.stove.v === 'alcohol' ? 'Bottle of alcohol fuel' : 'Fuel canister'} (${usd(7)})`, () => { if ((s.fuel ?? 100) > 85) return again('Yours is still nearly full.'); if (!pay(7)) return again('Not enough cash.'); s.fuel = 100; again('Enough for about eleven hot dinners.'); }]);
    if ((s.filterIce && has('filter')) || (shop && !has('filter'))) { const c = v === 'pump' ? 90 : 40; R.push([`💧 New ${v === 'pump' ? 'pump' : 'squeeze'} filter (${usd(c)})`, () => { if (!pay(c)) return again('Not enough cash.'); s.gear.filter = { on: true, v: v === 'pump' ? 'pump' : 'squeeze' }; s.filterIce = 0; again('A filter you can trust. This one sleeps in the bag with you.'); }]); } return R;
  }
  return { tick, use, expose, outbreak, rows, notice, act, raid, morning, pitched, struck, canDry, dryOut, dryTime, uke, click, frame, chip, packRows, packActs, light, darkPace, lampState, lampPress, plugIn, town, stayed, supplies, washHands, sick: () => S().noro > 0 };
}
