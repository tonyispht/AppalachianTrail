// Trailer mode: open the game with ?trailer and it plays itself through the best-looking places at the right time of day,
// with captions about the real shelters, hostels and towns, and a synthesised score. Start your screen recorder, press Start.
// Everything is data in SCENES, so a place, a time or a caption is one line to change.
//   mile  : game mile (miles from Springer Mountain)       dur : seconds on screen
//   hour  : [from, to] clock hours. A number, or 'r+0.5' / 's-1.2' / 'n+1' = relative to sunrise / sunset / solar noon at that place and date
//   wx    : 'clear' | 'fog' | 'rain'     walk : the hiker walks (otherwise he stands and the camera moves)
//   cam   : yaw (0 = behind him, 1.57 = from his side, 3.14 = in front), pitch (+ looks up at him), dist (metres), fov, each as [from, to]
//   cap   : kicker (the feature), title (the place), sub (set from real game data when `auto`), note (a real detail)
export const GAP = 0.6;                                  // seconds of black between scenes (the jump happens inside it)
export const SCENES = [
  { id: 'springer', mile: 0.05, dur: 9, hour: ['r+0.1', 'r+0.9'], wx: 'fog', walk: true, hit: 1,
    cam: { yaw: [0.4, 1.2], pitch: [0.1, 0.05], dist: [4.5, 6.5], fov: [50, 52] },
    cap: { kicker: 'THE APPALACHIAN TRAIL', title: 'Every mile of it', sub: '2,197.9 miles · 14 states · Georgia to Maine', note: 'Springer Mountain Shelter, mile 0.2, where every northbound thru-hike begins', big: 1 } },
  { id: 'hemlock', mile: 9.4, dur: 7, hour: ['n-1.2', 'n-0.6'], wx: 'clear', walk: true,
    cam: { yaw: [2.5, 3.1], pitch: [0.08, 0.12], dist: [5.5, 4.0], fov: [50, 46] },
    cap: { kicker: '280 REAL SHELTERS, AT THEIR REAL MILES', title: 'Georgia hemlock coves', auto: 1, note: 'Hawk Mountain, Gooch Mountain and Blood Mountain shelters lie ahead on the way to Neels Gap' } },
  { id: 'neels', mile: 30.86, dur: 7, hour: ['n+0.4', 'n+1.0'], wx: 'clear', walk: true, drone: { s: 30.9, from: [15, -48, 24], to: [2, -30, 14], at: [5, 0, 5] },
    cam: { yaw: [0.6, 1.3], pitch: [0.05, 0.03], dist: [6.5, 8.5], fov: [52, 54] },
    cap: { kicker: '71 TRAIL TOWNS', title: 'Mountain Crossings', auto: 1, note: 'Walasi-Yi, Neels Gap: the famous pack shakedown, with its hostel and resupply' } },
  { id: 'kuwohi', mile: 199.65, dur: 7, hour: ['r+0.3', 'r+1.0'], wx: 'fog', walk: true,
    cam: { yaw: [0.4, 1.1], pitch: [0.08, 0.05], dist: [5.5, 6.5], fov: [50, 52] },
    cap: { kicker: 'WEATHER, FOG AND SEASONS', title: 'Kuwohi (Clingmans Dome)', auto: 1, note: 'Spruce-fir forest and grey snags in the mist, built from real photos' } },
  { id: 'maxpatch', mile: 255.2, dur: 9, hour: ['s-1.5', 's-0.2'], wx: 'clear', walk: true, hit: 1,
    cam: { yaw: [2.5, 3.1], pitch: [0.08, 0.12], dist: [5.5, 4.5], fov: [50, 46] },
    cap: { kicker: 'REAL ELEVATION, REAL VIEWS', title: 'Max Patch', auto: 1, note: 'Golden grass bald above Hot Springs, climbed from the trail’s real elevation data' } },
  { id: 'partnership', mile: 534.38, dur: 8, hour: ['s-0.5', 's+0.35'], wx: 'clear', walk: true, drone: { s: 534.4, from: [32, -18, 6], to: [14, -16, 5], at: [0, 0, 2] }, fire: 1,
    cam: { yaw: [0.6, 1.4], pitch: [0.0, 0.05], dist: [7, 9], fov: [52, 56] },
    cap: { kicker: 'LIFE AT THE SHELTER', title: 'Partnership Shelter', auto: 1, note: 'Hikers around the fire, cooking, logbooks, even a pizza to the door' } },
  { id: 'troutdale', mile: 520.45, dur: 7, hour: ['n+0.5', 'n+1.4'], wx: 'clear', walk: true, drone: { s: 520.48, from: [-70, 0, 38], to: [-45, -10, 24], at: [10, 0, 4] },
    cam: { yaw: [0.9, 1.7], pitch: [0.05, 0.1], dist: [7, 9], fov: [54, 58] },
    cap: { kicker: 'REAL ROADS, HOSTELS AND OUTFITTERS', title: 'Troutdale Depot', auto: 1, note: 'Resupply store with a hostel on the hill, hiker boxes, and roads drawn from OpenStreetMap' } },
  { id: 'mcafee', mile: 714.45, dur: 9, hour: ['s-1.1', 's+0.05'], wx: 'clear', walk: true, hit: 1,
    cam: { yaw: [2.7, 3.3], pitch: [0.02, 0.1], dist: [5.5, 7.5], fov: [50, 54] },
    cap: { kicker: 'THE MOST FAMOUS SUNSET ON THE TRAIL', title: 'McAfee Knob', auto: 1, note: 'Layered sandstone ledges, modeled from photos of the real overlook' } },
  { id: 'rocksylvania', mile: 1229.9, dur: 7, hour: ['r+1.5', 'r+2.4'], wx: 'fog', walk: true,
    cam: { yaw: [2.5, 3.1], pitch: [0.08, 0.12], dist: [5.5, 4.5], fov: [50, 46] },
    cap: { kicker: 'EVERY SECTION LOOKS DIFFERENT', title: 'Rocksylvania, The Pinnacle', auto: 1, note: 'Pennsylvania’s pale, lichened boulder fields, a different trail from Georgia’s moss' } },
  { id: 'moosilauke', mile: 1804.0, dur: 8, hour: ['n+0.0', 'n+0.9'], wx: 'clear', walk: true,
    cam: { yaw: [2.5, 3.0], pitch: [0.05, 0.1], dist: [5.5, 4.5], fov: [50, 46] },
    cap: { kicker: 'ABOVE THE TREELINE', title: 'Mount Moosilauke', auto: 1, note: 'Wind-scoured summit in snow, in the White Mountains' } },
  { id: 'baldpate', mile: 1934.15, dur: 8, hour: ['r+1.6', 'r+2.4'], wx: 'clear', walk: true,
    cam: { yaw: [2.4, 3.1], pitch: [0.05, 0.1], dist: [6, 4.5], fov: [52, 48] },
    cap: { kicker: 'BARE GRANITE ABOVE THE FIR', title: 'Baldpate Mountain', auto: 1, note: 'Smooth granite dome beside Baldpate Lean-to in the Maine mountains' } },
  { id: 'katahdin', mile: 2196.1, dur: 10, hour: ['r+0.15', 'r+1.0'], wx: 'clear', walk: true, hit: 1, big: 1,
    cam: { yaw: [1.5, 2.6], pitch: [0.05, 0.1], dist: [7, 5], fov: [52, 48] },
    cap: { kicker: 'THE END OF THE TRAIL', title: 'Mount Katahdin', auto: 1, note: 'The Hunt Spur boulder ridge to the summit sign, mile 2,197.9' } },
  { id: 'end', mile: 2196.9, dur: 8, hour: ['r+0.9', 'r+1.4'], wx: 'clear', walk: false, end: 1,
    cam: { yaw: [1.2, 1.8], pitch: [0.05, 0.02], dist: [9, 12], fov: [52, 58] },
    cap: { kicker: '', title: 'APPALACHIAN TRAIL', sub: 'Hike the whole thing, mile by mile', note: 'Free to play in your browser · tonyispht.github.io/AppalachianTrail', big: 1, last: 1 } }
];
export const starts = []; let tt = 0;
for (const s of SCENES) { starts.push(tt); tt += s.dur + GAP; }
export const TOTAL = tt - GAP;
export const hitTimes = () => SCENES.flatMap((s, i) => (s.hit ? [starts[i] + 0.9] : []));

