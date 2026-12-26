// Zooming and moving the trail map (the same file in all four trail games). A view is {z, x, y}: z = zoom (1 = the whole
// trail), x and y = how far the enlarged map is shifted, in screen pixels. trailmap.js draws whatever the view says.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const wholeView = () => ({ z: 1, x: 0, y: 0 });

// draw(view) paints and returns {W, H, max, me: [x, y] unzoomed}. Tap = closer, drag = move, pinch or wheel = zoom.
export function mapZoom(cv, draw) {
  const v = wholeView(); let M = draw(v), raf = 0, goal = null, queued = 0;
  const wrap = document.createElement('div'); wrap.className = 'mapWrap'; cv.replaceWith(wrap); wrap.append(cv);
  const bar = document.createElement('div'); bar.className = 'mapZoom'; wrap.append(bar);
  const btn = (txt, label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.title = label; b.setAttribute('aria-label', label); b.onclick = fn; bar.append(b); return b; };
  const fit = (q) => { q.z = clamp(q.z, 1, M.max); q.x = clamp(q.x, 0, M.W * (q.z - 1)); q.y = clamp(q.y, 0, M.H * (q.z - 1)); return q; };
  const paint = () => { queued = 0; if (!cv.isConnected) return; M = draw(v); inB.disabled = v.z >= M.max * 0.999; outB.disabled = allB.disabled = v.z <= 1.001; cv.style.cursor = v.z > 1.001 ? 'grab' : 'zoom-in'; };
  const later = () => { if (!queued) queued = requestAnimationFrame(paint); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; goal = null; };
  // the view at zoom z that keeps the map point under (px, py) at (tx, ty)
  const about = (from, z, px, py, tx = px, ty = py) => { z = clamp(z, 1, M.max); const k = z / from.z; return fit({ z, x: (from.x + px) * k - tx, y: (from.y + py) * k - ty }); };
  const glide = (to) => {
    stop(); goal = to; const a = { ...v }, t0 = performance.now(), ms = 260 + 90 * Math.abs(Math.log2(to.z / a.z));
    // the middle of the screen moves in a straight line on the map while the zoom changes evenly
    const mid = (q) => [(q.x + M.W / 2) / q.z, (q.y + M.H / 2) / q.z], A = mid(a), B = mid(to), same = Math.abs(to.z / a.z - 1) < 1e-3;
    const step = (now) => {
      if (!cv.isConnected) return stop();
      const p = clamp((now - t0) / ms, 0, 1), e = p * p * (3 - 2 * p), z = a.z * Math.pow(to.z / a.z, e), f = same ? e : (1 / a.z - 1 / z) / (1 / a.z - 1 / to.z);
      Object.assign(v, p < 1 ? fit({ z, x: (A[0] + (B[0] - A[0]) * f) * z - M.W / 2, y: (A[1] + (B[1] - A[1]) * f) * z - M.H / 2 }) : to); paint();
      if (p < 1) raf = requestAnimationFrame(step); else stop();
    };
    raf = requestAnimationFrame(step);
  };
  const base = () => goal || v;
  const zoomAt = (k, px, py) => glide(about(base(), base().z * k, px, py));
  const at = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * M.W / r.width, (e.clientY - r.top) * M.H / r.height]; };
  const inB = btn('＋', 'Zoom in', () => { base().z < 1.001 ? centre(3) : zoomAt(2, M.W / 2, M.H / 2); });
  const outB = btn('－', 'Zoom out', () => zoomAt(0.5, M.W / 2, M.H / 2));
  const centre = (z) => { z = clamp(z, 1, M.max); glide(fit({ z, x: M.me[0] * z - M.W / 2, y: M.me[1] * z - M.H / 2 })); };
  btn('📍', 'Show where I am', () => centre(Math.max(base().z, M.near)));
  const allB = btn('⤢', 'Whole trail', () => glide(wholeView()));

  // one finger or the mouse drags, two fingers pinch; a press that does not move is a tap
  let g = null;
  const begin = (pts) => { stop(); const n = pts.length; g = n ? { n, tap: n === 1 && !(g && g.n > 1) && !g?.many, many: n > 1 || g?.many, p: pts, x0: pts[0][0], y0: pts[0][1], t: performance.now() } : null; };
  const move = (pts, box) => {
    if (!g || pts.length !== g.n) return begin(pts);
    if (g.n > 1) {
      const gap = (q) => Math.max(12, Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1])), mid = (q) => [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2], a = mid(g.p), b = mid(pts);
      Object.assign(v, about(v, v.z * gap(pts) / gap(g.p), a[0], a[1], b[0], b[1]));
    } else {
      if (g.tap && Math.hypot(pts[0][0] - g.x0, pts[0][1] - g.y0) < 8) return;
      g.tap = false; const dx = pts[0][0] - g.p[0][0], dy = pts[0][1] - g.p[0][1];
      if (v.z <= 1.001 && box) { box.scrollTop -= dy; return; }       // the whole trail has nowhere to go: the panel scrolls instead (the finger keeps its place on the map)
      v.x -= dx; v.y -= dy; fit(v);
    }
    g.p = pts; later();
  };
  const tapped = () => { if (g?.tap && performance.now() - g.t < 500) { const [x, y] = g.p[0]; g = null; zoomAt(2.5, x, y); } };
  // Fingers are counted from e.targetTouches: iPhones sometimes never report a finger as lifted to pointer events.
  const fingers = (e) => [...e.targetTouches].slice(0, 2).map(at);
  cv.addEventListener('touchstart', (e) => { e.preventDefault(); begin(fingers(e)); }, { passive: false });
  cv.addEventListener('touchmove', (e) => { e.preventDefault(); move(fingers(e), cv.closest('.modal')); }, { passive: false });
  cv.addEventListener('touchend', (e) => { e.preventDefault(); if (!e.targetTouches.length) { tapped(); g = null; } else begin(fingers(e)); }, { passive: false });
  cv.addEventListener('touchcancel', () => { g = null; });
  cv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' || e.button) return; cv.setPointerCapture(e.pointerId); begin([at(e)]); });
  cv.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' || !g) return; move([at(e)]); if (!g.tap && v.z > 1.001) cv.style.cursor = 'grabbing'; });
  cv.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') return; tapped(); g = null; later(); });
  cv.addEventListener('pointercancel', () => { g = null; });
  cv.addEventListener('wheel', (e) => {
    if (v.z <= 1.001 && e.deltaY > 0) return;       // already the whole trail: the panel scrolls
    e.preventDefault(); stop(); const [x, y] = at(e), d = e.deltaY * (e.deltaMode === 1 ? 30 : 1);
    Object.assign(v, about(v, v.z * Math.exp(-clamp(d, -240, 240) * (e.ctrlKey ? 0.01 : 0.0022)), x, y)); later();
  }, { passive: false });
  paint();
  return { view: v, go: glide, centre };
}

