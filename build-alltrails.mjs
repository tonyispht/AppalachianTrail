// Builds all-trails.html, the owner dashboard for all four trail games (does not touch the game itself): node build-alltrails.mjs
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const out = await build({ entryPoints: ['src/alltrails/main.js'], bundle: true, minify: !process.env.DEV, format: 'iife', write: false, loader: { '.json': 'json' }, legalComments: 'none', define: { __PREVIEW__: 'false', __ASSETS__: '""', __OWN__: '[]' } });
const html = readFileSync('src/alltrails/page.html', 'utf8').replace('/*BUNDLE*/', () => out.outputFiles[0].text.replaceAll('</script', '<\\/script'));
writeFileSync('all-trails.html', html); console.log('all-trails.html', (html.length / 1024).toFixed(0), 'KB');
