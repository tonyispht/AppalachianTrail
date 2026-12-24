// Secondary motion for a hiker: hair, ponytails, braids, beards, breasts and loose clothing.
// The body's own acceleration (the walking bob, starts, stops and turns) drives a few damped springs. Each spring
// moves vertices that are weighted by how free they are: strand tips more than roots, hems more than the chest.
// Everything is computed in the hiker's own frame (+z forward), so it works for the player and for other hikers.
import * as THREE from 'three';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

class Spring {
  // w: natural frequency (rad/s), z: damping ratio, gain: how much of the body's acceleration it feels,
  // drag: how much steady velocity pushes it back, lo/hi: per-axis limits in metres
  constructor(w, z, gain, drag, lo, hi) { Object.assign(this, { w, z, gain, drag, lo, hi }); this.s = [0, 0, 0]; this.v = [0, 0, 0]; }
  step(dt, a, vel) {
    const n = Math.min(8, Math.ceil(dt / 0.007)), h = dt / n, w2 = this.w * this.w, c2 = 2 * this.z * this.w;
    for (let k = 0; k < n; k++) for (let c = 0; c < 3; c++) {
      const acc = -a[c] * this.gain - vel[c] * this.drag - w2 * this.s[c] - c2 * this.v[c];
      this.v[c] += acc * h; this.s[c] += this.v[c] * h;
      if (this.s[c] > this.hi[c]) { this.s[c] = this.hi[c]; this.v[c] = Math.min(0, this.v[c]); }
      if (this.s[c] < this.lo[c]) { this.s[c] = this.lo[c]; this.v[c] = Math.max(0, this.v[c]); }
    }
  }
}

// springs by what they move: [w, zeta, gain, drag, lo[x,y,z], hi[x,y,z]]
const SPRINGS = {
  hair: [9, 0.28, 0.7, 0.3, [-0.05, -0.03, -0.07], [0.05, 0.04, 0.012]],
  tail: [11, 0.2, 0.9, 0.35, [-0.07, -0.05, -0.1], [0.07, 0.05, 0.03]],
  braid: [10, 0.22, 0.8, 0.3, [-0.06, -0.04, -0.09], [0.06, 0.05, 0.02]],
  beard: [12, 0.3, 0.7, 0.2, [-0.03, -0.035, -0.012], [0.03, 0.03, 0.04]],
  breast: [16, 0.16, 1.4, 0, [-0.008, -0.02, -0.012], [0.008, 0.02, 0.014]],
  buttL: [21, 0.24, 1.4, 0, [-0.005, -0.013, -0.008], [0.005, 0.013, 0.008]],
  buttR: [23, 0.24, 1.6, 0, [-0.005, -0.013, -0.008], [0.005, 0.013, 0.008]],
  cloth: [8, 0.4, 0.6, 0.45, [-0.03, -0.03, -0.045], [0.03, 0.03, 0.03]]
};
const SWAY_KIND = { 'hair-curtain': 'hair', ponytail: 'tail', braid: 'braid', 'beard-hang': 'beard' };

