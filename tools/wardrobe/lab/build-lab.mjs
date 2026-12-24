// node build-lab.mjs <repo> <out.js> [extra.js] [other wardrobe.json]
import { createRequire } from 'node:module'; import path from 'node:path';
const [repo, out, extra, wj] = process.argv.slice(2), require = createRequire(path.join(repo, 'package.json')), { build } = require('esbuild'), here = path.dirname(new URL(import.meta.url).pathname);
await build({ entryPoints: [path.join(here, 'lab.js')], bundle: true, format: 'iife', outfile: out, loader: { '.json': 'json' }, define: { __PREVIEW__: 'false', __OWN__: '[]', __ASSETS__: '"lab"' }, nodePaths: [path.join(repo, 'node_modules')], logLevel: 'error',
  plugins: wj ? [{ name: 'trial', setup(b) { b.onResolve({ filter: /wardrobe\.json$/ }, () => ({ path: path.resolve(wj) })); } }] : [],
  alias: { '@people': path.join(repo, 'src/people'), '@src': path.join(repo, 'src'), '@extra': extra && extra !== '-' ? path.resolve(extra) : path.join(here, 'noextra.js') } });
console.log('lab built', out);
