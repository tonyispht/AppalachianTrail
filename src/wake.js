// When do you want to get up? The alarm on the "A night at..." card, and the choice after paying for a bed in town. Same file in all four trail games.
// The choice is kept in cfg.wake: one of the PRESETS (they follow the sun through the year) or { at: hour } for a time set with - and +.
const PRESETS = [['early', '🌌', 'Before dawn', -1.5], ['sun', '🌅', 'Sunrise', 0], ['up', '☀️', 'Morning', 0.7], ['late', '😴', 'Sleep in', 3.5]];
const LEAST = 3, STEP = 0.5, FULL = 7;                       // shortest sleep, one tap of - or +, and the sleep that rests you fully (hours)
const day = (h) => ((h % 24) + 24) % 24, quarter = (h) => Math.round(h * 4) / 4;
const span = (h) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };

const alarm = (cfg, rise) => { const w = cfg.wake; if (w && Number.isFinite(w.at)) return day(w.at); return day(quarter(rise + (PRESETS.find((p) => p[0] === w) || PRESETS[2])[3])); };
/** hours of sleep until the alarm: the next time the clock shows it, but never less than LEAST away */
export const sleepHours = (cfg, now, rise) => { let h = day(alarm(cfg, rise) - now); if (h < LEAST - 1e-6) h += 24; return h; };
/** 0..1, how much of a night's rest that much sleep gives */
export const restOf = (hours) => Math.min(1, hours / FULL);

/** puts the alarm above the button in the camp card. onset(hours) runs at once and after every change */
export function wakeRow(before, { cfg, now, rise, clock, real, onset }) {
  const el = document.createElement('div'); el.className = 'wake'; el.id = 'wakeRow';
  const draw = () => {
    const h = sleepHours(cfg, now, rise), on = typeof cfg.wake === 'object' && cfg.wake ? '' : cfg.wake || 'up';
    el.innerHTML = `<div class="wakeSet"><button data-w="-" aria-label="Wake up earlier">−</button><div>⏰ Wake at <b>${clock(day(now + h) + 1e-6)}</b><small>${span(h)} of sleep${real && h < FULL ? ' · a short night, less rest' : ''}</small></div><button data-w="+" aria-label="Wake up later">+</button></div>
      <div class="wakePre">${PRESETS.map(([k, i, n]) => `<button data-w="${k}" class="${on === k ? 'on' : ''}" aria-pressed="${on === k}">${i}<br>${n}</button>`).join('')}</div>`;
    onset(h);
  };
  el.addEventListener('click', (e) => {
    const w = e.target.closest('[data-w]')?.dataset.w; if (!w) return;
    if (w === '-' || w === '+') {
      const h = sleepHours(cfg, now, rise), at = now + h, next = w === '+' ? Math.floor(at / STEP + 1 + 1e-6) * STEP : Math.ceil(at / STEP - 1 - 1e-6) * STEP;
      if (next - now < LEAST || next - now >= LEAST + 24) return;      // as early or as late as it goes
      cfg.wake = { at: day(next) };
    } else cfg.wake = w;
    draw();
  });
  // turning in at 2 am with a 3 am alarm would mean sleeping round the clock: start from a morning that is nearer, if there is one
  if (sleepHours(cfg, now, rise) > 18) { const k = ['up', 'late'].find((w) => sleepHours({ wake: w }, now, rise) <= 18); if (k) cfg.wake = k; }
  before.parentNode.insertBefore(el, before); draw();
  return el;
}

/** what you wake up to, when it is not an ordinary morning; '' leaves the usual line */
export function wakeSay(hour, rise) {
  const d = day(hour - rise + 12) - 12;
  if (d < -0.6 || d > 11) return 'The alarm goes off in the dark. Headlamp on, stars still out, and the trail to yourself.';
  if (d > 2.4) return 'You slept in. The sun is high, everyone else is long gone, and you do not mind at all.';
  return '';
}

/** beds in town: [button, hour] */
export const BED_TIMES = [['🌌 4:30 am, out before anyone is up', 4.5], ['🌅 6:00 am, an early start', 6], ['☀️ 7:30 am, in time for breakfast', 7.5], ['😴 9:00 am, sleep in', 9], ['🛌 11:00 am, right up to checkout', 11]];
