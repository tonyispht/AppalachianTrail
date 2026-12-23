"""python3 shot.py out.jpg W H q 'mile|js' ...   one picture per spot, tiled"""
import sys,base64,io,time,threading,http.server,functools,os
from playwright.sync_api import sync_playwright
import cv2,numpy as np
out,W,H,q=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Hd,directory='/home/claude/appalachiantrail'));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);pg=b.new_page(viewport={'width':W,'height':H})
    err=[];pg.on('pageerror',lambda e:err.append(str(e)[:300]));pg.on('console',lambda m:err.append(m.text[:200]) if m.type=='error' else None)
    t=time.time();pg.goto(f'http://127.0.0.1:{srv.server_port}/{os.environ.get("PAGE","index.html")}?test&q={q}');pg.wait_for_function('window.__game&&window.__game.world',timeout=240000);print('boot',round(time.time()-t,1))
    I=[]
    for a in sys.argv[5:]:
        mi,_,js=a.partition('|');t=time.time()
        try:
            r=pg.evaluate('''async([mi,js])=>{const g=__game;g.at(mi,{hour:11});await g.landIn();await new Promise(r=>setTimeout(r,900));g.at(mi,{hour:11});if(js)await (new Function('g','return (async()=>{'+js+'})()'))(g);for(let i=0;i<+(window.NF||60);i++)g.frame1(1/30);const c=document.getElementById('view');return [c.toDataURL('image/jpeg',.86),g.S.s/1609.344,g.LAND.ready(g.S.s)]}''',[float(mi),js])
            im=cv2.imdecode(np.frombuffer(base64.b64decode(r[0].split(',')[1]),np.uint8),1);im=cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA);cv2.putText(im,f'{mi} {"" if r[2] else "NO LAND"}',(8,20),0,.6,(255,255,255),2);I.append(im);print(mi,round(time.time()-t,1),'s',r[1:],flush=True)
        except Exception as e:print(mi,'ERR',str(e)[:600],flush=True)
    print('errors',err[:6]);b.close()
if I:
    n=len(I);c=1 if n==1 else 2 if n<=6 else 3
    while len(I)%c:I.append(np.zeros_like(I[0]))
    cv2.imwrite(out,np.vstack([np.hstack(I[i:i+c]) for i in range(0,len(I),c)]),[1,84])
