// Procedural vegetation and rock geometry. Each species is a list of {geo, mat} parts sharing instance transforms.
import * as THREE from 'three';
import { rng, noise2 } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

class Builder {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  vert(p, n, u, v, c) {
    this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); this.c.push(c, c, c);
    return this.p.length / 3 - 1;
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    return g;
  }
}

function quad(b, pts, nrm, shade, u0 = 0, u1 = 1) {
  const uv = [[u0, 0], [u1, 0], [u1, 1], [u0, 1]];
  const ids = pts.map((p, k) => b.vert(p, nrm, uv[k][0], uv[k][1], Array.isArray(shade) ? shade[k] : shade));
  b.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
}
// leaf-cluster card with a soft normal pointing away from the clump centre
function card(b, centre, origin, size, r, shade) {
  const out = centre.clone().sub(origin); if (out.lengthSq() < 1e-4) out.set(0, 1, 0); out.normalize();
  const nrm = out.clone().add(V(0, 0.9, 0)).normalize();
  const face = out.clone().add(V(r() - 0.5, r() * 0.9, r() - 0.5)).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), face);
  q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), r() * 7));
  quad(b, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => V(x * size / 2, y * size / 2, 0).applyQuaternion(q).add(centre)), nrm, shade);
}
function clump(b, o, rx, ry, rz, count, size, r, shade = 1) {
  for (let i = 0; i < count; i++) {
    const u = r() * 2 - 1, a = r() * 7, s = Math.sqrt(1 - u * u), d = 0.45 + 0.55 * Math.sqrt(r());
    const p = V(o.x + Math.cos(a) * s * rx * d, o.y + u * ry * d, o.z + Math.sin(a) * s * rz * d);
    card(b, p, o, size * (0.75 + r() * 0.5), r, shade * (0.28 + 0.72 * (p.y - o.y + ry) / (2 * ry) + r() * 0.18));
  }
}
function tube(b, points, r0, r1, radial, segs, flare = 0, vScale = 0.45) {
  const curve = new THREE.CatmullRomCurve3(points), frames = curve.computeFrenetFrames(segs, false), len = curve.getLength();
  const base = b.p.length / 3, around = Math.max(1, Math.round(r0 * 5));
  for (let k = 0; k <= segs; k++) {
    const t = k / segs, c = curve.getPointAt(t);
    const rad = THREE.MathUtils.lerp(r0, r1, t) * (1 + Math.max(0, 0.08 - t) * flare);
    for (let j = 0; j <= radial; j++) {
      const a = j / radial * Math.PI * 2;
      const n = frames.normals[k].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[k], Math.sin(a));
      b.vert(c.clone().addScaledVector(n, rad), n, j / radial * around, t * len * vScale, 0.65 + 0.35 * Math.min(1, t * 3));
    }
  }
  const w = radial + 1;
  for (let k = 0; k < segs; k++) for (let j = 0; j < radial; j++) {
    const a = base + k * w + j;
    b.i.push(a, a + 1, a + w + 1, a, a + w + 1, a + w);
  }
}
// curved strip arcing from base and drooping (fern fronds)
function strip(b, base, yaw, pitch, len, wid, droop, segs, fold) {
  const dir = V(Math.cos(yaw), 0, Math.sin(yaw)), side = V(-dir.z, 0, dir.x), pos = base.clone(), rows = [];
  for (let k = 0; k <= segs; k++) {
    const t = k / segs, a = pitch - droop * t * t;
    const fwd = dir.clone().multiplyScalar(Math.cos(a)).add(V(0, Math.sin(a), 0));
    const up = dir.clone().multiplyScalar(-Math.sin(a)).add(V(0, Math.cos(a), 0));
    rows.push([-1, 0, 1].map((s) => b.vert(pos.clone().addScaledVector(side, s * wid / 2).addScaledVector(up, Math.abs(s) * fold * wid),
      up.clone().addScaledVector(side, -s * fold).normalize(), 0.5 + s / 2, t, 0.55 + 0.45 * Math.min(1, t * 1.8))));
    pos.addScaledVector(fwd, len / segs);
  }
  for (let k = 0; k < segs; k++) for (let s = 0; s < 2; s++) b.i.push(rows[k][s], rows[k][s + 1], rows[k + 1][s + 1], rows[k][s], rows[k + 1][s + 1], rows[k + 1][s]);
}
function rockGeo(seed, detail, squash) {
  const g = new THREE.IcosahedronGeometry(1, detail).toNonIndexed();
  const P = g.attributes.position, b = new Builder(), v = V(0, 0, 0);
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    const k = 0.62 + noise2(v.x * 1.7 + seed, v.z * 1.7 + v.y * 2.1) * 0.6 + noise2(v.x * 4 + v.y * 3, v.z * 4 + seed) * 0.18;
    v.multiplyScalar(k); v.y *= squash;
    P.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  const N = g.attributes.normal;
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    b.vert(v, V(N.getX(i), N.getY(i), N.getZ(i)), v.x * 0.6 + v.y * 0.3, v.z * 0.6 + v.y * 0.3, 0.7 + 0.3 * Math.min(1, v.y + 0.5));
    b.i.push(i);
  }
  return b.geo();
}

