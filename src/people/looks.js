// Ready-made hikers, the palette the creator offers, and random hikers for the trail.
import { DIXIE } from '../dixie.js';
import { seeded } from './noise.js';
import BORN from './bornlooks.json';
import { PATTERNS as PAT0 } from './patterns.js';
import { PRINTS } from './borncloth.js';
import { cleanPose, cleanPhys } from './pose.js';
import { ITEMS, known, labels } from './wardrobe.js';
import { TWO, TWO_LEG, MIX } from './dress.js';
import { cleanSkin } from './fineskin.js';
import { cleanSculpt, cleanBody, readCode, fromBornToLive } from './sculpt.js';

export const SKIN = ['#f3cfb8', '#e9b796', '#d9a07c', '#c68a64', '#a96f4c', '#8a5638', '#6b3f28', '#4c2b1c'];
export const SKIN_TONES = ['#f7dfce', SKIN[0], SKIN[1], SKIN[2], SKIN[3], '#b27a55', SKIN[4], SKIN[5], '#794a30', SKIN[6], SKIN[7], '#38200f'];
export const EYES = { Brown: '#5b3b22', 'Dark brown': '#3a2516', Hazel: '#7a6a3a', Green: '#4f7a4a', Blue: '#4a7aa8', Grey: '#7d8a90', Amber: '#9a6a2a', 'Pale blue': '#7fa8c4', 'Dark green': '#3a5a3a', Violet: '#6a5a8a' };
export const HAIR = { Black: '#1d1a18', 'Dark brown': '#3a2a1e', Brown: '#6a4a30', Auburn: '#7a3a22', Blonde: '#c8a46a', 'Light blonde': '#e0c896', Red: '#a0461e', Grey: '#9a9894', White: '#e8e6e0' };
export const VIVID = ['#e63946', '#ff6f91', '#ff9f1c', '#ffd23f', '#7bd389', '#06d6a0', '#00b4d8', '#3a86ff', '#7b2cbf', '#d00070', '#9bf6ff', '#f8f9fa'];
export const CLOTH = ['#b8572e', '#d0782e', '#c9a227', '#6f7f3a', '#3f5a45', '#2f7f86', '#2a62b8', '#2b3a52', '#4f6577', '#5a5f66', '#2f3133', '#7a4560', '#8a2f2f', '#8a7d5a', '#55583f', '#a8b0a8', '#d9d9d2', '#e8e6df', ...VIVID];
const pick = (slot, pre, keep) => Object.fromEntries(Object.entries(labels(slot, pre)).filter(([k]) => !keep || keep(k)));
export const HAIR_STYLES = { bald: 'Shaved', buzz: 'Buzz cut', ...pick('hair', 'h-'), dreads: 'Dreadlocks', mohawk: 'Mohawk' };
export const BEARDS = { none: 'Clean shaven', stubble: 'Stubble', ...pick('beard', 'b-') };
export const TOPS = { ...pick('top', 't-'), none: 'Shirtless' };
export const BOTTOMS = { ...pick('bottom', 'p-'), kilt: 'Kilt' };
export const PIERCINGS = { none: 'None', ...pick('pierce', 'j-') }, NECKS = { none: 'None', ...pick('neck', 'j-') }, WRISTS = { none: 'None', ...pick('wrist', 'j-') }, MASKS = { none: 'None', ...pick('mask', 'j-') }, HIPS = { none: 'None', ...pick('hip', 'j-') };
export const SLEEVES = { full: 'As made', elbow: 'Rolled to the elbow', short: 'Short', none: 'Sleeveless' }, LEGS = { full: 'As made', capri: 'Mid-calf', knee: 'Zipped off at the knee' };
export const METALS = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze', black: 'Black' };
export { TWO, TWO_LEG, MIX } from './dress.js';
const PAT = { ...PAT0, ...PRINTS };
export { PAT as PATTERNS, PRINTS };
export const NAILS = { none: 'Bare', short: 'Short', medium: 'Medium', long: 'Long' }, LASHES = { 1: 'Natural', 2: 'Fine', 3: 'Full', 4: 'Long', s1: 'Fine strands', s5: 'Dramatic', none: 'None' };
export const SOCKS = { crew: 'Crew', ankle: 'Ankle', tab: 'Heel tab', low: 'Low cut', noshow: 'No-show' };
export const SHOES = { boots: 'Hiking boots', runners: 'Trail runners', ...pick('shoes', 's-'), none: 'Barefoot' };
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
export const BROWS = { ...pick('brows', 'e-'), none: 'None' };
export const SCARS = { none: 'None', brow: 'Through the brow', cheek: 'Cheek', chin: 'Chin' };
export const LIPS = ['#c4706a', '#a8434a', '#b3202c', '#8c3b5e', '#d97a7a', '#6e3b32', '#3a2228'];
export const SHADOWS = ['#7a5a48', '#4a3a5a', '#35596b', '#4f6a3a', '#8a4a4a', '#b08a4a', '#2f3133'];
export const EARRINGS = { none: 'None', studs: 'Studs', hoops: 'Hoops', ...pick('ears', 'j-') };
export const FITS = { snug: 'Snug', regular: 'Regular', loose: 'Loose' };
export const HATS = { none: 'No hat', ...pick('hat', 'c-'), outdoor76: 'Outdoor 76 gaiter', headband: 'Headband', cowboy: 'Straw cowboy hat' };
export const GLASSES = { none: 'None', ...pick('glasses', 'g-') };
export const LENS = ['#1f8fe0', '#2f3133', '#7a5a2a', '#c23b3b', '#3fae6a', '#c8c8c0'];

