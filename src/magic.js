// Trail magic (owner, 2026-12-31): more than a cooler. Each place on the trail always has the same kind. The same file in all four trail games.
import * as THREE from 'three';
import { atmo } from './sky.js';
import * as U from './supplies.js';
const plain = (color, rough = 0.85) => atmo(new THREE.MeshStandardMaterial({ color, roughness: rough }), 'magic');
const add = (G, geo, mat, x, y, z, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = m.receiveShadow = true; G.add(m); return m; };
const box = (G, mat, w, h, d, x, y, z, ry = 0, rz = 0, rx = 0) => add(G, new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx), cyl = (G, mat, rt, rb, h, x, y, z, seg = 16) => add(G, new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);
const KINDS = ['cooler', 'grill', 'soak', 'cookies', 'camper', 'fruit'];
export const magicOf = (e) => KINDS[Math.floor(Math.abs(Math.sin(e.s * 12.9898) * 43758.5453) % 1 * KINDS.length)];
let mats = null; const M = () => (mats ||= { wood: plain(0x9a7448), steel: plain(0x8f969c, 0.45), dark: plain(0x26282b, 0.6), cloth: plain(0xc23b2e), white: plain(0xf0ebdf), blue: plain(0x2f6fa8), food: plain(0xd9a05a), green: plain(0x5e9a3c), orange: plain(0xe58a2b) });
/** what stands beside the cooler: a folding table and what is on it, or two camp chairs */
export function stall(kind) {
  const G = new THREE.Group(), m = M(), chair = (x, z, r) => { const g = new THREE.Group(); box(g, m.blue, 0.5, 0.04, 0.46, 0, 0.42, 0); box(g, m.blue, 0.5, 0.5, 0.04, 0, 0.68, 0.24, 0, 0, 0.2); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cyl(g, m.dark, 0.012, 0.012, 0.42, a * 0.23, 0.21, b * 0.2, 6); g.position.set(x, 0, z); g.rotation.y = r; G.add(g); };
  if (kind === 'soak') { chair(-0.45, 0, 0.3); chair(0.45, 0, -0.3); cyl(G, m.steel, 0.2, 0.17, 0.14, -0.4, 0.07, -0.55, 16); return G; }
  box(G, kind === 'cookies' ? m.cloth : m.white, 1.3, 0.035, 0.62, 0, 0.74, 0); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cyl(G, m.steel, 0.014, 0.014, 0.73, a * 0.58, 0.365, b * 0.25, 6);
  if (kind === 'grill') { cyl(G, m.dark, 0.27, 0.16, 0.2, 1.05, 0.72, 0, 18); for (const a of [0, 2.1, 4.2]) cyl(G, m.steel, 0.012, 0.012, 0.64, 1.05 + Math.cos(a) * 0.17, 0.32, Math.sin(a) * 0.17, 6); for (let i = 0; i < 5; i++) cyl(G, m.food, 0.055, 0.055, 0.03, 0.95 + (i % 3) * 0.1, 0.835, -0.08 + Math.floor(i / 3) * 0.13, 10); box(G, m.food, 0.5, 0.12, 0.22, -0.3, 0.82, 0); }
  if (kind === 'cookies') for (const [x, c] of [[-0.4, m.food], [0, m.dark], [0.4, m.food]]) { cyl(G, m.white, 0.15, 0.15, 0.015, x, 0.765, 0, 16); for (let i = 0; i < 6; i++) cyl(G, c, 0.04, 0.04, 0.018, x + Math.cos(i * 1.05) * 0.08, 0.782, Math.sin(i * 1.05) * 0.08, 10); }
  if (kind === 'camper') { cyl(G, m.steel, 0.1, 0.12, 0.26, -0.35, 0.89, 0, 14); box(G, m.dark, 0.36, 0.05, 0.08, 0.25, 0.785, 0); for (let i = 0; i < 4; i++) cyl(G, m.white, 0.035, 0.03, 0.09, -0.1, 0.805, -0.18 + i * 0.1, 10); }
  if (kind === 'fruit') for (const [x, c] of [[-0.35, m.orange], [0.05, m.cloth], [0.42, m.green]]) { box(G, m.wood, 0.34, 0.1, 0.36, x, 0.805, 0); for (let i = 0; i < 7; i++) add(G, new THREE.SphereGeometry(0.045, 10, 8), c, x - 0.1 + (i % 3) * 0.1, 0.875, -0.1 + Math.floor(i / 3) * 0.1); }
  return G;
}
/** the words and the choices. X: { st, ask, done, note, you, bag, pass(hours), shoes } */
export function meet(kind, X) {
  const { st, ask, done, note, you, bag, pass } = X, en = (v) => { st.energy = Math.min(100, st.energy + v); }, give = (lb) => { st.food = Math.max(st.food, Math.min(bag(), st.food + lb)); }, real = st.mode !== 'peaceful', on = ['🥾 Thank them and walk on', () => done(['Thank you!', 'you walk on with a lighter step'])];
  const sign = ['✍️ Sign the lid', () => { note(`Signed a trail magic cooler: “Thank you! ${you()}”`); done(['Signed', `“Thank you! ${you()}”`]); }];
  if (kind === 'grill') return ask('🍔 Trail magic: burgers!', '<p>Smoke, and it is not a campfire. A trail club has set up a grill and a table right by the path. “Sit! How do you like it?”</p>', [
    ['🍔 Two burgers and a cold soda', () => { pass(0.4); U.fed(st, 1.4); en(40); U.fill(st, 0.5); note('Trail magic: two burgers off a grill by the trail. Best meal in weeks.'); done(['Two burgers', 'you could cry, and you are full']); }],
    ['🥪 One to go', () => { give(0.8); en(8); note('Trail magic: a wrapped burger for the road.'); done(['Wrapped in foil', 'for later, if it lasts ten minutes']); }], on]);
  if (kind === 'soak') return ask('🪑 Trail magic: a chair', `<p>Two camp chairs, a cooler and a tub of warm water. “I hiked it in ’09,” she says. “Somebody did this for my feet once. Boots off.”</p>`, [
    ['🦶 Soak your feet', () => { pass(0.5); U.rest(st, 45); en(15); note('Trail magic: soaked my feet in a tub while a former thru-hiker told stories.'); done(['Warm water', 'your feet forgive you']); }],
    ['🥤 A soda and a story', () => { pass(0.2); en(25); U.fill(st, 0.5); note('Trail magic: a cold soda and a story from someone who walked it before me.'); done(['Cold soda', '“It gets better. Then worse. Then it is over too soon.”']); }], on]);
  if (kind === 'cookies') return ask('🍪 Trail magic: cookies', '<p>A grandmother and three plates under a red tablecloth. “The children baked these for the hikers. That one has too much salt. Take two.”</p>', [
    ['🍪 Take a few', () => { U.fed(st, 0.4); en(25); note('Trail magic: homemade cookies from a grandmother at the trail.'); done(['Still warm', 'one was very salty. You said it was perfect']); }],
    ['🎒 A bag for the road', () => { give(0.6); note('Trail magic: a paper bag of homemade cookies.'); done(['A paper bag', 'it will not see tomorrow']); }], on]);
  if (kind === 'camper') return ask('🔌 Trail magic: coffee and power', '<p>A retired couple with a camper parked nearby, a big coffee urn and a long power strip. “Plug in, pour yourself a cup, tell us where you started.”</p>', [
    ['🔋 Charge up over coffee', () => { pass(0.8); X.charge(); en(25); note('Trail magic: charged everything I own over a cup of hot coffee.'); done(['Fully charged', 'phone, headlamp and hiker']); }],
    ['☕ Just coffee', () => { pass(0.15); en(20); note('Trail magic: hot coffee from a big steel urn.'); done(['Hot coffee', 'in a real cup']); }], on]);
  if (kind === 'fruit') return ask('🍎 Trail magic: fresh fruit', '<p>Crates of oranges, apples and pears, and a first aid box. “You people never get anything fresh. And take the tape, we have plenty.”</p>', [
    ['🍊 Eat fruit until it runs down your chin', () => { U.fed(st, 0.5); U.fill(st, 0.3); en(28); if (real) st.sick = Math.max(0, (st.sick || 0) - 8); note('Trail magic: fresh oranges. I had forgotten about oranges.'); done(['Fresh oranges', 'your body says thank you out loud']); }],
    ['🩹 Fruit and blister tape', () => { give(0.4); U.moleskin(st); note('Trail magic: fruit for the road and tape for my heels.'); done(['Taped up', 'and two apples in the side pocket']); }], on]);
  ask('✨ Trail magic', '<p>A cooler by the trail, left by a stranger. “For thru-hikers. Take what you need. Happy trails!”</p>', [
    ['Take a soda and a snack', () => { en(30); U.fill(st, 0.5); give(0.5); note('Trail magic: a cold soda out of a stranger’s cooler.'); done(['Cold soda', 'the best thing you have ever tasted']); }], sign, ['Leave it for the next hiker', () => done()]]);
}
