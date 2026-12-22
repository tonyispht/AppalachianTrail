// Real A.T. life: traditions (the stone, the Priest's confessions, the Four State Challenge, the hang tag), thru-hiker logistics
// (slackpacking, mail drops, worn-out shoes, laundry, work-for-stay, a tramily) and hazards (ticks, rattlesnakes, blackflies).
// The rules live here; trailui.js and main.js call in through the object makeMoments() returns.
import * as U from './supplies.js';
import * as Gear from './gear.js';
import * as D from './data.js';
import { hiker } from './people/crowd.js';
import { groundH } from './world.js';
import { hash } from './culture.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const HUTS = new Set([1821.2, 1830.5, 1837.1, 1844.1, 1858.2, 1862.9, 1870, 1883.7]);     // the A.M.C.'s staffed White Mountain huts
export const PRIEST = 830;
const FOUR = [1023.5, 1067.8];                          // Virginia/West Virginia line to the Mason-Dixon line
export const MOMENTS = [
  { id: 'stone', m: 0.07, name: 'Pick a stone' }, { id: 'stoneN', m: D.META.total - 0.1, name: 'Pick a stone' },
  { id: 'tower', m: 99.9, name: 'Albert Mountain fire tower' }, { id: 'noli', m: 344.55, name: 'Nolichucky River: bridge out' }, { id: 'murphy', m: 693.35, name: 'Audie Murphy Monument' },
  { id: 'rungs', m: 704.1, name: 'Dragon’s Tooth scramble' }, { id: 'guillotine', m: 771.96, name: 'The Guillotine' }, { id: 'fourN', m: FOUR[0] - 0.02, name: 'Four State Challenge' }, { id: 'hq', m: 1026.72, name: 'A.T.C. Headquarters, Harpers Ferry' }, { id: 'fourS', m: FOUR[1] + 0.02, name: 'Four State Challenge' },
  { id: 'knife', m: 1250.4, name: 'Knife Edge, Pennsylvania' }, { id: 'lehigh', m: 1261.55, name: 'Lehigh Gap' }, { id: 'pochuck', m: 1358.62, name: 'Pochuck Boardwalk' }, { id: 'zoo', m: 1408.45, name: 'Trailside Zoo, Bear Mountain' }, { id: 'wildcat', m: 1879.3, name: 'Wildcat Ridge' }
].map((e) => ({ kind: 'piece', ...e }));

const STONES = [['⚪ A white quartz pebble', 'white quartz pebble'], ['⚫ A flat grey skipping stone', 'flat grey stone'], ['🟤 A rusty one shaped like a heart', 'heart-shaped stone'], ['🪨 The biggest one you can close your fist on', 'fist-sized rock']];
const SINS = [['Pickles', 'I told everyone I filtered my water. I have never once filtered my water.'], ['Sweet Tea', 'I ate a stranger’s pop-tart out of a bear box. It was the brown sugar kind. I would do it again.'], ['Old Boots', 'I said “just a mile to the shelter” to a man I knew had four miles to go. He thanked me.'], ['Meander', 'I skipped 0.3 miles in Tennessee. I have told no one. It wakes me up at night.'], ['Snail Mail', 'My “family emergency” zero day was a pool party.'], ['Dr. Socks', 'I have been wearing the same socks since Damascus. My trail name is a lie.'], ['Hummingbird', 'I snored so badly the whole shelter moved to tents. In the morning I blamed someone else.'], ['Copperhead', 'I carried a cast iron pan 800 miles and used it once. To hit a mouse. I missed.']];
const TRAM_TALK = { moss: ['Hold up. Salamander. Everyone hold up.', 'I used to grade papers at this hour. Look at us.'], tinman: ['We’re averaging 2.8. I’m not saying we should speed up. I’m just saying it.', 'Whose pack is squeaking? It’s yours. I’m not judging. It’s yours.'], juniper: ['Race you to the next blaze.', 'If the next town has pancakes I am moving there.'], biscuit: ['Dinner tonight is a surprise. It’s also ramen.', 'I’ve been carrying this garlic for you people since Georgia.'] };
const LEFT = [['zero', 'is taking a week off to see family. “Don’t slow down. I’ll catch you.”'], ['ahead', 'has a finish date to make and pulls ahead. There will be notes in the logbooks.'], ['home', 'is going home. Shin splints, and a long quiet talk on a rock. You carry the pack to the road together.']];

