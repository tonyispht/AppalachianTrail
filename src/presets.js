// Ready-made hikers for the plan sheet: a whole look, pack colours, a dog and (optionally) a kit, in one tap.
// To add one, copy an entry and change it. `look` is a creator look (see people/looks.js), `dog` is a key of DOGS
// (or 'none'), `gear` is a key of Gear.PRESETS (omit to keep the current pack), `kind`/`mode` set the hike type and style.
import { PRESETS as LOOKS, SKIN, EYES, HAIR } from './people/looks.js';

const clone = (o) => JSON.parse(JSON.stringify(o));
const fromLook = (name) => clone(LOOKS.find((p) => p.name === name).look);
const mk = (base, over) => ({ ...clone(base), ...over });

// the hiker from the game screenshots: bald, short grey beard, navy fleece, teal tropical shorts, white pack, poles
const longBeard = mk(fromLook('Trail veteran'), {
  cm: 181, sex: 'm', age: 52, size: 0.6, muscle: 0.45, skin: SKIN[1], eyes: EYES.Blue,
  hair: { style: 'bald', len: 0.4, color: HAIR.Grey, grey: 0.9 }, beard: { style: 'trimmed', len: 0.6 },
  top: { kind: 'sweat', color: '#2b3a52', accent: '#1d2636' },
  bottom: { kind: 'trail', color: '#6cc7cf', accent: '#3f7f4a', pattern: 'floral' },
  shoes: { kind: 'boots', color: '#6b4a30', accent: '#3a2c22' }, socks: '#8a8478', gaiters: false, gloves: false,
  hat: { kind: 'none', color: '#cfd2cf' }, bandana: null, pack: { color: '#ece9e0', accent: '#2f3236' }, tattoos: []
});

// Walmart: long auburn hair, long dark-brown beard with a grey streak, Outdoor 76 AT gaiter as a hat, wood-grain sun hoody, khaki pants, green trail runners
const walmart = mk(fromLook('Trail veteran'), {
  cm: 178, sex: 'm', age: 50, size: 0.45, muscle: 0.4, skin: SKIN[1], freckles: 0.15, eyes: EYES.Blue,
  hair: { style: 'straight', len: 0.7, color: '#7a5233', grey: 0.12 }, beard: { style: 'long', len: 0.8, streak: 0.7 },
  top: { kind: 'hoodie', color: '#6e4638', accent: '#e3a690', pattern: 'grain' },
  bottom: { kind: 'trek', color: '#b9a27c' },
  shoes: { kind: 'runners', color: '#7d8f5c', accent: '#a8946a' }, socks: '#8a8478', gaiters: false, gloves: false,
  hat: { kind: 'outdoor76', color: '#e8742a' }, bandana: null, pack: { color: null, accent: null }, tattoos: []
});

// Wingit: tan skin, grey-and-black beard, teal headband, black tee, cream shorts, full tattoo sleeves, dark pack, hiking boots, with St Cloud the golden retriever
const wingit = mk(fromLook('Trail veteran'), {
  cm: 178, sex: 'm', age: 45, size: 0.55, muscle: 0.6, skin: SKIN[3], eyes: EYES['Dark brown'],
  hair: { style: 'crop', len: 0.4, color: HAIR['Dark brown'], grey: 0.5 }, beard: { style: 'scruffy', len: 0.35 },
  top: { kind: 'tee', color: '#26282a', accent: '#26282a' },
  bottom: { kind: 'trail', color: '#d9ccaa', accent: '#bba777', pattern: 'vstripes' },
  shoes: { kind: 'boots', color: '#6b4a30', accent: '#3a2c22' }, socks: '#2f3133', gaiters: false, gloves: false,
  hat: { kind: 'headband', color: '#2fc4c0' }, bandana: null, pack: { color: '#3d4033', accent: '#26282a' },
  tattoos: [['upperL', 'compass'], ['forearmL', 'pine'], ['upperR', 'moon'], ['forearmR', 'mountains'], ['calfL', 'wave'], ['calfR', 'feather']].map(([at, design]) => ({ at, design, ink: '#1c4a46' }))
});

