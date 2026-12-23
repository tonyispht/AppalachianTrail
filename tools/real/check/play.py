import threading,http.server,functools,json,time,base64
from playwright.sync_api import sync_playwright
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Hd,directory='/home/claude/appalachiantrail'));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    B=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);cx=B.new_context(viewport={'width':412,'height':820});pg=cx.new_page();err=[];pg.on('pageerror',lambda e:err.append(str(e)[:400]))
    U=f'http://127.0.0.1:{srv.server_port}/index.html?test&q=low'
    pg.goto(U);pg.wait_for_function('window.__game&&window.__game.world',timeout=240000);ev=pg.evaluate
    ev("()=>{const r=__game.renderer;r.render=()=>{}}")
    pg.click('#goReal');time.sleep(1.5);print('sheet',ev("()=>[!!document.getElementById('su_cash'),__game.mode()]"));ev("()=>{if(!document.getElementById('su_cash'))__game.trail.setup(()=>{__game.start&&0;document.getElementById('sheet').classList.add('hidden')},{lockMode:'challenge',mode:'challenge'})}")
    print('cash options',ev("()=>[...document.querySelectorAll('#su_cash option')].map(o=>o.textContent).join(' ')"))
    pg.select_option('#su_cash','0');ev("()=>document.querySelector('#sheet [data-s=gear]').click()");time.sleep(.6);print('ERR',err,ev("()=>document.getElementById('sheet').innerText.slice(0,160)"))
    print('challenge gear box:',ev("()=>[!!document.querySelector('[data-fx]'),document.querySelector('#sheet .note')?.textContent.slice(0,90)]"))
    ev("()=>document.querySelector('#sheet [data-s=close]').click()");time.sleep(.3);print('cash kept',ev("()=>document.getElementById('su_cash').value"))
    ev("()=>document.querySelector('[data-s=go]').click()");time.sleep(1)
    print('state',ev("()=>[__game.S.mode,__game.S.cash,__game.mode()]"));ev("()=>{__game.S.gearFx=false}")
    # walk with a stop handler
    r=ev('''async()=>{const g=__game,log=[];let stops=0;for(let i=0;i<60;i++){g.walk(true);g.run(12);await g.landIn();if(g.mode()!=='hike'){stops++;const id=['event','arrive','camp'].find(q=>!document.getElementById(q).classList.contains('hidden'));const bs=id?[...document.querySelectorAll('#'+id+' button')].filter(b=>b.offsetParent):[];if(!bs.length){log.push('stuck '+g.mode());break}bs[bs.length-1].click();await new Promise(r=>setTimeout(r,30));}}return [g.S.s/1609.344,stops,g.mode(),log]}''');print('walk',r)
    for mi in (3.80,166.5,470.4,20.3,1026.7,1353.3):
        print(mi,ev('''async(mi)=>{const g=__game;document.getElementById('sheet').classList.add('hidden');g.at(mi,{hour:10});await g.landIn();await new Promise(r=>setTimeout(r,900));g.at(mi,{hour:10});let mx=0,ly=null;for(let i=0;i<120;i++){g.walk(true);g.stepOnly(.05);const c=g.camera.position.y;if(ly!==null)mx=Math.max(mx,Math.abs(c-ly));ly=c;if(g.mode()!=='hike')break}return [g.S.s/1609.344,g.mode(),'cam jump',mx.toFixed(2)]}''',mi))
    # clean screen
    print('menu entry hidden for players',ev("()=>{document.getElementById('sheet').classList.add('hidden');document.getElementById('event').classList.add('hidden');__game.at(30,{});document.getElementById('menuBtn').click();return document.getElementById('cleanBtn').classList.contains('hidden')}"))
    ev("()=>{localStorage.setItem('adminKey','x');document.getElementById('menuBtn').click()}");print('for owner',ev("()=>!document.getElementById('cleanBtn').classList.contains('hidden')"));ev("()=>document.getElementById('cleanBtn').click()");time.sleep(3.3)
    vis="()=>[...document.body.children].filter(e=>getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none'&&+getComputedStyle(e).opacity>0.01&&e.offsetWidth).map(e=>e.id||e.tagName)"
    print('visible',ev(vis));pg.mouse.click(200,300);time.sleep(.5);print('after tap walking',ev("()=>{const a=__game.S.s;__game.run(3);return [__game.S.s!==a,document.body.classList.contains('clean')]}"))
    pg.mouse.click(200,300);time.sleep(.12);pg.mouse.click(200,300);time.sleep(.3);print('after double tap',ev("()=>document.body.classList.contains('clean')"),len(ev(vis)))
    print('errors',err[:5]);B.close()
