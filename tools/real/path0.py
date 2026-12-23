# align the new centreline with the game's mile numbering
import json,gzip,numpy as np,pickle,math
from scipy.spatial import cKDTree
R='/home/claude/appalachiantrail/';T=json.load(open(R+'data/trail.json'));n=T['n']
d=np.frombuffer(gzip.decompress(open(R+'data/path.dat','rb').read()),np.int16).astype(np.int64)
la=(T['base'][0]+np.cumsum(d[:n]))/1e6;lo=(T['base'][1]+np.cumsum(d[n:2*n]))/1e6
P=pickle.load(open('path.pkl','rb'));KY=110950.
seg=np.hypot(np.diff(P[:,0])*111320*np.cos(np.radians(P[:-1,1])),np.diff(P[:,1])*KY)
P=P[np.r_[True,seg>.01]];seg=np.hypot(np.diff(P[:,0])*111320*np.cos(np.radians(P[:-1,1])),np.diff(P[:,1])*KY)
print('big jumps',[(round(float(s)),i) for i,s in enumerate(seg) if s>150])
arc=np.r_[0,np.cumsum(seg)]
su=np.hypot((P[:,0]-P[-1,0])*77500,(P[:,1]-P[-1,1])*KY);end=int(np.argmax((su<8)&(arc>2100*1609.344)));P=P[:end+1];arc=arc[:end+1]
ds=np.arange(0,arc[-1],2.);D=np.c_[np.interp(ds,arc,P[:,0]),np.interp(ds,arc,P[:,1])]
sc=lambda x,y:np.c_[x*111320*np.cos(np.radians(y)),y*KY]
# monotone match: search near the running position
A=sc(lo,la);B=sc(D[:,0],D[:,1]);# scale differs with lat, both use own lat: fine locally
j=0;m=np.zeros(n);dist=np.zeros(n)
for i in range(n):
    a=max(0,j-30);b=min(len(B),j+60);q=((B[a:b]-A[i])**2).sum(1);k=int(q.argmin())
    if q[k]>60**2:
        a=max(0,j-200);b=min(len(B),j+4000);q=((B[a:b]-A[i])**2).sum(1);k=int(q.argmin())
    j=a+k if q[k]<200**2 else min(j+10,len(B)-1);m[i]=ds[j];dist[i]=math.sqrt(q[k])
m=np.maximum.accumulate(m)
print('new len mi',arc[-1]/1609.344,'end match',m[-1]/1609.344,'old-new dist: med',np.median(dist),'p99',np.percentile(dist,99),'>25m miles',(dist>25).sum()*20/1609)
bad=np.where(dist>25)[0]
if len(bad):
    g=np.split(bad,np.where(np.diff(bad)>50)[0]+1);print([(round(x[0]*20/1609.344,1),round(x[-1]*20/1609.344,1),round(dist[x].max())) for x in g][:40])
np.savez('align.npz',P=P,arc=arc,m=m,dist=dist)