// Names that never overlap: the first ones asked for win. put() returns whether there was room.
export function labeller(g, W, H) {
  const taken = [];
  const hit = (a) => taken.some((b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);
  return {
    block: (x, y, r) => taken.push([x - r, y - r, x + r, y + r]),
    keep: (...box) => taken.push(box),
    // any: a name that matters may also sit a line higher or lower
    put(text, x, y, { size = 11, bold = false, color = '#f4efdc', gap = 8, any = false } = {}) {
      if (x < -5 || y < -5 || x > W + 5 || y > H + 5) return false;
      g.font = `${bold ? 'bold ' : ''}${size}px sans-serif`; const w = g.measureText(text).width, h = size * 0.62;
      for (const dy of any ? [0, -size - 3, size + 3] : [0]) for (const side of x > W * 0.6 ? [-1, 1] : [1, -1]) {
        const l = side > 0 ? x + gap : x - gap - w, Y = y + dy, box = [l - 2, Y - h, l + w + 2, Y + h];
        if (l < 2 || l + w > W - 2 || Y - h < 0 || Y + h > H || hit(box)) continue;
        taken.push(box); g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = 'rgba(8,16,10,.85)'; g.strokeText(text, l, Y); g.fillStyle = color; g.fillText(text, l, Y); g.textBaseline = 'alphabetic'; return true;
      }
      return false;
    },
  };
}
