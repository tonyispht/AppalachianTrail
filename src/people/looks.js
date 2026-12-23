// Ready-made hikers, the palette the creator offers, and random hikers for the trail.
import { seeded } from './noise.js';
import { PATTERNS as PAT } from './patterns.js';

export const SKIN = ['#f3cfb8', '#e9b796', '#d9a07c', '#c68a64', '#a96f4c', '#8a5638', '#6b3f28', '#4c2b1c'];
export const EYES = { Brown: '#5b3b22', 'Dark brown': '#3a2516', Hazel: '#7a6a3a', Green: '#4f7a4a', Blue: '#4a7aa8', Grey: '#7d8a90', Amber: '#9a6a2a' };
export const HAIR = { Black: '#1d1a18', 'Dark brown': '#3a2a1e', Brown: '#6a4a30', Auburn: '#7a3a22', Blonde: '#c8a46a', 'Light blonde': '#e0c896', Red: '#a0461e', Grey: '#9a9894', White: '#e8e6e0' };
export const VIVID = ['#e63946', '#ff6f91', '#ff9f1c', '#ffd23f', '#7bd389', '#06d6a0', '#00b4d8', '#3a86ff', '#7b2cbf', '#d00070', '#9bf6ff', '#f8f9fa'];
export const CLOTH = ['#b8572e', '#d0782e', '#c9a227', '#6f7f3a', '#3f5a45', '#2f7f86', '#2a62b8', '#2b3a52', '#4f6577', '#5a5f66', '#2f3133', '#7a4560', '#8a2f2f', '#8a7d5a', '#55583f', '#a8b0a8', '#d9d9d2', '#e8e6df', ...VIVID];
// styles that were removed, and what a saved hiker wearing one gets instead
export const OLD_HAIR = { sweep: 'short', hightail: 'ponytail', lowtail: 'ponytail', mane: 'waves' };
export const HAIR_STYLES = { bald: 'Shaved', buzz: 'Buzz cut', short: 'Short', medium: 'Shoulder length', long: 'Long', ponytail: 'Ponytail', braids: 'Braids', bob: 'Bob', pigtails: 'Pigtails', dreads: 'Dreadlocks', topknot: 'Top knot', afro: 'Afro', curly: 'Curly', slick: 'Slicked back', mohawk: 'Mohawk', waves: 'Long wavy', shag: 'Layered shag', spiky: 'Spiky', bun: 'Bun' };
export const BEARDS = { none: 'Clean shaven', stubble: 'Stubble', short: 'Short beard', full: 'Full beard', mustache: 'Mustache', long: 'Long beard (to the chest)', wizard: 'Wizard beard (to the belly)' };
export const TOPS = { shell: 'Rain shell', fleece: 'Fleece', hoody: 'Sun hoody', buttonup: 'Sun shirt', longsleeve: 'Long sleeve', tee: 'T-shirt', crop: 'Short tee', tank: 'Tank top' };
export const BOTTOMS = { pants: 'Hiking pants', cargo: 'Cargo pants', convertible: 'Zip-off pants', capri: 'Capris', baggy: 'Baggy shorts', kilt: 'Kilt', shorts: 'Shorts', runshorts: 'Running shorts', leggings: 'Leggings' };
export { PATTERNS } from './patterns.js';
export const SOCKS = { crew: 'Crew', ankle: 'Ankle', tab: 'Heel tab', low: 'Low cut', noshow: 'No-show' };
export const SHOES = { boots: 'Hiking boots', runners: 'Trail runners' };
// shape sliders, -1..1 with 0 as the body's own shape: [key, label], grouped as the creator shows them
export const FACE_SLIDERS = {
  'Head': [['headW', 'Head width'], ['headH', 'Head length'], ['headFat', 'Face fullness'], ['forehead', 'Forehead height'], ['temples', 'Temples']],
  'Brows and cheeks': [['browH', 'Brow height'], ['browAngle', 'Brow angle'], ['cheekbones', 'Cheekbones'], ['cheeks', 'Cheeks']],
  'Eyes': [['eyeSize', 'Eye size'], ['eyeSpace', 'Eye spacing'], ['eyeHeight', 'Eye height'], ['eyeTilt', 'Eye tilt'], ['eyeOpen', 'Eye opening'], ['eyeBags', 'Under-eye bags']],
  'Nose': [['noseSize', 'Nose size'], ['noseW', 'Nose width'], ['noseL', 'Nose length'], ['noseOut', 'Nose depth'], ['noseBridge', 'Bridge bump'], ['noseTip', 'Tip up or down'], ['nostrils', 'Nostril flare']],
  'Mouth': [['smile', 'Smile or frown'], ['mouthW', 'Mouth width'], ['mouthH', 'Mouth height'], ['mouthCorner', 'Mouth corners'], ['lipUpper', 'Upper lip'], ['lipLower', 'Lower lip']],
  'Jaw and chin': [['jawW', 'Jaw width'], ['chinW', 'Chin width'], ['chinH', 'Chin length'], ['chinOut', 'Chin forward'], ['chinCleft', 'Chin cleft']],
  'Ears': [['earSize', 'Ear size'], ['earOut', 'Ears stick out'], ['earLobe', 'Ear lobes']]
};
// the last value: adults only
export const BODY_SLIDERS = [['shoulders', 'Shoulder width'], ['vshape', 'V shape', true], ['torsoL', 'Torso length'], ['waist', 'Waist', true], ['hips', 'Hips', true], ['belly', 'Belly', true],
  ['neckW', 'Neck thickness'], ['neckL', 'Neck length'], ['armL', 'Arm length'], ['forearms', 'Forearms'], ['handSize', 'Hand size'], ['legL', 'Leg length'], ['thighs', 'Thighs'], ['calves', 'Calves'], ['footSize', 'Foot size']];
