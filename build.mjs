// Bundles the game and its trail data into one self-contained index.html
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const b64 = (f) => readFileSync('data/' + f).toString('base64');
writeFileSync('data/blobs.js', 'export default ' + JSON.stringify({ path: b64('path.dat'), nearHead: b64('near.bin'), near: b64('near.dat'), farHead: b64('far.bin'), far: b64('far.dat'), people: b64('people.bin') }) + ';\n');
const out = await build({ entryPoints: ['src/main.js'], bundle: true, minify: !process.env.DEV, format: 'iife', write: false, loader: { '.json': 'json' }, legalComments: 'none' });
const js = out.outputFiles[0].text.replaceAll('</script', '<\\/script');
// a version stamp on every build, shown on the title screen and in the menu
const d = new Date(), z = (n) => String(n).padStart(2, '0');
const version = `v${d.getUTCFullYear()}.${z(d.getUTCMonth() + 1)}.${z(d.getUTCDate())}.${z(d.getUTCHours())}${z(d.getUTCMinutes())}`;
const html = readFileSync('src/page.html', 'utf8').replaceAll('%VERSION%', version).replace('/*BUNDLE*/', () => js);
writeFileSync('index.html', html);
console.log('index.html', version, (html.length / 1e6).toFixed(2), 'MB');

// the owner dashboard on its own page (same screen as in the game, without loading the game)
const dash = await build({ entryPoints: ['src/dashboard-web.js'], bundle: true, minify: !process.env.DEV, format: 'iife', write: false, legalComments: 'none' });
const dashJs = dash.outputFiles[0].text.replaceAll('</script', '<\\/script');
writeFileSync('dashboard.html', readFileSync('src/dashboard-page.html', 'utf8').replace('/*BUNDLE*/', () => dashJs));
