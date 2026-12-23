// static files: /lab/* from the lab folder; everything else from the first root that has it
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const [port, lab, ...roots] = process.argv.slice(2);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.webmanifest': 'application/json' };
http.createServer((q, r) => {
  const p = path.normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)), c = p.startsWith('/lab/') ? [path.join(lab, p.slice(5))] : roots.map((x) => path.join(x, p));
  const f = c.find((x) => fs.existsSync(x) && fs.statSync(x).isFile()); if (!f) { r.writeHead(404); r.end('no'); return; }
  r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r);
}).listen(+port, '127.0.0.1', () => console.log('serving', port, roots));
