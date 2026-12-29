// A schematic map of the whole trail: the route, the part you have walked, towns, shelters and where you are now.
import * as D from './data.js';
import { mapZoom, labeller } from './mapzoom.js';

let cache = null;
function route() {
  if (cache) return cache;
  const n = 700, pts = [];
  let minLat = 99, maxLat = -99, minLon = 99, maxLon = -99;
  for (let i = 0; i <= n; i++) {
    const s = D.TOTAL_M * i / n, lat = D.latAt(s), lon = D.lonAt(s);
    pts.push([s, lat, lon]);
    minLat = Math.min(minLat, lat); maxLat = Math.max(maxLat, lat); minLon = Math.min(minLon, lon); maxLon = Math.max(maxLon, lon);
  }
  return (cache = { pts, minLat, maxLat, minLon, maxLon });
}

// Puts the map in the page with zooming (mapzoom.js): tap, pinch, wheel, drag and the buttons beside it.
export const openTrailMap = (cv, data) => mapZoom(cv, (v) => drawTrailMap(cv, data, v));

export function drawTrailMap(cv, { s, dirN, shelters, towns, landmarks, states, startS, walked = [], section, metric, marks = [] }, v = { z: 1, x: 0, y: 0 }) {
  const R = route(), dpr = Math.min(2, window.devicePixelRatio || 1);
  const kx = Math.cos(((R.minLat + R.maxLat) / 2) * Math.PI / 180);
  const wUnits = (R.maxLon - R.minLon) * kx, hUnits = R.maxLat - R.minLat;
  const W = Math.min((cv.closest('.modal')?.clientWidth || 496) - 36, 460), pad = 26, sc = (W - pad * 2) / Math.max(wUnits, hUnits * 0.62);
  const H = Math.round(Math.min(window.innerHeight * 0.62, hUnits * sc + pad * 2));
  const scale = Math.min(sc, (H - pad * 2) / hUnits);
  const ox = (W - wUnits * scale) / 2;
  const Z = v.z, cw = Math.round(W * dpr), ch = Math.round(H * dpr); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; } cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const X = (lon) => (ox + (lon - R.minLon) * kx * scale) * Z - v.x, Y = (lat) => (pad + (R.maxLat - lat) * scale) * Z - v.y;
  const at = (m) => { const q = m * D.MI; return [X(D.lonAt(q)), Y(D.latAt(q))]; };
  g.fillStyle = 'rgba(8,16,10,.55)'; g.fillRect(0, 0, W, H);
  g.lineJoin = g.lineCap = 'round';
  // close up: pixels per mile, bigger signs, and which names there is room for
  const ppm = scale * Z / 69, big = Math.min(2.6, 1 + Math.log2(Z) * 0.32), close = Z > 1.6, seen = (x, y, m = 12) => x > -m && y > -m && x < W + m && y < H + m, L = labeller(g, W, H);
  const line = (a, b, col, w) => {
    // the real bends are drawn in only where the map is looking
    g.beginPath(); let pen = false; const P = R.pts, edge = 30 + 4 * ppm, put = (q) => { const x = X(D.lonAt(q)), y = Y(D.latAt(q)); pen ? g.lineTo(x, y) : g.moveTo(x, y); pen = true; };
    for (let i = 0; i + 1 < P.length; i++) {
      const q0 = Math.max(a, P[i][0]), q1 = Math.min(b, P[i + 1][0]); if (q1 <= q0) continue;
      const x0 = X(P[i][2]), y0 = Y(P[i][1]), x1 = X(P[i + 1][2]), y1 = Y(P[i + 1][1]);
      if (Math.max(x0, x1) < -edge || Math.max(y0, y1) < -edge || Math.min(x0, x1) > W + edge || Math.min(y0, y1) > H + edge) { pen = false; continue; }
      const n = Math.min(160, Math.ceil((q1 - q0) / D.MI * ppm / 3)) || 1; if (!pen) put(q0); for (let k = 1; k <= n; k++) put(q0 + (q1 - q0) * k / n);
    }
    g.strokeStyle = col; g.lineWidth = w; g.stroke();
  };
  line(0, D.TOTAL_M, 'rgba(240,232,200,.35)', 4);
  if (section) line(section[0] * D.MI, section[1] * D.MI, 'rgba(255,210,122,.8)', 6);      // a section hike: the stretch you are out to walk
  const lo = Math.min(startS, s), hi = Math.max(startS, s);
  // one label per state, at the middle of its longest stretch
  g.font = '10px sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(240,232,200,.6)';
  const segs = {}, list = states.map(([m, name], i) => [m, name, i + 1 < states.length ? states[i + 1][0] : D.META.total]);
  for (const [m, name, e] of list) if (!segs[name] || e - m > segs[name][1] - segs[name][0]) segs[name] = [m, e];
  for (const name in segs) { const [m, e] = segs[name], [x, y] = at((m + e) / 2); g.fillText(name, x - 14, y + 3); }
  g.fillStyle = 'rgba(240,232,200,.4)';
  for (const h of shelters) { const [x, y] = at(h.m), w = close ? 1.6 * big : 1.4; if (seen(x, y)) g.fillRect(x - (close ? w / 2 : 0.6), y - (close ? w / 2 : 0.6), w, w); }
  g.fillStyle = '#9fd0ff';
  for (const t of towns) { const [x, y] = at(t.m); g.beginPath(); if (!seen(x, y)) continue; g.arc(x, y, 1.7 * big, 0, 7); g.fill(); }
  for (const [a, b] of walked) line(Math.min(a, b) * D.MI, Math.max(a, b) * D.MI, '#8fe08a', 4);
  line(lo, hi, '#8fe08a', 4);
  for (const [m] of landmarks) { const [x, y] = at(m); g.fillStyle = '#e8b45a'; g.beginPath(); g.moveTo(x, y - 4 * big); g.lineTo(x - 3 * big, y + 2 * big); g.lineTo(x + 3 * big, y + 2 * big); g.fill(); }
  const [sx, sy] = at(0), [ex, ey] = at(D.META.total);
  g.font = 'bold 11px sans-serif'; g.fillStyle = '#f4efdc'; g.textAlign = 'left';
  if (!close) { g.fillText('Springer', sx + 6, sy + 12); g.textAlign = 'right'; g.fillText('Katahdin', ex - 6, ey + 4); }
  if (close) {
    const [ux, uy] = [X(D.lonAt(s)), Y(D.latAt(s))]; L.block(ux, uy, 11); L.keep(W - 52, H - 196, W, H);      // you, and the buttons
    L.put('You are here', ux, uy, { size: 12, bold: true, color: '#fff', gap: 16, any: true });
    for (const q of marks) if (q.kind === 'real' || q.mate) { const x = X(D.lonAt(q.s)), y = Y(D.latAt(q.s)), by = Math.hypot(x - ux, y - uy) < 26; L.put(q.name, x, by ? uy + 26 : y, { size: 12, bold: true, color: q.kind === 'real' ? '#4fc3ff' : '#ffd27a', gap: by ? 4 : 11, any: true });      // beside you: the name goes under your own dot, not behind it
      if (seen(x, y)) L.block(x, y, 7); }
    for (const [m, name] of landmarks) L.put(name, ...at(m), { size: 12, bold: true, color: '#ffd793', gap: 5 + 3 * big });
    if (ppm > 2.5) for (const q of towns) L.put(q.name.replace(/ \(.*/, ''), ...at(q.m), { color: '#bfe0ff', gap: 5 + 2 * big });
    if (ppm > 7) for (const h of shelters) L.put(h.n, ...at(h.m), { size: 10.5, color: 'rgba(240,232,200,.92)' });
    // mile (or km) marks as far apart as reads well
    const u = metric ? 1 / 1.609344 : 1, every = [1, 2, 5, 10, 25, 50, 100, 250, 500].find((q) => q * u * ppm > 62) || 500;
    for (let q = every; q * u < D.META.total; q += every) { const [x, y] = at(q * u); if (!seen(x, y)) continue; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 1.5, 0, 7); g.fill(); L.put(`${q.toLocaleString('en-US')} ${metric ? 'km' : 'mi'}`, x, y, { size: 10, color: 'rgba(255,255,255,.72)' }); }
  }
  // real hikers you follow (blue) and players (green, gold for your group; a gold ring = where a friend who is not on now stopped)
  marks.filter((q) => q.kind === 'player' && !q.mate).forEach((q) => { const [x, y] = [X(D.lonAt(q.s)), Y(D.latAt(q.s))]; g.fillStyle = 'rgba(160,240,170,.9)'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); });
  marks.filter((q) => q.kind === 'real' || q.mate).forEach((q) => { const [x, y] = [X(D.lonAt(q.s)), Y(D.latAt(q.s))], c = q.kind === 'real' ? '#4fc3ff' : '#ffd27a'; g.fillStyle = q.away ? '#0c1a22' : c; g.strokeStyle = q.away ? c : '#0c1a22'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, q.away ? 4.5 : 5.5, 0, 7); g.fill(); g.stroke(); g.fillStyle = c; g.strokeStyle = '#0c1a22'; if (close) return; g.textAlign = x > W * 0.6 ? 'right' : 'left'; g.font = 'bold 12px sans-serif'; g.lineWidth = 3; g.strokeText(q.name, x + (x > W * 0.6 ? -10 : 10), y + 4); g.fillText(q.name, x + (x > W * 0.6 ? -10 : 10), y + 4); });
  // you are here
  const [px, py] = [X(D.lonAt(s)), Y(D.latAt(s))];
  g.fillStyle = 'rgba(255,90,60,.28)'; g.beginPath(); g.arc(px, py, 12, 0, 7); g.fill();
  g.fillStyle = '#ff5a3c'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(px, py, 5.5, 0, 7); g.fill(); g.stroke();
  if (!close) { g.textAlign = px > W * 0.6 ? 'right' : 'left'; g.fillStyle = '#fff'; g.font = 'bold 12px sans-serif';
    g.fillText('You are here', px + (px > W * 0.6 ? -12 : 12), py - 10); }
  return { W, H, max: Math.max(8, 60 / (scale / 69)), near: Math.max(6, 9 / (scale / 69)), me: [(px + v.x) / Z, (py + v.y) / Z] };
}
