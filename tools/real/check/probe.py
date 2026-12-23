import sys,threading,http.server,functools,json
from playwright.sync_api import sync_playwright
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Hd,directory='/home/claude/appalachiantrail'));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    B=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);pg=B.new_page(viewport={'width':320,'height':200});pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html?test&q=low');pg.wait_for_function('window.__game&&window.__game.world',timeout=240000)
    for m in map(float,sys.argv[1:]):print(m,json.dumps(pg.evaluate('''async(mi)=>{const g=__game,D=g.D,s=mi*D.MI;g.S.s=s;await g.landIn();g.at(mi,{hour:11});for(let i=0;i<20;i++)g.frame1(1/30);const o=[];for(let u=-60;u<=60;u+=4){const p=g.probe.path(s+u),h=g.probe.ground(p.x,p.z),d=g.probe.drawn(p.x,p.z);if(Math.abs(h-p.y)>.3||Math.abs(d-h)>.4)o.push([u,+(h-p.y).toFixed(2),+(d-h).toFixed(2),g.pads.filter(q=>Math.hypot(q.x-p.x,q.z-p.z)<(q.reach||q.r||30)).map(q=>q.bridge?'bridge':q.road?'road':q.shape?'creek':q.keep?'camp':'pad').join()])}return o}''',m)))
    B.close()
