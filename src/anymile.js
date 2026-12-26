// Go to any mile (Peaceful Walk only): type a mile, slide along the trail or step up and down, then go. Same file in all four trail games.
// The hike itself moves there and stays. moveHike() keeps the books straight, so the day does not change and skipped miles never count as walked.
import * as D from './data.js';
import * as J from './journey.js';
import { metric, per } from './units.js';

const total = () => D.META.total, END = 0.03;                  // stay a few steps short of both ends, so arriving is still a walk
const clampMile = (m) => Math.min(total() - END, Math.max(END, m));

/** moves S's own hike to a mile. S.tp = progress gained by jumping (signed, trailDay leaves it out), S.tpMi = miles jumped in all,
 *  S.tpFrom = where you were, S.tpAt = where this walked stretch began, S.tpLegs = the stretches walked before it (for the map) */
export function moveHike(S, to) {
  const from = S.s / D.MI, before = J.progress(S, from, total()), at = S.tpAt ?? J.startMile(S.route, total());
  if (Math.abs(from - at) > 0.05) S.tpLegs = [...(S.tpLegs || []), [+at.toFixed(2), +from.toFixed(2)]].slice(-60);
  if (S.route === 'flip') S.leg = to >= J.HF ? 1 : 2;
  S.tp = (S.tp || 0) + J.progress(S, to, total()) - before; S.tpMi = (S.tpMi || 0) + Math.abs(to - from);
  S.tpFrom = +from.toFixed(2); S.tpAt = to; S.done = {}; S.past = {};
}

/** X: {box, mile(), places() -> [[mile, name]], back() -> mile or null, visiting(), go(mile) -> true when you went, clear} */
export function openAnyMile(X) {
  const box = X.box, shown = (m) => (m * per('mi')).toFixed(1), places = X.places().filter((p) => p[1]).sort((a, b) => a[0] - b[0]), back = X.back(), word = metric() ? 'Kilometre' : 'Mile';
  let m = X.mile();
  box.innerHTML = `<h2>✨ Go to any ${metric() ? 'kilometre' : 'mile'}</h2><p>${X.visiting ? 'You are away from your own hike, so this only moves where you are looking around. Your hike waits where you left it.' : 'Your walk carries on from wherever you go. The day stays the same, and the miles in between do not count as walked.'}</p>
    <div class="anyNum"><button data-j="-10" aria-label="Back 10">−10</button><button data-j="-1" aria-label="Back 1">−1</button><input id="anyIn" type="number" inputmode="decimal" step="0.1" min="0" max="${shown(total())}" aria-label="${word}"><button data-j="1" aria-label="On 1">+1</button><button data-j="10" aria-label="On 10">+10</button></div>
    <input id="anySlide" type="range" min="0" max="${total()}" step="0.1" aria-label="Along the trail">
    <div class="anyEnds" data-raw><span>0</span><span>${Math.round(total() * per('mi')).toLocaleString()} ${metric() ? 'km' : 'mi'}</span></div><p id="anyWhere"></p>
    <div class="choices">${back !== null ? `<button data-back>↩ Back to mile ${back.toFixed(1)}</button>` : ''}<button data-close>Cancel</button><button data-go class="anyGo">✨ Go there</button></div>`;
  const num = box.querySelector('#anyIn'), slide = box.querySelector('#anySlide'), where = box.querySelector('#anyWhere'), go = box.querySelector('[data-go]');
  const paint = (skip) => {
    if (skip !== num) num.value = shown(m); if (skip !== slide) slide.value = m;
    let best = null; for (const p of places) if (!best || Math.abs(p[0] - m) < Math.abs(best[0] - m)) best = p;
    const d = best && Math.abs(best[0] - m), near = !best || d > 25 ? '' : d < 0.15 ? ` · ${best[1]}` : ` · ${d.toFixed(1)} mi from ${best[1]}`;
    where.textContent = `${D.stateAt(m)} · ${Math.round(D.eleAt(m * D.MI) * 3.28084).toLocaleString()} ft${near}`;
  };
  const leave = (to) => { if (X.go(clampMile(to))) return; };
  const typed = () => { const v = parseFloat(num.value); if (!Number.isFinite(v)) return false; m = Math.min(total(), Math.max(0, v / per('mi'))); return true; };
  num.oninput = () => { const ok = typed(); go.disabled = !ok; if (ok) paint(num); }; num.onfocus = () => num.select(); num.onchange = () => { typed(); go.disabled = false; paint(); };
  num.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter' && typed()) leave(m); };
  slide.oninput = () => { m = +slide.value; go.disabled = false; paint(slide); }; slide.onkeydown = (e) => e.stopPropagation();
  box.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.j) { m = Math.min(total(), Math.max(0, m + b.dataset.j / per('mi'))); go.disabled = false; paint(); }
    else if (b.dataset.back !== undefined) leave(back);
    else if (b.dataset.go !== undefined) leave(m);
  };
  paint();
}