/* ---------- old names and new ---------- */
// what hikers made before the wardrobe wear now
const OLD = {
  top: { shell: 'rain', fleece: 'sweat', hoody: 'hoodie', buttonup: 'work', longsleeve: 'long' },
  bottom: { pants: 'trek', cargo: 'utility', convertible: 'utility', baggy: 'walk', shorts: 'trail', runshorts: 'run', leggings: 'tights' },
  hat: { cap: 'ball', beanie: 'watch', bucket: 'cloche' }, glasses: { sport: 'sporty', specs: 'thick' }, beard: { short: 'trimmed', mustache: 'chevron' },
  brows: { natural: '1', thin: '7', thick: '8', arched: '5', straight: '12' },
  hairM: { short: 'quiff', medium: 'straight', long: 'sideparted', ponytail: 'tail', braids: 'longbraid', bob: 'grunge', pigtails: 'twobraids', topknot: 'lowbun', afro: 'shortafro', curly: 'shortafro', slick: 'combed', waves: 'wild', shag: 'rocker', spiky: 'spikes', bun: 'lowbun', sweep: 'swept', hightail: 'tail', lowtail: 'tail', mane: 'wild' },
  hairF: { short: 'sidefringe', medium: 'lob', long: 'sideparted', ponytail: 'tail', braids: 'twobraids', bob: 'bluntbob', pigtails: 'puffs', topknot: 'lowbun', afro: 'shortafro', curly: 'curlylob', slick: 'combed', waves: 'flowing', shag: 'rocker', spiky: 'spikes', bun: 'lowbun', sweep: 'sidebob', hightail: 'tail', lowtail: 'sidetail', mane: 'wild' }
};
export function modernise(l) {
  const swap = (o, k, T) => { if (o && Object.prototype.hasOwnProperty.call(T, o[k])) { o[k] = T[o[k]]; return true; } return false; };
  const two = ['shell', 'fleece'].includes(l.top?.kind) && l.top.accent && l.top.accent !== l.top.color;
  if (swap(l.top, 'kind', OLD.top) && two && !l.top.two) l.top.two = 'yoke';
  swap(l.bottom, 'kind', OLD.bottom); swap(l.hat, 'kind', OLD.hat); swap(l.glasses, 'style', OLD.glasses); if (l.beard?.style === 'full') { const n = l.beard.len ?? 0.4; Object.assign(l.beard, n < 0.5 ? { style: 'trimmed', len: Math.min(1, n + 0.35) } : { style: 'scruffy', len: Math.max(0, n - 0.3) }); } swap(l.beard, 'style', OLD.beard); swap(l, 'brows', OLD.brows);
  if (l.hair?.style === 'short' && l.sex !== 'f' && (l.hair.len ?? 0.5) < 0.4) l.hair.style = 'crop'; swap(l.hair, 'style', l.sex === 'f' ? OLD.hairF : OLD.hairM);
  return l;
}
// the nearest clothes and hair cut from the body itself, worn while a wardrobe item is still loading or cannot be had
const LIKE_HAIR = { crop: 'short', swept: 'short', sidefringe: 'short', combed: 'slick', quiff: 'short', messy: 'short', spikes: 'spiky', ridges: 'slick', shortafro: 'afro', puffs: 'afro', cornrows: 'buzz', bluntbob: 'bob', bangsbob: 'bob', anglebob: 'bob', sidebob: 'bob', chopbob: 'bob', wavybob: 'bob', lob: 'medium', curlylob: 'medium', grunge: 'medium', flowing: 'waves', longcurls: 'waves', bigcurls: 'waves', wild: 'waves', rocker: 'shag', tail: 'ponytail', sidetail: 'ponytail', lowbun: 'bun', braidbun: 'bun', sidebraid: 'braids', twobraids: 'braids', loosebraid: 'braids', longbraid: 'braids' };
const LIKE_BEARD = { trimmed: 'short', viking: 'long', scruffy: 'full', chin: 'full', walrus: 'mustache', chevron: 'mustache', dali: 'mustache' };
export function classic(l) {
  const like = (pre, k, d) => ITEMS[pre + k]?.like || (known(pre + k) ? d : k), c = { ...l, hair: { ...l.hair }, beard: { ...l.beard }, top: { ...l.top }, bottom: { ...l.bottom }, shoes: { ...l.shoes }, hat: { ...l.hat } };
  c.top.kind = like('t-', l.top?.kind, 'tee'); c.top.color ||= ITEMS['t-' + l.top?.kind]?.tone; c.bottom.kind = like('p-', l.bottom?.kind, 'pants'); c.bottom.color ||= ITEMS['p-' + l.bottom?.kind]?.tone; c.shoes.kind = like('s-', l.shoes?.kind, 'boots'); c.shoes.color ||= ITEMS['s-' + l.shoes?.kind]?.tone;
  c.hat.kind = like('c-', l.hat?.kind, 'cap'); c.hat.color ||= ITEMS['c-' + l.hat?.kind]?.tone; if (known('h-' + l.hair?.style)) c.hair.style = LIKE_HAIR[l.hair.style] || 'long'; if (known('b-' + l.beard?.style)) c.beard.style = LIKE_BEARD[l.beard.style] || l.beard.style;
  if (known('g-' + l.glasses?.style)) c.glasses = { ...l.glasses, style: ['classic', 'aviator', 'roundgold', 'sporty'].includes(l.glasses.style) ? 'sport' : 'specs' };
  if (known('j-' + l.earrings)) c.earrings = l.earrings === 'pearls' ? 'studs' : 'hoops'; if (known('e-' + l.brows)) c.brows = 'natural';
  return c;
}