// Grey Beard: a 91-year-old thru-hiker, long white beard, tan Atlanta cap, blue down jacket, khaki pants
const greyBeard = mk(fromLook('Old timer'), {
  cm: 172, sex: 'm', age: 85, size: 0.4, muscle: 0.3, skin: SKIN[0], eyes: EYES.Blue,
  hair: { style: 'combed', len: 0.35, color: HAIR.White, grey: 1 }, beard: { style: 'long', len: 0.5 },
  top: { kind: 'rain', color: '#2a50c0', accent: '#2340a0', pattern: 'stripes' },
  bottom: { kind: 'trek', color: '#a8935f' },
  shoes: { kind: 'boots', color: '#6b4a30', accent: '#3a2c22' }, socks: '#8a8478', gaiters: false, gloves: false,
  hat: { kind: 'ball', color: '#d8c9a0' }, bandana: null, pack: { color: '#5a5f66', accent: '#2f3133' }, tattoos: []
});

// K1tch3n Sink: big grey beard, bright floral shirt, a kilt, and a huge hauler pack with a lime rain cover carrying about 75 lb of everything
const kitchenSink = mk(fromLook('Trail veteran'), {
  cm: 183, sex: 'm', age: 42, size: 0.75, muscle: 0.5, skin: SKIN[1], eyes: EYES.Brown,
  hair: { style: 'crop', len: 0.4, color: HAIR['Dark brown'], grey: 0.35 }, beard: { style: 'long', len: 0.55, color: '#8f8a80' },
  top: { kind: 'tee', color: '#f2c230', accent: '#e8603a', pattern: 'floral' },
  bottom: { kind: 'kilt', color: '#1f2a52', accent: '#4a6a3a', pattern: 'plaid' },
  shoes: { kind: 'boots', color: '#6b4a30', accent: '#3a2c22' }, socks: '#3a3d40', gaiters: false, gloves: false,
  hat: { kind: 'none', color: '#2f3133' }, bandana: null, pack: { color: '#7be04a', accent: '#1c1f22' }, tattoos: []
});

// Wrong Way: long brown hair, huge beard with grey in it, straw cowboy hat, blue mirrored wraparound shades, open floral shirt
const wrongWay = mk(fromLook('Trail veteran'), {
  cm: 180, sex: 'm', age: 48, size: 0.6, muscle: 0.5, skin: SKIN[2], freckles: 0.1, eyes: EYES.Brown,
  hair: { style: 'straight', len: 0.6, color: '#5a4430', grey: 0.2 }, beard: { style: 'long', len: 0.85, streak: 0.5 },
  top: { kind: 'work', color: '#1b2a6b', accent: '#e8483a', pattern: 'floral' },
  bottom: { kind: 'trail', color: '#b9a27c' },
  shoes: { kind: 'boots', color: '#6b4a30', accent: '#3a2c22' }, socks: '#8a8478', gaiters: false, gloves: false,
  hat: { kind: 'cowboy', color: '#dcc08e' }, glasses: { style: 'sporty', lens: '#1f8fe0', frame: '#15161a' }, bandana: null, pack: { color: null, accent: null }, tattoos: []
});

// Glitch: dark olive bucket hat, dark sunglasses, grey-brown beard, black tank, tattooed arms, dark baggy shorts, olive pack
const glitch = mk(fromLook('Trail veteran'), {
  cm: 178, sex: 'm', age: 40, size: 0.4, muscle: 0.55, skin: SKIN[1], eyes: EYES.Brown,
  hair: { style: 'crop', len: 0.4, color: HAIR['Dark brown'], grey: 0.25 }, beard: { style: 'scruffy', len: 0.25 },
  top: { kind: 'tank', color: '#2b2c33', accent: '#2b2c33' },
  bottom: { kind: 'walk', color: '#262b3d' },
  shoes: { kind: 'boots', color: '#7a5a3a', accent: '#3a2c22' }, socks: '#3a3d40', gaiters: false, gloves: false,
  hat: { kind: 'cloche', color: '#4d5a42' }, glasses: { style: 'classic', lens: '#1c1d20', frame: '#15161a' }, bandana: null, pack: { color: '#4f5a3a', accent: '#6b7a48' },
  tattoos: [['upperL', 'mountains'], ['forearmL', 'band'], ['upperR', 'compass'], ['forearmR', 'pine']].map(([at, design]) => ({ at, design, ink: '#3f5a78' }))
});