export class Physics {
  constructor(person, look) {
    this.p = person; this.look = look; this.t = 0; this.sp = {}; this.sway = []; this.soft = [];
    const ph = look.phys || {}, much = (k) => (/^(breast|butt)/.test(k) ? (ph.body ?? 0.8) / 0.8 : k === 'cloth' ? ph.cloth ?? 1 : ph.hair ?? 1);
    const spring = (k) => { if (!this.sp[k]) { const [w, z, g, d, lo, hi] = SPRINGS[k], m = much(k), l = Math.min(1.5, m); this.sp[k] = new Spring(w, z, g * m, d * m, lo.map((x) => x * l), hi.map((x) => x * l)); } return this.sp[k]; };
    // hanging strands: weight by distance along the strand (the texture v coordinate runs root to tip)
    person.group.traverse((o) => {
      const kind = SWAY_KIND[o.name]; if (!kind || !o.isMesh) return;
      const pos = o.geometry.attributes.position, uv = o.geometry.attributes.uv, hw = o.geometry.attributes.hw, hs = o.geometry.attributes.hs?.array, w = new Float32Array(pos.count);
      for (let i = 0; i < pos.count; i++) w[i] = hw ? Math.pow(hw.getX(i), 1.5) : Math.pow(clamp((1 - uv.getY(i)) / 0.97, 0, 1), 1.5);   // draped hair: still on the scalp
      const idx = []; for (let i = 0; i < pos.count; i++) if (w[i] > 0.002) idx.push(i); if (idx.length) this.sway.push({ hs, pos, rest: Float32Array.from(pos.array), w, idx: Uint32Array.from(idx), spring: spring(kind), phase: Math.random() * 6.28, kind });
    });
    this.buildSoft(spring);
    this.init = false;
  }
  // vertices of the body and its clothes that may move
  buildSoft(spring) {
    const P = this.p, look = this.look, piv = P.piv, D = P.D, body = P.P;
    if (!piv || !body) return;
    const female = look.sex === 'f' && (look.age ?? 30) >= 18, bra = female && !look.braless;
    // breast centres on this body: the body vertex nearest the neutral nipple
    const tips = [];
    if (female && D) {
      const NP = D.neutral, NB = D.NB;
      for (const sx of [-1, 1]) {
        let best = -1, bd = 9;
        for (let i = 0; i < NB; i++) { const d = Math.hypot(NP[i * 3] - sx * 0.104, NP[i * 3 + 1] - 0.392, NP[i * 3 + 2] - 0.148); if (d < bd) { bd = d; best = i; } }
        if (best >= 0) tips.push([body[best * 3], body[best * 3 + 1], body[best * 3 + 2]]);
      }
    }
    // the fullest point behind each hip, adult women only
    const seat = [];
    if (female && D) for (const sx of [-1, 1]) {
      let best = -1; for (let i = 0; i < D.NB; i++) { const c = D.feat.chain[i], x = body[i * 3] * sx, y = body[i * 3 + 1] - piv.hips.y; if ((c === 0 || c >= 4) && x > 0.045 && x < 0.13 && y > -0.13 && y < 0.05 && (best < 0 || body[i * 3 + 2] < body[best * 3 + 2])) best = i; }
      if (best >= 0) seat.push([body[best * 3], body[best * 3 + 1], body[best * 3 + 2]]);
    }
    const seatSize = clamp(0.7 + (look.butt || 0) * 0.5, 0.3, 1.2);
    const size = clamp(0.75 + (look.chest ?? 0) * 0.55, 0.3, 1.5) * (bra ? 0.4 : 1);
    const loose = { shell: 1, fleece: 0.9, hoody: 0.8, buttonup: 0.9, tee: 0.7, crop: 0.5, tank: 0.5, longsleeve: 0.3 }[look.top?.kind || 'shell'] ?? 0.7;
    const bk = look.bottom?.kind || 'pants', legLoose = { baggy: 1, cargo: 0.85, pants: 0.6, convertible: 0.65, capri: 0.55, shorts: 0.55, runshorts: 0.35, leggings: 0 }[bk] ?? 0.5;
    const hipsY = piv.hips.y, chestY = piv.spine3 ? piv.spine3.y : hipsY + 0.3, shoulder = piv['upperarm.L'] || piv.spine3, elbow = piv['forearm.L'], wrist = piv['hand.L'], kneeY = piv['shin.L']?.y ?? hipsY - 0.45, ankleY = piv['foot.L']?.y ?? hipsY - 0.85;
    const dSh = (x, y, z) => Math.hypot(Math.abs(x) - Math.abs(shoulder.x), y - shoulder.y, z - shoulder.z);
    const elD = elbow ? Math.hypot(elbow.x - shoulder.x, elbow.y - shoulder.y, elbow.z - shoulder.z) : 0.3, wrD = wrist ? Math.hypot(wrist.x - shoulder.x, wrist.y - shoulder.y, wrist.z - shoulder.z) : 0.55;
    for (const m of P.meshes) {
      const name = m.name, pos = m.geometry.attributes.position; if (!pos) continue;
      const n = pos.count, wBreast = new Float32Array(n), wCloth = new Float32Array(n), kinds = [];
      const isBody = name === 'body', isTop = name === 'top', isBot = name === 'bottom';
      if (!isBody && !isTop && !isBot) continue;
      for (let i = 0; i < n; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        if ((isBody || isTop) && tips.length) { let w = 0; for (const t of tips) { const d2 = (x - t[0]) ** 2 + (y - t[1]) ** 2 + (z - t[2]) ** 2; if (z > t[2] - 0.07) w = Math.max(w, Math.exp(-d2 / (2 * 0.052 * 0.052))); } wBreast[i] = w; }
        if (isTop && loose > 0) {
          let w = 0;
          if (Math.abs(x) < 0.2 && y < chestY - 0.02) w = smooth(chestY - 0.02, hipsY - 0.04, y);                  // the hem
          else if (Math.abs(x) >= 0.14 && dSh(x, y, z) > elD * 0.7) w = smooth(elD * 0.7, wrD, dSh(x, y, z)) * 0.9;     // sleeves
          wCloth[i] = w * loose;
        }
        if (isBot && legLoose > 0) wCloth[i] = (y < hipsY - 0.02 ? smooth(hipsY - 0.15, ankleY, y) * 0.85 + (y > kneeY ? 0 : 0.15) : 0.08 * smooth(hipsY + 0.1, hipsY - 0.02, y)) * legLoose;
      }
      const entry = (w, kind, scale, mapper) => { const idx = []; for (let i = 0; i < n; i++) if (w[i] > 0.015) idx.push(i); if (!idx.length) return; this.soft.push({ pos, rest: Float32Array.from(pos.array), idx: Uint32Array.from(idx), w, spring: spring(kind), scale, mapper }); };
      if (tips.length && (isBody || isTop)) entry(wBreast, 'breast', size, (s, k) => [s[0] * 0.6, s[1], s[2] * 0.7]);
      seat.forEach((t, side) => {
        const w = new Float32Array(n);
        for (let i = 0; i < n; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); if (z > t[2] + 0.13) continue; const own = smooth(-0.008, 0.02, x * Math.sign(t[0])); w[i] = own * Math.exp(-((x - t[0]) ** 2 + (y - t[1]) ** 2 + ((z - t[2]) * 0.8) ** 2) / (2 * 0.058 * 0.058)); }
        entry(w, side ? 'buttR' : 'buttL', seatSize, (s) => [s[0] * 0.6, s[1], s[2] * 0.7]);
      });
      if (wCloth.some((v) => v > 0.015)) entry(wCloth, 'cloth', 1, (s, k, i) => [s[0], s[1] * 0.7, s[2]]);
    }
  }
  // the body's acceleration in its own frame: forward speed from the game, bob and sway from the pelvis
  motion(dt, st) {
    const h = this.p.bones.hips.position, fwd = st.speed || 0;
    if (!this.init) { this.hp = h.clone(); this.fwd = fwd; this.vl = [0, 0, fwd]; this.a = [0, 0, 0]; this.init = true; return false; }
    const v = [(h.x - this.hp.x) / dt, (h.y - this.hp.y) / dt, (h.z - this.hp.z) / dt + fwd];
    this.hp.copy(h);
    const k = Math.min(1, dt * 25), old = this.vl;
    const nv = [old[0] + (v[0] - old[0]) * k, old[1] + (v[1] - old[1]) * k, old[2] + (v[2] - old[2]) * k];
    // a jump in speed (a teleport or a stop) is clamped instead of flinging the hair
    const a = [0, 1, 2].map((c) => clamp((nv[c] - old[c]) / dt, -30, 30));
    this.vl = nv; this.a = [this.a[0] + (a[0] - this.a[0]) * 0.5, this.a[1] + (a[1] - this.a[1]) * 0.5, this.a[2] + (a[2] - this.a[2]) * 0.5];
    return true;
  }
  update(dt, st = {}) {
    if (dt <= 0 || dt > 0.25) return;
    this.t += dt;
    if (!this.motion(dt, st)) return;
    const speed = Math.hypot(this.vl[0], this.vl[2]);
    for (const k in this.sp) this.sp[k].step(dt, this.a, this.vl);
    // a little idle sway, so nothing is ever perfectly still
    const idle = Math.sin(this.t * 1.3) * 0.004, idle2 = Math.cos(this.t * 0.9) * 0.003;
    for (const e of this.sway) {
      const s = e.spring.s, a = e.pos.array, r = e.rest, w = e.w;
      for (const i of e.idx) {
        const k = w[i];
        const q = e.hs ? e.hs[i] : 0;                                              // locks lying on the chest or back swing out from it, never into it
        if (q) { const z = s[2] + idle2; a[i * 3] = r[i * 3] + (s[0] + idle) * k * 0.4; a[i * 3 + 1] = r[i * 3 + 1] + s[1] * k * 0.5; a[i * 3 + 2] = r[i * 3 + 2] + (q > 0 ? Math.max(-0.002, z * 0.6 + Math.abs(s[0]) * 0.2) : Math.min(0.002, z * 0.5)) * k; continue; }
        a[i * 3] = r[i * 3] + (s[0] + idle) * k; a[i * 3 + 1] = r[i * 3 + 1] + s[1] * k + Math.abs(s[0]) * 0.15 * k * -1; a[i * 3 + 2] = r[i * 3 + 2] + (s[2] + idle2) * k;
      }
      e.pos.needsUpdate = true;
    }
    for (const e of this.soft) { const a = e.pos.array, r = e.rest; for (const i of e.idx) { a[i * 3] = r[i * 3]; a[i * 3 + 1] = r[i * 3 + 1]; a[i * 3 + 2] = r[i * 3 + 2]; } }   // several springs may share a vertex, so they add up
    const flutter = Math.min(speed, 3) * 0.004;
    for (const e of this.soft) {
      const o = e.mapper(e.spring.s, 0), a = e.pos.array, r = e.rest, w = e.w, cloth = e.spring === this.sp.cloth;
      for (let q = 0; q < e.idx.length; q++) {
        const i = e.idx[q], k = w[i] * e.scale, fl = cloth ? Math.sin(this.t * 9 + r[i * 3 + 1] * 24 + r[i * 3] * 6) * flutter * w[i] : 0;
        a[i * 3] += o[0] * k; a[i * 3 + 1] += o[1] * k; a[i * 3 + 2] += o[2] * k + fl;
      }
      e.pos.needsUpdate = true;
    }
  }
}
