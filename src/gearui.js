// The gear list: tick what comes along, pick the kind, change any weight or price, add your own things.
import { per, unit, kilos } from './units.js';
import * as G from './gear.js';
import * as U from './supplies.js';
import { bedOf, bedEditor, bedLike, bedName, keepBed } from './bed.js';
import { file } from './util.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const num = (v, max) => Math.max(0, Math.min(max, +v || 0));
const shown = (oz) => (kilos() ? Math.round(oz * per('oz')) : oz), typed = (v) => (kilos() ? Math.min(640, num(v, 18200) / per('oz')) : num(v, 640));      // weights are kept in ounces
const fields = (key, oz, cost, label) => `<label><input type="number" inputmode="decimal" min="0" step="${kilos() ? 1 : 0.5}" data-oz="${key}" value="${shown(oz)}" aria-label="${label} weight in ${kilos() ? 'grams' : 'ounces'}"> ${unit('oz')}</label><label>$<input type="number" inputmode="decimal" min="0" step="1" data-cost="${key}" value="${cost}" aria-label="${label} price"></label>`;

// picture cards for what thru-hikers really carry: weight first, because that is what you feel
const cards = (S, id, title, kind) => `<div class="picks"><h4>${title}</h4><div class="pickrow">${G.ITEMS.find((i) => i.id === id).variants.filter(([v]) => G.PICKS[v] && (!kind || G.kindOf(v) === kind)).map(([v, n, oz, cost]) => {
  const p = G.PICKS[v], on = S.gear[id].on && S.gear[id].v === v;
  return `<div class="pick${on ? ' on' : ''}"><button data-s="pick_${id}_${v}" aria-pressed="${!!on}"><img src="${file(`assets/gear/${v}.webp`)}" alt="" width="320" height="200" loading="lazy"><b>${n}</b><span class="lb">${shown(oz)} ${unit('oz')}${kilos() ? '' : ` · ${(oz / 16).toFixed(1)} lb`}</span><span>$${cost}</span><small>${p.by}</small><small>${p.note}</small><i>${on ? '✓ In your pack' : 'Choose'}</i></button><a href="${p.url}" target="_blank" rel="noopener">See the real one ↗</a></div>`;
}).join('')}</div></div>`;
const popular = (S, id, locked) => (id === 'backpack' ? cards(S, id, '🎒 Most carried on the A.T.') : id === 'shelter' && !locked ? cards(S, id, '⛺ Most carried tents', 'tent') + cards(S, id, '🌲 Most carried hammocks', 'hammock') : '');

const shelterRow = (S, locked) => {
  const g = S.gear.shelter, more = (g.more || []).filter((m) => m.v !== g.v), rest = G.SHELTERS.filter((v) => v[0] !== g.v);
  return `${locked ? `${more.length ? `<small>Also in the pack: ${more.map((m) => G.shelterName(m.v)).join(', ')}.</small>` : ''}<small>🔒 On a Real Hike you trade shelters 🤝 with hikers at camps, shelters and on the trail. In a town you can also buy one, carry a second or send one home.</small>`
    : g.on ? `<small>Carry a second one too? It weighs what it weighs:</small><div class="more">${rest.map(([v, n, oz]) => `<label><input type="checkbox" data-more="${v}"${more.some((m) => m.v === v) ? ' checked' : ''}> ${n} (${shown(oz)} ${unit('oz')})</label>`).join('')}</div>` : ''}<button data-s="bedstyle">🎨 ${locked ? 'Change its style and colors' : 'Choose the style and colors'}</button>`;
};

