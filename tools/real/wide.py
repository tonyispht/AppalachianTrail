"""land beyond the corridor: 22 m cells to 1.4 km (height, canopy height, land cover) and 110 m cells to 13 km (height, land cover)"""
import sys;sys.path.insert(0,'/home/claude/src')
import cog,numpy as np,math,time,os
z=np.load('align.npz');P,arc=z['P'],z['arc'];KY=110950.;s=np.arange(0,arc[-1],150.);lo=np.interp(s,arc,P[:,0]);la=np.interp(s,arc,P[:,1])
def want(dla,dlo,T,rad):
    W=set();tw=dlo*T;th=dla*T
    for x,y in zip(lo,la):
        kx=111320*math.cos(math.radians(y));rx=int(rad/(tw*kx))+1;ry=int(rad/(th*KY))+1;gx=x/tw;gy=y/th;ix=math.floor(gx);iy=math.floor(gy)
        for a in range(-rx,rx+1):
            for b in range(-ry,ry+1):
                dx=max(ix+a-gx,0,gx-ix-a-1)*tw*kx;dy=max(iy+b-gy,0,gy-iy-b-1)*th*KY
                if dx*dx+dy*dy<=rad*rad:W.add((ix+a,iy+b))
    return np.array(sorted(W),np.int32)
def grid(w,dla,dlo,T):
    o=np.arange(T);X,Y=np.meshgrid(o,o);return ((w[:,0,None]*T+X.ravel())*dlo).ravel(),((w[:,1,None]*T+Y.ravel())*dla).ravel()
def bytile(LO,LA,key,openf,near=False,ch=400000):
    out=np.full(len(LO),np.nan,np.float32);k=key(LO,LA);o=np.argsort(k,kind='stable');ks=k[o];st=np.r_[0,np.where(ks[1:]!=ks[:-1])[0]+1,len(ks)]
    for a,b in zip(st[:-1],st[1:]):
        try:c=openf(ks[a])
        except FileNotFoundError:print('none',ks[a]);continue
        ii=o[a:b];ii=ii[np.lexsort((LO[ii],np.round(LA[ii],2)))]
        for q in range(0,len(ii),ch):
            out[ii[q:q+ch]]=c.sample(LO[ii[q:q+ch]],LA[ii[q:q+ch]],near=near);c.cache.clear()
    return out
def dem(level):
    def key(LO,LA):return (np.ceil(LA).astype(int)*1000+np.ceil(-LO).astype(int))
    def op(k):
        n='n%dw%03d'%(k//1000,k%1000);return cog.Cog(f'https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/{n}/USGS_13_{n}.tif',level=level)
    return key,op
def wc(level):
    def key(LO,LA):return (np.floor(LA/3).astype(int)*3)*1000+(-np.floor(LO/3).astype(int)*3)
    def op(k):return cog.Cog('https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N%02dW%03d_Map.tif'%(k//1000,k%1000),level=level)
    return key,op
def fill(h):
    b=np.isnan(h);print('nan share',b.mean());h[b]=0;return h
t=time.time()
w=want(.0002,.00026,16,1400.);LO,LA=grid(w,.0002,.00026,16);print('mid',len(w),len(LO),flush=True)
h=fill(bytile(LO,LA,*dem(1)));print('h',time.time()-t,flush=True)
Z=2**7
def qk(LO,LA):
    x=((LO+180)/360*Z).astype(int);y=((1-np.arcsinh(np.tan(np.radians(LA)))/np.pi)/2*Z).astype(int);return x*1000+y
def oq(k):
    tx,ty=k//1000,k%1000;q=''.join(str(((tx>>(6-i))&1)+2*((ty>>(6-i))&1)) for i in range(7));return cog.Cog('https://dataforgood-fb-data.s3.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3_10m_p95/chm/'+q+'.tif')
c=bytile(LO,LA,qk,oq,near=True);c=np.where(np.isnan(c)|(c>70),0,c);print('c',time.time()-t,flush=True)
k=bytile(LO,LA,*wc(1),near=True);k=np.nan_to_num(k)
np.savez_compressed('mid.npz',w=w,h=h.reshape(-1,16,16),c=c.astype(np.uint8).reshape(-1,16,16),k=k.astype(np.uint8).reshape(-1,16,16));print('mid done',time.time()-t,flush=True)
w=want(.001,.0013,50,13000.);LO,LA=grid(w,.001,.0013,50);print('far',len(w),len(LO),flush=True)
h=fill(bytile(LO,LA,*dem(3)));k=np.nan_to_num(bytile(LO,LA,*wc(3),near=True))
np.savez_compressed('far.npz',w=w,h=h.reshape(-1,50,50),k=k.astype(np.uint8).reshape(-1,50,50));print('done',time.time()-t,round(cog.STAT['b']/1e6),'MB')
