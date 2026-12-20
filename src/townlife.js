// Town life and trouble: drinks in town (and the funny trouble they cause back on the trail), yellow blazing,
// No Rush at the popular hostels (his coffee, his aliens, his tent covered in sayings) and the rescue helicopter.
import * as THREE from 'three';

/* ---------- drinks ---------- */
// [id, label, drinks, $, line]
export const DRINKS = [
  ['beer', '🍺 A local craft beer', 1, 6, 'A cold pint of something hoppy with a mountain on the label.'],
  ['pitcher', '🍻 Split a pitcher with other hikers', 2.5, 12, 'A pitcher, four glasses, and a long argument about the best shelter so far.'],
  ['moonshine', '🥃 A shot of local moonshine', 1.5, 8, 'It smells like paint thinner and tastes like regret with a hint of apple pie.'],
  ['wine', '🍷 Boxed wine on the hostel porch', 1, 4, 'Somebody brought a box of wine to the porch. It is technically wine.'],
  ['soda', '🥤 Root beer (no alcohol)', 0, 3, 'A frosty root beer. Your liver sends a thank-you card.']
];
export function buzzWord(b) {
  return b < 0.5 ? 'sober' : b < 2 ? 'relaxed' : b < 3.5 ? 'buzzed' : b < 5 ? 'tipsy and very friendly' : b < 7 ? 'properly drunk' : 'absolutely sloshed';
}
export const BAR_LINE = [
  'The bartender has heard every trail story there is, and laughs at yours anyway.',
  'A section hiker at the next stool insists the next climb is "basically flat".',
  'Someone starts a chant about the hundred-mile mark. Everyone joins in.',
  'A local asks if you are "one of those walkers". You are.'
];
// funny trouble on the trail while you are still buzzed. [text, effect(S, real) -> optional extra]
export const STUMBLES = [
  ['You saluted a tree you were sure was a ridgerunner.', () => {}],
  ['Tripped over a root. Your dignity took most of the damage.', (S, real) => { if (real) S.energy = Math.max(0, S.energy - 5); }],
  ['You serenaded a chipmunk with a power ballad. It was not impressed.', () => 'time'],
  ['Lost a sock. Nobody knows how. It was on your foot.', (S, real) => { if (real) S.blisters = Math.min(100, S.blisters + 6); }],
  ['Stopped to tell a boulder about your feelings. It was a good listener.', () => 'time'],
  ['You followed a white blaze that turned out to be a birch tree.', () => 'wander'],
  ['Tried to high-five a passing hiker. Missed. Both of you pretended it did not happen.', () => {}],
  ['Your snacks are gone. There are wrappers in every pocket. A mystery.', (S, real) => { if (real) S.food = Math.max(0, S.food - 0.4); }],
  ['You named every stick on the trail Steve.', () => {}],
  ['Hiccups. For a whole mile.', (S, real) => { if (real) S.energy = Math.max(0, S.energy - 2); }],
  ['You hugged a trail sign. It said nothing, which felt like a yes.', () => {}],
  ['Your trail name is now "Wobbles". You did not choose it.', () => {}]
];
export const HANGOVER = [
  ['Hangover', 'every bird in the forest is screaming, personally, at you'],
  ['Hangover', 'the sun is too bright and it is taking it personally'],
  ['Hangover', 'you swear off moonshine forever. Again.'],
  ['Hangover', 'water. You need all the water.']
];

/* ---------- yellow and aqua blazing ---------- */
export const PURIST = [
  '“Saw you hop out of a car at the road. No judgement. Okay, a little judgement.”',
  '“Hike your own hike, man. Even if your hike has cup holders.”',
  '“Did you see the view from the ridge back there? Oh. Right.”',
  '“Yellow blazers sleep better. That is just science.”'
];
export const SHENANDOAH = [865, 973];   // Waynesboro to Front Royal: the classic aqua blaze down the Shenandoah River

