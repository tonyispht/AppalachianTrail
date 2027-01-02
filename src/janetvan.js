// Miss Janet's van. Her own wish (30 December 2026): she is rarely at home, so the big old van turns up at trailheads and forest service roads all along the trail.
// Every hike has its own places (S.wseed), one about every 25 to 80 miles, and she is there by day only. The van stands beside the road (roads.js, janetVan in depot.js).
// She and Dexter sit in the van (vanfolk.js; the owner's wish, 31 December 2026).
// She is a real person: describe what she does, never invent quotes, and leave her name and likeness out of ad pictures without her yes.
import * as U from './supplies.js';
import * as Gear from './gear.js';
import { petWords } from './dog.js';
import { PRICE } from './towns.js';

const rnd = (n) => { let h = Math.imul((n | 0) ^ 0x5bd1e995, 0x2c1b3c6d); h ^= h >>> 13; h = Math.imul(h, 0x297a2d39); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
let had = null;
// roads: every crossing without services, in order. Returns the ones where the van is on this hike
export function vansOf(roads, seed) {
  const k = Math.floor((seed || 1) * 1000) + ':' + roads.length; if (had?.k === k) return had.set;
  const set = new Set(), good = roads.filter((e) => e.name && !/^(service|living_street)$/.test(e.cls || '') && !/creeper|greenway|bikeway|rail.?trail|\btrail$|\bpath$/i.test(e.name)); let at = 4 + rnd(+k.split(':')[0]) * 40, i = 0;
  for (const e of good) if (e.m >= at) { set.add(e); at = e.m + 25 + rnd(Math.floor(seed * 1000) + ++i * 7919) * 55; }
  had = { k, set }; return set;
}
export const up = (S) => S.hour > 6.8 && S.hour < 20;      // she sleeps too
// Hiking together (pair.js; the owner's wish, 1 January 2027): two players who keep each other's pace see the van at the same crossings.
// Its places then come from the code the two share instead of from one's own hike. Each of them has a clock of their own, so for a pair she is there at any hour.
export const pairSeed = (code) => { let h = 2166136261; for (let i = 0; i < code.length; i++) h = Math.imul(h ^ code.charCodeAt(i), 16777619); return 1 + (h >>> 0) % 1e9; };
export const vanHere = (roads, S, code, e) => (code ? true : up(S)) && vansOf(roads, code ? pairSeed(code) : S.wseed).has(e);

export function atVan({ G, S, ask, done, note, selfie, calm, dir, bag, esc, usd, petDexter, leave }, e, spot) {
  const st = S(), J = (st.janet ||= { visits: 0, nights: 0, meals: 0 }), at = e.name, pet = st.dog && !st.dogOut ? petWords(st.dog.kind) : null, now = { drink: 0, sit: 0, pets: 0 };
  if (st.type === 'fkt') { J.vans = (J.vans || 0) + 1; U.fill(st, 0.5); leave?.(); return done(['🚐 Miss Janet’s van', 'a cold drink in your hand, and you are gone again']); }
  const first = !J.vans; J.vans = (J.vans || 0) + 1; note(`Miss Janet’s van was parked at ${at}.`);
  const donate = (what, go) => { if (calm()) return go(); const have = Math.round(st.cash ?? 0); ask('💵 A donation?', `<p>${esc(what)} Miss Janet takes whatever you can spare, and nothing at all if you cannot.</p><p>💵 $${have}</p>`, [...[0, 5, 10, 20].filter((n) => n <= have).map((n) => [n ? `Leave $${n}` : 'Nothing today, just a big thank you', () => { st.cash = have - n; go(); }]), ['⬅️ Never mind', () => menu()]]); };
  const town = (msg) => {
    const cap = bag(), room = Math.max(0, cap - st.food), pay = (n) => { if (calm()) return true; if ((st.cash ?? 0) < n) return false; st.cash -= n; return true; };
    ask('🛒 A run into town', `<p>The van waits outside the store.</p><p>🥪 ${st.food.toFixed(1)} lb of ${cap}${calm() ? '' : ` · 💵 $${Math.round(st.cash ?? 0)}`}</p>${msg ? `<p class="good">${msg}</p>` : ''}`, [
      ...[1, 2, 3, 5].filter((d) => d * 2 <= room + 0.1).map((d) => [`Buy ${d} day${d > 1 ? 's' : ''} of food (${d * 2} lb, ${usd(d * PRICE.food)})`, () => { if (!pay(d * PRICE.food)) return town('Not enough cash for that much.'); st.food = Math.max(st.food, Math.min(cap, st.food + d * 2)); town(`${d} day${d > 1 ? 's' : ''} of food in the bag.`); }]),
      ...(st.kits < 6 ? [[`🩹 Moleskin and tape (${usd(PRICE.moleskin)})`, () => { if (!pay(PRICE.moleskin)) return town('Not enough cash.'); st.kits = Math.min(6, (st.kits || 0) + 3); town('Three patches in the hip belt.'); }]] : []),
      ['🚐 Ride back to the trail', () => { G.passTime(0.5); G.save?.(); menu('She drops you right where she picked you up. Not one step of trail is missed.'); }]
    ]);
  };
  const menu = (msg) => ask('🚐 Miss Janet’s van', `${msg ? `<p class="good">${msg}</p>` : `<p>${first ? `A big old white van covered in stickers is parked at ${esc(at)}. Miss Janet Hensley, one of the best-known trail angels on the whole A.T., sits at the open window. Beside her a dog with enormous ears has his head out: that is Dexter. The cooler is open, too.` : `There is that van again, at ${esc(at)} this time. Miss Janet is at the window, and Dexter has seen you first.`}</p>`}`, [
    ...(now.pets > 2 ? [] : [['🐕 Pet Dexter', () => { const n = now.pets++; petDexter?.(); if (!n) { J.pets = (J.pets || 0) + 1; st.energy = Math.min(100, st.energy + 4); if (J.pets === 1) note('I petted Dexter, Miss Janet’s dog. Those ears!'); } menu(['Dexter leans his head into your hand and shuts his eyes. You feel a little lighter.', 'You find the spot behind the left ear. It is a big ear. It takes a while.', 'He puts his chin on your arm. You are not allowed to leave yet.'][n]); }]]),
    ...(now.drink ? [] : [['🥤 Something cold and a snack', () => { now.drink = 1; st.energy = Math.min(100, st.energy + 25); U.fill(st, 0.5); G.passTime(0.1); G.eat('soda'); note('Something cold out of the cooler at Miss Janet’s van.'); menu(`Ice cold, and there is fruit too.${pet ? ` ${pet.name} gets a bowl of water. ${pet.cat ? `Dexter and ${pet.name} look at each other for a long time.` : `Dexter and ${pet.name} say hello through the window.`}` : ''}`); }]]),
    ...(now.sit ? [] : [['🪑 Sit down for a while', () => { now.sit = 1; J.visits++; st.energy = Math.min(100, st.energy + 10); U.rest(st, 6); G.passTime(0.5); menu(['You hear who is a day ahead of you, which shelter has mice and where the water is low.', 'Another hiker climbs out of the back of the van, looks at the trees and asks which road this is.', 'You read the stickers on the van. You are not halfway through when the half hour is over.'][J.vans % 3]); }]]),
    ...(J.care === st.day ? [] : [['🎒 Take a trail care bag', () => { const cap = bag(); J.care = st.day; st.food = Math.max(st.food, Math.min(cap, st.food + 1.2)); st.energy = Math.min(100, st.energy + 4); G.save?.(); menu(st.food >= cap - 0.01 ? 'A bag of snacks and fruit. Your food bag is as full as it goes.' : 'A bag of snacks and fruit, more than half a day of extra food.'); }]]),
    ...(J.ride === st.day ? [] : [['🛒 Ride to a store and back', () => donate('A ride into the nearest town and back to this same spot.', () => { J.ride = st.day; J.visits++; G.passTime(0.7); note(`Miss Janet drove me to a store from ${at}, and back to the same spot.`); town(); })]]),
    ...(Gear.canShoot(st) ? [['🤳 Selfie with Miss Janet and Dexter', () => selfie(`With Miss Janet and Dexter at ${at}`, spot, () => menu('That one is a keeper.'))]] : []),
    ['🥾 Hike on', () => { leave?.(); done(['Thank you, Miss Janet', dir() > 0 ? 'see you at some road up north' : 'see you at some road down south']); }]
  ]);
  menu();
}