export function makeMoments(X) {
  const { G, S, ask, done, note, calm, MI, date, esc, snapshot, sheet, setSacts, closeSheet, dir, HIKERS, points } = X;
  const st = () => S(), mile = () => st().s / MI, abs = () => (st().day - 1) * 24 + st().hour, hard = () => !calm(), md = () => { const d = date(); return (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
  const cost = (en, feet = 0) => { if (hard()) { st().energy = Math.max(0, st().energy - en); st().blisters = Math.min(100, st().blisters + feet); } };
  const photo = (label, text) => (Gear.canShoot(st()) ? [[label, () => { snapshot(text); done(); }]] : []);
  const wet = () => (st().wet || 0) > 0.4 || G.rain() > 0.3, tickSeason = () => md() > 325 && md() < 1115, flySeason = () => mile() > 1700 && md() > 508 && md() < 708;
  const friend = (id) => HIKERS.find((h) => h.id === id);
  const newTag = () => { const s = st(); s.tag = s.tag || 1000 + Math.floor(Math.random() * 8000); note(`Hung A.T. tag no. ${s.tag} on my pack.`); return s.tag; };

  /* ---------- places and traditions you stop for ---------- */
  const AT = {
    stone(e) { startStone('Springer Mountain', 'Katahdin'); }, stoneN(e) { startStone('Katahdin', 'Springer'); },
    tower() { ask('🗼 Albert Mountain', '<p>The last stretch up was more climbing than hiking. A steel fire tower stands on the bald rock, and just past it is a milestone: <b>your first 100 miles</b> if you started at Springer.</p>', [['🪜 Climb the tower (15 min)', () => { G.passTime(0.25); cost(3); note('Climbed the Albert Mountain fire tower. A hundred miles from Springer.'); done(['Above the trees', 'ridge after ridge, all the way back to Georgia']); }], ...photo('📷 Photo at the tower', 'Albert Mountain fire tower, mile 100'), ['🥾 Keep walking', () => done()]]); },
    noli() { ask('🚧 The Nolichucky River', '<p>The Chestoa Bridge that carried the A.T. over the river was swept away by Hurricane Helene in September 2024. While a new one is built, hikers take a 3.6-mile road detour or ride around. The A.T.C. counts the hike as complete either way.</p>', [['🚶 Walk the 3.6-mile detour', () => { G.passTime(1.3); if (hard()) U.walk(st(), 3.6, 0, 65, 0); cost(7); note('Walked the detour around the Nolichucky, where Helene took the Chestoa Bridge.'); done(['Around the river', 'new steel is going up where the old bridge stood']); }], ['🚐 Shuttle around with other hikers', () => { G.passTime(0.4); note('Shuttled around the Nolichucky bridge washout.'); done(['Around the river by van', 'six hikers, six packs and one very quiet dog']); }], ['🧤 Pitch in with a cleanup crew first (2 h)', () => { G.passTime(2); cost(10); st().crew = (st().crew || 0) + 1; G.passTime(0.4); note('Spent two hours clearing flood debris in Erwin, then crossed.'); done(['Two hours of hauling brush', 'the crew drives you across and will not take no for an answer on lunch']); }]]); },
    murphy() { ask('🎖️ Audie Murphy Monument', '<p>A stone marker near the summit of Brush Mountain. Audie Murphy, one of the most decorated American soldiers of the Second World War, died when his plane went down near here on May 28, 1971. Hikers leave small stones and flags.</p>', [['🪨 Add a stone and stand a while', () => { G.passTime(0.15); note('Stood a while at the Audie Murphy Monument and left a stone.'); done(['A quiet few minutes', 'wind in the trees, and nothing else']); }], ['🥾 Walk on quietly', () => done()]]); },
    rungs() { ask('🐉 Down from Dragon’s Tooth', `<p>The trail drops off the ridge in ledges, with iron rungs set in the rock where there is nothing else to hold.${wet() ? ' Everything is slick.' : ''}</p>`, [['🧗 Face in, three points of contact', () => { G.passTime(0.5); cost(6, 1); note('Climbed down the rungs from Dragon’s Tooth, slow and facing in.'); done(['Down in one piece', 'your legs are shaking, which is normal']); }], ['🏃 Just hop down it', () => { G.passTime(0.2); if (hard() && Math.random() < (wet() ? 0.6 : 0.25)) { cost(18, 6); note('Slipped on the ledges below Dragon’s Tooth.'); done(['You slide the last six feet', 'on your pack, mostly']); } else { cost(4, 2); done(['Hop, hop, hop', 'the day hikers clap']); } }]]); },
    guillotine() { ask('🪓 The Guillotine', '<p>The trail squeezes between two walls of rock, and a boulder the size of a car hangs wedged between them, right over your head. It has been there a very long time. Probably fine.</p>', [['😬 Walk under, slowly, looking up', () => { note('Walked under the Guillotine. Did not look away once.'); done(['It holds', 'it always holds']); }], ...photo('📷 Photo under the boulder', 'Under the Guillotine'), ['🏃 Sprint', () => { cost(2); done(['Under in one second flat', 'your pack cover may never forgive you']); }]]); },
    fourN(e) { four(e, 1); }, fourS(e) { four(e, -1); },
    hq() { const s = st(); ask('📸 Harpers Ferry', `<p>The Appalachian Trail Conservancy’s headquarters is here, and by tradition they take your picture out front, number it and put it in this year’s album. ${s.hq ? `Yours is <b>no. ${s.hq}</b>.` : 'People call it the halfway point in spirit. The map says it is a little early.'}</p>`, [...(s.hq ? [] : [['📸 Get your numbered photo', () => { s.hq = Math.max(1, Math.round((J2() - 95) * 5.5 + hash(s.day, 7) * 30)); note(`Photo no. ${s.hq} in this year’s A.T.C. album at Harpers Ferry.`); if (Gear.canShoot(s)) snapshot(`Harpers Ferry, hiker no. ${s.hq}`); done([`Hiker no. ${s.hq}`, 'you flip back through the album. Half of them you know']); }]]), ...tagRow(() => AT.hq()), ['🥾 Keep walking', () => done()]]); },
    knife() { ask('🔪 Knife Edge', `<p>A spine of tilted slabs with air on both sides. This is where Pennsylvania got the nickname “Rocksylvania.”${wet() ? ' It is wet.' : ''}</p>`, [['🐢 Hands and feet, one slab at a time', () => { G.passTime(0.4); cost(7, 3); if (st().shoeMi) st().shoeMi += 8; note('Crossed Pennsylvania’s Knife Edge on hands and feet.'); done(['Across', 'the rocks took a little rubber as a toll']); }], ['🤸 Walk it upright', () => { G.passTime(0.15); if (hard() && Math.random() < (wet() ? 0.55 : 0.2)) { cost(20, 8); note('Turned an ankle on the Knife Edge.'); done(['A slab tips', 'you come down hard on one knee']); } else { cost(4, 2); done(['Steady as a goat', 'do not do that twice']); } }], ...photo('📷 Photo on the ridge', 'Knife Edge, Pennsylvania')]); },
    lehigh() { ask('🧗 Out of Lehigh Gap', `<p>A zinc smelter stripped this mountain bare decades ago. The woods are only now coming back, and the way north is a hand-over-hand scramble up open rock.${wet() ? ' Wet rock today.' : ''}</p>`, [['🧗 Straight up the rocks', () => { G.passTime(1); if (hard() && wet() && Math.random() < 0.5) { cost(26, 5); note('Slipped climbing out of Lehigh Gap in the wet. Scraped up.'); done(['A bad slip', 'skinned palms and a loud heartbeat']); } else { cost(14, 2); note('Scrambled out of Lehigh Gap, hand over hand.'); done(['On top', 'the river is a very long way down']); } }], ['🔵 Blue-blazed bypass (longer, easier)', () => { G.passTime(1.4); cost(8); note('Took the bypass out of Lehigh Gap.'); done(['Around the back', 'no shame, and a good breeze']); }]]); },
    pochuck() { ask('🌾 Pochuck Boardwalk', '<p>Most of a mile of boardwalk across a marsh, with a suspension bridge near the far end. Volunteers spent years building it. After Pennsylvania, your feet may weep.</p>', [['🐢 Take it slow and look for turtles', () => { G.passTime(0.3); U.rest(st(), 10); note('Strolled the Pochuck boardwalk. Turtles: three.'); done(['Flat. Flat! FLAT!', 'three turtles and a heron']); }], ...photo('📷 Photo', 'The Pochuck boardwalk'), ['🥾 Onward', () => done()]]); },
    zoo() { ask('🐻 Trailside Zoo', '<p>The white blazes go straight through a zoo. The animals here were injured or orphaned and could not go back to the wild. It is also the lowest point on the whole A.T., about 124 feet above the sea.</p>', [['🐻 Visit the bears', () => { G.passTime(0.4); st().energy = Math.min(100, st().energy + 5); note('Walked through the Trailside Zoo at Bear Mountain. The only bears I met that did not want my dinner.'); done(['A black bear watches you chew', 'for once there is a fence between you and it']); }], ...photo('📷 Photo with the sign', 'Trailside Zoo, the lowest point on the A.T.'), ['🥾 Keep walking', () => done()]]); },
    wildcat() { ask('⛰️ Up Wildcat', `<p>Two thousand feet up in about two miles, much of it ledges and steps pinned to the rock. Mount Washington stands right behind you the whole way.${wet() ? ' Water is running down the trail.' : ''}</p>`, [['🧗 Slow and steady, with breaks to turn around and look', () => { G.passTime(1.6); cost(16, 2); note('Climbed Wildcat out of Pinkham Notch, turning round for the view every ten minutes.'); done(['On the ridge', 'worth every step you complained about']); }], ['💨 Push hard, no stops', () => { G.passTime(1); cost(28, 6); note('Charged up Wildcat without a break. Regretted it near the top.'); done(['Up in an hour', 'you lie on the rock and look at the sky for a while']); }]]); }
  };
  const J2 = () => Math.floor((date() - Date.UTC(date().getUTCFullYear(), 0, 1)) / 864e5);
  function startStone(from, to) {
    const s = st(); if (s.stone || X.prog() > 1) return done();
    ask('🪨 A small tradition', `<p>Plenty of hikers pick up a stone at the start and carry it the whole way, to set down on ${to}. It weighs almost nothing. For now.</p>`, [...STONES.map(([l, n], i) => [l, () => { s.stone = { n, from, w: [1, 2, 1.5, 11][i] }; note(`Picked up a ${n} on ${from} to carry to ${to}.`); done(['In your hip-belt pocket', `see you on ${to}`]); }]), ...tagRow(() => startStone(from, to)), ['🥾 No thanks, every ounce counts', () => { s.stone = { none: 1 }; done(); }]]);
  }
  const tagRow = (back) => (st().tag ? [] : [['🏷️ Hang a numbered A.T. tag on your pack', () => { newTag(); G.ensurePlayer?.(); back(); }]]);
  function four(e, d) {
    const s = st(); if (dir() !== d || s.four?.on || s.badges?.four) return done();
    ask('🏁 The Four State Challenge', `<p>Virginia, West Virginia, Maryland, Pennsylvania: about <b>44 miles, four states, one day</b>. The clock starts here and stops at the ${d > 0 ? 'Mason-Dixon Line' : 'Virginia line'}. You have 24 hours, sleep included.</p>`, [['🏁 Start the clock', () => { s.four = { on: 1, t0: abs(), d }; s.energy = Math.min(100, s.energy + 10); note('Started the Four State Challenge.'); done(['Go!', '44 miles, 24 hours']); }], ['😌 Nope. Normal day, please', () => done()]]);
  }

  /* ---------- the Priest, the huts, tick checks: buttons at a shelter ---------- */
  const buttons = (sh) => `${sh.m === PRIEST ? '<button data-act="confess">🙏 Confess in the logbook</button>' : ''}${HUTS.has(sh.m) && st().type !== 'fkt' ? '<button data-act="wfs">🍽️ Work for your stay</button>' : ''}${hard() && tickSeason() ? `<button data-act="ticks">${st().tickDay === st().day ? '✅ Checked for ticks' : '🔍 Tick check'}</button>` : ''}`;
  function act(a, sh, redraw) {
    const s = st();
    if (a === 'confess') { confess(); return true; }
    if (a === 'ticks') { G.passTime(0.05); s.tickDay = s.day; if (s.tickOn) { s.tickOn = 0; s.ticks = (s.ticks || 0) + 1; note('Found a tick on the nightly check and pulled it.'); G.toast('🔍 Got one', 'behind the knee. Out with fine tweezers, straight and slow', 6); } else G.toast('🔍 All clear', 'ankles, knees, waistband, hairline', 4); redraw(); return true; }
    if (a === 'wfs') {
      if (s.hour < 15.5 && s.hour > 8) { G.toast('Come back later', 'the croo takes a couple of thru-hikers in the late afternoon', 5); return true; }
      if (s.wfsDay === s.day) { G.toast('You already did your share', 'the floor is yours', 4); return true; }
      s.wfsDay = s.day; s.wfs = (s.wfs || 0) + 1; G.passTime(1.8); s.energy = 100; s.meals++; s.bonusKcal = (s.bonusKcal || 0) + 2200; s.food = Math.min(U.foodCap(s), s.food + 0.8); G.eat('homecooked');
      note(`Worked for my stay at ${sh.n}: dishes, then all the leftovers I could hold.`); G.toast('🍽️ Work for stay', `${pick(['You scrub pots until they shine', 'You sweep the bunk rooms and fold forty blankets', 'You scrape a lasagna pan that has seen things'])}. Then: leftovers. So many leftovers. Tonight you sleep on the dining-room floor.`, 9); redraw(); return true;
    }
    return false;
  }
  function confess() {
    const s = st(); sheet(`<h2>🙏 The Priest</h2><p>By tradition, hikers use the logbook at this shelter to confess their trail sins. These entries are written for the game.</p>${SINS.map(([n, t]) => `<p class="entry">“${esc(t)}” <b>— ${esc(n)}</b></p>`).join('')}${s.confess ? `<p class="entry mine">“${esc(s.confess)}” <b>— ${esc(s.name || 'Anonymous')}</b></p>` : '<p><input id="cf_text" maxlength="160" placeholder="Forgive me, Priest, for I have…" style="width:100%"></p>'}<div class="choices">${s.confess ? '' : '<button data-s="sin">🙏 Confess</button>'}<button data-s="close">Close the book</button></div>`);
    setSacts({ close: closeSheet, sin: () => { const el = document.getElementById('cf_text'); s.confess = el.value.trim() || 'I have nothing to confess, which is a lie.'; note(`Confessed at the Priest: “${s.confess}”`); s.energy = Math.min(100, s.energy + 10); G.toast('🙏 Absolved', 'your pack feels a little lighter', 5); G.save(); confess(); } });
  }

  /* ---------- in town ---------- */
  function town(e, T, api) {
    const { hub, pay, usd, name, cap } = api, s = st(), rows = [];
    if ((s.smell || 0) > 12) rows.push([`🚿 Shower and laundry (${usd(10)})`, () => { if (!pay(10)) return hub('Not enough cash.'); G.passTime(1.4); s.smell = 0; s.wet = 0; s.tickOn = 0; U.rest(s, 8); hub('The shower runs brown, then grey, then clear. You wear a rain jacket and nothing else while your clothes spin.'); }]);
    rows.push(['📮 Post office', () => post(e, T, api)]);
    if (T.hostels.length && s.type !== 'fkt') rows.push([`🎒 Slackpack the next stretch (${usd(25)})`, () => { const tgt = slackTo(); if (!tgt) return hub('The road crossings ahead do not line up for a slackpack from here.'); if (!pay(25)) return hub('Not enough cash for the slackpack shuttle.'); s.slack = { m: tgt.m, name: tgt.name, d: dir() }; note(`Slackpacking from ${name} to ${tgt.name}.`); G.ensurePlayer?.(); hub(`You leave your pack at the hostel and take water, lunch and a rain jacket. The van meets you in <b>${Math.abs(tgt.m - mile()).toFixed(1)} miles</b>, at ${esc(tgt.name)}.`); }]);
    if (s.lyme) rows.push([`🩺 See a doctor (${usd(75)})`, () => { if (!pay(75)) return hub('Not enough cash for the clinic.'); G.passTime(2); s.lyme = 0; s.lymeAt = 0; note(`Saw a doctor in ${name}: early Lyme disease, treated with antibiotics.`); hub('The doctor has seen a lot of hikers. Antibiotics, rest when you can, and check for ticks every night.'); }]);
    return rows;
  }
  function slackTo() { const m = mile(), d = dir(); return X.crossings().filter((r) => (r.m - m) * d > 11 && (r.m - m) * d < 28).sort((a, b) => Math.abs(Math.abs(a.m - m) - 17) - Math.abs(Math.abs(b.m - m) - 17))[0]; }
  function post(e, T, api, msg) {
    const { hub, pay, usd, name, cap } = api, s = st(), wd = date().getUTCDay(), open = wd !== 0 && s.hour >= 9 && s.hour < 16.5; s.mail ||= []; const due = s.mail.filter((x) => x.to === e.m), again = (t) => post(e, T, api, t);
    const next = points.filter((p) => p.kind === 'town' && (p.m - mile()) * dir() > 3 && (p.m - mile()) * dir() < 260).sort((a, b) => (a.m - b.m) * dir()).slice(0, 4);
    if (!open) return ask('📮 Post office', `<p>Closed. ${wd === 0 ? 'It is Sunday' : 'Open 9 to 4:30'}. Every thru-hiker learns this one the hard way.</p>`, [[wd === 0 ? '⏳ Wait for Monday (costs a day)' : '⏳ Wait for it to open', () => { if (wd === 0 || s.hour >= 16.5) { s.day++; s.zeros++; } s.hour = 9.1; again(); }], ['⬅️ Back', () => hub()]]);
    ask('📮 Post office', `<p>${due.length ? '“Got a box for you, hiker.”' : 'General delivery, a scale and a very patient clerk.'}</p>${msg ? `<p class="good">${msg}</p>` : ''}${s.mail.length ? `<p><small>On the way: ${s.mail.map((x) => `${x.shoes ? 'new shoes' : `${x.food} lb of food`} to ${esc(points.find((p) => p.kind === 'town' && p.m === x.to)?.name || 'town')}`).join(' · ')}</small></p>` : ''}`, [
      ...due.map((x) => [`📦 Pick up your ${x.shoes ? 'new shoes' : 'mail drop'}`, () => { s.mail.splice(s.mail.indexOf(x), 1); if (x.shoes) { s.shoeMi = 0; s.blisters = Math.max(0, s.blisters - 25); note(`Picked up new shoes in the mail at ${name}.`); again('New shoes. Same model, same size, completely different life.'); } else { s.food = Math.min(cap, s.food + x.food); s.energy = Math.min(100, s.energy + 6); note(`Picked up a mail drop at ${name}.`); again('Past You packed peanut butter cups. Past You is a genius.'); } }]),
      ...next.slice(0, 3).map((p) => [`📦 Mail 4 days of food to ${esc(p.name)} (${usd(68)})`, () => { if (!pay(68)) return again('Not enough cash.'); s.mail.push({ to: p.m, food: 8 }); again(`Boxed, taped and gone. See it at ${esc(p.name)}.`); }]),
      ...((s.shoeMi || 0) > 250 && next[0] ? [[`👟 Order new shoes to ${esc(next[0].name)} (${usd(140)})`, () => { if (!pay(140)) return again('Not enough cash.'); s.mail.push({ to: next[0].m, shoes: 1 }); again(`Ordered. They will be waiting at ${esc(next[0].name)}.`); }]] : []),
      ...(s.sentWarm ? [[`🧥 Get your warm gear back (${usd(15)})`, () => { if (!pay(15)) return again('Not enough cash.'); Object.assign(s.gear, s.sentWarm); s.sentWarm = null; G.ensurePlayer?.(); again('Puffy jacket, hat and gloves. They smell like your closet at home.'); }]] : Gear.has(s, 'warm') ? [[`🧥 Mail your winter gear home (${usd(15)})`, () => { if (!pay(15)) return again('Not enough cash.'); s.sentWarm = { warm: { ...s.gear.warm }, ...(Gear.has(s, 'hat') ? { hat: { ...s.gear.hat } } : {}) }; s.gear.warm = { ...s.gear.warm, on: false }; if (s.gear.hat) s.gear.hat = { ...s.gear.hat, on: false }; note(`Mailed my winter gear home from ${name}.`); G.ensurePlayer?.(); again('A pound lighter. If it snows on the high ground next week, that is between you and the mountain.'); }]] : []),
      ['✉️ Send a postcard home', () => { if (!pay(1)) return again('Not even a dollar? The clerk stamps it for you anyway.'); s.cards = (s.cards || 0) + 1; note(`Sent a postcard home from ${name}: “Still walking. Feet fine. Love you.”`); again('“Still walking. Feet fine. Love you.”'); }], ['⬅️ Back', () => hub()]
    ]);
  }

  /* ---------- things that build up as you walk ---------- */
  const warnAt = (k, v, lim, a, b) => { const s = st(); s.mm ||= {}; if (v >= lim && !s.mm[k]) { s.mm[k] = 1; G.toast(a, b, 7); } if (v < lim * 0.8) s.mm[k] = 0; };
  function walk(miles) {
    const s = st(), m = mile(); if (!(miles > 0)) return;
    if (s.four?.on) { const end = s.four.d > 0 ? m >= FOUR[1] : m <= FOUR[0], h = abs() - s.four.t0; if (end) { s.four.on = 0; if (h <= 24) { (s.badges ||= {}).four = +h.toFixed(1); note(`Finished the Four State Challenge in ${h.toFixed(1)} hours.`); G.toast('🏅 Four State Challenge!', `four states in ${h.toFixed(1)} hours. Now sit down`, 10); } else G.toast('Four states, no medal', `${h.toFixed(0)} hours. Your legs call it a win`, 7); } else if (h > 24) { s.four.on = 0; G.toast('⏰ Time', 'the Four State clock ran out. The trail does not mind', 7); } }
    if (s.slack && (m - s.slack.m) * s.slack.d >= -0.02) slackEnd();
    if (calm()) return tram(miles);
    s.shoeMi = (s.shoeMi || 0) + miles; warnAt('shoe', s.shoeMi, 400, '👟 Your shoes are done', 'the tread is gone and the sides are blowing out. New ones at an outfitter, or by mail'); warnAt('shoe2', s.shoeMi, 520, '👟 Toe through the mesh', 'worn-out shoes blister your feet faster');
    s.smell = Math.min(100, (s.smell || 0) + miles * (G.rain() > 0.4 ? 0.3 : 1.1)); warnAt('smell', s.smell, 70, '🦨 You smell amazing', 'day hikers can tell you are coming before they see you');
    if (tickSeason() && !s.tickOn && Math.random() < miles * (m > 900 && m < 1700 ? 0.03 : 0.009) * (G.roaming ? 2.5 : 1)) s.tickOn = abs() + 0.001;
    if (s.lymeAt && !s.lyme && s.day >= s.lymeAt) { s.lyme = 1; s.lymeAt = 0; note('Fever, aches and a spreading red rash. This could be Lyme.'); G.toast('🤒 Fever, aches and a spreading rash', 'it could be Lyme disease. See a doctor in the next town', 10); }
    const fl = flySeason() && G.night() < 0.4 && G.rain() < 0.3 ? 1 : 0; if (fl && !s.flies) G.toast('🪰 Blackflies', 'they found you. Walk faster, or walk crazier', 6); s.flies = fl;
    tram(miles);
  }
  function morning() {                                   // after a night at a shelter; returns a line for the camp panel
    const s = st(); let t = ''; if (calm()) return t;
    if (s.slack) { s.energy = Math.min(s.energy, 55); t += ' You slept on bare boards in a rain jacket: your bag is in the hostel van.'; }
    if (s.tickOn && abs() - s.tickOn > 20) { s.tickOn = 0; t += ' You find a tick behind your knee, and it has been there a while. You pull it out and hope.'; note('Found a tick that had been attached a day or more.'); if (Math.random() < 0.45) s.lymeAt = s.day + 5; }
    if (s.tram?.length) { s.energy = Math.min(100, s.energy + 4); t += ` ${pick([`${friend(s.tram[0].id).name} already has the water hot.`, `${friend(s.tram[s.tram.length - 1].id).name} is awake, packed and pretending to be patient.`])}`; }
    return t;
  }
  function slackEnd() {
    const s = st(), sl = s.slack; s.slack = null; s.slacks = (s.slacks || 0) + 1; G.ensurePlayer?.(); note(`Finished a slackpack at ${sl.name}.`);
    ask('🚐 The van is here', `<p>Tailgate down at ${esc(sl.name)}, your pack in the back and a cold drink on top of it.</p>`, [['🎒 Take your pack and hike on', () => { s.energy = Math.min(100, s.energy + 15); done(['Full pack again', 'it feels like someone put bricks in it']); }], [`🛏️ Ride back to the hostel tonight${calm() ? '' : ' ($25)'}`, () => { if (!calm()) { if ((s.cash || 0) < 25) { G.toast('Not enough cash', 'the driver drops you a wink and a banana', 4); return done(); } s.cash -= 25; } s.nights++; s.day++; s.zeros++; s.hour = 8; s.energy = 100; s.smell = 0; s.tickOn = 0; U.rest(s, 40); done(['Back where you stopped', 'showered, fed, and dropped at the same white blaze']); }]]);
  }

  /* ---------- a tramily: up to three of the hikers you keep meeting walk with you ---------- */
  function join(h) { const s = st(); (s.tram ||= []).push({ id: h.id, mi: 0, next: 70 + Math.random() * 90 }); note(`${h.name} and I are hiking together now.`); }
  const canJoin = (h) => st().type !== 'fkt' && (st().tram || []).length < 3 && !(st().tram || []).some((x) => x.id === h.id);
  let talkT = 12;
  function tram(miles) {
    const s = st(); if (!s.tram?.length) return;
    for (const f of [...s.tram]) { f.mi += miles; if (f.mi < f.next || s.slack || G.roaming) continue; const h = friend(f.id); f.next = f.mi + 90 + Math.random() * 160; if (X.total - X.prog() < 150 || Math.random() > 0.55) continue; const [, why] = pick(LEFT); s.tram.splice(s.tram.indexOf(f), 1); s.met[f.id] = 1; note(`${h.name} left the tramily after ${f.mi.toFixed(0)} miles together.`); return ask(`👋 ${h.name}`, `<p>After ${f.mi.toFixed(0)} miles together, ${h.name} ${why}</p>`, [['🤗 Hug it out', () => { s.energy = Math.min(100, s.energy + 5); done(['It gets quiet', 'you will see them again. The trail is small']); }], ['🥜 Give them your good snacks', () => { s.food = Math.max(0, s.food - 0.5); done(['Half your chocolate, gone', 'worth it']); }]]); }
  }
  const walkers = new Map(), P = {}, A = {}, B = {};
  function people(dt, on, speed, close) {                // draws the tramily a few steps ahead of you
    const s = st(), want = on && !close ? (s.tram || []).map((x) => x.id) : [];
    for (const [id, w] of walkers) if (!want.includes(id)) { if (!close) w.p.group.removeFromParent(); walkers.delete(id); }
    want.forEach((id, i) => {
      let w = walkers.get(id); if (!w) { const p = hiker(id); G.scene.add(p.group); walkers.set(id, w = { p, s: s.s + dir() * (4 + i * 2.6), yaw: null, v: 0 }); }
      if (!w.p.group.parent) G.scene.add(w.p.group);
      const goal = s.s + dir() * (4.4 + i * 2.7 + Math.sin(performance.now() / 4000 + i * 2) * 0.5), gap = goal - w.s; if (Math.abs(gap) > 40) w.s = goal; const v = Math.min(speed * 1.6 + 1.2, Math.abs(gap) * 1.6), step = Math.sign(gap) * Math.min(Math.abs(gap), v * dt); w.v = w.v * 0.85 + (Math.abs(step) / Math.max(dt, 0.001)) * 0.15; w.s = Math.max(0, Math.min(D.TOTAL_M, w.s + step));
      D.pathPos(w.s, P); D.pathPos(Math.max(0, w.s - 2), A); D.pathPos(Math.min(D.TOTAL_M, w.s + 2), B); const l = Math.hypot(B.x - A.x, B.z - A.z) || 1, fx = (B.x - A.x) / l * dir(), fz = (B.z - A.z) / l * dir(), side = i % 2 ? -0.8 : 0.85, x = P.x - fz * side, z = P.z + fx * side, still = w.v < 0.25, yaw = Math.atan2(fx, fz) + (still ? Math.PI * 0.8 : 0);
      w.yaw = w.yaw === null ? yaw : w.yaw + Math.atan2(Math.sin(yaw - w.yaw), Math.cos(yaw - w.yaw)) * Math.min(1, dt * 4); w.p.group.position.set(x, groundH(x, z), z); w.p.group.rotation.y = w.yaw; w.p.update(dt, { speed: still ? 0 : w.v, grade: D.gradeAt(w.s) * dir(), load: 0.3, talk: still });
    });
    if (want.length && speed > 0.3 && (talkT -= dt) < 0) { talkT = 45 + Math.random() * 60; const id = pick(want); G.toast(`“${pick(TRAM_TALK[id])}”`, friend(id).name, 5); }
  }

  /* ---------- wild things and trail work ---------- */
  function encounter(e) {
    const s = st(), leave = () => X.leave(e);
    if (e.kind === 'snake') {
      G.rattle?.(); return ask('🐍 Timber rattlesnake', '<p>A dry buzz, right by your foot. It is coiled at the edge of the trail, and it would very much like you to be somewhere else.</p>', [
        ['✋ Freeze, then back away slowly', () => { G.passTime(0.1); leave(); note('A rattlesnake on the trail. Backed off and let it go.'); done(['It uncurls and slides into the leaves', 'exactly the right move']); }], ['↪️ Give it a wide loop through the brush', () => { G.passTime(0.12); cost(3); if (hard() && Math.random() < 0.2) s.tickOn ||= abs(); note('Walked a wide circle around a rattlesnake.'); leave(); done(['Six feet, then ten, then twenty', 'the buzzing stops behind you']); }],
        ...(Gear.canShoot(s) ? [['📷 Zoom in from here', () => { snapshot('Timber rattlesnake, from a sensible distance'); leave(); done(['Got it', 'zoom lenses exist for this']); }]] : []), ['🥢 Move it along with a trekking pole', () => { if (hard() && e.pick < 0.3) { s.energy = 5; s.day += 2; s.zeros += 2; s.collapses = (s.collapses || 0) + 1; s.cash = Math.max(0, (s.cash || 0) - 200); s.tickOn = 0; note('Bitten by a rattlesnake I should have left alone. Two days in hospital.'); leave(); done(['It strikes', 'airlift, antivenom, two days in hospital. Leave snakes alone']); } else { leave(); note('Poked at a rattlesnake with a pole. Got away with it. Will not do it again.'); done(['It strikes the pole', 'your hands shake for an hour']); } }]]);
    }
    if (e.kind === 'forage') {
      const ramps = e.food === 'ramps'; return ask(ramps ? '🌿 Ramps' : '🫐 Wild blueberries', ramps ? '<p>The whole slope smells like garlic. Ramps, wild leeks, broad green leaves in the spring sun. They grow back slowly, so good foragers take a leaf from a plant and leave the bulb.</p>' : '<p>Low bushes by the trail, loaded. The kind that turn your fingers purple.</p>', [
        ramps ? ['🌿 Take one leaf each from a few plants', () => { G.passTime(0.15); s.energy = Math.min(100, s.energy + 8); s.food = Math.min(U.foodCap(s), s.food + 0.1); note('Picked a few ramp leaves for the noodles.'); leaveQuiet(e); done(['Garlic noodles tonight', 'everyone at the shelter will know']); }] : ['🫐 Eat a hat full (20 min)', () => { G.passTime(0.33); s.energy = Math.min(100, s.energy + 14); s.food = Math.min(U.foodCap(s), s.food + 0.3); note('Ate a hat full of wild blueberries.'); leaveQuiet(e); done(['Purple hands, purple teeth', 'zero regrets']); }],
        ramps ? ['🧅 Dig up a bagful', () => { G.passTime(0.4); s.food = Math.min(U.foodCap(s), s.food + 0.8); note('Dug a bagful of ramps, and felt bad about it.'); leaveQuiet(e); done(['A bag of bulbs', 'that patch will need years. The next hiker noticed']); }] : ['🎒 Fill a bag for breakfast (45 min)', () => { G.passTime(0.75); s.food = Math.min(U.foodCap(s), s.food + 0.8); leaveQuiet(e); note('Filled a bag with blueberries for the oatmeal.'); done(['Breakfast is sorted', 'if they make it to breakfast']); }], ['🥾 Leave them for the bears', () => { leaveQuiet(e); done(); }]]);
    }
    ask('🪚 Trail crew', '<p>A big oak is down across the trail. Two volunteers from the local club are working at it with a crosscut saw. All 2,000-odd miles are kept open by people like this, for free.</p>', [
      ['🪚 Take an end of the saw (2 h)', () => { G.passTime(2); cost(14); s.crew = (s.crew || 0) + 1; s.food = Math.min(U.foodCap(s), s.food + 0.5); note('Helped a trail crew cut a blowdown out of the A.T.'); leave(); done(['The log rolls clear', 'sawdust in your teeth and half a sandwich for your trouble']); }], ['🖌️ Repaint a few white blazes (45 min)', () => { G.passTime(0.75); cost(3); s.crew = (s.crew || 0) + 1; note('Repainted three white blazes with a trail crew. Two inches by six, no drips.'); leave(); done(['Two inches by six', 'somebody lost will see that and breathe out']); }], ['🙏 Say thank you and climb over', () => { cost(2); done(['“Enjoy it out there!”', 'the saw starts up again behind you']); }]]);
  }
  const leaveQuiet = (e) => X.fade(e);
  const offSeason = (e) => { const d = md(); return e.kind === 'snake' ? d < 415 || d > 1015 || G.night() > 0.7 || G.rain() > 0.5 : e.kind === 'forage' ? (e.food === 'ramps' ? d < 325 || d > 525 : d < 701 || d > 905) : e.kind === 'crew' ? G.night() > 0.4 : e.kind === 'hiker' ? (st().tram || []).some((x) => x.id === HIKERS[Math.floor(e.pick * HIKERS.length)].id) : e.id === 'fourN' ? dir() < 0 || !!st().badges?.four : e.id === 'fourS' ? dir() > 0 || !!st().badges?.four : e.id === 'stone' ? !!st().stone || X.prog() > 1 || dir() < 0 : e.id === 'stoneN' ? !!st().stone || X.prog() > 1 || dir() > 0 : false; };
  // what a stranger could notice about you (see passerby.js)
  const mood = () => { const s = st(); return { smell: (s.smell || 0) > 65 && hard(), crew: !!s.crew }; };
  // the last page of the story
  function finale(where) { const s = st(), out = []; if (s.stone?.n) { out.push(`You take the ${s.stone.n} from ${s.stone.from} out of your pocket and set it down on ${where}. It looks smaller than it felt.`); s.stone.done = 1; } if (s.tram?.length) out.push(`${s.tram.map((x) => friend(x.id).name).join(' and ')} ${s.tram.length > 1 ? 'are' : 'is'} standing right there with you.`); if (s.badges?.four) out.push(`Four states in ${s.badges.four} hours, somewhere back there.`); if (s.crew) out.push(`${s.crew} ${s.crew > 1 ? 'pieces' : 'piece'} of trail you helped keep open.`); if (s.hq) out.push(`Hiker no. ${s.hq} in the Harpers Ferry album.`); return out; }
  const packRow = (row) => { const s = st(); return `${calm() ? '' : row('Shoes', `${Math.round(s.shoeMi || 0)} miles${(s.shoeMi || 0) > 400 ? ' (worn out)' : ''}`)}${calm() || (s.smell || 0) < 20 ? '' : row('Smell', s.smell > 70 ? 'legendary' : s.smell > 45 ? 'strong' : 'hikery')}${s.stone?.n ? row('In your pocket', s.stone.n) : ''}${s.tag ? row('A.T. tag', 'no. ' + s.tag) : ''}${s.tram?.length ? row('Tramily', s.tram.map((x) => friend(x.id).name).join(', ')) : ''}${s.slack ? row('Slackpacking to', esc(s.slack.name)) : ''}${s.lyme ? row('Health', 'feverish: see a doctor') : ''}${s.sentWarm ? row('Warm gear', 'mailed home') : ''}`; };
  return { handle: (e) => AT[e.id]?.(e), has: (id) => !!AT[id], encounter, offSeason, buttons, act, town, walk, morning, people, join, canJoin, mood, finale, packRow, tagRow };
}
// the new kinds of encounter, spread along the trail: [every how many miles, chance]
export function wild(total) {
  const out = [], add = (kind, every, chance, k, from, to, extra) => { for (let i = 0; i * every < total; i++) { if (hash(i, k) > chance) continue; const m = +(i * every + every * (0.15 + 0.7 * hash(i, k + 1))).toFixed(2); if (m > from && m < to) out.push({ kind, m, id: `${kind}${i}`, pick: hash(i, k + 2), ...extra }); } };
  add('snake', 34, 0.6, 901, 15, 1560); add('crew', 95, 0.75, 951, 12, total - 60); add('forage', 38, 0.6, 971, 5, 1050, { food: 'ramps' }); add('forage', 32, 0.65, 981, 1060, total - 5, { food: 'berries' }); for (const e of out) if (e.food === 'berries') e.id = 'b' + e.id; return out;
}
