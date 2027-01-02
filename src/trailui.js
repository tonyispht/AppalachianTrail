// Everything that happens along the way: setup, water, towns, people, animals, journal and planner.
import { weightLine } from './bodyweight.js';
import { nameProblem, suggest, tidy } from './trailname.js';
import { say, per, metric } from './units.js';
import * as L from '../data/logistics.json';
import * as J from './journey.js';
import * as U from './supplies.js';
import * as Gear from './gear.js';
import { magicOf, stall, meet as meetMagic } from './magic.js';
import { BED_TIMES } from './wake.js';
import { morningHere, relieved } from './zero.js';
import { shelterMenu } from './sheltershop.js';
import { canSwap, traders, quote, deals, trade } from './swap.js';
import { sharedHiker } from './myhiker.js';
import { gearSheet } from './gearui.js';
import * as C from './culture.js';
import { itinerary, toCSV } from './planner.js';
import { secOf, inSec, startSection, secMile } from './section.js';
import { openSections, secWarnings, factsOf, readTable } from './sectionui.js';
import { TILES, FAMOUS } from './stretches.js';
import { hikeOn } from './trails.js';
import { planOf } from './myplan.js';
import { bear, moose, cooler, post, snake, patch, blowdown } from './critters.js';
import { makeMoments, MOMENTS, wild } from './moments.js';
import { STATE_LINES, STATES, stateSign } from './statelines.js';
import * as Food from './food.js';
import { hiker } from './people/crowd.js';
import { meetDixie } from './dixie.js';
import { meetSpoonman } from './spoonman.js';
import * as THREE from 'three';
import { groundH } from './world.js';
import { clamp, PREVIEW, KEYX } from './util.js';
import { TOWNS, PRICE } from './towns.js';
import { fktLook } from './people/looks.js';
import { makeRoads } from './roads.js';
import { SNAP, ROADS } from './crossings.js';
import { keep } from './store.js';
import ROADX from '../data/roads.json';
import { vanHere, atVan } from './janetvan.js';
import FEAT from '../data/features.json';
import { meetWild } from './wildmeet.js';
import { DOGS, petWords } from './dog.js';
import { PIECES, atPiece } from './pieces.js';
import { HIKER_PRESETS, presetById } from './presets.js';
import { track } from './telemetry.js';
import { town, inDamascus } from './damascus.js';
import * as N from './net.js';
import { makeFestival } from './festival.js';
import { DRINKS, buzzWord, BAR_LINE, PURIST, SHENANDOAH, NO_RUSH_TOWNS, NO_RUSH_TALK, NO_RUSH_HELLO, TENT_SAYINGS } from './townlife.js';
const PREVIEWLOG = () => PREVIEW || (!!navigator.webdriver && !/[?&]net=/.test(location.search));                  // the preview build reads the shared registers but never writes in them

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const row = (a, b) => `<div class="row"><span>${a}</span><b>${b}</b></div>`;
const LEVEL = ['limited resupply', 'partial resupply', 'full resupply'], FOOD_CAP = [4, 8, 14];
const SKIP_CALM = new Set(['bear', 'moose', 'fork', 'snake']);
const STANDOFF = { town: 11, hiker: 3.2, magic: 3.4, fork: 4.5, bear: 12, moose: 17, piece: 8, snake: 2.9, forage: 2.6, crew: 5, van: 5 };

