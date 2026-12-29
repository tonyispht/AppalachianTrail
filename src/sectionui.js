// The "choose your section" page: famous stretches, the whole trail piece by piece, or any two places. The same file in all four trail games.
// The stretches themselves are in stretches.js, which differs from trail to trail.
import { hasDone, coveredMiles } from './section.js';
const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ups = new Map(), MIN = 3;
// feet climbed from a to b, in the direction you walk
export function climb(eleFt, a, b, route) {
  const k = `${a.toFixed(2)}:${b.toFixed(2)}:${route === 'sobo'}`; if (ups.has(k)) return ups.get(k);
  const n = Math.max(1, Math.ceil((b - a) * 16)), so = route === 'sobo'; let up = 0, p = eleFt(so ? b : a);
  for (let i = 1; i <= n; i++) { const e = eleFt(so ? b - (b - a) * i / n : a + (b - a) * i / n); if (e > p) up += e - p; p = e; }
  ups.set(k, up); return up;
}
const GRADE = [[90, '🟢 little climbing'], [190, '🟡 some climbing'], [270, '🟠 lots of climbing'], [1e9, '🔴 steep climbing']];
export const factsOf = (X, c, route, mpd) => { const up = climb(X.eleFt, c.a, c.b, route), mi = c.b - c.a; return `${mi.toFixed(1)} mi · ${(Math.round(up / 10) * 10).toLocaleString('en-US')} ft up · about ${Math.max(1, Math.ceil(mi / mpd))} day${Math.ceil(mi / mpd) > 1 ? 's' : ''} · ${GRADE.find((g) => up / mi < g[0])[1]}`; };
/** snow, cold or heat to expect on these dates, in plain words */
export function secWarnings(X, c, route, start, mpd) {
  const J = X.J, out = [], N = 8; let snow = null, hot = null, cold = null;
  for (let i = 0; i <= N; i++) {
    const p = (c.b - c.a) * i / N, m = route === 'sobo' ? c.b - p : c.a + p, d = J.dateFor(start, Math.floor(p / mpd) + 1), lat = X.latAt(m), y = X.eleFt(m) / 3.28084, sn = J.season(d, lat, y).snow || 0, t = J.temperature(d, lat, y, 15), n = J.temperature(d, lat, y, 5);
    if (sn > 0.3) snow ||= d; if (t > 93) hot ||= d; if (n < 28) cold ||= d;
  }
  if (snow) out.push(`Expect snow on the ground from about ${J.fmtDate(snow)}.`); else if (cold) out.push(`Nights drop below freezing around ${J.fmtDate(cold)}.`);
  if (hot) out.push(`Afternoons are very hot around ${J.fmtDate(hot)}: carry more water.`);
  return out;
}
/** X: { S, J, eleFt, latAt, total, places: [[mile, name]], tiles, famous, sheet(html), acts(object), top }, o: { route, mpd, pick(section, route), back(), title } */
export function openSections(X, o) {
  const $ = (id) => document.getElementById(id), acts = {}, S = X.S; let route = o.route === 'sobo' ? 'sobo' : 'nobo';
  const row = (c, i, k) => `<button class="secPick" data-s="${k}${i}"><b>${hasDone(S, c) ? '✅ ' : ''}${esc(c.n)}</b><small>${route === 'sobo' ? `${esc(c.t)} to ${esc(c.f)}` : `${esc(c.f)} to ${esc(c.t)}`}<br>${factsOf(X, c, route, o.mpd)}</small><span>${esc(c.d || '')}</span></button>`;
  const paint = () => {
    const walked = coveredMiles(S), P = X.places, opts = (sel) => P.map(([m, n], i) => `<option value="${i}"${i === sel ? ' selected' : ''}>${esc(n)} · mile ${m.toFixed(1)}</option>`).join('');
    X.sheet(`<h2>🧩 ${o.title || 'Choose your section'}</h2><p>One stretch of the trail with everything a Real Hike throws at you: food, water, pack weight, weather and wildlife. Your hike is finished when you reach the far end.</p>
      ${walked > 0 ? `<p class="good">Sections finished so far: ${walked.toFixed(0)} of ${Math.round(X.total).toLocaleString('en-US')} miles of the trail. Walk them all and you have hiked the whole trail.</p>` : ''}
      <label class="opt"><span>Direction</span><select id="sc_dir"><option value="nobo">Northbound</option><option value="sobo"${route === 'sobo' ? ' selected' : ''}>Southbound</option></select></label>
      <h3>⭐ Short and famous</h3>${X.famous.map((c, i) => row(c, i, 'f')).join('')}
      <h3>🗺️ The whole trail, piece by piece</h3>${X.tiles.map((c, i) => row(c, i, 't')).join('')}
      <h3>✏️ Make your own</h3><label class="opt"><span>From</span><select id="sc_a">${opts(0)}</select></label><label class="opt"><span>To</span><select id="sc_b">${opts(Math.min(3, P.length - 1))}</select></label><p id="sc_own" class="note"></p>
      <button data-s="own" id="sc_go" style="width:100%">🧩 Hike my own section</button>
      <div class="gobar"><button data-s="back">↩ Back</button></div>`);
    const own = () => { const p = P[+$('sc_a').value], q = P[+$('sc_b').value], lo = p[0] < q[0] ? p : q, hi = lo === p ? q : p; return { id: '', n: `${lo[1]} to ${hi[1]}`, a: lo[0], b: hi[0], f: lo[1], t: hi[1], from: p }; };
    const say = () => { const c = own(), ok = c.b - c.a >= MIN; $('sc_own').textContent = ok ? `${c.from[0] < c.b ? 'Northbound' : 'Southbound'}: ${factsOf(X, c, c.from[0] < c.b ? 'nobo' : 'sobo', o.mpd)}` : `Pick two places at least ${MIN} mi apart.`; $('sc_go').disabled = !ok; };
    $('sc_a').onchange = $('sc_b').onchange = say; say();
    $('sc_dir').onchange = () => { route = $('sc_dir').value; paint(); };
    X.famous.forEach((c, i) => { acts['f' + i] = () => o.pick(c, route); }); X.tiles.forEach((c, i) => { acts['t' + i] = () => o.pick(c, route); });
    acts.own = () => { const { from, ...c } = own(); if (c.b - c.a >= MIN) o.pick(c, from[0] < c.b ? 'nobo' : 'sobo'); };
    acts.back = o.back; X.acts(acts);
  };
  paint();
}
/** the raw table [name, from mile, to mile, best start 'MM-DD', words] with the names of both ends; at(m) = where the trail really meets that road */
export const readTable = (T, k, at, name) => T.map(([n, a, b, w, d, f, t], i) => ({ id: k + i, n, a: at(a), b: at(b), w, d, f: f || name(a), t: t || name(b) }));
