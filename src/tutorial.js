// A one-minute tour of the controls: lights up one part of the real screen at a time. Offered once on the first new hike, and always in the menu (❓ How to play).
// X: { mode(), walking(), yaw(), stop(), peaceful(), awake() (keeps the film camera off), mini(v) (shows or hides the HUD details, returns what it was) }
const KEY = 'at-tour', coarse = matchMedia('(pointer: coarse)').matches, k = (t) => (coarse ? '' : ` <i>${t}</i>`);
const seen = () => { try { return !!localStorage.getItem(KEY); } catch { return true; } }, mark = () => { try { localStorage.setItem(KEY, '1'); } catch { /* private window */ } };
const FLYKEY = 'trails-fly-tour', seenFly = () => { try { return !!localStorage.getItem(FLYKEY); } catch { return true; } }, markFly = () => { try { localStorage.setItem(FLYKEY, '1'); } catch { /* private window */ } };

export function makeTutorial(X) {
  const root = document.createElement('div'); root.id = 'tour'; root.className = 'hidden';
  root.innerHTML = '<b class="sh"></b><b class="sh"></b><b class="sh"></b><b class="sh"></b><div class="ring"></div><div class="card panel" role="dialog" aria-live="polite"></div>'; document.body.appendChild(root);
  const shade = [...root.querySelectorAll('.sh')], ring = root.querySelector('.ring'), card = root.querySelector('.card');
  let steps = [], i = -1, timer = 0, base = null, wasMini = false, won = false;

  const STEPS = () => [
    { t: '👀 Look around', say: `Drag anywhere on the screen to look around. ${coarse ? 'Pinch' : 'Scroll'} to move the camera closer or farther.${k('Keys: ← →')}`, todo: 'Try it: drag the view', keys: /^Arrow(Left|Right)$/, begin: () => { base = X.yaw(); }, ok: () => Math.abs(X.yaw() - base) > 0.25 },
    { t: '▶ Walk', at: ['#walk'], say: `Tap <b>Walk</b> and your hiker keeps going by themselves. Tap again to stop.${k('Key: W or Space')}`, todo: 'Try it: tap Walk', keys: /^(KeyW|Space|ArrowUp)$/, begin: X.stop, ok: X.walking, linger: 2600 },
    { t: '🏃 Faster, or back', at: ['#turn', '#runBtn', '#pace'], say: `🔄 turns you around. 🏃 makes your hiker run${X.peaceful() ? '' : ', which tires them'}. The <b>×</b> button speeds up time, so the same walk goes by quicker.${k('Keys: S turn, R run')}`, begin: X.stop },
    { t: '📍 Where you are', at: ['#top', '#fsBtn'], say: 'Your trail mile, the date and the weather. The line below shows how far it is to the next <b>⛺ shelter</b> and <b>🏘️ town</b>. Tap the big mile number to hide or show all this.' + (box('#fsBtn') ? ' The square button at the right fills the whole screen.' : '') },
    ...(X.peaceful() ? [] : [{ t: '⚡ Look after your hiker', at: ['#chips'], say: 'These small bars show how everything stands: ⚡ energy, 🍽️ how well fed you are, 🥪 pounds in the food bag, 💧 liters of water, 🦶 feet, 🚻 bladder, 💩 bowels, 📱 phone battery, 🔥 stove fuel and 🎒 pack weight. Green is fine, yellow means soon, red means now. Tap them to open your pack. After dark 🔦 at the top changes your headlamp; it has a battery too.' }]),
    { t: '🌲 Leave the trail', at: ['#stL', '#stR', '#bathBtn'], say: `Hold ◀ or ▶ to step off the trail and explore the woods. A <b>↩ Trail</b> button brings you back. Watch out for cliffs! ⛺ makes camp right where you are, any time of day: a tent, tarp, bivy or sleeping bag on level ground, or a hammock between two trees. 🥪 sits you down for lunch or a snack anywhere. 🧻 is for when nature calls.${box('#birdGo') ? ' 🦅 turns you into a bird.' : ''}${k('Keys: A D')}` },
    { t: '🎒 Your things', at: ['#packBtn', '#wearBtn', '#photoBtn'], say: '🎒 is your pack. 👕 changes your clothes. 📷 takes a photo for your journal.' },
    { t: '🗺️ Map and menu', at: ['#statsBtn', '#viewBtn', '#menuBtn'], say: `🗺️ opens the trail map and your stats. 🎥 switches to seeing through your hiker’s eyes. ☰ has everything else: weather, graphics, your journal, and 👥 for meeting other players. When someone is close, 👋 waves and 💬 talks to them.${k('Key: V camera')}` },
    { t: '🥾 That’s it!', say: 'You will stop by yourself at shelters, water and towns, and the game asks what you want to do. See this again any time: ☰, then <b>❓ How to play</b>. Happy trails!', last: true }
  ].filter((s) => !s.at || s.at.some((q) => box(q)));

  // flying: same card, but the screen stays live so you can really try it. X.fly = { on, perched, F, turn(), lift() }
  const FKEYS = /^(Key[AWSDJ]|Space|Arrow\w+|Shift\w+)$/; let held = {}, tick = 0;
  const hold = (name, on, sec) => { held[name] = (held[name] || 0) + (on ? tick : 0); return held[name] >= sec; }, fast = () => { X.fly.F.hover = false; };
  const FLYING = () => [
    { t: '🪽 Take off', at: ['#beastBar [data-fly=up]'], say: `Tap the wing and up you go.${k('Key: Space')}`, todo: 'Try it: tap 🪽', ok: () => X.fly.on, linger: 1500 },
    { t: '👍 Steer', at: ['#stick'], free: true, say: `Put your thumb on the lower part of the screen, <b>between the round buttons</b>, and keep it there. A stick comes up under it. Slide left or right to turn, and the bird leans into it.${k('Keys: A D')}`, todo: 'Try it: turn left or right', begin: fast, ok: () => hold('turn', Math.abs(X.fly.turn()) > 0.3, 0.8) },
    { t: '↕️ Up and down', at: ['#stick'], free: true, say: `Slide your thumb <b>up to climb</b> and <b>down to dive</b>. Let go and it flies straight and level by itself.${k('Keys: W S')}`, todo: 'Try it: go up, then down', begin: fast, ok: () => { const u = hold('up', X.fly.lift() > 0.3, 0.7), d = hold('down', X.fly.lift() < -0.3, 0.4); return u && d; } },
    { t: '⚡ Boost', at: ['#beastBar [data-fly=boost]'], say: `<b>Hold ⚡</b> for speed, or tap it to keep it on. Another tap turns it off.${k('Key: hold Shift')}`, todo: 'Try it: hold ⚡', begin: fast, ok: () => X.fly.F.boost > 0, linger: 1200 },
    { t: '💨 The big dive', free: true, at: ['#stick'], say: 'Climb high, then hold the stick <b>all the way down</b>. The longer you dive, the faster you get, and pulling up keeps most of the speed. The peregrine is the fastest of all.', todo: 'Try it: climb, then dive', begin: fast, ok: () => hold('dive', X.fly.F.pitch < -0.45, 1), linger: 1500 },
    { t: '👀 Look around', free: true, say: `Drag <b>above the round buttons</b> to look around while you fly. ${coarse ? 'Two fingers move' : 'Scroll to move'} the camera closer or farther.`, todo: 'Try it: drag the middle of the screen', begin: () => { fast(); base = X.yaw(); }, ok: () => Math.abs(X.yaw() - base) > 0.25 },
    { t: '⏸ Hover', at: ['#walk'], say: 'Stay in one place in the air. Tap it again to fly on.', todo: 'Try it: tap ⏸', begin: fast, ok: () => X.fly.F.hover },
    { t: '🌿 Land in a tree', free: true, at: ['#beastBar [data-fly=branch]'], say: `<b>Tap a branch</b> you can see, and you fly to it. Or tap 🌿 for the nearest one.${k('Key: Space')}`, todo: 'Try it: land on a branch', begin: fast, ok: () => X.fly.perched, linger: 1800 },
    { t: '⤵️ Ground and trail', at: ['#stBack'], say: 'Tap 🪽 to fly off again. In the air, <b>⤵️</b> lands you on the ground, and <b>↩ Trail</b> flies you back to the path.' },
    { t: '↩ Be yourself again', at: ['#visitBar'], say: '<b>↩ Me</b> turns you back into your hiker, right where you left off. <b>🐾</b> picks another bird. See this again any time: ☰, then <b>🪽 How to fly</b>.', last: 'Fly!' }
  ];

  function box(q) { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 ? r : null; }
  function place() {
    const W = innerWidth, H = innerHeight, s = steps[i], rs = (s?.at || []).map(box).filter(Boolean); let h; root.classList.toggle('free', !!s?.free); root.classList.toggle('side', flying && i > 0);
    if (rs.length) { h = { l: Math.min(...rs.map((r) => r.left)) - 6, t: Math.min(...rs.map((r) => r.top)) - 6, r: Math.max(...rs.map((r) => r.right)) + 6, b: Math.max(...rs.map((r) => r.bottom)) + 6 }; h.l = Math.max(2, h.l); h.t = Math.max(2, h.t); h.r = Math.min(W - 2, h.r); h.b = Math.min(H - 2, h.b); }
    else h = s?.ok ? { l: 0, t: 0, r: W, b: H } : null;                  // the whole view is live while you try looking around
    const set = (e, l, t, w, q) => { e.style.cssText = `left:${l}px;top:${t}px;width:${Math.max(0, w)}px;height:${Math.max(0, q)}px`; };
    if (h) { set(shade[0], 0, 0, W, h.t); set(shade[1], 0, h.b, W, H - h.b); set(shade[2], 0, h.t, h.l, h.b - h.t); set(shade[3], h.r, h.t, W - h.r, h.b - h.t); } else { set(shade[0], 0, 0, W, H); for (const e of shade.slice(1)) set(e, 0, 0, 0, 0); }
    ring.style.display = rs.length ? '' : 'none'; if (rs.length) set(ring, h.l, h.t, h.r - h.l, h.b - h.t);
    root.classList.toggle('look', !!s?.free || (!!s?.ok && !rs.length)); ring.style.pointerEvents = s?.ok ? 'none' : 'auto';           // only the button you are asked to try can be pressed
    const ch = card.offsetHeight, up = h && rs.length ? h.t : 0, down = h && rs.length ? H - h.b : 0;
    let top = !rs.length ? (s?.ok ? H * 0.3 - ch / 2 : (H - ch) / 2) : down > ch + 20 ? h.b + 12 : up > ch + 20 ? h.t - ch - 12 : up > down ? 8 : H - ch - 8;
    if (rs.length && Math.abs(h.b - h.t) > 90 && up > ch + 20) top = h.t - ch - 12;
    if (flying) top = rs.length && h.t < H * 0.35 ? h.b + 12 : ((q) => (q && q.bottom < H * 0.35 ? q.bottom : 60))(box('#visitBar')) + 8;                                   // at the top, clear of the bird, the stick and the buttons
    card.style.top = Math.max(8, Math.min(H - ch - 8, top)) + 'px';
  }
  function draw() {
    const s = steps[i];
    card.innerHTML = `<h2>${s.t}</h2><p>${s.say}</p>${s.todo ? `<p class="todo">${won ? '✅ Nice!' : '👉 ' + s.todo}</p>` : ''}<div class="row">${s.last ? '' : '<button data-tour="end">Skip</button>'}<span>${i + 1} / ${steps.length}</span>${i > 0 ? '<button data-tour="back">Back</button>' : ''}<button class="go" data-tour="next">${s.last === true ? 'Start hiking' : s.last || 'Next'}</button></div>`;
    place();
  }
  function go(n) { clearTimeout(timer); timer = 0; won = false; if (n >= steps.length) return end(); i = Math.max(0, n); held = {}; steps[i].begin?.(); draw(); }
  function watch() {
    if (i < 0) return; X.awake();
    { const n = performance.now(); tick = Math.min(0.2, (n - then) / 1000); then = n; } if (flying && !X.bird()) return end();
    if (X.mode() !== 'hike') return end();                               // something on the trail needs you first
    const s = steps[i]; if (s.ok && !won && s.ok()) { won = true; draw(); const at = i; timer = setTimeout(() => { if (i === at) go(at + 1); }, s.linger || 1100); }
    place(); requestAnimationFrame(watch);
  }
  let flying = false, then = 0;
  function start(what) { if (i >= 0) return; flying = what === 'fly'; if (flying) markFly(); else mark(); ask(false); wasMini = X.mini(false); steps = flying ? FLYING() : STEPS(); root.classList.remove('hidden', 'asking'); root.classList.toggle('fly', flying); then = performance.now(); go(flying && X.fly.on ? 1 : 0); requestAnimationFrame(watch); }
  function end() { clearTimeout(timer); if (i < 0) return; i = -1; X.stop(); X.mini(wasMini); root.classList.add('hidden'); }

  // the question on a first hike; it blocks nothing, and walking off counts as no
  let asking = 0;
  function ask(on, fly) { clearInterval(asking); asking = 0; if (!on) { root.classList.remove('asking'); if (i < 0) root.classList.add('hidden'); return; } root.classList.remove('hidden', 'free', 'look', 'fly'); root.classList.add('asking');
    if (fly) { card.innerHTML = '<h2>🦅 New to flying?</h2><p>A quick lesson in the air shows you how to steer, look around and land in the trees.</p><div class="row"><button data-tour="nofly">No thanks</button><button class="go" data-tour="fly">Show me</button></div>'; card.style.top = Math.min(118, Math.round(innerHeight * 0.15)) + 'px';
      asking = setInterval(() => { if (X.fly.on || !X.bird() || X.mode() !== 'hike') { if (X.fly.on) markFly(); ask(false); } }, 400); return; }
    card.innerHTML = '<h2>👋 New to the trail?</h2><p>A one-minute tour shows you what the buttons do.</p><div class="row"><button data-tour="no">No thanks</button><button class="go" data-tour="start">Show me</button></div>'; card.style.top = Math.round(innerHeight * 0.3) + 'px';
    asking = setInterval(() => { if (X.walking() || X.mode() !== 'hike') { mark(); ask(false); } }, 400); }
  root.addEventListener('click', (e) => { const a = e.target.dataset?.tour; if (a === 'next') go(i + 1); else if (a === 'back') go(i - 1); else if (a === 'end') end(); else if (a === 'start') start(); else if (a === 'fly') start('fly'); else if (a === 'nofly') { markFly(); ask(false); } else if (a === 'no') { mark(); ask(false); } });
  addEventListener('keydown', (e) => { if (i < 0) return; const s = steps[i]; if (e.code === 'Escape') end(); else if (e.code === 'Enter' && !e.repeat) go(i + 1); else if ((s.keys || (flying && FKEYS))?.test?.(e.code) || e.code === 'Tab') return; e.stopPropagation(); if (e.code !== 'F5') e.preventDefault(); }, true);
  return { start, end, offer(what) { if (what === 'fly') { if (!seenFly()) setTimeout(() => { if (!seenFly() && X.bird() && X.mode() === 'hike' && i < 0 && !X.fly.on) ask(true, true); }, 900); return; } if (!seen()) setTimeout(() => { if (!seen() && X.mode() === 'hike' && i < 0) ask(true); }, 900); }, get step() { return i; }, get count() { return steps.length; } };
}