const base = { v: 1, sex: 'm', age: 32, cm: 178, size: 0.45, muscle: 0.5, face: 0, skin: SKIN[2], freckles: 0, eyes: EYES.Brown,
  hair: { style: 'quiff', len: 0.5, color: HAIR['Dark brown'], grey: 0 }, beard: { style: 'none', len: 0.4 },
  top: { kind: 'rain', color: '#b8572e', accent: '#4f6577' }, bottom: { kind: 'trek', color: '#55583f' }, shoes: { kind: 'boots', color: '#6b4a30', accent: '#3a2c22' },
  socks: '#8a8478', sockKind: 'crew', gaiters: false, hat: { kind: 'ball', color: '#2f3133' }, gloves: false, bandana: null, pack: { color: null, accent: null }, tattoos: [],
  fx: {}, brows: '1', browColor: null, lips: null, shadow: null, liner: 0, blush: 0, moles: 0, scar: 'none', earrings: 'none', fit: 'regular' };
export const fktLook = (look) => {                // a trail runner's kit: short shorts, a bright shirt, light shoes, a cap and a small vest
  const l = JSON.parse(JSON.stringify(look || base));
  Object.assign(l, { top: { kind: 'tank', color: '#ff9f1c', accent: '#2f3133', pattern: 'none' }, bottom: { kind: 'run', color: '#1d3557', pattern: 'none' }, shoes: { kind: 'runners', color: '#2f3133', accent: '#e0683a' }, socks: '#e8e6df', hat: { kind: 'ball', color: '#f8f9fa' }, gaiters: false, gloves: false });
  return l;
};
const L = (o) => JSON.parse(JSON.stringify({ ...base, ...o }));

