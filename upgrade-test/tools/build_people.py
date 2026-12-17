# Packs the MakeHuman (CC0) base mesh, skeleton, skin weights and body-shape targets into data/people.bin.
# Usage: python3 -I tools/build_people.py <makehuman/data folder> <repo folder>
#
# The body shapes (gender, age, muscle, weight, height, face) are MakeHuman's macro targets. To keep the
# file small they are stored as a PCA basis: every target becomes a short coefficient vector, and the game
# blends coefficients with the same weights MakeHuman uses, then expands them once per character.
import sys, os, json, gzip, struct, glob
import numpy as np

MH, OUT = sys.argv[1], sys.argv[2]
SCALE = 0.1          # MakeHuman works in decimetres

# ---------- base mesh ----------
V, VT, faces = [], [], []
group = None
for line in open(os.path.join(MH, '3dobjs/base.obj')):
    p = line.split()
    if not p: continue
    if p[0] == 'v': V.append([float(x) for x in p[1:4]])
    elif p[0] == 'vt': VT.append([float(x) for x in p[1:3]])
    elif p[0] == 'g': group = p[1]
    elif p[0] == 'f' and group == 'body':
        faces.append([(int(a.split('/')[0]) - 1, int(a.split('/')[1]) - 1) for a in p[1:]])
V = np.array(V); VT = np.array(VT)
body = sorted({v for f in faces for v, _ in f})
bidx = {v: i for i, v in enumerate(body)}
NB = len(body)

# render vertices = unique (vertex, uv) pairs
rv, rmap, tris = [], {}, []
for f in faces:
    ids = []
    for v, t in f:
        k = (v, t)
        if k not in rmap: rmap[k] = len(rv); rv.append(k)
        ids.append(rmap[k])
    for i in range(1, len(ids) - 1): tris += [ids[0], ids[i], ids[i + 1]]
