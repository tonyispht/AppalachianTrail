// The spirit animal in the game (the same file in all four trail games): counting the trials while you hike, the panel, the celebrations, the card, and walking as the animal.
// It is a new body on your own hike and nothing else: every rule, the speed, the miles and the leaderboard stay those of the hiker. Other players see the animal with your trail name.
import { SPIRITS, LAST, readSpirit, writeSpirit, mergeSpirit, chooseSpirit, count, doneOf, have, amount } from './spirits.js';
import { makeScreenFx, makeAura } from './spiritfx.js';
import { drawQR } from './qr.js';
import { say } from './units.js';

const MI = 1609.344, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const CSS = `.spHead{display:flex;align-items:center;gap:12px;margin:0 0 6px}.spHead>i{font:400 46px/1 system-ui;font-style:normal;filter:drop-shadow(0 0 10px var(--sp))}.spHead h2{margin:0;color:var(--sp)}.spHead p{margin:2px 0 0;font-size:13.5px;opacity:.9}
.spBar{height:10px;border-radius:6px;background:rgba(240,232,200,.15);overflow:hidden;margin:8px 0 2px}.spBar i{display:block;height:100%;border-radius:6px;background:linear-gradient(90deg,var(--sp),#fff3c4)}
.spT{list-style:none;margin:8px 0;padding:0;display:grid;gap:6px}.spT li{display:grid;grid-template-columns:34px 1fr auto;gap:2px 9px;align-items:center;padding:7px 10px;border-radius:12px;background:rgba(240,232,200,.07);border:1px solid rgba(240,232,200,.12)}.spT li>i{font-style:normal;font-size:22px;grid-row:1/3;text-align:center}.spT b{font-size:14.5px}.spT span{font-size:12.5px;opacity:.85;grid-column:2/4}.spT em{font-style:normal;font-size:12.5px;font-variant-numeric:tabular-nums;opacity:.9;white-space:nowrap}
.spT .spBar{grid-column:2/4;height:5px;margin:3px 0 0}.spT li.ok{border-color:var(--sp);background:color-mix(in srgb,var(--sp) 18%,transparent)}.spT li.ok em{color:var(--sp);font-weight:700}.spT li.no{opacity:.55}
.spPick{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:8px;margin:10px 0}.spPick button{display:flex;flex-direction:column;align-items:center;gap:1px;padding:9px 6px;min-height:92px;border-radius:14px;border:1.5px solid color-mix(in srgb,var(--sp) 45%,transparent);background:color-mix(in srgb,var(--sp) 10%,rgba(12,20,14,.6))}.spPick button.on{border-color:var(--sp);box-shadow:0 0 0 1.5px var(--sp)}.spPick i{font-style:normal;font-size:32px;line-height:1.15}.spPick b{font-size:13.5px}.spPick small{font-size:11.5px;opacity:.85}
.spCard{display:block;width:100%;max-width:340px;margin:8px auto;border-radius:12px}`;
export const spiritCss = () => { if (!document.getElementById('spiritCss')) { const s = document.createElement('style'); s.id = 'spiritCss'; s.textContent = CSS; document.head.append(s); } };
/** the choices, for the hiker creator and for the panel */
export const pickHtml = (v, now) => `<div class="spPick">${Object.entries(SPIRITS).map(([k, q]) => `<button data-sp="${k}" class="${k === now ? 'on' : ''}" style="--sp:${q.c}"><i>${q.e}</i><b>${q.n}</b><small>${v.a[k]?.u ? '✨ unlocked' : doneOf(v, k) ? `${doneOf(v, k)} of ${LAST + 1} trials` : q.v}</small></button>`).join('')}</div>`;

