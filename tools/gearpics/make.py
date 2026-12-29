# Makes assets/gear/*.webp. Usage, from the repo root, after npm install:  python3 -I tools/gearpics/make.py
import base64, functools, http.server, os, subprocess, threading
from playwright.sync_api import sync_playwright
build = """import{build}from'esbuild';await build({entryPoints:['tools/gearpics/pics.js'],bundle:true,format:'iife',outfile:'gearpics.tmp.js',loader:{'.json':'json'},define:{__PREVIEW__:'false',__OWN__:'[]',__ASSETS__:'"x"',__TILES__:'"|"'},alias:{'@src':process.cwd()+'/src'},logLevel:'error'})"""
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
open('gearpics.tmp.html', 'w').write('<body><script src="gearpics.tmp.js"></script>')
srv = None
try:
    subprocess.run(['node', '--input-type=module', '-e', build], check=True)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=os.getcwd())); threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'])
        pg = b.new_page(); pg.on('pageerror', lambda e: print('error', e)); pg.on('console', lambda m: print(m.text[:300]) if m.type == 'error' else None)
        pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/gearpics.tmp.html'); pg.wait_for_function("document.title==='ready'")
        for k, v in pg.evaluate('make()').items():
            d = base64.b64decode(v.split(',')[1]); open(f'assets/gear/{k}.webp', 'wb').write(d); print(k, len(d))
        b.close()
finally:
    if srv: srv.shutdown()
    for f in ('gearpics.tmp.js', 'gearpics.tmp.html'):
        if os.path.exists(f): os.remove(f)
