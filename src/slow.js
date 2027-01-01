// What fast viewing (2x, 4x) slows down for: a list of check boxes instead of one switch (a player's wish, AT-31, 2026-12-31). The same file in all four trail games.
// cfg.see = { view: 1, snake: 1, ... }. Each sight holds the walk at 1x for a while and no longer: an overlook until you are past it, an animal or a person 9 seconds, butterflies now and then.
import { KINDS } from './menagerie.js';
export const SIGHTS = [['view', '👁️', 'Overlooks and landmarks'], ['people', '🥾', 'Other hikers'], ['big', '🦌', 'Bears, deer, squirrels'], ['bird', '🦅', 'Birds'], ['fly', '🦋', 'Butterflies'], ['snake', '🐍', 'Snakes'], ['lizard', '🦎', 'Lizards'], ['frog', '🐸', 'Frogs and toads']];
export const kindOf = (k) => { const q = KINDS[k] || {}; return q.g === 'bird' || /turkey|grouse/.test(k) ? 'bird' : q.g === 'snake' ? 'snake' : q.e === '🐸' ? 'frog' : q.g === 'cold' ? 'lizard' : 'big'; };
// X: { D, cfg, S(), P(), dir(), passers(), small(), herd(), hawks(), flies(), box, show(), closeAll(), save(), toast, label }
export function makeSlow(X) {
  const { D, cfg } = X, spent = new Map(), places = [...D.META.vistas.filter((v) => v[1]), ...(D.META.landmarks || [])].map((v) => ({ s: v[0] * D.MI })); let rest = 0, hold = 0;
  cfg.see ||= cfg.sights ? { people: 1, big: 1, bird: 1, snake: 1, lizard: 1, frog: 1 } : {}; const on = () => SIGHTS.filter((q) => cfg.see[q[0]]), paint = () => { const n = on().length; X.label.textContent = n === SIGHTS.length ? 'Everything' : n ? `${n} of ${SIGHTS.length}` : 'Nothing'; }; paint();
  const draw = () => { X.box.innerHTML = `<h2>👀 Slow down for</h2><p>At 2× and 4× the walk drops to 1× when one of these is near, so you can look and take a picture.</p><div class="slow">${SIGHTS.map(([k, e, n]) => `<button type="button" role="checkbox" aria-checked="${!!cfg.see[k]}" data-see="${k}"><i>${cfg.see[k] ? '✓' : ''}</i>${e} ${n}</button>`).join('')}</div><div class="choices"><button type="button" data-see="*">${on().length === SIGHTS.length ? 'None' : 'All'}</button><button data-close>Done</button></div>`; };
  const st = document.createElement('style'); st.textContent = `#menu .optB{width:100%;min-height:38px;padding:3px 8px;font-size:14px;text-align:left;border-radius:10px;border:1px solid rgba(240,232,200,.25);background:rgba(0,0,0,.25);color:inherit}@media(max-height:560px){#menu .optB{min-height:28px;height:28px;padding:0 7px}}.slow{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0}.slow button{display:flex;align-items:center;gap:6px;min-height:46px;padding:4px 8px;text-align:left;font-size:14px;line-height:1.15;border-radius:12px}.slow i{flex:none;width:22px;height:22px;border:2px solid currentColor;border-radius:6px;font:700 15px/18px system-ui,sans-serif;text-align:center;opacity:.55}.slow [aria-checked=true] i{background:#8fd97a;border-color:#8fd97a;color:#10240c;opacity:1}@media(max-height:480px){.slow{grid-template-columns:repeat(4,1fr)}.slow button{min-height:44px;font-size:13px}}`; document.head.appendChild(st);
  X.box.addEventListener('click', (e) => { const k = e.target.closest('[data-see]')?.dataset.see; if (!k) return; if (k === '*') { const v = on().length < SIGHTS.length; cfg.see = v ? Object.fromEntries(SIGHTS.map((q) => [q[0], 1])) : {}; } else if (cfg.see[k]) delete cfg.see[k]; else cfg.see[k] = 1; cfg.sights = on().length ? 1 : 0; spent.clear(); paint(); draw(); X.save(); });
  return { open() { X.closeAll(); draw(); X.show(); },
    // 1 while the walk should hold at 1x
    tick(dt) {
      const see = cfg.see, P = X.P(), S = X.S(), d = X.dir(); rest -= dt; let k = 0; const look = (o, max) => { const t = spent.get(o) || 0; if (t < max) { spent.set(o, t + dt); k = 1; } };
      if (see.view) for (const v of places) { const a = (v.s - S.s) * d; if (a < 34 && a > -12) look(v, 60); }
      if (see.people) for (const w of X.passers()) if (Math.abs(w.s - S.s) < 20 && (w.s - S.s) * d > -3) look(w, 9);
      for (const a of X.small()) if (see[kindOf(a.kind)] && Math.hypot(a.x - P.x, a.z - P.z) < 13) look(a, 9);
      for (const a of X.herd()) if (see[a.bird ? 'bird' : 'big']) look(a, 9);
      if (see.bird) for (const a of X.hawks()) if (Math.hypot(a.x - P.x, a.z - P.z) < (a.sky ? 60 : 16)) look(a, 9);
      if (see.fly) { if (hold > 0) { hold -= dt; k = 1; if (hold <= 0) rest = 75; } else if (rest <= 0 && X.flies().some((b) => Math.hypot(b.p.x - P.x, b.p.z - P.z) < 6)) hold = 7; }
      if (spent.size > 60) spent.delete(spent.keys().next().value); return k;
    } };
}
