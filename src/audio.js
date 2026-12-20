// All sound is synthesised: wind, birds, crickets, footsteps, campfire.
export function makeAudio() {
  let ctx, master, wind, windF, noise, rainG, waterG, waterF, birdT = 1, cricketT = 0, fireT = 0, on = true;
  function start() {
    if (ctx) { ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = on ? 0.7 : 0; master.connect(ctx.destination);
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
  function burst(freq, q, dur, vol) {
    const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 2, dur + 0.02);
  }
  return {
    start,
    toggle() { on = !on; if (master) master.gain.value = on ? 0.7 : 0; return on; },
    get on() { return on; },
    thunder(delay = 0) {                                       // a low roll that fades away
      if (!ctx) return;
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
    thud(v = 1) { if (ctx) { burst(140, 0.7, 0.35, 0.8 * v); tone(90, 40, 0.3, 0.35 * v, 'sine'); } },
    fall() { if (ctx) { burst(900, 0.5, 0.25, 0.4); burst(400, 0.6, 0.4, 0.5); } },
    drip() { if (ctx) tone(1500 + Math.random() * 1400, 700, 0.07, 0.03 + Math.random() * 0.03, 'sine', 0, Math.random() * 1.2 - 0.6); },
    step(rocky, wet = 0) { if (!ctx) return; if (wet > 0.35 && Math.random() < wet * 0.8) burst(2600 + Math.random() * 2400, 0.6, 0.18, 0.22 * wet); burst(rocky ? 1700 + Math.random() * 900 : 650 + Math.random() * 500, 0.8, rocky ? 0.09 : 0.14, rocky ? 0.3 : 0.45); },
    tick(dt, { night, open, fire, t, rain = 0, gustA = 0.5, windA = 0.3, water = 0, fall = 0 }) {
      if (!ctx) return;
      rainG.gain.value = rain * 0.42;
      waterG.gain.value += (water * 0.5 - waterG.gain.value) * Math.min(1, dt * 2); waterF.frequency.value = 1100 + fall * 1500;
      const gust = gustA;
      wind.gain.value = 0.05 + open * 0.28 + gust * 0.1 + windA * 0.1; windF.frequency.value = 320 + open * 500 + gust * 300 + windA * 150;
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
