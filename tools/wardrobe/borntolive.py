# Turns clothes exported from the Born To Live character game into MakeHuman-style garments that build.py can read:
# mesh + tie to the body + painted cloth. Everything is painted by where a point sits on the body, so the picture layout does not matter.
# Usage: python3 -I borntolive.py <makehuman/data> <folder with export.json, bike.png, paisley.png> <out pack folder>
import sys, os, json
import numpy as np, cv2, xatlas
from scipy.spatial import cKDTree
MH, SRC, OUT = sys.argv[1:4]; E = json.load(open(SRC + '/export.json')); R = np.random.RandomState(5)
V0 = np.array([list(map(float, l.split()[1:4])) for l in open(MH + '/3dobjs/base.obj') if l.startswith('v ')])[:13380]
Q0 = []; grp = ''
for l in open(MH + '/3dobjs/base.obj'):
    if l.startswith('g '): grp = l.split()[1]
    elif l.startswith('f ') and grp == 'body': Q0.append([int(x.split('/')[0]) - 1 for x in l.split()[1:]])
T0 = np.array([(q[0], q[i], q[i + 1]) for q in Q0 for i in range(1, len(q) - 1)]); KT = cKDTree(V0[T0].mean(1)); KV = cKDTree(V0)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

def tie(X):
    out = []
    for x in X:
        best = None
        for j in KT.query(x, 20)[1]:
            a, b, c = V0[T0[j]]; e1, e2, d = b - a, c - a, x - a; G = np.array([[e1 @ e1, e1 @ e2], [e1 @ e2, e2 @ e2]])
            if abs(np.linalg.det(G)) < 1e-12: continue
            u, v = np.linalg.solve(G, [d @ e1, d @ e2]); w = np.clip([1 - u - v, u, v], 0, 1); w /= w.sum(); p = w @ V0[T0[j]]; r = ((x - p) ** 2).sum()
            if best is None or r < best[0]: best = (r, T0[j], w, x - p)
        out.append(best)
    return out
def weld(V, F):
    k, inv = np.unique(np.round(V * 4000).astype(int), axis=0, return_inverse=True); inv = inv.ravel(); W = np.zeros((len(k), 3)); np.add.at(W, inv, V); W /= np.bincount(inv)[:, None]; F = inv[F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; return W, F
def mesh(k):
    d = E[k]; V = np.array(d['V']).reshape(-1, 3); q = np.array(d['q']).reshape(-1, 4); t = np.concatenate([q[:, [0, 1, 2]], q[q[:, 2] != q[:, 3]][:, [0, 2, 3]]]); return weld(V, t)
def bridge(V, F, clear):
    """cloth hangs straight over the hollow under the chest instead of tucking into it"""
    nb = [set() for _ in V]
    for a, b, c in F: nb[a].update((b, c)); nb[b].update((a, c)); nb[c].update((a, b))
    w = ss(2.0, 2.8, V[:, 1]) * ss(5.0, 4.5, V[:, 1]) * ss(.2, .5, V[:, 2]) * ss(1.75, 1.4, np.abs(V[:, 0])); ix = np.nonzero(w > .01)[0]; n0 = np.zeros_like(V0); fn = np.cross(V0[T0[:, 1]] - V0[T0[:, 0]], V0[T0[:, 2]] - V0[T0[:, 0]])
    for k in range(3): np.add.at(n0, T0[:, k], fn)
    n0 /= np.linalg.norm(n0, axis=1, keepdims=True) + 1e-9; X = V.copy(); L = [np.array(list(nb[i])) for i in ix]; keep = X.copy()
    for it in range(160):
        Y = X.copy()
        for i, l in zip(ix, L): Y[i] += (X[l].mean(0) - X[i]) * .6 * w[i]
        X = Y
        if it % 8 == 7: j = KV.query(X[ix])[1]; d = ((X[ix] - V0[j]) * n0[j]).sum(1); m = d < clear; X[ix[m]] += n0[j[m]] * (clear - d[m])[:, None]
    return X
def rims(F):
    e = {}
    for t in F:
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): e[(a, b)] = 1
    return [(a, b) for a, b in e if (b, a) not in e]

def unwrap(V, F, size):
    at = xatlas.Atlas(); at.add_mesh(V.astype('f4'), F.astype('u4')); co = xatlas.ChartOptions(); co.max_iterations = 2; po = xatlas.PackOptions(); po.resolution = size; po.padding = 5; po.bruteForce = False; at.generate(co, po)
    vm, ix, uv = at[0]; return vm, ix, uv * (size / max(at.width, at.height)) if uv.max() > 1.5 else uv
