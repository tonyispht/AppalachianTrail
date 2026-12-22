// The weather of a hike: made from the hiker's clock, the date, the latitude and the elevation, so it follows the season and the ground. Pure functions, no DOM.
// The same hike always gets the same weather; every new hike gets its own (S.wseed). Used by itself in a Real Hike; Peaceful Walk may pick something else.
// The Appalachians: a front every four days or so, all year; thunderstorms on summer afternoons; snow whenever it is cold enough where you stand.
const FRONT = [0.8, 0.8, 0.86, 0.82, 0.8, 0.66, 0.58, 0.56, 0.54, 0.52, 0.68, 0.8], STORM = [0, 0, 0.03, 0.08, 0.17, 0.25, 0.28, 0.24, 0.1, 0.03, 0.01, 0], COOL = [17, 17, 16, 14, 11, 8, 6, 7, 10, 13, 15, 17];
export function climate(date, lat, eleM) { const n = date.getUTCMonth(); return { period: 3.6, len: by([9, 9, 8, 8, 7, 5, 4, 4, 6, 7, 8, 9], date) > 6.5 ? [7, 19] : [4, 13], front: by(FRONT, date), storm: by(STORM, date) * (lat > 41 ? 0.75 : 1), storms: by(STORM, date) > 0.1 ? 1 : 0.15, cool: by(COOL, date), tropical: n > 6 && n < 10 && lat < 42 ? 0.05 : 0, fog: by([0.12, 0.12, 0.14, 0.16, 0.22, 0.28, 0.34, 0.38, 0.36, 0.28, 0.18, 0.14], date), blizzards: n > 9 || n < 4 }; }
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const by = (A, date) => { const d = date.getUTCMonth() + (date.getUTCDate() - 15) / 30.4, i = Math.floor(d + 12) % 12, t = d - Math.floor(d); return A[i] * (1 - t) + A[(i + 1) % 12] * t; };
const roll = (seed, k, j) => { let h = (seed ^ Math.imul(k + 1013, 374761393) ^ Math.imul(j + 7, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 2246822519); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const wave = (seed, x) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return roll(seed, i, 50) * (1 - k) + roll(seed, i + 1, 50) * k; };       // smooth noise along time

// T: hours since the hike began (the hiker's own clock); date: the calendar day; dry(air): the temperature here without the weather's own effect
export function weatherAt(seed, T, date, lat, eleM, dryTemp) {
  const C = climate(date, lat, eleM), P = C.period * 24, k0 = Math.floor(T / P); let wet = 0, sky = 0, air = C.cool * 0.26, gust = 0, thunder = 0, damp = 0, big = 0;
  for (let k = k0 - 1; k <= k0 + 1; k++) {                                     // fronts: cloud builds, rain comes through, then it clears and turns cooler
    if (roll(seed, k, 1) > C.front) continue; const power = 0.35 + 0.65 * roll(seed, k, 2), at = (k + 0.15 + 0.7 * roll(seed, k, 3)) * P, len = C.len[0] + (C.len[1] - C.len[0]) * roll(seed, k, 4), u = T - at;
    if (u < -30 || u > 96) continue; const band = ease(0, 1.2, u) * (1 - ease(len - 1.5, len, u)), patch = ease(0.18, 0.62, wave(seed + k, T / 1.7) + power * 0.25);
    wet = Math.max(wet, band * patch * (0.3 + 0.7 * power)); if (band * power > 0.62) big = Math.max(big, band * power); sky = Math.max(sky, ease(-14, -1, u) * (1 - ease(len + 1, len + 9, u))); gust = Math.max(gust, ease(-4, 2, u) * (1 - ease(len + 4, len + 26, u)) * power);
    thunder = Math.max(thunder, band * C.storms * (power > 0.6 ? 1 : 0)); damp = Math.max(damp, ease(1, 5, u) * (1 - ease(len + 14, len + 34, u))); air += C.cool * power * (0.35 * ease(-26, -6, u) * (1 - ease(0, len, u)) - ease(len * 0.5, len + 8, u) * (1 - ease(len + 24, 96, u)));
  }
  const day = Math.floor(T / 24), h = T - day * 24, start = 13.2 + 4.2 * roll(seed, day, 11), last = 0.7 + 1.7 * roll(seed, day, 12);                 // a hot afternoon builds a thunderstorm
  if (roll(seed, day, 10) < C.storm && air > -4) { const b = ease(start, start + 0.25, h) * (1 - ease(start + last - 0.4, start + last, h)); wet = Math.max(wet, b * (0.6 + 0.4 * roll(seed, day, 13))); if (b > 0) thunder = 1; sky = Math.max(sky, ease(start - 2.5, start - 0.3, h) * (1 - ease(start + last + 0.5, start + last + 2.5, h)) * 0.9); gust = Math.max(gust, ease(start - 0.5, start, h) * (1 - ease(start + last, start + last + 1, h)) * 0.8); air -= 8 * ease(start, start + 0.6, h) * (1 - ease(start + last + 1, start + last + 5, h)); if (h > start) damp = Math.max(damp, 0.7); }
  if (roll(seed, day - 1, 10) < C.storm && h < 12) damp = Math.max(damp, 0.5);
  const tk = Math.floor(T / 240); if (roll(seed, tk, 20) < C.tropical) { const a = tk * 240 + 40 + 130 * roll(seed, tk, 21), l = 22 + 18 * roll(seed, tk, 22), b = ease(a, a + 5, T) * (1 - ease(a + l - 6, a + l, T)); wet = Math.max(wet, b * (0.5 + 0.5 * wave(seed, T / 2.3))); sky = Math.max(sky, ease(a - 10, a, T) * (1 - ease(a + l, a + l + 8, T))); gust = Math.max(gust, b); }
  sky = Math.max(sky, 0.75 * ease(0.56, 0.86, wave(seed + 99, T / 15)));                                                                            // ordinary cloudy spells
  const temp = dryTemp + air - wet * 5, ice = clamp((36 - temp) / 4), foul = ease(0.8, 0.95, big) * ice * ease(22, 10, temp) * (C.blizzards ? 1 : 0); if (foul > 0) wet = Math.max(wet, foul);
  const calm = 1 - gust, fogDay = roll(seed, day, 30) < C.fog + 0.3 * damp ? 0.35 + 0.6 * roll(seed, day, 31) : 0.08, high = clamp((eleM - 900) / 700);
  return { rain: wet * (1 - ice), snow: wet * ice, blizzard: foul, sky: clamp(sky), air: air - foul * 8, wind: gust, thunder: thunder * (1 - ice), mist: fogDay * calm * (1 - wet), inCloud: high * Math.max(wet * 0.9, sky * 0.45 * ease(0.5, 0.9, wave(seed + 7, T / 6))) };
}
// one or two words, and an icon
export function nameOf(w, night) {
  if (w.blizzard > 0.35) return ['🌨️', 'Blizzard']; if (w.snow > 0.4) return ['❄️', 'Snow']; if (w.snow > 0.08) return ['🌨️', w.rain > 0.12 ? 'Sleet' : 'Light snow']; if (w.rain > 0.12 && w.thunder > 0.4) return ['⛈️', 'Thunderstorm'];
  if (w.rain > 0.5) return ['🌧️', 'Heavy rain']; if (w.rain > 0.2) return ['🌧️', 'Rain']; if (w.rain > 0.05) return ['🌦️', 'Light rain']; if ((w.fogNow ?? 0) > 0.42) return ['🌫️', 'Fog']; if (w.sky > 0.62) return ['☁️', 'Cloudy']; if (w.sky > 0.28) return [night ? '☁️' : '⛅', 'Some clouds']; return [night ? '🌙' : '☀️', 'Clear'];
}
// what is coming: look(h) gives the weather h hours from now
export function outlook(look, hour) {
  const now = look(0), when = (h) => { const c = (hour + h) % 24, tm = hour + h >= 24; return (tm && c < 5) || c >= 21 ? 'tonight' : c < 5 ? 'before dawn' : (tm ? 'tomorrow ' : 'this ') + (c < 12 ? 'morning' : c < 17 ? 'afternoon' : 'evening'); }, wetK = (w) => Math.max(w.rain, w.snow, w.blizzard), isWet = wetK(now) > 0.05; let out = '';
  if (isWet) { let dry = 0; for (let h = 0.5; h <= 24; h += 0.5) { if (wetK(look(h)) < 0.05 && wetK(look(h + 1)) < 0.05 && wetK(look(h + 2)) < 0.05) { dry = h; break; } } out = dry ? `letting up ${dry < 1.6 ? 'within the hour' : when(dry)}` : 'no sign of a let-up'; }
  else { let first = 0, worst = now; for (let h = 0.5; h <= 24; h += 0.5) { const w = look(h); if (wetK(w) > 0.1) { first ||= h; if (h < first + 6 && wetK(w) >= wetK(worst)) worst = w; } } out = first ? `${nameOf(worst)[1].toLowerCase()} likely ${when(first)}` : 'dry for the next day'; }
  const d = look(24).air - now.air; return out + (d < -7 ? ', turning much colder' : d < -3.5 ? ', turning cooler' : d > 6 ? ', warming up' : '');
}