// Hypno: the game developer. Wavy brown hair, full beard, cobalt fleece, navy pants, green trail runners and pack
const hypno = mk(fromLook('Trail veteran'), {
  cm: 183, sex: 'm', age: 45, size: 0.4, muscle: 1, face: 3, skin: '#d9a07c', freckles: 0, eyes: '#4f7a4a',
  hair: { style: 'curlylob', len: 0.4, color: '#6a4a30', grey: 0 }, beard: { style: 'trimmed', len: 0.8 },
  top: { kind: 'sweat', color: '#2a50c0', accent: '#2340a0', pattern: 'none' },
  bottom: { kind: 'trek', color: '#2b3a52' },
  shoes: { kind: 'runners', color: '#3f5a45', accent: '#3a2c22' }, socks: '#2f3133', gaiters: false, gloves: false,
  hat: { kind: 'none', color: '#d8c9a0' }, bandana: null, pack: { color: '#3f5a45', accent: '#55583f' },
  glasses: { style: 'none', lens: '#1f8fe0', frame: null }, bicep: 0.39, tattoos: []
});

// Trash Panda (from the photos): bald, short grey beard, black buff headband, tinted shades, olive sun shirt and shorts, blue pack, tan boots, tattooed forearms, yellow bandana
const trashPanda = mk(fromLook('Trail veteran'), {
  cm: 180, sex: 'm', age: 50, size: 0.45, muscle: 0.55, skin: SKIN[1], eyes: EYES.Hazel,
  hair: { style: 'bald', len: 0.3, color: HAIR.Grey, grey: 1 }, beard: { style: 'trimmed', len: 0.45 },
  top: { kind: 'work', color: '#7d7b5a', accent: '#5f5d44', sleeves: 'elbow' },
  bottom: { kind: 'trail', color: '#6f6e50', accent: '#4f4e38' },
  shoes: { kind: 'boots', color: '#b88a52', accent: '#3f7f8f' }, socks: '#3a3d40', gaiters: false, gloves: false,
  hat: { kind: 'headband', color: '#26282a' }, glasses: { style: 'sporty', lens: '#7a4a52', frame: '#15161a' }, bandana: '#e8c230', pack: { color: '#2f6fb3', accent: '#e08a3a' },
  tattoos: [['forearmR', 'pine'], ['forearmL', 'feather'], ['upperR', 'wave']].map(([at, design]) => ({ at, design, ink: '#2a3138' }))
});

// Tony: the maker of these games, brought over from his character in Born To Live (body, sculpt = that game's own shape sliders)
const tony = mk(fromLook('Trail veteran'), {"sex": "m", "age": 43, "cm": 180, "size": 0.264, "muscle": 0.62, "face": 0, "skin": "#dfb196", "freckles": 0, "eyes": "#7a6d50", "hair": {"style": "buzz", "len": 0.6, "vol": 0, "color": "#41392c", "grey": 0.08, "mix": "none", "color2": "#9c7850"}, "beard": {"style": "trimmed", "len": 0.56, "streak": 0, "color": "#94603c"}, "top": {"kind": "rider", "color": null, "accent": "#4f6577", "pattern": "none", "two": "none", "sleeves": "full", "tuck": false}, "bottom": {"kind": "utility", "color": "#2b2c2e", "accent": "#f2c94c", "pattern": "none", "two": "none", "leg": "full"}, "shoes": {"kind": "boots", "color": "#4a3a2c", "accent": "#3a2c22"}, "socks": "#8a8478", "sockKind": "crew", "gaiters": false, "hat": {"kind": "none", "color": "#2f3133", "accent": null}, "gloves": false, "bandana": null, "pack": {"color": "#2f3133", "accent": "#55583f"}, "tattoos": [], "brows": "12", "browColor": "#6e4c30", "fit": "regular", "glasses": {"style": "none", "lens": "#2b2d30", "frame": null}, "sculpt": {"head-scale-horiz": 0.15, "head-scale-vert": -0.3, "head-age": 0.6, "head-round": 0.15, "head-square": 0.2, "forehead-scale-vert": -0.15, "eyebrows-trans:backward:forward": 0.45, "l-cheek-bones": 0.3, "chin-bones": 0.35, "chin-width": 0.25, "neck-scale-horiz": 0.25, "x-mouth-corner-puller": 0.35, "l-eye-scale": -0.25, "l-eye-height2": -0.3, "l-eye-corner2": -0.15, "l-eye-eyefold-angle": -0.3, "l-eye-bag:decr:incr": 0.3, "eyebrows-trans:down:up": -0.25, "nose-scale-vert": 0.2, "nose-scale-horiz": 0.25, "nose-scale-depth": 0.2, "nose-greek": 0.2, "nose-point-width": 0.35, "mouth-upperlip-volume": -0.3, "mouth-laugh-lines": 0.6, "l-ear-scale": 0.2, "l-ear-wing": 0.35}, "body": {"sex": 1, "m": 0.62, "w": 0.52, "mix": [0, 0, 1], "prop": 0.7, "cup": 0.45, "firm": 0.6, "m0": 0.62, "w0": 0.264}, "lines": 0.75, "lashes": 1, "metal": "gold"});

