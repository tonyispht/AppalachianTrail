// What day of the hike it is (the same file in all four trail games). It follows the clock: every midnight counts, slept or walked through.
// It used to be worked out from miles alone, so nights in camp did not count (a player's report, 2026-12-26).
// The calendar pace chosen at the start still keeps the seasons coming for somebody who never sleeps: at a midnight walked through, a very long stretch counts as the days it would take.
export const dayNow = (S, byMiles) => (S.visit || S.dayPlus === undefined ? byMiles : Math.max(1, S.day + S.dayPlus));
/** once a frame. byMiles = the old way of counting; an older hike keeps at least the day it showed, and gets the nights that were left out */
export function countDays(S, byMiles, MI, walkedThrough) {
  if (S.dayPlus === undefined) { S.dayPlus = Math.max(byMiles, 1 + (S.nights || 0)) - S.day; S.dayAt = S.day; S.dayMi = S.hiked; S.dayN = S.nights || 0; return; }
  if ((S.nights || 0) !== S.dayN) { S.dayN = S.nights || 0; S.dayMi = S.hiked; S.dayAt = S.day; return; }      // slept: a day is a day, however far you came
  if (S.day === S.dayAt) return;
  if (S.day > S.dayAt) { if (walkedThrough) S.dayPlus += Math.max(0, Math.floor((S.hiked - S.dayMi) / MI / (S.mpd || 16)) - (S.day - S.dayAt)); S.dayMi = S.hiked; }
  S.dayAt = S.day;
}
