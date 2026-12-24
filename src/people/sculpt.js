// The finer body from the owner's Born To Live character game: 180 more shape sliders, exact body builds, and reading that game's character codes.
// data/sculpt.bin (tools/build_sculpt.py) is fetched only when a hiker has such a shape or the Shape tab is opened; without it the hiker keeps the plain build.
import * as THREE from 'three';
import { people } from './body.js';
import GROUPS from './sculpt.json';
import { file } from '../util.js';

export const SCULPT_GROUPS = GROUPS;                                  // [tab, title, [[key, label, two-sided, max, shape when below 0, shape when above 0]]]
const KEYS = Object.fromEntries(GROUPS.flatMap((g) => g[2].map((s) => [s[0], { side: s[2], max: s[3], lo: s[4], hi: s[5], face: g[0] !== 'body' }])));
export const known = (k) => { const b = k.endsWith('#r') ? k.slice(0, -2) : k; return Object.prototype.hasOwnProperty.call(KEYS, b) && (b === k || KEYS[b].side) ? KEYS[b] : null; };
const has = (o) => !!o && Object.keys(o).length > 0;
export const wantsSculpt = (look) => has(look.sculpt) || !!look.body;

let DATA = null, wait = null, failed = 0;
export const sculptReady = () => !!DATA || (failed && performance.now() - failed < 60000);
export function fetchSculpt() {
  if (DATA) return Promise.resolve(true);
  return (wait ||= (async () => {
    try {
      const r = await fetch(file('data/sculpt.bin')); if (!r.ok) throw new Error(r.status);
      const raw = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), n = new DataView(raw.buffer).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n))), at = 4 + n, D = people();
      if (H.NB !== D.NB || H.NP !== D.NP) throw new Error('another body');
      const by = {}; H.t.forEach(([name, len, ix, dx, scale, wide], i) => { const d = raw.slice(at + ix, at + ix + len * 2), idx = new Uint16Array(d.buffer); for (let k = 1; k < len; k++) idx[k] += idx[k - 1]; const b = raw.slice(at + dx, at + dx + len * 3 * (wide ? 2 : 1)); by[name] = by[i] = { idx, d: wide ? new Int16Array(b.buffer) : new Int8Array(b.buffer), s: scale, n: len }; });
      DATA = { by, mir: new Uint16Array(raw.slice(at + H.mir, at + H.mir + (H.NB + H.NP) * 2).buffer) }; failed = 0; return true;
    } catch (e) { failed = performance.now(); console.warn('finer shapes unavailable', e?.message || e); return false; } finally { wait = null; }
  })());
}
function push(P, t, w, right) {
  if (!t || !w) return; const { idx, d, n } = t, a = w * t.s, m = DATA.mir;
  if (right) for (let j = 0; j < n; j++) { const i = m[idx[j]] * 3; P[i] -= d[j] * a; P[i + 1] += d[n + j] * a; P[i + 2] += d[2 * n + j] * a; }
  else for (let j = 0; j < n; j++) { const i = idx[j] * 3; P[i] += d[j] * a; P[i + 1] += d[n + j] * a; P[i + 2] += d[2 * n + j] * a; }
}
const tall = (P) => { let a = 9, b = -9; for (let i = 1, n = people().NB * 3; i < n; i += 3) { if (P[i] < a) a = P[i]; if (P[i] > b) b = P[i]; } return b - a; };
// sh: { sculpt, body (exact build), cm, kid }
export function applySculpt(P, sh) {
  if (!DATA) return P; const T = DATA.by, B = sh.body;
  if (B) { const f = 1 - B.sex, m = B.sex, p = (B.prop - 0.5) * 2, c = (B.cup - 0.5) * 2, q = (B.firm - 0.5) * 2; for (const [g, w] of [['female', f], ['male', m]]) push(P, T[`p-${g}-${p < 0 ? 'uncommon' : 'ideal'}`], w * Math.abs(p)); push(P, T[`cup-${c < 0 ? 'min' : 'max'}`], f * Math.abs(c)); push(P, T[`firm-${q < 0 ? 'min' : 'max'}`], f * Math.abs(q)); }
  for (const [k, S] of Object.entries(KEYS)) {
    if (!sh.sculpt || (sh.kid && !S.face)) continue; const v = sh.sculpt[k] || 0, r = S.side ? sh.sculpt[k + '#r'] ?? v : 0;
    if (v) push(P, T[v < 0 ? S.lo : S.hi], Math.abs(v)); if (r) push(P, T[r < 0 ? S.lo : S.hi], Math.abs(r), true);
  }
  if (B && sh.cm) {                                                   // the skeleton grows or shrinks to the height; only what is left is scaled
    const h0 = tall(P), want = sh.cm / 100, d = want > h0 ? 'max' : 'min', put = (w) => { push(P, T['h-female-' + d], (1 - B.sex) * w); push(P, T['h-male-' + d], B.sex * w); };
    put(1); const gain = tall(P) - h0; put(Math.max(0, Math.min(1.2, (want - h0) / (gain || 1))) - 1);
  }
  return P;
}
// how much bigger the eyeballs are, and how far apart moving the eyes put them (person.js sizes the eyeballs by their distance)
export function eyeFactor(look) { if (!DATA || !look.sculpt) return 1; const q = (k) => { const v = look.sculpt[k] || 0; return (v + (look.sculpt[k + '#r'] ?? v)) / 2; }; return (1 + q('l-eye-scale') * 0.15) * (1 - q('l-eye-trans:in:out') * 0.077); }

