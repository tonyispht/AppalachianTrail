// Trail Days: what you can do there, when it is on, and how you get there from anywhere on the trail.
// It runs Thursday to Sunday around the third Saturday of May (the real pattern); the parade is Saturday at 2 pm.
import { town, inDamascus } from './damascus.js';
import * as U from './supplies.js';
import * as Gear from './gear.js';

const DAYS = ['Thursday', 'Friday', 'Saturday', 'Sunday'], WRIST = [20, 15, 10, 0];
const MILE = { hub: 470.64, outfit: 470.64, stage: 470.47, talent: 470.47, vendors: 470.48, repair: 470.4, food: 470.46, pancakes: 470.43, fire: 470.33, curb: 470.65, arch: 470.45, caboose: 470.57 };
export const thirdSaturday = (y) => { const w = new Date(Date.UTC(y, 4, 15)).getUTCDay(); return Date.UTC(y, 4, 15 + ((6 - w + 7) % 7), 12); };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const ROAD_LINES = [['💦 Direct hit!', 'a six-year-old on the curb got you right in the ear'], ['“TRAIL DAAAYS!”', 'the whole street yells it back'], ['💦 Soaked', 'somebody’s grandma has a pump-action and no mercy'], ['“What class are you?”', 'you point at the banner. They cheer louder'], ['Free popsicle', 'a stranger puts it straight in your hand'], ['💦 Crossfire!', 'both sidewalks open up at once'], ['“Keep going, Katahdin’s that way!”', 'he is pointing at the pizza place'], ['High fives', 'forty of them, all sticky'], ['💦 Ambush', 'they were hiding behind the mailbox']];
const TALENTS = [['🎵 Sing about blisters', 'Four verses. The chorus is just the word “moleskin.” The crowd sings it back.'], ['🦉 Barred owl calls', 'Who cooks for you? Every dog in town answers.'], ['🎒 Speed-pack a backpack', 'Forty-one seconds, tent and all. One sock left over. Nobody mentions it.'], ['🌀 Hypnotize a volunteer', 'He forgets his own trail name, then introduces himself as “Trekking Pole.” The place comes apart.'], ['📜 Recite a logbook poem', 'It rhymes “Katahdin” with “I’m so bad in.” Somehow, people are crying.'], ['🕺 Hiker hobble dance-off', 'Stiff knees, sore feet, flawless timing. It turns out everyone knows the steps.']];
const FOODS = [['🍖 BBQ plate', 14, 'chili', 1300, 'Brisket, beans and cornbread. You do not remember chewing.'], ['🌮 Three tacos', 11, 'burger', 900, 'Three tacos, then a fourth the cook “accidentally” made.'], ['🍩 Funnel cake', 8, 'donuts', 900, 'Powdered sugar in the beard until Tuesday.'], ['🍋 Fresh lemonade', 5, 'soda', 250, 'Cold, sour, perfect.'], ['🍔 The Hungry Hiker burger', 13, 'burger', 1500, 'Two patties, an egg, and a napkin that never stood a chance.']];
const PRIZES = [['a pair of wool socks', (s) => U.rest(s, 20)], ['a box of energy bars', (s) => { s.food = Math.max(s.food, Math.min(U.foodCap(s), s.food + 1.5)); }], ['a $40 gift card', (s) => { s.cash = (s.cash || 0) + 40; }], ['a blister kit', (s) => { s.kits = Math.min(6, s.kits + 3); }], ['a bandana with the whole trail printed on it', () => {}], ['a foam sit pad, slightly chewed', (s) => { s.energy = 100; }]];
const FIRE_TALK = ['A hiker from the class of ’98 passes around a photo of an external-frame pack taller than she is. “That’s me under there.”', 'Somebody is reading the worst logbook entries of the year out loud. Yours is in the top ten.', 'A man who finished last fall says the hard part was not the miles. It was the first week home, in a quiet kitchen.', 'Two people who shared a shelter in a thunderstorm three years ago just found each other by the fire. Nobody else gets a word in.', 'A trail angel asks everybody what they need. The answer, every time, is “nothing.” She hands out sandwiches anyway.', 'An old-timer says the mice at that one shelter are descended from the mice he knew in 1983.'];

