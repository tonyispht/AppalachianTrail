import json,numpy as np,math
from shapely.geometry import LineString,shape,Point
from shapely.strtree import STRtree
from scipy.ndimage import gaussian_filter1d
MI=1609.344;KY=110950.
d=np.load('fine.npz');S,X,Y=d['S'],d['lon'],d['lat']
a=np.load('align.npz');T=json.load(open('/home/claude/appalachiantrail/data/trail.json'));m=a['m'];n=len(m);ps=np.arange(n)*20.
ms=gaussian_filter1d(np.maximum.accumulate(m),4);ms=np.maximum.accumulate(ms+np.arange(n)*1e-6);ms[0]=0;ms[-1]=S[-1]
def arc2s(u):return np.interp(u,ms,ps)
def s2arc(s):return np.interp(s,ps,ms)
np.savez('miles.npz',ps=ps,ms=ms)
if __name__=='__main__':
    # path in pieces of 2 km for the search
    K=1000;L=[LineString(np.c_[X[i:i+K+1:2],Y[i:i+K+1:2]]) for i in range(0,len(X)-1,K)];tr=STRtree(L);out=[];q={}
    for f in json.load(open('flow.json')):
        p=f['properties'];g=shape(f['geometry']);q[p.get('featuretypelabel')]=q.get(p.get('featuretypelabel'),0)+1
        for i in tr.query(g):
            I=L[i].intersection(g)
            if I.is_empty:continue
            for pt in (getattr(I,'geoms',[I])):
                c=pt.centroid;k0=i*K;kk=k0+int(np.argmin((X[k0:k0+K+1]-c.x)**2*.6+(Y[k0:k0+K+1]-c.y)**2))
                out.append((float(arc2s(S[kk])),p,g,kk))
    print(q,len(out));print({k:v for k,v in out[5][1].items()} )
    out.sort(key=lambda o:o[0]);res=[]
    for s,p,g,kk in out:
        nm=p.get('gnisidlabel') or '';r=dict(m=round(s/MI,3),n=nm,o=p.get('streamorder') or 0,k=p.get('featuretypelabel') or '',d=p.get('flowdirectionlabel'))
        if res and s/MI-res[-1]['m']<.012:
            if r['o']>res[-1]['o'] or (nm and not res[-1]['n']):res[-1].update(n=nm or res[-1]['n'],o=max(r['o'],res[-1]['o']))
            continue
        # direction of flow relative to the trail
        cs=np.array(LineString(g.geoms[0].coords if g.geom_type.startswith('Multi') else g.coords).coords)[:,:2];j=int(np.argmin((cs[:,0]-X[kk])**2*.6+(cs[:,1]-Y[kk])**2));u,v=cs[max(0,j-1)],cs[min(len(cs)-1,j+1)];r['h']=round(math.degrees(math.atan2((v[0]-u[0])*math.cos(math.radians(Y[kk])),v[1]-u[1]))%360)
        res.append(r)
    json.dump(res,open('creeks.json','w'));print('crossings',len(res),'named',sum(1 for r in res if r['n']));print(res[:14])
