// Thins a triangle mesh but keeps its texture seams. Called by build.py with raw arrays in files.
// node simplify.mjs in.json  ->  writes out.idx (uint32)
import { createRequire } from 'node:module';
import fs from 'node:fs';
const J = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const { MeshoptSimplifier: S } = createRequire(J.require + '/')('meshoptimizer');
await S.ready;
const f32 = (f) => { const b = fs.readFileSync(f); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const u32 = (f) => { const b = fs.readFileSync(f); return new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const pos = f32(J.pos), uv = f32(J.uv), idx = u32(J.idx);
const flags = J.flags || [];
const [out, err] = S.simplifyWithAttributes(idx, pos, 3, uv, 2, [J.uvWeight ?? 0.5, J.uvWeight ?? 0.5], null, Math.floor(J.tris) * 3, J.error ?? 0.02, flags);
fs.writeFileSync(J.out, Buffer.from(out.buffer, out.byteOffset, out.byteLength));
console.log(JSON.stringify({ from: idx.length / 3, to: out.length / 3, err }));