export function makeFestival(X) {
  const { G, S, ask, done, note, calm, MI, dateRaw, esc, hiker, snapshot } = X;
  const mile = () => S().s / MI;
  function natural() { const d = dateRaw(), k = Math.round((d - thirdSaturday(d.getUTCFullYear())) / 864e5) + 2; return k >= 0 && k <= 3 ? k : -1; }
  function info() { const f = S().fest; if (f) return { day: f.day, visit: true }; if (!inDamascus(mile())) return null; const k = natural(); return k < 0 ? null : { day: k, visit: false }; }
  const here = () => !!info() && inDamascus(mile());
  const date = () => { const f = S().fest; if (!f) return dateRaw(); return new Date(thirdSaturday(dateRaw().getUTCFullYear()) + (f.day - 2) * 864e5); };
  const stat = () => (S().fst ||= { parades: 0, soaked: 0, talent: 0, nights: 0, raffle: -1, visits: 0 });
  const usd = (n) => (calm() ? 'free' : '$' + n), pay = (n) => { const st = S(); if (calm() || !n) return true; if ((st.cash || 0) < n) return false; st.cash -= n; return true; };
  const L = () => town.live, clock = () => { const h = Math.floor(S().hour), m = Math.floor((S().hour % 1) * 60); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
  let timer = null, seen = false, moving = false; const stopTimer = () => { clearInterval(timer); timer = null; };

  // stand at a place, with the camera on it
  function go(k) { const st = S(); if (!L()) return; if (MILE[k]) st.s = MILE[k] * MI; L().place(k); G.townScene(L()); }
  function out(msg) { stopTimer(); G.townScene(null); done(msg); }

  /* getting there */
  async function visit(day = 2, hour = 12.7, title = false) {
    if (moving) return; moving = true; G.setWalking(false); const st = S();
    if (!st.fest) { const { journal, logs, ...rest } = st; st.fest = { day, visit: true, back: JSON.stringify(rest) }; if (title) st.fest.title = 1; stat().visits++; }
    st.fest.day = day; st.hour = hour; st.energy = 100; st.wet = 0;
    G.busy('Rolling into Damascus for Trail Days…'); await new Promise((r) => setTimeout(r, 60));
    G.jumpTo(MILE.hub); L()?.tickNow(performance.now() / 1000); await new Promise((r) => setTimeout(r, 30)); await L()?.clothes?.(); L()?.finish(); G.busy(null); moving = false;
    seen = true; note('Went to Trail Days in Damascus.'); go('hub'); menu('You climb out of the van on Laurel Avenue. The whole street smells like barbecue and hikers.');
  }
  function goHome(msg) {
    const st = S(), f = st.fest; stopTimer(); if (!f) return out(msg); if (moving) return; moving = true;
    const back = JSON.parse(f.back), keep = { journal: st.journal, logs: st.logs, fst: st.fst,  tag: st.tag, met: st.met };
    G.townScene(null); G.busy('Catching a ride back to the trail…');
    setTimeout(() => { for (const k of Object.keys(st)) delete st[k]; Object.assign(st, back, keep); delete st.fest; if (f.title) { G.save(); location.reload(); return; } G.jumpTo(st.s / MI); G.busy(null); moving = false; done(msg || ['Back on the trail', 'right where you left it']); }, 60);
  }
  function night() {                                    // sleep over: on to the next day of the festival
    const st = S(); st.nights++; st.energy = 100; U.rest(st, 30); st.day++; st.wet = 0; stat().nights++;
    if (st.fest) st.fest.day++; else st.zeros = (st.zeros || 0) + 1; st.hour = 8; return !info() || (st.fest && st.fest.day > 3);
  }

  /* the festival board */
  function menu(msg) {
    stopTimer(); const st = S(), f = info(); if (!f) return out(); if (f.day > 3) return goHome(['Trail Days is over', 'hugs in the parking lot, and one last lemonade']);
    const d = f.day, p = L()?.parade, sat = d === 2, h = st.hour, before = sat && h < 14 && !p?.on;
    const pl = p?.on ? ['🎉 The parade is on! Jump in', join] : sat && !p?.done ? [before ? '🎉 March in the hiker parade (2 PM)' : '🎉 March in the hiker parade', join] : d < 2 ? ['⏩ Stay until Saturday’s hiker parade', () => { while (info()?.day < 2) night(); st.hour = 13.4; go('hub'); menu('Two days of ice cream and old friends later, it is Saturday. People are lining the curb.'); }] : ['🎉 March in the parade again', join];
    ask('🎪 Trail Days', `<p><b>${DAYS[d]}, ${clock()}</b> · Damascus, Virginia${calm() ? '' : ` · 💵 $${Math.round(st.cash || 0)}`}</p>${msg ? `<p class="good">${msg}</p>` : `<p>${before ? 'Hikers are lining up by Sundog Outfitter. The parade steps off at 2.' : p?.on ? 'Drums, banners and a lot of water, coming down Laurel Avenue.' : 'Thousands of hikers, one small town.'}</p>`}`, [
      pl, ['🔫 Watch from the curb with a super soaker', watch], ['🎸 Town Park stage', () => stage()], ['🏕️ Tent City', () => tents()], ['🎒 Gear vendors', () => vendors()], ['🥞 Wrong Way’s pancakes', () => pancakes()], ['🌮 Food trucks', () => food()], ['🤝 Find your trail friends', friends], ['🚶 Wander on your own', () => { L()?.place('hub'); out(['Explore Damascus', 'hold ◀ ▶ to steer anywhere: the street, the park, Tent City. Tap 🎪 for the festival']); G.setWalking(false); }],
      ['🏘️ Shops, hostels and diner', () => { stopTimer(); G.townScene(null); X.shops(); }], [f.visit ? '👋 Head back to the trail' : '🥾 Hike on', () => (f.visit ? goHome() : out(['Back on the white blazes', 'they run right down the brick sidewalk']))]
    ]);
  }
  function ready() { const st = S(), l = L(); if (!l) return false; const f = info(); if (f.day !== 2) { if (st.fest) st.fest.day = 2; else { const { journal, logs, ...rest } = st; st.fest = { day: 2, visit: true, back: JSON.stringify(rest) }; } } if (!l.parade.on) { l.parade.done = false; st.hour = 14; } return true; }
  function join() {
    if (!ready()) return; const l = L(), st = S(), path = l.join(); st.s = 470.72 * MI; let end = false, fired = 0;
    const finish = () => { if (end) return; end = true; stopTimer(); const s = stat(); s.parades++; s.soaked++; st.wet = 1; st.energy = Math.min(100, st.energy + 20); note(`Marched in the Trail Days hiker parade down Laurel Avenue. Soaked to the socks.`); go('stage'); menu('The parade spills into the Town Park. You are drenched, sunburned and grinning, and so is everybody else.'); };
    G.townWalk(path, finish, { v: l.parade.v, ground: true });
    ask('🎉 You are in the parade', '<p id="fs_l">You fall in behind the class banner. Every curb on Laurel Avenue is packed, and most of them are armed.</p>', [
      ['💦 Squirt back', () => { fired++; const c = G.walker(); if (c) { const s = Math.random() < 0.5 ? 1 : -1, rx = Math.cos(c.yaw) * s, rz = -Math.sin(c.yaw) * s; l.squirt(c.x + rx * 0.4, c.y + 1.4, c.z + rz * 0.4, c.x + rx * 6.5, c.y + 1.3, c.z + rz * 6.5, 30, 0.9); } const el = document.getElementById('fs_l'); if (el) el.textContent = pick(['Got the guy in the lawn chair. He salutes.', 'You hit a tuba. It gurgles.', 'Three kids shriek and reload.', 'A clean shot over the mailbox. The curb goes wild.', 'You are out of water. A stranger tops you up.']); }],
      ...(Gear.canShoot(st) ? [['📷 Photo', () => snapshot('Marching in the Trail Days parade')]] : []), ['⏩ Skip to the park', () => { G.townWalk(null); finish(); }]
    ]);
    timer = setInterval(() => { const [a, b] = pick(ROAD_LINES); G.toast(a, b, 4.5); st.wet = Math.min(1, (st.wet || 0) + 0.15); }, 6500);
  }
  function watch() {
    if (!ready()) return; const l = L(), s = stat(); let hits = 0; const pd = l.parade; if (!pd.on || pd.head - pd.len > 545) { pd.on = false; l.start(500); } else pd.head = Math.max(pd.head, 500); go('curb');
    ask('🔫 The curb on Laurel Avenue', '<p id="fs_l">Somebody hands you a loaded super soaker. No water balloons, and leave the fire truck alone. Everyone else is fair game.</p>', [
      ['💦 Squirt!', () => { const hit = L()?.splash(); const el = document.getElementById('fs_l'); if (hit) { hits++; s.soaked++; } if (el) el.innerHTML = hit ? `<b>${hits} hiker${hits > 1 ? 's' : ''} soaked.</b> ${pick(['They cheer.', 'Direct hit on the pack cover.', 'He thanks you. It is hot out.', 'She turns around and shows you her own soaker.', 'Right in the beard.', 'A perfect arc.'])}` : 'You soak an empty bit of road. Practice shot.'; }],
      ...(Gear.canShoot(S()) ? [['📷 Photo', () => snapshot('The hiker parade on Laurel Avenue')]] : []), ['⬅️ Back', () => { if (hits) note(`Soaked ${hits} hikers from the curb at the Trail Days parade.`); go('hub'); menu(hits ? `${hits} hikers soaked. A good day’s work.` : ''); }]
    ]);
  }
  function stage(msg) {
    const st = S(), open = st.hour >= 12.5 && st.hour < 22; go('stage');
    ask('🎸 Town Park stage', `${msg ? `<p class="good">${msg}</p>` : `<p>${open ? 'A string band is halfway through something fast. Half the lawn is dancing in camp shoes.' : 'The stage is quiet. Music starts at 12:30.'}</p>`}`, [
      ...(open ? [['🕺 Dance on the lawn', () => { G.passTime(0.6); st.energy = Math.min(100, st.energy + 8); stage(pick(['You do the hiker hobble until somebody’s dad joins in. He is better at it.', 'Three songs. Your knees file a complaint and withdraw it.', 'A stranger spins you around twice and vanishes into the crowd. Perfect.'])); }], ['🎤 Enter the hiker talent show', talent]] : [['⏩ Wait for the music', () => { st.hour = 12.6; stage(); }]]),
      ...(Gear.canShoot(st) ? [['📷 Photo', () => snapshot('The Town Park stage at Trail Days')]] : []), ['⬅️ Back', () => menu()]
    ]);
  }
  function talent() { go('talent'); ask('🎤 Hiker talent show', '<p>The host squints at your trail name, gives up and just points at you. A few hundred faces look up. What have you got?</p>', [...TALENTS.map(([n, line]) => [n, () => {
    const st = S(), sc = [0, 0, 0].map(() => 6 + Math.floor(Math.random() * 5)), sum = sc[0] + sc[1] + sc[2], best = Math.max(stat().talent, sum); G.passTime(0.4); const rec = sum > stat().talent; stat().talent = best; if (sum >= 27) st.cash = (st.cash || 0) + (calm() ? 0 : 50); note(`Entered the Trail Days talent show (${n.slice(2).trim()}): ${sum} out of 30.`);
    stage(`${line} The judges hold up <b>${sc.join(', ')}</b>: ${sum} out of 30. ${sum >= 27 ? `First place!${calm() ? '' : ' You win $50 and a trophy made of a boot.'}` : sum >= 23 ? 'Third place, and a standing ovation from the front row.' : 'No prize, but people will yell it at you for the next thousand miles.'}${rec && sum < 30 ? '' : ''}`); }]), ['⬅️ Lose your nerve', () => stage()]]); }
  function tents(msg) {
    const st = S(), d = info().day, dark = st.hour >= 20.2 || st.hour < 5; go('fire');
    ask('🏕️ Tent City', `${msg ? `<p class="good">${msg}</p>` : `<p>${dark ? 'The bonfire is up, the drums are going and nobody can agree on the beat. It is wonderful.' : 'A whole field of tents, clotheslines and camp chairs. The fire is lit at dark.'}</p>`}`, [
      ...(dark ? [['🥁 Join the drum circle', () => { G.passTime(0.7); st.energy = Math.min(100, st.energy + 6); tents(pick(['Someone hands you a bucket and a spoon. You are, briefly, a percussionist.', 'You find the beat. You lose the beat. A woman in a tutu finds it for you.', 'An hour goes by in what feels like one song. It may have been one song.'])); }], ['🔥 Sit and listen to the stories', () => { G.passTime(0.6); tents(pick(FIRE_TALK)); }], ['🌀 Watch Hypno work the crowd', () => { G.passTime(0.4); tents(pick(['Hypno snaps his fingers and a six-foot-five hiker named Tiny is certain he is a white blaze. He stands very still and very proud.', 'Hypno counts down from five. The volunteer hugs his own backpack and calls it Mom.', 'Hypno asks a hiker her trail name. She has never heard of it. The fire circle loses its mind.'])); }]] : [['⏩ Wait for dark and the bonfire', () => { st.hour = 21; tents('The sun drops behind the ridge and the first drum starts up.'); }]]),
      [`😴 Pitch your tent for the night (${d === 3 ? 'free' : `${usd(WRIST[d])} wristband`})`, () => { if (!pay(WRIST[d])) return tents('Not enough cash for the wristband.'); const over = night(); if (over) return goHomeOrOut(); tents(`You sleep like a rock through a banjo, two snorers and a 3 AM kazoo. It is ${DAYS[info().day]} morning.`); }],
      ...(Gear.canShoot(st) ? [['📷 Photo', () => snapshot('Tent City at Trail Days')]] : []), ['⬅️ Back', () => menu()]
    ]);
  }
  const goHomeOrOut = () => { const m = ['Trail Days is over', 'the field empties out, one hug at a time']; return S().fest ? goHome(m) : out(m); };
  function vendors(msg, k = 'vendors') {
    const st = S(), s = stat(), d = info().day; go(k);
    ask('🎒 Gear vendors', `${msg ? `<p class="good">${msg}</p>` : '<p>Rows of canopies: packs, quilts, mugs, beard balm, and the people who actually make the gear, fixing it for free.</p>'}`, [
      ...(s.raffle === d ? [] : [['🎟️ Gear raffle (one ticket a day)', () => { s.raffle = d; const [n, fx] = pick(PRIZES); fx(st); note(`Won ${n} in the Trail Days raffle.`); vendors(`They call your number twice before you believe it. You win <b>${n}</b>.`); }]]),
      ['🧵 Free gear repair', () => { G.passTime(0.5); U.rest(st, 18); st.shoeMi = Math.max(0, (st.shoeMi || 0) - 60); vendors('A rep restitches your hip belt, reglues a shoe and hands you fresh insoles. “Three hundred miles on that? Respect.”', 'repair'); }],
      ...(X.tag ? X.tag(() => vendors()) : []),
      ['🚿 Free shower and foot care', () => { G.passTime(0.6); st.blisters = Math.max(0, st.blisters - 35); st.smell = 0; vendors('Church volunteers run a shower tent and a foot clinic. You come out pink, clean and slightly emotional.', 'repair'); }],
      ['🍫 Free samples', () => { st.food = Math.max(st.food, Math.min(U.foodCap(st), st.food + 0.4)); st.energy = Math.min(100, st.energy + 5); G.passTime(0.2); vendors('You visit the trail-mix table four times wearing three different hats.'); }], ['⬅️ Back', () => menu()]
    ]);
  }
  function food(msg) { const st = S(); go('food'); ask('🌮 Food trucks', `${msg ? `<p class="good">${msg}</p>` : '<p>Five trucks, five lines, one very hungry hiker.</p>'}${calm() ? '' : `<p>💵 $${Math.round(st.cash || 0)}</p>`}`, [...FOODS.map(([n, c, gut, kcal, line]) => [`${n} (${usd(c)})`, () => { if (!pay(c)) return food('Not enough cash for that.'); st.energy = Math.min(100, st.energy + 30); st.meals++; st.bonusKcal = (st.bonusKcal || 0) + kcal; G.passTime(0.3); G.eat(gut); food(line); }]), ['⬅️ Back', () => menu()]]); }
  // Wrong Way at the griddle (src/pancakes.js). Hikers eat free
  const CAKES = ['A stack lands on your plate, golden, crisp at the edges, already soaking up the butter. You stop talking for four minutes.', 'Blueberries this time. Somebody behind you in line sighs out loud.', 'Chocolate chip, straight off the steel. You burn your tongue and do not care.', 'He folds bacon right into the batter. The whole line goes quiet, then claps.', 'Banana and pecan, with real maple syrup. You sit down in the grass. You may live here now.'];
  const FLIPS = [['It sails up, turns over once and lands flat in the middle of the steel. The line cheers.', 1], ['A perfect flip, straight onto your own plate. He tips his cowboy hat.', 1], ['It folds in half in the air and lands like a taco. You eat it anyway.', 0], ['Too much wrist. A dog in the third row of the line has the best morning of its life.', 0], ['It sticks to the roof of the canopy. Everyone looks up. It stays there.', 0]];
  function pancakes(msg) {
    const st = S(), s = stat(), hr = st.hour, open = hr >= 6 && hr < 22; go('pancakes'); s.cakes ||= 0;
    if (!open) return ask('🥞 Wrong Way’s pancakes', '<p>The griddle is cold and the batter bowl is upside down to dry. A cardboard sign says he lights it again at 6.</p>', [['⬅️ Back', () => menu()]]);
    ask('🥞 Wrong Way’s pancakes', `${msg ? `<p class="good">${msg}</p>` : `<p>${s.cakes ? 'Straw cowboy hat, blue shades, spatula. Wrong Way sees you coming and is already pouring.' : `You smell it before you see it. Behind a hot griddle, in a straw cowboy hat, mirrored shades and a loud floral shirt, stands <b>Wrong Way</b>${st.preset === 'wrongway' ? ', who looks so much like you that you both check your shoes' : ''}. The line is long and nobody minds. People plan their year around these.`}</p>`}${s.cakes ? `<p>🥞 Eaten at Trail Days: <b>${s.cakes}</b></p>` : ''}`, [
      [s.cakes ? '🥞 Go back for more' : '🥞 Take a stack of three', () => { s.cakes += 3; st.energy = Math.min(100, st.energy + 30); st.meals++; st.bonusKcal = (st.bonusKcal || 0) + 900; U.fed(st, 0.8); G.passTime(0.4); G.eat('pancakes'); if (s.cakes === 3) note('Ate Wrong Way’s pancakes at Trail Days. The stories are true.'); pancakes(s.cakes >= 12 && s.cakes < 15 ? 'Number twelve. Wrong Way puts down the spatula, shakes your hand and rings a cowbell.' : CAKES[(s.cakes / 3 - 1) % CAKES.length]); }],
      ['🤠 “Do the big one!”', () => { L()?.bigFlip?.(); G.passTime(0.05); pancakes('He winks over the shades and winds up. It goes up almost to the canopy, turns over twice and comes down flat on the steel. The line loses its mind.'); }],
      ['🍳 Flip one yourself', () => { const [line, won] = pick(FLIPS); G.passTime(0.1); st.energy = Math.min(100, st.energy + (won ? 6 : 2)); if (won && !s.flip) { s.flip = 1; note('Flipped a pancake on Wrong Way’s griddle, and it landed.'); } pancakes(line); }],
      ...(calm() ? [] : [['🫙 Put $5 in the tip jar', () => { pancakes(pay(5) ? 'It buys flour for tomorrow. He gives you a nod and an extra pat of butter.' : 'Your pockets are empty. He waves it off: hikers eat free.'); }]]),
      ...(Gear.canShoot(st) ? [['📷 Photo', () => snapshot('Wrong Way making pancakes at Trail Days')]] : []), ['⬅️ Back', () => menu()]
    ]);
  }
  function friends() { go('caboose'); const h = pick(X.hikers); G.passTime(0.5); S().energy = Math.min(100, S().energy + 8); note(`Ran into ${h.name} at Trail Days, by the red caboose.`); ask('🤝 By the red caboose', `<p class="good">A yell, then a hug that lifts you off the ground. It is <b>${esc(h.name)}</b>. ${pick(['You have not seen each other since that awful climb in the rain. You both remember it as fun now.', 'They have new shoes, a worse sunburn and a plan to be on the summit by September.', 'You trade shelter gossip for half an hour. Three people you know got engaged. One of them to each other.', 'They introduce you to eleven people. You remember one name, and it is “Pickles.”'])}</p>`, [['🤝 Find someone else', friends], ...(Gear.canShoot(S()) ? [['📷 Photo by the caboose', () => snapshot(`With ${h.name} at Trail Days`)]] : []), ['⬅️ Back', () => menu()]]); }

  // the town's own menu at the start of a visit to Damascus, and rides from other towns while the festival is on
  function rows(e) {
    if (e.m === 471) return info() ? [['🎪 Trail Days is on! Join the festival', () => { G.enterTown?.(); go('hub'); menu(); }]] : [['🎪 Trail Days: visit the mid-May festival', () => visit()]];
    return natural() >= 0 && !S().fest ? [[`🎪 Catch a ride to Trail Days in Damascus (${usd(20)})`, () => { if (pay(20)) visit(Math.min(2, Math.max(0, natural()))); }]] : [];
  }
  return {
    info, here, date, natural, menu, visit, rows, goHome, stat,
    open() { if (!here()) return; G.setWalking(false); go('hub'); menu(); },
    tick() {                                             // walking up to the festival, and out of it again
      if (moving) return; const f = S().fest; if (f && !inDamascus(mile()) && G.walkingFree()) return goHome(['You hike out of Trail Days', 'back to where you left the trail']);
      if (here()) { if (!seen && G.walkingFree()) { seen = true; G.toast('🎪 Trail Days is on!', 'tap the 🎪 button to join the festival', 7); } } else seen = false;
    }
  };
}
