// The drawn bear hang, for where no real tree fits (the real one is in campgames.js). Same file for every trail.
// It answers with q, 0 to 1: how well the food is put away. Nothing here touches the hike.
const CSS = '#mini{position:fixed;inset:0;z-index:12;background:rgba(6,10,8,.94);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:10px;box-sizing:border-box;color:#f3efe2;font:14px system-ui,sans-serif;text-align:center}#mini h2{margin:0;font:600 20px Georgia,serif}#mini p{margin:0;max-width:560px;font-size:13px;line-height:1.35;min-height:2.7em}#mini canvas{width:min(94vw,560px,calc((100vh - 220px)*1.25));aspect-ratio:5/4;border-radius:12px;touch-action:none;cursor:crosshair;display:block}#mini .row{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}#mini button{min-height:44px;padding:8px 16px;font:600 14px system-ui,sans-serif;color:#fff;border-radius:12px;border:1px solid rgba(255,255,255,.35);background:rgba(60,80,50,.8)}#mini button.primary{background:#6c8434}#mini button:disabled{opacity:.4}';
const W = 700, H = 560, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
function open(title, say, buttons, onKey) {
  document.getElementById('mini')?.remove(); if (!document.getElementById('miniCss')) { const s = document.createElement('style'); s.id = 'miniCss'; s.textContent = CSS; document.head.append(s); }
  const el = document.createElement('div'); el.id = 'mini'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', title.replace(/^\S+ /, ''));
  el.innerHTML = `<h2>${title}</h2><p aria-live="polite">${say}</p><canvas width="${W}" height="${H}"></canvas><div class="row"></div>`; document.body.append(el);
  const cv = el.querySelector('canvas'), p = el.querySelector('p'), row = el.querySelector('.row'); let raf = 0, last = 0, dead = false, fn = null;
  const key = (e) => { e.stopPropagation(); onKey?.(e); }; addEventListener('keydown', key, true);
  const o = { el, cv, g: cv.getContext('2d'), say(t) { p.innerHTML = t; }, at(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; },
    set(L) { row.innerHTML = ''; for (const [t, f, first, off] of L) { const b = document.createElement('button'); b.textContent = t; b.disabled = !!off; if (first) b.className = 'primary'; b.onclick = f; row.append(b); } },
    loop(f) { fn = f; const go = (n) => { if (dead) return; const dt = Math.min(0.04, (n - (last || n)) / 1000); last = n; fn(dt); raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); },
    close() { dead = true; cancelAnimationFrame(raf); removeEventListener('keydown', key, true); el.remove(); } };
  o.set(buttons); return o;
}