const ease = (u) => u * u * u * (u * (u * 6 - 15) + 10);                 // smootherstep
const mix = (a, b, u) => a + (b - a) * u;
const pair = (p, u) => mix(p[0], p[1], u);
const clamp01 = (x) => Math.max(0, Math.min(1, x));

// '--- hour spec' -> clock hour, using this place's sunrise and sunset
function hourOf(spec, sun) {
  if (typeof spec === 'number') return spec;
  const m = /^([rsn])([+-][\d.]+)?$/.exec(spec); if (!m) return 12;
  const base = m[1] === 'r' ? sun.rise : m[1] === 's' ? sun.set : (sun.rise + sun.set) / 2;
  return base + (m[2] ? parseFloat(m[2]) : 0);
}

/* ---------- the director ---------- */
// api: { D, S(), cfg, trail, jump(mile), walk(on), look(yaw, pitch), dist(d), fov(f), hour(h), weather(w), on(bool) }
export function makeTrailer(api) {
  const { D, S, cfg, trail } = api;
  let cur = -1, sun = { rise: 6, set: 20 }, t0 = 0, running = false, ui = null, fade = null, bars = null, cap = null, last = -1, onEnd = null;

  function setup(i) {                                   // jump to the place (the screen is black), set weather and the sun
    const sc = SCENES[i]; cur = i;
    api.jump(sc.mile); api.weather(sc.wx); api.on(true);
    sun = trail.sun();
    api.hour(hourOf(sc.hour[0], sun));
    api.walk(!!sc.walk);
  }
  // camera, light and caption at time u (0..1) of scene i
  function pose(i, tsec) {
    const sc = SCENES[i], u = clamp01(tsec / sc.dur), e = ease(u);
    api.look(pair(sc.cam.yaw, e), pair(sc.cam.pitch, e)); api.dist(pair(sc.cam.dist, e)); api.fov(pair(sc.cam.fov, e));
    api.hour(mix(hourOf(sc.hour[0], sun), hourOf(sc.hour[1], sun), u));
    if (sc.fire) api.fire?.(true);
    if (sc.drone) {                                     // free "drone" camera in the path frame of mile d.s: [ahead m, right m, up m]
      const d = sc.drone, s0 = d.s * D.MI, P = D.pathPos(s0, {}), Q = D.pathPos(s0 + 30, {});
      let tx = Q.x - P.x, tz = Q.z - P.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      const w = (v) => [P.x + tx * v[0] - tz * v[1], P.y + v[2], P.z + tz * v[0] + tx * v[1]];
      const g = (a, b) => a.map((x, k) => mix(x, b[k], e));
      api.freecam(w(g(d.from, d.to)), w(d.at));
    } else api.freecam(null);
  }
  function sub(sc) {
    if (sc.cap.sub) return sc.cap.sub;
    const st = D.stateAt(S().s / D.MI), ft = Math.round(D.eleAt(S().s) * 3.28084).toLocaleString();
    return `${st} · mile ${(S().s / D.MI).toFixed(1)} · ${ft} ft`;
  }

  /* ----- overlay ----- */
  function build() {
    const st = document.createElement('style');
    st.textContent = `body.trl>*:not(#view):not(#trl){display:none!important}
#trl{position:fixed;inset:0;z-index:50;pointer-events:none;font-family:Georgia,'Times New Roman',serif;color:#f6efe0;overflow:hidden}
#trl .fade{position:absolute;inset:0;background:#000;opacity:1;transition:opacity .9s ease}
#trl .bar{position:absolute;left:0;right:0;height:7.5vh;background:#000}#trl .bar.t{top:0}#trl .bar.b{bottom:0}
#trl .cap{position:absolute;left:7vw;bottom:15vh;max-width:62vw;opacity:0;transition:opacity 1s ease,transform 1.4s ease;transform:translateY(12px);text-shadow:0 2px 18px rgba(0,0,0,.75),0 0 3px rgba(0,0,0,.6)}
#trl .cap.on{opacity:1;transform:none}
#trl .cap.big{left:0;right:0;bottom:auto;top:36vh;max-width:none;text-align:center}
#trl .k{font:600 1.5vh/1.2 system-ui,sans-serif;letter-spacing:.42em;color:#e8c26a;margin-bottom:1.3vh}
#trl .h{font-size:6.4vh;font-weight:700;letter-spacing:.02em;line-height:1.05}
#trl .big .h{font-size:11vh;letter-spacing:.1em}
#trl .s{font:500 2.3vh/1.3 system-ui,sans-serif;letter-spacing:.14em;margin-top:1.4vh;opacity:.92;text-transform:uppercase}
#trl .n{font:italic 2.2vh/1.4 Georgia,serif;margin-top:1.2vh;opacity:.9;max-width:46vw}
#trl .big .n{margin:1.6vh auto 0;max-width:70vw}
#trl .start{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2vh;background:radial-gradient(#1b2a1f,#07100a);pointer-events:auto;text-align:center;padding:4vh}
#trl .start h1{font-size:7vh;letter-spacing:.12em;margin:0}#trl .start p{font:400 2.2vh/1.5 system-ui,sans-serif;max-width:60ch;opacity:.85;margin:0}
#trl .start button{font:700 2.4vh system-ui,sans-serif;padding:1.6vh 4vh;border-radius:99px;border:0;background:#6f8f35;color:#fff;cursor:pointer;margin-top:1vh}
#trl .count{position:absolute;inset:0;display:none;align-items:center;justify-content:center;font-size:20vh;background:#000;color:#e8c26a}`;
    document.head.appendChild(st);
    ui = document.createElement('div'); ui.id = 'trl';
    ui.innerHTML = `<div class="fade"></div><div class="bar t"></div><div class="bar b"></div><div class="cap"><div class="k"></div><div class="h"></div><div class="s"></div><div class="n"></div></div>
      <div class="start"><h1>APPALACHIAN TRAIL</h1><p>Trailer mode plays the game through its most beautiful places, at the right time of day, with captions and music. It runs about ${Math.round(TOTAL / 60 * 10) / 10} minutes.</p>
      <p>1. Start your screen recorder (full screen, landscape, with sound). &nbsp; 2. Press Start. &nbsp; 3. After the countdown, don’t touch anything. Esc stops it.</p><button id="trlGo">▶ Start the trailer</button></div><div class="count"></div>`;
    document.body.appendChild(ui); document.body.classList.add('trl');
    fade = ui.querySelector('.fade'); bars = [...ui.querySelectorAll('.bar')]; cap = ui.querySelector('.cap');
  }
  const caption = (i, on) => {
    const sc = SCENES[i]; cap.classList.toggle('big', !!sc.cap.big);
    if (on) { cap.querySelector('.k').textContent = sc.cap.kicker || ''; cap.querySelector('.h').textContent = sc.cap.title; cap.querySelector('.s').textContent = sub(sc); cap.querySelector('.n').textContent = sc.cap.note || ''; }
    cap.classList.toggle('on', on);
  };

  /* ----- run ----- */
  function tick() {                                     // once per frame while running, on the real clock
    if (!running) return;
    const T = performance.now() / 1000 - t0;
    let i = starts.findIndex((s, k) => T >= s && (k === starts.length - 1 || T < starts[k + 1]));
    if (T >= TOTAL + 1.5 && !SCENES[SCENES.length - 1].last) return stop();
    if (i < 0) i = SCENES.length - 1;
    if (i !== cur) { setup(i); last = -1; }
    const ts = T - starts[i], sc = SCENES[i];
    pose(i, Math.min(ts, sc.dur));
    const fin = ts > 0.35 && ts < sc.dur - 0.7 + (sc.last ? 99 : 0);
    fade.style.opacity = fin ? 0 : 1;
    caption(i, ts > 1.4 && ts < sc.dur - 1.0 + (sc.last ? 99 : 0));
    if (T > TOTAL + 0.5 && SCENES[i].last) { fade.style.opacity = 0; }
  }
  function stop() { running = false; api.on(false); onEnd && onEnd(); }
  function run(score) {
    ui.querySelector('.start').style.display = 'none';
    const c = ui.querySelector('.count'); c.style.display = 'flex';
    let n = 3; c.textContent = n;
    const iv = setInterval(() => { n--; if (n > 0) c.textContent = n; else { clearInterval(iv); c.style.display = 'none'; t0 = performance.now() / 1000; running = true; score && score(); } }, 1000);
  }
  function init() {
    build();
    document.getElementById('trlGo').onclick = async () => {
      api.fullscreen?.(); api.audioStart?.();
      let ac = null;
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); await ac.suspend(); score(ac, ac.destination, TOTAL, hitTimes()); } catch { ac = null; }
      run(() => ac && ac.resume());
    };
    addEventListener('keydown', (e) => { if (e.key === 'Escape') { running = false; api.on(false); location.reload(); } });
  }
  return { init, tick, setup, pose, hourOf, sun: () => sun, caption, sub, scenes: SCENES, starts, total: TOTAL };
}

