// Two things you can do anywhere on foot (the same file in all four trail games): sit down and eat, and wash your clothes wherever there is water.
// The walking, sitting and waiting run on the bathroom engine in main.js (bathStart, bathWalk, bathWait, bathSpot), so time-lapse and tests work.
// Clothes: S.soil = what you wear is soiled (0 clean, 1 pee, 2 worse), S.dirty = the set in the pack is, S.damp = hours until the washed set is dry.
import * as THREE from 'three';
import * as D from './data.js';
import * as U from './supplies.js';
import * as Gear from './gear.js';
import { groundH, waterAt } from './world.js';
import { seatLog } from './sitting.js';
import { airing } from './airing.js';
import * as Food from './food.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const CREEK = ['stream', 'creek', 'river', 'lake', 'pond', 'brook'], NOT = ['cache', 'tank', 'swamp'];          // NOT: drinking water somebody carried in, water for cattle, and mud
const SIT = {
  rain: ['Rain drips off your hood and into your food. Extra seasoning.', 'You eat hunched over like a wet owl.', 'Nothing tastes as good as food eaten in the rain, mostly because you are eating it so fast.'],
  snow: ['Snow lands on your food faster than you can eat it.', 'You eat with your gloves on. It goes about as well as you would think.'],
  night: ['You eat by starlight and listen to the woods.', 'Something small rustles just out of sight, waiting for crumbs.', 'Supper in the dark. Everything tastes a bit better when you cannot see it.'],
  hot: ['You find the one patch of shade and stay in it.', 'The cheese has melted into everything. You decide this is a good thing.', 'Too hot to be hungry, until the first bite.'],
  any: ['Pack off, boots loose, nowhere to be. This is the good part.', 'A small bird hops closer and closer, staring at your crumbs.', 'You sit, chew, and listen to nothing at all.', 'An ant finds your crumbs, and leaves to tell everyone.', 'Five quiet minutes with your feet up. Your knees send a thank-you card.', 'You look at the map, then at the food, then at the food again.', 'A breeze comes through and dries the back of your shirt.']
};
const SCRUB = {
  poo: ['You rinse the worst out in a zip bag, well back from the bank, and look only at the sky. Then you scrub. And scrub.', 'Three rinses in a zip bag, poured out far from the water, then a long hard scrub. You will never speak of this.', 'Upstream, a fish swims a little faster. You did the first rinse well away from the bank, but it knows.'],
  pee: ['Dunk, wring, dunk, wring. Good as new, and nobody ever has to know.', 'A good long rinse. It never happened.'],
  bag: ['You fill a zip bag, carry it well away from the spring, and shake it like a washing machine. Four rounds later the water stays clear.', 'Bag, water, clothes, shake. You pour every rinse out in the woods, far from where people drink.', 'You do the whole load in a zip bag, a long way from the spring. It takes ages and works surprisingly well.'],
  dirt: ['The water runs brown, then grey, then almost clear. Was that shirt always this color?', 'No soap in the creek, just cold water and elbow grease. The mud lets go a little at a time.', 'You find a leaf, two burrs and half a granola bar in your pockets.']
};

