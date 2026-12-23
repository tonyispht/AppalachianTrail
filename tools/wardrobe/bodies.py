# Full MakeHuman bodies (all 19158 base vertices, helper geometry included) in many shapes.
# These are the truth that bind.py measures the game's own attachment against. Cached in a .npz next to the packs.
import os, glob, sys
import numpy as np
from mhlib import read_obj, load_target
NB = 13380                                       # body vertices; everything after is helper geometry the game does not carry

def _slider_targets():
    side = lambda n: [f'armslegs/l-{n}', f'armslegs/r-{n}']
    one = lambda f, n, a='decr', b='incr': [[f'{f}/{n}-{a}'], [f'{f}/{n}-{b}']]
    lr = lambda f, n, a='decr', b='incr': [[f'{f}/{s}-{n}-{a}' for s in 'lr'], [f'{f}/{s}-{n}-{b}' for s in 'lr']]
    big = [side('upperarm-muscle-incr'), side('upperleg-fat-incr') + side('lowerleg-fat-incr'), side('upperleg-fat-decr') + side('lowerleg-fat-decr'),
           ['breast/female-young-averagemuscle-averageweight-maxcup-averagefirmness'], ['breast/female-young-averagemuscle-averageweight-mincup-averagefirmness'],
           ['buttocks/buttocks-volume-incr'], ['buttocks/buttocks-volume-decr']]
    small = []
    for n in ('head-scale-horiz', 'head-scale-vert', 'head-fat'): small += one('head', n)
    for n in ('forehead-scale-vert', 'forehead-temple'): small += one('forehead', n)
    for n in ('eyebrows-trans', 'eyebrows-angle'): small += one('eyebrows', n, 'down', 'up')
    for n in ('cheek-bones', 'cheek-volume'): small += lr('cheek', n)
    for n in ('chin-bones', 'chin-width', 'chin-height', 'chin-prominent'): small += one('chin', n)
    small += lr('eyes', 'eye-scale') + lr('eyes', 'eye-trans', 'in', 'out') + lr('eyes', 'eye-trans', 'down', 'up') + lr('eyes', 'eye-corner2', 'down', 'up')
    for n in ('nose-scale-horiz', 'nose-scale-vert', 'nose-scale-depth'): small += one('nose', n)
    small += one('mouth', 'mouth-scale-horiz') + one('mouth', 'mouth-trans', 'down', 'up') + lr('ears', 'ear-scale') + lr('ears', 'ear-wing')
    for n in ('neck-circ', 'neck-height', 'shoulder-dist', 'napetowaist-dist', 'waist-circ', 'hips-circ', 'upperarm-length', 'lowerarm-length', 'upperleg-height', 'lowerleg-height', 'thigh-circ', 'calf-circ'): small += one('measure', 'measure-' + n)
    small += one('torso', 'torso-vshape') + one('stomach', 'stomach-pregnant') + lr('armslegs', 'lowerarm-muscle') + lr('armslegs', 'hand-scale') + lr('armslegs', 'foot-scale')
    small += [['expression/units/caucasian/mouth-corner-puller'], ['expression/units/caucasian/mouth-depression']]
    return [(1.0, t) for t in big] + [(0.65, t) for t in small]      # 0.65: how far the game's sliders go

def build(mh):
    V, _, _ = read_obj(f'{mh}/3dobjs/base.obj'); nv = len(V); td = f'{mh}/targets/macrodetails'
    files = [f for f in sorted(glob.glob(td + '/*.target')) + sorted(glob.glob(td + '/height/*.target')) if '-baby' not in f]
    names = [os.path.relpath(f, td)[:-7] for f in files]
    T = np.array([load_target(f, nv) for f in files], np.float32)
    def weights(g, a, mu, we, h, eth):
        v = {'male': g, 'female': 1 - g}
        if a < 0.5: young = max(0, (a - 0.1875) * 3.2); v.update(child=max(0, min(1, 5.333 * a) - young), young=young, old=0)
        else: old = max(0, a * 2 - 1); v.update(child=0, young=1 - old, old=old)
        for k, x in (('muscle', mu), ('weight', we)):
            mx, mn = max(0, x * 2 - 1), max(0, 1 - x * 2); v.update({'max' + k: mx, 'min' + k: mn, 'average' + k: 1 - mx - mn})
        v.update(maxheight=max(0, h * 2 - 1), minheight=max(0, 1 - h * 2), african=eth[0], asian=eth[1], caucasian=eth[2])
        out = np.ones(len(names))
        for i, n in enumerate(names):
            for x in n.split('/')[-1].split('-'):
                if x != 'universal': out[i] *= v[x]
        return out
    E = (1/3, 1/3, 1/3); rng = np.random.default_rng(5)
    P = [(0.5, 0.5 + 5/130, 0.5, 0.5, 0.5, E)]                       # the game's neutral body comes first
    for g in (0.03, 0.97):
        P += [(g, a, 0.5, 0.45, 0.5, E) for a in (0.29, 0.40, 0.52, 0.75, 0.95)]
        P += [(g, 0.55, mu, we, 0.5, E) for we in (0.15, 0.8, 1.0) for mu in (0.25, 0.8)]
    P += [(rng.choice([0.03, 0.97]), 0.25 + rng.random() * 0.7, 0.25 + rng.random() * 0.55, 0.15 + rng.random() * 0.85, 0.33 + rng.random() * 0.32, tuple(rng.dirichlet([1, 1, 1]))) for _ in range(60)]
    S = [V + np.tensordot(weights(*p), T, 1) for p in P]
    for k, fs in _slider_targets(): S.append(S[0] + k * sum(load_target(f'{mh}/targets/{f}.target', nv) for f in fs))
    return np.array(S, np.float32) * 0.1                              # metres

def bodies(mh, cache):
    if not os.path.exists(cache): np.save(cache, build(mh))
    return np.load(cache).astype(np.float64)
