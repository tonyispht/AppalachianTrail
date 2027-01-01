// Walking, running and standing, made from joint-angle curves of real gait, with poles planted in rhythm.
import * as THREE from 'three';
import { strike } from './pose.js';

const R = Math.PI / 180;
// periodic curve through [phase, value] keys (Catmull-Rom)
function curve(keys) {
  const k = keys.slice(0, -1), n = k.length;
  return (p) => {
    p = ((p % 1) + 1) % 1;
    let i = 0; while (i < n - 1 && k[i + 1][0] <= p) i++;
    const a = k[(i - 1 + n) % n], b = k[i], c = k[(i + 1) % n], d = k[(i + 2) % n];
    const span = ((c[0] - b[0]) + 1) % 1 || 1, t = (((p - b[0]) % 1) + 1) % 1 / span;
    const t2 = t * t, t3 = t2 * t;
    return 0.5 * (2 * b[1] + (-a[1] + c[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t2 + (-a[1] + 3 * b[1] - 3 * c[1] + d[1]) * t3);
  };
}
const WALK = {
  hip: curve([[0, 25], [0.12, 21], [0.3, 7], [0.5, -11], [0.6, -7], [0.75, 14], [0.88, 27], [1, 25]]),
  knee: curve([[0, 4], [0.13, 17], [0.3, 7], [0.45, 6], [0.6, 37], [0.72, 61], [0.85, 30], [0.95, 6], [1, 4]]),
  ankle: curve([[0, 0], [0.08, -8], [0.3, 6], [0.48, 11], [0.6, -16], [0.7, -4], [0.85, 3], [1, 0]]),
  toe: curve([[0, 0], [0.45, 8], [0.58, 28], [0.68, 4], [0.8, 0], [1, 0]])
};
const RUN = {
  hip: curve([[0, 33], [0.15, 18], [0.35, -12], [0.45, -18], [0.6, 6], [0.8, 46], [0.9, 40], [1, 33]]),
  knee: curve([[0, 20], [0.15, 40], [0.35, 18], [0.45, 22], [0.62, 95], [0.74, 108], [0.86, 60], [0.95, 25], [1, 20]]),
  ankle: curve([[0, 4], [0.15, 16], [0.33, -24], [0.45, -18], [0.62, 2], [0.8, 10], [1, 4]]),
  toe: curve([[0, 0], [0.3, 22], [0.42, 6], [1, 0]])
};
// breaststroke, one cycle: arms reach ahead, sweep wide, tuck under the chest; the legs draw up like a frog's and kick as the arms shoot forward
const SWIM = {
  arm: curve([[0, 149], [0.12, 147], [0.3, 124], [0.45, 80], [0.58, 60], [0.7, 98], [0.82, 138], [1, 149]]), wide: curve([[0, 3], [0.14, 8], [0.32, 52], [0.46, 44], [0.58, 10], [0.75, 4], [1, 3]]), elbow: curve([[0, 4], [0.2, 8], [0.36, 40], [0.5, 98], [0.6, 118], [0.74, 70], [0.86, 14], [1, 4]]),
  hip: curve([[0, 0], [0.4, 0], [0.55, 26], [0.68, 58], [0.78, 24], [0.88, 0], [1, 0]]), knee: curve([[0, 3], [0.38, 4], [0.52, 70], [0.66, 122], [0.78, 40], [0.88, 3], [1, 3]]), out: curve([[0, 1], [0.45, 2], [0.64, 26], [0.76, 34], [0.88, 4], [1, 1]])
};
const EU = new THREE.Euler();
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const axisQ = (q, axis, a) => q.setFromAxisAngle(axis, a);
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), M4 = new THREE.Matrix4();

export class Gait {
  constructor(p) {
    this.p = p; const B = this.B = p.bones, piv = p.piv;
    this.phase = Math.random(); this.wWalk = 0; this.wRun = 0; this.t = Math.random() * 10; this.look = 0;
    this.legLen = piv['thigh.L'].y - piv['foot.L'].y + 0.08;
    // arms hang from the A-pose they were modelled in
    this.arm = {};
    for (const s of ['L', 'R']) {
      const sg = s === 'L' ? 1 : -1, a = V1.subVectors(piv['forearm.' + s], piv['upperarm.' + s]).normalize();
      const want = V2.set(sg * 0.16, -1, 0.04).normalize();
      const hang = new THREE.Quaternion().setFromUnitVectors(a.clone(), want.clone());
      const elbowAxis = X.clone().applyQuaternion(hang.clone().invert());
      // the model's forearm is bent 40 degrees in its rest pose: straighten it first
      const fore = V3.subVectors(piv['hand.' + s], piv['forearm.' + s]).normalize();
      const foreFix = new THREE.Quaternion().setFromUnitVectors(fore.clone(), a.clone());
      const fingerDir = V3.subVectors(piv['finger3-1.' + s], piv['hand.' + s]).normalize().clone();
      const across = new THREE.Vector3().subVectors(piv['finger5-1.' + s], piv['finger2-1.' + s]).normalize();
      const curl = new THREE.Vector3().crossVectors(across, fingerDir).normalize().multiplyScalar(sg);
      const thumbDir = new THREE.Vector3().subVectors(piv['finger1-2.' + s], piv['finger1-1.' + s]).normalize();
      const thumbCurl = new THREE.Vector3().crossVectors(thumbDir, curl).normalize().cross(thumbDir).normalize();
      const knuck = new THREE.Vector3().addVectors(piv['finger2-1.' + s], piv['finger5-1.' + s]).multiplyScalar(0.5);
      const palm = new THREE.Vector3().crossVectors(fingerDir, curl).normalize().multiplyScalar(-sg);
      const grip = knuck.clone().lerp(piv['hand.' + s], 0.25).addScaledVector(palm, 0.028).sub(piv['hand.' + s]);
      this.arm[s] = { sg, hang, elbowAxis, foreFix, fingerDir, curl, thumbCurl, grip };
    }
    this.poles = p.poles;
    this.tips = [new THREE.Vector3(), new THREE.Vector3()];
  }
  // st: { speed (m/s along the ground), run (bool), grade, load (0..1), talk }
  // bend shoulder and elbow until the hand is at a place in the world (a few rounds of turning each joint towards it)
  reach(s, at, k = 1) {
    const B = this.p.bones, hand = B['hand.' + s], w = (this.rw ||= { a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), q: new THREE.Quaternion(), u: new THREE.Quaternion(), v: new THREE.Quaternion() });
    for (let n = 0; n < 7; n++) for (const name of ['forearm.', 'upperarm.']) { const b = B[name + s]; hand.updateWorldMatrix(true, false); b.getWorldPosition(w.a); hand.getWorldPosition(w.b).sub(w.a).normalize(); w.c.copy(at).sub(w.a).normalize(); w.q.setFromUnitVectors(w.b, w.c); if (k < 1) w.q.slerp(w.u.identity(), 1 - k); b.parent.getWorldQuaternion(w.u); w.v.copy(w.u).invert(); b.quaternion.premultiply(w.u).premultiply(w.q).premultiply(w.v); }
  }
  update(dt, st = {}) {
    const B = this.B, sp = st.speed || 0, run = !!st.run && sp > 0.3, h = this.legLen;
    this.t += dt;
    const tw = sp > 0.05 && !run ? 1 : 0, tr = run ? 1 : 0;
    this.wWalk += (tw - this.wWalk) * Math.min(1, dt * 5); this.wRun += (tr - this.wRun) * Math.min(1, dt * 5);
    const wM = Math.min(1, this.wWalk + this.wRun), wR = this.wRun / Math.max(1e-3, this.wWalk + this.wRun) || 0;
    // stride length grows with speed until it tops out; beyond that the legs just go faster
    const real = Math.min(sp, run ? 4.5 : 1.9), stride = run ? h * (1.9 + 0.35 * Math.max(0, real - 2.6)) : h * (0.95 + 0.42 * Math.min(1.7, real)) * Math.max(0.93, Math.min(1.12, Math.sqrt(0.96 / h))) * (this.p.look?.phys?.stride ?? 1);      // short legs step out a little further for their length, or a small hiker seems to hurry
    const amp = run ? 1 : Math.max(0.55, Math.min(1.15, stride / (1.55 * h)));
    if (sp > 0.02) this.phase = (this.phase + dt * sp / stride) % 1;
    const ph = this.phase;
    const lean = (run ? 9 : 3.5) * R * wM + (st.load || 0) * 6 * R + Math.max(-0.1, Math.min(0.25, st.grade || 0)) * 0.8 * wM;
    // the pelvis twists and drops as you walk; the legs cancel that so planted feet stay put instead of skating sideways
    const c2 = Math.cos(2 * Math.PI * ph), hipYaw = -4.5 * R * c2 * wM * (1 - wR * 0.4), hipRoll = (1 - wR) * 2 * R * Math.cos(2 * Math.PI * (ph - 0.3)) * wM;
    const pelvisInv = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, hipYaw, hipRoll, 'YXZ')).invert();
    // legs
    for (const [s, off] of [['L', 0], ['R', 0.5]]) {
      const p = ph + off, mix = (k) => (WALK[k](p) * (1 - wR) + RUN[k](p) * wR);
      const hip = mix('hip') * amp, knee = mix('knee') * (0.75 + 0.25 * amp), ank = mix('ankle'), toe = mix('toe');
      axisQ(B['thigh.' + s].quaternion, X, -(hip * wM + lean / R * 0.4) * R);
      B['thigh.' + s].quaternion.multiply(axisQ(qa, Z, (s === 'L' ? 1 : -1) * (-4.5 + (1 - wM) * 1.5) * R));
      B['shin.' + s].userData.ad = 1;
      B['thigh.' + s].quaternion.premultiply(pelvisInv);
      axisQ(B['shin.' + s].quaternion, X, (knee * wM + (1 - wM) * 3) * R);
      axisQ(B['foot.' + s].quaternion, X, (-ank * wM) * R);
      axisQ(B['toes.' + s].quaternion, X, (-toe * wM) * R);
    }
    // pelvis and spine
    const bobW = Math.cos(4 * Math.PI * (ph - 0.3)), bobR = Math.cos(4 * Math.PI * (ph - 0.45));
    const idleB = Math.sin(this.t * 1.7) * (1 - wM) * (this.p.look?.phys?.live ?? 1);
    const hips = B.hips;
    hips.position.copy(this.p.piv.hips);
    hips.position.y += wM * ((1 - wR) * (0.012 * bobW - 0.008) + wR * (0.03 * bobR - 0.035)) - (st.load || 0) * 0.01 * wM;
    hips.position.x += (1 - wM) * Math.sin(this.t * 0.4) * 0.008;
    hips.quaternion.setFromEuler(new THREE.Euler(lean * 0.35, hipYaw, hipRoll, 'YXZ'));
    const sp1 = new THREE.Euler(lean * 0.25 + idleB * 0.01, 2 * R * c2 * wM, -hipRoll * 0.7, 'YXZ');
    B.spine1.quaternion.setFromEuler(sp1); B.spine2.quaternion.setFromEuler(new THREE.Euler(lean * 0.2, 2.5 * R * c2 * wM, 0, 'YXZ'));
    B.spine3.quaternion.setFromEuler(new THREE.Euler(lean * 0.15 + idleB * 0.012, 3 * R * c2 * wM, 0, 'YXZ'));
    B.chest.quaternion.setFromEuler(new THREE.Euler(idleB * 0.01, 2 * R * c2 * wM, 0, 'YXZ'));
    // the head stays level and looks about now and then
    this.look += ((st.lookAt ?? (Math.sin(this.t * 0.23) * 0.5 + Math.sin(this.t * 0.61)) * (1 - wM) * 0.45 * (this.p.look?.phys?.live ?? 1)) - this.look) * Math.min(1, dt * 2);
    const gy = st.gaze ? st.gaze[0] : 0, gp = st.gaze ? st.gaze[1] : 0;     // where the player is looking: yaw, pitch (up +)
    B.neck.quaternion.setFromEuler(new THREE.Euler(-lean * 0.45 - gp * 0.4, this.look * 0.4 + gy * 0.45, 0, 'YXZ'));
    B.head.quaternion.setFromEuler(new THREE.Euler(-lean * 0.45 + (st.talk ? Math.sin(this.t * 3.1) * 0.04 : 0) - gp * 0.6, this.look * 0.6 + gy * 0.55 - 4 * R * c2 * wM, 0, 'YXZ'));
    // arms swing against the legs; poles add a deliberate reach
    const poles = this.p.stowed ? null : this.poles, swingAmp = (poles ? 0.75 : 0.6) * (1 - wR) + 1.0 * wR;
    for (const [s, off] of [['L', 0.5], ['R', 0]]) {
      const a = this.arm[s], legHip = WALK.hip(ph + off) * (1 - wR) + RUN.hip(ph + off) * wR;
      const swing = (legHip - 8) * swingAmp * wM * amp + (1 - wM) * (poles ? 8 : 2);
      const ab = (poles ? 6 : 3) + (st.load ? 4 : 0);
      const q = B['upperarm.' + s].quaternion;
      q.copy(a.hang);
      q.premultiply(axisQ(qa, X, -swing * R));
      q.premultiply(axisQ(qb, Z, a.sg * ab * R));
      const elbow = (poles ? 28 : 12) * (1 - wR) + 88 * wR + Math.max(0, swing) * (poles ? 0.7 : 0.4) * (1 - wR) + (1 - wM) * (poles ? 30 : 6);
      axisQ(B['forearm.' + s].quaternion, a.elbowAxis, -elbow * R).multiply(a.foreFix);
      B['clavicle.' + s].quaternion.setFromEuler(new THREE.Euler(0, a.sg * swing * 0.06 * R, a.sg * -2 * R));
      // hands: a loose fist, closed round the grip when there are poles
      const curl = poles ? 1.25 : 0.45 + wR * 0.6;
      for (let f = 1; f <= 5; f++) for (let k = 1; k <= 3; k++) {
        const b = B[`finger${f}-${k}.${s}`]; if (!b) continue;
        const amt = f === 1 ? curl * 0.3 : curl * (k === 1 ? 0.8 : k === 2 ? 1.05 : 0.75) * (1 + (f - 2) * 0.06);
        axisQ(b.quaternion, a.curl, amt);
      }
      axisQ(B['hand.' + s].quaternion, X, -0.1 - wR * 0.2);
    }
    const own = this.p.look; if (own?.pose) strike(this, own, (1 - wM) * (st.sit || st.squat || st.swim ? 0 : 1), !!poles);
    // squatting (over a cat hole, digging one): thighs up, knees folded, hips dropped, forearms on the knees
    this.sq = (this.sq || 0) + ((st.squat || 0) - (this.sq || 0)) * Math.min(1, dt * 4);
    const q = this.sq;
    if (q > 0.002) {
      for (const s of ['L', 'R']) {
        const sg = s === 'L' ? 1 : -1;
        B['thigh.' + s].quaternion.slerp(axisQ(qa, X, -112 * R).multiply(axisQ(qb, Z, sg * -14 * R)), q);
        B['shin.' + s].quaternion.slerp(axisQ(qa, X, 128 * R), q);
        B['foot.' + s].quaternion.slerp(axisQ(qa, X, -16 * R), q);
        B['upperarm.' + s].quaternion.slerp(this.arm[s].hang.clone().premultiply(axisQ(qa, X, -55 * R)), q);
        B['forearm.' + s].quaternion.slerp(axisQ(qa, this.arm[s].elbowAxis, -70 * R).multiply(this.arm[s].foreFix), q);
      }
      hips.position.y -= q * h * 0.56; hips.position.z -= q * h * 0.08;
      B.spine1.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler((st.dig ? 40 : 24) * R, 0, 0)), q * 0.8);
      B.neck.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(-18 * R + (st.dig ? 26 * R : 0), 0, 0)), q * 0.7);
      if (st.dig && st.reach) { this.reach('R', st.reach, q); if (st.reachL) this.reach('L', st.reachL, q); }      // the hand goes where the tool is
    } else if (st.reach) { this.reach('R', st.reach, this.arK = Math.min(1, (this.arK || 0) + dt * 4)); if (st.reachL) this.reach('L', st.reachL, this.arK); } else this.arK = 0;      // standing: throwing a line over a limb
    // in bed, on your back: hands folded on the belly, toes pointed inside the bag
    if (st.bed) {
      const c = (this.bedP ||= new THREE.Vector3());
      if (st.bed === 2) { for (const s of ['L', 'R']) B['thigh.' + s].quaternion.copy(axisQ(qa, X, -21 * R)); B.spine1.quaternion.setFromEuler(new THREE.Euler(17 * R, 0, 0)); B.spine3.quaternion.setFromEuler(new THREE.Euler(12 * R, 0, 0)); }      // a hammock bends you in the middle
      for (const s of ['L', 'R']) {
        const sg = s === 'L' ? 1 : -1; B['foot.' + s].quaternion.copy(axisQ(qa, X, 48 * R));
        B['upperarm.' + s].quaternion.copy(this.arm[s].hang); B['forearm.' + s].quaternion.copy(axisQ(qa, this.arm[s].elbowAxis, -75 * R).multiply(this.arm[s].foreFix));
        hips.updateWorldMatrix(true, false); this.reach(s, hips.localToWorld(c.set(sg * 0.075, s === 'L' ? 0.2 : 0.16, 0.125)));
      }
    }
    // sitting in a chair: thighs forward, shins down, hips lowered until the feet are flat on the ground; the right arm can hold a mug
    this.sit = (this.sit || 0) + ((st.sit || 0) - (this.sit || 0)) * Math.min(1, dt * 4);
    const qs = this.sit;
    if (qs > 0.002) {
      for (const s of ['L', 'R']) {
        const sg = s === 'L' ? 1 : -1;
        B['thigh.' + s].quaternion.slerp(axisQ(qa, X, -88 * R).multiply(axisQ(qb, Z, sg * -7 * R)), qs);
        B['shin.' + s].quaternion.slerp(axisQ(qa, X, 92 * R), qs);
        B['foot.' + s].quaternion.slerp(axisQ(qa, X, -4 * R), qs);
      }
      const G = this.p.group, foot = B['foot.L']; this.p.rig.updateMatrixWorld(true);
      foot.getWorldPosition(V2); G.getWorldPosition(V3);
      this.ankle = this.ankle ?? 0.09;
      hips.position.y -= qs * Math.max(0, (V2.y - V3.y) - this.ankle);
      B.spine1.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(-4 * R, 0, 0)), qs * 0.8);
      const L = this.arm.L;                                                  // left hand rests on the thigh
      B['upperarm.L'].quaternion.slerp(L.hang.clone().premultiply(axisQ(qa, X, -22 * R)), qs);
      B['forearm.L'].quaternion.slerp(axisQ(qa, L.elbowAxis, -62 * R).multiply(L.foreFix), qs);
      if (st.play) {                                                        // a ukulele across the chest: the right hand strums, the left holds the neck
        const Rr = this.arm.R, w = Math.sin(this.t * 9) * 7;
        B['upperarm.R'].quaternion.slerp(Rr.hang.clone().premultiply(axisQ(qa, X, -16 * R)).premultiply(axisQ(qb, Y, 40 * R)), qs); B['forearm.R'].quaternion.slerp(axisQ(qa, Rr.elbowAxis, -(92 + w) * R).multiply(Rr.foreFix), qs);
        B['upperarm.L'].quaternion.slerp(L.hang.clone().premultiply(axisQ(qa, X, -30 * R)).premultiply(axisQ(qb, Y, 4 * R)), qs); B['forearm.L'].quaternion.slerp(axisQ(qa, L.elbowAxis, -92 * R).multiply(L.foreFix), qs); for (let f = 2; f <= 5; f++) for (let k = 1; k <= 3; k++) { const b = B[`finger${f}-${k}.L`]; if (b) b.quaternion.slerp(axisQ(qa, L.curl, 0.75), qs); }
      } else if (st.coffee != null) {                                               // right hand holds the mug near the chest, sipping now and then
        const Rr = this.arm.R;
        B['upperarm.R'].quaternion.slerp(Rr.hang.clone().premultiply(axisQ(qa, X, -28 * R)), qs);
        B['forearm.R'].quaternion.slerp(axisQ(qa, Rr.elbowAxis, -(96 + st.coffee * 34) * R).multiply(Rr.foreFix), qs);
      } else {                                                                // or rests on the other thigh
        const Rr = this.arm.R;
        B['upperarm.R'].quaternion.slerp(Rr.hang.clone().premultiply(axisQ(qa, X, -24 * R)), qs);
        B['forearm.R'].quaternion.slerp(axisQ(qa, Rr.elbowAxis, -58 * R).multiply(Rr.foreFix), qs);
      }
    }
    // swimming: level in the water while you make way, upright and sculling when you stop (st.swim 0..1)
    this.sw = (this.sw || 0) + ((st.swim || 0) - (this.sw || 0)) * Math.min(1, dt * 3.5); this.fl = (this.fl || 0) + ((sp > 0.05 ? 1 : 0) - (this.fl || 0)) * Math.min(1, dt * 2.2);
    if (this.sw > 0.002) {
      const w = this.sw, F = this.fl, p = this.swP = ((this.swP || 0) + dt * (0.38 + 0.2 * Math.min(1.5, sp))) % 1, tr = this.t * 2.6, up = Math.exp(-((p - 0.5) ** 2) / 0.02), pit = (12 + (70 - up * 13) * F) * R;
      hips.position.y += w * F * up * 0.05; hips.quaternion.slerp(qa.setFromEuler(EU.set(pit, 0, 0, 'YXZ')), w); B.spine1.quaternion.slerp(qa.setFromEuler(EU.set(-5 * R * F, 0, 0)), w); B.spine2.quaternion.slerp(qa.setFromEuler(EU.set(-6 * R * F, 0, 0)), w); B.spine3.quaternion.slerp(qa.setFromEuler(EU.set(-7 * R * F, 0, 0)), w); B.chest.quaternion.slerp(qa.setFromEuler(EU.set(-6 * R * F, 0, 0)), w);
      B.neck.quaternion.slerp(qa.setFromEuler(EU.set((-26 * F - 4) * R - gp * 0.3, gy * 0.4, 0, 'YXZ')), w); B.head.quaternion.slerp(qa.setFromEuler(EU.set((-(22 + up * 6) * F - 5) * R - gp * 0.4, gy * 0.5, 0, 'YXZ')), w);
      for (const s of ['L', 'R']) {
        const a = this.arm[s], o = s === 'L' ? 0 : Math.PI, sc = Math.sin(tr + o * 0.12), eb = Math.sin(tr * 1.25 + o);
        const arm = SWIM.arm(p) * F + (42 + 6 * sc) * (1 - F), wide = SWIM.wide(p) * F + (34 + 20 * sc) * (1 - F), el = SWIM.elbow(p) * F + 34 * (1 - F), hip = SWIM.hip(p) * F + (30 + 24 * eb) * (1 - F), kn = SWIM.knee(p) * F + (52 - 30 * eb) * (1 - F), out = SWIM.out(p) * F + 14 * (1 - F);
        B['upperarm.' + s].quaternion.slerp(qb.copy(a.hang).premultiply(axisQ(qa, X, -arm * R)).premultiply(axisQ(qa, Z, a.sg * wide * R)), w); B['forearm.' + s].quaternion.slerp(axisQ(qb, a.elbowAxis, -el * R).multiply(a.foreFix), w); axisQ(qa, X, 0.05); B['hand.' + s].quaternion.slerp(qa, w);
        B['thigh.' + s].quaternion.slerp(axisQ(qb, X, -hip * R).multiply(axisQ(qa, Z, -a.sg * -out * R)), w); B['shin.' + s].quaternion.slerp(axisQ(qa, X, kn * R), w); B['foot.' + s].quaternion.slerp(axisQ(qa, X, (38 * F * (1 - SWIM.out(p) / 40)) * R), w);
        for (let f = 1; f <= 5; f++) for (let k = 1; k <= 3; k++) { const b = B[`finger${f}-${k}.${s}`]; if (b) b.quaternion.slerp(axisQ(qa, a.curl, 0.12), w); }
      }
    }
    if (poles) for (const m of poles.meshes) m.visible = this.sw < 0.35;      // strapped to the pack
    // a selfie: the right arm stretched out towards the lens
    if (st.selfie) { if (poles) for (const m of poles.meshes) m.visible = false; const a = this.arm.R; B['upperarm.R'].quaternion.copy(a.hang).premultiply(axisQ(qa, X, -76 * R)).premultiply(axisQ(qb, Z, a.sg * -10 * R)); B['forearm.R'].quaternion.copy(axisQ(qa, a.elbowAxis, -14 * R).multiply(a.foreFix)); }
    // cheering: both arms overhead, pumping a little
    this.ch = (this.ch || 0) + ((st.cheer || 0) - (this.ch || 0)) * Math.min(1, dt * 6);
    if (this.ch > 0.002) for (const s of ['L', 'R']) {
      const a = this.arm[s], w = Math.sin(this.t * 5 + (s === 'L' ? 0 : 1.3)) * 9;
      B['upperarm.' + s].quaternion.slerp(a.hang.clone().premultiply(axisQ(qa, X, (-158 + w) * R)).premultiply(axisQ(qb, Z, a.sg * -14 * R)), this.ch);
      B['forearm.' + s].quaternion.slerp(axisQ(qa, a.elbowAxis, -(22 + w) * R).multiply(a.foreFix), this.ch);
    }
    this.p.rig.updateMatrixWorld(true);
    if (poles && q < 0.3 && this.ch < 0.3 && this.sw < 0.35) this.placePoles(ph, wM, wR, stride);
  }
  placePoles(ph, wM, wR, stride) {
    const P = this.p, G = P.group, len = this.poles.len;
    G.updateMatrixWorld();
    const inv = M4.copy(G.matrixWorld).invert();
    ['L', 'R'].forEach((s, i) => {
      const pole = this.poles.meshes[i], hand = P.bones['hand.' + s], a = this.arm[s];
      // grip sits in the palm, a little toward the fingers
      hand.getWorldPosition(V2); V3.copy(a.grip).applyQuaternion(hand.getWorldQuaternion(qa)); V2.add(V3);
      V2.applyMatrix4(inv);
      // tip: planted while the opposite foot is down, then swung forward
      const p = ((ph + (s === 'L' ? 0 : 0.5)) % 1);
      const stance = p < 0.55, u = stance ? p / 0.55 : (p - 0.55) / 0.45;
      const reach = stride * 0.42 * wM;
      let tz = stance ? reach * (0.5 - u) * 1.2 + 0.12 : reach * (-0.6 + u * 1.1) + 0.12, ty = stance ? 0 : Math.sin(u * Math.PI) * 0.1 * wM;
      if (wM < 0.5) { tz = 0.12 + (wM * 2) * tz; }
      const tip = V3.set(a.sg * (0.2 + wR * 0.05), ty, tz * (1 - wR * 0.6));
      if (wR > 0.5) tip.set(V2.x + a.sg * 0.05, V2.y - len * 0.9, V2.z - 0.25);
      pole.position.copy(V2);
      const dir = tip.sub(V2).normalize();
      pole.quaternion.setFromUnitVectors(Y, dir.negate());
    });
  }
}
