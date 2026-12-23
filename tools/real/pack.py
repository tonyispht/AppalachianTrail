"""join everything into the game's files: data/path.dat, data/land/NNN.bin (5 km of trail each), data/far/x_y.bin
usage: pack.py path | land part nparts | far"""
import sys,json,gzip,math,os,struct,numpy as np
from scipy.ndimage import gaussian_filter1d,uniform_filter1d
from scipy.spatial import cKDTree
R=os.environ.get('REPO','/home/claude/appalachiantrail/');MI=1609.344;KY=110950.;STEP=5.;SEC=5000.
T=json.load(open(R+'data/trail.json'));TOT=T['total']*MI
F=np.load('fine.npz');A,X,Y,H,RG,off=F['S'],F['lon'],F['lat'],F['h'],F['rough'],F['off'];M=np.load('miles.npz');ps,ms=M['ps'],M['ms']
arc2s=lambda u:np.interp(u,ms,ps);s2arc=lambda s:np.interp(s,ps,ms)
def zz(v):v=v.astype(np.int64);return ((v<<1)^(v>>63)).astype(np.uint32)
def planes(v):z=zz(v);assert z.max()<65536,z.max();return (z&255).astype(np.uint8).tobytes()+(z>>8).astype(np.uint8).tobytes()
def res2(h):
    r=h.astype(np.int64);p=np.zeros_like(r);p[:,0,1:]=r[:,0,:-1];p[:,1:,0]=r[:,:-1,0];p[:,1:,1:]=r[:,1:,:-1]+r[:,:-1,1:]-r[:,:-1,:-1];return (r-p).ravel()
def bridged():
    """over long bridges the lidar shows the river bed: carry the path straight across"""
    h=H.copy();tr=cKDTree(np.c_[X*.77,Y]);n=0;B=[]
    for f in json.load(open('bridges.json')):
        g=f.get('geometry');p=f['properties']
        if not g:continue
        d,i=tr.query([g['coordinates'][0]*.77,g['coordinates'][1]]);L=(p.get('Length__fe') or 0)*.3048
        if d*KY>45:continue
        B.append((float(arc2s(A[i])),p,L))
        if L<5 or L>1200:continue
        k=int(L/2/2)+2;a,b=max(0,i-k),min(len(h)-1,i+k)
        # look for the banks near both ends
        w=3;ha=h[max(0,a-w):a+w+1].max();hb=h[max(0,b-w):b+w+1].max();q=ha+(hb-ha)*np.arange(b-a+1)/(b-a);low=q-h[a:b+1]
        if low.max()>.8:h[a:b+1]=np.maximum(h[a:b+1],q);n+=1
    # road bridges the trail shares: where the survey says the tread is paved, a sudden drop is a river, a railway or a highway under the deck
    mi=arc2s(A)/MI;pav=np.zeros(len(h),bool)
    for a,b,k in json.load(open(R+'data/features.json'))['tread']:
        if k==1:pav[(mi>a-.004)&(mi<b+.004)]=True
    from scipy.ndimage import grey_closing
    c=grey_closing(h,size=361);w=pav&(c-h>1.6);ed=np.where(np.diff(np.r_[0,w.astype(int),0]))[0].reshape(-1,2);L=[]
    for a,b in ed:
        a2,b2=max(0,a-8),min(len(h)-1,b+8);ga=(h[a2:a+3].max()-h[a:min(b,a+9)].min())/18;gb=(h[b-3:b2].max()-h[max(a,b-9):b].min())/18
        if min(ga,gb)>.2 and b-a>=5:
            i=a2+int(np.argmax(h[a2:a+3]));j=b-3+int(np.argmax(h[b-3:b2]));q=h[i]+(h[j]-h[i])*np.arange(j-i+1)/(j-i);L.append((round(float(mi[a]),2),int((b-a)*2),round(float((q-h[i:j+1]).max()),1)));h[i:j+1]=np.maximum(h[i:j+1],q)
    print('bridges on the trail',len(B),'spans carried',n,'road bridges',L);return h,B
