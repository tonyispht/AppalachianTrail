# Garment, hair and skin pictures: photo textures boiled down to small web images that the game can recolour.
import os
import numpy as np, cv2
from PIL import Image
from mhlib import read_mat, find_ci

def read(p):
    a = cv2.imread(p, cv2.IMREAD_UNCHANGED)
    if a is None: raise RuntimeError('cannot read ' + p)
    if a.dtype != np.uint8: a = (a / 257).astype(np.uint8)
    if a.ndim == 2: a = np.dstack([a] * 3)
    return a
def rgba(a): return a if a.shape[2] == 4 else np.dstack([a, np.full(a.shape[:2], 255, np.uint8)])
def fit(a, size): return a if max(a.shape[:2]) <= size and a.shape[0] == a.shape[1] else cv2.resize(a, (size, size), interpolation=cv2.INTER_AREA)
def bleed(rgb, on, rounds=24):
    """spread colour into the unused parts, so edges and small mip levels never pick up black"""
    rgb = rgb.astype(np.float32); w = on.astype(np.float32); out = rgb * w[..., None]; k = np.ones((3, 3), np.float32)
    for _ in range(rounds):
        s = cv2.filter2D(out, -1, k, borderType=cv2.BORDER_REPLICATE); n = cv2.filter2D(w, -1, k, borderType=cv2.BORDER_REPLICATE); g = (w == 0) & (n > 0)
        out[g] = s[g] / n[g][:, None]; w[g] = 1
    m = out[w > 0].mean(0) if (w > 0).any() else np.zeros(3); out[w == 0] = m
    return np.clip(out, 0, 255).astype(np.uint8)
def save(p, img, q=80, aq=45):
    im = Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGRA2RGBA if img.shape[2] == 4 else cv2.COLOR_BGR2RGB)); im.save(p, 'WEBP', quality=q, alpha_quality=aq, method=6); return os.path.basename(p)
def lum(a): return a[..., 0] * 0.0722 + a[..., 1] * 0.7152 + a[..., 2] * 0.2126
def lin(x): x = np.asarray(x, np.float32) / 255; return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
def used(uv, tri, size):
    """which texels a mesh really uses"""
    m = np.zeros((size, size), np.uint8); q = (np.stack([uv[:, 0], 1 - uv[:, 1]], 1) * size)
    for t in tri:
        a = q[t]; off = np.floor(a.mean(0) / size) * size; cv2.fillConvexPoly(m, np.round(a - off).astype(np.int32), 255)
    return cv2.dilate(m, np.ones((3, 3), np.uint8)) > 0

def hair(it, a, mat, out, lay):
    """strands as light and dark only (the game adds the colour), with their see-through edges"""
    p = find_ci(a['dir'], it.get('tex') or mat.get('diffuseTexture', '')); im = rgba(read(p)); size = min(it.get('size', 1024), im.shape[0])
    f = im.astype(np.float32); L, A = lum(f), f[..., 3]
    on = (A > 90) & cv2.resize(used(lay['uv'], lay['tri'], 512).astype(np.uint8), (im.shape[1], im.shape[0]), interpolation=cv2.INTER_NEAREST).astype(bool)
    lo, mid, hi = np.percentile(L[on], [3, 50, 97]); sd = max(7.0, (hi - lo) / 2); L = 128 + (L - mid) * (74 * it.get('contrast', 1.0) / sd)     # same middle grey and spread for every style
    im = fit(np.dstack([np.clip(L, 14, 250)] * 3 + [A]).astype(np.uint8), size); im[..., :3] = bleed(im[..., :3], im[..., 3] > 40)
    return {'m': save(f'{out}/{it["id"]}.webp', im, it.get('q', 70))}, {}

def normal_from_bump(b, strength=2.2):
    h = lum(b.astype(np.float32)) / 255; h = cv2.GaussianBlur(h, (0, 0), 1.0); dx = cv2.Sobel(h, cv2.CV_32F, 1, 0) * strength; dy = cv2.Sobel(h, cv2.CV_32F, 0, 1) * strength
    n = np.dstack([np.ones_like(h), dy, -dx]); n /= np.linalg.norm(n, axis=2, keepdims=True); return np.clip(n * 127.5 + 127.5, 0, 255).astype(np.uint8)      # BGR = z, y, x