def bake(V, F, vm, ix, uv, size):
    """for every texel: the point of the cloth it shows, and which way is out"""
    P = np.zeros((size, size, 3), 'f4'); on = np.zeros((size, size), bool); N = np.zeros_like(P); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); vn = np.zeros_like(V)
    for k in range(3): np.add.at(vn, F[:, k], fn)
    vn /= np.linalg.norm(vn, axis=1, keepdims=True) + 1e-9
    for t in ix:
        q = uv[t] * size; q[:, 1] = size - q[:, 1]; x0, y0 = np.maximum(0, np.floor(q.min(0) - 2)).astype(int); x1, y1 = np.minimum(size, np.ceil(q.max(0) + 2)).astype(int); A, B, C = q; det = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])
        if abs(det) < 1e-6 or x1 <= x0 or y1 <= y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1) + .5 - A[0], np.arange(y0, y1) + .5 - A[1]); w1 = (X * (C[1] - A[1]) - (C[0] - A[0]) * Y) / det; w2 = ((B[0] - A[0]) * Y - X * (B[1] - A[1])) / det; w0 = 1 - w1 - w2; pad = 1.6 / np.sqrt(abs(det)); inn = (w0 > -1e-4) & (w1 > -1e-4) & (w2 > -1e-4); m = (w0 > -pad) & (w1 > -pad) & (w2 > -pad) & (inn | ~on[y0:y1, x0:x1]); W = np.stack([w0, w1, w2], -1)[m]; p = V[vm[t]]; n = vn[vm[t]]
        P[y0:y1, x0:x1][m] = W @ p; N[y0:y1, x0:x1][m] = W @ n; on[y0:y1, x0:x1] |= inn
    return P, N, np.abs(P).sum(-1) > 0
def noise3(P, f, seed=0):
    p = P * f + seed * 17.3; i = np.floor(p).astype(int); u = p - i; u = u * u * (3 - 2 * u); h = lambda a, b, c: (np.sin((a * 127.1 + b * 311.7 + c * 74.7) % 6283.18) * 43758.5453) % 1; o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): o = o + h(i[..., 0] + a, i[..., 1] + b, i[..., 2] + c) * (u[..., 0] if a else 1 - u[..., 0]) * (u[..., 1] if b else 1 - u[..., 1]) * (u[..., 2] if c else 1 - u[..., 2])
    return o
