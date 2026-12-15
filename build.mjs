// Bundles the game and its trail data into one self-contained index.html
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const b64 = (f) => readFileSync('data/' + f).toString('base64');
writeFileSync('data/blobs.js', 'export default ' + JSON.stringify({ path: b64('path.dat'), nearHead: b64('near.bin'), near: b64('near.dat'), farHead: b64('far.bin'), far: b64('far.dat'), people: b64('people.bin') }) + ';\n');
const out = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, loader: { '.json': 'json' }, legalComments: 'none' });
const js = out.outputFiles[0].text.replaceAll('</script', '<\\/script');
const html = readFileSync('src/page.html', 'utf8').replace('/*BUNDLE*/', () => js);
writeFileSync('index.html', html);
console.log('index.html', (html.length / 1e6).toFixed(2), 'MB');
