"""individual crowns from the 1 m canopy height map + their colour in NAIP aerial photos. usage: trees.py part nparts [segments]"""
import sys;sys.path.insert(0,'/home/claude/src')
import cog,os,json,time,math,threading,numpy as np,requests,cv2
from numba import njit
from scipy.spatial import cKDTree
part,np_=int(sys.argv[1]),int(sys.argv[2]);only=[int(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 else None
z=np.load('align.npz');P,arc=z['P'],z['arc'];KY=110950.;SEG=1000.;N=int(np.ceil(arc[-1]/SEG));os.makedirs('tr',exist_ok=True);RAD=60.
R=6378137.;Z=32768*2**10;PX=2*math.pi*R/Z
def merc(lo,la):return (np.asarray(lo)+180)/360*Z,(1-np.arcsinh(np.tan(np.radians(la)))/math.pi)/2*Z
def unm(x,y):return x/Z*360-180,np.degrees(np.arctan(np.sinh(math.pi*(1-2*y/Z))))
def qk(tx,ty,z=10):return ''.join(str(((tx>>(z-1-i))&1)+2*((ty>>(z-1-i))&1)) for i in range(z))
CH={}
def chm(tx,ty):
    k=qk(tx,ty)
    if k not in CH:
        try:CH[k]=cog.Cog('https://dataforgood-fb-data.s3.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3/chm/'+k+'.tif')
        except FileNotFoundError:CH[k]=None
    return CH[k]
def canopy(x0,y0,w,h):
    out=np.zeros((h,w),np.uint8);jobs=[]
    for by in range(y0//512,(y0+h-1)//512+1):
        for bx in range(x0//512,(x0+w-1)//512+1):
            c=chm(bx//64,by//64)
            if c:jobs.append((c,bx,by,(by%64)*c.nx+bx%64))
    for (c,bx,by,i),b in zip(jobs,cog.POOL.map(lambda j:j[0].block(j[3]),jobs)):
        if b is None:continue
        b=b.reshape(512,512);X=bx*512-x0;Y=by*512-y0
        a,e=max(X,0),min(X+512,w);f,g=max(Y,0),min(Y+512,h);out[f:g,a:e]=b[f-Y:g-Y,a-X:e-X]
    out[out>70]=0
    return out
@njit(cache=True)
def peakb(B,H,M,px):
    h,w=B.shape;o=[]
    for y in range(h):
        for x in range(w):
            if not M[y,x] or H[y,x]<2.5:continue
            v=B[y,x]
            if v<=0:continue
            r=min(max(1.0+0.07*H[y,x],1.2),3.0)/px;ri=int(math.ceil(r));ok=True
            for j in range(-ri,ri+1):
                Y=y+j
                if Y<0 or Y>=h:continue
                for i in range(-ri,ri+1):
                    X=x+i
                    if X<0 or X>=w or i*i+j*j>r*r or(i==0 and j==0):continue
                    q=B[Y,X]
                    if q>v or(q==v and(j<0 or(j==0 and i<0))):ok=False;break
                if not ok:break
            if ok:o.append((x,y,v))
    return o
@njit(cache=True)
def peaks(H,M,px):
    h,w=H.shape;o=[]
    for y in range(h):
        for x in range(w):
            v=H[y,x]
            if v<2.5 or not M[y,x]:continue
            r=min(max(1.0+0.085*v,1.3),3.6)/px;ri=int(math.ceil(r));ok=True
            for j in range(-ri,ri+1):
                Y=y+j
                if Y<0 or Y>=h:continue
                for i in range(-ri,ri+1):
                    X=x+i
                    if X<0 or X>=w or i*i+j*j>r*r or(i==0 and j==0):continue
                    q=H[Y,X]
                    if q>v or(q==v and(j<0 or(j==0 and i<0))):ok=False;break
                if not ok:break
            if ok:o.append((x,y,v))
    return o
TK=[None,0]
def token():
    if time.time()-TK[1]>1500:
        TK[0]=requests.get('https://planetarycomputer.microsoft.com/api/sas/v1/token/naip',timeout=60).json()['token'];TK[1]=time.time()
    return TK[0]
NC={}
def naip(lo,la):
    bb=[float(lo.min()),float(la.min()),float(lo.max()),float(la.max())]
    for t in range(5):
        try:
            d=requests.post('https://planetarycomputer.microsoft.com/api/stac/v1/search',json={"collections":["naip"],"bbox":bb,"limit":60},timeout=60);fs=d.json()['features'];break
        except Exception:time.sleep(2**t)
    else:fs=[]
    def score(f):
        y,m=int(f['properties']['datetime'][:4]),int(f['properties']['datetime'][5:7])
        return (m in(5,6,7,8,9,10),y>=2016,(f['properties'].get('gsd') or 1)<.7,m in(5,6,7,8,9),y)
    fs.sort(key=score,reverse=True);out=np.full((len(lo),4),np.nan,np.float32);dt=[]
    for f in fs:
        w=np.where(np.isnan(out[:,0]))[0]
        if not len(w):break
        b=f['bbox']
        if not((lo[w]>b[0])&(lo[w]<b[2])&(la[w]>b[1])&(la[w]<b[3])).any():continue
        u=f['assets']['image']['href']
        try:
            if u not in NC:
                if len(NC)>12:NC.clear()
                gs=f['properties'].get('gsd') or 1;NC[u]=cog.Cog(u+'?'+token(),level=(1 if gs<.45 else 0),head=524288)
            c=NC[u];c.url=u+'?'+token();v=c.sample(lo[w],la[w],near=True)
        except Exception as e:
            print('naip',u[-40:],repr(e)[:120],flush=True);continue
        g=np.isfinite(v[:,0])&(v.sum(1)>0)
        if g.any():out[w[g]]=v[g][:,:4];dt.append(f['properties']['datetime'][:10])
        c.cache.clear()
    return out,sorted(set(dt))
def run(k):
    fn=f'tr/{k:05d}.npz'
    if os.path.exists(fn) and not only:return
    t0=time.time();s=np.arange(k*SEG,min((k+1)*SEG,arc[-1])+.01,4.)
    if len(s)<2:return
    s2=np.arange(max(0,k*SEG-160),min((k+1)*SEG+160,arc[-1]),4.);lo=np.interp(s2,arc,P[:,0]);la=np.interp(s2,arc,P[:,1])
    X,Y=merc(lo,la);m=PX*math.cos(math.radians(la.mean()));rp=RAD/m;pad=int(rp+6)
    x0,y0=int(X.min())-pad,int(Y.min())-pad;w,h=int(X.max())+pad-x0,int(Y.max())+pad-y0
    C=canopy(x0,y0,w,h);M=np.zeros((h,w),np.uint8);i0=(s2>=s[0]-.1)&(s2<=s[-1]+.1)
    # each pixel belongs to its nearest station, so neighbouring pieces do not repeat trees
    line=np.c_[X-x0,Y-y0];cv2.polylines(M,[np.round(line).astype(np.int32)],False,1,int(2*rp));yy,xx=np.nonzero(M)
    T=cKDTree(line);d,i=T.query(np.c_[xx,yy],workers=1);ok=(d<rp)&i0[i]&~((s2[i]>=s[-1]-.1)&(s[-1]<arc[-1]-5));M[:]=0;M[yy[ok],xx[ok]]=1
    G=.6/m;gw,gh=int(w/G),int(h/G)                    # work on a 0.6 m grid
    mx,my=np.meshgrid(np.arange(gw,dtype=np.float32)*G,np.arange(gh,dtype=np.float32)*G)
    M6=cv2.remap(M,mx,my,cv2.INTER_NEAREST);H6=cv2.remap(cv2.GaussianBlur(C,(0,0),.8).astype(np.float32),mx,my,cv2.INTER_LINEAR)
    W6=cv2.dilate(M6,np.ones((9,9),np.uint8));yy,xx=np.nonzero(W6);lo6,la6=unm(xx*G+x0+.5,yy*G+y0+.5)
    V,dt=naip(lo6,la6);V=np.nan_to_num(V);I=np.zeros((gh,gw,4),np.float32);I[yy,xx]=V
    B=.6*I[:,:,3]+.4*I[:,:,1];s1=cv2.GaussianBlur(B,(0,0),1.3);s2_=cv2.GaussianBlur(B,(0,0),2.1);t=np.clip((H6-9)/12,0,1);B=s1*(1-t)+s2_*t
    pk=np.array(peakb(B,H6,M6,.6),np.float32).reshape(-1,3);px,py=pk[:,0].astype(int),pk[:,1].astype(int)
    tl,ta=unm(pk[:,0].astype(np.float64)*G+x0+.5,pk[:,1].astype(np.float64)*G+y0+.5);n=len(tl);hh=H6[py,px] if n else np.zeros(0)
    J=cv2.boxFilter(I,-1,(3,3));col=J[py,px]
    gy,gx=np.nonzero(M[4::8,4::8]);cl,ca=unm(gx*8+4.+x0,gy*8+4.+y0)
    op=cv2.boxFilter((C<2).astype(np.float32),-1,(8,8))[4::8,4::8][gy,gx];mh=cv2.boxFilter(C.astype(np.float32),-1,(8,8))[4::8,4::8][gy,gx]
    K=cv2.boxFilter(I,-1,(13,13));qx=np.clip(((gx*8+4)/G).astype(int),0,gw-1);qy=np.clip(((gy*8+4)/G).astype(int),0,gh-1);cc=K[qy,qx]
    np.savez_compressed(fn+'.tmp.npz',lon=tl,lat=ta,h=np.round(hh).astype(np.uint8),col=col.astype(np.uint8),clon=cl,clat=ca,open=(op*255).astype(np.uint8),mh=mh.astype(np.uint8),ccol=cc.astype(np.uint8),dates=dt);os.replace(fn+'.tmp.npz',fn)
    if k%50<np_ or only:print(k,'trees',n,'h50',np.median(hh) if n else 0,'open',round(float(op.mean()),2),dt,round(time.time()-t0,1),'s',round(cog.STAT['b']/1e6),'MB',flush=True)
if __name__=='__main__':
    L=only or list(range(part,N,np_))
    for k in L:
        for t in range(3):
            try:run(k);break
            except Exception as e:print('ERR',k,repr(e)[:200],flush=True);time.sleep(3)
