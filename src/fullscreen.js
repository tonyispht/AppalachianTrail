// The ⛶ button at the right edge of the screen: whole screen on and off (owner's wish, 2026-12-29; the same file in all four trail games).
// Browsers that cannot do it (Safari on an iPhone) get no button. It hides on the title page, in the film camera and on the clean screen.
const ICON = (on) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${on ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'}"/></svg>`;
const CSS = `#fsBtn{position:fixed;right:max(8px,env(safe-area-inset-right));top:calc(env(safe-area-inset-top) + 126px);z-index:3;width:44px;height:44px;padding:0;display:grid;place-items:center;border-radius:12px;border:1px solid rgba(240,232,200,.3);background:rgba(10,16,12,.5);color:#f6ecc4;opacity:.85;touch-action:manipulation}
body:has(:is(#devBtn,#lastBeast):not(.hidden)) #fsBtn{top:calc(env(safe-area-inset-top) + 172px)}
@media (orientation:landscape) and (max-height:520px){#fsBtn,body:has(:is(#devBtn,#lastBeast):not(.hidden)) #fsBtn{top:calc(env(safe-area-inset-top) + 74px)}}
body:has(#title:not(.hidden)) #fsBtn,body:has(#loading:not(.out)) #fsBtn,body:has(#creator) #fsBtn,body.cine #fsBtn{opacity:0;pointer-events:none}`;
export const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
export function makeFullBtn(toggle) {
  const el = document.documentElement; if (!(el.requestFullscreen || el.webkitRequestFullscreen) || document.fullscreenEnabled === false) return;
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const b = document.createElement('button'); b.id = 'fsBtn'; b.type = 'button'; const paint = () => { const on = isFull(); b.innerHTML = ICON(on); b.title = on ? 'Leave full screen' : 'Full screen'; b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', on); };
  b.onclick = () => { toggle(); b.blur(); }; for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, paint); paint(); document.body.append(b);
}
