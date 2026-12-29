// Changing what you sleep in while on the trail (same file in all four games). On a Real Hike the shelter you left with is the one you have:
// a town is where you buy another, have one mailed from home, carry two, or send one back.
import * as Gear from './gear.js';
import { BEDS, bedLike } from './bed.js';

const ICON = (v) => BEDS[Gear.kindOf(v)][0], SHIP = 15, lb = (oz) => `${(oz / 16).toFixed(1)} lb`;
const list = (L, the) => L.map(the ? Gear.shelterWord : Gear.aShelter).join(' and ');

export function shelterMenu({ st, ask, usd, pay, stats, shop, calm, note, save, back }) {
  const post = shop ? 0 : SHIP;                                   // no outfitter in town: it comes by mail
  const SORT = { tent: 'Tents', hammock: 'Hammocks' };            // many to choose from: tents and hammocks have a page each
  function menu(msg, only) {
    const have = Gear.shelters(st).map((s) => s.v), g = st.gear.shelter, home = g.home || [], none = Gear.packless(st);
    const V = Gear.SHELTERS.filter((v) => !have.includes(v[0]) && (only ? Gear.kindOf(v[0]) === only : !SORT[Gear.kindOf(v[0])]));
    ask('⛺ Your shelter', `<p>${none ? 'You hike without a backpack, so there is nowhere to put a shelter. Take a pack first.' : have.length ? `You carry <b>${list(have)}</b>. That is what you sleep in out there.` : 'You carry no shelter: it is cowboy camping for you.'}</p>${none || shop ? '' : `<p><small>No outfitter here, but the post office takes general delivery.${calm ? '' : ` New ones cost $${SHIP} extra for the mail.`}</small></p>`}${stats()}${msg ? `<p class="good">${msg}</p>` : ''}`, [
      ...(none || only ? [] : Object.entries(SORT).map(([k, n]) => [`${BEDS[k][0]} ${n}…`, () => menu('', k)])),
      ...(none ? [] : V.map(([v, n, oz, cost]) => { const own = home.includes(v), price = own ? SHIP : cost + post; return [`${ICON(v)} ${n} · ${lb(oz)} (${own && !calm ? `mailed from home, ${usd(price)}` : usd(price)})`, () => pick(v, n, oz, price, only)]; })),
      ...(only ? [] : have).map((v) => [`📮 Send the ${Gear.shelterWord(v)} home`, () => { drop(v); note(`Sent my ${Gear.shelterWord(v)} home.`); done(have.length > 1 ? 'A lighter pack already.' : 'In the mail. From here on you sleep under the stars, or in a shelter.'); }]),
      ['⬅️ Back', () => (only ? menu() : back())]
    ]);
  }
  const drop = (v) => { const g = st.gear.shelter; Gear.dropShelter(st, v); g.home = [...new Set([...(g.home || []), v])]; };
  const done = (msg) => { save?.(); menu(msg); };
  function get(v, price, swap) {
    if (!pay(price)) return menu('Not enough cash for that.');
    if (swap) { for (const s of Gear.shelters(st)) drop(s.v); st.tentWet = 0; }
    const g = st.gear.shelter; Gear.addShelter(st, v); bedLike(st, v); g.home = (g.home || []).filter((x) => x !== v);
    note(`${swap ? 'Switched to' : 'Picked up'} ${Gear.aShelter(v)}.`); done(`${ICON(v)} The ${Gear.shelterWord(v)} is in your pack.`);
  }
  function pick(v, n, oz, price, only) {
    const have = Gear.shelters(st).map((s) => s.v); if (!have.length) return get(v, price, false);
    ask(`${ICON(v)} ${n}`, `<p>${Gear.PICKS[v] ? `${Gear.PICKS[v].note} ` : ''}You carry ${list(have)}. Swap, or carry more than one? Both ride on your back: ${lb(oz)} more.</p>`, [
      [`🔁 Swap: send the ${list(have, true)} home (${usd(price)})`, () => get(v, price, true)],
      [`➕ Carry both, +${lb(oz)} (${usd(price)})`, () => get(v, price, false)],
      ['⬅️ Back', () => menu('', only)]
    ]);
  }
  menu();
}
