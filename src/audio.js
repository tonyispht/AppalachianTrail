// Sound: recorded nature from sounds.js, with synthesised stand-ins until a recording has loaded (and for the festival, helicopter and effects).
import { makeSounds } from './sounds.js';
import { keep } from './store.js';
// on or off and how loud: one choice for all four trail games on this device, kept until the player changes it
const KEY = 'trails-sound', LOUD = 0.7;
const choice = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null') || {}; return { on: v.on !== false, vol: v.vol > 0 && v.vol <= 1 ? v.vol : 1 }; } catch { return { on: true, vol: 1 }; } };
export function makeAudio() {
  let ctx, master, wind, windF, noise, rainG, waterG, waterF, birdT = 1, cricketT = 0, fireT = 0, { on, vol } = choice(), snd = null;
  const level = () => (on ? LOUD * vol * vol : 0);          // squared: that is how loudness is heard
  const apply = (save) => { if (master) master.gain.setTargetAtTime(level(), ctx.currentTime, 0.03); if (save) keep(KEY, JSON.stringify({ on, vol })); };
  addEventListener('storage', (e) => { if (e.key === KEY) { ({ on, vol } = choice()); apply(); } });      // changed in another tab
  function start() {
    if (ctx) { ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = level(); master.connect(ctx.destination); try { snd = makeSounds(ctx, master); } catch { snd = null; }
    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const d = noise.getChannelData(0); let b = 0;
    for (let i = 0; i < d.length; i++) { b = b * 0.96 + (Math.random() * 2 - 1) * 0.04; d[i] = b * 4; }
    const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
    windF = ctx.createBiquadFilter(); windF.type = 'lowpass'; windF.frequency.value = 500;
    wind = ctx.createGain(); wind.gain.value = 0.15;
    src.connect(windF).connect(wind).connect(master); src.start();
    const hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), hd = hiss.getChannelData(0);
    for (let i = 0; i < hd.length; i++) hd[i] = (Math.random() * 2 - 1) * (Math.random() < 0.002 ? 1 : 0.28);   // hiss plus drips
    const rs = ctx.createBufferSource(), hp = ctx.createBiquadFilter(); rs.buffer = hiss; rs.loop = true;
    hp.type = 'highpass'; hp.frequency.value = 900; rainG = ctx.createGain(); rainG.gain.value = 0;
    rs.connect(hp).connect(rainG).connect(master); rs.start();
    const ws = ctx.createBufferSource(); ws.buffer = noise; ws.loop = true; ws.playbackRate.value = 1.7;     // running water
    waterF = ctx.createBiquadFilter(); waterF.type = 'bandpass'; waterF.frequency.value = 1500; waterF.Q.value = 0.45;
    waterG = ctx.createGain(); waterG.gain.value = 0; ws.connect(waterF).connect(waterG).connect(master); ws.start();
  }
  function tone(f0, f1, dur, vol, type = 'sine', delay = 0, pan = 0) {
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (p) { p.pan.value = pan; o.connect(g).connect(p).connect(master); } else o.connect(g).connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  let gasOn = false, bubT = 0;
  let pantT = 0.2, pantIn = false;
  function burst(freq, q, dur, vol) {
    const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 2, dur + 0.02);
  }
  // one plucked string (Karplus-Strong): each pitch is worked out once
  const strings = new Map();
  function pluck(f, delay = 0, v = 0.5, pan = 0) {
    if (!ctx || !on) return; const key = Math.round(f * 10); let b = strings.get(key);
    if (!b) { const r = ctx.sampleRate, n = Math.floor(r * 1.5), P = Math.max(2, Math.round(r / f)), d = (b = ctx.createBuffer(1, n, r)).getChannelData(0); let z = 0; for (let i = 0; i < P; i++) { z = z * 0.45 + (Math.random() * 2 - 1) * 0.55; d[i] = z; } const m = d.slice(0, P).reduce((a, x) => a + x, 0) / P; for (let i = 0; i < P; i++) d[i] -= m; for (let i = P; i < n; i++) d[i] = 0.4975 * (d[i - P] + d[Math.max(0, i - P - 1)]) * (f > 500 ? 0.997 : 0.995); for (let i = 0; i < 400; i++) d[n - 1 - i] *= i / 400; strings.set(key, b); }
    const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner?.(); s.buffer = b; g.gain.value = v; s.connect(g); if (p) { p.pan.value = pan; g.connect(p).connect(tuneOut()); } else g.connect(tuneOut()); s.start(ctx.currentTime + delay);
  }
  let tuneG = null; const tuneOut = () => { if (!tuneG) { tuneG = ctx.createGain(); tuneG.connect(master); } return tuneG; };      // everything played so far goes through one tap, so it can be hushed
  return {
    pluck(...a) { start(); pluck(...a); }, hushTune() { if (tuneG) { const g = tuneG; tuneG = null; g.gain.setTargetAtTime(0, ctx.currentTime, 0.08); setTimeout(() => g.disconnect(), 700); } },
    start, get snd() { return snd; }, animal(n, rate, vol, pan, far) { start(); snd?.animal(n, rate, vol, pan, far); },
    toggle() { on = !on; apply(true); return on; },
    // 0..1. All the way down = off, and the button brings the last volume back
    volume(v) { if (v > 0) { on = true; vol = Math.min(1, v); } else on = false; apply(true); },
    get vol() { return on ? vol : 0; },
    get on() { return on; },
    // hard breathing: in, out, slower as it settles
    pant(dt, k) { if (!ctx || !k) { pantT = 0.2; return; } if ((pantT -= dt) > 0) return; pantIn = !pantIn; pantT = pantIn ? 0.42 : 0.62 - 0.12 * k; burst(pantIn ? 1500 : 900, 0.8, pantIn ? 0.3 : 0.42, (pantIn ? 0.05 : 0.08) * (0.5 + 0.5 * k)); },
    // small sounds of the camp games
    blip(k, v = 0.5) {
      if (!ctx) return; if (k === 'gas') { gasOn = true; const go = () => { if (!gasOn) return; burst(5200, 0.7, 0.16, 0.05); setTimeout(go, 90); }; return go(); } gasOn = false;
      if (k === 'click') { burst(3200, 3, 0.03, 0.2); setTimeout(() => ctx && burst(2300, 3, 0.03, 0.14), 50); } else if (k === 'whoomp') { burst(170, 0.5, 0.35 + 0.5 * v, 0.35 + 0.5 * v); burst(700, 0.4, 0.3, 0.12 * v + 0.05); } else if (k === 'hiss') { for (let i = 0; i < 8; i++) setTimeout(() => ctx && burst(4200 + Math.random() * 2500, 0.6, 0.2, 0.09), i * 120); } else if (k === 'swish') burst(1500, 0.8, 0.22, 0.12); else if (k === 'knock') { burst(420, 5, 0.09, 0.5); burst(900, 4, 0.05, 0.2); } else if (k === 'thud') burst(130, 1, 0.16, 0.4);
    },
    bubble(dt, k) { if (!ctx || k <= 0 || (bubT -= dt) > 0) return; bubT = 0.05 + Math.random() * 0.16 / k; burst(260 + Math.random() * 420, 7, 0.06, 0.05 + 0.09 * k); },
    thunder(delay = 0) {                                       // a low roll that fades away
      if (!ctx || snd?.thunder(delay)) return;
      const t = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noise; s.playbackRate.value = 0.5; f.type = 'lowpass'; f.frequency.setValueAtTime(420, t); f.frequency.exponentialRampToValueAtTime(70, t + 3.2);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.95, t + 0.25); g.gain.setTargetAtTime(0.0001, t + 0.5, 0.9);
      s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 1.5, 4.2);
    },
    rotor(level) {                                             // helicopter: low noise chopped by a fast wobble
      if (!ctx) return;
      if (!this._rot) {
        const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), am = ctx.createGain(), g = ctx.createGain(), lfo = ctx.createOscillator(), dep = ctx.createGain();
        s.buffer = noise; s.loop = true; s.playbackRate.value = 0.6; f.type = 'lowpass'; f.frequency.value = 380;
        am.gain.value = 0.5; lfo.frequency.value = 17; dep.gain.value = 0.5; lfo.connect(dep).connect(am.gain);
        g.gain.value = 0; s.connect(f).connect(am).connect(g).connect(master); s.start(); lfo.start();
        this._rot = g;
      }
      this._rot.gain.setTargetAtTime(level * 0.9, ctx.currentTime, 0.3);
    },
    // Trail Days: a string band (banjo rolls over a walking bass), the murmur of a crowd, and a drum circle. Levels 0..1.
    fest(music, crowd, drums) {
      if (!ctx) return;
      const now = ctx.currentTime;
      if (!this._cr) { if (!crowd) return; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; s.playbackRate.value = 1.25; f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = 0.8; f2.type = 'lowpass'; f2.frequency.value = 1700; g.gain.value = 0; s.connect(f).connect(f2).connect(g).connect(master); s.start(); this._cr = g; }
      this._cr.gain.setTargetAtTime(crowd * (0.24 + 0.07 * Math.sin(now * 0.9)), now, 0.4);
      if (crowd > 0.5 && Math.random() < 0.006) tone(700 + Math.random() * 500, 1100 + Math.random() * 500, 0.35, 0.02, 'triangle', 0, Math.random() * 1.6 - 0.8);      // a whoop
      if (!music && !drums) { this._nx = 0; return; }
      if (!this._nx || this._nx < now) { this._nx = now + 0.05; this._k = this._k || 0; }
      const B = 0.118, CH = [[196, 247, 294], [196, 247, 294], [262, 330, 392], [196, 247, 294], [220, 277, 330], [294, 370, 440], [196, 247, 294], [294, 370, 220]], ROLL = [0, 1, 2, 0, 1, 2, 0, 2];
      while (this._nx < now + 0.2) {
        const k = this._k++, d = this._nx - now, bar = Math.floor(k / 16) % 8, c = CH[bar], q = k % 8;
        if (music > 0.02) { const f = c[ROLL[q]] * (q === 2 || q === 7 ? 2 : 1); tone(f * 2, f * 1.995, 0.16, 0.05 * music, 'sawtooth', d, 0.25); tone(f * 2, f * 2, 0.3, 0.045 * music, 'triangle', d, 0.25); if (q % 4 === 0) tone(c[q ? 2 : 0] / 2, c[q ? 2 : 0] / 2 * 0.99, 0.34, 0.15 * music, 'triangle', d, -0.2); if (q % 4 === 2) for (const n of c) tone(n * 1.5, n * 1.5, 0.09, 0.022 * music, 'square', d, -0.35); if (k % 32 > 15 && k % 4 === 0) { const m = c[(k >> 2) % 3] * 4; tone(m, m * 1.002, 0.42, 0.024 * music, 'sawtooth', d, 0.05); } }
        if (drums > 0.02) { const p = [1, 0, 0.5, 0.35, 0.9, 0, 0.6, 0.4][q] * (0.7 + Math.random() * 0.4); if (p) { tone(q % 4 ? 190 : 105, q % 4 ? 120 : 58, 0.2, 0.17 * p * drums, 'sine', d, q % 3 * 0.3 - 0.3); if (q % 2 && Math.random() < 0.6) tone(420, 260, 0.07, 0.05 * drums, 'triangle', d, 0.4); } }
        this._nx += B;
      }
    },
    rush(k) {                                                  // the wind past a diving bird, 0..1
      if (!ctx || (!this._ru && k < 0.02)) return;
      if (!this._ru) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.55; g.gain.value = 0; s.connect(f).connect(g).connect(master); s.start(); this._ru = [f, g]; }
      if (Math.abs(k - (this._rk || 0)) < 0.004) return; this._rk = k; this._ru[0].frequency.setTargetAtTime(260 + k * 1150, ctx.currentTime, 0.12); this._ru[1].gain.setTargetAtTime(k * k * 0.75, ctx.currentTime, 0.12);
    },
    whoomp() { if (ctx) { tone(74, 26, 1.1, 0.5, 'sine'); burst(420, 0.5, 0.5, 0.45); } },
    thanks() { if (ctx) [[784, 0], [1174.7, 0.16]].forEach(([f, d]) => { const t = ctx.currentTime + 0.03 + d; for (const [k, v] of [[1, 0.05], [2.76, 0.012]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f * k; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1 / k); o.connect(g).connect(master); o.start(t); o.stop(t + 1.2); } }); },      // two small bells: somebody donated
    rattle() { if (ctx) for (let i = 0; i < 34; i++) { const t = ctx.currentTime + i * 0.024, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = 'highpass'; f.frequency.value = 5200; const v = 0.5 * Math.min(1, i / 5) * (1 - i / 36); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.018); s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 2, 0.02); } },
    thud(v = 1) { if (ctx) { burst(140, 0.7, 0.35, 0.8 * v); tone(90, 40, 0.3, 0.35 * v, 'sine'); } },
    // spirit trials: 0 = a trial done, 1 = the light gathers, 2 = the animal comes
    fanfare(k) {
      this.start(); if (!ctx || !on) return; const bell = (f, d, v = 0.16, l = 1.5) => { tone(f, f, l, v, 'sine', d, 0); tone(f * 2.01, f * 2, l * 0.6, v * 0.35, 'triangle', d, 0.2); tone(f * 3.02, f * 3, l * 0.35, v * 0.16, 'sine', d, -0.2); };
      if (k === 1) { for (let i = 0; i < 14; i++) bell(196 * Math.pow(2, [0, 3, 7, 10, 12][i % 5] / 12 + Math.floor(i / 5)), i * 0.19, 0.03 + i * 0.006, 0.9); tone(55, 110, 2.7, 0.16, 'sine'); return; }
      if (k === 2) { for (const f of [196, 293.7, 392, 493.9, 587.3, 784]) bell(f, 0, 0.12, 3.2); tone(98, 49, 2.2, 0.4, 'sine'); burst(3000, 0.4, 1.2, 0.18); [783.99, 987.77, 1174.7, 1567.98].forEach((f, i) => bell(f, 0.5 + i * 0.13, 0.08, 1.8)); return; }
      [392, 523.25, 659.25, 783.99].forEach((f, i) => bell(f, 0.38 + i * 0.09, i === 3 ? 0.17 : 0.12, i === 3 ? 2 : 0.9));
    },
    fall() { if (ctx) { burst(900, 0.5, 0.25, 0.4); burst(400, 0.6, 0.4, 0.5); } },
    drip() { if (ctx) tone(1500 + Math.random() * 1400, 700, 0.07, 0.03 + Math.random() * 0.03, 'sine', 0, Math.random() * 1.2 - 0.6); },
    step(rocky, wet = 0, snow = 0, run = false) { if (!ctx) return; if (wet > 0.35 && Math.random() < wet * 0.8) burst(2600 + Math.random() * 2400, 0.6, 0.18, 0.22 * wet); if (snd?.step(snow > 0.35 ? 'snow' : rocky ? 'gravel' : 'leaf', run)) return; burst(rocky ? 1700 + Math.random() * 900 : 650 + Math.random() * 500, 0.8, rocky ? 0.09 : 0.14, rocky ? 0.3 : 0.45); },
    tick(dt, { night, open, fire, t, rain = 0, gustA = 0.5, windA = 0.3, water = 0, fall = 0, env = null }) {
      if (!ctx) return; if (on && snd && env) snd.tick(dt, { night, open, fire, rain, gust: gustA, wind: windA, water: Math.min(1, water), fall, ...env });
      const has = (n) => !!snd?.has(n), real = has('chickadee') || has('barredowl') || has('woodthrush') || has('crickets');
      rainG.gain.value = has('rain') ? 0 : rain * 0.42;
      waterG.gain.value += ((has('creek') || has('falls') ? 0 : water * 0.5) - waterG.gain.value) * Math.min(1, dt * 2); waterF.frequency.value = 1100 + fall * 1500;
      const gust = gustA;
      wind.gain.value = (0.05 + open * 0.28 + gust * 0.1 + windA * 0.1) * (has('windleaf') || has('windpine') || has('windopen') ? 0.12 : 1); windF.frequency.value = 320 + open * 500 + gust * 300 + windA * 150;
      if (real) { if (!has('fire')) { fireT -= dt; if (fire && fireT <= 0) { fireT = 0.04 + Math.random() * 0.18; burst(1200 + Math.random() * 3000, 3, 0.05, Math.random() * 0.35); } } return; }
      birdT -= dt;
      if (night < 0.3 && birdT <= 0 && rain < 0.2) {
        birdT = 0.8 + Math.random() * 4;
        const base = 2200 + Math.random() * 2400, pan = Math.random() * 1.6 - 0.8, n = 1 + (Math.random() * 5 | 0);
        for (let i = 0; i < n; i++) tone(base * (1 + Math.random() * 0.2), base * (0.75 + Math.random() * 0.5), 0.07 + Math.random() * 0.12, 0.035, 'sine', i * 0.15, pan);
      } else if (night > 0.8 && birdT <= 0) {
        birdT = 9 + Math.random() * 14;
        [0, 0.45, 0.7, 1.25].forEach((d) => tone(390, 330, 0.3, 0.06, 'sine', d, 0.4));      // barred owl
      }
      cricketT -= dt;
      if (night > 0.5 && cricketT <= 0) { cricketT = 0.5 + Math.random() * 0.25; for (let i = 0; i < 4; i++) tone(4300, 4250, 0.035, 0.012 * night, 'sine', i * 0.05, -0.5); }
      fireT -= dt;
      if (fire && fireT <= 0) { fireT = 0.04 + Math.random() * 0.18; burst(1200 + Math.random() * 3000, 3, 0.05, Math.random() * 0.35); }
    }
  };
}
