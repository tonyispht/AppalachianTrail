// Turns a start date and a daily mileage into a day-by-day thru-hike itinerary.
import { per, metric } from './units.js';
import { dateFor, fmtDate, mileAtProgress, season, seasonName } from './journey.js';

// sec: a section hike { a, b, f, t }. It is planned as a trail of its own that starts at 0
export function itinerary({ route, start, mpd, zeroEvery = 0, sec = null }, data) {
  if (sec) {
    const { a, b } = sec, cut = (L, at, put) => L.filter((x) => at(x) > a && at(x) < b).map(put), days = itinerary({ route, start, mpd, zeroEvery }, { total: b - a, shelters: cut(data.shelters, (x) => x.m, (x) => ({ ...x, m: x.m - a })), towns: cut(data.towns, (x) => x[0], (x) => [x[0] - a, ...x.slice(1)]), water: cut(data.water, (x) => x[0], (x) => [x[0] - a, ...x.slice(1)]), eleFt: (m) => data.eleFt(m + a), latAt: (m) => data.latAt(m + a) });
    for (const d of days) { d.from += a; d.to += a; } days.at(-1).sleep = `Finish at ${route === 'sobo' ? sec.f : sec.t}`; return days;
  }
  const { total, shelters, towns, water, eleFt, latAt } = data, days = [];
  let p = 0, day = 0;
  while (p < total - 0.05 && day < 700) {
    day++;
    const date = dateFor(start, day);
    const a = mileAtProgress(route, p, total);
    if (zeroEvery && day % zeroEvery === 0) { days.push({ day, date, from: a, to: a, miles: 0, sleep: 'Zero day: rest in town', towns: [], water: 0, up: 0 }); continue; }
    // end the day at a shelter if one is close to the target
    const target = Math.min(total, p + mpd);
    const flipHere = route === 'flip' && p < total - 1026.7 && target >= total - 1026.7;
    let end = flipHere ? total - 1026.7 : target, sleep = flipHere ? 'Summit Katahdin, then travel back to Harpers Ferry' : null;
    if (!sleep && end < total) {
      let best = null;
      for (const sh of shelters) {
        const q = route === 'sobo' ? total - sh.m : route === 'flip' ? (end <= total - 1026.7 ? sh.m - 1026.7 : total - 1026.7 + 1026.7 - sh.m) : sh.m;
        if (q > p + mpd * 0.5 && q <= total && Math.abs(q - target) <= 3.5 && (!best || Math.abs(q - target) < Math.abs(best.q - target))) best = { q, n: sh.n };
      }
      if (best) { end = best.q; sleep = best.n; } else sleep = 'Tent site';
    }
    if (end >= total) { end = total; sleep = route === 'sobo' || route === 'flip' ? 'Finish at Springer Mountain' : 'Finish on Katahdin'; }
    const b = mileAtProgress(route, end, total), lo = Math.min(a, b), hi = Math.max(a, b), flipped = route === 'flip' && p >= total - 1026.7 - 0.01;
    const from = flipped && a > 1100 ? 1026.7 : a;
    const l = Math.min(from, b), h = Math.max(from, b);
    let up = 0, prev = eleFt(from);
    const n = Math.max(1, Math.ceil((h - l) * 16));
    for (let i = 1; i <= n; i++) { const e = eleFt(from + (b - from) * i / n); if (e > prev) up += e - prev; prev = e; }
    days.push({ day, date, from, to: b, miles: end - p, sleep, up,
      towns: towns.filter(([m]) => m > l && m <= h).map((t) => t[1]), water: water.filter(([m]) => m > l && m <= h).length,
      season: seasonName(season(date, latAt((lo + hi) / 2), eleFt((lo + hi) / 2) / 3.281)) });
    p = end;
  }
  return days;
}
export function toCSV(days) {
  const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const k = per('mi');
  return [(metric() ? 'Day,Date,From km,To km,Km,Climb m,' : 'Day,Date,From mile,To mile,Miles,Climb ft,') + 'Water points,Resupply,Sleep'].concat(days.map((d) =>
    [d.day, q(fmtDate(d.date)), (d.from * k).toFixed(1), (d.to * k).toFixed(1), (d.miles * k).toFixed(1), Math.round(d.up * per('ft')), d.water, q(d.towns.join('; ')), q(d.sleep)].join(','))).join('\n');
}
