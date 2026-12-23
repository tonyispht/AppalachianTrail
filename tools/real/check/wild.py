import threading,http.server,functools,time
from playwright.sync_api import sync_playwright
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Hd,directory='/home/claude/appalachiantrail'));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    B=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);pg=B.new_page(viewport={'width':412,'height':820});err=[];pg.on('pageerror',lambda e:err.append(str(e)[:300]))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html?test&q=low');pg.wait_for_function('window.__game&&window.__game.world',timeout=240000);ev=pg.evaluate
    ev("()=>{__game.renderer.render=()=>{};const v=document.getElementById('view');v.setPointerCapture=()=>{}}")
    ev("async()=>{__game.S.name='T';__game.S.hiked=5000;__game.start();await new Promise(r=>setTimeout(r,1500));return __game.mode()}")
    J='''async([mode,kind,label,rnd])=>{const g=__game,S=g.S,sl=(n)=>new Promise(r=>setTimeout(r,n));S.mode=mode;S.energy=90;S.food=6;S.cash=1000;S.past={};S.dares=0;const R=Math.random;
      if(kind==='bear'||kind==='moose'||kind==='snake'){const e=g.trail.points.find(q=>q.kind===kind&&q.m>30&&q.pick<.4&&(kind!=='snake'||q.m<1400));S.hour=11;S.start='2026-06-10';g.at(e.m-(kind==='snake'?5:22)/1609,{hour:11});await g.landIn();await sl(700);S.past={};g.at(e.m-(kind==='snake'?5:22)/1609,{hour:11});}
      else {g.at(13.6,{hour:11});await g.landIn();await sl(500);g.at(13.6,{hour:11});const q=g.probe.path(S.s+3.5);g.smallWild.clear();g.smallWild.add(kind,q.x+.8,q.z,0,{brave:.01});}
      g.stepOnly(.01);const cam=g.camera;cam.updateMatrixWorld();const before=[S.day,Math.round(S.cash),+S.food.toFixed(1)];let pos;
      if(['bear','moose','snake'].includes(kind)){if(mode==='challenge'){g.walk(true);g.run(20)}else{let hit=null;const el=document.getElementById('view');outer:for(let y=780;y>120;y-=22)for(let x=20;x<400;x+=22){el.dispatchEvent(new PointerEvent('pointerdown',{clientX:x,clientY:y,pointerId:1,bubbles:true}));el.dispatchEvent(new PointerEvent('pointerup',{clientX:x,clientY:y,pointerId:1,bubbles:true}));if(g.mode()==='event'){hit=[x,y];break outer}}pos=hit}}
      else{const a=g.smallWild.live[0].c.group.position.clone();a.y+=.08;a.project(cam);const x=(a.x+1)/2*innerWidth,y=(1-a.y)/2*innerHeight,el=document.getElementById('view');pos=[Math.round(x),Math.round(y)];el.dispatchEvent(new PointerEvent('pointerdown',{clientX:x,clientY:y,pointerId:1,bubbles:true}));el.dispatchEvent(new PointerEvent('pointerup',{clientX:x,clientY:y,pointerId:1,bubbles:true}));}
      const bs=[...document.querySelectorAll('#event button')].filter(b=>b.offsetParent),names=bs.map(b=>b.textContent);const b=bs.find(b=>b.textContent.includes(label));if(!b)return [mode,kind,'NO BUTTON',g.mode(),pos,names];
      Math.random=()=>rnd;b.click();Math.random=R;await sl(100);const head=document.querySelector('#event h2')?.textContent,ev=g.mode();if(ev==='event'){await sl(700*9);document.getElementById('recovGo')?.click();await sl(200)}
      return [mode,kind,label,'->',ev==='event'?head:'fine',before,[S.day,Math.round(S.cash),+S.food.toFixed(1)],'energy',Math.round(S.energy),'dares',S.dares,g.mode(),names.length+' choices']}'''
    for a in [('challenge','bear','Back away',.1),('challenge','bear','pet it',.1),('peaceful','bear','Watch',.1),('peaceful','bear','pet it',.1),('peaceful','snake','Pick it up',.1),('challenge','snake','Step back',.1),('challenge','rattler','Pick it up',.1),('challenge','rattler','Watch',.1),('peaceful','garter','Leave it',.1),('challenge','toad','Lick',.1),('challenge','squirrel','Feed',.1),('challenge','fencelizard','tail',.1),('peaceful','moose','Pat',.1)]:
        try:print(*ev(J,list(a)),flush=True)
        except Exception as e:print(a,'ERR',str(e)[:200])
    print('errors',err[:4]);B.close()
