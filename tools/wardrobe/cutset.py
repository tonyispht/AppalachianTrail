# The clothes that Born To Live cuts straight from the body (bras, swimwear, tops, trousers), turned into MakeHuman-style garments for build.py.
# Nothing is painted: the game draws the cloth in a shader (src/people/borncloth.js) from each point's place on the neutral body, its distance to the hem and how tight it is pulled.
# Usage: python3 -I cutset.py <makehuman/data> <folder with cut/list.json and cut/N.json from the game> <out pack folder>
import sys, os, json, base64
import numpy as np
from scipy.spatial import cKDTree
MH, SRC, OUT = sys.argv[1:4]
V0 = np.array([list(map(float, l.split()[1:4])) for l in open(MH + '/3dobjs/base.obj') if l.startswith('v ')])[:13380]
Q0 = []; grp = ''
for l in open(MH + '/3dobjs/base.obj'):
    if l.startswith('g '): grp = l.split()[1]
    elif l.startswith('f ') and grp == 'body': Q0.append([int(x.split('/')[0]) - 1 for x in l.split()[1:]])
T0 = np.array([(q[0], q[i], q[i + 1]) for q in Q0 for i in range(1, len(q) - 1)]); KT = cKDTree(V0[T0].mean(1))
slug = lambda s: ''.join(c for c in s.lower() if c.isalnum())
def tie(X, K=20):
    j = KT.query(X, K)[1]; a, b, c = (V0[T0[j][..., k]] for k in range(3)); e1, e2, d = b - a, c - a, X[:, None] - a; dot = lambda p, q: (p * q).sum(-1)
    g11, g12, g22, r1, r2 = dot(e1, e1), dot(e1, e2), dot(e2, e2), dot(d, e1), dot(d, e2); D = g11 * g22 - g12 * g12 + 1e-15; u, v = (g22 * r1 - g12 * r2) / D, (g11 * r2 - g12 * r1) / D
    w = np.clip(np.stack([1 - u - v, u, v], -1), 0, 1); w /= w.sum(-1, keepdims=True); p = w[..., 0:1] * a + w[..., 1:2] * b + w[..., 2:3] * c; k = ((X[:, None] - p) ** 2).sum(-1).argmin(1); i = np.arange(len(X)); return T0[j[i, k]], w[i, k], X - p[i, k]
def write(name, V, rp, uv, T, extra=None):
    d = f'{OUT}/clothes/{name}'; os.makedirs(d, exist_ok=True)
    with open(d + '/m.obj', 'w') as f:
        f.writelines('v %.5f %.5f %.5f\n' % tuple(p) for p in V); f.writelines('vt %.6f %.6f\n' % tuple(u) for u in uv); f.writelines('f ' + ' '.join('%d/%d' % (rp[i] + 1, i + 1) for i in t) + '\n' for t in T)
    open(d + '/m.mhmat', 'w').write('name m\n'); r, w, o = tie(V)
    with open(d + f'/{name}.mhclo', 'w') as f:
        f.write(f'# author Born To Live\n# license original work\nbasemesh hm08\nname {name}\nobj_file m.obj\nx_scale 5399 11998 1.4340\nz_scale 962 5320 2.0001\ny_scale 791 881 2.4098\nz_depth 50\nmaterial m.mhmat\nverts 0\n')
        f.writelines('%d %d %d %.5f %.5f %.5f %.5f %.5f %.5f\n' % (*r[i], *w[i], *o[i]) for i in range(len(V)))
    if extra is not None: np.save(d + '/rest.npy', extra.astype('f4'))
if __name__ == '__main__':
    A = lambda s, t: np.frombuffer(base64.b64decode(s), t)
    for i, e in enumerate(json.load(open(SRC + '/cut/list.json'))):
        g = json.load(open(f'{SRC}/cut/{i}.json')); n, n0 = g['n'], g['n0']; V = A(g['V'], '<f4').reshape(-1, 3)[:n].astype(float); sd = np.zeros(n); s = A(g['sd'], '<f4'); sd[:len(s)] = s[:n]; tn = np.zeros(n); t = A(g['ten'], '<f4'); tn[:len(t)] = t
        T = A(g['ix'], '<u4').reshape(-1, 3); rp = A(g['rp'], '<u4'); T = T[(rp[T[:, 0]] != rp[T[:, 1]]) & (rp[T[:, 1]] != rp[T[:, 2]]) & (rp[T[:, 0]] != rp[T[:, 2]])]
        write('cut_' + slug(e['l']), V, rp, A(g['uv'], '<f4').reshape(-1, 2), T, np.c_[V, sd, np.where(np.arange(n) >= n0, 2, tn)])      # 2 = the turned-under edge; print(e['c'], e['l'], n, len(T))
    if os.path.exists(SRC + '/tongue.json'):
        g = json.load(open(SRC + '/tongue.json')); V = np.array(g['V0']).reshape(-1, 3); q = np.array(g['q']).reshape(-1, 4); t = np.array(g['t']).reshape(-1, 4); uv = np.array(g['uv']).reshape(-1, 2); u, iv = np.unique(q, return_inverse=True); iv = iv.reshape(q.shape)
        ut, it = np.unique(t, return_inverse=True); it = it.reshape(t.shape); rp = np.zeros(len(ut), int); rp[it.ravel()] = iv.ravel(); write('cut_tongue', V[u], rp, uv[ut], np.concatenate([it[:, [0, 1, 2]], it[:, [0, 2, 3]]]))
