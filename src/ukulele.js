// The ukulele: the instrument itself, a plucked-string sound and a few tunes. Yours, or one at the shelter fire. Same file for every trail.
// "Oh! Susanna" (1848) and "New Britain" (1829, the tune of Amazing Grace) are old enough to belong to everybody; the other tunes were written for the game.
import * as THREE from 'three';

let geo = null;
export function ukeMesh() {          // the neck runs along +x from the middle of the body, the strings face +z
  if (!geo) {
    const s = new THREE.Shape(), P = [[-0.115, 0], [-0.105, 0.062], [-0.06, 0.082], [-0.01, 0.062], [0.01, 0.05], [0.03, 0.054], [0.07, 0.062], [0.105, 0.04], [0.118, 0]];
    s.moveTo(P[0][0], 0); s.splineThru([...P.slice(1), ...P.slice(1, -1).reverse().map(([x, y]) => [x, -y]), P[0]].map(([x, y]) => new THREE.Vector2(x, y)));
    geo = { body: new THREE.ExtrudeGeometry(s, { depth: 0.052, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 20 }), hole: new THREE.CircleGeometry(0.025, 20), neck: new THREE.BoxGeometry(0.21, 0.034, 0.018), head: new THREE.BoxGeometry(0.075, 0.05, 0.014), bridge: new THREE.BoxGeometry(0.014, 0.06, 0.007), string: new THREE.BoxGeometry(0.345, 0.0012, 0.0012), peg: new THREE.CylinderGeometry(0.005, 0.005, 0.024, 7) };
    geo.body.translate(0, 0, -0.052);
  }
  const M = (c, r = 0.55) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), wood = M(0xb07a43, 0.42), dark = M(0x3b2616), pale = M(0xe9e4d4, 0.4), g = new THREE.Group(), add = (k, m, x, y, z) => { const o = new THREE.Mesh(geo[k], m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  add('body', wood, 0, 0, 0); add('hole', dark, 0.035, 0, 0.0052); add('neck', dark, 0.215, 0, 0); add('head', wood, 0.35, 0, -0.004); add('bridge', dark, -0.055, 0, 0.007);
  for (let i = 0; i < 4; i++) add('string', pale, 0.12, (i - 1.5) * 0.0085, 0.0115); for (const y of [-1, 1]) for (const x of [0.335, 0.365]) add('peg', pale, x, y * 0.034, -0.004);
  return g;
}
// lies between the two hands: the body at the strumming hand, the neck out past the fretting one (called after person.update)
const A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M4 = new THREE.Matrix4();
export function holdUke(p, on) {
  if (!on) { if (p.uke) p.uke.visible = false; return; }
  if (!p.uke) p.uke = ukeMesh(); if (p.uke.parent !== p.group) p.group.add(p.uke); p.uke.visible = true; p.group.updateMatrixWorld(true);
  const at = (s, v) => { p.bones['hand.' + s].getWorldPosition(v); return p.group.worldToLocal(v.add(B.copy(p.gait.arm[s].grip).applyQuaternion(p.bones['hand.' + s].getWorldQuaternion(Q)))); };
  const r = at('R', A).clone(), l = at('L', X).clone(); X.copy(l).sub(r).normalize(); Z.set(0, 0.12, 1); Y.crossVectors(Z, X).normalize(); Z.crossVectors(X, Y).normalize();
  p.uke.quaternion.setFromRotationMatrix(M4.makeBasis(X, Y, Z)); p.uke.position.copy(l).addScaledVector(X, -0.27).addScaledVector(Z, -0.025).addScaledVector(Y, 0.012);
}

/* ---------- tunes ---------- */
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, hz = (n) => 440 * 2 ** ((n - 69) / 12), midi = (s) => 12 * (+s.slice(-1) + 1) + N[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0);
export const CHORDS = { C: [67, 60, 64, 72], Am: [69, 60, 64, 69], F: [69, 60, 65, 69], G7: [67, 62, 65, 71], Dm: [69, 62, 65, 69], Em: [67, 64, 67, 71] };
const tune = (s) => s.trim().split(/\s+/).map((w) => { const [n, d] = w.split(':'); return [n === '-' ? null : midi(n), +d]; });
const strums = (s, beats, pat) => s.trim().split(/\s+/).flatMap((c) => pat.map(([at, up]) => ({ c, at, up, len: beats })));
export const SONGS = {
  susanna: { n: '🪕 Oh! Susanna', bpm: 168, beats: 4, mel: tune('C4:.5 D4:.5 E4:1 G4:1 G4:1.5 A4:.5 G4:1 E4:1 C4:1.5 D4:.5 E4:1 E4:1 D4:1 C4:1 D4:3 C4:.5 D4:.5 E4:1 G4:1 G4:1.5 A4:.5 G4:1 E4:1 C4:1.5 D4:.5 E4:1 E4:1 D4:1 D4:1 C4:4 F4:2 F4:2 A4:1 A4:2 A4:1 G4:1 G4:1 E4:1 C4:1 D4:3 C4:.5 D4:.5 E4:1 G4:1 G4:1.5 A4:.5 G4:1 E4:1 C4:1.5 D4:.5 E4:1 E4:1 D4:1 D4:1 C4:3'), up: 1, ch: 'C C C G7 C C G7 C F F C G7 C C G7 C', pat: [[0, 0], [2, 0], [3, 1]] },
  grace: { n: '🎶 Amazing Grace', bpm: 84, beats: 3, mel: tune('G4:1 C5:2 E5:.5 C5:.5 E5:2 D5:1 C5:2 A4:1 G4:2 G4:1 C5:2 E5:.5 C5:.5 E5:2 D5:1 G5:5 E5:1 G5:2 E5:.5 C5:.5 E5:2 D5:1 C5:2 A4:1 G4:2 G4:1 C5:2 E5:.5 C5:.5 E5:2 D5:1 C5:5'), up: 1, ch: 'C C F C C C G7 G7 C C F C C G7 C C', pat: [[0, 0], [1, 1], [2, 1]] },
  tarp: { n: '🌧️ Rain on the Tarp', bpm: 96, beats: 4, mel: tune('E4:1 G4:.5 A4:.5 C5:2 A4:1 G4:.5 E4:.5 G4:2 F4:1 A4:.5 C5:.5 A4:2 G4:1.5 D4:.5 E4:2 E4:1 G4:.5 A4:.5 C5:1 D5:1 E5:1 D5:.5 C5:.5 A4:2 F4:1 A4:.5 G4:.5 F4:1 D4:1 C4:4'), ch: 'Am C F C Am Am F C', pat: [[0, 0], [1, 1], [1.5, 1], [2.5, 1], [3, 0]] },
  miles: { n: '🥾 Twelve More Miles', bpm: 132, beats: 4, mel: tune('G4:.5 G4:.5 C5:1 E5:.5 D5:.5 C5:1 A4:.5 A4:.5 C5:1 A4:2 F4:.5 A4:.5 C5:1 C5:.5 A4:.5 G4:1 E4:1 D4:3 G4:.5 G4:.5 C5:1 E5:.5 D5:.5 C5:1 A4:1 C5:.5 D5:.5 E5:2 D5:1 B4:.5 D5:.5 C5:4'), ch: 'C F F G7 C Am G7 C', pat: [[0, 0], [1, 0], [1.5, 1], [2.5, 1], [3, 0], [3.5, 1]] }
};
export function strum(audio, name, { vol = 0.5, pan = 0, up = false, delay = 0 } = {}) { const c = CHORDS[name], L = up ? [...c].reverse() : c; L.forEach((n, i) => audio.pluck?.(hz(n), delay + i * 0.014, vol * (0.8 + 0.2 * Math.random()), pan)); }
// queues one time through a song; returns how many seconds it lasts
export function playSong(audio, id, { vol = 0.5, pan = 0 } = {}) {
  const s = SONGS[id], b = 60 / s.bpm; let t = 0.1; for (const [n, d] of s.mel) { if (n !== null) audio.pluck?.(hz(n), t, vol, pan); t += d * b; }
  const off = 0.1 + (s.up || 0) * b; s.ch.trim().split(/\s+/).forEach((c, i) => { for (const [at, up] of s.pat) { const w = off + (i * s.beats + at) * b; if (w < t - 0.2) strum(audio, c, { vol: vol * 0.32, pan, up: !!up, delay: w }); } });
  strum(audio, 'C', { vol: vol * 0.5, pan, delay: t }); return t + 1.6;
}
