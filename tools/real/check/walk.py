"""go to a spot every STEP miles; compare path, ground and drawn ground; catch errors; no drawing"""
import sys,threading,http.server,functools,json,time
from playwright.sync_api import sync_playwright
a,b,st=float(sys.argv[1]),float(sys.argv[2]),float(sys.argv[3])
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Hd,directory='/home/claude/appalachiantrail'));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    B=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);pg=B.new_page(viewport={'width':320,'height':200});err=[]
    pg.on('pageerror',lambda e:err.append(str(e)[:300]));pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html?test&q=low');pg.wait_for_function('window.__game&&window.__game.world',timeout=240000)
    pg.evaluate("()=>{const g=__game;g.post0=1;const r=g.renderer.render.bind(g.renderer);g.renderer.render=()=>{};}")
    m=a;res=[];t0=time.time()
    while m<b:
        try:
            r=pg.evaluate('''async(mi)=>{const g=__game,D=g.D,s=mi*D.MI;const z=g.S;z.s=s;const t0=performance.now();await g.landIn();await g.LAND.want(s,D.latAt(s),D.lonAt(s));g.at(mi,{hour:11});const t1=performance.now();let gap=0,at=0,dg=0,trees=0,side=0;for(let u=-60;u<=60;u+=4){const p=g.probe.path(s+u),h=g.probe.ground(p.x,p.z),d=g.probe.drawn(p.x,p.z);const e=Math.abs(h-p.y)-(g.pads.some(q=>q.bridge&&Math.hypot(q.x-p.x,q.z-p.z)<q.reach)?3:0);if(e>gap){gap=e;at=u}dg=Math.max(dg,Math.abs(d-h));}
            const q=g.probe.path(s);for(const c of g.world.chunks.values())for(const k of c.packed)if(/oak|maple|beech|birch|poplar|hickory|spruce|fir|pine|hemlock|snag|sapling/.test(k.k.name))trees+=k.n;
            for(const [dx,dz] of [[8,0],[-8,0],[0,8],[0,-8]])side=Math.max(side,Math.abs(g.probe.ground(q.x+dx,q.z+dz)-q.y));return {m:mi,gap:+gap.toFixed(2),at,dg:+dg.toFixed(2),trees,side:+side.toFixed(1),ok:g.LAND.ready(s),ms:Math.round(t1-t0),y:Math.round(D.eleAt(s)*3.28)}}''',m);res.append(r)
        except Exception as e:res.append(dict(m=m,err=str(e)[:300]))
        m+=st
    print(len(res),'spots',round(time.time()-t0),'s; errors',len(set(err)),list(set(err))[:4]);bad=[r for r in res if r.get('err') or not r['ok'] or r['gap']>.35 or r['dg']>.5 or r['side']>12];print('to look at',len(bad),json.dumps(bad[:25]))
    g=[r for r in res if 'gap' in r];g.sort(key=lambda r:r['trees']);print('trees min/med/max',g[0]['trees'],g[len(g)//2]['trees'],g[-1]['trees'],'ms med',sorted(r['ms'] for r in g)[len(g)//2]);B.close()