export const SHAPE_KEYS = [...Object.values(FACE_SLIDERS).flat().map((s) => s[0]), ...BODY_SLIDERS.map((s) => s[0])];
export const ADULT_KEYS = BODY_SLIDERS.filter((s) => s[2]).map((s) => s[0]);
export const BROWS = { natural: 'Natural', thin: 'Thin', thick: 'Thick', arched: 'Arched', straight: 'Straight', none: 'None' };
export const SCARS = { none: 'None', brow: 'Through the brow', cheek: 'Cheek', chin: 'Chin' };
export const LIPS = ['#c4706a', '#a8434a', '#b3202c', '#8c3b5e', '#d97a7a', '#6e3b32', '#3a2228'];
export const SHADOWS = ['#7a5a48', '#4a3a5a', '#35596b', '#4f6a3a', '#8a4a4a', '#b08a4a', '#2f3133'];
export const EARRINGS = { none: 'None', studs: 'Studs', hoops: 'Hoops' };
export const FITS = { snug: 'Snug', regular: 'Regular', loose: 'Loose' };
export const HATS = { none: 'No hat', cap: 'Ball cap', beanie: 'Beanie', bucket: 'Bucket hat', outdoor76: 'Outdoor 76 gaiter', headband: 'Headband', cowboy: 'Straw cowboy hat' }
export const GLASSES = { none: 'None', sport: 'Wraparound shades', specs: 'Everyday glasses' };
export const LENS = ['#1f8fe0', '#2f3133', '#7a5a2a', '#c23b3b', '#3fae6a', '#c8c8c0'];

const base = { v: 1, sex: 'm', age: 32, cm: 178, size: 0.45, muscle: 0.5, face: 0, skin: SKIN[2], freckles: 0, eyes: EYES.Brown,
  hair: { style: 'short', len: 0.5, color: HAIR['Dark brown'], grey: 0 }, beard: { style: 'none', len: 0.4 },
  top: { kind: 'shell', color: '#b8572e', accent: '#4f6577' }, bottom: { kind: 'pants', color: '#55583f' }, shoes: { kind: 'boots', color: '#6b4a30', accent: '#3a2c22' },
  socks: '#8a8478', sockKind: 'crew', gaiters: false, hat: { kind: 'cap', color: '#2f3133' }, gloves: false, bandana: null, pack: { color: null, accent: null }, tattoos: [],
  fx: {}, brows: 'natural', browColor: null, lips: null, shadow: null, liner: 0, blush: 0, moles: 0, scar: 'none', earrings: 'none', fit: 'regular' };
