// The tabs of the ☰ menu, the same file in all four trail games. The tab you used last opens again (until the page is closed).
export function menuTabs(box) {
  const go = (k) => { box.querySelectorAll('[data-mt]').forEach((b) => { const on = b.dataset.mt === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); box.querySelectorAll('.mTab').forEach((p) => p.classList.toggle('on', p.dataset.tab === k)); box.scrollTop = 0; };
  box.querySelector('.mTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-mt]'); if (b) go(b.dataset.mt); });
  return go;
}
