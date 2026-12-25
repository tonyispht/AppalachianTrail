// Everything that can ride in the pack. Every item is optional; weights (oz) and prices ($) are starting points the hiker can change.
export const ITEMS = [
  // [id, group, name, what it does in the game, variants: [id, name, oz, $]]
  ['backpack', 'Carrying', 'Backpack', '', [['frame', 'Framed pack', 38, 220], ['frameless', 'Frameless pack', 20, 180], ['hauler', 'Big hauler', 78, 260], ['thrift', 'Thrift store pack', 60, 25]]],
  ['shelter', 'Sleep', 'Shelter', 'Camp anywhere: tents, tarps and bivies want a level spot, a hammock wants two trees. It is the only one you can use out there. Without one you cowboy camp.', [['tent', 'Trail tent', 30, 300], ['tarp', 'Tarp', 12, 100], ['hammock', 'Hammock', 30, 150], ['budget', 'Budget tent', 68, 50], ['bivy', 'Bivy sack', 16, 150]]],
  ['bag', 'Sleep', 'Sleeping bag or quilt', 'Without it, cold nights leave you tired.', [['down', 'Down bag', 32, 300], ['quilt', 'Down quilt', 20, 250], ['synth', 'Synthetic bag', 52, 55]]],
  ['pad', 'Sleep', 'Sleeping pad', 'Without it, you wake a bit stiff.', [['air', 'Inflatable pad', 16, 160], ['foam', 'Foam pad', 14, 25]]],
  ['stove', 'Kitchen', 'Stove and fuel', 'Without it you cold soak. No other effect.', [['gas', 'Gas canister stove', 14, 55], ['alcohol', 'Alcohol stove', 6, 15], ['wood', 'Wood burner', 7, 20]]],
  ['pot', 'Kitchen', 'Pot', '', [['ti', 'Small pot', 5, 30], ['big', 'Big pot', 14, 15]]],
  ['spoon', 'Kitchen', 'Spoon', '', [['spoon', 'Long spoon', 1, 5]]],
  ['knife', 'Kitchen', 'Knife', '', [['small', 'Small knife', 2, 20], ['fixed', 'Fixed blade', 7, 50]]],
  ['filter', 'Water', 'Water treatment', 'Without it, trail water can upset your stomach.', [['squeeze', 'Squeeze filter', 3, 40], ['drops', 'Chemical drops', 3, 15], ['uv', 'UV pen', 5, 100], ['pump', 'Pump filter', 12, 90]]],
  ['rain', 'Clothes', 'Rain gear', 'Without it, cold rain tires you faster.', [['jacket', 'Rain jacket', 9, 130], ['poncho', 'Poncho', 8, 15], ['bags', 'Trash bag', 2, 1]]],
  ['warm', 'Clothes', 'Warm layer', 'Without it, cold miles tire you faster.', [['puffy', 'Puffy jacket', 11, 200], ['fleece', 'Fleece', 14, 30]]],
  ['hat', 'Clothes', 'Hat and gloves', 'Without them, freezing miles tire you faster.', [['set', 'Hat and gloves', 5, 25]]],
  ['clothes', 'Clothes', 'Spare clothes', '', [['set', 'Spare set', 16, 60], ['socks', 'Just socks', 4, 18]]],
  ['camp', 'Feet', 'Camp shoes', 'With them, your feet recover more overnight.', [['sandal', 'Sandals', 12, 30], ['foam', 'Foam clogs', 10, 15]]],
  ['poles', 'Feet', 'Trekking poles', 'Without them, steep descents rub your feet more.', [['alu', 'Aluminium poles', 18, 90], ['carbon', 'Carbon poles', 13, 180], ['stick', 'A found stick', 20, 0]]],
  ['lamp', 'Safety', 'Headlamp', 'Without it, nights are dark.', [['lamp', 'Headlamp', 3, 40]]],
  ['aid', 'Safety', 'First aid kit', 'Weight only. Moleskin is counted separately.', [['kit', 'Small kit', 6, 25]]],
  ['bear', 'Safety', 'Bear protection', 'A canister stops raids. A hang bag lets you hang food.', [['hang', 'Hang bag and cord', 5, 30], ['can', 'Bear canister', 40, 80]]],
  ['trowel', 'Safety', 'Trowel and toilet kit', '', [['kit', 'Trowel kit', 4, 15]]],
  ['map', 'Finding your way', 'Map or guidebook', 'A map or phone lets you check at junctions.', [['map', 'Maps and guidebook', 6, 35]]],
  ['phone', 'Finding your way', 'Phone', 'Takes photos and shows the map.', [['phone', 'Smartphone', 7, 300]]],
  ['power', 'Finding your way', 'Power bank', '', [['bank', 'Power bank', 8, 30]]],
  ['camera', 'Extras', 'Camera', 'Takes photos without a phone.', [['compact', 'Compact camera', 10, 350], ['mirrorless', 'Big camera', 30, 900]]],
  ['notebook', 'Extras', 'Notebook and pen', '', [['nb', 'Notebook', 5, 8]]],
  ['luxury', 'Extras', 'Luxury item', '', [['chair', 'Camp chair', 18, 60], ['book', 'Paperback', 9, 10], ['uke', 'Ukulele', 18, 60], ['pillow', 'Pillow', 3, 30]]]
].map(([id, group, name, effect, variants]) => ({ id, group, name, effect, variants }));
const BY = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
export const BOTTLE = { oz: 1.5, cost: 2 };                    // empty containers, per litre of capacity
export const CAPS = [0.5, 1, 1.5, 2, 3, 4, 5, 6];
// Hiking without a backpack: only what fits in pockets and a hip belt comes along, plus one bottle and a few pounds of food.
export const PACKLESS_OK = new Set(['filter', 'rain', 'warm', 'hat', 'lamp', 'aid', 'map', 'phone', 'power', 'camera', 'notebook', 'poles', 'knife', 'spoon', 'trowel']);
export const PACKLESS_WATER = 1, PACKLESS_FOOD = 5;