export const fktLook = (look) => {                // a trail runner's kit: short shorts, a bright shirt, light shoes, a cap and a small vest
  const l = JSON.parse(JSON.stringify(look || base));
  Object.assign(l, { top: { kind: 'tank', color: '#ff9f1c', accent: '#2f3133', pattern: 'none' }, bottom: { kind: 'runshorts', color: '#1d3557', pattern: 'none' }, shoes: { kind: 'runners', color: '#2f3133', accent: '#e0683a' }, socks: '#e8e6df', hat: { kind: 'cap', color: '#f8f9fa' }, gaiters: false, gloves: false });
  return l;
};
const L = (o) => JSON.parse(JSON.stringify({ ...base, ...o }));

// modelled on the reference sheet: four adults, two older hikers and two kids
export const PRESETS = [
  { name: 'Trail veteran', look: L({ cm: 180, sex: 'm', age: 36, skin: SKIN[2], eyes: EYES.Blue, hair: { style: 'short', len: 0.55, color: HAIR.Brown, grey: 0 }, beard: { style: 'stubble', len: 0.3 }, top: { kind: 'shell', color: '#b8572e', accent: '#4f6577' }, gloves: true, hat: { kind: 'cap', color: '#2f3133' } }) },
  { name: 'Ridge runner', look: L({ cm: 167, sex: 'f', age: 31, skin: SKIN[1], eyes: EYES.Hazel, hair: { style: 'ponytail', len: 0.6, color: HAIR.Brown, grey: 0 }, top: { kind: 'shell', color: '#2f7f86', accent: '#5a5f66' }, bottom: { kind: 'pants', color: '#4f5540' }, gloves: true, hat: { kind: 'cap', color: '#66674f' } }) },
  { name: 'Old timer', look: L({ cm: 176, sex: 'm', age: 71, size: 0.4, skin: SKIN[1], eyes: EYES.Grey, hair: { style: 'short', len: 0.4, color: HAIR.White, grey: 1 }, beard: { style: 'full', len: 0.45 }, top: { kind: 'shell', color: '#3f5a45', accent: '#8a7d5a' }, bottom: { kind: 'pants', color: '#8a7a58' }, hat: { kind: 'cap', color: '#8a8060' }, bandana: '#8a2f2f', gloves: true }) },
  { name: 'Ultralight', look: L({ cm: 178, sex: 'm', age: 29, size: 0.3, skin: SKIN[2], eyes: EYES.Brown, hair: { style: 'medium', len: 0.35, color: HAIR.Brown }, beard: { style: 'short', len: 0.25 }, top: { kind: 'hoody', color: '#a8b0a8' }, bottom: { kind: 'shorts', color: '#2b3a52' }, shoes: { kind: 'runners', color: '#4f6577', accent: '#e0683a' }, socks: '#8a8478', hat: { kind: 'cap', color: '#b5ad98' } }) },
  { name: 'Thru-hiker', look: L({ cm: 165, sex: 'f', age: 27, size: 0.35, skin: SKIN[2], eyes: EYES.Green, hair: { style: 'braids', len: 0.45, color: HAIR.Brown }, top: { kind: 'hoody', color: '#9fb5ae' }, bottom: { kind: 'shorts', color: '#4a4d52' }, shoes: { kind: 'runners', color: '#4f6577', accent: '#e0683a' }, socks: '#9a9488', hat: { kind: 'cap', color: '#4f6f8a' } }) },
  { name: 'Mountain guide', look: L({ cm: 170, sex: 'f', age: 44, size: 0.5, skin: SKIN[3], eyes: EYES['Dark brown'], hair: { style: 'ponytail', len: 0.4, color: HAIR['Dark brown'] }, top: { kind: 'shell', color: '#2f5a3f', accent: '#2b3a52' }, bottom: { kind: 'pants', color: '#3a3c3e' }, gaiters: true, gloves: true, hat: { kind: 'cap', color: '#5a5a4a' } }) },
  { name: 'Expedition', look: L({ cm: 185, sex: 'm', age: 41, size: 0.62, muscle: 0.65, skin: SKIN[3], eyes: EYES.Brown, hair: { style: 'short', len: 0.4, color: HAIR['Dark brown'] }, beard: { style: 'short', len: 0.35 }, top: { kind: 'shell', color: '#7a5a2e', accent: '#2f3133' }, bottom: { kind: 'pants', color: '#3a3c3e' }, gaiters: true, gloves: true, hat: { kind: 'beanie', color: '#4a4a3c' } }) },
  { name: 'FKT runner', look: L({ cm: 176, sex: 'm', age: 30, size: 0.2, muscle: 0.6, skin: SKIN[2], eyes: EYES.Brown, hair: { style: 'short', len: 0.3, color: HAIR['Dark brown'] }, beard: { style: 'stubble', len: 0.2 }, top: { kind: 'tank', color: '#ff9f1c', accent: '#2f3133' }, bottom: { kind: 'runshorts', color: '#1d3557' }, shoes: { kind: 'runners', color: '#2f3133', accent: '#e0683a' }, socks: '#e8e6df', hat: { kind: 'cap', color: '#f8f9fa' } }) },
  { name: 'Tie-dye hoody', look: L({ cm: 172, sex: 'f', age: 25, size: 0.38, skin: SKIN[1], eyes: EYES.Green, hair: { style: 'ponytail', len: 0.6, color: HAIR.Auburn }, top: { kind: 'hoody', color: '#ff6f91', accent: '#3a86ff', pattern: 'tiedye' }, bottom: { kind: 'shorts', color: '#7b2cbf', accent: '#ffd23f', pattern: 'dots' }, shoes: { kind: 'runners', color: '#06d6a0', accent: '#ffd23f' }, hat: { kind: 'bucket', color: '#ff9f1c' } }) },
  { name: 'Long beard', look: L({ cm: 183, sex: 'm', age: 47, size: 0.5, skin: SKIN[1], eyes: EYES.Hazel, hair: { style: 'medium', len: 0.5, color: HAIR.Red, grey: 0.4 }, beard: { style: 'wizard', len: 0.85 }, top: { kind: 'buttonup', color: '#00b4d8', accent: '#f8f9fa', pattern: 'plaid' }, bottom: { kind: 'baggy', color: '#3f5a45', accent: '#ffd23f', pattern: 'camo' }, hat: { kind: 'bucket', color: '#8a7d5a' } }) },
  { name: 'Junior hiker', look: L({ cm: 142, sex: 'm', age: 11, size: 0.45, skin: SKIN[0], eyes: EYES.Blue, hair: { style: 'short', len: 0.6, color: HAIR.Brown }, top: { kind: 'shell', color: '#2a62b8', accent: '#1f3f7a' }, bottom: { kind: 'pants', color: '#b9a27c' }, hat: { kind: 'cap', color: '#2a62b8' } }) },
  { name: 'Trail scout', look: L({ cm: 136, sex: 'f', age: 10, size: 0.45, skin: SKIN[0], eyes: EYES.Hazel, hair: { style: 'braids', len: 0.55, color: HAIR.Brown }, top: { kind: 'shell', color: '#2aa0a8', accent: '#6a4a8a' }, bottom: { kind: 'pants', color: '#b9a27c' }, shoes: { kind: 'boots', color: '#6b4a30', accent: '#7a4a8a' }, hat: { kind: 'cap', color: '#7a4a9a' } }) }
];
export const defaultLook = () => JSON.parse(JSON.stringify(PRESETS[0].look));

