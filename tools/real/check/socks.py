import sys,base64,threading,http.server,functools,cv2,numpy as np
from playwright.sync_api import sync_playwright
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Hd,directory='/home/claude/appalachiantrail'));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);pg=b.new_page(viewport={'width':520,'height':420});err=[];pg.on('pageerror',lambda e:err.append(str(e)[:300]))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html?test&q=high');pg.wait_for_function('window.__game&&window.__game.world',timeout=240000);pg.evaluate('async()=>{__game.at(390.5,{hour:11});await __game.landIn();}')
    I=[]
    for shoe in('runners','boots'):
        for k in('crew','ankle','tab','low','noshow'):
            r=pg.evaluate('''([shoe,k])=>{const g=__game;g.S.look={...g.S.look,sex:'m',age:30,socks:'#ffffff',sockKind:k,gaiters:false,bottom:{kind:'shorts',color:'#4a4d52'},shoes:{kind:shoe,color:'#a83a2c',accent:'#222222'}};(g.ensurePlayer||(()=>{}))(true);g.at(390.5,{hour:11});for(let i=0;i<3;i++)g.frame1(1/30);const f=g.player.group||g.player.root||g.player;const q=f.position,h=f.rotation.y;window.__cam={eye:[q.x+Math.sin(h+2.3)*.75,q.y+.32,q.z+Math.cos(h+2.3)*.75],at:[q.x,q.y+.13,q.z]};g.frame1(1/30);return document.getElementById('view').toDataURL('image/jpeg',.9)}''',[shoe,k])
            im=cv2.imdecode(np.frombuffer(base64.b64decode(r.split(',')[1]),np.uint8),1);im=cv2.resize(im,(400,323));cv2.putText(im,shoe+' '+k,(6,18),0,.55,(255,255,255),2);I.append(im)
    cv2.imwrite('/tmp/s.jpg',np.vstack([np.hstack(I[:5]),np.hstack(I[5:])]));print(err);b.close()
