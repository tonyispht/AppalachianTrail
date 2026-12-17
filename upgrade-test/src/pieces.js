// Set-piece stops: the famous hard or special places on the A.T., each with a real decision.
// `X` comes from trailui.js: { S, calm, ask, done, note, G, season, MI }. In a Peaceful Walk nothing costs energy or food.
import * as U from './supplies.js';

export const PIECES = [
  { kind: 'piece', id: 'squeezer', m: 1389.1, name: 'The Lemon Squeezer' },
  { kind: 'piece', id: 'presi', m: 1862.8, name: 'Above treeline in the Presidentials' },
  { kind: 'piece', id: 'mahoosuc', m: 1921.5, name: 'Mahoosuc Notch' },
  { kind: 'piece', id: 'kennebec', m: 2044.9, name: 'The Kennebec River' },
  { kind: 'piece', id: 'hundred', m: 2085.0, name: 'The Hundred Mile Wilderness' }
];

export function atPiece(e, X) {
  const { S, calm, ask, done, note, G } = X, st = S(), hard = !calm();
  const cost = (energy, feet = 0) => { if (!hard) return; st.energy = Math.max(0, st.energy - energy); st.blisters = Math.min(100, st.blisters + feet); };
  const lb = U.weight(st), dogHere = st.dog && !st.dogOut;
  const pet = dogHere ? ' Your companion has to be lifted over the worst of it.' : '';
  const day = (st.hour >= 5 && st.hour < 20);

  if (e.id === 'squeezer') {
    ask('🪨 The Lemon Squeezer', `<p>A crack in the rock barely wider than your shoulders. Hikers with big packs have got stuck here.${lb > 34 ? ` Yours weighs ${lb.toFixed(0)} lb.` : ''}</p>`, [
      ['🎒 Pack off, push it through ahead', () => { G.passTime(0.2); cost(2); note('Pushed my pack through the Lemon Squeezer ahead of me. The right way.'); done(['Through the Squeezer', 'pack off was the way to do it']); }],
      ['🧗 Squeeze through with the pack on', () => {
        if (hard && lb > 34) { G.passTime(0.7); cost(14, 4); note('Got wedged in the Lemon Squeezer with a heavy pack. Took forever.'); done(['Wedged!', `${lb.toFixed(0)} lb is too much for this crack. Lost time, bruised hips`]); }
        else { G.passTime(0.1); note('Squeezed through the Lemon Squeezer with the pack on. A light pack helps.'); done(['Through the Squeezer', 'a light pack makes this easy']); }
      }],
      ['↪️ Take the bypass around the rocks', () => { G.passTime(0.3); cost(3); done(['Bypassed', 'longer, but no squeezing']); }]
    ]);
  } else if (e.id === 'presi') {
    const poor = G.rain() > 0.4 || G.fog() > 0.5 || G.night() > 0.5 || X.season().snow > 0.5 || st.energy < 30;
    if (!poor) {
      ask('⛰️ Above treeline', '<p>Clear and calm. Cairns lead across the ridge for miles, with views in every direction. The weather up here can turn in an hour, so today is a gift.</p>', [
        ['📷 Soak it in (20 min)', () => { G.passTime(0.33); note('Crossed the Presidentials on a clear day. Best views of the whole trail.'); done(['A perfect day up here']); }],
        ['🥾 Keep walking', () => done()]
      ]);
    } else {
      ask('⛈️ Above treeline, bad weather', `<p>${G.fog() > 0.5 ? 'Thick fog, the next cairn is hard to find.' : G.rain() > 0.4 ? 'Wind and cold rain across open rock.' : st.energy < 30 ? 'You are running on empty, and the ridge is miles of open rock.' : 'Dark or snow-covered, with miles of open rock ahead.'} Hikers get hypothermia here in summer.</p>`, [
        ['⏳ Wait below the ridge for a window (3 h)', () => { G.passTime(3); if (hard) st.food = Math.max(0, st.food - 0.4); note('Waited out the weather below the Presidentials. Smart call.'); done(['You waited it out', 'the weather moved on']); }],
        ['🥾 Push on across the ridge', () => {
          if (hard && e.pick < 0.55) { cost(38); st.wet = 1; G.passTime(0.8); note('Pushed across the Presidentials in bad weather. Cold, wet and scared. Never again.'); done(['Cold and soaked', 'you got across, but it was dangerous']); }
          else { cost(hard ? 18 : 0); note('Crossed the Presidentials in rough weather and got away with it.'); done(['You got lucky', 'the worst stayed off the ridge']); }
        }]
      ]);
    }
  } else if (e.id === 'mahoosuc') {
    const slick = (st.wet || 0) > 0.4 || G.rain() > 0.3;
    ask('🪨 Mahoosuc Notch', `<p>One mile of house-sized boulders, caves and ice in the shadows, called the hardest mile on the A.T.${slick ? ' Everything is wet and slick.' : ''}${pet}</p>`, [
      ['🎒 Pack off in the tight spots, go slow (2 h)', () => { G.passTime(2); cost(18, 2); note('Took two hours to do the mile through Mahoosuc Notch, pack off in the tight spots.'); done(['Through the Notch', 'slow and careful']); }],
      ['🧗 Keep the pack on and go steady (1.5 h)', () => {
        G.passTime(1.5);
        if (hard && (slick || st.energy < 40) && e.pick < 0.6) { cost(32, 6); note('Fell between two boulders in Mahoosuc Notch. Bruised and shaken.'); done(['You fall', 'a long drop between boulders. Bruised and shaken']); }
        else { cost(16, 2); note('Did Mahoosuc Notch with the pack on. Hardest mile of the trail.'); done(['Through the Notch', 'the hardest mile, done']); }
      }],
      ['↪️ Take the bypass road (1.5 h)', () => { G.passTime(1.5); cost(8); note('Skipped the Notch on the bypass. No shame.'); done(['Bypass taken', 'longer, but no broken legs']); }]
    ]);
  } else if (e.id === 'kennebec') {
    const open = st.hour >= 9 && st.hour < 14, wait = (9 - st.hour + 24) % 24;
    const wade = () => {
      if (hard && e.pick < 0.45) { cost(30); st.wet = 1; st.food = Math.max(0, st.food - 1.5); G.passTime(0.5); note('Waded the Kennebec. The dam released water and I was swept down. Lost some food. Take the ferry.'); done(['Swept off your feet', 'the current dragged you. You lost 1.5 lb of food']); }
      else { cost(hard ? 12 : 0); st.wet = Math.max(st.wet || 0, 0.8); G.passTime(0.3); note('Forded the Kennebec. Dangerous: the dam can release water any time.'); done(['Across, soaked', 'the river can rise without warning']); }
    };
    ask('🛶 The Kennebec River', `<p>Wide, cold and fast, and the dam upstream can release water at any time. The Maine Trail Club runs a free canoe ferry in season, about 9 am to 2 pm.${open ? ' The ferryman is there now.' : ' It is not running right now.'}</p>`, [
      ...(open ? [['🛶 Cross by canoe ferry (20 min)', () => { G.passTime(0.35); note('Crossed the Kennebec by canoe ferry. Part of the official A.T.'); done(['Across the Kennebec', 'by canoe, as the trail intends']); }]] : [[`⏳ Wait for the ferry (${wait.toFixed(0)} h)`, () => { G.passTime(wait); G.passTime(0.35); note('Waited for the Kennebec ferry and crossed by canoe.'); done(['Across the Kennebec', 'worth the wait']); }]]),
      ['🌊 Wade across (dangerous)', wade]
    ]);
  } else if (e.id === 'hundred') {
    const need = 100 * U.FOOD_PER_MILE, have = st.food, short = have < need;
    ask('🌲 The Hundred Mile Wilderness', `<p>About 100 miles of roots, bogs and fords, with no roads or stores until Abol Bridge. This is the last stop for supplies, and the last chance to turn back.</p>${hard ? `<p>Food you carry: <b>${have.toFixed(1)} lb</b>. A hundred miles at your pace takes about <b>${need.toFixed(0)} lb</b>.${short ? ' You are short: ration, or go back to Monson to resupply.' : ' You have enough.'}</p>` : ''}`, [
      ['🥾 Head in', () => { note('Signed in to the Hundred Mile Wilderness.'); done(['Into the Wilderness', 'the next resupply is Abol Bridge']); }],
      ['📓 Read the register first (5 min)', () => { G.passTime(0.08); note('Read the register at the start of the Hundred Mile Wilderness.'); done(['Entries from hikers ahead of you', 'everyone says the same thing: the roots']); }]
    ]);
  }
}
