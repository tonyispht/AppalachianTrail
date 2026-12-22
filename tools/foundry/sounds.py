"""Foundry: nature recordings (CC0, freesound.org) cut, cleaned and levelled for the game.
usage: python3 -I sounds.py <dir with <name>.mp3 and cat.json> <assets/snd>"""
import sys, subprocess, json, numpy as np
SRC, OUT = sys.argv[1], sys.argv[2]; SR = 32000
def rd(n, ch=1, af='anull'): r = subprocess.run(['ffmpeg', '-v', 'error', '-t', '400', '-i', f'{SRC}/{n}.mp3', '-af', af, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout; return np.frombuffer(r, np.float32).reshape(-1, ch).copy()
def wr(n, x, kb): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-', '-b:a', f'{kb}k', '-ar', str(SR), f'{OUT}/{n}.mp3'], input=x.astype(np.float32).tobytes(), check=True); print(n, round(len(x) / SR, 1), 's')
def env(x, h=640): m = np.abs(x).mean(1) ** 2 if x.ndim > 1 else x ** 2; k = len(m) // h; return np.sqrt(m[:k * h].reshape(k, h).mean(1) + 1e-12)
def fade(x, a, b): n = int(a * SR); m = int(b * SR); x[:n] *= np.linspace(0, 1, n)[:, None] ** 2; x[-m:] *= np.linspace(1, 0, m)[:, None] ** 1.5; return x
# single calls: (low cut, high cut, seconds)
CALLS = dict(woodthrush=(1500, 9000, 7), hermit=(1500, 9000, 5), barredowl=(180, 1400, 8), whippoorwill=(800, 4200, 7), chickadee=(1800, 9500, 5), whitethroat=(1800, 7500, 5.5), raven=(350, 4500, 5), bluejay=(1000, 7500, 5), crow=(500, 5000, 5), dove=(280, 1200, 6), pileated=(500, 6000, 6), loon=(400, 4500, 9), phoebe=(2000, 8500, 6), wrenmix=(1500, 8500, 6))
for n, (lo, hi, L) in CALLS.items():
    x = rd(n, 1, f'highpass=f={lo}:p=2,highpass=f={lo}:p=2,lowpass=f={hi}:p=2,afftdn=nr=18:nf=-38:tn=1'); e = env(x); w = min(len(e) - 1, int(L * SR / 640)); fl = np.percentile(e, 30); s = np.log10(np.maximum(e / fl, 1)); c = np.convolve(np.minimum(s, 1.4), np.ones(w), 'valid'); i = int(c.argmax())
    q = i
    while q > max(0, i - 40) and e[q] > fl * 2.2: q -= 1                              # start before the phrase, not inside it
    a = max(0, q * 640 - int(0.12 * SR)); y = fade(x[a:a + int(L * SR)].copy(), 0.08, 0.7); wr(n, y / np.percentile(np.abs(y), 99.7) * 0.6, 56)
# beds: the steadiest stretch, in stereo where it helps
BEDS = dict(creek=('creek', 'highpass=f=120', 24, 2), falls=('falls', 'highpass=f=60', 24, 2), rain=('rain', 'highpass=f=180', 24, 2), fire=('fire', 'highpass=f=90', 24, 1), windpine=('windpine', 'highpass=f=90', 26, 2), windleaf=('windpine', 'asetrate=48000*1.22,aresample=32000,highpass=f=260,treble=g=7:f=2600', 24, 2), windopen=('windopen', 'highpass=f=60,lowpass=f=5000', 24, 2), summerwoods=('summerwoods', 'highpass=f=700,afftdn=nr=8:nf=-45', 28, 2), crickets=('crickets', 'highpass=f=1200', 22, 2), katydid=('katydid', 'highpass=f=1500', 20, 1), peepers=('peepers', 'highpass=f=1300', 22, 2))
for n, (src, af, L, ch) in BEDS.items():
    x = rd(src, ch, af); e = env(x, 3200); w = min(len(e) - 1, int(L * 10)); d = np.log(e + 1e-6); best = min(range(0, len(e) - w, 5), key=lambda i: d[i:i + w].std() + 0.4 * np.abs(d[i:i + w]).max() * 0 + 0.6 * (d[i:i + w].max() - np.median(d[i:i + w])))
    y = x[best * 3200:best * 3200 + int(L * SR)]; y = y / np.sqrt((y ** 2).mean()) * 0.11; wr(n, np.tanh(y * 1.1) / 1.1, 80 if ch == 2 else 56)
for n in ('thunder', 'thunder2'): x = rd(n, 2, 'highpass=f=30'); e = env(x); a = max(0, int(np.argmax(e > e.max() * 0.12)) * 640 - 3200); y = fade(x[a:a + 14 * SR].copy(), 0.05, 4); wr(n, y / np.abs(y).max() * 0.8, 72)
# footsteps: single steps cut out and laid in slots of 0.45 s
for n, hp in (('stepleaf', 160), ('stepgravel', 140), ('stepsnow', 120)):
    x = rd(n, 1, f'highpass=f={hp}'); h = 320; e = env(x, h); sm = np.convolve(e, np.ones(9) / 9, 'same'); order = np.argsort(sm)[::-1]; pk = []
    lim = np.percentile(sm, 99.5)
    for i in order:
        if len(pk) >= 16: break
        if sm[i] > lim * 1.6 or i < 20 or i > len(e) - 40: continue
        if all(abs(i - j) > 38 for j in pk): pk.append(int(i))
    out = []
    for i in pk:
        j = i
        while j > i - 14 and sm[j] > sm[i] * 0.22: j -= 1
        s = x[j * h:j * h + int(0.44 * SR)].copy()
        if len(s) < int(0.44 * SR): continue
        s = fade(s, 0.008, 0.14); s = s / (np.sqrt((s ** 2).mean()) + 1e-9) * 0.13; out.append(np.vstack([np.clip(s, -0.95, 0.95), np.zeros((int(0.45 * SR) - len(s), 1), np.float32)]))
    wr(n, np.vstack(out), 64)
c = json.load(open(f'{SRC}/cat.json')); json.dump({'license': 'CC0 1.0, all from freesound.org', 'sounds': {k: v for k, v in c.items() if k not in ('windleaf', 'coyote')}}, open(f'{OUT}/credits.json', 'w'), indent=1)
