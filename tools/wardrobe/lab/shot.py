# usage: python3 -I shot.py script.json|script.js outprefix   -- runs a JS async body with `lab`, saves returned images
import sys, json, base64, time
sys.path = [p for p in sys.path if p not in ('', '.')]
from playwright.sync_api import sync_playwright
body, out = open(sys.argv[1]).read(), sys.argv[2]
page_url = sys.argv[3] if len(sys.argv) > 3 else 'http://127.0.0.1:8123/lab/lab.html'
t0 = time.time()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'])
    pg = b.new_page(viewport={'width': 1500, 'height': 1050})
    pg.on('console', lambda m: print('[console]', m.type, m.text[:400]) if m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'WebGL' not in m.text[:40] else None)
    pg.on('pageerror', lambda e: print('[pageerror]', str(e)[:600]))
    pg.goto(page_url); pg.wait_for_function("document.title==='ready'", timeout=60000)
    n = pg.evaluate('lab.init()'); print('body verts', n, round(time.time() - t0, 1), 's')
    pg.set_default_timeout(600000)
    r = pg.evaluate('async()=>{' + body + '}')
    for i, x in enumerate(r if isinstance(r, list) else [r]):
        if isinstance(x, dict) and x.get('png'):
            f = f"{out}{i if isinstance(r, list) and len(r) > 1 else ''}.{'png' if x['png'].startswith('data:image/png') else 'jpg'}"; open(f, 'wb').write(base64.b64decode(x.pop('png').split(',')[1])); open(f + '.json', 'w').write(json.dumps(x)) if 'ids' in x else None; print(f, json.dumps(x)[:400])
        else: print(json.dumps(x)[:3000])
    b.close()
print('done', round(time.time() - t0, 1), 's')