// the people you keep meeting have fixed looks
export const NAMED = {
  moss: L({ cm: 175, sex: 'm', age: 66, size: 0.42, skin: SKIN[1], eyes: EYES.Blue, hair: { style: 'short', len: 0.35, color: HAIR.Grey, grey: 0.8 }, beard: { style: 'full', len: 0.35 }, top: { kind: 'fleece', color: '#4f6b3a', accent: '#3f5a45' }, bottom: { kind: 'convertible', color: '#8a7d5a' }, hat: { kind: 'bucket', color: '#a89a70' } }),
  tinman: L({ cm: 180, sex: 'm', age: 38, size: 0.28, skin: SKIN[4], eyes: EYES['Dark brown'], hair: { style: 'buzz', len: 0.2, color: HAIR.Black }, beard: { style: 'stubble' }, top: { kind: 'hoody', color: '#3d5470' }, bottom: { kind: 'shorts', color: '#2f3133' }, shoes: { kind: 'runners', color: '#2f3133', accent: '#c9a227' }, hat: { kind: 'cap', color: '#d9d9d2' } }),
  juniper: L({ cm: 168, sex: 'f', age: 26, size: 0.32, skin: SKIN[5], eyes: EYES['Dark brown'], hair: { style: 'braids', len: 0.7, color: HAIR.Black }, top: { kind: 'tee', color: '#7a4560' }, bottom: { kind: 'leggings', color: '#2f3133' }, shoes: { kind: 'runners', color: '#35596b', accent: '#e0683a' }, hat: { kind: 'none' }, tattoos: [{ at: 'forearmL', design: 'moon' }] }),
  biscuit: L({ cm: 163, sex: 'f', age: 52, size: 0.62, skin: SKIN[2], eyes: EYES.Hazel, hair: { style: 'bun', len: 0.5, color: HAIR.Auburn, grey: 0.25 }, top: { kind: 'fleece', color: '#8a5a2c', accent: '#55422f' }, bottom: { kind: 'pants', color: '#55583f' }, hat: { kind: 'beanie', color: '#8a2f2f' } })
};
export const NAMED_PACKS = {
  moss: { kind: 'frame', liters: 55, pad: 'foam', poles: 'stick', bottles: 2, color: '#6b4a2a', accent: '#3b302a' },
  tinman: { kind: 'frameless', liters: 32, pad: 'foam', poles: 'carbon', bottles: 2, color: '#d9d9d2', accent: '#2f3236' },
  juniper: { kind: 'frameless', liters: 36, pad: null, poles: 'carbon', bottles: 1, color: '#35596b', accent: '#1d2a33' },
  biscuit: { kind: 'frame', liters: 62, pad: 'foam', poles: 'alu', bottles: 2, color: '#55422f', accent: '#2f2a24', uke: true }
};

