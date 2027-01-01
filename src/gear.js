// Everything that can ride in the pack. Every item is optional; weights (oz) and prices ($) are starting points the hiker can change.
export const ITEMS = [
  // [id, group, name, what it does in the game, variants: [id, name, oz, $]]
  ['backpack', 'Carrying', 'Backpack', '', [['frame', 'Framed pack', 38, 220], ['frameless', 'Frameless pack', 20, 180], ['hauler', 'Big hauler', 78, 260], ['thrift', 'Thrift store pack', 60, 25], ['kakwa', 'Durston Kakwa 55', 31.5, 279], ['exos', 'Osprey Exos 58', 45.4, 285], ['circuit', 'ULA Circuit', 38.5, 300]]],
  ['shelter', 'Sleep', 'Shelter', 'Camp anywhere: tents, tarps and bivies want a level spot, a hammock wants two trees. It is the only one you can use out there. Without one you cowboy camp.', [['tent', 'Trail tent', 30, 300], ['tarp', 'Tarp', 12, 100], ['hammock', 'Hammock', 30, 150], ['budget', 'Budget tent', 68, 50], ['bivy', 'Bivy sack', 16, 150],
    ['xmid1', 'Durston X-Mid 1', 29.4, 269], ['xdome1', 'Durston X-Dome 1+', 36.7, 419], ['xmid2', 'Durston X-Mid 2', 34.4, 319], ['copper', 'Big Agnes Copper Spur UL2', 48, 600],
    ['eno', 'ENO DoubleNest kit', 67, 235], ['blackbird', 'Warbonnet Blackbird kit', 42, 305], ['hennessy', 'Hennessy Ultralite Backpacker', 33.6, 240]]],
  ['bag', 'Sleep', 'Sleeping bag or quilt', 'Without it, cold nights leave you tired.', [['down', 'Down bag', 32, 300], ['quilt', 'Down quilt', 20, 250], ['synth', 'Synthetic bag', 52, 55]]],
  ['pad', 'Sleep', 'Sleeping pad', 'Without it, you wake a bit stiff.', [['air', 'Inflatable pad', 16, 160], ['foam', 'Foam pad', 14, 25]]],
  ['comfort', 'Sleep', 'Sleep comforts', 'You rest better on a short night.', [['plugs', 'Earplugs and eye mask', 0.6, 8], ['pillow', 'Inflatable pillow', 2.5, 40], ['liner', 'Silk bag liner', 4.5, 65]]],
  ['stove', 'Kitchen', 'Stove and fuel', 'Without it you cold soak. A canister or a bottle of alcohol lasts about eleven hot dinners; a wood burner needs dry sticks.', [['gas', 'Gas canister stove', 14, 55], ['jetboil', 'Jetboil Flash', 21, 145], ['rocket', 'MSR PocketRocket 2', 10, 50], ['alcohol', 'Alcohol stove', 6, 15], ['wood', 'Wood burner', 7, 20]]],
  ['pot', 'Kitchen', 'Pot', '', [['ti', 'Small pot', 5, 30], ['big', 'Big pot', 14, 15]]],
  ['spoon', 'Kitchen', 'Spoon', '', [['spoon', 'Long spoon', 1, 5]]],
  ['knife', 'Kitchen', 'Knife', '', [['small', 'Small knife', 2, 20], ['fixed', 'Fixed blade', 7, 50]]],
  ['salts', 'Water', 'Electrolytes', 'Hot miles tire you less.', [['tabs', 'Electrolyte tablets', 2, 9], ['mix', 'Drink mix sticks', 5, 14]]],
  ['filter', 'Water', 'Water treatment', 'Without it, trail water can upset your stomach. A squeeze or pump filter is ruined if it freezes: sleep with it on cold nights.', [['squeeze', 'Squeeze filter', 3, 40], ['drops', 'Chemical drops', 3, 15], ['uv', 'UV pen', 5, 100], ['pump', 'Pump filter', 12, 90]]],
  ['rain', 'Clothes', 'Rain gear', 'Without it, cold rain tires you faster.', [['jacket', 'Rain jacket', 9, 130], ['poncho', 'Poncho', 8, 15], ['bags', 'Trash bag', 2, 1]]],
  ['warm', 'Clothes', 'Warm layer', 'Without it, cold miles tire you faster.', [['puffy', 'Puffy jacket', 11, 200], ['fleece', 'Fleece', 14, 30]]],
  ['hat', 'Clothes', 'Hat and gloves', 'Without them, freezing miles tire you faster.', [['set', 'Hat and gloves', 5, 25]]],
  ['clothes', 'Clothes', 'Spare clothes', '', [['set', 'Spare set', 16, 60], ['socks', 'Just socks', 4, 18]]],
  ['camp', 'Feet', 'Camp shoes', 'With them, your feet recover more overnight.', [['sandal', 'Sandals', 12, 30], ['foam', 'Foam clogs', 10, 15]]],
  ['gaiters', 'Feet', 'Gaiters', 'Keep grit out of your shoes: fewer blisters.', [['trail', 'Trail gaiters', 1.3, 28]]],
  ['poles', 'Feet', 'Trekking poles', 'Without them, steep descents rub your feet more.', [['alu', 'Aluminium poles', 18, 90], ['carbon', 'Carbon poles', 13, 180], ['stick', 'A found stick', 20, 0]]],
  ['lamp', 'Safety', 'Headlamp', 'Recharges by USB. A bigger battery burns longer. With an empty one, or none at all, nights are dark and you walk slowly. Charge it from a power bank or in town.', [['lamp', 'Rechargeable headlamp (1,250 mAh)', 3, 40], ['nu25', 'Nitecore NU25 UL (650 mAh)', 1.6, 37], ['spot', 'Black Diamond Spot 400 (1,500 mAh)', 2.5, 55], ['actik', 'Petzl Actik Core (1,250 mAh)', 3.1, 88]]],
  ['aid', 'Safety', 'First aid kit', 'Weight only. Moleskin is counted separately.', [['kit', 'Small kit', 6, 25]]],
  ['bear', 'Safety', 'Bear protection', 'A canister stops raids. A hang bag lets you hang food.', [['hang', 'Hang bag and cord', 5, 30], ['can', 'Bear canister', 40, 80]]],
  ['bugs', 'Safety', 'Bug protection', 'Fewer ticks, and flies and mosquitoes leave you alone.', [['spray', 'Bug spray', 4, 10], ['net', 'Head net and spray', 5, 18], ['treated', 'Permethrin-treated clothes', 1, 35]]],
  ['beacon', 'Safety', 'Satellite messenger', 'If it goes badly wrong, help comes sooner: a shorter stay in hospital.', [['mini', 'Pocket satellite messenger', 3.5, 350]]],
  ['trowel', 'Safety', 'Trowel and toilet kit', '', [['kit', 'Trowel kit', 4, 15]]],
  ['map', 'Finding your way', 'Map or guidebook', 'A map or phone lets you check at junctions.', [['map', 'Maps and guidebook', 6, 35]]],
  ['phone', 'Finding your way', 'Phone', 'Takes photos and shows the map, for as long as the battery lasts. Cold drains it faster.', [['phone', 'Smartphone', 7, 300]]],
  ['power', 'Finding your way', 'Power bank', 'Charges your phone and headlamp on the trail. 5,000 mAh fills the phone about once, 10,000 twice, 20,000 four times, 26,800 five times. Big ones are heavy and take hours to fill in town.', [['b5', '5,000 mAh', 3.1, 40], ['bank', '10,000 mAh', 8, 30], ['b10ul', '10,000 mAh ultralight', 5, 84], ['b20', '20,000 mAh', 12.2, 37], ['b27', '26,800 mAh', 17.5, 60]]],
  ['camera', 'Extras', 'Camera', 'Takes photos without a phone.', [['compact', 'Compact camera', 10, 350], ['mirrorless', 'Big camera', 30, 900]]],
  ['notebook', 'Extras', 'Notebook and pen', '', [['nb', 'Notebook', 5, 8]]],
  ['uke', 'Extras', 'Ukulele', 'Sit down and play it anywhere: ☰ > Hiker > Ukulele, or the U key.', [['uke', 'Ukulele', 18, 60]]],
  ['luxury', 'Extras', 'Luxury item', '', [['chair', 'Camp chair', 18, 60], ['book', 'Paperback', 9, 10], ['pillow', 'Pillow', 3, 30]]]
].map(([id, group, name, effect, variants]) => ({ id, group, name, effect, variants }));
// What real A.T. thru-hikers carry most (The Trek's 2026 A.T. thru-hiker survey; hammock models from its 2018, 2022 and 2023 surveys, because the newer ones name brands only).
// Weights are the makers' own, ready to use: tents with stakes and sacks, hammocks with straps, bug net and tarp (Blackbird kit: weighed by OutdoorGearLab).
// `as` = the plain kind the rest of the game knows (what the pack is built from, or the kind of camp); `style` = how the camp is drawn; `size` = litres.
// The pictures (assets/gear, made by tools/gearpics) and the 3D models are the game's own plain packs and tents, not copies of the products.
export const PICKS = {
  kakwa: { as: 'frameless', by: '37 hikers in 2026, tied for 1st', note: 'Roll-top with a light frame.', size: 55, color: '#59616a', url: 'https://durstongear.com/products/kakwa-55-backpack' },
  exos: { as: 'frame', by: '37 hikers in 2026, tied for 1st (with the women’s Eja)', note: 'Framed, with an airy mesh back.', size: 58, color: '#34567a', url: 'https://www.rei.com/product/201303/osprey-exos-58-pack-mens' },
  circuit: { as: 'frameless', by: '21 hikers in 2026, 3rd', note: 'Tough roll-top with a light frame.', size: 68, color: '#46603f', url: 'https://www.ula-equipment.com/product/circuit/' },
  xmid1: { as: 'tent', by: '29 hikers in 2026, 1st', note: 'One person. Stands on two trekking poles.', style: { tent: 'ridge', fly: 'on' }, url: 'https://durstongear.com/products/x-mid-1-tent-ultralight-backpacking' },
  xdome1: { as: 'tent', by: '19 hikers in 2026, 2nd', note: 'One person. Stands by itself.', style: { tent: 'dome', fly: 'on' }, url: 'https://durstongear.com/products/x-dome-1-plus-ultralight-backpacking-tent' },
  xmid2: { as: 'tent', by: '18 hikers in 2026, tied for 3rd', note: 'Two people. Stands on two trekking poles.', style: { tent: 'ridge', fly: 'on' }, url: 'https://durstongear.com/products/x-mid-2-tent-ultralight-backpacking' },
  copper: { as: 'tent', by: '18 hikers in 2026, tied for 3rd', note: 'Two people. Stands by itself.', style: { tent: 'palace', fly: 'on' }, url: 'https://www.rei.com/product/245273/big-agnes-copper-spur-ul2-tent' },
  eno: { as: 'hammock', by: 'ENO: a top-two brand in 2026', note: 'With straps, bug net and tarp.', style: { ham: 'net', over: 'diamond' }, url: 'https://eaglesnestoutfittersinc.com/products/onelink-hammock-system' },
  blackbird: { as: 'hammock', by: 'Warbonnet: a top-two brand in 2026', note: 'With straps, bug net and tarp.', style: { ham: 'net', over: 'hex' }, url: 'https://www.warbonnetoutdoors.com/product/blackbird/' },
  hennessy: { as: 'hammock', by: 'Top hammock brand of the 2018 survey', note: 'With straps, bug net and rain fly.', style: { ham: 'net', over: 'diamond' }, url: 'https://hennessyhammock.com/products/ultralite-backpacker-asym-zip' }
};
export const packKind = (v) => (PICKS[v] ? PICKS[v].as : v);
const BY = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
export const BOTTLE = { oz: 1.5, cost: 2 };                    // empty containers, per litre of capacity
export const CAPS = [0.5, 1, 1.5, 2, 3, 4, 5, 6];
// Hiking without a backpack: only what fits in pockets and a hip belt comes along, plus one bottle and a few pounds of food.
export const PACKLESS_OK = new Set(['filter', 'rain', 'warm', 'hat', 'lamp', 'aid', 'map', 'phone', 'power', 'camera', 'notebook', 'uke', 'poles', 'knife', 'spoon', 'trowel', 'bugs', 'beacon', 'gaiters', 'salts', 'comfort']);
export const PACKLESS_WATER = 1, PACKLESS_FOOD = 5;

