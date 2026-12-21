"""Foundry, part 2: tiling ground. Fallen leaves, one by one, from scanned dead leaves over scanned soil, with height and normals.
usage: floor.py <scans> <out>   writes <key>-<size>-c.webp (colour), <key>-<size>-n.webp (R normal x, G normal y, B height)"""
import sys, os, random, math, importlib.util
import cv2, numpy as np
SCAN, OUT = sys.argv[1], sys.argv[2]
sp = importlib.util.spec_from_file_location('sprays', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sprays.py')); S = importlib.util.module_from_spec(sp); sp.loader.exec_module(S)
def T(n, k, s=1024): im = cv2.imread(f'{SCAN}/t/{n}_{k}.img', cv2.IMREAD_COLOR if k != 'Displacement' else 0); return cv2.resize(im, (s, s), interpolation=cv2.INTER_AREA)
def nrm(h, k): dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; l = np.sqrt(dx * dx + dy * dy + 1); return np.dstack([-dx / l, dy / l, 1 / l])
def write(key, c, n, h, sizes=(1024, 512)):
    h = (h - np.percentile(h, 1)) / (np.percentile(h, 99) - np.percentile(h, 1) + 1e-6); pk = np.dstack([h.clip(0, 1) * 255, n[..., 1] * 127.5 + 127.5, n[..., 0] * 127.5 + 127.5]).clip(0, 255).astype(np.uint8); c = c.clip(0, 255).astype(np.uint8)
    for s in sizes: cv2.imwrite(f'{OUT}/{key}-{s}-c.webp', cv2.resize(c, (s, s), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 82]); cv2.imwrite(f'{OUT}/{key}-{s}-n.webp', cv2.resize(pk, (s, s), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 86])
    cv2.imwrite(f'{OUT}/_prev_{key}.jpg', cv2.resize(np.tile(c, (2, 2, 1)), (768, 768), interpolation=cv2.INTER_AREA)); print(key)
def scan(key, name, gain=(1, 1, 1), sat=1.0, roll=0):
    c = T(name, 'Diffuse').astype(np.float32); g = c.mean(2, keepdims=True); c = (g + (c - g) * sat) * np.array(gain[::-1], np.float32); ao = T(name, 'arm')[..., 2:3].astype(np.float32) / 255 if os.path.exists(f'{SCAN}/t/{name}_arm.img') else 1
    n = T(name, 'nor_gl')[..., ::-1].astype(np.float32) / 127.5 - 1; write(key, c * (0.45 + 0.55 * ao), n, T(name, 'Displacement').astype(np.float32))
def litter(key, sets, n, size, seed, soil='stony_dirt_path', gain=1.0, twigs=26):
    """n leaves of the given kinds, `size` px long, stacked with contact shadows; wraps at the edges"""
    r = random.Random(seed); W = 1024; sh = S.Sheet(W); c = T(soil, 'Diffuse').astype(np.float32); sh.c = c * 0.62; sh.n = (T(soil, 'nor_gl')[..., ::-1].astype(np.float32) / 127.5 - 1) * np.array([1, -1, 1], np.float32); H = T(soil, 'Displacement').astype(np.float32) / 255 * 0.35
    L = [l for s, b, w in sets for _ in range(w) for l in S.leaves(s, b, minarea=0.002)]; br = [(x, y) for x in (0, W, -W) for y in (0, W, -W)]
    for i in range(n):
        z = i / n; x, y, a = r.random() * W, r.random() * W, r.random() * 6.283; ln = size * r.uniform(0.65, 1.2); lf = r.choice(L); k = (0.42 + 0.55 * z) * r.uniform(0.75, 1.15) * gain; w = r.uniform(-0.1, 0.1); g = (k * (1 + w), k, k * (1 - w)); q, tl, wd = r.uniform(0.7, 1), (r.uniform(-.5, .5), r.uniform(-.5, .5)), r.uniform(0.75, 1.05); reach = ln * 1.15
        for ox, oy in br:
            if -reach < x + ox < W + reach and -reach < y + oy < W + reach: sh.a[:] = 0 if i % 1 else sh.a; sh.stamp(lf, x + ox, y + oy, a, ln, g, squash=q, tilt=tl, shadow=0.55, wid=wd)
        cv2.circle(H, (int(x + math.sin(a) * ln / 2) % W, int(y - math.cos(a) * ln / 2) % W), int(ln * 0.28), 0.35 + 0.6 * z, -1, cv2.LINE_AA)
    for i in range(twigs):
        x, y, a = r.random() * W, r.random() * W, r.random() * 6.283; p = S.curve((x, y), a, r.uniform(60, 260), r.uniform(-0.6, 0.6)); w = r.uniform(2, 5)
        for ox, oy in br:
            if any(-20 < u + ox < W + 20 and -20 < v + oy < W + 20 for u, v in p): b = np.zeros((W, W), np.uint8); q = [(u + ox, v + oy) for u, v in p]; cv2.polylines(b, [np.array([(u + 4, v + 6) for u, v in q], np.int32)], False, 255, int(w * 1.8), cv2.LINE_AA); sh.c *= 1 - 0.45 * (cv2.GaussianBlur(b, (0, 0), 3) / 255.)[..., None].astype(np.float32); sh.twig(q, w, w * 0.5, (96, 80, 64))
    l = np.linalg.norm(sh.n, axis=2, keepdims=True); N = sh.n / np.maximum(l, 1e-3); N = np.dstack([N[..., 0], -N[..., 1], N[..., 2]]); write(key, sh.c, N, cv2.GaussianBlur(H, (0, 0), 3))
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    litter('floor', [('LeafSet012', 'right', 3), ('LeafSet011', 'down', 2), ('LeafSet030', 'right', 2)], 620, 92, 3, gain=0.72)                                             # southern oak and beech woods
    litter('floor2', [('LeafSet028', 'left', 1), ('LeafSet021', 'down', 1), ('LeafSet011', 'down', 3), ('LeafSet030', 'right', 1)], 420, 84, 9, soil='forest_leaves_04', gain=0.62)   # maples and needles further north
    scan('tread', 'stony_dirt_path', (1.05, 1.0, 0.92)); scan('tread2', 'forest_ground_04', (0.98, 0.95, 0.9)); scan('mosst', 'forest_leaves_02', (0.72, 0.8, 0.6), 0.95); scan('bed', 'rock_face_04', (1.25, 1.3, 1.35), 0.6)