def relief(H, k):
    H = cv2.GaussianBlur(H.astype('f4'), (0, 0), .7); gx = cv2.Sobel(H, cv2.CV_32F, 1, 0) / 8; gy = cv2.Sobel(H, cv2.CV_32F, 0, 1) / 8; n = np.stack([-gx * k, gy * k, np.ones_like(H)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); return (n * .5 + .5) * 255

def write(name, V, F, size, paint, label):
    vm, ix, uv = unwrap(V, F, size); P, N, on = bake(V, F, vm, ix, uv, size); C, H = paint(P, N); C = np.where(on[..., None], C, np.median(C[on], 0)); d = f'{OUT}/clothes/{name}'; os.makedirs(d, exist_ok=True)
    cv2.imwrite(d + '/c.png', C.clip(0, 255)[..., ::-1].astype('u1'))
    if H is not None: M = relief(H, size / 1024); M[~on] = (128, 128, 255); cv2.imwrite(d + '/n.png', M[..., ::-1].astype('u1'))
    with open(d + '/m.obj', 'w') as f:
        for p in V: f.write('v %.5f %.5f %.5f\n' % tuple(p))
        for u in uv: f.write('vt %.6f %.6f\n' % tuple(u))
        for t in ix: f.write('f ' + ' '.join('%d/%d' % (vm[i] + 1, i + 1) for i in t) + '\n')
    open(d + '/m.mhmat', 'w').write('name m\ndiffuseTexture c.png\n' + ('normalmapTexture n.png\n' if H is not None else ''))
    with open(d + f'/{name}.mhclo', 'w') as f:
        f.write(f'# author Born To Live\n# license original work\nbasemesh hm08\nname {name}\nobj_file m.obj\nx_scale 5399 11998 1.4340\nz_scale 962 5320 2.0001\ny_scale 791 881 2.4098\nz_depth 50\nmaterial m.mhmat\nverts 0\n')
        for _, t, w, o in tie(V): f.write('%d %d %d %.5f %.5f %.5f %.5f %.5f %.5f\n' % (*t, *w, *o))
    print(name, len(V), 'verts', len(F), 'tris, picture filled', round(float(on.mean()), 2))

# ---- the pictures ----
line = lambda d, w: np.exp(-(d / w) ** 2)
def tee(P, N):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; C = np.ones(P.shape) * (27, 27, 30); C *= (.94 + .12 * noise3(P, 9))[..., None]; H = noise3(P * (60, 60, 60), 1) * .5
    for d in (np.abs(y - .86), np.abs(y - .82)): C *= (1 - .25 * line(d, .012))[..., None]
    im = cv2.imread(SRC + '/bike.png', -1).astype('f4'); w, h, cy = 2.35, 2.35, 4.02; u = (x / w + .5) * 1023; v = (.5 - (y - cy) / h) * 1023; m = (z > .35) & (np.abs(x) < w / 2) & (np.abs(y - cy) < h / 2) & (N[..., 2] > .1)
    im[..., :3] *= im[..., 3:] / 255; im = cv2.GaussianBlur(im, (0, 0), 1.6); s = cv2.remap(im, u.astype('f4'), v.astype('f4'), cv2.INTER_LINEAR); a = (s[..., 3:] / 255 * m[..., None]) * .95; return C * (1 - a) + s[..., 2::-1] * m[..., None] * .95, H
def jacket(P, N):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; ax = np.abs(x); sg = np.sign(x); st = [np.ones(P.shape) * (150, 156, 154) * (.98 + .04 * noise3(P, 5))[..., None], np.zeros(x.shape)]; arm = (y > 2.2) & (ax > 1.35 + np.maximum(0, 4.4 - y) * .9)
    def mix(col, a): st[0] = st[0] * (1 - a[..., None]) + np.array(col) * a[..., None]
    def seam(d, on, k=.3):      # a pressed seam with a row of stitches beside it
        st[0] = st[0] * (1 - k * 1.2 * line(d, .012) * on)[..., None]; st[1] = st[1] - line(d, .016) * on * 7 + line(np.abs(d) - .05, .03) * on * 1.5; run = ((y * 9 + z * 5 + ax * 3) % 1) > .32; a = line(np.abs(d) - .075, .0085) * on * run; st[0] = st[0] * (1 - .42 * a)[..., None]; st[1] = st[1] + a * 2.5
    def zipper(X, Y, a, b, w, on):
        i = (Y > a) & (Y < b) & on; q = np.abs(X); tape = ss(w + .012, w - .012, q) * i; tooth = ss(w * .62 + .012, w * .62 - .012, q) * i * (((Y * 15 + .5 * (X > 0)) % 1) > .3); mix((30, 30, 33), tape); mix((88, 88, 92), tooth); st[1] = st[1] + tooth * 5 - tape; seam(np.abs(q - w - .045), i, .3); pl = np.maximum(q - .042, np.abs(Y - (b - .13)) - .12); k = ss(.012, -.012, pl) * i; mix((62, 62, 66), k); st[1] = st[1] + k * 8
    F = ~arm & (z > .3); zipper(x, y, -.2, 6.3, .062, F & (ax < .4)); zipper(ax - .5 - .12 * (y - 4.3), y, 3.75, 4.95, .045, F & (ax > .2) & (ax < .9)); seam(ax - .86 - .1 * np.sin((y - 1) * .8), F); zipper(y - 1.35 - .9 * (ax - 1), ax, 1., 1.55, .04, F & (ax > .98) & (ax < 1.6)); seam(y - 4.75, ~arm & (z < .3))
    s = (ax - 1.68) * .636 - (y - 5.25) * .772; ac = (ax - 1.68) * .772 + (y - 5.25) * .636; zipper(ac - .05 - .12 * (s - 1), s, .75, 1.75, .045, arm & (z > .3) & (x > 0)); seam(s - 2.15, arm); trim = (s > 3.76) & arm; mix((34, 35, 39), trim * 1.); neck = (cKDTree(RIM).query(P.reshape(-1, 3))[0].reshape(x.shape) < .15) & (y > 4.4)> .5; mix((34, 35, 39), neck * 1.); mix((34, 35, 39), ((y < .1) & ~arm) * 1.); return st[0], st[1]
def cutoffs(P, N):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; ax = np.abs(x); n = noise3(P, 2.2); C = np.ones(P.shape) * (142, 176, 208); fade = ss(1.1, .1, np.abs(ax - 1.0) + np.abs(y + .45) * .7) * (N[..., 2] > .2); C += (fade * 46 + (n - .5) * 38 + (noise3(P * (46, 9, 46), 1, 2) - .5) * 34 + (noise3(P * (9, 46, 9), 1, 3) - .5) * 18)[..., None] * (1, .92, .8)
    st = [C, noise3(P * (50, 12, 50), 1) * 1.5]; gold = np.array((198, 150, 92.))
    def seam(d, on, two=1):
        st[0] = st[0] * (1 - .3 * line(d, .02) * on)[..., None]; st[1] = st[1] - line(d, .02) * on * 4
        for k in ((.045, .1) if two else (.045,)): a = line(d - k, .011) * on * ((((x + z) * 7 + y * 11) % 1) > .3); st[0] = st[0] * (1 - a[..., None] * .8) + gold * a[..., None] * .8
    fr = z > .25; seam(.83 - y, np.ones_like(ax)); seam(np.where(ax < .3, ax, 9), (y > -.25)); seam(np.abs(np.hypot(ax - 1.62, y - .92) - .72), fr & (ax > .85) & (y < .83)); bk = z < -.2; pk = np.maximum(np.abs(ax - .92) - .42, np.where(y < -.02, np.abs(y + .02 - .0) - .22 + .25 * np.abs(ax - .92), y - .5)); seam(np.abs(pk), bk & (y > -.3) & (y < .55)); seam(np.abs(y - .62 + .22 * (1 - ax / 1.6)), bk)
    t = ss(.5, .2, np.hypot((x - 1.0) / .33, (y + .5) / .16) + noise3(P, 14) * .28 - .1) * fr; w = ((y * 26) % 1 > .35); st[0] = st[0] * (1 - t[..., None]) + np.where(w[..., None], (232, 234, 230), (160, 170, 178)) * t[..., None]; edge = ss(.16, .0, y + .98 - .2 * ss(.5, 1.7, ax)); st[0] = st[0] * (1 - edge[..., None] * .55) + np.array((226, 229, 228)) * edge[..., None] * .55; btn = np.hypot(x, y - .92) < .075; st[0][btn & fr] = (176, 132, 84); return st[0], st[1]

os.makedirs(OUT + '/clothes', exist_ok=True)
V, F = mesh('tee'); V = bridge(V, F, .06); write('born_bike_tee', V, F, 2048, tee, 'tee')
V, F = mesh('jacket'); V = bridge(V, F, .14); E1 = [(a, b) for a, b in rims(F) if V[a, 1] > 4.4 and abs(V[a, 0]) < 1.4]; RIM = np.vstack([V[a] * (1 - t) + V[b] * t for a, b in E1 for t in (0, .5)]); print('collar edge', len(E1)); write('born_riding_jacket', V, F, 2048, jacket, 'jacket')
V, F = mesh('cutoffs')
# loose threads along both leg openings
rim = [(a, b) for a, b in rims(F) if V[a, 1] < 0 and V[b, 1] < 0]; ex, fx = [], []
print('hem edges', len(rim))
for a, b in rim:
    L = np.linalg.norm(V[b] - V[a]); n = max(1, int(L / .045)); cx = np.array([np.sign(V[a, 0]) * 1.0, 0, .2])
    for k in range(n):
        p = V[a] + (V[b] - V[a]) * (k + R.rand()) / n; o = p - cx; o[1] = 0; o /= np.linalg.norm(o) + 1e-9; s = np.cross(o, [0, 1, 0]); l = .07 + .17 * R.rand() ** 2; w = .011; lean = (R.rand() - .5) * .09; i = len(V) + len(ex); top = p + [0, .03, 0] - o * .012; mid = p - [0, l * .55, 0] + s * lean * .4 + o * .015; end = p - [0, l, 0] + s * lean + o * (R.rand() - .4) * .05
        ex += [top - s * w, top + s * w, mid - s * w, mid + s * w, end]; fx += [(i, i + 2, i + 1), (i + 1, i + 2, i + 3), (i + 2, i + 4, i + 3)]
if ex: V = np.vstack([V, ex]); F = np.vstack([F, fx])
write('born_cutoffs', V, F, 2048, cutoffs, 'cutoffs')
V, F = mesh('band'); p = cv2.imread(SRC + '/paisley.png').astype('f4')
def band(P, N):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; a = (x + .78) * .5 + z * .2 + .5; b = (.7 - y) * .5; u = (a + b) * 1.0 % 1 * 511; v = (b - a) * 1.0 % 1 * 511; s = cv2.remap(p, u.astype('f4'), v.astype('f4'), cv2.INTER_LINEAR); return s[..., ::-1], None
write('born_hip_bandana', V, F, 512, band, 'bandana')