/* ---------- No Rush ---------- */
// Jim "No Rush" Duncanson: started the A.T. in 2017, spends a few months on the trail most years and has said his goal is to
// never finish it. Here he hangs around the popular hostels with a cup of coffee and a lot to say about aliens.
// (The alien talk and the tent are the game's fun, not things he has said.)
export const NO_RUSH_TOWNS = [31, 275, 344, 396, 471, 1027];
export const NO_RUSH_LOOK = {
  cm: 180, sex: 'm', age: 64, size: 0.6, muscle: 0.5, skin: '#e9b796', freckles: 0.15, eyes: '#4a7aa8', face: 3,
  hair: { style: 'medium', len: 0.55, color: '#e0c896', grey: 0.85 }, beard: { style: 'full', len: 0.6 },
  top: { kind: 'buttonup', color: '#6a2f2a', accent: '#d8d2c0', pattern: 'plaid' },
  bottom: { kind: 'pants', color: '#6b4a30' }, shoes: { kind: 'boots', color: '#4a3a2c', accent: '#3a2c22' }, socks: '#8a8478',
  hat: { kind: 'bucket', color: '#8a8060' }, glasses: { style: 'specs', frame: '#15161a', lens: '#c8c8c0' }, gloves: false, gaiters: false, bandana: null, tattoos: [], pack: {}
};
export const NO_RUSH_TALK = [
  'Mornin’. Coffee’s on. You ever watch the lights over the ridge at night? Those are not airplanes, friend.',
  'Been out here since 2017. Never finished, never plan to. Why would I leave? The aliens know exactly where to find me.',
  'Three lights in a triangle over the ridge last night. Hovered, blinked, gone. Coffee?',
  'Folks ask how I keep turning up ahead of ’em. Little green fellas. They give rides to slow hikers.',
  'Government says it’s swamp gas. Ain’t no swamp on a ridgeline.',
  'You know why the blazes are white? Easier to read from orbit.',
  'Take your time. They crossed a few hundred light-years to get here and they are in no rush either.',
  'If you see a bright light by the privy at three in the morning, don’t panic. Tell ’em No Rush sent you.',
  'Pour a cup, sit on a rock, watch the sky. Something always watches back.',
  'Mile a day, mile a week, who’s counting? Not me. Not them either. They count in light-years.'
];
export const NO_RUSH_HELLO = [
  'An older hiker with long white hair and glasses grins at you over a steaming mug. “Name’s No Rush. Want some coffee?”',
  'No Rush is on the porch again, coffee in hand, telling two new hikers about the lights over the ridge.',
  '“Well look who caught up!” No Rush lifts his mug. “Or did I catch up to you? Hard to say. Time’s funny out here.”',
  'No Rush waves you over with his coffee cup. “Sit down. You look like you need a story.”'
];
export const TENT_SAYINGS = ['NO RUSH', 'I BRAKE FOR ALIENS', 'HIKE YOUR OWN HIKE (SLOWLY)', 'SINCE 2017 & COUNTING', 'KATAHDIN? NEVER HEARD OF IT',
  'SMILES PER HOUR > MILES PER HOUR', 'THE TRUTH IS OUT THERE (PAST THE PRIVY)', 'WILL TALK FOR COFFEE', 'ABDUCTEES WELCOME', 'SLOW IS A SPEED',
  'WAKE ME FOR SUNRISE. OR DON’T.', 'THIS TENT HAS BEEN TO SPACE', 'ZERO DAYS ARE A LIFESTYLE', 'THEY ARE WATCHING (AND THEY LIKE IT)', 'BEAM ME UP, SHELTER MICE', 'NOT LOST. EXPLORING.'];

