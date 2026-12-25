// A one-minute tour of the controls: lights up one part of the real screen at a time. Offered once on the first new hike, and always in the menu (❓ How to play).
// X: { mode(), walking(), yaw(), stop(), peaceful(), awake() (keeps the film camera off), mini(v) (shows or hides the HUD details, returns what it was) }
const KEY = 'at-tour', coarse = matchMedia('(pointer: coarse)').matches, k = (t) => (coarse ? '' : ` <i>${t}</i>`);
const seen = () => { try { return !!localStorage.getItem(KEY); } catch { return true; } }, mark = () => { try { localStorage.setItem(KEY, '1'); } catch { /* private window */ } };

export function makeTutorial(X) {
  const root = document.createElement('div'); root.id = 'tour'; root.className = 'hidden';
  root.innerHTML = '<b class="sh"></b><b class="sh"></b><b class="sh"></b><b class="sh"></b><div class="ring"></div><div class="card panel" role="dialog" aria-live="polite"></div>'; document.body.appendChild(root);
  const shade = [...root.querySelectorAll('.sh')], ring = root.querySelector('.ring'), card = root.querySelector('.card');
  let steps = [], i = -1, timer = 0, base = null, wasMini = false, won = false;

  const STEPS = () => [
    { t: '👀 Look around', say: `Drag the upper half of the screen to look around. ${coarse ? 'Pinch' : 'Scroll'} to move the camera closer or farther.${k('Keys: ← →')}`, todo: 'Try it: drag the upper half', keys: /^Arrow(Left|Right)$/, begin: () => { base = X.yaw(); }, ok: () => Math.abs(X.yaw() - base) > 0.25 },
    { t: '🕹️ Move', at: ['#stick'], say: `Touch anywhere on the bottom half of the screen and a stick comes up under your thumb. A light push <b>walks</b>, all the way <b>runs</b>. Pull it straight down to turn around.`, todo: 'Try it: push the stick up', begin: X.stop, ok: X.stick, linger: 2600 },
    { t: '▶ Walk', at: ['#walk'], say: `Rather not hold the stick? Tap <b>Walk</b> and your hiker keeps going by themselves. Tap again to stop.${k('Key: W or Space')}`, todo: 'Try it: tap Walk', keys: /^(KeyW|Space|ArrowUp)$/, begin: X.stop, ok: X.walking, linger: 2600 },
    { t: '🏃 Faster, or back', at: ['#turn', '#runBtn', '#pace'], say: `🔄 turns you around. 🏃 makes your hiker run${X.peaceful() ? '' : ', which tires them'}. The <b>×</b> button speeds up time, so the same walk goes by quicker.${k('Keys: S turn, R run')}`, begin: X.stop },
    { t: '📍 Where you are', at: ['#top'], say: 'Your trail mile, the date and the weather. The line below shows how far it is to the next <b>⛺ shelter</b> and <b>🏘️ town</b>. Tap the big mile number to hide or show all this.' },
    ...(X.peaceful() ? [] : [{ t: '⚡ Look after your hiker', at: ['#chips'], say: 'Energy, 💧 water, 🥪 food, 🎒 pack weight and 🦶 feet. Orange means trouble: rest or eat at a shelter, buy food in town, and fill up at creeks and springs, where a blue 💧 button appears.' }]),
    { t: '🌲 Leave the trail', at: ['#stick', '#bathBtn', '#tentBtn'], say: `Push the stick sideways to step off the trail and explore the woods. A <b>↩ Trail</b> button brings you back. Watch out for cliffs! ⛺ makes camp right where you are, any time of day: a tent, tarp, bivy or sleeping bag on level ground, or a hammock between two trees. 🧻 is for when nature calls.${k('Keys: A D')}` },
    { t: '🎒 Your things', at: ['#packBtn', '#wearBtn', '#photoBtn'], say: '🎒 is your pack. 👕 changes your clothes. 📷 takes a photo for your journal.' },
    { t: '🗺️ Map and menu', at: ['#statsBtn', '#viewBtn', '#menuBtn'], say: `🗺️ opens the trail map and your stats. 🎥 switches to seeing through your hiker’s eyes. ☰ has everything else: weather, graphics, your journal, and 👥 for meeting other players. When someone is close, 👋 waves and 💬 talks to them.${k('Key: V camera')}` },
    { t: '🥾 That’s it!', say: 'You will stop by yourself at shelters, water and towns, and the game asks what you want to do. See this again any time: ☰, then <b>❓ How to play</b>. Happy trails!', last: true }
  ].filter((s) => !s.at || s.at.some((q) => box(q)));

  function box(q) { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 ? r : null; }
  function place() {
    const W = innerWidth, H = innerHeight, s = steps[i], rs = (s?.at || []).map(box).filter(Boolean); let h;
    if (rs.length) { h = { l: Math.min(...rs.map((r) => r.left)) - 6, t: Math.min(...rs.map((r) => r.top)) - 6, r: Math.max(...rs.map((r) => r.right)) + 6, b: Math.max(...rs.map((r) => r.bottom)) + 6 }; h.l = Math.max(2, h.l); h.t = Math.max(2, h.t); h.r = Math.min(W - 2, h.r); h.b = Math.min(H - 2, h.b); }
    else h = s?.ok ? { l: 0, t: 0, r: W, b: H } : null;                  // the whole view is live while you try looking around
    const set = (e, l, t, w, q) => { e.style.cssText = `left:${l}px;top:${t}px;width:${Math.max(0, w)}px;height:${Math.max(0, q)}px`; };
    if (h) { set(shade[0], 0, 0, W, h.t); set(shade[1], 0, h.b, W, H - h.b); set(shade[2], 0, h.t, h.l, h.b - h.t); set(shade[3], h.r, h.t, W - h.r, h.b - h.t); } else { set(shade[0], 0, 0, W, H); for (const e of shade.slice(1)) set(e, 0, 0, 0, 0); }
    ring.style.display = rs.length ? '' : 'none'; if (rs.length) set(ring, h.l, h.t, h.r - h.l, h.b - h.t);
    root.classList.toggle('look', !!s?.ok && !rs.length); ring.style.pointerEvents = s?.ok ? 'none' : 'auto';           // only the button you are asked to try can be pressed
    const ch = card.offsetHeight, up = h && rs.length ? h.t : 0, down = h && rs.length ? H - h.b : 0;
    let top = !rs.length ? (s?.ok ? H * 0.3 - ch / 2 : (H - ch) / 2) : down > ch + 20 ? h.b + 12 : up > ch + 20 ? h.t - ch - 12 : up > down ? 8 : H - ch - 8;
    if (rs.length && Math.abs(h.b - h.t) > 90 && up > ch + 20) top = h.t - ch - 12;
    card.style.top = Math.max(8, Math.min(H - ch - 8, top)) + 'px';
  }
  function draw() {
    const s = steps[i];
    card.innerHTML = `<h2>${s.t}</h2><p>${s.say}</p>${s.todo ? `<p class="todo">${won ? '✅ Nice!' : '👉 ' + s.todo}</p>` : ''}<div class="row">${s.last ? '' : '<button data-tour="end">Skip</button>'}<span>${i + 1} / ${steps.length}</span>${i > 0 ? '<button data-tour="back">Back</button>' : ''}<button class="go" data-tour="next">${s.last ? 'Start hiking' : 'Next'}</button></div>`;
    place();
  }
  function go(n) { clearTimeout(timer); timer = 0; won = false; if (n >= steps.length) return end(); i = Math.max(0, n); steps[i].begin?.(); draw(); }
  function watch() {
    if (i < 0) return; X.awake();
    if (X.mode() !== 'hike') return end();                               // something on the trail needs you first
    const s = steps[i]; if (s.ok && !won && s.ok()) { won = true; draw(); const at = i; timer = setTimeout(() => { if (i === at) go(at + 1); }, s.linger || 1100); }
    place(); requestAnimationFrame(watch);
  }
  function start() { if (i >= 0) return; mark(); ask(false); wasMini = X.mini(false); steps = STEPS(); root.classList.remove('hidden', 'asking'); go(0); requestAnimationFrame(watch); }
  function end() { clearTimeout(timer); if (i < 0) return; i = -1; X.stop(); X.mini(wasMini); root.classList.add('hidden'); }

  // the question on a first hike; it blocks nothing, and walking off counts as no
  let asking = 0;
  function ask(on) { clearInterval(asking); asking = 0; if (!on) { root.classList.remove('asking'); if (i < 0) root.classList.add('hidden'); return; } root.classList.remove('hidden'); root.classList.add('asking');
    card.innerHTML = '<h2>👋 New to the trail?</h2><p>A one-minute tour shows you what the buttons do.</p><div class="row"><button data-tour="no">No thanks</button><button class="go" data-tour="start">Show me</button></div>'; card.style.top = Math.round(innerHeight * 0.3) + 'px';
    asking = setInterval(() => { if (X.walking() || X.mode() !== 'hike') { mark(); ask(false); } }, 400); }
  root.addEventListener('click', (e) => { const a = e.target.dataset?.tour; if (a === 'next') go(i + 1); else if (a === 'back') go(i - 1); else if (a === 'end') end(); else if (a === 'start') start(); else if (a === 'no') { mark(); ask(false); } });
  addEventListener('keydown', (e) => { if (i < 0) return; const s = steps[i]; if (e.code === 'Escape') end(); else if (e.code === 'Enter' && !e.repeat) go(i + 1); else if (s.keys?.test(e.code) || e.code === 'Tab') return; e.stopPropagation(); if (e.code !== 'F5') e.preventDefault(); }, true);
  return { start, end, offer() { if (!seen()) setTimeout(() => { if (!seen() && X.mode() === 'hike' && i < 0) ask(true); }, 900); }, get step() { return i; }, get count() { return steps.length; } };
}
