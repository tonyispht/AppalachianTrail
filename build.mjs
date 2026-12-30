// Bundles the game and its trail data into one self-contained index.html
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, existsSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';
const b64 = (f) => readFileSync('data/' + f).toString('base64');
writeFileSync('data/blobs.js', 'export default ' + JSON.stringify({ path: b64('path.dat'), nearHead: b64('near.bin'), near: b64('near.dat'), farHead: b64('far.bin'), far: b64('far.dat'), people: b64('people.bin') }) + ';\n');
// every file the game loads, and one stamp for the whole set (see file() in util.js and sw.js)
const files = ['assets/gen', 'assets/gear', 'assets/tex', 'assets/snd', 'assets/people', 'data/land', 'data/vista', 'data/hz'].flatMap((d) => readdirSync(d).filter((f) => !f.endsWith('.json')).map((f) => `${d}/${f}`)).concat('data/faces.bin', 'data/life.bin', 'data/sculpt.bin'), hash = createHash('sha256'), sizes = {};
for (const f of files) { const b = readFileSync(f); hash.update(f).update(b); sizes[f] = b.length; }
const ASSETS = hash.digest('hex').slice(0, 10), PREVIEW = process.env.PREVIEW && (process.env.PREVIEW === '1' ? 'preview' : process.env.PREVIEW), git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).split('\n').filter((f) => f && existsSync(f)),
  // a preview in a folder of its own (PREVIEW=preview-hikers) brings along whatever the live game does not have, so the live files stay as they are
  own = PREVIEW && PREVIEW !== 'preview' ? [...new Set([...git('diff', '--name-only', 'origin/main', '--', 'assets', 'data'), ...git('ls-files', '-o', '--exclude-standard', 'assets', 'data')])] : [],
  define = { __PREVIEW__: PREVIEW ? JSON.stringify(PREVIEW) : 'false', __OWN__: JSON.stringify(own), __ASSETS__: JSON.stringify(ASSETS), __TILES__: JSON.stringify(['vista', 'hz'].map((d) => readdirSync('data/' + d).map((f) => f.slice(0, -4)).join(' ')).join('|')) };
const out = await build({ define, entryPoints: ['src/main.js'], bundle: true, minify: !process.env.DEV, format: 'iife', write: false, loader: { '.json': 'json' }, legalComments: 'none' });
const js = out.outputFiles[0].text.replaceAll('</script', '<\\/script');
// a version stamp on every build, shown on the title screen and in the menu
const d = new Date(), z = (n) => String(n).padStart(2, '0');
const version = `v${d.getUTCFullYear()}.${z(d.getUTCMonth() + 1)}.${z(d.getUTCDate())}.${z(d.getUTCHours())}${z(d.getUTCMinutes())}` + (PREVIEW ? PREVIEW === 'preview' ? ' · graphics preview' : ' · hikers preview' : '');
const html = readFileSync('src/page.html', 'utf8').replaceAll('%VERSION%', version).replaceAll('%ICONS%', PREVIEW ? '../assets/icon/' : 'assets/icon/').replace('/*BUNDLE*/', () => js);
// Since 2026-12-30 index.html, sw.js and manifest.webmanifest are Miles From Home, put here by trails/deploy.mjs in the BornToLive repo. NEVER write them here.
// This build makes the earlier game, which stays playable in classic/ with the same saved hikes, and offline.json, which both use.
const classic = (h) => { const n = h.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="../">').replace(/<meta name="game-version"[^>]*>/, '').replace(/<link rel="manifest"[^>]*>/, '').replace('<div id="title" class="hidden">', '<div id="title" class="hidden"><a href="./" style="align-self:center;margin:0 0 10px;padding:10px 18px;border-radius:22px;background:#ff7a5c;color:#2a120b;font-weight:700;text-decoration:none">Back to Miles From Home</a>').replace('</body>', `<script>/* #backup: somebody with a hiker on another device comes from the new game, loads them here and goes back */ if (location.hash === '#backup') { const has = ['at', 'pct', 'cdt', 'ft'].some((k) => { try { return JSON.parse(localStorage.getItem(k + '-hike-v1')).S.hiked > 1; } catch { return false; } }); if (has) location.replace('./'); else { const w = setInterval(() => { if (!window.__booted) return; clearInterval(w); document.querySelector('[data-backup]')?.click(); }, 300); } }</script></body>`); if (n.length < h.length || !n.includes('Back to Miles')) throw Error('classic page'); return n; };
if (!PREVIEW) mkdirSync('classic', { recursive: true });
const page = PREVIEW ? PREVIEW + '/index.html' : 'classic/index.html';
if (PREVIEW) { mkdirSync(PREVIEW, { recursive: true }); if (own.length) { for (const d of ['assets', 'data']) rmSync(PREVIEW + '/' + d, { recursive: true, force: true }); for (const f of own) { mkdirSync(dirname(PREVIEW + '/' + f), { recursive: true }); copyFileSync(f, PREVIEW + '/' + f); } } }
writeFileSync(page, PREVIEW ? html : classic(html));
// the offline app: page first from the network, everything else from the phone
const dir = PREVIEW ? PREVIEW + '/' : '';
if (PREVIEW) writeFileSync(dir + 'sw.js', readFileSync('src/sw.js', 'utf8').replace('%VERSION%', version.split(' ')[0]).replace('%ASSETS%', ASSETS));
writeFileSync(dir + 'offline.json', JSON.stringify({ v: ASSETS, files: sizes }));
if (PREVIEW) writeFileSync(dir + 'manifest.webmanifest', JSON.stringify({ id: PREVIEW ? './?' + PREVIEW : './', name: PREVIEW ? 'Appalachian Trail (preview)' : 'Appalachian Trail: A Thru-Hike', short_name: PREVIEW ? 'AT preview' : 'A.T. Hike', description: 'Walk all 2,197.9 miles of the Appalachian Trail.', start_url: './', scope: './', display: 'fullscreen', display_override: ['fullscreen', 'standalone'], orientation: 'any', background_color: '#14201a', theme_color: '#14201a', categories: ['games'], icons: [[192, 'any'], [512, 'any'], [512, 'maskable']].map(([n, p]) => ({ src: `${PREVIEW ? '../' : ''}assets/icon/${p === 'maskable' ? 'mask' : 'icon'}-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: p })) }, null, 1));
console.log(page, version, (html.length / 1e6).toFixed(2), 'MB');

// the owner dashboard on its own page (same screen as in the game, without loading the game)
if (PREVIEW) process.exit(0);
const dash = await build({ define, entryPoints: ['src/dashboard-web.js'], bundle: true, minify: !process.env.DEV, format: 'iife', write: false, legalComments: 'none' });
const dashJs = dash.outputFiles[0].text.replaceAll('</script', '<\\/script');
writeFileSync('dashboard.html', readFileSync('src/dashboard-page.html', 'utf8').replace('/*BUNDLE*/', () => dashJs));