// ready-made hikers for the creator: all ages and styles
export const PRESETS = [
  { name: 'Trail veteran', look: L({ cm: 180, sex: 'm', age: 36, skin: SKIN[2], eyes: EYES.Blue, hair: { style: 'quiff', len: 0.45, color: HAIR.Brown, grey: 0 }, beard: { style: 'stubble', len: 0.5 }, top: { kind: 'rain', color: '#b8572e', accent: '#4f6577', two: 'yoke' }, gloves: true, hat: { kind: 'ball', color: '#2f3133' } }) },
  { name: 'Ridge runner', look: L({ cm: 167, sex: 'f', age: 31, skin: SKIN[1], eyes: EYES.Hazel, brows: '4', hair: { style: 'tail', len: 0.6, color: HAIR.Brown, grey: 0 }, top: { kind: 'rain', color: '#2f7f86', accent: '#5a5f66', two: 'yoke' }, bottom: { kind: 'trek', color: '#4f5540' }, gloves: true, hat: { kind: 'ball', color: '#66674f' } }) },
  { name: 'Old timer', look: L({ cm: 176, sex: 'm', age: 71, size: 0.4, skin: SKIN[1], eyes: EYES.Grey, brows: '9', hair: { style: 'combed', len: 0.4, color: HAIR.White, grey: 1 }, beard: { style: 'trimmed', len: 0.85 }, top: { kind: 'work', color: '#8a2f2f', accent: '#2f3133', pattern: 'plaid' }, bottom: { kind: 'wool', color: '#6b5a40' }, hat: { kind: 'ranger', color: null }, bandana: null, gloves: false, glasses: { style: 'wire', frame: null, lens: '#2b2d30' } }) },
  { name: 'Ultralight', look: L({ cm: 178, sex: 'm', age: 29, size: 0.3, skin: SKIN[2], eyes: EYES.Brown, hair: { style: 'straight', len: 0.3, color: HAIR.Brown }, beard: { style: 'trimmed', len: 0.45 }, top: { kind: 'hoodie', color: '#a8b0a8' }, bottom: { kind: 'trail', color: '#2b3a52' }, shoes: { kind: 'runners', color: '#4f6577', accent: '#e0683a' }, socks: '#8a8478', hat: { kind: 'ball', color: '#b5ad98' }, glasses: { style: 'sporty', lens: '#2f6fb3', frame: null } }) },
  { name: 'Thru-hiker', look: L({ cm: 165, sex: 'f', age: 27, size: 0.35, skin: SKIN[2], eyes: EYES.Green, hair: { style: 'twobraids', len: 0.45, color: HAIR.Brown }, top: { kind: 'tank', color: '#5f8f86' }, bottom: { kind: 'trail', color: '#4a4d52' }, shoes: { kind: 'runners', color: '#4f6577', accent: '#e0683a' }, socks: '#9a9488', hat: { kind: 'cloche', color: '#b5a878' }, wrist: 'leather' }) },
  { name: 'Mountain guide', look: L({ cm: 170, sex: 'f', age: 44, size: 0.5, skin: SKIN[3], eyes: EYES['Dark brown'], brows: '3', hair: { style: 'longbraid', len: 0.4, color: HAIR['Dark brown'] }, top: { kind: 'field', color: null }, bottom: { kind: 'utility', color: '#4a4a40' }, gaiters: true, gloves: true, hat: { kind: 'watch', color: '#8a3b2e' } }) },
  { name: 'Expedition', look: L({ cm: 185, sex: 'm', age: 41, size: 0.62, muscle: 0.65, skin: SKIN[3], eyes: EYES.Brown, hair: { style: 'crop', len: 0.4, color: HAIR['Dark brown'] }, beard: { style: 'scruffy', len: 0.35 }, top: { kind: 'fisher', color: '#4f5f6f' }, bottom: { kind: 'rugged', color: '#5f523c' }, gloves: true, hat: { kind: 'slouch', color: null } }) },
  { name: 'FKT runner', look: L({ cm: 176, sex: 'm', age: 30, size: 0.2, muscle: 0.6, skin: SKIN[2], eyes: EYES.Brown, hair: { style: 'swept', len: 0.3, color: HAIR['Dark brown'] }, beard: { style: 'stubble', len: 0.3 }, top: { kind: 'tank', color: '#ff9f1c', accent: '#2f3133' }, bottom: { kind: 'run', color: '#1d3557' }, shoes: { kind: 'runners', color: '#2f3133', accent: '#e0683a' }, socks: '#e8e6df', hat: { kind: 'visor', color: '#f8f9fa' }, glasses: { style: 'sporty', lens: '#c23b3b', frame: null } }) },
  { name: 'Tie-dye hoody', look: L({ cm: 172, sex: 'f', age: 25, size: 0.38, skin: SKIN[1], eyes: EYES.Green, hair: { style: 'layers', len: 0.5, color: HAIR.Auburn, mix: 'tips', color2: '#ff6f91' }, top: { kind: 'hoodie', color: '#ff6f91', accent: '#3a86ff', pattern: 'tiedye' }, bottom: { kind: 'denim', color: null }, shoes: { kind: 'runners', color: '#06d6a0', accent: '#ffd23f' }, hat: { kind: 'none', color: '#ff9f1c' }, earrings: 'ring', wrist: 'bangles' }) },
  { name: 'Long beard', look: L({ cm: 183, sex: 'm', age: 47, size: 0.5, skin: SKIN[1], eyes: EYES.Hazel, hair: { style: 'grunge', len: 0.5, color: HAIR.Red, grey: 0.25 }, beard: { style: 'wizard', len: 0.5, streak: 0.4 }, top: { kind: 'work', color: '#3f7f8f', accent: '#f8f9fa', pattern: 'plaid', sleeves: 'elbow' }, bottom: { kind: 'walk', color: '#5a5a40' }, hat: { kind: 'trilby', color: null } }) },
  { name: 'Trail poet', look: L({ cm: 171, sex: 'f', age: 58, size: 0.45, skin: SKIN[4], eyes: EYES['Dark brown'], hair: { style: 'bigcurls', len: 0.4, color: HAIR.Black, grey: 0.45 }, top: { kind: 'boho', color: null }, bottom: { kind: 'jeans', color: '#35506f' }, shoes: { kind: 'moc', color: null }, hat: { kind: 'none' }, glasses: { style: 'roundgold', frame: null, lens: '#7a5a2a' }, neck: 'beads', earrings: 'twist' }) },
  { name: 'Night owl', look: L({ cm: 174, sex: 'm', age: 24, size: 0.3, skin: SKIN[6], eyes: EYES['Dark brown'], hair: { style: 'dreads', len: 0.35, color: HAIR.Black }, beard: { style: 'chin', len: 0.2 }, top: { kind: 'sweat', color: '#c9a227', accent: '#2f3133', two: 'chest' }, bottom: { kind: 'trek', color: '#3a3c3e' }, shoes: { kind: 'runners', color: '#8a2f2f', accent: '#d9d9d2' }, hat: { kind: 'none' }, pierce: 'bar' }) },
  { name: 'Junior hiker', look: L({ cm: 142, sex: 'm', age: 11, size: 0.45, skin: SKIN[0], eyes: EYES.Blue, hair: { style: 'messy', len: 0.5, color: HAIR.Brown }, top: { kind: 'rain', color: '#2a62b8', accent: '#1f3f7a', two: 'yoke' }, bottom: { kind: 'trek', color: '#b9a27c' }, hat: { kind: 'ball', color: '#2a62b8' } }) },
  { name: 'Trail scout', look: L({ cm: 136, sex: 'f', age: 10, size: 0.45, skin: SKIN[0], eyes: EYES.Hazel, hair: { style: 'twobraids', len: 0.45, color: HAIR.Brown }, top: { kind: 'sweat', color: '#2aa0a8', accent: '#6a4a8a', two: 'raglan' }, bottom: { kind: 'trek', color: '#b9a27c' }, shoes: { kind: 'boots', color: '#6b4a30', accent: '#7a4a8a' }, hat: { kind: 'watch', color: '#7a4a9a' } }) }
].concat(BORN.more);                                                  // and the starting looks of Born To Live
export const defaultLook = () => JSON.parse(JSON.stringify(PRESETS[0].look));

