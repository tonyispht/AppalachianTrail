// Trailhead: the public page of the four trail games. Plain script, no build step.
// Words and pictures come from updates.json (written by hand with every update), routes.json (tools/trailhead/routes.mjs) and stats.json (a saved copy
// of the live numbers, used when a server does not answer). Versions, new lines in each game's news.json and the leaderboards are read live.
const $ = (id) => document.getElementById(id), esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const COLOR = { at: 'var(--at)', pct: 'var(--pct)', cdt: 'var(--cdt)', ft: 'var(--ft)' }, IDS = ['at', 'pct', 'cdt', 'ft'], N = (v) => Math.round(v).toLocaleString('en-US');
const T = {
  at: { name: 'Appalachian Trail', short: 'the A.T.', repo: 'AppalachianTrail', api: 'ai-showcase-api', site: 'appalachian', opened: '2026-12-14', hero: 'at-katahdin', at: 2196.4, label: [690, 350],
    text: 'Georgia to Maine through the green tunnel: 14 states, 280 shelters, grassy balds, Pennsylvania’s rocks and the granite of the White Mountains.',
    facts: [['Length', '2,197.9 miles'], ['Shelters', '280'], ['Highest point', 'Kuwohi, Tennessee'], ['Trail towns', '71']],
    shot: 'at-smokies', cap: 'The mossy high Smokies near Kuwohi, in the game.',
    real: [['The path', 'follows the National Park Service and Appalachian Trail Conservancy centerline, with one point every 5 meters.'], ['The ground', 'beside it comes from a laser survey by the U.S. Geological Survey, with heights true to scale.'], ['6.2 million trees', 'stand where government aerial photos show them, as tall as canopy maps say. Their kinds follow Forest Service maps.'], ['1,117 streams, 1,247 road crossings and 383 bridges', 'are at their mapped places.'], ['Shelters', 'have their real names at their published miles. Closed ones are left out.'], ['Places rebuilt to match photographs', 'include McAfee Knob, Max Patch, Kuwohi, Mount Moosilauke, Killington and Baldpate.']] },
  pct: { name: 'Pacific Crest Trail', short: 'the PCT', repo: 'PCT', api: 'pacific-crest-trail', opened: '2026-12-23', hero: 'pct-rae', at: 794.2, label: [118, 250],
    text: 'Mexico to Canada across the desert, the High Sierra, the volcanoes of Oregon and the North Cascades. Snow lies on the passes until it melts, and desert springs dry up.',
    facts: [['Length', '2,655.8 miles'], ['Camps', '466'], ['Highest point', 'Forester Pass'], ['Trail towns', '67']],
    shot: 'pct-bridge', cap: 'The Bridge of the Gods over the Columbia River, in the game.',
    real: [['The path', 'is the Pacific Crest Trail Association’s 2026 centerline, one point every 5 meters, with its own mile markers.'], ['Campsites, water and road notes', 'come from Halfmile’s PCT survey. Quiet, level spots fill in where nothing is mapped.'], ['The ground', 'beside the trail is U.S. Geological Survey laser survey, true to scale, with the real skyline behind it.'], ['The trees', 'stand where aerial photos and canopy maps show them.'], ['The year', 'matters as it does out there: snow on the passes, creeks that rise with afternoon snowmelt, late-summer smoke.'], ['Places built by hand', 'include the southern terminus, Vasquez Rocks, Muir Hut, Timberline Lodge and the Bridge of the Gods.']] },
  cdt: { name: 'Continental Divide Trail', short: 'the CDT', repo: 'CDT', api: 'continental-divide-trail', opened: '2026-12-23', hero: 'cdt-glacier', at: 2996.7, label: [372, 296],
    text: 'Mexico to Canada along the spine of the Rockies: New Mexico’s mesas, Colorado’s high passes, Yellowstone’s geysers and Glacier National Park.',
    facts: [['Length', '3,040.4 miles'], ['Camps', '482'], ['Highest point', 'Grays Peak, 14,270 ft'], ['Trail towns', '45']],
    shot: 'cdt-faithful', cap: 'The inn at Old Faithful, Yellowstone, in the game.',
    real: [['The path', 'is the Continental Divide Trail Coalition’s 2026 line, one point every 5 meters.'], ['Water caches and national park campsites', 'are the mapped ones. Other camps are level spots found on the survey map.'], ['The ground', 'beside the trail is U.S. Geological Survey laser survey, true to scale, with the real skyline behind it.'], ['The trees', 'stand where aerial photos and canopy maps show them.'], ['Some desert stock tanks', 'are placed by estimate, because nobody has mapped them all.'], ['Places built by hand', 'include the Crazy Cook monument, the steam railroad at Cumbres Pass, Old Faithful (it erupts) and Many Glacier Hotel.']] },
  ft: { name: 'Florida Trail', short: 'the Florida Trail', repo: 'FloridaTrail', api: 'florida-trail', opened: '2026-12-22', hero: 'ft-lagoon', at: 22.9, label: [770, 520],
    text: 'Big Cypress swamp to the white sand of the Gulf. Wade past alligators, walk the dike of Lake Okeechobee and swim in the springs of Ocala.',
    facts: [['Length', '1,111.9 miles'], ['Camps', '135'], ['Famous places', 'More than 50'], ['Towns and stores', '28']],
    shot: 'ft-juniper', cap: 'Near Juniper Springs, Ocala National Forest, in the game.',
    real: [['The path', 'is the Florida Trail Association’s own mapped line. Its length matches their Data Book.'], ['The habitat around you', 'comes from the state’s land cover map: cypress, sawgrass, flatwoods, scrub, hammock or dune, every 33 meters.'], ['What is underfoot', 'follows the trail’s official records: footpath, sand road, levee, beach or pavement. About 250 miles are road.'], ['135 camps, 97 bridges and boardwalks, and 428 water points', 'are at their real miles.'], ['The ground', 'has its true height, so a 20-foot bluff matters.'], ['Wildlife', 'keeps to its own habitat, from alligators and cottonmouths to wood storks and gopher tortoises.']] }
};
const MADE = { all: ['The hikers you meet, their conversations and the logbook entries.', 'Small plants, stones and fallen logs, which are generated to suit the place.', 'Prices, which are typical rather than current.', 'Your home, the city around it and the jobs there. They exist only in the game.'], at: ['Most shelter buildings, which share a few general designs. Well-known ones are modeled on the real thing.', 'The kind of any single tree, which is a best guess from maps.'], pct: ['The kind of any single tree, which is a best guess from maps.'], cdt: ['The kind of any single tree, which is a best guess from maps.'], ft: ['How deep the swamp water is, which follows the season and not a gauge.', 'Buildings and signs, which are likenesses.'] };
const SOURCES = { at: 'National Park Service and Appalachian Trail Conservancy (path, bridges, viewpoints, shelters), USGS (ground and streams), USDA aerial photos and Forest Service species maps (trees), Meta and World Resources Institute (canopy height, CC BY 4.0), ESA WorldCover 2021 (land cover, CC BY 4.0), Overture Maps and OpenStreetMap contributors (roads, ODbL), The Trek (towns and hiker survey), and the A.T. Thru-Hikers’ Companion mileages as listed at tnlandforms.us.', pct: 'Pacific Crest Trail Association (2026 centerline), Halfmile’s PCT survey (camps, water, roads), USGS (ground and streams), aerial photos and national canopy and vegetation maps (trees), OpenStreetMap contributors (ODbL). Full credits are in the game’s menu.', cdt: 'Continental Divide Trail Coalition (2026 line), National Park Service (campsites), USGS (ground and streams), aerial photos and national canopy and vegetation maps (trees), OpenStreetMap contributors (ODbL). Full credits are in the game’s menu.', ft: 'Florida Trail Association and USDA Forest Service (path, camps, Data Book), Florida Cooperative Land Cover by FWC and FNAI (habitat), USGS elevation, US Census TIGER (roads and streams), National Park Service (ends of the trail), OpenStreetMap contributors (ODbL).' };
const STRIP = [['at-shelter', 'Hikers around the fire at Partnership Shelter, Virginia'], ['at-night', 'A headlamp in the Georgia woods'], ['ft-beach', 'The last miles, on the Gulf'], ['pct-desert', 'Desert light near the Mexican border'], ['cdt-grays', 'Grays Peak, Colorado, 14,270 feet up']];
const ROOT = location.pathname.includes('/AppalachianTrail/') ? '/' : null, page = (id) => (id === 'at' ? '../' : `https://tonyispht.github.io/${T[id].repo}/`);
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
let R = null, now = 'at', U = [], Fresh = [], only = '', all = false, stats = null, mile = 0;

