"""Foundry, part 4: textures for the scanned meshes. Rocks and dead wood share 2x2 atlases (colour already multiplied by the scan's own ambient occlusion)."""
import sys, os, cv2, numpy as np
SRC, OUT = sys.argv[1], sys.argv[2]
rd = lambda p, f=cv2.IMREAD_COLOR: cv2.imread(f'{SRC}/m/{p}', f)
fit = lambda im, s=512: cv2.resize(im, (s, s), interpolation=cv2.INTER_AREA)
def out(k, c, n, sizes=(1024, 512)):
    for s in sizes: cv2.imwrite(f'{OUT}/{k}-{s}-c.webp', fit(c, s), [cv2.IMWRITE_WEBP_QUALITY, 84]); cv2.imwrite(f'{OUT}/{k}-{s}-n.webp', fit(n, s), [cv2.IMWRITE_WEBP_QUALITY, 86])
def grade(c, gain, sat): c = c.astype(np.float32); g = c.mean(2, keepdims=True); return ((g + (c - g) * sat) * np.array(gain[::-1], np.float32)).clip(0, 255).astype(np.uint8)
def rocks(k, model, tiles, gain, sat):
    d, n = rd(f'{model}/{model}_diff_2k.jpg'), rd(f'{model}/{model}_nor_gl_2k.jpg'); q = d.shape[0] / 3; cut = lambda im, u, v: fit(im[int(v * q):int((v + 1) * q), int(u * q):int((u + 1) * q)])
    grid = lambda im: np.vstack([np.hstack([cut(im, *tiles[0]), cut(im, *tiles[1])]), np.hstack([cut(im, *tiles[2]), cut(im, *tiles[3])])]); out(k, grade(grid(d), gain, sat), grid(n))
rocks('srock', 'rock_moss_set_02', [(0, 0), (1, 1), (2, 1), (0, 2)], (1.12, 1.12, 1.12), 0.8); rocks('smoss', 'rock_moss_set_01', [(0, 1), (1, 0), (2, 0), (1, 1)], (0.95, 1.05, 1.0), 0.72)
W = ['dead_tree_trunk_02', 'dead_tree_trunk', 'tree_stump_01', 'dry_branches_medium_01']
def wood(im): a = fit(rd(f'{im}/textures/{im}_arm_1k.jpg'))[..., 2:3] / 255.; return grade((fit(rd(f'{im}/textures/{im}_diff_1k.jpg')) * (0.4 + 0.6 * a)), (0.9, 0.93, 0.95), 0.72)
sq = lambda f: np.vstack([np.hstack([f(W[0]), f(W[1])]), np.hstack([f(W[2]), f(W[3])])]); out('swood', sq(wood), sq(lambda im: fit(rd(f'{im}/textures/{im}_nor_gl_1k.jpg'))))
def plant(k, model, gain, sat):
    c = rd(f'{model}/textures/{model}_diff_1k.jpg'); a = rd(f'{model}/alpha.png', cv2.IMREAD_UNCHANGED); a = a if a.ndim == 2 else a[..., 0]; a = (a / 257).astype(np.uint8) if a.dtype == np.uint16 else a; n = rd(f'{model}/textures/{model}_nor_gl_1k.jpg')
    h = c.shape[0]; a = cv2.resize(a, (h, h)); w = (a > 128).astype(np.float32); f = c * w[..., None]; fill = c.astype(np.float32).copy(); fw = w.copy()
    for s in (2, 6, 16, 50): b, bw = cv2.GaussianBlur(f, (0, 0), s), cv2.GaussianBlur(w, (0, 0), s); m = (fw < .02) & (bw > .004); fill[m] = b[m] / bw[m][:, None]; fw[m] = 1
    out(k, grade(fill, gain, sat), np.dstack([n[..., 1], a, n[..., 2]]))          # R normal x, G alpha, B normal y
plant('sfern', 'fern_02', (0.98, 1.0, 0.72), 0.95); plant('sevfern', 'fern_02', (0.52, 0.68, 0.62), 0.85); plant('sweed', 'weed_plant_02', (0.8, 0.88, 0.8), 0.9); plant('snettle', 'nettle_plant', (0.85, 0.95, 0.8), 0.95)