export function gearHTML(S, { days, msg, mode } = {}) {
  G.ensure(S);
  const locked = days === undefined && S.mode !== 'peaceful';          // on a Real Hike the shelter you set off with is the one you have, until a town
  let group = '', rows = '';
  for (const it of G.ITEMS) {
    if (it.group !== group) rows += `<h3>${group = it.group}</h3>`;
    const g = S.gear[it.id], blocked = G.packless(S) && it.id !== 'backpack' && !G.PACKLESS_OK.has(it.id);
    rows += `<div class="gear${g.on && !blocked ? '' : ' off'}" data-item="${it.id}">
      <label class="take"><input type="checkbox" data-on="${it.id}"${g.on && !blocked ? ' checked' : ''}${blocked || (locked && it.id === 'shelter') ? ' disabled' : ''}> <b>${it.name}</b></label>
      <div class="spec">${it.variants.length > 1 ? `<select data-v="${it.id}" aria-label="Kind of ${it.name}"${locked && it.id === 'shelter' ? ' disabled' : ''}>${it.variants.map(([v, n]) => `<option value="${v}"${v === g.v ? ' selected' : ''}>${n}</option>`).join('')}</select>` : ''}${fields(it.id, G.ozOf(S, it.id), G.costOf(S, it.id), it.name)}</div>
      ${blocked ? '<small>Needs a pack. Tick Backpack to bring it.</small>' : it.id === 'backpack' ? `<small>Untick to hike without a pack: one ${G.PACKLESS_WATER} L bottle, ${G.PACKLESS_FOOD} lb of food, and only pocket-sized gear.</small>` : it.effect ? `<small>${it.effect}</small>` : ''}${blocked ? '' : popular(S, it.id, locked)}${it.id === 'shelter' && !blocked ? shelterRow(S, locked) : ''}</div>`;
  }
  const own = S.custom.map((c, i) => `<div class="gear${c.on ? '' : ' off'}" data-item="c${i}"><label class="take"><input type="checkbox" data-on="c${i}"${c.on ? ' checked' : ''}> <b>${esc(c.name)}</b></label>
      <div class="spec">${fields('c' + i, c.oz, c.cost, esc(c.name))}<button data-s="drop${i}" title="Remove">✕</button></div></div>`).join('');
  return `<h2>🎒 Your gear</h2>${msg ? `<p class="good">${msg}</p>` : ''}
    <p>Take what you like and leave the rest. Change any weight or price to match your own gear (set the price to 0 for things you already own).</p>
    <div id="gearSum"></div>
    <div class="pair">${Object.entries(G.PRESETS).map(([k, p]) => `<button data-s="pre_${k}">${p.name}</button>`).join('')}</div>
    <label class="opt"><span>Water you can carry</span><select data-cap>${G.CAPS.filter((c) => !G.packless(S) || c <= G.PACKLESS_WATER).map((c) => `<option value="${c}"${c === S.waterCap ? ' selected' : ''}>${c} L</option>`).join('')}</select></label>
    ${days === undefined ? '' : `<label class="opt"><span>Food to start with</span><select data-days>${[0, 1, 2, 3, 4, 5, 6].map((d) => `<option value="${d}"${d === days ? ' selected' : ''}>${d ? `${d} day${d > 1 ? 's' : ''} (${d * 2} lb)` : 'None'}</option>`).join('')}</select></label>
    <label class="opt"><span>Moleskin patches</span><select data-kits>${[0, 1, 2, 3, 4, 6].map((d) => `<option${d === S.kits ? ' selected' : ''}>${d}</option>`).join('')}</select></label>`}
    ${(mode || S.mode) !== 'peaceful' ? '<p class="note">In a Real Hike every ounce counts: your pack weight slows you, wears your feet and drains your energy, and anything you leave behind is missed.</p>' : `<label class="opt"><span>Going without changes the hike<br><small>Off: only the weight counts</small></span><input type="checkbox" data-fx${S.gearFx === false ? '' : ' checked'}></label>`}
    ${rows}
    <h3>Your own things</h3>${own}
    <div class="gear add"><input id="own_name" maxlength="28" placeholder="Something else…"><div class="spec"><label><input id="own_oz" type="number" inputmode="decimal" min="0" placeholder="0"> ${unit('oz')}</label><label>$<input id="own_cost" type="number" inputmode="decimal" min="0" placeholder="0"></label><button data-s="add">Add</button></div></div>
    <div class="choices"><button data-s="close" class="primary">Done</button></div>`;
}

export function summary(S) {
  const t = G.totals(S);
  return `<b>${t.lb.toFixed(1)} lb</b> base weight (${G.classOf(t.lb)}) · <b>$${Math.round(t.cost).toLocaleString()}</b> · ${t.n} item${t.n === 1 ? '' : 's'}<br><small>With food and water: ${U.weight(S).toFixed(1)} lb ${U.share(S) ? ` (${Math.round(U.share(S) * 100)}% of your body weight)` : ''} · walking speed ${Math.round(U.speedFactor(S) * 100)}%</small>`;
}

