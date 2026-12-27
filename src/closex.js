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