// the people you keep meeting have fixed looks
export const NAMED = {
  moss: L({ cm: 175, sex: 'm', age: 66, size: 0.42, skin: SKIN[1], eyes: EYES.Blue, brows: '9', hair: { style: 'combed', len: 0.35, color: HAIR.Grey, grey: 0.8 }, beard: { style: 'scruffy', len: 0.5 }, top: { kind: 'rib', color: '#5a7040' }, bottom: { kind: 'wool', color: '#6b5f48' }, hat: { kind: 'ranger', color: null }, glasses: { style: 'wire', frame: null, lens: '#2b2d30' } }),
  tinman: L({ cm: 180, sex: 'm', age: 38, size: 0.28, skin: SKIN[5], eyes: EYES['Dark brown'], hair: { style: 'buzz', len: 0.3, color: HAIR.Black }, beard: { style: 'trimmed', len: 0.3 }, top: { kind: 'hoodie', color: '#5f7690' }, bottom: { kind: 'trail', color: '#2f3133' }, shoes: { kind: 'runners', color: '#2f3133', accent: '#c9a227' }, hat: { kind: 'ball', color: '#d9d9d2' }, glasses: { style: 'sporty', frame: null, lens: '#2f3133' } }),
  juniper: L({ cm: 168, sex: 'f', age: 26, size: 0.32, skin: SKIN[5], eyes: EYES['Dark brown'], brows: '4', hair: { style: 'twobraids', len: 0.6, color: HAIR.Black }, top: { kind: 'tee', color: '#7a4560' }, bottom: { kind: 'tights', color: '#2f3133' }, shoes: { kind: 'runners', color: '#35596b', accent: '#e0683a' }, hat: { kind: 'none' }, earrings: 'twist', metal: 'gold', wrist: 'leather', tattoos: [{ at: 'forearmL', design: 'moon' }] }),
  biscuit: L({ cm: 163, sex: 'f', age: 52, size: 0.62, skin: SKIN[2], eyes: EYES.Hazel, hair: { style: 'lowbun', len: 0.5, color: HAIR.Auburn, grey: 0.25 }, top: { kind: 'cable', color: '#a8703a' }, bottom: { kind: 'utility', color: '#55583f' }, hat: { kind: 'watch', color: '#8a2f2f' }, glasses: { style: 'thick', frame: '#7a2a22', lens: '#2b2d30' } })
};
export const NAMED_PACKS = {
  moss: { kind: 'frame', liters: 55, pad: 'foam', poles: 'stick', bottles: 2, color: '#6b4a2a', accent: '#3b302a' },
  tinman: { kind: 'frameless', liters: 32, pad: 'foam', poles: 'carbon', bottles: 2, color: '#d9d9d2', accent: '#2f3236' },
  juniper: { kind: 'frameless', liters: 36, pad: null, poles: 'carbon', bottles: 1, color: '#35596b', accent: '#1d2a33' },
  biscuit: { kind: 'frame', liters: 62, pad: 'foam', poles: 'alu', bottles: 2, color: '#55422f', accent: '#2f2a24', uke: true }
};

for (const k in DIXIE) { NAMED[k] = L(DIXIE[k].look); NAMED_PACKS[k] = DIXIE[k].pack; }