def cloth(it, a, mat, out, lay):
    """c = colour (or light and dark), n = relief; returns the files and the average brightness the game tints against"""
    t, e, look, size = {}, {}, it.get('look', 'photo'), it.get('size', 1024); p = find_ci(a['dir'], mat.get('diffuseTexture', ''))
    if look == 'flat': return t, e
    if p and look != 'plain':
        im = rgba(read(p)); sz = min(size, im.shape[0]); im = fit(im, sz); on = used(lay['uv'], lay['tri'], sz); f = im[..., :3].astype(np.float32)
        if look == 'cloth':
            z = used(lay['uv'], lay['tri'][lay['tz'] == 0], sz); L = lum(f); lo, mid, hi = np.percentile(L[z], [4, 50, 96]); g = min(3.2, 150 / max(mid, 8)); g = min(g, 90 / max(1, (hi - lo) / 2))
            keep = used(lay['uv'], lay['tri'][lay['tz'] == 2], sz) if (lay['tz'] == 2).any() else np.zeros_like(z)
            G = np.clip(150 + (L - mid) * g, 20, 250); f = np.where(keep[..., None], f, G[..., None])
        f = bleed(f, on); t['c'] = save(f'{out}/{it["id"]}-c.webp', f, it.get('q', 78 if look == 'photo' else 72))
        z0 = used(lay['uv'], lay['tri'][lay['tz'] == 0], sz); e['lm'] = round(float(np.median(lum(lin(f[z0])))), 4)
        if look == 'photo': e['photo'] = 1; m = np.median(f[z0], 0); e['tone'] = '#%02x%02x%02x' % (int(m[2]), int(m[1]), int(m[0]))
    n = find_ci(a['dir'], mat.get('normalmapTexture', '')); b = find_ci(a['dir'], mat.get('bumpTexture', ''))
    if (n or b) and it['slot'] != 'glasses':
        N = read(n)[..., :3] if n else normal_from_bump(fit(read(b)[..., :3], 1024)); N = fit(N, min(size, N.shape[0])); on = used(lay['uv'], lay['tri'], N.shape[0])
        N = N.copy(); N[~on] = (255, 128, 128); t['n'] = save(f'{out}/{it["id"]}-n.webp', N, 72)
    r, m = (find_ci(a['dir'], mat.get(k, '')) for k in ('roughnessmapTexture', 'metallicmapTexture'))
    if it.get('o', {}).get('orm') and r:                              # how shiny and how metallic: green and blue
        q = lum(fit(read(r)[..., :3], 512).astype(np.float32)); w = lum(fit(read(m)[..., :3], 512).astype(np.float32)) if m else q * 0; t['o'] = save(f'{out}/{it["id"]}-o.webp', np.dstack([w, q, q * 0]).clip(0, 255).astype(np.uint8), 72)
    return t, e

def cards(it, a, mat, out, lay):
    """brows and lashes: only their see-through shape matters; cropped to what the mesh uses"""
    im = rgba(read(find_ci(a['dir'], mat['diffuseTexture']))); h, w = im.shape[:2]; u, v = lay['uv'][:, 0], lay['uv'][:, 1]
    x0, x1, y0, y1 = [int(round(x)) for x in (np.floor(u.min() * w), np.ceil(u.max() * w), np.floor((1 - v.max()) * h), np.ceil((1 - v.min()) * h))]
    x0, y0, x1, y1 = max(0, x0), max(0, y0), min(w, x1), min(h, y1); c = im[y0:y1, x0:x1]
    lay['uv'][:, 0] = (u * w - x0) / (x1 - x0); lay['uv'][:, 1] = 1 - ((1 - v) * h - y0) / (y1 - y0)
    W, H = 256, max(64, int(round(256 * (y1 - y0) / (x1 - x0) / 32)) * 32); c = cv2.resize(c, (W, min(256, H)), interpolation=cv2.INTER_AREA)
    c[..., :3] = 255; return {'m': save(f'{out}/{it["id"]}.webp', c, 60)}, {}

def make(it, a, c, out, lay):
    mat = read_mat(find_ci(a['dir'], c['material']))
    if it['slot'] in ('hair', 'beard'): return hair(it, a, mat, out, lay)
    if it['slot'] in ('brows', 'lashes') and it.get('look') != 'flat': return cards(it, a, mat, out, lay)
    return cloth(it, a, mat, out, lay)
