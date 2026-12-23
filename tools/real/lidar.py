"""1 m lidar along the whole trail: ribbon across the path + 3 m grid tiles. usage: lidar.py part nparts [segments]"""
import sys;sys.path.insert(0,'/home/claude/src')
import cog,os,re,json,time,numpy as np
from pyproj import Transformer
from scipy.spatial import cKDTree
part,np_=int(sys.argv[1]),int(sys.argv[2]);only=[int(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 else None
z=np.load('align.npz');P,arc=z['P'],z['arc'];KY=110950.
SEG=2000.;N=int(np.ceil(arc[-1]/SEG));os.makedirs('lid',exist_ok=True)
DLA,DLO,T=0.000027,0.000036,16;RAD=70.
idx={}
for t in json.load(open('tiles1m.json')):
    m=re.search(r'USGS_(?:1[Mm]_(\d\d)|one_meter|1m)_x(\d+)y(\d+)_(.*)\.tif',t)
    pr=t.split('/')[4];ys=[int(y) for y in re.findall(r'20\d\d',pr)]+[2000+int(y) for y in re.findall(r'_[A-D](\d\d)(?:_|$)',pr)]
    idx.setdefault((int(m[2]),int(m[3])),[]).append((max(ys) if ys else 2010,m[1],t))
tr={q:Transformer.from_crs(4326,26900+q,always_xy=True) for q in(16,17,18,19)}
CG={}
def getc(t):
    if t not in CG:
        if len(CG)>14:
            for k in list(CG)[:7]:del CG[k]
        try:CG[t]=cog.Cog('https://prd-tnm.s3.amazonaws.com/'+t)
        except FileNotFoundError:CG[t]=None
    return CG[t]
def heights(lo,la):
    out=np.full(len(lo),np.nan,np.float32);src=np.full(len(lo),-1,np.int16);used=[];cand={}
    cz=int((lo.mean()+180)//6)+1
    for q in(cz,cz-1,cz+1):
        if q not in tr:continue
        x,y=tr[q].transform(lo,la);ex=np.floor(x/1e4).astype(int);ny=np.ceil(y/1e4).astype(int)
        for a,b in {(a,b) for a,b in zip(ex[::7],ny[::7])}:
            for yr,zz,t in idx.get((a,b),[]):
                if zz is None or int(zz)==q:cand.setdefault((yr+(0 if q==cz else -.5),t),q)
    for (yr,t),q in sorted(cand.items(),reverse=True):
        w=np.where(np.isnan(out))[0]
        if not len(w):break
        c=getc(t)
        if c is None or c.epsg!=26900+q:continue
        v=c.sample(lo[w],la[w]);g=~np.isnan(v)
        if g.any():out[w[g]]=v[g];src[w[g]]=len(used);used.append(t.split('/')[4])
        c.cache.clear() if len(c.cache)>60 else None
    w=np.where(np.isnan(out))[0]
    if len(w):
        nm=f'n{int(np.ceil(la[w].mean()))}w{int(np.ceil(-lo[w].mean())):03d}'
        t='StagedProducts/Elevation/13/TIFF/current/%s/USGS_13_%s.tif'%(nm,nm);c=getc(t)
        out[w]=c.sample(lo[w],la[w]);used.append('10m:'+str(len(w)))
    return out,used
for k in (only or range(part,N,np_)):
    fn=f'lid/{k:05d}.npz'
    if os.path.exists(fn) and not only:continue
    t0=time.time();b0=cog.STAT['b']
    s=np.arange(k*SEG,min((k+1)*SEG,arc[-1])+.01,2.)
    f=lambda u:(np.interp(u,arc,P[:,0]),np.interp(u,arc,P[:,1]))
    lo,la=f(s);kx=111320*np.cos(np.radians(la.mean()))
    a=f(np.maximum(s-6,0));b=f(np.minimum(s+6,arc[-1]))
    dx,dy=(b[0]-a[0])*kx,(b[1]-a[1])*KY;L=np.hypot(dx,dy)+1e-9;rx,ry=dy/L,-dx/L        # to the right of travel
    off=np.arange(-10,11.)
    RL=(lo[:,None]+rx[:,None]*off/kx).ravel();RA=(la[:,None]+ry[:,None]*off/KY).ravel()
    # grid tiles near this piece
    gx,gy=lo/(DLO*T),la/(DLA*T);want=set();rxn=int(RAD/(DLO*T*kx))+1;ryn=int(RAD/(DLA*T*KY))+1
    tw,th=DLO*T*kx,DLA*T*KY
    for i in range(0,len(s),6):
        ix,iy=int(np.floor(gx[i])),int(np.floor(gy[i]))
        for p in range(-rxn,rxn+1):
            for q in range(-ryn,ryn+1):
                ddx=max(ix+p-gx[i],0,gx[i]-ix-p-1)*tw;ddy=max(iy+q-gy[i],0,gy[i]-iy-q-1)*th
                if ddx*ddx+ddy*ddy<=RAD*RAD:want.add((ix+p,iy+q))
    want=np.array(sorted(want),np.int32);o=np.arange(T);X,Y=np.meshgrid(o,o)
    GL=((want[:,0,None]*T+X.ravel())*DLO).ravel();GA=((want[:,1,None]*T+Y.ravel())*DLA).ravel()
    e=.75;AL=np.concatenate([RL]+[GL+i*e/kx for i in(-1,1) for j in(-1,1)]);AA=np.concatenate([RA]+[GA+j*e/KY for i in(-1,1) for j in(-1,1)])
    h,used=heights(AL,AA)
    rib=h[:len(RL)].reshape(len(s),21);g=h[len(RL):].reshape(4,len(want),T,T).mean(0)
    np.savez(fn+'.tmp.npz',s=s,rib=rib,want=want,g=g.astype(np.float32),used=used);os.replace(fn+'.tmp.npz',fn)
    print(k,len(want),used,'nan',int(np.isnan(h).sum()),round(time.time()-t0,1),'s',round((cog.STAT['b']-b0)/1e6),'MB',flush=True)