// a random stranger on the trail. Each list: what hikers wear, and how often
const NATURAL = CLOTH.slice(0, 18), HIP = ['#55583f', '#4f5540', '#3a3c3e', '#2f3133', '#8a7d5a', '#b9a27c', '#2b3a52', '#5a5f66', '#6b5a40'];
export function randomHiker(seed) {
  const r = seeded(seed * 7919 + 13), pick = (a) => a[Math.floor(r() * a.length)], of = (o) => { let t = 0; for (const k in o) t += o[k]; let x = r() * t; for (const k in o) if ((x -= o[k]) <= 0) return k; return Object.keys(o)[0]; };
  const kid = r() < 0.1, old = !kid && r() < 0.28, sex = r() < 0.5 ? 'f' : 'm', fem = sex === 'f', tone = Math.floor(r() * SKIN.length), dark = tone >= 5;
  const age = kid ? 9 + Math.floor(r() * 7) : old ? 58 + Math.floor(r() * 22) : 19 + Math.floor(r() * 36);
  const light = r() < 0.45 && !kid, grown = !kid;
  const hairStyle = of(fem ? { tail: 4, longbraid: 2, twobraids: kid ? 5 : 2, lowbun: 2, sideparted: 2, straight: 1.5, lob: 1.5, layers: 1, curlylob: 1.5, bluntbob: 1, bangsbob: 1, sidefringe: 1.5, halfup: 1, braidbun: 1, wavybob: 0.7, ...(dark ? { shortafro: 4, puffs: 4, cornrows: 3, longcurls: 3, dreads: 1.5 } : { bigcurls: 0.7, flowing: 1 }) }
    : { crop: 3, quiff: 3, swept: 2, combed: old ? 4 : 1.5, messy: kid ? 4 : 1.5, spikes: 0.7, ridges: 1, buzz: 2, ...(grown ? { bald: old ? 4 : 1, straight: 1, sideparted: 1, grunge: 0.7, lowbun: 0.8 } : {}), ...(dark ? { shortafro: 5, dreads: 3, cornrows: 1.5, buzz: 5 } : {}) });
  const top = of(light ? { tee: 4, hoodie: 2, long: 1.5, polo: 1, work: 1.5, tank: fem ? 2 : 0.8, gym: 0.5, ...(fem ? { singlet: 0.7, tunic: 0.3, paisley: 0.3 } : { camp: 0.4 }) } : { rain: 4, sweat: 2, hoodie: 2, work: 1.5, field: 1, rib: 0.8, fisher: 0.8, long: 1, ...(fem ? { cable: 1, boho: 0.3 } : { norse: 0.4 }) });
  const bottom = of(light ? { trail: 5, walk: 2, run: 1.2, utility: 1, tights: fem ? 3 : 0.5, capri: fem ? 1 : 0.3, board: fem ? 0 : 0.5, denim: fem ? 0.6 : 0, cutoffs: 0.5 } : { trek: 5, utility: 3, rugged: 1, wool: old ? 1.5 : 0.5, jeans: 0.7, tights: fem ? 1.5 : 0, faded: 0.3 });
  const hat = of({ ball: 5, none: 2.5, watch: light ? 0.5 : 2, slouch: light ? 0.2 : 0.7, cloche: 1.2, ranger: 0.9, visor: light ? 0.9 : 0.1, trilby: 0.5, patrol: 0.5, headband: 0.5, cowboy: 0.25, flat: old ? 0.6 : 0.1, sherpa: light ? 0 : 0.3 });
  const shoe = of({ boots: light ? 1.5 : 5, runners: light ? 6 : 2.5, road: 1, mesh: light ? 0.6 : 0, sandal: light ? 0.6 : 0, moc: 0.2, white: 0.2, winter: light ? 0 : 0.15 });
  const own = (id) => ITEMS[id]?.photo && r() < 0.75 ? null : undefined, cloth = () => (r() < 0.82 ? pick(NATURAL) : pick(VIVID)), c1 = cloth(), c2 = pick(NATURAL), two = ['rain', 'sweat', 'hoodie', 'long'].includes(top) && r() < 0.45 ? of(top === 'rain' ? { yoke: 5, side: 1 } : { raglan: 2, sleeves: 2, yoke: 1, chest: 1.5 }) : 'none';
  const color = old ? pick([HAIR.Grey, HAIR.White, HAIR.Grey]) : dark ? pick([HAIR.Black, HAIR.Black, HAIR['Dark brown']]) : pick([HAIR.Black, HAIR['Dark brown'], HAIR['Dark brown'], HAIR.Brown, HAIR.Brown, HAIR.Auburn, HAIR.Blonde, HAIR.Red]), dyed = grown && !old && r() < (fem ? 0.16 : 0.05);
  const beard = !fem && grown ? of({ none: 2, stubble: 3, trimmed: 3.5, scruffy: 2, chin: 0.8, viking: 0.3, long: old ? 1 : 0.5, chevron: 0.6, walrus: old ? 0.6 : 0.1, wizard: 0.12, dali: 0.06 }) : 'none';
  const specs = grown && r() < 0.3 ? of(light || r() < 0.5 ? { sporty: 3, classic: 2, aviator: 1, roundgold: 0.4 } : { thick: 2, wire: old ? 3 : 1, slim: 1, browline: 1, hex: 0.7 }) : 'none', jewel = fem && grown && r() < 0.4;
  const look = L({
    sex, age, size: 0.2 + r() * 0.6, cm: Math.round(kid ? 124 + (age - 9) * 6 + r() * 8 : sex === 'm' ? 166 + r() * 24 : 155 + r() * 21), muscle: 0.3 + r() * 0.5, face: Math.floor(r() * 8), skin: SKIN[tone], eyes: dark ? pick([EYES.Brown, EYES['Dark brown'], EYES.Hazel]) : pick(Object.values(EYES)), freckles: !dark && r() < 0.25 ? r() * 0.8 : 0,
    hair: { style: hairStyle, len: 0.3 + r() * 0.45, vol: r() * 0.6 - 0.3, color, grey: old ? 0.7 : age > 42 ? r() * 0.5 : 0, mix: dyed ? pick(['tips', 'streaks', 'front', 'roots']) : 'none', color2: dyed ? pick([...VIVID, '#c8a46a', '#c8a46a']) : null },
    beard: { style: beard, len: 0.25 + r() * 0.55, streak: r() < 0.2 ? r() : 0 }, brows: String(1 + Math.floor(r() * 12)), lashes: 1 + Math.floor(r() * 4),
    top: { kind: top, color: own('t-' + top) === null ? null : c1, accent: two !== 'none' || r() < 0.5 ? c2 : c1, two, pattern: top === 'work' ? (r() < 0.6 ? 'plaid' : 'none') : top === 'tee' || top === 'long' ? (r() < 0.25 ? pick(['stripes', 'camo', 'tiedye', 'geo', 'fade', 'block']) : 'none') : 'none', sleeves: ['work', 'long', 'hoodie'].includes(top) && light && r() < 0.35 ? 'elbow' : 'full', tuck: r() < 0.1 },
    bottom: { kind: bottom, color: own('p-' + bottom) === null ? null : r() < 0.12 ? pick(VIVID) : ['jeans', 'cutoffs'].includes(bottom) ? pick(['#35506f', '#2b3a52', '#4f6f8a']) : pick(HIP), accent: pick(VIVID), two: bottom === 'tights' && r() < 0.3 ? 'side' : 'none', leg: bottom === 'utility' && light ? 'knee' : 'full', pattern: bottom === 'trail' && r() < 0.15 ? pick(['plaid', 'camo', 'floral']) : 'none' },
    shoes: shoe === 'runners' ? { kind: shoe, color: pick(CLOTH), accent: pick(['#e0683a', '#c9a227', '#2f7f86', '#d9d9d2']) } : shoe === 'boots' ? { kind: shoe, color: pick(['#6b4a30', '#4a3a2c', '#7a5a3a', '#3a3a38']), accent: '#3a2c22' } : { kind: shoe, color: null, accent: '#3a2c22' },
    socks: pick(['#8a8478', '#5a5f66', '#9a9488', '#4f6577']), sockKind: light && r() < 0.6 ? ['ankle', 'ankle', 'tab', 'low', 'noshow'][seed % 5] || 'ankle' : 'crew', gaiters: !light && shoe === 'boots' && r() < 0.15, gloves: !light && r() < 0.25,
    hat: { kind: hat, color: own('c-' + hat) === null ? null : hat === 'cowboy' ? '#dcc08e' : pick(NATURAL) }, bandana: r() < 0.12 ? pick(['#8a2f2f', '#2a62b8', '#c9a227']) : null,
    glasses: { style: specs, lens: pick(['#2b2d30', '#2b2d30', '#1f5f8f', '#7a5a2a', '#8a3b3b']), frame: null }, earrings: jewel ? pick(['studs', 'hoops', 'ring', 'twist', 'pearls']) : 'none', pierce: grown && !old && r() < 0.08 ? pick(['septum', 'bar']) : 'none', neck: grown && light && r() < 0.1 ? pick(['beads', 'ankh']) : 'none', wrist: grown && r() < 0.18 ? pick(['leather', 'leather', 'spiral', 'bangles']) : 'none', metal: pick(['gold', 'silver', 'silver', 'bronze']),
    tattoos: !kid && r() < 0.25 ? [{ at: pick(['forearmL', 'forearmR', 'calfL', 'upperR']), design: pick(['mountains', 'compass', 'pine', 'paw', 'wave', 'moon', 'rose', 'feather']) }] : []
  });
  const kind = light ? 'frameless' : r() < 0.12 ? 'hauler' : 'frame';
  const pack = { kind, liters: kind === 'frameless' ? 30 + r() * 12 : kind === 'hauler' ? 70 + r() * 20 : 42 + r() * 20, pad: r() < 0.6 ? 'foam' : null, poles: r() < 0.82 ? pick(['alu', 'carbon', 'alu', 'stick']) : null, bottles: 1 + Math.floor(r() * 2), color: r() < 0.5 ? pick(CLOTH) : null, rope: kind === 'hauler', can: r() < 0.1 };
  if (kid) pack.liters = 28;
  for (const k of ['headW', 'headH', 'jawW', 'chinH', 'noseSize', 'noseW', 'noseL', 'mouthW', 'eyeSpace', 'cheekbones', 'lipLower']) look.fx[k] = Math.round((r() - r()) * 70) / 100;
  return { look, pack };
}


