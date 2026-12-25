// Changing what you sleep in while on the trail (same file in all four games). On a Real Hike the shelter you left with is the one you have:
// a town is where you buy another, have one mailed from home, carry two, or send one back.
import * as Gear from './gear.js';
import { BEDS } from './bed.js';

const ICON = (v) => BEDS[Gear.kindOf(v)][0], SHIP = 15, lb = (oz) => `${(oz / 16).toFixed(1)} lb`;
const list = (L) => L.map((v) => Gear.shelterName(v).toLowerCase()).join(' and ');

export function shelterMenu({ st, ask, usd, pay, stats, shop, calm, note, save, back }) {
  const post = shop ? 0 : SHIP;                                   // no outfitter in town: it comes by mail
  function menu(msg) {
    const have = Gear.shelters(st).map((s) => s.v), g = st.gear.shelter, home = g.home || [], none = Gear.packless(st);
    const V = Gear.SHELTERS.filter((v) => !have.includes(v[0]));
    ask('⛺ Your shelter', `<p>${none ? 'You hike without a backpack, so there is nowhere to put a shelter. Take a pack first.' : have.length ? `You carry a <b>${list(have)}</b>. That is what you sleep in out there.` : 'You carry no shelter: it is cowboy camping for you.'}</p>${none || shop ? '' : `<p><small>No outfitter here, but the post office takes general delivery.${calm ? '' : ` New ones cost $${SHIP} extra for the mail.`}</small></p>`}${stats()}${msg ? `<p class="good">${msg}</p>` : ''}`, [
      ...(none ? [] : V.map(([v, n, oz, cost]) => { const own = home.includes(v), price = own ? SHIP : cost + post; return [`${ICON(v)} ${n} · ${lb(oz)} (${own && !calm ? `mailed from home, ${usd(price)}` : usd(price)})`, () => pick(v, n, oz, price, own)]; })),
      ...have.map((v) => [`📮 Send the ${Gear.shelterName(v).toLowerCase()} home`, () => { drop(v); note(`Sent my ${Gear.shelterName(v).toLowerCase()} home.`); done(have.length > 1 ? 'A lighter pack already.' : 'In the mail. From here on you sleep under the stars, or in a shelter.'); }]),
      ['⬅️ Back', () => back()]
    ]);
  }
  const drop = (v) => { const g = st.gear.shelter; Gear.dropShelter(st, v); g.home = [...new Set([...(g.home || []), v])]; };
  const done = (msg) => { save?.(); menu(msg); };
  function get(v, price, swap) {
    if (!pay(price)) return menu('Not enough cash for that.');
    if (swap) for (const s of Gear.shelters(st)) drop(s.v);
    const g = st.gear.shelter; Gear.addShelter(st, v); g.home = (g.home || []).filter((x) => x !== v);
    note(`${swap ? 'Switched to' : 'Picked up'} a ${Gear.shelterName(v).toLowerCase()}.`); done(`${ICON(v)} The ${Gear.shelterName(v).toLowerCase()} is in your pack.`);
  }
  function pick(v, n, oz, price) {
    const have = Gear.shelters(st).map((s) => s.v); if (!have.length) return get(v, price, false);
    ask(`${ICON(v)} ${n}`, `<p>You carry a ${list(have)}. Swap, or carry more than one? Both ride on your back: ${lb(oz)} more.</p>`, [
      [`🔁 Swap: send the ${list(have)} home (${usd(price)})`, () => get(v, price, true)],
      [`➕ Carry both, +${lb(oz)} (${usd(price)})`, () => get(v, price, false)],
      ['⬅️ Back', () => menu()]
    ]);
  }
  menu();
}
