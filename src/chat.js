// Talking: short lines to players close by (and your group), shown in a bubble over the speaker's head. The server (worker/trail.js) filters, slows down and passes on;
// here you can mute someone, report a line, or turn talk off. Nothing is saved in the browser but the on/off choice.
import * as THREE from 'three';
import * as N from './net.js';
const $ = (id) => document.getElementById(id), V = new THREE.Vector3(), LAST = 20;
const QUICK = ['Happy trails!', 'Where are you headed?', 'Want to hike together?', 'How is the water ahead?', 'What a view!', 'See you at the shelter', 'Careful, bear ahead!', 'Take care out there', 'Yes!', 'No thanks'];

// X: the hikers panel's own X, plus { others, esc, redraw() }
export function makeChat(X) {
  const box = $('sayBox'), layer = $('says'), log = [], mute = new Set(), live = new Map(); let near = false, waiting = 0, note = '', draft = '', reps = null;
  const muted = (p) => mute.has(p.id) || mute.has('n:' + p.name.toLowerCase()), shut = () => X.show('sayBox', false);

  function draw(focus) {
    const el = $('sayText'); if (el) draft = el.value;
    box.innerHTML = `<form autocomplete="off"><input id="sayText" maxlength="80" placeholder="Say something…" enterkeyhint="send" autocomplete="off" aria-label="What to say"><button type="submit">Send</button><button type="button" data-c="x" aria-label="Close">✕</button></form>${note ? `<p class="no" role="alert">${X.esc(note)}</p>` : ''}
      <div class="quick">${QUICK.map((q, i) => `<button type="button" data-c="q" data-i="${i}">${X.esc(q)}</button>`).join('')}</div><p class="note">Every player nearby can read this. Please don’t share your real name, address, phone or accounts.</p>
      ${log.slice().reverse().map((m) => `<div class="line"><p><b>${X.esc(m.name)}</b> ${X.esc(m.text)}</p>${m.me ? '' : m.told ? '<small>Reported</small>' : `<button type="button" data-c="m" data-m="${m.m}">Mute</button><button type="button" data-c="r" data-m="${m.m}">Report</button>`}</div>`).join('')}`;
    const i = $('sayText'); i.value = draft; if (focus) i.focus();
  }
  function send(t) { t = t.trim(); if (!t) return; if (!N.online) { note = 'You are not connected right now.'; return draw(); } note = ''; clearTimeout(waiting); waiting = setTimeout(() => { waiting = 0; note = 'That did not go out. Try again in a moment.'; draw(); }, 5000); N.say(t); }
  box.addEventListener('submit', (e) => { e.preventDefault(); send($('sayText').value); });
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); e.stopPropagation(); });
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-c]'); if (!b) return; const a = b.dataset.c, m = log.find((q) => q.m === +b.dataset.m); if (a === 'x') return shut(); if (a === 'q') return send(QUICK[+b.dataset.i]); if (!m) return;
    mute.add(m.id); mute.add('n:' + m.name.toLowerCase()); drop('p:' + m.id); if (a === 'r') { N.report(m.m); m.told = true; note = `Thank you. ${m.name} is reported and muted.`; } else { for (let i = log.length; i--;) if (log[i].id === m.id) log.splice(i, 1); note = `You won’t hear ${m.name} until you reload the game.`; } draw();
  });

  /* ---------- bubbles ---------- */
  function drop(id) { live.get(id)?.el.remove(); live.delete(id); }
  function bubble(id, name, text) { drop(id); const el = document.createElement('div'); if (!name) el.className = 'mine'; else { const s = document.createElement('small'); s.textContent = name; el.append(s); } el.append(text); layer.append(el); live.set(id, { el, t: 5 + text.length * 0.06 }); }
  // a line arrived (p = who; p.me = your own, passed on), or was refused (p = null, text = why)
  function heard(p, text, m, mine) {
    if (!p) { clearTimeout(waiting); note = text; if (!box.classList.contains('hidden')) draw(); else X.toast('💬', X.esc(text), 6); return; }
    if (p.me) { if (!mine) return; clearTimeout(waiting); note = ''; draft = ''; if ($('sayText')) $('sayText').value = ''; log.push({ m, me: true, name: 'You', text }); bubble('me', '', text); shut(); }
    else { if (p.b || !N.hearing() || muted(p)) return; log.push({ m, id: p.id, name: p.name, text }); if (X.others.head('p:' + p.id, V)) bubble('p:' + p.id, p.name, text); else X.toast(`💬 ${X.esc(p.name)}`, X.esc(text), 6); if (!box.classList.contains('hidden')) draw(document.activeElement === $('sayText')); }
    if (log.length > LAST) log.shift();
  }
  function tick(dt) {
    if (!live.size) return; const W = innerWidth, H = innerHeight, mode = X.mode(), quiet = mode !== 'hike' && mode !== 'arrive' && mode !== 'camp';
    for (const [id, o] of live) {
      o.t -= dt; if (o.t <= 0) { drop(id); continue; } let at = null; if (id === 'me') { const q = X.self(); if (q) { at = V.copy(q); at.y += 2.05; } } else at = X.others.head(id, V); if (!at && id !== 'me') { drop(id); continue; }
      let x = W / 2, y = H * 0.6, side = !at; if (at) { at.project(X.camera); const back = at.z > 1; x = (at.x * (back ? -1 : 1) + 1) / 2 * W; y = back ? H * 0.42 : (1 - at.y) / 2 * H; if (back) x = x < W / 2 ? 0 : W; side = back || x < 0 || x > W; }
      const w = (o.w ||= o.el.offsetWidth) / 2 + 6, h = (o.h ||= o.el.offsetHeight) + 10; x = Math.min(W - w, Math.max(w, x)); y = Math.min(H * 0.7, Math.max(h + 100, y));      // behind you or off the edge: at the side it came from
      o.el.classList.toggle('side', side); o.el.style.transform = `translate(${Math.round(x - w + 6)}px,${Math.round(y - h)}px)`; o.el.style.opacity = quiet ? 0 : Math.min(1, o.t * 2);
    }
  }

  /* ---------- the part inside the 👥 panel ---------- */
  const settings = () => `<div class="row"><button data-h="hear">${N.hearing() ? '💬 Hear other players: on' : '🔇 Hear other players: off'}</button></div>${reps?.length ? `<div class="hk"><div class="hkn">🚩 Reported talk</div>${reps.map((q) => `<div class="hkp"><b>${X.esc(q.name)}</b> <span>“${X.esc(q.text)}” · ${q.flag} report${q.flag > 1 ? 's' : ''}</span><button data-h="hush" data-k="${q.id}">Silence a week</button><button data-h="fine" data-k="${q.id}">It’s fine</button></div>`).join('')}</div>` : ''}`;
  const load = async () => { if (!N.isOwner()) return; try { reps = (await N.chatReports()).entries || []; if (reps.length) X.redraw(); } catch { /* offline */ } };
  function press(b) { const a = b.dataset.h; if (a === 'hear') { N.setHearing(!N.hearing()); for (const id of [...live.keys()]) if (id !== 'me') drop(id); return false; } if (a !== 'hush' && a !== 'fine') return false; const id = +b.dataset.k; reps = reps.filter((q) => q.id !== id); N.chatReports({ id, hush: a === 'hush' }).catch(() => {}); X.redraw(); return true; }

  return { heard, tick, muted, settings, load, press, near: (v) => { near = v; }, open() { if (!near || !N.online) return false; X.closeAll(); note = ''; draw(); X.show('sayBox'); $('sayText').focus(); return true; }, live, log };
}