/* ---------- checking what comes from outside ---------- */
const num = (v, lo, hi, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d), r2 = (v) => Math.round(v * 100) / 100;
export function cleanSculpt(o) {
  const out = {}; if (!o || typeof o !== 'object') return out;
  for (const [k, v] of Object.entries(o)) { const S = known(k); if (!S) continue; const x = r2(num(v, S.lo < 0 ? 0 : -2, Math.max(2, S.max), 0)); if (x || k.endsWith('#r')) out[k] = x; }
  for (const k of Object.keys(out)) if (k.endsWith('#r') && (out[k.slice(0, -2)] || 0) === out[k]) delete out[k];
  return out;
}
export function cleanBody(b) {
  if (!b || typeof b !== 'object' || !Array.isArray(b.mix)) return null; const n = (v, lo, hi, d) => Math.round(num(v, lo, hi, d) * 1000) / 1000;
  return { sex: n(b.sex, 0, 1, 0.5), m: n(b.m, 0, 1, 0.5), w: n(b.w, 0, 2.2, 0.5), mix: [0, 1, 2].map((i) => n(b.mix[i], 0, 1, 0.33)), prop: n(b.prop, 0, 1, 0.5), cup: n(b.cup, 0, 1.5, 0.5), firm: n(b.firm, 0, 1, 0.5), m0: n(b.m0, 0, 1, 0.5), w0: n(b.w0, 0, 1, 0.5) };
}

