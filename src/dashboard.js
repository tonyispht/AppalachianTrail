// Owner-only dashboard: players online, characters created, how far people get, devices, referrers.
// It only opens when the owner's adminKey is saved in this browser, and the worker checks that key again on every request,
// so nobody else can read the numbers even if they find this code.
import { packName, tentName, markName, markSaid, mileOf, folded } from './statwords.js';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n0 = (v) => (Number(v) || 0).toLocaleString();
const dur = (ms) => { const m = Math.round((ms || 0) / 60000); return m < 1 ? (ms > 0 ? '<1 min' : '0 min') : m < 90 ? `${m} min` : `${(m / 60).toFixed(1)} h`; };
const ago = (t) => { const s = Math.max(0, Math.round((Date.now() - t) / 1000)); return s < 90 ? `${s}s ago` : s < 5400 ? `${Math.round(s / 60)} min ago` : s < 129600 ? `${Math.round(s / 3600)} h ago` : `${Math.round(s / 86400)} d ago`; };
const NAMES = { peaceful: 'Peaceful Walk', challenge: 'Real Hike', hiker: 'Hiker', fkt: 'FKT runner', nobo: 'Northbound', sobo: 'Southbound', flip: 'Flip-flop', m: 'Male', f: 'Female', other: 'Other', phone: 'Phone', tablet: 'Tablet or handheld', desktop: 'Computer', low: 'Low', med: 'Medium', high: 'High', ultra: 'Ultra', young: 'Young (under 26)', adult: 'Adult (26-44)', middle: 'Middle (45-61)', senior: 'Senior (62+)', slim: 'Slim', average: 'Average', big: 'Larger', none: 'None' };
const nice = (k) => NAMES[k] || (k ? String(k).replace(/[_-]/g, ' ') : '(direct)');

const CSS = `
#ownerDash{position:fixed;inset:0;z-index:60;background:#0a0e0b;color:#e8e2cf;font:14px/1.4 system-ui,sans-serif;overflow:auto;-webkit-overflow-scrolling:touch}
#ownerDash *{box-sizing:border-box}
#ownerDash .wrap{max-width:1080px;margin:0 auto;padding:max(12px,env(safe-area-inset-top)) 14px 40px}
#ownerDash header{display:flex;flex-wrap:wrap;gap:8px;align-items:center;position:sticky;top:0;background:#0a0e0b;padding:8px 0;z-index:2}
#ownerDash h1{font-size:18px;margin:0 auto 0 0}
#ownerDash h2{font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#a9b58f;margin:22px 0 8px}
#ownerDash button{font:600 12px system-ui,sans-serif;color:#e8e2cf;background:#243024;border:1px solid #3d4d3d;border-radius:8px;padding:7px 11px;cursor:pointer}
#ownerDash button.x{background:#4a2a2a;border-color:#6a3a3a}
#ownerDash .tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(138px,1fr));gap:8px}
#ownerDash .tile{background:#161d16;border:1px solid #2b372b;border-radius:10px;padding:10px 12px}
#ownerDash .tile b{display:block;font-size:26px;line-height:1.15;color:#fff}
#ownerDash .tile span{font-size:11.5px;color:#a9b58f}
#ownerDash .tile.live b{color:#8fe388}
#ownerDash .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:12px}
#ownerDash .card{background:#161d16;border:1px solid #2b372b;border-radius:10px;padding:10px 12px;min-width:0}
#ownerDash .card h3{font-size:12.5px;margin:0 0 7px;color:#cdd8b4}
#ownerDash .row{display:grid;grid-template-columns:minmax(70px,38%) 1fr auto;gap:8px;align-items:center;font-size:12.5px;margin:3px 0}
#ownerDash .row i{display:block;height:9px;border-radius:5px;background:#7fae4f;min-width:2px}
#ownerDash .row em{font-style:normal;color:#a9b58f;font-variant-numeric:tabular-nums}
#ownerDash table{width:100%;border-collapse:collapse;font-size:12.5px}
#ownerDash th,#ownerDash td{text-align:right;padding:5px 6px;border-bottom:1px solid #243024;font-variant-numeric:tabular-nums}
#ownerDash th:first-child,#ownerDash td:first-child{text-align:left}
#ownerDash th{color:#a9b58f;font-weight:600}
#ownerDash .feed{list-style:none;margin:0;padding:0;font-size:12.5px}
#ownerDash .feed li{padding:4px 0;border-bottom:1px solid #243024;display:flex;gap:8px}
#ownerDash .feed li>div{min-width:0;overflow-wrap:anywhere}
#ownerDash .feed time{margin-left:auto;color:#8a9677;white-space:nowrap}
#ownerDash .muted{color:#8a9677;font-size:12px}
#ownerDash svg{width:100%;height:auto;display:block}
#ownerDash .err{background:#4a2a2a;border-radius:8px;padding:10px;margin:10px 0}
`;

