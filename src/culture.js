// Trail names, the hikers you keep meeting, shelter logbooks, trail magic and trouble spots.
// Everyone here is invented.
const hash = (a, b = 0) => { let h = Math.imul((a * 977) ^ 0x5bd1e995, 2654435761) ^ Math.imul(b * 31 + 7, 40503); h ^= h >>> 15; h = Math.imul(h, 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
export { hash };

export const NAMES = ['Switchback', 'Pinecone', 'Slowpoke', 'Lantern', 'Blister King', 'Kettle', 'Marmot', 'Sunny Side', 'Root Beer', 'Ridgerunner', 'Acorn', 'Two Sticks', 'Fiddlehead', 'Night Owl', 'Gravy', 'Wren'];

export const HIKERS = [
  { id: 'moss', name: 'Moss', coat: 0x4f6b3a, pack: 0x6b4a2a, about: 'a retired science teacher who stops for every salamander',
    lines: ['Look under that log later. Red efts love it after rain.', 'I taught for thirty one years. Nobody warned me how much walking retirement had in it.', 'Slow is fine. The mountain isn\'t going anywhere.'] },
  { id: 'tinman', name: 'Tin Man', coat: 0x3d5470, pack: 0x2f3236, about: 'an engineer who weighs everything, twice',
    lines: ['I cut the handle off my toothbrush. Saved eleven grams. No regrets.', 'Your pack looks heavy. Want me to go through it tonight?', 'Water is two point two pounds a liter. Carry what you need to the next source, not to Maine.'] },
  { id: 'juniper', name: 'Juniper', coat: 0x7a4560, pack: 0x35596b, about: 'a fast hiker who sleeps in and passes everyone by noon',
    lines: ['I\'ll see you at camp. Or I\'ll see your tent in the morning.', 'Town has a diner. I can think of nothing else.', 'White blazes, friend. If it turns blue, turn around.'] },
  { id: 'biscuit', name: 'Biscuit', coat: 0x8a5a2c, pack: 0x55422f, about: 'a cook who carries real garlic',
    lines: ['Tortilla, peanut butter, honey, crushed chips. You\'re welcome.', 'Hang your food tonight. I\'ve seen what a bear does to a good dinner.', 'Trail magic up ahead, I heard. Or I dreamed it.'] }
];
export function hikerLine(h, ctx) {
  const n = ctx.met || 0, extra = [];
  if (ctx.rain > 0.3) extra.push('Everything I own is damp. Including my opinions.');
  if (ctx.blisters > 45) extra.push('You\'re limping. Tape that foot before it gets worse.');
  if (ctx.water < 0.6) extra.push('You\'re nearly dry. Fill up at the next source.');
  if (ctx.season === 'Autumn colour') extra.push('Have you seen these colours? I keep walking into trees.');
  if (ctx.done > 1000 && n > 1) extra.push(`Over a thousand miles, ${ctx.you}. Can you believe our legs?`);
  if (!n) return `Hey! I'm ${h.name}, ${h.about}. ` + (ctx.you === 'friend' ? 'No trail name yet? One will find you.' : `What's your trail name? ${ctx.you}? I like it.`);
  if (extra.length && hash(Math.round(ctx.done * 3), 5) < 0.6) return extra[Math.floor(hash(Math.round(ctx.done), 9) * extra.length)];
  return `${ctx.you}! ` + h.lines[(n - 1) % h.lines.length];
}

const NOTES = ['Mice 1, my granola 0.', 'Water source is running well. Bless it.', 'Rained the whole way. Loved maybe a third of it.', 'Slept nine hours. Personal best.', 'If you find a green glove, it has a friend who misses it.',
  'Sunset from up the hill is worth the extra steps.', 'Day hikers gave me strawberries. I may cry.', 'Knees have filed a formal complaint.', 'Heard an owl all night. It had a lot to say.', 'Left half a fuel canister in the corner. Take it.',
  'Zero day tomorrow. Do not try to stop me.', 'Saw a bear down by the spring. Hang your food.', 'This shelter has the best picnic table in the state. I will not be taking questions.', 'Feet: bad. Views: good. Net: good.'];
const AUTHORS = ['Sassafras', 'Old Boots', 'Hummingbird', 'Dr. Socks', 'Meander', 'Pickles', 'Snail Mail', 'Copperhead', 'Sweet Tea', 'Mountain Goat'];
// the game developer signs every register with a spiral
const HYPNO = ['You are doing better than you think. Keep walking.', 'Look into the spiral... you feel an overwhelming urge to drink some water.', 'Whoever reads this: you have excellent socks.', 'Every mile is a free trance. Breathe out slowly.', 'Warning: this shelter makes you sleep like a log. Side effects include pancakes.', 'Proud of you for being out here. Seriously.', 'When you read this, your pack gets 2 lb lighter. Results may vary.', 'The trail believes in you. So do I.', 'Coded half a game on a Steam Deck up here. Highly recommend.'];
export function logbook(mile) {
  const k = Math.round(mile * 10), out = [];
  for (let i = 0; i < 3; i++) out.push({ n: AUTHORS[Math.floor(hash(k, i + 1) * AUTHORS.length)], t: NOTES[Math.floor(hash(k, i + 11) * NOTES.length)] });
  if (hash(k, 40) < 0.4) { const h = HIKERS[Math.floor(hash(k, 41) * HIKERS.length)]; out.push({ n: h.name, t: h.lines[Math.floor(hash(k, 42) * h.lines.length)] }); }
  const res = out.filter((e, i) => out.findIndex((o) => o.t === e.t) === i);
  res.push({ n: 'Hypno 🌀', t: HYPNO[Math.floor(hash(k, 50) * HYPNO.length)] });
  return res;
}

// encounters are tied to places, so each stretch of trail holds the same surprises on every visit
const rate = { hiker: [6.5, 0.75], magic: [27, 0.7], fork: [22, 0.6], bear: [31, 0.6], moose: [24, 0.6] };
export function encounters(total) {
  const out = [];
  Object.entries(rate).forEach(([kind, [every, chance]], ki) => {
    for (let i = 0; i * every < total; i++) {
      if (hash(i, ki * 101 + 3) > chance) continue;
      const m = +(i * every + every * (0.15 + 0.7 * hash(i, ki * 101 + 4))).toFixed(2);
      if (m < 1 || m > total - 1) continue;
      if (kind === 'moose' && m < 1600) continue;                  // Vermont north
      if (kind === 'bear' && !(m < 480 || (m > 850 && m < 970) || (m > 1290 && m < 1420) || hash(i, 77) < 0.25)) continue;
      out.push({ kind, m, id: `${kind}${i}`, pick: hash(i, ki * 101 + 9) });
    }
  });
  return out.sort((a, b) => a.m - b.m);
}
export const bearCountry = (m) => m < 480 || (m > 850 && m < 970) || (m > 1290 && m < 1420);