/* ---------- a character code from Born To Live ---------- */
const DEF = { gender: 0, age: 26, ht: 66, muscle: 0.55, weight: 0.45, prop: 0.75, african: 0.33, asian: 0.33, caucasian: 0.34, cup: 0.45, firm: 0.6, hair: 'Straight long', hairRoot: '#34221a', hairTip: '#53351f', hairStreak: '#c89d5e', streakA: 0, grey: 0, scalp: 0.35, stubble: 0, beardLen: 0, beardC: '#53351f', brow: 'Natural', browC: '#34221a', tone: '#d6a27e', irisIn: '#8a5a2a', freckles: 0, moles: 0.1, creases: 0, lipC: '#a5383f', lipOp: 0.15, linerOp: 0.3, shadowC: '#7c4a3a', shadowOp: 0, blushOp: 0.1, top: 'Tank top', bottom: 'Cargo pants', shoes: 'Sneakers', bandC: '#e3267f', band: 0 };
const HAIR = { Cropped: 'crop', Tousled: 'swept', 'Side part': 'sidefringe', Crew: 'combed', Pompadour: 'ridges', Spiked: 'spikes', Afro: 'shortafro', 'Curly puff': 'puffs', Bob: 'sidebob', 'Layered bob': 'layeredbob', 'Fringe bob': 'bangsbob', Shaggy: 'chopbob', 'Side sweep': 'flowing', 'Long waves': 'waves', Flowing: 'wispy', 'Loose layers': 'layers', 'Straight long': 'straight', Ponytail: 'tail', Braid: 'sidebraid', 'Top bun': 'lowbun' };
const BEARD = { 'Full beard': 'trimmed', 'Viking beard': 'viking', Scruffy: 'scruff', Goatee: 'goatee' }, BROW = { 'Thin arch': '6', Natural: '1', Straight: '12', Bold: '9', Angled: '2' };
// name there: [name here, its colour where it is a plain one here]. Everything else has the same name, written small
const slug = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const TOP = { 'Dirt bike tee': ['bike'], 'Riding jacket': ['rider'], 'T-shirt': ['basic'], Polo: ['polo', '#9a9a9a'], 'Knit sweater': ['fisher', '#7a2a2a'], 'Tank top': ['keyhole'], Camisole: ['paisley'], Bodice: ['bodice'], 'Mail tunic': ['mail'], 'Sports top': ['sporty'], 'Lace balconette': ['lace'] };
const BOTTOM = { 'Cutoff shorts': ['frayed'], 'Cargo pants': ['cargos'], 'Wool trousers': ['wool', '#3a3a3c'], 'Denim shorts': ['jeanshort'], 'Leather breeches': ['breeches'], Leggings: ['legging'], Briefs: ['sporty'], 'Lace briefs': ['lace'] };
const OUTFIT = { 'Shirt and jeans': 'shirtjeans', 'Jacket and jeans': 'jacketjeans', Dungarees: 'dungarees', 'Tee and jeans': 'teejeans', Activewear: 'active', 'Blouse and skirt': 'blouseskirt', 'Suit and tie': 'suit', 'Dinner jacket': 'dinner', 'Tailored suit': 'ladysuit', 'Shift dress': 'shift', 'Full-skirt dress': 'fulldress', 'Halter gown': 'gown', Kimono: 'kimono', 'Monk robe': 'robe', 'Cyborg suit': 'cyborg', Skinsuit: 'skinsuit', 'Sci-fi armor': 'armor' };
// what is worn together: [top, bottom, whether the top belongs to it on everyone]
const SWIM = { 'Brazilian bikini': ['brazil', 'brazil'], 'Bandeau bikini': ['bandeau', 'bandeau'], 'Frill bikini': ['frill', 'frill'], 'Polka two-piece': ['polka', 'polka'], 'One-piece': ['onepieceswimsuit'], 'Racing suit': ['racingswimsuit'], 'Plunge suit': ['plungeswimsuit'], 'Retro suit': ['retroswimsuit'], 'Swim briefs': [null, 'swimbriefs'], Jammers: [null, 'jammers'], 'Board shorts': [null, 'boardshorts'], 'Rash guard set': ['rashguard', 'boardshorts', 1], Wetsuit: ['wetsuit'], 'Shorty wetsuit': ['shortywetsuit'] };
const SHOE = { 'Cowgirl boots': 'cowgirl', Sneakers: 'sneaker', Trainers: 'trainer', 'Leather shoes': 'oxford', Loafers: 'loafer', 'Ballet flats': 'ballet', 'Platform boots': 'platform', 'Viking boots': 'viking', 'Tall boots': 'heroine', 'Cuffed boots': 'hero', 'Ankle boots': 'ankle' };
const HAT = { Fedora: 'fedora', Cloche: 'cloche', 'Newsboy cap': 'newsboy', 'Santa hat': 'xmas', 'Knight helm': 'helm', Hood: 'hood' }, GLASS = { Wire: 'wire', Library: 'library', 'Thick frame': 'thick', Shades: 'hex', Aviator: 'browline', Round: 'roundgold' }, PRINT = [null, 'b-plain', 'b-stripes', 'b-dots', 'b-gingham', 'b-floral', 'b-camo', 'b-leopard', 'b-tiedye', 'b-lace', 'b-tartan'];
const mixHex = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
// the text of a code, or null when it is something else
export function readCode(text) {
  const t = String(text).trim(); let o = null; if (t.length < 12 || t.length > 40000) return null;
  try { o = JSON.parse(t[0] === '{' ? t : new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s+/g, '')), (c) => c.charCodeAt(0)))); } catch { return null; }
  if (!o || typeof o !== 'object' || Array.isArray(o) || o.look || (o.top && typeof o.top === 'object')) return null;
  return ['gender', 'ht', 'tone', 'irisIn', 'african', 'armDown', 'hairRoot', 'shoes', 'cup', 'outfit'].some((k) => k in o) || Object.keys(o).some((k) => known(k)) ? o : null;
}
export function fromBornToLive(o) {
  const v = { ...DEF, ...o }, n = (k, lo, hi) => num(v[k], lo, hi, DEF[k]), g = n('gender', 0, 1), sex = g >= 0.5 ? 'm' : 'f', wild = o.wild ? 2 : 1, muscle = n('muscle', 0, 1), weight = n('weight', 0, 2.2), size = Math.max(0, Math.min(1, (weight - 0.15) / 1.4)), sc = {};
  for (const [k, S] of Object.entries(KEYS)) { const a = num(o[k], -3, 3, 0) * wild, b = S.side ? num(o[k + '#r'], -3, 3, 0) * wild : a; if (a) sc[k] = a; if (S.side && b !== a) sc[k + '#r'] = b; }
  const own = (x) => Object.prototype.hasOwnProperty.call(o, x), hex = (c) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : null), look1 = (part, plain) => { const amt = num(v[part + 'Amt'], 0, 1, 0), dye = amt > 0.02 && hex(v[part + 'Tint']), pat = PRINT[Math.round(num(v[part + 'Pat'], 0, 10, 0))]; return { color: dye || plain || null, ...(dye && !plain ? { amt } : {}), ...(v[part + 'Rough'] ? { gloss: v[part + 'Rough'] } : {}), ...(v[part + 'Loose'] ? { loose: v[part + 'Loose'] } : {}), ...(pat ? { pattern: pat, accent: hex(v[part + 'C2']) || '#25305a', ps: num(v[part + 'Ps'], 0.4, 2.2, 1) } : {}) }; };
  const piece = (T, name, part) => { const e = T[name] || [slug(name)]; return { kind: e[0], ...look1(part, e[1]) }; }, none = { kind: 'none', color: null };
  // the same choices that game makes about what goes with what
  const sw = SWIM[v.swim], legs = !!(v.outfit || v.bottom), fem = v.uTop || g < 0.62, full = !v.outfit && sw && sw[0] && !sw[1];
  let top = none, bottom = none;
  if (v.outfit && OUTFIT[v.outfit]) top = { kind: OUTFIT[v.outfit], ...look1('outfit') };
  else { if (v.top && !full) top = piece(TOP, v.top, 'top'); else if (sw && sw[0] && (full || fem || sw[2])) top = { kind: sw[0], ...look1('swim') }; else if (fem) top = v.swim ? { kind: 'rashguard', ...look1('swim') } : piece(TOP, v.bra || 'Sports top', 'bra'); bottom = v.bottom ? piece(BOTTOM, v.bottom, 'bottom') : sw ? { kind: sw[1] || 'swimbriefs', ...look1('swim') } : piece(BOTTOM, v.brief || 'Briefs', 'brief'); }
  if (sex === 'm' && bottom.kind === 'sporty' && !own('brief')) bottom = { kind: 'boxerbriefs', color: null };
  const beard = sex === 'm' ? v.beard && BEARD[v.beard] ? { style: BEARD[v.beard], len: Math.max(0, Math.min(1, 0.5 + num(v.beardLen, -0.5, 1, 0) * 0.5)), color: v.beardTint ? v.beardC : null } : v.stache ? { style: 'chevron', len: 0.5, color: v.beardTint ? v.beardC : null } : n('stubble', 0, 1) > 0.15 ? { style: 'stubble', len: n('stubble', 0, 1) } : { style: 'none', len: 0.4 } : { style: 'none', len: 0.4 };
  const scalp = num(v.scalp, 0, 1.6, 0.35), hair = v.hair && HAIR[v.hair], frayed = !v.outfit && v.bottom === 'Cutoff shorts', band = v.band === 1 || (v.band !== 2 && frayed);
  return {
    v: 1, sex, age: Math.round(n('age', 20, 85)), cm: Math.round(n('ht', 36, 82) * 2.54), size, muscle, face: 0, skin: v.tone, freckles: n('freckles', 0, 1), eyes: v.irisIn, moles: n('moles', 0, 1) > 0.15 ? n('moles', 0, 1) : 0, lines: Math.min(1, num(v.creases, 0, 1.5, 0) / 1.5),
    body: { sex: g, m: muscle, w: weight, mix: [n('african', 0, 1), n('asian', 0, 1), n('caucasian', 0, 1)], prop: n('prop', 0, 1), cup: n('cup', 0, 1.5), firm: n('firm', 0, 1), m0: muscle, w0: size }, sculpt: sc,
    hair: { style: hair || (scalp > 0.6 ? 'buzz' : 'bald'), len: hair ? Math.max(0, Math.min(1, 0.5 + num(v.hairLen, -0.6, 1, 0) * 0.5)) : Math.max(0, Math.min(1, scalp - 0.9)), vol: num(v.hairVol, -0.5, 1, 0), color: v.hairRoot, grey: n('grey', 0, 1), mix: 'none', color2: v.hairTip, tip: v.hairTip, tipAt: num(v.hairBlend, 0, 1, 0.55), streakC: v.hairStreak, streakA: n('streakA', 0, 1), shine: num(v.hairShine, 0, 1, 0.5), wide: num(v.hairW, -1, 1, 0), deep: num(v.hairD, -1, 1, 0), up: num(v.hairUp, -1, 1, 0) }, beard,
    brows: BROW[v.brow] || (v.brow ? '1' : 'none'), browColor: v.browTint ? v.browC : null, lips: n('lipOp', 0, 1) > 0.4 ? v.lipC : null, liner: sex === 'f' ? n('linerOp', 0, 1) : 0, shadow: n('shadowOp', 0, 1) > 0.2 ? v.shadowC : null, blush: n('blushOp', 0, 1),
    top, bottom, shoes: v.shoes && SHOE[v.shoes] ? { kind: SHOE[v.shoes], ...look1('shoes', /^(Tall|Cuffed) boots$/.test(v.shoes) && !(v.shoesAmt > 0.05) ? '#4a3226' : null) } : { kind: 'none' }, hat: { kind: HAT[v.hat] || 'none', ...look1('hat') },
    glasses: { style: GLASS[v.glasses] || 'none', lens: '#2b2d30', frame: v.glassesAmt > 0.02 ? hex(v.glassesTint) : null, tint: v.glasses === 'Shades' || v.glasses === 'Aviator' ? num(v.lens, 0, 1.5, 0.6) * 1.4 : 0 },
    lashes: v.lash === null ? 'none' : v.lash === 'Dramatic' ? 's5' : 's1', nails: v.nails ? { kind: slug(v.nails), color: v.nailC, shine: num(v.nailShine, 0, 1, 0.8) } : null,
    pose: v, phys: { live: v.idleAmt, stride: v.stride, body: v.bounce, hair: v.hairPhys, cloth: v.clothPhys },
    sk: { ...Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x === 'number')), gender: g, ...Object.fromEntries(['irisOut', 'sclera', 'lipC', 'tatC', 'shadowC', 'linerC', 'blushC', 'paintC', 'iris2In', 'iris2Out', 'lashC'].map((k) => [k, v[k]])), brow: { 'Thin arch': '1', Natural: '3', Straight: '5', Bold: '6', Angled: '10' }[v.brow], stache: !!v.stache && !!v.beard },
    hip: band ? 'hipband' : 'none', hipColor: v.bandC, tattoos: [], pack: {}
  };
}