function barRows(items, { label = (x) => nice(x.name), total } = {}) {
  if (!items || !items.length) return '<p class="muted">Nothing yet.</p>';
  const max = Math.max(...items.map((x) => x.n), 1), sum = total ?? items.reduce((a, x) => a + x.n, 0);
  return items.map((x) => `<div class="row"><span>${esc(label(x))}</span><div><i style="width:${Math.max(2, (x.n / max) * 100)}%"></i></div><em>${n0(x.n)}${sum ? ` · ${Math.round((x.n / sum) * 100)}%` : ''}</em></div>`).join('');
}

// bars as an inline SVG: values[], labels shown under every `every`-th bar
function barChart(values, labels, { every = 1, color = '#7fae4f', h = 90, ticks: showTicks = true } = {}) {
  const W = 600, H = h, pad = 16, bw = W / Math.max(values.length, 1), max = Math.max(...values, 1);
  const bars = values.map((v, i) => { const bh = v ? Math.max(2, (v / max) * (H - pad - 4)) : 0; return `<rect x="${(i * bw + bw * 0.12).toFixed(1)}" y="${(H - pad - bh).toFixed(1)}" width="${(bw * 0.76).toFixed(1)}" height="${bh.toFixed(1)}" rx="2" fill="${color}"><title>${esc(labels[i])}: ${v}</title></rect>`; }).join('');
  const ticks = !showTicks ? '' : labels.map((l, i) => (i % every === 0 ? `<text x="${(i * bw + bw / 2).toFixed(1)}" y="${H - 3}" font-size="10" fill="#8a9677" text-anchor="middle">${esc(l)}</text>` : '')).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img">${bars}${ticks}<text x="2" y="10" font-size="10" fill="#8a9677">max ${max}</text></svg>`;
}

