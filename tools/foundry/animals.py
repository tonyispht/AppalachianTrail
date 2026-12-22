"""Foundry: animal voices (CC0, freesound.org) for the owner's animal mode. usage: python3 -I animals.py <dir with <name>.mp3 and cat.json> <assets/snd> [only these names]"""
import sys, subprocess, json, numpy as np
SRC, OUT = sys.argv[1], sys.argv[2]; SR = 32000
# name: (source, from, to, filters)
CUT = dict(abear=('bear1', 2.15, 4.35, 'afftdn=nr=20:nf=-30,highpass=f=60,lowpass=f=5200,bass=g=5:f=140'), acoyote=('coyote2', 0, 3.95, 'highpass=f=250'), asnort=('snort', 0.34, 1.0, 'highpass=f=350'), ableat=('deer1', 2.95, 3.85, 'highpass=f=250'), amoose=('moose1', 4.05, 5.6, 'afftdn=nr=10:nf=-35,highpass=f=90,lowpass=f=5000'), adog=('dog1', 0, 1.62, 'highpass=f=120'), asmalldog=('dog2', 0, 2.3, 'highpass=f=250'), acat=('cat1', 0.15, 1.15, 'highpass=f=250'), afox=('fox1', 0.32, 1.5, 'afftdn=nr=22:nf=-34,highpass=f=350,lowpass=f=7000'), aturkey=('turkey2', 0, 1.35, 'highpass=f=250'),
  arattle=('rattle1', 0, 1.26, 'highpass=f=1200'), ahiss=('hiss2', 0.92, 2.45, 'highpass=f=500'), abull=('bull1', 12.2, 12.95, 'afftdn=nr=18:nf=-38,highpass=f=70,lowpass=f=2600'), atoad=('toad1', 2.0, 4.6, 'afftdn=nr=12:nf=-38,highpass=f=900,lowpass=f=5200'), atfrog=('tfrog2', 0.15, 1.2, 'highpass=f=350,lowpass=f=4300'), asquirrel=('squirrel1', 4.42, 5.3, 'afftdn=nr=20:nf=-36,highpass=f=700'), aredsq=('rsq1', 0.04, 2.1, 'highpass=f=400'), athump=('thump1', 0.6, 1.0, 'afftdn=nr=16:nf=-40'), arustle=('bush2', 0.05, 0.95, 'highpass=f=300'), aplop=('plopf', 1.84, 2.5, 'highpass=f=90'))
if sys.argv[3:]: CUT = {n: CUT[n] for n in sys.argv[3:]}
for n, (src, a, b, af) in CUT.items():
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{SRC}/{src}.mp3', '-af', af, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)[int(a * SR):int(b * SR)].copy()
    i, o = int(0.012 * SR), int(0.16 * SR); x[:i] *= np.linspace(0, 1, i); x[-o:] *= np.linspace(1, 0, o) ** 1.4; x = np.tanh(x / np.percentile(np.abs(x), 99.5) * 0.75)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '64k', f'{OUT}/{n}.mp3'], input=x.astype(np.float32).tobytes(), check=True); print(n, round(len(x) / SR, 2), 's')
c = json.load(open(f'{SRC}/cat.json')); p = f'{OUT}/credits.json'; d = json.load(open(p)); d['sounds'].update({n: c[v[0]] for n, v in CUT.items()}); json.dump(d, open(p, 'w'), indent=1)
