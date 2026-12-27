// A ✕ at the top of every panel that has its way out at the bottom, the same file in all four trail games. It stays in sight while the panel scrolls and presses the panel's own
// button, so whatever that one does still happens. A new panel gets it by itself if its button has data-close or data-s="close".
const OUT = '[data-close],[data-s="close"],[data-s="bedok"]';
export function closeCrosses() {
  const fix = (box) => {
    if (box.id === 'menu') return; const out = box.querySelector(OUT), x = box.querySelector(':scope > .topX'); if (!out) { x?.remove(); return; } if (x) { if (box.firstElementChild !== x) box.prepend(x); return; }
    const b = document.createElement('button'); b.type = 'button'; b.className = 'topX'; b.textContent = '✕'; b.setAttribute('aria-label', 'Close'); b.onclick = (e) => { e.stopPropagation(); const all = box.querySelectorAll(OUT); all[all.length - 1]?.click(); }; box.prepend(b);
  };
  for (const box of document.querySelectorAll('.modal')) { fix(box); new MutationObserver(() => fix(box)).observe(box, { childList: true }); }
}

// A tap beside the open panel closes it too (owner's wish, 2026-12-27): the ☰ menu and every panel with a ✕. That tap does nothing else, so no button or animal behind it is pressed by
// accident. A drag closes nothing, a panel that waits for an answer stays, and while you are typing the first tap only puts the keyboard away. Things lying above the panel work as always.
const LAYER = 5; let tap = null, eat = 0;
const opened = () => [...document.querySelectorAll('.modal:not(.hidden)')].filter((b) => b.id === 'menu' || b.querySelector(':scope > .topX')).pop();
const beside = (el, box) => { if (!el?.closest || el.closest('.modal')) return false; for (let p = el; p && p !== document.body; p = p.parentElement) if (+getComputedStyle(p).zIndex >= LAYER) return false; return !!box; };
const stop = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
addEventListener('pointerdown', (e) => { if (tap || !e.isPrimary || e.button > 0) return; const box = opened(); if (!beside(e.target, box)) return; tap = { id: e.pointerId, box, x: e.clientX, y: e.clientY, far: 0 }; stop(e); }, { capture: true, passive: false });
addEventListener('pointermove', (e) => { if (tap?.id !== e.pointerId) return; tap.far = Math.max(tap.far, Math.hypot(e.clientX - tap.x, e.clientY - tap.y)); e.stopImmediatePropagation(); }, true);
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, (e) => {
  if (tap?.id !== e.pointerId) return; const { box, far } = tap; tap = null; stop(e); eat = performance.now() + 450; if (ev !== 'pointerup' || far > 14 || box.classList.contains('hidden')) return;
  const a = document.activeElement; if (box.contains(a) && a.matches('textarea,input:not([type=range],[type=checkbox],[type=radio],[type=button])')) { a.blur(); return; }
  (box.id === 'menu' ? box.querySelector('.mX') : box.querySelector(':scope > .topX'))?.click();
}, true);
addEventListener('click', (e) => { if (e.isTrusted && performance.now() < eat) { eat = 0; stop(e); } }, true);
