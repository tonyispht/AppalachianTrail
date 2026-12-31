// The trail maintenance badge of honor (owner's wish, 2026-12-31): for whoever has sent 20 or more problem reports, over all four trails together. Same file in all four trail games.
// The servers count (POST /api/report/answers gives `total`: what this browser sent to that game and the owner did not delete). Here only the last answers are kept, in
// localStorage 'trails-reports' = { n: { appalachian, pct, cdt, florida }, got: when the badge was earned, off: 1 = not worn }. All four games share one address, so one count serves them all.
import { sewPatch } from './donor.js';
export const GOAL = 20;
const KEY = 'trails-reports', ALL = { appalachian: ['at-visitor', 'ai-showcase-api'], pct: ['pct-visitor', 'pacific-crest-trail'], cdt: ['cdt-visitor', 'continental-divide-trail'], florida: ['ft-visitor', 'florida-trail'] };
const read = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); return d && typeof d === 'object' ? { ...d, n: d.n || {} } : { n: {} }; } catch { return { n: {} }; } };
let me = read(), X = null, asked = 0; const write = () => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch { /* private window: it lasts until the page closes */ } };
export const reportsSent = () => Object.values(me.n).reduce((a, b) => a + (b > 0 ? +b : 0), 0), hasBadge = () => reportsSent() >= GOAL, badgeOn = () => hasBadge() && !me.off;
/** a server has counted: site = this game's name there */
export function counted(site, total) {
  if (!(site in ALL) || !Number.isInteger(total) || total < 0 || me.n[site] === total) return; const had = hasBadge(); me = read(); me.n[site] = total; const now = hasBadge(), first = now && !me.got; if (first) me.got = Date.now(); write();
  if (now !== had || first) X?.changed(first);
}
/** the other three trails, asked only when the report page is open or something was sent */
export async function countAll(skip) {
  if (X?.test || Date.now() - asked < 60000) return; asked = Date.now();
  await Promise.all(Object.entries(ALL).map(async ([site, [k, w]]) => { if (site === skip) return; let v = ''; try { v = localStorage.getItem(k) || ''; } catch { /* blocked */ } if (!v) return;
    try { const r = await fetch(`https://${w}.tonyispht.workers.dev/api/report/answers`, { method: 'POST', body: JSON.stringify({ visitor: v, seen: [] }), signal: AbortSignal.timeout?.(20000) }); if (r.ok) counted(site, (await r.json()).total); } catch { /* another time */ } }));
}
let art = null;
export function badgeArt() {
  if (art) return art; const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), T = Math.PI * 2, C = 256;
  const shield = (k) => { g.beginPath(); g.moveTo(C, C - 246 * k); g.bezierCurveTo(C + 90 * k, C - 200 * k, C + 150 * k, C - 196 * k, C + 206 * k, C - 200 * k); g.bezierCurveTo(C + 226 * k, C + 30 * k, C + 150 * k, C + 180 * k, C, C + 250 * k); g.bezierCurveTo(C - 150 * k, C + 180 * k, C - 226 * k, C + 30 * k, C - 206 * k, C - 200 * k); g.bezierCurveTo(C - 150 * k, C - 196 * k, C - 90 * k, C - 200 * k, C, C - 246 * k); g.closePath(); };
  shield(1); g.fillStyle = '#d9a441'; g.fill(); shield(0.9); g.fillStyle = '#5b2f1c'; g.fill(); g.save(); shield(0.9); g.clip();
  const hill = (f, p) => { g.fillStyle = f; g.beginPath(); g.moveTo(0, 512); for (const [x, y] of p) g.lineTo(x, y); g.lineTo(512, 512); g.fill(); }; g.fillStyle = '#e9b765'; g.fillRect(0, 142, 512, 370); hill('#56795a', [[0, 330], [110, 236], [190, 296], [290, 216], [400, 300], [512, 250]]); hill('#2e5136', [[0, 400], [150, 330], [300, 372], [512, 318]]);
  g.fillStyle = '#5b2f1c'; g.fillRect(0, 0, 512, 146); g.restore();
  // a pulaski and a shovel, crossed
  const tool = (a, head) => { g.save(); g.translate(C, 282); g.rotate(a); g.lineCap = 'round'; g.strokeStyle = '#3a1d10'; g.lineWidth = 25; g.beginPath(); g.moveTo(0, -112); g.lineTo(0, 132); g.stroke(); g.strokeStyle = '#f0c98a'; g.lineWidth = 15; g.stroke(); head(); g.restore(); }, metal = () => { g.fillStyle = '#eef0ea'; g.strokeStyle = '#3a1d10'; g.lineWidth = 7; g.fill(); g.stroke(); };
  tool(0.72, () => { g.beginPath(); g.moveTo(-14, -128); g.lineTo(-74, -142); g.quadraticCurveTo(-88, -108, -74, -74); g.lineTo(-14, -90); g.lineTo(16, -90); g.lineTo(74, -96); g.lineTo(78, -116); g.lineTo(16, -128); g.closePath(); metal(); });
  tool(-0.72, () => { g.beginPath(); g.moveTo(-34, -92); g.lineTo(34, -92); g.lineTo(34, -140); g.quadraticCurveTo(26, -178, 0, -190); g.quadraticCurveTo(-26, -178, -34, -140); g.closePath(); metal(); });
  g.fillStyle = '#ffe9b0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 50px Georgia, serif'; g.fillText('TRAIL', C, 80); g.font = '700 33px Georgia, serif'; g.fillText('MAINTENANCE', C, 121); g.font = '700 27px Georgia, serif'; g.lineWidth = 7; g.strokeStyle = '#1d3323'; g.strokeText('BADGE OF', C, 408); g.fillText('BADGE OF', C, 408); g.strokeText('HONOR', C, 437); g.fillText('HONOR', C, 437);
  g.setLineDash([9, 7]); g.lineWidth = 5; g.strokeStyle = 'rgba(255,240,200,.75)'; shield(0.95); g.stroke(); g.setLineDash([]); return (art = c);
}
/** on the pack, below the supporter patch */
export const sewBadge = (person) => sewPatch(person, badgeOn(), { name: 'steward-patch', art: badgeArt, at: [[0.3, 0.24, 0.38, 0.16, 0.46], [0, -0.2, 0.2]], size: 0.062 });
const put = (n) => { const c = Object.assign(document.createElement('canvas'), { width: n, height: n }); c.getContext('2d').drawImage(badgeArt(), 0, 0, n, n); return c; };
const CSS = `.stwd{display:flex;gap:12px;align-items:center;margin:4px 0 14px;padding:10px 12px;border-radius:14px;background:rgba(240,232,200,.08);border:1px solid rgba(240,232,200,.2)}.stwd canvas{width:62px;height:62px;flex:none}.stwd.no canvas{filter:grayscale(1);opacity:.45}.stwd>div{flex:1;min-width:0;font-size:14px;line-height:1.35}.stwd b{display:block;font-size:15px}.stwd i{display:block;height:7px;border-radius:4px;margin-top:7px;background:rgba(0,0,0,.45);overflow:hidden}.stwd u{display:block;height:100%;background:#d9a441}#reportBox .stwd label{display:flex;gap:9px;align-items:center;margin:6px 0 0;min-height:34px;cursor:pointer}.stwd input{width:22px;height:22px;accent-color:#d9a441}
#stwBox{position:fixed;inset:0;z-index:24;display:grid;place-items:center;background:rgba(5,9,7,.76);padding:14px;box-sizing:border-box}#stwBox>div{width:min(400px,100%);box-sizing:border-box;padding:20px;border-radius:22px;text-align:center;background:linear-gradient(#33241a,#17110c);border:1px solid #d9a441;color:#f8f0dc;font:16px/1.45 system-ui,sans-serif}#stwBox canvas{width:min(190px,38vh);height:min(190px,38vh)}#stwBox h2{font:700 24px/1.15 Georgia,serif;margin:8px 0 6px}#stwBox p{margin:0 0 14px}#stwBox button{width:100%;min-height:50px;font-weight:700}`;
const style = () => { if (document.getElementById('stwCss')) return; const s = document.createElement('style'); s.id = 'stwCss'; s.textContent = CSS; document.head.append(s); };
/** the line on the report page: how many so far */
export function stewardLine(box) {
  if (!Object.keys(me.n).length) return;                          // no server has counted yet
  style(); const n = reportsSent(), left = GOAL - n, el = document.createElement('div'); el.className = 'stwd' + (hasBadge() ? '' : ' no'); el.append(put(124));
  const d = document.createElement('div'); d.innerHTML = hasBadge() ? `<b>Trail Maintenance Badge of Honor</b>${n} reports sent. Thank you for looking after the trail.<label><input type="checkbox" ${me.off ? '' : 'checked'}>Wear it on my pack</label>` : `<b>${n} of ${GOAL} reports</b>${left} more for the Trail Maintenance Badge of Honor. Reports from all four trails count.<i><u style="width:${Math.round(n / GOAL * 100)}%"></u></i>`;
  const c = d.querySelector('input'); if (c) c.onchange = () => { me = read(); if (c.checked) delete me.off; else me.off = 1; write(); X?.changed(false); }; el.append(d); box.replaceChildren(el);
}
/** the moment it is earned. It waits until nothing else is open */
function party() {
  if (document.getElementById('stwBox')) return; if (!X.free()) { setTimeout(party, 2000); return; } style(); const el = document.createElement('div'); el.id = 'stwBox'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Trail Maintenance Badge of Honor');
  el.innerHTML = `<div><h2>Trail Maintenance Badge of Honor</h2><p>You have sent ${reportsSent()} reports and made these trails better for everyone. The badge is on your pack now. Thank you!</p><button>Wear it proudly</button></div>`; el.firstChild.prepend(put(380)); el.onclick = (e) => { e.stopPropagation(); if (e.target === el || e.target.tagName === 'BUTTON') el.remove(); }; document.body.append(el); el.querySelector('button').focus({ preventScroll: true });
}
/** O: { changed() = sew it on or off, free() = nothing else is open, test } */
export function startSteward(O) { X = { ...O, changed(first) { O.changed(); if (first) party(); } }; }
