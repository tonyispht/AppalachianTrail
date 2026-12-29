// Dixie (Jessica Mills of Homemade Wanderlust), now and then met on the trail. A real hiker: say what she does, never put words in her mouth.
// Dates: she walked the A.T. in 2015, the PCT in 2017 and the CDT in 2018.
import * as Gear from './gear.js';

const face = { cm: 170, sex: 'f', age: 30, size: 0.18, muscle: 0.3, face: 4, skin: '#eec0a0', freckles: 0.1, eyes: '#6f8c96', brows: '4', browColor: '#a8875c', lips: '#c9787a', blush: 0.15, fx: { smile: 1 }, sockKind: 'ankle', socks: '#5a5f66',
  glasses: { style: 'aviator', frame: '#c9a24a', lens: '#7a3f1c' } };
const blonde = { color: '#d9bd88', grey: 0 }, braid = { style: 'sidebraid', len: 0.3, ...blonde }, overBraid = { color: '#d9bd88', streak: '#a8703f' };
// what she wears goes with the weather
export const DIXIE = {
  'dixie-sun': { look: { ...face, hair: braid, overBraid, top: { kind: 'work', color: '#6f93d2', accent: '#4a68a0' }, bottom: { kind: 'tights', color: '#17181b' }, shoes: { kind: 'runners', color: '#b9bdb8', accent: '#4a4f52' }, hat: { kind: 'ranger', color: '#7f8474' }, gloves: true },
    pack: { kind: 'frame', liters: 45, pad: null, poles: 'carbon', bottles: 2, color: '#24262a', accent: '#121316' } },
  'dixie-hot': { look: { ...face, hair: braid, overBraid, top: { kind: 'tank', color: '#ee6fa8', accent: '#d9558f' }, bottom: { kind: 'run', color: '#1c2030' }, shoes: { kind: 'runners', color: '#7d8a4a', accent: '#2f3133' }, hat: { kind: 'none' } },
    pack: { kind: 'frame', liters: 45, pad: null, poles: 'carbon', bottles: 2, color: '#26304f', accent: '#15181f' } },
  'dixie-cold': { look: { ...face, hair: { style: 'layers', len: 0.6, ...blonde }, top: { kind: 'hoodie', color: '#5a2a58', accent: '#4a2248' }, bottom: { kind: 'capri', color: '#17181b' }, shoes: { kind: 'boots', color: '#5c5650', accent: '#2f2d2b' }, sockKind: 'crew', hat: { kind: 'none' }, glasses: { style: 'aviator', frame: '#b9bdc4', lens: '#59636e' } },
    pack: { kind: 'frame', liters: 60, pad: 'foam', poles: 'none', bottles: 2, color: '#a9b0b3', accent: '#6d7478' } }
};
export const isDixie = (id) => typeof id === 'string' && id.startsWith('dixie');
const GAP = 6 * 1609.344, CHANCE = 0.06;               // about one passing hiker in seventeen, and never twice within six miles
// should the next hiker to come along be her? S.dixie = { at: metres hiked when last seen, n: times met }
export function dixieNext(S, temp) {
  const d = S.dixie; if (d && S.hiked - d.at < GAP && S.hiked >= d.at) return null;
  return Math.random() < CHANCE ? (temp < 48 ? 'dixie-cold' : temp > 72 ? 'dixie-hot' : 'dixie-sun') : null;
}
export const seen = (S) => { S.dixie = { n: 0, ...S.dixie, at: S.hiked || 0 }; };

export function meetDixie({ G, st, ask, done, note, selfie, you, esc }, w) {
  const d = st.dixie || (st.dixie = { n: 0, at: st.hiked || 0 }), first = !d.n; d.n++;
  if (first) note('Met Dixie from Homemade Wanderlust on the trail.');
  const menu = (msg) => ask('📹 Dixie', `${msg ? `<p class="good">${esc(msg)}</p>` : `<p>${first ? 'It really is her: Dixie, from the YouTube channel Homemade Wanderlust. She stops, smiles and lowers her camera.' : 'Dixie again! She recognizes you, stops and lowers her camera.'}</p>`}
    <p>She walked the whole A.T. in 2015, then the Pacific Crest Trail and the Continental Divide Trail. That is the Triple Crown.</p><p><small>The game's own tribute to a real hiker. She did not take part in making it.</small></p>`, [
    ...(Gear.canShoot(st) ? [['🤳 Selfie with Dixie', () => selfie(`${you()} and Dixie`, { pal: w.p }, (m) => menu(m || 'You both check the picture. It’s a good one.'))]] : []),
    ['👋 Wave for her camera', () => { G.wave?.(); st.energy = Math.min(100, st.energy + 3); done(['You wave at the camera', 'maybe you will end up in a video']); }],
    ['🥾 See you up the trail', () => done()]
  ]);
  menu();
}
