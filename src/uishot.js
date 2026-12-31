// The buttons, bars and texts as they stand on the screen, painted onto a picture of the 3D view, for problem reports (owner's wish, 2026-12-31: "the screenshots should show the user's interface").
// The same file in all four trail games. A page cannot photograph itself, so every visible box, text, picture and drawing is painted again at the place where the browser shows it.
// Read at once (nothing is awaited), because the menu opens right after.
const SKIP = new Set(['SCRIPT', 'STYLE', 'LINK', 'META', 'TEMPLATE', 'NOSCRIPT', 'VIDEO', 'IFRAME', 'HEAD']), clear = (c) => !c || c === 'transparent' || /, 0\)$/.test(c), num = (v) => parseFloat(v) || 0;
export function paintUi(c) {
  // sharp enough to read: a game that draws at a low resolution still gets a readable interface
  { const q = Math.min(2, 1400 / Math.max(innerWidth, innerHeight)), w = Math.round(innerWidth * q); if (c.width < w) { const b = document.createElement('canvas'); b.width = w; b.height = Math.round(innerHeight * q); b.getContext('2d').drawImage(c, 0, 0, b.width, b.height); c = b; } }
  const g = c.getContext('2d'), k = c.width / innerWidth, W = innerWidth, H = innerHeight, t0 = performance.now(); let n = 0;
  g.save(); g.scale(k, c.height / innerHeight); g.textBaseline = 'middle';
  const box = (r, q) => { const a = Math.min(q, r.width / 2, r.height / 2); g.beginPath(); if (g.roundRect) g.roundRect(r.left, r.top, r.width, r.height, Math.max(0, a)); else g.rect(r.left, r.top, r.width, r.height); };
  // a gradient is painted with its own colors from top to bottom, or left to right
  const grad = (r, s) => { const m = s.match(/rgba?\([^)]+\)/g); if (!/linear-gradient/.test(s) || !m) return null; const right = /to right|90deg/.test(s), q = g.createLinearGradient(r.left, r.top, right ? r.right : r.left, right ? r.top : r.bottom); m.forEach((x, i) => q.addColorStop(m.length > 1 ? i / (m.length - 1) : 0, x)); return q; };
  const words = (node, s, z) => {
    const t = node.data; if (!t.trim()) return; const R = document.createRange(), px = num(s.fontSize) * z; if (px < 3) return; g.font = `${s.fontStyle} ${s.fontWeight} ${px}px ${s.fontFamily}`; g.fillStyle = s.color; const sh = s.textShadow !== 'none' && s.textShadow.match(/rgba?\([^)]+\)/); g.shadowColor = sh ? sh[0] : 'transparent'; g.shadowBlur = sh ? 3 * k : 0;
    for (const m of t.matchAll(/\S+/g)) { R.setStart(node, m.index); R.setEnd(node, m.index + m[0].length); const q = R.getClientRects()[0]; if (!q || q.width < 1 || q.right < 0 || q.left > W || q.bottom < 0 || q.top > H) continue; const w = s.textTransform === 'uppercase' ? m[0].toUpperCase() : m[0]; g.fillText(w, q.left, q.top + q.height / 2 + px * 0.04, q.width + 1); }
    g.shadowColor = 'transparent'; g.shadowBlur = 0;
  };
  const draw = (e, alpha) => {
    if (n++ > 1500 || performance.now() - t0 > 160 || SKIP.has(e.tagName)) return; const s = getComputedStyle(e); if (s.display === 'none') return; const o = alpha * num(s.opacity); if (o < 0.03) return;
    const r = e.getBoundingClientRect(), seen = s.visibility !== 'hidden' && r.width > 0.5 && r.height > 0.5 && r.right > 0 && r.left < W && r.bottom > 0 && r.top < H, z = e.currentCSSZoom || 1; let cut = false; if (e.tagName === 'CANVAS' && r.width > W * 0.9 && r.height > H * 0.9) return;      // the 3D view itself is there already
    if (seen) {
      g.globalAlpha = Math.min(1, o); const q = /%/.test(s.borderTopLeftRadius) ? num(s.borderTopLeftRadius) / 100 * Math.min(r.width, r.height) : num(s.borderTopLeftRadius) * z;
      if (!clear(s.backgroundColor)) { box(r, q); g.fillStyle = s.backgroundColor; g.fill(); } const G = s.backgroundImage !== 'none' && grad(r, s.backgroundImage); if (G) { box(r, q); g.fillStyle = G; g.fill(); }
      const b = num(s.borderTopWidth) * z; if (b > 0.2 && s.borderTopStyle !== 'none' && !clear(s.borderTopColor)) { box({ left: r.left + b / 2, top: r.top + b / 2, width: r.width - b, height: r.height - b }, q); g.lineWidth = b; g.strokeStyle = s.borderTopColor; g.stroke(); }
      if (e.tagName === 'CANVAS' || (e.tagName === 'IMG' && e.complete && e.naturalWidth)) { try { g.drawImage(e, r.left, r.top, r.width, r.height); } catch { /* not ready */ } }
      if (e.tagName === 'SELECT' || (e.tagName === 'INPUT' && !/range|checkbox|radio|password|email/.test(e.type))) { const t = e.tagName === 'SELECT' ? e.selectedOptions[0]?.textContent : e.value; if (t) { g.font = `${num(s.fontSize) * z}px ${s.fontFamily}`; g.fillStyle = s.color; g.fillText(t, r.left + 8, r.top + r.height / 2, r.width - 16); } }
      if (e.tagName === 'INPUT' && e.type === 'range') { const f = (e.value - (e.min || 0)) / ((e.max || 100) - (e.min || 0)) || 0, y = r.top + r.height / 2; g.fillStyle = '#ffffff40'; g.fillRect(r.left, y - 2, r.width, 4); g.fillStyle = '#ff7a5c'; g.fillRect(r.left, y - 2, r.width * f, 4); g.beginPath(); g.arc(r.left + r.width * f, y, 7, 0, 7); g.fill(); }
      if (/hidden|auto|scroll|clip/.test(s.overflowX + s.overflowY) && e.childNodes.length) { cut = true; g.save(); box(r, q); g.clip(); }
    }
    if (e.tagName !== 'SELECT' && e.tagName !== 'CANVAS') for (const x of e.childNodes) { if (x.nodeType === 3) { if (seen) { g.globalAlpha = Math.min(1, o); words(x, s, z); } } else if (x.nodeType === 1) draw(x, o); }
    if (cut) g.restore();
  };
  // what lies on top is painted last
  const L = [...document.body.children].map((e, i) => ({ e, i, z: SKIP.has(e.tagName) ? 0 : num(getComputedStyle(e).zIndex) })).sort((a, b) => a.z - b.z || a.i - b.i); for (const { e } of L) draw(e, 1);
  g.restore(); return c;
}