const TEST_NAMES_OFF = /[?&#]test\b/.test(location.href) && !/[?&]names\b/.test(location.search);      // the test page may start without one
export function createTrail(G) {
  const { D, scene } = G, MI = D.MI, TOTAL = D.META.total;
  const towns = L.towns.map(([m, name, level]) => ({ kind: 'town', m, name, level }));
  // where the public data has no water for a long way, add small sources and say that they are unmapped
  const water = [];
  let prev = 0;
  for (const [m, name, src] of [...L.water, [TOTAL, '', 'end']]) {
    const gap = m - prev;
    if (gap > 9) for (let i = 1, n = Math.ceil(gap / 7); i < n; i++) water.push([+(prev + gap * i / n).toFixed(1), 'trickle (not a mapped source)', 'unmapped']);
    if (src !== 'end') water.push([m, name, src]);
    prev = m;
  }
  // real stream crossings (USGS 3D Hydrography): a listed stream moves to the crossing it means, and named or larger streams nobody listed become water too
  const used = new Set(), low = (n) => n.toLowerCase();
  for (const w of water) if (w[2] === 'stream') {
    let b = -1, bc = 0.35; FEAT.creeks.forEach(([m, n], i) => { const d = Math.abs(m - w[0]), c = d + (n && low(n) === low(w[1]) ? -0.12 : n && !/stream|spring|gap/i.test(w[1]) ? 0.12 : 0); if (d < 0.35 && c < bc && !used.has(i)) { bc = c; b = i; } });
    if (b >= 0) { used.add(b); w[0] = FEAT.creeks[b][0]; w[3] = FEAT.creeks[b]; }
  }
  const brooks = []; FEAT.creeks.forEach((c, i) => { if (used.has(i) || inDamascus(c[0]) || (c[0] > 166.2 && c[0] < 168)) return; const [m, n, o] = c; if ((n || o >= 2) && !water.some((w) => Math.abs(w[0] - m) < 0.12)) water.push([m, n || 'stream', 'stream', c]); else brooks.push([m, n, 'brook', c]); });
  const mapped = (c) => (c ? { order: c[2], head: c[3], bridge: c[4], big: c[2] > 4 } : {});
  const points = [...towns, ...water.map(([m, name, src, c]) => ({ kind: 'water', m, name, src, ...mapped(c) })), ...C.encounters(TOTAL).filter((e) => !inDamascus(e.m)), ...wild(TOTAL).filter((e) => !inDamascus(e.m)), ...[...PIECES, ...MOMENTS, ...STATE_LINES].map((p) => ({ ...p, pick: 0.2 + 0.6 * (p.m % 1) }))]
    .map((e) => Object.assign(e, { s: (e.kind === 'town' ? SNAP[e.m] ?? e.m : e.m) * MI })).sort((a, b) => a.s - b.s);
  // every road and forest road the trail really crosses (Overture Maps x the official centerline), with the club's name for the place where it has one.
  // Interstates and railways run over or under the path, so they are not drawn as crossings.
  const stops = points.filter((e) => e.kind === 'town').map((e) => e.s / MI);
  const roadOnly = ROADX.filter(([m, , c, , over]) => c !== 'motorway' && c !== 'rail' && !over && (m < 166.3 || m > 167.9) && !inDamascus(m) && !stops.some((q) => Math.abs(q - m) < 0.045))
    .map(([m, n, cls, dirt]) => { let gap = '', d = 0.11; for (const [q, g] of ROADS) if (Math.abs(q - m) < d) { d = Math.abs(q - m); gap = g; } n = /^\d+$/.test(n) ? 'Route ' + n : n; return { kind: 'road', m, name: gap && n && !gap.includes(n) ? `${gap} · ${n}` : gap || n, cls, dirt: !!dirt, s: m * MI }; });
  { const T = points.filter((e) => e.kind === 'town'); for (const e of T) { const r = ROADX.filter(([m, , c]) => c !== 'rail' && Math.abs(m - e.s / MI) < 0.06).sort((a, b) => Math.abs(a[0] - e.s / MI) - Math.abs(b[0] - e.s / MI))[0]; if (r && !r[3]) e.cls = /^(service|track|unknown)$/.test(r[2]) ? 'tertiary' : r[2] === 'motorway' ? 'primary' : r[2]; } }   // crossings with nothing to do there, but the road is still drawn
  for (let i = points.length - 1; i >= 0; i--) if (points[i].kind === 'water' && inDamascus(points[i].m)) points.splice(i, 1);
  G.world.keepClear(points.filter((e) => STANDOFF[e.kind]).map((e) => e.s));

  const S = () => G.S;
  const mile = () => S().s / MI;
  const dir = () => J.dirOf(S());
  const prog = () => J.progress(S(), mile(), TOTAL);
  const day = () => J.trailDay(S(), mile(), TOTAL);
  let fest = null;
  const dateRaw = () => J.dateFor(S().start, day()), date = () => (S().visit?.key ? today() : fest ? fest.date() : dateRaw()), today = () => { const d = new Date(); return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); };
  const temp = (rain = 0) => J.temperature(date(), D.latAt(S().s), D.eleAt(S().s), S().hour, rain) + (G.air?.() || 0);
  const season = () => J.season(date(), D.latAt(S().s), D.eleAt(S().s));
  const sun = () => J.sun(date(), D.latAt(S().s));
  const key = (e) => `${e.kind}:${e.id || e.m}:${S().leg}`;
  const you = () => S().name || 'friend';
  const calm = () => S().mode === 'peaceful';

  /* ---------- journal ---------- */
  let photos = {};
  try { photos = JSON.parse(localStorage.getItem('at-hike-photos' + KEYX) || (PREVIEW && localStorage.getItem('at-hike-photos')) || 'null') || {}; } catch {}
  function note(text, photo) {
    const e = { day: day(), date: J.fmtDate(date()), mile: +mile().toFixed(1), text };
    if (photo) {
      e.photo = 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e4);
      photos[e.photo] = photo;
      const ids = Object.keys(photos);
      while (ids.length > 30) delete photos[ids.shift()];
      keep('at-hike-photos' + KEYX, JSON.stringify(photos));
    }
    S().journal.push(e);
    if (S().journal.length > 300) S().journal.splice(0, S().journal.findIndex((x) => !x.photo) + 1 || 1);
  }
  function snapshot(text, own) {
    const img = own || G.capture(); if (!(Gear.has(S(), 'camera') && !Gear.phoneOn(S()))) G.field.use(own ? 1.5 : 1);
    note(text || `${D.stateAt(mile())}, mile ${mile().toFixed(1)}`, img);
    G.toast('📷 Photo added to your journal', `mile ${mile().toFixed(1)}`, 3);
    G.save();
  }

  // a selfie anywhere, or beside a state line sign. again: the same shot once more; back: what follows (the walk goes on if there is nothing)
  function selfie(text, sign, back) {
    if (!Gear.canShoot(S())) return back ? back('No camera, or the battery is dead.') : G.toast(Gear.has(S(), 'phone') ? '📱 Your phone is dead' : 'No camera in your pack', 'no selfie today', 4);
    const was = G.walkingNow?.(), img = G.selfie(sign), say = text || `Selfie at mile ${mile().toFixed(1)}, ${STATES[D.stateAt(mile())]}`; if (!img) return done();
    ask('🤳 ' + (text ? esc(text) : 'Say cheese'), `<img class="shot" src="${img}" alt="Your selfie">`, [
      ['📓 Keep it in the journal', () => { snapshot(say, img); S().selfies = (S().selfies || 0) + 1; back ? back() : done(); }], ['⬇️ Save the picture', () => { const a = document.createElement('a'); a.href = img; a.download = `${you()} mile ${mile().toFixed(0)}.jpg`; document.body.append(a); a.click(); a.remove(); }], ['🗑️ No, not that one', () => (back ? back() : done())]
    ]); if (!back && !text) resume = !!was;
  }

  const spoonman = (w) => { G.setWalking(false); w.hold = true; meetSpoonman({ G, st: S(), ask, done, note }, w); };
  const dixie = (w) => { G.setWalking(false); w.hold = true; meetDixie({ G, st: S(), ask, done, note, selfie, you, esc }, w); };

  /* ---------- panels ---------- */
  let acts = {}, resume = false;
  function ask(title, html, choices) {                        // a stop on the trail
    resume = true; G.setWalking(false); G.setMode('event'); $('bottom').style.visibility = 'hidden';
    if (['menu', 'guide', 'statsBox', 'sheet'].some((id) => !$(id).classList.contains('hidden'))) G.toast(title, 'you have stopped; close this to see', 6);
    acts = {};
    $('event').innerHTML = `<h2>${title}</h2>${html}<div class="choices">${choices.map(([label, fn], i) => (acts[i] = fn, `<button data-a="${i}">${label}</button>`)).join('')}</div>`;
    $('event').classList.remove('hidden');
  }
  // a bed is paid for: choose when to get up, then go on (st.hour already holds the usual time, in case this is closed)
  const getUp = (st, next) => ask('⏰ When do you want to get up?', '<p>The bed is yours. Nobody is going to wake you.</p>', BED_TIMES.map(([label, h]) => [label, () => { st.hour = h; next(); }]));
  function done(msg) {
    $('event').classList.add('hidden'); $('bottom').style.visibility = '';
    G.setMode('hike'); if (resume) G.setWalking(true);
    if (msg) G.toast(msg[0], msg[1] || '', 6);
    G.save();
  }
  $('event').addEventListener('click', (ev) => { const b = ev.target.closest('button[data-a]'); if (b) acts[b.dataset.a](); });

  let sacts = {};
  function sheet(html) { sacts = {}; $('sheet').innerHTML = html; $('sheet').classList.remove('hidden'); $('sheet').scrollTop = 0; }
  const closeSheet = () => $('sheet').classList.add('hidden');
  $('sheet').addEventListener('click', (ev) => { const b = ev.target.closest('button[data-s]'); if (b && sacts[b.dataset.s]) sacts[b.dataset.s](); });

  /* ---------- new hike ---------- */
  let lockMode = null;
  function setup(begin, form = {}) {
    if ('lockMode' in form) lockMode = form.lockMode; if (lockMode) form = { ...form, mode: lockMode };
    const st = S(), name = form.name ?? suggest(st);
    Gear.ensure(st);
    const f = { route: 'nobo', sec: null, mpd: 16, days: 4, mode: st.mode || 'challenge', kind: st.type || 'hiker', cash: st.cash0 ?? 1500, ...form };
    const sec = f.mode === 'peaceful' ? null : f.sec, old = hikeOn('at'); if (sec && f.route === 'flip') f.route = 'nobo';
    sheet(`<h2>${lockMode === 'peaceful' ? 'Plan your peaceful walk' : sec ? 'Plan your section hike' : lockMode === 'challenge' ? 'Plan your real hike' : 'Plan your thru-hike'}</h2>
      <button class="swap" data-trails aria-label="Change trail">🧭 <b>Appalachian Trail</b> <span>Change trail ▾</span></button>
      <label class="opt"><span>Trail name</span><span><input id="su_name" maxlength="18" value="${esc(name)}" placeholder="Make one up" aria-label="Trail name" autocomplete="off" autocapitalize="words" spellcheck="false"></span></label>
      <p id="su_nameNo" class="warn" role="alert"></p>
      <p style="font-size:11.5px;opacity:.65;margin:-2px 0 6px">Your trail name and stats show on the public leaderboard (you can hide yourself from the menu).</p>
      <label class="opt"><span>Quick start hiker</span><select id="su_pre"><option value="">Choose a ready-made hiker (or build your own below)</option>${HIKER_PRESETS.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label>
      <p id="su_preNote" class="note hidden"></p>
      <div id="su_farrow"><label class="opt"><span>How far</span><select id="su_far"><option value="">Thru-hike: the whole trail</option><option value="sec"${sec ? ' selected' : ''}>Section hike: one stretch of it</option></select></label>
      ${sec ? `<button data-s="sec" class="secPick on"><b>🧩 ${esc(sec.n)}</b><small>${factsOf(sections.X(), sec, f.route, f.mpd)}</small><span>Tap to choose another section</span></button>` : ''}</div>
      ${sec && old ? `<p class="warn">Starting this replaces the hike you have saved here (${esc(old.name)}, mile ${old.mile.toFixed(1)}). To keep it, close the game now, or copy it first with 💾 Back up on the title page.</p>` : ''}
      <label class="opt"><span>Direction</span><select id="su_route">${Object.entries(sec ? { nobo: `Northbound: ${sec.f} to ${sec.t}`, sobo: `Southbound: ${sec.t} to ${sec.f}` } : J.ROUTES).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label>
      <label class="opt"><span>Start date</span><input id="su_date" type="date" value="${J.DEFAULT_START.nobo}"></label>
      <label class="opt"><span>Hiker type</span><select id="su_kind">${sec ? '<option value="hiker">Section hiker: at your own pace</option><option value="fkt">FKT runner: as fast as you can, against the clock</option>' : '<option value="hiker">Thru-hiker: the whole trail at your own pace</option><option value="fkt">FKT runner: Fastest Known Time, the whole trail as fast as you can</option>'}</select></label>
      <label class="opt"><span>Trail companion</span><select id="su_dog"><option value="none">None</option>${Object.entries(DOGS).map(([k, d]) => `<option value="${k}">${d.name}, ${/^[aeiou]/i.test(d.desc) ? 'an' : 'a'} ${d.desc.toLowerCase()}</option>`).join('')}</select></label>
      <label class="opt${lockMode ? ' hidden' : ''}"><span>Style of hike</span><select id="su_mode"><option value="peaceful">Peaceful: no eating, drinking, blisters or bears. Just walk.</option><option value="challenge">Challenge: food, water, feet, weather and wildlife all matter</option></select></label>
      <label class="opt" id="su_cashrow"><span>Spending money</span><select id="su_cash">${[0, 100, 250, 500, 750, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 7500, 10000, 15000, 20000, 25000, 30000, 40000, 50000].map((n) => `<option value="${n}">$${n.toLocaleString()}</option>`).join('')}</select></label>
      <label class="opt" id="su_mpdrow"><span>Calendar pace</span><select id="su_mpd">${[6, 8, 10, 12, 14, 16, 18, 20].map((n) => `<option value="${n}"${n === 16 ? ' selected' : ''}>${n} miles a day</option>`).join('')}</select></label>
      <p id="su_fkt" class="note hidden">The record for the whole trail, with a crew and pacers, is 40 days 18 hours 5 minutes (Tara Dower, 2024); the unsupported record is 54 days 7 hours 48 minutes (Heather “Anish” Anderson, 2015). You carry a small vest pack, meet your crew at road crossings, and sleep in short naps. The clock runs on your moving time plus every stop.</p>
      <button data-s="look" style="width:100%;margin-bottom:6px">👤 Your hiker: looks, clothes and tattoos</button>
      <p style="font-size:11.5px;opacity:.65;margin:-2px 0 6px">${st.ownHiker ? 'This hiker walks only this trail. You can change that in the hiker screen.' : 'Your hiker comes with you on all four trails: make it once, change it anywhere.'}</p>
      <button data-s="gear" style="width:100%">🎒 Choose your gear · ${Gear.totals(st).lb.toFixed(1)} lb · $${Math.round(Gear.totals(st).cost).toLocaleString()}</button>
      <p id="su_warn" class="warn"></p>
      <p>The season, daylight and weather follow your start date and calendar pace. Carry as much or as little as you like.</p>
      <div class="gobar"><button data-s="go" class="primary">🥾 Start hiking</button></div>`);
    const val = () => ({ route: $('su_route').value, start: $('su_date').value || J.DEFAULT_START[$('su_route').value], mpd: $('su_kind').value === 'fkt' ? 54 : +$('su_mpd').value, mode: lockMode || $('su_mode').value, dog: $('su_dog').value, kind: $('su_kind').value, cash: +$('su_cash').value, preset: $('su_pre').value, sec: (lockMode || $('su_mode').value) === 'peaceful' ? null : sec });
    const kindUi = () => { const k = $('su_kind').value === 'fkt'; $('su_fkt').classList.toggle('hidden', !k || !!sec); $('su_farrow').classList.toggle('hidden', (lockMode || $('su_mode').value) === 'peaceful'); $('su_mpdrow').classList.toggle('hidden', k); $('su_cashrow').classList.toggle('hidden', $('su_mode').value === 'peaceful' || k); };
    const check = () => { const v = val(); if (v.sec) { $('su_warn').textContent = secWarnings(sections.X(), v.sec, v.route, v.start, v.mpd).join(' '); return; } $('su_warn').textContent = J.warnings(v.route, v.start, v.mpd, TOTAL).join(' '); };
    $('su_route').onchange = () => { if (!sec) $('su_date').value = J.DEFAULT_START[$('su_route').value]; else if (val().sec) return setup(begin, { ...val(), name: $('su_name').value, days: f.days }); check(); };
    $('su_date').onchange = $('su_mpd').onchange = check;
    $('su_kind').onchange = $('su_mode').onchange = () => { kindUi(); check(); };
    $('su_dog').value = f.dog || 'none'; $('su_pre').value = f.preset || ''; { const pp = presetById(f.preset); if (pp) { $('su_preNote').textContent = pp.blurb; $('su_preNote').classList.remove('hidden'); } }
    $('su_pre').onchange = () => {
      const pp = presetById($('su_pre').value); if (!pp) return;
      track('preset', { id: pp.id });
      st.look = JSON.parse(JSON.stringify(pp.look)); st.look.pack ||= {}; st.look.tattoos ||= [];
      if (pp.gear) { Gear.preset(st, pp.gear); st.water = st.waterCap; }
      G.keepHiker?.(); G.ensurePlayer?.(); G.save?.();
      setup(begin, { ...val(), name: $('su_name').value, days: f.days, preset: pp.id, dog: pp.dog || 'none', kind: pp.kind || 'hiker', mode: lockMode || pp.mode || $('su_mode').value });
    };
    $('su_route').value = f.route; $('su_mpd').value = f.mpd >= 20 && f.kind === 'fkt' ? 16 : f.mpd; $('su_mode').value = f.mode; $('su_kind').value = f.kind; $('su_cash').value = f.cash; kindUi(); if (f.start) $('su_date').value = f.start;
    check();
    const pickSec = () => { const keep = { ...val(), name: $('su_name').value, days: f.days }; sections.open({ route: keep.route, mpd: keep.mpd, pick: (c, route) => setup(begin, { ...keep, sec: c, route, start: c.w ? `${J.DEFAULT_START.nobo.slice(0, 4)}-${c.w}` : keep.start }), back: () => setup(begin, keep) }); };
    sacts.sec = pickSec; $('su_far').onchange = () => { if ($('su_far').value) pickSec(); else setup(begin, { ...val(), sec: null, start: J.DEFAULT_START[$('su_route').value], name: $('su_name').value, days: f.days }); };
    if (form.askSec) { pickSec(); return; }
    sacts.gear = () => {
      const keep = { ...val(), name: $('su_name').value, days: f.days };
      if (!st.hiked) st.water = st.waterCap;
      st.mode = keep.mode; gearSheet(st, (html) => (sheet(html), sacts), { mode: keep.mode, days: keep.days, onDays: (d) => { keep.days = d; }, onClose: () => setup(begin, keep) });
    };
    sacts.look = () => { const keep = { ...val(), name: $('su_name').value, days: f.days }; closeSheet(); G.creator(() => setup(begin, keep)); };
    $('su_name').oninput = () => { $('su_nameNo').textContent = ''; };
    sacts.go = () => {
      const no = nameProblem($('su_name').value); if (no && !TEST_NAMES_OFF) { $('su_nameNo').textContent = no; $('su_name').scrollIntoView({ block: 'center' }); $('su_name').focus({ preventScroll: true }); return; }      // owner's rule: no hiker without a name of its own
      const v = val(), t = S();
      const { kind, cash, dog, preset, ...rest } = v;
      Object.assign(t, rest, { bedPack: 1, preset: preset || '', name: tidy($('su_name').value) || 'Tester', type: kind, cash: v.mode === 'peaceful' ? 0 : kind === 'fkt' ? 0 : cash, cash0: cash, fktStop: 0, leg: 1, back: false, retraced: 0, s: J.startMile(v.route, TOTAL) * MI });
      t.sec = null; if (v.sec) { startSection(t, v.sec, v.route); t.s = secMile(v.sec, v.route) * MI; }
      if (kind === 'fkt') { Gear.preset(t, 'fkt'); t.look = fktLook(t.look); t.fkt = { t0: 0 }; t.hikerSec = 0; t.fktStop = 0; t.food = 4; }
      Gear.ensure(t); Gear.charged(t); t.water = t.waterCap; if (kind !== 'fkt') t.food = f.days * 2;
      t.dog = dog && dog !== 'none' ? { kind: dog } : null; t.dogOut = false;
      G.shareName?.(); closeSheet();
      note(`${t.name}${kind === 'fkt' ? ', a fastest-known-time runner,' : ''} set out ${v.sec ? `on a section hike: ${v.sec.n}` : v.route === 'sobo' ? 'from Katahdin, heading south' : v.route === 'flip' ? 'north from Harpers Ferry' : 'north from Springer Mountain'}.`);
      begin();
    };
  }

  /* ---------- water and town ---------- */
  // small sources dry up in the dry part of the year, never two in a row. Whoever comes the other way leaves a note (owner's pick, 2026-12-31)
  const small = (e) => /^(stream|creek|swamp|spring|unmapped|brook)$/.test(e.src) && !e.big && (e.order || 0) <= 1, waterPts = points.filter((e) => e.kind === 'water');
  const low1 = (e) => { if (!e || !small(e)) return false; const d = date(), md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate(), v = Math.sin(Math.round(e.m * 100) * 127.1 + 31) * 43758.5453; return v - Math.floor(v) >= (md > 701 && md < 1105 ? 0.97 - 0.36 * Math.sin((Math.min(md, 1104) - 701) / 403 * Math.PI) : 1); };
  const isDry = (e) => !calm() && !(G.rain() > 0.5) && low1(e) && !low1(waterPts[waterPts.indexOf(e) - 1]), known = (m) => S().dryAt?.includes(m);
  const nextOf = (list, m) => (dir() > 0 ? list.find((x) => x[0] > m + 0.05) : [...list].reverse().find((x) => x[0] < m - 0.05));
  const townList = L.towns.map(([m, n, l]) => [SNAP[m] ?? m, n, l]);      // where you really meet the road, not the guidebook mile
  function ahead2() {
    const m = mile(), w = nextOf(S().dryAt?.length ? water.filter((x) => !known(x[0])) : water, m), t = nextOf(townList, m);
    return { water: w && { name: w[1], mi: Math.abs(w[0] - m) }, town: t && { name: t[1], mi: Math.abs(t[0] - m), level: t[2] } };
  }
  // water: you stop by yourself when there is room in the bottles; the 💧 button opens the same menu at any water, any time
  const TREAT = { squeeze: ['Filter', 'You squeeze it through the filter, clear and cold.'], drops: ['Treat', 'A few drops, a short wait, and it is good to drink.'], uv: ['Treat', 'A minute under the UV pen and it is good to drink.'], pump: ['Pump and filter', 'Pump, pump, pump. Clear and cold.'] };
  function atWater(e, asked, walking = true) {
    const st = S(), cap = U.cap(st), room = cap - st.water, peace = calm();
    if (isDry(e)) {
      if (!asked && st.water > cap * 0.85) return; if (!known(e.m)) (st.dryAt ||= []).push(e.m); if (st.dryAt.length > 12) st.dryAt.shift();
      if (!asked) return G.toast(`🏜️ ${e.name} is dry`, 'damp leaves and one disappointed frog', 6); const w = ahead2().water; ask('🏜️ ' + esc(e.name), `<p>Dry. Damp leaves, a few stones, and one disappointed frog.${w ? ` Next water in ${w.mi.toFixed(1)} mi.` : ''}</p>`, [['🥾 Walk on', () => done()]]); resume = walking; return;
    }
    if (!asked && st.water > cap * (st.type === 'fkt' ? 0.55 : 0.85) && !G.washDue(e)) return;
    const nx = peace ? null : waterPts.filter((q) => (q.s - st.s) * dir() > 90).sort((a, b) => (a.s - b.s) * dir())[0], tip = nx && isDry(nx) && Math.round(nx.m * 10) % 4 ? nx : null; if (tip && !known(tip.m)) (st.dryAt ||= []).push(tip.m);
    const n = ahead2().water, on = Gear.has(st, 'filter'), [verb, how] = (on && TREAT[st.gear.filter.v]) || ['', 'Cold and clear.'], ice = !peace && !!st.filterIce && on, risky = !peace && (Gear.lacks(st, 'filter') || ice), full = peace || room < 0.1;
    const sip = (litres, msg) => { G.passTime(0.05); st.parch = 0; done(U.fill(st, litres, !peace) ? ['Stomach bug', 'that water wanted treating; the next miles will be slow'] : msg); };
    const hump = (litres) => { G.passTime(0.05); let sick = U.camel(st, !peace); if (litres) sick = U.fill(st, litres, !peace) || sick; done(sick ? ['Stomach bug', 'that water wanted treating; the next miles will be slow'] : ['Ahh.', 'a full belly is good for the first 4 or 5 miles, before you touch your bottles']); };
    const wash = G.washRow(e), washRow = wash ? [[wash.label, () => { done(); G.wash(); }]] : [];
    const label = (t) => (verb ? `${verb} and ${t}` : t[0].toUpperCase() + t.slice(1));
    ask('💧 ' + esc(e.name), `<p>${peace ? 'Cold, clear water, right beside the trail.' : `You are carrying <b>${st.water.toFixed(1)} of ${cap} L</b>${full ? ': your bottles are full' : ''}${U.belly(st) > 0.05 ? `, and ${U.belly(st).toFixed(1)} L in you` : ''}.${n ? ` Next water in ${n.mi.toFixed(1)} mi.` : ''}`}</p>${risky && !full ? `<p class="bad">${ice ? 'Your filter froze. It may look fine, but do not trust it.' : 'You have nothing to treat it with, so it could upset your stomach.'}</p>` : ''}${tip ? `<p class="bad">📝 A note under a rock: “${esc(tip.name)}, ${Math.abs((tip.s - st.s) / MI).toFixed(1)} miles on, is DRY. Carry extra.”</p>` : ''}${e.src === 'unmapped' ? '<p><small>The public water data has a gap here, so this source is made up for the game.</small></p>' : ''}`, [
      ...(wash?.first ? washRow : []),
      ...(risky && !full && !Food.noFlame(st, G.rain()) ? [['🔥 Boil it first, then fill up (20 min, uses fuel)', () => { Food.burn(st, 12, temp()); G.passTime(0.35); st.parch = 0; U.fill(st, 99, false); done(['Boiled and safe', 'warm water that tastes of last night’s ramen']); }]] : []),
      ...(full ? [] : [[`💧 ${label('fill up')} (+${(room * 2.2).toFixed(1)} lb)`, () => sip(99, ['Bottles full', how])]]),
      ...(!full && room > 1.05 ? [[`${label('take one liter')}`, () => sip(1, ['One liter', how])]] : []),
      ...(peace ? [['🥤 Drink some here', () => { G.passTime(0.05); done(['Ahh.', 'cold water never tasted so good']); }]] : U.belly(st) < 0.9 ? [['🐪 Camel up (drink 1 L, carry nothing)', () => hump(0)], ...(room > 1.05 ? [['🐪 Camel up and take 1 liter', () => hump(1)]] : []), ...(full ? [] : [['🐪 Camel up and fill up', () => hump(99)]])] : []),
      ...(wash && !wash.first ? washRow : []),
      ['💦 Splash your face', () => { st.smell = Math.max(0, (st.smell || 0) - 4); done(['Refreshed', 'cold enough to make you gasp']); }],
      ['Walk on', () => done()]
    ]);
    if (asked) resume = walking;
  }
  // the water you are standing at, if any: a crossing or spring within a few steps, or a creek you walked up to off the trail
  // the road to a town, when you are standing near it
  const roadHere = () => { const s = S().s; for (const e of roadPts) if (Math.abs(e.s - s) < 15 && (e.s - s) * dir() > -4) return e; return null; };
  const townHere = () => points.find((e) => e.kind === 'town' && Math.abs(e.s - S().s) < 45) || null;
  const waterHere = (reach = 13, all) => { let b = null; for (const e of all ? [...points, ...(points.brooks || [])] : points) if (e.kind === 'water') { const g = Math.abs(e.s - S().s); if (g < reach && (!b || g < b.g)) b = { e, g }; } return b?.e.src === 'brook' ? { ...b.e, src: 'stream', name: b.e.name || 'Small creek' } : b?.e || null; };          // all: the little unnamed runs too
  function atTown(e, direct) {
    const st = S(), T = TOWNS[e.m];
    if (!T) return atTownBasic(e);
    if (st.type === 'fkt') return crewStop(e, T);
    const name = T.name || e.name, calmMode = calm();
    const usd = (n) => (calmMode ? 'free' : n > 0 ? '$' + Math.round(n) : 'donation');
    const pay = (n) => { if (calmMode || n <= 0) return true; if ((st.cash ?? 0) < n) return false; st.cash -= n; return true; };
    const fmtMin = (m) => (m < 90 ? `${Math.round(m)} min` : `${(m / 60).toFixed(1)} hours`);
    const shuttleFee = Math.round(PRICE.shuttleBase + T.to * PRICE.shuttlePerMi);
    const foodPrice = [18, 15, 12][e.level], cap = bagOf();
    let how = 'trail', ride0 = 0, lift = '', scn = null, lk = 'hub';
    const rush = NO_RUSH_TOWNS.includes(e.m);
    const look = (k, label) => scn?.focus?.(k, label);
    if (!direct) note(`Reached the road at ${T.cross}.`);

    /* getting to town */
    function crossing(msg) {
      if (e.m === 471 && fest.info()?.visit) return fest.menu(msg);
      const fits = T.how === 'trail';
      ask('🛣️ ' + esc(T.cross), `<p><b>${esc(name)}</b> is ${fits ? 'right on the trail' : `${T.to} mile${T.to === 1 ? '' : 's'} from here`} · ${LEVEL[e.level]}.</p>${msg ? `<p class="good">${msg}</p>` : ''}
        <p><small>${esc(T.groc.join(', '))}${T.outfit ? ' · outfitter: ' + esc(T.outfit[0]) : ''}${T.hostels.length ? ' · lodging: ' + esc(T.hostels.map((h) => h[0]).join(', ')) : ''}${T.janet ? ' · 🚐 Miss Janet’s house (trail angel, donations)' : ''}</small></p>`, [
        ...(fits ? [[`🚶 Walk into ${esc(name)}`, () => enter('trail')]] : [
          [`🚶 Road walk (${T.to} mi, about ${fmtMin(T.to / 3 * 60)} each way)`, () => enter('walk')],
          [`👍 Stick out a thumb (${T.to} mi)`, thumb],
          ...(T.shuttle ? [[`📞 Call a hostel shuttle (${usd(shuttleFee)} round trip)`, () => { if (!pay(shuttleFee)) return crossing('Not enough cash for the shuttle.'); enter('shuttle'); }]] : [])
        ]),
        ...fest.rows(e),
        ...yellowRow(),
        ['🥾 Stay on the trail', () => done()]
      ]);
    }
    /* yellow blazing: a ride up the trail. The miles you ride are not miles you hiked. */
    const ahead = () => points.filter((p) => p.kind === 'town' && inSec(st, p.s / MI) && p !== e && (p.s - st.s) * dir() > 3 * MI && (p.s - st.s) * dir() < 240 * MI).sort((a, b) => (a.s - b.s) * dir()).slice(0, 4);
    const aquaTo = () => { const nobo = dir() > 0, here = e.m; if (nobo && here >= SHENANDOAH[0] && here < SHENANDOAH[1] - 10) return points.find((p) => p.kind === 'town' && p.m === SHENANDOAH[1]); if (!nobo && here <= SHENANDOAH[1] && here > SHENANDOAH[0] + 10) return points.find((p) => p.kind === 'town' && p.m === SHENANDOAH[0]); return null; };
    const yellowRow = () => st.type === 'fkt' ? [] : [['🚗 Yellow blaze: ride up the trail', () => yellow()]];
    function yellow(msg) {
      const list = ahead(), aq = ((q) => (q && inSec(st, q.s / MI) ? q : null))(aquaTo()), rideCost = (mi) => Math.round(15 + mi * 0.45);
      ask('🚗 Yellow blazing', `<p>Skip ahead by car: a hitch, a shuttle or a friend with a pickup. Lots of hikers do it now and then. The miles you ride <b>do not count</b> as miles hiked, your trail stats will show them as yellow-blazed, and the purists will have opinions.</p>${(st.yellow || 0) > 0.5 ? `<p><small>Yellow-blazed so far: ${st.yellow.toFixed(1)} mi${st.aqua ? ` (${st.aqua.toFixed(0)} by canoe)` : ''}.</small></p>` : ''}${msg ? `<p class="good">${msg}</p>` : ''}`, [
        ...list.map((p) => { const mi = Math.abs(p.s - st.s) / MI, c = rideCost(mi); return [`${esc(TOWNS[p.m]?.name || p.name)} · ${mi.toFixed(0)} mi · ${usd(c)}`, () => ride(p, mi, c, 'car')]; }),
        ...(aq ? [[`🛶 Aqua blaze: canoe the Shenandoah to ${esc(TOWNS[aq.m]?.name || aq.name)} (3 days, ${usd(95)})`, () => ride(aq, Math.abs(aq.s - st.s) / MI, 95, 'aqua')]] : []),
        ['⬅️ Never mind', () => (scn ? hub() : crossing())]
      ]);
    }
    function ride(p, mi, cost, kind) {
      if (!pay(cost)) return yellow('Not enough cash for that ride.');
      const name2 = TOWNS[p.m]?.name || p.name;
      G.passTime(kind === 'aqua' ? 0 : 0.4 + mi / 38);
      if (kind === 'aqua') { st.day += 3; st.zeros = (st.zeros || 0) + 3; st.hour = 15; st.energy = 100; U.rest(st, 40); }
      st.past[key(p)] = 1;
      const got = G.yellowTo(p, kind);
      done([kind === 'aqua' ? '🛶 Aqua blazed' : '🚗 Yellow blazed', `${got.toFixed(0)} miles ${kind === 'aqua' ? 'down the river' : 'by road'} to ${name2}. They do not count as hiked.`]);
    }
    // you stand there yourself: realism.js
    function thumb() { G.real.hitch({ s: e.s, road: roads.depotOf(e)?.path, to: T.to, town: esc(name), calm: calmMode, ask, got: (m, line) => { ride0 = m; lift = line; enter('hitch'); }, quit: (msg) => crossing(msg) }); }
    function enter(h) {
      how = h;
      if (h === 'walk') { G.passTime(T.to / 3); if (!calmMode) { U.walk(st, T.to, 0, temp(), 0); st.hiked += T.to * MI * 0.0; st.energy = Math.max(0, st.energy - T.to * 3); } note(`Road-walked ${T.to} miles into ${name}.`); }
      else if (h === 'hitch') { G.passTime(0.1 + T.to / 40); note(`Hitched into ${name}${ride0 ? ` after ${Math.round(ride0)} minutes of waiting` : ''}.`); }
      else if (h === 'shuttle') { G.passTime(0.1 + T.to / 35); note(`A hostel shuttle took me into ${name}.`); }
      else G.passTime(0.1);
      scn = e.m === 471 ? town.live : roads.depotOf(e);
      const arrive = () => { G.townScene?.(scn); if (rush) G.noRush?.(scn); hub(h === 'hitch' ? lift || 'A kind driver gave you a lift.' : h === 'shuttle' ? 'The shuttle driver says to call when you are ready.' : ''); };
      if (h === 'walk' && scn?.path?.length > 1) {                // you really walk the road to the door
        $('event').classList.add('hidden'); G.toast('Road walk', `on ${esc(T.cross)} toward ${esc(name)}`, 5);
        G.townWalk(scn.path, arrive);
      } else arrive();
    }

    /* in town */
    const cashLine = () => (calmMode ? '' : ` · 💵 $${Math.round(st.cash ?? 0)}`);
    const stats = () => `<p>🥪 ${st.food.toFixed(1)} lb of ${cap} · 🎒 ${U.weight(st).toFixed(0)} lb · 🦶 ${Math.round(100 - st.blisters)}% · ⚡ ${Math.round(st.energy)}%${cashLine()}</p>`;
    function hub(msg) {
      look(lk); lk = 'hub'; G.noRushTalk?.(false);
      ask('🏘️ ' + esc(name), `<p>${esc(T.cross)} · ${LEVEL[e.level]}.</p>${stats()}${msg ? `<p class="good">${msg}</p>` : ''}`, [
        ['🛒 Grocery store', () => grocery()],
        [`🍔 Eat at a restaurant (${usd(PRICE.meal)})`, () => { if (!pay(PRICE.meal)) return hub('Not enough cash for a meal.'); lk = 'meal'; st.energy = 100; st.meals++; st.bonusKcal = (st.bonusKcal || 0) + 1400; G.passTime(1); G.eat('burger'); hub(T.treat === 'half-gallon' ? 'A burger, fries and a slice of pie.' : 'A burger, fries and most of a pie.'); }],
        [`🌭 Chili cheese dogs (${usd(9)})`, () => { if (!pay(9)) return hub('Not enough cash.'); lk = 'meal'; st.energy = Math.min(100, st.energy + 25); st.bonusKcal = (st.bonusKcal || 0) + 900; G.passTime(0.4); G.eat('chili'); hub((st.eatN?.chili || 0) > 1 ? 'More chili dogs. Your stomach makes a sound you have never heard before.' : 'Two chili cheese dogs with onions. Glorious. Possibly a mistake.'); }],
        [`🍽️ All-you-can-eat buffet (${usd(18)})`, () => { if (!pay(18)) return hub('Not enough cash.'); lk = 'meal'; st.energy = 100; st.meals++; st.bonusKcal = (st.bonusKcal || 0) + 3000; G.passTime(1.3); G.eat('buffet'); note(`Hit the all-you-can-eat buffet in ${name}. The staff looked worried.`); hub('Four plates of fried chicken, mac and cheese, greens, cornbread and a pudding you could not identify. The staff look worried.'); }],
        [toiletLabel(), () => { useToilet(); G.passTime(0.15); hub(st.soil ? 'Better. Now for those clothes: a hostel has laundry.' : TOILET[Math.floor(Math.random() * TOILET.length)]); }],
        ...(G.real.again(), G.real.townRows(e.m, hub)), ...G.field.town({ hub, pay, usd, name }),
        ['🛏️ Hostel or motel (shower and laundry included)', () => lodging()],
        ...(e.m === 275 ? [[`♨️ Soak in the mineral hot tub (${usd(20)})`, () => { if (!pay(20)) return hub('Not enough cash for the baths.'); G.passTime(1); U.rest(st, 14); st.smell = Math.min(st.smell || 0, 8); st.chill = 0; st.wet = 0; st.energy = Math.min(100, st.energy + 15); note('Soaked in the hot mineral water at Hot Springs, right beside the French Broad River.'); hub('An hour in a wooden tub by the river, up to your chin in hot mineral water. Three hundred miles come out of your legs.'); }]] : []),
        ...moments.town(e, T, { hub, pay, usd, name, cap }),
        ...(T.janet ? [['🚐 Visit Miss Janet’s (trail angel)', () => janets()]] : []),
        ...(T.outfit ? [[`🏬 ${esc(T.outfit[0])}`, () => outfitter()]] : []),
        ...(st.type === 'fkt' ? [] : [['⛺ Change your shelter', () => shelterShop(() => hub())]]),
        ['🍺 Grab a drink', () => bar()],
        ...(rush ? [['☕ No Rush is on the porch', () => noRush()]] : []),
        ['👕 Change clothes', () => G.creator(() => hub(), 'Clothes')],
        ...yellowRow(),
        ...(e.m === 471 && fest.info() ? [['🎪 Back to Trail Days', () => fest.open()]] : []),
        ['🥾 Back to the trail', () => (Math.max(st.pee || 0, st.poo || 0) >= 60 ? lastStop() : leaveTown())]
      ]);
    }
    // a real bathroom, before the long walk back to where there is none
    function lastStop() {
      ask('🚽 One thing first', `<p>You really need ${(st.poo || 0) >= (st.pee || 0) ? 'to go' : 'to pee'}, and there are no bathrooms where you are headed.</p>`, [
        ['🚽 Use the bathroom, then go', () => { useToilet(); G.passTime(0.15); leaveTown(); }], ['🥾 I will find a tree', () => leaveTown()], ['⬅️ Back', () => hub()]
      ]);
    }
    function grocery(msg) {
      look('grocery', T.groc[0]);
      const room = Math.min(cap - st.food, shelfLeft(e)), days = [2, 4, 6].filter((d) => d * 2 <= room + 0.01);
      ask('🛒 ' + esc(T.groc[0]), `<p>${esc(T.groc.join(' · '))}</p>${e.level < 2 ? `<p><small>The shelves here are thin: they can sell you ${shelfLeft(e)} lb${shelfLeft(e) < FOOD_CAP[e.level] ? ' more' : ''} of food today.</small></p>` : ''}${stats()}${msg ? `<p class="good">${msg}</p>` : ''}`, [
        ...days.map((d) => [`Buy ${d} days of food (${d * 2} lb, ${usd(d * foodPrice)})`, () => { if (!pay(d * foodPrice)) return grocery('Not enough cash for that much.'); st.food = Math.max(st.food, Math.min(cap, st.food + d * 2)); sold(e, d * 2); grocery(`${d} days of food in the bag.`); }]),
        ...(room < 1.9 ? [[cap - st.food < 1.9 ? 'Your food bag is full' : 'The shelves are empty until tomorrow', () => grocery()]] : []),
        ['🧺 Pick your own food', () => aisle()],
        ...(e.level > 0 || T.depot ? G.field.supplies({ again: grocery, pay, usd, shop: e.level > 1 }) : []),
        [`🩹 Moleskin and tape (${usd(PRICE.moleskin)})`, () => { if (!pay(PRICE.moleskin)) return grocery('Not enough cash.'); st.kits = Math.min(6, st.kits + 3); grocery('Three patches in the hip belt.'); }],
        ...(T.treat === 'half-gallon' ? [[`🍦 Half-gallon ice cream challenge (${usd(PRICE.ice * 3)})`, () => { if (!pay(PRICE.ice * 3)) return grocery('Not enough cash.'); st.bonusKcal = (st.bonusKcal || 0) + 4000; st.energy = Math.min(100, st.energy + 35); G.passTime(0.5); G.eat('icecream', 2); note('Finished the half-gallon ice cream challenge at Pine Grove Furnace.'); grocery('A half-gallon of ice cream, a wooden spoon and a long sit on the porch. Done.'); }]] : []),
        ...(T.depot ? [[`🍩 Big bag of powdered donuts (${usd(PRICE.ice)})`, () => { if (!pay(PRICE.ice)) return grocery('Not enough cash.'); st.bonusKcal = (st.bonusKcal || 0) + 1500; st.energy = Math.min(100, st.energy + 12); G.passTime(0.2); G.eat('donuts'); grocery('A big bag of powdered donuts, eaten on the Depot porch. Sugar on your beard, a grin on your face.'); }]] : []),
        ['📦 Hiker box (free)', () => hikerBox(() => grocery())],
        ['⬅️ Back', () => hub()]
      ]);
    }
    // one thing at a time: what you will actually be eating out there
    function aisle(msg) {
      look('grocery', T.groc[0]); Food.tidy(st); const room = Math.min(cap - st.food, shelfLeft(e));
      ask('🧺 What do you feel like?', `<p>🥪 ${st.food.toFixed(1)} lb of ${cap}${cashLine()}</p>${msg ? `<p class="good">${msg}</p>` : ''}${room < 0.12 ? '<p>There is no room for more.</p>' : ''}`, [
        ...Object.entries(Food.FOODS).filter(([, f]) => f.lb <= room).map(([k, f]) => [`${f.n}${st.pantry[k] ? ` (have ${st.pantry[k]})` : ''} · ${usd(f.cost)}, ${f.lb.toFixed(1)} lb`, () => { if (!pay(f.cost)) return aisle('Not enough cash.'); Food.buy(st, k); sold(e, f.lb); aisle(`${f.n.replace(/^\S+ /, '')}: in the bag.`); }]),
        ['⬅️ Back', () => grocery()]
      ]);
    }
    // the hiker box: free leftovers and strange gear that hikers leave behind. Restocked every few days, different in every town.
    const BOX = [
      ['🍫 A couple of candy bars', 0.2, (z) => { z.bonusKcal = (z.bonusKcal || 0) + 600; G.eat('candy', 2); return 'Two slightly melted candy bars. Perfect.'; }],
      ['🍜 Ramen packets', 0.4, () => 'Four ramen packets, one flavour missing.'],
      ['🥜 Half a jar of peanut butter', 0.8, () => 'Someone left half a jar of peanut butter. Pure gold.'],
      ['🥓 Jerky, unopened', 0.5, () => 'A big bag of jerky, sealed.'],
      ['🥣 Instant oatmeal', 0.4, () => 'A handful of oatmeal packets, maple and brown sugar.'],
      ['🍬 Gummy worms', 0.2, (z) => { z.energy = Math.min(100, z.energy + 5); return 'Gummy worms. A tiny, happy sugar rush.'; }],
      ['🧦 A pair of wool socks', 0, (z) => { U.rest(z, 12); return 'Clean wool socks, hardly worn. Your feet are grateful.'; }],
      ['🩹 Moleskin and blister pads', 0, (z) => { z.kits = Math.min(6, z.kits + 1); return 'A strip of moleskin and a few blister pads.'; }],
      ['🍵 Tea bags and hot chocolate', 0.1, (z) => { z.energy = Math.min(100, z.energy + 4); return 'Tea bags and hot chocolate. Cozy.'; }],
      ['🔥 A part-full fuel canister', 0, (z) => { z.fuel = Math.min(100, (z.fuel ?? 100) + 45); return 'A part-full fuel canister. Enough for a few dinners.'; }],
      ['🧴 Sunscreen and bug spray', 0, () => 'Sunscreen and half a can of bug spray.'],
      ['🧢 A trail-town ball cap', 0, () => 'A faded ball cap from some other town. It fits.'],
      ['📖 A battered paperback', 0, () => 'A paperback with a coffee ring on the cover. For the next rainy shelter.'],
      ['🩴 One flip-flop', 0, () => 'Exactly one flip-flop. Nobody knows where the other went.'],
      ['🦶 Foot powder', 0, (z) => { z.blisters = Math.max(0, z.blisters - 6); return 'Foot powder. The hot spots cool right off.'; }],
      ['🍝 Instant mashed potatoes', 0.5, () => 'Two pouches of instant mashed potatoes.']
    ];
    function hikerBox(back, msg) {
      look('hub');
      const b = (st.boxes = st.boxes || {}), id = `${e.m}`, wk = Math.floor((st.day || 1) / 3);
      if (!b[id] || b[id].wk !== wk) {                      // restock with a random handful
        let h = (e.m * 2654435761 + wk * 40503 + 7) >>> 0; const rnd = () => ((h = (h * 1664525 + 1013904223) >>> 0) / 4294967296);
        const idx = BOX.map((_, i) => i).sort(() => rnd() - 0.5).slice(0, 4 + Math.floor(rnd() * 3));
        b[id] = { wk, items: idx };
      }
      const left = b[id].items;
      ask('📦 Hiker box', `<p>A plastic bin by the door: free stuff left by other hikers. Take what you need, leave what you don't.</p>${stats()}${msg ? `<p class="good">${msg}</p>` : ''}${left.length ? '' : '<p><small>Picked clean. Check back in a few days.</small></p>'}`, [
        ...left.map((i) => [`Take: ${BOX[i][0]}`, () => {
          const [, lb, fx] = BOX[i];
          if (lb && st.food + lb > cap + 0.01) return hikerBox(back, 'Your food bag is too full to take that.');
          st.food = Math.max(st.food, Math.min(cap, st.food + lb)); b[id].items = left.filter((x) => x !== i); G.field.expose(0.004); G.save?.();
          hikerBox(back, fx(st));
        }]),
        ['⬅️ Back', () => back()]
      ]);
    }
    function lodging(msg) {
      look('lodging', T.hostels[0]?.[0]);
      ask('🛏️ Where to sleep', `<p>${T.hostels.length ? 'Real places hikers stay here. Check before a real hike: hostels change hands often.' : 'Nothing to rent here. You can camp behind the store.'}</p>${stats()}${msg ? `<p class="good">${msg}</p>` : ''}`, [
        ...T.hostels.map(([n, price]) => [`${esc(n)} · ${usd(price)}`, () => stay(n, price)]),
        ...(T.janet ? [['🚐 Miss Janet’s house · donation', () => janets()]] : []),
        ...(T.hostels.length ? [] : [['⛺ Camp by the road (free, a light rest)', () => howLong('Camp by the road', 0, (n, z) => { st.nights += n; st.energy = z ? 100 : Math.min(100, st.energy + 55); st.day += st.hour > 7 ? n : n - 1; st.hour = 7.2; daysOff(z); note(z ? `Camped by the road near ${name} and took ${z > 1 ? z + ' zeros' : 'a zero'}.` : `Camped by the road near ${name}.`); hub(z ? 'A day of doing nothing, for free. Your legs are back.' : 'A quiet night. Not much rest, but it was free.'); })]]),
        ['📦 Hiker box (free)', () => hikerBox(() => lodging())],
        ['⬅️ Back', () => hub()]
      ]);
    }
    // how many nights: more than one, or staying on in the morning, is a zero (zero.js)
    function howLong(what, price, go) {
      if (st.type === 'fkt') return go(1, 0);
      const today = morningHere(st), cost = (n) => (price ? ` · ${usd(price * n)}` : '');
      ask('🛏️ ' + esc(what), `<p>${today ? 'It is still morning. Stay here today and it is a zero: a whole day with no miles.' : 'Stay more than one night and the days between are zeros: no miles, feet up, laundry done.'}</p>${stats()}`, [
        ...[1, 2, 3].map((n) => { const z = today ? n : n - 1; return [`${z ? '🛋️' : '🌙'} ${z ? (z === 1 ? 'Zero day' : z === 2 ? 'Double zero' : 'Triple zero') + `: ${n} night${n > 1 ? 's' : ''}` : 'One night, hike tomorrow'}${cost(n)}`, () => go(n, z)]; }),
        ['⬅️ Back', () => lodging()]
      ]);
    }
    const daysOff = (z) => { if (z) { st.zeroDays = (st.zeroDays || 0) + z; st.spent = st.parch = st.chill = 0; U.rest(st, 45 * z); st.sick = st.tentWet = st.damp = st.hang = st.buzz = 0; st.fresh = 12 + 6 * Math.min(3, z); } relieved(st); };
    function stay(hostel, price) { howLong(hostel, price, (n, z) => bed(hostel, price, n, z)); }
    function bed(hostel, price, n, z) {
      if (!pay(price * n)) return lodging(n > 1 ? 'Not enough cash to stay that long.' : 'Not enough cash for a bed there.');
      st.nights += n; st.energy = 100; st.sick = 0; U.rest(st, 45); st.zeros += n; st.hour = 7.5; st.day += n; daysOff(z); st.wet = 0; st.smell = 0; st.tickOn = 0; G.field.stayed();
      note(`Stayed at ${hostel} in ${name}. Shower, laundry, a real bed.`); if (z) note(`${z > 1 ? z + ' zeros' : 'A zero'} in ${name}. No miles, no regrets.`);
      getUp(st, () => { relieved(st); hub(z ? `${z > 1 ? z + ' whole days' : 'A whole day'} off. You slept, did laundry and sat on a real chair. Your feet have forgiven you.` : 'Showered, laundry done, slept like a log. You feel almost human.'); });
    }
    const shelterShop = (back) => shelterMenu({ st, ask, usd, pay, stats, shop: !!T.outfit, calm: calmMode, note, save: () => G.save?.(), back });
    function outfitter(msg) {
      look('outfit', T.outfit?.[0]);
      const [shop, blurb] = T.outfit, s = [];
      const buy = (label, cost, fn, ok = true) => s.push([`${label} (${usd(cost)})`, () => { if (!ok) return outfitter('You already have that.'); if (!pay(cost)) return outfitter('Not enough cash.'); fn(); }]);
      buy('🩹 Moleskin and tape', 8, () => { st.kits = Math.min(6, st.kits + 3); outfitter('Three patches in the hip belt.'); });
      buy('🧦 Fresh wool socks', 22, () => { U.rest(st, 20); outfitter('Dry wool socks. Your feet cheer.'); });
      buy('👟 New trail runners', 140, () => { st.blisters = 0; st.shoeMi = 0; outfitter('Fresh shoes. The hot spots are gone.'); });
      buy('🥾 Trekking poles', 90, () => { st.gear.poles = { on: true, v: 'alu' }; outfitter('Poles tied to the pack.'); }, !Gear.has(st, 'poles'));
      buy('🧥 Rain jacket', 130, () => { st.gear.rain = { on: true, v: 'jacket' }; outfitter('A proper rain jacket.'); }, !Gear.has(st, 'rain'));
      s.push(...G.field.supplies({ again: outfitter, pay, usd, shop: true }));
      ask('🏬 ' + esc(shop), `<p>${esc(blurb)}.</p>${stats()}${msg ? `<p class="good">${msg}</p>` : ''}`, [
        ...s,
        ...(e.m === 31 ? [['🎒 Free pack shakedown', () => { packSheet('The staff pulls out the things you will never use. Change what you carry.'); }]] : []),
        ...(st.type === 'fkt' ? [] : [['⛺ Tents, tarps and hammocks', () => shelterShop(() => outfitter())]]),
        ['📦 Hiker box (free)', () => hikerBox(() => outfitter())],
        ['⬅️ Back', () => hub()]
      ]);
    }
    /* Miss Janet's (Erwin): the legendary trail angel. She hosts hikers at her house, feeds them, drives them around and runs it on
       donations and word of mouth. Everything here is the visit; nothing is required. In Peaceful Walk it is all free. */
    function donate(what, go) {
      if (calmMode) return go(0);
      const have = Math.round(st.cash ?? 0);
      ask('💵 A donation?', `<p>${esc(what)} Miss Janet takes whatever you can spare, and nothing at all if you cannot.</p><p>💵 $${have}</p>`, [
        ...[0, 5, 10, 20].filter((n) => n <= have).map((n) => [n ? `Leave $${n}` : 'Nothing today, just a big thank you', () => { st.cash = have - n; go(n); }]),
        ['⬅️ Never mind', () => janets()]
      ]);
    }
    function janets(msg) {
      look('janet', 'Miss Janet’s');
      const J = (st.janet = st.janet || { visits: 0, nights: 0, meals: 0 }), first = !J.visits, pet = st.dog && !st.dogOut ? petWords(st.dog.kind) : null;
      const nobo = dir() > 0;
      ask('🚐 Miss Janet’s', `${first ? `<p>A white van covered in stickers is parked out front, lights are strung along the porch and packs are leaning by the door. This is the house of Miss Janet Hensley, one of the best-known trail angels on the whole A.T. She has hosted hikers in Erwin, driven them up and down the mountain and set up trail magic for years, all on donations and word of mouth.</p>`
        : `<p>The van is out front, the porch lights are on and somebody has already put the kettle on. Miss Janet waves you in.</p>`}${stats()}${msg ? `<p class="good">${msg}</p>` : ''}`, [
        ['🪑 Sit on the porch and visit', () => {
          J.visits++; G.passTime(1); st.energy = Math.min(100, st.energy + 8); U.rest(st, 6);
          const lines = ['Hikers swap trail names and blister stories on the porch while Miss Janet moves between them with a pot of coffee.', 'Somebody on the steps is airing out wet socks. Somebody else is asleep in a rocker. Nobody minds.', 'You hear which shelters have mice, where the water is low and who is a day ahead of you. Miss Janet knows all of it.'];
          const tip = nobo ? 'Next up: the spruce on Unaka Mountain, then the open balds of the Roan Highlands. Save your legs for those views.' : 'Next up: Big Bald and its wide-open summit, then the long walk down to Hot Springs. Save your legs for the views.';
          note(`Sat on Miss Janet’s porch in Erwin. ${lines[(J.visits + e.m) % lines.length]}`);
          janets(`${lines[(J.visits + e.m) % lines.length]} ${tip}${pet ? ` ${pet.name} got a bowl of water and a lot of attention.` : ''}`);
        }],
        ['🍲 Share a home-cooked meal', () => donate('A big plate, and seconds whether you ask or not.', () => {
          J.meals++; J.visits++; st.energy = 100; st.meals++; st.bonusKcal = (st.bonusKcal || 0) + 1800; G.passTime(1.2); G.eat('homecooked');
          note('Ate a home-cooked meal at Miss Janet’s in Erwin.'); janets('A big home-cooked dinner at a crowded table, seconds pushed on you, and a stranger who was a hiker an hour ago is now a friend.');
        })],
        ['🛏️ Stay the night at her house', () => donate('A bed or a spot on the floor, a shower, laundry and a hot breakfast.', () => {
          G.field.plugIn(); J.nights++; J.visits++; st.nights++; st.energy = 100; st.sick = 0; U.rest(st, 50); st.zeros++; st.hour = 7.6; st.day++; st.wet = 0; st.bonusKcal = (st.bonusKcal || 0) + 1200;
          note('Stayed the night at Miss Janet’s house in Erwin. Shower, laundry, a real breakfast and a lot of laughing.');
          getUp(st, () => janets('You wake up clean, rested and fed, with a house full of hikers cooking breakfast around you. This is why people say the people are the trail.'));
        })],
        ...(st.type === 'fkt' ? [] : [['🛋️ Take a zero at her house', () => donate('A bed tonight, all of the next day off, and a place at the table.', () => {
          const n = morningHere(st) ? 1 : 2; G.field.plugIn(); J.nights += n; J.visits++; st.nights += n; st.energy = 100; st.sick = 0; st.zeros += n; st.day += n; st.hour = 7.6; daysOff(1); U.rest(st, 50); st.wet = 0; st.bonusKcal = (st.bonusKcal || 0) + 1200;
          note('Took a zero at Miss Janet’s house in Erwin. No miles, plenty of porch.');
          getUp(st, () => { relieved(st); janets('A whole day on the porch with your shoes off, and nobody asked how many miles you did.'); });
        })]]),
        ...(J.care === st.day ? [] : [['🎒 Take a trail care bag', () => {
          J.care = st.day; st.food = Math.max(st.food, Math.min(cap, st.food + 1.2)); st.energy = Math.min(100, st.energy + 4); G.save?.();
          janets(st.food >= cap - 0.01 ? 'She pushes a bag of snacks and fruit into your hands. Your food bag is as full as it goes.' : 'She pushes a bag of snacks and fruit into your hands, about a day and a half of extra food.');
        }]]),
        ['📦 Hiker box (free)', () => hikerBox(() => janets())],
        ['⬅️ Back to town', () => hub()]
      ]);
    }
    /* the bar (or the hostel porch): drinks, and what they do to you */
    function bar(msg) {
      look('meal', 'Tavern');
      const b = st.buzz || 0;
      ask('🍺 ' + (T.hostels.length ? 'Drinks in ' : 'The bar in ') + esc(name), `<p>${BAR_LINE[(Math.floor(st.day) + Math.round(e.m)) % BAR_LINE.length]}</p><p>You feel <b>${buzzWord(b)}</b>.${b >= 3.5 ? ' Back on the trail this will be… interesting.' : ''}</p>${stats()}${msg ? `<p class="good">${msg}</p>` : ''}`, [
        ...DRINKS.map(([id, label, n, price, line]) => [`${label} (${usd(price)})`, () => {
          if (!pay(price)) return bar('Not enough cash for that.');
          G.passTime(n ? 0.35 : 0.15);
          if (!n) { st.energy = Math.min(100, st.energy + 3); G.eat(id); return bar(line); }
          G.eat(id); st.buzz = (st.buzz || 0) + n; st.buzzPeak = Math.max(st.buzzPeak || 0, st.buzz); st.drinks = (st.drinks || 0) + n;
          if (st.buzz >= 7) return blackout();
          bar(`${line} You feel ${buzzWord(st.buzz)}.`);
        }]),
        ['⬅️ Back', () => hub()]
      ]);
    }
    function blackout() {
      const wake = ['in the hiker box', 'on the hostel porch, hugging your pack', 'in a hammock that is not yours', 'under the pool table', 'in the back of the shuttle van', 'wearing someone else’s rain jacket'];
      const where = wake[Math.floor(Math.random() * wake.length)], lost = calmMode ? 0 : Math.min(Math.round(st.cash || 0), 20 + Math.floor(Math.random() * 30));
      st.cash = Math.max(0, (st.cash || 0) - lost);
      const peak = st.buzz; st.buzz = 0; st.buzzPeak = 0; st.hang = Math.min(12, peak * 1.5);
      st.day++; st.hour = 9.5; st.nights++; if (!calmMode) st.energy = 55;
      note(`Too many drinks in ${name}. Woke up ${where}.`);
      hub(`The night goes blurry. You wake up ${where}${lost ? `, $${lost} lighter with a bar tab you do not remember` : ''}. Your head is pounding.`);
    }
    function noRush(msg) {
      look('lodging', T.hostels[0]?.[0]); G.noRushTalk?.(true);
      const first = !(st.noRush > 0), hello = first ? NO_RUSH_HELLO[0] : NO_RUSH_HELLO[1 + ((st.noRush || 0) % (NO_RUSH_HELLO.length - 1))];
      if (!noRush.seen) { noRush.seen = true; st.noRush = (st.noRush || 0) + 1; if (first) note(`Met No Rush at ${name}. Coffee, and a lot of talk about aliens.`); }
      ask('☕ No Rush', `${msg ? `<p class="good">${msg}</p>` : `<p>${hello}</p>`}<p><small>No Rush is a real A.T. legend: Jim Duncanson started the trail in 2017 and, years later, is still taking his time. His goal is to never finish.</small></p>`, [
        ['☕ Share a cup of coffee', () => { G.passTime(0.4); st.energy = Math.min(100, st.energy + 10); st.coffees = (st.coffees || 0) + 1; G.eat('coffee'); if (st.buzz > 0) st.buzz = Math.max(0, st.buzz - 0.5); noRush('He pours you a cup from a dented percolator. “Strong enough to see through time,” he says. It might be.'); }],
        ['👽 Ask about the aliens', () => { G.passTime(0.25); noRush(`“${NO_RUSH_TALK[Math.floor(Math.random() * NO_RUSH_TALK.length)]}”`); }],
        ['⛺ Read his tent', () => { const pick = [...TENT_SAYINGS].sort(() => Math.random() - 0.5).slice(0, 4); noRush(`His tent is covered in marker, every inch of it: <b>${pick.map(esc).join('</b> · <b>')}</b>. And a little drawing of a flying saucer.`); }],
        ...(Gear.canShoot(st) ? [['📷 Photo with No Rush', () => { snapshot(`${you()} and No Rush at ${name}`); noRush('He raises his coffee for the photo. “Make sure you get the tent in.”'); }]] : []),
        ['👋 See you down the trail', () => { G.noRushTalk?.(false); hub('“No rush,” he calls after you. “The trail will wait.”'); }]
      ]);
    }
    function leaveTown(walked) {
      G.townScene?.(null); G.noRush?.(null);
      if (how === 'walk' && !walked && scn?.path?.length > 1) {   // and walk back to the trail
        $('event').classList.add('hidden'); G.toast('Road walk', `back to the trail`, 5);
        return G.townWalk([...scn.path].reverse(), () => leaveTown(true));
      }
      if (how === 'walk') { G.passTime(T.to / 3); if (!calmMode) { U.walk(st, T.to, 0, temp(), 0); st.energy = Math.max(0, st.energy - T.to * 3); } }
      else if (how === 'hitch') G.passTime(0.2 + T.to / 40);
      else if (how === 'shuttle') G.passTime(0.15 + T.to / 35);
      U.fill(st, 99, false);
      done(['Back on the white blazes', how === 'trail' ? '' : `back at ${esc(T.cross)}`]);
    }
    if (direct) enter('trail'); else crossing();
  }
  // a quick pit stop for a fastest-known-time runner: the crew meets you at the road
  function crewStop(e, T) {
    const st = S(), name = T.name || e.name;
    ask('🚐 Crew at ' + esc(T.cross), `<p>Your crew is waiting by the van with food, water and dry socks. Every minute here counts on the clock.</p><p>🥪 ${st.food.toFixed(1)} lb · 💧 ${st.water.toFixed(1)} L · ⚡ ${Math.round(st.energy)}% · 🦶 ${Math.round(100 - st.blisters)}%</p>`, [
      ['🍝 Quick refuel (6 minutes)', () => { G.field.plugIn(); st.food = FOOD_CAP[2]; st.hunger = 0; U.fill(st, 99, false); st.energy = Math.min(100, st.energy + 18); st.fktStop = (st.fktStop || 0) + 0.1; note(`Crew stop at ${T.cross}: refuelled in six minutes.`); done(['Refuelled', 'six minutes at the van']); }],
      ['🧦 Refuel and change socks (12 minutes)', () => { G.field.plugIn(); st.food = FOOD_CAP[2]; st.hunger = 0; U.fill(st, 99, false); st.energy = Math.min(100, st.energy + 22); U.rest(st, 45); st.fktStop = (st.fktStop || 0) + 0.2; note(`Crew stop at ${T.cross}: new socks and a fast meal.`); done(['Fresh socks', 'twelve minutes']); }],
      ['🏃 Run through the aid station', () => { U.fill(st, 1, false); done(['Waved at the crew', 'no time lost']); }]
    ]);
  }

  // bathrooms in every town (a player's report, 2026-12-27: time passes over town meals, and there was nowhere to go). Most of what is still on its way comes along too
  const TOILET = ['A door that locks, running water and a real roll of paper. Luxury.', 'You wash your hands twice, because you can.', 'There is a mirror. You wish there were not.', 'It flushes. You had forgotten that they do that.'];
  function toiletLabel() { const s = S(), n = Math.max(s.pee || 0, s.poo || 0); return `🚽 Use the bathroom${n >= 88 ? ' (now!)' : n >= 60 ? ' (you should)' : ''}`; }
  function useToilet() { const s = S(); s.pee = s.poo = 0; s.gutP = (s.gutP || 0) * 0.3; s.gutB = (s.gutB || 0) * 0.3; s.privies = (s.privies || 0) + 1; }
  // Your food bag holds the same everywhere (a player's report, 2026-12-27: it seemed to shrink in small towns). What differs is how much a store has to sell in a day.
  function bagOf() { return Math.min(FOOD_CAP[2], U.foodCap(S())); }
  function shelfLeft(e) { const b = S().shelf, full = FOOD_CAP[e.level]; return b && b.m === e.m && b.day === S().day ? Math.max(0, full - b.lb) : full; }
  function sold(e, lb) { const st = S(); st.shelf = { m: e.m, day: st.day, lb: FOOD_CAP[e.level] - shelfLeft(e) + lb }; }
  function atTownBasic(e) {
    const st = S(), cap = bagOf();
    const redraw = (msg) => {
      ask('🏘️ ' + esc(e.name), `<p>Mile ${e.m} · ${LEVEL[e.level]} · off the trail, by shuttle or thumb.</p>
        <p>Food ${st.food.toFixed(1)} lb · pack ${U.weight(st).toFixed(0)} lb · feet ${Math.round(100 - st.blisters)}% · moleskin ${st.kits}</p>${msg ? `<p class="good">${msg}</p>` : ''}`, [
        ...[2, 4, 6].filter((d) => d * 2 <= Math.min(cap - st.food, shelfLeft(e)) + 0.01).map((d) => [`Buy ${d} days of food (${d * 2} lb)`, () => { st.food = Math.max(st.food, Math.min(cap, st.food + d * 2)); sold(e, d * 2); redraw(`Resupplied. ${e.level < 2 ? 'The shelves here are thin.' : ''}`); }]),
        ['🍔 Town meal', () => { st.energy = 100; st.meals++; st.bonusKcal = (st.bonusKcal || 0) + 1400; G.passTime(1); G.eat('burger'); redraw('A burger, fries and most of a pie.'); }],
        [toiletLabel(), () => { useToilet(); G.passTime(0.15); redraw(TOILET[Math.floor(Math.random() * TOILET.length)]); }],
        ['🩹 Buy moleskin', () => { st.kits = Math.min(6, st.kits + 3); redraw('Three patches in the hip belt.'); }],
        ['🛏️ Stay the night (zero the legs)', () => {
          G.field.plugIn(); st.nights++; st.energy = 100; st.sick = 0; U.rest(st, 45); st.zeros++; st.hour = 7.5; st.day++; st.wet = 0;
          note(`Stayed in ${e.name}. Shower, laundry, a real bed.`); getUp(st, () => redraw('Clean socks. You feel almost human.'));
        }],
        ...(st.type === 'fkt' ? [] : [['🛋️ Take a zero day (two nights, a whole day off)', () => {
          G.field.plugIn(); st.nights += 2; st.energy = 100; st.sick = 0; U.rest(st, 90); st.zeros += 2; st.zeroDays = (st.zeroDays || 0) + 1; st.hour = 7.5; st.day += 2; st.wet = 0; st.spent = st.parch = st.chill = 0;
          note(`Took a zero in ${e.name}. No miles, no regrets.`); getUp(st, () => { relieved(st); redraw('A whole day off. Your feet have forgiven you.'); });
        }]]),
        ['🥾 Back to the trail', () => { U.fill(st); done(['Back on the white blazes']); }]
      ]);
    };
    note(`Came into town: ${e.name}.`);
    redraw();
  }

  /* ---------- encounters ---------- */
  function atHiker(e) {
    const st = S(), h = C.HIKERS[Math.floor(e.pick * C.HIKERS.length)], met = st.met[h.id] || 0;
    let line = C.hikerLine(h, { you: you(), met, done: prog(), blisters: st.blisters, water: st.water, rain: G.rain(), season: J.seasonName(season()) });
    if ((st.yellow || 0) > 1 && Math.random() < 0.35) line = PURIST[Math.floor(Math.random() * PURIST.length)].replace(/^“|”$/g, '');
    st.met[h.id] = met + 1;
    if (!met) note(`Met ${h.name}, ${h.about}.`);
    ask(`🥾 ${h.name}`, `<p><i>“${esc(line)}”</i></p>`, [
      ...(Gear.canShoot(st) ? [['📷 Photo together', () => { snapshot(`${you()} and ${h.name}`); done(); }]] : []),
      ['Share a snack', () => { U.eat(st, 0.2, 8); done([`${h.name} grins`, 'good company helps']); }],
      ...(met && moments.canJoin(h) ? [[`🤝 Hike together for a while`, () => { moments.join(h); const o = objs.get(e); if (o) o.gone = 1; done([`${h.name} falls in beside you`, 'tap them, or open your pack 🎒, when you want to part ways']); }]] : []),
      ...(canSwap(st) ? [['⛺ Trade shelters', () => swapWith(e, h)]] : []),
      ['See you up the trail', () => { leave(e); done(); }]
    ]);
  }
  function swapWith(e, h) {                                    // one for one, like at the shelters (swap.js)
    const st = S(), q = traders(st, `${e.id}|${Math.floor(st.day)}`, 1, h.name)[0], bye = ['See you up the trail', () => { leave(e); done(); }];
    if (!q) return ask(`🥾 ${h.name}`, '<p>“Ha, we carry the same thing. Good taste.”</p>', [bye]);
    ask(`🤝 ${h.name}`, `<p>${h.name} has <b>${Gear.aShelter(q.v)}</b>. <i>“${quote(q)}”</i></p><p>A trade is one for one, no money.</p>`, [
      ...deals(st, q).map((d) => [d.label, () => { const r = trade(st, q, d.give); if (r) { note(r.note); G.save(); } leave(e); done([`${Gear.shelterName(q.v)} in your pack`, `${h.name} walks off with your ${Gear.shelterWord(d.give)}`]); }]),
      ['No, I will keep mine', () => { leave(e); done(); }]
    ]);
  }
  /* ---------- crossing into another state ---------- */
  function atLine(e, msg) {
    const st = S(), d = dir(), l = e.line, to = d > 0 ? l.b : l.a, from = d > 0 ? l.a : l.b, n = (st.states ||= []); if (!n.includes(from)) n.push(from); const first = !n.includes(to); if (first) n.push(to);
    if (st.type === 'fkt') return done([`🎉 ${STATES[to]}`, 'no time to stop']);
    const o = objs.get(e)?.g[0]?.o, sign = o && { x: o.position.x, z: o.position.z, yaw: o.rotation.y }, what = `${you()} at the ${STATES[from]} / ${STATES[to]} line`;
    if (first) note(`Walked into ${STATES[to]}. ${n.length} of 14 states.`);
    ask(`🎉 Welcome to ${STATES[to]}!`, `<p>${d > 0 ? esc(l.about) : l.bridge ? 'The line is out here on the bridge, with the river underneath.' : 'A line on the map, and one more state behind you on the way south.'}</p><p><b>${n.length} of 14 states.</b> Goodbye, ${STATES[from]}.</p>${msg ? `<p class="good">${msg}</p>` : ''}`, [
      ...(Gear.canShoot(st) ? [[l.bridge ? '🤳 Selfie on the line' : '🤳 Selfie with the sign', () => selfie(what, sign, (m) => atLine(e, m || 'That one goes on the wall at home.'))], ['📷 Photo of the view', () => { snapshot(`The ${STATES[from]} / ${STATES[to]} line`); atLine(e, 'Click.'); }]] : []),
      ...(st.lineDance === e.id ? [] : [['🕺 One foot in each state', () => { st.lineDance = e.id; G.passTime(0.05); st.energy = Math.min(100, st.energy + 4); atLine(e, `You hop back and forth. ${STATES[to]}. ${STATES[from]}. ${STATES[to]}. A day hiker backs away slowly.`); }]]),
      ['🥾 Walk on', () => done([STATES[to], `${n.length} of 14 states`])]
    ]);
  }
  function atMagic(e) { meetMagic(magicOf(e), { st: S(), ask, done, note, you, bag: bagOf, pass: (h) => G.passTime(h), charge: () => G.field.plugIn() }); }
  function atFork(e) {
    const st = S(), leftRight = e.pick < 0.5, se = season();
    const poor = G.night() > 0.5 || G.fog() > 0.5 || G.rain() > 0.4 || st.energy < 35 || se.snow > 0.5;
    const white = poor ? 'a pale patch that could be paint or lichen' : 'a white paint rectangle', blue = poor ? 'a dim mark, hard to tell the colour' : 'a blue paint rectangle';
    const wrong = () => {
      const extra = 0.3 + e.pick * 0.9;
      U.walk(st, extra, 0, temp(), st.wet); st.hiked += extra * MI; st.hikerSec += extra / 2 * 3600; st.energy = Math.max(0, st.energy - extra * 5); G.passTime(extra / 2);
      note(`Took a wrong turn and walked ${extra.toFixed(1)} extra miles.`);
      done(['Wrong turn', `the blazes stopped. ${extra.toFixed(1)} extra miles back to the junction`]);
    };
    ask('🔀 A junction', `<p>${poor ? 'It is hard to see. ' : ''}On the left tree: ${leftRight ? white : blue}. On the right tree: ${leftRight ? blue : white}.</p><p><small>The A.T. is marked in white. Blue blazes lead to side trails.</small></p>`, [
      ['⬅️ Go left', () => (leftRight ? done(['Still on the A.T.']) : wrong())],
      ['➡️ Go right', () => (leftRight ? wrong() : done(['Still on the A.T.']))],
      ...(Gear.canMap(st) ? [['🗺️ Check the map (10 minutes)', () => { G.passTime(1 / 6); done(['Map out, bearings checked', 'you take the right branch']); }]] : [])
    ]);
  }
  function leave(e) { const o = objs.get(e); if (o) o.leaving = 0.001; }
  function atBear(e) {
    const st = S();
    const go = (msg, entry) => { leave(e); note(entry || 'A black bear on the trail.'); done(msg); };
    ask('🐻 Black bear', '<p>About forty feet ahead, nosing through the leaves. It has noticed you.</p>', [
      ['👏 Stand tall and make noise', () => go(['The bear ambles off', 'exactly right'], 'Met a black bear. Made myself big and loud, and it left.')],
      ['↩️ Back away slowly and wait', () => { G.passTime(0.25); go(['You give it room', 'a quarter hour later the trail is clear']); }],
      ['👀 Watch it from right here', () => { G.passTime(0.2); st.energy = Math.min(100, st.energy + 4); go(['It turns over a log and licks up the ants', 'then wanders off. Best ten minutes of the day'], 'Watched a black bear hunt for ants from a good way off. It never minded me.'); }],
      ...(Gear.canShoot(st) ? [['📷 Step closer for a photo', () => {
        snapshot('A black bear, too close');
        if (e.pick < 0.45) { const lost = Math.min(st.food, 2); st.food -= lost; st.energy = Math.max(0, st.energy - 20); go(['Bluff charge!', `you drop your food bag: ${lost.toFixed(1)} lb gone`], 'Got too close to a bear. It charged and kept my dinner.'); }
        else go(['You got the shot', 'and got lucky'], 'Photographed a black bear. Closer than I should have.');
      }]] : []),
      // things nobody should do
      ['🤚 Walk up and pet it', () => { dare(); if (e.pick > 0.86) return go(['It huffs, swats the ground and leaves', 'your hand was a foot away. Never again'], 'Tried to pet a bear. It let me off with a warning.'); go(['It is not a dog', 'one swipe and you are on the ground'], 'Tried to pet a black bear. It swatted me.'); G.hurt('bear'); }],
      ...(st.food > 0.3 ? [['🥪 Offer it a snack', () => { dare(); const lost = st.food; st.food = 0; if (e.pick < 0.4) { go(['It wants the hand too', 'and then the whole food bag'], 'Fed a bear by hand. It took the food bag and a piece of me.'); return G.hurt('bear'); } st.energy = Math.max(0, st.energy - 15); go(['It likes it. It wants the rest', `it takes the whole bag: ${lost.toFixed(1)} lb gone`], 'Gave a bear a snack and it took all my food. A fed bear is a dead bear, the ranger says. I feel awful.'); }]] : []),
      ...(Gear.canShoot(st) ? [['🤳 Selfie, arm around it', () => { dare(); snapshot('The last photo before the hospital'); if (e.pick < 0.8) { go(['Say cheese', 'it did not like the flash'], 'Took a selfie with a bear. The photo is great. The arm is not.'); return G.hurt('bear'); } go(['Got the selfie', 'the bear looks as shocked as you do'], 'Took a selfie with a bear and lived. Do not try this.'); }]] : []),
      ['🏃 Run', () => { st.energy = Math.max(0, st.energy - 30); st.blisters = Math.min(100, st.blisters + 10); go(['Never run from a bear', 'it chased a few steps. Your legs and feet paid'], 'Ran from a bear. Do not do that again.'); }]
    ]);
  }
  const dare = () => { S().dares = (S().dares || 0) + 1; };             // bad ideas, counted in the stats
  function atMoose(e) {
    const st = S();
    const go = (msg, entry) => { leave(e); note(entry || 'A moose standing in the trail, big as a truck.'); done(msg); };
    ask('🫎 Moose', '<p>A moose is standing square in the trail, ears up.</p>', [
      ['🌲 Loop wide around through the trees', () => { st.hiked += 0.2 * MI; st.energy = Math.max(0, st.energy - 5); G.passTime(0.2); go(['Given plenty of room']); }],
      ['🤚 Pat it on the nose', () => { dare(); if (e.pick > 0.88) return go(['It snorts all over you', 'and strolls off. You are very lucky'], 'Patted a moose on the nose. It sneezed on me.'); go(['Ears back, head down', 'half a ton of moose comes straight at you'], 'Patted a moose. It ran me over.'); G.hurt('moose'); }],
      ['⏳ Wait for it to move', () => { G.passTime(0.5); go(['It wanders off', 'half an hour well spent']); }],
      ...(Gear.canShoot(st) ? [['📷 Walk up for a photo', () => {
        snapshot('Moose!');
        if (e.pick < 0.5) { st.energy = Math.max(0, st.energy - 30); G.passTime(0.3); go(['It charges!', 'you dive behind a spruce'], 'A moose charged me. I hid behind a tree.'); }
        else go(['It only stares', 'that could have gone badly']);
      }]] : [])
    ]);
  }
  // Miss Janet's van (janetvan.js): one possible stop at every crossing; it is one only where the van really stands
  const vanPts = roadOnly.map((r) => ({ kind: 'van', m: r.m, s: r.s, name: r.name, road: r })), all = [...points, ...vanPts], stopsAt = () => all;
  const usdV = (n) => (calm() ? 'free' : `$${Math.round(n)}`);
  const vanStop = (e) => { const v = roads.vanOf(e.road); if (!v) return done();
    // the hiker steps up to the open window, where Dexter has his head out; the way back to the trail is not counted as miles
    const at = (a, b) => [v.x + v.ux * a + v.ox * b, v.z + v.uz * a + v.oz * b], [sx, sz] = at(2.15, 1.8), [wx, wz] = at(1.1, 1), [ex, ez] = at(0.75, 3.9), y = v.g.position.y, V3 = (x, h, z) => new THREE.Vector3(x, y + h, z);
    G.townScene?.({ stand: { x: sx, z: sz, y: groundH(sx, sz), yaw: Math.atan2(wx - sx, wz - sz) }, view: { eye3: V3(ex, 1.8, ez), at3: V3(wx, 1.12, wz), eye1: V3(sx, 1.62, sz), at1: V3(wx, 1.6, wz) } });
    atVan({ petDexter: () => v.folk.pet(), leave: () => G.townScene?.(null),  G, S, ask, done, note, selfie, calm, dir, bag: () => bagOf(), esc, usd: usdV }, e, { x: v.x + v.ux * 1.0 + v.ox * 1.25, z: v.z + v.uz * 1.0 + v.oz * 1.25, yaw: Math.atan2(v.ox, v.oz), gap: 0.85, side: 0.5, flip: v.uz * v.ox - v.ux * v.oz < 0 }); };
  const HANDLE = { van: vanStop, water: atWater, town: atTown, hiker: atHiker, magic: atMagic, fork: atFork, bear: atBear, moose: atMoose, piece: (e) => (e.line ? atLine(e) : moments.has(e.id) ? moments.handle(e) : atPiece(e, { S, calm, ask, done, note, G, season, MI })), snake: (e) => moments.encounter(e), forage: (e) => moments.encounter(e), crew: (e) => moments.encounter(e) };

  // the first thing within `move` metres of walking: how far to go before stopping for it
  function next(move) {
    const s = S().s, d = dir();
    let best = null;
    for (const e of stopsAt()) {
      if ((e.kind === 'van' && !roads.vanOf(e.road)) || (calm() && SKIP_CALM.has(e.kind)) || (Math.abs(e.s - s) < move + 60 && moments.offSeason(e))) continue;
      const ahead = (e.s - s) * d, stop = STANDOFF[e.kind] || 0;
      if (ahead > move + 20 || ahead <= stop - 6 || (stop === 0 && ahead <= 1e-6)) continue;
      if (stop && S().past[key(e)]) continue;
      const go = Math.max(0, ahead - stop);
      if (go <= move && (!best || go < best.go)) best = { go, e };
    }
    return best;
  }
  const moments = makeMoments({ G, S, ask, done, note, calm, MI, date, esc, snapshot, selfie: (text) => selfie(text), sheet, setSacts: (o) => { sacts = o; }, closeSheet, dir, HIKERS: C.HIKERS, points, prog, total: TOTAL, leave, fade: (e) => { const o = objs.get(e); if (o) o.gone = 1; }, crossings: () => [...roadPts] });
  points.brooks = brooks.map(([m, name, src, c]) => ({ kind: 'water', m, name, src, s: m * MI, ...mapped(c) }));      // little unnamed runs: drawn, but no stop
  const roads = makeRoads({ scene, D, groundH, world: G.world, getS: () => S().s, getDir: () => dir(), crossText: (e) => (TOWNS[e.m]?.cross || e.name).replace(/\s*·.*/, ''), hasDepot: (e) => (TOWNS[e.m] ? (TOWNS[e.m].depot ? 'depot' : (TOWNS[e.m].name || e.name)) : null), vanAt: (e) => e.kind === 'road' && vanHere(roadOnly, S(), G.pairCode?.() || '', e), you: () => G.where?.() });
  const roadPts = [...points.filter((e) => e.kind === 'town' && e.m !== 471), ...roadOnly].sort((a, b) => a.s - b.s);
  const townD = points.find((e) => e.kind === 'town' && e.m === 471);
  fest = makeFestival({ G, S, ask, done, note, calm, MI, dateRaw, esc, snapshot, hikers: C.HIKERS, tag: (back) => moments.tagRow(back), shops: () => atTown(townD, true) });
  const tapTown = (ray) => roads.hit(ray), openTown = (e) => { delete S().past[key(e)]; G.setWalking(false); HANDLE.town(e); };
  function fire(e) { if (STANDOFF[e.kind]) S().past[key(e)] = 1; HANDLE[e.kind](e); }

  /* ---------- things standing beside the trail ---------- */
  const objs = new Map(), P = {}, Q = {};
  function build(e) {
    const g = [], a = D.pathPos(Math.max(0, e.s - 3), P), b = D.pathPos(Math.min(D.TOTAL_M, e.s + 3), Q);
    const len = Math.hypot(b.x - a.x, b.z - a.z) || 1, d = dir(), fx = (b.x - a.x) / len * d, fz = (b.z - a.z) / len * d, p = D.pathPos(e.s, {});
    const put = (o, side, along = 0, turn = 0) => {
      const x = p.x - fz * side + fx * along, z = p.z + fx * side + fz * along;
      o.position.set(x, groundH(x, z), z); o.rotation.y = Math.atan2(-fx, -fz) + turn; scene.add(o); g.push({ o, x, z, rx: -fz, rz: fx, fx, fz });
    };
    if (e.kind === 'hiker') { const h = C.HIKERS[Math.floor(e.pick * C.HIKERS.length)], p = hiker(h.id); p.group.userData.person = p; put(p.group, 0.75, 0, 0.25); }
    if (e.line) put(stateSign(e.line, dir()), 1.55, 0, -0.12);
    if (e.kind === 'magic') { const k = magicOf(e); put(cooler(), 1.3, 0, -0.35); if (k !== 'cooler') { put(stall(k), 1.9, k === 'soak' ? 1.5 : 1.35, 0); const w = hiker(40 + ['grill', 'soak', 'cookies', 'camper', 'fruit'].indexOf(k)); w.group.userData.person = w; put(w.group, 2.75, 1.2, 0); } }
    if (e.kind === 'fork') { const l = e.pick < 0.5; put(post(l ? 0xf4f2ea : 0x2b63c4), -1.05); put(post(l ? 0x2b63c4 : 0xf4f2ea), 1.05); }
    if (e.kind === 'bear') put(bear(), 0.3, 0, 0.55);
    if (e.kind === 'moose') put(moose(), 0.2, 0, 1.25);
    if (e.kind === 'snake') { const sn = snake(); sn.userData.snake.groundH = G.drawnH; put(sn, -1.15, 0, -0.4); G.rattle(true); }
    if (e.kind === 'forage') { put(patch(e.food), 1.55, 0); put(patch(e.food), 2.6, 1.1, 1); }
    if (e.kind === 'crew') { put(blowdown(), 0.4, 0); for (const [id, al, t] of [[8, 1.25, 0], [9, -1.25, Math.PI]]) { const p = hiker(id); p.group.userData.person = p; put(p.group, -0.5, al, t); } }
    return { g, leaving: 0 };
  }
  const drop = (o) => o.g.forEach((x) => scene.remove(x.o));
  let tickN = 0;
  function tick(t, dt) {
    const s = S().s, d = dir();
    roads.tick(dt, roadPts);
    fest.tick();
    if (!(tickN = (tickN + 1) % 8)) for (const e of [...roadPts, townD]) { const k = key(e); if (S().past[k] && Math.abs(e.s - s) > 26) delete S().past[k]; }   // walk away and come back (or turn round) and the road stops you again
    for (const e of points) {
      const ahead = (e.s - s) * d; if ((ahead >= 90 || ahead <= -25) && !objs.has(e)) continue;      // far off: by far the most
      if (!STANDOFF[e.kind] || e.kind === 'town' || (e.kind === 'piece' && (!e.line || e.line.bridge)) || (calm() && e.kind === 'fork')) continue;
      let o = objs.get(e);
      const want = ahead < 90 && ahead > -25 && (o || !moments.offSeason(e)) && !o?.gone && (!o || o.leaving < (o.g[0]?.o.userData.person ? 25 : 6));
      if (o && !want) { drop(o); objs.delete(e); continue; }
      if (!o && want && !S().past[key(e)]) { o = build(e); objs.set(e, o); }
      if (!o) continue;
      if (calm() && SKIP_CALM.has(e.kind) && !o.leaving) {       // Peaceful Walk: big animals are about but never stop you; tap one to meet it, or walk on and it moves off
        if (ahead < 26 && !o.told) { o.told = 1; G.toast({ bear: '🐻 Black bear ahead', moose: '🫎 Moose ahead', snake: '🐍 Rattlesnake by the trail' }[e.kind], 'it will move off if you keep walking · tap it to stop', 5); }
        if (ahead < { bear: 11, moose: 13, snake: 2.4 }[e.kind]) { o.leaving = 0.001; S().past[key(e)] = 1; }
      }
      for (const { o: m, rx, rz, fx, fz } of o.g) {
        if (o.leaving && m.userData.person) {                    // a friend heads on up the trail
          const v = 1.35 * (G.pace?.() || 1); m.position.x += fx * dt * v; m.position.z += fz * dt * v; m.position.y = groundH(m.position.x, m.position.z);
          m.rotation.y = Math.atan2(fx, fz); m.userData.person.update(dt, { speed: v, load: 0.3 }); continue;
        }
        if (o.leaving) {                                        // the animal walks off into the woods
          const lv = m.userData.snake ? 1.1 : 3.2; m.position.x += rx * dt * lv; m.position.z += rz * dt * lv; m.position.y = groundH(m.position.x, m.position.z);
          m.rotation.y = Math.atan2(rx, rz);
        }
        if (m.userData.beast) m.userData.beast.update(dt, { speed: o.leaving ? 3.2 : 0, graze: !o.leaving && Math.sin(t * 0.33 + e.s) > 0.1 ? 0.9 : 0, alert: 0.5, lookY: Math.sin(t * 0.5) * 0.7 }, Math.abs(e.s - s));
        if (m.userData.snake) m.userData.snake.update(dt, { speed: o.leaving ? 1.1 : 0, pose: 'lie', call: !o.leaving && Math.abs(e.s - s) < 12 ? 1 : 0.15, lookY: Math.sin(t * 0.8) * 0.3 }, Math.abs(e.s - s));
        if (m.userData.person) m.userData.person.update(dt, { speed: 0, talk: Math.abs(e.s - s) < 8 && !!S().met });
      }
      if (o.leaving) o.leaving += dt;
    }
  }
  // a tap on an animal: how close it came to one (screen metres are worked out by `near`), then its menu
  function tapWild(near) {
    for (const e of vanPts) { if (Math.abs(e.s - S().s) > 60) continue; const v = roads.vanOf(e.road); if (v && near(v.g.position, 1.2, 40)) { G.setWalking(false); S().past[key(e)] = 1; vanStop(e); return true; } }
    for (const [e, o] of objs) if (SKIP_CALM.has(e.kind) && e.kind !== 'fork' && !o.leaving && o.g[0] && near(o.g[0].o.position, { bear: 0.6, moose: 1.1, snake: 0.1 }[e.kind], 32)) { G.setWalking(false); S().past[key(e)] = 1; HANDLE[e.kind](e); return true; }
    return false;
  }
  const meet = (kind, K, gone) => meetWild(kind, K, S(), { ask, done, note, dare, gone, hurt: G.hurt, shoot: () => Gear.canShoot(S()), snapshot, passTime: G.passTime, hard: () => !calm() });
  const reset = () => { for (const o of objs.values()) drop(o); objs.clear(); roads.reset(); $('event').classList.add('hidden'); if ($('title').classList.contains('hidden')) closeSheet(); };      // (not the plan page of a new hike: the land under it changes while you fill it in)
  // after an about-face the people and animals beside the trail are set out again facing the new way
  const turn = () => { for (const o of objs.values()) drop(o); objs.clear(); };
  // where to look while stopped in front of something
  function focus() {
    if (document.body.classList.contains('town')) return null;            // a scene of its own has its own camera
    for (const e of vanPts) if (Math.abs(e.s - S().s) < 12) { const v = roads.vanOf(e.road); if (v) return { x: v.x, z: v.z }; }
    for (const [e, o] of objs) if (Math.abs(e.s - S().s) < 20 && !o.leaving && e.kind !== 'fork' && e.kind !== 'snake' && e.kind !== 'piece') { const m = o.g[0].o; return { x: m.position.x, z: m.position.z }; }
    return null;
  }

  /* ---------- pack, logbook, journal, planner ---------- */
  function packRows() {
    const st = S(), a = ahead2();
    return `${row('Pack weight', `${U.weight(st).toFixed(1)} lb (${Gear.totals(st).lb.toFixed(1)} lb base)`)}${row('Water', `${st.water.toFixed(1)} of ${U.cap(st)} L`)}
      ${row('Food', `${st.food.toFixed(1)} lb · about ${(st.food / U.FOOD_PER_MILE / U.appetite(st)).toFixed(0)} miles`)}${st.mode === 'peaceful' ? '' : row('Hunger', U.hunger(st) >= 2 ? 'very hungry: you tire faster until you eat' : U.hunger(st) >= 1 ? 'hungry' : U.hunger(st) >= 0.5 ? 'could eat' : 'well fed')}${row('Feet', st.blisters < 15 ? 'fine' : st.blisters < 45 ? `hot spots (${Math.round(st.blisters)}%)` : `blistered (${Math.round(st.blisters)}%)`)}
      ${st.bw ? row('Body weight', weightLine(st)) : ''}${row('Moleskin', `${st.kits} patches`)}${moments.packRow(row)}${row('Energy', `${Math.round(st.energy)}%`)}${row('Temperature', `${Math.round(temp(G.rain()))}°F`)}${G.field.packRows(row)}${G.real.rows(row)}${st.sick > 0 ? row('Stomach', `upset for ${st.sick.toFixed(0)} more miles`) : ''}
      ${a.water ? row('Next water', `${a.water.mi.toFixed(1)} mi · ${esc(a.water.name)}`) : ''}${a.town ? row('Next town', `${a.town.mi.toFixed(1)} mi · ${esc(a.town.name)} (${LEVEL[a.town.level]})`) : ''}
      <p>Walking speed ${Math.round(U.speedFactor(st) * 100)}% of normal. Extra pounds and blisters slow you.</p>`;
  }
  function refresh() { const el = $('pk_rows'); if (el && !$('sheet').classList.contains('hidden')) el.innerHTML = packRows(); }
  function packSheet(msg) {
    const st = S(), plugs = [...G.field.packActs(), ...G.real.acts()]; Food.tidy(st);
    sheet(`<h2>🎒 ${esc(you())}’s pack</h2>${msg ? `<p class="good">${msg}</p>` : ''}<div id="pk_rows">${packRows()}</div>${calm() || !Object.keys(st.pantry).length ? '' : `<details><summary>🥪 In the food bag</summary><p>${Object.entries(st.pantry).map(([k, n]) => `${Food.FOODS[k].n} ×${n}`).join(' · ')}</p></details>`}
      <div class="choices">${plugs.map((p, i) => `<button data-s="plug${i}">${p.label}</button>`).join('')}<button data-s="gear" class="primary">Change what you carry</button><button data-s="eat">🥜 Eat a snack (0.4 lb)</button><button data-s="skin"${st.kits ? '' : ' disabled'}>🩹 Treat feet with moleskin</button>
      <button data-s="dump">Pour out a liter</button><button data-s="leave">Leave 2 lb of food behind</button>${st.tram?.length ? '<button data-s="friends">🤝 Hiking partners</button>' : ''}<button data-s="close">Close</button></div>`);
    sacts = {
      ...Object.fromEntries(plugs.map((p, i) => ['plug' + i, () => (p.open ? (closeSheet(), p.go()) : packSheet(p.go()))])),
      friends: () => { closeSheet(); moments.friends(); },
      gear: () => gearSheet(st, (html) => (sheet(html), sacts), { onClose: () => { G.save(); packSheet(); } }),
      eat: () => packSheet(U.eat(st, 0.4, 18) ? 'Trail mix. Better already.' : 'The food bag is empty. Find a town.'),
      skin: () => { st.kits--; U.moleskin(st); G.passTime(0.15); packSheet('Taped up. The hot spots ease.'); },
      dump: () => { st.water = Math.max(0, st.water - 1); packSheet('Lighter already.'); },
      leave: () => { st.food = Math.max(0, st.food - 2); packSheet('Left in a hiker box.'); },
      close: () => { closeSheet(); G.save(); }
    };
  }
  function logbook(sh) {
    const st = S(), mine = st.logs[sh.m];
    sheet(`<h2>📖 ${esc(sh.n)}</h2><p>The register, in a plastic bag nailed to the wall. Some entries were written for the game; the ones marked 🥾 were left by real players.</p>
      ${C.logbook(sh.m).map((x) => `<p class="entry">“${esc(x.t)}” <b>— ${esc(x.n)}</b></p>`).join('')}
      <div id="lg_real"><p class="note">Looking for entries by real players…</p></div>
      ${mine ? `<p class="entry mine">“${esc(mine)}” <b>— ${esc(you())}</b></p>` : `<p><input id="lg_text" maxlength="120" placeholder="Write your entry…" style="width:100%"></p>`}
      <div class="choices">${mine ? '' : '<button data-s="sign">✍️ Sign the logbook</button>'}<button data-s="close">Close the book</button></div>`);
    sacts = {
      sign: async () => { const t = $('lg_text').value.trim() || `${you()} was here.`; if (N.wanted() && !PREVIEWLOG()) { try { const r = await N.signLog(sh.m, you(), t); if (r.error && !r.own && r.error !== 'slow' && !/lot of ink|already signed/.test(r.error)) { G.toast('The pen skips', r.error, 6); return; } if (r.error) G.toast('Signed in your own book', 'the shared page takes no more from you today, so other hikers will not see this one', 6); } catch { /* offline: it stays in your own book */ } } st.logs[sh.m] = t; note(`Signed the register at ${sh.n}: “${t}”`); G.save(); logbook(sh); },
      close: closeSheet
    };
    const box = $('lg_real'); N.readLog(sh.m).then((r) => { if (!box.isConnected) return; box.innerHTML = (r.entries || []).map((x) => `<p class="entry">🥾 “${esc(x.text)}” <b>— ${esc(x.name)}</b> <small>${new Date(x.at).toLocaleDateString()}</small> <button data-rep="${x.id}" style="min-height:28px;padding:2px 8px;font-size:11px;opacity:.65">${N.isOwner() ? '🗑 delete' : '⚑ report'}</button></p>`).join(''); box.onclick = (e) => { const id = +e.target.dataset?.rep; if (!id) return; (N.isOwner() ? N.eraseLog(id) : N.reportLog(id)).catch(() => {}); e.target.closest('p').remove(); G.toast(N.isOwner() ? 'Entry deleted' : 'Thanks, reported', '', 2.5); }; }).catch(() => { if (box.isConnected) box.innerHTML = ''; });
  }
  function journal() {
    const st = S(), items = [...st.journal].reverse();
    sheet(`<h2>📓 ${esc(you())}’s journal</h2>${items.length ? '' : '<p>Nothing yet. Walk a while, or take a photo.</p>'}
      ${items.map((e) => `<p class="entry"><small>Day ${e.day} · ${e.date} · mile ${e.mile}</small><br>${esc(e.text)}${e.photo && photos[e.photo] ? `<img src="${photos[e.photo]}" alt="">` : ''}</p>`).join('')}
      <div class="choices"><button data-s="save">⬇️ Save journal as a page</button><button data-s="close">Close</button></div>`);
    sacts = {
      close: closeSheet,
      save: () => download(`${you()} AT journal.html`, 'text/html', say(`<!doctype html><meta charset="utf-8"><title>${esc(you())} on the Appalachian Trail</title><body style="font:16px Georgia;max-width:640px;margin:30px auto;padding:0 16px"><h1>${esc(you())} on the Appalachian Trail</h1>${st.journal.map((e) => `<h3>Day ${e.day} · ${e.date} · mile ${e.mile}</h3><p>${esc(e.text)}</p>${e.photo && photos[e.photo] ? `<img style="width:100%" src="${photos[e.photo]}">` : ''}`).join('')}`))
    };
  }
  function download(name, type, text) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const planData = { total: TOTAL, shelters: D.META.shelters, towns: L.towns, water, eleFt: (m) => D.eleAt(clamp(m, 0, TOTAL) * MI) * 3.28084, latAt: (m) => D.latAt(clamp(m, 0, TOTAL) * MI) };
  /* ---------- section hikes (section.js, sectionui.js, stretches.js) ---------- */
  const sections = (() => {
    const near = (m) => { const t = townList.find((q, i) => Math.abs(L.towns[i][0] - m) < 0.06); return t ? t[0] : Math.min(m, TOTAL); };
    const spots = [...townList.map((q) => [q[0], q[1].replace(/ \(.*/, '')]), ...D.META.landmarks.map((q) => [q[0], q[1].split(':')[0]])].filter((q) => q[0] > 0.5 && q[0] < TOTAL - 0.5), ends = [[0, D.META.landmarks.find((q) => q[0] < 0.5)?.[1] || 'Southern end'], [TOTAL, D.META.landmarks.find((q) => q[0] > TOTAL - 0.5)?.[1] || 'Northern end']];
    const places = [ends[0], ...spots.sort((a, b) => a[0] - b[0]).filter((q, i, A) => !i || q[0] - A[i - 1][0] > 0.3), ends[1]];
    const name = (m) => { let b = null; for (const q of places) if (!b || Math.abs(q[0] - m) < Math.abs(b[0] - m)) b = q; return Math.abs(b[0] - m) < 1.6 ? b[1] : D.stateAt(m) + ', mile ' + m.toFixed(1); };
    const tiles = readTable(TILES, 't', near, name), famous = readTable(FAMOUS, 'f', near, name);
    const X = () => ({ S: S(), J, eleFt: planData.eleFt, latAt: planData.latAt, total: TOTAL, places, tiles, famous, sheet, acts: (o) => { sacts = o; } });
    return { tiles, famous, places, name, X, open: (o) => openSections(X(), o) };
  })();
  function planner() {
    const st = S(), o = planOf(st, 30), sec = o.route === 'flip' ? null : secOf(st); o.sec = sec; if (sec && !st.plan) o.start = J.dateFor(st.start, sec.base?.day || 1).toISOString().slice(0, 10);
    const days = itinerary(o, planData), warn = sec ? secWarnings(sections.X(), sec, o.route, o.start, o.mpd) : J.warnings(o.route, o.start, o.mpd, TOTAL, days.length, days.findIndex((x) => x.sleep.startsWith('Summit')) + 1);
    sheet(`<h2>🗓️ Itinerary planner</h2>${sec ? `<p>🧩 For your section: <b>${esc(sec.n)}</b></p>` : ''}
      <label class="opt"><span>Direction</span><select id="pl_route">${Object.entries(sec ? { nobo: 'Northbound', sobo: 'Southbound' } : J.ROUTES).map(([k, v]) => `<option value="${k}"${k === o.route ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="opt"><span>Start date</span><input id="pl_date" type="date" value="${o.start}"></label>
      <label class="opt"><span>${metric() ? 'Kilometres' : 'Miles'} per hiking day</span><input id="pl_mpd" type="number" min="${Math.round(6 * per('mi'))}" max="${Math.round(30 * per('mi'))}" value="${Math.round(o.mpd * per('mi'))}"></label>
      <label class="opt"><span>Zero days</span><select id="pl_zero">${[[0, 'None'], [7, 'One a week'], [10, 'One in ten days'], [14, 'One in two weeks']].map(([v, t]) => `<option value="${v}"${v === o.zeroEvery ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <p>📅 Today is <b>${J.fmtDate(date())}</b>, day ${day()} of your hike.</p>
      <p><b>${days.length} days</b>, finishing about ${J.fmtDate(days.at(-1).date)} ${days.at(-1).date.getUTCFullYear()} · ${((sec ? sec.b - sec.a : TOTAL) / days.filter((d) => d.miles).length).toFixed(1)} mi per walking day</p>
      ${warn.length ? `<p class="warn">${warn.join(' ')}</p>` : ''}
      <div class="choices"><button data-s="csv">⬇️ Download as a spreadsheet (CSV)</button>${st.plan ? '<button data-s="same">↺ Back to my hike’s own settings</button>' : ''}<button data-s="close">Close</button></div>
      <p><small>Your settings here are kept with your hike. They are a plan on paper: the hike itself does not change.</small></p>
      <div class="plan">${days.map((d) => `<div class="day"><b>Day ${d.day} · ${J.fmtDate(d.date)}</b> ${d.miles ? `${d.miles.toFixed(1)} mi (mile ${d.from.toFixed(0)} → ${d.to.toFixed(0)}), ${Math.round(d.up).toLocaleString()} ft up` : ''}<br><small>${d.miles ? '⛺ ' : ''}${esc(d.sleep)}${d.towns.length ? ' · 🏘️ ' + esc(d.towns.join(', ')) : ''}${d.miles ? ` · 💧 ${d.water} · ${d.season}` : ''}</small></div>`).join('')}</div>`);
    const again = () => { S().plan = { route: $('pl_route').value, start: $('pl_date').value || o.start, mpd: clamp(+$('pl_mpd').value / per('mi') || 14, 6, 30), zeroEvery: +$('pl_zero').value }; G.save(); planner(); };
    $('pl_route').onchange = () => { $('pl_date').value = J.DEFAULT_START[$('pl_route').value]; again(); };
    $('pl_date').onchange = $('pl_mpd').onchange = $('pl_zero').onchange = again;
    sacts = { csv: () => download('AT itinerary.csv', 'text/csv', toCSV(days)), same: () => { S().plan = null; G.save(); planner(); }, close: closeSheet };
  }

  // for tests (van2.py): the crossing miles where the van is due, alone (code '') or as a pair with this code, and where it is drawn right now
  const vans = (code = G.pairCode?.() || '', st = S()) => ({ code, due: roadOnly.filter((e) => vanHere(roadOnly, st, code, e)).map((e) => e.m), drawn: roadOnly.filter((e) => roads.vanOf(e)).map((e) => e.m) });
  return { roads, vans, dry: isDry, sections, dixie, spoonman, roadHere, tapWild, meet, townHere, waterHere, openWater: (e, walking) => atWater(e, true, walking), depotOf: (e) => roads.depotOf(e), shoulder: (q, fx, fz) => roads.shoulder(q, fx, fz), fest, moments, tapTown, openTown, next, fire, tick, refresh, reset, turn, focus, setup, packSheet, logbook, journal, planner, snapshot, selfie: (t) => selfie(t), note, ahead: ahead2, day, date, temp, season, sun, prog, dir, points, water, ask, done };
}
