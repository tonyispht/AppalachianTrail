// Miles or kilometres, pounds or kilograms (same file in all four games; one choice for all of them in localStorage['trails-units']).
// The game thinks, saves and reports in miles, feet, pounds and °F. Only what is SHOWN changes: `say()` rewrites the units in a finished sentence, and
// `watchUnits()` does that to every text that appears on the page, before it is painted. So new texts need nothing special, as long as the number and
// its unit are in one piece of text ("12.3 mi", "mile 812.4", "8 lb", "1,200 ft", "70°F", "3 mph", "14 oz"). Where they are apart (a table heading, a
// picture, an input) use `per`, `pair` or `say` there. Signs out in the world stay in miles, like the real ones. `data-raw` on an element = leave alone.
const KEY = 'trails-units', get = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };
// the first time: metric, unless the player seems to be in the United States (or Liberia, Myanmar). Browsers in Europe are often set to US English, so the clock decides first.
function guess() {
  let zone = '', lang = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; lang = navigator.language || ''; } catch { /* old browser */ }
  const region = (lang.match(/[-_]([A-Z]{2})\b/i)?.[1] || '').toUpperCase(), metric = /^(Europe|Asia|Africa|Australia|Atlantic|Indian|Arctic|Antarctica)\//.test(zone) && zone !== 'Africa/Monrovia' ? true : region ? !['US', 'LR', 'MM'].includes(region) : !!lang && !/^en/i.test(lang);
  return { dist: metric ? 'km' : 'mi', wt: metric ? 'kg' : 'lb' };
}
const read = () => { const q = get(), g = guess(); return { dist: ['mi', 'km'].includes(q?.dist) ? q.dist : g.dist, wt: ['lb', 'kg'].includes(q?.wt) ? q.wt : g.wt }; };
export const units = read();
export const metric = () => units.dist === 'km', kilos = () => units.wt === 'kg';
const FACTOR = { mi: 1.609344, ft: 0.3048, lb: 0.45359237, oz: 28.349523 };
// what to multiply a number by before showing it: per('mi'), per('ft'), per('lb'), per('oz')
export const per = (u) => ((u === 'mi' || u === 'ft' ? metric() : kilos()) ? FACTOR[u] : 1);
export const unit = (u) => ({ mi: metric() ? 'km' : 'mi', ft: metric() ? 'm' : 'ft', lb: kilos() ? 'kg' : 'lb', oz: kilos() ? 'g' : 'oz' })[u];
// a number and its label when they are shown apart: pair('812.4', 'miles walked') -> ['1307.4', 'km walked']
export function pair(v, label) {
  const m = label.match(/^(miles|feet) (.*)$/); if (!m || !metric()) return [v, label]; const mi = m[1] === 'miles';
  return [num(v, mi ? FACTOR.mi : FACTOR.ft, mi ? undefined : 0), `${mi ? 'km' : 'metres'} ${m[2]}`];
}