/* ---------- the ridge ---------- */
const TOP = 14600, W = 1000, H = 200, yOf = (ft) => H - 14 - Math.max(0, ft) / TOP * (H - 26);
let shown = null, raf = 0;
function ridge(h) { shown = h; let d = `M0,${H}`; h.forEach((v, i) => { d += `L${(i / (h.length - 1) * W).toFixed(1)},${yOf(v).toFixed(1)}`; }); $('land').setAttribute('d', d + `L${W},${H}Z`); }
function morph(to) {
  cancelAnimationFrame(raf); if (!shown || still) { ridge(to); mark(); return; } const from = shown.slice(), t0 = performance.now();
  const go = (t) => { const u = Math.min(1, (t - t0) / 700), e = 1 - (1 - u) ** 3; ridge(to.map((v, i) => from[i] + (v - from[i]) * e)); mark(); if (u < 1) raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go);
}
function mark() {
  if (!R) return; const t = R.trails[now], u = mile / t.total, box = $('profile').getBoundingClientRect(), i = Math.min(t.ft.length - 1, Math.round(u * (t.ft.length - 1))), y = yOf(shown[i]) / H * box.height;
  $('blaze').style.cssText = `left:${Math.min(box.width - 7, Math.max(7, u * box.width))}px;top:${y}px;--c:${COLOR[now]}`;
  let near = t.marks[0]; for (const m of t.marks) if (Math.abs(m[0] - mile) < Math.abs(near[0] - mile)) near = m; const close = Math.abs(near[0] - mile) < t.total * 0.012;
  const s = $('spot'); s.innerHTML = `${close ? esc(near[1]) : 'Mile ' + N(mile)}<small>${close ? 'Mile ' + N(near[0]) + ', ' : ''}${N(t.ft[i])} ft</small>`;
  const w = s.offsetWidth / 2 + 10; s.style.left = Math.min(box.width - w, Math.max(w, u * box.width)) + 'px'; s.style.top = y + 'px';
  $('profile').setAttribute('aria-valuenow', Math.round(u * 100)); $('profile').setAttribute('aria-valuetext', s.innerText.replace('\n', ', '));
}
$('profile').addEventListener('pointermove', (e) => { if (!R) return; const b = $('profile').getBoundingClientRect(); mile = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)) * R.trails[now].total; mark(); });
$('profile').addEventListener('pointerdown', (e) => { if (!R) return; const b = $('profile').getBoundingClientRect(); mile = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)) * R.trails[now].total; mark(); });
$('profile').addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d || !R) return; e.preventDefault(); const t = R.trails[now], M = t.marks.map((m) => m[0]); mile = d > 0 ? M.find((m) => m > mile + 0.1) ?? t.total : [...M].reverse().find((m) => m < mile - 0.1) ?? 0; mark(); });
addEventListener('resize', mark);

