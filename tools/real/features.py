"""things on the trail at their surveyed places -> data/features.json"""
import json,math,re,sys,numpy as np
sys.path.insert(0,'/home/claude/src')
from scipy.spatial import cKDTree
R='/home/claude/appalachiantrail/';MI=1609.344;KY=110950.
G=np.load('gpath.npz');s,X,Y=G['s'],G['lon'],G['lat'];tr=cKDTree(np.c_[X*.77,Y])
def snap(lo,la):
    d,i=tr.query([lo*.77,la]);a=max(0,i-2);b=min(len(s)-1,i+2);kx=111320*math.cos(math.radians(la));dx=(X[b]-X[a])*kx;dy=(Y[b]-Y[a])*KY;ex=(lo-X[i])*kx;ey=(la-Y[i])*KY
    side=1 if dy*ex-dx*ey>0 else -1;return s[i]/MI,math.hypot(ex,ey),side
def pt(f):return f['geometry']['coordinates'][:2] if f.get('geometry') else None
out={}
I=lambda p,k,d:int(p[k]) if str(p.get(k)).isdigit() else d
# bridges the hiker walks over
B=[]
for f in json.load(open('bridges.json')):
    if not pt(f):continue
    m,d,_=snap(*pt(f));p=f['properties'];L=(p.get('Length__fe') or 0)*.3048;W=(p.get('Width__fee') or 0)*.3048
    if d>40 or p['Status']!='Official A.T. Bridge':continue
    B.append([round(m,3),p['Name'],round(L or 6,1),round(min(max(W or .9,.4),4),1),I(p,'Super_Stru',3),I(p,'Railings',0),I(p,'Type',3),I(p,'Deck_Mater',4),I(p,'Crossing',5)])
B.sort();out['bridges']=B
C=json.load(open('creeks.json'));cr=[]
for c in C:
    if c['k'] in('Waterbody Connector','Hydro Unenforced Connector'):continue
    near=[b for b in B if abs(b[0]-c['m'])<.03]
    cr.append([c['m'],c['n'],int(c['o'] or 1),c['h'],1 if near else 0])
out['creeks']=cr
# shelters: which side of the trail, and how far off it
T=json.load(open(R+'data/trail.json'));norm=lambda n:re.sub(r'[^a-z]','',re.sub(r'\b(shelter|shelters|lean-to|lean-tos|hut|campsite|cabin|lodge|the|\d)\b',' ',n.lower().replace('mountain','mtn').replace('mount ','mt ').replace('.','')))
N={norm(f['properties']['Name'] or ''):pt(f) for f in json.load(open('shel.json')) if pt(f)};P=[(snap(*pt(f)),f['properties']['Name']) for f in json.load(open('shel.json')) if pt(f)];hit=0;sd=[]
for h in T['shelters']:
    q=N.get(norm(h['n']));r=snap(*q) if q else None
    if not r or abs(r[0]-h['m'])>1.2:
        c=[x[0] for x in P if abs(x[0][0]-h['m'])<.15];r=c[0] if len(c)==1 else None
    if r:sd.append([h['m'],r[2],round(r[1])]);hit+=1
out['shelters']=sd
V=[]
for f in json.load(open('vistas.json')):
    if not pt(f):continue
    p=f['properties'];m,d,_=snap(*pt(f))
    if d>120 or (p['Status'] or '').startswith(('Bypass','OLD')):continue
    a,b=p.get('Left_Beari') or 0,p.get('Right_Bear') or 0;c,sc=p.get('Ctrl_Beari') or 0,p.get('Scope') or 0
    if sc and not(a or b):a,b=(c-sc/2)%360,(c+sc/2)%360
    V.append([round(m,2),re.sub(r'\s*\([A-Z]{2}\)','',(p['Name'] or '').strip()),round(a),round(b),p['Status']=='Primary View'])
V.sort(key=lambda v:(v[0],not v[4]));o=[]
for v in V:
    if o and v[0]-o[-1][0]<.06:
        if v[4] and not o[-1][4]:o[-1]=v
        continue
    o.append(v)
T['vistas']=[v[:4] if v[4] or v[1] else v[:4] for v in o];json.dump(T,open(R+'data/trail.json','w'),separators=(',',':'))
# what the path itself is made of
S=[]
for f in json.load(open('center.json')):
    g=f['geometry'];k={'Asphalt/Concrete':1,'Gravel':2,'Wood/Comp Decking':3}.get(f['properties'].get('Surface'))
    if not k or not g:continue
    for part in([g['coordinates']] if g['type']=='LineString' else g['coordinates']):
        a,b=snap(*part[0][:2]),snap(*part[-1][:2]);mm=snap(*part[len(part)//2][:2])
        if max(a[1],b[1],mm[1])<25:S.append([round(min(a[0],b[0]),3),round(max(a[0],b[0]),3),k])
S.sort();m=[]
for q in S:
    if m and q[2]==m[-1][2] and q[0]-m[-1][1]<.008:m[-1][1]=max(m[-1][1],q[1])
    else:m.append(q)
out['tread']=[q for q in m if q[1]-q[0]>.0015]
json.dump(out,open(R+'data/features.json','w'),separators=(',',':'));print({k:len(v) for k,v in out.items()},'shelters matched',hit,'/',len(T['shelters']),'vistas',len(o),'tread miles',{k:round(sum(q[1]-q[0] for q in out['tread'] if q[2]==k),1) for k in(1,2,3)});print([v for v in out['shelters'] if v[2]>300][:8]);print(B[:6]);print([q for q in out['tread'] if q[2]==3 and q[1]-q[0]>.1][:12])