// a bird on foot would never keep up with a hiker: it flies low along the path while you walk and comes down when you stop
export function spiritBody(c, dt, { x, z, yaw, speed, ground, fall = null, pose = 'stand', camD = 5, look = null, hold = null }) {
  if (c.beast.bird) { const up = speed > 0.12 && fall === null && hold === null; c.lift = (c.lift || 0) + ((up ? 1 : 0) - (c.lift || 0)) * Math.min(1, dt * 2.6); c.wt = (c.wt || 0) + dt; const L = c.lift; c.fly = L > 0.03 ? { y: ground(x, z) + L * (0.55 + c.h * 1.1 + Math.sin(c.wt * 1.9) * 0.08), air: { perch: 0, flap: 0.55 + 0.35 * L, soar: 0, dive: 0, brake: 0.3 + 0.5 * (1 - L), launch: up && L < 0.6 ? 0.6 : 0, roll: Math.sin(c.wt * 0.7) * 0.05, pitch: 0 } } : null; }
  c.pose = speed > 0.12 ? 'stand' : pose; c.put(x, z, yaw, ground); if (hold !== null) c.group.position.y = hold; if (fall !== null) { c.group.position.y = fall.y; c.group.rotation.x = fall.roll; } c.update(dt, c.beast.bird ? 0 : speed, camD, look);
}