// a preset is a list of items, each optionally with a variant: "id" or "id:variant"
export const PRESETS = {
  standard: { name: 'Typical', water: 3, list: 'backpack shelter bag pad stove pot spoon knife filter rain warm hat clothes camp poles lamp aid bear trowel map phone power:bank notebook' },
  light: { name: 'Ultralight', water: 2, list: 'backpack:frameless shelter:tarp bag:quilt pad:foam spoon filter rain warm poles lamp phone' },
  budget: { name: 'Shoestring', water: 3, list: 'backpack:thrift shelter:budget bag:synth pad:foam stove:alcohol pot:big spoon filter:drops rain:poncho warm:fleece clothes:socks poles:stick lamp bear map' },
  comfort: { name: 'All the comforts', water: 4, list: 'backpack:hauler shelter bag pad stove pot spoon knife:fixed filter:pump rain warm hat clothes camp poles lamp aid bear:can trowel map phone power:bank camera notebook luxury' },
  kitchensink: { name: 'Kitchen sink', water: 5, list: 'backpack:hauler shelter bag pad stove pot:big spoon knife:fixed filter:pump rain warm hat clothes camp poles lamp aid bear:can trowel map phone power:bank camera:mirrorless notebook luxury:chair',
    custom: [['Cast iron skillet', 96], ['Folding camp table', 64], ['Spare boots', 64], ['Books and board games', 48], ['Tool roll and repair kit', 56], ['Extra tarp and stakes', 40], ['Solar panel and cables', 40], ['Spare water jugs', 40], ['Cooking spices and condiments', 40]] },
  hypno: { name: 'Hypno', water: 3, list: 'backpack shelter bag pad stove pot spoon knife filter rain warm hat clothes camp poles lamp aid bear trowel map phone power:bank notebook',
    custom: [['Swinging pocket watch', 4], ['Steam Deck and charger', 28], ['Phone and mini tripod for filming', 12], ['Solar charger for late-night coding', 16]] },
  nopack: { name: 'No pack', water: 1, list: 'filter:drops rain:bags phone lamp aid' },
  fkt: { name: 'FKT vest', water: 1.5, list: 'backpack:frameless filter:squeeze rain:jacket lamp phone' },
  empty: { name: 'Empty pack', water: 1, list: '' }
};
export function preset(S, key) {
  const p = PRESETS[key] || PRESETS.standard, g = {};
  for (const it of ITEMS) g[it.id] = { on: false, v: it.id === 'power' ? 'bank' : it.variants[0][0] };
  for (const word of p.list.split(' ').filter(Boolean)) { const [id, v] = word.split(':'); g[id] = { on: true, v: v || BY[id].variants[0][0] }; }
  S.custom = [...(S.custom || []).filter((c) => !c.sink), ...(p.custom || []).map(([name, oz]) => ({ name, oz, cost: 0, on: true, sink: true }))];
  S.gear = g; S.waterCap = p.water; S.water = Math.min(S.water, p.water);
}
// hikes saved before gear could be chosen carried one of three fixed packs
export function ensure(S) {
  if (!S.custom) S.custom = [];
  if (!S.gear) preset(S, { light: 'light', heavy: 'comfort' }[S.pack] || 'standard');
  for (const it of ITEMS) S.gear[it.id] ||= { on: false, v: it.id === 'power' ? 'bank' : it.variants[0][0] };          // things that came to the game after this hike began
  if (S.gear.luxury.v === 'uke') { S.gear.uke = { ...S.gear.luxury }; S.gear.luxury = { on: false, v: 'chair' }; }          // the ukulele used to be a kind of luxury item
}
const variant = (id, g) => BY[id].variants.find((v) => v[0] === g.v) || BY[id].variants[0];
export const ozOf = (S, id) => S.gear[id]?.oz ?? variant(id, S.gear[id])[2];
export const classOf = (lb) => (lb < 10 ? 'ultralight' : lb < 20 ? 'lightweight' : lb < 30 ? 'traditional' : 'heavy');      // by base weight, as hikers say it
export const costOf = (S, id) => S.gear[id]?.cost ?? variant(id, S.gear[id])[3];
export const variantName = (S, id) => variant(id, S.gear[id])[1];
export const has = (S, id) => !!S.gear?.[id]?.on;
// What you carry or leave behind always matters in a Real Hike. Only a Peaceful Walk may switch it off.
export const counts = (S) => S.mode !== 'peaceful' || S.gearFx !== false;
export const packless = (S) => counts(S) && !has(S, 'backpack');   // hiking with no pack, and the hiker wants that to matter
export const lacks = (S, id) => counts(S) && !has(S, id);
// Batteries. Everything is counted in percent of one phone charge; about a third of what is printed on a power bank is lost on the way, so 10,000 mAh = two phones.
// h = hours on low, medium and high: low and high follow the makers and testers where they give them for a walking light, the rest is worked out from the battery size.
export const LAMPS = { lamp: { mah: 1250, h: [16, 8, 3] }, nu25: { mah: 650, h: [10, 4.5, 2.7] }, spot: { mah: 1500, h: [24, 9, 4] }, actik: { mah: 1250, h: [14, 8, 2] } };
const BANKS = { b5: 100, bank: 200, b10ul: 200, b20: 400, b27: 536 };
export const lampOf = (S) => LAMPS[S.gear?.lamp?.v] || LAMPS.lamp;
export const lampSize = (S) => lampOf(S).mah / 33.5;
export const bankSize = (S) => (has(S, 'power') ? BANKS[S.gear.power.v] || 200 : 0);
export const charged = (S) => { S.batt = 100; S.lamp = 100; if (has(S, 'power')) S.bank = bankSize(S); };
export const phoneOn = (S) => has(S, 'phone') && (S.mode === 'peaceful' || (S.batt ?? 100) > 0);
export const canShoot = (S) => !counts(S) || phoneOn(S) || has(S, 'camera');
export const canMap = (S) => !counts(S) || phoneOn(S) || has(S, 'map');
// What you sleep in: the shelter on the list, plus any second one you chose to carry (gear.shelter.more = [{ v }]; .home = sent home, can be mailed back).
export const SHELTERS = BY.shelter.variants;
export const kindOf = (v) => PICKS[v]?.as || (v === 'budget' ? 'tent' : v);
export const shelterName = (v) => (SHELTERS.find((x) => x[0] === v) || SHELTERS[0])[1];
// in the middle of a sentence: plain things in small letters, names as they are written; aShelter puts a or an before it
export const shelterWord = (v) => (PICKS[v] ? shelterName(v) : shelterName(v).toLowerCase());
export const aShelter = (v) => `${/^[aeiou]/i.test(shelterWord(v)) ? 'an' : 'a'} ${shelterWord(v)}`;
export function shelters(S) { const g = S.gear?.shelter; return !g?.on || packless(S) ? [] : [g, ...(g.more || []).filter((m) => m.v !== g.v)]; }
export function addShelter(S, v) { const g = S.gear.shelter; if (!g.on) { g.on = true; g.v = v; g.more = []; delete g.oz; delete g.cost; } else if (g.v !== v && !(g.more || []).some((m) => m.v === v)) g.more = [...(g.more || []), { v }]; }
export function dropShelter(S, v) {
  const g = S.gear.shelter, more = (g.more || []).filter((m) => m.v !== v); if (g.v !== v) { g.more = more; return; }
  delete g.oz; delete g.cost; if (more.length) { g.v = more[0].v; g.more = more.slice(1); } else { g.on = false; g.more = []; }
}
export function totals(S) {
  let oz = S.waterCap * BOTTLE.oz, cost = S.waterCap * BOTTLE.cost, n = 0;
  for (const m of shelters(S).slice(1)) { const q = SHELTERS.find((x) => x[0] === m.v) || SHELTERS[0]; oz += q[2]; cost += q[3]; n++; }
  for (const it of ITEMS) if (has(S, it.id) && !(it.id === 'shelter' && packless(S))) { oz += ozOf(S, it.id); cost += costOf(S, it.id); n++; }
  for (const c of S.custom) if (c.on) { oz += c.oz; cost += c.cost; n++; }
  return { lb: oz / 16, cost, n };
}
