// The end of a section and what comes after it: keep walking, or travel to another section with the same hiker. The same file in all four trail games.
// Rules and counting: section.js. The page to choose from: sectionui.js.
import { charged } from './gear.js';
import { secOf, startSection, secTally, endSection, onward, wholeTrail, coveredMiles, secMile } from './section.js';
const LB = 7;                                              // dollars for a pound of food, as in the shops
const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const iso = (d) => d.toISOString().slice(0, 10), DAY = 864e5;

/** X: { S(), MI, total, $, show, toast, trail, dir, jump, settle, save, hud, post, walk(on), clock(), fmt(h), close, stats(), card() -> Promise(canvas), whole(), trailName } */
export function makeSections(X) {
  const $ = X.$, S = () => X.S(), trail = X.trail, fkt = () => (S().type === 'fkt' ? X.clock() : 0);
  function panel(first) {
    const s = S(), c = s.sec, T = secTally(s, trail.day(), fkt()), end = s.route === 'sobo' ? c.a : c.b, place = s.route === 'sobo' ? c.f : c.t, next = onward(trail.sections.tiles, end, s.route, trail.sections.name), all = wholeTrail(s, X.total);
    const row = (a, b) => `<div class="row"><span>${a}</span><b>${b}</b></div>`;
    $('statsBox').innerHTML = `<h2>🧩 ${esc(place)}. Section finished${s.name ? `, ${esc(s.name)}` : ''}.</h2><p><b>${esc(c.n)}</b>: ${(c.b - c.a).toFixed(1)} mi in ${T.days} day${T.days === 1 ? '' : 's'}.</p>
      ${T.rode >= 0.5 ? `<p>${T.rode.toFixed(0)} mi of it went by car, so it is not counted as walked. You can always come back for them.</p>` : ''}${all ? `<p class="good"><b>That was the last piece. You have now hiked the whole ${esc(X.trailName)}, section by section.</b></p>` : ''}
      <img id="finCard" alt="Your section card" style="min-height:120px"><div class="choices"><button data-card="share">📤 Share my card</button><button data-card="save">⬇️ Save the image</button></div>
      <h3>What next?</h3><div class="choices">${next ? `<button data-sec="on">🥾 Keep walking: ${esc(next.n)} · ${(next.b - next.a).toFixed(1)} mi</button>` : ''}<button data-sec="pick">🧩 Choose another section</button></div><p class="note">Your hiker, pack, money, body and trail legs come with you.</p>
      <h3>This section</h3>${row('On foot', `${T.miles.toFixed(1)} mi`)}${row('Climbed', `${Math.round(T.up * 3.28084).toLocaleString('en-US')} ft`)}${row('Nights out', T.nights)}${row('Shelters and camps reached', T.shelters)}${s.type === 'fkt' ? row('Your time', X.fmt(T.fkt)) : ''}${row('Sections finished, all together', `${coveredMiles(s).toFixed(0)} of ${Math.round(X.total).toLocaleString('en-US')} mi`)}
      <div class="choices"><button data-close>Take in the view</button></div>`;
    X.show('statsBox'); $('statsBox').scrollTop = 0;
    X.card().then((cv) => { const im = $('finCard'); if (im) im.src = cv.toDataURL('image/jpeg', 0.88); }).catch((e) => { $('finCard')?.remove(); document.querySelectorAll('[data-card]').forEach((b) => b.remove()); console.warn('section card', e); });
  }
  /** called while walking: true when an end of the section stopped you. d = +1 north, -1 south */
  function atEnd(d) {
    const s = S(), c = secOf(s); if (!c) return false;
    const e = (d > 0 ? c.b : c.a) * X.MI; if (d > 0 ? s.s < e - 1 : s.s > e + 1) return false;
    X.walk(false);
    if (s.back) { X.toast(`${d > 0 ? c.t : c.f}: where your section starts`, 'turn around to keep hiking', 6); return true; }
    const first = endSection(s, trail.day(), fkt());
    if (first) { trail.note(`Finished a section: ${c.n}, ${(c.b - c.a).toFixed(1)} miles.`); X.post(); if (wholeTrail(s, X.total)) { X.whole(); trail.note(`That was the last piece of the ${X.trailName}.`); } }
    X.save(); X.hud(); panel(first); return true;
  }
  const carry = (s) => { s.retraced = (s.retraced || 0) + (s.sec ? s.sec.b - s.sec.a : 0); };                        // progress starts at 0 again: the calendar must not
  function keepOn() {
    const s = S(), c = onward(trail.sections.tiles, s.route === 'sobo' ? s.sec.a : s.sec.b, s.route, trail.sections.name); if (!c) return;
    X.close(); carry(s); startSection(s, c, s.route, trail.day(), fkt()); trail.note(`Kept walking: ${c.n}.`); X.save(); X.hud(); X.toast(c.n, `${(c.b - c.a).toFixed(1)} mi to go`, 6); X.walk(true);
  }
  // the first day from the date it is now that falls on the section's good season
  const seasonDay = (w) => { const now = trail.date(), late = (now - new Date(`${now.getUTCFullYear()}-${w}T12:00:00Z`)) / DAY; if (late > -10 && late < 50) return new Date(+now + 10 * DAY);      // in season already: ten days off are enough
    for (let y = now.getUTCFullYear(); ; y++) { const d = new Date(`${y}-${w}T12:00:00Z`); if (d - now > DAY) return d; } };
  function travel(c, route, o) {
    const s = S(); carry(s); s.day++; if (s.dayPlus !== undefined) { s.dayAt = s.day; s.dayMi = s.hiked; }
    Object.assign(s, { hour: 8, energy: 100, hunger: 0, buzz: 0, buzzT: null, hang: 0, parch: 0, spent: 0, chill: 0, wet: 0, pee: 15, poo: 10, gutP: 0, gutB: 0, needT: null, water: s.waterCap, done: {}, past: {}, dogOut: false, dogHunger: 0 }); charged(s);          // every battery is full after the trip
    if (o.home) { Object.assign(s, { blisters: 0, sick: 0, smell: 0, soil: 0, dirty: 0, damp: 0, cash: Math.max(s.cash, s.type === 'fkt' ? 0 : s.cash0 || 0) }); }
    if (o.food) { s.cash -= o.home ? 0 : o.food * LB; s.food += o.food; }
    s.fLast = s.food; s.wLast = s.water; delete s.vwx;
    startSection(s, c, route, trail.day(), fkt()); s.s = secMile(c, route) * X.MI; if (o.home) s.start = iso(new Date(+o.home - (trail.day() - 1) * DAY)); X.settle(); X.jump(s.s);
    trail.note(`${o.home ? 'Back on the trail after a rest at home' : 'Travelled to the next section'}: ${c.n}.`); trail.done(); X.walk(false); X.save(); X.hud(); X.toast(c.n, route === 'sobo' ? `from ${c.t}, heading south` : `from ${c.f}, heading north`, 7);
  }
  function goTo(c, route) {
    const s = S(), from = route === 'sobo' ? c.t : c.f, need = Math.max(0, Math.round(8 - s.food)), shop = Math.min(need, Math.floor(s.cash / LB)), d = c.w ? seasonDay(c.w) : null, free = s.type === 'fkt';
    trail.ask(`🚗 Getting to ${esc(from)}`, `<p><b>${esc(c.n)}</b>, ${(c.b - c.a).toFixed(1)} mi. You have ${s.food.toFixed(1)} lb of food${free ? '' : ` and $${Math.round(s.cash).toLocaleString('en-US')}`}.</p><p>Go now and it takes a day on the road. Or rest at home, let your feet heal, pack a full food bag and come back when the season is right.</p>`, [
      ...(shop > 0 && !free ? [[`🛒 Go now, buy ${shop} lb of food on the way ($${shop * LB})`, () => travel(c, route, { food: shop })]] : []),
      [`🚗 Go now${shop > 0 && !free ? ' with the food I have' : ''}`, () => travel(c, route, { food: free ? need : 0 })],
      ...(d ? [[`🏠 Rest at home, start on ${d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' })}`, () => travel(c, route, { home: d, food: need })]] : []),
      ['↩ Not yet', () => { trail.done(); X.walk(false); panel(false); }]
    ]);
  }
  const pick = () => { X.close(); trail.sections.open({ route: S().route, mpd: S().mpd || 14, title: 'Choose your next section', pick: (c, route) => { X.close(); goTo(c, route); }, back: () => { X.close(); panel(false); } }); };
  document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-sec]'); if (!b || !S().sec) return; if (b.dataset.sec === 'on') keepOn(); else pick(); });
  /** the line under the mile counter: how far to the end */
  function left(m, d) { const s = S(), c = secOf(s); if (!c) return null; const mi = Math.max(0, d > 0 ? c.b - m : m - c.a); return { mi, text: s.back ? '🏁 Start of your section' : c.done ? '🏁 Section finished' : '🏁 End of your section' }; }
  return { atEnd, panel, left, tally: () => secTally(S(), trail.day(), fkt()) };
}