/* ---------- sharing a build: export to a small JSON file, import it back safely ---------- */
// the backpack picked in the creator: '' = the one in the gear list. Looks only (dressPack in pack.js).
export const PACK_MODELS = { '': 'Matches my gear', framed: 'Framed pack', rolltop: 'Ultralight roll-top', hauler: 'Big hauler', external: 'Old external frame', rucksack: 'Canvas rucksack', daypack: 'Day pack', drybag: 'Dry bag pack' };
export const PACK_PATS = { none: 'Plain', camo: 'Camo', plaid: 'Plaid', stripes: 'Stripes', dots: 'Dots', stars: 'Stars', topo: 'Topo map', peaks: 'Mountains', tiedye: 'Tie-dye' };
const hex = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d);
const num = (v, lo, hi, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const key = (v, T, d) => (typeof v === 'string' && Object.prototype.hasOwnProperty.call(T, v) ? v : d);
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const packPick = (p) => { const o = {}; if (p.model && Object.hasOwn(PACK_MODELS, p.model)) o.model = p.model; if (p.pat !== 'none' && typeof p.pat === 'string' && Object.hasOwn(PACK_PATS, p.pat)) o.pat = p.pat; for (const k of ['strap', 'net', 'roll', 'bottle', 'pole', 'pat2']) { const c = hex(p[k], null); if (c) o[k] = c; } const z = num(p.size, 0.75, 1.25, 1); if (z !== 1) o.size = z; if (p.poles === 'none') o.poles = 'none'; return o; };
export const exportBuild = (look, name = 'My hiker') => ({ app: 'AppalachianTrail', kind: 'hiker-build', v: 1, name: String(name).slice(0, 40), look: JSON.parse(JSON.stringify(look)) });
// Takes the text of an exported build (or a bare look), checks every field against the creator's own lists and returns { name, look }.
export function importBuild(text) {
  const btl = readCode(text); if (btl) { const r = importBuild(JSON.stringify(fromBornToLive(btl))); return { ...r, name: typeof btl.name === 'string' && btl.name ? btl.name.replace(/[<>"]/g, '').slice(0, 40) : 'your Born To Live character' }; }
  let j; try { j = JSON.parse(text); } catch { throw new Error('That is not a hiker build file.'); }
  const src = JSON.parse(JSON.stringify(obj(j.look && j.kind === 'hiker-build' ? j.look : j)));
  if (!src.top || !src.bottom || !src.hair) throw new Error('That file has no hiker in it.');
  modernise(Object.assign(src, { top: obj(src.top), bottom: obj(src.bottom), hair: obj(src.hair) }));
  const made = (pre, o, d) => (o.color === null && ITEMS[pre + o.kind]?.photo ? null : d);      // null: in the colours it was made in
  const b = JSON.parse(JSON.stringify(base)), h = obj(src.hair), be = obj(src.beard), t = obj(src.top), bo = obj(src.bottom), sh = obj(src.shoes), ha = obj(src.hat), pk = obj(src.pack);
  const out = {
    ...b, v: 1, sex: src.sex === 'f' ? 'f' : 'm', age: num(src.age, 4, 95, b.age), cm: num(src.cm, 90, 215, b.cm), size: num(src.size, 0, 1, b.size), muscle: num(src.muscle, 0, 1, b.muscle),
    bicep: num(src.bicep, -1, 1, 0), legs: num(src.legs, -1, 1, 0), chest: num(src.chest, -1, 1, 0), butt: num(src.butt, -1, 1, 0),
    face: Math.round(num(src.face, 0, 7, 0)), skin: hex(src.skin, b.skin), freckles: num(src.freckles, 0, 1, 0), eyes: hex(src.eyes, b.eyes),
    hair: { style: key(h.style, HAIR_STYLES, 'quiff'), len: num(h.len, 0, 1, 0.5), vol: num(h.vol, -1, 1, 0), color: hex(h.color, '#3a2a1e'), grey: num(h.grey, 0, 1, 0), mix: key(h.mix, MIX, 'none'), color2: hex(h.color2, null) },
    beard: { style: key(be.style, BEARDS, 'none'), len: num(be.len, 0, 1, 0.4), streak: num(be.streak, 0, 1, 0), color: hex(be.color, null) },
    top: { kind: key(t.kind, TOPS, 'rain'), color: hex(t.color, made('t-', t, '#b8572e')), accent: hex(t.accent, '#4f6577'), pattern: key(t.pattern, PAT, 'none'), two: key(t.two, TWO, 'none'), sleeves: key(t.sleeves, SLEEVES, 'full'), tuck: !!t.tuck },
    bottom: { kind: key(bo.kind, BOTTOMS, 'trek'), color: hex(bo.color, made('p-', bo, '#55583f')), accent: hex(bo.accent, '#f2c94c'), pattern: key(bo.pattern, PAT, 'none'), two: key(bo.two, TWO_LEG, 'none'), leg: key(bo.leg, LEGS, 'full') },
    shoes: { kind: key(sh.kind, SHOES, 'boots'), color: hex(sh.color, made('s-', sh, '#6b4a30')), accent: hex(sh.accent, '#3a2c22') },
    glasses: { style: key(obj(src.glasses).style, GLASSES, 'none'), lens: hex(obj(src.glasses).lens, '#2b2d30'), frame: hex(obj(src.glasses).frame, null) },
    socks: hex(src.socks, '#8a8478'), sockKind: key(src.sockKind, SOCKS, 'crew'), gaiters: !!src.gaiters, gloves: !!src.gloves, braless: !!src.braless, hat: { kind: key(ha.kind, HATS, 'none'), color: hex(ha.color, made('c-', ha, '#2f3133')), accent: hex(ha.accent, null) },
    bandana: hex(src.bandana, null), pack: { color: hex(pk.color, null), accent: hex(pk.accent, null), ...packPick(pk) },
    fx: Object.fromEntries(SHAPE_KEYS.map((k) => [k, num(obj(src.fx)[k], -1, 1, 0)]).filter((e) => e[1])),
    sculpt: cleanSculpt(src.sculpt), body: cleanBody(src.body), sk: cleanSkin(src.sk), lines: num(src.lines, 0, 1, 0), hip: key(src.hip, HIPS, 'none'), hipColor: hex(src.hipColor, '#e3267f'),
    brows: key(String(src.brows), BROWS, '1'), lashes: src.lashes === 'none' ? 'none' : ['s1', 's5'].includes(src.lashes) ? src.lashes : Math.round(num(+src.lashes, 1, 4, 1)), pierce: key(src.pierce, PIERCINGS, 'none'), neck: key(src.neck, NECKS, 'none'), wrist: key(src.wrist, WRISTS, 'none'), mask: key(src.mask, MASKS, 'none'), maskColor: hex(src.maskColor, null), metal: key(src.metal, METALS, 'gold'), paint: hex(src.paint, null), browColor: hex(src.browColor, null), lips: hex(src.lips, null), shadow: hex(src.shadow, null),
    liner: num(src.liner, 0, 1, 0), blush: num(src.blush, 0, 1, 0), moles: num(src.moles, 0, 1, 0), scar: key(src.scar, SCARS, 'none'), earrings: key(src.earrings, EARRINGS, 'none'), fit: key(src.fit, FITS, 'regular'),
    tattoos: (Array.isArray(src.tattoos) ? src.tattoos : []).slice(0, 12).map((x) => { const o = {}; for (const [k, v] of Object.entries(obj(x))) if (['string', 'number', 'boolean'].includes(typeof v)) o[k] = v; return o; })
  };
  for (const k of ['sculpt', 'body', 'lines', 'sk']) if (!out[k] || (k === 'sculpt' && !Object.keys(out[k]).length)) delete out[k]; if (out.hip === 'none') { delete out.hip; delete out.hipColor; }      // hikers without these stay exactly as small as before
  // finer settings, kept only where they were changed
  const some = (o, from, list) => { for (const [k, a, b2, d] of list) { const v = typeof a === 'string' ? hex(from[k], null) : num(from[k], a, b2, d); if (v !== null && v !== d) o[k] = v; } };
  const CL = [['amt', 0, 1, 1], ['gloss', -0.6, 0.4, 0], ['ps', 0.4, 2.2, 1], ['loose', 0, 1.2, 0]]; some(out.top, t, CL); some(out.bottom, bo, CL); some(out.shoes, sh, CL.slice(0, 2)); some(out.hat, ha, CL.slice(0, 2)); some(out.glasses, obj(src.glasses), [['tint', 0, 1.5, null]]);
  some(out.hair, h, [['tip', '#'], ['streakC', '#'], ['tipAt', 0, 1, 0.55], ['streakA', 0, 1, 0], ['shine', 0, 1, 0.5], ['wide', -1, 1, 0], ['deep', -1, 1, 0], ['up', -1, 1, 0]]);
  const na = obj(src.nails); if (key(na.kind, NAILS, 'none') !== 'none') out.nails = { kind: na.kind, color: hex(na.color, '#a51d26'), shine: num(na.shine, 0, 1, 0.8) };
  const po = cleanPose(src.pose), ph = cleanPhys(src.phys); if (po) out.pose = po; if (ph) out.phys = ph;
  if (!Array.isArray(src.tattoos)) out.tattoos = [];
  return { name: typeof j.name === 'string' ? j.name.slice(0, 40) : 'Imported hiker', look: out };
}
