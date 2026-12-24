"""Foundry: bird calls made from scratch (no recordings) for the birds in src/birds.js that have none in assets/snd. usage: python3 -I birdcalls.py <assets/snd>"""
import sys, subprocess, numpy as np
from math import tau
OUT = sys.argv[1]; SR = 32000; rng = np.random.default_rng(4)
def env(n, a, r, p=1.2): t = np.arange(n) / SR; return np.clip(t / a, 0, 1) * np.clip((n / SR - t) / r, 0, 1) ** p
def sweep(f, amp, harm=(1,), rough=0.0, rate=0.0, depth=0.0):      # f, amp: arrays; harm: strength of each overtone; rough: hoarseness
    n = len(f); j = np.cumsum(rng.normal(0, 1, n)); j -= np.convolve(j, np.ones(900) / 900, 'same'); j /= np.abs(j).max() + 1e-9
    f = f * (1 + rough * 0.05 * j + depth * np.sin(tau * rate * np.arange(n) / SR)); ph = np.cumsum(f) / SR * tau; x = sum(h * np.sin((k + 1) * ph + k) for k, h in enumerate(harm)); return x * amp * (1 - rough * 0.35 * (0.5 + 0.5 * np.sin(ph * 0.043 + 3 * j)))
def lin(n, pts): x, y = zip(*pts); return np.interp(np.linspace(0, 1, n), x, y)
def noise(n, lo, hi): s = np.fft.rfft(rng.normal(0, 1, n)); f = np.fft.rfftfreq(n, 1 / SR); s *= np.exp(-((np.log(np.maximum(f, 1)) - np.log(np.sqrt(lo * hi))) / np.log(hi / lo) * 2) ** 2); x = np.fft.irfft(s, n); return x / np.abs(x).max()
def lay(total, parts): x = np.zeros(int(total * SR)); [x.__setitem__(slice(int(t * SR), int(t * SR) + len(p)), x[int(t * SR):int(t * SR) + len(p)] + p[:len(x) - int(t * SR)]) for t, p in parts]; return x
def N(s): return int(s * SR)
def redtail():      # one long hoarse scream, sliding down
    n = N(2.0); a = env(n, 0.05, 1.3); return sweep(lin(n, [(0, 2300), (0.08, 3250), (0.3, 3050), (1, 1750)]), a, (1, 0.5, 0.28, 0.12), 1.0) + noise(n, 2200, 5200) * a * 0.32
def eagle():        # thin, broken whistles that run down in a chatter
    P = []; t = 0
    for i, (d, f) in enumerate([(0.26, 2700), (0.2, 3000), (0.11, 3250), (0.1, 3150), (0.1, 3050), (0.09, 2950), (0.09, 2800), (0.09, 2650), (0.12, 2400)]): n = N(d); P.append((t, sweep(lin(n, [(0, f * 0.86), (0.3, f * 1.05), (1, f * 0.8)]), env(n, 0.012, d * 0.6) * (0.75 if i < 2 else 1), (1, 0.35, 0.1), 0.25))); t += d + (0.09 if i < 2 else 0.035)
    return lay(t + 0.1, P)
def horned():       # hoo, hu-hoo, hoo, hoo
    P = []
    for t, d, f in [(0, 0.42, 292), (0.62, 0.16, 300), (0.82, 0.5, 304), (1.75, 0.46, 292), (2.6, 0.5, 288)]: n = N(d); P.append((t, sweep(lin(n, [(0, f * 0.93), (0.25, f), (0.8, f), (1, f * 0.9)]), env(n, 0.06, 0.16), (1, 0.12, 0.03)) + noise(n, 180, 420) * env(n, 0.06, 0.16) * 0.05))
    return lay(3.2, P)
def barnowl():      # a long tearing shriek
    n = N(1.35); a = env(n, 0.12, 0.35, 0.8); return noise(n, 1800, 6500) * a * (0.8 + 0.2 * np.sin(np.arange(n) / SR * tau * 58)) + sweep(lin(n, [(0, 1900), (0.4, 2500), (1, 2350)]), a * 0.35, (1, 0.7, 0.5, 0.3), 1.0, 47, 0.03)
def peregrine():    # kak-kak-kak
    P = []
    for i in range(9): d = 0.115; n = N(d); P.append((0.01 + i * 0.185 + rng.uniform(-0.008, 0.008), sweep(lin(n, [(0, 1500), (0.35, 2150), (1, 1550)]), env(n, 0.01, 0.07) * (0.7 + 0.3 * np.sin(np.pi * (i + 1) / 10)), (1, 0.75, 0.5, 0.3, 0.15), 0.8) + noise(n, 1800, 4800) * env(n, 0.01, 0.07) * 0.25))
    return lay(1.95, P)
def cardinal():     # cheer, cheer, cheer, then quick birdy-birdy-birdy
    P = []; t = 0
    for _ in range(3): n = N(0.38); P.append((t, sweep(lin(n, [(0, 4300), (0.35, 3000), (0.75, 2150), (1, 1950)]), env(n, 0.03, 0.12), (1, 0.05)))); t += 0.5
    for _ in range(5): n = N(0.14); P.append((t, sweep(lin(n, [(0, 1800), (0.5, 2900), (1, 3500)]), env(n, 0.015, 0.05), (1, 0.05)))); t += 0.185
    return lay(t + 0.1, P)
for name, f in dict(aredtail=redtail, aeagle=eagle, agreathorn=horned, abarnowl=barnowl, aperegrine=peregrine, acardinal=cardinal).items():
    x = f(); x = x / np.abs(x).max() * 0.8; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '64k', f'{OUT}/{name}.mp3'], input=x.astype(np.float32).tobytes(), check=True); print(name, round(len(x) / SR, 2), 's')