const STATES = { peaceful: 'Peaceful', challenge: 'Real Hike' };
const join = (a) => a.filter(Boolean).join(' · ');
const when = (t) => new Date(t).toLocaleString(undefined, { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' });
// a trail name, or a short tag so the same unnamed browser can still be told apart
// donors: hiker ids and trail names of everybody who donated (from the AI Showcase server, the same admin key)
const DONORS = { api: 'https://ai-showcase-api.tonyispht.workers.dev', at: 0, ids: new Set(), names: new Set() }, low = (n) => String(n || '').trim().toLowerCase();
const gave = (name, cid) => (DONORS.ids.has(cid) || (!!low(name) && DONORS.names.has(low(name))) ? ' <span title="Donated" aria-label="donated">💛</span>' : '');
const who = (name, row) => `<b>${esc(name || row.hiker?.name || `Unnamed #${row.tag || '?'}`)}</b>${!name && row.hiker?.guess ? ' <span class="muted">(likely)</span>' : ''}${gave(name || row.hiker?.name, row.hiker?.cid)}`;

// everything the leaderboard knows about a hiker's progress
function totals(h) {
  if (!h) return '';
  const s = h.stats || {}, some = (v, t) => (v ? `${n0(Math.round(v))} ${t}` : '');
  return join([`${Number(h.mile).toFixed(1)} miles made`, s.pos ? `at mile ${Number(s.pos).toFixed(1)}` : '', s.sec ? 'section hike' : '', `day ${h.days}`, h.finished ? 'finished' : '', STATES[h.mode], h.route && nice(h.route), h.type === 'fkt' ? 'FKT runner' : '',
    some(s.hiked, 'mi walked'), some(s.up, 'ft climbed'), some(s.walkH, 'h walking'), some(s.nights, 'nights'), some(s.shelters, 'shelters'), some(s.meals, 'meals'), some(s.drinks, 'drinks'),
    some(s.falls, s.falls === 1 ? 'cliff fall' : 'cliff falls'), some(s.hospital, 'hospital'), some(s.privies, 'privies'), some(s.catholes, 'catholes'), some(s.yellow, 'mi yellow-blazed'), some(s.aqua, 'mi by canoe'), some(s.offMi, 'mi off trail'), some(s.noRush, 'No Rush visits'), some(s.zero, 'zero days'), some(s.selfies, 'selfies'), some(s.tunes, 'ukulele tunes'), some(s.hangs, 'good bear hangs'), some(s.raids, 'bear raids'), some(s.noro, 'times norovirus'), s.bw && s.bw0 ? `body weight ${s.bw} lb (${s.bw >= s.bw0 ? '+' : '−'}${Math.abs(s.bw - s.bw0)} lb)` : '']);
}

function describe(e) {
  let d = {}; try { d = JSON.parse(e.data || '{}'); } catch {}
  const look = join([d.sex && nice(d.sex), d.age && nice(d.age), d.size && `${nice(d.size)} build`, d.hair && `${d.hair} hair`, d.beard && d.beard !== 'none' && `${d.beard} beard`, d.top && `${d.top} top`, d.hat && d.hat !== 'none' && `${d.hat} hat`]);
  const at = mileOf(d) ?? '?', since = e.times ? ` (${e.times} times since ${when(e.first)})` : '';
  const what = {
    start: () => `🥾 started a new hike: ${esc(nice(d.mode))}, ${esc(nice(d.route))}${d.type === 'fkt' ? ', FKT runner' : ''}${d.sec ? `, section: ${esc(d.sec)}` : ''}`,
    resume: () => `▶️ came back to a hike at mile ${esc(at)}${esc(since)}`,
    milestone: () => `🏅 ${esc(markSaid(d))}${at !== '?' ? ` at mile ${esc(at)}` : ''}`,
    char: () => '🙂 saved a character',
    preset: () => `🧑‍🤝‍🧑 picked preset ${esc(d.id || '')}`,
    finish: () => `🏔️ finished the trail${d.days ? ` in ${esc(d.days)} days` : ''}`,
    hospital: () => `🚑 went to hospital (${esc(d.why || '')}) at mile ${esc(at)}`,
    fall: () => `🪂 fell off a cliff at mile ${esc(at)}`,
    lowfps: () => `🐌 graphics lowered to ${esc(nice(d.to))} (slow device)`,
  }[e.kind];
  const then = join([d.day && `day ${d.day}`, d.hiked >= 1 && `${Math.round(d.hiked)} mi walked`, d.preset && `preset ${d.preset}`, d.dog && d.dog !== 'none' && `with ${d.dog}`, d.pack && packName(d.pack), d.tent && tentName(d.tent), look]);
  const session = join([e.device && nice(e.device), e.q && `${nice(e.q)} graphics`, e.first_at && e.last_at - e.first_at < 18e6 && `session ${dur(e.last_at - e.first_at)}`, e.mile ? `at mile ${Number(e.mile).toFixed(1)}` : '', d.v && `version ${d.v}`, d.from && `from ${d.from}`]);
  return `<div>${who(d.name, e)} ${what ? what() : esc(e.kind)}</div>`
    + [then && esc(then), session && esc(session), e.hiker && `Now: ${esc(totals(e.hiker))}`].filter(Boolean).map((l) => `<div class="muted">${l}</div>`).join('');
}

export function openDashboard(ctx) {
  if (document.getElementById('ownerDash')) return;
  const { API, SITE, key } = ctx;
  if (!document.getElementById('ownerDashCss')) { const st = document.createElement('style'); st.id = 'ownerDashCss'; st.textContent = CSS; document.head.appendChild(st); }
  const root = document.createElement('div'); root.id = 'ownerDash';
  root.innerHTML = '<div class="wrap"><header><h1>🥾 Appalachian Trail · owner dashboard</h1><button data-a="chime"></button><button data-a="chip"></button><button data-a="refresh">↻ Refresh</button><button data-a="close" class="x">✕ Close</button></header><div id="odBody"><p class="muted">Loading…</p></div></div>';
  document.body.appendChild(root);
  let timer = 0, alive = true, last = null, boardRows = null;
  const parse = (t) => { try { return JSON.parse(t || '{}'); } catch { return {}; } };
  const boardHTML = () => !boardRows ? '<p class="muted">Loading…</p>' : boardRows.length ? `<ul class="feed">${boardRows.map((r) => `<li><span><b>${esc(r.name)}</b>${gave(r.name, r.cid)}${r.hidden ? ' · hid themselves' : ''}${r.removed ? ' · REMOVED' : ''}<div class="muted">${esc(totals({ ...r, stats: parse(r.stats) }))}${r.first_at ? esc(` · first seen ${when(r.first_at)}`) : ''}</div></span><span><time>${ago(r.updated_at)}</time> <button data-rm="${esc(r.cid)}" data-undo="${r.removed ? 1 : 0}">${r.removed ? 'Restore' : 'Remove'}</button></span></li>`).join('')}</ul>` : '<p class="muted">Nobody is listed yet.</p>';
  const paintBtns = () => {
    root.querySelector('[data-a=chime]').textContent = ctx.chime.on() ? '🔔 Chime on' : '🔕 Chime off';
    root.querySelector('[data-a=chip]').textContent = ctx.chip.hidden() ? '👁 Show corner counter' : '📸 Hide corner counter';
  };
  const close = () => { alive = false; clearInterval(timer); root.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  root.addEventListener('click', async (e) => {
    const wn = e.target.closest?.('[data-watch]'); if (wn) { close(); window.__watchName?.(wn.dataset.watch); return; }
    const rm = e.target.closest?.('[data-rm]');
    if (rm) { rm.disabled = true; try { await fetch(`${API}/api/admin/board/remove`, { method: 'POST', headers: { Authorization: `Bearer ${key}` }, body: JSON.stringify({ cid: rm.dataset.rm, undo: rm.dataset.undo === '1' }) }); } catch {} return load(); }
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'close') close();
    else if (a === 'refresh') load();
    else if (a === 'chime') { ctx.chime.toggle(); paintBtns(); }
    else if (a === 'chip') { ctx.chip.setHidden(!ctx.chip.hidden()); paintBtns(); }
  });
  paintBtns();

  const render = (d) => {
    const t = d.spans.today, k = (name, span) => d.kinds[name]?.[span] || 0, v = d.visits;
    const live = d.online;
    const dayLabels = d.days.map((x) => new Date(x.at + 12 * 3600e3).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' }));
    const rows = [
      ['Visitors (opened the game)', v.today?.visitors, v.week?.visitors, v.month?.visitors, v.all?.visitors],
      ['Play sessions', d.spans.today.sessions, d.spans.week.sessions, d.spans.month.sessions, d.spans.all.sessions],
      ['Different players', d.spans.today.players, d.spans.week.players, d.spans.month.players, d.spans.all.players],
      ['Characters created', k('char', 'today'), k('char', 'week'), k('char', 'month'), k('char', 'total')],
      ['Hikes started', k('start', 'today'), k('start', 'week'), k('start', 'month'), k('start', 'total')],
      ['Returned to a saved hike', k('resume', 'today'), k('resume', 'week'), k('resume', 'month'), k('resume', 'total')],
      ['Finished the whole trail', k('finish', 'today'), k('finish', 'week'), k('finish', 'month'), k('finish', 'total')],
      ['Milestones (since 29 Dec 2026)', k('milestone', 'today'), k('milestone', 'week'), k('milestone', 'month'), k('milestone', 'total')],
      ['Hospital trips', k('hospital', 'today'), k('hospital', 'week'), k('hospital', 'month'), k('hospital', 'total')],
      ['Cliff falls', k('fall', 'today'), k('fall', 'week'), k('fall', 'month'), k('fall', 'total')],
      ['Average session', dur(d.spans.today.avg_ms), dur(d.spans.week.avg_ms), dur(d.spans.month.avg_ms), dur(d.spans.all.avg_ms)],
      ['Longest session', dur(d.spans.today.max_ms), dur(d.spans.week.max_ms), dur(d.spans.month.max_ms), dur(d.spans.all.max_ms)],
    ];
    const progMax = Math.max(...d.progress.map((p) => p.n), 1);
    const prog = d.progress.map((p) => `<div class="row"><span>mile ${p.from}${p.from === 2100 ? '+' : `-${p.from + 99}`}</span><div><i style="width:${p.n ? Math.max(2, (p.n / progMax) * 100) : 0}%"></i></div><em>${n0(p.n)}</em></div>`).join('');
    document.getElementById('odBody').innerHTML = `
      <div class="tiles">
        <div class="tile live"><b>${live.length}</b><span>🟢 online right now</span></div>
        <div class="tile"><b>${d.peak}</b><span>peak at once today</span></div>
        <div class="tile"><b>${n0(v.today?.visitors)}</b><span>visitors today (${n0(v.today?.visits)} visits)</span></div>
        <div class="tile"><b>${n0(t.sessions)}</b><span>play sessions today</span></div>
        <div class="tile"><b>${n0(k('char', 'today'))}</b><span>characters created today</span></div>
        <div class="tile"><b>${n0(k('start', 'today'))}</b><span>hikes started today</span></div>
        <div class="tile"><b>${dur(t.avg_ms)}</b><span>average session today</span></div>
        <div class="tile"><b>${n0(k('finish', 'total'))}</b><span>finished the whole trail (ever)</span></div>
      </div>
      <h2>Playing right now</h2>
      <div class="card">${live.length ? `<ul class="feed">${live.map((p) => `<li><div><div>${window.__watchName && p.hiker?.name ? `<button data-watch="${esc(p.hiker.name)}">👁 ${esc(p.hiker.name)}</button>${gave(p.hiker.name, p.hiker.cid)}` : who('', p)} · ${esc(p.mode ? nice(p.mode) : 'title screen')}${p.mile ? ` · mile ${p.mile.toFixed(1)}` : ''}</div><div class="muted">${esc(join([nice(p.device), `${nice(p.q)} graphics`]))}</div>${p.hiker ? `<div class="muted">${esc(totals(p.hiker))}</div>` : ''}</div><time>on ${p.mins} min</time></li>`).join('')}</ul>` : '<p class="muted">Nobody is playing at the moment. A player counts as online for 2 minutes after their last ping.</p>'}</div>
      <h2>Trends</h2>
      <div class="grid">
        <div class="card"><h3>People online today (10-minute steps)</h3>${barChart(d.series, d.series.map((x, i) => `${String(Math.floor(i / 6)).padStart(2, '0')}:${String((i % 6) * 10).padStart(2, '0')}`), { color: '#8fe388', ticks: false, h: 80 })}<div class="muted" style="display:flex;justify-content:space-between"><span>midnight</span><span>noon</span><span>now</span></div></div>
        <div class="card"><h3>Play sessions, last 14 days</h3>${barChart(d.days.map((x) => x.sessions), dayLabels, { every: 2 })}</div>
        <div class="card"><h3>Characters created, last 14 days</h3>${barChart(d.days.map((x) => x.chars), dayLabels, { every: 2, color: '#d9b45a' })}</div>
        <div class="card"><h3>Hikes started, last 14 days</h3>${barChart(d.days.map((x) => x.starts), dayLabels, { every: 2, color: '#6fa5d9' })}</div>
      </div>
      <h2>Totals</h2>
      <div class="card"><table><tr><th></th><th>Today</th><th>7 days</th><th>30 days</th><th>All time</th></tr>${rows.map((r) => `<tr><td>${r[0]}</td>${r.slice(1).map((x) => `<td>${typeof x === 'number' || x === undefined ? n0(x) : esc(x)}</td>`).join('')}</tr>`).join('')}</table></div>
      <h2>How far players get</h2>
      <div class="card"><h3>Miles made on foot so far, one count for each hiker on the leaderboard list</h3>${prog}<p class="muted">Finished the whole trail: ${n0(k('finish', 'total'))}</p></div>
      <h2>What people choose (last 30 days)</h2>
      <div class="grid">
        <div class="card"><h3>Hike type</h3>${barRows(d.starts.mode)}</div>
        <div class="card"><h3>Route</h3>${barRows(d.starts.route)}</div>
        <div class="card"><h3>Hiker or FKT runner</h3>${barRows(d.starts.type)}</div>
        <div class="card"><h3>Ready-made hikers started with</h3>${barRows(d.starts.preset)}</div>
        <div class="card"><h3>Trail companion</h3>${barRows(d.starts.dog)}</div>
        <div class="card"><h3>Backpack</h3>${barRows(d.starts.pack, { label: (x) => packName(x.name) })}</div>
        <div class="card"><h3>Tent, hammock or tarp</h3>${barRows(d.starts.tent, { label: (x) => tentName(x.name) })}</div>
        <div class="card"><h3>Section hikes started</h3>${barRows(d.starts.sec)}</div>
        <div class="card"><h3>Milestones reached</h3>${barRows(d.marks?.what, { label: (x) => markName(x.name) })}</div>
      </div>
      <h2>Characters (${n0(d.chars.total)} saved in the creator, last 30 days)</h2>
      <div class="grid">
        <div class="card"><h3>Body</h3>${barRows(d.chars.sex)}</div>
        <div class="card"><h3>Age</h3>${barRows(d.chars.age)}</div>
        <div class="card"><h3>Build</h3>${barRows(d.chars.size)}</div>
        <div class="card"><h3>Hair</h3>${barRows(d.chars.hair)}</div>
        <div class="card"><h3>Beard</h3>${barRows(d.chars.beard)}</div>
        <div class="card"><h3>Top</h3>${barRows(d.chars.top)}</div>
        <div class="card"><h3>Hat</h3>${barRows(d.chars.hat)}</div>
      </div>
      <h2>Devices (last 30 days)</h2>
      <div class="grid">
        <div class="card"><h3>Device</h3>${barRows(d.devices)}</div>
        <div class="card"><h3>Graphics level</h3>${barRows(d.quality)}</div>
        <div class="card"><h3>Mode being played</h3>${barRows(d.modes)}</div>
        <div class="card"><h3>Where visitors came from</h3>${barRows(v.sources, { label: (x) => x.name || '(direct or unknown)' })}</div>
      </div>
      <h2>Latest activity</h2>
      <div class="card"><ul class="feed">${d.recent.length ? folded(d.recent, (e) => { let q = {}; try { q = JSON.parse(e.data || '{}'); } catch { /* odd */ } return q.cid || q.name || e.tag; }).map((e) => `<li><div>${describe(e)}</div><time>${ago(e.at)}<br><span class="muted">${when(e.at)}</span></time></li>`).join('') : '<li class="muted">Nothing yet. Events show up as people play.</li>'}</ul></div>
      <h2>Leaderboard entries</h2>
      <div class="card" id="odBoard">${boardHTML()}</div>
      <p class="muted" style="margin-top:18px">Updated ${new Date(d.now).toLocaleTimeString()}. Refreshes every 10 seconds. Play stats keep only a salted hash of a random browser ID. The leaderboard shows trail names publicly; Remove hides any entry. Your own plays (with your admin key saved) are not counted.</p>`;
  };

  async function load() {
    try {
      const r = await fetch(`${API}/api/admin/dashboard?tz=${new Date().getTimezoneOffset()}&site=${SITE}`, { headers: { Authorization: `Bearer ${key}` } });
      const d = await r.json();
      if (!alive) return;
      if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`);
      try { const br = await fetch(`${API}/api/admin/board`, { headers: { Authorization: `Bearer ${key}` } }); if (br.ok) boardRows = (await br.json()).rows; } catch {}
      if (Date.now() - DONORS.at > 6e4) { DONORS.at = Date.now(); try { const q = await fetch(`${DONORS.api}/api/admin/donors`, { headers: { Authorization: `Bearer ${key}` } }); if (q.ok) { const h = (await q.json()).rows.filter((x) => x.state === 'on').flatMap((x) => x.hikes || []).filter((x) => x.site === SITE); DONORS.ids = new Set(h.map((x) => x.cid)); DONORS.names = new Set(h.map((x) => low(x.name)).filter((n) => n && n !== 'anonymous hiker')); } } catch { /* no hearts this time */ } }
      last = d; const keep = root.scrollTop; render(d); root.scrollTop = keep;
    } catch (e) {
      if (!alive) return;
      const hint = /not found|404/i.test(String(e.message)) ? ' The worker has not been updated with the dashboard yet.' : '';
      if (!last) document.getElementById('odBody').innerHTML = `<div class="err">Could not load the stats: ${esc(e.message)}.${hint}</div>`;
    }
  }
  load(); timer = setInterval(load, 10000);
}
