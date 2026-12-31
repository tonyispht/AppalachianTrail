// Show FPS: a small counter on the left of the screen (owner's wish, 2026-12-27; the same file in all four trail games).
// Off until switched on in ☰ > Show FPS. The choice is shared by the four games on this device (localStorage 'trails-fps'), so it is never backed up or linked.
// Beside the count it says which graphics level is running, and (Auto) when the game picks it (owner's wish, 2026-12-31): label() gives that text, read anew at every count.
// It counts the pictures the browser really shows, twice a second, and does nothing at all while it is off.
const KEY = 'trails-fps', get = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
export function makeFps(sel, label = () => '') {
  const text = (n) => { const l = label(); return n + ' FPS' + (l ? ' · ' + l : ''); };
  let on = false, el = null, raf = 0, n = 0, from = 0;
  const frame = (t) => {
    raf = requestAnimationFrame(frame); if (!from || t - from > 3000) { from = t; n = 0; return; }      // just started, or back from another app
    n++; if (t - from >= 500) { el.textContent = text(Math.round(n * 1000 / (t - from))); from = t; n = 0; }
  };
  function set(v) {
    on = !!v; sel.value = on ? '1' : '0'; cancelAnimationFrame(raf); raf = from = n = 0;
    if (on && !el) { el = document.createElement('div'); el.id = 'fps'; el.setAttribute('aria-hidden', 'true'); document.body.append(el); }
    if (el) { el.hidden = !on; el.textContent = text('…'); } if (on) raf = requestAnimationFrame(frame);
  }
  sel.onchange = () => { try { localStorage.setItem(KEY, sel.value); } catch { /* private window: works until the page closes */ } set(sel.value === '1'); };
  addEventListener('storage', (e) => { if (e.key === KEY) set(get()); }); set(get());
}
