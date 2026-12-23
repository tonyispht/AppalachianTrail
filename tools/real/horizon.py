"""The big views: data/vista/x_y.bin (110 m ground, land cover and a 55 m colour picture to 20 km from the trail) and data/hz/x_y.bin (one degree each:
0.005 degree ground, a colour picture and how wooded it is, to 180 km). Heights: the far files made by wide.py/pack.py where they have them, else AWS
terrain tiles; cover: ESA WorldCover; colour: our own summer greens for the woods (the aerial photos were taken in every season), the photo for the rest.
usage: horizon.py <work folder> <game folder> [far|hz|show]"""
import sys,os,json,gzip,struct,math,threading,glob;import numpy as np,cv2,requests
from concurrent.futures import ThreadPoolExecutor
from scipy.ndimage import uniform_filter,gaussian_filter
W,R=sys.argv[1],sys.argv[2].rstrip('/')+'/';WHAT=sys.argv[3] if len(sys.argv)>3 else 'all';sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import cog
os.makedirs(W+'/t',exist_ok=True);L=threading.local();POOL=ThreadPoolExecutor(16)
zz=lambda v:np.where(v>=0,v*2,-v*2-1)
def planes(v):z=zz(v);assert z.max()<65536;return (z&255).astype(np.uint8).tobytes()+(z>>8).astype(np.uint8).tobytes()
def res2(h):
    r=h.astype(np.int64);p=np.zeros_like(r);p[:,0,1:]=r[:,0,:-1];p[:,1:,0]=r[:,:-1,0];p[:,1:,1:]=r[:,1:,:-1]+r[:,:-1,1:]-r[:,:-1,:-1];return (r-p).ravel()
# the path
T=json.load(open(R+'data/trail.json'));p=np.frombuffer(gzip.open(R+'data/path.dat').read(),np.uint8).astype(np.int64);n=T['n']
def line(q):o=q*2*n;z=p[o:o+n]|(p[o+n:o+2*n]<<8);return (T['base'][q]+np.cumsum(np.cumsum((z>>1)^-(z&1))))/1e6
LA,LO=line(0)[::100],line(1)[::100]
def url(kind,z,x,y):return f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png' if kind=='h' else f'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}'
def get(a):
    kind,z,x,y=a;f=f'{W}/t/{kind}_{z}_{x}_{y}'
    if not os.path.exists(f):
        if not hasattr(L,'s'):L.s=requests.Session()
        for k in range(6):
            try:
                r=L.s.get(url(*a),timeout=60)
                if r.status_code==200:open(f,'wb').write(r.content);break
                if r.status_code in(403,404):open(f,'wb').write(b'');break
            except requests.RequestException:pass
            threading.Event().wait(1.5**k)
        else:raise IOError(a)
    b=open(f,'rb').read();im=cv2.imdecode(np.frombuffer(b,np.uint8),1) if b else None
    if im is None:return np.full((256,256,3),0 if kind=='p' else 128,np.uint8)[...,::-1]
    return im[...,::-1]