def path():
    h,B=bridged();h=gaussian_filter1d(h,3.5);n=int(math.ceil(TOT/STEP))+1;s=np.minimum(np.arange(n)*STEP,TOT);u=s2arc(s)
    lo=gaussian_filter1d(np.interp(u,A,X),.8);la=gaussian_filter1d(np.interp(u,A,Y),.8);e=np.interp(u,A,h)
    a=[np.round(la*1e6).astype(np.int64),np.round(lo*1e6).astype(np.int64),np.round(e*20).astype(np.int64)];base=[int(v[0]) for v in a]
    blob=b''.join(planes(np.diff(np.diff(v,prepend=v[0]),prepend=0)) for v in a);z=gzip.compress(blob,9);open(R+'data/path.dat','wb').write(z);print('path',n,len(z),'climb ft',np.maximum(0,np.diff(e)).sum()*3.28084,'top ft',e.max()*3.28084)
    T.update(step=STEP,n=n,base=base,pathq=2);json.dump(T,open(R+'data/trail.json','w'),separators=(',',':'))
    np.savez('gpath.npz',s=s,lon=lo,lat=la,e=e);json.dump([(s,L,p) for s,p,L in B],open('onbridges.json','w'))
SP=dict(American_basswood=10,American_beech=6,American_mountain_ash=10,ash_spp=10,Balsam_fir=16,bigtooth_aspen=11,black_cherry=10,black_locust=10,black_oak=1,black_spruce=15,blackgum=10,buckeye_spp=10,Carolina_hemlock=12,chestnut_oak=2,cucumbertree=10,eastern_hemlock=12,eastern_redcedar=17,eastern_white_pine=13,Fraser_fir=16,Fraser_magnolia=10,gray_birch=9,hickory_spp=3,pignut_hickory=3,northern_red_oak=1,northern_white_cedar=17,paper_birch=9,pitch_pine=14,quaking_aspen=11,red_maple=4,red_pine=14,red_spruce=15,sassafras=10,scarlet_oak=1,shortleaf_pine=14,sugar_maple=5,sweet_birch=8,Table_Mountain_pine=14,Virginia_pine=14,white_ash=10,white_oak=0,yellow_birch=8,yellow_buckeye=10,yellow_poplar=7)
NT=19;CON=np.array([t in(12,13,14,15,16,17) for t in range(NT)]);TALL=np.array([.2,.4,0,.2,-.1,.2,-.3,1,-.2,-.4,.2,.1,.1,1.2,-.5,.2,-.6,-.9,-.2])
def mixes():
    d=np.load('species.npz' if os.path.exists('species.npz') else 'sp_part.npz');N=list(d['names']);G=np.zeros((NT,d['A'].shape[1]))
    for i,n in enumerate(N):
        if n in SP:G[SP[n]]+=np.nan_to_num(d['A'][i])
    la=np.interp(d['s'],A,Y);el=np.interp(d['s'],A,H)
    # the basal areas are from 2002, before the woolly adelgid and ash borer had finished: thin what has since died
    south=np.clip((38.5-la)/1.5,0,1);dead=G[12]*(.2+.55*south);G[18]+=dead*.22;G[12]-=dead;G[18]+=G[10]*.02
    hi=np.clip((el-1680)/140,0,1)*(la<37.2);G[16]+=hi*G.sum(0)*.55                  # young Fraser fir has filled the summits again since the 2002 survey
    tot=G.sum(0);w=gaussian_filter1d((tot>0)*1.,1.5)+1e-9
    S=np.array([gaussian_filter1d(np.where(tot>0,g/np.maximum(tot,1),0),1.5) for g in G]);S/=np.maximum(S.sum(0),1e-9)
    bad=S.sum(0)<.5
    if bad.any():
        ok=np.where(~bad)[0];nn=ok[np.abs(ok[:,None]-np.where(bad)[0]).argmin(0)];S[:,bad]=S[:,nn]
    return d['s'],S,d['A'][N.index('EVT')]
def h01(a,b):
    x=(np.asarray(a,np.int64)*374761393+np.asarray(b,np.int64)*668265263)&0xffffffff;x=((x^(x>>13))*1274126177)&0xffffffff;return ((x^(x>>16))&0xffffffff)/4294967296.
