# Turns MakeHuman community assets into the small files the game loads: assets/people/<id>.bin + textures, and src/people/wardrobe.json.
# Usage: python3 -I tools/wardrobe/build.py <makehuman/data folder> <unpacked asset packs folder> <repo folder> <folder with node_modules/meshoptimizer> [only these ids...]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import json, gzip, struct, subprocess, tempfile, re
import numpy as np, cv2
from mhlib import read_obj, read_mhclo, read_mat, find_ci, assets
from bodies import bodies, NB
from bind import Binder
import textures as TX
from items import ITEMS

def components(F, nv):
    """connected pieces of a mesh (a belt, a button, a sleeve lining...) as a label per vertex, biggest first"""
    p = list(range(nv))
    def root(a):
        while p[a] != a: p[a] = p[p[a]]; a = p[a]
        return a
    for vs, _, _ in F:
        a = root(vs[0])
        for v in vs[1:]: p[root(v)] = a
    r = np.array([root(i) for i in range(nv)]); ids, cnt = np.unique(r, return_counts=True)
    order = {i: k for k, i in enumerate(ids[np.argsort(-cnt)])}
    return np.array([order[x] for x in r])

def simplify(pos, uv, tri, target, node, error=0.02, uvw=0.5, flags=()):
    if len(tri) <= target: return tri
    with tempfile.TemporaryDirectory() as d:
        pos.astype('<f4').tofile(d + '/p'); uv.astype('<f4').tofile(d + '/u'); tri.astype('<u4').tofile(d + '/i')
        json.dump(dict(pos=d + '/p', uv=d + '/u', idx=d + '/i', out=d + '/o', tris=int(target), error=error, uvWeight=uvw, flags=list(flags), require=node), open(d + '/j', 'w'))
        r = subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'simplify.mjs'), d + '/j'], capture_output=True, text=True)
        if r.returncode: raise RuntimeError(r.stderr)
        print('   thinned', r.stdout.strip()); return np.fromfile(d + '/o', '<u4').reshape(-1, 3)

def cover(base, normals, pos, tri, reach=0.07, own=0.02):
    """for every body vertex: how far out along its normal this garment sits (0 = not covered), and how thick it is there"""
    import trimesh; from trimesh.ray.ray_pyembree import RayMeshIntersector
    m = trimesh.Trimesh(pos, tri, process=False); r = RayMeshIntersector(m)
    o = base[:NB] - normals * 0.006
    loc, ir, _ = r.intersects_location(o, normals, multiple_hits=True)
    d = ((loc - o[ir]) * normals[ir]).sum(1) - 0.006
    first = np.full(NB, 9.0); np.minimum.at(first, ir, d); hit = first < reach
    last = np.where(hit, first, 0); near = d < first[ir] + own; np.maximum.at(last, ir[near], d[near]); last[~hit] = 0
    return hit, np.where(hit, first, 0), last

def lining(P, tri, B, reach=0.08):
    """triangles that face the body and have the garment's own cloth right outside them: turned-in hems, pocket bags. Nobody sees them, and they poke through when a garment is refitted"""
    import trimesh; from trimesh.ray.ray_pyembree import RayMeshIntersector; from scipy.spatial import cKDTree
    C = P[tri].mean(1); n = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]); l = np.linalg.norm(n, axis=1); n /= l[:, None] + 1e-12
    d, i = cKDTree(B.base[:NB]).query(C, k=4); O = (B.n[i] * (1 / (d + 1e-3))[..., None]).sum(1); O /= np.linalg.norm(O, axis=1, keepdims=True); f = (n * O).sum(1); f *= np.sign((f * l).sum())
    o = C + O * 3e-4; loc, ir, it = RayMeshIntersector(trimesh.Trimesh(P, tri, process=False)).intersects_location(o, O, multiple_hits=True); near = np.zeros(len(tri), bool); near[ir[(np.linalg.norm(loc - o[ir], axis=1) < reach) & (it != ir)]] = True
    near &= (C[:, 1] < 0.3) | (np.abs(C[:, 0]) > 0.24)                # collars and hoods are seen from the inside
    out = (f < -0.2) & near
    for _ in range(4):                                                # and the narrow strips that joined it to the outside
        e = {tuple(sorted((t[a], t[b]))) for t in tri[out].tolist() for a, b in ((0, 1), (1, 2), (2, 0))}
        more = near & ~out & (f < 0.55) & np.array([any(tuple(sorted((t[a], t[b]))) in e for a, b in ((0, 1), (1, 2), (2, 0))) for t in tri.tolist()])
        if not more.any(): break
        out |= more
    # islands left hanging on their own inside
    k = np.nonzero(~out)[0]; lab = components([(t, None, None) for t in tri[k].tolist()], len(P)); own = lab[tri[k, 0]]; before = components([(t, None, None) for t in tri.tolist()], len(P))
    for i in np.unique(own):
        q = k[own == i]
        if len(q) < 0.03 * len(tri) and near[q].mean() > 0.6 and (before == before[tri[q[0], 0]]).sum() > len(np.unique(tri[q])): out[q] = True
    return out