def tiles(kind,z,lon,lat):
    """bilinear samples of a web-mercator tile set on a lon x lat grid (rows south to north)"""
    N=256*2**z;gx=(lon+180)/360*N-.5;gy=(1-np.arcsinh(np.tan(np.radians(lat)))/np.pi)/2*N-.5;x0,x1=int(gx.min()//256),int((gx.max()+1)//256);y0,y1=int(gy.min()//256),int((gy.max()+1)//256)
    ks=[(kind,z,x,y) for y in range(y0,y1+1) for x in range(x0,x1+1)];q=list(POOL.map(get,ks));w=x1-x0+1;im=np.vstack([np.hstack(q[r*w:r*w+w]) for r in range(y1-y0+1)]).astype(np.float32)
    if kind=='h':im=im[...,0]*256+im[...,1]+im[...,2]/256-32768
    X,Y=np.meshgrid((gx-x0*256).astype(np.float32),(gy-y0*256).astype(np.float32));return cv2.remap(im,X,Y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
CG={}
def cover(lon,lat,lev):
    out=np.zeros(len(lon));k=np.floor(lat/3).astype(int)*3000-np.floor(lon/3).astype(int)*3
    for q in np.unique(k):
        a,b=divmod(q,1000);i=k==q;key=(q,lev)
        if key not in CG:
            try:CG[key]=cog.Cog('https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N%02dW%03d_Map.tif'%(a,b),level=lev)
            except FileNotFoundError:CG[key]=None
        if CG[key] is None:out[i]=80;continue
        out[i]=np.nan_to_num(CG[key].sample(lon[i],lat[i],near=True),nan=80);
        if len(CG[key].cache)>400:CG[key].cache.clear()
    return out.astype(np.uint8)
lin=lambda c:np.power(c/255.,2.2)
def srgb(c):return np.clip(np.power(np.clip(c,0,1),1/2.2)*255,0,255).round().astype(np.uint8)
def noise(x,y,s,seed):
    """smooth value noise, the same everywhere on earth, so files meet without a seam"""
    X,Y=x/s,y/s;i,j=np.floor(X).astype(np.int64),np.floor(Y).astype(np.int64);f,g=X-i,Y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);h=lambda a,b:(np.sin(a*127.1+b*311.7+seed*74.7)*43758.5453)%1
    return (h(i,j)*(1-f)+h(i+1,j)*f)*(1-g)+(h(i,j+1)*(1-f)+h(i+1,j+1)*f)*g
def evergreen(lon,lat,h):
    line=1640-(lat-35.5)*103;return np.clip((h-line+120)/260,0,1)                          # spruce and fir: from 1650 m in the Smokies down to 700 m in the Whites, lower in Maine
def paint(lon,lat,h,shares,photo):
    """linear colour. shares: wood, water, built, crop, grass, bare"""
    X,Y=np.meshgrid(lon*111320*math.cos(math.radians(39)),lat*110950);wood,water,built,crop,grass,bare=shares;v=noise(X,Y,480,1);v2=noise(X,Y,115,2);ev=evergreen(lon,lat[:,None],h);ev=np.clip(ev+(noise(X,Y,900,3)-.62)*.5*(ev<.5),0,1)
    hard=np.stack([.045+v*.05,.105+v2*.055,.022+v*.012],-1);lum=(hard*[.3,.59,.11]).sum(-1)[...,None];hard=lum+(hard-lum)*.78;soft=np.stack([.022+v2*.015,.058+v2*.025,.035+v*0],-1);W3=hard*(1-ev[...,None])+soft*ev[...,None]
    P=lin(photo);pl=(P*[.3,.59,.11]).sum(-1);nw=np.clip(1-wood-water,0,1)+1e-3;s=max(3,len(lat)//16);m=uniform_filter(pl*nw,s)/uniform_filter(nw,s);rel=np.clip(pl/np.maximum(m,.02),.45,2.1)      # fields and towns against their neighbours: free of the photo's date
    t=(.8+.4*v2)[...,None];cls=(crop[...,None]*np.array([.155,.185,.065])+grass[...,None]*np.array([.135,.19,.052])+built[...,None]*np.array([.16,.165,.14])+bare[...,None]*np.array([.24,.23,.2]))/np.maximum(crop+grass+built+bare,1e-3)[...,None]
    hue=np.clip(P/np.maximum(pl,.01)[...,None],.6,1.5);O=cls*t*rel[...,None]*(.7+.3*hue);hi=np.clip((h-(1640-(lat[:,None]-35.5)*103)-430)/160,0,1)[...,None]*(lat[:,None,None]>42.5);O=O*(1-hi)+hi*np.array([.105,.108,.082])*(.75+.5*v2[...,None])*rel[...,None]**.5;wt=np.array([.03,.062,.085]);k=wood[...,None];w=water[...,None];return W3*k+wt*w+O*np.clip(1-k-w,0,1),ev
def shares(k,f):
    """k: class map f times finer than wanted"""
    b=lambda m:m.reshape(k.shape[0]//f,f,k.shape[1]//f,f).mean((1,3));return [b((k==10)|(k==95)),b(k==80),b(k==50),b(k==40),b((k==30)|(k==20)|(k==90)|(k==100)|(k==70)|(k==0)),b(k==60)]
def webp(c,q):ok,b=cv2.imencode('.webp',srgb(c)[::-1,:,::-1],[cv2.IMWRITE_WEBP_QUALITY,q]);return b.tobytes()      # north up
def near(dx,dy,rad):
    S=set()
    for x,y in zip(LO,LA):
        rx=rad/(111320*math.cos(math.radians(y)));ry=rad/110950
        S|={(a,b) for a in range(math.floor((x-rx)/dx),math.floor((x+rx)/dx)+1) for b in range(math.floor((y-ry)/dy),math.floor((y+ry)/dy)+1)}
    return sorted(S)
FX,FY,GT,GLO,GLA=.26,.2,50,.0013,.001
def old(f):
    """heights of a file made by pack.py"""
    u=gzip.open(f).read();m=struct.unpack('<I',u[4:8])[0];hd=json.loads(u[8:8+m]);k=hd['n'];o=8+m;w=np.frombuffer(u,'<i4',k*2,o).reshape(2,k).T;o+=k*8;G=k*2500;z=np.frombuffer(u,np.uint8,G*2,o).astype(np.int64);z=z[:G]|(z[G:]<<8);r=((z>>1)^-(z&1)).reshape(k,50,50);return {tuple(a):b for a,b in zip(w.tolist(),r.cumsum(1).cumsum(2))}
def far(a,b,prev):
    f=f'{R}data/vista/{a}_{b}.bin';H=np.zeros((200,200));lon=(a*200+np.arange(200))*GLO;lat=(b*200+np.arange(200))*GLA;H=np.maximum(tiles('h',11,lon,lat),0)
    for j in range(4):
        for i in range(4):
            q=prev.get((a*4+i,b*4+j))
            if q is not None:H[j*50:j*50+50,i*50:i*50+50]=q*2
    fl=(a*FX+(np.arange(1200)+.5)*FX/1200);fa=(b*FY+(np.arange(1200)+.5)*FY/1200);X,Y=np.meshgrid(fl,fa);K=cover(X.ravel(),Y.ravel(),1).reshape(1200,1200);S=shares(K,3);pl,pa=fl[1::3],fa[1::3]
    h4=cv2.resize(H.astype(np.float32),(400,400),interpolation=cv2.INTER_LINEAR);ph=tiles('p',11,pl,pa);c,ev=paint(pl,pa,h4,S,ph);pic=webp(c,72)
    C=np.stack(shares(K,6));code=np.array([1,8,5,4,3,6])[C.argmax(0)];code=np.where(code==1,1+16*(ev[::2,::2]>.5),code).astype(np.uint8)
    w=np.array([(a*4+i,b*4+j) for i in range(4) for j in range(4)],np.int32);cut=lambda A:np.stack([A[(y-b*4)*50:(y-b*4)*50+50,(x-a*4)*50:(x-a*4)*50+50] for x,y in w])
    jb=json.dumps(dict(n=16,c=len(pic))).encode();jb+=b' '*(-len(jb)%4);bl=struct.pack('<4sI',b'FAR2',len(jb))+jb+w.astype('<i4').T.tobytes()+planes(res2(np.round(cut(H)/2).astype(np.int64)))+cut(code).tobytes()+pic;z=gzip.compress(bl,9);open(f+'.new','wb').write(z);return len(z),c
def hz(a,b):
    lon=a+np.arange(800)/800;lat=b+np.arange(800)/800;h=np.maximum(tiles('h',9,lon,lat),0);q=h.reshape(200,4,200,4);H=.65*q.mean((1,3))+.35*q.max((1,3))
    lo=a+(np.arange(800)+.5)/800;la=b+(np.arange(800)+.5)/800;X,Y=np.meshgrid(lo,la);K=cover(X.ravel(),Y.ravel(),4).reshape(800,800);S=shares(K,4);ph=tiles('p',9,lo[1::4],la[1::4]);c,ev=paint(lo[1::4],la[1::4],H,S,ph);pic=webp(c,72)
    u=struct.pack('<4sI',b'HRZ1',len(pic))+pic+planes(res2(np.round(H/2).astype(np.int64)[None]))+(S[0]*255).astype(np.uint8).tobytes();z=gzip.compress(u,9);os.makedirs(R+'data/hz',exist_ok=True);open(f'{R}data/hz/{a}_{b}.bin','wb').write(z);return len(z),c
if __name__=='__main__':
    if WHAT=='show':
        prev={};[prev.update(old(f)) for f in glob.glob(R+'data/vista/*.bin')]
        for t in [(math.floor(-83.5/FX),math.floor(35.56/FY)),(math.floor(-76./FX),math.floor(40.55/FY)),(math.floor(-71.3/FX),math.floor(44.27/FY))]:
            l,c=far(*t,prev);print(t,l);cv2.imwrite(f'{W}/show_{t[1]}.png',srgb(c*2)[::-1,:,::-1])
        l,c=hz(-84,35);print('hz',l);cv2.imwrite(W+'/show_hz.png',cv2.resize(srgb(c*2)[::-1,:,::-1],(400,400)))
    if WHAT in('all','far'):
        prev={};fs=glob.glob(R+'data/vista/*.bin');[prev.update(old(f)) for f in fs];S=near(FX,FY,19800);print('far files',len(S),flush=True);t=0
        for i,(a,b) in enumerate(S):
            if not os.path.exists(f'{R}data/vista/{a}_{b}.bin.new'):t+=far(a,b,prev)[0]
            if i%25==0:print(i,round(t/1e6,1),'MB',flush=True)
        for f in glob.glob(R+'data/vista/*.bin.new'):os.replace(f,f[:-4])
        print('far done',t/1e6)
    if WHAT in('all','hz'):
        S=near(1,1,181000);print('hz files',len(S),flush=True);t=sum(hz(*q)[0] for q in S);print('hz done',t/1e6)