/* ---------- one trail at a time ---------- */
function choose(id, push) {
  now = id; const t = T[id]; document.body.dataset.trail = id; document.querySelectorAll('[data-t]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.t === id));
  $('photo').style.backgroundImage = `image-set(url(shots/${t.hero}.webp) 1x)`; $('photo').setAttribute('aria-label', `Screenshot from the ${t.name} game`);
  $('play').textContent = `Hike the ${t.name}`; $('play').href = page(id);
  $('aboutName').textContent = 'The ' + t.name; $('aboutText').textContent = t.text; $('aboutFacts').innerHTML = t.facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('realShot').style.backgroundImage = `url(shots/${t.shot}.webp)`; $('realCap').textContent = t.cap; $('realName').textContent = `What is real on ${t.short}`;
  $('facts').innerHTML = t.real.map(([a, b]) => `<li><b>${a}</b> ${b}</li>`).join(''); $('made').innerHTML = [...MADE.all, ...MADE[id]].map((x) => `<li>${x}</li>`).join(''); $('sources').textContent = SOURCES[id];
  document.querySelectorAll('#map [data-m]').forEach((p) => p.classList.toggle('on', p.dataset.m === id));
  if (R) { mile = t.at; morph(R.trails[id].ft); } if (push) history.replaceState(null, '', '#' + id);
}
function drawMap() {
  const m = $('map'); m.setAttribute('viewBox', `0 0 ${R.w} ${R.h}`);
  m.innerHTML = `<path class="us" d="${R.states}"/><path class="st" d="${R.lines}"/>` + IDS.map((i) => `<path class="tr" data-m="${i}" d="${R.trails[i].line}"/>`).join('') + IDS.map((i) => `<path class="hit" data-go="${i}" d="${R.trails[i].line}"><title>${T[i].name}</title></path>`).join('') + IDS.map((i) => `<text data-m="${i}" x="${T[i].label[0]}" y="${T[i].label[1]}" ${i === 'at' || i === 'ft' ? 'text-anchor="end"' : ''}>${T[i].name.replace(' Trail', '')}</text>`).join('');
  m.onclick = (e) => { const g = e.target.dataset.go; if (g) choose(g, true); };
}

/* ---------- what is new ---------- */
const day = (d) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', ...(d.slice(0, 4) !== String(new Date().getFullYear()) ? { year: 'numeric' } : {}) });
const names = (a) => (a.length === 4 ? 'All four trails' : a.map((i) => T[i].name).join(' and '));
function log() {
  const L = [...Fresh, ...U].filter((u) => !only || u.trails.includes(only)), S = all ? L : L.slice(0, 7); let last = '';
  $('log').innerHTML = S.map((u) => { const d = u.date === last ? '' : day(u.date); last = u.date; const c = u.trails.length === 1 ? ` class="one" style="--c:${COLOR[u.trails[0]]}"` : '';
    const words = `<h3>${esc(u.title)}</h3><p class="on">${names(u.trails)}</p>${u.text ? `<p>${esc(u.text)}</p>` : ''}${u.more ? `<ul>${u.more.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`;
    const img = u.shot ? `<img src="shots/${u.shot}.webp" alt="${esc(u.alt || '')}" loading="lazy" ${u.phone ? '' : 'width="1600" height="900"'}>` : '';
    return `<li><time datetime="${u.date}">${d}</time><span class="bl"><i${c}></i>${u.big ? `<i${c}></i>` : ''}</span><div class="entry${u.phone ? ' side' : ''}">${u.phone ? `<div>${words}</div>` : words}${img}</div></li>`; }).join('');
  $('older').hidden = all || L.length <= 7;
}
$('older').onclick = () => { all = true; log(); };

/* ---------- live numbers ---------- */
const get = async (u, text) => { const r = await fetch(u, { cache: 'no-store', signal: AbortSignal.timeout?.(9000) }); if (!r.ok) throw new Error(r.status); return text ? r.text() : r.json(); };
const when = (v) => { const m = /v(\d{4})\.(\d\d)\.(\d\d)\.(\d\d)(\d\d)/.exec(v || ''); return m ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5])) : null; };
function stand() { $('stand').innerHTML = IDS.map((i) => { const v = when(stats.versions[i]); return `<tr><th scope="row">${T[i].name}</th><td data-l="Opened">${day(T[i].opened)}</td><td data-l="Hikers on the leaderboard">${N(stats.hikers[i])}</td><td data-l="Latest version">${v ? v.toLocaleString('en-US', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''}</td><td><a href="${page(i)}">Play</a></td></tr>`; }).join(''); }
function gave() {
  const d = stats.donations, money = new Intl.NumberFormat('en-US', { style: 'currency', currency: d.currency || 'USD', maximumFractionDigits: d.total % 1 ? 2 : 0 }).format(d.total);
  $('gave').innerHTML = [[money, 'donated'], [N(d.count), d.count === 1 ? 'donation' : 'donations'], [N(d.people), d.people === 1 ? 'supporter' : 'supporters']].map(([a, b]) => `<div><dt>${b}</dt><dd>${a}</dd></div>`).join('');
  $('gaveNote').textContent = `Counted since ${day(d.since)}, when the games began keeping track. ${d.live ? 'Updated as donations come in.' : `As of ${day(stats.asOf)}.`} No names are shown.`;
}
async function live() {
  const repo = (i) => (ROOT ? `/${T[i].repo}/` : i === 'at' ? '../' : null);
  IDS.forEach(async (i) => {
    try { const r = await get(`https://${T[i].api}.tonyispht.workers.dev/api/board?tab=furthest&limit=1${T[i].site ? '&site=' + T[i].site : ''}`); if (Number.isFinite(r.total)) { stats.hikers[i] = r.total; stand(); } } catch { /* the saved number stays */ }
  });
  if (stats.live) get('https://ai-showcase-api.tonyispht.workers.dev/api/trails/donations').then((d) => { if (Number.isFinite(d.total)) { stats.donations = { ...stats.donations, ...d, live: true }; gave(); } }).catch(() => {});
  const lines = new Map();
  await Promise.all(IDS.map(async (i) => { const b = repo(i); if (!b) return;
    try { const v = /v\d{4}\.\d\d\.\d\d\.\d{4}/.exec(await get(b + 'sw.js', true)); if (v) stats.versions[i] = v[0]; } catch { /* keep the saved one */ }
    // lines a game shows its players that are newer than the last entry written here
    try { for (const n of await get(b + 'news.json')) if (n.at > stats.upto) for (const x of n.items) { const t = x.replace(/^[^\p{L}\p{N}]+/u, ''), k = n.at.slice(1, 11).replaceAll('.', '-'), key = k + '|' + t; if (!lines.has(key)) lines.set(key, { date: k, t, on: [] }); lines.get(key).on.push(i); } } catch { /* no news */ }
  })); stand();
  const by = new Map(); for (const l of lines.values()) { const k = l.date + l.on.join(); if (!by.has(k)) by.set(k, { date: l.date, title: 'Just added', trails: l.on, more: [] }); by.get(k).more.push(l.t); }
  if (by.size) { Fresh = [...by.values()].sort((a, b) => (a.date < b.date ? 1 : -1)); log(); }
}

/* ---------- go ---------- */
$('pick').innerHTML = IDS.map((i) => `<button data-t="${i}" style="--c:${COLOR[i]}">${T[i].name}</button>`).join(''); $('pick').onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) choose(b.dataset.t, true); };
$('filter').innerHTML = [['', 'All trails'], ...IDS.map((i) => [i, T[i].name])].map(([i, n]) => `<button data-f="${i}" aria-pressed="${!i}">${n}</button>`).join('');
$('filter').onclick = (e) => { const b = e.target.closest('[data-f]'); if (!b) return; only = b.dataset.f; document.querySelectorAll('[data-f]').forEach((x) => x.setAttribute('aria-pressed', x === b)); log(); };
$('strip').innerHTML = STRIP.map(([s, c]) => `<figure><img src="shots/${s}.webp" alt="" loading="lazy"><figcaption>${c}</figcaption></figure>`).join('');
const first = () => { const h = location.hash.slice(1); return IDS.includes(h) ? h : 'at'; };
choose(first()); addEventListener('hashchange', () => { if (IDS.includes(location.hash.slice(1))) choose(first()); });
get('routes.json').then((r) => { R = r; drawMap(); choose(now); }).catch(() => {});
Promise.all([get('updates.json'), get('stats.json')]).then(([u, s]) => { U = u.updates; stats = { ...s, upto: u.upto }; log(); stand(); gave(); live(); });
