# Photo skins: assets/people/skin-<m|f><light|dark><1 young|2 middle|3 old>.webp hold skin as a ratio to its own average tone, so the game can
# give them any skin tone. skin-mask.webp: R scalp stubble, G beard shadow, B freckles. skin-lips.webp: R lips. skin-n.webp: relief. eye.webp: a grey iris.
# Usage: python3 -I tools/wardrobe/skins.py <makehuman/data folder> <unpacked asset packs folder> <repo folder>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import json, numpy as np, cv2
from mhlib import read_obj
from bodies import bodies, NB
from textures import read, save, lin, lum, bleed
mh, packs, repo = sys.argv[1:4]; out = f'{repo}/assets/people'; SYS = f'{packs}/makehuman_system_assets_cc0/skins'
S = 1024
srgb = lambda x: np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(np.maximum(x, 1e-9), 1 / 2.4) - 0.055)
blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
sstep = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# where every texel sits on the neutral body
V, VT, F = read_obj(f'{mh}/3dobjs/base.obj'); base = bodies(mh, f'{packs}/../bodies.npy')[0]
J = json.load(open(f'{mh}/rigs/default.mhskel'))['joints']; joint = lambda n: base[J[n]].mean(0)
pos = np.zeros((S, S, 3), np.float32); own = np.zeros((S, S), bool)
for vs, ts, g in F:
    if g != 'body': continue
    for i in range(1, len(vs) - 1):
        v, t = [vs[0], vs[i], vs[i + 1]], [ts[0], ts[i], ts[i + 1]]; q = np.stack([VT[t][:, 0], 1 - VT[t][:, 1]], 1) * S
        x0, y0 = np.maximum(np.floor(q.min(0)).astype(int) - 1, 0); x1, y1 = np.minimum(np.ceil(q.max(0)).astype(int) + 1, S)
        X, Y = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5); a, b, c = q; det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(det) < 1e-9: continue
        w1 = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / det; w2 = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / det; w0 = 1 - w1 - w2
        m = (w0 > -0.08) & (w1 > -0.08) & (w2 > -0.08); P = w0[..., None] * base[v[0]] + w1[..., None] * base[v[1]] + w2[..., None] * base[v[2]]
        pos[y0:y1, x0:x1][m] = P[m]; own[y0:y1, x0:x1] |= m
eL, eR = joint('eye.L____head'), joint('eye.R____head'); skull = np.array([0, (eL[1] + eR[1]) / 2 + 0.025, (eL[2] + eR[2]) / 2 - 0.075]); hips = joint('spine05____head'); neck = joint('neck01____head')
x, y, z = pos[..., 0], pos[..., 1], pos[..., 2]; 
PX, PY = np.meshgrid(np.arange(S), np.arange(S)); head = own & (y > neck[1] + 0.02) & (PX > S * .62) & (PY > S * .16) & (PY < S * .87)      # not the eye sockets or the inside of the mouth, which have their own islands
# parts nobody ever sees under clothes are painted plain: chest points, and everything between the legs
nip = np.sqrt((np.abs(x) - 0.104) ** 2 + (y - 0.392) ** 2 + (z - 0.148) ** 2); plain = sstep(0.05, 0.028, nip) * own
groin = own & (np.abs(x) < 0.075) & (y < hips[1] + 0.02) & (y > hips[1] - 0.13); nblur = lambda m, q: blur(m.astype(np.float32), q) / np.maximum(blur(own.astype(np.float32), q), 1e-3) * own      # blurring that stops at the edge of the skin
plain = np.maximum(plain, nblur(groin, 7)); plain[groin & (np.abs(x) < 0.05)] = 1
n, lb, st, ce = cv2.connectedComponentsWithStats(own.astype(np.uint8))      # the small loose islands between the legs
for k in range(1, n):
    if st[k][4] < S * S * 0.012 and .22 < ce[k][0] / S < .48 and .60 < ce[k][1] / S < .84: plain[lb == k] = 1

def load(path, size=S): return cv2.resize(read(path)[..., :3], (size, size), interpolation=cv2.INTER_AREA)
def pic(name):
    d = f'{SYS}/{name}'; return os.path.join(d, [f for f in os.listdir(d) if f.endswith('.png')][0])