export function makeSpecies() {
  const r = rng(4321), S = {};
  const sp = (name, parts) => { S[name] = parts.map(([b, mat]) => ({ geo: b.geo ? b.geo() : b, mat })); };

  // broadleaf trees: trunk, a few limbs, high canopy
  const hardwood = (name, h, rad, lean, bark, leaves, cards) => {
    const w = new Builder(), l = new Builder();
    const top = V(lean, h * 0.82, lean * 0.4);
    const mid = V(lean * 0.3 + (r() - 0.5) * 0.5, h * 0.42, (r() - 0.5) * 0.5);
    tube(w, [V(0, -0.4, 0), mid, top], rad, rad * 0.35, 7, 7, 5);
    for (let i = 0; i < 6; i++) {
      const t = 0.45 + i * 0.09, a = i * 2.4 + r(), y = h * t;
      const p = V(lean * t * 0.8, y, lean * 0.3 * t);
      const end = p.clone().add(V(Math.cos(a) * (1.4 + r() * 1.6), 0.8 + r() * 1.4, Math.sin(a) * (1.4 + r() * 1.6)));
      tube(w, [p, p.clone().lerp(end, 0.55).add(V(0, 0.2, 0)), end], rad * 0.34, 0.02, 4, 3);
      clump(l, end, 1.7, 1.15, 1.7, Math.round(cards * 1.35), 1.5, r);
    }
    clump(l, top.clone().add(V(0, 1, 0)), 2.5, 1.7, 2.5, cards * 4, 1.65, r);
    sp(name, [[w, bark], [l, leaves]]);
  };
  hardwood('oak', 12, 0.24, 0.6, 'bark', 'oak', 9);
  hardwood('beech', 10, 0.17, -0.8, 'barkPale', 'beech', 8);
  hardwood('maple', 14, 0.3, 0.3, 'bark', 'oak', 10);
  hardwood('birch', 12, 0.14, 0.5, 'barkBirch', 'beech', 7);
  // slim understory saplings, often crooked like the trail-side growth
  const sapling = (name, h, leaves) => {
    const w = new Builder(), l = new Builder();
    const pts = [V(0, -0.3, 0), V(0.35, h * 0.3, 0.1), V(0.05, h * 0.62, -0.25), V(0.5, h, -0.1)];
    tube(w, pts, 0.08, 0.025, 5, 7, 4);
    for (let i = 0; i < 6; i++) clump(l, V(0.25 + (r() - 0.5) * 1.6, h * (0.56 + i * 0.09), (r() - 0.5) * 1.6), 0.7, 0.4, 0.7, 7, 0.82, r);
    sp(name, [[w, 'bark'], [l, leaves]]);
  };
  sapling('sapling', 6.4, 'beechKeep');

  // spruce-fir: tiers of drooping needle sprays
  const conifer = (name, h, rad, width, from) => {
    const w = new Builder(), l = new Builder();
    tube(w, [V(0, -0.4, 0), V(0.05, h * 0.5, 0.04), V(0, h, 0)], rad, 0.02, 7, 6, 5);
    const tiers = Math.round((h * (1 - from)) / 0.52);
    for (let t = 0; t < tiers; t++) {
      const k = t / tiers, y = h * (from + (1 - from) * k), len = width * (1 - k * 0.86), n = 5 + (r() * 2 | 0);
      for (let i = 0; i < n; i++) {
        const a = i / n * 6.283 + t * 2.1 + r() * 0.5, dx = Math.cos(a), dz = Math.sin(a);
        const L = len * (0.75 + r() * 0.45), half = L * 0.42, droop = L * (0.22 + r() * 0.2);
        const o = V(dx * 0.05, y, dz * 0.05), e = V(dx * L, y - droop, dz * L), sx = -dz * half, sz = dx * half;
        const nrm = V(dx * 0.5, 0.85, dz * 0.5).normalize(), sh = 0.55 + 0.45 * k;
        quad(l, [V(o.x + sx * 0.5, o.y, o.z + sz * 0.5), V(o.x - sx * 0.5, o.y, o.z - sz * 0.5), V(e.x - sx, e.y, e.z - sz), V(e.x + sx, e.y, e.z + sz)], nrm, [sh * 0.55, sh * 0.55, sh, sh]);
      }
    }
    for (let i = 0; i < 4; i++) clump(l, V(0, h - 0.2 - i * 0.3, 0), 0.2 + i * 0.12, 0.3, 0.2 + i * 0.12, 3, 0.7, r);
    sp(name, [[w, 'barkFir'], [l, 'needle']]);
  };
  conifer('spruce', 11, 0.2, 2.5, 0.3);
  conifer('fir', 8, 0.13, 1.8, 0.2);
  conifer('tallspruce', 17, 0.27, 2.2, 0.55);
  conifer('krumm', 1.8, 0.1, 1.2, 0.02);
  conifer('hemlock', 13, 0.22, 2.1, 0.16);
  conifer('whitepine', 21, 0.3, 2.7, 0.5);
  conifer('pitchpine', 8.5, 0.2, 1.9, 0.28);

  // tall bare-trunked stand pole with dead twigs
  {
    const w = new Builder(), t = new Builder();
    tube(w, [V(0, -0.4, 0), V(0.08, 7, 0), V(0.02, 14, 0.05)], 0.16, 0.07, 7, 6, 4);
    for (let i = 0; i < 16; i++) {
      const y = 1.3 + i * 0.42 + r() * 0.3, a = r() * 7, L = (0.45 + r() * 0.8) * (1 - i / 28), d = V(Math.cos(a), -0.15 - r() * 0.3, Math.sin(a));
      const o = V(d.x * 0.1, y, d.z * 0.1), e = o.clone().addScaledVector(d, L);
      quad(t, [o.clone().add(V(0, -L * 0.22, 0)), e.clone().add(V(0, -L * 0.22, 0)), e.clone().add(V(0, L * 0.22, 0)), o.clone().add(V(0, L * 0.22, 0))], V(-d.z, 0.6, d.x).normalize(), 1);
    }
    const top = new Builder();   // a live crown, far overhead, so it never reads as a telephone pole
    for (let i = 0; i < 9; i++) clump(top, V(0.05 + (r() - 0.5) * 2.2, 10.5 + i * 0.5, (r() - 0.5) * 2.2), 1.1 - i * 0.07, 0.45, 1.1 - i * 0.07, 7, 1.25, r, 0.8);
    sp('pole', [[w, 'bark'], [t, 'twig'], [top, 'needle']]);
    sp('snag', [[w, 'barkPale'], [t, 'twig']]);   // dead grey fir
    sp('trunk', [[w, 'bark'], [top, 'needle']]); // the blazed tree beside the tread: no twigs in your face
  }
  // rhododendron: many crooked stems that arch up and over toward +x (the trail)
  const rhodo = (name, reach, h, leaves, cards) => {
    const w = new Builder(), l = new Builder();
    for (let i = 0; i < 6; i++) {
      const z = (r() - 0.5) * 2.4, k = 0.72 + r() * 0.36;
      const a = V((r() - 0.5) * 0.5, -0.3, z * 0.4), b = V(-0.2 + r() * 0.5, h * 0.42 * k, z * 0.8 + (r() - 0.5)), c = V(reach * 0.3 * k + (r() - 0.5), h * 0.78 * k, z + (r() - 0.5)), d = V(reach * k, h * k + (r() - 0.5) * 0.5, z + (r() - 0.5) * 1.4);
      tube(w, [a, b, c, d], 0.11 * (0.6 + r() * 0.7), 0.025, 5, 8, 4, 0.9);
      clump(l, d, 0.75, 0.45, 0.75, cards, 0.85, r);
      clump(l, c.clone().add(V((r() - 0.5), 0.3, (r() - 0.5))), 0.55, 0.35, 0.55, cards * 0.6 | 0, 0.75, r, 0.85);
    }
    sp(name, [[w, 'bark'], [l, leaves]]);
  };
  rhodo('rhodo', 2.4, 5.2, 'rhodo', 9);
  const shrub = (name, leaves, rx, h, cards, size) => {
    const l = new Builder(), w = new Builder();
    for (let i = 0; i < 4; i++) {
      const p = V((r() - 0.5) * rx * 1.4, h * (0.45 + r() * 0.4), (r() - 0.5) * rx * 1.4);
      tube(w, [V(0, -0.2, 0), V(p.x * 0.4, p.y * 0.6, p.z * 0.4), p], 0.035, 0.008, 4, 3);
      clump(l, p, rx * 0.6, h * 0.34, rx * 0.6, cards, size, r);
    }
    sp(name, [[w, 'bark'], [l, leaves]]);
  };
  shrub('laurel', 'laurel', 0.85, 1.7, 9, 0.66);
  shrub('azalea', 'azalea', 0.8, 1.9, 10, 0.64);
  shrub('bush', 'beech', 0.72, 1.25, 11, 0.62);
  shrub('greenrhodo', 'rhodo', 0.9, 1.9, 9, 0.7);
  {
    const b = new Builder();
    for (let i = 0; i < 9; i++) strip(b, V(0, 0.02, 0), i * 0.7 + r() * 0.4, 0.85 + r() * 0.45, 0.8 + r() * 0.5, 0.3, 1.4 + r() * 0.6, 6, 0.12);
    sp('fern', [[b, 'fern']]);
    sp('evfern', [[b, 'evfern']]);                    // Christmas fern: green all year
  }
  {
    const l = new Builder();                          // galax: a low mat of round evergreen leaves
    for (let i = 0; i < 4; i++) clump(l, V((r() - 0.5) * 0.5, 0.08, (r() - 0.5) * 0.5), 0.16, 0.05, 0.16, 4, 0.2, r, 0.9);
    sp('galax', [[l, 'laurel']]);
  }
  const tuft = (name, mat, w, h) => {
    const b = new Builder();
    for (let i = 0; i < 3; i++) {
      const a = i * 1.047, dx = Math.cos(a) * w / 2, dz = Math.sin(a) * w / 2;
      quad(b, [V(-dx, -0.04, -dz), V(dx, -0.04, dz), V(dx * 1.15, h, dz * 1.15), V(-dx * 1.15, h, -dz * 1.15)], V(0, 1, 0), [0.45, 0.45, 1, 1]);
    }
    sp(name, [[b, mat]]);
  };
  tuft('grass', 'grass', 0.62, 0.4);
  tuft('herb', 'herb', 0.7, 0.55);
  tuft('drygrass', 'drygrass', 0.62, 0.46);
  tuft('meadow', 'meadow', 0.62, 0.46);
  sp('rock', [[rockGeo(1, 2, 0.6), 'rock']]);
  sp('slab', [[rockGeo(3, 0, 0.55), 'rock']]);          // sharp, faceted blocks: sandstone and frost-split granite
  sp('mossrock', [[rockGeo(9, 2, 0.55), 'mossrock']]);
  sp('stone', [[rockGeo(4, 1, 0.34), 'rock']]);
  {
    const w = new Builder();     // a dead branch with a couple of forks
    tube(w, [V(-0.55, 0, 0.04), V(-0.1, 0.02, -0.05), V(0.55, 0, 0.06)], 0.026, 0.012, 4, 5);
    tube(w, [V(-0.05, 0.01, -0.04), V(0.2, 0.05, -0.3)], 0.014, 0.006, 3, 2);
    tube(w, [V(0.2, 0.01, 0), V(0.36, 0.03, 0.25)], 0.012, 0.005, 3, 2);
    sp('stick', [[w, 'bark']]);
  }
  const log = (name, mat, len, rad, n) => {
    const b = new Builder();
    tube(b, [V(-len / 2, 0, 0), V(0, 0.03, 0.05), V(len / 2, 0, 0)], rad, rad * 0.85, n, 4, 0, 0.6);
    for (const s of [-1, 1]) { // end grain
      const c = b.vert(V(s * len / 2, 0, 0), V(s, 0, 0), 0.5, 0.5, 0.9);
      let prev = null;
      for (let j = 0; j <= n; j++) {
        const a = j / n * 6.283 * s, rr = rad * (s < 0 ? 1 : 0.85);
        const v = b.vert(V(s * len / 2, Math.cos(a) * rr, Math.sin(a) * rr), V(s, 0, 0), 0.5 + Math.cos(a) * 0.2, 0.5 + Math.sin(a) * 0.2, 0.75);
        if (prev !== null) b.i.push(c, prev, v); prev = v;
      }
    }
    sp(name, [[b, mat]]);
  };
  log('log', 'mosslog', 4.4, 0.27, 9);
  log('step', 'bark', 1.9, 0.11, 8);
  log('bogboard', 'plank', 2.1, 0.075, 5);
  log('root', 'bark', 2.2, 0.05, 5);
  { // the white paint blaze that marks the A.T.
    const b = new Builder();
    quad(b, [V(-0.028, -0.078, 0), V(0.028, -0.078, 0), V(0.028, 0.078, 0), V(-0.028, 0.078, 0)], V(0, 0, 1), 1);
    sp('blaze', [[b, 'blaze']]);
    const p = new Builder();
    tube(p, [V(0, -0.4, 0), V(0, 0.7, 0), V(0, 1.55, 0)], 0.075, 0.07, 7, 2, 0, 0.6);
    sp('post', [[p, 'bark']]);
  }
  return S;
}
