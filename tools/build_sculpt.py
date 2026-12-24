# Packs the finer shape sliders of the Born To Live character game into data/sculpt.bin (loaded only by hikers that use them),
# their list into src/people/sculpt.json, and the closing of the eyelids into data/life.bin (blinking).
# Usage: python3 -I tools/build_sculpt.py <makehuman/data folder> <repo folder> <unpacked asset packs folder> <sliders.json from Born To Live>
import sys, os, json, gzip, struct, glob
import numpy as np
MH, OUT, PACKS, LIST = sys.argv[1:5]
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build_people.py')).read(); exec(src.split('# ---------- targets ----------')[0])
from scipy.spatial import cKDTree
T = os.path.join(MH, 'targets'); J = json.load(open(LIST)); PN = [n for n, _ in POINTS]
def load(path):
    d = np.zeros((len(V), 3))
    for line in open(path):
        if line[0].isdigit(): p = line.split(); d[int(p[0])] = [float(x) for x in p[1:4]]
    return d
def points_of(full): return np.concatenate([full[body], np.array([full[ix].mean(0) for _, ix in POINTS])], 0) * SCALE
# left and right partners, for body points and for the skeleton's joints
b0 = V[body]; mir = list(cKDTree(b0).query(b0 * [-1, 1, 1])[1]); swap = lambda n: n[:-1] + {'L': 'R', 'R': 'L'}[n[-1]] if n.endswith(('.L', '.R')) else n
mir += [NB + PN.index(swap(n)) for n in PN]; mir = np.array(mir); flip = np.array([-1, 1, 1])
FILE = {}
for f in glob.glob(T + '/**/*.target', recursive=True):
    if 'macrodetails' not in f and '/genitals/' not in f: FILE.setdefault(os.path.basename(f)[:-7], f)
for f in glob.glob(T + '/expression/units/caucasian/*.target'): FILE['x-' + os.path.basename(f)[:-7]] = f
def find(n):
    if n[0] == '+': return glob.glob(f'{PACKS}/*/**/{n[1:]}.target', recursive=True)[0]
    return FILE.get(n)
def resolve(k):
    q = k.split(':')
    if len(q) == 3: return [q[0] + '-' + q[1], q[0] + '-' + q[2]]
    if find(k): return [None, k]
    for a, b in J['PAIRS']:
        if find(f'{k}-{a}') and find(f'{k}-{b}'): return [f'{k}-{a}', f'{k}-{b}']
    raise KeyError(k)
names, groups = [], []
def use(n):
    if n is None: return -1
    if n not in names: names.append(n)
    return names.index(n)
for tab, title, L in J['groups']: groups.append([tab, title, [[k, label, side, mx, *map(use, resolve(k))] for k, label, side, mx in L]])
M = T + '/macrodetails'; extra = {}
for s in ('female', 'male'):
    for h in ('min', 'max'): extra[f'h-{s}-{h}'] = f'{M}/height/{s}-young-averagemuscle-averageweight-{h}height.target'
    for h in ('ideal', 'uncommon'): extra[f'p-{s}-{h}'] = f'{M}/proportions/{s}-young-averagemuscle-averageweight-{h}proportions.target'
for c in ('min', 'max'): extra[f'cup-{c}'] = f'{T}/breast/female-young-averagemuscle-averageweight-{c}cup-averagefirmness.target'; extra[f'firm-{c}'] = f'{T}/breast/female-young-averagemuscle-averageweight-averagecup-{c}firmness.target'
blobs, off, head = [], 0, []
def put(b):
    global off
    b += b'\0' * ((-len(b)) % 2); blobs.append(b); at = off; off += len(b); return at
def pack(d, tol=1.5e-4):
    idx = np.nonzero(np.abs(d).max(1) > tol)[0]; sc = max(1e-9, float(np.abs(d[idx]).max()) / 32000 if len(idx) else 1e-9); big = np.abs(d).max() > 0.03
    if not big: sc = float(np.abs(d[idx]).max()) / 127
    q = np.round(d[idx] / sc).astype('<i2' if big else 'i1'); return [int(len(idx)), put(np.diff(idx, prepend=0).astype('<u2').tobytes()), put(q.T.tobytes()), sc, 1 if big else 0]
for n in names + list(extra):
    d = points_of(load(extra.get(n) or find(n))); side = 'l-' in n[:2] or 'left' in n
    if not side:
        m = d[mir] * flip; e = np.abs(d - m).max()
        if e < max(.002, .12 * np.abs(d).max()): d = (d + m) / 2
    head.append([n, *pack(d)])
H = dict(NB=NB, NP=NP, t=head, mir=put(np.array(mir).astype('<u2').tobytes()))
j = json.dumps(H, separators=(',', ':')).encode(); j += b' ' * ((-len(j)) % 2); raw = struct.pack('<I', len(j)) + j + b''.join(blobs)
open(OUT + '/data/sculpt.bin', 'wb').write(gzip.compress(raw, 9, mtime=0)); json.dump(groups, open(OUT + '/src/people/sculpt.json', 'w'), separators=(',', ':'), ensure_ascii=False)
print(len(names), 'shapes,', len(extra), 'whole-body shapes, sculpt.bin', os.path.getsize(OUT + '/data/sculpt.bin'), 'bytes')
# blinking: both lids closed, body points only
d = load(find('x-eye-left-closure'))[body] * SCALE; d = d + d[mir[:NB]] * flip; idx = np.nonzero(np.abs(d).max(1) > 5e-5)[0]; sc = float(np.abs(d).max()) / 32000
j = json.dumps(dict(n=int(len(idx)), s=sc)).encode(); j += b' ' * ((-len(j)) % 4); open(OUT + '/data/life.bin', 'wb').write(gzip.compress(struct.pack('<I', len(j)) + j + idx.astype('<u2').tobytes() + np.round(d[idx] / sc).astype('<i2').tobytes(), 9, mtime=0))
print('life.bin', len(idx), 'points', os.path.getsize(OUT + '/data/life.bin'), 'bytes')