// his tent: a roomy green dome written all over in marker
function tentTexture() {
  const W = 2048, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#5d7a3e'; g.fillRect(0, 0, W, H);
  g.globalAlpha = 0.12; g.fillStyle = '#000'; for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 1); g.globalAlpha = 1;
  let h = 777; const r = () => ((h = (h * 1664525 + 1013904223) >>> 0) / 4294967296);
  const inks = ['#111', '#f4efdc', '#16306a', '#7a1414', '#f2c94c'];
  const fonts = ['bold 44px "Comic Sans MS", "Marker Felt", cursive', 'bold 40px "Marker Felt", "Comic Sans MS", cursive', 'bold 50px Impact, sans-serif'];
  // the top of the canvas wraps the top of the dome (small), the bottom wraps the sides: write in rows down the sides
  const rows = [[230, 5], [320, 6], [420, 6]];
  let i = 0;
  for (const [y, n] of rows) for (let k = 0; k < n; k++, i++) {
    const t = TENT_SAYINGS[i % TENT_SAYINGS.length];
    g.save(); g.translate((k + 0.5 + (r() - 0.5) * 0.3) * W / n, y + (r() - 0.5) * 24); g.rotate((r() - 0.5) * 0.22);
    g.font = fonts[i % fonts.length]; g.fillStyle = inks[i % inks.length]; g.textAlign = 'center';
    let fs = 1; while (g.measureText(t).width * fs > W / n - 20 && fs > 0.55) fs -= 0.05; g.scale(fs, fs);
    g.fillText(t, 0, 0); g.restore();
  }
  // flying saucers and a little green alien, in marker
  for (const [x, y] of [[260, 120], [1020, 150], [1700, 110]]) {
    g.strokeStyle = '#111'; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y, 60, 15, 0, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(x, y - 10, 24, Math.PI, 0); g.stroke();
    for (const d of [-28, 0, 28]) { g.beginPath(); g.moveTo(x + d, y + 15); g.lineTo(x + d * 1.6, y + 50); g.stroke(); }
  }
  g.fillStyle = '#9be36a'; g.beginPath(); g.ellipse(640, 150, 36, 46, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#111'; g.beginPath(); g.ellipse(626, 140, 11, 16, -0.4, 0, Math.PI * 2); g.ellipse(654, 140, 11, 16, 0.4, 0, Math.PI * 2); g.fill();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return tex;
}
let tentTex = null;
export function noRushTent() {
  const g = new THREE.Group();
  tentTex ||= tentTexture();
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ map: tentTex, roughness: 0.85, side: THREE.DoubleSide }));
  body.scale.set(1.45, 1.15, 1.25); body.castShadow = true; body.receiveShadow = true; g.add(body);
  const pole = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.5 });
  for (const a of [0.7, -0.7]) { const p = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.012, 4, 30, Math.PI), pole); p.rotation.y = a; p.scale.set(1.08, 0.88, 1); g.add(p); }
  const door = new THREE.Mesh(new THREE.CircleGeometry(0.42, 18, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0x1c2416, roughness: 1, side: THREE.DoubleSide }));
  door.position.set(0, 0.02, 1.24); g.add(door);
  // his camp chair and a percolator on a little stove
  const chair = new THREE.Group(), cm = new THREE.MeshStandardMaterial({ color: 0x2d5f8a, roughness: 0.8 }), leg = new THREE.MeshStandardMaterial({ color: 0x333333 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.45), cm); seat.position.y = 0.42; chair.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.05), cm); back.position.set(0, 0.68, -0.22); back.rotation.x = -0.15; chair.add(back);
  for (const [x, z] of [[-0.22, -0.2], [0.22, -0.2], [-0.22, 0.2], [0.22, 0.2]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.44), leg); l.position.set(x, 0.21, z); chair.add(l); }
  chair.position.set(1.4, 0, 1.6); chair.rotation.y = 2.6; g.add(chair);
  const perc = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.22, 12), new THREE.MeshStandardMaterial({ color: 0xb8bcc0, metalness: 0.8, roughness: 0.3 }));
  perc.position.set(0.8, 0.13, 1.9); g.add(perc);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
// a mug of coffee for a hand
// a plain wooden camp chair: seat about 43 cm up, faces +z, back behind (-z)
export function noRushChair() {
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.85 });
  const box = (w, h, d, x, y, z, rx = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = true; g.add(m); return m; };
  box(0.5, 0.04, 0.46, 0, 0.42, -0.02);                                         // seat
  for (const [x, z] of [[-0.22, 0.17], [0.22, 0.17], [-0.22, -0.2], [0.22, -0.2]]) box(0.04, 0.4, 0.04, x, 0.2, z);
  box(0.5, 0.3, 0.035, 0, 0.64, -0.24, -0.12);                                  // back
  box(0.04, 0.34, 0.04, -0.22, 0.6, -0.24); box(0.04, 0.34, 0.04, 0.22, 0.6, -0.24);
  box(0.05, 0.04, 0.4, -0.27, 0.62, -0.02); box(0.05, 0.04, 0.4, 0.27, 0.62, -0.02);   // arm rests
  box(0.04, 0.2, 0.04, -0.27, 0.52, 0.16); box(0.04, 0.2, 0.04, 0.27, 0.52, 0.16);
  return g;
}

