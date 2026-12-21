"""Foundry, part 1: grows leaf sprays, flowers, needles and grass tufts out of scanned single leaves (ambientCG LeafSets, CC0).
usage: sprays.py <scans dir> <out dir> [names...]
Every species becomes a 2x2 atlas of different sprays, each growing from the bottom centre of its cell:
  <name>-c  colour (bled past the edges), <name>-n  R = normal x, G = alpha, B = normal y  (alpha in green = three.js alphaMap)"""
import sys, os, math, random
import cv2, numpy as np
SCAN, OUT = sys.argv[1], sys.argv[2]
CELL = 512
os.makedirs(OUT, exist_ok=True)

# ---------- single leaves cut out of a scan sheet, turned so the stem is at the bottom ----------
_cache = {}
def leaves(name, base='down', keep=None, minarea=0.004):
    k = (name, base, str(keep))
    if k in _cache: return _cache[k]
    p = f'{SCAN}/a/{name}/{name}_1K-JPG'
    c = cv2.imread(p + '_Color.jpg'); a = cv2.imread(p + '_Opacity.jpg', 0); n = cv2.imread(p + '_NormalGL.jpg')
    num, lab, st, _ = cv2.connectedComponentsWithStats((a > 110).astype(np.uint8), connectivity=8)
    out = []
    for i in sorted(range(1, num), key=lambda i: (st[i][1] // 150, st[i][0])):
        x, y, w, h, ar = st[i]
        if ar < minarea * a.size: continue
        m = np.where(cv2.dilate((lab[y:y+h, x:x+w] == i).astype(np.uint8), np.ones((3, 3))), a[y:y+h, x:x+w], 0).astype(np.uint8)
        N = n[y:y+h, x:x+w, ::-1].astype(np.float32) / 127.5 - 1          # x,y,z  (y up)
        C = c[y:y+h, x:x+w]
        for _ in range({'down': 0, 'right': 1, 'up': 2, 'left': 3}[base]):    # rotate clockwise until the stem points down
            C = cv2.rotate(C, cv2.ROTATE_90_CLOCKWISE); m = cv2.rotate(m, cv2.ROTATE_90_CLOCKWISE); N = cv2.rotate(N, cv2.ROTATE_90_CLOCKWISE)
            N = np.dstack([N[..., 1], -N[..., 0], N[..., 2]])
        inner = cv2.inpaint(C, (m < 200).astype(np.uint8), 3, cv2.INPAINT_TELEA) if max(C.shape) < 500 else C
        # where the stem meets the twig: middle of the lowest solid pixels
        ys, xs = np.nonzero(m > 128); low = xs[ys > ys.max() - max(2, len(m) * 0.03)]
        out.append(dict(c=inner, a=m, n=N, bx=float(low.mean()), by=float(ys.max())))
    if keep is not None: out = [out[i] for i in keep if i < len(out)]
    _cache[k] = out
    return out

class Sheet:
    def __init__(s, size=CELL):
        s.S = size; s.c = np.zeros((size, size, 3), np.float32); s.a = np.zeros((size, size), np.float32); s.n = np.zeros((size, size, 3), np.float32); s.n[..., 2] = 1
    def stamp(s, L, x, y, ang, length, gain=(1, 1, 1), squash=1.0, tilt=(0, 0), shadow=0.45, wid=1.0):
        """leaf L with its stem at (x,y) pointing along ang (0 = up, clockwise), `length` px long; squash<1 foreshortens it, tilt leans its normal"""
        k = length / L['a'].shape[0]; ca, sa = math.cos(ang), math.sin(ang)
        A = np.array([[ca * k * wid, -sa * k * squash], [sa * k * wid, ca * k * squash]])
        t = np.array([x, y]) - A @ np.array([L['bx'], L['by']]); M = np.hstack([A, t[:, None]]).astype(np.float32)
        h, w = L['a'].shape; q = (A @ np.array([[0, w, w, 0], [0, 0, h, h]])).T + t
        x0, y0 = np.floor(q.min(0)).astype(int) - 8; x1, y1 = np.ceil(q.max(0)).astype(int) + 9
        X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(s.S, x1), min(s.S, y1)
        if X1 - X0 < 2 or Y1 - Y0 < 2: return
        M2 = M.copy(); M2[:, 2] -= (X0, Y0); sz = (X1 - X0, Y1 - Y0)
        fl = cv2.INTER_AREA if k < 0.5 else cv2.INTER_LINEAR
        src_c, src_a, src_n = L['c'], L['a'], L['n']
        if k < 0.6:                                                    # shrink first so nothing aliases
            f = max(k * 1.4, 0.04); src_c, src_a, src_n = [cv2.resize(v, None, fx=f, fy=f, interpolation=cv2.INTER_AREA) for v in (src_c, src_a, src_n)]
            M2 = M2 @ np.array([[w / src_a.shape[1], 0, 0], [0, h / src_a.shape[0], 0], [0, 0, 1]], np.float32)
        C = cv2.warpAffine(src_c, M2, sz, flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(np.float32) * np.array(gain[::-1], np.float32)
        a = cv2.warpAffine(src_a, M2, sz, flags=cv2.INTER_LINEAR).astype(np.float32) / 255
        N = cv2.warpAffine(src_n.astype(np.float32), M2, sz, flags=cv2.INTER_LINEAR)
        nx, ny = N[..., 0] * 1.5, -N[..., 1] * 1.5                             # to image space (y down), turned with the leaf
        N = np.dstack([nx * ca - ny * sa + tilt[0], nx * sa + ny * ca + tilt[1], np.maximum(N[..., 2], 0.3)])
        R = (slice(Y0, Y1), slice(X0, X1))
        if shadow:                                                     # soft contact shadow on what lies beneath
            sh = cv2.GaussianBlur(np.roll(a, (5, 3), (0, 1)), (0, 0), 4.5)[..., None]; s.c[R] *= 1 - shadow * sh * (1 - a[..., None])
        A_ = a[..., None]; s.c[R] = s.c[R] * (1 - A_) + C * A_; s.n[R] = s.n[R] * (1 - A_) + N * A_; s.a[R] = np.maximum(s.a[R], a)
    def twig(s, pts, w0, w1, col=(74, 58, 42)):
        n = len(pts) - 1
        for i in range(n):
            p, q = pts[i], pts[i + 1]; w = w0 + (w1 - w0) * i / max(1, n)
            for off, cc in ((0, 0.75), (-0.22, 1.25)):
                m = np.zeros((s.S, s.S), np.uint8); d = np.array([-(q[1] - p[1]), q[0] - p[0]], float); d /= np.hypot(*d) + 1e-6
                P = [tuple(int(v * 16) for v in (np.array(z) + d * off * w)) for z in (p, q)]
                cv2.line(m, P[0], P[1], 255, max(1, int(round(w * (1 if off == 0 else 0.45)))), cv2.LINE_AA, 4)
                a = (m / 255.).astype(np.float32)[..., None]; s.c = s.c * (1 - a) + np.array(col[::-1], np.float32) * cc * a; s.a = np.maximum(s.a, a[..., 0]) if off == 0 else s.a
                s.n = s.n * (1 - a) + np.array([0, 0, 1], np.float32) * a

def curve(p0, ang, length, bend, n=9):
    pts = [p0]; x, y = p0
    for i in range(n):
        a = ang + bend * (i / n); x += math.sin(a) * length / n; y -= math.cos(a) * length / n; pts.append((x, y))
    return pts
def along(pts, t):
    f = t * (len(pts) - 1); i = min(int(f), len(pts) - 2); u = f - i; p, q = pts[i], pts[i + 1]
    return p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, math.atan2(q[0] - p[0], -(q[1] - p[1]))

def tone(g, r, v=0.16, warm=0.07):
    k = 1 + r.uniform(-v, v); w = r.uniform(-warm, warm); return (g[0] * k * (1 + w), g[1] * k, g[2] * k * (1 - w))

def broad(L, seed, leaf=95, side=5, per=5, gain=(0.62, 0.7, 0.6), two_ranked=False, spread=0.95, reach=0.92, petiole=0.0, wid=1.0, tipcluster=True, twigcol=(74, 58, 42)):
    """a leafy bough: main stem, alternating side shoots, leaves drawn back to front"""
    r = random.Random(seed); S = CELL; sh = Sheet()
    main = curve((S / 2, S - 2), r.uniform(-0.12, 0.12), S * reach * 0.82, r.uniform(-0.3, 0.3)); shoots = [(main, 0.0, 1.0)]
    for i in range(side):
        t = 0.07 + 0.77 * i / max(1, side - 1); x, y, a = along(main, t); q = 1 if i % 2 else -1
        shoots.append((curve((x, y), a + q * spread * r.uniform(0.8, 1.15), S * (0.52 - 0.27 * t) * r.uniform(0.9, 1.1), -q * r.uniform(0.2, 0.55)), t, 0.8))
    sh.twig(main, 6, 2.2, twigcol)
    for p, t, k in shoots[1:]: sh.twig(p, 3.4, 1.5, twigcol)
    J = []
    for p, t, k in shoots:
        n = per + (3 if p is main else 1)
        for j in range(n):
            u = (0.22 if p is main else 0.16) + 0.84 * j / (n - 1) if n > 1 else 1; u = min(u, 1.0); x, y, a = along(p, u); q = 1 if j % 2 else -1
            if j == n - 1: ang = a + r.uniform(-0.2, 0.2)
            else: ang = a + q * (r.uniform(0.85, 1.15) if two_ranked else r.uniform(0.55, 1.35))
            J.append((r.random() * 0.6 + u * 0.4, x, y, ang, leaf * k * r.uniform(0.72, 1.12) * (0.8 + 0.2 * math.sin(math.pi * u))))
            if tipcluster and u > 0.75:
                for _ in range(2): J.append((r.random() * 0.8, x, y, a + r.uniform(-1.5, 1.5), leaf * k * r.uniform(0.6, 0.95)))
    J.sort()
    for i, (z, x, y, ang, ln) in enumerate(J):
        g = tone(gain, r); dk = 0.62 + 0.38 * i / len(J); g = tuple(v * dk for v in g)
        if petiole:
            x2, y2 = x + math.sin(ang) * ln * petiole, y - math.cos(ang) * ln * petiole; sh.twig([(x, y), (x2, y2)], 1.6, 1.4, (120, 110, 60)); x, y = x2, y2
        sh.stamp(r.choice(L), x, y, ang, ln, g, squash=r.uniform(0.72, 1.0), tilt=(r.uniform(-0.45, 0.45), r.uniform(-0.45, 0.45)), wid=wid * r.uniform(0.8, 1.0))
    return sh

def whorls(L, seed, leaf=150, tips=5, per=8, gain=(0.42, 0.55, 0.5), flowers=None, wid=1.0):
    r = random.Random(seed); S = CELL; sh = Sheet(); main = curve((S / 2, S - 2), r.uniform(-0.1, 0.1), S * 0.62, r.uniform(-0.3, 0.3)); tipsP = [(along(main, 1.0), 1)]
    sh.twig(main, 7, 3.5)
    for i in range(tips - 1):
        t = 0.1 + 0.7 * i / max(1, tips - 2); x, y, a = along(main, t); q = 1 if i % 2 else -1
        p = curve((x, y), a + q * r.uniform(0.7, 1.05), S * r.uniform(0.24, 0.36), -q * 0.35); sh.twig(p, 4, 2.4); tipsP.append((along(p, 1.0), r.uniform(0.78, 1)))
    r.shuffle(tipsP)
    for (x, y, a), k in tipsP:
        n = per + r.randint(-1, 2); order = list(range(n)); r.shuffle(order)
        for j in order:
            ang = a + (j / n - 0.5) * 5.4 + r.uniform(-0.2, 0.2); fs = 0.62 + 0.38 * abs(math.sin(ang - a))
            sh.stamp(r.choice(L), x, y, ang, leaf * k * r.uniform(0.75, 1.08), tuple(v * r.uniform(0.7, 1.1) for v in tone(gain, r, 0.08)), squash=fs, tilt=(math.sin(ang) * 0.5, -math.cos(ang) * 0.5), wid=wid)
        if flowers and r.random() < 0.5: bloom(sh, x, y, flowers, r, k)
    return sh
def bloom(sh, x, y, F, r, k):
    """a truss of five-lobed flowers"""
    col, col2, size, n, spread = F
    for i in range(n):
        d = math.sqrt(r.random()) * spread * k; t = r.random() * 6.283; fx, fy = x + math.cos(t) * d, y - 8 + math.sin(t) * d * 0.85; s = size * r.uniform(0.8, 1.15) * k; rot = r.random() * 6
        R = int(s * 1.6) + 2; g = np.zeros((2 * R * 4, 2 * R * 4, 4), np.float32); yy, xx = np.mgrid[-R:R:0.25, -R:R:0.25]; rad = np.hypot(xx, yy); th = np.arctan2(yy, xx) + rot
        edge = s * (0.72 + 0.34 * np.abs(np.cos(th * 2.5)) ** 0.7); a = np.clip((edge - rad) * 1.6, 0, 1); shade = 0.55 + 0.5 * np.clip(rad / s, 0, 1) - 0.13 * (np.abs(np.cos(th * 2.5)) > 0.985)
        c = (np.array(col[::-1], np.float32) * np.clip(rad / s * 1.3, 0, 1)[..., None] + np.array(col2[::-1], np.float32) * (1 - np.clip(rad / s * 1.3, 0, 1))[..., None]) * shade[..., None] * r.uniform(0.85, 1.05)
        c = cv2.resize(c.astype(np.float32), (2 * R, 2 * R), interpolation=cv2.INTER_AREA); a = cv2.resize(a.astype(np.float32), (2 * R, 2 * R), interpolation=cv2.INTER_AREA)
        X, Y = int(fx) - R, int(fy) - R
        if X < 0 or Y < 0 or X + 2 * R > sh.S or Y + 2 * R > sh.S: continue
        Q = (slice(Y, Y + 2 * R), slice(X, X + 2 * R)); A = a[..., None]; b = cv2.GaussianBlur(a, (0, 0), 3)[..., None]
        sh.c[Q] *= 1 - 0.35 * b * (1 - A); sh.c[Q] = sh.c[Q] * (1 - A) + c * A; sh.a[Q] = np.maximum(sh.a[Q], a)
        nn = np.dstack([xx, yy, np.full_like(xx, s)])[::4, ::4]; sh.n[Q] = sh.n[Q] * (1 - A) + (nn / s).astype(np.float32) * A

def conifer(L, seed, gain=(0.42, 0.55, 0.42), n=9, droop=0.25, reach=0.94, fat=1.0):
    """a flat bough: side sprays shortening towards the tip, tips over bases"""
    r = random.Random(seed); S = CELL; sh = Sheet(); main = curve((S / 2, S - 2), 0, S * reach * 0.84, r.uniform(-0.12, 0.12), 12); sh.twig(main, 9, 3, (66, 48, 36)); J = []
    for i in range(n):
        t = 0.05 + 0.86 * i / (n - 1); x, y, a = along(main, t)
        for q in (-1, 1):
            ln = S * (0.5 - 0.3 * t) * r.uniform(0.85, 1.12); J.append((t + r.random() * 0.12, x, y, a + q * (1.02 - 0.3 * t) * r.uniform(0.88, 1.1), ln))
    J.append((2, *along(main, 0.74)[:2], along(main, 0.95)[2], S * 0.27)); J.sort()
    for i, (z, x, y, ang, ln) in enumerate(J):
        g = tone(gain, r, 0.12, 0.05); k = 0.7 + 0.42 * min(1, z); sh.stamp(r.choice(L), x, y, ang, ln, tuple(v * k for v in g), tilt=(math.sin(ang) * 0.3, -math.cos(ang) * 0.3), wid=fat * r.uniform(0.85, 1.1), shadow=0.5)
    return sh
def pine(seed, col=(58, 88, 48), ln=74):
    """long-needled boughs: brushes of fine needles at the shoot tips"""
    r = random.Random(seed); K = 3; S = CELL * K; im = np.zeros((S, S, 3), np.uint8); al = np.zeros((S, S), np.uint8); nm = np.full((S, S, 3), 127, np.uint8)
    main = curve((S / 2, S - 4), 0, S * 0.7, r.uniform(-0.2, 0.2), 12); shoots = [main]
    for i in range(9):
        t = 0.08 + 0.8 * i / 8; x, y, a = along(main, t); q = 1 if i % 2 else -1; shoots.append(curve((x, y), a + q * r.uniform(0.7, 1.05), S * (0.46 - 0.22 * t) * r.uniform(0.85, 1.1), -q * 0.5))
    for j, p in enumerate(shoots):
        for a, b in zip(p[:-1], p[1:]): P = [tuple(int(v) for v in z) for z in (a, b)]; cv2.line(im, *P, (38, 52, 70), 16 if j == 0 else 9, cv2.LINE_AA); cv2.line(al, *P, 255, 16 if j == 0 else 9, cv2.LINE_AA)
    N = []
    for p in shoots:
        for _ in range(330): u = 0.35 + 0.65 * r.random() ** 0.6; x, y, a = along(p, u); N.append((r.random(), x, y, a + r.uniform(-1.05, 1.05) * (1.25 - 0.5 * u), ln * K * r.uniform(0.65, 1.1)))
    N.sort()
    for z, x, y, a, l in N:
        k = 0.45 + 0.75 * z + r.uniform(-0.1, 0.1); c = tuple(int(min(255, v * k)) for v in col[::-1]); b = r.uniform(-0.25, 0.25); q = curve((x, y), a, l, b, 4); q = np.array(q, np.int32)
        cv2.polylines(im, [q], False, c, 5, cv2.LINE_AA); cv2.polylines(al, [q], False, 255, 5, cv2.LINE_AA); cv2.polylines(nm, [q], False, (127 + int(60 * math.cos(a)), 127, 127 + int(60 * math.sin(a))), 5)
    sh = Sheet(); f = lambda v: cv2.resize(v, (CELL, CELL), interpolation=cv2.INTER_AREA).astype(np.float32); sh.a = f(al) / 255; sh.c = f(im) / np.maximum(sh.a, 0.05)[..., None]; q = f(nm); sh.n = np.dstack([q[..., 2] / 127 - 1, q[..., 0] / 127 - 1, np.ones_like(sh.a)]); return sh

def tuft(B, seed, n=46, h=(0.5, 0.98), lean=0.6, gain=(0.5, 0.62, 0.45), wid=1.0, heads=None, nheads=0, hgain=(0.9, 0.85, 0.7), dead=0.12, base=0.17):
    """a clump of real grass blades fanning out of the soil"""
    r = random.Random(seed); S = CELL; sh = Sheet(); J = []
    for i in range(n): f = r.gauss(0, 0.5); f = max(-1, min(1, f)); J.append((r.random(), S / 2 + f * S * base + r.uniform(-8, 8), f * lean + r.uniform(-0.22, 0.22), S * r.uniform(*h) * (1 - 0.25 * abs(f)), 0))
    for i in range(nheads): f = r.uniform(-1, 1); J.append((0.3 + r.random() * 0.7, S / 2 + f * S * base, f * lean * 0.8, S * r.uniform(0.8, 0.99), 1))
    J.sort()
    for z, x, ang, ln, hd in J:
        k = 0.5 + 0.6 * z; g = tone(gain, r, 0.1, 0.1)
        if not hd and r.random() < dead: g = (gain[0] * 2.0, gain[1] * 1.35, gain[2] * 1.1)
        sh.stamp(r.choice(heads if hd else B), x, S + 3, ang, ln, tuple(v * (0.95 if hd else k) for v in (hgain if hd else g)), wid=(1.1 if hd else wid) * r.uniform(0.8, 1.25), tilt=(math.sin(ang) * 0.8 + r.uniform(-.3, .3), 0), shadow=0.25)
    sh.c *= np.linspace(1.0, 0.5, S)[:, None, None].astype(np.float32) ** np.clip(np.linspace(-0.6, 1, S), 0, 1)[:, None, None]     # darker down in the clump
    return sh

def save(name, cells, q=86):
    f = lambda k: np.vstack([np.hstack([getattr(cells[0], k), getattr(cells[1], k)]), np.hstack([getattr(cells[2], k), getattr(cells[3], k)])]); c, a, n = f('c'), f('a'), f('n')
    # bleed colour outwards so distant mip levels never pick up a dark or white fringe
    w = (a > 0.5).astype(np.float32); acc = c * w[..., None]; fill, fw = acc.copy(), w.copy()
    for s in (2, 5, 12, 30, 80): b = cv2.GaussianBlur(acc, (0, 0), s); bw = cv2.GaussianBlur(w, (0, 0), s); m = (fw < 0.02) & (bw > 0.004); fill[m] = b[m] / bw[m][:, None]; fw[m] = 1
    fill[fw < 0.02] = acc.sum((0, 1)) / w.sum(); col = np.where(a[..., None] > 0.5, c, fill)
    ln = np.linalg.norm(n, axis=2, keepdims=True); n = n / np.maximum(ln, 1e-4); nb = cv2.GaussianBlur(n, (0, 0), 0.8)
    nx, ny = np.where(a > 0.3, nb[..., 0], 0), np.where(a > 0.3, -nb[..., 1], 0)                       # y up again
    pk = np.dstack([ny * 127.5 + 127.5, a * 255, nx * 127.5 + 127.5]); outc, outn = [np.clip(v, 0, 255).astype(np.uint8) for v in (col, pk)]
    for size in (1024, 512):
        g = lambda v: v if size == 1024 else cv2.resize(v, (size, size), interpolation=cv2.INTER_AREA)
        cv2.imwrite(f'{OUT}/{name}-{size}-c.webp', g(outc), [cv2.IMWRITE_WEBP_QUALITY, q]); cv2.imwrite(f'{OUT}/{name}-{size}-n.webp', g(outn), [cv2.IMWRITE_WEBP_QUALITY, 88])
    prev = (col * a[..., None] + np.array([96, 88, 80]) * (1 - a[..., None])).clip(0, 255).astype(np.uint8); cv2.imwrite(f'{OUT}/_prev_{name}.jpg', cv2.resize(prev, (512, 512), interpolation=cv2.INTER_AREA))

R4 = range(4)
SPECIES = {
    'oak': lambda: [broad(leaves('LeafSet016', keep=[0, 1, 3, 4]), 11 + i, leaf=104, side=7, per=5, gain=(0.50, 0.60, 0.62)) for i in R4],
    'maple': lambda: [broad(leaves('LeafSet010'), 21 + i, leaf=128, side=7, per=4, gain=(0.62, 0.78, 1.1), petiole=0.0) for i in R4],
    'beech': lambda: [broad(leaves('LeafSet024', keep=[0, 1, 2, 3, 4, 5]), 31 + i, leaf=82, side=8, per=7, gain=(0.74, 0.86, 0.62), two_ranked=True, tipcluster=False, wid=0.86) for i in R4],
    'birch': lambda: [broad(leaves('LeafSet014'), 41 + i, leaf=80, side=8, per=6, gain=(0.52, 0.62, 0.60), twigcol=(92, 70, 60)) for i in R4],
    'rhodo': lambda: [whorls(leaves('LeafSet022', keep=[1, 2, 4, 5]), 51 + i, leaf=150, tips=8, per=9, gain=(0.62, 0.62, 0.62), wid=0.82) for i in R4],
    'laurel': lambda: [whorls(leaves('LeafSet003'), 61 + i, leaf=112, tips=9, per=8, gain=(0.85, 0.92, 0.8), wid=0.9, flowers=((238, 196, 206), (222, 120, 140), 10, 20, 34)) for i in R4],
    'pinklaurel': lambda: [whorls(leaves('LeafSet022', keep=[1, 2, 4, 5]), 71 + i, leaf=142, tips=7, per=9, gain=(0.62, 0.62, 0.62), wid=0.82, flowers=((226, 128, 186), (190, 70, 140), 14, 16, 38)) for i in R4],
    'azalea': lambda: [broad(leaves('LeafSet014'), 81 + i, leaf=70, side=8, per=6, gain=(0.55, 0.64, 0.55)) for i in R4],
    'bush': lambda: [broad(leaves('LeafSet002', keep=[1, 2, 3, 5]), 91 + i, leaf=128, side=8, per=4, gain=(0.72, 0.84, 0.66), tipcluster=False) for i in R4],
    'needle': lambda: [conifer(leaves('LeafSet019', 'right'), 101 + i, gain=(0.62, 0.62, 0.62)) for i in R4],
    'pine': lambda: [pine(111 + i) for i in R4],
    'grass': lambda: [tuft(leaves('Foliage001', keep=[0, 1, 2, 3, 5, 6, 7], minarea=0.001), 121 + i, n=54, lean=0.85, h=(0.4, 0.95), gain=(0.78, 0.82, 0.7), wid=1.1) for i in R4],
    'meadow': lambda: [tuft(leaves('Foliage001', keep=[0, 1, 2, 3, 5, 6, 7], minarea=0.001), 131 + i, n=40, lean=0.45, h=(0.5, 0.9), gain=(0.95, 0.98, 0.62), heads=leaves('Foliage002', minarea=0.001), nheads=8, hgain=(0.86, 0.8, 0.6)) for i in R4],
    'drygrass': lambda: [tuft(leaves('Foliage001', keep=[0, 1, 2, 3, 5, 6, 7], minarea=0.001), 141 + i, n=40, lean=0.5, h=(0.5, 0.9), gain=(1.75, 1.42, 1.75), heads=leaves('Foliage002', minarea=0.001), nheads=10, hgain=(1.12, 1.05, 0.98), dead=0) for i in R4],
}
if __name__ == '__main__':
    for k in (sys.argv[3:] or SPECIES): cs = SPECIES[k](); \
        ([bloom(c, 256 + (i - 1.5) * 60 + dx, 130 + dy, ((244, 132, 44), (200, 70, 20), 13, 9, 24), random.Random(7 + i), 1) for i, c in enumerate(cs) for dx, dy in ((0, 0), (-110, 90), (105, 70))] if k == 'azalea' else None); save(k, cs); print(k)
