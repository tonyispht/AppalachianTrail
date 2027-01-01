// The headlamp button (2026-12-29, owner's wish): beside the full screen button, only while it is dark. Shows the brightness and the charge, and changes the brightness.
// The battery itself is in field.js, sizes and burn times in gear.js. The same file in all four trail games.
export const BEAM = [['Off', 0], ['Low', 15], ['Medium', 34], ['High', 60]];
const CSS = `#lampBtn{position:fixed;right:calc(max(8px,env(safe-area-inset-right)) + 52px);top:calc(env(safe-area-inset-top) + 126px);z-index:3;width:44px;height:44px;padding:0 0 5px;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;overflow:hidden;border:1px solid rgba(255,226,150,.5);background:rgba(10,16,12,.6);color:#ffeec0;font:600 10px/1 system-ui,sans-serif;white-space:nowrap;touch-action:manipulation}
#lampBtn b{font-size:16px;line-height:1;font-weight:400}#lampBtn i{position:absolute;left:6px;right:6px;bottom:4px;height:3px;border-radius:2px;background:#ffffff2e;overflow:hidden}#lampBtn i::before{content:'';position:absolute;inset:0;width:var(--p);background:#a5e58a;border-radius:2px}#lampBtn.low i::before{background:#ff8a6a}#lampBtn.off b{filter:grayscale(1) brightness(.7)}
#lampBtn.hidden{display:none}#lampBtn.off{color:#b9b39c;border-color:rgba(240,232,200,.3)}#lampBtn.low{border-color:#ff8a6a;background:rgba(120,42,22,.8);color:#fff}
body:has(:is(#devBtn,#lastBeast):not(.hidden)) #lampBtn{top:calc(env(safe-area-inset-top) + 172px)}
@media (orientation:landscape) and (max-height:520px){#lampBtn,body:has(:is(#devBtn,#lastBeast):not(.hidden)) #lampBtn{top:calc(env(safe-area-inset-top) + 74px)}}
body:has(#title:not(.hidden)) #lampBtn,body:has(#loading:not(.out)) #lampBtn,body:has(#creator) #lampBtn,body.cine #lampBtn,body.clean #lampBtn{opacity:0;pointer-events:none}`;
export function lampButton(X) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const b = document.createElement('button'); b.id = 'lampBtn'; b.type = 'button'; b.className = 'hidden'; document.body.appendChild(b); let was = '';
  const paint = () => {
    const q = X.state(), c = q.show ? (q.dead ? 'low' : !q.level ? 'off' : q.pct !== null && q.pct <= 20 ? 'low' : '') : 'hidden', t = q.dead ? 'Empty' : ['Off', 'Low', 'Med', 'High'][q.level], k = c + t + (q.pct === null ? '' : Math.ceil(q.pct)); if (k === was) return; was = k;
    b.className = c; b.innerHTML = `<b>🔦</b>${t}${q.pct === null ? '' : `<i style="--p:${q.dead ? 0 : Math.ceil(q.pct)}%"></i>`}`; // a small square (2026-12-31): the charge is the bar, a wide one covered its neighbours
    b.title = 'Headlamp brightness (B)'; b.setAttribute('aria-label', `Headlamp: ${q.dead ? 'empty, tap to charge' : `${BEAM[q.level][0]}${q.pct === null ? '' : `, ${Math.ceil(q.pct)} percent`}`}`);
  };
  const press = () => { if (X.state().show) { X.press(); paint(); } }; b.onclick = press;
  addEventListener('keydown', (e) => { if (e.code === 'KeyB' && !e.repeat && !e.ctrlKey && !e.metaKey && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) press(); });
  return { paint };
}
