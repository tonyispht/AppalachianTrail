"""Pack CC0 photo textures from ambientCG into data/photo.js.
usage: python3 -I tools/textures.py <dir with one folder per unzipped 1K-JPG pack>"""
import sys, glob, io, base64
from PIL import Image, ImageEnhance

# name: (asset, size, saturation, brightness, tint)
SPEC = {
    'bark':   ('Bark012',            512, 0.45, 0.62, (1.00, 0.95, 0.90)),
    'rock':   ('Rock030',            512, 0.35, 1.90, (1.04, 1.02, 0.97)),
    'litter': ('ScatteredLeaves009', 512, 0.62, 0.66, (0.96, 0.95, 0.90)),
    'moss':   ('Moss002',            512, 0.66, 0.92, (1.04, 0.98, 0.80)),
    'soil':   ('Ground037',          512, 0.60, 0.80, (1.00, 0.95, 0.85)),
    'dirt':   ('Gravel023',          512, 0.50, 1.00, (0.46, 0.34, 0.235)),
}
def jpg(im, q):
    b = io.BytesIO(); im.save(b, 'JPEG', quality=q)
    return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()

out = ['// CC0 photo textures from ambientcg.com (%s), resized by tools/textures.py' % ', '.join(v[0] for v in SPEC.values()), 'export default {']
for name, (asset, size, sat, bri, tint) in SPEC.items():
    base = glob.glob(f'{sys.argv[1]}/{asset}/*_Color.jpg')[0][:-len('Color.jpg')]
    c = Image.open(base + 'Color.jpg').convert('RGB').resize((size, size), Image.LANCZOS)
    c = ImageEnhance.Brightness(ImageEnhance.Color(c).enhance(sat)).enhance(bri)
    c = Image.merge('RGB', [ch.point(lambda v, k=k: min(255, int(v * k))) for ch, k in zip(c.split(), tint)])
    n = Image.open(base + 'NormalGL.jpg').convert('RGB').resize((size, size), Image.LANCZOS)
    out.append(f"  {name}: {{ color: '{jpg(c, 74)}', normal: '{jpg(n, 70)}' }},")
out.append('};')
open('data/photo.js', 'w').write('\n'.join(out) + '\n')
