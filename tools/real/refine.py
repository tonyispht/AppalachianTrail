"""settle the GPS line onto the tread seen in the lidar, then sample the path every 5 m of published distance"""
import numpy as np,json,os,sys
from numba import njit
from scipy.ndimage import gaussian_filter1d
z=np.load('align.npz');P,arc,m=z['P'],z['arc'],z['m'];KY=110950.
@njit(cache=True)
def dp(H,OFF,wo,wd,wg,wb):
    # H stations x offsets heights. Cost: stay near GPS, turn little, climb smoothly, prefer the flat bench cut across a slope
    n,k=H.shape;C=np.full((n,k),1e18);B=np.zeros((n,k),np.int16);R=3
    U=np.zeros((n,k))
    for i in range(n):
        for j in range(k):
            a=max(j-1,0);b=min(j+1,k-1);c=max(j-4,0);d=min(j+4,k-1)
            loc=abs(H[i,b]-H[i,a])/(b-a);wide=abs(H[i,d]-H[i,c])/(d-c)
            U[i,j]=wo*(OFF[j]/5)**2+wb*(loc-wide)*min(1.,wide*4)+wb*.35*loc
    for j in range(k):C[0,j]=U[0,j]
    for i in range(1,n):
        for j in range(k):
            for q in range(max(0,j-R),min(k,j+R+1)):
                dh=H[i,j]-H[i-1,q];v=C[i-1,q]+wd*(j-q)**2+wg*dh*dh
                if v<C[i,j]:C[i,j]=v;B[i,j]=q
            C[i,j]+=U[i,j]
    o=np.zeros(n,np.int64);o[n-1]=C[n-1].argmin()
    for i in range(n-1,0,-1):o[i-1]=B[i,o[i]]
    return o
if __name__=='__main__':
    N=len([f for f in os.listdir('lid') if f.endswith('.npz') and 'tmp' not in f]);S=[];H=[]
    for k in range(N):
        d=np.load(f'lid/{k:05d}.npz');S.append(d['s'][:-1] if k<N-1 else d['s']);H.append(d['rib'][:len(S[-1])])
    S=np.concatenate(S);H=np.concatenate(H).astype(np.float64);print('stations',len(S),'nan',np.isnan(H).sum(),'mono',(np.diff(S)>0).all())
    for i in range(1,len(H)):
        if np.isnan(H[i]).any():H[i]=np.where(np.isnan(H[i]),H[i-1],H[i])
    OFF=np.arange(-10,11.);o=dp(H,OFF,.6,.35,1.2,2.2)
    off=gaussian_filter1d(OFF[o],3.0);print('offset m: mean',off.mean(),'median |.|',np.median(abs(off)),'p95',np.percentile(abs(off),95))
    jj=np.clip(off+10,0,19.999);j0=jj.astype(int);f=jj-j0;ix=np.arange(len(S));h=H[ix,j0]*(1-f)+H[ix,j0+1]*f
    h0=H[:,10];g=lambda a,s:np.abs(np.diff(gaussian_filter1d(a,s)))/2
    for nm,a in(('gps',h0),('tread',h)):
        q=gaussian_filter1d(a,1.5);d=np.diff(q);print(nm,'climb ft',round(d[d>0].sum()*3.28084),'p50/p95/p99/max grade',np.round(np.percentile(abs(d)/2,[50,95,99,99.9]),3))
    lo=np.interp(S,arc,P[:,0]);la=np.interp(S,arc,P[:,1]);kx=111320*np.cos(np.radians(la))
    a=np.maximum(np.arange(len(S))-3,0);b=np.minimum(np.arange(len(S))+3,len(S)-1);dx=(lo[b]-lo[a])*kx;dy=(la[b]-la[a])*KY;L=np.hypot(dx,dy)+1e-9
    X=lo+dy/L*off/kx;Y=la-dx/L*off/KY
    # roughness of the ground beside the path (boulders, ledges): what is left after a 5 m smoothing
    from scipy.ndimage import uniform_filter
    rough=np.sqrt(np.maximum(0,uniform_filter((H-uniform_filter(H,5))**2,(11,11))[:,10]))
    np.savez('fine.npz',S=S,lon=X,lat=Y,h=h,off=off,rough=rough,hr=H[:,10])
