// Bundles the game and its trail data into one self-contained index.html
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const b64 = (f) => readFileSync('data/' + f).toString('base64');
writeFileSync('data/blobs.js', 'export default ' + JSON.stringify({ path: b64('path.dat'), nearHead: b64('near.bin'), near: b64('near.dat'), farHead: b64('far.bin'), far: b64('far.dat'), people: b64('people.bin') }) + ';\n');
// every file the game loads, and one stamp for the whole set (see file() in util.js and sw.js)
const files = ['assets/gen', 'assets/tex', 'assets/snd', 'assets/people', 'data/land', 'data/vista', 'data/hz'].flatMap((d) => readdirSync(d).filter((f) => !f.endsWith('.json')).map((f) => `${d}/${f}`)).concat('data/faces.bin'), hash = createHash('sha256'), sizes = {};
for (const f of files) { const b = readFileSync(f); hash.update(f).update(b); sizes[f] = b.length; }
const ASSETS = hash.digest('hex').slice(0, 10), PREVIEW = !!process.env.PREVIEW, define = { __PREVIEW__: String(PREVIEW), __ASSETS__: JSON.stringify(ASSETS), __TILES__: JSON.stringify(['vista', 'hz'].map((d) => readdirSync('data/' + d).map((f) => f.slice(0, -4)).join(' ')).join('|')) };
const out = await build({ define, entryPoints: ['src/main.js'], bundle: true, minify: !process.env.DEV, format: 'iife', write: false, loader: { '.json': 'json' }, legalComments: 'none' });
const js = out.outputFiles[0].text.replaceAll('</script', '<\\/script');
// a version stamp on every build, shown on the title screen and in the menu
const d = new Date(), z = (n) => String(n).padStart(2, '0');
const version = `v${d.getUTCFullYear()}.${z(d.getUTCMonth() + 1)}.${z(d.getUTCDate())}.${z(d.getUTCHours())}${z(d.getUTCMinutes())}` + (PREVIEW ? ' · graphics preview' : '');
const html = readFileSync('src/page.html', 'utf8').replaceAll('%VERSION%', version).replaceAll('%ICONS%', PREVIEW ? '../assets/icon/' : 'assets/icon/').replace('/*BUNDLE*/', () => js);
const page = PREVIEW ? 'preview/index.html' : 'index.html';
if (PREVIEW) mkdirSync('preview', { recursive: true });
writeFileSync(page, html);
// the offline app: page first from the network, everything else from the phone
const dir = PREVIEW ? 'preview/' : '';
writeFileSync(dir + 'sw.js', readFileSync('src/sw.js', 'utf8').replace('%VERSION%', version.split(' ')[0]).replace('%ASSETS%', ASSETS));
writeFileSync(dir + 'offline.json', JSON.stringify({ v: ASSETS, files: sizes }));
writeFileSync(dir + 'manifest.webmanifest', JSON.stringify({ id: PREVIEW ? './?preview' : './', name: PREVIEW ? 'Appalachian Trail (preview)' : 'Appalachian Trail: A Thru-Hike', short_name: PREVIEW ? 'AT preview' : 'A.T. Hike', description: 'Walk all 2,197.9 miles of the Appalachian Trail.', start_url: './', scope: './', display: 'fullscreen', display_override: ['fullscreen', 'standalone'], orientation: 'any', background_color: '#14201a', theme_color: '#14201a', categories: ['games'], icons: [[192, 'any'], [512, 'any'], [512, 'maskable']].map(([n, p]) => ({ src: `${PREVIEW ? '../' : ''}assets/icon/${p === 'maskable' ? 'mask' : 'icon'}-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: p })) }, null, 1));
console.log(page, version, (html.length / 1e6).toFixed(2), 'MB');

// the owner dashboard on its own page (same screen as in the game, without loading the game)
if (PREVIEW) process.exit(0);
const dash = await build({ define, entryPoints: ['src/dashboard-web.js'], bundle: true, minify: !process.env.DEV, format: 'iife', write: false, legalComments: 'none' });
const dashJs = dash.outputFiles[0].text.replaceAll('</script', '<\\/script');
writeFileSync('dashboard.html', readFileSync('src/dashboard-page.html', 'utf8').replace('/*BUNDLE*/', () => dashJs));
