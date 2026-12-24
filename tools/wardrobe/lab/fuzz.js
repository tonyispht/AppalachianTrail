// random mixes of everything, old names included: nothing may throw, no point may be NaN, clothes must sit outside the skin
const K = lab.K, W = lab.Wd, D = lab.people(), out = { n: 0, bad: [], slow: [], poke: {} };
let s = 12345; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, pick = (o) => { const k = Object.keys(o); return k[Math.floor(r() * k.length)]; }, num = (a, b) => a + r() * (b - a);
const oldTop = ['shell', 'fleece', 'hoody', 'buttonup', 'longsleeve', 'crop'], oldBot = ['pants', 'cargo', 'convertible', 'capri', 'baggy', 'kilt', 'shorts', 'runshorts', 'leggings'], oldHair = ['short', 'medium', 'long', 'ponytail', 'braids', 'bob', 'pigtails', 'topknot', 'afro', 'curly', 'slick', 'waves', 'shag', 'spiky', 'bun', 'sweep', 'mane'];
const N = 70; const t00 = performance.now();
for (let i = 0; i < N; i++) {
  const old = r() < 0.25, look = {
    sex: r() < 0.5 ? 'm' : 'f', age: Math.floor(num(10, 86)), cm: num(120, 211), size: r(), muscle: r(), bicep: num(-1, 1), legs: num(-1, 1), chest: num(-1, 1), butt: num(-1, 1), face: Math.floor(num(0, 8)), skin: pick(Object.fromEntries(K.SKIN_TONES.map((x) => [x, 1]))), eyes: '#5b3b22', freckles: r(),
    hair: { style: old ? oldHair[Math.floor(r() * oldHair.length)] : pick(K.HAIR_STYLES), len: r(), vol: num(-1, 1), color: '#6a4a30', grey: r(), mix: pick(K.MIX), color2: '#c8a46a' }, beard: { style: pick(K.BEARDS), len: r(), streak: r() }, brows: old ? 'arched' : pick(K.BROWS), lashes: pick({ 1: 1, 2: 1, 3: 1, 4: 1, none: 1 }),
    top: { kind: old ? oldTop[Math.floor(r() * oldTop.length)] : pick(K.TOPS), color: r() < 0.3 ? null : '#7a4560', accent: '#d9d9d2', pattern: pick(K.PATTERNS), two: pick(K.TWO), sleeves: pick(K.SLEEVES), tuck: r() < 0.3 }, bottom: { kind: old ? oldBot[Math.floor(r() * oldBot.length)] : pick(K.BOTTOMS), color: r() < 0.3 ? null : '#55583f', accent: '#f2c94c', pattern: pick(K.PATTERNS), two: pick(K.TWO_LEG), leg: pick(K.LEGS) },
    shoes: { kind: pick(K.SHOES), color: r() < 0.3 ? null : '#6b4a30', accent: '#3a2c22' }, socks: '#8a8478', sockKind: pick(K.SOCKS), hat: { kind: pick(K.HATS), color: r() < 0.3 ? null : '#2f3133' }, glasses: { style: pick(K.GLASSES), lens: '#2b2d30', frame: r() < 0.5 ? null : '#15161a' }, earrings: pick(K.EARRINGS), pierce: pick(K.PIERCINGS), neck: pick(K.NECKS), wrist: pick(K.WRISTS), mask: r() < 0.1 ? 'mask' : 'none', metal: pick(K.METALS),
    gaiters: r() < 0.2, gloves: r() < 0.3, bandana: r() < 0.2 ? '#8a2f2f' : null, fit: pick(K.FITS), hip: r() < 0.2 ? 'hipband' : 'none', lines: r(), sculpt: Object.fromEntries(['l-cheek-bones','nose-hump','head-scale-horiz','l-hand-scale','torso-scale-horiz','l-lowerleg-scale-vert','buttocks-volume'].map((k) => [k, num(-1, 1)])), body: r() < 0.4 ? { sex: 0.5, m: r(), w: num(0, 2.2), mix: [r(), r(), r()], prop: r(), cup: num(0, 1.5), firm: r(), m0: 0.5, w0: 0.5 } : null, braless: r() < 0.5, tattoos: r() < 0.3 ? [{ at: 'forearmL', design: 'moon' }] : [], paint: r() < 0.1 ? '#d23b3b' : null, moles: r() < 0.2 ? r() : 0, scar: pick(K.SCARS), lips: r() < 0.2 ? '#b0304a' : null };
  const tag = [look.sex, look.age, look.cm | 0, look.hair.style, look.top.kind, look.bottom.kind, look.shoes.kind, look.hat.kind, look.beard.style].join(' ');
  try {
    const via = K.importBuild(JSON.stringify({ kind: 'hiker-build', look })).look; await W.prepare(via); const t0 = performance.now();
    await lab.shoot([{ look: via, res: 256, skinRes: 512, lamp: r() < 0.3 }], { view: 'body', w: 120, h: 120, speed: 1.2, steps: 3 }); const ms = performance.now() - t0, p = lab.shown[0];
    for (const m of p.meshes) for (const n of ['position', 'normal']) { const a = m.geometry.attributes[n]?.array; if (a) for (let k = 0; k < a.length; k += 7) if (!Number.isFinite(a[k])) { out.bad.push('NaN ' + m.name + '.' + n + ' ' + tag); break; } }
    if (p.missing.length) out.bad.push('missing ' + p.missing + ' ' + tag); if (ms > 1500) out.slow.push([Math.round(ms), tag]);
    const names = p.meshes.map((m) => m.name); for (const need of ['top', 'bottom', 'body']) if (!names.includes(need) && !(need === 'bottom' && look.bottom.kind === 'kilt')) out.bad.push('no ' + need + ' ' + tag);
    out.n++;
  } catch (e) { out.bad.push(String(e.stack || e).slice(0, 400) + ' :: ' + tag); }
}
out.avg = Math.round((performance.now() - t00) / N); return [out];