/* ---------- the score: a slow, rising modal piece built from oscillators, on any (real or offline) audio context ---------- */
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const CHORDS = [[38, 45, 50, 53, 57], [34, 41, 46, 50, 53], [29, 36, 41, 45, 48], [36, 43, 48, 52, 55], [38, 45, 50, 53, 57], [34, 41, 46, 50, 53], [41, 48, 53, 57, 60], [36, 43, 48, 52, 55], [31, 38, 43, 46, 50], [38, 45, 50, 54, 57]];
export function score(ctx, dest, total, hits = []) {
  const BAR = 4.2, per = 2;                                     // a chord every two bars
  const out = ctx.createGain(); out.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; out.connect(comp); comp.connect(dest);
  const rv = ctx.createConvolver(), len = Math.floor(ctx.sampleRate * 3.4), ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
  rv.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.55; rv.connect(wet); wet.connect(comp);
  const bus = ctx.createGain(); bus.connect(out); bus.connect(rv);
  const inten = (t) => 0.22 + 0.78 * Math.pow(clamp01(t / (total * 0.88)), 1.3);
  const nChords = Math.ceil(total / (BAR * per)) + 1;
  for (let c = 0; c < nChords; c++) {
    const t = c * BAR * per, ch = CHORDS[Math.min(c, CHORDS.length - 1)], dur = BAR * per + 2.2, I = inten(t);
    for (const m of ch) for (const det of [-7, 7]) {
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = det; f.type = 'lowpass'; f.Q.value = 0.6;
      f.frequency.setValueAtTime(260 + 500 * I, t); f.frequency.linearRampToValueAtTime(420 + 2300 * I, t + dur * 0.7);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.034 * (0.5 + I), t + 2.4); g.gain.setValueAtTime(0.034 * (0.5 + I), t + dur - 2.6); g.gain.linearRampToValueAtTime(0, t + dur);
      o.connect(f); f.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.1);
    }
    const sub = ctx.createOscillator(), sg = ctx.createGain(); sub.frequency.value = hz(ch[0] - 12); sg.gain.setValueAtTime(0, t); sg.gain.linearRampToValueAtTime(0.2, t + 2); sg.gain.linearRampToValueAtTime(0, t + dur);
    sub.connect(sg); sg.connect(out); sub.start(t); sub.stop(t + dur + 0.1);
    if (t > 9) {                                                // soft plucked line over the pad, busier as the piece rises
      const step = I > 0.7 ? BAR / 16 : BAR / 8, n = Math.floor(BAR * per / step), delay = ctx.createDelay(1);
      delay.delayTime.value = 0.375; const fb = ctx.createGain(); fb.gain.value = 0.42; delay.connect(fb); fb.connect(delay); delay.connect(bus);
      for (let k = 0; k < n; k++) {
        const m = ch[1 + ((k * 3 + (k >> 2)) % (ch.length - 1))] + 12, tk = t + k * step;
        const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = hz(m);
        g.gain.setValueAtTime(0, tk); g.gain.linearRampToValueAtTime(0.05 * I, tk + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, tk + 1.1);
        o.connect(g); g.connect(bus); g.connect(delay); o.start(tk); o.stop(tk + 1.2);
      }
    }
  }
  const boom = (t, a = 1) => {                                  // a low drum with a short noise knock
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.5);
    g.gain.setValueAtTime(0.55 * a, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.8); o.connect(g); g.connect(out); g.connect(rv); o.start(t); o.stop(t + 2);
  };
  for (const h of hits) boom(h, 0.9);
  // a riser into the last big scene, then the final chord
  const rise = Math.max(0, total - 17.5), nb = ctx.createBufferSource(), buf = ctx.createBuffer(1, ctx.sampleRate * 8, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  nb.buffer = buf; const bp = ctx.createBiquadFilter(), ng = ctx.createGain(); bp.type = 'bandpass'; bp.Q.value = 1.2;
  bp.frequency.setValueAtTime(500, rise); bp.frequency.exponentialRampToValueAtTime(7000, rise + 8);
  ng.gain.setValueAtTime(0, rise); ng.gain.linearRampToValueAtTime(0.16, rise + 7.8); ng.gain.linearRampToValueAtTime(0, rise + 8.2);
  nb.connect(bp); bp.connect(ng); ng.connect(bus); nb.start(rise); nb.stop(rise + 8.3);
  out.gain.setValueAtTime(0.9, Math.max(0, total - 3)); out.gain.linearRampToValueAtTime(0, total + 1.2);
}