// a random stranger on the trail
export function randomHiker(seed) {
  const r = seeded(seed * 7919 + 13), pick = (a) => a[Math.floor(r() * a.length)], keys = (o) => Object.keys(o);
  const kid = r() < 0.1, old = !kid && r() < 0.28, sex = r() < 0.5 ? 'f' : 'm';
  const age = kid ? 9 + Math.floor(r() * 7) : old ? 58 + Math.floor(r() * 22) : 19 + Math.floor(r() * 36);
  const light = r() < 0.4 && !kid;
  const hairStyle = sex === 'f' ? pick(['ponytail', 'ponytail', 'braids', 'bun', 'long', 'medium', 'short']) : pick(['short', 'short', 'buzz', 'medium', 'short', 'bald']);
  const top = light ? pick(['hoody', 'tee', 'hoody', 'buttonup', 'longsleeve']) : pick(['shell', 'shell', 'fleece', 'hoody', 'buttonup']);
  const c1 = pick(CLOTH), c2 = pick(CLOTH);
  const look = L({
    sex, age, size: 0.2 + r() * 0.6, cm: Math.round(kid ? 124 + (age - 9) * 6 + r() * 8 : sex === 'm' ? 166 + r() * 24 : 155 + r() * 21), muscle: 0.3 + r() * 0.5, face: Math.floor(r() * 8), skin: pick(SKIN), eyes: pick(Object.values(EYES)), freckles: r() < 0.2 ? r() * 0.6 : 0,
    hair: { style: hairStyle, len: 0.25 + r() * 0.6, color: old ? pick([HAIR.Grey, HAIR.White, HAIR.Grey]) : pick(Object.values(HAIR).slice(0, 7)), grey: old ? 0.7 : 0 },
    beard: { style: sex === 'm' && !kid ? pick(keys(BEARDS)) : 'none', len: 0.2 + r() * 0.75 },
    top: { kind: top, color: c1, accent: r() < 0.5 ? c2 : c1, pattern: r() < 0.3 ? pick(['stripes', 'plaid', 'camo', 'tiedye', 'floral', 'dots', 'geo', 'fade', 'vstripes']) : 'none' }, bottom: { kind: light ? pick(['shorts', 'runshorts', 'leggings', 'baggy']) : pick(['pants', 'pants', 'convertible', 'shorts', 'cargo', 'capri']), color: r() < 0.3 ? pick(VIVID) : pick(['#55583f', '#4f5540', '#3a3c3e', '#2f3133', '#8a7d5a', '#b9a27c', '#2b3a52']), accent: pick(VIVID), pattern: r() < 0.2 ? pick(['stripes', 'plaid', 'camo', 'dots', 'floral', 'geo']) : 'none' },
    shoes: light || r() < 0.4 ? { kind: 'runners', color: pick(CLOTH), accent: pick(['#e0683a', '#c9a227', '#2f7f86', '#d9d9d2']) } : { kind: 'boots', color: pick(['#6b4a30', '#4a3a2c', '#7a5a3a', '#3a3a38']), accent: '#3a2c22' },
    socks: pick(['#8a8478', '#5a5f66', '#9a9488', '#4f6577']), sockKind: light && r() < 0.6 ? ['ankle', 'ankle', 'tab', 'low', 'noshow'][seed % 5] || 'ankle' : 'crew', gaiters: !light && r() < 0.15, gloves: !light && r() < 0.3,
    hat: { kind: pick(['cap', 'cap', 'cap', 'none', 'beanie', 'bucket']), color: pick(CLOTH) }, bandana: r() < 0.15 ? pick(['#8a2f2f', '#2a62b8', '#c9a227']) : null,
    tattoos: !kid && r() < 0.25 ? [{ at: pick(['forearmL', 'forearmR', 'calfL', 'upperR']), design: pick(['mountains', 'compass', 'pine', 'paw', 'wave', 'moon', 'rose', 'feather']) }] : []
  });
  const kind = light ? 'frameless' : r() < 0.12 ? 'hauler' : 'frame';
  const pack = { kind, liters: kind === 'frameless' ? 30 + r() * 12 : kind === 'hauler' ? 70 + r() * 20 : 42 + r() * 20, pad: r() < 0.6 ? 'foam' : null, poles: r() < 0.82 ? pick(['alu', 'carbon', 'alu', 'stick']) : null, bottles: 1 + Math.floor(r() * 2), color: r() < 0.5 ? pick(CLOTH) : null, rope: kind === 'hauler', can: r() < 0.1 };
  if (kid) pack.liters = 28;
  for (const k of ['headW', 'headH', 'jawW', 'chinH', 'noseSize', 'noseW', 'noseL', 'mouthW', 'eyeSpace', 'cheekbones', 'lipLower']) look.fx[k] = Math.round((r() - r()) * 70) / 100;
  return { look, pack };
}