export function makeBreaks(X) {
  const S = () => X.S(), real = () => S().mode !== 'peaceful';
  const absorb = (h) => { X.hours(h); if (S().type === 'fkt') S().fktStop = (S().fktStop || 0) + h; };
  const spare = () => Gear.has(S(), 'clothes') && S().gear.clothes.v === 'set';
  const clean = () => { const s = S(); s.soil = s.dirty = 0; };
  let L = null, tub = null, said = null, tubT = 0, from0 = null;

  /* ---------- a bite to eat, anywhere ---------- */
  // a level, dry place to sit a step or two off the path; where you stand when there is none (a bridge, a ledge, a boardwalk)
  function seatSpot() {
    const P = X.P(), away = X.offTrail(), T = X.standing(P.x, P.z, 7), h = X.heading(), rx = Math.cos(h), rz = -Math.sin(h); let best = null;
    for (const r of away ? [0, 1, 1.8] : [1.9, 2.4, 3]) for (const side of [1, -1]) for (const f of [0, 0.8, -0.8, 1.6]) {
      const x = P.x + rx * r * side - Math.sin(h) * f, z = P.z + rz * r * side - Math.cos(h) * f, y = groundH(x, z);
      if (waterAt(x, z).depth > 0.02 || Math.abs(y - P.y) > 0.7 || T.some((t) => Math.hypot(t.x - x, t.z - z) < t.r + 0.55)) continue;
      const lean = Math.hypot(groundH(x + 0.5, z) - groundH(x - 0.5, z), groundH(x, z + 0.5) - groundH(x, z - 0.5)); if (lean > 0.35) continue;
      const q = lean * 3 + r * 0.15 + Math.abs(f) * 0.1; if (!best || q < best.q) best = { q, x, z, y };
    }
    const b = best || { x: P.x, z: P.z, y: P.y };
    b.yaw = away || !best ? h + Math.PI * 0.8 : Math.atan2(P.x - b.x, P.z - b.z) - Math.sign((b.x - P.x) * rx + (b.z - P.z) * rz) * 0.5;          // facing the path, half turned to the way you are going
    return b;
  }
  const word = () => { const h = S().hour; return h < 10.5 && h > 4 ? 'Breakfast' : h < 16 && h >= 10.5 ? 'Lunch' : h < 21 && h >= 16 ? 'Supper' : 'Midnight snack'; };
  const mood = () => { const c = X.sky(); return c.snow > 0.3 ? 'snow' : c.rain > 0.3 ? 'rain' : c.night > 0.6 ? 'night' : c.temp > 82 && Math.random() < 0.6 ? 'hot' : 'any'; };
  function table(msg) {
    const s = S(), pet = X.pet(), none = real() && s.food < 0.15;
    X.panel(`🥪 ${word()} on the trail`, `<p>${X.clock()} · ⚡${Math.round(s.energy)}% · 🥪 ${s.food.toFixed(1)} lb of food</p><p>${none && !msg ? 'Your food bag is empty. At least the seat is free.' : msg || L.line}</p>`, [
      ...(X.wetTent?.() ? [['br:dry', `⛺ Dry the wet tent (about ${X.dryTime()})`]] : []),
      ...Food.soakRow(s).map((q) => ['br:' + q.k, q.label]), ...Food.table(s, s.hour).map((q) => ['br:' + q.k, q.label, q.off]),
      ...(pet ? [['br:feed', `${pet.icon} Share a bite with ${pet.name}`, real() && s.food < 0.15]] : []),
      ['br:go', '🎒 Pack up and walk on']
    ]);
  }
  async function lunch(dry) {          // dry: you stop to dry the tent (from the pack)
    if (!X.free()) return dry === true ? X.toast('⛺ Not here', 'stop at a sunny spot on the trail', 4) : undefined;
    if (X.deep()) return X.toast('Not in the water', 'find somewhere dry to sit', 3);
    if (!X.start()) return;
    const from = X.here(), at = seatSpot(); L = { from, line: pick(SIT[mood()]), ate: 0 };
    X.panel('🥪 Time for a break', '<p>You look for a good place to sit.</p>');
    if (Math.hypot(at.x - from.x, at.z - from.z) > 0.3) await X.walk([from, at]);
    L.log = seatLog(X.scene, at, X.tall(), 0.9); X.spot({ ...at, sit: true }); if (dry === true) dryIt(); else table();
  }
  // the tent hangs on a line between your two poles while you sit in the sun beside it (a player's wish, AT-43)
  async function dryIt() {
    const l = L, r = X.dryTent(); if (!r.hrs) return table(r.say); l.tent ||= airing(X.scene, X.spot(), X.standing);
    X.panel('☀️ Drying the tent', '<p>You shake it out, hang it on a line between your poles, and sit down to wait.</p>'); await X.wait(3.2); if (L !== l || l.leaving) return; absorb(r.hrs); table(r.say); X.save();
  }
  function eatIt(k) {
    const s = S(), c = X.sky(), m = Food.eatFood(s, k, { wet: Math.max(c.rain, c.snow * 0.6, (s.wet || 0) * 0.6), temp: c.temp }); if (!m) return table('Not enough food left in your bag for that.');
    X.gut(m.gut); absorb(m.hrs); L.ate++; if (k === 'coffee') s.coffees = (s.coffees || 0) + 1; else if (m.meal) { s.meals++; U.rest(s, 3); }
    X.spot({ ...X.spot(), hold: k === 'coffee' ? 'mug' : Food.foodOf(k).fuel || k === 'granola' || k === 'couscous' ? 'bowl' : 'wrap' });
    if (m.meal && !L.noted) { L.noted = 1; s.picnics = (s.picnics || 0) + 1; X.note(`${word()} beside the trail at mile ${(s.s / D.MI).toFixed(1)}.`); }
    table(`${m.say} ${pick(SIT[mood()])}`); X.save();
  }
  function feed() {
    const s = S(), pet = X.pet(); if (!pet) return table(); if (real()) s.food = Math.max(0, s.food - 0.15); X.dogFed(0.15); X.wag();
    table(`${pet.name} takes it very gently, then checks your other hand, just in case.`);
  }
  async function packUp() {
    const l = L; if (!l || l.leaving) return; l.leaving = true; const at = X.spot(); X.spot(null); l.log?.dispose(); l.log = null; l.tent?.dispose(); l.tent = null;
    if (at && Math.hypot(at.x - l.from.x, at.z - l.from.z) > 0.3) { X.panel('🎒 Pack on', '<p>Crumbs packed out, boots laced.</p>'); await X.walk([at, l.from]); }
    L = null; X.end(); if (l.ate) X.toast('Back on your feet', 'fed and rested', 3); X.save();
  }

  /* ---------- laundry ---------- */
  const washable = (e) => !!e && !(e.runs && !e.runs()) && (!NOT.includes(e.src) || !!X.creekNear());
  // the row in the water menu, or null: { label, first (it is urgent) }
  function row(e) {
    const s = S(); if (!washable(e)) return null; from0 = e; const bad = s.soil || s.dirty, ice = X.sky().temp < 36 ? ' (ice-cold water)' : '';
    if (spare()) return { first: !!bad, label: bad > 1 ? '🧺 Wash your clothes. Please.' : `🧺 Wash your clothes${s.damp > 0 && !bad ? ' (spare set still damp)' : ice}` };
    return bad ? { first: true, label: '🧺 Rinse your clothes and wear them wet (no spares)' } : null;
  }
  // a dry spot at the water's edge near you, facing the water: { x, z, y, yaw, w: the water in front }; null when no water is drawn nearby
  function bank() {
    const P = X.here(), wet = (x, z) => waterAt(x, z).depth, T = X.standing(P.x, P.z, 13); let b = null;
    for (let r = 0; r <= 12 && !(b && r * 0.15 > b.q); r += 0.4) for (let i = 0, n = Math.max(1, Math.round(r * 6)); i < n; i++) {
      const a = i / n * Math.PI * 2, x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r; if (wet(x, z) > 0.01 || T.some((t) => Math.hypot(t.x - x, t.z - z) < t.r + 0.4)) continue; const y = groundH(x, z);
      for (let k = 0; k < 12; k++) {
        const yaw = k * Math.PI / 6, sx = Math.sin(yaw), cz = Math.cos(yaw), w = { x: x + sx * 0.62, z: z + cz * 0.62 }, f = waterAt(w.x, w.z); if (f.depth < 0.03 || wet(x + sx * 0.95, z + cz * 0.95) < 0.03) continue;
        const back = wet(x - sx * 0.7, z - cz * 0.7) > 0.01 ? 1 : 0, drop = Math.abs(y - f.y); if (drop > 0.6) continue;          // the bank rather than a stone in the middle
        const q = r * 0.15 + back * 0.8 + drop * 1.5; if (!b || q < b.q) b = { q, x, z, y, yaw, w: { ...w, y: f.y } };
      }
    }
    return b;
  }
  const cloth = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, side: THREE.DoubleSide });
  const topColor = () => S().look?.top?.color || '#7a6a4a', lowColor = () => S().look?.bottom?.color || '#55583f';
  function bundle(w) {          // the wet heap you are scrubbing
    const g = new THREE.IcosahedronGeometry(0.15, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.2 * Math.sin(x * 38 + z * 21) + 0.14 * Math.sin(z * 47 - y * 30); p.setXYZ(i, x * k, y * k * 0.42, z * k); } g.computeVertexNormals();
    const m = new THREE.Mesh(g, cloth(S().soil || S().dirty ? lowColor() : topColor())); m.position.set(w.x, w.y + 0.03, w.z); X.scene.add(m); return { m, w };
  }
  // after = where to go back to (a shelter's panel). At a spring, tap or shelter it is done in a bag, away from the water people drink
  async function wash(after) {
    const s = S(); if ((after ? X.busy() : !X.free()) || !X.start(after)) return;
    const bag = !!from0 && !CREEK.includes(from0.src) && !X.creekNear(), where = bag ? 'with water from the spring' : 'in the creek';
    const from = X.here(), at = bag ? null : bank(), bad = Math.max(s.soil || 0, s.dirty || 0), own = spare(), cold = X.sky().temp < 45, worn = !!s.soil || !s.dirty, damp = s.damp > 0 || s.dirty > 0; let shut = false;
    X.panel('🧺 Laundry day', `<p>${!own ? bag ? 'No spare clothes. Rinse, wring, and back on they go.' : 'No spare clothes. In you go, clothes and all.' : worn ? `You duck behind a bush and change into your spare set${damp ? ', which is not quite dry' : ''}.` : 'You already have your clean set on. Now for the other one.'}</p>`);
    if (at) { if (Math.hypot(at.x - from.x, at.z - from.z) > 0.3) await X.walk([from, at]); X.spot({ ...at, squat: 0.9, dig: true, off: true }); tub = bundle(at.w); tubT = 0; }
    else { shut = true; X.dark(1); }          // the water is down a side trail, out of sight
    await X.wait(1.6);
    X.panel('🧺 Scrub, scrub, scrub', `<p>${pick(SCRUB[bag ? 'bag' : bad > 1 ? 'poo' : bad ? 'pee' : 'dirt'])}</p>${cold ? '<p>The water is so cold your hands ache.</p>' : ''}`);
    await X.wait(5); dropTub(); absorb(own ? 0.6 : 0.4);
    if (at) { X.spot(null); if (Math.hypot(at.x - from.x, at.z - from.z) > 0.3) await X.walk([at, from]); }
    if (shut) X.dark(0);
    clean(); s.washes = (s.washes || 0) + 1;
    if (own) { s.smell = 0; s.damp = 4; s.wet = worn && damp ? 0.5 : worn ? 0 : s.wet; } else { s.smell = Math.min(s.smell || 0, 25); s.wet = 0.9; }
    if (real() && cold) s.energy = Math.max(0, s.energy - (own ? 4 : 10));
    X.note(bad > 1 ? `Washed my clothes ${where} near mile ${(s.s / D.MI).toFixed(1)}. We still do not talk about it.` : `Did laundry ${where} near mile ${(s.s / D.MI).toFixed(1)}.`);
    hang(X.player()); X.end(); X.toast(own ? '🧺 Fresh clothes' : '🧺 Rinsed off', own ? 'the wet set hangs on your pack to dry' : 'wet through, but you can look people in the eye again', 6); X.save();
  }
  function dropTub() { if (!tub) return; tub.m.removeFromParent(); tub.m.geometry.dispose(); tub.m.material.dispose(); tub = null; }
  // change into the spare set right away; the soiled one goes in a bag until you reach a creek
  const canChange = () => !!S().soil && spare() && !S().dirty;
  function change() {
    const s = S(); if (!canChange()) return; s.dirty = s.soil; s.soil = 0; s.smell = Math.min(s.smell || 0, 40) || 5; s.wet = s.damp > 0 ? 0.5 : 0; s.damp = 0; absorb(0.1);
    hang(X.player()); X.end(); X.toast('👕 Clean clothes on', 'the others are double-bagged. Wash them at the next water (💧)', 6); X.save();
  }

  // the washed set on the back of the pack, for as long as it is damp: a shirt and a pair of socks
  function hang(p) {
    const pack = p?.pack; if (!pack) return; const was = pack.getObjectByName('washing'); if (was) { was.removeFromParent(); was.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); }
    if (!(S().damp > 0)) return; pack.updateWorldMatrix(true, true);
    const inv = pack.matrixWorld.clone().invert(), box = new THREE.Box3(), b = new THREE.Box3(), M = new THREE.Matrix4(), ms = [];
    pack.traverse((o) => { if (!o.isMesh || o.isSkinnedMesh || !o.geometry?.attributes.position || o.name === 'donor-patch') return; ms.push(o); if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.union(b.copy(o.geometry.boundingBox).applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld))); }); if (box.isEmpty()) return;
    const w = box.max.x - box.min.x, h = box.max.y - box.min.y, cx = (box.min.x + box.max.x) / 2, top = box.min.y + h * 0.5, sc = Math.min(w * 0.8, 0.26), ray = new THREE.Raycaster(), O = new THREE.Vector3(), V = new THREE.Vector3(), k = pack.getWorldScale(new THREE.Vector3()).z || 1;
    const back = (x, y) => { O.set(x, y, box.min.z - 0.3).applyMatrix4(pack.matrixWorld); V.set(x, y, box.min.z).applyMatrix4(pack.matrixWorld).sub(O).normalize(); ray.set(O, V); ray.far = (box.max.z - box.min.z + 0.4) * k; const q = ray.intersectObjects(ms, false)[0]; return q ? O.copy(q.point).applyMatrix4(inv).z : null; };
    const G = new THREE.Group(); G.name = 'washing';
    // each piece is a grid cut to an outline, laid on the pack and rippled a little; below or beside the pack it hangs straight down
    const piece = (inside, x0, y0, pw, ph, color) => {
      const nx = 14, ny = 16, pos = [], idx = [], id = new Map(); let z0 = null; const Z = [];
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = x0 + (i / nx - 0.5) * pw, y = y0 - j / ny * ph, q = back(x, y); Z.push(q); if (q !== null && (z0 === null || q < z0)) z0 = q; } if (z0 === null) z0 = box.min.z;
      const vert = (i, j) => { const n = j * (nx + 1) + i; if (!id.has(n)) { const u = i / nx - 0.5, v = j / ny; id.set(n, pos.length / 3); pos.push(x0 + u * pw, y0 - v * ph, Math.min(Z[n] ?? z0, z0 + 0.03) - 0.012 - 0.006 * Math.sin(u * 17 + v * 3) * v); } return id.get(n); };
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (inside((i + 0.5) / nx - 0.5, (j + 0.5) / ny)) { const a = vert(i, j), c = vert(i + 1, j), d = vert(i, j + 1), e = vert(i + 1, j + 1); idx.push(a, c, d, c, e, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); G.add(new THREE.Mesh(g, cloth(color)));
    };
    piece((u, v) => (Math.abs(u) < 0.3 || v < 0.3) && !(v < 0.1 && Math.abs(u) < 0.11), cx - w * 0.06, top, sc, sc * 1.15, topColor());
    for (const q of [0, 1]) piece((u, v) => v < 0.68 ? u < 0.12 : true, cx + w * (0.36 + q * 0.13), top + 0.02 - q * 0.015, 0.05, 0.15, S().look?.socks || '#8a8478');
    pack.add(G);
  }

  /* ---------- as time goes by ---------- */
  function tick(dh) {
    const s = S(), c = X.sky(); if (s.damp > 0) { s.damp = Math.max(0, s.damp - dh * (c.rain > 0.2 || c.snow > 0.2 ? 0 : c.temp < 40 ? 0.4 : c.night > 0.6 ? 0.5 : c.temp > 75 ? 1.6 : 1)); if (!s.damp) hang(X.player()); }
    if ((s.soil || s.dirty) && !(s.smell > 0)) clean();          // a shower and laundry in town, or a good swim
  }
  function frame(dt) {
    if (L && !X.busy()) { L.log?.dispose(); L = null; } if (!tub) return; if (!X.busy()) return dropTub();
    const a = tubT; tubT += dt; tub.m.position.y = tub.w.y + 0.03 + Math.sin(tubT * 7) * 0.035; tub.m.position.x = tub.w.x + Math.sin(tubT * 3.5) * 0.05; tub.m.rotation.y = Math.sin(tubT * 7) * 0.4;
    if (Math.floor(a / 0.9) !== Math.floor(tubT / 0.9)) X.splash(tub.w.x, tub.w.z);
  }
  // walking past a creek with something to wash: one word about it (e = the water you stand at, handed back)
  function passing(e) { const s = S(); if (e && (s.soil || s.dirty) && said !== e.m && washable(e)) { said = e.m; X.toast(CREEK.includes(e.src) ? '🧺 A creek!' : '🧺 Water!', 'tap 💧 to wash your clothes', 6); } return e; }
  const chip = () => { const s = S(); return s.soil ? `<span class="low">👖 ${s.soil > 1 ? 'soiled' : 'wet pants'}</span>` : s.dirty ? '<span>🧺 laundry</span>' : ''; };
  // soiled: 1 pee, 2 worse. It smells, and it stays until it is washed
  function soil(n) { const s = S(); s.soil = Math.max(s.soil || 0, n); s.smell = Math.min(100, Math.max(n > 1 ? 85 : 35, (s.smell || 0) + (n > 1 ? 40 : 20))); said = null; return canChange() ? 'Tap 🧻 to change into your spare clothes, then wash these at the next water (💧).' : spare() ? 'Wash them at the next water (💧).' : 'No spare clothes in your pack, either. Rinse off at the next water (💧).'; }
  return {
    lunch, wash, row, washable, change, canChange, soil, hang, tick, frame, passing, chip, due: (e) => !!(S().soil || S().dirty) && washable(e), chafe: () => (S().soil > 1 ? 0.93 : 1),
    click(k) { if (k === 'br:change') { change(); return true; } if (!k.startsWith('br:')) return false; if (!L || L.leaving || !X.spot()) return true; k = k.slice(3); if (k === 'go') packUp(); else if (k === 'dry') dryIt(); else if (k === 'soak') { table(Food.flipSoak(S())); X.save(); } else if (k === 'feed') feed(); else eatIt(k); return true; }
  };
}
