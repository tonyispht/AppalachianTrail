// How a hiker stands (sliders from Born To Live), how lively they are and how much hair, cloth and body move.
import * as THREE from 'three';
// [key, label, least, most, usual]
export const POSE = [['headTurn', 'Head turn', -1, 1, 0], ['headTilt', 'Head tilt', -1, 1, 0], ['headNod', 'Head nod', -1, 1, 0], ['spineBend', 'Lean', -1, 1, 0], ['spineTwist', 'Torso twist', -1, 1, 0], ['armDown', 'Arms down', -1, 1, 0.82], ['armFwd', 'Arms forward', -1, 1, -0.08], ['elbow', 'Elbow bend', -0.35, 1, -0.24], ['twistArm', 'Palm turn', -1, 1, 0.3], ['fingers', 'Finger curl', 0, 1, 0.16], ['stance', 'Leg spread', -0.5, 1, -0.28]];
export const PHYS = [['live', 'Liveliness', 0.3, 1.8, 1], ['stride', 'Stride length', 0.5, 1.25, 1], ['body', 'Body physics', 0, 1.6, 0.8], ['hair', 'Hair physics', 0, 1.6, 1], ['cloth', 'Clothing physics', 0, 1.6, 1]];
const clean = (list) => (o) => { if (!o || typeof o !== 'object') return null; const out = {}; for (const [k, , a, b, d] of list) { const v = o[k]; if (typeof v === 'number' && Number.isFinite(v)) { const x = Math.round(Math.min(b, Math.max(a, v)) * 1000) / 1000; if (x !== d) out[k] = x; } } return Object.keys(out).length ? out : null; };
export const cleanPose = clean(POSE), cleanPhys = clean(PHYS);
const DEF = Object.fromEntries(POSE.map((p) => [p[0], p[4]])), q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), turn = (b, ax, a) => { if (b && a) b.quaternion.premultiply(q.setFromAxisAngle(ax, a)); };
// added on top of the gait: the head and back a little while walking, arms and legs only while standing (still 0..1)
export function strike(g, look, still, poles) {
  const P = look?.pose; if (!P) return; const B = g.B, d = (k) => (P[k] ?? DEF[k]) - DEF[k], h = 0.35 + 0.65 * still;
  turn(B.neck, Y, d('headTurn') * 0.45 * h); turn(B.head, Y, d('headTurn') * 0.55 * h); turn(B.neck, Z, -d('headTilt') * 0.24 * h); turn(B.head, Z, -d('headTilt') * 0.3 * h); turn(B.neck, X, -d('headNod') * 0.24 * h); turn(B.head, X, -d('headNod') * 0.3 * h);
  for (const s of ['spine1', 'spine2', 'spine3', 'chest']) { turn(B[s], X, d('spineBend') * 0.1 * h); turn(B[s], Y, d('spineTwist') * 0.14 * h); }
  if (still < 0.02) return;
  for (const s of ['L', 'R']) {
    const a = g.arm[s], w = still, st = d('stance') * 0.32 * w;
    if (!poles) { turn(B['upperarm.' + s], X, -d('armFwd') * 0.7 * w); turn(B['upperarm.' + s], Z, a.sg * -d('armDown') * 0.8 * w); turn(B['forearm.' + s], a.elbowAxis, -Math.max(0, d('elbow')) * 1.9 * w); turn(B['hand.' + s], Y, a.sg * d('twistArm') * 0.9 * w); const c = d('fingers'); if (c) for (let f = 2; f <= 5; f++) for (let k = 1; k <= 3; k++) turn(B[`finger${f}-${k}.${s}`], a.curl, c * w); }
    turn(B['thigh.' + s], Z, a.sg * st); turn(B['foot.' + s], Z, -a.sg * st);
  }
}