export const HIKER_PRESETS = [
  { id: 'tony', name: 'Tony', blurb: 'The maker of these games: shaved head, red-brown beard, light grey riding jacket, dark cargo pants and a black pack. His face and build come straight from Born To Live.', look: tony, dog: 'none' },
  { id: 'hypno', name: 'Hypno', blurb: 'The developer himself: wavy brown hair, full beard, cobalt fleece and green trail runners, and a pack with a swinging pocket watch and a Steam Deck for coding by headlamp. He signs every logbook with a spiral. No dog, just him and the trail.', look: hypno, dog: 'none', gear: 'hypno' },
  { id: 'trashpanda', name: 'Trash Panda', blurb: 'Bald with a short grey beard, black buff headband and tinted shades, an olive sun shirt and shorts, a blue pack, tan boots, tattooed forearms and a yellow bandana.', look: trashPanda, dog: 'none' },
  { id: 'longbeard-ada', name: 'Corey & Ada', blurb: 'Bald, short grey beard, navy fleece, teal tropical shorts, white pack, poles. Ada the white shepherd walks with you.', look: longBeard, dog: 'ada' },
  { id: 'walmart', name: 'Walmart', blurb: 'Long beard with a grey streak, long hair, an Outdoor 76 Appalachian Trail gaiter, a wood-grain sun hoody, khaki pants and green trail runners.', look: walmart, dog: 'none' },
  { id: 'wingit', name: 'Wingit & St Cloud', blurb: 'Teal headband, grey beard, black tee, cream shorts and full tattoo sleeves, with St Cloud the golden retriever.', look: wingit, dog: 'cloud' },
  { id: 'greybeard', name: 'Grey Beard', blurb: 'Ninety-one and still hiking: long white beard, tan cap, blue puffy jacket and khaki pants. No dog, just the trail.', look: greyBeard, dog: 'none' },
  { id: 'kitchensink', name: 'K1tch3n Sink', blurb: 'Big grey beard, a loud floral shirt and a kilt, hauling a giant lime-green pack with about 75 lb of everything, kitchen sink included.', look: kitchenSink, dog: 'none', gear: 'kitchensink' },
  { id: 'wrongway', name: 'Wrong Way', blurb: 'Straw cowboy hat, blue mirrored shades, a huge beard and a loud floral shirt.', look: wrongWay, dog: 'none' },
  { id: 'glitch', name: 'Glitch', blurb: 'Dark olive bucket hat, dark sunglasses, a grey-flecked beard, black tank, tattooed arms and an olive pack, with Sir George the grey long-haired cat in his harness.', look: glitch, dog: 'george' },
  // starters built from the creator's ready-made hikers; replace or extend these with your own details
  { id: 'veteran-copper', name: 'Trail veteran & Copper', blurb: 'A steady all-rounder in a rust rain shell, with Copper the yellow Lab.', look: fromLook('Trail veteran'), dog: 'lab', gear: 'standard' },
  { id: 'ultralight-juneau', name: 'Ultralight & Juneau', blurb: 'Sun hoody, shorts, a light pack and Juneau the husky.', look: fromLook('Ultralight'), dog: 'husky', gear: 'light' },
  { id: 'oldtimer-pickle', name: 'Old timer & Pickle', blurb: 'Seventy-one and unhurried, with a bandana and Pickle the beagle.', look: fromLook('Old timer'), dog: 'beagle', gear: 'standard' },
  { id: 'tiedye-scout', name: 'Tie-dye & Scout', blurb: 'Bright tie-dye hoody and dotted shorts, with Scout the collie.', look: fromLook('Tie-dye hoody'), dog: 'collie', gear: 'light' },
  { id: 'fkt-solo', name: 'FKT runner, solo', blurb: 'Tank top, run shorts and a vest. No dog. The whole trail, fast.', look: fromLook('FKT runner'), dog: 'none', kind: 'fkt' }
];
export const presetById = (id) => HIKER_PRESETS.find((p) => p.id === id);