def discs(P, lab, parts, sides=8):
    """buttons with hundreds of triangles become flat rounds, made of points they already have"""
    out = []
    for p in parts:
        ix = np.nonzero(lab == p)[0]; q = P[ix]; c = q.mean(0); u, sv, vt = np.linalg.svd(q - c, full_matrices=False); n, a, b = vt[2], vt[0], vt[1]
        if n @ (c * [1, 0, 1] - [0, 0, 0]) < 0: n = -n
        if np.cross(a, b) @ n < 0: b = -b
        r = np.abs((q - c) @ a).max(); top = np.median((q - c) @ n); ring = [ix[np.argmin(np.linalg.norm(q - (c + n * top + (a * np.cos(t) + b * np.sin(t)) * r), axis=1))] for t in np.arange(sides) / sides * 2 * np.pi]
        ring = list(dict.fromkeys(ring)); mid = ix[np.argmin(np.linalg.norm(q - (c + n * top), axis=1))]; out += [((mid, ring[i], ring[(i + 1) % len(ring)]), (-1, -1, -1), None) for i in range(len(ring)) if mid not in (ring[i], ring[(i + 1) % len(ring)])]
    return out

def close(P, tri, B, y0, reach=0.05, far=0.075):
    """a turned-down collar that ends in mid-air is let down, at the back and sides, until it rests on the jacket: how far each vertex moves"""
    import trimesh; from trimesh.ray.ray_pyembree import RayMeshIntersector; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import dijkstra; from collections import Counter
    e = np.sort(np.vstack([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]), 1); C = Counter(map(tuple, e.tolist())); rim = np.unique([v for k, n in C.items() if n == 1 for v in k]); rim = rim[(P[rim, 1] > y0) & (P[rim, 2] < 0.1)]
    e = np.unique(e, axis=0); w = np.linalg.norm(P[e[:, 0]] - P[e[:, 1]], axis=1) + 1e-6; g = coo_matrix((np.r_[w, w], (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(len(P), len(P))).tocsr()
    d, _, src = dijkstra(g, indices=rim, min_only=True, return_predecessors=True); wall = RayMeshIntersector(trimesh.Trimesh(P, tri[(d[tri] > reach).all(1)], process=False))
    H = np.arange(0, 0.075, 0.003); mv = np.zeros((len(rim), 3)); down = np.zeros(len(rim))
    for k, v in enumerate(rim):
        p = P[v]; r = np.array([p[0], 0, p[2]]); R = np.linalg.norm(r); r /= R; o = p + r * 0.2 - np.array([0, 1, 0]) * H[:, None]; loc, ir, _ = wall.intersects_location(o, np.tile(-r, (len(H), 1)), multiple_hits=False); q = np.full(len(H), -1.0); q[ir] = np.linalg.norm(loc[:, [0, 2]], axis=1)
        ok = np.nonzero(q >= R - 0.004)[0]; i = ok[0] if len(ok) else int(np.argmax(q)); down[k] = H[i]; t = r * (q[i] + 0.003) + [0, p[1] - H[i], 0]; f = np.clip((0.1 - p[2]) / 0.05, 0, 1); mv[k] = (t - p) * f * f * (3 - 2 * f) if q[i] > 0 else 0
    print('   let the collar down by', np.round(np.percentile(down, [0, 50, 100]) * 1000), 'mm at', len(rim), 'points')
    at = np.zeros(len(P), int); at[rim] = np.arange(len(rim)); D = np.zeros((len(P), 3)); near = np.isfinite(d) & (d < far); t = 1 - d[near] / far; D[near] = mv[at[src[near]]] * (t * t * (3 - 2 * t))[:, None]
    nb = [[] for _ in P]
    for a, b in e.tolist(): nb[a].append(b); nb[b].append(a)
    for _ in range(4): D = np.array([D[i] if not near[i] or not nb[i] else D[i] * 0.5 + D[nb[i]].mean(0) * 0.5 for i in range(len(P))])
    return D

class Body:
    def __init__(s, mh, cache):
        s.S = bodies(mh, cache); s.base = s.S[0]; V, VT, F = read_obj(f'{mh}/3dobjs/base.obj')
        q = [f[0] for f in F if f[2] == 'body']; t = [(a[0], a[i], a[i + 1]) for a in q for i in range(1, len(a) - 1)]; s.tri = np.array(t)
        n = np.zeros((NB, 3)); a, b, c = (s.base[s.tri[:, k]] for k in range(3)); fn = np.cross(b - a, c - a)
        for k in range(3): np.add.at(n, s.tri[:, k], fn)
        s.n = n / np.linalg.norm(n, axis=1, keepdims=True)
        nb = [set() for _ in range(NB)]
        for x, y, z in t: nb[x].update((y, z)); nb[y].update((x, z)); nb[z].update((x, y))
        s.nb = nb; J = json.load(open(f'{mh}/rigs/default.mhskel'))['joints']; e = [s.base[J[f'eye.{k}____head']].mean(0) for k in 'LR']
        s.skull = np.array([0, (e[0][1] + e[1][1]) / 2 + 0.025, (e[0][2] + e[1][2]) / 2 - 0.075])

def shade(pos, nor, own, body, base, reach, hair=False, n=56):
    """how much open air each vertex sees (1 = all of it): soft shadow baked into folds, armpits and the inside of hair"""
    import trimesh; from trimesh.ray.ray_pyembree import RayMeshIntersector
    m = trimesh.Trimesh(np.vstack([pos, base[:NB]]), np.vstack([own, body + len(pos)]), process=False); r = RayMeshIntersector(m)
    k = np.arange(n) + 0.5; z = 1 - k / n; ph = np.pi * (1 + 5 ** 0.5) * k; d = np.stack([np.cos(ph) * np.sqrt(1 - z * z), np.sin(ph) * np.sqrt(1 - z * z), z], 1)
    t = np.where(np.abs(nor[:, :1]) > 0.9, [[0, 1, 0]], [[1, 0, 0]]); u = np.cross(nor, t); u /= np.linalg.norm(u, axis=1, keepdims=True) + 1e-9; v = np.cross(nor, u); acc = np.zeros(len(pos))
    for q in d:
        D = u * q[0] + v * q[1] + nor * q[2]; o = pos + nor * 0.004 + D * 0.002; loc, ir, _ = r.intersects_location(o, D, multiple_hits=False); h = np.linalg.norm(loc - o[ir], axis=1)
        acc[ir] += q[2] * np.clip(1 - h / reach, 0, 1)
    return np.clip(1 - acc / d[:, 2].sum() * (1.25 if hair else 1.5), 0, 1)

def above(P, B, gap=0.005):
    """cloth that dips into the neutral body is lifted out of it by the game, so its shade is measured from there too"""
    from scipy.spatial import cKDTree
    d, i = cKDTree(B.base[:NB]).query(P); h = ((P - B.base[:NB][i]) * B.n[i]).sum(1); return P + B.n[i] * np.where((h < gap) & (h > -0.05), gap - h, 0)[:, None]

def hat_line(B, pos, tri, gap=0.03):
    """round the head in 72 steps: the lowest height the hat covers, and the highest (for visors and bands), measured from the skull centre in metres"""
    import trimesh; from trimesh.ray.ray_pyembree import RayMeshIntersector
    sk = B.skull; ys = np.arange(-0.13, 0.125, 0.003); th = (np.arange(72) + 0.5) / 72 * 2 * np.pi - np.pi; o, d = [], []
    for y in ys:
        for a in th: o.append(sk + [0, y, 0]); d.append([np.sin(a), 0, np.cos(a)])
    o, d = np.array(o), np.array(d); R = []
    for P, T in ((B.base[:NB], B.tri), (pos, tri)):
        r = np.full(len(o), 9.0); loc, ir, _ = RayMeshIntersector(trimesh.Trimesh(P, T, process=False)).intersects_location(o, d, multiple_hits=True); np.minimum.at(r, ir, np.linalg.norm(loc - o[ir], axis=1)); R.append(r.reshape(len(ys), 72))
    ok = (R[1] < 8) & (R[1] - np.where(R[0] < 8, R[0], 0.05) < gap); lo, hi = np.zeros(72), np.zeros(72)
    for k in range(72): i = np.nonzero(ok[:, k])[0]; lo[k], hi[k] = (ys[i[0]], ys[i[-1]]) if len(i) else (0.05, 0.05)
    sm = lambda a: (np.roll(a, 1) + 2 * a + np.roll(a, -1)) / 4
    return [round(float(x), 4) for x in sm(lo)], [round(float(x), 4) for x in sm(hi)]

def ranges(ix):
    out = []
    for i in sorted(ix):
        if out and i == out[-1][1] + 1: out[-1][1] = i
        else: out.append([i, i])
    return [x for r in out for x in r]

def pack(meta, arrays):
    head, blobs, at = dict(meta), [], 0
    head['a'] = {}
    for k, a in arrays.items():
        b = a.tobytes(); head['a'][k] = [at, a.size, {'<u2': 'u2', '<i2': 'i2', '|u1': 'u1', '<u4': 'u4'}[a.dtype.str]]; pad = (-len(b)) % 4; blobs.append(b + b'\0' * pad); at += len(b) + pad
    j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * ((-len(j)) % 4)
    return gzip.compress(struct.pack('<I', len(j)) + j + b''.join(blobs), 9, mtime=0)

def convert(it, A, B, bn, node, out):
    a = A[it['src']]; info = a['info']; slot = it['slot']; c = read_mhclo(a['mhclo']); V, VT, F = read_obj(find_ci(a['dir'], c['obj'])); print(it['id'], '<-', it['src'], len(V), 'verts')
    # 1. the pieces we want, as triangles over (vertex, texture point) pairs, each with its colour zone
    lab = components(F, len(V))
    if it.get('close') or it.get('discs'):
        P0, big = bn.exact(c, B.base), np.array([(f[0][0], f[0][i], f[0][i + 1]) for f in F if lab[f[0][0]] == 0 for i in range(1, len(f[0]) - 1)])
        if it.get('close'): c['off'] = c['off'] + close(P0, big, B, it['close']) * 10 / np.array([bn.axis_scale(c, i, B.base) for i in range(3)])
        F = [f for f in F if lab[f[0][0]] not in it.get('discs', ())] + discs(P0, lab, it.get('discs', ()))
    if it.get('parts') is not None: F = [f for f in F if lab[f[0][0]] in it['parts']]
    zones = {p: z for z, ps in it.get('zone', {}).items() for p in ps}; rm, rv, tri, tz = {}, [], [], []
    for vs, ts, _ in F:
        ids = []
        for k in zip(vs, ts):
            if k not in rm: rm[k] = len(rv); rv.append(k)
            ids.append(rm[k])
        for i in range(1, len(ids) - 1): tri.append((ids[0], ids[i], ids[i + 1])); tz.append(zones.get(int(lab[vs[0]]), 0))
    rv, tri, tz = np.array(rv), np.array(tri), np.array(tz); uv = np.array([VT[t] if t >= 0 and len(VT) else (0, 0) for t in rv[:, 1]], float)
    full = bn.exact(c, B.base); mat = read_mat(find_ci(a['dir'], c['material']))
    if it.get('lens'):                                                # see-through parts of the picture are glass
        im = TX.rgba(TX.read(find_ci(a['dir'], mat['diffuseTexture']))); h, w = im.shape[:2]; m = uv[tri].mean(1)
        al = im[np.clip(((1 - m[:, 1] % 1) * h).astype(int), 0, h - 1), np.clip((m[:, 0] % 1 * w).astype(int), 0, w - 1), 3]; tz = np.where(al < 235, 3, tz)
    if slot in ('top', 'bottom') and it.get('lining', 1):
        cutl = lining(full, rv[tri, 0], B); print('   lining dropped', int(cutl.sum()), 'of', len(tri)); tri, tz = tri[~cutl], tz[~cutl]
    if it.get('tris') and len(tri) > it['tris']:
        ts, zs = [], []
        for z in np.unique(tz):                                       # each zone is thinned on its own, so its edges stay put
            t = tri[tz == z]; t = simplify(full[rv[:, 0]], uv, t, max(40, int(it['tris'] * len(t) / len(tri))), node, it.get('err', 0.03), it.get('uvw', 0.5), it.get('flags', ())); ts.append(t); zs.append(np.full(len(t), z))
        tri, tz = np.vstack(ts), np.concatenate(zs)
    ix = np.unique(tri); re = np.full(len(rv), -1); re[ix] = np.arange(len(ix)); tri = re[tri]; rv, uv = rv[ix], uv[ix]
    pv = np.unique(rv[:, 0]); rp = np.full(len(V), -1); rp[pv] = np.arange(len(pv)); mp = rp[rv[:, 0]]; o = np.argsort(tz, kind='stable'); tri, tz = tri[o], tz[o]
    # 2. pictures
    lay = dict(uv=uv, tri=tri, tz=tz); tex, more = TX.make(it, a, c, out, lay); uv = lay['uv']
    # 3. the tie to the game's body
    sub = dict(c); sub['ref'], sub['w'], sub['off'] = c['ref'][pv], c['w'][pv], c['off'][pv]
    b = bn.bind(sub); P = b['pos']; pt = mp[tri]; print('   %d verts, %d tris; %d refitted, error mean %.1f mm, 99%% %.1f, max %.1f' % (len(pv), len(tri), b['refit'], *b['err']))
    u0, u1 = uv.min(0), uv.max(0); us = np.maximum(u1 - u0, 1e-6); osc = max(1e-9, float(np.abs(b['off']).max()) / 32767)
    meta = dict(id=it['id'], nv=len(pv), nr=len(rv), nt=int(tri.size), uv=[float(x) for x in (*u0, *us)], os=osc, sc=b['scale'])
    zs = np.unique(tz)
    if len(zs) > 1 or zs[0]: meta['z'] = [[int(z), int((tz == z).sum() * 3)] for z in zs]          # index ranges by colour zone
    arr = dict(idx=b['idx'].astype('<u2'), w=np.clip(np.round(b['w'] * 8192), -32767, 32767).astype('<i2'), off=np.round(b['off'] / osc).astype('<i2'), map=mp.astype('<u2'), uv=np.round((uv - u0) / us * 65535).astype('<u2'), tri=tri.astype('<u2'))
    rf = os.path.join(a['dir'], 'rest.npy')
    if os.path.exists(rf):                                            # cut from the body by Born To Live: place on the neutral body (dm), distance to the hem, how tight it is pulled
        q = np.load(rf)[pv]; arr['re'] = np.round(np.clip(q[:, :3] / 9, -1, 1) * 32767).astype('<i2'); arr['sd'] = np.round(np.clip(q[:, 3] / 4, 0, 1) * 65535).astype('<u2'); arr['tn'] = np.where(q[:, 4] > 1.5, 255, np.round(np.clip(q[:, 4], 0, 1) * 254)).astype('|u1')
    # 4. what it covers, and the shade inside it
    fn = np.cross(P[pt[:, 1]] - P[pt[:, 0]], P[pt[:, 2]] - P[pt[:, 0]]); nn = np.zeros((len(pv), 3))
    for k in range(3): np.add.at(nn, pt[:, k], fn)
    nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-12
    if slot in ('hair', 'beard'):
        q = P - B.skull; q[:, 1] = np.maximum(q[:, 1], -0.06); q /= np.linalg.norm(q, axis=1, keepdims=True); nn = nn * np.where((nn * q).sum(1) < 0, -1, 1)[:, None] * 0.4 + q; nn /= np.linalg.norm(nn, axis=1, keepdims=True)
    if slot not in ('brows', 'fbrows', 'lashes', 'glasses', 'nails', 'teeth', 'tongue'):
        arr['ao'] = np.round(shade(above(P, B) if slot in ('top', 'bottom') else P, nn, pt[tz != 3], B.tri, B.base, {'hair': 0.09, 'beard': 0.05}.get(slot, 0.16), slot in ('hair', 'beard')) * 255).astype('|u1')
    if slot in ('top', 'bottom', 'shoes', 'mask'):
        hit, first, last = cover(B.base, B.n, P, pt, it.get('reach', 0.12)); hide = np.array([hit[i] and all(hit[j] for j in B.nb[i]) for i in range(NB)])
        for _ in range(it.get('erode', 1)): hide = np.array([hide[i] and all(hide[j] for j in B.nb[i]) for i in range(NB)])
        meta['hide'] = [int(v) for v in ranges(np.nonzero(hide)[0])]; ci = np.nonzero(hit)[0]
        arr['ci'] = ci.astype('<u2'); arr['ct'] = np.clip(np.round(last[ci] * 2000), 0, 255).astype('|u1'); print('   covers', len(ci), 'hides', int(hide.sum()))
    if slot == 'hat': meta['line'], meta['ltop'] = hat_line(B, P, pt); print('   hat line front %.3f side %.3f back %.3f' % (meta['line'][36], meta['line'][54], meta['line'][0]))
    # 5. one small file, and a line in the catalogue
    blob = pack(meta, arr); open(f'{out}/{it["id"]}.bin', 'wb').write(blob); by = it.get('by') or info.get('author', '?')
    e = dict(slot=slot, label=it['label'], by='MakeHuman team' if by == 'makehuman_system' else by, lic=it.get('lic') or info.get('license', '?'), src=it['src'], kb=round((len(blob) + sum(os.path.getsize(f'{out}/{t}') for t in tex.values())) / 1024))
    if tex: e['tex'] = tex
    e.update(more); e.update(it.get('o', {})); print('   files', e['kb'], 'KB'); return e

def main():
    mh, packs, repo, node = sys.argv[1:5]; only = sys.argv[5:]; out = f'{repo}/assets/people'; os.makedirs(out, exist_ok=True)
    A = assets(packs); B = Body(mh, os.path.join(packs, '..', 'bodies.npy')); bn = Binder(B.S)
    catf = f'{repo}/src/people/wardrobe.json'; cat = json.load(open(catf)) if os.path.exists(catf) else {}
    for it in ITEMS:
        if only and not any(it['id'] == o or (o.endswith('*') and it['id'].startswith(o[:-1])) for o in only): continue
        cat[it['id']] = convert(it, A, B, bn, node, out)
    cat = {i['id']: cat[i['id']] for i in ITEMS if i['id'] in cat}
    for f in os.listdir(out):                                         # nothing left over from items that were dropped
        if re.sub(r'(-[cno])?\.(webp|bin)$', '', f) not in cat and f[:2] in ('h-', 'b-', 't-', 'p-', 's-', 'c-', 'g-', 'j-', 'e-', 'l-', 'n-', 'x-'): os.remove(f'{out}/{f}')
    open(catf, 'w').write('{\n' + ',\n'.join(json.dumps(k) + ': ' + json.dumps(v) for k, v in cat.items()) + '\n}\n'); print(len(cat), 'items in the wardrobe,', round(sum(e['kb'] for e in cat.values()) / 1024, 1), 'MB')
if __name__ == '__main__': main()
