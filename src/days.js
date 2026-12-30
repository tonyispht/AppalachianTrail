// What day of the hike it is (the same file in all four trail games). It follows the clock: every midnight counts, slept or walked through.
// It used to be worked out from miles alone, so nights in camp did not count (a player's report, 2026-12-26).
// The calendar pace chosen at the start still keeps the seasons coming for somebody who never sleeps: at a midnight walked through, a very long stretch counts as the days it would take.
// A hike begun before 2026-12-26 was held back by the nights it had walked or sat through instead of slept, for good: five nights out and still the first date
// (a player's report, 2026-12-29). A gap of up to two weeks is real nights and is given back. A bigger one is the free clock of a Peaceful Walk that ran on
// while nobody played: that stays as it was shown, or the hike would jump into another season. Never fewer days than nights slept.
const GAP = 14;
// what is added to the clock's day
function plus(S, byMiles) {
  const p = S.dayPlus === undefined ? Math.max(byMiles, 1 + (S.nights || 0)) - S.day : S.dayPlus;
  return p >= 0 ? p : p >= -GAP ? 0 : Math.max(p, 1 + (S.nights || 0) - S.day);
}
// right at once, also on the title page, before the hike has gone on (the report was sent from there)
export const dayNow = (S, byMiles) => (S.visit ? byMiles : Math.max(1, S.day + plus(S, byMiles)));
/** once a frame. byMiles = the old way of counting; an older hike keeps at least the day it showed, and gets the nights that were left out */
export function countDays(S, byMiles, MI, walkedThrough) {
  const first = S.dayPlus === undefined; S.dayPlus = plus(S, byMiles);
  if (first) { S.dayAt = S.day; S.dayMi = S.hiked; S.dayN = S.nights || 0; return; }
  if ((S.nights || 0) !== S.dayN) { S.dayN = S.nights || 0; S.dayMi = S.hiked; S.dayAt = S.day; return; }      // slept: a day is a day, however far you came
  if (S.day === S.dayAt) return;
  if (S.day > S.dayAt) { if (walkedThrough) S.dayPlus += Math.max(0, Math.floor((S.hiked - S.dayMi) / MI / (S.mpd || 16)) - (S.day - S.dayAt)); S.dayMi = S.hiked; }
  S.dayAt = S.day;
}