arms = own & (np.abs(x) > 0.25) & (y > 0.2) & (np.abs(x) < 0.42); face = head & (z > skull[2] + 0.03) & (y < skull[1] + 0.01) & (y > skull[1] - 0.09)
def ratio(img):
    """skin over its own average tone, in linear light"""
    l = lin(img); t = np.median(np.concatenate([l[arms], l[face]]), 0); return l / t, t
qy, qz = y - skull[1], z - skull[2]; th = np.abs(np.arctan2(x, qz)); up = sstep(-0.022, 0.0, qy - (0.026 - 0.062 * sstep(0.75, 1.3, th) - 0.05 * sstep(1.8, 2.6, th)))

# stubble masks, measured on skins that have it
r, _ = ratio(load(pic('young_caucasian_male'))); L = lum(r); smooth = blur(L, 14)
scalp = np.clip((1.0 - L) / 0.72, 0, 1) * head * up; scalp *= 1 - sstep(0.066, 0.074, np.abs(x)) * (qy < 0.02) * (np.abs(qz) < 0.05)
jp = f'{packs}/skins02_cc0/skins/jartur69_middleage_slavic_male_with_genitals_and_beard'; r2, _ = ratio(load(os.path.join(jp, [f for f in os.listdir(jp) if f.endswith('.png')][0])))
low = head & (qy < -0.045) & (z > skull[2] - 0.01); L2 = lum(r2); ref = np.percentile(L2[face & (np.abs(x) < 0.05) & (qy > -0.05)], 60); beard = np.clip((ref - L2) / 0.42, 0, 1) * low
mouth = None
fr = load(f'{packs}/skins02_cc0/skins/toigo_light_skin_male_freckles/young_lightskinned_male_diffuse_Freckles.png').astype(np.float32); bs = load(pic('young_caucasian_male')).astype(np.float32)
d = blur(np.clip(lum(bs) - lum(fr) - 4, 0, 60).astype(np.float32), 0.7) / 16
where = np.maximum(sstep(0.075, 0.03, np.sqrt((np.abs(x) * 0.8) ** 2 + (y - (skull[1] - 0.05)) ** 2)) * head * (z > skull[2] + 0.04), np.maximum(own * (np.abs(x) > 0.16) * (y > 0.05) * 0.8, own * (y > 0.42) * ~head * 0.7)); where = np.maximum(where, 0.35 * own)
freck = np.clip(d * where, 0, 1)
# lips: redder than the skin round the mouth
rf, _ = ratio(load(pic('young_caucasian_female'))); red = rf[..., 2] / np.maximum(rf[..., 1], 1e-3); ey = skull[1] - 0.025; mz = own & (np.abs(x) < 0.036) & (y < ey - 0.045) & (y > ey - 0.095) & (z > skull[2] + 0.07)
lips = sstep(1.30, 1.75, blur(red.astype(np.float32), 1.0)) * mz; lips = blur(lips.astype(np.float32), 1.0)
beard *= 1 - sstep(0.2, 0.6, lips)
mask = np.dstack([freck, beard, scalp]); save(f'{out}/skin-mask.webp', (np.clip(mask, 0, 1) * 255).astype(np.uint8), 72)
cy0, cy1 = np.nonzero(mz)[0].min(), np.nonzero(mz)[0].max(); save(f'{out}/skin-lips.webp', (np.dstack([lips] * 3) * 255).astype(np.uint8), 60)

