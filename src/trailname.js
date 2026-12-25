// Every hiker needs a trail name typed by its player (owner's rule, 2026-12-25). Same file in all four trail games.
// The games used to fill in a random name from a short list, so the leaderboard and the dashboard were full of Marmots and Kettles.
// Those old names no longer count as a name: a hiker who still has one is asked for a new one at the next start.
import { sharedHiker, shareName } from './myhiker.js';
const OLD = new Set(['Switchback', 'Pinecone', 'Slowpoke', 'Lantern', 'Blister King', 'Kettle', 'Marmot', 'Sunny Side', 'Root Beer', 'Ridgerunner', 'Acorn', 'Two Sticks', 'Fiddlehead', 'Night Owl', 'Gravy', 'Wren',
  'Mudflap', 'Cypress Knee', 'Gopher', 'Wet Socks', 'Palmetto', 'Night Heron', 'Limpkin', 'Manzanita', 'Ridgeline', 'Sugar Pine', 'Glissade', 'Dusty', 'Cowboy Camp', 'Pumice', 'Six Liters', 'Umbrella',
  'Windmill', 'Cairn', 'Pronghorn', 'Alternate', 'Piñon', 'Snowshoe', 'Geyser', 'Eight Liters', 'Compass',
  'Wanderer', 'Hiker', 'A hiker', 'Your hiker', 'Anonymous', 'Anonymous Hiker', 'Thru-hiker', 'Trail name', 'Name', 'No name', 'None', 'Unnamed', 'Player'].map((n) => n.toLowerCase()));
export const tidy = (v) => String(v ?? '').replace(/[\u0000-\u001f<>"]/g, '').replace(/\s+/g, ' ').trim().slice(0, 18).trim();
// why this cannot be a trail name, or ''
export function nameProblem(v) {
  const n = tidy(v);
  if (!n) return 'Type a trail name for your hiker first.';
  if ((n.match(/\p{L}/gu) || []).length < 2) return 'Use at least two letters.';
  if (OLD.has(n.toLowerCase())) return `Lots of hikers are already called ${n}. Pick a name of your own.`;
  if (/https?:|www\.|\.com|\.net|@\w+\.\w+/i.test(n) || /\d{6,}/.test(n.replace(/[\s.-]/g, ''))) return 'No links or long numbers, please.';      // the leaderboard would show these as "Anonymous Hiker"
  return '';
}
// what to put in the box: a name the player chose before, here or on another trail. Never one made up by the game
export const suggest = (S) => [S.name, !S.ownHiker && sharedHiker()?.name].find((n) => n && !nameProblem(n)) || '';
// a hike left waiting during a visit or a festival gets the name too, or the old one comes back with it
function rename(S, n) { S.name = n; for (const k of ['visit', 'fest']) { try { if (S[k]?.back) { const b = JSON.parse(S[k].back); b.name = n; S[k].back = JSON.stringify(b); } } catch { /* odd save */ } } }

const CSS = `#nameBox{position:fixed;inset:0;z-index:19;display:flex;align-items:flex-start;justify-content:center;overflow:auto;background:rgba(6,12,8,.8);padding:max(14vh,env(safe-area-inset-top)) 16px 24px;box-sizing:border-box;color:#f4efdc;text-align:left}
#nameBox form{width:min(420px,100%);box-sizing:border-box;padding:20px;border-radius:18px;background:#16251c;border:1px solid rgba(240,232,200,.25)}#nameBox h2{font:700 25px/1.15 Georgia,serif;margin:0 0 8px}#nameBox p{margin:0 0 14px;font-size:14.5px;line-height:1.45;opacity:.9}
#nameBox input{width:100%;box-sizing:border-box;min-height:52px;border-radius:12px;border:1px solid rgba(240,232,200,.45);background:#0c140f;color:#f4efdc;font:600 19px system-ui,sans-serif;padding:8px 14px;user-select:text;-webkit-user-select:text}
#nameBox .bad{min-height:20px;margin:8px 0;color:#ffb39c;opacity:1;font-weight:600}#nameBox .row{display:flex;gap:8px;border:0;padding:0}#nameBox button{min-height:50px;font-size:16px;flex:1}#nameBox .main{flex:2;background:#a9cf7e;color:#10180f;font-weight:700}`;
// asks for a name when there is none yet; then() runs inside the tap, so full screen still works
export function named(S, then, save) {
  if (!nameProblem(S.name)) return then();
  const was = tidy(S.name), had = !!was && was !== 'Wanderer';
  if (!document.getElementById('nameCss')) { const s = document.createElement('style'); s.id = 'nameCss'; s.textContent = CSS; document.head.appendChild(s); }
  document.getElementById('nameBox')?.remove(); const el = document.createElement('div'); el.id = 'nameBox'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Choose a trail name');
  el.innerHTML = `<form><h2>${had ? 'Time for a name of your own' : 'What’s your trail name?'}</h2><p>${had ? `The game used to hand out names like “${was}”, so many hikers ended up with the same one. Your hike and your miles stay exactly as they are.` : 'Other hikers see it on the trail and on the leaderboard.'}</p>
    <input maxlength="18" aria-label="Trail name" placeholder="Type your trail name" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done"><p class="bad" role="alert"></p><div class="row"><button type="button" data-n="back">Back</button><button class="main">🥾 That’s me</button></div></form>`;
  const box = el.querySelector('input'), bad = el.querySelector('.bad'), shut = () => { el.remove(); removeEventListener('keydown', key, true); }, key = (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); shut(); } };
  box.value = suggest(S); addEventListener('keydown', key, true); box.oninput = () => { bad.textContent = ''; }; el.querySelector('[data-n]').onclick = shut;
  el.querySelector('form').onsubmit = (e) => { e.preventDefault(); const no = nameProblem(box.value); bad.textContent = no; if (no) return box.focus(); rename(S, tidy(box.value)); shareName(S); shut(); save?.(); then(); };
  document.body.appendChild(el); box.focus({ preventScroll: true });
}