/* ---------- sharing a build: export to a small JSON file, import it back safely ---------- */
const hex = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d);
const num = (v, lo, hi, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const key = (v, T, d) => (typeof v === 'string' && Object.prototype.hasOwnProperty.call(T, v) ? v : d);
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
export const exportBuild = (look, name = 'My hiker') => ({ app: 'AppalachianTrail', kind: 'hiker-build', v: 1, name: String(name).slice(0, 40), look: JSON.parse(JSON.stringify(look)) });
// Takes the text of an exported build (or a bare look), checks every field against the creator's own lists and returns { name, look }.
export function importBuild(text) {
  let j; try { j = JSON.parse(text); } catch { throw new Error('That is not a hiker build file.'); }
  const src = obj(j.look && j.kind === 'hiker-build' ? j.look : j);
  if (!src.top || !src.bottom || !src.hair) throw new Error('That file has no hiker in it.');
  const b = JSON.parse(JSON.stringify(base)), h = obj(src.hair), be = obj(src.beard), t = obj(src.top), bo = obj(src.bottom), sh = obj(src.shoes), ha = obj(src.hat), pk = obj(src.pack);
  const out = {
    ...b, v: 1, sex: src.sex === 'f' ? 'f' : 'm', age: num(src.age, 4, 95, b.age), cm: num(src.cm, 90, 215, b.cm), size: num(src.size, 0, 1, b.size), muscle: num(src.muscle, 0, 1, b.muscle),
    bicep: num(src.bicep, -1, 1, 0), legs: num(src.legs, -1, 1, 0), chest: num(src.chest, -1, 1, 0), butt: num(src.butt, -1, 1, 0),
    face: Math.round(num(src.face, 0, 7, 0)), skin: hex(src.skin, b.skin), freckles: num(src.freckles, 0, 1, 0), eyes: hex(src.eyes, b.eyes),
    hair: { style: key(OLD_HAIR[h.style] || h.style, HAIR_STYLES, 'short'), len: num(h.len, 0, 1, 0.5), color: hex(h.color, '#3a2a1e'), grey: num(h.grey, 0, 1, 0) },
    beard: { style: key(be.style, BEARDS, 'none'), len: num(be.len, 0, 1, 0.4), streak: num(be.streak, 0, 1, 0) },
    top: { kind: key(t.kind, TOPS, 'shell'), color: hex(t.color, '#b8572e'), accent: hex(t.accent, '#4f6577'), pattern: key(t.pattern, PAT, 'none') },
    bottom: { kind: key(bo.kind, BOTTOMS, 'pants'), color: hex(bo.color, '#55583f'), accent: hex(bo.accent, '#f2c94c'), pattern: key(bo.pattern, PAT, 'none') },
    shoes: { kind: key(sh.kind, SHOES, 'boots'), color: hex(sh.color, '#6b4a30'), accent: hex(sh.accent, '#3a2c22') },
    glasses: { style: key(obj(src.glasses).style, GLASSES, 'none'), lens: hex(obj(src.glasses).lens, '#1f8fe0'), frame: hex(obj(src.glasses).frame, '#15161a') },
    socks: hex(src.socks, '#8a8478'), sockKind: key(src.sockKind, SOCKS, 'crew'), gaiters: !!src.gaiters, gloves: !!src.gloves, braless: !!src.braless, hat: { kind: key(ha.kind, HATS, 'none'), color: hex(ha.color, '#2f3133') },
    bandana: hex(src.bandana, null), pack: { color: hex(pk.color, null), accent: hex(pk.accent, null) },
    fx: Object.fromEntries(SHAPE_KEYS.map((k) => [k, num(obj(src.fx)[k], -1, 1, 0)]).filter((e) => e[1])),
    brows: key(src.brows, BROWS, 'natural'), browColor: hex(src.browColor, null), lips: hex(src.lips, null), shadow: hex(src.shadow, null),
    liner: num(src.liner, 0, 1, 0), blush: num(src.blush, 0, 1, 0), moles: num(src.moles, 0, 1, 0), scar: key(src.scar, SCARS, 'none'), earrings: key(src.earrings, EARRINGS, 'none'), fit: key(src.fit, FITS, 'regular'),
    tattoos: (Array.isArray(src.tattoos) ? src.tattoos : []).slice(0, 12).map((x) => { const o = {}; for (const [k, v] of Object.entries(obj(x))) if (['string', 'number', 'boolean'].includes(typeof v)) o[k] = v; return o; })
  };
  if (!Array.isArray(src.tattoos)) out.tattoos = [];
  return { name: typeof j.name === 'string' ? j.name.slice(0, 40) : 'Imported hiker', look: out };
}
