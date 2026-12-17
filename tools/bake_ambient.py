"""Bake CC0 ambientCG materials into small JPGs under assets/tex/ (loaded at run time on Medium and above).
usage: python3 -I tools/bake_ambient.py <dir with one folder per unzipped 1K-JPG pack> <out dir, e.g. assets/tex>
Each key gets <key>-512-c.jpg / -n.jpg (colour, normal) and, for the big ground/tree/rock keys, <key>-1024-*.jpg too."""
import sys, glob, os
from PIL import Image, ImageEnhance

# key: (asset, sizes, saturation, brightness, tint, normal?)
SPEC = {
    'bark':      ('Bark001',            (512, 1024), 0.70, 0.55, (1.00, 0.93, 0.86), True),
    'barkPale':  ('Bark006',            (512, 1024), 0.50, 0.85, (1.00, 0.98, 0.94), True),
    'barkFir':   ('Bark014',            (512, 1024), 0.80, 0.62, (1.00, 0.92, 0.86), True),
    'barkBirch': ('Bark007',            (512,),      0.25, 1.15, (1.00, 1.00, 0.97), True),
    'lit2':      ('ScatteredLeaves009', (512, 1024), 0.90, 1.15, (1.00, 0.95, 0.86), False),
    'soil':      ('Ground037',          (512, 1024), 0.60, 0.80, (1.00, 0.95, 0.85), True),
    'moss':      ('Moss002',            (512, 1024), 0.66, 0.92, (1.04, 0.98, 0.80), True),
    'rock':      ('Rock030',            (512, 1024), 0.35, 1.90, (1.04, 1.02, 0.97), True),
    'rock2':     ('Rock051',            (512, 1024), 0.55, 1.00, (1.00, 1.00, 1.00), True),
    'stonewall': ('Rock064',            (512,),      0.60, 1.20, (1.00, 1.00, 1.00), True),
    'metal':     ('CorrugatedSteel009', (512,),      0.60, 0.95, (1.00, 1.00, 1.02), True),
    'shingle':   ('WoodSiding010',      (512,),      0.80, 0.95, (1.00, 0.97, 0.92), True),
    'plank':     ('Planks040',          (512,),      0.70, 0.62, (1.04, 0.94, 0.82), True),
    'snow':      ('Snow014',            (512,),      1.00, 1.00, (0.96, 0.98, 1.00), False),
    'asphalt':   ('Asphalt031',         (256,),      0.80, 0.50, (1.00, 1.00, 1.02), False),
}
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
tot = 0
for key, (asset, sizes, sat, bri, tint, nrm) in SPEC.items():
    base = glob.glob(f'{src}/{asset}/*_Color.jpg')[0][:-len('Color.jpg')]
    col = Image.open(base + 'Color.jpg').convert('RGB')
    col = ImageEnhance.Brightness(ImageEnhance.Color(col).enhance(sat)).enhance(bri)
    col = Image.merge('RGB', [ch.point(lambda v, k=k: min(255, int(v * k))) for ch, k in zip(col.split(), tint)])
    nm = Image.open(base + 'NormalGL.jpg').convert('RGB') if nrm else None
    for s in sizes:
        p = f'{out}/{key}-{s}-c.jpg'; col.resize((s, s), Image.LANCZOS).save(p, 'JPEG', quality=80, optimize=True); tot += os.path.getsize(p)
        if nm: p = f'{out}/{key}-{s}-n.jpg'; nm.resize((s, s), Image.LANCZOS).save(p, 'JPEG', quality=74, optimize=True); tot += os.path.getsize(p)
print('files', len(os.listdir(out)), 'total MB', round(tot / 1e6, 2))
