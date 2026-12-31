// Pace statistics and thru-hike estimates.
import { reportsSent, hasBadge, GOAL } from './steward.js';
import { weightHTML } from './bodyweight.js';
import * as D from './data.js';
import { secOf, goalOf, coveredMiles } from './section.js';

export const fmtHours = (h) => {
  if (!isFinite(h)) return '—';
  if (h < 1) return Math.max(1, Math.round(h * 60)) + ' min';
  const H = Math.floor(h), m = Math.round((h - H) * 60);
  return H < 48 ? `${H} h ${m === 60 ? 59 : m} min` : `${Math.round(h).toLocaleString()} h`;
};

export function estimates(S, mile, hoursPerDay) {
  const miles = S.hiked / D.MI, total = goalOf(S, D.META.total), left = Math.max(0, total - mile);
  if (miles < 0.02 || S.walkSec <= 0) return null;
  const mph = miles / (S.hikerSec / 3600), screen = miles / (S.walkSec / 3600);
  const days = total / mph / hoursPerDay, leftDays = left / mph / hoursPerDay;
  const finish = new Date(Date.now() + Math.ceil(leftDays) * 864e5);
  return { mph, screen, totalHours: total / mph, leftHours: left / mph, days, leftDays, finish, playTotal: total / screen, playLeft: left / screen };
}

export function statsHTML(S, mile, hoursPerDay, sheltersTotal, done = mile) {
  const e = estimates(S, done, hoursPerDay), row = (a, b) => `<div class="row"><span>${a}</span><b>${b}</b></div>`;
  const sc = secOf(S);
  let h = '<h3>Your hike so far</h3>' + (sc ? row('🧩 Section', sc.n.replace(/[<>&]/g, '')) + row('Done', `${Math.min(done, sc.b - sc.a).toFixed(1)} of ${(sc.b - sc.a).toFixed(1)} mi`) : '') + (S.secs?.length ? row('Sections finished', `${S.secs.length} · ${coveredMiles(S).toFixed(0)} of ${D.META.total.toFixed(0)} mi`) : '') +
    row('Distance walked', `${(S.hiked / D.MI).toFixed(2)} mi`) + row('Trail position', `mile ${mile.toFixed(1)} of ${D.META.total.toFixed(1)}`) +
    row('Climbed', Math.round(S.up * 3.28084).toLocaleString() + ' ft') + row('Descended', Math.round(S.down * 3.28084).toLocaleString() + ' ft') +
    row('Walking time', fmtHours(S.walkSec / 3600)) + row('Breaks on trail', fmtHours(S.restSec / 3600)) +
    row('Nights · meals', `${S.nights} · ${S.meals}`) +
    (S.zeroDays ? row('Zero days', S.zeroDays) : '') +
    (S.dares ? row('Bad ideas with wildlife', S.dares) : '') +
    (S.mode === 'peaceful' || S.type === 'fkt' ? '' : row('Trail legs', Math.round(Math.pow(Math.min(1, S.hiked / D.MI / 350), 2) * (3 - 2 * Math.min(1, S.hiked / D.MI / 350)) * 100) + '%')) + row('Shelters reached', `${S.visited.length} of ${sheltersTotal}`)
    + ((S.tpMi || 0) > 0.05 ? row('Jumped with Go to any mile', `${S.tpMi.toFixed(1)} mi`) : '') + ((S.yellow || 0) > 0.05 ? row('Yellow-blazed (rides, not hiked)', `${(S.yellow - (S.aqua || 0)).toFixed(1)} mi`) : '') + ((S.aqua || 0) > 0.05 ? row('Aqua-blazed (canoe)', `${S.aqua.toFixed(1)} mi`) : '')
    + ((S.offMi || 0) > 20 ? row('Exploring off the trail', `${(S.offMi / D.MI).toFixed(2)} mi`) : '') + (S.falls ? row('Helicopter rescues', S.falls) : '') + (S.drinks ? row('Drinks in town', Math.round(S.drinks)) : '') + (S.noRush ? row('Coffees with No Rush', S.noRush) : '') + (S.picnics ? row('Meals beside the trail', S.picnics) : '') + (S.washes ? row('Laundry in a creek', S.washes) : '') + (S.privies ? row('Privies visited', S.privies) : '') + (S.catholes ? row('Cat holes dug', S.catholes) : '');
  if (reportsSent()) h += row(hasBadge() ? '🛠️ Badge of Honor, problem reports sent' : 'Problem reports sent', hasBadge() ? reportsSent() : `${reportsSent()} of ${GOAL} for a badge`);
  h += weightHTML(S, row);
  if (!e) return h + `<h3>${sc ? 'Section' : 'Thru-hike'} estimate</h3><p>Walk a little and your average speed will appear here.</p>`;
  h += `<h3>${sc ? 'This section' : 'Whole trail'} at your average speed</h3>` +
    row('Average hiking speed', `${e.mph.toFixed(2)} mph`) +
    row(sc ? 'Whole section' : 'Full thru-hike', `${Math.round(e.days)} days`) +
    row('Hiking time', fmtHours(e.totalHours)) +
    row('Still to go', `${Math.ceil(e.leftDays)} days · ${fmtHours(e.leftHours)}`) +
    row('Finish if you set out today', e.finish.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })) +
    `<p>Days assume ${hoursPerDay} hours of walking each. Average speed is measured on the trail's own scale, so climbs count and fast-forward does not inflate it.</p>` +
    '<h3>Your play time</h3>' +
    row('Average speed on screen', `${e.screen.toFixed(1)} mph`) +
    row(sc ? 'Whole section' : 'Whole trail', fmtHours(e.playTotal)) + row('Remaining', fmtHours(e.playLeft));
  return h;
}