export function mug() {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xe9e4d4, roughness: 0.4 });
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.1, 14, 1, true), m); g.add(cup);
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.036, 14), m); bottom.rotation.x = Math.PI / 2; bottom.position.y = -0.05; g.add(bottom);
  const cof = new THREE.Mesh(new THREE.CircleGeometry(0.039, 14), new THREE.MeshStandardMaterial({ color: 0x2a160b, roughness: 0.2 })); cof.rotation.x = -Math.PI / 2; cof.position.y = 0.035; g.add(cof);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.007, 6, 12, Math.PI), m); handle.rotation.z = -Math.PI / 2; handle.position.x = 0.042; g.add(handle);
  return g;
}

/* ---------- the rescue helicopter ---------- */
export function helicopter() {
  const g = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: 0xc8202a, roughness: 0.45, metalness: 0.2 }), white = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.6 }), glass = new THREE.MeshStandardMaterial({ color: 0x223344, roughness: 0.1, metalness: 0.6, transparent: true, opacity: 0.8 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), red); body.scale.set(1.25, 1.15, 2.6); g.add(body);
  const stripe = new THREE.Mesh(new THREE.SphereGeometry(1.01, 20, 6, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.12), white); stripe.scale.copy(body.scale); g.add(stripe);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), glass); nose.scale.set(1.1, 0.95, 1.4); nose.rotation.x = Math.PI / 2; nose.position.set(0, 0.15, 1.5); g.add(nose);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, 5, 10), red); boom.rotation.x = Math.PI / 2; boom.position.set(0, 0.35, -4.4); g.add(boom);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.5, 0.9), white); fin.position.set(0, 1.0, -6.8); fin.rotation.x = -0.3; g.add(fin);
  const tail = new THREE.Group(); tail.position.set(0.18, 1.1, -6.9);
  for (const a of [0, Math.PI / 2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.1, 0.1), dark); b.rotation.x = a; tail.add(b); }
  g.add(tail);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.6, 8), dark); mast.position.y = 1.35; g.add(mast);
  const rotor = new THREE.Group(); rotor.position.y = 1.68;
  for (let k = 0; k < 2; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.04, 0.32), dark); b.rotation.y = k * Math.PI / 2; rotor.add(b); }
  const blur = new THREE.Mesh(new THREE.CircleGeometry(5.6, 32), new THREE.MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }));
  blur.rotation.x = -Math.PI / 2; rotor.add(blur); g.add(rotor);
  for (const x of [-1, 1]) {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.6, 8), dark); skid.rotation.x = Math.PI / 2; skid.position.set(x * 1.05, -1.35, 0.2); g.add(skid);
    for (const z of [-0.7, 1.0]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6), dark); s.position.set(x * 0.98, -1.1, z); s.rotation.z = x * 0.3; g.add(s); }
  }
  const lamp = new THREE.SpotLight(0xffffff, 0, 60, 0.5, 0.5, 1); lamp.position.set(0, -1.1, 1.5); lamp.target.position.set(0, -20, 2); g.add(lamp, lamp.target);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2020 })); beacon.position.set(0, 1.25, -1.6); g.add(beacon);
  // the hoist line and a rescuer on a litter
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1, 5), dark); line.position.set(1.3, -1, 0.4); g.add(line);
  const litter = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 2.0), new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.7 })); g.add(litter);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return {
    group: g, rotor, tail, lamp, beacon, line, litter,
    hoist(len) { line.scale.y = Math.max(0.01, len); line.position.y = -1.3 - len / 2; litter.position.set(1.3, -1.4 - len, 0.4); litter.visible = len > 0.3; },
    spin(dt, t, night) { rotor.rotation.y += dt * 28; tail.rotation.x += dt * 40; beacon.visible = Math.sin(t * 9) > 0; lamp.intensity = night > 0.3 ? 250 : 0; },
    dispose() { g.removeFromParent(); g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  };
}
export const RESCUE = {
  challenge: [
    'A broken wrist, a lot of bruises and a very long talk with a nurse about watching where you step.',
    'A sprained ankle and two cracked ribs. The doctor says walk, slowly, when it stops hurting to breathe.',
    'A twisted knee and a cut that needed stitches. The search and rescue crew sign your cast.'
  ],
  peaceful: [
    'Nothing broken, just bruises and a story you will be telling for years.',
    'A sore shoulder and a lot of embarrassment. The crew were very kind about it.'
  ]
};
