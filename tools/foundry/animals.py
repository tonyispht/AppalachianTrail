"""Foundry: animal voices (CC0, freesound.org) for the owner's animal mode. usage: python3 -I animals.py <dir with <name>.mp3 and cat.json> <assets/snd>"""
import sys, subprocess, json, numpy as np
SRC, OUT = sys.argv[1], sys.argv[2]; SR = 32000
# name: (source, from, to, filters)
CUT = dict(abear=('bear1', 2.15, 4.35, 'afftdn=nr=20:nf=-30,highpass=f=60,lowpass=f=5200,bass=g=5:f=140'), acoyote=('coyote2', 0, 3.95, 'highpass=f=250'), asnort=('snort', 0.34, 1.0, 'highpass=f=350'), ableat=('deer1', 2.95, 3.85, 'highpass=f=250'), amoose=('moose1', 4.05, 5.6, 'afftdn=nr=10:nf=-35,highpass=f=90,lowpass=f=5000'), adog=('dog1', 0, 1.62, 'highpass=f=120'), asmalldog=('dog2', 0, 2.3, 'highpass=f=250'), acat=('cat1', 0.15, 1.15, 'highpass=f=250'), afox=('fox1', 0.32, 1.5, 'afftdn=nr=22:nf=-34,highpass=f=350,lowpass=f=7000'), aturkey=('turkey2', 0, 1.35, 'highpass=f=250'))
for n, (src, a, b, af) in CUT.items():
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{SRC}/{src}.mp3', '-af', af, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)[int(a * SR):int(b * SR)].copy()
    i, o = int(0.012 * SR), int(0.16 * SR); x[:i] *= np.linspace(0, 1, i); x[-o:] *= np.linspace(1, 0, o) ** 1.4; x = np.tanh(x / np.percentile(np.abs(x), 99.5) * 0.75)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '64k', f'{OUT}/{n}.mp3'], input=x.astype(np.float32).tobytes(), check=True); print(n, round(len(x) / SR, 2), 's')
c = json.load(open(f'{SRC}/cat.json')); p = f'{OUT}/credits.json'; d = json.load(open(p)); d['sounds'].update({n: c[v[0]] for n, v in CUT.items()}); json.dump(d, open(p, 'w'), indent=1)