/* ---------- the hang: get a rock on a cord over a good limb ---------- */
// feet: x to the right, y up. The limb grows left from the trunk; the best place is 5 to 9 ft out from it
export function judgeHang(out) { return out < 2.5 ? [0.25, 'Right against the trunk. A bear can climb up and reach it.'] : out < 4.5 ? [0.6, 'A little close to the trunk, but it will do.'] : out <= 9 ? [1, 'Perfect: high up, and well out from the trunk.'] : [0.55, 'So far out that the limb sags. Better than nothing.']; }
export function hangGame({ seed = 1, wind = 0, night = 0, onDone }) {
  const R = rng(seed * 7919 + 11), S = 20, G = 28, limb = 14 + R() * 4, len = 12, trunk = 29, me = 7, gust = clamp(wind, 0, 1) * (R() < 0.5 ? -1 : 1) * 5, X = (x) => x * S + 20, Y = (y) => H - 46 - y * S;
  let drag = null, aim = [11, 17], fly = null, trail = [], n = 0, got = null, lift = 0, t = 0;
  const o = open('🐻 Hang your food', `Drag back from the hiker and let go to throw the rock over the limb. Aim for the <b>bright part</b>, away from the trunk.${Math.abs(gust) > 1.5 ? ` The wind blows ${gust > 0 ? '→' : '←'}.` : ''}`, [], (e) => {
    const k = { ArrowLeft: [-0.6, 0], ArrowRight: [0.6, 0], ArrowUp: [0, 0.6], ArrowDown: [0, -0.6] }[e.key]; if (k) { e.preventDefault(); aim = [clamp(aim[0] + k[0], -4, 34), clamp(aim[1] + k[1], 2, 42)]; } if ((e.key === ' ' || e.key === 'Enter') && e.target.tagName !== 'BUTTON') { e.preventDefault(); toss(); } });
  const end = (q) => { o.close(); onDone({ q, throws: n }); }, menu = () => o.set(got ? [['✅ Tie it off', () => end(got.q), true], ['↩️ Pull it down and try again', () => { got = null; lift = 0; o.say('Again.'); menu(); }, false]] : [['🪨 Throw', () => toss(), true, !!fly], ['🤷 Leave the food on the ground', () => end(0)]]);
  function toss() { if (fly || got) return; n++; fly = { x: me + 0.8, y: 6, vx: aim[0], vy: aim[1], top: 0 }; trail = []; menu(); }
  const MISS = ['Short. The rock thumps into the leaves.', 'Off to the side. Something small runs away.', 'The rock swings back and nearly gets you. Nearly.', 'So close. You say a word your grandmother would not like.'];
  const pt = (e) => { const [x, y] = o.at(e); return [(X(me) - x) / 7, (y - Y(6)) / 7]; };
  o.cv.onpointerdown = (e) => { if (fly || got) return; o.cv.setPointerCapture(e.pointerId); drag = o.at(e); }; o.cv.onpointermove = (e) => { if (!drag) return; const [x, y] = o.at(e); aim = [clamp((drag[0] - x) / 6, -4, 34), clamp((y - drag[1]) / 6, 2, 42)]; }; o.cv.onpointerup = () => { if (drag) { drag = null; toss(); } }; o.cv.onpointercancel = () => { drag = null; };
  o.loop((dt) => {
    t += dt; if (fly) for (let i = 0; i < 4; i++) {
      const d = dt / 4, y0 = fly.y; fly.vy -= G * d; fly.vx += gust * d * 0.35; fly.x += fly.vx * d; fly.y += fly.vy * d; fly.top = Math.max(fly.top, fly.y); trail.push([fly.x, fly.y]);
      if (fly.x > trunk - 0.7 && fly.x < trunk + 0.7 && fly.vx > 0) { fly.vx *= -0.3; o.say('It bounces off the trunk.'); }
      if (y0 >= limb && fly.y < limb && fly.x > trunk - len && fly.x < trunk - 0.4) { const out = trunk - fly.x, [q, s] = judgeHang(out); got = { q, x: fly.x }; fly = null; o.say(`<b>Over the limb!</b> ${s}`); menu(); break; }
      if (fly.y <= 0.2) { fly = null; o.say(MISS[n % MISS.length]); menu(); break; }
    }
    if (got) lift = Math.min(1, lift + dt * 0.6); draw();
  });
  function draw() {
    const g = o.g, sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, night > 0.5 ? '#0c1626' : '#7e94a6'); sky.addColorStop(1, night > 0.5 ? '#1d2b2c' : '#d8c9a2'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(14,26,20,${0.22 + (i % 3) * 0.08})`; const x = (i * 97 + seed * 31) % W; g.fillRect(x, 0, 16 + (i % 4) * 9, H); } g.fillStyle = '#2c3a22'; g.fillRect(0, Y(0), W, H); g.fillStyle = '#3d4d2b'; for (let i = 0; i < 40; i++) g.fillRect((i * 53) % W, Y(0) - 3 - (i % 4) * 2, 3, 8);
    g.fillStyle = '#4a3524'; g.fillRect(X(trunk) - 14, 0, 30, Y(0) + 4); g.lineCap = 'round'; g.strokeStyle = '#4a3524'; for (let i = 0; i < 12; i++) { const a = i / 12, b = (i + 1) / 12, sag = got ? (got.x < trunk - 9 ? 0.9 : 0.25) * lift : 0; g.lineWidth = 15 - a * 11; g.beginPath(); g.moveTo(X(trunk - a * len), Y(limb - sag * a * a)); g.lineTo(X(trunk - b * len), Y(limb - sag * b * b)); g.stroke(); }
    g.strokeStyle = 'rgba(255,214,122,.9)'; g.lineWidth = 4; g.beginPath(); g.moveTo(X(trunk - 9), Y(limb) - 9); g.lineTo(X(trunk - 4.5), Y(limb) - 9); g.stroke(); g.fillStyle = '#2f5a33'; for (let i = 0; i < 26; i++) { const a = (i * 0.618) % 1; g.beginPath(); g.ellipse(X(trunk - a * len * 1.05), Y(limb) - 16 - (i % 5) * 9, 15, 8, i, 0, 7); g.fill(); }
    const mx = X(me), my = Y(0); g.strokeStyle = '#d9b48c'; g.fillStyle = '#c8742a'; g.fillRect(mx - 9, my - 82, 18, 42); g.fillStyle = '#3a4a5c'; g.fillRect(mx - 9, my - 42, 7, 42); g.fillRect(mx + 2, my - 42, 7, 42); g.fillStyle = '#d9b48c'; g.beginPath(); g.arc(mx, my - 94, 11, 0, 7); g.fill(); g.lineWidth = 6; g.beginPath(); g.moveTo(mx + 6, my - 76); g.lineTo(mx + 18, my - 6 * S); g.stroke();
    if (!fly && !got) { g.fillStyle = 'rgba(255,255,255,.85)'; let x = me + 0.8, y = 6, vx = aim[0], vy = aim[1]; for (let i = 0; i < 11; i++) { for (let k = 0; k < 4; k++) { vy -= G * 0.012; x += vx * 0.012; y += vy * 0.012; } g.globalAlpha = 1 - i / 12; g.beginPath(); g.arc(X(x), Y(y), 4, 0, 7); g.fill(); } g.globalAlpha = 1; }
    g.strokeStyle = '#ece6cf'; g.lineWidth = 1.6; if (fly) { g.beginPath(); trail.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke(); g.fillStyle = '#9a958a'; g.beginPath(); g.arc(X(fly.x), Y(fly.y), 7, 0, 7); g.fill(); }
    if (got) { const by = 2 + (limb - 6) * lift; g.beginPath(); g.moveTo(mx + 18, my - 90); g.lineTo(X(got.x), Y(limb)); g.lineTo(X(got.x), Y(by)); g.stroke(); g.fillStyle = '#b5522e'; g.beginPath(); g.ellipse(X(got.x) + Math.sin(t * 1.6) * 2, Y(by) + 18, 13, 19, 0, 0, 7); g.fill(); g.fillStyle = '#7d3219'; g.fillRect(X(got.x) - 5, Y(by) - 4, 10, 6); }
  }
  menu(); return { throwAt(vx, vy) { aim = [vx, vy]; toss(); }, get state() { return { got, fly: !!fly, n, limb, trunk, gust }; }, tie: () => got && end(got.q), quit: () => end(0) };
}
