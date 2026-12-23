# Ties a MakeHuman garment to the game's own body: every garment vertex follows up to 4 body vertices plus a scaled offset.
# MakeHuman ties many garments to hidden helper geometry; those vertices are refitted to nearby skin by least squares over ~170 bodies.
import numpy as np
from scipy.spatial import cKDTree
from bodies import NB

class Binder:
    def __init__(self, S): self.S, self.base, self.tree = S, S[0], cKDTree(S[0][:NB])
    def axis_scale(self, c, i, H):
        """size of this body along one axis next to the body the garment was made on (the mhclo x/y/z_scale rule)"""
        sc = c['scale'][i]; return abs(H[sc[0], i] - H[sc[1], i]) / (sc[2] * 0.1) if sc and sc[2] else 1.0
    def exact(self, c, H, off=None):
        s = np.array([self.axis_scale(c, i, H) for i in range(3)]); r, w = c['ref'], c['w']
        return H[r[:, 0]] * w[:, 0:1] + H[r[:, 1]] * w[:, 1:2] + H[r[:, 2]] * w[:, 2:3] + (c['off'] * 0.1 if off is None else off) * s
    def scale_refs(self, c):
        """the same rule with body vertices only"""
        out, refs = np.ones((len(self.S), 3)), [None] * 3
        for i, sc in enumerate(c['scale']):
            if not sc or not sc[2]: continue
            a, b, den = sc[0], sc[1], sc[2] * 0.1
            a2, b2 = [v if v < NB else int(self.tree.query(self.base[v])[1]) for v in (a, b)]
            d0, d1 = abs(self.base[a, i] - self.base[b, i]), abs(self.base[a2, i] - self.base[b2, i])
            if a2 == b2 or d1 < 1e-4: continue
            den *= d1 / d0; refs[i] = (a2, b2, den); out[:, i] = abs(self.S[:, a2, i] - self.S[:, b2, i]) / den
        return out, refs
    def bind(self, c, K=14):
        S, n = self.S, len(c['ref']); sc, refs = self.scale_refs(c)
        A = np.stack([self.exact(c, H) for H in S])
        idx, wt, off = np.zeros((n, 4), int), np.zeros((n, 4)), np.zeros((n, 3))
        live = np.abs(c['w']) > 1e-6; used = np.where(live, c['ref'], 0); body = (used < NB).all(1) & (np.abs(c['w']) < 2.5).all(1)      # a few originals lean on wild weights: those are refitted too
        idx[body, :3] = used[body]; wt[body, :3] = np.where(live[body], c['w'][body], 0); off[body] = c['off'][body] * 0.1
        nS = len(S)
        def solve(cs, a, lam):
            m = len(cs); X = S[:, cs]; M = np.zeros((nS * 3 + 1 + m, m + 3)); y = np.zeros(len(M))
            for ax in range(3): r = slice(ax * nS, (ax + 1) * nS); M[r, :m] = X[:, :, ax]; M[r, m + ax] = sc[:, ax]; y[r] = a[:, ax]
            M[nS * 3, :m] = 1e3; y[nS * 3] = 1e3; M[nS * 3 + 1:, :m] = np.eye(m) * lam; y[nS * 3 + 1:] = lam / m
            return np.linalg.lstsq(M, y, rcond=None)[0]
        for i in np.nonzero(~body)[0]:
            a = A[:, i]; cand = list(dict.fromkeys(([r for r in used[i] if 0 < r < NB] if (np.abs(c['w'][i]) < 2.5).all() else []) + list(self.tree.query(a[0], K)[1])))[:K]
            x = solve(cand, a, 0.06); cs = [cand[k] for k in np.argsort(-np.abs(x[:len(cand)]))[:4]]; x = solve(cs, a, 0.025)
            idx[i, :len(cs)] = cs; wt[i, :len(cs)] = x[:len(cs)]; off[i] = x[len(cs):]
        F = np.stack([sum(H[idx[:, j]] * wt[:, j:j + 1] for j in range(4)) + off * sc[k] for k, H in enumerate(S)])
        e = np.linalg.norm(F - A, axis=2) * 1000
        return dict(idx=idx, w=wt, off=off, scale=refs, pos=A[0], refit=int((~body).sum()), err=(float(e.mean()), float(np.percentile(e, 99)), float(e.max())))
