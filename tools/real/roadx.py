import duckdb,json,math,numpy as np,collections
from shapely import wkt
from shapely.geometry import LineString,Point
from shapely.strtree import STRtree
MI=1609.344;KY=110950.;G=np.load('gpath.npz');s,X,Y=G['s'],G['lon'],G['lat'];K=200;L=[LineString(np.c_[X[i:i+K+1],Y[i:i+K+1]]) for i in range(0,len(s)-1,K)];tr=STRtree(L)
B=json.load(open('/home/claude/appalachiantrail/data/features.json'))['bridges']
rows=duckdb.sql("select subtype,class,nm,routes,road_surface,wkt from 'seg.parquet' where (subtype='road' and class not in ('path','footway','steps','cycleway','bridleway','pedestrian')) or subtype='rail'").fetchall();print(len(rows))
geo=[(r,wkt.loads(r[5])) for r in rows];RT=STRtree([g for _,g in geo]);out=[]
for r,g in geo:
    for i in tr.query(g):
        I=L[i].intersection(g)
        if I.is_empty:continue
        for p in getattr(I,'geoms',[I]):
            c=p.centroid;a=i*K;j=a+int(np.argmin((X[a:a+K+1]-c.x)**2*.6+(Y[a:a+K+1]-c.y)**2))
            u=np.array([X[min(j+2,len(X)-1)]-X[max(0,j-2)],Y[min(j+2,len(X)-1)]-Y[max(0,j-2)]])*[.77,1];q=np.array(g.coords);k=int(np.argmin((q[:,0]-c.x)**2*.6+(q[:,1]-c.y)**2));v=(q[min(k+1,len(q)-1)]-q[max(0,k-1)])*[.77,1];ang=abs(math.degrees(math.asin(np.clip((u[0]*v[1]-u[1]*v[0])/(np.hypot(*u)*np.hypot(*v)+1e-15),-1,1))))
            ref=''
            try:ref=(r[3][0].get('ref') or '') if r[3] else ''
            except Exception:pass
            su=''
            try:su=(r[4][0].get('value') or '') if r[4] else ''
            except Exception:pass
            out.append(dict(m=s[j]/MI,n=r[2] or ref or '',c=r[1] if r[0]=='road' else 'rail',su=su,g=g,ang=ang,ll=(c.y,c.x),len=p.length*1e5))
out.sort(key=lambda o:o['m']);R=dict(motorway=9,trunk=8,primary=7,secondary=6,tertiary=5,unclassified=4,residential=4,living_street=3,unknown=1,track=2,service=2,rail=8)
res=[]
for o in out:                                   # one crossing per place: dual carriageways, doubled lines and road walks collapse to one
    if res and o['m']-res[-1]['m']<.018:
        if (R.get(o['c'],1),bool(o['n']))>(R.get(res[-1]['c'],1),bool(res[-1]['n'])):res[-1]=o
        continue
    res.append(o)
def near(la,lo,r=300):
    P=Point(lo,la).buffer(r/KY);o=[]
    for i in RT.query(P):
        q,g=geo[i]
        if q[0]!='road' or not g.intersects(P):continue
        I=g.intersection(P)
        for l in getattr(I,'geoms',[I]):
            if l.geom_type!='LineString' or l.length<3e-5:continue
            l=l.simplify(8e-6);ref=''
            try:ref=(q[3][0].get('ref') or '') if q[3] else ''
            except Exception:pass
            o.append(dict(n=q[2] or ref or '',c=q[1],p=[[round(b,6),round(a,6)] for a,b in l.coords]))
    return o
F=[]
for o in res:
    br=[b for b in B if abs(b[0]-o['m'])*1609<max(25,b[2]/2+12)]
    unp=o['su'] in('unpaved','gravel','dirt') or (not o['su'] and o['c'] in('track','service','unknown'))
    F.append(dict(m=round(o['m'],3),n=o['n'],c=o['c'],u=1 if unp else 0,b=1 if br and (br[0][8]==4 or o['c'] in('motorway','trunk','rail')) else 0,w=near(*o['ll'])))
print(len(out),len(F),collections.Counter(f['c'] for f in F),'unpaved',sum(f['u'] for f in F),'under/over',sum(f['b'] for f in F),'bytes',len(json.dumps(F)))
json.dump(F,open('osmroads.json','w'),separators=(',',':'))
json.dump([[f['m'],f['n'],f['c'],f['u'],f['b']] for f in F],open('roadlist.json','w'),separators=(',',':'))
print([(f['m'],f['n'],f['c'],f['u']) for f in F[:14]]);print([(f['m'],f['n'],f['b']) for f in F if f['c'] in('motorway','rail')][:40])
