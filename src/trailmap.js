// A schematic map of the whole trail: the route, the part you have walked, towns, shelters and where you are now.
import * as D from './data.js';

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

export function drawTrailMap(cv, { s, dirN, shelters, towns, landmarks, states, startS, marks = [] }) {
  const R = route(), dpr = Math.min(2, window.devicePixelRatio || 1);
  const kx = Math.cos(((R.minLat + R.maxLat) / 2) * Math.PI / 180);
  const wUnits = (R.maxLon - R.minLon) * kx, hUnits = R.maxLat - R.minLat;
  const W = Math.min(window.innerWidth * 0.9, 460), pad = 26, sc = (W - pad * 2) / Math.max(wUnits, hUnits * 0.62);
  const H = Math.round(Math.min(window.innerHeight * 0.62, hUnits * sc + pad * 2));
  const scale = Math.min(sc, (H - pad * 2) / hUnits);
  const ox = (W - wUnits * scale) / 2;
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const g = cv.getContext('2d'); g.scale(dpr, dpr);
  const X = (lon) => ox + (lon - R.minLon) * kx * scale, Y = (lat) => pad + (R.maxLat - lat) * scale;
  const at = (m) => { const q = m * D.MI; return [X(D.lonAt(q)), Y(D.latAt(q))]; };
  g.fillStyle = 'rgba(8,16,10,.55)'; g.fillRect(0, 0, W, H);
  g.lineJoin = g.lineCap = 'round';
  const line = (a, b, col, w) => {
    g.beginPath(); let first = true;
    for (const [q, lat, lon] of R.pts) if (q >= a && q <= b) { first ? g.moveTo(X(lon), Y(lat)) : g.lineTo(X(lon), Y(lat)); first = false; }
    g.strokeStyle = col; g.lineWidth = w; g.stroke();
  };
  line(0, D.TOTAL_M, 'rgba(240,232,200,.35)', 4);
  const lo = Math.min(startS, s), hi = Math.max(startS, s);
  // one label per state, at the middle of its longest stretch
  g.font = '10px sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(240,232,200,.6)';
  const segs = {}, list = states.map(([m, name], i) => [m, name, i + 1 < states.length ? states[i + 1][0] : D.META.total]);
  for (const [m, name, e] of list) if (!segs[name] || e - m > segs[name][1] - segs[name][0]) segs[name] = [m, e];
  for (const name in segs) { const [m, e] = segs[name], [x, y] = at((m + e) / 2); g.fillText(name, x - 14, y + 3); }
  g.fillStyle = 'rgba(240,232,200,.4)';
  for (const h of shelters) { const [x, y] = at(h.m); g.fillRect(x - 0.6, y - 0.6, 1.4, 1.4); }
  g.fillStyle = '#9fd0ff';
  for (const t of towns) { const [x, y] = at(t.m); g.beginPath(); g.arc(x, y, 1.7, 0, 7); g.fill(); }
  line(lo, hi, '#8fe08a', 4);
  for (const [m] of landmarks) { const [x, y] = at(m); g.fillStyle = '#e8b45a'; g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x - 3, y + 2); g.lineTo(x + 3, y + 2); g.fill(); }
  const [sx, sy] = at(0), [ex, ey] = at(D.META.total);
  g.font = 'bold 11px sans-serif'; g.fillStyle = '#f4efdc'; g.textAlign = 'left';
  g.fillText('Springer', sx + 6, sy + 12); g.textAlign = 'right'; g.fillText('Katahdin', ex - 6, ey + 4);
  // real hikers you follow (blue) and players (green, gold for your group)
  marks.filter((q) => q.kind === 'player' && !q.mate).forEach((q) => { const [x, y] = [X(D.lonAt(q.s)), Y(D.latAt(q.s))]; g.fillStyle = 'rgba(160,240,170,.9)'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); });
  marks.filter((q) => q.kind === 'real' || q.mate).forEach((q) => { const [x, y] = [X(D.lonAt(q.s)), Y(D.latAt(q.s))], c = q.kind === 'real' ? '#4fc3ff' : '#ffd27a'; g.fillStyle = c; g.strokeStyle = '#0c1a22'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 5.5, 0, 7); g.fill(); g.stroke(); g.textAlign = x > W * 0.6 ? 'right' : 'left'; g.font = 'bold 12px sans-serif'; g.lineWidth = 3; g.strokeText(q.name, x + (x > W * 0.6 ? -10 : 10), y + 4); g.fillText(q.name, x + (x > W * 0.6 ? -10 : 10), y + 4); });
  // you are here
  const [px, py] = [X(D.lonAt(s)), Y(D.latAt(s))];
  g.fillStyle = 'rgba(255,90,60,.28)'; g.beginPath(); g.arc(px, py, 12, 0, 7); g.fill();
  g.fillStyle = '#ff5a3c'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(px, py, 5.5, 0, 7); g.fill(); g.stroke();
  g.textAlign = px > W * 0.6 ? 'right' : 'left'; g.fillStyle = '#fff'; g.font = 'bold 12px sans-serif';
  g.fillText('You are here', px + (px > W * 0.6 ? -12 : 12), py - 10);
}