/* ---------- rewriting a sentence ---------- */
const N = '\\d[\\d,]*(?:\\.\\d+)?', show = (v, d, group) => (group ? v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : v.toFixed(d)), val = (t) => +String(t).replace(/,/g, '');
// d: decimals wanted; otherwise as many as the text had
function num(t, k, d) { t = String(t); const v = val(t) * k, had = (t.split('.')[1] || '').length; return show(v, d ?? had, t.includes(',') || (v >= 1000 && val(t) < 1000 && !had)); }
const km = (t) => num(t, FACTOR.mi, /\./.test(t) ? undefined : val(t) <= 5 && val(t) > 0 ? 1 : 0), m = (t) => num(t, FACTOR.ft, val(t) < 10 && val(t) > 0 ? 1 : 0);
const kg = (t) => num(t, FACTOR.lb, val(t) > 0 && val(t) * FACTOR.lb < 20 ? Math.max(1, (t.split('.')[1] || '').length) : 0), kmh = (t) => num(t, FACTOR.mi), celsius = (t) => String(Math.round((val(t.replace(/[−–]/, '-')) - 32) / 1.8)).replace(/^-/, '−').replace(/^−0$/, '0');
const ONE = { three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, two: 2, one: 1, a: 1 }, W = Object.keys(ONE).join('|');
const WORDY = new RegExp(`(?<!\\b(?:and|or|to|hundred|thousand|half)[ -])\\b((?:(?:${W}) hundred)|(?:${W})(?:-(?:three|four|five|six|seven|eight|nine|two|one))?) (miles|feet|pounds)\\b`, 'gi');
const round2 = (v) => { const k = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1); return v < 10 ? Math.round(v) : Math.round(v / k) * k; };
const wordy = (all, w, u) => { const t = w.toLowerCase(), p = t.replace(' hundred', '').split('-'), v = p.reduce((a, x) => a + ONE[x], 0) * (/hundred/.test(t) ? 100 : 1); if (v < 3 || (u === 'pounds' ? !kilos() : !metric())) return all; return u === 'miles' ? `${round2(v * FACTOR.mi).toLocaleString('en-US')} km` : u === 'feet' ? `${round2(v * FACTOR.ft).toLocaleString('en-US')} metres` : `${round2(v * FACTOR.lb)} kg`; };
const R = (s, f = 'g') => new RegExp(s.replaceAll('#', `(${N})`), f);
const DIST = [
  [R('(\\d) m \\(# ft\\)'), '$1 m'],                                                          // already said in metres
  [R('^((?:\\D*\\s)?)(\\d[\\d,]*00) miles$'), (a, p, n) => `${p}${n}\u2060 miles (${km(n)} km)`],            // the hundred-mile markers are laid out in miles
  [R('\\b([Mm])ile # (→|to|of) #(?! [A-Z][a-z])'), (a, c, x, w, y) => `${c === 'M' ? 'Km' : 'km'} ${num(x, FACTOR.mi)} ${w} ${num(y, FACTOR.mi)}`],
  [R('\\b([Mm])ile #(?![\\d,.]*\\d)(?! [A-Z][a-z])'), (a, c, x) => `${c === 'M' ? 'Km' : 'km'} ${num(x, FACTOR.mi)}`],       // but not "Mile 5 Camp", which is a name
  [R('# ?(-|–|to|or) ?# ?(?:miles?|mi)\\b'), (a, x, w, y) => `${km(x)}${/\w/.test(w) ? ` ${w} ` : w}${km(y)} km`],
  [R('# ?(-|–|to|or) ?# ?(?:feet|ft)\\b'), (a, x, w, y) => `${m(x)}${/\w/.test(w) ? ` ${w} ` : w}${m(y)} m`],
  [R('# ?(?:mph|miles an hour)\\b'), (a, x) => `${kmh(x)} km/h`],
  [R('\\b#-mile\\b'), (a, x) => `${km(x)}-km`], [R('\\b#-foot\\b'), (a, x) => `${m(x)}-metre`],
  [R('# ?(?:miles?|mi)\\b'), (a, x) => `${km(x)} km`],
  [R('# ?(?:feet|foot|ft)\\b'), (a, x) => `${m(x)} m`],
  [/([−–-]?\d+(?:\.\d+)?) ?°F\b/g, (a, x) => `${celsius(x)}°C`],
];
const WEIGHT = [
  [R('# lb \\(started #\\)'), (a, x, y) => `${kg(x)} kg (started ${kg(y)})`],
  [R('# lb \\(([+−])# since'), (a, x, s, y) => `${kg(x)} kg (${s}${num(y, FACTOR.lb, 1)} since`],
  [R('# lb of #(?! ?(?:lb|L|days?)\\b)'), (a, x, y) => `${kg(x)} kg of ${kg(y)}`],
  [R('# ?(-|–|to|or) ?# ?(?:lbs?|pounds)\\b'), (a, x, w, y) => `${kg(x)}${/\w/.test(w) ? ` ${w} ` : w}${kg(y)} kg`],
  [R('\\b#-pound\\b'), (a, x) => `${kg(x)}-kg`], [R('# ?(?:lbs?|pounds?)\\b'), (a, x) => `${kg(x)} kg`],
  [R('# ?(?:oz|ounces?)\\b'), (a, x) => `${num(x, FACTOR.oz, 0)} g`],
];
const ANY = /\d ?-?(?:mi|miles?|mph|ft|feet|foot|lbs?|pounds?|oz|ounces?|°F)\b|[Mm]ile \d|(?:[a-z]|hundred) (?:miles|feet|pounds)\b/;
export function say(text) {
  if ((!metric() && !kilos()) || !ANY.test(text)) return text; let t = String(text);
  if (metric()) for (const [r, f] of DIST) t = t.replace(r, f); if (kilos()) for (const [r, f] of WEIGHT) t = t.replace(r, f);
  return t.replace(WORDY, wordy);
}

/* ---------- the page ---------- */
const RAW = 'script,style,textarea,[contenteditable],[data-raw],#says,#sayBox,#dev,#devBar,#ownerDash,#watchBar,#watchBox,#spawnBox,#lg_real', was = new WeakMap();      // what other players typed, and the owner's tools, stay as they are
function fix(n) {
  const r = was.get(n), src = r && n.data === r.out ? r.src : n.data; if (!r && !ANY.test(src)) return;
  const out = ANY.test(src) && !n.parentElement?.closest(RAW) ? say(src) : src; was.set(n, { src, out }); if (n.data !== out) n.data = out;
}
function walk(root) { if (root.nodeType === 3) return fix(root); if (root.nodeType !== 1 || root.matches('script,style')) return; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) fix(n); }
let eye = null; const tell = new Set();
const start = () => { if (eye || (!metric() && !kilos())) return; walk(document.body); eye = new MutationObserver((l) => { for (const q of l) if (q.type === 'characterData') fix(q.target); else for (const n of q.addedNodes) walk(n); }); eye.observe(document.body, { childList: true, subtree: true, characterData: true }); };
const apply = () => { start(); walk(document.body); for (const f of tell) f(); for (const s of document.querySelectorAll('select[data-units]')) s.value = units[s.dataset.units]; };
export function setUnits(q) { Object.assign(units, q); try { localStorage.setItem(KEY, JSON.stringify(units)); } catch { /* private window */ } apply(); }
// starts it, and wires every <select data-units="dist|wt">. onChange runs after a change (redraw pictures and the like)
export function watchUnits(onChange) {
  if (onChange) tell.add(onChange); start(); for (const s of document.querySelectorAll('select[data-units]')) s.value = units[s.dataset.units];
  document.addEventListener('change', (e) => { const k = e.target?.dataset?.units; if (k) setUnits({ [k]: e.target.value }); });
  addEventListener('storage', (e) => { if (e.key === KEY) { Object.assign(units, read()); apply(); } });
}
