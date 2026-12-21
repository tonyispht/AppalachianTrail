# Packs MakeHuman (CC0) face and body-proportion targets into data/faces.bin, one sparse delta per slider direction.
# Usage: python3 -I tools/build_faces.py <makehuman/data folder> <repo folder>
import sys, os, json, gzip, struct
import numpy as np

MH, OUT = sys.argv[1], sys.argv[2]
# the same vertex order and landmark points as people.bin: reuse the first half of build_people.py
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build_people.py')).read()
exec(src.split('# ---------- targets ----------')[0])
T = os.path.join(MH, 'targets')

def load(path):
    d = np.zeros((len(V), 3))
    for line in open(path):
        if line[0].isdigit():
            p = line.split(); d[int(p[0])] = [float(x) for x in p[1:4]]
    return d
def points_of(full):
    return np.concatenate([full[body], np.array([full[ix].mean(0) for _, ix in POINTS])], 0)

def one(folder, *names):                     # targets on the middle line
    return [f'{folder}/{n}' for n in names]
def pair(folder, *names):                    # left and right together
    return [f'{folder}/{s}-{n}' for n in names for s in 'lr']
def ud(folder, stem, lo='decr', hi='incr'):
    return (one(folder, f'{stem}-{lo}'), one(folder, f'{stem}-{hi}'))
def lr(folder, stem, lo='decr', hi='incr'):
    return (pair(folder, f'{stem}-{lo}'), pair(folder, f'{stem}-{hi}'))

EXP = ('african', 'asian', 'caucasian')      # averaged: expression units come one per head type

SLIDERS = {
    # head and face
    'headW': ud('head', 'head-scale-horiz'), 'headH': ud('head', 'head-scale-vert'), 'headFat': ud('head', 'head-fat'),
    'forehead': ud('forehead', 'forehead-scale-vert'), 'temples': ud('forehead', 'forehead-temple'),
    'browH': ud('eyebrows', 'eyebrows-trans', 'down', 'up'), 'browAngle': ud('eyebrows', 'eyebrows-angle', 'down', 'up'),
    'cheekbones': lr('cheek', 'cheek-bones'), 'cheeks': lr('cheek', 'cheek-volume'),
    'jawW': ud('chin', 'chin-bones'), 'chinW': ud('chin', 'chin-width'), 'chinH': ud('chin', 'chin-height'),
    'chinOut': ud('chin', 'chin-prominent'), 'chinCleft': ud('chin', 'chin-cleft'),
    'eyeSize': lr('eyes', 'eye-scale'), 'eyeSpace': (pair('eyes', 'eye-trans-in'), pair('eyes', 'eye-trans-out')),
    'eyeHeight': (pair('eyes', 'eye-trans-down'), pair('eyes', 'eye-trans-up')), 'eyeTilt': (pair('eyes', 'eye-corner2-down'), pair('eyes', 'eye-corner2-up')),
    'eyeOpen': (pair('eyes', 'eye-height1-decr', 'eye-height2-decr', 'eye-height3-decr'), pair('eyes', 'eye-height1-incr', 'eye-height2-incr', 'eye-height3-incr')),
    'eyeBags': (pair('eyes', 'eye-bag-decr'), pair('eyes', 'eye-bag-incr')),
    'noseSize': ud('nose', 'nose-volume'), 'noseW': ud('nose', 'nose-scale-horiz'), 'noseL': ud('nose', 'nose-scale-vert'),
    'noseOut': ud('nose', 'nose-scale-depth'), 'noseBridge': ud('nose', 'nose-hump'), 'noseTip': ud('nose', 'nose-point', 'down', 'up'),
    'nostrils': ud('nose', 'nose-flaring'),
    'mouthW': ud('mouth', 'mouth-scale-horiz'), 'mouthH': ud('mouth', 'mouth-trans', 'down', 'up'), 'mouthCorner': ud('mouth', 'mouth-angles', 'down', 'up'),
    'smile': ([f'expression/units/{e}/mouth-depression' for e in EXP], [f'expression/units/{e}/mouth-corner-puller' for e in EXP]),
    'lipUpper': ud('mouth', 'mouth-upperlip-volume'), 'lipLower': ud('mouth', 'mouth-lowerlip-volume'),
    'earSize': lr('ears', 'ear-scale'), 'earOut': lr('ears', 'ear-wing'), 'earLobe': lr('ears', 'ear-lobe'),
    # body proportions
    'neckW': ud('measure', 'measure-neck-circ'), 'neckL': ud('measure', 'measure-neck-height'),
    'shoulders': ud('measure', 'measure-shoulder-dist'), 'vshape': ud('torso', 'torso-vshape'), 'torsoL': ud('measure', 'measure-napetowaist-dist'),
    'waist': ud('measure', 'measure-waist-circ'), 'hips': ud('measure', 'measure-hips-circ'), 'belly': ud('stomach', 'stomach-pregnant'),
    'armL': (one('measure', 'measure-upperarm-length-decr', 'measure-lowerarm-length-decr'), one('measure', 'measure-upperarm-length-incr', 'measure-lowerarm-length-incr')),
    'legL': (one('measure', 'measure-upperleg-height-decr', 'measure-lowerleg-height-decr'), one('measure', 'measure-upperleg-height-incr', 'measure-lowerleg-height-incr')),
    'thighs': ud('measure', 'measure-thigh-circ'), 'calves': ud('measure', 'measure-calf-circ'),
    'forearms': lr('armslegs', 'lowerarm-muscle'), 'handSize': lr('armslegs', 'hand-scale'), 'footSize': lr('armslegs', 'foot-scale'),
}

blobs, head, off = [], {}, 0
for key, (lo, hi) in SLIDERS.items():
    for sign, files in (('-', lo), ('+', hi)):
        d = points_of(sum(load(os.path.join(T, f + '.target')) for f in files) / (len(EXP) if key == 'smile' else 1)).reshape(-1, 3) * SCALE
        idx = np.nonzero(np.abs(d).max(1) > 2e-4)[0]
        assert len(idx), key + sign
        sc = float(np.abs(d[idx]).max()) / 127          # 8 bits: under 0.2 mm of error on a face slider
        a, b = idx.astype('<u2').tobytes(), np.round(d[idx] / sc).astype('i1').tobytes()
        head[key + sign] = dict(n=int(len(idx)), at=off, scale=sc)
        for blob in (a, b):
            pad = (-len(blob)) % 2; blobs.append(blob + b'\0' * pad); off += len(blob) + pad
hj = json.dumps(dict(NB=NB, NP=NP, d=head), separators=(',', ':')).encode()
hj += b' ' * ((-len(hj)) % 2)
raw = struct.pack('<I', len(hj)) + hj + b''.join(blobs)
open(os.path.join(OUT, 'data/faces.bin'), 'wb').write(gzip.compress(raw, 9, mtime=0))
print(len(SLIDERS), 'sliders, faces.bin', os.path.getsize(os.path.join(OUT, 'data/faces.bin')), 'bytes')
# check the vertex order against people.bin
p = gzip.decompress(open(os.path.join(OUT, 'data/people.bin'), 'rb').read()); n = struct.unpack('<I', p[:4])[0]; H = json.loads(p[4:4 + n])
at = 4 + n + ((4 - n % 4) % 4)
got = np.frombuffer(p, '<i2', H['base']['len'] // 2, at + H['base']['off']) * H['base']['scale']
print('order check, max mm', float(np.abs(got - (points_of(V) * SCALE).ravel()).max()) * 1000, H['NB'], NB)