// X: { box, S(), env(), at(), scene, audio, toast, note, closeAll, show, track, shot(w, h), url, trail, short, owner(), changed(), name(), sharing }
export function makeSpirit(X) {
  let v = readSpirit(), base = null, acc = 0, dirty = 0, saveT = 0, town = false, card = null, picking = false, swapAt = null, hushed = 0; const fx = makeScreenFx(), aura = makeAura(X.scene); spiritCss();
  const Q = () => SPIRITS[v.k], own = () => v.a[v.k], won = () => !!own()?.u;
  function keep() { dirty = 0; saveT = 0; if (X.sharing) { v = mergeSpirit(v, readSpirit()); writeSpirit(v); } }
  addEventListener('pagehide', () => dirty && keep()); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (dirty) keep(); } else if (X.sharing) { const o = readSpirit(); if (o.t > v.t) v = mergeSpirit(o, v); base = null; } });
  function add(c, by) {
    if (!v.k || !(by > 0)) return; const got = count(v, c, by); dirty = 1; for (const i of got) { if (i === 'all') unlocked(); else if (i !== LAST) trial(i); } if (got.length) { keep(); if (X.panel()) draw(); }
  }
  function trial(i) {
    const q = Q(), [, , icon, name, what] = q.t[i], n = doneOf(v); X.note(`Spirit trial done: ${name}. ${what}. ${n} of ${LAST + 1} for the ${q.n}.`); X.track('milestone', { what: 'trial', to: `${q.n} ${n} of ${LAST + 1}` });
    fx.play({ c: q.c, icon, top: `${q.e}  ${q.n.toUpperCase()} · TRIAL DONE`, title: name, sub: n === LAST ? 'One trial left, and it has just opened' : say(what), of: [n, LAST + 1], start: () => { aura.burst(4, q.c); X.audio.fanfare?.(0); } });
  }
  function unlocked() {
    const q = Q(); X.note(`All ${LAST + 1} trials done. From today the ${q.n} walks with me, and I with it.`); X.track('milestone', { what: 'spirit', to: q.n });
    fx.play({ big: true, c: q.c, icon: q.e, top: 'YOUR SPIRIT ANIMAL', title: q.n, sub: q.say, of: [LAST + 1, LAST + 1], start: () => { aura.burst(7, q.c); X.audio.fanfare?.(1); }, boom: () => { v.on = 1; v.t = Date.now(); keep(); X.changed(); X.audio.fanfare?.(2); X.call(v.k); }, end: () => cardPanel() });
  }
  // what the hike looks like now, to compare with a moment ago
  const look = (S) => ({ S, cid: S.cid, hiked: S.hiked || 0, off: S.offMi || 0, up: S.up || 0, nights: S.nights || 0, meals: S.meals || 0, shelters: S.visited?.length || 0, photos: (S.journal || []).reduce((a, q) => a + (q.photo ? 1 : 0), 0), selfies: S.selfies || 0, tunes: S.tunes || 0, zero: S.zeroDays || 0, picnics: S.picnics || 0, washes: S.washes || 0, hangs: S.hangs || 0, logs: Object.keys(S.logs || {}).length, water: S.water || 0 });
  function tick(dt) {
    const p = X.at(), on = body(); aura.tick(dt, p.x, p.y, p.z, p.h, !!on && p.shown, on && Q()?.c); acc += dt; if (dirty && (saveT += dt) > 8) keep(); if (acc < 0.25) return; const sec = acc; acc = 0;
    const E = X.env(), S = X.S(); if (!E || !v.k || won()) { base = null; return; } const b = base, a = (base = look(S)); if (!b || b.S !== S) { town = E.town; return; }
    const d = (k) => a[k] - b[k], met = d('hiked') + d('off'); if (met < 0 || met > 900) return;
    const r = own(), day = `${X.short}|${S.cid || ''}|${E.day}`; if (r.day?.k !== day) r.day = { k: day, m: 0, b: 0, e: 0 };
    const dawn = E.hour > E.rise - 1 && E.hour < E.rise + 1.5, dusk = E.hour > E.set - 1.5 && E.hour < E.set + 1;
    if (met > 0) {
      const m = met / MI; add('mi', m); if (E.night > 0.6) add('night', m); if (dawn) add('dawn', m); if (dusk) add('dusk', m); if (E.rain > 0.3) add('rain', m); if (E.fog > 0.4) add('fog', m); if (E.temp < 45) add('cold', m); if (E.temp > 75) add('hot', m); if (E.lb >= 30) add('heavy', m); if (E.lb <= 20) add('light', m); if (S.energy > 70) add('fresh', m); if (E.run) add('run', m); if (E.grade > 0.1) add('steep', d('hiked') / MI); add('wild', d('off') / MI);
      if (!v.a[v.k]) return; r.day.m += m; if (r.day.m >= 15 && !r.day.b) { r.day.b = 1; add('day15', 1); } if (!r.day.e && E.hour > 2 && E.hour < E.rise - 0.1) { r.day.e = 1; add('early', 1); }
    } else if (E.stand) { add('still', sec / 60); if (E.night > 0.6) add('hush', sec / 60); }
    if (d('up') > 0 && d('up') < 900) add('up', d('up') * 3.28084); const few = (k, c = k) => { const q = d(k); if (q > 0 && q < 6) add(c, q); }; for (const k of ['meals', 'shelters', 'photos', 'selfies', 'tunes', 'zero', 'picnics', 'washes', 'hangs', 'logs']) few(k); { const q = d('nights'); if (q > 0 && q < 4) { add('nights', q); add(E.wild ? 'camp' : 'bunk', q); } } if (d('water') > 0.4) add('fills', 1); if (E.town && !town) add('towns', 1); town = E.town;
  }
  const body = () => (v.on && won() && !X.S().visit ? v.k : '');
  function saw(k) { if (!v.k || won() || X.S().visit || !/^[a-z]{2,14}$/.test(k)) return; const r = own(); if ((r.sk ||= []).includes(k)) return; r.sk.push(k); add('seen', 1); }

  /* ---------- the panel ---------- */
  function draw() {
    const B = X.box, q = Q(), y = B.scrollTop; if (!q || picking) { B.innerHTML = `<h2>✨ Choose your spirit animal</h2><p>Each animal asks for its own twelve trials. They take many miles. When all are done you can walk the trail as that animal, on your own hike, and other hikers see it. All four trails count together.</p>${pickHtml(v, v.k)}<div class="choices"><button data-close>${q ? 'Keep my animal' : 'Not now'}</button></div>`; return; }
    const n = doneOf(v), T = q.t, ready = T.every((t, i) => i === LAST || own().d[i]);
    B.innerHTML = `<div class="spHead" style="--sp:${q.c}"><i>${q.e}</i><div><h2>${q.n}</h2><p>${q.v}. ${q.say}</p></div></div><div class="spBar" style="--sp:${q.c}"><i style="width:${n / T.length * 100}%"></i></div><p style="margin:4px 0">${won() ? `✨ <b>Unlocked ${new Date(own().u).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}.</b> ${v.on ? 'You are walking as your spirit animal. Everything else is the same hike at the same speed.' : 'You can walk your own hike as your spirit animal whenever you like.'}` : `<b>${n} of ${T.length} trials done.</b> They counted from the day you chose. All four trails count together.`}</p>
      ${won() ? `<div class="choices"><button data-spa="${v.on ? 'off' : 'on'}" class="big">${v.on ? '🥾 Walk as my hiker' : `${q.e} Walk as the ${q.n}`}</button></div>` : ''}
      <ul class="spT" style="--sp:${q.c}">${T.map((t, i) => { const [c, need, icon, name, what] = t, ok = !!own().d[i], shut = i === LAST && !ready, h = have(v, v.k, i); return `<li class="${ok ? 'ok' : shut ? 'no' : ''}"><i>${ok ? '✅' : shut ? '🔒' : icon}</i><b>${name}</b><em>${ok ? 'done' : shut ? 'last trial' : `${amount(c, h)} of ${amount(c, need)}`}</em><span>${shut ? `${what}. Opens when the other eleven are done` : what}</span>${ok || shut ? '' : `<div class="spBar"><i style="width:${clamp(h / need, 0, 1) * 100}%"></i></div>`}</li>`; }).join('')}</ul>
      <div class="choices two"><button data-spa="card">📸 ${won() ? 'My spirit card' : 'Progress card'}</button><button data-spa="pick">🔁 Another animal</button>${X.owner() && !won() ? '<button data-spa="test">🔧 Finish all (only you)</button>' : ''}<button data-close>Close</button></div>`; B.scrollTop = y;
  }
  function open(pick) { X.closeAll(); picking = !!pick; draw(); X.show(); }
  function choose(k, quiet, here) { if (!SPIRITS[k] || k === v.k) return false; v = chooseSpirit(v, k); base = null; keep(); X.changed(); if (!quiet) { const q = Q(); if (!here) X.toast(`${q.e} ${q.n}`, doneOf(v) ? 'its trials go on where you left them' : 'your trials begin now: ☰ > Hiker > Spirit animal', 6); aura.burst(3.5, q.c); X.audio.fanfare?.(0); X.track('milestone', { what: 'chose', to: q.n }); } return true; }
  function wear(on) { if (!won()) return; v.on = on ? 1 : 0; v.t = Date.now(); keep(); aura.burst(3.5, Q().c); X.audio.fanfare?.(0); X.changed(); if (on) X.call(v.k); X.toast(on ? `${Q().e} You are the ${Q().n}` : '🥾 Back on two feet', on ? 'the same hike at the same speed' : '', 4); }

  /* ---------- the card ---------- */
  function drawCard(hero) {
    const W = 1080, H = 1350, q = Q(), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), HERO = 640, all = won(), n = doneOf(v), T = q.t, name = X.name() || 'A hiker';
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#142018'); bg.addColorStop(1, '#070c09'); g.fillStyle = bg; g.fillRect(0, 0, W, H); if (hero) { const k = Math.max(W / hero.width, HERO / hero.height); g.save(); g.beginPath(); g.rect(0, 0, W, HERO); g.clip(); g.drawImage(hero, (W - hero.width * k) / 2, (HERO - hero.height * k) / 2, hero.width * k, hero.height * k); g.restore(); }
    { const s = g.createLinearGradient(0, HERO - 330, 0, HERO); s.addColorStop(0, 'rgba(7,12,9,0)'); s.addColorStop(1, 'rgba(7,12,9,.96)'); g.fillStyle = s; g.fillRect(0, HERO - 330, W, 331); const z = g.createRadialGradient(W / 2, HERO, 40, W / 2, HERO, 760); z.addColorStop(0, q.c + '66'); z.addColorStop(1, q.c + '00'); g.fillStyle = z; g.fillRect(0, 0, W, H); }
    g.textAlign = 'center'; g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 18; const fit = (t, size, f, max) => { let s = size; do g.font = f.replace('$', s); while (g.measureText(t).width > max && (s -= 3) > 24); };
    fit(name, 62, '700 $px Georgia, serif', W - 340); g.fillStyle = '#f4efdc'; g.fillText(name, W / 2, HERO - 150); g.fillStyle = '#f4efdc'; g.font = 'italic 34px Georgia, serif'; g.fillText(all ? 'walks the trail as the' : 'is on the way to the', W / 2, HERO - 104); fit(`${q.e} ${q.n}`, 104, '700 $px Georgia, serif', W - 100); g.fillStyle = q.c; g.fillText(`${q.e} ${q.n}`, W / 2, HERO - 10); g.shadowBlur = 0;
    g.fillStyle = 'rgba(244,239,220,.86)'; fit(`“${q.say}”`, 31, 'italic $px Georgia, serif', W - 120); g.fillText(`“${q.say}”`, W / 2, HERO + 50);
    { const Z = 206; if (drawQR(g, W - Z - 24, 24, Z, X.url)) { g.fillStyle = '#fff'; g.font = '600 24px Georgia, serif'; g.shadowBlur = 10; g.fillText('Scan to play', W - Z / 2 - 24, 24 + Z + 32); g.shadowBlur = 0; } }
    const cols = 4, gx = 48, cw = (W - gx * 2) / cols, y0 = HERO + 84, ch = 158; T.forEach((t, i) => { const ok = !!own().d[i], x = gx + (i % cols) * cw + cw / 2, y = y0 + Math.floor(i / cols) * ch; g.globalAlpha = ok ? 1 : 0.38; g.beginPath(); g.arc(x, y + 46, 43, 0, 7); g.fillStyle = ok ? q.c : '#4a544b'; g.fill(); g.beginPath(); g.arc(x, y + 46, 36, 0, 7); g.fillStyle = '#111a14'; g.fill(); g.font = '40px system-ui'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(t[2], x, y + 49); g.textBaseline = 'alphabetic'; g.fillStyle = '#f4efdc'; fit(t[3], 23, '600 $px Georgia, serif', cw - 14); g.fillText(t[3], x, y + 118); g.globalAlpha = 1; });
    const y1 = y0 + ch * 3 + 24; g.fillStyle = '#f1d98c'; g.font = '700 34px Georgia, serif'; g.fillText(say(all ? `All ${T.length} trials done · ${new Date(own().u).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}` : `${n} of ${T.length} trials done`), W / 2, y1); g.fillStyle = '#8fcf8a'; g.font = '600 29px Georgia, serif'; g.fillText(`${X.trail} · play it free: ${X.url.replace('https://', '')}`, W / 2, H - 28, W - 60); return c;
  }
  function cardPanel() { if (!v.k) return open(true); X.closeAll(); let hero = null; try { hero = X.shot(1080, 640); } catch { /* without a picture */ } card = drawCard(hero); X.box.innerHTML = `<h2>${won() ? `${Q().e} You are the ${Q().n}` : `${Q().e} On the way`}</h2><img class="spCard" alt="Your spirit animal card" src="${card.toDataURL('image/jpeg', 0.88)}"><div class="choices two"><button data-spa="share">📤 Share</button><button data-spa="save">⬇️ Save</button><button data-spa="list">✨ My trials</button><button data-close>${won() ? 'Walk on' : 'Close'}</button></div>`; X.show(); }
  async function send(how) {
    if (!card) return; const blob = await new Promise((r) => card.toBlob(r, 'image/png')); if (!blob) return; const q = Q(), f = `${(X.name() || 'Hiker').replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'Hiker'} ${q.n}.png`, file = new File([blob], f, { type: 'image/png' }), text = won() ? `I unlocked my spirit animal, the ${q.n}, and now I walk the ${X.trail} as one. Play it free: ${X.url}` : `${doneOf(v)} of ${LAST + 1} trials done on the way to my spirit animal, the ${q.n}. Play it free: ${X.url}`;
    if (how === 'share' && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: `My spirit animal: ${q.n}`, text, url: X.url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); if (how === 'share') X.toast('Saved to your downloads', 'this device cannot open the share sheet, so post the picture yourself', 5);
  }
  document.addEventListener('click', (e) => { const t = e.target.closest?.('[data-spirit],[data-spa],#boardBox [data-sp]'); if (!t) return; if (t.dataset.spirit !== undefined) return open(); if (t.dataset.sp) { choose(t.dataset.sp, false, true); picking = false; return draw(); }
    const a = t.dataset.spa; if (a === 'on' || a === 'off') { X.closeAll(); wear(a === 'on'); } else if (a === 'card') cardPanel(); else if (a === 'list') open(); else if (a === 'pick') { picking = true; draw(); X.box.scrollTop = 0; } else if (a === 'share' || a === 'save') send(a); else if (a === 'test' && X.owner()) { X.closeAll(); const r = own(); for (let i = 0; i < LAST; i++) r.d[i] ||= Date.now(); trial(LAST - 1); add(Q().t[LAST][0], 1e9); } });
  return { tick, saw, open, choose, wear, card: cardPanel, get now() { return body(); }, get v() { return v; }, get color() { return Q()?.c; }, get animal() { return Q(); }, add, get busy() { return fx.busy; }, reload() { v = readSpirit(); base = null; } };
}