NR = len(rv)
print('body verts', NB, 'render verts', NR, 'tris', len(tris) // 3)

# ---------- skeleton ----------
skel = json.load(open(os.path.join(MH, 'rigs/default.mhskel')))
J, BONES = skel['joints'], skel['bones']
FACE = ('jaw', 'eye', 'oculi', 'oris', 'temporalis', 'levator', 'risorius', 'orbicularis', 'special', 'tongue', 'neck03', 'head')
def game_bone(n):
    side = n[-2:] if n.endswith(('.L', '.R')) else ''
    b = n[:-2] if side else n
    if b in ('root', 'spine05') or b == 'pelvis': return 'hips'
    if b == 'spine04': return 'spine1'
    if b == 'spine03': return 'spine2'
    if b in ('spine02', 'breast'): return 'spine3'
    if b == 'spine01': return 'chest'
    if b in ('neck01', 'neck02'): return 'neck'
    if b.startswith(FACE): return 'head'
    if b == 'clavicle': return 'clavicle' + side
    if b in ('shoulder01', 'upperarm01', 'upperarm02'): return 'upperarm' + side
    if b in ('lowerarm01', 'lowerarm02'): return 'forearm' + side
    if b == 'wrist' or b.startswith('metacarpal'): return 'hand' + side
    if b.startswith('finger'): return b + side
    if b in ('upperleg01', 'upperleg02'): return 'thigh' + side
    if b in ('lowerleg01', 'lowerleg02'): return 'shin' + side
    if b == 'foot': return 'foot' + side
    if b.startswith('toe'): return 'toes' + side
    raise KeyError(n)

# game bones: name, parent, head joint(s) whose mean is the pivot
G = [('hips', None, ['spine05']), ('spine1', 'hips', ['spine04']), ('spine2', 'spine1', ['spine03']), ('spine3', 'spine2', ['spine02']),
     ('chest', 'spine3', ['spine01']), ('neck', 'chest', ['neck01']), ('head', 'neck', ['head'])]
for s in ('.L', '.R'):
    G += [('clavicle' + s, 'chest', ['clavicle' + s]), ('upperarm' + s, 'clavicle' + s, ['upperarm01' + s]), ('forearm' + s, 'upperarm' + s, ['lowerarm01' + s]),
          ('hand' + s, 'forearm' + s, ['wrist' + s])]
    for f in range(1, 6):
        for k in range(1, 4): G.append((f'finger{f}-{k}{s}', 'hand' + s if k == 1 else f'finger{f}-{k-1}{s}', [f'finger{f}-{k}{s}']))
    G += [('thigh' + s, 'hips', ['upperleg01' + s]), ('shin' + s, 'thigh' + s, ['lowerleg01' + s]), ('foot' + s, 'shin' + s, ['foot' + s]),
          ('toes' + s, 'foot' + s, ['toe2-1' + s, 'toe3-1' + s, 'toe4-1' + s])]
GI = {g[0]: i for i, g in enumerate(G)}

# virtual points (joints) carried through the shape blend: bone pivots, plus a few landmarks
def jverts(name): return J[name]
POINTS = []
for name, parent, heads in G: POINTS.append(('pivot:' + name, sum((jverts(BONES[h]['head']) for h in heads), [])))
for extra, joint in [('top', 'head____tail'), ('eye.L', 'eye.L____head'), ('eye.R', 'eye.R____head'), ('toetip.L', 'toe3-3.L____tail'), ('toetip.R', 'toe3-3.R____tail'),
                     ('tip2.L', 'finger2-3.L____tail'), ('tip2.R', 'finger2-3.R____tail'), ('jaw', 'jaw____tail')]:
    POINTS.append((extra, J[joint]))
NP = len(POINTS)

# ---------- weights ----------
W = json.load(open(os.path.join(MH, 'rigs/default_weights.mhw')))['weights']
acc = np.zeros((NB, len(G)))
for bone, lst in W.items():
    gb = GI[game_bone(bone)]
    for v, w in lst:
        if v in bidx: acc[bidx[v], gb] += w
# the breast bones carry a small patch of skin on their own; when the spine bends that patch moves as a lump.
# Blend those weights with the skin around them so the chest bends smoothly.
breast = np.zeros(NB, bool)
for bone in ('breast.L', 'breast.R'):
    for v, w in W[bone]:
        if v in bidx: breast[bidx[v]] = True
nbrs = [set() for _ in range(NB)]
for i in range(0, len(tris), 3):
    a, b, c = (bidx[rv[t][0]] for t in tris[i:i + 3])
    nbrs[a].update((b, c)); nbrs[b].update((a, c)); nbrs[c].update((a, b))
grow = breast.copy()
for _ in range(3): grow = grow | np.array([any(breast[j] for j in nbrs[i]) or grow[i] for i in range(NB)])
idx = np.nonzero(grow)[0]
for _ in range(12):
    new = acc.copy()
    for i in idx: new[i] = (acc[i] + sum(acc[j] for j in nbrs[i])) / (1 + len(nbrs[i]))
    acc = new
order = np.argsort(-acc, axis=1)[:, :4]
wts = np.take_along_axis(acc, order, 1)
wts[wts < 0.01] = 0
wts /= np.maximum(wts.sum(1, keepdims=True), 1e-9)
wq = np.round(wts * 255).astype(np.int32)
wq[:, 0] += 255 - wq.sum(1)
print('unweighted verts', int((acc.sum(1) == 0).sum()))

# ---------- targets ----------
def load_target(path):
    d = np.zeros((len(V), 3))
    for line in open(path):
        if line[0].isdigit():
            p = line.split(); d[int(p[0])] = [float(x) for x in p[1:4]]
    return d
def points_of(full):
    return np.concatenate([full[body], np.array([full[ix].mean(0) for _, ix in POINTS])], 0)
td = os.path.join(MH, 'targets/macrodetails')
files = [f for f in sorted(glob.glob(td + '/*.target')) + sorted(glob.glob(td + '/height/*.target')) if '-baby' not in f]
names, mats = [], []
for f in files:
    names.append(os.path.relpath(f, td)[:-7]); mats.append(points_of(load_target(f)).ravel() * SCALE)
M = np.array(mats)
print('targets', M.shape)
U, S, Vt = np.linalg.svd(M, full_matrices=False)

# pick K: test random characters across the parameter range
def weights(p):
    g, a, mu, we, h, eth = p
    vals = {'male': g, 'female': 1 - g}
    if a < 0.5:
        young = max(0, (a - 0.1875) * 3.2); child = max(0, min(1, 5.333 * a) - young); vals.update(child=child, young=young, old=0)
    else:
        old = max(0, a * 2 - 1); vals.update(child=0, young=1 - old, old=old)
    for k, x in (('muscle', mu), ('weight', we)):
        mx, mn = max(0, x * 2 - 1), max(0, 1 - x * 2); vals.update({'max' + k: mx, 'min' + k: mn, 'average' + k: 1 - mx - mn})
    vals.update(maxheight=max(0, h * 2 - 1), minheight=max(0, 1 - h * 2))
    vals.update(african=eth[0], asian=eth[1], caucasian=eth[2])
    out = np.zeros(len(names))
    for i, n in enumerate(names):
        parts = n.split('/')[-1].split('-')
        if parts[0] == 'universal': parts = parts[1:]
        out[i] = np.prod([vals[x] for x in parts])
    return out
rng = np.random.default_rng(1)
tests = [weights((rng.random(), 0.1875 + rng.random() * 0.8125, rng.random(), rng.random(), rng.random(), rng.dirichlet([1, 1, 1]))) for _ in range(60)]
for K in (16, 24, 32, 40, 48, 64):
    err = max(np.abs((w @ M) - (w @ U[:, :K] * S[:K]) @ Vt[:K]).max() for w in tests)
    print('K', K, 'max error mm', err * 1000)
K = int(os.environ.get('K', 40))
basis = Vt[:K]                                  # K x 3(NB+NP)
coef = U[:, :K] * S[:K]                         # T x K

# ---------- body detail targets (bicep, legs, chest, buttocks), stored sparse ----------
T = os.path.join(MH, 'targets')
def combo(parts):
    d = np.zeros((len(V), 3))
    for f, w in parts: d += load_target(os.path.join(T, f)) * w
    return points_of(d).ravel() * SCALE
side = lambda name: [('armslegs/l-' + name, 1), ('armslegs/r-' + name, 1)]
DETAILS = {
    'bicep+': side('upperarm-muscle-incr.target'), 'bicep-': side('upperarm-muscle-decr.target'),
    'legs+': [(f, w * k) for f, w in side('upperleg-fat-incr.target') + side('lowerleg-fat-incr.target') for k in [0.8]] + [(f, w * 0.6) for f, w in side('upperleg-muscle-incr.target') + side('lowerleg-muscle-incr.target')],
    'legs-': [(f, w * 0.8) for f, w in side('upperleg-fat-decr.target') + side('lowerleg-fat-decr.target')] + [(f, w * 0.6) for f, w in side('upperleg-muscle-decr.target') + side('lowerleg-muscle-decr.target')],
    'chest+': [('breast/female-young-averagemuscle-averageweight-maxcup-averagefirmness.target', 1)],
    'chest-': [('breast/female-young-averagemuscle-averageweight-mincup-averagefirmness.target', 1)],
    'butt+': [('buttocks/buttocks-volume-incr.target', 1)], 'butt-': [('buttocks/buttocks-volume-decr.target', 1)],
}
detail_meta = {}
detail_blobs = {}
for name, parts in DETAILS.items():
    d = combo(parts).reshape(-1, 3)
    idx = np.nonzero(np.abs(d).max(1) > 1e-5)[0]
    sc = float(np.abs(d[idx]).max()) / 32767 or 1
    detail_blobs[name] = (idx.astype('<u2').tobytes(), np.round(d[idx] / sc).astype('<i2').tobytes())
    detail_meta[name] = dict(n=int(len(idx)), scale=sc)
    print('detail', name, len(idx))

# ---------- eyes ----------
EV, EUV, EF = [], [], []
for line in open(os.path.join(MH, 'eyes/high-poly/high-poly.obj')):
    p = line.split()
    if not p: continue
    if p[0] == 'v': EV.append([float(x) for x in p[1:4]])
    elif p[0] == 'vt': EUV.append([float(x) for x in p[1:3]])
    elif p[0] == 'f': EF.append([(int(a.split('/')[0]) - 1, int(a.split('/')[1]) - 1) for a in p[1:]])
ermap, erv, etri = {}, [], []
for f in EF:
    ids = []
    for k in f:
        if k not in ermap: ermap[k] = len(erv); erv.append(k)
        ids.append(ermap[k])
    for i in range(1, len(ids) - 1): etri += [ids[0], ids[i], ids[i + 1]]
eyeP = np.array([EV[v] for v, _ in erv]) * SCALE
eyeUV = np.array([EUV[t] for _, t in erv])
basePts = points_of(V)
eyeL, eyeR = basePts[NB + [n for n, _ in POINTS].index('eye.L')], basePts[NB + [n for n, _ in POINTS].index('eye.R')]
side = (eyeP[:, 0] > 0)                          # which eyeball each vertex belongs to
cL, cR = (eyeP[side].min(0) + eyeP[side].max(0)) / 2, (eyeP[~side].min(0) + eyeP[~side].max(0)) / 2   # each eyeball about its own centre
eyeP = eyeP - np.where(side[:, None], cL, cR)

# ---------- write ----------
def q16(a):
    s = float(np.abs(a).max()) / 32767 or 1
    return s, np.round(a / s).astype('<i2').tobytes()
blobs, head = [], {}
def put(key, data, **meta):
    head[key] = dict(off=sum(len(b) for b in blobs), len=len(data), **meta); blobs.append(data); pad = (-len(data)) % 4; blobs.append(b'\0' * pad)
base = basePts * SCALE
s, d = q16(base); put('base', d, scale=s)
put('map', np.array([bidx[v] for v, _ in rv], '<u2').tobytes())
put('uv', np.round(np.array([VT[t] for _, t in rv]) * 65535).astype('<u2').tobytes())
put('tri', np.array(tris, '<u2' if NR < 65536 else '<u4').tobytes())
put('skinI', order.astype('u1').tobytes()); put('skinW', wq.astype('u1').tobytes())
bs = []
for k in range(K):
    s = float(np.abs(basis[k]).max()) / 127; bs.append(s)       # 8 bits is enough: error stays near 5 mm
    put('b%d' % k, np.round(basis[k] / s).astype('i1').tobytes())
head['basisScale'] = bs
for name, (ib, db) in detail_blobs.items(): put('di:' + name, ib); put('dd:' + name, db, **detail_meta[name])
s, d = q16(eyeP); put('eyeP', d, scale=s)
put('eyeUV', np.round(eyeUV * 65535).astype('<u2').tobytes())
put('eyeSide', side.astype('u1').tobytes())
put('eyeTri', np.array(etri, '<u2').tobytes())
head.update(NB=NB, NP=NP, NR=NR, NT=len(tris), K=K, NE=len(erv), NET=len(etri), points=[n for n, _ in POINTS],
            bones=[[n, GI[p] if p else -1] for n, p, _ in G], targets=names, coef=np.round(coef, 6).tolist(), index32=NR >= 65536)
hj = json.dumps(head, separators=(',', ':')).encode()
raw = struct.pack('<I', len(hj)) + hj + b'\0' * ((-len(hj)) % 4) + b''.join(blobs)
open(os.path.join(OUT, 'data/people.bin'), 'wb').write(gzip.compress(raw, 9))
print('raw', len(raw), 'gz', os.path.getsize(os.path.join(OUT, 'data/people.bin')))