KS = dict(light=0.45, dark=0.2)                                       # ratio 1 is stored as this much light, leaving room for highlights (dark skin has pale palms)
kb = 0
for sex, sx in (('f', 'female'), ('m', 'male')):
    for tone, tn in (('light', 'caucasian'), ('dark', 'african')):
        for i, ag in enumerate(('young', 'middleage', 'old')):
            K = KS[tone]; big = read(pic(f'{ag}_{tn}_{sx}'))[..., :3]; B = big.shape[0]; l = lin(big); r1, t = ratio(cv2.resize(big, (S, S), interpolation=cv2.INTER_AREA)); r = l / t; up2 = lambda a: cv2.resize(a.astype(np.float32), (B, B), interpolation=cv2.INTER_LINEAR)
            # clean skin under the stubble: the tone of the bare forehead, with the fine grain kept
            brow = head & (np.abs(x) < 0.035) & (qy > 0.0) & (qy < 0.02) & (z > skull[2] + 0.05); bare = np.median(r1[brow], 0)
            Lr = lum(r1); ear = sstep(0.070, 0.075, np.abs(x)) * (qy < 0.004) * (np.abs(qz) < 0.045); dark = sstep(0.96, 0.8, nblur(lum(r1) * own, 5)) * sstep(0.85, 1.05, th) * (z < skull[2] + 0.055) * head; hairy = up2(np.clip(nblur(head * np.maximum(up, dark * 1.3).clip(0, 1) * (1 - ear), 4), 0, 1))[..., None]
            grain = lum(r)[..., None] / np.maximum(blur(lum(r).astype(np.float32), 3), 1e-3)[..., None]; r = r * (1 - hairy) + (bare * (0.92 + 0.08 * np.clip(grain, 0.6, 1.4))) * hairy
            # photographed limbs drift in colour (red shins, yellow backs): even out the broad colour, keep every fine detail; faces only a little
            rs = cv2.resize(r.astype(np.float32), (S, S), interpolation=cv2.INTER_AREA); lo = np.dstack([nblur(rs[..., c] * own, 22) for c in range(3)]); ll = np.maximum(lum(lo), 0.05); w = own * (1 - 0.6 * blur((head * (z > skull[2])).astype(np.float32), 6))
            even = np.power(np.clip(lo / ll[..., None], 0.4, 2.5), -0.7 * w[..., None]) * np.power(np.clip(ll, 0.5, 2), -0.35 * w)[..., None]; r = r * np.dstack([up2(np.where(own, even[..., c], 1)) for c in range(3)])
            p = up2(plain)[..., None]; body = np.median(r1[own & ~head & (y > hips[1] + 0.05) & (np.abs(x) < 0.12)], 0); r = r * (1 - p) + body * p
            im = np.clip(srgb(np.clip(r * K, 0, 1)) * 255, 0, 255).astype(np.uint8); on = cv2.resize(own.astype(np.uint8), (B, B), interpolation=cv2.INTER_NEAREST) > 0; on = cv2.dilate(on.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
            core = cv2.erode(cv2.resize(own.astype(np.uint8), (B, B), interpolation=cv2.INTER_NEAREST), np.ones((5, 5), np.uint8)) > 0; im = bleed(im, core, 14); im[~on] = np.clip(srgb(np.array([K] * 3)) * 255, 0, 255).astype(np.uint8); f = f'{out}/skin-{sex}{tone}{i + 1}.webp'; save(f, im, 72); kb += os.path.getsize(f) / 1024
            print(os.path.basename(f), 'tone #%02x%02x%02x' % tuple(int(v) for v in (srgb(t)[::-1] * 255)), os.path.getsize(f) // 1024, 'KB')
n = cv2.resize(read(f'{packs}/skins02_cc0/skins/mindfront_skin_male_african_middleage/skin_male_african_middleage_NRM.png')[..., :3], (S, S), interpolation=cv2.INTER_AREA).astype(np.float32)
pl = plain[..., None]; n = n * (1 - pl) + np.array([255., 128., 128.]) * pl; n[~own] = (255, 128, 128); save(f'{out}/skin-n.webp', np.clip(n, 0, 255).astype(np.uint8), 78)
e = read(f'{packs}/makehuman_system_assets_cc0/eyes/materials/grey_eye.png'); e = cv2.resize(e, (512, 512), interpolation=cv2.INTER_AREA); save(f'{out}/eye.webp', e, 82, 90)
print('skins', round(kb), 'KB; mask', os.path.getsize(f'{out}/skin-mask.webp') // 1024, 'lips', os.path.getsize(f'{out}/skin-lips.webp') // 1024, 'relief', os.path.getsize(f'{out}/skin-n.webp') // 1024, 'eye', os.path.getsize(f'{out}/eye.webp') // 1024)
