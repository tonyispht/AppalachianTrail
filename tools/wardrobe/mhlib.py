# Reading MakeHuman assets (.mhclo, .obj, .mhmat, .target) with numpy. Used by every tool here.
import os, re, glob, json
import numpy as np

def read_obj(path):
    V, VT, F, FT, group = [], [], [], [], None
    for line in open(path, encoding='utf8', errors='ignore'):
        p = line.split()
        if not p: continue
        if p[0] == 'v': V.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': VT.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': group = p[1] if len(p) > 1 else None
        elif p[0] == 'f':
            a = [q.split('/') for q in p[1:]]
            F.append(([int(q[0]) - 1 for q in a], [int(q[1]) - 1 if len(q) > 1 and q[1] else -1 for q in a], group))
    return np.array(V, float), np.array(VT, float) if VT else np.zeros((0, 2)), F

def read_mhclo(path):
    c = dict(path=path, name=None, tags=[], z_depth=50, scale=[None] * 3, verts=[], delete=set(), obj=None, material=None, license=None, author=None, basemesh=None)
    status = None
    for line in open(path, encoding='utf8', errors='ignore'):
        w = line.split()
        if not w: continue
        if w[0].startswith('#'):
            m = re.match(r'#\s*(license|author)\s*[: ]\s*(.*)', line, re.I)
            if m: c[m.group(1).lower()] = m.group(2).strip()
            continue
        k = w[0]
        if k == 'name': c['name'] = ' '.join(w[1:])
        elif k in ('author', 'license', 'author:', 'license:'): c[k.strip(':')] = ' '.join(w[1:])
        elif k == 'tag': c['tags'].append(' '.join(w[1:]).lower())
        elif k == 'z_depth': c['z_depth'] = int(w[1])
        elif k == 'verts': status = 'v'
        elif k == 'weights': status = 'w'
        elif k == 'delete_verts': status = 'd'
        elif k == 'obj_file': c['obj'] = ' '.join(w[1:])
        elif k == 'material': c['material'] = ' '.join(w[1:])
        elif k == 'basemesh': c['basemesh'] = w[1]
        elif k in ('x_scale', 'y_scale', 'z_scale'): c['scale']['xyz'.index(k[0])] = (int(w[1]), int(w[2]), float(w[3]))
        elif re.match(r'^[a-z_]+', k): 
            if k not in ('uuid', 'description', 'version', 'max_pole', 'homepage', 'shapekey', 'subsurf', 'shrinkwrap', 'solidify', 'uvLayer', 'vertexboneweights_file', 'special_pose', 'backface_culling', 'transparent', 'bodyparts', 'texture', 'mask'): c.setdefault('unknown', []).append(k)
            if k == 'vertexboneweights_file': c['vbw'] = w[1]
            if k.startswith(('shear', 'l_shear', 'r_shear')): c.setdefault('shear', []).append(w)
        elif status == 'v':
            if len(w) == 1: c['verts'].append((int(w[0]), 0, 1, 1., 0., 0., 0., 0., 0.))
            else: c['verts'].append(tuple([int(x) for x in w[:3]] + [float(x) for x in w[3:6]] + ([float(x) for x in w[6:9]] if len(w) > 6 else [0., 0., 0.])))
        elif status == 'd':
            seq, v0 = False, None
            for x in w:
                if x == '-': seq = True; continue
                v = int(x)
                if seq: c['delete'].update(range(v0, v + 1)); seq = False
                else: c['delete'].add(v)
                v0 = v
    a = np.array(c['verts'], float).reshape(-1, 9)
    c['ref'] = a[:, :3].astype(int); c['w'] = a[:, 3:6]; c['off'] = a[:, 6:9]
    return c

def fit(c, H):
    """the exact MakeHuman fit of a mhclo to a full body (all base-mesh vertices, in decimetres)"""
    s = np.ones(3)
    for i, sc in enumerate(c['scale']):
        if sc: s[i] = abs(H[sc[0], i] - H[sc[1], i]) / sc[2]
    return (H[c['ref'][:, 0]] * c['w'][:, 0:1] + H[c['ref'][:, 1]] * c['w'][:, 1:2] + H[c['ref'][:, 2]] * c['w'][:, 2:3]) + c['off'] * s

def read_mat(path):
    m = dict(path=path)
    if not path or not os.path.exists(path): return m
    for line in open(path, encoding='utf8', errors='ignore'):
        w = line.split()
        if len(w) > 1 and not w[0].startswith(('#', '//')): m[w[0]] = ' '.join(w[1:])
    return m

def find_ci(folder, name):
    """a file by name, ignoring case and any folder part (some packs were made on Windows)"""
    if not name: return None
    p = os.path.join(folder, name)
    if os.path.exists(p): return p
    b = os.path.basename(name.replace('\\', '/')).lower()
    for f in os.listdir(folder):
        if f.lower() == b: return os.path.join(folder, f)
    return None

def load_target(path, nv):
    d = np.zeros((nv, 3))
    for line in open(path):
        if line[:1].isdigit():
            p = line.split(); d[int(p[0])] = [float(x) for x in p[1:4]]
    return d

def assets(packs):
    """every asset in the unpacked packs: { name: { pack, kind, mhclo, mats, info } }"""
    out = {}
    for pk in sorted(os.listdir(packs)):
        info = {}
        for j in glob.glob(f'{packs}/{pk}/packs/*.json'): info.update(json.load(open(j)))
        for f in sorted(glob.glob(f'{packs}/{pk}/*/*/*.mhclo')):
            d = os.path.dirname(f); kind = os.path.basename(os.path.dirname(d)); name = os.path.basename(d)
            out[f'{name}'] = dict(pack=pk, kind=kind, mhclo=f, dir=d, info=info.get(name, info.get(os.path.basename(f)[:-6], {})))
    return out