// a preset is a list of items, each optionally with a variant: "id" or "id:variant"
export const PRESETS = {
  standard: { name: 'Typical', water: 3, list: 'backpack shelter bag pad stove pot spoon knife filter rain warm hat clothes camp poles lamp aid bear trowel map phone power notebook' },
  light: { name: 'Ultralight', water: 2, list: 'backpack:frameless shelter:tarp bag:quilt pad:foam spoon filter rain warm poles lamp phone' },
  budget: { name: 'Shoestring', water: 3, list: 'backpack:thrift shelter:budget bag:synth pad:foam stove:alcohol pot:big spoon filter:drops rain:poncho warm:fleece clothes:socks poles:stick lamp bear map' },
  comfort: { name: 'All the comforts', water: 4, list: 'backpack:hauler shelter bag pad stove pot spoon knife:fixed filter:pump rain warm hat clothes camp poles lamp aid bear:can trowel map phone power camera notebook luxury' },
  kitchensink: { name: 'Kitchen sink', water: 5, list: 'backpack:hauler shelter bag pad stove pot:big spoon knife:fixed filter:pump rain warm hat clothes camp poles lamp aid bear:can trowel map phone power camera:mirrorless notebook luxury:chair',
    custom: [['Cast iron skillet', 96], ['Folding camp table', 64], ['Spare boots', 64], ['Books and board games', 48], ['Tool roll and repair kit', 56], ['Extra tarp and stakes', 40], ['Solar panel and cables', 40], ['Spare water jugs', 40], ['Cooking spices and condiments', 40]] },
  hypno: { name: 'Hypno', water: 3, list: 'backpack shelter bag pad stove pot spoon knife filter rain warm hat clothes camp poles lamp aid bear trowel map phone power notebook',
    custom: [['Swinging pocket watch', 4], ['Steam Deck and charger', 28], ['Phone and mini tripod for filming', 12], ['Solar charger for late-night coding', 16]] },
  nopack: { name: 'No pack', water: 1, list: 'filter:drops rain:bags phone lamp aid' },
  fkt: { name: 'FKT vest', water: 1.5, list: 'backpack:frameless filter:squeeze rain:jacket lamp phone' },
  empty: { name: 'Empty pack', water: 1, list: '' }
};
export function preset(S, key) {
  const p = PRESETS[key] || PRESETS.standard, g = {};
  for (const it of ITEMS) g[it.id] = { on: false, v: it.variants[0][0] };
  for (const word of p.list.split(' ').filter(Boolean)) { const [id, v] = word.split(':'); g[id] = { on: true, v: v || BY[id].variants[0][0] }; }
  S.custom = [...(S.custom || []).filter((c) => !c.sink), ...(p.custom || []).map(([name, oz]) => ({ name, oz, cost: 0, on: true, sink: true }))];
  S.gear = g; S.waterCap = p.water; S.water = Math.min(S.water, p.water);
}
// hikes saved before gear could be chosen carried one of three fixed packs
export function ensure(S) {
  if (!S.custom) S.custom = [];
  if (!S.gear) preset(S, { light: 'light', heavy: 'comfort' }[S.pack] || 'standard');
}
const variant = (id, g) => BY[id].variants.find((v) => v[0] === g.v) || BY[id].variants[0];
export const ozOf = (S, id) => S.gear[id]?.oz ?? variant(id, S.gear[id])[2];
export const costOf = (S, id) => S.gear[id]?.cost ?? variant(id, S.gear[id])[3];
export const variantName = (S, id) => variant(id, S.gear[id])[1];
export const has = (S, id) => !!S.gear?.[id]?.on;
// What you carry or leave behind always matters in a Real Hike. Only a Peaceful Walk may switch it off.
export const counts = (S) => S.mode !== 'peaceful' || S.gearFx !== false;
export const packless = (S) => counts(S) && !has(S, 'backpack');   // hiking with no pack, and the hiker wants that to matter
export const lacks = (S, id) => counts(S) && !has(S, id);
export const canShoot = (S) => !counts(S) || has(S, 'phone') || has(S, 'camera');
export const canMap = (S) => !counts(S) || has(S, 'phone') || has(S, 'map');
// What you sleep in: the shelter on the list, plus any second one you chose to carry (gear.shelter.more = [{ v }]; .home = sent home, can be mailed back).
export const SHELTERS = BY.shelter.variants;
export const kindOf = (v) => (v === 'budget' ? 'tent' : v);
export const shelterName = (v) => (SHELTERS.find((x) => x[0] === v) || SHELTERS[0])[1];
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