// show the gear list in the sheet; `open(html)` paints it and returns the table of button actions
export function gearSheet(S, open, { days, onDays, onClose, msg, mode } = {}) {
  const root = document.getElementById('sheet'), locked = days === undefined && S.mode !== 'peaceful';
  const sacts = open(gearHTML(S, { days, msg, mode }));
  const sum = () => { S.water = Math.min(S.water, S.waterCap); document.getElementById('gearSum').innerHTML = summary(S); };
  const redraw = (opts = {}) => { const y = root.scrollTop; gearSheet(S, open, { days, onDays, onClose, mode, ...opts }); root.scrollTop = y; };
  const entry = (key) => (key[0] === 'c' && S.custom[+key.slice(1)]) || S.gear[key];
  root.onchange = (ev) => {
    const el = ev.target, d = el.dataset;
    if (d.more !== undefined) { if (el.checked) G.addShelter(S, d.more); else G.dropShelter(S, d.more); return sum(); }
    if (d.on !== undefined) {
      entry(d.on).on = el.checked; el.closest('.gear').classList.toggle('off', !el.checked);
      if (d.on === 'backpack' && G.counts(S)) {                     // with no pack, what does not fit in a pocket stays home
        if (!el.checked) { for (const it of G.ITEMS) if (!G.PACKLESS_OK.has(it.id) && it.id !== 'backpack' && !(locked && it.id === 'shelter')) S.gear[it.id].on = false; S.waterCap = Math.min(S.waterCap, G.PACKLESS_WATER); S.food = Math.min(S.food, G.PACKLESS_FOOD); }
        S.water = Math.min(S.water, S.waterCap); return redraw();
      }
      if (d.on === 'shelter') return redraw();
    }
    else if (d.v !== undefined) {
      const g = S.gear[d.v]; g.v = el.value; g.on = true; delete g.oz; delete g.cost; if (g.more) g.more = g.more.filter((m) => m.v !== g.v);
      if (d.v === 'shelter') bedLike(S, g.v);
      return redraw();
    } else if (d.oz !== undefined) { entry(d.oz).oz = typed(el.value); el.value = shown(entry(d.oz).oz); }
    else if (d.cost !== undefined) { el.value = entry(d.cost).cost = num(el.value, 99999); }
    else if (d.cap !== undefined) { S.waterCap = +el.value; if (days !== undefined) S.water = S.waterCap; }
    else if (d.days !== undefined) { days = +el.value; onDays(days); }
    else if (d.kits !== undefined) S.kits = +el.value;
    else if (d.fx !== undefined) S.gearFx = el.checked;
    else return;
    sum();
  };
  for (const k of Object.keys(G.PRESETS)) sacts['pre_' + k] = () => { const own = S.gear.shelter; G.preset(S, k); if (locked) S.gear.shelter = own; if (days !== undefined) S.water = S.waterCap; redraw({ msg: `${G.PRESETS[k].name}: now change anything you like.` }); };
  for (const it of G.ITEMS) for (const [v] of it.variants) if (G.PICKS[v]) sacts[`pick_${it.id}_${v}`] = () => {
    if (locked && it.id === 'shelter') return;
    const g = S.gear[it.id], old = root.querySelector(`[data-item="${it.id}"]`), was = [...old.querySelectorAll('.pickrow')].map((e) => e.scrollLeft);
    g.on = true; g.v = v; delete g.oz; delete g.cost; if (g.more) g.more = g.more.filter((m) => m.v !== v); if (it.id === 'shelter') bedLike(S, v);
    redraw(); root.querySelectorAll(`[data-item="${it.id}"] .pickrow`).forEach((e, i) => { e.scrollLeft = was[i] || 0; });
  };
  S.custom.forEach((c, i) => { sacts['drop' + i] = () => { S.custom.splice(i, 1); redraw(); }; });
  sacts.add = () => {
    const name = document.getElementById('own_name').value.trim();
    if (!name) { document.getElementById('own_name').focus(); return; }
    S.custom.push({ name, oz: typed(document.getElementById('own_oz').value), cost: num(document.getElementById('own_cost').value, 99999), on: true });
    redraw();
  };
  sacts.bedstyle = () => {          // the shelter you carry decides the kind on a Real Hike, so picking one here packs it
    const b = bedOf(S), g = S.gear.shelter, y = root.scrollTop, mine = [...new Set(G.shelters(S).map((m) => G.kindOf(m.v)))], now = mine[0] || 'cowboy'; if (!mine.includes(b.kind)) b.kind = now;
    const pack = (q) => { const v = q.kind; if (v === 'cowboy') { g.on = false; return; } if (g.on && G.shelters(S).some((m) => G.kindOf(m.v) === v)) return; if (g.on) g.more = (g.more || []).filter((m) => m.v !== v); g.on = true; g.v = v; delete g.oz; delete g.cost; };
    const sa = open('<h2>🎨 Your camp</h2><p>Pick what you sleep in. Drag the picture to turn it.</p><div id="bedEd"></div><div class="choices"><button data-s="bedok" class="primary">Done</button></div>'); root.onchange = null; root.scrollTop = 0;
    bedEditor(document.getElementById('bedEd'), S, { ...(locked ? { kinds: mine.length ? mine : ['cowboy'] } : {}), onChange: (q) => { if (!locked) pack(q); } }); sa.bedok = () => { keepBed(S); redraw({ msg: `You sleep in: ${bedName(S.bed)}.` }); root.scrollTop = y; };
  };
  sacts.close = () => { root.onchange = null; onClose(); };
  sum();
}