def trees_for(a0,a1,sm,S):
    out=[];ce=[]
    for k in range(max(0,int((a0-200)//1000)),int((a1+200)//1000)+1):
        fn=f'tr/{k:05d}.npz'
        if not os.path.exists(fn):continue
        d=np.load(fn);n=len(d['h']);ce.append(np.c_[d['clon'],d['clat'],d['open'],d['mh'],d['ccol']])
        if not n:continue
        c=d['col'].astype(float);lo,la,h=d['lon'],d['lat'],d['h'].astype(float);W=S[:,np.clip(np.searchsorted(sm,k*1000+500),0,len(sm)-1)-0]
        # position along the kilometre decides the local mix (200 m steps)
        i0,i1=np.searchsorted(A,[k*1000,min((k+1)*1000,A[-1])]);P=cKDTree(np.c_[X[i0:i1+1:5]*.77,Y[i0:i1+1:5]]);_,j=P.query(np.c_[lo*.77,la]);at=A[i0:i1+1:5][j];mi=np.clip(np.round(at/200).astype(int),0,S.shape[1]-1);W=S[:,mi].T.copy()
        # evergreens: the darkest crowns in near infrared, as many as the forest survey says
        ni=c[:,3]+.35*c[:,1];b=np.zeros(n)
        for q in np.unique(mi):
            I=np.where(mi==q)[0];b[I]=(np.argsort(np.argsort(ni[I]))+.5)/len(I)
        f=W[:,CON].sum(1);con=b<f
        W[con]*=CON;W[~con]*=~CON;W+=1e-12
        # taller crowns lean to the taller species, and neighbours tend to be alike
        hr=np.zeros(n);
        for q in np.unique(mi):I=mi==q;hr[I]=(h[I]-np.median(h[I]))/max(3.,h[I].std())
        W*=np.exp(np.outer(np.clip(hr,-2,2),TALL));W/=W.sum(1)[:,None]
        gx=np.floor(lo/.00022).astype(int);gy=np.floor(la/.00017).astype(int);r=np.where(h01(gx+7,gy)<.45,h01(gx,gy),h01(np.round(lo*1e6),np.round(la*1e6)));t=(np.cumsum(W,1)<r[:,None]).sum(1).clip(0,NT-1)
        out.append(np.c_[lo,la,h,t])
    return (np.concatenate(out) if out else np.zeros((0,4))),(np.concatenate(ce) if ce else np.zeros((0,8)))
def land(part,np_):
    G=np.load('gpath.npz');gs,gx,gy,ge=G['s'],G['lon'],G['lat'],G['e'];sm,S,EVT=mixes();mid=np.load('mid.npz');mw=mid['w'];mh,mc,mk=mid['h'],mid['c'],mid['k'];mt=cKDTree(np.c_[(mw[:,0]+.5)*16*.00026*.77,(mw[:,1]+.5)*16*.0002])
    mi_={tuple(w):i for i,w in enumerate(mw.tolist())};creeks=json.load(open('creeks.json'))
    roads=json.load(open('osmroads.json')) if os.path.exists('osmroads.json') else [];os.makedirs(R+'data/land',exist_ok=True);n=int(math.ceil(TOT/SEC));stat=np.zeros(8)
    def midh(lo,la):
        ix=np.floor(lo/.00026).astype(int);iy=np.floor(la/.0002).astype(int);o=np.zeros(len(lo));c=np.zeros(len(lo));k=np.zeros(len(lo))
        for q in range(len(lo)):
            t=mi_.get((ix[q]//16,iy[q]//16))
            if t is not None:o[q]=mh[t,iy[q]%16,ix[q]%16];c[q]=mc[t,iy[q]%16,ix[q]%16];k[q]=mk[t,iy[q]%16,ix[q]%16]
        return o,c,k
    for i in ([int(q) for q in os.environ['ONLY'].split(',')] if os.environ.get('ONLY') else range(part,n,np_)):
        s0,s1=i*SEC,min((i+1)*SEC,TOT);a0,a1=s2arc(s0),s2arc(s1)
        # fine ground
        W={}
        for k in range(max(0,int((a0-60)//2000)),int((a1+60)//2000)+1):
            fn=f'lid/{k:05d}.npz'
            if not os.path.exists(fn):continue
            d=np.load(fn)
            for w,g in zip(d['want'].tolist(),d['g']):W[tuple(w)]=g
        I=(gs>=s0-60)&(gs<=s1+60);px,py=gx[I][::2],gy[I][::2];pt=cKDTree(np.c_[px*.77,py]);keys=np.array(sorted(W,key=lambda t:(t[1],t[0])));tw,th=16*.000036,16*.000027
        # keep tiles whose box comes within 62 m of this piece
        dq,j=pt.query(np.c_[(keys[:,0]+.5)*tw*.77,(keys[:,1]+.5)*th],k=1);kx=111320*math.cos(math.radians(py.mean()));near=[]
        for q,(x,y) in enumerate(keys):
            sel=slice(max(0,j[q]-14),j[q]+15);dx=np.maximum(np.maximum(x*tw-px[sel],px[sel]-(x+1)*tw),0)*kx;dy=np.maximum(np.maximum(y*th-py[sel],py[sel]-(y+1)*th),0)*KY;near.append((dx*dx+dy*dy).min()<62*62)
        keys=keys[np.array(near)];f=np.array([W[tuple(k)] for k in keys.tolist()]);f=np.round(np.nan_to_num(f)*10).astype(np.int64)
        # trees and ground cover
        tr,ce=trees_for(a0,a1,sm,S);kid={tuple(k):q for q,k in enumerate(keys.tolist())}
        d,_=pt.query(np.c_[tr[:,0]*.77,tr[:,1]]);tr=tr[d*KY<54];tx=np.floor(tr[:,0]/tw).astype(int);ty=np.floor(tr[:,1]/th).astype(int);ti=np.array([kid.get((a,b),-1) for a,b in zip(tx,ty)],int);ok=ti>=0;tr,ti,tx,ty=tr[ok],ti[ok],tx[ok],ty[ok]
        ux=np.minimum(127,((tr[:,0]/tw-tx)*128).astype(int));uy=np.minimum(127,((tr[:,1]/th-ty)*128).astype(int));o=np.lexsort((ux,uy>>3,ti));cnt=np.bincount(ti,minlength=len(keys));assert cnt.max(initial=0)<256
        qx=((np.arange(8)+.5)/8);CX=((keys[:,0,None]+np.tile(qx,8))*tw).ravel();CY=((keys[:,1,None]+np.repeat(qx,8))*th).ravel();ct=cKDTree(ce[:,:2]*[.77,1]);dd,q=ct.query(np.c_[CX*.77,CY]);v=ce[q];ndvi=(v[:,7]-v[:,4])/(v[:,7]+v[:,4]+1);op=v[:,2]/255;mhh=v[:,3];br=v[:,4:7].mean(1)
        _,mca,mkk=midh(CX,CY);far=dd*KY>11;mhh=np.where(far,mca*.8,mhh);op=np.where(far,(mca<2)*1.,op)
        cl=np.zeros(len(CX),int);cl[(op>.6)|(mhh<1.6)]=1;cl[(cl==1)&(ndvi<.08)&(br>70)&~far]=2;cl[(cl==1)&(mkk==80)]=3;cl[(cl==0)&(mhh<3.2)]=4
        cov=(cl<<5)|np.clip(np.round(mhh),0,31).astype(int)
        # the wider land
        jj=np.unique(np.concatenate([np.array(z,int) for z in mt.query_ball_point(np.c_[px[::10]*.77,py[::10]],1500/KY)]));jj=jj[np.lexsort((mw[jj,0],mw[jj,1]))]
        # stations every 20 m: rockiness, cove or ridge, and what kind of woods
        ss=np.arange(s0,s1,20.);sa=s2arc(ss);lx=np.interp(sa,A,X);ly=np.interp(sa,A,Y);e0=np.interp(sa,A,H);ring=[]
        for r in(130,300):
            for a in np.arange(8)*math.pi/4:ring.append(midh(lx+math.cos(a)*r/kx,ly+math.sin(a)*r/KY)[0])
        tpi=e0-np.mean(ring[:8],0);tp2=e0-np.mean(ring[8:],0);cove=np.clip(np.round(np.tanh((tpi/12+tp2/35)/2)*100),-100,100).astype(np.int8)
        rg=np.interp(sa,A,uniform_filter1d(RG,15));rock=np.clip(np.round(rg*400),0,255).astype(np.uint8)
        near_=ct.query_ball_point(np.c_[lx*.77,ly],24/KY);opn=np.array([ce[z,2].mean()/255 if z else 0 for z in near_]);mhs=np.array([ce[z,3].mean() if z else 12 for z in near_]);nd=np.array([np.mean((ce[z,7]-ce[z,4])/(ce[z,7]+ce[z,4]+1)) if z else .4 for z in near_])
        opn=uniform_filter1d(opn,3);mhs=uniform_filter1d(mhs,3);sf=S[:,np.clip(np.round(sa/200).astype(int),0,S.shape[1]-1)];sprf=sf[15]+sf[16];pin=sf[13]+sf[14]+sf[12]*.6;bio=np.zeros(len(ss),int);south=ly<38.2
        bio[(cove<-25)&south&(e0>350)]=1;bio[(cove>35)&(ly<42.6)&(sf[2]+sf[1]+sf[14]>.25)]=2;bio[pin>.55]=4;bio[sprf>.42]=3
        o_=(opn>.62)|(mhs<1.5);bio[o_&(nd>=.1)]=5;bio[o_&(nd<.1)&(sprf>.2)]=7;tl=np.where(ly>45.5,1050,1330);bio[(ly>43.4)&(e0>tl)&((opn>.4)|(mhs<2.2))]=6
        # no flicker: a kind of woods lasts at least 60 m
        b2=bio.copy()
        for q in range(len(bio)):b2[q]=np.bincount(bio[max(0,q-2):q+3],minlength=8).argmax()
        mix=np.round(S[:,np.clip(np.round(s2arc(np.arange(s0,s1,200.))/200).astype(int),0,S.shape[1]-1)].T*255).astype(np.uint8)
        hd=dict(s0=s0,nf=len(keys),nm=len(jj),nt=len(o),ns=len(ss),nx=len(mix),roads=[r for r in roads if s0<=r['m']*MI<s1])
        jb=json.dumps(hd,separators=(',',':')).encode();jb+=b' '*(-len(jb)%4)
        blob=struct.pack('<4sI',b'LND1',len(jb))+jb+keys.astype('<i4').T.tobytes()+mw[jj].astype('<i4').T.tobytes()+planes(res2(f))+cov.astype(np.uint8).tobytes()+cnt.astype(np.uint8).tobytes()+ux[o].astype(np.uint8).tobytes()+uy[o].astype(np.uint8).tobytes()+np.clip(tr[o,2],0,60).astype(np.uint8).tobytes()+tr[o,3].astype(np.uint8).tobytes()+planes(res2(np.round(mh[jj]*2).astype(np.int64)))+mc[jj].tobytes()+mk[jj].tobytes()+rock.tobytes()+cove.tobytes()+b2.astype(np.uint8).tobytes()+mix.tobytes()
        zb=gzip.compress(blob,9);open(R+f'data/land/{i:03d}.bin','wb').write(zb);stat+=[len(zb),len(keys),len(o),len(jj),0,0,0,1]
        if i%60==part:print(i,round(s0/MI,1),len(zb),hd['nf'],hd['nt'],hd['nm'],'bio',np.bincount(b2,minlength=8).tolist(),'top',np.argsort(-mix.mean(0))[:4].tolist(),'rock',round(float(rock.mean())),flush=True)
    print('sections',stat[7],'MB',stat[0]/1e6,'tiles',stat[1],'trees',stat[2],'mid',stat[3])
def far():
    d=np.load('far.npz');w,h,k=d['w'],d['h'],d['k'];os.makedirs(R+'data/far',exist_ok=True);t=0
    q=np.round(h/2).astype(np.int64);groups={}
    for i,(a,b) in enumerate(w.tolist()):groups.setdefault((a//4,b//4),[]).append(i)     # 0.26 x 0.2 degrees a file
    for (a,b),I in groups.items():
        I=np.array(I);jb=json.dumps(dict(n=len(I))).encode();jb+=b' '*(-len(jb)%4);bl=struct.pack('<4sI',b'FAR1',len(jb))+jb+w[I].astype('<i4').T.tobytes()+planes(res2(q[I]))+(k[I]//10).astype(np.uint8).tobytes();z=gzip.compress(bl,9);t+=len(z);open(R+f'data/far/{a}_{b}.bin','wb').write(z)
    print('far files',len(groups),t/1e6,'MB')
if __name__=='__main__':
    c=sys.argv[1]
    path() if c=='path' else far() if c=='far' else land(int(sys.argv[2]),int(sys.argv[3]))
