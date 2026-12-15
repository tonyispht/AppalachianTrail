// Ready-made hikers for the plan sheet: a whole look, pack colours, a dog and (optionally) a kit, in one tap.
// To add one, copy an entry and change it. `look` is a creator look (see people/looks.js), `dog` is a key of DOGS
// (or 'none'), `gear` is a key of Gear.PRESETS (omit to keep the current pack), `kind`/`mode` set the hike type and style.
import { PRESETS as LOOKS, SKIN, EYES, HAIR } from './people/looks.js';

const clone = (o) => JSON.parse(JSON.stringify(o));
const fromLook = (name) => clone(LOOKS.find((p) => p.name === name).look);
const mk = (base, over) => ({ ...clone(base), ...over });

// the hiker from the game screenshots: grey cap, short grey beard, green-and-teal sun hoody, teal tropical shorts, white pack, poles
const longBeard = mk(fromLook('Trail veteran'), {
  cm: 181, sex: 'm', age: 52, size: 0.6, muscle: 0.45, skin: SKIN[1], eyes: EYES.Blue,
  hair: { style: 'short', len: 0.4, color: HAIR.Grey, grey: 0.9 }, beard: { style: 'short', len: 0.5 },
  top: { kind: 'hoody', color: '#6f9a2e', accent: '#1f8f9a', pattern: 'block' },
  bottom: { kind: 'shorts', color: '#6cc7cf', accent: '#3f7f4a', pattern: 'floral' },
  shoes: { kind: 'boots', color: '#6b4a30', accent: '#3a2c22' }, socks: '#8a8478', gaiters: false, gloves: false,
  hat: { kind: 'cap', color: '#cfd2cf' }, bandana: null, pack: { color: '#ece9e0', accent: '#2f3236' }, tattoos: []
});

export const HIKER_PRESETS = [
  { id: 'longbeard-ada', name: 'Long Beard & Ada', blurb: 'Grey cap, short grey beard, green and teal sun hoody, tropical shorts, white pack, poles. Ada the white shepherd walks with you.', look: longBeard, dog: 'ada' },
  // starters built from the creator's ready-made hikers; replace or extend these with your own details
  { id: 'veteran-copper', name: 'Trail veteran & Copper', blurb: 'A steady all-rounder in a rust rain shell, with Copper the yellow Lab.', look: fromLook('Trail veteran'), dog: 'lab', gear: 'standard' },
  { id: 'ultralight-juneau', name: 'Ultralight & Juneau', blurb: 'Sun hoody, shorts, a light pack and Juneau the husky.', look: fromLook('Ultralight'), dog: 'husky', gear: 'light' },
  { id: 'oldtimer-pickle', name: 'Old timer & Pickle', blurb: 'Seventy-one and unhurried, with a bandana and Pickle the beagle.', look: fromLook('Old timer'), dog: 'beagle', gear: 'standard' },
  { id: 'tiedye-scout', name: 'Tie-dye & Scout', blurb: 'Bright tie-dye hoody and dotted shorts, with Scout the collie.', look: fromLook('Tie-dye hoody'), dog: 'collie', gear: 'light' },
  { id: 'fkt-solo', name: 'FKT runner, solo', blurb: 'Tank top, run shorts and a vest. No dog. The whole trail, fast.', look: fromLook('FKT runner'), dog: 'none', kind: 'fkt' }
];
export const presetById = (id) => HIKER_PRESETS.find((p) => p.id === id);
