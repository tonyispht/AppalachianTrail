#!/usr/bin/env python3
"""Step 2: chain the NPS centerline segments into one line running north from Springer.
Usage: python3 -I tools/chain.py CACHE_DIR"""
import json, math, pickle, sys
import numpy as np
from scipy.spatial import cKDTree
segs=[]
for f in json.load(open(sys.argv[1] + '/center.json')):
    g=f['geometry']
    parts=[g['coordinates']] if g['type']=='LineString' else g['coordinates']
    for p in parts: segs.append(np.array(p)[:,:2])
def xy(a): return np.c_[a[:,0]*math.cos(math.radians(39))*111320,a[:,1]*110900]
S=[xy(s) for s in segs]
ends=np.array([p for s in S for p in (s[0],s[-1])])
T=cKDTree(ends)
used=[False]*len(segs)
start=xy(np.array([[-84.1938193,34.6266185]]))[0]
cur=start;path=[];gaps=[]
while True:
    k=16;found=None
    while True:
        d,i=T.query(cur,k=k)
        cand=[(dd,ii) for dd,ii in zip(d,i) if ii<len(ends) and not used[ii//2]]
        if cand: found=cand[0];break
        if k>=len(ends):break
        k*=4
    if not found or found[0]>3000: break
    dd,ii=found;s=ii//2;used[s]=True
    pts=S[s] if ii%2==0 else S[s][::-1]
    ll=segs[s] if ii%2==0 else segs[s][::-1]
    if dd>30: gaps.append((round(dd),len(path)))
    path.extend(ll.tolist());cur=pts[-1]
P=np.array(path);X=xy(P)
step=np.hypot(*np.diff(X,axis=0).T)
print('segs',sum(used),len(segs),'miles',step.sum()/1609.34,'gaps',len(gaps),sorted(gaps,reverse=True)[:15],'end',P[-1])
pickle.dump(P,open(sys.argv[1] + '/path.pkl','wb'))
