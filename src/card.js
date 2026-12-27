// The shareable stats card: a 1080x1350 picture with a hiker's name, how far they got and everything the game tracks.
import { say, per } from './units.js';
import { drawQR } from './qr.js';
export function drawStatsCard({ hero, name, line, mile, total, stateName, cells, extras, rank, url, badge }) {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1d3325'); bg.addColorStop(1, '#0b130e'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const HERO = 470;
  if (hero) {
    const k = Math.max(W / hero.width, HERO / hero.height), dw = hero.width * k, dh = hero.height * k;
    g.save(); g.beginPath(); g.rect(0, 0, W, HERO); g.clip(); g.drawImage(hero, (W - dw) / 2, (HERO - dh) / 2, dw, dh); g.restore();
  }
  const sh = g.createLinearGradient(0, HERO - 300, 0, HERO); sh.addColorStop(0, 'rgba(8,14,10,0)'); sh.addColorStop(1, 'rgba(8,14,10,.95)'); g.fillStyle = sh; g.fillRect(0, HERO - 300, W, 300);
  g.textAlign = 'center'; g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 16;
  let fs = 84; g.font = `700 ${fs}px Georgia, serif`; while (g.measureText(name).width > W - 120 && fs > 40) { fs -= 4; g.font = `700 ${fs}px Georgia, serif`; }
  g.fillStyle = '#f4efdc'; g.fillText(name, W / 2, HERO - 70);
  g.fillStyle = '#e0a560'; g.font = '600 34px Georgia, serif'; g.fillText(line, W / 2, HERO - 22);
  g.shadowBlur = 0;
  { const q = 246; if (drawQR(g, W - q - 24, 24, q, url)) { g.fillStyle = '#fff'; g.font = '600 26px Georgia, serif'; g.shadowBlur = 10; g.fillText('Scan to play', W - q / 2 - 24, 24 + q + 34); g.shadowBlur = 0; } }
  // progress along the trail
  const bx = 60, bw = W - 120, by = HERO + 54, f = Math.max(0, Math.min(1, mile / total));
  g.fillStyle = 'rgba(240,232,200,.14)'; rr(bx, by, bw, 26, 13); g.fill();
  const pg = g.createLinearGradient(bx, 0, bx + bw, 0); pg.addColorStop(0, '#6fbf6a'); pg.addColorStop(1, '#e0a560'); g.fillStyle = pg; rr(bx, by, Math.max(26, bw * f), 26, 13); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(bx + Math.max(13, bw * f), by + 13, 17, 0, 7); g.fill(); g.fillStyle = '#c4672c'; g.beginPath(); g.arc(bx + Math.max(13, bw * f), by + 13, 11, 0, 7); g.fill();
  g.fillStyle = '#f4efdc'; g.font = '700 46px Georgia, serif'; g.textAlign = 'left'; g.fillText(say(badge || `Mile ${mile.toFixed(1)}`), bx, by + 82);
  g.textAlign = 'right'; g.fillStyle = 'rgba(240,232,200,.7)'; g.font = '28px Georgia, serif'; g.fillText(`of ${(total * per('mi')).toFixed(1)} · ${Math.round(f * 100)}% · ${stateName}`, bx + bw, by + 80);
  if (rank) { g.textAlign = 'center'; g.fillStyle = '#f1d98c'; g.font = '600 30px Georgia, serif'; g.fillText(`🏆 #${rank.n} of ${rank.of.toLocaleString()} hikers on the leaderboard`, W / 2, by + 134); }
  // the numbers
  const cols = 3, gx = 60, gy = by + (rank ? 164 : 120), cw = (W - 120) / cols, chh = 124, rows = Math.ceil(cells.length / cols);
  g.textAlign = 'center';
  cells.forEach(([v, l, hot], i) => {
    const x = gx + (i % cols) * cw, y = gy + Math.floor(i / cols) * (chh + 10);
    g.fillStyle = hot ? 'rgba(224,165,96,.18)' : 'rgba(240,232,200,.07)'; rr(x + 7, y, cw - 14, chh, 18); g.fill();
    g.fillStyle = hot ? '#f1d98c' : '#f4efdc'; g.font = '700 48px Georgia, serif'; g.fillText(v, x + cw / 2, y + 66);
    g.fillStyle = 'rgba(240,232,200,.68)'; g.font = '23px Georgia, serif'; g.fillText(l, x + cw / 2, y + 102);
  });
  const ey = gy + rows * (chh + 10) + 26;
  if (extras.length) { g.fillStyle = 'rgba(240,232,200,.78)'; g.font = '25px Georgia, serif'; g.fillText(say(extras.join('  ·  ')), W / 2, ey, W - 100); }
  g.fillStyle = '#8fcf8a'; g.font = '600 31px Georgia, serif'; g.fillText('Play it free: ' + url.replace('https://', ''), W / 2, H - 36);
  return c;
}
